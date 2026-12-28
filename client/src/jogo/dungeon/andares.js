import '../mundo/mapas.js'; // ordem de carga
import { MONSTERS } from '../../dados/monstros.js';
import { dgDif } from '../../dados/dungeons/niveis.js';
import { RUN } from '../../core/estado.js';
import { CAV, mapaCaverna } from '../../dados/dungeons/cavernas.js';
/* =====================================================================
   ANDARES DAS DUNGEONS — cada dungeon tem 10 andares diferentes.
   O andar 10 tem o chefe. Depois do 10 começa um novo ciclo (11–20 usa os
   mapas 1–10 de novo, com monstros mais fortes), sem limite.
   Em js/data/dungeons.js, cada dungeon pode ter:
     andares: [ { nome, mapa, nivel, monstros, chefe, forca, kills, mobs }, … ]  (até 10)
       nivel  = nível mínimo para entrar no andar (e nível dos monstros)
       forca  = multiplicador de vida e ataque dos monstros do andar
       mobs   = mudanças nos monstros só neste andar  { rato: { hp: 2, cor: '#ff0' } }
     mobs: { … }  = mudanças nos monstros só nesta dungeon (todos os andares)
   O que não for definido é gerado automaticamente.
   A cada ciclo os monstros sobem de nível e ganham só um pouco de força a mais (até a v52 a força
   crescia 25% por ciclo e somava com o nível: no andar 300 o golpe vinha 8 vezes mais forte).
   ===================================================================== */
const FLOORS_PER = 10;
const FLOOR_NAMES = [
  'Entrada',
  'Corredores',
  'Galerias',
  'Salões Esquecidos',
  'Profundezas',
  'Câmaras Antigas',
  'Ninho',
  'Covil',
  'Antecâmara',
  'Trono do Chefe',
];
function seeded(seed) {
  let s = 0;
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}
/* gerador de mapa de dungeon (também usado pelo editor ADM) */
function genDungeonMap(W, H, seed, rooms = 7) {
  const R = seed == null ? Math.random : seeded(seed),
    ri2 = (a, b) => Math.floor(a + R() * (b - a + 1)),
    pk = a => a[Math.floor(R() * a.length)];
  const g = Array.from({ length: H }, () => Array(W).fill('#')),
    list = [];
  let t = 0;
  while (list.length < rooms && t++ < 4000) {
    const last = list.length === rooms - 1,
      w = last ? ri2(11, 14) : ri2(7, 11),
      h = last ? ri2(8, 10) : ri2(6, 8),
      x = ri2(2, W - w - 2),
      y = ri2(3, H - h - 2);
    if (x < 2 || y < 3) continue;
    if (list.some(Q => x < Q[0] + Q[2] + 3 && x + w + 3 > Q[0] && y < Q[1] + Q[3] + 3 && y + h + 3 > Q[1])) continue;
    list.push([x, y, w, h]);
  }
  list.sort((a, b) => a[0] + a[1] * 0.3 - (b[0] + b[1] * 0.3));
  const carve = (x0, y0, x1, y1) => {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
        if (x > 0 && x < W - 1 && y > 1 && y < H - 1) g[y][x] = '.';
  };
  list.forEach(([x, y, w, h]) => carve(x, y, x + w - 1, y + h - 1));
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1],
      b = list[i],
      ax = a[0] + (a[2] >> 1),
      ay = a[1] + (a[3] >> 1),
      bx = b[0] + (b[2] >> 1),
      by = b[1] + (b[3] >> 1);
    carve(ax, ay - 1, bx, ay + 1);
    carve(bx - 1, ay, bx + 1, by);
  }
  const put = (x, y, c) => {
    if (g[y] && g[y][x] === '.') g[y][x] = c;
  };
  list.forEach(([x, y, w, h], i) => {
    for (let xx = x + 1; xx < x + w - 1; xx += 3)
      if (g[y - 1][xx] === '#' && g[y - 2] && g[y - 2][xx] === '#') g[y - 1][xx] = 'T';
    if (i === 0) {
      put(x + (w >> 1), y + (h >> 1), 'P');
      put(x + (w >> 1) - 2, y + (h >> 1), 'X');
      return;
    }
    if (i === list.length - 1) {
      put(x + (w >> 1), y + (h >> 1) - 1, 'B');
      [
        [x + 1, y + 1],
        [x + w - 2, y + 1],
        [x + 1, y + h - 2],
        [x + w - 2, y + h - 2],
      ].forEach(p => put(...p, 'b'));
      [
        [x + 3, y + 3],
        [x + w - 4, y + 3],
      ].forEach(p => put(...p, 'c'));
      return;
    }
    for (let k = 0; k < 3 + (((w * h) / 14) | 0); k++) put(ri2(x + 1, x + w - 2), ri2(y + 1, y + h - 2), 'm');
    if (R() < 0.4) {
      const px = x + (w >> 1) - 1,
        py = y + (h >> 1);
      for (let dx = -1; dx < 3; dx++) for (let dy = -1; dy < 1; dy++) put(px + dx, py + dy, '~');
    }
    for (let k = 0; k < 3; k++) put(pk([x, x + w - 1]), ri2(y, y + h - 1), 'o');
    for (let k = 0; k < 4; k++) put(ri2(x, x + w - 1), ri2(y, y + h - 1), ',');
  });
  return g.map(r => r.join(''));
}
const AUTO_MAPS = {};
/* mínimo de monstros derrotados para descer de andar, e quantos ficam vivos ao mesmo tempo */
const KILLS_MIN = 50,
  maxMon = () =>
    RUN.edit || !RUN.d.maxMonstros ? 0 : RUN.d.mina ? RUN.d.maxMonstros : Math.max(14, RUN.d.maxMonstros);
/* dados do andar f (1, 2, 3…) */
function floorInfo(d, f) {
  const i = (f - 1) % FLOORS_PER,
    c = Math.floor((f - 1) / FLOORS_PER),
    a = (d.andares && d.andares[i]) || {},
    npa = d.nivelPorAndar || 1;
  let mapa = a.mapa,
    cav = a.cav || d.cav; // a caverna que enfeita o andar
  if (!mapa) {
    if (i === 0) mapa = d.mapa;
    else if (CAV[d.id]) mapa = mapaCaverna((cav = d.id), i);
    else {
      const k = d.id + ':' + i;
      mapa = AUTO_MAPS[k] || (AUTO_MAPS[k] = genDungeonMap(40 + i * 2, 28 + Math.floor(i / 2) * 2, k, 6 + (i >> 2)));
    }
  }
  const base = a.nivel ?? d.nivel + i * npa;
  return {
    i,
    c,
    a,
    nome: a.nome || `Andar ${i + 1} · ${(cav && CAV[cav] && CAV[cav].andares[i]) || FLOOR_NAMES[i]}`,
    mapa,
    cav,
    monstros: a.monstros && a.monstros.length ? a.monstros : d.monstros,
    chefe: a.chefe || d.chefe,
    kills: Math.max(d.mina ? 0 : KILLS_MIN, a.kills || d.killsPorAndar || 0),
    forca: dgDif(d.id) * (a.forca ?? 1 + i * 0.06) * (1 + 0.12 * Math.log(1 + c)),
    lvl: d.evento && d.evento.escala ? null : base + c * FLOORS_PER * npa,
    req: d.evento ? 1 : base + c * FLOORS_PER * npa,
  };
}
/* monstro com as mudanças desta dungeon e deste andar */
function runMon(key) {
  const M = MONSTERS[key];
  if (!RUN) return M;
  const d = RUN.d.mobs && RUN.d.mobs[key],
    a = RUN.fi && RUN.fi.a.mobs && RUN.fi.a.mobs[key];
  return d || a ? { ...M, ...(d || {}), ...(a || {}) } : M;
}

export { seeded, genDungeonMap, FLOORS_PER, maxMon, floorInfo, runMon, AUTO_MAPS };
export function $set_floorInfo(v) {
  return (floorInfo = v);
}
