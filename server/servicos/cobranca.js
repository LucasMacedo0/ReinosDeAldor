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

/* cobra e entrega na mesma transação do banco: ou tudo fica gravado, ou nada. depois(srv) devolve as gravações da entrega
   (ou um texto, se não puder mais). Assim uma falha no meio não perde o ouro nem dá o prêmio de graça.
   o.fichas = o gasto é em fichas (cada uma vale 10 de ouro). Uma gravação que não pode mais valer deixa vazia uma coluna
   obrigatória (NOT NULL), e o banco desfaz a transação inteira. */
export async function cobra(env, u, id, custo, depois, o = {}) {
  const le = () =>
    env.DB.prepare(
      "SELECT srv, json_extract(data, '$.gold') AS g, json_extract(data, '$.fichas') AS f FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
    )
      .bind(u.id, id)
      .first();
  const adm = await isAdmin(env, u);
  for (let k = 0; k < 3; k++) {
    const r = await le();
    if (!r) return -1;
    const s = srvDe(r),
      Q = depois(s);
    if (typeof Q === 'string') return Q;
    if (adm) {
      if (Q.length) await env.DB.batch(Q);
      return 0;
    }
    const C = s.cas || { n: 0, q: [] },
      ja = Math.max((s.b || {}).cn || 0, 0),
      pend = C.q.filter(q => q[0] > ja),
      deve = pend.reduce((a, q) => a + Math.min(0, q[1]), 0),
      g = +r.g || 0,
      f = +r.f || 0;
    if (o.fichas ? f * 10 < custo || f * 10 + g + deve < custo : g + deve < custo * 0.98) return -1;
    const n = C.n + 1;
    pend.push([n, -custo, Date.now()]);
    try {
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE chars SET user_id = CASE WHEN deleted = 0 AND COALESCE(json_extract(srv, '$.cas.n'), 0) = ?1 THEN user_id END, srv = json_set(COALESCE(srv, '{}'), '$.cas', json(?2)) WHERE user_id = ?3 AND id = ?4",
        ).bind(C.n, JSON.stringify({ n, q: junta(pend) }), u.id, id),
        ...Q,
      ]);
      return n;
    } catch (e) {
      if (!/NOT NULL constraint failed: chars\.user_id/.test(String(e && e.message))) throw e; // outro gasto entrou no meio: lê de novo
    }
  }
  return -1;
}

/* a gravação falhou porque a condição dela deixou de valer (coluna obrigatória vazia ou linha repetida)? */
export const recusou = e => /(NOT NULL|UNIQUE) constraint failed/.test(String(e && e.message));
