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
import { aparelhoDe, aparelhoNovo, isAdmin, newSession } from '../../servicos/sessao.js';
import { mundo } from '../../servicos/mundo-vivo.js';

/* as senhas que todo mundo tenta primeiro */
const FRACAS =
  /^(12345678\d*|87654321|1{8,}|0{8,}|(\w)\2{7,}|abcd(ef|1234)\w*|qwerty\w*|asdf\w*|senha\d*|minhasenha\d*|password\d*|reinosdealdor\d*|aldor\d*)$/i;
const senhaRuim = (s, login, email) =>
  s.length < 8 || s.length > 128
    ? 'A senha precisa ter de 8 a 128 caracteres.'
    : FRACAS.test(s) || s.toLowerCase() === login.toLowerCase() || s.toLowerCase() === email.toLowerCase()
      ? 'Essa senha é fácil de adivinhar. Escolha outra.'
      : '';
/* resposta que manda a sessão e a marca do aparelho */
const comCookies = (r, ...L) => {
  for (const c of L) r.headers.append('set-cookie', c);
  return r;
};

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
  const ruim = senhaRuim(pass, login, email);
  if (ruim) return err(ruim);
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
  return comCookies(
    json({ login, adm: !!adm, data: null, revs: {} }),
    await newSession(env, uid, req),
    await aparelhoNovo(env, uid, req),
  );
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
  const u = await env.DB.prepare('SELECT * FROM users WHERE login = ? OR email = ?').bind(id, id.toLowerCase()).first();
  /* e pela conta de verdade: tentar com o login e depois com o e-mail dava o dobro de chances */
  /* v193: o aparelho em que a pessoa já entrou tem a conta dele. Antes, errar a senha de alguém de propósito trancava o dono junto */
  const ap = u ? await aparelhoDe(env, u.id, req) : '',
    conta = u ? (ap ? 'd' + u.id + ':' + ap : 'u' + u.id) : '';
  if ((!ap && (await tooMany(env, alvo))) || (conta && (await tooMany(env, conta))))
    return err('Muitas tentativas nesta conta. Espere 15 minutos.', 429);
  const h = u ? await pbkdf2(pass, u.salt) : await pbkdf2(pass, 'x'.repeat(32));
  if (!u || !safeEq(h, u.pass)) {
    await failed(env, ip);
    if (!ap) await failed(env, alvo); // também por conta, para quem troca de endereço
    if (conta) await failed(env, conta);
    return err('Login ou senha incorretos.', 401);
  }
  if (u.banned) return err('Esta conta está bloqueada.', 403);
  return comCookies(
    json({ login: u.login, adm: await isAdmin(env, u), ...(await loadAccount(env, u.id)) }),
    await newSession(env, u.id, req),
    ...(ap ? [] : [await aparelhoNovo(env, u.id, req)]),
  );
}

/* sai de todos os outros aparelhos, inclusive de quem estiver jogando neles agora */
async function sairDosOutros(env, u) {
  const r = await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token <> ?').bind(u.id, u.token).run();
  await mundo(env, { act: 'sessao', uid: u.id, fica: u.token.slice(0, 16) }).catch(() => 0);
  return r.meta.changes || 0;
}
async function sairDeTodos({ env, u }) {
  return json({ ok: true, n: await sairDosOutros(env, u) });
}
/* trocar a senha pede a atual e tira os outros aparelhos da conta */
async function trocaSenha({ req, env, u }) {
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Pedido inválido.');
  }
  const k = 's' + u.id,
    atual = String(b.atual || ''),
    nova = String(b.nova || '');
  if (await tooMany(env, k)) return err('Muitas tentativas. Espere 15 minutos.', 429);
  if (!atual || atual.length > 128) return err('Escreva a senha atual.');
  const r = await env.DB.prepare('SELECT pass, salt FROM users WHERE id = ?').bind(u.id).first();
  if (!safeEq(await pbkdf2(atual, r.salt), r.pass)) {
    await failed(env, k);
    return err('A senha atual não é essa.', 403);
  }
  const ruim = senhaRuim(nova, u.login, u.email);
  if (ruim) return err(ruim);
  if (nova === atual) return err('A senha nova precisa ser diferente da atual.');
  const salt = rand(16);
  await env.DB.prepare('UPDATE users SET pass = ?, salt = ? WHERE id = ?')
    .bind(await pbkdf2(nova, salt), salt, u.id)
    .run();
  return json({ ok: true, n: await sairDosOutros(env, u) });
}

async function saiDaConta({ req, env }) {
  const t = cookie(req, 'aldor_s');
  if (t)
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?')
      .bind(await sha(t))
      .run();
  return json({ ok: true }, 200, { 'set-cookie': 'aldor_s=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
}

async function minhaConta({ req, env, u }) {
  return comCookies(
    json({ login: u.login, adm: await isAdmin(env, u), ...(await loadAccount(env, u.id)) }),
    ...((await aparelhoDe(env, u.id, req)) ? [] : [await aparelhoNovo(env, u.id, req)]), // quem já estava dentro também ganha a marca
  );
}

/* sem login */
export const publicas = {
  'POST /api/register': criaConta,
  'POST /api/login': entraNaConta,
  'POST /api/logout': saiDaConta,
};

/* com login: u é a conta */
export const rotas = {
  'GET /api/me': minhaConta,
  'POST /api/senha': trocaSenha,
  'POST /api/sairtodos': sairDeTodos,
};
