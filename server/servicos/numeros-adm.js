/* Números para o painel do ADM: visitas, níveis e vitórias por classe. */
import { diaBR } from '../comum/numeros.js';

/* painel de números do ADM: quem entrou, onde param e que classe vence */
export async function numeros(env) {
  const h = diaBR(),
    de = h - 13,
    ini = d => d * 864e5 + 3 * 36e5,
    q = (s, ...a) => env.DB.prepare(s).bind(...a);
  const [V, N, P, L, C, PL, R] = await env.DB.batch([
    q('SELECT dia, COUNT(*) AS n FROM visitas WHERE dia >= ? GROUP BY dia', de),
    q(
      'SELECT CAST((created - 10800000) / 86400000 AS INTEGER) AS dia, COUNT(*) AS n FROM users WHERE created >= ? GROUP BY dia',
      ini(de),
    ),
    q('SELECT dia, n FROM picos WHERE dia >= ?', de),
    q(
      `SELECT lvl, CASE WHEN updated < ? THEN 1 ELSE 0 END AS parou, COUNT(*) AS n FROM (SELECT user_id, MAX(lvl) AS lvl, MAX(updated) AS updated FROM chars WHERE deleted = 0 GROUP BY user_id) GROUP BY lvl, parou`,
      Date.now() - 3 * 864e5,
    ),
    q('SELECT cls, COUNT(*) AS n, AVG(lvl) AS lvl FROM chars WHERE deleted = 0 GROUP BY cls'),
    q('SELECT cls, tipo, v, d FROM placar'),
    q(
      'SELECT COUNT(DISTINCT u.id) AS novos, COUNT(DISTINCT v.user_id) AS volta FROM users u LEFT JOIN visitas v ON v.user_id = u.id AND v.dia = CAST((u.created - 10800000) / 86400000 AS INTEGER) + 1 WHERE u.created >= ? AND u.created < ?',
      ini(h - 14),
      ini(h - 1),
    ),
  ]);
  const m = L => Object.fromEntries(L.results.map(r => [r.dia, r.n])),
    v = m(V),
    n = m(N),
    p = m(P);
  return {
    dias: Array.from({ length: 14 }, (_, i) => ({
      dia: ini(de + i),
      v: v[de + i] || 0,
      n: n[de + i] || 0,
      p: p[de + i] || 0,
    })),
    niveis: L.results,
    classes: C.results,
    placar: PL.results,
    volta: R.results[0],
  };
}
