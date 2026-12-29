import '../magias/acabamento.js'; // ordem de carga
import { cola } from '../desenho/carimbos.js';
import { CH } from '../../servicos/conta.js';
import { A } from '../../core/estado.js';
import { oficina, oficinaFora, OFI, ofiPede } from '../personagem/oficina.js';
import {
  PAL3,
  $set_stamp,
  stamp,
  $set_shot,
  shot,
  $set_big,
  big,
  f3,
  hsh,
  $set_bolt3,
  o3pal,
  $set_shock,
  clamp01,
  $set_crescent,
} from './pecas.js';
import { FXB } from '../../dados/efeitos/atlas-fluido.js';
import { $set_eSpr, eSpr } from './pecas-folhas.js';
import {
  LUZ4,
  lum,
  aura4,
  corte4,
  coluna4,
  fumo4,
  bola4,
  clarao4,
  chama4,
  NOVO4,
  $set_aura4,
  $set_coluna4,
  $set_corte4,
  $set_fumo4,
  $set_bola4,
  $set_clarao4,
  $set_chama4,
} from '../magias/acabamento.js';
import { gq, GFX } from '../desenho/quadro.js';
import { SCREEN } from '../../interface/base.js';
import { OL } from '../../rede/online.js';
/* =====================================================================
   EFEITOS v45 — folhas novas (assets/fx/efeitos45.webp), feitas com
   simulação de fluido e desenho quadro a quadro. As 240 habilidades usam
   estas peças, então todas mudam juntas:
     · 9 tons por cor (sombra, contorno, miolo quase branco) em vez de 4
     · contorno firme e halo de luz já pronto dentro do desenho
     · cada efeito é UM desenho por quadro (antes eram dezenas de brilhos)
   MAIOR = quanto as magias cresceram. Só o visual: a área do dano é a mesma.
   ===================================================================== */
const MAIOR = 1.32,
  T5 = new Map();
let T5N = 0,
  T5B = 0;
const T5LIM = () => (GFX.lvl === 'alta' ? 110e6 : 64e6); // memória máxima das folhas pintadas
function lut5(pal) {
  const h = c => {
      const n = parseInt(c.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    p = (PAL3[pal] || PAL3.arcano).map(h),
    md = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const S = [
      p[0].map((v, i) => v * 0.3 + [6, 2, 18][i]),
      p[0],
      md(p[0], p[1]),
      p[1],
      md(p[1], p[2]),
      p[2],
      md(p[2], p[3]),
      p[3],
      p[3].map(v => v * 0.4 + 153),
    ],
    X = [0, 0.13, 0.26, 0.4, 0.54, 0.68, 0.8, 0.9, 1.001],
    L = new Uint32Array(256);
  for (let i = 0, k = 0; i < 256; i++) {
    const u = i / 255;
    while (u > X[k + 1]) k++;
    const f = (u - X[k]) / (X[k + 1] - X[k]),
      c = j => Math.max(0, Math.min(255, S[k][j] + (S[k + 1][j] - S[k][j]) * f)) | 0;
    L[i] = c(0) | (c(1) << 8) | (c(2) << 16);
  }
  return L;
}
function folha5(n, pal) {
  const key = n + '|' + pal;
  let c = T5.get(key);
  if (c) {
    c._u = ++T5N;
    return c;
  }
  if (!A.fx5) return null;
  if (oficina()) {
    preparaFx(n, pal, 1);
    return null;
  } // chega em poucos centésimos: a magia não trava o jogo
  const [x, y, w, h, q, por] = FXB[n],
    lin = Math.ceil(q / por),
    W = por * (w + 1),
    H = lin * (h + 1);
  c = document.createElement('canvas');
  c.width = Math.min(W, q * (w + 1));
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(A.fx5, x, y, c.width, H, 0, 0, c.width, H);
  const d = g.getImageData(0, 0, c.width, H),
    u = new Uint32Array(d.data.buffer),
    L = lut5(pal);
  for (let i = 0; i < u.length; i++) {
    const v = u[i];
    if (v >>> 24) u[i] = (v & 0xff000000) | L[v & 255];
  }
  const o = document.createElement('canvas');
  o.width = c.width;
  o.height = H;
  o.getContext('2d').putImageData(d, 0, 0);
  o._u = ++T5N;
  o._b = c.width * H * 4;
  T5B += o._b;
  T5.set(key, o);
  if (T5B > T5LIM())
    for (const [k, v] of [...T5].sort((a, b) => a[1]._u - b[1]._u)) {
      if (T5B <= T5LIM() * 0.8 || v === o) break;
      T5.delete(k);
      T5B -= v._b;
    }
  return o;
}
/* desenha o quadro f da folha n; (ax, ay) = ponto de apoio dentro do quadro, em pixels da folha */
function q5(g, n, pal, f, x, y, zx, zy, ax, ay) {
  const c = folha5(n, pal);
  if (!c) return;
  const [, , w, h, q, por] = FXB[n],
    i = ((Math.floor(f) % q) + q) % q;
  cola(g, c, (i % por) * (w + 1), ((i / por) | 0) * (h + 1), w, h, x - ax * zx, y - ay * zy, w * zx, h * zy);
}
const uma = (n, k) => Math.min(FXB[n][4] - 1, k * FXB[n][4]),
  some5 = (k, d = 0.8) => (k > d ? Math.max(0, (1 - k) / (1 - d)) : 1);
function com5(g, a, fn) {
  const a0 = g.globalAlpha;
  g.globalAlpha = a0 * Math.max(0, Math.min(1, a));
  fn();
  g.globalAlpha = a0;
}
/* ---------- peças ---------- */
$set_chama4(function (g, pal, x, y, h, w, t, sd, a = 1) {
  const z = (h / 104) * MAIOR,
    zx = Math.max(z * 0.8, (w / 58) * MAIOR);
  com5(g, a, () => {
    if (((sd * 10) | 0) % 2) {
      g.save();
      g.translate(x, 0);
      g.scale(-1, 1);
      q5(g, 'chama', pal, t / 58 + sd * 16, 0, y, zx, z, 48, 118);
      g.restore();
    } else q5(g, 'chama', pal, t / 58 + sd * 16, x, y, zx, z, 48, 118);
  });
});
$set_clarao4(function (g, pal, x, y, R, k, rot = 0) {
  const z = Math.min(1.25, (R * 3.3 * MAIOR) / 184);
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  q5(g, 'impacto', pal, uma('impacto', k), 0, 0, z, z, 92, 92);
  g.restore();
});
$set_bola4(function (g, pal, x, y, R, k) {
  const z = (R * 3.3 * MAIOR) / 208;
  q5(g, 'explosao', pal, uma('explosao', k), x, y, z, z, 104, 118);
});
$set_fumo4(function (g, pal, x, y, R, k, a) {
  const po = pal === 'poeira' || (pal[0] === 'f' && pal !== 'fogo' && pal !== 'furia'),
    z = (R * (po ? 2.5 : 3) * MAIOR) / 176;
  a *= po ? 0.5 : 0.72;
  com5(g, a, () => q5(g, 'fumaca', pal, uma('fumaca', k), x, y, z, z, 88, 116));
});
$set_corte4(function (g, pal, x, y, R, k, ang, vira, flat = 1) {
  const z = (R / 96) * 1.1 * (1 + (MAIOR - 1) * 0.7);
  g.save();
  g.translate(x, y);
  if (flat < 1) g.scale(1, flat);
  g.rotate(ang);
  if (vira) g.scale(1, -1);
  q5(g, 'corte', pal, uma('corte', k), 0, 0, z, z, 104, 104);
  g.restore();
});
$set_coluna4(function (g, pal, x, y, w, h, k) {
  const zy = (h / 214) * MAIOR,
    zx = Math.max(zy * 0.55, (w / 44) * MAIOR);
  q5(g, 'coluna', pal, uma('coluna', k), x, y, zx, zy, 64, 243);
});
$set_aura4(function (g, pal, x, y, H, t, a = 1) {
  const z = (H / 118) * MAIOR;
  com5(g, a * 0.95, () => q5(g, 'aura', pal, t / 62, x, y, z, z, 68, 153));
});
$set_crescent(function (g, x, y, r, a0, sweep, k, p) {
  const pal = o3pal(p) || 'arcano';
  corte4(g, pal, x, y, r, clamp01(k), a0 + Math.PI, sweep < 0, arguments[9] ?? 1);
  if (Math.abs(sweep) > 3.6) corte4(g, pal, x, y, r * 0.98, clamp01(k), a0, sweep < 0, arguments[9] ?? 1);
});
$set_shock(function (g, x, y, r, k, p, w = 5, flat = 0.5) {
  const pal = o3pal(p) || 'arcano',
    z = ((r * 1.12) / 104) * (1 + (MAIOR - 1) * 0.5);
  com5(g, Math.min(1, 0.5 + w * 0.1), () => q5(g, 'anel', pal, uma('anel', k), x, y, z, z * flat, 112, 112));
});
$set_bolt3(function (g, x1, y1, x2, y2, seed, p, w = 3, jag = 9) {
  const D = Math.hypot(x2 - x1, y2 - y1),
    n = Math.max(4, Math.round(D / 13)),
    a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2,
    L = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      j = i && i < n ? (hsh(seed + i * 3.1) - 0.5) * 2 * jag * MAIOR : 0;
    L.push([x1 + (x2 - x1) * u + Math.cos(a) * j, y1 + (y2 - y1) * u + Math.sin(a) * j]);
  }
  const B = [];
  for (let i = 1; i < n; i++)
    if (hsh(seed + i * 1.7) > 0.55) {
      const q = Math.atan2(y2 - y1, x2 - x1) + (hsh(seed + i) - 0.5) * 2.4,
        m = 12 + hsh(seed + i * 2) * 24,
        X = L[i][0],
        Y = L[i][1];
      B.push([
        [X, Y],
        [X + Math.cos(q) * m * 0.45 + 4, Y + Math.sin(q) * m * 0.45 - 4],
        [X + Math.cos(q) * m, Y + Math.sin(q) * m],
      ]);
    }
  const tr = P0 => {
    g.beginPath();
    g.moveTo(P0[0][0], P0[0][1]);
    for (let i = 1; i < P0.length; i++) g.lineTo(P0[i][0], P0[i][1]);
    g.stroke();
  };
  g.lineJoin = 'round';
  g.lineCap = 'round';
  w *= MAIOR;
  const a0 = g.globalAlpha;
  for (const [m, c, al] of [
    [w * 3.6 + 8, p[1], 0.22],
    [w + 4.4, p[0], 0.9],
    [w + 2, p[1], 1],
    [w * 0.8, p[2], 1],
    [w * 0.4, p[3], 1],
  ]) {
    g.globalAlpha = a0 * al;
    g.strokeStyle = c;
    g.lineWidth = m;
    tr(L);
    if (m < 30) {
      g.lineWidth = m * 0.5;
      for (const b of B) tr(b);
    }
  }
  g.globalAlpha = a0;
  return L;
});
const pe5 = (y, h, o) => y + h * (o.s ?? 1) * (1 - (o.ay ?? 0.5)),
  z5 = (o, b, w) => ((o.s ?? 1) * b * MAIOR) / w;
Object.assign(NOVO4, {
  chama: (g, pal, k, x, y, o, f) =>
    chama4(
      g,
      pal,
      x,
      pe5(y, 72, o) - 3,
      70 * (o.s ?? 1) * (o.sy ?? 1),
      30 * Math.sqrt(o.s ?? 1),
      f * 62,
      (Math.abs(Math.round(x * 3.7 + y * 1.3)) % 97) / 97,
      1,
    ),
  impacto: (g, pal, k, x, y, o) => clarao4(g, pal, x, y, 40 * (o.s ?? 1), k, o.rot || 0),
  explosao: (g, pal, k, x, y, o) => bola4(g, pal, x, y - 4, 44 * (o.s ?? 1), k),
  fumaca: (g, pal, k, x, y, o) => fumo4(g, pal, x, y, 42 * (o.s ?? 1), k, some5(k)),
  coluna: (g, pal, k, x, y, o) => coluna4(g, pal, x, y, 30 * (o.sx ?? 1), 178 * (o.sy ?? 1), k),
  corte: (g, pal, k, x, y, o) => corte4(g, pal, x, y, 46 * (o.s ?? 1), k, o.rot || 0, !!o.vira),
  aura: (g, pal, k, x, y, o, f) =>
    aura4(g, pal, x, y + 34 * (o.s ?? 1) * (o.ay > 0.7 ? 0 : 1), 92 * (o.s ?? 1), f * 60, 1),
  cupula: (g, pal, k, x, y, o, f) => {
    const z = (78 * (o.s ?? 1) * MAIOR) / 152;
    q5(g, 'cupula', pal, f * 0.9, x, y - 2, z, z, 76, 80);
  },
  orbe: (g, pal, k, x, y, o, f) => {
    const z = (72 * (o.s ?? 1) * MAIOR) / 88;
    q5(g, 'orbe', pal, f * 0.9, x, y, z, z, 44, 44);
  },
  vortice: (g, pal, k, x, y, o, f) => {
    const z = (128 * (o.s ?? 1) * MAIOR) / 160;
    q5(g, 'vortice', pal, f * 0.9, x, pe5(y, 136, o) - 2, z, z, 80, 180);
  },
  raio: (g, pal, k, x, y, o, f) => {
    const z = (178 * (o.s ?? 1) * MAIOR) / 222;
    q5(g, 'raio', pal, uma('raio', k), x, pe5(y, 176, o) - 6, z, z, 72, 219);
  },
  meteoro: (g, pal, k, x, y, o, f) => {
    const z = (34 * (o.s ?? 1) * MAIOR) / 50;
    g.save();
    g.translate(x, y);
    if (o.rot) g.rotate(o.rot);
    q5(g, 'meteoro', pal, f * 0.9, 0, 0, z, z, 144, 40);
    g.restore();
  },
  gelo: (g, pal, k, x, y, o) => {
    const z = z5(o, 132, 184);
    q5(g, 'gelo', pal, uma('gelo', k), x, pe5(y, 96, o) - 9 * (o.s ?? 1), z, z, 92, 143);
  },
  pedra: (g, pal, k, x, y, o) => {
    const z = z5(o, 128, 184);
    q5(g, 'pedra', pal, uma('pedra', k), x, pe5(y, 96, o) - 9 * (o.s ?? 1), z, z, 92, 143);
  },
  agua: (g, pal, k, x, y, o) => {
    const z = z5(o, 150, 184);
    q5(g, 'agua', pal, uma('agua', k), x, pe5(y, 88, o) - 9 * (o.s ?? 1), z, z, 92, 122);
  },
  sangue: (g, pal, k, x, y, o) => {
    const z = z5(o, 150, 184);
    q5(g, 'sangue', 'sangue', uma('sangue', k), x, pe5(y, 96, o) - 26 * (o.s ?? 1), z, z, 92, 112);
  },
  gosma: (g, pal, k, x, y, o) => {
    const z = z5(o, 150, 184);
    q5(g, 'gosma', pal, uma('gosma', k), x, pe5(y, 88, o) - 9 * (o.s ?? 1), z, z, 92, 122);
  },
});
/* luz que a magia joga no chão: um desenho só, por baixo de todo mundo */
{
  const LUZ = { explosao: 3.6, coluna: 3, raio: 3.4, impacto: 2.4, gelo: 2.6, orbe: 0 },
    e0 = eSpr;
  $set_eSpr(function (n, x, y, pal, o = {}) {
    const r = LUZ[n];
    if (r && gq().glow && typeof x === 'number' && typeof y === 'number') {
      const R = 40 * (o.s ?? o.sx ?? 1) * r,
        Y = n === 'explosao' || n === 'impacto' ? y + 14 : y;
      f3(
        560,
        (g, k) => lum(g, LUZ4.frio(PAL3[pal] ? pal : 'arcano'), x, Y, R * 2, R, 0.85 * (1 - k) * Math.min(1, k * 9)),
        { delay: o.delay, ground: 1 },
      );
    }
    return e0(n, x, y, pal, o);
  });
}
/* desenhos gigantes e projéteis também crescem */
{
  const b0 = big;
  $set_big(function (n, g, pal, x, y, s, rot, t, a) {
    return b0(n, g, pal, x, y, s * 1.2, rot, t, a);
  });
  const s0 = shot;
  $set_shot(function (s, t, o, fim) {
    const h = o.head;
    return s0(
      s,
      t,
      h
        ? {
            ...o,
            head: (g, x, y, ...r) => {
              g.save();
              g.translate(x, y);
              g.scale(1.25, 1.25);
              g.translate(-x, -y);
              h(g, x, y, ...r);
              g.restore();
            },
          }
        : o,
      fim,
    );
  });
  const st = stamp;
  $set_stamp(function (g, n, pal, x, y, sc = 1, rot = 0, a = 1) {
    return st(g, n, pal, x, y, sc * 1.2, rot, a);
  });
}
/* deixa prontas, aos poucos, as folhas da especialização: a primeira magia não engasga */
let AQ5 = '';
/* pinta a folha na oficina (fora do jogo). Se a magia precisar dela antes, folha5 pinta na hora, como sempre */
const PED5 = new Set();
let FX5B = null;
function preparaFx(n, pal, ja = 0) {
  const key = n + '|' + pal;
  if (T5.has(key) || PED5.has(key) || !oficina()) return Promise.resolve();
  PED5.add(key);
  const [x, y, w, h, q, por] = FXB[n],
    W = Math.min(por * (w + 1), q * (w + 1)),
    H = Math.ceil(q / por) * (h + 1);
  FX5B = FX5B || fetch('assets/fx/efeitos45.webp?v=45').then(r => r.blob());
  return FX5B.then(b => ofiPede({ fx: 1, ja, b, x, y, w: W, h: H, lut: lut5(pal) }))
    .then(([o]) => {
      if (T5.has(key)) {
        o.close();
        return;
      }
      o._u = ++T5N;
      o._b = W * H * 4;
      T5B += o._b;
      T5.set(key, o);
      limpaT5(o);
    })
    .catch(() => {
      FX5B = null;
      OFI.falha = (OFI.falha || 0) + 1;
      if (OFI.falha > 3) oficinaFora();
    })
    .finally(() => PED5.delete(key));
}
/* solta as folhas menos usadas quando passa do limite de memória (na v50 isto faltava e a memória só crescia) */
function limpaT5(o) {
  if (T5B > T5LIM())
    for (const [k, v] of [...T5].sort((a, b) => a[1]._u - b[1]._u)) {
      if (T5B <= T5LIM() * 0.8 || v === o) break;
      T5.delete(k);
      T5B -= v._b;
      if (v.close) v.close();
    }
}
/* deixa prontas as cores do oponente durante a contagem */
async function aqueceEsp(pal) {
  if (!A.fx5 || AQ5V.has(pal) || !oficina()) return;
  AQ5V.add(pal);
  for (const n of Object.keys(FXB)) if (!['meteoro', 'gosma', 'agua'].includes(n)) await preparaFx(n, pal, 1);
}
let AQ5B = 0;
async function aquece5() {
  if (!A.fx5 || !CH || SCREEN !== 'game' || AQ5B) return;
  const raro = ['meteoro', 'vortice', 'gosma', 'agua', 'sangue', 'pedra', 'gelo', 'cupula'],
    todos = Object.keys(FXB).filter(n => !raro.includes(n));
  let pal = null;
  if (AQ5 !== CH.spec) pal = AQ5 = CH.spec;
  else if (typeof OL !== 'undefined' && T5B < T5LIM() * 0.55)
    for (const e of OL.rp.values())
      if (PAL3[e.spec] && !AQ5V.has(e.spec)) {
        pal = e.spec;
        break;
      } // quem está por perto também vai soltar magia
  if (!pal || !PAL3[pal]) return;
  AQ5V.add(pal);
  AQ5B = 1;
  try {
    for (const n of todos)
      if (oficina()) await preparaFx(n, pal);
      else {
        folha5(n, pal);
        await new Promise(r => setTimeout(r, 140));
      }
  } finally {
    AQ5B = 0;
  }
}
const AQ5V = new Set();
setInterval(aquece5, 1500);

export { lut5, com5, aqueceEsp };
