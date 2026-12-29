/* Limites do PvP e limpeza dos dados que chegam durante a luta. */
import { clip } from '../comum/texto.js';

/* PvP: só os campos que a luta usa, sempre números dentro do limite */
export const nPv = (v, m) => {
  v = +v;
  return Number.isFinite(v) ? Math.max(0, Math.min(m, v)) : 0;
};

export function limpaPa(d) {
  const o = {};
  if (!d || typeof d !== 'object') return o;
  if ('x' in d) {
    o.x = nPv(d.x, 400) | 0;
    o.y = nPv(d.y, 400) | 0;
    o.dir = d.dir & 3;
    if (Array.isArray(d.o)) o.o = [0, 1].map(i => Math.max(-50, Math.min(50, Math.round(+d.o[i]) || 0)));
  }
  for (const k of ['hp', 'mhp', 'at', 'r', 'i']) if (k in d) o[k] = nPv(d[k], 1e15);
  if ('hit' in d) o.hit = +d.hit || 0;
  for (const k of ['slow', 'preso', 'esq']) if (d[k]) o[k] = 1;
  if ('act' in d) o.act = clip(d.act, 24);
  if (Array.isArray(d.ts))
    o.ts = d.ts
      .slice(0, 8)
      .filter(Array.isArray)
      .map(q => [nPv(q[0], 400) | 0, nPv(q[1], 400) | 0]);
  return o;
}

export const CLS_N = {
  guerreiro: 'Guerreiro',
  mago: 'Mago',
  arqueira: 'Arqueira',
  guardiao: 'Guardião',
  sacerdotisa: 'Sacerdotisa',
  necromante: 'Necromante',
  monge: 'Monge',
  invocador: 'Invocador',
};

export const CLS = Object.keys(CLS_N);

/* PvP (v110): as contas do golpe, do limite e da diferença de nível são as mesmas do jogo (dados/balanceamento-pvp.js, dentro de regras.js) */
export const PVP_MAX = { atk: 4e3, ref: 4e3, mhp: 3e6, def: 4e3 }; // só para a conta do ADM, que não tem ficha conferida
export const PVP_FOLGA = 1.05; // sobra para arredondamento e atraso da rede (o jogo salva antes de pedir a luta)
export const PVP_RAPIDA = 20e3;
export const PVP_LONGE = 18; // quadros
export const PVP_ESQ = { dura: 800, volta: 5500 };
export const eqm = a => a.me !== 0; // luta no modo balanceado
