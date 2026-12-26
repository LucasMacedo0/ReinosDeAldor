import './monge.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { shake, ecen } from '../../efeitos/particulas.js';
import { eo, f3, TAU, glow3, clamp01, disc, hsh, oval, poly, ePuffs, PAL3 } from '../../efeitos/pecas.js';
import { SKFX } from '../receitas.js';
import { clarao4, bola4, chama4 } from '../acabamento.js';
import {
  onda,
  em,
  comA,
  mola3,
  fio,
  env,
  estrelaP,
  bicho73,
  eio,
  rumo,
  brasaChao,
  lascas,
  risco,
  poliN,
  bz,
} from './base.js';
import { cav73 } from './necromante.js';
/* INVOCADOR v73 — Elemental, Dracônico e Espectral: 30 habilidades, cada uma com o seu desenho */
{
  const E1 = 'elemental',
    D1 = 'draconico',
    S1 = 'espectral',
    pd = PAL3.draconico,
    ps = PAL3.espectral,
    ag = ['#0a2440', '#1f7ac0', '#6ac8f0', '#ffffff'],
    fg = PAL3.fogo,
    gl = PAL3.gelo,
    tr = ['#1c1208', '#6a4a2a', '#b88a58', '#e8c898'],
    nd = '#22040a',
    ne = '#06282a';
  const pedraI = (g, z) => {
    poly(
      g,
      [
        [-z, -z * 0.4],
        [-z * 0.1, -z],
        [z, -z * 0.2],
        [z * 0.7, z * 0.8],
        [-z * 0.6, z * 0.8],
      ],
      tr[0],
    );
    poly(
      g,
      [
        [-z * 0.75, -z * 0.3],
        [-z * 0.1, -z * 0.78],
        [z * 0.76, -z * 0.15],
        [0, z * 0.2],
      ],
      tr[3],
    );
    poly(
      g,
      [
        [-z * 0.75, -z * 0.3],
        [0, z * 0.2],
        [-z * 0.46, z * 0.6],
      ],
      tr[1],
    );
    poly(
      g,
      [
        [0, z * 0.2],
        [z * 0.76, -z * 0.15],
        [z * 0.55, z * 0.6],
        [-z * 0.46, z * 0.6],
      ],
      tr[2],
    );
  };
  const gelinho = (g, z) => {
    poly(
      g,
      [
        [-z, 0],
        [0, -z * 0.5],
        [z * 1.3, 0],
        [0, z * 0.5],
      ],
      gl[0],
    );
    poly(
      g,
      [
        [-z * 0.8, 0],
        [0, -z * 0.34],
        [z * 1.1, 0],
      ],
      '#fff',
    );
    poly(
      g,
      [
        [-z * 0.8, 0],
        [0, z * 0.34],
        [z * 1.1, 0],
      ],
      gl[2],
    );
  };
  const escama = (g, z, c = [nd, pd[0], pd[1], pd[2], pd[3]]) => {
    const f = (m, q) => {
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(-z * 0.8 * m, -z * 0.7 * m);
      g.quadraticCurveTo(0, -z * 1.05 * m, z * 0.8 * m, -z * 0.7 * m);
      g.quadraticCurveTo(z * 0.85 * m, z * 0.5 * m, 0, z * 1.1 * m);
      g.quadraticCurveTo(-z * 0.85 * m, z * 0.5 * m, -z * 0.8 * m, -z * 0.7 * m);
      g.fill();
    };
    f(1.16, c[0]);
    f(1, c[2]);
    em(g, -z * 0.1, -z * 0.12, 0, 0.68, 0.68, () => f(1, c[3]));
    fio(
      g,
      [
        [-z * 0.45, -z * 0.6],
        [-z * 0.1, -z * 0.7],
      ],
      [[z * 0.16, c[4]]],
    );
  };
  const garraD = (g, L, w) => {
    for (const [m, q] of [
      [1.25, nd],
      [1, pd[1]],
      [0.6, pd[2]],
      [0.22, '#fff'],
    ]) {
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(0, -w * m);
      g.quadraticCurveTo(L * 0.7, -w * 0.9 * m, L + (m - 1) * 8, w * 1.1);
      g.quadraticCurveTo(L * 0.5, w * 0.5 * m, 0, w * m);
      g.fill();
    }
  };
  /* fantasma: cabeça, braços e cauda que ondula para trás (eixo x = frente) */
  const alma = (g, z, t, c = [ne, ps[1], ps[2], ps[3]], tipo = 0) => {
    const f = (m, q) => {
      g.fillStyle = q;
      g.beginPath();
      g.arc(z * 0.3, 0, z * 0.72 * m, -1.7, 1.7);
      g.quadraticCurveTo(-z * 0.9, z * 0.8 * m + Math.sin(t / 70) * z * 0.2, -z * 2.5, Math.sin(t / 60) * z * 0.5);
      g.quadraticCurveTo(-z * 0.9, -z * 0.6 * m + Math.sin(t / 70) * z * 0.2, z * 0.24, -z * 0.72 * m);
      g.fill();
    };
    f(1.18, c[0]);
    f(1, c[1]);
    em(g, z * 0.1, 0, 0, 0.8, 0.74, () => f(1, c[2]));
    disc(g, z * 0.42, -z * 0.1, z * 0.44, c[3]);
    disc(g, z * 0.36, -z * 0.2, z * 0.14, c[0]);
    disc(g, z * 0.7, -z * 0.18, z * 0.13, c[0]);
    g.fillStyle = c[0];
    g.beginPath();
    g.ellipse(z * 0.56, z * 0.2, z * (tipo ? 0.1 : 0.13), z * (tipo ? 0.1 : 0.24), 0, 0, TAU);
    g.fill();
  };
  const selo = (g, x, y, R, p, t, n, a) =>
    comA(g, a, () =>
      em(g, x, y, 0, 1, 0.5, () => {
        for (const [r, w, q] of [
          [1, 6, p[0]],
          [1, 3, p[1]],
          [0.8, 1.6, p[2]],
        ]) {
          g.strokeStyle = q;
          g.lineWidth = w;
          g.beginPath();
          g.arc(0, 0, R * r, 0, TAU);
          g.stroke();
        }
        fio(g, poliN(n, R * 0.8, t / 700), [
          [4, p[0]],
          [2.2, p[2]],
        ]);
      }),
    );
  const raioZ = (a, b, sd, j = 13) => {
    const n = 9,
      L = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        o = i && i < n ? (hsh(sd + i) - 0.5) * j * 2 : 0,
        z = Math.atan2(b[1] - a[1], b[0] - a[0]) + 1.57;
      L.push([a[0] + (b[0] - a[0]) * u + Math.cos(z) * o, a[1] + (b[1] - a[1]) * u + Math.sin(z) * o]);
    }
    return L;
  };
  Object.assign(SKFX, {
    /* ======================== ELEMENTAL ======================== */
    /* 1 · peixe-gota: esfera de água com duas luas de espuma, estoura em coroa */
    ie1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(130, r.D / 0.6);
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          x = r.x + (X - r.x) * k,
          y = r.y + (Y - r.y) * k;
        for (let i = 5; i > 0; i--) {
          const u = Math.max(0, k - i * 0.05);
          disc(g, r.x + (X - r.x) * u, r.y + (Y - r.y) * u + Math.sin(tm / 40 + i) * 4, 8 - i, ag[1]);
          disc(g, r.x + (X - r.x) * u - 1, r.y + (Y - r.y) * u - 1 + Math.sin(tm / 40 + i) * 4, 4.6 - i * 0.6, ag[2]);
        }
        em(g, x, y, r.a, 1 + 0.12 * Math.sin(tm / 34), 1 - 0.12 * Math.sin(tm / 34), () => {
          disc(g, 0, 0, 15, ag[0]);
          disc(g, 0, 0, 13, ag[1]);
          disc(g, -2, -2, 9.6, ag[2]);
          disc(g, -5, -5, 3.6, '#fff');
        });
        for (const q of [0, Math.PI]) {
          const z = tm / 60 + q;
          disc(g, x + Math.cos(z) * 21, y + Math.sin(z) * 9, 4, ag[0]);
          disc(g, x + Math.cos(z) * 21, y + Math.sin(z) * 9, 2.8, '#fff');
        }
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(420, (g, k) => {
          const h = 34 * Math.sin(Math.min(1, k * 1.2) * 2.6);
          comA(g, 1 - k * k, () => {
            for (let i = 0; i < 9; i++) {
              const z = (i / 9) * TAU,
                x = X + Math.cos(z) * (14 + 20 * k),
                y = Y + 14 + Math.sin(z) * (7 + 9 * k);
              for (const [m, q] of [
                [1.3, ag[0]],
                [1, ag[1]],
                [0.5, '#fff'],
              ])
                poly(
                  g,
                  [
                    [x - 5 * m, y],
                    [x + Math.cos(z) * 9, y - h * (1 + (m - 1) * 0.3)],
                    [x + 5 * m, y],
                  ],
                  q,
                );
              disc(g, x + Math.cos(z) * 10, y - h - 5, 2.6, ag[2]);
            }
          });
        });
        hit && hit();
      }, V);
    },
    /* 2 · fornalha: brasas se juntam em ovo de fogo e o elemental sai */
    ie2: (s, t, c, hit) => {
      const { x, y } = c;
      f3(950, (g, k, tm) => {
        const u = clamp01(tm / 480),
          a = env(k, 0.06, 0.3);
        selo(g, x, y, 34 * mola3(u * 1.4), fg, tm, 3, a);
        comA(g, a, () => {
          for (let i = 0; i < 9; i++) {
            const z = (i / 9) * TAU + tm / 210,
              d = 58 * (1 - eo(u));
            if (d > 3) chama4(g, 'fogo', x + Math.cos(z) * d, y - 10 + Math.sin(z) * d * 0.5, 24, 9, tm, i / 9);
          }
          if (u > 0.5) {
            const m = mola3((u - 0.5) * 2),
              q = tm > 480 ? 1 + (tm - 480) / 300 : 1;
            for (let i = 0; i < 3; i++)
              chama4(g, 'fogo', x + (i - 1) * 13 * q, y + 3, (68 - Math.abs(i - 1) * 20) * m, 24, tm, i / 3);
          }
        });
        glow3(x, y - 20, 56, fg[1], 0.5 * a * u);
      });
      setTimeout(() => {
        risco(x, y - 18, 10, 'fogo', { ang: -1.57, ab: 1.2, v: 190 });
        onda(x, y, 44, 'fogo', { w: 6 });
        hit && hit();
      }, 420);
    },
    /* 3 · três pontas de cristal rochoso em tridente, com fissura */
    ie3: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        L = [
          [0, 0.05, 98, 0, 17],
          [-0.55, 0.1, 66, -0.34, 13],
          [0.55, 0.1, 66, 0.34, 13],
          [-0.86, 0.3, 40, -0.6, 10],
          [0.86, 0.3, 40, 0.6, 10],
          [-0.24, 0.5, 34, -0.2, 9],
          [0.3, 0.52, 32, 0.24, 9],
        ].sort((a, b) => a[1] - b[1]);
      f3(
        130,
        (g, k) =>
          comA(g, k, () =>
            em(g, x, y, 0, 1, 0.5, () => {
              for (let i = 0; i < 5; i++)
                fio(
                  g,
                  [
                    [0, 0],
                    [Math.cos(i * 1.257) * R * k, Math.sin(i * 1.257) * R * k],
                  ],
                  [
                    [8, tr[0]],
                    [3, '#ffc86a'],
                  ],
                );
            }),
          ),
        { ground: 1 },
      );
      setTimeout(() => {
        f3(950, (g, k, tm) => {
          for (const [dx, dy, h, z, w] of L) {
            const u = mola3(clamp01((tm - Math.abs(dx) * 90) / 190)) * (k > 0.75 ? 1 - (k - 0.75) * 4 : 1);
            if (u > 0)
              em(g, x + dx * R, y + dy * R * 0.5, z, 1, 1, () => {
                const H = h * u;
                poly(
                  g,
                  [
                    [-w - 2, 4],
                    [-w * 0.8, -H * 0.5],
                    [0, -H - 5],
                    [w * 0.9, -H * 0.42],
                    [w + 2, 4],
                  ],
                  tr[0],
                );
                poly(
                  g,
                  [
                    [-w, 3],
                    [-w * 0.66, -H * 0.5],
                    [0, -H],
                    [-w * 0.1, 3],
                  ],
                  tr[3],
                );
                poly(
                  g,
                  [
                    [-w * 0.1, 3],
                    [0, -H],
                    [w * 0.5, -H * 0.44],
                    [w * 0.4, 3],
                  ],
                  tr[2],
                );
                poly(
                  g,
                  [
                    [w * 0.4, 3],
                    [w * 0.5, -H * 0.44],
                    [w * 0.8, -H * 0.4],
                    [w, 3],
                  ],
                  tr[1],
                );
                fio(
                  g,
                  [
                    [-w * 0.3, -H * 0.2],
                    [0, -H * 0.45],
                    [-w * 0.1, -H * 0.7],
                  ],
                  [[2.6, '#ffb04a']],
                );
              });
          }
        });
        lascas(x, y - 10, 11, pedraI, { v: 200, up: 160, s: 7, g: 420 });
        ePuffs(x, y, 7, R * 0.8, '#4a3a28', '#b8a080', { up: 16 });
        if (s === P) shake(6);
        hit && hit();
      }, 130);
    },
    /* 4 · flocos encaixam num floco grande que gira e quebra */
    ie4: (s, t, c, hit) => {
      const { x, y } = c,
        floco = (g, R, u) => {
          for (const [w, q] of [
            [7, gl[0]],
            [4, gl[2]],
            [1.6, '#fff'],
          ])
            for (let i = 0; i < 6; i++)
              em(g, 0, 0, (i * TAU) / 6, 1, 1, () => {
                fio(
                  g,
                  [
                    [0, 0],
                    [R * u, 0],
                  ],
                  [[w, q]],
                );
                for (const [d, l] of [
                  [0.45, 0.3],
                  [0.72, 0.22],
                ])
                  if (u > d)
                    for (const e of [-1, 1])
                      fio(
                        g,
                        [
                          [R * d, 0],
                          [R * (d + l * 0.7), e * R * l],
                        ],
                        [[w * 0.8, q]],
                      );
              });
        };
      f3(560, (g, k, tm) => {
        const u = eo(Math.min(1, k * 1.6));
        selo(g, x, y, 34, gl, -tm, 6, Math.min(1, k * 5));
        em(g, x, y - 26, tm / 420, 1, 1, () => floco(g, 38, u));
        glow3(x, y - 26, 50, gl[1], 0.5);
      });
      setTimeout(() => {
        lascas(x, y - 26, 13, gelinho, { v: 190, up: 40, s: 7 });
        onda(x, y, 46, 'gelo', { w: 6 });
        f3(620, (g, k) => {
          for (let i = 0; i < 6; i++) {
            const X = x + (i - 2.5) * 11,
              h = (16 + 12 * hsh(i)) * Math.sin(Math.min(1, k * 1.4) * 2.2);
            poly(
              g,
              [
                [X - 5, y + 4],
                [X, y + 4 - h],
                [X + 5, y + 4],
              ],
              gl[0],
            );
            poly(
              g,
              [
                [X - 3, y + 3],
                [X, y + 5 - h],
                [X + 3, y + 3],
              ],
              gl[2],
            );
          }
        });
        hit && hit();
      }, 520);
    },
    /* 5 · pássaro-raio salta: arco duplo com nós elétricos */
    ie5: (s, t, c, hit) => {
      const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s),
        rz = ['#1c2a6a', '#5a8aff', '#c8e4ff', '#ffffff'];
      f3(420, (g, k, tm) => {
        const B = ecen(t),
          sd = Math.floor(tm / 48) * 7,
          f = 1 - k * k,
          m = [(de[0] + B[0]) / 2, Math.min(de[1], B[1]) - 34];
        for (const q of [0, 1]) {
          const L0 = [];
          for (let i = 0; i <= 11; i++) {
            const u = i / 11,
              p = q ? bz(de, m, B, u) : [de[0] + (B[0] - de[0]) * u, de[1] + (B[1] - de[1]) * u],
              o = i && i < 11 ? 9 : 0;
            L0.push([p[0] + (hsh(sd + i + q * 30) - 0.5) * 2 * o, p[1] + (hsh(sd + i * 3 + q * 50) - 0.5) * 2 * o]);
          }
          fio(g, L0, [
            [13 * f, rz[0], 0.5 * f],
            [6.4 * f, rz[1], f],
            [2.6, '#fff', f],
          ]);
        }
        for (let i = 1; i < 4; i++) {
          const p = bz(de, m, B, i / 4);
          comA(g, f, () =>
            em(g, ...p, tm / 50, 1, 1, () => {
              poly(g, estrelaP(4, 12, 3.4), rz[1]);
              poly(g, estrelaP(4, 7, 2.4), '#fff');
            }),
          );
        }
        glow3(...B, 34, rz[1], 0.7 * f);
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(360, (g, k, tm) => {
          for (let i = 0; i < 5; i++) {
            const z = i * 1.257 + Math.floor(tm / 60);
            fio(
              g,
              raioZ(
                [X + Math.cos(z) * 9, Y + Math.sin(z) * 9],
                [X + Math.cos(z) * 36, Y + Math.sin(z) * 36],
                i * 9 + Math.floor(tm / 45),
                6,
              ),
              [
                [4.6 * (1 - k), rz[1]],
                [2 * (1 - k), '#fff'],
              ],
            );
          }
        });
        hit && hit();
      }, 70);
    },
    /* 6 · quatro totens de elemento giram e se ligam em losango */
    ie6: (s, t, c, hit) => {
      hit && hit();
      f3(2300, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.04, 0.2),
          P0 = [0, 1, 2, 3].map(i => {
            const z = i * 1.571 + tm / 640;
            return [x + Math.cos(z) * 46, y + 2 + Math.sin(z) * 17, Math.sin(z)];
          });
        comA(g, a * 0.8, () =>
          fio(
            g,
            [...P0, P0[0]],
            [
              [6, '#1c2440', 0.6],
              [2.6, '#fff6d0'],
            ],
          ),
        );
        [0, 1, 2, 3]
          .sort((i, j) => P0[i][2] - P0[j][2])
          .forEach(i => {
            const [X, Y] = P0[i],
              u = mola3(clamp01((tm - i * 110) / 300));
            if (u <= 0) return;
            comA(g, a, () =>
              em(g, X, Y, 0, u, u, () => {
                if (i === 0) {
                  chama4(g, 'fogo', 0, 13, 38, 15, tm, 0.2);
                } else if (i === 1) {
                  disc(g, 0, 0, 12, ag[0]);
                  disc(g, 0, 0, 10, ag[1]);
                  disc(g, -2, -2, 7, ag[2]);
                  disc(g, -4, -4, 2.6, '#fff');
                } else if (i === 2) em(g, 0, 0, tm / 600, 1, 1, () => pedraI(g, 12));
                else {
                  for (let j = 0; j < 3; j++) {
                    const L = [];
                    for (let q = 0; q <= 9; q++) {
                      const z = (q / 9) * 4.4 + tm / 90 + j * 2.09,
                        d = 3 + q;
                      L.push([Math.cos(z) * d, Math.sin(z) * d]);
                    }
                    fio(g, L, [
                      [4.4, '#14524e'],
                      [2.2, '#d8fff4'],
                    ]);
                  }
                }
              }),
            );
            glow3(X, Y, 24, [fg[1], ag[1], '#c89a5a', '#6af0d0'][i], 0.5 * a);
          });
      });
    },
    /* 7 · nuvem carregada com chuva em diagonal e raios de verdade */
    ie7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        H = 138;
      if (!c.start) {
        const z = Math.random() * TAU,
          d = Math.sqrt(Math.random()) * R * 0.8,
          X = x + Math.cos(z) * d,
          Y = y + Math.sin(z) * d * 0.5,
          sd = Math.random() * 99;
        f3(300, (g, k) => {
          const L = raioZ([x + Math.cos(z) * d * 0.5, y - H + 12], [X, Y], sd + (k > 0.3 ? 20 : 0), 13),
            f = 1 - k;
          fio(g, L, [
            [17 * f, '#2a3a9a', 0.45],
            [8 * f, '#7aa8ff'],
            [3.4 * f, '#fff'],
          ]);
          const q = L[4];
          fio(g, raioZ(q, [q[0] + (z > 3 ? 28 : -28), q[1] + 34], sd + 40, 6), [
            [4 * f, '#7aa8ff'],
            [1.6, '#fff'],
          ]);
          glow3(X, Y, 44, '#7aa8ff', f);
          oval(g, X, Y, 26 * eo(k), 12 * eo(k), '#c8e4ff', 3 * f);
        });
        hit && setTimeout(hit, 50);
        return;
      }
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.05, 0.1);
        comA(g, a, () => {
          for (let i = 0; i < 26; i++) {
            const w = (tm / 330 + hsh(i)) % 1,
              X = x + (hsh(i + 30) - 0.5) * R * 1.8,
              Y = y - H + 14 + (H - 6) * w + (hsh(i + 9) - 0.5) * R * 0.5;
            fio(
              g,
              [
                [X + 9 * (1 - w), Y - 15],
                [X, Y],
              ],
              [[2.2, '#8ac8f0', 0.8]],
            );
          }
          for (const [m, q] of [
            [1.12, '#0c1220'],
            [1, '#2a3654'],
            [0.72, '#4a5a80'],
            [0.42, '#7a8cb0'],
          ])
            for (let i = 0; i < 9; i++) {
              const X = x + (i - 4) * R * 0.22 + Math.sin(tm / 420 + i) * 3,
                r = (18 + 9 * hsh(i * 3)) * (1 - Math.abs(i - 4) * 0.08);
              disc(g, X, y - H - (1 - m) * 17 + (i % 2) * 8, r * m, q);
            }
        });
      });
      f3(sk.dur, (g, k) => comA(g, env(k, 0.05, 0.1) * 0.5, () => oval(g, x, y, R, R * 0.5, '#141c34')), { ground: 1 });
    },
    /* 8 · placas hexagonais de rocha se fecham em favo */
    ie8: (s, t, c, hit) => {
      hit && hit();
      f3(4300, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.02, 0.1) * (tm > 900 ? 0.74 : 1),
          L = [
            [0, 0],
            [0, -26],
            [0, 26],
            [-23, -13],
            [23, -13],
            [-23, 13],
            [23, 13],
          ];
        L.forEach(([dx, dy], i) => {
          const u = clamp01((tm - i * 60) / 220),
            e = u * u,
            m = 1 + 1.6 * (1 - e);
          if (u <= 0) return;
          comA(g, a * u, () =>
            em(g, x + dx * m, y - 2 + dy * m, (1 - e) * 1.4, 1, 1, () => {
              poly(g, poliN(6, 16.4, 0), tr[0]);
              poly(g, poliN(6, 14, 0), tr[2]);
              const h = poliN(6, 14, 0);
              poly(g, [h[3], h[4], h[5], [0, 0]], tr[3]);
              poly(g, [h[0], h[1], h[2], [0, 0]], tr[1]);
              const br = 0.5 + 0.5 * Math.sin(tm / 260 + i);
              comA(g, 0.4 + 0.6 * br, () =>
                em(g, 0, 0, 0, 1, 1, () => {
                  poly(g, poliN(6, 5.6, 0.5), '#ffb04a');
                  poly(g, poliN(6, 3, 0.5), '#fff6d0');
                }),
              );
            }),
          );
        });
        glow3(x, y, 54, '#e8a04a', 0.25 * a);
      });
    },
    /* 9 · mãos de pedra se apoiam no chão e o golem se ergue */
    ie9: (s, t, c, hit) => {
      const { x, y } = c;
      f3(1300, (g, k, tm) => {
        const a = env(k, 0.03, 0.25),
          u = mola3(clamp01(tm / 300)),
          v = eo(clamp01((tm - 320) / 420));
        selo(g, x, y, 58 * eo(clamp01(tm / 260)), [tr[0], '#c89a5a', '#ffe0a0'], tm, 4, a);
        comA(g, a, () => {
          g.save();
          g.beginPath();
          g.rect(x - 110, y - 160, 220, 166);
          g.clip();
          em(g, x, y + 74 - 74 * v, 0, 1, 1, () => {
            em(g, 0, -42, 0, 1, 1, () => {
              pedraI(g, 34);
              em(g, 0, -37, 0, 1, 1, () => {
                pedraI(g, 18);
                disc(g, -7, -2, 4, tr[0]);
                disc(g, 8, -2, 4, tr[0]);
                disc(g, -7, -2, 2.6, '#ffc84a');
                disc(g, 8, -2, 2.6, '#ffc84a');
              });
            });
          });
          g.restore();
          for (const q of [-1, 1])
            em(g, x + q * 46, y + 2, 0, q, u, () => {
              poly(
                g,
                [
                  [-20, 3],
                  [-23, -20],
                  [-8, -32],
                  [14, -29],
                  [22, -11],
                  [19, 3],
                ],
                tr[0],
              );
              poly(
                g,
                [
                  [-17, 1],
                  [-20, -18],
                  [-7, -28],
                  [3, -27],
                  [0, 1],
                ],
                tr[3],
              );
              poly(
                g,
                [
                  [0, 1],
                  [3, -27],
                  [13, -26],
                  [19, -10],
                  [16, 1],
                ],
                tr[2],
              );
              for (let i = 0; i < 3; i++) {
                g.fillStyle = tr[0];
                g.fillRect(-13 + i * 10, -9, 2.6, 10);
              }
            });
        });
      });
      for (const q of [-1, 1]) ePuffs(x + q * 46, y, 4, 18, '#4a3a28', '#b8a080', { up: 14 });
      if (s === P) shake(5);
      setTimeout(() => {
        lascas(x, y - 30, 12, pedraI, { v: 180, up: 130, s: 7, g: 420 });
        if (s === P) shake(6);
        hit && hit();
      }, 620);
    },
    /* 10 · quatro cometas de elemento espiralam e se fundem num prisma */
    ie10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 620,
        C = [
          [fg[0], fg[1], fg[2]],
          [ag[0], ag[1], ag[2]],
          [tr[0], '#a87a3a', '#ffd890'],
          ['#14524e', '#37b39f', '#d8fff4'],
        ];
      f3(V, (g, k, tm) => {
        const u = k * k;
        for (let i = 0; i < 4; i++) {
          const L = [];
          for (let j = 0; j < 14; j++) {
            const w = Math.max(0, u - j * 0.022),
              z = i * 1.571 + w * 8,
              d = R * 1.35 * (1 - w) + 6;
            L.push([x + Math.cos(z) * d, y - 74 * w - 20 + Math.sin(z) * d * 0.5]);
          }
          const h = L[0];
          fio(g, L, [
            [24, C[i][0], 0.6],
            [14, C[i][1]],
            [5, C[i][2]],
          ]);
          em(g, ...h, tm / 100, 1, 1, () => {
            if (i === 2) pedraI(g, 19);
            else {
              disc(g, 0, 0, 18, C[i][0]);
              disc(g, 0, 0, 15, C[i][1]);
              disc(g, -3, -3, 9, C[i][2]);
              disc(g, -5, -5, 3.6, '#fff');
            }
          });
          glow3(...h, 40, C[i][1], 0.6);
        }
        const m = clamp01((k - 0.55) / 0.45);
        if (m > 0)
          em(g, x, y - 94, tm / 160, m, m, () => {
            poly(g, poliN(4, 44, 0), '#fff');
            for (let i = 0; i < 4; i++) {
              const p = poliN(4, 38, 0);
              poly(g, [p[i], p[i + 1], [0, 0]], C[i][1]);
            }
            poly(g, poliN(4, 14, 0.78), '#fff');
          });
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(17);
        for (let q = 0; q < 4; q++)
          for (let j = 0; j < 4; j++) {
            const z = (q + (j + 0.5) / 4) * 1.571,
              d = R * (0.35 + 0.62 * ((j * 0.37 + 0.2) % 1)),
              X = x + Math.cos(z) * d,
              Y = y + Math.sin(z) * d * 0.5;
            f3(
              820,
              (g, k, tm) => {
                const u = Math.sin(Math.min(1, k * 1.5) * 2.2);
                comA(g, k > 0.7 ? (1 - k) / 0.3 : 1, () => {
                  if (q === 0) chama4(g, 'fogo', X, Y + 4, 84 * u, 24, tm, j / 4);
                  else if (q === 1) {
                    for (const [w, c1] of [
                      [13, ag[0]],
                      [10, ag[1]],
                      [4.6, '#fff'],
                    ])
                      poly(
                        g,
                        [
                          [X - w, Y + 3],
                          [X - w * 0.3, Y - 72 * u],
                          [X + w * 0.3, Y - 72 * u],
                          [X + w, Y + 3],
                        ],
                        c1,
                      );
                  } else if (q === 2) {
                    poly(
                      g,
                      [
                        [X - 15, Y + 4],
                        [X - 2, Y - 70 * u],
                        [X + 15, Y + 4],
                      ],
                      tr[0],
                    );
                    poly(
                      g,
                      [
                        [X - 11, Y + 2],
                        [X - 2, Y - 64 * u],
                        [X, Y + 2],
                      ],
                      tr[3],
                    );
                    poly(
                      g,
                      [
                        [X, Y + 2],
                        [X - 2, Y - 64 * u],
                        [X + 11, Y + 2],
                      ],
                      tr[1],
                    );
                  } else {
                    const L = [];
                    for (let i = 0; i <= 20; i++) {
                      const w = i / 20,
                        e = w * 13 + tm / 60;
                      L.push([X + Math.cos(e) * (4 + 17 * w), Y - 72 * w * u + Math.sin(e) * 5]);
                    }
                    fio(g, L, [
                      [7, '#14524e'],
                      [4, '#a8f5e0'],
                      [1.6, '#fff'],
                    ]);
                  }
                });
              },
              { delay: j * 34 },
            );
          }
        f3(420, (g, k) => clarao4(g, E1, x, y - 30, 58, k));
        ['fogo', 'gelo', 'ossos', 'vento'].forEach((p, i) =>
          onda(x, y, R * (0.95 + i * 0.16), p, { delay: i * 70, w: 11, life: 620 }),
        );
      }, V);
    },

    /* ======================== DRACÔNICO ======================== */
    /* 1 · cabeça de dragão de fogo avança mordendo */
    id1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(140, r.D / 0.6),
        d = Math.cos(r.a) < 0 ? -1 : 1;
      f3(V + 130, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = Math.min(1, tm / V),
          f = tm > V ? 1 - (tm - V) / 130 : 1,
          x = r.x + (X - r.x) * u,
          y = r.y + (Y - r.y) * u;
        for (let i = 1; i < 6; i++) {
          const w = Math.max(0, u - i * 0.055);
          comA(g, f * (1 - i / 7), () =>
            chama4(
              g,
              D1,
              r.x + (X - r.x) * w,
              r.y + (Y - r.y) * w + 12 + Math.sin(tm / 40 + i) * 4,
              32 - i * 3,
              13,
              tm,
              i / 6,
            ),
          );
        }
        bicho73(g, 'dragao', D1, x, y - 4, 70 * (tm > V ? 1.25 : 1), {
          flip: d < 0,
          a: f,
          rot: d < 0 ? r.a - Math.PI : r.a,
        });
        glow3(x, y, 38, pd[1], 0.5 * f);
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(240, (g, k) => clarao4(g, D1, X, Y, 20, k));
        risco(X, Y, 7, D1, { ang: r.a, ab: 0.8, v: 200 });
        hit && hit();
      }, V);
    },
    /* 2 · ovo de escamas racha com luz dentro */
    id2: (s, t, c, hit) => {
      const { x, y } = c,
        ovo = (m, g, q) => {
          g.fillStyle = q;
          g.beginPath();
          g.moveTo(0, -31 * m);
          g.bezierCurveTo(19 * m, -29 * m, 27 * m, 2 * m, 20 * m, 14 * m);
          g.bezierCurveTo(13 * m, 24 * m, -13 * m, 24 * m, -20 * m, 14 * m);
          g.bezierCurveTo(-27 * m, 2 * m, -19 * m, -29 * m, 0, -31 * m);
          g.closePath();
          g.fill();
        };
      f3(760, (g, k, tm) => {
        const u = mola3(clamp01(tm / 220)),
          tr0 = tm > 260 ? Math.sin(tm / 17) * 0.1 : 0,
          q = clamp01((tm - 300) / 380);
        oval(g, x, y + 5, 27 * u, 10 * u, 'rgba(0,0,0,.4)');
        for (let i = 0; i < 7; i++) {
          const z = (i / 7) * TAU;
          fio(
            g,
            [
              [x + Math.cos(z) * 16, y + 3 + Math.sin(z) * 6],
              [x + Math.cos(z + 0.5) * 34, y + 4 + Math.sin(z + 0.5) * 11],
            ],
            [
              [7, '#2a1808'],
              [3.6, '#9a6a3a'],
            ],
          );
        }
        em(g, x, y - 17, tr0, u, u, () => {
          ovo(1.1, g, nd);
          ovo(1, g, pd[1]);
          g.save();
          ovo(0.96, g, pd[0]);
          g.clip();
          for (let r = 0; r < 6; r++)
            for (let j = -3; j < 4; j++) em(g, j * 12 + (r % 2) * 6, -26 + r * 9.5, 0, 1, 1, () => escama(g, 7));
          g.restore();
          if (q > 0) {
            const L = [
              [-20, 2],
              [-12, -6],
              [-6, 3],
              [1, -7],
              [7, 2],
              [13, -6],
              [20, 1],
            ].slice(0, 2 + Math.floor(q * 5));
            fio(g, L, [
              [8, pd[1]],
              [4.6, pd[3]],
              [2, '#fff'],
            ]);
          }
        });
        glow3(x, y - 16, 34 + 30 * q, pd[2], 0.7 * q);
      });
      setTimeout(() => {
        lascas(x, y - 20, 14, (g, z) => escama(g, z), { v: 210, up: 90, s: 7 });
        f3(300, (g, k) => clarao4(g, D1, x, y - 18, 30, k));
        hit && hit();
      }, 720);
    },
    /* 3 · sopro: labaredas em cone saindo de mandíbula */
    id3: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy),
        d = Math.cos(a) < 0 ? -1 : 1,
        nx = -Math.sin(a),
        ny = Math.cos(a);
      f3(760, (g, k, tm) => {
        const f = env(k, 0.12, 0.3),
          u = eo(clamp01(tm / 260));
        for (let i = 0; i < 20; i++) {
          const w = ((tm / 330 + i / 20) % 1) * u,
            o = (hsh(i * 3) - 0.5) * (10 + 46 * w),
            X = sx + Math.cos(a) * (22 + (D - 14) * w) + nx * o,
            Y = sy + Math.sin(a) * (22 + (D - 14) * w) + ny * o + 12;
          chama4(g, D1, X, Y, 26 + 36 * w, 11 + 10 * w, tm, (i % 10) / 10, f * Math.min(1, (1 - w) * 2.2));
        }
        bicho73(g, 'dragao', D1, sx + Math.cos(a) * 14, sy - 6 + Math.sin(a) * 14, 78, {
          flip: d < 0,
          a: f * 0.95,
          rot: d < 0 ? a - Math.PI : a,
        });
      });
      for (let i = 1; i < 5; i++)
        setTimeout(
          () => brasaChao(sx + (Math.cos(a) * D * i) / 4.5, sy + (Math.sin(a) * D * i) / 4.5 + 14, 20 + i * 2, D1, 900),
          i * 55,
        );
      setTimeout(() => hit && hit(), 150);
    },
    /* 4 · olho reptiliano abre com a pupila que se estreita e mira */
    id4: (s, t, c, hit) => {
      hit && hit();
      f3(2000, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.05, 0.2),
          ab = tm < 260 ? eo(tm / 260) : Math.abs(((tm - 260) % 900) - 860) < 40 ? 0.2 : 1,
          Y = y - 64,
          pu = 5 - 3 * clamp01((tm - 300) / 260);
        comA(g, a, () =>
          em(g, x, Y, 0, 1.15, 1.15, () => {
            const f = m => {
              g.beginPath();
              g.moveTo(-34 * m, 0);
              g.quadraticCurveTo(0, -31 * m * ab, 34 * m, 0);
              g.quadraticCurveTo(0, 25 * m * ab, -34 * m, 0);
            };
            for (let i = -3; i <= 3; i++)
              em(g, i * 9.6, -14 * ab - 6 + Math.abs(i) * 2.7, i * 0.18, 1, -1, () => escama(g, 5.6));
            g.fillStyle = nd;
            f(1.14);
            g.fill();
            g.fillStyle = '#ffb03a';
            f(1);
            g.fill();
            g.save();
            f(1);
            g.clip();
            const q = g.createRadialGradient(0, -1, 2, 0, -1, 27);
            q.addColorStop(0, '#fff6b0');
            q.addColorStop(0.45, '#ffb02a');
            q.addColorStop(1, '#a81c10');
            g.fillStyle = q;
            g.fillRect(-40, -40, 80, 80);
            for (let i = 0; i < 16; i++) {
              const z = (i / 16) * TAU;
              fio(
                g,
                [
                  [Math.cos(z) * 7, Math.sin(z) * 7],
                  [Math.cos(z) * 17, Math.sin(z) * 17],
                ],
                [[1.4, '#c84a10']],
              );
            }
            g.fillStyle = nd;
            g.beginPath();
            g.ellipse(Math.sin(tm / 330) * 4, 0, pu, 17, 0, 0, TAU);
            g.fill();
            disc(g, -7, -7, 3, '#fff');
            g.restore();
          }),
        );
        glow3(x, Y, 52, pd[2], 0.5 * a);
      });
    },
    /* 5 · pata gigante com três garras rasga em X vertical */
    id5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      f3(300, (g, k) => {
        const u = eo(Math.min(1, k * 2)),
          f = k > 0.6 ? (1 - k) * 2.5 : 1;
        comA(g, f, () =>
          em(g, x + R * (0.9 - 1.5 * u), y - R * (1.7 - 1.7 * u), 2.25, 1, 1, () => {
            disc(g, -16, 0, 25, nd);
            disc(g, -16, 0, 22, pd[1]);
            for (let i = 0; i < 4; i++) em(g, -26 + i * 7, -9 + (i % 2) * 13, -1.57, 1, 1, () => escama(g, 6));
            for (let i = -1; i < 2; i++) em(g, 0, i * 15, i * 0.2, 1, 1, () => garraD(g, 44, 9));
          }),
        );
      });
      setTimeout(() => {
        for (let i = -1; i < 2; i++)
          f3(
            620,
            (g, k) => {
              const u = eo(Math.min(1, k * 3.4)),
                f = k > 0.45 ? (1 - k) / 0.55 : 1,
                X = x + i * R * 0.44,
                Q0 = [];
              for (let j = 0; j <= 12; j++) {
                const q = (j / 12) * u;
                Q0.push([X + R * 0.62 - R * 1.24 * q + Math.sin(q * Math.PI) * 13, y - R * 0.82 + R * 1.42 * q]);
              }
              comA(g, f, () => {
                const tr1 = (m, c1) => {
                  const A1 = [],
                    B1 = [];
                  Q0.forEach(([p, q], j) => {
                    const h = 9 * m * Math.sin((j / 12) * Math.PI);
                    A1.push([p - h, q - h * 0.7]);
                    B1.unshift([p + h, q + h * 0.7]);
                  });
                  poly(g, [...A1, ...B1], c1);
                };
                tr1(1.6, nd);
                tr1(1.2, pd[1]);
                tr1(0.75, pd[2]);
                tr1(0.3, '#fff');
              });
            },
            { delay: (i + 1) * 28 },
          );
        brasaChao(x, y, R * 0.8, D1, 900);
        risco(x, y - 8, 12, D1, { ang: 2.25, ab: 0.7, v: 230 });
        if (s === P) shake(5);
        hit && hit();
      }, 90);
    },
    /* 6 · asas de dragão se fecham como capa e escamas acendem */
    id6: (s, t, c, hit) => {
      hit && hit();
      f3(4300, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.02, 0.1) * (tm > 900 ? 0.72 : 1),
          fe = eio(clamp01((tm - 120) / 420));
        for (const q of [-1, 1])
          comA(g, a, () =>
            em(g, x + q * 3, y - 26, 0, q, 1, () => {
              const L = [
                [0, 0],
                [16 + 38 * (1 - fe), -24 - 14 * (1 - fe)],
                [33 + 48 * (1 - fe), 2],
                [31 + 34 * (1 - fe), 40],
                [17 + 26 * (1 - fe), 47],
                [6 + 16 * (1 - fe), 42],
                [1, 53 - 22 * (1 - fe)],
              ];
              const f = (m, c1) => {
                g.fillStyle = c1;
                g.beginPath();
                g.moveTo(-1, -2 * m);
                g.quadraticCurveTo(L[1][0] * 0.5, L[1][1] * m, L[1][0], L[1][1] * m);
                g.quadraticCurveTo(L[2][0] * m, L[1][1] * 0.7, L[2][0] * m, L[2][1]);
                g.lineTo(L[3][0] * m, L[3][1] * m);
                g.quadraticCurveTo(L[4][0] + 3, L[4][1] - 11, L[4][0], L[4][1] * m);
                g.quadraticCurveTo(L[5][0] + 3, L[5][1] - 9, L[6][0], L[6][1] * m);
                g.closePath();
                g.fill();
              };
              f(1.09, nd);
              f(1, pd[1]);
              em(g, 2, 2, 0, 0.82, 0.86, () => f(1, '#e8602a'));
              for (const i of [2, 3, 4, 6])
                fio(
                  g,
                  [[L[1][0], L[1][1]], L[i]],
                  [
                    [5, nd],
                    [2.6, pd[2]],
                  ],
                );
              poly(
                g,
                [
                  [L[1][0] - 3, L[1][1]],
                  [L[1][0] + 3, L[1][1] - 15],
                  [L[1][0] + 6, L[1][1] + 1],
                ],
                '#ffeaa8',
              );
            }),
          );
        if (tm > 480)
          for (let i = 0; i < 5; i++) {
            const br = Math.pow(Math.max(0, Math.sin(tm / 330 - i * 0.7)), 4);
            comA(g, a * (0.4 + 0.6 * br), () => em(g, x, y - 22 + i * 13, 0, 1, 1, () => escama(g, 8)));
          }
        glow3(x, y, 58, pd[1], 0.25 * a);
      });
    },
    /* 7 · placas de crosta com lava que borbulha e gêiser */
    id7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      if (!c.start) {
        const z = Math.random() * TAU,
          d = Math.sqrt(Math.random()) * R * 0.7,
          X = x + Math.cos(z) * d,
          Y = y + Math.sin(z) * d * 0.5;
        f3(560, (g, k) => {
          const h = 66 * Math.sin(Math.min(1, k * 1.2) * 2.6);
          if (h > 0)
            for (const [w, q] of [
              [12, nd],
              [9, pd[1]],
              [5.4, pd[2]],
              [2.4, pd[3]],
            ]) {
              g.fillStyle = q;
              g.beginPath();
              g.moveTo(X - w * 1.5, Y);
              g.quadraticCurveTo(X - w * 0.4, Y - h * 0.4, X - w * 0.6, Y - h);
              g.arc(X, Y - h, w * 0.6, Math.PI, 0);
              g.quadraticCurveTo(X + w * 0.4, Y - h * 0.4, X + w * 1.5, Y);
              g.fill();
            }
          glow3(X, Y - 20, 40, pd[1], 0.6 * (1 - k));
        });
        lascas(
          X,
          Y - 34,
          5,
          (g, z) => {
            disc(g, 0, 0, z, pd[1]);
            disc(g, 0, 0, z * 0.6, pd[3]);
          },
          { v: 110, up: 130, s: 4.6, g: 460 },
        );
        hit && setTimeout(hit, 60);
        return;
      }
      const sd = Math.random() * 90;
      f3(
        sk.dur,
        (g, k, tm) => {
          const u = eo(clamp01(tm / 360)),
            a = env(k, 0.02, 0.14),
            pul = 0.5 + 0.5 * Math.sin(tm / 260);
          comA(g, a, () =>
            em(g, x, y, 0, 1, 0.5, () => {
              const f = (m, q) => {
                g.fillStyle = q;
                g.beginPath();
                for (let i = 0; i <= 30; i++) {
                  const z = (i / 30) * TAU,
                    d = R * m * u * (1 + 0.07 * (hsh(sd + (i % 30)) - 0.5) * 2);
                  g[i ? 'lineTo' : 'moveTo'](Math.cos(z) * d, Math.sin(z) * d);
                }
                g.fill();
              };
              f(1.06, '#1c0806');
              f(1, pul > 0.5 ? '#ff7a2a' : '#f86a22');
              f(0.72, '#ffa83a');
              f(0.38, '#ffd86a');
              for (let i = 0; i < 17; i++) {
                const z = i * 2.4 + tm / 9000,
                  d = R * 0.92 * Math.sqrt((i + 0.5) / 17) * u,
                  r = R * (0.15 + 0.04 * hsh(i + sd));
                em(g, Math.cos(z) * d, Math.sin(z) * d, i + tm / 5000, 1, 1, () => {
                  const p = Array.from({ length: 6 }, (_, j) => {
                    const w = (j / 6) * TAU,
                      q = r * (0.75 + 0.4 * hsh(sd + i * 7 + j));
                    return [Math.cos(w) * q, Math.sin(w) * q];
                  });
                  poly(g, p, '#1c0806');
                  poly(
                    g,
                    p.map(([p1, q]) => [p1 * 0.76 - 1, q * 0.76 - 3]),
                    '#4a2018',
                  );
                });
              }
            }),
          );
          glow3(x, y, R * 1.1, pd[1], 0.45 * a);
        },
        { ground: 1 },
      );
    },
    /* 8 · chifres, asas e cauda nascem no herói */
    id8: (s, t, c, hit) => {
      hit && hit();
      f3(2600, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.03, 0.18),
          u = mola3(clamp01(tm / 420)),
          b = Math.sin(tm / 190) * 0.16;
        comA(g, a, () => {
          const Q0 = Array.from({ length: 14 }, (_, i) => {
            const q = (i / 13) * u;
            return [x + 7 + q * 58, y + 22 + Math.sin(q * 5 + tm / 200) * 10 * q - q * q * 34];
          });
          fio(g, Q0.slice(0, 13), [
            [13, nd],
            [9, pd[1]],
            [3.4, pd[2]],
          ]);
          em(g, ...Q0[13], -0.9 + Math.sin(tm / 200) * 0.3, 1, 1, () => {
            poly(
              g,
              [
                [-4, -9],
                [17, 0],
                [-4, 9],
              ],
              nd,
            );
            poly(
              g,
              [
                [-2, -5],
                [13, 0],
                [-2, 5],
              ],
              pd[2],
            );
          });
          for (const q of [-1, 1]) {
            em(g, x + q * 8, y - 12, 0, q * u, u, () =>
              em(g, 0, 0, -0.1 + b, 1, 1, () => {
                const T0 = [
                    [74, -46],
                    [80, -8],
                    [58, 18],
                    [33, 24],
                  ],
                  f = (m, c1) => {
                    g.fillStyle = c1;
                    g.beginPath();
                    g.moveTo(-2, -4 * m);
                    g.quadraticCurveTo(24, -58 * m, 40, -52 * m);
                    g.quadraticCurveTo(60, -60 * m, T0[0][0] * m, T0[0][1] * m);
                    for (let i = 1; i < 4; i++)
                      g.quadraticCurveTo(
                        (T0[i - 1][0] + T0[i][0]) / 2 - 12,
                        (T0[i - 1][1] + T0[i][1]) / 2 - 4,
                        T0[i][0] * m,
                        T0[i][1] * m,
                      );
                    g.quadraticCurveTo(18, 8, 0, 11);
                    g.fill();
                  };
                f(1.07, nd);
                f(1, pd[1]);
                em(g, 3, -2, 0, 0.84, 0.84, () => f(1, '#ff7a3a'));
                for (const p of T0)
                  fio(
                    g,
                    [[38, -48], p],
                    [
                      [4.6, nd],
                      [2.4, pd[3]],
                    ],
                  );
              }),
            );
            em(g, x + q * 9, y - 37, 0, q * u, u, () => {
              for (const [m, c1] of [
                [1.3, nd],
                [1, '#ffeaa8'],
                [0.45, '#fff'],
              ]) {
                g.fillStyle = c1;
                g.beginPath();
                g.moveTo(-4 * m, 2);
                g.quadraticCurveTo(11, -5 * m, 13 + 2 * m, -25 - 3 * m);
                g.quadraticCurveTo(22 * m * 0.6 + 9, -2, 4 * m, 5 * m);
                g.fill();
              }
            });
          }
        });
        glow3(x, y, 72, pd[1], 0.4 * a);
      });
      setTimeout(() => {
        const [x, y] = ecen(s);
        for (let i = 0; i < 7; i++) {
          const z = (i / 7) * TAU;
          f3(420, (g, k, tm) =>
            chama4(
              g,
              D1,
              x + Math.cos(z) * 58 * eo(k),
              y + 24 + Math.sin(z) * 26 * eo(k),
              44 * (1 - k * 0.5),
              15,
              tm,
              i / 7,
              1 - k,
            ),
          );
        }
      }, 60);
    },
    /* 9 · portal de lava no chão e o dragão emerge */
    id9: (s, t, c, hit) => {
      const { x, y } = c;
      f3(1300, (g, k, tm) => {
        const a = env(k, 0.04, 0.25),
          u = mola3(clamp01(tm / 320)),
          v = clamp01((tm - 340) / 620);
        comA(g, a, () => {
          em(g, x, y, 0, u, u * 0.46, () => {
            for (const [r, q] of [
              [64, nd],
              [58, pd[1]],
              [48, pd[2]],
              [35, pd[3]],
            ])
              disc(g, 0, 0, r, q);
            for (let i = 0; i < 12; i++)
              em(g, 0, 0, (i / 12) * TAU + tm / 800, 1, 1, () => {
                g.translate(61, 0);
                g.rotate(-1.57);
                escama(g, 11);
              });
          });
          if (v > 0) {
            g.save();
            g.beginPath();
            g.rect(x - 150, y - 260, 300, 262 + (v > 0.5 ? 60 : 0));
            g.clip();
            bicho73(g, 'dragao', D1, x + 14 * Math.sin(v * 3), y + 62 - 178 * eo(v), 148, {
              rot: -1 + 0.8 * v,
              a: v > 0.75 ? (1 - v) * 4 : 1,
            });
            g.restore();
          }
          for (let i = 0; i < 7; i++) {
            const z = (i / 7) * TAU + tm / 600;
            if (Math.sin(z) > -0.2)
              chama4(g, D1, x + Math.cos(z) * 56 * u, y + 5 + Math.sin(z) * 25 * u, 46, 15, tm, i / 7);
          }
        });
        glow3(x, y - 20, 90, pd[1], 0.5 * a);
      });
      if (s === P) shake(4);
      setTimeout(() => {
        lascas(x, y - 10, 12, (g, z) => escama(g, z), { v: 200, up: 140, s: 7, g: 420 });
        if (s === P) shake(6);
        hit && hit();
      }, 560);
    },
    /* 10 · dragões mergulham em rasante e deixam trilha de explosões */
    id10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      const rasante = d0 => {
        const l = Math.random() < 0.5 ? -1 : 1,
          o = (Math.random() - 0.5) * R * 0.8,
          V = 640;
        f3(
          V,
          (g, k, tm) => {
            const u = k,
              X = x - l * R * 1.9 + l * R * 3.8 * u,
              Y = y + o - 26 - 190 * Math.pow(Math.abs(u - 0.5) * 2, 1.7),
              v = (Math.abs(u - 0.5) * 2) ** 0.7 * Math.sign(u - 0.5);
            comA(g, env(k, 0.12, 0.2), () => {
              oval(g, X, y + o + 8, 34, 11, 'rgba(0,0,0,.35)');
              for (let i = 1; i < 5; i++) {
                const w = Math.max(0, u - i * 0.035);
                chama4(
                  g,
                  D1,
                  x - l * R * 1.9 + l * R * 3.8 * w,
                  y + o - 14 - 190 * Math.pow(Math.abs(w - 0.5) * 2, 1.7),
                  44 - i * 6,
                  16,
                  tm,
                  i / 5,
                  0.8 - i * 0.14,
                );
              }
              bicho73(g, 'dragao', D1, X, Y, 112, { flip: l < 0, rot: -l * v * 0.8 });
            });
          },
          { delay: d0 },
        );
        for (let i = 0; i < 3; i++)
          setTimeout(
            () => {
              const X = x + l * R * (-0.55 + 0.55 * i),
                Y = y + o * 0.8;
              f3(380, (g, k) => bola4(g, D1, X, Y - 8, 25, k, i / 3));
              onda(X, Y, 38, D1, { w: 6, life: 340 });
              brasaChao(X, Y, 24, D1, 900);
              if (s === P || t === P) shake(3);
            },
            d0 + V * (0.36 + i * 0.14),
          );
      };
      if (!c.start) {
        if ((c.n0 = Math.random()) < 0.8) rasante(0);
        hit && setTimeout(hit, 300);
        return;
      }
      f3(
        sk.dur,
        (g, k, tm) => {
          const a = env(k, 0.05, 0.1);
          comA(g, a, () =>
            em(g, x, y, 0, 1, 0.5, () => {
              for (const [r, w, q] of [
                [1, 9, nd],
                [1, 4, pd[1]],
                [0.88, 1.8, pd[3]],
              ]) {
                g.strokeStyle = q;
                g.lineWidth = w;
                g.beginPath();
                g.arc(0, 0, R * r, 0, TAU);
                g.stroke();
              }
              for (let i = 0; i < 16; i++)
                em(g, 0, 0, (i / 16) * TAU + tm / 2400, 1, 1, () => {
                  g.translate(R * 0.94, 0);
                  g.rotate(-1.57);
                  escama(g, 9);
                });
            }),
          );
          glow3(x, y, R, pd[1], 0.3 * a);
        },
        { ground: 1 },
      );
    },

    /* ======================== ESPECTRAL ======================== */
    /* 1 · fantasma atravessa o alvo e sai do outro lado */
    is1: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(150, r.D / 0.52),
        d = Math.cos(r.a) < 0 ? -1 : 1;
      f3(V * 1.5, (g, k, tm) => {
        const u = tm / V,
          x = r.x + (r.X - r.x) * u - Math.sin(r.a) * Math.sin(u * 5) * 9,
          y = r.y + (r.Y - r.y) * u + Math.cos(r.a) * Math.sin(u * 5) * 9,
          f = u > 1 ? 1 - (u - 1) * 2 : Math.min(1, u * 5);
        comA(g, f, () => em(g, x, y, d < 0 ? r.a - Math.PI : r.a, d, 1, () => alma(g, 15, tm)));
        glow3(x, y, 36, ps[1], 0.55 * f);
      });
      setTimeout(() => {
        f3(420, (g, k) => {
          const [X, Y] = ecen(t);
          comA(g, 1 - k, () =>
            em(g, X, Y, 0, 1 + k * 0.5, 1 + k * 0.5, () => {
              g.strokeStyle = ps[2];
              g.lineWidth = 4 * (1 - k);
              g.beginPath();
              g.ellipse(0, 0, 20, 31, 0, 0, TAU);
              g.stroke();
            }),
          );
        });
        hit && hit();
      }, V);
    },
    /* 2 · lamparina antiga se acende e o espírito sai do bico */
    is2: (s, t, c, hit) => {
      const { x, y } = c;
      f3(1100, (g, k, tm) => {
        const a = env(k, 0.06, 0.25),
          u = eo(clamp01((tm - 220) / 520)),
          Q0 = [];
        for (let i = 0; i <= 16 * u; i++) {
          const q = i / 16;
          Q0.push([x + 27 + Math.sin(q * 7 + tm / 150) * 13 * q - 27 * q, y - 12 - 62 * q]);
        }
        comA(g, a, () => {
          if (Q0.length > 2) {
            fio(g, Q0, [
              [17, ps[0], 0.5],
              [10, ps[1], 0.8],
              [4, ps[2]],
            ]);
            const p = Q0[Q0.length - 1];
            em(g, p[0], p[1], -0.3, 1, 1, () => alma(g, 11 + 5 * u, tm));
          }
          em(g, x, y - 4, Math.sin(tm / 60) * 0.05, 1, 1, () => {
            const f = (m, c1) => {
              g.fillStyle = c1;
              g.beginPath();
              g.ellipse(0, 0, 20 * m, 9.6 * m, 0, 0, TAU);
              g.fill();
              poly(
                g,
                [
                  [12, -6 * m],
                  [33 + m * 2, -11 * m],
                  [30 + m, -4],
                  [14, 5 * m],
                ],
                c1,
              );
              g.fillRect(-7 * m, 7, 14 * m, 5 * m);
              g.fillRect(-12 * m, 11, 24 * m, 4 * m);
            };
            f(1.18, '#241404');
            f(1, '#c98a2a');
            em(g, -3, -3, 0, 0.55, 0.4, () => f(1, '#ffe9a0'));
            g.strokeStyle = '#241404';
            g.lineWidth = 6;
            g.beginPath();
            g.arc(-24, 0, 8, 0.6, 5.6);
            g.stroke();
            g.strokeStyle = '#c98a2a';
            g.lineWidth = 3;
            g.stroke();
            disc(g, 0, -12, 4, '#241404');
            disc(g, 0, -12, 2.6, '#ffe9a0');
          });
        });
        glow3(x + 28, y - 14, 28, ps[2], 0.8 * a);
      });
      setTimeout(() => hit && hit(), 640);
    },
    /* 3 · barca dos mortos navega pela linha com almas ao lado */
    is3: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy),
        d = Math.cos(a) < 0 ? -1 : 1,
        V = 620;
      f3(V + 160, (g, k, tm) => {
        const u = eio(Math.min(1, tm / V)),
          f = tm > V ? 1 - (tm - V) / 160 : Math.min(1, tm / 100),
          x = sx + Math.cos(a) * D * u,
          y = sy + Math.sin(a) * D * u;
        comA(g, f, () => {
          for (let j = -1; j < 2; j++) {
            const Q0 = [];
            for (let i = 0; i <= 16; i++) {
              const q = (i / 16) * u;
              Q0.push([
                sx + Math.cos(a) * D * q - Math.sin(a) * j * 16,
                sy + 20 + Math.sin(a) * D * q + Math.cos(a) * j * 12 + Math.sin(i * 0.9 - tm / 90 + j) * 4,
              ]);
            }
            fio(g, Q0, [
              [9, ps[0], 0.6],
              [5, ps[1], 0.8],
              [1.8, ps[3]],
            ]);
          }
          bicho73(g, 'barca', S1, x, y - 22 + Math.sin(tm / 110) * 3, 132, {
            flip: d < 0,
            rot: Math.sin(tm / 130) * 0.06,
          });
          for (const q of [-1, 1])
            em(
              g,
              x - Math.cos(a) * 44 - Math.sin(a) * q * 32,
              y - Math.sin(a) * 44 + Math.cos(a) * q * 26,
              d < 0 ? a - Math.PI : a,
              d,
              1,
              () => alma(g, 9, tm + q * 90, undefined, 1),
            );
        });
        glow3(x, y - 10, 62, ps[1], 0.45 * f);
      });
      setTimeout(() => hit && hit(), 230);
    },
    /* 4 · boca fantasma beija e puxa um fio de alma */
    is4: (s, t, c, hit) => {
      f3(1050, (g, k, tm) => {
        const A1 = ecen(s),
          [X, Y] = ecen(t),
          a = env(k, 0.08, 0.25),
          u = clamp01((tm - 170) / 420),
          z0 = Math.atan2(A1[1] - Y, A1[0] - X),
          D = Math.hypot(A1[0] - X, A1[1] - Y);
        const ab = 5 + 5 * Math.abs(Math.sin(tm / 90));
        comA(g, a, () => {
          if (tm > 170) {
            for (const j of [0, 1]) {
              const Q0 = [];
              for (let i = 0; i <= 18 * u; i++) {
                const q = i / 18,
                  o = Math.sin(q * 11 - tm / 70 + j * Math.PI) * 9 * Math.sin(q * Math.PI);
                Q0.push([X + Math.cos(z0) * D * q - Math.sin(z0) * o, Y + Math.sin(z0) * D * q + Math.cos(z0) * o]);
              }
              fio(g, Q0, [
                [8, ps[0], 0.6],
                [4.6, ps[1]],
                [2, ps[3]],
              ]);
            }
            for (let i = 0; i < 3; i++) {
              const q = ((tm / 480 + i / 3) % 1) * u,
                x = X + Math.cos(z0) * D * q,
                y = Y + Math.sin(z0) * D * q;
              disc(g, x, y, 6.4, ne);
              disc(g, x, y, 5, ps[2]);
              disc(g, x - 1, y - 1, 2, '#fff');
            }
          }
          em(g, X, Y - 4, 0, 1, 1, () => {
            const l = (m, c1) => {
              g.fillStyle = c1;
              g.beginPath();
              g.moveTo(-19 * m, 0);
              g.quadraticCurveTo(-9, -15 * m, 0, -8 * m);
              g.quadraticCurveTo(9, -15 * m, 19 * m, 0);
              g.quadraticCurveTo(0, 21 * m, -19 * m, 0);
              g.fill();
            };
            l(1.18, ne);
            l(1, ps[1]);
            em(g, 0, -1, 0, 0.8, 0.8, () => l(1, ps[2]));
            g.fillStyle = ne;
            g.beginPath();
            g.ellipse(0, 0, 13, ab * 0.6, 0, 0, TAU);
            g.fill();
          });
        });
        glow3(X, Y, 34, ps[1], 0.5 * a);
      });
      setTimeout(() => hit && hit(), 170);
    },
    /* 5 · cortina de véus com rostos que gira em volta */
    is5: (s, t, c, hit) => {
      hit && hit();
      f3(4300, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.03, 0.1),
          u = eo(clamp01(tm / 420)),
          n = 7;
        for (const fr of [0, 1])
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + tm / 1100;
            if (Math.sin(z) > 0 != fr) continue;
            const X = x + Math.cos(z) * 37,
              Y = y - 34 + Math.sin(z) * 10,
              w = 13 * (0.35 + 0.65 * Math.abs(Math.sin(z))),
              h = 68 * u;
            comA(g, a * (fr ? 0.7 : 0.4), () => {
              const f = (m, c1) => {
                g.fillStyle = c1;
                g.beginPath();
                g.moveTo(X - w * 0.6 * m, Y);
                g.quadraticCurveTo(X, Y - 11 * m, X + w * 0.6 * m, Y);
                for (let j = 1; j <= 6; j++)
                  g.lineTo(X + w * m * (0.6 + (0.4 * j) / 6) + Math.sin(tm / 170 + j + i) * 2, Y + (h * j) / 6);
                for (let j = 0; j <= 4; j++) g.lineTo(X + w * m * (1 - j / 2), Y + h + (j % 2 ? 9 : -1));
                for (let j = 6; j > 0; j--)
                  g.lineTo(X - w * m * (0.6 + (0.4 * j) / 6) + Math.sin(tm / 170 + j + i) * 2, Y + (h * j) / 6);
                g.fill();
              };
              f(1.14, ne);
              f(1, ps[1]);
              f(0.66, ps[2]);
              if (fr && u > 0.8 && i % 2 === 0) {
                const e = w * 0.28;
                disc(g, X - e, Y + 13, 2.6, ne);
                disc(g, X + e, Y + 13, 2.6, ne);
                g.fillStyle = ne;
                g.beginPath();
                g.ellipse(X, Y + 21, 2.4, 4.4, 0, 0, TAU);
                g.fill();
              }
            });
          }
        glow3(x, y, 54, ps[1], 0.28 * a);
      });
    },
    /* 6 · corrente de elos fantasma com gancho-caveira */
    is6: (s, t, c, hit) => {
      const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s);
      f3(720, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = Math.min(1, tm / 120),
          a = Math.atan2(Y - de[1], X - de[0]),
          D = Math.hypot(X - de[0], Y - de[1]),
          n = Math.max(3, Math.round(D / 12)),
          f = k > 0.5 ? (1 - k) * 2 : 1;
        comA(g, f, () => {
          for (let i = 0; i < n * u; i++) {
            const q = i / n,
              o = Math.sin(q * Math.PI) * Math.sin(tm / 60) * 9 * (1 - k),
              x = de[0] + Math.cos(a) * D * q - Math.sin(a) * o,
              y = de[1] + Math.sin(a) * D * q + Math.cos(a) * o + (k > 0.5 ? (k - 0.5) * 60 * hsh(i) : 0);
            em(g, x, y, a, 1, i % 2 ? 0.4 : 1, () => {
              for (const [w, q1] of [
                [6.6, ne],
                [3.6, i % 2 ? ps[1] : ps[2]],
              ]) {
                g.strokeStyle = q1;
                g.lineWidth = w;
                g.beginPath();
                g.ellipse(0, 0, 8.4, 5.6, 0, 0, TAU);
                g.stroke();
              }
            });
          }
          em(g, de[0] + Math.cos(a) * D * u, de[1] + Math.sin(a) * D * u, 0, 1, 1, () =>
            cav73(g, 11, 0.6 * Math.abs(Math.sin(tm / 50)), '#ffffff', [ne, ps[1], ps[2], ps[3]]),
          );
        });
        glow3(X, Y, 30, ps[1], 0.5 * f);
      });
      setTimeout(() => hit && hit(), 90);
    },
    /* 7 · cemitério: lápides e cruzes brotam, almas sobem */
    is7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      if (!c.start) {
        for (let i = 0; i < 2; i++) {
          const z = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.8,
            X = x + Math.cos(z) * d,
            Y = y + Math.sin(z) * d * 0.5;
          f3(
            820,
            (g, k, tm) =>
              comA(g, env(k, 0.15, 0.4), () =>
                em(g, X + Math.sin(k * 7) * 8, Y - 78 * k, -1.57, 1, 1, () => alma(g, 10, tm + i * 60)),
              ),
            { delay: i * 120 },
          );
        }
        hit && setTimeout(hit, 60);
        return;
      }
      const L = Array.from({ length: 8 }, (_, i) => {
        const a = i * 2.4 + 0.4,
          d = R * (0.36 + 0.56 * ((i * 0.41) % 1));
        return [Math.cos(a) * d, Math.sin(a) * d * 0.5, i % 3, (hsh(i) - 0.5) * 0.3, i * 50];
      }).sort((a, b) => a[1] - b[1]);
      f3(
        sk.dur,
        (g, k, tm) => {
          const a = env(k, 0.03, 0.12);
          comA(g, a * 0.75, () => {
            for (let i = 0; i < 9; i++) {
              const z = i * 2.4 + tm / 2600,
                d = R * 0.8 * Math.sqrt((i + 0.5) / 9);
              oval(
                g,
                x + Math.cos(z) * d,
                y + Math.sin(z) * d * 0.5,
                R * 0.27,
                R * 0.11,
                i % 2 ? 'rgba(63,143,159,.45)' : 'rgba(6,40,42,.5)',
              );
            }
          });
        },
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.03, 0.12);
        for (const [dx, dy, tp, z, d] of L) {
          const u = mola3(clamp01((tm - d) / 300));
          if (u <= 0) continue;
          const X = x + dx,
            Y = y + dy;
          comA(g, a, () => {
            g.save();
            g.beginPath();
            g.rect(X - 34, Y - 70, 68, 73);
            g.clip();
            em(g, X, Y + 44 - 44 * u, z, 1, 1, () => {
              const pd1 = (m, q) => {
                g.fillStyle = q;
                if (tp === 0) {
                  g.beginPath();
                  g.moveTo(-12 - m, 5);
                  g.lineTo(-12 - m, -20);
                  g.arc(0, -20, 12 + m, Math.PI, 0);
                  g.lineTo(12 + m, 5);
                  g.fill();
                } else if (tp === 1) {
                  g.fillRect(-4 - m, -42 - m, 8 + m * 2, 48);
                  g.fillRect(-13 - m, -32 - m, 26 + m * 2, 8 + m * 2);
                } else
                  poly(
                    g,
                    [
                      [-10 - m, 5],
                      [-7 - m, -36],
                      [0, -46 - m * 1.6],
                      [7 + m, -36],
                      [10 + m, 5],
                    ],
                    q,
                  );
              };
              pd1(2.6, '#0c1a1c');
              pd1(0, '#5a7074');
              em(g, -1.6, -1, 0, 0.7, 0.92, () => pd1(0, '#9ab4b4'));
              if (tp !== 1)
                (fio(
                  g,
                  [
                    [-4, -20],
                    [4, -20],
                  ],
                  [[2.4, ps[2]]],
                ),
                  fio(
                    g,
                    [
                      [0, -25],
                      [0, -12],
                    ],
                    [[2.4, ps[2]]],
                  ));
            });
            g.restore();
            oval(g, X, Y + 2, 16, 5, '#1c2a24');
          });
        }
        glow3(x, y - 14, R, ps[1], 0.28 * a);
      });
    },
    /* 8 · bola de cristal com olho dentro e cartas girando */
    is8: (s, t, c, hit) => {
      hit && hit();
      f3(2200, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.05, 0.2),
          Y = y - 66,
          ab = eo(clamp01((tm - 260) / 260));
        const carta = i => {
          const z = (i / 5) * TAU + tm / 620,
            X = x + Math.cos(z) * 45,
            Y1 = y - 8 + Math.sin(z) * 14,
            w = 9 * Math.abs(Math.cos(z / 2 + i)) + 3;
          comA(g, a, () => {
            g.fillStyle = ne;
            g.fillRect(X - w - 2, Y1 - 15, w * 2 + 4, 30);
            g.fillStyle = '#f4f0dc';
            g.fillRect(X - w, Y1 - 13, w * 2, 26);
            em(g, X, Y1, 0, w / 11, 1, () => {
              if (i % 3 === 0) {
                disc(g, 0, 0, 6, ps[1]);
                disc(g, 2.4, -1, 5, '#f4f0dc');
              } else if (i % 3 === 1) poly(g, estrelaP(5, 7, 3), '#c98a2a');
              else cav73(g, 6, 0.1, ps[2]);
            });
          });
        };
        for (let i = 0; i < 5; i++) if (Math.sin((i / 5) * TAU + tm / 620) <= 0) carta(i);
        for (let i = 0; i < 5; i++) if (Math.sin((i / 5) * TAU + tm / 620) > 0) carta(i);
        comA(g, a, () => {
          poly(
            g,
            [
              [x - 15, Y + 29],
              [x - 10, Y + 18],
              [x + 10, Y + 18],
              [x + 15, Y + 29],
            ],
            '#241404',
          );
          poly(
            g,
            [
              [x - 12, Y + 27],
              [x - 8, Y + 19],
              [x + 8, Y + 19],
              [x + 12, Y + 27],
            ],
            '#c98a2a',
          );
          disc(g, x, Y, 24, ne);
          disc(g, x, Y, 21.6, ps[1]);
          for (let i = 0; i < 4; i++) {
            const z = tm / 500 + i * 1.57;
            comA(g, 0.5, () => disc(g, x + Math.cos(z) * 9, Y + Math.sin(z) * 9, 9, i % 2 ? '#8a7af0' : ps[2]));
          }
          g.fillStyle = '#fff';
          g.beginPath();
          g.ellipse(x, Y, 15, 9.6 * ab + 0.1, 0, 0, TAU);
          g.fill();
          disc(g, x + Math.sin(tm / 260) * 3, Y, 6.4 * ab, '#5a3ac0');
          disc(g, x + Math.sin(tm / 260) * 3, Y, 3 * ab, ne);
          g.fillStyle = 'rgba(255,255,255,.8)';
          g.beginPath();
          g.ellipse(x - 10, Y - 13, 5, 3, -0.7, 0, TAU);
          g.fill();
        });
        glow3(x, Y, 48, ps[2], 0.5 * a);
      });
    },
    /* 9 · harpa fantasma: cordas tocam e notas viram espíritos */
    is9: (s, t, c, hit) => {
      const { x, y } = c;
      f3(1150, (g, k, tm) => {
        const a = env(k, 0.08, 0.28),
          u = eo(clamp01(tm / 260));
        comA(g, a, () =>
          em(g, x, y - 6, 0, u, u, () => {
            fio(
              g,
              [
                [-16, 7],
                [-20, -44],
                [-6, -56],
                [8, -47],
                [22, -52],
              ],
              [
                [10, ne],
                [6, ps[1]],
                [2, ps[3]],
              ],
            );
            fio(
              g,
              [
                [-16, 7],
                [22, -52],
              ],
              [
                [10, ne],
                [6, ps[1]],
                [2, ps[3]],
              ],
            );
            for (let i = 1; i < 6; i++) {
              const q = i / 6,
                X = -18 + 38 * q,
                y1 = 7 - 59 * q,
                y0 = -48 - 3 * Math.sin(q * 6),
                w = Math.sin(tm / 14 + i * 2) * 3 * (1 - ((tm / 260 + i / 6) % 1));
              fio(
                g,
                [
                  [X, y0],
                  [X + w, (y0 + y1) / 2],
                  [X, y1],
                ],
                [[1.8, '#fff']],
              );
            }
          }),
        );
        for (let i = 0; i < 3; i++) {
          const w = clamp01((tm - 160 - i * 150) / 560);
          if (w > 0 && w < 1)
            comA(g, a * Math.sin(w * Math.PI), () => {
              const X = x + 14 + Math.sin(w * 6 + i) * 20,
                Y = y - 44 - 46 * w;
              if (w < 0.5) {
                em(g, X, Y, -0.35, 1, 1, () => {
                  g.fillStyle = ne;
                  g.beginPath();
                  g.ellipse(0, 0, 8, 6, 0, 0, TAU);
                  g.fill();
                  g.fillStyle = ps[2];
                  g.beginPath();
                  g.ellipse(0, 0, 6, 4.4, 0, 0, TAU);
                  g.fill();
                });
                fio(
                  g,
                  [
                    [X + 5, Y - 2],
                    [X + 5, Y - 23],
                    [X + 14, Y - 18],
                  ],
                  [
                    [4.6, ne],
                    [2.4, ps[2]],
                  ],
                );
              } else em(g, X, Y, -0.6, 1, 1, () => alma(g, 9, tm + i * 80, undefined, 1));
            });
        }
        glow3(x, y - 24, 44, ps[1], 0.45 * a);
      });
      setTimeout(() => hit && hit(), 420);
    },
    /* 10 · o chão vira espelho d'água, uma fenda abre de pé e engole tudo */
    is10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 640;
      f3(
        V + 420,
        (g, k, tm) => {
          const u = eo(clamp01(tm / 360)),
            a = tm > V ? 1 - (tm - V) / 420 : 1;
          comA(g, a, () => {
            oval(g, x, y, R * 1.05 * u, R * 0.52 * u, ne);
            oval(g, x, y, R * u, R * 0.49 * u, '#0c4448');
            for (let i = 0; i < 4; i++) {
              const w = (tm / 700 + i / 4) % 1;
              oval(g, x, y, R * w * u, R * 0.49 * w * u, ps[1], 3 * (1 - w));
            }
          });
        },
        { ground: 1 },
      );
      f3(V + 300, (g, k, tm) => {
        const u = mola3(clamp01((tm - 80) / 300)),
          fe = clamp01((tm - V + 80) / 160),
          w = R * 0.5 * u * (1 - fe),
          h = R * 1.05 * u,
          Y = y - h * 0.82;
        if (u > 0 && w > 0.5) {
          for (const [m, q] of [
            [1.22, ne],
            [1.1, ps[1]],
            [1.04, ps[3]],
            [0.96, '#010b10'],
          ]) {
            g.fillStyle = q;
            g.beginPath();
            g.moveTo(x, Y - h * m);
            for (let i = 1; i <= 8; i++) {
              const v = i / 8;
              g.lineTo(
                x + Math.sin(v * Math.PI) * w * m * (1 + (i % 2 ? 0.16 : -0.08)),
                Y - h * m + 2 * h * m * v * 0.96,
              );
            }
            for (let i = 7; i > 0; i--) {
              const v = i / 8;
              g.lineTo(
                x - Math.sin(v * Math.PI) * w * m * (1 + (i % 2 ? -0.08 : 0.16)),
                Y - h * m + 2 * h * m * v * 0.96,
              );
            }
            g.fill();
          }
          for (let i = 0; i < 9; i++) {
            const z = i * 2.4,
              v = (tm / 1500 + hsh(i)) % 1;
            disc(g, x + Math.cos(z) * w * 0.5 * v, Y + Math.sin(z) * h * 0.62 * v, 1.8, '#fff');
          }
          em(g, x, Y - 4, 0, Math.min(1, w / (R * 0.3)), 1, () => {
            for (const q of [-1, 1]) {
              g.fillStyle = ps[2];
              g.beginPath();
              g.ellipse(q * R * 0.16, 0, R * 0.09, R * 0.05 + 2 * Math.sin(tm / 90), q * 0.3, 0, TAU);
              g.fill();
              disc(g, q * R * 0.16, 0, R * 0.03, '#fff');
            }
          });
        }
        for (let i = 0; i < 12; i++) {
          const q = clamp01((tm - 170 - i * 22) / 330);
          if (q <= 0 || q >= 1) continue;
          const z = (i / 12) * TAU + q * 2.4,
            d = R * 1.35 * (1 - q * q),
            X = x + Math.cos(z) * d,
            Y1 = y - 20 + Math.sin(z) * d * 0.5 - h * 0.7 * q,
            an = Math.atan2(Y - Y1, x - X);
          comA(g, Math.min(1, q * 5), () =>
            em(g, X, Y1, an, 1, Math.abs(an) > 1.57 ? -1 : 1, () => alma(g, 13 * (1 - q * 0.5), tm + i * 40)),
          );
        }
        glow3(x, Y, R, ps[1], 0.5 * (1 - fe));
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(16);
        f3(420, (g, k) => clarao4(g, S1, x, y - R * 0.7, 60, k));
        for (let i = 0; i < 12; i++) {
          const z = (i / 12) * TAU,
            d0 = Math.cos(z) < 0 ? -1 : 1;
          f3(760, (g, k, tm) => {
            const d = R * 1.5 * eo(k);
            comA(g, 1 - k * k, () =>
              em(g, x + Math.cos(z) * d, y - R * 0.5 * (1 - k) + Math.sin(z) * d * 0.55, z, 1, d0, () =>
                alma(g, 19, tm + i * 30),
              ),
            );
          });
        }
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.24), S1, { delay: i * 90, w: 14, life: 640 });
      }, V);
    },
  });
}
