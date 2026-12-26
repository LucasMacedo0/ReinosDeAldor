import './mago.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { rnd, flash, shake, ecen, efeet } from '../../efeitos/particulas.js';
import { f3, TAU, glow3, clamp01, hsh, ei, eo, disc, nq, oval, PAL3 } from '../../efeitos/pecas.js';
import { EST, SPG } from '../receitas.js';
import { soma, comA, em, fio, brilho, nucleo, eio, env, mola3, rumo } from '../desenho/base.js';
import {
  brasas78,
  aneis78,
  estouro78,
  penumbra78,
  MANCHA78,
  golpe78,
  trinca78,
  racha78,
} from '../../efeitos/luz-golpes.js';
import {
  prep78,
  lamina80,
  cresc80,
  lua80t,
  pilares80,
  feixe80,
  lua80,
  poca80,
  selo80,
  espada80,
  fita80,
  plasma80,
  poe80,
  domo80,
  tiro80,
  classe80,
  cog80,
  arv80,
  palma80,
  pet80,
  petalas80,
  espinho80,
  pilar80,
  tufos80,
  port80,
  sino80,
  pena80t,
  asa80,
} from '../../efeitos/luz-formas.js';
/* SACERDOTISA v80 — Luz, Natureza e Lua, em luz. Números iguais. */
PAL3.aurea = ['#38260a', '#eeb23a', '#fff0b4', '#ffffff'];
PAL3.mata = ['#03200c', '#1f9a3c', '#8cf07a', '#fffbd0'];
PAL3.luar = ['#070b30', '#4a62d8', '#b8c8ff', '#ffffff'];
for (const k of ['aurea', 'mata', 'luar']) {
  SPG[k] = 'lotus';
  EST[k] = 'luz';
}
{
  const L = 'aurea',
    N = 'mata',
    M = 'luar',
    pl = PAL3.aurea,
    pn = PAL3.mata,
    pm = PAL3.luar,
    eu = (s, t) => s === P || t === P;
  const rachas = (x, y, n, R, pal, o) => {
    for (let i = 0; i < n; i++)
      racha78(trinca78(x, y, (i / n) * TAU + rnd(0, 0.4), R, 7), 6, pal, o || { h: 40, life: 1100 });
  };
  const sobe = (g, x, y, R, h, pal, tm, a, n = 14) =>
    soma(g, () => {
      for (let i = 0; i < n; i++) {
        const w = (tm / 1300 + i / n) % 1,
          z = i * 2.4,
          d = R * Math.sqrt((i + 0.5) / n);
        comA(g, a * Math.sin(w * Math.PI), () =>
          nucleo(g, pal, x + Math.cos(z) * d + Math.sin(tm / 220 + i) * 4, y + Math.sin(z) * d * 0.5 - h * w, 6, 1),
        );
      }
    });
  const chamas = (s, t, pal, hit) => {
    const V = 200,
      r = rumo(s, t);
    f3(V, (g, k, tm) => {
      const [X, Y] = ecen(t),
        x = r.x + (X - r.x) * k,
        y = r.y + (Y - r.y) * k - 22 * Math.sin(k * Math.PI);
      fita80(
        g,
        Array.from({ length: 7 }, (_, i) => {
          const q = Math.max(0, k - (6 - i) * 0.05);
          return [r.x + (X - r.x) * q, r.y + (Y - r.y) * q - 22 * Math.sin(q * Math.PI)];
        }),
        20,
        pal,
      );
      plasma80(g, x, y, 10, pal, tm);
    });
    setTimeout(() => {
      estouro78(...ecen(t), 34, pal, { n: 14 });
      hit && hit();
    }, V);
    f3(
      2100,
      (g, k, tm) => {
        if (t.hp <= 0) return;
        const [X, Y] = efeet(t),
          a = env(k, 0.08, 0.25);
        for (let i = 0; i < 7; i++) {
          const z = tm / 640 + (i * TAU) / 7,
            q = Math.sin(z),
            X0 = X + Math.cos(z) * 29,
            Y0 = Y - 3 + q * 12,
            P0 = [];
          for (let j = 0; j <= 6; j++)
            P0.push([
              X0 + (Math.sin(tm / 80 + j * 0.9 + i * 2) * 3 * j) / 6,
              Y0 - 38 * (1 - j / 6) * (0.8 + 0.2 * Math.sin(tm / 60 + i)),
            ]);
          fita80(g, P0, 16, pal, a * (q < 0 ? 0.5 : 1));
          soma(g, () => nucleo(g, pal, X0, Y0 - 2, 9, a * (q < 0 ? 0.5 : 1)));
        }
        glow3(X, Y - 18, 52, PAL3[pal][1], 0.45 * a);
      },
      { delay: V },
    );
  };
  classe80(
    'luz',
    'sl',
    {
      /* 1 · Azagaia */
      sl1: (s, t, c, hit) => {
        const V = 210;
        f3(V, (g, k) => {
          const [X, Y] = ecen(t),
            e = ei(k),
            l = 190 * (1 - e),
            dx = -0.5,
            dy = -0.866;
          fita80(
            g,
            Array.from({ length: 7 }, (_, i) => [X + dx * (l + (6 - i) * 16), Y + dy * (l + (6 - i) * 16)]),
            24,
            L,
            0.8,
          );
          espada80(g, X + dx * l, Y + dy * l, 1.047, 118, L, { tipo: 'lanca', ponta: 1 });
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          estouro78(X, Y, 44, L, { n: 18 });
          pilares80(X, Y + 20, 20, 140, L, { life: 400 });
          aneis78(X, Y + 18, 38, L, 1, 4);
          hit && hit();
        }, V);
      },
      /* 2 · Fonte Sagrada */
      sl2: (s, t, c, hit) => {
        const [X, Y] = efeet(s);
        pilares80(X, Y + 4, 48, 270, L, { life: 1050 });
        f3(1250, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.1, 0.3);
          for (let j = 0; j < 4; j++) {
            const P0 = [],
              z0 = tm / 230 + j * 1.571;
            for (let i = 0; i <= 10; i++) {
              const w = i / 10;
              P0.push([x + Math.cos(z0 + w * 2.4) * (34 - 8 * w), y - 62 + 92 * w + Math.sin(z0 + w * 2.4) * 9]);
            }
            fita80(g, P0, 14, L, a * 0.8);
          }
          soma(g, () => nucleo(g, L, x, y, 32, a * 0.55));
          glow3(x, y, 74, pl[1], 0.6 * a);
        });
        setTimeout(() => {
          hit && hit();
          aneis78(...efeet(s), 54, L, 3, 5);
          brasas78(...ecen(s), 18, L, { v: 130, g: -130 });
        }, 280);
      },
      /* 3 · Asas Guardiãs */
      sl3: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, L, 2, 5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            ab = 0.34 + 0.6 * (1 - eo(clamp01(tm / 460))) + 0.05 * Math.sin(tm / 260);
          domo80(g, x, y - 2, 45, L, a * 0.7, tm, { arcos: 2 });
          for (const l of [-1, 1]) asa80(g, x + l * 13, y - 12, 66, l, L, ab, a);
        });
      },
      /* 4 · Corredor de Luz */
      sl4: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          n = 7;
        f3(700, (g, k, tm) => {
          const m = eo(Math.min(1, k * 3)),
            f = env(k, 0.05, 0.4);
          feixe80(g, sx, sy + 12, sx + (ex - sx) * m, sy + 12 + (ey - sy) * m, 46 * f, L, tm, f);
          for (const o of [-1, 1])
            fita80(
              g,
              Array.from({ length: 12 }, (_, i) => {
                const q = (m * i) / 11;
                return [sx + (ex - sx) * q - Math.sin(a) * o * 32, sy + 12 + (ey - sy) * q + Math.cos(a) * o * 24];
              }),
              15,
              L,
              f,
            );
        });
        for (let i = 0; i < n; i++) {
          const q = (i + 0.7) / n;
          for (const o of [-1, 1])
            pilares80(
              sx + (ex - sx) * q - Math.sin(a) * o * 32,
              sy + 14 + (ey - sy) * q + Math.cos(a) * o * 24,
              17,
              190,
              L,
              { delay: i * 34, life: 620 },
            );
        }
        setTimeout(() => {
          estouro78(ex, ey, 56, L);
          if (s === P) shake(4);
          hit && hit();
        }, 150);
      },
      /* 5 · Rosário de Luz */
      sl5: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 48, L, 2, 4);
        f3(3000, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.2),
            n = 14,
            P0 = Array.from({ length: n + 1 }, (_, i) => {
              const z = (i / n) * TAU + tm / 1100;
              return [x + Math.cos(z) * 44, y + 2 + Math.sin(z) * 15 + Math.cos(z) * 9, Math.sin(z)];
            });
          soma(g, () => {
            comA(g, a * 0.6, () =>
              fio(g, P0, [
                [3, pl[1], 0.5],
                [1, pl[3]],
              ]),
            );
            P0.slice(0, n).forEach((p, i) => {
              const f = p[2] < 0 ? 0.45 : 1,
                b = 0.6 + 0.4 * Math.sin(tm / 140 + i * 1.3);
              nucleo(g, L, p[0], p[1], i % 7 ? 8 : 13, a * f * b);
            });
          });
          sobe(g, x, y + 28, 30, 70, L, tm, a, 9);
          glow3(x, y, 60, pl[1], 0.4 * a);
        });
      },
      sl6: (s, t, c, hit) => chamas(s, t, L, hit),
      /* 7 · Sino do Céu */
      sl7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          V = 280;
        f3(V + 640, (g, k, tm) => {
          const u = eo(clamp01(tm / 170)),
            q =
              tm < V
                ? -0.5 * Math.sin(clamp01((tm - 60) / (V - 60)) * 1.57)
                : 0.62 * Math.cos((tm - V) / 105) * Math.exp(-(tm - V) / 380) - 0.0,
            f = tm > V + 380 ? 1 - (tm - V - 380) / 260 : 1;
          em(g, x, y - 142, q, 1, 1, () => poe80(g, sino80(L), 0, 46, 104 * u, 0, 1, u * f, 0.3));
          glow3(x, y - 96, 110, pl[1], 0.6 * u * f);
        });
        [0, 130, 260].forEach((d, i) =>
          setTimeout(() => {
            f3(520, (g, k) =>
              soma(g, () =>
                comA(g, 1 - k, () => {
                  const e = R * (1.25 - i * 0.1) * eo(k);
                  oval(g, x, y - 20, e, e * 0.72, pl[2], 9 * (1 - k));
                  oval(g, x, y - 20, e, e * 0.72, pl[3], 2.4 * (1 - k));
                }),
              ),
            );
            if (s === P) shake(5 - i);
          }, V + d),
        );
        setTimeout(() => {
          estouro78(x, y - 24, 86, L, { n: 34 });
          aneis78(x, y, R * 1.2, L, 2, 7);
          hit && hit();
        }, V);
      },
      /* 8 · Rosácea: vitral de luz no chão */
      sl8: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          C4 = [L, 'rosa', 'maresia', 'mata'];
        if (!c.start) {
          for (let i = 0; i < 3; i++) {
            const z = Math.random() * TAU,
              d = R * rnd(0.2, 0.9);
            pilares80(x + Math.cos(z) * d, y + Math.sin(z) * d * 0.5, 13, 140, C4[i], { life: 480, delay: i * 40 });
          }
          aneis78(x, y, R, L, 1, 5);
          hit && setTimeout(hit, 50);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            const a = env(k, 0.04, 0.08),
              u = eo(clamp01(tm / 450));
            comA(g, a * 0.6, () => g.drawImage(MANCHA78, x - R * 1.4, y - R * 0.72, R * 2.8, R * 1.44));
            em(g, x, y, tm / 9000, 1, 1, () => 0);
            em(g, x, y, 0, 1, 0.5, () => {
              g.imageSmoothingEnabled = true;
              for (const [n, r, l, v] of [
                [12, 0.52, 0.5, 5200],
                [8, 0.2, 0.42, -4200],
              ])
                for (let i = 0; i < n; i++) {
                  const im = pet80(C4[i % 4]);
                  em(g, 0, 0, (i / n) * TAU + tm / v, 1, 1, () =>
                    comA(g, a * 0.9, () =>
                      g.drawImage(im, -R * l * 0.28 * u, -R * (r + l) * u, R * l * 0.56 * u, R * l * 1.05 * u),
                    ),
                  );
                }
            });
            selo80(g, x, y, R * 1.05 * u, L, a, tm * 0.6, 8);
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.05, 0.1);
          for (let i = 0; i < 4; i++) {
            const z = i * 1.571 + tm / 2600;
            pilar80(
              g,
              x + Math.cos(z) * R * 0.55,
              y + Math.sin(z) * R * 0.28,
              16,
              150,
              C4[i],
              a * (0.35 + 0.2 * Math.sin(tm / 300 + i)),
            );
          }
          sobe(g, x, y, R * 0.9, 70, L, tm, a);
          glow3(x, y, R * 1.1, pl[1], 0.35 * a);
        });
      },
      /* 9 · Três Auréolas */
      sl9: (s, t, c, hit) => {
        hit && hit();
        const [X, Y] = efeet(s);
        pilares80(X, Y, 40, 220, L, { life: 700 });
        f3(2600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.06, 0.2);
          soma(g, () => {
            for (let i = 0; i < 3; i++) {
              const u = eo(clamp01((tm - i * 110) / 340)),
                Y0 = y + 26 - (46 + i * 24) * u + 2.4 * Math.sin(tm / 260 + i),
                r = 40 - i * 9;
              comA(g, a * u, () => {
                oval(g, x, Y0, r, r * 0.34, pl[1], 9);
                oval(g, x, Y0, r, r * 0.34, pl[2], 4.4);
                oval(g, x, Y0, r, r * 0.34, pl[3], 1.8);
                for (let j = 0; j < 3; j++) {
                  const z = (tm / (300 + i * 90)) * (i % 2 ? -1 : 1) + j * 2.094;
                  nucleo(g, L, x + Math.cos(z) * r, Y0 + Math.sin(z) * r * 0.34, 8, 1);
                }
              });
            }
          });
          sobe(g, x, y + 28, 32, 80, L, tm, a, 10);
          glow3(x, y - 10, 76, pl[1], 0.5 * a);
        });
      },
      /* 10 · PORTÕES DO CÉU */
      sl10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 1060,
          H = 74;
        if (me) penumbra78(x, y, V + 900, 0.72, '#0e0a02');
        f3(
          V + 120,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), L, Math.min(1, k * 5), tm * 1.1, 8);
            selo80(g, x, y, R * 0.62 * eo(Math.min(1, k * 2)), L, Math.min(1, k * 4), -tm * 1.8, 6);
          },
          { ground: 1 },
        );
        f3(V + 160, (g, k, tm) => {
          const u = eo(clamp01(tm / 380)),
            op = eio(clamp01((tm - 460) / 420)),
            f = tm > V ? 1 - (tm - V) / 160 : 1,
            h = 236,
            w = (h * 130) / 280,
            Y = y - H - 62 + 40 * (1 - u);
          for (const l of [-1, 1]) asa80(g, x + l * 26, Y - 18, 214, l, L, 0.55 + 0.45 * op, f * u * 0.75);
          if (op > 0) {
            pilar80(g, x, y + 10, 92 * op, 400, L, f * op);
            soma(g, () => {
              brilho(g, L, x, Y, 150 * op, f);
              nucleo(g, L, x, Y, 80 * op, f);
            });
          }
          const im = port80(L);
          for (const l of [-1, 1])
            em(g, x + l * w * 0.92, Y, 0, -l * (1 - 0.74 * op), 1, () =>
              comA(g, u * f, () => {
                g.imageSmoothingEnabled = true;
                g.drawImage(im, 0 - w * 0.06, -h / 2, w, h);
                soma(g, () => comA(g, 0.25, () => g.drawImage(im, -w * 0.06, -h / 2, w, h)));
              }),
            );
          for (let i = 0; i < 9; i++) {
            const z = -2.7 + i * 0.285;
            soma(g, () =>
              comA(g, f * op * 0.5, () =>
                fio(
                  g,
                  [
                    [x, Y],
                    [x + Math.cos(z) * 260, Y + Math.sin(z) * 260],
                  ],
                  [
                    [10 + 5 * Math.sin(tm / 90 + i), pl[1], 0.35],
                    [2.4, pl[3], 0.7],
                  ],
                ),
              ),
            );
          }
          glow3(x, Y, 220, pl[1], 0.8 * u * f);
        });
        for (let i = 0; i < 6; i++)
          setTimeout(
            () => {
              const z = Math.random() * TAU;
              pilares80(x + Math.cos(z) * R * 0.7, y + Math.sin(z) * R * 0.35, 18, 200, L, { life: 460 });
              if (me) shake(2.5);
            },
            420 + i * 95,
          );
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#fff8dc', 0.42);
          }
          estouro78(x, y - 14, 170, L, { n: 54, life: 620 });
          pilares80(x, y + 8, 110, 380, L, { life: 900 });
          aneis78(x, y, R * 1.5, L, 3, 13);
          for (let i = 0; i < 12; i++) {
            const z = (i / 12) * TAU;
            pilares80(x + Math.cos(z) * R * 0.9, y + Math.sin(z) * R * 0.45, 17, 220, L, {
              delay: 40 + i * 15,
              life: 600,
            });
          }
          brasas78(x, y - 14, 60, L, { r: R * 0.5, v: 380, life: 1500, s: 1.4, g: -40 });
          if (eu(s, t)) {
            const [a, b] = efeet(s);
            pilares80(a, b, 46, 260, L, { life: 900 });
            aneis78(a, b, 60, L, 3, 5);
          }
        }, V);
      },
    },
    [
      () => pena80t(L),
      () => sino80(L),
      () => port80(L),
      () => lamina80(L, 'lanca'),
      () => pet80(L),
      () => pet80('rosa'),
      () => pet80('maresia'),
      () => pet80(N),
    ],
  );

  const folha = (g, x, y, h, a, al, sx = 1) =>
    em(g, x, y, a, sx, 1, () =>
      comA(g, al, () => {
        g.imageSmoothingEnabled = true;
        g.drawImage(pet80(N), -h * 0.25, -h * 0.95, h * 0.5, h);
      }),
    );
  const vinha = (g, P0, w, a, tm, n = 5) => {
    fita80(g, P0, w, N, a);
    const m = P0.length;
    for (let i = 1; i <= n; i++) {
      const j = Math.min(m - 2, ((i / (n + 1)) * m) | 0),
        p = P0[j],
        q = P0[j + 1],
        z = Math.atan2(q[1] - p[1], q[0] - p[0]);
      folha(g, p[0], p[1], w * 1.5 * (0.6 + (0.5 * j) / m), z + (i % 2 ? 0.7 : 2.4) + Math.sin(tm / 120 + i) * 0.12, a);
    }
  };
  classe80(
    'natureza',
    'sn',
    {
      /* 1 · Chicote de Vinhas */
      sn1: (s, t, c, hit) => {
        f3(420, (g, k, tm) => {
          const [x0, y0] = ecen(s),
            [X, Y] = ecen(t),
            u = eo(Math.min(1, k * 3.2)),
            a = k > 0.6 ? (1 - k) / 0.4 : 1,
            z = Math.atan2(Y - y0, X - x0),
            D = Math.hypot(X - x0, Y - y0) * u,
            P0 = [];
          for (let i = 0; i <= 16; i++) {
            const q = i / 16,
              o = Math.sin(q * 5 + tm / 50) * 22 * (1 - u * 0.7) * q - 26 * Math.sin(q * Math.PI) * (1 - u);
            P0.push([x0 + Math.cos(z) * D * q - Math.sin(z) * o, y0 + Math.sin(z) * D * q + Math.cos(z) * o]);
          }
          vinha(g, P0, 20, a, tm, 6);
        });
        setTimeout(() => {
          const r = rumo(s, t);
          golpe78(r.X, r.Y, 40, r.a - 1.4, N, { esc: 0, life: 260 });
          estouro78(r.X, r.Y, 38, N, { n: 16 });
          petalas80(r.X, r.Y, 6, N, { v: 80, life: 620 });
          hit && hit();
        }, 115);
      },
      /* 2 · Roseira Brava */
      sn2: (s, t, c, hit) => {
        setTimeout(() => {
          estouro78(...ecen(t), 32, N, { n: 12 });
          hit && hit();
        }, 160);
        f3(2300, (g, k, tm) => {
          if (t.hp <= 0) return;
          const [X, Y] = efeet(t),
            a = env(k, 0.05, 0.25),
            u = eo(clamp01(tm / 420));
          for (let j = 0; j < 3; j++) {
            const P0 = [];
            for (let i = 0; i <= 15; i++) {
              const w = (i / 15) * u,
                z = w * 7 + j * 2.094 + tm / 2600;
              P0.push([X + Math.cos(z) * (31 - 9 * w), Y + 3 - 70 * w + Math.sin(z) * 11]);
            }
            vinha(g, P0, 11, a, tm, 4);
            const e = P0[15];
            if (u > 0.9)
              for (let i = 0; i < 5; i++)
                em(g, e[0], e[1], (i * TAU) / 5 + tm / 900, 1, 1, () =>
                  comA(g, a, () => g.drawImage(pet80('rosa'), -5, -17, 10, 18)),
                );
          }
          glow3(X, Y - 24, 50, pn[1], 0.45 * a);
        });
      },
      sn3: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 48, N, 2, 4);
        f3(3000, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.2);
          for (let i = 0; i < 13; i++) {
            const w = (tm / 1500 + i / 13) % 1,
              z = i * 2.4 + tm / 420 + w * 2,
              d = 44 - 8 * w,
              q = Math.sin(z);
            folha(
              g,
              x + Math.cos(z) * d,
              y + 32 - 82 * w + q * 12,
              21,
              z + 1.2,
              a * Math.sin(w * Math.PI) * (q < 0 ? 0.6 : 1),
              0.4 + 0.6 * Math.abs(Math.sin(tm / 200 + i)),
            );
          }
          sobe(g, x, y + 28, 30, 70, N, tm, a, 9);
          soma(g, () => nucleo(g, N, x, y, 24, a * 0.4));
          glow3(x, y, 60, pn[1], 0.4 * a);
        });
      },
      /* 4 · Casulo de Folhas */
      sn4: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, N, 2, 5);
        f3(4600, (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.03, 0.1),
            u = eo(clamp01(tm / 400)),
            F = Array.from({ length: 8 }, (_, i) => {
              const z = (i / 8) * TAU + tm / 3200;
              return [Math.cos(z), Math.sin(z)];
            }).sort((p, q) => p[1] - q[1]);
          let f = 0;
          for (const [cx, sy] of F) {
            if (!f && sy > 0) {
              f = 1;
              domo80(g, x, y - 30, 44 * u, N, a * 0.7, tm, { arcos: 2 });
            }
            folha(
              g,
              x + cx * 38,
              y + 5 + sy * 14,
              76 * u,
              cx * (0.62 - 0.5 * u) + Math.sin(tm / 400 + cx * 3) * 0.03,
              a * (sy < 0 ? 0.5 : 0.88),
              0.5 + 0.5 * Math.abs(sy),
            );
          }
        });
      },
      /* 5 · Primavera */
      sn5: (s, t, c, hit) => {
        f3(
          1500,
          (g, k, tm) => {
            const [x, y] = efeet(s),
              a = env(k, 0.06, 0.3),
              u = eo(clamp01(tm / 420));
            em(g, x, y, 0, 1, 0.5, () => {
              g.imageSmoothingEnabled = true;
              for (const [n, l, v, p] of [
                [10, 74, 2400, 'rosa'],
                [8, 50, -2000, N],
              ])
                for (let i = 0; i < n; i++)
                  em(g, 0, 0, (i / n) * TAU + tm / v, u, u, () =>
                    comA(g, a, () => g.drawImage(pet80(p), -l * 0.25, -l, l * 0.5, l)),
                  );
            });
          },
          { ground: 1 },
        );
        f3(1500, (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.06, 0.3);
          sobe(g, x, y, 46, 96, N, tm, a, 18);
          soma(g, () => nucleo(g, N, x, y - 28, 30, a * 0.5));
          glow3(x, y - 24, 74, pn[1], 0.55 * a);
        });
        const [X, Y] = efeet(s);
        pilares80(X, Y + 3, 34, 200, N, { life: 800 });
        setTimeout(() => {
          hit && hit();
          petalas80(X, Y - 26, 12, 'rosa', { v: 84, up: 50, life: 1100 });
          petalas80(X, Y - 26, 10, N, { v: 84, up: 50, life: 1100 });
        }, 300);
      },
      /* 6 · Vagalumes */
      sn6: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        if (!c.start) {
          const z = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.7;
          estouro78(x + Math.cos(z) * d, y - 14 + Math.sin(z) * d * 0.5, 28, N, { n: 10, life: 260 });
          hit && setTimeout(hit, 40);
          return;
        }
        const Q = Array.from({ length: nq(34) }, () => [
          rnd(0, 6),
          rnd(0.8, 1.7) * (Math.random() < 0.5 ? -1 : 1),
          rnd(0.3, 1),
          rnd(0, 6),
          rnd(10, 74),
        ]);
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.08, 0.14);
          soma(g, () => {
            for (const [z0, v, r, o, h] of Q) {
              const pos = m => {
                const z = z0 + (m / 420) * v;
                return [x + Math.cos(z) * R * r, y - h + Math.sin(z * 1.7 + o) * 14 + Math.sin(z) * R * r * 0.5];
              };
              comA(g, a * (0.55 + 0.45 * Math.sin(tm / 90 + o * 3)), () => {
                fio(
                  g,
                  [pos(tm - 130), pos(tm - 85), pos(tm - 40), pos(tm)],
                  [
                    [4.4, pn[1], 0.5],
                    [1.4, pn[2]],
                  ],
                );
                nucleo(g, N, ...pos(tm), 8, 1);
              });
            }
          });
          glow3(x, y - 24, R * 1.3, pn[1], 0.4 * a);
        });
        f3(sk.dur, (g, k, tm) => selo80(g, x, y, R, N, env(k, 0.08, 0.14) * 0.7, tm * 0.8, 5), { ground: 1 });
      },
      /* 7 · Mão da Floresta */
      sn7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          V = 420;
        rachas(x, y, 6, R, N, { h: 30, life: 1500 });
        f3(V + 480, (g, k, tm) => {
          const u = eo(clamp01(tm / 230)),
            q = ei(clamp01((tm - 260) / (V - 260))),
            f = tm > V + 200 ? 1 - (tm - V - 200) / 280 : 1;
          g.save();
          g.beginPath();
          g.rect(x - 160, y - 320, 320, 326 + 60 * q);
          g.clip();
          poe80(g, palma80(N), x, y - 62 * u + 66 * (1 - u) + 34 * q, 150, 0, 1, f, 0.25);
          g.restore();
          for (let i = 0; i < 5; i++) {
            const l = i - 2,
              P0 = [];
            for (let j = 0; j <= 9; j++) {
              const w = (j / 9) * u;
              P0.push([x + l * 25 + Math.sin(w * 5 + i) * 9, y + 8 - 96 * w * (1 - 0.5 * q)]);
            }
            vinha(g, P0, 13, f, tm, 3);
          }
          glow3(x, y - 50, R * 1.3, pn[1], 0.5 * f);
        });
        setTimeout(() => {
          estouro78(x, y - 8, 84, N, { n: 34 });
          aneis78(x, y, R * 1.25, N, 3, 8);
          petalas80(x, y - 10, 18, N, { v: R * 1.4 });
          if (s === P) shake(7);
          hit && hit();
        }, V);
      },
      /* 8 · Teia de Raízes */
      sn8: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          Q = Array.from({ length: 11 }, (_, i) => [
            (i / 11) * TAU + rnd(-0.14, 0.14),
            rnd(0.8, 1.12),
            rnd(0, 6),
            rnd(30, 56),
          ]);
        f3(1300, (g, k, tm) => {
          const u = eo(clamp01(tm / 320)),
            a = k > 0.72 ? (1 - k) / 0.28 : 1;
          for (const [z, l, o, h] of Q) {
            const P0 = [];
            for (let i = 0; i <= 11; i++) {
              const q = (i / 11) * u,
                e = z + Math.sin(q * 6 + o) * 0.24;
              P0.push([x + Math.cos(e) * R * l * q, y + 6 + Math.sin(e) * R * l * q * 0.52]);
            }
            fita80(g, P0.slice().reverse(), 19, N, a);
            const e = P0[11],
              v = mola3(clamp01((tm - 230) / 220));
            espinho80(g, e[0], e[1], h, -Math.cos(z) * 0.4, 14, N, v, a);
            if (v > 0.8) folha(g, P0[6][0], P0[6][1], 24, z + 1.2, a);
          }
          glow3(x, y, R * 1.2, pn[1], 0.45 * a);
        });
        setTimeout(() => {
          estouro78(x, y - 6, 66, N, { n: 26 });
          aneis78(x, y, R * 1.2, N, 2, 7);
          if (s === P) shake(5);
          hit && hit();
        }, 230);
      },
      /* 9 · Círculo das Fadas */
      sn9: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          C4 = [N, 'rosa', 'maresia', 'alem'];
        if (!c.start) {
          for (let i = 0; i < 4; i++) {
            const z = i * 1.571 + rnd(0, 1.5),
              X = x + Math.cos(z) * R * 0.9,
              Y = y + Math.sin(z) * R * 0.45;
            tufos80(X, Y - 20, 3, C4[i], { r: 10, s: 24, esc: 0, life: 800, up: 30, a: 0.8 });
            pilares80(X, Y, 9, 80, C4[i], { life: 420 });
          }
          aneis78(x, y, R, N, 1, 4);
          hit && setTimeout(hit, 50);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            const a = env(k, 0.05, 0.08);
            comA(g, a * 0.4, () => g.drawImage(MANCHA78, x - R * 1.4, y - R * 0.72, R * 2.8, R * 1.44));
            selo80(g, x, y, R, N, a * 0.8, tm * 0.7, 6);
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.04, 0.08),
            Q = Array.from({ length: 9 }, (_, i) => [(i / 9) * TAU + 0.3, i]).sort(
              (p, q) => Math.sin(p[0]) - Math.sin(q[0]),
            );
          for (const [z, i] of Q) {
            const u = mola3(clamp01((tm - i * 45) / 260)),
              h = (34 + 9 * hsh(i)) * u;
            if (u > 0.05)
              poe80(
                g,
                cog80(C4[i % 4]),
                x + Math.cos(z) * R * 0.92,
                y + Math.sin(z) * R * 0.46 - h * 0.42,
                h,
                0.06 * Math.sin(tm / 300 + i),
                1,
                a,
                0.25 + 0.2 * Math.sin(tm / 260 + i),
              );
          }
          sobe(g, x, y, R * 0.95, 74, N, tm, a, 18);
          glow3(x, y - 10, R * 1.2, pn[1], 0.4 * a);
        });
      },
      /* 10 · ÁRVORE DO MUNDO */
      sn10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 1060;
        if (me) penumbra78(x, y, V + 900, 0.78, '#010c04');
        f3(
          V + 120,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), N, Math.min(1, k * 5), tm * 1.1, 6);
            for (let i = 0; i < 12; i++) {
              const z = (i / 12) * TAU,
                u = eo(Math.min(1, k * 2.4)),
                P0 = [];
              for (let j = 0; j <= 9; j++) {
                const q = (j / 9) * u,
                  e = z + Math.sin(q * 6 + i) * 0.26;
                P0.push([x + Math.cos(e) * R * 1.08 * q, y + Math.sin(e) * R * 0.56 * q]);
              }
              fita80(g, P0.reverse(), 22, N);
            }
          },
          { ground: 1 },
        );
        f3(V + 300, (g, k, tm) => {
          const u = eo(clamp01((tm - 60) / 620)),
            f = tm > V ? 1 - (tm - V) / 300 : 1,
            h = 330 * u,
            im = arv80(N),
            b = 0.24 + 0.3 * clamp01((tm - 640) / 380);
          em(g, x, y + 22, 0.012 * Math.sin(tm / 260), 0.55 + 0.45 * u, 1, () =>
            comA(g, f * Math.min(1, u * 3), () => {
              g.imageSmoothingEnabled = true;
              const w = 312;
              g.drawImage(im, -w / 2, -h, w, h);
              soma(g, () => comA(g, b, () => g.drawImage(im, -w / 2, -h, w, h)));
            }),
          );
          if (tm > 420) sobe(g, x, y - 90, 130, 150, N, tm * 1.6, f, 30);
          if (tm > 620) {
            const q = clamp01((tm - 620) / 380);
            pilar80(g, x, y + 6, 54 * q, 330, N, f * q * 0.8);
          }
          glow3(x, y - 150 * u, 230, pn[1], 0.7 * u * f);
        });
        for (let i = 0; i < 6; i++)
          setTimeout(
            () => {
              petalas80(x + rnd(-90, 90), y - 170, 5, i % 2 ? 'rosa' : N, { v: 90, up: -90, life: 1300, s: 12 });
              if (me) shake(2.6);
            },
            380 + i * 100,
          );
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#e4ffd8', 0.34);
          }
          estouro78(x, y - 14, 165, N, { n: 52, life: 600 });
          pilares80(x, y + 8, 90, 340, N, { life: 800 });
          aneis78(x, y, R * 1.5, N, 3, 12);
          for (let i = 0; i < 14; i++) {
            const z = (i / 14) * TAU,
              X = x + Math.cos(z) * R * 0.8,
              Y = y + 6 + Math.sin(z) * R * 0.4,
              h = rnd(60, 92);
            f3(900, (g, k, tm) =>
              espinho80(g, X, Y, h, Math.cos(z) * 0.5, 20, N, mola3(clamp01(tm / 170)), k > 0.6 ? (1 - k) / 0.4 : 1),
            );
          }
          petalas80(x, y - 14, 36, N, { v: R * 2, up: 50, life: 1500, s: 15 });
          brasas78(x, y - 14, 44, N, { r: R * 0.5, v: 360, life: 1300, s: 1.3 });
        }, V);
      },
    },
    [
      () => pet80(N),
      () => pet80('rosa'),
      () => palma80(N),
      () => arv80(N),
      () => cog80(N),
      () => cog80('rosa'),
      () => cog80('maresia'),
      () => cog80('alem'),
      ...prep78(N, 0),
    ],
  );

  const estrela = (g, x, y, R, a, rot = 0) =>
    soma(g, () => {
      brilho(g, M, x, y, R * 1.2, a * 0.5);
      for (let i = 0; i < 8; i++) {
        const z = rot + (i * TAU) / 8,
          l = R * (i % 2 ? 0.42 : 1);
        comA(g, a, () =>
          fio(
            g,
            [
              [x, y],
              [x + Math.cos(z) * l, y + Math.sin(z) * l],
            ],
            [
              [4.4, pm[1], 0.6],
              [1.7, pm[3]],
            ],
          ),
        );
      }
      nucleo(g, M, x, y, R * 0.4, a);
    });
  classe80(
    'lua',
    'su',
    {
      /* 1 · Raio Lunar */
      su1: (s, t, c, hit) => {
        f3(560, (g, k, tm) => {
          const [X, Y] = ecen(t),
            a = env(k, 0.1, 0.35),
            u = eo(Math.min(1, k * 5)),
            Y0 = Y - 104;
          if (tm > 90) feixe80(g, X, Y0 + 6, X, Y + 6, 30 * a, M, tm, a);
          poe80(g, cresc80(M), X, Y0, 48 * u, 0.5 - tm / 900, 1, a, 0.3);
          soma(g, () => nucleo(g, M, X, Y, 26, a * 0.7));
          glow3(X, Y - 40, 80, pm[1], 0.6 * a);
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          estouro78(X, Y, 40, M, { n: 16 });
          aneis78(X, Y + 18, 36, M, 1, 4);
          hit && hit();
        }, 130);
      },
      su2: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          M,
          {
            spd: 0.64,
            w: 28,
            lado: (Math.random() < 0.5 ? -1 : 1) * rnd(26, 62),
            des: (g, x, y, a, tm) => poe80(g, cresc80(M), x, y, 42, tm / 44, 1, 1, 0.3),
          },
          (X, Y, a) => {
            golpe78(X, Y, 44, a - 1.6, M, { esc: 0, life: 250 });
            estouro78(X, Y, 36, M, { n: 14, life: 300 });
            f3(300, (g, k, tm) => {
              const A1 = ecen(s),
                x = X + (A1[0] - X) * eio(k),
                y = Y + (A1[1] - Y) * eio(k) - 30 * Math.sin(k * Math.PI);
              poe80(g, cresc80(M), x, y, 34, -tm / 44, 1, 0.8 * (1 - k * 0.5), 0.3);
            });
            hit && hit();
          },
        ),
      /* 3 · Chuva de Estrelas */
      su3: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        const cai = (X, Y, z, d) => {
          const V = 300,
            l = X < x ? -1 : 1,
            P0 = k => {
              const u = k * k * 0.6 + k * 0.4;
              return [X + l * 80 * (1 - u), Y - 8 - 250 * (1 - u)];
            };
          f3(
            V,
            (g, k, tm) => {
              fita80(
                g,
                Array.from({ length: 10 }, (_, i) => P0(Math.max(0, k - (9 - i) * 0.045))),
                z * 1.5,
                M,
              );
              const [a, b] = P0(k);
              estrela(g, a, b, z * 1.7, 1, tm / 130);
              glow3(a, b, z * 3, pm[1], 0.6);
            },
            { delay: d },
          );
          setTimeout(() => {
            estouro78(X, Y - 5, z * 2.5, M, { n: 14, life: 320 });
            aneis78(X, Y, z * 2.4, M, 1, 4);
          }, V + d);
        };
        if (!c.start) {
          for (let i = 0; i < 3; i++) {
            const a = Math.random() * TAU,
              d = Math.sqrt(Math.random()) * R * 0.9;
            cai(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, rnd(11, 17), i * 80);
          }
          hit && setTimeout(hit, 300);
          return;
        }
        f3(
          sk.dur + 200,
          (g, k, tm) => {
            const a = env(k, 0.06, 0.12);
            comA(g, a * 0.7, () => g.drawImage(MANCHA78, x - R * 1.4, y - R * 0.72, R * 2.8, R * 1.44));
            selo80(g, x, y, R, M, a * 0.8, tm, 7);
            soma(g, () => {
              for (let i = 0; i < 16; i++) {
                const z = i * 2.4 + tm / 3000,
                  d = R * 0.92 * Math.sqrt((i + 0.5) / 16);
                nucleo(
                  g,
                  M,
                  x + Math.cos(z) * d,
                  y + Math.sin(z) * d * 0.5,
                  5,
                  a * (0.4 + 0.6 * Math.abs(Math.sin(tm / 260 + i * 1.7))),
                );
              }
            });
          },
          { ground: 1 },
        );
        cai(x, y, 22, 20);
      },
      /* 4 · Véu de Prata */
      su4: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, M, 2, 4);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320)),
            F = [0, 1, 2]
              .map(i => {
                const z = tm / 1000 + i * 2.094;
                return [z, Math.sin(z), i];
              })
              .sort((p, q) => p[1] - q[1]);
          let f = 0;
          const dm = () => {
            domo80(g, x, y - 2, 44 * u, M, a * 0.8, tm, { arcos: 0 });
            for (let j = 0; j < 3; j++) {
              const P0 = [],
                z0 = tm / 420 + j * 2.1;
              for (let i = 0; i <= 12; i++) {
                const z = z0 + i * 0.22;
                P0.push([x + Math.cos(z) * 46 * u, y - 2 + Math.sin(z) * 15 + Math.cos(z) * (j - 1) * 20]);
              }
              fita80(g, P0, 12, M, a * 0.7);
            }
          };
          for (const [z, q, i] of F) {
            if (!f && q > 0) {
              f = 1;
              dm();
            }
            const X = x + Math.cos(z) * 50,
              Y = y - 4 + q * 17,
              al = a * (q < 0 ? 0.5 : 1);
            i === 1 ? lua80(g, X, Y, 11 * u, M, al) : poe80(g, cresc80(M), X, Y, 27 * u, i ? 0.4 : 3.4, 1, al, 0.3);
          }
          if (!f) dm();
        });
      },
      /* 5 · Estrela Cadente */
      su5: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          V = 400,
          P0 = k => {
            const u = k * k;
            return [x - 130 * (1 - u), y - 12 - 280 * (1 - u)];
          };
        f3(V, (g, k, tm) => selo80(g, x, y, R * (1.15 - 0.2 * k), M, k, tm * 2, 8), { ground: 1 });
        f3(V, (g, k, tm) => {
          fita80(
            g,
            Array.from({ length: 14 }, (_, i) => P0(Math.max(0, k - (13 - i) * 0.04))),
            62,
            M,
          );
          const [a, b] = P0(k);
          plasma80(g, a, b, 22, M, tm);
          estrela(g, a, b, 52, 1, tm / 160);
          glow3(a, b, 100, pm[1], 0.8);
        });
        setTimeout(() => {
          estouro78(x, y - 10, 94, M, { n: 38, life: 480 });
          aneis78(x, y, R * 1.35, M, 3, 8);
          for (let i = 0; i < 9; i++) {
            const z = (i / 9) * TAU;
            f3(700, (g, k, tm) => {
              const e = q => [
                x + Math.cos(z) * R * 1.5 * eo(q),
                y - 14 + Math.sin(z) * R * 0.85 * eo(q) - 60 * Math.sin(q * Math.PI),
              ];
              fita80(
                g,
                Array.from({ length: 7 }, (_, j) => e(Math.max(0, k - (6 - j) * 0.035))),
                12,
                M,
                1 - k,
              );
              estrela(g, ...e(k), 18, 1 - k * k, tm / 120);
            });
          }
          rachas(x, y, 6, R * 1.1, M);
          if (s === P) shake(7);
          hit && hit();
        }, V);
      },
      su6: (s, t, c, hit) => chamas(s, t, M, hit),
      /* 7 · Maré Lunar */
      su7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        f3(900, (g, k, tm) => {
          const a = env(k, 0.12, 0.3);
          lua80(g, x, y - 132 - 10 * eo(k), 34 * eo(Math.min(1, k * 4)), M, a);
          glow3(x, y - 132, 90, pm[1], 0.7 * a);
        });
        for (let q = 0; q < 3; q++)
          f3(
            660,
            (g, k, tm) => {
              const e = q === 0 ? 1.4 - 0.9 * eio(k) : 0.3 + 1.05 * eo(k),
                h = 34 * Math.sin(k * Math.PI);
              for (let j = 0; j < 3; j++) {
                const P0 = [];
                for (let i = 0; i <= 30; i++) {
                  const z = (i / 30) * TAU + j * 2.1 + tm / 900,
                    r = R * e * (1 + 0.045 * Math.sin(z * 7 + tm / 70));
                  P0.push([
                    x + Math.cos(z) * r,
                    y + 6 + Math.sin(z) * r * 0.5 - h * (0.5 + 0.5 * Math.abs(Math.sin(z * 3.5 + tm / 90))) - j * 6,
                  ]);
                }
                fita80(g, P0, 26 - j * 6, M, Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.8 + 0.3) * (1 - k * 0.4));
              }
            },
            { delay: q * 200 },
          );
        setTimeout(() => {
          estouro78(x, y - 8, 74, M, { n: 28 });
          brasas78(x, y, 24, M, { ang: -1.57, ab: 1.3, v: 260, g: 460, r: R * 0.4 });
          if (s === P) shake(6);
          hit && hit();
        }, 250);
      },
      /* 8 · Eclipse */
      su8: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, M, 2, 5);
        if (s === P) penumbra78(...ecen(s), 1500, 0.45, '#04061c');
        f3(2700, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.06, 0.2),
            Y = y - 62,
            z = 27,
            q = clamp01(tm / 620);
          soma(g, () => {
            brilho(g, M, x, Y, z * 3, a * 0.8 * q);
            for (let i = 0; i < 18; i++) {
              const w = (i / 18) * TAU + tm / 3000,
                l = z * (1.5 + 0.5 * Math.sin(tm / 170 + i * 2.3)) * q;
              comA(g, a * 0.8, () =>
                fio(
                  g,
                  [
                    [x + Math.cos(w) * z, Y + Math.sin(w) * z],
                    [x + Math.cos(w) * (z + l), Y + Math.sin(w) * (z + l)],
                  ],
                  [
                    [7, pm[1], 0.4],
                    [1.8, pm[2]],
                  ],
                ),
              );
            }
          });
          lua80(g, x, Y, z, M, a);
          g.save();
          g.beginPath();
          g.arc(x, Y, z * 1.02, 0, TAU);
          g.clip();
          comA(g, a, () => disc(g, x + z * 2.1 * (1 - eio(q)), Y - z * 0.5 * (1 - eio(q)), z * 1.02, '#040418'));
          g.restore();
          soma(g, () =>
            comA(g, a, () => {
              g.strokeStyle = pm[1];
              g.lineWidth = 7;
              g.beginPath();
              g.arc(x, Y, z, 0, TAU);
              g.stroke();
              g.strokeStyle = pm[3];
              g.lineWidth = 2;
              g.stroke();
              if (q >= 1) nucleo(g, M, x + z * 0.7, Y - z * 0.7, 15 + 3 * Math.sin(tm / 90), 1);
              nucleo(g, M, x, y, 28, 0.4);
            }),
          );
          glow3(x, Y, 96, pm[1], 0.6 * a);
        });
      },
      /* 9 · Agulhas do Destino */
      su9: (s, t, c, hit) => {
        const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s);
        f3(1000, (g, k, tm) => {
          const [X, Y] = ecen(t),
            z = Math.atan2(Y - de[1], X - de[0]),
            D = Math.hypot(X - de[0], Y - de[1]),
            u = eo(Math.min(1, k * 7)),
            f = k > 0.55 ? (1 - k) / 0.45 : 1,
            P0 = Array.from({ length: 13 }, (_, i) => {
              const q = (i / 12) * u,
                o = Math.sin(q * Math.PI * 2 + tm / 160) * 7 * Math.sin(q * Math.PI);
              return [de[0] + Math.cos(z) * D * q - Math.sin(z) * o, de[1] + Math.sin(z) * D * q + Math.cos(z) * o];
            });
          soma(g, () =>
            comA(g, f, () =>
              fio(g, P0, [
                [7, pm[1], 0.45],
                [2.2, pm[3]],
              ]),
            ),
          );
          espada80(g, X + Math.cos(z) * (k < 0.15 ? -20 : 16), Y + Math.sin(z) * (k < 0.15 ? -20 : 16), z, 58, M, {
            tipo: 'lanca',
            ponta: 1,
            a: f,
          });
          if (k > 0.14) estrela(g, X, Y, 26, f, tm / 500);
          glow3(X, Y, 46, pm[1], 0.5 * f);
        });
        setTimeout(() => {
          estouro78(...ecen(t), 38, M, { n: 14, life: 300 });
          hit && hit();
        }, 140);
      },
      /* 10 · LUA CHEIA */
      su10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 1060,
          H = 176;
        if (me) penumbra78(x, y, V + 900, 0.82, '#030622');
        f3(
          V + 120,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), M, Math.min(1, k * 5), tm, 8);
            poca80(g, x, y, R * 0.8 * eo(Math.min(1, k * 2)), M, tm, 0.7);
          },
          { ground: 1 },
        );
        const Q = Array.from({ length: 7 }, (_, i) => i * 0.9 + rnd(-0.2, 0.2));
        f3(V, (g, k, tm) => {
          const u = eo(clamp01(tm / 460)),
            q = ei(clamp01((tm - 700) / (V - 700))),
            Z = 88 * (0.5 + 0.5 * u),
            Y = y - H * (1 - q) - 40 * (1 - u) - 40 * q;
          soma(g, () => {
            brilho(g, M, x, Y, Z * 2, u * 0.3);
            for (let i = 0; i < 12; i++) {
              const w = (i / 12) * TAU + tm / 2600;
              comA(g, u * 0.5, () =>
                fio(
                  g,
                  [
                    [x + Math.cos(w) * Z, Y + Math.sin(w) * Z],
                    [x + Math.cos(w) * Z * 1.9, Y + Math.sin(w) * Z * 1.9],
                  ],
                  [
                    [9, pm[1], 0.35],
                    [1.8, pm[2]],
                  ],
                ),
              );
            }
          });
          lua80(g, x, Y, Z, M, u, tm / 6000);
          if (tm > 620) {
            const e = clamp01((tm - 620) / 360);
            soma(g, () => {
              for (const z of Q) {
                const P0 = [[x, Y]];
                for (let j = 1; j < 6; j++)
                  P0.push([
                    x + (Math.cos(z + (hsh(z * 9 + j) - 0.5) * 0.7) * Z * 0.96 * e * j) / 5,
                    Y + (Math.sin(z + (hsh(z * 9 + j) - 0.5) * 0.7) * Z * 0.96 * e * j) / 5,
                  ]);
                fio(g, P0, [
                  [8, pm[1], 0.6],
                  [2.6, pm[3]],
                ]);
              }
            });
          }
          for (let i = 0; i < 6; i++) {
            const e = clamp01((tm - 260 - i * 60) / 240) * (1 - q);
            if (e > 0) {
              const z = (i * TAU) / 6 + tm / 1700;
              feixe80(
                g,
                x + Math.cos(z) * Z * 0.7,
                Y + Z * 0.5,
                x + Math.cos(z) * R * 0.74,
                y + Math.sin(z) * R * 0.37,
                16 * e,
                M,
                tm + i * 60,
                e * 0.8,
              );
            }
          }
          glow3(x, Y, 230, pm[1], 0.5 * u);
        });
        for (let i = 0; i < 6; i++) setTimeout(() => me && shake(3), 420 + i * 100);
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(21);
            flash('#dde4ff', 0.4);
          }
          estouro78(x, y - 24, 175, M, { n: 54, life: 620 });
          pilares80(x, y + 8, 94, 340, M, { life: 800 });
          aneis78(x, y, R * 1.5, M, 3, 13);
          rachas(x, y, 9, R * 1.2, M, { h: 90, life: 1800 });
          const im = lua80t(M);
          for (let i = 0; i < 9; i++) {
            const z = (i / 9) * TAU + 0.2,
              v = rnd(180, 300),
              w = rnd(-5, 5),
              qx = rnd(60, 150),
              qy = rnd(60, 150),
              S0 = rnd(38, 58);
            f3(1000, (g, k) => {
              const X = x + Math.cos(z) * v * k,
                Y = y - 50 + Math.sin(z) * v * k * 0.6 - 120 * k + 260 * k * k;
              em(g, X, Y, w * k, 1, 1, () =>
                comA(g, 1 - k * k, () => {
                  g.beginPath();
                  g.moveTo(-S0 * 0.5, -S0 * 0.2);
                  g.lineTo(0, -S0 * 0.5);
                  g.lineTo(S0 * 0.5, 0);
                  g.lineTo(S0 * 0.1, S0 * 0.5);
                  g.lineTo(-S0 * 0.4, S0 * 0.3);
                  g.closePath();
                  g.save();
                  g.clip();
                  g.drawImage(im, qx, qy, 60, 60, -S0 / 2, -S0 / 2, S0, S0);
                  g.restore();
                  soma(g, () => {
                    g.strokeStyle = pm[2];
                    g.lineWidth = 2;
                    g.stroke();
                  });
                }),
              );
            });
          }
          brasas78(x, y - 14, 56, M, { r: R * 0.5, v: 400, life: 1400, s: 1.4 });
        }, V);
      },
    },
    [() => lua80t(M), () => cresc80(M), () => lamina80(M, 'lanca'), ...prep78(M, 0)],
  );
}
