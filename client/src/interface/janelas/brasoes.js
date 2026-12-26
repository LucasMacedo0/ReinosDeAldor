import './janelas.js'; // ordem de carga
import { ic } from '../base.js';
/* =====================================================================
   BRASÕES EM ALTA RESOLUÇÃO (v61): 24 símbolos desenhados em vetor,
   no estilo dos escudos antigos. Caixa de 100×100. s = metade esquerda
   (a direita é o espelho), i = peça inteira, f = furos (olhos, detalhes)
   espelhados, g = furos inteiros.
   ===================================================================== */
const BSIMB = {
  'wolf-head': {
    s: 'M50 96L38 86L26 70L12 58L18 50L14 30L16 4L32 24L50 30Z',
    f: 'M24 48L42 54L38 60L28 56Z M50 74L42 78L46 84L50 86Z M22 16L28 30L21 34Z',
  },
  crown: {
    s: 'M50 78L18 78L8 32L28 52L36 20L50 48Z M50 84L18 84L18 94L50 94Z M8 22a6 6 0 1 0 .1 0Z M36 8a6 6 0 1 0 .1 0Z',
    g: 'M50 58L56 67L50 76L44 67Z',
    f: 'M28 64L33 70L28 76L23 70Z',
  },
  'eagle-emblem': {
    s: 'M50 98L42 90L34 96L38 80L42 72L30 76L34 66L20 70L26 58L10 58L19 48L3 42L15 36L2 22L18 26L8 8C24 14 38 26 42 38L44 30L50 28Z',
    i: 'M42 24C42 12 52 6 61 12L72 18L60 22L58 34L42 34Z',
    g: 'M54 15a2.6 2.6 0 1 0 .1 0Z',
    f: 'M22 36L40 46L40 50L24 42Z M26 50L41 57L41 61L28 55Z',
  },
  'crossed-swords': {
    i: 'M6 4L20 8L64 58L58 64L8 18Z M72 52L78 58L58 78L52 72Z M68 68L74 62L90 80L82 88Z M88 82a7 7 0 1 0 .1 0Z M94 4L80 8L36 58L42 64L92 18Z M28 52L22 58L42 78L48 72Z M32 68L26 62L10 80L18 88Z M12 82a7 7 0 1 0 .1 0Z',
  },
  castle: {
    s: 'M50 96L10 96L10 40L6 40L6 22L13 22L13 29L18 29L18 22L25 22L25 29L30 29L30 22L36 22L36 40L33 40L33 48L38 48L38 20L35 20L35 4L41 4L41 10L46 10L46 4L50 4Z',
    g: 'M40 96L40 74a10 10 0 0 1 20 0L60 96Z M47 28h6v14h-6Z',
    f: 'M18 50h6v14h-6Z',
  },
  fire: {
    i: 'M52 2C56 22 80 32 82 60C84 82 68 97 50 97C30 97 16 82 18 62C19 50 26 44 28 32C36 38 38 44 38 50C48 40 54 22 52 2Z',
    g: 'M52 48C54 60 66 64 66 76C66 86 59 91 50 91C41 91 34 85 34 76C34 69 38 66 39 60C43 62 45 65 45 69C50 64 53 56 52 48Z',
  },
  'star-medal': {
    s: 'M50 2L38 35L3 36L31 57L21 91L50 71Z',
    f: 'M50 22L50 48L41 41Z M20 42L41 45L47 54L36 53Z M32 78L38 59L48 57L48 66Z',
  },
  moon: {
    i: 'M64 4C34 6 14 26 14 51C14 78 36 97 62 96C76 95 87 88 93 78C62 86 40 70 40 46C40 28 50 12 64 4Z M74 24L78 36L90 40L78 44L74 56L70 44L58 40L70 36Z M88 56L90 62L96 64L90 66L88 72L86 66L80 64L86 62Z',
  },
  sun: {
    i: 'M50 28a22 22 0 1 0 .1 0Z M50 0L57 20L43 20Z M50 100L57 80L43 80Z M0 50L20 43L20 57Z M100 50L80 43L80 57Z M15 15L34 24L24 34Z M85 15L66 24L76 34Z M15 85L34 76L24 66Z M85 85L66 76L76 66Z',
    g: 'M50 34a16 16 0 1 0 .1 0Z M50 39a11 11 0 1 1 -.1 0Z',
  },
  paw: {
    i: 'M50 46C66 46 82 66 80 80C78 94 62 90 50 90C38 90 22 94 20 80C18 66 34 46 50 46Z',
    s: 'M35 8C44 8 47 20 45 29C43 38 32 38 28 29C24 20 27 8 35 8Z M13 32C21 30 27 40 27 48C27 57 17 60 11 52C5 45 6 34 13 32Z',
  },
  'fox-head': {
    s: 'M50 97L42 88L34 74L6 52L14 38L8 4L34 28L50 32Z',
    f: 'M50 62L40 68L34 74L18 58L36 60Z M26 44L42 52L36 56Z M15 16L28 30L18 36Z',
    g: 'M44 86L56 86L50 94Z',
  },
  'death-skull': {
    s: 'M50 4C24 4 10 22 11 44C11 56 16 62 22 66L22 80L32 82L34 94L42 94L42 86L47 86L47 94L50 94Z',
    f: 'M20 46C20 36 42 38 42 48C42 60 24 62 20 46Z M50 58L43 70L50 72Z',
  },
  'thor-hammer': {
    i: 'M22 6L78 6L88 16L88 40L78 50L22 50L12 40L12 16Z M43 54L57 54L57 88L43 88Z M50 88a8 6 0 1 0 .1 0Z',
    g: 'M24 14L76 14L76 18L24 18Z M24 38L76 38L76 42L24 42Z M50 21L57 28L50 35L43 28Z M43 62L57 58L57 61L43 65Z M43 72L57 68L57 71L43 75Z',
  },
  'winged-sword': {
    s: 'M50 0L43 12L43 60L30 60L30 68L45 68L45 86L42 90L46 98L50 98Z M38 52C28 52 14 44 2 16C16 22 28 22 39 32Z M38 56C28 58 18 54 10 42Z',
    f: 'M50 12L48 18L48 58L50 58Z M38 40L20 28L38 44Z',
  },
  oak: {
    i: 'M44 62L44 80L32 96L68 96L56 80L56 62Z M50 3C62 3 69 10 70 19C82 19 91 29 89 41C96 51 88 66 74 66C67 73 56 71 50 66C44 71 33 73 26 66C12 66 4 51 11 41C9 29 18 19 30 19C31 10 38 3 50 3Z',
    g: 'M33 32C38 26 46 27 49 32C44 31 38 32 33 36Z M56 44C62 38 70 40 73 45C67 44 61 45 56 49Z M24 50C30 44 38 46 41 51C35 50 29 51 24 55Z',
  },
  rose: {
    i: 'M50 4C60 4 66 9 68 15C80 14 90 24 86 36C94 46 88 60 76 62C70 74 58 78 50 74C42 78 30 74 24 62C12 60 6 46 14 36C10 24 20 14 32 15C34 9 40 4 50 4Z M46 78L54 78L54 98L46 98Z M44 90C34 92 24 88 18 78C30 76 40 80 44 90Z M56 90C66 92 76 88 82 78C70 76 60 80 56 90Z',
    g: 'M50 24a15 15 0 1 0 .1 0Z M50 29a10 10 0 1 1 -.1 0Z M50 34C54 34 56 40 50 44C46 40 46 36 50 34Z M30 24C26 30 26 36 29 41L25 42C21 36 22 28 30 24Z M70 24C74 30 74 36 71 41L75 42C79 36 78 28 70 24Z M34 57C42 64 58 64 66 57L69 60C60 70 40 70 31 60Z',
  },
  snowflake: {
    rot: 6,
    i: 'M46.5 50L46.5 36L38 30L41 25L46.5 29L46.5 19L35 11L38 6L46.5 12L46.5 0L53.5 0L53.5 12L62 6L65 11L53.5 19L53.5 29L59 25L62 30L53.5 36L53.5 50Z',
  },
  'lightning-arc': { i: 'M60 0L16 54L44 56L28 100L84 40L54 40L74 6Z' },
  'charging-bull': {
    s: 'M50 96L38 94L32 80L30 62L22 54L8 50L22 44L26 38C12 36 2 24 4 6C12 18 22 24 34 24L50 22Z',
    f: 'M30 46L42 50L40 56L33 54Z M42 82a3.6 3.6 0 1 0 .1 0Z',
  },
  'holy-grail': {
    s: 'M50 58C30 58 20 40 20 10L50 10Z M50 58L45 58L45 76L30 84L26 94L50 94Z M20 16L6 16C6 36 14 46 28 48L25 42C18 40 13 34 13 23L21 23Z',
    g: 'M46 18L54 18L54 25L61 25L61 32L54 32L54 46L46 46L46 32L39 32L39 25L46 25Z',
  },
  'visored-helm': {
    s: 'M50 4C28 6 14 24 14 50L14 78L30 94L46 97L50 97Z',
    f: 'M20 46L46 52L46 60L22 54Z M36 70L40 71L40 86L36 84Z M28 67L32 68L32 80L28 77Z M50 10L47 10L47 42L50 42Z',
  },
  'cut-diamond': {
    i: 'M22 10L78 10L98 38L50 94L2 38Z',
    g: 'M27 16L46 16L36 34L12 34Z M54 16L73 16L88 34L64 34Z M50 18L59 34L41 34Z M13 40L34 40L45 78Z M87 40L66 40L55 78Z M40 40L60 40L50 78Z',
  },
  'triple-yin': {
    rot: 3,
    i: 'M50 50C40 40 38 18 54 4C72 6 84 20 82 34C76 24 66 22 60 28C54 34 56 44 50 50Z',
    g: 'M62 13a4 4 0 1 0 .1 0Z',
  },
  'trophy-cup': {
    s: 'M50 60C32 58 26 40 26 8L50 8Z M50 60L45 60L45 76L32 80L32 94L50 94Z M26 14L6 14C6 34 14 46 32 48L29 41C20 39 13 32 13 21L26 21Z',
    g: 'M50 16L54 27L65 27L56 34L60 45L50 38L40 45L44 34L35 27L46 27Z',
  },
};
/* desenha o símbolo num quadro z×z na cor pedida, com relevo de metal */
function brasaoSimbolo(n, z, cor) {
  const B = BSIMB[n];
  if (!B) return null;
  const c = document.createElement('canvas');
  c.width = c.height = z;
  const g = c.getContext('2d'),
    k = z / 100,
    um = (t, giro) => {
      g.save();
      g.scale(k, k);
      if (giro) {
        g.translate(50, 50);
        g.rotate(giro);
        g.translate(-50, -50);
      }
      t();
      g.restore();
    },
    F = d => d && g.fill(new Path2D(d)),
    esp = d => {
      if (!d) return;
      F(d);
      g.save();
      g.translate(100, 0);
      g.scale(-1, 1);
      F(d);
      g.restore();
    };
  const gr = g.createLinearGradient(0, 0, 0, 100);
  gr.addColorStop(0, brMix(cor, '#ffffff', 0.42));
  gr.addColorStop(0.5, cor);
  gr.addColorStop(1, brMix(cor, '#000000', 0.38));
  g.fillStyle = gr;
  for (let i = 0; i < (B.rot || 1); i++)
    um(
      () => {
        g.fillStyle = B.rot ? cor : gr;
        F(B.i);
        esp(B.s);
      },
      B.rot ? (i * 2 * Math.PI) / B.rot : 0,
    );
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  for (let i = 0; i < (B.rot || 1); i++)
    um(
      () => {
        F(B.g);
        esp(B.f);
      },
      B.rot ? (i * 2 * Math.PI) / B.rot : 0,
    );
  g.globalCompositeOperation = 'source-over';
  /* luz na borda de cima e sombra na de baixo */
  const luz = (dx, dy, q, al) => {
    const t = document.createElement('canvas');
    t.width = t.height = z;
    const h = t.getContext('2d');
    h.drawImage(c, 0, 0);
    h.globalCompositeOperation = 'destination-out';
    h.drawImage(c, dx * k, dy * k);
    h.globalCompositeOperation = 'source-in';
    h.fillStyle = q;
    h.fillRect(0, 0, z, z);
    g.globalAlpha = al;
    g.drawImage(t, 0, 0);
    g.globalAlpha = 1;
  };
  luz(1.6, 2.2, '#ffffff', 0.6);
  luz(-1.4, -2, '#000000', 0.38);
  return c;
}
const brMix = (a, b, t) => {
  const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)),
    A = h(a),
    B = h(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
};
/* ícones grandes (assets/ui/guilda_hd.webp) para as janelas da guilda e o símbolo na cor natural */
const GHD = [
  'wolf-head',
  'crown',
  'eagle-emblem',
  'crossed-swords',
  'castle',
  'fire',
  'star-medal',
  'moon',
  'sun',
  'paw',
  'fox-head',
  'death-skull',
  'thor-hammer',
  'winged-sword',
  'oak',
  'rose',
  'snowflake',
  'lightning-arc',
  'charging-bull',
  'holy-grail',
  'visored-helm',
  'cut-diamond',
  'triple-yin',
  'trophy-cup',
  'magic-portal',
  'shop',
  'scroll-unfurled',
  'two-coins',
];
const icHD = (n, cls = '') => {
  const k = GHD.indexOf(n);
  return k < 0
    ? ic(n, cls)
    : `<i class="pi hd ${cls}" style="background-position:${-(k % 7)}em ${-Math.floor(k / 7)}em" aria-hidden="true"></i>`;
};
const icSimb = n =>
  `<img alt="" src="${((icSimb.c = icSimb.c || {})[n] = (icSimb.c || {})[n] || brasaoSimbolo(n, 96, '#e8d8b0').toDataURL())}">`;

export { icHD, icSimb, GHD, brasaoSimbolo };
