import './chao.js'; // ordem de carga
import { T } from '../../core/util.js';
import { FLOORS } from '../../dados/pisos.js';
import { ESTRADA_LIST, ESTRADAS, ESTRADA_CH } from '../../dados/estradas.js';
import { A } from '../../core/estado.js';
import { dirtyTiles, CHUNK, tex, FLOOR_LIST, vruido, chaoK, hasBase, GRAMAS, floorAt, CPU9 } from './chao.js';
/* =====================================================================
   ESTRADAS NATURAIS (v35) — uma camada própria, por cima do piso.
   · M.es guarda o estilo em meios-quadros (16 unidades): 0 = sem estrada.
   · Cada pedra existe inteira ou não existe: a beirada fica gasta, nunca reta.
   · Os estilos ficam em js/data/estradas.js; as imagens em assets/estrada/.
   · No arquivo da cidade: "estrada" = linhas compactas ("12.5A" = 12 vazios
     e 5 do estilo A). A Vila Aurora antiga ganha as ruas de sempre, só que
     agora dá para apagar, trocar e refazer no editor.
   ===================================================================== */
function estDec(L, W, H) {
  const w = W * 2,
    a = new Uint8Array(w * H * 2);
  (L || []).forEach((r, y) => {
    if (y >= H * 2) return;
    let x = 0;
    for (const m of String(r).matchAll(/(\d*)([A-Za-z.])/g)) {
      const n = m[1] ? +m[1] : 1,
        e = ESTRADA_CH[m[2]],
        v = e ? e.i + 1 : 0;
      for (let k = 0; k < n && x < w; k++) a[y * w + x++] = v;
    }
  });
  return a;
}
function estEnc(a, W, H) {
  const w = W * 2,
    L = [];
  for (let y = 0; y < H * 2; y++) {
    let r = '',
      x = 0;
    while (x < w) {
      const v = a[y * w + x];
      let n = 1;
      while (x + n < w && a[y * w + x + n] === v) n++;
      if (!(v === 0 && x + n >= w)) r += (n > 1 ? n : '') + (v ? ESTRADA_LIST[v - 1].ch : '.');
      x += n;
    }
    L.push(r);
  }
  while (L.length && !L[L.length - 1]) L.pop();
  return L;
}
/* as ruas originais da Vila Aurora (antes faziam parte da imagem de fundo) */
function estPadrao(def, soVazio = true) {
  const G = A.city.grid,
    W = def.W,
    H = def.H,
    a = new Uint8Array(W * 2 * H * 2),
    id = k => ESTRADAS[k].i + 1;
  if (!def.base) return [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = (G[y - (def.oy || 0)] || '')[x - (def.ox || 0)],
        bx = x - (def.ox || 0),
        by = y - (def.oy || 0);
      if (!c || !'237'.includes(c)) continue;
      if (soVazio && def.piso && (def.piso[y] || '')[x] && def.piso[y][x] !== ' ') continue;
      const v = c === '2' ? id('terra') : bx >= 36 && bx <= 64 && by >= 22 && by <= 47 ? id('praca') : id('antiga');
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ])
        a[(y * 2 + j) * W * 2 + x * 2 + i] = v;
    }
  return estEnc(a, W, H);
}
/* cidade salva antes da v35: recebe as ruas como estrada de verdade e a rosa dos ventos como enfeite de chão */
function estMigra(def) {
  if (!def.base || def.estrada) return def;
  def.estrada = estPadrao(def);
  const r = A.extra && A.extra.ch_rosa;
  if (r && !def.objs.some(o => o.s === 'x:ch_rosa')) {
    const cx = (50.5 + (def.ox || 0)) * T,
      cy = (36.5 + (def.oy || 0)) * T;
    def.objs.push({
      s: 'x:ch_rosa',
      x: Math.round(cx - r[2] / 2),
      y: Math.round(cy - r[3] / 2),
      by: Math.round(cy + r[3] / 2),
    });
  }
  return def;
}
/* imagens: só carregam os estilos usados */
const ESTIM = {};
function estIm(e, M) {
  let q = ESTIM[e.id];
  if (!q) {
    q = ESTIM[e.id] = { im: new Image(), ok: 0, L: new Set() };
    q.im.onload = () => {
      const f = () => {
        q.ok = 1;
        for (const m of q.L) {
          if (m.chunks) for (const c of m.chunks.values()) c._velho = 1;
          if (m._refaz) m._refaz();
        }
        q.L.clear();
      };
      q.im.decode ? q.im.decode().then(f, f) : f();
    };
    q.im.onerror = () => {
      delete ESTIM[e.id];
    };
    q.im.src = 'assets/estrada/' + e.id + '.webp?v=35';
  }
  if (q.ok) return q.im;
  if (M) q.L.add(M);
  return null;
}
const EST_S = 4,
  EST_MG = 44,
  estTmp = {};
function estCv(nome, w, h, k) {
  let c = estTmp[nome];
  if (!c) {
    c = estTmp[nome] = document.createElement('canvas');
  }
  const W = Math.round(w * k),
    H = Math.round(h * k);
  if (c.width !== W || c.height !== H) {
    c.width = W;
    c.height = H;
  }
  const g = c.getContext('2d', CPU9);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, W, H);
  g.setTransform(k, 0, 0, k, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  return [c, g];
}
const suave = (x, a, b) => {
  x = x < a ? 0 : x > b ? 1 : (x - a) / (b - a);
  return x * x * (3 - 2 * x);
};
/* borra o desenho da estrada (duas passadas de média) para a beirada ficar macia */
function estBorra(s, n, R = 2) {
  const t = new Float32Array(n * n),
    d = 2 * R + 1;
  for (let q = 0; q < 2; q++) {
    for (let y = 0; y < n; y++) {
      let v = 0,
        o = y * n;
      for (let x = -R; x < n; x++) {
        if (x + R < n) v += s[o + x + R];
        if (x - R - 1 >= 0) v -= s[o + x - R - 1];
        if (x >= 0) t[o + x] = v / d;
      }
    }
    for (let x = 0; x < n; x++) {
      let v = 0;
      for (let y = -R; y < n; y++) {
        if (y + R < n) v += t[(y + R) * n + x];
        if (y - R - 1 >= 0) v -= t[(y - R - 1) * n + x];
        if (y >= 0) s[y * n + x] = v / d;
      }
    }
  }
  return s;
}
function gramaEm(M, x, y) {
  const f = floorAt(M, x, y);
  if (f) return f.id in GRAMAS ? GRAMAS[f.id] : -1;
  if (M.def && M.def.base && hasBase(M, x, y)) {
    const c = A.city.grid[y - M.def.oy][x - M.def.ox];
    return '568'.includes(c) ? -1 : 0;
  }
  return -1;
}
/* desenha as estradas de um bloco de n×n quadros que começa em (x0, y0) */
function estradaBloco(...a) {
  const g = estradaPassos(...a);
  while (!g.next().done);
}
function* estradaPassos(g, M, x0, y0, nq = CHUNK, k = chaoK()) {
  const E = M.es;
  if (!E) return;
  const w2 = M.W * 2,
    h2 = M.H * 2,
    L = nq * T,
    ux = x0 * T,
    uy = y0 * T,
    n = (L + EST_MG * 2) / EST_S,
    usa = new Set();
  for (let y = Math.max(0, y0 * 2 - 3); y < Math.min(h2, (y0 + nq) * 2 + 3); y++)
    for (let x = Math.max(0, x0 * 2 - 3); x < Math.min(w2, (x0 + nq) * 2 + 3); x++)
      if (E[y * w2 + x]) usa.add(E[y * w2 + x]);
  if (!usa.size) return;
  const tipos = [...usa]
      .map(v => ESTRADA_LIST[v - 1])
      .filter(Boolean)
      .sort((a, b) => (a.p.length > 0) - (b.p.length > 0) || a.i - b.i),
    at = new Uint8Array(n * n),
    ru = new Float32Array(n * n),
    rf = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    if (j % 16 === 15) yield;
    const wy = uy - EST_MG + (j + 0.5) * EST_S,
      cy = Math.floor(wy / 16);
    for (let i = 0; i < n; i++) {
      const wx = ux - EST_MG + (i + 0.5) * EST_S,
        cx = Math.floor(wx / 16),
        o = j * n + i;
      at[o] = cx < 0 || cy < 0 || cx >= w2 || cy >= h2 ? 0 : E[cy * w2 + cx];
      const a = vruido(wx / 34, wy / 34) - 0.5;
      ru[o] = a * 0.52 + (vruido(wx / 15 + 31, wy / 15) - 0.5) * 0.24;
      rf[o] = vruido(wx / 7 + 9, wy / 7 + 77) - 0.5;
    }
  }
  const campo = f => {
    const s = new Float32Array(n * n);
    for (let i = 0; i < s.length; i++) s[i] = at[i] && f(at[i]) ? 1 : 0;
    return estBorra(s, n);
  };
  const masc = f => {
    const [c, q] = estCv('m', n, n, 1),
      im = q.createImageData(n, n);
    for (let i = 0; i < n * n; i++) im.data[i * 4 + 3] = f(i) * 255;
    q.putImageData(im, 0, 0);
    return c;
  };
  /* em três tempos (textura, recorte, colagem): cada um mexe no bloco inteiro e junto pesava num quadro só */
  const pinta = function* (tx, m, al) {
    /* v154: um quarto do bloco de cada vez. O desenho é o mesmo e o passo mais pesado ficou quatro vezes menor */
    const Q = 256;
    for (let Y = 0; Y < L; Y += Q)
      for (let X = 0; X < L; X += Q) {
        const [c, q] = estCv('t4', Q, Q, k);
        q.translate(-X, -Y);
        tx(q, X, Y);
        yield;
        q.globalCompositeOperation = 'destination-in';
        q.drawImage(m, -EST_MG, -EST_MG, n * EST_S, n * EST_S);
        yield;
        g.globalAlpha = al;
        g.drawImage(c, X, Y, Q, Q);
        g.globalAlpha = 1;
        yield;
      }
  };
  const du = ((ux % 256) + 256) % 256,
    dv = ((uy % 256) + 256) % 256; // blocos sempre começam em múltiplos de 256 nas cidades; nas dungeons também (16 quadros = 512)
  yield;
  const todos = campo(() => 1);
  yield;
  g.imageSmoothingQuality = 'low'; // as camadas têm o mesmo tamanho do bloco: suavizar de novo só gastava tempo
  for (const h of new Set(tipos.map(t => t.halo).filter(Boolean))) {
    const f = FLOORS[h],
      s = campo(v => ESTRADA_LIST[v - 1].halo === h),
      m = masc(i => suave(s[i] + ru[i] * 1.1 + rf[i] * 0.1, 0.16, 0.42) * 0.9);
    yield;
    yield* pinta(
      (q, x, y) => tex(q, A.floors, (f.i % 8) * 256, Math.floor(f.i / 8) * 256, 256, 256, x - du, y - dv),
      m,
      1,
    );
    yield;
  }
  for (const [z, e] of tipos.entries()) {
    const im = estIm(e, M);
    if (!im) continue;
    const cima = new Set(tipos.slice(z).map(t => t.i + 1)),
      s = campo(v => cima.has(v)),
      mk = new Float32Array(n * n);
    for (let i = 0; i < mk.length; i++) mk[i] = s[i] + ru[i];
    yield;
    if (e.junta) {
      const pd = e.p.length > 0;
      const m = masc(i => (pd ? suave(mk[i] + rf[i] * 0.1, 0.46, 0.62) : suave(mk[i] + rf[i] * 0.16, 0.38, 0.5)));
      yield;
      if (!pd) {
        g.save();
        g.globalAlpha = 0.26;
        const [c, q] = estCv('s', L, L, 1);
        q.fillStyle = '#1a1208';
        q.fillRect(0, 0, L, L);
        q.globalCompositeOperation = 'destination-in';
        q.drawImage(m, -EST_MG - 1.5, -EST_MG - 2.5, n * EST_S + 1, n * EST_S + 1);
        g.drawImage(c, 0, 0, L, L);
        g.restore();
        yield;
      }
      yield* pinta((q, x, y) => q.drawImage(im, 0, 0, 512, 512, x - du, y - dv, 256, 256), m, e.junta);
      yield;
    }
    if (!e.p.length) continue;
    const [pc, pg] = estCv('p', L, L, k),
      X0 = Math.floor((ux - 40) / 256),
      X1 = Math.floor((ux + L + 40) / 256),
      Y0 = Math.floor((uy - 40) / 256),
      Y1 = Math.floor((uy + L + 40) / 256),
      P_ = [];
    let q = 0;
    for (let Y = Y0; Y <= Y1; Y++)
      for (let X = X0; X <= X1; X++)
        for (const p of e.p) {
          const wx = X * 256 + p[0],
            wy = Y * 256 + p[1],
            i = Math.floor((wx - ux + EST_MG) / EST_S),
            j = Math.floor((wy - uy + EST_MG) / EST_S);
          if (i < 0 || j < 0 || i >= n || j >= n) continue;
          const v = mk[j * n + i];
          if (v < e.lim - 0.1) continue;
          if (v < e.lim && vruido(wx * 0.37 + 5, wy * 0.41) > 0.28) continue;
          P_.push([p, wx - ux, wy - uy]);
          q++;
        }
    if (!q) continue;
    yield;
    let nP = 0;
    for (const [p, x, y] of P_) {
      pg.drawImage(im, p[2], p[3], p[4], p[5], x + p[6], y + p[7], p[4] / 2, p[5] / 2);
      if (++nP % 30 === 0) yield;
    }
    yield;
    const [sc, sg] = estCv('q', L, L, 1);
    sg.drawImage(pc, 0, 0, L, L);
    sg.globalCompositeOperation = 'source-in';
    sg.fillStyle = '#120c06';
    sg.fillRect(0, 0, L, L);
    yield;
    for (const [a, b, al] of [
      [0.6, 1.2, 0.3],
      [1.4, 2.6, 0.22],
      [2.4, 4, 0.12],
    ]) {
      g.globalAlpha = al;
      g.drawImage(sc, a, b, L, L);
      g.globalAlpha = 1;
      yield;
    }
    g.drawImage(pc, 0, 0, L, L);
    yield;
  }
  g.imageSmoothingQuality = 'high';
  yield;
  // mato que nasce na beirada
  if (A.tufos && M.def) {
    const kt = A.tufos.width / 672,
      B = [],
      cap = Math.max(...tipos.map(t => t.capim));
    for (let j = 2; j < n - 2; j += 2)
      for (let i = 2; i < n - 2; i += 2) {
        const o = j * n + i,
          v = todos[o] + ru[o] * 0.8;
        if (v < 0.1 || v > 0.47) continue;
        const wx = ux - EST_MG + i * EST_S,
          wy = uy - EST_MG + j * EST_S,
          h = vruido(wx * 1.31 + 0.5, wy * 1.77 + 0.5);
        if (h > 0.4 * cap * (0.5 + vruido(wx / 60, wy / 60))) continue;
        const G = gramaEm(M, Math.floor(wx / T), Math.floor(wy / T));
        if (G < 0) continue;
        B.push([
          wx - ux + (h - 0.3) * 14,
          wy - uy + ((h * 37) % 1) * 7,
          (G === 0 ? 0 : G === 1 ? 16 : 20) + Math.floor(((h * 913) % 1) * (G === 0 ? 16 : 4)),
        ]);
      }
    B.sort((a, b) => a[1] - b[1]);
    yield;
    let feitos = 0;
    for (const [x, y, i] of B) {
      g.drawImage(A.tufos, i * 28 * kt, 0, 28 * kt, 24 * kt, Math.round(x) - 12, Math.round(y) - 18, 24, 20.6);
      if (++feitos % 70 === 0) yield;
    }
  }
}
/* prévia de um estilo para o botão do editor: um trecho de estrada curva na grama */
function estPrevia(c, e) {
  const im = estIm(e);
  if (!im) {
    setTimeout(() => c.isConnected && estPrevia(c, e), 250);
    return;
  }
  const W = 8,
    H = 5,
    M = {
      W,
      H,
      es: new Uint8Array(W * 2 * H * 2),
      fl: new Uint8Array(W * H).fill(/^neve/.test(e.id) ? 8 : 1),
      def: {},
    };
  for (let y = 0; y < H * 2; y++)
    for (let x = 0; x < W * 2; x++) {
      const m = 5 + Math.sin(x * 0.42) * 2;
      if (Math.abs(y + 0.5 - m) < 2.4) M.es[y * W * 2 + x] = e.i + 1;
    }
  const [t, g] = (() => {
      const t = document.createElement('canvas');
      t.width = t.height = 512;
      const g = t.getContext('2d');
      return [t, g];
    })(),
    f = FLOOR_LIST[M.fl[0] - 1];
  tex(g, A.floors, (f.i % 8) * 256, Math.floor(f.i / 8) * 256, 256, 256, 0, 0);
  estradaBloco(g, M, 0, 0, CHUNK, 1);
  const q = c.getContext('2d');
  q.imageSmoothingEnabled = true;
  q.imageSmoothingQuality = 'high';
  q.drawImage(t, 0, 0, W * T, H * T, 0, 0, c.width, c.height);
}
/* minimapa */
function estMini(g, M) {
  if (!M.es) return;
  const w = M.W * 2;
  for (let y = 0; y < M.H * 2; y++)
    for (let x = 0; x < w;) {
      const v = M.es[y * w + x],
        x0 = x++;
      while (x < w && M.es[y * w + x] === v) x++;
      if (v) {
        g.fillStyle = (ESTRADA_LIST[v - 1] || {}).c || '#8a7a5c';
        g.fillRect(x0 * 2, y * 2, (x - x0) * 2, 2);
      }
    }
}
/* ---------- edição ---------- */
function estSujo(M, x0, y0, x1, y1) {
  const T0 = [];
  for (let y = Math.floor(y0 / 2) - 2; y <= Math.floor(y1 / 2) + 2; y += 2)
    for (let x = Math.floor(x0 / 2) - 2; x <= Math.floor(x1 / 2) + 2; x += 2) T0.push([x, y]);
  if (M.chunks) dirtyTiles(M, T0);
}
/* pincel redondo no ponto (wx, wy); tam = largura em quadros; v = 0 apaga */
function estPinta(M, wx, wy, tam, v) {
  const w = M.W * 2,
    h = M.H * 2,
    r = tam * 16,
    a = Math.floor((wx - r) / 16),
    b = Math.floor((wx + r) / 16),
    c = Math.floor((wy - r) / 16),
    d = Math.floor((wy + r) / 16);
  let n = 0;
  for (let y = c; y <= d; y++)
    for (let x = a; x <= b; x++) {
      if (
        x < 0 ||
        y < 0 ||
        x >= w ||
        y >= h ||
        Math.hypot(x * 16 + 8 - wx, y * 16 + 8 - wy) > r + 1 ||
        M.es[y * w + x] === v
      )
        continue;
      M.es[y * w + x] = v;
      n++;
    }
  if (n) estSujo(M, a, c, b, d);
  return n;
}
function estLinha(M, x0, y0, x1, y1, tam, v) {
  const D = Math.hypot(x1 - x0, y1 - y0),
    n = Math.max(1, Math.ceil(D / 10));
  for (let i = 0; i <= n; i++) estPinta(M, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, tam, v);
}

export {
  ESTIM,
  estMini,
  estradaPassos,
  estEnc,
  estDec,
  estMigra,
  estradaBloco,
  estPinta,
  estSujo,
  estLinha,
  estPadrao,
  estPrevia,
  estIm,
  gramaEm,
};
export function $set_estradaPassos(v) {
  return (estradaPassos = v);
}
export function $set_estMini(v) {
  return (estMini = v);
}
