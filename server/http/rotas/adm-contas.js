/* Rotas do ADM sobre contas: lista, poderes, banir, expulsar e silenciar. Cada uma confere o ADM. */
import { body } from '../../comum/pedido.js';
import { err, json } from '../../comum/resposta.js';
import { clip } from '../../comum/texto.js';
import { admLog } from '../../persistencia/registro.js';
import { mundo } from '../../servicos/mundo-vivo.js';
import { isAdmin } from '../../servicos/sessao.js';

async function listaContas({ env, u }) {
  if (!(await isAdmin(env, u))) return err('Só o ADM.', 403);
  const r = await env.DB.prepare(
    'SELECT id, login, email, adm, banned, created FROM users ORDER BY id DESC LIMIT 200',
  ).all();
  return json(r.results);
}

async function mudaConta({ req, env, u }) {
  if (!(await isAdmin(env, u))) return err('Só o ADM.', 403);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const id = +b.id;
  if (!id || id === u.id) return err('Inválido.');
  if ('adm' in b) {
    await env.DB.prepare('UPDATE users SET adm = ? WHERE id = ?')
      .bind(b.adm ? 1 : 0, id)
      .run();
    const q = await env.DB.prepare('SELECT id, login, adm FROM users WHERE id = ?').bind(id).first();
    await mundo(env, { act: 'poder', uid: id, adm: (await isAdmin(env, q)) ? 1 : 0 });
  }
  if ('banned' in b) {
    await env.DB.prepare('UPDATE users SET banned = ? WHERE id = ?')
      .bind(b.banned ? 1 : 0, id)
      .run();
    if (b.banned) {
      await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run();
      await mundo(env, { act: 'ban', uid: id }); // quem está jogando cai na hora
    }
  }
  return json({ ok: true });
}

async function modera({ req, env, u }) {
  // banir / desbanir / expulsar / lista de quem está online
  if (!(await isAdmin(env, u))) return err('Só o ADM.', 403);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const act = String(b.act || ''),
    name = clip(String(b.name || '').trim(), 24);
  if (!['ban', 'unban', 'kick', 'list', 'mute', 'unmute'].includes(act)) return err('Inválido.');
  const stub = env.WORLD.get(env.WORLD.idFromName('aldor'));
  const ask = async o => (await stub.fetch('https://mundo/mod', { method: 'POST', body: JSON.stringify(o) })).json();
  if (act === 'list') return json(await ask({ act: 'list' }));
  // o nome pode ter espaços ("A Super Cura"): tenta do texto inteiro para o menor; o que sobrar é o motivo
  const words = String(b.q || name)
    .replace(/["“”]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 12);
  if (!words.length) return err('Escreva o nome do jogador.');
  let t = null,
    why = String(b.why || ''),
    shown = name;
  for (let i = words.length; i >= 1 && !t; i--) {
    const n = clip(words.slice(0, i).join(' '), 24);
    t = await env.DB.prepare('SELECT id, login, adm FROM users WHERE login = ?').bind(n).first();
    if (!t) {
      const r = await ask({ act: 'find', name: n });
      if (r.uid) t = await env.DB.prepare('SELECT id, login, adm FROM users WHERE id = ?').bind(r.uid).first();
    }
    if (t) {
      shown = n;
      if (b.q) why = words.slice(i).join(' ');
    }
  }
  for (let i = words.length; i >= 1 && !t; i--) {
    const n = clip(words.slice(0, i).join(' '), 24),
      r = await ask({ act: 'find', name: n, pre: 1 });
    if (r.many) return err(`Mais de um jogador online começa com "${n}". Escreva o nome inteiro.`);
    if (r.uid) {
      t = await env.DB.prepare('SELECT id, login, adm FROM users WHERE id = ?').bind(r.uid).first();
      shown = r.name || n;
      if (b.q) why = words.slice(i).join(' ');
    }
  }
  if (!t)
    return err(
      `Jogador "${words.join(' ')}" não encontrado. Use o login da conta ou o nome do personagem que está online (veja com /online).`,
      404,
    );
  if (t.id === u.id && act !== 'unmute') return err('Você não pode fazer isso com a sua própria conta.');
  if (
    (act === 'ban' || act === 'kick' || act === 'mute') &&
    (t.adm || (env.ADMIN_LOGIN && t.login.toLowerCase() === env.ADMIN_LOGIN.toLowerCase()))
  )
    return err('Não dá para banir, expulsar ou silenciar outro ADM. Tire o ADM dele antes.');
  if (act === 'ban' || act === 'unban') {
    await env.DB.prepare('UPDATE users SET banned = ? WHERE id = ?')
      .bind(act === 'ban' ? 1 : 0, t.id)
      .run();
    if (act === 'ban') await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(t.id).run();
  }
  let min = 60;
  if (act === 'mute') {
    const q = /^(\d{1,5})\b\s*(.*)$/.exec(why.trim());
    if (q) {
      min = Math.max(1, Math.min(10080, +q[1]));
      why = q[2];
    }
  }
  let on = false;
  if (act !== 'unban') on = (await ask({ act, uid: t.id, min, why: clip(why, 120) })).n > 0;
  await admLog(
    env,
    u,
    `${{ ban: 'baniu', unban: 'desbaniu', kick: 'expulsou', mute: `silenciou por ${min} min`, unmute: 'deixou falar de novo' }[act]}: ${shown}${why ? ' (' + clip(why, 80) + ')' : ''}`,
  );
  return json({ ok: true, login: shown, online: on, min });
}

/* com login: u é a conta */
export const rotas = {
  'GET /api/admin/users': listaContas,
  'POST /api/admin/user': mudaConta,
  'POST /api/admin/mod': modera,
};
