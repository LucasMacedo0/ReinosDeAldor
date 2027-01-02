/* v198: o banco às vezes falha por um instante. Um prêmio que não fica anotado é tirado depois pela conferência, e quem paga é o
   jogador: leitura e anotação de prêmio tentam três vezes */
export async function teima(faz) {
  for (let n = 1; ; n++)
    try {
      return await faz();
    } catch (e) {
      if (n >= 3) throw e;
      await new Promise(r => setTimeout(r, 200 * n));
    }
}
