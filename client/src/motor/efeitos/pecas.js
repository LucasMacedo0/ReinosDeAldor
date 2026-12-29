import './animacoes.js'; // ordem de carga
import { colaInteira, ECON } from '../desenho/carimbos.js';
import { ecen, efeet, rnd, hexA, $set_updFX, updFX, FX } from './particulas.js';
import { $set_drawAnims, drawAnims } from './animacoes.js';
import { gq, GFX, cv } from '../desenho/quadro.js';
import { OUTROS79 } from '../../interface/hud/tela-livre.js';
/* =====================================================================
   EFEITOS DAS HABILIDADES (v34) — desenhados numa tela própria, com
   o dobro de pontos na qualidade Alta e um ponto por unidade nas outras (mais leve), no mesmo
   estilo dos personagens. Cada especialização tem a sua paleta e o seu
   símbolo; cada habilidade tem uma receita própria em SKFX (skfx.js).
   ---------------------------------------------------------------------
   Uma receita é uma função (de, alvo, centro, aoAcertar, habilidade).
   ===================================================================== */
const PAL3 = {
  // escuro, médio, claro, brilho
  furia: ['#5a0f08', '#d8381a', '#ff8a3a', '#fff0b8'],
  armas: ['#6a0f1c', '#8d99ad', '#dfe7f2', '#ffffff'],
  gladiador: ['#5a3a12', '#c98a2a', '#ffd768', '#fffbe0'],
  fogo: ['#6b1408', '#e8491a', '#ffb03a', '#fff6c0'],
  gelo: ['#17406e', '#3f9be0', '#a5e6ff', '#ffffff'],
  arcano: ['#33126b', '#8a3df0', '#d79bff', '#ffffff'],
  precisao: ['#6a4a10', '#d9a72e', '#ffe98c', '#ffffff'],
  tempestade: ['#123a66', '#3a8ee8', '#aee6ff', '#fffde0'],
  selvagem: ['#1f4a1a', '#57a83a', '#b9ec6a', '#f6ffd8'],
  bastiao: ['#3b4250', '#7f8ea3', '#c9d6e6', '#ffffff'],
  vinganca: ['#4a0a12', '#b3172b', '#ff5a5a', '#ffe0d0'],
  juramento: ['#7a4a10', '#e59a2c', '#ffdf7a', '#ffffff'],
  luz: ['#a07a2a', '#f3d468', '#fff6c8', '#ffffff'],
  natureza: ['#1d4d27', '#3d9c48', '#9be27a', '#fbffd6'],
  lua: ['#2a2f6e', '#6f7be0', '#cdd4ff', '#ffffff'],
  ossos: ['#4a4238', '#a89c82', '#ece4cc', '#ffffff'],
  praga: ['#23400f', '#6a9a1e', '#c3e84a', '#f6ffb8'],
  sangue: ['#3d0410', '#a30c28', '#f0405a', '#ffd0d4'],
  punho: ['#6a2a08', '#e07a1e', '#ffcf5a', '#fffbe0'],
  vento: ['#14524e', '#37b39f', '#a8f5e0', '#ffffff'],
  harmonia: ['#6a2a5a', '#e07ab0', '#ffd0e4', '#fffbe8'],
  elemental: ['#123c5a', '#2f9ac0', '#ffb04a', '#fff6d0'],
  draconico: ['#4a1030', '#c02a50', '#ff8a4a', '#ffe9a0'],
  espectral: ['#163a48', '#3f8f9f', '#9ff5e8', '#f0ffff'],
  terra: ['#3a2a18', '#7a5a36', '#b8935c', '#e8d0a0'],
  agua: ['#123a7a', '#2f7ae0', '#8ad0ff', '#ffffff'],
  ar: ['#4a6a7a', '#9ac8d8', '#e0f8ff', '#ffffff'],
};
/* símbolos 9×9: 1 = escuro, 2 = médio, 3 = claro, 4 = brilho */
const GLY = {
  chama: '....1.... ...12.... ..1231... ..12321.. .1233321. .1234321. .1234421. ..12321.. ...111...',
  floco: '....3.... .2..3..2. ..2.3.2.. ...343... 333444333 ...343... ..2.3.2.. .2..3..2. ....3....',
  runa: '....2.... ...2.2... ..2.3.2.. .2.343.2. 2.34443.2 .2.343.2. ..2.3.2.. ...2.2... ....2....',
  flecha: '....4.... ...343... ..33433.. ....3.... ....3.... ....3.... ....2.... ...222... ..2.2.2..',
  raio: '.....34.. ....34... ...34.... ..34444.. .....34.. ....34... ...34.... ..34..... .3.......',
  pata: '..3...3.. .343.343. .333.333. 3..222..3 3.23332.3 ..23432.. ..23332.. ...222... .........',
  escudo: '.1111111. 123333321 123343321 123444321 123343321 .1233321. .1223221. ..12221.. ...111...',
  espinho: '3...3...3 .3..3..3. ..3.4.3.. ...444... 334444433 ...444... ..3.4.3.. .3..3..3. 3...3...3',
  martelo: '.1111111. 123333321 124444321 123333321 .1111111. ....2.... ....2.... ....2.... ....1....',
  sol: '3...3...3 .3..3..3. ...333... ..34443.. 333444333 ..34443.. ...333... .3..3..3. 3...3...3',
  cruz: '...333... ...343... ...343... 333343333 344444443 333343333 ...343... ...343... ...333...',
  folha: '......22. ...22332. ..233432. .2334332. .233432.. 2334332.. 23332.... .22...... 1........',
  lua: '...3333.. ..3443... .3443.... .344..... .344..... .344..... .3443.... ..3443... ...3333..',
  estrela: '....4.... ....4.... ...343... 3.33433.3 443444344 ..33433.. ...343... ..3...3.. .3.....3.',
  caveira: '..22222.. .2333332. 233333332 231131132 231131132 233313332 .2333332. ..23232.. ..23232..',
  osso: '.33...... 3433..... 33343.... .3.343... ....343.. ...  343 .....3433 ......333 .......3.',
  bolha: '..22222.. .2.....2. 2.44....2 2.4.....2 2.......2 2.......2 2......32 .2...33.. ..22222..',
  gota: '....2.... ....2.... ...232... ...232... ..23332.. ..23432.. .2334432. .2333332. ..22222..',
  punho: '.11111111 122323231 123333331 123333331 .12333321 122233331 .12333321 ..123321. ...1111..',
  giro: '..3333... .3....33. 3..333..3 3.3...3.3 3.3.4.3.3 3.3.33..3 .3......3 ..33..33. ....33...',
  lotus: '....3.... ...343... .3.343.3. .33343.33 233343332 .2334332. ..23432.. ...222... .........',
  gema: '...333... ..34443.. .3344433. 334444433 .2334332. ..23332.. ...232... ....2.... .........',
  olho: '......... ..33333.. .3422243. 342211243 342111243 342211243 .3422243. ..33333.. .........',
  garra: '3..3..3.. 43.43.43. .43.43.43 .43.43.43 .33.33.33 .3..3..3. 3..3..3.. ......... .........',
  fantasma: '..33333.. .3444443. 344444443 341441443 341441443 344444443 344444443 343443443 3..33..3.',
  espada: '........3 .......34 ......34. .....34.. ....34... 2..34.... .234..... .12...... 1..22....',
  vento: '...333... ..3...3.. .....33.. 33333.... ......... 3333333.. .......3. .....33.. .........',
  coracao: '......... .33...33. 344333333 344333333 333333333 .3333333. ..33333.. ...333... ....3....',
};
const GLYC = new Map();
function glyph(n, pal) {
  const k = n + '|' + pal;
  let c = GLYC.get(k);
  if (c) return c;
  c = document.createElement('canvas');
  const R = (GLY[n] || GLY.estrela).split(' ').filter(Boolean),
    p = PAL3[pal] || PAL3.arcano;
  c.width = c.height = 9;
  const g = c.getContext('2d');
  R.slice(0, 9).forEach((r, y) =>
    [...r].forEach((q, x) => {
      if (q > '0') {
        g.fillStyle = p[+q - 1];
        g.fillRect(x, y, 1, 1);
      }
    }),
  );
  GLYC.set(k, c);
  return c;
}
/* ---------- lista de efeitos ---------- */
const F3 = { L: [], gl: [] };
/* magias dos outros jogadores (v79): tudo que nasce enquanto OUTRO79 = 1 é desenhado transparente. O setTimeout leva a marca junto */
var OUTRO79 = 0;
const deOutro79 = fn => {
  const a = OUTRO79;
  OUTRO79 = 1;
  try {
    return fn();
  } finally {
    OUTRO79 = a;
  }
};
{
  const st = window.setTimeout.bind(window);
  window.setTimeout = (fn, ms, ...a) =>
    OUTRO79 && typeof fn === 'function' ? st(() => deOutro79(() => fn(...a)), ms) : st(fn, ms, ...a);
}
const TOU79 = { c: null, g: null };
FX.s3 = F3.L;
function f3(life, draw, o = {}) {
  FX.s3.push({ t: -(o.delay || 0), life, draw, gr: o.ground, at: o.at, ou: OUTRO79 });
  if (FX.s3.length > 260) FX.s3.splice(0, FX.s3.length - 260);
}
function updF3(dt) {
  for (const e of FX.s3) e.t += dt;
  FX.s3 = FX.s3.filter(e => e.t < e.life);
}
/* v45: pinta direto na tela do jogo. Antes passava por outra tela do mesmo tamanho (limpar + desenhar + colar, duas vezes por quadro). */
function drawF3(c, ground) {
  let n = 0,
    ou = 0;
  const S = c.imageSmoothingEnabled,
    vis = typeof OUTROS79 === 'number' ? OUTROS79 : 1;
  F3.gl.length = 0;
  const um = (g, e) => {
    g.save();
    g.globalAlpha = 1;
    g.lineJoin = 'round';
    g.lineCap = 'butt';
    try {
      e.draw(g, Math.min(1, e.t / e.life), e.t, e);
    } catch (er) {
      e.life = 0;
      window.__fxe = String(er && er.stack).slice(0, 300);
    }
    g.restore();
  };
  /* os outros jogadores vão para uma tela menor, colada por baixo com transparência */
  if (vis < 1)
    for (const e of FX.s3) {
      if (!e.ou || !!e.gr !== !!ground || e.t < 0) continue;
      if (vis <= 0) break;
      if (!ou++) {
        if (!TOU79.c) {
          TOU79.c = document.createElement('canvas');
          TOU79.g = TOU79.c.getContext('2d');
        }
        const w = Math.ceil(cv.width / 2),
          h = Math.ceil(cv.height / 2),
          g = TOU79.g;
        if (TOU79.c.width !== w || TOU79.c.height !== h) {
          TOU79.c.width = w;
          TOU79.c.height = h;
        } else {
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, w, h);
        }
        const m = c.getTransform();
        g.setTransform(m.a / 2, 0, 0, m.d / 2, m.e / 2, m.f / 2);
        g.imageSmoothingEnabled = true;
      }
      um(TOU79.g, e);
    }
  if (ou) {
    F3.gl.length = 0;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = vis;
    c.imageSmoothingEnabled = true;
    c.drawImage(TOU79.c, 0, 0, TOU79.c.width * 2, TOU79.c.height * 2);
    c.restore();
  }
  /* tela com metade dos pontos só para as magias: entra se o teste do aparelho mostrou que ajuda */
  let meia = null;
  if (ECON.meia && FX.s3.some(e => !!e.gr === !!ground && e.t >= 0 && !(e.ou && vis < 1))) {
    const M = MEIA79,
      w = Math.ceil(cv.width / 2),
      h = Math.ceil(cv.height / 2);
    if (!M.c) {
      M.c = document.createElement('canvas');
      M.g = M.c.getContext('2d');
    }
    if (M.c.width !== w || M.c.height !== h) {
      M.c.width = w;
      M.c.height = h;
    } else {
      M.g.setTransform(1, 0, 0, 1, 0, 0);
      M.g.clearRect(0, 0, w, h);
    }
    const m = c.getTransform();
    M.g.setTransform(m.a / 2, 0, 0, m.d / 2, m.e / 2, m.f / 2);
    M.g.imageSmoothingEnabled = true;
    meia = c;
    c = M.g;
  }
  for (const e of FX.s3) {
    if (!!e.gr !== !!ground || e.t < 0 || (e.ou && vis < 1)) continue;
    if (!n++) {
      c.imageSmoothingEnabled = GFX.lvl === 'alta';
      c.imageSmoothingQuality = 'low';
    }
    um(c, e);
  }
  if (n && gq().glow && F3.gl.length) {
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, r, col, a] of F3.gl) {
      c.globalAlpha = a;
      const z = Math.round(r / 2) * 2 || 2; // de 2 em 2: quase sempre a imagem já existe nesse tamanho
      colaInteira(c, softTex(col), Math.round(x) - z, Math.round(y - z * 0.8), z * 2, z * 1.6);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
  c.imageSmoothingEnabled = S;
  if (meia) {
    meia.save();
    meia.setTransform(1, 0, 0, 1, 0, 0);
    meia.globalAlpha = 1;
    meia.globalCompositeOperation = 'source-over';
    meia.imageSmoothingEnabled = true;
    meia.drawImage(MEIA79.c, 0, 0, MEIA79.c.width * 2, MEIA79.c.height * 2);
    meia.restore();
  }
}
const MEIA79 = { c: null, g: null };
const SOFT = {};
function softTex(col) {
  if (SOFT[col]) return SOFT[col];
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  r.addColorStop(0, hexA(col, 0.7));
  r.addColorStop(0.5, hexA(col, 0.25));
  r.addColorStop(1, hexA(col, 0));
  g.fillStyle = r;
  g.fillRect(0, 0, 48, 48);
  return (SOFT[col] = c);
}
const glow3 = (x, y, r, col, a = 0.5) => {
  if (F3.gl.length < 60) F3.gl.push([x, y, r, col, a]);
};
{
  const a = updFX;
  $set_updFX(function (dt) {
    a(dt);
    updF3(dt);
  });
  const b = drawAnims;
  $set_drawAnims(function (c, l) {
    b(c, l);
    drawF3(c, l === 'g');
  });
}
/* ---------- formas básicas ---------- */
const eo = k => 1 - Math.pow(1 - k, 3),
  ei = k => k * k,
  TAU = Math.PI * 2,
  clamp01 = k => (k < 0 ? 0 : k > 1 ? 1 : k),
  bump = k => Math.sin(clamp01(k) * Math.PI);
const hsh = n => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function poly(g, pts, col) {
  g.fillStyle = col;
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
  g.fill();
}
function disc(g, x, y, r, col) {
  if (r <= 0) return;
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}
function oval(g, x, y, rx, ry, col, w) {
  if (rx <= 0 || ry <= 0) return;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (w) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke();
  } else {
    g.fillStyle = col;
    g.fill();
  }
}
function stamp(g, n, pal, x, y, sc = 1, rot = 0, a = 1) {
  if (a <= 0) return;
  const im = glyph(n, pal),
    s = 9 * sc;
  const o = g.globalAlpha,
    sm = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;
  g.globalAlpha = o * a;
  if (rot) {
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.rotate(rot);
    g.drawImage(im, -s / 2, -s / 2, s, s);
    g.restore();
  } else g.drawImage(im, Math.round(x - s / 2), Math.round(y - s / 2), s, s);
  g.globalAlpha = o;
  g.imageSmoothingEnabled = sm;
}
/* meia-lua de corte: k = progresso */
function crescent(g, x, y, r, a0, sweep, k, p, w = 9, flat = 1) {
  const h = eo(clamp01(k * 1.7)),
    tail = clamp01((k - 0.3) / 0.7),
    s = a0 + sweep * tail * 0.9,
    e = a0 + sweep * h;
  if (Math.abs(e - s) < 0.06) return;
  const lay = (ww, col, off) => {
    const n = 14,
      o = [],
      q = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = s + (e - s) * u,
        th = ww * Math.sin(Math.pow(u, 0.75) * Math.PI) * (1 - tail * 0.6);
      o.push([x + Math.cos(a) * (r + off), y + Math.sin(a) * (r + off) * flat]);
      q.push([x + Math.cos(a) * (r + off - th), y + Math.sin(a) * (r + off - th) * flat]);
    }
    poly(g, [...o, ...q.reverse()], col);
  };
  lay(w + 3, p[0], 1.5);
  lay(w, p[1], 0);
  lay(w * 0.66, p[2], -0.5);
  lay(w * 0.3, p[3], -1);
}
/* espinho facetado que sai do chão */
function spike(g, x, y, h, w, lean, p, st) {
  if (h < 1) return;
  const tx = x + lean,
    ty = y - h;
  poly(
    g,
    [
      [x - w / 2 - 1, y + 1],
      [tx, ty - 2],
      [x + w / 2 + 1, y + 1],
    ],
    p[0],
  );
  if (st === 'osso') {
    g.lineWidth = w * 0.8;
    g.strokeStyle = p[0];
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x - lean * 1.4, y - h * 0.6, tx, ty);
    g.stroke();
    g.lineWidth = w * 0.8 - 2;
    g.strokeStyle = p[2];
    g.stroke();
    g.lineWidth = 1;
    g.strokeStyle = p[3];
    g.stroke();
    return;
  }
  poly(
    g,
    [
      [x - w / 2, y],
      [tx, ty],
      [x + w * 0.08, y],
    ],
    p[2],
  );
  poly(
    g,
    [
      [x + w * 0.08, y],
      [tx, ty],
      [x + w / 2, y],
    ],
    p[1],
  );
  if (st !== 'pedra')
    poly(
      g,
      [
        [x - w * 0.3, y - h * 0.12],
        [tx, ty + h * 0.1],
        [x - w * 0.12, y - h * 0.1],
      ],
      p[3],
    );
  else {
    g.fillStyle = p[0];
    g.fillRect(x - w * 0.1, y - h * 0.4, 2, 1);
    g.fillRect(x + w * 0.1, y - h * 0.2, 2, 1);
  }
}
/* língua de fogo */
function tongue(g, x, y, h, w, seed, t, p) {
  if (h < 2) return;
  const f = Math.sin(t / 60 + seed * 9) * w * 0.28,
    lay = (hh, ww, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x - ww / 2, y);
      g.quadraticCurveTo(x - ww * 0.6, y - hh * 0.5, x + (f * hh) / h, y - hh);
      g.quadraticCurveTo(x + ww * 0.6, y - hh * 0.45, x + ww / 2, y);
      g.quadraticCurveTo(x, y + ww * 0.35, x - ww / 2, y);
      g.fill();
    };
  lay(h, w, p[0]);
  lay(h * 0.86, w * 0.8, p[1]);
  lay(h * 0.6, w * 0.56, p[2]);
  lay(h * 0.32, w * 0.3, p[3]);
}
function bolt3(g, x1, y1, x2, y2, seed, p, w = 3, jag = 9) {
  const n = Math.max(4, Math.round(Math.hypot(x2 - x1, y2 - y1) / 13)),
    a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2,
    P0 = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      j = i && i < n ? (hsh(seed + i * 3.1) - 0.5) * 2 * jag : 0;
    P0.push([x1 + (x2 - x1) * u + Math.cos(a) * j, y1 + (y2 - y1) * u + Math.sin(a) * j]);
  }
  g.lineJoin = 'miter';
  for (const [ww, c] of [
    [w + 3, p[0]],
    [w + 1, p[1]],
    [w * 0.5 + 0.5, p[3]],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = ww;
    g.beginPath();
    P0.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.stroke();
  }
  return P0;
}
function shock(g, x, y, r, k, p, w = 5, flat = 0.5) {
  const e = eo(k),
    rr = r * e,
    ww = w * (1 - k);
  if (ww < 0.4) return;
  oval(g, x, y, rr, rr * flat, p[0], ww + 2);
  oval(g, x, y, rr, rr * flat, p[1], ww);
  oval(g, x, y, rr * 0.97, rr * flat * 0.97, p[3], Math.max(1, ww * 0.35));
}
/* círculo mágico no chão com o símbolo da especialização */
function sigil(g, x, y, r, t, k, pal, gl, n = 6) {
  const p = PAL3[pal],
    a = Math.min(1, k * 8, (1 - k) * 5),
    R = r * Math.min(1, 0.4 + k * 6);
  g.globalAlpha = a;
  oval(g, x, y, R, R * 0.5, hexA(p[1], 0.18));
  oval(g, x, y, R, R * 0.5, p[0], 3);
  oval(g, x, y, R, R * 0.5, p[2], 1);
  oval(g, x, y, R * 0.74, R * 0.37, p[1], 1);
  g.strokeStyle = p[1];
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const q = ((i * 2 * TAU) / n) * (n % 2 ? 1 : 0.5) + t / 1400;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * R * 0.74, y + Math.sin(q) * R * 0.37);
  }
  g.stroke();
  if (n === 6) {
    g.beginPath();
    for (let i = 0; i <= 3; i++) {
      const q = (i * TAU) / 3 - t / 1400;
      g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * R * 0.74, y + Math.sin(q) * R * 0.37);
    }
    g.stroke();
  }
  for (let i = 0; i < n; i++) {
    const q = (i * TAU) / n - t / 1800;
    stamp(g, gl, pal, x + Math.cos(q) * R * 0.87, y + Math.sin(q) * R * 0.435, r > 44 ? 1 : 0.67);
  }
  g.globalAlpha = 1;
}
function crack(g, x, y, r, seed, p, a) {
  g.globalAlpha = a;
  for (let i = 0; i < 9; i++) {
    let q = (i / 9) * TAU + hsh(seed + i) * 0.5,
      cx = x,
      cy = y;
    const n = 4,
      L = (r / n) * (0.7 + hsh(seed + i * 7) * 0.5),
      pts = [[cx, cy]];
    for (let j = 0; j < n; j++) {
      q += (hsh(seed + i * 5 + j) - 0.5) * 1.1;
      cx += Math.cos(q) * L;
      cy += Math.sin(q) * L * 0.5;
      pts.push([cx, cy]);
    }
    for (const [w, c] of [
      [3.5, '#120c0a'],
      [1.2, p[1]],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      pts.forEach((z, j) => (j ? g.lineTo(z[0], z[1]) : g.moveTo(z[0], z[1])));
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}
function puff(g, x, y, r, k, c1, c2) {
  const R = r * (0.5 + k * 0.7) * (1 - k * k * 0.8);
  disc(g, x, y, R, c1);
  disc(g, x - R * 0.2, y - R * 0.25, R * 0.66, c2);
}
/* clarão de impacto: estrela de 4 pontas */
function flare(g, x, y, r, k, p, rot = 0) {
  const R = r * (1 - k * k),
    w = R * 0.16;
  for (let i = 0; i < 4; i++) {
    const a = rot + (i * TAU) / 4,
      L = i % 2 ? R * 0.62 : R;
    for (const [m, c] of [
      [1.5, p[1]],
      [1, p[2]],
      [0.5, p[3]],
    ])
      poly(
        g,
        [
          [x + Math.cos(a + 1.57) * w * m, y + Math.sin(a + 1.57) * w * m],
          [x + Math.cos(a) * L * (m > 1 ? 1 : 0.55 + m * 0.4), y + Math.sin(a) * L * (m > 1 ? 1 : 0.55 + m * 0.4)],
          [x + Math.cos(a - 1.57) * w * m, y + Math.sin(a - 1.57) * w * m],
        ],
        c,
      );
  }
  disc(g, x, y, R * 0.24, p[2]);
  disc(g, x, y, R * 0.15, p[3]);
}
/* ---------- desenhos grandes ---------- */
const BIG = {
  martelo(g, p, s) {
    poly(
      g,
      [
        [-3 * s, 0],
        [3 * s, 0],
        [3 * s, -34 * s],
        [-3 * s, -34 * s],
      ],
      p[0],
    );
    poly(
      g,
      [
        [-1.6 * s, 0],
        [1.6 * s, 0],
        [1.6 * s, -34 * s],
        [-1.6 * s, -34 * s],
      ],
      '#8a5a34',
    );
    poly(
      g,
      [
        [-17 * s, 13 * s],
        [17 * s, 13 * s],
        [17 * s, -7 * s],
        [-17 * s, -7 * s],
      ],
      p[0],
    );
    poly(
      g,
      [
        [-15 * s, 11 * s],
        [15 * s, 11 * s],
        [15 * s, -5 * s],
        [-15 * s, -5 * s],
      ],
      p[1],
    );
    poly(
      g,
      [
        [-15 * s, 2 * s],
        [15 * s, 2 * s],
        [15 * s, -5 * s],
        [-15 * s, -5 * s],
      ],
      p[2],
    );
    poly(
      g,
      [
        [-4 * s, 11 * s],
        [4 * s, 11 * s],
        [4 * s, -5 * s],
        [-4 * s, -5 * s],
      ],
      p[3],
    );
  },
  espada(g, p, s) {
    poly(
      g,
      [
        [0, 26 * s],
        [6 * s, 16 * s],
        [6 * s, -28 * s],
        [-6 * s, -28 * s],
        [-6 * s, 16 * s],
      ],
      p[0],
    );
    poly(
      g,
      [
        [0, 23 * s],
        [4.4 * s, 15 * s],
        [4.4 * s, -28 * s],
        [0, -28 * s],
      ],
      p[1],
    );
    poly(
      g,
      [
        [0, 23 * s],
        [-4.4 * s, 15 * s],
        [-4.4 * s, -28 * s],
        [0, -28 * s],
      ],
      p[2],
    );
    poly(
      g,
      [
        [-0.8 * s, 16 * s],
        [0.8 * s, 16 * s],
        [0.8 * s, -26 * s],
        [-0.8 * s, -26 * s],
      ],
      p[3],
    );
    poly(
      g,
      [
        [-13 * s, -27 * s],
        [13 * s, -27 * s],
        [11 * s, -33 * s],
        [-11 * s, -33 * s],
      ],
      p[0],
    );
    poly(
      g,
      [
        [-11 * s, -28 * s],
        [11 * s, -28 * s],
        [9 * s, -32 * s],
        [-9 * s, -32 * s],
      ],
      '#e8b440',
    );
    poly(
      g,
      [
        [-2 * s, -32 * s],
        [2 * s, -32 * s],
        [2 * s, -42 * s],
        [-2 * s, -42 * s],
      ],
      '#6b4226',
    );
    disc(g, 0, -43 * s, 3 * s, '#e8b440');
  },
  escudo(g, p, s) {
    const P0 = q => [
      [-16 * q, -18 * q],
      [0, -22 * q],
      [16 * q, -18 * q],
      [15 * q, 4 * q],
      [0, 22 * q],
      [-15 * q, 4 * q],
    ];
    poly(g, P0(s), p[0]);
    poly(g, P0(s * 0.88), p[1]);
    poly(
      g,
      P0(s * 0.88)
        .filter(q => q[0] <= 0)
        .concat([[0, 19 * s]]),
      p[2],
    );
    poly(
      g,
      [
        [-3 * s, -14 * s],
        [3 * s, -14 * s],
        [3 * s, 13 * s],
        [-3 * s, 13 * s],
      ],
      p[3],
    );
    poly(
      g,
      [
        [-10 * s, -6 * s],
        [10 * s, -6 * s],
        [10 * s, 0],
        [-10 * s, 0],
      ],
      p[3],
    );
  },
  punho(g, p, s) {
    poly(
      g,
      [
        [-9 * s, -40 * s],
        [9 * s, -40 * s],
        [10 * s, -10 * s],
        [-10 * s, -10 * s],
      ],
      p[0],
    );
    poly(
      g,
      [
        [-7 * s, -40 * s],
        [7 * s, -40 * s],
        [8 * s, -10 * s],
        [-8 * s, -10 * s],
      ],
      p[1],
    );
    poly(
      g,
      [
        [-15 * s, -12 * s],
        [15 * s, -12 * s],
        [16 * s, 8 * s],
        [11 * s, 13 * s],
        [-11 * s, 13 * s],
        [-16 * s, 8 * s],
      ],
      p[0],
    );
    poly(
      g,
      [
        [-13 * s, -10 * s],
        [13 * s, -10 * s],
        [14 * s, 7 * s],
        [10 * s, 11 * s],
        [-10 * s, 11 * s],
        [-14 * s, 7 * s],
      ],
      p[2],
    );
    for (let i = 0; i < 4; i++) {
      poly(
        g,
        [
          [(-13 + i * 6.8) * s, 0],
          [(-7.4 + i * 6.8) * s, 0],
          [(-7.4 + i * 6.8) * s, 10 * s],
          [(-13 + i * 6.8) * s, 10 * s],
        ],
        p[1],
      );
      poly(
        g,
        [
          [(-12.4 + i * 6.8) * s, 1 * s],
          [(-8 + i * 6.8) * s, 1 * s],
          [(-8 + i * 6.8) * s, 7 * s],
          [(-12.4 + i * 6.8) * s, 7 * s],
        ],
        p[3],
      );
    }
    poly(
      g,
      [
        [-14 * s, -8 * s],
        [4 * s, -8 * s],
        [5 * s, -2 * s],
        [-14 * s, -2 * s],
      ],
      p[1],
    );
  },
  lua(g, p, s) {
    disc(g, 0, 0, 24 * s, p[0]);
    disc(g, 0, 0, 22 * s, p[1]);
    disc(g, -2 * s, -2 * s, 19.5 * s, p[2]);
    disc(g, -6 * s, -6 * s, 13 * s, p[3]);
    for (const [x, y, r] of [
      [8, 5, 4],
      [-3, 10, 3],
      [10, -8, 2.6],
      [-9, -2, 3.4],
      [2, -11, 2],
    ]) {
      disc(g, x * s, y * s, r * s, p[1]);
      disc(g, (x + 0.7) * s, (y + 0.8) * s, r * 0.7 * s, p[2]);
    }
  },
  sol(g, p, s, t) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + t / 900,
        L = (i % 2 ? 34 : 27) * s;
      poly(
        g,
        [
          [Math.cos(a - 0.16) * 17 * s, Math.sin(a - 0.16) * 17 * s],
          [Math.cos(a) * L, Math.sin(a) * L],
          [Math.cos(a + 0.16) * 17 * s, Math.sin(a + 0.16) * 17 * s],
        ],
        i % 2 ? p[2] : p[1],
      );
    }
    disc(g, 0, 0, 18 * s, p[0]);
    disc(g, 0, 0, 16.5 * s, p[1]);
    disc(g, 0, 0, 13.5 * s, p[2]);
    disc(g, -2 * s, -2 * s, 9 * s, p[3]);
  },
  caveira(g, p, s) {
    disc(g, 0, -4 * s, 19 * s, p[0]);
    poly(
      g,
      [
        [-11 * s, 8 * s],
        [11 * s, 8 * s],
        [9 * s, 21 * s],
        [-9 * s, 21 * s],
      ],
      p[0],
    );
    disc(g, 0, -4 * s, 17 * s, p[1]);
    disc(g, -2 * s, -6 * s, 14.5 * s, p[2]);
    poly(
      g,
      [
        [-9 * s, 8 * s],
        [9 * s, 8 * s],
        [7 * s, 19 * s],
        [-7 * s, 19 * s],
      ],
      p[2],
    );
    for (const q of [-1, 1]) {
      disc(g, q * 7 * s, -2 * s, 5 * s, '#0c0810');
      disc(g, q * 7 * s, -2 * s, 2 * s, p[3]);
    }
    poly(
      g,
      [
        [0, 3 * s],
        [2.6 * s, 8 * s],
        [-2.6 * s, 8 * s],
      ],
      '#0c0810',
    );
    g.fillStyle = p[0];
    for (let i = -2; i <= 2; i++) g.fillRect(i * 3.4 * s - 0.5, 12 * s, 1.4, 7 * s);
  },
  dragao(g, p, s) {
    poly(
      g,
      [
        [-34, -10],
        [-22, -22],
        [-30, -34],
        [-12, -24],
        [-8, -36],
        [2, -22],
        [16, -17],
        [30, -6],
        [31, 0],
        [16, 2],
        [30, 6],
        [24, 12],
        [6, 10],
        [-10, 14],
        [-34, 12],
      ].map(q => [q[0] * s, q[1] * s]),
      p[0],
    );
    poly(
      g,
      [
        [-32, -8],
        [-20, -19],
        [-12, -20],
        [0, -19],
        [15, -14],
        [28, -5],
        [14, -1],
        [-4, 0],
        [-32, 2],
      ].map(q => [q[0] * s, q[1] * s]),
      p[1],
    );
    poly(
      g,
      [
        [-18, -17],
        [-2, -17],
        [14, -12],
        [24, -6],
        [6, -7],
        [-16, -9],
      ].map(q => [q[0] * s, q[1] * s]),
      p[2],
    );
    poly(
      g,
      [
        [-30, 4],
        [6, 3],
        [26, 8],
        [22, 10],
        [4, 8],
        [-12, 11],
        [-30, 10],
      ].map(q => [q[0] * s, q[1] * s]),
      p[1],
    );
    for (let i = 0; i < 5; i++)
      poly(
        g,
        [
          [(8 + i * 4) * s, -1 * s],
          [(11 + i * 4) * s, -1 * s],
          [(9.5 + i * 4) * s, 4 * s],
        ],
        '#fffbe8',
      );
    poly(
      g,
      [
        [-2 * s, -13 * s],
        [6 * s, -11 * s],
        [0, -9 * s],
      ],
      p[3],
    );
  },
  mao(g, p, s) {
    for (let i = 0; i < 5; i++) {
      const x = (-15 + i * 7.5) * s,
        h = [18, 30, 34, 29, 16][i] * s,
        l = (i - 2) * 2.4 * s;
      for (const [w, c] of [
        [7, p[0]],
        [5, p[2]],
        [2, p[3]],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w * s;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x * 0.8, -8 * s);
        g.lineTo(x + l, -8 * s - h * 0.6);
        g.lineTo(x + l * 0.3, -8 * s - h);
        g.stroke();
      }
      g.fillStyle = p[1];
      g.fillRect(x + l - 3 * s, -8 * s - h * 0.6 - s, 6 * s, 2 * s);
    }
    poly(
      g,
      [
        [-15 * s, 6 * s],
        [15 * s, 6 * s],
        [17 * s, -12 * s],
        [-17 * s, -12 * s],
      ],
      p[0],
    );
    poly(
      g,
      [
        [-13 * s, 6 * s],
        [13 * s, 6 * s],
        [15 * s, -10 * s],
        [-15 * s, -10 * s],
      ],
      p[1],
    );
    poly(
      g,
      [
        [-13 * s, 6 * s],
        [4 * s, 6 * s],
        [2 * s, -10 * s],
        [-15 * s, -10 * s],
      ],
      p[2],
    );
  },
  arvore(g, p, s) {
    poly(
      g,
      [
        [-9 * s, 0],
        [9 * s, 0],
        [5 * s, -30 * s],
        [-5 * s, -30 * s],
      ],
      '#2e1c10',
    );
    poly(
      g,
      [
        [-6 * s, 0],
        [6 * s, 0],
        [3 * s, -30 * s],
        [-3 * s, -30 * s],
      ],
      '#7a4e2a',
    );
    for (const [x, y, r] of [
      [-14, -34, 13],
      [14, -34, 13],
      [0, -46, 17],
      [-8, -56, 11],
      [9, -55, 11],
    ])
      disc(g, x * s, y * s, (r + 1.5) * s, p[0]);
    for (const [x, y, r] of [
      [-14, -34, 13],
      [14, -34, 13],
      [0, -46, 17],
      [-8, -56, 11],
      [9, -55, 11],
    ]) {
      disc(g, x * s, y * s, r * s, p[1]);
      disc(g, (x - 2) * s, (y - 3) * s, r * 0.66 * s, p[2]);
    }
    disc(g, -4 * s, -56 * s, 4 * s, p[3]);
  },
  lotus(g, p, s) {
    for (const [L, w, c, m] of [
      [30, 9, 1, 5],
      [24, 8, 2, 4],
      [16, 6, 3, 2],
    ])
      for (let i = -m; i <= m; i++) {
        if ((i + m) % 1) continue;
        const a = -Math.PI / 2 + (i / m) * 1.35,
          tx = Math.cos(a) * L * s,
          ty = Math.sin(a) * L * s * 0.8,
          q = a + 1.57;
        poly(
          g,
          [
            [0, 2 * s],
            [tx * 0.5 + Math.cos(q) * w * 0.6 * s, ty * 0.5 + Math.sin(q) * w * 0.6 * s],
            [tx, ty],
            [tx * 0.5 - Math.cos(q) * w * 0.6 * s, ty * 0.5 - Math.sin(q) * w * 0.6 * s],
          ],
          p[0],
        );
        poly(
          g,
          [
            [0, 1 * s],
            [tx * 0.5 + Math.cos(q) * w * 0.42 * s, ty * 0.5 + Math.sin(q) * w * 0.42 * s],
            [tx * 0.93, ty * 0.93],
            [tx * 0.5 - Math.cos(q) * w * 0.42 * s, ty * 0.5 - Math.sin(q) * w * 0.42 * s],
          ],
          p[c],
        );
      }
  },
  cometa(g, p, s) {
    disc(g, 0, 0, 15 * s, p[0]);
    disc(g, 0, 0, 13 * s, p[1]);
    disc(g, 3 * s, 3 * s, 9 * s, p[2]);
    disc(g, 5 * s, 5 * s, 5 * s, p[3]);
    for (const [x, y, r] of [
      [-6, -3, 3],
      [-1, -8, 2.4],
      [-7, 5, 2],
    ])
      disc(g, x * s, y * s, r * s, p[0]);
  },
  gema(g, p, s) {
    poly(
      g,
      [
        [0, -22 * s],
        [13 * s, -4 * s],
        [0, 22 * s],
        [-13 * s, -4 * s],
      ],
      p[0],
    );
    poly(
      g,
      [
        [0, -19 * s],
        [-11 * s, -4 * s],
        [0, 2 * s],
      ],
      p[3],
    );
    poly(
      g,
      [
        [0, -19 * s],
        [11 * s, -4 * s],
        [0, 2 * s],
      ],
      p[2],
    );
    poly(
      g,
      [
        [0, 19 * s],
        [-11 * s, -4 * s],
        [0, 2 * s],
      ],
      p[2],
    );
    poly(
      g,
      [
        [0, 19 * s],
        [11 * s, -4 * s],
        [0, 2 * s],
      ],
      p[1],
    );
  },
  fera(g, p, s) {
    poly(
      g,
      [
        [-26, -22],
        [-14, -14],
        [0, -17],
        [14, -14],
        [26, -22],
        [24, -2],
        [15, 12],
        [0, 22],
        [-15, 12],
        [-24, -2],
      ].map(q => [q[0] * s, q[1] * s]),
      p[0],
    );
    poly(
      g,
      [
        [-23, -18],
        [-13, -11],
        [0, -14],
        [13, -11],
        [23, -18],
        [21, -2],
        [13, 10],
        [0, 19],
        [-13, 10],
        [-21, -2],
      ].map(q => [q[0] * s, q[1] * s]),
      p[1],
    );
    poly(
      g,
      [
        [-13, -8],
        [0, -11],
        [13, -8],
        [8, 8],
        [0, 16],
        [-8, 8],
      ].map(q => [q[0] * s, q[1] * s]),
      p[2],
    );
    for (const q of [-1, 1])
      poly(
        g,
        [
          [q * 4 * s, -1 * s],
          [q * 13 * s, -6 * s],
          [q * 11 * s, 1 * s],
        ],
        p[3],
      );
    poly(
      g,
      [
        [-3 * s, 7 * s],
        [3 * s, 7 * s],
        [0, 11 * s],
      ],
      p[0],
    );
    for (const q of [-1, 1])
      poly(
        g,
        [
          [q * 3 * s, 13 * s],
          [q * 7 * s, 12 * s],
          [q * 5 * s, 20 * s],
        ],
        '#fffbe8',
      );
  },
};
function big(n, g, pal, x, y, s, rot, t, a = 1) {
  g.save();
  g.globalAlpha *= a;
  g.translate(Math.round(x), Math.round(y));
  if (rot) g.rotate(rot);
  BIG[n](g, PAL3[pal], s, t);
  g.restore();
}
/* ---------- peças de efeito (criam entradas na lista) ---------- */
const nq = n => Math.max(1, Math.round(n * (1 - gq().pskip * 0.6)));
function eShock(x, y, r, pal, o = {}) {
  const p = PAL3[pal];
  f3(o.life || 420, (g, k) => shock(g, x, y, r, k, p, o.w || 6, o.flat || 0.5), { ground: 1, delay: o.delay });
}
function eCrack(x, y, r, pal, o = {}) {
  const sd = Math.random() * 99,
    p = PAL3[pal];
  f3(o.life || 1600, (g, k) => crack(g, x, y, r * Math.min(1, k * 9), sd, p, k > 0.6 ? (1 - k) / 0.4 : 1), {
    ground: 1,
    delay: o.delay,
  });
}
function eFly(x, y, n, gl, pal, o = {}) {
  const L = Array.from({ length: nq(n) }, (_, i) => {
      const a = o.up ? -Math.PI / 2 + rnd(-0.7, 0.7) : (i / n) * TAU + rnd(-0.25, 0.25),
        v = rnd(0.55, 1) * (o.v || 60);
      return [Math.cos(a) * v, Math.sin(a) * v * (o.flat || 0.6), rnd(0, 6), rnd(-5, 5), rnd(0.75, 1.15)];
    }),
    gr = o.g ?? 60;
  f3(
    o.life || 600,
    (g, k, t) => {
      const s = t / 1000;
      for (const [vx, vy, r, vr, z] of L) {
        const d = 1 - Math.pow(1 - k, 2),
          T0 = (o.life || 600) / 1000;
        stamp(
          g,
          gl,
          pal,
          x + vx * d * T0 * 1.6,
          y + vy * d * T0 * 1.6 + gr * s * s - (o.rise || 0) * s,
          (o.sc || 1) * z,
          o.spin === 0 ? 0 : r + vr * s,
          k > 0.6 ? (1 - k) / 0.4 : 1,
        );
      }
    },
    { delay: o.delay },
  );
}
function eSquares(x, y, n, pal, o = {}) {
  const p = PAL3[pal],
    L = Array.from({ length: nq(n) }, () => {
      const a = o.ang != null ? o.ang + rnd(-0.5, 0.5) : Math.random() * TAU,
        v = rnd(0.3, 1) * (o.v || 90);
      return [
        Math.cos(a) * v,
        Math.sin(a) * v * 0.8,
        1 + Math.floor(Math.random() * (o.sz || 3)),
        1 + Math.floor(Math.random() * 3),
        rnd(0.6, 1),
      ];
    });
  f3(
    o.life || 480,
    (g, k, t) => {
      const s = t / 1000;
      for (const [vx, vy, z, c, l] of L) {
        const q = k / l;
        if (q >= 1) continue;
        g.fillStyle = p[q > 0.7 ? Math.max(0, c - 1) : c];
        const e = 1 - Math.pow(1 - q, 2),
          sz = z * (1 - q * 0.5);
        g.fillRect(Math.round(x + vx * e * 0.5), Math.round(y + vy * e * 0.5 + (o.g ?? 130) * s * s), sz, sz);
      }
    },
    { delay: o.delay },
  );
}
function eFlare(x, y, r, pal, o = {}) {
  const p = PAL3[pal],
    rt = o.rot ?? rnd(0, 1.5);
  f3(
    o.life || 260,
    (g, k) => {
      flare(g, x, y, r, k, p, rt);
      glow3(x, y, r * 2, p[1], 0.5 * (1 - k));
    },
    { delay: o.delay },
  );
}
function ePuffs(x, y, n, r, c1, c2, o = {}) {
  const L = Array.from({ length: nq(n) }, (_, i) => [
    rnd(-r, r),
    rnd(-r, r) * 0.45,
    rnd(5, 11) * (o.sc || 1),
    rnd(0, 0.25),
  ]);
  f3(
    o.life || 700,
    (g, k, t) => {
      g.globalAlpha = k > 0.5 ? (1 - k) * 1.6 : 0.8;
      for (const [dx, dy, z, d] of L) {
        const q = clamp01((k - d) / (1 - d));
        if (q > 0 && q < 1) puff(g, x + dx * (1 + q * 0.4), y + dy - q * (o.up ?? 18), z, q, c1, c2);
      }
    },
    { delay: o.delay },
  );
}
function eCut(x, y, r, a0, sw, pal, o = {}) {
  const p = PAL3[pal];
  f3(
    o.life || 300,
    (g, k) => {
      crescent(g, x, y, r, a0, sw, k, p, o.w || 10, o.flat || 1);
      if (k < 0.5) glow3(x, y, r * 1.5, p[1], 0.3);
    },
    { delay: o.delay },
  );
}
function eSpikes(x, y, rad, n, st, pal, o = {}) {
  const p = PAL3[pal],
    L = Array.from({ length: nq(n) }, (_, i) => {
      const a = o.line != null ? 0 : (i / n) * TAU * 2.4,
        d = o.line != null ? 0 : Math.sqrt((i + 0.6) / n) * rad;
      return [
        Math.cos(a) * d,
        Math.sin(a) * d * 0.5,
        (o.h || 30) * rnd(0.65, 1.1) * (o.line != null ? 1 : 1.15 - (d / rad) * 0.5),
        rnd(7, 11) * (o.wd || 1),
        Math.cos(a) * d * 0.22 + rnd(-3, 3),
        (d / rad) * 0.18,
      ];
    }).sort((a, b) => a[1] - b[1]);
  f3(
    o.life || 900,
    (g, k) => {
      for (const [dx, dy, h, w, l, dl] of L) {
        const q = clamp01((k - dl) * 7),
          out = k > 0.72 ? 1 - (k - 0.72) / 0.28 : 1;
        spike(g, x + dx, y + dy, h * (q < 1 ? eo(q) * 1.12 : 1) * out, w, l, p, st);
      }
      glow3(x, y - 10, rad * 1.3, p[1], 0.3 * (1 - k));
    },
    { delay: o.delay },
  );
}
function eFlames(x, y, rad, n, pal, o = {}) {
  const p = PAL3[pal],
    L = Array.from({ length: nq(n) }, (_, i) => {
      const a = o.ring ? (i / n) * TAU : Math.random() * TAU,
        d = o.ring ? rad : Math.sqrt(Math.random()) * rad;
      return [Math.cos(a) * d, Math.sin(a) * d * 0.5, rnd(0.7, 1.15) * (o.h || 26), rnd(9, 14), Math.random()];
    }).sort((a, b) => a[1] - b[1]);
  f3(
    o.life || 700,
    (g, k, t) => {
      const s = Math.min(1, k * 7) * (k > 0.65 ? (1 - k) / 0.35 : 1),
        ex = o.ring ? 0.5 + 0.5 * eo(Math.min(1, k * 3)) : 1;
      for (const [dx, dy, h, w, sd] of L)
        tongue(g, x + dx * ex, y + dy * ex, h * s * (0.8 + 0.3 * Math.sin(t / 70 + sd * 20)), w, sd, t, p);
      glow3(x, y - 8, rad * 1.7, p[1], 0.45 * s);
    },
    { delay: o.delay },
  );
}
function eSigil(x, y, r, gl, pal, o = {}) {
  f3(
    o.life || 900,
    (g, k, t) => {
      const [cx, cy] = o.src ? efeet(o.src) : [x, y];
      sigil(g, cx, cy, r, t, k, pal, gl, o.n || 6);
    },
    { ground: 1, delay: o.delay },
  );
}
function eColumn(x, y, w, h, pal, o = {}) {
  const p = PAL3[pal];
  f3(
    o.life || 520,
    (g, k, t) => {
      const a = k < 0.18 ? k / 0.18 : 1 - (k - 0.18) / 0.82,
        W = w * (k < 0.18 ? 0.3 + (0.7 * k) / 0.18 : 1 - (k - 0.18) * 0.8),
        top = y - h;
      for (const [m, c, al] of [
        [1.25, p[1], 0.35],
        [0.9, p[1], 0.8],
        [0.6, p[2], 1],
        [0.26, p[3], 1],
      ]) {
        g.globalAlpha = al * Math.min(1, a * 1.5);
        const q = (W * m) / 2;
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x - q, y);
        for (let i = 0; i <= 8; i++) g.lineTo(x - q + Math.sin(i * 1.9 + t / 60) * m * 1.6, y - (h * i) / 8);
        for (let i = 8; i >= 0; i--) g.lineTo(x + q + Math.sin(i * 2.3 - t / 60) * m * 1.6, y - (h * i) / 8);
        g.closePath();
        g.fill();
      }
      g.globalAlpha = Math.min(1, a * 1.5);
      oval(g, x, y, W * 0.9, W * 0.4, p[1]);
      oval(g, x, y, W * 0.6, W * 0.27, p[3]);
      glow3(x, y - 20, w * 2.4, p[1], 0.5 * a);
    },
    { delay: o.delay },
  );
}
/* explosão: estilo define o "jeito" de cada elemento */
function boom(x, y, pal, gl, st = 'luz', b = 1) {
  const p = PAL3[pal],
    fy = y + 16;
  eFlare(x, y, 24 * b, pal);
  eShock(x, fy, 30 * b, pal);
  eSquares(x, y, 12 * b, pal, { v: 130 * b });
  if (st === 'fogo') {
    eFlames(x, fy, 13 * b, 6 * b, pal, { h: 26 * b, life: 520 });
    ePuffs(x, y, 4, 12 * b, '#2a1a18', '#4a3230', { delay: 160, up: 26 });
  } else if (st === 'gelo') {
    eSpikes(x, fy, 15 * b, 6, 'gelo', pal, { h: 24 * b, life: 620 });
    eFly(x, y, 5, gl, pal, { life: 520 });
  } else if (st === 'pedra') {
    eCrack(x, fy, 34 * b, pal);
    ePuffs(x, fy, 6, 18 * b, '#5a4a38', '#8a745a');
    eSquares(x, fy, 8, 'terra', { v: 150, sz: 5, g: 260 });
  } else if (st === 'gosma') {
    ePuffs(x, y + 4, 7 * b, 14 * b, p[0], p[1], { up: 10 });
    eFly(x, y, 6, 'bolha', pal, { life: 700, rise: 40, g: 0, spin: 0 });
  } else if (st === 'sangue') {
    eSquares(x, y, 22 * b, pal, { v: 170, sz: 5, g: 300, life: 620 });
    eFly(x, y, 4, 'gota', pal, { g: 220, spin: 0 });
  } else eFly(x, y, 6 * b, gl, pal, { v: 80 * b, life: 560, g: 30 });
}
/* projétil: anda até o alvo e chama onHit */
function shot(s, t, o, onHit) {
  const [sx, sy] = ecen(s),
    p = PAL3[o.pal];
  let tx, ty;
  [tx, ty] = ecen(t);
  const d = Math.hypot(tx - sx, ty - sy),
    life = Math.max(90, d / (o.spd || 0.42)),
    arc = o.arc || 0,
    tr = [];
  let done = 0;
  setTimeout(
    () => {
      if (done) return;
      done = 1;
      if (t.hp > 0 || t.deadT) [tx, ty] = ecen(t);
      onHit && onHit(tx, ty);
    },
    life + (o.delay || 0),
  );
  f3(
    life,
    (g, k, tm) => {
      if (t.hp > 0) [tx, ty] = ecen(t);
      const pos3 = u => {
          const x = sx + (tx - sx) * u,
            y = sy - 4 + (ty - sy + 4) * u;
          const a = Math.atan2(ty - sy, tx - sx) + Math.PI / 2,
            q = Math.sin(u * Math.PI) * arc;
          return [x + Math.cos(a) * q, y + Math.sin(a) * q];
        },
        [x, y] = pos3(k),
        [x2, y2] = pos3(Math.min(1, k + 0.03)),
        an = Math.atan2(y2 - y || (ty - sy) * 0.01, x2 - x || (tx - sx) * 0.01);
      tr.push([x, y]);
      if (tr.length > (o.tail || 9)) tr.shift();
      o.head(g, x, y, an, tm, p, tr);
      glow3(x, y, (o.sz || 8) * 2.6, p[1], 0.5);
    },
    { delay: o.delay },
  );
}
const HEAD = {
  orbe(sz, gl) {
    return (g, x, y, a, t, p, tr) => {
      tr.forEach((q, i) => {
        const u = i / tr.length;
        disc(g, q[0], q[1], sz * u * 0.8, i % 2 ? p[1] : p[0]);
      });
      disc(g, x, y, sz + 1, p[0]);
      disc(g, x, y, sz, p[1]);
      disc(g, x + Math.cos(a) * sz * 0.2, y + Math.sin(a) * sz * 0.2, sz * 0.7, p[2]);
      disc(g, x + Math.cos(a) * sz * 0.3, y + Math.sin(a) * sz * 0.3, sz * 0.35, p[3]);
    };
  },
  chama(sz) {
    return (g, x, y, a, t, p, tr) => {
      tr.forEach((q, i) => {
        const u = i / tr.length,
          j = Math.sin(i * 2 + t / 40) * 3 * (1 - u);
        disc(g, q[0], q[1] + j, sz * u, u < 0.4 ? p[0] : u < 0.75 ? p[1] : p[2]);
      });
      g.save();
      g.translate(x, y);
      g.rotate(a - Math.PI / 2);
      g.translate(0, sz * 0.6);
      tongue(g, 0, 0, sz * 3, sz * 2, 0, t, p);
      g.restore();
      disc(g, x, y, sz * 0.55, p[3]);
    };
  },
  lanca(L, w, tone) {
    return (g, x, y, a, t, p, tr) => {
      tr.forEach((q, i) => {
        g.fillStyle = p[1 + (i % 2)];
        const z = 1 + (i / tr.length) * 2;
        g.fillRect(q[0] - Math.cos(a) * L * 0.7, q[1] - Math.sin(a) * L * 0.7, z, z);
      });
      g.save();
      g.translate(x, y);
      g.rotate(a);
      poly(
        g,
        [
          [L * 0.62, 0],
          [L * 0.2, -w - 1.5],
          [-L * 0.62, 0],
          [L * 0.2, w + 1.5],
        ],
        p[0],
      );
      poly(
        g,
        [
          [L * 0.56, 0],
          [L * 0.2, -w],
          [-L * 0.5, 0],
        ],
        p[2],
      );
      poly(
        g,
        [
          [L * 0.56, 0],
          [L * 0.2, w],
          [-L * 0.5, 0],
        ],
        p[1],
      );
      poly(
        g,
        [
          [L * 0.5, 0],
          [L * 0.15, -w * 0.4],
          [-L * 0.3, 0],
          [L * 0.15, w * 0.2],
        ],
        p[3],
      );
      g.restore();
    };
  },
  flecha(L, gl) {
    return (g, x, y, a, t, p, tr) => {
      for (let i = 1; i < tr.length; i++) {
        g.strokeStyle = p[i > tr.length * 0.6 ? 2 : 1];
        g.lineWidth = (i / tr.length) * 3;
        g.beginPath();
        g.moveTo(tr[i - 1][0], tr[i - 1][1]);
        g.lineTo(tr[i][0], tr[i][1]);
        g.stroke();
      }
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = '#3a2412';
      g.fillRect(-L, -1.5, L, 3);
      g.fillStyle = '#c89a5a';
      g.fillRect(-L, -0.5, L, 1);
      poly(
        g,
        [
          [7, 0],
          [-2, -4],
          [0, 0],
          [-2, 4],
        ],
        p[0],
      );
      poly(
        g,
        [
          [6, 0],
          [-1, -3],
          [0, 0],
        ],
        p[3],
      );
      poly(
        g,
        [
          [6, 0],
          [-1, 3],
          [0, 0],
        ],
        p[2],
      );
      poly(
        g,
        [
          [-L, 0],
          [-L - 4, -3],
          [-L + 3, -1],
        ],
        p[2],
      );
      poly(
        g,
        [
          [-L, 0],
          [-L - 4, 3],
          [-L + 3, 1],
        ],
        p[1],
      );
      g.restore();
      if (gl) stamp(g, gl, o3pal(p), x, y, 1, t / 90);
    };
  },
  glifo(gl, pal, sc, spin = 1) {
    return (g, x, y, a, t, p, tr) => {
      tr.forEach((q, i) => {
        if (i % 2) stamp(g, gl, pal, q[0], q[1], (sc * 0.7 * i) / tr.length, spin ? t / 120 + i : 0, 0.5);
      });
      stamp(g, gl, pal, x, y, sc, spin ? t / 90 : a + (spin === 0 ? 0 : 0));
    };
  },
  serpente(gl) {
    return (g, x, y, a, t, p, tr) => {
      const n = a + Math.PI / 2;
      for (const [w, c] of [
        [8, p[0]],
        [6, p[1]],
        [2, p[2]],
      ]) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.lineCap = 'round';
        g.beginPath();
        tr.forEach((q, i) => {
          const o = Math.sin(i * 1.1 + t / 50) * 6 * (1 - i / tr.length);
          g[i ? 'lineTo' : 'moveTo'](q[0] + Math.cos(n) * o, q[1] + Math.sin(n) * o);
        });
        g.stroke();
      }
      g.save();
      g.translate(x, y);
      g.rotate(a);
      poly(
        g,
        [
          [12, -2],
          [3, -7],
          [-5, -5],
          [-5, 5],
          [3, 7],
          [12, 2],
          [5, 0],
        ],
        p[0],
      );
      poly(
        g,
        [
          [10, -2],
          [3, -5.5],
          [-4, -4],
          [-4, 0],
          [5, 0],
        ],
        p[2],
      );
      poly(
        g,
        [
          [10, 2],
          [3, 5.5],
          [-4, 4],
          [-4, 0],
          [5, 0],
        ],
        p[1],
      );
      g.fillStyle = p[3];
      g.fillRect(2, -4, 2, 2);
      g.restore();
    };
  },
  meia(sz) {
    return (g, x, y, a, t, p) => crescent(g, x, y, sz, t / 45, 3.6, 0.42, p, sz * 0.55);
  },
};
/* nome da paleta: guardado por objeto (antes procurava na lista toda a cada raio; com as cores da evolução a lista dobrava a cada busca e travava o jogo) */
const PALN = new WeakMap();
const o3pal = p => {
  if (!p || typeof p !== 'object') return;
  if (PALN.has(p)) return PALN.get(p);
  const n = Object.keys(PAL3).find(k => !k.includes('~') && PAL3[k] === p);
  if (n) PALN.set(p, n);
  return n;
};

export {
  PAL3,
  glow3,
  f3,
  o3pal,
  HEAD,
  BIG,
  bump,
  eo,
  TAU,
  nq,
  eFly,
  eCrack,
  eSquares,
  eShock,
  eColumn,
  eSigil,
  eFlames,
  eCut,
  eFlare,
  big,
  boom,
  stamp,
  ei,
  clamp01,
  spike,
  eSpikes,
  bolt3,
  poly,
  oval,
  ePuffs,
  puff,
  crescent,
  disc,
  hsh,
  shot,
  GLY,
  glyph,
  GLYC,
  softTex,
  deOutro79,
};
export function $set_glyph(v) {
  return (glyph = v);
}
export function $set_stamp(v) {
  return (stamp = v);
}
export function $set_crescent(v) {
  return (crescent = v);
}
export function $set_tongue(v) {
  return (tongue = v);
}
export function $set_bolt3(v) {
  return (bolt3 = v);
}
export function $set_shock(v) {
  return (shock = v);
}
export function $set_sigil(v) {
  return (sigil = v);
}
export function $set_puff(v) {
  return (puff = v);
}
export function $set_flare(v) {
  return (flare = v);
}
export function $set_big(v) {
  return (big = v);
}
export function $set_eSquares(v) {
  return (eSquares = v);
}
export function $set_eFlare(v) {
  return (eFlare = v);
}
export function $set_ePuffs(v) {
  return (ePuffs = v);
}
export function $set_eCut(v) {
  return (eCut = v);
}
export function $set_eFlames(v) {
  return (eFlames = v);
}
export function $set_eColumn(v) {
  return (eColumn = v);
}
export function $set_boom(v) {
  return (boom = v);
}
export function $set_shot(v) {
  return (shot = v);
}
