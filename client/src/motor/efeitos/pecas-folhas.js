import '../../dados/efeitos/atlas-fluido.js'; // ordem de carga
import { cola } from '../desenho/carimbos.js';
import { A } from '../../core/estado.js';
import { rnd } from './particulas.js';
import {
  PAL3,
  glow3,
  f3,
  o3pal,
  HEAD,
  BIG,
  $set_ePuffs,
  $set_eFlare,
  $set_eCut,
  bump,
  $set_eColumn,
  eo,
  TAU,
  nq,
  $set_eFlames,
  eFly,
  eCrack,
  eSquares,
  eShock,
  $set_boom,
} from './pecas.js';
import { FXA } from '../../dados/efeitos/atlas-base.js';
/* =====================================================================
   SPRITES DE EFEITO (v31) — folhas quadro a quadro em tons de cinza
   (assets/fx/efeitos.webp, medidas em js/data/fxatlas.js). Cada folha é
   pintada com a paleta da especialização na primeira vez que aparece e
   fica guardada. As peças de fx3.js (explosão, chama, coluna, corte…)
   passam a usar estes sprites, então toda habilidade melhora junto.
   ===================================================================== */
const TINT4 = new Map();
let FXN = 0;
const LUT4 = {};
function lut4(pal) {
  if (LUT4[pal]) return LUT4[pal];
  const h = c => {
      const n = parseInt(c.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    p = PAL3[pal].map(h),
    S = [p[0].map(v => v * 0.35), ...p],
    X = [0, 0.25, 0.5, 0.78, 1],
    L = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    const u = i / 255;
    let k = 0;
    while (k < 3 && u > X[k + 1]) k++;
    const f = (u - X[k]) / (X[k + 1] - X[k]),
      c = j => Math.max(0, Math.min(255, S[k][j] + (S[k + 1][j] - S[k][j]) * f)) | 0;
    L[i] = c(0) | (c(1) << 8) | (c(2) << 16);
  }
  return (LUT4[pal] = L);
}
/* v166: pinta só o quadro que vai aparecer. Antes a folha inteira era pintada de uma vez na primeira magia de cada cor, e o
   jogo engasgava; e, por ficar na memória comum, ela era mandada de novo para a placa de vídeo a cada desenho */
const RASC4 = {};
let PX4 = 0;
function quadro4(n, pal, f) {
  const key = n + '|' + pal + '|' + f;
  let c = TINT4.get(key);
  if (c) {
    c._u = ++FXN;
    return c;
  }
  const F = FXA[n][5] ? A[FXA[n][5]] : A.fx4;
  if (!F) return null;
  const [x, y, w, h] = FXA[n],
    r = w + 'x' + h;
  if (!RASC4[r]) {
    const q = document.createElement('canvas');
    q.width = w;
    q.height = h;
    RASC4[r] = q.getContext('2d', { willReadFrequently: true });
  }
  const g = RASC4[r];
  g.clearRect(0, 0, w, h);
  g.drawImage(F, x + f * w, y, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h),
    u = new Uint32Array(d.data.buffer),
    L = lut4(PAL3[pal] ? pal : 'arcano');
  for (let i = 0; i < u.length; i++) {
    const v = u[i];
    if (v >>> 24) u[i] = (v & 0xff000000) | L[v & 255];
  }
  c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').putImageData(d, 0, 0);
  c._u = ++FXN;
  TINT4.set(key, c);
  PX4 += w * h;
  if (PX4 > 14e6) {
    const old = [...TINT4.entries()].sort((p, r) => p[1]._u - r[1]._u);
    for (const [k, v] of old) {
      if (PX4 < 10e6 || v === c) break;
      PX4 -= v.width * v.height;
      TINT4.delete(k);
    }
  }
  return c;
}
/* desenha um quadro; o = { s, sx, sy, rot, flip, vira, a, ax, ay } (ax, ay = ponto de apoio de 0 a 1) */
function put4(g, n, pal, f, x, y, o = {}) {
  const [, , w, h, q] = FXA[n],
    s = o.s ?? 1,
    W = w * s * (o.sx ?? 1),
    H = h * s * (o.sy ?? 1),
    ax = o.ax ?? 0.5,
    ay = o.ay ?? 0.5;
  f = ((Math.floor(f) % q) + q) % q;
  const c = quadro4(n, pal, f);
  if (!c) return;
  const a0 = g.globalAlpha;
  if (o.a != null) g.globalAlpha = a0 * Math.max(0, Math.min(1, o.a));
  if (o.rot || o.flip || o.vira) {
    g.save();
    g.translate(Math.round(x), Math.round(y));
    if (o.rot) g.rotate(o.rot);
    g.scale(o.flip ? -1 : 1, o.vira ? -1 : 1);
    cola(g, c, 0, 0, w, h, -W * ax, -H * ay, W, H);
    g.restore();
  } else cola(g, c, 0, 0, w, h, Math.round(x - W * ax), Math.round(y - H * ay), Math.round(W), Math.round(H));
  g.globalAlpha = a0;
}
/* toca a folha inteira uma vez (ou em laço por "life" ms) */
function eSpr(n, x, y, pal, o = {}) {
  const q = FXA[n][4],
    life = o.life || q * (o.ms || 48),
    p = PAL3[pal] || PAL3.arcano;
  f3(
    life,
    (g, k, t) => {
      const X = typeof x === 'function' ? x(k, t) : x,
        Y = typeof y === 'function' ? y(k, t) : y,
        f = o.loop ? t / (o.ms || 70) : Math.min(q - 1, k * q);
      put4(g, n, pal, f, X, Y, { ...o, a: (o.a ?? 1) * (o.some ? Math.min(1, k * 8, (1 - k) * 4) : 1) });
      if (o.luz) glow3(X, Y, o.luz, p[1], 0.5 * (1 - k * 0.8));
    },
    { delay: o.delay, ground: o.ground },
  );
}
PAL3.poeira = ['#3a2f26', '#6e5c48', '#a8937a', '#d8c8b0'];
PAL3.fumo = ['#120e12', '#2c262c', '#4e464c', '#7a7076'];
/* ---------- explosões ---------- */
$set_boom(function (x, y, pal, gl, st = 'luz', b = 1) {
  const fy = y + 16,
    s = 0.42 + 0.42 * b;
  eShock(x, fy, 32 * b, pal, { w: 5 });
  if (st === 'fogo') {
    eSpr('explosao', x, y + 2, pal, { s: s * 1.05, ay: 0.6, ms: 44, luz: 60 * b });
    eSpr('fumaca', x, fy + 2, 'fumo', { s: s * 0.95, ay: 0.74, delay: 300, a: 0.75, ms: 60 });
    eSquares(x, y, 9 * b, pal, { v: 150 * b, g: 40 });
  } else if (st === 'gelo') {
    eSpr('impacto', x, y, pal, { s: s * 0.9, ms: 34, luz: 44 * b });
    eSpr('gelo', x, fy, pal, { s: s * 0.82, ay: 0.84, ms: 62 });
    eFly(x, y, 4, gl, pal, { life: 520 });
  } else if (st === 'pedra') {
    eCrack(x, fy, 36 * b, pal);
    eSpr('fumaca', x, fy + 3, 'poeira', { s: s * 1.15, ay: 0.74, a: 0.8, ms: 62 });
    eSpr('pedra', x, fy, pal, { s: s * 0.85, ay: 0.84, ms: 58 });
  } else if (st === 'gosma') {
    eSpr('gosma', x, fy, pal, { s: s * 0.72, ay: 0.82, ms: 56, luz: 40 * b });
    eFly(x, y, 5, 'bolha', pal, { life: 700, rise: 40, g: 0, spin: 0 });
  } else if (st === 'sangue') {
    eSpr('sangue', x, y, pal, { s: s * 1.05, ms: 42 });
    eSpr('impacto', x, y, pal, { s: s * 0.7, ms: 30, luz: 40 * b });
  } else if (st === 'agua') {
    eSpr('agua', x, fy, pal, { s, ay: 0.8, ms: 50, luz: 40 * b });
  } else if (st === 'raio') {
    eSpr('raio', x, fy, pal, { s: 0.8 + b * 0.2, ay: 0.93, ms: 46, luz: 70 });
    eSpr('impacto', x, y, pal, { s: s * 0.9, ms: 34 });
  } else {
    eSpr('impacto', x, y, pal, { s: s * 1.15, ms: 36, rot: rnd(0, 1), luz: 56 * b });
    eFly(x, y, 5 * b, gl, pal, { v: 80 * b, life: 560, g: 30 });
  }
});
$set_eFlames(function (x, y, rad, n, pal, o = {}) {
  const p = PAL3[pal],
    L = Array.from({ length: Math.max(2, Math.round(nq(n) * 0.8)) }, (_, i) => {
      const a = o.ring ? (i / Math.max(2, Math.round(nq(n) * 0.8))) * TAU : Math.random() * TAU,
        d = o.ring ? rad : Math.sqrt(Math.random()) * rad;
      return [
        Math.cos(a) * d,
        Math.sin(a) * d * 0.5,
        (rnd(0.8, 1.2) * (o.h || 26)) / 40,
        Math.random() * 10,
        Math.random() < 0.5,
      ];
    }).sort((a, b) => a[1] - b[1]);
  f3(
    o.life || 700,
    (g, k, t) => {
      const s = Math.min(1, k * 7) * (k > 0.65 ? (1 - k) / 0.35 : 1),
        ex = o.ring ? 0.5 + 0.5 * eo(Math.min(1, k * 3)) : 1;
      if (s > 0.05)
        for (const [dx, dy, h, f0, fl] of L)
          put4(g, 'chama', pal, t / 62 + f0, x + dx * ex, y + dy * ex + 3, { s: h, sy: s, ay: 0.98, flip: fl });
      glow3(x, y - 8, rad * 1.7, p[1], 0.5 * s);
    },
    { delay: o.delay },
  );
});
$set_eColumn(function (x, y, w, h, pal, o = {}) {
  const p = PAL3[pal],
    fw = FXA.coluna,
    S = w / 34;
  eSpr('coluna', x, y + 4, pal, { sx: S, sy: h / fw[3], ay: 0.95, life: o.life || 620, delay: o.delay });
  f3(
    o.life || 620,
    (g, k) => {
      for (let i = 0; i < 3; i++) glow3(x, y - (h * i) / 3, w * 1.7, p[1], 0.45 * bump(k));
    },
    { delay: o.delay },
  );
});
$set_eCut(function (x, y, r, a0, sw, pal, o = {}) {
  const s = (r / 50) * 1.12,
    p = PAL3[pal],
    life = (o.life || 300) * 1.15,
    neg = sw < 0,
    big3 = Math.abs(sw) > 4.4;
  f3(
    life,
    (g, k) => {
      g.save();
      g.translate(x, y);
      if (o.flat && o.flat < 1) g.scale(1, o.flat);
      g.rotate(neg ? a0 : a0 + Math.PI);
      put4(g, 'corte', pal, Math.min(8, k * 9), 0, 0, { s, vira: neg });
      if (big3) put4(g, 'corte', pal, Math.min(8, k * 9), 0, 0, { s, rot: Math.PI, vira: neg });
      g.restore();
      if (k < 0.6) glow3(x, y, r * 1.5, p[1], 0.35);
    },
    { delay: o.delay },
  );
});
$set_eFlare(function (x, y, r, pal, o = {}) {
  eSpr('impacto', x, y, pal, {
    s: r / 34,
    rot: o.rot ?? rnd(0, 1.5),
    life: (o.life || 260) * 1.1,
    delay: o.delay,
    luz: r * 2,
  });
});
$set_ePuffs(function (x, y, n, r, c1, c2, o = {}) {
  const nome = 'f' + c1 + c2;
  if (!PAL3[nome]) {
    const h = c =>
      c[0] === '#'
        ? c
        : '#' +
          (c.match(/[\d.]+/g) || [80, 80, 80])
            .slice(0, 3)
            .map(v => Math.round(+v).toString(16).padStart(2, '0'))
            .join('');
    const a = h(c1),
      b = h(c2);
    PAL3[nome] = [a, a, b, b];
  }
  const m = Math.max(1, Math.round(n / 5));
  for (let i = 0; i < m; i++)
    eSpr('fumaca', x + (m > 1 ? rnd(-r, r) * 0.7 : 0), y + (m > 1 ? rnd(-r, r) * 0.3 : 0) + 4, nome, {
      s: (0.5 + r / 60) * (o.sc || 1) * rnd(0.8, 1.1),
      ay: 0.74,
      a: 0.7,
      life: (o.life || 700) * 1.1,
      delay: (o.delay || 0) + i * 50,
      flip: i % 2,
    });
});
/* ---------- desenhos gigantes ---------- */
const cresce = t => (t ? Math.min(1, t / 620) : 1),
  giro4 = ms => performance.now() / ms;
const BIG4 = {
  // nome: [folha, escala, apoio y, quadro(t)]
  punho: ['punho', 1, 0.75, () => 0],
  caveira: ['caveira', 1.06, 0.52, t => (t ? t / 90 : giro4(110))],
  martelo: ['martelo', 0.66, 0.72, () => giro4(70)],
  espada: ['espada', 1, 0.58, () => giro4(80)],
  escudo: ['escudo', 0.95, 0.48, () => giro4(90)],
  lua: ['esfera', 1.2, 0.5, () => giro4(130)],
  cometa: ['esfera', 0.75, 0.5, () => giro4(60)],
  sol: ['sol', 1.05, 0.5, () => giro4(90)],
  mao: ['mao', 0.8, 0.9, t => (t ? t / 80 : 5)],
  arvore: ['arvore', 0.84, 0.86, t => 9],
  lotus: ['lotus', 0.6, 0.82, t => cresce(t) * 9],
  fera: ['fera', 0.9, 0.52, t => (t ? t / 80 : giro4(100))],
  dragao: ['dragao', 0.62, 0.56, () => giro4(75)],
};
for (const k in BIG4) {
  const [n, e, ay, fr] = BIG4[k];
  BIG[k] = (g, p, s, t) => put4(g, n, o3pal(p) || 'arcano', fr(t), 0, 0, { s: e * s, ay });
}
/* ---------- projéteis ---------- */
{
  const rast = (g, tr, pal, s) => {
    for (let i = 0; i < tr.length; i += 2)
      put4(g, 'orbe', pal, i, tr[i][0], tr[i][1], { s: ((s * i) / tr.length) * 0.8, a: 0.55 });
  };
  HEAD.orbe = sz => (g, x, y, a, t, p, tr) => {
    const pal = o3pal(p);
    rast(g, tr, pal, sz / 12);
    put4(g, 'orbe', pal, t / 45, x, y, { s: sz / 12 + 0.12, rot: a });
  };
  HEAD.chama = sz => (g, x, y, a, t, p) => put4(g, 'meteoro', o3pal(p), t / 45, x, y, { s: sz / 11, rot: a, ax: 0.77 });
  const l0 = HEAD.lanca;
  HEAD.lanca = (L, w, tone) => {
    const f = l0(L, w, tone);
    return (g, x, y, a, t, p, tr) => {
      put4(g, 'lanca', o3pal(p), t / 40, x, y, { s: L / 34, sy: w / 5, rot: a, ax: 0.72, a: 0.85 });
      f(g, x, y, a, t, p, tr);
    };
  };
  const m0 = HEAD.meia;
  HEAD.meia = sz => (g, x, y, a, t, p) => {
    const c = o3pal(p);
    put4(g, 'corte', c, 3 + ((t / 60) % 2), x, y, { s: sz / 34, rot: a - 0.6 + Math.sin(t / 90) * 0.3 });
  };
}
/* bichos de energia que atravessam a tela */
function eCorre(n, x, y, pal, o = {}) {
  const d = o.dir || 1,
    L = o.dist || 220,
    s = o.s || 1;
  f3(
    o.life || 760,
    (g, k, t) => {
      const X = x - d * L * 0.5 + d * L * k,
        Y = y - (o.alto || 0) - Math.sin(k * Math.PI) * (o.arco || 0),
        a = Math.min(1, k * 6, (1 - k) * 5);
      for (let i = 2; i > 0; i--)
        put4(g, n, pal, t / (o.ms || 62) - i, X - d * i * 13, Y, { s, flip: d < 0, a: a * 0.22, ay: o.ay ?? 0.5 });
      put4(g, n, pal, t / (o.ms || 62), X, Y, { s, flip: d < 0, a, ay: o.ay ?? 0.5 });
      glow3(X, Y, 80 * s, PAL3[pal][1], 0.4 * a);
    },
    { delay: o.delay },
  );
}

export { put4, eSpr, eCorre };
export function $set_put4(v) {
  return (put4 = v);
}
export function $set_eSpr(v) {
  return (eSpr = v);
}
