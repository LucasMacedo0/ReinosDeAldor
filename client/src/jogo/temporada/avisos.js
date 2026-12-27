/* Temporada: os lugares do jogo avisam por aqui o que o herói fez. Sem dependências de propósito;
   quem escuta (jogo/temporada/temporada.js) se registra ao carregar. */
export const TPEV = { fn: null };
export function tpEv(k, x) {
  if (TPEV.fn) TPEV.fn(k, x);
}
