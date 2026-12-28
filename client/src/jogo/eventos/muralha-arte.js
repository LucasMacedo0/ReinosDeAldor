/* Desenhos de A MURALHA: o chão dos três caminhos e do pátio, a muralha em três estados, a Chama, as balistas e as armadilhas. */
import './sobrevivencia-arte.js'; // ordem de carga
import { detalhaChao } from './detalhes-chao.js';
import { now } from '../../core/estado.js';
import { FLOORS } from '../../dados/pisos.js';
import { flames, gq } from '../../motor/desenho/quadro.js';
import { glowTex } from '../../motor/efeitos/particulas.js';
import { sorteio } from '../../compartilhado/cenarios.js';
import { BALISTAS, LADOS, MR, mrPecas } from '../../compartilhado/muralha-mapa.js';
import { ladrilho, mancha, sombraPe } from './sobrevivencia-arte.js';

const T = 32,
  MX = 64,
  MY = 112,
  MB = 128;
const tela = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
const bola = (g, x, y, rx, ry, cor) => {
  g.fillStyle = cor;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 6.2832);
  g.fill();
};

/* ---------- chão ---------- */
function pinta(C, K) {
  const W = C.W * T,
    H = C.H * T,
    c = tela((W + MX * 2) * K, (H + MY + MB) * K),
    g = c.getContext('2d', { alpha: false }),
    R = sorteio(515),
    L = new Map(),
    lad = id => {
      if (!L.has(id)) L.set(id, ladrilho(id));
      return L.get(id);
    },
    piso = (id, x, y, w, h) => {
      const q = lad(id);
      if (q) {
        const p = g.createPattern(q.c, 'repeat');
        p.setTransform(new DOMMatrix([1 / q.k, 0, 0, 1 / q.k, 0, 0]));
        g.fillStyle = p;
      } else g.fillStyle = FLOORS[id].c;
      g.fillRect(x, y, w, h);
    },
    borra = (id, x, y, r) => mancha(g, lad(id), R, x * T, y * T, r * T);
  g.imageSmoothingQuality = 'high';
  g.setTransform(K, 0, 0, K, MX * K, MY * K);
  piso('floresta', -MX, -MY, W + MX * 2, H + MY + MB);
  /* o pântano */
  for (let i = 0; i < 30; i++) borra('musgo', R() * 13, 4 + R() * 10, 1.6 + R() * 1.6);
  for (let i = 0; i < 9; i++) {
    const x = (1.5 + R() * 11.5) * T,
      y = (5.4 + R() * 7) * T,
      r = 22 + R() * 34;
    g.save();
    g.translate(x, y);
    g.scale(1, 0.5);
    for (const [k, cor] of [
      [1.16, 'rgba(20,26,10,.55)'],
      [1, '#3c4a24'],
      [0.8, '#4c5e30'],
    ])
      bola(g, 0, 0, r * k, r * k, cor);
    g.globalAlpha = 0.35;
    bola(g, -r * 0.3, -r * 0.3, r * 0.34, r * 0.16, '#a8c878');
    g.restore();
  }
  /* a estrada: terra batida com marcas de roda */
  for (let y = -3; y < 15; y += 0.9) borra('terra', 22 + Math.sin(y / 3.4) * 0.8, y, 3.1);
  g.strokeStyle = 'rgba(50,30,14,.32)';
  g.lineWidth = 5;
  for (const d of [-26, 26]) {
    g.beginPath();
    for (let y = -90; y <= 15 * T; y += 12) g.lineTo(22 * T + Math.sin(y / T / 3.4) * 26 + d, y);
    g.stroke();
  }
  /* a trilha das pedras */
  for (let i = 0; i < 26; i++) borra('cascalho', 30 + R() * 13, 3 + R() * 11.5, 1.7 + R() * 1.4);
  for (let y = -2; y < 15; y += 1) borra('pedra_musgo', 36.5 + Math.sin(y) * 1.2, y, 1.9);
  /* terra pisada no pé da muralha */
  for (let x = 1; x < 44; x += 1.6) borra('terra', x, 14.2 + R() * 0.5, 1.5);
  /* o pátio */
  piso('laje_escura', -MX, MR.MURO * T, W + MX * 2, H + MB - MR.MURO * T);
  for (let i = 0; i < 26; i++)
    borra(R() < 0.5 ? 'pedra_musgo' : 'grama_seca', R() * 44, 19 + R() * 13, 0.8 + R() * 1.2);
  /* roda de pedra em volta da Chama e caminhos até ela */
  g.save();
  g.translate(MR.chama.x * T, (MR.chama.y - 0.4) * T);
  g.scale(1, 0.62);
  g.lineWidth = 30;
  g.strokeStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.arc(0, 6, 98, 0, 7);
  g.stroke();
  g.strokeStyle = '#8a8272';
  g.lineWidth = 26;
  g.beginPath();
  g.arc(0, 0, 98, 0, 7);
  g.stroke();
  g.strokeStyle = '#b0a78f';
  g.lineWidth = 19;
  g.setLineDash([22, 4]);
  g.stroke();
  g.restore();
  /* campo de batalha em cima, pátio gasto embaixo */
  const pes = C.O.filter(o => o.w).map(o => [o.x * T, o.y * T]);
  detalhaChao(g, sorteio(1621), 'muralha', [0, 0, W, 14.6 * T], { pes: pes.filter(p => p[1] < 14.6 * T), q: 1.5 });
  detalhaChao(g, sorteio(1622), 'muralha', [0, MR.PATIO * T + 20, W, H], {
    livre: (x, y) => Math.hypot(x - MR.chama.x * T, (y - MR.chama.y * T) / 0.62) > 130,
    pes: pes.filter(p => p[1] > MR.PATIO * T),
  });
  /* a borda de fora escurece */
  for (const [x0, y0, x1, y1] of [
    [T * 1.6, 0, -MX, 0],
    [W - T * 1.6, 0, W + MX, 0],
    [0, T * 2.6, 0, -MY],
    [0, H - T * 1.4, 0, H + MB],
  ]) {
    const d = g.createLinearGradient(x0, y0, x1, y1);
    d.addColorStop(0, 'rgba(8,8,10,0)');
    d.addColorStop(1, 'rgba(6,6,10,.94)');
    g.fillStyle = d;
    g.fillRect(-MX, -MY, W + MX * 2, H + MY + MB);
  }
  for (const o of C.O) if (o.w) sombraPe(g, o);
  return c;
}
/* árvores fechando a mata em cima e dos lados; embaixo, só coisa baixa */
function beira() {
  const R = sorteio(88),
    L = [],
    um = q => q[(R() * q.length) | 0];
  for (let x = -1; x < MR.W + 1; x += 1.5 + R() * 0.7)
    L.push({
      s: um(x < 14 ? ['x:arvore_morta', 'big3', 'big4'] : ['pine1', 'big2', 'oak', 'tall1']),
      x,
      y: 0.9 + R() * 0.4,
      w: 0,
    });
  for (const lado of [0.2, MR.W - 0.2])
    for (let y = 3; y < MR.MURO - 1; y += 1.8 + R())
      L.push({ s: um(['pine1', 'tall1', 'x:arvore_morta']), x: lado, y, w: 0 });
  for (let x = -0.5; x < MR.W + 1; x += 2.6)
    L.push({ s: um(['rcluster0', 'bush4', 'mboulder0']), x, y: MR.H - 0.6, w: 0 });
  return L;
}
export const muCenario = () => ({
  tema: 'muralha',
  W: MR.W,
  H: MR.H,
  modo: 'muralha',
  semente: 1,
  O: mrPecas(),
  M: [],
  beira: beira(),
  pinta,
});

/* ---------- a muralha ---------- */
/* cada trecho é pintado uma vez por estado: 0 inteiro, 1 rachado, 2 no chão */
const MUROS = new Map(),
  AL = 118; // altura da figura; o piso de cima começa em 32
function pedras(g, x, y, w, h, base, R, a = 0.16) {
  g.fillStyle = base;
  g.fillRect(x, y, w, h);
  const f = 11;
  for (let j = 0; j * f < h; j++)
    for (let i = -1; i * 24 < w; i++) {
      const X = x + i * 24 + (j % 2) * 12,
        Y = y + j * f,
        x0 = Math.max(x, X + 1),
        x1 = Math.min(x + w, X + 23),
        y1 = Math.min(y + h, Y + f - 1);
      if (x1 <= x0 || y1 <= Y) continue;
      g.fillStyle = R() < 0.5 ? `rgba(255,244,220,${R() * a})` : `rgba(10,8,20,${R() * a * 1.5})`;
      g.fillRect(x0, Y, x1 - x0, y1 - Y);
      g.fillStyle = 'rgba(255,248,230,.12)';
      g.fillRect(x0, Y, x1 - x0, 1);
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.fillRect(x0, y1, x1 - x0, 1);
    }
}
function ameias(g, x0, x1, y) {
  for (let x = x0; x < x1 - 6; x += 22) {
    const w = Math.min(14, x1 - x);
    g.fillStyle = '#3a3642';
    g.fillRect(x, y, w, 20);
    g.fillStyle = '#8d8796';
    g.fillRect(x + 1, y + 1, w - 2, 6);
    g.fillStyle = '#6d6777';
    g.fillRect(x + 1, y + 7, w - 2, 12);
  }
}
function trecho(l, est) {
  const k = l + ':' + est;
  if (MUROS.has(k)) return MUROS.get(k);
  const D = LADOS[l],
    x0 = D.x0 * T,
    w = (D.x1 - D.x0 + 1) * T,
    q = 2,
    faz = h => {
      const c = tela(w * q, h * q),
        g = c.getContext('2d');
      g.scale(q, q);
      return [c, g];
    },
    [c, g] = faz(AL),
    [f, a] = faz(40),
    R = sorteio(70 + l);
  if (est < 2) {
    /* piso de cima, face de dentro e sombra no pátio */
    pedras(g, 0, 0, w, 64, '#7a7484', R, 0.1);
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fillRect(0, 0, w, 9);
    pedras(g, 0, 64, w, 32, '#4c4656', R);
    g.fillStyle = '#9a94a2';
    g.fillRect(0, 61, w, 4);
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.fillRect(0, 65, w, 3);
    const d = g.createLinearGradient(0, 96, 0, AL);
    d.addColorStop(0, 'rgba(0,0,0,.5)');
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(0, 96, w, AL - 96);
    /* porta no meio do portão, escada nos outros */
    if (l === 1) {
      const x = 21 * T - x0;
      g.fillStyle = '#2a2024';
      g.fillRect(x - 6, 0, 76, 98);
      g.fillStyle = '#6d4a28';
      g.fillRect(x, 0, 64, 98);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? 'rgba(0,0,0,.18)' : 'rgba(255,220,160,.08)';
        g.fillRect(x + i * 8, 0, 7, 98);
      }
      g.fillStyle = '#3a3238';
      for (const y of [6, 48, 88]) g.fillRect(x, y, 64, 5);
      g.fillStyle = '#c89a4a';
      for (const y of [8, 50, 90]) for (let i = 0; i < 4; i++) g.fillRect(x + 6 + i * 16, y, 2, 2);
    } else {
      const x = (l ? 36 : 7) * T - x0;
      for (let i = 0; i < 5; i++) {
        g.fillStyle = `hsl(260 8% ${62 - i * 5}%)`;
        g.fillRect(x + 1, 62 + i * 7.4, 30, 7.4);
        g.fillStyle = 'rgba(0,0,0,.4)';
        g.fillRect(x + 1, 68.4 + i * 7.4, 30, 1.2);
      }
      g.fillStyle = '#3a3642';
      g.fillRect(x - 3, 62, 4, 38);
      g.fillRect(x + 31, 62, 4, 38);
    }
    ameias(a, 2, w, 4);
    a.fillStyle = 'rgba(0,0,0,.35)';
    a.fillRect(0, 23, w, 4);
    if (est) {
      /* rachaduras e pedaços faltando */
      for (let i = 0; i < 9; i++) {
        let x = R() * w,
          y = R() * 20;
        g.strokeStyle = '#17131f';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        for (let j = 0; j < 6; j++) g.lineTo((x += (R() - 0.5) * 26), (y += 8 + R() * 6));
        g.stroke();
      }
      a.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 5; i++) {
        a.beginPath();
        a.ellipse(R() * w, 2, 16 + R() * 16, 10 + R() * 9, 0, 0, 7);
        a.fill();
      }
      a.globalCompositeOperation = 'source-over';
    }
  } else {
    /* entulho */
    for (let i = 0; i < 150; i++) {
      const x = R() * w,
        y = 8 + R() * 92,
        r = 4 + R() * 11,
        cor = ['#6d6777', '#575162', '#827c8c', '#4a4454'][(R() * 4) | 0];
      bola(g, x + 2, y + 3, r, r * 0.6, 'rgba(0,0,0,.4)');
      g.fillStyle = cor;
      g.beginPath();
      for (let j = 0; j < 6; j++) {
        const z = (j / 6) * 6.28 + R() * 0.5,
          e = r * (0.75 + R() * 0.3);
        g.lineTo(x + Math.cos(z) * e, y + Math.sin(z) * e * 0.72);
      }
      g.fill();
      bola(g, x - r * 0.2, y - r * 0.25, r * 0.4, r * 0.2, 'rgba(255,250,240,.16)');
    }
  }
  const s = { c, f, x: x0, w };
  MUROS.set(k, s);
  return s;
}
/* as duas torres: seguram a balista e nunca caem */
let TORRE = null;
function torre() {
  if (TORRE) return TORRE;
  const c = tela(144 * 2, 150 * 2),
    g = c.getContext('2d'),
    R = sorteio(9);
  g.scale(2, 2);
  bola(g, 72, 118, 62, 20, 'rgba(0,0,0,.4)');
  g.save();
  g.beginPath();
  g.rect(20, 50, 104, 60);
  g.ellipse(72, 110, 52, 16, 0, 0, 7);
  g.clip();
  pedras(g, 16, 46, 112, 84, '#453f50', R);
  const d = g.createLinearGradient(20, 0, 124, 0);
  d.addColorStop(0, 'rgba(0,0,0,.45)');
  d.addColorStop(0.4, 'rgba(255,240,210,.08)');
  d.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = d;
  g.fillRect(16, 46, 112, 84);
  g.restore();
  bola(g, 72, 54, 60, 34, '#332e3c');
  bola(g, 72, 52, 58, 32, '#8a8494');
  bola(g, 72, 53, 49, 26, '#6a6474');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.28,
      x = 72 + Math.cos(a) * 53,
      y = 52 + Math.sin(a) * 28;
    g.fillStyle = '#332e3c';
    g.fillRect(x - 6, y - 12, 12, 14);
    g.fillStyle = '#9a94a4';
    g.fillRect(x - 5, y - 11, 10, 5);
  }
  return (TORRE = c);
}
export function muSolta() {
  for (const s of MUROS.values()) s.c.width = s.f.width = 0;
  MUROS.clear();
  if (TORRE) TORRE.width = 0;
  TORRE = null;
}
const estado = v => (v <= 0 ? 2 : v < 50 ? 1 : 0);
/* o que fica embaixo das pessoas */
export function muBase(g, w, vis) {
  g.imageSmoothingEnabled = true;
  for (let l = 0; l < 3; l++) {
    const s = trecho(l, estado(w[l]));
    if (vis(s.x, MR.MURO * T, s.w, AL)) g.drawImage(s.c, s.x, MR.MURO * T, s.w, AL);
  }
  for (const b of BALISTAS)
    if (vis(b.x * T - 72, b.y * T - 80, 144, 150)) g.drawImage(torre(), b.x * T - 72, b.y * T - 62, 144, 150);
  g.imageSmoothingEnabled = false;
}
/* o parapeito: na frente dos monstros, atrás de quem está em cima */
export function muParapeito(g, l, v) {
  const e = estado(v);
  if (e === 2) return;
  const s = trecho(l, e);
  g.imageSmoothingEnabled = true;
  g.drawImage(s.f, s.x, MR.MURO * T - 21, s.w, 40);
  g.imageSmoothingEnabled = false;
}

/* ---------- balista ---------- */
export function muBalista(g, i, nivel, ang, tiro) {
  const b = BALISTAS[i],
    p = Math.max(0, 1 - (now - tiro) / 260);
  g.save();
  g.translate(b.x * T, b.y * T - 14);
  if (!nivel) g.globalAlpha = 0.45;
  bola(g, 0, 8, 20, 9, 'rgba(0,0,0,.35)');
  g.fillStyle = '#4a3220';
  g.fillRect(-4, -6, 8, 16);
  g.rotate(ang);
  g.translate(-p * 5, 0);
  g.fillStyle = '#3a2616';
  g.fillRect(-20, -4, 40, 8);
  g.fillStyle = '#8a5c30';
  g.fillRect(-19, -3, 38, 3);
  g.strokeStyle = nivel > 2 ? '#d8b050' : nivel > 1 ? '#a8b0bc' : '#7a4e28';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(4, -24);
  g.quadraticCurveTo(20, 0, 4, 24);
  g.stroke();
  g.strokeStyle = '#e8dcc0';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(4, -24);
  g.lineTo(-13 + p * 17, 0);
  g.lineTo(4, 24);
  g.stroke();
  if (nivel && p < 0.4) {
    g.fillStyle = '#d8dce4';
    g.fillRect(-12, -1, 32, 2);
    g.beginPath();
    g.moveTo(26, 0);
    g.lineTo(17, -4);
    g.lineTo(17, 4);
    g.fill();
  }
  g.restore();
}

/* ---------- a Chama da Vigia ---------- */
let PIRA = null;
function pira() {
  if (PIRA) return PIRA;
  const c = tela(240, 200),
    g = c.getContext('2d'),
    R = sorteio(3);
  g.scale(2, 2);
  bola(g, 60, 80, 48, 16, 'rgba(0,0,0,.45)');
  for (const [y, rx, ry, a, b] of [
    [76, 44, 16, '#4a4452', '#7e7888'],
    [66, 34, 12, '#403a48', '#8d8797'],
  ]) {
    bola(g, 60, y, rx, ry, a);
    g.fillStyle = a;
    g.fillRect(60 - rx, y - 9, rx * 2, 9);
    bola(g, 60, y - 9, rx, ry, b);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = `rgba(0,0,0,${0.12 + R() * 0.2})`;
      g.fillRect(60 - rx + 4 + (i / 12) * rx * 2, y - 6, 1.4, 14);
    }
  }
  bola(g, 60, 55, 26, 9, '#2a1a14');
  bola(g, 60, 55, 21, 6.5, '#ff7a28');
  g.lineWidth = 6;
  g.lineCap = 'round';
  for (const [x0, y0, x1, y1] of [
    [44, 58, 70, 44],
    [76, 58, 50, 44],
    [60, 61, 60, 42],
  ]) {
    g.strokeStyle = '#2e1c12';
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    g.strokeStyle = '#6a4226';
    g.lineWidth = 3;
    g.stroke();
    g.lineWidth = 6;
  }
  return (PIRA = c);
}
export function muChama(g, v) {
  const x = MR.chama.x * T,
    y = MR.chama.y * T,
    k = 0.45 + (v / 100) * 1.35,
    f = Math.floor(now / 100);
  g.imageSmoothingEnabled = true;
  g.drawImage(pira(), x - 60, y - 88, 120, 100);
  if (v > 0) {
    const F = flames('fire');
    for (const [dx, dy, s, i] of [
      [-13, -28, 0.8, 0],
      [13, -28, 0.8, 2],
      [0, -25, 1.25, 1],
    ]) {
      const S = s * k * (1 + 0.05 * Math.sin(now / 60 + i));
      g.drawImage(F[(f + i) % 4], x + dx - 15 * S, y + dy - 44 * S, 30 * S, 60 * S);
    }
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = (gq().glow ? 0.4 : 0.26) * (0.4 + v / 170);
    const r = 60 + v * 1.1 + Math.sin(now / 140) * 5;
    g.drawImage(glowTex('#ff9a3a'), x - r, y - 44 - r, r * 2, r * 2);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  g.imageSmoothingEnabled = false;
}

/* ---------- armadilhas ---------- */
const ARM = new Map();
function armadilha(tipo, l) {
  const k = tipo + l;
  if (ARM.has(k)) return ARM.get(k);
  const D = LADOS[l],
    w = (D.x1 - D.x0 - 1) * T,
    h = tipo === 'gelo' ? 170 : 58,
    c = tela(w * 1.5, h * 1.5),
    g = c.getContext('2d'),
    R = sorteio(l + 40);
  g.scale(1.5, 1.5);
  if (tipo === 'espinho')
    for (let i = 0; i < w / 6; i++) {
      const x = 6 + R() * (w - 12),
        y = 16 + R() * 38;
      bola(g, x + 2, y + 1, 5, 2, 'rgba(0,0,0,.4)');
      g.fillStyle = '#6a7080';
      g.beginPath();
      g.moveTo(x - 4, y);
      g.lineTo(x + (R() - 0.5) * 5, y - 14);
      g.lineTo(x + 4, y);
      g.fill();
      g.fillStyle = '#d8dee8';
      g.beginPath();
      g.moveTo(x - 3, y);
      g.lineTo(x, y - 13);
      g.lineTo(x, y);
      g.fill();
    }
  else if (tipo === 'gelo') {
    for (let i = 0; i < 26; i++) {
      const x = 30 + R() * (w - 60),
        y = 22 + R() * (h - 44),
        r = 22 + R() * 26;
      bola(g, x, y, r, r * 0.55, 'rgba(150,215,255,.24)');
    }
    g.strokeStyle = 'rgba(240,252,255,.6)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 30; i++) {
      const x = 20 + R() * (w - 40),
        y = 20 + R() * (h - 40);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (R() - 0.5) * 34, y + (R() - 0.5) * 16);
      g.stroke();
    }
  } else
    for (let i = 0; i < 22; i++) {
      const x = 26 + R() * (w - 52),
        y = 14 + R() * 30,
        r = 12 + R() * 18;
      bola(g, x, y, r, r * 0.42, 'rgba(18,12,10,.82)');
      bola(g, x - r * 0.3, y - r * 0.1, r * 0.3, r * 0.09, 'rgba(255,230,190,.3)');
    }
  ARM.set(k, c);
  return c;
}
export function muArmadilhas(g, A, vis) {
  for (const [l, tipo, ace] of A) {
    const c = armadilha(tipo, l),
      x = (LADOS[l].x0 + 1) * T,
      y = { espinho: 10.4, gelo: 6.7, oleo: 13 }[tipo] * T,
      w = c.width / 1.5,
      h = c.height / 1.5;
    if (!vis(x, y - 50, w, h + 50)) continue;
    g.imageSmoothingEnabled = true;
    g.drawImage(c, x, y, w, h);
    if (ace) {
      const F = flames('fire'),
        f = Math.floor(now / 90);
      for (let i = 0; i * 30 < w - 20; i++) {
        const S = 0.8 + 0.3 * Math.sin(now / 120 + i * 2.1);
        g.drawImage(F[(f + i) % 4], x + 12 + i * 30 - 12 * S, y + 16 + (i % 3) * 10 - 34 * S, 24 * S, 48 * S);
      }
    }
    g.imageSmoothingEnabled = false;
  }
}
/* o tronco que o gigante carrega */
export function muAriete(g, bate) {
  g.save();
  g.translate(0, -26 + (bate ? 8 : 0));
  g.fillStyle = '#2e1c12';
  g.fillRect(-13, -30, 26, 66);
  g.fillStyle = '#7a5230';
  g.fillRect(-11, -29, 22, 64);
  g.fillStyle = 'rgba(0,0,0,.25)';
  for (const x of [-6, 1, 6]) g.fillRect(x, -28, 2, 62);
  g.fillStyle = '#5a606c';
  g.fillRect(-14, 24, 28, 13);
  g.fillStyle = '#a8b0be';
  g.fillRect(-13, 25, 26, 4);
  g.restore();
}
/* neblina: some tudo longe da pessoa */
let NEV = null;
export function muNeblina(g, X, Y, ox, oy, vw, vh, a) {
  if (!NEV) {
    NEV = tela(256, 256);
    const q = NEV.getContext('2d'),
      d = q.createRadialGradient(128, 128, 40, 128, 128, 128);
    d.addColorStop(0, 'rgba(196,206,214,0)');
    d.addColorStop(0.6, 'rgba(170,182,192,.5)');
    d.addColorStop(1, 'rgba(150,162,174,.84)');
    q.fillStyle = d;
    q.fillRect(0, 0, 256, 256);
  }
  const r = 300;
  g.globalAlpha = a;
  g.imageSmoothingEnabled = true;
  g.fillStyle = 'rgba(150,162,174,.84)';
  g.fillRect(ox, oy, vw, Math.max(0, Y - r - oy));
  g.fillRect(ox, Y + r, vw, Math.max(0, oy + vh - Y - r));
  g.fillRect(ox, Y - r, Math.max(0, X - r - ox), r * 2);
  g.fillRect(X + r, Y - r, Math.max(0, ox + vw - X - r), r * 2);
  g.drawImage(NEV, X - r, Y - r, r * 2, r * 2);
  g.imageSmoothingEnabled = false;
  g.globalAlpha = 1;
}
export function muChuva(g, ox, oy, vw, vh) {
  g.strokeStyle = 'rgba(190,215,240,.34)';
  g.lineWidth = 1.2;
  g.beginPath();
  const n = gq().glow ? 90 : 40;
  for (let i = 0; i < n; i++) {
    const x = ox + ((i * 97.3 + now * 0.05) % vw),
      y = oy + ((i * 53.7 + now * (0.75 + (i % 5) * 0.06)) % vh);
    g.moveTo(x, y);
    g.lineTo(x - 3, y + 15);
  }
  g.stroke();
  g.fillStyle = 'rgba(16,26,46,.22)';
  g.fillRect(ox, oy, vw, vh);
}
