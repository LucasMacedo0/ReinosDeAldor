/* =====================================================================
   MATO E TERRA (v173) — o chão de fora sem cara de quadriculado: falhas de
   terra na grama, barro na estrada, moita alta e pedrinha solta. Pintado
   junto com o chão, uma vez só: não pesa no quadro, não bloqueia ninguém e
   não muda nenhum piso do mapa.
   ===================================================================== */
import { T, clamp } from '../../core/util.js';
import { FLOORS } from '../../dados/pisos.js';
import { floorAt, GRAMAS, texPiso, texXY, vruido } from './chao.js';
import { pedrinha, sorte, tufo } from './atmosfera.js';

const CEL = 8,
  /* sobre qual piso, qual piso aparece por baixo, tamanho da mancha, quanto aparece, beirada */
  REGRAS = [
    {
      em: { grama: 1, flores: 1, grama_seca: 1, petalas: 1, folhas_outono: 1 },
      por: 'terra',
      z: 118,
      s: 3,
      lim: 0.665,
    },
    { em: { grama: 1, flores: 1, petalas: 1 }, por: 'grama_seca', z: 190, s: 61, lim: 0.64, a: 0.62 },
    { em: { terra: 1, cascalho: 1, grama_seca: 1 }, por: 'barro', z: 96, s: 27, lim: 0.6, a: 0.85 },
    { em: { neve: 1 }, por: 'grama_seca', z: 130, s: 44, lim: 0.72, a: 0.6 },
    { em: { areia: 1, areia_branca: 1 }, por: 'cascalho', z: 140, s: 83, lim: 0.72, a: 0.42 },
  ];
/* 0 = longe da mancha, 1 = dentro. A beirada é quebrada por um ruído miúdo */
const nivel = (R, x, y) => {
  const v =
    vruido(x / R.z + R.s, y / (R.z * 0.8) + R.s) * 0.62 +
    vruido(x / 41 + R.s * 2, y / 34) * 0.24 +
    vruido(x / 13, y / 11 + R.s) * 0.14;
  return (v - R.lim) / 0.05;
};
/* ---------- margem ---------- */
/* quanto há de água num ponto (0 a 1), com um ruído que faz a beira entrar e sair. Piso construído conta como água: deque e
   ponte continuam retos */
const MIOLO = [[0, 0, 3]],
  SOMA = () => MIOLO.reduce((a, b) => a + b[2], 0);
for (const [r, n, p] of [
  [17, 6, 2],
  [33, 8, 1.6],
  [47, 8, 0.9],
])
  for (let i = 0; i < n; i++) MIOLO.push([Math.cos((i * 6.2832) / n + r) * r, Math.sin((i * 6.2832) / n + r) * r, p]);
const PESO = SOMA();
function molha(M, x, y) {
  let s = 0;
  for (const [a, b, p] of MIOLO) {
    const f = floorAt(M, Math.floor((x + a) / T), Math.floor((y + b) / T));
    if (!f || f.agua || f.hard) s += p;
  }
  s /= PESO;
  if (s < 0.001 || s > 0.999) return s;
  return s + (vruido(x / 37 + 90, y / 37) - 0.5) * 0.3 + (vruido(x / 11, y / 11 + 70) - 0.5) * 0.12;
}
const MEIO = 0.55;
/* famílias de piso solto: a divisa entre duas delas também vira curva */
const FAMILIA = {
  grama: 1,
  flores: 1,
  floresta: 1,
  grama_seca: 1,
  folhas_outono: 1,
  petalas: 1,
  musgo: 1,
  areia: 2,
  areia_branca: 2,
  areia_vermelha: 2,
  terra: 3,
  cascalho: 3,
  barro: 3,
  neve: 4,
};
const familia = (M, x, y) => {
  const f = floorAt(M, x, y);
  return (f && FAMILIA[f.id]) || 0;
};
/* quanto da família b, e não da a, há em volta do ponto. O resto não opina */
function divisa(M, x, y, a, b) {
  let A = 0,
    B = 0;
  for (const [p, q, k] of MIOLO) {
    const f = familia(M, Math.floor((x + p) / T), Math.floor((y + q) / T));
    if (f === a) A += k;
    else if (f === b) B += k;
  }
  const s = B / (A + B || 1);
  if (s < 0.001 || s > 0.999) return s;
  const r = (vruido(x / 33 + 140, y / 33) - 0.5) * 0.4 + (vruido(x / 9, y / 9 + 170) - 0.5) * 0.3;
  return s + (a < b ? r : -r); // os dois lados usam a mesma linha
}
/* quadro de água encostado em terra solta, ou de terra solta encostado na água */
function naMargem(M, x, y) {
  const eu = floorAt(M, x, y);
  if (!eu || eu.hard || (eu.blk && !eu.agua)) return false;
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      const f = floorAt(M, x + a, y + b);
      if (f && !f.agua !== !eu.agua && !f.hard && (f.agua || !f.blk)) return true;
    }
  return false;
}
/* pedaços de linha onde a água encosta na terra, dentro do quadro */
function* linhaMargem(M, tx, ty) {
  const N = 4,
    P = T / N,
    v = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) v.push(molha(M, tx * T + i * P, ty * T + j * P) - MEIO);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = tx * T + i * P,
        y = ty * T + j * P,
        a = v[j * 5 + i],
        b = v[j * 5 + i + 1],
        c = v[j * 5 + i + 6],
        d = v[j * 5 + i + 5],
        L = [];
      if (a > 0 !== b > 0) L.push(x + (P * a) / (a - b), y);
      if (b > 0 !== c > 0) L.push(x + P, y + (P * b) / (b - c));
      if (c > 0 !== d > 0) L.push(x + (P * d) / (d - c), y + P);
      if (d > 0 !== a > 0) L.push(x, y + (P * a) / (a - d));
      if (L.length === 4) yield L;
    }
}
/* refaz a beira do rio e do mar: a terra entra no quadro da água numa curva, com a faixa molhada mais escura */
const PERTO = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];
const vizinho = (M, tx, ty, serve) => {
  for (const [a, b] of PERTO) {
    const z = floorAt(M, tx + a, ty + b);
    if (z && serve(z)) return z;
  }
  return null;
};
function* margens(g, M, x0, y0, n, k) {
  const Q = [],
    D = [];
  for (let ty = y0; ty < y0 + n; ty++)
    for (let tx = x0; tx < x0 + n; tx++) {
      const f = floorAt(M, tx, ty);
      if (!f) continue;
      const a = FAMILIA[f.id],
        z = a && vizinho(M, tx, ty, q => FAMILIA[q.id] && FAMILIA[q.id] !== a);
      if (z) D.push([tx, ty, f, z, a, FAMILIA[z.id]]);
      if (naMargem(M, tx, ty)) {
        const na = !!f.agua,
          v = vizinho(M, tx, ty, q => !q.agua === na && !q.hard && (q.agua || !q.blk));
        if (v) Q.push([tx, ty, f, v, 0, 0]);
      }
    }
  if (!Q.length && !D.length) return;
  yield;
  const N = 8, // pontos por quadro
    mc = document.createElement('canvas'),
    s = document.createElement('canvas'),
    lado = T + 8,
    cpu = { willReadFrequently: true };
  mc.width = mc.height = s.width = s.height = N + 2;
  const mg = mc.getContext('2d', cpu),
    sg = s.getContext('2d', cpu),
    tc = document.createElement('canvas'),
    A = mg.createImageData(N + 2, N + 2),
    S = sg.createImageData(N + 2, N + 2);
  tc.width = tc.height = Math.round(T * k);
  const h = tc.getContext('2d', cpu);
  let q = 0;
  for (const [tx, ty, f, v, fa, fb] of [...D, ...Q]) {
    if (++q % 8 === 0) yield;
    const X = tx * T,
      Y = ty * T,
      lx = X - x0 * T,
      ly = Y - y0 * T,
      na = !!f.agua;
    for (let j = 0; j < N + 2; j++)
      for (let i = 0; i < N + 2; i++) {
        const x = X + (i - 0.5) * 4,
          y = Y + (j - 0.5) * 4,
          o = (j * (N + 2) + i) * 4;
        if (fa) {
          const w = divisa(M, x, y, fa, fb) - 0.5;
          A.data[o + 3] = 255 * clamp(0.5 + w / 0.06, 0, 1);
          S.data[o] = 30;
          S.data[o + 1] = 24;
          S.data[o + 2] = 10;
          S.data[o + 3] = 80 * clamp(1 - Math.abs(w) / 0.12, 0, 1);
          continue;
        }
        const w = molha(M, x, y) - MEIO;
        A.data[o + 3] = 255 * clamp(0.5 + (na ? -w : w) / 0.05, 0, 1);
        /* faixa molhada na areia e sombra rasa logo depois da linha */
        S.data[o] = 22;
        S.data[o + 1] = w > 0 ? 40 : 24;
        S.data[o + 2] = w > 0 ? 44 : 12;
        S.data[o + 3] = 125 * clamp(1 - Math.abs(w + 0.02) / (w > 0 ? 0.1 : 0.12), 0, 1);
      }
    mg.putImageData(A, 0, 0);
    sg.putImageData(S, 0, 0);
    if (na || fa) texPiso(g, f, ...texXY(f, X, Y), T, T, lx, ly);
    h.setTransform(k, 0, 0, k, 0, 0);
    h.globalCompositeOperation = 'source-over';
    h.clearRect(0, 0, T, T);
    texPiso(h, v, ...texXY(v, X, Y), T, T, 0, 0);
    h.globalCompositeOperation = 'destination-in';
    h.imageSmoothingEnabled = true;
    h.drawImage(mc, 0, 0, N + 2, N + 2, -4, -4, lado, lado);
    g.drawImage(tc, lx, ly, T, T);
    g.drawImage(s, 1, 1, N, N, lx, ly, T, T);
  }
}
const grande = (R, x, y) => vruido(x / R.z + R.s, y / (R.z * 0.8) + R.s) * 0.62;
let TELA = null;
function tela(k, n) {
  const w = Math.round(n * T * k);
  if (!TELA || TELA[0].width !== w) {
    const c = document.createElement('canvas');
    c.width = c.height = w;
    TELA = [c, c.getContext('2d', { willReadFrequently: true })];
  }
  return TELA;
}
const curvo = M => !!(M && M.fl && M.kind === 'city' && !M.inside && !M.porao && M.id !== 'casa');
function* terrenoVivo(g, M, x0, y0, n, k) {
  if (!curvo(M)) return;
  yield* margens(g, M, x0, y0, n, k);
  const m = (n * T) / CEL + 2,
    X0 = x0 * T,
    Y0 = y0 * T,
    solto = (R, x, y) => {
      const f = floorAt(M, Math.floor(x / T), Math.floor(y / T));
      return !!f && f.id in R.em;
    };
  for (const R of REGRAS) {
    let algum = false;
    for (let ty = 0; ty < n && !algum; ty += 2)
      for (let tx = 0; tx < n; tx += 2) {
        const f = floorAt(M, x0 + tx, y0 + ty);
        if (f && f.id in R.em) {
          algum = true;
          break;
        }
      }
    if (!algum) continue;
    yield;
    const mc = document.createElement('canvas'),
      sc = document.createElement('canvas');
    mc.width = mc.height = sc.width = sc.height = m;
    const mg = mc.getContext('2d', { willReadFrequently: true }),
      sg = sc.getContext('2d', { willReadFrequently: true }),
      A = mg.createImageData(m, m),
      S = sg.createImageData(m, m);
    const usa = new Uint8Array(n * n);
    let tem = 0,
      ax = m,
      ay = m,
      bx = 0,
      by = 0;
    for (let j = 0; j < m; j++) {
      if (j % 12 === 11) yield;
      for (let i = 0; i < m; i++) {
        const x = X0 + (i - 0.5) * CEL,
          y = Y0 + (j - 0.5) * CEL;
        /* a mancha grande sozinha já diz que aqui não chega: pula o resto da conta */
        if (grande(R, x, y) + 0.38 < R.lim - 0.06) continue;
        const q = nivel(R, x, y);
        if (q < -1.2) continue;
        /* perto de outro piso a mancha some, para não acabar em linha reta */
        if (
          !solto(R, x, y) ||
          !solto(R, x - 11, y) ||
          !solto(R, x + 11, y) ||
          !solto(R, x, y - 11) ||
          !solto(R, x, y + 11)
        )
          continue;
        const o = (j * m + i) * 4,
          v = clamp(q, 0, 1);
        A.data[o + 3] = 255 * v * (R.a || 1);
        /* a beirada mais escura dá a altura do mato em volta */
        S.data[o + 3] = 105 * clamp(1 - Math.abs(q - 0.1) / 1.1, 0, 1) * (R.a || 1);
        S.data[o] = 26;
        S.data[o + 1] = 20;
        S.data[o + 2] = 10;
        if (v > 0) {
          /* só os quadros em que a mancha encosta são pintados */
          for (const a of [-CEL, CEL])
            for (const b of [-CEL, CEL]) {
              const U = Math.floor((x + a) / T) - x0,
                W = Math.floor((y + b) / T) - y0;
              if (U >= 0 && W >= 0 && U < n && W < n) usa[W * n + U] = 1;
            }
        }
        if (v > 0.1) tem++;
        ax = Math.min(ax, i);
        ay = Math.min(ay, j);
        bx = Math.max(bx, i);
        by = Math.max(by, j);
      }
    }
    if (!tem) continue;
    mg.putImageData(A, 0, 0);
    sg.putImageData(S, 0, 0);
    const [c, h] = tela(k, n),
      piso = FLOORS[R.por];
    h.setTransform(1, 0, 0, 1, 0, 0);
    h.globalCompositeOperation = 'source-over';
    /* só a parte do bloco em que há mancha */
    const X1 = Math.max(0, Math.floor(((ax - 1.5) * CEL) / T)),
      Y1 = Math.max(0, Math.floor(((ay - 1.5) * CEL) / T)),
      X2 = Math.min(n, Math.ceil(((bx + 1.5) * CEL) / T)),
      Y2 = Math.min(n, Math.ceil(((by + 1.5) * CEL) / T)),
      LW = (X2 - X1) * T,
      LH = (Y2 - Y1) * T;
    h.setTransform(k, 0, 0, k, 0, 0);
    h.clearRect(0, 0, LW, LH);
    h.save();
    h.beginPath();
    h.rect(0, 0, LW, LH);
    h.clip();
    h.translate(-X1 * T, -Y1 * T);
    yield;
    for (let ty = Y1; ty < Y2; ty++)
      for (let tx = X1; tx < X2; tx++) {
        const px = (x0 + tx) * T,
          py = (y0 + ty) * T;
        if (!usa[ty * n + tx]) continue;
        const [u, v] = texXY(piso, px, py);
        texPiso(h, piso, u, v, T, T, tx * T, ty * T);
      }
    yield;
    h.globalCompositeOperation = 'destination-in';
    h.imageSmoothingEnabled = true;
    h.imageSmoothingQuality = 'low'; // máscara borrada de propósito: o filtro caro não muda nada aqui
    h.drawImage(mc, -CEL, -CEL, m * CEL, m * CEL);
    h.restore();
    yield;
    g.save();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'low';
    g.drawImage(c, 0, 0, LW * k, LH * k, X1 * T, Y1 * T, LW, LH);
    g.beginPath();
    g.rect(X1 * T, Y1 * T, LW, LH);
    g.clip();
    g.drawImage(sc, -CEL, -CEL, m * CEL, m * CEL);
    g.restore();
    yield;
  }
  /* mato: na beirada das falhas e em moitas mais altas */
  const L = [],
    F = REGRAS[0];
  for (let ty = y0 - 2; ty <= y0 + n + 1; ty++) {
    if (ty % 5 === 0) yield;
    for (let tx = x0 - 1; tx <= x0 + n; tx++) {
      const f = floorAt(M, tx, ty);
      if (!f) continue;
      const tipo = GRAMAS[f.id];
      for (let q = 0; q < 4; q++) {
        const x = (tx + sorte(tx, ty, 260 + q)) * T,
          y = (ty + sorte(tx, ty, 270 + q)) * T,
          v = sorte(tx, ty, 280 + q);
        if (tipo === undefined) {
          if ((f.id === 'terra' || f.id === 'cascalho' || f.id === 'barro') && v < 0.06) L.push([y, x, 'p', v * 16, 0]);
          continue;
        }
        const d = tipo < 2 ? nivel(F, x, y) : -9,
          moita = vruido(x / 88 + 7, y / 70 + 21) * 0.7 + vruido(x / 27, y / 27 + 5) * 0.3,
          folha = tipo === 0 ? 'verde' : tipo === 1 ? 'seco' : 'neve';
        if (d > 0.6) {
          if (v < 0.1) L.push([y, x, 'p', v * 10, 0]);
          else if (v > 0.965) L.push([y, x, 'seco', sorte(tx, ty, 290 + q), 0.6]);
        } else if (d > -1.1) {
          if (v < 0.62) L.push([y, x, v < 0.14 ? 'seco' : folha, sorte(tx, ty, 290 + q), 0.72 + v * 0.6]);
        } else if (moita > 0.66 && v < (moita - 0.6) * 3.2)
          L.push([y, x, folha, sorte(tx, ty, 290 + q), 0.95 + (moita - 0.66) * 2.4 + v * 0.3]);
      }
    }
  }
  L.sort((a, b) => a[0] - b[0]);
  yield;
  let feitos = 0;
  for (const [y, x, t, v, e] of L) {
    if (++feitos % 60 === 0) yield;
    if (t === 'p') pedrinha(g, x - X0, y - Y0, 0.9 + v * 2.1, v > 0.5 ? '#8c7c66' : '#6e604e');
    else tufo(g, x - X0, y - Y0, t, v, Math.min(1.45, e));
  }
}

export { terrenoVivo, curvo, linhaMargem, naMargem };
