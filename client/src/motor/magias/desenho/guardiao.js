import './guerreiro.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { shake, ecen, efeet, rnd } from '../../efeitos/particulas.js';
import {
  eCrack,
  f3,
  ei,
  poly,
  clamp01,
  glow3,
  TAU,
  hsh,
  oval,
  disc,
  eo,
  eCut,
  ePuffs,
  PAL3,
} from '../../efeitos/pecas.js';
import { SKFX } from '../receitas.js';
import { clarao4, chama4 } from '../acabamento.js';
import {
  onda,
  soma,
  em,
  comA,
  fio,
  estrelaP,
  mola3,
  env,
  risco,
  nucleo,
  bicho73,
  rumo,
  lascas,
  brasaChao,
  brilho,
  poliN,
} from './base.js';
import { ARMA73 } from './guerreiro.js';
/* GUARDIÃO v73 — Bastião, Vingança e Juramento Sagrado: 30 habilidades, cada uma com o seu desenho */
{
  const B = 'bastiao',
    V7 = 'vinganca',
    J = 'juramento',
    pb = PAL3.bastiao,
    pv = PAL3.vinganca,
    pj = PAL3.juramento,
    aco = ['#14181f', '#59657a', '#a9b7ca', '#f4f8ff'],
    neg = '#16040a';
  const pedraC = (g, z) => {
    poly(
      g,
      [
        [-z, -z * 0.5],
        [-z * 0.1, -z],
        [z, -z * 0.3],
        [z * 0.8, z * 0.7],
        [-z * 0.6, z * 0.85],
      ],
      '#15181d',
    );
    poly(
      g,
      [
        [-z * 0.8, -z * 0.4],
        [-z * 0.1, -z * 0.8],
        [z * 0.8, -z * 0.25],
        [0, z * 0.1],
      ],
      '#a4b0c0',
    );
    poly(
      g,
      [
        [-z * 0.8, -z * 0.4],
        [0, z * 0.1],
        [-z * 0.5, z * 0.68],
      ],
      '#566070',
    );
    poly(
      g,
      [
        [z * 0.8, -z * 0.25],
        [z * 0.64, z * 0.55],
        [-z * 0.5, z * 0.68],
        [0, z * 0.1],
      ],
      '#78849a',
    );
  };
  /* escudo alto visto de frente, largura w */
  const escudoA = (g, w, c = aco, m = '#c98a2a', cr = 1) => {
    const f = q => {
      g.beginPath();
      g.moveTo(-w * q, -w * 1.15 * q);
      g.quadraticCurveTo(0, -w * 1.42 * q, w * q, -w * 1.15 * q);
      g.lineTo(w * 0.96 * q, w * 0.35 * q);
      g.quadraticCurveTo(w * 0.7 * q, w * 1.1 * q, 0, w * 1.45 * q);
      g.quadraticCurveTo(-w * 0.7 * q, w * 1.1 * q, -w * 0.96 * q, w * 0.35 * q);
      g.closePath();
    };
    g.fillStyle = c[0];
    f(1.1);
    g.fill();
    g.fillStyle = m;
    f(1);
    g.fill();
    g.fillStyle = c[1];
    f(0.86);
    g.fill();
    g.save();
    f(0.86);
    g.clip();
    g.fillStyle = c[2];
    g.fillRect(-w, -w * 1.5, w, w * 3);
    g.fillStyle = c[3];
    g.fillRect(-w * 0.74, -w * 1.5, w * 0.16, w * 3);
    g.restore();
    if (cr) {
      g.fillStyle = m;
      g.fillRect(-w * 0.1, -w * 1.05, w * 0.2, w * 2.1);
      g.fillRect(-w * 0.72, -w * 0.42, w * 1.44, w * 0.2);
      disc(g, 0, -w * 0.32, w * 0.24, c[0]);
      disc(g, 0, -w * 0.32, w * 0.18, c[3]);
    }
    for (const [a, b] of [
      [-0.82, -1],
      [0.82, -1],
      [0.8, 0.3],
      [-0.8, 0.3],
    ])
      disc(g, a * w, b * w, w * 0.06, '#fff4d0');
  };
  const elos = (g, P0, z = 7, c1 = pv[1], c2 = pv[2]) => {
    for (let i = 0; i + 1 < P0.length; i++) {
      const [x, y] = P0[i],
        a = Math.atan2(P0[i + 1][1] - y, P0[i + 1][0] - x);
      em(g, x, y, a, 1, 1, () => {
        for (const [w, c] of [
          [z * 0.75, neg],
          [z * 0.42, i % 2 ? c1 : c2],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.beginPath();
          g.ellipse(0, 0, z, i % 2 ? z * 0.26 : z * 0.62, 0, 0, TAU);
          g.stroke();
        }
      });
    }
  };
  const linhaP = (a, b, n) =>
    Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  const espinhoG = (g, L, w, c = [neg, pv[0], pv[1], pv[2]]) => {
    for (const [m, q] of [
      [1.16, c[0]],
      [1, c[1]],
      [0.62, c[2]],
    ]) {
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(0, -w * m);
      g.quadraticCurveTo(L * 0.45, -w * 0.7 * m, L * (0.93 + 0.07 * m), -L * 0.1);
      g.quadraticCurveTo(L * 0.5, w * 0.6 * m, 0, w * m);
      g.fill();
    }
    fio(
      g,
      [
        [2, -w * 0.3],
        [L * 0.45, -w * 0.42],
        [L * 0.86, -L * 0.08],
      ],
      [[1.6, c[3]]],
    );
  };
  const asaL = (g, q, L, n, a0, da, c = ['#fff', pj[2], pj[1]]) => {
    for (let i = 0; i < n; i++)
      em(g, 0, 0, 0, q, 1, () =>
        em(g, 0, 0, a0 + i * da, 1, 1, () => {
          const l = L * (1 - i * 0.09);
          poly(
            g,
            [
              [4, -5],
              [l * 0.5, -l * 0.12],
              [l, 0],
              [l * 0.45, l * 0.07],
              [4, 5],
            ],
            c[2],
          );
          poly(
            g,
            [
              [5, -3],
              [l * 0.5, -l * 0.08],
              [l * 0.95, 0],
              [l * 0.45, l * 0.02],
            ],
            c[0],
          );
        }),
      );
  };
  const cruzJ = (g, z, c = '#fff', b = pj[0]) => {
    for (const [m, q] of [
      [1.3, b],
      [1, c],
    ]) {
      g.fillStyle = q;
      g.fillRect(-z * 0.2 * m, -z * m, z * 0.4 * m, z * 2 * m);
      g.fillRect(-z * 0.72 * m, -z * 0.5 * m, z * 1.44 * m, z * 0.4 * m);
    }
  };
  Object.assign(SKFX, {
    /* ======================== BASTIÃO ======================== */
    /* 1 · escudo alto bate de frente e deixa o contorno no ar */
    tb1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = 120;
      f3(V + 300, (g, k, tm) => {
        const u = eo(Math.min(1, tm / V)),
          d = r.D * 0.72 * u + 10,
          f = tm > V ? 1 - (tm - V) / 300 : 1,
          x = r.x + Math.cos(r.a) * d,
          y = r.y + Math.sin(r.a) * d;
        if (tm > V)
          comA(g, f * 0.5, () =>
            em(
              g,
              x + Math.cos(r.a) * 26 * (1 - f),
              y + Math.sin(r.a) * 26 * (1 - f),
              0,
              1 + 0.5 * (1 - f),
              1 + 0.5 * (1 - f),
              () => {
                g.strokeStyle = pb[3];
                g.lineWidth = 4;
                g.beginPath();
                g.moveTo(-22, -26);
                g.quadraticCurveTo(0, -32, 22, -26);
                g.lineTo(21, 8);
                g.quadraticCurveTo(15, 25, 0, 33);
                g.quadraticCurveTo(-15, 25, -21, 8);
                g.closePath();
                g.stroke();
              },
            ),
          );
        comA(g, f, () => em(g, x, y, Math.cos(r.a) * 0.12, 1, 1, () => escudoA(g, 23)));
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        risco(X, Y, 9, B, { ang: r.a, ab: 0.8, v: 230 });
        f3(420, (g, k, tm) => {
          for (let i = 0; i < 3; i++) {
            const z = tm / 110 + i * 2.1;
            comA(g, 1 - k, () =>
              em(g, X + Math.cos(z) * 20, Y - 30 + Math.sin(z) * 6, z, 1, 1, () =>
                poly(g, estrelaP(5, 8, 3.4), '#ffe28a'),
              ),
            );
          }
        });
        hit && hit();
      }, V);
    },
    /* 2 · portão de ferro cai na frente e vira placas */
    tb2: (s, t, c, hit) => {
      hit && hit();
      f3(1500, (g, k, tm) => {
        const [x, y] = efeet(s),
          u = clamp01(tm / 230),
          cai = u * u,
          h = 84,
          Y = y - h - 130 * (1 - cai) + (tm > 230 ? Math.sin((tm - 230) / 16) * 3 * Math.exp(-(tm - 230) / 90) : 0),
          a = env(k, 0.05, 0.3);
        comA(g, a, () => {
          for (let i = 0; i < 6; i++) {
            const X = x - 40 + i * 16;
            g.fillStyle = aco[0];
            g.fillRect(X - 5, Y, 10, h - 6);
            poly(
              g,
              [
                [X - 5, Y + h - 6],
                [X + 5, Y + h - 6],
                [X, Y + h + 8],
              ],
              aco[0],
            );
            g.fillStyle = aco[1];
            g.fillRect(X - 3.4, Y + 1, 6.8, h - 8);
            g.fillStyle = aco[3];
            g.fillRect(X - 3.4, Y + 1, 2, h - 8);
            poly(
              g,
              [
                [X - 3, Y + h - 6],
                [X + 3, Y + h - 6],
                [X, Y + h + 4],
              ],
              aco[2],
            );
          }
          for (let j = 0; j < 4; j++) {
            g.fillStyle = aco[0];
            g.fillRect(x - 48, Y + 8 + j * 20, 96, 9);
            g.fillStyle = aco[2];
            g.fillRect(x - 47, Y + 9 + j * 20, 94, 3);
            g.fillStyle = aco[1];
            g.fillRect(x - 47, Y + 12 + j * 20, 94, 4);
            for (let i = 0; i < 6; i++) disc(g, x - 40 + i * 16, Y + 12 + j * 20, 2.6, '#ffe9b0');
          }
        });
        if (tm < 260)
          for (const q of [-1, 1])
            comA(g, a, () => elos(g, linhaP([x + q * 34, Y - 90], [x + q * 34, Y], 9), 6, aco[1], aco[2]));
      });
      setTimeout(() => {
        const [x, y] = efeet(s);
        onda(x, y, 62, B, { w: 9 });
        ePuffs(x, y, 7, 44, '#5a5248', '#a89c88', { up: 12 });
        if (s === P) shake(4);
      }, 230);
    },
    /* 3 · cabeça de carneiro de aço investe na frente */
    tb3: (s, t, c, hit) => {
      const [x0, y0] = (c && c.de) || ecen(s),
        [X, Y] = ecen(t),
        an = Math.atan2(Y - y0, X - x0),
        V = 270;
      f3(V + 260, (g, k, tm) => {
        const u = Math.min(1, tm / V),
          v = u * u * 0.6 + u * 0.4,
          x = x0 + (X - x0) * v,
          y = y0 + (Y - y0) * v - 6,
          f = tm > V ? 1 - (tm - V) / 260 : Math.min(1, tm / 70);
        for (let i = -2; i < 3; i++)
          comA(g, f * 0.7, () => {
            const ox = -Math.sin(an) * i * 15,
              oy = Math.cos(an) * i * 15;
            fio(
              g,
              [
                [x + ox - Math.cos(an) * 34, y + oy - Math.sin(an) * 34],
                [x + ox - Math.cos(an) * (80 + 30 * hsh(i + 3)), y + oy - Math.sin(an) * (80 + 30 * hsh(i + 3))],
              ],
              [
                [6, pb[1], 0.5],
                [2.4, '#fff'],
              ],
            );
          });
        const z = tm > V ? 1 + 0.35 * (1 - f) : 1;
        bicho73(g, 'carneiro', B, x + Math.cos(an) * 14, y - 8, 104 * z, { a: f, rot: Math.sin(tm / 40) * 0.07 });
      });
      for (let i = 0; i < 5; i++)
        setTimeout(
          () =>
            ePuffs(x0 + ((X - x0) * i) / 4, y0 + 18 + ((Y - y0) * i) / 4, 3, 10, '#5a5248', '#a89c88', {
              up: 12,
              life: 520,
            }),
          i * 50,
        );
      setTimeout(() => {
        onda(X, Y + 16, 60, B, { w: 10 });
        risco(X, Y, 14, B, { ang: an, ab: 0.8, v: 300 });
        lascas(X, Y, 6, pedraC, { ang: an, ab: 1, v: 170, up: 60 });
        if (s === P) shake(6);
        hit && hit();
      }, V);
    },
    /* 4 · estandarte finca no chão e puxa todos em espiral */
    tb4: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      f3(
        620,
        (g, k, tm) => {
          comA(g, env(k, 0.15, 0.3), () =>
            em(g, x, y, 0, 1, 0.5, () => {
              for (let j = 0; j < 6; j++) {
                const u = (tm / 420 + j / 6) % 1,
                  d = R * 1.15 * (1 - u) + 10,
                  z = j * 1.047 + u * 2.4;
                const P0 = [];
                for (let i = 0; i < 9; i++) {
                  const q = i / 8,
                    w = z - q * 0.7,
                    m = d + q * R * 0.28;
                  P0.push([Math.cos(w) * m, Math.sin(w) * m]);
                }
                comA(g, Math.sin(u * Math.PI), () => {
                  fio(g, P0, [
                    [11, pb[0], 0.7],
                    [7, pb[1]],
                    [3, '#fff'],
                  ]);
                  em(g, ...P0[0], Math.atan2(P0[0][1] - P0[1][1], P0[0][0] - P0[1][0]), 1, 1, () =>
                    poly(
                      g,
                      [
                        [17, 0],
                        [-4, -10],
                        [-4, 10],
                      ],
                      '#fff',
                    ),
                  );
                });
              }
            }),
          );
        },
        { ground: 1 },
      );
      f3(1100, (g, k, tm) => {
        const u = clamp01(tm / 130),
          Y = y - 130 * (1 - u * u),
          a = env(k, 0.05, 0.25);
        comA(g, a, () => {
          fio(
            g,
            [
              [x, Y + 4],
              [x, Y - 108],
            ],
            [
              [8, aco[0]],
              [5, '#8a5a30'],
              [1.6, '#d8a868'],
            ],
          );
          poly(
            g,
            [
              [x - 6, Y - 106],
              [x, Y - 126],
              [x + 6, Y - 106],
            ],
            '#e8b440',
          );
          const F1 = [],
            F2 = [];
          for (let i = 0; i <= 10; i++) {
            const q = i / 10,
              w = Math.sin(q * 5 - tm / 80) * 6 * q;
            F1.push([x + 2 + q * 62, Y - 102 + w]);
            F2.push([x + 2 + q * 62 - (i === 10 ? 13 : 0), Y - 54 + w * 1.1 - q * 5]);
          }
          poly(g, [...F1, [x + 48, Y - 80 + F1[10][1] - Y + 102], ...[...F2].reverse()], '#0e1a34');
          poly(
            g,
            [
              ...F1.map(([a1, b]) => [a1, b + 2.4]),
              [x + 45, Y - 80 + F1[10][1] - Y + 102],
              ...[...F2].reverse().map(([a1, b]) => [a1, b - 2.4]),
            ],
            '#2f5aa8',
          );
          em(g, x + 25, Y - 79 + Math.sin(2 - tm / 80) * 3, 0, 1, 1, () => escudoA(g, 11, aco, '#e8b440'));
        });
      });
      setTimeout(() => {
        onda(x, y, R, B, { w: 9 });
        if (s === P) shake(4);
        hit && hit();
      }, 130);
    },
    /* 5 · pedras voam e se encaixam no corpo; as frestas brilham */
    tb5: (s, t, c, hit) => {
      hit && hit();
      const L = Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.4;
        return [Math.cos(a) * (9 + (i % 3) * 7), -30 + i * 5.2, 10 + (i % 3) * 2.4, a, i * 34];
      });
      f3(4400, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.02, 0.1);
        for (const [dx, dy, z, q, d] of L) {
          const u = clamp01((tm - d) / 230),
            e = u * u,
            X = x + dx + Math.cos(q) * 90 * (1 - e),
            Y = y + dy + Math.sin(q) * 50 * (1 - e) + (tm > 800 ? Math.sin(tm / 260 + q) * 0.8 : 0);
          if (u > 0) {
            if (u >= 1) glow3(X, Y, z * 1.7, '#ffb84a', 0.35 * a);
            comA(g, a * (tm > 1300 ? 0.82 : 1), () => em(g, X, Y, q + (1 - e) * 5, 1, 1, () => pedraC(g, z)));
          }
        }
        if (tm > 620 && tm < 1000)
          comA(g, 1 - (tm - 620) / 380, () =>
            em(g, x, y, 0, 1, 1, () => {
              g.strokeStyle = '#ffd98a';
              g.lineWidth = 5;
              g.beginPath();
              g.ellipse(0, -2, 26 + (tm - 620) / 8, 40 + (tm - 620) / 8, 0, 0, TAU);
              g.stroke();
            }),
          );
      });
    },
    /* 6 · escudo cravado abre quatro fendas em cruz com luz no fundo */
    tb6: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 170;
      f3(V + 760, (g, k, tm) => {
        const u = clamp01(tm / V),
          Y = y - 24 - 90 * (1 - u * u * u),
          f = k > 0.7 ? (1 - k) / 0.3 : 1;
        comA(g, f, () => em(g, x, Y, 0, 1, 1, () => escudoA(g, 27)));
      });
      setTimeout(() => {
        const G0 = [0.6, 2.2, 3.74, 5.3].map(a => {
          let X = 0,
            Y = 0,
            z = a;
          const P0 = [[0, 0]];
          for (let i = 0; i < 7; i++) {
            z = a + rnd(-0.32, 0.32);
            X += Math.cos(z) * R * 0.165;
            Y += Math.sin(z) * R * 0.165;
            P0.push([X, Y]);
          }
          return P0;
        });
        f3(
          1300,
          (g, k, tm) => {
            const u = eo(Math.min(1, tm / 200)),
              w = 17 * (k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
            em(g, x, y, 0, 1, 0.55, () => {
              for (const P0 of G0)
                for (const [m, q] of [
                  [1.5, '#2a2e36'],
                  [1.1, '#0a0c10'],
                  [0.55, '#ff9a2a'],
                  [0.22, '#fff0b0'],
                ]) {
                  const n = Math.max(2, Math.ceil(8 * u)),
                    A1 = [],
                    B1 = [];
                  for (let i = 0; i < n; i++) {
                    const [a, b] = P0[i],
                      nx = P0[Math.min(7, i + 1)],
                      z = Math.atan2(nx[1] - P0[Math.max(0, i - 1)][1], nx[0] - P0[Math.max(0, i - 1)][0]) + 1.57,
                      h = w * m * (1 - i / 7.4) * 0.5;
                    A1.push([a + Math.cos(z) * h, b + Math.sin(z) * h]);
                    B1.push([a - Math.cos(z) * h, b - Math.sin(z) * h]);
                  }
                  poly(g, [...A1, ...B1.reverse()], q);
                }
            });
          },
          { ground: 1 },
        );
        for (const P0 of G0)
          for (const i of [3, 6])
            f3(
              420,
              (g, k) => {
                const X = x + P0[i][0],
                  Y = y + P0[i][1] * 0.55,
                  h = 66 * Math.sin(Math.min(1, k * 1.5) * 1.7);
                comA(g, (1 - k) * 0.85, () =>
                  soma(g, () => {
                    poly(
                      g,
                      [
                        [X - 8, Y],
                        [X - 3, Y - h],
                        [X + 3, Y - h],
                        [X + 8, Y],
                      ],
                      '#ff9a2a',
                    );
                    poly(
                      g,
                      [
                        [X - 3, Y],
                        [X, Y - h * 0.9],
                        [X + 3, Y],
                      ],
                      '#fff0b0',
                    );
                  }),
                );
              },
              { delay: i * 22 },
            );
        lascas(x, y - 6, 12, pedraC, { v: 200, up: 190, s: 8 });
        onda(x, y, R * 1.15, B, { w: 11 });
        ePuffs(x, y, 8, R * 0.7, '#4a4640', '#a89c88', { up: 18 });
        if (s === P) shake(9);
        hit && hit();
      }, V);
    },
    /* 7 · quatro torres de castelo sobem com bandeiras */
    tb7: (s, t, c, hit) => {
      hit && hit();
      f3(2600, (g, k, tm) => {
        const [x, y] = efeet(s),
          a = env(k, 0.03, 0.16),
          L = [
            [-42, -14],
            [42, -14],
            [-34, 16],
            [34, 16],
          ];
        const torre = (dx, dy, i) => {
          const u = mola3(clamp01((tm - i * 90) / 380)),
            h = 66 * u,
            X = x + dx,
            Y = y + dy,
            w = 14;
          if (u <= 0) return;
          g.save();
          g.beginPath();
          g.rect(X - 60, Y - 200, 120, 204);
          g.clip();
          em(g, X, Y + 66 - h, 0, 1, 1, () => {
            g.translate(0, 0);
            g.fillStyle = '#15181d';
            g.fillRect(-w - 2, -66, w * 2 + 4, 70);
            g.fillStyle = '#6a7484';
            g.fillRect(-w, -64, w * 2, 68);
            g.fillStyle = '#a4b0c0';
            g.fillRect(-w, -64, w * 0.9, 68);
            for (let r = 0; r < 6; r++)
              for (let q = 0; q < 2; q++) {
                g.fillStyle = 'rgba(20,24,32,.35)';
                g.fillRect(-w + (r % 2) * 7 + q * 14, -58 + r * 11, 1.8, 9);
                g.fillRect(-w, -58 + r * 11 + 9, w * 2, 1.6);
              }
            g.fillStyle = '#15181d';
            g.fillRect(-w - 5, -76, w * 2 + 10, 14);
            for (let q = 0; q < 3; q++) {
              g.fillStyle = '#15181d';
              g.fillRect(-w - 5 + q * 14.6, -86, 9.4, 12);
              g.fillStyle = '#c9d6e6';
              g.fillRect(-w - 3.6 + q * 14.6, -84.6, 6.6, 12);
            }
            g.fillStyle = '#8f9bb0';
            g.fillRect(-w - 3.4, -74, w * 2 + 6.8, 10);
            g.fillStyle = '#ffd98a';
            g.fillRect(-3, -44, 6, 13);
            fio(
              g,
              [
                [0, -84],
                [0, -108],
              ],
              [[2.6, '#4a3018']],
            );
            const f = Math.sin(tm / 120 + i) * 4;
            poly(
              g,
              [
                [1, -108],
                [23, -102 + f],
                [1, -95],
              ],
              '#0e1a34',
            );
            poly(
              g,
              [
                [1, -106],
                [20, -102 + f],
                [1, -97],
              ],
              '#4a7ad0',
            );
          });
          g.restore();
        };
        comA(g, a, () => {
          torre(...L[0], 0);
          torre(...L[1], 1);
          torre(...L[2], 2);
          torre(...L[3], 3);
          for (const [p, q] of [[2, 3]]) if (tm > 420) comA(g, 0.0, () => 0);
        });
        glow3(x, y - 30, 70, pb[1], 0.25 * a);
      });
      setTimeout(() => {
        const [x, y] = efeet(s);
        ePuffs(x, y, 8, 50, '#4a4640', '#a89c88', { up: 14 });
      }, 120);
    },
    /* 8 · escudo em disco ricocheteia com ângulo seco */
    tb8: (s, t, c, hit) => {
      const r = rumo(s, t),
        Vv = Math.max(140, r.D / 0.7),
        tr = [];
      f3(Vv + 170, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = tm / Vv,
          x = u < 1 ? r.x + (X - r.x) * u : X - Math.cos(r.a) * 44 * (u - 1) * 3 - Math.sin(r.a) * 60 * (u - 1),
          y = u < 1 ? r.y + (Y - r.y) * u : Y - Math.sin(r.a) * 44 * (u - 1) * 3 - 60 * (u - 1),
          f = u > 1 ? 1 - (tm - Vv) / 170 : 1;
        tr.push([x, y]);
        if (tr.length > 9) tr.shift();
        comA(g, f, () => {
          fio(g, tr, [
            [24, pb[1], 0.3],
            [12, pb[2], 0.5],
            [3, '#fff', 0.8],
          ]);
          em(g, x, y, r.a, 0.52, 1, () =>
            em(g, 0, 0, tm / 36, 1, 1, () => {
              disc(g, 0, 0, 23, aco[0]);
              disc(g, 0, 0, 20.5, '#c98a2a');
              disc(g, 0, 0, 17.6, aco[1]);
              for (let i = 0; i < 4; i++) {
                g.fillStyle = aco[i % 2 ? 2 : 3];
                g.beginPath();
                g.moveTo(0, 0);
                g.arc(0, 0, 17.6, i * 1.571, i * 1.571 + 0.8);
                g.fill();
              }
              disc(g, 0, 0, 6.6, '#c98a2a');
              disc(g, -1, -1, 3.6, '#fff4d0');
            }),
          );
        });
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(230, (g, k) => clarao4(g, B, X, Y, 22, k));
        risco(X, Y, 8, B, { ang: r.a + 2.6, ab: 0.7, v: 250 });
        hit && hit();
      }, Vv);
    },
    /* 9 · menires com runas giram em volta do guardião */
    tb9: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (!c.start) {
        const z = Math.random() * TAU,
          X = c.x + Math.cos(z) * R * 0.7,
          Y = c.y + Math.sin(z) * R * 0.35;
        f3(360, (g, k) => {
          const h = 34 * Math.sin(k * Math.PI);
          poly(
            g,
            [
              [X - 9, Y],
              [X - 3, Y - h],
              [X + 5, Y - h * 0.8],
              [X + 11, Y],
            ],
            '#15181d',
          );
          poly(
            g,
            [
              [X - 6, Y],
              [X - 2, Y - h * 0.9],
              [X + 3, Y - h * 0.7],
              [X + 6, Y],
            ],
            '#a4b0c0',
          );
        });
        hit && setTimeout(hit, 60);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) =>
          comA(g, env(k, 0.06, 0.08) * 0.9, () =>
            em(g, c.x, c.y, 0, 1, 0.5, () => {
              for (const [r, w, q] of [
                [1, 6, '#2a2e36'],
                [1, 2.4, '#8ad0ff'],
                [0.62, 2, '#8ad0ff'],
              ]) {
                g.strokeStyle = q;
                g.lineWidth = w;
                g.beginPath();
                g.arc(0, 0, R * r, 0, TAU);
                g.stroke();
              }
              fio(g, poliN(7, R * 0.62, tm / 2600), [[2, '#8ad0ff', 0.7]]);
            }),
          ),
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.03, 0.06);
        for (const fr of [0, 1])
          for (let i = 0; i < 7; i++) {
            const z = (i / 7) * TAU + tm / 2600,
              u = mola3(clamp01((tm - i * 60) / 340)),
              X = c.x + Math.cos(z) * R,
              Y = c.y + Math.sin(z) * R * 0.5 - 5 - 3 * Math.sin(tm / 300 + i);
            if (Math.sin(z) > 0 != fr || u <= 0) continue;
            const h = (44 + 8 * hsh(i)) * u;
            comA(g, a * (fr ? 0.94 : 1), () => {
              oval(g, X, Y + 8, 15, 5, 'rgba(0,0,0,.35)');
              poly(
                g,
                [
                  [X - 13, Y],
                  [X - 11, Y - h * 0.84],
                  [X - 3, Y - h],
                  [X + 9, Y - h * 0.9],
                  [X + 13, Y],
                ],
                '#15181d',
              );
              poly(
                g,
                [
                  [X - 11, Y - 2],
                  [X - 9, Y - h * 0.81],
                  [X - 2, Y - h * 0.95],
                  [X + 1, Y - 2],
                ],
                '#a4b0c0',
              );
              poly(
                g,
                [
                  [X + 1, Y - 2],
                  [X - 2, Y - h * 0.95],
                  [X + 8, Y - h * 0.86],
                  [X + 11, Y - 2],
                ],
                '#66707f',
              );
              const br = 0.6 + 0.4 * Math.sin(tm / 200 + i * 2);
              comA(g, br, () =>
                fio(
                  g,
                  [
                    [X - 4, Y - h * 0.7],
                    [X + 3, Y - h * 0.56],
                    [X - 4, Y - h * 0.42],
                    [X + 3, Y - h * 0.26],
                  ],
                  [
                    [4.4, '#2f7ae0', 0.5],
                    [2, '#c8f0ff'],
                  ],
                ),
              );
            });
            glow3(X, Y - h * 0.5, 26, '#4a9ae8', 0.3 * a);
          }
      });
    },
    /* 10 · três muralhas de tijolo nascem uma dentro da outra e estouram para fora */
    tb10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 470,
        W = [0.36, 0.68, 1]
          .map((m, j) => {
            const n = 9 + j * 6;
            return Array.from({ length: n }, (_, i) => {
              const a = (i / n) * TAU + j * 0.2;
              return [Math.cos(a), Math.sin(a), m, j * 100 + (i % 3) * 14, ((R * m * TAU) / n) * 0.53, 46 + j * 13];
            });
          })
          .flat()
          .sort((p, q) => p[1] * p[2] - q[1] * q[2]);
      f3(V + 520, (g, k, tm) => {
        for (const [cx, cy, m, d, w, h0] of W) {
          const u = mola3(clamp01((tm - d) / 210)),
            q = clamp01((tm - V) / 420),
            r = R * m * (1 + q * 0.55 * (1.4 - m)),
            X = x + cx * r,
            Y = y + cy * r * 0.5,
            h = h0 * u * (1 - q * q);
          if (u <= 0 || q >= 1) continue;
          comA(g, 1 - q * q, () => {
            g.fillStyle = '#15181d';
            g.fillRect(X - w - 1.5, Y - h - 1.5, w * 2 + 3, h + 4);
            g.fillStyle = cy > 0 ? '#8a94a4' : '#5a6270';
            g.fillRect(X - w, Y - h, w * 2, h + 2);
            for (let r0 = 0; r0 * 10 < h; r0++) {
              g.fillStyle = 'rgba(18,22,30,.4)';
              g.fillRect(X - w, Y - r0 * 10 - 2, w * 2, 1.8);
              g.fillRect(X - w + (r0 % 2 ? w * 0.5 : w * 1.2), Y - r0 * 10 - 10, 1.8, 9);
            }
            g.fillStyle = '#dfe8f4';
            g.fillRect(X - w, Y - h, w * 2, 4);
            g.fillStyle = '#15181d';
            g.fillRect(X - w * 0.5 - 1, Y - h - 10, w + 2, 11);
            g.fillStyle = '#c9d6e6';
            g.fillRect(X - w * 0.5, Y - h - 9, w, 10);
          });
        }
      });
      for (let j = 0; j < 3; j++)
        setTimeout(
          () => {
            onda(x, y, R * (0.45 + j * 0.34), B, { w: 8 });
            ePuffs(x, y, 5, R * (0.36 + j * 0.3), '#4a4640', '#a89c88', { up: 12, life: 560 });
            if (s === P || t === P) shake(5);
          },
          j * 100 + 90,
        );
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(15);
        lascas(x, y - 14, 30, pedraC, { v: 380, up: 170, s: 12, life: 900 });
        for (let i = 0; i < 2; i++) onda(x, y, R * (1.2 + i * 0.25), B, { delay: i * 100, w: 15, life: 620 });
        f3(400, (g, k) => clarao4(g, B, x, y - 18, 56, k));
        eCrack(x, y, R, B, { life: 1800 });
      }, V);
    },

    /* ======================== VINGANÇA ======================== */
    /* 1 · espelho vermelho parte e os cacos cortam o alvo */
    tv1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = 130,
        sd = Math.random() * 40,
        C = Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * TAU + hsh(sd + i) * 0.4;
          return [Math.cos(a) * 13, Math.sin(a) * 17, 9 + 6 * hsh(sd + i * 2), hsh(i + sd) * 6];
        });
      f3(V + 330, (g, k, tm) => {
        const [X, Y] = ecen(t),
          mx = r.x + Math.cos(r.a) * 27,
          my = r.y + Math.sin(r.a) * 27 - 6,
          u = clamp01((tm - V * 0.5) / (V * 0.6));
        if (u <= 0)
          comA(g, 1, () => {
            oval(g, mx, my, 19, 26, neg);
            oval(g, mx, my, 16, 23, pv[1]);
            oval(g, mx - 2, my - 3, 11, 17, '#ffd0d0');
            fio(
              g,
              [
                [mx - 9, my - 14],
                [mx + 2, my],
                [mx - 4, my + 15],
              ],
              [[2.4, neg]],
            );
            fio(
              g,
              [
                [mx + 2, my],
                [mx + 13, my - 5],
              ],
              [[2.4, neg]],
            );
          });
        else
          for (const [dx, dy, z, q] of C) {
            const w = eo(u),
              x = mx + dx + (X - mx) * w,
              y = my + dy + (Y - my) * w;
            comA(g, tm > V ? 1 - (tm - V) / 330 : 1, () =>
              em(
                g,
                x + (tm > V ? (dx * 2 * (tm - V)) / 330 : 0),
                y + (tm > V ? (dy * 2 * (tm - V)) / 330 : 0),
                r.a + (tm > V ? q : (q - 3) * 0.2),
                1,
                1,
                () => {
                  poly(
                    g,
                    [
                      [z * 1.7, 0],
                      [-z * 0.7, -z * 0.7],
                      [-z, z * 0.5],
                    ],
                    neg,
                  );
                  poly(
                    g,
                    [
                      [z * 1.5, 0],
                      [-z * 0.6, -z * 0.54],
                      [-z * 0.8, z * 0.38],
                    ],
                    pv[2],
                  );
                  poly(
                    g,
                    [
                      [z * 1.4, 0],
                      [-z * 0.5, -z * 0.45],
                      [-z * 0.2, 0],
                    ],
                    '#fff',
                  );
                },
              ),
            );
          }
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        risco(X, Y, 8, V7, { ang: r.a, ab: 0.9, v: 220 });
        hit && hit();
      }, V);
    },
    /* 2 · o corpo solta uma coroa de espinhos que cresce e recolhe */
    tv2: (s, t, c, hit) => {
      hit && hit();
      f3(2300, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.03, 0.15),
          u = mola3(clamp01(tm / 260)),
          pul = 1 + 0.12 * Math.sin(tm / 130),
          n = 14;
        comA(g, a, () => {
          for (const fr of [0, 1])
            for (let i = 0; i < n; i++) {
              const z = (i / n) * TAU + tm / 2600;
              if (Math.sin(z) > 0 != fr) continue;
              const q = (i % 2 ? 40 : 29) * u * pul;
              em(
                g,
                x + Math.cos(z) * 17,
                y + 6 + Math.sin(z) * 9,
                Math.atan2(Math.sin(z) * 0.7 - 0.35, Math.cos(z)),
                1,
                1,
                () => espinhoG(g, q, 5.4),
              );
            }
        });
        glow3(x, y, 58, pv[1], 0.4 * a);
      });
    },
    /* 3 · gancho rasga e volta trazendo uma esfera de sangue */
    tv3: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = 150;
      f3(V + 420, (g, k, tm) => {
        const A1 = ecen(s),
          X = ecen(t),
          u = tm < V ? eo(tm / V) : 1 - ei((tm - V) / 420),
          p = [A1[0] + (X[0] - A1[0]) * u, A1[1] + (X[1] - A1[1]) * u + Math.sin(u * Math.PI) * 10];
        elos(g, linhaP(A1, p, Math.max(2, Math.round((r.D * u) / 9))), 6);
        em(g, ...p, r.a, 1, 1, () => {
          g.lineCap = 'round';
          for (const [w, q] of [
            [11, neg],
            [7, pv[1]],
            [2.6, '#ffd0c8'],
          ]) {
            g.strokeStyle = q;
            g.lineWidth = w;
            g.beginPath();
            g.moveTo(-4, 0);
            g.lineTo(9, 0);
            g.arc(9, 10, 10, -1.57, 1.9);
            g.stroke();
          }
        });
        if (tm > V) {
          const [a, b] = p;
          disc(g, a, b, 12, '#3a0410');
          disc(g, a, b, 9.6, '#c01030');
          disc(g, a - 3, b - 3, 3.6, '#ffd0d4');
          for (let i = 0; i < 3; i++)
            disc(
              g,
              a + Math.cos(r.a) * (13 + i * 9),
              b + Math.sin(r.a) * (13 + i * 9) + Math.sin(tm / 40 + i) * 3,
              5 - i,
              '#c01030',
            );
          glow3(a, b, 30, pv[1], 0.6);
        }
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        eCut(X, Y, 34, r.a + 2, 2.8, V7, { w: 13 });
        risco(X, Y, 7, V7, { ang: r.a + 3.14, ab: 0.8, v: 190 });
        hit && hit();
      }, V);
      setTimeout(() => {
        const [x, y] = ecen(s);
        f3(320, (g, k) => brilho(g, V7, x, y, 34 * (1 + k), 1 - k));
      }, V + 400);
    },
    /* 4 · correntes com âncoras saem em roda e puxam de volta */
    tv4: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        n = 8,
        V = 230;
      f3(V + 460, (g, k, tm) => {
        const u = tm < V ? eo(tm / V) : tm < V + 110 ? 1 : 1 - ei((tm - V - 110) / 350),
          gi = tm / 1300;
        for (let i = 0; i < n; i++) {
          const z = (i / n) * TAU + gi,
            d = R * 1.08 * u,
            X = x + Math.cos(z) * d,
            Y = y - 14 + Math.sin(z) * d * 0.52;
          const L = linhaP([x, y - 14], [X, Y], Math.max(2, Math.round(d / 11))).map((p, j, A0) => [
            p[0],
            p[1] + Math.sin((j / A0.length) * Math.PI) * (tm < V ? 0 : 9),
          ]);
          elos(g, L, 7);
          em(g, X, Y, Math.atan2(Math.sin(z) * 0.52, Math.cos(z)), 1, 1, () => {
            for (const [w, q] of [
              [9, neg],
              [5.4, pv[2]],
            ]) {
              g.strokeStyle = q;
              g.lineWidth = w;
              g.lineCap = 'round';
              g.beginPath();
              g.moveTo(-7, 0);
              g.lineTo(13, 0);
              g.moveTo(2, -15);
              g.quadraticCurveTo(17, -10, 14, 0);
              g.quadraticCurveTo(17, 10, 2, 15);
              g.stroke();
            }
          });
        }
      });
      setTimeout(() => {
        onda(x, y, R, V7, { w: 8 });
        if (s === P) shake(5);
        hit && hit();
      }, V);
    },
    /* 5 · duas serpentes de fogo escuro sobem em hélice */
    tv5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      f3(980, (g, k, tm) => {
        const a = env(k, 0.08, 0.35),
          al = 128 * eo(Math.min(1, k * 2)),
          r = R * 0.55 * (0.5 + 0.5 * eo(Math.min(1, k * 2.4)));
        for (const fr of [0, 1])
          for (let j = 0; j < 2; j++)
            for (let i = 0; i < 13; i++) {
              const u = i / 12,
                z = u * 7.4 + j * Math.PI - tm / 130;
              if (Math.sin(z) > 0 != fr) continue;
              comA(g, a * (1 - u * 0.4) * (fr ? 1 : 0.7), () =>
                chama4(
                  g,
                  V7,
                  x + Math.cos(z) * r * (1 - u * 0.35),
                  y + 4 - al * u + Math.sin(z) * r * 0.4,
                  42 - 14 * u,
                  14,
                  tm,
                  ((i + j) % 7) / 7,
                ),
              );
            }
        glow3(x, y - al * 0.5, 86, pv[1], 0.5 * a);
      });
      setTimeout(() => {
        for (let i = 0; i < 11; i++) {
          const z = (i / 11) * TAU;
          f3(460, (g, k, tm) => {
            const d = R * (0.3 + 0.75 * eo(k));
            chama4(
              g,
              V7,
              x + Math.cos(z) * d,
              y + 5 + Math.sin(z) * d * 0.5,
              58 * (1 - k * 0.55),
              16,
              tm,
              i / 11,
              1 - k * k,
            );
          });
        }
        onda(x, y, R * 1.1, V7, { w: 9 });
        brasaChao(x, y, R * 0.8, V7, 1100);
        if (s === P) shake(5);
        hit && hit();
      }, 170);
    },
    /* 6 · marca da mão em sangue no chão; o sangue sobe pelo corpo */
    tv6: (s, t, c, hit) => {
      hit && hit();
      f3(
        1900,
        (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.05, 0.25),
            u = eo(clamp01(tm / 160));
          comA(g, a, () =>
            em(g, x, y + 2, 0, 1.5 * u, 0.8 * u, () => {
              const mao = (m, q) => {
                g.fillStyle = q;
                g.beginPath();
                g.ellipse(0, 9, 19 * m, 20 * m, 0, 0, TAU);
                g.fill();
                for (const [a1, L, w] of [
                  [-2.05, 33, 6],
                  [-1.77, 41, 6.4],
                  [-1.5, 44, 6.6],
                  [-1.2, 38, 6.2],
                  [-0.42, 32, 7],
                ])
                  fio(
                    g,
                    [
                      [Math.cos(a1) * 12, 7 + Math.sin(a1) * 13],
                      [Math.cos(a1) * L, 7 + Math.sin(a1) * L],
                    ],
                    [[w * 2 * m, q]],
                  );
              };
              mao(1.22, neg);
              mao(1, '#a80c28');
              comA(g, 0.8, () => mao(0.62, '#f0405a'));
            }),
          );
        },
        { ground: 1 },
      );
      f3(
        1700,
        (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.1, 0.25);
          for (let i = 0; i < 9; i++) {
            const u = (tm / 760 + i / 9) % 1,
              z = i * 2.4,
              X = x + Math.cos(z) * (27 - 9 * u),
              Y = y + 20 - 66 * u;
            comA(g, a * Math.sin(u * Math.PI), () => {
              fio(
                g,
                [
                  [X, Y + 17],
                  [X, Y],
                ],
                [
                  [5, '#6a0818'],
                  [2.4, '#f0405a'],
                ],
              );
              disc(g, X, Y, 5.4, '#6a0818');
              disc(g, X, Y, 4, '#e02040');
              disc(g, X - 1.2, Y - 1.4, 1.4, '#fff');
            });
          }
          glow3(x, y, 58, pv[1], 0.4 * a);
        },
        { delay: 140 },
      );
    },
    /* 7 · mangual: a bola de espinhos gira no alto e desce */
    tv7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 400,
        bola = (g, X, Y, z, rt) =>
          em(g, X, Y, rt, 1, 1, () => {
            for (let i = 0; i < 10; i++)
              em(g, 0, 0, (i / 10) * TAU, 1, 1, () => {
                poly(
                  g,
                  [
                    [z * 0.7, -z * 0.34],
                    [z * 1.62, 0],
                    [z * 0.7, z * 0.34],
                  ],
                  neg,
                );
                poly(
                  g,
                  [
                    [z * 0.75, -z * 0.22],
                    [z * 1.48, 0],
                    [z * 0.75, z * 0.06],
                  ],
                  '#ffc8c0',
                );
              });
            disc(g, 0, 0, z * 1.05, neg);
            disc(g, 0, 0, z * 0.92, pv[0]);
            disc(g, -z * 0.15, -z * 0.18, z * 0.66, pv[1]);
            disc(g, -z * 0.3, -z * 0.34, z * 0.26, pv[2]);
            for (let i = 0; i < 5; i++) {
              const q = i * 1.257 + 0.5;
              poly(
                g,
                [
                  [Math.cos(q) * z * 0.4 - 3, Math.sin(q) * z * 0.4],
                  [Math.cos(q) * z * 0.4, Math.sin(q) * z * 0.4 - 6],
                  [Math.cos(q) * z * 0.4 + 3, Math.sin(q) * z * 0.4],
                ],
                '#ffc8c0',
              );
            }
          });
      f3(V + 520, (g, k, tm) => {
        const u = clamp01(tm / V),
          f = tm > V + 260 ? 1 - (tm - V - 260) / 260 : 1,
          hx = x,
          hy = y - 150,
          q = u < 0.7 ? u / 0.7 : 1,
          d = u < 0.7 ? 62 : 62 * (1 - (u - 0.7) / 0.3),
          z = -1.57 + q * 9,
          X = u < 0.7 ? hx + Math.cos(z) * d : hx + Math.cos(z) * d,
          Y =
            u < 0.7
              ? hy + Math.sin(z) * 22
              : hy + Math.sin(z) * 22 + (150 - 24 - Math.sin(z) * 22) * ei((u - 0.7) / 0.3);
        comA(g, f, () => {
          elos(g, linhaP([hx, hy], [X, Y], Math.max(3, Math.round(Math.hypot(X - hx, Y - hy) / 11))), 7);
          bola(g, X, Y, 27, tm < V ? tm / 60 : 0);
        });
        glow3(X, Y, 60, pv[1], 0.5 * f);
      });
      setTimeout(() => {
        hit && hit();
        eCrack(x, y, R * 1.1, V7);
        onda(x, y, R * 1.2, V7, { w: 12 });
        lascas(x, y - 6, 12, pedraC, { v: 210, up: 190, s: 8 });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          f3(620, (g, k) =>
            comA(g, k > 0.6 ? (1 - k) * 2.5 : 1, () =>
              em(g, x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.28, -1.57 + Math.cos(a) * 0.7, 1, 1, () =>
                espinhoG(g, 38 * mola3(k * 3), 7),
              ),
            ),
          );
        }
        if (s === P) shake(9);
      }, V);
    },
    /* 8 · dama de ferro: duas metades fecham em volta */
    tv8: (s, t, c, hit) => {
      hit && hit();
      f3(4200, (g, k, tm) => {
        const [x, y] = ecen(s),
          u = ei(clamp01((tm - 90) / 260)),
          a = env(k, 0.02, 0.12) * (tm > 1000 ? 0.5 : 1),
          ab = 38 * (1 - u);
        for (const q of [-1, 1])
          comA(g, a, () =>
            em(g, x + q * ab, y - 2, 0, q, 1, () => {
              const f = m => {
                g.beginPath();
                g.moveTo(0, -46 * m);
                g.quadraticCurveTo(17 * m, -45 * m, 18 * m, -29 * m);
                g.quadraticCurveTo(18 * m, -21 * m, 13 * m, -17 * m);
                g.quadraticCurveTo(29 * m, -8 * m, 28 * m, 10 * m);
                g.lineTo(23 * m, 33 * m);
                g.lineTo(0, 35 * m);
                g.closePath();
              };
              g.fillStyle = neg;
              f(1.08);
              g.fill();
              g.fillStyle = '#3a4252';
              f(1);
              g.fill();
              g.save();
              f(1);
              g.clip();
              g.fillStyle = '#6a7488';
              g.fillRect(13, -50, 6, 100);
              g.fillStyle = pv[1];
              for (const Y of [-20, 6, 26]) g.fillRect(0, Y, 40, 4);
              g.restore();
              disc(g, 7, -31, 3.4, pv[2]);
              disc(g, 7, -31, 1.5, '#fff');
              if (ab > 1)
                for (let i = 0; i < 5; i++)
                  poly(
                    g,
                    [
                      [0, -28 + i * 13],
                      [0, -21 + i * 13],
                      [-13, -24.5 + i * 13],
                    ],
                    '#ffc8c0',
                  );
              else for (let i = 0; i < 4; i++) disc(g, 21, -4 + i * 10, 2, '#ffc8c0');
            }),
          );
        if (tm > 350 && tm < 620)
          comA(g, 1 - (tm - 350) / 270, () =>
            fio(
              g,
              [
                [x, y - 50],
                [x, y + 34],
              ],
              [
                [14 * (1 - (tm - 350) / 270), pv[2]],
                [5, '#fff'],
              ],
            ),
          );
        glow3(x, y, 54, pv[1], 0.25 * a);
      });
    },
    /* 9 · três lanças vêm de lados diferentes e cruzam no alvo */
    tv9: (s, t, c, hit) => {
      [-2.3, -0.85, -1.57].forEach((z, i) => {
        f3(
          620 - i * 60,
          (g, k, tm) => {
            const [X, Y] = ecen(t),
              u = clamp01(tm / 80),
              d = 118 * (1 - u * u) + 6,
              f = k > 0.6 ? (1 - k) / 0.4 : 1;
            comA(g, f, () =>
              em(
                g,
                X + Math.cos(z) * d,
                Y + Math.sin(z) * d,
                z + Math.PI + (u >= 1 ? Math.sin(tm / 14) * 0.05 * Math.max(0, 1 - tm / 260) : 0),
                1,
                1,
                () => {
                  if (u < 1)
                    fio(
                      g,
                      [
                        [-60, 0],
                        [-120, 0],
                      ],
                      [
                        [7, pv[1], 0.5],
                        [2, '#fff', 0.7],
                      ],
                    );
                  fio(
                    g,
                    [
                      [-76, 0],
                      [2, 0],
                    ],
                    [
                      [8, neg],
                      [4.6, '#5a2028'],
                      [1.4, '#b06058'],
                    ],
                  );
                  poly(
                    g,
                    [
                      [24, 0],
                      [-3, -10],
                      [-10, 0],
                      [-3, 10],
                    ],
                    neg,
                  );
                  poly(
                    g,
                    [
                      [21, 0],
                      [-3, -7.4],
                      [-7, 0],
                    ],
                    '#ffe0d8',
                  );
                  poly(
                    g,
                    [
                      [21, 0],
                      [-3, 7.4],
                      [-7, 0],
                    ],
                    pv[1],
                  );
                  for (const q of [-1, 1])
                    poly(
                      g,
                      [
                        [-10, 0],
                        [-22, q * 10],
                        [-17, 0],
                      ],
                      pv[2],
                    );
                },
              ),
            );
          },
          { delay: 20 + i * 75 },
        );
        setTimeout(
          () => {
            const [X, Y] = ecen(t);
            risco(X, Y, 6, V7, { ang: z + Math.PI, ab: 0.6, v: 220 });
          },
          100 + i * 75,
        );
      });
      setTimeout(() => hit && hit(), 100);
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(300, (g, k) => clarao4(g, V7, X, Y, 28, k));
        if (s === P) shake(4);
      }, 260);
    },
    /* 10 · espinheiro gigante nasce em espiral e se abre como coroa */
    tv10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 300,
        L = Array.from({ length: 24 }, (_, i) => {
          const u = i / 23,
            a = i * 2.05,
            d = R * (0.14 + 0.82 * u);
          return [
            Math.cos(a) * d,
            Math.sin(a) * d * 0.5,
            74 + 62 * (1 - u) + rnd(-8, 12),
            -1.57 + Math.cos(a) * (0.25 + 0.75 * u),
            9 + 5 * (1 - u),
            i * 11,
            Math.cos(a) < 0 ? -1 : 1,
          ];
        }).sort((a, b) => a[1] - b[1]);
      f3(
        V,
        (g, k, tm) => {
          for (let j = 0; j < 5; j++) {
            const z = j * 1.257 + tm / 260;
            const P0 = [];
            for (let i = 0; i <= 12; i++) {
              const u = i / 12,
                d = R * 1.1 * (1 - u) * (1 - k * 0.3) + 4;
              P0.push([x + Math.cos(z + u * 2.6) * d, y + Math.sin(z + u * 2.6) * d * 0.5]);
            }
            comA(g, k, () =>
              fio(g, P0, [
                [11, neg],
                [6, pv[1]],
                [2, pv[2]],
              ]),
            );
          }
        },
        { ground: 1 },
      );
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(16);
        f3(1250, (g, k, tm) => {
          for (const [dx, dy, h, z, w, d, q] of L) {
            const u = mola3(clamp01((tm - d) / 240)) * (k > 0.78 ? 1 - ((k - 0.78) / 0.22) * 0.7 : 1);
            if (u > 0)
              comA(g, k > 0.82 ? (1 - k) / 0.18 : 1, () =>
                em(g, x + dx, y + dy, z, 1, q, () => espinhoG(g, h * u, w * 1.25)),
              );
          }
          glow3(x, y - 40, 130, pv[1], 0.5 * (1 - k));
        });
        f3(420, (g, k) => clarao4(g, V7, x, y - 22, 60, k));
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.22), V7, { delay: i * 100, w: 13, life: 620 });
        lascas(
          x,
          y - 20,
          18,
          (g, z) => {
            disc(g, 0, 0, z * 0.7, '#3a0410');
            disc(g, 0, 0, z * 0.5, '#e02040');
          },
          { v: 320, up: 170, s: 9, life: 900, g: 420 },
        );
        eCrack(x, y, R, V7, { life: 2000 });
      }, V);
    },

    /* ======================== JURAMENTO SAGRADO ======================== */
    /* 1 · martelo de luz arremessado, gira e estoura em cruz */
    tj1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(130, r.D / 0.5),
        L = [];
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          x = r.x + (X - r.x) * k,
          y = r.y - 6 + (Y - r.y + 6) * k - 34 * Math.sin(k * Math.PI);
        L.push([x, y]);
        if (L.length > 8) L.shift();
        fio(g, L, [
          [22, pj[1], 0.35],
          [9, pj[2], 0.6],
          [3, '#fff'],
        ]);
        em(g, x, y, tm / 42, 1, 1, () => {
          g.translate(-14, 0);
          ARMA73.martelo(g, 34);
        });
        glow3(x, y, 40, pj[1], 0.6);
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(340, (g, k) => {
          nucleo(g, J, X, Y, 34 * (1 - k * 0.4), 1 - k);
          comA(g, 1 - k, () => em(g, X, Y, 0, 1, 1, () => cruzJ(g, 14 + 32 * eo(k))));
        });
        onda(X, Y + 16, 36, J, { w: 5 });
        hit && hit();
      }, V);
    },
    /* 2 · piso de catedral acende em volta do paladino, laje por laje */
    tj2: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (!c.start) {
        const a = Math.random() * TAU,
          X = c.x + Math.cos(a) * R * 0.62,
          Y = c.y + Math.sin(a) * R * 0.31;
        f3(480, (g, k) =>
          comA(g, 1 - k, () =>
            soma(g, () => {
              g.fillStyle = pj[1];
              g.beginPath();
              g.moveTo(X - 13, Y);
              g.lineTo(X, Y + 7);
              g.lineTo(X + 13, Y);
              g.lineTo(X + 13, Y - 70 * eo(k));
              g.lineTo(X - 13, Y - 70 * eo(k));
              g.fill();
              g.fillStyle = '#fff';
              g.fillRect(X - 3, Y - 70 * eo(k), 6, 70 * eo(k));
            }),
          ),
        );
        hit && setTimeout(hit, 60);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const a = env(k, 0.05, 0.08),
            n = 7,
            z = (R * 2) / n;
          comA(g, a, () => em(g, c.x, c.y, 0.785, 1, 1, () => 0));
          comA(g, a, () =>
            em(g, c.x, c.y, 0, 1, 0.5, () =>
              em(g, 0, 0, 0.785, 1, 1, () => {
                for (let i = 0; i < n; i++)
                  for (let j = 0; j < n; j++) {
                    const X = (i - (n - 1) / 2) * z * 0.74,
                      Y = (j - (n - 1) / 2) * z * 0.74,
                      d = Math.hypot(X, Y) / R;
                    if (d > 0.95) continue;
                    const u = clamp01((tm - d * 420) / 220),
                      br = 0.5 + 0.5 * Math.sin(tm / 260 - d * 6),
                      cz = i === 3 || j === 3,
                      w = z * 0.34 * u;
                    g.fillStyle = '#6a4210';
                    g.fillRect(X - w - 1.4, Y - w - 1.4, w * 2 + 2.8, w * 2 + 2.8);
                    g.fillStyle = cz ? '#fff4cc' : (i + j) % 2 ? '#e8b440' : '#c98a2a';
                    g.fillRect(X - w, Y - w, w * 2, w * 2);
                    comA(g, br * 0.55, () => {
                      g.fillStyle = '#fff';
                      g.fillRect(X - w, Y - w, w * 2, w * 2);
                    });
                  }
              }),
            ),
          );
          glow3(c.x, c.y, R * 1.1, pj[1], 0.3 * a);
        },
        { ground: 1 },
      );
    },
    /* 3 · três escudos de luz formam um triângulo que gira */
    tj3: (s, t, c, hit) => {
      hit && hit();
      f3(4400, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.03, 0.1),
          ouroE = ['#6a4210', '#e8b440', '#ffe9a0', '#ffffff'];
        for (const fr of [0, 1])
          for (let i = 0; i < 3; i++) {
            const z = (i * TAU) / 3 + tm / 760,
              u = mola3(clamp01((tm - i * 90) / 340)),
              R = 38;
            if (Math.sin(z) > 0 != fr || u <= 0) continue;
            comA(g, a * (fr ? 0.84 : 0.5), () =>
              em(
                g,
                x + Math.cos(z) * R,
                y - 2 + Math.sin(z) * 13 - 60 * (1 - u),
                0,
                Math.max(0.22, Math.abs(Math.sin(z))),
                1,
                () => escudoA(g, 17, ouroE, '#fff8e0'),
              ),
            );
            glow3(x + Math.cos(z) * R, y + Math.sin(z) * 13, 26, pj[1], 0.35 * a);
          }
      });
    },
    /* 4 · pomba branca desce em espiral e pousa em luz */
    tj4: (s, t, c, hit) => {
      f3(900, (g, k, tm) => {
        const [x, y] = ecen(s),
          u = Math.min(1, tm / 620),
          z = u * 5.6,
          r = 58 * (1 - u),
          X = x + Math.cos(z) * r,
          Y = y - 118 * (1 - u) - 20 + Math.sin(z) * r * 0.3,
          f = tm > 620 ? 1 - (tm - 620) / 280 : Math.min(1, tm / 90),
          b = Math.sin(tm / 48),
          d = Math.sin(z) > 0 ? -1 : 1;
        const tr = [];
        for (let i = 0; i < 12; i++) {
          const w = Math.max(0, u - i * 0.022),
            q = w * 5.6,
            m = 58 * (1 - w);
          tr.push([x + Math.cos(q) * m, y - 118 * (1 - w) - 20 + Math.sin(q) * m * 0.3]);
        }
        comA(g, f, () => {
          fio(g, tr, [
            [9, pj[1], 0.35],
            [3, '#fff', 0.8],
          ]);
          em(g, X, Y, 0, d * 1.25, 1.25, () => {
            const asa = (m, q) => {
              g.fillStyle = q;
              g.beginPath();
              g.moveTo(5, -2);
              g.quadraticCurveTo(2, -20 * b - 6 * m, -10 - 4 * m, -26 * b - 4 * m);
              g.quadraticCurveTo(-18, -12 * b, -9, 2);
              g.fill();
            };
            g.fillStyle = '#a07a2a';
            g.beginPath();
            g.ellipse(0, 0, 16, 7.6, -0.1, 0, TAU);
            g.fill();
            poly(
              g,
              [
                [-13, -3],
                [-29, -6],
                [-27, 5],
                [-12, 4],
              ],
              '#a07a2a',
            );
            g.fillStyle = '#fff';
            g.beginPath();
            g.ellipse(0, 0, 14, 6, -0.1, 0, TAU);
            g.fill();
            poly(
              g,
              [
                [-12, -2],
                [-26, -4],
                [-25, 3],
                [-11, 3],
              ],
              '#f4ecd8',
            );
            disc(g, 14, -5, 6, '#a07a2a');
            disc(g, 14, -5, 4.7, '#fff');
            poly(
              g,
              [
                [18, -5],
                [24, -3],
                [18, -2],
              ],
              '#e8902a',
            );
            disc(g, 15, -6, 1.1, '#2a1a08');
            asa(1, '#a07a2a');
            asa(0, '#ffffff');
          });
        });
        glow3(X, Y, 40, pj[1], 0.6 * f);
      });
      setTimeout(() => {
        const [x, y] = ecen(s);
        f3(620, (g, k) => {
          nucleo(g, J, x, y, 50 * (1 - k * 0.3), 1 - k);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU,
              d = 20 + 38 * eo(k);
            comA(g, 1 - k, () => em(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 0, 1, 1, () => cruzJ(g, 8)));
          }
        });
        onda(x, y + 16, 56, J, { w: 7 });
        hit && hit();
      }, 560);
    },
    /* 5 · cavaleiro de luz galopa pela linha com a lança em riste */
    tj5: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy),
        d = Math.cos(a) < 0 ? -1 : 1,
        V = 400,
        an = d > 0 ? a : a - Math.PI;
      f3(V + 160, (g, k, tm) => {
        const u = Math.min(1.12, tm / V),
          x = sx + Math.cos(a) * D * u,
          y = sy + Math.sin(a) * D * u - 16,
          f = tm > V ? 1 - (tm - V) / 160 : Math.min(1, tm / 60);
        fio(
          g,
          [
            [sx, sy],
            [x, y + 16],
          ],
          [
            [30 * f, pj[1], 0.3],
            [12 * f, pj[2], 0.5],
            [4 * f, '#fff', 0.8],
          ],
        );
        for (let i = 2; i >= 0; i--) {
          const X = x - Math.cos(a) * i * 19,
            Y = y - Math.sin(a) * i * 19;
          bicho73(g, 'cavalo', J, X, Y, 112, {
            flip: d < 0,
            a: f * (i ? 0.25 : 1),
            rot: an + d * Math.sin(tm / 38) * 0.07,
            luz: i ? 0 : 0.3,
          });
        }
        comA(g, f, () =>
          em(g, x, y - 12, an, d, 1, () => {
            poly(
              g,
              [
                [-30, -5],
                [14, -12],
                [104, -4],
                [14, 5],
              ],
              '#6a4210',
            );
            poly(
              g,
              [
                [-28, -4],
                [14, -9.4],
                [98, -4],
                [14, 2],
              ],
              '#ffe9a0',
            );
            poly(
              g,
              [
                [14, -8],
                [98, -4],
                [14, -3],
              ],
              '#fff',
            );
            em(g, 14, -3.4, 0, 0.5, 1, () => {
              disc(g, 0, 0, 15, '#6a4210');
              disc(g, 0, 0, 12, '#e8b440');
              disc(g, 0, 0, 5, '#fff');
            });
          }),
        );
        glow3(x, y, 72, pj[1], 0.5 * f);
      });
      for (let i = 1; i < 6; i++)
        setTimeout(
          () => {
            const X = sx + (Math.cos(a) * D * i) / 5.5,
              Y = sy + (Math.sin(a) * D * i) / 5.5 + 16;
            onda(X, Y, 24, J, { w: 5, life: 300 });
          },
          (V * i) / 6,
        );
      setTimeout(() => {
        risco(ex, ey, 11, J, { ang: a, ab: 0.5, v: 300 });
        if (s === P) shake(4);
        hit && hit();
      }, V * 0.6);
    },
    /* 6 · cometa alado: asas abertas no voo e corrente de luz no alvo */
    tj6: (s, t, c, hit) => {
      const [x0, y0] = (c && c.de) || ecen(s),
        V = 300,
        [X, Y] = ecen(t),
        an = Math.atan2(Y - y0, X - x0);
      f3(V + 200, (g, k, tm) => {
        const u = Math.min(1, tm / V),
          x = x0 + (X - x0) * u,
          y = y0 + (Y - y0) * u - 46 * Math.sin(u * Math.PI),
          f = tm > V ? 1 - (tm - V) / 200 : 1,
          b = Math.sin(tm / 60) * 0.25;
        comA(g, f, () => {
          em(g, x, y, an, 1, 1, () => {
            for (const [L, w, q] of [
              [130, 25, pj[1]],
              [104, 16, pj[2]],
              [70, 8, '#fff'],
            ])
              comA(g, q === '#fff' ? 1 : 0.6, () => {
                g.fillStyle = q;
                g.beginPath();
                g.moveTo(w * 0.6, 0);
                g.quadraticCurveTo(0, -w, -L, Math.sin(tm / 30) * 6);
                g.quadraticCurveTo(0, w, w * 0.6, 0);
                g.fill();
              });
          });
          for (const q of [-1, 1]) em(g, x, y - 6, 0, 1, 1, () => asaL(g, q, 70, 6, -1.25 + b, 0.3));
        });
        glow3(x, y, 70, pj[1], 0.6 * f);
      });
      setTimeout(() => {
        onda(X, Y + 16, 58, J, { w: 9 });
        f3(340, (g, k) => clarao4(g, J, X, Y, 34, k));
        if (s === P) shake(5);
        hit && hit();
        f3(1500, (g, k, tm) => {
          const [a1, b1] = efeet(t),
            f = env(k, 0.08, 0.2);
          comA(g, f, () => {
            for (const h of [-8, -26]) {
              const P0 = Array.from({ length: 13 }, (_, i) => {
                const z = (i / 12) * Math.PI + (tm / 1400) * (h < -10 ? -1 : 1);
                return [a1 + Math.cos(z) * 21, b1 + h + Math.sin(z) * 8];
              });
              elos(g, P0, 5.6, pj[1], '#fff4cc');
            }
          });
          glow3(a1, b1 - 16, 36, pj[1], 0.4 * f);
        });
      }, V);
    },
    /* 7 · bigorna e martelo: três batidas de bênção */
    tj7: (s, t, c, hit) => {
      hit && hit();
      const BT = [330, 590, 850];
      f3(1350, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.1, 0.2),
          Y = y - 66;
        let z = -1.15;
        for (const b of BT) {
          const d = tm - b;
          if (d > -150 && d <= 0) z = -1.15 + 1.2 * ei((d + 150) / 150);
          else if (d > 0 && d < 110) z = 0.05 - 1.2 * eo(d / 110);
        }
        comA(g, a, () => {
          em(g, x, Y, 0, 1.1, 1.1, () => {
            const f = m => {
              g.beginPath();
              g.moveTo(-34 * m, -8 * m);
              g.lineTo(24 * m, -8 * m);
              g.lineTo(24 * m, 2 * m);
              g.quadraticCurveTo(10 * m, 5 * m, 9 * m, 12 * m);
              g.lineTo(17 * m, 21 * m);
              g.lineTo(-17 * m, 21 * m);
              g.lineTo(-9 * m, 12 * m);
              g.quadraticCurveTo(-11 * m, 4 * m, -34 * m, -8 * m);
              g.fill();
            };
            g.fillStyle = '#4a2c08';
            f(1.1);
            g.fillStyle = '#c98a2a';
            f(1);
            g.fillStyle = '#fff0b8';
            g.fillRect(-28, -8, 51, 4);
          });
          em(g, x + 42, Y - 22, z + Math.PI, 1, -1, () => ARMA73.martelo(g, 34));
        });
        glow3(x, Y, 48, pj[1], 0.5 * a);
      });
      BT.forEach((b, i) =>
        setTimeout(() => {
          const [x, y] = ecen(s);
          risco(x + 2, y - 76, 9 + i * 3, J, { ang: -1.57, ab: 1.3, v: 200 + i * 40, g: 380 });
          onda(x, y + 16, 44 + i * 14, J, { w: 6 + i });
          f3(200, (g, k) => nucleo(g, J, x, y - 72, 26, 1 - k));
        }, b),
      );
    },
    /* 8 · a balança pende e a espada desce */
    tj8: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 460;
      f3(V + 200, (g, k, tm) => {
        const a = env(k, 0.12, 0.2),
          z = 0.42 * eo(clamp01((tm - 110) / 210)),
          Y = y - 118;
        comA(g, a, () => {
          fio(
            g,
            [
              [x, Y - 12],
              [x, Y + 62],
            ],
            [
              [8, '#4a2c08'],
              [4.6, '#e8b440'],
              [1.6, '#fff'],
            ],
          );
          disc(g, x, Y - 14, 7, '#4a2c08');
          disc(g, x, Y - 14, 5, '#ffe9a0');
          const w = 54,
            A1 = [x - Math.cos(z) * w, Y + Math.sin(z) * w],
            B1 = [x + Math.cos(z) * w, Y - Math.sin(z) * w];
          fio(
            g,
            [A1, [x, Y - 5], B1],
            [
              [8, '#4a2c08'],
              [4.6, '#e8b440'],
              [1.6, '#fff'],
            ],
          );
          for (const [i, p] of [A1, B1].entries()) {
            for (const q of [-15, 15]) fio(g, [p, [p[0] + q, p[1] + 31]], [[1.8, '#ffe9a0']]);
            g.fillStyle = '#4a2c08';
            g.beginPath();
            g.arc(p[0], p[1] + 30, 19, 0, Math.PI);
            g.fill();
            g.fillStyle = '#e8b440';
            g.beginPath();
            g.arc(p[0], p[1] + 31, 16, 0, Math.PI);
            g.fill();
            if (i) petalaP(g, p[0], p[1] + 28);
            else {
              disc(g, p[0], p[1] + 23, 9, '#3a0410');
              disc(g, p[0], p[1] + 23, 7, '#e02040');
            }
          }
        });
        glow3(x, Y, 74, pj[1], 0.5 * a);
      });
      function petalaP(g, X, Y) {
        em(g, X, Y, -0.7, 1, 1, () => {
          g.fillStyle = '#a07a2a';
          g.beginPath();
          g.ellipse(4, 0, 15, 5, 0, 0, TAU);
          g.fill();
          g.fillStyle = '#fff';
          g.beginPath();
          g.ellipse(4, 0, 13, 3.6, 0, 0, TAU);
          g.fill();
        });
      }
      f3(
        V,
        (g, k) =>
          comA(g, k * 0.8, () => {
            oval(g, x, y, R, R * 0.5, pj[1], 3);
            fio(
              g,
              [
                [x - R, y],
                [x + R, y],
              ],
              [[2, pj[2]]],
            );
            fio(
              g,
              [
                [x, y - R * 0.5],
                [x, y + R * 0.5],
              ],
              [[2, pj[2]]],
            );
          }),
        { ground: 1 },
      );
      setTimeout(() => {
        f3(980, (g, k, tm) => {
          const u = clamp01(tm / 120),
            f = k > 0.65 ? (1 - k) / 0.35 : 1;
          comA(g, f, () =>
            em(g, x, y - 112 - 260 * (1 - u * u), 1.57, 1, 1, () =>
              ARMA73.espada(g, 112, ['#6a4210', '#e8b440', '#ffe9a0', '#ffffff'], '#fff4cc'),
            ),
          );
          glow3(x, y - 50, 84, pj[1], 0.6 * f);
        });
        setTimeout(() => {
          hit && hit();
          onda(x, y, R * 1.2, J, { w: 11 });
          f3(340, (g, k) => clarao4(g, J, x, y - 10, 40, k));
          eCrack(x, y, R, J);
          risco(x, y - 8, 14, J, { v: 270 });
          if (s === P) shake(8);
        }, 120);
      }, V - 120);
    },
    /* 9 · três pares de asas de vidro abrem em camadas */
    tj9: (s, t, c, hit) => {
      hit && hit();
      f3(2300, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.04, 0.2),
          C = [
            ['#ffffff', '', '#e8b440'],
            ['#ffe9a0', '', '#c98a2a'],
            ['#d8f4ff', '', '#6ab8e8'],
          ];
        for (let j = 2; j >= 0; j--) {
          const u = mola3(clamp01((tm - j * 130) / 420)),
            b = Math.sin(tm / 260 + j) * 0.07;
          if (u > 0)
            for (const q of [-1, 1])
              comA(g, a * (0.95 - j * 0.12), () =>
                em(g, x + q * 5, y - 12 + j * 9, 0, u, u, () =>
                  asaL(g, q, 82 - j * 15, 5, -1.3 + j * 0.62 + b, 0.19, C[j]),
                ),
              );
        }
        for (let i = 0; i < 9; i++) {
          const w = (tm / 1300 + hsh(i)) % 1;
          comA(g, a * Math.sin(w * Math.PI), () =>
            em(g, x + (hsh(i + 4) - 0.5) * 120, y - 60 + 86 * w, w * 5 + i, 1, 1, () =>
              poly(g, estrelaP(4, 7, 1.6), '#fff'),
            ),
          );
        }
        glow3(x, y - 10, 90, pj[1], 0.4 * a);
      });
    },
    /* 10 · um templo inteiro desce: colunas em roda e o frontão por cima */
    tj10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        n = 8,
        V = 620,
        L = Array.from({ length: n }, (_, i) => {
          const a = (i / n) * TAU + 0.39;
          return [Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.42, i * 40];
        }).sort((a, b) => a[1] - b[1]);
      const col = (g, X, Y, h, w) => {
        g.fillStyle = '#6a4210';
        g.fillRect(X - w - 2, Y - h, w * 2 + 4, h + 2);
        g.fillStyle = '#e8d8b0';
        g.fillRect(X - w, Y - h, w * 2, h);
        g.fillStyle = '#fffdf2';
        g.fillRect(X - w, Y - h, w * 0.7, h);
        g.fillStyle = '#b89858';
        for (const q of [-0.2, 0.3, 0.75]) g.fillRect(X + w * q, Y - h, 2, h);
        for (const [a, b] of [
          [Y - h - 9, 10],
          [Y - 7, 10],
        ]) {
          g.fillStyle = '#6a4210';
          g.fillRect(X - w - 7, a - 1.5, w * 2 + 14, b + 3);
          g.fillStyle = '#ffe9a0';
          g.fillRect(X - w - 5, a, w * 2 + 10, b);
        }
      };
      f3(V + 760, (g, k, tm) => {
        const f = tm > V + 420 ? 1 - (tm - V - 420) / 340 : 1;
        for (const [dx, dy, d] of L) {
          const u = clamp01((tm - d) / 170);
          if (u > 0)
            comA(g, f * Math.min(1, u * 4), () => {
              const Y = y + dy - 260 * (1 - u * u);
              col(g, x + dx, Y + 5, 104, 11);
              if (u < 1)
                fio(
                  g,
                  [
                    [x + dx, Y - 110],
                    [x + dx, Y - 180],
                  ],
                  [[16, pj[1], 0.4]],
                );
            });
          if (u >= 1) glow3(x + dx, y + dy - 50, 34, pj[1], 0.3 * f);
        }
        const w = clamp01((tm - V + 170) / 170);
        if (w > 0)
          comA(g, f * Math.min(1, w * 3), () => {
            const Y = y - 116 - 230 * (1 - w * w),
              W = R * 1.08;
            poly(
              g,
              [
                [x - W - 5, Y + 23],
                [x + W + 5, Y + 23],
                [x + W + 5, Y + 2],
                [x, Y - 66],
                [x - W - 5, Y + 2],
              ],
              '#6a4210',
            );
            poly(
              g,
              [
                [x - W, Y + 19],
                [x + W, Y + 19],
                [x + W, Y + 5],
                [x - W, Y + 5],
              ],
              '#fff4cc',
            );
            poly(
              g,
              [
                [x - W, Y + 1],
                [x + W, Y + 1],
                [x, Y - 60],
              ],
              '#e8b440',
            );
            poly(
              g,
              [
                [x - W * 0.82, Y - 3],
                [x + W * 0.82, Y - 3],
                [x, Y - 51],
              ],
              '#fffdf2',
            );
            em(g, x, Y - 19, 0, 1, 1, () => cruzJ(g, 15, '#e8b440'));
            for (let i = -4; i <= 4; i++) {
              g.fillStyle = '#c98a2a';
              g.fillRect(x + i * W * 0.21 - 4, Y + 8, 8, 9);
            }
          });
      });
      L.forEach(([dx, dy, d]) =>
        setTimeout(() => {
          onda(x + dx, y + dy, 32, J, { w: 6, life: 300 });
          if (s === P || t === P) shake(2.5);
        }, d + 170),
      );
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(16);
        f3(780, (g, k) => {
          const w = R * 0.62 * (1 - ei(k));
          soma(g, () => {
            for (const [m, q, z] of [
              [1, pj[1], 0.5],
              [0.6, pj[2], 0.7],
              [0.28, '#fff', 1],
            ]) {
              g.globalAlpha = z * (1 - k);
              g.fillStyle = q;
              g.beginPath();
              g.ellipse(x, y, w * m, w * m * 0.5, 0, 0, Math.PI);
              g.lineTo(x - w * m, y - 130);
              g.lineTo(x + w * m, y - 130);
              g.fill();
            }
          });
        });
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.22), J, { delay: i * 100, w: 14, life: 640 });
        f3(420, (g, k) => clarao4(g, J, x, y - 20, 58, k));
        eCrack(x, y, R, J, { life: 1800 });
      }, V);
    },
  });
}
