/* Rotas de economia: cassino e contratos de aventureiros. O ouro é cobrado no servidor. */
import { CHAR_ID, CONTRATO_CLS, CONTRATO_MS } from '../../config.js';
import { body } from '../../comum/pedido.js';
import { err, json } from '../../comum/resposta.js';
import { clip } from '../../comum/texto.js';
import { joga } from '../../servicos/cassino.js';
import { cobra, junta } from '../../servicos/cobranca.js';
import { CAS_T, freio } from '../../servicos/limites.js';
import { srvDe } from '../../servicos/progresso.js';
import { EV_USO, EV_USO_MAX, evGasto } from '../../regras.js';
import { tpAtiva, tpCompra, tpFinaliza, tpTroca } from '../../../client/src/compartilhado/temporada-regras.js';
import { tpMexe, tpTorre } from '../../servicos/temporada.js';
import { skinDe } from '../../../client/src/compartilhado/pet-skins.js';
import { mundo } from '../../servicos/mundo-vivo.js';
import { VJ_VENDA, vjAqui, vjPreco, vjVisita } from '../../../client/src/compartilhado/viajante-regras.js';

async function cassino({ req, env, u }) {
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const id = String(b.id || ''),
    now = Date.now();
  if (!CHAR_ID.test(id)) return err('Inválido.');
  const k = CAS_T.get(u.id) || 0;
  if (now - k < 350) return err('Calma! Uma jogada por vez.', 429);
  CAS_T.set(u.id, now);
  if (CAS_T.size > 2000) CAS_T.delete(CAS_T.keys().next().value);
  const r = await env.DB.prepare(
    "SELECT srv, json_extract(data, '$.gold') AS g, json_extract(data, '$.fichas') AS f FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
  )
    .bind(u.id, id)
    .first();
  if (!r) return err('Espere o personagem ser salvo e tente de novo.');
  const s = srvDe(r),
    cn = (s.b || {}).cn || 0,
    C = s.cas || { n: 0, q: [] },
    pend = C.q.filter(q => q[0] > cn),
    /* ouro ganho que ainda não foi salvo: uma folga pequena. Antes valia o crédito inteiro e dava para apostar o que não se tem */
    folga = Math.min(Math.max(0, (s.b || {}).w || 0), 5000 + 0.25 * ((+r.g || 0) + 10 * (+r.f || 0))),
    tem = (+r.f || 0) + (+r.g || 0) / 10 + pend.reduce((a, q) => a + q[1], 0) / 10 + folga / 10,
    mesa = JSON.stringify(s.bj || null),
    J = joga(b, s.bj, tem);
  if (J.erro) return err(J.erro);
  let n = C.n;
  if (J.delta) {
    n++;
    pend.push([n, J.delta * 10, now]);
  }
  /* v153: a mão da mesa também precisa ser a mesma que foi lida. Sem isso, um pedido de "ver" mandado junto com a jogada
     devolvia as cartas antigas e desfazia uma mão perdida */
  if (b.jogo === 'cartas' && b.q === 'ver') return json({ ...J.r, delta: 0, n });
  const up = await env.DB.prepare(
    "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.cas', json(?), '$.bj', json(?)) WHERE user_id = ? AND id = ? AND COALESCE(json_extract(srv, '$.cas.n'), 0) = ? AND COALESCE(json_extract(srv, '$.bj'), 'null') = ?",
  )
    .bind(JSON.stringify({ n, q: junta(pend) }), JSON.stringify(J.bj || null), u.id, id, C.n, mesa)
    .run();
  if (!up.meta.changes) return err('Tente de novo.', 409);
  return json({ ...J.r, delta: J.delta, n });
}

/* contratar ou dispensar um aventureiro */
async function contrato({ req, env, u }) {
  if (freio('ct' + u.id, 20, 60e3)) return err('Espere um pouco e tente de novo.', 429);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const id = String(b.id || ''),
    now = Date.now();
  if (!CHAR_ID.test(id)) return err('Inválido.');
  const r = await env.DB.prepare(
    "SELECT srv, lvl, json_extract(data, '$.gold') AS g FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
  )
    .bind(u.id, id)
    .first();
  if (!r) return err('Espere o personagem ser salvo e tente de novo.');
  let ct = [];
  const valem = s => (s.ct || []).filter(q => q.u > now),
    grava = () =>
      env.DB.prepare(
        "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.ct', json(?)) WHERE user_id = ? AND id = ?",
      ).bind(JSON.stringify(ct), u.id, id);
  if (b.fora) {
    ct = valem(srvDe(r)).filter(q => q.n !== String(b.fora));
    await grava().run();
    return json({ ok: true, ate: 0, ct });
  }
  if (!CONTRATO_CLS.includes(b.cls)) return err('Escolha um aventureiro.');
  const n = clip(String(b.name || '').replace(/[^\p{L} ]/gu, ''), 24).trim() || 'Aventureiro',
    ate = now + CONTRATO_MS;
  /* o contrato e o pagamento são gravados juntos */
  const cn = await cobra(env, u, id, Math.round(500 + (r.lvl || 1) * 60), s => {
    ct = valem(s);
    if (ct.length >= 4) return 'O grupo está completo.';
    if (ct.some(q => q.n === n)) return 'Esse aventureiro já está com você.';
    ct.push({ n, c: b.cls, u: ate });
    return [grava()];
  });
  if (typeof cn === 'string') return err(cn);
  if (cn === -1) return err('Falta ouro.');
  return json({ ok: true, ate, ct, cn });
}

/* Viajante misterioso: o servidor confere a hora da visita, calcula o preço pelo nível salvo, cobra e anota o visual
   em chars.srv.vj. Sem essa anotação o visual não fica no personagem (salvamento.js) */
async function viajante({ req, env, u }) {
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const id = String(b.id || ''),
    now = Date.now(),
    q = VJ_VENDA.find(v => v[0] === b.k);
  if (!CHAR_ID.test(id) || !q) return err('Inválido.');
  if (freio('vj' + u.id, 10, 60e3)) return err('Espere um pouco e tente de novo.', 429);
  if (!vjAqui(now)) return err('O Viajante já foi embora.');
  /* a compra é na cidade em que ele está, e não pela mochila de qualquer lugar */
  const on = ((await mundo(env, { act: 'online', ids: [u.id], eu: 1 })).on || {})[u.id];
  if (!on || on.map !== 'c:' + vjVisita(now).c) return err('O Viajante está em outra cidade. Vá até ele para comprar.');
  const r = await env.DB.prepare('SELECT lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
    .bind(u.id, id)
    .first();
  if (!r) return err('Espere o personagem ser salvo e tente de novo.');
  const custo = vjPreco(q, r.lvl || 1);
  const cn = await cobra(env, u, id, custo, s => {
    const vj = Array.isArray(s.vj) ? s.vj : [];
    if (vj.includes(q[0])) return 'Você já tem esse visual.';
    return [
      env.DB.prepare(
        "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.vj', json(?)) WHERE user_id = ? AND id = ?",
      ).bind(JSON.stringify([...vj, q[0]]), u.id, id),
    ];
  });
  if (typeof cn === 'string') return err(cn);
  if (cn === -1) return err('Falta ouro.');
  return json({ ok: true, k: q[0], custo, cn });
}

/* visual de pet vendido por fichas: o servidor cobra e anota em chars.srv.ps */
async function petVisual({ req, env, u }) {
  if (freio('ps' + u.id, 15, 60e3)) return err('Espere um pouco e tente de novo.', 429);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const id = String(b.id || ''),
    k = String(b.k || ''),
    q = skinDe(k);
  if (!CHAR_ID.test(id) || !q || q.loja !== 'fichas') return err('Inválido.');
  const cn = await cobra(
    env,
    u,
    id,
    q.p * 10,
    s => {
      const ps = Array.isArray(s.ps) ? s.ps : [];
      if (ps.includes(k)) return 'Você já tem esse visual.';
      return [
        env.DB.prepare(
          "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.ps', json(?)) WHERE user_id = ? AND id = ?",
        ).bind(JSON.stringify([...ps, k]), u.id, id),
      ];
    },
    { fichas: true },
  );
  if (typeof cn === 'string') return err(cn);
  if (cn === -1) return err('Faltam fichas. Se acabou de ganhar, espere o jogo salvar.');
  return json({ ok: true, k, cn });
}

/* temporada: ver, finalizar missão, trocar a de dupla e comprar na loja. Tudo decidido aqui */
async function temporada({ req, env, u }) {
  if (freio('te' + u.id, 40, 60e3)) return err('Espere um pouco e tente de novo.', 429);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const id = String(b.id || ''),
    now = Date.now();
  if (!CHAR_ID.test(id)) return err('Inválido.');
  const act = String(b.act || 'ver'),
    i = Math.floor(+b.i);
  if (act !== 'ver' && act !== 'comprar' && !tpAtiva(now)) return err('A temporada acabou.');
  const out = await tpMexe(env, u.id, id, (s, r) => {
    if (tpAtiva(now)) tpTorre(s, r);
    if (act === 'pegar') return Number.isInteger(i) && i >= -1 && i <= 4 ? tpFinaliza(s, i) : 'Missão inválida.';
    if (act === 'trocar') return tpTroca(s, i);
    if (act === 'comprar') return tpCompra(s, String(b.k || ''));
    return 0;
  });
  if (!out) return err('Espere o personagem ser salvo e tente de novo.');
  if (typeof out.r === 'string') return err(out.r);
  return json({ s: out.s, agora: now });
}

/* consumíveis da loja de Eventos: pagos em selos. O gasto fica em chars.srv.fg, separado do que os eventos escrevem (srv.fe), e só
   é gravado se o saldo não mudou desde a leitura: dois pedidos juntos não gastam o mesmo selo */
async function festa({ req, env, u }) {
  if (freio('fe' + u.id, 40, 60e3)) return err('Espere um pouco e tente de novo.', 429);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const id = String((b && b.id) || ''),
    q = EV_USO.find(v => v.id === (b && b.k));
  if (!CHAR_ID.test(id) || !q) return err('Inválido.');
  for (let vez = 0; vez < 3; vez++) {
    const r = await env.DB.prepare(
      "SELECT srv, rev, json_extract(data, '$.fest.loja') AS loja FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
    )
      .bind(u.id, id)
      .first();
    if (!r) return err('Espere o personagem ser salvo e tente de novo.');
    const { fe, fg, fu } = srvDe(r),
      agora = Date.now(),
      ate = Math.min(agora + EV_USO_MAX * 60e3, Math.max(agora, +(fu || {})[q.n] || 0) + q.min * 60e3),
      g = Math.max(0, +fg || 0);
    let loja = {};
    try {
      loja = JSON.parse(r.loja || '{}');
    } catch (e) {}
    const saldo = ((fe && +fe.s) || 0) - evGasto({ loja, g });
    if (saldo < q.p) return err('Faltam selos.');
    const up = await env.DB.prepare(
      "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.fg', ?, '$.fu', json(?)) WHERE user_id = ? AND id = ? AND deleted = 0 AND rev = ? AND COALESCE(json_extract(srv, '$.fg'), 0) = ?",
    )
      .bind(g + q.p, JSON.stringify({ ...fu, [q.n]: ate }), u.id, id, r.rev, g)
      .run();
    if (up.meta.changes) return json({ ok: true, k: q.id, g: g + q.p, saldo: saldo - q.p });
  }
  return err('Tente de novo.', 409);
}

/* com login: u é a conta */
export const rotas = {
  'POST /api/cassino': cassino,
  'POST /api/contrato': contrato,
  'POST /api/viajante': viajante,
  'POST /api/petskin': petVisual,
  'POST /api/temporada': temporada,
  'POST /api/festa': festa,
};
