import './mago.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { shake, ecen, hexA, rnd, efeet } from '../../efeitos/particulas.js';
import {
  eCrack,
  f3,
  ei,
  eo,
  TAU,
  hsh,
  glow3,
  oval,
  disc,
  poly,
  clamp01,
  bump,
  eCut,
  ePuffs,
  nq,
  PAL3,
} from '../../efeitos/pecas.js';
import { put4 } from '../../efeitos/pecas-folhas.js';
import { SKFX } from '../receitas.js';
import { clarao4, chama4, LUZ4, lum } from '../acabamento.js';
import {
  onda,
  em,
  comA,
  fio,
  brilho,
  mola3,
  estrelaP,
  poliN,
  nucleo,
  env,
  rumo,
  risco,
  bz,
  soma,
  lascas,
} from './base.js';
import { seeded } from '../../../jogo/dungeon/andares.js';
/* SACERDOTISA v73 — Luz, Natureza e Lua: 30 magias, cada uma com o seu desenho */
{
  const Z = 'luz',
    N = 'natureza',
    U = 'lua',
    pz = PAL3.luz,
    pn = PAL3.natureza,
    pu = PAL3.lua,
    ouro = '#8a5a12',
    ouro2 = '#e8b440';
  const petala = (g, L, w, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(L * 0.45, -w, L, 0);
    g.quadraticCurveTo(L * 0.45, w, 0, 0);
    g.fill();
  };
  const pena = (g, L, a = 1) => {
    comA(g, a, () => {
      petala(g, L, L * 0.27, ouro2);
      petala(g, L * 0.96, L * 0.22, '#fffdf2');
      fio(
        g,
        [
          [0, 0],
          [L * 0.92, 0],
        ],
        [[1.4, ouro2]],
      );
    });
  };
  const folhaN = (g, L, c1 = pn[1], c2 = pn[2]) => {
    petala(g, L, L * 0.42, pn[0]);
    petala(g, L * 0.94, L * 0.34, c1);
    g.fillStyle = c2;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(L * 0.45, -L * 0.34, L * 0.94, 0);
    g.fill();
  };
  const cruzP = (g, z, c = '#fff', b = ouro2) => {
    for (const [m, q] of [
      [1.35, b],
      [1, c],
    ]) {
      g.fillStyle = q;
      g.fillRect(-z * 0.22 * m, -z * m, z * 0.44 * m, z * 2 * m);
      g.fillRect(-z * 0.8 * m, -z * 0.45 * m, z * 1.6 * m, z * 0.44 * m);
    }
  };
  const flor = (g, R, n, c1, c2, mi = '#ffe06a') => {
    for (let i = 0; i < n; i++)
      em(g, 0, 0, (i * TAU) / n, 1, 1, () => {
        petala(g, R * 1.06, R * 0.44, '#3a1428');
        petala(g, R, R * 0.38, c1);
        petala(g, R * 0.72, R * 0.2, c2);
      });
    disc(g, 0, 0, R * 0.27, '#7a4a10');
    disc(g, 0, 0, R * 0.21, mi);
  };
  const cipo = (g, P0, w = 7) => {
    fio(g, P0, [
      [w + 3, '#10240e'],
      [w, '#3a7a34'],
      [w * 0.4, pn[2]],
    ]);
  };
  const crescente = (g, R, c0 = pu[1], c1 = '#fff') => {
    for (const [m, c, d] of [
      [1.14, pu[0], 0.3],
      [1, c0, 0.27],
      [0.93, pu[2], 0.3],
      [0.86, c1, 0.35],
    ]) {
      const q = R * m,
        th = 0.42,
        ex = Math.cos(th) * q,
        ey = Math.sin(th) * q,
        cx = d * q,
        r2 = Math.hypot(ex - cx, ey),
        f = Math.atan2(ey, ex - cx);
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, 0, q, th, TAU - th);
      g.arc(cx, 0, r2, TAU - f, f, true);
      g.fill();
    }
  };
  const luaCheia = (g, x, y, r, f = 0) => {
    disc(g, x, y, r * 1.05, pu[1]);
    disc(g, x, y, r, '#eef0ff');
    disc(g, x - r * 0.12, y - r * 0.12, r * 0.82, '#ffffff');
    for (const [a, b, z] of [
      [0.34, 0.1, 0.2],
      [-0.3, 0.3, 0.15],
      [0.05, -0.42, 0.17],
      [-0.42, -0.2, 0.11],
      [0.42, -0.36, 0.09],
      [0.1, 0.52, 0.12],
    ]) {
      disc(g, x + a * r, y + b * r, z * r, '#c4caf0');
      disc(g, x + (a + 0.025) * r, y + (b + 0.03) * r, z * r * 0.76, '#d9ddfa');
    }
  };
  const mais = (s, n, cor, o = {}) => {
    const L = Array.from({ length: nq(n) }, () => [rnd(-30, 30), rnd(0.6, 1.1), rnd(0, 0.4), rnd(6, 11)]);
    f3(
      o.life || 1100,
      (g, k) => {
        const [x, y] = ecen(s);
        for (const [dx, v, d, z] of L) {
          const u = clamp01((k - d) / 0.6);
          if (u > 0 && u < 1)
            comA(g, bump(u), () => em(g, x + dx, y + 18 - 74 * u * v, 0, 1, 1, () => cruzP(g, z, '#fff', cor)));
        }
      },
      { delay: o.delay },
    );
  };
  /* árvore ancestral: pintada uma vez, com casca, rosto e copa de folhas soltas */
  let ARV = null;
  const arvAnc = () => {
    if (ARV) return ARV;
    const c = (ARV = document.createElement('canvas'));
    c.width = 300;
    c.height = 340;
    const g = c.getContext('2d'),
      R = seeded('arv73');
    g.translate(150, 326);
    const gal = (x, y, a, L, w) => {
      const x2 = x + Math.cos(a) * L,
        y2 = y + Math.sin(a) * L;
      fio(
        g,
        [
          [x, y],
          [x + Math.cos(a - 0.15) * L * 0.5, y + Math.sin(a - 0.15) * L * 0.5],
          [x2, y2],
        ],
        [
          [w + 5, '#160d06'],
          [w, '#5a3a20'],
          [w * 0.35, '#8a6038'],
        ],
      );
      if (w > 5) for (const q of [-0.55, 0.5]) gal(x2, y2, a + q + (R() - 0.5) * 0.3, L * 0.68, w * 0.58);
    };
    const T0 = [
      [-46, 10],
      [-22, -36],
      [-17, -96],
      [-24, -150],
      [24, -150],
      [17, -96],
      [24, -36],
      [48, 10],
    ];
    poly(
      g,
      T0.map(([x, y]) => [x * 1.12, y + (y > 0 ? 3 : 0)]),
      '#160d06',
    );
    poly(g, T0, '#5a3a20');
    poly(
      g,
      [
        [-38, 8],
        [-17, -36],
        [-12, -96],
        [-18, -150],
        [-2, -150],
        [-3, -96],
        [-4, -36],
        [-6, 8],
      ],
      '#7c5630',
    );
    for (let i = 0; i < 26; i++) {
      const y = -R() * 145,
        x = (R() - 0.5) * 30;
      fio(
        g,
        [
          [x, y],
          [x + (R() - 0.5) * 5, y - 12 - R() * 14],
        ],
        [[2.2, R() < 0.5 ? '#2a180c' : '#a07a4a']],
      );
    }
    for (const [a, w] of [
      [-2.35, 17],
      [-0.8, 17],
      [-1.57, 20],
    ])
      gal(0, -140, a, 46, w);
    for (let i = 0; i < 420; i++) {
      const a = R() * TAU,
        d = Math.sqrt(R()),
        x = Math.cos(a) * d * 122,
        y = -212 + Math.sin(a) * d * 92,
        l = (-y - 212) / 92 - x / 300 + (R() - 0.5) * 0.7,
        q =
          l > 0.45
            ? ['#a8dc5a', '#c8f07a']
            : l > 0
              ? ['#4f9c3c', '#74bc4c']
              : l > -0.5
                ? ['#2a6e2e', '#3a8638']
                : ['#123c18', '#1c5224'];
      em(g, x, y, R() * TAU, 1, 1, () => {
        petala(g, 21, 9, '#0c2a10');
        petala(g, 19, 7.4, q[i % 2]);
      });
    }
    for (const q of [-1, 1]) {
      g.fillStyle = '#0c0602';
      g.beginPath();
      g.ellipse(q * 10, -84, 7.4, 5.4, q * 0.35, 0, TAU);
      g.fill();
      disc(g, q * 10, -83, 3, '#dcff7a');
    }
    poly(
      g,
      [
        [-13, -62],
        [-4, -67],
        [5, -66],
        [13, -61],
        [8, -50],
        [2, -56],
        [-3, -49],
        [-8, -55],
      ],
      '#0c0602',
    );
    return c;
  };
  Object.assign(SKFX, {
    /* ======================== LUZ ======================== */
    /* 1 · azagaia de alvorada: desce na diagonal e deixa penas */
    sl1: (s, t, c, hit) => {
      const V = 190,
        [x, y] = ecen(t),
        d = ecen(s)[0] < x ? -1 : 1,
        an = Math.atan2(150, -d * 86);
      f3(V, (g, k) => {
        const [X, Y] = ecen(t),
          u = ei(k),
          px = X + d * 86 * (1 - u),
          py = Y - 150 * (1 - u);
        comA(g, Math.min(1, k * 4), () =>
          em(g, px, py, an, 1, 1, () => {
            lum(g, LUZ4.meio(Z), -34, 0, 130, 36, 0.8);
            poly(
              g,
              [
                [8, 0],
                [-14, -8],
                [-10, 0],
                [-14, 8],
              ],
              ouro,
            );
            poly(
              g,
              [
                [6, 0],
                [-12, -5.6],
                [-9, 0],
                [-12, 5.6],
              ],
              '#fffbe0',
            );
            fio(
              g,
              [
                [-10, 0],
                [-84, 0],
              ],
              [
                [6, ouro],
                [3.6, ouro2],
                [1.4, '#fff'],
              ],
            );
            for (const q of [-1, 1]) em(g, -66, 0, Math.PI + q * 0.5, 1, 1, () => pena(g, 24));
          }),
        );
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(330, (g, k) => {
          clarao4(g, Z, X, Y, 24, k);
          comA(g, 1 - k, () => em(g, X, Y, 0, 1, 1, () => cruzP(g, 26 * eo(k))));
        });
        onda(X, Y + 16, 38, Z, { w: 5 });
        for (let i = 0; i < 4; i++) {
          const a = rnd(-2.8, -0.3),
            v = rnd(24, 52);
          f3(760, (g, k) =>
            em(
              g,
              X + Math.cos(a) * v * eo(k),
              Y + Math.sin(a) * v * eo(k) + 46 * k * k,
              Math.sin(k * 8 + i) * 0.9,
              1,
              1,
              () => pena(g, 15, 1 - k),
            ),
          );
        }
        hit && hit();
      }, V);
    },
    /* 2 · cálice dourado vira e derrama luz na sacerdotisa */
    sl2: (s, t, c, hit) => {
      f3(1250, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.12, 0.22),
          v = k < 0.25 ? 0 : k > 0.75 ? 1 : (k - 0.25) * 2,
          X = x + 32,
          Y = y - 74 - 6 * Math.sin(tm / 200);
        if (k > 0.3) {
          const h = Math.min(1, (k - 0.3) * 7),
            P0 = [],
            w = 9 * (1 - Math.max(0, k - 0.8) * 5);
          for (let i = 0; i <= 10; i++) {
            const u = (i / 10) * h;
            P0.push([X - 20 - 12 * u + Math.sin(tm / 60 + i) * 2 * u, Y + 8 + 78 * u * u + 8 * u]);
          }
          if (w > 0)
            fio(g, P0, [
              [w * 2.4, pz[1], 0.35],
              [w, ouro2, 0.9],
              [w * 0.5, '#fff'],
            ]);
          nucleo(g, Z, x, y, 34, 0.7 * a);
        }
        comA(g, a, () =>
          em(g, X, Y, -1.75 * eo(v), 1, 1, () => {
            g.fillStyle = ouro;
            g.beginPath();
            g.moveTo(-20, -22);
            g.bezierCurveTo(-19, 8, -6, 10, -4, 12);
            g.lineTo(-4, 22);
            g.lineTo(-13, 29);
            g.lineTo(13, 29);
            g.lineTo(4, 22);
            g.lineTo(4, 12);
            g.bezierCurveTo(6, 10, 19, 8, 20, -22);
            g.fill();
            g.fillStyle = ouro2;
            g.beginPath();
            g.moveTo(-17, -20);
            g.bezierCurveTo(-16, 6, -5, 7, 0, 8);
            g.bezierCurveTo(5, 7, 16, 6, 17, -20);
            g.fill();
            g.fillStyle = '#fff4c0';
            g.beginPath();
            g.moveTo(-13, -18);
            g.bezierCurveTo(-13, 0, -7, 4, -4, 5);
            g.lineTo(-7, -18);
            g.fill();
            oval(g, 0, -21, 19, 5.5, ouro);
            oval(g, 0, -21, 16, 3.8, '#fff');
            disc(g, 0, -4, 4, '#e0405a');
            disc(g, -1, -5, 1.6, '#fff');
          }),
        );
        glow3(X, Y, 44, pz[1], 0.5 * a);
      });
      setTimeout(() => {
        const [x, y] = efeet(s);
        onda(x, y, 58, Z);
        onda(x, y, 40, Z, { delay: 160 });
        mais(s, 9, ouro2);
        hit && hit();
      }, 430);
    },
    /* 3 · asas se fecham em volta e viram um manto de penas */
    sl3: (s, t, c, hit) => {
      hit && hit();
      f3(4200, (g, k, tm) => {
        const [x, y] = ecen(s),
          ab = tm < 420 ? mola3(tm / 420) : 1,
          fe = clamp01((tm - 420) / 300),
          a = env(k, 0.02, 0.12) * (tm > 1100 ? 0.62 : 1);
        comA(g, a, () => {
          for (const q of [-1, 1])
            for (let j = 0; j < 2; j++)
              for (let i = 0; i < 7; i++) {
                const z = (-1.35 + i * 0.3) * (1 - fe) + (0.35 + i * 0.16) * fe + 0.05 * Math.sin(tm / 240 + i),
                  L = (62 - i * 4 - j * 17) * ab * (1 - 0.25 * fe);
                em(g, x + q * (4 + 15 * fe), y - 16 + 3 * j, 0, q, 1, () => em(g, 0, 0, z, 1, 1, () => pena(g, L)));
              }
        });
        glow3(x, y, 66, pz[1], 0.32 * a);
      });
    },
    /* 4 · corredor de vitrais: arcos góticos acendem um atrás do outro */
    sl4: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy),
        n = 6,
        C = ['#ff6a8a', '#ffd45a', '#6ad8ff', '#a08aff', '#7af0a0', '#ff9a4a'];
      f3(
        760,
        (g, k, tm) => {
          const u = eo(Math.min(1, tm / 220)),
            f = k > 0.6 ? (1 - k) / 0.4 : 1;
          em(g, sx, sy + 14, a, 1, 1, () => {
            lum(g, LUZ4.feixe(Z), (D * u) / 2, 0, 46 * f, D * u, 0.9 * f, Math.PI / 2);
            comA(g, f, () =>
              fio(
                g,
                [
                  [0, 0],
                  [D * u, 0],
                ],
                [
                  [13, pz[1], 0.6],
                  [6, '#fff'],
                ],
              ),
            );
          });
        },
        { ground: 1 },
      );
      for (let i = 0; i < n; i++) {
        const q = (i + 1) / n,
          X = sx + Math.cos(a) * D * q,
          Y = sy + 18 + Math.sin(a) * D * q;
        f3(
          720,
          (g, k, tm) => {
            const h = 72 * mola3(k * 3),
              w = 17,
              f = k > 0.6 ? (1 - k) / 0.4 : 1;
            comA(g, f, () => {
              const arco = (m, b) => {
                g.beginPath();
                g.moveTo(X - w * m, Y + b);
                g.lineTo(X - w * m, Y - h * 0.55);
                g.quadraticCurveTo(X - w * m, Y - h * 0.85, X, Y - h - b);
                g.quadraticCurveTo(X + w * m, Y - h * 0.85, X + w * m, Y - h * 0.55);
                g.lineTo(X + w * m, Y + b);
              };
              g.fillStyle = ouro;
              arco(1.18, 3);
              g.fill();
              g.fillStyle = C[i];
              arco(1, 0);
              g.fill();
              g.save();
              arco(1, 0);
              g.clip();
              for (let j = 0; j < 7; j++) {
                g.fillStyle = C[(i + j + 1) % 6];
                g.globalAlpha *= 1;
                const yy = Y - (h * j) / 6;
                poly(
                  g,
                  [
                    [X - w, yy],
                    [X, yy - h * 0.1],
                    [X + w, yy],
                    [X, yy + h * 0.1],
                  ],
                  j % 2 ? C[(i + 2) % 6] : '#fff8e0',
                );
              }
              g.restore();
              g.strokeStyle = ouro2;
              g.lineWidth = 2;
              arco(1, 0);
              g.stroke();
              fio(
                g,
                [
                  [X, Y],
                  [X, Y - h],
                ],
                [[2, ouro]],
              );
            });
            soma(g, () =>
              comA(g, 0.5 * (1 - k), () => {
                g.fillStyle = C[i];
                g.beginPath();
                g.moveTo(X - w, Y);
                g.lineTo(X + w, Y);
                g.lineTo(X + w + 20, Y + 34);
                g.lineTo(X - w + 20, Y + 34);
                g.fill();
              }),
            );
            glow3(X, Y - h * 0.5, 44, C[i], 0.4 * (1 - k));
          },
          { delay: i * 46 },
        );
      }
      setTimeout(() => {
        if (s === P) shake(4);
        hit && hit();
      }, 220);
    },
    /* 5 · rosário: contas giram e acendem uma a uma */
    sl5: (s, t, c, hit, sk) => {
      hit && hit();
      f3(Math.min(8000, (sk && sk.dur) || 8000), (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.03, 0.08),
          n = 14,
          R = 36 * mola3(clamp01(tm / 420));
        for (const fr of [0, 1])
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + tm / 1500,
              X = x + Math.cos(z) * R,
              Y = y + 5 + Math.sin(z) * R * 0.4;
            if (Math.sin(z) > 0 != fr) continue;
            const on = Math.floor((tm / 1000) * 2) % n === i,
              w = z + TAU / n;
            comA(g, a * (fr ? 1 : 0.55), () => {
              fio(
                g,
                [
                  [X, Y],
                  [x + Math.cos(w) * R, y + 5 + Math.sin(w) * R * 0.4],
                ],
                [[2, ouro2]],
              );
              disc(g, X, Y, on ? 7 : 4.6, ouro);
              disc(g, X, Y, on ? 5.4 : 3.4, on ? '#fff' : ouro2);
              if (!i) em(g, X, Y + 13, 0, 1, 1, () => cruzP(g, 8, '#fff8d0', ouro));
            });
            if (on) glow3(X, Y, 26, pz[1], 0.8 * a);
          }
      });
      for (let i = 0; i < 7; i++) mais(s, 3, ouro2, { delay: 200 + i * 1000, life: 900 });
    },
    /* 6 · círculo de velas brancas queima em volta do alvo */
    sl6: (s, t, c, hit, sk) => {
      const n = 5;
      f3(260, (g, k) => {
        const [x, y] = ecen(s),
          [X, Y] = ecen(t);
        for (let i = 0; i < n; i++) {
          const [a, b] = bz([x, y - 10], [(x + X) / 2, Math.min(y, Y) - 60 - i * 9], [X, Y], k);
          em(g, a, b, 0, 1, 1, () => chama4(g, Z, 0, 8, 22, 8, k * 300, i / 5));
        }
      });
      setTimeout(() => {
        hit && hit();
        f3(((sk && sk.dur) || 6000) - 260, (g, k, tm, e) => {
          if (t.hp <= 0) {
            e.life = Math.min(e.life, e.t + 200);
            return;
          }
          const [x, y] = efeet(t),
            a = env(k, 0.03, 0.08);
          comA(g, a, () => {
            for (let i = 0; i < n; i++) {
              const z = (i / n) * TAU - tm / 1700,
                X = x + Math.cos(z) * 27,
                Y = y + Math.sin(z) * 12,
                h = 17 * (1 - k * 0.55) * mola3(clamp01((tm - i * 60) / 260));
              g.fillStyle = ouro;
              g.fillRect(X - 4.4, Y - h - 1, 8.8, h + 3);
              g.fillStyle = '#fffaf0';
              g.fillRect(X - 3.4, Y - h, 6.8, h + 1);
              g.fillStyle = '#e8d8b0';
              g.fillRect(X + 1, Y - h, 2.4, h + 1);
              chama4(g, Z, X, Y - h + 3, 25 + 4 * Math.sin(tm / 90 + i), 8, tm, i / n);
            }
            em(g, x, y, 0, 1, 0.45, () =>
              fio(g, poliN(5, 27, -tm / 1700), [
                [3, ouro2, 0.8],
                [1.2, '#fff'],
              ]),
            );
          });
          glow3(x, y - 20, 48, pz[1], 0.35 * a);
        });
      }, 260);
    },
    /* 7 · sino do céu: balança e a onda do som explode */
    sl7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 330,
        sino = (g, r) =>
          em(g, x, y - 128, r, 1, 1, () => {
            fio(
              g,
              [
                [0, -10],
                [0, 6],
              ],
              [
                [7, ouro],
                [4, ouro2],
              ],
            );
            g.fillStyle = ouro;
            g.beginPath();
            g.moveTo(-10, 4);
            g.bezierCurveTo(-30, 14, -25, 48, -43, 66);
            g.lineTo(43, 66);
            g.bezierCurveTo(25, 48, 30, 14, 10, 4);
            g.fill();
            g.fillStyle = ouro2;
            g.beginPath();
            g.moveTo(-8, 7);
            g.bezierCurveTo(-26, 17, -21, 48, -37, 62);
            g.lineTo(37, 62);
            g.bezierCurveTo(21, 48, 26, 17, 8, 7);
            g.fill();
            g.fillStyle = '#fff2b8';
            g.beginPath();
            g.moveTo(-7, 9);
            g.bezierCurveTo(-21, 20, -17, 48, -29, 60);
            g.lineTo(-14, 60);
            g.bezierCurveTo(-8, 44, -10, 20, -2, 9);
            g.fill();
            g.fillStyle = ouro;
            g.fillRect(-32, 48, 64, 3);
            g.fillRect(-22, 24, 44, 2.4);
            em(g, 0, 37, 0, 1, 1, () => cruzP(g, 9, '#fff', ouro));
            oval(g, 0, 65, 41, 8, ouro);
            oval(g, 0, 64, 35, 5.4, '#4a2c08');
            disc(g, -r * 60, 72, 8, ouro);
            disc(g, -r * 60 - 2, 70, 5, ouro2);
          });
      f3(1150, (g, k, tm) => {
        const a = env(k, 0.12, 0.25),
          r =
            tm < V
              ? -0.55 * eo(tm / V)
              : Math.cos((tm - V) / 95) * 0.5 * Math.exp(-(tm - V) / 420) * (tm < V + 40 ? ((tm - V) / 40) * 2 - 1 : 1);
        comA(g, a, () => sino(g, r));
        glow3(x, y - 90, 74, pz[1], 0.5 * a);
      });
      setTimeout(() => {
        for (let i = 0; i < 4; i++)
          f3(
            620,
            (g, k) => {
              const r = R * (0.25 + 1.05 * eo(k));
              comA(g, 1 - k, () => {
                for (const [w, q] of [
                  [12, pz[1]],
                  [6, '#fff'],
                ]) {
                  g.strokeStyle = q;
                  g.lineWidth = w * (1 - k);
                  g.beginPath();
                  for (let j = 0; j <= 60; j++) {
                    const z = (j / 60) * TAU,
                      m = r * (1 + 0.05 * Math.sin(z * 12 + i));
                    g[j ? 'lineTo' : 'moveTo'](x + Math.cos(z) * m, y + Math.sin(z) * m * 0.5);
                  }
                  g.stroke();
                }
              });
            },
            { ground: 1, delay: i * 95 },
          );
        f3(380, (g, k) => clarao4(g, Z, x, y - 20, 42, k));
        risco(x, y - 20, 14, Z, { v: 240 });
        if (s === P) shake(6);
        hit && hit();
      }, V + 50);
    },
    /* 8 · rosácea: janela redonda de vitral deitada no chão */
    sl8: (s, t, c, hit, sk) => {
      const R = sk.rad * T,
        C = ['#ff6a8a', '#ffd45a', '#6ad8ff', '#a08aff', '#7af0a0', '#ff9a4a'];
      if (!c.start) {
        const i = Math.floor(Math.random() * 12),
          z = (i / 12) * TAU,
          X = c.x + Math.cos(z) * R * 0.62,
          Y = c.y + Math.sin(z) * R * 0.31;
        f3(430, (g, k) => {
          const h = 88 * eo(Math.min(1, k * 2));
          comA(g, 1 - k, () =>
            soma(g, () => {
              g.fillStyle = C[i % 6];
              g.beginPath();
              g.moveTo(X - 11, Y);
              g.lineTo(X - 4, Y - h);
              g.lineTo(X + 4, Y - h);
              g.lineTo(X + 11, Y);
              g.fill();
              g.fillStyle = '#fff';
              g.fillRect(X - 2, Y - h, 4, h);
            }),
          );
        });
        hit && setTimeout(hit, 60);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const a = env(k, 0.06, 0.08),
            m = mola3(clamp01(tm / 420));
          em(g, c.x, c.y, 0, m, 0.5 * m, () =>
            em(g, 0, 0, tm / 5200, 1, 1, () =>
              comA(g, a, () => {
                disc(g, 0, 0, R * 1.06, ouro);
                for (let i = 0; i < 12; i++) {
                  const z = (i / 12) * TAU;
                  for (const [q, m] of [
                    [1, 0],
                    [0.55, 3],
                  ]) {
                    g.fillStyle = C[(i + m) % 6];
                    g.beginPath();
                    g.moveTo(0, 0);
                    g.arc(0, 0, R * q, z, z + TAU / 12 + 0.01);
                    g.fill();
                  }
                }
                for (let i = 0; i < 12; i++)
                  fio(
                    g,
                    [
                      [0, 0],
                      [Math.cos((i / 12) * TAU) * R, Math.sin((i / 12) * TAU) * R],
                    ],
                    [
                      [5, ouro],
                      [2, ouro2],
                    ],
                  );
                g.strokeStyle = ouro;
                g.lineWidth = 5;
                g.beginPath();
                g.arc(0, 0, R * 0.55, 0, TAU);
                g.stroke();
                for (const [n, r0, r1, o] of [
                  [12, 0.56, 0.95, 0],
                  [6, 0.22, 0.52, 0.26],
                ])
                  for (let i = 0; i < n; i++)
                    em(g, 0, 0, (i / n) * TAU + o, 1, 1, () => {
                      const L = R * (r1 - r0),
                        on = Math.floor(tm / 190) % n === i;
                      g.translate(R * r0, 0);
                      petala(g, L, L * (n > 6 ? 0.62 : 0.8), C[(i + n) % 6]);
                      petala(g, L * 0.8, L * (n > 6 ? 0.3 : 0.4), on ? '#fff' : 'rgba(255,255,255,.62)');
                      g.strokeStyle = ouro2;
                      g.lineWidth = 2;
                      g.beginPath();
                      g.moveTo(0, 0);
                      g.quadraticCurveTo(L * 0.45, -L * (n > 6 ? 0.34 : 0.5), L, 0);
                      g.quadraticCurveTo(L * 0.45, L * (n > 6 ? 0.34 : 0.5), 0, 0);
                      g.stroke();
                    });
                disc(g, 0, 0, R * 0.2, ouro2);
                disc(g, 0, 0, R * 0.16, '#fff8e0');
                cruzP(g, R * 0.1, ouro2, '#fff');
                g.strokeStyle = ouro2;
                g.lineWidth = 3;
                g.beginPath();
                g.arc(0, 0, R, 0, TAU);
                g.stroke();
              }),
            ),
          );
        },
        { ground: 1 },
      );
    },
    /* 9 · três auréolas descem e giram sobre a cabeça */
    sl9: (s, t, c, hit) => {
      hit && hit();
      f3(2200, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.06, 0.25);
        for (let i = 0; i < 3; i++) {
          const u = mola3(clamp01((tm - i * 150) / 420)),
            Y = y - 118 + (72 - i * 15) * u,
            R = (26 - i * 6) * u;
          comA(g, a, () => {
            em(g, x, Y, 0, 1, 0.34, () => {
              for (let j = 0; j < 12; j++)
                em(g, 0, 0, (j / 12) * TAU + (tm / 700) * (i % 2 ? -1 : 1), 1, 1, () =>
                  poly(
                    g,
                    [
                      [R * 1.1, -2.6],
                      [R * (j % 2 ? 1.36 : 1.62), 0],
                      [R * 1.1, 2.6],
                    ],
                    ouro2,
                  ),
                );
              for (const [w, q] of [
                [8, ouro],
                [5, ouro2],
                [2, '#fff'],
              ]) {
                g.strokeStyle = q;
                g.lineWidth = w;
                g.beginPath();
                g.arc(0, 0, R, 0, TAU);
                g.stroke();
              }
            });
          });
        }
        soma(g, () =>
          comA(g, 0.3 * a, () => {
            g.fillStyle = pz[1];
            g.beginPath();
            g.moveTo(x - 9, y - 64);
            g.lineTo(x + 9, y - 64);
            g.lineTo(x + 40, y + 24);
            g.lineTo(x - 40, y + 24);
            g.fill();
          }),
        );
        glow3(x, y - 50, 60, pz[1], 0.5 * a);
      });
      mais(s, 7, ouro2, { delay: 260 });
    },
    /* 10 · portões do céu se abrem e a luz cai */
    sl10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        Y = y - 150,
        V = 430;
      f3(V + 900, (g, k, tm) => {
        const a = env(k, 0.08, 0.25),
          ab = eo(clamp01((tm - 120) / 300)),
          W = 58,
          H = 104;
        em(g, x, Y, 0, 1, 1, () =>
          comA(g, a, () => {
            soma(g, () => {
              g.fillStyle = pz[2];
              g.globalAlpha *= 0.9 * ab;
              g.fillRect(-W, -H * 0.6, W * 2, H * 1.1);
            });
            for (const q of [-1, 1])
              em(g, q * W, 0, 0, q * (1 - 0.78 * ab), 1, () => {
                g.fillStyle = ouro;
                g.beginPath();
                g.moveTo(3, H * 0.5);
                g.lineTo(3, -H * 0.5);
                g.quadraticCurveTo(-W * 0.4, -H * 0.62, -W, -H * 0.82);
                g.lineTo(-W, H * 0.5);
                g.fill();
                for (let i = 0; i < 5; i++) {
                  const X = -6 - i * 12;
                  g.fillStyle = i % 2 ? '#fff2b8' : ouro2;
                  g.fillRect(X - 3, -H * (0.5 + i * 0.06), 6, H * (0.98 + i * 0.06));
                }
                g.fillStyle = ouro2;
                g.fillRect(-W, -6, W, 9);
                g.fillRect(-W, H * 0.32, W, 6);
              });
            for (const q of [-1, 1]) {
              g.fillStyle = ouro;
              g.fillRect(q * (W + 9) - 9, -H * 0.62, 18, H * 1.2);
              g.fillStyle = '#fff6d8';
              g.fillRect(q * (W + 9) - 6, -H * 0.6, 8, H * 1.14);
              disc(g, q * (W + 9), -H * 0.68, 11, ouro2);
              disc(g, q * (W + 9) - 3, -H * 0.71, 5, '#fff');
            }
          }),
        );
        glow3(x, Y, 130, pz[1], 0.6 * a);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(13);
        f3(900, (g, k, tm) => {
          const w = R * 0.72 * (k < 0.15 ? k / 0.15 : 1 - ei((k - 0.15) / 0.85)),
            f = 1 - ei(k);
          soma(g, () => {
            for (const [m, q, z] of [
              [1.3, pz[1], 0.35],
              [0.8, pz[2], 0.6],
              [0.4, '#fff', 0.9],
            ]) {
              g.globalAlpha = z * f;
              g.fillStyle = q;
              g.beginPath();
              g.moveTo(x - 34 * m, Y + 40);
              g.lineTo(x + 34 * m, Y + 40);
              g.lineTo(x + w * m, y + 6);
              g.quadraticCurveTo(x, y + 6 + w * 0.5 * m, x - w * m, y + 6);
              g.fill();
            }
          });
          for (let i = 0; i < 12; i++) {
            const u = (tm / 520 + hsh(i)) % 1;
            comA(g, f * (1 - u), () =>
              em(g, x + (hsh(i + 4) - 0.5) * R * 1.2, y - 130 * u, u * 5 + i, 1, 1, () => pena(g, 20)),
            );
          }
        });
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.2), Z, { delay: i * 110, w: 12, life: 640 });
        f3(
          1300,
          (g, k) =>
            em(g, x, y, 0, 1, 0.5, () =>
              comA(g, env(k, 0.06, 0.4), () => {
                for (let i = 0; i < 16; i++)
                  em(g, 0, 0, (i / 16) * TAU + k * 0.5, 1, 1, () =>
                    poly(
                      g,
                      [
                        [R * 0.4, -5],
                        [R * (i % 2 ? 0.9 : 1.15), 0],
                        [R * 0.4, 5],
                      ],
                      i % 2 ? ouro2 : '#fff',
                    ),
                  );
                fio(g, poliN(60, R * 0.4), [
                  [7, ouro2],
                  [3, '#fff'],
                ]);
              }),
            ),
          { ground: 1 },
        );
        risco(x, y - 16, 18, Z, { v: 320 });
      }, V);
    },

    /* ======================== NATUREZA ======================== */
    /* 1 · chicote: a vinha estala em S e volta */
    sn1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = 300;
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = k < 0.5 ? eo(k * 2) : 1 - ei((k - 0.5) * 2),
          P0 = [],
          w = Math.sin(k * 7) * 34;
        for (let i = 0; i <= 18; i++) {
          const q = (i / 18) * u,
            o = Math.sin(q * 5.4 - k * 5) * w * Math.sin(q * Math.PI * 0.9);
          P0.push([r.x + (X - r.x) * q - Math.sin(r.a) * o, r.y + (Y - r.y) * q + Math.cos(r.a) * o]);
        }
        cipo(g, P0, 9);
        for (let i = 3; i < P0.length; i += 3) {
          const a = Math.atan2(P0[i][1] - P0[i - 1][1], P0[i][0] - P0[i - 1][0]);
          em(g, ...P0[i], a + (i % 2 ? 0.9 : -0.9), 1, 1, () => folhaN(g, 17));
        }
        em(g, ...P0[P0.length - 1], r.a, 1, 1, () => {
          poly(
            g,
            [
              [17, 0],
              [-4, -8],
              [-4, 8],
            ],
            '#12240e',
          );
          poly(
            g,
            [
              [14, 0],
              [-3, -6],
              [-3, 6],
            ],
            '#e0508a',
          );
        });
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        eCut(X, Y, 34, r.a - 1.4, 2.8, N, { w: 12 });
        lascas(X, Y, 7, (g, z) => folhaN(g, z * 2), { v: 140, s: 7, g: 160, life: 620 });
        hit && hit();
      }, V * 0.45);
    },
    /* 2 · roseira cresce no alvo e fica espetando */
    sn2: (s, t, c, hit, sk) => {
      f3(
        200,
        (g, k) => {
          const [x, y] = efeet(s),
            [X, Y] = efeet(t),
            P0 = [];
          for (let i = 0; i <= 12; i++) {
            const u = (i / 12) * k;
            P0.push([x + (X - x) * u, y + (Y - y) * u + Math.sin(u * 16) * 6]);
          }
          cipo(g, P0, 6);
        },
        { ground: 1 },
      );
      setTimeout(() => {
        hit && hit();
        f3(((sk && sk.dur) || 8000) - 200, (g, k, tm, e) => {
          if (t.hp <= 0) {
            e.life = Math.min(e.life, e.t + 260);
            return;
          }
          const [x, y] = efeet(t),
            u = eo(clamp01(tm / 600)),
            a = env(k, 0.01, 0.06);
          comA(g, a, () => {
            for (let j = 0; j < 3; j++) {
              const P0 = [],
                n = 20;
              for (let i = 0; i <= n * u; i++) {
                const q = i / n,
                  z = q * 7 + j * 2.1 + Math.sin(tm / 700) * 0.08;
                P0.push([x + Math.cos(z) * (25 - q * 8), y + 4 - q * 52 + Math.sin(z) * (11 - q * 4)]);
              }
              if (P0.length < 2) continue;
              cipo(g, P0, 5.4);
              for (let i = 2; i < P0.length; i += 3) {
                const [X, Y] = P0[i],
                  q = i % 2 ? 1 : -1;
                poly(
                  g,
                  [
                    [X - 2, Y],
                    [X + q * 8, Y - 7],
                    [X + 3, Y + 2],
                  ],
                  '#d8f0a8',
                );
              }
              if (u >= 1)
                for (const i of [7, 15, 20])
                  if (P0[i])
                    em(g, ...P0[i], j + i, 1, 1, () => {
                      const R =
                        (i === 20 ? 10 : 7.5) *
                        mola3(clamp01((tm - 600 - i * 20) / 300)) *
                        (1 + 0.06 * Math.sin(tm / 200 + i));
                      for (const [m, q] of [
                        [1.15, '#4a0a20'],
                        [1, '#c0204a'],
                        [0.72, '#f04a78'],
                        [0.4, '#ffb0c8'],
                      ]) {
                        g.fillStyle = q;
                        g.beginPath();
                        for (let z = 0; z <= 10; z++) {
                          const w = (z / 10) * TAU,
                            r = R * m * (1 + 0.13 * Math.sin(w * 5));
                          g[z ? 'lineTo' : 'moveTo'](Math.cos(w) * r, Math.sin(w) * r);
                        }
                        g.fill();
                      }
                    });
            }
          });
        });
      }, 200);
    },
    /* 3 · broto cresce aos pés e as folhas sobem em espiral */
    sn3: (s, t, c, hit, sk) => {
      hit && hit();
      f3((sk && sk.dur) || 8000, (g, k, tm) => {
        const [x, y] = efeet(s),
          a = env(k, 0.02, 0.07),
          n = 9;
        for (let i = 0; i < n; i++) {
          const u = (tm / 2100 + i / n) % 1,
            z = u * 8 + i,
            R = 31 * (1 - u * 0.45);
          comA(g, a * Math.min(1, u * 5, (1 - u) * 4), () =>
            em(g, x + Math.cos(z) * R, y - 74 * u + Math.sin(z) * R * 0.36, z + 1.6, 1, 1, () =>
              folhaN(g, 13 + 4 * hsh(i), pn[1], i % 3 ? pn[2] : '#ffe08a'),
            ),
          );
        }
        const m = mola3(clamp01(tm / 600));
        comA(g, a, () => {
          for (const q of [-1, 1]) {
            fio(
              g,
              [
                [x + q * 24, y + 4],
                [x + q * 24, y + 4 - 14 * m],
              ],
              [
                [4, '#12240e'],
                [2.4, pn[2]],
              ],
            );
            for (const w of [-1, 1]) em(g, x + q * 24, y + 4 - 13 * m, -1.57 + w * 0.8, m, m, () => folhaN(g, 13));
          }
        });
      });
    },
    /* 4 · casca: troncos sobem e se fecham como armadura */
    sn4: (s, t, c, hit) => {
      hit && hit();
      f3(4400, (g, k, tm) => {
        const [x, y] = efeet(s),
          a = env(k, 0.02, 0.12) * (tm > 1300 ? 0.66 : 1);
        for (const fr of [0, 1])
          for (let i = 0; i < 8; i++) {
            const z = (i / 8) * TAU + 0.2,
              X = x + Math.cos(z) * 27,
              Y = y + 2 + Math.sin(z) * 12,
              u = mola3(clamp01((tm - i * 45) / 340)),
              h = (44 + 9 * hsh(i)) * u;
            if (Math.sin(z) > 0 != fr || u <= 0) continue;
            comA(g, a * (fr ? 0.9 : 1), () => {
              const w = 9;
              g.fillStyle = '#24160c';
              g.beginPath();
              g.moveTo(X - w - 2, Y + 2);
              g.quadraticCurveTo(X - w, Y - h * 0.6, X + Math.cos(z) * -4 - 5, Y - h - 2);
              g.lineTo(X + Math.cos(z) * -4 + 6, Y - h * 0.92);
              g.quadraticCurveTo(X + w + 1, Y - h * 0.5, X + w + 2, Y + 2);
              g.fill();
              g.fillStyle = '#7a5230';
              g.beginPath();
              g.moveTo(X - w, Y);
              g.quadraticCurveTo(X - w + 2, Y - h * 0.6, X - Math.cos(z) * 4 - 3, Y - h + 2);
              g.lineTo(X - Math.cos(z) * 4 + 4, Y - h * 0.9);
              g.quadraticCurveTo(X + w - 1, Y - h * 0.5, X + w, Y);
              g.fill();
              fio(
                g,
                [
                  [X - 4, Y - 3],
                  [X - 3, Y - h * 0.4],
                  [X - 5, Y - h * 0.7],
                ],
                [[2, '#a87a48']],
              );
              fio(
                g,
                [
                  [X + 3, Y - 6],
                  [X + 2, Y - h * 0.5],
                  [X, Y - h * 0.8],
                ],
                [[1.8, '#3a2414']],
              );
              if (i % 2)
                em(g, X - Math.cos(z) * 4, Y - h, -1.2 + hsh(i), 1, 1, () => {
                  folhaN(g, 15 * u);
                  g.rotate(-1.1);
                  folhaN(g, 12 * u);
                });
            });
          }
        glow3(x, y - 20, 58, pn[1], 0.22 * a);
      });
    },
    /* 5 · primavera: flores abrem em ondas e borboletas sobem */
    sn5: (s, t, c, hit) => {
      const [x, y] = efeet(s),
        C = [
          ['#e05a9a', '#ffc0dc'],
          ['#e8a030', '#fff0a8'],
          ['#7a6ae0', '#d0c8ff'],
          ['#e8f0f8', '#ffffff'],
        ],
        L = Array.from({ length: nq(20) }, (_, i) => {
          const d = Math.sqrt((i + 1) / 20) * 66,
            a = i * 2.4;
          return [Math.cos(a) * d, Math.sin(a) * d * 0.5, rnd(9, 14), i % 4, d * 4.4];
        }).sort((a, b) => a[1] - b[1]);
      f3(1700, (g, k, tm) => {
        for (const [dx, dy, r, q, d] of L) {
          const u = mola3(clamp01((tm - d) / 300));
          if (u > 0)
            comA(g, env(k, 0.01, 0.25), () => {
              fio(
                g,
                [
                  [x + dx, y + dy + 3],
                  [x + dx, y + dy - 9 * u],
                ],
                [
                  [3, '#1d4d27'],
                  [1.6, pn[2]],
                ],
              );
              em(g, x + dx, y + dy - 11 * u, d + tm / 2600, u, u * 0.72, () => flor(g, r, 6, ...C[q]));
            });
        }
      });
      for (let i = 0; i < 6; i++) {
        const z = i * 1.05,
          q = C[i % 3];
        f3(
          1500,
          (g, k, tm) => {
            const b = 0.35 + 0.65 * Math.abs(Math.sin(tm / 55 + i));
            comA(g, env(k, 0.1, 0.3), () =>
              em(
                g,
                x + Math.cos(z + k * 3) * (24 + 34 * k),
                y - 14 - 88 * k + Math.sin(tm / 160 + i) * 8,
                Math.sin(z + k * 3) * 0.4,
                1,
                1,
                () => {
                  for (const w of [-1, 1])
                    em(g, 0, 0, 0, w * b, 1, () => {
                      g.fillStyle = '#241030';
                      g.beginPath();
                      g.ellipse(7, -4, 8.6, 7, -0.4, 0, TAU);
                      g.fill();
                      g.fillStyle = q[0];
                      g.beginPath();
                      g.ellipse(7, -4, 7, 5.6, -0.4, 0, TAU);
                      g.ellipse(5, 5, 4.6, 4, 0.5, 0, TAU);
                      g.fill();
                      g.fillStyle = q[1];
                      g.beginPath();
                      g.ellipse(8, -4, 3.4, 2.6, -0.4, 0, TAU);
                      g.fill();
                    });
                  fio(
                    g,
                    [
                      [0, -6],
                      [0, 6],
                    ],
                    [[2.4, '#241030']],
                  );
                },
              ),
            );
          },
          { delay: i * 70 },
        );
      }
      mais(s, 6, pn[1], { delay: 200 });
      setTimeout(() => hit && hit(), 220);
    },
    /* 6 · libélulas: um cardume luminoso cruza a área em oito */
    sn6: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (!c.start) {
        const a = Math.random() * 6;
        for (let i = 0; i < 3; i++)
          f3(
            230,
            (g, k) => {
              const z = a + i * 2.1,
                X = c.x + Math.cos(z) * R * (1 - 2 * k) * 0.8,
                Y = c.y - 24 + Math.sin(z) * R * 0.4 * (1 - 2 * k);
              comA(g, bump(k), () =>
                fio(
                  g,
                  [
                    [X - Math.cos(z) * 24, Y - Math.sin(z) * 12],
                    [X, Y],
                  ],
                  [
                    [6, pn[1]],
                    [2.6, '#ffffd8'],
                  ],
                ),
              );
            },
            { delay: i * 60 },
          );
        hit && setTimeout(hit, 100);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const a = env(k, 0.1, 0.12);
          comA(g, a, () => {
            em(g, c.x, c.y, 0, 1, 0.5, () => {
              g.fillStyle = hexA(pn[1], 0.16);
              g.beginPath();
              g.arc(0, 0, R, 0, TAU);
              g.fill();
              for (let i = 0; i < 10; i++)
                em(g, 0, 0, (i / 10) * TAU, 1, 1, () => {
                  g.translate(R, 0);
                  g.rotate(1.2);
                  folhaN(g, 17);
                });
            });
          });
        },
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.1, 0.12),
          n = nq(11);
        for (let i = 0; i < n; i++) {
          const z = tm / 520 + i * 0.58,
            m = 0.55 + 0.45 * hsh(i),
            X = c.x + Math.sin(z) * R * 0.95 * m,
            Y = c.y - 30 - 18 * hsh(i + 5) + Math.sin(z * 2) * R * 0.34 * m,
            an = Math.atan2(Math.cos(z * 2) * 0.7, Math.cos(z));
          comA(g, a, () =>
            em(g, X, Y, an, 1.25, 1.25, () => {
              const b = 0.5 + 0.5 * Math.abs(Math.sin(tm / 22 + i));
              for (const w of [-1, 1])
                for (const o of [2, -3]) {
                  g.fillStyle = hexA('#d8fff0', 0.75);
                  g.beginPath();
                  g.ellipse(o, w * 7 * b, 2.6, 7.6 * b, w * 0.2, 0, TAU);
                  g.fill();
                }
              fio(
                g,
                [
                  [7, 0],
                  [-13, 0],
                ],
                [
                  [4, '#12402a'],
                  [2.4, i % 3 ? '#5ae0a0' : '#ffe06a'],
                ],
              );
              disc(g, 7, 0, 2.8, '#fff');
            }),
          );
          if (i % 3 === 0) glow3(X, Y, 18, pn[2], 0.6 * a);
        }
      });
    },
    /* 7 · mão de raízes sai da terra e agarra */
    sn7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 260;
      f3(
        V,
        (g, k, tm) => {
          const w = R * 0.75 * eo(k);
          oval(g, x, y, w, w * 0.5, 'rgba(30,18,8,.75)');
          for (let i = 0; i < 7; i++) {
            const a = i * 0.9;
            fio(
              g,
              [
                [x, y],
                [x + Math.cos(a) * w * 1.1, y + Math.sin(a) * w * 0.55],
              ],
              [
                [5, '#24160c'],
                [2, '#7a5230'],
              ],
            );
          }
        },
        { ground: 1 },
      );
      f3(V + 760, (g, k, tm) => {
        if (tm < V * 0.6) return;
        const u = mola3(clamp01((tm - V * 0.6) / 300)),
          fe = eo(clamp01((tm - V - 60) / 190)),
          dn = clamp01((tm - V - 480) / 280),
          h = 86 * u * (1 - dn * 0.9);
        g.save();
        g.beginPath();
        g.rect(x - 160, y - 260, 320, 266);
        g.clip();
        comA(g, 1 - dn * dn, () => {
          fio(
            g,
            [
              [x, y + 16],
              [x - 3, y - h * 0.45],
            ],
            [
              [50, '#24160c'],
              [42, '#6a4626'],
              [15, '#94683a'],
            ],
          );
          for (let i = 0; i < 5; i++) {
            const o = (i - 2) / 2,
              bx = x + o * 21,
              by = y - h * (0.45 + 0.04 * (2 - Math.abs(i - 2))),
              k1 = [bx + o * 24, by - h * 0.42],
              k2 = [bx + o * (30 - 42 * fe), by - h * (0.86 - 0.34 * fe)];
            const P0 = [];
            for (let j = 0; j <= 8; j++) P0.push(bz([bx, by + 8], k1, k2, j / 8));
            fio(g, P0, [
              [18, '#24160c'],
              [14, '#6a4626'],
              [5, '#a87a48'],
            ]);
            em(g, ...k2, Math.atan2(k2[1] - k1[1], k2[0] - k1[0]), 1, 1, () =>
              poly(
                g,
                [
                  [17, 0],
                  [-3, -7],
                  [-3, 7],
                ],
                '#24160c',
              ),
            );
            if (i % 2) em(g, ...P0[4], -1.2 + o, 1, 1, () => folhaN(g, 17));
          }
        });
        g.restore();
      });
      setTimeout(() => {
        lascas(x, y - 6, 12, (g, z, i) => (i % 3 ? disc(g, 0, 0, z * 0.7, '#5a3c1e') : folhaN(g, z * 2)), {
          v: 170,
          up: 120,
          s: 8,
        });
        eCrack(x, y, R, 'terra');
        onda(x, y, R * 1.1, N);
        if (s === P) shake(6);
        hit && hit();
      }, V);
    },
    /* 8 · teia de raízes se espalha em galhos e solta cogumelos */
    sn8: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        G0 = [];
      for (let i = 0; i < 7; i++) {
        let a = (i / 7) * TAU + rnd(-0.2, 0.2),
          X = 0,
          Y = 0;
        const P0 = [[0, 0]];
        for (let j = 0; j < 7; j++) {
          a += rnd(-0.42, 0.42);
          X += (Math.cos(a) * R) / 6.2;
          Y += (Math.sin(a) * R) / 6.2;
          P0.push([X, Y]);
          if (j > 1 && j < 6 && Math.random() < 0.6) {
            const b = a + (Math.random() < 0.5 ? 1 : -1) * 0.9;
            G0.push([
              [
                [X, Y],
                [X + Math.cos(b) * R * 0.16, Y + Math.sin(b) * R * 0.16],
                [X + Math.cos(b + 0.4) * R * 0.28, Y + Math.sin(b + 0.4) * R * 0.28],
              ],
              0.5 + j * 0.07,
              4,
            ]);
          }
        }
        G0.push([P0, 0, 9]);
      }
      f3(
        1500,
        (g, k, tm) => {
          const u = eo(Math.min(1, tm / 380)),
            a = env(k, 0.02, 0.3);
          comA(g, a, () => {
            for (const [P0, d, w] of G0) {
              const q = clamp01((u - d) / (1 - d));
              if (q <= 0) continue;
              const n = Math.max(2, Math.ceil(P0.length * q));
              const L = P0.slice(0, n).map(([X, Y]) => [x + X, y + Y * 0.5]);
              fio(
                g,
                L.map(([X, Y]) => [X, Y + 3]),
                [[w + 3, 'rgba(0,0,0,.35)']],
              );
              fio(g, L, [
                [w + 2.4, '#24160c'],
                [w, '#6a4626'],
                [w * 0.4, '#a8d060'],
              ]);
            }
          });
        },
        { ground: 1 },
      );
      f3(
        1300,
        (g, k, tm) => {
          for (let i = 0; i < 9; i++) {
            const a = i * 2.4,
              d = R * (0.35 + 0.6 * hsh(i)),
              m = mola3(clamp01((tm - i * 35) / 260)) * (1 + 0.3 * hsh(i + 3)),
              X = x + Math.cos(a) * d,
              Y = y + Math.sin(a) * d * 0.5;
            if (m > 0)
              comA(g, env(k, 0.01, 0.3), () => {
                const P0 = [];
                for (let j = 0; j <= 9; j++) {
                  const q = j / 9;
                  P0.push([X + Math.sin(q * 5 + i) * 9 * q, Y - 46 * m * q + 18 * m * Math.max(0, q - 0.7)]);
                }
                cipo(g, P0, 6);
                em(g, ...P0[9], 1 + i, 1, 1, () => folhaN(g, 13));
              });
          }
        },
        { delay: 200 },
      );
      setTimeout(() => {
        lascas(x, y - 4, 9, (g, z) => folhaN(g, z * 2), { v: 130, up: 90, g: 220 });
        if (s === P) shake(4);
        hit && hit();
      }, 270);
    },
    /* 9 · roda de cogumelos soltando esporos */
    sn9: (s, t, c, hit, sk) => {
      const R = sk.rad * T,
        C = ['#3ad0c0', '#c05ae0', '#e8a030'];
      if (!c.start) {
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * TAU,
            X = c.x + Math.cos(a) * R * 0.8,
            Y = c.y - 20 + Math.sin(a) * R * 0.4,
            L = Array.from({ length: nq(7) }, () => [rnd(-24, 24), rnd(-46, -10), rnd(2, 4.6)]);
          f3(700, (g, k) => {
            for (const [dx, dy, r] of L)
              comA(g, 1 - k, () => {
                disc(g, X + dx * eo(k), Y + dy * eo(k), r + 1.4, C[i]);
                disc(g, X + dx * eo(k), Y + dy * eo(k), r * 0.6, '#fff');
              });
          });
        }
        hit && setTimeout(hit, 80);
        return;
      }
      const n = 9;
      f3(
        sk.dur,
        (g, k) =>
          comA(g, env(k, 0.06, 0.08), () => {
            oval(g, c.x, c.y, R, R * 0.5, hexA(pn[0], 0.5));
            oval(g, c.x, c.y, R * 0.8, R * 0.4, hexA(pn[2], 0.22), 9);
          }),
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.02, 0.06);
        for (let i = 0; i < n; i++) {
          const z = (i / n) * TAU - 1.57,
            X = c.x + Math.cos(z) * R * 0.92,
            Y = c.y + Math.sin(z) * R * 0.46,
            m = mola3(clamp01((tm - i * 55) / 320)) * (0.85 + 0.4 * hsh(i)),
            b = 1 + 0.07 * Math.sin(tm / 170 + i * 2),
            q = C[i % 3];
          if (m > 0) {
            comA(g, a, () =>
              em(g, X, Y, 0, m * 0.82, m * 0.82, () => {
                g.fillStyle = '#3a2c1c';
                g.fillRect(-5, -20, 10, 22);
                g.fillStyle = '#f0e4c8';
                g.fillRect(-3.8, -20, 7.6, 21);
                g.fillStyle = '#1c1024';
                g.beginPath();
                g.ellipse(0, -18, 18 * b, 15, 0, Math.PI, TAU);
                g.quadraticCurveTo(0, -11, -18 * b, -18);
                g.fill();
                g.fillStyle = q;
                g.beginPath();
                g.ellipse(0, -19, 16 * b, 12.6, 0, Math.PI, TAU);
                g.quadraticCurveTo(0, -14, -16 * b, -19);
                g.fill();
                for (const [u, v, r] of [
                  [-7, -24, 2.6],
                  [2, -27, 3.2],
                  [9, -22, 2],
                ])
                  disc(g, u * b, v, r, '#fff');
              }),
            );
            glow3(X, Y - 20 * m, 30, q, (0.35 + 0.15 * Math.sin(tm / 170 + i * 2)) * a);
          }
        }
      });
    },
    /* 10 · três árvores ancestrais nascem e tombam juntas no centro */
    sn10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 520,
        arv = (g, X, Y, h, r) =>
          em(g, X, Y, r, 1, 1, () => {
            const im = arvAnc(),
              H = h * 1.55,
              W = (H * im.width) / im.height;
            g.imageSmoothingEnabled = true;
            g.drawImage(im, -W / 2, -H * 0.97, W, H);
          });
      const L = [
        [-1, 0.34],
        [1, 0.34],
        [0, -0.62],
      ].map(([q, w]) => [x + q * R * 0.92, y + w * R * 0.5 + 10, q]);
      f3(V + 880, (g, k, tm) => {
        const up = mola3(clamp01(tm / 400)),
          ca = ei(clamp01((tm - 380) / (V - 380))),
          f = tm > V + 480 ? 1 - (tm - V - 480) / 400 : 1;
        comA(g, f, () => {
          for (const [X, Y, q] of [...L].sort((a, b) => a[1] - b[1]))
            arv(g, X, Y, 132 * up * (q ? 1 : 1 - 0.3 * ca), q ? -q * 1.12 * ca : 0.06 * Math.sin(tm / 60) * ca);
        });
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(16);
        eCrack(x, y, R * 1.1, 'terra', { life: 2200 });
        for (let i = 0; i < 2; i++) onda(x, y, R * (1.1 + i * 0.25), N, { delay: i * 110, w: 13, life: 620 });
        ePuffs(x, y, 12, R * 0.8, '#4a3a22', '#8a744a', { up: 26, life: 900 });
        lascas(
          x,
          y - 20,
          24,
          (g, z, i) =>
            i % 3
              ? folhaN(g, z * 2.2)
              : poly(
                  g,
                  [
                    [-z, -z * 0.3],
                    [z, -z * 0.5],
                    [z * 0.8, z * 0.4],
                    [-z, z * 0.3],
                  ],
                  '#7a5230',
                ),
          { v: 330, up: 180, s: 9, life: 1000 },
        );
      }, V);
    },

    /* ======================== LUA ======================== */
    /* 1 · uma lua pequena abre em cima do alvo e pinga um feixe */
    su1: (s, t, c, hit) => {
      f3(520, (g, k, tm) => {
        const [x, y] = ecen(t),
          m = mola3(k * 3),
          f = k > 0.6 ? (1 - k) / 0.4 : 1;
        comA(g, f, () => {
          em(g, x, y - 96, -0.5 + k * 0.8, 1, 1, () => crescente(g, 23 * m));
          if (tm > 130) {
            const w = 13 * (1 - (tm - 130) / 390);
            soma(g, () => {
              g.fillStyle = pu[1];
              g.globalAlpha *= 0.6;
              g.beginPath();
              g.moveTo(x - w * 0.5, y - 80);
              g.lineTo(x + w * 0.5, y - 80);
              g.lineTo(x + w * 1.7, y + 16);
              g.lineTo(x - w * 1.7, y + 16);
              g.fill();
              g.globalAlpha /= 0.6;
              g.fillStyle = '#fff';
              g.fillRect(x - w * 0.35, y - 82, w * 0.7, 98);
            });
          }
        });
        glow3(x, y - 96, 44, pu[1], 0.7 * f);
      });
      setTimeout(() => {
        const [x, y] = ecen(t);
        onda(x, y + 16, 40, U, { w: 6 });
        f3(320, (g, k) => clarao4(g, U, x, y, 20, k));
        hit && hit();
      }, 160);
    },
    /* 2 · crescentes que vão girando e voltam para a mão */
    su2: (s, t, c, hit) => {
      const r = rumo(s, t),
        o = rnd(40, 78) * (Math.random() < 0.5 ? -1 : 1),
        V = Math.max(200, r.D / 0.5),
        tr = [];
      f3(V * 2, (g, k, tm) => {
        const A1 = ecen(s),
          B = ecen(t),
          u = k < 0.5 ? k * 2 : 2 - k * 2,
          q = k < 0.5 ? 1 : -1,
          m = [(A1[0] + B[0]) / 2 - Math.sin(r.a) * o * q, (A1[1] + B[1]) / 2 + Math.cos(r.a) * o * q],
          [x, y] = bz(A1, m, B, u);
        tr.push([x, y]);
        if (tr.length > 15) tr.shift();
        comA(g, k > 0.85 ? (1 - k) * 6 : 1, () => {
          fio(g, tr, [
            [15, pu[1], 0.3],
            [6, pu[2], 0.6],
            [2, '#fff', 0.9],
          ]);
          em(g, x, y, tm / 38, 1, 1, () => crescente(g, 19));
        });
        glow3(x, y, 36, pu[1], 0.5);
      });
      setTimeout(() => {
        const [x, y] = ecen(t);
        eCut(x, y, 32, r.a - 1.5, 3, U, { w: 11 });
        risco(x, y, 7, U, { ang: r.a, ab: 0.8, v: 200 });
        hit && hit();
      }, V);
    },
    /* 3 · estrelas pingam, quicam e ligam faíscas no chão */
    su3: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (c.start) {
        f3(
          sk.dur,
          (g, k, tm) =>
            comA(g, env(k, 0.1, 0.15), () =>
              em(g, c.x, c.y, 0, 1, 0.5, () => {
                g.fillStyle = 'rgba(14,16,60,.5)';
                g.beginPath();
                g.arc(0, 0, R, 0, TAU);
                g.fill();
                fio(g, poliN(50, R), [
                  [3, pu[1]],
                  [1.2, '#fff'],
                ]);
                for (let i = 0; i < 12; i++) {
                  const a = i * 2.4,
                    d = R * Math.sqrt((i + 0.5) / 12) * 0.92;
                  comA(g, 0.4 + 0.6 * Math.abs(Math.sin(tm / 260 + i)), () =>
                    em(g, Math.cos(a) * d, Math.sin(a) * d, 0, 1, 1.6, () => poly(g, estrelaP(4, 8, 2), '#fff')),
                  );
                }
              }),
            ),
          { ground: 1 },
        );
        return;
      }
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * TAU,
          d = Math.sqrt(Math.random()) * R * 0.85,
          X = c.x + Math.cos(a) * d,
          Y = c.y + Math.sin(a) * d * 0.5,
          q = i % 2 ? 1 : -1;
        f3(
          620,
          (g, k, tm) => {
            const u = Math.min(1, k * 2.4);
            let x = X,
              y = Y - 190 * (1 - u * u);
            if (u >= 1) {
              const w = (k - 0.417) / 0.583;
              x = X + q * 30 * w;
              y = Y - 34 * Math.sin(w * Math.PI);
            }
            comA(g, k > 0.85 ? (1 - k) * 6.6 : 1, () => {
              if (u < 1)
                fio(
                  g,
                  [
                    [X, y - 74 * u],
                    [X, y],
                  ],
                  [
                    [8, pu[1], 0.4],
                    [3, pu[2]],
                    [1.2, '#fff'],
                  ],
                );
              em(g, x, y - 5, (tm / 90) * q, 1, 1, () => {
                poly(g, estrelaP(5, 15, 6.4), pu[1]);
                poly(g, estrelaP(5, 11.6, 5), '#fff');
              });
            });
            glow3(x, y, 24, pu[1], 0.6);
          },
          { delay: i * 80 },
        );
        setTimeout(() => onda(X, Y, 26, U, { w: 5, life: 300 }), 260 + i * 80);
      }
      hit && setTimeout(hit, 260);
    },
    /* 4 · véu de seda prateada ondula em volta */
    su4: (s, t, c, hit) => {
      hit && hit();
      f3(4600, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.04, 0.12),
          m = eo(clamp01(tm / 500));
        for (const fr of [0, 1])
          for (let j = 0; j < 2; j++) {
            const n = 26,
              h = 40 * m,
              L = [],
              M = [];
            for (let i = 0; i <= n; i++) {
              const z = (fr ? 0 : Math.PI) + (i / n) * Math.PI,
                on = Math.sin(z * 4 + tm / 230 + j * 1.6) * 4,
                R = 35 + j * 6 + on * 0.7,
                X = x + Math.cos(z) * R,
                Y = y + 8 + Math.sin(z) * R * 0.36;
              L.push([X, Y + 10 + on]);
              M.push([X * 0.985 + x * 0.015, Y - h + Math.sin(z * 3 - tm / 300 + j) * 5]);
            }
            comA(g, a * (fr ? 0.5 : 0.42) * (j ? 0.7 : 1), () => {
              const q = g.createLinearGradient(0, y - 40, 0, y + 30);
              q.addColorStop(0, hexA(pu[3], 0.95));
              q.addColorStop(0.5, hexA(pu[2], 0.6));
              q.addColorStop(1, hexA(pu[1], 0.85));
              poly(g, [...L, ...[...M].reverse()], q);
            });
            comA(g, a * 0.9, () => {
              fio(g, L, [
                [2.6, pu[1]],
                [1.1, '#fff'],
              ]);
              fio(g, M, [[1.6, '#fff']]);
            });
          }
        for (let i = 0; i < 5; i++) {
          const z = tm / 800 + i * 1.26;
          comA(g, a * Math.abs(Math.sin(tm / 200 + i)), () =>
            em(g, x + Math.cos(z) * 38, y - 8 + Math.sin(z) * 14, 0, 1, 1, () => poly(g, estrelaP(4, 7, 1.8), '#fff')),
          );
        }
        glow3(x, y, 60, pu[1], 0.25 * a);
      });
    },
    /* 5 · estrela de cinco pontas entra girando, crava e abre em leque */
    su5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 300,
        tr = [];
      f3(V, (g, k, tm) => {
        const u = k * k,
          X = x - 190 * (1 - u),
          Y = y - 12 - 230 * (1 - u);
        tr.push([X, Y]);
        if (tr.length > 14) tr.shift();
        fio(g, tr, [
          [34, pu[1], 0.25],
          [18, pu[2], 0.4],
          [6, '#fff', 0.8],
        ]);
        em(g, X, Y, tm / 60, 1, 1, () => {
          poly(g, estrelaP(5, 37, 16), pu[0]);
          poly(g, estrelaP(5, 33, 14), pu[1]);
          poly(g, estrelaP(5, 26, 11), pu[2]);
          poly(g, estrelaP(5, 16, 7), '#fff');
        });
        glow3(X, Y, 66, pu[1], 0.8);
      });
      setTimeout(() => {
        f3(760, (g, k) => {
          const e = eo(k);
          for (let i = 0; i < 5; i++)
            for (let j = 1; j < 4; j++) {
              const a = -1.57 + (i * TAU) / 5 + k * 0.5,
                d = (R * 1.05 * e * j) / 3;
              comA(g, 1 - k * k, () =>
                em(g, x + Math.cos(a) * d, y - 12 + Math.sin(a) * d * 0.7, a * 2 + k * 6, 1, 1, () => {
                  poly(g, estrelaP(5, 7 + j * 3.4, 3 + j * 1.4), pu[1]);
                  poly(g, estrelaP(5, 5 + j * 2.4, 2 + j), '#fff');
                }),
              );
            }
          comA(g, 1 - k, () =>
            em(g, x, y - 4, k * 0.5, 1, 0.62, () => {
              poly(g, estrelaP(5, R * 1.1 * e, R * 0.46 * e, -1.57), hexA(pu[1], 0.5));
              const S = estrelaP(5, R * 1.1 * e, R * 0.46 * e, -1.57);
              fio(
                g,
                [...S, S[0]],
                [
                  [5, pu[2]],
                  [2, '#fff'],
                ],
              );
            }),
          );
        });
        f3(360, (g, k) => clarao4(g, U, x, y - 12, 36, k));
        onda(x, y, R * 1.2, U, { w: 9 });
        if (s === P) shake(6);
        hit && hit();
      }, V);
    },
    /* 6 · fogo azul em forma de luas gira no alvo */
    su6: (s, t, c, hit, sk) => {
      const r = rumo(s, t),
        V = Math.max(180, r.D / 0.55);
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t);
        for (let i = 0; i < 3; i++) {
          const z = tm / 70 + i * 2.1,
            x = r.x + (X - r.x) * k + Math.cos(z) * 13,
            y = r.y + (Y - r.y) * k + Math.sin(z) * 13;
          chama4(g, U, x, y + 9, 27, 9, tm, i / 3);
        }
        glow3(r.x + (X - r.x) * k, r.y + (Y - r.y) * k, 40, pu[1], 0.6);
      });
      setTimeout(() => {
        hit && hit();
        f3(((sk && sk.dur) || 6000) - 200, (g, k, tm, e) => {
          if (t.hp <= 0) {
            e.life = Math.min(e.life, e.t + 200);
            return;
          }
          const [x, y] = ecen(t),
            a = env(k, 0.03, 0.08);
          for (const fr of [0, 1])
            for (let i = 0; i < 4; i++) {
              const z = tm / 520 + (i * TAU) / 4;
              if (Math.sin(z) > 0 != fr) continue;
              const X = x + Math.cos(z) * 27,
                Y = y + 6 + Math.sin(z) * 11;
              comA(g, a * (fr ? 1 : 0.6), () => {
                chama4(g, U, X, Y + 3, 31, 9, tm, i / 4);
                em(g, X, Y - 3, -0.6, 1, 1, () => crescente(g, 8));
              });
            }
          glow3(x, y, 46, pu[1], 0.3 * a);
        });
      }, V);
    },
    /* 7 · maré: a parede de água prateada sobe em círculo e quebra para dentro */
    su7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        n = 11;
      f3(700, (g, k, tm) => {
        const q = clamp01((k - 0.4) / 0.6),
          r = R * (1.12 - 0.95 * ei(q)),
          L = Array.from({ length: n }, (_, i) => {
            const z = (i / n) * TAU + k * 1.5;
            return [Math.cos(z), Math.sin(z), i];
          }).sort((a, b) => a[1] - b[1]);
        for (const [a, b, i] of L) {
          const u = Math.min(1, k * 4.4 + hsh(i) * 0.1),
            h = (0.82 + 0.22 * hsh(i)) * u;
          comA(g, k > 0.85 ? (1 - k) * 6.6 : 1, () =>
            put4(g, 'agua', 'agua', 2 + ((tm / 62 + i) % 6), x + a * r, y + b * r * 0.5 + 6, {
              s: h,
              ay: 0.97,
              flip: a < 0,
            }),
          );
        }
        em(g, x, y, 0, 1, 0.5, () =>
          comA(g, 1 - q, () => {
            for (let j = 0; j < 3; j++)
              fio(
                g,
                Array.from({ length: 49 }, (_, i) => {
                  const z = (i / 48) * TAU,
                    m = r * (1.12 - j * 0.2) * (1 + 0.05 * Math.sin(z * 9 + tm / 90 + j));
                  return [Math.cos(z) * m, Math.sin(z) * m];
                }),
                [
                  [7 - j * 2, pu[1], 0.8],
                  [2.6, '#fff'],
                ],
              );
          }),
        );
        glow3(x, y - 10, R, pu[1], 0.3 * (1 - q));
      });
      setTimeout(() => {
        f3(520, (g, k) => {
          for (let i = 0; i < 11; i++) {
            const z = (i / 11) * TAU,
              d = 22 * eo(k) + 9;
            comA(g, 1 - k, () =>
              fio(
                g,
                [
                  [x + Math.cos(z) * d * 0.4, y - 8],
                  [x + Math.cos(z) * d, y - 60 * Math.sin(Math.min(1, k * 1.7) * 1.8) - 8 + Math.sin(z) * 8],
                ],
                [
                  [10 * (1 - k), pu[1]],
                  [5 * (1 - k), '#fff'],
                ],
              ),
            );
          }
        });
        onda(x, y, R, U, { w: 9 });
        if (s === P) shake(5);
        hit && hit();
      }, 470);
    },
    /* 8 · eclipse atrás da sacerdotisa: a lua escura cobre o sol e a coroa acende */
    su8: (s, t, c, hit) => {
      hit && hit();
      f3(1900, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.1, 0.25),
          Y = y - 66,
          u = eo(clamp01(tm / 620)),
          R = 31;
        comA(g, a, () => {
          if (u >= 1) {
            em(g, x, Y, tm / 1300, 1, 1, () => {
              for (let i = 0; i < 18; i++)
                em(g, 0, 0, (i / 18) * TAU, 1, 1, () => {
                  const L = R * (1.35 + 0.5 * Math.abs(Math.sin(tm / 230 + i * 1.7)));
                  poly(
                    g,
                    [
                      [R * 0.9, -4.6],
                      [L, 0],
                      [R * 0.9, 4.6],
                    ],
                    i % 2 ? pu[1] : pu[2],
                  );
                });
            });
            nucleo(g, U, x, Y, R * 2.1, 0.8);
          }
          disc(g, x, Y, R, '#ffe9b0');
          disc(g, x, Y, R * 0.86, '#fff8e0');
          g.save();
          g.beginPath();
          g.arc(x, Y, R + (u >= 1 ? 0.5 : 0), 0, TAU);
          g.clip();
          disc(g, x + R * 2.2 * (1 - u), Y - R * 0.5 * (1 - u), R, '#0c0e34');
          disc(g, x + R * 2.2 * (1 - u) - 6, Y - R * 0.5 * (1 - u) - 6, R * 0.66, '#161a4e');
          g.restore();
          if (u >= 1) {
            fio(
              g,
              poliN(50, R + 1).map(q => [q[0] + x, q[1] + Y]),
              [
                [4, pu[2]],
                [1.8, '#fff'],
              ],
            );
            em(g, x + R * 0.72, Y - R * 0.72, 0, 1, 1, () =>
              poly(g, estrelaP(4, 19 * bump((k - 0.35) * 3), 3), '#fff'),
            );
          }
        });
        for (let i = 0; i < 6; i++) {
          const w = (tm / 800 + i / 6) % 1;
          comA(g, a * (1 - w), () =>
            em(g, x + Math.cos(i * 1.05) * 30, y + 18 - 58 * w, 0.5, 1, 1, () => crescente(g, 6)),
          );
        }
        glow3(x, y, 60, pu[1], 0.4 * a);
      });
    },
    /* 9 · agulhas de lua costuram os inimigos com fio de prata */
    su9: (s, t, c, hit) => {
      const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s);
      f3(900, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = Math.min(1, tm / 130),
          a = Math.atan2(Y - de[1], X - de[0]),
          D = Math.hypot(X - de[0], Y - de[1]),
          P0 = [],
          f = k > 0.55 ? (1 - k) / 0.45 : 1;
        for (let i = 0; i <= 12 * u; i++) {
          const q = i / 12,
            o = Math.sin(q * Math.PI * 4) * 11 * (1 - clamp01(k * 3 - 1));
          P0.push([de[0] + Math.cos(a) * D * q - Math.sin(a) * o, de[1] + Math.sin(a) * D * q + Math.cos(a) * o]);
        }
        comA(g, f, () => {
          fio(g, P0, [
            [6, pu[1], 0.4],
            [2.6, pu[2]],
            [1.2, '#fff'],
          ]);
          if (u < 1 && P0.length)
            em(g, ...P0[P0.length - 1], a, 1, 1, () => {
              poly(
                g,
                [
                  [25, 0],
                  [-3, -4],
                  [-15, 0],
                  [-3, 4],
                ],
                '#fff',
              );
              disc(g, -9, 0, 1.6, pu[0]);
            });
          if (u >= 1) {
            const z = 15 * mola3((tm - 130) / 240);
            for (const w of [0.785, -0.785])
              fio(
                g,
                [
                  [X - Math.cos(w) * z, Y - Math.sin(w) * z],
                  [X + Math.cos(w) * z, Y + Math.sin(w) * z],
                ],
                [
                  [6, pu[1]],
                  [2.6, '#fff'],
                ],
              );
            em(g, X, Y - 27, -0.6, 1, 1, () => crescente(g, 8 * mola3((tm - 130) / 240)));
          }
        });
        glow3(X, Y, 32, pu[1], 0.4 * f);
      });
      setTimeout(() => hit && hit(), 120);
    },
    /* 10 · a lua cheia desce, pousa e se parte em crescentes */
    su10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 520,
        M = R * 0.74;
      f3(V, (g, k) => oval(g, x, y, M * k * 1.1, M * 0.5 * k, 'rgba(4,6,40,.6)'), { ground: 1 });
      f3(V, (g, k, tm) => {
        const u = k * k,
          Y = y - M * 0.7 - 340 * (1 - u);
        brilho(g, U, x, Y, M * 2.1, 0.8);
        comA(g, Math.min(1, k * 4), () => {
          luaCheia(g, x, Y, M);
          if (k > 0.5)
            for (let i = 0; i < 6; i++) {
              const X = x + (i - 2.5) * M * 0.36;
              fio(
                g,
                [
                  [X, Y - M * 1.1],
                  [X, Y - M * (1.4 + k)],
                ],
                [[5, pu[2], 0.5]],
              );
            }
        });
        glow3(x, Y, M * 1.8, pu[1], 0.7);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(16);
        f3(430, (g, k, tm) => {
          comA(g, 1 - ei(k), () => {
            luaCheia(g, x, y - M * 0.7, M * (1 + k * 0.12));
            for (let i = 0; i < 7; i++) {
              let a = i * 0.9 + 0.3,
                X = x,
                Y = y - M * 0.7;
              const P0 = [[X, Y]];
              for (let j = 0; j < 4; j++) {
                a += hsh(i * 5 + j) - 0.5;
                X += Math.cos(a) * M * 0.26 * eo(Math.min(1, k * 4));
                Y += Math.sin(a) * M * 0.26 * eo(Math.min(1, k * 4));
                P0.push([X, Y]);
              }
              fio(g, P0, [
                [6, pu[1]],
                [2.6, '#fff'],
              ]);
            }
          });
        });
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + 0.2;
          f3(
            880,
            (g, k, tm) => {
              const d = R * 1.35 * eo(k);
              comA(g, 1 - ei(k), () =>
                em(
                  g,
                  x + Math.cos(a) * d,
                  y - 20 + Math.sin(a) * d * 0.6 - 50 * Math.sin(k * Math.PI),
                  tm / 90 + i,
                  1,
                  1,
                  () => crescente(g, 21),
                ),
              );
            },
            { delay: 140 },
          );
        }
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.22), U, { delay: 80 + i * 110, w: 13, life: 640 });
        f3(480, (g, k) => clarao4(g, U, x, y - 24, 60, k), { delay: 120 });
        eCrack(x, y, R, U, { life: 1800 });
      }, V);
    },
  });
}
