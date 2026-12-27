/* Desenhos da arena de sobrevivência: chão, obstáculos e itens (tudo feito aqui, por código). */
import { SV, svMapa } from '../../compartilhado/sobrevivencia-motor.js';

const T = 32;
function rnd(s) {
  let a = s | 0 || 1;
  return () => {
    a = (a * 1664525 + 1013904223) | 0;
    return (a >>> 8) / 16777216;
  };
}
const bola = (g, x, y, rx, ry, cor) => {
  g.fillStyle = cor;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 6.2832);
  g.fill();
};

function arvore(g, R, x, y) {
  bola(g, x + 4, y + 9, 22, 11, 'rgba(0,0,0,.38)');
  g.fillStyle = '#4a3020';
  g.fillRect(x - 4, y - 12, 8, 22);
  g.fillStyle = '#2e1c12';
  g.fillRect(x + 1, y - 12, 3, 22);
  const C = [
    ['#14301c', 0, -20, 21],
    ['#1c4426', -9, -24, 14],
    ['#1c4426', 10, -22, 13],
    ['#27572c', -2, -32, 14],
    ['#336b33', -7, -35, 7],
    ['#3f7c38', 4, -30, 5],
  ];
  for (const [c, dx, dy, r] of C) bola(g, x + dx, y + dy, r, r * 0.9, c);
  for (let i = 0; i < 16; i++) bola(g, x - 16 + R() * 30, y - 40 + R() * 24, 1.6, 1.2, '#4c8c40');
}
function pedra(g, R, x, y) {
  bola(g, x + 3, y + 8, 18, 8, 'rgba(0,0,0,.35)');
  bola(g, x, y, 16, 13, '#4c4a52');
  bola(g, x - 2, y - 3, 12, 9, '#6a6770');
  bola(g, x - 5, y - 6, 6, 4, '#8a8690');
  bola(g, x + 12, y + 7, 6, 4, '#57545c');
  g.strokeStyle = '#2e2c34';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x + 2, y - 9);
  g.lineTo(x + 6, y - 1);
  g.lineTo(x + 3, y + 5);
  g.stroke();
}
function ruina(g, R, x, y) {
  bola(g, x + 3, y + 10, 19, 7, 'rgba(0,0,0,.35)');
  for (const [dx, dy, w, h] of [
    [-16, -4, 14, 14],
    [-1, -18, 15, 28],
    [-15, -10, 12, 6],
  ]) {
    g.fillStyle = '#5c564e';
    g.fillRect(x + dx, y + dy, w, h);
    g.fillStyle = '#80786c';
    g.fillRect(x + dx, y + dy, w, 4);
    g.strokeStyle = '#332f2a';
    g.strokeRect(x + dx + 0.5, y + dy + 0.5, w - 1, h - 1);
  }
  bola(g, x + 8, y - 16, 4, 3, '#3a6030');
}
function toco(g, R, x, y) {
  bola(g, x + 2, y + 7, 15, 7, 'rgba(0,0,0,.35)');
  g.fillStyle = '#4a3020';
  g.fillRect(x - 11, y - 5, 22, 11);
  bola(g, x, y + 6, 11, 5, '#4a3020');
  bola(g, x, y - 5, 11, 6, '#b08050');
  bola(g, x, y - 5, 7, 3.5, '#8a5c36');
  bola(g, x, y - 5, 3, 1.5, '#b08050');
}

/* o chão inteiro da arena, pronto, num desenho só */
export function svChao(semente) {
  const c = document.createElement('canvas');
  c.width = SV.W * T;
  c.height = SV.H * T;
  const g = c.getContext('2d'),
    R = rnd(semente + 99);
  g.fillStyle = '#31512c';
  g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = 0.35;
    bola(
      g,
      R() * c.width,
      R() * c.height,
      30 + R() * 70,
      20 + R() * 45,
      ['#2a4526', '#3a5c32', '#4a5a30', '#24401f'][(R() * 4) | 0],
    );
  }
  g.globalAlpha = 1;
  /* terra no meio, onde ficam as melhores armas */
  for (let i = 0; i < 90; i++) {
    g.globalAlpha = 0.5;
    bola(g, c.width / 2 + (R() - 0.5) * 300, c.height / 2 + (R() - 0.5) * 220, 22 + R() * 34, 14 + R() * 22, '#6a5436');
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 2600; i++) {
    const x = R() * c.width,
      y = R() * c.height;
    g.strokeStyle = ['#487038', '#5a8240', '#26421f'][(R() * 3) | 0];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 2 + R() * 4, y - 3 - R() * 4);
    g.stroke();
  }
  for (let i = 0; i < 140; i++)
    bola(g, R() * c.width, R() * c.height, 1.8, 1.8, ['#d8c860', '#c8d8e8', '#c86a70'][(R() * 3) | 0]);
  /* borda de mata fechada */
  g.fillStyle = '#10200f';
  g.fillRect(0, 0, c.width, T);
  g.fillRect(0, c.height - T, c.width, T);
  g.fillRect(0, 0, T, c.height);
  g.fillRect(c.width - T, 0, T, c.height);
  for (let x = 16; x < c.width; x += 26) {
    arvore(g, R, x, 34 + R() * 6);
    arvore(g, R, x, c.height - 8 + R() * 6);
  }
  for (let y = 56; y < c.height - 20; y += 30) {
    arvore(g, R, 12 + R() * 6, y);
    arvore(g, R, c.width - 12 - R() * 6, y);
  }
  const O = svMapa(semente).sort((a, b) => a.y - b.y);
  for (const o of O) [arvore, pedra, ruina, toco, arvore, pedra][o.k](g, R, o.x * T, o.y * T);
  return c;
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
