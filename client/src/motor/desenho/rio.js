/* =====================================================================
   RIO (v173) — a água tem para onde ir. Do mapa sai o sentido da correnteza
   em cada ponto; dele saem as linhas de corrente, o desvio em volta das
   pedras, a espuma e o caminho das folhas. A conta é feita uma vez por mapa.
   Mar e lago largo continuam só com as ondas. As pedras são desenho: ali já
   era água, então ninguém perde caminho.
   ===================================================================== */
import { T, clamp } from '../../core/util.js';
import { MAP, now, camX, camY, vw, vh } from '../../core/estado.js';
import { epoca } from '../../core/relogio.js';
import { CELULAR } from './carimbos.js';
import { forca, sorte } from './atmosfera.js';
import { objBox, chaoObj } from './objetos.js';
import { floorAt } from './chao.js';
import { curvo, linhaMargem, naMargem } from './terreno.js';

const LARGO = 13, // mais largo que isto, em quadros, é mar ou lago
  B = 8, // pedaços pequenos: o que está fora da tela não é riscado
  PASSO = 7;
/* componentes de água e o sentido da corrente em cada quadro dela */
function* correntes(M) {
  const W = M.W,
    n = W * M.H,
    agua = new Uint8Array(n),
    comp = new Int32Array(n).fill(-1),
    dist = new Int32Array(n).fill(-1),
    nivel = new Float32Array(n),
    lista = [],
    rio = new Uint8Array(n),
    vx = new Float32Array(n),
    vy = new Float32Array(n),
    fila = new Int32Array(n);
  for (const [x, y] of M.water) if (x >= 0 && y >= 0 && x < W && y < M.H) agua[x + y * W] = 1;
  const viz = (i, f) => {
      const x = i % W;
      if (x > 0) f(i - 1);
      if (x < W - 1) f(i + 1);
      if (i >= W) f(i - W);
      if (i < n - W) f(i + W);
    },
    espalha = (i0, marca) => {
      let a = 0,
        z = 1;
      fila[0] = i0;
      marca[i0] = marca === comp ? i0 : 0;
      while (a < z) {
        const i = fila[a++];
        viz(i, j => {
          if (!agua[j] || marca[j] !== -1) return;
          marca[j] = marca === comp ? i0 : dist[i] + 1;
          fila[z++] = j;
        });
      }
      return z;
    };
  for (let i = 0; i < n; i++) {
    if (!agua[i] || comp[i] !== -1) continue;
    const area = espalha(i, comp),
      ponta = fila[area - 1];
    espalha(ponta, dist);
    const longe = dist[fila[area - 1]] + 1;
    if (longe < 14 || area / longe > LARGO) continue;
    for (let k = 0; k < area; k++) {
      rio[fila[k]] = 1;
      nivel[fila[k]] = dist[fila[k]];
      if (dist[fila[k]] > 1 && dist[fila[k]] < longe - 2) lista.push(fila[k]);
    }
  }
  yield;
  /* a distância em passos corta a água na diagonal. Assentada como um nível de água, ela fica atravessada no leito e a
     corrente acompanha as margens */
  for (let r = 0; r < 90; r++) {
    if (r % 6 === 5) yield;
    for (const i of lista) {
      const x = i % W;
      let s = 0,
        q = 0;
      if (x > 0 && rio[i - 1]) ((s += nivel[i - 1]), q++);
      if (x < W - 1 && rio[i + 1]) ((s += nivel[i + 1]), q++);
      if (i >= W && rio[i - W]) ((s += nivel[i - W]), q++);
      if (i < n - W && rio[i + W]) ((s += nivel[i + W]), q++);
      if (q) nivel[i] += (s / q - nivel[i]) * 1.5;
    }
  }
  for (let i = 0; i < n; i++) {
    if (!rio[i]) continue;
    const x = i % W,
      d = j => (rio[j] ? nivel[j] : nivel[i]),
      a = x < W - 1 ? d(i + 1) : nivel[i],
      b = x > 0 ? d(i - 1) : nivel[i],
      c = i < n - W ? d(i + W) : nivel[i],
      e = i >= W ? d(i - W) : nivel[i];
    vx[i] = a - b;
    vy[i] = c - e;
  }
  /* o sentido de cada ponto é a média dos vizinhos: a corrente faz curva, e não degrau */
  for (let r = 0; r < 3; r++) {
    yield;
    const ax = vx.slice(),
      ay = vy.slice();
    for (let i = 0; i < n; i++) {
      if (!rio[i]) continue;
      let X = ax[i],
        Y = ay[i];
      viz(i, j => {
        if (!rio[j]) return;
        X += ax[j];
        Y += ay[j];
      });
      const l = Math.hypot(X, Y) || 1;
      vx[i] = X / l;
      vy[i] = Y / l;
    }
  }
  return { W, H: M.H, rio, vx, vy };
}
function pedrasDe(M, C) {
  const { W, H, rio } = C,
    ocup = new Uint8Array(W * H),
    P = [];
  const fecha = (x0, y0, x1, y1) => {
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) ocup[x + y * W] = 1;
  };
  for (const o of M.objs) {
    if (chaoObj(o.s)) continue;
    const b = o._b || objBox(o);
    fecha(
      Math.floor(b.x / T) - 1,
      Math.floor((b.foot - Math.min(b.h, 64)) / T) - 1,
      Math.floor((b.x + b.w) / T) + 1,
      Math.floor(b.foot / T) + 1,
    );
  }
  for (const q of M.nodes || []) fecha(q.x - 2, q.y - 2, q.x + 2, q.y + 2);
  for (let y = 2; y < H - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      const i = x + y * W;
      if (!rio[i] || ocup[i] || sorte(x, y, 210) > 0.075) continue;
      let livre = true;
      for (let a = -1; a <= 1 && livre; a++) for (let b = -1; b <= 1; b++) if (!rio[i + a + b * W]) livre = false;
      if (!livre) continue;
      P.push({
        x: (x + 0.3 + sorte(x, y, 211) * 0.4) * T,
        y: (y + 0.3 + sorte(x, y, 212) * 0.4) * T,
        r: 8 + sorte(x, y, 213) * 7,
        t: Math.floor(sorte(x, y, 214) * 3.99),
        a: Math.atan2(C.vy[i], C.vx[i]),
        f: sorte(x, y, 215) * 9,
      });
      fecha(x - 2, y - 2, x + 2, y + 2);
    }
  return P;
}
function* monta(M, R) {
  yield;
  const C = yield* correntes(M);
  if (!C.rio.includes(1)) return;
  yield;
  R.pedras = pedrasDe(M, C);
  yield;
  const { W, H, rio, vx, vy } = C,
    grade = new Map(),
    chave = (x, y) => ((x / 64) | 0) + ((y / 64) | 0) * 4096;
  for (const p of R.pedras) {
    const k = chave(p.x, p.y);
    if (!grade.has(k)) grade.set(k, []);
    grade.get(k).push(p);
  }
  const V = [0, 0];
  /* sentido num ponto qualquer: mistura os quatro quadros em volta e contorna as pedras */
  const em = (x, y) => {
    const X = x / T - 0.5,
      Y = y / T - 0.5,
      i = Math.floor(X),
      j = Math.floor(Y);
    let a = 0,
      b = 0;
    for (let q = 0; q < 4; q++) {
      const u = i + (q & 1),
        v = j + (q >> 1);
      if (u < 0 || v < 0 || u >= W || v >= H || !rio[u + v * W]) continue;
      const p = (q & 1 ? X - i : 1 - X + i) * (q >> 1 ? Y - j : 1 - Y + j);
      a += vx[u + v * W] * p;
      b += vy[u + v * W] * p;
    }
    let l = Math.hypot(a, b);
    if (l < 0.05) return false;
    a /= l;
    b /= l;
    for (let gy = -1; gy <= 1; gy++)
      for (let gx = -1; gx <= 1; gx++)
        for (const p of grade.get(chave(x + gx * 64, y + gy * 64)) || []) {
          const dx = x - p.x,
            dy = (y - p.y) * 1.45,
            d = Math.hypot(dx, dy) || 1,
            r = p.r * 1.35;
          if (d < r * 0.92) return false;
          if (d > r * 3.4) continue;
          const nx = dx / d,
            ny = dy / d,
            un = a * nx + b * ny,
            k = (r * r) / (d * d);
          a -= k * (2 * un * nx - a);
          b -= k * (2 * un * ny - b);
        }
    l = Math.hypot(a, b) || 1;
    V[0] = a / l;
    V[1] = b / l;
    return true;
  };
  const anda = (x, y, passos) => {
    const L = [x, y];
    for (let k = 0; k < passos; k++) {
      if (!em(x, y)) break;
      x += V[0] * PASSO;
      y += V[1] * PASSO;
      const q = Math.floor(x / T) + Math.floor(y / T) * W;
      if (x < 0 || y < 0 || x >= W * T || y >= H * T || !rio[q]) break;
      L.push(x, y);
    }
    return L;
  };
  const Bl = new Map();
  for (let i = 0; i < rio.length; i++) {
    if (!(i & 2047)) yield;
    if (!rio[i]) continue;
    const tx = i % W,
      ty = (i / W) | 0,
      s = sorte(tx, ty, 220);
    if (s > 0.3) continue;
    const L = anda((tx + sorte(tx, ty, 221)) * T, (ty + sorte(tx, ty, 222)) * T, 12 + Math.floor(s * 50));
    if (L.length < 12) continue;
    const k = ((tx / B) | 0) + ',' + ((ty / B) | 0);
    let b = Bl.get(k);
    if (!b)
      Bl.set(
        k,
        (b = {
          x0: 1e9,
          y0: 1e9,
          x1: -1e9,
          y1: -1e9,
          l: [new Path2D(), new Path2D(), new Path2D()],
        }),
      );
    const p = b.l[Math.floor(sorte(tx, ty, 223) * 2.99)];
    p.moveTo(L[0], L[1]);
    for (let q = 2; q < L.length - 2; q += 2)
      p.quadraticCurveTo(L[q], L[q + 1], (L[q] + L[q + 2]) / 2, (L[q + 1] + L[q + 3]) / 2);
    for (let q = 0; q < L.length; q += 2) {
      b.x0 = Math.min(b.x0, L[q]);
      b.x1 = Math.max(b.x1, L[q]);
      b.y0 = Math.min(b.y0, L[q + 1]);
      b.y1 = Math.max(b.y1, L[q + 1]);
    }
    /* o que desce boiando: folha ou um pouco de espuma */
    if (s < 0.05) {
      const F = anda(L[0], L[1], 70);
      if (F.length > 50) R.boia.push({ L: F, v: sorte(tx, ty, 224), folha: sorte(tx, ty, 225) < 0.55 });
    }
  }
  R.blocos = [...Bl.values()];
  R.rio = rio;
}
function* tudo(M, R) {
  yield* monta(M, R);
  if (curvo(M)) yield* contorno(M, R);
}
/* linha da margem, a mesma que o chão pinta (terreno.js): é nela que a espuma encosta */
function* contorno(M, R) {
  const m = new Map(),
    W = M.W;
  let q = 0;
  const L = new Set();
  for (const [x, y] of M.water) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) L.add((y + b) * W + x + a);
  for (const i of L) {
    const x = i % W,
      y = (i / W) | 0;
    if (++q % 12 === 0) yield;
    if (!naMargem(M, x, y)) continue;
    const k = ((x / B) | 0) + ',' + ((y / B) | 0);
    let p = m.get(k);
    if (!p) m.set(k, (p = { x: ((x / B) | 0) * B * T, y: ((y / B) | 0) * B * T, L: [] }));
    for (const l of linhaMargem(M, x, y)) p.L.push(l);
  }
  /* os pedacinhos viram linhas compridas: riscar uma linha só é muito mais barato */
  const nome = (x, y) => Math.round(x * 8) + ',' + Math.round(y * 8);
  for (const p of m.values()) {
    yield;
    const pontas = new Map(),
      livre = new Set(p.L),
      liga = (x, y, l) => {
        const k = nome(x, y);
        if (!pontas.has(k)) pontas.set(k, []);
        pontas.get(k).push(l);
      },
      segue = (x, y, C) => {
        for (;;) {
          const l = (pontas.get(nome(x, y)) || []).find(q => livre.has(q));
          if (!l) return;
          livre.delete(l);
          const vira = nome(l[0], l[1]) !== nome(x, y);
          x = l[vira ? 0 : 2];
          y = l[vira ? 1 : 3];
          C.push(x, y);
        }
      };
    for (const l of p.L) {
      liga(l[0], l[1], l);
      liga(l[2], l[3], l);
    }
    p.p = new Path2D();
    for (const l of p.L) {
      if (!livre.has(l)) continue;
      livre.delete(l);
      const a = [l[0], l[1]],
        b = [l[2], l[3]];
      segue(l[0], l[1], a);
      segue(l[2], l[3], b);
      p.p.moveTo(a[a.length - 2], a[a.length - 1]);
      for (let i = a.length - 4; i >= 0; i -= 2) p.p.lineTo(a[i], a[i + 1]);
      for (let i = 0; i < b.length; i += 2) p.p.lineTo(b[i], b[i + 1]);
    }
    p.L = null;
  }
  R.margem = [...m.values()];
}
/* o rio do mapa. A conta anda uns 2 ms por quadro, para não segurar a entrada na cidade: até acabar, R.rio é nulo */
function fluxo(M, ms = 2) {
  let R = M._rio;
  if (!R || R.de !== M.water || R.n !== M.water.length) {
    R = M._rio = {
      de: M.water,
      n: M.water.length,
      blocos: [],
      pedras: [],
      boia: [],
      rio: null,
      margem: null,

      passos: null,
    };
    if (M.water.length && M.kind === 'city' && !M.inside) R.passos = tudo(M, R);
  }
  if (R.passos) {
    const fim = performance.now() + ms;
    do {
      if (R.passos.next().done) R.passos = null;
    } while (R.passos && performance.now() < fim);
  }
  return R;
}
const noRio = i => !!(MAP._rio && MAP._rio.rio && MAP._rio.rio[i]);

/* ---------- pedra molhada: quatro desenhos prontos ---------- */
const PEDRA = [];
function pedraTex(t) {
  if (PEDRA[t]) return PEDRA[t];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 104;
  const g = c.getContext('2d'),
    forma = (k, dy) => {
      g.beginPath();
      for (let i = 0; i <= 11; i++) {
        const a = ((i % 11) / 11) * 6.283,
          r = (0.8 + sorte(i % 11, t, 230) * 0.26) * k,
          x = 64 + Math.cos(a) * 50 * r,
          y = 54 + dy + Math.sin(a) * 34 * r;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath();
    };
  g.lineJoin = 'round';
  /* parte de baixo, dentro da água */
  forma(1.12, 12);
  g.fillStyle = 'rgba(8,30,36,.55)';
  g.fill();
  forma(1, 4);
  g.fillStyle = '#34383a';
  g.fill();
  forma(1, -3);
  const l = g.createLinearGradient(30, 14, 88, 92);
  l.addColorStop(0, '#a3a297');
  l.addColorStop(0.42, '#7b7a72');
  l.addColorStop(1, '#454744');
  g.fillStyle = l;
  g.fill();
  g.save();
  g.clip();
  /* faces, rachaduras, grão e musgo */
  g.fillStyle = 'rgba(255,255,245,.16)';
  g.beginPath();
  g.moveTo(22, 40);
  g.lineTo(46 + t * 5, 16);
  g.lineTo(84, 26);
  g.lineTo(58 + t * 3, 48);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(20,24,28,.24)';
  g.beginPath();
  g.moveTo(58 + t * 3, 48);
  g.lineTo(110, 36);
  g.lineTo(112, 92);
  g.lineTo(54, 92);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(24,26,28,.5)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    let x = 34 + sorte(i, t, 231) * 56,
      y = 22 + sorte(i, t, 232) * 18;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++)
      g.lineTo((x += (sorte(i * 9 + k, t, 233) - 0.45) * 17), (y += 5 + sorte(i * 9 + k, t, 234) * 8));
    g.stroke();
  }
  for (let i = 0; i < 190; i++) {
    g.fillStyle = sorte(i, t, 235) > 0.5 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.17)';
    g.fillRect(12 + sorte(i, t, 236) * 104, 12 + sorte(i, t, 237) * 80, 1.7, 1.7);
  }
  if (t !== 2)
    for (let i = 0; i < 46; i++) {
      const a = sorte(i, t, 238),
        x = 24 + a * 42,
        y = 20 + sorte(i, t, 239) * 20;
      g.fillStyle = i % 3 ? 'rgba(84,112,52,.7)' : 'rgba(122,146,72,.7)';
      g.beginPath();
      g.ellipse(x, y, 3.2, 2.2, a * 3, 0, 7);
      g.fill();
    }
  /* linha molhada */
  g.fillStyle = 'rgba(12,30,36,.42)';
  g.fillRect(0, 66, 128, 40);
  g.restore();
  return (PEDRA[t] = c);
}

const FOLHAS = { outono: ['#c8702a', '#b8902e', '#9c4a24'], primavera: ['#f0b6c8', '#8aa84a', '#f4d4de'] },
  FOLHA_COR = ['#7f9a3a', '#a8983c', '#5f8436'];
/* a linha de espuma que vai e volta na beira */
function espuma(c, L) {
  const t = now / 1000;
  c.strokeStyle = '#eefaff';
  c.lineWidth = 1.7;
  c.lineJoin = 'round';
  for (const b of L) {
    if (b.x > camX + vw + 6 || b.x + B * T < camX - 6 || b.y > camY + vh + 6 || b.y + B * T < camY - 6) continue;
    for (let i = 0; i < (CELULAR ? 1 : 2); i++) {
      const w = Math.sin(t * 1.5 + i * 3.14);
      c.globalAlpha = (CELULAR ? 0.42 : 0.34) * (0.6 + 0.4 * w);
      c.save();
      c.translate(w * 1.4, i * 3 + w * 1.3);
      c.stroke(b.p);
      c.restore();
    }
  }
  c.globalAlpha = 1;
}
function rio(c) {
  const f = forca();
  if (!f || MAP.kind !== 'city' || MAP.inside || !MAP.water.length) return;
  const R = fluxo(MAP);
  if (R.margem) espuma(c, R.margem);
  if (!R.rio) return;
  const t = now / 1000,
    dentro = (x, y, m) => x > camX - m && x < camX + vw + m && y > camY - m && y < camY + vh + m,
    pobre = CELULAR || f < 2;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  /* linhas da corrente */
  for (const b of R.blocos) {
    if (b.x1 < camX || b.x0 > camX + vw || b.y1 < camY || b.y0 > camY + vh) continue;
    c.strokeStyle = '#e6f6fa';
    for (let i = 0; i < (pobre ? 2 : 3); i++) {
      c.setLineDash(
        [
          [30, 58],
          [17, 41],
          [34, 62],
        ][i],
      );
      c.lineDashOffset = -t * [44, 36, 52][i] - i * 17;
      c.lineWidth = [1.2, 0.9, 2.6][i];
      c.globalAlpha = [0.28, 0.24, 0.11][i];
      c.stroke(b.l[i]);
    }
  }
  c.setLineDash([]);
  /* pedras, espuma na frente e esteira atrás */
  for (const p of R.pedras) {
    if (!dentro(p.x, p.y, 60)) continue;
    const r = p.r;
    c.save();
    c.translate(p.x, p.y + r * 0.22);
    c.scale(1, 0.69);
    c.rotate(p.a);
    c.strokeStyle = '#f4fbfd';
    for (let i = 0; i < 2; i++) {
      const w = 0.5 + 0.5 * Math.sin(t * 3 + p.f + i * 2.2);
      c.globalAlpha = 0.62 - i * 0.24;
      c.lineWidth = 2.3 - i * 0.8 + w * 0.7;
      c.beginPath();
      c.arc(0, 0, r * (1.14 + i * 0.2 + w * 0.05), Math.PI - 1.25 + i * 0.2, Math.PI + 1.25 - i * 0.2);
      c.stroke();
    }
    c.globalAlpha = 0.34;
    c.lineWidth = 1.5;
    c.setLineDash([16, 7, 9, 5]);
    c.lineDashOffset = -t * 42 - p.f * 5;
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(-r * 0.25, s * r * 1.16);
      c.quadraticCurveTo(r * 1.4, s * r * (1.28 + 0.1 * Math.sin(t * 2.3 + p.f)), r * 3.5, s * r * 0.5);
      if (pobre) continue;
      c.moveTo(r * 1.1, s * r * 0.45);
      c.quadraticCurveTo(r * 2.1, s * r * (0.6 + 0.2 * Math.sin(t * 3 + p.f + s)), r * 3.9, s * r * 0.12);
    }
    c.stroke();
    c.restore();
    c.globalAlpha = 1;
    c.imageSmoothingEnabled = true;
    c.drawImage(pedraTex(p.t), p.x - r * 1.28, p.y - r * 1.16, r * 2.56, r * 2.08);
  }
  /* folhas e espuma descendo pela corrente */
  const es = epoca(),
    cores = FOLHAS[es] || FOLHA_COR;
  for (const q of R.boia) {
    const L = q.L,
      m = L.length / 2 - 1,
      w = (q.v + (t * 26) / (m * PASSO)) % 1,
      i = Math.min(m - 1, Math.floor(w * m)),
      k = w * m - i,
      x = L[i * 2] + (L[i * 2 + 2] - L[i * 2]) * k,
      y = L[i * 2 + 1] + (L[i * 2 + 3] - L[i * 2 + 1]) * k;
    if (!dentro(x, y, 12)) continue;
    c.globalAlpha = clamp(Math.min(w, 1 - w) * 9, 0, 1) * (q.folha ? 0.95 : 0.6);
    if (q.folha && es !== 'inverno') {
      const a = t * 0.7 + q.v * 30 + Math.sin(t + q.v * 9) * 0.6,
        r = 3.6 + q.v * 1.6,
        X = Math.cos(a) * r,
        Y = Math.sin(a) * r * 0.75;
      c.fillStyle = 'rgba(6,26,32,.32)';
      c.beginPath();
      c.ellipse(x + 0.8, y + 1.6, r, 1.8, a, 0, 7);
      c.fill();
      c.fillStyle = cores[Math.floor(q.v * 97) % cores.length];
      c.beginPath();
      c.moveTo(x - X, y - Y);
      c.quadraticCurveTo(x - Y * 0.62, y + X * 0.42, x + X, y + Y);
      c.quadraticCurveTo(x + Y * 0.62, y - X * 0.42, x - X, y - Y);
      c.fill();
      c.strokeStyle = 'rgba(40,24,8,.5)';
      c.lineWidth = 0.6;
      c.beginPath();
      c.moveTo(x - X * 1.2, y - Y * 1.2);
      c.lineTo(x + X * 0.8, y + Y * 0.8);
      c.stroke();
    } else {
      c.fillStyle = es === 'inverno' && q.folha ? '#d9ecf4' : '#f2fafc';
      c.beginPath();
      for (let j = 0; j < 5; j++) {
        const a = j * 1.26 + q.v * 9 + t * 0.3,
          d = 2 + ((j * 7 + q.v * 20) % 3);
        c.moveTo(x + Math.cos(a) * d + 1.3, y + Math.sin(a) * d * 0.7);
        c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 1 + ((j + q.v * 10) % 1) * 0.8, 0, 7);
      }
      c.fill();
    }
  }
  c.restore();
  c.globalAlpha = 1;
}

export { rio, noRio, fluxo };
