import '../../interface/entrada/volume-novidades.js'; // ordem de carga
import { pick, T, clamp } from '../../core/util.js';
import { vh, camY, vw, camX, MAP, now, A } from '../../core/estado.js';
import { $set_drawGround, drawGround, telaChao } from '../../motor/desenho/chao.js';
import { rnd, part } from '../../motor/efeitos/particulas.js';
import { hsh, TAU, disc } from '../../motor/efeitos/pecas.js';
import { halo71 } from '../../motor/efeitos/espiritos-selos.js';
import { TORRE_ENFEITE } from '../../dados/torre-enfeites.js';
import { semente } from '../../dados/dungeons/cavernas.js';
import { kitObjetos, pedra, mancha, tintaPedra } from './cavernas.js';
import { objSrc, luzesObj } from '../../motor/desenho/objetos.js';
import { blankMap, $set_buildDungeon, buildDungeon } from '../mundo/mapas.js';
import { seeded } from './andares.js';
import { gq } from '../../motor/desenho/quadro.js';
import { SCREEN } from '../../interface/base.js';
/* =====================================================================
   CENÁRIO DA TORRE INFINITA (v72) — terraços redondos acima das nuvens.
   Nada de corredor nem parede de dungeon: cada andar é o topo aberto da
   torre, pintado aqui mesmo, com céu, nuvens e outras torres ao longe.
   10 regiões (uma a cada 25 andares) × 10 plantas. MAP.torre liga o céu.
   formas da planta: ['o', x, y, raio] terraço · ['p', x0, y0, x1, y1, largura] ponte · ['f', x, y, raio] vão
   ===================================================================== */
const TORRE_CEU = [
  {
    n: 'Alicerces',
    ceu: ['#3f78b8', '#a9cdea', '#f4e6c8'],
    pd: ['#d2c4a2', '#a99a78', '#6e6048'],
    cor: '#c8862e',
    nv: '#ffffff',
    amb: [30, 24, 12, 0.1],
    ob: ['column', 'bannerR'],
    fl: 'fire',
    em: 'rosa',
    astro: ['sol', '#fff2c0'],
  },
  {
    n: 'Mata Suspensa',
    ceu: ['#2f8a86', '#8ed6b4', '#f2f6c0'],
    pd: ['#a8b48a', '#7c8c62', '#46583a'],
    cor: '#4aa84a',
    nv: '#f2fff0',
    amb: [10, 30, 14, 0.14],
    ob: ['mboulder0', 'mushG', 'bannerG'],
    fl: 'fire',
    em: 'folha',
    astro: ['sol', '#f8ffc8'],
    cai: ['#7ad04a', '#c8e86a'],
    ar: 1,
  },
  {
    n: 'Terraço dos Ventos',
    ceu: ['#4aa0d8', '#c4ecff', '#ffffff'],
    pd: ['#e6eef2', '#b4c6d0', '#7e94a4'],
    cor: '#3aa6d8',
    nv: '#ffffff',
    amb: [16, 30, 40, 0.06],
    ob: ['columnI', 'bannerG'],
    fl: 'gelo',
    em: 'vento',
    astro: ['sol', '#ffffff'],
    cai: ['#ffffff', '#c4ecff'],
  },
  {
    n: 'Relicário Lunar',
    ceu: ['#0a0f34', '#27346e', '#6a78b8'],
    pd: ['#a4aac4', '#767c9c', '#464a68'],
    cor: '#8f9cff',
    nv: '#aeb8ea',
    amb: [8, 10, 40, 0.4],
    ob: ['column', 'bannerP', 'pcry0'],
    fl: 'cripta',
    em: 'lua',
    astro: ['lua', '#eef2ff'],
    est: 1,
  },
  {
    n: 'Jardim Venenoso',
    ceu: ['#2a1a4a', '#6a3a7a', '#c8e06a'],
    pd: ['#8e9a7a', '#66705a', '#3c4438'],
    cor: '#a03ad0',
    nv: '#c8b8e0',
    amb: [24, 10, 34, 0.28],
    ob: ['mushP', 'mushG', 'pcry0'],
    fl: 'pantano',
    em: 'flor',
    astro: ['lua', '#e8ffb0'],
    cai: ['#d08aff', '#a8e04a'],
    ar: 1,
  },
  {
    n: 'Veios de Cristal',
    ceu: ['#123a5a', '#3a8ab0', '#c4f4ff'],
    pd: ['#8ea2b4', '#647888', '#3a4a5a'],
    cor: '#2ad4e8',
    nv: '#d8f6ff',
    amb: [6, 22, 40, 0.26],
    ob: ['bcry1', 'pcry1', 'gcry1', 'bcry0'],
    fl: 'cristal',
    em: 'cristal',
    astro: ['sol', '#d8ffff'],
    est: 1,
  },
  {
    n: 'Neves Eternas',
    ceu: ['#5a7ab8', '#b8d0f0', '#fbe6f0'],
    pd: ['#eef4fb', '#c2d2e6', '#8a9ebc'],
    cor: '#6aa8f0',
    nv: '#ffffff',
    amb: [16, 26, 54, 0.14],
    ob: ['columnI', 'spikeI', 'bcry0'],
    fl: 'gelo',
    em: 'floco',
    astro: ['sol', '#ffffff'],
    cai: ['#ffffff', '#e8f4ff'],
  },
  {
    n: 'Fornalha',
    ceu: ['#2a0a0c', '#8a2a12', '#ffa03a'],
    pd: ['#8a6e62', '#5e463e', '#34241f'],
    cor: '#ff6a1a',
    nv: '#c86a4a',
    amb: [44, 10, 4, 0.3],
    ob: ['columnR', 'rcry1', 'rcry0'],
    fl: 'lava',
    em: 'sol',
    astro: ['sol', '#ffd08a'],
    sobe: ['#ffb03a', '#ff6a1a'],
  },
  {
    n: 'Observatório Partido',
    ceu: ['#04041a', '#1a1448', '#5a3a8a'],
    pd: ['#8a86a8', '#605c80', '#38345a'],
    cor: '#f0c85a',
    nv: '#7a6ab0',
    amb: [8, 6, 34, 0.42],
    ob: ['column', 'pcry1', 'bannerP'],
    fl: 'abismo',
    em: 'astro',
    astro: ['planeta', '#e8b06a'],
    est: 1,
  },
  {
    n: 'Ninho das Nuvens',
    ceu: ['#e88a5a', '#ffd0a0', '#fff2dc'],
    pd: ['#f6ead2', '#dcc49a', '#a88a60'],
    cor: '#e8603a',
    nv: '#fff0e0',
    amb: [50, 24, 10, 0.1],
    ob: ['column', 'bannerR'],
    fl: 'fire',
    em: 'asa',
    astro: ['sol', '#fff6d0'],
    cai: ['#fff6e0', '#ffd8a0'],
  },
];
const TORRE_PLANTA = [
  [['o', 20, 16, 11.4]],
  [
    ['o', 11.5, 20, 8],
    ['o', 29, 12, 7.6],
    ['p', 11.5, 20, 29, 12, 4],
  ],
  [
    ['o', 20, 16.5, 12.4],
    ['f', 20, 16, 4],
  ],
  [
    ['o', 20, 16, 9],
    ['o', 9.5, 9, 4.6],
    ['o', 30.5, 9, 4.6],
    ['o', 9.5, 23.5, 4.6],
    ['o', 30.5, 23.5, 4.6],
    ['p', 9.5, 9, 30.5, 23.5, 3.2],
    ['p', 30.5, 9, 9.5, 23.5, 3.2],
  ],
  [
    ['o', 20, 8.6, 6.4],
    ['o', 10, 22.5, 6.6],
    ['o', 30, 22.5, 6.6],
    ['p', 20, 8.6, 10, 22.5, 3.4],
    ['p', 20, 8.6, 30, 22.5, 3.4],
    ['p', 10, 22.5, 30, 22.5, 3.4],
  ],
  [
    ['o', 13.5, 16, 9.6],
    ['o', 26.5, 16, 9.6],
  ],
  [
    ['o', 20, 16, 6.8],
    ['p', 6, 16, 34, 16, 5.4],
    ['p', 20, 5, 20, 27.5, 5.4],
    ['o', 6.8, 16, 4.4],
    ['o', 33.2, 16, 4.4],
    ['o', 20, 6, 4.2],
    ['o', 20, 26.6, 4.4],
  ],
  [
    ['o', 20, 16, 12.2],
    ['f', 20, 10, 5.4],
  ],
  [
    ['o', 20, 21, 8.4],
    ['o', 8.5, 10.5, 5.6],
    ['o', 31.5, 10.5, 5.6],
    ['o', 20, 7, 4.4],
    ['p', 8.5, 10.5, 20, 7, 3],
    ['p', 31.5, 10.5, 20, 7, 3],
    ['p', 8.5, 10.5, 20, 21, 3.4],
    ['p', 31.5, 10.5, 20, 21, 3.4],
  ],
  [
    ['o', 20, 17, 12.6],
    ['o', 20, 7.5, 6],
  ],
];
const TOR_W = 40,
  TOR_H = 38;
/* distância até a borda do piso (positivo = dentro), em quadros */
function torreDentro(F, x, y) {
  let d = -9;
  for (const f of F) {
    if (f[0] === 'o') d = Math.max(d, f[3] - Math.hypot(x - f[1], y - f[2]));
    else if (f[0] === 'p') {
      const [, a, b, c, e, w] = f,
        L = (c - a) ** 2 + (e - b) ** 2,
        t = clamp(((x - a) * (c - a) + (y - b) * (e - b)) / L, 0, 1);
      d = Math.max(d, w / 2 - Math.hypot(x - a - (c - a) * t, y - b - (e - b) * t));
    }
  }
  for (const f of F) if (f[0] === 'f') d = Math.min(d, Math.hypot(x - f[1], y - f[2]) - f[3]);
  return d;
}
/* planta em texto: P começo, B chefe, m monstro, # céu */
function torreMapa(b, i) {
  const F = TORRE_PLANTA[i],
    R = seeded('torre' + b + ':' + i),
    g = Array.from({ length: TOR_H }, (_, y) =>
      Array.from({ length: TOR_W }, (_, x) => (torreDentro(F, x + 0.5, y + 0.5) > 0.75 ? '.' : '#')),
    ),
    L = [];
  /* pontinha de piso separada do resto (ao lado do vão central) não conta: o chefe ou um monstro ficava preso nela */
  {
    const V = new Set(),
      q = [];
    for (let y = TOR_H - 1; y >= 0 && !q.length; y--) {
      const x = g[y].indexOf('.', 14);
      if (x >= 0) q.push([x, y]);
    }
    for (V.add(q[0] + ''); q.length;) {
      const [x, y] = q.pop();
      for (const [a, c] of [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ])
        if (g[c] && g[c][a] === '.' && !V.has(a + ',' + c)) {
          V.add(a + ',' + c);
          q.push([a, c]);
        }
    }
    for (let y = 0; y < TOR_H; y++) for (let x = 0; x < TOR_W; x++) if (!V.has(x + ',' + y)) g[y][x] = '#';
  }
  for (let y = 0; y < TOR_H; y++)
    for (let x = 0; x < TOR_W; x++) if (g[y][x] === '.') L.push([x, y, torreDentro(F, x + 0.5, y + 0.5)]);
  const perto = (x, y) =>
      L.filter(q => q[2] > 1.4).reduce(
        (a, q) => (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? q : a),
        L[0],
      ),
    P0 = perto(i === 1 ? 7 : 20, 30),
    B0 = i === 9 ? perto(20, 8) : perto(20, 4);
  g[P0[1]][P0[0]] = 'P';
  g[B0[1]][B0[0]] = 'B';
  let n = 0;
  for (let t = 0; t < 900 && n < 26; t++) {
    const q = L[Math.floor(R() * L.length)];
    if (q[2] > 1 && g[q[1]][q[0]] === '.' && Math.hypot(q[0] - P0[0], q[1] - P0[1]) > 5) {
      g[q[1]][q[0]] = 'm';
      n++;
    }
  }
  return g.map(r => r.join(''));
}
const torNuvem = new Map();
/* nuvem fofa, pintada uma vez por cor */
function nuvemTor(cor, v) {
  const k = cor + v;
  if (torNuvem.has(k)) return torNuvem.get(k);
  const c = document.createElement('canvas');
  c.width = 420;
  c.height = 190;
  const g = c.getContext('2d'),
    R = seeded('nuvem' + v);
  for (let i = 0; i < 34; i++) {
    const u = i / 33,
      x = 60 + u * 300,
      r = (24 + R() * 40) * (0.45 + Math.sin(u * Math.PI) * 0.8),
      y = 122 - Math.sin(u * Math.PI) * 38 * R(),
      q = g.createRadialGradient(x, y - r * 0.3, r * 0.1, x, y, r);
    q.addColorStop(0, cor);
    q.addColorStop(0.55, cor + 'd8');
    q.addColorStop(1, cor + '00');
    g.fillStyle = q;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  g.globalCompositeOperation = 'source-atop';
  const q = g.createLinearGradient(0, 60, 0, 180);
  q.addColorStop(0, 'rgba(255,255,255,.35)');
  q.addColorStop(0.5, 'rgba(255,255,255,0)');
  q.addColorStop(1, 'rgba(40,50,90,.28)');
  g.fillStyle = q;
  g.fillRect(0, 0, 420, 190);
  torNuvem.set(k, c);
  return c;
}
/* torres distantes: silhuetas claras que mudam com a região */
function longeTor(C) {
  const c = document.createElement('canvas');
  c.width = 1500;
  c.height = 900;
  const g = c.getContext('2d'),
    R = seeded('longe' + C.n);
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 165 + R() * 60,
      w = 26 + R() * 46,
      y = 170 + R() * 330,
      z = 0.22 + 0.3 * (w / 72),
      q = g.createLinearGradient(0, y, 0, 900);
    q.addColorStop(0, C.pd[1]);
    q.addColorStop(0.75, C.ceu[1]);
    q.addColorStop(1, C.ceu[1] + '00');
    g.globalAlpha = z;
    g.fillStyle = q;
    g.fillRect(x - w / 2, y, w, 900 - y);
    g.fillStyle = C.pd[2];
    g.fillRect(x + w * 0.2, y, w * 0.3, 700 - y > 0 ? 500 : 200);
    g.fillStyle = C.pd[0];
    g.fillRect(x - w * 0.7, y - 8, w * 1.4, 12);
    for (let j = -3; j <= 3; j++) g.fillRect(x + j * w * 0.2 - w * 0.06, y - 16, w * 0.12, 9);
    if (i % 2) {
      g.fillStyle = C.cor;
      g.beginPath();
      g.moveTo(x - w * 0.6, y - 8);
      g.lineTo(x, y - 40 - w);
      g.lineTo(x + w * 0.6, y - 8);
      g.fill();
    }
    g.fillStyle = '#fff2b0';
    g.globalAlpha = z * 1.8;
    for (let j = 0; j < 5; j++) g.fillRect(x - w * 0.2 + (j % 2) * w * 0.3, y + 24 + j * 42, 4, 8);
  }
  g.globalAlpha = 1;
  return c;
}
/* desenho do meio do piso, um por região */
function emblemaTor(g, em, x, y, r, a, b) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = g.fillStyle = a;
  g.lineWidth = r * 0.045;
  const raio = (n, f) => {
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate((i / n) * TAU);
        f(i);
        g.restore();
      }
    },
    tri = (w, r0, r1) => {
      g.beginPath();
      g.moveTo(-w, -r0);
      g.lineTo(0, -r1);
      g.lineTo(w, -r0);
      g.fill();
    };
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.stroke();
  g.beginPath();
  g.arc(0, 0, r * 0.88, 0, TAU);
  g.lineWidth = r * 0.02;
  g.stroke();
  g.lineWidth = r * 0.045;
  if (em === 'rosa') {
    raio(8, i => {
      g.fillStyle = i % 2 ? b : a;
      tri(r * 0.12, r * 0.16, i % 2 ? r * 0.58 : r * 0.84);
    });
  } else if (em === 'folha' || em === 'flor')
    raio(em === 'flor' ? 7 : 6, i => {
      g.fillStyle = em === 'flor' && i % 2 ? b : a;
      g.beginPath();
      g.moveTo(0, -r * 0.1);
      g.bezierCurveTo(r * 0.32, -r * 0.34, r * 0.2, -r * 0.7, 0, -r * 0.82);
      g.bezierCurveTo(-r * 0.2, -r * 0.7, -r * 0.32, -r * 0.34, 0, -r * 0.1);
      g.fill();
    });
  else if (em === 'vento')
    raio(5, () => {
      g.beginPath();
      g.arc(0, -r * 0.38, r * 0.34, Math.PI * 0.5, Math.PI * 1.75);
      g.stroke();
      g.beginPath();
      g.arc(-r * 0.02, -r * 0.42, r * 0.16, Math.PI * 0.5, Math.PI * 1.75);
      g.stroke();
    });
  else if (em === 'lua') {
    g.beginPath();
    g.arc(0, 0, r * 0.56, 0.6, TAU - 0.6);
    g.arc(r * 0.26, 0, r * 0.42, TAU - 1, 1, true);
    g.fill();
    raio(12, () => {
      g.beginPath();
      g.arc(0, -r * 0.74, r * 0.04, 0, 7);
      g.fill();
    });
  } else if (em === 'cristal')
    raio(6, i => {
      g.fillStyle = i % 2 ? b : a;
      g.beginPath();
      g.moveTo(0, -r * 0.14);
      g.lineTo(r * 0.15, -r * 0.5);
      g.lineTo(0, -r * 0.82);
      g.lineTo(-r * 0.15, -r * 0.5);
      g.fill();
    });
  else if (em === 'floco')
    raio(6, () => {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -r * 0.8);
      for (const d of [0.35, 0.56]) {
        g.moveTo(0, -r * d);
        g.lineTo(r * 0.16, -r * (d + 0.16));
        g.moveTo(0, -r * d);
        g.lineTo(-r * 0.16, -r * (d + 0.16));
      }
      g.stroke();
    });
  else if (em === 'sol') {
    g.beginPath();
    g.arc(0, 0, r * 0.32, 0, 7);
    g.fill();
    raio(16, i => {
      g.fillStyle = i % 2 ? b : a;
      tri(r * 0.06, r * 0.38, i % 2 ? r * 0.62 : r * 0.82);
    });
  } else if (em === 'astro') {
    for (const [q, z] of [
      [0.8, 0.3],
      [0.56, 1.4],
      [0.34, 2.6],
    ]) {
      g.beginPath();
      g.ellipse(0, 0, r * q, r * q * 0.42, z, 0, TAU);
      g.stroke();
      g.beginPath();
      g.arc(Math.cos(z) * r * q, Math.sin(z) * r * q, r * 0.06, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.arc(0, 0, r * 0.13, 0, 7);
    g.fill();
  } else {
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i % 2 ? b : a;
        g.save();
        g.scale(s, 1);
        g.rotate(-0.5 + i * 0.32);
        g.beginPath();
        g.ellipse(r * 0.44, 0, r * (0.4 - i * 0.04), r * 0.075, 0, 0, 7);
        g.fill();
        g.restore();
      }
    g.beginPath();
    g.arc(0, 0, r * 0.12, 0, 7);
    g.fill();
  }
  g.restore();
}
/* pinta o andar inteiro numa imagem com o céu transparente */
function torrePinta(g, F, C, sem) {
  const R = seeded(sem),
    W = TOR_W * T,
    H = TOR_H * T,
    [cl, md, es] = C.pd,
    O = F.filter(f => f[0] === 'o').sort((a, b) => a[2] - b[2]),
    PT0 = F.filter(f => f[0] === 'p'),
    V = F.filter(f => f[0] === 'f');
  /* corpo das torres, visto por baixo da borda: some na névoa */
  const fd = document.createElement('canvas');
  fd.width = W;
  fd.height = H;
  const c = fd.getContext('2d');
  for (const [, x0, y0, r0] of O) {
    const x = x0 * T,
      y = y0 * T,
      r = r0 * T - 5,
      L = Math.min(H - y - 4, r + 190),
      q = c.createLinearGradient(x - r, 0, x + r, 0);
    q.addColorStop(0, es);
    q.addColorStop(0.3, cl);
    q.addColorStop(0.55, md);
    q.addColorStop(1, es);
    c.save();
    c.beginPath();
    c.rect(x - r, y, r * 2, L);
    c.clip();
    c.fillStyle = q;
    c.fillRect(x - r, y, r * 2, L);
    c.globalAlpha = 0.5;
    c.strokeStyle = es;
    c.lineWidth = 1.6;
    for (let k = 14; k < L + r; k += 15) {
      c.beginPath();
      c.arc(x, y + k - r * 0.0, r, 0.02, Math.PI - 0.02);
      c.stroke();
      for (let j = 0; j < 22; j++) {
        const a = ((j + ((k / 15) % 2) * 0.5) / 22) * Math.PI,
          X = x + Math.cos(a) * r,
          Y = y + k + Math.sin(a) * r;
        c.beginPath();
        c.moveTo(X, Y);
        c.lineTo(X, Y + 15);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    for (let j = 0; j < 5; j++) {
      const a = (0.18 + j * 0.16) * Math.PI,
        X = x + Math.cos(a) * r * 0.96,
        Y = y + Math.sin(a) * r + 46 + (j % 2) * 34;
      c.fillStyle = es;
      c.beginPath();
      c.roundRect(X - 6, Y - 12, 12, 22, 6);
      c.fill();
      c.fillStyle = '#ffe08a';
      c.beginPath();
      c.roundRect(X - 3.6, Y - 9, 7.2, 17, 4);
      c.fill();
    }
    c.restore();
    c.save();
    c.globalCompositeOperation = 'destination-out';
    const f = c.createLinearGradient(0, y + r + 40, 0, y + r + 170);
    f.addColorStop(0, 'rgba(0,0,0,0)');
    f.addColorStop(1, '#000');
    c.fillStyle = f;
    c.fillRect(x - r - 2, y + r + 40, r * 2 + 4, 400);
    c.restore();
  }
  g.drawImage(fd, 0, 0, W, H);
  /* pontes: arco de pedra com corrimão */
  for (const [, a, b, d, e, w] of PT0) {
    const L = Math.hypot(d - a, e - b) * T,
      an = Math.atan2(e - b, d - a),
      h = (w * T) / 2;
    g.save();
    g.translate(0, 13);
    g.translate(a * T, b * T);
    g.rotate(an);
    g.fillStyle = es;
    g.fillRect(0, -h, L, h * 2);
    g.restore();
    g.save();
    g.translate(a * T, b * T);
    g.rotate(an);
    g.fillStyle = md;
    g.fillRect(0, -h, L, h * 2);
    for (let k = 0; k < L; k += 21) {
      g.fillStyle = R() < 0.5 ? cl : md;
      g.globalAlpha = 0.55;
      g.fillRect(k + 1, -h + 8, 19, h - 9);
      g.fillRect(k + 1, 1, 19, h - 9);
      g.globalAlpha = 1;
    }
    g.fillStyle = cl;
    g.fillRect(0, -h, L, 6);
    g.fillRect(0, h - 6, L, 6);
    g.fillStyle = C.cor;
    g.fillRect(0, -2.4, L, 4.8);
    g.fillStyle = es;
    for (let k = 8; k < L; k += 34) {
      g.fillRect(k, -h - 3, 9, 9);
      g.fillRect(k, h - 6, 9, 9);
    }
    g.restore();
  }
  /* terraços */
  for (const [, x0, y0, r0] of O) {
    const x = x0 * T,
      y = y0 * T,
      r = r0 * T;
    g.save();
    g.fillStyle = es;
    g.beginPath();
    g.arc(x, y + 11, r, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.clip();
    const q = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
    q.addColorStop(0, cl);
    q.addColorStop(1, md);
    g.fillStyle = q;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    const n = Math.max(2, Math.round(r / 44)),
      passo = (r * 0.86) / n;
    for (let i = n; i > 0; i--) {
      const r1 = passo * i,
        r2 = passo * (i - 1),
        m = Math.max(6, Math.round((TAU * r1) / 46));
      for (let j = 0; j < m; j++) {
        const a0 = ((j + (i % 2) * 0.5) / m) * TAU,
          a1 = a0 + TAU / m,
          z = R();
        g.fillStyle = z < 0.4 ? cl : z < 0.8 ? md : es;
        g.globalAlpha = z < 0.4 ? 0.55 : z < 0.8 ? 0.4 : 0.16;
        g.beginPath();
        g.arc(x, y, r1 - 1.2, a0 + 0.012, a1 - 0.012);
        g.arc(x, y, r2 + 1.2, a1 - 0.012, a0 + 0.012, true);
        g.fill();
        if (z > 0.93) {
          g.globalAlpha = 0.5;
          g.strokeStyle = es;
          g.lineWidth = 1.2;
          let X = x + Math.cos(a0 + 0.1) * r1 * 0.95,
            Y = y + Math.sin(a0 + 0.1) * r1 * 0.95;
          g.beginPath();
          g.moveTo(X, Y);
          for (let s = 0; s < 4; s++) {
            X += (R() - 0.5) * 20;
            Y += (R() - 0.5) * 20;
            g.lineTo(X, Y);
          }
          g.stroke();
        }
      }
      g.globalAlpha = 0.55;
      g.strokeStyle = es;
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(x, y, r1, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 0.9;
    g.strokeStyle = C.cor;
    g.lineWidth = Math.max(3, r * 0.028);
    g.beginPath();
    g.arc(x, y, r * 0.8, 0, TAU);
    g.stroke();
    g.globalAlpha = 1;
    g.restore();
  }
  for (const [, x0, y0, r0] of O)
    if (!V.some(v => Math.hypot(v[1] - x0, v[2] - y0) < v[3])) {
      g.save();
      g.globalAlpha = 0.8;
      emblemaTor(g, C.em, x0 * T, y0 * T, r0 * T * 0.5, C.cor, es);
      g.restore();
    }
  if (F.length === 2 && F[1][0] === 'o') {
    g.save();
    g.globalAlpha = 0.8;
    emblemaTor(g, C.em, 20 * T, 16 * T, 110, C.cor, es);
    g.restore();
  }
  /* vãos: o poço da torre, com luz lá embaixo */
  for (const [, x0, y0, r0] of V) {
    const x = x0 * T,
      y = y0 * T,
      r = r0 * T;
    g.fillStyle = cl;
    g.beginPath();
    g.arc(x, y, r + 9, 0, TAU);
    g.fill();
    g.fillStyle = es;
    g.beginPath();
    g.arc(x, y, r + 1, 0, TAU);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.clip();
    const q = g.createRadialGradient(x, y + r * 0.7, 4, x, y + r * 0.3, r * 1.3);
    q.addColorStop(0, '#ffffff');
    q.addColorStop(0.25, C.cor);
    q.addColorStop(0.75, es);
    q.addColorStop(1, '#0a0a14');
    g.fillStyle = q;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.strokeStyle = 'rgba(0,0,0,.35)';
    g.lineWidth = 2;
    for (let k = 10; k < r * 1.6; k += 13) {
      g.beginPath();
      g.arc(x, y + k, r, Math.PI, TAU);
      g.stroke();
    }
    g.restore();
  }
  /* parapeito em volta de tudo que dá para o céu */
  const blo = [];
  for (const [i, f] of F.entries())
    if (f[0] === 'o') {
      const m = Math.round((TAU * f[3] * T) / 26);
      for (let j = 0; j < m; j++) {
        const a = (j / m) * TAU,
          X = f[1] + Math.cos(a) * (f[3] - 0.16),
          Y = f[2] + Math.sin(a) * (f[3] - 0.16),
          G = F.filter((q, z) => z !== i && q[0] !== 'f');
        if (!G.length || torreDentro(G, X, Y) < 0.12) blo.push([X * T, Y * T, j % 2]);
      }
    }
  blo.sort((a, b) => a[1] - b[1]);
  for (const [X, Y, k] of blo) {
    const h = k ? 15 : 8,
      w = 13;
    g.fillStyle = es;
    g.fillRect(X - w - 1, Y - h - 1, w * 2 + 2, h + 11);
    g.fillStyle = md;
    g.fillRect(X - w, Y - 2, w * 2, 11);
    g.fillStyle = cl;
    g.fillRect(X - w, Y - h, w * 2, h - 1);
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.fillRect(X - w, Y - h, w * 2, 2);
    if (k) {
      g.fillStyle = C.cor;
      g.fillRect(X - 3, Y, 6, 6);
    }
  }
}
/* terra, pedras soltas e ruínas por cima do terraço (v162). O que existe em cada região está em dados/torre-enfeites.js */
function enfeitaTerraco(M, d, rows, g, F, C) {
  const E = TORRE_ENFEITE[d.reg],
    TI = A.theme[E.tex],
    R = semente('torre162:' + d.reg + ':' + d.pl),
    ch = (x, y) => (rows[y] && rows[y][x]) || '#',
    piso = (x, y) => ch(x, y) !== '#',
    longe = (x, y, n) => [M.start, M.boss].every(p => Math.max(Math.abs(p[0] - x), Math.abs(p[1] - y)) >= n),
    ponte = (x, y) => F.some(q => q[0] === 'p' && torreDentro([q], x + 0.5, y + 0.5) > -0.8);
  /* só pinta onde já existe piso: o céu continua limpo */
  g.save();
  g.globalCompositeOperation = 'source-atop';
  if (TI) {
    g.fillStyle = tintaPedra(g, TI, 0);
    for (let i = 0; i < 90; i++) {
      const x = R() * TOR_W * T,
        y = R() * TOR_H * T,
        r = Math.min(50 + R() * 90, torreDentro(F, x / T, y / T) * T);
      if (r < 30) continue; // só dentro do terraço, nunca na parede da torre
      const f = R() * 6;
      for (const [k, a] of [
        [1, 0.34],
        [0.8, 0.4],
        [0.58, 0.45],
      ]) {
        g.globalAlpha = a;
        g.beginPath();
        for (let q = 0; q < 22; q++) {
          const b = (q / 22) * TAU,
            z = r * k * (0.8 + 0.16 * Math.sin(b * 3 + f) + 0.1 * Math.sin(b * 7 + f * 2));
          g.lineTo(x + Math.cos(b) * z, y + Math.sin(b) * z * 0.8);
        }
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }
  for (let i = 0; i < 60; i++) mancha(g, R() * TOR_W * T, R() * TOR_H * T, 40 + R() * 60, [0, 0, 0], 0.2);
  g.restore();
  /* pedras soltas na borda */
  const tons = [0.72, 0.95, 1.18].map(k => `rgb(${E.pedra.map(v => Math.min(255, v * k) | 0)})`);
  for (let y = 1; y < TOR_H - 1; y++)
    for (let x = 1; x < TOR_W - 1; x++) {
      if (!piso(x, y)) continue;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!piso(x + dx, y + dy))
          for (let i = 0; i < 3; i++)
            pedra(
              g,
              R,
              x * T + 16 + dx * (13 + R() * 6) + (dx ? 0 : (R() - 0.5) * 32),
              y * T + 16 + dy * (12 + R() * 7) + (dy ? 0 : (R() - 0.5) * 32),
              3.5 + R() * 6.5,
              tons[(R() * 3) | 0],
            );
    }
  /* objetos */
  const { poe } = kitObjetos(M, ch, longe),
    usado = [],
    espaco = (x, y, n) => !usado.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < n),
    [bx, by] = M.boss;
  for (const [s, dx, dy, sc] of E.marco)
    for (const k of [0, 1, 2, 3]) {
      const x = bx + dx,
        y = by + dy + k;
      if (!piso(x, y) || M.blk[y * TOR_W + x] || ponte(x, y)) continue;
      if (poe(s, x, y, sc, 1)) {
        usado.push([x, y]);
        break;
      }
    }
  const V = [];
  for (let y = 2; y < TOR_H - 2; y++)
    for (let x = 2; x < TOR_W - 2; x++) {
      if (ch(x, y) !== '.' || M.blk[y * TOR_W + x] || !longe(x, y, 3) || ponte(x, y)) continue;
      const cima = !piso(x, y - 1) || !piso(x, y - 2),
        baixo = !piso(x, y + 1) || !piso(x, y + 2);
      if (cima || baixo || !piso(x - 1, y) || !piso(x + 1, y)) V.push([x, y, R(), baixo && !cima]);
    }
  V.sort((a, b) => a[2] - b[2]);
  let n = 0;
  for (const [x, y, , baixo] of V) {
    if (n >= 26) break;
    if (!espaco(x, y, 4)) continue;
    /* de quatro em quatro, um braseiro */
    if (n % 4 === 1) {
      if (!poe(/^(gelo)$/.test(C.fl) ? 'd:brazierI' : 'd:brazier', x, y)) continue;
      M.flames.push({ x: x * T + 16, y: y * T - 22, k: C.fl });
      M.lights.push({ x: x * T + 16, y: y * T - 22, r: 190, c: hx3(C.cor), f: 1 });
    } else {
      const s = E.beira[(R() * E.beira.length) | 0],
        S = objSrc(s);
      /* na beira de baixo só peça baixa, para não esconder o herói */
      if (!S || !S.r || (baixo && S.r[3] > 72) || !poe(s, x, y)) continue;
    }
    usado.push([x, y]);
    n++;
  }
  for (let i = 0, k = 0; i < 260 && k < 16; i++) {
    const x = (R() * TOR_W) | 0,
      y = (R() * TOR_H) | 0;
    if (!piso(x, y) || !piso(x - 1, y) || !piso(x + 1, y) || !piso(x, y + 1) || !piso(x, y - 1) || !espaco(x, y, 4))
      continue;
    poe(E.meio[(R() * E.meio.length) | 0], x, y);
    usado.push([x, y]);
    k++;
  }
  luzesObj(M);
  const K = M.lights.slice();
  M.lo = (M.lo || []).filter(l => {
    if (K.length > 15 || K.some(q => Math.abs(q.x - l.x) + Math.abs(q.y - l.y) < 6.5 * T)) return false;
    K.push(l);
    return true;
  });
  [M.boss, ...M.spawns.filter((_, i) => i % 9 === 4)].slice(0, 4).forEach(([x, y], i) => {
    const cor = E.luz[i % E.luz.length];
    M.lights.push({ x: x * T + 16, y: y * T + 8, r: 220, c: cor });
    g.save();
    g.globalCompositeOperation = 'source-atop';
    mancha(g, x * T + 16, y * T + 8, 170, cor, 0.12);
    g.restore();
  });
}
/* monta o MAP do andar */
{
  const b0 = buildDungeon;
  $set_buildDungeon(function (d) {
    if (!d.torre) return b0(d);
    const rows = d.mapa,
      C = TORRE_CEU[d.reg],
      F = TORRE_PLANTA[d.pl],
      M = blankMap('dungeon', TOR_W, TOR_H);
    M.torre = C;
    M.fog = hx3(C.nv);
    M.theme = d.tema;
    M.amb = C.amb;
    M.d = d;
    M.op = new Uint8Array(TOR_W * TOR_H);
    M.longe = C._l || (C._l = longeTor(C));
    for (let y = 0; y < TOR_H; y++)
      for (let x = 0; x < TOR_W; x++) {
        const k = rows[y][x];
        if (k === '#') M.blk[y * TOR_W + x] = 1;
        if (k === 'P') M.start = [x, y];
        if (k === 'B') M.boss = [x, y];
        if (k === 'm') M.spawns.push([x, y]);
      }
    const [cv0, g] = telaChao(TOR_W * T, TOR_H * T);
    torrePinta(g, F, C, 'p' + d.reg + d.pl);
    M.ground = cv0;
    enfeitaTerraco(M, d, rows, g, F, C);
    for (const f of F) if (f[0] === 'f') M.lights.push({ x: f[1] * T, y: f[2] * T, r: f[3] * 60, c: hx3(C.cor), p: 0 });
    if (!M.spawns.length) M.spawns.push(M.boss);
    return M;
  });
  const g0 = drawGround;
  $set_drawGround(function (c, M) {
    if (M.torre) ceuTorre(c, M);
    return g0(c, M);
  });
}
const hx3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/* céu: degradê, astro, estrelas, torres ao longe e três camadas de nuvem */
function ceuTorre(c, M) {
  const C = M.torre,
    q = c.createLinearGradient(0, camY, 0, camY + vh);
  q.addColorStop(0, C.ceu[0]);
  q.addColorStop(0.6, C.ceu[1]);
  q.addColorStop(1, C.ceu[2]);
  c.fillStyle = q;
  c.fillRect(camX - 6, camY - 6, vw + 12, vh + 12);
  c.imageSmoothingEnabled = true;
  const px = camX / (TOR_W * T),
    py = camY / (TOR_H * T);
  if (C.est)
    for (let i = 0; i < 70; i++) {
      c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(now / 700 + i * 1.7));
      c.fillStyle = '#fff';
      const s = 1 + hsh(i + 5) * 1.8;
      c.fillRect(camX + hsh(i) * vw, camY + hsh(i + 80) * vh * 0.8, s, s);
    }
  c.globalAlpha = 1;
  {
    const x = camX + vw * 0.8 - px * 60,
      y = camY + vh * 0.17 - py * 40,
      r = Math.min(vw, vh) * 0.085,
      [k, cor] = C.astro;
    halo71(c, x, y, r * 4.4, cor, 0.7);
    disc(c, x, y, r, cor);
    if (k === 'lua') {
      for (const [a, b, z] of [
        [0.2, -0.2, 0.2],
        [-0.3, 0.2, 0.14],
        [0.1, 0.4, 0.1],
      ]) {
        c.globalAlpha = 0.16;
        disc(c, x + a * r, y + b * r, z * r, '#40508a');
        c.globalAlpha = 1;
      }
    }
    if (k === 'planeta') {
      c.globalAlpha = 0.3;
      for (const b of [-0.4, 0, 0.35]) {
        c.fillStyle = '#8a4a2a';
        c.fillRect(x - r * 0.9, y + b * r, r * 1.8, r * 0.14);
      }
      c.globalAlpha = 0.9;
      c.strokeStyle = '#ffe0b0';
      c.lineWidth = r * 0.12;
      c.beginPath();
      c.ellipse(x, y, r * 1.9, r * 0.5, -0.35, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }
  }
  c.drawImage(
    M.longe,
    camX - 60 - px * 260,
    camY + vh * 0.02 - py * 120,
    Math.max(1500, vw * 1.3),
    Math.max(900, vh * 1.15),
  );
  const nv = (n, v, esc, a, s) => {
    for (let i = 0; i < n; i++) {
      const w = 420 * esc * (0.7 + 0.6 * hsh(i + s)),
        L = vw + w * 2,
        x = camX - w + ((((hsh(i * 3 + s) * L + now * v * (0.7 + 0.5 * hsh(i)) - camX * (0.2 + v * 6)) % L) + L) % L),
        y = camY + vh * (0.08 + 0.98 * hsh(i * 7 + s)) - py * 90 * esc;
      c.globalAlpha = a;
      c.drawImage(nuvemTor(C.nv, i % 3), x, y - w * 0.2, w, w * 0.45);
    }
    c.globalAlpha = 1;
  };
  nv(5, 0.006, 0.7, 0.55, 11);
  nv(gq().glow ? 6 : 3, 0.013, 1.25, 0.8, 37);
  c.imageSmoothingEnabled = false;
}
/* o que voa por cima: nuvem fina, folhas, neve, brasas */
setInterval(() => {
  if (!MAP || !MAP.torre || SCREEN !== 'game' || document.hidden) return;
  const C = MAP.torre;
  for (let i = 0; i < 2; i++) {
    if (C.cai)
      part({
        x: camX + rnd(-40, vw),
        y: camY - 10,
        vx: rnd(20, 70),
        vy: rnd(40, 90),
        life: 5200,
        s0: rnd(2.4, 4.4),
        s1: 2,
        col: pick(C.cai),
        shape: C.ar ? 'leaf' : 'glow',
        blend: C.ar ? 'source-over' : 'lighter',
        drag: 1,
        a: 0.9,
      });
    if (C.sobe)
      part({
        x: camX + rnd(0, vw),
        y: camY + vh + 8,
        vx: rnd(-20, 20),
        vy: rnd(-120, -60),
        life: 4200,
        s0: rnd(2, 4),
        s1: 0.6,
        col: pick(C.sobe),
        shape: 'spark',
        drag: 1,
      });
  }
}, 220);

export { torreMapa, TORRE_CEU };
