import './receitas.js'; // ordem de carga
import { efeet, ecen } from '../efeitos/particulas.js';
import { bolt3, HEAD, TAU, eo, f3 } from '../efeitos/pecas.js';
import { eSpr, put4, eCorre } from '../efeitos/pecas-folhas.js';
import { B3, SKFX } from './receitas.js';
/* =====================================================================
   TOQUES ESPECIAIS por cima das receitas: criaturas de energia, mãos,
   dragões e fênix nas habilidades que pedem algo maior.
   ===================================================================== */
{
  const mais = (ids, fn) =>
      ids.split(' ').forEach(id => {
        const o = SKFX[id];
        SKFX[id] = function (s, t, c, hit, sk) {
          if (!(c && c.tick))
            try {
              fn(s, t, c || {}, sk);
            } catch (e) {}
          return o.call(this, s, t, c, hit, sk);
        };
      }),
    pe = (s, t, c) => (c.x != null ? [c.x, c.y] : t ? efeet(t) : efeet(s)),
    dir = (s, t) => (t && t.x < s.x ? -1 : 1);
  mais('as2', (s, t, c) => {
    const [x, y] = efeet(s);
    eCorre('lobo', x + 30, y - 6, 'selvagem', { ay: 0.8, dist: 200 });
  });
  mais('as6', (s, t, c) => {
    const [x, y] = efeet(s);
    for (let i = 0; i < 3; i++)
      eCorre('lobo', x + 20, y - 16 + i * 15, 'selvagem', {
        ay: 0.8,
        dist: 260,
        s: 0.85,
        delay: i * 90,
        dir: i % 2 ? -1 : 1,
      });
  });
  mais('as10', (s, t, c) => {
    const [x, y] = pe(s, t, c);
    for (let i = 0; i < 4; i++)
      eCorre('lobo', x, y - 30 + i * 20, 'selvagem', { ay: 0.8, dist: 300, delay: 160 + i * 80, dir: i % 2 ? -1 : 1 });
  });
  mais('mf8', s => {
    const [x, y] = efeet(s);
    eCorre('fenix', x, y - 30, 'fogo', { dist: 120, arco: 50, s: 0.8, life: 900 });
  });
  mais('mf10', (s, t, c) => {
    const [x, y] = pe(s, t, c);
    eCorre('fenix', x, y - 40, 'fogo', { dist: 360, arco: 70, s: 1.35, life: 1100, delay: 200 });
  });
  mais('sl9', s => {
    const [x, y] = efeet(s);
    eCorre('fenix', x, y - 36, 'luz', { dist: 110, arco: 46, s: 0.75, life: 950 });
  });
  mais('ap9', (s, t) => {
    const [x, y] = efeet(t || s);
    eCorre('fenix', x, y - 26, 'precisao', { dist: 260, s: 0.7, dir: dir(s, t), life: 620 });
  });
  mais('id8', s => {
    const [x, y] = efeet(s);
    eCorre('dragao', x, y - 44, 'draconico', { dist: 260, arco: 30, s: 0.9, life: 1000 });
  });
  mais('id9', s => {
    const [x, y] = efeet(s);
    eCorre('dragao', x, y - 56, 'draconico', { dist: 380, arco: 40, s: 1.35, life: 1200 });
  });
  mais('id10', (s, t, c) => {
    if (!c.start) return;
    const [x, y] = pe(s, t, c);
    for (let i = 0; i < 3; i++)
      eCorre('dragao', x, y - 90 - i * 26, 'draconico', {
        dist: 460,
        s: 0.8,
        life: 1300,
        delay: i * 260,
        dir: i % 2 ? -1 : 1,
      });
  });
  mais('id3', (s, t) => {
    const [x, y] = ecen(s),
      d = dir(s, t);
    f3(620, (g, k, tm) =>
      put4(g, 'dragao', 'draconico', tm / 80, x - d * 34, y - 34, {
        s: 0.8,
        flip: d < 0,
        a: Math.min(1, k * 7, (1 - k) * 4) * 0.9,
      }),
    );
  });
  mais('hv10', (s, t, c) => {
    const [x, y] = pe(s, t, c);
    eCorre('dragao', x, y - 50, 'vento', { dist: 400, arco: 60, s: 1.45, life: 1200, delay: 120 });
  });
  mais('no5', (s, t, c) => {
    const [x, y] = pe(s, t, c);
    eSpr('mao', x, y + 10, 'ossos', { ay: 0.95, s: 0.85, life: 950 });
  });
  mais('no9', s => {
    const [x, y] = efeet(s);
    [-46, 0, 46].forEach((d, i) =>
      eSpr('mao', x + d, y + 14 + (i % 2 ? -14 : 6), 'ossos', {
        ay: 0.95,
        s: 0.7,
        life: 900,
        delay: i * 90,
        flip: i % 2,
      }),
    );
  });
  mais('is2 is9', s => {
    const [x, y] = efeet(s);
    for (let i = 0; i < 3; i++)
      f3(1000, (g, k, t) => {
        const a = (i / 3) * TAU + k * 4;
        put4(g, 'fantasma', 'espectral', t / 80 + i, x + Math.cos(a) * 40, y - 24 + Math.sin(a) * 16 - k * 20, {
          s: 0.85,
          a: Math.min(1, k * 5, (1 - k) * 3),
          flip: Math.sin(a) > 0,
        });
      });
  });
  mais('tv10 np9', (s, t, c, sk) => {
    const [x, y] = pe(s, t, c);
    f3(1000, (g, k, tm) =>
      put4(g, 'caveira', sk.tag, tm / 90, x, y - 70 - k * 26, { s: 1.3 * eo(Math.min(1, k * 4)), a: (1 - k) * 2 }),
    );
  });
  mais('gf10 gf3', (s, t, c) => {
    const [x, y] = efeet(s);
    eSpr('aura', x, y + 8, 'furia', { s: 1.5, ay: 0.98, loop: 1, life: 900, some: 1 });
  });
  mais('sl10 tj10', (s, t, c) => {
    const [x, y] = pe(s, t, c);
    eSpr('aura', x, y + 8, 'luz', { s: 1.7, ay: 0.98, loop: 1, life: 1300, some: 1, a: 0.85 });
  });
  mais('hh10 hh8', (s, t, c) => {
    const [x, y] = efeet(s);
    eSpr('lotus', x, y + 12, 'harmonia', { ay: 0.82, s: 1.25, life: 1100, some: 1 });
  });
  mais('mg10', (s, t, c) => {
    const [x, y] = pe(s, t, c);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      eSpr('gelo', x + Math.cos(a) * 70, y + Math.sin(a) * 36, 'gelo', {
        ay: 0.84,
        s: 0.85,
        delay: 260 + i * 40,
        ms: 85,
      });
    }
  });
  mais('gg5 tb6 hp5', (s, t, c) => {
    const [x, y] = pe(s, t, c);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      eSpr('pedra', x + Math.cos(a) * 52, y + Math.sin(a) * 26, s && s.cls === 'monge' ? 'punho' : 'gladiador', {
        ay: 0.84,
        s: 0.62,
        delay: i * 40,
      });
    }
  });
  mais('at9 at2', (s, t) => {
    const [x, y] = efeet(t && t !== s ? t : s);
    eSpr('raio', x, y, 'tempestade', { ay: 0.93, luz: 70 });
  });
  mais('ie1', () => {});
  SKFX.ie1 = B3.tiro(HEAD.orbe(9), { pal: 'agua', gl: 'gota', st: 'agua', b: 1.2 });
  SKFX.at8 = B3.tiro(
    (g, x, y, a, t, p, tr) =>
      bolt3(g, x - Math.cos(a) * 30, y - Math.sin(a) * 30, x + 5, y, Math.floor(t / 40), p, 3, 7),
    { b: 0.7, spd: 0.7, st: 'raio' },
  );
}
