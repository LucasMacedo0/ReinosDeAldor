import './guardiao.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { shake, ecen, efeet, hexA, rnd } from '../../efeitos/particulas.js';
import {
  oval,
  f3,
  ei,
  eo,
  glow3,
  disc,
  clamp01,
  TAU,
  poly,
  eCut,
  hsh,
  eCrack,
  ePuffs,
  PAL3,
} from '../../efeitos/pecas.js';
import { put4 } from '../../efeitos/pecas-folhas.js';
import { SKFX } from '../receitas.js';
import { clarao4, chama4 } from '../acabamento.js';
import { env, comA, onda, lascas, em, fio, mola3, bz, risco, eio, brilho, bicho73, rumo, soma } from './base.js';
import { ARMA73 } from './guerreiro.js';
/* NECROMANTE v73 — Ossos, Praga e Sangue: 30 habilidades, cada uma com o seu desenho */
const OSSC = ['#1c1710', '#8f8468', '#e8dfc6', '#fffdf4'];
/* osso comprido no eixo x */
const osso73 = (g, L, w = 5, c = OSSC) => {
  for (const [m, q] of [
    [1.5, c[0]],
    [1, c[2]],
  ]) {
    const e = (m - 1) * w;
    g.fillStyle = q;
    g.fillRect(-L / 2, -w * 0.5 - e * 0.8, L, w + e * 1.6);
    for (const s of [-1, 1]) for (const v of [-1, 1]) disc(g, (s * L) / 2, v * w * 0.62, w * 0.74 + e, q);
  }
  g.fillStyle = c[1];
  g.fillRect(-L / 2, w * 0.12, L, w * 0.38);
  g.fillStyle = c[3];
  g.fillRect(-L / 2, -w * 0.4, L, w * 0.2);
};
/* lança de osso serrilhada, ponta na direita */
const lancaO = (g, L, c = OSSC) => {
  const w = L * 0.1;
  const f = m => {
    const P0 = [[L * 0.5 + m * 3, 0]];
    for (let i = 0; i < 5; i++) {
      const x = L * (0.24 - i * 0.16);
      P0.push([x, -w * (1 - i * 0.1) - m], [x - L * 0.02, -w * 0.42 - m]);
    }
    P0.push([-L * 0.56 - m, 0]);
    for (let i = 4; i >= 0; i--) {
      const x = L * (0.24 - i * 0.16);
      P0.push([x - L * 0.02, w * 0.42 + m], [x, w * (1 - i * 0.1) + m]);
    }
    return P0;
  };
  poly(g, f(2), c[0]);
  poly(g, f(0), c[2]);
  poly(
    g,
    [
      [L * 0.5, 0],
      [-L * 0.5, 0],
      [-L * 0.4, w * 0.5],
      [L * 0.2, w * 0.8],
    ],
    c[1],
  );
  fio(
    g,
    [
      [-L * 0.4, -w * 0.16],
      [L * 0.42, -1],
    ],
    [[1.6, c[3]]],
  );
};
/* caveira de frente; b = boca aberta 0..1, olho = cor do olho */
const cav73 = (g, z, b = 0.3, olho = '#8affd0', c = OSSC) => {
  const f = m => {
    g.beginPath();
    g.arc(0, -z * 0.16, z * 0.82 * m, Math.PI * 0.86, Math.PI * 2.14);
    g.quadraticCurveTo(z * 0.8 * m, z * 0.42 * m, z * 0.44 * m, z * 0.5 * m);
    g.lineTo(-z * 0.44 * m, z * 0.5 * m);
    g.quadraticCurveTo(-z * 0.8 * m, z * 0.42 * m, -z * 0.78 * m, z * 0.14);
    g.fill();
  };
  const j = z * (0.52 + 0.42 * b);
  poly(
    g,
    [
      [-z * 0.46, j - z * 0.2],
      [z * 0.46, j - z * 0.2],
      [z * 0.36, j + z * 0.32],
      [-z * 0.36, j + z * 0.32],
    ],
    c[0],
  );
  poly(
    g,
    [
      [-z * 0.38, j - z * 0.14],
      [z * 0.38, j - z * 0.14],
      [z * 0.29, j + z * 0.24],
      [-z * 0.29, j + z * 0.24],
    ],
    c[1],
  );
  g.fillStyle = c[0];
  f(1.12);
  g.fillStyle = c[2];
  f(1);
  g.fillStyle = c[3];
  g.beginPath();
  g.ellipse(-z * 0.2, -z * 0.55, z * 0.38, z * 0.24, -0.4, 0, TAU);
  g.fill();
  for (const s of [-1, 1]) {
    g.fillStyle = c[0];
    g.beginPath();
    g.ellipse(s * z * 0.34, -z * 0.04, z * 0.25, z * 0.27, s * 0.25, 0, TAU);
    g.fill();
    disc(g, s * z * 0.34, -z * 0.02, z * 0.11, olho);
  }
  poly(
    g,
    [
      [0, z * 0.14],
      [-z * 0.11, z * 0.34],
      [z * 0.11, z * 0.34],
    ],
    c[0],
  );
  g.fillStyle = c[0];
  for (let i = -2; i <= 2; i++) g.fillRect(i * z * 0.16 - z * 0.025, z * 0.36, z * 0.05, z * 0.17);
};
const gota73 = (g, z, c = ['#2a0208', '#a30c28', '#f0405a', '#ffd0d4']) => {
  const f = (m, q) => {
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(z * 1.7 * m, 0);
    g.quadraticCurveTo(z * 0.5, -z * 0.9 * m, -z * 0.3, -z * 0.8 * m);
    g.arc(-z * 0.3, 0, z * 0.8 * m, -1.57, 1.57, true);
    g.quadraticCurveTo(z * 0.5, z * 0.9 * m, z * 1.7 * m, 0);
    g.fill();
  };
  f(1.2, c[0]);
  f(1, c[1]);
  em(g, -z * 0.06, -z * 0.1, 0, 0.62, 0.6, () => f(1, c[2]));
  disc(g, -z * 0.4, -z * 0.3, z * 0.18, c[3]);
};
const foice73 = (g, R, c = ['#22020a', '#7a0a1e', '#e02a48', '#ffd0d4']) => {
  fio(
    g,
    [
      [-R * 0.7, R * 0.9],
      [-R * 0.1, 0],
      [R * 0.28, -R * 0.84],
    ],
    [
      [R * 0.16, c[0]],
      [R * 0.09, '#5a3a2a'],
      [R * 0.03, '#b08a5a'],
    ],
  );
  for (const [m, q] of [
    [1, c[0]],
    [0.8, c[1]],
    [0.52, c[2]],
    [0.18, c[3]],
  ]) {
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(R * 0.3, -R * 0.9);
    g.quadraticCurveTo(-R * 0.75, -R * 1.25, -R * 1.2, -R * (0.15 + 0.1 * (1 - m)));
    g.quadraticCurveTo(-R * 0.62, -R * (0.95 - 0.36 * m + 0.1), R * 0.3, -R * (0.9 - 0.34 * m));
    g.fill();
  }
};
{
  const O = 'ossos',
    Q = 'praga',
    S = 'sangue',
    po = PAL3.ossos,
    pq = PAL3.praga,
    ps = PAL3.sangue,
    neg = '#0c1204',
    terra = (x, y, n = 5, r = 22) => ePuffs(x, y, n, r, '#4a4032', '#a89880', { up: 14 }),
    lascO = (x, y, n, o) => lascas(x, y, n, (g, z, i) => osso73(g, z * 2, z * 0.42), o);
  /* bolha de gosma */
  const bolha = (g, z, a = 1) =>
    comA(g, a, () => {
      disc(g, 0, 0, z * 1.12, '#16260a');
      disc(g, 0, 0, z, pq[0]);
      disc(g, z * 0.06, z * 0.06, z * 0.8, pq[1]);
      disc(g, z * 0.12, z * 0.16, z * 0.56, pq[2]);
      disc(g, -z * 0.36, -z * 0.4, z * 0.2, pq[3]);
    });
  const mosca = (g, z, w) => {
    const b = Math.sin(w) * 0.8;
    for (const q of [-1, 1])
      em(g, 0, -z * 0.2, q * (0.5 + b * 0.5), 1, 1, () => {
        g.fillStyle = 'rgba(230,255,190,.75)';
        g.beginPath();
        g.ellipse(q * z * 1.1, -z * 0.3, z * 1.1, z * 0.42, q * -0.3, 0, TAU);
        g.fill();
      });
    g.fillStyle = '#0c0f06';
    g.beginPath();
    g.ellipse(0, 0, z * 0.6, z * 0.95, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#4a7a1c';
    g.beginPath();
    g.ellipse(0, z * 0.24, z * 0.36, z * 0.5, 0, 0, TAU);
    g.fill();
    disc(g, -z * 0.28, -z * 0.7, z * 0.28, '#ff4a2a');
    disc(g, z * 0.28, -z * 0.7, z * 0.28, '#ff4a2a');
  };
  const rato = (g, z, w) => {
    const b = Math.sin(w) * z * 0.16;
    fio(
      g,
      [
        [-z * 0.9, 0],
        [-z * 1.5, -z * 0.2 + b],
        [-z * 2.1, z * 0.1 - b],
      ],
      [
        [z * 0.26, '#0c1204'],
        [z * 0.12, '#8a9a4a'],
      ],
    );
    for (const q of [-0.5, 0.5])
      fio(
        g,
        [
          [q * z, z * 0.3],
          [q * z + b * 2 * Math.sign(q), z * 0.72],
        ],
        [[z * 0.26, '#0c1204']],
      );
    g.fillStyle = '#0c1204';
    g.beginPath();
    g.ellipse(0, 0, z * 1.15, z * 0.62, 0, 0, TAU);
    g.fill();
    poly(
      g,
      [
        [z * 0.6, -z * 0.5],
        [z * 1.75, z * 0.16],
        [z * 0.7, z * 0.42],
      ],
      '#0c1204',
    );
    g.fillStyle = '#3e5a1a';
    g.beginPath();
    g.ellipse(-z * 0.06, -z * 0.08, z * 0.95, z * 0.42, 0, 0, TAU);
    g.fill();
    disc(g, z * 0.62, -z * 0.46, z * 0.28, '#6a8a2a');
    disc(g, z * 1.04, -z * 0.1, z * 0.13, '#f6ffb8');
  };
  Object.assign(SKFX, {
    /* ======================== OSSOS ======================== */
    /* 1 · lança de osso serrilhada em parafuso */
    no1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(110, r.D / 0.8);
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          x = r.x + (X - r.x) * k,
          y = r.y + (Y - r.y) * k,
          P1 = [],
          P2 = [];
        for (let i = 0; i < 9; i++) {
          const d = i * 8,
            z = tm / 28 - i * 0.7;
          P1.push([-20 - d, Math.sin(z) * (8 - i * 0.5)]);
          P2.push([-20 - d, -Math.sin(z) * (8 - i * 0.5)]);
        }
        em(g, x, y, r.a, 1, 1, () => {
          fio(g, P1, [
            [5, po[1], 0.6],
            [2, '#fff', 0.9],
          ]);
          fio(g, P2, [
            [5, po[1], 0.6],
            [2, '#fff', 0.9],
          ]);
          g.scale(1, 0.7 + 0.3 * Math.abs(Math.sin(tm / 28)));
          lancaO(g, 58);
        });
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(330, (g, k) =>
          comA(g, k > 0.5 ? (1 - k) * 2 : 1, () =>
            em(g, X - Math.cos(r.a) * 6, Y - Math.sin(r.a) * 6, r.a + Math.sin(k * 40) * 0.06 * (1 - k), 1, 1, () =>
              lancaO(g, 50),
            ),
          ),
        );
        lascO(X, Y, 5, { ang: r.a, ab: 0.9, v: 170, up: 50 });
        hit && hit();
      }, V);
    },
    /* 2 · cova: lápide sobe e a terra se abre */
    no2: (s, t, c, hit) => {
      const { x, y } = c;
      f3(1150, (g, k, tm) => {
        const u = mola3(clamp01(tm / 360)),
          a = env(k, 0.05, 0.25);
        comA(g, a, () => {
          oval(g, x, y + 6, 30 * u, 13 * u, '#120c06');
          oval(g, x, y + 6, 24 * u, 9 * u, '#1c5a4a');
          g.save();
          g.beginPath();
          g.rect(x - 40, y - 90, 80, 92);
          g.clip();
          em(g, x, y + 46 - 50 * u, 0.05, 1, 1, () => {
            const f = (m, q) => {
              g.fillStyle = q;
              g.beginPath();
              g.moveTo(-17 - m, 6);
              g.lineTo(-17 - m, -28);
              g.arc(0, -28, 17 + m, Math.PI, 0);
              g.lineTo(17 + m, 6);
              g.fill();
            };
            f(2.4, '#15130e');
            f(0, '#7f8478');
            em(g, 2, 2, 0, 0.84, 0.88, () => f(0, '#a8ad9e'));
            em(g, 0, -26, 0, 1, 1, () => cav73(g, 9, 0.1, '#1c5a4a'));
          });
          g.restore();
        });
        glow3(x, y, 40, '#3ad0a0', 0.5 * a);
      });
      terra(x, y + 6, 6, 26);
      setTimeout(() => {
        for (const q of [-1, 1])
          f3(560, (g, k) =>
            comA(g, env(k, 0.1, 0.3), () =>
              em(g, x + q * 15, y + 8 - 24 * eo(Math.min(1, k * 2)), -1.57 + q * 0.3, 1, 1, () => {
                osso73(g, 20, 3.4);
                for (let i = -1; i < 2; i++)
                  fio(
                    g,
                    [
                      [10, i * 2.6],
                      [18, i * 6],
                    ],
                    [
                      [4, OSSC[0]],
                      [2.2, OSSC[2]],
                    ],
                  );
              }),
            ),
          );
      }, 120);
      setTimeout(() => hit && hit(), 260);
    },
    /* 3 · caixão cai, a tampa voa e ossos explodem para fora */
    no3: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 260,
        caixao = (g, m, q) => {
          g.fillStyle = q;
          g.beginPath();
          g.moveTo(-13 * m, -46 * m);
          g.lineTo(13 * m, -46 * m);
          g.lineTo(24 * m, -18 * m);
          g.lineTo(14 * m, 42 * m);
          g.lineTo(-14 * m, 42 * m);
          g.lineTo(-24 * m, -18 * m);
          g.fill();
        };
      f3(V + 130, (g, k, tm) => {
        const u = clamp01(tm / 170),
          Y = y - 30 - 170 * (1 - u * u),
          f = tm > V ? 1 - (tm - V) / 130 : 1;
        comA(g, f, () =>
          em(g, x + (tm > 170 && tm < V ? Math.sin(tm / 9) * 2.5 : 0), Y, 0, 1, 1, () => {
            caixao(g, 1.1, '#140c06');
            caixao(g, 1, '#5a3a20');
            caixao(g, 0.78, '#7a5030');
            fio(
              g,
              [
                [0, -28],
                [0, 18],
              ],
              [
                [7, '#140c06'],
                [3.6, '#ffe9a0'],
              ],
            );
            fio(
              g,
              [
                [-9, -14],
                [9, -14],
              ],
              [
                [7, '#140c06'],
                [3.6, '#ffe9a0'],
              ],
            );
            if (tm > 170)
              for (const q of [-1, 1])
                fio(
                  g,
                  [
                    [q * 21, -18],
                    [q * 12, 38],
                  ],
                  [[3, '#8affd0', (tm - 170) / 90]],
                );
          }),
        );
        glow3(x, Y, 46, '#3ad0a0', 0.5 * u);
      });
      setTimeout(() => {
        f3(620, (g, k) =>
          comA(g, 1 - k * k, () =>
            em(g, x + 60 * k, y - 60 - 130 * Math.sin(k * 2.4), k * 9, 0.9, 0.9, () => {
              caixao(g, 1.08, '#140c06');
              caixao(g, 1, '#7a5030');
            }),
          ),
        );
        lascO(x, y - 26, 22, { v: 330, up: 130, s: 9, life: 760 });
        f3(320, (g, k) => clarao4(g, O, x, y - 24, 44, k));
        f3(560, (g, k) =>
          comA(g, 1 - k, () =>
            em(g, x, y - 40 - 26 * k, 0, 1 + k * 0.5, 1 + k * 0.5, () => cav73(g, 22, 0.3 + k, '#8affd0')),
          ),
        );
        onda(x, y, R * 1.1, O, { w: 11 });
        terra(x, y, 8, R * 0.7);
        if (s === P) shake(7);
        hit && hit();
      }, V);
    },
    /* 4 · costelas saem dos lados e fecham uma a uma sobre o peito */
    no4: (s, t, c, hit) => {
      hit && hit();
      f3(4400, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.02, 0.1),
          res = Math.sin(tm / 420) * 1.4;
        const lado = fr => {
          for (let i = 0; i < 5; i++) {
            const u = mola3(clamp01((tm - 90 - i * 85) / 260)),
              Y = y - 23 + i * 10.5,
              w = 29 - Math.abs(i - 1.6) * 3.4 + res;
            if (u > 0)
              for (const q of [-1, 1]) {
                const P0 = [];
                for (let j = 0; j <= 9; j++) {
                  const z = fr ? -0.15 + (j / 9) * 1.55 * u : -0.15 - (j / 9) * 1.4;
                  P0.push([x + q * Math.cos(z) * w * (1.5 - 0.5 * u), Y + Math.sin(z) * (fr ? 7 : 5)]);
                }
                fio(g, P0, [
                  [8.6, OSSC[0]],
                  [5.6, fr ? OSSC[2] : OSSC[1]],
                  [1.7, fr ? OSSC[3] : OSSC[2]],
                ]);
              }
          }
        };
        comA(g, a, () => {
          comA(g, 0.7, () => lado(0));
          lado(1);
          const u = mola3(clamp01((tm - 540) / 260));
          if (u > 0) em(g, x, y - 24 - 10 * (1 - u), 0, u, u, () => cav73(g, 10, 0.1, '#8affd0'));
        });
        glow3(x, y, 52, '#3ad0a0', 0.22 * a);
      });
    },
    /* 5 · mão de esqueleto fecha os dedos em gaiola */
    no5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        n = 9;
      f3(1300, (g, k, tm) => {
        const u = mola3(clamp01(tm / 260)),
          fe = eo(clamp01((tm - 150) / 260)),
          f = k > 0.75 ? (1 - k) / 0.25 : 1;
        const ds = Array.from({ length: n }, (_, i) => (i / n) * TAU + 0.2).sort((a, b) => Math.sin(a) - Math.sin(b));
        comA(g, f, () => {
          oval(g, x, y, R * 0.95, R * 0.48, 'rgba(20,16,10,.5)');
          for (const z of ds) {
            const cx = Math.cos(z),
              cy = Math.sin(z),
              A = [x + cx * R * 0.9, y + cy * R * 0.45],
              h = 86 * u,
              B = [x + cx * R * (1.1 - 0.1 * fe), A[1] - h * 0.5],
              C = [x + cx * R * (1.05 - 0.5 * fe), y + cy * R * 0.28 * (1 - fe * 0.5) - h * 0.86],
              D = [x + cx * R * (0.95 - 0.86 * fe), y + cy * R * 0.1 - h];
            for (const [p, q, w] of [
              [A, B, 6.6],
              [B, C, 5.6],
              [C, D, 4.4],
            ]) {
              const an = Math.atan2(q[1] - p[1], q[0] - p[0]),
                L = Math.hypot(q[0] - p[0], q[1] - p[1]);
              em(g, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, an, 1, 1, () => osso73(g, L * 0.88, w));
            }
            const an = Math.atan2(D[1] - C[1], D[0] - C[0]);
            em(g, ...D, an, 1, 1, () => {
              poly(
                g,
                [
                  [-2, -5],
                  [15, 0],
                  [-2, 5],
                ],
                OSSC[0],
              );
              poly(
                g,
                [
                  [0, -3],
                  [12, 0],
                  [0, 2],
                ],
                OSSC[3],
              );
            });
          }
        });
      });
      terra(x, y, 8, R * 0.8);
      setTimeout(() => {
        onda(x, y - 40, R * 0.7, O, { w: 6, ground: 0 });
        lascO(x, y - 60, 5, { v: 120, up: 40, s: 5 });
        if (s === P) shake(4);
        hit && hit();
      }, 200);
    },
    /* 6 · redemoinho em camadas com ossos deitados */
    no6: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        L = Array.from({ length: 26 }, (_, i) => {
          const u = i / 26;
          return [i * 2.4, u, 0.55 + 0.5 * u, 18 + 8 * hsh(i), i % 7 === 3];
        });
      f3(1050, (g, k, tm) => {
        const a = env(k, 0.1, 0.35),
          ab = eo(Math.min(1, k * 2.5)) * (1 + 0.4 * Math.max(0, k - 0.6) * 2.5);
        for (const fr of [0, 1]) {
          for (let j = 0; j < 4; j++) {
            const u = j / 3,
              z = tm / 90 + j * 1.6 + (fr ? 0 : Math.PI),
              P0 = [];
            for (let i = 0; i <= 12; i++) {
              const w = (fr ? 0 : Math.PI) + (i / 12) * Math.PI;
              P0.push([
                x + Math.cos(w) * R * (0.5 + 0.5 * u) * ab,
                y - u * 92 + Math.sin(w) * R * (0.5 + 0.5 * u) * 0.36 * ab,
              ]);
            }
            comA(g, a * (0.35 + 0.25 * Math.sin(z)), () =>
              fio(g, P0, [
                [14, po[1], 0.4],
                [4, '#fff', 0.8],
              ]),
            );
          }
          for (const [z0, u, m, z1, cv] of L) {
            const z = z0 + tm / (150 + 60 * u),
              X = x + Math.cos(z) * R * m * ab,
              Y = y - 8 - u * 96 + Math.sin(z) * R * m * 0.38 * ab;
            if (Math.sin(z) > 0 != fr) continue;
            comA(g, a * (fr ? 1 : 0.6), () =>
              em(g, X, Y, -Math.sin(z) * 0.5 + z * (cv ? 0 : 0.3), 1, 1, () =>
                cv ? cav73(g, 11, 0.5 + 0.5 * Math.sin(tm / 60), '#8affd0') : osso73(g, z1, 4.4),
              ),
            );
          }
        }
      });
      setTimeout(() => {
        terra(x, y, 8, R * 0.8);
        if (s === P) shake(5);
        hit && hit();
      }, 150);
    },
    /* 7 · portão de cemitério abre e o cavaleiro sai */
    no7: (s, t, c, hit) => {
      const { x, y } = c;
      f3(1500, (g, k, tm) => {
        const u = mola3(clamp01(tm / 300)),
          ab = eo(clamp01((tm - 380) / 420)),
          a = env(k, 0.04, 0.22);
        comA(g, a, () => {
          g.save();
          g.beginPath();
          g.rect(x - 70, y - 130, 140, 138);
          g.clip();
          g.translate(0, 110 * (1 - u));
          soma(g, () => {
            g.globalAlpha *= ab;
            const q = g.createRadialGradient(x, y - 36, 4, x, y - 36, 48);
            q.addColorStop(0, '#d0fff0');
            q.addColorStop(0.5, 'rgba(58,208,160,.6)');
            q.addColorStop(1, 'rgba(58,208,160,0)');
            g.fillStyle = q;
            g.fillRect(x - 40, y - 84, 80, 90);
          });
          for (const q of [-1, 1]) {
            em(g, x + q * 30, y, 0, q * (1 - 0.78 * ab), 1, () => {
              for (let i = 0; i < 4; i++) {
                const X = -4 - i * 7.4,
                  h = 62 + i * 5;
                g.fillStyle = '#0e0e12';
                g.fillRect(X - 2.4, -h, 4.8, h + 4);
                poly(
                  g,
                  [
                    [X - 4, -h],
                    [X + 4, -h],
                    [X, -h - 9],
                  ],
                  '#0e0e12',
                );
                g.fillStyle = '#5a6068';
                g.fillRect(X - 1, -h, 1.8, h + 2);
              }
              g.fillStyle = '#0e0e12';
              g.fillRect(-30, -50, 30, 5);
              g.fillRect(-30, -14, 30, 5);
            });
            g.fillStyle = '#15130e';
            g.fillRect(x + q * 40 - 11, y - 82, 22, 88);
            g.fillStyle = '#7f8478';
            g.fillRect(x + q * 40 - 9, y - 80, 18, 85);
            g.fillStyle = '#a8ad9e';
            g.fillRect(x + q * 40 - 9, y - 80, 6, 85);
            g.fillStyle = '#15130e';
            g.fillRect(x + q * 40 - 14, y - 88, 28, 9);
            em(g, x + q * 40, y - 98, 0, 1, 1, () => cav73(g, 11, 0.15, '#8affd0'));
          }
          g.restore();
        });
        glow3(x, y - 34, 66, '#3ad0a0', 0.45 * a * ab);
      });
      terra(x, y, 7, 40);
      setTimeout(() => {
        terra(x, y, 5, 26);
        if (s === P) shake(4);
        hit && hit();
      }, 560);
    },
    /* 8 · costelas em arco: bumerangues de osso */
    no8: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(170, r.D / 0.62),
        l = Math.random() < 0.5 ? -1 : 1,
        H = 44 + 26 * Math.random(),
        L = [];
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          m = [(r.x + X) / 2 - Math.sin(r.a) * H * l, (r.y + Y) / 2 + Math.cos(r.a) * H * l],
          p = bz([r.x, r.y], m, [X, Y], k);
        L.push(p);
        if (L.length > 8) L.shift();
        fio(g, L, [
          [13, po[1], 0.35],
          [3, '#fff', 0.7],
        ]);
        em(g, ...p, (tm / 38) * l, 1, 1, () => {
          const f = (R, w, q) => {
            g.strokeStyle = q;
            g.lineWidth = w;
            g.lineCap = 'round';
            g.beginPath();
            g.arc(0, 0, R, -2.5, 0.4);
            g.stroke();
          };
          f(17, 12, OSSC[0]);
          f(17, 8, OSSC[2]);
          f(15, 2.6, OSSC[1]);
          f(19, 1.8, OSSC[3]);
        });
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        eCut(X, Y, 30, r.a + 1.8 * l, 2.4 * l, O, { w: 10 });
        lascO(X, Y, 4, { v: 130, up: 50, s: 5 });
        hit && hit();
      }, V);
    },
    /* 9 · fenda rasga o chão e mãos sobem puxando o esqueleto */
    no9: (s, t, c, hit) => {
      const { x, y } = c,
        sd = Math.random() * 90;
      f3(
        1000,
        (g, k, tm) => {
          const u = eo(clamp01(tm / 200)),
            a = env(k, 0.05, 0.3),
            A1 = [],
            B1 = [];
          for (let i = 0; i <= 8; i++) {
            const q = i / 8,
              X = -34 + 68 * q,
              w = Math.sin(q * Math.PI) * 9 * u;
            A1.push([X * u, -w + (hsh(sd + i) - 0.5) * 7]);
            B1.push([X * u, w + (hsh(sd + i + 20) - 0.5) * 5]);
          }
          comA(g, a, () =>
            em(g, x, y + 5, -0.12, 1, 1, () => {
              poly(
                g,
                [
                  ...A1.map(([p, q]) => [p * 1.08, q - 3]),
                  ...B1.slice()
                    .reverse()
                    .map(([p, q]) => [p * 1.08, q + 3]),
                ],
                '#2a2016',
              );
              poly(g, [...A1, ...B1.reverse()], '#04110c');
              fio(g, A1, [[2.6, '#3ad0a0']]);
            }),
          );
          glow3(x, y, 34, '#3ad0a0', 0.5 * a);
        },
        { ground: 1 },
      );
      f3(900, (g, k, tm) => {
        for (let i = 0; i < 3; i++) {
          const u = mola3(clamp01((tm - 100 - i * 70) / 260)),
            X = x - 21 + i * 21;
          if (u > 0)
            comA(g, k > 0.65 ? (1 - k) / 0.35 : 1, () => {
              g.save();
              g.beginPath();
              g.rect(X - 30, y - 70, 60, 76 + (i % 2) * 3);
              g.clip();
              em(g, X, y + 34 - 44 * u, -1.57 + (i - 1) * 0.28 + Math.sin(tm / 90 + i) * 0.12, 1, 1, () => {
                osso73(g, 30, 4);
                for (let j = -2; j < 3; j++)
                  fio(
                    g,
                    [
                      [16, j * 2.2],
                      [23, j * 4.6],
                      [29, j * 4 + Math.sin(tm / 70 + j) * 2],
                    ],
                    [
                      [4.4, OSSC[0]],
                      [2.4, OSSC[2]],
                    ],
                  );
              });
              g.restore();
            });
        }
      });
      terra(x, y, 4, 24);
      setTimeout(() => hit && hit(), 220);
    },
    /* 10 · coluna vertebral gigante rompe o chão e a mandíbula se fecha */
    no10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 560;
      f3(V + 620, (g, k, tm) => {
        const u = mola3(clamp01(tm / 330)),
          fe = ei(clamp01((tm - 330) / (V - 330))),
          f = tm > V + 280 ? 1 - (tm - V - 280) / 340 : 1;
        comA(g, f, () => {
          for (const fr of [0, 1])
            for (let i = 0; i < 15; i++) {
              const z = (fr ? 0 : Math.PI) + ((i + 0.5) / 15) * Math.PI,
                X = x + Math.cos(z) * R * 0.92,
                Y = y + Math.sin(z) * R * 0.46,
                h = (54 + 32 * Math.abs(Math.cos(z * 2))) * u,
                in0 = -Math.cos(z) * R * 0.5 * fe;
              poly(
                g,
                [
                  [X - 13, Y + 3],
                  [X + in0 * 0.4 - 9, Y - h * 0.6],
                  [X + in0, Y - h - 4],
                  [X + in0 * 0.4 + 8, Y - h * 0.55],
                  [X + 13, Y + 3],
                ],
                OSSC[0],
              );
              poly(
                g,
                [
                  [X - 10, Y + 1],
                  [X + in0 * 0.4 - 6, Y - h * 0.58],
                  [X + in0, Y - h],
                  [X + in0 * 0.4 + 5, Y - h * 0.52],
                  [X + 10, Y + 1],
                ],
                fr ? OSSC[2] : OSSC[1],
              );
              poly(
                g,
                [
                  [X - 10, Y + 1],
                  [X + in0 * 0.4 - 6, Y - h * 0.58],
                  [X + in0, Y - h],
                  [X - 2, Y],
                ],
                fr ? OSSC[3] : OSSC[2],
              );
            }
          const cy = y - 196 + 128 * fe;
          em(g, x, cy, 0, u, u, () => {
            const z = R * 0.56;
            cav73(g, z, 0, '#8affd0');
            for (const q of [-1, 1]) {
              poly(
                g,
                [
                  [q * z * 0.5, -z * 0.7],
                  [q * z * 1.15, -z * 1.5],
                  [q * z * 0.82, -z * 0.42],
                ],
                OSSC[0],
              );
              poly(
                g,
                [
                  [q * z * 0.55, -z * 0.7],
                  [q * z * 1.08, -z * 1.38],
                  [q * z * 0.78, -z * 0.48],
                ],
                OSSC[2],
              );
            }
            for (let i = -3; i <= 3; i++) {
              poly(
                g,
                [
                  [i * z * 0.17 - z * 0.08, z * 0.44],
                  [i * z * 0.17 + z * 0.08, z * 0.44],
                  [i * z * 0.17, z * (0.86 - Math.abs(i) * 0.06)],
                ],
                OSSC[0],
              );
              poly(
                g,
                [
                  [i * z * 0.17 - z * 0.055, z * 0.44],
                  [i * z * 0.17 + z * 0.055, z * 0.44],
                  [i * z * 0.17, z * (0.8 - Math.abs(i) * 0.06)],
                ],
                OSSC[3],
              );
            }
          });
          glow3(x, cy, R, '#3ad0a0', 0.35);
        });
      });
      terra(x, y, 10, R);
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(16);
        lascO(x, y - 30, 26, { v: 380, up: 180, s: 11, life: 950 });
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.22), O, { delay: i * 90, w: 14, life: 620 });
        f3(400, (g, k) => clarao4(g, O, x, y - 24, 56, k));
        eCrack(x, y, R, O, { life: 1900 });
      }, V);
    },

    /* ======================== PRAGA ======================== */
    /* 1 · frasco de vidro gira e quebra */
    np1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(150, r.D / 0.58);
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          x = r.x + (X - r.x) * k,
          y = r.y + (Y - r.y) * k - Math.sin(k * Math.PI) * 42;
        em(g, x, y, tm / 65, 1, 1, () => {
          g.fillStyle = '#0e1a08';
          g.fillRect(-5, -19, 10, 12);
          disc(g, 0, 2, 13, '#0e1a08');
          disc(g, 0, 2, 10.6, '#d8f4d0');
          g.fillStyle = pq[1];
          g.beginPath();
          g.arc(0, 2, 10, -0.2, 3.34);
          g.fill();
          g.fillStyle = pq[2];
          g.beginPath();
          g.arc(0, 3, 8, 0.1, 3.04);
          g.fill();
          g.fillStyle = '#e8f8e0';
          g.fillRect(-3, -14, 6, 7);
          g.fillStyle = '#9a6a3a';
          g.fillRect(-4.4, -20, 8.8, 6);
          disc(g, -4, -3, 2.2, '#fff');
        });
        if (Math.random() < 0.5) f3(300, (g, q) => em(g, x, y + 14 * q, 0, 1, 1, () => bolha(g, 3.4 * (1 - q))));
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        lascas(
          X,
          Y,
          7,
          (g, z) =>
            poly(
              g,
              [
                [-z, 0],
                [0, -z],
                [z * 0.7, z * 0.4],
              ],
              '#d8f4d0',
            ),
          { v: 150, up: 60, s: 5 },
        );
        lascas(X, Y, 8, (g, z) => bolha(g, z * 0.8), { v: 120, up: 80, s: 6 });
        f3(620, (g, k, tm) => {
          for (let i = 0; i < 4; i++)
            put4(g, 'fumaca', Q, 3 + tm / 90 + i, X + (i - 1.5) * 13, Y - 26 * k - (i % 2) * 9, {
              s: 0.3 + 0.25 * k,
              a: 0.7 * (1 - k),
            });
        });
        hit && hit();
      }, V);
    },
    /* 2 · ferrão de escorpião pica e bolhas crescem no corpo */
    np2: (s, t, c, hit) => {
      f3(560, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = tm < 170 ? 1 - ei(tm / 170) * 1 : clamp01((tm - 250) / 240),
          a = env(k, 0.1, 0.3),
          P0 = [];
        for (let i = 0; i <= 13; i++) {
          const q = i / 13;
          P0.push(bz([X - 62, Y + 30], [X - 74 + 10 * u, Y - 104 - 12 * u], [X - 8 - 20 * u, Y - 14 - 42 * u], q));
        }
        comA(g, a, () => {
          P0.forEach(([p, q], i) => {
            const z = 11 - i * 0.36;
            disc(g, p, q, z + 2, neg);
            disc(g, p, q, z, pq[0]);
            disc(g, p - 2, q - 2, z * 0.66, pq[1]);
            disc(g, p - 3, q - 3, z * 0.26, pq[2]);
          });
          const an = Math.atan2(Y - P0[13][1], X - P0[13][0]);
          em(g, ...P0[13], an, 1, 1, () => {
            poly(
              g,
              [
                [-4, -8],
                [25, 1],
                [-4, 8],
              ],
              neg,
            );
            poly(
              g,
              [
                [-2, -5],
                [21, 1],
                [-2, 5],
              ],
              pq[2],
            );
            poly(
              g,
              [
                [-2, -5],
                [21, 1],
                [0, 0],
              ],
              pq[3],
            );
          });
        });
      });
      setTimeout(() => {
        const L = Array.from({ length: 9 }, (_, i) => [rnd(-15, 15), rnd(-24, 20), rnd(4, 8.5), i * 110]);
        f3(1700, (g, k, tm) => {
          const [X, Y] = ecen(t);
          if (t.hp <= 0) return;
          for (const [dx, dy, z, d] of L) {
            const u = ((tm - d) % 760) / 760;
            if (tm < d) continue;
            if (u < 0.8) em(g, X + dx, Y + dy, 0, 1, 1, () => bolha(g, z * eo(u / 0.8), 0.92));
            else
              comA(g, (1 - u) * 5, () => {
                g.strokeStyle = pq[2];
                g.lineWidth = 2;
                g.beginPath();
                g.arc(X + dx, Y + dy, z * (1 + (u - 0.8) * 4), 0, TAU);
                g.stroke();
              });
          }
        });
        const [X, Y] = ecen(t);
        lascas(X, Y, 6, (g, z) => bolha(g, z * 0.6), { v: 130, up: 60 });
        hit && hit();
      }, 170);
    },
    /* 3 · três turíbulos… cogumelos gigantes nascem e soltam esporos */
    np3: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      if (!c.start) {
        hit && setTimeout(hit, 40);
        return;
      }
      const L = Array.from({ length: 8 }, (_, i) => {
        const a = i * 2.4 + 0.6,
          d = R * (0.3 + 0.55 * ((i * 0.37) % 1));
        return [Math.cos(a) * d, Math.sin(a) * d * 0.5, 0.55 + 0.42 * hsh(i + 2), i * 55, i];
      }).sort((a, b) => a[1] - b[1]);
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.03, 0.1);
        for (const [dx, dy, z, d, i] of L) {
          const u = mola3(clamp01((tm - d) / 320)),
            ci = ((tm + i * 137) % 900) / 900,
            sq = 1 + 0.13 * Math.sin(ci * TAU);
          if (u <= 0) continue;
          const X = x + dx,
            Y = y + dy;
          comA(g, a, () =>
            em(g, X, Y, (hsh(i) - 0.5) * 0.3, (z * u) / sq, z * u * sq, () => {
              oval(g, 0, 2, 19, 7, 'rgba(0,0,0,.35)');
              poly(
                g,
                [
                  [-7, 2],
                  [-4.6, -26],
                  [4.6, -26],
                  [7, 2],
                ],
                neg,
              );
              poly(
                g,
                [
                  [-5, 1],
                  [-3, -25],
                  [3, -25],
                  [5, 1],
                ],
                '#d8dcb0',
              );
              const f = (m, q) => {
                g.fillStyle = q;
                g.beginPath();
                g.moveTo(-23 * m, -22);
                g.quadraticCurveTo(-19 * m, -47 * m - 2, 0, -49 * m);
                g.quadraticCurveTo(19 * m, -47 * m - 2, 23 * m, -22);
                g.quadraticCurveTo(0, -15, -23 * m, -22);
                g.fill();
              };
              f(1.1, neg);
              f(1, i % 2 ? '#7a9a1e' : '#8a3a8a');
              g.fillStyle = 'rgba(255,255,255,.22)';
              g.beginPath();
              g.ellipse(-8, -38, 8, 5, -0.5, 0, TAU);
              g.fill();
              for (const [p, q, w] of [
                [-11, -28, 4],
                [2, -36, 4.6],
                [13, -28, 3.4],
              ]) {
                g.fillStyle = pq[3];
                g.beginPath();
                g.ellipse(p, q, w, w * 0.75, 0, 0, TAU);
                g.fill();
              }
            }),
          );
          for (let j = 0; j < 4; j++) {
            const w = (ci + j * 0.06) % 1;
            comA(g, a * (1 - w) * 0.9, () =>
              disc(g, X + (hsh(i * 7 + j) - 0.5) * 52 * w, Y - 44 * z - 34 * w, 3.6 * (1 - w * 0.5), pq[2]),
            );
          }
          if (i % 2) put4(g, 'fumaca', Q, tm / 120 + i, X, Y - 46 * z - 14 * ci, { s: 0.42, a: 0.42 * a * (1 - ci) });
        }
        glow3(x, y - 20, R, pq[1], 0.3 * a);
      });
    },
    /* 4 · rato corre de um inimigo ao outro */
    np4: (s, t, c, hit) => {
      const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s),
        [X0, Y0] = ecen(t),
        V = 180;
      f3(V + 60, (g, k, tm) => {
        const [X, Y] = ecen(t),
          a = Math.atan2(Y - de[1], X - de[0]),
          d = Math.cos(a) < 0 ? -1 : 1;
        for (let i = 3; i >= 0; i--) {
          const u = clamp01((tm - i * 26) / V),
            x = de[0] + (X - de[0]) * u + Math.sin(i * 9) * 7,
            y = de[1] + 12 + (Y - de[1]) * u + Math.cos(i * 7) * 7 - Math.abs(Math.sin(u * 9 + i)) * 8;
          if (u > 0 && u < 1)
            em(g, x, y, (d < 0 ? a - Math.PI : a) * 0.8, d, 1, () => rato(g, i ? 9 : 14, tm / 22 + i));
        }
      });
      f3(
        700,
        (g, k) => {
          for (let i = 1; i < 6; i++)
            comA(g, (1 - k) * 0.8, () =>
              oval(g, de[0] + ((X0 - de[0]) * i) / 6, de[1] + 18 + ((Y0 - de[1]) * i) / 6, 8, 3.6, pq[1]),
            );
        },
        { ground: 1, delay: 60 },
      );
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(260, (g, k) => {
          const u = Math.sin(Math.min(1, k * 2) * 1.57),
            f = 1 - k;
          comA(g, f, () => {
            for (const q of [-1, 1])
              for (const e of [-4, 4])
                poly(
                  g,
                  [
                    [X + e - 3.4, Y + q * (22 - 17 * u)],
                    [X + e + 3.4, Y + q * (22 - 17 * u)],
                    [X + e, Y + q * (4 - 6 * u)],
                  ],
                  '#f6ffb8',
                );
          });
        });
        lascas(X, Y, 5, (g, z) => bolha(g, z * 0.6), { v: 120, up: 50 });
        hit && hit();
      }, V);
    },
    /* 5 · lodo com mãos de lama e bolhas que estouram */
    np5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      if (!c.start) {
        hit && setTimeout(hit, 40);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const u = eo(clamp01(tm / 420)),
            a = env(k, 0.02, 0.12);
          comA(g, a, () => {
            for (const [m, q] of [
              [1.05, '#0c1204'],
              [0.98, '#1e3410'],
              [0.84, '#33561a'],
              [0.56, '#4a7a1c'],
            ]) {
              g.fillStyle = q;
              g.beginPath();
              for (let i = 0; i <= 40; i++) {
                const z = (i / 40) * TAU,
                  d = R * m * u * (1 + 0.055 * Math.sin(z * 5 + tm / 420) + 0.04 * Math.sin(z * 9 - tm / 330));
                g[i ? 'lineTo' : 'moveTo'](x + Math.cos(z) * d, y + Math.sin(z) * d * 0.5);
              }
              g.fill();
            }
            for (let i = 0; i < 3; i++) {
              const w = (tm / 1500 + i / 3) % 1;
              comA(g, 0.55 * (1 - w), () =>
                oval(g, x + (i - 1) * R * 0.36, y + (i % 2 ? 0.12 : -0.1) * R, R * 0.34 * w, R * 0.16 * w, pq[2], 2.4),
              );
            }
          });
        },
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.06, 0.12);
        for (let i = 0; i < 5; i++) {
          const w = ((tm + i * 420) % 2100) / 2100,
            z = i * 2.4 + Math.floor((tm + i * 420) / 2100),
            X = x + Math.cos(z) * R * 0.58,
            Y = y + Math.sin(z) * R * 0.29,
            h = 38 * Math.sin(Math.min(1, w * 1.35) * Math.PI);
          if (h > 2)
            comA(g, a, () => {
              g.save();
              g.beginPath();
              g.rect(X - 30, Y - 60, 60, 62);
              g.clip();
              em(g, X, Y + 38 - h, Math.sin(tm / 210 + i) * 0.16, 1, 1, () => {
                for (const [m, q] of [
                  [4, '#0c1204'],
                  [0, '#4a7a1c'],
                ]) {
                  fio(
                    g,
                    [
                      [0, 6],
                      [0, -20],
                    ],
                    [[11 + m, q]],
                  );
                  for (let j = -2; j < 3; j++)
                    fio(
                      g,
                      [
                        [j * 2, -19],
                        [j * 5.6, -31],
                        [j * 5 + 3, -36],
                      ],
                      [[4.8 + m, q]],
                    );
                }
                fio(
                  g,
                  [
                    [-2, 4],
                    [-2, -18],
                  ],
                  [[2.6, pq[2]]],
                );
              });
              g.restore();
              oval(g, X, Y + 1, 13, 5, '#1e3410');
            });
        }
        for (let i = 0; i < 6; i++) {
          const w = ((tm + i * 230) % 1100) / 1100,
            z = i * 1.7 + Math.floor((tm + i * 230) / 1100) * 2.1;
          em(g, x + Math.cos(z) * R * 0.74, y + Math.sin(z) * R * 0.37 - 3, 0, 1, 1, () =>
            w < 0.85
              ? bolha(g, 9 * eo(w / 0.85), a)
              : comA(g, a * (1 - w) * 6, () => {
                  g.strokeStyle = pq[3];
                  g.lineWidth = 2.4;
                  g.beginPath();
                  g.arc(0, 0, 9 + (w - 0.85) * 50, 0, TAU);
                  g.stroke();
                }),
          );
        }
      });
    },
    /* 6 · colmeia de moscas: nuvem em oito ao redor do alvo */
    np6: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = 260,
        n = 18;
      f3(2300, (g, k, tm) => {
        const [X, Y] = ecen(t);
        if (t.hp <= 0) return;
        const f = k > 0.85 ? (1 - k) / 0.15 : 1;
        for (let i = 0; i < n; i++) {
          const u = clamp01((tm - i * 9) / V),
            z = tm / (150 + (i % 5) * 26) + i * 2.4,
            R = 26 + (i % 4) * 8,
            x = r.x + (X + Math.cos(z) * R - r.x) * u + (1 - u) * Math.sin(z * 2) * 15,
            y =
              r.y +
              (Y - 4 + Math.sin(z * 2) * R * 0.55 + ((i % 3) - 1) * 11 - r.y) * u +
              (1 - u) * Math.cos(z * 2) * 15;
          comA(g, f, () => em(g, x, y, z + 1.57, 1, 1, () => mosca(g, 6.4 + (i % 3), tm / 14 + i)));
        }
        glow3(X, Y, 44, pq[1], 0.3 * f);
      });
      setTimeout(() => hit && hit(), V);
    },
    /* 7 · barriga inchada cresce, treme e rebenta em gosma */
    np7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 420;
      f3(V, (g, k, tm) => {
        const u = eo(k),
          z = 12 + 40 * u,
          tr = k > 0.6 ? Math.sin(tm / 9) * 3.4 : 0;
        em(g, x + tr, y - z * 0.8, 0, 1 + 0.07 * Math.sin(tm / 36), 1 - 0.07 * Math.sin(tm / 36), () => {
          bolha(g, z);
          for (let i = 0; i < 6; i++) {
            const q = i * 1.05 + 0.4;
            fio(
              g,
              [
                [Math.cos(q) * z * 0.3, Math.sin(q) * z * 0.3],
                [Math.cos(q + 0.25) * z * 0.6, Math.sin(q + 0.25) * z * 0.6],
                [Math.cos(q) * z * 0.9, Math.sin(q) * z * 0.9],
              ],
              [[2.6, pq[0]]],
            );
          }
          for (let i = 0; i < 5; i++)
            em(g, Math.cos(i * 1.25) * z * 0.62, Math.sin(i * 1.25) * z * 0.62, 0, 1, 1, () => bolha(g, z * 0.2));
        });
        glow3(x, y - z, 60, pq[2], 0.5 * k);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P) shake(6);
        f3(520, (g, k) => {
          const e = eo(k);
          comA(g, k > 0.5 ? (1 - k) * 2 : 1, () => {
            for (let i = 0; i < 13; i++) {
              const z = (i / 13) * TAU,
                d = R * (0.35 + 0.75 * e) * (i % 2 ? 1 : 0.8),
                X = x + Math.cos(z) * d,
                Y = y + Math.sin(z) * d * 0.52 - Math.sin(k * Math.PI) * 34;
              fio(
                g,
                [
                  [x + Math.cos(z) * d * 0.5, y - 14 * (1 - k) + Math.sin(z) * d * 0.26],
                  [X, Y],
                ],
                [
                  [13 * (1 - k), neg],
                  [9 * (1 - k), pq[1]],
                  [3 * (1 - k), pq[3]],
                ],
              );
              em(g, X, Y, 0, 1, 1, () => bolha(g, 11 * (1 - k * 0.5)));
            }
          });
        });
        f3(
          1500,
          (g, k) =>
            comA(g, env(k, 0.06, 0.4), () => {
              for (let i = 0; i < 9; i++) {
                const z = i * 2.4,
                  d = R * 0.8 * Math.sqrt((i + 0.5) / 9);
                oval(g, x + Math.cos(z) * d, y + Math.sin(z) * d * 0.5, 13 + 9 * hsh(i), 5 + 4 * hsh(i), pq[0]);
                oval(g, x + Math.cos(z) * d - 1, y + Math.sin(z) * d * 0.5 - 1, 9 + 8 * hsh(i), 3 + 3 * hsh(i), pq[1]);
              }
            }),
          { ground: 1 },
        );
        onda(x, y, R * 1.1, Q, { w: 10 });
        f3(260, (g, k) => clarao4(g, Q, x, y - 20, 36, k));
      }, V);
    },
    /* 8 · caldeirão ferve sobre a cabeça e derrama fumaça em volta */
    np8: (s, t, c, hit) => {
      hit && hit();
      f3(2100, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.06, 0.18),
          Y = y - 66 + Math.sin(tm / 260) * 2,
          inc = Math.sin(clamp01((tm - 700) / 900) * Math.PI) * 0.32;
        for (let i = 0; i < 9; i++) {
          const w = (tm / 1100 + i / 9) % 1,
            z = i * 2.4 + w * 2.6;
          put4(g, 'fumaca', Q, tm / 110 + i, x + Math.cos(z) * (14 + 27 * w), Y + 4 + 74 * w, {
            s: 0.36 + 0.14 * w,
            a: 0.5 * a * Math.sin(w * Math.PI),
          });
        }
        comA(g, a, () =>
          em(g, x, Y, inc, 1.1, 1.1, () => {
            for (const q of [-1, 1])
              fio(
                g,
                [
                  [q * 13, 10],
                  [q * 16, 18],
                ],
                [[6, '#0a0c08']],
              );
            disc(g, 0, 0, 21, '#0a0c08');
            disc(g, 0, 0, 18.4, '#2c3428');
            g.fillStyle = '#4a5642';
            g.beginPath();
            g.ellipse(-6, 0, 7, 12, 0.3, 0, TAU);
            g.fill();
            g.fillStyle = '#0a0c08';
            g.beginPath();
            g.ellipse(0, -13, 21, 7.6, 0, 0, TAU);
            g.fill();
            g.fillStyle = pq[1];
            g.beginPath();
            g.ellipse(0, -13.6, 17.4, 5.4, 0, 0, TAU);
            g.fill();
            g.fillStyle = pq[2];
            g.beginPath();
            g.ellipse(0, -14.2, 13, 3.4, 0, 0, TAU);
            g.fill();
            for (let i = 0; i < 5; i++) {
              const w = (tm / 520 + i / 5) % 1;
              em(g, (hsh(i) - 0.5) * 24, -14 - 24 * w, 0, 1, 1, () => bolha(g, 5 * Math.sin(w * Math.PI) + 0.1));
            }
            em(g, 0, 2, 0, 1, 1, () => cav73(g, 8, 0.2, '#c3e84a'));
          }),
        );
        glow3(x, Y - 12, 44, pq[2], 0.5 * a);
      });
    },
    /* 9 · corvos da peste saem do centro em leque */
    np9: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        n = 10;
      f3(300, (g, k) => {
        em(g, x, y - 26, 0, 1, 1, () => {
          const z = 34 * mola3(k);
          comA(g, 1 - k * k, () => {
            disc(g, 0, 0, z, neg);
            disc(g, 0, 0, z * 0.7, '#1e3410');
          });
        });
      });
      setTimeout(() => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + 0.2,
            d0 = Math.cos(a) < 0;
          f3(
            620,
            (g, k, tm) => {
              const d = R * 1.35 * eo(k),
                z = a + k * 0.7,
                X = x + Math.cos(z) * d,
                Y = y - 22 + Math.sin(z) * d * 0.55 - 26 * Math.sin(k * 3);
              comA(g, k > 0.6 ? (1 - k) / 0.4 : 1, () => {
                for (let j = 0; j < 3; j++)
                  comA(g, 0.3, () =>
                    disc(g, X - Math.cos(z) * (14 + j * 11), Y - Math.sin(z) * (8 + j * 6), 7 - j * 2, pq[1]),
                  );
                bicho73(g, 'corvo', Q, X, Y, 54, {
                  flip: d0,
                  sy: 0.75 + 0.35 * Math.sin(tm / 45 + i),
                  rot: (d0 ? -1 : 1) * Math.sin(a) * 0.5,
                });
              });
            },
            { delay: (i % 3) * 26 },
          );
        }
        lascas(
          x,
          y - 20,
          16,
          (g, z, i) => {
            g.fillStyle = i % 2 ? '#10180a' : '#4a7a1c';
            g.beginPath();
            g.ellipse(0, 0, z * 1.3, z * 0.34, 0, 0, TAU);
            g.fill();
          },
          { v: 190, up: 80, g: 90, life: 1000, s: 7 },
        );
        onda(x, y, R * 1.15, Q, { w: 12 });
        if (s === P) shake(6);
        hit && hit();
      }, 190);
    },
    /* 10 · chuva de caveiras em chamas verdes com cratera */
    np10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      const queda = (X, Y, z, d = 0) => {
        const V = 330,
          q = X < x ? 1 : -1;
        f3(
          V,
          (g, k, tm) => {
            const u = k * k,
              px = X - q * 90 * (1 - u),
              py = Y - 14 - 240 * (1 - u),
              an = Math.atan2(240, q * 90);
            em(g, px, py, an + Math.PI / 2, 1, 1, () => {
              for (let i = 0; i < 3; i++)
                chama4(g, Q, (i - 1) * z * 0.5, z * 0.3, z * (3.2 - Math.abs(i - 1)), z * 0.9, tm, i / 3);
            });
            em(g, px, py, 0, 1, 1, () => cav73(g, z, 0.9, '#c3e84a', ['#0c1204', '#6a7a3a', '#dfe8b0', '#ffffff']));
            glow3(px, py, z * 3, pq[2], 0.5);
          },
          { delay: d },
        );
        setTimeout(() => {
          f3(300, (g, k) => clarao4(g, Q, X, Y - 8, z * 1.3, k));
          onda(X, Y, z * 2.6, Q, { w: 7, life: 340 });
          lascO(X, Y, 4, { v: 140, up: 90, s: 5 });
          if (s === P || t === P) shake(3);
        }, V + d);
      };
      if (!c.start) {
        const L = 3;
        for (let i = 0; i < L; i++) {
          const a = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.9;
          queda(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, rnd(14, 21), i * 110);
        }
        hit && setTimeout(hit, 330);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const a = env(k, 0.05, 0.1);
          comA(g, a, () => {
            oval(g, x, y, R, R * 0.5, 'rgba(12,18,4,.5)');
            em(g, x, y, 0, 1, 0.5, () => {
              for (const [r, w] of [
                [1, 5],
                [0.86, 2],
                [0.5, 3],
              ]) {
                g.strokeStyle = pq[r === 1 ? 1 : 2];
                g.lineWidth = w;
                g.beginPath();
                g.arc(0, 0, R * r, 0, TAU);
                g.stroke();
              }
              for (let i = 0; i < 3; i++)
                em(g, 0, 0, tm / 2600 + (i * TAU) / 3, 1, 1, () => {
                  g.fillStyle = hexA(pq[2], 0.75);
                  g.beginPath();
                  g.arc(0, -R * 0.5, R * 0.28, 0, Math.PI * 1.3);
                  g.arc(0, -R * 0.5, R * 0.18, Math.PI * 1.3, 0, true);
                  g.fill();
                });
            });
          });
          glow3(x, y, R, pq[1], 0.35 * a);
        },
        { ground: 1 },
      );
    },

    /* ======================== SANGUE ======================== */
    /* 1 · agulha de sangue com fio que pulsa de volta */
    ns1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(110, r.D / 0.8);
      f3(V, (g, k) => {
        const [X, Y] = ecen(t);
        for (const [d, l, z] of [
          [0, 0, 11],
          [0.1, 7, 6],
          [0.1, -7, 6],
        ]) {
          const u = Math.max(0, k - d),
            x = r.x + (X - r.x) * u - Math.sin(r.a) * l,
            y = r.y + (Y - r.y) * u + Math.cos(r.a) * l;
          em(g, x, y, r.a, 1.5, 0.8, () => gota73(g, z));
          fio(
            g,
            [
              [x - Math.cos(r.a) * 18, y - Math.sin(r.a) * 18],
              [x - Math.cos(r.a) * (18 + 40 * u), y - Math.sin(r.a) * (18 + 40 * u)],
            ],
            [
              [z * 0.7, ps[1], 0.6],
              [2, ps[2]],
            ],
          );
        }
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(340, (g, k) => {
          for (let i = 0; i < 7; i++) {
            const z = r.a + (i - 3) * 0.32,
              d = 40 * eo(k);
            fio(
              g,
              [
                [X + Math.cos(z) * d * 0.4, Y + Math.sin(z) * d * 0.4],
                [X + Math.cos(z) * d, Y + Math.sin(z) * d + 30 * k * k],
              ],
              [
                [8 * (1 - k), ps[0]],
                [5 * (1 - k), ps[2]],
              ],
            );
          }
        });
        hit && hit();
      }, V);
    },
    /* 2 · morcegos mordem e voltam carregados */
    ns2: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = 260;
      for (let i = 0; i < 4; i++) {
        const l = (i - 1.5) * 30;
        f3(
          V * 2.3,
          (g, k, tm) => {
            const A1 = ecen(s),
              B = ecen(t),
              ida = tm < V,
              u = ida ? eio(tm / V) : 1 - ei((tm - V) / (V * 1.3)),
              x = A1[0] + (B[0] - A1[0]) * u - Math.sin(r.a) * l * Math.sin(u * Math.PI),
              y = A1[1] + (B[1] - A1[1]) * u + Math.cos(r.a) * l * Math.sin(u * Math.PI) - 8,
              d = Math.cos(r.a) < 0 === ida;
            comA(g, k > 0.9 ? (1 - k) * 10 : 1, () => {
              bicho73(g, 'morcego', S, x, y, 50, { flip: d, sy: 0.7 + 0.4 * Math.sin(tm / 32 + i) });
              if (!ida) {
                glow3(x, y, 20, ps[2], 0.8);
                em(g, x, y + 13, 1.57, 1, 1, () => gota73(g, 5));
              }
            });
          },
          { delay: i * 34 },
        );
      }
      setTimeout(() => {
        const [X, Y] = ecen(t);
        for (const q of [-7, 7])
          f3(300, (g, k) =>
            comA(g, 1 - k, () => {
              disc(g, X + q, Y - 3, 5, ps[0]);
              fio(
                g,
                [
                  [X + q, Y - 3],
                  [X + q, Y + 22 * eo(k)],
                ],
                [
                  [5, ps[1]],
                  [2, ps[2]],
                ],
              );
            }),
          );
        risco(X, Y, 7, S, { v: 150 });
        hit && hit();
      }, V);
      setTimeout(() => {
        const [x, y] = ecen(s);
        f3(340, (g, k) => brilho(g, S, x, y, 36 * (1 + k * 0.6), 1 - k));
      }, V * 2.3);
    },
    /* 3 · coração do alvo aparece, bate e racha */
    ns3: (s, t, c, hit) => {
      const cor = (g, z) => {
        const f = (m, q) => {
          g.fillStyle = q;
          g.beginPath();
          g.moveTo(0, z * 1.02 * m);
          g.bezierCurveTo(-z * 1.5 * m, -z * 0.1, -z * 0.9 * m, -z * 1.15 * m, 0, -z * 0.42 * m);
          g.bezierCurveTo(z * 0.9 * m, -z * 1.15 * m, z * 1.5 * m, -z * 0.1, 0, z * 1.02 * m);
          g.fill();
        };
        f(1.13, '#1c0208');
        f(1, ps[1]);
        em(g, -z * 0.1, -z * 0.06, 0, 0.66, 0.66, () => f(1, ps[2]));
        g.fillStyle = ps[3];
        g.beginPath();
        g.ellipse(-z * 0.46, -z * 0.42, z * 0.2, z * 0.13, -0.6, 0, TAU);
        g.fill();
        for (const [a, b, w] of [
          [-z * 0.2, -z * 1.02, z * 0.32],
          [z * 0.26, -z * 0.98, z * 0.24],
        ]) {
          fio(
            g,
            [
              [a * 0.7, -z * 0.44],
              [a, b],
            ],
            [
              [w * 1.4, '#1c0208'],
              [w, '#7a1020'],
            ],
          );
        }
      };
      f3(1500, (g, k, tm) => {
        const [X, Y] = ecen(t);
        if (t.hp <= 0) return;
        const u = mola3(clamp01(tm / 200)),
          b = 1 + 0.22 * Math.pow(Math.abs(Math.sin(tm / 135)), 5),
          a = env(k, 0.05, 0.25),
          q = clamp01((tm - 220) / 90);
        comA(g, a, () =>
          em(g, X, Y - 56, 0, u * b, u * b, () => {
            for (const e of [-1, 1]) {
              g.save();
              g.beginPath();
              g.moveTo(0, -40);
              g.lineTo(-4, -10);
              g.lineTo(5, 0);
              g.lineTo(-4, 11);
              g.lineTo(0, 40);
              g.lineTo(e * 50, 40);
              g.lineTo(e * 50, -40);
              g.clip();
              g.translate(e * 4 * q, 0);
              g.rotate(e * 0.1 * q);
              cor(g, 20);
              g.restore();
            }
          }),
        );
        for (let i = 0; i < 6; i++) {
          const w = ((tm - 260 + i * 130) % 780) / 780;
          if (tm > 260)
            comA(g, a * (1 - w), () => em(g, X + (i - 2.5) * 5, Y - 36 + 58 * w * w, 1.57, 1, 1, () => gota73(g, 5)));
        }
        glow3(X, Y - 56, 40, ps[2], 0.5 * a * b);
      });
      setTimeout(() => {
        hit && hit();
        const [X, Y] = ecen(t);
        risco(X, Y - 50, 9, S, { v: 170, g: 420 });
      }, 230);
    },
    /* 4 · taça se enche com a vida do herói e explode em asas de sangue */
    ns4: (s, t, c, hit) => {
      hit && hit();
      f3(2000, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.05, 0.2),
          Y = y - 62,
          en = clamp01((tm - 120) / 620);
        for (let i = 0; i < 12 && tm < 820; i++) {
          const w = (tm / 420 + i / 12) % 1,
            z = i * 2.4,
            p = bz([x + Math.cos(z) * 26, y + 20], [x + Math.cos(z) * 44, y - 40], [x, Y - 18], w);
          comA(g, a, () => em(g, ...p, -1.57, 1, 1, () => gota73(g, 4.4 * (1 - w * 0.4))));
        }
        comA(g, a, () =>
          em(g, x, Y, 0, 1.15, 1.15, () => {
            const f = (m, q) => {
              g.fillStyle = q;
              g.beginPath();
              g.moveTo(-17 * m, -20 * m);
              g.quadraticCurveTo(-16 * m, 4 * m, -3 * m, 7 * m);
              g.lineTo(-3 * m, 17 * m);
              g.lineTo(-11 * m, 23 * m);
              g.lineTo(11 * m, 23 * m);
              g.lineTo(3 * m, 17 * m);
              g.lineTo(3 * m, 7 * m);
              g.quadraticCurveTo(16 * m, 4 * m, 17 * m, -20 * m);
              g.fill();
            };
            f(1.15, '#2a1404');
            f(1, '#c98a2a');
            em(g, -3, 0, 0, 0.5, 0.9, () => f(1, '#ffe9a0'));
            g.fillStyle = '#2a0208';
            g.beginPath();
            g.ellipse(0, -20, 17, 5, 0, 0, TAU);
            g.fill();
            g.fillStyle = ps[2];
            g.beginPath();
            g.ellipse(0, -20, 14 * en, 3.8 * en, 0, 0, TAU);
            g.fill();
            disc(g, 0, -4, 4.4, '#2a0208');
            disc(g, 0, -4, 3, ps[2]);
          }),
        );
        const w = clamp01((tm - 760) / 260);
        if (w > 0)
          for (const q of [-1, 1])
            comA(g, a, () =>
              em(g, x + q * 6, y - 10, 0, q, 1, () => {
                for (let i = 0; i < 5; i++) {
                  const z = -1.15 + i * 0.36,
                    L = (62 - i * 6) * mola3(w);
                  em(g, 0, 0, z, 1, 1, () => {
                    poly(
                      g,
                      [
                        [0, -5],
                        [L * 0.7, -9],
                        [L, 2],
                        [L * 0.6, 5],
                        [0, 5],
                      ],
                      '#1c0208',
                    );
                    poly(
                      g,
                      [
                        [2, -3],
                        [L * 0.7, -6],
                        [L * 0.94, 1],
                        [L * 0.6, 3],
                        [2, 3],
                      ],
                      ps[1],
                    );
                    poly(
                      g,
                      [
                        [4, -2],
                        [L * 0.7, -5],
                        [L * 0.9, 0],
                      ],
                      ps[2],
                    );
                  });
                }
              }),
            );
        glow3(x, Y, 52, ps[2], 0.45 * a);
      });
    },
    /* 5 · foice enorme gira uma volta e deixa o rasgo */
    ns5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      f3(560, (g, k, tm) => {
        const u = eio(clamp01(tm / 330)),
          z = -1.9 + u * 5.6,
          f = k > 0.65 ? (1 - k) / 0.35 : Math.min(1, k * 8);
        for (let i = 3; i >= 0; i--)
          comA(g, f * (i ? 0.16 : 1), () =>
            em(g, x, y - 26, 0, 1, 0.74, () =>
              em(g, 0, 0, z - i * 0.2 * Math.sin(u * Math.PI), 1, 1, () => {
                g.translate(R * 0.18, 0);
                foice73(g, R * 0.92);
              }),
            ),
          );
      });
      setTimeout(() => {
        eCut(x, y - 14, R * 1.25, -2.4, 5.4, S, { w: 22, life: 380, flat: 0.55 });
        for (let i = 0; i < 8; i++) {
          const z = (i / 8) * TAU;
          f3(
            620,
            (g, k) => {
              const A1 = ecen(s),
                p = bz(
                  [x + Math.cos(z) * R * 0.7, y + Math.sin(z) * R * 0.35],
                  [x + Math.cos(z) * R, y - 90],
                  A1,
                  ei(k),
                );
              em(g, ...p, Math.atan2(A1[1] - p[1], A1[0] - p[0]), 1, 1, () => gota73(g, 6));
            },
            { delay: 60 + i * 18 },
          );
        }
        onda(x, y, R * 1.2, S, { w: 9 });
        if (s === P) shake(5);
        hit && hit();
      }, 170);
    },
    /* 6 · cristais de sangue crescem num casulo de losangos */
    ns6: (s, t, c, hit) => {
      hit && hit();
      f3(4400, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.02, 0.1),
          L = [
            [0, -40, 1.1],
            [-24, -22, 1],
            [24, -22, 1],
            [-32, 4, 0.95],
            [32, 4, 0.95],
            [-22, 27, 0.85],
            [22, 27, 0.85],
            [0, 36, 0.8],
          ];
        L.forEach(([dx, dy, z], i) => {
          const u = mola3(clamp01((tm - i * 60) / 260)),
            br = 0.5 + 0.5 * Math.sin(tm / 300 - i * 0.8);
          if (u > 0)
            comA(g, a * 0.92, () =>
              em(g, x + dx, y - 4 + dy, Math.atan2(dy, dx) + 1.57, z * u, z * u, () => {
                poly(
                  g,
                  [
                    [0, -21],
                    [11, -3],
                    [0, 17],
                    [-11, -3],
                  ],
                  '#1c0208',
                );
                poly(
                  g,
                  [
                    [0, -18],
                    [-9, -3],
                    [0, 0],
                  ],
                  ps[2],
                );
                poly(
                  g,
                  [
                    [0, -18],
                    [9, -3],
                    [0, 0],
                  ],
                  ps[1],
                );
                poly(
                  g,
                  [
                    [-9, -3],
                    [0, 14],
                    [0, 0],
                  ],
                  ps[1],
                );
                poly(
                  g,
                  [
                    [9, -3],
                    [0, 14],
                    [0, 0],
                  ],
                  ps[0],
                );
                comA(g, br, () =>
                  poly(
                    g,
                    [
                      [0, -18],
                      [-9, -3],
                      [-3, -4],
                    ],
                    '#fff',
                  ),
                );
              }),
            );
        });
        glow3(x, y, 56, ps[1], 0.3 * a);
      });
    },
    /* 7 · punhal de sangue sobe do chão sob cada alvo */
    ns7: (s, t, c, hit) => {
      f3(700, (g, k, tm) => {
        const [X, Y] = efeet(t),
          u = mola3(clamp01((tm - 90) / 190)),
          f = k > 0.7 ? (1 - k) / 0.3 : 1;
        comA(g, f, () => {
          oval(g, X, Y, 26 * Math.min(1, k * 7), 11 * Math.min(1, k * 7), '#1c0208');
          oval(g, X, Y, 21 * Math.min(1, k * 7), 8 * Math.min(1, k * 7), ps[1]);
          if (u > 0) {
            g.save();
            g.beginPath();
            g.rect(X - 40, Y - 110, 80, 111);
            g.clip();
            em(g, X, Y + 20 - 38 * u, -1.57, 1, 1, () =>
              ARMA73.espada(g, 56, ['#1c0208', ps[1], ps[2], '#ffffff'], '#7a0a1e'),
            );
            g.restore();
          }
        });
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        risco(X, Y + 6, 8, S, { ang: -1.57, ab: 0.8, v: 210, g: 420 });
        hit && hit();
      }, 150);
    },
    /* 8 · poça que gira em espiral, com jatos e gotas subindo até o herói */
    ns8: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      if (!c.start) {
        const a = Math.random() * TAU,
          d = R * 0.55,
          X = x + Math.cos(a) * d,
          Y = y + Math.sin(a) * d * 0.5;
        f3(420, (g, k) => {
          const h = 52 * Math.sin(k * Math.PI);
          for (const [w, q] of [
            [15, '#1c0208'],
            [10, ps[1]],
            [4, ps[2]],
          ]) {
            g.fillStyle = q;
            g.beginPath();
            g.moveTo(X - w, Y);
            g.quadraticCurveTo(X - w * 0.3, Y - h * 0.5, X, Y - h - w * 0.3);
            g.quadraticCurveTo(X + w * 0.3, Y - h * 0.5, X + w, Y);
            g.fill();
          }
        });
        f3(
          600,
          (g, k) => {
            const A1 = ecen(s),
              p = bz([X, Y - 34], [(X + A1[0]) / 2, Math.min(Y, A1[1]) - 80], A1, ei(k));
            em(g, ...p, Math.atan2(A1[1] - p[1], A1[0] - p[0]), 1, 1, () => gota73(g, 6));
          },
          { delay: 180 },
        );
        hit && setTimeout(hit, 60);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const u = eo(clamp01(tm / 380)),
            a = env(k, 0.02, 0.12);
          comA(g, a, () => {
            for (const [m, q] of [
              [1.04, '#1c0208'],
              [0.97, '#5a0818'],
              [0.86, ps[1]],
            ]) {
              g.fillStyle = q;
              g.beginPath();
              for (let i = 0; i <= 36; i++) {
                const z = (i / 36) * TAU,
                  d = R * m * u * (1 + 0.05 * Math.sin(z * 6 + tm / 300));
                g[i ? 'lineTo' : 'moveTo'](x + Math.cos(z) * d, y + Math.sin(z) * d * 0.5);
              }
              g.fill();
            }
            for (let j = 0; j < 3; j++) {
              const P0 = [];
              for (let i = 0; i <= 18; i++) {
                const q = i / 18,
                  z = (j * TAU) / 3 + q * 4.6 + tm / 520;
                P0.push([x + Math.cos(z) * R * 0.84 * q * u, y + Math.sin(z) * R * 0.42 * q * u]);
              }
              fio(g, P0, [
                [9, '#5a0818'],
                [4, ps[2]],
                [1.4, ps[3]],
              ]);
            }
          });
          glow3(x, y, R, ps[1], 0.25 * a);
        },
        { ground: 1 },
      );
    },
    /* 9 · veias de luz sobem pelo corpo até uma rosa de sangue */
    ns9: (s, t, c, hit) => {
      f3(1150, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.06, 0.3),
          u = eo(clamp01(tm / 460)),
          fl = mola3(clamp01((tm - 380) / 340));
        for (const q of [-1, 1]) {
          const P0 = [];
          for (let i = 0; i <= 14 * u; i++) {
            const w = i / 14;
            P0.push([x + q * Math.sin(w * 6.2) * (24 - 13 * w), y + 28 - 84 * w]);
          }
          comA(g, a, () => {
            fio(g, P0, [
              [8, '#1c0208'],
              [5, ps[1]],
              [2, ps[2]],
            ]);
            for (let i = 2; i < P0.length; i += 3)
              em(g, P0[i][0], P0[i][1], q > 0 ? -0.4 : 3.5, 1, 1, () => {
                poly(
                  g,
                  [
                    [0, 0],
                    [7, -5],
                    [15, 0],
                    [7, 5],
                  ],
                  '#1c0208',
                );
                poly(
                  g,
                  [
                    [2, 0],
                    [7, -3],
                    [13, 0],
                    [7, 3],
                  ],
                  '#4a8a3a',
                );
              });
          });
        }
        if (fl > 0)
          comA(g, a, () =>
            em(g, x, y - 62, tm / 1600, fl * 1.15, fl * 1.15, () => {
              for (const [n, d, z, q] of [
                [6, 13, 11, ps[1]],
                [5, 8, 9, '#c8203c'],
                [4, 4, 7, ps[2]],
              ])
                for (let i = 0; i < n; i++) {
                  const w = (i / n) * TAU + n;
                  disc(g, Math.cos(w) * d, Math.sin(w) * d, z + 1.6, '#3a0410');
                  disc(g, Math.cos(w) * d, Math.sin(w) * d, z, q);
                }
              disc(g, 0, 0, 5, ps[3]);
            }),
          );
        glow3(x, y - 20, 60, ps[2], 0.5 * a);
      });
      setTimeout(() => {
        hit && hit();
        const [x, y] = ecen(s);
        lascas(
          x,
          y - 60,
          12,
          (g, z) => {
            g.fillStyle = ps[2];
            g.beginPath();
            g.ellipse(0, 0, z, z * 0.55, 0, 0, TAU);
            g.fill();
          },
          { v: 120, up: 40, g: 60, life: 900 },
        );
      }, 440);
    },
    /* 10 · onda-coroa de sangue ergue-se em volta e fecha sobre o centro */
    ns10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 520,
        n = 13;
      f3(V + 420, (g, k, tm) => {
        const u = eo(clamp01(tm / 330)),
          fe = ei(clamp01((tm - 300) / (V - 300))),
          q = tm > V ? (tm - V) / 420 : 0,
          f = 1 - q * q;
        for (const fr of [0, 1])
          for (let i = 0; i < n; i++) {
            const z = (fr ? 0 : Math.PI) + ((i + 0.5) / n) * Math.PI,
              d = R * (1.12 - 0.62 * fe + q * 0.7),
              X = x + Math.cos(z) * d,
              Y = y + Math.sin(z) * d * 0.5,
              h = (70 + 42 * Math.abs(Math.sin(i * 1.7 + tm / 170))) * u * (1 - q),
              w = R * 0.15 + 5,
              dx = -Math.cos(z) * (24 + 40 * fe);
            if (h > 2)
              comA(g, f, () => {
                for (const [m, c1] of [
                  [1.2, '#1c0208'],
                  [1, fr ? ps[1] : '#6a0818'],
                  [0.45, fr ? ps[2] : ps[1]],
                ]) {
                  g.fillStyle = c1;
                  g.beginPath();
                  g.moveTo(X - w * m, Y + 3);
                  g.quadraticCurveTo(X - w * 0.5 * m, Y - h * 0.7, X + dx, Y - h - 6 * m);
                  g.quadraticCurveTo(X + w * 0.7 * m, Y - h * 0.5, X + w * m, Y + 3);
                  g.fill();
                }
                disc(g, X + dx * 1.15, Y - h - 10, 4.4, ps[2]);
              });
          }
        glow3(x, y - 30, R * 1.2, ps[1], 0.4 * f);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(15);
        f3(700, (g, k) => {
          const h = 190 * eo(Math.min(1, k * 2.6)) * (1 - ei(k)),
            w = R * 0.3 * (1 - k * 0.5);
          comA(g, 1 - k * k, () => {
            for (const [m, c1] of [
              [1.2, '#1c0208'],
              [1, ps[1]],
              [0.6, ps[2]],
              [0.2, ps[3]],
            ]) {
              g.fillStyle = c1;
              g.beginPath();
              g.moveTo(x - w * 1.7 * m, y);
              g.quadraticCurveTo(x - w * 0.6 * m, y - h * 0.3, x - w * 0.5 * m, y - h);
              g.quadraticCurveTo(x, y - h - 26 * m, x + w * 0.5 * m, y - h);
              g.quadraticCurveTo(x + w * 0.6 * m, y - h * 0.3, x + w * 1.7 * m, y);
              g.fill();
            }
          });
        });
        lascas(x, y - 60, 26, (g, z) => gota73(g, z * 0.8), { v: 340, up: 190, s: 9, g: 520, life: 950 });
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.22), S, { delay: i * 90, w: 14, life: 620 });
        f3(
          1700,
          (g, k) =>
            comA(g, env(k, 0.05, 0.5), () => {
              oval(g, x, y, R * 0.9, R * 0.45, '#3a0410');
              oval(g, x, y, R * 0.74, R * 0.36, '#7a0a1e');
            }),
          { ground: 1 },
        );
      }, V);
    },
  });
}

export { cav73 };
