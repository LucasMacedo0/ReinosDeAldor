/* =====================================================================
   DISSOLVER (v173) — o monstro vencido vira cinza, gelo ou fumaça, conforme
   a última magia que pegou nele. É só o desenho do corpo: o prêmio, a vida e
   o tempo até ele sumir (1,5 s) são os de antes.
   ===================================================================== */
import { T, clamp } from '../../core/util.js';
import { now } from '../../core/estado.js';
import { CH } from '../../servicos/conta.js';
import { SPEC_SKILLS } from '../../dados/classes/habilidades.js';
import { CELULAR, sombra } from '../desenho/carimbos.js';
import { forca, sorte } from '../desenho/atmosfera.js';
import { part, rnd } from './particulas.js';

const JEITO = {
  gelo: 'gelo',
  lua: 'gelo',
  arcano: 'fumaca',
  tempestade: 'fumaca',
  natureza: 'fumaca',
  ossos: 'fumaca',
  praga: 'fumaca',
  sangue: 'fumaca',
  vento: 'fumaca',
  harmonia: 'fumaca',
  elemental: 'fumaca',
  espectral: 'fumaca',
};
const jeitoDe = spec => JEITO[spec] || 'cinza';
/* corpo = cor que o monstro vai pegando; borda = a beirada que está se desfazendo */
const COR = {
  cinza: { corpo: '#241d1a', a: 0.82, borda: [255, 132, 52] },
  gelo: { corpo: '#a9dcf7', a: 0.62, borda: [226, 246, 255] },
  fumaca: { corpo: '#38314a', a: 0.72, borda: [150, 138, 190] },
};
let DONA = null;
/* de qual especialização é a magia: vale para a sua e para a dos amigos */
function marcaMagia(ts, s) {
  if (!DONA) {
    DONA = new Map();
    for (const [spec, L] of Object.entries(SPEC_SKILLS)) for (const q of L) DONA.set(q.id, spec);
  }
  const spec = s && DONA.get(s.id);
  if (spec && ts) for (const m of ts) if (m && m.kind === 'm') m.mg = spec;
}

const N = 96,
  PASSOS = 14,
  MASC = [],
  BORDA = {};
let RUIDO = null;
/* desenho do desgaste: manchas de três tamanhos, e a parte de cima do corpo some um pouco antes */
function ruido() {
  if (RUIDO) return RUIDO;
  RUIDO = new Float32Array(N * N);
  const liso = (x, y, s) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      f = x - i,
      g = y - j,
      a = f * f * (3 - 2 * f),
      b = g * g * (3 - 2 * g);
    return (
      (sorte(i, j, s) * (1 - a) + sorte(i + 1, j, s) * a) * (1 - b) +
      (sorte(i, j + 1, s) * (1 - a) + sorte(i + 1, j + 1, s) * a) * b
    );
  };
  let mi = 9,
    ma = -9;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const v =
        liso(x / 17, y / 17, 201) * 0.5 +
        liso(x / 7, y / 7, 202) * 0.3 +
        liso(x / 2.6, y / 2.6, 203) * 0.2 +
        (y / N) * 0.35;
      RUIDO[y * N + x] = v;
      mi = Math.min(mi, v);
      ma = Math.max(ma, v);
    }
  for (let i = 0; i < N * N; i++) RUIDO[i] = (RUIDO[i] - mi) / (ma - mi);
  return RUIDO;
}
function folhinha(ponto) {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d'),
    im = g.createImageData(N, N),
    R = ruido();
  for (let i = 0; i < N * N; i++) ponto(R[i], im.data, i * 4);
  g.putImageData(im, 0, 0);
  return c;
}
const corte = i => (i / (PASSOS - 1)) * 1.06 - 0.03;
const mascara = i =>
  MASC[i] ||
  (MASC[i] = folhinha((v, d, o) => {
    d[o] = d[o + 1] = d[o + 2] = 255;
    d[o + 3] = 255 * clamp((v - corte(i)) / 0.035, 0, 1);
  }));
const beirada = (tipo, i) =>
  BORDA[tipo + i] ||
  (BORDA[tipo + i] = folhinha((v, d, o) => {
    const [r, g, b] = COR[tipo].borda;
    d[o] = r;
    d[o + 1] = g;
    d[o + 2] = b;
    d[o + 3] = 235 * clamp(1 - (v - corte(i)) / 0.095, 0, 1);
  }));

const TELA = {};
function tela(n) {
  if (!TELA[n]) {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    TELA[n] = [c, c.getContext('2d')];
  }
  return TELA[n];
}
const CEDO = 450,
  FIM = 1500;
function pedacos(e, tipo, cx, by, w, k) {
  if (Math.random() > (CELULAR ? 0.3 : 0.55)) return;
  const x = cx + rnd(-0.26, 0.26) * w,
    y = by - rnd(0.02, 0.34) * w;
  if (tipo === 'cinza')
    part({
      x,
      y,
      vx: rnd(4, 26),
      vy: rnd(-46, -16),
      life: rnd(600, 1200),
      s0: rnd(1.4, 2.8),
      s1: 0.5,
      col: Math.random() < 0.22 ? '#d9743a' : '#4a4340',
      shape: 'smoke',
      blend: 'source-over',
      a: 0.85,
      drag: 0.985,
    });
  else if (tipo === 'gelo')
    part({
      x,
      y,
      vx: rnd(-34, 34),
      vy: rnd(-40, -8),
      g: 170,
      life: rnd(380, 700),
      s0: rnd(1.6, 3),
      s1: 0.8,
      col: '#cdeeff',
      shape: 'smoke',
      blend: 'source-over',
      a: 0.9,
      drag: 0.98,
    });
  else
    part({
      x,
      y,
      vx: rnd(-10, 10),
      vy: rnd(-34, -14),
      life: rnd(700, 1200),
      s0: 5 + k * 4,
      s1: 16,
      col: '#5a5270',
      shape: 'smoke',
      blend: 'source-over',
      a: 0.24,
      drag: 0.985,
    });
}
const CONTA = { q: 0, n: 0 };
/* true = o corpo já foi desenhado aqui */
function dissolve(c, e, fx, fy) {
  const S = e.spr,
    t = now - e.deadT;
  if (t < CEDO || !S || S.type !== 'm3' || !S.img || e.gig) return false;
  if (t >= FIM) return true;
  if (CONTA.q !== now) {
    CONTA.q = now;
    CONTA.n = 0;
  }
  /* muitos caindo juntos: os primeiros se desfazem e os outros somem como sempre */
  if (!e.dis && CONTA.n >= [2, CELULAR ? 3 : 5, CELULAR ? 4 : 9][forca()]) return false;
  CONTA.n++;
  e.dis = e.dis || jeitoDe(e.mg || (CH && CH.spec));
  const tipo = e.dis,
    K = COR[tipo],
    m = S.m,
    fw = m.fw,
    k = clamp((t - CEDO) / (FIM - CEDO), 0, 1),
    i = Math.min(PASSOS - 1, Math.floor(k * PASSOS)),
    esc = (e.scale || 1) / m.ns,
    w = fw * esc,
    cx = fx + T / 2,
    by = fy + T - 1,
    [im, g] = tela(w * 2 > 260 ? 384 : 192),
    n = im.width;
  g.globalCompositeOperation = 'copy';
  g.globalAlpha = 1;
  g.imageSmoothingEnabled = true;
  g.drawImage(S.img, (m.die - 1) * fw, 8 * fw, fw, fw, 0, 0, n, n);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = K.a * Math.min(1, k * (tipo === 'gelo' ? 5 : 2.2));
  g.fillStyle = K.corpo;
  g.fillRect(0, 0, n, n);
  g.globalAlpha = 1;
  if (i > 0) g.drawImage(beirada(tipo, i), 0, 0, n, n);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mascara(i), 0, 0, n, n);
  sombra(c, cx, by - 2, 12 * (e.scale || 1) * (1 - k), 4.5 * (e.scale || 1) * (1 - k));
  const sobe = tipo === 'fumaca' ? k * k * 16 : 0,
    larga = tipo === 'fumaca' ? 1 + k * 0.14 : 1,
    liso = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = true;
  c.globalAlpha = tipo === 'fumaca' ? 1 - k * 0.6 : 1;
  c.drawImage(im, cx - (w * larga) / 2, by - (fw - m.foot) * esc - sobe, w * larga, w);
  c.globalAlpha = 1;
  c.imageSmoothingEnabled = liso;
  if (k < 0.85) pedacos(e, tipo, cx, by, w, k);
  return true;
}

export { dissolve, marcaMagia, jeitoDe };
