import './valdoria-principal.js'; // ordem de carga
import { escurece } from '../dungeon/sombrio.js';
import { CAV } from '../../dados/dungeons/cavernas.js';
import { pintaCaverna } from '../dungeon/cavernas.js';
import { D4, T, cheb, pick } from '../../core/util.js';
import { ADMF } from '../../servicos/conta.js';
import { $set_eid, eid, MAP, P, now, NPCE, MONS, A } from '../../core/estado.js';
import { luzesObj, objFoot } from '../../motor/desenho/objetos.js';
import { CHUNK, CPX, telaChao, tex, _tc, _tg, edgeMasks } from '../../motor/desenho/chao.js';
import { estradaBloco, estDec } from '../../motor/desenho/estradas.js';
import { CE } from '../../adm/editores/cidade.js';
/* ---------------- mapas ---------------- */
function blankMap(kind, W, H) {
  return {
    kind,
    W,
    H,
    blk: new Uint8Array(W * H),
    objs: [],
    lights: [],
    flames: [],
    smokes: [],
    water: [],
    nodes: [],
    liquid: [],
    spawns: [],
    safe: kind === 'city',
  };
}
function buildDungeon(d) {
  if (d.cav && CAV[d.cav].tema && A.theme[CAV[d.cav].tex]) d = { ...d, tema: CAV[d.cav].tema };
  const rows = d.mapa,
    H = rows.length,
    W = Math.max(...rows.map(r => r.length)),
    M = blankMap('dungeon', W, H),
    th = A.dthemes.themes[d.tema],
    TI = (d.cav && A.theme[(CAV[d.cav] || {}).tex]) || A.theme[d.tema],
    DR = A.dthemes.rects;
  M.theme = d.tema;
  M.tex = TI;
  M.amb = [th.amb[0], th.amb[1], th.amb[2], th.amb[3] * 0.9];
  M.fog = th.fog;
  M.glow = th.glow;
  M.d = d;
  M.op = new Uint8Array(W * H); // quadros que tapam a visão (paredes e colunas): ninguém bate através deles
  const ch = (x, y) => (y < 0 || y >= H || x < 0 || x >= W ? '#' : rows[y][x] || '#');
  const wall = (x, y) => '#T'.includes(ch(x, y));
  const [g, c] = telaChao(W * T, H * T);
  const deco = {
    esgoto: ['barrels10', 'crates0', 'web', 'mushG', 'bones'],
    floresta: ['mboulder0', 'mushG', 'bannerG', 'boulder0'],
    caverna: ['rcluster0', 'boulder0', 'crates0', 'mushR'],
    cripta: ['bones', 'web', 'bannerP', 'chest20'],
    pantano: ['mushG', 'mushP', 'mboulder0', 'bones'],
    mina: ['crates0', 'barrels11', 'boulder0', 'gcry0'],
    gelo: ['spikeI', 'bcry0', 'bcry1', 'bones'],
    lava: ['spikeR', 'rcry0', 'rcry1', 'bones'],
    abismo: ['mushP', 'pcry0', 'bannerP', 'bones'],
    cristal: ['bcry1', 'pcry1', 'grcry0', 'gcry1'],
    natal: ['xtree0', 'spikeI', 'wreath0', 'crates0'],
  }[d.tema] || ['bones'];
  const colName = d.tema === 'gelo' || d.tema === 'natal' ? 'columnI' : d.tema === 'lava' ? 'columnR' : 'column';
  const addObj = (s, tx, ty, blk, dx = 0, dy = 0) => {
    const r = DR[s];
    if (!r) return;
    const by = (ty + 1) * T - 2 + dy;
    M.objs.push({ s: 'd:' + s, x: tx * T + 16 - r[2] / 2 + dx, y: by - r[3], by });
    if (blk) M.blk[ty * W + tx] = 1;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = ch(x, y),
        px = x * T,
        py = y * T;
      if (wall(x, y)) {
        M.blk[y * W + x] = M.op[y * W + x] = 1;
        if (!wall(x, y + 1)) tex(c, TI, px % 256, 512 + 32, 32, 32, px, py);
        else if (!wall(x, y + 2)) tex(c, TI, px % 256, 512, 32, 32, px, py);
        else {
          tex(c, TI, px % 256, 256 + (py % 256), 32, 32, px, py);
          c.fillStyle = 'rgba(0,0,0,.25)';
          c.fillRect(px, py, 32, 32);
        }
        if (wall(x, y + 1) && wall(x, y + 2) && (!wall(x, y - 1) || !wall(x - 1, y) || !wall(x + 1, y))) {
          c.fillStyle = 'rgba(255,255,255,.08)';
          c.fillRect(px, py, 32, 2);
        }
      } else {
        if (k === '~') {
          M.blk[y * W + x] = 1;
          {
            const e = (dx, dy) => (ch(x + dx, y + dy) !== '~' ? 9 : 0);
            M.liquid.push([x, y, e(-1, 0), e(0, -1), e(1, 0), e(0, 1)]);
          }
          tex(c, TI, px % 256, 576 + (py % 256), 32, 32, px, py);
          // margem: o chão entra na água com borda irregular, sombra e um fio de espuma
          const mk = edgeMasks();
          [
            [0, -1, 0],
            [0, 1, 1],
            [-1, 0, 2],
            [1, 0, 3],
          ].forEach(([dx, dy, dir]) => {
            if (ch(x + dx, y + dy) === '~' || wall(x + dx, y + dy)) return;
            const m = mk[dir][(x * 7 + y * 13) % 6];
            const por = (cor, ex, al) => {
              _tg.globalCompositeOperation = 'source-over';
              _tg.clearRect(0, 0, T, T);
              if (cor) {
                _tg.fillStyle = cor;
                _tg.fillRect(0, 0, T, T);
              } else tex(_tg, TI, px % 256, py % 256, 32, 32, 0, 0);
              _tg.globalCompositeOperation = 'destination-in';
              _tg.drawImage(m, dx * ex, dy * ex);
              _tg.globalCompositeOperation = 'source-over';
              c.globalAlpha = al;
              c.drawImage(_tc, px, py, T, T);
              c.globalAlpha = 1;
            };
            por('#000', -5, 0.4);
            por('#e8fbff', -1.5, 0.32);
            por(null, 1.5, 1);
          });
        } else tex(c, TI, px % 256, py % 256, 32, 32, px, py);
        if (wall(x, y - 1)) {
          const gr = c.createLinearGradient(0, py, 0, py + 14);
          gr.addColorStop(0, 'rgba(0,0,0,.55)');
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = gr;
          c.fillRect(px, py, 32, 14);
        }
        if (wall(x - 1, y)) {
          const gr = c.createLinearGradient(px, 0, px + 8, 0);
          gr.addColorStop(0, 'rgba(0,0,0,.4)');
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = gr;
          c.fillRect(px, py, 8, 32);
        }
        if (wall(x + 1, y)) {
          const gr = c.createLinearGradient(px + 32, 0, px + 24, 0);
          gr.addColorStop(0, 'rgba(0,0,0,.4)');
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = gr;
          c.fillRect(px + 24, py, 8, 32);
        }
        if (k === ',') {
          const r = DR.bones;
          c.globalAlpha = 0.8;
          c.drawImage(A.decor, r[0], r[1], r[2], r[3], px + 4, py + 8, r[2] * 0.6, r[3] * 0.6);
          c.globalAlpha = 1;
        }
        if (k === 'P') M.start = [x, y];
        if (k === 'B') M.boss = [x, y];
        if (k === 'm') M.spawns.push([x, y]);
        if (k === 'X') {
          M.exit = [x, y];
          M.lights.push({ x: px + 16, y: py + 16, r: 130, c: [150, 200, 255], f: 1 });
        }
        if (k === 'c') {
          addObj(colName, x, y, 1);
          M.op[y * W + x] = 1;
        }
        if (k === 'b') {
          addObj(d.tema === 'gelo' || d.tema === 'natal' ? 'brazierI' : 'brazier', x, y, 1);
          M.flames.push({ x: px + 16, y: py - 22, k: d.tema });
          M.lights.push({ x: px + 16, y: py - 22, r: 200, c: th.torch, f: 1 });
        }
        if (k === 'o') {
          const s = pick(deco);
          addObj(s, x, y, !['bones', 'web', 'mushG', 'mushP', 'mushR'].includes(s));
          decoAnim(M, s, px, py);
        }
      }
      if (k === 'T') {
        addObj('sconce', x, y, 0, 0, -2);
        M.objs[M.objs.length - 1].by = (y + 1) * T + 1;
        M.flames.push({ x: px + 16, y: py + 4, k: d.tema, s: 0.7 });
        M.lights.push({ x: px + 16, y: py + 8, r: 170, c: th.torch, f: 1 });
      }
    }
  if (th.glow)
    for (const [x, y] of M.liquid)
      if ((x + y) % 3 === 0) M.lights.push({ x: x * T + 16, y: y * T + 16, r: 70, c: [255, 120, 40], f: 1, lq: 1 });
  // teias nos cantos de esgoto e cripta, balançando
  if (!d.cav && ['esgoto', 'cripta', 'abismo'].includes(d.tema))
    for (let y = 1; y < H; y++)
      for (let x = 1; x < W - 1; x++)
        if (
          !wall(x, y) &&
          wall(x, y - 1) &&
          (wall(x - 1, y) || wall(x + 1, y)) &&
          ch(x, y) === '.' &&
          Math.random() < 0.35
        ) {
          addObj('web', x, y, 0, wall(x - 1, y) ? -10 : 10, -12);
          decoAnim(M, 'web', x * T, y * T);
        }
  if (d.cav) pintaCaverna(M, d, rows, c, TI);
  /* o fundo escuro já fica pintado no chão: não precisa cobrir a tela inteira de novo a cada quadro (v144) */
  c.globalCompositeOperation = 'destination-over';
  c.fillStyle = '#050608';
  c.fillRect(0, 0, W * T, H * T);
  c.globalCompositeOperation = 'source-over';
  M._opaco = 1;
  M.ground = g;
  if (!M.start) M.start = M.spawns[0];
  if (!M.boss) M.boss = M.spawns[M.spawns.length - 1];
  escurece(M, d, rows, c);
  if (d.deco) decoDungeon(M, d.deco, wall);
  return M;
}
/* enfeites, estradas e luzes que o ADM colocou neste andar (andares[i].deco) */
function decoDungeon(M, D, wall) {
  M.deco = D;
  for (const o of D.objs || []) {
    const q = { ...o, dc: 1 };
    M.objs.push(q);
    if (o.bk) for (const [x, y] of objFoot(q)) if (x >= 0 && y >= 0 && x < M.W && y < M.H) M.blk[y * M.W + x] = 1;
  }
  for (const l of D.luzes || []) M.lights.push({ ...l, dc: 1 });
  M.es = estDec(D.estrada, M.W, M.H);
  estDungeon(M, wall);
  luzesObj(M);
}
/* pinta as estradas no chão da dungeon, sem subir nas paredes nem cobrir a água */
function estDungeon(M, wall) {
  if (!M.es.some(v => v)) return;
  const W = M.W * T,
    H = M.H * T,
    k = M.ground._k || 1,
    faz = () => {
      if (!M.ground) return; // já saiu deste andar
      const [c, g] = telaChao(W, H, k);
      for (let y = 0; y < M.H; y += CHUNK)
        for (let x = 0; x < M.W; x += CHUNK) {
          g.save();
          g.beginPath();
          g.rect(x * T, y * T, CPX, CPX);
          g.clip();
          g.translate(x * T, y * T);
          estradaBloco(g, M, x, y, CHUNK, k);
          g.restore();
        }
      for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) if (wall(x, y)) g.clearRect(x * T, y * T, T, T);
      for (const [x, y] of M.liquid) g.clearRect(x * T, y * T, T, T);
      if (!M._limpo) {
        const b = document.createElement('canvas');
        b.width = M.ground.width;
        b.height = M.ground.height;
        b.getContext('2d').drawImage(M.ground, 0, 0);
        M._limpo = b;
      }
      const q = M.ground.getContext('2d');
      M.ground._gv = (M.ground._gv | 0) + 1;
      q.save();
      q.setTransform(1, 0, 0, 1, 0, 0);
      q.globalCompositeOperation = 'copy';
      q.drawImage(M._limpo, 0, 0);
      q.globalCompositeOperation = 'source-over';
      q.drawImage(c, 0, 0);
      q.restore();
    };
  M._refaz = faz;
  faz();
}
/* animações de enfeites: cristais pulsam com brilho, teias balançam */
const CRY_COL = { b: [110, 230, 255], g: [120, 255, 110], p: [200, 120, 255], r: [255, 90, 70], gr: [120, 255, 140] };
function decoAnim(M, s, px, py) {
  const o = M.objs[M.objs.length - 1];
  if (!o || o.s !== 'd:' + s) return;
  const m = s.match(/^(gr|b|g|p|r)cry/);
  if (m) {
    o.anim = 'pulse';
    o.ac = CRY_COL[m[1]];
    o.ph = Math.random() * 6;
    M.lights.push({ x: px + 16, y: py, r: 120, c: o.ac, p: o.ph });
  } else if (s === 'web') {
    o.anim = 'sway';
    o.ph = Math.random() * 6;
  }
}
/* resumo de onde dá para andar neste mapa: o que foi calculado numa visita serve na outra enquanto ele não mudar */
function codigoMapa(M) {
  let h = 2166136261;
  for (const L of [M.blk, M.auto || []])
    for (let i = 0; i < L.length; i++) h = Math.imul(h ^ (L[i] + (i & 255) * 4), 16777619);
  return h >>> 0;
}
const isBlk = (x, y) =>
  !MAP ||
  x < 0 ||
  y < 0 ||
  x >= MAP.W ||
  y >= MAP.H ||
  MAP.blk[y * MAP.W + x] === 1 ||
  (MAP.auto && MAP.auto[y * MAP.W + x] === 1);
/* linha de visão: anda pela reta entre os dois e para na primeira parede ou coluna. Raspar na quina é permitido. */
function vendo(a, b) {
  const O = MAP && MAP.op;
  if (!O) return true;
  const dx = b.x - a.x,
    dy = b.y - a.y,
    n = Math.max(Math.abs(dx), Math.abs(dy)) * 4;
  if (n <= 4 && !(dx && dy)) return true;
  let ch = 0;
  for (let i = 1; i < n; i++) {
    const x = a.x + (dx * i) / n,
      y = a.y + (dy * i) / n,
      X = Math.round(x),
      Y = Math.round(y);
    if (O[Y * MAP.W + X] !== 1 || (X === a.x && Y === a.y) || (X === b.x && Y === b.y)) continue;
    if (Math.abs(x - X) < 0.42 && Math.abs(y - Y) < 0.42) return false;
    if (++ch > 2) return false;
  }
  return true;
}
const alcanca = (a, b, R) => cheb(a, b) <= R && vendo(a, b);
function blocked(x, y, who) {
  if (who === P && P && (ADMF.noclip || (typeof CE !== 'undefined' && CE.on)))
    return !MAP || x < 0 || y < 0 || x >= MAP.W || y >= MAP.H;
  if (isBlk(x, y)) return true;
  if (P && who !== P && !P.dead && P.x === x && P.y === y) return true;
  for (const m of MONS) if (m !== who && m.x === x && m.y === y) return true;
  for (const n of NPCE) if (n !== who && !n.dentro && !n.cam && n.x === x && n.y === y) return true;
  return false;
}
/* ox, oy = quanto fica fora do meio do quadro (v164): só aparece na tela, a conta continua pelo quadro */
function move(e, nx, ny, dur, ox = 0, oy = 0) {
  const dx = nx - e.x,
    dy = ny - e.y,
    fim = (e.mt || 0) + (e.dur || 0),
    /* emendando passos: o próximo começa na hora exata em que o anterior terminou, sem parada mínima em cada quadro do mapa */
    emenda = !e.moving && now >= fim && now - fim < 60,
    de = pos(e);
  if (dx || dy) e.dir = Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 0 : 1) : dx < 0 ? 2 : 3;
  /* começa de onde ele aparece agora: quem muda de rumo no meio do passo não volta para o quadro de antes */
  e.fx = de[0] / T;
  e.fy = de[1] / T;
  e.x = nx;
  e.y = ny;
  e.ox = ox;
  e.oy = oy;
  e.mt = emenda ? fim : now;
  e.dur = dur;
  e.moving = true;
  if (e === P) {
    e.lx = e.fx;
    e.ly = e.fy;
    e._x = nx;
    e._y = ny;
    e.desl = { x0: e.fx, y0: e.fy, x: nx, y: ny, t0: now, dur };
  }
}
function face(e, t) {
  const dx = t.x - e.x,
    dy = t.y - e.y;
  if (!dx && !dy) return;
  e.dir = Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 0 : 1) : dx < 0 ? 2 : 3;
}
function pos(e) {
  if (e.lx != null) return e._x === e.x && e._y === e.y ? [e.lx * T, e.ly * T] : [e.x * T, e.y * T]; // o próprio herói (passo-livre.js)
  const X = e.x + (e.ox || 0),
    Y = e.y + (e.oy || 0);
  if (!e.moving) return [X * T, Y * T];
  const k = Math.min(1, (now - e.mt) / e.dur);
  return [(e.fx + (X - e.fx) * k) * T, (e.fy + (Y - e.fy) * k) * T];
}
const DIAG = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];
function findPath(sx, sy, isGoal, max = 4000, who = P) {
  if (isGoal(sx, sy)) return [];
  /* sentado num banco cercado de mesas: o caminho sai do lugar de onde ele se sentou */
  const s = who === P && P ? P.saida : null;
  if (s && s.x === sx && s.y === sy && s.mapa === MAP) [sx, sy] = [s.fx, s.fy];
  const W = MAP.W,
    prev = new Map(),
    key = (x, y) => y * W + x,
    q = [sx, sy],
    sk = key(sx, sy),
    salto = who === P && MAP.saltos;
  prev.set(sk, -1);
  let qi = 0;
  while (qi < q.length && prev.size < max) {
    const x = q[qi++],
      y = q[qi++];
    if ((x !== sx || y !== sy) && isGoal(x, y)) {
      const path = [];
      let k = key(x, y);
      while (k !== sk) {
        path.push({ x: k % W, y: (k / W) | 0 });
        k = prev.get(k);
      }
      path.reverse();
      /* o caminho passa por um salto (Lua Partida): vai até a ponta dele, e o salto faz o resto */
      if (salto) {
        const i = path.findIndex((p, n) => cheb(p, n ? path[n - 1] : { x: sx, y: sy }) > 1);
        if (i >= 0) path.length = i;
        /* já está em cima da ponta (acabou de chegar por ela): dá um passo para o lado. O caminho é refeito dali e pisa de novo no salto */
        if (!i)
          for (const [dx, dy] of D4)
            if (!blocked(sx + dx, sy + dy, who)) {
              path.push({ x: sx + dx, y: sy + dy });
              break;
            }
      }
      return path;
    }
    if (salto)
      for (const [a, b, c, d] of salto)
        for (const [u, v, m, n] of [
          [a, b, c, d],
          [c, d, a, b],
        ])
          if (u === x && v === y && !prev.has(key(m, n))) {
            prev.set(key(m, n), key(x, y));
            q.push(m, n);
          }
    for (const [dx, dy] of D4) {
      const nx = x + dx,
        ny = y + dy,
        k = key(nx, ny);
      if (prev.has(k) || blocked(nx, ny, who)) continue;
      prev.set(k, key(x, y));
      q.push(nx, ny);
    }
    /* o herói também corta na diagonal, desde que não raspe em parede (v164) */
    if (who === P)
      for (const [dx, dy] of DIAG) {
        const nx = x + dx,
          ny = y + dy,
          k = key(nx, ny);
        if (prev.has(k) || isBlk(nx, y) || isBlk(x, ny) || blocked(nx, ny, who)) continue;
        prev.set(k, key(x, y));
        q.push(nx, ny);
      }
  }
  return null;
}
function ent(o) {
  return {
    id: $set_eid(eid + 1),
    fx: o.x,
    fy: o.y,
    mt: 0,
    dur: 1,
    moving: false,
    dir: 0,
    atkT: -9999,
    hurtT: -9999,
    ph: Math.random() * 6,
    scale: 1,
    ...o,
  };
}

export {
  codigoMapa,
  pos,
  blankMap,
  buildDungeon,
  isBlk,
  ent,
  face,
  move,
  blocked,
  vendo,
  alcanca,
  findPath,
  estDungeon,
  decoAnim,
};
export function $set_buildDungeon(v) {
  return (buildDungeon = v);
}
