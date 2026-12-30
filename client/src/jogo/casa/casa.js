import '../mundo/interiores.js'; // ordem de carga
import { ela } from '../../motor/personagem/aparencia.js';
import { RELOGIO } from '../../core/relogio.js';
import { esc, fmt, T, $, pl } from '../../core/util.js';
import { calcStats } from '../../regras/atributos.js';
import { oficina, gasta, reabre } from '../../rede/livro.js';
import { CH, saveAcct, salvaJa } from '../../servicos/conta.js';
import { MATS, RARITIES, SLOTS, matNome } from '../../dados/itens.js';
import { SHOPS_BASE } from '../../dados/lojas.js';
import { rarAte, rarMax } from '../../dados/dungeons/niveis.js';
import {
  MAP,
  zoom,
  camY,
  camX,
  P,
  $set_NPCE,
  $set_MAP,
  now,
  $set_CITIZ,
  $set_ZONES,
  $set_CORPSES,
  $set_ALLY,
  $set_MONS,
} from '../../core/estado.js';
import { sfx, audioScene } from '../../motor/audio.js';
import { objSrc } from '../../motor/desenho/objetos.js';
import { flash, burst, FX } from '../../motor/efeitos/particulas.js';
import { npcSprite, buildCityMap } from '../mundo/cidades.js';
import { isBlk, ent } from '../mundo/mapas.js';
import { makePlayer } from '../mundo/viagem.js';
import { spawnPet } from '../pets/aliados.js';
import { miniInterior, interiorGround } from '../mundo/interiores.js';
import { cv, $set_area } from '../../motor/desenho/quadro.js';
import { uiCloseAll, openWin, log, ic, banner } from '../../interface/base.js';
import { alertWin } from '../../interface/entrada/personagens.js';
import { uiMapChanged } from '../../interface/hud/hud.js';
import { INV_MAX, itemCell, itemInfo } from '../../interface/janelas/mochila.js';
import { encBind, encHtml, openForge, $set_forgeTab } from '../../interface/janelas/forja.js';
import { VIS } from './quintal-porao-visitas.js';
/* =====================================================================
   CASA PRÓPRIA — a casa na sua propriedade ("Sua Casa") é do jogador.
   Dentro: placa com o nome do dono, modo construção (colocar, mover e
   guardar móveis), estações de trabalho que sobem de nível e liberam
   receitas, e o nível da residência (a casa cresce).
   Tudo salvo em CH.house.
   ===================================================================== */
const HOUSE_LV = [
  null,
  { n: 'Cabana', w: 15, h: 11, max: 20, cap: 4, cost: null },
  { n: 'Casa de pedra', w: 19, h: 12, max: 28, cap: 7, cost: { gold: 25000, cobre: 80, ferro: 60 }, lvl: 20 },
  { n: 'Casarão', w: 23, h: 13, max: 38, cap: 10, cost: { gold: 150000, ferro: 150, prata: 80, ouro: 30 }, lvl: 60 },
  { n: 'Solar', w: 27, h: 14, max: 50, cap: 14, cost: { gold: 900000, prata: 200, ouro: 120, mitril: 60 }, lvl: 150 },
  {
    n: 'Palacete',
    w: 31,
    h: 15,
    max: 64,
    cap: 20,
    cost: { gold: 5e6, ouro: 300, mitril: 200, adamantita: 80, cristal: 60 },
    lvl: 400,
  },
];
/* móveis decorativos: spr = sprite ('x:' = móveis, senão peça da cidade), b = quadros bloqueados, c = conforto, wall = encosta na parede */
const FURN = {
  tapete: { n: 'Tapete bordado', spr: 'x:tapete', b: [], c: 2, p: 300, flat: 1 },
  cadeira: { n: 'Cadeira de carvalho', spr: 'x:cadeira', b: [0], c: 1, p: 150 },
  mesa: { n: 'Mesa de jantar', spr: 'x:mesa', b: [-1, 0, 1], c: 2, p: 450 },
  vaso: { n: 'Vaso de cerâmica', spr: 'x:vaso', b: [0], c: 1, p: 120 },
  barril: { n: 'Barril', spr: 'x:barril', b: [0], c: 1, p: 100 },
  armario: { n: 'Armário', spr: 'x:armario', b: [0], c: 3, p: 900, wall: 1 },
  estante: { n: 'Estante de livros', spr: 'x:estante', b: [-1, 0, 1], c: 4, p: 1400, wall: 1 },
  lareira: { n: 'Lareira de pedra', spr: 'x:lareira', b: [-1, 0, 1], c: 8, p: 6000, wall: 1, fire: 1 },
  planta: { n: 'Planta em vaso', spr: 'potted0', b: [0], c: 2, p: 260 },
  flor: { n: 'Flores em vaso', spr: 'potted1', b: [0], c: 2, p: 260 },
  banco: { n: 'Banco de madeira', spr: 'bench', b: [-1, 0, 1], c: 2, p: 500 },
  caixotes: { n: 'Caixotes', spr: 'crates0', b: [-1, 0, 1], c: 1, p: 200 },
  bandeira_v: { n: 'Estandarte vermelho', spr: 'bannerR', b: [0], c: 3, p: 1200, wall: 1 },
  bandeira_r: { n: 'Estandarte roxo', spr: 'bannerP', b: [0], c: 3, p: 1200, wall: 1 },
  braseiro: { n: 'Braseiro', spr: 'brazier', b: [0], c: 3, p: 1500, fire: 1 },
  urna: { n: 'Urna antiga', spr: 'urn0', b: [0], c: 2, p: 800 },
  guirlanda: { n: 'Guirlanda', spr: 'wreath0', b: [], c: 2, p: 600, wall: 1 },
  estatua: { n: 'Estátua da Deusa', spr: 'goddess0', b: [0], c: 10, p: 25000 },
  leao: { n: 'Leão de pedra', spr: 'lionL', b: [-1, 0, 1], c: 8, p: 18000 },
  coluna: { n: 'Coluna de mármore', spr: 'column', b: [0], c: 6, p: 9000 },
};
/* estações de trabalho (uma de cada, sobem até o nível 5) */
const STATIONS = {
  bigorna: {
    n: 'Bigorna',
    spr: 'anvil',
    b: [0],
    d: 'Forja equipamentos. Cada nível libera uma raridade melhor. No nível 5 dá para usar a Forja Mítica em casa.',
    cost: L => ({
      gold: 2000 * L ** 3,
      ferro: 30 * L,
      prata: L > 1 ? 15 * L : 0,
      ouro: L > 2 ? 10 * L : 0,
      mitril: L > 3 ? 20 * L : 0,
      adamantita: L > 4 ? 30 : 0,
    }),
  },
  caldeirao: {
    n: 'Caldeirão',
    spr: 'cauldron',
    b: [0],
    d: 'Faz poções e elixires com ervas da horta.',
    cost: L => ({
      gold: 1500 * L ** 3,
      cobre: 25 * L,
      erva: 20 * L,
      flor: L > 2 ? 15 * L : 0,
      raiz: L > 3 ? 10 * L : 0,
    }),
  },
  fornalha: {
    n: 'Fornalha',
    spr: 'stove',
    b: [-1, 0, 1],
    d: 'Funde minério comum em minério melhor (5 para 1). Cada nível libera um minério.',
    cost: L => ({
      gold: 1800 * L ** 3,
      carvao: 40 * L,
      cobre: 30 * L,
      ferro: L > 1 ? 20 * L : 0,
      prata: L > 3 ? 20 * L : 0,
    }),
  },
  altar: {
    n: 'Altar de Encantamento',
    spr: 'goddess0',
    b: [0],
    d: 'Troca os atributos extras de um item. Nos níveis altos custa menos e pode abrir um engaste.',
    cost: L => ({ gold: 4000 * L ** 3, cristal: 4 * L, prata: 20 * L, fragmento: 30 * L }),
  },
  bau: {
    n: 'Baú pessoal',
    spr: 'chest21',
    b: [-1, 0, 1],
    d: 'Guarda itens fora da mochila: 30 lugares por nível.',
    cost: L => ({ gold: 1000 * L ** 3, ferro: 20 * L, cobre: 20 * L }),
  },
  cama: {
    n: 'Cama confortável',
    spr: 'x:cama',
    b: [-1, 0, 1],
    d: 'Descansar dá um bônus de experiência e ouro por 30 minutos (uma vez por hora).',
    cost: L => ({ gold: 1200 * L ** 3, erva: 10 * L, flor: L > 1 ? 10 * L : 0 }),
  },
};
for (const k in FURN)
  SHOPS_BASE.moveis.itens.push({
    t: 'furn',
    id: k,
    n: FURN[k].n,
    i: 'house',
    p: FURN[k].p,
    pl: 0,
    d: `Móvel · conforto +${FURN[k].c}`,
  });
/* arrumação da casa inicial: sala com lareira, canto de leitura, quarto e despensa */
const CASA_INI = () => [
  { id: 'lareira', x: 7, y: 2 },
  { id: 'estante', x: 2, y: 2 },
  { id: 'armario', x: 13, y: 2 },
  { id: 'guirlanda', x: 10, y: 2 },
  { id: 'tapete', x: 7, y: 4 },
  { id: 'planta', x: 5, y: 3 },
  { id: 'flor', x: 9, y: 3 },
  { id: 'cama', x: 12, y: 5, st: 1 },
  { id: 'vaso', x: 10, y: 5 },
  { id: 'bau', x: 12, y: 8, st: 1 },
  { id: 'mesa', x: 3, y: 6 },
  { id: 'cadeira', x: 2, y: 6 },
  { id: 'cadeira', x: 4, y: 6 },
  { id: 'barril', x: 1, y: 9 },
  { id: 'caixotes', x: 3, y: 9 },
  { id: 'vaso', x: 9, y: 9 },
];
const nomeEst = (id, ch = VIS ? VIS.ch : CH) => (id === 'bau' ? `Baú de ${ch.name}` : STATIONS[id].n);
function houseData(ch = CH) {
  const H = ch.house || (ch.house = { lvl: 1, furn: [], stock: {}, st: {}, chest: [] });
  H.furn = H.furn || [];
  H.stock = H.stock || {};
  H.st = H.st || {};
  H.chest = H.chest || [];
  H.lvl = H.lvl || 1;
  if (!H.init) {
    H.init = 1;
    H.st.cama = H.st.cama || 1;
    H.st.bau = H.st.bau || 1; // toda casa nova já vem com cama, baú, mesa e cadeiras
    H.furn.push(...CASA_INI());
    H.v34 = 1;
  }
  if (!H.v34) {
    H.v34 = 1;
    const velha = ['cama:11:5', 'bau:3:8', 'mesa:5:6', 'cadeira:4:6', 'cadeira:6:6', 'tapete:7:7', 'lareira:7:2']
        .sort()
        .join(),
      tem = H.furn
        .map(f => `${f.id}:${f.x}:${f.y}`)
        .sort()
        .join();
    if (tem === velha && H.lvl === 1) H.furn = CASA_INI();
    else {
      for (const k of ['estante', 'armario', 'vaso', 'planta', 'flor', 'barril', 'caixotes'])
        H.stock[k] = (H.stock[k] || 0) + 1;
      H.pres = 1;
    }
  } // quem já arrumou a casa não perde nada: ganha as peças novas guardadas
  return H;
}
function comfort(ch = VIS ? VIS.ch : CH) {
  const H = ch.house;
  if (!H) return 0;
  return H.furn.reduce((a, f) => a + (f.st ? 3 : FURN[f.id] ? FURN[f.id].c : 0), 0);
}
/* bônus da residência: conforto vira % de XP e ouro (até o limite do nível da casa) */
function houseBonus(ch) {
  const H = ch.house;
  if (!H || !H.furn) return {};
  const L = HOUSE_LV[H.lvl || 1],
    v = Math.min(L.cap, comfort(ch) / 5);
  return { xp: +v.toFixed(1), gold: +v.toFixed(1) };
}
function furnDef(f) {
  return f.st ? STATIONS[f.id] : FURN[f.id];
}
function sprRect(spr) {
  const o = objSrc(spr);
  return o && o.r;
}
/* monta o mapa da casa a partir de CH.house */
function buildOwnHouse(door) {
  const H = houseData(),
    L = HOUSE_LV[H.lvl],
    W = L.w,
    Hh = L.h;
  const bl = [];
  for (let y = 0; y < Hh; y++) {
    let r = '';
    for (let x = 0; x < W; x++)
      r += (y < 3 || x === 0 || x === W - 1 || y === Hh - 1) && !(y === Hh - 1 && x === W >> 1) ? '1' : '0';
    bl.push(r);
  }
  const objs = [],
    lights = [],
    flames = [],
    nodes = [];
  H.furn = H.furn.filter(f => f.x > 0 && f.x < W - 1 && f.y >= 2 && f.y < Hh - 1 && furnDef(f));
  for (const f of H.furn) {
    const D = furnDef(f),
      src = sprRect(D.spr);
    if (!src) continue;
    const by = (f.y + 1) * T - 2,
      flat = D.flat;
    const o = { s: D.spr, x: f.x * T + 16 - src[2] / 2, y: by - src[3], by: flat ? by - 40 : by, furn: f };
    objs.push(o);
    for (const dx of D.b) {
      const x = f.x + dx;
      if (x > 0 && x < W - 1) bl[f.y] = bl[f.y].slice(0, x) + '1' + bl[f.y].slice(x + 1);
    }
    if (D.fire) {
      flames.push({ x: f.x * T + 16, y: by - (f.id === 'lareira' ? 6 : 44), s: f.id === 'lareira' ? 0.62 : 0.4 });
      lights.push({ x: f.x * T + 16, y: by - 20, r: 240, c: [255, 150, 70], f: 1 });
    }
    if (f.st) {
      nodes.push({ k: 'st', st: f.id, x: f.x, y: f.y, lbl: `${nomeEst(f.id)} · nv ${H.st[f.id] || 1}` });
      lights.push({ x: f.x * T + 16, y: by - 26, r: 90, c: [255, 210, 140], f: 1 });
    }
  }
  const G = interiorGround(4242 + H.lvl, false, W, Hh, H.lvl);
  const def = {
    id: 'interior',
    nome: `Casa de ${VIS ? VIS.ch.name : CH.name}`,
    sub: `${L.n} · nível ${H.lvl} · conforto ${comfort()}`,
    icone: 'house',
    W,
    H: Hh,
    piso: [],
    bloqueio: bl,
    objs,
    luzes: lights,
    chamas: flames,
    coleta: nodes,
    inicio: [W >> 1, Hh - 2],
    passeio: [[2, 4, W - 3, Hh - 3]],
    cidadaos: 0,
    clima: 'limpo',
    musica: 'lar_doce_lar',
    amb: [40, 22, 10],
  };
  const M = buildCityMap(def);
  M.auto.fill(0);
  M.ground = G.c;
  miniInterior(M);
  M.inside = {
    city: CH.city,
    door: door ? [door.x, door.y] : MAP.inside && MAP.inside.door,
    wins: G.wins,
    own: 1,
    owner: VIS ? VIS.ch.name : CH.name,
  };
  M.exitDoor = [W >> 1, Hh - 1];
  return M;
}
/* o mordomo fica perto da lareira, no quadro livre mais próximo */
function mordomo() {
  const L = HOUSE_LV[houseData().lvl],
    cx = (L.w >> 1) + 2;
  let b = null;
  for (let y = 3; y < L.h - 1; y++)
    for (let x = 1; x < L.w - 1; x++) {
      if (isBlk(x, y) || (x === L.w >> 1 && y > L.h - 4)) continue;
      const d = Math.abs(x - cx) + Math.abs(y - 5) * 1.2;
      if (!b || d < b[2]) b = [x, y, d];
    }
  return b
    ? [
        ent({
          kind: 'n',
          id: 'mordomo',
          n: 'Sebastião',
          role: 'Mordomo',
          x: b[0],
          y: b[1],
          dir: 0,
          spr: npcSprite({ id: 'mordomo', spr: 'tome' }),
          fn: 'mordomo',
        }),
      ]
    : [];
}
function enterOwnHouse(d) {
  P.house = null;
  $set_MAP(buildOwnHouse(d));
  $set_MONS([]);
  $set_ALLY([]);
  $set_CORPSES([]);
  $set_ZONES([]);
  FX.tele = [];
  $set_NPCE(mordomo());
  $set_CITIZ([]);
  makePlayer(MAP.start);
  P.dir = 1;
  P.inT = now;
  spawnPet();
  $set_area('');
  uiMapChanged();
  audioScene();
  sfx('door');
  banner(`Casa de ${VIS ? VIS.ch.name : CH.name}`, VIS ? 'você está de visita' : 'Sua propriedade');
  if (VIS) return uiHouseBar();
  log(
    `Bem-${ela() ? 'vinda' : 'vindo'} à sua casa, ${CH.name}! Aperte o botão Construir para decorar. Conforto dá bônus de XP e ouro.`,
    'b',
  );
  if (houseData().pres) {
    houseData().pres = 0;
    log('Presente: sua casa ganhou estante, armário, plantas e mais. As peças estão guardadas em Construir.', 'y');
  }
  uiHouseBar();
}
function rebuildHouse() {
  const px = P.x,
    py = P.y;
  $set_MAP(buildOwnHouse());
  P.x = px;
  P.y = py;
  if (isBlk(px, py)) {
    P.x = MAP.start[0];
    P.y = MAP.start[1];
  }
  $set_NPCE(mordomo());
  uiMapChanged();
  uiHouseBar();
  saveAcct();
}
/* ---------- modo construção ---------- */
const HB = { on: false, sel: null, hover: null };
function uiHouseBar() {
  let el = $('houseBar');
  if (!el) {
    el = document.createElement('div');
    el.id = 'houseBar';
    $('hud').appendChild(el);
  }
  const own = MAP && MAP.inside && MAP.inside.own;
  el.hidden = !own;
  if (!own) {
    HB.on = false;
    return;
  }
  const H = houseData(),
    L = HOUSE_LV[H.lvl],
    b = houseBonus(CH);
  const stock = Object.entries(H.stock).filter(([, n]) => n > 0),
    stUnplaced = Object.keys(H.st).filter(k => H.st[k] > 0 && !H.furn.some(f => f.st && f.id === k));
  el.innerHTML = `<div class="hbh"><b>Casa de ${esc(CH.name)}</b><span>${L.n} · ${H.furn.length}/${L.max} peças · conforto ${comfort()} (+${b.xp}% XP e ouro)</span>
    <button class="${HB.on ? 'gbtn' : 'sbtn'}" id="hbB">${HB.on ? 'Concluir' : '🔨 Construir'}</button><button class="sbtn" id="hbM">Melhorias</button></div>
    ${HB.on ? `<div class="hbl"><button data-hs="__mover" aria-pressed="${HB.sel === '__mover'}" title="Clique num móvel para pegar de volta">✋ Guardar</button>${stUnplaced.map(k => `<button data-hs="st:${k}" aria-pressed="${HB.sel === 'st:' + k}">⚒ ${STATIONS[k].n}</button>`).join('')}${stock.map(([k, n]) => `<button data-hs="${k}" aria-pressed="${HB.sel === k}">${FURN[k].n} ×${n}</button>`).join('') || (stUnplaced.length ? '' : '<span class="mut">Sem móveis guardados. Compre na Vesna (Vila Aurora) ou construa estações em Melhorias.</span>')}</div>` : ''}`;
  el.querySelector('#hbB').onclick = () => {
    HB.on = !HB.on;
    HB.sel = null;
    uiHouseBar();
  };
  el.querySelector('#hbM').onclick = () => openHouseUpgrades();
  el.querySelectorAll('[data-hs]').forEach(
    x =>
      (x.onclick = () => {
        HB.sel = HB.sel === x.dataset.hs ? null : x.dataset.hs;
        uiHouseBar();
      }),
  );
}
function hbCanPlace(def, tx, ty) {
  const L = HOUSE_LV[houseData().lvl];
  if (ty < 2 || ty >= L.h - 1) return false;
  if (def.wall ? ty !== 2 : ty < 3) return false;
  for (const dx of def.b.length ? def.b : [0]) {
    const x = tx + dx;
    if (x <= 0 || x >= L.w - 1) return false;
    if (!def.flat && def.b.length && ty >= 3 && MAP.blk[ty * MAP.W + x]) return false;
    if (P && P.x === x && P.y === ty && def.b.length) return false;
    /* a frente da porta fica livre: um móvel largo encostado nela prendia o dono dentro de casa */
    if (def.b.length && x === MAP.exitDoor[0] && ty >= L.h - 2) return false;
  }
  if (tx === MAP.exitDoor[0] && ty >= L.h - 2) return false;
  return !def.b.length || ty < 3 || saida(def.b.map(dx => ty * MAP.W + tx + dx));
}
/* com estes quadros tapados, o dono ainda chega até a porta? Uma fila de móveis fechava a sala com ele dentro */
function saida(tapa) {
  if (!P) return true;
  const W = MAP.W,
    fim = MAP.exitDoor[1] * W + MAP.exitDoor[0],
    viu = new Set([P.y * W + P.x, ...tapa]),
    q = [P.y * W + P.x];
  while (q.length) {
    const k = q.pop();
    if (k === fim) return true;
    for (const j of [k + 1, k - 1, k + W, k - W])
      if (!viu.has(j) && !isBlk(j % W, (j / W) | 0)) {
        viu.add(j);
        q.push(j);
      }
  }
  return false;
}
function furnAt(tx, ty) {
  const H = houseData();
  return (
    H.furn
      .slice()
      .reverse()
      .find(f => {
        const D = furnDef(f);
        return f.y === ty && (D.b.length ? D.b : [0]).some(dx => f.x + dx === tx);
      }) || H.furn.find(f => f.x === tx && f.y === ty)
  );
}
document.getElementById('cv').addEventListener(
  'pointerdown',
  e => {
    if (!HB.on || !MAP || !MAP.inside || !MAP.inside.own) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const r = cv.getBoundingClientRect(),
      tx = Math.floor((camX + (e.clientX - r.left) / zoom) / T),
      ty = Math.floor((camY + (e.clientY - r.top) / zoom) / T),
      H = houseData();
    if (!HB.sel || HB.sel === '__mover') {
      const f = furnAt(tx, ty) || furnAt(tx, ty + 1);
      if (!f) return;
      H.furn = H.furn.filter(q => q !== f);
      if (!f.st) H.stock[f.id] = (H.stock[f.id] || 0) + 1;
      HB.sel = f.st ? 'st:' + f.id : f.id;
      sfx('click');
      rebuildHouse();
      return;
    }
    const st = HB.sel.startsWith('st:'),
      id = st ? HB.sel.slice(3) : HB.sel,
      D = st ? STATIONS[id] : FURN[id];
    if (H.furn.length >= HOUSE_LV[H.lvl].max) {
      log('A casa está cheia. Melhore a residência para colocar mais peças.', 'r');
      return;
    }
    if (!hbCanPlace(D, tx, ty)) {
      sfx('error');
      return;
    }
    H.furn.push(st ? { id, x: tx, y: ty, st: 1 } : { id, x: tx, y: ty });
    if (!st) {
      H.stock[id]--;
      if (H.stock[id] <= 0) {
        delete H.stock[id];
        HB.sel = null;
      }
    } else HB.sel = null;
    const [x, y] = [tx * T + 16, ty * T + 24];
    burst(x, y, { n: 14, col: ['#f2d488', '#ffffff', '#c9a227'], spd: 110, life: 500, size: 5, up: 30 });
    sfx('hammer');
    rebuildHouse();
  },
  true,
);
document.getElementById('cv').addEventListener('pointermove', e => {
  if (!HB.on || !MAP || !MAP.inside) return;
  const r = cv.getBoundingClientRect();
  HB.hover = [
    Math.floor((camX + (e.clientX - r.left) / zoom) / T),
    Math.floor((camY + (e.clientY - r.top) / zoom) / T),
  ];
});
/* desenha a placa do dono, a grade e o fantasma do móvel */
function drawHouseOverlay(c) {
  if (!MAP.inside || !MAP.inside.own) return;
  const W = MAP.W,
    nm = 'Casa de ' + MAP.inside.owner,
    px = (W * T) / 2,
    py = -T * 0.82; // acima do telhado: nenhum móvel tapa o nome
  c.save();
  c.font = '700 13px Cinzel, serif';
  const tw = c.measureText(nm).width + 26;
  c.fillStyle = '#3a2416';
  c.fillRect(px - tw / 2 - 3, py - 15, tw + 6, 30);
  c.fillStyle = '#7a5a34';
  c.fillRect(px - tw / 2, py - 12, tw, 24);
  c.fillStyle = '#c9a227';
  c.fillRect(px - tw / 2, py - 12, tw, 2);
  c.fillRect(px - tw / 2, py + 10, tw, 2);
  c.fillStyle = '#2a1a0a';
  c.fillRect(px - tw / 2 + 12, py + 14, 3, 14);
  c.fillRect(px + tw / 2 - 15, py + 14, 3, 14);
  c.fillStyle = '#ffe9b0';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = '#000';
  c.shadowBlur = 3;
  c.fillText(nm, px, py + 1);
  c.restore();
  if (!HB.on) return;
  const L = HOUSE_LV[houseData().lvl];
  c.save();
  c.strokeStyle = 'rgba(242,212,136,.16)';
  c.lineWidth = 1;
  for (let x = 1; x < L.w; x++) {
    c.beginPath();
    c.moveTo(x * T, 2 * T);
    c.lineTo(x * T, (L.h - 1) * T);
    c.stroke();
  }
  for (let y = 2; y < L.h; y++) {
    c.beginPath();
    c.moveTo(T, y * T);
    c.lineTo((L.w - 1) * T, y * T);
    c.stroke();
  }
  const h = HB.hover;
  if (h && HB.sel && HB.sel !== '__mover') {
    const st = HB.sel.startsWith('st:'),
      D = st ? STATIONS[HB.sel.slice(3)] : FURN[HB.sel];
    if (D) {
      const ok = hbCanPlace(D, h[0], h[1]),
        src = sprRect(D.spr);
      for (const dx of D.b.length ? D.b : [0]) {
        c.fillStyle = ok ? 'rgba(90,220,120,.28)' : 'rgba(255,70,70,.32)';
        c.fillRect((h[0] + dx) * T, h[1] * T, T, T);
      }
      const os = objSrc(D.spr);
      if (os && os.im) {
        c.globalAlpha = 0.6;
        const r = os.r,
          by = (h[1] + 1) * T - 2;
        c.drawImage(os.im, r[0], r[1], r[2], r[3], h[0] * T + 16 - r[2] / 2, by - r[3], r[2], r[3]);
      }
    }
  } else if (h) {
    const f = furnAt(h[0], h[1]) || furnAt(h[0], h[1] + 1);
    if (f) {
      const D = furnDef(f);
      c.fillStyle = 'rgba(255,209,102,.25)';
      for (const dx of D.b.length ? D.b : [0]) c.fillRect((f.x + dx) * T, f.y * T, T, T);
    }
  }
  c.restore();
}
/* ---------- melhorias: nível da casa e estações ---------- */
function costHtml(c) {
  return Object.entries(c)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => {
      const have = k === 'gold' ? CH.gold : CH.mats[k] || 0;
      return `<span class="${have >= v ? 'up' : 'down'}">${k === 'gold' ? fmt(v) + ' ouro' : fmt(v) + ' ' + matNome(k, v)}</span>`;
    })
    .join(' · ');
}
function canPay(c) {
  return Object.entries(c).every(([k, v]) => !v || (k === 'gold' ? CH.gold : CH.mats[k] || 0) >= v);
}
function pay(c) {
  for (const [k, v] of Object.entries(c)) {
    if (!v) continue;
    if (k === 'gold') CH.gold -= v;
    else CH.mats[k] -= v;
  }
}
function openHouseUpgrades() {
  const H = houseData(),
    nx = HOUSE_LV[H.lvl + 1];
  const rows = Object.entries(STATIONS)
    .map(([k, S]) => {
      const L = H.st[k] || 0,
        c = L < 5 ? S.cost(L + 1) : null;
      return `<div class="row"><div><b>${nomeEst(k)}</b> ${L ? `<span class="tag">nível ${L}</span>` : `<span class="mut">não ${/^(Caldeirão|Altar)/.test(nomeEst(k)) ? 'construído' : 'construída'}</span>`}<small>${S.d}</small>${c ? `<small>${costHtml(c)}</small>` : ''}</div>${c ? `<button data-up="${k}" ${canPay(c) ? '' : 'disabled'}>${L ? 'Melhorar' : 'Construir'}</button>` : '<span class="tag">máximo</span>'}</div>`;
    })
    .join('');
  openWin(
    'Melhorias da casa',
    `<div class="row"><div><b>Residência: ${HOUSE_LV[H.lvl].n}</b> (nível ${H.lvl})<small>${HOUSE_LV[H.lvl].w - 2}×${HOUSE_LV[H.lvl].h - 4} quadros · até ${pl(HOUSE_LV[H.lvl].max, 'peça', 'peças')} · bônus de conforto até +${HOUSE_LV[H.lvl].cap}%</small>${nx ? `<small>Próximo: <b>${nx.n}</b> (${nx.w - 2}×${nx.h - 4}, ${pl(nx.max, 'peça', 'peças')}, até +${nx.cap}%) · requer nível ${nx.lvl} · ${costHtml(nx.cost)}</small>` : ''}</div>${nx ? `<button class="gbtn" id="huL" ${canPay(nx.cost) && CH.lvl >= nx.lvl ? '' : 'disabled'}>Ampliar</button>` : '<span class="tag">máximo</span>'}</div>
    <h4>Estações de trabalho</h4><p class="mut">Depois de construir, coloque a estação no modo Construir e clique nela para usar.</p>${rows}`,
    {
      after: b => {
        const l = b.querySelector('#huL');
        if (l)
          l.onclick = () => {
            if (!canPay(nx.cost)) return;
            pay(nx.cost);
            H.lvl++;
            sfx('tadaa');
            log(`Sua casa agora é um ${nx.n}!`, 'y');
            if (MAP.inside && MAP.inside.own) rebuildHouse();
            openHouseUpgrades();
          };
        b.querySelectorAll('[data-up]').forEach(
          x =>
            (x.onclick = () => {
              const k = x.dataset.up,
                c = STATIONS[k].cost((H.st[k] || 0) + 1);
              if (!canPay(c)) return;
              pay(c);
              H.st[k] = (H.st[k] || 0) + 1;
              sfx('hammer');
              log(`${STATIONS[k].n} agora está no nível ${H.st[k]}.`, 'y');
              if (MAP.inside && MAP.inside.own) rebuildHouse();
              openHouseUpgrades();
            }),
        );
      },
    },
  );
}
/* ---------- usar as estações ---------- */
const ORE_UP = [
  ['carvao', 'cobre'],
  ['cobre', 'ferro'],
  ['ferro', 'prata'],
  ['prata', 'ouro'],
  ['ouro', 'mitril'],
  ['mitril', 'adamantita'],
];
const CRAFT_ORE = ['cobre', 'ferro', 'prata', 'ouro', 'mitril'];
function openStation(id) {
  const H = houseData(),
    L = H.st[id] || 1,
    S = STATIONS[id];
  let html = '',
    bind = () => {};
  if (id === 'bigorna') {
    const maxR = Math.min(4, L, rarMax(CH.lvl));
    html =
      `<p class="mut">Escolha a peça e a raridade. A peça sai no seu nível (${fmt(CH.lvl)}). Raro libera no nível 500, Épico no 1.500 e Lendário no 5.000.</p>` +
      SLOTS.map(
        sl =>
          `<div class="row"><div>${ic(sl.i, 'inl')} ${sl.n}</div><div class="chips">${RARITIES.slice(1, maxR + 1)
            .map((R, i) => {
              const r = i + 1,
                c = {
                  gold: Math.round((200 + CH.lvl * 30) * r ** 2.2),
                  [CRAFT_ORE[r - 1]]: 10 * r + Math.floor(CH.lvl / 10),
                };
              return `<button data-cf="${sl.id}:${r}" ${canPay(c) && CH.inv.length < INV_MAX ? '' : 'disabled'} title="${Object.entries(
                c,
              )
                .map(([k, v]) => fmt(v) + ' ' + (k === 'gold' ? 'ouro' : MATS[k].n))
                .join(', ')}" style="color:${R.c}">${R.n}</button>`;
            })
            .join('')}</div></div>`,
      ).join('') +
      (L >= 5
        ? `<div class="acts"><button class="gbtn" id="cfM">Forja Mítica (em casa)</button></div>`
        : `<p class="mut">Nível 5 libera a Forja Mítica aqui mesmo.</p>`);
    bind = b => {
      b.querySelectorAll('[data-cf]').forEach(
        x =>
          (x.onclick = () => {
            const [sl, r] = x.dataset.cf.split(':'),
              R = rarAte(+r, CH.lvl),
              c = {
                gold: Math.round((200 + CH.lvl * 30) * R ** 2.2),
                [CRAFT_ORE[R - 1]]: 10 * R + Math.floor(CH.lvl / 10),
              };
            if (!canPay(c)) return;
            if (CH.inv.length >= INV_MAX) return alertWin('Mochila cheia.');
            oficina('big', { slot: sl, r: R }, q => {
              gasta(q.custo);
              CH.inv.push(q.it);
              sfx('hammer');
              log(`Forjado: ${q.it.name}`, 'loot', RARITIES[q.it.r].c);
              salvaJa();
              reabre(() => openStation(id));
            });
          }),
      );
      const m = b.querySelector('#cfM');
      if (m)
        m.onclick = () => {
          $set_forgeTab('mitica');
          openForge();
        };
    };
  } else if (id === 'caldeirao') {
    const R = [
      { n: '20 Poções de Vida', c: { erva: 6, gold: 50 + CH.lvl * 10 }, g: () => (CH.ph += 20) },
      { n: '20 Poções de Mana', c: { flor: 6, gold: 50 + CH.lvl * 10 }, g: () => (CH.pm += 20) },
      {
        n: 'Elixir do Sábio (+25% XP, 40 min)',
        l: 2,
        c: { flor: 10, raiz: 3, gold: 300 + CH.lvl * 20 },
        b: { xp: 25 },
        m: 40,
      },
      {
        n: 'Elixir do Guerreiro (+15% ataque, 30 min)',
        l: 3,
        c: { erva: 12, raiz: 5, gold: 400 + CH.lvl * 25 },
        b: { atk: 15 },
        m: 30,
      },
      {
        n: 'Elixir da Muralha (+15% defesa e vida, 30 min)',
        l: 3,
        c: { erva: 12, flor: 8, gold: 400 + CH.lvl * 25 },
        b: { def: 15, hp: 15 },
        m: 30,
      },
      {
        n: 'Elixir da Sorte (+60% de sorte: mais itens, 30 min)',
        l: 4,
        c: { raiz: 10, cristal: 1, gold: 900 + CH.lvl * 40 },
        b: { mf: 60 },
        m: 30,
      },
      {
        n: 'Elixir Supremo (+10% em tudo, 30 min)',
        l: 5,
        c: { raiz: 20, cristal: 3, gold: 3000 + CH.lvl * 80 },
        b: { all: 10 },
        m: 30,
      },
    ];
    html = R.map(
      (r, i) =>
        `<div class="row${r.l > L ? ' lk' : ''}"><div>${r.n}<small>${costHtml(r.c)}${r.l > L ? ` · requer caldeirão nível ${r.l}` : ''}</small></div><button data-cr="${i}" ${r.l > L || !canPay(r.c) ? 'disabled' : ''}>Preparar</button></div>`,
    ).join('');
    bind = b =>
      b.querySelectorAll('[data-cr]').forEach(
        x =>
          (x.onclick = () => {
            const r = R[+x.dataset.cr];
            if (!canPay(r.c)) return;
            pay(r.c);
            if (r.g) r.g();
            else {
              const t = RELOGIO.agora(),
                v = CH.buffs.find(q => q.n === r.n && q.until > t);
              CH.buffs = CH.buffs.filter(q => q.n !== r.n);
              CH.buffs.push({ n: r.n, b: r.b, until: Math.min(t + 6 * 3600e3, (v ? v.until : t) + r.m * 60000) });
              calcStats(CH);
            }
            sfx('brew');
            openStation(id);
          }),
      );
  } else if (id === 'fornalha') {
    html = ORE_UP.map(([a, b2], i) => {
      const ok = i < L + 1,
        n = Math.floor((CH.mats[a] || 0) / 5);
      return `<div class="row${ok ? '' : ' lk'}"><div>5 ${MATS[a].n} → 1 ${MATS[b2].n}<small>Você tem ${fmt(CH.mats[a] || 0)}${ok ? '' : ` · requer fornalha nível ${i}`}</small></div><div class="chips"><button data-sm="${i}:1" ${ok && n ? '' : 'disabled'}>Fundir 1</button><button data-sm="${i}:all" ${ok && n ? '' : 'disabled'}>Tudo (${fmt(n)})</button></div></div>`;
    }).join('');
    bind = b =>
      b.querySelectorAll('[data-sm]').forEach(
        x =>
          (x.onclick = () => {
            const [i, q] = x.dataset.sm.split(':'),
              [a, b2] = ORE_UP[+i],
              n = q === 'all' ? Math.floor((CH.mats[a] || 0) / 5) : 1;
            if (n < 1 || (CH.mats[a] || 0) < n * 5) return;
            CH.mats[a] -= n * 5;
            CH.mats[b2] = (CH.mats[b2] || 0) + n;
            sfx('hammer');
            log(`Fundido: +${fmt(n)} ${matNome(b2, n)}.`, 'y');
            openStation(id);
          }),
      );
  } else if (id === 'altar') {
    const all = [...Object.values(CH.eq).filter(Boolean), ...CH.inv]
        .filter(i => i.r >= 1)
        .sort((a, b) => b.r - a.r || b.ilvl - a.ilvl),
      sel = all.find(i => i.uid === H.altSel) || all[0];
    const cs = sel ? { gold: (sel.sock.length + 1) * 50000, cristal: (sel.sock.length + 1) * 5 } : null;
    html = `<div class="bag"><div class="invw"><div class="igrid">${all.map(i => itemCell(i, sel && sel.uid === i.uid)).join('')}</div></div><div class="invw">${sel ? itemInfo(sel) + `${encHtml(sel, 1.2 - L * 0.1)}${L >= 3 && sel.sock.length < 3 ? `<div class="row"><div>Abrir um engaste<small>${costHtml(cs)}</small></div><button id="alS" ${canPay(cs) ? '' : 'disabled'}>Abrir</button></div>` : L < 3 ? '<p class="mut">Altar nível 3 abre engastes.</p>' : ''}` : '<p class="mut">Nenhum item Incomum ou melhor.</p>'}</div></div>`;
    bind = b => {
      b.querySelectorAll('[data-uid]').forEach(
        x =>
          (x.onclick = () => {
            H.altSel = +x.dataset.uid;
            openStation(id);
          }),
      );
      encBind(b, sel, 1.2 - L * 0.1, () => openStation(id));
      const s2 = b.querySelector('#alS');
      if (s2)
        s2.onclick = () => {
          if (!canPay(cs)) return;
          pay(cs);
          sel.sock.push(null);
          sfx('magic');
          openStation(id);
        };
    };
  } else if (id === 'bau') {
    const cap = 30 * L;
    html = `${L < 5 ? `<div class="row"><div><b>Próximo nível: ${pl(30 * (L + 1), 'lugar', 'lugares')}</b><small>${costHtml(S.cost(L + 1))}</small></div><button class="gbtn" id="bauUp" ${canPay(S.cost(L + 1)) ? '' : 'disabled'}>Melhorar</button></div>` : '<p class="mut">Seu baú está no nível máximo.</p>'}<p class="mut">Baú: ${H.chest.length}/${cap} · Mochila: ${CH.inv.length}/${INV_MAX}. Clique para mover entre o baú e a mochila.</p><h4>No baú</h4><div class="igrid" id="bauC">${H.chest.map(i => itemCell(i)).join('') || '<span class="mut">Vazio.</span>'}</div><h4>Na mochila</h4><div class="igrid" id="bauI">${CH.inv.map(i => itemCell(i)).join('')}</div>`;
    bind = b => {
      const up = b.querySelector('#bauUp');
      if (up)
        up.onclick = () => {
          const c = S.cost(L + 1);
          if (!canPay(c)) return;
          pay(c);
          H.st.bau = L + 1;
          sfx('hammer');
          log(`${nomeEst('bau')} agora está no nível ${H.st.bau}: ${pl(30 * H.st.bau, 'lugar', 'lugares')}.`, 'y');
          if (MAP.inside && MAP.inside.own) rebuildHouse();
          openStation(id);
        };
      b.querySelectorAll('#bauC [data-uid]').forEach(
        x =>
          (x.onclick = () => {
            if (CH.inv.length >= INV_MAX) return alertWin('Mochila cheia.');
            const i = H.chest.findIndex(q => q.uid === +x.dataset.uid);
            if (i < 0) return openStation(id);
            CH.inv.push(H.chest.splice(i, 1)[0]);
            openStation(id);
          }),
      );
      b.querySelectorAll('#bauI [data-uid]').forEach(
        x =>
          (x.onclick = () => {
            if (H.chest.length >= cap) return alertWin('Baú cheio. Melhore o baú em Melhorias.');
            const i = CH.inv.findIndex(q => q.uid === +x.dataset.uid);
            if (i < 0) return openStation(id);
            H.chest.push(CH.inv.splice(i, 1)[0]);
            openStation(id);
          }),
      );
    };
  } else if (id === 'cama') {
    const ready = RELOGIO.agora() - (H.rest || 0) > 3600e3,
      v = 5 * L;
    html = `<p>Uma boa noite de sono dá <b>+${v}% de XP e ouro</b> por 30 minutos.</p>${ready ? '' : `<p class="mut">Você descansou há pouco. Volte em ${Math.ceil((3600e3 - (RELOGIO.agora() - H.rest)) / 60000)} min.</p>`}<div class="acts"><button class="gbtn" id="rest" ${ready ? '' : 'disabled'}>Descansar</button></div>`;
    bind = b =>
      (b.querySelector('#rest').onclick = () => {
        H.rest = RELOGIO.agora();
        CH.buffs = CH.buffs.filter(q => q.n !== 'Descansado');
        CH.buffs.push({ n: 'Descansado', b: { xp: v, gold: v }, until: RELOGIO.agora() + 1800e3 });
        calcStats(CH);
        flash('#000010', 0.6);
        sfx('heal');
        log('Você descansou e acordou renovado!', 'y');
        uiCloseAll();
      });
  }
  openWin(`${nomeEst(id)} · nível ${L}`, `<p class="mut">${S.d}</p>${html}`, {
    wide: id === 'altar' || id === 'bau' || id === 'bigorna' ? 1 : 0,
    after: b => bind(b),
  });
}

/* ---------- mordomo: só decoração exclusiva e melhorias da casa (poções, materiais e móveis comuns são dos lojistas da cidade) ---------- */
Object.assign(FURN, {
  tapete_v: { n: 'Tapete vermelho comprido', spr: 'x:ch_tapete_vermelho', b: [], c: 3, p: 1400, flat: 1 },
  tapete_a: { n: 'Tapete azul real', spr: 'x:ch_tapete_azul', b: [], c: 3, p: 1300, flat: 1 },
  tapete_e: { n: 'Tapete esmeralda', spr: 'x:ch_tapete_verde', b: [], c: 3, p: 1300, flat: 1 },
  tapete_o: { n: 'Tapete redondo', spr: 'x:ch_tapete_redondo', b: [], c: 3, p: 1500, flat: 1 },
  petalas: { n: 'Pétalas pelo chão', spr: 'x:ch_petalas', b: [], c: 2, p: 700, flat: 1 },
  circulo: { n: 'Círculo mágico', spr: 'x:ch_circulo_magico', b: [], c: 7, p: 16000, flat: 1 },
  candelabro: { n: 'Candelabro de ouro', spr: 'x:candelabro', b: [0], c: 5, p: 4200 },
  velas: { n: 'Velas acesas', spr: 'x:velas', b: [], c: 2, p: 600 },
  lanterna_v: { n: 'Lanterna vermelha', spr: 'x:lanterna_vermelha', b: [0], c: 3, p: 1600 },
  lanterna_a: { n: 'Lanterna azul', spr: 'x:lanterna_azul', b: [0], c: 3, p: 1600 },
  vagalumes: { n: 'Pote de vaga-lumes', spr: 'x:vagalumes', b: [0], c: 3, p: 1800 },
  rosas: { n: 'Vaso de rosas', spr: 'x:vaso_rosas', b: [0], c: 3, p: 900 },
  lavanda: { n: 'Vaso de lavanda', spr: 'x:vaso_lavanda', b: [0], c: 3, p: 900 },
  girassol: { n: 'Vaso de girassóis', spr: 'x:vaso_girassol', b: [0], c: 3, p: 900 },
  jardineira: { n: 'Jardineira de pedra', spr: 'x:jardineira', b: [-1, 0, 1], c: 4, p: 2200 },
  livros: { n: 'Pilha de livros', spr: 'x:livros', b: [0], c: 3, p: 1100 },
  espelho: { n: 'Espelho encantado', spr: 'x:espelho_magico', b: [0], c: 7, p: 12000 },
  mesa_f: { n: 'Mesa de festa com bancos', spr: 'x:mesa_bancos', b: [-1, 0, 1], c: 6, p: 5200 },
  armas: { n: 'Suporte de armas', spr: 'x:suporte_armas', b: [-1, 0, 1], c: 5, p: 4800 },
  cristal_r: { n: 'Cristal roxo', spr: 'x:cristal_roxo', b: [0], c: 6, p: 8000 },
  cristal_z: { n: 'Cristal azul', spr: 'x:cristal_azul', b: [0], c: 6, p: 8000 },
  fonte: { n: 'Fonte de mármore', spr: 'x:fonte_pequena', b: [-1, 0, 1], c: 10, p: 26000 },
  cavaleiro: { n: 'Estátua do cavaleiro', spr: 'x:estatua_cavaleiro', b: [0], c: 10, p: 28000 },
  trono: { n: 'Trono real', spr: 'x:trono', b: [0], c: 14, p: 60000 },
  band_a: { n: 'Bandeira azul', spr: 'x:bandeira_azul', b: [0], c: 3, p: 1500 },
  band_d: { n: 'Bandeira dourada', spr: 'x:bandeira_dourada', b: [0], c: 3, p: 1500 },
});
const MORDOMO_DECO = Object.keys(FURN).slice(Object.keys(FURN).indexOf('tapete_v'));
SHOPS_BASE.mordomo = {
  n: 'Sebastião, o mordomo',
  fala: 'Que bom ver você de volta! Quer deixar a casa mais bonita ou aumentar algum cômodo?',
  itens: MORDOMO_DECO.map(id => ({
    t: 'furn',
    id,
    n: FURN[id].n,
    i: 'house',
    p: FURN[id].p,
    pl: 0,
    d: `Decoração exclusiva · conforto +${FURN[id].c}`,
  })),
  topo: b => {
    b.insertAdjacentHTML(
      'afterbegin',
      `<div class="acts" id="mdS"><button class="sbtn" data-md="bau">Abrir ${esc(nomeEst('bau'))}</button><button class="gbtn" data-md="up">Melhorias da casa</button><button class="sbtn" data-md="cama">Descansar</button><button class="sbtn" data-md="constr">Arrumar a casa</button></div>`,
    );
    const f = {
      bau: () => openStation('bau'),
      up: openHouseUpgrades,
      cama: () => openStation('cama'),
      constr: () => {
        uiCloseAll();
        HB.on = true;
        uiHouseBar();
      },
    };
    b.querySelectorAll('[data-md]').forEach(x => (x.onclick = () => f[x.dataset.md]()));
  },
};

export {
  houseBonus,
  enterOwnHouse,
  drawHouseOverlay,
  houseData,
  openStation,
  uiHouseBar,
  FURN,
  STATIONS,
  HB,
  MORDOMO_DECO,
  openHouseUpgrades,
};
export function $set_houseData(v) {
  return (houseData = v);
}
export function $set_enterOwnHouse(v) {
  return (enterOwnHouse = v);
}
export function $set_uiHouseBar(v) {
  return (uiHouseBar = v);
}
export function $set_openHouseUpgrades(v) {
  return (openHouseUpgrades = v);
}
export function $set_openStation(v) {
  return (openStation = v);
}
