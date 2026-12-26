/* Salão da guilda: decoração e troféus. */
import { nomeOk } from './nomes.js';

/* salão da guilda: quantas opções cada peça tem (a lista fica em client/src/jogo/casa/salao-guilda.js, SAL_OP) */
export const SAL_N = { fundo: 5, guarda: 6, est: 7, piso: 5, tap: 6, mesa: 3, esq: 6, dir: 6 };
export const SAL_P = 50e3;
const SAL_T = new Map();

export async function salao(env, g, m) {
  const r = await env.DB.prepare('SELECT d FROM guild_sal WHERE guild_id = ?').bind(g.id).first();
  let t = SAL_T.get(g.id);
  if (!t || Date.now() - t.t > 3e5) {
    const L = (
        await env.DB.prepare(
          "SELECT c.name AS n, c.user_id AS u, json_extract(c.data, '$.raide.5') AS a, json_extract(c.data, '$.raide.10') AS b, json_extract(c.data, '$.torre.f') AS f FROM guild_mem m JOIN chars c ON c.user_id = m.user_id AND c.deleted = 0 WHERE m.guild_id = ?",
        )
          .bind(g.id)
          .all()
      ).results,
      N = v => Math.max(0, Math.floor(+v || 0)),
      top = L.reduce((x, y) => (N(y.f) > N(x.f) ? y : x), { f: 0, n: '' });
    t = {
      t: Date.now(),
      r5: L.reduce((s, x) => s + N(x.a), 0),
      r10: L.reduce((s, x) => s + N(x.b), 0),
      torre: N(top.f),
      tn: top.n && nomeOk(top.n, top.u),
    };
    SAL_T.set(g.id, t);
    if (SAL_T.size > 200) SAL_T.clear();
  }
  return {
    g: { id: g.id, nome: g.nome, icone: g.icone, lvl: g.lvl },
    d: JSON.parse((r && r.d) || '{}'),
    tro: { r5: t.r5, r10: t.r10, torre: t.torre, tn: t.tn },
    pode: m.cargo >= 2 ? 1 : 0,
    ouro: Math.round(g.ouro),
  };
}
