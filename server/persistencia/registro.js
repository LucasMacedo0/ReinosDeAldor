/* Nome que os outros veem e registro das ações do ADM. */
import { clip } from '../comum/texto.js';
import { nomeOk } from '../servicos/nomes.js';

/* nome do personagem (o do id ou o mais recente): é o que os outros veem no lugar do login, com o mesmo filtro do mundo */
export async function apelido(env, uid, id = '') {
  const r = await env.DB.prepare(
    'SELECT name FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY id = ? DESC, updated DESC LIMIT 1',
  )
    .bind(uid, id)
    .first();
  return r && r.name ? nomeOk(r.name, uid) : 'Um jogador';
}

export async function admLog(env, u, what) {
  await env.DB.prepare('INSERT INTO admlog (user_id, login, what, ts) VALUES (?, ?, ?, ?)')
    .bind(u.id, u.login, clip(what, 200), Date.now())
    .run();
}
