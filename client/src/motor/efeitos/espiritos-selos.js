import '../magias/arqueira/sombria.js'; // ordem de carga
import { T } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { P, now, vh, vw, camY, camX } from '../../core/estado.js';
import { img } from '../carregador.js';
import { efeet, ecen, flash, shake, rnd } from './particulas.js';
import { $set_animLights, animLights } from './animacoes.js';
import {
  PAL3,
  f3,
  eSquares,
  eShock,
  hsh,
  ei,
  clamp01,
  TAU,
  eo,
  bump,
  glow3,
  oval,
  eFlare,
  eFlames,
  poly,
  boom,
  eCut,
  eSpikes,
  nq,
  eFly,
  big,
  disc,
  stamp,
  ePuffs,
  eCrack,
  softTex,
} from './pecas.js';
import { eSpr } from './pecas-folhas.js';
import { SKFX } from '../magias/receitas.js';
import { lum, LUZ4, chama4 } from '../magias/acabamento.js';
import { com5, lut5 } from './pecas-fluido.js';
import { GFX, gq } from '../desenho/quadro.js';
import { SCREEN } from '../../interface/base.js';
/* =====================================================================
   MAGIAS v71 — cada especialização (menos a arqueira, que tem o jeito
   dela) ganhou um conjunto só seu:
     · ESPÍRITO: a figura que aparece nas magias fortes (espiritos71.webp)
     · SELO: a geometria no chão enquanto conjura (selos71.webp)
     · MUNDO: o jeito próprio de escurecer a tela
     · CARGA: como a força se junta no herói
     · IMPACTO: a marca que fica no alvo
     · FINAL: a cena da habilidade 10
   Tudo entra por cima da receita de cada habilidade (SKFX), que continua.
   Arte: ferramentas_arte/pintura/espiritos71.py. Só visual: dano e área não mudam.
   ===================================================================== */
const ORD71 = [
  'furia',
  'armas',
  'gladiador',
  'fogo',
  'gelo',
  'arcano',
  'bastiao',
  'vinganca',
  'juramento',
  'luz',
  'natureza',
  'lua',
  'ossos',
  'praga',
  'sangue',
  'punho',
  'vento',
  'harmonia',
  'elemental',
  'draconico',
  'espectral',
];
const PRE71 = {
  gf: 'furia',
  gm: 'armas',
  gg: 'gladiador',
  mf: 'fogo',
  mg: 'gelo',
  ma: 'arcano',
  tb: 'bastiao',
  tv: 'vinganca',
  tj: 'juramento',
  sl: 'luz',
  sn: 'natureza',
  su: 'lua',
  no: 'ossos',
  np: 'praga',
  ns: 'sangue',
  hp: 'punho',
  hv: 'vento',
  hh: 'harmonia',
  ie: 'elemental',
  id: 'draconico',
  is: 'espectral',
};
const F71 = { im: {}, T: new Map(), pede: 0 };
function folha71() {
  if (F71.pede) return;
  F71.pede = 1;
  for (const n of ['espiritos71', 'selos71'])
    img('assets/fx/' + n + '.webp?v=71')
      .then(i => (F71.im[n] = i))
      .catch(() => (F71.pede = 0));
}
/* recorta e pinta uma figura com as cores da especialização (uma vez por cor) */
function fig71(tipo, sp, pal) {
  const k = tipo + sp + pal;
  let c = F71.T.get(k);
  if (c) {
    F71.T.delete(k);
    F71.T.set(k, c);
    return c;
  }
  const im = F71.im[tipo ? 'selos71' : 'espiritos71'];
  if (!im) {
    folha71();
    return null;
  }
  const n = tipo ? 256 : 384,
    i = ORD71.indexOf(sp);
  if (i < 0) return null;
  c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, (i % 7) * n, ((i / 7) | 0) * n, n, n, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n),
    u = new Uint32Array(d.data.buffer),
    L = lut5(pal);
  for (let j = 0; j < u.length; j++) {
    const v = u[j];
    if (v >>> 24) u[j] = (v & 0xff000000) | L[v & 255];
  }
  const o = document.createElement('canvas');
  o.width = o.height = n;
  o.getContext('2d').putImageData(d, 0, 0);
  F71.T.set(k, o);
  if (F71.T.size > 26) F71.T.delete(F71.T.keys().next().value);
  return o;
}
const CLARO71 = new Set(['armas', 'luz', 'lua', 'ossos', 'bastiao', 'juramento', 'harmonia']); // paletas claras: menos luz somada, para o desenho não estourar
/* desenha: tam = largura na tela; sx/sy esticam; rot gira */
function esp71(g, sp, pal, x, y, tam, a = 1, o = {}) {
  const c = fig71(0, sp, pal);
  if (!c || a <= 0.01) return;
  const a0 = g.globalAlpha;
  g.save();
  g.translate(x, y);
  if (o.rot) g.rotate(o.rot);
  g.scale((o.flip ? -1 : 1) * (o.sx ?? 1), o.sy ?? 1);
  g.globalAlpha = a0 * Math.min(1, a);
  g.imageSmoothingEnabled = true;
  g.drawImage(c, -tam / 2, -tam / 2, tam, tam);
  if (o.luz !== 0 && gq().glow) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a0 * Math.min(1, a) * (o.luz ?? (CLARO71.has(sp) ? 0.08 : 0.3));
    g.drawImage(c, -tam / 2, -tam / 2, tam, tam);
  }
  g.restore();
}
function selo71(g, sp, pal, x, y, R, a = 1, rot = 0, flat = 0.5) {
  const c = fig71(1, sp, pal);
  if (!c || a <= 0.01) return;
  const a0 = g.globalAlpha;
  g.save();
  g.translate(x, y);
  g.scale(1, flat);
  g.rotate(rot);
  g.imageSmoothingEnabled = true;
  g.globalAlpha = a0 * Math.min(1, a);
  g.drawImage(c, -R, -R, R * 2, R * 2);
  if (gq().glow) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = a0 * Math.min(1, a) * 0.45;
    g.drawImage(c, -R, -R, R * 2, R * 2);
  }
  g.restore();
}
const abre = (k, e = 0.14, s = 0.3) => (k < e ? k / e : k > 1 - s ? (1 - k) / s : 1),
  mola = k => {
    k = clamp01(k);
    return 1 + Math.pow(2, -9 * k) * Math.sin((k * 10 - 0.75) * 2.094) * (k ? 1 : 0) - (k ? 0 : 1);
  };
/* luz atrás de tudo */
const halo71 = (g, x, y, R, col, a) => {
  const c0 = g.globalCompositeOperation,
    a0 = g.globalAlpha;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = a0 * a;
  g.drawImage(softTex(col), x - R, y - R, R * 2, R * 2);
  g.globalAlpha = a0;
  g.globalCompositeOperation = c0;
};

/* ================================ MUNDO ================================
   [cor de cima, cor de baixo, força, desenho por cima]. (X, Y, W, H) = a tela */
const gota71 = (g, x, y, w, h) => {
  g.beginPath();
  g.moveTo(x - w, y);
  g.bezierCurveTo(x - w * 0.5, y + h * 0.4, x - w * 0.55, y + h * 0.7, x - w * 0.5, y + h * 0.86);
  g.arc(x, y + h * 0.88, w * 0.5, Math.PI, 0, true);
  g.bezierCurveTo(x + w * 0.55, y + h * 0.7, x + w * 0.5, y + h * 0.4, x + w, y);
  g.fill();
};
const MUNDO = {
  furia: [
    '#1a0202',
    '#4a0a02',
    0.74,
    (g, X, Y, W, H, t, p, a) => {
      const b = 0.5 + 0.5 * Math.pow(Math.abs(Math.sin(t / 190)), 3),
        q = g.createRadialGradient(X + W / 2, Y + H / 2, H * 0.34, X + W / 2, Y + H / 2, W * 0.62);
      q.addColorStop(0, 'rgba(220,30,0,0)');
      q.addColorStop(1, `rgba(230,40,0,${0.55 * b})`);
      g.fillStyle = q;
      g.fillRect(X, Y, W, H);
      for (let i = 0; i < 34; i++) {
        const u = ((t / 900) * (0.6 + hsh(i)) + hsh(i + 7)) % 1;
        disc(
          g,
          X + W * hsh(i + 3) + Math.sin(t / 200 + i) * 14,
          Y + H * (1.05 - u * 1.1),
          1.2 + 2.4 * hsh(i + 9),
          i % 3 ? p[2] : p[3],
        );
      }
    },
  ],
  armas: [
    '#0a0e16',
    '#1c2432',
    0.72,
    (g, X, Y, W, H, t, p, a) => {
      g.lineCap = 'butt';
      for (let i = 0; i < 9; i++) {
        const u = (t / 420 + hsh(i * 3)) % 1,
          y = Y + H * (hsh(i + 1) * 1.3 - 0.15),
          l = W * (0.2 + 0.3 * hsh(i + 5)),
          x = X - l + (W + l * 2) * u;
        g.globalAlpha = a * (0.25 + 0.6 * hsh(i + 2));
        g.strokeStyle = i % 3 ? p[2] : '#ff4a5a';
        g.lineWidth = 0.8 + 2.2 * hsh(i + 8);
        g.beginPath();
        g.moveTo(x, y + l * 0.2);
        g.lineTo(x + l, y - l * 0.2);
        g.stroke();
      }
    },
  ],
  gladiador: [
    '#1c1206',
    '#3c260a',
    0.7,
    (g, X, Y, W, H, t, p, a) => {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const x = X + W * (0.12 + i * 0.25),
          z = Math.sin(t / 700 + i * 1.7) * W * 0.12,
          q = g.createLinearGradient(0, Y, 0, Y + H * 0.9);
        q.addColorStop(0, 'rgba(255,214,120,.34)');
        q.addColorStop(1, 'rgba(255,214,120,0)');
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(x - 8, Y);
        g.lineTo(x + 8, Y);
        g.lineTo(x + z + W * 0.09, Y + H);
        g.lineTo(x + z - W * 0.09, Y + H);
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 18; i++) {
        const u = (t / 2600 + hsh(i)) % 1;
        stamp(
          g,
          'folha',
          'gladiador',
          X + W * hsh(i + 4) + Math.sin(t / 300 + i) * 20,
          Y + H * u,
          0.9,
          t / 260 + i,
          0.8,
        );
      }
    },
  ],
  fogo: [
    '#1c0800',
    '#5a1a00',
    0.7,
    (g, X, Y, W, H, t, p, a) => {
      const q = g.createLinearGradient(0, Y + H, 0, Y + H * 0.4);
      q.addColorStop(0, 'rgba(255,110,20,.42)');
      q.addColorStop(1, 'rgba(255,110,20,0)');
      g.fillStyle = q;
      g.fillRect(X, Y, W, H);
    },
  ],
  gelo: [
    '#04101e',
    '#0c2c48',
    0.74,
    (g, X, Y, W, H, t, p, a, pal, k) => {
      const c = Math.min(1, k * 3);
      for (const [x, y, r] of [
        [X, Y, 0.1],
        [X + W, Y, 0.5],
        [X, Y + H, 0.8],
        [X + W, Y + H, 0.3],
      ])
        selo71(g, 'gelo', pal, x, y, H * 0.46 * eo(c), 0.8, r, 1);
      for (let i = 0; i < 40; i++) {
        const u = ((t / 2400) * (0.6 + hsh(i)) + hsh(i + 3)) % 1;
        disc(g, X + W * ((hsh(i + 1) + u * 0.25) % 1), Y + H * u, 1 + 2 * hsh(i + 6), '#ffffff');
      }
    },
  ],
  arcano: [
    '#0a0320',
    '#220a4a',
    0.78,
    (g, X, Y, W, H, t, p, a, pal) => {
      selo71(g, 'arcano', pal, X + W / 2, Y + H / 2, W * 0.56, 0.3, t / 2600, 1);
      selo71(g, 'arcano', pal, X + W / 2, Y + H / 2, W * 0.34, 0.22, -t / 1900, 1);
      for (let i = 0; i < 46; i++) {
        const z = 0.5 + 0.5 * Math.sin(t / 170 + i * 2.4);
        g.globalAlpha = a * z;
        g.fillStyle = i % 4 ? p[2] : '#fff';
        const s = 1 + 2 * hsh(i + 8);
        g.fillRect(X + W * hsh(i), Y + H * hsh(i + 40), s, s);
      }
    },
  ],
  bastiao: [
    '#0c0e12',
    '#2a2620',
    0.68,
    (g, X, Y, W, H, t, p, a, pal, k) => {
      const s = eo(Math.min(1, k * 4)),
        n = 11;
      for (let i = 0; i < n; i++) {
        const w = W / n,
          h = H * (0.12 + 0.1 * hsh(i * 3)) * s,
          x = X + i * w;
        for (const [y, d] of [
          [Y + H - h, 1],
          [Y, 0],
        ]) {
          const hh = d ? h : h * 0.55;
          g.fillStyle = '#23262c';
          g.fillRect(x, y, w, hh);
          g.fillStyle = i % 2 ? '#4a4e58' : '#5a5e68';
          g.fillRect(x + 1.5, y + 1.5, w - 3, hh - 3);
          g.fillStyle = 'rgba(255,255,255,.16)';
          g.fillRect(x + 1.5, y + 1.5, w - 3, 3);
        }
      }
      for (let i = 0; i < 20; i++) {
        const u = (t / 1100 + hsh(i)) % 1;
        g.fillStyle = '#a89c86';
        g.globalAlpha = a * (1 - u);
        g.fillRect(X + W * hsh(i + 2), Y + H * u, 2 + 3 * hsh(i + 5), 2 + 3 * hsh(i + 5));
      }
    },
  ],
  vinganca: [
    '#120003',
    '#34020a',
    0.78,
    (g, X, Y, W, H, t, p, a, pal, k) => {
      const s = eo(Math.min(1, k * 4));
      g.lineCap = 'round';
      for (const [x0, y0, x1, y1] of [
        [0, 0.16, 0.4, 0],
        [1, 0.2, 0.62, 0],
        [0, 0.8, 0.34, 1],
        [1, 0.84, 0.68, 1],
      ]) {
        const n = 9;
        for (let i = 0; i < n * s; i++) {
          const u = i / n,
            x = X + W * (x0 + (x1 - x0) * u),
            y = Y + H * (y0 + (y1 - y0) * u) + Math.sin(t / 90 + i) * 1.5,
            an = Math.atan2((y1 - y0) * H, (x1 - x0) * W);
          for (const [w, c] of [
            [8, '#1a0206'],
            [4.4, i % 2 ? p[1] : p[2]],
          ]) {
            g.strokeStyle = c;
            g.lineWidth = w;
            g.beginPath();
            g.ellipse(x, y, W * 0.026, i % 2 ? 4 : 11, an, 0, TAU);
            g.stroke();
          }
        }
      }
      const b = Math.abs(Math.sin(t / 260)),
        q = g.createRadialGradient(X + W / 2, Y + H / 2, H * 0.4, X + W / 2, Y + H / 2, W * 0.62);
      q.addColorStop(0, 'rgba(160,0,20,0)');
      q.addColorStop(1, `rgba(170,0,24,${0.3 + 0.25 * b})`);
      g.fillStyle = q;
      g.fillRect(X, Y, W, H);
    },
  ],
  juramento: [
    '#1a1204',
    '#3a2a0c',
    0.7,
    (g, X, Y, W, H, t, p, a, pal) => {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const x = X + W * (0.1 + i * 0.2) + H * 0.2,
          l = W * 0.045,
          q = g.createLinearGradient(x, Y, x - H * 0.5, Y + H);
        q.addColorStop(0, `rgba(255,220,130,${0.34 + 0.1 * Math.sin(t / 400 + i * 2)})`);
        q.addColorStop(1, 'rgba(255,220,130,0)');
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(x - l, Y);
        g.lineTo(x + l, Y);
        g.lineTo(x + l * 2.2 - H * 0.5, Y + H);
        g.lineTo(x - l * 2.2 - H * 0.5, Y + H);
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      selo71(g, 'juramento', pal, X + W / 2, Y - H * 0.06, H * 0.36, 0.6, t / 5000, 1);
    },
  ],
  luz: [
    '#3a3212',
    '#14100a',
    0.62,
    (g, X, Y, W, H, t, p, a, pal) => {
      g.globalCompositeOperation = 'lighter';
      const cx = X + W / 2;
      for (let i = 0; i < 15; i++) {
        const z = (i - 7) * 0.19 + Math.sin(t / 900 + i) * 0.03,
          l = H * 1.25,
          w = 0.035 + 0.03 * hsh(i),
          q = g.createRadialGradient(cx, Y - 30, 10, cx, Y - 30, l);
        q.addColorStop(0, `rgba(255,246,200,${0.3 + 0.2 * Math.sin(t / 240 + i * 2)})`);
        q.addColorStop(1, 'rgba(255,246,200,0)');
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(cx, Y - 30);
        g.lineTo(cx + Math.sin(z - w) * l, Y - 30 + Math.cos(z - w) * l);
        g.lineTo(cx + Math.sin(z + w) * l, Y - 30 + Math.cos(z + w) * l);
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 12; i++) {
        const u = (t / 3000 + hsh(i)) % 1,
          x = X + W * hsh(i + 2) + Math.sin(t / 420 + i) * 26,
          y = Y + H * u;
        g.save();
        g.translate(x, y);
        g.rotate(Math.sin(t / 420 + i) * 0.8);
        g.fillStyle = '#fffbe8';
        g.beginPath();
        g.ellipse(0, 0, 9, 2.6, 0, 0, TAU);
        g.fill();
        g.restore();
      }
    },
  ],
  natureza: [
    '#03100a',
    '#0e2c12',
    0.72,
    (g, X, Y, W, H, t, p, a, pal, k) => {
      const s = eo(Math.min(1, k * 4));
      for (let i = 0; i < 26; i++) {
        const e = i % 2,
          u = i / 26,
          x = X + (e ? W - W * 0.3 * hsh(i) * s : W * 0.3 * hsh(i) * s),
          y = Y + H * 0.34 * hsh(i + 5) * s - 10;
        g.save();
        g.translate(x, y);
        g.rotate(Math.sin(t / 500 + i) * 0.16 + (e ? 2.4 : 0.7) + hsh(i + 3));
        g.fillStyle = i % 3 ? '#0a2410' : '#14401c';
        g.beginPath();
        g.ellipse(0, 0, 34 + 16 * hsh(i + 8), 12, 0, 0, TAU);
        g.fill();
        g.strokeStyle = p[1];
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(-32, 0);
        g.lineTo(32, 0);
        g.stroke();
        g.restore();
      }
      for (let i = 0; i < 22; i++) {
        const x = X + W * (hsh(i) + 0.04 * Math.sin(t / 700 + i * 3)),
          y = Y + H * (hsh(i + 11) + 0.05 * Math.cos(t / 600 + i));
        halo71(g, x, y, 11, p[2], 0.5 + 0.5 * Math.sin(t / 160 + i * 2));
      }
    },
  ],
  lua: [
    '#050724',
    '#141a4a',
    0.78,
    (g, X, Y, W, H, t, p, a, pal) => {
      const r = H * 0.36,
        x = X + W * 0.82,
        y = Y + H * 0.2;
      halo71(g, x, y, r * 2.2, '#aab4ff', 0.55);
      disc(g, x, y, r * 0.62, '#e8ecff');
      disc(g, x - r * 0.1, y - r * 0.08, r * 0.5, '#fbfcff');
      for (const [i, j, z] of [
        [0.2, 0.1, 0.1],
        [-0.2, 0.24, 0.07],
        [0.05, -0.28, 0.08],
        [0.3, -0.16, 0.05],
      ])
        disc(g, x + i * r, y + j * r, z * r, '#c8d0f4');
      for (let i = 0; i < 50; i++) {
        const s = 1 + 1.6 * hsh(i + 5);
        g.globalAlpha = a * (0.35 + 0.65 * Math.abs(Math.sin(t / 300 + i)));
        g.fillStyle = '#fff';
        g.fillRect(X + W * hsh(i), Y + H * hsh(i + 30), s, s);
      }
    },
  ],
  ossos: [
    '#0c0b09',
    '#26221a',
    0.76,
    (g, X, Y, W, H, t, p, a, pal, k) => {
      const s = eo(Math.min(1, k * 4));
      g.lineCap = 'round';
      for (const e of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const x = e < 0 ? X : X + W,
            y = Y + H * (0.12 + i * 0.19),
            l = W * (0.2 - 0.02 * Math.abs(i - 2)) * s;
          for (const [w, c] of [
            [17, '#16120c'],
            [12, '#8a7e66'],
            [5, '#e8dfc6'],
          ]) {
            g.strokeStyle = c;
            g.lineWidth = w;
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(x - e * l * 0.7, y - H * 0.05, x - e * l, y + H * 0.1);
            g.stroke();
          }
        }
      for (let i = 0; i < 26; i++) {
        const u = (t / 2600 + hsh(i)) % 1;
        g.globalAlpha = a * 0.7;
        g.fillStyle = '#b8b0a0';
        g.fillRect(X + W * hsh(i + 3) + Math.sin(t / 400 + i) * 18, Y + H * u, 2, 2);
      }
    },
  ],
  praga: [
    '#050c02',
    '#1c3006',
    0.74,
    (g, X, Y, W, H, t, p, a, pal) => {
      for (let i = 0; i < 9; i++) {
        const x = X + W * (((i / 8 + t / 9000) % 1.1) - 0.05),
          y = Y + H * (0.98 + 0.03 * Math.sin(t / 500 + i));
        com5(g, 0.75, () => {
          g.globalAlpha *= 1;
          halo71(g, x, y, H * 0.34, i % 2 ? '#7ab01e' : '#4a7a10', 0.5);
        });
      }
      for (let i = 0; i < 20; i++) {
        const u = ((t / 1900) * (0.6 + hsh(i)) + hsh(i + 5)) % 1,
          r = 4 + 11 * hsh(i + 2),
          x = X + W * hsh(i + 9) + Math.sin(t / 260 + i) * 9,
          y = Y + H * (1.05 - u);
        g.globalAlpha = a * (1 - u) * 0.9;
        g.strokeStyle = p[2];
        g.lineWidth = 1.8;
        g.beginPath();
        g.arc(x, y, r * (u > 0.92 ? 1.6 : 1), 0, TAU);
        g.stroke();
        disc(g, x - r * 0.35, y - r * 0.4, r * 0.2, p[3]);
      }
    },
  ],
  sangue: [
    '#1c0006',
    '#0c0004',
    0.78,
    (g, X, Y, W, H, t, p, a, pal, k) => {
      const s = eo(Math.min(1, k * 2.4)),
        n = 22;
      g.fillStyle = '#5a0414';
      g.fillRect(X, Y, W, H * 0.045 * s);
      for (let i = 0; i < n; i++)
        gota71(
          g,
          X + (W * (i + 0.5)) / n,
          Y + H * 0.04 * s,
          (W / n) * 0.62,
          H * (0.06 + 0.3 * hsh(i * 7) * (0.7 + 0.3 * Math.sin(t / 700 + i))) * s,
        );
      g.fillStyle = '#a80c28';
      for (let i = 0; i < n; i++)
        gota71(g, X + (W * (i + 0.5)) / n - 2, Y, (W / n) * 0.4, H * (0.06 + 0.26 * hsh(i * 7)) * s);
      const b = Math.pow(Math.abs(Math.sin(t / 330)), 6),
        q = g.createRadialGradient(X + W / 2, Y + H / 2, H * 0.3, X + W / 2, Y + H / 2, W * 0.6);
      q.addColorStop(0, 'rgba(180,0,30,0)');
      q.addColorStop(1, `rgba(190,0,34,${0.2 + 0.4 * b})`);
      g.fillStyle = q;
      g.fillRect(X, Y, W, H);
    },
  ],
  punho: [
    '#160a02',
    '#2c1604',
    0.7,
    (g, X, Y, W, H, t, p, a, pal) => {
      const cx = X + W / 2,
        cy = Y + H / 2,
        f = Math.floor(t / 55);
      for (let i = 0; i < 54; i++) {
        const z = (i / 54) * TAU + hsh(f + i) * 0.08,
          r0 = H * (0.42 + 0.2 * hsh(f * 3 + i)),
          r1 = W * 0.75,
          w = 0.006 + 0.02 * hsh(f + i * 5);
        g.fillStyle = i % 4 ? 'rgba(255,240,205,.5)' : p[2];
        g.beginPath();
        g.moveTo(cx + Math.cos(z) * r0, cy + Math.sin(z) * r0);
        g.lineTo(cx + Math.cos(z - w) * r1, cy + Math.sin(z - w) * r1);
        g.lineTo(cx + Math.cos(z + w) * r1, cy + Math.sin(z + w) * r1);
        g.fill();
      }
    },
  ],
  vento: [
    '#04161a',
    '#0e3a3a',
    0.66,
    (g, X, Y, W, H, t, p, a) => {
      g.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const u = (t / (900 + 500 * hsh(i)) + hsh(i + 4)) % 1.3,
          x = X + W * (u * 1.3 - 0.3),
          y = Y + H * hsh(i + 2),
          l = W * (0.16 + 0.2 * hsh(i + 7));
        g.globalAlpha = a * (0.3 + 0.6 * hsh(i + 1));
        g.strokeStyle = i % 3 ? p[2] : '#fff';
        g.lineWidth = 1 + 2.6 * hsh(i + 9);
        g.beginPath();
        g.moveTo(x - l, y);
        g.bezierCurveTo(x - l * 0.6, y - 16, x - l * 0.3, y + 16, x, y);
        if (i % 2) g.arc(x, y - 12, 12, Math.PI / 2, -Math.PI, true);
        g.stroke();
      }
    },
  ],
  harmonia: [
    '#1e0a24',
    '#4a1c3c',
    0.64,
    (g, X, Y, W, H, t, p, a, pal) => {
      const q = g.createLinearGradient(0, Y, 0, Y + H);
      q.addColorStop(0, 'rgba(255,150,200,0)');
      q.addColorStop(1, 'rgba(255,160,200,.3)');
      g.fillStyle = q;
      g.fillRect(X, Y, W, H);
      for (const e of [0, 1]) selo71(g, 'harmonia', pal, X + W * e, Y + H, H * 0.44, 0.5, ((e ? -1 : 1) * t) / 3000, 1);
      for (let i = 0; i < 30; i++) {
        const u = ((t / 3200) * (0.7 + hsh(i) * 0.6) + hsh(i + 5)) % 1;
        stamp(
          g,
          'folha',
          'harmonia',
          X + W * ((hsh(i + 2) + u * 0.22) % 1) + Math.sin(t / 380 + i) * 18,
          Y + H * u,
          1 + hsh(i),
          t / 300 + i,
          0.9,
        );
      }
    },
  ],
  elemental: [
    '#0a0c14',
    '#141a24',
    0.74,
    (g, X, Y, W, H, t, p, a, pal, k) => {
      const r = H * 0.62 * eo(Math.min(1, k * 4));
      for (const [x, y, c, pl, i] of [
        [X, Y, '#ff6a1a', 'fogo', 0],
        [X + W, Y, '#8ad0ff', 'agua', 1],
        [X, Y + H, '#b8935c', 'terra', 2],
        [X + W, Y + H, '#c0f4ff', 'ar', 3],
      ]) {
        halo71(g, x, y, r * 1.5, c, 0.75);
        selo71(g, 'elemental', pl, x, y, r * 0.74, 0.85, ((i % 2 ? -1 : 1) * t) / 1700, 1);
      }
    },
  ],
  draconico: [
    '#140206',
    '#3a0a08',
    0.76,
    (g, X, Y, W, H, t, p, a, pal, k) => {
      const s = eo(Math.min(1, k * 4)),
        n = 12;
      for (const e of [0, 1])
        for (let j = 0; j < 2; j++)
          for (let i = 0; i <= n; i++) {
            const x = X + (W * (i + j * 0.5)) / n,
              y = e ? Y + H - H * 0.1 * s * (1 - j) + 6 : Y + H * 0.1 * s * (1 - j) - 6,
              w = (W / n) * 0.56,
              d = e ? -1 : 1,
              v = 0.5 + 0.5 * Math.sin(t / 220 + i * 0.7 + j);
            g.fillStyle = '#2a0408';
            g.beginPath();
            g.moveTo(x - w, y - d * 30);
            g.quadraticCurveTo(x - w, y + d * 14, x, y + d * 30);
            g.quadraticCurveTo(x + w, y + d * 14, x + w, y - d * 30);
            g.fill();
            g.strokeStyle = v > 0.6 ? p[2] : p[1];
            g.lineWidth = 2.4;
            g.stroke();
          }
      const q = g.createLinearGradient(0, Y + H, 0, Y + H * 0.5);
      q.addColorStop(0, 'rgba(255,90,20,.34)');
      q.addColorStop(1, 'rgba(255,90,20,0)');
      g.fillStyle = q;
      g.fillRect(X, Y, W, H);
    },
  ],
  espectral: [
    '#02110f',
    '#06282a',
    0.8,
    (g, X, Y, W, H, t, p, a, pal, k) => {
      for (let i = 0; i < 15; i++) {
        const f = Math.floor(t / 900 + hsh(i) * 4),
          x = X + W * hsh(f * 7 + i),
          y = Y + H * hsh(f * 5 + i + 3),
          c = Math.abs(x - X - W / 2) < W * 0.2 && Math.abs(y - Y - H / 2) < H * 0.25;
        if (c) continue;
        const b = Math.sin(((t / 900 + hsh(i) * 4) % 1) * Math.PI),
          s = 9 + 10 * hsh(i + 5);
        for (const e of [-1, 1]) {
          g.save();
          g.translate(x + e * s, y);
          g.scale(1, Math.max(0.05, b));
          g.fillStyle = p[2];
          g.beginPath();
          g.moveTo(-e * s * 0.7, s * 0.25);
          g.quadraticCurveTo(0, -s * 0.6, e * s * 0.7, -s * 0.3);
          g.quadraticCurveTo(e * s * 0.3, s * 0.5, -e * s * 0.7, s * 0.25);
          g.fill();
          disc(g, 0, 0, s * 0.16, '#02110f');
          g.restore();
        }
      }
      for (let i = 0; i < 6; i++) halo71(g, X + W * (((i / 5 + t / 12000) % 1.2) - 0.1), Y + H, H * 0.3, p[1], 0.5);
    },
  ],
};
const VEU71 = { ate: 0, sp: '' };
function mundo71(sp, pal, dur, f = 1) {
  const M = MUNDO[sp];
  if (!M || (now < VEU71.ate - 160 && f < 1)) return;
  VEU71.ate = now + dur;
  const p = PAL3[pal],
    tela = () => [camX - 4, camY - 4, vw + 8, vh + 8],
    al = k => abre(k, Math.min(0.3, 130 / dur), Math.min(0.45, 300 / dur));
  f3(
    dur,
    (g, k) => {
      const [X, Y, W, H] = tela(),
        q = g.createLinearGradient(0, Y, 0, Y + H);
      q.addColorStop(0, M[0]);
      q.addColorStop(1, M[1]);
      g.globalAlpha = M[2] * (f < 1 ? 0.72 : 1) * al(k);
      g.fillStyle = q;
      g.fillRect(X, Y, W, H);
    },
    { ground: 1 },
  );
  f3(dur, (g, k, t) => {
    const a = al(k) * (f < 1 ? 0.6 : 1),
      [X, Y, W, H] = tela();
    g.globalAlpha = a * 0.3 * M[2];
    g.fillStyle = M[0];
    g.fillRect(X, Y, W, H);
    g.globalAlpha = a;
    if (f >= 1 || GFX.lvl !== 'baixa') M[3](g, X, Y, W, H, t, p, a, pal, k);
  });
}

/* ================================ CARGA ================================
   como a força chega até o herói: [jeito, símbolo, quantos, raio, giro do selo] */
const CARGA = {
  furia: ['ferve', 'chama', 12, 40, 5],
  armas: ['laminas', 'espada', 8, 58, 9],
  gladiador: ['ergue', 'estrela', 8, 40, 2],
  fogo: ['espiral', 'chama', 14, 54, 4],
  gelo: ['congela', 'floco', 10, 52, 1],
  arcano: ['orbita', 'runa', 9, 44, -5],
  bastiao: ['pedras', 'escudo', 8, 42, 0.6],
  vinganca: ['puxa', 'espinho', 10, 62, -3],
  juramento: ['desce', 'martelo', 7, 44, 1.6],
  luz: ['desce', 'cruz', 9, 50, 0.8],
  natureza: ['brota', 'folha', 13, 44, 1.2],
  lua: ['orbita', 'lua', 8, 50, 2],
  ossos: ['pedras', 'osso', 9, 46, -1.6],
  praga: ['ferve', 'bolha', 12, 44, -0.8],
  sangue: ['puxa', 'gota', 14, 56, 1],
  punho: ['implode', 'punho', 10, 66, 7],
  vento: ['espiral', 'vento', 12, 60, 8],
  harmonia: ['brota', 'lotus', 10, 48, -1],
  elemental: ['quatro', 'gema', 12, 52, 3],
  draconico: ['implode', 'olho', 9, 58, 2.4],
  espectral: ['orbita', 'fantasma', 7, 54, -2],
};
const PAL4E = ['fogo', 'agua', 'terra', 'ar'];
function carga71(s, sp, pal, T0, m = 1) {
  const [jeito, gl, n, R0, giro] = CARGA[sp],
    p = PAL3[pal],
    N = nq(n * (m > 1 ? 1.3 : 1)),
    R = R0 * m;
  f3(
    T0 + 260,
    (g, k, t) => {
      const [x, y] = efeet(s),
        u = Math.min(1, t / T0),
        sai = Math.max(0, (t - T0) / 260),
        r = 34 * m * (0.35 + 0.65 * mola(u)) * (1 + sai * 0.55);
      selo71(g, sp, pal, x, y, r, Math.min(1, u * 4) * (1 - sai), (giro * t) / 1000);
      halo71(g, x, y, r * 1.2, p[1], 0.5 * (1 - sai));
    },
    { ground: 1 },
  );
  f3(T0, (g, k, t) => {
    const [x, y] = ecen(s),
      e = 1 - k;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU,
        h = hsh(i * 3 + 1);
      let X = x,
        Y = y,
        z = 1,
        al = Math.min(1, k * 5),
        rt = 0,
        pl = pal;
      switch (jeito) {
        case 'ferve': {
          const u = (k * 1.5 + h) % 1;
          X += Math.cos(a) * R * 0.7 + Math.sin(t / 60 + i) * 3;
          Y += 20 - u * R * 1.5;
          z = 1.4 - u;
          al *= 1 - u;
          break;
        }
        case 'laminas': {
          const q = a + t / 130;
          X += Math.cos(q) * R * (0.5 + 0.5 * e);
          Y += Math.sin(q) * R * 0.5 * (0.5 + 0.5 * e);
          z = 1.5;
          rt = q + 0.8;
          break;
        }
        case 'ergue': {
          const u = clamp01(k * 1.6 - (i / N) * 0.5);
          X += (i - (N - 1) / 2) * R * 0.26;
          Y += 18 - eo(u) * R * (0.9 + 0.5 * Math.sin((i / (N - 1)) * Math.PI));
          z = 1.3;
          al *= u * 3 > 1 ? 1 : u * 3;
          break;
        }
        case 'espiral': {
          const u = clamp01(k * 1.35 - h * 0.35),
            q = a + u * 7;
          X += Math.cos(q) * R * (1 - u);
          Y += Math.sin(q) * R * 0.7 * (1 - u);
          z = 1.6 - u;
          rt = q;
          al *= u < 0.02 ? 0 : 1;
          break;
        }
        case 'congela': {
          const u = clamp01(k * 2 - h);
          X += Math.cos(a) * R * (0.5 + 0.5 * h);
          Y += Math.sin(a) * R * 0.7 * (0.5 + 0.5 * h) - 6;
          z = 2 * u * (1 - Math.max(0, k - 0.7) * 2);
          rt = t / 500 + i;
          break;
        }
        case 'orbita': {
          const q = a + t / 210,
            d = R * (1.1 - 0.55 * ei(k));
          X += Math.cos(q) * d;
          Y += Math.sin(q) * d * 0.4 - 6 - 10 * Math.sin(i * 2 + t / 180);
          z = Math.sin(q) < 0 ? 0.95 : 1.5;
          al *= Math.sin(q) < 0 ? 0.55 : 1;
          break;
        }
        case 'pedras': {
          X += Math.cos(a) * R;
          Y += 16 + Math.sin(a) * R * 0.45 - eo(k) * (24 + 26 * h) + Math.sin(t / 60 + i * 2) * 2;
          z = 1.3;
          rt = h * 6 + t / 900;
          break;
        }
        case 'puxa': {
          const u = clamp01(k * 1.5 - h * 0.5),
            q = a + 0.5 * u;
          X += Math.cos(q) * R * 1.2 * (1 - ei(u));
          Y += Math.sin(q) * R * 0.8 * (1 - ei(u));
          z = 1.2;
          rt = q + 1.57;
          g.globalAlpha = al * 0.7;
          g.strokeStyle = p[2];
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X + Math.cos(q) * 16, Y + Math.sin(q) * 12);
          g.stroke();
          g.globalAlpha = 1;
          break;
        }
        case 'desce': {
          const u = clamp01(k * 1.5 - h * 0.5);
          X += (h - 0.5) * R * 1.6 + Math.cos(a) * 8;
          Y += -R * 2 * (1 - eo(u)) + 8;
          z = 1.3;
          al *= u * 4 > 1 ? 1 - u * 0.5 : u * 4;
          break;
        }
        case 'brota': {
          const u = clamp01(k * 1.7 - (i / N) * 0.6),
            q = a + 0.6;
          X += Math.cos(q) * R * eo(u);
          Y += 18 + Math.sin(q) * R * 0.5 * eo(u) - 8 * u;
          z = 1.7 * mola(u);
          rt = q;
          break;
        }
        case 'implode': {
          const u = ei(k);
          X += Math.cos(a) * R * (1 - u) * 1.2;
          Y += Math.sin(a) * R * (1 - u);
          z = 1.6 - u * 0.9;
          rt = 0;
          break;
        }
        case 'quatro': {
          const q = a + t / 170;
          pl = PAL4E[i % 4];
          X += Math.cos(q) * R * (0.6 + 0.4 * Math.sin(k * 9));
          Y += Math.sin(q) * R * 0.5;
          z = 1.5;
          break;
        }
      }
      if (z > 0.05) stamp(g, gl, pl, X, Y, z * Math.sqrt(m), rt, clamp01(al));
    }
    glow3(x, y, 34 * m * (0.6 + k), p[2], 0.5 * k);
  });
}

/* ================================ IMPACTO ================================ */
const linhaL = (g, pts, L) => {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [w, c, a] of L) {
    const a0 = g.globalAlpha;
    if (a != null) g.globalAlpha = a0 * a;
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
    g.stroke();
    g.globalAlpha = a0;
  }
};
const rasgo = (g, x, y, a, L, w, c) => {
  const ca = Math.cos(a),
    sa = Math.sin(a),
    n = 10,
    A0 = [],
    B = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      d = (u - 0.5) * L,
      q = Math.sin(u * Math.PI) * L * 0.13,
      h = (w * Math.sin(Math.pow(u, 0.8) * Math.PI)) / 2;
    A0.push([x + ca * d - sa * (q - h), y + sa * d + ca * (q - h)]);
    B.push([x + ca * d - sa * (q + h), y + sa * d + ca * (q + h)]);
  }
  poly(g, [...A0, ...B.reverse()], c);
};
const IMP = {
  furia(x, y, b, a, pal, p) {
    const z = a + 0.9;
    f3(520, (g, k) => {
      const e = eo(Math.min(1, k * 5)),
        f = 1 - ei(clamp01((k - 0.3) / 0.7));
      for (let i = -1; i <= 1; i++) {
        const X = x - Math.sin(z) * i * 19 * b,
          Y = y + Math.cos(z) * i * 19 * b,
          L = (112 - Math.abs(i) * 22) * b * e;
        g.globalAlpha = f;
        rasgo(g, X, Y, z, L * 1.08, 21 * b * f, p[0]);
        rasgo(g, X, Y, z, L, 14 * b * f, p[1]);
        rasgo(g, X, Y, z, L * 0.9, 8 * b * f, p[2]);
        rasgo(g, X, Y, z, L * 0.72, 3.4 * b * f, '#fffbe0');
      }
      glow3(x, y, 90 * b, p[1], 0.8 * f);
    });
    eFlames(x, y + 16, 24 * b, 6 * b, pal, { h: 34 * b, life: 620, delay: 90 });
  },
  armas(x, y, b, a, pal, p) {
    const n = 7;
    f3(560, (g, k) => {
      const v = k < 0.3 ? k / 0.3 : 1,
        f = k > 0.5 ? (1 - k) * 2 : 1;
      for (let i = 0; i < n; i++) {
        const z = (i / n) * TAU + a,
          d = (100 * (1 - ei(v)) + 15) * b;
        g.globalAlpha = f * Math.min(1, v * 3);
        big('espada', g, pal, x + Math.cos(z) * d, y + Math.sin(z) * d * 0.8, 0.62 * b, z + Math.PI / 2, 0, 0.29);
      }
      if (v < 1) return;
      const q = (k - 0.3) / 0.7;
      for (const z of [a + 0.78, a - 0.78]) {
        const L = 100 * b * eo(Math.min(1, q * 4));
        g.globalAlpha = 1 - q;
        linhaL(
          g,
          [
            [x - Math.cos(z) * L, y - Math.sin(z) * L],
            [x + Math.cos(z) * L, y + Math.sin(z) * L],
          ],
          [
            [11 * (1 - q), p[1], 0.5],
            [4 * (1 - q), '#fff'],
          ],
        );
      }
      glow3(x, y, 80 * b, p[2], 1 - q);
    });
  },
  gladiador(x, y, b, a, pal, p) {
    f3(560, (g, k) => {
      const e = eo(Math.min(1, k * 3)),
        f = 1 - ei(k);
      selo71(g, 'gladiador', pal, x, y, 58 * b * e, f, k * 1.2, 1);
      g.globalAlpha = f;
      for (let i = 0; i < 12; i++) {
        const z = (i / 12) * TAU + 0.13,
          r0 = 30 * b * e,
          r1 = (62 + 34 * (i % 2)) * b * e;
        poly(
          g,
          [
            [x + Math.cos(z - 0.05) * r0, y + Math.sin(z - 0.05) * r0],
            [x + Math.cos(z) * r1, y + Math.sin(z) * r1],
            [x + Math.cos(z + 0.05) * r0, y + Math.sin(z + 0.05) * r0],
          ],
          i % 2 ? p[3] : p[2],
        );
      }
      glow3(x, y, 90 * b, p[1], 0.7 * f);
    });
    ePuffs(x, y + 16, 7 * b, 34 * b, '#7a5a30', '#c8a060', { up: 22, life: 800 });
  },
  fogo(x, y, b, a, pal, p) {
    f3(640, (g, k) => {
      const e = eo(k),
        f = 1 - ei(k);
      selo71(g, 'fogo', pal, x, y, 74 * b * (0.3 + 0.7 * e), f, k * 4.4, 1);
      selo71(g, 'fogo', pal, x, y, 44 * b * (0.3 + 0.7 * e), f, -k * 6, 1);
      glow3(x, y, 120 * b, p[1], f);
    });
    for (let i = 0; i < 6; i++) {
      const z = (i / 6) * TAU + a;
      f3(520, (g, k) => {
        const r = 78 * b * eo(k),
          q = z + k * 1.9;
        g.globalAlpha = 1 - k;
        chama4(
          g,
          pal,
          x + Math.cos(q) * r,
          y + 14 + Math.sin(q) * r * 0.6,
          34 * b * (1 - k * 0.5),
          16 * b,
          k * 700,
          i / 6,
          1,
        );
      });
    }
  },
  gelo(x, y, b, a, pal, p) {
    const L = Array.from({ length: nq(13) }, (_, i) => [(i / 13) * TAU + rnd(-0.1, 0.1), rnd(0.6, 1), rnd(10, 20)]);
    f3(760, (g, k) => {
      const e = mola(Math.min(1, k * 2.4)),
        f = k > 0.55 ? (1 - k) / 0.45 : 1;
      selo71(g, 'gelo', pal, x, y, 66 * b * e, f, a, 1);
      g.globalAlpha = f;
      for (const [z, v, l] of L) {
        const d = 92 * b * v * eo(k),
          X = x + Math.cos(z) * d,
          Y = y + Math.sin(z) * d * 0.85,
          c = Math.cos(z),
          s = Math.sin(z);
        poly(
          g,
          [
            [X + c * l * b, Y + s * l * b],
            [X - s * 4.4 * b, Y + c * 4.4 * b],
            [X - c * l * 0.5 * b, Y - s * l * 0.5 * b],
            [X + s * 4.4 * b, Y - c * 4.4 * b],
          ],
          p[1],
        );
        poly(
          g,
          [
            [X + c * l * b, Y + s * l * b],
            [X - s * 3 * b, Y + c * 3 * b],
            [X - c * l * 0.3 * b, Y - s * l * 0.3 * b],
          ],
          '#f4fcff',
        );
      }
      glow3(x, y, 90 * b, p[1], 0.7 * f);
    });
  },
  arcano(x, y, b, a, pal, p) {
    f3(640, (g, k) => {
      const v = k < 0.32 ? 1 - k / 0.32 : 0,
        q = k < 0.32 ? 0 : (k - 0.32) / 0.68,
        f = 1 - q;
      for (let i = 0; i < 4; i++) {
        const r = (v ? 24 + 86 * ei(v) + i * 9 : (26 + i * 20) * (1 + eo(q) * 1.5)) * b,
          m = 3 + i,
          o = (i % 2 ? 1 : -1) * k * 7;
        g.globalAlpha = f;
        const P0 = Array.from({ length: m + 1 }, (_, j) => [
          x + Math.cos((j * TAU) / m + o) * r,
          y + Math.sin((j * TAU) / m + o) * r,
        ]);
        linhaL(g, P0, [
          [7, p[0], 0.8],
          [4, p[1]],
          [1.7, '#fff'],
        ]);
      }
      if (q)
        for (const [L, w] of [
          [130, 9],
          [60, 6],
        ])
          for (const z of [0, Math.PI / 2]) {
            const o = z + (L < 100 ? 0.785 : 0),
              l = L * b * (1 - q * 0.4);
            g.globalAlpha = f;
            poly(
              g,
              [
                [x + Math.cos(o) * l, y + Math.sin(o) * l],
                [x - Math.sin(o) * w * f, y + Math.cos(o) * w * f],
                [x - Math.cos(o) * l, y - Math.sin(o) * l],
                [x + Math.sin(o) * w * f, y - Math.cos(o) * w * f],
              ],
              z ? p[2] : '#fff',
            );
          }
      glow3(x, y, (v ? 50 : 110) * b, p[1], f);
    });
  },
  bastiao(x, y, b, a, pal, p) {
    const n = 8,
      L = Array.from({ length: n }, (_, i) => [(i / n) * TAU + 0.2, rnd(0.8, 1.2), rnd(-0.14, 0.14)]).sort(
        (q, r) => Math.sin(q[0]) - Math.sin(r[0]),
      );
    eCrack(x, y + 16, 66 * b, pal);
    f3(900, (g, k, t) => {
      const e = mola(Math.min(1, k * 3.4)),
        f = k > 0.7 ? (1 - k) / 0.3 : 1;
      for (const [z, v, l] of L) {
        const X = x + Math.cos(z) * 44 * b,
          Y = y + 18 + Math.sin(z) * 22 * b,
          h = 52 * b * v * e * f,
          w = 21 * b;
        g.save();
        g.translate(X, Y);
        g.rotate(l + Math.cos(z) * 0.2);
        g.fillStyle = '#17191d';
        g.fillRect(-w / 2 - 2, -h - 2, w + 4, h + 4);
        g.fillStyle = '#5c6470';
        g.fillRect(-w / 2, -h, w, h);
        g.fillStyle = '#8e99a8';
        g.fillRect(-w / 2, -h, w * 0.55, h);
        g.fillStyle = '#dfe8f4';
        g.fillRect(-w / 2, -h, w, Math.min(h, 5));
        g.fillStyle = 'rgba(0,0,0,.35)';
        for (let j = 12; j < h; j += 13) g.fillRect(-w / 2, -h + j, w, 2);
        g.restore();
      }
    });
    ePuffs(x, y + 18, 8 * b, 50 * b, '#5a5248', '#a89c88', { up: 14, life: 900 });
  },
  vinganca(x, y, b, a, pal, p) {
    f3(620, (g, k) => {
      const v = eo(Math.min(1, k * 4.5)),
        q = clamp01((k - 0.4) / 0.6),
        f = 1 - q;
      for (let i = 0; i < 4; i++) {
        const z = (i * TAU) / 4 + 0.6 + a * 0.2,
          D = 128 * b,
          n = 9;
        for (let j = 0; j < n; j++) {
          const d = D - (D - 12) * v * (1 - j / n) - (j / n) * 0,
            r = D * (1 - v) + (12 + ((D - 12) * j) / n) * v + q * 60 * (j / n + 0.3);
          g.globalAlpha = f;
          const X = x + Math.cos(z) * r,
            Y = y + Math.sin(z) * r * 0.8;
          for (const [w, c] of [
            [6.5, '#1a0206'],
            [3.4, j % 2 ? p[1] : p[2]],
          ]) {
            g.strokeStyle = c;
            g.lineWidth = w * b;
            g.beginPath();
            g.ellipse(X, Y, 8.5 * b, (j % 2 ? 2.6 : 5.6) * b, z, 0, TAU);
            g.stroke();
          }
        }
      }
      if (k > 0.2) selo71(g, 'vinganca', pal, x, y, (30 + 44 * q) * b, f, q * 1.6, 1);
      glow3(x, y, 88 * b, p[1], 0.8 * f);
    });
    setTimeout(() => eSpikes(x, y + 16, 40 * b, 9, 'luz', pal, { h: 46 * b, life: 520 }), 170);
  },
  juramento(x, y, b, a, pal, p) {
    f3(660, (g, k, t) => {
      const e = eo(Math.min(1, k * 3.4)),
        f = 1 - ei(k),
        H = 190 * b * e,
        w = 19 * b * f;
      selo71(g, 'juramento', pal, x, y, 62 * b * (0.4 + 0.6 * e), f, k * 0.8, 1);
      g.globalAlpha = f;
      for (const [m, c, al] of [
        [2.6, p[1], 0.3],
        [1.4, p[2], 0.8],
        [0.6, '#fff', 1],
      ]) {
        g.globalAlpha = f * al;
        g.fillStyle = c;
        g.fillRect(x - (w * m) / 2, y + 18 - H, w * m, H);
        g.fillRect(x - 56 * b * e, y - 34 * b - (w * m) / 2, 112 * b * e, w * m);
      }
      glow3(x, y - 24 * b, 120 * b, p[1], f);
    });
    eShock(x, y + 16, 58 * b, pal, { w: 8, delay: 60 });
  },
  luz(x, y, b, a, pal, p) {
    f3(760, (g, k) => {
      const f = 1 - ei(k);
      selo71(g, 'luz', pal, x, y, 86 * b * (0.3 + 0.7 * eo(Math.min(1, k * 3))), f, k * 0.5, 1);
      for (let i = 0; i < 3; i++) {
        const u = clamp01(k * 1.5 - i * 0.17);
        if (!u) continue;
        g.globalAlpha = 1 - u;
        const Y = y + 14 - 92 * b * eo(u),
          r = (34 - i * 5) * b;
        oval(g, x, Y, r, r * 0.36, p[1], 7 * b);
        oval(g, x, Y, r, r * 0.36, '#fffdf0', 3 * b);
      }
      glow3(x, y, 110 * b, p[1], f);
    });
    eFly(x, y, nq(8 * b), 'pena', pal, { v: 90 * b, life: 1000, g: 50 });
  },
  natureza(x, y, b, a, pal, p) {
    f3(860, (g, k, t) => {
      const e = eo(Math.min(1, k * 2.4)),
        f = k > 0.6 ? (1 - k) / 0.4 : 1;
      g.globalAlpha = f;
      for (let i = 0; i < 6; i++) {
        const z = (i / 6) * TAU + a,
          P0 = [];
        for (let j = 0; j <= 16 * e; j++) {
          const u = j / 16,
            q = z + u * 2.5,
            r = (8 + 78 * u) * b * (u > 0.75 ? 1 - (u - 0.75) * 0.9 : 1);
          P0.push([x + Math.cos(q) * r, y + 8 + Math.sin(q) * r * 0.62]);
        }
        if (P0.length < 2) continue;
        linhaL(g, P0, [
          [9 * b, '#12240e'],
          [6 * b, '#2f7a34'],
          [2.4 * b, p[2]],
        ]);
        const E = P0[P0.length - 1];
        for (let j = 4; j < P0.length; j += 4) stamp(g, 'folha', pal, P0[j][0], P0[j][1] - 4, 1.5 * b, z + j);
        disc(g, E[0], E[1], 4 * b, p[3]);
      }
      for (let i = 0; i < 8; i++) {
        const z = (i / 8) * TAU + 0.3,
          r = 25 * b * mola(Math.min(1, k * 2.6));
        g.save();
        g.translate(x + Math.cos(z) * r * 0.72, y + Math.sin(z) * r * 0.72);
        g.rotate(z);
        g.fillStyle = '#c84a8a';
        g.beginPath();
        g.ellipse(0, 0, r * 0.62, r * 0.3, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#ffb0d8';
        g.beginPath();
        g.ellipse(-1, 0, r * 0.46, r * 0.18, 0, 0, TAU);
        g.fill();
        g.restore();
      }
      disc(g, x, y, 9 * b * Math.min(1, k * 5), '#ffe06a');
      glow3(x, y, 80 * b, p[1], 0.6 * f);
    });
  },
  lua(x, y, b, a, pal, p) {
    f3(780, (g, k) => {
      const f = 1 - ei(k),
        e = eo(Math.min(1, k * 2.6));
      selo71(g, 'lua', pal, x, y, 74 * b * (0.35 + 0.65 * e), f, -k * 2.2, 1);
      const im = LUZ4.corte(pal);
      for (let i = 0; i < 2; i++) {
        g.save();
        g.translate(x, y);
        g.rotate(k * 7 + i * Math.PI);
        lum(g, im, 0, 0, 176 * b * e, 176 * b * e, f);
        g.restore();
      }
      g.globalAlpha = f;
      for (let i = 0; i < 16; i++) {
        const h = hsh(i),
          X = x + (h - 0.5) * 130 * b,
          Y = y - 70 * b + 120 * b * k * (0.5 + hsh(i + 4));
        lum(g, LUZ4.glint(pal), X, Y, 15, 15, f);
      }
      glow3(x, y, 100 * b, p[1], f);
    });
  },
  ossos(x, y, b, a, pal, p) {
    f3(760, (g, k) => {
      const e = eo(Math.min(1, k * 4.2)),
        f = k > 0.65 ? (1 - k) / 0.35 : 1,
        ab = 1 - e;
      g.globalAlpha = f;
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const Y = y + 22 * b - i * 17 * b,
            W = (52 - i * 3) * b,
            P0 = [];
          for (let j = 0; j <= 8; j++) {
            const z = (j / 8) * 2.5 + 0.1 - ab * 1.1;
            P0.push([x + s * Math.sin(z) * W * (1 + ab * 0.6), Y - Math.cos(z) * 13 * b - 6 * b]);
          }
          linhaL(g, P0, [
            [11 * b, '#1c160e'],
            [7.4 * b, p[1]],
            [4 * b, p[2]],
          ]);
          disc(g, P0[8][0], P0[8][1], 4.6 * b, p[3]);
        }
      if (k > 0.22) {
        const u = (k - 0.22) / 0.78;
        esp71(g, 'ossos', pal, x, y - 12 * b - 40 * b * eo(u), 74 * b * mola(Math.min(1, u * 2.4)), f, {
          rot: Math.sin(u * 18) * 0.1 * (1 - u),
        });
      }
      glow3(x, y, 80 * b, p[1], 0.5 * f);
    });
    eFly(x, y, nq(9 * b), 'osso', pal, { v: 130 * b, life: 800, g: 260 });
  },
  praga(x, y, b, a, pal, p) {
    const L = Array.from({ length: nq(9) }, (_, i) => [rnd(0, TAU), rnd(0.2, 1), rnd(12, 25), rnd(0, 0.3)]);
    f3(860, (g, k) => {
      for (const [z, d, r, dl] of L) {
        const u = clamp01((k - dl) / 0.5),
          X = x + Math.cos(z) * d * 56 * b,
          Y = y + 12 + Math.sin(z) * d * 30 * b - u * 34 * b,
          R = r * b * mola(Math.min(1, u * 1.4));
        if (u <= 0) continue;
        if (u < 1) {
          g.globalAlpha = 0.82;
          disc(g, X, Y, R + 2, p[0]);
          disc(g, X, Y, R, p[1]);
          disc(g, X, Y + R * 0.14, R * 0.8, '#8fc02a');
          disc(g, X - R * 0.35, Y - R * 0.4, R * 0.24, '#fbffd8');
          g.strokeStyle = p[3];
          g.lineWidth = 1.6;
          g.beginPath();
          g.arc(X, Y, R * 0.86, 0.3, 1.5);
          g.stroke();
        } else {
          const q = (k - dl - 0.5) / (0.5 - dl);
          g.globalAlpha = 1 - q;
          for (let i = 0; i < 7; i++) {
            const w = (i / 7) * TAU + z,
              D = R * (1 + q * 1.8);
            disc(g, X + Math.cos(w) * D, Y + Math.sin(w) * D + q * q * 30, 4.6 * b * (1 - q), i % 2 ? p[2] : p[1]);
          }
        }
      }
      glow3(x, y, 90 * b, p[1], 0.6 * (1 - k));
    });
    f3(900, (g, k) => selo71(g, 'praga', pal, x, y + 18, 66 * b * eo(Math.min(1, k * 4)), abre(k), k * 0.7), {
      ground: 1,
    });
  },
  sangue(x, y, b, a, pal, p) {
    const L = Array.from({ length: nq(20) }, (_, i) => [(i / 20) * TAU, rnd(0.55, 1.1), rnd(170, 290), rnd(3.4, 7)]);
    f3(720, (g, k, t) => {
      const s = t / 1000;
      g.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1;
      for (const [z, v, h, r] of L) {
        const at = u => [
            x + Math.cos(z) * v * 150 * b * u,
            y + 14 + Math.sin(z) * v * 66 * b * u - h * b * u + 560 * b * u * u,
          ],
          A0 = at(s),
          B = at(Math.max(0, s - 0.05));
        linhaL(
          g,
          [B, A0],
          [
            [r * b + 3, p[0]],
            [r * b, p[1]],
            [r * b * 0.4, p[2]],
          ],
        );
      }
      if (k < 0.4) {
        const u = k / 0.4;
        g.globalAlpha = 1 - u;
        for (const m of [1, 0.6]) disc(g, x, y, 40 * b * m * eo(u), m < 1 ? p[2] : p[1]);
      }
      glow3(x, y, 80 * b, p[1], 0.7 * (1 - k));
    });
    f3(1300, (g, k) => selo71(g, 'sangue', pal, x, y + 18, 62 * b * eo(Math.min(1, k * 3)), abre(k, 0.1, 0.4), a), {
      ground: 1,
    });
  },
  punho(x, y, b, a, pal, p) {
    f3(170, (g, k) => {
      g.globalAlpha = 1 - k;
      disc(g, x, y, 62 * b, '#1a0c02');
      for (let i = 0; i < 26; i++) {
        const z = (i / 26) * TAU + hsh(i) * 0.1,
          L = (90 + 70 * hsh(i + 3)) * b,
          w = 0.03 + 0.03 * hsh(i + 5);
        poly(
          g,
          [
            [x + Math.cos(z - w) * 26 * b, y + Math.sin(z - w) * 26 * b],
            [x + Math.cos(z) * L, y + Math.sin(z) * L],
            [x + Math.cos(z + w) * 26 * b, y + Math.sin(z + w) * 26 * b],
          ],
          i % 2 ? '#fffbe8' : '#1a0c02',
        );
      }
    });
    f3(520, (g, k) => {
      const f = 1 - ei(k),
        e = mola(Math.min(1, k * 3));
      selo71(g, 'punho', pal, x, y, 60 * b * (0.5 + 0.6 * eo(k)), f, 0, 1);
      g.globalAlpha = f;
      big('punho', g, pal, x + Math.cos(a) * 16 * k, y + 10 * b, 1.05 * b * e, a - Math.PI / 2, 0, f);
      for (const r of [1, 1.45]) oval(g, x, y, 76 * b * r * eo(k), 76 * b * r * eo(k), p[3], 6 * b * f);
      glow3(x, y, 100 * b, p[1], f);
    });
  },
  vento(x, y, b, a, pal, p) {
    f3(620, (g, k) => {
      const f = 1 - ei(k),
        e = eo(Math.min(1, k * 2.4)),
        im = LUZ4.corte(pal);
      selo71(g, 'vento', pal, x, y, 78 * b * (0.3 + 0.8 * e), f, k * 8, 0.8);
      for (let i = 0; i < 5; i++) {
        g.save();
        g.translate(x, y + 16 - i * 17 * b);
        g.scale(1, 0.42);
        g.rotate(k * 11 + i * 1.7);
        const s = (74 + i * 22) * b * e * 1.7;
        lum(g, im, 0, 0, s, s, f);
        g.restore();
      }
      glow3(x, y, 90 * b, p[1], 0.7 * f);
    });
    eFly(x, y, nq(8 * b), 'vento', pal, { v: 140 * b, life: 620, g: -40 });
  },
  harmonia(x, y, b, a, pal, p) {
    f3(900, (g, k) => {
      const e = mola(Math.min(1, k * 2)),
        f = k > 0.6 ? (1 - k) / 0.4 : 1;
      for (const [n, L, w, c, o] of [
        [9, 62, 0.3, p[1], 0],
        [7, 48, 0.34, p[2], 0.2],
        [5, 32, 0.4, '#fff6fa', 0],
      ])
        for (let i = 0; i < n; i++) {
          const z = -Math.PI / 2 + (i - (n - 1) / 2) * (2.9 / n) * Math.min(1, k * 3),
            l = L * b * e;
          g.globalAlpha = f * 0.94;
          g.save();
          g.translate(x, y + 22 * b);
          g.rotate(z);
          g.fillStyle = p[0];
          g.beginPath();
          g.moveTo(0, 0);
          g.quadraticCurveTo(l * 0.5, -l * w - 2, l + 3, 0);
          g.quadraticCurveTo(l * 0.5, l * w + 2, 0, 0);
          g.fill();
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(0, 0);
          g.quadraticCurveTo(l * 0.5, -l * w, l, 0);
          g.quadraticCurveTo(l * 0.5, l * w, 0, 0);
          g.fill();
          g.restore();
        }
      glow3(x, y, 96 * b, p[2], 0.7 * f);
    });
    f3(900, (g, k) => selo71(g, 'harmonia', pal, x, y + 18, 78 * b * eo(Math.min(1, k * 2)), abre(k), k * 1.4), {
      ground: 1,
    });
    eFly(x, y, nq(9 * b), 'folha', pal, { v: 70 * b, life: 1100, g: 20 });
  },
  elemental(x, y, b, a, pal, p) {
    PAL4E.forEach((q, i) => {
      const z = (i * TAU) / 4 + a,
        X = x + Math.cos(z) * 40 * b,
        Y = y + Math.sin(z) * 28 * b,
        pp = PAL3[q];
      f3(
        430,
        (g, k) => {
          const f = 1 - ei(k),
            u = eo(k);
          selo71(
            g,
            'elemental',
            q,
            X + (x - X) * u * 0.6,
            Y + (y - Y) * u * 0.6,
            34 * b * mola(Math.min(1, k * 3)),
            f,
            (i % 2 ? 1 : -1) * k * 4,
            1,
          );
          glow3(X, Y, 60 * b, pp[1], 0.9 * f);
        },
        { delay: i * 65 },
      );
      if (q === 'fogo') setTimeout(() => eFlames(X, Y + 14, 15 * b, 5, 'fogo', { h: 36 * b, life: 560 }), 60);
      if (q === 'agua') eSpr('agua', X, Y + 16, 'agua', { s: 0.62 * b, ay: 0.97, delay: 80 });
      if (q === 'terra')
        setTimeout(() => eSpikes(X, Y + 14, 16 * b, 5, 'pedra', 'terra', { h: 34 * b, life: 620 }), 130);
      if (q === 'ar') setTimeout(() => eCut(X, Y, 34 * b, z, 5, 'ar', { w: 8 }), 190);
    });
    setTimeout(() => boom(x, y, pal, 'gema', 'luz', 1.2 * b), 280);
  },
  draconico(x, y, b, a, pal, p) {
    f3(600, (g, k) => {
      const v = k < 0.28 ? ei(k / 0.28) : 1,
        f = k > 0.5 ? (1 - k) * 2 : 1,
        ab = (1 - v) * 46 * b + 4 * b;
      g.globalAlpha = f * Math.min(1, k * 8);
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const u = (i - 3) / 3,
            X = x + u * 54 * b,
            Y0 = y + s * (ab + 30 * b * (1 - u * u * 0.55)),
            h = (i % 2 ? 27 : 40) * b * (1 - Math.abs(u) * 0.3);
          for (const [m, c] of [
            [1.25, '#1c0408'],
            [1, '#f4e8cc'],
            [0.42, '#ffffff'],
          ])
            poly(
              g,
              [
                [X - 9 * b * m, Y0],
                [X + 9 * b * m, Y0],
                [X + u * 3, Y0 - s * h * (m > 1 ? 1.07 : m < 1 ? 0.8 : 1)],
              ],
              c,
            );
        }
      for (const s of [-1, 1]) {
        const P0 = Array.from({ length: 11 }, (_, i) => {
          const u = (i - 5) / 5;
          return [x + u * 66 * b, y + s * (ab + 36 * b * (1 - u * u * 0.6))];
        });
        linhaL(g, P0, [
          [17 * b, '#1c0408'],
          [12 * b, p[1]],
          [4 * b, p[2]],
        ]);
      }
      glow3(x, y, 96 * b, p[1], 0.8 * f);
    });
    setTimeout(() => {
      eFlames(x, y + 16, 34 * b, 8 * b, pal, { h: 46 * b, life: 680 });
      eFlare(x, y, 60 * b, pal);
    }, 165);
  },
  espectral(x, y, b, a, pal, p) {
    f3(980, (g, k, t) => {
      const f = k > 0.6 ? (1 - k) / 0.4 : 1,
        e = eo(Math.min(1, k * 2.4));
      for (let i = 0; i < 6; i++) {
        const u = (i - 2.5) / 2.5,
          X = x + u * 50 * b,
          h = (62 + 18 * hsh(i)) * b * e,
          Y = y + 24 * b,
          tx = X - u * 24 * b * e + Math.sin(t / 110 + i) * 5,
          ty = Y - h;
        g.globalAlpha = f * 0.85;
        linhaL(
          g,
          [
            [X, Y],
            [X + u * 8, Y - h * 0.5],
            [tx, ty],
          ],
          [
            [11 * b, p[0]],
            [7 * b, p[1]],
            [2.4 * b, p[2]],
          ],
        );
        for (let j = -2; j <= 2; j++) {
          const z = -Math.PI / 2 + j * 0.42 - u * 0.8,
            l = (17 - Math.abs(j) * 2) * b;
          linhaL(
            g,
            [
              [tx, ty],
              [tx + Math.cos(z) * l, ty + Math.sin(z) * l],
              [tx + Math.cos(z + 0.8) * l * 1.3 - u * 5, ty + Math.sin(z + 0.3) * l * 1.25],
            ],
            [
              [4.6 * b, p[0]],
              [2.6 * b, p[2]],
            ],
          );
        }
      }
      g.globalAlpha = f;
      g.globalCompositeOperation = 'difference';
      oval(g, x, y, 60 * b * eo(k), 44 * b * eo(k), '#e8ffff', 9 * b * (1 - k));
      g.globalCompositeOperation = 'source-over';
      glow3(x, y, 90 * b, p[1], 0.7 * f);
    });
  },
};
const IMPC = { t: 0, n: 0 };
function imp71(sp, x, y, b, a, pal) {
  if (now - IMPC.t > 260) {
    IMPC.t = now;
    IMPC.n = 0;
  }
  if (++IMPC.n > (GFX.lvl === 'baixa' ? 2 : 4)) return;
  IMP[sp](x, y, b, a, pal, PAL3[pal]);
}

/* ================================ ESPÍRITO ================================
   o movimento de cada figura. k 0→1. Devolve [dx, dy, tamanho, transparência, giro, esticaY] */
const ESPM = {
  furia: k => [
    Math.sin(k * 60) * 5 * (k > 0.25 && k < 0.7),
    -10,
    1 + 0.3 * bump(k * 1.4),
    abre(k),
    0,
    1 + 0.1 * Math.sin(k * 40),
  ],
  armas: k => [0, -20 * eo(k), 0.7 + 0.5 * eo(k), abre(k), (1 - eo(Math.min(1, k * 2))) * 2.4, 1],
  gladiador: k => [0, -26 + 26 * eo(k), 1.15 - 0.15 * eo(k), abre(k), 0, 1],
  fogo: k => [0, 46 - 110 * eo(k), 0.6 + 0.6 * eo(k), abre(k), 0, 1 + 0.16 * Math.sin(k * 24)],
  gelo: k => [0, 50 * (1 - mola(Math.min(1, k * 1.8))), 1.05, abre(k, 0.1), 0, mola(Math.min(1, k * 1.8))],
  arcano: k => [0, -8, 0.5 + 0.6 * mola(Math.min(1, k * 1.6)), abre(k), k * 1.2, 1],
  bastiao: k => [0, 60 * (1 - eo(Math.min(1, k * 2.6))) + Math.sin(k * 70) * 2 * (k < 0.4), 1.1, abre(k), 0, 1],
  vinganca: k => [Math.sin(k * 90) * 4, 0, 1.25 - 0.3 * eo(k), abre(k, 0.1), 0, 1],
  juramento: k => [0, -120 * (1 - ei(Math.min(1, k * 1.9))) + 10, 1.05, abre(k, 0.1), 0, 1],
  luz: k => [0, 34 - 60 * eo(k), 0.9 + 0.25 * eo(k), abre(k, 0.2, 0.35), 0, 1],
  natureza: k => [0, 26 * (1 - eo(k)), 0.75 + 0.35 * eo(k), abre(k, 0.2, 0.35), Math.sin(k * 6) * 0.05, 1],
  lua: k => [70 * Math.cos(Math.PI * (1 - k)) * 0.7, -30 - 34 * bump(k), 0.95, abre(k, 0.2, 0.35), (k - 0.5) * 0.5, 1],
  ossos: k => [
    0,
    54 * (1 - eo(Math.min(1, k * 2))),
    1.1 + 0.1 * Math.sin(k * 20),
    abre(k),
    Math.sin(k * 26) * 0.07,
    1 + 0.12 * Math.abs(Math.sin(k * 14)),
  ],
  praga: k => [Math.sin(k * 9) * 12, -6 * k, 0.95 + 0.15 * k, abre(k, 0.3, 0.4), Math.sin(k * 7) * 0.08, 1],
  sangue: k => [0, -44 * bump(k), 0.7 + 0.6 * eo(k), abre(k), 0, 1 - 0.22 * Math.abs(Math.sin(k * 16))],
  punho: k => [0, -16 * (1 - eo(k)), 0.5 + 0.8 * eo(Math.min(1, k * 1.8)), abre(k, 0.1), 0, 1],
  vento: k => [0, -20 * k, 0.75 + 0.45 * eo(k), abre(k), -k * 5, 1],
  harmonia: k => [0, -14 * k, 0.8 + 0.3 * eo(k), abre(k, 0.25, 0.35), k * 2.2, 1],
  elemental: k => [0, -12, 0.6 + 0.5 * mola(Math.min(1, k * 1.5)), abre(k), k * Math.PI, 1],
  draconico: k => [0, -10 - 16 * eo(k), 0.75 + 0.5 * eo(Math.min(1, k * 1.6)), abre(k), 0, 1 + 0.1 * Math.sin(k * 30)],
  espectral: k => [Math.sin(k * 7) * 10, 30 - 56 * k, 1.05, abre(k, 0.3, 0.4), 0, 1 + 0.06 * Math.sin(k * 20)],
};
/* aparece atrás de alguém (ou parado num ponto) */
function aparece71(sp, pal, onde, tam, dur, o = {}) {
  f3(
    dur,
    (g, k, t) => {
      const [x, y] = typeof onde === 'function' ? onde(k) : onde,
        [dx, dy, s, a, r, sy] = ESPM[sp](k),
        z = tam / 150;
      halo71(g, x + dx * z, y + dy * z, tam * 0.8, PAL3[pal][1], (CLARO71.has(sp) ? 0.26 : 0.5) * a * (o.a ?? 1));
      for (let i = o.eco ?? 1; i > 0; i--) {
        const [ex, ey, es, ea, er, ey2] = ESPM[sp](Math.max(0, k - i * 0.035));
        esp71(g, sp, pal, x + ex * z, y + ey * z, tam * es, ea * 0.22 * (o.a ?? 1), { rot: er, sy: ey2, luz: 0 });
      }
      esp71(g, sp, pal, x + dx * z, y + dy * z, tam * s, a * (o.a ?? 1), { rot: r, sy });
    },
    { delay: o.delay, ground: o.ground },
  );
}

/* ================================ FINAL (habilidade 10) ================================ */
const FIM71 = { atraso: 520 };
function final71(sp, pal, s, x, y, R, eu) {
  const p = PAL3[pal],
    T0 = FIM71.atraso;
  if (eu) mundo71(sp, pal, T0 + 1150, 1);
  carga71(s, sp, pal, T0 - 60, 1.7);
  f3(
    T0 + 900,
    (g, k, t) => {
      const u = Math.min(1, t / T0),
        a = Math.min(1, u * 3) * (t > T0 + 500 ? 1 - (t - T0 - 500) / 400 : 1),
        g1 = CARGA[sp][4];
      selo71(g, sp, pal, x, y, R * 1.25 * (0.3 + 0.7 * mola(u)), a, (g1 * t) / 1500);
      selo71(g, sp, pal, x, y, R * 0.7 * mola(u), a * 0.8, (-g1 * t) / 1100);
      if (t > T0) halo71(g, x, y, R * 1.8, p[2], a * 0.8);
    },
    { ground: 1 },
  );
  aparece71(sp, pal, [x, y - 74], 236, T0 + 520, { eco: GFX.lvl === 'baixa' ? 0 : 2 });
  /* a força do lugar é sugada para o alvo antes do golpe */
  f3(T0, (g, k) => {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const z = (i / 26) * TAU + hsh(i),
        u = clamp01(k * 1.4 - hsh(i + 5) * 0.4),
        d = R * (2.6 - 2.4 * ei(u));
      g.globalAlpha = u > 0 ? 0.9 * (1 - u * 0.4) : 0;
      g.strokeStyle = i % 3 ? p[2] : p[3];
      g.lineWidth = 1.5 + 2 * hsh(i + 2);
      const X = x + Math.cos(z) * d,
        Y = y - 16 + Math.sin(z) * d * 0.6;
      g.beginPath();
      g.moveTo(X, Y);
      g.lineTo(X + Math.cos(z) * 24 * (1.2 - u), Y + Math.sin(z) * 15 * (1.2 - u));
      g.stroke();
    }
  });
  setTimeout(() => {
    if (eu) {
      shake(15);
      flash(p[2], 0.22);
    }
    imp71(sp, x, y - 14, 2.05, 0, pal);
    for (let i = 0; i < 3; i++) eShock(x, y, R * (0.8 + i * 0.34), pal, { delay: i * 95, w: 11, life: 620 });
    eSquares(x, y - 14, 34, pal, { v: 260, life: 900 });
  }, T0);
}

/* v73: sombra macia só embaixo da magia, para ela aparecer bem em qualquer piso (neve, areia, grama). Não cobre a tela */
const SOMB71 = {};
function sombT71(cor) {
  if (SOMB71[cor]) return SOMB71[cor];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    q = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  q.addColorStop(0, cor + 'd0');
  q.addColorStop(0.55, cor + '90');
  q.addColorStop(1, cor + '00');
  g.fillStyle = q;
  g.fillRect(0, 0, 128, 128);
  return (SOMB71[cor] = c);
}
const LUZN71 = []; // à noite a magia ilumina o lugar onde está
{
  const a0 = animLights;
  $set_animLights(function (hole) {
    a0(hole);
    for (let i = LUZN71.length - 1; i >= 0; i--) {
      const q = LUZN71[i],
        u = (now - q.t) / q.d;
      if (u >= 1 || u < 0) {
        LUZN71.splice(i, 1);
        continue;
      }
      const [x, y] = q.e ? ecen(q.e) : [q.x, q.y];
      hole(x, y, q.r, 0.92 * Math.min(1, u * 9, (1 - u) * 5));
    }
  });
}
let JASB71 = [];
function contraste71(s, eu, chao, k, sk, sp) {
  JASB71 = JASB71.filter(o => now - o[0] < 700);
  if (k !== 'line' && k !== 'zone') {
    const px = eu ? eu.x * T : chao[0],
      py = eu ? eu.y * T : chao[1];
    if (JASB71.some(o => Math.hypot(o[1] - px, o[2] - py) < 60)) return;
    JASB71.push([now, px, py]);
  }
  const im = sombT71(MUNDO[sp][0]),
    R = eu ? 78 : Math.max(74, (sk.rad || 1.5) * T * 1.5),
    life = k === 'zone' ? sk.dur : eu ? 1300 : 1000;
  if (LUZN71.length < 24) LUZN71.push({ t: now, d: life, r: R * 1.5, e: eu, x: chao[0], y: chao[1] - 16 });
  if (k === 'line') {
    if (s) LUZN71.push({ t: now, d: 900, r: 130, e: s });
    return;
  }
  f3(
    life,
    (g, q) => {
      const [x, y] = eu ? efeet(eu) : chao;
      g.globalAlpha = 0.72 * Math.min(1, q * 8, (1 - q) * (k === 'zone' ? 7 : 3));
      g.imageSmoothingEnabled = true;
      g.drawImage(im, x - R * 1.25, y - 12 - R * 0.85, R * 2.5, R * 1.7);
    },
    { ground: 1 },
  );
}
/* ================================ LIGAÇÃO ================================ */
const APOIO71 = new Set(['buff', 'shield', 'heal', 'hot', 'summon']);
function base71() {
  return CH && P ? CH.lvl : 0;
}
for (const id in SKFX) {
  const sp = PRE71[id.slice(0, 2)];
  if (!sp || !/^[a-z]{2}\d+$/.test(id)) continue;
  const o0 = SKFX[id],
    n = +id.slice(2);
  SKFX[id] = function (s, t, c, hit, sk) {
    if (!s || !sk || (c && c.tick)) return o0.call(this, s, t, c, hit, sk);
    c = c || c === 0 ? c : c;
    const pal = PAL3[sk.tag] ? sk.tag : sp,
      eu = s === P || t === P,
      cd = sk.cd || 1000,
      forte = cd >= 7000,
      k = sk.k;
    const cont = (h, cc = c) => o0.call(this, s, t, cc, h, sk);
    try {
      /* pulsos das áreas que ficam no chão: só a receita antiga */
      if (k === 'zone' && !(c && c.start)) return cont(hit);
      const chao = c && c.x != null ? [c.x, c.y] : t ? efeet(t) : efeet(s);
      /* FINAL */
      if (n === 10 && k !== 'zone') {
        const R = Math.max(60, (sk.rad || 2.4) * T * 0.8),
          T0 = FIM71.atraso;
        final71(sp, pal, s, chao[0], chao[1], R, eu);
        setTimeout(() => cont(hit), T0 - 40);
        return;
      }
      if (n === 10 && k === 'zone') {
        const R = sk.rad * T;
        final71(sp, pal, s, c.x, c.y, R, eu);
        return cont(hit);
      }
      if (n > 1) {
        const bf = k === 'buff' || k === 'shield' || k === 'heal' || k === 'hot' || k === 'summon';
        contraste71(bf ? null : s, bf ? s : null, chao, k, sk, sp);
      }
      return cont(hit); // v72: figura e tela escura só na suprema
    } catch (e) {
      console.warn('v71', id, e);
      return cont(hit);
    }
  };
}
/* as folhas ficam prontas antes da primeira magia */
{
  let u = '';
  setInterval(() => {
    if (!CH || SCREEN !== 'game' || !P) return;
    const sp = Object.values(PRE71).includes(CH.spec) ? CH.spec : '';
    if (!sp || (u === sp && F71.im.selos71)) return;
    folha71();
    if (F71.im.espiritos71 && F71.im.selos71) {
      u = sp;
      setTimeout(() => {
        fig71(0, sp, sp);
        fig71(1, sp, sp);
      }, 300);
    }
  }, 1200);
}

export { LUZN71, halo71 };
