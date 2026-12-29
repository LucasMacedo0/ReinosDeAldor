/* Rotas de conta: criar, entrar, sair e carregar. */
import { EMAIL_RE, LOGIN_RE } from '../../config.js';
import { rand } from '../../comum/numeros.js';
import { body, cookie } from '../../comum/pedido.js';
import { err, json } from '../../comum/resposta.js';
import { clip } from '../../comum/texto.js';
import { loadAccount } from '../../servicos/conta.js';
import { recusou } from '../../servicos/cobranca.js';
import { failed, tooMany } from '../../servicos/limites.js';
import { pbkdf2, safeEq, sha } from '../../servicos/senha.js';
import { isAdmin, newSession } from '../../servicos/sessao.js';

async function criaConta({ req, env, ip }) {
  if (await tooMany(env, ip)) return err('Muitas tentativas. Espere 15 minutos.', 429);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Pedido inválido.');
  }
  const login = String(b.login || '').trim(),
    email = String(b.email || '')
      .trim()
      .toLowerCase(),
    pass = String(b.senha || '');
  const novas = await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE ip = ? AND ts > ?')
    .bind('r' + ip, Date.now() - 3600e3)
    .first();
  if (ip !== 'local' && novas.n >= 15)
    return err('Muitas contas novas neste endereço. Tente de novo em uma hora.', 429);
  if (!LOGIN_RE.test(login)) return err('O login precisa ter de 3 a 20 letras, números ou _.');
  if (!EMAIL_RE.test(email) || email.length > 254) return err('E-mail inválido.');
  if (pass.length < 8 || pass.length > 128) return err('A senha precisa ter de 8 a 128 caracteres.');
  if (await env.DB.prepare('SELECT 1 FROM users WHERE login = ? OR email = ?').bind(login, email).first()) {
    await failed(env, ip);
    return err('Esse login ou e-mail já está em uso.', 409);
  }
  const salt = rand(16),
    hash = await pbkdf2(pass, salt),
    first = !(await env.DB.prepare('SELECT 1 FROM users LIMIT 1').first());
  const adm = first || (env.ADMIN_LOGIN && login.toLowerCase() === env.ADMIN_LOGIN.toLowerCase()) ? 1 : 0; // a primeira conta criada vira ADM
  let r;
  try {
    r = await env.DB.prepare('INSERT INTO users (login, email, pass, salt, adm, created) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(login, email, hash, salt, adm, Date.now())
      .run();
  } catch (e) {
    if (!recusou(e)) throw e;
    return err('Esse login ou e-mail já está em uso.', 409); // dois pedidos juntos: o segundo dava erro no servidor
  }
  const uid = r.meta.last_row_id;
  await failed(env, 'r' + ip);
  return json({ login, adm: !!adm, data: null, revs: {} }, 200, { 'set-cookie': await newSession(env, uid, req) });
}

async function entraNaConta({ req, env, ip }) {
  if (await tooMany(env, ip)) return err('Muitas tentativas. Espere 15 minutos.', 429);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Pedido inválido.');
  }
  const id = String(b.id || '').trim(),
    pass = String(b.senha || '');
  if (!id || !pass || id.length > 254 || pass.length > 128) return err('Preencha login e senha.');
  const alvo = 'l' + clip(id.toLowerCase(), 60);
  if (await tooMany(env, alvo)) return err('Muitas tentativas nesta conta. Espere 15 minutos.', 429); // também por conta, para quem troca de endereço
  const u = await env.DB.prepare('SELECT * FROM users WHERE login = ? OR email = ?').bind(id, id.toLowerCase()).first();
  /* e pela conta de verdade: tentar com o login e depois com o e-mail dava o dobro de chances */
  const conta = u ? 'u' + u.id : '';
  if (conta && (await tooMany(env, conta))) return err('Muitas tentativas nesta conta. Espere 15 minutos.', 429);
  const h = u ? await pbkdf2(pass, u.salt) : await pbkdf2(pass, 'x'.repeat(32));
  if (!u || !safeEq(h, u.pass)) {
    await failed(env, ip);
    await failed(env, alvo);
    if (conta) await failed(env, conta);
    return err('Login ou senha incorretos.', 401);
  }
  if (u.banned) return err('Esta conta está bloqueada.', 403);
  return json({ login: u.login, adm: await isAdmin(env, u), ...(await loadAccount(env, u.id)) }, 200, {
    'set-cookie': await newSession(env, u.id, req),
  });
}

async function saiDaConta({ req, env }) {
  const t = cookie(req, 'aldor_s');
  if (t)
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?')
      .bind(await sha(t))
      .run();
  return json({ ok: true }, 200, { 'set-cookie': 'aldor_s=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
}

async function minhaConta({ env, u }) {
  return json({ login: u.login, adm: await isAdmin(env, u), ...(await loadAccount(env, u.id)) });
}

/* sem login */
export const publicas = {
  'POST /api/register': criaConta,
  'POST /api/login': entraNaConta,
  'POST /api/logout': saiDaConta,
};

/* com login: u é a conta */
export const rotas = { 'GET /api/me': minhaConta };
