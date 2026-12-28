/* O Labirinto Vivo: o chão das cinco áreas, as paredes (cerca viva, cerca seca, muro com musgo e muro de raízes) e o que
   fica em cima delas. As texturas saem das peças do editor da cidade, então combinam com o resto do jogo. */
import './traidor-arte.js'; // ordem de carga
import { now } from '../../core/estado.js';
import { FLOORS } from '../../dados/pisos.js';
import { drawObj, luzesObj, objBox, objSrc } from '../../motor/desenho/objetos.js';
import { pisoIm } from '../../motor/desenho/chao.js';
import { glowTex } from '../../motor/efeitos/particulas.js';
import { monte } from './detalhes-chao.js';
import { ares, ladrilho, sombraPe } from './sobrevivencia-arte.js';
import {
  AGUAS,
  CENTRO,
  ENTRADA,
  ESPINHOS,
  ESTATUAS,
  FOGOS,
  LB,
  SALAS_LB,
  SELOS_LB,
  areaDe,
  fixo,
  meioCasa,
  pino,
  salaDaCasa,
} from '../../compartilhado/labirinto-mapa.js';

const T = 32,
  Q = 2, // as paredes são guardadas no dobro do tamanho
  BL = 8, // quadros por bloco de cenário pronto
  BP = BL * T,
  SOBE = 24, // quanto o topo da parede passa do quadro dela
  tela = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  },
  bola = (g, x, y, a, b, cor) => {
    g.fillStyle = cor;
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, 6.2832);
    g.fill();
  };

/* ---------- texturas das paredes ---------- */
const TEX = {};
/* folhagem que se repete: a cerca viva do editor, empilhada e com as beiradas dando a volta */
function folhagem(tom) {
  const c = tela(96 * Q, 96 * Q),
    g = c.getContext('2d');
  g.scale(Q, Q);
  g.fillStyle = '#1c3410';
  g.fillRect(0, 0, 96, 96);
  const S = objSrc('x:cerca_viva');
  if (S)
    for (let y = -20, n = 0; y < 100; y += 13, n++)
      for (const x of [-96, 0, 96]) drawObj(g, { s: 'x:cerca_viva', x: x + (n % 2) * 41, y });
  if (tom) {
    g.globalCompositeOperation = 'color';
    g.fillStyle = tom;
    g.fillRect(0, 0, 96, 96);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 60; i++) {
      g.globalAlpha = 0.5;
      bola(g, fixo(i, 1) * 96, fixo(i, 2) * 96, 1.6, 1.2, fixo(i, 3) < 0.25 ? '#c8803a' : '#4a3a18');
    }
    g.globalAlpha = 1;
  }
  return c;
}
/* pedra: a frente vem do muro do editor (só as fiadas de pedra, sem as ameias); o topo, do piso */
function pedra(muro, piso, banho) {
  const c = tela(96 * Q, 96 * Q),
    g = c.getContext('2d'),
    f = tela(96 * Q, 40 * Q),
    h = f.getContext('2d');
  g.scale(Q, Q);
  h.scale(Q, Q);
  const l = ladrilho(piso);
  if (l) g.drawImage(l.c, 0, 0, 96, 96);
  else {
    g.fillStyle = FLOORS[piso].c;
    g.fillRect(0, 0, 96, 96);
  }
  g.fillStyle = banho;
  g.fillRect(0, 0, 96, 96);
  h.fillStyle = '#3a3a34';
  h.fillRect(0, 0, 96, 40);
  const S = objSrc(muro);
  if (S) {
    h.save();
    h.scale(1, 40 / 44);
    drawObj(h, { s: muro, x: 0, y: -18 });
    h.restore();
  }
  return { topo: c, face: f };
}
function textura(a) {
  if (TEX[a]) return TEX[a];
  let r;
  if (a === 'entrada') r = { topo: folhagem(), folha: 1, luz: 'rgba(190,255,120,.16)' };
  else if (a === 'jardim') r = { topo: folhagem('#8c8a3a'), folha: 1, luz: 'rgba(236,226,140,.14)' };
  else if (a === 'ruinas')
    r = { ...pedra('x:mr_musgo', 'pedra_rio', 'rgba(120,140,70,.22)'), luz: 'rgba(230,240,190,.20)' };
  else if (a === 'raizes')
    r = { ...pedra('x:mr_escuro', 'pedra_vulcanica', 'rgba(52,34,84,.62)'), luz: 'rgba(170,130,240,.22)', raiz: 1 };
  else r = { ...pedra('x:mr_claro', 'laje_clara', 'rgba(150,200,150,.12)'), luz: 'rgba(255,250,220,.28)' };
  if (!r.face) r.face = r.topo;
  return (TEX[a] = r);
}
/* um quadro de parede. viz: 1 cima, 2 direita, 4 baixo, 8 esquerda também são parede */
const CUBO = new Map();
const FW = T + 8,
  FH = T + SOBE + 16;
function cubo(a, x, y, viz) {
  const v = fixo(x, y, 9) < 0.5 ? 0 : 1,
    ch = a + (x % 3) + (y % 3) + '-' + viz + v;
  let c = CUBO.get(ch);
  if (c) return c;
  const t = textura(a),
    g = (c = tela(FW * Q, FH * Q)).getContext('2d'),
    baixo = !(viz & 4),
    ht = baixo ? 20 : T,
    ox = (x % 3) * T,
    oy = (y % 3) * T;
  const enche = (im, sx, sy, forma) => {
    const p = g.createPattern(im, 'repeat');
    p.setTransform(new DOMMatrix([1 / Q, 0, 0, 1 / Q, -sx, -sy]));
    g.fillStyle = p;
    forma();
  };
  g.scale(Q, Q);
  g.translate(4, 0);
  /* sombra no chão, na frente e do lado */
  if (baixo) {
    const d = g.createLinearGradient(0, T + SOBE - 2, 0, T + SOBE + 14);
    d.addColorStop(0, 'rgba(0,0,0,.5)');
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(0, T + SOBE - 2, T, 16);
  }
  /* contorno: a folhagem tem bolinhas na beirada; a pedra é reta */
  const caixa = (y0, y1, cima, base) => {
    g.beginPath();
    if (!t.folha) return g.rect(0, y0, T, y1 - y0);
    g.rect(
      viz & 8 ? 0 : 1,
      cima ? y0 + 1 : y0,
      T - (viz & 8 ? 0 : 1) - (viz & 2 ? 0 : 1),
      y1 - y0 - (base ? 2 : 0) - (cima ? 1 : 0),
    );
    const r = i => 2.6 + fixo(x, y + i, v + 20) * 1.8;
    if (cima) for (let i = 0; i < 5; i++) (g.moveTo(8 + i * 6.4, y0 + 2), g.arc(3.2 + i * 6.4, y0 + 2.4, r(i), 0, 6.3));
    if (base)
      for (let i = 0; i < 5; i++) (g.moveTo(8 + i * 6.4, y1 - 3), g.arc(3.2 + i * 6.4, y1 - 3, r(i + 5), 0, 6.3));
    for (const [lado, X] of [
      [8, 2],
      [2, T - 2],
    ])
      if (!(viz & lado))
        for (let i = 0; i * 6 + 3 < y1 - y0; i++) {
          g.moveTo(X + 4, y0 + 3 + i * 6);
          g.arc(X, y0 + 3 + i * 6, r(i + lado), 0, 6.3);
        }
  };
  if (baixo) {
    const y0 = ht - 1,
      y1 = T + SOBE;
    enche(t.face, ox, t.folha ? oy + 40 : 0 - y0, () => {
      if (t.folha) {
        caixa(y0, y1, 0, 1);
        g.fill();
      } else {
        g.save();
        g.translate(0, y0);
        const p = g.createPattern(t.face, 'repeat');
        p.setTransform(new DOMMatrix([1 / Q, 0, 0, (y1 - y0) / 40 / Q, -ox, 0]));
        g.fillStyle = p;
        g.fillRect(0, 0, T, y1 - y0);
        g.restore();
      }
    });
    const d = g.createLinearGradient(0, y0, 0, y1);
    d.addColorStop(0, t.folha ? 'rgba(4,14,2,.32)' : 'rgba(0,0,0,.30)');
    d.addColorStop(0.35, t.folha ? 'rgba(4,14,2,.22)' : 'rgba(0,0,0,.05)');
    d.addColorStop(1, t.folha ? 'rgba(2,8,0,.72)' : 'rgba(0,0,0,.52)');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = d;
    g.fillRect(-4, y0, FW, y1 - y0);
    g.globalCompositeOperation = 'source-over';
  }
  enche(t.topo, ox, oy, () => {
    caixa(0, ht, !(viz & 1), 0);
    g.fill();
  });
  g.fillStyle = t.luz;
  if (t.folha) {
    caixa(0, ht, !(viz & 1), 0);
    g.fill();
  } else g.fillRect(0, 0, T, ht);
  if (!t.folha) {
    /* quinas da pedra: claro em cima e na esquerda, escuro na direita e na dobra */
    g.fillStyle = 'rgba(255,255,240,.34)';
    if (!(viz & 1)) g.fillRect(0, 0, T, 1.6);
    if (!(viz & 8)) g.fillRect(0, 0, 1.6, ht);
    g.fillStyle = 'rgba(0,0,0,.42)';
    if (!(viz & 2)) g.fillRect(T - 1.6, 0, 1.6, baixo ? T + SOBE : ht);
    if (baixo) {
      g.fillStyle = 'rgba(255,255,240,.28)';
      g.fillRect(0, ht - 3, T, 1.6);
      g.fillStyle = 'rgba(0,0,0,.6)';
      g.fillRect(0, ht - 1.2, T, 2.4);
    }
  } else if (baixo) {
    g.fillStyle = 'rgba(0,10,0,.28)';
    g.fillRect(1, ht - 1, T - 2, 4);
  }
  /* raízes que descem pelo muro, com um fio de luz */
  if (t.raiz && baixo && fixo(x, y, 31) < 0.8) {
    const n = 1 + ((fixo(x, y, 32) * 2) | 0);
    for (let i = 0; i < n; i++) {
      const a = 5 + fixo(x, i, 33) * 22,
        b = a + (fixo(y, i, 34) - 0.5) * 16;
      for (const [w, cor] of [
        [5, '#0c0712'],
        [3.2, '#3a2640'],
        [1, i ? '#6a4a78' : '#b07aff'],
      ]) {
        g.strokeStyle = cor;
        g.lineWidth = w;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(a, 4);
        g.bezierCurveTo(a + 6, 18, b - 9, 30, b, T + SOBE - 1);
        g.stroke();
      }
    }
  }
  if (a === 'jardim' && fixo(x, y, 41) < 0.5) {
    /* espinheiro seco */
    g.strokeStyle = '#4a2c16';
    g.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      const X = 4 + fixo(x, i, 42) * 24,
        Y = 3 + fixo(y, i, 43) * 12;
      g.beginPath();
      g.moveTo(X, Y + 6);
      g.lineTo(X + (fixo(i, x) - 0.5) * 10, Y - 6);
      g.stroke();
    }
  }
  if (a === 'entrada' && fixo(x, y, 44) < 0.34)
    for (let i = 0; i < 3; i++) {
      const X = 5 + fixo(x, i, 45) * 22,
        Y = 4 + fixo(y, i, 46) * (baixo ? 40 : 22),
        cor = ['#ffd0e4', '#fff4c8', '#e0d0ff'][(fixo(x, y, 47) * 3) | 0];
      for (let k = 0; k < 5; k++) bola(g, X + Math.sin(k * 1.257) * 2, Y - Math.cos(k * 1.257) * 2, 1.4, 1.4, cor);
      bola(g, X, Y, 1.1, 1.1, '#ffb83a');
    }
  if (a === 'ruinas' && baixo && fixo(x, y, 48) < 0.4) {
    /* hera pendurada */
    for (let i = 0; i < 9; i++)
      bola(g, 6 + fixo(x, i, 49) * 20, ht - 2 + fixo(y, i, 50) * 24, 2.6, 2, ['#4f7a34', '#6f9a44', '#37602a'][i % 3]);
  }
  CUBO.set(ch, c);
  return c;
}

/* ---------- chão ---------- */
const PISO = {
  entrada: 'grama',
  jardim: 'folhas_outono',
  ruinas: 'pedra_musgo',
  raizes: 'grama_roxa',
  centro: 'laje_clara',
};
/* máscaras das áreas e das manchas: pequenas, feitas uma vez, e esticadas na hora de pintar (a divisa fica desmanchada) */
let MASC = null;
const LADR = new Map();
function mascaras() {
  if (MASC) return MASC;
  const ruido = (a, b, s) => (fixo(a >> 1, b >> 1, s) - 0.5) * 1.6,
    faz = (id, dentro) => {
      const m = tela(LB.W * 2, LB.H * 2),
        z = m.getContext('2d'),
        D = z.createImageData(m.width, m.height);
      for (let b = 0; b < m.height; b++)
        for (let a = 0; a < m.width; a++)
          D.data[(a + b * m.width) * 4 + 3] = 255 * dentro(a / 2 + 0.25, b / 2 + 0.25, a, b);
      z.putImageData(D, 0, 0);
      /* em que blocos ela aparece: os outros nem tentam pintar */
      const tem = new Set();
      for (let i = 3; i < D.data.length; i += 4)
        if (D.data[i]) {
          const x = ((i / 4) | 0) % m.width,
            y = Math.floor(i / 4 / m.width);
          for (const a of [-1, 1])
            for (const b of [-1, 1]) tem.add(Math.floor((x + a) / 2 / BL) + ',' + Math.floor((y + b) / 2 / BL));
        }
      return { id, m, tem };
    },
    area = a => faz(PISO[a], (X, Y, i, j) => (areaDe(X + ruido(i, j, 1), Y + ruido(i, j, 2)) === a ? 1 : 0)),
    mancha = (id, a, s, q) =>
      faz(id, (X, Y, i, j) => (areaDe(X, Y) === a && fixo(i >> 2, j >> 2, s) < q ? 0.35 + fixo(i, j, s + 1) * 0.6 : 0));
  return (MASC = [
    area('jardim'),
    area('ruinas'),
    area('raizes'),
    mancha('flores', 'entrada', 61, 0.34),
    mancha('terra', 'entrada', 62, 0.2),
    mancha('terra', 'jardim', 63, 0.4),
    mancha('palha', 'jardim', 64, 0.16),
    mancha('musgo', 'ruinas', 65, 0.3),
    mancha('laje_escura', 'ruinas', 66, 0.22),
    mancha('musgo', 'raizes', 67, 0.22),
    mancha('pedra_vulcanica', 'raizes', 68, 0.24),
    faz('laje_clara', (X, Y) => (areaDe(X, Y) === 'centro' ? 1 : 0)),
  ]);
}
const lad = id => {
    if (!LADR.has(id)) {
      const q = ladrilho(id);
      if (!q) return null; // a folha ainda não chegou: não guarda
      LADR.set(id, q);
    }
    return LADR.get(id);
  },
  /* piso como tinta. dx, dy: onde fica a origem do mundo na tela de pintura */
  pad = (g, id) => {
    const q = lad(id);
    if (!q) return FLOORS[id].c;
    const p = g.createPattern(q.c, 'repeat');
    p.setTransform(new DOMMatrix([1 / q.k, 0, 0, 1 / q.k, 0, 0]));
    return p;
  };
let AUX = null;
/* pinta um pedaço do chão: x0, y0, w, h em pontos do mundo; g já está com a origem do mundo no lugar. Vai em etapas (yield):
   o bloco que ainda não aparece é pintado um pouco por quadro, sem dar tranco */
function* pintaChao(g, K, x0, y0, w, h) {
  const W = LB.W * T,
    H = LB.H * T,
    toca = (x, y, r) => x + r > x0 && y + r > y0 && x - r < x0 + w && y - r < y0 + h;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'medium';
  g.fillStyle = '#05080a';
  g.fillRect(x0, y0, w, h);
  const a0 = Math.max(0, x0),
    b0 = Math.max(0, y0),
    a1 = Math.min(W, x0 + w),
    b1 = Math.min(H, y0 + h);
  if (a1 <= a0 || b1 <= b0) return;
  g.save();
  g.beginPath();
  g.rect(a0, b0, a1 - a0, b1 - b0);
  g.clip();
  g.fillStyle = pad(g, PISO.entrada);
  g.fillRect(a0, b0, a1 - a0, b1 - b0);
  const lw = Math.ceil((a1 - a0) * K),
    lh = Math.ceil((b1 - b0) * K);
  if (!AUX || AUX.width < lw || AUX.height < lh)
    AUX = tela(Math.max(lw, AUX ? AUX.width : 0), Math.max(lh, AUX ? AUX.height : 0));
  const x = AUX.getContext('2d');
  for (const q of mascaras()) {
    if (!q.tem.has(Math.floor((a0 + a1) / 2 / BP) + ',' + Math.floor((b0 + b1) / 2 / BP))) continue;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, lw, lh);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.setTransform(K, 0, 0, K, -a0 * K, -b0 * K);
    x.drawImage(q.m, 0, 0, W, H);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = pad(x, q.id);
    x.fillRect(a0, b0, a1 - a0, b1 - b0);
    g.drawImage(AUX, 0, 0, lw, lh, a0, b0, lw / K, lh / K);
    yield;
  }
  /* clareiras: roda de piso com beirada de pedra */
  const roda = (p, rx, ry, id, borda) => {
    if (!toca(p.x * T, p.y * T, rx + 12)) return;
    g.save();
    g.beginPath();
    g.ellipse(p.x * T, p.y * T, rx + 5, ry + 5, 0, 0, 6.3);
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fill();
    g.beginPath();
    g.ellipse(p.x * T, p.y * T, rx, ry, 0, 0, 6.3);
    g.fillStyle = pad(g, id);
    g.fill();
    if (borda) {
      g.lineWidth = 7;
      g.strokeStyle = '#2a2620';
      g.stroke();
      g.lineWidth = 5;
      g.strokeStyle = borda;
      g.setLineDash([11, 2.5]);
      g.stroke();
    }
    g.restore();
  };
  yield;
  for (const f of FOGOS) roda(f, 62, 50, 'terra', '#8a8070');
  roda(SELOS_LB[0], 70, 62, 'terra_arada', '');
  roda(SELOS_LB[1], 72, 62, 'marmore_verde', '#a8b088');
  roda(SELOS_LB[2], 70, 58, 'pedra_vulcanica', '#6a5490');
  roda(CENTRO, 116, 96, 'marmore_verde', '#d8c890');
  /* caminho da entrada */
  if (toca(ENTRADA.x * T, ENTRADA.y * T, 120)) {
    g.fillStyle = pad(g, 'calcamento');
    g.beginPath();
    g.roundRect((ENTRADA.x - 1.4) * T, (ENTRADA.y - 2.4) * T, 2.8 * T, 5 * T, 14);
    g.fill();
  }
  yield;
  /* água das ruínas */
  for (const i of AGUAS) {
    const m = meioCasa(i),
      X = m.x * T,
      Y = m.y * T;
    if (!toca(X, Y, 44)) continue;
    const forma = r => {
      g.beginPath();
      for (let k = 0; k <= 16; k++) {
        const a = (k / 16) * 6.2832,
          z = r + fixo(i, k % 16, 71) * 5,
          u = Math.cos(a),
          v = Math.sin(a),
          e = Math.pow(Math.abs(u) ** 4 + Math.abs(v) ** 4, -0.25);
        g.lineTo(X + u * z * e, Y + v * z * e);
      }
      g.closePath();
    };
    forma(27);
    g.fillStyle = 'rgba(20,22,16,.75)';
    g.fill();
    forma(24);
    g.fillStyle = pad(g, 'agua');
    g.fill();
    g.fillStyle = 'rgba(10,60,70,.35)';
    g.fill();
    g.strokeStyle = 'rgba(200,240,240,.35)';
    g.lineWidth = 1.4;
    g.stroke();
  }
  /* terra furada dos espinhos */
  for (const i of ESPINHOS) {
    const m = meioCasa(i);
    if (!toca(m.x * T, m.y * T, 40)) continue;
    const d = g.createRadialGradient(m.x * T, m.y * T, 8, m.x * T, m.y * T, 33);
    d.addColorStop(0, 'rgba(58,30,14,.78)');
    d.addColorStop(1, 'rgba(58,30,14,0)');
    g.fillStyle = d;
    g.fillRect(m.x * T - 33, m.y * T - 33, 66, 66);
    for (const [a, b] of furos(i)) {
      bola(g, a, b, 5, 3, 'rgba(0,0,0,.6)');
      bola(g, a, b - 0.6, 3.6, 2, '#1a0c06');
    }
  }
  /* enfeites de chão do editor */
  for (let i = 0; i < LB.CX * LB.CY; i++) {
    const m = meioCasa(i);
    if (!toca(m.x * T, m.y * T, 90)) continue;
    const E = ENF[areaDe(m.x, m.y)];
    if (!E || fixo(i, 80) > 0.68 || AGUAS.includes(i) || ESPINHOS.includes(i) || salaDaCasa(i % LB.CX, (i / LB.CX) | 0))
      continue;
    const s = E[(fixo(i, 81) * E.length) | 0],
      S = objSrc(s);
    if (!S) continue;
    g.globalAlpha = 0.9;
    drawObj(g, {
      s,
      x: m.x * T - S.r[2] / 2 + (fixo(i, 82) - 0.5) * 16,
      y: m.y * T - S.r[3] / 2 + (fixo(i, 83) - 0.5) * 16,
    });
    g.globalAlpha = 1;
  }
  yield;
  /* pedras soltas em cada casa, na cor da área */
  for (let i = 0; i < LB.CX * LB.CY; i++) {
    const m = meioCasa(i);
    if (fixo(i, 84) > 0.55 || !toca(m.x * T, m.y * T, 60) || AGUAS.includes(i) || ESPINHOS.includes(i)) continue;
    let k = 0;
    monte(
      g,
      () => fixo(i, k++, 85),
      (m.x + (fixo(i, 86) - 0.5) * 1.3) * T,
      (m.y + (fixo(i, 87) - 0.5) * 1.1) * T,
      3 + fixo(i, 88) * 4,
      PEDRA_LB[areaDe(m.x, m.y)] || PEDRA_LB.entrada,
    );
  }
  yield;
  /* banho de cor de cada área */
  for (const [a, b, r, cor] of [
    [0.5, 0.05, 0.46, 'rgba(40,16,90,.42)'],
    [0.02, 0.5, 0.34, 'rgba(110,50,10,.20)'],
    [0.98, 0.5, 0.34, 'rgba(10,60,80,.24)'],
  ]) {
    if (!toca(W * a, H * b, W * r)) continue;
    const d = g.createRadialGradient(W * a, H * b, 10, W * a, H * b, W * r);
    d.addColorStop(0, cor);
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(a0, b0, a1 - a0, b1 - b0);
  }
  if (PALCO) for (const o of PALCO.P) if (!o.pino && toca(o._b.cx, o._b.foot, 100)) sombraPe(g, o.pe);
  g.restore();
}
const PEDRA_LB = { entrada: [120, 120, 104], jardim: [126, 106, 82], ruinas: [104, 118, 116], raizes: [88, 76, 104] };
const ENF = {
  entrada: ['x:ch_flores_brancas', 'x:ch_flores_rosas', 'x:ch_petalas', 'x:ch_folhas_verdes'],
  jardim: ['x:ch_folhas', 'x:ch_folhas', 'x:ch_pedrinhas', 'x:ch_ossos'],
  ruinas: ['x:ch_rachadura', 'x:ch_pedrinhas', 'x:ch_poca', 'x:ch_folhas_verdes'],
  raizes: ['x:ch_folhas_roxas', 'x:ch_cascalho_roxo', 'x:ch_ossos', 'x:ch_flores_roxas'],
};
/* onde os espinhos saem, em cada casa */
export const furos = i => {
  const m = meioCasa(i);
  return Array.from({ length: 9 }, (_, k) => [
    (m.x - 0.62 + (k % 3) * 0.62) * T + (fixo(i, k, 72) - 0.5) * 9,
    (m.y - 0.55 + ((k / 3) | 0) * 0.55) * T + (fixo(i, k, 73) - 0.5) * 8,
  ]);
};

/* ---------- peças que não mudam ---------- */
/* em cima dos pinos (que são sempre parede) e nas clareiras. n = passa por cima da parede, não apaga quando a pessoa está atrás */
function pecas() {
  const L = [],
    P = (s, x, y, k) => L.push({ s, x, y, k }),
    /* [desenho, chance]; base = 1: fica de pé na frente do muro, no lugar dele */
    D = {
      entrada: [
        ['x:pl_topiaria_bola', 1],
        ['x:pl_topiaria_cone', 1],
        ['x:lanterna_dourada', 0],
        ['x:pl_topiaria_espiral', 1],
        ['x:pl_roseira', 0],
      ],
      jardim: [
        ['x:arvore_morta', 0],
        ['x:corvo', 0],
        ['x:lapide', 1],
        ['x:lanterna_vermelha', 0],
        ['x:corvo', 0],
      ],
      ruinas: [
        ['x:mr_musgo_pilar', 1],
        ['x:lz_tocha_azul', 0],
        ['x:mr_musgo_pilar', 1],
        ['columnR', 1],
        ['x:gargula', 0],
      ],
      raizes: [
        ['x:mr_escuro_pilar', 1],
        ['x:braseiro_roxo', 0],
        ['x:coluna_arcana', 1],
        ['x:cogumelo_luz', 0],
        ['x:mr_escuro_pilar', 1],
      ],
      centro: [['x:mr_claro_pilar', 1]],
    };
  for (let y = 0; y < LB.H; y += 3)
    for (let x = 0; x < LB.W; x += 3) {
      if (!pino(x, y) || x === 0 || x === LB.W - 1) continue;
      const a = areaDe(x + 0.5, y + 0.5),
        canto =
          salaDaCasa(Math.min(LB.CX - 1, x / 3), Math.min(LB.CY - 1, y / 3)) ||
          salaDaCasa(Math.max(0, x / 3 - 1), Math.max(0, y / 3 - 1));
      if (fixo(x, y, 90) > (canto ? 0.5 : 0.2)) continue;
      const E = D[a],
        [s, base] = E[(fixo(x, y, 91) * E.length) | 0];
      P(s, x + 0.5, y + (base ? 1.02 : 0.22), (y + 1) * T + 1);
    }
  /* quatro cantos do coração */
  const [cx, cy, w, h] = SALAS_LB.centro;
  for (const [a, b] of [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ])
    P('x:mr_claro_torre', (cx + a) * 3 + 0.5, (cy + b) * 3 + 1.05, ((cy + b) * 3 + 1) * T + 2);
  for (const [a, b, s] of [
    [-3.4, -2.6, 'x:lz_tocha_azul'],
    [3.4, -2.6, 'x:lz_tocha_azul'],
    [-3.5, 3.2, 'x:pl_canteiro_azul'],
    [3.5, 3.2, 'x:pl_canteiro_azul'],
  ])
    P(s, CENTRO.x + a, CENTRO.y + b);
  /* entrada */
  P('x:lanterna_dourada', ENTRADA.x - 2.3, ENTRADA.y + 1.4);
  P('x:lanterna_dourada', ENTRADA.x + 2.3, ENTRADA.y + 1.4);
  P('x:pl_canteiro_redondo', ENTRADA.x - 3.4, ENTRADA.y - 1.4);
  P('x:pl_canteiro_redondo', ENTRADA.x + 3.4, ENTRADA.y - 1.4);
  /* jardim do guardião */
  const [J, R, Z] = SELOS_LB;
  P('x:pl_carnivora', J.x - 1.7, J.y - 1.2);
  P('x:pl_carnivora', J.x + 1.7, J.y - 1.2);
  P('x:pl_samambaia', J.x - 1.9, J.y + 2.2);
  P('bones', J.x + 1.6, J.y + 2);
  /* ruínas: as quatro estátuas e a pedra da ordem */
  ESTATUAS.forEach((e, i) =>
    P(['x:estatua_cavaleiro', 'x:gargula', 'x:estatua_rei', 'x:obelisco'][i], e.x, e.y + 0.25),
  );
  P('x:pedra_runica', R.x, R.y + 0.3);
  /* raízes: o círculo de pedras */
  P('x:en_circulo_pedras', Z.x, Z.y - 0.3);
  P('x:cristal_roxo', Z.x - 2.1, Z.y + 2.2);
  P('x:cogumelo_luz', Z.x + 2, Z.y + 2.2);
  /* mato baixo encostado nos cantos das casas */
  const MATO = {
    entrada: ['mushR', 'x:pl_samambaia', 'bush5'],
    jardim: ['bones', 'x:toco_machado', 'x:lapide_quebrada'],
    ruinas: ['x:pl_samambaia', 'urn0', 'x:coluna_quebrada'],
    raizes: ['x:cogumelo_luz', 'mushG', 'x:velas'],
  };
  for (let i = 0; i < LB.CX * LB.CY; i++) {
    const m = meioCasa(i),
      E = MATO[areaDe(m.x, m.y)];
    if (!E || fixo(i, 95) > 0.13 || AGUAS.includes(i) || ESPINHOS.includes(i) || salaDaCasa(i % LB.CX, (i / LB.CX) | 0))
      continue;
    P(E[(fixo(i, 96) * E.length) | 0], m.x + (fixo(i, 97) < 0.5 ? -0.62 : 0.62), m.y - 0.42);
  }
  return L;
}

/* ---------- palco ----------
   O que não se mexe (chão, paredes já vistas e peças) fica guardado em blocos prontos, no tamanho exato da tela. A cada
   quadro só os blocos são colados; por cima de cada pessoa ou bicho volta só o pedaço de parede que passa na frente. */
let PALCO = null;
export function lbPalco() {
  if (PALCO) return PALCO;
  const P = pecas()
      .map(o => {
        const S = objSrc(o.s);
        if (!S) return null;
        const q = { s: o.s, x: o.x * T - S.r[2] / 2, y: o.y * T - 5 - S.r[3], peca: 1 };
        q._b = objBox(q);
        q.k = o.k ?? o.y * T - 5;
        q.pino = o.k != null;
        q.pe = { s: o.s, x: o.x, y: o.y, w: 1 };
        return q;
      })
      .filter(Boolean)
      .sort((a, b) => a.k - b.k),
    M = { objs: P, lights: [], flames: [] };
  luzesObj(M);
  PALCO = {
    C: { W: LB.W, H: LB.H, tema: 'labirinto' },
    P,
    chamas: M.fo,
    luzes: M.lo.map(l => ({
      x: l.x,
      y: l.y,
      r: l.r * 0.8,
      c: '#' + l.c.map(v => (v | 0).toString(16).padStart(2, '0')).join(''),
    })),
    B: new Map(),
    q: 0,
    n: 0,
  };
  PALCO.ar = ares(PALCO.C);
  /* a segunda folha de pisos pode chegar um pouco depois */
  if (!pisoIm(FLOORS.musgo)) {
    const p = PALCO,
      t = setInterval(() => {
        if (!pisoIm(FLOORS.musgo)) return;
        clearInterval(t);
        if (PALCO !== p) return;
        for (const k in TEX) delete TEX[k];
        CUBO.clear();
        p.entrou = 0;
        p.B.clear();
      }, 150);
    setTimeout(() => clearInterval(t), 15000);
  }
  return PALCO;
}
/* solta a memória quando ninguém está no labirinto */
export function lbSolta() {
  if (PALCO) for (const b of PALCO.B.values()) for (const c of [b.chao, b.c]) if (c) c.width = c.height = 1;
  PALCO = null;
  AUX = null;
  CUBO.clear();
  for (const k in TEX) delete TEX[k];
}
/* mudou a parede do quadro (x, y): refaz os blocos onde ela aparece. Sem quadro: todos */
export function lbSuja(p, x, y) {
  if (x == null) {
    for (const b of p.B.values()) b.sujo = 1;
    return;
  }
  for (const [a, c] of [
    [x - 1, y - 2],
    [x + 1, y - 2],
    [x - 1, y + 1],
    [x + 1, y + 1],
  ]) {
    const b = p.B.get(Math.floor(a / BL) + ',' + Math.floor(c / BL));
    if (b) b.sujo = 1;
  }
}
function* chaoDe(p, b) {
  const K = p.k,
    c = tela(b.larg, b.alt),
    g = c.getContext('2d', { alpha: false });
  g.setTransform(K, 0, 0, K, -b.px, -b.py);
  yield* pintaChao(g, K, b.px / K, b.py / K, b.larg / K, b.alt / K);
  b.chao = c;
  b.et = null;
}
/* anda uma etapa do bloco. Devolve verdadeiro quando o chão dele está pronto */
function etapa(p, b) {
  if (b.chao) return true;
  (b.et = b.et || chaoDe(p, b)).next();
  return !!b.chao;
}
function faz(p, b, par) {
  const K = p.k,
    X = b.x * BP,
    Y = b.y * BP,
    L = b.larg,
    A = b.alt;
  while (!etapa(p, b));
  b.c = b.c || tela(L, A);
  const g = b.c.getContext('2d', { alpha: false });
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(b.chao, 0, 0);
  g.setTransform(K, 0, 0, K, -b.px, -b.py);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'medium';
  for (const i of AGUAS) {
    const m = meioCasa(i);
    if (
      m.x * T > X - 40 &&
      m.x * T < X + BP + 40 &&
      m.y * T > Y - 40 &&
      m.y * T < Y + BP + 40 &&
      !(p.queb && p.queb.has(i))
    )
      lbTabua(g, i);
  }
  const P = p.P.filter(
    o => o._b.x < X + BP + 2 && o._b.x + o._b.w > X - 2 && o._b.y < Y + BP + 2 && o._b.y + o._b.h > Y - 2,
  );
  let n = 0;
  for (let y = Math.max(0, b.y * BL - 1); y <= Math.min(LB.H - 1, b.y * BL + BL + 1); y++) {
    while (n < P.length && P[n].k < (y + 1) * T - 6) drawObj(g, P[n++]);
    for (let x = Math.max(0, b.x * BL - 1); x <= Math.min(LB.W - 1, b.x * BL + BL); x++)
      if (par(x, y)) lbParede(g, x, y, par);
  }
  while (n < P.length) drawObj(g, P[n++]);
  b.sujo = 0;
}
/* cola os blocos da vista. q = pontos de tela por ponto do mundo; g fica com a origem do mundo */
export function lbFundo(g, p, q, ox, oy, vw, vh, par, calma) {
  const K = Math.min(3, q);
  if (p.q !== q) {
    p.B.clear();
    p.q = q;
    p.k = K;
    p.entrou = 0;
  }
  p.n++;
  const x0 = Math.floor(ox / BP),
    y0 = Math.floor(oy / BP),
    x1 = Math.floor((ox + vw) / BP),
    y1 = Math.floor((oy + vh) / BP),
    dx = Math.round(ox * q),
    dy = Math.round(oy * q);
  let fiz = 0;
  const acha = (x, y) => {
    const ch = x + ',' + y;
    let b = p.B.get(ch);
    if (!b) {
      const px = Math.round(x * BP * K),
        py = Math.round(y * BP * K);
      p.B.set(
        ch,
        (b = {
          x,
          y,
          px,
          py,
          larg: Math.round((x + 1) * BP * K) - px,
          alt: Math.round((y + 1) * BP * K) - py,
          sujo: 1,
        }),
      );
    }
    b.n = p.n;
    return b;
  };
  /* acabou de entrar: monta o que aparece aos poucos, sem congelar a tela. Quem chama mostra o aviso enquanto isso */
  if (calma && !p.entrou) {
    const t0 = performance.now();
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (x < 0 || y < 0 || x * BL >= LB.W || y * BL >= LB.H) continue;
        const b = acha(x, y);
        while (!etapa(p, b)) if (performance.now() - t0 > 14) return false;
        if (b.sujo) faz(p, b, par);
        if (performance.now() - t0 > 14 && (x < x1 || y < y1)) return false;
      }
    p.entrou = 1;
  }
  /* quando as paredes mudam, vários blocos mudam juntos: refaz alguns por quadro (o desenho anterior fica um instante) */
  const ini = performance.now();
  const pega = (x, y) => {
    const b = acha(x, y);
    if (b.sujo && !(calma && b.c && performance.now() - ini > 9)) {
      faz(p, b, par);
      fiz++;
    }
    return b;
  };
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = K !== q;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (x < 0 || y < 0 || x * BL >= LB.W || y * BL >= LB.H) continue;
      const b = pega(x, y);
      if (K === q) g.drawImage(b.c, b.px - dx, b.py - dy);
      else
        g.drawImage(
          b.c,
          Math.round(x * BP * q) - dx,
          Math.round(y * BP * q) - dy,
          Math.ceil(b.larg * (q / K)) + 1,
          Math.ceil(b.alt * (q / K)) + 1,
        );
    }
  g.setTransform(q, 0, 0, q, -dx, -dy);
  /* com o quadro livre, adianta um bloco da volta, para onde a pessoa pode ir */
  if (!fiz)
    volta: for (let y = y0 - 1; y <= y1 + 1; y++)
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        if (x < 0 || y < 0 || x * BL >= LB.W || y * BL >= LB.H) continue;
        const b = p.B.get(x + ',' + y);
        if (b && !b.sujo) {
          b.n = p.n;
          continue;
        }
        /* um pedacinho por quadro: primeiro o chão, em etapas; depois as paredes */
        const v = acha(x, y);
        if (v.chao) pega(x, y);
        else etapa(p, v);
        break volta;
      }
  if (p.B.size > 36)
    for (const [ch, b] of p.B)
      if (b.n < p.n - 60) {
        for (const c of [b.c, b.chao]) if (c) c.width = 1;
        p.B.delete(ch);
        break;
      }
  return true;
}
/* paredes e peças que passam na frente de quem está na lista (ordenada por k): entram na mesma fila */
export function lbFrente(p, L, par) {
  const V = new Set(),
    R = [];
  for (const e of L) {
    if (!e.cx) continue;
    const [x0, y0, x1] = [e.cx - e.lw, e.k - e.lh, e.cx + e.lw],
      a0 = Math.floor(x0 / T),
      a1 = Math.floor(x1 / T);
    for (let y = Math.max(0, Math.ceil((e.k + 6) / T) - 1); y * T - SOBE < e.k + 14 && y < LB.H; y++)
      for (let x = Math.max(0, a0); x <= a1 && x < LB.W; x++) {
        const i = x + y * LB.W;
        if (V.has(i) || !par(x, y)) continue;
        V.add(i);
        R.push({ mx: x, my: y, k: (y + 1) * T - 6 });
      }
    for (const o of p.P)
      if (o.k > e.k && !V.has(o) && o._b.x < x1 && o._b.x + o._b.w > x0 && o._b.y < e.k + 14 && o._b.y + o._b.h > y0) {
        V.add(o);
        R.push(o);
      }
  }
  /* uma parede que voltou não pode tapar a peça que está na frente dela */
  for (const w of [...R])
    if (w.mx != null)
      for (const o of p.P)
        if (
          o.k > w.k &&
          !V.has(o) &&
          o._b.x < w.mx * T + T + 4 &&
          o._b.x + o._b.w > w.mx * T - 4 &&
          o._b.y < w.my * T + T + 16 &&
          o._b.y + o._b.h > w.my * T - SOBE
        ) {
          V.add(o);
          R.push(o);
        }
  return R;
}
/* parede do quadro (x, y). par(x, y) = é parede? */
const AREA_Q = new Map();
export function lbParede(g, x, y, par) {
  const i = x + y * LB.W;
  let a = AREA_Q.get(i);
  if (!a) {
    a = areaDe(x + 0.5, y + 0.5);
    if (
      a !== 'centro' &&
      [-1, 1].some(d => areaDe(x + 0.5 + d, y + 0.5) === 'centro' || areaDe(x + 0.5, y + 0.5 + d) === 'centro')
    )
      a = 'centro';
    AREA_Q.set(i, a);
  }
  const viz = (par(x, y - 1) ? 1 : 0) | (par(x + 1, y) ? 2 : 0) | (par(x, y + 1) ? 4 : 0) | (par(x - 1, y) ? 8 : 0);
  g.drawImage(cubo(a, x, y, viz), x * T - 4, y * T - SOBE, FW, FH);
}
/* tábuas por cima da água, até alguém passar */
function lbTabua(g, i) {
  const m = meioCasa(i),
    X = m.x * T,
    Y = m.y * T,
    dt = fixo(i, 98) < 0.5;
  g.save();
  g.translate(X, Y);
  if (dt) g.rotate(1.5708);
  for (let k = -3; k <= 3; k++) {
    g.fillStyle = 'rgba(0,0,0,.4)';
    g.fillRect(k * 8.6 - 3.6, -17, 8.4, 37);
    g.fillStyle = ['#8a5f34', '#9a6c3c', '#7a522c'][(k + 3) % 3];
    g.fillRect(k * 8.6 - 4, -19 + (fixo(i, k + 9) - 0.5) * 4, 7.6, 37);
    g.fillStyle = 'rgba(255,230,180,.22)';
    g.fillRect(k * 8.6 - 4, -19 + (fixo(i, k + 9) - 0.5) * 4, 1.4, 37);
  }
  for (const b of [-12, 12]) {
    g.fillStyle = '#4a3018';
    g.fillRect(-31, b - 1.6, 62, 3.2);
    g.fillStyle = '#c8b890';
    for (let k = -3; k <= 3; k++) g.fillRect(k * 8.6 - 0.8, b - 0.8, 1.6, 1.6);
  }
  g.restore();
}
/* espinhos de uma casa. f = 0 a 1, quanto saíram */
export function lbEspinhos(g, i, f, treme) {
  for (const [x, y] of furos(i)) {
    if (f <= 0.02) {
      if (treme) bola(g, x + Math.sin(now / 24 + x) * 1.4, y - 1, 2.4, 1.6, '#c88a4a');
      continue;
    }
    const h = 25 * f;
    g.fillStyle = '#241206';
    g.beginPath();
    g.moveTo(x - 4.4, y + 1);
    g.lineTo(x + 1, y - h - 1.5);
    g.lineTo(x + 4.4, y + 1);
    g.fill();
    g.fillStyle = '#8a5a30';
    g.beginPath();
    g.moveTo(x - 3, y);
    g.lineTo(x + 0.8, y - h);
    g.lineTo(x + 3, y);
    g.fill();
    g.fillStyle = '#f0d8a8';
    g.beginPath();
    g.moveTo(x - 0.4, y - h * 0.5);
    g.lineTo(x + 0.8, y - h);
    g.lineTo(x + 1.6, y - h * 0.5);
    g.fill();
  }
}
/* selo: disco de pedra com o sinal da área, flutuando na origem */
export function lbSelo(g, i, z = 1) {
  const c = SELOS_LB[i].c;
  g.save();
  g.scale(z, z);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.75 + 0.15 * Math.sin(now / 240);
  g.drawImage(glowTex(c), -30, -30, 60, 60);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  bola(g, 0, 0, 11.5, 11.5, '#1a1410');
  bola(g, 0, 0, 10, 10, '#6a6256');
  bola(g, -0.6, -0.8, 8.4, 8.4, '#8a8272');
  g.strokeStyle = g.fillStyle = c;
  g.lineWidth = 2;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  if (i === 0) {
    g.moveTo(0, 5.5);
    g.quadraticCurveTo(7, 0, 0, -6);
    g.quadraticCurveTo(-7, 0, 0, 5.5);
    g.moveTo(0, 6);
    g.lineTo(0, -2);
  } else if (i === 1)
    for (const y of [-3.4, 0.4, 4.2]) {
      g.moveTo(-5.4, y);
      g.quadraticCurveTo(-2.7, y - 3, 0, y);
      g.quadraticCurveTo(2.7, y + 3, 5.4, y);
    }
  else
    for (const a of [-0.9, 0, 0.9]) {
      g.moveTo(0, -5.5);
      g.quadraticCurveTo(a * 1.5, 0, a * 5.5, 5.5);
    }
  g.stroke();
  g.restore();
}
/* o portal do coração. f = 0 fechado a 1 aberto; n = quantos selos já chegaram */
let PORT = null;
export function lbPortal(g, f, n) {
  const X = CENTRO.x * T,
    Y = (CENTRO.y - 0.35) * T;
  if (!PORT) {
    const S = objSrc('x:portal_rachado');
    if (!S) return;
    PORT = { s: 'x:portal_rachado', x: X - S.r[2] / 2, y: Y - S.r[3], w: S.r[2], h: S.r[3] };
    PORT._b = objBox(PORT);
  }
  drawObj(g, PORT);
  const cx = X + 2,
    cy = Y - 76;
  if (f < 1) {
    /* porta de pedra que some conforme abre */
    g.save();
    g.globalAlpha = 1 - f * 0.75;
    g.beginPath();
    g.moveTo(cx - 50, Y - 26);
    g.lineTo(cx - 50, cy + 2);
    g.bezierCurveTo(cx - 50, cy - 66, cx + 50, cy - 66, cx + 50, cy + 2);
    g.lineTo(cx + 50, Y - 26);
    g.closePath();
    const d = g.createLinearGradient(0, cy - 50, 0, Y - 26);
    d.addColorStop(0, '#4a4458');
    d.addColorStop(1, '#241f30');
    g.fillStyle = d;
    g.fill();
    g.strokeStyle = '#120e1a';
    g.lineWidth = 2;
    g.beginPath();
    for (const y of [cy - 22, cy + 6, cy + 32]) {
      g.moveTo(cx - 49, y);
      g.lineTo(cx + 49, y);
    }
    g.moveTo(cx, cy - 48);
    g.lineTo(cx, Y - 27);
    g.stroke();
    g.restore();
  }
  /* três encaixes */
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(cx + (i - 1) * 30, cy + (i === 1 ? -12 : 0));
    if (n & (1 << i)) lbSelo(g, i, 0.95);
    else {
      bola(g, 0, 0, 10, 10, '#0c0a12');
      g.strokeStyle = '#7a7090';
      g.lineWidth = 1.6;
      g.stroke();
    }
    g.restore();
  }
  if (f > 0) {
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.25 + 0.55 * f;
    const r = 70 + 14 * Math.sin(now / 200);
    g.drawImage(glowTex('#d08aff'), cx - r, cy - r + 8, r * 2, r * 2);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
}
