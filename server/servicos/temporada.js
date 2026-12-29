/* TEMPORADA (v128): o progresso, as moedas e os prêmios ficam em chars.srv.tp e só o servidor escreve ali.
   O jogo avisa o que aconteceu; aqui cada aviso passa por ritmo, lugar, grupo e, quando dá, pelo que o próprio
   servidor viu (elite sorteada, andar da Torre salvo, invasão e chefes do mundo). */
import {
  TP_PREMIOS,
  TP_PRAZO_ENTREGA,
  TP_CIDADES,
  tpAtiva,
  tpConta,
  tpEncontro,
  tpEstado,
  tpFimEncontro,
  tpPodeComecar,
} from '../../client/src/compartilhado/temporada-regras.js';
import { srvDe } from './progresso.js';

/* o jogo pode avisar: [tempo médio entre dois (ms), máximo por dia, quantos de uma vez]. Os avisos chegam em pacotes: preparar
   dez pratos ou colher a horta inteira é um clique só */
export const TP_RITMO = {
  elite: [2000, 120, 12],
  chefe: [20000, 80, 2],
  emboscada: [25000, 40, 1],
  bau: [5000, 18, 2],
  peixe: [2500, 300, 4],
  peixeraro: [15000, 30, 2],
  minerio: [1200, 400, 8],
  acampamento: [40000, 30, 1],
  portal: [90000, 10, 1],
  gruta: [45000, 3, 1],
  colheita: [4000, 80, 12],
  prato: [5000, 100, 30],
  pocao: [5000, 100, 30],
  viagem: [30000, 40, 1],
  vampiro: [60000, 12, 1],
  mob: [0, 4000],
};
/* só o próprio servidor pode contar estes */
export const TP_DO_SERVIDOR = new Set(['invasao', 'chefe19', 'chefesem', 'evento']);
const MOB_S = 3, // monstros por segundo, em média
  MOB_MAX = 90; // folga para um golpe que mata vários de uma vez

/* lê o personagem, deixa mexer no estado e grava. Devolve { s, r } */
export async function tpMexe(env, uid, cid, fn) {
  for (let vez = 0; vez < 3; vez++) {
    const r = await env.DB.prepare(
      "SELECT srv, json_extract(data, '$.torre.f') AS tf, lvl, cls FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
    )
      .bind(uid, cid)
      .first();
    if (!r) return null;
    const o = srvDe(r),
      antes = JSON.stringify(o.tp || null),
      s = tpEstado(o.tp ? JSON.parse(antes) : null, Date.now()),
      out = fn(s, r);
    const depois = JSON.stringify(s);
    if (depois === antes) return { s, r: out };
    /* só grava se ninguém mexeu no meio */
    const up = await env.DB.prepare(
      "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.tp', json(?)) WHERE user_id = ? AND id = ? AND COALESCE(json_extract(srv, '$.tp'), 'null') = ?",
    )
      .bind(depois, uid, cid, antes)
      .run();
    if (up.meta.changes) return { s, r: out };
  }
  return null;
}

/* um acontecimento que o servidor viu com os próprios olhos (invasão, chefes do mundo) */
export async function tpServidor(env, uid, cid, k, tag = k) {
  if (!cid || !tpAtiva(Date.now())) return null;
  try {
    return await tpMexe(env, uid, cid, s => tpConta(s, { k, tag }));
  } catch (e) {
    console.log('temporada', e && e.message);
    return null;
  }
}

/* Torre: conta os andares que já estão salvos. Antes cada aviso valia um andar, e só se o salvamento chegasse primeiro: quem subia
   depressa perdia a conta */
export function tpTorre(s, r) {
  const f = Math.max(0, Math.floor(+r.tf || 0));
  if (s.tf == null) s.tf = f;
  for (let n = 0; s.tf < f && n < 200; n++) {
    s.tf++;
    tpConta(s, { k: 'torre', tag: 'torre' });
  }
  s.tf = f;
}

/* avisos do jogo: L = [{k, c, tag, dupla, limpo, seco, noite, fundo, enc, ini}], já limpos */
export function tpAvisos(s, r, L, a, t) {
  tpTorre(s, r);
  const R = (s.rt = s.rt && s.rt.n === s.d.n ? s.rt : { n: s.d.n, u: {}, q: {}, mob: MOB_MAX, mt: t });
  for (const e of L) {
    if (TP_DO_SERVIDOR.has(e.k)) continue;
    if (e.enc) {
      /* encontro: precisa ter começado, durado o mínimo e não ter sido feito hoje */
      const E = tpEncontro(e.enc),
        onde = E && E.k === 'entrega' ? 'tpc' : 'tpk',
        T = a[onde];
      if (!E || !T || T.id !== E.id || t - T.t < E.min || tpPodeComecar(s, E)) continue;
      if (E.k === 'entrega' && t - T.t > TP_PRAZO_ENTREGA) continue;
      /* onde o herói está ao terminar: a encomenda acaba em outra cidade; o resto, no mapa onde começou */
      const na = String(a.map || '').startsWith('c:') ? a.map.slice(2) : '';
      if (E.k === 'entrega' ? !TP_CIDADES.includes(na) || na === E.mapa || T.pe !== na : na !== E.mapa) continue;
      a[onde] = null;
      tpFimEncontro(s, E);
      tpConta(s, { ...e, k: E.k, tag: E.mapa });
      continue;
    }
    if (e.k === 'torre') continue; // contada pelo andar salvo (tpTorre)
    const lim = Object.hasOwn(TP_RITMO, e.k) ? TP_RITMO[e.k] : null;
    if (!lim || (R.q[e.k] || 0) >= lim[1]) continue;
    if (e.k === 'mob') {
      R.mob = Math.min(MOB_MAX, R.mob + (Math.max(0, t - R.mt) / 1000) * MOB_S);
      R.mt = t;
      if (R.mob < 1) continue;
      R.mob--;
    } else if ((R.u[e.k] || 0) - t > lim[0] * (lim[2] - 2)) continue; // R.u = até quando os avisos já aceitos "ocupam"
    if (e.k === 'elite') {
      if (!(a.tel > 0)) continue; // só elite que o servidor sorteou
      a.tel--;
    }
    R.u[e.k] = Math.max(R.u[e.k] || 0, t - lim[0]) + lim[0];
    R.q[e.k] = (R.q[e.k] || 0) + 1;
    tpConta(s, e);
  }
}

/* no salvamento: prêmio da temporada que o personagem não comprou não fica nele */
export function temporadaConfere(c, own) {
  const tem = id => own.includes(id);
  if (c.cosm) {
    if (Array.isArray(c.cosm.owned))
      c.cosm.owned = c.cosm.owned.filter(k => !TP_PREMIOS.some(q => q[0] === k) || tem(k));
    for (const k in c.cosm.on || {})
      if (TP_PREMIOS.some(q => q[0] === c.cosm.on[k]) && !tem(c.cosm.on[k])) c.cosm.on[k] = null;
  }
  if (!tem('traje_mare')) {
    if (c.ward && Array.isArray(c.ward.o)) c.ward.o = c.ward.o.filter(k => !/^mare_/.test(k));
    if (c.ward && Array.isArray(c.ward.set))
      c.ward.set = c.ward.set.map(q => (q && /mare/.test(JSON.stringify(q)) ? null : q));
    if (c.look && /^mare_/.test(c.look.of || '')) c.look.of = null;
  }
  if (!tem('arma_mare')) {
    if (c.ward && Array.isArray(c.ward.a)) c.ward.a = c.ward.a.filter(k => k !== 'mare');
    if (c.look && c.look.arm === 'mare') c.look.arm = null;
  }
  for (const [id, tipo, nome] of TP_PREMIOS) {
    if (tipo === 'titulo' && !tem(id)) {
      if (Array.isArray(c.tits)) c.tits = c.tits.filter(k => k !== nome);
      if (c.look && c.look.tt === nome) c.look.tt = '';
    }
    if (tipo === 'movel' && c.house) {
      /* um de cada: conta o que está no chão e o que está guardado */
      const H = c.house,
        pode = tem(id) ? 1 : 0;
      let n = 0;
      if (Array.isArray(H.furn)) H.furn = H.furn.filter(f => !f || f.st || f.id !== id || ++n <= pode);
      if (H.stock && H.stock[id]) {
        H.stock[id] = Math.max(0, Math.min(H.stock[id] | 0, pode - Math.min(n, pode)));
        if (!H.stock[id]) delete H.stock[id];
      }
    }
  }
}
