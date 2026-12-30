import '../../motor/magias/luz/guerreiro.js'; // ordem de carga
import { isXmas, T } from '../../core/util.js';
import { FLOOR_BY_CH } from '../../dados/pisos.js';
import { NPCE, A } from '../../core/estado.js';
import { defaultLook, buildLook } from '../../motor/personagem/aparencia.js';
import { objBox, luzesObj } from '../../motor/desenho/objetos.js';
import { MINI, FLOOR_LIST, voidAt, buildCityMini } from '../../motor/desenho/chao.js';
import { estEnc, estDec, estMigra } from '../../motor/desenho/estradas.js';
import { blankMap } from './mapas.js';
/* =====================================================================
   CIDADES — cada cidade é um objeto de dados (veja js/data/cities/*.js).
   A Vila Aurora usa a imagem pronta assets/city.webp como "base" e pode
   receber pisos e objetos novos por cima, e crescer para qualquer lado.

   Formato de uma cidade:
   { id, nome, sub, nivel, desc, icone, musica, clima ('auto'|'neve'|'chuva'|'limpo'),
     W, H, base ('aurora' ou null), ox, oy (onde a imagem base começa, em quadros),
     piso: [linhas de letras, ' ' = sem piso]   (letras em js/data/floors.js)
     estrada: [linhas compactas em meios-quadros, letras em js/data/estradas.js],
     bloqueio: [linhas de '0'/'1'],
     objs: [{ s, x, y, fl, rot, sc, tint, ta, tm }], luzes, chamas, fumacas,
     npcs: [{ id, n, r, x, y, dir, fn, fala, look }], coleta: [{ k, x, y }],
     portais: [{ x, y, n }] (viagem), dportal: { tx, ty } (dungeons),
     inicio: [x, y], passeio: [[x0,y0,x1,y1]], zonas: [{ n, s, i, r:[x0,y0,x1,y1] }], amb: [r,g,b] }
   ===================================================================== */
const CITIES = {}; // preenchido pelos arquivos js/data/cities/*.js
/* objetos em formato curto (cidades grandes têm milhares): n = nomes, e = extras (cor, espelho…), v = [nome, x, y, by − y, extra] em sequência */
function zipObjs(d) {
  if (!d.objs) return d;
  const n = [],
    e = [],
    v = [],
    ix = (L, k) => {
      let i = L.indexOf(k);
      if (i < 0) i = L.push(k) - 1;
      return i;
    };
  for (const o of d.objs) {
    const { s, x, y, by, ...r } = o,
      k = JSON.stringify(r);
    v.push(ix(n, s), Math.round(x), Math.round(y), Math.round((by ?? y) - y), k === '{}' ? 0 : ix(e, k) + 1);
  }
  const q = { ...d, oz: { n, e: e.map(k => JSON.parse(k)), v } };
  delete q.objs;
  return q;
}
function unzipObjs(d) {
  if (!d || !d.oz) return d;
  const { n, e, v } = d.oz;
  d.objs = [];
  for (let i = 0; i < v.length; i += 5)
    d.objs.push({
      s: n[v[i]],
      x: v[i + 1],
      y: v[i + 2],
      by: v[i + 2] + v[i + 3],
      ...(v[i + 4] ? e[v[i + 4] - 1] : null),
    });
  delete d.oz;
  return d;
}
function registerCity(def) {
  CITIES[def.id] = def;
}
const CITY_LS = 'aldor-adm-cities';
function cityOverrides() {
  try {
    return JSON.parse(localStorage.getItem(CITY_LS)) || {};
  } catch (e) {
    return {};
  }
}
/* vendedores novos da Vila Aurora (o editor ADM pode mover, trocar a loja, os itens e os preços) */
const AURORA_NPCS2 = [
  {
    id: 'gorim',
    n: 'Gorim',
    r: 'Armeiro · equipamentos',
    x: 60,
    y: 26,
    dir: 0,
    fn: 'loja',
    shop: 'armeiro',
    look: { cls: 'guerreiro', hairC: '#6a3a1a', chestC: '#5a5a66', beard: true },
  },
  {
    id: 'nara',
    n: 'Nara',
    r: 'Minérios',
    x: 79,
    y: 26,
    dir: 0,
    fn: 'loja',
    shop: 'minerios',
    look: { cls: 'guardiao', bt: 'female', chestC: '#8a6a3a' },
  },
  {
    id: 'edrin',
    n: 'Edrin',
    r: 'Pergaminhos e gemas',
    x: 42,
    y: 23,
    dir: 0,
    fn: 'loja',
    shop: 'arcano',
    look: { cls: 'mago', chestC: '#3a2a6a', hairC: '#d8d8e0' },
  },
  {
    id: 'vesna',
    n: 'Vesna',
    r: 'Móveis para a casa',
    x: 58,
    y: 22,
    dir: 0,
    fn: 'loja',
    shop: 'moveis',
    look: { cls: 'sacerdotisa', chestC: '#7a4a2a', hairC: '#c0502a' },
  },
  {
    id: 'bento',
    n: 'Bento',
    r: 'Ferramentas de mineração',
    x: 76,
    y: 52,
    dir: 0,
    fn: 'loja',
    shop: 'ferramentas',
    look: { cls: 'guerreiro', chestC: '#4a3a2a', hairC: '#2a2a2a', beard: true },
  },
  {
    id: 'rosa',
    n: 'Rosa',
    r: 'Suprimentos em caixa',
    x: 65,
    y: 27,
    dir: 0,
    fn: 'loja',
    shop: 'suprimentos',
    look: { cls: 'arqueira', chestC: '#9a3a5a' },
  },
];
/* estruturas novas da Vila Aurora: [sprite, x, y (pé), quadros bloqueados: largura, altura] */
const AURORA_OBJ2 = [
  // Acampamento dos Aventureiros (oeste)
  ['tent0', 6, 45, 3, 2],
  ['tent0', 12, 47, 3, 2],
  ['crates0', 9, 49, 2, 1],
  ['bannerR', 4, 47, 1, 1],
  ['bannerG', 15, 44, 1, 1],
  ['barrels20', 16, 48, 1, 1],
  ['hay0', 3, 50, 1, 1],
  ['lamp0', 9, 44, 1, 1],
  ['carts0', 18, 51, 2, 1],
  // Jardim do Templo (norte)
  ['fbed0', 38, 8, 6, 1],
  ['fbed0', 50, 8, 6, 1],
  ['goddess0', 44, 8, 1, 1],
  ['bench', 41, 10, 2, 1],
  ['bench', 47, 10, 2, 1],
  ['lamp0', 36, 10, 1, 1],
  ['lamp0', 53, 10, 1, 1],
  ['sfbed0', 44, 5, 3, 1],
  ['planted3', 36, 6, 1, 1],
  ['planted3', 54, 6, 1, 1],
  // Feira dos Mercadores (perto dos vendedores novos)
  ['stall_t', 60, 25, 3, 1],
  ['stall_p', 79, 25, 3, 1],
  ['stall_c', 42, 22, 3, 1],
  ['stall_f', 58, 21, 3, 1],
  ['stall_g', 65, 26, 3, 1],
  ['crates0', 70, 33, 2, 1],
  ['barrels20', 63, 24, 1, 1],
  // Pátio da Mineração (sudeste)
  ['stall_g', 76, 51, 3, 1],
  ['carts1', 79, 53, 2, 1],
  ['crates0', 73, 53, 2, 1],
  ['lamp0', 78, 49, 1, 1],
  ['barrels20', 74, 50, 1, 1],
  // Mirante do Lago e Praça Leste
  ['bench', 30, 57, 2, 1],
  ['lamp0', 33, 57, 1, 1],
  ['sword0', 89, 48, 3, 1],
  ['bench', 86, 51, 2, 1],
  ['bench', 92, 51, 2, 1],
  ['lamp0', 85, 47, 1, 1],
  ['lamp0', 93, 47, 1, 1],
  ['fbed0', 89, 54, 6, 1],
  ['well0', 37, 64, 2, 1],
  ['bench', 40, 62, 2, 1],
  ['planted3', 35, 61, 1, 1],
  ['planted3', 42, 66, 1, 1],
];
function addAuroraObjs(a) {
  const bl = a.bloqueio.map(r => r.split('')),
    R = A.city.rects;
  for (const [s, tx, ty, w, h] of AURORA_OBJ2) {
    const r = R[s];
    if (!r) continue;
    const by = (ty + 1) * T - 2;
    a.objs.push({ s, x: tx * T + 16 - Math.round(r[2] / 2), y: by - r[3], by });
    for (let y = ty - h + 1; y <= ty; y++)
      for (let x = tx - (w >> 1); x < tx - (w >> 1) + w; x++) if (bl[y] && bl[y][x] != null) bl[y][x] = '1';
  }
  a.bloqueio = bl.map(r => r.join(''));
  a.zonas.unshift(
    { n: 'Acampamento dos Aventureiros', s: 'barracas e fogueira', i: 'campfire', r: [2, 42, 20, 52] },
    { n: 'Jardim do Templo', s: 'flores e descanso', i: 'rose', r: [34, 3, 56, 11] },
    { n: 'Pátio da Mineração', s: 'ferramentas do Bento', i: 'mining', r: [70, 48, 82, 56] },
    { n: 'Praça Leste', s: 'a estátua da Espada', i: 'swords-emblem', r: [83, 44, 97, 56] },
  );
  a.luzes = [
    ...a.luzes,
    ...[
      [9, 44],
      [36, 10],
      [53, 10],
      [78, 49],
      [33, 57],
      [85, 47],
      [93, 47],
    ].map(([x, y]) => ({ x: x * T + 16, y: y * T - 20, r: 150, c: [255, 210, 140], f: 0, n: 1 })),
  ];
  a.chamas = [...a.chamas, { x: 9 * T + 16, y: 48 * T + 24, k: 'fire' }];
  a.luzes.push({ x: 9 * T + 16, y: 48 * T + 10, r: 220, c: [255, 150, 70], f: 1 });
  return a;
}
function auroraFromJson() {
  const J = A.city;
  return {
    id: 'aurora',
    nome: 'Vila Aurora',
    sub: 'A cidade dos fundadores',
    nivel: 1,
    icone: 'castle',
    musica: 'vila_aurora',
    clima: 'auto',
    desc: 'Onde a sua história começa. Tem forja, alquimia, pets, mercado e o portal das dungeons.',
    W: J.W,
    H: J.H,
    base: 'aurora',
    ox: 0,
    oy: 0,
    piso: [],
    bloqueio: J.block,
    objs: J.objs.map(o => {
      const r = { s: o.s, x: o.x, y: o.y, by: o.by };
      if (o.occ) r.occ = 1;
      return r;
    }),
    luzes: J.lights,
    chamas: J.flames,
    fumacas: J.smokes,
    agua: J.water,
    npcs: [...J.npcs, ...AURORA_NPCS2],
    coleta: J.nodes,
    portais: [{ x: 8, y: 36, n: 'Portal das Cidades' }],
    dportal: { tx: J.portal.tx, ty: J.portal.ty },
    inicio: J.start,
    passeio: J.roam,
    zonas: [
      { n: 'Praça dos Fundadores', s: 'zona segura', i: 'castle', r: [36, 12, 64, 47] },
      { n: 'Cercado das Feras', s: 'pets', i: 'paw', r: [81, 0, 99, 32] },
      { n: 'Mercado do Leste', s: 'comércio', i: 'shop', r: [64, 0, 99, 47] },
      { n: 'Bairro dos Artesãos', s: 'forja e alquimia', i: 'anvil-impact', r: [0, 0, 35, 49] },
      { n: 'Lago Sereno', s: 'pesca', i: 'fishing-pole', r: [0, 50, 35, 77] },
      { n: 'Pedreira Velha', s: 'mineração', i: 'mining', r: [71, 48, 99, 77] },
      { n: 'Taverna do Javali Dourado', s: 'culinária', i: 'cooking-pot', r: [0, 0, 99, 77] },
    ],
  };
}
/* cópia da cidade (com as edições do ADM salvas neste navegador por cima) */
/* 'ger' = geração do mapa: uma cópia salva pelo ADM antes de o mapa ser refeito não esconde o mapa novo (ela continua guardada) */
function getCity(id) {
  const ov = cityOverrides()[id];
  if (ov && !(CITIES[id] && CITIES[id].ger && ov.ger !== CITIES[id].ger))
    return unzipObjs(
      JSON.parse(
        JSON.stringify(ov)
          .replace(/Nevália/g, 'Valdória')
          .replace(/Lago Congelado/g, 'Lago do Norte')
          .replace(/Pescador do gelo/g, 'Pescador do lago')
          .replace(/pesca no gelo/g, 'pesca')
          .replace(/O reino nos picos de gelo/g, 'A capital das quatro estações'),
      ),
    ); // v95: a cidade mudou de nome
  if (CITIES[id]) return unzipObjs(JSON.parse(JSON.stringify(CITIES[id])));
  if (id === 'aurora') {
    const a = addAuroraObjs(auroraFromJson());
    try {
      const old = JSON.parse(localStorage.getItem('aldor-adm-city'));
      if (old) {
        if (old.objs) a.objs = old.objs;
        if (old.block) a.bloqueio = old.block;
        if (old.lights) a.luzes = old.lights;
        if (old.npcs) a.npcs = old.npcs;
      }
    } catch (e) {}
    return a;
  } // edições da versão anterior do editor
  return null;
}
function cityIds() {
  const s = new Set(['aurora', ...Object.keys(CITIES), ...Object.keys(cityOverrides())]);
  return [...s];
}
function npcSprite(n) {
  if (n.look) {
    const k = 'look:' + n.id;
    return {
      type: 'lpc',
      get img() {
        return A.lpc[k] || (A.lpc[k] = buildLook(n.look.cls, { ...defaultLook(n.look.cls), ...n.look, npcArma: 1 }));
      },
    };
  } // só monta quando aparece na tela
  return { type: 'lpc', img: A.lpc[n.spr || n.id] || A.lpc.cid1 };
}
/* monta o mapa jogável a partir dos dados */
function buildCityMap(def) {
  const W = def.W,
    H = def.H,
    M = blankMap('city', W, H);
  M.def = def;
  M.id = def.id;
  M.fl = new Uint8Array(W * H);
  M.chunks = new Map();
  estMigra(def);
  M.es = estDec(def.estrada, W, H);
  for (let y = 0; y < H; y++) {
    const r = def.piso[y] || '';
    for (let x = 0; x < W; x++) {
      const f = FLOOR_BY_CH[r[x]];
      if (f) M.fl[y * W + x] = f.i + 1;
    }
  }
  for (let y = 0; y < H; y++) {
    const r = def.bloqueio[y] || '';
    for (let x = 0; x < W; x++) M.blk[y * W + x] = r[x] === '1' ? 1 : 0;
  }
  refreshAutoBlock(M);
  M.objs = def.objs;
  M.lights = def.luzes || [];
  M.flames = def.chamas || [];
  M.smokes = def.fumacas || [];
  M.nodes = def.coleta || [];
  M.start = def.inicio || [W >> 1, H >> 1];
  M.roam = def.passeio && def.passeio.length ? def.passeio : [[1, 1, W - 2, H - 2]];
  M.portals = (def.portais || []).map(p => ({ ...p, px: p.x * T + 16, py: p.y * T + 16 }));
  for (const p of M.portals)
    for (let dx = -1; dx <= 1; dx++) if (p.x + dx >= 0 && p.x + dx < W && p.y < H) M.blk[p.y * W + p.x + dx] = 1;
  for (const n of def.coleta || []) if (n.k === 'horta') M.blk[n.y * W + n.x] = 1;
  if (def.dportal)
    M.portal = { tx: def.dportal.tx, ty: def.dportal.ty, x: def.dportal.tx * T + 32, y: def.dportal.ty * T - 70 };
  M.npcs = (def.npcs || []).filter(n => n.id !== 'noel' || isXmas());
  M.water = (def.agua || []).map(a => [a[0], a[1]]);
  for (let i = 0; i < W * H; i++) if (M.fl[i] && FLOOR_LIST[M.fl[i] - 1].agua) M.water.push([i % W, (i / W) | 0]);
  M.lava = [];
  for (let i = 0; i < W * H; i++)
    if (M.fl[i] && FLOOR_LIST[M.fl[i] - 1].id === 'lava') M.lava.push([i % W, (i / W) | 0]);
  M.zonas = def.zonas || [];
  M.amb = def.amb || null;
  M.clima = def.clima || 'auto';
  luzesObj(M);
  if (!MINI.pula) buildCityMini(M);
  return M;
}
/* pisos de água/lava e o vazio sempre bloqueiam */
function refreshAutoBlock(M) {
  M.auto = M.auto || new Uint8Array(M.W * M.H);
  for (let i = 0; i < M.W * M.H; i++) {
    const x = i % M.W,
      y = (i / M.W) | 0,
      f = M.fl[i] ? FLOOR_LIST[M.fl[i] - 1] : null;
    M.auto[i] = (f && f.blk) || voidAt(M, x, y) ? 1 : 0;
  }
}
function cityZone(M, x, y) {
  for (const z of M.zonas) if (x >= z.r[0] && x <= z.r[2] && y >= z.r[1] && y <= z.r[3]) return z;
  return null;
}
/* volta os dados do mapa para o formato da cidade (usado ao salvar no editor) */
function cityFromMap(M) {
  const d = M.def,
    W = M.W,
    H = M.H,
    piso = [],
    bl = [];
  for (let y = 0; y < H; y++) {
    let r = '',
      b = '';
    for (let x = 0; x < W; x++) {
      const v = M.fl[y * W + x];
      r += v ? FLOOR_LIST[v - 1].ch : ' ';
      b += M.blk[y * W + x] ? '1' : '0';
    }
    piso.push(r.replace(/\s+$/, ''));
    bl.push(b);
  }
  const clean = o => {
    const r = { s: o.s, x: Math.round(o.x), y: Math.round(o.y), by: Math.round(o.by ?? objBox(o).foot) };
    for (const k of ['fl', 'rot', 'sc', 'tint', 'ta', 'tm', 'occ', 'bk', 'cl', 'apagado']) if (o[k]) r[k] = o[k];
    return r;
  };
  return {
    ...d,
    W,
    H,
    piso,
    bloqueio: bl,
    estrada: estEnc(M.es, W, H),
    objs: M.objs.map(clean),
    luzes: M.lights,
    chamas: M.flames,
    fumacas: M.smokes,
    coleta: M.nodes,
    npcs: (d.npcs || []).map(({ _k, ...n }) => {
      const e = NPCE.find(q => q.id === n.id);
      return e ? { ...n, x: e.x, y: e.y, dir: e.dir } : n;
    }),
    portais: M.portals.map(p => ({ x: p.x, y: p.y, n: p.n })),
    dportal: M.portal ? { tx: M.portal.tx, ty: M.portal.ty } : null,
    inicio: M.start,
    passeio: M.roam,
    zonas: M.zonas,
  };
}

export {
  registerCity,
  CITIES,
  getCity,
  cityOverrides,
  npcSprite,
  buildCityMap,
  cityZone,
  cityIds,
  cityFromMap,
  CITY_LS,
  zipObjs,
  refreshAutoBlock,
  unzipObjs,
};
export function $set_getCity(v) {
  return (getCity = v);
}
export function $set_cityIds(v) {
  return (cityIds = v);
}
export function $set_npcSprite(v) {
  return (npcSprite = v);
}
export function $set_buildCityMap(v) {
  return (buildCityMap = v);
}
export function $set_cityFromMap(v) {
  return (cityFromMap = v);
}
