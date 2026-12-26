/* Contas pequenas: sorteio, distância, limites, dia e semana no horário de Brasília. */
import { hex } from './texto.js';

export const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));

/* dia de Brasília (UTC−3) em número inteiro */
export const diaBR = (t = Date.now()) => Math.floor((t - 3 * 36e5) / 864e5);

export const num = (v, a, b, d = 0) => {
  v = +v;
  return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
};

export const dado = n => {
  const L = 4294967296 - (4294967296 % n),
    a = new Uint32Array(1);
  do crypto.getRandomValues(a);
  while (a[0] >= L);
  return a[0] % n;
};

export const semBR = (t = Date.now()) => Math.floor((diaBR(t) - 4) / 7);
export const semana = t => Math.floor((t / 864e5 - 4) / 7);
export const rnd = (a, b) => a + Math.random() * (b - a);

/* sorteia um da lista. (Em regras.js existe outro "pick", que devolve sempre o primeiro: não troque um pelo outro.) */
export const pick = L => L[Math.floor(Math.random() * L.length)];
export const dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);
