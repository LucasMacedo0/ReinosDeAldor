import '../desenho/invocador.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { shake, efeet, ecen, rnd } from '../../efeitos/particulas.js';
import { eCrack, eo, f3, TAU, disc, hsh, clamp01, glow3, poly, oval, ei, nq, PAL3 } from '../../efeitos/pecas.js';
import { SKFX, SPG } from '../receitas.js';
import { arcoE } from './base.js';
import { clarao4 } from '../acabamento.js';
import { RASTRO49 } from './precisao-tempestade.js';
import { em, comA, onda, fio, eio, mola3, env, risco, rumo, estrelaP, bz, lascas } from '../desenho/base.js';
/* ARQUEIRA SOMBRIA v77 — entrou no lugar da Selvagem (código interno: selvagem, ids as1..as10).
   Tudo aqui é silhueta preta com borda fria e um toque de vermelho: nenhuma outra classe tem essa cara. */
PAL3.sombria = ['#0c0616', '#4a2a8a', '#a884ff', '#efe4ff'];
SPG.sombria = 'caveira';
{
  const S7 = 'sombria',
    p7 = PAL3.sombria,
    N7 = '#07030d',
    M7 = '#1a0f2c',
    RU = '#ff3a5e',
    RC = '#ffc0cc';
  /* silhueta: contorno claro por fora, preto por dentro */
  const vulto = (g, P0, o = 2.4, c = p7[2]) => {
    g.lineJoin = 'round';
    g.beginPath();
    P0.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
    g.closePath();
    g.strokeStyle = c;
    g.lineWidth = o * 2;
    g.stroke();
    g.fillStyle = N7;
    g.fill();
  };
  /* fumaça preta: bolas que sobem e somem */
  const treva = (x, y, n, r, o = {}) => {
    const L = Array.from({ length: nq(n) }, () => [
      rnd(-r, r),
      rnd(-r, r) * 0.5,
      rnd(6, 13) * (o.z || 1),
      rnd(0, 0.3),
      rnd(-12, 12),
    ]);
    f3(
      o.life || 760,
      (g, k) => {
        for (const c of [p7[1], N7])
          for (const [dx, dy, z, d, w] of L) {
            const u = clamp01((k - d) / (1 - d));
            if (u <= 0 || u >= 1) continue;
            comA(g, Math.sin(u * Math.PI) * (c === N7 ? 0.85 : 0.5), () =>
              disc(g, x + dx + w * u, y + dy - (o.up ?? 34) * u, z * (0.5 + u) + (c === N7 ? 0 : 2.4), c),
            );
          }
      },
      { delay: o.delay || 0 },
    );
  };
  const olhos = (g, x, y, z, a = 1, c = RU) =>
    comA(g, a, () => {
      for (const q of [-1, 1]) {
        poly(
          g,
          [
            [x + q * z * 0.35, y + z * 0.16],
            [x + q * z * 1.1, y - z * 0.42],
            [x + q * z * 1.15, y + z * 0.02],
            [x + q * z * 0.7, y + z * 0.34],
          ],
          c,
        );
        disc(g, x + q * z * 0.74, y, z * 0.13, '#fff');
      }
      glow3(x, y, z * 2.2, c, 0.4 * a);
    });
  /* corvo de lado: asa bate com b (-1..1) */
  const corvo7 = (g, z, b) => {
    const asa = (f, c, o) => {
      const P0 = [
        [z * 0.3, -z * 0.1],
        [-z * 0.1, -z * 1.5 * b * f - z * 0.3],
        [-z * 0.7, -z * 1.7 * b * f],
        [-z * 0.62, -z * 1.1 * b * f],
        [-z * 1.1, -z * 1.2 * b * f],
        [-z * 0.9, -z * 0.6 * b * f],
        [-z * 1.3, -z * 0.6 * b * f],
        [-z * 0.6, z * 0.1],
      ];
      o ? vulto(g, P0, z * 0.1, c) : poly(g, P0, c);
    };
    asa(0.8, p7[1], 1);
    vulto(
      g,
      [
        [z * 1.7, z * 0.04],
        [z * 1.12, -z * 0.3],
        [z * 0.7, -z * 0.42],
        [z * 0.1, -z * 0.3],
        [-z * 0.9, -z * 0.06],
        [-z * 1.8, -z * 0.22],
        [-z * 1.55, z * 0.1],
        [-z * 1.75, z * 0.3],
        [-z * 0.7, z * 0.3],
        [z * 0.3, z * 0.34],
        [z * 0.9, z * 0.16],
      ],
      z * 0.1,
    );
    asa(1, p7[2], 1);
    disc(g, z * 0.95, -z * 0.14, z * 0.13, RU);
  };
  /* mão de sombra que sai do chão, y=0 é a base */
  const mao7 = (g, h, ab, t) => {
    const o = Math.sin(t / 130) * 3,
      P0 = [
        [-8, 3],
        [-4.6 + o * 0.3, -h * 0.55],
        [-10 + o, -h * 0.72],
        [-15 * ab + o, -h * 0.98],
        [-8 + o, -h * 0.82],
        [-6 * ab + o, -h * 1.16],
        [-1.6 + o, -h * 0.86],
        [2 * ab + o, -h * 1.22],
        [3.4 + o, -h * 0.86],
        [10 * ab + o, -h * 1.1],
        [8 + o, -h * 0.78],
        [16 * ab + o, -h * 0.82],
        [6.6 + o * 0.5, -h * 0.56],
        [8, 3],
      ];
    vulto(g, P0, 2);
  };
  /* flecha negra com ponta de lua e rastro que vira fumaça */
  const flecha7 = (g, L, t) => {
    fio(
      g,
      [
        [-L * 0.6, 0],
        [L * 0.3, 0],
      ],
      [
        [7, p7[2]],
        [3.6, N7],
      ],
    );
    vulto(
      g,
      [
        [L * 0.62, 0],
        [L * 0.2, -L * 0.22],
        [L * 0.32, 0],
        [L * 0.2, L * 0.22],
      ],
      2,
    );
    for (const q of [-1, 1])
      for (let i = 0; i < 2; i++)
        vulto(
          g,
          [
            [-L * (0.34 + i * 0.14), 0],
            [-L * (0.52 + i * 0.14), q * L * 0.17],
            [-L * (0.44 + i * 0.14), 0],
          ],
          1.4,
        );
    disc(g, L * 0.3, 0, 2.4, RU);
  };
  const rastro7 = (g, tr, w = 9) => {
    if (tr.length > 2) {
      fio(g, tr, [
        [w * 1.5, p7[1], 0.45],
        [w * 0.8, N7, 0.9],
      ]);
      fio(g, tr.slice(-6), [[2, p7[2]]]);
    }
  };
  const tiro7 = (s, t, o, fim) => {
    const T0 = arcoE(s, t, S7, { t: o.t || 90, w: o.w || 1 }),
      de = ecen(s);
    setTimeout(() => {
      const D0 = ecen(t),
        V = Math.max(90, Math.hypot(D0[0] - de[0], D0[1] - de[1]) / (o.spd || 0.85)),
        tr = [];
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          x = de[0] + (X - de[0]) * k,
          y = de[1] + (Y - de[1]) * k - (o.arc || 0) * Math.sin(k * Math.PI),
          q = tr[tr.length - 1] || de,
          a = Math.atan2(y - q[1], x - q[0]);
        tr.push([x, y]);
        if (tr.length > 14) tr.shift();
        rastro7(g, tr, o.w0 || 9);
        em(g, x, y, a, 1, 1, () => flecha7(g, o.L || 40, tm));
        glow3(x, y, 34, p7[1], 0.6);
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        fim(X, Y, Math.atan2(Y - de[1], X - de[0]));
      }, V);
    }, T0);
  };
  const corte7 = (X, Y, a, L, w, d = 0) =>
    f3(
      320,
      (g, k) => {
        const u = eo(Math.min(1, k * 3)),
          h = w * (1 - k);
        em(g, X, Y, a, 1, 1, () => {
          const P0 = [
            [-L * u, 0],
            [0, -h],
            [L * u, 0],
            [0, h],
          ];
          if (h > 0.5) {
            vulto(g, P0, 2.6 * (1 - k) + 0.4, p7[2]);
            poly(
              g,
              [
                [-L * 0.7 * u, 0],
                [0, -h * 0.24],
                [L * 0.7 * u, 0],
                [0, h * 0.24],
              ],
              '#fff',
            );
          }
        });
      },
      { delay: d },
    );

  /* ataque básico */
  RASTRO49.sombria = (g, tr) => rastro7(g, tr, 5);

  Object.assign(SKFX, {
    /* 1 · flecha negra: entra e a escuridão espeta para fora */
    as1: (s, t, c, hit) =>
      tiro7(s, t, { t: 80, L: 42 }, (X, Y, a) => {
        f3(380, (g, k) => {
          const u = Math.sin(Math.min(1, k * 1.5) * 2.4),
            n = 9;
          comA(g, k > 0.6 ? (1 - k) / 0.4 : 1, () => {
            for (let i = 0; i < n; i++) {
              const z = a + (i / n) * TAU,
                L = (24 + 16 * hsh(i * 3)) * u;
              em(g, X, Y, z, 1, 1, () => {
                if (L > 1)
                  vulto(
                    g,
                    [
                      [2, -4.6],
                      [L, 0],
                      [2, 4.6],
                    ],
                    1.6,
                  );
              });
            }
            disc(g, X, Y, 9 * u, p7[2]);
            disc(g, X, Y, 6.6 * u, N7);
          });
        });
        treva(X, Y, 5, 12, { up: 20, life: 520 });
        hit && hit();
      }),
    /* 2 · a flecha racha no ar e vira corvo */
    as2: (s, t, c, hit) => {
      const r = rumo(s, t),
        T0 = arcoE(s, t, S7, { t: 80, w: 1.1 }),
        l = Math.random() < 0.5 ? -1 : 1,
        H = 34 + 34 * Math.random();
      setTimeout(() => {
        const V = Math.max(260, r.D / 0.46),
          m = [(r.x + r.X) / 2 - Math.sin(r.a) * H * l, (r.y + r.Y) / 2 + Math.cos(r.a) * H * l - 26],
          L = [];
        let q = [r.x, r.y];
        f3(V, (g, k, tm) => {
          const [X, Y] = ecen(t),
            p = bz([r.x, r.y], m, [X, Y], k * k * 0.5 + k * 0.5),
            a = Math.atan2(p[1] - q[1], p[0] - q[0]);
          q = p;
          L.push(p);
          if (L.length > 10) L.shift();
          rastro7(g, L, 6);
          if (k < 0.18) em(g, ...p, a, 1, 1, () => flecha7(g, 34, tm));
          else
            em(g, ...p, Math.cos(a) < 0 ? a - Math.PI : a, Math.cos(a) < 0 ? -1 : 1, 1, () =>
              corvo7(g, 15, Math.sin(tm / 38)),
            );
        });
        setTimeout(() => {
          const p = bz([r.x, r.y], m, [r.X, r.Y], 0.1);
          treva(p[0], p[1], 4, 8, { life: 420 });
        }, V * 0.18);
        setTimeout(() => {
          const [X, Y] = ecen(t);
          for (const z of [-0.5, 0.5]) corte7(X, Y, r.a + 1.2 + z, 24, 4.6);
          lascas(
            X,
            Y,
            6,
            (g, z) => {
              g.fillStyle = p7[1];
              g.beginPath();
              g.ellipse(0, 0, z * 1.6, z * 0.5, 0, 0, TAU);
              g.fill();
              g.fillStyle = N7;
              g.beginPath();
              g.ellipse(0, 0, z * 1.2, z * 0.32, 0, 0, TAU);
              g.fill();
            },
            { v: 120, up: 60, g: 80, life: 800 },
          );
          hit && hit();
        }, V);
      }, T0);
    },
    /* 3 · mandíbula de sombra fecha no alvo e devolve a vida em fio vermelho */
    as3: (s, t, c, hit) => {
      const boca = (g, X, Y, ab, z) => {
        for (const q of [-1, 1])
          em(g, X, Y + q * ab, 0, 1, q, () => {
            vulto(
              g,
              [
                [-z, -2],
                [-z * 0.92, z * 0.34],
                [-z * 0.5, z * 0.66],
                [0, z * 0.76],
                [z * 0.5, z * 0.66],
                [z * 0.92, z * 0.34],
                [z, -2],
              ],
              2.4,
            );
            for (let i = -3; i <= 3; i++)
              poly(
                g,
                [
                  [i * z * 0.26 - z * 0.13, 1],
                  [i * z * 0.26 + z * 0.13, 1],
                  [i * z * 0.26, -z * (0.44 - Math.abs(i) * 0.05)],
                ],
                '#efe4ff',
              );
          });
        if (ab > 3) olhos(g, X, Y - ab - z * 0.42, z * 0.34);
      };
      f3(560, (g, k, tm) => {
        const [X, Y] = ecen(t),
          u = tm < 190 ? mola3(tm / 190) : 1,
          fe = tm < 190 ? 0 : ei(clamp01((tm - 190) / 80));
        comA(g, k > 0.7 ? (1 - k) / 0.3 : 1, () => boca(g, X, Y, 32 * u * (1 - fe) + 1, 32 * u));
      });
      setTimeout(() => {
        const [X, Y] = ecen(t);
        treva(X, Y, 6, 20);
        risco(X, Y, 7, 'sangue', { v: 170 });
        hit && hit();
        for (let i = 0; i < 3; i++)
          f3(
            620,
            (g, k) => {
              const A1 = ecen(s),
                o = (i - 1) * 46,
                m = [(X + A1[0]) / 2, (Y + A1[1]) / 2 + o - 18],
                Q0 = [];
              for (let j = 0; j <= 10; j++) Q0.push(bz([X, Y], m, A1, clamp01(eio(k) - j * 0.035)));
              fio(g, Q0, [
                [8, N7],
                [4.4, '#a8102e'],
                [1.8, RC],
              ]);
              disc(g, ...Q0[0], 6.4, N7);
              disc(g, ...Q0[0], 4.6, RU);
              disc(g, Q0[0][0] - 1.4, Q0[0][1] - 1.4, 1.7, '#fff');
            },
            { delay: i * 55 },
          );
        setTimeout(() => {
          const [x, y] = ecen(s);
          f3(380, (g, k) =>
            comA(g, 1 - k, () => {
              g.strokeStyle = RU;
              g.lineWidth = 4 * (1 - k);
              g.beginPath();
              g.ellipse(x, y, 30 - 14 * k, 40 - 16 * k, 0, 0, TAU);
              g.stroke();
            }),
          );
        }, 640);
      }, 260);
    },
    /* 4 · buraco negro: disco engolindo tudo, com braços espirais */
    as4: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      if (!c.start) {
        f3(480, (g, k) => {
          for (let i = 0; i < 6; i++) {
            const z = i * 1.047 + k * 2,
              d = R * (1.3 - 0.78 * eo(k));
            em(
              g,
              x + Math.cos(z) * d,
              y + Math.sin(z) * d * 0.5,
              Math.atan2(-Math.sin(z) * 0.5, -Math.cos(z)),
              1,
              1,
              () =>
                comA(g, Math.sin(k * Math.PI), () =>
                  vulto(
                    g,
                    [
                      [14, 0],
                      [-13, -4],
                      [-13, 4],
                    ],
                    1.6,
                  ),
                ),
            );
          }
        });
        hit && setTimeout(hit, 60);
        return;
      }
      arcoE(s, { x: x / T, y: y / T, hp: 1 }, S7, { t: 80, w: 1.1 });
      f3(
        sk.dur,
        (g, k, tm) => {
          const a = env(k, 0.02, 0.1),
            u = mola3(clamp01(tm / 420)) * (k > 0.92 ? (1 - k) / 0.08 : 1);
          comA(g, a, () =>
            em(g, x, y, 0, 1, 0.5, () => {
              for (const [m, c1] of [
                [1.04, p7[1]],
                [0.98, M7],
              ])
                disc(g, 0, 0, R * m * u, c1);
              for (let j = 0; j < 5; j++) {
                const A1 = [],
                  B1 = [];
                for (let i = 0; i <= 14; i++) {
                  const q = i / 14,
                    z = j * 1.257 - tm / 300 + q * 3,
                    d = R * (0.98 - 0.66 * q) * u,
                    w = 8 * Math.sin(q * Math.PI);
                  A1.push([Math.cos(z) * (d + w), Math.sin(z) * (d + w)]);
                  B1.unshift([Math.cos(z) * (d - w), Math.sin(z) * (d - w)]);
                }
                poly(g, [...A1, ...B1], j % 2 ? p7[2] : p7[1]);
              }
              disc(g, 0, 0, R * 0.47 * u, p7[3]);
              disc(g, 0, 0, R * 0.43 * u, '#000');
            }),
          );
          glow3(x, y, R * 1.2, p7[1], 0.4 * a);
        },
        { ground: 1 },
      );
      f3(sk.dur, (g, k, tm) => {
        const a = env(k, 0.05, 0.1);
        for (let i = 0; i < 9; i++) {
          const w = (tm / 900 + i / 9) % 1,
            z = i * 2.4 + w * 5,
            d = R * 1.05 * (1 - w);
          comA(g, a * Math.sin(w * Math.PI), () =>
            em(g, x + Math.cos(z) * d, y + Math.sin(z) * d * 0.5 - 15 * Math.sin(w * Math.PI), z * 2, 1, 1, () =>
              vulto(
                g,
                [
                  [-5, -4],
                  [5, -3],
                  [4, 5],
                  [-4, 4],
                ],
                1.2,
              ),
            ),
          );
        }
      });
    },
    /* 5 · capuz da noite cai sobre ela, com lua minguante atrás */
    as5: (s, t, c, hit) => {
      hit && hit();
      f3(2600, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.04, 0.18),
          u = mola3(clamp01(tm / 380)),
          o = Math.sin(tm / 210) * 3;
        comA(g, a, () => {
          em(g, x, y - 58, -0.35, u, u, () => {
            disc(g, 0, 0, 27, N7);
            disc(g, 0, 0, 24.6, p7[3]);
            disc(g, 9, -4, 22, N7);
            disc(g, -16, 5, 2.4, '#c8b8ea');
            disc(g, -14, -8, 1.8, '#c8b8ea');
          });
          for (const q of [-1, 1]) {
            const cai = eo(clamp01((tm - 120) / 460)),
              P0 = [
                [x + q * 2, y - 44],
                [x + q * 20, y - 34],
                [x + q * (25 + o * 0.4), y - 10],
                [x + q * (32 + o), y - 40 + 72 * cai],
              ];
            for (let i = 0; i < 4; i++)
              P0.push([x + q * (26 - i * 6 + o * 0.6), y - 40 + (72 + (i % 2 ? 9 : -4)) * cai]);
            P0.push([x + q * 12, y - 4], [x + q * 11, y - 26]);
            comA(g, 0.9, () => vulto(g, P0, 2.2));
          }
        });
        for (let i = 0; i < 7; i++) {
          const w = (tm / 1200 + i / 7) % 1,
            z = i * 2.4 + tm / 900;
          comA(g, a * Math.sin(w * Math.PI), () =>
            em(g, x + Math.cos(z) * 44, y + 26 - 84 * w, z, 1, 1, () => {
              poly(g, estrelaP(4, 7, 1.8), p7[3]);
            }),
          );
        }
        glow3(x, y - 50, 60, p7[1], 0.5 * a);
      });
    },
    /* 6 · afunda na sombra, corre pelo chão e sai do outro lado */
    as6: (s, t, c, hit, sk) => {
      const [x0, y0] = c.de || efeet(s),
        X = c.x,
        Y = c.y,
        [gx, gy] = c.chao || [x0, y0],
        R = (sk.rad || 1.6) * T;
      f3(
        420,
        (g, k) => {
          const u = eo(Math.min(1, k * 1.8)),
            v = clamp01(k * 1.8 - 0.6),
            f = 1 - k * k;
          comA(g, f, () => {
            const A1 = [],
              B1 = [],
              a = Math.atan2(Y - y0, X - x0);
            for (let i = 0; i <= 10; i++) {
              const q = v + ((u - v) * i) / 10,
                w = 11 * Math.sin((i / 10) * Math.PI) * (1 + 0.3 * Math.sin(i * 2));
              const px = x0 + (X - x0) * q,
                py = y0 + (Y - y0) * q;
              A1.push([px - Math.sin(a) * w, py + Math.cos(a) * w * 0.6]);
              B1.unshift([px + Math.sin(a) * w, py - Math.cos(a) * w * 0.6]);
            }
            vulto(g, [...A1, ...B1], 2.4);
          });
        },
        { ground: 1 },
      );
      for (const [px, py, d] of [
        [x0, y0, 0],
        [X, Y, 150],
      ]) {
        f3(
          520,
          (g, k) => {
            const u = Math.sin(Math.min(1, k * 1.3) * 2.4);
            comA(g, k > 0.7 ? (1 - k) / 0.3 : 1, () => {
              oval(g, px, py, 27 * u + 2, 12 * u + 1.4, p7[2]);
              oval(g, px, py, 27 * u, 12 * u, N7);
              if (u > 0.1)
                vulto(
                  g,
                  [
                    [px - 17 * u, py],
                    [px - 11, py - 40 * u],
                    [px - 5, py - 27 * u],
                    [px, py - 62 * u],
                    [px + 6, py - 30 * u],
                    [px + 12, py - 46 * u],
                    [px + 17 * u, py],
                  ],
                  2,
                );
            });
          },
          { delay: d },
        );
        treva(px, py - 14, 6, 17, { delay: d });
      }
      f3(
        sk.chao || 3000,
        (g, k, tm) => {
          const a = env(k, 0.05, 0.12),
            u = mola3(clamp01(tm / 320));
          comA(g, a, () => {
            oval(g, gx, gy, R * u + 3, R * 0.5 * u + 2, p7[1]);
            oval(g, gx, gy, R * u, R * 0.5 * u, N7);
            for (let i = 0; i < 3; i++) {
              const w = (tm / 1100 + i / 3) % 1;
              oval(g, gx, gy, R * w * u, R * 0.5 * w * u, p7[1], 2 * (1 - w));
            }
          });
        },
        { ground: 1 },
      );
      const L = Array.from({ length: 7 }, (_, i) => {
        const z = i * 2.4,
          d = R * 0.8 * Math.sqrt((i + 0.6) / 7);
        return [Math.cos(z) * d, Math.sin(z) * d * 0.5, 34 + 16 * hsh(i + 2), i * 45];
      }).sort((a, b) => a[1] - b[1]);
      f3(sk.chao || 3000, (g, k, tm) => {
        const a = env(k, 0.03, 0.12);
        for (const [dx, dy, h, d] of L) {
          const u = mola3(clamp01((tm - 60 - d) / 300));
          if (u > 0.05)
            comA(g, a, () =>
              em(g, gx + dx, gy + dy, 0, 1, 1, () => mao7(g, h * u, 1 + 0.16 * Math.sin(tm / 160 + d), tm + d * 9)),
            );
        }
      });
      hit && hit();
    },
    as6z: (s, t, c, hit) => {
      const a = Math.random() * TAU,
        X = c.x + Math.cos(a) * 26,
        Y = c.y + Math.sin(a) * 13;
      f3(300, (g, k) => {
        const u = Math.sin(k * Math.PI);
        if (u > 0.05) em(g, X, Y, 0, 1.4, 1.4, () => comA(g, u, () => mao7(g, 52 * u, 1.3 - 0.7 * k, k * 300)));
      });
      hit && setTimeout(hit, 90);
    },
    /* 7 · lua negra racha em gomos e eles caem na área */
    as7: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        V = 400,
        H = 118,
        n = 7;
      f3(V, (g, k, tm) => {
        const u = mola3(clamp01(tm / 200)),
          tr0 = k > 0.5 ? Math.sin(tm / 9) * 2.6 : 0,
          r = 36 * u;
        comA(g, 1, () => {
          glow3(x, y - H, 76, p7[2], 0.55);
          disc(g, x + tr0, y - H, r + 3, p7[2]);
          disc(g, x + tr0, y - H, r, N7);
          for (const [dx, dy, z] of [
            [-0.4, -0.3, 0.2],
            [0.3, 0.3, 0.26],
            [0.36, -0.42, 0.13],
            [-0.3, 0.42, 0.14],
          ])
            disc(g, x + tr0 + dx * r, y - H + dy * r, z * r, M7);
          if (k > 0.4)
            for (let i = 0; i < n; i++) {
              const z = (i / n) * TAU + 0.3,
                q = clamp01((k - 0.4) / 0.5);
              fio(
                g,
                [
                  [x + tr0, y - H],
                  [x + tr0 + Math.cos(z + 0.2) * r * 0.5 * q, y - H + Math.sin(z + 0.2) * r * 0.5 * q],
                  [x + tr0 + Math.cos(z) * r * q, y - H + Math.sin(z) * r * q],
                ],
                [
                  [4.6, p7[2]],
                  [2, '#fff'],
                ],
              );
            }
        });
        comA(g, k * 0.7, () => {
          oval(g, x, y, R * k, R * 0.5 * k, N7);
          oval(g, x, y, R, R * 0.5, p7[2], 2);
        });
      });
      setTimeout(() => {
        f3(260, (g, k) => clarao4(g, S7, x, y - H, 30, k));
        for (let i = 0; i < n; i++) {
          const z = (i / n) * TAU + 0.3,
            d = i ? R * (0.45 + 0.4 * hsh(i)) : 0,
            X = x + Math.cos(z) * d,
            Y = y + Math.sin(z) * d * 0.5,
            tq = 130 + i * 22;
          f3(tq, (g, k, tm) => {
            const px = x + Math.cos(z) * 22 + (X - x - Math.cos(z) * 22) * k,
              py = y - H + Math.sin(z) * 20 + (Y - 6 - y + H - Math.sin(z) * 20) * k * k;
            fio(
              g,
              [
                [px, py - 12],
                [px - (X - x) * 0.3, py - 52],
              ],
              [
                [9, p7[1], 0.5],
                [3, p7[2]],
              ],
            );
            em(g, px, py, z + tm / 60, 1, 1, () =>
              vulto(
                g,
                [
                  [-13, -7],
                  [2, -15],
                  [14, -3],
                  [7, 12],
                  [-9, 10],
                ],
                2.4,
              ),
            );
          });
          setTimeout(() => {
            onda(X, Y, 30, S7, { w: 6, life: 320 });
            f3(620, (g, k) => {
              const u = mola3(k * 3) * (k > 0.6 ? (1 - k) / 0.4 : 1);
              for (let j = -1; j < 2; j++)
                if (u > 0.05)
                  vulto(
                    g,
                    [
                      [X + j * 10 - 6, Y + 2],
                      [X + j * 15, Y - (30 - Math.abs(j) * 11) * u],
                      [X + j * 10 + 6, Y + 2],
                    ],
                    1.8,
                  );
            });
            if (s === P) shake(2);
          }, tq);
        }
        setTimeout(() => {
          treva(x, y, 9, R * 0.8);
          hit && hit();
        }, 170);
      }, V);
    },
    /* 8 · a ceifadora surge atrás do alvo e passa a foice */
    as8: (s, t, c, hit) => {
      arcoE(s, t, S7, { t: 80, w: 1.1 });
      const r = rumo(s, t),
        d = Math.cos(r.a) < 0 ? -1 : 1;
      f3(900, (g, k, tm) => {
        const [X, Y] = ecen(t),
          a = env(k, 0.16, 0.3),
          sw = eio(clamp01((tm - 260) / 190)),
          fl = Math.sin(tm / 170) * 3,
          bx = X + d * 21,
          by = Y - 32 + fl;
        comA(g, a, () => {
          em(g, bx, by, 0, -d, 1, () => {
            vulto(
              g,
              [
                [0, -47],
                [15, -35],
                [17, -17],
                [29, 4],
                [31, 38],
                [22, 29],
                [15, 46],
                [6, 31],
                [-3, 48],
                [-11, 30],
                [-20, 41],
                [-24, 6],
                [-14, -16],
                [-14, -34],
              ],
              2.8,
            );
            disc(g, 1, -27, 10.4, M7);
            olhos(g, 1, -26, 7.4);
          });
          em(g, bx - d * 6, by + 3, 0, -d, 1, () =>
            em(g, 0, 0, -1.5 + sw * 2.7, 1, 1, () => {
              g.scale(-1, 1);
              fio(
                g,
                [
                  [-6, 48],
                  [0, 0],
                  [6, -56],
                ],
                [
                  [8, p7[2]],
                  [5, N7],
                ],
              );
              vulto(
                g,
                [
                  [5, -60],
                  [-22, -67],
                  [-52, -52],
                  [-70, -22],
                  [-45, -41],
                  [-19, -49],
                  [4, -47],
                ],
                2.4,
                p7[3],
              );
              fio(
                g,
                [
                  [-66, -27],
                  [-46, -43],
                  [-19, -51],
                  [3, -49],
                ],
                [[2, RU]],
              );
            }),
          );
        });
      });
      treva(r.X + d * 20, r.Y + 8, 8, 20);
      setTimeout(() => {
        const [X, Y] = ecen(t);
        f3(360, (g, k) => {
          const u = eo(Math.min(1, k * 2.8)),
            Q1 = [],
            Q2 = [];
          for (let i = 0; i <= 16; i++) {
            const q = i / 16,
              z = -2.5 + q * 3.7 * u,
              w = 13 * Math.sin(q * Math.PI) * (1 - k);
            Q1.push([Math.cos(z) * (46 + w), Math.sin(z) * (46 + w) * 0.62]);
            Q2.unshift([Math.cos(z) * (46 - w), Math.sin(z) * (46 - w) * 0.62]);
          }
          em(g, X, Y, 0.2 * d, d, 1, () => {
            if (k < 0.92) {
              vulto(g, [...Q1, ...Q2], 2.4);
              fio(g, Q1.slice(2, -2), [[2.4, RU, 1 - k]]);
            }
          });
        });
        risco(X, Y, 9, 'sangue', { ang: d > 0 ? 0 : Math.PI, ab: 0.9, v: 210 });
        if (s === P) shake(4);
        hit && hit();
      }, 370);
    },
    /* 9 · a sombra do alvo levanta, vira grade e fecha nele */
    as9: (s, t, c, hit, sk) =>
      tiro7(s, t, { t: 90, L: 38 }, (X0, Y0) => {
        const dur = sk.preso || 2000;
        f3(
          dur,
          (g, k, tm) => {
            const [X, Y] = efeet(t);
            if (t.hp <= 0) return;
            const a = env(k, 0.02, 0.14);
            comA(g, a, () => {
              oval(g, X, Y, 36, 16, p7[1]);
              oval(g, X, Y, 33, 14, N7);
            });
          },
          { ground: 1 },
        );
        f3(dur, (g, k, tm) => {
          const [X, Y] = efeet(t);
          if (t.hp <= 0) return;
          const a = env(k, 0.02, 0.14),
            u = mola3(clamp01(tm / 260)),
            fe = eio(clamp01((tm - 140) / 200)),
            n = 9;
          comA(g, a, () => {
            const L = Array.from({ length: n }, (_, i) => (i / n) * TAU + 0.17).sort(
              (p, q) => Math.sin(p) - Math.sin(q),
            );
            for (const z of L) {
              const bx = X + Math.cos(z) * 31,
                by = Y + Math.sin(z) * 13,
                h = 74 * u,
                tx = X + Math.cos(z) * (31 - 20 * fe),
                ty = Y - h + Math.sin(z) * 6;
              comA(g, Math.sin(z) > 0 ? 1 : 0.7, () => {
                g.lineCap = 'round';
                for (const [w, c1] of [
                  [9, p7[2]],
                  [5.4, N7],
                ]) {
                  g.strokeStyle = c1;
                  g.lineWidth = w;
                  g.beginPath();
                  g.moveTo(bx, by);
                  g.quadraticCurveTo(bx + Math.sin(tm / 130 + z) * 3, by - h * 0.7, tx, ty);
                  g.stroke();
                }
              });
            }
            if (fe > 0.5) {
              vulto(
                g,
                [
                  [X - 13, Y - 71],
                  [X - 9, Y - 89],
                  [X - 4, Y - 79],
                  [X, Y - 95],
                  [X + 4, Y - 79],
                  [X + 9, Y - 89],
                  [X + 13, Y - 71],
                ],
                2.2,
              );
              for (const q of [0.34, 0.66]) {
                const Q0 = [];
                for (let i = 0; i <= 14; i++) {
                  const z = (i / 14) * Math.PI;
                  Q0.push([X + Math.cos(z) * 32, Y - 74 * q + Math.sin(z) * 13]);
                }
                for (let i = 1; i < 14; i += 2)
                  em(g, ...Q0[i], 0, 1, 0.7, () => {
                    g.strokeStyle = p7[2];
                    g.lineWidth = 5;
                    g.beginPath();
                    g.arc(0, 0, 4.6, 0, TAU);
                    g.stroke();
                    g.strokeStyle = N7;
                    g.lineWidth = 2.6;
                    g.stroke();
                  });
              }
              olhos(g, X, Y - 80, 5, 0.6 + 0.4 * Math.sin(tm / 160));
            }
          });
        });
        treva(X0, Y0 + 10, 7, 24);
        if (s === P) shake(3);
        hit && hit();
      }),
    /* 10 · NOITE ETERNA: o céu apaga, o olho abre, chovem lanças e tudo implode */
    as10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        eu = s === P || t === P,
        V = 900,
        H = 168;
      arcoE(s, { x: x / T, y: y / T, hp: 1 }, S7, { t: 120, w: 1.5, carga: 1 });
      f3(
        V + 620,
        (g, k, tm) => {
          const u = eo(clamp01(tm / 300)),
            f = tm > V ? 1 - (tm - V) / 620 : 1;
          if (eu)
            comA(g, 0.66 * u * f, () => {
              g.fillStyle = '#05020c';
              g.fillRect(x - 2400, y - 1800, 4800, 3600);
            });
          comA(g, u * f, () => {
            for (const [m, c1] of [
              [1.08, p7[1]],
              [1.03, p7[2]],
              [1, '#030108'],
            ])
              oval(g, x, y, R * m * u, R * 0.5 * m * u, c1);
            em(g, x, y, 0, 1, 0.5, () => {
              for (let i = 0; i < 12; i++)
                em(g, 0, 0, (i / 12) * TAU + tm / 1900, 1, 1, () => {
                  poly(
                    g,
                    [
                      [R * 0.97 * u, -9],
                      [R * 0.76 * u, 0],
                      [R * 0.97 * u, 9],
                    ],
                    p7[2],
                  );
                });
              g.strokeStyle = p7[1];
              g.lineWidth = 4;
              g.beginPath();
              g.arc(0, 0, R * 0.6 * u, 0, TAU);
              g.stroke();
            });
          });
        },
        { ground: 1 },
      );
      f3(V + 200, (g, k, tm) => {
        const ab = eio(clamp01((tm - 170) / 260)) * (tm > V ? Math.max(0, 1 - (tm - V) / 130) : 1),
          u = eo(clamp01(tm / 260)),
          W = R * 0.98 * u,
          Y = y - H,
          f = tm > V ? 1 - (tm - V) / 200 : 1;
        comA(g, f, () => {
          glow3(x, Y, W * 1.5, p7[1], 0.6);
          const nuv = (m, c1) => {
            for (let i = 0; i < 13; i++) {
              const q = (i / 12) * 2 - 1;
              disc(
                g,
                x + q * W * 1.12 + Math.sin(tm / 300 + i) * 4,
                Y - (1 - q * q) * 22 + (i % 2 ? 7 : -6),
                (15 + 12 * (1 - q * q)) * u * m,
                c1,
              );
              disc(g, x + q * W * 1.08, Y + (1 - q * q) * 21, (12 + 9 * (1 - q * q)) * u * m, c1);
            }
          };
          nuv(1.18, p7[1]);
          nuv(1, '#030108');
          if (ab > 0.02) {
            const f1 = m => {
              g.beginPath();
              g.moveTo(x - W * 0.8 * m, Y);
              g.quadraticCurveTo(x, Y - 62 * ab * m, x + W * 0.8 * m, Y);
              g.quadraticCurveTo(x, Y + 54 * ab * m, x - W * 0.8 * m, Y);
              g.closePath();
            };
            g.fillStyle = p7[3];
            f1(1.06);
            g.fill();
            g.fillStyle = '#1c0410';
            f1(1);
            g.fill();
            g.save();
            f1(1);
            g.clip();
            const px = x + Math.sin(tm / 210) * 6;
            for (const [r, c1] of [
              [34, '#5a0a20'],
              [30, '#c8183c'],
              [22, RU],
              [13, '#ffb0b8'],
            ])
              disc(g, px, Y, r, c1);
            for (let i = 0; i < 18; i++) {
              const z = (i / 18) * TAU;
              fio(
                g,
                [
                  [px + Math.cos(z) * 11, Y + Math.sin(z) * 11],
                  [px + Math.cos(z) * 29, Y + Math.sin(z) * 29],
                ],
                [[1.8, '#5a0a20']],
              );
            }
            g.fillStyle = '#030108';
            g.beginPath();
            g.ellipse(px, Y, 5.4, 25, 0, 0, TAU);
            g.fill();
            disc(g, px - 10, Y - 9, 4, '#fff');
            g.restore();
            for (let i = -3; i <= 3; i++)
              if (i)
                vulto(
                  g,
                  [
                    [x + i * W * 0.2 - 4, Y - 26 * ab * (1 - Math.abs(i) * 0.16)],
                    [x + i * W * 0.23, Y - (44 - Math.abs(i) * 5) * ab],
                    [x + i * W * 0.2 + 4, Y - 26 * ab * (1 - Math.abs(i) * 0.16)],
                  ],
                  1.6,
                );
          }
        });
      });
      const n = 20;
      for (let i = 0; i < n; i++) {
        const z = i * 2.4,
          d = R * 0.92 * Math.sqrt((i + 0.5) / n),
          X = x + Math.cos(z) * d,
          Y = y + Math.sin(z) * d * 0.5,
          d0 = 420 + i * 21;
        f3(
          V + 330 - d0,
          (g, k, tm) => {
            const u = clamp01(tm / 110),
              Y1 = Y - 34 - (H - 20) * (1 - u * u),
              f = tm > V + 180 - d0 ? clamp01(1 - (tm - V - 180 + d0) / 150) : 1;
            comA(g, f, () => {
              if (u < 1)
                fio(
                  g,
                  [
                    [X, Y1 - 40],
                    [X, Y1 - 96],
                  ],
                  [
                    [7, p7[1], 0.6],
                    [2, p7[2]],
                  ],
                );
              em(g, X, Y1, 1.57 + (hsh(i) - 0.5) * 0.24, 1, 1, () => {
                vulto(
                  g,
                  [
                    [36, 0],
                    [16, -7],
                    [20, 0],
                    [16, 7],
                  ],
                  2,
                );
                fio(
                  g,
                  [
                    [-42, 0],
                    [18, 0],
                  ],
                  [
                    [7, p7[2]],
                    [3.8, '#030108'],
                  ],
                );
                fio(
                  g,
                  [
                    [-34, 0],
                    [10, 0],
                  ],
                  [[1.2, RU, 0.8]],
                );
              });
            });
          },
          { delay: d0 },
        );
        if (i % 3 === 0)
          setTimeout(() => {
            onda(X, Y, 24, S7, { w: 5, life: 260 });
            if (eu) shake(2.5);
          }, d0 + 110);
      }
      setTimeout(() => {
        hit && hit();
        if (eu) shake(18);
        f3(280, (g, k) => {
          const r = R * 1.1 * (1 - eo(k));
          g.strokeStyle = '#fff';
          g.lineWidth = 7 * (1 - k);
          g.beginPath();
          g.ellipse(x, y, r, r * 0.5, 0, 0, TAU);
          g.stroke();
        });
        setTimeout(() => {
          f3(620, (g, k) => {
            const e = eo(k),
              m = 22;
            comA(g, 1 - k * k, () => {
              const A1 = [],
                r1 = R * (0.3 + 1.05 * e);
              for (let i = 0; i < m * 2; i++) {
                const z = (i / m) * Math.PI,
                  r = i % 2 ? r1 * 0.62 : r1 * (0.9 + 0.25 * hsh(i));
                A1.push([x + Math.cos(z) * r, y - 12 + Math.sin(z) * r * 0.6]);
              }
              vulto(g, A1, 5 * (1 - k) + 1, '#fff');
              const r2 = R * 0.4 * (1 - k);
              disc(g, x, y - 12, r2 + 4, p7[2]);
              disc(g, x, y - 12, r2, '#fff');
            });
          });
          for (let i = 0; i < 3; i++) onda(x, y, R * (1.05 + i * 0.25), S7, { delay: i * 80, w: 15, life: 640 });
          for (let i = 0; i < 9; i++) {
            const z = (i / 9) * TAU;
            f3(1000, (g, k, tm) =>
              comA(g, k > 0.6 ? (1 - k) / 0.4 : 1, () =>
                em(
                  g,
                  x + Math.cos(z) * R * 1.7 * eo(k),
                  y - 20 + Math.sin(z) * R * eo(k) - 60 * k,
                  Math.sin(z) * 0.4 * (Math.cos(z) < 0 ? -1 : 1),
                  Math.cos(z) < 0 ? -1 : 1,
                  1,
                  () => corvo7(g, 14, Math.sin(tm / 40 + i)),
                ),
              ),
            );
          }
          treva(x, y, 14, R, { z: 1.6, life: 1200, up: 60 });
          eCrack(x, y, R, S7, { life: 1800 });
          if (eu) shake(9);
        }, 170);
      }, V);
    },
  });
}
