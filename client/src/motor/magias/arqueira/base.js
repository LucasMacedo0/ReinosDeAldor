import '../toques-especiais.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { CH } from '../../../servicos/conta.js';
import { P, now } from '../../../core/estado.js';
import { armaDe, ARM } from '../../personagem/armas.js';
import { ecen, shake, efeet, rnd } from '../../efeitos/particulas.js';
import {
  shot,
  PAL3,
  eFly,
  eSpikes,
  eCrack,
  boom,
  f3,
  eo,
  big,
  glow3,
  hsh,
  disc,
  oval,
  eShock,
  TAU,
  poly,
  HEAD,
  nq,
  stamp,
  eCut,
  eFlames,
  bolt3,
  eColumn,
  ei,
  eFlare,
  eSigil,
  o3pal,
} from '../../efeitos/pecas.js';
import { FXA } from '../../../dados/efeitos/atlas-base.js';
import { eSpr, put4, eCorre } from '../../efeitos/pecas-folhas.js';
import { BAS3, B3, PECA, SKFX, SPG } from '../receitas.js';
import { fim62, runa62, cometa62 } from './runas-cometa.js';
/* =====================================================================
   ARQUEIRA (v34) — as 30 habilidades redesenhadas: arco de energia que se
   abre, flechas grandes com rastro de luz, flechas que ficam cravadas e
   chuvas de verdade. Usa as peças de fx3.js e fx4.js.
   ===================================================================== */
/* fita de luz que vai afinando atrás da flecha */
function fitaF(g, tr, p, w, onda = 0, t = 0) {
  if (tr.length < 3) return;
  const n = tr.length,
    L = [],
    R = [];
  for (const [m, c, al] of [
    [1, p[1], 0.38],
    [0.55, p[2], 0.7],
    [0.2, p[3], 1],
  ]) {
    L.length = R.length = 0;
    for (let i = 0; i < n; i++) {
      const a = tr[Math.max(0, i - 1)],
        b = tr[Math.min(n - 1, i + 1)],
        an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2,
        u = i / (n - 1),
        q = (w * m * Math.pow(u, 1.3)) / 2,
        o = onda ? Math.sin(i * 0.9 + t / 45) * onda * (1 - u) : 0;
      L.push([tr[i][0] + Math.cos(an) * (q + o), tr[i][1] + Math.sin(an) * (q + o)]);
      R.push([tr[i][0] - Math.cos(an) * (q - o), tr[i][1] - Math.sin(an) * (q - o)]);
    }
    g.globalAlpha = al;
    poly(g, [...L, ...R.slice().reverse()], c);
  }
  g.globalAlpha = 1;
}
/* flecha inteira: haste, penas e ponta de lâmina */
function flechaG(g, x, y, a, p, L = 30, o = {}) {
  const w = o.w || 1;
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = p[0];
  g.fillRect(-L, -2 * w, L, 4 * w);
  g.fillStyle = o.haste || '#d9b27a';
  g.fillRect(-L, -1 * w, L, 2 * w);
  g.fillStyle = '#fff4d8';
  g.fillRect(-L, -1 * w, L, 0.7 * w);
  for (const s of [-1, 1]) {
    poly(
      g,
      [
        [-L - 3 * w, s * 6 * w],
        [-L + 8 * w, s * 6 * w],
        [-L + 13 * w, 0],
        [-L + 2 * w, 0],
      ],
      p[0],
    );
    poly(
      g,
      [
        [-L - 1.5 * w, s * 5 * w],
        [-L + 7.5 * w, s * 5 * w],
        [-L + 11.5 * w, s * 0.6],
        [-L + 2.4 * w, s * 0.6],
      ],
      s < 0 ? p[2] : p[1],
    );
  }
  poly(
    g,
    [
      [13 * w, 0],
      [-3 * w, -7 * w],
      [1 * w, 0],
      [-3 * w, 7 * w],
    ],
    p[0],
  );
  poly(
    g,
    [
      [11.5 * w, 0],
      [-1.6 * w, -5.4 * w],
      [1.6 * w, 0],
    ],
    p[3],
  );
  poly(
    g,
    [
      [11.5 * w, 0],
      [-1.6 * w, 5.4 * w],
      [1.6 * w, 0],
    ],
    p[2],
  );
  g.restore();
}
/* cabeça de projétil para shot(): flecha + fita + faíscas; gl = símbolo que se solta do rastro */
const cabF =
  (L = 30, o = {}) =>
  (g, x, y, a, t, p, tr) => {
    if (typeof cometa62 === 'function' && !o.leve) cometa62(g, x, y, a, t, p, tr, L);
    fitaF(g, tr, p, o.fita || 12, o.onda || 0, t);
    if (o.gl)
      tr.forEach((q, i) => {
        if (i % 3 === 1)
          stamp(
            g,
            o.gl,
            o3pal(p),
            q[0] + Math.sin(i * 2 + t / 60) * 6,
            q[1] + Math.cos(i * 1.7 + t / 70) * 6,
            0.9,
            t / 120 + i,
            i / tr.length,
          );
      });
    if (o.helice)
      for (const s of [0, Math.PI]) {
        g.strokeStyle = p[3];
        g.lineWidth = 1.5;
        g.globalAlpha = 0.8;
        g.beginPath();
        for (let i = 0; i < 12; i++) {
          const d = i * 4,
            q = Math.sin(i * 0.8 - t / 28 + s) * 6 * (i / 11);
          g[i ? 'lineTo' : 'moveTo'](x - Math.cos(a) * d - Math.sin(a) * q, y - Math.sin(a) * d + Math.cos(a) * q);
        }
        g.stroke();
        g.globalAlpha = 1;
      }
    flechaG(g, x, y, a, p, L, o);
    glow3(x, y, o.luz || 26, p[1], 0.6);
    glow3(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 12, p[3], 0.55);
  };
/* arco de energia nas mãos de quem atira: abre, puxa a corda e solta */
function arcoE(s, t, pal, o = {}) {
  const p = PAL3[pal],
    T0 = o.t || 150,
    R = o.r || 21,
    w = typeof armaDe === 'function' && ARM.im && armaDe(s),
    tem = w && w.cls === 'arqueira';
  let mi = null; // quem já tem um arco na mão mira com ele: nenhum outro arco aparece por cima
  if (tem) {
    const [x0, y0] = ecen(s),
      [tx, ty] = t ? ecen(t) : [x0 + [0, 0, -9, 9][s.dir | 0], y0 + [9, -9, 0, 0][s.dir | 0]];
    mi = s.mira = { a: Math.atan2(ty - y0, tx - x0), t0: now, T0, ate: now + T0 + 420 };
  }
  f3(T0 + 190, (g, k, tm) => {
    const [x0, y0] = ecen(s),
      [tx, ty] = t ? ecen(t) : [x0 + (s.dir === 2 ? -9 : 9), y0],
      a = Math.atan2(ty - y0, tx - x0),
      pux = tm < T0 ? eo(tm / T0) : Math.max(0, 1 - (tm - T0) / 40),
      al = tm > T0 ? 1 - (tm - T0) / 190 : Math.min(1, tm / 50),
      x = x0 + Math.cos(a) * 10,
      y = y0 + Math.sin(a) * 10 - 2;
    if (tem) {
      if (tm < T0) mi.a = a;
    } else {
      g.save();
      g.globalAlpha = al;
      g.translate(x, y);
      g.rotate(a);
      for (const [w, c] of [
        [6, p[0]],
        [4, p[1]],
        [1.6, p[3]],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(-5 - pux * 4, -R);
        g.quadraticCurveTo(12, -R * 0.55, 7, 0);
        g.quadraticCurveTo(12, R * 0.55, -5 - pux * 4, R);
        g.stroke();
      }
      const cx = -5 - pux * 13;
      g.strokeStyle = p[3];
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-5 - pux * 4, -R);
      g.lineTo(cx, 0);
      g.lineTo(-5 - pux * 4, R);
      g.stroke();
      g.restore();
    }
    if (tm < T0) {
      if (!tem) flechaG(g, x + Math.cos(a) * 12, y + Math.sin(a) * 12, a, p, 26, { w: o.w || 0.9 });
      if (o.carga)
        for (let i = 0; i < 8; i++) {
          const q = 1 - (((tm / T0) * 1.6 + i / 8) % 1),
            an = i * 2.4 + tm / 200;
          disc(g, x + Math.cos(an) * 40 * q, y + Math.sin(an) * 30 * q, 2.4 * (1 - q) + 1, p[2 + (i % 2)]);
        }
    }
    glow3(x, y, 34 + (o.carga ? 26 * pux : 0), p[1], 0.55 * al);
  });
  if (typeof runa62 === 'function' && !o.leve) runa62(s, t, pal, T0, o);
  setTimeout(() => {
    const [x, y] = ecen(s),
      [tx, ty] = t ? ecen(t) : [x + 9, y],
      a = Math.atan2(ty - y, tx - x);
    anelF(x + Math.cos(a) * 24, y + Math.sin(a) * 24, a, pal, (o.w || 1) * 15);
  }, T0);
  return T0;
}
/* anel de ar rompido, em perspectiva com a direção do tiro */
function anelF(x, y, a, pal, r = 16, d = 0) {
  const p = PAL3[pal];
  f3(
    230,
    (g, k) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.globalAlpha = 1 - k;
      const q = r * (0.35 + 0.9 * eo(k));
      oval(g, 0, 0, q * 0.34, q, p[1], 4 * (1 - k) + 1);
      oval(g, 0, 0, q * 0.34, q, p[3], 1.4);
      g.restore();
    },
    { delay: d },
  );
}
/* impacto: clarão, lascas para trás e a flecha cravada no chão ou no alvo */
function impF(x, y, a, pal, b = 1, o = {}) {
  if (typeof fim62 === 'function' && !o.leve) fim62(x, y, a, pal, b);
  const p = PAL3[pal];
  eSpr('impacto', x, y, pal, { s: 0.62 * b, ms: 36, rot: a, luz: 62 * b });
  eShock(x, y + 16, 30 * b, pal, { w: 5 });
  const L = Array.from({ length: nq(9 * b) }, () => [a + Math.PI + rnd(-1.1, 1.1), rnd(26, 62) * b, rnd(5, 13)]);
  f3(340, (g, k) => {
    for (const [q, v, n] of L) {
      const d = v * eo(k),
        X = x + Math.cos(q) * d,
        Y = y + Math.sin(q) * d * 0.8,
        z = n * (1 - k);
      g.strokeStyle = p[k > 0.5 ? 1 : 3];
      g.lineWidth = 2 * (1 - k) + 0.6;
      g.beginPath();
      g.moveTo(X, Y);
      g.lineTo(X + Math.cos(q) * z, Y + Math.sin(q) * z * 0.8);
      g.stroke();
    }
  });
  for (let i = 0; i < 2; i++) anelF(x, y, a, pal, 18 * b, i * 60);
  if (o.crava !== 0)
    f3(900, (g, k, t) => {
      const v = Math.sin(t / 22) * 0.1 * Math.max(0, 1 - k * 4);
      g.globalAlpha = k > 0.6 ? (1 - k) * 2.5 : 1;
      flechaG(g, x, y, a + v, p, 20, { w: 0.7 });
    });
}
/* tiro completo: arco, voo e impacto */
const tiroF =
  (o = {}) =>
  (s, t, c, hit, sk) => {
    const pal = o.pal || sk.tag,
      T0 = arcoE(s, t, pal, { t: o.puxa || 110, carga: o.carga, r: o.arco, w: o.w }),
      de = ecen(s);
    if (o.ini) o.ini(s, t, pal);
    setTimeout(
      () =>
        shot(
          s,
          t,
          {
            head: cabF(o.L || 30, o),
            pal,
            spd: o.spd || 0.8,
            arc: o.arc === 'rnd' ? rnd(-46, 46) : o.arc || 0,
            tail: o.tail || 12,
            sz: 10,
          },
          (x, y) => {
            const a = Math.atan2(y - de[1], x - de[0]);
            impF(x, y, a, pal, o.b || 1, o);
            if (o.st) boom(x, y, pal, o.gl || SPG[pal], o.st, (o.b || 1) * 0.9);
            o.fim && o.fim(x, y, pal, a, s, t, sk);
            hit && hit();
          },
        ),
      T0,
    );
  };
/* mira que fecha no alvo */
function miraF(t, pal, life = 420, r = 34) {
  const p = PAL3[pal];
  f3(life, (g, k, tm) => {
    const [x, y] = ecen(t),
      q = r - (r - 13) * eo(Math.min(1, k * 1.5)),
      a = tm / 260;
    g.globalAlpha = k > 0.8 ? (1 - k) * 5 : Math.min(1, k * 6);
    oval(g, x, y - 6, q, q, p[0], 4);
    oval(g, x, y - 6, q, q, p[2], 2);
    for (let i = 0; i < 4; i++) {
      const z = a + (i * Math.PI) / 2;
      g.strokeStyle = p[3];
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(x + Math.cos(z) * (q + 7), y - 6 + Math.sin(z) * (q + 7));
      g.lineTo(x + Math.cos(z) * (q - 5), y - 6 + Math.sin(z) * (q - 5));
      g.stroke();
    }
    disc(g, x, y - 6, 2, p[3]);
    glow3(x, y - 6, q * 1.8, p[1], 0.4);
  });
}
/* flecha que cai do céu e crava no chão */
function caiF(x, y, pal, d = 0, o = {}) {
  const p = PAL3[pal],
    T0 = o.t || 190,
    dx = o.dx ?? -52,
    H = o.h || 170,
    a = Math.atan2(H, -dx),
    L = o.L || 24,
    tr = [];
  f3(
    T0,
    (g, k) => {
      const X = x + dx * (1 - k),
        Y = y - H * (1 - k);
      tr.push([X, Y]);
      if (tr.length > 9) tr.shift();
      fitaF(g, tr, p, o.fita || 8);
      if (o.estrela) stamp(g, 'estrela', pal, X, Y, 1.9, k * 9);
      else flechaG(g, X, Y, a, p, L, { w: o.w || 0.85 });
      glow3(X, Y, 22, p[1], 0.5);
    },
    { delay: d },
  );
  setTimeout(() => {
    eShock(x, y + 2, o.r || 15, pal, { w: 4, life: 300 });
    eSpr('impacto', x, y - 2, pal, { s: o.s || 0.34, ms: 30, luz: 26 });
    if (o.estrela) eFly(x, y - 4, 4, 'estrela', pal, { v: 44, life: 420 });
  }, d + T0);
  if (!o.estrela)
    f3(
      620,
      (g, k, t) => {
        g.globalAlpha = k > 0.55 ? (1 - k) * 2.2 : 1;
        flechaG(g, x, y, a + Math.sin(t / 20) * 0.08 * Math.max(0, 1 - k * 5), p, L * 0.8, { w: (o.w || 0.85) * 0.9 });
      },
      { delay: d + T0 },
    );
}
const chaoF = (x, y, R, pal, gl, dur) => eSigil(x, y, R, gl, pal, { life: dur, n: 8 });
Object.assign(SKFX, {
  /* ---------- precisão: ouro, mira e luz ---------- */
  /* v63: três flechas em leque que se fecham no alvo; a do meio bate com o dano, as outras duas chegam juntas */
  ap1: (s, t, c, hit, sk) => {
    const pal = sk.tag,
      T0 = arcoE(s, t, pal, { t: 130, w: 1.15 }),
      de = ecen(s);
    [0, 1, -1].forEach((k, i) =>
      setTimeout(
        () => {
          if (k && t.hp <= 0) return;
          shot(
            s,
            t,
            {
              head: cabF(k ? 28 : 34, { fita: k ? 10 : 13, helice: k ? 0 : 1 }),
              pal,
              spd: 0.8,
              arc: k * 44,
              tail: 12,
              sz: 10,
            },
            (x, y) => {
              const a = Math.atan2(y - de[1], x - de[0]) + k * 0.5;
              impF(x + k * 5, y + k * 6, a, pal, k ? 0.8 : 1.15, k ? { leve: 1 } : {});
              if (!k) hit && hit();
            },
          );
        },
        T0 + (k ? 35 : 0),
      ),
    );
  },
  ap2: tiroF({
    L: 32,
    fita: 11,
    spd: 0.95,
    b: 1.35,
    ini: (s, t) => miraF(t, 'precisao'),
    fim: (x, y, pal) => {
      eFlare(x, y - 8, 52, pal, { life: 320, rot: 0 });
      eFlare(x, y - 8, 34, 'vinganca', { life: 420, rot: 0.78 });
    },
  }),
  ap3: (s, t, c, hit, sk) => {
    const pal = 'precisao',
      p = PAL3[pal],
      T0 = arcoE(s, t, pal, { t: 120, w: 1.2 }),
      { sx, sy, ex, ey, a } = c,
      D = Math.hypot(ex - sx, ey - sy),
      tr = [],
      L = D / 0.95;
    setTimeout(() => {
      f3(L, (g, k, tm) => {
        const x = sx + (ex - sx) * k,
          y = sy + (ey - sy) * k;
        tr.push([x, y]);
        if (tr.length > 18) tr.shift();
        cabF(44, { fita: 20, helice: 1, w: 1.35, luz: 40 })(g, x, y, a, tm, p, tr);
      });
      f3(L + 420, (g, k, tm) => {
        const u = Math.min(1, tm / L),
          q = tm > L ? 1 - (tm - L) / 420 : 1;
        g.globalAlpha = q * 0.75;
        g.strokeStyle = p[1];
        g.lineWidth = 5 * q;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + (ex - sx) * u, sy + (ey - sy) * u);
        g.stroke();
        g.strokeStyle = p[3];
        g.lineWidth = 1.6 * q;
        g.stroke();
      });
      for (let i = 1; i < 7; i++)
        anelF(sx + ((ex - sx) * i) / 6.5, sy + ((ey - sy) * i) / 6.5, a, pal, 22, (i * L) / 6.5);
      setTimeout(() => impF(ex, ey, a, pal, 1.1, { crava: 0 }), L);
    }, T0);
    hit && setTimeout(hit, T0 - 40);
  },
  ap4: s => {
    B3.aura({ pal: 'precisao', gl: 'olho', q: 6, sc: 1.5 })(s);
    const p = PAL3.precisao;
    f3(
      1150,
      (g, k, t) => {
        const [x, y] = efeet(s),
          q = 46 * eo(Math.min(1, k * 3)),
          a = Math.min(1, k * 5, (1 - k) * 3);
        g.globalAlpha = a;
        oval(g, x, y, q, q * 0.5, p[2], 2);
        for (let i = 0; i < 4; i++) {
          const z = t / 420 + (i * Math.PI) / 2;
          poly(
            g,
            [
              [x + Math.cos(z) * (q + 10), y + Math.sin(z) * (q + 10) * 0.5],
              [x + Math.cos(z + 0.14) * (q - 6), y + Math.sin(z + 0.14) * (q - 6) * 0.5],
              [x + Math.cos(z - 0.14) * (q - 6), y + Math.sin(z - 0.14) * (q - 6) * 0.5],
            ],
            p[3],
          );
        }
      },
      { ground: 1 },
    );
    f3(900, (g, k) => {
      const [x, y] = efeet(s);
      big(
        'fera',
        g,
        'precisao',
        x,
        y - 74 - k * 10,
        0.75 * eo(Math.min(1, k * 4)),
        0,
        k * 900,
        k > 0.6 ? (1 - k) * 2.4 : 0.95,
      );
    });
  },
  ap5: tiroF({
    L: 46,
    w: 1.5,
    fita: 26,
    spd: 1.05,
    puxa: 330,
    carga: 1,
    arco: 28,
    b: 1.8,
    helice: 1,
    luz: 46,
    tail: 16,
    st: 'luz',
    fim: (x, y) => {
      eCrack(x, y + 16, 46, 'precisao');
      shake(6);
    },
  }),
  ap6: s => {
    B3.aura({ pal: 'precisao', gl: 'estrela', q: 9, sc: 1.2 })(s);
    const [x, y] = efeet(s);
    eCorre('fenix', x, y - 46, 'precisao', { dist: 90, arco: 44, s: 0.85, life: 1000 });
    const p = PAL3.precisao;
    f3(900, (g, k, t) => {
      const [X, Y] = efeet(s),
        a = Math.min(1, k * 6, (1 - k) * 3),
        w = 25 * eo(Math.min(1, k * 4)),
        h = 12 * Math.min(1, k * 7),
        y0 = Y - 78;
      g.globalAlpha = a;
      g.fillStyle = p[0];
      g.beginPath();
      g.moveTo(X - w - 3, y0);
      g.quadraticCurveTo(X, y0 - h * 2.2, X + w + 3, y0);
      g.quadraticCurveTo(X, y0 + h * 2.2, X - w - 3, y0);
      g.fill();
      g.fillStyle = p[3];
      g.beginPath();
      g.moveTo(X - w, y0);
      g.quadraticCurveTo(X, y0 - h * 1.8, X + w, y0);
      g.quadraticCurveTo(X, y0 + h * 1.8, X - w, y0);
      g.fill();
      disc(g, X, y0, h * 0.8, p[1]);
      disc(g, X, y0, h * 0.38, '#1a1206');
      disc(g, X - h * 0.25, y0 - h * 0.25, h * 0.2, '#fff');
      glow3(X, y0, 60, p[1], 0.5 * a);
    });
  },
  ap7: (s, t, c, hit, sk) => {
    tiroF({ L: 28, fita: 11, arc: 30, b: 0.95, helice: 0 })(s, t, c, hit, sk);
    setTimeout(() => t.hp > 0 && tiroF({ L: 28, fita: 11, arc: -30, b: 1.1 })(s, t, c, null, sk), 80);
  },
  ap8: tiroF({
    pal: 'sangue',
    L: 30,
    fita: 13,
    gl: 'gota',
    b: 1.1,
    st: 'sangue',
    fim: (x, y) => {
      eCut(x, y, 30, -2.4, 2.8, 'sangue', { w: 11 });
      eCut(x, y, 26, 0.4, 2.6, 'sangue', { w: 9, delay: 110 });
      eFly(x, y, 8, 'gota', 'sangue', { v: 70, g: 220, spin: 0, life: 700 });
    },
  }),
  /* v64: Flecha do Amanhecer — lança de sol com duas flechas em espiral; o chão do caminho se abre em lâminas de luz e o sol nasce no fim */
  ap9: (s, t, c, hit, sk) => {
    const pal = 'precisao',
      p = PAL3[pal],
      T0 = arcoE(s, t, pal, { t: 200, carga: 1, r: 28, w: 1.3 }),
      { sx, sy, ex, ey, a } = c,
      D = Math.hypot(ex - sx, ey - sy),
      L = D / 0.62,
      tr = [[], [], []],
      co = Math.cos(a),
      si = Math.sin(a),
      N = 7;
    setTimeout(() => {
      f3(L, (g, k, tm) => {
        const x = sx + (ex - sx) * k,
          y = sy + (ey - sy) * k - 6;
        for (const e of [1, -1, 0]) {
          const q = Math.sin(tm / 46) * 24 * e,
            z = e ? -10 : 0,
            X = x - si * q + co * z,
            Y = y + co * q + si * z,
            R = tr[e + 1];
          R.push([X, Y]);
          if (R.length > (e ? 14 : 18)) R.shift();
          fitaF(g, R, p, e ? 9 : 26, 5, tm);
          flechaG(g, X, Y, a, p, e ? 26 : 62, { w: e ? 1 : 2.1 });
        }
        glow3(x + co * 26, y + si * 26, 70, p[1], 0.8);
        glow3(x + co * 34, y + si * 34, 26, p[3], 0.9);
      });
      for (let i = 1; i <= N; i++) {
        const u = i / (N + 0.5),
          x = sx + (ex - sx) * u,
          y = sy + (ey - sy) * u + 16;
        if (i % 2) anelF(x, y - 16, a, pal, 30, u * L);
        f3(
          560,
          (g, k) => {
            const h = (46 + (i % 3) * 16) * eo(Math.min(1, k * 4)),
              w = 8 * (1 - k * 0.6),
              al = Math.min(1, (1 - k) * 2);
            for (const d of [-1, 0, 1]) {
              const X = x + d * 13,
                H = d ? h * 0.55 : h,
                dx = d * 9;
              g.globalAlpha = al;
              poly(
                g,
                [
                  [X - w, y],
                  [X + dx, y - H],
                  [X + w, y],
                ],
                p[1],
              );
              poly(
                g,
                [
                  [X - w * 0.5, y],
                  [X + dx * 0.9, y - H * 0.86],
                  [X + w * 0.5, y],
                ],
                p[3],
              );
            }
            glow3(x, y - h * 0.4, h * 0.9, p[1], 0.5 * al);
          },
          { delay: u * L + 90 },
        );
      }
      f3(
        L + 620,
        (g, k) => {
          const u = Math.min(1, (k * (L + 620)) / L);
          g.globalAlpha = Math.min(1, (1 - k) * 2);
          g.lineCap = 'round';
          for (const [w, q] of [
            [9, p[0]],
            [5, p[1]],
            [1.8, p[3]],
          ]) {
            g.strokeStyle = q;
            g.lineWidth = w;
            g.beginPath();
            g.moveTo(sx, sy + 16);
            g.lineTo(sx + (ex - sx) * u, sy + (ey - sy) * u + 16);
            g.stroke();
          }
        },
        { ground: 1 },
      );
      setTimeout(() => {
        boom(ex, ey, pal, 'estrela', 'luz', 1.5);
        f3(620, (g, k, tm) => {
          const R = 34 * eo(Math.min(1, k * 3)),
            al = Math.min(1, (1 - k) * 2),
            y = ey - 14 * eo(k);
          g.globalAlpha = al;
          for (let i = 0; i < 12; i++) {
            const z = (i * TAU) / 12 + tm / 700,
              r = R * (i % 2 ? 1.55 : 2.1);
            poly(
              g,
              [
                [ex + Math.cos(z - 0.13) * R, y + Math.sin(z - 0.13) * R],
                [ex + Math.cos(z) * r, y + Math.sin(z) * r],
                [ex + Math.cos(z + 0.13) * R, y + Math.sin(z + 0.13) * R],
              ],
              p[i % 2 ? 1 : 2],
            );
          }
          oval(g, ex, y, R, R, p[0], 5);
          oval(g, ex, y, R, R, p[3], 2);
          glow3(ex, y, R * 2.4, p[1], 0.9 * al);
        });
      }, L);
    }, T0);
    hit && setTimeout(hit, T0);
  },
  ap10: (s, t, c, hit, sk) => {
    const pal = 'precisao',
      p = PAL3[pal],
      R = sk.rad * T,
      x = c.x,
      y = c.y;
    arcoE(s, null, pal, { t: 200, carga: 1, r: 30, w: 1.4 });
    chaoF(x, y, R, pal, 'flecha', 1500);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      caiF(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.4, pal, 60 + i * 26, { dx: 0, h: 210, L: 26 });
    }
    f3(520, (g, k, tm) => {
      const e = ei(k),
        Y = y - 330 * (1 - e);
      g.globalAlpha = Math.min(1, k * 5);
      for (const [m, al] of [
        [1, 0.25],
        [0.55, 0.5],
        [0.22, 0.9],
      ]) {
        g.globalAlpha = al * Math.min(1, k * 5);
        poly(
          g,
          [
            [x - 34 * m, Y - 250],
            [x + 34 * m, Y - 250],
            [x + 12 * m, Y - 10],
            [x - 12 * m, Y - 10],
          ],
          p[m > 0.9 ? 1 : m > 0.5 ? 2 : 3],
        );
      }
      g.globalAlpha = 1;
      flechaG(g, x, Y, Math.PI / 2, p, 120, { w: 3.6 });
      glow3(x, Y, 90, p[1], 0.8);
    });
    setTimeout(() => {
      eColumn(x, y, 78, 290, pal, { life: 950 });
      boom(x, y - 10, pal, 'estrela', 'luz', 2.7);
      for (let i = 0; i < 3; i++) eShock(x, y, R * (1 + i * 0.25), pal, { delay: i * 110, w: 9 });
      eCrack(x, y, R, pal);
      PECA.glifos(x, y, R, pal, 'estrela');
      f3(900, (g, k) => {
        g.globalAlpha = k > 0.5 ? (1 - k) * 2 : 1;
        flechaG(g, x, y, Math.PI / 2, p, 100, { w: 3.2 });
      });
      shake(15);
      hit && hit();
    }, 520);
  },
  /* ---------- tempestade: vento, raio e chuva de flechas ---------- */
  at1: tiroF({ L: 27, fita: 11, arc: 'rnd', b: 0.85, spd: 0.7, puxa: 80 }),
  at2: (s, t, c, hit, sk) => {
    const pal = 'tempestade',
      p = PAL3[pal];
    if (!c.k) arcoE(s, t, pal, { t: 90 });
    const [x1, y1] = c.from,
      [x2, y2] = ecen(t),
      sd = Math.random() * 99,
      d = 60 + c.k * 75,
      a = Math.atan2(y2 - y1, x2 - x1);
    f3(
      460,
      (g, k, tm) => {
        g.globalAlpha = k > 0.45 ? (1 - k) * 1.8 : 1;
        for (let i = 0; i < 2; i++)
          bolt3(g, x1, y1, x2, y2, sd + i * 7 + Math.floor(tm / 48), p, (i ? 2.4 : 5.4) * (1 - k * 0.6), i ? 22 : 13);
        if (k < 0.3) {
          const u = k / 0.3;
          flechaG(g, x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, a, p, 28);
        }
        for (let i = 0; i < 4; i++) glow3(x1 + ((x2 - x1) * i) / 3, y1 + ((y2 - y1) * i) / 3, 46, p[1], 0.4 * (1 - k));
      },
      { delay: d },
    );
    setTimeout(() => {
      const [X, Y] = efeet(t);
      eSpr('raio', X, Y, pal, { ay: 0.93, ms: 44, luz: 74 });
      impF(x2, y2, a, pal, 1, { crava: 0 });
    }, d + 90);
    hit && hit();
  },
  at3: (s, t, c, hit, sk) => {
    const pal = 'tempestade',
      R = sk.rad * T;
    if (c.start) {
      arcoE(s, null, pal, { t: 130 });
      chaoF(c.x, c.y, R, pal, 'flecha', sk.dur + 300);
      const p = PAL3[pal];
      f3(sk.dur, (g, k, tm) => {
        const al = Math.min(1, k * 8, (1 - k) * 6) * 0.8;
        for (let i = 0; i < 6; i++)
          put4(
            g,
            'fumaca',
            'fumo',
            5 + ((tm / 200 + i) % 3),
            c.x + Math.cos(i * 1.05) * R * 0.7,
            c.y - 185 + Math.sin(i * 2 + tm / 400) * 6,
            { s: 1.25, a: al * 0.7, flip: i % 2 },
          );
        glow3(c.x, c.y - 180, R * 1.3, p[1], 0.4 * al);
      });
      return;
    }
    for (let i = 0; i < nq(9); i++) {
      const a = Math.random() * TAU,
        d = Math.sqrt(Math.random()) * R * 0.92;
      caiF(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d * 0.5, pal, i * 38);
    }
    hit && setTimeout(hit, 200);
  },
  at4: s => {
    B3.aura({ pal: 'tempestade', gl: 'vento', q: 8, st: 'vento' })(s);
    const [x, y] = efeet(s);
    for (let i = 0; i < 3; i++) eShock(x, y, 40 + i * 14, 'tempestade', { delay: i * 120 });
    f3(800, (g, k, t) => {
      const [X, Y] = efeet(s),
        p = PAL3.tempestade;
      for (const d of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const L = (18 + i * 6) * eo(Math.min(1, k * 4)),
            a = -0.9 + i * 0.42 + Math.sin(t / 90) * 0.15;
          g.globalAlpha = (1 - k) * 0.95;
          poly(
            g,
            [
              [X + d * 5, Y - 16 + i * 3],
              [X + d * (8 + Math.cos(a) * L), Y - 18 + Math.sin(a) * L],
              [X + d * (6 + Math.cos(a + 0.3) * L * 0.7), Y - 12 + Math.sin(a + 0.3) * L * 0.7],
            ],
            p[1 + (i % 3)],
          );
        }
    });
  },
  at5: tiroF({
    pal: 'fogo',
    L: 34,
    w: 1.2,
    fita: 20,
    onda: 3,
    gl: 'chama',
    b: 1.9,
    st: 'fogo',
    luz: 44,
    crava: 0,
    fim: (x, y, pal, a, s, t, sk) => {
      const Y = y + 16,
        R = ((sk && sk.rad) || 1.6) * T;
      eFlames(x, Y, R * 0.8, 12, pal, { ring: 1, h: 38, life: 900 });
      eCrack(x, Y, R, pal);
      for (let i = 0; i < 6; i++) {
        const q = (i / 6) * TAU + 0.4;
        setTimeout(
          () => boom(x + Math.cos(q) * R * 0.6, Y - 12 + Math.sin(q) * R * 0.3, pal, 'chama', 'fogo', 0.7),
          90 + i * 45,
        );
      }
      shake(8);
    },
  }),
  at6: (s, t, c, hit, sk) => {
    const pal = 'tempestade',
      p = PAL3[pal],
      R = sk.rad * T;
    B3.nova({ st: ['vento'], gl: 'vento' })(s, t, c, hit, sk);
    f3(700, (g, k, tm) => {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + k * 5,
          d = R * (0.3 + 0.8 * eo(k)),
          x = c.x + Math.cos(a) * d,
          y = c.y - 14 + Math.sin(a) * d * 0.5;
        g.globalAlpha = (1 - k) * 1.5;
        flechaG(g, x, y, Math.atan2(Math.cos(a) * 0.5, -Math.sin(a)), p, 22, { w: 0.8 });
      }
    });
    for (let i = 0; i < 3; i++)
      eCut(c.x, c.y - 14, R * (0.6 + i * 0.2), i * 2.1, 4.2, pal, { delay: i * 90, w: 13, flat: 0.5, life: 420 });
  },
  at7: (s, t, c, hit, sk) => {
    const pal = 'tempestade',
      p = PAL3[pal],
      R = sk.rad * T,
      z = B3.zona('tornado', 'cortes', { gl: 'vento' });
    z(s, t, c, hit, sk);
    if (c.start)
      f3(sk.dur, (g, k, tm) => {
        const al = Math.min(1, k * 8, (1 - k) * 6);
        for (let i = 0; i < 9; i++) {
          const u = (tm / 1500 + i / 9) % 1,
            a = tm / 170 + i * 2.1,
            d = R * (0.25 + u * 0.6);
          g.globalAlpha = al * Math.min(1, (1 - u) * 3);
          const x = c.x + Math.cos(a) * d,
            y = c.y - u * 105 + Math.sin(a) * d * 0.35;
          if (i % 3) stamp(g, 'folha', 'selvagem', x, y, 1.1, tm / 90 + i);
          else flechaG(g, x, y, a + 1.6, p, 20, { w: 0.75 });
        }
        glow3(c.x, c.y - 50, R * 1.5, p[1], 0.35 * al);
      });
  },
  at8: tiroF({ L: 26, fita: 9, onda: 4, arc: 'rnd', b: 0.8, spd: 0.85, puxa: 60, st: 'raio', crava: 0, luz: 40 }),
  at9: s => {
    const pal = 'tempestade',
      p = PAL3[pal];
    B3.aura({ pal, st: 'raios', q: 8 })(s);
    f3(1300, (g, k, t) => {
      const [x, y] = efeet(s),
        a = Math.min(1, k * 5, (1 - k) * 3);
      for (let i = 0; i < 8; i++) {
        const q = (i / 8) * TAU + t / 260,
          X = x + Math.cos(q) * 40,
          Y = y - 58 + Math.sin(q) * 13;
        g.globalAlpha = a * (Math.sin(q) < 0 ? 0.6 : 1);
        flechaG(g, X, Y, Math.PI / 2, p, 20, { w: 0.8 });
      }
      glow3(x, y - 55, 70, p[1], 0.5 * a);
    });
  },
  at10: (s, t, c, hit, sk) => {
    const pal = 'tempestade',
      R = sk.rad * T;
    if (c.start) {
      arcoE(s, null, pal, { t: 200, carga: 1, r: 28 });
      chaoF(c.x, c.y, R, pal, 'estrela', sk.dur + 300);
      f3(sk.dur, (g, k, tm) => {
        const al = Math.min(1, k * 8, (1 - k) * 6),
          p = PAL3[pal];
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4 + tm / 2600,
            d = R * 1.1 * Math.sqrt((i + 1) / 14);
          g.globalAlpha = al * (0.55 + 0.45 * Math.sin(tm / 130 + i * 2));
          stamp(
            g,
            'estrela',
            pal,
            c.x + Math.cos(a) * d,
            c.y - 175 + Math.sin(a) * d * 0.3,
            1 + (i % 3) * 0.5,
            tm / 700,
          );
        }
        glow3(c.x, c.y - 170, R * 1.5, p[1], 0.45 * al);
      });
      return;
    }
    for (let i = 0; i < nq(6); i++) {
      const a = Math.random() * TAU,
        d = Math.sqrt(Math.random()) * R * 0.9;
      caiF(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d * 0.5, pal, i * 62, {
        estrela: i % 2,
        fita: 14,
        s: 0.6,
        r: 24,
        dx: -70,
        w: 1.1,
        L: 30,
      });
    }
    hit && setTimeout(hit, 220);
  },
  /* ---------- selvagem: veneno, cipó e feras ---------- */
  as1: tiroF({
    pal: 'praga',
    L: 30,
    fita: 14,
    onda: 3,
    gl: 'bolha',
    b: 1.1,
    st: 'gosma',
    fim: (x, y) => {
      for (let i = 0; i < 3; i++)
        eSpr('fumaca', x + rnd(-14, 14), y + 14, 'praga', { s: 0.7, ay: 0.74, a: 0.6, delay: i * 110, ms: 70 });
    },
  }),
  as3: (s, t, c, hit, sk) => {
    B3.tiro(HEAD.serpente(), { spd: 0.34, tail: 22, b: 0.6 })(s, t, c, null, sk);
    const [x1, y1] = ecen(s),
      [x2, y2] = ecen(t),
      d = Math.max(90, Math.hypot(x2 - x1, y2 - y1) / 0.34);
    setTimeout(() => {
      const [x, y] = ecen(t),
        p = PAL3.selvagem;
      f3(420, (g, k) => {
        const ab = k < 0.4 ? 1 - k / 0.4 : 0,
          al = k > 0.6 ? (1 - k) * 2.5 : 1;
        g.globalAlpha = al;
        for (const q of [-1, 1])
          for (let i = -2; i <= 2; i++) {
            const X = x + i * 9,
              Y = y + q * (9 + ab * 26),
              h = Math.abs(i) === 1 ? 22 : 13;
            poly(
              g,
              [
                [X - 5, Y + q * 9],
                [X, Y - q * h],
                [X + 5, Y + q * 9],
              ],
              p[0],
            );
            poly(
              g,
              [
                [X - 3.4, Y + q * 8],
                [X, Y - q * (h - 4)],
                [X + 3.4, Y + q * 8],
              ],
              p[3],
            );
          }
        glow3(x, y, 52, p[1], 0.6 * al);
      });
      setTimeout(() => {
        boom(x, y, 'selvagem', 'gota', 'gosma', 1.2);
        hit && hit();
      }, 150);
    }, d - 40);
  },
  as4: (s, t, c, hit, sk) => {
    const pal = 'selvagem',
      p = PAL3[pal],
      R = sk.rad * T;
    if (c.start) {
      chaoF(c.x, c.y, R, pal, 'espinho', sk.dur + 200);
      f3(
        sk.dur,
        (g, k, tm) => {
          const al = Math.min(1, k * 9, (1 - k) * 6),
            q = eo(Math.min(1, k * 5));
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU;
            g.globalAlpha = al;
            for (const [w, col] of [
              [7, p[0]],
              [4.4, p[1]],
              [1.4, p[2]],
            ]) {
              g.strokeStyle = col;
              g.lineWidth = w;
              g.lineCap = 'round';
              g.beginPath();
              for (let j = 0; j <= 10; j++) {
                const u = (j / 10) * q,
                  z = a + Math.sin(u * 5 + tm / 500) * 0.5;
                g[j ? 'lineTo' : 'moveTo'](
                  c.x + Math.cos(z) * R * u,
                  c.y + Math.sin(z) * R * u * 0.5 - Math.sin(u * 9 + i) * 5,
                );
              }
              g.stroke();
            }
          }
        },
        { ground: 1 },
      );
      return;
    }
    eSpikes(c.x, c.y, R * 0.9, 13, 'osso', pal, { h: 36, life: 620, wd: 1.1 });
    eFly(c.x, c.y - 12, 5, 'folha', pal, { v: R * 0.8, life: 700, g: 30 });
    hit && setTimeout(hit, 90);
  },
  as5: s => {
    B3.aura({ pal: 'selvagem', q: 8, sc: 1.3 })(s);
    const [x, y] = efeet(s);
    f3(1050, (g, k, t) => {
      const [X, Y] = efeet(s);
      big(
        'fera',
        g,
        'selvagem',
        X,
        Y - 70,
        1.35 * eo(Math.min(1, k * 5)) * (1 + 0.05 * Math.sin(t / 25)),
        0,
        t,
        k > 0.6 ? (1 - k) * 2.4 : 1,
      );
    });
    for (let i = 0; i < 4; i++) {
      eShock(x, y, 58 + i * 20, 'selvagem', { delay: 160 + i * 110, w: 8 });
      f3(
        420,
        (g, k) => {
          g.globalAlpha = 1 - k;
          oval(g, x, y - 66, 30 + 60 * k, 24 + 46 * k, PAL3.selvagem[2], 4 * (1 - k) + 1);
        },
        { delay: 160 + i * 110 },
      );
    }
    shake(6);
  },
  as7: (s, t, c, hit, sk) => {
    const pal = 'praga',
      p = PAL3[pal],
      R = sk.rad * T;
    if (c.start) {
      chaoF(c.x, c.y, R, pal, 'bolha', sk.dur + 200);
      f3(sk.dur, (g, k, tm) => {
        const al = Math.min(1, k * 7, (1 - k) * 5);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + tm / 2200,
            d = R * 0.75 * Math.sqrt((i + 0.5) / 9);
          put4(g, 'fumaca', pal, 4 + ((tm / 160 + i) % 4), c.x + Math.cos(a) * d, c.y + 4 + Math.sin(a) * d * 0.5, {
            s: 0.95,
            ay: 0.74,
            a: al * 0.5,
            flip: i % 2,
          });
        }
        for (let i = 0; i < 16; i++) {
          const u = (tm / 1700 + hsh(i)) % 1,
            X = c.x + (hsh(i + 9) - 0.5) * R * 1.7 + Math.sin(tm / 300 + i) * 6;
          g.globalAlpha = al * Math.min(1, (1 - u) * 3);
          disc(g, X, c.y + (hsh(i + 4) - 0.5) * R * 0.8 - u * 58, 2.6, p[0]);
          disc(g, X, c.y + (hsh(i + 4) - 0.5) * R * 0.8 - u * 58, 1.7, p[3]);
        }
        glow3(c.x, c.y - 14, R * 1.3, p[1], 0.4 * al);
      });
      return;
    }
    eFly(c.x, c.y - 8, 6, 'bolha', pal, { v: R * 0.8, life: 800, g: 0, rise: 30, spin: 0 });
    hit && setTimeout(hit, 90);
  },
  as8: (s, t, c, hit) => {
    const pal = 'selvagem',
      x = c.x,
      y = c.y - 16;
    f3(560, (g, k) => big('fera', g, pal, x, y - 58 + 40 * eo(k), 1.3, 0, k * 600, 0.9 * (1 - k)));
    for (const [d, fl, r] of [
      [80, 0, -0.2],
      [230, 1, 0.2],
    ]) {
      f3(
        360,
        (g, k) =>
          put4(g, 'garra', pal, Math.min(FXA.garra[4] - 1, k * FXA.garra[4]), x, y, { s: 1.35, flip: fl, rot: r }),
        { delay: d },
      );
      setTimeout(() => {
        boom(x, y, pal, 'pata', 'sangue', 1);
        eCrack(x, y + 16, 40, pal);
      }, d + 90);
    }
    setTimeout(() => {
      shake(6);
      hit && hit();
    }, 170);
  },
  as9: tiroF({
    L: 27,
    fita: 12,
    onda: 5,
    gl: 'folha',
    arc: 'rnd',
    b: 0.9,
    spd: 0.62,
    puxa: 80,
    fim: (x, y, pal) => {
      eSpikes(x, y + 16, 18, 5, 'osso', pal, { h: 26, life: 700 });
      eFly(x, y, 5, 'folha', pal, { v: 60, life: 700, g: 40 });
    },
  }),
});
/* ataque básico da arqueira */
if (typeof BAS3 !== 'undefined')
  BAS3.arqueira = (s, t, c, hit) => {
    const pal = CH && s === P ? CH.spec : 'precisao',
      p = PAL3[pal] ? pal : 'precisao',
      T0 = arcoE(s, t, p, { t: 60, r: 17, w: 0.8 }),
      de = ecen(s);
    setTimeout(
      () =>
        shot(s, t, { head: cabF(22, { fita: 7, w: 0.8, luz: 16 }), pal: p, spd: 0.85, tail: 8, sz: 7 }, (x, y) => {
          const a = Math.atan2(y - de[1], x - de[0]);
          eSpr('impacto', x, y, p, { s: 0.34, ms: 28, rot: a, luz: 24 });
          anelF(x, y, a, p, 11);
          hit && hit();
        }),
      T0,
    );
  };

export { anelF, cabF, arcoE, tiroF, flechaG, fitaF, impF, miraF };
