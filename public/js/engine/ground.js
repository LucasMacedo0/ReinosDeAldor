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
      const n = floorAt(M, tx + dx, ty + dy); if (!n || n === f || n.hard || (f && f.hard)) return;
      if ((n.pr ?? 5) <= mePr) return;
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
  return c;
}
function chunkOf(M, cx, cy) { const k = cx + ',' + cy; let c = M.chunks.get(k); if (!c) { c = buildChunk(M, cx, cy); M.chunks.set(k, c) } return c }
function dirtyTiles(M, tiles) { for (const [x, y] of tiles) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) M.chunks.delete(Math.floor((x + dx) / CHUNK) + ',' + Math.floor((y + dy) / CHUNK)) }
function drawGround(c, M) {
  if (M.ground) { const W = M.W * T, H = M.H * T, sx = Math.max(0, Math.floor(camX)), sy = Math.max(0, Math.floor(camY)), sw = Math.min(W - sx, Math.ceil(vw) + 2), sh = Math.min(H - sy, Math.ceil(vh) + 2); if (sw > 0 && sh > 0) c.drawImage(M.ground, sx, sy, sw, sh, sx, sy, sw, sh); return }
  const cx0 = Math.max(0, Math.floor(camX / CPX)), cy0 = Math.max(0, Math.floor(camY / CPX)), cx1 = Math.min(Math.ceil(M.W / CHUNK) - 1, Math.floor((camX + vw) / CPX)), cy1 = Math.min(Math.ceil(M.H / CHUNK) - 1, Math.floor((camY + vh) / CPX));
  let built = 0;
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const k = cx + ',' + cy; if (!M.chunks.has(k) && built++ > 3) continue;   // no máximo 4 blocos novos por quadro
    c.drawImage(chunkOf(M, cx, cy), cx * CPX, cy * CPX);
  }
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
