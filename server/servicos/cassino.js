/* Jogos do cassino: a sorte é do servidor. */
import { dado } from '../comum/numeros.js';
import { tem as possui } from '../comum/tabela.js';

const VERM = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

const bjV = h => {
  let t = 0,
    a = 0;
  for (const c of h) {
    const v = c % 13;
    t += v === 0 ? 11 : v >= 9 ? 10 : v + 1;
    if (!v) a++;
  }
  while (t > 21 && a) {
    t -= 10;
    a--;
  }
  return t;
};

export function joga(b, bj, tem) {
  const v = Math.floor(+b.v || 0),
    q = String(b.q || ''),
    aposta = () => (!(v >= 1 && v <= 1e9) ? 'Aposta inválida.' : v > tem ? 'Você não tem essas fichas.' : '');
  if (b.jogo === 'dados') {
    const M = { baixo: 1, alto: 1, sete: 4, par: 5 };
    if (!possui(M, q)) return { erro: 'Palpite inválido.' };
    const e = aposta();
    if (e) return { erro: e };
    const x = dado(6) + 1,
      y = dado(6) + 1,
      s = x + y,
      w = q === 'baixo' ? s <= 6 : q === 'alto' ? s >= 8 : q === 'sete' ? s === 7 : x === y;
    return { r: { a: x, b: y, win: w }, delta: w ? v * M[q] : -v, bj };
  }
  if (b.jogo === 'roleta') {
    const num = b.num | 0,
      n = dado(37),
      T = {
        v: VERM.has(n),
        p: n > 0 && !VERM.has(n),
        par: n > 0 && n % 2 === 0,
        imp: n % 2 === 1,
        baixo: n >= 1 && n <= 18,
        alto: n >= 19,
        n: n === num,
      };
    if (!possui(T, q) || (q === 'n' && (num < 0 || num > 36))) return { erro: 'Palpite inválido.' };
    const e = aposta();
    if (e) return { erro: e };
    return { r: { n, win: T[q] }, delta: T[q] ? v * (q === 'n' ? 35 : 1) : -v, bj };
  }
  if (b.jogo !== 'cartas') return { erro: 'Jogo inválido.' };
  const tira = h => {
    let c;
    do c = dado(52);
    while ([...h.p, ...h.d].includes(c));
    return c;
  };
  const fim = (h, nat) => {
    const pv = bjV(h.p);
    if (pv <= 21 && !nat) while (bjV(h.d) < 17) h.d.push(tira(h));
    const dv = bjV(h.d),
      g = pv > 21 ? 0 : nat && dv !== 21 ? Math.floor(h.v * 2.5) : dv > 21 || pv > dv ? h.v * 2 : pv === dv ? h.v : 0;
    return { r: { p: h.p, d: h.d, v: h.v, fim: 1, nat: nat ? 1 : 0, paga: g }, delta: g, bj: null };
  };
  if (q === 'deal') {
    if (bj) return { erro: 'Termine a mão que está na mesa.' };
    const e = aposta();
    if (e) return { erro: e };
    const h = { v, p: [], d: [] };
    h.p.push(tira(h));
    h.p.push(tira(h));
    h.d.push(tira(h));
    h.d.push(tira(h));
    if (bjV(h.p) === 21) {
      const f = fim(h, 1);
      f.delta -= v;
      return f;
    }
    return { r: { p: h.p, d: [h.d[0]], v }, delta: -v, bj: h };
  }
  if (!bj) return { erro: 'Nenhuma mão na mesa. Distribua as cartas.' };
  if (q === 'hit') {
    bj.p.push(tira(bj));
    if (bjV(bj.p) > 21) return fim(bj);
    return { r: { p: bj.p, d: [bj.d[0]], v: bj.v }, delta: 0, bj };
  }
  if (q === 'stand') return fim(bj);
  if (q === 'double') {
    if (bj.p.length !== 2) return { erro: 'Só dá para dobrar com duas cartas.' };
    if (bj.v > tem) return { erro: 'Você não tem essas fichas.' };
    const x = bj.v;
    bj.v *= 2;
    bj.p.push(tira(bj));
    const f = fim(bj);
    f.delta -= x;
    return f;
  }
  if (q === 'ver') return { r: { p: bj.p, d: [bj.d[0]], v: bj.v }, delta: 0, bj };
  return { erro: 'Jogada inválida.' };
}
