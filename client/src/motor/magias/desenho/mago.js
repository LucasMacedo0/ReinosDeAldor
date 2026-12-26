import './base.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { shake, rnd, ecen, hexA, efeet } from '../../efeitos/particulas.js';
import {
  poly,
  spike,
  f3,
  hsh,
  TAU,
  eo,
  glow3,
  ei,
  oval,
  disc,
  clamp01,
  stamp,
  nq,
  shot,
  bump,
  PAL3,
} from '../../efeitos/pecas.js';
import { eSpr, put4 } from '../../efeitos/pecas-folhas.js';
import { SKFX } from '../receitas.js';
import { clarao4, chama4, bola4, LUZ4, lum } from '../acabamento.js';
import {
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
} from './base.js';
/* MAGO v73 — Fogo, Gelo e Arcano: 30 magias, cada uma com o seu desenho */
{
  const F = 'fogo',
    G = 'gelo',
    A7 = 'arcano',
    pf = PAL3.fogo,
    pg = PAL3.gelo,
    pa = PAL3.arcano,
    lava = '#3a0c06';
  const cristal = (g, L, w, a = 1) => {
    poly(
      g,
      [
        [L, 0],
        [L * 0.1, -w],
        [-L * 0.7, 0],
        [L * 0.1, w],
      ],
      pg[0],
    );
    poly(
      g,
      [
        [L * 0.92, 0],
        [L * 0.1, -w * 0.84],
        [-L * 0.6, 0],
      ],
      pg[3],
    );
    poly(
      g,
      [
        [L * 0.92, 0],
        [L * 0.1, w * 0.84],
        [-L * 0.6, 0],
      ],
      pg[1],
    );
    poly(
      g,
      [
        [L * 0.92, 0],
        [L * 0.1, -w * 0.2],
        [-L * 0.6, 0],
        [L * 0.1, w * 0.3],
      ],
      pg[2],
    );
  };
  const lasca = (g, z) => {
    poly(
      g,
      [
        [z * 1.3, 0],
        [0, -z * 0.5],
        [-z, 0],
        [0, z * 0.5],
      ],
      pg[1],
    );
    poly(
      g,
      [
        [z * 1.3, 0],
        [0, -z * 0.5],
        [-z, 0],
      ],
      pg[3],
    );
  };
  const pedraL = (g, z) => {
    poly(
      g,
      [
        [-z, -z * 0.5],
        [z * 0.2, -z],
        [z, 0],
        [z * 0.3, z * 0.9],
        [-z * 0.8, z * 0.5],
      ],
      lava,
    );
    poly(
      g,
      [
        [-z * 0.6, -z * 0.2],
        [z * 0.2, -z * 0.6],
        [z * 0.5, 0.1 * z],
        [0, z * 0.4],
      ],
      pf[1],
    );
    disc(g, 0, 0, z * 0.3, pf[3]);
  };
  /* ave de fogo pequena: bate as asas com f */
  const ave = (g, z, f, p) => {
    for (const s of [-1, 1])
      for (const [m, c] of [
        [1, p[1]],
        [0.72, p[2]],
        [0.4, p[3]],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(z * 0.3, 0);
        g.quadraticCurveTo(-z * 0.1, s * z * 1.1 * f * m, -z * 1.1 * m, s * z * 1.25 * f * m);
        g.quadraticCurveTo(-z * 0.4 * m, s * z * 0.45 * f, -z * 0.5, 0);
        g.fill();
      }
    poly(
      g,
      [
        [z * 0.95, 0],
        [z * 0.2, -z * 0.26],
        [-z * 1.3, 0],
        [z * 0.2, z * 0.26],
      ],
      p[2],
    );
    poly(
      g,
      [
        [z * 0.9, 0],
        [z * 0.2, -z * 0.12],
        [-z * 0.7, 0],
        [z * 0.2, z * 0.12],
      ],
      p[3],
    );
  };
  Object.assign(SKFX, {
    /* ======================== FOGO ======================== */
    /* 1 · bola de fogo que atravessa um aro pequeno na mão e vai com duas brasas em hélice */
    mf1: (s, t, c, hit) => {
      const r = rumo(s, t),
        hx = r.x + Math.cos(r.a) * 24,
        hy = r.y + Math.sin(r.a) * 24;
      f3(320, (g, k, tm) => aroRuna(g, hx, hy, 25 * mola3(k * 2.2), r.a, 0.36, 1, pf, tm * 5, 8, env(k, 0.1, 0.5)));
      shot(
        s,
        t,
        {
          pal: F,
          spd: 0.5,
          tail: 13,
          sz: 9,
          head: (g, x, y, a, tm, p, tr) => {
            soma(g, () =>
              tr.forEach((q, i) => {
                const u = i / tr.length;
                lum(g, LUZ4.meio(F), q[0], q[1], 60 * u, 60 * u, 0.55 * u);
              }),
            );
            for (const h of [0, Math.PI])
              fio(
                g,
                tr.map((q, i) => {
                  const o = Math.sin(i * 0.8 - tm / 34 + h) * 14 * (1 - (i / tr.length) * 0.4);
                  return [q[0] - Math.sin(a) * o, q[1] + Math.cos(a) * o];
                }),
                [
                  [3.4, p[1], 0.7],
                  [1.4, p[3]],
                ],
              );
            em(g, x, y, a, 1, 1, () => {
              for (const [R, q] of [
                [17, p[1]],
                [12.5, p[2]],
                [7, p[3]],
              ]) {
                g.fillStyle = q;
                g.beginPath();
                g.moveTo(R, 0);
                g.bezierCurveTo(R, -R, -R * 0.4, -R * 1.05, -R * 2.5, Math.sin(tm / 24) * 3);
                g.bezierCurveTo(-R * 0.4, R * 1.05, R, R, R, 0);
                g.fill();
              }
            });
          },
        },
        (x, y) => {
          f3(430, (g, k) => {
            bola4(g, F, x + Math.cos(r.a) * 6, y - 4, 27, k, 0.2);
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * TAU + 0.3;
              chama4(
                g,
                F,
                x + Math.cos(a) * 34 * eo(k),
                y + 14 + Math.sin(a) * 17 * eo(k),
                36 * (1 - k),
                11,
                k * 300,
                i / 6,
                1 - k * 0.6,
              );
            }
          });
          risco(x, y, 9, F, { ang: r.a, ab: 1.1, v: 190 });
          hit && hit();
        },
      );
    },
    /* 2 · serpente de brasa: rasteja, enrola no alvo e continua queimando */
    mf2: (s, t, c, hit, sk) => {
      const r = rumo(s, t),
        V = Math.max(200, r.D / 0.5),
        [x0, y0] = efeet(s);
      const corpo = (g, P0, tm, a = 1) => {
        if (P0.length < 3) return;
        comA(g, a, () => {
          fio(g, P0, [
            [15, pf[1], 0.28],
            [10, pf[0]],
            [7.4, pf[1]],
          ]);
          for (let i = 1; i < P0.length; i++)
            disc(g, P0[i][0], P0[i][1], 1.4 + (2.2 * i) / P0.length, i % 2 ? pf[2] : pf[3]);
          const n = P0.length - 1,
            [hx, hy] = P0[n],
            an = Math.atan2(hy - P0[n - 2][1], hx - P0[n - 2][0]);
          em(g, hx, hy, an, 1, 1, () => {
            poly(
              g,
              [
                [13, 0],
                [2, -8],
                [-8, -6],
                [-8, 6],
                [2, 8],
              ],
              pf[0],
            );
            poly(
              g,
              [
                [11, 0],
                [2, -6],
                [-6, -4.6],
                [-6, 4.6],
                [2, 6],
              ],
              pf[2],
            );
            disc(g, 3, -3, 1.6, '#fff');
            disc(g, 3, 3, 1.6, '#fff');
          });
        });
      };
      f3(V, (g, k, tm) => {
        const [X, Y] = efeet(t),
          a = Math.atan2(Y - y0, X - x0),
          P0 = [];
        for (let i = 0; i < 20; i++) {
          const u = k - (19 - i) * 0.022;
          if (u < 0) continue;
          const o = Math.sin(u * 17) * 15 * Math.sin(u * Math.PI);
          P0.push([x0 + (X - x0) * u - Math.sin(a) * o, y0 + (Y - y0) * u + Math.cos(a) * o]);
        }
        corpo(g, P0, tm);
        if (P0.length) glow3(...P0[P0.length - 1], 40, pf[1], 0.5);
      });
      setTimeout(() => {
        const [x, y] = ecen(t);
        risco(x, y, 8, F, { v: 130, g: -60 });
        hit && hit();
        f3(((sk && sk.dur) || 6000) - 200, (g, k, tm, e) => {
          if (t.hp <= 0) {
            e.life = Math.min(e.life, e.t + 200);
            return;
          }
          const [X, Y] = efeet(t),
            P0 = [],
            b = Math.min(1, tm / 380),
            n = Math.round(26 * b);
          for (let i = 0; i < n; i++) {
            const z = i * 0.5 + tm / 420,
              q = 19 - i * 0.34;
            P0.push([X + Math.cos(z) * q, Y - i * 1.5 + Math.sin(z) * q * 0.42]);
          }
          corpo(g, P0, tm, env(k, 0.03, 0.1));
          for (let i = 0; i < 2; i++)
            chama4(g, F, X + (i ? 12 : -13), Y + 3, 17, 7, tm, i * 0.4, 0.75 * env(k, 0.05, 0.1));
          glow3(X, Y - 14, 38, pf[1], 0.35);
        });
      }, V);
    },
    /* 3 · rasgo vulcânico: o chão abre em linha e cospe rocha derretida */
    mf3: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy),
        n = 15,
        sd = Math.random() * 50,
        P0 = Array.from({ length: n + 1 }, (_, i) => {
          const u = i / n,
            o = (hsh(sd + i) - 0.5) * 17 * (i && i < n ? 1 : 0);
          return [sx + (ex - sx) * u - Math.sin(a) * o, sy + 16 + (ey - sy) * u + Math.cos(a) * o];
        });
      const boca = (g, m, w, c1) => {
        const L = P0.slice(0, m);
        if (L.length < 2) return;
        const A1 = [],
          B = [];
        L.forEach(([x, y], i) => {
          const z = w * Math.sin(((i + 0.5) / (n + 1)) * Math.PI) * (0.7 + 0.5 * hsh(sd + i * 3));
          A1.push([x - Math.sin(a) * z, y + Math.cos(a) * z * 0.7]);
          B.push([x + Math.sin(a) * z, y - Math.cos(a) * z * 0.7]);
        });
        poly(g, [...A1, ...B.reverse()], c1);
      };
      f3(
        1250,
        (g, k, tm) => {
          const m = Math.max(2, Math.ceil((n + 1) * Math.min(1, tm / 230))),
            f = k > 0.5 ? (1 - k) * 2 : 1;
          boca(g, m, 24 * f, '#1a0a08');
          boca(g, m, 18 * f, pf[0]);
          boca(g, m, 13 * f, pf[1]);
          boca(g, m, 8 * f, pf[2]);
          boca(g, m, 3.8 * f, pf[3]);
        },
        { ground: 1 },
      );
      for (let i = 1; i < 6; i++) {
        const [x, y] = P0[Math.round((i / 5.6) * n)] || P0[n];
        setTimeout(() => {
          f3(620, (g, k, tm) => {
            const h = 108 * Math.pow(Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.8), 0.7) * (0.75 + 0.25 * (i % 2));
            for (const [o, m] of [
              [-9, 0.7],
              [10, 0.62],
              [0, 1],
            ])
              chama4(g, F, x + o, y + 5, h * m, 20 * m, tm + o * 9, (i * 0.3 + m) % 1, k > 0.7 ? (1 - k) * 3.3 : 1);
            glow3(x, y - 30, 62, pf[1], 0.5 * (1 - k));
          });
          lascas(x, y - 10, 4, pedraL, { v: 90, up: 170, g: 520, s: 5, life: 640 });
        }, 38 * i);
      }
      setTimeout(() => {
        if (s === P) shake(5);
        hit && hit();
      }, 210);
    },
    /* 4 · coroa solar: dez labaredas fecham no alvo e abrem como um sol */
    mf4: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        n = 10;
      f3(270, (g, k, tm) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + k * 2.2,
            d = R * (1.25 - 1.05 * ei(k));
          chama4(g, F, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, 30 + 16 * k, 12, tm, i / n, Math.min(1, k * 4));
        }
      });
      setTimeout(() => {
        f3(
          620,
          (g, k, tm) => {
            const e = mola3(k * 1.7),
              f = 1 - ei(k);
            em(g, x, y, 0, 1, 0.5, () =>
              em(g, 0, 0, k * 0.9, 1, 1, () => {
                comA(g, f, () => {
                  poly(g, estrelaP(n, R * 1.24 * e, R * 0.55 * e), pf[1]);
                  poly(g, estrelaP(n, R * 1.04 * e, R * 0.5 * e, 0.1), pf[2]);
                  poly(g, estrelaP(n, R * 0.74 * e, R * 0.42 * e, 0.2), pf[3]);
                  g.globalCompositeOperation = 'destination-out';
                  g.globalCompositeOperation = 'source-over';
                });
              }),
            );
          },
          { ground: 1 },
        );
        f3(480, (g, k, tm) => {
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU + 0.3,
              d = R * (0.35 + 0.75 * eo(k));
            chama4(
              g,
              F,
              x + Math.cos(a) * d,
              y + Math.sin(a) * d * 0.5 + 4,
              46 * (1 - k * 0.7),
              14,
              tm,
              i / n,
              1 - k * k,
            );
          }
          nucleo(g, F, x, y - 12, 60 * (1 - k * 0.5), 0.9 * (1 - k));
        });
        onda(x, y, R * 1.3, F, { w: 8 });
        hit && hit();
      }, 270);
    },
    /* 5 · meteoros um a um, cada um com cratera */
    mf5: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (c.start) {
        f3(
          sk.dur,
          (g, k, tm) => {
            const a = env(k, 0.08, 0.2);
            comA(g, a, () => {
              em(g, c.x, c.y, 0, 1, 0.5, () => {
                g.setLineDash([R * 0.22, R * 0.16]);
                g.lineDashOffset = -tm / 16;
                g.strokeStyle = pf[0];
                g.lineWidth = 7;
                g.beginPath();
                g.arc(0, 0, R, 0, TAU);
                g.stroke();
                g.strokeStyle = pf[2];
                g.lineWidth = 3;
                g.stroke();
                g.setLineDash([]);
                for (let i = 0; i < 4; i++)
                  em(g, 0, 0, (i * TAU) / 4 - tm / 1500, 1, 1, () =>
                    poly(
                      g,
                      [
                        [R * 0.8, 0],
                        [R * 1.08, -7],
                        [R * 1.08, 7],
                      ],
                      pf[2],
                    ),
                  );
              });
            });
          },
          { ground: 1 },
        );
        return;
      }
      const a = Math.random() * TAU,
        d = Math.sqrt(Math.random()) * R * 0.72,
        X = c.x + Math.cos(a) * d,
        Y = c.y + Math.sin(a) * d * 0.5,
        z = rnd(0.85, 1.25),
        V = 230,
        ox = 105,
        oy = 235;
      f3(V, (g, k) => oval(g, X, Y, 20 * z * k, 10 * z * k, 'rgba(0,0,0,.4)'), { ground: 1 });
      f3(V, (g, k, tm) => {
        const u = ei(k) * 0.75 + k * 0.25,
          x = X + ox * (1 - u),
          y = Y - oy * (1 - u);
        for (let i = 5; i > 0; i--)
          lum(g, LUZ4.nuvem(F, i % 4), x + i * 9, y - i * 20, 54 * z, 54 * z, 0.34, 0, 'source-over');
        put4(g, 'meteoro', F, tm / 40, x, y, { s: 2 * z, rot: Math.atan2(oy, -ox) });
        glow3(x, y, 48 * z, pf[1], 0.8);
      });
      setTimeout(() => {
        brasaChao(X, Y, 30 * z, F, 1100);
        f3(380, (g, k) => bola4(g, F, X, Y - 10, 26 * z, k, 0.3));
        lascas(X, Y - 8, 6, pedraL, { v: 150, up: 110, s: 5 * z, life: 520 });
        onda(X, Y, 46 * z, F, { w: 6 });
        if (s === P) shake(2.5);
        hit && hit();
      }, V);
    },
    /* 6 · gêiser de lava: o chão incha, estoura e chove de volta */
    mf6: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      f3(
        300,
        (g, k, tm) => {
          const w = R * 0.8 * eo(k),
            j = Math.sin(tm / 18) * 2 * k;
          g.fillStyle = lava;
          g.beginPath();
          g.ellipse(x + j, y - 7 * k, w, w * 0.5, 0, 0, TAU);
          g.fill();
          soma(g, () => oval(g, x, y - 7 * k, w * 0.7, w * 0.32, hexA(pf[1], 0.8 * k)));
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU + 0.4;
            fio(
              g,
              [
                [x + j, y - 7 * k],
                [x + Math.cos(a) * w * 0.5, y - 5 * k + Math.sin(a + 0.2) * w * 0.25],
                [x + Math.cos(a) * w, y + Math.sin(a) * w * 0.5],
              ],
              [
                [3.4, pf[1]],
                [1.5, pf[3]],
              ],
            );
          }
        },
        { ground: 1 },
      );
      setTimeout(() => {
        const G0 = Array.from({ length: nq(16) }, () => [rnd(-1, 1), rnd(0.6, 1), rnd(3, 7)]);
        f3(900, (g, k, tm) => {
          const h = 176 * (k < 0.16 ? eo(k * 6.2) : k < 0.6 ? 1 + 0.05 * Math.sin(tm / 30) : 1 - ei((k - 0.6) / 0.4));
          for (const [o, m, w] of [
            [-20, 0.62, 30],
            [21, 0.56, 30],
            [-9, 0.86, 34],
            [10, 0.8, 34],
            [0, 1.04, 44],
          ])
            chama4(
              g,
              F,
              x + o * (1 + 0.12 * Math.sin(tm / 60 + o)),
              y + 7,
              h * m,
              w,
              tm * 1.5 + o * 20,
              ((o + 40) / 70) % 1,
              k > 0.8 ? (1 - k) * 5 : 1,
            );
          const S = tm / 1000;
          for (const [vx, vy, z] of G0) {
            const X = x + vx * 150 * S,
              Y = y - 120 - vy * 170 * S + 520 * S * S;
            if (Y < y + 4) {
              disc(g, X, Y, z + 1.5, pf[0]);
              disc(g, X, Y, z, pf[2]);
              disc(g, X - 1, Y - 1, z * 0.4, pf[3]);
            }
          }
          glow3(x, y - h * 0.5, 95, pf[1], 0.6 * (1 - k));
        });
        f3(
          1300,
          (g, k, tm) => {
            const f = env(k, 0.1, 0.4),
              w = R * f;
            oval(g, x, y, w, w * 0.5, lava);
            oval(g, x, y, w * 0.88, w * 0.43, pf[1]);
            oval(g, x, y, w * 0.62, w * 0.29, pf[2]);
            for (let i = 0; i < 5; i++) {
              const u = (tm / 500 + hsh(i)) % 1;
              disc(
                g,
                x + (hsh(i + 4) - 0.5) * w * 1.3,
                y + (hsh(i + 8) - 0.5) * w * 0.5,
                5 * Math.sin(u * Math.PI),
                pf[3],
              );
            }
          },
          { ground: 1 },
        );
        if (s === P) shake(7);
        hit && hit();
      }, 290);
    },
    /* 7 · três fênix pequenas voam em volta do mago */
    mf7: (s, t, c, hit) => {
      hit && hit();
      const [x0, y0] = ecen(s);
      onda(x0, y0 + 16, 50, F);
      f3(5200, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.06, 0.12),
          q = Math.min(1, tm / 400);
        for (const fr of [0, 1])
          for (let i = 0; i < 3; i++) {
            const z = tm / 330 + (i * TAU) / 3,
              X = x + Math.cos(z) * 42 * q,
              Y = y + Math.sin(z) * 17 * q - 6;
            if (Math.sin(z) > 0 != fr) continue;
            comA(g, a, () => {
              const T0 = [];
              for (let j = 0; j < 9; j++) {
                const w = z - j * 0.13;
                T0.push([x + Math.cos(w) * 42 * q, y + Math.sin(w) * 17 * q - 6]);
              }
              fio(g, T0, [
                [7, pf[1], 0.35],
                [2.6, pf[2], 0.8],
              ]);
              em(g, X, Y, Math.atan2(Math.cos(z) * 15, -Math.sin(z) * 38), 1, 1, () =>
                ave(g, 18, 0.75 + 0.35 * Math.sin(tm / 60 + i), pf),
              );
              glow3(X, Y, 24, pf[1], 0.5 * a);
            });
          }
      });
    },
    /* 8 · asas de chama abrem nas costas e o coração pulsa */
    mf8: (s, t, c, hit) => {
      hit && hit();
      f3(1250, (g, k, tm) => {
        const [x, y] = ecen(s),
          e = mola3(k * 1.9),
          a = env(k, 0.05, 0.35);
        comA(g, a, () => {
          for (const q of [-1, 1])
            for (let i = 0; i < 6; i++) {
              const z = -1.25 + i * 0.34 + Math.sin(tm / 170 + i * 0.3) * 0.06,
                L = (72 - i * 7) * e,
                X = x + q * 7,
                Y = y - 8;
              em(g, X, Y, 0, q, 1, () =>
                em(g, 0, 0, z, 1, 1, () => {
                  for (const [m, w, cc] of [
                    [1, 9.5, pf[1]],
                    [0.84, 6.4, pf[2]],
                    [0.6, 3, pf[3]],
                  ]) {
                    g.fillStyle = cc;
                    g.beginPath();
                    g.moveTo(0, 0);
                    g.quadraticCurveTo(L * 0.5 * m, -w * 1.7, L * m, Math.sin(tm / 45 + i) * 4);
                    g.quadraticCurveTo(L * 0.5 * m, w * 0.8, 0, 0);
                    g.fill();
                  }
                }),
              );
            }
          const b = 1 + 0.3 * Math.pow(Math.abs(Math.sin(tm / 150)), 4);
          nucleo(g, F, x, y, 17 * b, 0.9);
        });
        glow3(x, y - 14, 80 * e, pf[1], 0.5 * a);
      });
      for (let i = 0; i < 3; i++) {
        const [x, y] = efeet(s);
        onda(x, y, 58, F, { delay: i * 230, w: 5 });
      }
    },
    /* 9 · caldeira: espiral de fogo girando no chão */
    mf9: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (!c.start) {
        const a = Math.random() * TAU,
          d = rnd(0.2, 0.8) * R,
          X = c.x + Math.cos(a) * d,
          Y = c.y + Math.sin(a) * d * 0.5;
        f3(420, (g, k, tm) => chama4(g, F, X, Y + 6, 62 * bump(k), 17, tm, 0.4, 1));
        risco(X, Y - 10, 5, F, { ang: -1.57, ab: 0.5, v: 170, g: 160 });
        hit && setTimeout(hit, 60);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const f = env(k, 0.08, 0.12),
            { x, y } = c;
          comA(g, f, () => {
            oval(g, x, y, R * 1.02, R * 0.51, 'rgba(26,6,4,.62)');
            em(g, x, y, 0, 1, 0.5, () => {
              for (let j = 0; j < 4; j++) {
                const L = [],
                  M = [];
                for (let i = 0; i <= 16; i++) {
                  const u = i / 16,
                    z = (j * TAU) / 4 + u * 3.4 - tm / 520,
                    d = R * (0.06 + 0.94 * u),
                    w = R * 0.13 * Math.sin(u * Math.PI) + 2 + Math.sin(i * 2 + tm / 90) * 2;
                  L.push([Math.cos(z) * d, Math.sin(z) * d]);
                  M.push([Math.cos(z + w / d) * d, Math.sin(z + w / d) * d]);
                }
                poly(g, [...L, ...[...M].reverse()], pf[1]);
                fio(g, L, [
                  [4, pf[2]],
                  [1.6, pf[3]],
                ]);
              }
              g.strokeStyle = pf[1];
              g.lineWidth = 5;
              g.beginPath();
              g.arc(0, 0, R, 0, TAU);
              g.stroke();
              disc(g, 0, 0, R * 0.16, pf[3]);
            });
          });
        },
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const f = env(k, 0.08, 0.12);
        for (let i = 0; i < 8; i++) {
          const z = (i / 8) * TAU - tm / 620,
            d = R * 0.96,
            X = c.x + Math.cos(z) * d,
            Y = c.y + Math.sin(z) * d * 0.5;
          chama4(g, F, X, Y + 5, 26 + 6 * Math.sin(tm / 130 + i), 10, tm, i / 8, 0.9 * f);
        }
        glow3(c.x, c.y, R * 1.3, pf[1], 0.35 * f);
      });
    },
    /* 10 · supernova: a estrela nasce, encolhe até um ponto e explode em cascas */
    mf10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        Y = y - 58,
        V = 420;
      f3(V, (g, k, tm) => {
        const r = k < 0.7 ? 46 * mola3(k * 1.6) : 46 * (1 - ei((k - 0.7) / 0.3)) + 4;
        em(g, x, Y, tm / 300, 1, 1, () => {
          poly(g, estrelaP(14, r * 1.5, r * 1.05), pf[1]);
          poly(g, estrelaP(14, r * 1.24, r, 0.2), pf[2]);
        });
        disc(g, x, Y, r, pf[3]);
        for (let i = 0; i < 3; i++)
          em(g, x, Y, i * 1.05 + tm / 500, 1, 0.3, () => {
            g.strokeStyle = pf[2];
            g.lineWidth = 4;
            g.beginPath();
            g.arc(0, 0, r * (1.7 + i * 0.2), tm / 90 + i, tm / 90 + i + 4.4);
            g.stroke();
          });
        nucleo(g, F, x, Y, r * 2.6, 0.8);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) {
          shake(15);
        }
        for (let i = 0; i < 3; i++)
          f3(
            620,
            (g, k, tm) => {
              const e = eo(k),
                r = R * (1.02 - i * 0.24) * e;
              comA(g, 1 - ei(k), () => {
                em(g, x, y - 18, 0, 1, 0.62, () => {
                  poly(
                    g,
                    Array.from({ length: 40 }, (_, j) => {
                      const a = (j / 40) * TAU,
                        q = r * (1 + 0.07 * Math.sin(j * 5 + i * 2 + tm / 60));
                      return [Math.cos(a) * q, Math.sin(a) * q];
                    }),
                    [hexA(pf[0], 0.55), hexA(pf[1], 0.6), hexA(pf[2], 0.7)][i],
                  );
                  g.strokeStyle = pf[3];
                  g.lineWidth = 5 * (1 - k);
                  g.beginPath();
                  g.arc(0, 0, r, 0, TAU);
                  g.stroke();
                });
              });
            },
            { delay: i * 70 },
          );
        f3(520, (g, k) => clarao4(g, F, x, y - 24, 62, k));
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          f3(700, (g, k, tm) => {
            const d = R * eo(k);
            chama4(
              g,
              F,
              x + Math.cos(a) * d,
              y + 6 + Math.sin(a) * d * 0.5,
              58 * (1 - k * 0.6),
              18,
              tm,
              i / 12,
              1 - k * k,
            );
          });
        }
        lascas(x, y - 20, 16, pedraL, { v: 300, up: 160, s: 8, life: 900 });
        brasaChao(x, y, R * 0.9, F, 2200);
        onda(x, y, R * 1.35, F, { w: 14, life: 620 });
      }, V);
    },

    /* ======================== GELO ======================== */
    /* 1 · lança montada por três cristais, com fita de geada */
    mg1: (s, t, c, hit) => {
      const r = rumo(s, t);
      f3(110, (g, k) => {
        for (let i = 0; i < 3; i++) {
          const a = r.a + 2.1 * i,
            d = 24 * (1 - k);
          em(g, r.x + Math.cos(r.a) * 18 + Math.cos(a) * d, r.y + Math.sin(r.a) * 18 + Math.sin(a) * d, r.a, 1, 1, () =>
            cristal(g, 19, 6),
          );
        }
      });
      shot(
        s,
        t,
        {
          pal: G,
          spd: 0.62,
          tail: 11,
          sz: 8,
          delay: 90,
          head: (g, x, y, a, tm, p, tr) => {
            const L = [],
              M = [];
            tr.forEach((q, i) => {
              const w = ((15 * i) / tr.length) * (1 + 0.3 * Math.sin(i * 1.7));
              L.push([q[0] - Math.sin(a) * w, q[1] + Math.cos(a) * w]);
              M.push([q[0] + Math.sin(a) * w, q[1] - Math.cos(a) * w]);
            });
            comA(g, 0.4, () => poly(g, [...L, ...M.reverse()], p[2]));
            em(g, x, y, a, 1, 1, () => {
              cristal(g, 48, 10.5);
              for (const q of [-1, 1]) em(g, -16, q * 9, q * 0.35, 1, 1, () => cristal(g, 22, 5));
              brilho(g, G, 0, 0, 44, 0.5);
            });
          },
        },
        (x, y) => {
          for (let i = 0; i < 5; i++) {
            const a = r.a + Math.PI + (i - 2) * 0.5;
            f3(420, (g, k) =>
              comA(g, k > 0.5 ? (1 - k) * 2 : 1, () =>
                em(g, x, y, a, 1, 1, () => {
                  g.translate(8 * mola3(k * 3), 0);
                  cristal(g, 28 * mola3(k * 3), 6.5);
                }),
              ),
            );
          }
          lascas(x, y, 7, lasca, { ang: r.a, ab: 1, v: 190, s: 7 });
          f3(300, (g, k) => clarao4(g, G, x, y, 20, k));
          onda(x, y + 16, 34, G, { w: 5 });
          hit && hit();
        },
      );
    },
    /* 2 · andorinhas de gelo em curva, uma para cada alvo */
    mg2: (s, t, c, hit) => {
      const r = rumo(s, t),
        q = (Math.random() < 0.5 ? -1 : 1) * rnd(40, 80),
        V = Math.max(200, r.D / 0.46),
        m = [(r.x + r.X) / 2 - Math.sin(r.a) * q, (r.y + r.Y) / 2 + Math.cos(r.a) * q],
        tr = [];
      f3(V, (g, k, tm) => {
        const f = ecen(t),
          [x, y] = bz([r.x, r.y - 6], m, f, k),
          [x2, y2] = bz([r.x, r.y - 6], m, f, Math.min(1, k + 0.04)),
          a = Math.atan2(y2 - y, x2 - x);
        tr.push([x, y]);
        if (tr.length > 14) tr.shift();
        fio(g, tr, [
          [13, pg[1], 0.3],
          [5, pg[2], 0.8],
          [2, pg[3]],
        ]);
        em(g, x, y, a, 1.75, 1.75, () => {
          const b = Math.sin(tm / 42) * 0.5 + 0.7;
          for (const w of [-1, 1]) {
            poly(
              g,
              [
                [8, 0],
                [-3, w * 4],
                [-13, w * 19 * b],
                [-6, w * 3],
              ],
              pg[1],
            );
            poly(
              g,
              [
                [6, 0],
                [-2, w * 3],
                [-11, w * 16 * b],
                [-3, w * 2],
              ],
              pg[3],
            );
          }
          poly(
            g,
            [
              [14, 0],
              [2, -3.4],
              [-12, -5],
              [-7, 0],
              [-12, 5],
              [2, 3.4],
            ],
            pg[2],
          );
          disc(g, 8, 0, 1.3, pg[0]);
        });
        glow3(x, y, 24, pg[1], 0.5);
      });
      setTimeout(() => {
        const [x, y] = ecen(t);
        f3(360, (g, k) => {
          comA(g, 1 - k, () =>
            em(g, x, y, k * 0.8, 1, 1, () => {
              for (let i = 0; i < 6; i++)
                em(g, 0, 0, (i * TAU) / 6, 1, 1, () => {
                  const L = 46 * eo(k);
                  fio(
                    g,
                    [
                      [0, 0],
                      [L, 0],
                    ],
                    [
                      [6, pg[1]],
                      [2.6, pg[3]],
                    ],
                  );
                  fio(
                    g,
                    [
                      [L * 0.55, -L * 0.24],
                      [L * 0.75, 0],
                      [L * 0.55, L * 0.24],
                    ],
                    [[3.4, pg[2]]],
                  );
                });
            }),
          );
        });
        lascas(x, y, 6, lasca, { v: 150, s: 6, life: 460 });
        hit && hit();
      }, V);
    },
    /* 3 · flor de inverno: pétalas de cristal sobem em três voltas e quebram */
    mg3: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      f3(
        260,
        (g, k) =>
          em(g, x, y, k * 1.2, 1, 1, () =>
            em(g, 0, 0, 0, 1, 0.5, () => {
              for (let i = 0; i < 6; i++)
                em(g, 0, 0, (i * TAU) / 6, 1, 1, () =>
                  fio(
                    g,
                    [
                      [R * (1 - k) * 0.9, 0],
                      [R * (1 - k) * 0.9 + 26, 0],
                    ],
                    [
                      [6, pg[1]],
                      [2.4, pg[3]],
                    ],
                  ),
                );
            }),
          ),
        { ground: 1 },
      );
      setTimeout(() => {
        const L = [];
        [
          [5, 0.2, 96, 0],
          [8, 0.52, 72, 0.3],
          [12, 0.9, 50, 0.1],
        ].forEach(([n, d, h, o], j) => {
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU + o;
            L.push([
              Math.cos(a) * d * R,
              Math.sin(a) * d * R * 0.5,
              h * rnd(0.85, 1.15),
              Math.cos(a) * h * 0.55,
              j * 45,
            ]);
          }
        });
        L.sort((a, b) => a[1] - b[1]);
        f3(760, (g, k, tm) => {
          for (const [dx, dy, h, le, d] of L) {
            const u = clamp01((tm - d) / 190),
              H = h * mola3(u) * (k > 0.75 ? 1 - (k - 0.75) * 2 : 1);
            comA(g, k > 0.75 ? (1 - k) * 4 : 1, () => spike(g, x + dx, y + dy, H, 18, le * u, pg, 'luz'));
          }
          glow3(x, y - 30, 80, pg[1], 0.5 * (1 - k));
        });
        f3(
          760,
          (g, k) => {
            comA(g, env(k, 0.1, 0.4) * 0.8, () =>
              em(g, x, y, 0, 1, 0.5, () => {
                for (let i = 0; i < 6; i++)
                  em(g, 0, 0, (i * TAU) / 6 + 0.5, 1, 1, () => {
                    const q = R * 1.05 * eo(Math.min(1, k * 3));
                    poly(
                      g,
                      [
                        [0, 0],
                        [q * 0.5, -q * 0.2],
                        [q, 0],
                        [q * 0.5, q * 0.2],
                      ],
                      hexA(pg[2], 0.55),
                    );
                    fio(
                      g,
                      [
                        [0, 0],
                        [q, 0],
                      ],
                      [[2, pg[3]]],
                    );
                  });
              }),
            );
          },
          { ground: 1 },
        );
        setTimeout(() => lascas(x, y - 20, 14, lasca, { v: 190, up: 80, s: 7, life: 560 }), 570);
        if (s === P) shake(4);
        hit && hit();
      }, 240);
    },
    /* 4 · placas de gelo hexagonais encaixam em volta do mago */
    mg4: (s, t, c, hit) => {
      hit && hit();
      f3(4600, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.02, 0.12);
        for (const fr of [0, 1])
          for (let i = 0; i < 7; i++) {
            const z = (i / 7) * TAU + tm / 1500,
              u = mola3(clamp01((tm - i * 60) / 320)),
              d = 34 + 60 * (1 - u),
              X = x + Math.cos(z) * d,
              Y = y - 2 + Math.sin(z) * d * 0.34;
            if (Math.sin(z) > 0 != fr || u <= 0) continue;
            const w = 0.3 + 0.7 * Math.abs(Math.sin(z));
            comA(g, a * Math.min(1, u * 2) * (fr ? 0.82 : 0.5), () =>
              em(g, X, Y, 0, w, 1, () => {
                poly(g, poliN(6, 17, 0.524), pg[0]);
                poly(g, poliN(6, 15, 0.524), hexA(pg[1], 0.75));
                poly(
                  g,
                  [
                    [-13, -7.5],
                    [0, -15],
                    [13, -7.5],
                    [-13, 6],
                  ],
                  hexA(pg[3], 0.7),
                );
                fio(g, poliN(6, 15, 0.524), [[1.8, pg[3]]]);
                const br = (tm / 900 + i / 7) % 1;
                if (br < 0.2)
                  comA(g, 1 - br * 5, () =>
                    fio(
                      g,
                      [
                        [-10, 8],
                        [10, -8],
                      ],
                      [[4, '#fff']],
                    ),
                  );
              }),
            );
          }
        glow3(x, y, 60, pg[1], 0.22 * a);
      });
    },
    /* 5 · avalanche: onda de neve e blocos rola até o fim da linha */
    mg5: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy) + 20,
        V = 380,
        B = Array.from({ length: 15 }, (_, i) => [rnd(-1, 1), rnd(-38, 6), rnd(7, 15), rnd(0, 6), i % 3]);
      f3(
        1100,
        (g, k, tm) => {
          const u = Math.min(1, tm / V),
            L = D * u;
          comA(g, env(k, 0.05, 0.4), () =>
            em(g, sx, sy + 16, a, 1, 1, () => {
              const P0 = [[0, 0]];
              for (let i = 0; i <= 8; i++) P0.push([(L * i) / 8, -(8 + (26 * i) / 8) - hsh(i) * 7]);
              for (let i = 8; i >= 0; i--) P0.push([(L * i) / 8, 8 + (26 * i) / 8 + hsh(i + 9) * 7]);
              poly(g, P0, hexA(pg[2], 0.5));
              poly(
                g,
                P0.map(([X, Y]) => [X, Y * 0.6]),
                hexA(pg[3], 0.7),
              );
            }),
          );
        },
        { ground: 1 },
      );
      for (let i = 1; i < 8; i++) {
        const u = i / 7.4,
          X = sx + Math.cos(a) * D * u,
          Y = sy + 14 + Math.sin(a) * D * u,
          w = 8 + 22 * u;
        setTimeout(
          () => {
            for (const o of [-1, 1, 0])
              f3(
                640,
                (g, k) =>
                  comA(g, k > 0.65 ? (1 - k) / 0.35 : 1, () =>
                    spike(
                      g,
                      X - Math.sin(a) * o * w,
                      Y + Math.cos(a) * o * w * 0.7,
                      (30 + 42 * u) * (o ? 0.7 : 1) * mola3(k * 3.4),
                      15 + 5 * u,
                      Math.cos(a) * 26 + o * 6,
                      pg,
                      'luz',
                    ),
                  ),
                { delay: o ? 30 : 0 },
              );
            eSpr('fumaca', X + Math.cos(a) * 14, Y + 6, G, { s: 0.5 + 0.5 * u, ay: 0.8, ms: 40, a: 0.8 });
          },
          V * u * 0.8,
        );
      }
      f3(V + 160, (g, k, tm) => {
        const u = Math.min(1, tm / V),
          f = tm > V ? 1 - (tm - V) / 160 : 1,
          w = 14 + 26 * u;
        comA(g, f, () => {
          for (const [o, h, z, q, m] of B) {
            const d = D * u + h * (0.5 + u);
            if (d < 0) continue;
            const X = sx + Math.cos(a) * d - Math.sin(a) * o * w,
              Y = sy + 12 + Math.sin(a) * d + Math.cos(a) * o * w * 0.8 - Math.abs(Math.sin(tm / 70 + q)) * 26;
            em(g, X, Y, q + tm / 80, 1, 1, () => lasca(g, z * (m ? 1.1 : 1.6)));
          }
        });
        glow3(sx + Math.cos(a) * D * u, sy + Math.sin(a) * D * u, 70, pg[1], 0.5 * f);
      });
      setTimeout(() => {
        risco(ex, ey, 12, G, { ang: a, ab: 0.9, v: 240 });
        lascas(ex, ey, 9, lasca, { ang: a, ab: 1, v: 190, s: 7 });
        if (s === P) shake(4);
        hit && hit();
      }, V * 0.72);
    },
    /* 6 · pião glacial: lâminas girando em dois andares */
    mg6: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (!c.start) {
        const a = Math.random() * TAU;
        for (let i = 0; i < 3; i++) {
          const z = a + (i * TAU) / 3;
          f3(260, (g, k) =>
            comA(g, 1 - k, () =>
              em(
                g,
                c.x + Math.cos(z) * R * (0.3 + k),
                c.y - 14 + Math.sin(z) * R * 0.5 * (0.3 + k),
                Math.atan2(Math.sin(z) * 0.5, Math.cos(z)),
                1,
                1,
                () => cristal(g, 17, 4.4),
              ),
            ),
          );
        }
        hit && setTimeout(hit, 80);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const f = env(k, 0.1, 0.12),
            { x, y } = c;
          comA(g, f, () => {
            oval(g, x, y, R, R * 0.5, hexA(pg[1], 0.18));
            g.setLineDash([4, 9]);
            oval(g, x, y, R, R * 0.5, pg[2], 2.4);
            g.setLineDash([]);
          });
        },
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const f = mola3(clamp01(tm / 300)) * (k > 0.88 ? (1 - k) / 0.12 : 1),
          x = c.x,
          y = c.y - 24 + Math.sin(tm / 200) * 4;
        for (const [dy, n, r, v, w] of [
          [17, 6, R * 1.02, 1, 12],
          [-14, 5, R * 0.72, -1.35, 10],
        ])
          for (const fr of [0, 1]) {
            for (let i = 0; i < n; i++) {
              const z = (i / n) * TAU + (v * tm) / 170;
              if (Math.sin(z) > 0 != fr) continue;
              const X = Math.cos(z),
                Y = Math.sin(z) * 0.4;
              poly(
                g,
                [
                  [x + X * 8, y + dy + Y * 8 - w * 0.3],
                  [x + Math.cos(z + 0.34 * v) * r * 0.6 * f, y + dy + Math.sin(z + 0.34 * v) * r * 0.24 * f - w * 0.5],
                  [x + X * r * f, y + dy + Y * r * f],
                  [x + X * 8, y + dy + Y * 8 + w * 0.5],
                ],
                pg[fr ? 2 : 1],
              );
              fio(
                g,
                [
                  [x + X * 8, y + dy + Y * 8],
                  [x + X * r * f, y + dy + Y * r * f],
                ],
                [[1.6, pg[3]]],
              );
            }
            if (!fr) {
              poly(
                g,
                [
                  [x, y - 58 * f],
                  [x - 19 * f, y - 6],
                  [x, y + 34 * f],
                  [x + 19 * f, y - 6],
                ],
                pg[0],
              );
              poly(
                g,
                [
                  [x, y - 53 * f],
                  [x - 16 * f, y - 6],
                  [x, y + 30 * f],
                ],
                pg[3],
              );
              poly(
                g,
                [
                  [x, y - 53 * f],
                  [x + 16 * f, y - 6],
                  [x, y + 30 * f],
                ],
                pg[1],
              );
              poly(
                g,
                [
                  [x, y - 53 * f],
                  [x + 5 * f, y - 4],
                  [x, y + 30 * f],
                ],
                pg[2],
              );
            }
          }
        glow3(x, y, 46, pg[1], 0.5 * f);
      });
    },
    /* 7 · nevasca: agulhas de gelo na diagonal e vento em volta */
    mg7: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (!c.start) {
        for (let i = 0; i < 4; i++) {
          const a = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.9,
            X = c.x + Math.cos(a) * d,
            Y = c.y + Math.sin(a) * d * 0.5;
          f3(
            420,
            (g, k) => {
              const u = Math.min(1, k * 2.4);
              if (u < 1)
                em(g, X + 60 * (1 - u), Y - 170 * (1 - u), 1.91, 1, 1, () => {
                  cristal(g, 34, 6);
                });
              else {
                comA(g, (1 - k) * 1.7, () => {
                  spike(g, X, Y, 26, 12, 5, pg, 'luz');
                  spike(g, X + 9, Y + 2, 16, 9, 7, pg, 'luz');
                });
              }
            },
            { delay: i * 70 },
          );
        }
        hit && setTimeout(hit, 170);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          comA(g, env(k, 0.12, 0.2), () =>
            em(g, c.x, c.y, 0, 1, 0.5, () => {
              g.fillStyle = hexA(pg[2], 0.22);
              g.beginPath();
              g.arc(0, 0, R, 0, TAU);
              g.fill();
              for (let i = 0; i < 9; i++)
                em(g, 0, 0, (i * TAU) / 9, 1, 1, () => {
                  const q = R * (0.6 + 0.4 * hsh(i));
                  fio(
                    g,
                    [
                      [R, 0],
                      [q, 8 - 16 * hsh(i + 2)],
                      [q * 0.7, 0],
                    ],
                    [
                      [3, pg[2], 0.8],
                      [1.2, '#fff'],
                    ],
                  );
                  fio(
                    g,
                    [
                      [q, 0],
                      [q * 0.88, 13],
                    ],
                    [[1.6, pg[3]]],
                  );
                });
            }),
          );
        },
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const f = env(k, 0.12, 0.2);
        for (let j = 0; j < 5; j++) {
          const h = j * 23,
            r = R * (0.98 - j * 0.09),
            z = tm / (300 - j * 26) + j * 1.7,
            P0 = [];
          for (let i = 0; i <= 16; i++) {
            const a = z - i * 0.16;
            P0.push([c.x + Math.cos(a) * r, c.y - h + Math.sin(a) * r * 0.42]);
          }
          comA(g, f * 0.85, () => {
            for (let i = 1; i < P0.length; i++)
              fio(
                g,
                [P0[i - 1], P0[i]],
                [
                  [15 * (1 - i / 17), pg[1], 0.5],
                  [8 * (1 - i / 17), pg[2], 0.9],
                  [3.4 * (1 - i / 17), '#fff'],
                ],
              );
          });
        }
        for (let i = 0; i < 20; i++) {
          const u = (tm / 900 + hsh(i)) % 1,
            a = tm / 420 + i * 1.3,
            r = R * (0.25 + 0.7 * hsh(i + 4));
          comA(g, f * Math.sin(u * Math.PI), () =>
            stamp(g, 'floco', G, c.x + Math.cos(a) * r, c.y - 118 * u + Math.sin(a) * r * 0.42, 1.1 + hsh(i), a),
          );
        }
      });
    },
    /* 8 · caixão de gelo: cresce de baixo para cima, racha e estoura */
    mg8: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = 430;
      f3(
        150,
        (g, k) => {
          const u = eo(k),
            L = [];
          for (let i = 0; i <= 10; i++)
            L.push([r.x + (((r.X - r.x) * i) / 10) * u, r.y + 16 + (((r.Y - r.y) * i) / 10) * u + (i % 2 ? 4 : -4)]);
          fio(g, L, [
            [9, pg[1], 0.5],
            [4, pg[2]],
            [1.6, '#fff'],
          ]);
        },
        { ground: 1 },
      );
      f3(V, (g, k, tm) => {
        const [x, y] = efeet(t),
          h = 92 * eo(Math.min(1, k * 2.6)),
          w = 32,
          j = k > 0.72 ? Math.sin(tm / 9) * 2.4 : 0;
        const q = [
          [x - w + j, y + 4],
          [x - w - 4 + j, y - h * 0.6],
          [x - w * 0.4 + j, y - h],
          [x + w * 0.5 + j, y - h * 0.96],
          [x + w + 4 + j, y - h * 0.55],
          [x + w + j, y + 4],
          [x + j, y + 10],
        ];
        comA(g, 0.62, () => {
          poly(g, q, pg[0]);
          poly(
            g,
            q.map(([X, Y]) => [x + (X - x) * 0.92, y + (Y - y) * 0.95]),
            pg[1],
          );
        });
        comA(g, 0.55, () => {
          poly(g, [q[1], q[2], [x + 2 + j, y - h * 0.5], [x - 4 + j, y + 7], q[0]], hexA(pg[2], 0.85));
          poly(g, [q[1], q[2], [x - 8 + j, y - h * 0.55]], '#fff');
        });
        fio(
          g,
          [...q, q[0]],
          [
            [4, pg[2]],
            [1.8, '#fff'],
          ],
        );
        fio(g, [q[2], [x + 2 + j, y - h * 0.5], q[6]], [[1.8, '#fff']]);
        if (k > 0.5) {
          const m = (k - 0.5) * 2;
          for (let i = 0; i < 5; i++) {
            const a = i * 1.3 + 0.4;
            fio(
              g,
              [
                [x, y - 28],
                [x + Math.cos(a) * 13 * m, y - 28 + Math.sin(a) * 14 * m],
                [x + Math.cos(a + 0.4) * 26 * m, y - 28 + Math.sin(a + 0.3) * 29 * m],
              ],
              [
                [3, pg[0]],
                [1.6, '#fff'],
              ],
            );
          }
        }
        glow3(x, y - 26, 44, pg[1], 0.5);
      });
      setTimeout(() => {
        const [x, y] = ecen(t);
        lascas(x, y - 8, 18, lasca, { v: 240, up: 90, s: 9, life: 700 });
        f3(300, (g, k) => {
          clarao4(g, G, x, y - 6, 46, k);
        });
        onda(x, y + 16, 62, G, { w: 8 });
        risco(x, y, 12, G, { v: 260 });
        if (s === P) shake(5);
        hit && hit();
      }, V);
    },
    /* 9 · lança dos céus: a sombra avisa, o pingente cai e crava */
    mg9: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 330,
        H = 176;
      const pingente = (g, Y, h) => {
        const w = 29,
          q = [
            [x, Y],
            [x - w, Y - h * 0.62],
            [x - w * 0.7, Y - h * 0.92],
            [x - 4, Y - h],
            [x + w * 0.6, Y - h * 0.9],
            [x + w, Y - h * 0.58],
          ];
        poly(
          g,
          q.map(([X, Z]) => [x + (X - x) * 1.12, Z + (Z === Y ? 4 : 0)]),
          pg[0],
        );
        poly(g, q, pg[1]);
        poly(g, [q[0], q[1], q[2], q[3], [x - 3, Y - h * 0.6]], pg[2]);
        poly(g, [q[0], q[1], q[2], [x - 12, Y - h * 0.6]], '#fff');
        poly(g, [q[0], q[5], [x + 9, Y - h * 0.56]], hexA(pg[0], 0.5));
      };
      f3(
        V,
        (g, k, tm) => {
          comA(g, k, () => {
            oval(g, x, y, R * (1.2 - 0.5 * k), R * 0.5 * (1.2 - 0.5 * k), 'rgba(8,20,50,.45)');
            em(g, x, y, 0, 1, 0.5, () => {
              for (let i = 0; i < 4; i++)
                em(g, 0, 0, (i * TAU) / 4 + k, 1, 1, () =>
                  poly(
                    g,
                    [
                      [R * 0.7, 0],
                      [R * 1.1, -8],
                      [R * 1.1, 8],
                    ],
                    pg[2],
                  ),
                );
            });
          });
        },
        { ground: 1 },
      );
      f3(V, (g, k) => {
        const Y = y - 330 * (1 - k * k * k);
        comA(g, Math.min(1, k * 3), () => {
          for (let i = -1; i < 2; i++)
            fio(
              g,
              [
                [x + i * 15, Y - H - 10],
                [x + i * 15, Y - H - 90 * k],
              ],
              [[4, pg[2], 0.5]],
            );
          pingente(g, Y, H);
        });
        glow3(x, Y - 60, 60, pg[1], 0.5);
      });
      setTimeout(() => {
        f3(1000, (g, k, tm) => {
          const j = Math.sin(tm / 14) * 3 * Math.max(0, 1 - k * 5);
          g.translate(j, 0);
          comA(g, k > 0.7 ? (1 - k) / 0.3 : 1, () => pingente(g, y + 8, H * (1 - Math.max(0, k - 0.7))));
        });
        f3(
          1000,
          (g, k) =>
            comA(g, env(k, 0.04, 0.4), () =>
              em(g, x, y, 0, 1, 0.5, () => {
                poly(g, estrelaP(9, R * 1.2 * eo(Math.min(1, k * 5)), R * 0.5, 0.2), hexA(pg[1], 0.5));
                poly(g, estrelaP(9, R * eo(Math.min(1, k * 5)), R * 0.36, 0.2), hexA('#ffffff', 0.75));
              }),
            ),
          { ground: 1 },
        );
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU + 0.2;
          f3(
            620,
            (g, k) =>
              comA(g, k > 0.6 ? (1 - k) * 2.5 : 1, () =>
                spike(
                  g,
                  x + Math.cos(a) * R * 0.72,
                  y + Math.sin(a) * R * 0.36,
                  27 * mola3(k * 3),
                  11,
                  Math.cos(a) * 16,
                  pg,
                  'luz',
                ),
              ),
            { delay: 60 },
          );
        }
        lascas(x, y - 10, 10, lasca, { v: 220, up: 110, s: 8 });
        onda(x, y, R * 1.4, G, { w: 9 });
        if (s === P) shake(8);
        hit && hit();
      }, V);
    },
    /* 10 · zero absoluto: uma linha de frio varre, tudo para, e o ar quebra como vidro */
    mg10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 380,
        sd = Math.random() * 40;
      f3(
        V + 520,
        (g, k, tm) => {
          const u = eo(Math.min(1, tm / V)),
            f = tm > V + 200 ? 1 - (tm - V - 200) / 320 : 1;
          comA(g, f, () =>
            em(g, x, y, 0, 1, 0.52, () => {
              g.fillStyle = hexA(pg[1], 0.3);
              g.beginPath();
              g.arc(0, 0, R * u, 0, TAU);
              g.fill();
              g.strokeStyle = '#fff';
              g.lineWidth = 6;
              g.stroke();
              for (let i = 0; i < 12; i++)
                em(g, 0, 0, (i * TAU) / 12, 1, 1, () => {
                  const q = R * u;
                  fio(
                    g,
                    [
                      [0, 0],
                      [q * 0.94, 0],
                    ],
                    [
                      [i % 2 ? 2 : 5, pg[2]],
                      [1.6, '#fff'],
                    ],
                  );
                  for (const z of i % 2 ? [0.6] : [0.4, 0.62, 0.82])
                    fio(
                      g,
                      [
                        [q * (z + 0.1), -q * 0.1],
                        [q * z, 0],
                        [q * (z + 0.1), q * 0.1],
                      ],
                      [
                        [i % 2 ? 2 : 3.4, pg[2]],
                        [1.2, '#fff'],
                      ],
                    );
                });
            }),
          );
        },
        { ground: 1 },
      );
      f3(V, (g, k, tm) => {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU + hsh(i),
            d = R * (0.3 + 0.7 * hsh(i + 7)) * Math.min(1, k * 2.4),
            h = 40 + 50 * hsh(i + 2);
          comA(g, Math.min(1, k * 3), () =>
            em(g, x + Math.cos(a) * d, y - h * eo(k) + Math.sin(a) * d * 0.5, a, 1, 1, () => lasca(g, 9)),
          );
        }
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) {
          shake(14);
        }
        const L = [];
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * TAU + hsh(sd + i) * 0.3,
            d = R * (0.15 + 0.8 * hsh(sd + i * 3)),
            z = R * (0.12 + 0.15 * hsh(sd + i));
          L.push([
            Math.cos(a) * d,
            Math.sin(a) * d * 0.7 - 36,
            [0, 1, 2].map(j => {
              const q = j * 2.1 + hsh(sd + i * j) * 1.1;
              return [Math.cos(q) * z, Math.sin(q) * z];
            }),
            Math.cos(a),
            Math.sin(a),
            rnd(-4, 4),
          ]);
        }
        f3(860, (g, k, tm) => {
          const u = clamp01((k - 0.16) / 0.84);
          for (const [dx, dy, tri, cx, cy, vr] of L)
            comA(g, 1 - ei(u), () =>
              em(g, x + dx + cx * 150 * u, y + dy + cy * 80 * u + 190 * u * u, vr * u, 1, 1, () => {
                poly(g, tri, hexA(pg[1], 0.55));
                poly(
                  g,
                  tri.map(q => [q[0] * 0.7, q[1] * 0.7]),
                  hexA('#ffffff', 0.6),
                );
                fio(g, [...tri, tri[0]], [[2, '#fff']]);
              }),
            );
        });
        f3(420, (g, k) => clarao4(g, G, x, y - 26, 56, k));
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU,
            d = R * (0.55 + 0.4 * hsh(i));
          f3(
            900,
            (g, k) =>
              comA(g, k > 0.6 ? (1 - k) * 2.5 : 1, () =>
                spike(
                  g,
                  x + Math.cos(a) * d,
                  y + Math.sin(a) * d * 0.5,
                  (46 + 26 * hsh(i + 3)) * mola3(k * 3),
                  17,
                  Math.cos(a) * 24,
                  pg,
                  'luz',
                ),
              ),
            { delay: 30 * (i % 4) },
          );
        }
        onda(x, y, R * 1.4, G, { w: 14, life: 600 });
      }, V);
    },

    /* ======================== ARCANO ======================== */
    /* 1 · prismas teleguiados com rastro em zigue-zague de ângulos retos */
    ma1: (s, t, c, hit) => {
      const r = rumo(s, t),
        o = rnd(-34, 34),
        V = Math.max(160, r.D / 0.52),
        tr = [];
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = k,
          d = o * Math.sin(u * Math.PI),
          a = Math.atan2(Y - r.y, X - r.x),
          x = r.x + (X - r.x) * u - Math.sin(a) * d,
          y = r.y - 6 + (Y - r.y + 6) * u + Math.cos(a) * d;
        tr.push([x, y]);
        if (tr.length > 12) tr.shift();
        fio(
          g,
          tr.map((q, i) => {
            const z = (i % 4 < 2 ? 4 : -4) * (1 - i / tr.length);
            return [q[0] - Math.sin(a) * z, q[1] + Math.cos(a) * z];
          }),
          [
            [8, pa[1], 0.5],
            [3, pa[2]],
          ],
        );
        em(g, x, y, tm / 90 + o, 1.55, 1.55, () => {
          poly(g, poliN(3, 11), pa[0]);
          poly(g, poliN(3, 9), pa[1]);
          poly(
            g,
            [
              [9, 0],
              [-4.5, 7.8],
              [0, 0],
            ],
            pa[2],
          );
          poly(
            g,
            [
              [9, 0],
              [-4.5, -7.8],
              [0, 0],
            ],
            pa[3],
          );
        });
        glow3(x, y, 24, pa[1], 0.6);
      });
      setTimeout(() => {
        const [x, y] = ecen(t);
        f3(270, (g, k) =>
          comA(g, 1 - k, () => {
            for (let i = 0; i < 2; i++)
              em(g, x, y, i * 0.52 + k, 1, 1, () =>
                fio(g, poliN(3, 9 + 36 * eo(k)), [
                  [7 * (1 - k), pa[1]],
                  [2 * (1 - k), pa[3]],
                ]),
              );
          }),
        );
        hit && hit();
      }, V);
    },
    /* 2 · três fios de luz entram num prisma e sai um feixe só */
    ma2: (s, t, c, hit) => {
      const r = rumo(s, t),
        px = r.x + Math.cos(r.a) * 30,
        py = r.y + Math.sin(r.a) * 30,
        V = 190,
        C = ['#ff7ad8', '#7ad8ff', '#fff29a'];
      f3(V + 330, (g, k, tm) => {
        const f = tm > V ? 1 - (tm - V) / 330 : 1,
          u = Math.min(1, tm / V);
        C.forEach((q, i) => {
          const o = (i - 1) * 30,
            A1 = [r.x - Math.sin(r.a) * o - Math.cos(r.a) * 14, r.y + Math.cos(r.a) * o - Math.sin(r.a) * 14];
          comA(g, f, () => {
            fio(
              g,
              [A1, [A1[0] + (px - A1[0]) * u, A1[1] + (py - A1[1]) * u]],
              [
                [5, q, 0.4],
                [2, q],
                [0.8, '#fff'],
              ],
            );
            disc(g, ...A1, 4, q);
          });
        });
        em(g, px, py, r.a, 0.62, 1, () => {
          const z = 27 * mola3(u);
          poly(g, poliN(3, z + 2.5), pa[0]);
          poly(g, poliN(3, z), hexA(pa[2], 0.85));
          poly(
            g,
            [
              [z, 0],
              [-z * 0.5, -z * 0.86],
              [0, 0],
            ],
            '#fff',
          );
          poly(
            g,
            [
              [z, 0],
              [-z * 0.5, z * 0.86],
              [0, 0],
            ],
            pa[1],
          );
        });
        glow3(px, py, 40, pa[1], 0.6 * f);
      });
      setTimeout(() => {
        f3(330, (g, k, tm) => {
          const [X, Y] = ecen(t),
            w = 1 - k;
          C.forEach((q, i) => {
            const P0 = [];
            for (let j = 0; j <= 14; j++) {
              const u = j / 14,
                o = Math.sin(u * 9 + i * 2.1 - tm / 40) * 19 * w;
              P0.push([px + (X - px) * u - Math.sin(r.a) * o, py + (Y - py) * u + Math.cos(r.a) * o]);
            }
            fio(g, P0, [[3.4 * w, q, 0.85]]);
          });
          fio(
            g,
            [
              [px, py],
              [X, Y],
            ],
            [
              [44 * w, pa[1], 0.35],
              [24 * w, pa[1]],
              [15 * w, pa[2]],
              [7 * w, '#fff'],
            ],
          );
          nucleo(g, A7, X, Y, 34 * w, 1);
        });
        const [X, Y] = ecen(t);
        risco(X, Y, 12, A7, { ang: r.a, ab: 1.2, v: 220 });
        hit && hit();
      }, V);
    },
    /* 3 · constelação: uma estrela acende em cada alvo e as linhas ligam */
    ma3: (s, t, c, hit) => {
      const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s),
        n = (c && c.k) || 0;
      f3(760, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = eo(Math.min(1, tm / 130)),
          f = k > 0.5 ? (1 - k) * 2 : 1,
          x = de[0] + (X - de[0]) * u,
          y = de[1] + (Y - de[1]) * u;
        comA(g, f, () => {
          fio(g, [de, [x, y]], [[9, pa[1], 0.3]]);
          g.setLineDash([9, 6]);
          g.lineDashOffset = -tm / 14;
          fio(
            g,
            [de, [x, y]],
            [
              [2.6, pa[2]],
              [1.1, '#fff'],
            ],
          );
          g.setLineDash([]);
          if (u > 0.95) {
            const z = 1 + 0.2 * Math.sin(tm / 60);
            em(g, X, Y, tm / 700, 1, 1, () => {
              poly(g, estrelaP(4, 40 * z, 8), pa[1]);
              poly(g, estrelaP(4, 29 * z, 5.6, 0.785), pa[2]);
              poly(g, estrelaP(4, 27 * z, 5), '#fff');
            });
            g.strokeStyle = pa[2];
            g.lineWidth = 1.6;
            g.beginPath();
            g.arc(X, Y, 31, tm / 200, tm / 200 + 4.6);
            g.stroke();
          }
        });
        glow3(X, Y, 42, pa[1], 0.5 * f);
      });
      setTimeout(() => hit && hit(), 110);
    },
    /* 4 · cubo instável: gira, encolhe e explode em quadrados */
    ma4: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        Y = y - 34,
        V = 340;
      const cubo = (z, a, b) => {
          const V0 = [];
          for (const i of [-1, 1])
            for (const j of [-1, 1])
              for (const l of [-1, 1]) {
                let X = i * z,
                  Q = j * z,
                  Z = l * z;
                [X, Z] = [X * Math.cos(a) - Z * Math.sin(a), X * Math.sin(a) + Z * Math.cos(a)];
                [Q, Z] = [Q * Math.cos(b) - Z * Math.sin(b), Q * Math.sin(b) + Z * Math.cos(b)];
                V0.push([X, Q]);
              }
          return V0;
        },
        AR = [
          [0, 1],
          [0, 2],
          [0, 4],
          [1, 3],
          [1, 5],
          [2, 3],
          [2, 6],
          [3, 7],
          [4, 5],
          [4, 6],
          [5, 7],
          [6, 7],
        ];
      f3(V, (g, k, tm) => {
        const z = k < 0.72 ? 28 * mola3(k * 1.9) : 28 * (1 - ei((k - 0.72) / 0.28)) + 3;
        for (const [m, v] of [
          [1, 1],
          [0.5, -1.6],
        ]) {
          const V0 = cubo(z * m, (v * tm) / 210, (v * tm) / 290);
          for (const [i, j] of AR)
            fio(
              g,
              [
                [x + V0[i][0], Y + V0[i][1]],
                [x + V0[j][0], Y + V0[j][1]],
              ],
              [
                [5, pa[0]],
                [3, m < 1 ? pa[3] : pa[1]],
                [1.2, '#fff'],
              ],
            );
          if (m === 1) for (const q of V0) disc(g, x + q[0], Y + q[1], 3.4, pa[2]);
        }
        nucleo(g, A7, x, Y, 22, 0.8);
        oval(g, x, y, R * (1 - 0.6 * k), R * 0.5 * (1 - 0.6 * k), pa[2], 2.4);
      });
      setTimeout(() => {
        const L = Array.from({ length: nq(24) }, (_, i) => [
          (i / 24) * TAU + rnd(-0.1, 0.1),
          rnd(0.35, 1),
          rnd(5, 14),
          rnd(-3, 3),
        ]);
        f3(560, (g, k) => {
          for (const [a, d, z, v] of L)
            comA(g, 1 - ei(k), () =>
              em(
                g,
                x + Math.cos(a) * d * R * 1.15 * eo(k),
                Y + 14 + Math.sin(a) * d * R * 0.72 * eo(k),
                v * k,
                1,
                1,
                () => {
                  const q = z * (1 - k * 0.5);
                  g.fillStyle = hexA(pa[1], 0.7);
                  g.fillRect(-q, -q, q * 2, q * 2);
                  g.strokeStyle = pa[3];
                  g.lineWidth = 2;
                  g.strokeRect(-q, -q, q * 2, q * 2);
                },
              ),
            );
          nucleo(g, A7, x, Y + 10, 50 * (1 - k), 1 - k);
        });
        for (let i = 0; i < 2; i++)
          f3(
            420,
            (g, k) =>
              comA(g, 1 - k, () =>
                em(g, x, y, 0.785 + i * 0.4, 1, 1, () =>
                  em(g, 0, 0, 0, 1, 1, () =>
                    fio(
                      g,
                      poliN(4, R * 1.2 * eo(k)).map(q => [q[0], q[1] * 0.55]),
                      [
                        [7 * (1 - k), pa[1]],
                        [2.6 * (1 - k), '#fff'],
                      ],
                    ),
                  ),
                ),
              ),
            { ground: 1, delay: i * 80 },
          );
        if (s === P) shake(5);
        hit && hit();
      }, V);
    },
    /* 5 · esfera de linhas girando em volta do mago */
    ma5: (s, t, c, hit) => {
      hit && hit();
      f3(4600, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.03, 0.12),
          R = 37 * mola3(clamp01(tm / 420));
        comA(g, a, () => {
          for (let i = 0; i < 6; i++) {
            const w = Math.cos(tm / 900 + (i * Math.PI) / 6);
            g.strokeStyle = i % 2 ? pa[2] : pa[1];
            g.lineWidth = 1.8;
            g.globalAlpha *= 1;
            g.beginPath();
            g.ellipse(x, y - 3, Math.abs(w) * R, R, 0, w > 0 ? -1.57 : 1.57, w > 0 ? 1.57 : 4.71);
            g.stroke();
          }
          for (const h of [-0.55, 0, 0.55]) {
            const q = Math.sqrt(1 - h * h) * R;
            g.strokeStyle = pa[1];
            g.lineWidth = 1.6;
            g.beginPath();
            g.ellipse(x, y - 3 + h * R, q, q * 0.28, 0, 0, Math.PI);
            g.stroke();
          }
          for (let i = 0; i < 6; i++) {
            const z = tm / 700 + i * 1.05,
              h = Math.sin(i * 2.3 + tm / 800) * 0.7,
              q = Math.sqrt(1 - h * h) * R;
            if (Math.sin(z) > -0.2)
              stamp(g, 'runa', A7, x + Math.cos(z) * q, y - 3 + h * R + Math.sin(z) * q * 0.28, 0.95);
          }
          soma(g, () => oval(g, x, y - 3, R, R, hexA(pa[1], 0.5), 4));
        });
        glow3(x, y, 56, pa[1], 0.2 * a);
      });
    },
    /* 6 · mandala: três camadas de geometria abrem uma dentro da outra */
    ma6: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      f3(
        980,
        (g, k, tm) => {
          const f = k > 0.55 ? (1 - k) / 0.45 : 1;
          em(g, x, y, 0, 1, 0.52, () =>
            comA(g, f, () => {
              [
                [1, 8, 2, 1],
                [0.72, 6, 0, -1.4],
                [0.44, 12, 1, 2],
              ].forEach(([m, n, q, v], j) => {
                const e = mola3(clamp01((tm - j * 90) / 330)),
                  r = R * m * e;
                em(g, 0, 0, (v * tm) / 900, 1, 1, () => {
                  g.fillStyle = hexA(pa[0], 0.4);
                  g.beginPath();
                  g.arc(0, 0, r, 0, TAU);
                  g.fill();
                  fio(g, poliN(60, r), [
                    [5, pa[1]],
                    [1.8, pa[3]],
                  ]);
                  if (q === 2) {
                    for (let i = 0; i < 2; i++)
                      fio(g, poliN(4, r, i * 0.785), [
                        [4, pa[1]],
                        [1.6, '#fff'],
                      ]);
                    for (let i = 0; i < n; i++)
                      em(g, Math.cos((i * TAU) / n) * r, Math.sin((i * TAU) / n) * r, (i * TAU) / n, 1, 1, () =>
                        poly(
                          g,
                          [
                            [22, 0],
                            [0, -9],
                            [-7, 0],
                            [0, 9],
                          ],
                          pa[2],
                        ),
                      );
                  } else if (!q) {
                    for (let i = 0; i < 2; i++)
                      fio(g, poliN(3, r, i * Math.PI), [
                        [4.4, pa[1]],
                        [1.8, pa[3]],
                      ]);
                  } else
                    for (let i = 0; i < n; i++)
                      em(g, 0, 0, (i * TAU) / n, 1, 1, () => {
                        g.fillStyle = i % 2 ? pa[2] : pa[1];
                        g.beginPath();
                        g.ellipse(r * 0.55, 0, r * 0.42, r * 0.1, 0, 0, TAU);
                        g.fill();
                      });
                });
              });
            }),
          );
        },
        { ground: 1 },
      );
      setTimeout(() => {
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8 + 0.3;
          f3(400, (g, k) => {
            const X = x + Math.cos(a) * R * 0.85,
              Y = y + Math.sin(a) * R * 0.44,
              h = 95 * Math.sin(Math.min(1, k * 1.6) * 1.57) * (1 - k * 0.3);
            comA(g, 1 - k * k, () => {
              poly(
                g,
                [
                  [X - 6, Y],
                  [X, Y - h],
                  [X + 6, Y],
                  [X, Y + 5],
                ],
                pa[1],
              );
              poly(
                g,
                [
                  [X - 2.6, Y],
                  [X, Y - h * 0.9],
                  [X + 2.6, Y],
                ],
                '#fff',
              );
            });
            glow3(X, Y - 20, 34, pa[1], 0.5 * (1 - k));
          });
        }
        f3(360, (g, k) => nucleo(g, A7, x, y - 12, 72 * (1 - k * 0.4), 1 - k));
        if (s === P) shake(6);
        hit && hit();
      }, 260);
    },
    /* 7 · relógio no chão com os ponteiros disparados e ecos do mago */
    ma7: (s, t, c, hit) => {
      hit && hit();
      f3(
        1700,
        (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.08, 0.3),
            R = 60 * mola3(clamp01(tm / 380));
          comA(g, a, () =>
            em(g, x, y, 0, 1, 0.52, () => {
              g.fillStyle = hexA(pa[0], 0.55);
              g.beginPath();
              g.arc(0, 0, R, 0, TAU);
              g.fill();
              fio(g, poliN(48, R), [
                [6, pa[1]],
                [2.2, pa[3]],
              ]);
              fio(g, poliN(48, R * 0.8), [[1.6, pa[2]]]);
              for (let i = 0; i < 12; i++)
                em(g, 0, 0, (i * TAU) / 12, 1, 1, () =>
                  fio(
                    g,
                    [
                      [R * 0.84, 0],
                      [R * (i % 3 ? 0.93 : 0.7), 0],
                    ],
                    [[i % 3 ? 2.4 : 5, i % 3 ? pa[2] : '#fff']],
                  ),
                );
              for (const [L, w, v] of [
                [0.74, 3.4, 1.0],
                [0.5, 5.4, 0.23],
              ])
                em(g, 0, 0, -1.57 + ((v * tm) / 60) * (1 + k * 2), 1, 1, () => {
                  poly(
                    g,
                    [
                      [-R * 0.14, 0],
                      [0, -w],
                      [R * L, 0],
                      [0, w],
                    ],
                    pa[3],
                  );
                  comA(g, 0.3, () => {
                    g.fillStyle = pa[2];
                    g.beginPath();
                    g.moveTo(0, 0);
                    g.arc(0, 0, R * L, -0.8, 0);
                    g.fill();
                  });
                });
              disc(g, 0, 0, 5, '#fff');
            }),
          );
        },
        { ground: 1 },
      );
      f3(1500, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.1, 0.4);
        for (let i = 0; i < 8; i++) {
          const u = (tm / 620 + i / 8) % 1,
            q = i * 0.785;
          comA(g, a * (1 - u), () =>
            em(g, x + Math.cos(q) * 32, y + 16 - 62 * u + Math.sin(q) * 14, 0, 1, 1, () => {
              poly(
                g,
                [
                  [-5, -7],
                  [5, -7],
                  [0, 0],
                ],
                pa[2],
              );
              poly(
                g,
                [
                  [-5, 7],
                  [5, 7],
                  [0, 0],
                ],
                '#fff',
              );
            }),
          );
        }
        glow3(x, y, 60, pa[1], 0.35 * a);
      });
    },
    /* 8 · fenda do vazio: o espaço rasga na linha e mostra estrelas */
    ma8: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy),
        sd = Math.random() * 60,
        n = 20;
      f3(760, (g, k, tm) => {
        const u = eo(Math.min(1, tm / 170)),
          w = 23 * (k < 0.5 ? mola3(k * 3) : 1 - ei((k - 0.5) * 2)),
          borda = (m, z) => {
            const A1 = [],
              B = [];
            for (let i = 0; i <= n; i++) {
              const q = i / n,
                h = w * m * Math.pow(Math.sin(q * Math.PI), 0.7) * (0.72 + 0.5 * hsh(sd + i)) + z;
              A1.push([D * q * u, -h - hsh(sd + i * 2) * 3]);
              B.push([D * q * u, h + hsh(sd + i * 3) * 3]);
            }
            return [...A1, ...B.reverse()];
          };
        em(g, sx, sy, a, 1, 1, () => {
          comA(g, 0.45, () => poly(g, borda(1.55, 4), pa[1]));
          poly(g, borda(1.16, 2.4), pa[2]);
          poly(g, borda(1.04, 1), '#fff');
          const B = borda(0.9, 0);
          poly(g, B, '#07021a');
          g.save();
          g.beginPath();
          B.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
          g.clip();
          for (let i = 0; i < 26; i++) {
            g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(tm / 90 + i));
            disc(g, hsh(i + sd) * D, (hsh(i + 9) - 0.5) * 40, 0.9 + 1.7 * hsh(i + 5), i % 4 ? '#fff' : pa[2]);
          }
          g.globalAlpha = 0.5;
          brilho(g, A7, D * (0.3 + 0.3 * Math.sin(tm / 300)), 0, 42, 0.7);
          g.restore();
        });
        for (let i = 0; i < 4; i++)
          glow3(
            sx + (Math.cos(a) * D * (i + 0.5)) / 4,
            sy + (Math.sin(a) * D * (i + 0.5)) / 4,
            52,
            pa[1],
            0.45 * (1 - k),
          );
      });
      for (let i = 0; i < 6; i++)
        setTimeout(
          () =>
            risco(sx + (Math.cos(a) * D * i) / 5, sy + (Math.sin(a) * D * i) / 5, 4, A7, {
              ang: a + (i % 2 ? 1.57 : -1.57),
              ab: 0.5,
              v: 150,
              g: 0,
            }),
          40 + i * 26,
        );
      setTimeout(() => {
        if (s === P) shake(6);
        hit && hit();
      }, 170);
    },
    /* 9 · buraco negro: disco de luz inclinado engole tudo */
    ma9: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (!c.start) {
        for (let i = 0; i < 4; i++) {
          const a = Math.random() * TAU;
          f3(
            330,
            (g, k) => {
              const d = R * 1.1 * (1 - ei(k)),
                z = a + k * 2;
              comA(g, Math.min(1, k * 4), () =>
                fio(
                  g,
                  [
                    [c.x + Math.cos(z) * d, c.y - 26 + Math.sin(z) * d * 0.5],
                    [c.x + Math.cos(z - 0.3) * d * 1.16, c.y - 26 + Math.sin(z - 0.3) * d * 0.58],
                  ],
                  [
                    [5 * (1 - k * 0.5), pa[1]],
                    [2, '#fff'],
                  ],
                ),
              );
            },
            { delay: i * 40 },
          );
        }
        hit && setTimeout(hit, 120);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const f = env(k, 0.1, 0.12);
          comA(g, f, () =>
            em(g, c.x, c.y, 0, 1, 0.5, () => {
              for (let j = 0; j < 5; j++) {
                const P0 = [];
                for (let i = 0; i <= 16; i++) {
                  const u = i / 16,
                    z = (j * TAU) / 5 + u * 4 + tm / 380;
                  P0.push([Math.cos(z) * R * u, Math.sin(z) * R * u]);
                }
                fio(g, P0, [
                  [8, pa[0], 0.55],
                  [3, pa[1], 0.8],
                ]);
              }
              fio(g, poliN(50, R), [[3, pa[1], 0.7]]);
            }),
          );
        },
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const f = mola3(clamp01(tm / 350)) * (k > 0.88 ? (1 - k) / 0.12 : 1),
          x = c.x,
          y = c.y - 28,
          r = 24 * f,
          disco = fr => {
            for (const [m, w, q] of [
              [2.5, 11, pa[1]],
              [2.1, 9, pa[2]],
              [1.75, 6, '#fff'],
            ]) {
              g.strokeStyle = q;
              g.lineWidth = w * f;
              g.globalAlpha = 0.9;
              g.beginPath();
              g.ellipse(x, y, r * m, r * m * 0.3, -0.2, fr ? 0 : Math.PI, fr ? Math.PI : TAU);
              g.stroke();
            }
            g.globalAlpha = 1;
            for (let i = 0; i < 9; i++) {
              const z = tm / 190 + i * 0.7;
              if (Math.sin(z) > 0 != fr) continue;
              em(g, x, y, -0.2, 1, 0.3, () => disc(g, Math.cos(z) * r * 2.3, Math.sin(z) * r * 2.3, 4, '#fff'));
            }
          };
        brilho(g, A7, x, y, 80 * f, 0.7);
        disco(false);
        disc(g, x, y, r + 4, pa[2]);
        disc(g, x, y, r + 2, '#fff');
        disc(g, x, y, r, '#04010c');
        disco(true);
      });
    },
    /* 10 · cometa primordial: vem de longe na diagonal, com cauda de cristais */
    ma10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 480,
        ox = -300,
        oy = -420,
        E = Array.from({ length: 16 }, (_, i) => [rnd(-1, 1), rnd(0.1, 1), rnd(4, 9)]);
      f3(
        V,
        (g, k) => {
          oval(g, x, y, R * k, R * 0.5 * k, 'rgba(10,0,40,.4)');
          g.setLineDash([12, 10]);
          oval(g, x, y, R, R * 0.5, pa[2], 3);
          g.setLineDash([]);
        },
        { ground: 1 },
      );
      f3(V, (g, k, tm) => {
        const u = ei(k) * 0.6 + k * 0.4,
          X = x + ox * (1 - u),
          Y = y - 20 + oy * (1 - u),
          z = 1 + u * 0.5,
          an = Math.atan2(-oy, -ox);
        em(g, X, Y, an, 1, 1, () => {
          for (const [L, w, q, a] of [
            [250, 46, pa[0], 0.7],
            [215, 34, pa[1], 0.8],
            [165, 21, pa[2], 0.9],
            [110, 10, '#ffffff', 1],
          ])
            comA(g, a, () => {
              g.fillStyle = q;
              g.beginPath();
              g.moveTo(w * 0.6 * z, 0);
              g.quadraticCurveTo(0, -w * z, -L, Math.sin(tm / 40) * 8);
              g.quadraticCurveTo(0, w * z, w * 0.6 * z, 0);
              g.fill();
            });
          for (const [o, d, m] of E)
            em(g, -d * 230, o * 44 * d, tm / 90 + d * 9, 1, 1, () =>
              poly(
                g,
                [
                  [m, 0],
                  [0, -m * 0.6],
                  [-m, 0],
                  [0, m * 0.6],
                ],
                d > 0.5 ? pa[2] : '#fff',
              ),
            );
        });
        em(g, X, Y, tm / 160, 1, 1, () => {
          poly(g, estrelaP(7, 40 * z, 26 * z), pa[0]);
          poly(g, estrelaP(7, 35 * z, 23 * z), pa[1]);
          poly(
            g,
            [
              [-20, -8],
              [2, -24],
              [18, 2],
              [-4, 6],
            ].map(q => [q[0] * z, q[1] * z]),
            pa[2],
          );
          poly(
            g,
            [
              [-12, -8],
              [2, -18],
              [8, -4],
            ].map(q => [q[0] * z, q[1] * z]),
            '#fff',
          );
        });
        glow3(X, Y, 110, pa[1], 0.8);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) {
          shake(16);
        }
        f3(460, (g, k) => clarao4(g, A7, x, y - 22, 66, k));
        for (let i = 0; i < 3; i++)
          f3(
            700,
            (g, k) =>
              comA(g, 1 - k, () =>
                em(g, x, y, 0, 1, 0.52, () =>
                  em(g, 0, 0, i * 0.5 + k, 1, 1, () =>
                    fio(g, poliN([6, 5, 8][i], R * (1.3 - i * 0.25) * eo(k)), [
                      [13 * (1 - k), pa[1]],
                      [5 * (1 - k), '#fff'],
                    ]),
                  ),
                ),
              ),
            { ground: 1, delay: i * 80 },
          );
        const L = Array.from({ length: 13 }, (_, i) => {
          const a = (i / 13) * TAU;
          return [
            Math.cos(a) * R * (0.3 + 0.55 * (i % 2)),
            Math.sin(a) * R * 0.5 * (0.3 + 0.55 * (i % 2)),
            50 + 40 * hsh(i),
            Math.cos(a) * 30,
          ];
        }).sort((a, b) => a[1] - b[1]);
        f3(1100, (g, k) => {
          for (const [dx, dy, h, le] of L)
            comA(g, k > 0.65 ? (1 - k) / 0.35 : 1, () =>
              spike(g, x + dx, y + dy, h * mola3(k * 3.4), 17, le, pa, 'luz'),
            );
        });
        lascas(
          x,
          y - 20,
          18,
          (g, z) => {
            poly(
              g,
              [
                [z, 0],
                [0, -z * 0.6],
                [-z, 0],
                [0, z * 0.6],
              ],
              pa[1],
            );
            poly(
              g,
              [
                [z, 0],
                [0, -z * 0.6],
                [-z * 0.4, 0],
              ],
              '#fff',
            );
          },
          { v: 330, up: 170, s: 9, life: 950 },
        );
        brasaChao(x, y, R * 0.8, A7, 2000);
      }, V);
    },
  });
}
