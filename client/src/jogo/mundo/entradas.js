import '../heroi/cosmeticos.js'; // ordem de carga
import { pick } from '../../core/util.js';
import { P } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { efeet, shake, rnd, part } from '../../motor/efeitos/particulas.js';
import { boom, eFlames, eShock, eColumn, PAL3 } from '../../motor/efeitos/pecas.js';
import { eCorre, eSpr } from '../../motor/efeitos/pecas-folhas.js';
/* =====================================================================
   ENTRADA ESPECIAL — efeito que aparece quando o herói chega na cidade.
   Todos que estão por perto veem. Escolhida no guarda-roupa (CH.look.en).
   ===================================================================== */
PAL3.petala = ['#a03a68', '#e878a4', '#ffb8d0', '#fff0f6'];
const ENTRADAS = [
  {
    id: 'raio',
    n: 'Raio',
    p: 0,
    c: '#9ae8ff',
    f(x, y) {
      eSpr('raio', x, y, 'tempestade', { s: 1.7, ay: 0.93, ms: 52, luz: 120 });
      eShock(x, y, 62, 'tempestade', { w: 6 });
      setTimeout(() => boom(x, y - 14, 'tempestade', 'raio', 'raio', 1.4), 90);
    },
  },
  {
    id: 'petalas',
    n: 'Pétalas',
    p: 400,
    c: '#ffb0cc',
    f(x, y) {
      eSpr('lotus', x, y, 'petala', { s: 1.1, ay: 0.8, ms: 90, luz: 60 });
      for (let i = 0; i < 70; i++)
        part({
          x: x + rnd(-70, 70),
          y: y - rnd(20, 130),
          vx: rnd(-26, 26),
          vy: rnd(14, 46),
          life: rnd(1400, 2600),
          s0: rnd(3, 6),
          s1: 2,
          col: pick(['#ff9ec8', '#ffc8dc', '#ffffff', '#f7a8c8']),
          shape: 'leaf',
          blend: 'source-over',
          drag: 0.995,
          rot: Math.random() * 6,
          vr: rnd(-3, 3),
          keep: 1,
        });
    },
  },
  {
    id: 'portal',
    n: 'Portal',
    p: 400,
    c: '#c58cff',
    f(x, y) {
      eSpr('portal', x, y - 26, 'arcano', { s: 1.25, life: 1500, luz: 90 });
      setTimeout(() => {
        eShock(x, y, 54, 'arcano', { w: 5 });
        boom(x, y - 20, 'arcano', 'estrela', 'luz', 1.1);
      }, 700);
    },
  },
  {
    id: 'folhas',
    n: 'Vento da Mata',
    p: 600,
    c: '#9be37c',
    f(x, y) {
      eSpr('vortice', x, y - 8, 'selvagem', { s: 1.4, ay: 0.8, life: 1300, luz: 60 });
      for (let i = 0; i < 50; i++) {
        const a = Math.random() * 6.28,
          d = rnd(20, 60);
        part({
          x: x + Math.cos(a) * d,
          y: y - rnd(0, 70),
          vx: -Math.sin(a) * 90,
          vy: Math.cos(a) * 40 - 30,
          life: rnd(900, 1700),
          s0: rnd(3, 5),
          s1: 2,
          col: pick(['#3ddc84', '#9be37c', '#5a9a3a']),
          shape: 'leaf',
          blend: 'source-over',
          rot: Math.random() * 6,
          vr: rnd(-6, 6),
          keep: 1,
        });
      }
    },
  },
  {
    id: 'chamas',
    n: 'Chamas',
    p: 800,
    c: '#ff9a3d',
    f(x, y) {
      eColumn(x, y, 46, 170, 'fogo', { life: 900 });
      eFlames(x, y, 46, 12, 'fogo', { ring: 1, life: 1300 });
      setTimeout(() => boom(x, y - 14, 'fogo', 'chama', 'fogo', 1.5), 120);
    },
  },
  {
    id: 'geada',
    n: 'Geada',
    p: 800,
    c: '#a8f4ff',
    f(x, y) {
      eSpr('gelo', x, y, 'gelo', { s: 1.6, ay: 0.84, ms: 90, luz: 90 });
      eShock(x, y, 70, 'gelo', { w: 6 });
      setTimeout(() => boom(x, y - 14, 'gelo', 'estrela', 'gelo', 1.5), 380);
    },
  },
  {
    id: 'sombras',
    n: 'Sombras',
    p: 1000,
    c: '#a06aff',
    f(x, y) {
      eSpr('fumaca', x, y, 'fumo', { s: 1.9, ay: 0.74, ms: 80 });
      eSpr('caveira', x, y - 34, 'arcano', { s: 1.1, life: 1100, luz: 80, a: 0.9 });
      for (let i = 0; i < 5; i++)
        eSpr('fantasma', x + Math.cos(i * 1.26) * 44, y - 10 + Math.sin(i * 1.26) * 18, 'arcano', {
          s: 0.7,
          life: 1100,
          delay: i * 70,
        });
    },
  },
  {
    id: 'luz',
    n: 'Descida Celeste',
    p: 1500,
    c: '#fff0a8',
    f(x, y) {
      eColumn(x, y, 60, 230, 'luz', { life: 1500 });
      eSpr('sol', x, y - 60, 'luz', { s: 1.1, life: 1300, luz: 120 });
      eShock(x, y, 80, 'luz', { w: 6 });
      eShock(x, y, 50, 'luz', { w: 4, delay: 300 });
    },
  },
  {
    id: 'dragao',
    n: 'Voo do Dragão',
    p: 3000,
    c: '#ff6a3a',
    f(x, y) {
      eCorre('dragao', x, y - 70, 'draconico', { s: 1.7, life: 1700, dist: 560 });
      setTimeout(() => {
        eFlames(x, y, 60, 14, 'draconico', { ring: 1, life: 1200 });
        boom(x, y - 14, 'draconico', 'chama', 'fogo', 1.8);
      }, 800);
    },
  },
];
const ENTRADA = Object.fromEntries(ENTRADAS.map(e => [e.id, e]));
/* toca a entrada num personagem que acabou de chegar */
function entrada(e, id) {
  const E = ENTRADA[id] || ENTRADAS[0],
    [x, y] = efeet(e);
  try {
    E.f(x, y);
  } catch (er) {
    console.warn('entrada', er);
  }
  if (e === P) shake(3);
  if (P && Math.hypot(x - efeet(P)[0], y - efeet(P)[1]) < 420)
    sfx(id === 'portal' ? 'portal' : 'magic', e === P ? 1 : 0.6);
}

export { entrada, ENTRADA, ENTRADAS };
