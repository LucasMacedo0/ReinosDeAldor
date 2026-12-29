import './arqueira/base.js'; // ordem de carga
import { cola, colaInteira, colaMacia } from '../desenho/carimbos.js';
import { T } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { now, P } from '../../core/estado.js';
import { ecen, efeet, rnd, hexA } from '../efeitos/particulas.js';
import {
  eShock,
  eFlare,
  GLY,
  f3,
  eo,
  TAU,
  clamp01,
  hsh,
  stamp,
  bump,
  eSquares,
  ei,
  PAL3,
  nq,
  $set_shot,
  shot,
  $set_big,
  big,
  $set_eSquares,
  o3pal,
  $set_bolt3,
  bolt3,
  $set_tongue,
  $set_sigil,
  $set_puff,
  $set_flare,
  $set_shock,
  $set_crescent,
  glow3,
  $set_eCut,
  glyph,
  $set_stamp,
  GLYC,
  $set_glyph,
} from '../efeitos/pecas.js';
import { FXA } from '../../dados/efeitos/atlas-base.js';
import { put4, $set_eSpr, eSpr, $set_put4 } from '../efeitos/pecas-folhas.js';
import { SKFX } from './receitas.js';
import { GFX } from '../desenho/quadro.js';
/* =====================================================================
   HABILIDADES v35 — acabamento novo para todas as classes.
   1) Texturas de luz feitas na hora e guardadas (brilho, raios, anel,
      círculo mágico, fumaça, corte, feixe), tingidas pela paleta.
   2) As peças de fx3/fx4 (chama, explosão, corte, coluna, aura, cúpula,
      choque, faíscas, símbolos) passam a usar essas texturas: as 240
      habilidades melhoram juntas, sem contorno duro.
   3) Cada especialização ganha uma assinatura: um gesto ao conjurar e uma
      marca no impacto (ASSINA), por cima da receita própria de cada uma.
   ===================================================================== */
const TX4 = new Map();
function tx4(nome, pal, w, h, fn) {
  const k = nome + '|' + pal;
  let c = TX4.get(k);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: false });
  fn(g, PAL3[pal] || PAL3.arcano, w, h);
  TX4.set(k, c);
  if (TX4.size > 220) TX4.delete(TX4.keys().next().value);
  return c;
}
const rg4 = (g, x, y, r, L) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [s, c] of L) q.addColorStop(s, c);
  return q;
};
const LUZ4 = {
  quente: pal =>
    tx4('quente', pal, 64, 64, (g, p) => {
      g.fillStyle = rg4(g, 32, 32, 32, [
        [0, hexA(p[3], 1)],
        [0.22, hexA(p[3], 0.85)],
        [0.45, hexA(p[2], 0.55)],
        [0.72, hexA(p[1], 0.22)],
        [1, hexA(p[1], 0)],
      ]);
      g.fillRect(0, 0, 64, 64);
    }),
  meio: pal =>
    tx4('meio', pal, 64, 64, (g, p) => {
      g.fillStyle = rg4(g, 32, 32, 32, [
        [0, hexA(p[2], 0.85)],
        [0.35, hexA(p[2], 0.55)],
        [0.7, hexA(p[1], 0.28)],
        [1, hexA(p[1], 0)],
      ]);
      g.fillRect(0, 0, 64, 64);
    }),
  frio: pal =>
    tx4('frio', pal, 64, 64, (g, p) => {
      g.fillStyle = rg4(g, 32, 32, 32, [
        [0, hexA(p[1], 0.7)],
        [0.45, hexA(p[1], 0.34)],
        [1, hexA(p[0], 0)],
      ]);
      g.fillRect(0, 0, 64, 64);
    }),
  /* clarão com raios finos */
  raios: pal =>
    tx4('raios', pal, 256, 256, (g, p) => {
      g.translate(128, 128);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * TAU + hsh(i) * 0.12,
          L = 46 + hsh(i + 9) * 80,
          w = 0.012 + hsh(i + 30) * 0.035,
          q = g.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L);
        q.addColorStop(0, hexA(p[3], 0.55));
        q.addColorStop(0.4, hexA(p[2], 0.34));
        q.addColorStop(1, hexA(p[1], 0));
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L);
        g.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L);
        g.fill();
      }
      g.fillStyle = rg4(g, 0, 0, 60, [
        [0, hexA(p[3], 0.9)],
        [0.4, hexA(p[2], 0.4)],
        [1, hexA(p[1], 0)],
      ]);
      g.fillRect(-128, -128, 256, 256);
    }),
  /* anel de choque com riscos para dentro */
  anel: pal =>
    tx4('anel', pal, 256, 256, (g, p) => {
      g.translate(128, 128);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 150; i++) {
        const a = (i / 150) * TAU,
          r0 = 70 + hsh(i) * 40,
          q = g.createLinearGradient(Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * 116, Math.sin(a) * 116);
        q.addColorStop(0, hexA(p[1], 0));
        q.addColorStop(1, hexA(p[2], 0.26 + hsh(i + 5) * 0.3));
        g.strokeStyle = q;
        g.lineWidth = 2 + hsh(i + 8) * 4;
        g.beginPath();
        g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        g.lineTo(Math.cos(a) * 116, Math.sin(a) * 116);
        g.stroke();
      }
      for (const [w, c, al] of [
        [16, p[1], 0.18],
        [8, p[2], 0.4],
        [3, p[3], 0.95],
      ]) {
        g.strokeStyle = hexA(c, al);
        g.lineWidth = w;
        g.beginPath();
        g.arc(0, 0, 116, 0, TAU);
        g.stroke();
      }
    }),
  /* círculo mágico: aros, runas, estrela e o símbolo da especialização */
  selo: (pal, gl, n) =>
    tx4('selo' + gl + n, pal, 384, 384, (g, p) => {
      g.translate(192, 192);
      g.lineJoin = 'round';
      g.fillStyle = rg4(g, 0, 0, 180, [
        [0, hexA(p[1], 0.3)],
        [0.6, hexA(p[1], 0.12)],
        [0.93, hexA(p[2], 0.24)],
        [1, hexA(p[1], 0)],
      ]);
      g.beginPath();
      g.arc(0, 0, 180, 0, TAU);
      g.fill();
      g.shadowColor = p[1];
      g.shadowBlur = 12;
      const aro = (r, w, c) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.arc(0, 0, r, 0, TAU);
        g.stroke();
      };
      aro(172, 4, p[2]);
      aro(164, 1.4, p[3]);
      aro(132, 2.4, p[2]);
      aro(126, 1, p[2]);
      aro(56, 2, p[2]);
      aro(50, 1, p[3]);
      g.strokeStyle = p[2];
      g.lineWidth = 2;
      const est = (m, s, r) => {
        g.beginPath();
        for (let i = 0; i <= m; i++) {
          const a = (i * s * TAU) / m - Math.PI / 2;
          g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
        }
        g.stroke();
      };
      if (n % 2) est(n, 2, 126);
      else
        for (let q = 0; q < 2; q++) {
          g.save();
          g.rotate((q * TAU) / n);
          est(n / 2, 1, 126);
          g.restore();
        }
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU;
        g.save();
        g.rotate(a);
        g.translate(0, -148);
        g.strokeStyle = p[3];
        g.lineWidth = 2;
        g.beginPath();
        for (let j = 0; j < 3; j++) {
          const h = hsh(i * 7 + j),
            k = hsh(i * 3 + j * 5);
          g.moveTo(-6 + h * 12, -8 + j * 5);
          g.lineTo(-6 + k * 12, -3 + j * 5);
        }
        g.moveTo(0, -9);
        g.lineTo(0, 9);
        g.stroke();
        g.restore();
      }
      g.shadowBlur = 0;
      const S = glyph(gl, pal);
      g.drawImage(S, -36, -36, 72, 72);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU - Math.PI / 2,
          x = Math.cos(a) * 94,
          y = Math.sin(a) * 94;
        g.fillStyle = hexA(p[0], 0.5);
        g.beginPath();
        g.arc(x, y, 20, 0, TAU);
        g.fill();
        g.strokeStyle = p[2];
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(x, y, 20, 0, TAU);
        g.stroke();
        g.drawImage(S, x - 13, y - 13, 26, 26);
      }
    }),
  /* tufo de fumaça com volume */
  nuvem: (pal, v) =>
    tx4('nuvem' + v, pal, 96, 96, (g, p) => {
      for (let i = 0; i < 20; i++) {
        const a = hsh(i + v * 31) * TAU,
          d = Math.sqrt(hsh(i * 3 + v)) * 26,
          r = 12 + hsh(i * 7 + v) * 13,
          x = 48 + Math.cos(a) * d,
          y = 50 + Math.sin(a) * d;
        g.fillStyle = rg4(g, x, y, r, [
          [0, hexA(i < 8 ? p[0] : p[1], 0.5)],
          [1, hexA(i < 8 ? p[0] : p[1], 0)],
        ]);
        g.fillRect(0, 0, 96, 96);
        if (i > 8) {
          g.fillStyle = rg4(g, x - r * 0.3, y - r * 0.45, r * 0.62, [
            [0, hexA(p[2], 0.42)],
            [1, hexA(p[2], 0)],
          ]);
          g.fillRect(0, 0, 96, 96);
        }
      }
    }),
  /* arco de corte: a ponta está em 0°, a cauda some para trás */
  corte: pal =>
    tx4('corte', pal, 256, 256, (g, p) => {
      g.translate(128, 128);
      const N = 110,
        S = 3.1;
      for (const [R0, w, c, al, e] of [
        [100, 40, p[1], 0.55, 1.3],
        [104, 26, p[2], 0.8, 1.7],
        [110, 11, p[3], 1, 2.3],
      ])
        for (let i = 0; i < N; i++) {
          const u = i / N,
            a0 = -S * (1 - u),
            a1 = -S * (1 - (i + 1.35) / N),
            k = Math.pow(u, e) * (u > 0.94 ? (1 - u) / 0.06 : 1),
            h = w * Math.sin(Math.pow(u, 0.8) * Math.PI * 0.94);
          if (h < 0.4) continue;
          g.fillStyle = hexA(c, al * k);
          g.beginPath();
          g.arc(0, 0, R0 + w * 0.32, a0, a1);
          g.arc(0, 0, R0 + w * 0.32 - h, a1, a0, true);
          g.fill();
        }
    }),
  /* feixe na vertical, com fios de luz que se repetem */
  feixe: pal =>
    tx4('feixe', pal, 64, 128, (g, p) => {
      const q = g.createLinearGradient(0, 0, 64, 0);
      for (const [s, c, a] of [
        [0, p[1], 0],
        [0.2, p[1], 0.28],
        [0.38, p[2], 0.7],
        [0.5, p[3], 1],
        [0.62, p[2], 0.7],
        [0.8, p[1], 0.28],
        [1, p[1], 0],
      ])
        q.addColorStop(s, hexA(c, a));
      g.fillStyle = q;
      g.fillRect(0, 0, 64, 128);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) {
        const x = 10 + hsh(i) * 44,
          y = hsh(i + 4) * 128,
          L = 26 + hsh(i + 8) * 50;
        for (const o of [0, -128]) {
          const r = g.createLinearGradient(0, y + o, 0, y + o + L);
          r.addColorStop(0, hexA(p[3], 0));
          r.addColorStop(0.5, hexA(p[3], 0.5));
          r.addColorStop(1, hexA(p[3], 0));
          g.fillStyle = r;
          g.fillRect(x, y + o, 1.6, L);
        }
      }
    }),
  /* estrela de brilho */
  glint: pal =>
    tx4('glint', pal, 64, 64, (g, p) => {
      g.translate(32, 32);
      g.globalCompositeOperation = 'lighter';
      for (const [a, L, w] of [
        [0, 31, 3],
        [1.571, 31, 3],
        [0.785, 14, 2.4],
        [2.356, 14, 2.4],
      ]) {
        g.save();
        g.rotate(a);
        const q = g.createLinearGradient(-L, 0, L, 0);
        q.addColorStop(0, hexA(p[2], 0));
        q.addColorStop(0.5, hexA(p[3], 1));
        q.addColorStop(1, hexA(p[2], 0));
        g.fillStyle = q;
        g.beginPath();
        g.moveTo(-L, 0);
        g.lineTo(0, -w);
        g.lineTo(L, 0);
        g.lineTo(0, w);
        g.fill();
        g.restore();
      }
      g.fillStyle = rg4(g, 0, 0, 12, [
        [0, hexA(p[3], 0.9)],
        [1, hexA(p[2], 0)],
      ]);
      g.fillRect(-32, -32, 64, 64);
    }),
  /* bolha de proteção: miolo quase limpo, borda acesa e favos */
  cupula: pal =>
    tx4('cupula', pal, 192, 208, (g, p) => {
      g.translate(96, 104);
      g.save();
      g.scale(1, 1.09);
      g.beginPath();
      g.arc(0, 0, 92, 0, TAU);
      g.clip();
      g.strokeStyle = hexA(p[2], 0.3);
      g.lineWidth = 1.6;
      const H = 17;
      for (let j = -7; j <= 7; j++)
        for (let i = -7; i <= 7; i++) {
          const x = (i + (j & 1) / 2) * H * 1.732,
            y = j * H * 1.5,
            d = Math.hypot(x, y) / 92;
          if (d > 1.1) continue;
          g.globalAlpha = Math.min(1, 0.15 + d * d * 1.1);
          g.beginPath();
          for (let k = 0; k <= 6; k++) {
            const a = (k * TAU) / 6 + TAU / 12;
            g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * H, y + Math.sin(a) * H);
          }
          g.stroke();
        }
      g.globalAlpha = 1;
      g.fillStyle = rg4(g, 0, 0, 92, [
        [0, hexA(p[1], 0.05)],
        [0.6, hexA(p[1], 0.1)],
        [0.86, hexA(p[2], 0.38)],
        [0.96, hexA(p[3], 0.85)],
        [1, hexA(p[2], 0.5)],
      ]);
      g.fillRect(-96, -96, 192, 192);
      g.fillStyle = rg4(g, -34, -44, 40, [
        [0, hexA(p[3], 0.6)],
        [1, hexA(p[3], 0)],
      ]);
      g.fillRect(-96, -96, 192, 192);
      g.restore();
    }),
};
/* carimba uma textura; m = 'lighter' (luz) ou normal */
function lum(g, im, x, y, w, h, a = 1, rot = 0, m = 'lighter') {
  if (a <= 0.004 || w <= 0.3) return;
  const a0 = g.globalAlpha,
    c0 = g.globalCompositeOperation;
  g.globalAlpha = a0 * Math.min(1, a);
  g.globalCompositeOperation = m;
  if (rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    colaInteira(g, im, -w / 2, -h / 2, w, h);
    g.restore();
  } else colaMacia(g, im, x, y, w, h);
  g.globalAlpha = a0;
  g.globalCompositeOperation = c0;
}
/* ---------- símbolos: o desenho 9×9 vira um ícone liso com brilho ---------- */
$set_glyph(function (n, pal) {
  const k = n + '|' + pal;
  let c = GLYC.get(k);
  if (c) return c;
  const R = (GLY[n] || GLY.estrela).split(' ').filter(Boolean),
    p = PAL3[pal] || PAL3.arcano,
    a = document.createElement('canvas');
  a.width = a.height = 11;
  const q = a.getContext('2d');
  R.slice(0, 9).forEach((r, y) =>
    [...r].forEach((v, x) => {
      if (v > '0') {
        q.fillStyle = p[Math.max(1, +v - 1)];
        q.fillRect(x + 1, y + 1, 1, 1);
      }
    }),
  );
  c = document.createElement('canvas');
  c.width = c.height = 54;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(a, 0, 0, 54, 54);
  const d = g.getImageData(0, 0, 54, 54),
    z = d.data;
  for (let i = 3; i < z.length; i += 4) {
    const v = z[i] / 255;
    z[i] = 255 * (v < 0.34 ? 0 : v > 0.62 ? 1 : (v - 0.34) / 0.28);
  }
  g.putImageData(d, 0, 0);
  const o = document.createElement('canvas');
  o.width = o.height = 54;
  const h = o.getContext('2d');
  h.shadowColor = hexA(p[1], 0.9);
  h.shadowBlur = 5;
  h.drawImage(c, 0, 0);
  h.shadowBlur = 0;
  h.drawImage(c, 0, 0);
  GLYC.set(k, o);
  return o;
});
GLYC.clear();
$set_stamp(function (g, n, pal, x, y, sc = 1, rot = 0, a = 1) {
  if (a <= 0) return;
  const im = glyph(n, pal),
    s = 11 * sc * 1.12,
    o = g.globalAlpha,
    sm = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = true;
  g.globalAlpha = o * a;
  if (rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.drawImage(im, -s / 2, -s / 2, s, s);
    g.restore();
  } else g.drawImage(im, x - s / 2, y - s / 2, s, s);
  g.globalAlpha = o;
  g.imageSmoothingEnabled = sm;
});
/* ---------- peças de desenho ---------- */
/* folha de quadros feita uma vez por paleta: depois cada efeito é um único desenho por quadro (é o que mantém o FPS) */
const FOLHA4 = new Map();
function folha4(nome, pal, w, h, q, esc, fn) {
  const k = nome + '|' + pal;
  let c = FOLHA4.get(k);
  if (c) {
    c._u = now;
    return c;
  }
  c = document.createElement('canvas');
  c.width = Math.round(w * esc) * q;
  c.height = Math.round(h * esc);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  for (let i = 0; i < q; i++) {
    g.save();
    g.setTransform(esc, 0, 0, esc, i * Math.round(w * esc), 0);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    g.translate(w / 2, 0);
    fn(g, i / q);
    g.restore();
  }
  c._u = now;
  c._w = Math.round(w * esc);
  FOLHA4.set(k, c);
  if (FOLHA4.size > 60) {
    const v = [...FOLHA4.entries()].sort((a, b) => a[1]._u - b[1]._u)[0];
    FOLHA4.delete(v[0]);
  }
  return c;
}
function quadro4(g, c, q, ph, x, y, w, h, m = 'lighter', fl = 0) {
  const i = Math.min(q - 1, Math.max(0, Math.floor(ph * q))),
    c0 = g.globalCompositeOperation;
  g.globalCompositeOperation = m;
  if (fl) {
    g.save();
    g.translate(x, y);
    g.scale(-1, 1);
    cola(g, c, i * c._w, 0, c._w, c.height, -w / 2, 0, w, h);
    g.restore();
  } else cola(g, c, i * c._w, 0, c._w, c.height, x - w / 2, y, w, h);
  g.globalCompositeOperation = c0;
}
/* chama viva: bolhas de luz que sobem, afinam e esfriam (altura 70, largura 30, pé em y = 100) */
function chamaBase(g, pal, ph, sd) {
  const fogo = /fogo|furia|draconico|punho|terra/.test(pal) ? 0.9 : 0.5,
    n = 8,
    h = 72,
    w = 30,
    y = 100,
    Q = LUZ4.quente(pal),
    M = LUZ4.meio(pal),
    F = LUZ4.frio(pal);
  lum(g, F, 0, y - h * 0.42, w * 2.1, h * 1.35, 0.8, 0, 'source-over');
  for (let i = 0; i < n; i++) {
    const u = (ph + i / n + sd) % 1,
      r = w * (0.95 - u * 0.78) * (u < 0.14 ? 0.6 + u * 2.8 : 1),
      X = Math.sin(u * 5.2 + sd * 40 + ph * TAU) * w * 0.24 * u + (hsh(i + sd * 9) - 0.5) * w * 0.5 * (1 - u),
      Y = y - u * h,
      a = u < 0.1 ? u * 10 : Math.pow(1 - u, 0.8);
    lum(g, u < 0.7 ? M : F, X, Y, r * 1.3, r * 2, a * 0.85);
    if (u < 0.42) lum(g, Q, X, Y + r * 0.2, r * 0.8, r * 1.15, (u < 0.1 ? u * 10 : 1 - u * 2.2) * fogo);
  }
}
function chama4(g, pal, x, y, h, w, t, sd, a = 1) {
  const v = sd < 0.5 ? 0 : 1,
    c = folha4('chama' + v, pal, 80, 122, 14, 1.5, (q, ph) => chamaBase(q, pal, ph, v ? 0.63 : 0.17)),
    a0 = g.globalAlpha,
    sx = w / 30,
    sy = h / 72;
  g.globalAlpha = a0 * a;
  quadro4(g, c, 14, (t / 640 + sd * 5) % 1, x, y - 100 * sy, 80 * sx, 122 * sy, 'lighter', ((sd * 10) | 0) % 2);
  g.globalAlpha = a0;
}
function clarao4(g, pal, x, y, R, k, rot = 0) {
  const e = eo(k),
    b = 1 - k;
  lum(g, LUZ4.raios(pal), x, y, R * (1.5 + e * 1.5), R * (1.5 + e * 1.5), b * 1.1, rot + k * 0.5);
  lum(g, LUZ4.quente(pal), x, y, R * (1.5 - k * 0.7), R * (1.5 - k * 0.7), b * b * 1.2);
  lum(g, LUZ4.glint(pal), x, y, R * 3 * (1 - k * 0.6), R * 2.2 * (1 - k * 0.6), b * 0.8, rot * 0.3);
}
function bola4(g, pal, x, y, R, k, sd) {
  const v = sd % 1 < 0.5 ? 0 : 1,
    c = folha4('bola' + v, pal, 190, 190, 16, 1, (q, ph) => {
      q.translate(0, 105);
      bolaBase(q, pal, 0, 0, 44, ph + 0.03, v ? 2.3 : 0.8);
    }),
    z = R / 44;
  quadro4(g, c, 16, k, x, y - 105 * z, 190 * z, 190 * z, 'lighter', v);
}
function bolaBase(g, pal, x, y, R, k, sd) {
  const e = eo(k),
    Q = LUZ4.quente(pal),
    M = LUZ4.meio(pal),
    F = LUZ4.frio(pal);
  if (k < 0.4) lum(g, LUZ4.raios(pal), x, y, R * (2 + k * 4), R * (2 + k * 4), (1 - k * 2.5) * 0.9, sd);
  lum(g, F, x, y - k * 8, R * 2.9 * (0.6 + e * 0.6), R * 2.4 * (0.6 + e * 0.6), (1 - k) * 0.95, 0, 'source-over');
  for (let i = 0; i < (GFX.lvl === 'alta' ? 9 : 7); i++) {
    const a = i * 2.4 + sd,
      d = R * (0.18 + 0.62 * hsh(i + sd)) * e,
      r = R * (1.15 - k * 0.55) * (0.6 + 0.5 * hsh(i * 3 + sd)),
      u = clamp01(k * 1.25 + hsh(i + 2) * 0.25);
    lum(
      g,
      u < 0.36 ? Q : u < 0.7 ? M : F,
      x + Math.cos(a) * d,
      y + Math.sin(a) * d * 0.8 - k * 20 * hsh(i + 7),
      r,
      r,
      Math.pow(1 - k, 0.8) * 0.8,
    );
  }
}
function fumo4(g, pal, x, y, R, k, a, sd) {
  const c = folha4('fumo', pal, 190, 170, 14, 0.8, (q, ph) => {
      q.translate(0, 112);
      fumoBase(q, pal, 0, 0, 42, ph + 0.04, 1, 1.7);
    }),
    z = R / 42;
  quadro4(g, c, 14, k, x, y - 112 * z, 190 * z, 170 * z, 'source-over', sd % 2 > 1);
}
function fumoBase(g, pal, x, y, R, k, a, sd) {
  const e = eo(k);
  for (let i = 0; i < 5; i++) {
    const q = i * 1.26 + sd,
      d = R * 0.42 * e * (i ? 1 : 0),
      r = R * (0.75 + e * 0.75) * (0.7 + 0.4 * hsh(i + sd));
    lum(
      g,
      LUZ4.nuvem(pal, i % 4),
      x + Math.cos(q) * d,
      y - R * 0.35 + Math.sin(q) * d * 0.55 - k * 16,
      r,
      r,
      a * Math.min(1, k * 7) * Math.pow(1 - k, 0.9) * (pal === 'fumo' || pal.startsWith('f#') ? 0.32 : 0.7),
      sd + i + k * (i % 2 ? 0.7 : -0.7),
      'source-over',
    );
  }
}
function corte4(g, pal, x, y, R, k, ang, vira, flat = 1) {
  const im = LUZ4.corte(pal),
    h = -Math.PI + 3.2 * eo(clamp01(k * 1.5)),
    a = Math.min(1, k * 7) * (k > 0.4 ? Math.pow((1 - k) / 0.6, 1.2) : 1),
    s = R * 2.42 * (0.94 + k * 0.12);
  g.save();
  g.translate(x, y);
  if (flat < 1) g.scale(1, flat);
  g.rotate(ang);
  if (vira) g.scale(1, -1);
  g.rotate(h);
  lum(g, im, 0, 0, s, s, a * 1.2);
  lum(g, LUZ4.glint(pal), R * 0.98, 0, R * 0.8, R * 0.8, a * (k < 0.5 ? 1 : 0));
  g.restore();
}
function coluna4(g, pal, x, y, w, h, k, t) {
  const im = LUZ4.feixe(pal),
    a = Math.min(1, k * 8) * (k > 0.55 ? (1 - k) / 0.45 : 1),
    L = w * (k < 0.18 ? 0.35 + k * 3.6 : 1 - (k - 0.18) * 0.45),
    N = 8,
    H = h / N,
    a0 = g.globalAlpha,
    c0 = g.globalCompositeOperation;
  g.globalCompositeOperation = 'lighter';
  for (const [m, al, v] of [
    [2.5, 0.42, 0.13],
    [1.25, 0.95, 0.3],
  ])
    for (let i = 0; i < N; i++) {
      const src = (((i * H + t * v) % (128 - H - 1)) + 128) % (128 - H - 1);
      g.globalAlpha = a0 * a * al * Math.min(1, (i + 0.6) / 3.4);
      g.drawImage(im, 0, src, 64, Math.min(H, 127), x - (L * m) / 2, y - h + i * H, L * m, H + 0.5);
    }
  g.globalAlpha = a0;
  g.globalCompositeOperation = c0;
  lum(g, LUZ4.quente(pal), x, y - 2, L * 3.6, L * 1.7, a);
  lum(g, LUZ4.anel(pal), x, y, w * 3.4 * eo(k), w * 1.7 * eo(k), a * 0.8);
  for (let i = 0; i < 6; i++) {
    const u = (t / 700 + hsh(i)) % 1;
    lum(g, LUZ4.glint(pal), x + (hsh(i + 3) - 0.5) * w * 1.7, y - u * h * 0.8, 9, 9, a * (1 - u));
  }
}
/* aura: três fitas em espiral, luz nos pés e pontos subindo */
function aura4(g, pal, x, y, H, t, a = 1) {
  const c = folha4('aura', pal, 120, 140, 18, 1.4, (q, ph) => auraBase(q, pal, 0, 112, 92, ph * 1068, 1)),
    z = H / 92,
    a0 = g.globalAlpha;
  g.globalAlpha = a0 * a;
  quadro4(g, c, 18, (t / 1068) % 1, x, y - 112 * z, 120 * z, 140 * z);
  g.globalAlpha = a0;
}
function auraBase(g, pal, x, y, H, t, a = 1) {
  const R = H * 0.26,
    Q = LUZ4.quente(pal),
    M = LUZ4.meio(pal);
  lum(g, LUZ4.frio(pal), x, y - H * 0.36, H * 0.95, H * 1.15, a * 0.55);
  lum(g, M, x, y - 2, H * 0.85, H * 0.36, a * 0.8);
  const n = 16;
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++) {
      const u = i / n,
        q = u * 5.4 + t / 170 + j * 2.094,
        X = x + Math.cos(q) * R * (1 - u * 0.35),
        Y = y - u * H * 0.92 + Math.sin(q) * R * 0.34,
        z = Math.sin(q) < 0 ? 0.45 : 1,
        r = 11 * Math.sin((u * 0.9 + 0.08) * Math.PI) + 2;
      lum(g, i % 3 ? M : Q, X, Y, r, r * 1.3, a * z * 0.62);
    }
  for (let i = 0; i < 7; i++) {
    const u = (t / 1068 + hsh(i * 5)) % 1;
    lum(g, LUZ4.glint(pal), x + (hsh(i) - 0.5) * R * 2.6, y - u * H, 8, 8, a * Math.sin(u * Math.PI));
  }
}
function feixe4(g, pal, sx, sy, ex, ey, w, t, k) {
  const a = Math.atan2(ey - sy, ex - sx),
    L = Math.hypot(ex - sx, ey - sy),
    im = LUZ4.feixe(pal),
    al = k < 0.1 ? k * 10 : Math.pow(1 - (k - 0.1) / 0.9, 0.7),
    W = w * (k < 0.12 ? 0.4 + k * 5 : 1 - k * 0.45);
  g.save();
  g.translate(sx, sy);
  g.rotate(a - Math.PI / 2);
  g.beginPath();
  g.rect(-w * 4, 0, w * 8, L);
  g.clip();
  for (const [m, q, v] of [
    [4.2, 0.5, 0.5],
    [2, 1, 1.2],
  ])
    for (let y = -(128 - ((t * 0.5 * v) % 128)); y < L; y += 128) lum(g, im, 0, y + 64, W * m, 129, al * q);
  g.restore();
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 20; i++) {
      const u = i / 20,
        o = Math.sin(u * 13 - t / 45 + j * Math.PI) * W * 1.15;
      lum(
        g,
        LUZ4.meio(pal),
        sx + (ex - sx) * u - Math.sin(a) * o,
        sy + (ey - sy) * u + Math.cos(a) * o,
        W * 0.8,
        W * 0.8,
        al * 0.6,
      );
    }
  lum(g, LUZ4.raios(pal), sx + Math.cos(a) * 12, sy + Math.sin(a) * 12, W * 5, W * 5, al, t / 300);
  lum(g, LUZ4.raios(pal), ex, ey, W * 6, W * 6, al, -t / 260);
}
/* ---------- as folhas antigas passam por aqui: as que ficaram duras usam o desenho novo ---------- */
const NOVO4 = {
  chama: (g, pal, k, x, y, o, f) =>
    chama4(
      g,
      pal,
      x,
      y + 72 * (o.s ?? 1) * (1 - (o.ay ?? 0.5)) - 4,
      70 * (o.s ?? 1) * (o.sy ?? 1),
      30 * Math.sqrt(o.s ?? 1),
      f * 62,
      (Math.abs(Math.round(x * 3.7 + y * 1.3)) % 97) / 97,
      0.95,
    ),
  impacto: (g, pal, k, x, y, o) => clarao4(g, pal, x, y, 40 * (o.s ?? 1), k, o.rot || 0),
  explosao: (g, pal, k, x, y, o) => bola4(g, pal, x, y - 6, 44 * (o.s ?? 1), k, (Math.round(x + y) % 63) / 10),
  fumaca: (g, pal, k, x, y, o) =>
    fumo4(g, pal, x, y, 42 * (o.s ?? 1), k, o.a == null ? 1 : 1, (Math.round(x * 2 + y) % 63) / 10),
  coluna: (g, pal, k, x, y, o, f, t) => coluna4(g, pal, x, y, 30 * (o.sx ?? 1), 178 * (o.sy ?? 1), k, f * 50),
  corte: (g, pal, k, x, y, o) => corte4(g, pal, x, y, 46 * (o.s ?? 1), k, o.rot || 0, !!o.vira),
  aura: (g, pal, k, x, y, o, f) => aura4(g, pal, x, y, 92 * (o.s ?? 1), f * 60, 1),
  cupula: (g, pal, k, x, y, o, f) => {
    const s = 66 * (o.s ?? 1) * 1.06,
      im = LUZ4.cupula(pal),
      t = f * 90;
    lum(g, im, x, y, s, s * 1.09, 0.5, 0, 'source-over');
    lum(g, im, x, y, s, s * 1.09, 0.75);
    for (let i = 0; i < 3; i++) {
      const q = t / 800 + i * 2.09;
      lum(
        g,
        LUZ4.glint(pal),
        x + Math.cos(q) * s * 0.46,
        y + Math.sin(q * 1.3) * s * 0.42,
        12,
        12,
        0.5 + 0.5 * Math.sin(q * 2),
      );
    }
    lum(g, LUZ4.anel(pal), x, y + s * 0.5, s * 1.1, s * 0.42, 0.6, 0);
  },
  orbe: (g, pal, k, x, y, o, f) => {
    const s = 40 * (o.s ?? 1),
      t = f * 45;
    lum(g, LUZ4.frio(pal), x, y, s * 1.9, s * 1.9, 0.9);
    lum(g, LUZ4.meio(pal), x, y, s * 1.2, s * 1.2, 1, 0, 'source-over');
    for (let i = 0; i < 3; i++) {
      const q = t / 120 + i * 2.09;
      for (let j = 0; j < 5; j++)
        lum(
          g,
          LUZ4.meio(pal),
          x + Math.cos(q - j * 0.3) * s * 0.62,
          y + Math.sin(q - j * 0.3) * s * 0.62 * (i % 2 ? 0.5 : 0.9),
          s * (0.34 - j * 0.05),
          s * (0.34 - j * 0.05),
          0.75 - j * 0.14,
        );
    }
    lum(g, LUZ4.quente(pal), x, y, s * 0.9, s * 0.9, 0.95);
    lum(g, LUZ4.glint(pal), x, y, s * 2.4, s * 0.9, 0.35);
  },
  /* tornado: aros de vento empilhados, com poeira no pé */
  vortice: (g, pal, k, x, y, o, f) => {
    const s = o.s ?? 1,
      c = folha4('vortice', pal, 170, 190, 18, 1.1, (q, ph) => {
        const im = LUZ4.corte(pal),
          W = 50,
          y0 = 166;
        for (let i = 0; i < 3; i++)
          lum(
            q,
            LUZ4.nuvem(pal, i),
            Math.sin(ph * TAU + i * 2) * W * 0.4,
            y0 - 4,
            W * 1.5,
            W * 0.7,
            0.4,
            0,
            'source-over',
          );
        for (let i = 0; i < 12; i++) {
          const u = i / 11,
            R = W * (0.26 + u * 0.92),
            X = Math.sin(ph * TAU + u * 3) * 7 * (0.3 + u),
            Y = y0 - u * 128;
          lum(q, LUZ4.frio(pal), X, Y, R * 2.1, R * 1.1, 0.34, 0, 'source-over');
          q.save();
          q.translate(X, Y);
          q.scale(1, 0.36);
          q.rotate(ph * TAU * (i % 3 ? 1 : 2) + i * 1.9);
          lum(q, im, 0, 0, R * 2.2, R * 2.2, 0.85 - u * 0.3);
          if (i % 2) lum(q, im, 0, 0, R * 1.7, R * 1.7, 0.5, 3);
          q.restore();
        }
      }),
      y0 = y + 136 * s * (1 - (o.ay ?? 0.5)) - 4;
    quadro4(g, c, 18, ((f * 48) / 760) % 1, x, y0 - 166 * s, 170 * s, 190 * s);
  },
  /* raio que cai: treme a cada quadro e acende o chão */
  raio: (g, pal, k, x, y, o, f) => {
    const s = o.s ?? 1,
      y0 = y + 176 * s * (1 - (o.ay ?? 0.5)) - 6,
      a = k < 0.12 ? k * 8 : Math.pow(1 - k, 0.8),
      S = Math.floor(f * 1.3) * 7 + (Math.round(x) % 50),
      a0 = g.globalAlpha;
    g.globalAlpha = a0 * a;
    const p = PAL3[pal];
    bolt3(g, x + (hsh(S) - 0.5) * 60 * s, y0 - 168 * s, x, y0, S, p, 4.4 * s * (1 - k * 0.5), 13);
    if (k < 0.5) bolt3(g, x + (hsh(S + 3) - 0.5) * 80 * s, y0 - 160 * s, x + 2, y0, S + 9, p, 1.6 * s, 18);
    g.globalAlpha = a0;
    lum(g, LUZ4.quente(pal), x, y0, 62 * s * a, 34 * s * a, a);
    lum(g, LUZ4.raios(pal), x, y0 - 4, 90 * s, 54 * s, a * (1 - k), S);
  },
  meteoro: (g, pal, k, x, y, o, f) => {
    const s = 34 * (o.s ?? 1),
      a = o.rot || 0,
      t = f * 45;
    for (let i = 9; i >= 0; i--) {
      const u = i / 9,
        X = x - Math.cos(a) * u * s * 2.3 - Math.sin(a) * Math.sin(u * 7 - t / 50) * s * 0.14,
        Y = y - Math.sin(a) * u * s * 2.3 + Math.cos(a) * Math.sin(u * 7 - t / 50) * s * 0.14,
        r = s * (1.15 - u * 0.85);
      lum(g, u < 0.3 ? LUZ4.quente(pal) : u < 0.65 ? LUZ4.meio(pal) : LUZ4.frio(pal), X, Y, r, r, 0.85 - u * 0.5);
    }
    lum(g, LUZ4.quente(pal), x, y, s * 1.25, s * 1.25, 1);
  },
};
const put4v = put4;
$set_put4(function (g, n, pal, f, x, y, o = {}) {
  const N = NOVO4[n];
  if (!N || (pal === 'arcano' && !PAL3[pal])) return put4v(g, n, pal, f, x, y, o);
  if (o.a != null && o.a <= 0) return;
  const q = FXA[n][4],
    a0 = g.globalAlpha;
  if (o.a != null) g.globalAlpha = a0 * Math.min(1, o.a);
  const k = clamp01(o._k ?? (((f % q) + q) % q) / (q - 0.5));
  N(g, PAL3[pal] ? pal : 'arcano', k, x, y, o, f);
  g.globalAlpha = a0;
});
/* eSpr com o quadro contínuo (sem pulos) nas peças novas */
{
  const e0 = eSpr;
  $set_eSpr(function (n, x, y, pal, o = {}) {
    if (!NOVO4[n]) return e0(n, x, y, pal, o);
    const q = FXA[n][4],
      life = (o.life || q * (o.ms || 48)) * (n === 'explosao' || n === 'fumaca' ? 1.15 : 1),
      p = PAL3[pal] || PAL3.arcano;
    f3(
      life,
      (g, k, t) => {
        const X = typeof x === 'function' ? x(k, t) : x,
          Y = typeof y === 'function' ? y(k, t) : y;
        put4(g, n, pal, o.loop ? t / (o.ms || 70) : k * q, X, Y, {
          ...o,
          _k: k,
          a: (o.a ?? 1) * (o.some ? Math.min(1, k * 8, (1 - k) * 4) : 1),
        });
        if (o.luz) glow3(X, Y, o.luz, p[1], 0.5 * (1 - k * 0.8));
      },
      { delay: o.delay, ground: o.ground },
    );
  });
}
$set_eCut(function (x, y, r, a0, sw, pal, o = {}) {
  const p = PAL3[pal],
    life = (o.life || 300) * 1.25,
    neg = sw < 0,
    dois = Math.abs(sw) > 4.4;
  f3(
    life,
    (g, k) => {
      corte4(g, pal, x, y, r, k, a0 + Math.PI, neg, o.flat || 1);
      if (dois) corte4(g, pal, x, y, r, k, a0, neg, o.flat || 1);
      if (k < 0.6) glow3(x, y, r * 1.5, p[1], 0.35);
    },
    { delay: o.delay },
  );
});
/* o arco cheio das ondas (giro, vento) */
$set_crescent(function (g, x, y, r, a0, sweep, k, p, w = 9, flat = 1) {
  const pal = o3pal(p) || 'arcano',
    im = LUZ4.corte(pal),
    h = a0 + sweep * eo(clamp01(k * 1.7)),
    a = Math.min(1, k * 6) * (1 - clamp01((k - 0.45) / 0.55)),
    s = r * 2.3;
  g.save();
  g.translate(x, y);
  g.scale(1, flat);
  g.rotate(h);
  lum(g, im, 0, 0, s, s, a);
  if (Math.abs(sweep) > 3.6) lum(g, im, 0, 0, s, s, a * 0.55, -1.9);
  g.restore();
});
$set_shock(function (g, x, y, r, k, p, w = 5, flat = 0.5) {
  const pal = o3pal(p) || 'arcano',
    e = eo(k),
    R = r * e * 2.2,
    a = Math.pow(1 - k, 1.1) * Math.min(1.1, 0.45 + w * 0.08);
  lum(g, LUZ4.anel(pal), x, y, R, R * flat, a * 1.2);
  if (k < 0.5) lum(g, LUZ4.meio(pal), x, y, R * 1.05, R * flat * 1.05, (0.5 - k) * 0.8);
});
$set_flare(function (g, x, y, r, k, p, rot = 0) {
  clarao4(g, o3pal(p) || 'arcano', x, y, r * 0.9, k, rot);
});
$set_puff(function (g, x, y, r, k, c1, c2) {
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
    PAL3[nome] = [h(c1), h(c1), h(c2), h(c2)];
  }
  const R = r * (1.4 + k * 1.6);
  lum(g, LUZ4.nuvem(nome, Math.abs(Math.round(x)) % 4), x, y, R, R, (1 - k) * 0.9, 0, 'source-over');
});
$set_sigil(function (g, x, y, r, t, k, pal, gl, n = 6) {
  const a = Math.min(1, k * 7, (1 - k) * 5),
    R = r * 2.14 * (0.55 + 0.45 * eo(Math.min(1, k * 5))),
    im = LUZ4.selo(pal, gl, n);
  g.save();
  g.translate(x, y);
  g.scale(1, 0.5);
  g.rotate(t / 2600);
  lum(g, im, 0, 0, R, R, a * 0.95, 0, 'source-over');
  if (GFX.lvl === 'alta') lum(g, im, 0, 0, R, R, a * (0.4 + 0.2 * Math.sin(t / 220)));
  g.restore();
  if (k < 0.22) lum(g, LUZ4.anel(pal), x, y, R * (0.6 + k * 2.6), R * (0.3 + k * 1.3), (0.22 - k) * 4);
});
$set_tongue(function (g, x, y, h, w, seed, t, p) {
  if (h > 2) chama4(g, o3pal(p) || 'fogo', x, y, h * 1.1, w * 1.3, t, hsh(seed), 1);
});
{
  const b0 = bolt3;
  $set_bolt3(function (g, x1, y1, x2, y2, seed, p, w = 3, jag = 9) {
    const pal = o3pal(p) || 'tempestade',
      L = b0(g, x1, y1, x2, y2, seed, [hexA(p[1], 0.0), p[2], p[2], p[3]], w * 0.8, jag);
    for (const q of L) lum(g, LUZ4.meio(pal), q[0], q[1], w * 6 + 12, w * 6 + 12, 0.5);
    for (let i = 1; i < L.length - 1; i += 2)
      if (hsh(seed + i * 1.7) > 0.45) {
        const a = Math.atan2(y2 - y1, x2 - x1) + (hsh(seed + i) - 0.5) * 2.4,
          n = 10 + hsh(seed + i * 2) * 20;
        g.strokeStyle = p[2];
        g.lineWidth = Math.max(0.8, w * 0.35);
        g.beginPath();
        g.moveTo(L[i][0], L[i][1]);
        g.lineTo(L[i][0] + Math.cos(a) * n * 0.5 + 3, L[i][1] + Math.sin(a) * n * 0.5 - 3);
        g.lineTo(L[i][0] + Math.cos(a) * n, L[i][1] + Math.sin(a) * n);
        g.stroke();
      }
    return L;
  });
}
/* faíscas: riscos de luz com queda, no lugar dos quadradinhos */
$set_eSquares(function (x, y, n, pal, o = {}) {
  const L = Array.from({ length: nq(n) }, () => {
      const a = o.ang != null ? o.ang + rnd(-0.5, 0.5) : Math.random() * TAU,
        v = rnd(0.3, 1) * (o.v || 90);
      return [Math.cos(a) * v, Math.sin(a) * v * 0.8, rnd(0.7, 1.5), rnd(0.6, 1)];
    }),
    p = PAL3[pal],
    gr = o.g ?? 130,
    T0 = (o.life || 480) * 1.15;
  f3(
    T0,
    (g, k, t) => {
      const s = t / 1000;
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      for (const [vx, vy, z, l] of L) {
        const q = k / l;
        if (q >= 1) continue;
        const at = u => {
            const e = 1 - Math.pow(1 - u, 2);
            return [x + vx * e * 0.55, y + vy * e * 0.55 + gr * s * s];
          },
          A0 = at(q),
          B = at(Math.max(0, q - 0.13));
        g.globalAlpha = 1 - q * q;
        g.strokeStyle = p[q < 0.35 ? 3 : q < 0.7 ? 2 : 1];
        g.lineWidth = z * (1 - q * 0.5);
        g.beginPath();
        g.moveTo(B[0], B[1]);
        g.lineTo(A0[0], A0[1] + 0.1);
        g.stroke();
      }
      g.globalAlpha = 1;
      for (let i = 0; i < L.length; i += 4) {
        const [vx, vy, , l] = L[i],
          q = k / l;
        if (q < 0.8) {
          const e = 1 - Math.pow(1 - q, 2);
          lum(g, LUZ4.meio(pal), x + vx * e * 0.55, y + vy * e * 0.55 + gr * s * s, 9, 9, 1 - q);
        }
      }
    },
    { delay: o.delay },
  );
});
PAL3.fumo = ['#2a2428', '#4c444a', '#6e646a', '#948a8e'];
/* desenhos gigantes ganham luz por trás */
{
  const b0 = big;
  $set_big(function (n, g, pal, x, y, s, rot, t, a = 1) {
    if (a > 0.3) {
      lum(g, LUZ4.raios(pal), x, y, 120 * s, 120 * s, a * 0.5, (t || 0) / 1600);
      lum(g, LUZ4.frio(pal), x, y, 104 * s, 104 * s, a * 0.6);
    }
    b0(n, g, pal, x, y, s, rot, t, a);
  });
}
/* rastro de luz em todos os projéteis (a arqueira já tem o dela) */
{
  const s0 = shot;
  $set_shot(function (s, t, o, fim) {
    if ((s && s.cls === 'arqueira') || (s === P && CH && CH.cls === 'arqueira')) return s0(s, t, o, fim);
    const h = o.head,
      pal = o.pal;
    return s0(
      s,
      t,
      {
        ...o,
        tail: Math.max(12, o.tail || 0),
        head: (g, x, y, a, tm, p, tr) => {
          const n = tr.length;
          for (let i = 0; i < n; i++) {
            const u = (i + 1) / n,
              w = Math.sin(i * 0.9 + tm / 60) * 3 * (1 - u);
            lum(
              g,
              u > 0.75 ? LUZ4.quente(pal) : u > 0.4 ? LUZ4.meio(pal) : LUZ4.frio(pal),
              tr[i][0] - Math.sin(a) * w,
              tr[i][1] + Math.cos(a) * w,
              4 + u * 16,
              4 + u * 16,
              u * 0.6,
            );
          }
          h(g, x, y, a, tm, p, tr);
          lum(g, LUZ4.meio(pal), x, y, 34, 34, 0.5);
        },
      },
      fim,
    );
  });
}
/* faixa de luz que desce do céu e some em cima */
function faixa4(g, pal, x, y, w, h, a) {
  const im = LUZ4.feixe(pal),
    a0 = g.globalAlpha,
    c0 = g.globalCompositeOperation;
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    g.globalAlpha = (a0 * Math.max(0, a) * (i + 0.5)) / 6;
    cola(g, im, 0, i * 20, 64, 20, x - w / 2, y - h + (i * h) / 6, w, h / 6 + 0.4);
  }
  g.globalAlpha = a0;
  g.globalCompositeOperation = c0;
}
PAL3.draconico = ['#4a100c', '#c8301e', '#ff8a3a', '#ffeaa8'];
/* ---------- peças das assinaturas ---------- */
const S4 = {
  motas: (x, y, n, pal, o = {}) => {
    const L = Array.from({ length: nq(n) }, () => [
      rnd(-1, 1) * (o.r || 30),
      rnd(-0.4, 0.4) * (o.r || 30),
      rnd(0.5, 1),
      rnd(6, 12),
      rnd(0, 6),
    ]);
    f3(
      o.life || 1000,
      (g, k, t) => {
        for (const [dx, dy, v, z, h] of L) {
          const u = clamp01(k / v);
          if (u >= 1) continue;
          lum(
            g,
            LUZ4.glint(pal),
            x + dx + Math.sin(t / 240 + h) * 5,
            y + dy - u * (o.h || 60),
            z,
            z,
            Math.sin(u * Math.PI),
          );
        }
      },
      { delay: o.delay },
    );
  },
  /* fitas que giram em volta de um ponto e somem */
  fitas: (x, y, R, pal, o = {}) => {
    const n = o.n || 3,
      N = GFX.lvl === 'alta' ? 13 : GFX.lvl === 'media' ? 10 : 7;
    f3(
      o.life || 640,
      (g, k) => {
        const a = Math.min(1, k * 5) * (1 - k);
        for (let j = 0; j < n; j++)
          for (let i = 0; i < N; i++) {
            const u = i / N,
              q = (j / n) * TAU + k * (o.v || 6) - u * 1.9,
              r = R * (o.dentro ? 1.1 - k : 0.3 + 0.8 * eo(k)) * (1 - u * 0.14);
            lum(
              g,
              i < 3 ? LUZ4.quente(pal) : LUZ4.meio(pal),
              x + Math.cos(q) * r,
              y + Math.sin(q) * r * (o.flat || 0.5) - (o.sobe || 0) * k,
              (1 - u) * (o.w || 15) + 2,
              (1 - u) * (o.w || 15) + 2,
              a * (1 - u) * 1.3,
            );
          }
      },
      { delay: o.delay },
    );
  },
  nevoa: (x, y, R, pal, o = {}) => {
    const S = Math.random() * 6;
    f3(
      o.life || 1100,
      (g, k) => {
        for (let i = 0; i < 6; i++) {
          const q = i * 1.05 + S,
            d = R * (0.35 + 0.4 * k) * (i ? 1 : 0),
            r = R * (0.95 + k * 0.5);
          lum(
            g,
            LUZ4.nuvem(pal, i % 4),
            x + Math.cos(q) * d,
            y + Math.sin(q) * d * 0.5 - k * (o.up || 6),
            r,
            r * 0.72,
            (o.a || 0.5) * Math.min(1, k * 5) * (1 - k),
            i + k * 0.5,
            'source-over',
          );
        }
      },
      { delay: o.delay },
    );
  },
  /* pétalas, folhas, penas: caem balançando */
  caem: (x, y, n, gl, pal, o = {}) => {
    const L = Array.from({ length: nq(n) }, () => [
      rnd(-1, 1) * (o.r || 34),
      rnd(-46, -14),
      rnd(0.7, 1.15),
      rnd(0, 6),
      rnd(0.55, 1),
    ]);
    f3(
      o.life || 1300,
      (g, k, t) => {
        for (const [dx, dy, z, h, v] of L) {
          const u = clamp01(k / v);
          if (u < 1)
            stamp(
              g,
              gl,
              pal,
              x + dx * (0.4 + u) + Math.sin(t / 210 + h) * 8,
              y + dy + u * 50,
              (o.sc || 0.85) * z,
              Math.sin(t / 260 + h) * 1.4,
              Math.min(1, u * 5, (1 - u) * 3),
            );
        }
      },
      { delay: o.delay },
    );
  },
  /* riscos que correm para dentro (carregar poder) */
  junta: (x, y, R, pal, o = {}) =>
    f3(o.life || 300, (g, k) => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + hsh(i),
          u = clamp01(k * 1.3 - hsh(i + 5) * 0.3),
          d = R * (1 - eo(u));
        if (u > 0 && u < 1)
          lum(
            g,
            LUZ4.meio(pal),
            x + Math.cos(a) * d,
            y + Math.sin(a) * d * 0.8,
            18,
            5,
            Math.sin(u * Math.PI),
            Math.atan2(Math.sin(a) * 0.8, Math.cos(a)),
          );
      }
      lum(g, LUZ4.quente(pal), x, y, 30 * k, 30 * k, k < 0.85 ? k : (1 - k) * 6);
    }),
  /* velocidade: linhas grossas saindo do golpe */
  linhas: (x, y, R, pal, o = {}) =>
    f3(
      o.life || 300,
      (g, k) => {
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU + hsh(i) * 0.3,
            e = eo(k),
            d0 = R * (0.3 + e * 0.75),
            L = R * (0.5 + hsh(i + 3) * 0.4) * (1 - k);
          g.globalAlpha = 1 - k;
          g.strokeStyle = PAL3[pal][i % 2 ? 3 : 2];
          g.lineWidth = 2.6 * (1 - k) + 0.5;
          g.beginPath();
          g.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0 * 0.85);
          g.lineTo(x + Math.cos(a) * (d0 + L), y + Math.sin(a) * (d0 + L) * 0.85);
          g.stroke();
        }
      },
      { delay: o.delay },
    ),
  /* fendas acesas no chão */
  fenda: (x, y, R, pal) => {
    const S = Math.random() * 99;
    f3(
      1300,
      (g, k) => {
        const L = [];
        for (let i = 0; i < 8; i++) {
          let q = (i / 8) * TAU + hsh(S + i) * 0.5,
            X = x,
            Y = y,
            P0 = [[X, Y]];
          for (let j = 0; j < 4; j++) {
            q += (hsh(S + i * 5 + j) - 0.5) * 1.1;
            const l = (R / 4) * (0.7 + hsh(S + i * 7) * 0.5) * Math.min(1, k * 8);
            X += Math.cos(q) * l;
            Y += Math.sin(q) * l * 0.5;
            P0.push([X, Y]);
          }
          L.push(P0);
        }
        const a = k > 0.5 ? (1 - k) * 2 : 1;
        for (const [w, c, al, m] of [
          [4, '#120a08', 0.75, 'source-over'],
          [5, PAL3[pal][1], 0.45 * (1 - k), 'lighter'],
          [1.6, PAL3[pal][3], 1 - k, 'lighter'],
        ]) {
          g.globalCompositeOperation = m;
          g.globalAlpha = a * al;
          g.strokeStyle = c;
          g.lineWidth = w;
          g.lineCap = 'round';
          for (const P0 of L) {
            g.beginPath();
            P0.forEach((z, j) => (j ? g.lineTo(z[0], z[1]) : g.moveTo(z[0], z[1])));
            g.stroke();
          }
        }
      },
      { ground: 1 },
    );
  },
  /* cipós que brotam e abrem uma flor na ponta */
  cipo: (x, y, R, pal, n = 6) => {
    const S = Math.random() * 9,
      p = PAL3[pal];
    f3(1250, (g, k) => {
      const q = eo(Math.min(1, k * 3)),
        a = k > 0.7 ? (1 - k) / 0.3 : 1;
      for (let i = 0; i < n; i++) {
        const z = (i / n) * TAU + S,
          P0 = [];
        for (let j = 0; j <= 10; j++) {
          const u = (j / 10) * q,
            b = z + Math.sin(u * 4 + i) * 0.6;
          P0.push([x + Math.cos(b) * R * u, y + Math.sin(b) * R * u * 0.5 - Math.sin(u * Math.PI) * 14]);
        }
        g.globalAlpha = a;
        g.lineCap = g.lineJoin = 'round';
        for (const [w, c] of [
          [4.6, p[0]],
          [3, p[1]],
          [1, p[2]],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.beginPath();
          P0.forEach((v, j) => (j ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])));
          g.stroke();
        }
        if (q > 0.7) {
          const [X, Y] = P0[10];
          stamp(g, i % 2 ? 'lotus' : 'folha', i % 2 ? 'harmonia' : pal, X, Y - 3, (q - 0.7) * 4.4, 0, a);
        }
      }
      g.globalAlpha = 1;
    });
  },
  /* favos de luz que se montam e quebram */
  favos: (x, y, R, pal) =>
    f3(620, (g, k) => {
      const p = PAL3[pal];
      g.globalCompositeOperation = 'lighter';
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const X = (i + (j & 1) / 2) * 17,
            Y = j * 14.7,
            d = Math.hypot(X, Y);
          if (d > 40) continue;
          const u = clamp01(k * 2 - d / 60),
            e = u * (k > 0.55 ? (1 - k) / 0.45 : 1),
            s = 1 + (k > 0.55 ? (k - 0.55) * 1.4 : 0);
          if (e <= 0) continue;
          g.globalAlpha = e * 0.9;
          g.strokeStyle = p[2];
          g.fillStyle = hexA(p[1], 0.22);
          g.lineWidth = 1.5;
          g.beginPath();
          for (let q = 0; q <= 6; q++) {
            const a = (q * TAU) / 6 + TAU / 12;
            g[q ? 'lineTo' : 'moveTo'](x + (X * s * R) / 40 + Math.cos(a) * 9, y + (Y * s * R) / 40 + Math.sin(a) * 9);
          }
          g.fill();
          g.stroke();
        }
    }),
  almas: (x, y, n, pal) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd(0, 1);
      f3(
        1000,
        (g, k, t) => {
          const q = a + k * 2.6,
            r = 16 + k * 30,
            X = x + Math.cos(q) * r,
            Y = y - 8 - k * 46 + Math.sin(q) * r * 0.4,
            al = Math.min(1, k * 5, (1 - k) * 3);
          for (let j = 0; j < 7; j++) {
            const u = j / 7;
            lum(
              g,
              j < 2 ? LUZ4.quente(pal) : LUZ4.frio(pal),
              X - Math.cos(q + 1.57) * u * 20,
              Y + u * 12 - Math.sin(q + 1.57) * u * 8,
              14 * (1 - u * 0.7),
              14 * (1 - u * 0.7),
              al * (1 - u),
            );
          }
          put4(g, 'fantasma', pal, t / 90 + i, X, Y, { s: 0.55, a: al * 0.8, flip: Math.cos(q + 1.57) < 0 });
        },
        { delay: i * 70 },
      );
    }
  },
  /* sangue que volta para quem bateu */
  suga: (x, y, s, pal, n = 7) => {
    for (let i = 0; i < n; i++)
      f3(
        560,
        (g, k) => {
          const [a, b] = ecen(s);
          for (let j = 0; j < 7; j++) {
            const u = clamp01(ei(k) - j * 0.035),
              q = Math.sin(u * Math.PI) * (i - n / 2) * 10;
            lum(
              g,
              j ? LUZ4.frio(pal) : LUZ4.quente(pal),
              x + (a - x) * u + q,
              y + (b - y) * u - Math.abs(q) * 0.6,
              11 - j,
              11 - j,
              k < 0.95 ? 0.85 : 0,
            );
          }
        },
        { delay: i * 40 },
      );
  },
  halo: (s, pal) =>
    f3(900, (g, k, t) => {
      const [x, y] = efeet(s),
        a = Math.min(1, k * 6, (1 - k) * 3);
      g.save();
      g.translate(x, y - 62 - k * 4);
      g.scale(1, 0.34);
      lum(g, LUZ4.anel(pal), 0, 0, 44, 44, a, t / 600);
      g.restore();
      lum(g, LUZ4.raios(pal), x, y - 40, 110, 110, a * 0.4, t / 1800);
    }),
};
/* i = ao conjurar (quem usou, centro) · f = no impacto (x, y, raio, quem usou) */
const ASSINA = {
  furia: {
    i: (s, x, y) => {
      S4.junta(x, y, 34, 'furia');
      S4.motas(x, y + 14, 6, 'fogo', { h: 50, r: 18 });
    },
    f: (x, y, R) => {
      S4.fenda(x, y + 15, R * 0.8, 'furia');
      S4.motas(x, y, 9, 'fogo', { h: 74, r: R * 0.5 });
      eSquares(x, y, 10, 'fogo', { v: 190, g: 60, life: 700 });
    },
  },
  armas: {
    i: (s, x, y) => S4.linhas(x, y, 20, 'armas', { life: 200 }),
    f: (x, y, R) => {
      f3(260, (g, k) => {
        for (const a of [-0.7, 0.85])
          lum(g, LUZ4.glint('armas'), x, y, R * 3.4 * eo(k * 1.2 > 1 ? 1 : k * 1.2), R * 0.5 * (1 - k), 1 - k, a);
      });
      S4.linhas(x, y, R * 0.7, 'armas');
    },
  },
  gladiador: {
    i: (s, x, y) => S4.fitas(x, y + 14, 26, 'gladiador', { n: 2, life: 380 }),
    f: (x, y, R) => {
      S4.nevoa(x, y + 12, R * 0.9, 'poeira', { a: 0.55, up: 12 });
      S4.linhas(x, y, R * 0.8, 'gladiador');
      S4.motas(x, y, 6, 'gladiador', { h: 46, r: R * 0.5 });
    },
  },
  fogo: {
    i: (s, x, y) => {
      S4.junta(x, y, 36, 'fogo');
      S4.fitas(x, y, 24, 'fogo', { life: 420, v: 8 });
    },
    f: (x, y, R) => {
      S4.motas(x, y, 12, 'fogo', { h: 86, r: R * 0.6, life: 1200 });
      f3(
        700,
        (g, k) => {
          g.globalAlpha = (1 - k) * 0.6;
          lum(g, LUZ4.frio('fogo'), x, y + 15, R * 2.2, R, 1);
        },
        { ground: 1 },
      );
    },
  },
  gelo: {
    i: (s, x, y) => {
      S4.nevoa(x, y + 12, 26, 'gelo', { a: 0.4, life: 700 });
      S4.motas(x, y, 6, 'gelo', { h: 30, r: 22 });
    },
    f: (x, y, R) => {
      S4.nevoa(x, y + 12, R, 'gelo', { a: 0.55 });
      S4.caem(x, y, 8, 'floco', 'gelo', { r: R * 0.8 });
      f3(
        1300,
        (g, k) => {
          const a = Math.min(1, k * 8, (1 - k) * 3) * 0.8;
          g.save();
          g.translate(x, y + 15);
          g.scale(1, 0.5);
          for (let i = 0; i < 6; i++) {
            g.save();
            g.rotate((i * TAU) / 6);
            for (const [d, w] of [
              [0.3, 14],
              [0.62, 11],
              [0.9, 8],
            ])
              lum(g, LUZ4.glint('gelo'), 0, -R * d * eo(Math.min(1, k * 5)), w * 1.4, w * 3, a);
            g.restore();
          }
          g.restore();
        },
        { ground: 1 },
      );
    },
  },
  arcano: {
    i: (s, x, y) => {
      S4.junta(x, y, 40, 'arcano', { life: 340 });
      f3(520, (g, k, t) => {
        const a = Math.min(1, k * 6, (1 - k) * 4);
        g.save();
        g.translate(x + (s.dir === 2 ? -16 : 16), y);
        g.scale(0.42, 1);
        g.rotate(t / 300);
        lum(g, LUZ4.selo('arcano', 'runa', 6), 0, 0, 54, 54, a);
        g.restore();
      });
    },
    f: (x, y, R) => {
      S4.fitas(x, y, R * 0.9, 'arcano', { dentro: 1, n: 4, life: 520 });
      f3(900, (g, k, t) => {
        for (let i = 0; i < 6; i++) {
          const q = (i / 6) * TAU + t / 260,
            r = R * 0.55 * Math.min(1, k * 5);
          stamp(
            g,
            'runa',
            'arcano',
            x + Math.cos(q) * r,
            y - k * 26 + Math.sin(q) * r * 0.5,
            1,
            0,
            Math.min(1, k * 6, (1 - k) * 3),
          );
        }
      });
    },
  },
  bastiao: {
    i: (s, x, y) => S4.favos(x, y - 4, 34, 'bastiao'),
    f: (x, y, R) => {
      S4.favos(x, y, R * 0.9, 'bastiao');
      S4.nevoa(x, y + 14, R * 0.8, 'poeira', { a: 0.45 });
    },
  },
  vinganca: {
    i: (s, x, y) => {
      S4.nevoa(x, y + 8, 26, 'vinganca', { a: 0.55, life: 700, up: 20 });
      S4.junta(x, y, 32, 'vinganca');
    },
    f: (x, y, R) => {
      S4.fenda(x, y + 15, R * 0.8, 'vinganca');
      S4.nevoa(x, y + 6, R * 0.85, 'vinganca', { a: 0.5, up: 24 });
      S4.linhas(x, y, R * 0.7, 'vinganca');
    },
  },
  juramento: {
    i: (s, x, y) => S4.halo(s, 'juramento'),
    f: (x, y, R) => {
      f3(520, (g, k) => {
        const a = 1 - k;
        lum(g, LUZ4.glint('juramento'), x, y - 6, R * 1.5, R * 5 * (0.6 + k * 0.5), a);
        lum(g, LUZ4.raios('juramento'), x, y, R * 2.6, R * 2.6, a * 0.6, k * 0.4);
      });
      S4.motas(x, y, 8, 'juramento', { h: 70, r: R * 0.5 });
    },
  },
  luz: {
    i: (s, x, y) => {
      S4.halo(s, 'luz');
      S4.motas(x, y + 14, 7, 'luz', { h: 66, r: 20 });
    },
    f: (x, y, R) => {
      S4.caem(x, y - 10, 5, 'pena', 'luz', { r: R * 0.8, sc: 1.1, life: 1500 });
      f3(620, (g, k) => {
        for (let i = -2; i <= 2; i++)
          faixa4(g, 'luz', x + i * R * 0.26, y + 16, 18, 130 - Math.abs(i) * 20, bump(k) * (0.6 - Math.abs(i) * 0.14));
      });
      S4.motas(x, y, 9, 'luz', { h: 80, r: R * 0.6 });
    },
  },
  natureza: {
    i: (s, x, y) => {
      S4.fitas(x, y + 12, 26, 'natureza', { n: 2, sobe: 40, life: 620 });
      S4.caem(x, y, 5, 'folha', 'natureza', { r: 26, life: 900 });
    },
    f: (x, y, R) => {
      S4.cipo(x, y + 14, R * 0.85, 'natureza');
      S4.caem(x, y, 7, 'folha', 'natureza', { r: R * 0.8 });
      S4.motas(x, y, 6, 'natureza', { h: 50, r: R * 0.5 });
    },
  },
  lua: {
    i: (s, x, y) =>
      f3(800, (g, k, t) => {
        const [X, Y] = efeet(s),
          a = Math.min(1, k * 5, (1 - k) * 3);
        lum(g, LUZ4.raios('lua'), X, Y - 44, 120, 120, a * 0.5, t / 1500);
        put4(g, 'esfera', 'lua', t / 130, X, Y - 74 - k * 6, { s: 0.62, a: a * 0.95 });
      }),
    f: (x, y, R) => {
      f3(900, (g, k, t) => {
        for (let i = 0; i < 9; i++) {
          const q = i * 2.4,
            r = R * 0.8 * Math.sqrt((i + 1) / 9),
            u = (k * 1.4 + hsh(i) * 0.4) % 1;
          lum(
            g,
            LUZ4.glint('lua'),
            x + Math.cos(q) * r,
            y + Math.sin(q) * r * 0.5 - 6,
            18,
            18,
            Math.sin(u * Math.PI) * (1 - k),
            0.3,
          );
        }
      });
      f3(560, (g, k) => {
        for (const d of [-0.4, 0, 0.4]) faixa4(g, 'lua', x + d * R, y + 16, 18, 128, bump(k) * 0.6);
      });
    },
  },
  ossos: {
    i: (s, x, y) => S4.almas(x, y + 6, 2, 'ossos'),
    f: (x, y, R) => {
      S4.almas(x, y, 3, 'praga');
      S4.nevoa(x, y + 12, R * 0.8, 'ossos', { a: 0.45 });
    },
  },
  praga: {
    i: (s, x, y) => S4.nevoa(x, y + 8, 26, 'praga', { a: 0.55, life: 800, up: 18 }),
    f: (x, y, R) => {
      S4.nevoa(x, y + 6, R, 'praga', { a: 0.7, up: 20, life: 1300 });
      f3(1100, (g, k, t) => {
        for (let i = 0; i < 9; i++) {
          const u = (k * 1.5 + hsh(i)) % 1;
          stamp(
            g,
            'bolha',
            'praga',
            x + (hsh(i + 4) - 0.5) * R * 1.5 + Math.sin(t / 200 + i) * 4,
            y + 10 - u * 44,
            0.4 + hsh(i + 8) * 0.7,
            0,
            Math.sin(u * Math.PI) * (1 - k * k),
          );
        }
      });
    },
  },
  sangue: {
    i: (s, x, y) => S4.fitas(x, y + 4, 28, 'sangue', { n: 2, dentro: 1, life: 420 }),
    f: (x, y, R, s) => {
      if (s) S4.suga(x, y, s, 'sangue');
      S4.linhas(x, y, R * 0.7, 'sangue');
    },
  },
  punho: {
    i: (s, x, y) => {
      S4.junta(x, y, 30, 'punho', { life: 240 });
    },
    f: (x, y, R) => {
      S4.linhas(x, y, R, 'punho');
      f3(360, (g, k) => {
        for (const q of [0, 0.22]) {
          const u = clamp01(k - q);
          lum(g, LUZ4.anel('punho'), x, y, R * 2.4 * eo(u), R * 2 * eo(u), (1 - u) * 0.8);
        }
      });
    },
  },
  vento: {
    i: (s, x, y) => S4.fitas(x, y + 10, 30, 'vento', { n: 3, sobe: 34, life: 560, w: 11 }),
    f: (x, y, R) => {
      S4.fitas(x, y, R, 'vento', { n: 4, life: 620, w: 13, v: 8 });
      S4.fitas(x, y - 10, R * 0.7, 'vento', { n: 3, life: 700, w: 9, v: -7, delay: 60 });
      S4.caem(x, y, 4, 'folha', 'natureza', { r: R, life: 900 });
    },
  },
  harmonia: {
    i: (s, x, y) =>
      f3(
        700,
        (g, k, t) => {
          const [X, Y] = efeet(s),
            a = Math.min(1, k * 5, (1 - k) * 3);
          g.save();
          g.translate(X, Y);
          g.scale(1, 0.5);
          g.rotate(t / 1200);
          for (let i = 0; i < 8; i++) {
            g.save();
            g.rotate((i * TAU) / 8);
            lum(g, LUZ4.meio('harmonia'), 0, -26 * eo(Math.min(1, k * 3)), 14, 34, a * 0.8);
            g.restore();
          }
          g.restore();
        },
        { ground: 1 },
      ),
    f: (x, y, R) => {
      S4.caem(x, y, 9, 'petala', 'harmonia', { r: R * 0.9, life: 1400 });
      for (let i = 0; i < 3; i++)
        eShock(x, y + 15, R * (0.6 + i * 0.3), 'harmonia', { delay: i * 130, w: 3, life: 620 });
    },
  },
  elemental: {
    i: (s, x, y) =>
      f3(620, (g, k, t) => {
        const a = Math.min(1, k * 6, (1 - k) * 4);
        ['fogo', 'agua', 'natureza'].forEach((q, i) => {
          const z = t / 130 + i * 2.09;
          put4(g, 'orbe', q, t / 45, x + Math.cos(z) * 24, y + Math.sin(z) * 11, { s: 0.32, a });
        });
      }),
    f: (x, y, R) => {
      ['fogo', 'agua', 'vento'].forEach((q, i) =>
        S4.fitas(x, y, R * (0.7 + i * 0.14), q, { n: 1, life: 600, v: 6 + i, w: 13, delay: i * 50 }),
      );
      S4.motas(x, y, 6, 'elemental', { h: 54, r: R * 0.5 });
    },
  },
  draconico: {
    i: (s, x, y) => {
      S4.fitas(x, y + 10, 30, 'draconico', { n: 2, sobe: 46, life: 600 });
      S4.motas(x, y, 6, 'fogo', { h: 50, r: 20 });
    },
    f: (x, y, R) => {
      S4.motas(x, y, 10, 'draconico', { h: 80, r: R * 0.6 });
      S4.fenda(x, y + 15, R * 0.75, 'draconico');
      f3(420, (g, k) => put4(g, 'garra', 'draconico', k * 8.9, x, y, { s: R / 60, a: 1 - k * 0.5 }));
    },
  },
  espectral: {
    i: (s, x, y) => S4.almas(x, y + 6, 2, 'espectral'),
    f: (x, y, R) => {
      S4.almas(x, y, 4, 'espectral');
      S4.nevoa(x, y + 10, R * 0.9, 'espectral', { a: 0.5, up: 18 });
    },
  },
};
GLY.pena = '......33. ....3343. ...33433. ..334433. .3344332. .3443322. 3443322.. 3332..... 2........';
GLY.petala = '...22.... ..2332... .233432.. .2344332. .2334432. ..233432. ...23332. ....222.. .........';
/* veste todas as habilidades (menos as da arqueira, que já foram redesenhadas à parte) */
{
  const PRE = {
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
  for (const id in SKFX) {
    const A4 = ASSINA[PRE[id.slice(0, 2)]];
    if (!A4) continue;
    const o = SKFX[id],
      fin = +id.slice(2) === 10;
    SKFX[id] = function (s, t, c, hit, sk) {
      c = c || {};
      const zona = sk && sk.dur && c.x != null && !c.start && c.start !== undefined,
        pri = !c.tick && !c.k && !zona;
      let ult = 0;
      const marca = () => {
        if (now - (A4._t || 0) < 90 && A4._n > 3) return;
        A4._n = now - (A4._t || 0) < 90 ? (A4._n || 0) + 1 : 0;
        A4._t = now;
        const nov = sk && sk.rad && c.x != null,
          [x, y] = nov ? [c.x, c.y - 15] : t ? ecen(t) : ecen(s);
        try {
          A4.f(x, y, nov ? Math.min(96, sk.rad * T * 0.9) : fin ? 54 : 36, s);
        } catch (e) {
          window.__fxe = String(e.stack).slice(0, 300);
        }
      };
      if (pri && s)
        try {
          const [x, y] = ecen(s);
          A4.i(s, x, y);
          if (fin) {
            const lon = sk && (sk.at || sk.k === 'aoeT' || (sk.k === 'zone' && !sk.self)) && c.x != null,
              X = lon ? c.x : x,
              Y = lon ? c.y - 14 : y;
            if (lon) eFlare(x, y, 22, PRE[id.slice(0, 2)], { life: 260 });
            eFlare(X, Y, 60, PRE[id.slice(0, 2)], { life: 420 });
            eShock(X, Y + 16, 90, PRE[id.slice(0, 2)], { w: 9, life: 620 });
          }
        } catch (e) {
          window.__fxe = String(e.stack).slice(0, 300);
        }
      return o.call(
        this,
        s,
        t,
        c,
        hit && (pri || (zona && now - (o._z || 0) > 700 && (o._z = now)))
          ? (...a) => {
              if (!ult++) marca();
              return hit(...a);
            }
          : hit,
        sk,
      );
    };
  }
}

export { feixe4, LUZ4, lum, aura4, corte4, coluna4, fumo4, bola4, clarao4, chama4, NOVO4 };
export function $set_chama4(v) {
  return (chama4 = v);
}
export function $set_clarao4(v) {
  return (clarao4 = v);
}
export function $set_bola4(v) {
  return (bola4 = v);
}
export function $set_fumo4(v) {
  return (fumo4 = v);
}
export function $set_corte4(v) {
  return (corte4 = v);
}
export function $set_coluna4(v) {
  return (coluna4 = v);
}
export function $set_aura4(v) {
  return (aura4 = v);
}
