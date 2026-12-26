/* Conferência: experiência somada desde o nível 1 e o nível que ela dá. */
import { xpFor } from '../../regras.js';
import { clampN, num } from './base.js';

export const xpTotal = (L, x) => {
  L = Math.max(1, num(L));
  return (60 / 2.65) * (Math.pow(L - 0.5, 2.65) - Math.pow(0.5, 2.65)) + 40 * (L - 1) + Math.max(0, num(x));
};

export function nivelDe(t) {
  let a = 1,
    b = 2;
  while (xpTotal(b, 0) <= t && b < 1e9) b *= 2;
  while (b - a > 1) {
    const m = Math.floor((a + b) / 2);
    if (xpTotal(m, 0) <= t) a = m;
    else b = m;
  }
  return [a, Math.floor(clampN(t - xpTotal(a, 0), 0, xpFor(a) - 1))];
}
