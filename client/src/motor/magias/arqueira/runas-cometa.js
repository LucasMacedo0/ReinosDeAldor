import './precisao-tempestade.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { ecen, efeet, flash, shake } from '../../efeitos/particulas.js';
import {
  eShock,
  glow3,
  eo,
  f3,
  PAL3,
  TAU,
  eColumn,
  eFlare,
  poly,
  eFly,
  nq,
  eCrack,
  boom,
  stamp,
  disc,
  oval,
  eSpikes,
  eCut,
  eFlames,
  bolt3,
  hsh,
} from '../../efeitos/pecas.js';
import { eSpr } from '../../efeitos/pecas-folhas.js';
import { SKFX } from '../receitas.js';
import { flechaG, arcoE, fitaF } from './base.js';
import { escuro } from './precisao-tempestade.js';
/* =====================================================================
   ARQUEIRA v62 — tiros com cara de grande: círculo de runas na frente do
   arco, flecha-cometa com asas de luz e um final próprio de cada caminho
   (precisão = luz e penas, tempestade = raio, selvagem = espinhos).
   Entram dentro de arcoE, cabF e impF (skfx3.js), então valem para todas
   as habilidades. leve: 1 desliga (ataque básico).
   ===================================================================== */
/* cauda de cometa: véu largo, dois fios em hélice e uma onda em V na ponta */
function cometa62(g, x, y, a, t, p, tr, L) {
  const z = L / 30,
    co = Math.cos(a),
    si = Math.sin(a),
    al = g.globalAlpha;
  fitaF(g, tr, p, 34 * z, 2.5, t);
  for (const s of [-1, 1])
    for (const [w, c, q] of [
      [7, p[1], 0.35],
      [2.2, p[3], 0.95],
    ]) {
      g.globalAlpha = al * q;
      g.strokeStyle = c;
      g.lineWidth = w * z;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x + co * 20 * z, y + si * 20 * z);
      const d = 30 * z,
        e = (13 + 3 * Math.sin(t / 40)) * z * s;
      g.quadraticCurveTo(
        x + co * 10 * z - si * e,
        y + si * 10 * z + co * e,
        x - co * d - si * e * 1.5,
        y - si * d + co * e * 1.5,
      );
      g.stroke();
    }
  g.globalAlpha = al;
  const n = tr.length;
  for (let i = 1; i < n; i += 2) {
    const u = i / n,
      q = Math.sin(i * 1.3 + t / 38) * 13 * z * (1 - u * 0.6);
    disc(g, tr[i][0] - si * q, tr[i][1] + co * q, 2.6 * u * z + 0.5, p[3]);
  }
  glow3(x, y, 50 * z, p[1], 0.8);
  glow3(x + co * 14 * z, y + si * 14 * z, 20 * z, p[3], 0.8);
}
/* círculo de runas em pé na frente do arco: abre, gira e estoura quando a flecha passa */
function runa62(s, t, pal, T0, o) {
  const p = PAL3[pal],
    R = 22 * Math.min(1.7, (o.w || 1) * (o.carga ? 1.25 : 1)),
    T1 = 260,
    pt = pal === 'tempestade' ? 3 : pal === 'precisao' ? 4 : 5;
  f3(T0 + T1, (g, k, tm) => {
    const [x0, y0] = ecen(s),
      [tx, ty] = t ? ecen(t) : [x0 + (s.dir === 2 ? -9 : 9), y0],
      a = Math.atan2(ty - y0, tx - x0),
      sai = tm > T0 ? (tm - T0) / T1 : 0,
      r = R * (sai ? 1 + eo(sai) * 0.9 : eo(Math.min(1, tm / Math.max(60, T0 * 0.7)))),
      al = sai ? 1 - sai : 1;
    g.save();
    g.translate(x0 + Math.cos(a) * 32, y0 + Math.sin(a) * 32 - 2);
    g.rotate(a);
    g.scale(0.42, 1);
    const gi = tm / 260;
    for (const [q, w, c] of [
      [1, 5, p[0]],
      [1, 2.6, p[2]],
      [0.74, 1.8, p[1]],
    ]) {
      g.globalAlpha = al;
      oval(g, 0, 0, r * q, r * q, c, w);
    }
    g.strokeStyle = p[3];
    g.lineWidth = 1.8;
    for (const v of [0, Math.PI / pt]) {
      g.beginPath();
      for (let i = 0; i <= pt; i++) {
        const z = gi * (v ? -1 : 1) + v + (i * TAU) / pt;
        g[i ? 'lineTo' : 'moveTo'](Math.cos(z) * r * 0.74, Math.sin(z) * r * 0.74);
      }
      g.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const z = -gi + (i * TAU) / 8;
      g.fillStyle = p[3];
      g.save();
      g.rotate(z);
      g.fillRect(r * 0.8, -2, r * 0.14, 4);
      g.restore();
    }
    g.restore();
    glow3(x0 + Math.cos(a) * 32, y0 + Math.sin(a) * 32, r * 1.9, p[1], 0.55 * al);
  });
}
/* o final de cada caminho */
function fim62(x, y, a, pal, b = 1) {
  const p = PAL3[pal],
    Y = y + 16,
    z = Math.min(1.5, 0.75 + b * 0.3);
  eFlare(x, y, 58 * z, pal, { life: 320, rot: 0 });
  eShock(x, Y, 44 * z, pal, { w: 7, delay: 60 });
  /* raios de luz que atravessam o alvo na direção do tiro */
  f3(260, (g, k) => {
    for (const [w, l, c, q] of [
      [15, 74, p[1], 0.35],
      [7, 92, p[2], 0.6],
      [2.4, 110, p[3], 1],
    ]) {
      g.globalAlpha = (1 - k) * q;
      g.strokeStyle = c;
      g.lineWidth = w * z * (1 - k);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - Math.cos(a) * l * 0.3 * z, y - Math.sin(a) * l * 0.3 * z);
      g.lineTo(x + Math.cos(a) * l * z * eo(k), y + Math.sin(a) * l * z * eo(k));
      g.stroke();
    }
  });
  if (pal === 'precisao') {
    if (b > 1.25) eColumn(x, Y, 20 * z, 150 * z, pal, { life: 520 });
    eFly(x, y, nq(7), 'pena', pal, { v: 80 * z, life: 850, g: 60 });
    estrela62(x, Y, 34 * z, pal, 560);
  } else if (pal === 'tempestade') {
    eSpr('raio', x, Y + 4, pal, { ay: 0.93, s: 0.62 * z, ms: 40, luz: 60 });
    f3(300, (g, k, t) => {
      const f = Math.floor(t / 50);
      g.globalAlpha = 1 - k;
      for (let i = 0; i < 5; i++) {
        const q = hsh(f + i * 3) * TAU,
          r = (30 + 22 * hsh(f * 2 + i)) * z;
        bolt3(g, x, y, x + Math.cos(q) * r, y + Math.sin(q) * r * 0.8, f + i, p, 2, 8);
      }
    });
  } else if (pal === 'sombria') eCrack(x, Y, 34 * z, pal, { life: 700 });
  else if (pal === 'fogo') eFlames(x, Y, 26 * z, 7, pal, { ring: 1, h: 30, life: 620 });
  else if (pal === 'sangue') {
    eCut(x, y, 38 * z, a - 1.2, 3, pal, { w: 13 });
    eFly(x, y, nq(8), 'gota', pal, { v: 90 * z, g: 240, spin: 0, life: 700 });
  } else {
    eSpikes(x, Y, 24 * z, 7, 'osso', pal === 'praga' ? 'praga' : 'selvagem', { h: 26 * z, life: 620 });
    f3(620, (g, k, t) => {
      for (let i = 0; i < 9; i++) {
        const q = (i / 9) * TAU + k * 6,
          r = 44 * z * eo(k);
        g.globalAlpha = (1 - k) * 1.4;
        stamp(g, 'folha', 'selvagem', x + Math.cos(q) * r, y + Math.sin(q) * r * 0.6 - k * 22, 1.3, q * 2 + t / 90);
      }
    });
  }
}
/* estrela desenhada no chão */
function estrela62(x, y, R, pal, dur, n = 4) {
  const p = PAL3[pal];
  f3(
    dur,
    (g, k, t) => {
      const q = R * eo(Math.min(1, k * 4)),
        a = Math.min(1, (1 - k) * 2.4);
      g.globalAlpha = a;
      oval(g, x, y, q, q * 0.5, p[0], 4);
      oval(g, x, y, q, q * 0.5, p[2], 1.8);
      for (const v of [t / 500, -t / 700 + 0.4]) {
        g.strokeStyle = p[3];
        g.lineWidth = 1.6;
        g.beginPath();
        for (let i = 0; i <= n * 2; i++) {
          const z = v + (i * Math.PI) / n,
            r = i % 2 ? q * 0.42 : q * 0.96;
          g[i ? 'lineTo' : 'moveTo'](x + Math.cos(z) * r, y + Math.sin(z) * r * 0.5);
        }
        g.stroke();
      }
      glow3(x, y, q * 1.6, p[1], 0.5 * a);
    },
    { ground: 1 },
  );
}
/* ---------- habilidade nova: Constelação da Caçadora ---------- */
const CONST62 = [
  [-1, -0.35],
  [-0.55, -1],
  [0.1, -0.7],
  [0.75, -1.05],
  [1.05, -0.2],
  [0.55, 0.55],
  [-0.6, 0.5],
];
SKFX.ap7 = (s, t, c, hit, sk) => {
  const pal = 'precisao',
    p = PAL3[pal],
    R = sk.rad * T * 1.15,
    M = 560,
    V = 170,
    x = c.x,
    y = c.y - 34,
    eu = s === P;
  arcoE(s, t, pal, { t: 220, carga: 1, r: 26, w: 1.3 });
  if (eu || t === P) escuro(M + 620, '#0a0820', 0.55);
  estrela62(x, c.y, R, pal, M + 500, 7);
  /* uma flecha de luz sobe do arco e vira as estrelas */
  {
    const [sx, sy] = ecen(s);
    f3(
      300,
      (g, k) => {
        const e = eo(k),
          X = sx + (x - sx) * e,
          Y = sy + (y - 90 - sy) * e - Math.sin(k * Math.PI) * 60;
        glow3(X, Y, 40, p[1], 1 - k * 0.5);
        disc(g, X, Y, 5, p[3]);
        stamp(g, 'estrela', pal, X, Y, 2.4, k * 8);
      },
      { delay: 200 },
    );
  }
  const E = CONST62.map(([a, b]) => [x + a * R, y + b * R * 0.8]);
  f3(M + V, (g, k, tm) => {
    const tiro = tm > M ? (tm - M) / V : 0,
      n = Math.min(7, Math.max(0, (tm - 120) / 50));
    g.lineCap = 'round';
    for (const [w, q, al] of [
      [8, p[1], 0.3],
      [2.4, p[3], 0.95],
    ]) {
      g.strokeStyle = q;
      g.lineWidth = w;
      g.globalAlpha = al * (1 - tiro);
      g.beginPath();
      for (let i = 0; i < Math.floor(n) + (n >= 7 ? 1 : 0); i++) {
        const e = E[i % 7];
        g[i ? 'lineTo' : 'moveTo'](e[0], e[1]);
      }
      g.stroke();
    }
    E.forEach(([X, Y], i) => {
      const v = n - i;
      if (v <= 0) return;
      const pop = v < 1 ? 1.9 - v * 0.9 : 1 + 0.12 * Math.sin(tm / 90 + i);
      g.globalAlpha = 1 - tiro;
      stamp(g, 'estrela', pal, X, Y, 3 * pop, tm / 500 + i);
      for (const z of [0, Math.PI / 2]) {
        g.strokeStyle = p[3];
        g.lineWidth = 1.6;
        const l = 17 * pop;
        g.beginPath();
        g.moveTo(X - Math.cos(z) * l, Y - Math.sin(z) * l);
        g.lineTo(X + Math.cos(z) * l, Y + Math.sin(z) * l);
        g.stroke();
      }
      glow3(X, Y, 34 * pop, p[1], 0.9 * (1 - tiro));
    });
    if (tm > M - 150) {
      const u = tiro * tiro;
      for (const [X, Y] of E) {
        const a = Math.atan2(y + 16 - Y, x - X),
          D = Math.hypot(y + 16 - Y, x - X) * u;
        if (tiro) {
          g.globalAlpha = 0.8;
          g.strokeStyle = p[2];
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X + Math.cos(a) * D, Y + Math.sin(a) * D);
          g.stroke();
        }
        g.globalAlpha = Math.min(1, (tm - M + 150) / 110);
        flechaG(g, X + Math.cos(a) * (D + 12), Y + Math.sin(a) * (D + 12), a, p, 30, { w: 1.15 });
      }
    }
  });
  setTimeout(() => {
    const Y = c.y - 16;
    boom(x, Y, pal, 'estrela', 'luz', 2.3);
    for (const r of [0, 0.78]) eFlare(x, Y, 104, pal, { life: 420, rot: r });
    for (let i = 0; i < 3; i++) eShock(x, c.y, R * (0.7 + i * 0.25), pal, { delay: i * 80, w: 9 });
    eCrack(x, c.y, R * 0.8, pal);
    eColumn(x, c.y, 54, 260, pal, { life: 640 });
    eFly(x, Y, nq(12), 'estrela', pal, { v: 130, life: 780 });
    if (eu) {
      shake(9);
      flash(p[2], 0.22);
    }
    hit && hit();
  }, M + V);
};
/* ---------- retoques de cada habilidade ---------- */
{
  const mais = (id, fn) => {
      const o = SKFX[id];
      if (!o) return;
      SKFX[id] = function (s, t, c, hit, sk) {
        try {
          fn(s, t, c || {}, sk);
        } catch (e) {
          console.warn(id, e);
        }
        return o.call(this, s, t, c, hit, sk);
      };
    },
    dur = (s, t, v) => {
      const [a, b] = ecen(s),
        [x, y] = ecen(t);
      return Math.hypot(x - a, y - b) / v;
    };
  mais('ap2', (s, t) =>
    setTimeout(
      () => {
        if (t.hp <= 0) return;
        const [x, y] = ecen(t),
          p = PAL3.vinganca;
        f3(420, (g, k) => {
          const q = 1 + k * 0.8;
          g.globalAlpha = (1 - k) * 1.3;
          g.strokeStyle = p[2];
          g.lineWidth = 3;
          for (const r of [20, 30]) {
            g.beginPath();
            g.arc(x, y - 8, r * q, 0, TAU);
            g.stroke();
          }
          for (let i = 0; i < 4; i++) {
            const z = (i * TAU) / 4 + Math.PI / 4;
            g.beginPath();
            g.moveTo(x + Math.cos(z) * 12 * q, y - 8 + Math.sin(z) * 12 * q);
            g.lineTo(x + Math.cos(z) * 46 * q, y - 8 + Math.sin(z) * 46 * q);
            g.stroke();
          }
        });
      },
      130 + dur(s, t, 0.95),
    ),
  );
  mais('ap3', (s, t, c) => {
    const { sx, sy, ex, ey, a } = c;
    for (let i = 1; i < 7; i++)
      setTimeout(
        () => {
          const x = sx + ((ex - sx) * i) / 6.5,
            y = sy + ((ey - sy) * i) / 6.5;
          eShock(x, y + 16, 26, 'precisao', { w: 4 });
          eFly(x, y, 2, 'pena', 'precisao', { v: 60, life: 700, g: 40 });
        },
        120 + i * 34,
      );
    f3(
      620,
      (g, k) => {
        const q = k < 0.2 ? k * 5 : 1 - (k - 0.2) / 0.8,
          p = PAL3.precisao;
        for (const [w, z] of [
          [30, 0.16],
          [14, 0.3],
        ]) {
          g.globalAlpha = q * z;
          g.strokeStyle = p[1];
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(sx, sy);
          g.lineTo(ex, ey);
          g.stroke();
        }
      },
      { delay: 120 },
    );
  });

  mais('ap8', (s, t) =>
    setTimeout(
      () => {
        if (t.hp <= 0) return;
        const [x, y] = efeet(t),
          p = PAL3.sangue;
        f3(
          900,
          (g, k, tm) => {
            for (let i = 0; i < 9; i++) {
              const z = (i / 9) * TAU + tm / 900,
                r = (i % 2 ? 26 : 38) * eo(Math.min(1, k * 3)),
                w = z + 0.34;
              g.globalAlpha = Math.min(1, (1 - k) * 2.2);
              poly(
                g,
                [
                  [x, y],
                  [x + Math.cos(z - 0.3) * r * 0.7, y + Math.sin(z - 0.3) * r * 0.35],
                  [x + Math.cos(z) * r, y + Math.sin(z) * r * 0.5],
                  [x + Math.cos(w) * r * 0.7, y + Math.sin(w) * r * 0.35],
                ],
                p[i % 2 ? 1 : 2],
              );
            }
            glow3(x, y, 50, p[1], 0.6 * (1 - k));
          },
          { ground: 1 },
        );
      },
      110 + dur(s, t, 0.8),
    ),
  );
  mais('at1', s => {
    const [x, y] = efeet(s);
    eShock(x, y, 40, 'tempestade', { w: 6 });
    eFlare(x, y - 16, 46, 'tempestade', { life: 260 });
  });
  mais('at6', (s, t, c) => eColumn(c.x, c.y, 48, 220, 'tempestade', { life: 600 }));
  mais('at3', (s, t, c, sk) => {
    if (c.start) return;
    const R = sk.rad * T,
      p = PAL3.tempestade;
    if (Math.random() < 0.6) {
      const a = Math.random() * TAU,
        r = R * 0.6 * Math.random();
      eSpr('raio', c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.5, 'tempestade', {
        ay: 0.93,
        s: 0.8,
        ms: 38,
        luz: 60,
      });
    }
  });
  mais('as8', (s, t, c) => {
    estrela62(c.x, c.y, 52, 'selvagem', 760, 5);
  });
  mais('as9', (s, t) => {
    const [x, y] = efeet(t);
    estrela62(x, y, 44, 'selvagem', 900, 6);
  });
}

/* v66: Investida Sagrada (Juramento) — rastro de asas de luz até o alvo e o martelo desce */
SKFX.tj6 = function (s, t, c, hit, sk) {
  const pal = 'juramento',
    p = PAL3[pal],
    [x1, y1] = ecen(t),
    [x0, y0] = (c && c.de) || ecen(s),
    a = Math.atan2(y1 - y0, x1 - x0),
    D = Math.max(20, Math.hypot(x1 - x0, y1 - y0)),
    n = 7;
  f3(420, (g, k) => {
    const u = eo(Math.min(1, k * 2.2)),
      al = Math.min(1, (1 - k) * 2);
    for (const [w, q, z] of [
      [30, p[0], 0.35],
      [16, p[1], 0.6],
      [5, p[3], 1],
    ]) {
      g.globalAlpha = al * z;
      g.strokeStyle = q;
      g.lineWidth = w * (1 - k * 0.6);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x0 + (x1 - x0) * Math.max(0, u - 0.8), y0 + (y1 - y0) * Math.max(0, u - 0.8));
      g.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u);
      g.stroke();
    }
    for (let i = 0; i < n; i++) {
      const v = i / n;
      if (v > u) continue;
      const X = x0 + (x1 - x0) * v,
        Y = y0 + (y1 - y0) * v - 6;
      g.globalAlpha = al * (0.35 + 0.65 * v);
      for (const d of [-1, 1])
        for (let j = 0; j < 3; j++) {
          const z = a + Math.PI + d * (0.5 + j * 0.38),
            l = 26 - j * 5;
          g.strokeStyle = p[j ? 2 : 3];
          g.lineWidth = 4 - j;
          g.beginPath();
          g.moveTo(X, Y);
          g.quadraticCurveTo(
            X + Math.cos(z) * l * 0.6,
            Y + Math.sin(z) * l * 0.6 - 6,
            X + Math.cos(z) * l,
            Y + Math.sin(z) * l,
          );
          g.stroke();
        }
    }
    glow3(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 60, p[1], 0.8 * al);
  });
  setTimeout(
    () => {
      eShock(x1, y1 + 16, 46, pal, { w: 8 });
      estrela62(x1, y1 + 16, 40, pal, 1500, 6);
      if (SKFX.tj1) SKFX.tj1(s, t, c, hit, sk);
      else hit && hit();
    },
    Math.min(220, D * 0.9),
  );
};

export { fim62, runa62, cometa62 };
