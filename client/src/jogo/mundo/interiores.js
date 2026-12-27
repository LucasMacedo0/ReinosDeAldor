import '../combate/fantoches.js'; // ordem de carga
import { pick, T, cheb } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { FLOORS } from '../../dados/pisos.js';
import {
  MAP,
  P,
  now,
  $set_NPCE,
  $set_CITIZ,
  $set_ZONES,
  $set_CORPSES,
  $set_ALLY,
  $set_MONS,
  $set_MAP,
  A,
  $set_goal,
  NPCE,
} from '../../core/estado.js';
import { sfx, audioScene } from '../../motor/audio.js';
import { objBox, visObj } from '../../motor/desenho/objetos.js';
import { tex, telaChao } from '../../motor/desenho/chao.js';
import { flash, FX } from '../../motor/efeitos/particulas.js';
import { npcSprite, buildCityMap } from './cidades.js';
import { ent, findPath, isBlk } from './mapas.js';
import { enterCity, makePlayer } from './viagem.js';
import { spawnPet } from '../pets/aliados.js';
import { enterOwnHouse } from '../casa/casa.js';
import { gameHour } from './clima.js';
import { $set_area } from '../../motor/desenho/quadro.js';
import { log, uiCloseAll } from '../../interface/base.js';
import { uiMapChanged } from '../../interface/hud/hud.js';
/* =====================================================================
   INTERIOR DAS CASAS — clique numa casa (ou ande até a porta e aperte
   para cima) para entrar. Dentro: piso de madeira, lareira acesa e
   móveis. A casa perto do Mestre Hiro é a taverna, com o cassino.
   Sair: pise no tapete da porta, embaixo.
   ===================================================================== */
const INW = 15,
  INH = 11;
/* portas: o meio da frente de cada casa, uma linha abaixo dela */
function cityDoors(M) {
  if (M.doors) return M.doors;
  M.doors = [];
  M.objs.forEach((o, i) => {
    if (!/^(house|x:casa_|x:sobrado|x:capela|x:cabana|x:castelo_)/.test(o.s)) return;
    const b = objBox(o),
      V9 = visObj(o);
    let x = Math.floor(b.cx / T),
      y = Math.round((o.by ?? b.foot) / T);
    if (V9 && V9.r) {
      const p9 = V9.v.porta;
      if (!p9) return;
      if (p9[0]) {
        const s9 = o.sc || 1;
        x = Math.floor((b.cx + p9[0] * s9 * (V9.fl ? -1 : 1)) / T);
        y = Math.floor((b.foot - p9[1] * s9) / T);
      }
    }
    if (y < M.H && !isBlk(x, y)) M.doors.push({ x, y, o, i });
  });
  return M.doors;
}
function doorAt(x, y) {
  return MAP && MAP.kind === 'city' && !MAP.inside ? cityDoors(MAP).find(d => d.x === x && d.y === y) : null;
}
function doorOfObj(o) {
  return cityDoors(MAP).find(d => d.o === o);
}
/* qual é a taverna: a casa mais perto do NPC da culinária */
function isTavern(door) {
  /* a cidade tem uma casa de taverna: é ela, e só ela */
  if (MAP.objs.some(o => o.s === 'x:casa_taverna')) return door.o.s === 'x:casa_taverna';
  const h = NPCE.find(n => n.id === 'hiro' || n.fn === 'culinaria');
  if (!h) return false;
  const best = cityDoors(MAP)
    .slice()
    .sort((a, b) => cheb(a, h) - cheb(b, h))[0];
  return best === door;
}
function houseObjAt(wx, wy) {
  if (!MAP || MAP.kind !== 'city' || MAP.inside) return null;
  for (const d of cityDoors(MAP)) {
    const b = objBox(d.o);
    if (wx > b.cx - b.lw / 2 + 10 && wx < b.cx + b.lw / 2 - 10 && wy > b.y + b.h * 0.35 && wy < (d.o.by ?? b.foot))
      return d;
  }
  return null;
}
function walkToDoor(d) {
  if (!P || P.dead) return;
  uiCloseAll();
  if (P.x === d.x && P.y === d.y) {
    enterHouse(d);
    return;
  }
  P.house = d;
  P.talk = null;
  P.follow = false;
  $set_goal(null);
  P.gather = null;
  P.path = findPath(P.x, P.y, (x, y) => x === d.x && y === d.y, 9000);
  if (!P.path) {
    P.house = null;
    log('Não encontrei o caminho até a porta.', 'r');
  }
}
/* desenha o piso de madeira, as paredes e a janela */
function interiorGround(seed, tavern, iw = INW, ih = INH, sty = 0) {
  const W = iw * T,
    H = ih * T,
    [c, g] = telaChao(W, H);
  let s = seed;
  const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  g.fillStyle = '#050608';
  g.fillRect(0, 0, W, H);
  // piso: tábuas na horizontal com emendas desencontradas
  const base = tavern
    ? [120, 78, 44]
    : [
        [150, 100, 60],
        [150, 100, 60],
        [118, 74, 44],
        [168, 120, 78],
        [96, 60, 40],
        [180, 150, 110],
      ][sty];
  for (let y = 3 * T; y < (ih - 1) * T; y += 10) {
    let x = T - ((R() * 60) | 0);
    while (x < W - T) {
      const L = 50 + ((R() * 70) | 0),
        k = 0.82 + R() * 0.3;
      g.fillStyle = `rgb(${(base[0] * k) | 0},${(base[1] * k) | 0},${(base[2] * k) | 0})`;
      g.fillRect(Math.max(T, x), y, Math.min(L, W - T - Math.max(T, x)), 10);
      g.fillStyle = 'rgba(0,0,0,.35)';
      g.fillRect(Math.max(T, x), y + 9, Math.min(L, W - T - Math.max(T, x)), 1);
      if (x + L < W - T) g.fillRect(x + L - 1, y, 1, 10);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = 'rgba(60,30,10,.18)';
        g.fillRect(x + R() * L, y + 2 + R() * 6, 6 + R() * 12, 1);
      }
      if (R() < 0.25) {
        g.fillStyle = 'rgba(40,20,8,.5)';
        g.fillRect(x + 3, y + 4, 1, 1);
        g.fillRect(x + L - 4, y + 4, 1, 1);
      }
      x += L;
    }
  }
  // veio da madeira em HD por cima das tábuas
  g.save();
  g.beginPath();
  g.rect(T, 3 * T, W - 2 * T, H - 4 * T);
  g.clip();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.38;
  g.rotate(Math.PI / 2);
  {
    const f = FLOORS.madeira;
    for (let y = -W; y < 0; y += 256)
      for (let x = 0; x < H; x += 256) tex(g, A.floors, (f.i % 8) * 256, (f.i >> 3) * 256, 256, 256, x, y);
  }
  g.restore();
  // parede do fundo: reboco em cima, lambri de madeira embaixo, rodapé
  const wy0 = T * 0.4,
    wy1 = 3 * T;
  g.fillStyle = tavern ? '#8a6a48' : ['#cdb894', '#cdb894', '#c9b08a', '#b8c4cc', '#8a9a7a', '#d8c8e0'][sty];
  g.fillRect(T, wy0, W - 2 * T, wy1 - wy0);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},.05)`;
    g.fillRect(T + R() * (W - 2 * T), wy0 + R() * (wy1 - wy0), 2 + R() * 3, 1 + R() * 2);
  }
  g.fillStyle = '#6a4426';
  g.fillRect(T, wy1 - 34, W - 2 * T, 34);
  for (let x = T; x < W - T; x += 16) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(x, wy1 - 34, 1, 34);
    g.fillStyle = 'rgba(255,255,255,.06)';
    g.fillRect(x + 1, wy1 - 34, 1, 34);
  }
  g.fillStyle = '#4a3020';
  g.fillRect(T, wy1 - 36, W - 2 * T, 3);
  g.fillRect(T, wy1 - 4, W - 2 * T, 4);
  // vigas
  for (const x of [T, W / 2 - 4, W - T - 8]) {
    g.fillStyle = '#4a3020';
    g.fillRect(x, wy0, 8, wy1 - wy0 - 36);
  }
  g.fillStyle = '#3a2416';
  g.fillRect(T, wy0, W - 2 * T, 6);
  // janelas (com luz do dia ou da noite, pintada na hora pelo jogo)
  const wins = [
    [T * 3.2, wy0 + 18],
    [W - T * 4.2, wy0 + 18],
  ];
  for (const [x, y] of wins) {
    g.fillStyle = '#3a2416';
    g.fillRect(x - 3, y - 3, 38, 34);
    g.fillStyle = '#9fc4e8';
    g.fillRect(x, y, 32, 28);
    g.fillStyle = '#3a2416';
    g.fillRect(x + 15, y, 2, 28);
    g.fillRect(x, y + 13, 32, 2);
    g.fillStyle = '#5a3a22';
    g.fillRect(x - 5, y + 28, 42, 4);
  }
  // paredes laterais e de baixo
  const side = x => {
    g.fillStyle = '#3a2618';
    g.fillRect(x, 0, T, H);
    g.fillStyle = '#5a3a24';
    g.fillRect(x + (x ? 0 : T - 6), wy0, 6, H);
  };
  side(0);
  side(W - T);
  g.fillStyle = '#3a2618';
  g.fillRect(0, H - T, W, T);
  g.fillStyle = '#5a3a24';
  g.fillRect(0, H - T, W, 6);
  g.fillStyle = '#2a1a10';
  g.fillRect(0, 0, W, wy0);
  // porta (embaixo, no meio) com capacho
  const dx = (iw >> 1) * T;
  g.fillStyle = '#1a120a';
  g.fillRect(dx - 4, H - T, T + 8, T);
  g.fillStyle = '#7a3a2a';
  g.fillRect(dx + 2, H - T - 10, T - 4, 12);
  g.fillStyle = '#9a5a3a';
  for (let i = 0; i < 4; i++) g.fillRect(dx + 4 + i * 7, H - T - 8, 4, 8);
  return { c, wins };
}
const HOUSE_SETS = [
  [
    ['lareira', 7, 2],
    ['estante', 3, 2],
    ['armario', 11, 2],
    ['cama', 11, 5],
    ['mesa', 4, 6],
    ['cadeira', 3, 6],
    ['cadeira', 6, 6],
    ['tapete', 7, 6],
    ['vaso', 1, 3],
    ['barril', 13, 8],
  ],
  [
    ['lareira', 4, 2],
    ['estante', 9, 2],
    ['estante', 11, 2],
    ['cama', 3, 6],
    ['mesa', 10, 6],
    ['cadeira', 9, 6],
    ['cadeira', 12, 6],
    ['tapete', 7, 5],
    ['vaso', 13, 3],
    ['barril', 1, 8],
    ['bau', 6, 8],
  ],
  [
    ['lareira', 10, 2],
    ['armario', 2, 2],
    ['estante', 5, 2],
    ['cama', 3, 6],
    ['mesa', 9, 7],
    ['cadeira', 8, 7],
    ['cadeira', 11, 7],
    ['tapete', 10, 5],
    ['vaso', 13, 8],
    ['caldeirao', 13, 4],
  ],
];
const TAVERN_SET = [
  ['lareira', 7, 2],
  ['estante', 2, 2],
  ['barril', 4, 3],
  ['barril', 5, 3],
  ['barril', 10, 3],
  ['barril', 11, 3],
  ['armario', 13, 2],
  ['mesa_dados', 3, 6],
  ['mesa_cartas', 11, 6],
  ['roleta', 7, 8],
  ['cadeira', 1, 6],
  ['cadeira', 13, 6],
  ['vaso', 1, 9],
  ['vaso', 13, 9],
];
const FURN_BLOCK = {
  lareira: [-1, 0, 1],
  estante: [-1, 0, 1],
  armario: [0],
  cama: [-1, 0, 1],
  mesa: [-1, 0, 1],
  cadeira: [0],
  tapete: [],
  vaso: [0],
  barril: [0],
  bau: [0],
  caldeirao: [0],
  mesa_dados: [-1, 0, 1],
  mesa_cartas: [-1, 0, 1],
  roleta: [-1, 0, 1],
};
function buildInterior(door, tavern) {
  const seed = 1000 + door.i * 77,
    set = tavern ? TAVERN_SET : HOUSE_SETS[door.i % HOUSE_SETS.length];
  const bl = [];
  for (let y = 0; y < INH; y++) {
    let r = '';
    for (let x = 0; x < INW; x++)
      r += (y < 3 || x === 0 || x === INW - 1 || y === INH - 1) && !(y === INH - 1 && x === INW >> 1) ? '1' : '0';
    bl.push(r);
  }
  const objs = [],
    lights = [],
    flames = [],
    nodes = [];
  for (const [nm0, tx, ty] of set) {
    const nm = nm0 === 'bau' ? 'chest21' : nm0 === 'caldeirao' ? 'cauldron' : nm0;
    const src = nm === 'chest21' || nm === 'cauldron' ? A.city.rects[nm] : A.extra[nm];
    if (!src) continue;
    const by = (ty + 1) * T - 2,
      o = {
        s: (nm === 'chest21' || nm === 'cauldron' ? '' : 'x:') + nm,
        x: tx * T + 16 - src[2] / 2,
        y: by - src[3],
        by: nm0 === 'tapete' ? by - 40 : by,
      };
    objs.push(o);
    for (const dx of FURN_BLOCK[nm0] || [0]) {
      const x = tx + dx;
      if (x > 0 && x < INW - 1) bl[ty] = bl[ty].slice(0, x) + '1' + bl[ty].slice(x + 1);
    }
    if (nm0 === 'lareira') {
      flames.push({ x: tx * T + 16, y: by - 6, s: 0.62 });
      flames.push({ x: tx * T + 9, y: by - 4, s: 0.45 });
      flames.push({ x: tx * T + 23, y: by - 4, s: 0.45 });
      lights.push({ x: tx * T + 16, y: by - 14, r: 260, c: [255, 150, 70], f: 1 });
    }
    if (nm0 === 'mesa') lights.push({ x: tx * T + 8, y: by - 26, r: 90, c: [255, 200, 120], f: 1 });
    if (/^(mesa_|roleta)/.test(nm0)) {
      nodes.push({
        k: nm0 === 'roleta' ? 'roleta' : nm0 === 'mesa_dados' ? 'dados' : 'cartas',
        x: tx,
        y: ty,
        lbl: { mesa_dados: 'Dados', mesa_cartas: 'Cartas', roleta: 'Roleta' }[nm0],
      });
      lights.push({ x: tx * T + 16, y: by - 30, r: 120, c: [255, 220, 150], f: 1 });
    }
  }
  const G = interiorGround(seed, tavern);
  const def = {
    id: 'interior',
    nome: tavern
      ? (door.o.s === 'x:casa_taverna' &&
          { nevalia: 'Taverna do Lago', aurora: 'Taverna do Palco', porto: 'Taverna dos Piratas' }[MAP.id]) ||
        'Taverna do Hiro'
      : 'Casa de ' +
        pick(['Aldo', 'Bia', 'Cora', 'Davi', 'Edu', 'Flora', 'Gui', 'Helena', 'Ivo', 'Júlia', 'Lia', 'Nico', 'Otto']),
    sub: (MAP.def.nome || '') + (tavern ? ' · salão de jogos' : ' · interior'),
    icone: tavern ? 'coins' : 'house',
    W: INW,
    H: INH,
    piso: [],
    bloqueio: bl,
    objs,
    luzes: lights,
    chamas: flames,
    coleta: nodes,
    inicio: [INW >> 1, INH - 2],
    passeio: [[2, 4, INW - 3, INH - 3]],
    cidadaos: 0,
    clima: 'limpo',
    musica: 'm66_taverna',
    amb: [40, 22, 10],
  };
  const M = buildCityMap(def);
  M.auto.fill(0);
  M.ground = G.c;
  miniInterior(M);
  M.inside = { city: CH.city, door: [door.x, door.y], tavern, wins: G.wins };
  M.exitDoor = [INW >> 1, INH - 1];
  return M;
}
/* minimapa do interior: a própria sala, reduzida */
function miniInterior(M) {
  const g = M.mini.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(M.ground, 0, 0, M.mini.width, M.mini.height);
  g.fillStyle = '#3a2416';
  for (const o of M.objs) {
    const b = objBox(o);
    g.fillStyle = /tapete/.test(o.s) ? '#8a3a2a' : /lareira/.test(o.s) ? '#ff9a4a' : '#5a3a22';
    g.fillRect(b.x / 8, (b.foot - 26) / 8, b.w / 8, 3);
  }
}
function enterHouse(d) {
  if (!d || !CH) return;
  if (MAP.def && MAP.def.id === 'casa') {
    enterOwnHouse(d);
    return;
  }
  const tav = isTavern(d) || d.o.s === 'x:casa_taverna';
  P.house = null;
  /* só a taverna abre: as outras casas têm dono */
  if (!tav) {
    if (now - (P.trancaT || 0) > 2500) log('A porta está trancada. Esta casa tem dono.', 'w');
    P.trancaT = now;
    return;
  }
  $set_MAP(buildInterior(d, tav));
  $set_MONS([]);
  $set_ALLY([]);
  $set_CORPSES([]);
  $set_ZONES([]);
  FX.tele = [];
  $set_NPCE([]);
  $set_CITIZ([]);
  if (tav)
    $set_NPCE([
      ent({
        kind: 'n',
        id: 'crupie',
        n: 'Rosa',
        role: 'Crupiê · fichas',
        x: 9,
        y: 4,
        dir: 0,
        spr: npcSprite({ id: 'crupie', spr: 'marta' }),
        fn: 'cassino',
      }),
    ]);
  makePlayer(MAP.start);
  P.dir = 1;
  P.inT = now;
  spawnPet();
  $set_area('');
  uiMapChanged();
  audioScene();
  sfx('door');
  log(
    tav
      ? 'Você entrou na taverna. Fale com a Rosa para trocar ouro por fichas.'
      : 'Você entrou na casa. Pise no capacho da porta para sair.',
    'b',
  );
}
function leaveHouse() {
  const I = MAP.inside;
  enterCity(I.door, I.city);
  sfx('door');
}
/* dentro do updPlayer: chegou na porta ou no capacho */
function houseTick() {
  if (!MAP || MAP.kind !== 'city' || P.moving) return;
  if (MAP.inside) {
    if (MAP.inside.castelo && !CH) return;
    if (P.x === MAP.exitDoor[0] && P.y === MAP.exitDoor[1] && now - (P.inT || 0) > 600) leaveHouse();
    return;
  }
  if (P.house && (!P.path || !P.path.length) && P.x === P.house.x && P.y === P.house.y) enterHouse(P.house);
}
/* luz das janelas (dia: claro; noite: azul escuro) desenhada por cima do chão */
function drawInteriorWindows(c) {
  if (!MAP.inside) return;
  const h = gameHour(),
    day = h >= 6 && h < 18;
  for (const [x, y] of MAP.inside.wins) {
    c.fillStyle = day ? 'rgba(200,230,255,.55)' : 'rgba(20,30,70,.75)';
    c.fillRect(x, y, 15, 13);
    c.fillRect(x + 17, y, 15, 13);
    c.fillRect(x, y + 15, 15, 13);
    c.fillRect(x + 17, y + 15, 15, 13);
    if (!day && Math.random() < 0.002) flash('#ffffff', 0.05);
  }
}

export {
  houseTick,
  enterHouse,
  doorAt,
  houseObjAt,
  miniInterior,
  interiorGround,
  drawInteriorWindows,
  walkToDoor,
  leaveHouse,
  cityDoors,
};
export function $set_enterHouse(v) {
  return (enterHouse = v);
}
export function $set_leaveHouse(v) {
  return (leaveHouse = v);
}
