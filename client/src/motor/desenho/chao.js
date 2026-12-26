import './objetos.js'; // ordem de carga
import { T, clamp } from '../../core/util.js';
import { APPV } from '../../servicos/nuvem.js';
import { FLOORS } from '../../dados/pisos.js';
import { A, camY, camX, dpr, zoom, vh, vw, MAP, now } from '../../core/estado.js';
import { APPLE, CELULAR } from './carimbos.js';
import { objBox } from './objetos.js';
import { ESTIM, estMini, estradaPassos } from './estradas.js';
import { GFX } from './quadro.js';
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
function blocoAosPoucos(M, cx, cy, ms) {
  const k = cx + ',' + cy;
  if (BLOCO && BLOCO.M !== M) BLOCO = null;
  if (!BLOCO) BLOCO = { M, k, g: blocoPassos(M, cx, cy) };
  const t = performance.now();
  do {
    const r = BLOCO.g.next();
    if (r.done) {
      M.chunks.set(BLOCO.k, prontoChao(r.value));
      BLOCO = null;
      return;
    }
  } while (performance.now() - t < ms);
}
function* blocoPassos(M, cx, cy) {
  const [c, g] = telaChao(CPX, CPX, chaoK(), 1),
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
  yield* tomChao(g, M, x0, y0);
  yield;
  tufosChao(g, M, x0, y0);
  yield;
  yield* estradaPassos(g, M, x0, y0, CHUNK, c._k);
  c._pos = [M, cx, cy];
  return c;
}
/* manchas grandes de luz e cor, para o piso repetido não parecer um azulejo */
const vruido = (x, y) => {
  const h = (a, b) => {
      let n = (a * 374761393 + b * 668265263) | 0;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    },
    i = Math.floor(x),
    j = Math.floor(y);
  let f = x - i,
    g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g;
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
function tufosChao(g, M, x0, y0) {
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
  for (const [x, y, i] of L)
    g.drawImage(A.tufos, i * 28 * k, 0, 28 * k, 24 * k, Math.round(x) - 14, Math.round(y) - 21, 28, 24);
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
function drawGround(c, M) {
  if (M.ground) {
    const W = M.W * T,
      H = M.H * T,
      sx = Math.max(0, Math.floor(camX)),
      sy = Math.max(0, Math.floor(camY)),
      sw = Math.min(W - sx, Math.ceil(vw) + 2),
      sh = Math.min(H - sy, Math.ceil(vh) + 2);
    if (sw > 0 && sh > 0) {
      const k = M.ground._k || 1;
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
  const lim = M.chunks.size ? 1 : 2,
    kk = chaoK(),
    q = zoom * dpr,
    ox = Math.round(camX * q),
    oy = Math.round(camY * q),
    L = [];
  for (let cy = cy0; cy <= cy1; cy++)
    for (let cx = cx0; cx <= cx1; cx++) {
      const k = cx + ',' + cy,
        v = M.chunks.get(k);
      if (v && (v._k !== kk || v._velho)) {
        if (!chaoVem(M, cx, cy)) velho = velho || [cx, cy];
      } else if (!v && (chaoVem(M, cx, cy) || built++ >= lim)) continue; // poucos blocos novos por quadro
      L.push([chunkOf(M, cx, cy), cx, cy]);
    }
  M._cheio = L.length === (cx1 - cx0 + 1) * (cy1 - cy0 + 1); // tudo coberto: não precisa limpar a tela antes
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'low';
  for (const [im, cx, cy] of L) {
    const x = Math.round(cx * CPX * q) - ox,
      y = Math.round(cy * CPX * q) - oy;
    c.drawImage(im, x, y, Math.round((cx + 1) * CPX * q) - ox - x, Math.round((cy + 1) * CPX * q) - oy - y);
  }
  c.restore();
  c.imageSmoothingEnabled = false;
  if (!built && (velho || BLOCO)) blocoAosPoucos(M, ...(velho || [0, 0]), 4);
  else adianta(M, cx0 - 1, cy0 - 1, cx1 + 1, cy1 + 1, built);
}
/* prepara os blocos vizinhos aos poucos, antes de aparecerem na tela (nada de travadinha ao andar) e solta os distantes */
let adiN = 0;
function adianta(M, x0, y0, x1, y1, built) {
  if (built || (++adiN & 1 && CELULAR)) return;
  const mx = Math.ceil(M.W / CHUNK) - 1,
    my = Math.ceil(M.H / CHUNK) - 1;
  for (let cy = Math.max(0, y0); cy <= Math.min(my, y1); cy++)
    for (let cx = Math.max(0, x0); cx <= Math.min(mx, x1); cx++)
      if (!M.chunks.has(cx + ',' + cy) && !chaoVem(M, cx, cy)) {
        blocoAosPoucos(M, cx, cy, 3);
        return;
      }
  const cheio = CELULAR ? 22 : 30;
  if (M.chunks.size > cheio)
    for (const k of M.chunks.keys()) {
      const [cx, cy] = k.split(',').map(Number);
      if (cx < x0 - 1 || cx > x1 + 1 || cy < y0 - 1 || cy > y1 + 1) {
        M.chunks.delete(k);
        if (M.chunks.size <= cheio - 8) break;
      }
    }
}
/* v115: ao chegar numa cidade, pinta o chão atrás da tela "Viajando", para o jogo não engasgar pintando
   enquanto a pessoa já anda. O que aparece na tela vem primeiro e sempre; a volta dela só entra enquanto
   não passaram 0,8 s. "px, py" em quadros do mapa. */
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
  while (MAP === M) {
    const f = faltam.find(q => !M.chunks.has(q.cx + ',' + q.cy)),
      t = performance.now() - ini;
    if (!f || t > (f.fora ? 800 : 5000)) return;
    if (!chaoVem(M, f.cx, f.cy)) blocoAosPoucos(M, f.cx, f.cy, 80);
    await new Promise(r => setTimeout(r, 0));
  }
}
/* solta a memória do chão da cidade que ficou para trás */
function soltaChao(M) {
  if (!M || !M.chunks) return;
  for (const c of M.chunks.values())
    if (c.close) c.close();
    else c.width = c.height = 0;
  M.chunks.clear();
}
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
  for (let y = 0; y < M.H; y++)
    for (let x = 0; x < M.W; x++) {
      const f = floorAt(M, x, y);
      if (f) {
        g.fillStyle = f.c;
        g.fillRect(x * 4, y * 4, 4, 4);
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
   a estação virar ou se sair versão nova, o bloco é montado de novo.
   ===================================================================== */
const CHAOG = { db: null, tem: new Set(), abrindo: new Map(), fila: [], gravando: 0, max: 260 };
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
      const versao = `${APPV}|`;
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
  return `${APPV}|${M.id}|${estacao}|${kk}|${cx},${cy}|${(h >>> 0).toString(36)}`;
}
const chaoGuarda = M => !!(CHAOG.db && M && M.id && M.fl && M.def && !(typeof CE !== 'undefined' && CE.on));
/* todas as imagens do piso já chegaram? Sem isso o bloco ainda vai ser refeito */
const chaoCompleto = c => !c._falta && !c._velho && (!PISO9.im || PISO9.ok) && Object.values(ESTIM).every(q => q.ok);
/* true = o bloco está guardado e já vem; quem chamou não precisa montar */
function chaoVem(M, cx, cy) {
  if (!chaoGuarda(M)) return false;
  const pos = cx + ',' + cy;
  const id = M.id + pos;
  const vindo = CHAOG.abrindo.get(id);
  if (vindo) return vindo.M === M && performance.now() - vindo.t < 900;
  const k = chaoChave(M, cx, cy);
  if (!CHAOG.tem.has(k) || CHAOG.abrindo.size >= 6) return false;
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
  const k = chaoChave(M, cx, cy);
  if (CHAOG.tem.has(k)) return;
  const escala = c._k;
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
  c.toBlob(grava, APPLE ? 'image/jpeg' : 'image/webp', 0.95);
}

export {
  aquecerChao,
  soltaChao,
  dirtyTiles,
  CHUNK,
  tex,
  FLOOR_LIST,
  vruido,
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
  texPiso,
  texXY,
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
