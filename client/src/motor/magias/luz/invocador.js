import './monge.js'; // ordem de carga
import { colaInteira, colaLuz } from '../../desenho/carimbos.js';
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { flash, shake, ecen, efeet, rnd } from '../../efeitos/particulas.js';
import { eo, f3, TAU, ei, glow3, clamp01, oval, PAL3, ePuffs, hsh } from '../../efeitos/pecas.js';
import { EST, SPG } from '../receitas.js';
import { em, comA, soma, eio, env, nucleo, bz, mola3, fio } from '../desenho/base.js';
import {
  brasas78,
  aneis78,
  estouro78,
  penumbra78,
  MANCHA78,
  sombra78,
  trinca78,
  racha78,
  risca78,
  golpe78,
} from '../../efeitos/luz-golpes.js';
import {
  poca78,
  olho80,
  fant80,
  tufos80,
  pilares80,
  feixe80,
  poe80,
  selo80,
  poca80,
  espiral80,
  fita80,
  domo80,
  tiro80,
  classe80,
  prep78,
  asad80,
  drag80,
  asaD80,
  serpe80,
  plasma80,
  nevoa80,
  punho80,
  crist80,
  raio80,
} from '../../efeitos/luz-formas.js';
/* INVOCADOR v80 — Elemental (quatro elementos), Dracônico (fogo rubro) e Espectral (além violeta), em luz. Números iguais. */
PAL3.maresia = ['#031a30', '#1478d0', '#70d4ff', '#ffffff'];
PAL3.rocha = ['#1c1004', '#a86a1c', '#ffc868', '#fff8e4'];
PAL3.voltz = ['#160632', '#7a3af0', '#d0a4ff', '#ffffff'];
PAL3.dracon = ['#22020c', '#cc1846', '#ff7434', '#fff0b8'];
PAL3.alem = ['#0a0624', '#5a40e4', '#aaa8ff', '#f6f8ff'];
for (const k of ['maresia', 'rocha', 'voltz', 'dracon', 'alem']) {
  SPG[k] = 'estrela';
  EST[k] = 'luz';
}
{
  const A = 'maresia',
    K = 'rocha',
    Z = 'voltz',
    F = 'brasao',
    D = 'dracon',
    E = 'alem',
    pa = PAL3.maresia,
    pd = PAL3.dracon,
    pe = PAL3.alem,
    pz = PAL3.voltz,
    eu = (s, t) => s === P || t === P;
  const rachas = (x, y, n, R, pal, o) => {
    for (let i = 0; i < n; i++)
      racha78(trinca78(x, y, (i / n) * TAU + rnd(0, 0.4), R, 7), 6, pal, o || { h: 40, life: 1100 });
  };
  /* invocação comum: selo, espiral e pilar */
  const chama = (x, y, pal, tam, hit, ex) => {
    const V = 460;
    f3(V + 500, (g, k, tm) => selo80(g, x, y, tam * eo(Math.min(1, k * 4)), pal, env(k, 0.08, 0.3), tm * 1.8, 6), {
      ground: 1,
    });
    f3(V, (g, k, tm) => {
      espiral80(g, x, y - 16, tam * 1.5, pal, k, tm, 14, -1, 0.6);
      ex && ex(g, k, tm);
      glow3(x, y - 20, tam * 1.4, PAL3[pal][1], 0.7 * k);
    });
    setTimeout(() => {
      estouro78(x, y - 16, tam * 1.1, pal, { n: 26 });
      pilares80(x, y + 4, tam * 0.6, tam * 3.4, pal, { life: 620 });
      aneis78(x, y, tam * 1.3, pal, 2, 6);
      hit && hit();
    }, V);
  };
  const crist = (g, x, y, h, inc, u, pal, a = 1) => {
    if (u <= 0.02) return;
    const im = crist80(pal);
    em(g, x, y, inc, 1, 1, () => {
      g.imageSmoothingEnabled = true;
      comA(g, a, () => {
        colaLuz(g, im, 0.25, -h * 0.225, -h * u, h * 0.45, h * u);
      });
    });
  };
  classe80(
    'elemental',
    'ie',
    {
      ie1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          A,
          {
            spd: 0.66,
            w: 26,
            des: (g, x, y, a, tm) => {
              plasma80(g, x, y, 15, A, tm);
              soma(g, () => {
                for (let i = 0; i < 3; i++) {
                  const z = tm / 90 + i * 2.094;
                  nucleo(g, A, x + Math.cos(z) * 19, y + Math.sin(z) * 10, 6, 1);
                }
              });
            },
          },
          (X, Y) => {
            estouro78(X, Y, 42, A, { n: 16 });
            brasas78(X, Y, 16, A, { ang: -1.57, ab: 1.5, v: 190, g: 460 });
            aneis78(X, Y + 16, 36, A, 2, 4);
            hit && hit();
          },
        ),
      ie2: (s, t, c, hit) => chama(c.x, c.y, F, 44, hit, (g, k, tm) => plasma80(g, c.x, c.y - 26, 8 + 20 * k, F, tm)),
      /* 3 · Pontas de rocha com luz por dentro */
      ie3: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          L = [
            [0, 0, 104, 0],
            [-0.55, 0.1, 78, -0.28],
            [0.55, 0.1, 78, 0.28],
            [-0.2, 0.42, 62, -0.14],
            [0.3, 0.46, 58, 0.2],
            [-0.85, 0.34, 48, -0.42],
            [0.85, 0.34, 48, 0.42],
          ];
        rachas(x, y, 6, R * 1.1, K);
        f3(980, (g, k, tm) => {
          const a = k > 0.7 ? (1 - k) / 0.3 : 1;
          for (const [dx, dy, h, inc] of L.slice().sort((p, q) => p[1] - q[1]))
            crist(g, x + dx * R, y + dy * R * 0.6, h, inc, mola3(clamp01((tm - Math.abs(dx) * 90) / 180)), K, a);
          glow3(x, y - 20, R * 1.2, PAL3.rocha[1], 0.5 * a);
        });
        setTimeout(() => {
          estouro78(x, y - 10, 66, K, { n: 26 });
          aneis78(x, y, R * 1.2, K, 2, 7);
          ePuffs(x, y, 8, R * 0.5, '#4a3420', '#d0a878', { up: 16, life: 650 });
          if (s === P) shake(6);
          hit && hit();
        }, 120);
      },
      ie4: (s, t, c, hit) =>
        chama(c.x, c.y, A, 44, hit, (g, k, tm) => {
          for (let i = 0; i < 6; i++) {
            const z = (i * TAU) / 6 + tm / 400;
            em(g, c.x, c.y - 26, z, 1, 1, () => crist(g, 0, -4, 30 * k, 0, 1, A, 1));
          }
        }),
      ie5: (s, t, c, hit) => {
        const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s);
        let sd = Math.random() * 99;
        f3(330, (g, k, tm) => {
          const [X, Y] = ecen(t),
            f = 1 - k * k;
          if (((tm / 50) | 0) !== (sd | 0) % 97) sd = ((tm / 50) | 0) + 0.37 * de[0];
          raio80(g, de[0], de[1], X, Y, Z, sd, 8, f, 3);
          raio80(g, de[0], de[1], X, Y, Z, sd + 40, 4, f * 0.7, 1);
          soma(g, () => nucleo(g, Z, X, Y, 30, f));
          glow3(X, Y, 60, pz[1], 0.7 * f);
        });
        setTimeout(() => {
          estouro78(...ecen(t), 38, Z, { n: 14, life: 300 });
          hit && hit();
        }, 60);
      },
      /* 6 · Pacto dos Quatro: quatro orbes diferentes */
      ie6: (s, t, c, hit) => {
        hit && hit();
        const [X, Y] = efeet(s);
        [F, A, K, Z].forEach((p, i) =>
          pilares80(X + Math.cos(i * 1.57 + 0.78) * 40, Y + Math.sin(i * 1.57 + 0.78) * 20, 14, 130, p, {
            delay: i * 70,
            life: 560,
          }),
        );
        f3(2500, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.1, 0.2);
          [F, A, K, Z]
            .map((p, i) => {
              const z = tm / 520 + i * 1.571;
              return [p, z, Math.sin(z)];
            })
            .sort((p, q) => p[2] - q[2])
            .forEach(([p, z, q]) => {
              fita80(
                g,
                Array.from({ length: 8 }, (_, j) => {
                  const e = z - (7 - j) * 0.12;
                  return [x + Math.cos(e) * 44, y + Math.sin(e) * 15];
                }),
                13,
                p,
                a * (q < 0 ? 0.5 : 1),
              );
              plasma80(g, x + Math.cos(z) * 44, y + q * 15, 9, p, tm + z * 60, a * (q < 0 ? 0.6 : 1));
            });
          glow3(x, y, 66, pa[1], 0.35 * a);
        });
      },
      /* 7 · Tempestade: nuvem acesa, chuva e raios */
      ie7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          H = 124;
        if (!c.start) {
          const z = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.75,
            X = x + Math.cos(z) * d,
            Y = y + Math.sin(z) * d * 0.5,
            sd = Math.random() * 99;
          f3(210, (g, k) => {
            raio80(g, x + (X - x) * 0.4, y - H, X, Y, Z, sd + ((k * 3) | 0), 8, 1 - k * k, 3);
          });
          estouro78(X, Y - 4, 34, Z, { n: 12, life: 260 });
          hit && setTimeout(hit, 40);
          return;
        }
        const L = Array.from({ length: 13 }, (_, i) => [
          (((i % 7) / 6) * 2 - 1) * 0.95,
          ((i / 7) | 0) * 0.3 - 0.1,
          rnd(0.8, 1.2),
          i % 3,
          rnd(0, 6),
        ]);
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.08, 0.12);
          g.imageSmoothingEnabled = true;
          soma(g, () => {
            for (let i = 0; i < 26; i++) {
              const w = (tm / 330 + hsh(i)) % 1,
                X = x + (hsh(i * 3) * 2 - 1) * R,
                Y = y - H + (H + (hsh(i * 7) - 0.5) * R * 0.7) * w;
              comA(g, a * 0.7, () =>
                fio(
                  g,
                  [
                    [X, Y - 15],
                    [X - 2, Y],
                  ],
                  [[1.8, pa[2]]],
                ),
              );
            }
          });
          for (const cam of [1, 0])
            for (const [dx, dy, z, v, o] of L) {
              const e = 40 * z,
                des = () =>
                  comA(g, a * (cam ? 0.9 : 0.25 + 0.5 * Math.pow(Math.abs(Math.sin(tm / 170 + o)), 8)), () =>
                    em(g, x + dx * R + Math.sin(tm / 600 + o) * 5, y - H + dy * 40, tm / 2400 + o, 1, 1, () =>
                      colaInteira(g, nevoa80(cam ? A : Z, v, cam), -e, -e * 0.8, e * 2, e * 1.6),
                    ),
                  );
              cam ? des() : soma(g, des);
            }
          glow3(x, y - H, R * 1.3, pz[1], 0.4 * a);
        });
        f3(sk.dur, (g, k, tm) => selo80(g, x, y, R, A, env(k, 0.08, 0.12) * 0.7, tm, 6), { ground: 1 });
      },
      /* 8 · Escudo de Cristal */
      ie8: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, K, 2, 5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320)),
            L = [0, 1, 2, 3, 4, 5]
              .map(i => {
                const z = tm / 1200 + (i * TAU) / 6;
                return [x + Math.cos(z) * 47, y + 32 + Math.sin(z) * 15, Math.sin(z), Math.cos(z)];
              })
              .sort((p, q) => p[2] - q[2]);
          let f = 0;
          for (const q of L) {
            if (!f && q[2] > 0) {
              f = 1;
              domo80(g, x, y - 2, 43 * u, K, a * 0.7, tm, { arcos: 2 });
            }
            crist(g, q[0], q[1], 58, q[3] * 0.12, u, K, a * (q[2] < 0 ? 0.55 : 1));
          }
        });
      },
      /* 9 · Golem: um punho de rocha rompe o chão */
      ie9: (s, t, c, hit) => {
        const { x, y } = c;
        rachas(x, y, 7, 74, K, { h: 60, life: 1700 });
        if (s === P) shake(4);
        f3(1050, (g, k, tm) => {
          const u = mola3(clamp01((tm - 90) / 260)),
            f = k > 0.72 ? (1 - k) / 0.28 : 1;
          g.save();
          g.beginPath();
          g.rect(x - 90, y - 240, 180, 246);
          g.clip();
          em(g, x, y - 58 * u + 34, -1.571, 1, 1, () => poe80(g, punho80(K), 0, 0, 92, 0, 1, f, 0.3));
          g.restore();
          glow3(x, y - 40, 90, PAL3.rocha[1], 0.6 * f);
        });
        setTimeout(() => {
          estouro78(x, y - 10, 70, K, { n: 28 });
          pilares80(x, y + 4, 40, 220, K, { life: 700 });
          aneis78(x, y, 80, K, 3, 7);
          ePuffs(x, y, 9, 34, '#4a3420', '#d0a878', { up: 18, life: 750 });
          if (s === P) shake(7);
          hit && hit();
        }, 420);
      },
      /* 10 · CONVERGÊNCIA */
      ie10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 980,
          L4 = [F, A, K, Z];
        if (me) penumbra78(x, y, V + 900, 0.76, '#030812');
        f3(
          V + 120,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), A, Math.min(1, k * 5), tm * 1.3, 4);
          },
          { ground: 1 },
        );
        f3(V, (g, k, tm) => {
          const q = ei(clamp01((tm - 420) / (V - 420)));
          L4.forEach((p, i) => {
            const pos = u => {
              const z = i * 1.571 + 0.78 + (u * V) / 330 + 3 * ei(clamp01((u * V - 420) / (V - 420))),
                r = R * 1.12 * (1 - ei(clamp01((u * V - 420) / (V - 420)))) * eo(Math.min(1, u * 5));
              return [
                x + Math.cos(z) * r,
                y - 34 - 70 * ei(clamp01((u * V - 420) / (V - 420))) + Math.sin(z) * r * 0.5,
              ];
            };
            fita80(
              g,
              Array.from({ length: 12 }, (_, j) => pos(Math.max(0, k - (11 - j) * 0.016))),
              38,
              p,
            );
            const [X, Y] = pos(k);
            plasma80(g, X, Y, 24 + 10 * q, p, tm + i * 90);
            glow3(X, Y, 90, PAL3[p][1], 0.8);
          });
          if (tm > 560) {
            const sd = (tm / 60) | 0;
            for (let i = 0; i < 3; i++)
              raio80(
                g,
                x,
                y - 104,
                x + Math.cos(sd + i * 2.1) * R * 0.8,
                y + Math.sin(sd + i * 2.1) * R * 0.4,
                Z,
                sd + i * 9,
                6,
                0.8,
                2,
              );
          }
        });
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#e6f2ff', 0.34);
          }
          estouro78(x, y - 14, 160, A, { n: 46, life: 580 });
          L4.forEach((p, i) => {
            const z = i * 1.571 + 0.78,
              X = x + Math.cos(z) * R * 0.75,
              Y = y + Math.sin(z) * R * 0.38;
            pilares80(X, Y, 46, 270, p, { delay: i * 40, life: 720 });
            setTimeout(() => estouro78(X, Y - 8, 70, p, { n: 20 }), i * 45);
            brasas78(X, Y, 14, p, { v: 300, life: 1100, s: 1.3 });
          });
          aneis78(x, y, R * 1.5, A, 3, 12);
          rachas(x, y, 8, R * 1.2, K, { h: 70, life: 1700 });
        }, V);
      },
    },
    [() => crist80(K), () => crist80(A), () => punho80(K), ...[0, 1, 2].map(v => () => nevoa80(A, v, 1))],
  );

  const fogo = (g, x0, y0, a, L, w, tm, f, pal) =>
    em(g, x0, y0, a, 1, 1, () => {
      for (let j = 0; j < 7; j++) {
        const P0 = [],
          fa = j * 0.9;
        for (let i = 0; i <= 12; i++) {
          const q = i / 12;
          P0.push([L * q, ((j - 3) / 3) * w * q * 0.8 + Math.sin(q * 6 - tm / 50 + fa) * w * 0.3 * q]);
        }
        fita80(g, P0, w * 0.75, pal, f * 0.7);
      }
    });
  classe80(
    'draconico',
    'id',
    {
      id1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          D,
          {
            spd: 0.74,
            w: 38,
            des: (g, x, y, a) =>
              em(g, x, y, a, 1, Math.cos(a) < 0 ? -1 : 1, () => poe80(g, drag80(D), 0, 0, 44, 0, 1, 1, 0.4)),
          },
          (X, Y, a) => {
            estouro78(X, Y, 44, D, { n: 18 });
            brasas78(X, Y, 12, D, { ang: a, ab: 1, v: 230 });
            tufos80(X, Y, 3, D, { r: 10, s: 24, esc: 1, life: 520 });
            hit && hit();
          },
        ),
      id2: (s, t, c, hit) =>
        chama(c.x, c.y, D, 46, hit, (g, k, tm) => {
          const tr = k > 0.5 ? rnd(-2, 2) : 0;
          plasma80(g, c.x + tr, c.y - 24, 24 * Math.min(1, k * 3), D, tm * 0.6, 1, 1);
          if (k > 0.45)
            soma(g, () => {
              for (let i = 0; i < 5; i++) {
                const z = i * 1.257 + 0.4;
                fio(
                  g,
                  [
                    [c.x, c.y - 24],
                    [c.x + Math.cos(z) * 13 * k, c.y - 24 + Math.sin(z) * 13 * k],
                    [c.x + Math.cos(z + 0.3) * 26 * k, c.y - 24 + Math.sin(z + 0.3) * 26 * k],
                  ],
                  [[3, pd[3]]],
                );
              }
            });
        }),
      /* 3 · Sopro Rubro: a cabeça surge atrás de você e cospe */
      id3: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          L = Math.hypot(ex - sx, ey - sy),
          l = Math.cos(a) < 0 ? -1 : 1;
        f3(780, (g, k, tm) => {
          const f = k > 0.65 ? (1 - k) / 0.35 : 1,
            m = eo(Math.min(1, k * 3.4));
          fogo(g, sx, sy - 12, a, L * m, 58, tm, f, D);
          em(g, sx - Math.cos(a) * 6, sy - 16 - Math.sin(a) * 6, a, 1, l, () =>
            poe80(g, drag80(D), 0, 0, 82, 0, 1, f, 0.35),
          );
          glow3(sx + (ex - sx) * 0.6 * m, sy + (ey - sy) * 0.6 * m, L * 0.6, pd[1], 0.6 * f);
        });
        for (let i = 1; i < 5; i++)
          setTimeout(
            () => {
              estouro78(sx + ((ex - sx) * i) / 4, sy + ((ey - sy) * i) / 4, 40, D, { n: 12, life: 320 });
            },
            60 + i * 55,
          );
        setTimeout(() => {
          if (s === P) shake(5);
          hit && hit();
        }, 120);
      },
      /* 4 · Olhar do Predador */
      id4: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 50, D, 2, 5);
        f3(1900, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.25),
            u = eo(clamp01(tm / 260)),
            Y = y - 54;
          em(g, x, Y, 0, 1, u, () => poe80(g, olho80(D), 0, 0, 54, 0, 1, a, 0.35));
          soma(g, () => {
            for (let i = 0; i < 10; i++) {
              const z = (i / 10) * TAU + tm / 900;
              comA(g, a * 0.7, () =>
                fio(
                  g,
                  [
                    [x + Math.cos(z) * 52, Y + Math.sin(z) * 34],
                    [x + Math.cos(z) * 70, Y + Math.sin(z) * 46],
                  ],
                  [
                    [3, pd[1], 0.6],
                    [1.2, pd[3]],
                  ],
                ),
              );
            }
            nucleo(g, D, x, y, 28, a * 0.4);
          });
          glow3(x, Y, 74, pd[1], 0.6 * a);
        });
      },
      /* 5 · Garra Dracônica */
      id5: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        for (let i = -1; i < 2; i++) {
          golpe78(x + i * 20, y - 14, R * 1.15, -2.3, D, { esc: 0.4, delay: (i + 1) * 40, life: 330 });
          risca78(x + i * 22, y - 8, 1.1, R * 1.25, D, { esc: 0.3, w: 21, delay: 50 + (i + 1) * 40, life: 420 });
        }
        setTimeout(() => {
          estouro78(x, y - 6, 62, D, { n: 24 });
          for (let i = -1; i < 2; i++)
            racha78(trinca78(x + i * 24 - 26, y - 26, 1.05, R * 1.7, 7), 7, D, { h: 50, life: 1100 });
          if (s === P) shake(6);
          hit && hit();
        }, 130);
      },
      /* 6 · Manto do Dragão */
      id6: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, D, 2, 5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = clamp01(tm / 420),
            ab = 0.5 + 0.5 * (1 - eo(u)) + 0.07 * Math.sin(tm / 260);
          for (const l of [-1, 1]) asaD80(g, x + l * 6, y + 4, 84, l, D, ab, a * 0.95);
          domo80(g, x, y - 2, 45, D, a * 0.75, tm, { arcos: 3 });
        });
      },
      /* 7 · Lava Viva */
      id7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        if (!c.start) {
          const z = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.7,
            X = x + Math.cos(z) * d,
            Y = y + Math.sin(z) * d * 0.5;
          pilares80(X, Y, 16, 96, D, { life: 400 });
          brasas78(X, Y, 8, D, { ang: -1.57, ab: 0.6, v: 220, g: 420, life: 700 });
          hit && setTimeout(hit, 50);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            comA(g, env(k, 0.02, 0.1) * 0.7, () =>
              colaInteira(g, MANCHA78, x - R * 1.4, y - R * 0.75, R * 2.8, R * 1.5),
            );
            poca80(g, x, y, R * 1.05 * eo(clamp01(tm / 380)), D, tm * 0.8, env(k, 0.03, 0.1));
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.06, 0.12);
          soma(g, () => {
            for (let i = 0; i < 12; i++) {
              const w = (tm / 1100 + i / 12) % 1,
                z = i * 2.4,
                d = R * 0.85 * Math.sqrt((i + 0.5) / 12);
              comA(g, a * Math.sin(w * Math.PI), () =>
                nucleo(
                  g,
                  D,
                  x + Math.cos(z) * d + Math.sin(tm / 200 + i) * 5,
                  y + Math.sin(z) * d * 0.5 - 60 * w,
                  6,
                  1,
                ),
              );
            }
          });
          glow3(x, y, R * 1.2, pd[1], 0.5 * a);
        });
      },
      /* 8 · Forma de Dragão */
      id8: (s, t, c, hit) => {
        hit && hit();
        const [X, Y] = efeet(s);
        pilares80(X, Y, 46, 240, D, { life: 720 });
        estouro78(X, Y - 26, 66, D);
        rachas(X, Y, 6, 64, D);
        if (s === P) shake(5);
        f3(2800, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.05, 0.2),
            b = eo(clamp01(tm / 380)) * (0.85 + 0.15 * Math.sin(tm / 190)),
            l = s.dir === 'left' || s.face < 0 ? -1 : 1;
          for (const q of [-1, 1]) asaD80(g, x + q * 5, y - 4, 118, q, D, b, a * 0.95);
          em(g, x, y - 66 - 4 * Math.sin(tm / 260), 0, l, 1, () =>
            poe80(g, drag80(D), 0, 0, 62 * b, 0, 1, a * 0.9, 0.3),
          );
          soma(g, () => nucleo(g, D, x, y, 34, a * 0.5));
          glow3(x, y - 20, 110, pd[1], 0.6 * a);
        });
      },
      id9: (s, t, c, hit) => {
        const { x, y } = c;
        if (s === P) penumbra78(x, y, 1200, 0.45, '#120106');
        f3(
          1300,
          (g, k, tm) => {
            selo80(g, x, y, 78 * eo(Math.min(1, k * 3)), D, env(k, 0.1, 0.25), tm * 1.6, 7);
            poca80(g, x, y, 62 * eo(Math.min(1, k * 2.4)), D, tm * 1.6, env(k, 0.1, 0.25));
          },
          { ground: 1 },
        );
        f3(980, (g, k, tm) => {
          const u = eo(clamp01(tm / 620)),
            f = k > 0.7 ? (1 - k) / 0.3 : 1;
          g.save();
          g.beginPath();
          g.rect(x - 200, y - 400, 400, 406);
          g.clip();
          for (const l of [-1, 1]) asaD80(g, x + l * 8, y + 40 - 110 * u, 128, l, D, 0.5 + 0.5 * u, f * 0.9);
          poe80(g, drag80(D), x + 6, y + 60 - 156 * u, 92, -0.25, 1, f, 0.35);
          g.restore();
          glow3(x, y - 60, 130, pd[1], 0.7 * f);
        });
        setTimeout(() => {
          estouro78(x, y - 14, 80, D, { n: 34 });
          pilares80(x, y + 4, 56, 270, D, { life: 700 });
          aneis78(x, y, 96, D, 3, 8);
          if (s === P) shake(8);
          hit && hit();
        }, 560);
      },
      /* 10 · REVOADA DE DRAGÕES: dragões inteiros mergulham */
      id10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t);
        const voo = (X, Y, z, d, l) => {
          const V = 430;
          f3(
            V,
            (g, k, tm) => {
              const pos = u => {
                const e = u * u * 0.6 + u * 0.4;
                return [
                  X - l * (210 * (1 - e)) + l * 34 * Math.sin(e * Math.PI),
                  Y - 10 - 240 * (1 - e) * (1 - 0.3 * e),
                ];
              };
              serpe80(
                g,
                Array.from({ length: 16 }, (_, i) => pos(Math.max(0, k - (15 - i) * 0.03))),
                z * 0.5,
                D,
                Math.min(1, k * 5),
                z * 1.2,
              );
              const [a, b] = pos(k);
              for (const q of [-1, 1])
                em(g, a - l * z * 0.5, b - z * 0.3, l * 0.5, l, 1, () =>
                  asaD80(g, 0, 0, z * 1.25, q, D, 0.7 + 0.3 * Math.sin(tm / 60), 0.8),
                );
              glow3(a, b, z * 1.8, pd[1], 0.7);
            },
            { delay: d },
          );
          f3(V, (g, k) => comA(g, k, () => oval(g, X, Y, z * (1.5 - 0.6 * k), z * 0.5 * (1.5 - 0.6 * k), pd[2], 2)), {
            ground: 1,
            delay: d,
          });
          setTimeout(() => {
            estouro78(X, Y - 8, z * 1.25, D, { n: 22, life: 380 });
            pilares80(X, Y + 3, z * 0.4, z * 3, D, { life: 380 });
            aneis78(X, Y, z * 1.4, D, 1, 6);
            tufos80(X, Y, 3, D, { r: 14, s: 32, esc: 1, life: 640 });
            if (me) shake(3.5);
          }, V + d);
        };
        if (!c.start) {
          const a = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.8;
          voo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, rnd(38, 50), 0, Math.random() < 0.5 ? 1 : -1);
          hit && setTimeout(hit, 430);
          return;
        }
        if (me) penumbra78(x, y, sk.dur, 0.68, '#120106');
        f3(
          sk.dur,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 7)), D, env(k, 0.04, 0.08), tm, 7);
            poca80(g, x, y, R * 0.6, D, tm, env(k, 0.1, 0.1) * 0.6);
          },
          { ground: 1 },
        );
        voo(x, y, 78, 40, 1);
      },
    },
    [() => drag80(D), () => asad80(D), () => olho80(D), () => poca78(D, 1), ...prep78(D, 0.4)],
  );

  const fant = (g, x, y, h, a, l, tm, al = 1) =>
    em(g, x, y + Math.sin(tm / 150) * 2, a, l, 1, () => poe80(g, fant80(E), 0, 0, h, 0, 1, al, 0.3));
  classe80(
    'espectral',
    'is',
    {
      is1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          E,
          {
            spd: 0.6,
            w: 32,
            cauda: 14,
            lado: rnd(-26, 26),
            des: (g, x, y, a, tm) => fant(g, x, y, 46, a + 1.571, 1, tm),
          },
          (X, Y, a) => {
            estouro78(X, Y, 40, E, { n: 16 });
            f3(420, (g, k, tm) =>
              fant(g, X + Math.cos(a) * 60 * eo(k), Y + Math.sin(a) * 60 * eo(k), 46 + 26 * k, a + 1.571, 1, tm, 1 - k),
            );
            hit && hit();
          },
        ),
      is2: (s, t, c, hit) =>
        chama(c.x, c.y, E, 40, hit, (g, k, tm) => fant(g, c.x, c.y - 6 - 26 * k, 48 * eo(k), 0, 1, tm, k)),
      /* 3 · Cavalgada das Almas: uma onda de fantasmas cruza a linha */
      is3: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          l = Math.cos(a) < 0 ? -1 : 1;
        for (let i = 0; i < 6; i++) {
          const o = ((i % 3) - 1) * 21 + rnd(-4, 4),
            h = i === 1 ? 74 : rnd(42, 56),
            L = [];
          f3(
            520,
            (g, k, tm) => {
              const u = eio(k),
                x = sx + (ex - sx) * 1.12 * u - Math.sin(a) * o,
                y = sy + (ey - sy) * 1.12 * u + Math.cos(a) * o * 0.7 + Math.sin(tm / 90 + i) * 6;
              L.push([x, y]);
              if (L.length > 14) L.shift();
              const f = env(k, 0.12, 0.3);
              fita80(g, L, h * 0.55, E, f * 0.8);
              fant(g, x, y, h, l * 0.9 + (l < 0 ? 0.0 : 0), l, tm, f);
              glow3(x, y, h, pe[1], 0.5 * f);
            },
            { delay: i * 46 },
          );
        }
        setTimeout(() => {
          estouro78((sx + ex) / 2, (sy + ey) / 2, 54, E);
          if (s === P) shake(4);
          hit && hit();
        }, 190);
        setTimeout(() => {
          estouro78(ex, ey, 50, E);
          tufos80(ex, ey, 5, E, { r: 20, s: 34, esc: 1 });
        }, 420);
      },
      /* 4 · Sugar Alma */
      is4: (s, t, c, hit) => {
        f3(680, (g, k, tm) => {
          const A1 = ecen(s),
            [X, Y] = ecen(t),
            a = env(k, 0.1, 0.3);
          feixe80(g, X, Y, A1[0], A1[1], 24 * a, E, tm, a * 0.8);
          for (let i = 0; i < 3; i++) {
            const u = clamp01(k * 1.7 - i * 0.24),
              m = [(X + A1[0]) / 2 + (i - 1) * 30, (Y + A1[1]) / 2 - 44 + i * 22];
            if (u > 0 && u < 1) {
              const q = bz([X, Y], m, A1, eio(u));
              fant(g, q[0], q[1], 32 * (1 - 0.4 * u), 0, X > A1[0] ? -1 : 1, tm + i * 90, a);
            }
          }
          soma(g, () => {
            nucleo(g, E, ...A1, 26, a * 0.6);
            nucleo(g, E, X, Y, 24, a * 0.8);
          });
        });
        setTimeout(() => {
          estouro78(...ecen(t), 40, E, { n: 16 });
          hit && hit();
        }, 130);
      },
      is5: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, E, 2, 4);
        sombra78(...ecen(s), 80, 1100, 0.5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320)),
            L = [0, 1, 2]
              .map(i => {
                const z = tm / 760 + i * 2.094;
                return [x + Math.cos(z) * 48, y - 2 + Math.sin(z) * 16, Math.sin(z), z];
              })
              .sort((p, q) => p[2] - q[2]);
          let f = 0;
          const dm = () => domo80(g, x, y - 2, 44 * u, E, a * 0.8, tm, { arcos: 3 });
          for (const q of L) {
            if (!f && q[2] > 0) {
              f = 1;
              dm();
            }
            fant(g, q[0], q[1], 34 * u, 0, Math.sin(q[3]) > 0 ? -1 : 1, tm + q[3] * 50, a * (q[2] < 0 ? 0.5 : 1));
          }
          if (!f) dm();
        });
      },
      /* 6 · Possessão: o espírito passa de corpo em corpo */
      is6: (s, t, c, hit) => {
        const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s);
        f3(330, (g, k, tm) => {
          const [X, Y] = ecen(t),
            m = [(de[0] + X) / 2, Math.min(de[1], Y) - 34],
            u = eio(Math.min(1, k * 1.8)),
            f = k > 0.55 ? (1 - k) / 0.45 : 1;
          fita80(
            g,
            Array.from({ length: 12 }, (_, i) => bz(de, m, [X, Y], Math.max(0, u - (11 - i) * 0.06))),
            28,
            E,
            f,
          );
          const q = bz(de, m, [X, Y], u);
          fant(g, q[0], q[1], 42, 0, X < de[0] ? -1 : 1, tm, f);
        });
        setTimeout(() => {
          estouro78(...ecen(t), 36, E, { n: 14, life: 300 });
          hit && hit();
        }, 150);
      },
      /* 7 · Campo das Almas */
      is7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        if (!c.start) {
          for (let i = 0; i < 2; i++) {
            const z = Math.random() * TAU,
              d = Math.sqrt(Math.random()) * R * 0.8,
              X = x + Math.cos(z) * d,
              Y = y + Math.sin(z) * d * 0.5;
            f3(620, (g, k, tm) => {
              fant(
                g,
                X + Math.sin(tm / 140) * 6,
                Y - 6 - 76 * eo(k),
                48,
                0,
                i ? 1 : -1,
                tm,
                Math.sin(Math.min(1, k * 1.15) * Math.PI),
              );
            });
            pilares80(X, Y, 11, 80, E, { life: 420 });
          }
          hit && setTimeout(hit, 60);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            comA(g, env(k, 0.02, 0.1) * 0.7, () =>
              colaInteira(g, MANCHA78, x - R * 1.4, y - R * 0.75, R * 2.8, R * 1.5),
            );
            poca80(g, x, y, R * eo(clamp01(tm / 380)), E, tm, env(k, 0.03, 0.1) * 0.8);
            selo80(g, x, y, R * 1.04, E, env(k, 0.06, 0.1) * 0.8, -tm, 7);
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k) => glow3(x, y, R * 1.2, pe[1], 0.5 * env(k, 0.06, 0.1)));
      },
      /* 8 · Terceiro Olho */
      is8: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 50, E, 2, 4);
        f3(2400, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.2),
            u = eo(clamp01((tm - 120) / 300)),
            Y = y - 58;
          soma(g, () => {
            for (let i = 0; i < 3; i++)
              comA(g, a * (0.8 - i * 0.2), () => {
                g.strokeStyle = pe[2];
                g.lineWidth = 2.4 - i * 0.5;
                g.beginPath();
                g.arc(
                  x,
                  Y,
                  40 + i * 9 + Math.sin(tm / 200 + i) * 2,
                  (tm / 600) * (i % 2 ? -1 : 1),
                  (tm / 600) * (i % 2 ? -1 : 1) + 4.6,
                );
                g.stroke();
              });
          });
          em(g, x, Y, 0, 1, Math.max(0.05, u), () => poe80(g, olho80(E), 0, 0, 48, 0, 1, a, 0.35));
          soma(g, () => nucleo(g, E, x, y, 28, a * 0.4));
          glow3(x, Y, 78, pe[1], 0.6 * a);
        });
      },
      is9: (s, t, c, hit) => {
        const { x, y } = c;
        f3(760, (g, k, tm) => selo80(g, x, y, 32 * eo(Math.min(1, k * 4)), E, env(k, 0.1, 0.3), tm * 2, 5), {
          ground: 1,
        });
        f3(620, (g, k, tm) => {
          fant(g, x + Math.sin(k * 9) * 14 * (1 - k), y - 100 + 82 * eio(k), 50, 0, 1, tm, Math.min(1, k * 4));
          espiral80(g, x, y - 30, 54, E, k, tm, 8, -1, 0.7);
        });
        setTimeout(() => {
          estouro78(x, y - 12, 46, E);
          pilares80(x, y + 3, 24, 150, E, { life: 540 });
          hit && hit();
        }, 420);
      },
      /* 10 · OLHO DO ALÉM: o olho gigante abre no céu e as almas engolem tudo */
      is10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 1000,
          H = 164;
        if (me) penumbra78(x, y, V + 900, 0.84, '#04021a');
        f3(
          V + 120,
          (g, k, tm) => {
            poca80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.2)), E, tm * 1.6, Math.min(1, k * 4));
            selo80(g, x, y, R * 1.08 * eo(Math.min(1, k * 2.6)), E, Math.min(1, k * 5), -tm * 1.3, 7);
          },
          { ground: 1 },
        );
        f3(V + 200, (g, k, tm) => {
          const u = eo(clamp01((tm - 160) / 320)),
            p = Math.abs(Math.sin(tm / 90)) < 0.06 ? 0.3 : 1,
            f = tm > V ? 1 - (tm - V) / 200 : 1,
            Y = y - H;
          soma(g, () => {
            for (let i = 0; i < 4; i++)
              comA(g, f * 0.7, () => {
                g.strokeStyle = pe[1 + (i % 2)];
                g.lineWidth = 4 - i * 0.7;
                const z = (tm / (500 + i * 120)) * (i % 2 ? -1 : 1);
                em(g, x, Y, z * 0.2, 1, 0.62, () => {
                  g.beginPath();
                  g.arc(0, 0, (104 + i * 13) * Math.min(1, k * 4), z, z + 4.4);
                  g.stroke();
                });
              });
          });
          em(g, x, Y, 0, 1, Math.max(0.04, u * p), () => poe80(g, olho80(E), 0, 0, 122, 0, 1, f, 0.4));
          const q = clamp01((tm - 520) / 300);
          if (q > 0) feixe80(g, x, Y + 20, x, y, 64 * q, E, tm, f * q);
          glow3(x, Y, 190, pe[1], 0.8 * f);
        });
        for (let i = 0; i < 12; i++) {
          const z = (i / 12) * TAU,
            d = 240 + i * 34;
          f3(
            620,
            (g, k, tm) => {
              const e = 1 - ei(k),
                X = x + Math.cos(z + k * 1.6) * R * 1.5 * e,
                Y = y - 22 + Math.sin(z + k * 1.6) * R * 0.8 * e;
              fant(g, X, Y, 46, 0, Math.cos(z) > 0 ? -1 : 1, tm + i * 40, Math.min(1, k * 4));
            },
            { delay: Math.max(0, d) },
          );
        }
        for (let i = 0; i < 6; i++) setTimeout(() => me && shake(3), 300 + i * 100);
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#d8d4ff', 0.34);
          }
          estouro78(x, y - 14, 160, E, { n: 50, life: 580 });
          pilares80(x, y + 8, 90, 340, E, { life: 780 });
          aneis78(x, y, R * 1.5, E, 3, 12);
          tufos80(x, y - 8, 16, E, { r: R, s: 60, esc: 1, life: 1200, up: 50 });
          for (let i = 0; i < 10; i++) {
            const z = (i / 10) * TAU;
            f3(900, (g, k, tm) =>
              fant(
                g,
                x + Math.cos(z) * R * 1.6 * eo(k),
                y - 20 + Math.sin(z) * R * eo(k) - 60 * k,
                50,
                0,
                Math.cos(z) > 0 ? 1 : -1,
                tm,
                1 - k,
              ),
            );
          }
          brasas78(x, y - 14, 46, E, { r: R * 0.5, v: 380, life: 1200, s: 1.4 });
        }, V);
      },
    },
    [() => fant80(E), () => olho80(E), () => poca78(E, 1)],
  );
}
