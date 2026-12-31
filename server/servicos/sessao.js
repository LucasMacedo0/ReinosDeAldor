/* Sessão no cookie aldor_s e quem é ADM. */
import { SESSION_DAYS } from '../config.js';
import { rand } from '../comum/numeros.js';
import { cookie } from '../comum/pedido.js';
import { sha } from './senha.js';
import { mac } from './selo.js';

export async function userOf(req, env) {
  const t = cookie(req, 'aldor_s');
  if (!t || !/^[0-9a-f]{64}$/.test(t)) return null;
  const r = await env.DB.prepare(
    'SELECT u.id, u.login, u.email, u.adm, u.banned, s.expires, s.token FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?',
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

/* aparelho conhecido: marca assinada que fica no navegador de quem já entrou nesta conta. Quem tem não é trancado quando outra pessoa
   erra a senha de propósito (contas.js). Sozinha ela não abre nada */
export async function aparelhoNovo(env, uid, req) {
  const n = rand(8),
    secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `aldor_d=${uid}.${n}.${await mac(env, `d|${uid}|${n}`)}; HttpOnly${secure}; SameSite=Lax; Path=/api/; Max-Age=${365 * 86400}`;
}
export async function aparelhoDe(env, uid, req) {
  const [u, n, h] = String(cookie(req, 'aldor_d') || '').split('.');
  return +u === uid && /^[0-9a-f]{16}$/.test(n || '') && h === (await mac(env, `d|${uid}|${n}`)) ? n : '';
}

export async function isAdmin(env, u) {
  if (!u) return false;
  if (u.adm) return true;
  const a = (env.ADMIN_LOGIN || '').toLowerCase();
  return !!a && u.login.toLowerCase() === a;
}
