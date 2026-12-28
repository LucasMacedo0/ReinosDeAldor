/* Conta do jogador: carrega os personagens e migra o formato antigo. */
import { CHAR_ID } from '../config.js';
import { clip } from '../comum/texto.js';
import { srvDe } from './progresso.js';

export const metaOf = d => {
  const o = { ...d };
  delete o.chars;
  delete o.adm;
  delete o.online;
  return o;
};

export async function loadAccount(env, uid) {
  let [cs, mt] = await env.DB.batch([
    env.DB.prepare('SELECT id, data, rev, srv FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY rowid').bind(uid),
    env.DB.prepare('SELECT data FROM metas WHERE user_id = ?').bind(uid),
  ]);
  let meta = mt.results[0] ? JSON.parse(mt.results[0].data) : null;
  if (!meta) {
    // conta do formato antigo (tudo num texto só): passa para o novo, sem apagar o antigo
    const old = await env.DB.prepare('SELECT data, updated FROM saves WHERE user_id = ?').bind(uid).first();
    if (!old && !cs.results.length) return { data: null, revs: {} };
    const d = old ? JSON.parse(old.data) : {}; // personagem salvo sem as preferências da conta também aparece
    meta = metaOf(d);
    const q = [
      env.DB.prepare('INSERT OR IGNORE INTO metas (user_id, data, updated) VALUES (?, ?, ?)').bind(
        uid,
        JSON.stringify(meta),
        old ? old.updated : Date.now(),
      ),
    ];
    for (const c of d.chars || [])
      if (c && CHAR_ID.test(String(c.id)))
        q.push(
          env.DB.prepare(
            'INSERT OR IGNORE INTO chars (user_id, id, name, cls, lvl, data, rev, sid, updated) VALUES (?, ?, ?, ?, ?, ?, 1, NULL, ?)',
          ).bind(uid, c.id, clip(c.name, 40), clip(c.cls, 20), c.lvl | 0 || 1, JSON.stringify(c), old.updated),
        );
    await env.DB.batch(q);
    cs = await env.DB.prepare('SELECT id, data, rev, srv FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY rowid')
      .bind(uid)
      .all();
  }
  const revs = {},
    chars = [];
  for (const r of cs.results) {
    revs[r.id] = r.rev;
    try {
      const c = JSON.parse(r.data),
        { fe, fg } = srvDe(r);
      if (fe && fe.n)
        c.fest = {
          loja: {},
          ...(c.fest || {}),
          s: +fe.s || 0,
          n: +fe.n || 0,
          w: fe.w || {},
          ...(fg > 0 ? { g: +fg } : {}),
        };
      chars.push(c);
    } catch (e) {}
  }
  return { data: { ...meta, chars }, revs };
}

const MIGR = new Set();

export async function loadAccountOnce(env, uid) {
  if (MIGR.has(uid)) return;
  if (MIGR.size > 5000) MIGR.clear();
  if (!(await env.DB.prepare('SELECT 1 FROM metas WHERE user_id = ?').bind(uid).first())) await loadAccount(env, uid);
  MIGR.add(uid);
}
