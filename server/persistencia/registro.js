/* Nome que os outros veem e registro das ações do ADM. */
import { clip } from '../comum/texto.js';

/* nome do personagem mais recente: é o que os outros veem no lugar do login */
export async function apelido(env, uid) {
  const r = await env.DB.prepare(
    'SELECT name FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY updated DESC LIMIT 1',
  )
    .bind(uid)
    .first();
  return (r && r.name) || 'Um jogador';
}

export async function admLog(env, u, what) {
  await env.DB.prepare('INSERT INTO admlog (user_id, login, what, ts) VALUES (?, ?, ?, ?)')
    .bind(u.id, u.login, clip(what, 200), Date.now())
    .run();
}
