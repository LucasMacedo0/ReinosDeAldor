/* Freio de repetição: no máximo n vezes a cada ms para a mesma chave. Cada freio criado tem a própria memória. */

export const criaFreio = max => {
  const memoria = new Map();
  return (k, n, ms) => {
    const t = Date.now(),
      L = (memoria.get(k) || []).filter(x => t - x < ms);
    if (L.length >= n) return true;
    L.push(t);
    memoria.delete(k); // volta para o fim: com a memória cheia sai a chave parada há mais tempo, e não a que está em uso
    memoria.set(k, L);
    if (memoria.size > max) memoria.delete(memoria.keys().next().value);
    return false;
  };
};
