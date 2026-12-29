import './guardiao.js'; // ordem de carga
import { colaInteira, colaLuz } from '../../desenho/carimbos.js';
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { flash, shake, ecen, efeet, rnd } from '../../efeitos/particulas.js';
import { glow3, clamp01, eo, f3, TAU, oval, ei, ePuffs, PAL3 } from '../../efeitos/pecas.js';
import { EST, SPG } from '../receitas.js';
import { nucleo, soma, eio, comA, em, fio, mola3, env, rumo } from '../desenho/base.js';
import {
  brasas78,
  aneis78,
  estouro78,
  penumbra78,
  MANCHA78,
  golpe78,
  risca78,
  cortes78,
  sombra78,
  racha78,
  trinca78,
} from '../../efeitos/luz-golpes.js';
import {
  prep78,
  pet80,
  palma80,
  petalas80,
  pilares80,
  pilar80,
  lotus80,
  espiral80,
  selo80,
  fita80,
  poe80,
  domo80,
  tiro80,
  classe80,
  drag80,
  pena80t,
  serpe80,
  asa80,
  punho80,
} from '../../efeitos/luz-formas.js';
/* MONGE v80 — Punho (chi laranja), Vento (jade) e Harmonia (rosa), em luz. Números iguais. */
PAL3.chi = ['#2a0a00', '#ec6a0a', '#ffbe48', '#ffffff'];
PAL3.jade = ['#02221a', '#10a86c', '#8cffc4', '#ffffff'];
PAL3.rosa = ['#2a0520', '#dc3f94', '#ffa8d8', '#fff8fc'];
for (const k of ['chi', 'jade', 'rosa']) {
  SPG[k] = 'lotus';
  EST[k] = 'luz';
}
{
  const C = 'chi',
    V = 'jade',
    H = 'rosa',
    pc = PAL3.chi,
    pv = PAL3.jade,
    ph = PAL3.rosa,
    eu = (s, t) => s === P || t === P;
  const soco = (g, x, y, a, tam, pal, al = 1) =>
    em(g, x, y, a, 1, Math.cos(a) < 0 ? -1 : 1, () => poe80(g, punho80(pal), 0, 0, tam, 0, 1, al, 0.4));
  const bate = (X, Y, a, tam, pal, d = 0, V0 = 110) => {
    f3(
      V0 + 130,
      (g, k, tm) => {
        const u = ei(Math.min(1, tm / V0)),
          f = tm > V0 ? 1 - (tm - V0) / 130 : 1,
          l = tam * 1.7 * (1 - u) + tam * 0.25,
          x = X - Math.cos(a) * l,
          y = Y - Math.sin(a) * l;
        fita80(
          g,
          Array.from({ length: 6 }, (_, i) => [
            x - Math.cos(a) * (6 - i) * tam * 0.24,
            y - Math.sin(a) * (6 - i) * tam * 0.24,
          ]),
          tam * 0.8,
          pal,
          f * 0.8,
        );
        soco(g, x, y, a, tam, pal, f);
      },
      { delay: d },
    );
    setTimeout(() => {
      estouro78(X, Y, tam * 0.9, pal, { n: 14, life: 280 });
      anelS(X, Y, a, tam * 0.7, pal);
    }, d + V0);
  };
  const anelS = (x, y, a, R, pal) =>
    f3(300, (g, k) =>
      soma(g, () =>
        comA(g, 1 - k, () =>
          em(g, x, y, a, 0.38, 1, () => {
            g.strokeStyle = PAL3[pal][2];
            g.lineWidth = 5 * (1 - k) + 0.5;
            g.beginPath();
            g.arc(0, 0, R * (0.35 + 0.9 * eo(k)), 0, TAU);
            g.stroke();
          }),
        ),
      ),
    );
  const rachas = (x, y, n, R, pal, o) => {
    for (let i = 0; i < n; i++)
      racha78(trinca78(x, y, (i / n) * TAU + rnd(0, 0.4), R, 7), 6, pal, o || { h: 40, life: 1100 });
  };
  const voa = (s, t, c, VV, pal, w, des, fim) => {
    const [x0, y0] = (c && c.de) || ecen(s),
      [X, Y] = ecen(t),
      a = Math.atan2(Y - y0, X - x0),
      L = [];
    f3(VV + 110, (g, k, tm) => {
      const u = Math.min(1, tm / VV),
        e = u * u * 0.5 + u * 0.5,
        x = x0 + (X - x0) * e,
        y = y0 + (Y - y0) * e,
        f = tm > VV ? 1 - (tm - VV) / 110 : 1;
      L.push([x, y]);
      if (L.length > 14) L.shift();
      fita80(g, L, w, pal, f);
      des(g, x, y, a, f, tm);
      glow3(x, y, 72, PAL3[pal][1], 0.6 * f);
    });
    setTimeout(() => fim(X, Y, a), VV);
  };
  classe80(
    'punho',
    'hp',
    {
      hp1: (s, t, c, hit) => {
        const r = rumo(s, t);
        [0, 1].forEach(i => bate(r.X, r.Y + (i ? 7 : -7), r.a + (i ? 0.4 : -0.4), 34, C, i * 90, 80));
        hit && setTimeout(hit, 85);
      },
      hp2: (s, t, c, hit) =>
        voa(
          s,
          t,
          c,
          220,
          C,
          60,
          (g, x, y, a, f) => soco(g, x + Math.cos(a) * 18, y + Math.sin(a) * 18, a, 56, C, f),
          (X, Y, a) => {
            estouro78(X, Y, 62, C, { n: 26 });
            anelS(X, Y, a, 62, C);
            for (let i = -1; i < 2; i++)
              risca78(X - Math.sin(a) * i * 13, Y + Math.cos(a) * i * 13, a - 0.8, 46, C, {
                esc: 0,
                w: 13,
                delay: 40 + i * 20,
                life: 320,
              });
            if (s === P) shake(5);
            hit && hit();
          },
        ),
      /* 3 · Gancho: sobe e o alvo vai junto num pilar */
      hp3: (s, t, c, hit) => {
        f3(430, (g, k, tm) => {
          const [X, Y] = ecen(t),
            u = eo(Math.min(1, tm / 260)),
            f = k > 0.6 ? (1 - k) / 0.4 : 1,
            y = Y + 40 - 104 * u;
          fita80(
            g,
            Array.from({ length: 10 }, (_, i) => [X + 14 * Math.sin(i * 0.3), y + 26 + (9 - i) * 9 * u]),
            46,
            C,
            f,
          );
          soco(g, X, y, -1.571, 52, C, f);
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          estouro78(X, Y - 10, 54, C, { n: 22 });
          pilares80(X, Y + 22, 30, 190, C, { life: 480 });
          aneis78(X, Y + 20, 44, C, 2, 5);
          if (s === P) shake(4);
          hit && hit();
        }, 110);
      },
      hp4: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          C,
          {
            spd: 0.68,
            w: 40,
            des: (g, x, y, a, tm) => {
              soco(g, x, y, a, 44, C);
              soma(g, () => {
                for (let i = 0; i < 2; i++) {
                  const w = (tm / 170 + i / 2) % 1;
                  comA(g, 1 - w, () =>
                    em(g, x - Math.cos(a) * w * 46, y - Math.sin(a) * w * 46, a, 0.35, 1, () => {
                      g.strokeStyle = pc[2];
                      g.lineWidth = 2.4;
                      g.beginPath();
                      g.arc(0, 0, 14 + 18 * w, 0, TAU);
                      g.stroke();
                    }),
                  );
                }
              });
            },
          },
          (X, Y, a) => {
            estouro78(X, Y, 54, C, { n: 24 });
            anelS(X, Y, a, 56, C);
            brasas78(X, Y, 12, C, { ang: a, ab: 0.8, v: 240 });
            if (s === P) shake(3);
            hit && hit();
          },
        ),
      /* 5 · Terremoto: um punho enorme cai do alto */
      hp5: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        f3(560, (g, k, tm) => {
          const u = ei(Math.min(1, tm / 170)),
            f = k > 0.55 ? (1 - k) / 0.45 : 1;
          soco(g, x, y - 26 - 150 * (1 - u), 1.571, 92, C, f);
        });
        setTimeout(() => {
          estouro78(x, y + 4, 72, C, { n: 28 });
          [0, 90, 180].forEach((d, i) => setTimeout(() => aneis78(x, y + 10, R * (0.8 + 0.3 * i), C, 1, 8), d));
          rachas(x, y + 10, 8, R * 1.2, C, { h: 60, life: 1300 });
          for (let i = 0; i < 8; i++) {
            const z = (i / 8) * TAU;
            pilares80(x + Math.cos(z) * R * 0.8, y + 10 + Math.sin(z) * R * 0.4, 15, 76, C, { delay: 50, life: 380 });
          }
          ePuffs(x, y + 12, 9, R * 0.6, '#5a4028', '#d8b890', { up: 16, life: 700 });
          if (s === P) shake(8);
          hit && hit();
        }, 165);
      },
      /* 6 · Quatro Chamas do Chi */
      hp6: (s, t, c, hit) => {
        hit && hit();
        const [X, Y] = efeet(s);
        pilares80(X, Y, 40, 190, C, { life: 620 });
        aneis78(X, Y, 56, C, 2, 5);
        f3(2400, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.2);
          for (let i = 0; i < 4; i++) {
            const z = tm / 420 + (i * TAU) / 4,
              q = Math.sin(z),
              X0 = x + Math.cos(z) * 40,
              Y0 = y + 2 + q * 14,
              P0 = [];
            for (let j = 0; j <= 6; j++)
              P0.push([
                X0 + (Math.sin(tm / 90 + j * 0.9 + i) * 3.4 * j) / 6 - Math.sin(z) * -j * 1.6,
                Y0 + 6 - 34 * (1 - j / 6),
              ]);
            fita80(g, P0, 19, C, a * (q < 0 ? 0.6 : 1));
            soma(g, () => nucleo(g, C, X0, Y0 + 3, 11, a * (q < 0 ? 0.5 : 1)));
          }
          soma(g, () => nucleo(g, C, x, y, 28, a * 0.4));
          glow3(x, y, 68, pc[1], 0.5 * a);
        });
      },
      /* 7 · Cem Punhos (7 × 75 ms) */
      hp7: (s, t, c, hit) => {
        const r = rumo(s, t);
        for (let i = 0; i < 11; i++)
          bate(r.X + rnd(-17, 17), r.Y + rnd(-19, 15), r.a + rnd(-0.75, 0.75), rnd(26, 37), C, i * 48, 70);
        setTimeout(() => {
          bate(r.X, r.Y, r.a, 62, C, 0, 80);
          if (s === P) setTimeout(() => shake(4), 80);
        }, 540);
        hit && setTimeout(hit, 60);
      },
      /* 8 · Onda de Choque */
      hp8: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          D = Math.hypot(ex - sx, ey - sy),
          n = 7;
        f3(380, (g, k) => {
          const u = eo(Math.min(1, k * 2.2)),
            f = 1 - ei(k);
          soma(g, () => {
            for (let i = 0; i < 4; i++) {
              const q = clamp01(u - i * 0.07),
                x = sx + (ex - sx) * q,
                y = sy + (ey - sy) * q;
              comA(g, f * (1 - i * 0.2), () =>
                em(g, x, y, a, 0.42, 1, () => {
                  g.strokeStyle = i ? pc[1] : pc[3];
                  g.lineWidth = 9 - i * 1.6;
                  g.beginPath();
                  g.arc(0, 0, 34 + 18 * q, -1.3, 1.3);
                  g.stroke();
                }),
              );
            }
          });
        });
        racha78(
          Array.from({ length: 11 }, (_, i) => [
            sx + ((ex - sx) * i) / 10 + rnd(-6, 6),
            sy + 14 + ((ey - sy) * i) / 10 + rnd(-5, 5),
          ]),
          12,
          C,
          { h: 60, ab: 160, life: 1200 },
        );
        for (let i = 1; i <= n; i++) {
          const x = sx + ((ex - sx) * i) / n,
            y = sy + ((ey - sy) * i) / n + 14;
          pilares80(x, y, 20, 90 + i * 9, C, { delay: i * 26, life: 380 });
          setTimeout(() => ePuffs(x, y, 2, 14, '#5a4028', '#d8b890', { up: 12, life: 480 }), i * 26);
        }
        setTimeout(() => {
          estouro78(ex, ey, 50, C);
          if (s === P) shake(5);
        }, 200);
        setTimeout(() => hit && hit(), 100);
      },
      /* 9 · Corpo de Bronze */
      hp9: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, C, 3, 5);
        sombra78(...ecen(s), 80, 1000, 0.5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320)),
            L = [0, 1, 2, 3]
              .map(i => {
                const z = tm / 1000 + (i * TAU) / 4;
                return [x + Math.cos(z) * 47, y + Math.sin(z) * 14, Math.sin(z), Math.cos(z)];
              })
              .sort((p, q) => p[2] - q[2]);
          let f = 0;
          for (const q of L) {
            if (!f && q[2] > 0) {
              f = 1;
              domo80(g, x, y - 2, 44 * u, C, a * 0.75, tm, { arcos: 3 });
            }
            poe80(g, palma80(C), q[0], q[1] - 2, 34 * u, 0, 0.3 + 0.7 * Math.abs(q[2]), a * (q[2] < 0 ? 0.5 : 1), 0.3);
          }
        });
      },
      /* 10 · PALMA DE OURO: a mão do céu desce */
      hp10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          W0 = 960;
        if (me) penumbra78(x, y, W0 + 900, 0.76, '#0e0500');
        f3(
          W0 + 120,
          (g, k, tm) => selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), C, Math.min(1, k * 5), tm * 1.2, 8),
          { ground: 1 },
        );
        f3(W0, (g, k, tm) => espiral80(g, x, y - 140, R * 1.4, C, k * 1.5, tm, 20, -1, 0.5));
        f3(W0 + 460, (g, k, tm) => {
          const b = eo(clamp01((tm - 120) / 380)),
            u = ei(clamp01((tm - 680) / (W0 - 680))),
            f = tm > W0 + 160 ? 1 - (tm - W0 - 160) / 300 : 1,
            Y = y - 178 + 118 * u - 8 * Math.sin(b * Math.PI);
          if (u > 0 && u < 1) for (let i = 1; i < 4; i++) poe80(g, palma80(C), x, Y - i * 26 * u, 210 * b, 0, 1, 0.16);
          poe80(g, palma80(C), x, Y, 215 * (0.4 + 0.6 * b), 0, 1, b * f, 0.3 + 0.4 * u);
          glow3(x, Y, 170, pc[1], 0.8 * b * f);
        });
        for (let i = 0; i < 7; i++) setTimeout(() => me && shake(3), 200 + i * 90);
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#ffe0b0', 0.34);
          }
          estouro78(x, y - 10, 160, C, { n: 50, life: 580 });
          pilares80(x, y + 8, 90, 330, C, { life: 760 });
          aneis78(x, y, R * 1.5, C, 3, 12);
          rachas(x, y, 9, R * 1.25, C, { h: 90, life: 1800 });
          ePuffs(x, y, 12, R, '#5a4028', '#d8b890', { up: 24, life: 900 });
          brasas78(x, y - 10, 54, C, { r: R * 0.5, v: 400, life: 1300, s: 1.4 });
        }, W0);
      },
    },
    [() => punho80(C), () => palma80(C)],
  );

  const ciclone = (g, x, y, R, h, tm, a, n = 9, pal = V) => {
    for (let j = 0; j < n; j++) {
      const w = j / (n - 1),
        r = R * (0.28 + 0.72 * Math.pow(w, 1.2)),
        z0 = -tm / (92 + j * 8) + j * 2.1,
        P0 = [];
      for (let i = 0; i <= 11; i++) {
        const z = z0 + (i / 11) * 3;
        P0.push([x + Math.cos(z) * r + Math.sin(tm / 260 + w * 3) * 8 * w, y + 4 - h * w + Math.sin(z) * r * 0.34]);
      }
      fita80(g, P0, 11 + 12 * w, pal, a * 0.85);
    }
  };
  const folhas = (g, x, y, R, tm, a, n = 12) =>
    soma(g, () => {
      for (let i = 0; i < n; i++) {
        const w = (tm / 760 + i / n) % 1,
          z = -tm / 150 + i * 2.4,
          d = R * (0.4 + 0.6 * w);
        comA(g, a * Math.sin(w * Math.PI), () =>
          fio(
            g,
            [
              [x + Math.cos(z) * d, y - 90 * w + Math.sin(z) * d * 0.36],
              [x + Math.cos(z + 0.24) * d, y + 2 - 90 * w + Math.sin(z + 0.24) * d * 0.36],
            ],
            [
              [4, pv[1], 0.5],
              [1.6, pv[3]],
            ],
          ),
        );
      }
    });
  classe80(
    'vento',
    'hv',
    {
      hv1: (s, t, c, hit) => {
        const r = rumo(s, t);
        golpe78(r.X, r.Y, 52, r.a - 1.9, V, { esc: 0 });
        golpe78(r.X, r.Y, 40, r.a + 1.2, V, { esc: 0, delay: 50, luz: 0.5 });
        setTimeout(() => {
          estouro78(r.X, r.Y, 34, V, { n: 12, life: 260 });
          if (s === P) shake(2);
          hit && hit();
        }, 85);
      },
      hv2: (s, t, c, hit) =>
        voa(
          s,
          t,
          c,
          220,
          V,
          52,
          (g, x, y, a, f) => {
            for (const l of [-1, 1]) asa80(g, x, y - 4, 60, l, V, 0.9, f);
          },
          (X, Y, a) => {
            golpe78(X, Y, 58, a - 1.8, V, { esc: 0 });
            golpe78(X, Y, 50, a + 0.8, V, { esc: 0, delay: 60 });
            estouro78(X, Y, 46, V);
            if (s === P) shake(4);
            hit && hit();
          },
        ),
      hv3: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          V,
          {
            spd: 0.7,
            w: 32,
            des: (g, x, y, a, tm) => {
              const F = cortes78(V, 0);
              g.imageSmoothingEnabled = true;
              for (let i = 0; i < 3; i++)
                em(g, x, y, tm / 42 + i * 2.094, 0.3, 0.3, () => {
                  colaLuz(g, F[4], 0.7, -128, -128);
                });
            },
          },
          (X, Y, a) => {
            for (let i = 0; i < 3; i++) risca78(X, Y, a + i * 1.05, 48, V, { esc: 0, w: 15, delay: i * 30, life: 260 });
            estouro78(X, Y, 42, V);
            if (s === P) shake(3);
            hit && hit();
          },
        ),
      /* 4 · Roda dos Ventos */
      hv4: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        for (let i = 0; i < 4; i++)
          golpe78(x, y + 2, R * (1 + i * 0.16), i * 1.57, V, {
            esc: 0,
            flat: 0.56,
            delay: i * 48,
            life: 300,
            luz: 0.7,
          });
        f3(560, (g, k, tm) => {
          const a = 1 - k;
          for (let j = 0; j < 7; j++) {
            const P0 = [],
              z0 = (j * TAU) / 7 + k * 3;
            for (let i = 0; i <= 8; i++) {
              const q = eo(k) * (0.4 + (0.6 * i) / 8),
                z = z0 + i * 0.13;
              P0.push([x + Math.cos(z) * R * 1.4 * q, y + Math.sin(z) * R * 0.8 * q]);
            }
            fita80(g, P0, 20, V, a);
          }
        });
        setTimeout(() => {
          aneis78(x, y + 8, R * 1.3, V, 2, 7);
          estouro78(x, y, 56, V);
          if (s === P) shake(5);
          hit && hit();
        }, 130);
      },
      /* 5 · Passo do Vento */
      hv5: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 50, V, 3, 4);
        f3(2400, (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.06, 0.2);
          for (const l of [-1, 1]) asa80(g, x + l * 7, y - 4, 27, l, V, 0.75 + 0.25 * Math.sin(tm / 90), a);
          for (let j = 0; j < 4; j++) {
            const P0 = [],
              z0 = -tm / 150 + j * 1.57;
            for (let i = 0; i <= 9; i++) {
              const z = z0 + i * 0.26,
                w = i / 9;
              P0.push([x + Math.cos(z) * (24 + 10 * w), y - 8 - 58 * ((tm / 900 + j / 4) % 1) + Math.sin(z) * 9]);
            }
            fita80(g, P0, 9, V, a * Math.sin(((tm / 900 + j / 4) % 1) * Math.PI));
          }
          glow3(x, y - 20, 60, pv[1], 0.4 * a);
        });
      },
      /* 6 · Quatro Ventos: um corte de cada lado */
      hv6: (s, t, c, hit) => {
        [0, 1, 2, 3].forEach(i => {
          const z = i * 1.571 + 0.4;
          f3(
            190,
            (g, k) => {
              const [X, Y] = ecen(t),
                P0 = [];
              for (let j = 0; j < 9; j++) {
                const q = clamp01(ei(k) - (8 - j) * 0.05),
                  d = 120 * (1 - q),
                  e = z + (1 - q) * 1.3;
                P0.push([X + Math.cos(e) * d, Y + Math.sin(e) * d * 0.8]);
              }
              fita80(g, P0, 25, V);
            },
            { delay: i * 75 },
          );
          setTimeout(
            () => {
              const [X, Y] = ecen(t);
              golpe78(X, Y, 40, z + 1.8, V, { esc: 0, life: 230 });
              estouro78(X, Y, 30, V, { n: 10, life: 240 });
            },
            i * 75 + 150,
          );
        });
        hit && setTimeout(hit, 80);
      },
      /* 7 · Olho do Furacão */
      hv7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        if (!c.start) {
          golpe78(x, y - rnd(0, 40), R, Math.random() * 6, V, { esc: 0, flat: 0.5, life: 220, luz: 0.6 });
          hit && setTimeout(hit, 40);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            selo80(g, x, y, R, V, env(k, 0.06, 0.12) * 0.7, tm * 3, 5);
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.08, 0.14);
          ciclone(g, x, y, R * 1.12, 132, tm, a, 10);
          folhas(g, x, y, R * 1.2, tm, a, 14);
          glow3(x, y - 50, R * 1.3, pv[1], 0.4 * a);
        });
      },
      /* 8 · Véu de Brisa */
      hv8: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 50, V, 2, 4);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.04, 0.1),
            u = mola3(clamp01(tm / 320));
          domo80(g, x, y - 2, 43 * u, V, a * 0.45, tm, { arcos: 0 });
          for (let j = 0; j < 6; j++) {
            const P0 = [],
              z0 = -tm / 260 + j * 1.05,
              inc = ((j % 3) - 1) * 0.5;
            for (let i = 0; i <= 13; i++) {
              const z = z0 + i * 0.23,
                X0 = Math.cos(z) * 46 * u,
                Y0 = Math.sin(z) * 17 * u;
              P0.push([x + X0, y - 2 + Y0 + X0 * inc]);
            }
            fita80(g, P0, 14, V, a * 0.85);
          }
        });
      },
      /* 9 · Sopro do Tufão */
      hv9: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          D = Math.hypot(ex - sx, ey - sy);
        f3(620, (g, k, tm) => {
          const f = k > 0.55 ? (1 - k) / 0.45 : 1,
            m = eo(Math.min(1, k * 3));
          em(g, sx, sy, a, 1, 1, () => {
            for (let j = 0; j < 4; j++) {
              const P0 = [],
                fa = j * 1.57;
              for (let i = 0; i <= 18; i++) {
                const q = (i / 18) * m,
                  r = 8 + 36 * q;
                P0.push([D * q, Math.sin(q * 6.5 - tm / 70 + fa) * r]);
              }
              fita80(g, P0, 25, V, f * 0.8);
            }
            soma(g, () => {
              for (let i = 0; i < 6; i++) {
                const w = (tm / 260 + i / 6) % 1;
                comA(g, f * (1 - w), () =>
                  em(g, D * w, 0, 0, 0.34, 1, () => {
                    g.strokeStyle = pv[2];
                    g.lineWidth = 3;
                    g.beginPath();
                    g.arc(0, 0, 12 + 36 * w, 0, TAU);
                    g.stroke();
                  }),
                );
              }
            });
          });
          glow3((sx + ex) / 2, (sy + ey) / 2, D * 0.6, pv[1], 0.35 * f);
        });
        setTimeout(() => {
          estouro78(ex, ey, 48, V);
          if (s === P) shake(4);
          hit && hit();
        }, 110);
      },
      /* 10 · DRAGÃO DO VENTO */
      hv10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          W0 = 1020;
        if (me) penumbra78(x, y, W0 + 900, 0.76, '#010b08');
        f3(
          W0 + 120,
          (g, k, tm) => selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), V, Math.min(1, k * 5), -tm * 1.6, 5),
          { ground: 1 },
        );
        const cam = q => {
          if (q < 0.72) {
            const w = q / 0.72,
              z = w * TAU * 1.7 + 2.4,
              r = R * (1.15 - 0.25 * w);
            return [x + Math.cos(z) * r, y + 10 - 210 * w + Math.sin(z) * r * 0.42];
          }
          const w = (q - 0.72) / 0.28,
            A = cam(0.7199),
            e = w * w;
          return [
            A[0] + (x - A[0]) * eio(Math.min(1, w * 1.3)),
            A[1] - 40 * Math.sin(Math.min(1, w * 1.6) * Math.PI) * (1 - w) + (y - 14 - A[1]) * e,
          ];
        };
        f3(W0, (g, k, tm) => {
          ciclone(g, x, y, R * 0.9, 190, tm, 0.5 * Math.min(1, k * 3), 7);
          serpe80(
            g,
            Array.from({ length: 34 }, (_, i) => cam(Math.max(0, k - (33 - i) * 0.0125))),
            40,
            V,
            Math.min(1, k * 6),
            78,
          );
          const e = cam(k);
          glow3(e[0], e[1], 120, pv[1], 0.8);
          folhas(g, x, y, R * 1.3, tm, 1, 16);
        });
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#d0ffe8', 0.32);
          }
          estouro78(x, y - 10, 160, V, { n: 50, life: 580 });
          pilares80(x, y + 8, 84, 330, V, { life: 760 });
          aneis78(x, y, R * 1.5, V, 3, 12);
          for (let i = 0; i < 4; i++)
            golpe78(x, y - 8, R * (1.1 + i * 0.16), i * 1.6, V, { esc: 0, flat: 0.58, delay: i * 55, life: 380 });
          f3(900, (g, k, tm) => ciclone(g, x, y, R * (1 + 0.7 * k), 200, tm * 1.4, 1 - k, 9));
          brasas78(x, y - 10, 46, V, { r: R * 0.5, v: 380, life: 1200, s: 1.3 });
        }, W0);
      },
    },
    [...prep78(V, 0), () => pena80t(V), () => drag80(V)],
  );

  classe80(
    'harmonia',
    'hh',
    {
      hh1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          H,
          { spd: 0.72, w: 30, des: (g, x, y, a, tm) => poe80(g, palma80(H), x, y, 44, a + 1.571, 1, 1, 0.35) },
          (X, Y, a) => {
            estouro78(X, Y, 42, H, { n: 18 });
            anelS(X, Y, a, 48, H);
            petalas80(X, Y, 7, H, { v: 60, life: 700 });
            hit && hit();
          },
        ),
      /* 2 · Respiração: a luz entra e floresce */
      hh2: (s, t, c, hit) => {
        f3(1100, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.3);
          if (k < 0.45) espiral80(g, x, y, 84, H, k * 1.4, tm, 16, -1, 0.8, a);
          else
            soma(g, () => {
              for (let i = 0; i < 3; i++) {
                const w = clamp01((k - 0.42 - i * 0.08) / 0.4);
                if (w > 0 && w < 1)
                  comA(g, 1 - w, () => oval(g, x, y, 20 + 58 * eo(w), 20 + 58 * eo(w), ph[2], 5 * (1 - w) + 0.5));
              }
            });
          soma(g, () => nucleo(g, H, x, y, 18 + 30 * Math.sin(Math.min(1, k * 1.2) * Math.PI), a));
          glow3(x, y, 70, ph[1], 0.6 * a);
        });
        setTimeout(() => {
          hit && hit();
          petalas80(...ecen(s), 14, H, { v: 74, up: 40, life: 1000 });
        }, 430);
      },
      hh3: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          H,
          {
            spd: 0.62,
            w: 20,
            lado: rnd(-60, 60),
            des: (g, x, y, a, tm) => {
              for (let i = 0; i < 5; i++)
                em(g, x, y, tm / 60 + (i * TAU) / 5, 1, 1, () => poe80(g, pet80(H), 0, -11, 24, 0, 1, 1, 0.4));
            },
          },
          (X, Y, a) => {
            golpe78(X, Y, 38, a - 1.6, H, { esc: 0, life: 230 });
            estouro78(X, Y, 32, H, { n: 12, life: 280 });
            petalas80(X, Y, 6, H, { v: 60, life: 640 });
            hit && hit();
          },
        ),
      /* 4 · Chuva de Cerejeira */
      hh4: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 48, H, 2, 4);
        f3(3200, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.2),
            im = pet80(H);
          g.imageSmoothingEnabled = true;
          soma(g, () => nucleo(g, H, x, y, 24 + 4 * Math.sin(tm / 200), a * 0.5));
          for (let i = 0; i < 16; i++) {
            const w = (tm / 1700 + i / 16) % 1,
              z = i * 2.4 + w * 2.4,
              d = 22 + 28 * Math.sin(w * Math.PI),
              X = x + Math.cos(z) * d,
              Y = y - 58 + 94 * w + Math.sin(z) * 8;
            comA(g, a * Math.sin(w * Math.PI), () =>
              em(g, X, Y, z * 2, 1, 0.4 + 0.6 * Math.abs(Math.sin(tm / 210 + i)), () =>
                colaInteira(g, im, -5.5, -11, 11, 22),
              ),
            );
          }
          glow3(x, y, 66, ph[1], 0.45 * a);
        });
      },
      /* 5 · Bolha de Paz */
      hh5: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 50, H, 2, 4);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 340)),
            L = [0, 1, 2, 3, 4, 5]
              .map(i => {
                const z = tm / 1200 + (i * TAU) / 6;
                return [x + Math.cos(z) * 47, y + 4 + Math.sin(z) * 15, Math.sin(z), Math.cos(z)];
              })
              .sort((p, q) => p[2] - q[2]);
          let f = 0;
          for (const q of L) {
            if (!f && q[2] > 0) {
              f = 1;
              domo80(g, x, y - 2, (45 + 1.4 * Math.sin(tm / 300)) * u, H, a * 0.8, tm, { arcos: 3 });
            }
            poe80(g, pet80(H), q[0], q[1], 34 * u, q[3] * 0.7, 1, a * (q[2] < 0 ? 0.5 : 1), 0.3);
          }
        });
      },
      /* 6 · Maré Serena */
      hh6: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        for (let q = 0; q < 3; q++)
          f3(
            620,
            (g, k, tm) => {
              const e = eo(k),
                n = 26;
              for (let j = 0; j < 2; j++) {
                const P0 = [];
                for (let i = 0; i <= n; i++) {
                  const z = (i / n) * TAU + j * Math.PI + k * 1.4,
                    r = R * 1.25 * e * (1 + 0.05 * Math.sin(z * 6 + tm / 60));
                  P0.push([x + Math.cos(z) * r, y + 6 + Math.sin(z) * r * 0.52 - 15 * Math.sin(k * Math.PI)]);
                }
                fita80(g, P0, 27 * (1 - k * 0.6), H, 1 - k);
              }
            },
            { delay: q * 120 },
          );
        setTimeout(() => {
          estouro78(x, y, 54, H);
          petalas80(x, y, 16, H, { v: R * 1.2 });
          if (s === P) shake(4);
          hit && hit();
        }, 140);
      },
      /* 7 · Jardim de Luz */
      hh7: (s, t, c, hit, sk) => {
        const R = sk.rad * T;
        if (!c.start) {
          const [x, y] = efeet(s);
          aneis78(x, y, R, H, 1, 4);
          petalas80(x, y - 4, 7, H, { v: R * 0.9, up: 40, life: 900 });
          hit && setTimeout(hit, 50);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            const [x, y] = efeet(s),
              a = env(k, 0.05, 0.1),
              u = eo(clamp01(tm / 500));
            comA(g, a * 0.45, () => colaInteira(g, MANCHA78, x - R * 1.4, y - R * 0.72, R * 2.8, R * 1.44));
            selo80(g, x, y, R * u, H, a * 0.9, tm * 0.8, 6);
            em(g, x, y, 0, 1, 0.5, () => {
              const im = pet80(H);
              g.imageSmoothingEnabled = true;
              for (const [n, r, l] of [
                [8, 0.5, 0.52],
                [8, 0.26, 0.4],
              ])
                for (let i = 0; i < n; i++)
                  em(g, 0, 0, (i / n) * TAU + (tm / 4000) * (n === 8 && r > 0.4 ? 1 : -1) + r * 3, 1, 1, () =>
                    comA(g, a * 0.8, () =>
                      colaInteira(g, im, -R * l * 0.27 * u, -R * (r + l * 0.8) * u, R * l * 0.54 * u, R * l * u),
                    ),
                  );
            });
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.05, 0.1);
          soma(g, () => {
            for (let i = 0; i < 14; i++) {
              const w = (tm / 1500 + i / 14) % 1,
                z = i * 2.4,
                d = R * 0.9 * Math.sqrt((i + 0.5) / 14);
              comA(g, a * Math.sin(w * Math.PI), () =>
                nucleo(g, H, x + Math.cos(z) * d, y + Math.sin(z) * d * 0.5 - 54 * w, 6, 1),
              );
            }
          });
          glow3(x, y, R * 1.1, ph[1], 0.35 * a);
        });
      },
      /* 8 · Mente Vazia: mandala atrás do corpo */
      hh8: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 50, H, 2, 4);
        f3(2600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.2),
            u = mola3(clamp01(tm / 420)),
            im = pet80(H),
            Y = y - 8;
          g.imageSmoothingEnabled = true;
          for (const [n, r, l, v] of [
            [12, 34, 32, 3200],
            [8, 20, 24, -2600],
          ])
            for (let i = 0; i < n; i++)
              em(g, x, Y, (i / n) * TAU + tm / v, u, u, () =>
                comA(g, a * 0.6, () => colaInteira(g, im, -l * 0.24, -r - l * 0.8, l * 0.48, l)),
              );
          soma(g, () => {
            for (const [r, w] of [
              [36, 1.6],
              [60, 2.4],
            ])
              comA(g, a, () => {
                g.strokeStyle = ph[2];
                g.lineWidth = w;
                g.beginPath();
                g.arc(x, Y, r * u, 0, TAU);
                g.stroke();
              });
          });
          glow3(x, Y, 84, ph[1], 0.5 * a);
        });
      },
      /* 9 · Aurora */
      hh9: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          D = Math.hypot(ex - sx, ey - sy),
          cor = ['#ff5ab4', '#c86aff', '#6ab4ff', '#6affd0'];
        f3(900, (g, k, tm) => {
          const m = eo(Math.min(1, k * 3)),
            f = k > 0.55 ? (1 - k) / 0.45 : 1,
            n = 26;
          soma(g, () => {
            for (let j = 0; j < 4; j++)
              for (let i = 0; i < n; i++) {
                const q = (i / n) * m,
                  x = sx + (ex - sx) * q,
                  o = Math.sin(q * 7 - tm / 160 + j * 0.8) * 10,
                  y = sy + (ey - sy) * q + 14 + o - j * 3,
                  h = (70 + 24 * Math.sin(q * 11 + tm / 130 + j * 2)) * (1 - j * 0.1),
                  w = (Math.abs(ex - sx) / n) * m + 4;
                const l = g.createLinearGradient(0, y, 0, y - h);
                l.addColorStop(0, cor[j]);
                l.addColorStop(1, 'rgba(0,0,0,0)');
                g.globalAlpha = f * 0.15;
                g.fillStyle = l;
                g.fillRect(x - w / 2 + (j - 1.5) * 3, y - h, w * 1.3, h);
              }
            g.globalAlpha = f;
            for (let j = 0; j < 2; j++)
              fio(
                g,
                Array.from({ length: 20 }, (_, i) => {
                  const q = (i / 19) * m;
                  return [sx + (ex - sx) * q, sy + (ey - sy) * q + 14 + Math.sin(q * 7 - tm / 160 + j * 0.8) * 10];
                }),
                [
                  [7, ph[1], 0.5],
                  [2.4, ph[3]],
                ],
              );
          });
          glow3((sx + ex) / 2, (sy + ey) / 2, D * 0.6, ph[1], 0.45 * f);
        });
        setTimeout(() => {
          estouro78(ex, ey, 46, H);
          if (s === P) shake(4);
          hit && hit();
        }, 130);
      },
      /* 10 · LÓTUS INFINITO */
      hh10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          W0 = 1000;
        if (me) penumbra78(x, y, W0 + 900, 0.74, '#0e020a');
        f3(
          W0 + 120,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), H, Math.min(1, k * 5), tm, 8);
            em(g, x, y, 0, 1, 0.5, () => {
              const im = pet80(H),
                u = eo(clamp01(tm / 700));
              g.imageSmoothingEnabled = true;
              for (let i = 0; i < 16; i++)
                em(g, 0, 0, (i / 16) * TAU + tm / 3000, 1, 1, () =>
                  comA(g, u * 0.85, () => colaInteira(g, im, -R * 0.15, -R * 1.02 * u, R * 0.3, R * 0.62 * u)),
                );
            });
          },
          { ground: 1 },
        );
        f3(W0 + 260, (g, k, tm) => {
          const u = eo(clamp01((tm - 80) / 520)),
            ab = eio(clamp01((tm - 420) / 480)),
            f = tm > W0 ? 1 - (tm - W0) / 260 : 1,
            z = R * (0.95 + 0.12 * Math.sin(tm / 160) * (1 - ab)) * (tm > W0 ? 1 + (tm - W0) / 700 : 1);
          if (tm < W0) espiral80(g, x, y - 40, R * 1.5, H, k * 1.4, tm, 18, -1, 0.6);
          lotus80(g, x, y + 24, z * u, H, 0.12 + 0.88 * ab, u * f);
          const l = clamp01((tm - 600) / 300);
          if (l > 0) {
            pilar80(g, x, y - 20, 46 * l, 300, H, l * f);
            soma(g, () => nucleo(g, H, x, y - 26, 70 * l, f));
          }
          glow3(x, y - 40, R * 1.4, ph[1], 0.7 * u * f);
        });
        for (let i = 0; i < 5; i++)
          setTimeout(() => petalas80(x, y - 30, 8, H, { v: R * 1.4, up: 60, life: 1200, s: 13 }), 260 + i * 140);
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(18);
            flash('#ffe0f0', 0.34);
          }
          estouro78(x, y - 16, 155, H, { n: 48, life: 580 });
          pilares80(x, y + 8, 84, 330, H, { life: 780 });
          aneis78(x, y, R * 1.5, H, 3, 12);
          petalas80(x, y - 14, 46, H, { v: R * 2, up: 50, life: 1600, s: 15 });
          brasas78(x, y - 14, 40, H, { r: R * 0.5, v: 340, life: 1200, s: 1.3 });
        }, W0);
      },
    },
    [() => palma80(H), () => pet80(H), ...prep78(H, 0)],
  );
}
