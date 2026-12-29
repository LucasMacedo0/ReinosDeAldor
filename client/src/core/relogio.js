import './util.js'; // ordem de carga
/* =====================================================================
   RELÓGIO DO SERVIDOR (v48) — hora do jogo, clima e rotina dos NPCs vêm
   daqui, e este relógio vem do servidor. Mudar a hora do computador não
   muda nada, e todo mundo vê a mesma hora. Só o ADM altera (no servidor).
   1 minuto de verdade = 1 hora no jogo.
   ===================================================================== */
const RELOGIO = (() => {
  const s = window.__SRV_T || null;
  let base = s ? s.t : 0,
    at = s ? s.at : 0,
    off = 0,
    cl = null,
    es = '';
  return Object.freeze({
    agora: () => (base ? base + performance.now() - at : Date.now()),
    acerta(m) {
      if (m.agora) {
        base = +m.agora;
        at = performance.now();
      }
      if ('off' in m) off = +m.off || 0;
      if ('cl' in m) cl = m.cl || null;
      if ('es' in m) es = m.es || '';
    },
    get off() {
      return off;
    },
    est: () => es,
    clima: () => (cl && cl.ate > RELOGIO.agora() ? cl.t : null),
  });
})();
/* estação de agora: quem responde é motor/desenho/estacoes.js, que carrega depois */
const EPOCA = { fn: null };
const epoca = () => (EPOCA.fn ? EPOCA.fn() : '');
/* número fixo entre 0 e 1 para cada combinação: o mesmo em todos os computadores */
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

export { RELOGIO, sorteio, EPOCA, epoca };
