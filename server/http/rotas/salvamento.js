/* Rotas de salvamento: salvar, entrar com um personagem, cópias de segurança e restauração. */
import { CHAR_ID, MAX_CHARS, MAX_SAVE, OFF_MAX } from '../../config.js';
import { body } from '../../comum/pedido.js';
import { err, json } from '../../comum/resposta.js';
import { clip } from '../../comum/texto.js';
import { limpa } from '../../servicos/conferencia/limpeza.js';
import { riqueza } from '../../servicos/conferencia/valor.js';
import { loadAccountOnce } from '../../servicos/conta.js';
import { guildaCurta } from '../../servicos/guilda.js';
import { SALVA } from '../../servicos/limites.js';
import { bancoFora, srvDe } from '../../servicos/progresso.js';
import { marcaForja, saveAccount } from '../../servicos/salvamento.js';
import { juntaForja } from '../../servicos/restaura.js';
import { isAdmin } from '../../servicos/sessao.js';

async function salva({ req, env, u }) {
  {
    const k = SALVA.get(u.id) || { t: 0, n: 0 },
      n0 = Date.now();
    if (n0 - k.t > 60e3) {
      k.t = n0;
      k.n = 0;
    }
    if (++k.n > 40) return err('Salvando rápido demais. Espere um pouco.', 429);
    SALVA.set(u.id, k);
    if (SALVA.size > 2000) SALVA.delete(SALVA.keys().next().value);
  }
  const t = await req.text();
  if (t.length > MAX_SAVE) return err('Save grande demais.', 413);
  let b;
  try {
    b = JSON.parse(t);
  } catch (e) {
    return err('Save inválido.');
  }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return err('Save inválido.');
  await loadAccountOnce(env, u.id);
  if (b.data && Array.isArray(b.data.chars)) {
    // aba aberta antes da atualização: aceita o formato antigo, sem nunca apagar ninguém
    const revs = {};
    for (const c of b.data.chars) if (c) revs[c.id] = 1;
    const r = await saveAccount(
      env,
      u.id,
      { sid: 'v1', meta: b.data, chars: b.data.chars, revs },
      Date.now(),
      await isAdmin(env, u),
    );
    return r.conflict && r.conflict.length
      ? json({ error: 'conflito' }, 409)
      : json({ ok: true, rev: (+b.rev || 0) + 1 });
  }
  if (!Array.isArray(b.chars)) return err('Save inválido.');
  let r;
  try {
    r = await saveAccount(env, u.id, b, Date.now(), await isAdmin(env, u));
  } catch (e) {
    if (!/constraint failed: grants\.used/.test(String(e && e.message))) throw e;
    r = await saveAccount(env, u.id, JSON.parse(t), Date.now(), await isAdmin(env, u)); // outro pedido contou o mesmo prêmio antes: confere de novo, sem ele
  }
  return r.error ? err(r.error) : json(r);
}

/* entrou com um personagem: o servidor diz quanto tempo passou, o ritmo do Idle e os contratos que ainda valem. Cada período é pago uma vez só */
async function entraNoJogo({ req, env, u }) {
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
    "SELECT srv, updated, json_extract(data, '$.afkMine') AS am FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
  )
    .bind(u.id, id)
    .first();
  if (!r) return json({ el: 0, ct: [], agora: now, guild: await guildaCurta(env, u.id) });
  const o = srvDe(r),
    run = o.run && o.run.id === 'guilda' ? { ...o.run, on: 0 } : o.run,
    ini = (run && run.t) || r.updated,
    B = bancoFora(o.fz, ini, now),
    dg = !run || !!run.on,
    el = dg ? B.el : Math.min(OFF_MAX, Math.max(0, now - ini)),
    out = { el: 0, xps: 0, kps: 0, agora: now, fz: B.agora, foi: 0 };
  let ct = o.ct;
  const cx = o.b && o.b.t ? `, '$.b.t', ${Math.floor(Math.max(+o.b.t || 0, now - 180e3))}` : ''; // o tempo com o jogo fechado não vale também como tempo jogado
  if (!ct) ct = []; // a troca para contratos foi na v53. Aceitar a lista do salvamento dava quatro aventureiros de graça a cada personagem novo
  ct = ct.filter(q => q.u > now);
  const novo = { ...(run || { on: 0 }), t: now };
  if (el >= 60e3 && ((run && run.on) || r.am || !run)) {
    const q = await env.DB.prepare(
      "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.run', json(?), '$.ct', json(?), '$.fz', json(?), '$.off', COALESCE(json_extract(srv, '$.off'), 0) + ?, '$.ofi', ?" +
        cx +
        ") WHERE user_id = ? AND id = ? AND COALESCE(json_extract(srv, '$.run.t'), 0) = ?",
    )
      .bind(
        JSON.stringify(novo),
        JSON.stringify(ct),
        JSON.stringify(dg ? { v: B.fica, t: now } : { v: B.agora, t: now }),
        el / 1000,
        dg ? Math.round(el / 1000) : 0, // o que caiu lá fora: livro.js entrega uma vez
        u.id,
        id,
        (run && run.t) || 0,
      )
      .run();
    if (q.meta.changes)
      Object.assign(out, {
        el,
        foi: now - ini,
        fz: dg ? B.fica : B.agora,
        xps: (run && run.n >= 2 && run.x) || 0,
        kps: (run && run.n >= 2 && run.k) || 0,
      });
  } else if (!o.ct || o.ct.length !== ct.length || (cx && now - ini > 600e3))
    await env.DB.prepare(
      "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.ct', json(?)" +
        (now - ini > 600e3 ? cx : '') +
        ') WHERE user_id = ? AND id = ?',
    )
      .bind(JSON.stringify(ct), u.id, id)
      .run();
  return json({ ...out, ct, guild: await guildaCurta(env, u.id) });
}

/* cópias de segurança: o jogador vê e restaura as próprias; o ADM, as de qualquer conta */
async function copias({ env, url, u }) {
  let uid = u.id;
  const q = +url.searchParams.get('uid');
  if (q && q !== u.id) {
    if (!(await isAdmin(env, u))) return err('Só o ADM.', 403);
    uid = q;
  }
  const [b, d, o] = await env.DB.batch([
    env.DB.prepare(
      'SELECT bid, char_id, name, lvl, created, why FROM backups WHERE user_id = ? ORDER BY bid DESC LIMIT 80',
    ).bind(uid),
    env.DB.prepare('SELECT id, name, lvl, cls, updated, deleted FROM chars WHERE user_id = ?').bind(uid),
    env.DB.prepare('SELECT data, updated FROM saves WHERE user_id = ?').bind(uid),
  ]);
  let old = [];
  if (o.results[0])
    try {
      old = JSON.parse(o.results[0].data).chars.map(c => ({
        id: c.id,
        name: c.name,
        lvl: c.lvl,
        updated: o.results[0].updated,
      }));
    } catch (e) {}
  return json({ backups: b.results, chars: d.results, old });
}

async function restaura({ req, env, u }) {
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  let uid = u.id;
  if (+b.uid && +b.uid !== u.id) {
    if (!(await isAdmin(env, u))) return err('Só o ADM.', 403);
    uid = +b.uid;
  }
  const souAdm = await isAdmin(env, u);
  let bkT = 0,
    data = null,
    id = String(b.id || '');
  if (
    !souAdm &&
    (b.bid || b.old) &&
    (
      await env.DB.prepare(
        "SELECT COUNT(*) AS n FROM backups WHERE user_id = ? AND why = 'antes de restaurar' AND created > ?",
      )
        .bind(uid, Date.now() - 864e5)
        .first()
    ).n >= 3
  )
    return err('Você já restaurou 3 vezes hoje. Tente de novo amanhã.');
  if (b.bid) {
    const r = await env.DB.prepare('SELECT char_id, data, why, created FROM backups WHERE bid = ? AND user_id = ?')
      .bind(+b.bid, uid)
      .first();
    if (r) {
      bkT = r.created;
      data = r.data;
      id = r.char_id;
      if (!souAdm && (r.why === 'suspeito' || r.why === 'outro aparelho'))
        return err('Esta cópia tem valores que o servidor não aceita e não pode ser restaurada.');
    }
  } else if (b.old) {
    const r = await env.DB.prepare('SELECT data FROM saves WHERE user_id = ?').bind(uid).first();
    if (r) {
      const c = (JSON.parse(r.data).chars || []).find(c => c.id === id);
      if (c) {
        if (!souAdm) limpa(c, Date.now());
        data = JSON.stringify(c);
      }
    }
  } else {
    const r = await env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ?').bind(uid, id).first();
    if (r) data = r.data;
  } // só tirar da lixeira
  if (!data || !CHAR_ID.test(id)) return err('Cópia não encontrada.', 404);
  const outros = await env.DB.prepare('SELECT COUNT(*) AS n FROM chars WHERE user_id = ? AND deleted = 0 AND id <> ?')
    .bind(uid, id)
    .first();
  if (outros.n >= MAX_CHARS) return err(`A conta já tem ${MAX_CHARS} personagens. Apague um antes de restaurar.`);
  const c = JSON.parse(data),
    now = Date.now();
  if (!souAdm && (b.bid || b.old)) {
    const a = await env.DB.prepare(
        "SELECT srv, json_extract(data, '$.gold') AS g, json_extract(data, '$.fichas') AS f, data AS d FROM chars WHERE user_id = ? AND id = ?",
      )
        .bind(uid, id)
        .first(),
      dep = +(a && (srvDe(a).cas || {}).n) || 0,
      deu = (await env.DB.prepare('SELECT COUNT(*) AS n FROM presentes WHERE de = ? AND ts > ?').bind(uid, bkT).first())
        .n;
    if (a) {
      /* v194: a cópia traz de volta o que sumiu, mas não desfaz a forja nem a loja: o que foi melhorado continua melhorado, e o que foi
         gasto lá continua gasto */
      let at = null;
      try {
        at = JSON.parse(a.d);
      } catch (e) {}
      const s = srvDe(a),
        divida = at ? juntaForja(c, at, s, bkT) : 0;
      data = JSON.stringify(c);
      await env.DB.prepare(
        "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.b.rh', json(?), '$.b.dv', COALESCE(json_extract(srv, '$.b.dv'), 0) + ?) WHERE user_id = ? AND id = ? AND json_extract(srv, '$.b') IS NOT NULL",
      )
        .bind(JSON.stringify(marcaForja(s, now)), divida, uid, id)
        .run();
    }
    if (a && (dep > (+(c.casino && c.casino.sn) || 0) || deu)) {
      c.gold = Math.min(+c.gold || 0, Math.max(0, +a.g || 0));
      c.fichas = Math.min(+c.fichas || 0, Math.max(0, +a.f || 0));
      data = JSON.stringify(c);
      try {
        const at = JSON.parse(a.d),
          dif = riqueza(c, at.lvl) - riqueza(at, at.lvl) - 1;
        if (dif > 1)
          await env.DB.prepare(
            "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.b.dv', COALESCE(json_extract(srv, '$.b.dv'), 0) + ?) WHERE user_id = ? AND id = ?",
          )
            .bind(dif, uid, id)
            .run();
      } catch (e) {}
    }
  }
  const [, volta] = await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO backups (user_id, char_id, name, lvl, data, created, why) SELECT user_id, id, name, lvl, data, ?, 'antes de restaurar' FROM chars WHERE user_id = ? AND id = ? AND data <> ?",
    ).bind(now, uid, id, data),
    env.DB.prepare(
      'INSERT INTO chars (user_id, id, name, cls, lvl, data, rev, sid, updated, deleted) SELECT ?1, ?2, ?3, ?4, ?5, ?6, 1, NULL, ?7, 0 WHERE (SELECT COUNT(*) FROM chars WHERE user_id = ?1 AND deleted = 0 AND id <> ?2) < ?8 ON CONFLICT(user_id, id) DO UPDATE SET name = excluded.name, cls = excluded.cls, lvl = excluded.lvl, data = excluded.data, rev = chars.rev + 1, sid = NULL, updated = excluded.updated, deleted = 0',
    ).bind(uid, id, clip(c.name, 40), clip(c.cls, 20), c.lvl | 0 || 1, data, now, MAX_CHARS),
  ]);
  if (!volta.meta.changes) return err(`A conta já tem ${MAX_CHARS} personagens. Apague um antes de restaurar.`);
  if (uid !== u.id) {
    const stub = env.WORLD.get(env.WORLD.idFromName('aldor'));
    await stub.fetch('https://mundo/mod', {
      method: 'POST',
      body: JSON.stringify({ act: 'reload', uid, why: 'O ADM restaurou um personagem seu.' }),
    });
  }
  return json({ ok: true, name: c.name, lvl: c.lvl });
}

/* com login: u é a conta */
export const rotas = {
  'PUT /api/save': salva,
  'POST /api/entrar': entraNoJogo,
  'GET /api/backups': copias,
  'POST /api/restore': restaura,
};
