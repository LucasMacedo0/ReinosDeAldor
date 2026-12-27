/* Rotas dos ranks. */
import { err, json } from '../../comum/resposta.js';
import { ranks } from '../../servicos/ranks.js';

async function rankPvp({ env }) {
  const r = await env.DB.prepare(
    'SELECT p.name, p.pts, p.w, p.l FROM pvp p JOIN users u ON u.id = p.user_id WHERE u.adm = 0 AND u.banned = 0 AND LOWER(u.login) <> ? ORDER BY p.pts DESC, p.w DESC LIMIT 50',
  )
    .bind(String(env.ADMIN_LOGIN || '').toLowerCase())
    .all();
  return json(r.results);
}

async function listaRank({ env, url }) {
  const t = url.searchParams.get('t');
  if (!['poder', 'nivel', 'pvp', 'pve', 'torre', 'dupla', 'raide', '5x5', 'guilda'].includes(t))
    return err('Rank inválido.');
  return json(await ranks(env, t, url.searchParams.get('e') === 'global'));
}

/* sem login */
export const publicas = { 'GET /api/rank': rankPvp, 'GET /api/ranks': listaRank };
