import './necromante.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { shake, ecen, efeet } from '../../efeitos/particulas.js';
import { f3, poly, eo, TAU, glow3, disc, clamp01, hsh, ePuffs, oval, PAL3 } from '../../efeitos/pecas.js';
import { SKFX } from '../receitas.js';
import { clarao4, chama4 } from '../acabamento.js';
import { onda, soma, comA, em, mola3, risco, fio, env, bicho73, rumo, nucleo, eio, lascas, estrelaP } from './base.js';
/* MONGE v73 — Punho, Vento e Harmonia: 30 habilidades, cada uma com o seu desenho */
{
  const P1 = 'punho',
    V1 = 'vento',
    H1 = 'harmonia',
    pp = PAL3.punho,
    pv = PAL3.vento,
    ph = PAL3.harmonia,
    np = '#2a1004',
    nv = '#062a28',
    nh = '#3a1030';
  const pedraM = (g, z) => {
    poly(
      g,
      [
        [-z, -z * 0.4],
        [-z * 0.1, -z],
        [z, -z * 0.2],
        [z * 0.7, z * 0.8],
        [-z * 0.6, z * 0.8],
      ],
      '#1c1208',
    );
    poly(
      g,
      [
        [-z * 0.75, -z * 0.3],
        [-z * 0.1, -z * 0.78],
        [z * 0.76, -z * 0.15],
        [0, z * 0.2],
      ],
      '#c8a878',
    );
    poly(
      g,
      [
        [-z * 0.75, -z * 0.3],
        [0, z * 0.2],
        [-z * 0.46, z * 0.6],
      ],
      '#7a5a38',
    );
  };
  /* punho fechado de lado, desenhado no eixo x (nós dos dedos na direita) */
  const punhoL = (g, z, c = [np, pp[0], pp[1], pp[2], '#ffffff']) => {
    const f = (m, q) => {
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(-z * 1.1, -z * 0.42 * m);
      g.lineTo(-z * 0.4, -z * 0.5 * m);
      g.quadraticCurveTo(-z * 0.2, -z * 0.86 * m, z * 0.3, -z * 0.82 * m);
      g.quadraticCurveTo(z * (0.92 + 0.1 * (m - 1)), -z * 0.8 * m, z * (0.94 + 0.14 * (m - 1)), -z * 0.3);
      g.lineTo(z * (0.94 + 0.14 * (m - 1)), z * 0.42);
      g.quadraticCurveTo(z * 0.86, z * 0.84 * m, z * 0.2, z * 0.82 * m);
      g.quadraticCurveTo(-z * 0.28, z * 0.8 * m, -z * 0.42, z * 0.46 * m);
      g.lineTo(-z * 1.1, z * 0.4 * m);
      g.closePath();
      g.fill();
    };
    f(1.18, c[0]);
    f(1, c[2]);
    em(g, z * 0.04, -z * 0.16, 0, 0.84, 0.6, () => f(1, c[3]));
    for (let i = 0; i < 3; i++)
      fio(
        g,
        [
          [z * 0.3, -z * 0.38 + i * z * 0.36],
          [z * 0.88, -z * 0.36 + i * z * 0.36],
        ],
        [[z * 0.12, c[1]]],
      );
    fio(
      g,
      [
        [-z * 0.22, z * 0.26],
        [z * 0.2, z * 0.44],
        [z * 0.46, z * 0.28],
      ],
      [
        [z * 0.3, c[1]],
        [z * 0.2, c[3]],
      ],
    );
    fio(
      g,
      [
        [z * 0.1, -z * 0.62],
        [z * 0.64, -z * 0.56],
      ],
      [[z * 0.1, c[4]]],
    );
  };
  /* palma aberta de frente, dedos para cima */
  const palma = (g, z, c) => {
    for (const [m, q] of [
      [z * 0.14, c[0]],
      [0, c[1]],
      [-z * 0.1, c[2]],
    ]) {
      for (const [x, y, L, r] of [
        [-0.36, -0.2, 0.86, -0.16],
        [-0.12, -0.3, 1.06, -0.05],
        [0.13, -0.3, 1.02, 0.05],
        [0.36, -0.2, 0.8, 0.17],
      ])
        fio(
          g,
          [
            [x * z, y * z],
            [(x + Math.sin(r) * L) * z, (y - Math.cos(r) * L) * z],
          ],
          [[z * 0.24 + m * 2, q]],
        );
      fio(
        g,
        [
          [z * 0.4, z * 0.2],
          [z * 0.88, -z * 0.18],
        ],
        [[z * 0.26 + m * 2, q]],
      );
      g.fillStyle = q;
      g.beginPath();
      g.ellipse(0, z * 0.1, z * 0.56 + m, z * 0.6 + m, 0, 0, TAU);
      g.fill();
    }
  };
  const nuvem = (g, z, c = ['#ffffff', pv[2], pv[1]]) => {
    for (const [m, q] of [
      [1.14, c[2]],
      [1, c[1]],
      [0.72, c[0]],
    ])
      for (const [x, y, r] of [
        [-1.1, 0.1, 0.55],
        [-0.4, -0.25, 0.75],
        [0.45, -0.2, 0.7],
        [1.1, 0.12, 0.5],
        [0, 0.18, 0.7],
      ])
        disc(g, x * z * (m > 1 ? 1 : 0.98), y * z - (m < 1 ? z * 0.1 : 0), r * z * m, q);
  };
  /* fita de vento que engrossa no meio */
  const fita = (g, Q0, w, c = pv, a = 1) => {
    if (Q0.length < 3) return;
    const A1 = [],
      B1 = [];
    for (let i = 0; i < Q0.length; i++) {
      const p = Q0[Math.max(0, i - 1)],
        q = Q0[Math.min(Q0.length - 1, i + 1)],
        z = Math.atan2(q[1] - p[1], q[0] - p[0]) + 1.57,
        h = w * Math.sin((i / (Q0.length - 1)) * Math.PI);
      A1.push([Q0[i][0] + Math.cos(z) * h, Q0[i][1] + Math.sin(z) * h]);
      B1.push([Q0[i][0] - Math.cos(z) * h, Q0[i][1] - Math.sin(z) * h]);
    }
    comA(g, a, () => {
      poly(g, [...A1, ...B1.slice().reverse()], c[1]);
      poly(
        g,
        [
          ...A1.map(([x, y], i) => [(x * 1.4 + B1[i][0] * 0.6) / 2, (y * 1.4 + B1[i][1] * 0.6) / 2]),
          ...B1.slice()
            .reverse()
            .map(([x, y], i) => {
              const j = B1.length - 1 - i;
              return [(x * 0.7 + A1[j][0] * 1.3) / 2, (y * 0.7 + A1[j][1] * 1.3) / 2];
            }),
        ],
        c[2],
      );
      fio(g, Q0, [[Math.max(1, w * 0.2), c[3]]]);
    });
  };
  const petala = (g, z, c = [nh, ph[1], ph[2], '#fff']) => {
    for (const [m, q] of [
      [1.2, c[0]],
      [1, c[1]],
      [0.62, c[2]],
    ]) {
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(-z * m, 0);
      g.quadraticCurveTo(-z * 0.1, -z * 0.9 * m, z * m, -z * 0.1);
      g.quadraticCurveTo(z * 0.2, z * 0.85 * m, -z * m, 0);
      g.fill();
    }
    fio(
      g,
      [
        [-z * 0.6, 0],
        [z * 0.6, -z * 0.05],
      ],
      [[z * 0.1, c[3]]],
    );
  };
  const lotus = (g, z, ab, c = [nh, ph[1], ph[2], ph[3]]) => {
    for (const [n, L, w, dy] of [
      [9, 1.25, 0.36, 0],
      [7, 1, 0.34, 0.04],
      [5, 0.72, 0.3, 0.08],
    ])
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5,
          r = u * Math.PI * 0.92 * ab;
        em(g, 0, dy * z, r, 1, 1, () => {
          for (const [m, q] of [
            [1.12, c[0]],
            [1, n === 9 ? c[1] : c[2]],
            [0.6, n === 5 ? '#fff' : n === 7 ? c[3] : c[2]],
          ]) {
            g.fillStyle = q;
            g.beginPath();
            g.moveTo(0, 2);
            g.quadraticCurveTo(-z * w * m * 1.3, -z * L * 0.55, 0, -z * L * m);
            g.quadraticCurveTo(z * w * m * 1.3, -z * L * 0.55, 0, 2);
            g.fill();
          }
        });
      }
  };
  const impM = (X, Y, pal, r = 22) => f3(240, (g, k) => clarao4(g, pal, X, Y, r, k));
  Object.assign(SKFX, {
    /* ======================== PUNHO ======================== */
    /* 1 · dois punhos cruzados, esquerda e direita */
    hp1: (s, t, c, hit) => {
      const r = rumo(s, t);
      [-1, 1].forEach((q, i) => {
        const d0 = i * 85;
        f3(
          230,
          (g, k) => {
            const [X, Y] = ecen(t),
              u = eo(Math.min(1, k * 2.4)),
              a = r.a + q * 0.42 * (1 - u),
              d = 46 * (1 - u) + 10,
              x = X - Math.cos(a) * d - Math.sin(r.a) * q * 13,
              y = Y - Math.sin(a) * d + Math.cos(r.a) * q * 13;
            comA(g, k > 0.6 ? (1 - k) / 0.4 : 1, () => {
              for (let j = -1; j < 2; j++)
                fio(
                  g,
                  [
                    [x - Math.cos(a) * 22 - Math.sin(a) * j * 8, y - Math.sin(a) * 22 + Math.cos(a) * j * 8],
                    [x - Math.cos(a) * 56, y - Math.sin(a) * 56],
                  ],
                  [
                    [5, pp[1], 0.6],
                    [2, '#fff'],
                  ],
                );
              em(g, x, y, a, 1, q, () => punhoL(g, 17));
            });
          },
          { delay: d0 },
        );
        setTimeout(() => {
          const [X, Y] = ecen(t);
          impM(X, Y, P1, 16);
          risco(X, Y, 5, P1, { ang: r.a - q * 0.5, ab: 0.4, v: 200 });
        }, d0 + 80);
      });
      setTimeout(() => hit && hit(), 85);
    },
    /* 2 · tigre de fogo salta por cima do herói e crava */
    hp2: (s, t, c, hit) => {
      const [x0, y0] = (c && c.de) || ecen(s),
        [X, Y] = ecen(t),
        an = Math.atan2(Y - y0, X - x0),
        d = Math.cos(an) < 0 ? -1 : 1,
        V = 260;
      f3(V + 240, (g, k, tm) => {
        const u = Math.min(1, tm / V),
          f = tm > V ? 1 - (tm - V) / 240 : 1;
        for (let i = 3; i >= 0; i--) {
          const w = clamp01(u - i * 0.1),
            x = x0 + (X - x0) * w,
            y = y0 + (Y - y0) * w - 10 - Math.sin(w * Math.PI) * 40;
          comA(g, 1, () =>
            bicho73(g, 'tigre', P1, x, y, 122 * (tm > V ? 1 + 0.2 * (1 - f) : 1), {
              flip: d < 0,
              a: f * (i ? 0.2 : 1),
              rot: d * (-0.4 + u * 0.75),
              luz: i ? 0 : 0.25,
            }),
          );
        }
      });
      setTimeout(() => {
        for (let i = 0; i < 4; i++)
          f3(
            360,
            (g, k) => {
              const o = (i - 1.5) * 11,
                u = eo(Math.min(1, k * 3));
              comA(g, 1 - k, () => {
                const Q0 = [];
                for (let j = 0; j <= 8; j++) {
                  const q = (j / 8) * u;
                  Q0.push([
                    X + d * (-20 + 40 * q) + o * d * 0.3,
                    Y - 28 + 56 * q + o * 0.4 + Math.sin(q * Math.PI) * -6,
                  ]);
                }
                fita(g, Q0, 5, [pp[0], pp[1], pp[2], '#fff']);
              });
            },
            { delay: i * 16 },
          );
        risco(X, Y, 9, P1, { ang: an, ab: 1, v: 220 });
        if (s === P) shake(4);
        hit && hit();
      }, V);
    },
    /* 3 · gancho com rastro vertical e o queixo estourando em estrela */
    hp3: (s, t, c, hit) => {
      f3(520, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = eo(clamp01(tm / 170)),
          y = Y + 46 - 92 * u,
          f = k > 0.5 ? (1 - k) * 2 : 1;
        comA(g, f, () => {
          for (const [w, q, a] of [
            [26, pp[0], 0.5],
            [17, pp[1], 0.8],
            [8, pp[2], 1],
            [3, '#fff', 1],
          ]) {
            g.globalAlpha *= 1;
            comA(g, a, () =>
              poly(
                g,
                [
                  [X - w * 0.3, Y + 50],
                  [X - w, y + 12],
                  [X + w, y + 12],
                  [X + w * 0.3, Y + 50],
                ],
                q,
              ),
            );
          }
          em(g, X, y, -1.57, 1, 1, () => punhoL(g, 23));
        });
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(420, (g, k) => {
          const u = eo(k);
          comA(g, 1 - k * k, () =>
            em(g, X, Y - 42, k * 0.5, 1, 1, () => {
              poly(g, estrelaP(9, 20 + 34 * u, 12 + 9 * u), np);
              poly(g, estrelaP(9, 17 + 32 * u, 10 + 8 * u), pp[2]);
              poly(g, estrelaP(9, 10 + 18 * u, 6 + 5 * u), '#fff');
            }),
          );
        });
        lascas(X, Y - 30, 7, pedraM, { ang: -1.57, ab: 1, v: 220, s: 6, g: 460 });
        if (s === P) shake(4);
        hit && hit();
      }, 130);
    },
    /* 4 · punho de luz em voo com anéis de ar rompidos */
    hp4: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(130, r.D / 0.66);
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          x = r.x + (X - r.x) * k,
          y = r.y + (Y - r.y) * k;
        em(g, x, y, r.a, 1, 1, () => {
          for (const [L, w, q] of [
            [96, 22, pp[0]],
            [80, 16, pp[1]],
            [54, 9, pp[2]],
          ]) {
            g.fillStyle = q;
            g.beginPath();
            g.moveTo(0, -w);
            g.quadraticCurveTo(-L * 0.5, -w * 0.7, -L, Math.sin(tm / 22) * 7);
            g.quadraticCurveTo(-L * 0.5, w * 0.7, 0, w);
            g.fill();
          }
          punhoL(g, 25);
        });
        glow3(x, y, 46, pp[1], 0.6);
      });
      for (const u of [0.25, 0.5, 0.75])
        setTimeout(
          () =>
            f3(280, (g, q) =>
              comA(g, 1 - q, () =>
                em(g, r.x + (r.X - r.x) * u, r.y + (r.Y - r.y) * u, r.a, 0.36, 1, () => {
                  g.strokeStyle = pp[2];
                  g.lineWidth = 6 * (1 - q);
                  g.beginPath();
                  g.arc(0, 0, 17 + 24 * eo(q), 0, TAU);
                  g.stroke();
                  g.strokeStyle = '#fff';
                  g.lineWidth = 2;
                  g.stroke();
                }),
              ),
            ),
          V * u,
        );
      setTimeout(() => {
        const [X, Y] = ecen(t);
        impM(X, Y, P1, 26);
        f3(300, (g, k) =>
          comA(g, 1 - k, () =>
            em(g, X, Y, r.a, 0.4, 1, () => {
              g.strokeStyle = pp[2];
              g.lineWidth = 9 * (1 - k);
              g.beginPath();
              g.arc(0, 0, 20 + 42 * eo(k), 0, TAU);
              g.stroke();
            }),
          ),
        );
        risco(X, Y, 9, P1, { ang: r.a, ab: 0.6, v: 260 });
        hit && hit();
      }, V);
    },
    /* 5 · pegada gigante afunda e placas saltam da borda */
    hp5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      const pe = (g, m, q) => {
        g.fillStyle = q;
        g.beginPath();
        g.ellipse(0, 24 * m, 15 * m, 19 * m, 0, 0, TAU);
        g.fill();
        g.beginPath();
        g.ellipse(1, -9 * m, 21 * m, 20 * m, 0.1, 0, TAU);
        g.fill();
        g.fillRect(-13 * m, -4 * m, 25 * m, 26 * m);
        for (const [a, b, z] of [
          [-17, -31, 7.4],
          [-6, -36, 6.4],
          [4, -36, 5.8],
          [13, -33, 5.2],
          [21, -27, 4.6],
        ])
          disc(g, a * m, b * m, z * m, q);
      };
      setTimeout(() => {
        f3(
          1250,
          (g, k) =>
            comA(g, env(k, 0.04, 0.35), () => {
              em(g, x, y, 0, R / 44, R / 80, () => {
                em(g, 0, 0, 0, 1, 1, () => pe(g, 1.18, '#5a4024'));
                em(g, 0, 2, 0, 1, 1, () => pe(g, 1, '#1c1006'));
                em(g, 0, 5, 0, 0.82, 0.82, () => pe(g, 1, k < 0.4 ? pp[1] : '#3a2210'));
              });
            }),
          { ground: 1 },
        );
        for (let i = 0; i < 12; i++) {
          const z = (i / 12) * TAU,
            h = 26 + 16 * hsh(i);
          f3(
            620,
            (g, k) => {
              const u = Math.sin(Math.min(1, k * 1.5) * 2.1),
                X = x + Math.cos(z) * R * 0.92,
                Y = y + Math.sin(z) * R * 0.5;
              comA(g, k > 0.7 ? (1 - k) / 0.3 : 1, () =>
                em(g, X, Y, Math.cos(z) * 0.45, 1, u, () => {
                  poly(
                    g,
                    [
                      [-13, 3],
                      [-9, -h],
                      [7, -h - 5],
                      [13, 3],
                    ],
                    '#1c1208',
                  );
                  poly(
                    g,
                    [
                      [-10, 1],
                      [-7, -h + 2],
                      [0, -h - 1],
                      [0, 1],
                    ],
                    '#c8a878',
                  );
                  poly(
                    g,
                    [
                      [0, 1],
                      [0, -h - 1],
                      [6, -h - 2],
                      [10, 1],
                    ],
                    '#7a5a38',
                  );
                }),
              );
            },
            { delay: (i % 3) * 24 },
          );
        }
        onda(x, y, R * 1.2, P1, { w: 11 });
        ePuffs(x, y, 8, R * 0.7, '#5a4630', '#c8b088', { up: 16 });
        if (s === P) shake(8);
        hit && hit();
      }, 90);
      f3(130, (g, k) =>
        comA(g, k, () => {
          g.fillStyle = 'rgba(28,16,6,.5)';
          em(g, x, y - 170 * (1 - k * k), 0, R / 44, R / 80, () => pe(g, 1, pp[2]));
        }),
      );
    },
    /* 6 · quatro sinais de brasa acendem ao longo do corpo */
    hp6: (s, t, c, hit) => {
      hit && hit();
      f3(2100, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.04, 0.2);
        [28, 9, -11, -31].forEach((dy, i) => {
          const u = mola3(clamp01((tm - i * 150) / 260)),
            z = 9 + i * 1.4,
            br = 1 + 0.14 * Math.sin(tm / 90 - i);
          if (u <= 0) return;
          comA(g, a, () => {
            em(g, x, y + dy, (tm / (700 - i * 90)) * (i % 2 ? -1 : 1), u * br, u * br, () => {
              const n = 6 + i * 2;
              for (let j = 0; j < n; j++)
                em(g, 0, 0, (j / n) * TAU, 1, 1, () => {
                  poly(
                    g,
                    [
                      [z * 0.7, -z * 0.34],
                      [z * 1.9, 0],
                      [z * 0.7, z * 0.34],
                    ],
                    np,
                  );
                  poly(
                    g,
                    [
                      [z * 0.7, -z * 0.2],
                      [z * 1.7, 0],
                      [z * 0.7, z * 0.2],
                    ],
                    pp[1],
                  );
                });
              disc(g, 0, 0, z * 0.98, np);
              disc(g, 0, 0, z * 0.82, pp[2]);
              disc(g, 0, 0, z * 0.46, '#fff');
            });
            if (i)
              fio(
                g,
                [
                  [x, y + dy + 10],
                  [x, y + dy + 20 - 0],
                ],
                [
                  [4, pp[1]],
                  [1.6, '#fff'],
                ],
              );
          });
          glow3(x, y + dy, 24, pp[1], 0.5 * a * u);
        });
        if (tm > 600)
          for (const q of [-1, 1])
            for (let i = 0; i < 3; i++)
              chama4(g, P1, x + q * (20 + i * 3), y + 32 - i * 17, 42 - i * 7, 13, tm, (i + q + 1) / 5, a * 0.85);
      });
    },
    /* 7 · muro de punhos: cada soco vem de um canto e deixa a marca */
    hp7: (s, t, c, hit, sk) => {
      const r = rumo(s, t),
        k0 = (c && c.k) || 0,
        n = c && c.k != null && !sk.same ? 1 : 1;
      hit && 0;
      const um = i => {
        const o = (hsh(i * 7 + 1) - 0.5) * 58,
          h = (hsh(i * 5 + 3) - 0.5) * 58;
        f3(190, (g, k) => {
          const [X, Y] = ecen(t),
            u = eo(Math.min(1, k * 2.6)),
            d = 62 * (1 - u) + 6,
            x = X - Math.cos(r.a) * d - Math.sin(r.a) * o * (1 - u * 0.3),
            y = Y - Math.sin(r.a) * d + Math.cos(r.a) * o * (1 - u * 0.3) + h * 0.5;
          comA(g, k > 0.55 ? (1 - k) / 0.45 : 1, () => {
            em(g, x, y, r.a - o * 0.006, 1, i % 2 ? -1 : 1, () => {
              for (const [L, w, q] of [
                [66, 12, pp[1]],
                [46, 6, '#fff'],
              ])
                comA(g, 0.6, () =>
                  poly(
                    g,
                    [
                      [-10, -w],
                      [-L, 0],
                      [-10, w],
                    ],
                    q,
                  ),
                );
              punhoL(g, 16);
            });
          });
        });
        setTimeout(() => {
          const [X, Y] = ecen(t),
            X1 = X - Math.sin(r.a) * o * 0.6,
            Y1 = Y + Math.cos(r.a) * o * 0.6 + h * 0.5;
          f3(170, (g, k) =>
            comA(g, 1 - k, () =>
              em(g, X1, Y1, i, 1, 1, () => {
                poly(g, estrelaP(6, 11 + 15 * k, 5), pp[2]);
                poly(g, estrelaP(6, 6 + 8 * k, 3), '#fff');
              }),
            ),
          );
        }, 70);
      };
      for (let j = 0; j < 2; j++) setTimeout(() => um(k0 * 2 + j + ((Math.random() * 40) | 0)), j * 38);
      setTimeout(() => {
        hit && hit();
        if (s === P) shake(1.6);
      }, 70);
    },
    /* 8 · placas de pedra se levantam em dominó, com um punho na ponta */
    hp8: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy),
        n = Math.max(5, Math.round(D / 30));
      for (let i = 0; i < n; i++) {
        const u = (i + 1) / n,
          X = sx + (ex - sx) * u,
          Y = sy + (ey - sy) * u + 14,
          h = 34 + 26 * u,
          w = 15 + 5 * u;
        f3(
          640,
          (g, k) => {
            const m = mola3(clamp01(k * 3)) * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
            g.save();
            g.beginPath();
            g.rect(X - 60, Y - 120, 120, 124);
            g.clip();
            em(g, X, Y, Math.cos(a) * 0.32, 1, 1, () => {
              const H = h * m;
              poly(
                g,
                [
                  [-w - 2, 4],
                  [-w + 1, -H - 2],
                  [w * 0.6, -H - 9],
                  [w + 3, 4],
                ],
                '#1c1208',
              );
              poly(
                g,
                [
                  [-w, 4],
                  [-w + 3, -H],
                  [w * 0.1, -H - 5],
                  [w * 0.1, 4],
                ],
                '#c8a878',
              );
              poly(
                g,
                [
                  [w * 0.1, 4],
                  [w * 0.1, -H - 5],
                  [w * 0.6, -H - 6],
                  [w, 4],
                ],
                '#7a5a38',
              );
              fio(
                g,
                [
                  [-w * 0.5, -H * 0.75],
                  [-w * 0.2, -H * 0.45],
                  [-w * 0.6, -H * 0.15],
                ],
                [[2.4, pp[1]]],
              );
            });
            g.restore();
          },
          { delay: i * 42 },
        );
        setTimeout(() => ePuffs(X, Y, 2, 12, '#5a4630', '#c8b088', { up: 12, life: 480 }), i * 42);
      }
      setTimeout(() => {
        f3(420, (g, k) => {
          const u = mola3(k * 2.4);
          comA(g, 1 - k * k, () =>
            em(g, ex, ey + 14 - 34 * u, -1.57 + Math.cos(a) * 0.5, 1, 1, () =>
              punhoL(g, 24, ['#1c1208', '#5a4024', '#a88458', '#d8bc90', '#fff']),
            ),
          );
        });
        if (s === P) shake(5);
      }, n * 42);
      setTimeout(() => hit && hit(), 110);
    },
    /* 9 · sino de bronze desce, toca e fica transparente */
    hp9: (s, t, c, hit) => {
      hit && hit();
      f3(4200, (g, k, tm) => {
        const [x, y] = ecen(s),
          u = clamp01(tm / 200),
          a = env(k, 0.01, 0.1) * (tm > 700 ? 0.5 : 1),
          Y = y - 6 - 120 * (1 - u * u),
          b = tm > 200 ? Math.sin((tm - 200) / 34) * 0.07 * Math.exp(-(tm - 200) / 260) : 0;
        comA(g, a, () =>
          em(g, x, Y, b, 1, 1, () => {
            const f = (m, q) => {
              g.fillStyle = q;
              g.beginPath();
              g.moveTo(-34 * m, 36 * m);
              g.quadraticCurveTo(-27 * m, 20, -26 * m, -10);
              g.quadraticCurveTo(-25 * m, -44 * m, 0, -46 * m);
              g.quadraticCurveTo(25 * m, -44 * m, 26 * m, -10);
              g.quadraticCurveTo(27 * m, 20, 34 * m, 36 * m);
              g.closePath();
              g.fill();
            };
            disc(g, 0, -50, 8, np);
            disc(g, 0, -50, 5, '#c98a2a');
            f(1.07, np);
            f(1, '#8a5a1e');
            g.save();
            f(1, '#8a5a1e');
            g.clip();
            g.fillStyle = '#d8a04a';
            g.fillRect(-40, -60, 38, 110);
            g.fillStyle = '#ffe9a0';
            g.fillRect(-20, -60, 6, 110);
            g.fillStyle = np;
            for (const q of [-24, 8, 28]) g.fillRect(-40, q, 80, 2.6);
            for (let i = 0; i < 12; i++) disc(g, -19 + (i % 4) * 12.6, -16 + ((i / 4) | 0) * 8, 2.4, '#ffe9a0');
            g.restore();
          }),
        );
        glow3(x, y, 58, '#e8a83a', 0.25 * a);
      });
      setTimeout(() => {
        const [x, y] = ecen(s);
        for (let i = 0; i < 3; i++)
          f3(
            520,
            (g, k) => comA(g, (1 - k) * 0.9, () => oval(g, x, y, 36 + 56 * eo(k), 46 + 40 * eo(k), pp[2], 5 * (1 - k))),
            { delay: i * 130 },
          );
      }, 200);
    },
    /* 10 · mão de ouro colossal desce aberta e imprime a palma no chão */
    hp10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 480,
        ou = ['#4a2606', '#e8a02a', '#ffe08a'];
      f3(V + 420, (g, k, tm) => {
        const u = clamp01((tm - 90) / (V - 90)),
          e = u * u * u,
          Y = y - 60 - 250 * (1 - e),
          z = R * (0.62 + 0.2 * e),
          q = tm > V ? 1 - (tm - V) / 420 : Math.min(1, tm / 120);
        comA(g, q, () => {
          for (let i = 0; i < 5; i++)
            comA(g, 0.4 * u, () =>
              poly(
                g,
                [
                  [x + (i - 2) * z * 0.34 - 5, Y - z * 1.3],
                  [x + (i - 2) * z * 0.34, Y - z * 1.3 - 130 * (1 - e)],
                  [x + (i - 2) * z * 0.34 + 5, Y - z * 1.3],
                ],
                pp[2],
              ),
            );
          em(g, x, Y, 0, 1, 1 - 0.16 * (tm > V ? 1 : 0), () => {
            palma(g, z, ou);
            g.strokeStyle = '#b86a14';
            g.lineWidth = z * 0.05;
            for (const w of [0.34, 0.22, 0.1]) {
              g.beginPath();
              for (let j = 0; j <= 24; j++) {
                const p = (j / 24) * TAU * 1.6;
                g[j ? 'lineTo' : 'moveTo'](
                  Math.cos(p + tm / 300) * z * w * (j / 24),
                  z * 0.1 + Math.sin(p + tm / 300) * z * w * (j / 24),
                );
              }
              g.stroke();
            }
          });
        });
        glow3(x, Y, R, '#ffc84a', 0.5 * q);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(17);
        f3(
          1700,
          (g, k) =>
            comA(g, env(k, 0.02, 0.4), () =>
              em(g, x, y, 0, 1, 0.52, () =>
                palma(g, R * 0.74, ['#2a1606', k < 0.35 ? '#ffb03a' : '#5a3a18', k < 0.35 ? '#fff0b0' : '#2e1a08']),
              ),
            ),
          { ground: 1 },
        );
        for (let i = 0; i < 3; i++) onda(x, y, R * (1.05 + i * 0.24), P1, { delay: i * 90, w: 15, life: 640 });
        f3(420, (g, k) => clarao4(g, P1, x, y - 16, 58, k));
        lascas(x, y - 10, 24, pedraM, { v: 360, up: 170, s: 11, life: 900 });
        ePuffs(x, y, 10, R, '#5a4630', '#c8b088', { up: 20 });
      }, V);
    },

    /* ======================== VENTO ======================== */
    /* 1 · chute em meia-lua: rastro fino em S */
    hv1: (s, t, c, hit) => {
      const r = rumo(s, t),
        l = Math.random() < 0.5 ? -1 : 1;
      f3(330, (g, k) => {
        const [X, Y] = ecen(t),
          u = eo(Math.min(1, k * 2)),
          f = k > 0.45 ? (1 - k) / 0.55 : 1;
        for (const [o, w] of [
          [0, 9],
          [13, 5],
        ]) {
          const Q0 = [];
          for (let i = 0; i <= 16; i++) {
            const q = (i / 16) * u,
              z = r.a + l * (-1.9 + 3.6 * q),
              d = 40 - o + 9 * Math.sin(q * 6);
            Q0.push([X - Math.cos(r.a) * 12 + Math.cos(z) * d, Y + Math.sin(z) * d * 0.82]);
          }
          fita(g, Q0, w, pv, f);
        }
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        risco(X, Y, 7, V1, { ang: r.a + l * 0.8, ab: 0.5, v: 220 });
        hit && hit();
      }, 80);
    },
    /* 2 · garça plana, penas caem no caminho */
    hv2: (s, t, c, hit) => {
      const [x0, y0] = (c && c.de) || ecen(s),
        [X, Y] = ecen(t),
        an = Math.atan2(Y - y0, X - x0),
        d = Math.cos(an) < 0 ? -1 : 1,
        V = 300;
      f3(V + 260, (g, k, tm) => {
        const u = eio(tm / V),
          f = tm > V ? 1 - (tm - V) / 260 : 1,
          x = x0 + (X - x0) * u,
          y = y0 + (Y - y0) * u - 16 - 26 * Math.sin(u * Math.PI) - (tm > V ? (tm - V) / 5 : 0);
        const Q0 = [];
        for (let i = 0; i <= 12; i++) {
          const q = (u * i) / 12;
          Q0.push([
            x0 + (X - x0) * q,
            y0 + (Y - y0) * q - 26 * Math.sin(q * Math.PI) + Math.sin(i * 0.9 + tm / 60) * 6,
          ]);
        }
        if (u > 0.1) fita(g, Q0, 9, pv, f * 0.7);
        bicho73(g, 'garca', V1, x, y, 128, { flip: d < 0, a: f, rot: d * (-0.15 + 0.3 * u) });
      });
      for (let i = 0; i < 6; i++)
        setTimeout(
          () => {
            const px = x0 + ((X - x0) * i) / 5.5,
              py = y0 + ((Y - y0) * i) / 5.5 - 22;
            f3(900, (g, k) =>
              comA(g, 1 - k * k, () =>
                em(g, px + Math.sin(k * 7 + i) * 14, py + 42 * k, Math.sin(k * 7 + i) * 0.8, 1, 1, () => {
                  poly(
                    g,
                    [
                      [-13, 0],
                      [0, -4.6],
                      [13, -1],
                      [0, 4],
                    ],
                    nv,
                  );
                  poly(
                    g,
                    [
                      [-11, 0],
                      [0, -3],
                      [11, -1],
                      [0, 2.4],
                    ],
                    '#fff',
                  );
                  fio(
                    g,
                    [
                      [-11, 0],
                      [10, -1],
                    ],
                    [[1, pv[1]]],
                  );
                }),
              ),
            );
          },
          (i * V) / 6,
        );
      setTimeout(() => {
        for (const q of [-1, 1])
          f3(320, (g, k) => {
            const Q0 = [];
            for (let i = 0; i <= 10; i++) {
              const w = (i / 10) * eo(Math.min(1, k * 2.4));
              Q0.push([X - q * 34 + q * 68 * w, Y - 30 + 60 * w]);
            }
            fita(g, Q0, 9, pv, 1 - k);
          });
        if (s === P) shake(3);
        hit && hit();
      }, V);
    },
    /* 3 · lâmina de ar dupla em rotação de moinho */
    hv3: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(130, r.D / 0.7),
        L = [];
      f3(V + 130, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = tm / V,
          x = r.x + (X - r.x) * u,
          y = r.y + (Y - r.y) * u,
          f = u > 1 ? 1 - (tm - V) / 130 : 1;
        L.push([x, y]);
        if (L.length > 10) L.shift();
        comA(g, f, () => {
          fio(g, L, [
            [26, pv[1], 0.25],
            [9, pv[2], 0.5],
          ]);
          em(g, x, y, tm / 30, 1, 1, () => {
            for (let i = 0; i < 3; i++)
              em(g, 0, 0, (i * TAU) / 3, 1, 1, () => {
                const lam = (m, q) => {
                  g.fillStyle = q;
                  g.beginPath();
                  g.moveTo(0, -3 * m);
                  g.quadraticCurveTo(20 * m, -17 * m, 37 * m, 4 * m);
                  g.quadraticCurveTo(19 * m, -5, 0, 4 * m);
                  g.fill();
                };
                lam(1.14, nv);
                lam(1, pv[2]);
                em(g, 2, 0, 0, 0.8, 0.6, () => lam(1, '#fff'));
              });
            disc(g, 0, 0, 6, nv);
            disc(g, 0, 0, 4, '#fff');
          });
        });
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        for (let i = 0; i < 3; i++)
          f3(
            260,
            (g, k) => {
              const z = r.a + i * 1.05 + 0.4,
                d = 40 * eo(Math.min(1, k * 2.5));
              fita(
                g,
                Array.from({ length: 7 }, (_, j) => {
                  const q = j / 3 - 1;
                  return [X + Math.cos(z) * d * q, Y + Math.sin(z) * d * q];
                }),
                5,
                pv,
                1 - k,
              );
            },
            { delay: i * 26 },
          );
        hit && hit();
      }, V);
    },
    /* 4 · cata-vento: seis pás de ar abrem em flor */
    hv4: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      f3(620, (g, k, tm) => {
        const [x, y] = ecen(s),
          u = eo(Math.min(1, k * 2.4)),
          a = k > 0.5 ? (1 - k) * 2 : 1;
        em(g, x, y + 10, 0, 1, 0.56, () =>
          em(g, 0, 0, tm / 120, 1, 1, () => {
            for (let i = 0; i < 6; i++) {
              const z = (i / 6) * TAU,
                Q0 = [];
              for (let j = 0; j <= 12; j++) {
                const q = j / 12;
                Q0.push([Math.cos(z + q * 1.5) * R * 1.12 * q * u, Math.sin(z + q * 1.5) * R * 1.12 * q * u]);
              }
              fita(g, Q0, 17, pv, a);
            }
          }),
        );
      });
      setTimeout(() => {
        const [x, y] = ecen(s);
        for (let i = 0; i < 8; i++) {
          const z = (i / 8) * TAU;
          f3(560, (g, k) =>
            comA(g, 1 - k, () =>
              em(
                g,
                x + Math.cos(z) * R * (0.5 + 0.8 * eo(k)),
                y + 6 + Math.sin(z) * R * (0.27 + 0.43 * eo(k)) - 18 * k,
                k * 12 + i,
                1,
                1,
                () => {
                  poly(
                    g,
                    [
                      [-9, 0],
                      [0, -5],
                      [10, 0],
                      [0, 5],
                    ],
                    nv,
                  );
                  poly(
                    g,
                    [
                      [-7, 0],
                      [0, -3.4],
                      [8, 0],
                      [0, 2],
                    ],
                    '#8ad86a',
                  );
                },
              ),
            ),
          );
        }
        onda(x, y + 14, R * 1.15, V1, { w: 8 });
        if (s === P) shake(3);
        hit && hit();
      }, 110);
    },
    /* 5 · nuvenzinha sob os pés e asas nos tornozelos */
    hv5: (s, t, c, hit) => {
      hit && hit();
      f3(2300, (g, k, tm) => {
        const [x, y] = efeet(s),
          a = env(k, 0.05, 0.2),
          u = mola3(clamp01(tm / 280));
        comA(g, a, () => {
          em(g, x, y + 4 + Math.sin(tm / 170) * 1.6, 0, u, u * 0.8, () => nuvem(g, 17));
          for (const q of [-1, 1])
            for (let i = 0; i < 4; i++)
              em(g, x + q * 11, y - 9, 0, q, 1, () =>
                em(g, 0, 0, -1 + i * 0.36 + Math.sin(tm / 55) * 0.3, u, u, () => {
                  const L = 37 - i * 5;
                  poly(
                    g,
                    [
                      [0, -4],
                      [L * 0.6, -7],
                      [L, 0],
                      [L * 0.5, 4],
                      [0, 4],
                    ],
                    nv,
                  );
                  poly(
                    g,
                    [
                      [1, -2.4],
                      [L * 0.6, -5],
                      [L * 0.92, 0],
                      [L * 0.5, 2],
                      [1, 2],
                    ],
                    i % 2 ? pv[2] : '#fff',
                  );
                }),
              );
        });
        for (let i = 0; i < 5; i++) {
          const w = (tm / 520 + i / 5) % 1;
          comA(g, a * Math.sin(w * Math.PI), () =>
            fio(
              g,
              [
                [x + (i - 2) * 14, y - 8 - 66 * w],
                [x + (i - 2) * 14, y - 30 - 66 * w],
              ],
              [
                [4, pv[1]],
                [1.6, '#fff'],
              ],
            ),
          );
        }
      });
    },
    /* 6 · quatro pés de vento batem de norte, sul, leste e oeste */
    hv6: (s, t, c, hit) => {
      [0, 1.571, 3.142, 4.712].forEach((z, i) => {
        const d0 = i * 75;
        f3(
          300,
          (g, k) => {
            const [X, Y] = ecen(t),
              u = eo(Math.min(1, k * 2.4)),
              d = 92 * (1 - u) + 8,
              x = X + Math.cos(z) * d,
              y = Y + Math.sin(z) * d * 0.9;
            comA(g, k > 0.5 ? (1 - k) * 2 : 1, () =>
              em(g, x, y, z + Math.PI, 1, i % 2 ? -1 : 1, () => {
                for (const [L, w, q] of [
                  [70, 15, pv[1]],
                  [52, 9, pv[2]],
                  [36, 4, '#fff'],
                ]) {
                  g.fillStyle = q;
                  g.beginPath();
                  g.moveTo(0, -w);
                  g.quadraticCurveTo(-L * 0.4, -w * 0.5, -L, 7);
                  g.quadraticCurveTo(-L * 0.4, w, 0, w);
                  g.fill();
                }
                const f = (m, q) => {
                  g.fillStyle = q;
                  g.beginPath();
                  g.moveTo(-15 * m, -7 * m);
                  g.lineTo(6 * m, -13 * m);
                  g.quadraticCurveTo(15 * m, -12 * m, 14 * m, -2);
                  g.lineTo(13 * m, 12 * m);
                  g.quadraticCurveTo(8 * m, 17 * m, 3 * m, 12 * m);
                  g.lineTo(2 * m, 4 * m);
                  g.lineTo(-15 * m, 7 * m);
                  g.fill();
                };
                f(1.2, nv);
                f(1, '#fff');
                g.fillStyle = pv[1];
                g.fillRect(-13, -6, 5, 12);
              }),
            );
          },
          { delay: d0 },
        );
        setTimeout(() => {
          const [X, Y] = ecen(t);
          risco(X, Y, 5, V1, { ang: z + Math.PI, ab: 0.5, v: 200 });
        }, d0 + 75);
      });
      setTimeout(() => hit && hit(), 90);
      setTimeout(() => {
        const [X, Y] = ecen(t);
        onda(X, Y + 14, 42, V1, { w: 7 });
      }, 310);
    },
    /* 7 · furacão com olho aberto: anéis inclinados e folhas */
    hv7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      if (!c.start) {
        hit && setTimeout(hit, 40);
        return;
      }
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.06, 0.12),
          u = eo(clamp01(tm / 360));
        for (const fr of [0, 1]) {
          for (let j = 0; j < 7; j++) {
            const w = j / 6,
              r = R * (0.3 + 0.72 * w) * u,
              Y = y - 118 * w * u,
              X = x + Math.sin(tm / 260 + j * 0.8) * 8 * w,
              z0 = tm / (90 + j * 10) + j;
            for (let q = 0; q < 2; q++) {
              const Q0 = [];
              for (let i = 0; i <= 14; i++) {
                const z = z0 + q * Math.PI + (i / 14) * 2.3;
                Q0.push([X + Math.cos(z) * r, Y + Math.sin(z) * r * 0.34, Math.sin(z)]);
              }
              const P0 = Q0.filter(p => p[2] > 0 == fr);
              if (P0.length > 2) fita(g, P0, 8 + 5 * w, pv, a * (fr ? 0.85 : 0.42));
            }
          }
          for (let i = 0; i < 12; i++) {
            const w = (tm / 1500 + hsh(i)) % 1,
              z = tm / 130 + i * 2.1,
              r = R * (0.35 + 0.75 * w);
            if (Math.sin(z) > 0 == fr)
              comA(g, a * Math.sin(w * Math.PI), () =>
                em(g, x + Math.cos(z) * r, y - 118 * w + Math.sin(z) * r * 0.34, z * 2, 1, 1, () => {
                  poly(
                    g,
                    [
                      [-8, 0],
                      [0, -4.4],
                      [9, 0],
                      [0, 4.4],
                    ],
                    nv,
                  );
                  poly(
                    g,
                    [
                      [-6, 0],
                      [0, -3],
                      [7, 0],
                      [0, 2],
                    ],
                    i % 3 ? '#8ad86a' : '#e8c84a',
                  );
                }),
              );
          }
        }
      });
      f3(
        sk.dur,
        (g, k, tm) =>
          comA(g, env(k, 0.06, 0.12) * 0.7, () =>
            em(g, x, y, 0, 1, 0.5, () => {
              for (let i = 0; i < 4; i++) {
                const Q0 = [],
                  z0 = tm / 200 + i * 1.57;
                for (let j = 0; j <= 10; j++) {
                  const q = j / 10;
                  Q0.push([
                    Math.cos(z0 - q * 1.9) * R * (0.25 + 0.8 * q),
                    Math.sin(z0 - q * 1.9) * R * (0.25 + 0.8 * q),
                  ]);
                }
                fita(g, Q0, 7, pv, 0.8);
              }
            }),
          ),
        { ground: 1 },
      );
    },
    /* 8 · fitas de seda verde flutuam em volta do corpo */
    hv8: (s, t, c, hit) => {
      hit && hit();
      f3(4200, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.03, 0.1),
          u = eo(clamp01(tm / 420));
        for (const fr of [0, 1])
          for (let j = 0; j < 3; j++) {
            const Q0 = [];
            for (let i = 0; i <= 26; i++) {
              const q = (i / 26) * u,
                z = q * 6.6 + (tm / 480) * (j % 2 ? -1 : 1) + j * 2.09;
              Q0.push([
                x + Math.cos(z) * (37 + 5 * Math.sin(q * 9 + tm / 200)),
                y - 30 + 58 * q + Math.sin(z) * 11 + Math.sin(tm / 260 + j + q * 5) * 5,
                Math.sin(z),
              ]);
            }
            let P0 = [];
            const solta = () => {
              if (P0.length > 2)
                comA(g, a * (fr ? 0.92 : 0.45), () => {
                  const A1 = P0.map(([p, q]) => [p, q - 5]),
                    B1 = P0.map(([p, q]) => [p, q + 5]).reverse();
                  poly(g, [...A1.map(([p, q]) => [p, q - 1.6]), ...B1.map(([p, q]) => [p, q + 1.6])], nv);
                  poly(g, [...A1, ...B1], j === 1 ? '#d8fff0' : j ? pv[1] : pv[2]);
                  fio(
                    g,
                    A1.map(([p, q]) => [p, q + 2.4]),
                    [[1.4, '#fff']],
                  );
                });
              P0 = [];
            };
            for (const p of Q0) p[2] > 0 == fr ? P0.push(p) : solta();
            solta();
          }
        glow3(x, y, 52, pv[1], 0.25 * a);
      });
    },
    /* 9 · sopro: bocas de nuvem sopram uma rajada em espirais */
    hv9: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy),
        nx = -Math.sin(a),
        ny = Math.cos(a);
      f3(820, (g, k, tm) => {
        const f = env(k, 0.1, 0.35),
          u = eo(clamp01(tm / 260));
        for (let j = -2; j < 3; j++) {
          const Q0 = [];
          for (let i = 0; i <= 26; i++) {
            const q = (i / 26) * u,
              w = j * (6 + 15 * q) + Math.sin(q * 9 - tm / 60 + j) * 5;
            Q0.push([sx + Math.cos(a) * D * q + nx * w, sy + Math.sin(a) * D * q + ny * w]);
          }
          if (u > 0.1) fita(g, Q0, 9 - Math.abs(j) * 1.6, pv, f * 0.9);
        }
        for (let i = 0; i < 5; i++) {
          const q = (tm / 420 + i / 5) % 1,
            o = (i - 2) * 17 * q,
            X = sx + Math.cos(a) * D * q * u + nx * o,
            Y = sy + Math.sin(a) * D * q * u + ny * o,
            P0 = [];
          for (let j = 0; j <= 16; j++) {
            const z = (j / 16) * 8 + tm / 80,
              d = 14 * (1 - j / 18) * (0.5 + q);
            P0.push([X + Math.cos(z) * d, Y + Math.sin(z) * d]);
          }
          comA(g, f * Math.sin(q * Math.PI), () =>
            fio(g, P0, [
              [5.4, nv],
              [3, '#fff'],
            ]),
          );
        }
        comA(g, f, () =>
          em(g, sx + Math.cos(a) * 16, sy + Math.sin(a) * 16 - 4, 0, 1, 1, () => {
            nuvem(g, 19 + 2.4 * Math.sin(tm / 50));
            disc(g, -8, -7, 2.6, nv);
            disc(g, 8, -7, 2.6, nv);
            disc(g, Math.cos(a) * 11, 5 + Math.sin(a) * 6, 5, nv);
          }),
        );
      });
      setTimeout(() => {
        risco(ex, ey, 9, V1, { ang: a, ab: 0.5, v: 260 });
        if (s === P) shake(3);
        hit && hit();
      }, 150);
    },
    /* 10 · dragão de vento sobe em caracol e desaba */
    hv10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 620,
        pos = u => {
          const z = u * 9.4,
            r = R * (1.05 - 0.7 * u);
          return [x + Math.cos(z) * r, y - 168 * u + Math.sin(z) * r * 0.4, Math.sin(z)];
        };
      f3(V + 260, (g, k, tm) => {
        const cai = clamp01((tm - V + 110) / 110),
          f = tm > V ? 1 - (tm - V) / 260 : 1,
          h = eio(clamp01(tm / (V - 110))),
          N = 34,
          L = [];
        for (let i = 0; i < N; i++) {
          const u = h - i * 0.021;
          if (u > 0) {
            const p = pos(u);
            L.push([p[0] + (x - p[0]) * cai, p[1] + (y - 10 - p[1]) * cai * cai, p[2], i]);
          }
        }
        comA(g, f, () => {
          for (const fr of [0, 1]) {
            for (const [X, Y, z, i] of L.slice().reverse())
              if (z > 0 == fr) {
                const w = 17 * (1 - (i / N) * 0.82) * (i < 3 ? 0.8 : 1);
                disc(g, X, Y, w + 2.4, nv);
                disc(g, X, Y, w, pv[1]);
                disc(g, X, Y - w * 0.25, w * 0.72, pv[2]);
                if (i % 2)
                  poly(
                    g,
                    [
                      [X - 5, Y - w * 0.8],
                      [X + 2, Y - w - 11],
                      [X + 6, Y - w * 0.8],
                    ],
                    '#fff',
                  );
              }
          }
          if (L.length) {
            const [X, Y] = L[0],
              p = L[1] || L[0],
              d = X < p[0] ? -1 : 1;
            em(g, X, Y - 6, cai ? d * 0.9 : 0, 1, 1, () => bicho73(g, 'dragao', V1, d * 12, -4, 112, { flip: d < 0 }));
          }
        });
        glow3(x, y - 80, R, pv[1], 0.4 * f);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(16);
        for (let i = 0; i < 9; i++) {
          const z0 = (i / 9) * TAU;
          f3(720, (g, k) => {
            const Q0 = [];
            for (let j = 0; j <= 12; j++) {
              const q = j / 12,
                d = R * (0.2 + 1.15 * eo(k)) * (0.35 + 0.65 * q);
              Q0.push([x + Math.cos(z0 + q * 1.3 + k * 1.4) * d, y - 8 + Math.sin(z0 + q * 1.3 + k * 1.4) * d * 0.5]);
            }
            fita(g, Q0, 17 * (1 - k * 0.5), pv, 1 - k * k);
          });
        }
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.24), V1, { delay: i * 90, w: 13, life: 620 });
        f3(420, (g, k) => clarao4(g, V1, x, y - 18, 54, k));
      }, V);
    },

    /* ======================== HARMONIA ======================== */
    /* 1 · palma aberta de luz empurra e deixa impressões */
    hh1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(130, r.D / 0.6);
      f3(V + 170, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = Math.min(1, tm / V),
          f = tm > V ? 1 - (tm - V) / 170 : 1;
        for (let i = 3; i >= 0; i--) {
          const w = Math.max(0, u - i * 0.12),
            x = r.x + (X - r.x) * w,
            y = r.y + (Y - r.y) * w;
          comA(g, f * (i ? 0.3 - i * 0.06 : 1), () =>
            em(g, x, y, r.a, 0.55, 1, () =>
              em(g, 0, 0, 1.57, 1, 1, () => palma(g, (i ? 15 : 17) * (tm > V ? 1.3 : 1), [nh, ph[1], ph[2]])),
            ),
          );
        }
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        for (let i = 0; i < 6; i++) {
          const z = r.a + (i - 2.5) * 0.4;
          f3(420, (g, k) =>
            comA(g, 1 - k, () =>
              em(g, X + Math.cos(z) * 40 * eo(k), Y + Math.sin(z) * 40 * eo(k), z + k * 3, 1, 1, () => petala(g, 6)),
            ),
          );
        }
        hit && hit();
      }, V);
    },
    /* 2 · anel de respiração contrai e expande com notas de luz */
    hh2: (s, t, c, hit) => {
      f3(1250, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.08, 0.25),
          m = 0.5 + 0.5 * Math.cos(k * TAU * 1.5),
          R = 24 + 34 * m;
        comA(g, a, () => {
          for (let i = 0; i < 12; i++) {
            const z = (i / 12) * TAU + tm / 1400;
            em(g, x + Math.cos(z) * R, y + Math.sin(z) * R, z, 0.7 + 0.5 * m, 0.7 + 0.5 * m, () =>
              petala(g, 11, i % 2 ? undefined : [nh, '#ffe08a', '#fffbe8', '#fff']),
            );
          }
          g.strokeStyle = '#fff';
          g.lineWidth = 2.6;
          g.beginPath();
          g.arc(x, y, R - 9, 0, TAU);
          g.stroke();
        });
        glow3(x, y, R * 1.5, ph[1], 0.5 * a);
      });
      setTimeout(() => {
        hit && hit();
        const [x, y] = ecen(s);
        f3(420, (g, k) => nucleo(g, H1, x, y, 42 * (1 - k * 0.3), 1 - k));
      }, 420);
    },
    /* 3 · pétalas em leque de samurai: trajetória em S, corta e abre em flor */
    hh3: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(170, r.D / 0.56),
        l = Math.random() < 0.5 ? -1 : 1,
        L = [];
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          o = Math.sin(k * TAU) * 27 * l,
          x = r.x + (X - r.x) * k - Math.sin(r.a) * o,
          y = r.y + (Y - r.y) * k + Math.cos(r.a) * o;
        L.push([x, y]);
        if (L.length > 11) L.shift();
        if (L.length > 2) fita(g, L, 6, ph, 0.7);
        em(g, x, y, tm / 46, 1, 1, () => petala(g, 16));
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(460, (g, k) =>
          comA(g, 1 - k * k, () =>
            em(g, X, Y, k * 1.4, 1, 1, () => {
              for (let i = 0; i < 5; i++)
                em(g, 0, 0, (i * TAU) / 5, 1, 1, () => {
                  g.translate(9 + 22 * eo(k), 0);
                  petala(g, 13);
                });
              disc(g, 0, 0, 5, '#ffe08a');
            }),
          ),
        );
        hit && hit();
      }, V);
    },
    /* 4 · ramo de cerejeira cresce em volta e floresce */
    hh4: (s, t, c, hit) => {
      hit && hit();
      f3(3000, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.03, 0.18),
          u = eo(clamp01(tm / 800)),
          Q0 = [],
          n = 30;
        for (let i = 0; i <= n * u; i++) {
          const q = i / n,
            z = 2.4 + q * 7.6;
          Q0.push([x + Math.cos(z) * (36 - 7 * q), y + 30 - 82 * q + Math.sin(z) * 10, Math.sin(z)]);
        }
        for (const fr of [0, 1])
          comA(g, a * (fr ? 1 : 0.55), () => {
            let P0 = [];
            const solta = () => {
              fio(g, P0, [
                [8, '#1c0c0a'],
                [5, '#6a4030'],
                [1.6, '#a87858'],
              ]);
              P0 = [];
            };
            for (const p of Q0) p[2] > 0 == fr ? P0.push(p) : solta();
            solta();
            Q0.forEach((p, i) => {
              if (i % 3 || p[2] > 0 != fr) return;
              const m = mola3(clamp01((tm - 260 - i * 34) / 260));
              if (m > 0)
                em(g, p[0], p[1], i, m, m, () => {
                  for (let j = 0; j < 5; j++) {
                    const w = (j * TAU) / 5;
                    disc(g, Math.cos(w) * 5.4, Math.sin(w) * 5.4, 5, nh);
                    disc(g, Math.cos(w) * 5.4, Math.sin(w) * 5.4, 4, j % 2 ? ph[2] : '#fff');
                  }
                  disc(g, 0, 0, 3, '#f0a030');
                });
            });
          });
        for (let i = 0; i < 6; i++) {
          const w = (tm / 1500 + hsh(i)) % 1;
          comA(g, a * Math.sin(w * Math.PI) * (tm > 700 ? 1 : 0), () =>
            em(g, x + (hsh(i + 3) - 0.5) * 70 + Math.sin(w * 7) * 9, y - 48 + 86 * w, w * 8, 1, 1, () => petala(g, 5)),
          );
        }
        glow3(x, y, 50, ph[1], 0.25 * a);
      });
    },
    /* 5 · bolha com peixe carpa nadando dentro */
    hh5: (s, t, c, hit) => {
      hit && hit();
      f3(4400, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.02, 0.1),
          u = mola3(clamp01(tm / 360)),
          R = 47 * u,
          w1 = 1 + 0.03 * Math.sin(tm / 170),
          z = tm / 620;
        const peixe = fr => {
          if (Math.sin(z) > 0 != fr) return;
          const d = Math.sin(z) > 0 ? -1 : 1;
          bicho73(g, 'carpa', H1, x + Math.cos(z) * R * 0.68, y + 4 + Math.sin(z) * 9, 44 * u, {
            flip: d < 0,
            a: a * (fr ? 1 : 0.5),
            rot: Math.sin(tm / 90) * 0.1,
          });
        };
        peixe(false);
        comA(g, a, () =>
          em(g, x, y, 0, w1, 2 - w1, () => {
            const q = g.createRadialGradient(0, 0, R * 0.5, 0, 0, Math.max(1, R));
            q.addColorStop(0, 'rgba(255,208,228,0)');
            q.addColorStop(0.8, 'rgba(224,122,176,.2)');
            q.addColorStop(1, 'rgba(255,240,250,.65)');
            g.fillStyle = q;
            g.beginPath();
            g.arc(0, 0, R, 0, TAU);
            g.fill();
            g.strokeStyle = nh;
            g.lineWidth = 3.6;
            g.stroke();
            g.strokeStyle = ph[2];
            g.lineWidth = 2;
            g.stroke();
            fio(
              g,
              Array.from({ length: 9 }, (_, i) => [
                Math.cos(-2.6 + i * 0.13) * R * 0.83,
                Math.sin(-2.6 + i * 0.13) * R * 0.83,
              ]),
              [[5, '#fff']],
            );
            disc(g, -R * 0.3, -R * 0.76, 2.6, '#fff');
          }),
        );
        peixe(true);
      });
    },
    /* 6 · lua puxa a maré: ondas com crista enrolada em roda */
    hh6: (s, t, c, hit, sk) => {
      const R = sk.rad * T,
        m = ['#2a1040', '#9a5ac8', '#e8b4f0', '#ffffff'];
      f3(780, (g, k, tm) => {
        const [x, y] = ecen(s),
          u = eo(Math.min(1, k * 1.7)),
          a = k > 0.6 ? (1 - k) / 0.4 : 1,
          n = 10;
        for (const fr of [0, 1])
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + 0.3;
            if (Math.sin(z) > 0 != fr) continue;
            const X = x + Math.cos(z) * R * u,
              Y = y + 14 + Math.sin(z) * R * 0.5 * u,
              h = 36 * Math.sin(Math.min(1, k * 1.6) * 2.4) * (0.8 + 0.3 * hsh(i)),
              q = Math.cos(z) < 0 ? -1 : 1;
            if (h > 1)
              comA(g, a, () =>
                em(g, X, Y, 0, q, 1, () => {
                  for (const [w, c1] of [
                    [1.16, m[0]],
                    [1, m[1]],
                    [0.62, m[2]],
                  ]) {
                    g.fillStyle = c1;
                    g.beginPath();
                    g.moveTo(-24 * w, 3);
                    g.quadraticCurveTo(-6, -h * 0.5 * w, 2, -h * w);
                    g.quadraticCurveTo(22 * w, -h * 1.04 * w, 19 * w, -h * 0.5);
                    g.quadraticCurveTo(13, -h * 0.8, 9, -h * 0.48);
                    g.quadraticCurveTo(8, -h * 0.16, 25 * w, 3);
                    g.fill();
                  }
                  disc(g, 19, -h * 0.55, 3.6, '#fff');
                  disc(g, 13, -h * 0.95, 2.8, '#fff');
                }),
              );
          }
        comA(g, a, () =>
          em(g, x, y - 58, 0, 1, 1, () => {
            disc(g, 0, 0, 15, m[0]);
            disc(g, 0, 0, 12.6, '#fff6e0');
            disc(g, 5, -3, 10.4, m[1]);
          }),
        );
        glow3(x, y - 58, 32, '#fff', 0.5 * a);
      });
      setTimeout(() => {
        const [x, y] = ecen(s);
        onda(x, y + 14, R * 1.1, H1, { w: 9 });
        hit && hit();
      }, 150);
    },
    /* 7 · jardim de areia: sulcos em volta de pedras, com lanterna */
    hh7: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (!c.start) {
        const z = Math.random() * TAU;
        f3(620, (g, k) =>
          comA(g, 1 - k, () =>
            em(g, c.x + Math.cos(z) * R * 0.6, c.y + Math.sin(z) * R * 0.3 - 34 * k, 0, 1, 1, () =>
              lotus(g, 13, 0.4 + 0.6 * eo(k)),
            ),
          ),
        );
        hit && setTimeout(hit, 60);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const u = eo(clamp01(tm / 420)),
            a = env(k, 0.02, 0.1);
          comA(g, a, () =>
            em(g, c.x, c.y, 0, 1, 0.52, () => {
              g.fillStyle = '#5a4a38';
              g.beginPath();
              g.arc(0, 0, R * 1.04 * u, 0, TAU);
              g.fill();
              g.fillStyle = '#e8dcc0';
              g.beginPath();
              g.arc(0, 0, R * u, 0, TAU);
              g.fill();
              g.save();
              g.clip();
              for (const [X, Y, q] of [
                [0, 0, 7],
                [-0.52, -0.2, 3],
                [0.5, 0.32, 3],
                [0.3, -0.58, 2],
              ])
                for (let i = q; i > 0; i--) {
                  const d = R * 0.13 * i * u;
                  if (q === 7 && i > 5) continue;
                  g.strokeStyle = '#b8a47c';
                  g.lineWidth = 3;
                  g.beginPath();
                  g.arc(X * R, Y * R, d + 9, 0, TAU);
                  g.stroke();
                  g.strokeStyle = '#fffaf0';
                  g.lineWidth = 1.6;
                  g.beginPath();
                  g.arc(X * R, Y * R + 2, d + 9, 0, TAU);
                  g.stroke();
                }
              g.restore();
            }),
          );
        },
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.05, 0.1),
          u = mola3(clamp01((tm - 200) / 340));
        if (u > 0) {
          for (const [X, Y, z] of [
            [-0.52, -0.2, 13],
            [0.3, -0.58, 10],
            [0.5, 0.32, 14],
          ]) {
            const x = c.x + X * R,
              y = c.y + Y * R * 0.52;
            comA(g, a, () =>
              em(g, x, y, 0, u, u, () => {
                g.fillStyle = '#1c1a18';
                g.beginPath();
                g.ellipse(0, -z * 0.3, z * 1.2, z * 0.85, 0, 0, TAU);
                g.fill();
                g.fillStyle = '#6a7068';
                g.beginPath();
                g.ellipse(0, -z * 0.34, z * 1.05, z * 0.7, 0, 0, TAU);
                g.fill();
                g.fillStyle = '#a8b0a0';
                g.beginPath();
                g.ellipse(-z * 0.3, -z * 0.56, z * 0.5, z * 0.3, 0, 0, TAU);
                g.fill();
              }),
            );
          }
          const x = c.x + R * 0.76,
            y = c.y - R * 0.18;
          comA(g, a, () =>
            em(g, x, y, 0, u, u, () => {
              g.fillStyle = '#1c1a18';
              g.fillRect(-6, -21, 12, 23);
              g.fillStyle = '#8a9088';
              g.fillRect(-4, -20, 8, 21);
              g.fillStyle = '#1c1a18';
              g.fillRect(-12, -37, 24, 17);
              g.fillStyle = '#ffd98a';
              g.fillRect(-8, -34, 16, 12);
              poly(
                g,
                [
                  [-19, -36],
                  [-8, -49],
                  [8, -49],
                  [19, -36],
                ],
                '#1c1a18',
              );
              poly(
                g,
                [
                  [-15, -38],
                  [-7, -46],
                  [7, -46],
                  [15, -38],
                ],
                '#8a9088',
              );
            }),
          );
          glow3(x, y - 28, 40, '#ffc86a', 0.5 * a);
        }
      });
    },
    /* 8 · yin-yang se monta e dois orbes giram */
    hh8: (s, t, c, hit) => {
      hit && hit();
      f3(2200, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.05, 0.2),
          u = eo(clamp01(tm / 420)),
          R = 26;
        comA(g, a, () =>
          em(g, x, y - 66, tm / 900 + (1 - u) * 4, 1, 1, () => {
            for (const q of [0, 1])
              em(g, q ? 38 * (1 - u) : -38 * (1 - u), 0, q * Math.PI, 1, 1, () => {
                for (const [m, c1] of [
                  [2.6, nh],
                  [0, q ? '#4a1c48' : '#ffffff'],
                ]) {
                  g.fillStyle = c1;
                  g.beginPath();
                  g.arc(0, 0, R + m, -1.571, 1.571);
                  g.arc(0, R / 2, R / 2 + m * 0.1, 1.571, -1.571, true);
                  g.arc(0, -R / 2, R / 2, 1.571, -1.571);
                  g.fill();
                }
              });
            if (u > 0.98) {
              disc(g, 0, -R / 2, 4.4, '#4a1c48');
              disc(g, 0, R / 2, 4.4, '#fff');
            }
          }),
        );
        for (let i = 0; i < 2; i++) {
          const z = tm / 330 + i * Math.PI,
            X = x + Math.cos(z) * 42,
            Y = y + 4 + Math.sin(z) * 14;
          comA(g, a, () => {
            disc(g, X, Y, 9, nh);
            disc(g, X, Y, 7, i ? '#4a1c48' : '#fff');
            disc(g, X - 2, Y - 2, 2.6, i ? ph[1] : ph[2]);
          });
          glow3(X, Y, 20, ph[1], 0.6 * a);
        }
        glow3(x, y - 66, 42, ph[2], 0.45 * a);
      });
    },
    /* 9 · aurora: cortina de cores ondula pela linha */
    hh9: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy),
        C = [
          ['#e07ab0', 60],
          ['#b48aff', 48],
          ['#7ad8ff', 36],
          ['#a8ffd0', 22],
        ];
      f3(900, (g, k, tm) => {
        const u = eo(clamp01(tm / 230)),
          f = k > 0.55 ? (1 - k) / 0.45 : 1,
          n = Math.max(8, Math.round(D / 11));
        comA(g, f * 0.85, () => {
          for (const [c1, h] of C) {
            const A1 = [],
              B1 = [];
            for (let i = 0; i <= n * u; i++) {
              const q = i / n,
                w = Math.sin(q * 8 - tm / 110) * 9,
                X = sx + Math.cos(a) * D * q,
                Y = sy + Math.sin(a) * D * q + w + 12;
              A1.push([X, Y]);
              B1.push([
                X + Math.sin(q * 5 + tm / 170) * 6,
                Y - h * (1 + 0.3 * Math.sin(q * 13 + tm / 70)) * Math.sin(Math.min(1, q * 3 + 0.3) * 1.57),
              ]);
            }
            if (A1.length > 1) comA(g, 0.62, () => poly(g, [...A1, ...B1.reverse()], c1));
          }
          const L = [];
          for (let i = 0; i <= n * u; i++) {
            const q = i / n;
            L.push([sx + Math.cos(a) * D * q, sy + Math.sin(a) * D * q + Math.sin(q * 8 - tm / 110) * 9 + 12]);
          }
          fio(g, L, [
            [7, ph[2], 0.7],
            [3, '#fff'],
          ]);
        });
      });
      setTimeout(() => {
        risco(ex, ey, 9, H1, { ang: a, ab: 0.6, v: 220 });
        hit && hit();
      }, 130);
    },
    /* 10 · lótus colossal abre, chove luz e as pétalas explodem */
    hh10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 620;
      f3(V, (g, k, tm) => {
        const u = mola3(clamp01(tm / 420)),
          ab = 0.12 + 0.88 * eo(clamp01((tm - 170) / 380));
        comA(g, Math.min(1, k * 6), () =>
          em(g, x, y + 16, 0, u, u, () => {
            for (let i = 0; i < 8; i++) {
              const z = (i / 8) * TAU;
              g.fillStyle = '#1c4a30';
              g.beginPath();
              g.ellipse(Math.cos(z) * R * 0.52, Math.sin(z) * R * 0.26, R * 0.3, R * 0.14, 0, 0, TAU);
              g.fill();
              g.fillStyle = '#4a9a5a';
              g.beginPath();
              g.ellipse(Math.cos(z) * R * 0.52, Math.sin(z) * R * 0.26 - 2, R * 0.26, R * 0.11, 0, 0, TAU);
              g.fill();
            }
            lotus(g, R * 0.74, ab);
            disc(g, 0, -R * 0.14, R * 0.1 * ab, '#ffe08a');
          }),
        );
        glow3(x, y - 34, R * 1.1, ph[1], 0.5 * k);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(13);
        for (const [n, d, z] of [
          [14, 1.25, 25],
          [9, 0.8, 19],
        ])
          for (let i = 0; i < n; i++) {
            const w = (i / n) * TAU + n;
            f3(820, (g, k) => {
              const e = eo(k);
              comA(g, 1 - k * k, () =>
                em(
                  g,
                  x + Math.cos(w) * R * d * e,
                  y - 26 + Math.sin(w) * R * d * 0.55 * e - 34 * Math.sin(k * Math.PI),
                  w + k * 3,
                  1,
                  1,
                  () => petala(g, z),
                ),
              );
            });
          }
        f3(900, (g, k) => {
          for (let i = 0; i < 7; i++) {
            const z = (i / 7) * TAU,
              X = x + Math.cos(z) * R * 0.6,
              Y = y + Math.sin(z) * R * 0.3,
              h = 120 * eo(Math.min(1, k * 2));
            comA(g, (1 - k) * 0.75, () =>
              soma(g, () => {
                poly(
                  g,
                  [
                    [X - 9, Y],
                    [X - 4, Y - h],
                    [X + 4, Y - h],
                    [X + 9, Y],
                  ],
                  ph[1],
                );
                poly(
                  g,
                  [
                    [X - 3, Y],
                    [X, Y - h],
                    [X + 3, Y],
                  ],
                  '#fff',
                );
              }),
            );
          }
        });
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.22), H1, { delay: i * 100, w: 13, life: 640 });
        f3(420, (g, k) => clarao4(g, H1, x, y - 26, 56, k));
      }, V);
    },
  });
}
