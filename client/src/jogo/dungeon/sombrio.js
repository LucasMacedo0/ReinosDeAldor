import '../../motor/desenho/objetos.js'; // ordem de carga
/* =====================================================================
   DUNGEONS SOMBRIAS (v134): colunas, correntes e gaiolas nas paredes, barris,
   ruínas e túmulos nos cantos, ossos e sangue no chão. Tudo sorteado a partir
   do próprio mapa (o mesmo andar fica sempre igual) e sem fechar passagem.
   Desenhos: tools/arte/pintura/sombrio.py
   ===================================================================== */
import { T, teima } from '../../core/util.js';
import { seeded } from './andares.js';
import { objSrc, $set_objSrc } from '../../motor/desenho/objetos.js';

/* [x, y, largura, altura] em assets/dungeon/sombrio.webp */
const PECAS = {
  pilastra: [0, 0, 44, 78],
  quebrada: [44, 0, 52, 46],
  barril: [96, 0, 32, 40],
  barris: [128, 0, 58, 48],
  caveiras: [186, 0, 50, 32],
  esqueleto: [236, 0, 62, 28],
  estaca: [298, 0, 28, 56],
  velas: [326, 0, 34, 36],
  correntes: [360, 0, 30, 64],
  gaiola: [390, 0, 38, 78],
  tumulo: [428, 0, 40, 46],
  sarcofago: [468, 0, 72, 36],
  caldeirao: [540, 0, 46, 52],
};
const atlas = teima(new Image()),
  vazio = document.createElement('canvas');
vazio.width = vazio.height = 1;
{
  const s0 = objSrc;
  $set_objSrc(function (s) {
    if (!s.startsWith('dk:')) return s0(s);
    const r = PECAS[s.slice(3)];
    return r ? { im: atlas.complete && atlas.naturalWidth ? atlas : vazio, r } : null;
  });
}

/* rachaduras e manchas pintadas no chão uma vez só (não pesam no quadro) */
function marca(c, R, px, py, tema) {
  const x = px + 6 + R() * 20,
    y = py + 8 + R() * 18;
  if (R() < 0.6) {
    c.strokeStyle = 'rgba(0,0,0,.45)';
    c.lineWidth = 1.2;
    for (let b = 0; b < 3; b++) {
      let a = R() * 6.28,
        qx = x,
        qy = y;
      c.beginPath();
      c.moveTo(qx, qy);
      for (let i = 0; i < 3; i++) {
        a += R() * 1.4 - 0.7;
        qx += Math.cos(a) * (4 + R() * 6);
        qy += Math.sin(a) * (3 + R() * 4);
        c.lineTo(qx, qy);
      }
      c.stroke();
    }
    return;
  }
  c.fillStyle = tema === 'gelo' ? 'rgba(40,10,30,.34)' : 'rgba(70,6,8,.42)';
  for (let i = 0; i < 9; i++) {
    const a = R() * 6.28,
      d = i < 3 ? R() * 4 : 5 + R() * 9;
    c.beginPath();
    c.ellipse(
      x + Math.cos(a) * d,
      y + Math.sin(a) * d * 0.6,
      i < 3 ? 4 + R() * 4 : 0.8 + R() * 2,
      i < 3 ? 2.5 + R() * 3 : 0.8 + R(),
      R() * 3,
      0,
      7,
    );
    c.fill();
  }
}

/* rows = o desenho do mapa em texto; c = o chão já pintado */
function escurece(M, d, rows, c) {
  if (d.tema === 'natal') return;
  atlas.src ||= 'assets/dungeon/sombrio.webp?v=134';
  const R = seeded(d.id + ':' + rows.join('').length + ':' + rows[rows.length >> 1]),
    W = M.W,
    H = M.H,
    ch = (x, y) => (y < 0 || y >= H || x < 0 || x >= W ? '#' : rows[y][x] || '#'),
    wall = (x, y) => '#T'.includes(ch(x, y)),
    livre = (x, y) => !wall(x, y) && ch(x, y) !== '~' && !M.blk[y * W + x],
    /* longe do começo, da saída e do chefe */
    perto = (x, y) => [M.start, M.exit, M.boss].some(p => p && Math.abs(p[0] - x) <= 2 && Math.abs(p[1] - y) <= 2),
    /* mina e caça têm coisas próprias no chão; andar montado pelo ADM também */
    fecha = !d.mina && !d.caca && !d.deco?.objs?.length,
    poe = (n, px, by, extra) => {
      const r = PECAS[n];
      M.objs.push({ ...extra, s: 'dk:' + n, x: px - r[2] / 2, y: by - r[3], by });
    },
    usado = [],
    espaco = (x, y, n) => !usado.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < n);

  if (d.cav) {
    /* as cavernas têm os próprios enfeites e são um pouco mais claras, para dar para ver o desenho */
    M.amb = [M.amb[0] * 0.7, M.amb[1] * 0.7, M.amb[2] * 0.75, M.amb[3] * 0.72];
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++)
        if (ch(x, y) === '.' && !M.blk[y * W + x] && R() < 0.045) marca(c, R, x * T, y * T, d.tema);
    return;
  }
  M.amb = [M.amb[0] * 0.7, M.amb[1] * 0.7, M.amb[2] * 0.75, Math.min(0.91, M.amb[3] + 0.07)];

  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const px = x * T + 16,
        base = (y + 1) * T;
      if (wall(x, y)) {
        /* parede de frente: colunas em intervalos, e entre elas correntes ou gaiolas (nunca em cima da tocha) */
        if (wall(x, y + 1) || ch(x, y) === 'T') continue;
        if (!wall(x - 1, y) || !wall(x + 1, y)) continue;
        const k = R();
        if (espaco(x, y, 3) && k < 0.75) {
          const n = k < 0.42 ? 'pilastra' : k < 0.6 ? 'correntes' : 'gaiola';
          poe(n, px, base + (n === 'pilastra' ? 1 : -1));
          usado.push([x, y]);
        }
        continue;
      }
      if (ch(x, y) !== '.' || M.blk[y * W + x]) continue;
      if (R() < 0.07) marca(c, R, x * T, y * T, d.tema);
      if (perto(x, y)) continue;
      const lado = wall(x - 1, y) ? -1 : wall(x + 1, y) ? 1 : 0;
      if (wall(x, y - 1)) {
        /* canto: ruína ou barril (bloqueia; o caminho continua pela diagonal) */
        if (lado && livre(x - lado, y) && livre(x, y + 1) && livre(x - lado, y + 1)) {
          if (fecha && R() < 0.7) {
            const n = ['quebrada', 'barris', 'barril', 'caldeirao'][(R() * 4) | 0];
            poe(n, px, base - 2);
            M.blk[y * W + x] = M.blk[y * W + x] || 1;
            if (n === 'caldeirao') M.lights.push({ x: px, y: base - 34, r: 80, c: [255, 170, 60], f: 1 });
            usado.push([x, y]);
          }
          continue;
        }
        if (!lado && espaco(x, y, 4) && livre(x - 1, y) && livre(x + 1, y) && R() < 0.3) {
          const k = R();
          if (k < 0.4) {
            poe('velas', px, base - 8);
            M.lights.push({ x: px, y: base - 26, r: 90, c: [255, 160, 70], f: 1 });
          } else if (fecha && k < 0.75 && [-1, 0, 1].every(i => livre(x + i, y + 1))) {
            const n = k < 0.62 ? 'tumulo' : 'sarcofago';
            poe(n, px, base - 3);
            M.blk[y * W + x] = 1;
          } else poe('estaca', px, base - 8);
          usado.push([x, y]);
          continue;
        }
      }
      /* ossos soltos: desenhados por baixo de quem passa */
      if (espaco(x, y, 3) && R() < 0.045) {
        const r = R() < 0.5 ? 'caveiras' : 'esqueleto';
        poe(r, px + (R() * 10 - 5), base - 4);
        const o = M.objs[M.objs.length - 1];
        o.by = y * T;
        usado.push([x, y]);
      }
    }
}

/* roda de estacas e velas em volta da arena das quests (só enfeite: não bloqueia) */
function ronda(M, cx, cy, r, c) {
  atlas.src ||= 'assets/dungeon/sombrio.webp?v=134';
  const R = seeded('ronda:' + M.W + ':' + cx);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283,
      x = cx + Math.cos(a) * r,
      by = cy + Math.sin(a) * r * 0.92;
    const x0 = Math.floor(x / T),
      y0 = Math.floor(by / T);
    if (x0 < 1 || y0 < 1 || x0 >= M.W - 1 || y0 >= M.H - 1 || M.blk[y0 * M.W + x0]) continue;
    const n = i % 2 ? 'velas' : i % 4 ? 'caveiras' : 'estaca',
      q = PECAS[n];
    M.objs.push({ s: 'dk:' + n, x: x - q[2] / 2, y: by - q[3], by: n === 'caveiras' ? by - 40 : by });
    if (n === 'velas') M.lights.push({ x, y: by - 18, r: 95, c: [255, 120, 60], f: 1 });
  }
  for (let i = 0; i < 26; i++) {
    const a = R() * 6.283,
      d = R() * r * 0.9;
    marca(c, R, cx + Math.cos(a) * d - 16, cy + Math.sin(a) * d * 0.9 - 16, M.theme);
  }
}

export { escurece, ronda };
