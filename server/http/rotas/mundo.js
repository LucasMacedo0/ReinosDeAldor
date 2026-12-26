/* Rotas do mundo editado pelo ADM. Todos leem; só o ADM grava. */
import { MAX_WORLD } from '../../config.js';
import { err, json } from '../../comum/resposta.js';
import { admLog } from '../../persistencia/registro.js';
import { mundo } from '../../servicos/mundo-vivo.js';
import { isAdmin } from '../../servicos/sessao.js';

async function leMundo({ env }) {
  const r = await env.DB.prepare('SELECT k, v FROM world').all();
  const o = {};
  for (const x of r.results) o[x.k] = x.v;
  return json(o);
}

/* chave no fim do endereço. Endereço quebrado (um % solto) devolve '' */
const chaveDe = p => {
  try {
    return decodeURIComponent(p.slice(11));
  } catch (e) {
    return '';
  }
};

async function leChave({ env, p }) {
  const k = chaveDe(p);
  if (!k) return err('Chave inválida.');
  const r = await env.DB.prepare('SELECT v FROM world WHERE k = ?').bind(k).first();
  return json({ k, v: r ? r.v : null });
}

async function mudaChave({ req, env, m, p, u }) {
  if (!(await isAdmin(env, u))) return err('Só o ADM pode mudar o mundo.', 403);
  const k = chaveDe(p);
  if (!/^aldor-adm-[a-z0-9-]{1,40}$/.test(k)) return err('Chave inválida.');
  if (m === 'DELETE') {
    await env.DB.prepare('DELETE FROM world WHERE k = ?').bind(k).run();
    await mundo(env, { act: 'world', k, by: u.id });
    await admLog(env, u, 'voltou ao original: ' + k);
    return json({ ok: true });
  }
  const t = await req.text();
  if (t.length > MAX_WORLD) return err('Grande demais.', 413);
  let b;
  try {
    b = JSON.parse(t);
  } catch (e) {
    return err('Inválido.');
  }
  if (!b || typeof b.v !== 'string') return err('Inválido.');
  await env.DB.prepare(
    'INSERT INTO world (k, v, updated, by_user) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated = excluded.updated, by_user = excluded.by_user',
  )
    .bind(k, b.v, Date.now(), u.id)
    .run();
  const r = await mundo(env, { act: 'world', k, by: u.id });
  await admLog(env, u, 'salvou ' + k);
  return json({ ok: true, n: r.n || 0 });
}

/* sem login */
export const publicas = { 'GET /api/world': leMundo, 'GET /api/world/*': leChave };

/* com login: u é a conta */
export const rotas = { 'PUT /api/world/*': mudaChave, 'DELETE /api/world/*': mudaChave };
