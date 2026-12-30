/* Golpes do chefe gigante: escolha, aviso na tela, dano e fases. */
import { dist, pick, rnd } from '../../comum/numeros.js';
import { BX, PCT, SELOS, ang, at, mist } from './arena.js';
import { PERIGO_DANO, noPerigo } from '../../regras.js';

/* métodos de Partidas */
export const ChefeGolpes = {
  /* um passo da luta do chefe (vale para raide e quest) */
  chefeTick(I, V, t) {
    const B = I.B,
      nf = B.fases,
      f = I.hp / I.mhp,
      ph = Math.max(I.ph, Math.min(nf, 1 + Math.floor((1 - f) * nf + 1e-9))); // a fase nunca volta
    if (ph !== I.ph) {
      I.ph = ph;
      this.allIn(I, { t: 'xo', k: 'fase', v: ph });
      I.next = Math.max(I.next, t + 3200);
      I.auto = Math.max(I.auto, t + 2500);
    }
    if (I.cura && t >= I.cura.at) {
      const c = I.cura;
      I.cura = null;
      const ok = c.d >= c.need && c.q.size >= Math.min(c.gente, Math.max(1, V.length));
      if (ok) {
        I.tonto = t + 5000;
        I.next = Math.max(I.next, t + 5200);
      } else I.hp = Math.min(I.mhp, I.hp + I.mhp * 0.1);
      this.allIn(I, { t: 'xo', k: ok ? 'interrompeu' : 'curou' });
      I.suja = 1;
    }
    if (I.tonto > t) return;
    if (ph === nf && t - (I.aura || 0) > 1000) {
      I.aura = t;
      this.fere(
        I,
        V.map(p => [p, 0.011]),
        'aura',
      );
    }
    /* golpe comum: quem está mais perto segura; sem ninguém perto, atira em todos */
    if (t >= I.auto && !I.cura && V.length) {
      I.auto = t + (ph === nf ? 1700 : 2250) * B.r;
      const q = V.slice().sort((a, b) => dist(a, BX, 9) - dist(b, BX, 9))[0];
      if (dist(q, BX, 9) <= 6.5) {
        this.allIn(I, { t: 'xo', k: 'soco', id: q.uid });
        this.fere(I, [[q, 0.3]], 'soco');
      } else if (I.P.size > 1 || !I.Q) {
        this.allIn(I, { t: 'xo', k: 'pedrada' });
        this.fere(
          I,
          V.map(p => [p, 0.24]),
          'pedrada',
        );
      } else {
        this.ev(I, 'tiro', 900, { c: [[q.x, q.y]], r: 1.6 }, t);
      }
    }
    /* mecânicas do time */
    const T = I.tm,
      M = B.m,
      caido = I.k === 'raide' && I.rev > 0 && [...I.P.values()].some(p => p.dead && !p.off),
      grande = I.ev.some(e => ['selos', 'juntos', 'abrigo', 'puxa'].includes(e.k)) || I.cura;
    const fz = I.fz;
    I.fz = '';
    for (const k in M) if (!T[k] && ph >= M[k][0]) T[k] = t + M[k][1] * (M[k][0] === 1 ? 700 : 350);
    let q = fz && (fz in M || ['selos', 'juntos', 'cura', 'servos', 'abrigo'].includes(fz)) ? fz : '';
    if (!q && !grande)
      q =
        Object.keys(M)
          .filter(
            k =>
              T[k] &&
              t >= T[k] &&
              !(k === 'selos' && caido) &&
              !(k === 'juntos' && V.length < 2 && !I.tst) &&
              !(k === 'servos' && [...I.sv.values()].some(s => s.t === 'alvo')),
          )
          .sort((a, b) => T[a] - T[b])[0] || '';
    const espera = ms => {
        I.next = Math.max(I.next, t + ms);
        for (const k in T) if (k !== q && T[k]) T[k] = Math.max(T[k], t + ms + 1500);
      },
      X = B.x || {};
    if (q === 'servos' && !B.servo) q = ''; // o teste do ADM pedia alvos a um chefe que não tem, e a luta travava naquele instante
    if (q) T[q] = t + (M[q] ? M[q][1] : 50) * 1000 * (ph === nf ? 0.84 : 1);
    if (q === 'selos') {
      espera(11000);
      const nec = I.R0 && V.length >= 5 * I.R0.selo ? I.R0.selo : 1;
      this.ev(I, 'selos', 10000, { sel: mist(SELOS).slice(0, Math.min(5, V.length)), nec }, t);
      return;
    }
    if (q === 'cura') {
      espera(9500);
      I.cura = {
        at: t + 9000,
        d: 0,
        need: I.nj * I.R.u * 4.6,
        gente: I.R0 ? Math.min(I.R0.quebra, V.length) : 1,
        q: new Set(),
      };
      this.allIn(I, { t: 'xe', e: { id: ++I.sq, k: 'cura', dur: 9000, need: I.cura.need, gente: I.cura.gente } });
      return;
    }
    if (q === 'juntos') {
      espera(5600);
      const p = pick(V);
      if (p) this.ev(I, 'juntos', 5200, { x: p.x, y: p.y, r: 3 }, t);
      return;
    }
    if (q === 'abrigo') {
      espera(4600);
      const n = V.length > 5 ? 2 : 1;
      this.ev(
        I,
        'abrigo',
        X.abrigo || 4000,
        { c: this.abrigos(I, V, n, { x0: 6, y0: 13, x1: 31, y1: 28 }, X.abrigo || 4000), r: 2.6 },
        t,
      );
      return;
    }
    if (q === 'servos') {
      const S = B.servo,
        n = Math.max(1, Math.round(S.n * (I.R0 ? I.nj / 10 : Math.min(1, 0.5 + I.P.size * 0.17))));
      I.vv = 1;
      this.chama(
        I,
        Array.from({ length: n }, () => {
          const [x, y] = this.vaga(I, { x0: 5, y0: 12, x1: 32, y1: 29 }, 3);
          return { k: S.k, nome: S.nome, t: 'alvo', hp: S.hp || (I.R0 ? 9 : 5), x, y };
        }),
      );
      I.escudo = t + (S.s || 16) * 1000;
      this.allIn(I, { t: 'xe', e: { id: ++I.sq, k: 'servos', dur: (S.s || 16) * 1000 } });
      espera(4000);
      return;
    }
    if (I.escudo) {
      const L = [...I.sv.values()].filter(s => s.t === 'alvo');
      if (!L.length) {
        I.escudo = 0;
        I.tonto = t + 4000;
        this.allIn(I, { t: 'xo', k: 'quebrou' });
        return;
      }
      if (t > I.escudo) {
        I.escudo = 0;
        for (const s of L) this.svMorre(I, s);
        this.allIn(I, { t: 'xo', k: 'explodiu' });
        this.fere(
          I,
          V.map(p => [p, 0.25 + 0.18 * L.length]),
          'servos',
        );
      }
    }
    if (t >= I.next && V.length && !I.cura) {
      const gap = [0, 4200, 3500, 3000, 2500][ph + (4 - nf)] * B.r;
      I.next = t + gap;
      const op = B.g[ph - 1];
      let k = pick(op);
      if (k === I.ultk && op.length > 1) k = pick(op);
      I.ultk = k;
      this.golpe(I, k, V, t, ph);
    }
  },
  /* onde a luz do abrigo cai: num lugar a que todo mundo que está de pé consegue chegar correndo a tempo. Sorteada em qualquer
     canto, uma em cada cinco vezes não dava para alcançar e era morte certa */
  abrigos(I, V, n, G, dur) {
    const D = V.map(p => this.rota(I, p)),
      pode = (dur - 700) / 214, // quadros que dá para andar, já contando o susto
      passos = (d, c) => Math.max(0, (d.get(c[0] + c[1] * 64) ?? 99) * 0.85 - 2.4),
      pior = L => Math.max(0, ...D.map(d => Math.min(...L.map(c => passos(d, c)))));
    let melhor = null;
    for (let i = 0; i < 24; i++) {
      const L = Array.from({ length: n }, () => this.vaga(I, G, 4)),
        v = pior(L);
      if (!melhor || v < melhor[1]) melhor = [L, v];
      if (v <= pode) break;
    }
    return melhor[0];
  },
  /* cada golpe com aviso no chão */
  golpe(I, k, V, t, ph = 1) {
    const L = mist(V),
      n = V.length,
      G = I.reg,
      X = I.B.x || {},
      gente = n > 6 ? 4 : ph > 2 ? 3 : 2,
      em = (a, b) => rnd(a, b);
    if (!n) return;
    if (k === 'impacto')
      this.ev(
        I,
        k,
        1600,
        { c: [...L.slice(0, gente).map(p => [p.x, p.y]), ...(n < 2 ? [this.vaga(I, G, 0)] : [])], r: 2.6 },
        t,
      );
    if (k === 'meteoros')
      this.ev(
        I,
        k,
        2100,
        {
          c: Array.from({ length: n > 6 ? 18 : 13 }, (_, i) =>
            i < 3 && L[i] ? [L[i].x, L[i].y] : [Math.round(em(G.x0 + 2, G.x1 - 2)), Math.round(em(G.y0 + 2, G.y1 - 1))],
          ),
          r: 2.3,
        },
        t,
      );
    if (k === 'faixas') {
      const s = Math.random() < 0.5 ? 0 : 1;
      this.ev(I, k, 1950, { v: [0, 1, 2, 3].filter(i => i % 2 === s).map(i => 3 + i * 8) }, t);
    }
    if (k === 'cruz') {
      const q = pick(L);
      this.ev(I, k, 1900, { x: q.x, y: q.y, r: 1.6 }, t);
    }
    if (k === 'anel') {
      this.ev(I, k, 3200, { dentro: Math.random() < 0.5 ? 1 : 0, r: 11 }, t); // do meio até a beirada são 11 quadros
      I.next = Math.max(I.next || 0, t + 2900);
    }
    if (k === 'cone') {
      const q = pick(L),
        a = Math.atan2(q.y - 9, q.x - BX),
        m = X.cone || (ph > 1 ? 3 : 1),
        w = m > 1 ? 0.3 : 0.46,
        /* de longe o leque é largo: o aviso dura o tempo de sair de lado */
        dur = Math.round(Math.max(1700, Math.min(3200, 650 + dist(q, BX, 9) * w * 1.15 * 214)));
      I.next = Math.max(I.next || 0, t + dur - 300);
      this.ev(I, k, dur, { a: Array.from({ length: m }, (_, i) => a + (i - (m - 1) / 2) * 1.05), w, r: 26 }, t);
    }
    if (k === 'giro')
      this.ev(
        I,
        k,
        1300,
        {
          a: em(0.4, 2.7),
          w: (Math.random() < 0.5 ? 1 : -1) * (X.giroV || 0.5),
          n: X.giro || (ph > 2 ? 3 : 2),
          viva: 5600,
          pg: {},
        },
        t,
      );
    if (k === 'pocas')
      this.ev(
        I,
        k,
        1300,
        {
          c: [...L.slice(0, 5).map(p => [p.x, p.y]), ...Array.from({ length: 4 }, () => this.vaga(I, G, 0))],
          r: 1.9,
          viva: X.pocas || 9000,
          pg: {},
        },
        t,
      );
    if (k === 'onda')
      this.ev(
        I,
        k,
        900,
        { ga: em(0.55, 2.6), gw: X.onda || 0.3, v: 6.2, n: ph > 2 ? 2 : 1, viva: 4200 + (ph > 2 ? 1400 : 0), pg: {} },
        t,
      );
    if (k === 'marca') {
      const Q = L.slice(0, n > 6 ? 3 : 1).map(p => p.uid);
      this.ev(I, k, 4000, { q: Q, r: 3.6 }, t);
    }
    if (k === 'puxa') {
      I.next = Math.max(I.next, t + 4200);
      this.ev(I, k, 3400, { x: BX, y: 14, r: 7 }, t);
    }
    if (k === 'xadrez') {
      const s = Math.random() < 0.5 ? 0 : 1;
      this.ev(I, k, 1900, { s, l: 5, g: [G.x0, G.y0, G.x1, G.y1] }, t);
      if (ph > 2) this.ev(I, k, 3700, { s: 1 - s, l: 5, g: [G.x0, G.y0, G.x1, G.y1] }, t);
    }
    if (k === 'linhas')
      this.ev(
        I,
        k,
        1500,
        { l: [...L.slice(0, n > 6 ? 6 : 4), ...(n < 3 ? [L[0], L[0]] : [])].map(p => [p.x, p.y, em(0, 3.14)]), w: 1 },
        t,
      );
  },
  /* golpes que ficam vivos no chão: raio girando, onda e poças */
  vivoTick(I, e, V, t) {
    const s = (t - e.at) / 1000,
      pode = (p, ms) => t - (e.pg[p.uid] || 0) > ms && (e.pg[p.uid] = t);
    /* perigo que continua no chão: areia e maré vão tirando aos poucos; o ponteiro bate uma vez a cada passada */
    if (e.k === 'lugar') {
      const [ms, v] = e.gira || e.v ? [1500, PERIGO_DANO] : [650, 0.07];
      for (const p of V) if (noPerigo(e, p, s) && pode(p, ms)) this.fere(I, [[p, v]], 'lugar');
      return;
    }
    if (e.k === 'giro') {
      const a = e.a + e.w * s;
      for (const p of V) {
        const d = dist(p, BX, 9),
          b = Math.atan2(p.y - 9, p.x - BX);
        if (d > 24) continue;
        for (let i = 0; i < e.n; i++) {
          const q = ang(b, a + (i * 6.28319) / e.n);
          if (q < 1.4 && Math.sin(q) * d < 1.05) {
            if (pode(p, 650)) this.fere(I, [[p, PCT.giro]], 'giro');
            break;
          }
        }
      }
    }
    if (e.k === 'pocas')
      this.fere(
        I,
        V.filter(p => e.c.some(([x, y]) => at(p, x, y, e.r - 0.2)) && pode(p, 520)).map(p => [p, PCT.pocas]),
        'pocas',
      );
    if (e.k === 'onda')
      for (let i = 0; i < e.n; i++) {
        const r = (s - i * 1.4) * e.v,
          r0 = r - e.v * 0.24;
        if (r < 2) continue;
        for (const p of V) {
          const d = dist(p, BX, 9);
          if (
            d > r0 - 0.2 &&
            d <= r + 0.2 &&
            ang(Math.atan2(p.y - 9, p.x - BX), e.ga + i * 0.5) > e.gw &&
            t - (e.pg[p.uid] || 0) > 900
          ) {
            e.pg[p.uid] = t;
            this.fere(I, [[p, PCT.onda]], 'onda');
          }
        }
      }
  },
  resolve(I, e, V, t) {
    const k = e.k,
      P = PCT[k];
    if (k === 'lugar')
      return this.fere(
        I,
        V.filter(p => noPerigo(e, p)).map(p => [p, PERIGO_DANO]),
        k,
      );
    if (k === 'bote' || k === 'tiro') {
      if (e.sv && !I.sv.has(e.sv)) return;
      return this.fere(
        I,
        V.filter(p => at(p, e.c[0][0], e.c[0][1], e.r)).map(p => [p, P * (e.f || 1)]),
        k,
      );
    }
    if (k === 'impacto' || k === 'meteoros')
      this.fere(
        I,
        V.filter(p => e.c.some(([x, y]) => at(p, x, y, e.r))).map(p => [p, P]),
        k,
      );
    if (k === 'faixas')
      this.fere(
        I,
        V.filter(p => e.v.some(x => p.x >= x && p.x < x + 8)).map(p => [p, P]),
        k,
      );
    if (k === 'cruz')
      this.fere(
        I,
        V.filter(p => Math.abs(p.x - e.x) <= e.r || Math.abs(p.y - e.y) <= e.r).map(p => [p, P]),
        k,
      );
    if (k === 'anel')
      this.fere(
        I,
        V.filter(p => dist(p, BX, 9) <= e.r === !!e.dentro).map(p => [p, P]),
        k,
      );
    if (k === 'cone')
      this.fere(
        I,
        V.filter(p => e.a.some(a => ang(Math.atan2(p.y - 9, p.x - BX), a) <= e.w)).map(p => [p, P]),
        k,
      );
    if (k === 'xadrez')
      this.fere(
        I,
        V.filter(p => (Math.floor(p.x / e.l) + Math.floor(p.y / e.l)) % 2 === e.s).map(p => [p, P]),
        k,
      );
    if (k === 'linhas')
      this.fere(
        I,
        V.filter(p => e.l.some(([x, y, a]) => Math.abs((p.x - x) * Math.sin(a) - (p.y - y) * Math.cos(a)) <= e.w)).map(
          p => [p, P],
        ),
        k,
      );
    if (k === 'puxa')
      this.fere(
        I,
        V.filter(p => at(p, e.x, e.y, e.r)).map(p => [p, P]),
        k,
      );
    if (k === 'abrigo')
      this.fere(
        I,
        V.filter(p => !e.c.some(([x, y]) => at(p, x, y, e.r))).map(p => [p, P]),
        k,
      );
    if (k === 'marca')
      for (const u of e.q) {
        const q = I.P.get(u);
        if (!q || q.dead || q.off) continue; // caiu a internet dele: a marca some junto
        this.fere(
          I,
          V.filter(p => p !== q && at(p, q.x, q.y, e.r)).map(p => [p, P]),
          k,
        );
        this.fere(I, [[q, 0.3]], k);
        this.allIn(I, { t: 'xo', k: 'marcou', at: [q.x, q.y] });
      }
    if (k === 'juntos') {
      const L = V.filter(p => at(p, e.x, e.y, e.r));
      if (!L.length)
        this.fere(
          I,
          V.map(p => [p, 0.7]),
          k,
        );
      else
        this.fere(
          I,
          L.map(p => [p, I.jun / I.C.dano / L.length]),
          k,
        );
      this.allIn(I, { t: 'xo', k: 'dividiu', v: L.length });
    }
    if (k === 'selos') {
      const c = e.sel.map(([x, y]) => V.filter(p => at(p, x, y, 1.7)).length),
        ok = c.every(q => q >= e.nec);
      this.allIn(I, { t: 'xo', k: ok ? 'selou' : 'falhou', c });
      if (ok) {
        I.tonto = t + 7000;
        I.next = Math.max(I.next, t + 7200);
      } else {
        this.fere(
          I,
          V.map(p => [p, 0.8]),
          k,
        );
        I.hp = Math.min(I.mhp, I.hp + I.mhp * 0.05);
      }
    }
  },
};
