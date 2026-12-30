/* Desenhos da Arena de sobrevivência e da Comitiva: o palco (chão, peças em HD, luzes e clima) e os itens. */
import { now } from '../../core/estado.js';
import { FLOORS } from '../../dados/pisos.js';
import { objSrc, objBox, drawObj, luzesObj } from '../../motor/desenho/objetos.js';
import { pisoIm } from '../../motor/desenho/chao.js';
import { APPLE, CELULAR, brilhaEm, zoomFirme } from '../../motor/desenho/carimbos.js';
import { flames, gq } from '../../motor/desenho/quadro.js';
import { glowTex } from '../../motor/efeitos/particulas.js';
import {
  achaPocas,
  desenhaPocas,
  forca,
  pertoDe,
  pesDe,
  refleteLiso,
  refletePocas,
} from '../../motor/desenho/atmosfera.js';
import { balancaPeca } from '../../motor/desenho/natureza.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { bloqueados, CENARIOS, sorteio } from '../../compartilhado/cenarios.js';
import { detalhaChao } from './detalhes-chao.js';
import { PORTAS, SALAS } from '../../compartilhado/traidor-castelo.js';
import { svCenario } from '../../compartilhado/sobrevivencia-motor.js';

const T = 32,
  /* o desenho do chão passa das bordas do mapa: a câmera mostra um pouco de fora */
  MX = 64,
  MY = 112,
  MB = 128;
const bola = (g, x, y, rx, ry, cor) => {
  g.fillStyle = cor;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 6.2832);
  g.fill();
};
const tela = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

/* ---------- chão ---------- */
/* quadrado de um piso pronto para repetir */
export function ladrilho(id) {
  const f = FLOORS[id],
    im = pisoIm(f);
  if (!im) return null;
  const q = im.width / 8,
    n = f.i < 24 ? f.i : f.i - 24,
    c = tela(q, q);
  c.getContext('2d').drawImage(im, (n % 8) * q, Math.floor(n / 8) * q, q, q, 0, 0, q, q);
  return { c, k: q / 256 };
}
/* ar de cada lugar: cor por cima do chão, borda escura e o que voa no ar */
const AR = {
  bosque: { banho: 'rgba(20,50,30,.16)', fora: '8,18,8', po: ['folha', '#a8c860', 16] },
  praia: { banho: 'rgba(60,40,10,.10)', fora: '10,26,34', po: ['poeira', '#ffe8b0', 18] },
  neve: { banho: 'rgba(60,90,150,.16)', fora: '24,36,58', po: ['neve', '#ffffff', 60] },
  ruinas: { banho: 'rgba(30,30,60,.26)', fora: '10,10,16', po: ['vagalume', '#b8ff9a', 22] },
  cinza: { banho: 'rgba(70,10,0,.24)', fora: '16,4,2', po: ['brasa', '#ff9a4a', 46] },
  castelo: { po: ['poeira', '#ffe0a8', 14] },
  muralha: { po: ['folha', '#c8a860', 12] },
  labirinto: { po: ['vagalume', '#d8ff9a', 26] },
};
/* pinta uma mancha de piso com a borda desmanchada */
export function mancha(g, lad, R, x, y, r, firme) {
  if (!lad) return;
  const w = r * 2.5,
    c = tela(w * 2, w * 1.7),
    q = c.getContext('2d'),
    cx = c.width / 2,
    cy = c.height / 2,
    bolha = (bx, by, br, a) => {
      const d = q.createRadialGradient(bx, by, br * (firme ? 0.86 : 0.35), bx, by, br);
      d.addColorStop(0, `rgba(0,0,0,${a})`);
      d.addColorStop(1, 'rgba(0,0,0,0)');
      q.fillStyle = d;
      q.fillRect(bx - br, by - br, br * 2, br * 2);
    };
  if (firme) {
    q.save();
    q.translate(cx, cy);
    q.scale(1, 0.78);
    bolha(0, 0, r, 1);
    q.restore();
  } else
    for (let i = 0; i < 9; i++) {
      const a = R() * 6.28,
        d = R() * r * 0.62;
      bolha(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7, r * (0.4 + R() * 0.3), 0.85);
    }
  q.globalCompositeOperation = 'source-in';
  const p = q.createPattern(lad.c, 'repeat');
  p.setTransform(new DOMMatrix([1 / lad.k, 0, 0, 1 / lad.k, -(x - cx), -(y - cy)]));
  q.fillStyle = p;
  q.fillRect(0, 0, c.width, c.height);
  g.drawImage(c, x - cx, y - cy);
}
function pintaChao(C, K) {
  const W = C.W * T,
    H = C.H * T,
    tema = CENARIOS[C.tema],
    ar = AR[C.tema],
    c = tela((W + MX * 2) * K, (H + MY + MB) * K),
    g = c.getContext('2d', { alpha: false }),
    R = sorteio(C.semente + 99),
    L = new Map(),
    lad = id => {
      if (!L.has(id)) L.set(id, ladrilho(id));
      return L.get(id);
    };
  g.imageSmoothingQuality = 'high';
  g.setTransform(K, 0, 0, K, MX * K, MY * K);
  const enche = (id, faz) => {
    const q = lad(id);
    if (!q) {
      g.fillStyle = FLOORS[id].c;
      return faz();
    }
    const p = g.createPattern(q.c, 'repeat');
    p.setTransform(new DOMMatrix([1 / q.k, 0, 0, 1 / q.k, 0, 0]));
    g.fillStyle = p;
    faz();
  };
  enche(tema.piso, () => g.fillRect(-MX, -MY, W + MX * 2, H + MY + MB));
  for (const m of C.M) mancha(g, lad(m.p), R, m.x * T, m.y * T, m.r * T, m.firme);
  /* trilhas: na jornada atravessa o mapa; na arena sai do meio para os quatro lados */
  const trilha = lad(tema.trilha),
    passo = (x, y, r) => mancha(g, trilha, R, x, y, r);
  if (C.modo === 'arena') {
    for (const [fx, fy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      for (let i = 0; i < 15; i++) {
        const k = 0.42 + i * 0.045;
        passo(W / 2 + fx * W * 0.32 * k + Math.sin(i * 0.9) * 9, H / 2 + fy * H * 0.27 * k + Math.cos(i * 0.8) * 9, 30);
      }
  } else for (let x = -40; x < W + 60; x += 34) passo(x, H / 2 + Math.sin(x / 150) * 26 + (R() - 0.5) * 16, 46);
  /* mar ou lava em cima e embaixo */
  if (tema.mar) {
    const onda = (y0, s) => {
      const linha = d => {
        g.beginPath();
        g.moveTo(-MX, y0 - s * 400);
        for (let x = -MX; x <= W + MX; x += 12)
          g.lineTo(x, y0 + s * (Math.sin(x / 46 + y0) * 9 + Math.sin(x / 17) * 4 + d));
        g.lineTo(W + MX, y0 - s * 400);
        g.closePath();
      };
      const lava = tema.mar === 'lava';
      linha(16);
      g.fillStyle = lava ? 'rgba(30,6,0,.55)' : 'rgba(110,80,40,.38)';
      g.fill();
      linha(7);
      g.fillStyle = lava ? '#ff8a2a' : 'rgba(240,250,250,.75)';
      g.fill();
      enche(tema.mar, () => {
        linha(0);
        g.fill();
      });
      if (lava) {
        g.fillStyle = 'rgba(255,120,20,.28)';
        g.fill();
      }
    };
    onda(T * 1.5, 1);
    onda(H - T * 1.2, -1);
  }
  /* miudezas espalhadas */
  const mato = { bosque: '#5c8a3a', ruinas: '#5a6a38', praia: '#b8944e', neve: '#ffffff', cinza: '#6a4038' }[C.tema];
  for (let i = 0; i < 700; i++) {
    const x = R() * W,
      y = T + R() * (H - T * 2);
    g.globalAlpha = 0.35 + R() * 0.3;
    if (C.tema === 'neve') bola(g, x, y, 1 + R() * 2.4, 0.8 + R() * 1.2, mato);
    else if (C.tema === 'cinza' || C.tema === 'praia') {
      bola(g, x + 0.8, y + 0.9, 2.2, 1.5, 'rgba(0,0,0,.5)');
      bola(g, x, y, 1 + R() * 1.4, 0.8 + R(), mato);
    } else {
      g.strokeStyle = mato;
      g.lineWidth = 0.9;
      g.beginPath();
      for (let k = -1; k < 2; k++) {
        g.moveTo(x + k * 1.6, y);
        g.quadraticCurveTo(x + k * 2, y - 4, x + k * 3.4, y - 6 - R() * 3);
      }
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  /* rachaduras acesas no monte */
  if (C.tema === 'cinza')
    for (let i = 0; i < 26; i++) {
      let x = R() * W,
        y = T * 3 + R() * (H - T * 6),
        a = R() * 6.28;
      const P = [[x, y]];
      for (let k = 0; k < 6; k++) {
        a += (R() - 0.5) * 1.3;
        x += Math.cos(a) * 13;
        y += Math.sin(a) * 9;
        P.push([x, y]);
      }
      for (const [w, cor] of [
        [5, 'rgba(20,4,0,.7)'],
        [2.6, '#d8481a'],
        [1, '#ffd070'],
      ]) {
        g.strokeStyle = cor;
        g.lineWidth = w;
        g.lineJoin = 'round';
        g.beginPath();
        P.forEach(([a1, b1], k) => (k ? g.lineTo(a1, b1) : g.moveTo(a1, b1)));
        g.stroke();
      }
    }
  /* na arena e na jornada: pedras, cascalho e enfeites, longe do mar */
  detalhaChao(g, sorteio(C.semente + 162), C.tema, [0, T * 1.5, W, H - T * 1.2], {
    livre: (x, y) => !tema.mar || (y > T * 2.6 && y < H - T * 2.4),
    pes: C.O.filter(o => o.w).map(o => [o.x * T, o.y * T]),
  });
  g.fillStyle = ar.banho;
  g.fillRect(-MX, -MY, W + MX * 2, H + MY + MB);
  /* sombra no pé de cada peça */
  for (const o of C.O) if (o.w) sombraPe(g, o);
  /* escurece para fora */
  for (const [x0, y0, x1, y1] of [
    [T * 2.2, 0, -MX, 0],
    [W - T * 2.2, 0, W + MX, 0],
    [0, T * 2, 0, -MY],
    [0, H - T, 0, H + MB],
  ]) {
    const d = g.createLinearGradient(x0, y0, x1, y1);
    d.addColorStop(0, `rgba(${ar.fora},0)`);
    d.addColorStop(1, `rgba(${ar.fora},.92)`);
    g.fillStyle = d;
    g.fillRect(-MX, -MY, W + MX * 2, H + MY + MB);
  }
  return c;
}
export function sombraPe(g, o) {
  const S = objSrc(o.s),
    w = S ? Math.min(S.r[2] * 0.52, 70) : o.w * 16,
    x = o.x * T,
    y = o.y * T - 5,
    d = g.createRadialGradient(0, 0, w * 0.2, 0, 0, w);
  d.addColorStop(0, 'rgba(0,0,0,.5)');
  d.addColorStop(1, 'rgba(0,0,0,0)');
  g.save();
  g.translate(x + 3, y);
  g.scale(1, 0.34);
  g.fillStyle = d;
  g.fillRect(-w, -w, w * 2, w * 2);
  g.restore();
}

/* ---------- o castelo ---------- */
/* salas com piso próprio, tapetes, paredes de pedra com volume, portas e sombra no pé das paredes */
function pintaCastelo(C, K) {
  const W = C.W * T,
    H = C.H * T,
    c = tela((W + MX * 2) * K, (H + MY + MB) * K),
    g = c.getContext('2d', { alpha: false }),
    L = new Map(),
    ch = (x, y) => x >= 0 && y >= 0 && x < C.W && y < C.H && C.chao[x + y * C.W];
  g.imageSmoothingQuality = 'high';
  g.setTransform(K, 0, 0, K, MX * K, MY * K);
  g.fillStyle = '#07060b';
  g.fillRect(-MX, -MY, W + MX * 2, H + MY + MB);
  const piso = (id, x, y, w, h) => {
    if (!L.has(id)) L.set(id, ladrilho(id));
    const q = L.get(id);
    if (q) {
      const p = g.createPattern(q.c, 'repeat');
      p.setTransform(new DOMMatrix([1 / q.k, 0, 0, 1 / q.k, 0, 0]));
      g.fillStyle = p;
    } else g.fillStyle = FLOORS[id].c;
    g.fillRect(x, y, w, h);
  };
  for (let y = 0; y < C.H; y++) for (let x = 0; x < C.W; x++) if (ch(x, y)) piso('laje_escura', x * T, y * T, T, T);
  /* passadeira nos corredores */
  const passa = (x, y, w, h) => {
    piso('tapete_real', x, y, w, h);
    g.strokeStyle = '#b98a3c';
    g.lineWidth = 2;
    g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    g.strokeStyle = 'rgba(0,0,0,.45)';
    g.lineWidth = 1.5;
    g.strokeRect(x, y, w, h);
  };
  for (const y of [16, 31]) passa(3 * T + 8, y * T + 1, 58 * T - 16, T - 2);
  for (const x of [21, 42]) {
    passa(x * T + 1, 4 * T + 8, T - 2, 11 * T);
    passa(x * T + 1, 18 * T, T - 2, 12 * T);
    passa(x * T + 1, 33 * T, T - 2, 11 * T - 8);
  }
  for (const s of SALAS) {
    const [x0, y0, x1, y1] = s.r;
    piso(s.piso, x0 * T, y0 * T, (x1 - x0 + 1) * T, (y1 - y0 + 1) * T);
    if (s.tap) {
      const [id, a, b, d, e] = s.tap,
        x = a * T + 4,
        y = b * T + 4,
        w = (d - a + 1) * T - 8,
        h = (e - b + 1) * T - 8;
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.fillRect(x + 3, y + 4, w, h);
      piso(id, x, y, w, h);
      g.strokeStyle = '#d2a552';
      g.lineWidth = 2.5;
      g.strokeRect(x + 5, y + 5, w - 10, h - 10);
      g.strokeStyle = 'rgba(210,165,82,.5)';
      g.lineWidth = 1;
      g.strokeRect(x + 10, y + 10, w - 20, h - 20);
    }
    if (s.id === 'jardim') {
      const R = sorteio(77);
      for (let i = 0; i < 150; i++) {
        const x = x0 * T + R() * (x1 - x0 + 1) * T,
          y = y0 * T + R() * (y1 - y0 + 1) * T;
        bola(g, x, y, 1.6, 1.4, ['#f2e6a0', '#e8a0b8', '#dfe8ff', '#7fae4a'][(R() * 4) | 0]);
      }
      g.save();
      g.translate(53 * T, 24 * T);
      g.scale(1, 0.62);
      g.strokeStyle = '#8a8272';
      g.lineWidth = 26;
      g.beginPath();
      g.arc(0, 0, 118, 0, 7);
      g.stroke();
      g.strokeStyle = '#a8a08c';
      g.lineWidth = 20;
      g.setLineDash([15, 3]);
      g.stroke();
      g.restore();
    }
  }
  /* paredes */
  for (let y = 0; y < C.H; y++)
    for (let x = 0; x < C.W; x++) {
      if (ch(x, y)) continue;
      const X = x * T,
        Y = y * T,
        em = [-1, 0, 1].some(a => [-1, 0, 1, 2].some(b => ch(x + a, y + b)));
      if (!em) continue;
      const frente = ch(x, y + 1) || (ch(x, y + 2) && !ch(x, y - 1) && y < 4);
      if (frente) {
        piso('tijolo_cinza', X, Y, T, T);
        const d = g.createLinearGradient(0, Y, 0, Y + T);
        d.addColorStop(0, 'rgba(20,16,30,.15)');
        d.addColorStop(1, 'rgba(8,6,16,.62)');
        g.fillStyle = d;
        g.fillRect(X, Y, T, T);
        if (!ch(x, y + 2) || y >= 4 || !ch(x, y + 1)) {
          /* beirada de cima */
          if (y >= 4 || !ch(x, y + 1)) {
            g.fillStyle = '#2b2734';
            g.fillRect(X, Y, T, 9);
            g.fillStyle = '#6a6278';
            g.fillRect(X, Y + 7, T, 2.5);
            g.fillStyle = 'rgba(0,0,0,.5)';
            g.fillRect(X, Y + 9.5, T, 3);
          }
        }
        if (ch(x, y + 1)) {
          g.fillStyle = '#1a1622';
          g.fillRect(X, Y + T - 4, T, 4);
        }
      } else {
        piso('marmore_preto', X, Y, T, T);
        g.fillStyle = 'rgba(30,24,44,.62)';
        g.fillRect(X, Y, T, T);
        g.fillStyle = '#6a6278';
        if (ch(x + 1, y)) g.fillRect(X + T - 2.5, Y, 2.5, T);
        if (ch(x - 1, y)) g.fillRect(X, Y, 2.5, T);
        if (ch(x, y - 1)) g.fillRect(X, Y, T, 2.5);
      }
    }
  /* portas: soleira e batentes de madeira */
  for (const p of PORTAS) {
    const [x, y] = p.q[0],
      w = p.v ? T : T * 2,
      h = p.v ? T * 2 : T;
    piso('madeira_escura', x * T, y * T, w, h);
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(x * T, y * T, w, h);
    for (const [a, b, e, f] of p.v
      ? [
          [0, -3, T, 7],
          [0, h - 4, T, 7],
        ]
      : [
          [-3, 0, 7, T],
          [w - 4, 0, 7, T],
        ]) {
      g.fillStyle = '#3c2413';
      g.fillRect(x * T + a, y * T + b, e, f);
      g.fillStyle = '#8a5a2e';
      g.fillRect(x * T + a + 1.5, y * T + b + 1.5, e - 3, f - 3);
    }
  }
  /* sombra que a parede joga no chão */
  for (let y = 0; y < C.H; y++)
    for (let x = 0; x < C.W; x++) {
      if (!ch(x, y)) continue;
      const X = x * T,
        Y = y * T,
        faz = (x0, y0, x1, y1, a) => {
          const d = g.createLinearGradient(x0, y0, x1, y1);
          d.addColorStop(0, `rgba(0,0,0,${a})`);
          d.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = d;
          g.fillRect(X, Y, T, T);
        };
      if (!ch(x, y - 1)) faz(0, Y, 0, Y + 24, 0.6);
      if (!ch(x - 1, y)) faz(X, 0, X + 13, 0, 0.42);
      if (!ch(x + 1, y)) faz(X + T, 0, X + T - 9, 0, 0.3);
    }
  /* desgaste do tempo: só no piso de pedra dos corredores, para nenhuma pista das salas se confundir com enfeite */
  detalhaChao(g, sorteio(162), 'castelo', [2 * T, 2 * T, W - 2 * T, H - 2 * T], {
    livre: (x, y) => {
      const a = (x / T) | 0,
        b = (y / T) | 0;
      return ch(a, b) && !SALAS.some(s => a >= s.r[0] - 1 && a <= s.r[2] + 1 && b >= s.r[1] - 1 && b <= s.r[3] + 1);
    },
  });
  for (const o of C.O) if (o.w) sombraPe(g, o);
  return c;
}

/* ---------- palco ---------- */
/* peças da beirada: fecham a vista sem atrapalhar quem joga (embaixo só coisa baixa) */
function beirada(C) {
  const tema = CENARIOS[C.tema],
    R = sorteio(C.semente + 7),
    L = [],
    um = q => q[(R() * q.length) | 0],
    larg = s => (objSrc(s) ? objSrc(s).r[2] / T : 2);
  for (let x = -1; x < C.W + 1;) {
    const s = um(tema.alto),
      w = Math.max(1.6, larg(s) * 0.62);
    if (!tema.mar || R() < 0.45) L.push({ s, x: x + w / 2, y: tema.mar ? 0.7 : 1.35 + R() * 0.4, w: 0 });
    x += w;
  }
  for (let x = -1; x < C.W + 1;) {
    const s = um(tema.baixo),
      w = Math.max(1.3, larg(s) * 0.92);
    if (!tema.mar || R() < 0.5) L.push({ s, x: x + w / 2, y: C.H + 0.25 + R() * 0.3, w: 0 });
    x += w;
  }
  for (const lado of [0.1, C.W - 0.1])
    for (let y = 3; y < C.H; y += 1.9 + R()) L.push({ s: um(R() < 0.6 ? tema.alto : tema.baixo), x: lado, y, w: 0 });
  return L;
}
/* monta tudo uma vez. As peças entram na mesma fila de profundidade dos personagens: dá para passar por trás delas */
export function svPalco(C) {
  const cas = C.tema === 'castelo',
    K = cas ? 1.5 : gq().glow && gq().dpr > 1.3 ? 2 : 1.5,
    pinta = C.pinta || (cas ? pintaCastelo : pintaChao),
    P = [...C.O, ...(C.beira || (cas ? [] : beirada(C)))]
      .map(o => {
        const S = objSrc(o.s);
        if (!S) return null;
        const q = { s: o.s, x: o.x * T - S.r[2] / 2, y: o.y * T - 5 - S.r[3], peca: 1, firme: !!o.w };
        q._b = objBox(q);
        q.k = (o.w ? o.y : o.y - 0.4) * T - 5;
        return q;
      })
      .filter(Boolean)
      .sort((a, b) => a.k - b.k),
    M = { objs: P, lights: [], flames: [] };
  luzesObj(M);
  const F = P.filter(o =>
    /^(brazier|x:(braseiro|tocha_chao|velas|lz_pilar|cristal|caldeirao|cogumelo_luz))/.test(o.s),
  ).map(o => ({
    x: o._b.x + o._b.w / 2,
    y: o._b.y + o._b.h * 0.3,
    r: 70,
    c: /cristal_azul|cristal_gig/.test(o.s)
      ? '#6ac8ff'
      : /roxo/.test(o.s)
        ? '#b06aff'
        : /verde|cogumelo/.test(o.s)
          ? '#7aff8a'
          : '#ff9a3a',
  }));
  const luz = M.lo.map(l => ({
    x: l.x,
    y: l.y,
    r: l.r * 0.8,
    c: '#' + l.c.map(v => (v | 0).toString(16).padStart(2, '0')).join(''),
  }));
  const palco = { C, P, luzes: luz.length ? luz.concat(F) : F, chamas: M.fo, chao: pinta(C, K), ar: ares(C) };
  palco.mini = tela(C.W * 3, C.H * 3);
  /* v165: poças que refletem. No castelo o piso é encerado, na praia e no monte de cinzas não junta água */
  palco.liso = cas;
  palco.pocas = [];
  if (!cas && !/praia|cinza/.test(C.tema || '')) {
    const pe = pesDe(P, C.W),
      bloq = bloqueados(C.O, C.W);
    palco.pocas = achaPocas({
      W: C.W,
      H: C.H,
      livre: (x, y) => x > 1 && y > 1 && x < C.W - 2 && y < C.H - 2 && !bloq.has(x + y * C.W) && !pe.has(x + y * C.W),
      chance: () => 0.2,
      cor: () => (C.tema === 'neve' ? [92, 134, 164] : [26, 42, 54]),
    });
  }
  const faz = () => {
    const m = palco.mini.getContext('2d'),
      k = palco.chao.width / (C.W * T + MX * 2);
    m.imageSmoothingQuality = 'high';
    m.drawImage(palco.chao, MX * k, MY * k, C.W * T * k, C.H * T * k, 0, 0, C.W * 3, C.H * 3);
    m.fillStyle = 'rgba(10,12,16,.72)';
    for (const o of C.O) if (o.w) m.fillRect(o.x0 * 3, o.y0 * 3, o.w * 3, o.h * 3);
  };
  faz();
  /* a segunda folha de pisos pode chegar um pouco depois */
  if (!pisoIm(FLOORS.musgo)) {
    const t = setInterval(() => {
      if (!pisoIm(FLOORS.musgo)) return;
      clearInterval(t);
      palco.chao = pinta(C, K);
      faz();
    }, 150);
    setTimeout(() => clearInterval(t), 15000);
  }
  return palco;
}
/* v153, computador: o chão já no tamanho da tela, com uma sobra em volta. Só é esticado de novo ao andar uns passos */
function chaoPronto(g, palco, c, k, ox, oy) {
  const q = g.getTransform().a,
    V = (palco.vista = palco.vista || { m: 160 }),
    repete = V.g === g && V.qa === q; // desenho avulso (cartaz) ou zoom mexendo: direto
  V.g = g;
  V.qa = q;
  if (!repete) return false;
  const W = g.canvas.width,
    H = g.canvas.height,
    L = W + V.m * 2,
    A = H + V.m * 2,
    X = Math.round(ox * q),
    Y = Math.round(oy * q);
  if (
    V.im !== c ||
    V.q !== q ||
    V.c.width !== L ||
    V.c.height !== A ||
    Math.abs(X - V.X) > V.m ||
    Math.abs(Y - V.Y) > V.m
  ) {
    V.c = V.c || tela(1, 1);
    V.c.width = L;
    V.c.height = A;
    Object.assign(V, { im: c, q, X, Y });
    const v = V.c.getContext('2d'),
      x0 = (X - V.m) / q,
      y0 = (Y - V.m) / q,
      x = Math.max(-MX, x0),
      y = Math.max(-MY, y0),
      w = Math.min(palco.C.W * T + MX, x0 + L / q) - x,
      h = Math.min(palco.C.H * T + MB, y0 + A / q) - y;
    v.setTransform(q, 0, 0, q, V.m - X, V.m - Y);
    v.imageSmoothingEnabled = true;
    v.drawImage(c, (x + MX) * k, (y + MY) * k, w * k, h * k, x, y, w, h);
  }
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(V.c, X - V.X + V.m, Y - V.Y + V.m, W, H, 0, 0, W, H);
  g.restore();
  g.imageSmoothingEnabled = true;
  return true;
}
export function svChao(g, palco, ox, oy, vw, vh) {
  fundo(g, palco, ox, oy, vw, vh);
  desenhaPocas(g, palco.pocas, ox, oy, vw, vh, p => pertoDe({ objs: palco.P }, p));
}
/* reflexo de quem está em cena. L = pessoas e monstros com spr, em quadros */
export function svReflexo(g, palco, L) {
  const f = forca();
  if (!f || (!palco.liso && !(palco.pocas || []).length)) return;
  const V = [];
  for (const e of L)
    if (e.spr && e.vivo !== 0 && !e.lift && !e.peca && !e.corpo)
      V.push({
        x: e.x * T,
        pe: e.y * T + 7,
        faz: (q, a) => drawSprite(q, e, e.x * T - T / 2, e.y * T + 9 - T, a),
      });
  const max = f === 2 ? (CELULAR ? 3 : 8) : 2;
  if (palco.liso) refleteLiso(g, V, max, 0.12);
  else refletePocas(g, palco.pocas, V, max);
}
function fundo(g, palco, ox, oy, vw, vh) {
  const c = palco.chao,
    k = c.width / (palco.C.W * T + MX * 2),
    x = Math.max(-MX, ox),
    y = Math.max(-MY, oy),
    w = Math.min(palco.C.W * T + MX, ox + vw) - x,
    h = Math.min(palco.C.H * T + MB, oy + vh) - y;
  if (w <= 0 || h <= 0) return;
  if (!CELULAR && !APPLE && chaoPronto(g, palco, c, k, ox, oy)) return;
  g.imageSmoothingEnabled = true;
  g.drawImage(c, (x + MX) * k, (y + MY) * k, w * k, h * k, x, y, w, h);
}
export function svPecas(palco, ox, oy, vw, vh) {
  return palco.P.filter(o => {
    const b = o._b;
    return b.x < ox + vw && b.x + b.w > ox && b.y < oy + vh && b.y + b.h > oy;
  });
}
export function svPeca(g, o, eu) {
  const b = o._b;
  let a = 1;
  if (eu && b.h > 52) {
    const x = eu.x * T,
      y = eu.y * T;
    if (y < o.k && y > b.y + 14 && x > b.x + 6 && x < b.x + b.w - 6) a = 0.5;
  }
  if (!balancaPeca(g, o, a, b)) drawObj(g, o, a);
}
/* chamas, brilhos e o que voa no ar: por cima de tudo */
export function svLuzes(g, palco, ox, oy, vw, vh) {
  const F = palco.chamas || [],
    f = Math.floor(now / 110);
  g.imageSmoothingEnabled = true;
  for (const q of F) {
    if (q.x < ox - 30 || q.x > ox + vw + 30 || q.y < oy - 60 || q.y > oy + vh + 40) continue;
    const s = q.s || 1;
    g.drawImage(flames('fire')[(f + ((q.x / 32) | 0)) % 4], q.x - 12 * s, q.y - 34 * s, 24 * s, 48 * s);
  }
  g.globalCompositeOperation = 'lighter';
  const M = g.getTransform(),
    firme = zoomFirme(M.a);
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const l of palco.luzes) {
    if (l.x < ox - l.r || l.x > ox + vw + l.r || l.y < oy - l.r || l.y > oy + vh + l.r) continue;
    g.globalAlpha = 0.2 + 0.05 * Math.sin(now / 160 + l.x);
    brilhaEm(
      g,
      glowTex(l.c),
      (l.x - l.r) * M.a + M.e,
      (l.y - l.r * 0.8) * M.d + M.f,
      l.r * 2 * M.a,
      l.r * 1.6 * M.d,
      firme,
    );
  }
  g.setTransform(M.a, M.b, M.c, M.d, M.e, M.f);
  g.imageSmoothingEnabled = true;
  const A1 = palco.ar;
  for (const p of A1.L) {
    /* posição sai do relógio: não guarda nem anda partícula por partícula */
    const t = now / 1000 + p.f,
      x = ox + ((((p.x * vw + t * A1.vx * p.v + Math.sin(t * 1.3 + p.f) * 16 - ox * 0.9) % vw) + vw) % vw),
      y = oy + ((((p.y * vh + t * A1.vy * p.v - oy * 0.9) % vh) + vh) % vh),
      z = A1.tipo === 'vagalume' ? Math.max(0, Math.sin(t * 1.7)) : 1;
    if (z < 0.05) continue;
    g.globalAlpha = A1.a * z;
    g.drawImage(A1.im, x - p.r, y - p.r, p.r * 2, p.r * 2);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}
export function ares(C) {
  const [tipo, cor, n] = AR[C.tema].po,
    v = { folha: [14, 12], poeira: [26, 3], neve: [-12, 42], vagalume: [5, -4], brasa: [9, -34] }[tipo];
  return {
    tipo,
    im: glowTex(cor),
    a: tipo === 'poeira' ? 0.28 : 0.75,
    vx: v[0],
    vy: v[1],
    L: Array.from({ length: gq().glow ? n : n >> 1 }, () => ({
      x: Math.random(),
      y: Math.random(),
      f: Math.random() * 60,
      v: 0.6 + Math.random() * 0.8,
      r: tipo === 'vagalume' || tipo === 'brasa' ? 3 + Math.random() * 3 : 2 + Math.random() * 2.4,
    })),
  };
}
/* pedaço da arena para o cartaz da janela */
export function svCartaz(g, w, h) {
  const p = svPalco(svCenario(7)),
    z = 0.62,
    vw = w / z,
    vh = h / z,
    ox = (p.C.W * T - vw) / 2 - 150,
    oy = (p.C.H * T - vh) / 2 - 110;
  g.save();
  g.setTransform(z, 0, 0, z, -ox * z, -oy * z);
  svChao(g, p, ox, oy, vw, vh);
  for (const o of svPecas(p, ox, oy, vw, vh)) svPeca(g, o);
  svLuzes(g, p, ox, oy, vw, vh);
  g.restore();
}

/* arma ou item desenhado na origem, apontando para a direita (tamanho ~24) */
export function svItem(g, k) {
  const linha = (x0, y0, x1, y1, w, cor) => {
    g.strokeStyle = cor;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };
  const forma = (cor, P) => {
    g.fillStyle = cor;
    g.beginPath();
    P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
    g.strokeStyle = '#141014';
    g.lineWidth = 1;
    g.stroke();
  };
  if (k === 'adaga') {
    linha(-7, 0, -2, 0, 4, '#5a3a22');
    linha(-2, -4, -2, 4, 2.5, '#c8a040');
    forma('#dfe6ee', [
      [-1, -2.5],
      [8, -1.5],
      [11, 0],
      [8, 1.5],
      [-1, 2.5],
    ]);
  } else if (k === 'espada') {
    linha(-11, 0, -5, 0, 4, '#5a3a22');
    linha(-5, -6, -5, 6, 3, '#d8b048');
    forma('#eef3f8', [
      [-4, -3],
      [11, -2.2],
      [15, 0],
      [11, 2.2],
      [-4, 3],
    ]);
    linha(-3, 0, 10, 0, 1, '#9aa8b8');
  } else if (k === 'lanca') {
    linha(-15, 0, 10, 0, 3, '#8a6034');
    forma('#dfe6ee', [
      [9, -4],
      [18, 0],
      [9, 4],
      [11, 0],
    ]);
    linha(8, -3, 8, 3, 2.5, '#a82838');
  } else if (k === 'machado') {
    linha(-12, 0, 10, 0, 3.5, '#6a4426');
    forma('#aab4c0', [
      [4, -1],
      [2, -10],
      [9, -8],
      [13, -1],
      [13, 1],
      [9, 8],
      [2, 10],
      [4, 1],
    ]);
  } else if (k === 'arco') {
    g.strokeStyle = '#a06a30';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(-6, 0, 12, -1.25, 1.25);
    g.stroke();
    linha(-2.2, -11.4, -2.2, 11.4, 1, '#e8e0c8');
    linha(-9, 0, 9, 0, 1.6, '#caa870');
    forma('#dfe6ee', [
      [8, -2.5],
      [13, 0],
      [8, 2.5],
    ]);
  } else if (k === 'couro' || k === 'ferro') {
    const [a, b] = k === 'couro' ? ['#96602e', '#c08848'] : ['#8a96a8', '#c8d2e0'];
    forma(a, [
      [-10, -8],
      [-5, -11],
      [-2, -8],
      [2, -8],
      [5, -11],
      [10, -8],
      [8, -3],
      [7, 10],
      [-7, 10],
      [-8, -3],
    ]);
    linha(0, -6, 0, 8, 2, b);
    linha(-5, 3, 5, 3, 2, b);
  } else if (k === 'pocao') {
    bola(g, 0, 3, 7, 7, '#2a1418');
    bola(g, 0, 3, 5.5, 5.5, '#e0405a');
    g.fillStyle = '#c8d8e0';
    g.fillRect(-2.5, -8, 5, 6);
    g.fillStyle = '#8a5a30';
    g.fillRect(-3, -10, 6, 3);
    bola(g, -2, 1, 1.6, 2, '#ffb0c0');
  } else {
    bola(g, 0, 0, 6, 5.5, '#e0b088');
    linha(-3, -2, 4, -2, 1.4, '#a87858');
    linha(-3, 1, 4, 1, 1.4, '#a87858');
  }
}

/* a Coroa de Cinzas sobre a pedra, desenhada na origem */
export function svCoroa(g, t) {
  const luz = g.createRadialGradient(0, -12, 3, 0, -12, 46);
  luz.addColorStop(0, `rgba(255,120,40,${0.55 + 0.15 * Math.sin(t / 220)})`);
  luz.addColorStop(1, 'rgba(255,60,20,0)');
  g.fillStyle = luz;
  g.fillRect(-46, -58, 92, 92);
  bola(g, 2, 7, 17, 7, 'rgba(0,0,0,.4)');
  bola(g, 0, 1, 15, 8, '#4a444c');
  bola(g, 0, -2, 13, 6, '#6c6670');
  const y = -14 + Math.sin(t / 380) * 2;
  g.fillStyle = '#2a2228';
  g.strokeStyle = '#ff9a3a';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(-10, y + 6);
  for (const [dx, dy] of [
    [-11, -5],
    [-6, 0],
    [-3, -9],
    [0, -1],
    [4, -9],
    [7, 0],
    [11, -5],
    [10, 6],
  ])
    g.lineTo(dx, y + dy);
  g.closePath();
  g.fill();
  g.stroke();
  bola(g, 0, y + 3, 2.4, 2.4, '#ffd060');
}
/* braseiro (móvel da Comitiva) */
export function svBraseiro() {
  const c = document.createElement('canvas');
  c.width = 56;
  c.height = 76;
  const g = c.getContext('2d');
  bola(g, 30, 70, 22, 6, 'rgba(0,0,0,.35)');
  g.strokeStyle = '#2a2228';
  g.lineWidth = 5;
  g.beginPath();
  for (const [a, b] of [
    [16, 8],
    [40, 48],
    [28, 28],
  ]) {
    g.moveTo(a, 44);
    g.lineTo(b, 70);
  }
  g.stroke();
  bola(g, 28, 40, 22, 11, '#3a323a');
  g.fillStyle = '#3a323a';
  g.fillRect(6, 34, 44, 8);
  bola(g, 28, 34, 22, 8, '#70626c');
  bola(g, 28, 34, 17, 5.5, '#ff7a28');
  for (const [dx, h, cor] of [
    [-9, 18, '#e8481c'],
    [8, 22, '#e8481c'],
    [-1, 30, '#ff8a2a'],
    [1, 17, '#ffd060'],
  ]) {
    g.fillStyle = cor;
    g.beginPath();
    g.moveTo(28 + dx - 7, 35);
    g.quadraticCurveTo(28 + dx - 8, 35 - h * 0.6, 28 + dx + 1, 35 - h);
    g.quadraticCurveTo(28 + dx + 3, 35 - h * 0.5, 28 + dx + 7, 35);
    g.fill();
  }
  return c;
}
