import './invocador.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { flash, shake, rnd, ecen, efeet } from '../../efeitos/particulas.js';
import { eo, f3, TAU, glow3, clamp01, disc, oval, hsh, ei, nq, PAL3 } from '../../efeitos/pecas.js';
import { EST, SPG } from '../receitas.js';
import { em, comA, soma, brilho, mola3, env, fio, nucleo, rumo } from '../desenho/base.js';
import {
  brasas78,
  aneis78,
  estouro78,
  penumbra78,
  cortes78,
  golpe78,
  trinca78,
  racha78,
} from '../../efeitos/luz-golpes.js';
import {
  poca78,
  nevoa80,
  tufos80,
  pilares80,
  plasma80,
  fita80,
  espiral80,
  selo80,
  poca80,
  raio80,
  domo80,
  feixe80,
  tiro80,
  classe80,
  prep78,
  ave80,
  floco80,
  crist80,
  poe80,
  drag80,
  pena80t,
  fenix80,
  asa80,
  serpe80,
} from '../../efeitos/luz-formas.js';
/* MAGO v80 — Fogo, Gelo e Arcano em luz. As chamas pintadas de mf3, mf4, mf6 e mf9 ficaram. Números iguais. */
PAL3.lume = ['#260500', '#e2430a', '#ffa22a', '#fffbd0'];
PAL3.neve = ['#04203c', '#2a90e0', '#a8ecff', '#ffffff'];
PAL3.arca = ['#17042e', '#9a2cee', '#e896ff', '#ffffff'];
for (const k of ['lume', 'neve', 'arca']) {
  SPG[k] = 'estrela';
  EST[k] = 'luz';
}
{
  const F = 'lume',
    G = 'neve',
    A = 'arca',
    pf = PAL3.lume,
    pg = PAL3.neve,
    pa = PAL3.arca,
    eu = (s, t) => s === P || t === P;
  const rachas = (x, y, n, R, pal, o) => {
    for (let i = 0; i < n; i++)
      racha78(trinca78(x, y, (i / n) * TAU + rnd(0, 0.4), R, 7), 6, pal, o || { h: 40, life: 1100 });
  };
  const cr = (g, x, y, h, inc, u, a = 1, w = 0.45) => {
    if (u <= 0.02) return;
    const im = crist80(G);
    em(g, x, y, inc, 1, 1, () => {
      g.imageSmoothingEnabled = true;
      comA(g, a, () => {
        g.drawImage(im, (-h * w) / 2, -h * u, h * w, h * u);
        soma(g, () => comA(g, 0.2, () => g.drawImage(im, (-h * w) / 2, -h * u, h * w, h * u)));
      });
    });
  };
  const lascas = (x, y, n, v, h = 20) => {
    const L = Array.from({ length: nq(n) }, () => [
      rnd(0, TAU),
      rnd(0.4, 1) * v,
      rnd(0, 6),
      rnd(-9, 9),
      rnd(0.6, 1.3) * h,
    ]);
    f3(720, (g, k) => {
      const q = k * 0.72;
      for (const [z, d, r, w, l] of L) {
        const X = x + Math.cos(z) * d * q,
          Y = y + Math.sin(z) * d * q * 0.7 - 90 * q + 250 * q * q;
        em(g, X, Y, r + w * q, 1, 1, () => cr(g, 0, l / 2, l, 0, 1, 1 - k * k));
      }
    });
  };
  classe80(
    'fogo',
    'mf',
    {
      mf1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          F,
          {
            spd: 0.7,
            w: 40,
            cauda: 13,
            des: (g, x, y, a, tm) => {
              plasma80(g, x, y, 15, F, tm);
              if (Math.random() < 0.5) brasas78(x, y, 1, F, { v: 50, life: 420 });
            },
          },
          (X, Y, a) => {
            estouro78(X, Y, 48, F, { n: 20 });
            tufos80(X, Y, 4, F, { r: 12, s: 28, esc: 1, life: 600 });
            brasas78(X, Y, 14, F, { ang: a, ab: 1.2, v: 220 });
            if (s === P) shake(2.5);
            hit && hit();
          },
        ),
      /* 2 · Serpente de fogo que se enrola e morde */
      mf2: (s, t, c, hit) => {
        const r = rumo(s, t),
          V = 300;
        f3(1900, (g, k, tm) => {
          if (t.hp <= 0) return;
          const [X, Y] = ecen(t),
            pos = q => {
              if (q < V) {
                const u = q / V;
                return [r.x + (X - 34 - r.x) * u, r.y + (Y + 22 - r.y) * u + Math.sin(u * 9) * 15 * (1 - u)];
              }
              const w = (q - V) / 1000,
                z = Math.PI + w * 9,
                d = 34 * (1 - 0.22 * Math.min(1, w));
              return [X + Math.cos(z) * d, Y + 22 - 48 * Math.min(1, w) + Math.sin(z) * d * 0.36];
            };
          const f = k > 0.82 ? (1 - k) / 0.18 : 1;
          serpe80(
            g,
            Array.from({ length: 22 }, (_, i) =>
              pos(Math.max(0, Math.min(tm, V + 1000 + (tm - V - 1000) * 0.3) - (21 - i) * 17)),
            ),
            17,
            F,
            f,
            32,
          );
          glow3(X, Y, 52, pf[1], 0.5 * f);
        });
        setTimeout(() => {
          estouro78(...ecen(t), 36, F, { n: 14 });
          hit && hit();
        }, V);
      },
      mf5: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        const cai = (X, Y, z, d) => {
          const V = 340,
            l = 1;
          f3(
            V,
            (g, k, tm) => {
              const P0 = u => {
                const e = u * u;
                return [X + l * 110 * (1 - e), Y - 8 - 290 * (1 - e)];
              };
              fita80(
                g,
                Array.from({ length: 12 }, (_, i) => P0(Math.max(0, k - (11 - i) * 0.045))),
                z * 2.9,
                F,
              );
              const [a, b] = P0(k);
              plasma80(g, a, b, z, F, tm + d, 1, 1);
              glow3(a, b, z * 3.6, pf[1], 0.8);
            },
            { delay: d },
          );
          f3(
            V,
            (g, k) => comA(g, k, () => oval(g, X, Y, z * 2.4 * (1.4 - 0.4 * k), z * 1.2 * (1.4 - 0.4 * k), pf[2], 2)),
            { ground: 1, delay: d },
          );
          setTimeout(() => {
            estouro78(X, Y - 6, z * 3.3, F, { n: 20, life: 380 });
            aneis78(X, Y, z * 3.2, F, 1, 6);
            rachas(X, Y, 4, z * 2.6, F, { h: 30, life: 900 });
            tufos80(X, Y, 3, F, { r: 12, s: 28, esc: 1, life: 620 });
            if (eu(s, t)) shake(3.5);
          }, V + d);
        };
        if (!c.start) {
          const a = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.85;
          cai(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, rnd(15, 20), 0);
          hit && setTimeout(hit, 340);
          return;
        }
        f3(sk.dur + 300, (g, k, tm) => selo80(g, x, y, R, F, env(k, 0.06, 0.15) * 0.8, tm * 1.5, 6), { ground: 1 });
        cai(x, y, 25, 30);
      },
      /* 7 · Guarda da Fênix */
      mf7: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, F, 2, 5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320)),
            L = [0, 1, 2]
              .map(i => {
                const z = tm / 700 + i * 2.094;
                return [z, Math.sin(z)];
              })
              .sort((p, q) => p[1] - q[1]);
          let f = 0;
          const dm = () => domo80(g, x, y - 2, 43 * u, F, a * 0.75, tm, { arcos: 3 });
          for (const [z, q] of L) {
            if (!f && q > 0) {
              f = 1;
              dm();
            }
            fita80(
              g,
              Array.from({ length: 9 }, (_, j) => {
                const e = z - (8 - j) * 0.12;
                return [x + Math.cos(e) * 50, y - 4 + Math.sin(e) * 17];
              }),
              17,
              F,
              a * (q < 0 ? 0.5 : 1),
            );
            poe80(
              g,
              fenix80(F),
              x + Math.cos(z) * 50,
              y - 6 + q * 17,
              38 * u,
              0,
              0.7 + 0.3 * Math.sin(tm / 70 + z),
              a * (q < 0 ? 0.55 : 1),
              0.35,
            );
          }
          if (!f) dm();
        });
      },
      mf8: (s, t, c, hit) => {
        hit && hit();
        const [X, Y] = efeet(s);
        pilares80(X, Y, 42, 220, F, { life: 680 });
        estouro78(X, Y - 26, 56, F);
        f3(2700, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.05, 0.2),
            b = eo(clamp01(tm / 380)) * (0.84 + 0.16 * Math.sin(tm / 170));
          for (const l of [-1, 1]) asa80(g, x, y - 8, 84, l, F, b, a);
          soma(g, () => {
            for (let i = 0; i < 12; i++) {
              const w = (tm / 800 + i / 12) % 1,
                z = i * 2.4;
              comA(g, a * Math.sin(w * Math.PI), () =>
                nucleo(g, F, x + Math.cos(z) * 58 + Math.sin(tm / 160 + i) * 5, y + 26 - 86 * w, 5, 1),
              );
            }
          });
          glow3(x, y - 8, 96, pf[1], 0.6 * a);
        });
      },
      /* 10 · SUPERNOVA: a fênix sobe, vira estrela e a estrela morre */
      mf10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 1040,
          H = 150;
        if (me) penumbra78(x, y, V + 900, 0.8, '#0e0300');
        f3(
          V + 120,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), F, Math.min(1, k * 5), tm * 1.3, 8);
            poca80(g, x, y, R * 0.8 * eo(Math.min(1, k * 2)), F, tm * 1.3, 0.7);
          },
          { ground: 1 },
        );
        f3(620, (g, k, tm) => {
          const u = eo(k),
            f = k > 0.75 ? (1 - k) / 0.25 : Math.min(1, k * 5);
          poe80(
            g,
            fenix80(F),
            x,
            y + 30 - (H + 34) * u,
            190 * (0.45 + 0.55 * u),
            0,
            0.82 + 0.18 * Math.sin(tm / 55),
            f,
            0.4,
          );
          glow3(x, y - H * u, 170, pf[1], 0.7 * f);
        });
        f3(
          V - 480,
          (g, k, tm) => {
            const u = k < 0.62 ? eo(k / 0.62) : 1 - ei((k - 0.62) / 0.38) * 0.82,
              z = 62 * u,
              tr = k > 0.6 ? rnd(-4, 4) : 0;
            soma(g, () => brilho(g, F, x + tr, y - H, z * 3, 0.8));
            for (let i = 0; i < 3; i++)
              em(g, x, y - H, i * 0.9 + tm / 900, 1, 0.3, () =>
                fio(
                  g,
                  Array.from({ length: 22 }, (_, j) => [
                    Math.cos((j / 21) * TAU) * z * (1.6 + i * 0.3),
                    Math.sin((j / 21) * TAU) * z * (1.6 + i * 0.3),
                  ]),
                  [
                    [6, pf[1], 0.5],
                    [2, pf[3]],
                  ],
                ),
              );
            plasma80(g, x + tr, y - H, z, F, tm);
            if (k > 0.55) espiral80(g, x, y - H, R * 1.6, F, k * 1.6, tm, 22, -1, 0.8);
            glow3(x, y - H, 200 * u + 60, pf[1], 0.9);
          },
          { delay: 480 },
        );
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(22);
            flash('#fff0c0', 0.42);
          }
          estouro78(x, y - 40, 185, F, { n: 56, life: 640 });
          pilares80(x, y + 8, 100, 350, F, { life: 820 });
          aneis78(x, y, R * 1.55, F, 3, 14);
          f3(700, (g, k) =>
            soma(g, () =>
              comA(g, 1 - k, () => oval(g, x, y - 40, R * 1.8 * eo(k), R * 1.8 * eo(k), pf[2], 12 * (1 - k))),
            ),
          );
          rachas(x, y, 9, R * 1.2, F, { h: 90, life: 1800 });
          tufos80(x, y - 10, 18, F, { r: R, s: 66, esc: 1, life: 1300, up: 50 });
          brasas78(x, y - 20, 64, F, { r: R * 0.5, v: 440, life: 1500, s: 1.5 });
        }, V);
      },
    },
    [
      () => fenix80(F),
      () => pena80t(F),
      () => drag80(F),
      () => poca78(F, 1),
      ...[0, 1, 2].map(v => () => nevoa80(F, v, 1)),
    ],
  );

  classe80(
    'gelo',
    'mg',
    {
      mg1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          G,
          {
            spd: 0.85,
            w: 24,
            des: (g, x, y, a) => {
              em(g, x, y, a + 1.571, 1, 1, () => cr(g, 0, 32, 62, 0, 1, 1, 0.3));
            },
          },
          (X, Y, a) => {
            estouro78(X, Y, 42, G, { n: 16 });
            lascas(X, Y, 7, 150, 17);
            hit && hit();
          },
        ),
      mg2: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          G,
          {
            spd: 0.62,
            w: 24,
            lado: (Math.random() < 0.5 ? -1 : 1) * rnd(36, 78),
            des: (g, x, y, a, tm) =>
              em(g, x, y, a, 1, 0.55 + 0.45 * Math.abs(Math.sin(tm / 62)), () =>
                poe80(g, ave80(G), 0, 0, 44, 0, 1, 1, 0.35),
              ),
          },
          (X, Y) => {
            estouro78(X, Y, 38, G, { n: 14 });
            lascas(X, Y, 5, 130, 14);
            hit && hit();
          },
        ),
      /* 3 · Flor de Inverno: a flor de cristal abre do chão */
      mg3: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          L = [];
        for (const [n, l, r] of [
          [9, 0.95, 0.62],
          [7, 0.8, 0.34],
          [3, 0.7, 0.08],
        ])
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + l * 3;
            L.push([Math.cos(z) * r, Math.sin(z) * r, l, Math.cos(z) * (0.75 * r + 0.1)]);
          }
        L.sort((p, q) => p[1] - q[1]);
        f3(1150, (g, k, tm) => {
          const f = k > 0.74 ? (1 - k) / 0.26 : 1;
          for (const [cx, sy, l, inc] of L) {
            const d = Math.hypot(cx, sy);
            cr(g, x + cx * R, y + 6 + sy * R * 0.5, 88 * l, inc, mola3(clamp01((tm - 40 - d * 130) / 200)), f, 0.34);
          }
          glow3(x, y - 24, R * 1.4, pg[1], 0.55 * f);
        });
        f3(
          1150,
          (g, k, tm) =>
            em(g, x, y, 0, 1, 0.5, () =>
              poe80(g, floco80(G), 0, 0, R * 2.5 * eo(clamp01(tm / 240)), tm / 1500, 1, env(k, 0.05, 0.3) * 0.8, 0.2),
            ),
          { ground: 1 },
        );
        setTimeout(() => {
          estouro78(x, y - 16, 74, G, { n: 26 });
          aneis78(x, y, R * 1.25, G, 2, 7);
          lascas(x, y - 20, 10, 210, 18);
          tufos80(x, y, 6, G, { r: R * 0.6, s: 38, esc: 0, life: 900, a: 0.5 });
          if (s === P) shake(5);
          hit && hit();
        }, 170);
      },
      mg4: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, G, 2, 5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320));
          domo80(g, x, y - 2, 45 * u, G, a * 0.85, tm, { arcos: 2 });
          [0, 1, 2, 3].forEach(i => {
            const z = tm / 1000 + i * 1.571,
              q = Math.sin(z);
            poe80(
              g,
              floco80(G),
              x + Math.cos(z) * 48,
              y - 2 + q * 16,
              31 * u,
              tm / 700 + i,
              0.35 + 0.65 * Math.abs(q),
              a * (q < 0 ? 0.45 : 0.95),
              0.3,
            );
          });
        });
      },
      /* 5 · Avalanche */
      mg5: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          D = Math.hypot(ex - sx, ey - sy),
          L = [];
        for (let i = 0; i < 16; i++) {
          const q = (i + 0.6) / 16;
          L.push([
            sx + (ex - sx) * q - Math.sin(a) * rnd(-26, 26),
            sy + (ey - sy) * q + Math.cos(a) * rnd(-20, 20) + 14,
            rnd(40, 58) + q * 42,
            Math.cos(a) * rnd(0.15, 0.5),
            q * 260,
          ]);
        }
        L.sort((p, q) => p[1] - q[1]);
        f3(1150, (g, k, tm) => {
          const f = k > 0.74 ? (1 - k) / 0.26 : 1;
          for (const [X, Y, h, inc, d] of L) cr(g, X, Y, h, inc, mola3(clamp01((tm - d) / 170)), f);
          glow3((sx + ex) / 2, (sy + ey) / 2, D * 0.6, pg[1], 0.4 * f);
        });
        for (let i = 1; i < 7; i++)
          setTimeout(() => {
            const X = sx + ((ex - sx) * i) / 6,
              Y = sy + ((ey - sy) * i) / 6;
            tufos80(X, Y, 4, G, { r: 26, s: 38, life: 900, a: 0.6 });
            estouro78(X, Y, 34, G, { n: 8, life: 260 });
            if (s === P) shake(2.5);
          }, i * 42);
        setTimeout(() => hit && hit(), 130);
        setTimeout(() => lascas(ex, ey, 9, 180, 18), 260);
      },
      /* 6 · Pião Glacial */
      mg6: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        if (!c.start) {
          golpe78(x, y - 6, R * 1.1, Math.random() * 6, G, { esc: 0, flat: 0.5, life: 220, luz: 0.7 });
          lascas(x, y - 10, 4, 160, 14);
          hit && setTimeout(hit, 40);
          return;
        }
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.06, 0.12),
            FQ = cortes78(G, 0);
          g.imageSmoothingEnabled = true;
          for (let j = 0; j < 4; j++)
            for (let q = 0; q < 2; q++) {
              const e = (R / 118) * (1 - Math.abs(j - 1.2) * 0.2);
              em(g, x, y + 6 - j * 19, 0, 1, 0.4, () =>
                em(g, 0, 0, tm / (66 + j * 12) + q * Math.PI + j, e, e, () => {
                  comA(g, a * 0.7, () => g.drawImage(FQ[3 + (j % 3)], -128, -128));
                  soma(g, () => comA(g, a * 0.4, () => g.drawImage(FQ[3 + (j % 3)], -128, -128)));
                }),
              );
            }
          cr(g, x, y + 14, 104, Math.sin(tm / 90) * 0.06, 1, a);
          glow3(x, y - 30, R * 1.3, pg[1], 0.5 * a);
        });
        f3(
          sk.dur,
          (g, k, tm) =>
            em(g, x, y, 0, 1, 0.5, () =>
              poe80(g, floco80(G), 0, 0, R * 2.2, tm / 400, 1, env(k, 0.06, 0.12) * 0.8, 0.2),
            ),
          { ground: 1 },
        );
      },
      /* 7 · Nevasca */
      mg7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        const agulha = d => {
          const z = Math.random() * TAU,
            q = Math.sqrt(Math.random()) * R * 0.9,
            X = x + Math.cos(z) * q,
            Y = y + Math.sin(z) * q * 0.5;
          f3(
            170,
            (g, k) =>
              em(g, X + 60 * (1 - k), Y - 190 * (1 - k), Math.PI + 0.3, 1, 1, () => cr(g, 0, 0, 46, 0, 1, 1, 0.24)),
            { delay: d },
          );
          setTimeout(() => {
            estouro78(X, Y - 4, 22, G, { n: 8, life: 240 });
            aneis78(X, Y, 20, G, 1, 3);
          }, d + 170);
        };
        if (!c.start) {
          for (let i = 0; i < 4; i++) agulha(i * 90);
          hit && setTimeout(hit, 180);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            selo80(g, x, y, R, G, env(k, 0.05, 0.1) * 0.7, tm, 6);
            em(g, x, y, 0, 1, 0.5, () =>
              poe80(g, floco80(G), 0, 0, R * 1.5, -tm / 1400, 1, env(k, 0.05, 0.1) * 0.6, 0.2),
            );
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.06, 0.12);
          for (let j = 0; j < 7; j++) {
            const w = j / 6,
              r = R * (1.06 - 0.3 * w),
              z0 = tm / (210 + j * 22) + j * 2.1,
              P0 = [];
            for (let i = 0; i <= 11; i++) {
              const z = z0 + i * 0.24;
              P0.push([x + Math.cos(z) * r, y - 104 * w + Math.sin(z) * r * 0.42]);
            }
            fita80(g, P0, 15, G, a * 0.7);
          }
          soma(g, () => {
            for (let i = 0; i < 30; i++) {
              const w = (tm / 620 + hsh(i)) % 1,
                z = i * 2.4 + tm / 400,
                d = R * Math.sqrt(hsh(i * 3));
              comA(g, a * Math.sin(w * Math.PI), () =>
                nucleo(g, G, x + Math.cos(z) * d + 30 * (1 - w), y - 120 * (1 - w) + Math.sin(z) * d * 0.5, 4, 1),
              );
            }
          });
          glow3(x, y - 30, R * 1.3, pg[1], 0.35 * a);
        });
      },
      /* 8 · Prisão de Gelo */
      mg8: (s, t, c, hit) => {
        const V = 520;
        f3(V, (g, k, tm) => {
          const [X, Y] = efeet(t),
            u = eo(clamp01(tm / 170)),
            tr = tm > 340 ? rnd(-2.4, 2.4) : 0;
          for (const [dx, h, inc] of [
            [-19, 66, -0.2],
            [19, 66, 0.2],
          ])
            cr(g, X + dx + tr, Y + 5, h, inc, u, 1);
          cr(g, X + tr, Y + 9, 118, 0, u, 0.86, 0.62);
          if (tm > 260)
            soma(g, () => {
              for (let i = 0; i < 4; i++) {
                const z = -2.4 + i * 0.7;
                fio(
                  g,
                  [
                    [X + tr, Y - 44],
                    [X + tr + Math.cos(z) * 13, Y - 44 + Math.sin(z) * 17],
                    [
                      X + tr + Math.cos(z + 0.3) * 30 * clamp01((tm - 260) / 160),
                      Y - 44 + Math.sin(z + 0.3) * 40 * clamp01((tm - 260) / 160),
                    ],
                  ],
                  [
                    [3.4, pg[2], 0.7],
                    [1.4, pg[3]],
                  ],
                );
              }
            });
          glow3(X, Y - 40, 74, pg[1], 0.6);
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          estouro78(X, Y - 6, 78, G, { n: 32 });
          aneis78(X, Y + 18, 72, G, 2, 7);
          lascas(X, Y, 20, 280, 26);
          if (s === P) shake(7);
          hit && hit();
        }, V);
      },
      /* 9 · Lança dos Céus */
      mg9: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          V = 400;
        f3(V, (g, k, tm) => selo80(g, x, y, R * eo(Math.min(1, k * 2.4)), G, Math.min(1, k * 4), tm * 2, 6), {
          ground: 1,
        });
        f3(V + 620, (g, k, tm) => {
          const b = clamp01(tm / 200),
            u = ei(clamp01((tm - 180) / (V - 180))),
            f = tm > V + 320 ? 1 - (tm - V - 320) / 300 : 1;
          em(g, x, y + 10 - 200 - 210 * (1 - u), Math.PI, 1, 1, () => cr(g, 0, 0, 205, 0, 1, b * f, 0.3));
          if (u < 1)
            fita80(
              g,
              [0, 1, 2, 3, 4, 5].map(i => [x, y - 210 * (1 - u) - 330 + i * 34]),
              44,
              G,
              b * 0.7,
            );
          glow3(x, y - 90, 110, pg[1], 0.6 * b * f);
        });
        setTimeout(() => {
          estouro78(x, y - 8, 96, G, { n: 38, life: 480 });
          aneis78(x, y, R * 1.4, G, 3, 9);
          rachas(x, y, 7, R * 1.2, G, { h: 60, life: 1300 });
          lascas(x, y - 10, 14, 260, 22);
          f3(800, (g, k, tm) => {
            for (let i = 0; i < 8; i++) {
              const z = (i / 8) * TAU;
              cr(
                g,
                x + Math.cos(z) * R * 0.7,
                y + 4 + Math.sin(z) * R * 0.35,
                52,
                Math.cos(z) * 0.6,
                mola3(clamp01(tm / 180)),
                k > 0.7 ? (1 - k) / 0.3 : 1,
              );
            }
          });
          if (s === P) shake(9);
          hit && hit();
        }, V);
      },
      /* 10 · ZERO ABSOLUTO */
      mg10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 1040,
          H = 176;
        if (me) penumbra78(x, y, V + 900, 0.8, '#020a16');
        f3(
          V + 120,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), G, Math.min(1, k * 5), tm, 6);
            em(g, x, y, 0, 1, 0.5, () =>
              poe80(g, floco80(G), 0, 0, R * 2.2 * eo(Math.min(1, k * 2)), tm / 1300, 1, 0.9, 0.3),
            );
          },
          { ground: 1 },
        );
        const L = [];
        for (let j = 0; j < 3; j++) {
          const n = 7 + j * 4;
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + j * 0.5;
            L.push([
              x + Math.cos(z) * R * (0.36 + 0.3 * j),
              y + 10 + Math.sin(z) * R * (0.18 + 0.15 * j),
              rnd(56, 78) + j * 12,
              Math.cos(z) * (0.16 + 0.16 * j),
              160 + j * 170 + i * 12,
            ]);
          }
        }
        L.sort((p, q) => p[1] - q[1]);
        f3(V + 40, (g, k, tm) => {
          const u = eo(clamp01(tm / 420));
          em(g, x, y - H, 0, 1, 0.74, () => {
            poe80(g, floco80(G), 0, 0, 230 * u, -tm / 900, 1, u, 0.12);
            poe80(g, floco80(G), 0, 0, 120 * u, tm / 700, 1, u * 0.8, 0.1);
          });
          const q = clamp01((tm - 540) / 300);
          if (q > 0) feixe80(g, x, y - H, x, y, 70 * q, G, tm, q * 0.9);
          const tr = tm > 860 ? rnd(-2, 2) : 0;
          for (const [X, Y, h, inc, d] of L) cr(g, X + tr, Y, h, inc, mola3(clamp01((tm - d) / 200)), 1);
          glow3(x, y - H, 210 * u, pg[1], 0.8);
          glow3(x, y - 20, R * 1.4, pg[1], 0.5 * u);
        });
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#e0f6ff', 0.4);
          }
          estouro78(x, y - 16, 170, G, { n: 54, life: 620 });
          pilares80(x, y + 8, 90, 340, G, { life: 780 });
          aneis78(x, y, R * 1.5, G, 3, 13);
          for (let i = 0; i < 6; i++) lascas(x + Math.cos(i) * R * 0.5, y - 20 + Math.sin(i) * R * 0.25, 9, 330, 27);
          tufos80(x, y, 14, G, { r: R, s: 62, life: 1300, a: 0.55 });
          brasas78(x, y - 14, 44, G, { r: R * 0.5, v: 380, life: 1300, s: 1.3 });
        }, V);
      },
    },
    [() => crist80(G), () => floco80(G), () => ave80(G), ...prep78(G, 0)],
  );

  const estr = (g, x, y, R, a, rot = 0) =>
    soma(g, () => {
      brilho(g, A, x, y, R * 1.2, a * 0.42);
      for (let i = 0; i < 4; i++) {
        const z = rot + i * 1.571;
        comA(g, a, () =>
          fio(
            g,
            [
              [x, y],
              [x + Math.cos(z) * R * (i % 2 ? 0.66 : 1), y + Math.sin(z) * R * (i % 2 ? 0.66 : 1)],
            ],
            [
              [4, pa[2], 0.6],
              [1.6, pa[3]],
            ],
          ),
        );
      }
    });
  const cubo = (g, x, y, R, tm, a) => {
    const V0 = [];
    for (let i = 0; i < 8; i++) {
      let X = i & 1 ? 1 : -1,
        Y = i & 2 ? 1 : -1,
        Z = i & 4 ? 1 : -1;
      const q = tm / 420,
        w = tm / 590;
      [X, Z] = [X * Math.cos(q) - Z * Math.sin(q), X * Math.sin(q) + Z * Math.cos(q)];
      [Y, Z] = [Y * Math.cos(w) - Z * Math.sin(w), Y * Math.sin(w) + Z * Math.cos(w)];
      const p = 1 + Z * 0.16;
      V0.push([x + X * R * 0.62 * p, y + Y * R * 0.62 * p]);
    }
    soma(g, () =>
      comA(g, a, () => {
        for (let i = 0; i < 8; i++)
          for (const b of [1, 2, 4])
            if (!(i & b))
              fio(
                g,
                [V0[i], V0[i | b]],
                [
                  [7, pa[1], 0.5],
                  [2.6, pa[3]],
                ],
              );
        for (const v of V0) nucleo(g, A, v[0], v[1], R * 0.18, 1);
      }),
    );
  };
  classe80(
    'arcano',
    'ma',
    {
      ma1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          A,
          {
            spd: 0.64,
            w: 18,
            lado: (Math.random() < 0.5 ? -1 : 1) * rnd(22, 66),
            des: (g, x, y, a, tm) => {
              estr(g, x, y, 17, 1, tm / 160);
              plasma80(g, x, y, 6.5, A, tm);
            },
          },
          (X, Y) => {
            estouro78(X, Y, 32, A, { n: 12, life: 280 });
            hit && hit();
          },
        ),
      /* 2 · Feixe Prismático */
      ma2: (s, t, c, hit) => {
        const r = rumo(s, t),
          C3 = ['neve', 'arca', 'rosa'];
        f3(620, (g, k, tm) => {
          const [X, Y] = ecen(t),
            a = env(k, 0.06, 0.35),
            u = eo(Math.min(1, k * 4)),
            px = -Math.sin(r.a),
            py = Math.cos(r.a);
          C3.forEach((p, i) => {
            const o = (i - 1) * 26 * (1 - u);
            feixe80(g, r.x + px * o, r.y + py * o, X, Y, (i === 1 ? 34 : 18) * a, p, tm + i * 80, a);
          });
          estr(g, r.x, r.y, 30, a, tm / 200);
          soma(g, () => nucleo(g, A, X, Y, 40, a));
          glow3(X, Y, 80, pa[1], 0.8 * a);
        });
        setTimeout(() => {
          estouro78(...ecen(t), 52, A, { n: 24 });
          if (s === P) shake(3);
          hit && hit();
        }, 130);
      },
      ma3: (s, t, c, hit) => {
        const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s);
        f3(950, (g, k, tm) => {
          const [X, Y] = ecen(t),
            f = env(k, 0.05, 0.4),
            u = eo(Math.min(1, k * 6));
          soma(g, () =>
            comA(g, f, () =>
              fio(
                g,
                [de, [de[0] + (X - de[0]) * u, de[1] + (Y - de[1]) * u]],
                [
                  [8, pa[1], 0.5],
                  [2.4, pa[3]],
                ],
              ),
            ),
          );
          if (u >= 0.9) {
            estr(g, X, Y, 34 + 5 * Math.sin(tm / 80), f, tm / 700);
            soma(g, () =>
              comA(g, f * 0.7, () => {
                g.strokeStyle = pa[2];
                g.lineWidth = 1.6;
                g.beginPath();
                g.arc(X, Y, 25, 0, TAU);
                g.stroke();
              }),
            );
          }
        });
        setTimeout(() => {
          estouro78(...ecen(t), 40, A, { n: 16, life: 320 });
          hit && hit();
        }, 140);
      },
      /* 4 · Cubo Instável */
      ma4: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          V = 440;
        f3(V, (g, k, tm) => selo80(g, x, y, R * (1.2 - 0.3 * k), A, k, tm * 2.4, 4), { ground: 1 });
        f3(V, (g, k, tm) => {
          const u = k < 0.6 ? eo(k / 0.6) : 1 - ei((k - 0.6) / 0.4) * 0.8,
            tr = k > 0.6 ? rnd(-3, 3) : 0;
          cubo(g, x + tr, y - 34, 50 * u, tm * (1 + k * 2), 1);
          plasma80(g, x + tr, y - 34, 13 + 12 * k, A, tm);
          espiral80(g, x, y - 34, R * 1.3, A, k, tm, 12, -1, 0.7);
          glow3(x, y - 34, 90, pa[1], 0.8 * k);
        });
        setTimeout(() => {
          estouro78(x, y - 26, 92, A, { n: 36, life: 480 });
          aneis78(x, y, R * 1.3, A, 3, 8);
          for (let i = 0; i < 6; i++) {
            const z = i * 1.047;
            f3(560, (g, k, tm) =>
              cubo(
                g,
                x + Math.cos(z) * R * 1.3 * eo(k),
                y - 30 + Math.sin(z) * R * eo(k) - 20 * k,
                13 * (1 - k * 0.5),
                tm * 2,
                1 - k,
              ),
            );
          }
          if (s === P) shake(7);
          hit && hit();
        }, V);
      },
      /* 5 · Esfera Arcana */
      ma5: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, A, 2, 5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320));
          domo80(g, x, y - 2, 45 * u, A, a * 0.85, tm, { arcos: 0 });
          soma(g, () => {
            for (let i = 0; i < 3; i++)
              em(g, x, y - 2, i * 1.047 + 0.3, 1, 1, () => {
                const q = Math.sin(tm / 700 + i * 1.3);
                fio(
                  g,
                  Array.from({ length: 23 }, (_, j) => {
                    const z = (j / 22) * TAU;
                    return [Math.cos(z) * 45 * u, Math.sin(z) * 45 * u * q];
                  }),
                  [
                    [4, pa[1], 0.5 * a],
                    [1.4, pa[3], 0.8 * a],
                  ],
                );
                const z = tm / 330 + i * 2;
                nucleo(g, A, Math.cos(z) * 45 * u, Math.sin(z) * 45 * u * q, 8, a);
              });
          });
        });
      },
      /* 6 · Mandala */
      ma6: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        f3(
          1250,
          (g, k, tm) => {
            const a = env(k, 0.06, 0.25),
              u = eo(clamp01(tm / 260));
            [
              [1.05, 1, 8],
              [0.72, -1.5, 6],
              [0.42, 2, 4],
            ].forEach(([r, v, n], i) =>
              selo80(g, x, y, R * r * eo(clamp01((tm - i * 60) / 240)), A, a, tm * v * 1.4, n),
            );
            if (u) glow3(x, y, R * 1.2, pa[1], 0.5 * a);
          },
          { ground: 1 },
        );
        f3(
          820,
          (g, k, tm) => {
            const a = env(k, 0.1, 0.3);
            for (let i = 0; i < 3; i++) {
              const h = 34 + i * 34;
              em(g, x, y - h * eo(Math.min(1, k * 3)), 0, 1, 1, () =>
                selo80(g, 0, 0, R * (0.62 - i * 0.16), A, a * 0.8, tm * (i % 2 ? -2 : 2), 6 - i),
              );
            }
          },
          { delay: 90 },
        );
        setTimeout(() => {
          for (let i = 0; i < 10; i++) {
            const z = (i / 10) * TAU;
            pilares80(x + Math.cos(z) * R * 0.8, y + Math.sin(z) * R * 0.4, 16, 190, A, { delay: i * 22, life: 460 });
          }
          estouro78(x, y - 10, 80, A, { n: 30 });
          aneis78(x, y, R * 1.2, A, 2, 8);
          if (s === P) shake(6);
          hit && hit();
        }, 210);
      },
      /* 7 · Relógio do Tempo */
      ma7: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 54, A, 2, 5);
        f3(2600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.07, 0.2),
            u = mola3(clamp01(tm / 380)),
            Y = y - 10,
            R = 58 * u;
          comA(g, a * 0.4, () => disc(g, x, Y, R, 'rgba(14,4,30,.8)'));
          soma(g, () =>
            comA(g, a, () => {
              for (const [r, w, cc] of [
                [1, 5, pa[1]],
                [1, 2, pa[3]],
                [0.8, 1.2, pa[2]],
              ]) {
                g.strokeStyle = cc;
                g.lineWidth = w;
                g.beginPath();
                g.arc(x, Y, R * r, 0, TAU);
                g.stroke();
              }
              for (let i = 0; i < 12; i++) {
                const z = (i * TAU) / 12,
                  l = i % 3 ? 0.9 : 0.84;
                fio(
                  g,
                  [
                    [x + Math.cos(z) * R * l, Y + Math.sin(z) * R * l],
                    [x + Math.cos(z) * R * 0.98, Y + Math.sin(z) * R * 0.98],
                  ],
                  [[i % 3 ? 2 : 4, pa[3]]],
                );
              }
              for (const [v, l, w] of [
                [190, 0.72, 5],
                [900, 0.48, 7],
              ]) {
                const z = tm / v - 1.57;
                for (let j = 0; j < 6; j++)
                  comA(g, 1 - j / 6, () =>
                    fio(
                      g,
                      [
                        [x, Y],
                        [x + Math.cos(z - j * 0.09) * R * l, Y + Math.sin(z - j * 0.09) * R * l],
                      ],
                      [
                        [w * (j ? 0.7 : 1), pa[1], 0.5],
                        [j ? 0.8 : 2, pa[3]],
                      ],
                    ),
                  );
              }
              nucleo(g, A, x, Y, 12, 1);
            }),
          );
          glow3(x, Y, 84, pa[1], 0.5 * a);
        });
      },
      /* 8 · Fenda do Vazio */
      ma8: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          D = Math.hypot(ex - sx, ey - sy),
          sd = Math.random() * 50,
          jag = Array.from({ length: 15 }, (_, i) => [(hsh(sd + i) - 0.5) * 15, 0.7 + hsh(sd + i * 3) * 0.6]);
        f3(950, (g, k, tm) => {
          const ab = k < 0.16 ? eo(k / 0.16) : k > 0.7 ? 1 - ei((k - 0.7) / 0.3) : 1 + 0.06 * Math.sin(tm / 45),
            m = eo(Math.min(1, k * 7));
          em(g, sx, sy, a, 1, 1, () => {
            const S1 = [],
              S2 = [];
            jag.forEach(([o, w], i) => {
              const q = i / 14,
                h = 34 * Math.sin(q * Math.PI) * w * ab;
              S1.push([D * q * m, o - h]);
              S2.push([D * q * m, o + h]);
            });
            g.fillStyle = '#07010f';
            g.beginPath();
            S1.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
            S2.slice()
              .reverse()
              .forEach(p => g.lineTo(...p));
            g.fill();
            g.save();
            g.clip();
            soma(g, () => {
              for (let i = 0; i < 26; i++)
                nucleo(
                  g,
                  A,
                  D * ((hsh(i) + tm / 5000) % 1),
                  (hsh(i * 3) - 0.5) * 70,
                  2 + 5 * hsh(i * 5),
                  0.5 + 0.5 * Math.sin(tm / 90 + i),
                );
              for (let i = 0; i < 3; i++) {
                g.globalAlpha = 0.4;
                const e = 90;
                g.drawImage(nevoa80(A, i, 0), D * (0.2 + i * 0.27) - e, -e * 0.7, e * 2, e * 1.4);
              }
            });
            g.restore();
            soma(g, () => {
              for (const S0 of [S1, S2])
                fio(g, S0, [
                  [14, pa[1], 0.5],
                  [6, pa[2], 0.8],
                  [2.4, pa[3]],
                ]);
            });
          });
          glow3((sx + ex) / 2, (sy + ey) / 2, D * 0.6, pa[1], 0.6 * Math.min(1, ab));
        });
        for (let i = 0; i < 4; i++)
          setTimeout(
            () => {
              const q = rnd(0.1, 0.9),
                X = sx + (ex - sx) * q,
                Y = sy + (ey - sy) * q,
                z = rnd(0, 6),
                sd2 = Math.random() * 99;
              f3(200, (g, k) => raio80(g, X, Y, X + Math.cos(z) * 74, Y + Math.sin(z) * 56, A, sd2, 5, 1 - k, 2));
            },
            60 + i * 110,
          );
        setTimeout(() => {
          if (s === P) shake(5);
          hit && hit();
        }, 110);
      },
      /* 9 · Buraco Negro */
      ma9: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          H = 30;
        if (!c.start) {
          f3(300, (g, k) =>
            soma(g, () =>
              comA(g, k, () => oval(g, x, y - H, R * 1.2 * (1 - k) + 26, (R * 1.2 * (1 - k) + 26) * 0.5, pa[2], 4 * k)),
            ),
          );
          hit && setTimeout(hit, 40);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.02, A, env(k, 0.06, 0.1) * 0.7, -tm * 2, 8);
            poca80(g, x, y, R, A, tm * 3, env(k, 0.06, 0.1) * 0.8);
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.08, 0.1),
            z = 33 * mola3(clamp01(tm / 400)) * (1 + 0.04 * Math.sin(tm / 90)),
            Y = y - H;
          espiral80(g, x, Y, R * 1.35, A, tm / 1500, tm, 22, -1, 0.55, a);
          const disco = f =>
            em(g, x, Y, -0.22, 1, 0.3, () => {
              for (let j = 0; j < 4; j++) {
                const r = z * (1.45 + j * 0.36),
                  z0 = -tm / (140 + j * 50) + j * 2;
                fita80(
                  g,
                  Array.from({ length: 16 }, (_, i) => {
                    const q = (f ? 0 : Math.PI) + (i / 15) * Math.PI;
                    return [Math.cos(q) * r, Math.sin(q) * r];
                  }),
                  15 - j * 2,
                  A,
                  a * (0.75 + 0.25 * Math.sin(z0)),
                );
              }
            });
          disco(0);
          soma(g, () => brilho(g, A, x, Y, z * 2.6, a * 0.7));
          comA(g, a, () => disc(g, x, Y, z, '#050009'));
          soma(g, () =>
            comA(g, a, () => {
              g.strokeStyle = pa[1];
              g.lineWidth = 7;
              g.beginPath();
              g.arc(x, Y, z, 0, TAU);
              g.stroke();
              g.strokeStyle = pa[3];
              g.lineWidth = 2;
              g.stroke();
            }),
          );
          disco(1);
          glow3(x, Y, R * 1.3, pa[1], 0.5 * a);
        });
      },
      /* 10 · COMETA PRIMORDIAL */
      ma10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 1040;
        if (me) penumbra78(x, y, V + 900, 0.82, '#08011a');
        f3(
          V + 120,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.08 * eo(Math.min(1, k * 2.6)), A, Math.min(1, k * 5), tm * 1.3, 8);
            selo80(g, x, y, R * 0.66 * eo(Math.min(1, k * 2.2)), A, Math.min(1, k * 5), -tm * 2, 5);
          },
          { ground: 1 },
        );
        f3(V, (g, k, tm) => {
          for (let i = 0; i < 3; i++) {
            const u = eo(clamp01((tm - i * 130) / 300)),
              X = x + 96 - i * 34,
              Y = y - 236 + i * 56;
            em(g, X, Y, 0, 1, 1, () =>
              selo80(
                g,
                0,
                0,
                (104 - i * 20) * u,
                A,
                u * (1 - clamp01((tm - 720 - i * 80) / 180)),
                tm * (i % 2 ? -2.4 : 2.4),
                6 + i,
              ),
            );
          }
          espiral80(g, x + 96, y - 236, 190, A, k * 1.5, tm, 18, -1, 0.6, k < 0.6 ? 1 : 0);
        });
        f3(
          V - 380,
          (g, k, tm) => {
            const P0 = u => {
                const e = u < 0.35 ? 0 : Math.pow((u - 0.35) / 0.65, 2);
                return [x + 96 * (1 - e), y - 16 - 220 * (1 - e)];
              },
              z = 48 * eo(Math.min(1, k * 2.6));
            fita80(
              g,
              Array.from({ length: 14 }, (_, i) => {
                const u = k - (13 - i) * 0.03;
                const p = P0(Math.max(0, u));
                return [p[0] + (13 - i) * 5, p[1] - (13 - i) * 12];
              }),
              z * 2.6,
              A,
              Math.min(1, k * 4),
            );
            const [a, b] = P0(k);
            cubo(g, a, b, z * 1.5, tm * 1.6, 0.8);
            plasma80(g, a, b, z, A, tm);
            estr(g, a, b, z * 2, 0.6, tm / 400);
            glow3(a, b, z * 2.8, pa[1], 0.7);
          },
          { delay: 380 },
        );
        for (let i = 0; i < 5; i++) setTimeout(() => me && shake(3), 420 + i * 110);
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(22);
            flash('#f0d8ff', 0.4);
          }
          estouro78(x, y - 16, 175, A, { n: 56, life: 620 });
          pilares80(x, y + 8, 96, 350, A, { life: 800 });
          aneis78(x, y, R * 1.5, A, 3, 13);
          rachas(x, y, 10, R * 1.25, A, { h: 100, life: 1800 });
          for (let i = 0; i < 8; i++) {
            const z = (i / 8) * TAU;
            f3(900, (g, k, tm) =>
              estr(
                g,
                x + Math.cos(z) * R * 1.7 * eo(k),
                y - 20 + Math.sin(z) * R * eo(k) - 40 * k,
                24 * (1 - k * 0.5),
                1 - k,
                tm / 200,
              ),
            );
          }
          tufos80(x, y - 8, 14, A, { r: R, s: 60, esc: 1, life: 1200 });
          brasas78(x, y - 14, 56, A, { r: R * 0.5, v: 420, life: 1400, s: 1.5 });
        }, V);
      },
    },
    [...[0, 1, 2].flatMap(v => [() => nevoa80(A, v, 0), () => nevoa80(A, v, 1)]), () => poca78(A, 1)],
  );
}
