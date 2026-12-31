/* Abre o WebSocket: confere a origem e entrega a conexão ao Durable Object World. */
import { err } from '../../comum/resposta.js';
import { isAdmin } from '../../servicos/sessao.js';

async function abreWebSocket({ req, env, url, u }) {
  if (req.headers.get('upgrade') !== 'websocket') return err('WebSocket', 426);
  const o = req.headers.get('origin');
  if (o && o !== url.origin) return err('origem recusada', 403);
  const id = env.WORLD.idFromName('aldor'),
    stub = env.WORLD.get(id);
  const fwd = new URL(req.url);
  fwd.search = `?uid=${u.id}&login=${encodeURIComponent(u.login)}&adm=${(await isAdmin(env, u)) ? 1 : 0}&s=${u.token.slice(0, 16)}`;
  return stub.fetch(new Request(fwd, req));
}

/* com login: u é a conta */
export const rotas = { '* /api/ws': abreWebSocket };
