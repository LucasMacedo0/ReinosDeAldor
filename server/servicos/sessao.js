/* Sessão no cookie aldor_s e quem é ADM. */
import { SESSION_DAYS } from '../config.js';
import { rand } from '../comum/numeros.js';
import { cookie } from '../comum/pedido.js';
import { sha } from './senha.js';

export async function userOf(req, env) {
  const t = cookie(req, 'aldor_s');
  if (!t || !/^[0-9a-f]{64}$/.test(t)) return null;
  const r = await env.DB.prepare(
    'SELECT u.id, u.login, u.email, u.adm, u.banned, s.expires FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?',
  )
    .bind(await sha(t))
    .first();
  if (!r || r.expires < Date.now() || r.banned) return null;
  return r;
}

export async function newSession(env, uid, req) {
  const t = rand(32),
    exp = Date.now() + SESSION_DAYS * 864e5;
  await env.DB.prepare('INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)')
    .bind(await sha(t), uid, exp)
    .run();
  await env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()).run();
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `aldor_s=${t}; HttpOnly${secure}; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`;
}

export async function isAdmin(env, u) {
  if (!u) return false;
  if (u.adm) return true;
  const a = (env.ADMIN_LOGIN || '').toLowerCase();
  return !!a && u.login.toLowerCase() === a;
}
