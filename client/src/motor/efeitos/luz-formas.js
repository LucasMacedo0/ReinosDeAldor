import '../magias/luz/guerreiro-ruina.js'; // ordem de carga
import { CH } from '../../servicos/conta.js';
import { now } from '../../core/estado.js';
import { rnd, efeet, ecen } from './particulas.js';
import { TAU, clamp01, eo, f3, nq, PAL3, disc, glow3, poly, hsh } from './pecas.js';
import { SKFX } from '../magias/receitas.js';
import { LUZ4 } from '../magias/acabamento.js';
import { comA, soma, em, fio, rumo } from '../magias/desenho/base.js';
import { LUZN71 } from './espiritos-selos.js';
import { calor78, RU78, TX78, tela78, talho78, cortes78 } from './luz-golpes.js';
import { SCREEN } from '../../interface/base.js';
/* =====================================================================
   LUZ v80 — segunda leva de peças: lâmina de luz, pilar, orbe de plasma,
   névoa, domo, feixe, raio e projétil. Tudo pintado por pixel uma vez,
   por cor, e desenhado somado. Sem contorno.
   ===================================================================== */
const pinta80 = (k, w, h, fn) => {
  if (!TX78.has(k)) TX78.set(k, tela78(w, h, fn));
  return TX78.get(k);
};
/* lâmina de luz, ponta para a direita. tipo: espada, gladio, lanca, adaga, foice não */
function lamina80(pal, tipo = 'espada') {
  return pinta80('L' + pal + tipo, 420, 96, (d, W, H) => {
    const T0 = {
        espada: [96, 408, 0.2, 0.1, 1],
        gladio: [96, 392, 0.3, 0.16, 1],
        lanca: [250, 412, 0.34, 1, 0],
        adaga: [120, 400, 0.26, 0.5, 1],
      }[tipo],
      [x0, x1, wm, pt, gu] = T0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4,
          v = (y - 48) / 48;
        let a = 0,
          c = 0;
        const s = (x - x0) / (x1 - x0);
        let w = 0;
        if (s > 0 && s < 1)
          w =
            tipo === 'lanca'
              ? wm * (s < 0.22 ? s / 0.22 : Math.pow(1 - (s - 0.22) / 0.78, 0.8))
              : wm * (s > 1 - pt ? Math.pow((1 - s) / pt, 0.7) : 1 + 0.12 * Math.sin(s * 3));
        else w = 0;
        if (w > 0) {
          const q = Math.abs(v) / w;
          if (q < 1) {
            a = 1;
            c =
              0.62 +
              0.38 * Math.exp(-Math.pow(q / 0.2, 2)) +
              (v < 0 ? 0.1 : -0.1) * (1 - q) -
              0.16 * q +
              0.3 * Math.pow(q, 9) +
              0.06 * RU78(s * 60, v * 9);
          }
        }
        if (tipo === 'lanca' && x > 14 && x <= x0 + 6 && Math.abs(v) < 0.07) {
          a = 1;
          c = 0.55 + 0.4 * Math.exp(-Math.pow(v / 0.03, 2));
        }
        if (gu) {
          const gx = x - x0 + 2,
            q = Math.abs(v) / (tipo === 'adaga' ? 0.5 : 0.82);
          if (Math.abs(gx) < 6 - q * 3 && q < 1) {
            a = 1;
            c = 0.6 + 0.3 * (1 - q);
          }
          if (x > x0 - 62 && x < x0 - 5 && Math.abs(v) < 0.085) {
            a = 1;
            c = 0.28 + (x % 11 < 3 ? 0.25 : 0);
          }
          if (Math.hypot(x - x0 + 66, y - 48) < 8) {
            a = 1;
            c = 0.8;
          }
        }
        if (!a) {
          const dy = w > 0 ? Math.abs(v) - w : Math.abs(v),
            fx = s >= 1 ? (s - 1) * 6 : 0,
            g = Math.exp(-(dy * 7 + fx)) * (x > 20 ? 1 : 0);
          a = g * (w > 0 || s >= 1 ? 0.5 : 0.16);
          c = 0.4;
        }
        calor78(pal, c, d, i);
        d[i + 3] = 255 * clamp01(a);
      }
  });
}
/* desenha a lâmina com a ponta em (x,y) quando ponta = 1; senão centrada no cabo */
function espada80(g, x, y, a, tam, pal, o = {}) {
  const im = lamina80(pal, o.tipo),
    z = tam / 420;
  comA(g, o.a ?? 1, () =>
    em(g, x, y, a, z, z * (o.gor || 1), () => {
      g.imageSmoothingEnabled = true;
      const px = o.ponta ? -408 : -96;
      g.drawImage(im, px, -48);
      soma(g, () => comA(g, o.luz ?? 0.55, () => g.drawImage(im, px, -48)));
    }),
  );
}
/* pilar de luz macio: base acesa e topo que some */
function pilar80(g, x, y, w, h, pal, a = 1, o = {}) {
  const im = pinta80('P' + pal, 64, 256, (d, W, H) => {
    for (let j = 0; j < H; j++)
      for (let i0 = 0; i0 < W; i0++) {
        const u = 1 - j / H,
          v = Math.abs((i0 / W) * 2 - 1),
          n = RU78(i0 * 0.55, j * 0.012),
          i = (j * W + i0) * 4,
          e = Math.pow(1 - u, 0.9) * Math.min(1, (1 - u) * 1 + 0.0),
          c = Math.exp(-Math.pow(v / 0.24, 2)) + 0.55 * Math.pow(1 - v, 2) * (0.55 + 0.7 * n);
        calor78(pal, Math.min(1, c * (0.55 + 0.5 * e)), d, i);
        d[i + 3] = 255 * clamp01(c * e * (j > H - 14 ? (H - j) / 14 : 1)) * Math.min(1, (1 - v) * 4);
      }
  });
  soma(g, () =>
    comA(g, a, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(im, x - w, y - h, w * 2, h);
      if (o.base !== 0) {
        const q = LUZ4.quente(pal);
        g.drawImage(q, x - w * 1.7, y - w * 0.85, w * 3.4, w * 1.7);
      }
    }),
  );
}
const pilares80 = (x, y, w, h, pal, o = {}) => {
  f3(
    o.life || 520,
    (g, k) => {
      const a = k < 0.14 ? k / 0.14 : 1 - (k - 0.14) / 0.86;
      pilar80(
        g,
        x,
        y,
        w * (0.35 + 0.65 * a) * (1 + (1 - a) * 0.1),
        h * (0.5 + 0.5 * eo(Math.min(1, k * 4))),
        pal,
        Math.pow(a, 0.8) * (o.a || 1),
      );
    },
    { delay: o.delay || 0 },
  );
};
/* orbe de plasma: 8 quadros que rodam */
function orbe80(pal, esc = 0) {
  return Array.from({ length: 8 }, (_, f) => 'O' + pal + esc + f).map(
    (k, f) => () =>
      pinta80(k, 128, 128, (d, W) => {
        for (let y = 0; y < W; y++)
          for (let x = 0; x < W; x++) {
            const X = (x - 63.5) / 63.5,
              Y = (y - 63.5) / 63.5,
              r = Math.hypot(X, Y),
              i = (y * W + x) * 4;
            if (r >= 1) continue;
            const a = Math.atan2(Y, X),
              q = r / 0.62,
              z = q < 1 ? Math.sqrt(1 - q * q) : 0,
              n = RU78(a * 6 + r * 9 + f * 0.8 + 40, r * 9 - f * 1.6 + 30),
              n2 = RU78((X * 9) / (z + 0.5) + 60 + f * 0.5, (Y * 9) / (z + 0.5) + 60);
            let c, al;
            if (q < 1) {
              const ve = Math.pow(1 - Math.abs(n2 - 0.5) * 2, 7);
              c = esc ? Math.pow(q, 6) * 0.9 + ve * 0.5 : 0.34 + 0.4 * z + ve * 0.5 - 0.12 * q;
              al = 1;
            } else {
              c = 0.55 * (1 - (r - 0.62) / 0.38) + 0.2;
              al = Math.pow(1 - (r - 0.62) / 0.38, 2.2) * (0.45 + 0.9 * Math.pow(n, 2));
            }
            calor78(pal, c, d, i);
            d[i + 3] = 255 * clamp01(al);
          }
      }),
  );
}
const ORB80 = {};
function plasma80(g, x, y, R, pal, tm, a = 1, esc = 0) {
  const F = ORB80[pal + esc] || (ORB80[pal + esc] = orbe80(pal, esc)),
    im = F[((tm / 62) | 0) % 8](),
    z = R / 0.62;
  comA(g, a, () =>
    em(g, x, y, tm / 900, 1, 1, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(im, -z, -z, z * 2, z * 2);
      soma(g, () => comA(g, 0.5, () => g.drawImage(im, -z, -z, z * 2, z * 2)));
    }),
  );
}
/* névoa: 3 tufos com textura. somada = luz, normal = fumaça da cor escura */
const nevoa80 = (pal, v, esc) =>
  pinta80('N' + pal + v + esc, 128, 128, (d, W) => {
    const o = v * 31 + 7;
    for (let y = 0; y < W; y++)
      for (let x = 0; x < W; x++) {
        const X = (x - 63.5) / 63.5,
          Y = (y - 63.5) / 63.5,
          r = Math.hypot(X, Y),
          i = (y * W + x) * 4;
        if (r >= 1) continue;
        const n =
            RU78(x / 21 + o, y / 21 + o) * 0.55 + RU78(x / 9 + o, y / 9 + 3) * 0.3 + RU78(x / 4 + 9, y / 4 + o) * 0.15,
          m = clamp01((n - 0.28 - r * 0.34) * 3.4) * Math.pow(1 - r, 0.5);
        calor78(pal, esc ? 0.03 + 0.26 * Math.pow(m, 2) * n : 0.18 + m * 0.62, d, i);
        d[i + 3] = 255 * clamp01(m);
      }
  });
function tufos80(x, y, n, pal, o = {}) {
  const L = Array.from({ length: nq(n) }, (_, i) => [
      rnd(-1, 1) * (o.r || 20),
      rnd(-1, 1) * (o.r || 20) * 0.5,
      rnd(0.7, 1.3) * (o.s || 34),
      rnd(0, 6),
      rnd(-1, 1),
      i % 3,
      rnd(0, 0.25),
    ]),
    esc = o.esc ? 1 : 0;
  f3(
    o.life || 800,
    (g, k) => {
      const de = () => {
        for (const [dx, dy, z, ro, vr, v, d] of L) {
          const u = (k - d) / (1 - d);
          if (u <= 0) continue;
          const s = z * (0.55 + 0.75 * eo(u)),
            X = x + dx * (1 + (o.abre || 0.8) * eo(u)),
            Y = y + dy * (1 + (o.abre || 0.8) * eo(u)) - (o.up ?? 22) * u;
          comA(g, Math.min(1, u * 6) * Math.pow(1 - u, 1.3) * (o.a ?? 0.8), () =>
            em(g, X, Y, ro + vr * u, 1, 1, () => {
              g.drawImage(nevoa80(pal, v, esc), -s, -s, s * 2, s * 2);
            }),
          );
        }
      };
      g.imageSmoothingEnabled = true;
      esc ? de() : soma(g, de);
    },
    { delay: o.delay || 0, ground: o.ground },
  );
}
/* domo de luz em volta de alguém */
function domo80(g, x, y, R, pal, a, tm, o = {}) {
  const p = PAL3[pal],
    im = pinta80('D' + pal, 128, 128, (d, W) => {
      for (let j = 0; j < W; j++)
        for (let k = 0; k < W; k++) {
          const X = (k - 63.5) / 62,
            Y = (j - 63.5) / 62,
            r = Math.hypot(X, Y),
            i = (j * W + k) * 4;
          if (r > 1.03) continue;
          const b = Math.pow(Math.min(1, r), 5),
            li = Math.exp(-Math.pow((r - 0.97) / 0.025, 2)),
            br = Math.exp(-(Math.pow(X + 0.42, 2) + Math.pow(Y + 0.5, 2)) * 14) * 0.6;
          calor78(pal, 0.3 + b * 0.35 + li * 0.45 + br, d, i);
          d[i + 3] = 255 * clamp01(0.06 + b * 0.42 + li * 0.6 + br * 0.7) * (r > 1 ? (1.03 - r) / 0.03 : 1);
        }
    });
  soma(g, () =>
    comA(g, a, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(im, x - R, y - R, R * 2, R * 2);
      g.lineCap = 'round';
      for (let i = 0; i < (o.arcos ?? 5); i++) {
        const z = (tm / (420 + i * 90)) * (i % 2 ? -1 : 1) + i * 1.3,
          f = 0.25 + 0.7 * Math.abs(Math.sin(tm / 900 + i));
        for (const [w, c] of [
          [5, p[1]],
          [1.6, p[3]],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.beginPath();
          g.ellipse(x, y, R * 0.97, R * 0.97 * f, i * 0.63, z, z + 1.25);
          g.stroke();
        }
      }
    }),
  );
}
/* feixe entre dois pontos, com fios correndo */
function feixe80(g, x0, y0, x1, y1, w, pal, tm, a = 1) {
  const im = pinta80('F' + pal, 256, 64, (d, W, H) => {
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const v = Math.abs((y / H) * 2 - 1),
            t = (x / W) * TAU,
            n = RU78(Math.cos(t) * 5 + 20, y * 0.33 + Math.sin(t) * 5 + 20),
            i = (y * W + x) * 4,
            c = Math.exp(-Math.pow(v / 0.2, 2)) + Math.pow(1 - v, 1.6) * Math.pow(n, 1.5) * 1.3;
          calor78(pal, Math.min(1, c), d, i);
          d[i + 3] = 255 * clamp01(c * 1.1) * Math.min(1, (1 - v) * 5);
        }
    }),
    D = Math.hypot(x1 - x0, y1 - y0),
    L = w * 4,
    off = (tm * 0.9) % L;
  soma(g, () =>
    comA(g, a, () =>
      em(g, x0, y0, Math.atan2(y1 - y0, x1 - x0), 1, 1, () => {
        g.imageSmoothingEnabled = true;
        g.beginPath();
        g.rect(0, -w, D, w * 2);
        g.clip();
        for (let x = off - L; x < D; x += L) g.drawImage(im, x, -w / 2, L + 0.5, w);
      }),
    ),
  );
}
/* raio com ramos */
function raio80(g, x0, y0, x1, y1, pal, sd, w = 6, a = 1, ramos = 3) {
  const p = PAL3[pal],
    linha = (ax, ay, bx, by, s, n, amp) => {
      const L = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          o = i && i < n ? (hsh(s + i * 1.7) - 0.5) * amp * 2 : 0,
          z = Math.atan2(by - ay, bx - ax) + 1.571;
        L.push([ax + (bx - ax) * u + Math.cos(z) * o, ay + (by - ay) * u + Math.sin(z) * o]);
      }
      return L;
    },
    D = Math.hypot(x1 - x0, y1 - y0),
    n = Math.max(5, Math.round(D / 16)),
    L = linha(x0, y0, x1, y1, sd, n, Math.min(16, D * 0.13));
  soma(g, () =>
    comA(g, a, () => {
      const tr = (P0, z) =>
        fio(g, P0, [
          [w * 2.6 * z, p[1], 0.3],
          [w * z, p[2], 0.75],
          [Math.max(1, w * 0.36 * z), '#ffffff'],
        ]);
      for (let r = 0; r < ramos; r++) {
        const q = L[1 + Math.floor(hsh(sd + r * 9) * (n - 2))],
          z = Math.atan2(y1 - y0, x1 - x0) + (hsh(sd + r * 5) - 0.5) * 2,
          l = D * (0.14 + 0.2 * hsh(sd + r));
        tr(linha(q[0], q[1], q[0] + Math.cos(z) * l, q[1] + Math.sin(z) * l, sd + r * 40, 4, l * 0.16), 0.45);
      }
      tr(L, 1);
    }),
  );
}
/* fita de luz que afina (rastro). P0 do mais velho ao mais novo */
function fita80(g, P0, w, pal, a = 1) {
  if (P0.length < 3) return;
  const p = PAL3[pal],
    n = P0.length;
  soma(g, () =>
    comA(g, a, () => {
      for (const [m, c, al] of [
        [1, p[1], 0.4],
        [0.56, p[2], 0.7],
        [0.2, p[3], 1],
      ]) {
        const A = [],
          B = [];
        for (let i = 0; i < n; i++) {
          const q = P0[Math.max(0, i - 1)],
            b = P0[Math.min(n - 1, i + 1)],
            z = Math.atan2(b[1] - q[1], b[0] - q[0]) + 1.571,
            h = (w * m * Math.pow(i / (n - 1), 1.2)) / 2;
          A.push([P0[i][0] + Math.cos(z) * h, P0[i][1] + Math.sin(z) * h]);
          B.unshift([P0[i][0] - Math.cos(z) * h, P0[i][1] - Math.sin(z) * h]);
        }
        comA(g, al, () => poly(g, [...A, ...B], c));
      }
    }),
  );
}
/* projétil com rastro. des(g,x,y,a,tm,k) desenha a cabeça; fim(X,Y,a) ao chegar */
function tiro80(s, t, pal, o, fim) {
  const r = rumo(s, t),
    V = Math.max(o.min || 110, r.D / (o.spd || 0.75)),
    L = [],
    l = o.lado ?? 0;
  f3(
    V,
    (g, k, tm) => {
      const [X, Y] = ecen(t),
        u = o.acel ? k * k * 0.6 + k * 0.4 : k,
        z = Math.atan2(Y - r.y, X - r.x),
        c = Math.sin(u * Math.PI) * l,
        x = r.x + (X - r.x) * u - Math.sin(z) * c,
        y = r.y + (Y - r.y) * u + Math.cos(z) * c - (o.arco || 0) * Math.sin(u * Math.PI),
        q = L[L.length - 1] || [r.x, r.y],
        a = L.length ? Math.atan2(y - q[1], x - q[0]) : z;
      L.push([x, y]);
      if (L.length > (o.cauda || 12)) L.shift();
      fita80(g, L, o.w || 18, pal, o.ra ?? 1);
      o.des && o.des(g, x, y, a, tm, u);
      glow3(x, y, (o.luz || 2) * (o.w || 18), PAL3[pal][1], 0.6);
    },
    { delay: o.delay || 0 },
  );
  setTimeout(
    () => {
      const [X, Y] = ecen(t);
      fim(X, Y, Math.atan2(Y - r.y, X - r.x));
    },
    V + (o.delay || 0),
  );
}
/* selo de luz no chão, fino e girando */
function selo80(g, x, y, R, pal, a, tm, n = 6) {
  const p = PAL3[pal];
  comA(g, a, () =>
    em(g, x, y, 0, 1, 0.5, () => {
      comA(g, 0.5, () => disc(g, 0, 0, R * 1.02, 'rgba(8,5,12,.55)'));
      soma(g, () => {
        g.lineCap = 'butt';
        for (const [r, w, c, q] of [
          [1, 5, p[1], 0.55],
          [1, 1.8, p[3], 1],
          [0.8, 1.4, p[2], 0.9],
          [0.42, 1.4, p[2], 0.8],
        ])
          comA(g, q, () => {
            g.strokeStyle = c;
            g.lineWidth = w;
            g.beginPath();
            g.arc(0, 0, R * r, 0, TAU);
            g.stroke();
          });
        g.strokeStyle = p[2];
        g.lineWidth = 1.5;
        for (const [v, m] of [
          [tm / 1500, 0.8],
          [-tm / 1500 + 0.3, 0.8],
        ]) {
          g.beginPath();
          for (let i = 0; i <= n; i++) {
            const z = v + ((i * TAU) / n) * (n % 2 || n < 5 ? 2 : 1) * (n === 6 ? 2 : 1);
            g[i ? 'lineTo' : 'moveTo'](Math.cos(z) * R * m, Math.sin(z) * R * m);
          }
          g.closePath();
          g.stroke();
        }
        for (let i = 0; i < 18; i++) {
          const z = -tm / 1100 + (i / 18) * TAU;
          g.fillStyle = p[i % 3 ? 2 : 3];
          g.save();
          g.rotate(z);
          g.fillRect(R * 0.86, -1.2, R * (0.05 + 0.05 * (i % 3)), 2.4);
          g.restore();
        }
      });
    }),
  );
}
/* registra uma especialização: aplica a luz da noite e solta as folhas aos poucos */
function classe80(sp, pre, F, prep) {
  for (const id in F)
    SKFX[id] = function (s, t, c, hit, sk) {
      try {
        if (LUZN71.length < 24 && s && !(sk && sk.k === 'zone' && !(c && c.start))) {
          const bf = !t && !(c && c.x != null),
            q = c && c.x != null ? [c.x, c.y] : t && t.hp !== undefined ? efeet(t) : efeet(s),
            u = /10$/.test(id);
          LUZN71.push({
            t: now,
            d: c && c.start && sk ? sk.dur : u ? 2200 : 900,
            r: u ? 330 : 150,
            e: bf ? s : null,
            x: q[0],
            y: q[1] - 16,
          });
        }
      } catch (e) {}
      return F[id].call(this, s, t, c, hit, sk);
    };
  if (prep) {
    let i = 0;
    const z = setInterval(() => {
      if (!CH || SCREEN !== 'game' || CH.spec !== sp) return;
      if (i >= prep.length) return clearInterval(z);
      prep[i++]();
    }, 150);
  }
}
const prep78 = (pal, esc) => [
  ...Array.from({ length: 12 }, (_, i) => () => cortes78(pal, esc)[i]),
  () => talho78(pal, esc > 0.5 ? 1 : 0),
];
/* caveira de luz (de frente) */
const cav80 = pal =>
  pinta80('K' + pal, 160, 160, (d, W) => {
    const el = (x, y, a, b) => Math.hypot(x / a, y / b) - 1;
    for (let j = 0; j < W; j++)
      for (let k = 0; k < W; k++) {
        const X = ((k / W) * 2 - 1) * 1.25,
          Y = ((j / W) * 2 - 1) * 1.25,
          i = (j * W + k) * 4,
          h = el(X, Y + 0.18, 0.8, 0.76) * 0.76,
          jw = 0.42 - 0.1 * clamp01((Y - 0.4) * 2),
          mx = Math.max(Math.abs(X) - jw, Math.abs(Y - 0.58) - 0.28),
          D = Math.min(h, mx),
          n = RU78(X * 11 + 30, Y * 11 + 30);
        if (D > 0.42) continue;
        let c, a;
        if (D < 0) {
          const z = Math.sqrt(Math.max(0, 1 - Math.pow(X / 0.84, 2) - Math.pow((Y + 0.1) / 0.96, 2)));
          c = 0.2 + 0.5 * clamp01(z * 0.75 - X * 0.28 - Y * 0.34) + (n - 0.5) * 0.16 + 0.34 * Math.exp(D * 16);
          a = 0.96;
          for (const s of [-1, 1]) {
            const o = el(X - s * 0.34, Y + 0.02 - s * X * 0.12, 0.23, 0.25);
            if (o < 0.28) c *= clamp01(o * 2.4 + 0.3);
            if (o < 0) c = 0.02 + 0.9 * Math.exp(-Math.pow(Math.hypot(X - s * 0.32, Y - 0.02) / 0.1, 2));
          }
          if (Y > 0.16 && Y < 0.4 && Math.abs(X) < (Y - 0.12) * 0.42) c = 0.03;
          if (Y > 0.46) {
            const t = Math.abs(((X * 6.4 + 50) % 1) - 0.5);
            if (t > 0.4 || Math.abs(Y - 0.63) < 0.025) c *= 0.16;
          }
        } else {
          c = 0.42;
          a = Math.exp(-D * 9) * 0.6;
        }
        calor78(pal, c, d, i);
        d[i + 3] = 255 * clamp01(a);
      }
  });
function caveira80(g, x, y, R, pal, a = 1, rot = 0, luz = 0.5) {
  luz *= 0.55;
  const im = cav80(pal),
    z = R * 1.25;
  comA(g, a, () =>
    em(g, x, y, rot, 1, 1, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(im, -z, -z, z * 2, z * 2);
      soma(g, () => comA(g, luz, () => g.drawImage(im, -z, -z, z * 2, z * 2)));
    }),
  );
}
/* poça viva no chão: duas camadas de textura girando ao contrário */
const poca78 = (pal, esc) =>
  pinta80('W' + pal + esc, 256, 256, (d, W) => {
    for (let j = 0; j < W; j++)
      for (let k = 0; k < W; k++) {
        const X = (k - 127.5) / 127.5,
          Y = (j - 127.5) / 127.5,
          r = Math.hypot(X, Y),
          i = (j * W + k) * 4;
        if (r > 1) continue;
        const a = Math.atan2(Y, X),
          b = 0.9 + 0.07 * Math.sin(a * 5) + 0.04 * Math.sin(a * 11 + 1);
        if (r > b) continue;
        const n = RU78(X * 9 + 40, Y * 9 + 40),
          m = RU78(X * 22 + 9, Y * 22 + 70),
          ve = Math.pow(1 - Math.abs(n * 0.7 + m * 0.3 - 0.5) * 2, 9),
          bo = Math.exp(-Math.pow((b - r) / 0.045, 2));
        calor78(pal, (esc ? 0.05 : 0.22) + ve * 0.75 + bo * 0.6 + (1 - r) * 0.1, d, i);
        d[i + 3] = 255 * clamp01(Math.min(1, (b - r) * 16) * (esc ? 0.9 : 0.75) + bo * 0.4);
      }
  });
function poca80(g, x, y, R, pal, tm, a = 1, esc = 1) {
  const im = poca78(pal, esc);
  g.imageSmoothingEnabled = true;
  comA(g, a, () =>
    em(g, x, y, 0, 1, 0.5, () => {
      em(g, 0, 0, tm / 2600, 1, 1, () => g.drawImage(im, -R, -R, R * 2, R * 2));
      soma(g, () =>
        comA(g, 0.55 + 0.2 * Math.sin(tm / 260), () =>
          em(g, 0, 0, -tm / 1900 + 2, 0.94, 0.94, () => g.drawImage(im, -R, -R, R * 2, R * 2)),
        ),
      );
    }),
  );
}
/* fios de luz que giram e entram (dir -1) ou saem (dir 1) */
function espiral80(g, x, y, R, pal, k, tm, n = 14, dir = -1, alt = 0.8, a = 1) {
  const p = PAL3[pal];
  soma(g, () => {
    for (let i = 0; i < n; i++) {
      const w = (k * 1.7 + i / n) % 1,
        u = dir < 0 ? 1 - w : w,
        z = i * 2.4 + tm / 260 + w * 2.6,
        P0 = [];
      for (let j = 0; j < 6; j++) {
        const d = R * clamp01(u - dir * -j * 0.055 * -1),
          q = z - j * 0.16;
        P0.push([x + Math.cos(q) * d, y + Math.sin(q) * d * alt]);
      }
      comA(g, a * Math.sin(w * Math.PI), () =>
        fio(g, P0, [
          [5, p[1], 0.5],
          [1.8, p[3]],
        ]),
      );
    }
  });
}
/* escudo de energia: favos de luz, borda acesa e joia no centro */
const esc80t = pal =>
  pinta80('E' + pal, 192, 224, (d, W, H) => {
    for (let j = 0; j < H; j++)
      for (let k = 0; k < W; k++) {
        const X = ((k / W) * 2 - 1) * 1.2,
          Y = ((j / H) * 2 - 1) * 1.2,
          i = (j * W + k) * 4,
          top = -0.88 + 0.13 * Math.cos(X * 3.6),
          w = Y < -0.1 ? 0.84 : 0.84 * Math.sqrt(Math.max(0, 1 - Math.pow((Y + 0.1) / 1.12, 1.9))),
          D = Math.max((Math.abs(X) - w) * 0.8, top - Y);
        if (D > 0.34) continue;
        let c, a;
        if (D < 0) {
          const q = Y * 7.6,
            r = Math.round(q / 0.87),
            ox = r % 2 ? 0.5 : 0,
            hx = X * 5.2 + ox,
            fx = Math.abs(hx - Math.round(hx)),
            fy = Math.abs(q / 0.87 - r),
            fav = Math.pow(clamp01(Math.max(fx * 1.9, fx * 0.95 + fy * 1.4)), 6),
            rim = Math.exp(D * 34),
            ri2 = Math.exp(-Math.pow((D + 0.15) / 0.022, 2)),
            jo = Math.hypot(X, Y + 0.08),
            cr = Math.exp(-Math.pow(Math.min(Math.abs(X), Math.abs(Y + 0.08) * 1.0) / 0.035, 2)) * Math.exp(-jo * 2.4);
          c =
            0.12 +
            0.2 * clamp01(-Y * 0.5 - X * 0.4 + 0.4) +
            fav * 0.26 +
            rim * 0.9 +
            ri2 * 0.5 +
            cr * 0.8 +
            Math.exp(-Math.pow(jo / 0.15, 2));
          a = clamp01(0.42 + fav * 0.3 + rim + ri2 * 0.5 + cr + Math.exp(-Math.pow(jo / 0.18, 2)));
        } else {
          c = 0.45;
          a = Math.exp(-D * 13) * 0.7;
        }
        calor78(pal, c, d, i);
        d[i + 3] = 255 * clamp01(a);
      }
  });
function escudo80(g, x, y, R, pal, a = 1, rot = 0, sx = 1, luz = 0.26) {
  const im = esc80t(pal),
    w = R * 1.2,
    h = R * 1.4;
  comA(g, a, () =>
    em(g, x, y, rot, sx, 1, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(im, -w, -h, w * 2, h * 2);
      soma(g, () => comA(g, luz, () => g.drawImage(im, -w, -h, w * 2, h * 2)));
    }),
  );
}
/* muralha de luz: tijolos acesos, topo com ameias, base que some no chão */
const mur80t = pal =>
  pinta80('M' + pal, 128, 160, (d, W, H) => {
    for (let j = 0; j < H; j++)
      for (let k = 0; k < W; k++) {
        const X = k / W,
          Y = 1 - j / H,
          i = (j * W + k) * 4,
          am = (X * 2) % 1 > 0.3 && (X * 2) % 1 < 0.7 ? 0.74 : 0.92,
          D = Y - am;
        if (D > 0.08) continue;
        const r = Math.floor(Y * 6),
          bx = Math.abs(((X * 2 + (r % 2) * 0.5) % 1) - 0.5),
          by = Math.abs(((Y * 6) % 1) - 0.5),
          li = Math.max(Math.pow(clamp01(by * 2), 9), Math.pow(clamp01(bx * 2), 22)),
          n = RU78(X * 22 + 5, Y * 26);
        let c, a;
        if (D < 0) {
          const ri = Math.exp(D * 34);
          c = 0.1 + 0.2 * n + li * 0.3 + ri * 0.95 + 0.1 * Y;
          a = clamp01(0.74 + li * 0.2 + ri) * clamp01(Y * 7 + 0.2);
        } else {
          c = 0.5;
          a = Math.exp(-D * 60) * 0.6;
        }
        calor78(pal, c, d, i);
        d[i + 3] = 255 * clamp01(a);
      }
  });
function muro80(g, x, y, w, h, pal, a = 1, luz = 0.16) {
  const im = mur80t(pal);
  comA(g, a, () => {
    g.imageSmoothingEnabled = true;
    g.drawImage(im, x - w / 2, y - h, w, h);
    soma(g, () => comA(g, luz, () => g.drawImage(im, x - w / 2, y - h, w, h)));
  });
}
/* martelo de luz, cabeça para a direita, centro no meio da cabeça */
const mar80t = pal =>
  pinta80('H' + pal, 256, 160, (d, W, H) => {
    for (let j = 0; j < H; j++)
      for (let k = 0; k < W; k++) {
        const x = k - 178,
          y = j - 80,
          i = (j * W + k) * 4,
          bw = 34 - 5 * Math.exp(-Math.pow(y / 26, 2)),
          D1 = Math.max(Math.abs(x) - bw, Math.abs(y) - 58),
          D2 = Math.max(Math.abs(y) - 6, x - 0, -168 - x),
          D3 = Math.hypot(x + 166, y) - 10,
          D = Math.min(D1, D2, D3);
        if (D > 22) continue;
        let c, a;
        if (D < 0) {
          const ri = Math.exp(D / 3.4);
          a = 0.96;
          if (D === D1) {
            const q = Math.hypot(x, y),
              cz = Math.exp(-Math.pow(Math.min(Math.abs(x), Math.abs(y)) / 3.4, 2)) * Math.exp(-q / 26),
              fa = Math.exp(-Math.pow((Math.abs(y) - 42) / 2.6, 2));
            c =
              0.34 +
              0.2 * clamp01(-y / 70 - x / 80 + 0.4) +
              ri * 0.55 +
              cz * 0.7 +
              fa * 0.45 +
              0.08 * RU78(x * 0.2 + 40, y * 0.2 + 40);
          } else c = 0.42 + 0.5 * Math.exp((-y * y) / 5) + ri * 0.2;
        } else {
          c = 0.42;
          a = Math.exp(-D / 6) * 0.6;
        }
        calor78(pal, c, d, i);
        d[i + 3] = 255 * clamp01(a);
      }
  });
function martelo80(g, x, y, a, tam, pal, al = 1, luz = 0.5) {
  const im = mar80t(pal),
    z = tam / 256;
  comA(g, al, () =>
    em(g, x, y, a, z, z, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(im, -178, -80);
      soma(g, () => comA(g, luz, () => g.drawImage(im, -178, -80)));
    }),
  );
}
/* asa de penas de luz. lado 1 ou -1, ab = abertura 0..1 */
const pena80t = pal =>
  pinta80('A' + pal, 256, 72, (d, W, H) => {
    for (let j = 0; j < H; j++)
      for (let k = 0; k < W; k++) {
        const u = k / W,
          v = (j / H) * 2 - 1,
          cv = v - 0.34 * Math.sin(u * 2.6) + 0.2,
          w = 0.5 * Math.pow(Math.sin(Math.pow(u, 0.62) * Math.PI), 0.7) * (1 - u * 0.15),
          i = (j * W + k) * 4,
          q = Math.abs(cv) / Math.max(0.02, w);
        if (q > 1.7) continue;
        const bar = 0.5 + 0.5 * Math.sin(u * 70 - Math.abs(cv) * 26),
          ra = Math.exp(-Math.pow(cv / 0.05, 2));
        let c, a;
        if (q < 1) {
          c = 0.22 + 0.26 * (1 - q) + 0.16 * bar + ra * 0.5 + 0.32 * Math.pow(q, 8) * (cv < 0 ? 1.3 : 0.5) + u * 0.1;
          a = clamp01((1 - q) * 5 + 0.3) * 0.96;
        } else {
          c = 0.4;
          a = Math.exp(-(q - 1) * 5) * 0.35;
        }
        calor78(pal, c, d, i);
        d[i + 3] = 255 * clamp01(a) * clamp01((1 - u) * 14) * clamp01(u * 12);
      }
  });
function asa80(g, x, y, R, lado, pal, ab, a = 1) {
  const im = pena80t(pal);
  em(g, x, y, 0, lado, 1, () => {
    g.imageSmoothingEnabled = true;
    for (const [n, l0, w0, z0, dy, al] of [
      [9, 1, 0.2, -1.05, 0, 0.95],
      [7, 0.64, 0.18, -0.95, 3, 1],
      [5, 0.38, 0.17, -0.8, 5, 1],
    ])
      for (let i = n - 1; i >= 0; i--) {
        const w = i / (n - 1),
          z = z0 + w * 1.75 * ab + (1 - ab) * 1.7,
          l = R * l0 * (1 - 0.42 * w),
          h = R * w0 * 1.5;
        em(g, 5 + 9 * (1 - w) * l0, dy + w * 13, z, 1, 1, () => {
          comA(g, a * al, () => g.drawImage(im, 0, -h / 2, l, h));
          soma(g, () => comA(g, a * 0.14, () => g.drawImage(im, 0, -h / 2, l, h)));
        });
      }
  });
}
/* corrente de luz entre dois pontos */
function corrente80(g, x0, y0, x1, y1, pal, tm, a = 1, w = 1) {
  const p = PAL3[pal],
    D = Math.hypot(x1 - x0, y1 - y0),
    n = Math.max(2, (D / (11 * w)) | 0),
    z = Math.atan2(y1 - y0, x1 - x0);
  comA(g, a, () => {
    fio(
      g,
      [
        [x0, y0],
        [x1, y1],
      ],
      [[11 * w, p[0], 0.5]],
    );
    soma(g, () => {
      g.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const u = ((i + tm / 90) % n) / n,
          X = x0 + (x1 - x0) * u,
          Y = y0 + (y1 - y0) * u;
        em(g, X, Y, z, 1, 1, () => {
          for (const [l, c, q] of [
            [5 * w, p[1], 0.6],
            [1.8 * w, p[3], 0.95],
          ]) {
            g.globalAlpha = a * q;
            g.strokeStyle = c;
            g.lineWidth = l;
            g.beginPath();
            i % 2 ? g.ellipse(0, 0, 7 * w, 4 * w, 0, 0, TAU) : (g.moveTo(-6 * w, 0), g.lineTo(6 * w, 0));
            g.stroke();
          }
        });
      }
    });
  });
}
/* espinho curvo que nasce do chão */
function espinho80(g, x, y, h, inc, w, pal, u, a = 1) {
  if (u <= 0.02) return;
  const P0 = [];
  for (let i = 0; i <= 9; i++) {
    const q = (i / 9) * u;
    P0.push([x + inc * h * Math.pow(q, 1.7), y - h * q]);
  }
  P0.reverse();
  const p = PAL3[pal];
  comA(g, a, () => {
    const n = P0.length,
      A = [],
      B = [];
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1),
        l = w * 0.5 * Math.pow(q, 0.8);
      A.push([P0[i][0] - l, P0[i][1]]);
      B.push([P0[i][0] + l, P0[i][1]]);
    }
    g.fillStyle = p[0];
    g.beginPath();
    A.forEach((c, i) => (i ? g.lineTo(...c) : g.moveTo(...c)));
    B.reverse().forEach(c => g.lineTo(...c));
    g.fill();
    fita80(g, P0, w * 1.15, pal, 1);
    soma(g, () =>
      fio(
        g,
        P0.map(([X, Y], i) => [X - (w * 0.3 * i) / n, Y]),
        [[1.6, p[3], 0.8]],
      ),
    );
  });
}
/* forma de luz: qualquer silhueta vira luz (borda acesa, miolo com textura, halo). det: vermelho acende, azul apaga */
function forma80(k, w, h, pal, sil, det, o = {}) {
  const K = 'S' + pal + k;
  if (TX78.has(K)) return TX78.get(K);
  const mk = fn => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.lineCap = g.lineJoin = 'round';
      g.fillStyle = g.strokeStyle = '#fff';
      fn(g);
      return g.getImageData(0, 0, w, h).data;
    },
    A = mk(sil),
    B = det ? mk(det) : null,
    n = w * h,
    I = new Float32Array(n),
    O = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = A[i * 4 + 3] / 255;
    I[i] = a > 0.5 ? 99 : 0;
    O[i] = a > 0.5 ? 0 : 99;
  }
  for (const F of [I, O]) {
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        F[i] = Math.min(F[i], F[i - 1] + 1, F[i - w] + 1, F[i - w - 1] + 1.4, F[i - w + 1] + 1.4);
      }
    for (let y = h - 2; y > 0; y--)
      for (let x = w - 2; x > 0; x--) {
        const i = y * w + x;
        F[i] = Math.min(F[i], F[i + 1] + 1, F[i + w] + 1, F[i + w + 1] + 1.4, F[i + w - 1] + 1.4);
      }
  }
  const im = tela78(w, h, d => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const j = y * w + x,
          i = j * 4,
          D = I[j],
          E = O[j];
        let c, a;
        if (D > 0) {
          c =
            ((o.b ?? 0.08) + 0.2 * (1 - y / h) + 0.2 * RU78(x * 0.13 + 20, y * 0.13 + 20)) * (o.esc ?? 1) +
            0.62 * Math.exp(-(D - 1) / 2) +
            0.16 * Math.exp(-D / 9);
          a = o.a ?? 0.95;
          if (B) {
            const q = B[i + 3] / 255;
            c += ((q * (B[i] - B[i + 2])) / 255) * 0.85;
          }
        } else {
          if (E > 24) continue;
          c = 0.44;
          a = Math.exp(-E / (o.halo || 5.5)) * 0.62;
        }
        const bo = Math.min(x, y, w - 1 - x, h - 1 - y);
        calor78(pal, clamp01(c), d, i);
        d[i + 3] = 255 * clamp01(a) * clamp01(bo / 6);
      }
  });
  TX78.set(K, im);
  return im;
}
/* desenha uma forma centrada: im, x, y, altura, giro, espelho, alfa, luz */
function poe80(g, im, x, y, H, a = 0, l = 1, al = 1, luz = 0.28) {
  const z = H / im.height,
    w = im.width * z;
  comA(g, al, () =>
    em(g, x, y, a, l, 1, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(im, -w / 2, -H / 2, w, H);
      if (luz) soma(g, () => comA(g, luz, () => g.drawImage(im, -w / 2, -H / 2, w, H)));
    }),
  );
}
const cap80 = (g, L, w) => {
    g.lineWidth = w;
    g.beginPath();
    L.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.stroke();
  },
  pol80 = (g, L) => {
    g.beginPath();
    L.forEach(p => (p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p)));
    g.closePath();
    g.fill();
  };
/* punho (soco para a direita) e palma aberta (dedos para cima) */
const punho80 = pal =>
  forma80(
    'punho',
    200,
    150,
    pal,
    g => {
      cap80(
        g,
        [
          [34, 80],
          [80, 76],
        ],
        58,
      );
      g.beginPath();
      g.roundRect(70, 26, 104, 102, 26);
      g.fill();
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.roundRect(118, 22 + i * 26, 66, 27, 13);
        g.fill();
      }
    },
    g => {
      g.strokeStyle = '#00f';
      for (let i = 1; i < 4; i++)
        cap80(
          g,
          [
            [122, 22 + i * 26],
            [180, 22 + i * 26],
          ],
          3.4,
        );
      cap80(
        g,
        [
          [122, 30],
          [116, 74],
          [124, 122],
        ],
        4,
      );
      cap80(
        g,
        [
          [84, 104],
          [130, 92],
          [146, 100],
        ],
        4,
      );
      g.strokeStyle = '#f00';
      for (let i = 0; i < 4; i++)
        cap80(
          g,
          [
            [164, 30 + i * 26],
            [174, 33 + i * 26],
          ],
          6,
        );
      cap80(
        g,
        [
          [88, 96],
          [128, 84],
        ],
        4,
      );
    },
  );
const palma80 = (pal, esc) =>
  forma80(
    esc ? 'palmaS' : 'palma',
    170,
    200,
    pal,
    g => {
      g.beginPath();
      g.roundRect(42, 92, 88, 88, 32);
      g.fill();
      for (const [x0, y0, x1, y1, w] of [
        [56, 110, 46, 46, 21],
        [76, 104, 73, 24, 22],
        [97, 104, 100, 27, 22],
        [117, 110, 126, 48, 19],
        [52, 148, 18, 104, 23],
      ])
        cap80(
          g,
          [
            [x0, y0],
            [x1, y1],
          ],
          w,
        );
    },
    g => {
      g.strokeStyle = '#00f';
      cap80(
        g,
        [
          [60, 118],
          [88, 124],
          [118, 116],
        ],
        3,
      );
      g.strokeStyle = '#f00';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(87, 140, 17, 0, TAU);
      g.stroke();
      g.fillStyle = '#f00';
      g.beginPath();
      g.arc(87, 140, 7, 0, TAU);
      g.fill();
    },
    esc ? { esc: 0.28, halo: 7 } : {},
  );
/* cabeça de dragão, olhando para a direita */
const drag80 = pal =>
  forma80(
    'drag',
    230,
    170,
    pal,
    g => {
      pol80(g, [
        [8, 118],
        [40, 74, 74, 62],
        [96, 44, 126, 44],
        [150, 46, 168, 58],
        [196, 60, 214, 74],
        [218, 84, 208, 90],
        [176, 92, 150, 94],
        [144, 98, 152, 104],
        [180, 108, 196, 112],
        [194, 122, 178, 126],
        [146, 132, 120, 124],
        [84, 122, 60, 150],
      ]);
      for (const [a, b, c, d, e, f] of [
        [106, 50, 74, 34, 30, 10],
        [92, 56, 58, 50, 14, 40],
        [84, 68, 50, 72, 10, 74],
      ])
        pol80(g, [
          [a, b],
          [c, d, e, f],
          [c + 14, d + 16, a - 14, b + 18],
        ]);
      pol80(g, [
        [112, 122],
        [100, 140, 84, 152],
        [118, 146, 134, 126],
      ]);
    },
    g => {
      g.fillStyle = '#f00';
      g.beginPath();
      g.ellipse(140, 66, 9, 5, 0.3, 0, TAU);
      g.fill();
      g.fillStyle = '#00f';
      g.fillRect(139, 61, 3, 10);
      g.beginPath();
      g.arc(203, 74, 3, 0, TAU);
      g.fill();
      g.strokeStyle = '#f00';
      for (const x of [160, 172, 184, 196])
        cap80(
          g,
          [
            [x, 92],
            [x + 2, 98],
          ],
          4,
        );
      g.strokeStyle = '#00f';
      cap80(
        g,
        [
          [124, 56],
          [142, 54],
          [156, 62],
        ],
        4,
      );
      cap80(
        g,
        [
          [96, 66],
          [104, 90],
          [96, 112],
        ],
        3,
      );
      g.strokeStyle = '#f00';
      cap80(
        g,
        [
          [60, 84],
          [84, 74],
        ],
        3,
      );
    },
  );
/* corpo de serpente de luz seguindo pontos (velho → novo), com cabeça de dragão */
function serpe80(g, P0, w, pal, a, cab) {
  if (P0.length < 4) return;
  const p = PAL3[pal],
    n = P0.length,
    A = [],
    B = [];
  for (let i = 0; i < n; i++) {
    const q = i / (n - 1),
      c = P0[Math.min(n - 1, i + 1)],
      b = P0[Math.max(0, i - 1)],
      z = Math.atan2(c[1] - b[1], c[0] - b[0]),
      l = w * 0.5 * Math.pow(Math.sin((Math.min(1, q * 1.25) * Math.PI) / 2), 0.8);
    A.push([P0[i][0] - Math.sin(z) * l, P0[i][1] + Math.cos(z) * l]);
    B.push([P0[i][0] + Math.sin(z) * l, P0[i][1] - Math.cos(z) * l]);
  }
  comA(g, a, () => {
    g.fillStyle = p[0];
    g.beginPath();
    A.forEach((c, i) => (i ? g.lineTo(...c) : g.moveTo(...c)));
    B.slice()
      .reverse()
      .forEach(c => g.lineTo(...c));
    g.fill();
    soma(g, () => {
      comA(g, 0.55, () => {
        g.fillStyle = p[1];
        g.fill();
      });
      fio(g, A, [
        [5, p[1], 0.6],
        [2, p[3], 0.95],
      ]);
      fio(g, B, [
        [5, p[1], 0.6],
        [2, p[3], 0.95],
      ]);
      for (let i = 2; i < n - 1; i += 2) fio(g, [A[i], P0[Math.min(n - 1, i + 1)], B[i]], [[1.6, p[2], 0.75]]);
    });
  });
  fita80(g, P0, w * 0.5, pal, a * 0.7);
  const e = P0[n - 1],
    b = P0[n - 3],
    z = Math.atan2(e[1] - b[1], e[0] - b[0]),
    l = Math.cos(z) < 0 ? -1 : 1;
  em(g, e[0] + Math.cos(z) * cab * 0.22, e[1] + Math.sin(z) * cab * 0.22, z, 1, l, () =>
    poe80(g, drag80(pal), 0, 0, cab, 0, 1, a),
  );
}
/* pétala de luz e flor de lótus aberta (ab 0..1) */
const pet80 = pal =>
  forma80(
    'pet',
    72,
    150,
    pal,
    g =>
      pol80(g, [
        [36, 142],
        [2, 92, 10, 56],
        [18, 26, 36, 8],
        [54, 26, 62, 56],
        [70, 92, 36, 142],
      ]),
    g => {
      g.strokeStyle = '#f00';
      cap80(
        g,
        [
          [36, 136],
          [36, 34],
        ],
        2.4,
      );
      g.globalAlpha = 0.5;
      for (const l of [-1, 1])
        cap80(
          g,
          [
            [36, 128],
            [36 + l * 14, 84],
            [36 + l * 9, 46],
          ],
          2,
        );
    },
    { b: 0.1, halo: 4, a: 0.92 },
  );
function lotus80(g, x, y, R, pal, ab, a = 1) {
  const im = pet80(pal);
  g.imageSmoothingEnabled = true;
  for (const [n, l0, e, off] of [
    [11, 1, 1, 0],
    [9, 0.84, 0.74, 0.5],
    [7, 0.66, 0.46, 0],
    [3, 0.5, 0.2, 0],
  ])
    for (let i = 0; i < n; i++) {
      const q = n > 1 ? (i - (n - 1) / 2) / ((n - 1) / 2) : 0,
        z = q * 1.5 * e * (0.25 + 0.75 * ab),
        l = R * l0 * (1 - 0.24 * Math.abs(q) * ab);
      comA(g, a, () => em(g, x + q * R * 0.1, y, z, 1, 1, () => g.drawImage(im, -l * 0.24, -l, l * 0.48, l * 1.05)));
    }
}
function petalas80(x, y, n, pal, o = {}) {
  const L = Array.from({ length: nq(n) }, () => [
    rnd(0, 6),
    rnd(0.4, 1) * (o.v || 120),
    rnd(0, 6),
    rnd(-6, 6),
    rnd(0.7, 1.3) * (o.s || 11),
    rnd(0, 0.2),
  ]);
  f3(o.life || 900, (g, k, tm) => {
    const im = pet80(pal);
    g.imageSmoothingEnabled = true;
    for (const [z, v, r, w, s, d] of L) {
      const q = clamp01((k - d) / (1 - d));
      if (q <= 0) continue;
      const e = v * eo(q),
        X = x + Math.cos(z + q * (o.giro || 0.8)) * e,
        Y = y + Math.sin(z + q * (o.giro || 0.8)) * e * 0.6 - (o.up || 24) * q;
      comA(g, 1 - q * q, () =>
        em(g, X, Y, r + w * q, 1, 0.5 + 0.5 * Math.abs(Math.sin(tm / 140 + r)), () =>
          g.drawImage(im, -s * 0.5, -s, s, s * 2),
        ),
      );
    }
  });
}
/* fantasma, olho, cristal, asa de dragão */
const fant80 = pal =>
  forma80(
    'fant',
    150,
    200,
    pal,
    g => {
      g.beginPath();
      g.moveTo(75, 10);
      g.bezierCurveTo(118, 10, 126, 52, 122, 84);
      g.bezierCurveTo(140, 96, 146, 118, 138, 130);
      g.bezierCurveTo(130, 126, 124, 120, 118, 118);
      g.bezierCurveTo(112, 148, 104, 168, 78, 194);
      g.bezierCurveTo(74, 172, 52, 156, 34, 118);
      g.bezierCurveTo(26, 120, 20, 126, 12, 130);
      g.bezierCurveTo(4, 116, 12, 96, 28, 84);
      g.bezierCurveTo(24, 52, 32, 10, 75, 10);
      g.fill();
    },
    g => {
      g.fillStyle = '#00f';
      for (const l of [-1, 1]) {
        g.beginPath();
        g.ellipse(75 + l * 19, 56, 12, 17, l * 0.25, 0, TAU);
        g.fill();
      }
      g.beginPath();
      g.ellipse(75, 94, 11, 17, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#f00';
      for (const l of [-1, 1]) {
        g.beginPath();
        g.arc(75 + l * 18, 58, 4.6, 0, TAU);
        g.fill();
      }
    },
    { b: 0.12, a: 0.85, halo: 8 },
  );
const olho80 = pal =>
  forma80(
    'olho',
    260,
    150,
    pal,
    g => {
      g.beginPath();
      g.moveTo(10, 75);
      g.quadraticCurveTo(130, -34, 250, 75);
      g.quadraticCurveTo(130, 184, 10, 75);
      g.fill();
    },
    g => {
      g.strokeStyle = '#f00';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(130, 75, 43, 0, TAU);
      g.stroke();
      g.lineWidth = 2;
      for (let i = 0; i < 26; i++) {
        const z = (i / 26) * TAU;
        cap80(
          g,
          [
            [130 + Math.cos(z) * 20, 75 + Math.sin(z) * 20],
            [130 + Math.cos(z) * 38, 75 + Math.sin(z) * 38],
          ],
          2.4,
        );
      }
      g.fillStyle = '#00f';
      g.beginPath();
      g.ellipse(130, 75, 9, 30, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#f00';
      g.beginPath();
      g.arc(118, 58, 6, 0, TAU);
      g.fill();
    },
    { b: 0.04, halo: 9 },
  );
const crist80 = pal =>
  forma80(
    'crist',
    90,
    200,
    pal,
    g =>
      pol80(g, [
        [45, 6],
        [78, 60],
        [66, 194],
        [24, 194],
        [12, 60],
      ]),
    g => {
      g.strokeStyle = '#f00';
      cap80(
        g,
        [
          [45, 8],
          [36, 66],
          [42, 192],
        ],
        2.4,
      );
      cap80(
        g,
        [
          [14, 60],
          [36, 66],
          [76, 60],
        ],
        2,
      );
      g.fillStyle = 'rgba(0,0,255,.35)';
      pol80(g, [
        [36, 66],
        [76, 60],
        [66, 192],
        [42, 192],
      ]);
    },
    { b: 0.2, a: 0.93 },
  );
const asad80 = pal =>
  forma80(
    'asad',
    230,
    190,
    pal,
    g => {
      g.beginPath();
      g.moveTo(8, 120);
      g.quadraticCurveTo(30, 50, 92, 16);
      g.quadraticCurveTo(160, 14, 222, 60);
      g.quadraticCurveTo(188, 74, 186, 118);
      g.quadraticCurveTo(156, 104, 136, 146);
      g.quadraticCurveTo(110, 122, 82, 172);
      g.quadraticCurveTo(66, 130, 8, 120);
      g.fill();
    },
    g => {
      g.strokeStyle = '#f00';
      for (const q of [
        [222, 60],
        [186, 116],
        [136, 144],
        [82, 168],
      ])
        cap80(g, [[92, 18], q], 3);
      cap80(
        g,
        [
          [10, 118],
          [40, 60],
          [92, 18],
        ],
        5,
      );
    },
    { b: 0.1 },
  );
function asaD80(g, x, y, R, lado, pal, ab, a = 1) {
  const im = asad80(pal),
    z = R / 200;
  comA(g, a, () =>
    em(g, x, y, 0, lado, 1, () =>
      em(g, 0, 0, (1 - ab) * 0.9 - 0.1, z * (0.35 + 0.65 * ab), z, () => {
        g.imageSmoothingEnabled = true;
        g.drawImage(im, -10, -122);
        soma(g, () => comA(g, 0.3, () => g.drawImage(im, -10, -122)));
      }),
    ),
  );
}
/* fênix de frente, ave em voo (vista de cima, para a direita), floco de neve */
const fenix80 = pal =>
  forma80(
    'fenix',
    300,
    260,
    pal,
    g => {
      for (const l of [-1, 1])
        for (let i = 0; i < 9; i++) {
          const w = i / 8,
            z = -1.2 + w * 1.5,
            L = 140 * (1 - w * 0.42),
            bx = 150 + l * 12,
            by = 96 + w * 26,
            ex = bx + l * Math.cos(z) * L,
            ey = by + Math.sin(z) * L;
          g.beginPath();
          g.moveTo(bx, by - 9);
          g.quadraticCurveTo((bx + ex) / 2, (by + ey) / 2 - 22, ex, ey);
          g.quadraticCurveTo((bx + ex) / 2, (by + ey) / 2 + 12, bx, by + 12);
          g.fill();
        }
      pol80(g, [
        [150, 44],
        [166, 56, 164, 78],
        [176, 110, 162, 146],
        [150, 166],
        [138, 146],
        [124, 110, 136, 78],
        [134, 56, 150, 44],
      ]);
      for (let i = -2; i < 3; i++)
        pol80(g, [
          [150 + i * 5, 140],
          [150 + i * 20, 196, 150 + i * 30, 252 - Math.abs(i) * 12],
          [150 + i * 12 - 6, 200, 144 + i * 5, 146],
        ]);
      for (let i = -1; i < 2; i++)
        cap80(
          g,
          [
            [150, 48],
            [150 + i * 10, 24 + Math.abs(i) * 5],
          ],
          4,
        );
    },
    g => {
      g.fillStyle = '#00f';
      for (const l of [-1, 1]) {
        g.beginPath();
        g.arc(150 + l * 6, 64, 3, 0, TAU);
        g.fill();
      }
      g.fillStyle = '#f00';
      pol80(g, [
        [145, 70],
        [155, 70],
        [150, 84],
      ]);
      g.beginPath();
      g.ellipse(150, 116, 9, 26, 0, 0, TAU);
      g.fill();
    },
    { halo: 8 },
  );
const ave80 = pal =>
  forma80(
    'ave',
    190,
    170,
    pal,
    g => {
      pol80(g, [
        [186, 85],
        [150, 74, 120, 76],
        [112, 34, 62, 4],
        [84, 46, 82, 78],
        [48, 80, 6, 56],
        [30, 84],
        [6, 114],
        [48, 90, 82, 92],
        [84, 124, 62, 166],
        [112, 136, 120, 94],
        [150, 96, 186, 85],
      ]);
    },
    g => {
      g.strokeStyle = '#f00';
      cap80(
        g,
        [
          [34, 85],
          [170, 85],
        ],
        3,
      );
      for (const l of [-1, 1])
        cap80(
          g,
          [
            [104, 85 + l * 8],
            [74, 85 + l * 66],
          ],
          2.4,
        );
    },
    { b: 0.16 },
  );
const floco80 = pal =>
  forma80(
    'floco',
    240,
    240,
    pal,
    g => {
      for (let i = 0; i < 6; i++) {
        g.save();
        g.translate(120, 120);
        g.rotate((i * TAU) / 6);
        cap80(
          g,
          [
            [0, 0],
            [0, -104],
          ],
          11,
        );
        for (const [d, l] of [
          [38, 24],
          [64, 32],
          [88, 17],
        ])
          for (const q of [-1, 1])
            cap80(
              g,
              [
                [0, -d],
                [q * l * 0.8, -d - l * 0.62],
              ],
              8,
            );
        g.restore();
      }
      g.beginPath();
      for (let i = 0; i < 6; i++) g.lineTo(120 + Math.cos((i * TAU) / 6) * 26, 120 + Math.sin((i * TAU) / 6) * 26);
      g.closePath();
      g.fill();
    },
    null,
    { b: 0.3, halo: 7 },
  );
/* sino, lua crescente, árvore, cogumelo, portão */
const sino80 = pal =>
  forma80(
    'sino',
    190,
    210,
    pal,
    g => {
      g.beginPath();
      g.moveTo(95, 22);
      g.bezierCurveTo(150, 24, 142, 96, 152, 132);
      g.quadraticCurveTo(158, 152, 178, 166);
      g.lineTo(12, 166);
      g.quadraticCurveTo(32, 152, 38, 132);
      g.bezierCurveTo(48, 96, 40, 24, 95, 22);
      g.fill();
      g.beginPath();
      g.arc(95, 20, 11, 0, TAU);
      g.fill();
      g.beginPath();
      g.arc(95, 176, 17, 0, TAU);
      g.fill();
    },
    g => {
      g.strokeStyle = '#f00';
      cap80(
        g,
        [
          [40, 130],
          [150, 130],
        ],
        4,
      );
      cap80(
        g,
        [
          [24, 154],
          [166, 154],
        ],
        4,
      );
      cap80(
        g,
        [
          [95, 58],
          [95, 108],
        ],
        6,
      );
      cap80(
        g,
        [
          [74, 78],
          [116, 78],
        ],
        6,
      );
    },
  );
const cresc80 = pal =>
  forma80(
    'cresc',
    150,
    150,
    pal,
    g => {
      g.beginPath();
      g.arc(75, 75, 62, 0, TAU);
      g.fill();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath();
      g.arc(103, 62, 52, 0, TAU);
      g.fill();
    },
    null,
    { b: 0.3, halo: 8 },
  );
const arv80 = pal =>
  forma80(
    'arv',
    360,
    380,
    pal,
    g => {
      let sd = 3;
      const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
        ga = (x, y, a, l, w, n) => {
          const X = x + Math.cos(a) * l,
            Y = y + Math.sin(a) * l;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + Math.cos(a - 0.2) * l * 0.5, y + Math.sin(a - 0.2) * l * 0.5, X, Y);
          g.stroke();
          if (n <= 0) {
            for (let i = 0; i < 3; i++) {
              g.beginPath();
              g.ellipse(X + (rr() - 0.5) * 30, Y + (rr() - 0.5) * 26, 13, 7, rr() * 3, 0, TAU);
              g.fill();
            }
            return;
          }
          const m = n > 3 ? 3 : 2;
          for (let i = 0; i < m; i++)
            ga(X, Y, a + (i - (m - 1) / 2) * 0.66 + (rr() - 0.5) * 0.3, l * (0.68 + rr() * 0.1), w * 0.62, n - 1);
        };
      ga(180, 340, -1.571, 84, 34, 4);
      for (const l of [-1, 1])
        for (let i = 0; i < 3; i++) {
          g.lineWidth = 15 - i * 4;
          g.beginPath();
          g.moveTo(180, 318);
          g.quadraticCurveTo(180 + l * 30, 336 + i * 5, 180 + l * (56 + i * 26), 350 + i * 7);
          g.stroke();
        }
    },
    g => {
      g.strokeStyle = '#f00';
      cap80(
        g,
        [
          [180, 336],
          [177, 250],
        ],
        5,
      );
      cap80(
        g,
        [
          [180, 300],
          [194, 262],
        ],
        3,
      );
    },
    { b: 0.2, halo: 9 },
  );
const cog80 = pal =>
  forma80(
    'cog',
    110,
    120,
    pal,
    g => {
      g.beginPath();
      g.moveTo(8, 62);
      g.bezierCurveTo(10, 4, 100, 4, 102, 62);
      g.quadraticCurveTo(55, 76, 8, 62);
      g.fill();
      pol80(g, [
        [44, 62],
        [48, 90, 38, 112],
        [55, 118, 72, 112],
        [62, 90, 66, 62],
      ]);
    },
    g => {
      g.fillStyle = '#f00';
      for (const [x, y, r] of [
        [36, 40, 8],
        [62, 28, 7],
        [80, 48, 6],
      ]) {
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
      }
    },
  );
const port80 = pal =>
  forma80(
    'port',
    130,
    280,
    pal,
    g => {
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(16, 270);
      g.lineTo(16, 92);
      g.quadraticCurveTo(44, 24, 118, 14);
      g.lineTo(118, 270);
      g.closePath();
      g.stroke();
      for (let i = 0; i < 4; i++)
        cap80(
          g,
          [
            [36 + i * 20, 262],
            [36 + i * 20, 62 - i * 11],
          ],
          7,
        );
      cap80(
        g,
        [
          [16, 176],
          [118, 176],
        ],
        8,
      );
      for (let i = 0; i < 2; i++) {
        g.lineWidth = 6;
        g.beginPath();
        g.arc(44 + i * 46, 148, 17, 0, TAU);
        g.stroke();
      }
    },
    null,
    { b: 0.34, halo: 6 },
  );
/* lua cheia com crateras */
const lua80t = pal =>
  pinta80('U' + pal, 256, 256, (d, W) => {
    const Q = [
      [-0.3, -0.35, 0.22],
      [0.34, -0.12, 0.3],
      [-0.14, 0.3, 0.26],
      [0.4, 0.48, 0.16],
      [-0.6, 0.1, 0.14],
      [0.1, -0.62, 0.15],
      [-0.44, 0.62, 0.13],
      [0.68, -0.44, 0.11],
    ];
    for (let j = 0; j < W; j++)
      for (let k = 0; k < W; k++) {
        const X = (k - 127.5) / 112,
          Y = (j - 127.5) / 112,
          r = Math.hypot(X, Y),
          i = (j * W + k) * 4;
        let c, a;
        if (r < 1) {
          const z = Math.sqrt(1 - r * r);
          c = 0.2 + 0.5 * clamp01(z * 0.7 - X * 0.34 - Y * 0.38) + 0.2 * (RU78(X * 8 + 30, Y * 8 + 30) - 0.5);
          for (const [qx, qy, qr] of Q) {
            const e = Math.hypot(X - qx, Y - qy) / qr;
            if (e < 1) c -= 0.14 * (1 - Math.pow(e, 4));
            else if (e < 1.22) c += 0.1 * (1 - (e - 1) / 0.22);
          }
          c += 0.4 * Math.pow(r, 14);
          a = clamp01((1 - r) * 50);
        } else {
          c = 0.5;
          a = Math.exp(-(r - 1) * 20) * 0.8;
        }
        calor78(pal, clamp01(c), d, i);
        d[i + 3] = 255 * clamp01(a);
      }
  });
function lua80(g, x, y, R, pal, a = 1, rot = 0, luz = 0.12) {
  const im = lua80t(pal),
    z = R * 1.143;
  comA(g, a, () =>
    em(g, x, y, rot, 1, 1, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(im, -z, -z, z * 2, z * 2);
      if (luz) soma(g, () => comA(g, luz, () => g.drawImage(im, -z, -z, z * 2, z * 2)));
    }),
  );
}
/* formas de sombra: miolo preto, borda acesa */
const flec80 = pal =>
  forma80(
    'flec',
    260,
    70,
    pal,
    g => {
      cap80(
        g,
        [
          [24, 35],
          [214, 35],
        ],
        7,
      );
      pol80(g, [
        [252, 35],
        [200, 12],
        [214, 35],
        [200, 58],
      ]);
      for (const l of [-1, 1])
        for (let i = 0; i < 3; i++)
          pol80(g, [
            [30 + i * 17, 35],
            [10 + i * 17, 35 + l * 22],
            [24 + i * 17, 35 + l * 22],
            [46 + i * 17, 35],
          ]);
    },
    null,
    { esc: 0.3 },
  );
const corv80 = pal =>
  forma80(
    'corv',
    220,
    180,
    pal,
    g => {
      pol80(g, [
        [212, 86],
        [186, 76, 172, 80],
        [150, 72, 126, 78],
        [122, 40, 78, 6],
        [84, 30, 72, 26],
        [80, 46, 62, 44],
        [78, 62, 70, 84],
        [40, 88, 6, 76],
        [22, 92],
        [4, 100],
        [26, 106],
        [12, 118],
        [60, 108, 82, 104],
        [92, 132, 74, 174],
        [92, 158, 96, 164],
        [108, 146, 112, 152],
        [132, 122, 132, 100],
        [160, 104, 180, 94],
      ]);
    },
    g => {
      g.fillStyle = '#f00';
      g.beginPath();
      g.arc(178, 85, 4.5, 0, TAU);
      g.fill();
    },
    { esc: 0.3, halo: 7 },
  );
const vult80 = pal =>
  forma80(
    'vult',
    200,
    250,
    pal,
    g => {
      pol80(g, [
        [100, 8],
        [146, 20, 146, 72],
        [178, 96, 186, 150],
        [180, 200, 192, 244],
        [168, 226, 158, 242],
        [140, 222, 126, 246],
        [108, 224, 96, 244],
        [76, 222, 62, 244],
        [46, 222, 30, 240],
        [16, 220, 8, 242],
        [22, 196, 14, 150],
        [22, 96, 54, 72],
        [54, 20, 100, 8],
      ]);
    },
    g => {
      g.fillStyle = 'rgba(0,0,255,.9)';
      g.beginPath();
      g.ellipse(100, 58, 25, 32, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#f00';
      for (const l of [-1, 1])
        pol80(g, [
          [100 + l * 5, 58],
          [100 + l * 19, 50],
          [100 + l * 15, 62],
        ]);
      g.strokeStyle = 'rgba(255,0,0,.5)';
      for (const l of [-1, 1])
        cap80(
          g,
          [
            [100 + l * 20, 94],
            [100 + l * 34, 160],
            [100 + l * 30, 230],
          ],
          2,
        );
    },
    { esc: 0.3, halo: 9 },
  );
const foice80 = pal =>
  forma80(
    'foice',
    260,
    260,
    pal,
    g => {
      cap80(
        g,
        [
          [64, 250],
          [126, 38],
        ],
        9,
      );
      g.beginPath();
      g.moveTo(112, 36);
      g.quadraticCurveTo(222, 2, 252, 132);
      g.quadraticCurveTo(206, 62, 124, 66);
      g.closePath();
      g.fill();
      g.beginPath();
      g.arc(120, 46, 13, 0, TAU);
      g.fill();
    },
    null,
    { esc: 0.35, halo: 8 },
  );
const boca80 = pal =>
  forma80(
    'boca',
    220,
    120,
    pal,
    g => {
      g.beginPath();
      g.moveTo(8, 74);
      g.quadraticCurveTo(110, -46, 212, 74);
      for (let i = 0; i < 9; i++) {
        const x = 212 - i * 22.6;
        g.lineTo(x - 11, i % 2 ? 98 : 112);
        g.lineTo(x - 22.6, 74);
      }
      g.closePath();
      g.fill();
    },
    null,
    { esc: 0.3, halo: 8 },
  );

export {
  poca78,
  lamina80,
  prep78,
  pilares80,
  feixe80,
  domo80,
  plasma80,
  poca80,
  selo80,
  fita80,
  espada80,
  espiral80,
  tiro80,
  classe80,
  cav80,
  nevoa80,
  tufos80,
  caveira80,
  pena80t,
  mar80t,
  esc80t,
  martelo80,
  asa80,
  pilar80,
  escudo80,
  espinho80,
  corrente80,
  mur80t,
  muro80,
  pet80,
  palma80,
  petalas80,
  lotus80,
  poe80,
  drag80,
  serpe80,
  punho80,
  olho80,
  fant80,
  asad80,
  asaD80,
  crist80,
  raio80,
  ave80,
  floco80,
  fenix80,
  cresc80,
  lua80t,
  lua80,
  cog80,
  arv80,
  port80,
  sino80,
  boca80,
  foice80,
  vult80,
  corv80,
  flec80,
};
