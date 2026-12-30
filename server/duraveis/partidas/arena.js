/* Medidas da arena do chefe gigante e força de cada golpe. */
import { ARENA_B } from '../../regras.js';

export const [BX, BY] = ARENA_B;
export const R_MIN = 15 * 60e3;

export const SELOS = [
  [8, 14],
  [29, 14],
  [18, 27],
  [7, 25],
  [30, 25],
];

export const NOPAPO = ['juntos', 'aura', 'furia', 'frio', 'escuro', 'selos'];
export const at = (p, x, y, r) => Math.hypot(p.x - x, (p.y - y) / 0.8) <= r + 0.35;
export const mist = L => L.slice().sort(() => Math.random() - 0.5);

export const PCT = {
  impacto: 0.62,
  meteoros: 0.55,
  faixas: 0.7,
  cruz: 0.62,
  anel: 0.78,
  cone: 0.78,
  giro: 0.3,
  pocas: 0.13,
  onda: 0.62,
  marca: 0.85,
  puxa: 0.95,
  xadrez: 0.74,
  linhas: 0.6,
  abrigo: 1.05,
  bote: 0.3,
  tiro: 0.34,
};

export const ang = (a, b) => {
  let d = (a - b) % 6.28319;
  if (d > Math.PI) d -= 6.28319;
  if (d < -Math.PI) d += 6.28319;
  return Math.abs(d);
};
