/* Junta tabelas { chave: função } num Map só: o que vem do jogador nunca alcança propriedades herdadas de um objeto.
   Chave repetida é erro na partida do servidor, para uma rota ou mensagem nunca esconder outra. */

export function tabela(...grupos) {
  const M = new Map();
  for (const g of grupos)
    for (const [k, f] of Object.entries(g)) {
      if (M.has(k)) throw new Error('chave repetida: ' + k);
      M.set(k, f);
    }
  return M;
}
