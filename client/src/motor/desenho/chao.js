import './objetos.js'; // ordem de carga
import { T, clamp } from '../../core/util.js';
import { APPV } from '../../servicos/nuvem.js';
import { FLOORS } from '../../dados/pisos.js';
import { A, camY, camX, dpr, zoom, vh, vw, MAP, now } from '../../core/estado.js';
import { APPLE, CELULAR } from './carimbos.js';
import { objBox } from './objetos.js';
import { ESTIM, estMini, estradaPassos } from './estradas.js';
import { GFX } from './quadro.js';
import { detalhesBloco } from './atmosfera.js';
import { terrenoVivo } from './terreno.js';
import { ladrilhos, marca } from './ladrilhos.js';
import { CE, renderCityEd } from '../../adm/editores/cidade.js';
import { estDe } from './estacoes.js';
/* =====================================================================
   CHÃO DAS CIDADES — desenha o piso em blocos de 16×16 quadros, em HD:
   cada quadro (32 unidades) é pintado com 32, 48 ou 64 pontos, conforme a
   qualidade gráfica. Os blocos são desenhados em pontos inteiros da tela,
   por isso não sobra risco entre eles.
   Junta a imagem pronta da cidade (quando existe) com os pisos pintados
   no editor, e faz transições suaves entre pisos diferentes.
   ===================================================================== */
const CHUNK = 16,
  CPX = CHUNK * T;
/* pontos por unidade do chão */
const chaoK = () => ({ alta: 2, media: 1.5, baixa: 1 })[GFX.lvl] || 2;
/* tela do chão já na escala HD (quem desenha continua usando as medidas normais). Mapas enormes baixam a escala para caber na memória */
/* no Safari cada ida e volta entre a memória comum e a placa de vídeo trava o quadro: o bloco é montado inteiro na memória comum e só vai para a placa quando fica pronto (v105) */
const CPU9 = { willReadFrequently: true };
function prontoChao(c) {
  if (c && c._pos) chaoSalva(...c._pos, c);
  if (!c || !c._cpu9) return c;
  const n = document.createElement('canvas');
  n.width = c.width;
  n.height = c.height;
  n.getContext('2d').drawImage(c, 0, 0);
  n._k = c._k;
  if (c._falta) n._falta = c._falta;
  if (c._velho) n._velho = 1;
  c.width = c.height = 0;
  return n;
}
function telaChao(W, H, k = chaoK(), cpu) {
  while (k > 1 && W * H * k * k > 9e6) k -= 0.25;
  const c = document.createElement('canvas');
  c.width = Math.round(W * k);
  c.height = Math.round(H * k);
  const g = c.getContext('2d', cpu ? CPU9 : undefined);
  if (cpu) c._cpu9 = 1;
  g.scale(k, k);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  c._k = k;
  return [c, g];
}
/* desenha um pedaço de textura usando medidas de 256 por piso, qualquer que seja o tamanho real da imagem */
function texK(im) {
  return im._tk || (im._tk = im === A.floors || im === PISO9.im ? im.width / 2048 : im.width / 256);
}
function tex(g, im, u, v, w, h, x, y, dw = w, dh = h) {
  const k = texK(im);
  g.drawImage(im, u * k, v * k, w * k, h * k, x, y, dw, dh);
}
/* pedaços HD da Vila Aurora: chegam aos poucos; até lá aparece a versão leve */
const CHAOHD = new Map();
function chaoHD(x, y, M) {
  const k = x + '_' + y;
  let e = CHAOHD.get(k);
  if (e) {
    e.t = now;
    if (!e.ok) e.M = M;
    return e.ok ? e.im : null;
  }
  const im = new Image();
  e = { im, ok: 0, t: now, M };
  CHAOHD.set(k, e);
  im.onload = () => {
    (im.decode ? im.decode() : Promise.resolve())
      .catch(() => 0)
      .then(() => {
        e.ok = 1;
        const d = e.M.def;
        for (const q of [...e.M.chunks.keys()]) {
          const c = e.M.chunks.get(q);
          if (c._falta && c._falta.includes(k)) c._velho = 1;
        }
      });
  };
  im.onerror = () => {
    setTimeout(() => CHAOHD.delete(k), 4000);
  };
  im.src = 'assets/chao/' + k + '.webp?v=35';
  if (CHAOHD.size > 18) {
    const [v] = [...CHAOHD.entries()].filter(q => q[1].ok).sort((a, b) => a[1].t - b[1].t)[0] || [];
    if (v && v !== k) CHAOHD.delete(v);
  }
  return null;
}
const EDGE_MASKS = []; // [direção][variação] → canvas 32×32 com alfa
function edgeMasks() {
  if (EDGE_MASKS.length) return EDGE_MASKS;
  for (let d = 0; d < 4; d++) {
    // 0 = vem de cima, 1 = de baixo, 2 = da esquerda, 3 = da direita
    EDGE_MASKS[d] = [];
    for (let v = 0; v < 6; v++) {
      const c = document.createElement('canvas');
      c.width = c.height = T;
      const g = c.getContext('2d'),
        im = g.createImageData(T, T);
      const ph = v * 1.7 + d * 3.1;
      for (let y = 0; y < T; y++)
        for (let x = 0; x < T; x++) {
          const along = d < 2 ? x : y,
            dist = d === 0 ? y : d === 1 ? T - 1 - y : d === 2 ? x : T - 1 - x;
          const wob = Math.sin(along * 0.45 + ph) * 3 + Math.sin(along * 1.3 + ph * 2) * 1.6 + 9;
          const a = clamp(1 - (dist - wob + 4) / 8, 0, 1);
          im.data[(y * T + x) * 4 + 3] = Math.round(a * a * (3 - 2 * a) * 255);
        }
      g.putImageData(im, 0, 0);
      EDGE_MASKS[d].push(c);
    }
  }
  return EDGE_MASKS;
}
const _tc = document.createElement('canvas');
_tc.width = _tc.height = T * 2;
const _tg = _tc.getContext('2d', CPU9);
_tg.scale(2, 2);
_tg.imageSmoothingEnabled = true;

/* piso de um quadro (null = sem piso) */
function floorAt(M, x, y) {
  if (x < 0 || y < 0 || x >= M.W || y >= M.H) return null;
  return M.fl[y * M.W + x] ? FLOOR_LIST[M.fl[y * M.W + x] - 1] : null;
}
function hasBase(M, x, y) {
  const d = M.def;
  if (!d.base) return false;
  const bx = x - d.ox,
    by = y - d.oy;
  return bx >= 0 && by >= 0 && bx < A.city.W && by < A.city.H;
}
function voidAt(M, x, y) {
  return x < 0 || y < 0 || x >= M.W || y >= M.H || (!M.fl[y * M.W + x] && !hasBase(M, x, y));
}
const FLOOR_LIST = Object.values(FLOORS).sort((a, b) => a.i - b.i);
/* segunda folha de pisos (v99): enquanto não chega, o quadro fica com a cor do piso */
const PISO9 = { im: null, ok: 0 };
function pisoIm(f) {
  if (f.i < 24) return A.floors;
  if (PISO9.ok) return PISO9.im;
  if (!PISO9.im) {
    const im = (PISO9.im = new Image());
    im.onload = () =>
      (im.decode ? im.decode() : Promise.resolve())
        .catch(() => 0)
        .then(() => {
          PISO9.ok = 1;
          if (MAP && MAP.chunks) for (const c of MAP.chunks.values()) c._velho = 1;
          if (typeof CE !== 'undefined' && CE.on && CE.tab === 'piso') renderCityEd();
        });
    im.onerror = () =>
      setTimeout(() => {
        PISO9.im = null;
      }, 4000);
    im.src = 'assets/floors/floors2.webp?v=99';
  }
  return null;
}
function texPiso(g, f, u, v, w, h, x, y, dw = w, dh = h) {
  const im = pisoIm(f);
  if (im) tex(g, im, u, v, w, h, x, y, dw, dh);
  else {
    g.fillStyle = f.c;
    g.fillRect(x, y, dw, dh);
  }
}
function texXY(f, px, py) {
  const i9 = (f.i % 24) + (f.i > 47 ? 24 : 0);
  return [(i9 % 8) * 256 + (((px % 256) + 256) % 256), Math.floor(i9 / 8) * 256 + (((py % 256) + 256) % 256)];
}

/* o bloco de chão é feito em pedacinhos (v50): cada "yield" é um ponto em que o jogo pode desenhar o quadro e continuar depois */
function buildChunk(M, cx, cy) {
  terminaBloco();
  const g = blocoPassos(M, cx, cy);
  let r;
  while (!(r = g.next()).done);
  return prontoChao(r.value);
}
let BLOCO = null; // bloco sendo feito aos poucos: { M, k, g }
function terminaBloco() {
  const b = BLOCO;
  if (!b) return;
  let r;
  while (!(r = b.g.next()).done);
  BLOCO = null;
  if (b.M.chunks) b.M.chunks.set(b.k, prontoChao(r.value));
}
/* escala do próximo bloco: 0 = a da qualidade gráfica; 1 = rascunho leve, feito enquanto a pessoa anda */
let K_PROX = 0;
/* trabalha num bloco até a hora "ate". "pri" menor passa na frente; "disco" = só guardar, sem ficar na memória */
function blocoAte(M, cx, cy, ate, pri, kq, disco) {
  const k = cx + ',' + cy;
  if (BLOCO && (BLOCO.M !== M || (BLOCO.k !== k && pri < (BLOCO.pri || 0)))) BLOCO = null;
  if (!BLOCO) BLOCO = { M, k, pri, kq, disco, cx, cy, g: blocoPassos(M, cx, cy) };
  do {
    K_PROX = BLOCO.kq || 0;
    let r;
    try {
      r = BLOCO.g.next();
    } finally {
      K_PROX = 0;
    }
    if (r.done) {
      const b = BLOCO;
      BLOCO = null;
      if (b.disco && !M.chunks.has(b.k)) {
        const c = r.value;
        if (c._falta) BAKE.de_novo.push([b.cx, b.cy]);
        else if (c._pos) chaoSalva(...c._pos, c);
        c.width = c.height = 0;
      } else M.chunks.set(b.k, prontoChao(r.value));
      return;
    }
  } while (performance.now() < ate);
}
function* blocoPassos(M, cx, cy) {
  const [c, g] = telaChao(CPX, CPX, K_PROX || chaoK(), 1),
    masks = edgeMasks(),
    d = M.def;
  g.fillStyle = '#050608';
  g.fillRect(0, 0, CPX, CPX);
  const x0 = cx * CHUNK,
    y0 = cy * CHUNK;
  if (d.base) {
    // imagem pronta (Vila Aurora)
    const sx = (x0 - d.ox) * T,
      sy = (y0 - d.oy) * T,
      im = A.cityImg,
      BW = A.city.W * T,
      BH = A.city.H * T,
      kb = im.width / BW;
    const ix = Math.max(0, sx),
      iy = Math.max(0, sy),
      ex = Math.min(BW, sx + CPX),
      ey = Math.min(BH, sy + CPX);
    if (ex > ix && ey > iy)
      for (let Y = Math.floor(iy / 512); Y * 512 < ey; Y++)
        for (let X = Math.floor(ix / 512); X * 512 < ex; X++) {
          const ax = Math.max(ix, X * 512),
            ay = Math.max(iy, Y * 512),
            bx = Math.min(ex, X * 512 + 512),
            by = Math.min(ey, Y * 512 + 512),
            hd = chaoHD(X, Y, M);
          if (hd)
            g.drawImage(
              hd,
              (ax - X * 512) * 2,
              (ay - Y * 512) * 2,
              (bx - ax) * 2,
              (by - ay) * 2,
              ax - sx,
              ay - sy,
              bx - ax,
              by - ay,
            );
          else {
            (c._falta = c._falta || []).push(X + '_' + Y);
            g.drawImage(im, ax * kb, ay * kb, (bx - ax) * kb, (by - ay) * kb, ax - sx, ay - sy, bx - ax, by - ay);
          }
        }
  }
  for (let ty = y0; ty < y0 + CHUNK; ty++) {
    yield;
    for (let tx = x0; tx < x0 + CHUNK; tx++) {
      if (tx >= M.W || ty >= M.H) continue;
      const f = floorAt(M, tx, ty),
        px = tx * T,
        py = ty * T,
        lx = px - x0 * T,
        ly = py - y0 * T;
      if (f) {
        const [u, v] = texXY(f, px, py);
        texPiso(g, f, u, v, T, T, lx, ly);
      }
      if (voidAt(M, tx, ty)) continue;
      const mePr = f ? (f.hard ? 99 : (f.pr ?? 5)) : 0;
      // transições: o vizinho de prioridade maior invade a borda deste quadro
      [
        [0, -1, 0],
        [0, 1, 1],
        [-1, 0, 2],
        [1, 0, 3],
      ].forEach(([dx, dy, dir]) => {
        const n = floorAt(M, tx + dx, ty + dy);
        if (!n || n === f || n.hard) return;
        const gasta = f && f.hard && /^(laje|calc|pedra)/.test(f.id) && !n.agua && !n.blk; // a grama entra um pouco nas pedras: beirada gasta, sem degrau reto
        if (f && f.hard && !gasta) return;
        if (!gasta && (n.pr ?? 5) <= mePr) return;
        const [u, v] = texXY(n, px, py);
        _tg.globalCompositeOperation = 'source-over';
        _tg.clearRect(0, 0, T, T);
        texPiso(_tg, n, u, v, T, T, 0, 0);
        _tg.globalCompositeOperation = 'destination-in';
        _tg.drawImage(masks[dir][(tx * 7 + ty * 13) % 6], 0, 0);
        g.drawImage(_tc, lx, ly, T, T);
        if (f && f.agua) {
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = 0.18;
          g.drawImage(_tc, lx, ly, T, T);
          g.globalAlpha = 1;
          g.globalCompositeOperation = 'source-over';
        }
      });
      _tg.globalCompositeOperation = 'source-over';
      // pisos construídos: borda com sombra
      if (f && f.hard) {
        const out = (dx, dy) => {
          const n = floorAt(M, tx + dx, ty + dy);
          return n !== f && !(n && n.hard && n === f);
        };
        g.fillStyle = 'rgba(0,0,0,.35)';
        if (out(0, 1)) g.fillRect(lx, ly + T - 2, T, 2);
        if (out(1, 0)) g.fillRect(lx + T - 2, ly, 2, T);
        g.fillStyle = 'rgba(255,255,255,.10)';
        if (out(0, -1)) g.fillRect(lx, ly, T, 1);
        if (out(-1, 0)) g.fillRect(lx, ly, 1, T);
      }
      // água: sombra na margem
      if (f && f.agua) {
        const land = (dx, dy) => {
          const n = floorAt(M, tx + dx, ty + dy);
          return !voidAt(M, tx + dx, ty + dy) && (!n || !n.agua);
        };
        if (land(0, -1)) {
          const gr = g.createLinearGradient(0, ly, 0, ly + 10);
          gr.addColorStop(0, 'rgba(0,0,0,.45)');
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr;
          g.fillRect(lx, ly, T, 10);
        }
      }
      // borda do mundo (vazio)
      for (const [dx, dy, gx, gy, gw, gh] of [
        [0, 1, 0, T - 8, T, 8],
        [0, -1, 0, 0, T, 6],
        [-1, 0, 0, 0, 6, T],
        [1, 0, T - 6, 0, 6, T],
      ]) {
        if (!voidAt(M, tx + dx, ty + dy)) continue;
        const gr = dy
          ? g.createLinearGradient(0, ly + gy + (dy > 0 ? 0 : gh), 0, ly + gy + (dy > 0 ? gh : 0))
          : g.createLinearGradient(lx + gx + (dx > 0 ? 0 : gw), 0, lx + gx + (dx > 0 ? gw : 0), 0);
        gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(1, 'rgba(0,0,0,.75)');
        g.fillStyle = gr;
        g.fillRect(lx + gx, ly + gy, gw, gh);
      }
    }
  }
  yield;
  yield* terrenoVivo(g, M, x0, y0, CHUNK, c._k);
  yield;
  yield* tomChao(g, M, x0, y0);
  yield;
  yield* tufosChao(g, M, x0, y0);
  yield;
  yield* estradaPassos(g, M, x0, y0, CHUNK, c._k);
  yield;
  yield* detalhesBloco(g, M, x0, y0, CHUNK);
  if (c._k >= chaoK()) c._pos = [M, cx, cy]; // rascunho não vai para o disco
  return c;
}
/* manchas grandes de luz e cor, para o piso repetido não parecer um azulejo */
const vh2 = (a, b) => {
  let n = (a * 374761393 + b * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
const vruido = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y);
  let f = x - i,
    g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  return (vh2(i, j) * (1 - f) + vh2(i + 1, j) * f) * (1 - g) + (vh2(i, j + 1) * (1 - f) + vh2(i + 1, j + 1) * f) * g;
};
function* tomChao(g, M, x0, y0) {
  if (!M.fl.some(v => v)) return;
  const n = 66,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d', CPU9),
    im = x.createImageData(n, n);
  for (let j = 0; j < n; j++) {
    if (j % 14 === 13) yield;
    for (let i = 0; i < n; i++) {
      const wx = x0 * T + (i - 1) * 8,
        wy = y0 * T + (j - 1) * 8,
        k =
          vruido(wx / 230, wy / 230) * 0.55 + vruido(wx / 90 + 40, wy / 90) * 0.3 + vruido(wx / 34, wy / 34 + 9) * 0.15,
        q = clamp((k - 0.28) / 0.4, 0, 1),
        o = (j * n + i) * 4,
        tem = floorAt(M, Math.floor(wx / T), Math.floor(wy / T));
      im.data[o] = tem ? 188 + 67 * q : 255;
      im.data[o + 1] = tem ? 200 + 55 * q : 255;
      im.data[o + 2] = tem ? 206 + 30 * q : 255;
      im.data[o + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.imageSmoothingEnabled = true;
  g.drawImage(c, -8, -8, n * 8, n * 8);
  g.restore();
}
/* capim nas beiradas dos caminhos e espalhado pela grama */
const GRAMAS = { grama: 0, flores: 0, floresta: 0, grama_seca: 1, neve: 2 };
function* tufosChao(g, M, x0, y0) {
  if (!A.tufos) return;
  const h = (a, b, s) => vruido(a * 7.31 + s * 13.7 + 0.5, b * 5.17 + s * 3.9 + 0.5),
    L = [];
  for (let ty = y0 - 1; ty <= y0 + CHUNK; ty++)
    for (let tx = x0 - 1; tx <= x0 + CHUNK; tx++) {
      const f = floorAt(M, tx, ty);
      if (!f || !(f.id in GRAMAS)) continue;
      const k = GRAMAS[f.id],
        i0 = k === 0 ? 0 : k === 1 ? 16 : 20,
        ni = k === 0 ? 16 : 4,
        px = (tx - x0) * T,
        py = (ty - y0) * T;
      const put = (x, y, s) => L.push([px + x, py + y, i0 + Math.floor(h(tx, ty, s + 5) * ni * 0.999)]);
      if (k < 2 && h(tx, ty, 1) > 0.62) put(h(tx, ty, 2) * T, h(tx, ty, 3) * T, 1);
      for (const [dx, dy] of [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ]) {
        const n = floorAt(M, tx + dx, ty + dy);
        if (!n || n.id in GRAMAS || !(n.hard || n.id === 'terra' || n.id === 'cascalho')) continue;
        for (let q = 0; q < (n.hard ? 3 : 1); q++) {
          const a = ((q + h(tx + dx, ty + dy, q + 7)) * T) / (n.hard ? 3 : 1);
          if (h(tx, ty, q + 20 + dx * 3 + dy) < 0.3) continue;
          dy ? put(a, dy < 0 ? 5 : T + 3, q) : put(dx < 0 ? 1 : T - 1, a, q);
        }
      }
    }
  const k = A.tufos.width / 672;
  L.sort((a, b) => a[1] - b[1]);
  yield;
  let feitos = 0;
  for (const [x, y, i] of L) {
    g.drawImage(A.tufos, i * 28 * k, 0, 28 * k, 24 * k, Math.round(x) - 14, Math.round(y) - 21, 28, 24);
    if (++feitos % 70 === 0) yield;
  }
}
function chunkOf(M, cx, cy) {
  const k = cx + ',' + cy;
  let c = M.chunks.get(k);
  if (!c && BLOCO && BLOCO.M === M && BLOCO.k === k) {
    terminaBloco();
    c = M.chunks.get(k);
  }
  if (!c) {
    c = buildChunk(M, cx, cy);
    M.chunks.set(k, c);
  }
  return c;
}
function dirtyTiles(M, tiles) {
  if (BLOCO && BLOCO.M === M) BLOCO = null;
  for (const [x, y] of tiles)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        M.chunks.delete(Math.floor((x + dx) / CHUNK) + ',' + Math.floor((y + dy) / CHUNK));
}
/* v149: nas dungeons, o chão do tamanho da tela (com uma sobra em volta) fica pronto na escala do zoom. Redimensionar o
   chão em todo quadro era um quinto do trabalho da luta no computador, desde que a câmera abria para mostrar o chefe.
   Agora só acontece ao andar uns 4 passos ou mudar o zoom. Os pontos caem no mesmo lugar: o desenho é igual. */
const VISTA = { c: null, g: null, im: null, v: 0, q: 0, X: 0, Y: 0, q0: 0, t: 0, m: 128 };
function vistaPronta(c, M, q, k) {
  const V = VISTA,
    im = M.ground,
    v = im._gv | 0,
    para = V.q0 === q; // com o zoom mexendo não vale a pena guardar
  V.q0 = q;
  if (CELULAR || APPLE || q === k || !para || c.canvas.id !== 'cv') return false;
  const w = c.canvas.width,
    h = c.canvas.height,
    L = w + V.m * 2,
    A2 = h + V.m * 2,
    X = Math.round(camX * q),
    Y = Math.round(camY * q),
    agora = performance.now();
  if (
    V.im !== im ||
    V.v !== v ||
    V.q !== q ||
    V.c.width !== L ||
    V.c.height !== A2 ||
    X < V.X ||
    Y < V.Y ||
    X > V.X + V.m * 2 ||
    Y > V.Y + V.m * 2 ||
    agora - V.t > 3000
  ) {
    if (!V.c) {
      V.c = document.createElement('canvas');
      V.g = V.c.getContext('2d');
    }
    const g = V.g;
    if (V.c.width !== L || V.c.height !== A2) {
      V.c.width = L;
      V.c.height = A2;
    } else {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, L, A2);
    }
    Object.assign(V, { im, v, q, X: X - V.m, Y: Y - V.m, t: agora });
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'low';
    g.setTransform(q, 0, 0, q, -V.X, -V.Y);
    /* só o pedaço que aparece, com um ponto de sobra para a borda não mudar */
    const a = Math.max(0, Math.floor(V.X / q) - 1),
      b = Math.max(0, Math.floor(V.Y / q) - 1),
      l = Math.min(M.W * T, Math.ceil((V.X + L) / q) + 1) - a,
      u = Math.min(M.H * T, Math.ceil((V.Y + A2) / q) + 1) - b;
    if (l > 0 && u > 0) g.drawImage(im, a * k, b * k, l * k, u * k, a, b, l, u);
  }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.drawImage(V.c, X - V.X, Y - V.Y, w, h, 0, 0, w, h);
  c.restore();
  return true;
}
/* v = o chão desta vez saiu dos quadrados prontos, já com as camadas de "mais" (sombra do sol e poças) */
const CHAO_PRONTO = { v: false, mais: [] };
function drawGround(c, M) {
  if (M.ground) {
    CHAO_PRONTO.v = false;
    const W = M.W * T,
      H = M.H * T,
      sx = Math.max(0, Math.floor(camX)),
      sy = Math.max(0, Math.floor(camY)),
      sw = Math.min(W - sx, Math.ceil(vw) + 2),
      sh = Math.min(H - sy, Math.ceil(vh) + 2);
    if (sw > 0 && sh > 0) {
      const k = M.ground._k || 1;
      if (vistaPronta(c, M, zoom * dpr, k)) return;
      c.imageSmoothingEnabled = true;
      c.drawImage(M.ground, sx * k, sy * k, sw * k, sh * k, sx, sy, sw, sh);
      c.imageSmoothingEnabled = false;
    }
    return;
  }
  const cx0 = Math.max(0, Math.floor(camX / CPX)),
    cy0 = Math.max(0, Math.floor(camY / CPX)),
    cx1 = Math.min(Math.ceil(M.W / CHUNK) - 1, Math.floor((camX + vw) / CPX)),
    cy1 = Math.min(Math.ceil(M.H / CHUNK) - 1, Math.floor((camY + vh) / CPX));
  let built = 0,
    velho = null;
  /* só a primeira pintura do mapa (e o editor) monta bloco na hora; depois disso quem falta aparece
     borrado por um instante e é montado na folga do quadro, para andar não dar tranco (v121) */
  const lim = !M.chunks.size || (typeof CE !== 'undefined' && CE.on) || !M.mini ? 2 : 0,
    kk = chaoK(),
    q = zoom * dpr,
    ox = Math.round(camX * q),
    oy = Math.round(camY * q),
    L = [],
    F = [];
  const agora = performance.now();
  if (camX !== ULT.x || camY !== ULT.y) {
    if (Math.abs(camX - ULT.x) + Math.abs(camY - ULT.y) < 400) {
      ULT.dx = Math.sign(camX - ULT.x);
      ULT.dy = Math.sign(camY - ULT.y);
    }
    ULT.x = camX;
    ULT.y = camY;
    ULT.t = agora;
  }
  for (let cy = cy0; cy <= cy1; cy++)
    for (let cx = cx0; cx <= cx1; cx++) {
      const k = cx + ',' + cy,
        v = M.chunks.get(k);
      if (v) {
        if ((v._k !== kk || v._velho) && !chaoVem(M, cx, cy)) velho = velho || [cx, cy];
        L.push([v, cx, cy]);
      } else if (chaoVem(M, cx, cy)) F.push([cx, cy, 1]);
      else if (built++ < lim) L.push([chunkOf(M, cx, cy), cx, cy]);
      else F.push([cx, cy, 0]);
    }
  M._cheio = L.length === (cx1 - cx0 + 1) * (cy1 - cy0 + 1) || !!M.mini; // tudo coberto: não precisa limpar a tela antes
  const em = (cx, cy, ox, oy) => {
    const x = Math.round(cx * CPX * q) - ox,
      y = Math.round(cy * CPX * q) - oy;
    return [x, y, Math.round((cx + 1) * CPX * q) - ox - x, Math.round((cy + 1) * CPX * q) - oy - y];
  };
  const bloco = (g, im, cx, cy, ox, oy) =>
    im === M.mini
      ? g.drawImage(im, cx * CHUNK * 4, cy * CHUNK * 4, CHUNK * 4, CHUNK * 4, ...em(cx, cy, ox, oy))
      : g.drawImage(im, ...em(cx, cy, ox, oy));
  const B = L.concat(M.mini ? F.map(([cx, cy]) => [M.mini, cx, cy]) : []);
  /* v166, computador: tudo já no tamanho da tela, em quadrados prontos */
  CHAO_PRONTO.v = false;
  if (M._cheio && c.canvas.id === 'cv' && !(typeof CE !== 'undefined' && CE.on)) {
    const toca = ([, cx, cy], x0, y0, x1, y1) =>
      cx * CPX < x1 + 1 && (cx + 1) * CPX > x0 - 1 && cy * CPX < y1 + 1 && (cy + 1) * CPX > y0 - 1;
    CHAO_PRONTO.v = ladrilhos(c, q, [
      {
        marca: (...r) => {
          let v = 7;
          for (const b of B) if (toca(b, ...r)) v = (Math.imul(v, 31) + marca(b[0])) | 0;
          return v;
        },
        pinta: (g, X, Y, lado, q, ...r) => {
          g.imageSmoothingEnabled = true;
          g.imageSmoothingQuality = 'low';
          for (const b of B) if (toca(b, ...r)) bloco(g, ...b, X, Y);
        },
      },
      ...CHAO_PRONTO.mais,
    ]);
  }
  if (!CHAO_PRONTO.v) {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'low';
    for (const b of B) bloco(c, ...b, ox, oy);
    c.restore();
  }
  c.imageSmoothingEnabled = false;
  PEDE = { M, t: agora, velho, x0: cx0, y0: cy0, x1: cx1, y1: cy1, faltam: F.filter(f => !f[2]) };
  if (FOLGA_T < agora - 400) chaoFolga(agora + 3); // ninguém chamou a folga (tela fora do laço do jogo): trabalha aqui mesmo
}
/* ---------------------------------------------------------------------
   FOLGA DO QUADRO (v121) — montar chão é o que pesava ao andar. Agora nada
   é montado no meio do desenho: o laço do jogo chama chaoFolga no fim de
   cada quadro, com a hora em que o próximo começa, e o trabalho usa só o
   tempo que sobrou. Ordem: o que está na tela; a volta da tela, primeiro
   para o lado em que a pessoa anda; com a pessoa parada, o rascunho vira
   HD e o resto da cidade vai sendo guardado no aparelho.
   --------------------------------------------------------------------- */
const ULT = { x: 0, y: 0, t: 0, dx: 0, dy: 0 };
const BAKE = { M: null, kk: 0, L: null, de_novo: [], n: 0, ult: 0, pausa: 100 };
let PEDE = null,
  FOLGA_T = 0,
  SEM = 0;
const imagensProntas = () => (!PISO9.im || PISO9.ok) && Object.values(ESTIM).every(q => q.ok);
function bakeProx(M, q) {
  if (CELULAR || !chaoGuarda(M) || CHAOG.gravando > 1 || CHAOG.tem.size >= CHAOG.max - 4 || !imagensProntas())
    return null;
  const kk = chaoK();
  if (BAKE.M !== M || BAKE.kk !== kk) {
    const mx = Math.ceil(M.W / CHUNK),
      my = Math.ceil(M.H / CHUNK),
      mxc = (q.x0 + q.x1) / 2,
      myc = (q.y0 + q.y1) / 2,
      L = [];
    for (let cy = 0; cy < my; cy++) for (let cx = 0; cx < mx; cx++) L.push([cx, cy]);
    L.sort((a, b) => Math.hypot(b[0] - mxc, b[1] - myc) - Math.hypot(a[0] - mxc, a[1] - myc)); // o mais perto fica no fim
    Object.assign(BAKE, { M, kk, L, de_novo: [], n: 0 });
  }
  for (let i = 0; i < 12 && BAKE.L.length; i++) {
    const [cx, cy] = BAKE.L.pop();
    if (!M.chunks.has(cx + ',' + cy) && !CHAOG.tem.has(chaoChave(M, cx, cy))) return [cx, cy];
  }
  if (!BAKE.L.length && BAKE.de_novo.length && BAKE.n++ < 2) BAKE.L = BAKE.de_novo.splice(0);
  return null;
}
function chaoFolga(ate, calmo) {
  const agora = performance.now();
  FOLGA_T = agora;
  const q = PEDE;
  if (!q || q.M !== MAP || !q.M.chunks || agora - q.t > 300) return;
  const M = q.M,
    parado = agora - ULT.t > 350,
    rasc = !parado && chaoK() > 1 ? 1 : 0,
    tem = (x, y) => M.chunks.has(x + ',' + y);
  let alvo = null;
  const f = q.faltam.find(([x, y]) => !tem(x, y));
  if (f) alvo = [f[0], f[1], 0, rasc];
  else if (BLOCO && BLOCO.M === M && !BLOCO.disco) alvo = [BLOCO.cx ?? 0, BLOCO.cy ?? 0, BLOCO.pri || 0, BLOCO.kq];
  else if (q.velho && parado) alvo = [q.velho[0], q.velho[1], 1, 0];
  else {
    /* a volta da tela: uma fileira para cada lado, duas para onde a pessoa vai */
    const mx = Math.ceil(M.W / CHUNK) - 1,
      my = Math.ceil(M.H / CHUNK) - 1,
      ax = q.x0 - (ULT.dx < 0 && !parado ? 2 : 1),
      bx = q.x1 + (ULT.dx > 0 && !parado ? 2 : 1),
      ay = q.y0 - (ULT.dy < 0 && !parado ? 2 : 1),
      by = q.y1 + (ULT.dy > 0 && !parado ? 2 : 1);
    let melhor = 1e9;
    for (let cy = Math.max(0, ay); cy <= Math.min(my, by); cy++)
      for (let cx = Math.max(0, ax); cx <= Math.min(mx, bx); cx++) {
        if (tem(cx, cy)) continue;
        const fx = cx < q.x0 ? q.x0 - cx : cx > q.x1 ? cx - q.x1 : 0,
          fy = cy < q.y0 ? q.y0 - cy : cy > q.y1 ? cy - q.y1 : 0,
          frente = (fx && Math.sign(cx - q.x0) === ULT.dx) || (fy && Math.sign(cy - q.y0) === ULT.dy) ? 0 : 4,
          nota = Math.max(fx, fy) + frente;
        if (nota >= melhor) continue;
        if (chaoVem(M, cx, cy)) continue;
        melhor = nota;
        alvo = [cx, cy, 2, rasc];
      }
    if (!alvo) {
      const cheio = CELULAR ? 22 : 40;
      if (M.chunks.size > cheio)
        for (const k of M.chunks.keys()) {
          const [cx, cy] = k.split(',').map(Number);
          if (cx < ax - 1 || cx > bx + 1 || cy < ay - 1 || cy > by + 1) {
            const v = M.chunks.get(k);
            if (v && v.close) v.close();
            M.chunks.delete(k);
            if (M.chunks.size <= cheio - 8) break;
          }
        }
      if (BLOCO && BLOCO.M === M) calmo ? (alvo = [BLOCO.cx, BLOCO.cy, 3, 0, 1]) : $set_BLOCO(null);
      else if (calmo && agora - ULT.t > 4000 && agora - BAKE.ult > BAKE.pausa) {
        const b = bakeProx(M, q);
        if (b) alvo = [b[0], b[1], 3, 0, 1];
      }
    }
  }
  if (!alvo) return;
  /* sem folga neste quadro: o que está na tela ganha um passo assim mesmo; o resto espera, mas não para sempre */
  if (agora > ate - 0.6 && alvo[2] > 0 && ++SEM < (alvo[2] > 2 ? 12 : 3)) return;
  SEM = 0;
  if (alvo[4]) {
    /* guardar o resto da cidade não tem pressa nenhuma (v126): um passo de cada vez, com descanso entre eles.
       O descanso é 12 vezes o tempo que o passo levou (no mínimo 100 ms), então isso nunca passa de 8% do tempo
       e um passo pesado não puxa outro logo atrás */
    if (agora - BAKE.ult < BAKE.pausa) return;
    blocoAte(M, alvo[0], alvo[1], agora, alvo[2], alvo[3], alvo[4]);
    const gasto = performance.now() - agora;
    BAKE.ult = performance.now();
    BAKE.pausa = Math.max(100, gasto * 12);
    return;
  }
  blocoAte(M, alvo[0], alvo[1], Math.max(ate - 0.5, agora), alvo[2], alvo[3], alvo[4]);
}
/* v115: ao chegar numa cidade, pinta o chão atrás da tela "Viajando", para o jogo não engasgar pintando
   enquanto a pessoa já anda. O que aparece na tela vem primeiro e sempre; a volta dela só entra enquanto
   não passaram 0,8 s. "px, py" em quadros do mapa. */
const AQUECE = { on: 0 };
async function aquecerChao(M, px, py) {
  if (M.ground) return;
  const ini = performance.now(),
    mx = Math.ceil(M.W / CHUNK) - 1,
    my = Math.ceil(M.H / CHUNK) - 1,
    ax = Math.floor((px * T - vw / 2) / CPX),
    bx = Math.floor((px * T + vw / 2) / CPX),
    ay = Math.floor((py * T - vh / 2) / CPX),
    by = Math.floor((py * T + vh / 2) / CPX),
    faltam = [];
  for (let cy = Math.max(0, ay - 1); cy <= Math.min(my, by + 1); cy++)
    for (let cx = Math.max(0, ax - 1); cx <= Math.min(mx, bx + 1); cx++)
      faltam.push({ cx, cy, fora: cx < ax || cx > bx || cy < ay || cy > by ? 1 : 0 });
  faltam.sort((a, b) => a.fora - b.fora);
  faltam.length = Math.min(faltam.length, CELULAR ? 20 : 28); // o que cabe na memória
  /* v186: enquanto a tela de viagem cobre tudo, o jogo não desenha a cidade por trás dela. Isso levava mais tempo do que pintar o chão */
  AQUECE.on++;
  try {
    while (MAP === M) {
      const t = performance.now() - ini,
        L = faltam.filter(q => !M.chunks.has(q.cx + ',' + q.cy));
      if (!L.length || t > (L[0].fora ? 450 : 5000)) return;
      /* o que está guardado no aparelho abre tudo junto; o resto é pintado enquanto isso */
      let f = null;
      for (const q of L)
        if (
          !chaoVem(M, q.cx, q.cy, 12) &&
          !f &&
          (CHAOG.abrindo.has(M.id + q.cx + ',' + q.cy) || !chaoTem(M, q.cx, q.cy))
        )
          f = q;
      if (f && (!f.fora || f === L[0] || t < 450)) {
        /* aparelho fraco: depois de meio segundo e pouco entra com o resto em rascunho, que vira HD logo em seguida */
        blocoAte(M, f.cx, f.cy, performance.now() + 120, 0, t > 600 && chaoK() > 1 ? 1 : 0);
      }
      await new Promise(r => setTimeout(r, f ? 0 : 4));
    }
  } finally {
    AQUECE.on--;
  }
}
/* solta a memória do chão da cidade que ficou para trás */
function soltaChao(M) {
  if (M && VISTA.im === M.ground) VISTA.im = null;
  /* andar de dungeon: o chão é uma imagem só, de uns 30 MB. Sem soltar, subir andares empilhava uma em cima da outra (v144) */
  if (M && M.kind === 'dungeon' && !M.torre && !M.raide)
    for (const k of ['ground', '_limpo'])
      if (M[k] && M[k].getContext && !M._presa) {
        M[k].width = M[k].height = 0;
        M[k] = null;
      }
  if (!M || !M.chunks) return;
  for (const c of M.chunks.values())
    if (c.close) c.close();
    else c.width = c.height = 0;
  M.chunks.clear();
}
/* pula > 0: as obras do mapa ainda vão mexer nele e refazem o minimapa no fim */
const MINI = { pula: 0 };
/* minimapa: 4 px por quadro */
function buildCityMini(M) {
  const c = M.mini || document.createElement('canvas');
  c.width = M.W * 4;
  c.height = M.H * 4;
  const g = c.getContext('2d'),
    d = M.def;
  g.fillStyle = '#050608';
  g.fillRect(0, 0, c.width, c.height);
  if (d.base) g.drawImage(A.cityMini, d.ox * 4, d.oy * 4);
  /* quadros iguais lado a lado saem de uma vez só: eram 48 mil retângulos por cidade */
  for (let y = 0; y < M.H; y++)
    for (let x = 0; x < M.W;) {
      const f = floorAt(M, x, y),
        x0 = x++;
      while (x < M.W && floorAt(M, x, y) === f) x++;
      if (f) {
        g.fillStyle = f.c;
        g.fillRect(x0 * 4, y * 4, (x - x0) * 4, 4);
      }
    }
  estMini(g, M);
  g.globalAlpha = 0.55;
  for (const o of M.objs) {
    const b = objBox(o);
    if (b.h > 90) {
      g.fillStyle =
        /house|temple|tent|stall|x:cas|x:sobrado|x:cabana|x:celeiro|x:capela|x:torre|x:moinho|x:ferraria|x:muro/.test(
          o.s,
        )
          ? '#6b3a2a'
          : '#1d3a1a';
      g.fillRect(b.x / 8, (b.y + b.h * 0.4) / 8, b.w / 8, (b.h * 0.6) / 8);
    }
  }
  g.globalAlpha = 1;
  M.mini = c;
  return c;
}
/* =====================================================================
   CHÃO GUARDADO (v110) — montar um bloco de chão dá trabalho e era o que
   travava ao andar pela cidade. Agora cada bloco pronto fica guardado no
   aparelho: na próxima vez ele só é aberto, fora do laço do jogo.
   A chave leva um resumo do pedaço do mapa. Se o chão mudar no editor, se
   a estação virar ou se mudar o jeito de pintar, o bloco é montado de novo.
   ===================================================================== */
/* no computador cabem as três cidades inteiras; no celular, menos */
/* v186: só muda quando muda alguma coisa que pinta o chão (vite.config.mjs). Com o número da versão, cada atualização do jogo jogava
   fora todo o chão guardado, e a cidade inteira era pintada de novo */
const CHAO_V = typeof __CHAO__ === 'string' ? __CHAO__ : APPV;
const CHAOG = { db: null, tem: new Set(), abrindo: new Map(), fila: [], gravando: 0, max: CELULAR ? 260 : 640 };
(function () {
  let abre;
  try {
    abre = indexedDB.open('aldor-chao', 1);
  } catch (e) {
    return;
  }
  abre.onupgradeneeded = () => abre.result.createObjectStore('b');
  abre.onsuccess = () => {
    const db = abre.result;
    const loja = db.transaction('b', 'readwrite').objectStore('b');
    const chaves = loja.getAllKeys();
    chaves.onsuccess = () => {
      const versao = `${CHAO_V}|`;
      const boas = [];
      for (const k of chaves.result) {
        if (String(k).startsWith(versao)) boas.push(k);
        else loja.delete(k);
      }
      /* passou do limite: solta uma parte */
      while (boas.length > CHAOG.max) loja.delete(boas.shift());
      CHAOG.tem = new Set(boas);
      CHAOG.db = db;
    };
  };
  abre.onerror = e => e.preventDefault();
})();
/* resumo dos pisos e estradas do bloco, com a beirada dos vizinhos */
function chaoChave(M, cx, cy, kk = chaoK()) {
  let h = 2166136261;
  const soma = v => (h = Math.imul(h ^ v, 16777619));
  const x0 = cx * CHUNK - 2;
  const y0 = cy * CHUNK - 2;
  const lado = CHUNK + 4;
  for (let y = y0; y < y0 + lado; y++) {
    for (let x = x0; x < x0 + lado; x++) {
      const fora = x < 0 || y < 0 || x >= M.W || y >= M.H;
      soma(fora ? 255 : M.fl[y * M.W + x]);
      if (fora || !M.es) continue;
      for (const i of [0, 1, M.W * 2, M.W * 2 + 1]) soma(M.es[y * 2 * M.W * 2 + x * 2 + i]);
    }
  }
  const estacao = typeof estDe === 'function' ? estDe(M) || '' : '';
  return `${CHAO_V}|${M.id}|${estacao}|${kk}|${cx},${cy}|${(h >>> 0).toString(36)}`;
}
const chaoGuarda = M => !!(CHAOG.db && M && M.id && M.fl && M.def && !(typeof CE !== 'undefined' && CE.on));
/* todas as imagens do piso já chegaram? Sem isso o bloco ainda vai ser refeito */
const chaoCompleto = c => !c._falta && !c._velho && (!PISO9.im || PISO9.ok) && Object.values(ESTIM).every(q => q.ok);
const chaoTem = (M, cx, cy) => chaoGuarda(M) && CHAOG.tem.has(chaoChave(M, cx, cy));
/* true = o bloco está guardado e já vem; quem chamou não precisa montar */
function chaoVem(M, cx, cy, max = 6) {
  if (!chaoGuarda(M)) return false;
  const pos = cx + ',' + cy;
  const id = M.id + pos;
  const vindo = CHAOG.abrindo.get(id);
  if (vindo) return vindo.M === M && performance.now() - vindo.t < 900;
  const kk = chaoK(),
    k = chaoChave(M, cx, cy, kk);
  if (!CHAOG.tem.has(k) || CHAOG.abrindo.size >= max) return false;
  const pedido = { M, t: performance.now() };
  CHAOG.abrindo.set(id, pedido);
  const fim = () => CHAOG.abrindo.get(id) === pedido && CHAOG.abrindo.delete(id);
  const falhou = () => {
    CHAOG.tem.delete(k);
    fim();
  };
  try {
    const q = CHAOG.db.transaction('b').objectStore('b').get(k);
    q.onerror = falhou;
    q.onsuccess = () => {
      if (!q.result) return falhou();
      createImageBitmap(new Blob([q.result.d], { type: q.result.t })).then(im => {
        fim();
        /* v155: guardado com outra nitidez (a qualidade mudou no meio da montagem). Antes ele era aberto e copiado de
           novo em todo quadro, para sempre: no celular isso derrubava o jogo para 15 FPS. Agora sai do aparelho */
        if (q.result.k !== chaoK()) {
          im.close();
          if (chaoK() !== kk) return;
          CHAOG.tem.delete(k);
          CHAOG.db.transaction('b', 'readwrite').objectStore('b').delete(k);
          return;
        }
        const atual = M.chunks.get(pos);
        if ((atual && !atual._velho && atual._k === chaoK()) || k !== chaoChave(M, cx, cy)) return im.close();
        im._k = q.result.k;
        M.chunks.set(pos, im);
      }, falhou);
    };
  } catch (e) {
    falhou();
    return false;
  }
  return true;
}
/* guarda um bloco recém-montado, um de cada vez, sem segurar o jogo */
function chaoSalva(M, cx, cy, c) {
  if (!chaoGuarda(M) || !c || !c.toBlob || !chaoCompleto(c) || CHAOG.gravando > 2 || CHAOG.tem.size >= CHAOG.max)
    return;
  const escala = c._k,
    k = chaoChave(M, cx, cy, escala); // a nitidez do próprio bloco, e não a de agora: ela pode ter mudado no meio
  if (CHAOG.tem.has(k)) return;
  CHAOG.gravando++;
  const grava = blob => {
    const t = blob && blob.type;
    if (!t) return CHAOG.gravando--;
    blob
      .arrayBuffer()
      .then(d => {
        const loja = CHAOG.db.transaction('b', 'readwrite').objectStore('b');
        const q = loja.put({ d, t, k: escala }, k);
        q.onsuccess = () => {
          CHAOG.tem.add(k);
          CHAOG.gravando--;
        };
        q.onerror = e => {
          e.preventDefault();
          CHAOG.max = 0;
          CHAOG.gravando--;
        };
      })
      .catch(() => CHAOG.gravando--);
  };
  /* o Safari não grava WebP: lá vai JPEG, que o chão não tem parte transparente */
  c.toBlob(grava, APPLE ? 'image/jpeg' : 'image/webp', 0.93);
}

export {
  CHAO_PRONTO,
  pisoIm,
  chaoFolga,
  aquecerChao,
  AQUECE,
  MINI,
  soltaChao,
  dirtyTiles,
  CHUNK,
  tex,
  FLOOR_LIST,
  vruido,
  texPiso,
  texXY,
  chaoK,
  hasBase,
  GRAMAS,
  floorAt,
  CPU9,
  voidAt,
  buildCityMini,
  CPX,
  telaChao,
  _tc,
  _tg,
  edgeMasks,
  drawGround,
  BLOCO,
  blocoPassos,
};
export function $set_floorAt(v) {
  return (floorAt = v);
}
export function $set_BLOCO(v) {
  return (BLOCO = v);
}
export function $set_blocoPassos(v) {
  return (blocoPassos = v);
}
export function $set_drawGround(v) {
  return (drawGround = v);
}
export function $set_buildCityMini(v) {
  return (buildCityMini = v);
}
