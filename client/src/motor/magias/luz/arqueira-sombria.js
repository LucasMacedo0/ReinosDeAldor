import './sacerdotisa.js'; // ordem de carga
import { T } from '../../../core/util.js';
import { P } from '../../../core/estado.js';
import { flash, shake, efeet, ecen, rnd } from '../../efeitos/particulas.js';
import { eo, f3, TAU, glow3, hsh, clamp01, ei, disc, PAL3 } from '../../efeitos/pecas.js';
import { EST, SPG } from '../receitas.js';
import { em, comA, nucleo, soma, fio, eio, mola3, env, brilho, bz } from '../desenho/base.js';
import {
  brasas78,
  aneis78,
  estouro78,
  penumbra78,
  risca78,
  golpe78,
  trinca78,
  racha78,
} from '../../efeitos/luz-golpes.js';
import {
  prep78,
  poca78,
  lua80t,
  cresc80,
  olho80,
  palma80,
  boca80,
  foice80,
  vult80,
  corv80,
  flec80,
  poe80,
  pilares80,
  fita80,
  espiral80,
  raio80,
  nevoa80,
  selo80,
  corrente80,
  tiro80,
  espinho80,
  plasma80,
  lua80,
  pena80t,
  classe80,
  poca80,
  tufos80,
} from '../../efeitos/luz-formas.js';
/* ARQUEIRA SOMBRIA v80 — as mesmas ideias da v77, agora em luz: miolo preto, borda roxa acesa e brasa vermelha. Números iguais. */
PAL3.breu = ['#03010a', '#5a1ec8', '#b47aff', '#f6e8ff'];
PAL3.brasaS = ['#14000a', '#c0103c', '#ff4a72', '#ffe4ec'];
for (const k of ['breu', 'brasaS']) {
  SPG[k] = 'caveira';
  EST[k] = 'luz';
}
{
  const B = 'breu',
    V = 'brasaS',
    pb = PAL3.breu,
    pv = PAL3.brasaS,
    eu = (s, t) => s === P || t === P;
  const flecha = (g, x, y, a, l, al = 1, pal = B) =>
    em(g, x, y, a, 1, 1, () => {
      const im = flec80(pal),
        h = (l * 70) / 260;
      comA(g, al, () => {
        g.imageSmoothingEnabled = true;
        g.drawImage(im, -l * 0.97, -h / 2, l, h);
        soma(g, () => comA(g, 0.35, () => g.drawImage(im, -l * 0.97, -h / 2, l, h)));
      });
    });
  const fumo = (x, y, n, r, o = {}) => tufos80(x, y, n, B, { r, s: 26, esc: 1, life: 760, up: 18, ...o });
  const rachas = (x, y, n, R, o) => {
    for (let i = 0; i < n; i++)
      racha78(trinca78(x, y, (i / n) * TAU + rnd(0, 0.4), R, 7), 6, B, o || { h: 40, life: 1100 });
  };
  const furo = (g, x, y, R, tm, a) => {
    comA(g, a, () => {
      em(g, x, y, 0, 1, 0.5, () => {
        disc(g, 0, 0, R, pb[0]);
      });
    });
    poca80(g, x, y, R * 1.06, B, tm, a * 0.9);
    em(g, x, y, 0, 1, 0.5, () => {
      const q = g.createRadialGradient(0, 0, R * 0.12, 0, 0, R * 0.8);
      q.addColorStop(0, 'rgba(2,0,8,1)');
      q.addColorStop(1, 'rgba(2,0,8,0)');
      comA(g, a, () => {
        g.fillStyle = q;
        g.beginPath();
        g.arc(0, 0, R * 0.8, 0, TAU);
        g.fill();
      });
    });
  };
  const mao = (g, x, y, h, l, al) => {
    g.save();
    g.beginPath();
    g.rect(x - 60, y - 200, 120, 203);
    g.clip();
    poe80(g, palma80(B, 1), x, y - h * 0.42, h, 0.08 * l, l, al, 0.2);
    g.restore();
  };
  classe80(
    'selvagem',
    'as',
    {
      as1: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          B,
          { spd: 0.9, w: 22, des: (g, x, y, a) => flecha(g, x + Math.cos(a) * 14, y + Math.sin(a) * 14, a, 72) },
          (X, Y, a) => {
            estouro78(X, Y, 44, B, { n: 16 });
            for (let i = -1; i < 2; i++)
              risca78(X, Y, a + i * 0.8, 34, B, { esc: 0, w: 10, delay: 40 + i * 20, life: 280 });
            fumo(X, Y, 4, 10);
            hit && hit();
          },
        ),
      /* 2 · Corvos da Noite */
      as2: (s, t, c, hit) =>
        tiro80(
          s,
          t,
          B,
          {
            spd: 0.5,
            w: 24,
            min: 240,
            cauda: 12,
            lado: (Math.random() < 0.5 ? -1 : 1) * rnd(34, 82),
            des: (g, x, y, a, tm, k) => {
              if (k < 0.16) flecha(g, x + 12, y, a, 58);
              else
                em(g, x, y, a, 1, (Math.cos(a) < 0 ? -1 : 1) * (0.55 + 0.45 * Math.abs(Math.sin(tm / 58))), () =>
                  poe80(g, corv80(B), 0, 0, 50, 0, 1, 1, 0.3),
                );
            },
          },
          (X, Y) => {
            estouro78(X, Y, 38, B, { n: 14 });
            for (let i = 0; i < 6; i++) {
              const z = rnd(0, 6),
                v = rnd(30, 74),
                w = rnd(-5, 5);
              f3(620, (g, k) =>
                em(
                  g,
                  X + Math.cos(z) * v * eo(k),
                  Y + Math.sin(z) * v * 0.7 * eo(k) + 34 * k * k,
                  z + w * k,
                  1,
                  1,
                  () => comA(g, 1 - k, () => g.drawImage(pena80t(B), 0, -5, 27, 10)),
                ),
              );
            }
            hit && hit();
          },
        ),
      /* 3 · Fome das Sombras: a boca fecha e a vida volta em fios vermelhos */
      as3: (s, t, c, hit) => {
        const V0 = 210;
        f3(V0 + 380, (g, k, tm) => {
          const [X, Y] = ecen(t),
            u = eo(clamp01(tm / 110)),
            fe = ei(clamp01((tm - 90) / (V0 - 90))),
            f = tm > V0 + 130 ? 1 - (tm - V0 - 130) / 250 : 1,
            d = 46 * (1 - fe) + 10;
          for (const l of [-1, 1])
            em(g, X, Y - l * d, 0, 1, l, () => poe80(g, boca80(B), 0, -6, 60 * u, 0, 1, f, 0.25));
          soma(g, () => nucleo(g, V, X, Y, 26 * fe, f));
          glow3(X, Y, 64, pb[1], 0.6 * f);
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          estouro78(X, Y, 46, V, { n: 18 });
          brasas78(X, Y, 14, V, { v: 210, g: 320 });
          fumo(X, Y, 4, 12);
          if (s === P) shake(3);
          hit && hit();
          for (let i = 0; i < 4; i++)
            f3(
              560,
              (g, k) => {
                const A1 = ecen(s),
                  m = [(X + A1[0]) / 2 + (i - 1.5) * 26, (Y + A1[1]) / 2 - 56 + i * 26],
                  P0 = [];
                for (let j = 0; j <= 9; j++) P0.push(bz([X, Y], m, A1, clamp01(eio(k) - (9 - j) * 0.03)));
                fita80(g, P0, 13, V);
                nucleo(g, V, ...P0[9], 9, 1);
              },
              { delay: 50 + i * 40 },
            );
        }, V0);
      },
      /* 4 · Poço Sem Fundo */
      as4: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T;
        if (!c.start) {
          f3(420, (g, k) => {
            for (let i = 0; i < 5; i++) {
              const z = i * 1.257 + k * 2,
                e = q => {
                  const d = R * (1.35 - 1.2 * eo(q));
                  return [x + Math.cos(z + q * 1.2) * d, y + Math.sin(z + q * 1.2) * d * 0.5];
                };
              fita80(
                g,
                Array.from({ length: 7 }, (_, j) => e(Math.max(0, k - (6 - j) * 0.05))),
                15,
                B,
                Math.sin(k * Math.PI),
              );
            }
          });
          hit && setTimeout(hit, 60);
          return;
        }
        f3(
          sk.dur,
          (g, k, tm) => {
            const a = env(k, 0.03, 0.08),
              u = mola3(clamp01(tm / 420));
            furo(g, x, y, R * u, tm * 2.4, a);
            selo80(g, x, y, R * 1.08 * u, B, a * 0.6, -tm * 2, 7);
          },
          { ground: 1 },
        );
        const Q = Array.from({ length: 6 }, (_, i) => [
          i * 1.047 + rnd(-0.3, 0.3),
          rnd(0.5, 0.85),
          rnd(48, 70),
          i % 2 ? 1 : -1,
          rnd(0, 6),
        ]).sort((p, q) => Math.sin(p[0]) - Math.sin(q[0]));
        f3(sk.dur, (g, k, tm) => {
          const a = env(k, 0.05, 0.08);
          espiral80(g, x, y, R * 1.5, B, tm / 1700, tm, 16, -1, 0.5, a);
          for (const [z, d, h, l, o] of Q) {
            const w = 0.5 + 0.5 * Math.sin(tm / 340 + o);
            if (w > 0.08) mao(g, x + Math.cos(z) * R * d, y + Math.sin(z) * R * d * 0.5 + 6, h * w, l, a);
          }
          glow3(x, y, R * 1.3, pb[1], 0.5 * a);
        });
      },
      /* 5 · Véu da Meia-Noite */
      as5: (s, t, c, hit) => {
        hit && hit();
        aneis78(...efeet(s), 52, B, 2, 5);
        fumo(...ecen(s), 7, 26);
        f3(2700, (g, k, tm) => {
          const [x, y] = ecen(s),
            a = env(k, 0.05, 0.2),
            u = eo(clamp01(tm / 380)),
            Y = y - 50;
          poe80(g, cresc80(B), x, Y, 82 * u, 0.5 + 0.05 * Math.sin(tm / 400), 1, a, 0.3);
          for (const l of [-1, 1])
            for (let j = 0; j < 4; j++) {
              const P0 = [];
              for (let i = 0; i <= 9; i++) {
                const q = i / 9;
                P0.push([
                  x + l * (9 + (15 + j * 7) * Math.sin(q * 1.7) + Math.sin(tm / 170 + q * 4 + j) * 4 * q),
                  y - 28 + (62 + j * 3) * q * u,
                ]);
              }
              fita80(g, P0.reverse(), 17, B, a * 0.8);
            }
          soma(g, () => {
            for (let i = 0; i < 9; i++) {
              const w = (tm / 1200 + i / 9) % 1,
                z = i * 2.4 + tm / 900;
              comA(g, a * Math.sin(w * Math.PI), () =>
                nucleo(g, i % 3 ? B : V, x + Math.cos(z) * 38, y + 26 - 78 * w, 6, 1),
              );
            }
          });
          glow3(x, Y, 74, pb[1], 0.55 * a);
        });
      },
      /* 6 · Passo nas Trevas */
      as6: (s, t, c, hit, sk) => {
        const [x0, y0] = c.de || efeet(s),
          X = c.x,
          Y = c.y,
          [gx, gy] = c.chao || [x0, y0],
          R = (sk.rad || 1.6) * T;
        f3(
          420,
          (g, k) => {
            const e = q => [x0 + (X - x0) * eio(q), y0 + (Y - y0) * eio(q)];
            fita80(
              g,
              Array.from({ length: 12 }, (_, i) => e(clamp01(k * 1.5 - (11 - i) * 0.05))),
              38,
              B,
              1 - k * k,
            );
          },
          { ground: 1 },
        );
        for (const [px, py, d] of [
          [x0, y0, 0],
          [X, Y, 150],
        ]) {
          f3(
            620,
            (g, k, tm) =>
              furo(g, px, py, 34 * Math.sin(Math.min(1, k * 1.3) * 2.4) + 2, tm * 3, k > 0.7 ? (1 - k) / 0.3 : 1),
            { ground: 1, delay: d },
          );
          setTimeout(() => {
            fumo(px, py - 14, 6, 18);
            pilares80(px, py, 18, 120, B, { life: 420 });
          }, d);
        }
        f3(520, (g, k, tm) => poe80(g, vult80(B), x0, y0 - 30 + 12 * k, 82, 0, 1, (1 - k) * 0.9, 0.3));
        f3(sk.chao || 3000, (g, k, tm) => furo(g, gx, gy, R * mola3(clamp01(tm / 300)), tm * 2, env(k, 0.04, 0.1)), {
          ground: 1,
        });
        const Q = Array.from({ length: 7 }, (_, i) => [
          i * 0.9 + rnd(-0.2, 0.2),
          rnd(0.3, 0.85),
          rnd(50, 74),
          i % 2 ? 1 : -1,
          rnd(0, 6),
        ]).sort((p, q) => Math.sin(p[0]) - Math.sin(q[0]));
        f3(sk.chao || 3000, (g, k, tm) => {
          const a = env(k, 0.06, 0.1);
          for (const [z, d, h, l, o] of Q) {
            const w = 0.6 + 0.4 * Math.sin(tm / 260 + o);
            mao(
              g,
              gx + Math.cos(z) * R * d,
              gy + Math.sin(z) * R * d * 0.5 + 6,
              h * w * mola3(clamp01(tm / 260)),
              l,
              a,
            );
          }
          glow3(gx, gy, R * 1.3, pb[1], 0.45 * a);
        });
        hit && hit();
      },
      as6z: (s, t, c, hit) => {
        const a = Math.random() * TAU,
          X = c.x + Math.cos(a) * 26,
          Y = c.y + Math.sin(a) * 13;
        f3(320, (g, k) => mao(g, X, Y + 6, 92 * Math.sin(k * Math.PI), Math.cos(a) < 0 ? -1 : 1, 1));
        setTimeout(() => {
          estouro78(X, Y - 22, 26, B, { n: 8, life: 240 });
          hit && hit();
        }, 90);
      },
      /* 7 · Lua Partida */
      as7: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          W0 = 420,
          H = 122,
          Q = Array.from({ length: 7 }, (_, i) => i * 0.9 + rnd(-0.2, 0.2));
        f3(W0, (g, k) => selo80(g, x, y, R * (1.1 - 0.1 * k), B, k, k * 700, 6), { ground: 1 });
        f3(W0, (g, k, tm) => {
          const u = eo(clamp01(tm / 190)),
            tr = k > 0.5 ? rnd(-2.6, 2.6) : 0,
            Z = 42 * u,
            Y = y - H;
          soma(g, () => brilho(g, B, x, Y, Z * 2.4, 0.7 * u));
          lua80(g, x + tr, Y, Z, B, u);
          comA(g, 0.5, () => disc(g, x + tr, Y, Z * 0.96, '#05010e'));
          if (k > 0.35)
            soma(g, () => {
              const e = clamp01((k - 0.35) / 0.55);
              for (const z of Q) {
                const P0 = [[x + tr, Y]];
                for (let j = 1; j < 5; j++)
                  P0.push([
                    x + tr + (Math.cos(z + (hsh(z * 9 + j) - 0.5) * 0.8) * Z * e * j) / 4,
                    Y + (Math.sin(z + (hsh(z * 9 + j) - 0.5) * 0.8) * Z * e * j) / 4,
                  ]);
                fio(g, P0, [
                  [6, pv[1], 0.7],
                  [2, pv[3]],
                ]);
              }
            });
          glow3(x, Y, 90, pb[1], 0.7 * u);
        });
        setTimeout(() => {
          estouro78(x, y - H, 62, B, { n: 24 });
          for (let i = 0; i < 8; i++) {
            const z = (i / 8) * TAU,
              X = x + Math.cos(z) * R * 0.66 * (i % 2 ? 1 : 0.5),
              Y = y + Math.sin(z) * R * 0.33 * (i % 2 ? 1 : 0.5);
            f3(
              190,
              (g, k) => {
                const e = k * k;
                fita80(
                  g,
                  Array.from({ length: 6 }, (_, j) => {
                    const q = Math.max(0, e - (5 - j) * 0.1);
                    return [x + (X - x) * q, y - H + (Y - y + H) * q];
                  }),
                  24,
                  B,
                );
                plasma80(g, x + (X - x) * e, y - H + (Y - y + H) * e, 10, B, k * 400, 1, 1);
              },
              { delay: i * 16 },
            );
            setTimeout(
              () => {
                estouro78(X, Y - 6, 38, i % 3 ? B : V, { n: 12, life: 300 });
                f3(560, (g, k) =>
                  espinho80(
                    g,
                    X,
                    Y + 6,
                    44 + 14 * hsh(i),
                    Math.cos(z) * 0.4,
                    15,
                    B,
                    mola3(clamp01(k * 4)),
                    k > 0.6 ? (1 - k) / 0.4 : 1,
                  ),
                );
              },
              i * 16 + 190,
            );
          }
        }, W0 - 170);
        setTimeout(() => {
          aneis78(x, y, R * 1.25, B, 2, 8);
          fumo(x, y, 8, R * 0.6, { s: 36 });
          if (s === P) shake(7);
          hit && hit();
        }, W0 + 40);
      },
      /* 8 · Ceifadora */
      as8: (s, t, c, hit) => {
        const W0 = 380;
        f3(W0 + 520, (g, k, tm) => {
          const [X, Y] = efeet(t),
            l = ecen(s)[0] < X ? 1 : -1,
            u = eo(clamp01(tm / 190)),
            q = ei(clamp01((tm - 210) / (W0 - 210))),
            f = tm > W0 + 180 ? 1 - (tm - W0 - 180) / 340 : 1,
            bx = X + l * 20,
            by = Y - 50 - 8 * Math.sin(tm / 170);
          poe80(g, vult80(B), bx, by, 118 * (0.6 + 0.4 * u), 0, -l, u * f, 0.25);
          em(g, bx - l * 14, by + 4, l * (1.1 - 2.9 * q), l, 1, () =>
            poe80(g, foice80(V), 0, -34, 112, 0, -1, u * f, 0.35),
          );
          glow3(bx, by, 90, pb[1], 0.7 * u * f);
        });
        setTimeout(() => {
          const [X, Y] = ecen(t);
          golpe78(X, Y, 78, -2.4, V, { esc: 0.5, life: 330 });
          golpe78(X, Y, 60, 0.6, B, { esc: 0.3, delay: 50, life: 300 });
          risca78(X, Y, 0.5, 78, V, { esc: 0.3, w: 20, delay: 30, life: 320 });
          estouro78(X, Y, 48, V, { n: 20 });
          brasas78(X, Y, 16, V, { ang: 0.5, ab: 1, v: 250, g: 300 });
          if (s === P) shake(5);
          hit && hit();
        }, W0 - 30);
      },
      /* 9 · Cárcere de Sombras */
      as9: (s, t, c, hit, sk) =>
        tiro80(
          s,
          t,
          B,
          { spd: 0.85, w: 20, des: (g, x, y, a) => flecha(g, x + Math.cos(a) * 14, y + Math.sin(a) * 14, a, 66) },
          (X0, Y0) => {
            const dur = sk.preso || 2000;
            estouro78(X0, Y0, 44, B, { n: 18 });
            f3(
              dur,
              (g, k, tm) => {
                if (t.hp > 0) furo(g, ...efeet(t), 40 * mola3(clamp01(tm / 240)), tm * 2, env(k, 0.03, 0.12));
              },
              { ground: 1 },
            );
            f3(dur, (g, k, tm) => {
              if (t.hp <= 0) return;
              const [X, Y] = efeet(t),
                a = env(k, 0.03, 0.12),
                u = mola3(clamp01(tm / 260)),
                fe = eio(clamp01((tm - 120) / 220)),
                n = 9,
                L = Array.from({ length: n }, (_, i) => (i / n) * TAU + 0.17).sort((p, q) => Math.sin(p) - Math.sin(q));
              for (const z of L) {
                const P0 = [];
                for (let i = 0; i <= 8; i++) {
                  const q = i / 8,
                    r = 33 * (1 - 0.82 * fe * Math.pow(q, 2.4)) * (1 + 0.12 * Math.sin(q * 3));
                  P0.push([X + Math.cos(z) * r, Y + Math.sin(z) * r * 0.42 - 82 * q * u]);
                }
                const f = a * (Math.sin(z) < 0 ? 0.5 : 1);
                comA(g, f * 0.85, () => fio(g, P0, [[7, pb[0]]]));
                fita80(g, P0.reverse(), 14, B, f);
              }
              for (let j = 0; j < 2; j++)
                corrente80(g, X - 32, Y - 26 - j * 24, X + 32, Y - 30 - j * 24, V, tm * 0.5, a * fe, 0.75);
              soma(g, () => nucleo(g, V, X, Y - 84 * u, 12 + 3 * Math.sin(tm / 90), a));
              glow3(X, Y - 36, 62, pb[1], 0.5 * a);
            });
            if (s === P) shake(3);
            hit && hit();
          },
        ),
      /* 10 · NOITE ETERNA */
      as10: (s, t, c, hit, sk) => {
        const { x, y } = c,
          R = sk.rad * T,
          me = eu(s, t),
          W0 = 900,
          H = 170;
        if (me) penumbra78(x, y, W0 + 900, 0.88, '#04000c');
        f3(
          W0 + 420,
          (g, k, tm) => {
            const u = eo(clamp01(tm / 320)),
              f = tm > W0 ? 1 - (tm - W0) / 420 : 1;
            furo(g, x, y, R * 1.05 * u, tm * 2, f);
            selo80(g, x, y, R * 1.12 * u, B, f, -tm * 1.6, 7);
          },
          { ground: 1 },
        );
        f3(W0 + 300, (g, k, tm) => {
          const u = eo(clamp01((tm - 120) / 280)),
            f = tm > W0 ? 1 - (tm - W0) / 300 : 1,
            Y = y - H;
          g.imageSmoothingEnabled = true;
          for (let i = 0; i < 14; i++) {
            const z = i * 2.4 + tm / 2200,
              d = 30 + 92 * Math.sqrt((i + 0.5) / 14),
              e = 52 + 14 * hsh(i);
            comA(g, 0.85 * f * Math.min(1, tm / 200), () =>
              em(g, x + Math.cos(z) * d * 1.2, Y + Math.sin(z) * d * 0.42, z, 1, 1, () =>
                g.drawImage(nevoa80(B, i % 3, 1), -e, -e * 0.8, e * 2, e * 1.6),
              ),
            );
          }
          em(g, x, Y, 0, 1, Math.max(0.04, u), () => poe80(g, olho80(V), 0, 0, 104, 0, 1, f, 0.3));
          if (tm > 380)
            for (let i = 0; i < 4; i++) {
              const sd = ((tm / 70) | 0) + i * 13;
              if (hsh(sd) > 0.55) {
                const z = hsh(sd * 3) * TAU;
                raio80(
                  g,
                  x + Math.cos(z) * 90,
                  Y + Math.sin(z) * 34,
                  x + Math.cos(z) * 170,
                  Y + Math.sin(z) * 90,
                  B,
                  sd,
                  5,
                  f * 0.9,
                  2,
                );
              }
            }
          espiral80(g, x, y - 30, R * 1.6, B, tm / 700, tm, 18, -1, 0.6, f);
          glow3(x, Y, 170, pv[1], 0.6 * u * f);
        });
        for (let i = 0; i < 22; i++) {
          const z = Math.random() * TAU,
            d = Math.sqrt(Math.random()) * R * 0.95,
            X = x + Math.cos(z) * d,
            Y = y + Math.sin(z) * d * 0.5,
            D = 260 + i * 27;
          f3(
            150,
            (g, k) => {
              const e = k * k,
                by = Y - 240 * (1 - e);
              fita80(
                g,
                [0, 1, 2, 3, 4].map(j => [X, by - 90 + j * 20]),
                14,
                i % 4 ? B : V,
                0.9,
              );
              flecha(g, X, by, 1.571, 78, 1, i % 4 ? B : V);
            },
            { delay: D },
          );
          setTimeout(() => {
            estouro78(X, Y - 4, 27, i % 4 ? B : V, { n: 8, life: 240 });
            if (me && i % 3 === 0) shake(3);
          }, D + 150);
          f3(W0 - D - 150 + 60, (g, k) => flecha(g, X, Y + 8, 1.571, 70, 1, i % 4 ? B : V), { delay: D + 150 });
        }
        setTimeout(() => {
          hit && hit();
          if (me) {
            shake(21);
            flash('#d0a8ff', 0.34);
          }
          estouro78(x, y - 14, 170, B, { n: 52, life: 620 });
          estouro78(x, y - 14, 90, V, { n: 26, life: 460 });
          pilares80(x, y + 8, 90, 340, B, { life: 780 });
          aneis78(x, y, R * 1.5, B, 3, 13);
          rachas(x, y, 9, R * 1.2, { h: 90, life: 1800 });
          fumo(x, y - 8, 18, R, { s: 64, life: 1300, up: 50 });
          for (let i = 0; i < 10; i++) {
            const z = (i / 10) * TAU;
            f3(1000, (g, k, tm) => {
              const d = R * 1.8 * eo(k);
              em(
                g,
                x + Math.cos(z) * d,
                y - 24 + Math.sin(z) * d * 0.6 - 70 * k,
                Math.atan2(Math.sin(z) * 0.6 - 0.3, Math.cos(z)),
                1,
                (Math.cos(z) < 0 ? -1 : 1) * (0.55 + 0.45 * Math.abs(Math.sin(tm / 58))),
                () => poe80(g, corv80(B), 0, 0, 46, 0, 1, 1 - k * k, 0.3),
              );
            });
          }
          brasas78(x, y - 14, 54, V, { r: R * 0.5, v: 400, life: 1400, s: 1.4 });
        }, W0);
      },
    },
    [
      () => flec80(B),
      () => flec80(V),
      () => corv80(B),
      () => vult80(B),
      () => foice80(V),
      () => boca80(B),
      () => palma80(B, 1),
      () => olho80(V),
      () => cresc80(B),
      () => lua80t(B),
      () => poca78(B, 1),
      ...prep78(V, 0.5),
    ],
  );
}
