import './necromante.js'; // ordem de carga
import { colaInteira } from '../../desenho/carimbos.js';
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { flash, shake, ecen, efeet, rnd } from '../../efeitos/particulas.js';
import { TAU, ei, glow3, clamp01, f3, eo, oval, ePuffs, hsh, PAL3 } from '../../efeitos/pecas.js';
import { EST, SPG } from '../receitas.js';
import { em, comA, soma, env, nucleo, eio, mola3, rumo, fio } from '../desenho/base.js';
import {
  brasas78,
  aneis78,
  estouro78,
  penumbra78,
  MANCHA78,
  risca78,
  sombra78,
  golpe78,
  trinca78,
  racha78,
} from '../../efeitos/luz-golpes.js';
import {
  lamina80,
  pena80t,
  mar80t,
  esc80t,
  pilares80,
  martelo80,
  feixe80,
  selo80,
  asa80,
  espada80,
  pilar80,
  espiral80,
  fita80,
  domo80,
  escudo80,
  tiro80,
  classe80,
  poca78,
  prep78,
  tufos80,
  espinho80,
  poca80,
  plasma80,
  corrente80,
  mur80t,
  muro80,
} from '../../efeitos/luz-formas.js';
/* GUARDIÃO v80 — Bastião (muralha azul), Vingança (ferro em brasa) e Juramento (ouro sagrado), em luz. Números iguais. */
PAL3.real = ['#061236', '#2a5ee0', '#84beff', '#fff8e0'];
PAL3.brasao = ['#1a0300', '#b81e08', '#ff6024', '#ffeec0'];
PAL3.sacro = ['#2a1a02', '#d08c10', '#ffe280', '#ffffff'];
for (const k of ['real', 'brasao', 'sacro']) {
  SPG[k] = 'escudo';
  EST[k] = 'luz';
}
{
  const B = 'real',
    V = 'brasao',
    J = 'sacro',
    pb = PAL3.real,
    pv = PAL3.brasao,
    pj = PAL3.sacro,
    eu = (s, t) => s === P || t === P;
  const rachas = (x, y, n, R, pal, o) => {
    for (let i = 0; i < n; i++)
      racha78(trinca78(x, y, (i / n) * TAU + rnd(0, 0.4), R, 7), 6, pal, o || { h: 40, life: 1100 });
  };
  const avanca = (s, t, c, VV, pal, des, fim) => {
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
      fita80(g, L, 66, pal, f);
      des(g, x, y, a, f, tm);
      glow3(x, y, 74, PAL3[pal][1], 0.7 * f);
    });
    setTimeout(() => fim(X, Y, a), VV);
  };
  classe80(
    'bastiao',
    'tb',
    {
      /* 1 · Pancada: o escudo de luz bate de frente */
      tb1: (s, t, c, hit) => {
        const r = rumo(s, t);
        f3(300, (g, k) => {
          const u = k < 0.35 ? ei(k / 0.35) : 1,
            f = k > 0.5 ? (1 - k) / 0.5 : 1,
            x = r.X - Math.cos(r.a) * (54 * (1 - u) + 12),
            y = r.Y - Math.sin(r.a) * (54 * (1 - u) + 12);
          escudo80(g, x, y, 25 + 4 * u, B, f, Math.cos(r.a) * 0.12, 0.82);
        });
        setTimeout(() => {
          estouro78(r.X, r.Y, 40, B, { n: 16 });
          for (let i = -1; i < 2; i++)
            golpe78(r.X, r.Y, 38 + i * 9, r.a - 0.9, B, { esc: 0, life: 210, delay: 20 + i * 20, luz: 0.4 });
          if (s === P) shake(2.5);
          hit && hit();
        }, 105);
      },
      /* 2 · Falange: quatro escudos fecham em volta */
      tb2: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 54, B, 2, 5);
        f3(2300, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.06, 0.2),
            e = 1 - eo(Math.min(1, tm / 300)),
            L = [0, 1, 2, 3]
              .map(i => {
                const z = tm / 900 + (i * TAU) / 4;
                return [x + Math.cos(z) * (45 + 60 * e), y + 3 + Math.sin(z) * (17 + 24 * e), Math.sin(z), Math.cos(z)];
              })
              .sort((p, q) => p[2] - q[2]);
          for (const q of L)
            escudo80(g, q[0], q[1], 24, B, a * (q[2] < 0 ? 0.5 : 0.95), 0, 0.35 + 0.65 * Math.abs(q[2]));
          glow3(x, y, 70, pb[1], 0.45 * a);
        });
      },
      /* 3 · Investida: um escudo enorme abre caminho */
      tb3: (s, t, c, hit) =>
        avanca(
          s,
          t,
          c,
          230,
          B,
          (g, x, y, a, f, tm) => {
            const l = Math.cos(a) < 0 ? -1 : 1;
            escudo80(g, x + Math.cos(a) * 20, y + Math.sin(a) * 20, 38, B, f, l * 0.1, 0.62);
            soma(g, () => {
              for (let i = 0; i < 7; i++) {
                const o = (i - 3) * 9,
                  w = (tm / 90 + i * 0.37) % 1;
                comA(g, f * (1 - w), () =>
                  fio(
                    g,
                    [
                      [x - Math.cos(a) * w * 70 - Math.sin(a) * o, y - Math.sin(a) * w * 70 + Math.cos(a) * o],
                      [
                        x - Math.cos(a) * (w * 70 + 26) - Math.sin(a) * o,
                        y - Math.sin(a) * (w * 70 + 26) + Math.cos(a) * o,
                      ],
                    ],
                    [[3, pb[2]]],
                  ),
                );
              }
            });
          },
          (X, Y) => {
            estouro78(X, Y, 66, B, { n: 26 });
            aneis78(X, Y + 16, 70, B, 2, 7);
            rachas(X, Y + 16, 5, 58, B);
            ePuffs(X, Y + 16, 7, 26, '#3a4050', '#aab6d0', { up: 14, life: 620 });
            if (s === P) shake(7);
            hit && hit();
          },
        ),
      /* 4 · Chamado do Rei: a gravidade puxa todos */
      tb4: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        f3(260, (g, k, tm) => {
          espiral80(g, x, y, R * 1.3, B, k, tm, 20, -1, 0.6);
          selo80(g, x, y + 8, R * (1.15 - 0.4 * k), B, k, tm * 3, 8);
        });
        setTimeout(() => {
          pilares80(x, y + 10, 30, 200, B, { life: 620 });
          f3(620, (g, k) => {
            const u = eo(Math.min(1, k * 3));
            escudo80(g, x, y - 46 - 20 * u, 30 * u, B, k > 0.5 ? (1 - k) * 2 : 1);
          });
          estouro78(x, y, 60, B, { n: 26 });
          aneis78(x, y + 8, R * 1.15, B, 3, 7);
          if (s === P) shake(6);
          hit && hit();
        }, 200);
      },
      /* 5 · Armadura de Favos */
      tb5: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, B, 2, 5);
        sombra78(...ecen(s), 80, 1000, 0.5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320));
          domo80(g, x, y - 2, 45 * u, B, a * 0.55, tm, { arcos: 0 });
          em(g, x, y - 2, 0, 1, 1, () => {
            for (let r = -2; r <= 2; r++)
              for (let q = -2; q <= 2; q++) {
                const hx = (q + (r & 1) * 0.5) * 19,
                  hy = r * 16.5,
                  d = Math.hypot(hx, hy);
                if (d > 42) continue;
                const b = Math.pow(Math.max(0, Math.sin(tm / 230 - d * 0.07 + hsh(q * 7 + r))), 5),
                  ap = clamp01(tm / 60 - d * 0.06);
                soma(g, () =>
                  comA(g, a * ap * (0.3 + 0.7 * b), () => {
                    const S0 = 1 - d / 190;
                    g.lineWidth = 1.7;
                    g.strokeStyle = pb[2];
                    g.fillStyle = pb[1];
                    g.beginPath();
                    for (let i = 0; i < 6; i++) {
                      const z = (i * TAU) / 6 + Math.PI / 6;
                      g.lineTo(hx + Math.cos(z) * 9.6 * S0, hy + Math.sin(z) * 9.6 * S0);
                    }
                    g.closePath();
                    g.stroke();
                    comA(g, 0.3 + 0.35 * b, () => g.fill());
                  }),
                );
              }
          });
        });
      },
      /* 6 · Quebra-Terra: o escudo crava e abre quatro fendas acesas */
      tb6: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        f3(760, (g, k) => {
          const u = k < 0.2 ? ei(k / 0.2) : 1;
          escudo80(g, x, y - 14 - 150 * (1 - u), 40, B, k > 0.6 ? (1 - k) / 0.4 : 1);
        });
        setTimeout(() => {
          for (let i = 0; i < 4; i++) {
            const z = (i * TAU) / 4 + 0.78;
            racha78(trinca78(x, y + 12, z, R * 1.25, 9), 12, B, { h: 90, life: 1300, ab: 160 });
            for (let j = 1; j < 5; j++)
              pilares80(x + (Math.cos(z) * R * 1.1 * j) / 4, y + 12 + (Math.sin(z) * R * 0.55 * j) / 4, 16, 110, B, {
                delay: j * 34,
                life: 420,
              });
          }
          estouro78(x, y + 4, 74, B, { n: 28 });
          aneis78(x, y + 12, R * 1.2, B, 2, 8);
          ePuffs(x, y + 12, 9, 34, '#3a4050', '#aab6d0', { up: 16, life: 700 });
          if (s === P) shake(8);
          hit && hit();
        }, 150);
      },
      /* 7 · Cidadela: torres de luz erguem um domo */
      tb7: (s, t, c, hit) => {
        hit && hit();
        const [X, Y] = efeet(s);
        aneis78(X, Y, 70, B, 3, 6);
        rachas(X, Y, 6, 60, B);
        f3(2800, (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.05, 0.2),
            u = mola3(clamp01(tm / 360)),
            L = [0, 1, 2, 3, 4, 5]
              .map(i => {
                const z = (i * TAU) / 6 + 0.5;
                return [x + Math.cos(z) * 58, y + Math.sin(z) * 26, Math.sin(z)];
              })
              .sort((p, q) => p[1] - q[1]);
          let feito = 0;
          for (const q of L) {
            if (!feito && q[2] > 0) {
              feito = 1;
              domo80(g, x, y - 32, 56 * u, B, a * 0.6, tm, { arcos: 3 });
            }
            muro80(g, q[0], q[1] + 6, 40, 62 * u, B, a * (q[2] < 0 ? 0.75 : 0.8));
          }
          glow3(x, y - 20, 90, pb[1], 0.5 * a);
        });
      },
      /* 8 · Escudo Errante: gira e ricocheteia */
      tb8: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          B,
          {
            spd: 0.72,
            w: 34,
            lado: rnd(-26, 26),
            des: (g, x, y, a, tm) => {
              em(g, x, y, 0, 1, 0.62, () => {
                escudo80(g, 0, 0, 21, B, 1, tm / 46);
                soma(g, () =>
                  comA(g, 0.8, () => {
                    g.lineWidth = 3;
                    g.strokeStyle = pb[2];
                    g.beginPath();
                    g.arc(0, 0, 27, tm / 40, tm / 40 + 4);
                    g.stroke();
                  }),
                );
              });
            },
          },
          (X, Y, a) => {
            estouro78(X, Y, 42, B, { n: 18 });
            golpe78(X, Y, 44, a, B, { esc: 0, life: 230 });
            if (s === P) shake(2);
            hit && hit();
          },
        ),
      /* 9 · Bastião Sagrado: quatro muros em pé que vigiam */
      tb9: (s, t, c, hit, sk) => {
        const R = sk.rad * T;
        if (!c.start) {
          const [x, y] = efeet(s);
          aneis78(x, y, R, B, 1, 5);
          for (let i = 0; i < 3; i++) {
            const z = Math.random() * TAU;
            pilares80(x + Math.cos(z) * R * 0.7, y + Math.sin(z) * R * 0.35, 11, 90, B, { life: 380 });
          }
          hit && setTimeout(hit, 50);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            const [x, y] = efeet(s);
            selo80(g, x, y, R, B, env(k, 0.04, 0.08) * 0.85, tm, 8);
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.04, 0.08),
            u = mola3(clamp01(tm / 340));
          for (let i = 0; i < 8; i++) {
            const z = (i * TAU) / 8 + 0.39 + tm / 5200,
              q = Math.sin(z);
            muro80(
              g,
              x + Math.cos(z) * R * 0.96,
              y + q * R * 0.48 + 4,
              30,
              (34 + 9 * Math.pow(Math.abs(Math.sin(tm / 500 + i)), 3)) * u,
              B,
              a * (q < 0 ? 0.7 : 0.9),
            );
          }
        });
      },
      /* 10 · MURALHA ETERNA */
      tb10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          W0 = 960;
        if (me) penumbra78(x, y, W0 + 900, 0.74, '#02060f');
        f3(
          W0 + 120,
          (g, k, tm) => selo80(g, x, y + 8, R * 1.05 * eo(Math.min(1, k * 2.6)), B, Math.min(1, k * 5), tm * 1.3, 8),
          { ground: 1 },
        );
        [0, 1, 2].forEach(j =>
          setTimeout(
            () => {
              aneis78(x, y + 8, R * (0.45 + 0.3 * j), B, 1, 7);
              if (me) shake(4 + j * 2);
            },
            60 + j * 230,
          ),
        );
        f3(W0 + 90, (g, k, tm) => {
          const f = tm > W0 ? 1 - (tm - W0) / 90 : 1,
            L = [];
          for (let j = 0; j < 3; j++) {
            const n = 7 + j * 4,
              u = mola3(clamp01((tm - 60 - j * 230) / 260));
            if (u <= 0) continue;
            for (let i = 0; i < n; i++) {
              const z = (i / n) * TAU + j * 0.4 + tm / (j % 2 ? 2600 : -2600),
                r = R * (0.38 + 0.31 * j);
              L.push([x + Math.cos(z) * r, y + 12 + Math.sin(z) * r * 0.5, 40 + 5 * j, (44 + 12 * j) * u, Math.sin(z)]);
            }
          }
          L.sort((p, q) => p[1] - q[1]);
          for (const q of L) muro80(g, q[0], q[1], q[2], q[3], B, f * (q[4] < 0 ? 0.72 : 0.9));
          const w = clamp01((tm - 560) / 300);
          if (w > 0) {
            escudo80(g, x, y - 96, 58 * eo(w), B, f * w, 0, 1, 0.4 + 0.5 * w);
            glow3(x, y - 90, 130, pb[1], 0.8 * w);
          }
        });
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#d6e6ff', 0.34);
          }
          estouro78(x, y - 10, 160, B, { n: 50, life: 580 });
          pilares80(x, y + 12, 84, 330, B, { life: 780 });
          aneis78(x, y + 8, R * 1.45, B, 3, 12);
          rachas(x, y + 10, 9, R * 1.2, B, { h: 90, life: 1700 });
          for (let i = 0; i < 14; i++) {
            const z = (i / 14) * TAU;
            pilares80(x + Math.cos(z) * R * 0.9, y + 10 + Math.sin(z) * R * 0.45, 18, 170, B, {
              delay: 40 + i * 12,
              life: 520,
            });
          }
          brasas78(x, y - 10, 50, B, { r: R * 0.5, v: 380, life: 1200, s: 1.4 });
        }, W0);
      },
    },
    [() => esc80t(B), () => mur80t(B), ...prep78(B, 0)],
  );

  classe80(
    'vinganca',
    'tv',
    {
      /* 1 · Revide: quanto mais ferido, mais forte */
      tv1: (s, t, c, hit) => {
        const r = rumo(s, t),
          f = 1 + 0.35 * (1 - (s.hp || 1) / (s.maxHp || s.mhp || s.hp || 1)),
          z = isFinite(f) ? f : 1;
        golpe78(r.X, r.Y, 58 * z, r.a - 2, V, { esc: 0.4 });
        golpe78(r.X, r.Y, 46 * z, r.a + 0.7, V, { esc: 0.4, delay: 60, luz: 0.6 });
        setTimeout(() => {
          estouro78(r.X, r.Y, 40 * z, V, { n: 16 });
          brasas78(r.X, r.Y, 11, V, { ang: r.a, ab: 1, v: 220, g: 260 });
          if (s === P) shake(2.5);
          hit && hit();
        }, 85);
      },
      /* 2 · Coroa de Espinhos: anel de espinhos em brasa gira no corpo */
      tv2: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 50, V, 2, 5);
        f3(2400, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.06, 0.2),
            u = mola3(clamp01(tm / 300)),
            n = 14,
            L = [];
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + tm / 1100;
            L.push([Math.cos(z), Math.sin(z)]);
          }
          L.sort((p, q) => p[1] - q[1]);
          for (const [cx, sy] of L) {
            const X = x + cx * 36,
              Y = y + 6 + sy * 14,
              l = 27 * u,
              P0 = [0, 0.25, 0.5, 0.75, 1].map(q => [X + cx * l * q, Y + sy * l * 0.4 * q - 13 * q * q]).reverse();
            fita80(g, P0, 13, V, a * (sy < 0 ? 0.5 : 1));
          }
          glow3(x, y, 62, pv[1], 0.5 * a);
        });
      },
      /* 3 · Corrente Ardente: prende, puxa a vida de volta */
      tv3: (s, t, c, hit) => {
        f3(620, (g, k, tm) => {
          const A1 = ecen(s),
            [X, Y] = ecen(t),
            u = eo(Math.min(1, k * 4.5)),
            a = k > 0.7 ? (1 - k) / 0.3 : 1,
            hx = A1[0] + (X - A1[0]) * u,
            hy = A1[1] + (Y - A1[1]) * u,
            z = Math.atan2(Y - A1[1], X - A1[0]);
          corrente80(g, A1[0], A1[1], hx, hy, V, u < 1 ? tm * 3 : -tm * 3, a, 1.15);
          espada80(g, hx + Math.cos(z) * 12, hy + Math.sin(z) * 12, z, 44, V, { tipo: 'lanca', ponta: 1, a });
          if (u >= 1)
            soma(g, () => {
              nucleo(g, V, ...A1, 26, a * 0.6);
              nucleo(g, V, X, Y, 22, a * 0.7);
            });
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          estouro78(X, Y, 42, V, { n: 18 });
          brasas78(X, Y, 14, V, { ang: Math.atan2(ecen(s)[1] - Y, ecen(s)[0] - X), ab: 0.5, v: 300 });
          hit && hit();
        }, 140);
      },
      /* 4 · Correntes da Punição */
      tv4: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          n = 8;
        f3(720, (g, k, tm) => {
          const u = k < 0.3 ? eo(k / 0.3) : 1 - ei((k - 0.3) / 0.7) * 0.8,
            a = k > 0.75 ? (1 - k) / 0.25 : 1;
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + 0.2 + (k > 0.3 ? (k - 0.3) * 0.7 : 0),
              X = x + Math.cos(z) * R * 1.12 * u,
              Y = y + Math.sin(z) * R * 0.72 * u;
            corrente80(g, x, y - 4, X, Y, V, k < 0.3 ? tm * 3 : -tm * 4, a, 1);
            espada80(g, X + Math.cos(z) * 9, Y + Math.sin(z) * 9, z, 34, V, { tipo: 'lanca', ponta: 1, a });
          }
          soma(g, () => nucleo(g, V, x, y - 4, 34, a * 0.8));
          glow3(x, y, R, pv[1], 0.5 * a);
        });
        setTimeout(() => {
          estouro78(x, y - 4, 56, V);
          aneis78(x, y + 10, R * 1.15, V, 2, 7);
          if (s === P) shake(6);
          hit && hit();
        }, 200);
      },
      /* 5 · Fúria Ardente: a brasa sai do corpo em espiral */
      tv5: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        f3(820, (g, k, tm) => {
          const a = k > 0.6 ? (1 - k) / 0.4 : 1;
          for (let j = 0; j < 5; j++) {
            const P0 = [],
              z0 = (j * TAU) / 5 + tm / 260,
              m = eo(Math.min(1, k * 1.6));
            for (let i = 0; i <= 12; i++) {
              const q = (i / 12) * m;
              P0.push([
                x + Math.cos(z0 + q * 2.6) * R * 1.15 * q,
                y + Math.sin(z0 + q * 2.6) * R * 0.68 * q - 16 * Math.sin(q * Math.PI),
              ]);
            }
            fita80(g, P0, 30, V, a);
          }
          glow3(x, y, R * 1.2, pv[1], 0.5 * a);
        });
        setTimeout(() => {
          estouro78(x, y - 4, 70, V, { n: 30 });
          aneis78(x, y + 10, R * 1.2, V, 3, 8);
          tufos80(x, y, 8, V, { r: R * 0.6, s: 36, esc: 1 });
          brasas78(x, y - 6, 34, V, { v: 300, flat: 0.6 });
          if (s === P) shake(6);
          hit && hit();
        }, 110);
      },
      /* 6 · Pacto de Ferro */
      tv6: (s, t, c, hit) => {
        hit && hit();
        const [X, Y] = efeet(s);
        rachas(X, Y, 6, 62, V, { h: 70, life: 1700 });
        pilares80(X, Y, 44, 210, V, { life: 720 });
        estouro78(X, Y - 26, 56, V);
        f3(2100, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.1, 0.25);
          for (const l of [-1, 1])
            for (let j = 0; j < 3; j++) {
              const P0 = [],
                b = 1 + 0.12 * Math.sin(tm / 90 + j);
              for (let i = 0; i <= 8; i++) {
                const q = i / 8;
                P0.push([
                  x + l * (10 + (22 + j * 9) * q),
                  y + 18 - j * 14 - (34 + j * 9) * q * b - 10 * Math.sin(q * 3 + tm / 100 + j),
                ]);
              }
              fita80(g, P0.reverse(), 22, V, a * 0.85);
            }
          soma(g, () => nucleo(g, V, x, y, 32, a * 0.5));
          glow3(x, y, 72, pv[1], 0.55 * a);
        });
      },
      /* 7 · Meteoro de Ferro: a bola em brasa gira e esmaga */
      tv7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          W0 = 380,
          r0 = ecen(s);
        f3(W0, (g, k, tm) => {
          const e = k * k,
            X = r0[0] + (x - r0[0]) * eio(k),
            Y = r0[1] + (y - r0[1]) * eio(k) - 150 * Math.sin(Math.min(1, k * 1.05) * Math.PI * 0.97) * (1 - e * 0.3);
          corrente80(g, r0[0], r0[1], X, Y, V, tm, 0.8, 0.9);
          for (let i = 0; i < 9; i++) {
            const z = (i / 9) * TAU + tm / 70;
            espada80(g, X + Math.cos(z) * 34, Y + Math.sin(z) * 34, z, 30, V, { tipo: 'lanca', ponta: 1 });
          }
          plasma80(g, X, Y, 24, V, tm, 1, 1);
          glow3(X, Y, 80, pv[1], 0.8);
        });
        f3(W0, (g, k) => comA(g, k, () => oval(g, x, y, R * (1.4 - 0.4 * k), R * 0.5 * (1.4 - 0.4 * k), pv[2], 2)), {
          ground: 1,
        });
        setTimeout(() => {
          estouro78(x, y - 10, 92, V, { n: 38, life: 480 });
          aneis78(x, y, R * 1.35, V, 3, 9);
          rachas(x, y, 7, R * 1.2, V, { h: 70, life: 1300 });
          ePuffs(x, y, 8, R * 0.6, '#3a1a10', '#c08060', { up: 18, life: 700 });
          brasas78(x, y - 10, 30, V, { v: 320, g: 300, s: 1.3 });
          if (s === P) shake(9);
          hit && hit();
        }, W0);
      },
      /* 8 · Couraça Incandescente */
      tv8: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 50, V, 2, 5);
        sombra78(...ecen(s), 80, 1000, 0.5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320));
          domo80(g, x, y - 2, 45 * u, V, a * 0.75, tm, { arcos: 4 });
          for (let i = 0; i < 5; i++) {
            const z = tm / 1500 + (i * TAU) / 5,
              q = Math.sin(z);
            espada80(g, x + Math.cos(z) * 50, y - 34 * u + q * 12, 1.571, 74, V, {
              ponta: 0,
              tipo: 'espada',
              a: a * (q < 0 ? 0.4 : 0.95),
            });
          }
        });
      },
      /* 9 · Três Sentenças */
      tv9: (s, t, c, hit) => {
        [0, 1, 2].forEach(i => {
          const z = -2.2 + i * 0.63,
            d = i * 80;
          f3(
            170,
            (g, k) => {
              const [X, Y] = ecen(t),
                e = ei(k),
                l = 150 * (1 - e);
              fita80(
                g,
                Array.from({ length: 8 }, (_, j) => {
                  const q = l + (7 - j) * 11 * (1 - k * 0.3);
                  return [X + Math.cos(z) * q, Y + Math.sin(z) * q];
                }),
                20,
                V,
                k,
              );
              espada80(g, X + Math.cos(z) * l, Y + Math.sin(z) * l, z + Math.PI, 104, V, { tipo: 'lanca', ponta: 1 });
            },
            { delay: Math.max(0, d - 60) },
          );
          setTimeout(() => {
            const [X, Y] = ecen(t);
            estouro78(X, Y, 38, V, { n: 14, life: 280 });
            risca78(X, Y, z, 50, V, { esc: 0, w: 14, life: 240 });
            if (s === P) shake(2);
          }, d + 105);
        });
        hit && setTimeout(hit, 90);
        f3(
          560,
          (g, k) => {
            const [X, Y] = ecen(t);
            for (let i = 0; i < 3; i++) {
              const z = -2.2 + i * 0.63;
              espada80(g, X + Math.cos(z) * 4, Y + Math.sin(z) * 4, z + Math.PI, 104, V, {
                tipo: 'lanca',
                ponta: 1,
                a: 1 - k,
              });
            }
          },
          { delay: 270 },
        );
      },
      /* 10 · JARDIM DA DOR: os espinhos em brasa rasgam a terra em ondas */
      tv10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          W0 = 940;
        if (me) penumbra78(x, y, W0 + 900, 0.78, '#0c0200');
        f3(
          W0 + 100,
          (g, k, tm) => {
            selo80(g, x, y + 8, R * 1.05 * eo(Math.min(1, k * 2.6)), V, Math.min(1, k * 5), tm * 1.4, 7);
            poca80(g, x, y + 8, R * 0.9 * eo(Math.min(1, k * 2)), V, tm * 1.4, 0.8);
          },
          { ground: 1 },
        );
        rachas(x, y + 8, 9, R * 1.15, V, { h: 70, ab: 500, life: 2200 });
        const L = [];
        for (let j = 0; j < 3; j++) {
          const n = 8 + j * 5;
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + j * 0.5 + rnd(-0.1, 0.1),
              r = R * (0.3 + 0.33 * j);
            L.push([
              x + Math.cos(z) * r,
              y + 14 + Math.sin(z) * r * 0.5,
              rnd(56, 84) + j * 12,
              Math.cos(z) * rnd(0.25, 0.5),
              60 + j * 210 + i * 11,
              rnd(17, 25),
            ]);
          }
        }
        L.sort((p, q) => p[1] - q[1]);
        f3(W0 + 620, (g, k, tm) => {
          const f = tm > W0 + 160 ? Math.max(0, 1 - (tm - W0 - 160) / 460) : 1,
            gr = tm > W0 ? 1.3 : 1;
          for (const [X, Y, h, inc, d, w] of L)
            espinho80(g, X, Y, h * gr, inc, w, V, mola3(clamp01((tm - d) / 190)), f);
          glow3(x, y, R * 1.6, pv[1], 0.5 * f);
        });
        for (let i = 0; i < 6; i++) setTimeout(() => me && shake(4), 80 + i * 120);
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#ffb48a', 0.34);
          }
          estouro78(x, y - 10, 155, V, { n: 50, life: 580 });
          pilares80(x, y + 12, 80, 320, V, { life: 760 });
          aneis78(x, y + 8, R * 1.45, V, 3, 12);
          tufos80(x, y, 14, V, { r: R * 0.8, s: 56, esc: 1, life: 1100 });
          brasas78(x, y - 10, 60, V, { r: R * 0.6, v: 400, life: 1300, s: 1.5, g: 200 });
        }, W0);
      },
    },
    [...prep78(V, 0.4), () => poca78(V, 1), () => lamina80(V, 'lanca')],
  );

  classe80(
    'juramento',
    'tj',
    {
      /* 1 · Martelo da Fé */
      tj1: (s, t, c, hit) =>
        tiro80(s, t, J, { spd: 0.74, w: 30, des: (g, x, y, a, tm) => martelo80(g, x, y, tm / 52, 62, J) }, (X, Y) => {
          estouro78(X, Y, 44, J, { n: 18 });
          pilares80(X, Y + 18, 20, 130, J, { life: 380 });
          if (s === P) shake(2.5);
          hit && hit();
        }),
      /* 2 · Solo Sagrado */
      tj2: (s, t, c, hit, sk) => {
        const R = sk.rad * T;
        if (!c.start) {
          const [x, y] = efeet(s);
          aneis78(x, y, R, J, 1, 5);
          for (let i = 0; i < 4; i++) {
            const z = Math.random() * TAU,
              d = R * rnd(0.3, 0.9);
            pilares80(x + Math.cos(z) * d, y + Math.sin(z) * d * 0.5, 11, 110, J, { life: 420, delay: i * 30 });
          }
          hit && setTimeout(hit, 50);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            const [x, y] = efeet(s),
              a = env(k, 0.04, 0.08),
              u = eo(clamp01(tm / 400));
            comA(g, a * 0.5, () => colaInteira(g, MANCHA78, x - R * 1.4, y - R * 0.72, R * 2.8, R * 1.44));
            selo80(g, x, y, R * u, J, a, tm, 4);
            selo80(g, x, y, R * 0.6 * u, J, a * 0.8, -tm * 1.4, 6);
            soma(g, () =>
              comA(g, a * (0.3 + 0.12 * Math.sin(tm / 300)), () =>
                em(g, x, y, 0, 1, 0.5, () => {
                  const q = g.createRadialGradient(0, 0, 0, 0, 0, R);
                  q.addColorStop(0, pj[2]);
                  q.addColorStop(1, 'rgba(208,140,16,0)');
                  g.fillStyle = q;
                  g.beginPath();
                  g.arc(0, 0, R, 0, TAU);
                  g.fill();
                }),
              ),
            );
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const [x, y] = efeet(s),
            a = env(k, 0.05, 0.1);
          soma(g, () => {
            for (let i = 0; i < 16; i++) {
              const w = (tm / 1500 + i / 16) % 1,
                z = i * 2.4,
                d = R * 0.9 * Math.sqrt((i + 0.5) / 16);
              comA(g, a * Math.sin(w * Math.PI), () =>
                nucleo(g, J, x + Math.cos(z) * d, y + Math.sin(z) * d * 0.5 - 62 * w, 6, 1),
              );
            }
          });
          glow3(x, y, R * 1.1, pj[1], 0.35 * a);
        });
      },
      /* 3 · Égide da Trindade */
      tj3: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, J, 2, 5);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320)),
            L = [0, 1, 2]
              .map(i => {
                const z = tm / 1100 + (i * TAU) / 3;
                return [x + Math.cos(z) * 47, y + Math.sin(z) * 15, Math.sin(z)];
              })
              .sort((p, q) => p[2] - q[2]);
          let f = 0;
          for (const q of L) {
            if (!f && q[2] > 0) {
              f = 1;
              domo80(g, x, y - 2, 44 * u, J, a * 0.55, tm, { arcos: 2 });
            }
            escudo80(g, q[0], q[1] - 2, 22 * u, J, a * (q[2] < 0 ? 0.5 : 1), 0, 0.35 + 0.65 * Math.abs(q[2]));
          }
          if (!f) domo80(g, x, y - 2, 44 * u, J, a * 0.55, tm, { arcos: 2 });
        });
      },
      /* 4 · Graça Divina: um raio de luz e penas caem */
      tj4: (s, t, c, hit) => {
        const [X, Y] = efeet(s);
        pilares80(X, Y + 4, 46, 260, J, { life: 1000 });
        f3(1200, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.1, 0.3);
          for (let i = 0; i < 7; i++) {
            const w = clamp01(k * 1.5 - i * 0.07),
              z = i * 2.4,
              px = x + Math.cos(z) * 34 + Math.sin(tm / 190 + i) * 12,
              py = y - 92 + 116 * w,
              q = Math.sin(tm / 190 + i) * 0.7 + 0.8;
            if (w > 0 && w < 1)
              fita80(
                g,
                [0, 0.2, 0.4, 0.6, 0.8, 1].map(e => [
                  px + Math.cos(q) * (e - 0.5) * 22,
                  py + Math.sin(q) * (e - 0.5) * 22 - Math.sin(e * Math.PI) * 4,
                ]),
                9,
                J,
                a,
              );
          }
          soma(g, () => nucleo(g, J, x, y, 34, a * 0.6));
          glow3(x, y, 70, pj[1], 0.6 * a);
        });
        aneis78(X, Y, 48, J, 2, 4);
        setTimeout(() => {
          hit && hit();
          brasas78(...ecen(s), 16, J, { v: 120, g: -120 });
        }, 260);
      },
      /* 5 · Lança do Juramento: a carga de luz cruza a linha */
      tj5: (s, t, c, hit) => {
        const { sx, sy, ex, ey, a } = c,
          W0 = 240,
          L = [];
        f3(W0 + 120, (g, k, tm) => {
          const u = eio(Math.min(1, tm / W0)),
            x = sx + (ex - sx) * u,
            y = sy + (ey - sy) * u,
            f = tm > W0 ? 1 - (tm - W0) / 120 : 1;
          L.push([x, y]);
          if (L.length > 16) L.shift();
          fita80(g, L, 82, J, f);
          for (const o of [-1, 1])
            fita80(
              g,
              L.map(([q, w], i) => [q - Math.sin(a) * o * (30 - i), w + Math.cos(a) * o * (30 - i)]),
              20,
              J,
              f * 0.8,
            );
          espada80(g, x + Math.cos(a) * 62, y + Math.sin(a) * 62, a, 170, J, {
            tipo: 'lanca',
            ponta: 1,
            a: f,
            gor: 1.7,
          });
          glow3(x, y, 92, pj[1], 0.8 * f);
        });
        setTimeout(() => {
          for (let i = 1; i < 6; i++)
            pilares80(sx + ((ex - sx) * i) / 5, sy + ((ey - sy) * i) / 5 + 14, 18, 130, J, {
              delay: i * 26,
              life: 420,
            });
          if (s === P) shake(4);
          hit && hit();
        }, 100);
        setTimeout(() => {
          estouro78(ex, ey, 56, J);
          aneis78(ex, ey + 12, 54, J, 2, 6);
        }, W0);
      },
      /* 6 · Voo do Anjo */
      tj6: (s, t, c, hit) =>
        avanca(
          s,
          t,
          c,
          240,
          J,
          (g, x, y, a, f) => {
            for (const l of [-1, 1]) asa80(g, x, y - 6, 66, l, J, 0.9, f);
            soma(g, () => nucleo(g, J, x, y, 30, f));
          },
          (X, Y) => {
            estouro78(X, Y, 62, J, { n: 26 });
            aneis78(X, Y + 16, 58, J, 2, 6);
            if (s === P) shake(6);
            hit && hit();
            f3(1450, (g, k, tm) => {
              const [x, y] = efeet(t),
                a = env(k, 0.06, 0.2);
              for (let i = 0; i < 6; i++) {
                const z = (i * TAU) / 6 + tm / 1400;
                pilar80(g, x + Math.cos(z) * 27, y + Math.sin(z) * 12, 7, 66, J, a);
              }
              soma(g, () =>
                comA(g, a, () => {
                  oval(g, x, y, 28, 12.5, pj[2], 2);
                  oval(g, x, y - 34, 28, 12.5, pj[3], 1.6);
                }),
              );
            });
          },
        ),
      /* 7 · Forja Celeste: três marteladas de luz */
      tj7: (s, t, c, hit) => {
        hit && hit();
        [0, 1, 2].forEach(i => {
          f3(
            260,
            (g, k) => {
              const [x, y] = ecen(s),
                l = i % 2 ? -1 : 1,
                z = l > 0 ? -2.3 + 1.7 * ei(Math.min(1, k * 1.7)) : -0.84 - 1.7 * ei(Math.min(1, k * 1.7));
              martelo80(g, x + Math.cos(z) * 56, y + 4 + Math.sin(z) * 50, z, 86, J, k > 0.7 ? (1 - k) / 0.3 : 1);
            },
            { delay: i * 210 },
          );
          setTimeout(
            () => {
              const [x, y] = ecen(s),
                l = i % 2 ? -1 : 1;
              estouro78(x + l * 34, y - 6, 34 + i * 10, J, { n: 16, life: 300 });
              brasas78(x + l * 34, y - 6, 14, J, { ang: -1.57, ab: 1.2, v: 240, g: 460 });
              if (s === P) shake(2 + i);
            },
            i * 210 + 150,
          );
        });
        f3(
          1500,
          (g, k, tm) => {
            const [x, y] = ecen(s),
              a = env(k, 0.15, 0.3);
            espiral80(g, x, y, 56, J, k * 2, tm, 12, 1, 0.9, a);
            soma(g, () => nucleo(g, J, x, y, 34, a * 0.5));
            glow3(x, y, 72, pj[1], 0.5 * a);
          },
          { delay: 560 },
        );
      },
      /* 8 · Veredito: a espada celeste cai */
      tj8: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          W0 = 420;
        f3(W0 + 40, (g, k, tm) => selo80(g, x, y, R * eo(Math.min(1, k * 2.4)), J, Math.min(1, k * 4), tm * 2, 4), {
          ground: 1,
        });
        f3(W0, (g, k) => {
          pilar80(g, x, y, 26 * k, 260, J, k * 0.7);
        });
        f3(W0 + 520, (g, k, tm) => {
          const u = clamp01((tm - 210) / (W0 - 210)),
            b = clamp01(tm / 210),
            f = tm > W0 + 180 ? 1 - (tm - W0 - 180) / 340 : 1;
          espada80(g, x, y + 6 - 150 * (1 - ei(u)) + 10 * u, 1.571, 230, J, {
            ponta: 1,
            tipo: 'espada',
            gor: 1.2,
            a: b * f,
          });
          glow3(x, y - 90, 110, pj[1], 0.6 * b * f);
        });
        setTimeout(() => {
          estouro78(x, y - 8, 96, J, { n: 38, life: 480 });
          aneis78(x, y, R * 1.35, J, 3, 9);
          pilares80(x, y + 4, 52, 280, J, { life: 520 });
          rachas(x, y, 6, R * 1.15, J, { h: 60, life: 1200 });
          if (s === P) shake(9);
          hit && hit();
        }, W0);
      },
      /* 9 · Asas do Arcanjo */
      tj9: (s, t, c, hit) => {
        hit && hit();
        const [X, Y] = efeet(s);
        pilares80(X, Y, 40, 230, J, { life: 700 });
        aneis78(X, Y, 60, J, 3, 5);
        f3(2900, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.05, 0.2),
            b = eo(clamp01(tm / 420)) * (0.86 + 0.14 * Math.sin(tm / 240));
          for (const l of [-1, 1]) asa80(g, x, y - 10, 88, l, J, b, a);
          soma(g, () =>
            comA(g, a, () => {
              oval(g, x, y - 46, 17, 6, pj[1], 6);
              oval(g, x, y - 46, 17, 6, pj[3], 2);
            }),
          );
          glow3(x, y - 8, 96, pj[1], 0.6 * a);
        });
      },
      /* 10 · JULGAMENTO CELESTIAL: o céu abre, colunas de luz descem e o martelo colossal cai */
      tj10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          W0 = 980,
          H = 172;
        if (me) penumbra78(x, y, W0 + 900, 0.72, '#0c0801');
        f3(
          W0 + 120,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), J, Math.min(1, k * 5), tm * 1.2, 8);
            selo80(g, x, y, R * 0.6 * eo(Math.min(1, k * 2)), J, Math.min(1, k * 4), -tm * 2, 4);
          },
          { ground: 1 },
        );
        f3(W0 + 60, (g, k, tm) => {
          const f = tm > W0 ? 1 - (tm - W0) / 60 : 1;
          em(g, x, y - H, 0, 1, 0.4, () => {
            selo80(g, 0, 0, R * 0.8 * eo(Math.min(1, k * 2.2)), J, f, -tm * 1.6, 6);
          });
          for (let i = 0; i < 6; i++) {
            const q = clamp01((tm - 130 - i * 90) / 160),
              z = (i * TAU) / 6 + tm / 2600;
            if (q > 0)
              feixe80(
                g,
                x + Math.cos(z) * R * 0.7,
                y - H + Math.sin(z) * R * 0.14,
                x + Math.cos(z) * R * 0.78,
                y + Math.sin(z) * R * 0.39,
                20 * q,
                J,
                tm + i * 70,
                f * 0.85 * q,
              );
          }
        });
        f3(W0 + 420, (g, k, tm) => {
          const b = clamp01((tm - 340) / 240),
            u = clamp01((tm - 720) / (W0 - 720)),
            f = tm > W0 + 120 ? 1 - (tm - W0 - 120) / 300 : 1,
            z = 1.571 + 0.5 * (1 - b) - 0.32 * Math.sin(b * Math.PI) * (1 - u);
          if (b > 0) {
            martelo80(g, x, y - H * (1 - ei(u)) - 46, z, 300 * (0.6 + 0.4 * b), J, b * f, 0.5);
            glow3(x, y - H * (1 - ei(u)) - 40, 190, pj[1], 0.8 * b * f);
          }
        });
        for (let i = 0; i < 7; i++) setTimeout(() => me && shake(3), 180 + i * 100);
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#fff4c8', 0.36);
          }
          estouro78(x, y - 14, 165, J, { n: 52, life: 600 });
          pilares80(x, y + 8, 96, 350, J, { life: 820 });
          aneis78(x, y, R * 1.45, J, 3, 12);
          rachas(x, y, 9, R * 1.2, J, { h: 90, life: 1700 });
          for (let i = 0; i < 12; i++) {
            const z = (i / 12) * TAU;
            pilares80(x + Math.cos(z) * R * 0.9, y + Math.sin(z) * R * 0.45, 16, 190, J, {
              delay: 50 + i * 16,
              life: 540,
            });
          }
          brasas78(x, y - 14, 56, J, { r: R * 0.5, v: 380, life: 1300, s: 1.4 });
        }, W0);
      },
    },
    [() => esc80t(J), () => mar80t(J), () => pena80t(J), () => lamina80(J), () => lamina80(J, 'lanca')],
  );
}
