/* VIAJANTE MISTERIOSO — regras que o jogo e o servidor usam iguais (sem nada de tela aqui).
   A hora e a cidade saem do dia; o preço sai do nível. Quem decide a compra é o servidor. */
function sorteio(...a) {
  let h = 2166136261;
  for (const v of a) {
    const t = String(v);
    for (let i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= 124;
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const VJ_CIDADES = ['nevalia', 'aurora', 'porto'];
/* [id do visual, ouro por nível, mínimo] */
export const VJ_VENDA = [
  ['r_estradas', 300e3, 60e6],
  ['aura_andarilho', 500e3, 100e6],
  ['aura_ocaso', 800e3, 160e6],
  ['asa_horizonte', 1500e3, 300e6],
];
export const vjPreco = (q, lvl) => Math.max(q[2], Math.round(q[1] * Math.max(1, lvl)));
/* visita do dia: começa numa hora cheia entre 9h e 22h (Brasília) e dura 1 hora */
export function vjVisita(t) {
  const dia = Math.floor((t - 3 * 36e5) / 864e5),
    h = 9 + Math.floor(sorteio('vjh', dia) * 14),
    ini = dia * 864e5 + 3 * 36e5 + h * 36e5;
  return { dia, h, ini, fim: ini + 36e5, c: VJ_CIDADES[Math.floor(sorteio('vjc', dia) * 3)] };
}
export const vjAqui = t => {
  const v = vjVisita(t);
  return t >= v.ini && t < v.fim;
};
