import './espiritos-selos.js'; // ordem de carga
import { now } from '../../core/estado.js';
import { rnd } from './particulas.js';
import { f3, oval, PAL3, eo, hsh, poly, TAU, nq, clamp01 } from './pecas.js';
import { EST, SPG } from '../magias/receitas.js';
import { env, comA, soma, em, nucleo } from '../magias/desenho/base.js';
/* =====================================================================
   LUZ v78 — peças novas para os golpes, na mesma linguagem da arqueira:
   nada de contorno; núcleo branco quente, brilho somado, fios de luz,
   brasas e estouro em raios. As texturas são pintadas pixel a pixel uma
   única vez (por cor) e depois só desenhadas.
   ===================================================================== */
PAL3.ruina = ['#1c0408', '#c81c14', '#ff7a2e', '#fff1c4'];
SPG.ruina = 'chama';
EST.ruina = 'fogo';
const TX78 = new Map(),
  hx78 = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const RU78 = (() => {
  const N = 128,
    A = new Float32Array(N * N);
  for (let i = 0; i < A.length; i++) A[i] = hsh(i * 1.37 + 3);
  return (x, y) => {
    x = ((x % N) + N) % N;
    y = ((y % N) + N) % N;
    const i = x | 0,
      j = y | 0,
      u = x - i,
      v = y - j,
      i1 = (i + 1) % N,
      j1 = (j + 1) % N,
      s = u * u * (3 - 2 * u),
      t = v * v * (3 - 2 * v);
    return (A[j * N + i] * (1 - s) + A[j * N + i1] * s) * (1 - t) + (A[j1 * N + i] * (1 - s) + A[j1 * N + i1] * s) * t;
  };
})();
/* cor por calor: 0 = escuro, 1 = branco quente */
const calor78 = (pal, h, o, i) => {
  const p = calor78.c[pal] || (calor78.c[pal] = PAL3[pal].map(hx78).concat([[255, 255, 255]])),
    q = clamp01(h) * 4,
    a = Math.min(3, q | 0),
    f = q - a;
  for (let c = 0; c < 3; c++) o[i + c] = p[a][c] * (1 - f) + p[a + 1][c] * f;
};
calor78.c = {};
const tela78 = (w, h, fn) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d'),
    d = g.createImageData(w, h);
  fn(d.data, w, h);
  g.putImageData(d, 0, 0);
  return c;
};
/* CORTE CURVO: 12 quadros. A borda de fora é a lâmina; por dentro ficam fios que se desfazem. esc = quanto o miolo é escuro (0 = só luz) */
function cortes78(pal, esc) {
  const k = 'c' + pal + esc;
  if (TX78.has(k)) return TX78.get(k);
  const S = 256,
    F = {},
    AB = 3.7; // cada quadro só é pintado quando precisa
  for (let f = 0; f < 12; f++)
    Object.defineProperty(F, f, {
      configurable: true,
      get() {
        const v = quadro(f);
        Object.defineProperty(F, f, { value: v });
        return v;
      },
    });
  function quadro(f) {
    return tela78(S, S, d => {
      const t = f / 11,
        h = 1 - Math.pow(1 - Math.min(1, t * 2.3), 3),
        tl = Math.pow(clamp01((t - 0.22) / 0.78), 1.5) * 0.96,
        ero = clamp01((t - 0.3) / 0.7);
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const X = x - 128,
            Y = y - 128,
            r = Math.hypot(X, Y) / 122;
          if (r > 1.04 || r < 0.28) continue;
          let a = Math.atan2(Y, X);
          if (a < 0) a += TAU;
          const th = a / AB;
          if (th > 1) continue;
          const u = (th - tl) / Math.max(0.02, h - tl);
          if (u <= 0 || u >= 1) continue;
          const w = 0.62 * Math.pow(u, 0.85) * Math.pow(1 - u, 0.22) * (1 - ero * 0.45);
          if (w < 0.01) continue;
          const v = (1 - r) / w;
          if (v < -0.06 || v > 1) continue;
          const fi = RU78(r * 74, th * 5 + f * 0.12),
            fi2 = RU78(r * 30 + 40, th * 3),
            i = (y * S + x) * 4;
          let al = v < 0 ? 1 + v / 0.06 : 1,
            q = Math.pow(1 - Math.max(0, v), 5) * 0.72 + Math.pow(1 - Math.max(0, v), 1.6) * 0.3;
          const fio = Math.pow(fi, 2.4) * (1 - v) * 1.3;
          let c = q * 1.02 + fio * 0.5 + Math.pow(u, 9) * 0.4 * (1 - v);
          al *= clamp01((q * 1.5 + fio * 1.3 + esc * Math.pow(1 - v, 0.6) * (0.5 + fi2) * 1.5) * (1 - ero * 0.5));
          al *= clamp01((fi * 0.6 + fi2 * 0.6 + (1 - v) * 0.5 - ero * 1.05) * 4 + 0.2);
          if (esc && v > 0.1) c *= 1 - esc * 0.85 * Math.min(1, (v - 0.1) * 5) * (1 - Math.pow(fi, 2) * 1.1);
          calor78(pal, c, d, i);
          d[i + 3] = 255 * clamp01(al) * Math.min(1, u * 5);
        }
    });
  }
  TX78.set(k, F);
  return F;
}
/* TALHO: corte reto que fica aberto no ar. Miolo preto (esc) ou branco, beira em brasa e fios ao longo */
function talho78(pal, esc) {
  const k = 't' + pal + esc;
  if (TX78.has(k)) return TX78.get(k);
  const c = tela78(512, 112, (d, W, H) => {
    for (let x = 0; x < W; x++) {
      const u = (x / W) * 2 - 1,
        e = Math.pow(1 - u * u, 1.1),
        h = e * (0.15 + 0.07 * RU78(x * 0.09, 3) + 0.04 * RU78(x * 0.3, 9));
      for (let y = 0; y < H; y++) {
        const v = Math.abs((y / H) * 2 - 1),
          i = (y * W + x) * 4;
        if (h < 0.004) continue;
        const q = v / h,
          fi = RU78(y * 0.9, x * 0.02 + 7),
          lu = Math.exp(-Math.max(0, v - h) * 9) * e;
        let c0, al;
        if (q < 1) {
          c0 = esc ? Math.pow(q, 5) * 1.1 : 1.05 - q * 0.25;
          al = 1;
        } else {
          c0 = (0.98 - (q - 1) * 0.22) * 0.9;
          al = lu * lu * (0.35 + 0.9 * Math.pow(fi, 2.2)) + Math.max(0, 1 - (q - 1) * 3);
        }
        calor78(pal, c0, d, i);
        d[i + 3] = 255 * clamp01(al) * Math.min(1, e * 4);
      }
    }
  });
  TX78.set(k, c);
  return c;
}
/* LÂMINA AMALDIÇOADA: aço preto com veias de brasa, ponta para a direita */
function lamina78(pal) {
  const k = 'l' + pal;
  if (TX78.has(k)) return TX78.get(k);
  const c = tela78(420, 96, (d, W, H) => {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4,
          v = (y - 48) / 48;
        let a = 0,
          c0 = 0;
        const s = (x - 92) / 320; // lâmina
        if (s > 0 && s < 1) {
          const w =
              (0.4 - 0.1 * s + 0.035 * Math.sin(s * 24) + (s < 0.1 ? 0.14 * (1 - s * 10) : 0)) *
              (s > 0.84 ? Math.pow((1 - s) / 0.16, 0.75) : 1),
            q = Math.abs(v - 0.03 * Math.sin(s * 9)) / w;
          if (q < 1) {
            a = 1;
            const ve = Math.pow(1 - Math.abs(RU78(s * 20, v * 5 + 20) - 0.5) * 2, 34),
              can = Math.exp(-Math.pow(q / 0.13, 2));
            c0 =
              0.015 +
              0.07 * (v < 0 ? 1 - q : 0.2) +
              ve * 0.7 +
              can * (0.12 + 0.75 * Math.pow(RU78(s * 34, 4), 1.6)) +
              Math.pow(q, 20) * 0.7;
          } else {
            const o = (q - 1) * w;
            a = Math.exp(-o * 13) * 0.55;
            c0 = 0.42;
          }
        }
        const gx = x - 88;
        if (Math.abs(gx) < 9 && Math.abs(v) < 0.86) {
          const q = Math.abs(v) / 0.86;
          if (Math.abs(gx + q * q * 9 - 2) < 7 - q * 4) {
            a = 1;
            c0 = 0.05 + 0.3 * Math.pow(1 - Math.abs(gx) / 9, 3);
          }
        }
        if (x > 26 && x < 84 && Math.abs(v) < 0.1) {
          a = 1;
          c0 = 0.03 + (x % 10 < 3 ? 0.16 : 0);
        }
        if (Math.hypot(x - 20, y - 48) < 10) {
          a = 1;
          c0 = 0.35 + 0.6 * Math.exp(-Math.hypot(x - 18, y - 45) / 3);
        }
        if (a > 0) {
          calor78(pal, c0, d, i);
          d[i + 3] = 255 * a;
        }
      }
  });
  TX78.set(k, c);
  return c;
}
/* ---------- uso ---------- */
/* mancha escura e macia embaixo do golpe: é ela que faz a luz aparecer de dia */
const MANCHA78 = tela78(96, 96, d => {
  for (let i = 0; i < 9216; i++) {
    const r = Math.hypot((i % 96) - 47.5, ((i / 96) | 0) - 47.5) / 47.5;
    d[i * 4] = 14;
    d[i * 4 + 1] = 4;
    d[i * 4 + 2] = 8;
    d[i * 4 + 3] = r < 1 ? 255 * Math.pow(1 - r * r, 1.6) : 0;
  }
});
let MAN78 = [];
function sombra78(x, y, R, life = 500, a = 0.6, delay = 0) {
  const t0 = now + (delay || 0);
  MAN78 = MAN78.filter(o => o[2] > now);
  if (MAN78.filter(o => Math.hypot(o[0] - x, o[1] - y) < 40).length > 1) return;
  MAN78.push([x, y, t0 + life * 0.8]);
  f3(
    life,
    (g, k) =>
      comA(g, a * Math.min(1, k * 9, (1 - k) * 2.6), () => {
        g.imageSmoothingEnabled = true;
        g.drawImage(MANCHA78, x - R, y - R * 0.72, R * 2, R * 1.44);
      }),
    { ground: 1, delay: delay || 0 },
  );
}
/* golpe curvo: R raio, a0 início, dir 1 ou -1, flat achata */
function golpe78(x, y, R, a0, pal, o = {}) {
  const F = cortes78(pal, o.esc ?? 0.9),
    z = R / 122;
  f3(
    o.life || 380,
    (g, k) => {
      const im = F[Math.min(11, (k * 12) | 0)];
      em(g, typeof x === 'function' ? x() : x, y, o.rot || 0, 1, o.flat || 1, () =>
        em(g, 0, 0, a0, z, z * (o.dir || 1), () => {
          g.imageSmoothingEnabled = true;
          g.drawImage(im, -128, -128);
          soma(g, () => comA(g, o.luz ?? 0.4, () => g.drawImage(im, -128, -128)));
        }),
      );
    },
    { delay: o.delay || 0 },
  );
  if (typeof x !== 'function') sombra78(x, y, R * 1.35, (o.life || 380) + 80, 0.5, o.delay);
}
/* talho reto: abre, fica e some afinando (ou estoura se fim) */
function risca78(x, y, a, L, pal, o = {}) {
  const im = talho78(pal, o.esc ?? 1),
    w = o.w || 40,
    life = o.life || 420,
    ab = o.ab || 70;
  f3(
    life,
    (g, k, tm) => {
      const u = eo(Math.min(1, tm / ab)),
        f = k > 0.55 ? (1 - k) / 0.45 : 1,
        tr = o.treme && k > 0.4 ? rnd(-1.6, 1.6) : 0,
        W = L * 2 * u,
        H = w * (tm < ab ? 1.7 - 0.7 * u : 1) * (o.incha ? 1 + k * 0.5 : f);
      em(g, x + tr, y + tr, a, 1, 1, () => {
        g.imageSmoothingEnabled = true;
        comA(g, Math.min(1, f * 2), () => {
          g.drawImage(im, -L + (o.lado ? 0 : L * (1 - u)), -H / 2, W, H);
          soma(g, () => comA(g, 0.6, () => g.drawImage(im, -L + (o.lado ? 0 : L * (1 - u)), -H / 2, W, H)));
        });
      });
    },
    { delay: o.delay || 0 },
  );
}
/* brasas que voam em curva e piscam */
function brasas78(x, y, n, pal, o = {}) {
  const p = PAL3[pal],
    L = Array.from({ length: nq(n) }, () => {
      const a = o.ang != null ? o.ang + rnd(-1, 1) * (o.ab ?? 0.6) : rnd(0, TAU),
        v = rnd(0.25, 1) * (o.v || 150);
      return [
        rnd(-1, 1) * (o.r || 4),
        rnd(-1, 1) * (o.r || 4) * 0.5,
        Math.cos(a) * v,
        Math.sin(a) * v * (o.flat || 0.8),
        rnd(1, 2.6) * (o.s || 1),
        rnd(0, 9),
        rnd(0.55, 1),
      ];
    }),
    gr = o.g ?? -60;
  f3(
    o.life || 760,
    (g, k, tm) =>
      soma(g, () => {
        for (const [dx, dy, vx, vy, z, s, m] of L) {
          const u = k / m;
          if (u >= 1) continue;
          const e = 1 - Math.pow(1 - u, 2.2),
            s2 = tm / 1000,
            X = x + dx + vx * e * 0.62 + Math.sin(s + tm / 130) * 5 * u,
            Y = y + dy + vy * e * 0.62 + gr * s2 * s2,
            q = (1 - u) * (0.6 + 0.4 * Math.sin(tm / 28 + s)),
            vv = (1 - u) * 0.07;
          g.globalAlpha = q;
          g.strokeStyle = p[u < 0.3 ? 3 : u < 0.65 ? 2 : 1];
          g.lineWidth = z * (1 - u * 0.5);
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(X, Y);
          g.lineTo(X - vx * vv, Y - (vy + gr * s2) * vv);
          g.stroke();
          if (z > 1.8) {
            g.globalAlpha = q * 0.35;
            g.fillStyle = p[1];
            g.beginPath();
            g.arc(X, Y, z * 3, 0, TAU);
            g.fill();
          }
        }
        g.globalAlpha = 1;
      }),
    { delay: o.delay || 0 },
  );
}
/* estouro em raios, igual ao impacto da flecha */
function estouro78(x, y, R, pal, o = {}) {
  sombra78(x, y, R * 1.7, (o.life || 400) + 220, 0.62, o.delay);
  const p = PAL3[pal],
    n = nq(o.n || 26),
    L = Array.from({ length: n }, (_, i) => [(i / n) * TAU + rnd(-0.12, 0.12), rnd(0.45, 1.15), rnd(0.5, 1.3)]);
  f3(
    o.life || 400,
    (g, k) => {
      const e = eo(k),
        f = 1 - k;
      soma(g, () => {
        nucleo(g, pal, x, y, R * (1.05 - k * 0.5), f * 1.1);
        for (const [c, w, q] of [
          [p[1], 9, 0.5],
          [p[2], 5, 0.8],
          [p[3], 2, 1],
        ]) {
          g.fillStyle = c;
          g.globalAlpha = q * Math.min(1, f * 1.6);
          g.beginPath();
          for (const [a, l, z] of L) {
            const r0 = R * 0.55 * e * l,
              r1 = R * (0.5 + 0.95 * e) * l,
              h = (w * z * f * R) / 60;
            g.moveTo(x + Math.cos(a) * r0 - Math.sin(a) * h, y + (Math.sin(a) * r0 + Math.cos(a) * h) * 0.86);
            g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 0.86);
            g.lineTo(x + Math.cos(a) * r0 + Math.sin(a) * h, y + (Math.sin(a) * r0 - Math.cos(a) * h) * 0.86);
          }
          g.fill();
        }
        g.globalAlpha = 1;
      });
    },
    { delay: o.delay || 0 },
  );
}
/* rachadura de brasa no chão, com luz subindo de dentro. P0 = pontos */
function racha78(P0, w, pal, o = {}) {
  const p = PAL3[pal],
    n = P0.length - 1,
    sd = Math.random() * 99,
    lado = (u, m) => {
      const A = [],
        B = [];
      for (let i = 0; i <= n * u; i++) {
        const a = P0[Math.max(0, i - 1)],
          b = P0[Math.min(n, i + 1)],
          z = Math.atan2(b[1] - a[1], b[0] - a[0]) + 1.571,
          h =
            w *
            m *
            Math.pow(1 - i / (n + 0.4), 0.6) *
            (0.35 + 1 * hsh(sd + i * 1.7 + (m > 1 ? 0.01 : 0))) *
            (o.dois ? Math.sin(((i + 0.3) / (n + 0.6)) * Math.PI) * 1.4 : 1);
        A.push([P0[i][0] + Math.cos(z) * h, P0[i][1] + Math.sin(z) * h * 0.6]);
        B.unshift([P0[i][0] - Math.cos(z) * h, P0[i][1] - Math.sin(z) * h * 0.6]);
      }
      return [...A, ...B];
    },
    life = o.life || 1300,
    ab = o.ab || 160;
  f3(
    life,
    (g, k, tm) => {
      const u = Math.min(1, tm / ab),
        q = Math.max(0, 1 - tm / (life * 0.7)),
        f = k > 0.6 ? (1 - k) / 0.4 : 1;
      comA(g, f, () => {
        poly(g, lado(u, 1.9), 'rgba(10,4,4,.55)');
        poly(g, lado(u, 1.15), '#0c0304');
        soma(g, () => {
          comA(g, q, () => {
            poly(g, lado(u, 1), p[1]);
            poly(g, lado(u, 0.62), p[2]);
            poly(g, lado(u, 0.26), p[3]);
          });
        });
      });
    },
    { ground: 1, delay: o.delay || 0 },
  );
  if (o.luz !== 0)
    f3(
      ab + 420,
      (g, k, tm) => {
        const f = 1 - k;
        soma(g, () => {
          for (let i = 1; i < n; i += 1) {
            if (tm < (ab * i) / n) continue;
            const [X, Y] = P0[i],
              h = (o.h || 60) * (0.5 + 0.7 * hsh(sd + i * 3)) * Math.min(1, (tm - (ab * i) / n) / 90),
              z = w * (1.1 + hsh(sd + i));
            const q = g.createLinearGradient(0, Y, 0, Y - h);
            q.addColorStop(0, p[2]);
            q.addColorStop(0.35, p[1]);
            q.addColorStop(1, 'rgba(0,0,0,0)');
            g.globalAlpha = f * f * 0.8;
            g.fillStyle = q;
            g.beginPath();
            g.moveTo(X - z, Y);
            g.lineTo(X - z * 0.4, Y - h);
            g.lineTo(X + z * 0.4, Y - h);
            g.lineTo(X + z, Y);
            g.fill();
          }
          g.globalAlpha = 1;
        });
      },
      { delay: o.delay || 0 },
    );
}
const trinca78 = (x, y, a, L, n = 8, flat = 0.55, ds = 0.52) => {
  const P0 = [[x, y]];
  let X = 0,
    Y = 0;
  for (let i = 0; i < n; i++) {
    const z = a + (i % 2 ? 1 : -1) * rnd(0.15, 1) * ds * 1.5;
    X += (Math.cos(z) * L) / n;
    Y += ((Math.sin(z) * L) / n) * flat;
    P0.push([x + X, y + Y]);
  }
  return P0;
};
/* a lâmina na tela: tam = comprimento */
function espada78(g, x, y, a, tam, pal, al = 1, luz = 0.5) {
  const im = lamina78(pal),
    z = tam / 420;
  comA(g, al, () =>
    em(g, x, y, a, z, z, () => {
      g.imageSmoothingEnabled = true;
      g.drawImage(im, -92, -48);
      soma(g, () => comA(g, luz, () => g.drawImage(im, -92, -48)));
    }),
  );
}
/* anéis finos em perspectiva */
const aneis78 = (x, y, R, pal, n = 2, w = 5) => {
  for (let i = 0; i < n; i++)
    f3(
      460,
      (g, k) => {
        const e = eo(k),
          f = 1 - k,
          p = PAL3[pal];
        comA(g, f * 0.7, () =>
          oval(g, x, y, R * e * (1 + i * 0.22), R * e * (1 + i * 0.22) * 0.5, p[0], w * 2.4 * f + 1),
        );
        comA(g, f, () => oval(g, x, y, R * e * (1 + i * 0.22), R * e * (1 + i * 0.22) * 0.5, p[1], w * 1.3 * f + 0.6));
        soma(g, () => {
          for (const [q, c, a] of [
            [w * 0.8, p[2], 0.8],
            [w * 0.3, p[3], 1],
          ])
            comA(g, a * f, () =>
              oval(g, x, y, R * e * (1 + i * 0.22), R * e * (1 + i * 0.22) * 0.5, c, Math.max(0.6, q * f)),
            );
        });
      },
      { ground: 1, delay: i * 80 },
    );
};
/* a noite cai só para quem está na luta */
const penumbra78 = (x, y, ms, a = 0.6, c = '#070103') =>
  f3(
    ms,
    (g, k) =>
      comA(g, env(k, 0.16, 0.34) * a, () => {
        g.fillStyle = c;
        g.fillRect(x - 2400, y - 1800, 4800, 3600);
      }),
    { ground: 1 },
  );

export {
  brasas78,
  aneis78,
  estouro78,
  trinca78,
  racha78,
  golpe78,
  risca78,
  espada78,
  penumbra78,
  sombra78,
  cortes78,
  lamina78,
  talho78,
  calor78,
  RU78,
  TX78,
  tela78,
  MANCHA78,
};
