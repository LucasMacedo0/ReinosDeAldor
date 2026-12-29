import '../efeitos/pecas-folhas.js'; // ordem de carga
import { T } from '../../core/util.js';
import { P } from '../../core/estado.js';
import { hexRGB } from '../personagem/aparencia.js';
import { FXP, efeet, shake, rnd, ecen, $set_impact, freezeGround, hexA } from '../efeitos/particulas.js';
import {
  HEAD,
  eFly,
  eColumn,
  eSigil,
  eSquares,
  eFlames,
  eShock,
  eCrack,
  eCut,
  eFlare,
  PAL3,
  eo,
  big,
  f3,
  boom,
  stamp,
  TAU,
  BIG,
  ei,
  clamp01,
  spike,
  eSpikes,
  bolt3,
  poly,
  oval,
  glow3,
  ePuffs,
  puff,
  nq,
  crescent,
  disc,
  hsh,
  bump,
  shot,
} from '../efeitos/pecas.js';
import { put4, eSpr } from '../efeitos/pecas-folhas.js';
import { feixe4 } from './acabamento.js';
import { luzMagia } from '../desenho/atmosfera.js';
import { marcaDeLuta } from '../desenho/natureza.js';
import { SPEC_SKILLS } from '../../dados/classes/habilidades.js';
/* =====================================================================
   RECEITAS VISUAIS DE CADA HABILIDADE (usa as peças de fx3.js)
   SKFX[id] = função (de, alvo, centro, aoAcertar, habilidade)
   ===================================================================== */
const SPG = {
  furia: 'chama',
  armas: 'espada',
  gladiador: 'estrela',
  fogo: 'chama',
  gelo: 'floco',
  arcano: 'runa',
  precisao: 'flecha',
  tempestade: 'raio',
  selvagem: 'pata',
  bastiao: 'escudo',
  vinganca: 'espinho',
  juramento: 'martelo',
  luz: 'cruz',
  natureza: 'folha',
  lua: 'lua',
  ossos: 'osso',
  praga: 'bolha',
  sangue: 'gota',
  punho: 'punho',
  vento: 'vento',
  harmonia: 'lotus',
  elemental: 'gema',
  draconico: 'olho',
  espectral: 'fantasma',
};
const EST = {
  fogo: 'fogo',
  furia: 'fogo',
  draconico: 'fogo',
  gelo: 'gelo',
  bastiao: 'pedra',
  gladiador: 'pedra',
  praga: 'gosma',
  sangue: 'sangue',
  vinganca: 'sangue',
  armas: 'sangue',
};
const B3 = {
  /* projétil: cab = desenho da cabeça */
  tiro(cab, o = {}) {
    return (s, t, c, hit, sk) => {
      const pal = o.pal || sk.tag,
        gl = o.gl || SPG[sk.tag],
        [x, y] = ecen(s);
      eFlare(x + (P && s.dir === 2 ? -10 : 10), y, 10, pal, { life: 160 });
      shot(
        s,
        t,
        {
          head: cab,
          pal,
          spd: o.spd || 0.42,
          arc: o.arc === 'rnd' ? rnd(-34, 34) : o.arc || 0,
          tail: o.tail,
          sz: o.sz,
        },
        (hx, hy) => {
          boom(hx, hy, pal, gl, o.st || EST[pal], o.b || 1);
          o.fim && o.fim(hx, hy, pal, gl);
          hit && hit();
        },
      );
    };
  },
  /* cortes: lista [ângulo, varredura, raio, atraso] */
  corte(L, o = {}) {
    return (s, t, c, hit, sk) => {
      const pal = o.pal || sk.tag,
        [x, y] = ecen(t);
      L.forEach(([a, w, r, d = 0], i) => {
        eCut(x, y, r, a, w, pal, { delay: d, w: o.w || 10, life: o.life || 280 });
        setTimeout(() => {
          eSquares(x, y, 7, pal, { v: 140 });
          if (i === L.length - 1) {
            boom(x, y, pal, o.gl || SPG[sk.tag], o.st || EST[pal], o.b || 0.8);
            o.fim && o.fim(x, y, pal);
          }
        }, d + 90);
      });
      setTimeout(() => hit && hit(), L[L.length - 1][3] ? 120 : 90);
    };
  },
  /* objeto gigante que cai no alvo */
  queda(nome, o = {}) {
    return (s, t, c, hit, sk) => {
      const pal = o.pal || sk.tag,
        [x, y] = c && c.x ? [c.x, c.y] : efeet(t),
        T0 = o.t || 300,
        S = o.s || 1,
        H = o.h || 190,
        dx = o.dx || 0;
      eSigil(x, y, (sk.rad || 1.2) * 26, SPG[sk.tag], pal, { life: T0 + 420 });
      f3(T0, (g, k) => {
        const e = ei(k),
          yy = y - (o.base ?? 20) * S - H * (1 - e),
          xx = x + dx * (1 - e);
        g.globalAlpha = Math.min(1, k * 4);
        for (let i = 3; i > 0; i--)
          big(nome, g, pal, xx + dx * 0.06 * i, yy - i * 9, S, (o.rot || 0) + (o.gira || 0) * (1 - e), 0, 0.16);
        big(nome, g, pal, xx, yy, S, (o.rot || 0) + (o.gira || 0) * (1 - e), k * 1000);
        glow3(xx, yy, 40 * S, PAL3[pal][1], 0.5);
      });
      setTimeout(() => {
        f3(260, (g, k) => big(nome, g, pal, x, y - (o.base ?? 20) * S, S, o.rot || 0, 1000, 1 - k));
        boom(x, y - 14, pal, SPG[sk.tag], o.st || EST[pal], o.b || 1.6);
        eCrack(x, y, (sk.rad || 1.4) * 30, pal);
        eShock(x, y, (sk.rad || 1.4) * 34, pal, { delay: 80, w: 8 });
        shake(o.sh || 6);
        hit && hit();
      }, T0);
    };
  },
  /* onda em volta de quem usa (ou do alvo, quando a habilidade cai no alvo) */
  nova(o = {}) {
    return (s, t, c, hit, sk) => {
      const pal = o.pal || sk.tag,
        gl = o.gl || SPG[sk.tag],
        x = c.x,
        y = c.y,
        R = (sk.rad || 2) * T;
      if (o.pre) o.pre(x, y, R, pal, gl, s);
      const go = () => {
        eShock(x, y, R, pal, { w: o.w || 9 });
        if (o.duplo !== 0) eShock(x, y, R * 0.7, pal, { delay: 110, w: 5 });
        eFlare(x, y - 12, R * 0.55, pal);
        (o.st || ['glifos']).forEach(st => PECA[st] && PECA[st](x, y, R, pal, gl, s));
        shake(o.sh || 4);
        hit && hit();
      };
      o.t ? setTimeout(go, o.t) : go();
    };
  },
  /* linha: c tem sx, sy, ex, ey, a */
  linha(modo, o = {}) {
    return (s, t, c, hit, sk) => {
      const pal = o.pal || sk.tag,
        p = PAL3[pal],
        gl = o.gl || SPG[sk.tag],
        { sx, sy, ex, ey, a } = c,
        L = Math.hypot(ex - sx, ey - sy);
      if (modo === 'feixe') {
        const w = o.w || 12;
        f3(520, (g, k, t2) => {
          if (typeof feixe4 === 'function') {
            feixe4(g, pal, sx, sy, ex, ey, w, t2, k);
            for (let i = 0; i < 5; i++)
              glow3(sx + ((ex - sx) * i) / 4, sy + ((ey - sy) * i) / 4, 36, p[1], 0.3 * (1 - k));
            return;
          }
          const q = w * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85),
            n = 16;
          for (const [m, col, al] of [
            [1.5, p[1], 0.4],
            [1, p[1], 1],
            [0.66, p[2], 1],
            [0.3, p[3], 1],
          ]) {
            g.globalAlpha = al;
            g.fillStyle = col;
            g.beginPath();
            for (const sg of [1, -1])
              for (let j = 0; j <= n; j++) {
                const i = sg > 0 ? j : n - j,
                  u = i / n,
                  off = sg * ((q * m) / 2 + Math.sin(i * 2.1 + (t2 / 35) * sg) * 1.6) * (u < 0.06 ? u / 0.06 : 1);
                g[j || sg < 0 ? 'lineTo' : 'moveTo'](
                  sx + (ex - sx) * u - Math.sin(a) * off,
                  sy + (ey - sy) * u + Math.cos(a) * off,
                );
              }
            g.closePath();
            g.fill();
          }
          for (let i = 0; i < 5; i++)
            glow3(sx + ((ex - sx) * i) / 4, sy + ((ey - sy) * i) / 4, 36, p[1], 0.3 * (1 - k));
        });
        eFlare(sx + Math.cos(a) * 14, sy + Math.sin(a) * 14, 22, pal);
        boom(ex, ey, pal, gl, EST[pal], 0.7);
        if (o.fim) o.fim(ex, ey, pal, c);
      } else if (modo === 'flecha') {
        const cab = o.cab || HEAD.lanca(26, 5),
          tr = [];
        f3(L / (o.spd || 0.8), (g, k, t2) => {
          const x = sx + (ex - sx) * k,
            y = sy + (ey - sy) * k;
          tr.push([x, y]);
          if (tr.length > 14) tr.shift();
          for (let i = 1; i < tr.length; i++) {
            g.strokeStyle = p[i > 9 ? 3 : i > 5 ? 2 : 1];
            g.lineWidth = (i / tr.length) * (o.w || 8);
            g.beginPath();
            g.moveTo(...tr[i - 1]);
            g.lineTo(...tr[i]);
            g.stroke();
          }
          cab(g, x, y, a, t2, p, tr);
          glow3(x, y, 30, p[1], 0.6);
        });
        for (let i = 1; i < 5; i++)
          setTimeout(
            () => eShock(sx + ((ex - sx) * i) / 5, sy + ((ey - sy) * i) / 5 + 14, 20, pal, { w: 4, life: 300 }),
            (i * L) / 5 / 0.8,
          );
      } else {
        const n = Math.round(L / (o.passo || 19));
        for (let i = 1; i <= n; i++) {
          const u = i / n,
            x = sx + (ex - sx) * u,
            y = sy + 16 + (ey - sy) * u,
            d = i * (o.dt || 34);
          if (modo === 'fogo') eFlames(x, y, 9 + u * 5, 3, pal, { h: 26 + u * 16, delay: d, life: 520 });
          if (modo === 'gelo') eSpikes(x, y, 9 + u * 12, 4, 'gelo', pal, { h: 18 + u * 20, delay: d, life: 780 });
          if (modo === 'pedra') eSpikes(x, y, 9, 3, 'pedra', pal, { h: 26, delay: d, life: 780, wd: 1.3 });
          if (modo === 'vento')
            f3(
              420,
              (g, k) => {
                for (let j = 0; j < 3; j++)
                  crescent(g, x, y - 10 - j * 7, 10 + j * 3 + u * 6, j * 2 + k * 9, 3.4, 0.45, p, 5, 0.5);
              },
              { delay: d },
            );
          if (modo === 'alma')
            f3(
              620,
              (g, k, t) =>
                put4(g, 'fantasma', pal, t / 80 + i, x + Math.sin(i + k * 7) * 7, y - 20 - k * 22, {
                  s: 0.6 + u * 0.4,
                  a: Math.min(1, k * 6) * (1 - k) * 1.6,
                  flip: ex < sx,
                }),
              { delay: d },
            );
        }
      }
      hit && hit();
    };
  },
  /* corrente entre alvos: c.from = ponto anterior, c.k = salto */
  elo(modo, o = {}) {
    return (s, t, c, hit, sk) => {
      const pal = o.pal || sk.tag,
        p = PAL3[pal],
        gl = o.gl || SPG[sk.tag],
        [x1, y1] = c.from,
        [x2, y2] = ecen(t),
        sd = Math.random() * 99,
        d = c.k * 70;
      f3(
        380,
        (g, k, t2) => {
          g.globalAlpha = k > 0.5 ? (1 - k) * 2 : 1;
          if (modo === 'raio') bolt3(g, x1, y1, x2, y2, sd + Math.floor(t2 / 55), p, 4 * (1 - k * 0.6), 12);
          else if (modo === 'estrela') {
            g.strokeStyle = p[1];
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.stroke();
            g.strokeStyle = p[3];
            g.lineWidth = 1;
            g.stroke();
            for (let i = 1; i < 5; i++)
              stamp(
                g,
                gl,
                pal,
                x1 + ((x2 - x1) * i) / 5,
                y1 + ((y2 - y1) * i) / 5 + Math.sin(i * 2 + t2 / 90) * 3,
                0.8,
                t2 / 200,
              );
          } else {
            for (let i = 0; i <= 8; i++) {
              const u = (clamp01(k * 2.4) * i) / 8;
              stamp(
                g,
                gl,
                pal,
                x1 + (x2 - x1) * u,
                y1 + (y2 - y1) * u - Math.sin(u * 3.14) * 14,
                0.6 + i / 9,
                i + t2 / 150,
              );
            }
          }
          glow3((x1 + x2) / 2, (y1 + y2) / 2, 50, p[1], 0.3 * (1 - k));
        },
        { delay: d },
      );
      setTimeout(() => boom(x2, y2, pal, gl, o.st || EST[pal], 0.7), d);
      hit && hit();
    };
  },
  /* zona: marca no chão ao começar e uma peça a cada pulso */
  zona(chao, pulso, o = {}) {
    return (s, t, c, hit, sk) => {
      const pal = o.pal || sk.tag,
        gl = o.gl || SPG[sk.tag],
        R = sk.rad * T;
      if (c.start) {
        CHAO[chao](c.x, c.y, R, pal, gl, sk.dur, sk.self ? s : null);
        return;
      }
      const go = PULSO[pulso](c.x, c.y, R, pal, gl, s, o);
      hit && setTimeout(hit, go || 120);
    };
  },
  /* reforço: símbolos sobem em espiral */
  aura(o = {}) {
    return s => {
      const sk = o,
        pal = o.pal,
        gl = o.gl || SPG[pal],
        p = PAL3[pal];
      eSigil(0, 0, 34, gl, pal, { src: s, life: 1100, n: o.n || 6 });
      f3(o.life || 1000, (g, k, t) => {
        const [x, y] = efeet(s);
        put4(g, 'aura', pal, t / 60, x, y + 6, { s: 1, ay: 0.98, a: Math.min(1, k * 6, (1 - k) * 3) * 0.95 });
      });
      const N = o.q || 7;
      f3(o.life || 1000, (g, k, t) => {
        const [x, y] = efeet(s);
        for (let i = 0; i < N; i++) {
          const u = k * 1.25 - i * 0.06;
          if (u < 0 || u > 1) continue;
          const a = (i / N) * TAU + u * 5;
          stamp(
            g,
            gl,
            pal,
            x + Math.cos(a) * 20 * (1 - u * 0.4),
            y - 4 - u * 62 + Math.sin(a) * 7,
            o.sc || 1,
            o.gira ? t / 160 : 0,
            u > 0.75 ? (1 - u) * 4 : 1,
          );
        }
        glow3(x, y - 22, 46, p[1], 0.5 * bump(k));
      });
      if (o.st) PECA[o.st](...efeet(s), 40, pal, gl, s);
      if (o.big)
        f3(760, (g, k) => {
          const [x, y] = efeet(s);
          big(
            o.big,
            g,
            pal,
            x,
            y - 46 - k * 16,
            (o.bs || 0.8) * (0.7 + 0.3 * eo(Math.min(1, k * 4))),
            0,
            k * 900,
            k < 0.6 ? 0.9 : (1 - k) * 2.2,
          );
        });
    };
  },
  /* escudo: cúpula facetada que dura enquanto o escudo durar */
  cupula(o = {}) {
    return (s, t, c, hit, sk) => {
      const pal = o.pal,
        gl = o.gl || SPG[pal],
        p = PAL3[pal],
        N = o.q || 5;
      eShock(...efeet(s), 36, pal);
      eFlare(...ecen(s), 26, pal);
      f3(o.dur || 10000, (g, k, tm, e) => {
        if (s === P && (!P.shield || P.shield <= 0) && tm > 300) {
          e.life = 0;
          return;
        }
        const [x, y0] = efeet(s),
          y = y0 - 22 - (s.lift || 0),
          q = Math.min(1, tm / 220),
          R = 25 * eo(q);
        g.globalAlpha = (0.55 + 0.12 * Math.sin(tm / 260)) * (k > 0.92 ? (1 - k) / 0.08 : 1);
        if (o.forma !== 'giro') {
          g.fillStyle = hexA(p[1], 0.14);
          g.beginPath();
          g.ellipse(x, y, R, R * 1.1, 0, 0, TAU);
          g.fill();
          put4(g, 'cupula', pal, tm / 90, x, y, { s: R / 33 });
        }
        for (let i = 0; i < N; i++) {
          const a = (i / N) * TAU + tm / (o.vel || 700);
          if (Math.sin(a) < -0.2 && o.forma === 'giro') g.globalAlpha *= 0.6;
          stamp(g, gl, pal, x + Math.cos(a) * R, y + 4 + Math.sin(a) * R * 0.42, o.sc || 1.1, o.gira ? tm / 200 : 0);
        }
      });
    };
  },
  cura(o = {}) {
    return s => {
      const pal = o.pal,
        gl = o.gl || 'cruz',
        [x, y] = efeet(s);
      eSigil(0, 0, 32, SPG[pal], pal, { src: s, life: 900 });
      if (!o.semLuz) eColumn(x, y, 26, 110, pal, { life: 620 });
      eFly(x, y - 14, o.q || 9, gl, pal, { up: 1, v: 46, rise: 46, g: 0, spin: 0, life: 950 });
      if (o.big)
        f3(820, (g, k) =>
          big(o.big, g, pal, x, y - 2, (o.bs || 1) * eo(Math.min(1, k * 3)), 0, 0, k > 0.6 ? (1 - k) * 2.5 : 1),
        );
    };
  },
  invoca(o = {}) {
    return (s, t, c) => {
      const pal = o.pal,
        gl = o.gl || SPG[pal],
        x = c ? c.x : efeet(s)[0],
        y = c ? c.y : efeet(s)[1];
      eSigil(x, y, o.r || 34, gl, pal, { life: 1100 });
      f3(
        1000,
        (g, k, t) =>
          put4(g, 'portal', pal, t / 55, x, y, { s: ((o.r || 34) / 50) * Math.min(1, k * 5), a: (1 - k) * 3 }),
        { ground: 1 },
      );
      setTimeout(() => {
        eColumn(x, y, (o.r || 34) * 0.7, 120, pal, { life: 560 });
        PECA[o.st || 'glifos'](x, y, (o.r || 34) * 0.8, pal, gl, s);
        eShock(x, y, o.r || 34, pal);
      }, 180);
    };
  },
  investida(o = {}) {
    return (s, t, c, hit, sk) => {
      const pal = o.pal || sk.tag,
        p = PAL3[pal],
        [x1, y1] = c && c.de ? c.de : ecen(s),
        [x2, y2] = ecen(t),
        a = Math.atan2(y2 - y1, x2 - x1);
      f3(300, (g, k) => {
        for (let i = -2; i <= 2; i++) {
          const o2 = i * 7,
            L = 1 - Math.abs(i) * 0.14;
          g.strokeStyle = p[i ? 1 : 3];
          g.lineWidth = (i ? 2 : 5) * (1 - k);
          g.beginPath();
          g.moveTo(x1 + (x2 - x1) * k * 0.8 - Math.sin(a) * o2, y1 + (y2 - y1) * k * 0.8 + Math.cos(a) * o2);
          g.lineTo(x1 + (x2 - x1) * L - Math.sin(a) * o2, y1 + (y2 - y1) * L + Math.cos(a) * o2);
          g.stroke();
        }
      });
      ePuffs(x1, y1 + 18, 5, 12, '#6a5a48', '#9a8a70');
      if (o.big)
        f3(300, (g, k) =>
          big(o.big, g, pal, x1 + (x2 - x1) * eo(k), y1 + (y2 - y1) * eo(k), o.bs || 0.9, 0, 0, 1 - k * 0.5),
        );
      boom(x2, y2, pal, o.gl || SPG[sk.tag], o.st || EST[pal], 1.2);
      shake(5);
      hit && hit();
    };
  },
};
/* peças usadas pelas ondas */
const PECA = {
  glifos: (x, y, R, pal, gl) => {
    eFly(x, y - 10, 14, gl, pal, { v: R * 1.25, life: 720, g: 10, sc: 1.2 });
    eSquares(x, y - 8, 18, pal, { v: R * 2 });
  },
  fogo: (x, y, R, pal) => {
    eFlames(x, y, R * 0.82, 16, pal, { ring: 1, h: 34, life: 820 });
    eFlames(x, y, R * 0.45, 8, pal, { ring: 1, h: 26, life: 560 });
    ePuffs(x, y, 5, R * 0.6, '#2a1a18', '#4a3230', { delay: 260, up: 30 });
  },
  gelo: (x, y, R, pal) => {
    eSpikes(x, y, R * 0.95, 22, 'gelo', pal, { h: 34, life: 1100 });
    eFly(x, y - 10, 9, 'floco', pal, { v: R, life: 800, g: 20 });
  },
  pedra: (x, y, R, pal) => {
    eCrack(x, y, R, pal);
    eSpikes(x, y, R * 0.9, 14, 'pedra', pal, { h: 28, wd: 1.4, life: 950 });
    ePuffs(x, y, 9, R * 0.7, '#5a4a38', '#8a745a');
    eSquares(x, y, 14, 'terra', { v: R * 2.4, sz: 5, g: 300 });
  },
  osso: (x, y, R, pal) => {
    eSpikes(x, y, R * 0.9, 16, 'osso', pal, { h: 38, life: 1000 });
    eFly(x, y - 8, 8, 'osso', pal, { v: R });
  },
  raiz: (x, y, R, pal) => {
    eSpikes(x, y, R * 0.92, 18, 'osso', pal, { h: 34, life: 1200 });
    eFly(x, y - 14, 12, 'folha', pal, { v: R, life: 950, g: 30 });
  },
  colunas: (x, y, R, pal) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      eColumn(x + Math.cos(a) * R * 0.72, y + Math.sin(a) * R * 0.36, 18, 170, pal, { delay: i * 55, life: 520 });
    }
    eColumn(x, y, 34, 210, pal, { delay: 390, life: 620 });
  },
  raios: (x, y, R, pal) => {
    const p = PAL3[pal];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.4,
        X = x + Math.cos(a) * R * 0.7,
        Y = y + Math.sin(a) * R * 0.35,
        sd = Math.random() * 99;
      eSpr('raio', X, Y, pal, { ay: 0.93, ms: 44, delay: i * 55, luz: 60, flip: i % 2 });
      if (0)
        f3(
          260,
          (g, k, t) => {
            g.globalAlpha = 1 - k * 0.6;
            bolt3(g, X + (hsh(sd) - 0.5) * 40, Y - 170, X, Y, sd + Math.floor(t / 60), p, 4 * (1 - k * 0.5), 14);
            disc(g, X, Y, 6 * (1 - k), p[3]);
            glow3(X, Y, 40, p[1], 0.5 * (1 - k));
          },
          { delay: i * 45 },
        );
    }
  },
  gosma: (x, y, R, pal) => {
    const p = PAL3[pal];
    ePuffs(x, y, 18, R * 0.8, p[0], p[1], { life: 950, up: 14, sc: 1.4 });
    eFly(x, y - 6, 12, 'bolha', pal, { v: R * 0.9, life: 900, g: 0, rise: 26, spin: 0 });
  },
  sangue: (x, y, R, pal) => {
    eSquares(x, y - 10, 46, pal, { v: R * 2.6, sz: 6, g: 260, life: 800 });
    eFly(x, y - 10, 10, 'gota', pal, { v: R, g: 130, spin: 0 });
    f3(
      1500,
      (g, k) => {
        g.globalAlpha = 1 - k;
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4,
            d = R * 0.7 * hsh(i);
          oval(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, 6 + 8 * hsh(i + 4), 3 + 3 * hsh(i + 5), PAL3[pal][0]);
        }
      },
      { ground: 1 },
    );
  },
  giro: (x, y, R, pal) => {
    const p = PAL3[pal];
    f3(420, (g, k) => {
      for (let i = 0; i < 3; i++)
        crescent(g, x, y - 14, R * (0.95 - i * 0.2), i * 2.1 + k * 7, 4.2, 0.2 + k * 0.8, p, 12 - i * 2, 0.5);
      glow3(x, y - 12, R, p[1], 0.4 * (1 - k));
    });
  },
  vento: (x, y, R, pal) => {
    const p = PAL3[pal];
    eSpr('vortice', x, y + 6, pal, { s: R / 64, ay: 0.97, life: 640, loop: 1, ms: 46, some: 1 });
    for (let j = 0; j < 5; j++)
      f3(
        620,
        (g, k) => crescent(g, x, y - 6 - j * 12, R * (0.4 + j * 0.14), j * 1.7 + k * 8, 4, 0.15 + k * 0.85, p, 7, 0.42),
        { delay: j * 40 },
      );
    ePuffs(x, y, 6, R * 0.7, '#9ab8b8', '#dff2f0');
  },
  mare: (x, y, R, pal) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      eSpr('agua', x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.31, pal, {
        s: 0.55,
        ay: 0.8,
        delay: 60 + i * 26,
      });
    }
    const p = PAL3[pal];
    f3(640, (g, k) => {
      const r = R * eo(k);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU,
          h = (12 + 5 * Math.sin(i * 2.7)) * bump(k * 0.9 + 0.1),
          X = x + Math.cos(a) * r,
          Y = y + Math.sin(a) * r * 0.5;
        poly(
          g,
          [
            [X - 6, Y + 2],
            [X - 2, Y - h],
            [X + 4, Y - h * 0.8],
            [X + 7, Y + 2],
          ],
          p[1],
        );
        poly(
          g,
          [
            [X - 4, Y],
            [X - 1, Y - h * 0.9],
            [X + 3, Y - h * 0.7],
          ],
          p[2],
        );
        g.fillStyle = p[3];
        g.fillRect(X - 2, Y - h, 3, 2);
      }
    });
  },
  garras: (x, y, R, pal) => {
    eSpr('garra', x, y - 18, pal, { s: R / 52, ms: 40, luz: R });
    if (1) return;
    for (let i = 0; i < 3; i++)
      eCut(x - 14 + i * 14, y - 20, R * 0.55, -2.4, 2.6, pal, { delay: i * 60, w: 9, life: 320 });
  },
  correntes: (x, y, R, pal) => {
    const p = PAL3[pal];
    f3(620, (g, k) => {
      const e = k < 0.35 ? eo(k / 0.35) : 1 - (k - 0.35) / 0.65;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          L = R * e;
        for (let d = 8; d < L; d += 7) {
          const X = x + Math.cos(a) * d,
            Y = y - 12 + Math.sin(a) * d * 0.5,
            h = ((d / 7) | 0) % 2;
          oval(g, X, Y, h ? 4 : 2.5, h ? 2.5 : 3.5, p[0], 3);
          oval(g, X, Y, h ? 4 : 2.5, h ? 2.5 : 3.5, p[2], 1);
        }
        const X = x + Math.cos(a) * L,
          Y = y - 12 + Math.sin(a) * L * 0.5;
        poly(
          g,
          [
            [X + Math.cos(a) * 9, Y + Math.sin(a) * 5],
            [X - Math.sin(a) * 4, Y + Math.cos(a) * 4],
            [X + Math.sin(a) * 4, Y - Math.cos(a) * 4],
          ],
          p[3],
        );
      }
    });
  },
  muralha: (x, y, R, pal) => {
    const p = PAL3[pal];
    eCrack(x, y, R, pal);
    f3(1200, (g, k) => {
      const L = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        L.push([x + Math.cos(a) * R * 0.85, y + Math.sin(a) * R * 0.43, i]);
      }
      L.sort((a, b) => a[1] - b[1]);
      for (const [X, Y, i] of L) {
        const q = eo(clamp01((k - i * 0.012) * 6)) * (k > 0.75 ? (1 - k) * 4 : 1),
          h = (30 + hsh(i) * 14) * q;
        if (h < 2) continue;
        g.fillStyle = p[0];
        g.fillRect(X - 9, Y - h - 1, 18, h + 2);
        g.fillStyle = p[1];
        g.fillRect(X - 8, Y - h, 16, h);
        g.fillStyle = p[2];
        g.fillRect(X - 8, Y - h, 6, h);
        g.fillRect(X - 8, Y - h, 16, 3);
        g.fillStyle = p[0];
        for (let j = 8; j < h; j += 8) g.fillRect(X - 8, Y - h + j, 16, 1);
      }
    });
    ePuffs(x, y, 10, R * 0.8, '#5a5f6a', '#9aa3b2');
  },
  crateras: (x, y, R, pal, gl) => {
    for (let i = 0; i < 6; i++)
      setTimeout(() => {
        const a = i * 1.05,
          X = x + Math.cos(a) * R * 0.55,
          Y = y + Math.sin(a) * R * 0.28;
        boom(X, Y - 12, pal, gl, EST[pal], 1);
        eCrack(X, Y, 28, pal);
      }, i * 60);
  },
};
/* chão das zonas */
const CHAO = {
  circulo: (x, y, R, pal, gl, dur, src) => {
    eSigil(x, y, R, gl, pal, { life: dur, src });
  },
  fogo: (x, y, R, pal, gl, dur) => {
    const p = PAL3[pal],
      L = Array.from({ length: nq(20) }, (_, i) => {
        const a = i * 2.4,
          d = Math.sqrt((i + 0.5) / 20) * R * 0.92;
        return [Math.cos(a) * d, Math.sin(a) * d * 0.5, rnd(18, 34), rnd(9, 14), i];
      }).sort((a, b) => a[1] - b[1]);
    f3(
      dur,
      (g, k) => {
        g.globalAlpha = Math.min(1, k * 8, (1 - k) * 6) * 0.8;
        oval(g, x, y, R, R * 0.5, '#1a0a08');
        oval(g, x, y, R * 0.9, R * 0.45, p[0]);
      },
      { ground: 1 },
    );
    f3(dur, (g, k, t) => {
      const s = Math.min(1, k * 10, (1 - k) * 8);
      for (const [dx, dy, h, w, sd] of L)
        put4(g, 'chama', pal, t / 62 + sd * 3, x + dx, y + dy + 3, { s: h / 42, sy: s, ay: 0.98, flip: sd % 2 });
      glow3(x, y - 8, R * 1.4, p[1], 0.45 * s);
    });
  },
  lodo: (x, y, R, pal, gl, dur) => {
    const p = PAL3[pal];
    f3(
      dur,
      (g, k, t) => {
        const s = Math.min(1, k * 8, (1 - k) * 6);
        g.globalAlpha = 0.92;
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4,
            d = R * 0.55 * Math.sqrt(i / 9);
          oval(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, R * 0.52 * s, R * 0.27 * s, p[0]);
        }
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4,
            d = R * 0.5 * Math.sqrt(i / 9);
          oval(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5 - 1, R * 0.44 * s, R * 0.21 * s, p[1]);
        }
        for (let i = 0; i < 12; i++) {
          const u = (t / 900 + hsh(i)) % 1,
            a = i * 2.1,
            d = R * 0.8 * hsh(i + 9),
            X = x + Math.cos(a) * d,
            Y = y + Math.sin(a) * d * 0.5;
          oval(g, X, Y, 5 * u, 2.6 * u, p[2], 1);
          if (u > 0.85) disc(g, X, Y - 3, 1.5, p[3]);
        }
      },
      { ground: 1 },
    );
  },
  gelo: (x, y, R, pal, gl, dur) => {
    freezeGround(x, y, R, dur);
    eSigil(x, y, R, gl, pal, { life: dur });
  },
  buraco: (x, y, R, pal, gl, dur) => {
    const p = PAL3[pal];
    f3(dur, (g, k, t) => {
      const s = Math.min(1, k * 8, (1 - k) * 6);
      for (let j = 4; j >= 0; j--)
        crescent(g, x, y - 14, R * (0.4 + j * 0.14) * s, j * 1.3 - t / (120 + j * 40), 4.6, 0.4, p, 8, 0.5);
      disc(g, x, y - 14, R * 0.36 * s, p[1]);
      disc(g, x, y - 14, R * 0.33 * s, p[3]);
      disc(g, x, y - 14, R * 0.29 * s, '#07030f');
      glow3(x, y - 14, R * 1.2, p[1], 0.5 * s);
    });
  },
  tornado: (x, y, R, pal, gl, dur) => {
    f3(dur, (g, k, t) => {
      const s = Math.min(1, k * 8, (1 - k) * 6),
        X = x + Math.sin(t / 420) * 7;
      put4(g, 'vortice', pal, t / 48, X, y + 8, { s: (s * R) / 58, ay: 0.97 });
      for (let i = 0; i < 6; i++) {
        const a = t / 150 + i,
          q = 20 + i * 6;
        stamp(g, gl, pal, X + Math.cos(a) * q, y - 10 - i * 14 + Math.sin(a) * 6, 1, t / 120);
      }
      glow3(X, y - 40, 70, PAL3[pal][1], 0.35 * s);
    });
    eSigil(x, y, R * 0.8, gl, pal, { life: dur });
    if (1) return;
    const p = PAL3[pal];
    f3(dur, (g, k, t) => {
      const s = Math.min(1, k * 8, (1 - k) * 6);
      for (let j = 0; j < 9; j++) {
        const w = ((8 + j * 4.6) * s * R) / 60,
          X = x + Math.sin(t / 260 + j * 0.5) * j * 1.4,
          Y = y - j * 11 * s;
        oval(g, X, Y, w, w * 0.34, p[0], 5);
        oval(g, X, Y, w, w * 0.34, p[1], 3);
        crescent(g, X, Y, w, t / 70 + j, 3.4, 0.45, p, 5, 0.34);
      }
      for (let i = 0; i < 7; i++) {
        const a = t / 150 + i,
          r = 20 + i * 5;
        stamp(g, gl, pal, x + Math.cos(a) * r, y - 10 - i * 12 + Math.sin(a) * 6, 1, t / 120);
      }
      glow3(x, y - 40, 60, p[1], 0.3 * s);
    });
  },
  orbe: (x, y, R, pal, gl, dur) => {
    const p = PAL3[pal];
    f3(dur, (g, k, t) => {
      const s = Math.min(1, k * 8, (1 - k) * 6),
        Y = y - 26 + Math.sin(t / 200) * 4;
      oval(g, x, y, R * 0.5 * s, R * 0.22 * s, 'rgba(0,0,0,.3)');
      put4(g, 'orbe', pal, t / 55, x, Y, { s: 1.5 * s });
      for (let i = 0; i < 5; i++) {
        const a = t / 180 + (i * TAU) / 5;
        stamp(g, gl, pal, x + Math.cos(a) * 28 * s, Y + Math.sin(a) * 12 * s, 1.2, t / 150);
      }
      glow3(x, Y, 60, p[1], 0.5 * s);
    });
  },
  jardim: (x, y, R, pal, gl, dur, src) => {
    eSigil(x, y, R, gl, pal, { life: dur, src });
    const p = PAL3[pal];
    f3(dur, (g, k, t) => {
      const [X, Y] = src ? efeet(src) : [x, y],
        s = Math.min(1, k * 8, (1 - k) * 6);
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4,
          d = R * 0.85 * Math.sqrt((i + 1) / 12);
        stamp(g, gl, pal, X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.5 - 4 * s, 1.2 * s, 0);
      }
    });
  },
  pedras: (x, y, R, pal, gl, dur, src) => {
    const p = PAL3[pal];
    f3(dur, (g, k, t) => {
      const [X, Y] = src ? efeet(src) : [x, y],
        s = Math.min(1, k * 8, (1 - k) * 6),
        L = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + t / 1500;
        L.push([X + Math.cos(a) * R * 0.85, Y + Math.sin(a) * R * 0.43, i]);
      }
      L.sort((a, b) => a[1] - b[1]);
      for (const [q, w, i] of L) spike(g, q, w - 3 * Math.sin(t / 250 + i), 24 * s, 13, 0, p, 'pedra');
    });
    eSigil(x, y, R, gl, pal, { life: dur, src });
  },
};
/* o que acontece a cada pulso da zona; devolve o atraso do dano (ms) */
const cai = (x, y, R, n, f) => {
  for (let i = 0; i < nq(n); i++) {
    const a = Math.random() * TAU,
      d = Math.sqrt(Math.random()) * R * 0.9;
    f(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, i * 60);
  }
};
const PULSO = {
  nada: () => 0,
  onda: (x, y, R, pal, gl, s) => {
    const [X, Y] = [x, y];
    eShock(X, Y, R, pal, { w: 5 });
    return 60;
  },
  glifos: (x, y, R, pal, gl) => {
    eFly(x, y - 6, 7, gl, pal, { up: 1, v: R * 0.8, rise: 30, g: 0, life: 700 });
    return 60;
  },
  meteoro: (x, y, R, pal, gl) => {
    cai(x, y, R, 2, (X, Y, d) => {
      f3(
        300,
        (g, k) => {
          const e = ei(k),
            a = PAL3[pal],
            xx = X - 70 * (1 - e),
            yy = Y - 14 - 190 * (1 - e);
          put4(g, 'meteoro', pal, k * 9, xx, yy, { s: 1.25, rot: 1.21, ax: 0.77 });
          glow3(xx, yy, 40, a[1], 0.6);
        },
        { delay: d },
      );
      setTimeout(() => {
        boom(X, Y - 12, pal, gl, 'fogo', 1.4);
        eCrack(X, Y, 30, pal);
        shake(3);
      }, 300 + d);
    });
    return 320;
  },
  lascas: (x, y, R, pal, gl) => {
    cai(x, y, R, 5, (X, Y, d) => {
      f3(
        240,
        (g, k) => {
          const e = ei(k),
            xx = X - 26 * (1 - e),
            yy = Y - 150 * (1 - e);
          HEAD.lanca(20, 3)(g, xx, yy, 1.4, 0, PAL3[pal], []);
        },
        { delay: d },
      );
      setTimeout(() => {
        eSpikes(X, Y, 6, 2, 'gelo', pal, { h: 16, life: 420 });
        eSquares(X, Y - 4, 4, pal);
      }, 240 + d);
    });
    return 240;
  },
  flechas: (x, y, R, pal, gl, s, o) => {
    cai(x, y, R, 7, (X, Y, d) => {
      f3(
        220,
        (g, k) =>
          HEAD.flecha(18)(g, X - 40 * (1 - k), Y - 170 * (1 - k), 1.33, 0, PAL3[pal], [
            [X - 48 * (1 - k), Y - 200 * (1 - k)],
            [X - 40 * (1 - k), Y - 170 * (1 - k)],
          ]),
        { delay: d * 0.5 },
      );
      setTimeout(
        () => {
          eShock(X, Y, 11, pal, { w: 3, life: 240 });
          eSquares(X, Y - 3, 4, pal);
        },
        220 + d * 0.5,
      );
    });
    return 220;
  },
  estrelas: (x, y, R, pal, gl) => {
    cai(x, y, R, 4, (X, Y, d) => {
      f3(
        320,
        (g, k) => {
          const e = ei(k),
            xx = X - 60 * (1 - e),
            yy = Y - 180 * (1 - e);
          for (let i = 1; i < 7; i++) {
            g.fillStyle = PAL3[pal][i > 4 ? 1 : 2];
            g.fillRect(xx - i * 5, yy - i * 14, 6 - i * 0.7, 6 - i * 0.7);
          }
          stamp(g, 'estrela', pal, xx, yy, 1.9, k * 5);
          glow3(xx, yy, 24, PAL3[pal][1], 0.5);
        },
        { delay: d },
      );
      setTimeout(() => {
        eFlare(X, Y - 4, 17, pal);
        eShock(X, Y, 18, pal, { w: 4 });
        eFly(X, Y - 4, 4, 'estrela', pal, { sc: 0.7, v: 46, life: 420 });
      }, 320 + d);
    });
    return 320;
  },
  caveiras: (x, y, R, pal, gl) => {
    cai(x, y, R, 3, (X, Y, d) => {
      f3(
        360,
        (g, k) => {
          const e = ei(k),
            yy = Y - 14 - 170 * (1 - e);
          for (let i = 1; i < 5; i++) puff(g, X, yy - i * 11, 9 - i, 0.4, PAL3[pal][0], PAL3[pal][1]);
          big('caveira', g, pal, X, yy, 0.62, 0);
        },
        { delay: d },
      );
      setTimeout(() => boom(X, Y - 10, pal, 'caveira', 'gosma', 1.1), 360 + d);
    });
    return 360;
  },
  espinhos: (x, y, R, pal) => {
    cai(x, y, R, 5, (X, Y, d) => eSpikes(X, Y, 8, 3, 'osso', pal, { h: 26, life: 620, delay: d }));
    return 120;
  },
  enxame: (x, y, R, pal, gl) => {
    for (let i = 0; i < 10; i++) {
      const a0 = Math.random() * TAU,
        r = rnd(0.3, 0.95) * R,
        v = rnd(-5, 5),
        h = rnd(8, 40);
      f3(620, (g, k) => {
        const a = a0 + v * k,
          X = x + Math.cos(a) * r,
          Y = y - h + Math.sin(a) * r * 0.45 + Math.sin(k * 20 + i) * 4;
        g.fillStyle = PAL3[pal][0];
        g.fillRect(X - 2, Y - 1, 5, 4);
        g.fillStyle = PAL3[pal][3];
        g.fillRect(X - 1, Y, 3, 2);
        if (i % 3 === 0) glow3(X, Y, 14, PAL3[pal][2], 0.5);
      });
    }
    return 90;
  },
  nuvem: (x, y, R, pal) => {
    const p = PAL3[pal];
    for (let i = 0; i < 4; i++)
      eSpr('fumaca', x + rnd(-R, R) * 0.6, y + rnd(-R, R) * 0.3, pal, {
        s: rnd(0.9, 1.3),
        ay: 0.74,
        a: 0.6,
        ms: 90,
        flip: i % 2,
        delay: i * 60,
      });
    if (0) ePuffs(x, y - 8, 9, R * 0.8, hexA(p[0], 0.75), hexA(p[1], 0.8), { life: 1100, up: 16, sc: 1.8 });
    eFly(x, y - 8, 3, 'bolha', pal, { up: 1, v: R * 0.6, rise: 22, g: 0, spin: 0, life: 800 });
    return 90;
  },
  raios: (x, y, R, pal) => {
    const p = PAL3[pal];
    cai(x, y, R, 2, (X, Y, d) => {
      eSpr('raio', X, Y, pal, { ay: 0.93, ms: 42, delay: d, luz: 64, flip: d % 120 });
      eShock(X, Y, 20, pal, { delay: d, w: 4 });
    });
    return 60;
  },
  puxa: (x, y, R, pal, gl) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.random();
      f3(460, (g, k) =>
        stamp(
          g,
          gl,
          pal,
          x + Math.cos(a + k * 2) * R * (1 - k),
          y - 14 * k + Math.sin(a + k * 2) * R * 0.5 * (1 - k),
          1.3 * (1 - k * 0.6),
          k * 6,
        ),
      );
    }
    return 90;
  },
  fogoSobe: (x, y, R, pal) => {
    cai(x, y, R, 3, (X, Y, d) => {
      eFlames(X, Y, 9, 3, pal, { h: 44, life: 480, delay: d });
      eSquares(X, Y - 10, 4, pal, { g: -60 });
    });
    return 80;
  },
  cortes: (x, y, R, pal) => {
    cai(x, y, R, 3, (X, Y, d) => eCut(X, Y - 14, 24, Math.random() * TAU, 3, pal, { delay: d, life: 240, w: 8 }));
    return 70;
  },
  golpes: (x, y, R, pal, gl) => {
    cai(x, y, R, 4, (X, Y, d) => {
      f3(200, (g, k) => big('punho', g, pal, X, Y - 12 - 46 * (1 - eo(k)), 0.5, 0, 0, 1 - k * 0.4), { delay: d * 0.6 });
      setTimeout(
        () => {
          eFlare(X, Y - 8, 15, pal);
          eShock(X, Y, 18, pal, { w: 4 });
        },
        130 + d * 0.6,
      );
    });
    return 130;
  },
  dragoes: (x, y, R, pal, gl, s) => {
    cai(x, y, R, 2, (X, Y, d) => {
      f3(
        380,
        (g, k) => {
          const e = ei(k);
          g.save();
          g.translate(X - 110 * (1 - e), Y - 16 - 150 * (1 - e));
          g.rotate(0.9);
          BIG.dragao(g, PAL3[pal], 0.75);
          g.restore();
          glow3(X - 110 * (1 - e), Y - 150 * (1 - e), 44, PAL3[pal][1], 0.6);
        },
        { delay: d },
      );
      setTimeout(() => boom(X, Y - 12, pal, gl, 'fogo', 1.4), 380 + d);
    });
    return 380;
  },
  almas: (x, y, R, pal, gl) => {
    cai(x, y, R, 4, (X, Y, d) =>
      f3(
        700,
        (g, k, t) =>
          put4(g, 'fantasma', pal, t / 80, X + Math.sin(k * 9) * 6, Y - 14 - k * 44, {
            s: 0.8,
            a: k > 0.5 ? (1 - k) * 2 : Math.min(1, k * 6),
          }),
        { delay: d },
      ),
    );
    return 100;
  },
};
/* ---------- receitas ---------- */
const { tiro, corte, queda, nova, linha, elo, zona, aura, cupula, cura, invoca, investida } = B3,
  H3 = HEAD;
const giga = (n, o) => (x, y, pal) =>
  f3(700, (g, k) =>
    big(
      n,
      g,
      pal,
      x,
      y - (o.dy || 10),
      (o.s || 1) * (0.6 + 0.4 * eo(Math.min(1, k * 4))),
      0,
      k * 700,
      k > 0.5 ? (1 - k) * 2 : 1,
    ),
  );
const SKFX = {
  /* fúria */ gf1: corte([[-2.2, 2.8, 32]], { w: 14 }),
  gf2: investida({ big: 'fera', bs: 0.8 }),
  gf3: aura({ pal: 'furia', big: 'fera', bs: 0.8, st: 'fogo' }),
  gf4: corte(
    [
      [-2.6, 3, 28],
      [0.4, 3, 28, 90],
      [-1.2, 3.2, 34, 180],
    ],
    { w: 11 },
  ),
  gf5: nova({ st: ['fogo', 'giro'] }),
  gf6: tiro(H3.meia(15), { b: 1.2 }),
  gf7: aura({ pal: 'furia', gl: 'coracao', q: 9 }),
  gf8: queda('punho', { s: 1.2 }),
  gf9: zona('fogo', 'cortes'),
  gf10: nova({
    t: 200,
    st: ['fogo', 'crateras'],
    sh: 14,
    pre: (x, y, R, pal) => {
      eSigil(x, y, R, 'chama', pal, { life: 700 });
      giga('sol', { s: 1.4, dy: 40 })(x, y, pal);
    },
  }),
  /* mestre de armas */ gm1: corte([[-1.9, 2.4, 30]], { w: 9, gl: 'gota' }),
  gm2: tiro(
    (g, x, y, a, t, p) => {
      g.save();
      g.translate(x, y);
      g.rotate(t / 60);
      BIG.espada(g, p, 0.36);
      g.restore();
    },
    { arc: 20 },
  ),
  gm3: corte(
    [
      [-2.8, 2.6, 26],
      [0.3, -2.6, 26, 110],
    ],
    { w: 7, fim: (x, y) => eFly(x, y, 5, 'gota', 'sangue', { g: 200, spin: 0 }) },
  ),
  gm4: cupula({ pal: 'armas', forma: 'giro', q: 4, sc: 1.6, vel: 260 }),
  gm5: linha('feixe', { w: 9 }),
  gm6: queda('espada', { s: 1.3, t: 240, base: 24 }),
  gm7: aura({ pal: 'armas', big: 'espada', bs: 0.7, q: 5 }),
  gm8: corte(
    [
      [-2.6, 2.2, 24],
      [-0.6, 2.2, 26, 60],
      [1.2, 2.2, 28, 120],
      [3, 2.4, 30, 180],
      [-1.4, 3, 34, 250],
    ],
    { w: 7 },
  ),
  gm9: tiro(H3.lanca(24, 4), { spd: 0.6, arc: 'rnd' }),
  gm10: (s, t, c, hit, sk) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU,
        R = sk.rad * 32 * 0.7,
        X = c.x + Math.cos(a) * R,
        Y = c.y + Math.sin(a) * R * 0.5;
      f3(
        420,
        (g, k) =>
          big(
            'espada',
            g,
            'armas',
            X,
            Y - 24 - 150 * (1 - ei(Math.min(1, k * 1.5))),
            0.8,
            0,
            0,
            k > 0.8 ? (1 - k) * 5 : 1,
          ),
        { delay: i * 45 },
      );
      setTimeout(
        () => {
          eShock(X, Y, 24, 'armas');
          eCrack(X, Y, 22, 'armas');
        },
        280 + i * 45,
      );
    }
    setTimeout(() => {
      eCut(c.x, c.y - 12, sk.rad * 30, 0, 6.2, 'armas', { w: 18, flat: 0.5, life: 420 });
      shake(10);
      hit && hit();
    }, 420);
  },
  /* gladiador */ gg1: nova({ st: ['giro'], duplo: 0 }),
  gg2: investida({ big: 'escudo', bs: 0.8, st: 'pedra' }),
  gg3: tiro(H3.lanca(30, 5), { spd: 0.55, st: 'pedra' }),
  gg4: (s, t, c, hit, sk) => {
    ePuffs(...efeet(t), 10, 30, '#7a5a34', '#d9b878');
    boom(...ecen(t), 'gladiador', 'estrela', 'pedra', 0.8);
    hit && hit();
  },
  gg5: nova({ st: ['pedra'], sh: 9 }),
  gg6: aura({ pal: 'gladiador', big: 'sol', bs: 0.55, q: 9 }),
  gg7: zona('circulo', 'cortes'),
  gg8: cupula({ pal: 'gladiador', gl: 'escudo' }),
  gg9: queda('martelo', { s: 1.25, gira: -1.4, dx: -60, st: 'pedra' }),
  gg10: nova({
    t: 180,
    st: ['colunas', 'pedra'],
    sh: 14,
    pre: (x, y, R, pal) => eSigil(x, y, R, 'estrela', pal, { life: 900 }),
  }),
  /* fogo */ mf1: tiro(H3.chama(9), { b: 1.2, sz: 11 }),
  mf2: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    eSigil(x, y, 24, 'chama', 'fogo');
    eFlames(x, y, 13, 9, 'fogo', { h: 40, life: 900, ring: 1 });
    hit && hit();
  },
  mf3: linha('fogo'),
  mf4: nova({ st: ['fogo'] }),
  mf5: zona('circulo', 'meteoro'),
  mf6: (s, t, c, hit, sk) => {
    eSigil(c.x, c.y, sk.rad * 30, 'chama', 'fogo', { life: 900 });
    setTimeout(() => {
      eColumn(c.x, c.y, 48, 170, 'fogo', { life: 760 });
      eFlames(c.x, c.y, sk.rad * 26, 14, 'fogo', { ring: 1, h: 34 });
      eSquares(c.x, c.y - 30, 26, 'fogo', { g: -80, v: 150 });
      shake(6);
      hit && hit();
    }, 220);
  },
  mf7: cupula({ pal: 'fogo', gl: 'chama', q: 6, vel: 420 }),
  mf8: aura({ pal: 'fogo', st: 'fogo', q: 6 }),
  mf9: zona('fogo', 'fogoSobe'),
  mf10: nova({
    t: 320,
    st: ['fogo', 'crateras'],
    sh: 16,
    pre: (x, y, R, pal) =>
      f3(560, (g, k, t) => {
        const s = k < 0.57 ? 0.4 + k * 2.2 : 1.7 + (k - 0.57) * 5;
        big('sol', g, pal, x, y - 18, s, 0, t * 2, k < 0.57 ? 1 : (1 - k) * 2.3);
        glow3(x, y - 18, 90, '#ff7a2f', 0.6);
      }),
  }),
  /* gelo */ mg1: tiro(H3.lanca(22, 5), { spd: 0.5 }),
  mg2: tiro(H3.glifo('floco', 'gelo', 1.4), { arc: 'rnd', b: 0.7 }),
  mg3: nova({ st: ['gelo'] }),
  mg4: cupula({ pal: 'gelo', gl: 'gema', q: 6 }),
  mg5: linha('gelo'),
  mg6: zona('orbe', 'puxa'),
  mg7: zona('gelo', 'lascas'),
  mg8: (s, t, c, hit) => {
    const [x, y] = efeet(t),
      p = PAL3.gelo;
    f3(620, (g, k) => {
      const q = eo(Math.min(1, k * 5));
      if (k > 0.72) return;
      g.globalAlpha = 0.85;
      const h = 58 * q;
      poly(
        g,
        [
          [x - 19, y + 3],
          [x - 22, y - h * 0.6],
          [x - 6, y - h],
          [x + 14, y - h * 0.9],
          [x + 21, y - h * 0.45],
          [x + 18, y + 3],
        ],
        p[0],
      );
      poly(
        g,
        [
          [x - 17, y + 1],
          [x - 20, y - h * 0.58],
          [x - 6, y - h + 3],
          [x - 2, y + 1],
        ],
        p[2],
      );
      poly(
        g,
        [
          [x - 2, y + 1],
          [x - 6, y - h + 3],
          [x + 13, y - h * 0.87],
          [x + 19, y - h * 0.43],
          [x + 16, y + 1],
        ],
        p[1],
      );
      g.strokeStyle = p[3];
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x - 14, y - h * 0.3);
      g.lineTo(x - 8, y - h * 0.75);
      g.moveTo(x + 4, y - h * 0.2);
      g.lineTo(x + 9, y - h * 0.6);
      g.stroke();
    });
    setTimeout(() => {
      boom(x, y - 20, 'gelo', 'floco', 'gelo', 1.5);
      eFly(x, y - 20, 9, 'gema', 'gelo', { v: 90, g: 160 });
      shake(5);
      hit && hit();
    }, 450);
  },
  mg9: (s, t, c, hit, sk) => {
    eSigil(c.x, c.y, sk.rad * 28, 'floco', 'gelo');
    f3(300, (g, k) =>
      HEAD.lanca(76, 13)(g, c.x - 50 * (1 - ei(k)), c.y - 30 - 190 * (1 - ei(k)), 1.32, 0, PAL3.gelo, []),
    );
    setTimeout(() => {
      boom(c.x, c.y - 12, 'gelo', 'floco', 'gelo', 1.7);
      eSpikes(c.x, c.y, sk.rad * 28, 12, 'gelo', 'gelo', { h: 38 });
      shake(7);
      hit && hit();
    }, 300);
  },
  mg10: nova({
    t: 260,
    st: ['gelo', 'glifos'],
    sh: 14,
    pre: (x, y, R, pal) => {
      eSigil(x, y, R, 'floco', pal, { life: 1400 });
      giga('gema', { s: 1.5, dy: 46 })(x, y, pal);
      freezeGround(x, y, R, 4000);
    },
  }),
  /* arcano */ ma1: tiro(H3.orbe(5), { arc: 'rnd', b: 0.7, spd: 0.34 }),
  ma2: (s, t, c, hit, sk) => {
    const [sx, sy] = ecen(s),
      [ex, ey] = ecen(t);
    B3.linha('feixe', { w: 11 })(s, t, { sx, sy, ex, ey, a: Math.atan2(ey - sy, ex - sx) }, hit, sk);
  },
  ma3: elo('raio'),
  ma4: tiro(H3.orbe(11), {
    spd: 0.26,
    b: 1.7,
    sz: 13,
    fim: (x, y, pal) => eSigil(x, y + 16, 44, 'runa', pal, { life: 500 }),
  }),
  ma5: cupula({ pal: 'arcano', q: 6 }),
  ma6: nova({ st: ['glifos'], pre: (x, y, R, pal) => eSigil(x, y, R, 'runa', pal, { life: 800, n: 8 }) }),
  ma7: aura({ pal: 'arcano', gl: 'giro', q: 9, gira: 1 }),
  ma8: linha('feixe', { w: 20, gl: 'olho' }),
  ma9: zona('buraco', 'puxa'),
  ma10: queda('cometa', { s: 2.4, dx: -120, h: 260, t: 420, b: 2.4, sh: 16, base: 8 }),
  /* precisão */ ap1: tiro(H3.flecha(20), { spd: 0.75 }),
  ap2: tiro(H3.flecha(20), {
    spd: 0.9,
    b: 1.2,
    fim: (x, y, pal) => {
      const p = PAL3[pal];
      f3(360, (g, k) => {
        const r = 20 - 10 * eo(k);
        g.globalAlpha = 1 - k;
        oval(g, x, y - 12, r, r, p[0], 4);
        oval(g, x, y - 12, r, r, p[2], 2);
        g.fillStyle = p[3];
        g.fillRect(x - r - 5, y - 13, 8, 2);
        g.fillRect(x + r - 3, y - 13, 8, 2);
        g.fillRect(x - 1, y - 12 - r - 5, 2, 8);
        g.fillRect(x - 1, y - 12 + r - 3, 2, 8);
      });
    },
  }),
  ap3: linha('flecha', { cab: H3.flecha(30), w: 7 }),
  ap4: aura({ pal: 'precisao', gl: 'olho', q: 4, sc: 1.4 }),
  ap5: tiro(H3.lanca(34, 6), { spd: 0.95, b: 1.7 }),
  ap6: aura({ pal: 'precisao', gl: 'estrela', q: 8, big: 'sol', bs: 0.5 }),
  ap7: tiro(H3.flecha(18), { arc: 'rnd', spd: 0.7 }),
  ap8: tiro(H3.flecha(20, 'gota'), { pal: 'sangue', gl: 'gota' }),
  ap9: linha('flecha', {
    cab: (g, x, y, a, t, p) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      const f = Math.sin(t / 40) * 8;
      poly(
        g,
        [
          [22, 0],
          [6, -5],
          [-12, -22 - f],
          [-7, -5],
          [-24, -4],
          [-16, 0],
          [-24, 4],
          [-7, 5],
          [-12, 22 + f],
          [6, 5],
        ],
        p[0],
      );
      poly(
        g,
        [
          [20, 0],
          [6, -3.5],
          [-9, -18 - f],
          [-6, -3],
          [-20, -2],
          [-20, 2],
          [-6, 3],
          [-9, 18 + f],
          [6, 3.5],
        ],
        p[2],
      );
      poly(
        g,
        [
          [20, 0],
          [4, -2],
          [-10, 0],
          [4, 2],
        ],
        p[3],
      );
      g.restore();
    },
    w: 12,
  }),
  ap10: (s, t, c, hit, sk) => {
    eSigil(c.x, c.y, sk.rad * 30, 'flecha', 'precisao', { life: 1000 });
    f3(340, (g, k) => HEAD.lanca(110, 13)(g, c.x, c.y - 48 - 240 * (1 - ei(k)), 1.571, 0, PAL3.precisao, []));
    setTimeout(() => {
      eColumn(c.x, c.y, 60, 240, 'precisao', { life: 800 });
      boom(c.x, c.y - 10, 'precisao', 'estrela', 'luz', 2.2);
      PECA.glifos(c.x, c.y, sk.rad * 32, 'precisao', 'flecha');
      shake(13);
      hit && hit();
    }, 340);
  },
  /* tempestade */ at1: tiro(H3.flecha(17), { arc: 'rnd', b: 0.7, spd: 0.62 }),
  at2: elo('raio', { gl: 'flecha' }),
  at3: zona('circulo', 'flechas'),
  at4: aura({ pal: 'tempestade', gl: 'vento', q: 7, st: 'vento' }),
  at5: tiro(H3.flecha(20, 'chama'), { pal: 'fogo', gl: 'chama', b: 1.6 }),
  at6: nova({ st: ['vento'], gl: 'vento' }),
  at7: zona('tornado', 'cortes', { gl: 'vento' }),
  at8: tiro(
    (g, x, y, a, t, p, tr) =>
      bolt3(g, x - Math.cos(a) * 30, y - Math.sin(a) * 30, x + 5, y, Math.floor(t / 40), p, 3, 7),
    { b: 0.6, spd: 0.7 },
  ),
  at9: aura({ pal: 'tempestade', st: 'raios', q: 6 }),
  at10: zona('circulo', 'estrelas', { gl: 'estrela' }),
  /* selvagem */ as1: tiro(H3.flecha(19, 'bolha'), { pal: 'praga', gl: 'bolha' }),
  as2: invoca({ pal: 'selvagem' }),
  as3: tiro(H3.serpente(), { spd: 0.3, tail: 16, b: 1 }),
  as4: zona('jardim', 'espinhos', { gl: 'espinho' }),
  as5: aura({ pal: 'selvagem', big: 'fera', bs: 1 }),
  as6: invoca({ pal: 'selvagem', r: 26, st: 'garras' }),
  as7: zona('jardim', 'nuvem'),
  as8: (s, t, c, hit, sk) => {
    const [x, y] = [c.x, c.y - 14];
    for (let i = 0; i < 4; i++)
      eCut(x - 20 + i * 13, y, 34, -2.5, 2.5, 'selvagem', { delay: i * 30, w: 10, life: 320 });
    f3(420, (g, k) => big('fera', g, 'selvagem', x, y - 30 + 20 * eo(k), 1, 0, 0, 0.8 * (1 - k)));
    setTimeout(() => {
      boom(x, y, 'selvagem', 'pata', '', 1.3);
      hit && hit();
    }, 150);
  },
  as9: tiro(H3.flecha(18, 'folha'), { gl: 'folha', arc: 'rnd' }),
  as10: nova({
    t: 260,
    st: ['garras', 'glifos'],
    sh: 13,
    pre: (x, y, R, pal) => giga('fera', { s: 2, dy: 60 })(x, y, pal),
  }),
  /* bastião */ tb1: corte([[-1.6, 1.8, 26]], { w: 14, fim: giga('escudo', { s: 0.8, dy: 4 }) }),
  tb2: aura({ pal: 'bastiao', big: 'escudo', bs: 0.9 }),
  tb3: investida({ big: 'escudo', bs: 1 }),
  tb4: nova({ st: ['correntes'], duplo: 0 }),
  tb5: cupula({ pal: 'bastiao', gl: 'gema', q: 4, forma: 'giro', sc: 1.7 }),
  tb6: nova({ st: ['pedra'], sh: 8 }),
  tb7: aura({ pal: 'bastiao', st: 'muralha', q: 5 }),
  tb8: tiro(
    (g, x, y, a, t, p) => {
      g.save();
      g.translate(x, y);
      g.rotate(t / 70);
      BIG.escudo(g, p, 0.55);
      g.restore();
    },
    { arc: 26, st: 'luz' },
  ),
  tb9: zona('pedras', 'onda'),
  tb10: nova({ st: ['muralha', 'pedra'], sh: 14 }),
  /* vingança */ tv1: corte([[-2.4, 3, 30]], { w: 15, fim: (x, y, pal) => eCrack(x, y + 16, 30, pal) }),
  tv2: aura({ pal: 'vinganca', q: 9, gira: 1 }),
  tv3: corte(
    [
      [-0.8, 2.6, 28],
      [2.4, 2.6, 28, 100],
    ],
    { w: 11, gl: 'gota' },
  ),
  tv4: nova({ st: ['correntes'] }),
  tv5: nova({ st: ['fogo'], pal: 'vinganca', gl: 'chama' }),
  tv6: aura({ pal: 'vinganca', gl: 'gota', q: 10, st: 'sangue' }),
  tv7: queda('martelo', { s: 1.5, gira: -1.6, dx: -70, b: 1.9 }),
  tv8: cupula({ pal: 'vinganca', q: 7, gira: 1 }),
  tv9: corte(
    [
      [-2.6, 2.6, 26],
      [0.2, 2.6, 28, 80],
      [-1.2, 3.4, 34, 160],
    ],
    { w: 12 },
  ),
  tv10: nova({
    t: 200,
    st: ['sangue', 'fogo'],
    sh: 14,
    pre: (x, y, R, pal) => giga('caveira', { s: 1.7, dy: 50 })(x, y, pal),
  }),
  /* juramento */ tj1: queda('martelo', { s: 0.85, h: 110, t: 190, b: 1.1, sh: 3, gira: -0.8 }),
  tj2: zona('circulo', 'glifos', { gl: 'cruz' }),
  tj3: cupula({ pal: 'juramento', gl: 'escudo', q: 3 }),
  tj4: cura({ pal: 'juramento' }),
  tj5: linha('flecha', { cab: H3.lanca(38, 6), w: 10 }),
  tj6: aura({ pal: 'juramento', gl: 'sol', q: 8 }),
  tj7: aura({ pal: 'juramento', big: 'martelo', bs: 0.75, q: 5 }),
  tj8: queda('espada', { s: 1.7, t: 280, base: 24, st: 'luz', b: 1.7 }),
  tj9: aura({ pal: 'juramento', gl: 'cruz', big: 'escudo', bs: 0.8, q: 8 }),
  tj10: nova({ st: ['colunas'], sh: 11, pre: (x, y, R, pal) => eSigil(x, y, R, 'cruz', pal, { life: 1100, n: 8 }) }),
  /* luz */ sl1: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    eColumn(x, y, 24, 190, 'luz', { life: 420 });
    setTimeout(() => {
      boom(x, y - 16, 'luz', 'cruz');
      hit && hit();
    }, 110);
  },
  sl2: cura({ pal: 'luz' }),
  sl3: cupula({ pal: 'luz', gl: 'cruz', q: 4 }),
  sl4: linha('feixe', { w: 16 }),
  sl5: aura({ pal: 'luz', gl: 'coracao', q: 9 }),
  sl6: tiro(H3.chama(7), { st: 'fogo' }),
  sl7: nova({ st: ['glifos'], pre: (x, y, R, pal) => giga('sol', { s: 0.9, dy: 30 })(x, y, pal) }),
  sl8: zona('circulo', 'onda'),
  sl9: aura({ pal: 'luz', big: 'sol', bs: 0.7, gl: 'estrela' }),
  sl10: nova({
    t: 240,
    st: ['colunas', 'glifos'],
    sh: 10,
    pre: (x, y, R, pal) => {
      eSigil(x, y, R, 'cruz', pal, { life: 1200 });
      eColumn(x, y, 70, 260, pal, { life: 1000 });
      giga('sol', { s: 1.6, dy: 60 })(x, y, pal);
    },
  }),
  /* natureza */ sn1: tiro(H3.serpente(), { spd: 0.5, tail: 12, gl: 'folha' }),
  sn2: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    eSpikes(x, y, 16, 8, 'osso', 'natureza', { h: 34, life: 1100 });
    eFly(x, y - 14, 5, 'espinho', 'natureza');
    hit && hit();
  },
  sn3: aura({ pal: 'natureza', q: 10, gira: 1 }),
  sn4: cupula({ pal: 'natureza', gl: 'folha', q: 7, gira: 1 }),
  sn5: cura({ pal: 'natureza', gl: 'lotus', big: 'lotus', bs: 1.2, semLuz: 1 }),
  sn6: zona('jardim', 'enxame'),
  sn7: (s, t, c, hit, sk) => {
    PECA.raiz(c.x, c.y, sk.rad * 30, 'natureza');
    eCrack(c.x, c.y, sk.rad * 30, 'natureza');
    setTimeout(() => {
      shake(5);
      hit && hit();
    }, 140);
  },
  sn8: nova({ st: ['raiz'], duplo: 0 }),
  sn9: zona('jardim', 'glifos', { gl: 'lotus' }),
  sn10: nova({
    st: ['raiz'],
    sh: 13,
    pre: (x, y, R, pal) => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + 0.3,
          X = x + Math.cos(a) * R * 0.6,
          Y = y + Math.sin(a) * R * 0.3;
        f3(
          1200,
          (g, k) => {
            const q = eo(Math.min(1, k * 6)) * (k > 0.8 ? (1 - k) * 5 : 1);
            if (q > 0.02) big('arvore', g, pal, X, Y, 1.1 * q, 0);
          },
          { delay: i * 60 },
        );
      }
    },
  }),
  /* lua */ su1: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    f3(480, (g, k) =>
      big('lua', g, 'lua', x, y - 120, 0.6 * eo(Math.min(1, k * 4)), 0, 0, k > 0.6 ? (1 - k) * 2.5 : 1),
    );
    eColumn(x, y, 26, 116, 'lua', { life: 460, delay: 60 });
    setTimeout(() => {
      boom(x, y - 16, 'lua', 'estrela');
      hit && hit();
    }, 150);
  },
  su2: tiro(H3.meia(12), { arc: 'rnd', b: 0.8 }),
  su3: zona('circulo', 'estrelas'),
  su4: cupula({ pal: 'lua', gl: 'lua', q: 3, sc: 1.3 }),
  su5: queda('gema', { s: 0.9, dx: -100, h: 200, gira: 2, b: 1.6, sh: 5, st: 'luz' }),
  su6: tiro(H3.glifo('estrela', 'lua', 1.7), { b: 1 }),
  su7: nova({ st: ['mare'], duplo: 0 }),
  su8: aura({ pal: 'lua', big: 'lua', bs: 0.7 }),
  su9: elo('estrela', { gl: 'estrela' }),
  su10: queda('lua', { s: 2.3, h: 240, t: 460, b: 2.3, sh: 15, base: 12, st: 'luz' }),
  /* ossos */ no1: tiro(H3.lanca(24, 4), { spd: 0.5 }),
  no2: invoca({ pal: 'ossos', gl: 'caveira', st: 'osso', r: 26 }),
  no3: (s, t, c, hit, sk) => {
    giga('caveira', { s: 1, dy: 16 })(c.x, c.y, 'ossos');
    setTimeout(() => {
      boom(c.x, c.y - 12, 'ossos', 'osso', 'sangue', 1.6);
      eSquares(c.x, c.y - 12, 16, 'sangue', { v: 190, sz: 5 });
      shake(5);
      hit && hit();
    }, 220);
  },
  no4: cupula({ pal: 'ossos', q: 7, forma: 'giro', gira: 1, sc: 1.4, vel: 340 }),
  no5: (s, t, c, hit, sk) => {
    const R = sk.rad * 26;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        X = c.x + Math.cos(a) * R,
        Y = c.y + Math.sin(a) * R * 0.5;
      f3(
        1000,
        (g, k) => {
          const q = eo(Math.min(1, k * 6)) * (k > 0.8 ? (1 - k) * 5 : 1);
          spike(g, X, Y, 46 * q, 10, -Math.cos(a) * 20 * q, PAL3.ossos, 'osso');
        },
        { delay: i * 18 },
      );
    }
    setTimeout(() => hit && hit(), 130);
  },
  no6: nova({ st: ['giro', 'glifos'], duplo: 0 }),
  no7: invoca({ pal: 'ossos', gl: 'espada', r: 44, st: 'osso' }),
  no8: tiro(H3.glifo('osso', 'ossos', 1.5), { arc: 'rnd' }),
  no9: invoca({ pal: 'ossos', gl: 'caveira', r: 28, st: 'glifos' }),
  no10: (s, t, c, hit, sk) => {
    const R = sk.rad * 32;
    eSigil(c.x, c.y, R, 'caveira', 'ossos', { life: 1000 });
    f3(900, (g, k) => {
      const q = k < 0.3 ? eo(k / 0.3) : k < 0.45 ? 1 : 1 - eo(clamp01((k - 0.45) / 0.15));
      if (k < 0.62) big('mao', g, 'ossos', c.x, c.y + 10, 2.6 * Math.max(0.05, q), 0);
    });
    setTimeout(() => {
      PECA.osso(c.x, c.y, R, 'ossos');
      eCrack(c.x, c.y, R, 'ossos');
      eShock(c.x, c.y, R, 'ossos', { w: 10 });
      shake(15);
      hit && hit();
    }, 420);
  },
  /* praga */ np1: tiro(H3.orbe(7), {}),
  np2: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    PECA.gosma(x, y, 26, 'praga');
    giga('caveira', { s: 0.6, dy: 40 })(x, y, 'praga');
    hit && hit();
  },
  np3: zona('circulo', 'nuvem'),
  np4: elo('glifo', { gl: 'bolha' }),
  np5: zona('lodo', 'glifos'),
  np6: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    PULSO.enxame(x, y, 30, 'praga');
    setTimeout(() => PULSO.enxame(x, y, 26, 'praga'), 240);
    hit && hit();
  },
  np7: tiro(H3.orbe(11), { spd: 0.24, b: 2 }),
  np8: aura({ pal: 'praga', st: 'gosma', q: 7 }),
  np9: nova({ st: ['gosma', 'glifos'], gl: 'caveira' }),
  np10: zona('lodo', 'caveiras'),
  /* sangue */ ns1: tiro(H3.lanca(16, 5), {}),
  ns2: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    boom(x, y, 'sangue', 'gota', 'sangue', 0.8);
    for (let i = 0; i < 9; i++)
      f3(
        520,
        (g, k) => {
          const [a, b] = ecen(s),
            e = ei(k),
            q = Math.sin(k * 3.14) * (i - 4) * 6;
          stamp(
            g,
            i % 3 ? 'gota' : 'coracao',
            'sangue',
            x + (a - x) * e + q,
            y + (b - y) * e - Math.abs(q) * 0.5,
            1.1,
            0,
          );
        },
        { delay: i * 35 },
      );
    hit && hit();
  },
  ns3: corte([[-2.2, 2.6, 24]], {
    w: 8,
    fim: (x, y) => {
      for (let i = 0; i < 3; i++) eSquares(x, y, 12, 'sangue', { delay: i * 160, sz: 4, g: 320 });
    },
  }),
  ns4: aura({ pal: 'sangue', gl: 'coracao', st: 'sangue' }),
  ns5: nova({ st: ['giro', 'sangue'], duplo: 0 }),
  ns6: cupula({ pal: 'sangue', q: 6 }),
  ns7: tiro(H3.meia(10), { arc: 'rnd' }),
  ns8: zona('lodo', 'glifos', { gl: 'gota' }),
  ns9: cura({ pal: 'sangue', gl: 'coracao', q: 12, semLuz: 1 }),
  ns10: nova({
    t: 340,
    st: ['sangue', 'glifos'],
    sh: 12,
    pre: (x, y, R, pal) => {
      f3(1100, (g, k) =>
        big('lua', g, pal, x, y - 120, 1.7 * eo(Math.min(1, k * 4)), 0, 0, k > 0.7 ? (1 - k) * 3.3 : 1),
      );
      eColumn(x, y, 60, 130, pal, { delay: 200, life: 700 });
    },
  }),
  /* punho de ferro */ hp1: corte(
    [
      [-1.4, 1.5, 22],
      [1.7, 1.5, 22, 70],
    ],
    { w: 10, fim: giga('punho', { s: 0.55, dy: 2 }) },
  ),
  hp2: investida({ big: 'punho', bs: 0.8, st: 'luz' }),
  hp3: queda('punho', { s: 1, h: 90, t: 170, sh: 5 }),
  hp4: tiro(
    (g, x, y, a, t, p) => {
      g.save();
      g.translate(x, y);
      g.rotate(a - Math.PI / 2);
      BIG.punho(g, p, 0.5);
      g.restore();
    },
    { b: 1.2 },
  ),
  hp5: nova({ st: ['pedra'], sh: 8 }),
  hp6: aura({ pal: 'punho', st: 'fogo', gl: 'punho' }),
  hp7: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    f3(170, (g, k) => big('punho', g, 'punho', x + rnd(-1, 1), y - 6 - 30 * (1 - eo(k)), 0.5, rnd(-0.2, 0.2), 0, 1));
    setTimeout(() => {
      eFlare(x + rnd(-12, 12), y + rnd(-14, 10), 16, 'punho');
      hit && hit();
    }, 80);
  },
  hp8: linha('pedra', {}),
  hp9: cupula({ pal: 'punho', gl: 'gema', q: 4, forma: 'giro', sc: 1.5 }),
  hp10: queda('punho', { s: 2.6, h: 260, t: 380, b: 2.4, sh: 18, st: 'pedra', base: 14 }),
  /* caminho do vento */ hv1: corte([[-0.4, 2.8, 26]], { w: 8 }),
  hv2: investida({ big: 'fera', bs: 0.5, st: 'luz' }),
  hv3: tiro(H3.meia(13), { spd: 0.55 }),
  hv4: nova({ st: ['vento'] }),
  hv5: aura({ pal: 'vento', q: 9, st: 'vento' }),
  hv6: corte(
    [
      [-2, 3, 24],
      [0, 3, 26, 60],
      [2, 3, 28, 120],
      [4, 3, 30, 180],
    ],
    { w: 8 },
  ),
  hv7: zona('tornado', 'cortes'),
  hv8: cupula({ pal: 'vento', q: 5, vel: 300 }),
  hv9: linha('vento'),
  hv10: nova({
    t: 200,
    st: ['vento', 'giro', 'raios'],
    sh: 13,
    pre: (x, y, R, pal) => {
      CHAO.tornado(x, y, R * 0.8, pal, 'folha', 900);
      giga('dragao', { s: 1.5, dy: 70 })(x, y, pal);
    },
  }),
  /* harmonia */ hh1: tiro(H3.orbe(8), { spd: 0.36 }),
  hh2: cura({ pal: 'harmonia', gl: 'lotus' }),
  hh3: tiro(H3.glifo('lotus', 'harmonia', 1.5), { arc: 'rnd', b: 0.8 }),
  hh4: aura({ pal: 'harmonia', gl: 'coracao', q: 9 }),
  hh5: cupula({ pal: 'harmonia', q: 6 }),
  hh6: nova({ st: ['mare', 'glifos'], duplo: 0 }),
  hh7: zona('jardim', 'onda'),
  hh8: aura({ pal: 'harmonia', big: 'lotus', bs: 1 }),
  hh9: linha('feixe', { w: 14 }),
  hh10: nova({
    t: 260,
    st: ['glifos', 'colunas'],
    sh: 10,
    pre: (x, y, R, pal) =>
      f3(1000, (g, k) =>
        big('lotus', g, pal, x, y + 6, 2.8 * eo(Math.min(1, k * 3)), 0, 0, k > 0.6 ? (1 - k) * 2.5 : 1),
      ),
  }),
  /* elemental */ ie1: tiro(H3.orbe(8), { pal: 'agua', gl: 'gota', st: 'luz' }),
  ie2: invoca({ pal: 'fogo', gl: 'chama', st: 'fogo' }),
  ie3: (s, t, c, hit, sk) => {
    PECA.pedra(c.x, c.y, sk.rad * 28, 'terra');
    setTimeout(() => {
      shake(5);
      hit && hit();
    }, 130);
  },
  ie4: invoca({ pal: 'gelo', gl: 'floco', st: 'gelo' }),
  ie5: elo('raio', { pal: 'tempestade', gl: 'raio' }),
  ie6: aura({ pal: 'elemental', q: 8, big: 'gema', bs: 0.8 }),
  ie7: zona('tornado', 'raios', { pal: 'ar', gl: 'vento' }),
  ie8: cupula({ pal: 'terra', gl: 'gema', q: 5, forma: 'giro', sc: 1.6 }),
  ie9: invoca({ pal: 'terra', gl: 'gema', st: 'pedra', r: 44 }),
  ie10: (s, t, c, hit, sk) => {
    const R = sk.rad * 32,
      E = [
        ['fogo', 'fogo'],
        ['gelo', 'gelo'],
        ['pedra', 'terra'],
        ['raios', 'tempestade'],
      ];
    eSigil(c.x, c.y, R, 'gema', 'elemental', { life: 1300, n: 8 });
    E.forEach(([st, pal], i) => {
      const a = (i / 4) * TAU + 0.78,
        X = c.x + Math.cos(a) * R * 0.5,
        Y = c.y + Math.sin(a) * R * 0.25;
      f3(420, (g, k) => big('gema', g, pal, X, Y - 40 - 60 * (1 - eo(k)), 0.8, k * 4), { delay: i * 90 });
      setTimeout(() => PECA[st](X, Y, R * 0.5, pal, SPG[pal] || 'gema'), 300 + i * 90);
    });
    setTimeout(() => {
      eShock(c.x, c.y, R, 'elemental', { w: 12 });
      shake(14);
      hit && hit();
    }, 620);
  },
  /* dracônico */ id1: tiro(
    (g, x, y, a, t, p, tr) => {
      HEAD.chama(6)(g, x - Math.cos(a) * 8, y - Math.sin(a) * 8, a, t, p, tr);
      g.save();
      g.translate(x, y);
      if (Math.cos(a) < 0) {
        g.scale(-1, 1);
        g.rotate(Math.PI - a);
      } else g.rotate(a);
      BIG.dragao(g, p, 0.42);
      g.restore();
    },
    { spd: 0.34, b: 1.2 },
  ),
  id2: invoca({ pal: 'draconico', st: 'fogo' }),
  id3: linha('fogo', { passo: 16 }),
  id4: aura({ pal: 'draconico', gl: 'gema', q: 8 }),
  id5: (s, t, c, hit, sk) => {
    const [x, y] = [c.x, c.y - 14];
    for (let i = 0; i < 3; i++)
      eCut(x - 16 + i * 16, y, 36, -2.3, 2.4, 'draconico', { delay: i * 45, w: 12, life: 320 });
    setTimeout(() => {
      boom(x, y, 'draconico', 'garra', 'fogo', 1.4);
      hit && hit();
    }, 150);
  },
  id6: cupula({ pal: 'draconico', gl: 'gema', q: 6 }),
  id7: zona('fogo', 'fogoSobe'),
  id8: aura({ pal: 'draconico', big: 'dragao', bs: 1, st: 'fogo' }),
  id9: invoca({ pal: 'draconico', st: 'crateras', r: 46 }),
  id10: zona('fogo', 'dragoes'),
  /* espectral */ is1: tiro(H3.glifo('fantasma', 'espectral', 1.8, 0), { spd: 0.32, arc: 14 }),
  is2: invoca({ pal: 'espectral' }),
  is3: linha('alma', { passo: 15 }),
  is4: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    f3(560, (g, k) => {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + k * 7;
        stamp(
          g,
          'fantasma',
          'espectral',
          x + Math.cos(a) * 24 * (1 - k * 0.5),
          y + Math.sin(a) * 10 - k * 14,
          1.7,
          0,
          1 - k * 0.7,
        );
      }
    });
    boom(x, y, 'espectral', 'fantasma', '', 0.8);
    hit && hit();
  },
  is5: cupula({ pal: 'espectral', gl: 'fantasma', q: 4, sc: 1.4, forma: 'giro' }),
  is6: elo('glifo', { gl: 'fantasma' }),
  is7: zona('circulo', 'almas'),
  is8: aura({ pal: 'espectral', gl: 'olho', q: 6 }),
  is9: invoca({ pal: 'espectral', r: 28, st: 'glifos' }),
  is10: nova({
    t: 300,
    st: ['glifos', 'mare'],
    sh: 13,
    gl: 'fantasma',
    pre: (x, y, R, pal) => {
      eSigil(x, y, R, 'fantasma', pal, { life: 1300, n: 8 });
      f3(900, (g, k) => {
        g.globalAlpha = 0.9;
        big('caveira', g, pal, x, y - 56 - k * 20, 2.1 * eo(Math.min(1, k * 3)), 0, 0, k > 0.55 ? (1 - k) * 2.2 : 0.9);
      });
    },
  }),
};
/* ataque comum de cada classe */
const BAS3 = {
  guerreiro: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    eCut(x, y, 22, rnd(-3, 3), 2.4, 'armas', { w: 7, life: 220 });
    hit && hit();
  },
  guardiao: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    eCut(x, y, 20, -2, 2, 'bastiao', { w: 9, life: 220 });
    eFlare(x, y, 12, 'bastiao');
    hit && hit();
  },
  monge: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    eFlare(x + rnd(-5, 5), y + rnd(-6, 6), 15, 'punho', { life: 180 });
    eShock(x, y + 14, 14, 'punho', { w: 3, life: 220 });
    hit && hit();
  },
  mago: B3.tiro(H3.orbe(4), { pal: 'arcano', gl: 'runa', b: 0.5 }),
  sacerdotisa: B3.tiro(H3.glifo('estrela', 'luz', 1.1), { pal: 'luz', gl: 'estrela', b: 0.5 }),
  necromante: B3.tiro(H3.orbe(4), { pal: 'arcano', gl: 'caveira', b: 0.5 }),
  arqueira: B3.tiro(H3.flecha(16), { pal: 'precisao', gl: 'estrela', b: 0.5, spd: 0.75 }),
  invocador: B3.tiro(H3.orbe(4), { pal: 'espectral', gl: 'gema', b: 0.5 }),
};
for (const k in BAS3) {
  const f = BAS3[k];
  BAS3[k] = (s, t, c, hit) => f(s, t, c || {}, hit, { tag: 'arcano' });
}
/* efeito de uma habilidade (receita nova ou, se não houver, o efeito antigo) */
const DE_QUEM = {};
/* v165: a magia também colore o chão em volta de quem solta e de onde ela cai. O desenho dela não muda */
function acende(e, t, c, s) {
  if (!DE_QUEM[s.id]) {
    DE_QUEM[s.id] = 'arcano';
    for (const k in SPEC_SKILLS) if (SPEC_SKILLS[k].some(q => q.id === s.id)) DE_QUEM[s.id] = k;
  }
  const cor = (PAL3[DE_QUEM[s.id]] || PAL3.arcano)[1],
    r = Math.min(150, 80 + (s.rad || 1) * 14);
  if (e && e.x != null) {
    const [x, y] = efeet(e);
    luzMagia(x, y, cor, 74, 520);
  }
  if (t && t !== e && t.x != null) {
    const [x, y] = efeet(t);
    luzMagia(x, y, cor, r, 950);
  } else if (c && c.x != null) luzMagia(c.x, c.y, cor, r, 950);
  /* as três últimas habilidades de cada classe são as fortes: marcam o chão */
  if (+/\d+$/.exec(s.id) >= 8 && !/cura|buff|escudo|shield|summon|heal/.test(s.k)) {
    const q =
      t && t !== e && t.x != null ? efeet(t) : c && c.x != null ? [c.x, c.y] : e && e.x != null ? efeet(e) : null;
    if (q) marcaDeLuta(q[0], q[1], DE_QUEM[s.id], r * 0.85);
  }
}
const fxOf = s => {
  const f = SKFX[s.id] || FXP[s.fx] || FXP.slash;
  return (e, t, c, hit, sk) => {
    acende(e, t, c, s);
    return f(e, t, c, hit, sk);
  };
};
/* efeitos gerais do jogo no estilo novo */
const PALC = {};
function palOf(col) {
  if (col[0] !== '#') return 'arcano';
  if (PALC[col]) return PALC[col];
  const [r, g, b] = hexRGB(col),
    m = (k, w) =>
      '#' +
      [r, g, b]
        .map(v =>
          Math.round(v * k + (255 - v * k) * w)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('');
  PAL3[col] = [m(0.35, 0), m(0.8, 0), m(1, 0.35), m(1, 0.9)];
  return (PALC[col] = col);
}
$set_impact(function (x, y, col, b = 1) {
  const p = palOf(col);
  eFlare(x, y, 13 * b, p);
  eShock(x, y + 14, 16 * b, p, { w: 4 });
  eSquares(x, y, 7 * b, p);
});
FXP.slash = (s, t, c, hit) => {
  const [x, y] = ecen(t);
  eCut(x, y, 20, rnd(-3, 3), 2.4, 'armas', { w: 7, life: 220 });
  hit && hit();
};
FXP.heal = s => {
  const [x, y] = efeet(s);
  eFly(x, y - 14, 9, 'cruz', 'natureza', { up: 1, v: 46, rise: 46, g: 0, spin: 0, life: 900 });
  eShock(x, y, 26, 'natureza');
};
FXP.quake = s => {
  const [x, y] = efeet(s);
  PECA.pedra(x, y, 90, 'gladiador');
  shake(10);
};
FXP.titan = s => {
  const [x, y] = efeet(s);
  PECA.colunas(x, y, 110, 'gladiador');
  shake(14);
};
FXP.bossBlast = (x, y, r) => {
  eCrack(x, y, r, 'furia');
  eShock(x, y, r * 1.1, 'furia', { w: 9 });
  eFlames(x, y, r * 0.7, 12, 'furia', { h: 34, life: 560 });
  eSquares(x, y - 8, 20, 'furia', { v: r * 2.4 });
  shake(6);
};
FXP.levelUp = s => {
  const [x, y] = efeet(s);
  eSigil(0, 0, 46, 'estrela', 'juramento', { src: s, life: 1500, n: 8 });
  eColumn(x, y, 40, 230, 'juramento', { life: 1100 });
  eFly(x, y - 20, 16, 'estrela', 'juramento', { up: 1, v: 90, rise: 50, g: 0, life: 1300 });
};
FXP.loot = (x, y, col) => {
  const p = palOf(col);
  eColumn(x, y, 12, 110, p, { life: 1300 });
  eFly(x, y - 10, 7, 'gema', p, { up: 1, v: 60, rise: 30, g: 40, life: 900 });
};
for (const [k, pal, gl] of [
  ['poisonShot', 'praga', 'bolha'],
  ['iceShot', 'gelo', 'floco'],
  ['fireShot', 'fogo', 'chama'],
  ['shadowShot', 'arcano', 'caveira'],
])
  FXP[k] = (s, t, c, hit) => tiro(HEAD.orbe(5), { pal, gl, b: 0.6 })(s, t, c, hit, { tag: pal });

export { B3, SKFX, BAS3, PECA, SPG, EST, fxOf };
