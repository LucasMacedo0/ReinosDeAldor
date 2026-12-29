import '../../efeitos/luz-golpes.js'; // ordem de carga
import { colaInteira } from '../../desenho/carimbos.js';
import { T } from '../../../core/util.js';
import { CH } from '../../../servicos/conta.js';
import { now, P } from '../../../core/estado.js';
import { efeet, rnd, flash, shake, ecen } from '../../efeitos/particulas.js';
import { eColumn, TAU, glow3, clamp01, eo, f3, hsh, oval, poly, ei, PAL3 } from '../../efeitos/pecas.js';
import { SKFX } from '../receitas.js';
import { anelF } from '../arqueira/base.js';
import { LUZ4, lum } from '../acabamento.js';
import { fio, comA, soma, env, em, rumo } from '../desenho/base.js';
import { LUZN71 } from '../../efeitos/espiritos-selos.js';
import {
  brasas78,
  aneis78,
  estouro78,
  trinca78,
  racha78,
  golpe78,
  risca78,
  espada78,
  penumbra78,
  sombra78,
  cortes78,
  lamina78,
  talho78,
} from '../../efeitos/luz-golpes.js';
import { SCREEN } from '../../../interface/base.js';
/* GUERREIRO · RUÍNA v78 — entrou no lugar da Fúria (código interno: furia, ids gf1..gf10).
   Espada amaldiçoada: cortes pretos com beira de brasa. Dano, área e recarga são os da Fúria. */
{
  const U = 'ruina',
    pu = PAL3.ruina,
    eu = (s, t) => s === P || t === P;
  {
    let i = 0;
    const z = setInterval(() => {
      if (!CH || SCREEN !== 'game' || CH.spec !== 'furia') return;
      if (i < 12) cortes78(U, 0.9)[i];
      else if (i === 12) talho78(U, 1);
      else {
        lamina78(U);
        clearInterval(z);
      }
      i++;
    }, 140);
  } // prepara aos poucos, só para quem é Ruína
  Object.assign(SKFX, {
    /* 1 · Corte Abissal: o golpe passa, o talho fica aberto no ar e estoura */
    gf1: (s, t, c, hit) => {
      const r = rumo(s, t),
        l = Math.random() < 0.5 ? 1 : -1;
      golpe78(r.X - Math.cos(r.a) * 16, r.Y - 4, 62, r.a - 1.9 * l, U, { dir: l, life: 360, flat: 0.9 });
      setTimeout(() => {
        const [X, Y] = ecen(t),
          a = r.a + l * 0.75;
        hit && hit();
        brasas78(X, Y, 9, U, { ang: r.a + l * 0.9, ab: 0.7, v: 190 });
        risca78(X, Y - 2, a, 46, U, { w: 30, life: 300, treme: 1, incha: 1 });
        setTimeout(() => {
          const [x, y] = ecen(t);
          estouro78(x, y, 34, U, { n: 16, life: 280 });
          brasas78(x, y, 7, U, { v: 130 });
        }, 250);
      }, 90);
    },
    /* 2 · Passo Sangrento: atravessa o alvo; os cortes só aparecem depois */
    gf2: (s, t, c, hit) => {
      const [x0, y0] = (c && c.de) || ecen(s),
        [X, Y] = ecen(t),
        a = Math.atan2(Y - y0, X - x0),
        D = Math.hypot(X - x0, Y - y0) + 46;
      f3(420, (g, k, tm) => {
        const u = eo(Math.min(1, tm / 110)),
          v = ei(clamp01((tm - 60) / 300)),
          f = 1 - k;
        soma(g, () => {
          for (const [w, c1, q] of [
            [34, pu[1], 0.3],
            [15, pu[2], 0.55],
            [4, pu[3], 1],
          ]) {
            const A = [],
              B = [];
            for (let i = 0; i <= 10; i++) {
              const z = v + ((u - v) * i) / 10,
                h = w * Math.pow(i / 10, 1.4) * f * 0.5;
              const px = x0 + Math.cos(a) * D * z,
                py = y0 + Math.sin(a) * D * z;
              A.push([px - Math.sin(a) * h, py + Math.cos(a) * h]);
              B.unshift([px + Math.sin(a) * h, py - Math.cos(a) * h]);
            }
            comA(g, q, () => poly(g, [...A, ...B], c1));
          }
        });
      });
      anelF(x0 + Math.cos(a) * 20, y0 + Math.sin(a) * 20, a, U, 26);
      brasas78(x0, y0 + 12, 8, U, { ang: a, ab: 0.4, v: 170 });
      [
        [0.9, 0],
        [-0.7, 60],
        [0.1, 120],
      ].forEach(([z, d]) =>
        setTimeout(() => {
          const [x, y] = ecen(t);
          risca78(x, y, a + z, 58, U, { w: 26, ab: 50, life: 330 - d });
        }, 170 + d),
      );
      setTimeout(() => {
        const [x, y] = ecen(t);
        estouro78(x, y, 52, U);
        brasas78(x, y, 16, U, { v: 220 });
        aneis78(x, y + 16, 52, U, 1);
        if (s === P) shake(5);
        hit && hit();
      }, 330);
    },
    /* 3 · Pacto da Lâmina: a espada desce atrás dele e as veias acendem */
    gf3: (s, t, c, hit) => {
      hit && hit();
      sombra78(...ecen(s), 80, 1900, 0.6);
      f3(1900, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.06, 0.2),
          u = eo(clamp01(tm / 240)),
          pul = 0.45 + 0.35 * Math.sin(tm / 90);
        glow3(x, y - 26, 74, pu[1], 0.5 * a);
        espada78(g, x, y - 86 + 16 * u, 1.571, 118, U, a * 0.96, pul);
        soma(g, () => {
          for (let i = 0; i < 9; i++) {
            const w = (tm / 760 + i / 9) % 1,
              z = i * 2.4 + w * 2.2,
              d = 34 * (1 - w * 0.55),
              X = x + Math.cos(z) * d,
              Y = y + 26 - 92 * w + Math.sin(z) * d * 0.3;
            comA(g, a * Math.sin(w * Math.PI), () => {
              fio(
                g,
                [
                  [X, Y + 15],
                  [X, Y],
                ],
                [
                  [5, pu[1], 0.5],
                  [1.8, pu[3]],
                ],
              );
            });
          }
        });
      });
      setTimeout(() => {
        const [x, y] = efeet(s);
        for (let i = 0; i < 5; i++)
          racha78(trinca78(x, y, i * 1.257 + rnd(0, 0.5), 46, 5), 4.4, U, { h: 44, life: 1100 });
        aneis78(x, y, 54, U, 2);
        brasas78(x, y - 10, 14, U, { v: 150, g: -120 });
      }, 220);
    },
    /* 4 · Três Ruínas: três golpes, cada um maior que o outro */
    gf4: (s, t, c, hit) => {
      const r = rumo(s, t);
      [
        [-2.2, 1, 50],
        [2.3, -1, 60],
        [-2.9, 1, 76],
      ].forEach(([z, d, R], i) =>
        setTimeout(() => {
          const [X, Y] = ecen(t);
          golpe78(X - Math.cos(r.a) * 12, Y - 3, R, r.a + z, U, {
            dir: d,
            life: 300 + i * 50,
            flat: i === 2 ? 0.62 : 0.92,
          });
          brasas78(X, Y, 6 + i * 4, U, { ang: r.a + d * 0.8, ab: 0.7, v: 170 + i * 40 });
          if (i === 2) {
            estouro78(X, Y, 44, U, { delay: 60 });
            aneis78(X, Y + 16, 50, U, 1);
            if (s === P) shake(4);
          }
        }, i * 85),
      );
      setTimeout(() => hit && hit(), 80);
    },
    /* 5 · Fenda: a lâmina crava e o chão abre em brasa para todos os lados */
    gf5: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      f3(620, (g, k, tm) => {
        const u = clamp01(tm / 100),
          f = k > 0.6 ? (1 - k) / 0.4 : 1;
        espada78(g, x + 9, y - 74 - 90 * (1 - u * u), 1.571, 104, U, f, 0.6 * (1 - k));
        glow3(x, y - 24, 50, pu[1], 0.7 * f);
      });
      setTimeout(() => {
        for (let i = 0; i < 8; i++)
          racha78(trinca78(x, y, (i / 8) * TAU + rnd(-0.2, 0.2), R * rnd(1.05, 1.4), 9), 6.4, U, {
            h: 84,
            life: 1500,
            ab: 190,
          });
        estouro78(x, y - 6, 58, U);
        aneis78(x, y, R * 1.15, U, 2, 7);
        brasas78(x, y, 26, U, { r: R * 0.7, v: 90, g: -170, life: 1000 });
        if (s === P) shake(9);
        hit && hit();
      }, 100);
    },
    /* 6 · Lua de Ruína: o corte sai voando, rasga o chão e estoura */
    gf6: (s, t, c, hit) => {
      const r = rumo(s, t),
        V = Math.max(150, r.D / 0.62),
        im = cortes78(U, 0.9);
      golpe78(r.x, r.y, 40, r.a - 1.9, U, { life: 220 });
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(t),
          x = r.x + (X - r.x) * k,
          y = r.y + (Y - r.y) * k,
          z = 0.46 + 0.16 * k;
        for (let i = 3; i >= 0; i--) {
          const q = i * 13;
          comA(g, i ? 0.22 : 1, () =>
            em(g, x - Math.cos(r.a) * (q + 30), y - Math.sin(r.a) * (q + 30), r.a - 1.72, z, z, () => {
              colaInteira(g, im[5], -128, -128);
              soma(g, () => colaInteira(g, im[5], -128, -128));
            }),
          );
        }
        glow3(x, y, 70, pu[1], 0.7);
      });
      const n = 4;
      for (let i = 1; i <= n; i++)
        setTimeout(
          () =>
            brasas78(r.x + ((r.X - r.x) * i) / n, r.y + 14 + ((r.Y - r.y) * i) / n, 5, U, {
              ang: -1.57,
              ab: 1,
              v: 110,
            }),
          (V * i) / n,
        );
      racha78(
        Array.from({ length: 10 }, (_, i) => [
          r.x + ((r.X - r.x) * (i + 1)) / 10 + rnd(-3, 3),
          r.y + 18 + ((r.Y - r.y) * (i + 1)) / 10 + rnd(-3, 3),
        ]),
        4.6,
        U,
        { dois: 1, ab: V, life: V + 800, h: 30 },
      );
      setTimeout(() => {
        const [X, Y] = ecen(t);
        estouro78(X, Y, 54, U);
        risca78(X, Y, r.a + 1.4, 54, U, { w: 26, life: 260 });
        brasas78(X, Y, 15, U, { ang: r.a, ab: 0.9, v: 240 });
        aneis78(X, Y + 16, 46, U, 1);
        if (s === P) shake(4);
        hit && hit();
      }, V);
    },
    /* 7 · Sede de Sangue: três lâminas-fantasma giram e a brasa entra no corpo */
    gf7: (s, t, c, hit) => {
      hit && hit();
      sombra78(...ecen(s), 70, 1200, 0.5);
      f3(2300, (g, k, tm) => {
        const [x, y] = ecen(s),
          a = env(k, 0.06, 0.18),
          im = cortes78(U, 0.9)[4];
        for (let j = 0; j < 3; j++)
          em(g, x, y + 4 - (j - 1) * 17, 0, 1, 0.36, () =>
            em(g, 0, 0, (tm / (150 + j * 26)) * (j % 2 ? -1 : 1) + j * 2, 0.36, 0.36 * (j % 2 ? -1 : 1), () =>
              comA(g, a * 0.9, () => {
                colaInteira(g, im, -128, -128);
                soma(g, () => colaInteira(g, im, -128, -128));
              }),
            ),
          );
        soma(g, () => {
          for (let i = 0; i < 12; i++) {
            const w = (tm / 620 + i / 12) % 1,
              z = i * 2.4 + w * 2.6,
              d = 66 * (1 - w);
            comA(g, a * Math.min(1, w * 3), () => {
              const X = x + Math.cos(z) * d,
                Y = y + Math.sin(z) * d * 0.8;
              fio(
                g,
                [
                  [X, Y],
                  [x + Math.cos(z - 0.3) * (d + 11), y + Math.sin(z - 0.3) * (d + 11) * 0.8],
                ],
                [
                  [4, pu[1], 0.6],
                  [1.6, pu[3]],
                ],
              );
            });
          }
        });
        glow3(x, y, 58, pu[1], (0.45 + 0.2 * Math.sin(tm / 110)) * a);
      });
    },
    /* 8 · Execução: tudo para, um único corte de cima a baixo, e a explosão */
    gf8: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        me = eu(s, t);
      if (me) penumbra78(x, y, 760, 0.5);
      f3(210, (g, k) => {
        soma(g, () => {
          comA(g, Math.sin(k * Math.PI), () => {
            fio(
              g,
              [
                [x + 4, y - 190],
                [x - 2, y + 16],
              ],
              [
                [7 * (1 - k), pu[1], 0.6],
                [1.6, '#fff'],
              ],
            );
          });
        });
      });
      setTimeout(() => {
        risca78(x + 3, y - 74, 1.6, 122, U, { w: 74, life: 430, ab: 45, treme: 1 });
        if (me) shake(6);
      }, 190);
      setTimeout(() => {
        hit && hit();
        estouro78(x, y - 8, 74, U, { n: 34, life: 460 });
        eColumn(x, y + 2, 26, 170, U, { life: 420 });
        for (const z of [0, Math.PI]) racha78(trinca78(x, y, z + rnd(-0.2, 0.2), R * 1.5, 7, 0.4), 9, U, { h: 70 });
        aneis78(x, y, R * 1.2, U, 2, 6);
        brasas78(x, y - 10, 24, U, { v: 260, g: 60 });
        if (me) shake(9);
      }, 330);
    },
    /* 9 · Solo Maldito: o chão racha e cortes abrem no ar sem parar */
    gf9: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T;
      if (!c.start) {
        for (let i = 0; i < 2; i++) {
          const z = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.75,
            X = x + Math.cos(z) * d,
            Y = y - 16 + Math.sin(z) * d * 0.5,
            a = rnd(-1.2, 1.2);
          risca78(X, Y - 6, a, rnd(48, 74), U, { w: 32, life: 330, delay: i * 110 });
          golpe78(X, Y - 6, rnd(34, 48), rnd(0, 6), U, { life: 260, flat: 0.7, delay: i * 110 + 40, dir: i ? 1 : -1 });
          setTimeout(() => brasas78(X, Y, 5, U, { ang: a, ab: 0.5, v: 150 }), i * 110 + 60);
        }
        hit && setTimeout(hit, 60);
        return;
      }
      sombra78(x, y, R * 1.5, sk.dur, 0.7);
      for (let i = 0; i < 6; i++)
        racha78(trinca78(x, y, (i / 6) * TAU + rnd(-0.3, 0.3), R * 1.1, 8), 6.4, U, { life: sk.dur, h: 60 });
      aneis78(x, y, R, U, 2);
      f3(
        sk.dur,
        (g, k, tm) => {
          const a = env(k, 0.06, 0.12),
            p = 0.6 + 0.4 * Math.sin(tm / 170);
          lum(g, LUZ4.meio(U), x, y, R * 2.3, R * 1.15, a * 0.5 * p);
          soma(g, () => {
            comA(g, a * 0.8, () => {
              oval(g, x, y, R, R * 0.5, pu[1], 3);
              oval(g, x, y, R, R * 0.5, pu[3], 1);
            });
            for (let i = 0; i < 16; i++) {
              const w = (tm / (900 + 400 * hsh(i)) + hsh(i + 4)) % 1,
                z = i * 2.4,
                d = R * 0.9 * Math.sqrt((i + 0.5) / 16),
                X = x + Math.cos(z) * d + Math.sin(tm / 200 + i) * 4,
                Y = y + Math.sin(z) * d * 0.5 - 58 * w;
              comA(g, a * Math.sin(w * Math.PI), () =>
                fio(
                  g,
                  [
                    [X, Y + 6],
                    [X, Y],
                  ],
                  [
                    [4, pu[1], 0.5],
                    [1.6, pu[3]],
                  ],
                ),
              );
            }
          });
        },
        { ground: 0 },
      );
    },
    /* 10 · FIM DOS TEMPOS: escurece, um corte gigante parte o cenário e a fenda explode */
    gf10: (s, t, c, hit, sk) => {
      const { x, y } = c,
        R = sk.rad * T,
        me = eu(s, t),
        A = -0.5,
        V = 620,
        co = Math.cos(A),
        si = Math.sin(A);
      if (me) penumbra78(x, y, V + 1000, 0.8);
      f3(V, (g, k, tm) => {
        const [X, Y] = ecen(s),
          u = eo(clamp01(tm / 260)),
          q = clamp01((tm - 380) / 90),
          a = tm > 470 ? 1 - (tm - 470) / 150 : Math.min(1, tm / 120);
        glow3(X, Y - 60, 130 * u, pu[1], 0.7 * a);
        espada78(
          g,
          X + 20 * q,
          Y - 40 - 70 * u * (1 - q),
          -1.571 + q * 2.5,
          210 * u + 10,
          U,
          a,
          0.5 + 0.4 * Math.sin(tm / 40),
        );
        soma(g, () => {
          for (let i = 0; i < 16; i++) {
            const w = (tm / 420 + i / 16) % 1,
              z = i * 2.4,
              d = 150 * (1 - w);
            comA(g, a * w, () =>
              fio(
                g,
                [
                  [X + Math.cos(z) * d, Y - 60 + Math.sin(z) * d],
                  [X + Math.cos(z) * (d + 26), Y - 60 + Math.sin(z) * (d + 26)],
                ],
                [
                  [5, pu[1], 0.5],
                  [1.8, pu[3]],
                ],
              ),
            );
          }
        });
      });
      aneis78(x, y, R, U, 3, 5);
      setTimeout(() => {
        if (me) {
          shake(10);
          flash('#fff1c4', 0.28);
        }
        risca78(x, y - 26, A, 430, U, { w: 120, ab: 80, life: 900, treme: 1 });
        brasas78(x, y - 26, 30, U, { r: 190, ang: A, ab: 0.5, v: 260 });
        for (let i = 0; i < 5; i++)
          golpe78(x + (i - 2) * R * 0.34 * co, y - 20 + (i - 2) * R * 0.34 * si, 70, i * 1.7, U, {
            delay: 60 + i * 42,
            life: 300,
            dir: i % 2 ? 1 : -1,
            flat: 0.8,
          });
      }, 460);
      setTimeout(() => {
        hit && hit();
        if (me) {
          shake(20);
          flash('#ff7a2e', 0.3);
        }
        const L = [];
        for (let i = 0; i <= 12; i++) {
          const u = (i / 12) * 2 - 1;
          L.push([x + u * R * 1.7 + rnd(-6, 6), y + u * R * 1.7 * si * 0.6 + rnd(-6, 6)]);
        }
        racha78(L, 22, U, { dois: 1, h: 190, ab: 120, life: 2100 });
        for (let i = 0; i < 8; i++)
          racha78(trinca78(x, y, (i / 8) * TAU + 0.3, R * 1.1, 7), 8, U, { h: 90, life: 1700, delay: 60 });
        estouro78(x, y - 10, 150, U, { n: 46, life: 560 });
        estouro78(x, y - 10, 90, U, { n: 24, life: 700, delay: 110 });
        eColumn(x, y + 4, 46, 250, U, { life: 620 });
        aneis78(x, y, R * 1.35, U, 3, 11);
        brasas78(x, y - 10, 60, U, { r: R * 0.5, v: 380, life: 1300, s: 1.4, g: -40 });
      }, V + 160);
    },
  });
}
/* à noite o próprio golpe ilumina em volta */
for (let i = 1; i <= 10; i++) {
  const o = SKFX['gf' + i];
  SKFX['gf' + i] = function (s, t, c, hit, sk) {
    try {
      if (typeof LUZN71 !== 'undefined' && LUZN71.length < 24 && s) {
        const bf = !t && !(c && c.x != null),
          q = c && c.x != null ? [c.x, c.y] : t && t.hp !== undefined ? efeet(t) : efeet(s);
        LUZN71.push({
          t: now,
          d: c && c.start && sk ? sk.dur : i === 10 ? 2200 : 900,
          r: i === 10 ? 330 : 150,
          e: bf ? s : null,
          x: q[0],
          y: q[1] - 16,
        });
      }
    } catch (e) {}
    return o.call(this, s, t, c, hit, sk);
  };
}
