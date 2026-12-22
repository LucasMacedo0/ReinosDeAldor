/* =====================================================================
   CHÃO DAS CIDADES — desenha o piso em blocos de 16×16 quadros.
   Junta a imagem pronta da cidade (quando existe) com os pisos pintados
   no editor, e faz transições suaves entre pisos diferentes.
   ===================================================================== */
const CHUNK = 16, CPX = CHUNK * T;
const EDGE_MASKS = [];          // [direção][variação] → canvas 32×32 com alfa
function edgeMasks() {
  if (EDGE_MASKS.length) return EDGE_MASKS;
  for (let d = 0; d < 4; d++) {   // 0 = vem de cima, 1 = de baixo, 2 = da esquerda, 3 = da direita
    EDGE_MASKS[d] = [];
    for (let v = 0; v < 6; v++) {
      const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'), im = g.createImageData(T, T);
      const ph = v * 1.7 + d * 3.1;
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const along = d < 2 ? x : y, dist = d === 0 ? y : d === 1 ? T - 1 - y : d === 2 ? x : T - 1 - x;
        const wob = Math.sin(along * .45 + ph) * 3 + Math.sin(along * 1.3 + ph * 2) * 1.6 + 9;
        const a = clamp(1 - (dist - wob + 4) / 8, 0, 1);
        im.data[(y * T + x) * 4 + 3] = Math.round(a * a * (3 - 2 * a) * 255);
      }
      g.putImageData(im, 0, 0); EDGE_MASKS[d].push(c);
    }
  }
  return EDGE_MASKS;
}
const _tc = document.createElement('canvas'); _tc.width = _tc.height = T; const _tg = _tc.getContext('2d');

/* piso de um quadro (null = sem piso) */
function floorAt(M, x, y) { if (x < 0 || y < 0 || x >= M.W || y >= M.H) return null; return M.fl[y * M.W + x] ? FLOOR_LIST[M.fl[y * M.W + x] - 1] : null }
function hasBase(M, x, y) { const d = M.def; if (!d.base) return false; const bx = x - d.ox, by = y - d.oy; return bx >= 0 && by >= 0 && bx < A.city.W && by < A.city.H }
function voidAt(M, x, y) { return x < 0 || y < 0 || x >= M.W || y >= M.H || (!M.fl[y * M.W + x] && !hasBase(M, x, y)) }
const FLOOR_LIST = Object.values(FLOORS).sort((a, b) => a.i - b.i);
function texXY(f, px, py) { return [(f.i % 8) * 256 + (((px % 256) + 256) % 256), Math.floor(f.i / 8) * 256 + (((py % 256) + 256) % 256)] }

function buildChunk(M, cx, cy) {
  const c = document.createElement('canvas'); c.width = c.height = CPX; const g = c.getContext('2d'), masks = edgeMasks(), d = M.def;
  g.fillStyle = '#050608'; g.fillRect(0, 0, CPX, CPX);
  const x0 = cx * CHUNK, y0 = cy * CHUNK;
  if (d.base) {   // imagem pronta (Vila Aurora)
    const sx = (x0 - d.ox) * T, sy = (y0 - d.oy) * T, im = A.cityImg;
    const ix = Math.max(0, sx), iy = Math.max(0, sy), ex = Math.min(im.width, sx + CPX), ey = Math.min(im.height, sy + CPX);
    if (ex > ix && ey > iy) g.drawImage(im, ix, iy, ex - ix, ey - iy, ix - sx, iy - sy, ex - ix, ey - iy);
  }
  for (let ty = y0; ty < y0 + CHUNK; ty++) for (let tx = x0; tx < x0 + CHUNK; tx++) {
    if (tx >= M.W || ty >= M.H) continue;
    const f = floorAt(M, tx, ty), px = tx * T, py = ty * T, lx = px - x0 * T, ly = py - y0 * T;
    if (f) { const [u, v] = texXY(f, px, py); g.drawImage(A.floors, u, v, T, T, lx, ly, T, T) }
    if (voidAt(M, tx, ty)) continue;
    const mePr = f ? (f.hard ? 99 : f.pr ?? 5) : 0;
    // transições: o vizinho de prioridade maior invade a borda deste quadro
    [[0, -1, 0], [0, 1, 1], [-1, 0, 2], [1, 0, 3]].forEach(([dx, dy, dir]) => {
      const n = floorAt(M, tx + dx, ty + dy); if (!n || n === f || n.hard) return; const gasta = f && f.hard && /^(laje|calc|pedra)/.test(f.id) && !n.agua && !n.blk;   // a grama entra um pouco nas pedras: beirada gasta, sem degrau reto
      if (f && f.hard && !gasta) return; if (!gasta && (n.pr ?? 5) <= mePr) return;
      const [u, v] = texXY(n, px, py); _tg.globalCompositeOperation = 'source-over'; _tg.clearRect(0, 0, T, T); _tg.drawImage(A.floors, u, v, T, T, 0, 0, T, T);
      _tg.globalCompositeOperation = 'destination-in'; _tg.drawImage(masks[dir][(tx * 7 + ty * 13) % 6], 0, 0); g.drawImage(_tc, lx, ly);
      if (f && f.agua) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .18; g.drawImage(_tc, lx, ly); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
    });
    _tg.globalCompositeOperation = 'source-over';
    // pisos construídos: borda com sombra
    if (f && f.hard) {
      const out = (dx, dy) => { const n = floorAt(M, tx + dx, ty + dy); return n !== f && !(n && n.hard && n === f) };
      g.fillStyle = 'rgba(0,0,0,.35)'; if (out(0, 1)) g.fillRect(lx, ly + T - 2, T, 2); if (out(1, 0)) g.fillRect(lx + T - 2, ly, 2, T);
      g.fillStyle = 'rgba(255,255,255,.10)'; if (out(0, -1)) g.fillRect(lx, ly, T, 1); if (out(-1, 0)) g.fillRect(lx, ly, 1, T);
    }
    // água: sombra na margem
    if (f && f.agua) { const land = (dx, dy) => { const n = floorAt(M, tx + dx, ty + dy); return !voidAt(M, tx + dx, ty + dy) && (!n || !n.agua) }; if (land(0, -1)) { const gr = g.createLinearGradient(0, ly, 0, ly + 10); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(lx, ly, T, 10) } }
    // borda do mundo (vazio)
    for (const [dx, dy, gx, gy, gw, gh] of [[0, 1, 0, T - 8, T, 8], [0, -1, 0, 0, T, 6], [-1, 0, 0, 0, 6, T], [1, 0, T - 6, 0, 6, T]]) {
      if (!voidAt(M, tx + dx, ty + dy)) continue; const gr = dy ? g.createLinearGradient(0, ly + gy + (dy > 0 ? 0 : gh), 0, ly + gy + (dy > 0 ? gh : 0)) : g.createLinearGradient(lx + gx + (dx > 0 ? 0 : gw), 0, lx + gx + (dx > 0 ? gw : 0), 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = gr; g.fillRect(lx + gx, ly + gy, gw, gh);
    }
  }
  tomChao(g, M, x0, y0); tufosChao(g, M, x0, y0);
  return c;
}
/* manchas grandes de luz e cor, para o piso repetido não parecer um azulejo */
const vruido = (x, y) => { const h = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295 }, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g };
function tomChao(g, M, x0, y0) {
  if (!M.fl.some(v => v)) return; const n = 66, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const wx = x0 * T + (i - 1) * 8, wy = y0 * T + (j - 1) * 8, k = vruido(wx / 230, wy / 230) * .55 + vruido(wx / 90 + 40, wy / 90) * .3 + vruido(wx / 34, wy / 34 + 9) * .15, q = clamp((k - .28) / .4, 0, 1), o = (j * n + i) * 4, tem = floorAt(M, Math.floor(wx / T), Math.floor(wy / T)); im.data[o] = tem ? 188 + 67 * q : 255; im.data[o + 1] = tem ? 200 + 55 * q : 255; im.data[o + 2] = tem ? 206 + 30 * q : 255; im.data[o + 3] = 255 }
  x.putImageData(im, 0, 0); g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingEnabled = true; g.drawImage(c, -8, -8, n * 8, n * 8); g.restore();
}
/* capim nas beiradas dos caminhos e espalhado pela grama */
const GRAMAS = { grama: 0, flores: 0, floresta: 0, grama_seca: 1, neve: 2 };
function tufosChao(g, M, x0, y0) {
  if (!A.tufos) return; const h = (a, b, s) => vruido(a * 7.31 + s * 13.7 + .5, b * 5.17 + s * 3.9 + .5), L = [];
  for (let ty = y0 - 1; ty <= y0 + CHUNK; ty++) for (let tx = x0 - 1; tx <= x0 + CHUNK; tx++) {
    const f = floorAt(M, tx, ty); if (!f || !(f.id in GRAMAS)) continue; const k = GRAMAS[f.id], i0 = k === 0 ? 0 : k === 1 ? 16 : 20, ni = k === 0 ? 16 : 4, px = (tx - x0) * T, py = (ty - y0) * T;
    const put = (x, y, s) => L.push([px + x, py + y, i0 + Math.floor(h(tx, ty, s + 5) * ni * .999)]);
    if (k < 2 && h(tx, ty, 1) > .62) put(h(tx, ty, 2) * T, h(tx, ty, 3) * T, 1);
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const n = floorAt(M, tx + dx, ty + dy); if (!n || n.id in GRAMAS || !(n.hard || n.id === 'terra' || n.id === 'cascalho')) continue; for (let q = 0; q < (n.hard ? 3 : 1); q++) { const a = (q + h(tx + dx, ty + dy, q + 7)) * T / (n.hard ? 3 : 1); if (h(tx, ty, q + 20 + dx * 3 + dy) < .3) continue; dy ? put(a, dy < 0 ? 5 : T + 3, q) : put(dx < 0 ? 1 : T - 1, a, q) } }
  }
  L.sort((a, b) => a[1] - b[1]); for (const [x, y, i] of L) g.drawImage(A.tufos, i * 28, 0, 28, 24, Math.round(x) - 14, Math.round(y) - 21, 28, 24);
}
function chunkOf(M, cx, cy) { const k = cx + ',' + cy; let c = M.chunks.get(k); if (!c) { c = buildChunk(M, cx, cy); M.chunks.set(k, c) } return c }
function dirtyTiles(M, tiles) { for (const [x, y] of tiles) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) M.chunks.delete(Math.floor((x + dx) / CHUNK) + ',' + Math.floor((y + dy) / CHUNK)) }
function drawGround(c, M) {
  if (M.ground) { const W = M.W * T, H = M.H * T, sx = Math.max(0, Math.floor(camX)), sy = Math.max(0, Math.floor(camY)), sw = Math.min(W - sx, Math.ceil(vw) + 2), sh = Math.min(H - sy, Math.ceil(vh) + 2); if (sw > 0 && sh > 0) c.drawImage(M.ground, sx, sy, sw, sh, sx, sy, sw, sh); return }
  const cx0 = Math.max(0, Math.floor(camX / CPX)), cy0 = Math.max(0, Math.floor(camY / CPX)), cx1 = Math.min(Math.ceil(M.W / CHUNK) - 1, Math.floor((camX + vw) / CPX)), cy1 = Math.min(Math.ceil(M.H / CHUNK) - 1, Math.floor((camY + vh) / CPX));
  let built = 0; const lim = M.chunks.size ? 1 : 4;
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const k = cx + ',' + cy; if (!M.chunks.has(k) && built++ >= Math.max(lim, 1) + 1) continue;   // poucos blocos novos por quadro
    c.drawImage(chunkOf(M, cx, cy), cx * CPX, cy * CPX);
  }
  adianta(M, cx0 - 1, cy0 - 1, cx1 + 1, cy1 + 1, built);
}
/* prepara os blocos vizinhos aos poucos, antes de aparecerem na tela (nada de travadinha ao andar) e solta os distantes */
let adiN = 0;
function adianta(M, x0, y0, x1, y1, built) {
  if (built || ++adiN % 6) return; const mx = Math.ceil(M.W / CHUNK) - 1, my = Math.ceil(M.H / CHUNK) - 1;
  for (let cy = Math.max(0, y0); cy <= Math.min(my, y1); cy++) for (let cx = Math.max(0, x0); cx <= Math.min(mx, x1); cx++) if (!M.chunks.has(cx + ',' + cy)) { chunkOf(M, cx, cy); return }
  if (M.chunks.size > 48) for (const k of M.chunks.keys()) { const [cx, cy] = k.split(',').map(Number); if (cx < x0 - 1 || cx > x1 + 1 || cy < y0 - 1 || cy > y1 + 1) { M.chunks.delete(k); if (M.chunks.size <= 40) break } }
}
/* minimapa: 4 px por quadro */
function buildCityMini(M) {
  const c = M.mini || document.createElement('canvas'); c.width = M.W * 4; c.height = M.H * 4; const g = c.getContext('2d'), d = M.def;
  g.fillStyle = '#050608'; g.fillRect(0, 0, c.width, c.height);
  if (d.base) g.drawImage(A.cityMini, d.ox * 4, d.oy * 4);
  for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) { const f = floorAt(M, x, y); if (f) { g.fillStyle = f.c; g.fillRect(x * 4, y * 4, 4, 4) } }
  g.globalAlpha = .55; for (const o of M.objs) { const b = objBox(o); if (b.h > 90) { g.fillStyle = /house|temple|tent|stall/.test(o.s) ? '#6b3a2a' : '#1d3a1a'; g.fillRect(b.x / 8, (b.y + b.h * .4) / 8, b.w / 8, b.h * .6 / 8) } } g.globalAlpha = 1;
  M.mini = c; return c;
}
