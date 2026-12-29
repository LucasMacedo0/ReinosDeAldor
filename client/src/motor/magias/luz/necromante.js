import '../../efeitos/luz-formas.js'; // ordem de carga
import { colaInteira } from '../../desenho/carimbos.js';
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { flash, shake, ecen, efeet, rnd } from '../../efeitos/particulas.js';
import { TAU, glow3, clamp01, eo, f3, oval, hsh, nq, ei, PAL3 } from '../../efeitos/pecas.js';
import { EST, SPG } from '../receitas.js';
import { brilho, soma, nucleo, env, em, comA, mola3, rumo, fio, eio, bz } from '../desenho/base.js';
import {
  golpe78,
  brasas78,
  trinca78,
  racha78,
  aneis78,
  estouro78,
  penumbra78,
  sombra78,
  MANCHA78,
  risca78,
} from '../../efeitos/luz-golpes.js';
import {
  poca78,
  lamina80,
  prep78,
  pilares80,
  feixe80,
  domo80,
  plasma80,
  poca80,
  selo80,
  fita80,
  espada80,
  espiral80,
  tiro80,
  classe80,
  cav80,
  nevoa80,
  tufos80,
  caveira80,
} from '../../efeitos/luz-formas.js';
/* NECROMANTE v80 — Ossos (fogo de almas), Praga (ácido) e Sangue, em luz. Números iguais. */
PAL3.almas = ['#03171a', '#0b8f7c', '#66ffd6', '#f4fffb'];
PAL3.acido = ['#0c1a02', '#58a80c', '#c6ff38', '#fcffdc'];
PAL3.carmim = ['#1e0208', '#c00a24', '#ff3048', '#ffd9cf'];
for (const k of ['almas', 'acido', 'carmim']) {
  SPG[k] = 'caveira';
  EST[k] = 'luz';
}
{
  const O = 'almas',
    Q = 'acido',
    S = 'carmim',
    po = PAL3.almas,
    pq = PAL3.acido,
    ps = PAL3.carmim,
    eu = (s, t) => s === P || t === P;
  const cova = (x, y, R, h = 120) => {
    sombra78(x, y, R * 1.7, 900, 0.7);
    for (let i = 0; i < 5; i++)
      racha78(trinca78(x, y, i * 1.257 + rnd(0, 0.6), R * 1.3, 6), 5, O, { h: 50, life: 1200 });
    pilares80(x, y + 3, R * 0.7, h, O, { life: 760 });
    tufos80(x, y, 6, O, { r: R * 0.7, s: 24, esc: 1, life: 900 });
    aneis78(x, y, R * 1.5, O, 2, 4);
  };
  classe80(
    'ossos',
    'no',
    {
      no1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          O,
          {
            spd: 0.85,
            w: 22,
            des: (g, x, y, a) =>
              espada80(g, x + Math.cos(a) * 20, y + Math.sin(a) * 20, a, 92, O, { tipo: 'lanca', ponta: 1, luz: 0.8 }),
          },
          (X, Y, a) => {
            estouro78(X, Y, 38, O, { n: 16, life: 320 });
            tufos80(X, Y, 3, O, { r: 8, s: 20, esc: 1, life: 520 });
            brasas78(X, Y, 8, O, { ang: a, ab: 0.8, v: 170 });
            hit && hit();
          },
        ),
      no2: (s, t, c, hit) => {
        cova(c.x, c.y, 24);
        setTimeout(() => hit && hit(), 260);
      },
      /* 3 · as almas são sugadas para um ponto e tudo estoura */
      no3: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          V = 360;
        f3(
          V,
          (g, k, tm) => {
            selo80(g, x, y, R * (1.15 - 0.3 * k), O, Math.min(1, k * 4), tm * 2, 6);
          },
          { ground: 1 },
        );
        f3(V, (g, k, tm) => {
          espiral80(g, x, y - 20, R * 1.5, O, k, tm, 18, -1, 0.7);
          plasma80(g, x, y - 22, 8 + 26 * k * k, O, tm);
          glow3(x, y - 22, 70 * k + 20, po[1], 0.7);
        });
        setTimeout(() => {
          estouro78(x, y - 16, 92, O, { n: 40, life: 480 });
          aneis78(x, y, R * 1.3, O, 3, 8);
          pilares80(x, y + 4, 34, 190, O, { life: 480 });
          for (let i = 0; i < 7; i++) {
            const z = (i / 7) * TAU;
            f3(720, (g, k) => {
              const d = R * 1.35 * eo(k);
              caveira80(
                g,
                x + Math.cos(z) * d,
                y - 18 + Math.sin(z) * d * 0.6 - 24 * k,
                13,
                O,
                1 - k * k,
                Math.sin(k * 7 + i) * 0.3,
              );
            });
          }
          tufos80(x, y - 6, 10, O, { r: R * 0.6, s: 40, esc: 1, life: 900 });
          brasas78(x, y - 14, 26, O, { v: 280 });
          if (s === P) shake(8);
          hit && hit();
        }, V);
      },
      /* 4 · Manto dos Mortos: domo de alma com crânios rondando */
      no4: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, O, 2, 4);
        sombra78(...ecen(s), 80, 1100, 0.55);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 320)),
            L = [0, 1, 2].map(i => {
              const z = tm / 620 + i * 2.094;
              return [x + Math.cos(z) * 47, y - 2 + Math.sin(z) * 17, Math.sin(z)];
            });
          for (const q of L) if (q[2] < 0) caveira80(g, q[0], q[1], 11 * u, O, a * 0.55);
          domo80(g, x, y - 2, 45 * u, O, a * 0.7, tm, { arcos: 4 });
          for (const q of L)
            if (q[2] >= 0) {
              fita80(
                g,
                Array.from({ length: 8 }, (_, j) => {
                  const z = Math.atan2((q[1] - y + 2) / 17, (q[0] - x) / 47) - (7 - j) * 0.13;
                  return [x + Math.cos(z) * 47, y - 2 + Math.sin(z) * 17];
                }),
                15,
                O,
                a * 0.8,
              );
              caveira80(g, q[0], q[1], 12.5 * u, O, a);
            }
        });
      },
      /* 5 · Garras do Túmulo: dedos de luz rasgam o chão e se fecham */
      no5: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          n = 7;
        for (let i = 0; i < n; i++) racha78(trinca78(x, y, (i / n) * TAU, R * 1.15, 6), 5, O, { life: 1300, h: 30 });
        f3(1250, (g, k, tm) => {
          const u = eo(clamp01(tm / 200)),
            fe = eio(clamp01((tm - 130) / 190)),
            a = k > 0.72 ? (1 - k) / 0.28 : 1;
          for (let i = 0; i < n; i++) {
            const z = (i / n) * TAU + 0.3,
              bx = x + Math.cos(z) * R,
              by = y + Math.sin(z) * R * 0.5,
              P0 = [];
            for (let j = 0; j <= 9; j++) {
              const q = (j / 9) * u,
                r = R * (1 + 0.32 * Math.sin(q * 2.4) * (1 - fe * 0.4) - q * q * (0.25 + 0.72 * fe));
              P0.push([x + Math.cos(z) * r, y + Math.sin(z) * r * 0.5 - q * 92 * (1 - 0.12 * fe)]);
            }
            if (P0.length > 3) {
              fita80(g, P0.slice().reverse(), 25, O, a);
              fio(g, P0, [[2, po[3], a]]);
            }
            glow3(bx, by, 24, po[1], 0.5 * a);
          }
        });
        tufos80(x, y, 7, O, { r: R * 0.7, s: 30, esc: 1 });
        setTimeout(() => {
          estouro78(x, y - 40, 44, O, { n: 20 });
          aneis78(x, y, R * 1.1, O, 2, 6);
          if (s === P) shake(4);
          hit && hit();
        }, 200);
      },
      /* 6 · Redemoinho de Almas */
      no6: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        f3(1050, (g, k, tm) => {
          const a = env(k, 0.1, 0.35),
            ab = eo(Math.min(1, k * 2.2));
          for (let j = 0; j < 9; j++) {
            const w = j / 8,
              r = R * (0.35 + 0.7 * w) * ab,
              z0 = tm / (88 + j * 9) + j * 1.9,
              P0 = [];
            for (let i = 0; i <= 12; i++) {
              const z = z0 + (i / 12) * 2.6;
              P0.push([x + Math.cos(z) * r, y + 6 - 104 * w + Math.sin(z) * r * 0.36]);
            }
            fita80(g, P0, 15 + 9 * w, O, a * 0.85);
          }
          for (let i = 0; i < 6; i++) {
            const w = (i + 0.5) / 6,
              z = tm / 120 + i * 2.1,
              r = R * (0.45 + 0.6 * w) * ab;
            caveira80(
              g,
              x + Math.cos(z) * r,
              y - 98 * w + Math.sin(z) * r * 0.36,
              11 + 4 * w,
              O,
              a * (Math.sin(z) > 0 ? 1 : 0.5),
              Math.cos(z) * 0.4,
            );
          }
          glow3(x, y - 40, R * 1.2, po[1], 0.4 * a);
        });
        setTimeout(() => {
          aneis78(x, y, R * 1.15, O, 2, 7);
          tufos80(x, y, 9, O, { r: R * 0.7, s: 36, esc: 1 });
          if (s === P) shake(5);
          hit && hit();
        }, 150);
      },
      /* 7 · Cavaleiro Negro */
      no7: (s, t, c, hit) => {
        const { x, y } = c;
        if (s === P) penumbra78(x, y, 1100, 0.4, '#02090a');
        f3(1200, (g, k, tm) => selo80(g, x, y, 62 * eo(Math.min(1, k * 3)), O, env(k, 0.1, 0.25), tm * 1.6, 6), {
          ground: 1,
        });
        f3(900, (g, k, tm) => {
          const u = eo(Math.min(1, k * 2));
          caveira80(g, x, y - 30 - 46 * u, 36 * u, O, k > 0.6 ? (1 - k) / 0.4 : u, 0, 0.7);
          espiral80(g, x, y - 20, 92, O, k, tm, 12, -1, 0.6, 1 - k);
        });
        setTimeout(() => {
          cova(x, y, 40, 230);
          estouro78(x, y - 14, 66, O);
          if (s === P) shake(6);
          hit && hit();
        }, 520);
      },
      /* 8 · Crânios Famintos: cada um caça um alvo */
      no8: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          O,
          {
            spd: 0.5,
            w: 26,
            cauda: 13,
            lado: (Math.random() < 0.5 ? -1 : 1) * rnd(34, 74),
            des: (g, x, y, a, tm) => caveira80(g, x, y + Math.sin(tm / 50) * 2, 15, O, 1, Math.cos(a) * 0.22, 0.7),
          },
          (X, Y, a) => {
            estouro78(X, Y, 36, O, { n: 16, life: 320 });
            tufos80(X, Y, 3, O, { r: 8, s: 20, esc: 1, life: 520 });
            hit && hit();
          },
        ),
      no9: (s, t, c, hit) => {
        cova(c.x, c.y, 18, 96);
        setTimeout(() => hit && hit(), 220);
      },
      /* 10 · REI DOS MORTOS: a caveira colossal sobe do chão, ruge e tudo vira alma */
      no10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 940;
        if (me) penumbra78(x, y, V + 900, 0.8, '#010809');
        f3(
          V + 200,
          (g, k, tm) => selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), O, Math.min(1, k * 5), tm * 1.5, 6),
          { ground: 1 },
        );
        for (let i = 0; i < 9; i++)
          racha78(trinca78(x, y, (i / 9) * TAU, R * 1.1, 8), 7, O, { h: 70, ab: 500, life: 2300 });
        f3(V + 260, (g, k, tm) => {
          const u = eo(clamp01((tm - 120) / 460)),
            ru = clamp01((tm - 640) / 260),
            f = tm > V ? 1 - (tm - V) / 260 : 1,
            z = R * (0.72 + 0.24 * ru + (tm > V ? (0.5 * (tm - V)) / 260 : 0));
          espiral80(g, x, y - 40, R * 1.7, O, k * 1.6, tm, 20, -1, 0.6, f);
          g.save();
          g.beginPath();
          g.rect(x - R * 2, y - 600, R * 4, 612 + (tm > 560 ? 200 : 0));
          g.clip();
          caveira80(
            g,
            x + (ru > 0 && ru < 1 ? rnd(-3, 3) : 0),
            y + 70 - (70 + R * 0.92) * u,
            z,
            O,
            u * f,
            0,
            0.45 + 0.5 * ru,
          );
          g.restore();
          glow3(x, y - R * 0.8, R * 1.8, po[1], 0.55 * u * f);
        });
        for (let i = 0; i < 10; i++)
          setTimeout(
            () => {
              const z = Math.random() * TAU;
              pilares80(x + Math.cos(z) * R * 0.85, y + Math.sin(z) * R * 0.42, 15, 130, O, { life: 420 });
              if (me) shake(2.5);
            },
            200 + i * 62,
          );
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#c8fff0', 0.34);
          }
          estouro78(x, y - 22, 160, O, { n: 50, life: 580 });
          pilares80(x, y + 8, 84, 330, O, { life: 780 });
          aneis78(x, y, R * 1.45, O, 3, 12);
          tufos80(x, y - 10, 18, O, { r: R, s: 62, esc: 1, life: 1300, up: 60 });
          for (let i = 0; i < 12; i++) {
            const z = (i / 12) * TAU;
            f3(1050, (g, k, tm) => {
              const d = R * 1.6 * eo(k),
                X = x + Math.cos(z) * d,
                Y = y - 20 + Math.sin(z) * d * 0.6 - 74 * k;
              fita80(
                g,
                Array.from({ length: 7 }, (_, j) => {
                  const q = Math.max(0, k - (6 - j) * 0.035),
                    e = R * 1.6 * eo(q);
                  return [x + Math.cos(z) * e, y - 20 + Math.sin(z) * e * 0.6 - 74 * q];
                }),
                20,
                O,
                1 - k,
              );
              caveira80(g, X, Y, 17, O, 1 - k * k, Math.sin(k * 6 + i) * 0.4);
            });
          }
          brasas78(x, y - 14, 50, O, { r: R * 0.5, v: 380, life: 1300, s: 1.3 });
        }, V);
      },
    },
    [
      () => cav80(O),
      () => lamina80(O, 'lanca'),
      () => nevoa80(O, 0, 1),
      () => nevoa80(O, 1, 1),
      () => nevoa80(O, 2, 1),
    ],
  );

  classe80(
    'praga',
    'np',
    {
      /* 1 · Gota Ácida */
      np1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          Q,
          { spd: 0.62, w: 20, arco: 34, des: (g, x, y, a, tm) => plasma80(g, x, y, 11, Q, tm) },
          (X, Y) => {
            estouro78(X, Y, 32, Q, { n: 14, life: 300 });
            brasas78(X, Y, 12, Q, { ang: -1.57, ab: 1.4, v: 180, g: 420 });
            tufos80(X, Y, 4, Q, { r: 10, s: 22, esc: 1, life: 640 });
            hit && hit();
          },
        ),
      /* 2 · Infecção: entra pelo peito e pulsa */
      np2: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          Q,
          { spd: 0.95, w: 14, des: (g, x, y, a) => espada80(g, x, y, a, 54, Q, { tipo: 'lanca', ponta: 1 }) },
          (X, Y) => {
            estouro78(X, Y, 30, Q, { n: 14 });
            hit && hit();
            f3(1900, (g, k, tm) => {
              if (t.hp <= 0) return;
              const [x, y] = ecen(t),
                a = env(k, 0.06, 0.3),
                p = Math.pow(Math.abs(Math.sin(tm / 210)), 4);
              soma(g, () => {
                nucleo(g, Q, x, y, 14 + 9 * p, a * (0.35 + 0.5 * p));
                for (let i = 0; i < 7; i++) {
                  const z = (i / 7) * TAU + hsh(i),
                    L = [[x, y]];
                  let q = z;
                  for (let j = 1; j < 6; j++) {
                    q += (hsh(i * 7 + j) - 0.5) * 1.3;
                    const l = 5.4 * clamp01((tm / 420) * 5 - j + 1);
                    L.push([L[j - 1][0] + Math.cos(q) * l, L[j - 1][1] + Math.sin(q) * l * 1.2]);
                  }
                  comA(g, a * (0.5 + 0.5 * p), () =>
                    fio(g, L, [
                      [4.6, pq[1], 0.5],
                      [1.6, pq[3]],
                    ]),
                  );
                }
              });
            });
            for (let i = 0; i < 4; i++)
              setTimeout(
                () => {
                  if (t.hp > 0) tufos80(...ecen(t), 2, Q, { r: 12, s: 20, esc: 1, life: 700, a: 0.6 });
                },
                200 + i * 400,
              );
          },
        ),
      /* 3 · Nuvem Tóxica */
      np3: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        if (!c.start) {
          const z = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.7;
          estouro78(x + Math.cos(z) * d, y - 12 + Math.sin(z) * d * 0.5, 24, Q, { n: 9, life: 260 });
          hit && setTimeout(hit, 40);
          return;
        }
        const L = Array.from({ length: 15 }, (_, i) => [
          i * 2.4,
          Math.sqrt((i + 0.5) / 15),
          rnd(0.8, 1.25),
          i % 3,
          rnd(0, 6),
        ]);
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.08, 0.16);
          g.imageSmoothingEnabled = true;
          for (const cam of [1, 0])
            for (const [z0, d, z, v, o] of L) {
              const q = z0 + tm / (cam ? 2300 : -1900),
                r = R * d * 0.92,
                X = x + Math.cos(q) * r,
                Y = y - 12 + Math.sin(q) * r * 0.5 - 10 * Math.sin(tm / 500 + o),
                e = 46 * z * (cam ? 1 : 0.72);
              const des = () =>
                comA(g, a * (cam ? 0.62 : 0.3 + 0.16 * Math.sin(tm / 260 + o)), () =>
                  em(g, X, Y, tm / 1500 + o, 1, 1, () =>
                    colaInteira(g, nevoa80(Q, v, cam), -e, -e * 0.8, e * 2, e * 1.6),
                  ),
                );
              cam ? des() : soma(g, des);
            }
          glow3(x, y - 10, R * 1.2, pq[1], 0.35 * a);
        });
      },
      /* 4 · Contágio: o ácido salta de corpo em corpo */
      np4: (s, t, c, hit) => {
        const de = c && c.from ? (Array.isArray(c.from) ? c.from : ecen(c.from)) : ecen(s);
        f3(420, (g, k, tm) => {
          const [X, Y] = ecen(t),
            m = [(de[0] + X) / 2, Math.min(de[1], Y) - 40],
            P0 = [],
            u = eo(Math.min(1, k * 2.6)),
            v = ei(clamp01(k * 1.8 - 0.8));
          for (let i = 0; i <= 14; i++) P0.push(bz(de, m, [X, Y], v + ((u - v) * i) / 14));
          fita80(g, P0, 24, Q, 1 - k * 0.5);
          plasma80(g, ...P0[14], 9 * (1 - k), Q, tm);
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          estouro78(X, Y, 32, Q, { n: 14, life: 300 });
          tufos80(X, Y, 4, Q, { r: 12, s: 24, esc: 1, life: 700 });
          hit && hit();
        }, 150);
      },
      /* 5 · Pântano Ácido */
      np5: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        if (!c.start) {
          const z = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.7,
            X = x + Math.cos(z) * d,
            Y = y + Math.sin(z) * d * 0.5;
          pilares80(X, Y, 13, 70, Q, { life: 380 });
          brasas78(X, Y, 7, Q, { ang: -1.57, ab: 0.7, v: 150, g: 420, life: 620 });
          hit && setTimeout(hit, 50);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            const u = eo(clamp01(tm / 380));
            comA(g, env(k, 0.02, 0.1) * 0.7, () => {
              colaInteira(g, MANCHA78, x - R * 1.4, y - R * 0.75, R * 2.8, R * 1.5);
            });
            poca80(g, x, y, R * 1.04 * u, Q, tm, env(k, 0.03, 0.1));
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.06, 0.12);
          soma(g, () => {
            for (let i = 0; i < 10; i++) {
              const w = ((tm + i * 210) % 1300) / 1300,
                z = i * 2.4 + Math.floor((tm + i * 210) / 1300) * 1.7,
                d = R * 0.8 * Math.sqrt((i + 0.5) / 10),
                X = x + Math.cos(z) * d,
                Y = y + Math.sin(z) * d * 0.5;
              if (w < 0.7) nucleo(g, Q, X, Y - 3, 9 * eo(w / 0.7), a * 0.8);
              else
                comA(g, a * (1 - w) * 3, () => oval(g, X, Y - 3, 9 + (w - 0.7) * 40, 5 + (w - 0.7) * 22, pq[3], 1.5));
            }
          });
          glow3(x, y, R * 1.1, pq[1], 0.35 * a);
        });
      },
      /* 6 · Enxame: pontos de luz que mordem */
      np6: (s, t, c, hit) => {
        const r = rumo(s, t),
          n = nq(30),
          V = 260,
          L = Array.from({ length: n }, (_, i) => [
            rnd(0, 6),
            rnd(0.7, 1.4) * (i % 2 ? 1 : -1),
            rnd(14, 42),
            rnd(0, 6),
            rnd(0, 0.3),
          ]);
        f3(2300, (g, k, tm) => {
          if (t.hp <= 0) return;
          const [X, Y] = ecen(t),
            f = k > 0.85 ? (1 - k) / 0.15 : 1;
          soma(g, () => {
            for (const [a, v, R, o, d] of L) {
              const pos = q => {
                const u = eio(clamp01((q - d * 200) / V)),
                  z = a + (q / 120) * v,
                  x = X + Math.cos(z) * R,
                  y = Y + Math.sin(z * 1.3 + o) * R * 0.85;
                return [
                  r.x + (x - r.x) * u + (1 - u) * Math.sin(z * 2) * 14,
                  r.y + (y - r.y) * u + (1 - u) * Math.cos(z * 2) * 14,
                ];
              };
              comA(g, f, () =>
                fio(
                  g,
                  [pos(tm - 46), pos(tm - 22), pos(tm)],
                  [
                    [4.4, pq[1], 0.55],
                    [1.9, pq[3]],
                  ],
                ),
              );
            }
          });
          if (tm > V && Math.floor(tm / 260) % 2) nucleo(g, Q, X, Y, 16, 0.35 * f);
          glow3(X, Y, 52, pq[1], 0.35 * f);
        });
        setTimeout(() => {
          estouro78(...ecen(t), 28, Q, { n: 12 });
          hit && hit();
        }, V);
      },
      /* 7 · Implosão Tóxica */
      np7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          V = 420;
        f3(
          V,
          (g, k) =>
            comA(g, k * 0.8, () => {
              selo80(g, x, y, R * (1.2 - 0.25 * k), Q, k, k * 900, 5);
            }),
          { ground: 1 },
        );
        f3(V, (g, k, tm) => {
          const z = 10 + 34 * eo(k),
            tr = k > 0.6 ? rnd(-3, 3) : 0;
          espiral80(g, x, y - 26, R * 1.35, Q, k, tm, 16, -1, 0.7);
          plasma80(g, x + tr, y - 28, z, Q, tm);
          glow3(x, y - 28, z * 2.6, pq[1], 0.8);
        });
        setTimeout(() => {
          estouro78(x, y - 18, 90, Q, { n: 38, life: 480 });
          aneis78(x, y, R * 1.3, Q, 2, 8);
          tufos80(x, y - 8, 14, Q, { r: R * 0.7, s: 48, esc: 1, life: 1100 });
          brasas78(x, y - 18, 34, Q, { v: 300, g: 320, s: 1.3 });
          f3(1200, (g, k, tm) => poca80(g, x, y, R * (0.7 + 0.3 * eo(k)), Q, tm, 1 - k), { ground: 1 });
          if (s === P) shake(8);
          hit && hit();
        }, V);
      },
      /* 8 · Miasma */
      np8: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 58, Q, 3, 4);
        f3(2200, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.2);
          g.imageSmoothingEnabled = true;
          for (let i = 0; i < 12; i++) {
            const w = (tm / 1250 + i / 12) % 1,
              z = i * 2.4 + w * 3 + tm / 900,
              d = 40 - 14 * w,
              e = 25 + 15 * w,
              X = x + Math.cos(z) * d,
              Y = y + 28 - 82 * w + Math.sin(z) * d * 0.3,
              luz = i % 3 === 0;
            const des = () =>
              comA(g, a * Math.sin(w * Math.PI) * (luz ? 0.55 : 0.7), () =>
                em(g, X, Y, z, 1, 1, () => colaInteira(g, nevoa80(Q, i % 3, luz ? 0 : 1), -e, -e, e * 2, e * 2)),
              );
            luz ? soma(g, des) : des();
          }
          soma(g, () => {
            for (let i = 0; i < 9; i++) {
              const w = (tm / 700 + i / 9) % 1,
                z = i * 2.4;
              comA(g, a * Math.sin(w * Math.PI), () => nucleo(g, Q, x + Math.cos(z) * 34, y + 26 - 78 * w, 5, 1));
            }
          });
          glow3(x, y, 72, pq[1], 0.4 * a);
        });
      },
      /* 9 · Onda da Peste: a muralha de fumaça acesa corre para fora */
      np9: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        f3(170, (g, k, tm) => {
          espiral80(g, x, y - 14, R, Q, k, tm, 14, -1, 0.6);
          plasma80(g, x, y - 16, 22 * k, Q, tm);
        });
        setTimeout(() => {
          estouro78(x, y - 12, 66, Q);
          f3(760, (g, k) => {
            const e = eo(k),
              n = 24;
            g.imageSmoothingEnabled = true;
            for (const cam of [1, 0])
              for (let i = 0; i < n; i++) {
                const z = (i / n) * TAU + cam * 0.1,
                  d = R * 1.3 * e,
                  X = x + Math.cos(z) * d,
                  Y = y - 10 + Math.sin(z) * d * 0.5 - 14 * Math.sin(k * Math.PI),
                  q = (28 + 14 * hsh(i)) * (0.6 + 0.6 * e) * (cam ? 1 : 0.7),
                  des = () =>
                    comA(g, (1 - k) * (cam ? 0.8 : 0.7), () =>
                      em(g, X, Y, i + k * 2, 1, 1, () => colaInteira(g, nevoa80(Q, i % 3, cam), -q, -q, q * 2, q * 2)),
                    );
                cam ? des() : soma(g, des);
              }
          });
          aneis78(x, y, R * 1.35, Q, 3, 9);
          brasas78(x, y - 8, 30, Q, { v: 300, flat: 0.55 });
          if (s === P) shake(6);
          hit && hit();
        }, 170);
      },
      /* 10 · APOCALIPSE ÁCIDO: estrelas verdes caem sem parar */
      np10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t);
        const cai = (X, Y, z, d) => {
          const V = 330,
            l = X < x ? 1 : -1,
            P0 = k => {
              const u = k * k;
              return [X - l * 96 * (1 - u), Y - 12 - 290 * (1 - u)];
            };
          f3(
            V,
            (g, k, tm) => {
              fita80(
                g,
                Array.from({ length: 11 }, (_, i) => P0(Math.max(0, k - (10 - i) * 0.04))),
                z * 2.5,
                Q,
              );
              const [a, b] = P0(k);
              plasma80(g, a, b, z, Q, tm + d * 9);
              caveira80(g, a, b, z * 0.8, Q, 0.85, 0, 0.6);
              glow3(a, b, z * 3.4, pq[1], 0.7);
            },
            { delay: d },
          );
          f3(
            V,
            (g, k) => comA(g, k, () => oval(g, X, Y, z * 2.2 * (1.5 - 0.5 * k), z * 1.1 * (1.5 - 0.5 * k), pq[2], 1.6)),
            { ground: 1, delay: d },
          );
          setTimeout(() => {
            estouro78(X, Y - 8, z * 3, Q, { n: 20, life: 380 });
            pilares80(X, Y + 3, z * 0.9, 120, Q, { life: 360 });
            aneis78(X, Y, z * 3, Q, 1, 5);
            tufos80(X, Y, 3, Q, { r: 12, s: 28, esc: 1, life: 620 });
            if (me) shake(3);
          }, V + d);
        };
        if (!c.start) {
          for (let i = 0; i < 3; i++) {
            const a = Math.random() * TAU,
              d = Math.sqrt(Math.random()) * R * 0.9;
            cai(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, rnd(13, 20), i * 105);
          }
          hit && setTimeout(hit, 330);
          return;
        }
        if (me) penumbra78(x, y, sk.dur, 0.68, '#040a01');
        f3(
          sk.dur,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.04 * eo(Math.min(1, k * 7)), Q, env(k, 0.04, 0.08), tm, 5);
            poca80(g, x, y, R * 0.55, Q, tm, env(k, 0.1, 0.1) * 0.5);
          },
          { ground: 1 },
        );
        cai(x, y, 32, 60);
      },
    },
    [0, 1, 2]
      .flatMap(v => [() => nevoa80(Q, v, 1), () => nevoa80(Q, v, 0)])
      .concat([() => poca78(Q, 1), () => cav80(Q)]),
  );

  const volta = (X, Y, s, n, R = 40) => {
    for (let i = 0; i < n; i++)
      f3(
        600,
        (g, k) => {
          const A1 = ecen(s),
            z = (i / n) * TAU + hsh(i),
            m = [X + Math.cos(z) * R * 1.8, Y + Math.sin(z) * R * 1.4 - 20],
            P0 = [];
          for (let j = 0; j <= 8; j++) P0.push(bz([X, Y], m, A1, clamp01(eio(k) - (8 - j) * 0.032)));
          fita80(g, P0, 10, S);
          nucleo(g, S, ...P0[8], 9, 1);
        },
        { delay: i * 26 },
      );
    setTimeout(() => {
      const [x, y] = ecen(s);
      f3(420, (g, k) =>
        soma(g, () => {
          nucleo(g, S, x, y, 40, (1 - k) * 0.8);
        }),
      );
      aneis78(x, y + 16, 40, S, 1, 4);
    }, 620);
  };
  classe80(
    'sangue',
    'ns',
    {
      ns1: (s, t, c, hit) => {
        [0, 13, -13].forEach((l, i) =>
          tiro80(
            s,
            t,
            S,
            {
              spd: 0.9,
              w: i ? 11 : 18,
              lado: l * 1.6,
              delay: i ? 25 : 0,
              des: (g, x, y, a) => espada80(g, x, y, a, i ? 44 : 72, S, { tipo: 'lanca', ponta: 1 }),
            },
            (X, Y, a) => {
              if (i) return;
              estouro78(X, Y, 36, S, { n: 16, life: 300 });
              brasas78(X, Y, 11, S, { ang: a, ab: 0.9, v: 200, g: 300 });
              hit && hit();
            },
          ),
        );
      },
      /* 2 · Drenar Vida: um feixe grosso liga os dois */
      ns2: (s, t, c, hit) => {
        f3(720, (g, k, tm) => {
          const A1 = ecen(s),
            [X, Y] = ecen(t),
            a = env(k, 0.1, 0.3),
            w = 34 * a * (1 + 0.14 * Math.sin(tm / 40));
          feixe80(g, X, Y, A1[0], A1[1], w, S, tm, a);
          for (const q of [0, 1]) {
            const P0 = [],
              D = Math.hypot(A1[0] - X, A1[1] - Y),
              z = Math.atan2(A1[1] - Y, A1[0] - X);
            for (let i = 0; i <= 18; i++) {
              const u = i / 18,
                o = Math.sin(u * 12 - tm / 55 + q * Math.PI) * 13 * Math.sin(u * Math.PI);
              P0.push([X + Math.cos(z) * D * u - Math.sin(z) * o, Y + Math.sin(z) * D * u + Math.cos(z) * o]);
            }
            soma(g, () =>
              comA(g, a, () =>
                fio(g, P0, [
                  [5, ps[1], 0.5],
                  [1.6, ps[3]],
                ]),
              ),
            );
          }
          plasma80(g, X, Y, 14 * a, S, tm);
          soma(g, () => nucleo(g, S, ...A1, 26 * a, 0.7));
          glow3(X, Y, 50, ps[1], 0.6 * a);
        });
        setTimeout(() => {
          estouro78(...ecen(t), 38, S, { n: 16 });
          hit && hit();
        }, 130);
      },
      /* 3 · Hemorragia: um corte por dentro que pulsa */
      ns3: (s, t, c, hit) => {
        const r = rumo(s, t);
        golpe78(r.X, r.Y, 46, r.a - 1.8, S, { esc: 0, life: 280 });
        setTimeout(() => {
          hit && hit();
          const [X, Y] = ecen(t);
          estouro78(X, Y, 44, S, { n: 22 });
          brasas78(X, Y, 20, S, { v: 230, g: 420, s: 1.3 });
          for (let i = 1; i < 5; i++)
            setTimeout(() => {
              if (t.hp <= 0) return;
              const [x, y] = ecen(t);
              f3(300, (g, k) =>
                soma(g, () => {
                  nucleo(g, S, x, y, 26 * (1 - k * 0.4), 1 - k);
                  comA(g, 1 - k, () => oval(g, x, y, 12 + 26 * eo(k), 16 + 26 * eo(k), ps[2], 3 * (1 - k)));
                }),
              );
              brasas78(x, y, 7, S, { v: 130, g: 460 });
            }, i * 340);
        }, 90);
      },
      /* 4 · Pacto de Sangue */
      ns4: (s, t, c, hit) => {
        hit && hit();
        const [X, Y] = efeet(s);
        f3(
          1900,
          (g, k, tm) => {
            const [x, y] = efeet(s);
            selo80(g, x, y, 58 * eo(Math.min(1, k * 4)), S, env(k, 0.06, 0.2), tm * 2, 5);
          },
          { ground: 1 },
        );
        for (let i = 0; i < 5; i++) {
          const z = (i / 5) * TAU - 1.57;
          pilares80(X + Math.cos(z) * 54, Y + Math.sin(z) * 27, 12, 120, S, { delay: i * 60, life: 620 });
        }
        setTimeout(() => {
          const [x, y] = ecen(s);
          estouro78(x, y, 60, S);
          brasas78(x, y, 20, S, { v: 220 });
        }, 420);
        f3(
          1500,
          (g, k, tm) => {
            const [x, y] = ecen(s),
              a = env(k, 0.1, 0.25);
            espiral80(g, x, y, 60, S, k * 2.4, tm, 14, -1, 0.85, a);
            soma(g, () => nucleo(g, S, x, y, 30 + 5 * Math.sin(tm / 80), a * 0.55));
            glow3(x, y, 66, ps[1], 0.5 * a);
          },
          { delay: 380 },
        );
      },
      /* 5 · Foice Rubra */
      ns5: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          z = rnd(0, 6);
        golpe78(x, y - 10, R * 1.55, z, S, { esc: 0.5, flat: 0.62, life: 430, luz: 0.7 });
        golpe78(x, y - 10, R * 1.4, z + 2.6, S, { esc: 0.5, flat: 0.62, life: 430, delay: 70, luz: 0.7 });
        setTimeout(() => {
          risca78(x, y - 12, z, R * 1.4, S, { esc: 0, w: 30, life: 280 });
          estouro78(x, y - 10, 50, S, { n: 22 });
          aneis78(x, y, R * 1.3, S, 2, 6);
          brasas78(x, y - 10, 20, S, { v: 260, g: 260 });
          volta(x, y - 12, s, 6, R * 0.7);
          if (s === P) shake(6);
          hit && hit();
        }, 150);
      },
      /* 6 · Escudo de Sangue */
      ns6: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, S, 2, 5);
        sombra78(...ecen(s), 80, 1000, 0.55);
        f3(4600, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.03, 0.1),
            u = mola3(clamp01(tm / 330)),
            p = 1 + 0.05 * Math.pow(Math.abs(Math.sin(tm / 340)), 5);
          domo80(g, x, y - 2, 46 * u * p, S, a * 0.85, tm * 0.8, { arcos: 5 });
          for (let j = 0; j < 2; j++) {
            const P0 = [];
            for (let i = 0; i <= 16; i++) {
              const z = (tm / 300) * (j ? -1 : 1) + (i / 16) * 3.4 + j * 2;
              P0.push([x + Math.cos(z) * 48 * u, y - 2 + Math.sin(z) * 48 * u * (j ? 0.34 : 0.8)]);
            }
            fita80(g, P0, 13, S, a * 0.8);
          }
        });
      },
      /* 7 · Lâminas Rubras: sobem do chão sob cada alvo */
      ns7: (s, t, c, hit) => {
        f3(620, (g, k, tm) => {
          const [X, Y] = efeet(t),
            u = eo(clamp01((tm - 70) / 130)),
            a = k > 0.6 ? (1 - k) / 0.4 : 1;
          comA(g, a, () => {
            soma(g, () => {
              oval(g, X, Y, 27 * Math.min(1, k * 7), 12 * Math.min(1, k * 7), ps[1], 3);
              nucleo(g, S, X, Y, 20, 0.5);
            });
            if (u > 0) {
              g.save();
              g.beginPath();
              g.rect(X - 60, Y - 160, 120, 163);
              g.clip();
              for (const [dx, z, h] of [
                [0, 0, 128],
                [-15, -0.24, 88],
                [15, 0.24, 88],
              ])
                espada80(g, X + dx * 0.5 + Math.sin(z) * h * 0.6 * u, Y - h * 0.62 * u + 10, -1.571 + z, h, S, {
                  ponta: 1,
                  tipo: 'espada',
                });
              g.restore();
            }
          });
          glow3(X, Y - 20, 44, ps[1], 0.6 * a);
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          estouro78(X, Y, 34, S, { n: 14, life: 300 });
          brasas78(X, Y, 10, S, { ang: -1.57, ab: 0.8, v: 230, g: 420 });
          hit && hit();
        }, 150);
      },
      /* 8 · Poça Faminta */
      ns8: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        if (!c.start) {
          const z = Math.random() * TAU,
            d = R * 0.55,
            X = x + Math.cos(z) * d,
            Y = y + Math.sin(z) * d * 0.5;
          pilares80(X, Y, 12, 84, S, { life: 360 });
          brasas78(X, Y, 6, S, { ang: -1.57, ab: 0.6, v: 150, g: 420 });
          volta(X, Y - 12, s, 1, 20);
          hit && setTimeout(hit, 60);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            const u = eo(clamp01(tm / 380));
            comA(g, env(k, 0.02, 0.1) * 0.7, () =>
              colaInteira(g, MANCHA78, x - R * 1.4, y - R * 0.75, R * 2.8, R * 1.5),
            );
            poca80(g, x, y, R * 1.04 * u, S, tm * 1.5, env(k, 0.03, 0.1));
            comA(g, env(k, 0.06, 0.1), () =>
              em(g, x, y, 0, 1, 0.5, () => {
                for (let j = 0; j < 3; j++) {
                  const P0 = [];
                  for (let i = 0; i <= 16; i++) {
                    const q = i / 16,
                      z = j * 2.094 + tm / 480 + q * 4.2;
                    P0.push([Math.cos(z) * R * 0.92 * (1 - q) * u, Math.sin(z) * R * 0.92 * (1 - q) * u]);
                  }
                  fita80(g, P0, 16, S);
                }
              }),
            );
          },
          { ground: 1 },
        );
        f3(sk.dur, (g, k) => glow3(x, y, R * 1.1, ps[1], 0.4 * env(k, 0.05, 0.1)));
      },
      /* 9 · Transfusão: dupla hélice de sangue sobe pelo corpo */
      ns9: (s, t, c, hit) => {
        sombra78(...ecen(s), 76, 1000, 0.5);
        f3(1150, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.08, 0.3),
            u = eo(Math.min(1, k * 1.7));
          for (const q of [0, 1]) {
            const P0 = [];
            for (let i = 0; i <= 20; i++) {
              const w = (i / 20) * u,
                z = w * 8 + q * Math.PI + tm / 260;
              P0.push([x + Math.cos(z) * (30 - 9 * w), y + 32 - 94 * w + Math.sin(z) * 8]);
            }
            fita80(g, P0, 17, S, a);
          }
          soma(g, () => nucleo(g, S, x, y, 26 + 7 * Math.sin(tm / 90), a * 0.6));
          glow3(x, y, 60, ps[1], 0.5 * a);
        });
        aneis78(...efeet(s), 48, S, 2, 4);
        setTimeout(() => {
          hit && hit();
          const [x, y] = ecen(s);
          estouro78(x, y - 4, 54, S, { n: 24 });
          brasas78(x, y, 18, S, { v: 170, g: -110 });
        }, 420);
      },
      /* 10 · LUA DE SANGUE */
      ns10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          V = 960,
          H = 190;
        if (me) penumbra78(x, y, V + 900, 0.8, '#0c0003');
        f3(
          V + 160,
          (g, k, tm) => {
            selo80(g, x, y, R * 1.05 * eo(Math.min(1, k * 2.6)), S, Math.min(1, k * 5), tm * 1.2, 5);
            poca80(g, x, y, R * 0.8 * eo(Math.min(1, k * 2)), S, tm, 0.75);
          },
          { ground: 1 },
        );
        f3(V + 200, (g, k, tm) => {
          const u = eo(clamp01(tm / 420)),
            f = tm > V ? 1 - (tm - V) / 200 : 1,
            z = 66 * u * (1 + 0.05 * Math.sin(tm / 70)),
            Y = y - H - 46 * (1 - u);
          soma(g, () => {
            brilho(g, S, x, Y, z * 2.6, f * 0.8);
          });
          plasma80(g, x, Y, z, S, tm * 0.4, f, 1);
          domo80(g, x, Y, z * 1.02, S, f, tm * 0.3, { arcos: 3 });
          const q = clamp01((tm - 420) / 300);
          if (q > 0)
            for (let i = 0; i < 7; i++) {
              const a = (i / 7) * TAU + tm / 800,
                d = R * 0.75 * (i ? 1 : 0);
              feixe80(
                g,
                x,
                Y + z * 0.5,
                x + Math.cos(a) * d,
                y + Math.sin(a) * d * 0.5,
                13 + 9 * q,
                S,
                tm + i * 50,
                f * q * 0.75,
              );
            }
          glow3(x, Y, z * 3, ps[1], 0.7 * f);
        });
        for (let i = 0; i < 9; i++)
          setTimeout(
            () => {
              const z = Math.random() * TAU,
                d = Math.sqrt(Math.random()) * R * 0.85,
                X = x + Math.cos(z) * d,
                Y = y + Math.sin(z) * d * 0.5;
              estouro78(X, Y - 6, 30, S, { n: 12, life: 260 });
              if (me) shake(2);
            },
            430 + i * 58,
          );
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(20);
            flash('#ff9aa8', 0.34);
          }
          estouro78(x, y - 16, 160, S, { n: 50, life: 580 });
          pilares80(x, y + 8, 90, 340, S, { life: 780 });
          aneis78(x, y, R * 1.45, S, 3, 12);
          for (let i = 0; i < 9; i++) racha78(trinca78(x, y, (i / 9) * TAU, R * 1.2, 8), 8, S, { h: 90, life: 1700 });
          brasas78(x, y - 14, 60, S, { r: R * 0.5, v: 420, life: 1300, s: 1.5, g: 260 });
          golpe78(x, y - 10, R * 1.3, 1, S, { esc: 0.4, flat: 0.6, life: 460 });
          golpe78(x, y - 10, R * 1.3, 4.1, S, { esc: 0.4, flat: 0.6, life: 460 });
          volta(x, y - 14, s, 10, R);
        }, V);
      },
    },
    [...prep78(S, 0), () => lamina80(S), () => lamina80(S, 'lanca'), () => poca78(S, 1)],
  );
}
