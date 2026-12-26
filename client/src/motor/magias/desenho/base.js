import '../arqueira/runas-cometa.js'; // ordem de carga
import { img } from '../../carregador.js';
import { hexA, rnd, ecen } from '../../efeitos/particulas.js';
import { oval, eo, f3, PAL3, hsh, TAU, nq, clamp01 } from '../../efeitos/pecas.js';
import { LUZ4, lum } from '../acabamento.js';
import { lut5 } from '../../efeitos/pecas-fluido.js';
import { gq } from '../../desenho/quadro.js';
/* =====================================================================
   MAGIAS v73 — refeitas do zero, uma por uma (menos a arqueira).
   Regras: cada habilidade tem forma e movimento só dela; o desenho fica no
   herói, no caminho e no alvo, nunca na tela inteira; a cena grande é só da
   suprema (skfx71.js). Aqui só tem visual: dano, área e recarga não mudam.
   Este arquivo tem as peças novas; cada classe fica em skfx73_<classe>.js.
   ===================================================================== */
const fio = (g, P0, L) => {
  if (P0.length < 2) return;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const a0 = g.globalAlpha;
  for (const [w, c, a = 1] of L) {
    if (w <= 0.2) continue;
    g.globalAlpha = a0 * a;
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    for (let i = 0; i < P0.length; i++) g[i ? 'lineTo' : 'moveTo'](P0[i][0], P0[i][1]);
    g.stroke();
  }
  g.globalAlpha = a0;
};
const soma = (g, fn) => {
  const c = g.globalCompositeOperation;
  g.globalCompositeOperation = 'lighter';
  fn();
  g.globalCompositeOperation = c;
};
const comA = (g, a, fn) => {
  if (a <= 0.01) return;
  const a0 = g.globalAlpha;
  g.globalAlpha = a0 * Math.min(1, a);
  fn();
  g.globalAlpha = a0;
};
const em = (g, x, y, rot, sx, sy, fn) => {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (sx !== 1 || sy !== 1) g.scale(sx, sy);
  fn();
  g.restore();
};
const eio = k => {
  k = clamp01(k);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};
const env = (k, e = 0.12, s = 0.3) => (k < e ? k / e : k > 1 - s ? Math.max(0, (1 - k) / s) : 1);
const mola3 = k => {
  k = clamp01(k);
  return k === 0 ? 0 : 1 + Math.pow(2, -9 * k) * Math.sin((k * 10 - 0.75) * 2.094);
};
const rumo = (s, t) => {
  const [x, y] = ecen(s),
    [X, Y] = t.hp !== undefined ? ecen(t) : t;
  return { x, y, X, Y, a: Math.atan2(Y - y, X - x), D: Math.hypot(X - x, Y - y) };
};
const bz = (a, b, c, u) => [
  (1 - u) ** 2 * a[0] + 2 * u * (1 - u) * b[0] + u * u * c[0],
  (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * b[1] + u * u * c[1],
];
const estrelaP = (n, R, r, rot = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = rot + (i * Math.PI) / n,
      q = i % 2 ? r : R;
    return [Math.cos(a) * q, Math.sin(a) * q];
  });
const poliN = (n, R, rot = 0) =>
  Array.from({ length: n + 1 }, (_, i) => [Math.cos(rot + (i * TAU) / n) * R, Math.sin(rot + (i * TAU) / n) * R]);
/* aro de runas em qualquer inclinação: sx achata (portal de lado), rot vira para o alvo */
function aroRuna(g, x, y, R, rot, sx, sy, p, t, n = 12, a = 1) {
  comA(g, a, () =>
    em(g, x, y, rot, sx, sy, () => {
      soma(g, () => {
        g.strokeStyle = p[1];
        g.globalAlpha *= 0.35;
        g.lineWidth = R * 0.2;
        g.beginPath();
        g.arc(0, 0, R, 0, TAU);
        g.stroke();
        g.globalAlpha /= 0.35;
      });
      for (const [r, w, c] of [
        [1, 0.09, p[0]],
        [1, 0.05, p[2]],
        [0.74, 0.035, p[1]],
        [1.02, 0.018, p[3]],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = Math.max(1, R * w);
        g.beginPath();
        g.arc(0, 0, R * r, 0, TAU);
        g.stroke();
      }
      g.strokeStyle = p[3];
      g.lineWidth = Math.max(1, R * 0.035);
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate((i / n) * TAU + t / 900);
        g.translate(0, -R * 0.87);
        const z = R * 0.075;
        g.beginPath();
        g.moveTo(-z * (hsh(i) > 0.5 ? 1 : 0), -z);
        g.lineTo(z * (hsh(i + 5) * 2 - 1), 0);
        g.lineTo(-z * (hsh(i + 9) > 0.4 ? 0.8 : -0.8), z);
        if (hsh(i + 3) > 0.5) {
          g.moveTo(-z, 0);
          g.lineTo(z, z * 0.3);
        }
        g.stroke();
        g.restore();
      }
    }),
  );
}
/* faíscas alongadas na direção em que voam */
function risco(x, y, n, pal, o = {}) {
  const p = PAL3[pal],
    L = Array.from({ length: nq(n) }, (_, i) => {
      const a = o.ang != null ? o.ang + rnd(-1, 1) * (o.ab ?? 0.5) : (i / n) * TAU + rnd(-0.2, 0.2),
        v = rnd(0.45, 1) * (o.v || 180);
      return [Math.cos(a) * v, Math.sin(a) * v * (o.flat || 0.8), rnd(0.6, 1.3), i % 3];
    }),
    gr = o.g ?? 120;
  f3(
    o.life || 420,
    (g, k, t) => {
      const s = t / 1000,
        f = 1 - k * k,
        fr = 1 - k * 0.45;
      g.lineCap = 'round';
      for (const [vx, vy, z, c] of L) {
        const X = x + vx * s * fr,
          Y = y + vy * s * fr + gr * s * s,
          m = (o.L || 0.05) * (1 - k * 0.6);
        g.globalAlpha = f;
        g.strokeStyle = p[1];
        g.lineWidth = (o.w || 4) * z * f;
        g.beginPath();
        g.moveTo(X, Y);
        g.lineTo(X - vx * m, Y - (vy + gr * s * 2) * m);
        g.stroke();
        g.strokeStyle = c ? p[2] : p[3];
        g.lineWidth = (o.w || 4) * z * f * 0.45;
        g.stroke();
      }
    },
    { delay: o.delay },
  );
}
/* pedaços que voam girando: fn(g, tamanho, i) desenha um */
function lascas(x, y, n, fn, o = {}) {
  const L = Array.from({ length: nq(n) }, (_, i) => {
      const a = o.ang != null ? o.ang + rnd(-1, 1) * (o.ab ?? 0.6) : (i / n) * TAU + rnd(-0.25, 0.25),
        v = rnd(0.5, 1) * (o.v || 130);
      return [
        Math.cos(a) * v,
        Math.sin(a) * v * (o.flat || 0.7) - (o.up || 0),
        rnd(0, 6),
        rnd(-9, 9),
        rnd(0.6, 1.2) * (o.s || 6),
        i,
      ];
    }),
    gr = o.g ?? 300;
  f3(
    o.life || 620,
    (g, k, t) => {
      const s = t / 1000;
      for (const [vx, vy, r, vr, z, i] of L) {
        comA(g, k > 0.6 ? (1 - k) / 0.4 : 1, () =>
          em(g, x + vx * s, y + vy * s + gr * s * s, r + vr * s, 1, 1, () => fn(g, z, i)),
        );
      }
    },
    { delay: o.delay },
  );
}
/* luz suave que não estoura */
const brilho = (g, pal, x, y, R, a = 1) => lum(g, LUZ4.meio(pal), x, y, R * 2, R * 2, a);
const nucleo = (g, pal, x, y, R, a = 1) => lum(g, LUZ4.quente(pal), x, y, R * 2, R * 2, a);
/* cratera que esfria */
function brasaChao(x, y, R, pal, life = 1500) {
  const sd = Math.random() * 99,
    p = PAL3[pal];
  f3(
    life,
    (g, k) => {
      comA(g, env(k, 0.04, 0.6), () => {
        oval(g, x, y, R, R * 0.5, 'rgba(12,8,10,.55)');
        for (let i = 0; i < 8; i++) {
          let a = (i / 8) * TAU + hsh(sd + i) * 0.6,
            X = x,
            Y = y;
          const P0 = [[X, Y]];
          for (let j = 0; j < 4; j++) {
            a += (hsh(sd + i * 4 + j) - 0.5) * 1.1;
            X += Math.cos(a) * R * 0.27;
            Y += Math.sin(a) * R * 0.135;
            P0.push([X, Y]);
          }
          fio(g, P0, [
            [4.5, p[1], 0.5],
            [2.2, p[2]],
            [1, p[3], 1 - k],
          ]);
        }
      });
    },
    { ground: 1 },
  );
}
/* anel fino que abre, com a cor da magia */
function onda(x, y, R, pal, o = {}) {
  const p = PAL3[pal];
  f3(
    o.life || 420,
    (g, k) => {
      const e = eo(k),
        f = 1 - k;
      comA(g, f, () => {
        soma(g, () => oval(g, x, y, R * e, R * e * (o.flat ?? 0.5), hexA(p[1], 0.5), (o.w || 7) * 2.4 * f));
        oval(g, x, y, R * e, R * e * (o.flat ?? 0.5), p[2], (o.w || 7) * f);
        oval(g, x, y, R * e * 0.985, R * e * 0.985 * (o.flat ?? 0.5), p[3], (o.w || 7) * 0.4 * f);
      });
    },
    { ground: o.ground ?? 1, delay: o.delay },
  );
}
/* ---------- bichos e mãos de luz (assets/fx/figuras73.webp, feitos por ferramentas_arte/pintura/figuras73.py) ---------- */
const FIG73 = [
    'touro',
    'cavalo',
    'punho',
    'carneiro',
    'corvo',
    'morcego',
    'tigre',
    'garca',
    'carpa',
    'dragao',
    'barca',
    'lobo',
  ],
  F73 = { im: null, pede: 0, T: new Map() };
function fig73(n, pal) {
  const k = n + pal;
  let c = F73.T.get(k);
  if (c) {
    F73.T.delete(k);
    F73.T.set(k, c);
    return c;
  }
  if (!F73.im) {
    if (!F73.pede) {
      F73.pede = 1;
      img('assets/fx/figuras73.webp?v=73')
        .then(i => (F73.im = i))
        .catch(() => (F73.pede = 0));
    }
    return null;
  }
  const i = FIG73.indexOf(n),
    N = 320,
    g0 = document.createElement('canvas');
  g0.width = g0.height = N;
  const g = g0.getContext('2d', { willReadFrequently: true });
  g.drawImage(F73.im, (i % 4) * N, ((i / 4) | 0) * N, N, N, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N),
    u = new Uint32Array(d.data.buffer),
    L = lut5(pal);
  for (let j = 0; j < u.length; j++) {
    const v = u[j];
    if (v >>> 24) u[j] = (v & 0xff000000) | L[v & 255];
  }
  c = document.createElement('canvas');
  c.width = c.height = N;
  c.getContext('2d').putImageData(d, 0, 0);
  F73.T.set(k, c);
  if (F73.T.size > 22) F73.T.delete(F73.T.keys().next().value);
  return c;
}
/* tam = largura na tela; o desenho olha para a direita (flip espelha) */
function bicho73(g, n, pal, x, y, tam, o = {}) {
  const c = fig73(n, pal);
  if (!c) return;
  comA(g, o.a ?? 1, () =>
    em(g, x, y, o.rot || 0, (o.flip ? -1 : 1) * (o.sx ?? 1), o.sy ?? 1, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(c, -tam / 2, -tam / 2, tam, tam);
      if (gq().glow && o.luz !== 0)
        soma(g, () => comA(g, o.luz ?? 0.22, () => g.drawImage(c, -tam / 2, -tam / 2, tam, tam)));
    }),
  );
}

export {
  brasaChao,
  lascas,
  mola3,
  comA,
  poliN,
  fio,
  em,
  estrelaP,
  brilho,
  env,
  risco,
  nucleo,
  soma,
  rumo,
  onda,
  bz,
  aroRuna,
  bicho73,
  eio,
};
