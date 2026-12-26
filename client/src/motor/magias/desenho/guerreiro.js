import './sacerdotisa.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { shake, efeet, ecen, rnd } from '../../efeitos/particulas.js';
import {
  eCrack,
  f3,
  clamp01,
  ei,
  TAU,
  glow3,
  bump,
  disc,
  poly,
  hsh,
  oval,
  eo,
  nq,
  ePuffs,
  PAL3,
} from '../../efeitos/pecas.js';
import { SKFX } from '../receitas.js';
import { clarao4, LUZ4, lum, bola4, chama4 } from '../acabamento.js';
import {
  onda,
  lascas,
  mola3,
  em,
  comA,
  fio,
  env,
  risco,
  soma,
  estrelaP,
  rumo,
  bicho73,
  brasaChao,
  nucleo,
  bz,
} from './base.js';
/* GUERREIRO v73 — Fúria, Mestre de Armas e Gladiador: 30 golpes, cada um com o seu desenho */
const ARMA73 = {
  // armas desenhadas ao longo do eixo x: cabo na esquerda, ponta na direita
  espada(g, L, c = ['#1a1e28', '#7f8ca0', '#dfe7f2', '#ffffff'], cabo = '#c98a2a') {
    const w = L * 0.085;
    poly(
      g,
      [
        [-L * 0.3, -w * 0.62],
        [L * 0.84, -w * 1.25],
        [L * 1.03, 0],
        [L * 0.84, w * 1.25],
        [-L * 0.3, w * 0.62],
      ],
      c[0],
    );
    poly(
      g,
      [
        [-L * 0.1, -w],
        [L * 0.82, -w],
        [L, 0],
        [-L * 0.1, 0],
      ],
      c[3],
    );
    poly(
      g,
      [
        [-L * 0.1, w],
        [L * 0.82, w],
        [L, 0],
        [-L * 0.1, 0],
      ],
      c[1],
    );
    fio(
      g,
      [
        [0, 0],
        [L * 0.8, 0],
      ],
      [[w * 0.4, c[2]]],
    );
    g.fillStyle = c[0];
    g.fillRect(-L * 0.15, -w * 3.1, w * 1.7, w * 6.2);
    g.fillStyle = cabo;
    g.fillRect(-L * 0.14, -w * 2.7, w * 1.1, w * 5.4);
    g.fillStyle = '#4a2c1a';
    g.fillRect(-L * 0.32, -w * 0.5, L * 0.18, w);
    disc(g, -L * 0.34, 0, w * 0.95, cabo);
  },
  punhal(g, L) {
    const w = L * 0.13;
    poly(
      g,
      [
        [L, 0],
        [L * 0.1, -w * 1.2],
        [0, 0],
        [L * 0.1, w * 1.2],
      ],
      '#1a1e28',
    );
    poly(
      g,
      [
        [L * 0.95, 0],
        [L * 0.1, -w * 0.85],
        [0, 0],
      ],
      '#ffffff',
    );
    poly(
      g,
      [
        [L * 0.95, 0],
        [L * 0.1, w * 0.85],
        [0, 0],
      ],
      '#8d99ad',
    );
    g.fillStyle = '#c0273e';
    g.fillRect(-L * 0.06, -w * 1.7, L * 0.09, w * 3.4);
    g.fillStyle = '#3a2018';
    g.fillRect(-L * 0.42, -w * 0.45, L * 0.37, w * 0.9);
    disc(g, -L * 0.45, 0, w * 0.7, '#dfe7f2');
  },
  machado(g, L, p) {
    fio(
      g,
      [
        [-L * 0.4, 0],
        [L * 0.95, 0],
      ],
      [
        [L * 0.1, '#1c0e08'],
        [L * 0.06, '#7a4a28'],
      ],
    );
    for (const [m, c] of [
      [1.12, '#1c0a06'],
      [1, p[1]],
      [0.8, p[2]],
      [0.55, p[3]],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(L * 0.56, -L * 0.05);
      g.quadraticCurveTo(L * 0.5, -L * 0.3 * m, L * (0.72 - 0.42 * m), -L * 0.52 * m);
      g.quadraticCurveTo(L * 0.8, -L * 0.78 * m, L * (0.86 + 0.28 * m), -L * 0.42 * m);
      g.quadraticCurveTo(L * 0.9, -L * 0.3 * m, L * 0.88, -L * 0.05);
      g.fill();
    }
    poly(
      g,
      [
        [L * 0.62, L * 0.04],
        [L * 0.72, L * 0.3],
        [L * 0.84, L * 0.04],
      ],
      p[1],
    );
  },
  lanca(g, L) {
    fio(
      g,
      [
        [-L * 0.75, 0],
        [L * 0.6, 0],
      ],
      [
        [L * 0.075, '#2a180a'],
        [L * 0.045, '#9a6a34'],
      ],
    );
    poly(
      g,
      [
        [L * 1.02, 0],
        [L * 0.6, -L * 0.14],
        [L * 0.5, 0],
        [L * 0.6, L * 0.14],
      ],
      '#3a240a',
    );
    poly(
      g,
      [
        [L * 0.98, 0],
        [L * 0.61, -L * 0.11],
        [L * 0.53, 0],
      ],
      '#fffbe0',
    );
    poly(
      g,
      [
        [L * 0.98, 0],
        [L * 0.61, L * 0.11],
        [L * 0.53, 0],
      ],
      '#c98a2a',
    );
    for (const q of [0.38, 0.44]) {
      g.fillStyle = '#ffd768';
      g.fillRect(L * q, -L * 0.05, L * 0.03, L * 0.1);
    }
    poly(
      g,
      [
        [L * 0.36, 0],
        [L * 0.1, L * 0.13],
        [L * 0.16, 0],
      ],
      '#c0273e',
    );
  },
  martelo(g, L) {
    fio(
      g,
      [
        [-L * 0.45, 0],
        [L * 0.7, 0],
      ],
      [
        [L * 0.12, '#2a180a'],
        [L * 0.075, '#8a5a30'],
        [L * 0.025, '#c89a5a'],
      ],
    );
    poly(
      g,
      [
        [L * 0.52, -L * 0.42],
        [L * 1.02, -L * 0.42],
        [L * 1.1, -L * 0.3],
        [L * 1.1, L * 0.3],
        [L * 1.02, L * 0.42],
        [L * 0.52, L * 0.42],
        [L * 0.46, L * 0.3],
        [L * 0.46, -L * 0.3],
      ],
      '#3a240a',
    );
    poly(
      g,
      [
        [L * 0.55, -L * 0.38],
        [L * 1, -L * 0.38],
        [L * 1.06, -L * 0.28],
        [L * 1.06, L * 0.28],
        [L * 1, L * 0.38],
        [L * 0.55, L * 0.38],
      ],
      '#c98a2a',
    );
    poly(
      g,
      [
        [L * 0.55, -L * 0.38],
        [L * 0.76, -L * 0.38],
        [L * 0.76, L * 0.38],
        [L * 0.55, L * 0.38],
      ],
      '#ffd768',
    );
    poly(
      g,
      [
        [L * 0.58, -L * 0.34],
        [L * 0.65, -L * 0.34],
        [L * 0.65, L * 0.34],
        [L * 0.58, L * 0.34],
      ],
      '#fffbe0',
    );
    g.fillStyle = '#7a4a12';
    g.fillRect(L * 0.5, -L * 0.07, L * 0.58, L * 0.14);
    disc(g, L * 0.8, 0, L * 0.1, '#ff5a4a');
    disc(g, L * 0.78, -L * 0.02, L * 0.04, '#fff');
  },
};
{
  const F = 'furia',
    M = 'armas',
    G = 'gladiador',
    pf = PAL3.furia,
    pm = PAL3.armas,
    pg = PAL3.gladiador,
    sang = ['#4a0612', '#c01030', '#ff4a60', '#ffd0d4'];
  /* lâmina de luz em arco: a0→a1 em ângulos, com espessura e cauda */
  const arco = (g, x, y, R, a0, a1, k, w, c, fl = 1) => {
    const h = eo(clamp01(k * 1.8)),
      q = ei(clamp01((k - 0.35) / 0.65)),
      s = a0 + (a1 - a0) * q,
      e = a0 + (a1 - a0) * h;
    if (Math.abs(e - s) < 0.04) return;
    const lay = (ww, cor, of) => {
      const A1 = [],
        B = [];
      for (let i = 0; i <= 18; i++) {
        const u = i / 18,
          z = s + (e - s) * u,
          m = ww * Math.pow(u, 0.7) * Math.sin(Math.min(1, u * 1.04) * Math.PI * 0.96 + 0.06);
        A1.push([x + Math.cos(z) * (R + of), y + Math.sin(z) * (R + of) * fl]);
        B.push([x + Math.cos(z) * (R + of - m), y + Math.sin(z) * (R + of - m) * fl]);
      }
      poly(g, [...A1, ...B.reverse()], cor);
    };
    soma(g, () => comA(g, 0.5, () => lay(w * 2, c[1], w * 0.45)));
    lay(w * 1.25, c[0], 2);
    lay(w, c[1], 0);
    lay(w * 0.62, c[2], -1);
    lay(w * 0.28, c[3], -1.5);
  };
  const gotas = (x, y, n, a, v = 170) =>
    lascas(
      x,
      y,
      n,
      (g, z) => {
        disc(g, 0, 0, z * 0.62, sang[0]);
        disc(g, 0, 0, z * 0.46, sang[1]);
        disc(g, -z * 0.12, -z * 0.12, z * 0.16, sang[3]);
      },
      { ang: a, ab: 0.8, v, s: 7, g: 420, life: 560 },
    );
  const pedraB = (g, z) => {
    poly(
      g,
      [
        [-z, -z * 0.4],
        [-z * 0.2, -z],
        [z, -z * 0.3],
        [z * 0.7, z * 0.7],
        [-z * 0.7, z * 0.8],
      ],
      '#2a1e14',
    );
    poly(
      g,
      [
        [-z * 0.8, -z * 0.3],
        [-z * 0.2, -z * 0.8],
        [z * 0.7, -z * 0.3],
        [0, z * 0.1],
      ],
      '#a8885a',
    );
    poly(
      g,
      [
        [-z * 0.8, -z * 0.3],
        [0, z * 0.1],
        [-z * 0.5, z * 0.6],
      ],
      '#6a5030',
    );
  };
  const poeira = (x, y, n, r, o = {}) => ePuffs(x, y, n, r, '#6a5232', '#c8a870', { up: 18, life: 760, ...o });
  Object.assign(SKFX, {
    /* ======================== FÚRIA ======================== */
    /* 1 · machado em brasa desce de cima e racha o chão */
    gf1: (s, t, c, hit) => {
      const r = rumo(s, t),
        d = Math.cos(r.a) < -0.05 ? -1 : 1,
        V = 150;
      f3(V + 230, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = Math.min(1, tm / V),
          z = -2.5 + 2.75 * ei(u),
          hx = X - d * 34,
          hy = Y + 2;
        comA(g, tm > V ? 1 - (tm - V) / 230 : 1, () => {
          em(g, hx, hy, 0, d, 1, () => {
            arco(g, 0, 0, 62, -2.6, 0.25, Math.min(1, tm / (V + 190)), 25, pf);
            em(g, 0, 0, z, 1, 1, () => ARMA73.machado(g, 58, pf));
          });
        });
        glow3(X, Y, 50, pf[1], 0.5 * u);
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        risco(X, Y + 10, 9, F, { ang: -1.57, ab: 1.2, v: 210, g: 420 });
        f3(420, (g, k) => {
          comA(g, 1 - k, () => {
            for (let i = 0; i < 3; i++) chama4(g, F, X + (i - 1) * 15, Y + 18, 34 * (1 - k * 0.5), 11, k * 300, i / 3);
          });
        });
        hit && hit();
      }, V);
    },
    /* 2 · salto: rastro em parábola e queda com cratera */
    gf2: (s, t, c, hit) => {
      const [x0, y0] = (c && c.de) || ecen(s),
        [X, Y] = ecen(s),
        V = 260,
        top = Math.min(y0, Y) - 96,
        tr = [];
      f3(V + 160, (g, k, tm) => {
        const u = Math.min(1, tm / V),
          q = bz([x0, y0], [(x0 + X) / 2, top], [X, Y], u);
        if (tm <= V) {
          tr.push(q);
          if (tr.length > 20) tr.shift();
        } else tr.shift();
        fio(g, tr, [
          [34, pf[1], 0.28],
          [20, pf[1], 0.7],
          [11, pf[2]],
          [4, pf[3]],
        ]);
        if (tm <= V) {
          nucleo(g, F, ...q, 30, 0.9);
          for (let i = 0; i < 3; i++) chama4(g, F, q[0] - i * 7, q[1] + 12, 36, 12, tm, i / 3);
        }
      });
      setTimeout(() => {
        const [x, y] = efeet(t);
        hit && hit();
        brasaChao(x, y, 46, F, 1500);
        onda(x, y, 66, F, { w: 11 });
        lascas(x, y - 4, 10, pedraB, { v: 170, up: 170, s: 7 });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          f3(460, (g, k, tm) =>
            chama4(
              g,
              F,
              x + Math.cos(a) * 48 * eo(k),
              y + 4 + Math.sin(a) * 24 * eo(k),
              52 * (1 - k * 0.6),
              15,
              tm,
              i / 8,
              1 - k * k,
            ),
          );
        }
        if (s === P) shake(7);
      }, V);
    },
    /* 3 · berrante de guerra solta ondas de som serrilhadas */
    gf3: (s, t, c, hit) => {
      hit && hit();
      f3(1250, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.1, 0.2),
          j = tm > 260 && tm < 1000 ? Math.sin(tm / 16) * 1.6 : 0;
        comA(g, a, () =>
          em(g, x + 4 + j, y - 58, -0.34, 1.15, 1.15, () => {
            for (const [m, q] of [
              [1.12, '#1c0e08'],
              [1, '#d8b888'],
              [0.62, '#fff0d0'],
            ]) {
              g.fillStyle = q;
              g.beginPath();
              g.moveTo(-30, 14 - 3 * m);
              g.quadraticCurveTo(4, 14 - 9 * m, 25, -10 - 15 * m);
              g.quadraticCurveTo(36, -10, 34 + 2 * m, -6 + 12 * m);
              g.quadraticCurveTo(10, 14 + 11 * m, -30, 14 + 3 * m);
              g.fill();
            }
            for (const [u, w] of [
              [-8, 9],
              [9, 14],
              [22, 20],
            ])
              em(g, u, 11 - (u + 8) * 0.42, -0.4, 1, 1, () => {
                g.fillStyle = pf[1];
                g.fillRect(-2.4, -w * 0.62, 5, w * 1.24);
                g.fillStyle = '#ffd768';
                g.fillRect(-1, -w * 0.62, 1.8, w * 1.24);
              });
            oval(g, 32, -13, 5, 14, '#1c0e08');
          }),
        );
        if (tm > 240)
          for (let i = 0; i < 5; i++) {
            const u = ((tm - 240) / 420 + i / 5) % 1,
              R = 22 + 78 * u;
            if (tm > 240 + i * 84 && k < 0.85)
              comA(g, (1 - u) * a, () => {
                for (const [w, q] of [
                  [9, pf[0]],
                  [6, pf[1]],
                  [2.4, pf[3]],
                ]) {
                  g.strokeStyle = q;
                  g.lineWidth = w * (1 - u * 0.5);
                  g.beginPath();
                  for (let j = 0; j <= 14; j++) {
                    const z = -1.35 + (j / 14) * 1.5,
                      m = R + (j % 2 ? 6 : -4);
                    g[j ? 'lineTo' : 'moveTo'](x + 36 + Math.cos(z) * m, y - 74 + Math.sin(z) * m);
                  }
                  g.stroke();
                }
              });
          }
        glow3(x, y, 66, pf[1], 0.35 * a);
      });
      for (let i = 0; i < 3; i++) {
        const [x, y] = efeet(s);
        onda(x, y, 74, F, { delay: 280 + i * 180, w: 8 });
      }
    },
    /* 4 · três cortes em ângulos diferentes, cada um mais largo */
    gf4: (s, t, c, hit) => {
      const r = rumo(s, t);
      [
        [-0.9, 60],
        [0.95, 66],
        [0, 86],
      ].forEach(([o, L], i) => {
        f3(
          330,
          (g, k) => {
            const [X, Y] = ecen(t),
              e = eo(Math.min(1, k * 3)),
              f = 1 - ei(clamp01((k - 0.35) / 0.65)),
              z = r.a + o;
            em(g, X, Y, z, 1, 1, () => {
              for (const [m, q] of [
                [1.3, pf[0]],
                [1, pf[1]],
                [0.62, pf[2]],
                [0.28, pf[3]],
              ]) {
                g.fillStyle = q;
                g.beginPath();
                g.moveTo(-L * e, 0);
                g.quadraticCurveTo(0, -17 * m * f, L * e, 0);
                g.quadraticCurveTo(0, 9 * m * f, -L * e, 0);
                g.fill();
              }
            });
            glow3(X, Y, 54, pf[1], 0.5 * f);
          },
          { delay: 70 + i * 75 },
        );
        setTimeout(
          () => {
            const [X, Y] = ecen(t);
            risco(X, Y, 7, F, { ang: r.a + o, ab: 0.4, v: 260 });
            gotas(X, Y, 3, r.a + o);
          },
          90 + i * 75,
        );
      });
      setTimeout(() => hit && hit(), 100);
    },
    /* 5 · veias de magma saem do corpo e estouram */
    gf5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        n = 9,
        S = Array.from({ length: n }, (_, i) => {
          let a = (i / n) * TAU + rnd(-0.1, 0.1),
            X = 0,
            Y = 0;
          const P0 = [[0, 0]];
          for (let j = 0; j < 6; j++) {
            a += rnd(-0.35, 0.35);
            X += (Math.cos(a) * R) / 5.6;
            Y += (Math.sin(a) * R) / 5.6;
            P0.push([X, Y]);
          }
          return P0;
        });
      f3(260, (g, k, tm) => {
        const [X, Y] = ecen(s);
        nucleo(g, F, X, Y, 26 + 30 * k + Math.sin(tm / 14) * 4, 0.9 * k);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU,
            d = 62 * (1 - k);
          fio(
            g,
            [
              [X + Math.cos(a) * d, Y + Math.sin(a) * d],
              [X + Math.cos(a) * (d + 17), Y + Math.sin(a) * (d + 17)],
            ],
            [
              [5, pf[1]],
              [2, pf[3]],
            ],
          );
        }
      });
      f3(
        1150,
        (g, k, tm) => {
          const u = Math.min(1, tm / 260),
            f = k > 0.5 ? (1 - k) * 2 : 1;
          for (const P0 of S) {
            const L = P0.slice(0, Math.max(2, Math.ceil(7 * u))).map(([X, Y]) => [x + X, y + Y * 0.5]);
            comA(g, f, () =>
              fio(g, L, [
                [13, '#1c0806'],
                [8, pf[0]],
                [5.4, pf[1]],
                [2.4, pf[3]],
              ]),
            );
          }
        },
        { ground: 1 },
      );
      setTimeout(() => {
        S.forEach((P0, i) => {
          const [X, Y] = P0[6],
            [a, b] = P0[3];
          f3(430, (g, k) => bola4(g, F, x + X, y + Y * 0.5 - 10, 24, k, i / n), { delay: (i % 3) * 30 });
          f3(480, (g, k, tm) =>
            chama4(g, F, x + a, y + b * 0.5 + 4, 62 * bump(Math.min(1, k * 1.2)), 16, tm, i / n, 1 - k * k),
          );
        });
        if (s === P) shake(6);
        hit && hit();
      }, 250);
    },
    /* 6 · meia-lua de fogo voa girando deitada */
    gf6: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(170, r.D / 0.6),
        tr = [];
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          x = r.x + (X - r.x) * k,
          y = r.y + (Y - r.y) * k;
        tr.push([x, y]);
        if (tr.length > 9) tr.shift();
        tr.forEach((q, i) =>
          comA(g, (i / tr.length) * 0.45, () =>
            em(g, ...q, r.a, 0.55, 1, () => arco(g, -24, 0, 46, -1.25, 1.25, 0.5, 16, pf)),
          ),
        );
        em(g, x, y, r.a, 0.6, 1, () => arco(g, -24, 0, 50, -1.4, 1.4, 0.54, 26, pf));
        for (let i = -2; i < 3; i++)
          chama4(
            g,
            F,
            x - Math.cos(r.a) * 13 * Math.abs(i) - Math.sin(r.a) * i * 17,
            y + Math.cos(r.a) * i * 17 + 9,
            26,
            9,
            tm,
            (i + 2) / 5,
            0.9,
          );
        glow3(x, y, 60, pf[1], 0.6);
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(460, (g, k) => bola4(g, F, X, Y - 4, 34, k, 0.7));
        risco(X, Y, 11, F, { ang: r.a, ab: 0.9, v: 260 });
        if (s === P) shake(3);
        hit && hit();
      }, V);
    },
    /* 7 · olhos e presas da fera se fecham em volta */
    gf7: (s, t, c, hit) => {
      hit && hit();
      f3(1500, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.1, 0.25),
          fe = tm < 420 ? 0 : tm < 520 ? ei((tm - 420) / 100) : 1 - 0.25 * bump(clamp01((tm - 520) / 500)),
          Y = y - 10;
        comA(g, a, () => {
          for (const q of [-1, 1]) {
            const ab = 30 * (1 - fe) + 5,
              by = Y + q * (ab + 26);
            for (let i = -3; i <= 3; i++) {
              const X = x + i * 13,
                h = (Math.abs(i) === 2 ? 34 : 20) - Math.abs(i) * 1.5,
                b = by + q * Math.abs(i) * -3.4;
              poly(
                g,
                [
                  [X - 8, b + q * 3],
                  [X + 8, b + q * 3],
                  [X, b - q * (h + 4)],
                ],
                '#2a0806',
              );
              poly(
                g,
                [
                  [X - 6.4, b + q * 2],
                  [X + 6.4, b + q * 2],
                  [X, b - q * h],
                ],
                '#fff4dc',
              );
              poly(
                g,
                [
                  [X, b + q * 2],
                  [X + 6.4, b + q * 2],
                  [X, b - q * h],
                ],
                '#e0b890',
              );
            }
            fio(
              g,
              Array.from({ length: 9 }, (_, i) => [x + (i - 4) * 12, by + q * (4 - Math.abs(i - 4) * 3.4)]),
              [
                [13, '#2a0806'],
                [8, pf[1]],
                [3, pf[2]],
              ],
            );
          }
          for (const q of [-1, 1])
            em(g, x + q * 25, Y - 66, 0, q, 1, () => {
              poly(
                g,
                [
                  [-17, 5],
                  [-5, -5],
                  [17, -14],
                  [13, 4],
                  [-1, 9],
                ],
                '#2a0806',
              );
              poly(
                g,
                [
                  [-13, 4],
                  [-4, -2],
                  [14, -10],
                  [10, 3],
                  [-1, 6],
                ],
                pf[2],
              );
              poly(
                g,
                [
                  [-3, -1],
                  [3, -4],
                  [4, 4],
                  [-1, 5],
                ],
                '#fff',
              );
            });
        });
        glow3(x, Y - 66, 46, pf[1], 0.7 * a);
      });
      setTimeout(() => {
        const [x, y] = ecen(s);
        gotas(x, y - 8, 8, -1.57, 150);
      }, 510);
    },
    /* 8 · touro de fogo atropela a área */
    gf8: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        [sx] = efeet(s),
        d = x < sx ? -1 : 1,
        V = 420;
      f3(V, (g, k, tm) => {
        const X = x + d * (-150 + 262 * k),
          a = env(k, 0.16, 0.26);
        comA(g, a, () => {
          for (let i = 1; i < 6; i++)
            chama4(g, F, X - d * (24 + i * 17), y + 8 - (i % 2) * 11, 46 - i * 4, 14, tm, i / 6, 1 - i * 0.14);
          for (let i = 2; i > 0; i--)
            bicho73(g, 'touro', F, X - d * i * 15, y - 34, 128, { flip: d < 0, a: 0.22, luz: 0 });
          bicho73(g, 'touro', F, X, y - 34 + Math.sin(tm / 34) * 3, 128, {
            flip: d < 0,
            rot: d * Math.sin(tm / 40) * 0.05,
          });
        });
        glow3(X, y - 26, 80, pf[1], 0.6 * a);
      });
      for (let i = 0; i < 4; i++) setTimeout(() => poeira(x + d * (-110 + i * 60), y, 3, 14), i * 75);
      setTimeout(() => {
        hit && hit();
        lascas(x, y - 10, 9, pedraB, { ang: d > 0 ? -0.5 : -2.64, ab: 0.7, v: 260, s: 7 });
        f3(460, (g, k) => bola4(g, F, x, y - 16, 36, k, 0.4));
        brasaChao(x, y, R * 0.9, F, 1200);
        if (s === P) shake(6);
      }, V * 0.52);
    },
    /* 9 · machados em brasa fincados em roda, com fogo entre eles */
    gf9: (s, t, c, hit, sk) => {
      const R = sk.rad * T,
        n = 5;
      if (!c.start) {
        const a = Math.random() * TAU,
          b = a + 2 + Math.random() * 2,
          p1 = [c.x + Math.cos(a) * R * 0.9, c.y + Math.sin(a) * R * 0.45 - 8],
          p2 = [c.x + Math.cos(b) * R * 0.9, c.y + Math.sin(b) * R * 0.45 - 8];
        f3(260, (g, k) => {
          const u = eo(Math.min(1, k * 2.4));
          comA(g, 1 - k, () =>
            fio(
              g,
              [p1, [p1[0] + (p2[0] - p1[0]) * u, p1[1] + (p2[1] - p1[1]) * u]],
              [
                [17, pf[1], 0.4],
                [9, pf[1]],
                [5, pf[2]],
                [2, pf[3]],
              ],
            ),
          );
        });
        hit && setTimeout(hit, 60);
        return;
      }
      brasaChao(c.x, c.y, R, F, sk.dur);
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.02, 0.1);
        for (let i = 0; i < n; i++) {
          const z = (i / n) * TAU - 0.6,
            X = c.x + Math.cos(z) * R * 0.92,
            Y = c.y + Math.sin(z) * R * 0.46,
            u = clamp01((tm - i * 60) / 190),
            h = 150 * (1 - u * u);
          if (u > 0)
            comA(g, a * Math.min(1, u * 3), () => {
              em(g, X, Y - h - 2, 1.57 + (i % 2 ? 0.24 : -0.24), 1, 1, () => {
                g.translate(-34, 0);
                ARMA73.machado(g, 42, pf);
              });
              if (u >= 1)
                for (const q of [-9, 10])
                  chama4(g, F, X + q, Y + 5, 34 + 5 * Math.sin(tm / 90 + i), 10, tm, (i + q / 20 + 1) % 1, 0.95);
            });
          if (u >= 1) glow3(X, Y - 18, 34, pf[1], 0.45 * a);
        }
      });
    },
    /* 10 · as mãos do titã batem no chão, uma e outra, e tudo explode */
    gf10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      const mao = (g, X, Y, q, z, a) => {
        bicho73(g, 'punho', F, X, Y - 78 * z, 178 * z, { flip: q > 0, a });
      };
      [
        [-1, 0],
        [1, 150],
      ].forEach(([q, dl]) => {
        f3(
          520,
          (g, k, tm) => {
            const u = clamp01(tm / 190),
              Y = y - 300 * (1 - u * u * u);
            mao(g, x + q * R * 0.5, Y + 6, q, 1.05, k > 0.7 ? (1 - k) / 0.3 : Math.min(1, u * 3));
            glow3(x + q * R * 0.5, Y - 40, 90, pf[1], 0.5 * (1 - k));
          },
          { delay: dl },
        );
        setTimeout(() => {
          const X = x + q * R * 0.5;
          onda(X, y, R * 0.8, F, { w: 11 });
          eCrack(X, y, R * 0.7, F, { life: 1800 });
          lascas(X, y - 6, 10, pedraB, { v: 220, up: 210, s: 9 });
          if (s === P || t === P) shake(9);
        }, dl + 190);
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(16);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          f3(780, (g, k, tm) => {
            const d = R * (0.3 + 0.75 * eo(k));
            chama4(
              g,
              F,
              x + Math.cos(a) * d,
              y + 6 + Math.sin(a) * d * 0.5,
              92 * (1 - k * 0.6),
              23,
              tm,
              i / 12,
              1 - k * k,
            );
          });
        }
        f3(520, (g, k) => bola4(g, F, x, y - 24, 66, k, 0.2));
        brasaChao(x, y, R, F, 2200);
        onda(x, y, R * 1.35, F, { w: 15, life: 640 });
      }, 380);
    },

    /* ======================== MESTRE DE ARMAS ======================== */
    /* 1 · um risco fino, uma pausa, e a ferida se abre */
    gm1: (s, t, c, hit, sk) => {
      const r = rumo(s, t),
        z = r.a + (Math.random() < 0.5 ? 0.7 : -0.7);
      f3(420, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = eo(Math.min(1, tm / 80)),
          w = tm < 130 ? 1.4 : 9 * (1 - (tm - 130) / 290),
          L = 48;
        em(g, X, Y, z, 1, 1, () => {
          const lay = (m, q) => {
            g.fillStyle = q;
            g.beginPath();
            g.moveTo(-L * u, 0);
            g.quadraticCurveTo(0, -w * m, L * u, 0);
            g.quadraticCurveTo(0, w * m, -L * u, 0);
            g.fill();
          };
          if (tm >= 130) {
            lay(1.5, sang[0]);
            lay(1.1, sang[1]);
          }
          lay(tm < 130 ? 1.6 : 0.5, '#fff');
          if (tm < 90) em(g, -L + 2 * L * u, 0, tm / 60, 1, 1, () => poly(g, estrelaP(4, 13, 2.6), '#fff'));
        });
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        gotas(X, Y, 6, z);
        hit && hit();
      }, 130);
    },
    /* 2 · espada gira no ar, corta e volta */
    gm2: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(180, r.D / 0.52),
        L = [];
      f3(V * 1.9, (g, k, tm) => {
        const A1 = ecen(s),
          B = ecen(t),
          ida = tm < V,
          u = ida ? tm / V : 1 - (tm - V) / (V * 0.9),
          h = ida ? -24 : 24,
          x = A1[0] + (B[0] - A1[0]) * u,
          y = A1[1] + (B[1] - A1[1]) * u + Math.sin(u * Math.PI) * h,
          z = tm / 32;
        L.push([x, y]);
        if (L.length > 7) L.shift();
        L.forEach((q, i) =>
          comA(g, (i / L.length) * 0.4, () =>
            em(g, ...q, z - (L.length - i) * 0.5, 1, 1, () => {
              for (const o of [0, Math.PI])
                arco(g, 0, 0, 31, o - 1.3, o, 0.56, 9, ['#3a4252', '#8d99ad', '#dfe7f2', '#fff']);
            }),
          ),
        );
        em(g, x, y, z, 1, 1, () => {
          g.translate(-14, 0);
          ARMA73.espada(g, 42);
        });
        glow3(x, y, 40, pm[1], 0.4);
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        risco(X, Y, 10, M, { ang: r.a, ab: 1, v: 240 });
        gotas(X, Y, 5, r.a);
        hit && hit();
      }, V);
    },
    /* 3 · tesoura: dois arcos se fecham um contra o outro */
    gm3: (s, t, c, hit) => {
      const r = rumo(s, t);
      f3(380, (g, k) => {
        const [X, Y] = ecen(t),
          z = 1.05 * (1 - eo(clamp01((k - 0.1) * 3.6))),
          f = k > 0.5 ? (1 - k) * 2 : 1;
        comA(g, f, () => {
          for (const q of [-1, 1])
            em(g, X - Math.cos(r.a) * 46, Y - Math.sin(r.a) * 46, r.a + q * z, 1, q, () => {
              soma(g, () => comA(g, 0.5, () => arco(g, 0, 0, 86, -0.9 * q * (q > 0 ? 1 : -1), 0.1, 0.55, 20, pm)));
              ARMA73.espada(g, 88);
            });
        });
        glow3(X, Y, 44, pm[2], 0.5 * f);
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(300, (g, k) =>
          comA(g, 1 - k, () => {
            for (const q of [0.5, -0.5])
              em(g, X, Y, r.a + 1.57 + q, 1, 1, () => {
                const L = 64 * eo(Math.min(1, k * 4));
                poly(
                  g,
                  [
                    [-L, 0],
                    [0, -6 * (1 - k)],
                    [L, 0],
                    [0, 6 * (1 - k)],
                  ],
                  '#fff',
                );
              });
          }),
        );
        gotas(X, Y, 8, r.a);
        if (s === P) shake(3);
        hit && hit();
      }, 130);
    },
    /* 4 · oito espadas de pé, ponta para baixo, girando como carrossel */
    gm4: (s, t, c, hit) => {
      hit && hit();
      f3(4600, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.02, 0.1),
          n = 6;
        for (const fr of [0, 1])
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + tm / 620,
              u = mola3(clamp01((tm - i * 55) / 300)),
              R = 39;
            if (Math.sin(z) > 0 != fr || u <= 0) continue;
            comA(g, a * (fr ? 1 : 0.6), () =>
              em(
                g,
                x + Math.cos(z) * R,
                y - 40 - 90 * (1 - u) + Math.sin(z) * 14,
                1.57,
                1,
                0.45 + 0.55 * Math.abs(Math.sin(z)),
                () => ARMA73.espada(g, 46),
              ),
            );
          }
        glow3(x, y, 54, pm[1], 0.2 * a);
      });
    },
    /* 5 · florete: agulha de luz que fura anéis de ar */
    gm5: (s, t, c, hit) => {
      const { sx, sy, ex, ey, a } = c,
        D = Math.hypot(ex - sx, ey - sy) + 12;
      f3(150, (g, k) =>
        em(g, sx, sy, a, 1, 1, () => {
          g.translate(-26 * eo(k), 0);
          ARMA73.espada(g, 46);
        }),
      );
      setTimeout(() => {
        f3(380, (g, k, tm) => {
          const u = eo(Math.min(1, tm / 70)),
            f = 1 - ei(clamp01((k - 0.2) / 0.8));
          em(g, sx, sy, a, 1, 1, () => {
            for (const [w, q, al] of [
              [25, pm[1], 0.35],
              [13, pm[1], 1],
              [8, pm[2], 1],
              [3.6, '#ffffff', 1],
            ])
              comA(g, al, () =>
                poly(
                  g,
                  [
                    [0, -w * 0.16 * f],
                    [D * u * 0.82, -w * 0.5 * f],
                    [D * u + 26, 0],
                    [D * u * 0.82, w * 0.5 * f],
                    [0, w * 0.16 * f],
                  ],
                  q,
                ),
              );
            for (let i = 0; i < 4; i++) {
              const X = (D * (i + 1)) / 4.6,
                m = clamp01((tm - i * 24) / 200);
              if (m > 0 && X < D * u + 20)
                comA(g, 1 - m, () => {
                  for (const [w, q] of [
                    [6, pm[1]],
                    [2.4, '#fff'],
                  ]) {
                    g.strokeStyle = q;
                    g.lineWidth = w;
                    g.beginPath();
                    g.ellipse(X, 0, 9 + 6 * m, 16 + 24 * m, 0, 0, TAU);
                    g.stroke();
                  }
                });
            }
          });
        });
        risco(ex, ey, 9, M, { ang: a, ab: 0.25, v: 330, L: 0.08 });
        if (s === P) shake(3);
        hit && hit();
      }, 130);
    },
    /* 6 · guilhotina */
    gm6: (s, t, c, hit) => {
      const V = 300;
      f3(V + 420, (g, k, tm) => {
        const [x, y] = efeet(t),
          a = tm > V + 170 ? 1 - (tm - V - 170) / 250 : Math.min(1, tm / 110),
          u = clamp01((tm - 130) / (V - 130)),
          h = 128,
          by = y - h + 12 + (h - 34) * u * u * u;
        comA(g, a, () => {
          for (const q of [-1, 1]) {
            g.fillStyle = '#1c100a';
            g.fillRect(x + q * 36 - 7, y - h - 12, 14, h + 18);
            g.fillStyle = '#7a4e2c';
            g.fillRect(x + q * 36 - 5, y - h - 10, 10, h + 15);
            g.fillStyle = '#a87a48';
            g.fillRect(x + q * 36 - 4, y - h - 9, 3, h + 13);
          }
          g.fillStyle = '#1c100a';
          g.fillRect(x - 46, y - h - 17, 92, 15);
          g.fillStyle = '#7a4e2c';
          g.fillRect(x - 44, y - h - 15, 88, 11);
          if (u > 0 && u < 1)
            comA(g, 0.5, () => {
              g.fillStyle = '#fff';
              g.fillRect(x - 28, y - h, 56, by - y + h);
            });
          poly(
            g,
            [
              [x - 31, by - 22],
              [x + 31, by - 22],
              [x + 31, by + 27],
              [x - 31, by + 7],
            ],
            '#1a1e28',
          );
          poly(
            g,
            [
              [x - 29, by - 20],
              [x + 29, by - 20],
              [x + 29, by + 23],
              [x - 29, by + 4],
            ],
            '#9aa6ba',
          );
          poly(
            g,
            [
              [x - 29, by - 6],
              [x + 29, by + 10],
              [x + 29, by + 23],
              [x - 29, by + 4],
            ],
            '#fff',
          );
          g.fillStyle = '#5a6478';
          g.fillRect(x - 29, by - 20, 58, 6);
        });
        glow3(x, by, 44, pm[2], 0.4 * a);
      });
      setTimeout(() => {
        const [x, y] = ecen(t);
        f3(260, (g, k) =>
          comA(g, 1 - k, () =>
            poly(
              g,
              [
                [x - 92 * eo(k), y],
                [x, y - 7 * (1 - k)],
                [x + 92 * eo(k), y],
                [x, y + 7 * (1 - k)],
              ],
              sang[2],
            ),
          ),
        );
        gotas(x, y, 14, -1.57, 230);
        if (s === P) shake(6);
        hit && hit();
      }, V);
    },
    /* 7 · leque de armas abre nas costas dentro de um círculo a pincel */
    gm7: (s, t, c, hit) => {
      hit && hit();
      f3(1700, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.08, 0.25),
          e = eo(clamp01(tm / 480));
        comA(g, a, () => {
          const P0 = Array.from({ length: Math.ceil(40 * e) + 1 }, (_, i) => {
            const z = -1.9 + (i / 40) * 5.7;
            return [x + Math.cos(z) * 56, y - 14 + Math.sin(z) * 56, i / 40];
          });
          for (let i = 1; i < P0.length; i++)
            fio(g, [P0[i - 1], P0[i]], [[2 + 11 * Math.sin(P0[i][2] * 2.7), '#7a1020', 0.85]]);
          const A1 = ['machado', 'espada', 'lanca', 'espada', 'lanca', 'espada', 'machado'];
          for (let i = 0; i < 7; i++) {
            const z = -1.57 + (i - 3) * 0.42 * eo(clamp01((tm - 160) / 380));
            em(g, x, y - 6, z, 1, 1, () => {
              g.translate(16, 0);
              A1[i] === 'machado' ? ARMA73.machado(g, 38, pm) : ARMA73[A1[i]](g, A1[i] === 'lanca' ? 46 : 44);
            });
          }
        });
        glow3(x, y - 20, 60, pm[1], 0.3 * a);
      });
    },
    /* 8 · cinco vultos riscam uma estrela em volta do alvo */
    gm8: (s, t, c, hit) => {
      const Q = Array.from({ length: 6 }, (_, i) => -1.57 + (i * 2 * TAU) / 5);
      for (let i = 0; i < 5; i++) {
        f3(
          520 - i * 40,
          (g, k, tm) => {
            const [X, Y] = ecen(t),
              R = 72,
              a = [X + Math.cos(Q[i]) * R, Y + Math.sin(Q[i]) * R * 0.8],
              b = [X + Math.cos(Q[i + 1]) * R, Y + Math.sin(Q[i + 1]) * R * 0.8],
              u = eo(Math.min(1, tm / 75)),
              f = k > 0.45 ? 1 - (k - 0.45) / 0.55 : 1,
              p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
            comA(g, f, () => {
              fio(
                g,
                [a, p],
                [
                  [13, pm[1], 0.35],
                  [6, pm[2]],
                  [2.6, '#fff'],
                ],
              );
              if (u < 1) {
                const im = s.img || null;
                em(g, ...p, Math.atan2(b[1] - a[1], b[0] - a[0]), 1, 1, () => {
                  poly(
                    g,
                    [
                      [14, 0],
                      [-10, -11],
                      [-36, 0],
                      [-10, 11],
                    ],
                    'rgba(20,24,40,.75)',
                  );
                  ARMA73.espada(g, 38);
                });
              }
            });
          },
          { delay: 70 + i * 75 },
        );
        setTimeout(
          () => {
            const [X, Y] = ecen(t);
            gotas(X, Y, 3, Q[i]);
            risco(X, Y, 5, M, { ang: Q[i], ab: 0.4, v: 220 });
          },
          100 + i * 75,
        );
      }
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(360, (g, k) => clarao4(g, M, X, Y, 32, k));
        if (s === P) shake(4);
      }, 470);
      setTimeout(() => hit && hit(), 100);
    },
    /* 9 · adagas com fita vermelha, uma em cada alvo */
    gm9: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(130, r.D / 0.7),
        tr = [],
        o = rnd(-22, 22);
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          h = Math.sin(k * Math.PI) * o,
          x = r.x + (X - r.x) * k - Math.sin(r.a) * h,
          y = r.y - 6 + (Y - r.y) * k + Math.cos(r.a) * h;
        tr.push([x, y]);
        if (tr.length > 13) tr.shift();
        fio(
          g,
          tr.map((q, i) => [q[0], q[1] + Math.sin(i * 0.9 + tm / 40) * 4 * (1 - i / tr.length)]),
          [
            [6, sang[0]],
            [4, sang[1]],
            [1.4, sang[2]],
          ],
        );
        em(g, x, y, r.a, 1, 1, () => ARMA73.punhal(g, 32));
      });
      setTimeout(() => {
        const z = r.a + rnd(-0.4, 0.4);
        f3(620, (g, k, tm) => {
          const [X, Y] = ecen(t);
          comA(g, k > 0.6 ? (1 - k) / 0.4 : 1, () =>
            em(
              g,
              X - Math.cos(z) * 20,
              Y - Math.sin(z) * 20,
              z + Math.sin(tm / 16) * 0.16 * Math.max(0, 1 - k * 4),
              1,
              1,
              () => ARMA73.punhal(g, 30),
            ),
          );
        });
        const [X, Y] = ecen(t);
        gotas(X, Y, 4, r.a);
        hit && hit();
      }, V);
    },
    /* 10 · mil espadas: caem em espiral, da borda para o centro, e a maior por último */
    gm10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        n = nq(30),
        L = Array.from({ length: n }, (_, i) => {
          const u = i / n,
            a = i * 2.4,
            d = R * (1.05 - 0.8 * u);
          return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, i * 15, rnd(-0.16, 0.16), rnd(34, 48)];
        });
      const V = n * 15 + 160;
      f3(V + 950, (g, k, tm) => {
        for (const [X, Y, d, z, l] of [...L].sort((a, b) => a[1] - b[1])) {
          const u = clamp01((tm - d) / 130);
          if (u <= 0) continue;
          const f = tm > V + 560 ? 1 - (tm - V - 560) / 390 : 1;
          comA(g, f, () => {
            oval(g, X, Y, 9 * u, 4.5 * u, 'rgba(0,0,0,.4)');
            if (u < 1)
              fio(
                g,
                [
                  [X, Y - 250 * (1 - u * u) - l - 60],
                  [X, Y - 250 * (1 - u * u) - l],
                ],
                [[3, pm[2], 0.5]],
              );
            em(g, X, Y - l * 1.05 - 250 * (1 - u * u), 1.57 + z, 1, 1, () => ARMA73.espada(g, l));
          });
        }
      });
      setTimeout(() => {
        f3(1000, (g, k, tm) => {
          const u = Math.min(1, tm / 170),
            f = k > 0.7 ? (1 - k) / 0.3 : 1;
          comA(g, f, () =>
            em(g, x, y - 150 - 330 * (1 - u * u), 1.57, 1, 1, () => ARMA73.espada(g, 154, undefined, '#e8b440')),
          );
          glow3(x, y - 60, 110, pm[2], 0.5 * f);
        });
        setTimeout(() => {
          hit && hit();
          if (s === P || t === P) shake(15);
          f3(420, (g, k) => clarao4(g, M, x, y - 18, 62, k));
          for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.2), M, { delay: i * 90, w: 12, life: 600 });
          risco(x, y - 10, 24, M, { v: 420, L: 0.07 });
          eCrack(x, y, R * 0.9, M, { life: 1600 });
        }, 170);
      }, V - 170);
    },

    /* ======================== GLADIADOR ======================== */
    /* 1 · volta completa com aço e areia */
    gg1: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      f3(360, (g, k, tm) => {
        const [x, y] = ecen(s),
          z = -2.4;
        arco(g, x, y + 4, R * 1.1, z, z + 6.6, k, 27, ['#3a240a', '#c98a2a', '#ffe9a0', '#ffffff'], 0.55);
        arco(g, x, y + 9, R * 0.82, z - 0.5, z + 5.9, k, 15, ['#5a4a30', '#a8987a', '#dfe7f2', '#fff'], 0.55);
        const a = z + 6.6 * eo(clamp01(k * 1.8));
        if (k < 0.6)
          em(
            g,
            x + Math.cos(a) * R * 0.4,
            y + 4 + Math.sin(a) * R * 0.22,
            Math.atan2(Math.sin(a) * 0.55, Math.cos(a)),
            1,
            1,
            () => ARMA73.espada(g, 38),
          );
      });
      const [x, y] = efeet(s);
      for (let i = 0; i < 5; i++)
        setTimeout(() => {
          const a = -2.4 + i * 1.3;
          poeira(x + Math.cos(a) * R * 0.9, y + Math.sin(a) * R * 0.45, 2, 8, { life: 420, sc: 0.7 });
        }, i * 28);
      setTimeout(() => hit && hit(), 110);
    },
    /* 2 · biga dourada atropela no caminho */
    gg2: (s, t, c, hit) => {
      const [x0, y0] = (c && c.de) || ecen(s),
        [X, Y] = ecen(t),
        d = X < x0 ? -1 : 1,
        V = 300,
        an = Math.atan2(Y - y0, Math.abs(X - x0));
      f3(V + 240, (g, k, tm) => {
        const u = Math.min(1.35, tm / V),
          x = x0 + (X - x0) * u,
          y = y0 + (Y - y0) * u,
          a = tm > V ? 1 - (tm - V) / 240 : Math.min(1, tm / 70),
          b = Math.sin(tm / 26);
        comA(g, a, () =>
          em(g, x, y, 0, d, 1, () =>
            em(g, 0, 0, an * 0.6, 1.25, 1.25, () => {
              for (const o of [0, 13])
                bicho73(g, 'cavalo', G, 36 + o * 0.6, -12 + o * 0.5, 82, {
                  rot: Math.sin(tm / 45 + o) * 0.06,
                  a: o ? 1 : 0.6,
                });
              fio(
                g,
                [
                  [10, 6],
                  [-18, 5],
                ],
                [[4, pg[0]]],
              );
              poly(
                g,
                [
                  [-46, 9],
                  [-44, -22],
                  [-18, -9],
                  [-16, 9],
                ],
                pg[0],
              );
              poly(
                g,
                [
                  [-43, 7],
                  [-41, -18],
                  [-20, -7],
                  [-18, 7],
                ],
                pg[1],
              );
              poly(
                g,
                [
                  [-41, -18],
                  [-37, -16],
                  [-37, 7],
                  [-43, 7],
                ],
                '#fff4c8',
              );
              em(g, -31, 13, tm / 40, 1, 1, () => {
                for (const [r, w, q] of [
                  [14, 6, pg[0]],
                  [14, 3, pg[2]],
                ]) {
                  g.strokeStyle = q;
                  g.lineWidth = w;
                  g.beginPath();
                  g.arc(0, 0, r, 0, TAU);
                  g.stroke();
                }
                for (let i = 0; i < 6; i++)
                  fio(
                    g,
                    [
                      [0, 0],
                      [Math.cos(i * 1.05) * 13, Math.sin(i * 1.05) * 13],
                    ],
                    [[2.4, pg[2]]],
                  );
                disc(g, 0, 0, 3.6, '#fff4c8');
              });
            }),
          ),
        );
        glow3(x, y, 70, pg[1], 0.5 * a);
      });
      for (let i = 0; i < 6; i++)
        setTimeout(() => poeira(x0 + ((X - x0) * i) / 5, y0 + 18 + ((Y - y0) * i) / 5, 3, 12), i * 48);
      setTimeout(() => {
        risco(X, Y, 13, G, { ang: d > 0 ? -0.3 : -2.84, ab: 0.8, v: 280 });
        onda(X, Y + 16, 56, G, { w: 9 });
        if (s === P) shake(6);
        hit && hit();
      }, V);
    },
    /* 3 · lança pesada: gira no próprio eixo, crava e fica */
    gg3: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(170, r.D / 0.72);
      f3(120, (g, k) =>
        em(g, r.x, r.y - 6, r.a, 1, 1, () => {
          g.translate(-20 * eo(k), 0);
          ARMA73.lanca(g, 46);
        }),
      );
      setTimeout(() => {
        f3(V, (g, k, tm) => {
          const [X, Y] = ecen(t),
            x = r.x + (X - r.x) * k,
            y = r.y - 6 + (Y - r.y + 6) * k;
          em(g, x, y, r.a, 1, 1, () => {
            for (const o of [0, 2.1, 4.2])
              fio(
                g,
                Array.from({ length: 16 }, (_, i) => [28 - i * 6.4, Math.sin(i * 0.62 - tm / 26 + o) * (3 + i * 1.1)]),
                [
                  [5, pg[1], 0.6],
                  [2, pg[3]],
                ],
              );
            lum(g, LUZ4.meio(G), 8, 0, 130, 52, 0.7);
            ARMA73.lanca(g, 54);
          });
        });
        setTimeout(() => {
          f3(720, (g, k, tm) => {
            const [X, Y] = ecen(t);
            comA(g, k > 0.6 ? (1 - k) / 0.4 : 1, () =>
              em(
                g,
                X - Math.cos(r.a) * 34,
                Y - Math.sin(r.a) * 34,
                r.a + Math.sin(tm / 17) * 0.13 * Math.max(0, 1 - k * 4),
                1,
                1,
                () => ARMA73.lanca(g, 50),
              ),
            );
          });
          const [X, Y] = ecen(t);
          risco(X, Y, 12, G, { ang: r.a, ab: 0.7, v: 260 });
          f3(280, (g, k) => clarao4(g, G, X, Y, 26, k));
          if (s === P) shake(4);
          hit && hit();
        }, V);
      }, 110);
    },
    /* 4 · punhado de areia: grãos em leque e nuvem no rosto */
    gg4: (s, t, c, hit) => {
      const r = rumo(s, t),
        L = Array.from({ length: nq(46) }, () => [
          rnd(-0.42, 0.42),
          rnd(0.6, 1.25),
          rnd(1.6, 4.4),
          Math.floor(rnd(0, 3)),
        ]),
        C = ['#e8cc88', '#c8a058', '#fff0c0'];
      f3(460, (g, k) => {
        const e = eo(k);
        for (const [o, v, z, q] of L)
          comA(g, 1 - k * k, () => {
            const d = (r.D + 34) * v * e,
              X = r.x + Math.cos(r.a + o) * d,
              Y = r.y + Math.sin(r.a + o) * d + 26 * k * k;
            fio(
              g,
              [
                [X, Y],
                [X - Math.cos(r.a + o) * 9 * (1 - k), Y - Math.sin(r.a + o) * 9 * (1 - k)],
              ],
              [[z, C[q]]],
            );
          });
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        for (let i = 0; i < 5; i++)
          f3(1000, (g, k, tm) => {
            const z = tm / 330 + i * 1.26;
            const [x, y] = ecen(t);
            comA(g, env(k, 0.15, 0.4) * 0.85, () =>
              lum(
                g,
                LUZ4.nuvem('terra', i % 4),
                x + Math.cos(z) * 17,
                y - 14 + Math.sin(z) * 8,
                42,
                34,
                1,
                0,
                'source-over',
              ),
            );
          });
        f3(1100, (g, k, tm) => {
          const [x, y] = ecen(t);
          for (let i = 0; i < 3; i++) {
            const z = tm / 260 + i * 2.1;
            comA(g, env(k, 0.1, 0.3), () =>
              em(g, x + Math.cos(z) * 21, y - 36 + Math.sin(z) * 6, z, 1, 1, () =>
                poly(g, estrelaP(5, 7, 3), '#ffe28a'),
              ),
            );
          }
        });
        hit && hit();
      }, 150);
    },
    /* 5 · placas do chão se levantam em três anéis */
    gg5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        L = [];
      for (let j = 0; j < 3; j++) {
        const n = 6 + j * 4,
          d = R * (0.36 + j * 0.32);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + j * 0.3;
          L.push([
            Math.cos(a) * d,
            Math.sin(a) * d * 0.5,
            a,
            j * 85,
            rnd(0.8, 1.2),
            ((R * TAU * (0.36 + j * 0.32)) / n) * 0.42,
          ]);
        }
      }
      L.sort((a, b) => a[1] - b[1]);
      f3(950, (g, k, tm) => {
        for (const [dx, dy, a, d, m, w] of L) {
          const u = clamp01((tm - d) / 420),
            h = 33 * m * Math.sin(Math.min(1, u * 1.15) * Math.PI);
          if (u <= 0 || u >= 1) continue;
          const X = x + dx,
            Y = y + dy,
            ox = Math.cos(a) * h * 0.45;
          oval(g, X, Y + 2, w * 1.1, w * 0.5, 'rgba(20,12,4,.55)');
          poly(
            g,
            [
              [X - w, Y],
              [X + w, Y],
              [X + w * 0.85 + ox, Y - h],
              [X - w * 0.85 + ox, Y - h],
            ],
            '#5a4426',
          );
          poly(
            g,
            [
              [X - w * 0.85 + ox, Y - h],
              [X + w * 0.85 + ox, Y - h],
              [X + w * 0.6 + ox, Y - h - w * 0.42],
              [X - w * 0.6 + ox, Y - h - w * 0.42],
            ],
            '#d8bc84',
          );
          fio(
            g,
            [
              [X - w * 0.85 + ox, Y - h],
              [X + w * 0.85 + ox, Y - h],
            ],
            [[2, '#fff0c8']],
          );
        }
      });
      for (let j = 0; j < 3; j++) {
        onda(x, y, R * (0.5 + j * 0.34), G, { delay: j * 85, w: 7 });
        setTimeout(() => poeira(x, y, 6, R * (0.36 + j * 0.3), { up: 14 }), j * 85);
      }
      lascas(x, y - 4, 10, pedraB, { v: 170, up: 190, s: 7 });
      eCrack(x, y, R, 'terra');
      if (s === P) shake(9);
      setTimeout(() => hit && hit(), 100);
    },
    /* 6 · coroa de louros desce e o público joga flores */
    gg6: (s, t, c, hit) => {
      hit && hit();
      f3(1900, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.06, 0.22),
          u = mola3(clamp01(tm / 460)),
          Y = y - 132 + 82 * u;
        comA(g, a, () => {
          soma(g, () => {
            g.globalAlpha *= 0.4;
            for (let i = 0; i < 10; i++)
              em(g, x, Y, (i / 10) * TAU + tm / 1600, 1, 1, () =>
                poly(
                  g,
                  [
                    [18, -4],
                    [62, -9],
                    [62, 9],
                    [18, 4],
                  ],
                  pg[1],
                ),
              );
          });
          for (const q of [-1, 1])
            for (let i = 0; i < 8; i++) {
              const z = 1.57 - q * (0.25 + i * 0.33),
                X = x + Math.cos(z) * 27,
                V0 = Y + Math.sin(z) * 23;
              for (const o of [0.7, -0.55])
                em(g, X, V0, z - q * 1.57 + o * q, 1, 1, () => {
                  g.fillStyle = pg[0];
                  g.beginPath();
                  g.ellipse(8, 0, 10, 4.6, 0, 0, TAU);
                  g.fill();
                  g.fillStyle = o > 0 ? pg[2] : pg[1];
                  g.beginPath();
                  g.ellipse(8, 0, 8.4, 3.3, 0, 0, TAU);
                  g.fill();
                  fio(
                    g,
                    [
                      [1, 0],
                      [14, 0],
                    ],
                    [[1, '#fff8d8']],
                  );
                });
            }
          em(g, x, Y + 24, 0, 1, 1, () => {
            poly(
              g,
              [
                [-13, -5],
                [0, 0],
                [-13, 7],
              ],
              '#c0273e',
            );
            poly(
              g,
              [
                [13, -5],
                [0, 0],
                [13, 7],
              ],
              '#c0273e',
            );
            disc(g, 0, 0, 4, '#ff6a7a');
          });
        });
        for (let i = 0; i < 13; i++) {
          const w = (tm / 1500 + hsh(i)) % 1;
          comA(g, a * Math.min(1, (1 - w) * 4), () =>
            em(g, x + (hsh(i + 3) - 0.5) * 116 + Math.sin(w * 7 + i) * 9, y - 110 + 134 * w, w * 6 + i, 1, 0.7, () => {
              for (let j = 0; j < 5; j++)
                disc(
                  g,
                  Math.cos(j * 1.257) * 4.4,
                  Math.sin(j * 1.257) * 4.4,
                  3.4,
                  ['#ff5a7a', '#ffe06a', '#ffffff'][i % 3],
                );
              disc(g, 0, 0, 2.4, '#c98a2a');
            }),
          );
        }
        glow3(x, Y, 56, pg[1], 0.5 * a);
      });
    },
    /* 7 · ciclone: gládios em dois andares levantando areia, preso ao herói */
    gg7: (s, t, c, hit, sk) => {
      const R = sk.rad * T;
      if (!c.start) {
        const a = Math.random() * TAU;
        risco(c.x + Math.cos(a) * R * 0.8, c.y - 12 + Math.sin(a) * R * 0.4, 5, G, { ang: a + 1.57, ab: 0.4, v: 210 });
        hit && setTimeout(hit, 40);
        return;
      }
      f3(sk.dur, (g, k, tm) => {
        const f = env(k, 0.08, 0.1),
          { x, y } = c;
        for (let j = 0; j < 4; j++) {
          const r = R * (1 - j * 0.13),
            h = j * 17,
            z = tm / (150 + j * 22) + j;
          comA(g, f * 0.5, () =>
            fio(
              g,
              Array.from({ length: 20 }, (_, i) => [
                x + Math.cos(z - i * 0.17) * r,
                y - h + 4 + Math.sin(z - i * 0.17) * r * 0.46,
              ]),
              [
                [13 - j * 2, '#c8a870', 0.6],
                [4, '#fff0c8', 0.8],
              ],
            ),
          );
        }
        for (const fr of [0, 1])
          for (let i = 0; i < 6; i++) {
            const z = tm / 165 + (i * TAU) / 6,
              w = i % 2,
              r = R * (w ? 0.66 : 0.9),
              X = x + Math.cos(z) * r,
              Y = y - 8 - w * 26 + Math.sin(z) * r * 0.46;
            if (Math.sin(z) > 0 != fr) continue;
            comA(g, f * (fr ? 1 : 0.7), () =>
              em(g, X, Y, Math.atan2(Math.cos(z) * 0.46, -Math.sin(z)), 1, 1, () => {
                g.translate(-14, 0);
                ARMA73.espada(g, 36);
              }),
            );
          }
      });
    },
    /* 8 · escudo redondo com rosto de leão */
    gg8: (s, t, c, hit) => {
      hit && hit();
      f3(4400, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.02, 0.12) * (tm > 1100 ? 0.7 : 1),
          u = mola3(clamp01(tm / 380)),
          z = tm < 1000 ? 1 : Math.cos((tm - 1000) / 520),
          X = x + (tm < 1000 ? 0 : Math.sin((tm - 1000) / 520) * 35),
          Y = y + 5,
          R = 27 * u;
        const at = z < 0;
        comA(g, a * (at ? 0.6 : 1), () =>
          em(g, X, Y, 0, Math.max(0.2, Math.abs(z)), 1, () => {
            disc(g, 0, 0, R * 1.1, pg[0]);
            disc(g, 0, 0, R, pg[1]);
            disc(g, 0, 0, R * 0.84, '#8a2030');
            disc(g, 0, 0, R * 0.76, '#b83044');
            for (let i = 0; i < 12; i++)
              em(g, 0, 0, (i / 12) * TAU, 1, 1, () =>
                poly(
                  g,
                  [
                    [R * 0.32, -R * 0.16],
                    [R * 0.7, 0],
                    [R * 0.32, R * 0.16],
                  ],
                  i % 2 ? pg[1] : pg[2],
                ),
              );
            disc(g, 0, 0, R * 0.4, pg[2]);
            for (const q of [-1, 1]) {
              poly(
                g,
                [
                  [q * R * 0.28, -R * 0.12],
                  [q * R * 0.08, -R * 0.04],
                  [q * R * 0.1, -R * 0.17],
                ],
                pg[0],
              );
              disc(g, q * R * 0.17, -R * 0.09, R * 0.05, '#fff');
            }
            poly(
              g,
              [
                [-R * 0.08, R * 0.04],
                [R * 0.08, R * 0.04],
                [0, R * 0.13],
              ],
              pg[0],
            );
            fio(
              g,
              [
                [-R * 0.16, R * 0.24],
                [0, R * 0.17],
                [R * 0.16, R * 0.24],
              ],
              [[R * 0.06, pg[0]]],
            );
            for (let i = 0; i < 8; i++)
              disc(g, Math.cos(i * 0.785) * R * 0.92, Math.sin(i * 0.785) * R * 0.92, R * 0.055, '#fff8d8');
            const br = (tm / 1300) % 1;
            if (br < 0.3) {
              g.save();
              g.beginPath();
              g.arc(0, 0, R, 0, TAU);
              g.clip();
              g.globalAlpha *= 0.6;
              g.rotate(0.5);
              g.fillStyle = '#fff';
              g.fillRect(-R * 1.6 + br * 10 * R, -R * 1.5, R * 0.4, R * 3);
              g.restore();
            }
          }),
        );
        glow3(X, Y, 48, pg[1], 0.3 * a);
      });
    },
    /* 9 · martelo dourado balança como pêndulo e esmaga */
    gg9: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 330,
        [sx] = efeet(s),
        d = x < sx ? -1 : 1;
      f3(V + 430, (g, k, tm) => {
        const u = clamp01(tm / V),
          z = tm < V ? -1.95 + 3.5 * u * u : 1.55 - 0.16 * bump(clamp01((tm - V) / 200)),
          f = tm > V + 180 ? 1 - (tm - V - 180) / 250 : Math.min(1, u * 5);
        comA(g, f, () =>
          em(g, x - d * 14, y - 84, 0, d, 1, () => {
            arco(g, 0, 0, 92, -1.95, 1.55, Math.min(1, tm / (V + 260)), 42, [
              '#5a3a12',
              '#c98a2a',
              '#ffd768',
              '#fffbe0',
            ]);
            em(g, 0, 0, z, 1, 1, () => ARMA73.martelo(g, 82));
          }),
        );
        glow3(x, y - 40, 84, pg[1], 0.5 * f);
      });
      setTimeout(() => {
        hit && hit();
        onda(x, y, R * 1.3, G, { w: 13 });
        onda(x, y, R * 0.9, G, { delay: 90, w: 8 });
        eCrack(x, y, R * 1.1, 'terra');
        lascas(x, y - 4, 14, pedraB, { v: 230, up: 200, s: 9 });
        poeira(x, y, 9, R * 0.8);
        f3(320, (g, k) => clarao4(g, G, x, y - 10, 40, k));
        if (s === P) shake(9);
      }, V);
    },
    /* 10 · o coliseu nasce em volta, os arcos fecham e desabam para dentro */
    gg10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        n = 14,
        V = 540;
      const vao = (g, X, Y, h, z, a) =>
        comA(g, a, () =>
          em(g, X, Y, z, 1, 1, () => {
            const w = R * 0.235,
              b = '#5a4020';
            for (const [y0, hh] of [
              [0, h * 0.56],
              [-h * 0.58, h * 0.42],
            ]) {
              g.fillStyle = b;
              g.fillRect(-w - 2, y0 - hh - 2, w * 2 + 4, hh + 3);
              g.fillStyle = '#d8b878';
              g.fillRect(-w, y0 - hh, w * 2, hh);
              g.fillStyle = '#fff0c8';
              g.fillRect(-w, y0 - hh, w * 2, hh * 0.1);
              g.fillStyle = '#a88850';
              g.fillRect(w * 0.55, y0 - hh * 0.9, w * 0.45, hh * 0.9);
              g.fillStyle = '#2a1a0a';
              g.beginPath();
              g.moveTo(-w * 0.5, y0);
              g.lineTo(-w * 0.5, y0 - hh * 0.5);
              g.arc(0, y0 - hh * 0.5, w * 0.5, Math.PI, 0);
              g.lineTo(w * 0.5, y0);
              g.fill();
              g.fillStyle = '#ffb03a';
              g.globalAlpha *= 0.55;
              g.beginPath();
              g.arc(0, y0 - 3, w * 0.32, Math.PI, 0);
              g.fill();
              g.globalAlpha /= 0.55;
            }
          }),
        );
      const L = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU + 0.11;
        return [Math.cos(a), Math.sin(a), i];
      }).sort((a, b) => a[1] - b[1]);
      f3(V + 620, (g, k, tm) => {
        for (const [cx, cy, i] of L) {
          const u = mola3(clamp01((tm - i * 16) / 260)),
            q = ei(clamp01((tm - V + 90) / 170)),
            X = x + cx * R * 1.02 * (1 - q * 0.55),
            Y = y + cy * R * 0.51 * (1 - q * 0.55) + 8,
            f = tm > V + 200 ? 1 - (tm - V - 200) / 420 : 1;
          if (u > 0) vao(g, X, Y, 112 * u * (1 - q * 0.35), -cx * q * 1.1, f * (cy > 0.2 ? 0.92 : 1));
        }
      });
      setTimeout(() => {
        hit && hit();
        if (s === P || t === P) shake(16);
        lascas(x, y - 12, 28, pedraB, { v: 320, up: 230, s: 12, life: 950 });
        poeira(x, y, 16, R * 0.95, { up: 34, life: 1100, sc: 1.6 });
        for (let i = 0; i < 3; i++) onda(x, y, R * (1 + i * 0.2), G, { delay: i * 100, w: 14, life: 620 });
        f3(420, (g, k) => clarao4(g, G, x, y - 20, 58, k));
        eCrack(x, y, R, 'terra', { life: 2000 });
      }, V);
    },
  });
}

export { ARMA73 };
