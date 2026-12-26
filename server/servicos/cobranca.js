/* Gasto de ouro feito no servidor. Devolve cn, que o jogo guarda para não cobrar duas vezes. */
import { srvDe } from './progresso.js';
import { isAdmin } from './sessao.js';

/* v106: gasto feito numa rota do servidor (aventureiro, guilda, doação). Entra na mesma conta do cassino: quem não descontar no próprio jogo paga na conferência.
   Devolve o número do lançamento, 0 para o ADM e -1 se falta ouro */
export const junta = P => {
  while (P.length > 300) {
    const a = P.shift();
    P[0] = [P[0][0], a[1] + P[0][1], a[2]];
  }
  return P;
};

export async function cobra(env, u, id, custo) {
  if (await isAdmin(env, u)) return 0;
  for (let k = 0; k < 3; k++) {
    const r = await env.DB.prepare(
      "SELECT srv, json_extract(data, '$.gold') AS g, json_extract(data, '$.casino.sn') AS sn FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
    )
      .bind(u.id, id)
      .first();
    if (!r) return -1;
    const s = srvDe(r),
      C = s.cas || { n: 0, q: [] },
      ja = Math.max((s.b || {}).cn || 0, 0),
      pend = C.q.filter(q => q[0] > ja),
      g = (+r.g || 0) + pend.reduce((a, q) => a + Math.min(0, q[1]), 0);
    if (g < custo * 0.98) return -1;
    const n = C.n + 1;
    pend.push([n, -custo, Date.now()]);
    const up = await env.DB.prepare(
      "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.cas', json(?)) WHERE user_id = ? AND id = ? AND COALESCE(json_extract(srv, '$.cas.n'), 0) = ?",
    )
      .bind(JSON.stringify({ n, q: junta(pend) }), u.id, id, C.n)
      .run();
    if (up.meta.changes) return n;
  }
  return -1;
}
