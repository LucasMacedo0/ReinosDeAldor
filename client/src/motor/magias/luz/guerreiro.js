import './arqueira-sombria.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { flash, shake, ecen, efeet, rnd } from '../../efeitos/particulas.js';
import { TAU, glow3, clamp01, eo, ei, f3, poly, hsh, ePuffs, PAL3 } from '../../efeitos/pecas.js';
import { EST, SPG } from '../receitas.js';
import { anelF } from '../arqueira/base.js';
import { comA, em, soma, mola3, env, fio, estrelaP, rumo, nucleo, eio, bz } from '../desenho/base.js';
import {
  brasas78,
  trinca78,
  racha78,
  aneis78,
  estouro78,
  golpe78,
  penumbra78,
  sombra78,
  cortes78,
  risca78,
} from '../../efeitos/luz-golpes.js';
import {
  lamina80,
  prep78,
  pilares80,
  pilar80,
  selo80,
  plasma80,
  fita80,
  domo80,
  nevoa80,
  espada80,
  tiro80,
  classe80,
} from '../../efeitos/luz-formas.js';
/* MESTRE DE ARMAS e GLADIADOR v80 — feitos de luz, como a Ruína.
   Mestre: prata fria, cortes finos e rápidos que aparecem depois do golpe; vermelho só no sangue.
   Gladiador: ouro e areia, golpes largos e pesados. Números iguais aos de antes. */
PAL3.mestre = ['#101c34', '#4f86d8', '#c4e0ff', '#ffffff'];
PAL3.rubro = ['#28030c', '#d81838', '#ff6a84', '#ffe8ec'];
PAL3.arena = ['#341804', '#e08818', '#ffd15a', '#fffbe2'];
for (const k of ['mestre', 'rubro', 'arena']) {
  SPG[k] = 'estrela';
  EST[k] = 'luz';
}
{
  const M = 'mestre',
    R0 = 'rubro',
    A = 'arena',
    pm = PAL3.mestre,
    pa = PAL3.arena,
    eu = (s, t) => s === P || t === P;
  const gotas = (x, y, n, a, v = 170) => brasas78(x, y, n, R0, { ang: a, ab: 0.6, v, g: 260, s: 1.2, life: 620 });
  const po = (x, y, n, r, o = {}) => {
    ePuffs(x, y, n, r, '#6a4c22', '#e0be84', { up: 18, ...o });
    brasas78(x, y, n, A, { r, v: 90, g: -40 });
  };
  classe80(
    'armas',
    'gm',
    {
      /* 1 · Fio de Luz: um risco quase invisível; a ferida abre depois */
      gm1: (s, t, c, hit) => {
        const r = rumo(s, t),
          a = r.a + (Math.random() < 0.5 ? 1 : -1) * rnd(0.5, 1);
        risca78(r.X, r.Y - 2, a, 58, M, { esc: 0, w: 17, ab: 40, life: 230 });
        f3(90, (g, k) =>
          soma(g, () =>
            comA(g, 1 - k, () =>
              fio(
                g,
                [
                  [r.x, r.y],
                  [r.X, r.Y],
                ],
                [
                  [9 * (1 - k), pm[1], 0.5],
                  [2, '#fff'],
                ],
              ),
            ),
          ),
        );
        setTimeout(() => {
          const [X, Y] = ecen(t);
          hit && hit();
          risca78(X, Y - 2, a, 34, R0, { esc: 0, w: 15, life: 260 });
          gotas(X, Y, 8, a + 1.57);
        }, 110);
      },
      /* 2 · Espada Viva: a lâmina de luz voa, atravessa e volta sozinha */
      gm2: (s, t, c, hit) => {
        tiro80(
          s,
          t,
          M,
          {
            spd: 0.85,
            w: 22,
            acel: 1,
            des: (g, x, y, a) => espada80(g, x + Math.cos(a) * 22, y + Math.sin(a) * 22, a, 84, M, { ponta: 1 }),
          },
          (X, Y, a) => {
            estouro78(X, Y, 44, M, { n: 20 });
            gotas(X, Y, 7, a);
            hit && hit();
            const L = [],
              x1 = X + Math.cos(a) * 62,
              y1 = Y + Math.sin(a) * 62;
            f3(
              420,
              (g, k, tm) => {
                const h = ecen(s),
                  p = bz([x1, y1], [(x1 + h[0]) / 2 - Math.sin(a) * 74, (y1 + h[1]) / 2 + Math.cos(a) * 74], h, eio(k));
                L.push(p);
                if (L.length > 10) L.shift();
                fita80(g, L, 15, M, 1 - k * 0.4);
                espada80(g, ...p, tm / 38, 66, M, { a: 1 - ei(k) * 0.7 });
              },
              { delay: 40 },
            );
          },
        );
      },
      /* 3 · Corte Gêmeo: duas luas espelhadas que se cruzam */
      gm3: (s, t, c, hit) => {
        const r = rumo(s, t);
        [1, -1].forEach((q, i) =>
          setTimeout(() => {
            const [X, Y] = ecen(t);
            golpe78(X - Math.cos(r.a) * 10, Y - 3, 60, r.a - 1.9 * q, M, { esc: 0, dir: q, life: 300, luz: 0.7 });
            if (i) {
              estouro78(X, Y, 36, M, { n: 16, life: 280, delay: 50 });
              gotas(X, Y, 9, r.a);
            }
          }, i * 80),
        );
        setTimeout(() => hit && hit(), 80);
      },
      /* 4 · Guarda Perfeita: a espada risca um globo de prata que não deixa nada passar */
      gm4: (s, t, c, hit) => {
        hit && hit();
        sombra78(...ecen(s), 76, 900, 0.5);
        aneis78(...efeet(s), 50, M, 2, 4);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 300));
          domo80(g, x, y - 2, 46 * u, M, a * 0.75, tm * 1.7, { arcos: 7 });
          const F = cortes78(M, 0);
          soma(g, () => {
            for (let i = 0; i < 2; i++) {
              const z = tm / 210 + i * Math.PI;
              comA(g, a * 0.55, () =>
                em(g, x, y + (i ? 12 : -12), 0, 1, 0.42, () =>
                  em(g, 0, 0, z, 0.42 * u, 0.42 * u, () => g.drawImage(F[4], -128, -128)),
                ),
              );
            }
          });
        });
      },
      /* 5 · Saque Relâmpago: um clarão atravessa a linha inteira */
      gm5: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          D = Math.hypot(ex - sx, ey - sy),
          mx = (sx + ex) / 2,
          my = (sy + ey) / 2;
        f3(300, (g, k) => {
          const u = eo(Math.min(1, k * 4)),
            f = 1 - k;
          fita80(
            g,
            Array.from({ length: 12 }, (_, i) => [sx + ((ex - sx) * u * i) / 11, sy + ((ey - sy) * u * i) / 11]),
            46 * f,
            M,
            f,
          );
        });
        setTimeout(() => {
          risca78(mx, my, a, D * 0.62, M, { esc: 0, w: 40, ab: 45, life: 340 });
          for (let i = 1; i < 6; i++) {
            const x = sx + ((ex - sx) * i) / 5.5,
              y = sy + ((ey - sy) * i) / 5.5;
            risca78(x, y, a + (i % 2 ? 1.1 : -1.1), 26, M, { esc: 0, w: 13, delay: 90 + i * 28, life: 220 });
          }
          estouro78(ex, ey, 46, M, { n: 18, delay: 60 });
          gotas(ex, ey, 10, a);
          if (s === P) shake(3);
          hit && hit();
        }, 80);
      },
      /* 6 · Silêncio: o mundo para, um risco, e só então o sangue */
      gm6: (s, t, c, hit) => {
        const r = rumo(s, t),
          [X0, Y0] = ecen(t),
          me = eu(s, t);
        if (me) penumbra78(X0, Y0, 640, 0.62, '#05080f');
        f3(330, (g, k) => {
          const [X, Y] = ecen(t);
          soma(g, () =>
            comA(g, Math.sin(k * Math.PI), () => {
              fio(
                g,
                [
                  [X - 130, Y - 6],
                  [X + 130, Y - 6],
                ],
                [[1.6, '#fff']],
              );
              nucleo(g, M, X + 130 * (k * 2 - 1), Y - 6, 13, 0.9);
            }),
          );
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          risca78(X, Y - 6, 0.02, 128, M, { esc: 0, w: 46, ab: 40, life: 420 });
          hit && hit();
          setTimeout(() => {
            risca78(X, Y - 6, 0.02, 70, R0, { esc: 0, w: 34, life: 380 });
            gotas(X, Y - 6, 24, -1.57, 300);
            estouro78(X, Y - 6, 58, R0, { n: 26 });
            if (s === P) shake(7);
          }, 130);
        }, 320);
      },
      /* 7 · Foco do Mestre: a lâmina de luz de pé na frente dele e o ar cheio de fios */
      gm7: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 56, M, 3, 4);
        sombra78(...ecen(s), 80, 1600, 0.5);
        f3(2000, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.07, 0.2),
            u = eo(clamp01(tm / 260));
          pilar80(g, x, y + 24, 30, 132 * u, M, a * 0.6);
          espada80(g, x, y + 4 + 18 * u, -1.571, 112, M, { a, luz: 0.6 + 0.3 * Math.sin(tm / 90) });
          soma(g, () => {
            for (let i = 0; i < 12; i++) {
              const w = (tm / 700 + i / 12) % 1,
                z = i * 2.4,
                X = x + Math.cos(z) * (24 + 22 * hsh(i)),
                Y = y + 30 - 96 * w;
              comA(g, a * Math.sin(w * Math.PI), () =>
                fio(
                  g,
                  [
                    [X, Y + 17],
                    [X, Y],
                  ],
                  [
                    [3.4, pm[1], 0.5],
                    [1.2, '#fff'],
                  ],
                ),
              );
            }
          });
        });
      },
      /* 8 · Cinco Luas: cinco cortes em estrela e o estouro no meio */
      gm8: (s, t, c, hit) => {
        for (let i = 0; i < 5; i++)
          setTimeout(() => {
            const [X, Y] = ecen(t),
              z = -1.57 + i * 2.513;
            golpe78(X, Y - 2, 46 + i * 6, z - 1.8, M, { esc: 0, life: 270, dir: i % 2 ? -1 : 1, luz: 0.65 });
            risca78(X, Y - 2, z, 60, M, { esc: 0, w: 17, life: 420 - i * 40 });
            if (i === 4) {
              estouro78(X, Y, 62, M, { n: 28, delay: 40 });
              gotas(X, Y, 16, -1.57, 230);
              aneis78(X, Y + 16, 56, M, 1);
              if (s === P) shake(5);
            }
          }, i * 75);
        setTimeout(() => hit && hit(), 90);
      },
      /* 9 · Voo das Lâminas: uma espada de luz se arma atrás dele e parte para cada alvo */
      gm9: (s, t, c, hit) => {
        const [hx, hy] = ecen(s),
          z = rnd(-2.5, -0.6),
          x0 = hx + Math.cos(z) * 52,
          y0 = hy - 8 + Math.sin(z) * 46,
          L = [];
        f3(200, (g, k) => {
          const [X, Y] = ecen(t);
          espada80(g, x0, y0, Math.atan2(Y - y0, X - x0) - (1 - eo(k)) * 2, 74 * eo(k), M, { a: k, tipo: 'adaga' });
          glow3(x0, y0, 34, pm[1], 0.5 * k);
        });
        f3(
          150,
          (g, k) => {
            const [X, Y] = ecen(t),
              x = x0 + (X - x0) * k * k,
              y = y0 + (Y - y0) * k * k;
            L.push([x, y]);
            if (L.length > 9) L.shift();
            fita80(g, L, 17, M);
            espada80(g, x, y, Math.atan2(Y - y0, X - x0), 74, M, { ponta: 1, tipo: 'adaga' });
          },
          { delay: 200 },
        );
        setTimeout(() => {
          const [X, Y] = ecen(t),
            a = Math.atan2(Y - y0, X - x0);
          estouro78(X, Y, 32, M, { n: 14, life: 300 });
          risca78(X, Y, a, 40, M, { esc: 0, w: 15, life: 260 });
          gotas(X, Y, 5, a);
          hit && hit();
        }, 350);
      },
      /* 10 · MIL CORTES: some, o ar se enche de riscos, e no estalar da bainha tudo se parte */
      gm10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 860;
        if (me) penumbra78(x, y, V + 900, 0.78, '#04070f');
        f3(V, (g, k, tm) => selo80(g, x, y, R * eo(Math.min(1, k * 3)), M, Math.min(1, k * 5) * 0.9, tm, 5), {
          ground: 1,
        });
        for (let i = 0; i < 30; i++)
          setTimeout(
            () => {
              const z = Math.random() * TAU,
                d = Math.sqrt(Math.random()) * R * 0.8;
              if (i % 3)
                risca78(x + Math.cos(z) * d, y - 20 + Math.sin(z) * d * 0.6, rnd(-1.5, 1.5), rnd(60, 130), M, {
                  esc: 0,
                  w: rnd(12, 26),
                  ab: 40,
                  life: 300,
                });
              else
                golpe78(x + Math.cos(z) * d * 0.5, y - 20 + Math.sin(z) * d * 0.3, rnd(56, 96), rnd(0, 6), M, {
                  esc: 0,
                  life: 260,
                  flat: rnd(0.5, 0.9),
                  dir: i % 2 ? 1 : -1,
                  luz: 0.6,
                });
              if (me && i % 5 === 0) shake(2.5);
            },
            90 + i * 22,
          );
        setTimeout(() => {
          f3(130, (g, k) =>
            soma(g, () => {
              const q = Math.sin(k * Math.PI);
              comA(g, q, () => {
                fio(
                  g,
                  [
                    [x - R * 1.9, y - 22],
                    [x + R * 1.9, y - 22],
                  ],
                  [
                    [7, pm[1], 0.5],
                    [2, '#fff'],
                  ],
                );
                nucleo(g, M, x, y - 22, 46, 1);
              });
            }),
          );
        }, V - 110);
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(18);
            flash('#dcecff', 0.34);
          }
          for (const a of [-0.42, 0.42, 1.571]) risca78(x, y - 22, a, R * 1.9, M, { esc: 0, w: 84, ab: 45, life: 620 });
          estouro78(x, y - 18, 140, M, { n: 46, life: 540 });
          pilares80(x, y + 6, 54, 260, M, { life: 640 });
          aneis78(x, y, R * 1.35, M, 3, 10);
          brasas78(x, y - 14, 50, M, { r: R * 0.6, v: 360, life: 1100, g: 120, s: 1.3 });
          gotas(x, y - 14, 34, -1.57, 380);
          for (let i = 0; i < 6; i++) racha78(trinca78(x, y, (i / 6) * TAU, R * 1.1, 8), 6, M, { h: 70, life: 1500 });
        }, V + 30);
      },
    },
    [...prep78(M, 0), ...prep78(R0, 0).slice(12), () => lamina80(M), () => lamina80(M, 'adaga')],
  );

  classe80(
    'gladiador',
    'gg',
    {
      /* 1 · Volta de Ouro: um giro completo, largo e baixo */
      gg1: (s, t, c, hit, sk) => {
        const R = sk.rad * T,
          z = Math.random() * 6,
          [x, y] = ecen(s);
        golpe78(x, y + 6, R * 1.12, z, A, { esc: 0, flat: 0.58, life: 330, luz: 0.6 });
        golpe78(x, y + 6, R * 1.04, z + 3.1, A, { esc: 0, flat: 0.58, life: 330, delay: 45, luz: 0.6 });
        ePuffs(x, y + 20, 4, R * 0.7, '#6a4c22', '#e0be84', { up: 9, life: 460 });
        setTimeout(() => {
          brasas78(x, y + 8, 8, A, { r: R * 0.7, v: 120, flat: 0.4 });
          hit && hit();
        }, 100);
      },
      /* 2 · Entrada Triunfal: vira um cometa de ouro e a chegada levanta a arena */
      gg2: (s, t, c, hit) => {
        const [x0, y0] = (c && c.de) || ecen(s),
          [X, Y] = ecen(t),
          a = Math.atan2(Y - y0, X - x0),
          V = 220,
          L = [];
        f3(V + 90, (g, k, tm) => {
          const u = Math.min(1, tm / V),
            e = u * u * 0.5 + u * 0.5,
            x = x0 + (X - x0) * e,
            y = y0 + (Y - y0) * e;
          L.push([x, y]);
          if (L.length > 14) L.shift();
          const f = tm > V ? 1 - (tm - V) / 90 : 1;
          fita80(g, L, 74, A, f);
          soma(g, () =>
            comA(g, f, () =>
              em(g, x, y, a, 1, 1, () => {
                for (const [q, c1, al] of [
                  [1, pa[1], 0.5],
                  [0.7, pa[2], 0.7],
                  [0.4, pa[3], 1],
                ])
                  comA(g, al, () => {
                    g.fillStyle = c1;
                    g.beginPath();
                    g.moveTo(38 * q, 0);
                    g.quadraticCurveTo(12, -40 * q, -54, -30 * q);
                    g.quadraticCurveTo(-12, 0, -54, 30 * q);
                    g.quadraticCurveTo(12, 40 * q, 38 * q, 0);
                    g.fill();
                  });
              }),
            ),
          );
          glow3(x, y, 76, pa[1], 0.7 * f);
        });
        for (let i = 0; i < 4; i++)
          setTimeout(
            () => {
              const u = i / 4;
              ePuffs(x0 + (X - x0) * u, y0 + 20 + (Y - y0) * u, 3, 14, '#6a4c22', '#e0be84', { up: 10, life: 520 });
            },
            (V * i) / 4,
          );
        setTimeout(() => {
          estouro78(X, Y, 66, A);
          aneis78(X, Y + 16, 66, A, 2, 6);
          po(X, Y + 16, 9, 34);
          for (let i = 0; i < 5; i++) racha78(trinca78(X, Y + 16, i * 1.257 + 0.3, 56, 6), 5, A, { h: 40, life: 900 });
          if (s === P) shake(6);
          hit && hit();
        }, V);
      },
      /* 3 · Lança do Sol */
      gg3: (s, t, c, hit) => {
        const r = rumo(s, t);
        f3(110, (g, k) => {
          espada80(g, r.x - Math.cos(r.a) * 26 * k, r.y - 8 - Math.sin(r.a) * 26 * k, r.a, 116, A, {
            tipo: 'lanca',
            a: k,
          });
        });
        setTimeout(
          () =>
            tiro80(
              s,
              t,
              A,
              {
                spd: 0.95,
                w: 30,
                cauda: 14,
                des: (g, x, y, a) =>
                  espada80(g, x + Math.cos(a) * 30, y + Math.sin(a) * 30, a, 128, A, {
                    tipo: 'lanca',
                    ponta: 1,
                    luz: 0.8,
                  }),
              },
              (X, Y, a) => {
                for (let i = 0; i < 3; i++)
                  anelF(X + Math.cos(a) * i * 16, Y + Math.sin(a) * i * 16, a, A, 34 - i * 6, i * 40);
                estouro78(X, Y, 62, A, { n: 28 });
                pilares80(X, Y + 16, 20, 120, A, { life: 380 });
                brasas78(X, Y, 16, A, { ang: a, ab: 0.7, v: 260 });
                if (s === P) shake(5);
                hit && hit();
              },
            ),
          90,
        );
      },
      /* 4 · Tempestade de Areia: um sopro de areia acesa que cega */
      gg4: (s, t, c, hit) => {
        const r = rumo(s, t);
        for (let j = 0; j < 3; j++)
          f3(
            520,
            (g, k) => {
              g.imageSmoothingEnabled = true;
              for (let i = 0; i < 9; i++) {
                const u = clamp01(k * 1.5 - i * 0.05),
                  a = r.a + (hsh(i + j * 9) - 0.5) * 0.95,
                  d = 14 + (r.D + 46) * eo(u),
                  z = 12 + 30 * u;
                comA(g, Math.sin(Math.min(1, u) * Math.PI) * 0.62, () =>
                  em(g, r.x + Math.cos(a) * d, r.y + Math.sin(a) * d, i + k * 2, 1, 1, () => {
                    g.drawImage(nevoa80(A, i % 3, 0), -z, -z, z * 2, z * 2);
                  }),
                );
              }
            },
            { delay: j * 45 },
          );
        brasas78(r.x, r.y, 30, A, { ang: r.a, ab: 0.5, v: 330, g: 30, s: 0.8, life: 620 });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          po(X, Y, 6, 20);
          f3(1300, (g, k, tm) => {
            const [x, y] = ecen(t);
            if (t.hp <= 0) return;
            soma(g, () => {
              for (let i = 0; i < 9; i++) {
                const z = tm / 200 + i * 0.7;
                comA(g, (1 - k) * 0.9, () =>
                  fio(
                    g,
                    [
                      [x + Math.cos(z) * 23, y - 19 + Math.sin(z) * 7],
                      [x + Math.cos(z - 0.4) * 23, y - 19 + Math.sin(z - 0.4) * 7],
                    ],
                    [
                      [4, pa[1], 0.5],
                      [1.5, pa[3]],
                    ],
                  ),
                );
              }
            });
          });
          hit && hit();
        }, 170);
      },
      /* 5 · Passo do Colosso: um pisão e a arena inteira afunda em anéis de luz */
      gg5: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        pilares80(x, y + 4, 26, 150, A, { life: 260 });
        setTimeout(() => {
          for (let j = 0; j < 3; j++)
            f3(
              520,
              (g, k) => {
                const e = eo(k),
                  r = R * (0.45 + j * 0.3) * (0.55 + 0.5 * e);
                soma(g, () => {
                  for (let i = 0; i < 26; i++) {
                    const z = (i / 26) * TAU + j,
                      h = (34 + 26 * hsh(i + j * 7)) * Math.sin(Math.min(1, k * 1.3) * Math.PI),
                      X = x + Math.cos(z) * r,
                      Y = y + Math.sin(z) * r * 0.5,
                      q = g.createLinearGradient(0, Y, 0, Y - h);
                    q.addColorStop(0, pa[3]);
                    q.addColorStop(0.3, pa[1]);
                    q.addColorStop(1, 'rgba(224,136,24,0)');
                    comA(g, (1 - k) * 0.8, () => {
                      g.fillStyle = q;
                      g.beginPath();
                      g.moveTo(X - 8, Y);
                      g.lineTo(X, Y - h);
                      g.lineTo(X + 8, Y);
                      g.fill();
                    });
                  }
                });
              },
              { delay: j * 85 },
            );
          for (let i = 0; i < 9; i++)
            racha78(trinca78(x, y, (i / 9) * TAU + rnd(-0.2, 0.2), R * rnd(0.95, 1.2), 8), 7, A, {
              h: 50,
              ab: 260,
              life: 1400,
            });
          aneis78(x, y, R * 1.15, A, 3, 8);
          po(x, y, 14, R * 0.8);
          if (s === P) shake(10);
          hit && hit();
        }, 110);
      },
      /* 6 · Glória: os holofotes descem e o ouro sobe */
      gg6: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 60, A, 3, 5);
        sombra78(...ecen(s), 90, 1800, 0.55);
        f3(2100, (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.08, 0.2);
          for (const [dx, w, d] of [
            [0, 34, 0],
            [-34, 17, 90],
            [34, 17, 180],
          ])
            pilar80(g, x + dx + Math.sin(tm / 420 + d) * 5, y + 4, w, 190, A, a * clamp01((tm - d) / 160) * 0.75);
          soma(g, () => {
            for (let i = 0; i < 18; i++) {
              const w = (tm / 950 + hsh(i)) % 1,
                z = i * 2.4 + w * 1.4,
                d = 22 + 30 * hsh(i + 5),
                X = x + Math.cos(z) * d,
                Y = y + 6 - 112 * w + Math.sin(z) * d * 0.3;
              comA(g, a * Math.sin(w * Math.PI), () => {
                em(g, X, Y, tm / 200 + i, 1, 1, () => poly(g, estrelaP(4, 5.4, 1.5), i % 3 ? pa[2] : '#fff'));
              });
            }
          });
        });
      },
      /* 7 · Ciclone Dourado: anda com ele, três andares de lâmina */
      gg7: (s, t, c, hit, sk) => {
        const R = sk.rad * T;
        if (!c.start) {
          const [x, y] = ecen(s),
            z = Math.random() * 6;
          golpe78(x, y + 4, R * 1.05, z, A, { esc: 0, flat: 0.5, life: 230, luz: 0.7 });
          brasas78(x, y + 10, 7, A, { r: R * 0.8, v: 150, flat: 0.4 });
          hit && setTimeout(hit, 50);
          return;
        }
        f3(sk.dur, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.05, 0.1),
            F = cortes78(A, 0);
          g.imageSmoothingEnabled = true;
          for (let j = 0; j < 3; j++)
            for (let q = 0; q < 2; q++)
              em(g, x, y + 16 - j * 21, 0, 1, 0.4, () =>
                em(
                  g,
                  0,
                  0,
                  tm / (74 + j * 15) + q * Math.PI + j,
                  (R / 122) * (1 - j * 0.16),
                  (R / 122) * (1 - j * 0.16),
                  () => {
                    comA(g, a * 0.7, () => g.drawImage(F[3 + j], -128, -128));
                    soma(g, () => comA(g, a * 0.5, () => g.drawImage(F[3 + j], -128, -128)));
                  },
                ),
              );
          soma(g, () => {
            for (let i = 0; i < 14; i++) {
              const w = (tm / 520 + i / 14) % 1,
                z = tm / 110 + i * 2.1,
                d = R * (0.4 + 0.6 * w);
              comA(g, a * Math.sin(w * Math.PI), () =>
                fio(
                  g,
                  [
                    [x + Math.cos(z) * d, y + 20 - 66 * w + Math.sin(z) * d * 0.4],
                    [x + Math.cos(z - 0.3) * d, y + 22 - 66 * w + Math.sin(z - 0.3) * d * 0.4],
                  ],
                  [
                    [4, pa[1], 0.5],
                    [1.5, pa[3]],
                  ],
                ),
              );
            }
          });
        });
        f3(
          sk.dur,
          (g, k, tm) => {
            const [x, y] = efeet(s);
            selo80(g, x, y, R, A, env(k, 0.06, 0.1) * 0.7, tm * 3, 8);
          },
          { ground: 1 },
        );
      },
      /* 8 · Égide: um escudo de sol na frente e a luz fechando em volta */
      gg8: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, A, 2, 5);
        sombra78(...ecen(s), 78, 900, 0.5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 340)),
            pul = 1 + 0.03 * Math.sin(tm / 160);
          domo80(g, x, y - 2, 50 * u * pul, A, a * 0.8, tm * 0.6, { arcos: 3 });
          soma(g, () =>
            em(g, x, y - 2, tm / 1700, u, u, () => {
              for (let i = 0; i < 12; i++)
                em(g, 0, 0, (i / 12) * TAU, 1, 1, () =>
                  comA(g, a * (0.55 + 0.4 * Math.sin(tm / 150 + i * 1.5)), () => {
                    poly(
                      g,
                      [
                        [52, -5],
                        [52 + (i % 2 ? 12 : 21), 0],
                        [52, 5],
                      ],
                      pa[1],
                    );
                    poly(
                      g,
                      [
                        [52, -2.2],
                        [52 + (i % 2 ? 9 : 17), 0],
                        [52, 2.2],
                      ],
                      pa[3],
                    );
                  }),
                );
            }),
          );
        });
      },
      /* 9 · Queda do Sol: um sol pequeno desce e estoura no chão */
      gg9: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          V = 360;
        f3(
          V,
          (g, k, tm) => {
            selo80(g, x, y, R * eo(Math.min(1, k * 2)), A, k * 0.8, tm, 8);
          },
          { ground: 1 },
        );
        f3(V, (g, k, tm) => {
          const u = k * k,
            X = x - 64 * (1 - u),
            Y = y - 18 - 220 * (1 - u);
          fita80(
            g,
            Array.from({ length: 10 }, (_, i) => {
              const q = Math.max(0, k - (9 - i) * 0.045),
                v = q * q;
              return [x - 64 * (1 - v), y - 18 - 220 * (1 - v)];
            }),
            46,
            A,
          );
          plasma80(g, X, Y, 23 + 7 * k, A, tm);
          glow3(X, Y, 92, pa[1], 0.8);
        });
        setTimeout(() => {
          estouro78(x, y - 8, 86, A, { n: 36, life: 480 });
          pilares80(x, y + 6, 40, 210, A, { life: 520 });
          aneis78(x, y, R * 1.25, A, 2, 8);
          po(x, y, 10, R * 0.7);
          for (let i = 0; i < 7; i++) racha78(trinca78(x, y, (i / 7) * TAU, R * 1.1, 7), 6, A, { h: 50, life: 1200 });
          brasas78(x, y - 8, 26, A, { v: 280 });
          if (s === P) shake(9);
          hit && hit();
        }, V);
      },
      /* 10 · ARENA ETERNA: vinte e quatro pilares fecham o círculo, correm para o centro e a arena explode */
      gg10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 900,
          n = 22;
        if (me) penumbra78(x, y, V + 900, 0.72, '#0c0602');
        f3(
          V + 100,
          (g, k, tm) => selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), A, Math.min(1, k * 5), tm * 1.4, 8),
          { ground: 1 },
        );
        f3(V, (g, k, tm) => {
          const fe = ei(clamp01((tm - 560) / (V - 560)));
          const L = Array.from({ length: n }, (_, i) => i).sort(
            (a, b) => Math.sin((a / n) * TAU + tm / 900) - Math.sin((b / n) * TAU + tm / 900),
          );
          for (const i of L) {
            const u = eo(clamp01((tm - i * 14) / 260)),
              z = (i / n) * TAU + tm / 900 + fe * 2.4,
              r = R * 1.04 * (1 - fe * 0.96),
              X = x + Math.cos(z) * r,
              Y = y + Math.sin(z) * r * 0.5;
            if (u > 0) pilar80(g, X, Y, 13 + 5 * (i % 2), (150 + 36 * (i % 2)) * u, A, u * 0.8);
          }
          glow3(x, y - 40, R * (1 - fe) + 40, pa[1], 0.4);
        });
        for (let j = 0; j < 3; j++)
          setTimeout(
            () => {
              golpe78(x, y, R * (0.7 + j * 0.16), j * 2, A, {
                esc: 0,
                flat: 0.5,
                life: 340,
                dir: j % 2 ? -1 : 1,
                luz: 0.7,
              });
              if (me) shake(3);
            },
            250 + j * 130,
          );
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#fff0b8', 0.36);
          }
          estouro78(x, y - 14, 160, A, { n: 52, life: 580 });
          pilares80(x, y + 8, 88, 330, A, { life: 760 });
          for (let i = 0; i < 8; i++) {
            const z = (i / 8) * TAU;
            pilares80(x + Math.cos(z) * R * 0.75, y + Math.sin(z) * R * 0.38, 20, 150, A, {
              life: 560,
              delay: 70 + i * 22,
            });
          }
          aneis78(x, y, R * 1.45, A, 3, 12);
          po(x, y, 18, R);
          for (let i = 0; i < 10; i++)
            racha78(trinca78(x, y, (i / 10) * TAU, R * 1.25, 9), 8, A, { h: 90, life: 1800 });
          brasas78(x, y - 10, 60, A, { r: R * 0.5, v: 400, life: 1300, s: 1.4 });
        }, V);
      },
    },
    [...prep78(A, 0), () => lamina80(A, 'lanca')],
  );
}
