import '../combate/golpe-final.js'; // ordem de carga
import { $, D4, T, cheb, clamp, esc, fmt, pick, pl, pls, ri, today } from '../../core/util.js';
import { RELOGIO, sorteio } from '../../core/relogio.js';
import '../../regras/itens.js';
import { CH, ACCT, salvaJa } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { MONSTERS } from '../../dados/monstros.js';
import { matNome } from '../../dados/itens.js';
import { ESTRADAS } from '../../dados/estradas.js';
import '../../dados/dungeons/niveis.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import {
  MAP,
  P,
  now,
  vh,
  camY,
  vw,
  camX,
  MONS,
  $set_MONS,
  CITIZ,
  $set_RUN,
  $set_CITIZ,
  $set_NPCE,
  $set_ZONES,
  $set_CORPSES,
  $set_ALLY,
  $set_MAP,
  A,
  RUN,
} from '../../core/estado.js';
import { sfx, audioScene } from '../../motor/audio.js';
import { ensureSprites, spr, img } from '../../motor/carregador.js';
import { objSrc, objBox, $set_objsVis, objsVis } from '../../motor/desenho/objetos.js';
import { vruido } from '../../motor/desenho/chao.js';
import { estEnc, estLinha } from '../../motor/desenho/estradas.js';
import { glowTex, rnd, part, flash, FX, ring } from '../../motor/efeitos/particulas.js';
import { TAU } from '../../motor/efeitos/pecas.js';
import {
  $set_cityFromMap,
  cityFromMap,
  npcSprite,
  buildCityMap,
  getCity,
  CITIES,
  cityOverrides,
  $set_buildCityMap,
  $set_cityIds,
  cityIds,
  unzipObjs,
  $set_getCity,
} from './cidades.js';
import { CIDADE_INICIAL } from './valdoria-principal.js';
import { blocked, move, ent, buildDungeon } from './mapas.js';
import { CAV } from '../../dados/dungeons/cavernas.js';
import { floorInfo } from '../dungeon/andares.js';
import { enterCity, makePlayer, $set_monLevel, monLevel, $set_enterCity } from './viagem.js';
import { makeMon, findFree } from '../combate/monstros.js';
import { $set_killMon, killMon } from '../combate/dano.js';
import { giveGem } from '../heroi/saque.js';
import { $set_updCitizens, updCitizens, spawnPet } from '../pets/aliados.js';
import { $set_zoneName, zoneName, label, $set_area } from '../../motor/desenho/quadro.js';
import { $set_useNode, useNode } from '../../motor/controles.js';
import { log, SCREEN, banner, uiCloseAll, openWin } from '../../interface/base.js';
import { $set_uiMapChanged, uiMapChanged } from '../../interface/hud/hud.js';
import { NPC_FN } from '../../interface/janelas/npc.js';
import { CE } from '../../adm/editores/cidade.js';
import { $set_drawBubbles, drawBubbles } from '../../interface/hud/chat.js';
import { rngFrom } from '../../rede/dungeon-grupo.js';
import { bolhaNpc } from './vida-na-cidade.js';
import { tpEv } from '../temporada/avisos.js';
/* =====================================================================
   ESTRADAS ENTRE AS CIDADES (v96) — a viagem a pé
   Três mapas compridos ligam as três cidades. Cada um tem estrada, rio com
   ponte, bosques, monstros do nível do herói, baús escondidos (uma vez por
   dia), uma gruta com chefe, uma parada no meio, guardas que patrulham e
   uma carroça que vai e volta. O mapa nasce de uma "semente": é igual para
   todos e quase não pesa. Carroça e guardas saem do relógio do servidor.
   Os monstros são de cada jogador; os outros viajantes aparecem.
   ===================================================================== */
const ROTAS = {
  r_ap: {
    a: 'aurora',
    b: 'porto',
    sem: 11,
    nome: 'Estrada da Costa',
    sub: 'Vila Aurora ↔ Porto Coral',
    mons: ['javali', 'goblin', 'sapo', 'lagarto', 'lobo'],
    gruta: 'covil',
    arv: ['oak', 'tall0', 'tall1', 'big1', 'apple0', 'tall2'],
    musica: 'vila_aurora',
  },
  r_pn: {
    a: 'porto',
    b: 'nevalia',
    sem: 29,
    nome: 'Estrada das Colinas',
    sub: 'Porto Coral ↔ Valdória',
    mons: ['orc', 'lobo_cinza', 'kobold', 'troll', 'javali'],
    gruta: 'covil',
    arv: ['pine0', 'pine1', 'big2', 'tall3', 'oak', 'pine2'],
    musica: 'vila_aurora',
  },
  r_na: {
    a: 'nevalia',
    b: 'aurora',
    sem: 47,
    nome: 'Estrada do Bosque Velho',
    sub: 'Valdória ↔ Vila Aurora',
    mons: ['lobo', 'cogumelo', 'esqueleto', 'lobo_cinza', 'goblin'],
    gruta: 'covil',
    arv: ['big3', 'big4', 'maple0', 'tall1', 'cherry0', 'pine0'],
    musica: 'vila_aurora',
  },
};
const ROT_W = 430,
  ROT_H = 84,
  ROT_MX = 215;
/* onde cada cidade encontra a estrada: [rota, lado da rota em que se chega, x, y] (o ADM pode mudar no editor, em Portais) */
const SAIDAS = {
  aurora: [
    ['r_na', 'b', 19, 76],
    ['r_ap', 'a', 224, 76],
  ],
  porto: [
    ['r_ap', 'b', 15, 78],
    ['r_pn', 'a', 221, 78],
  ],
  nevalia: [
    ['r_pn', 'b', 12, 77],
    ['r_na', 'a', 226, 77],
  ],
};
export const rotaYde = (R, x) => rotaY(R, x);
const rotaY0 = (R, x) => 42 + 13 * Math.sin(x / 34 + R.sem) + 6 * Math.sin(x / 13 + R.sem * 2.3),
  rotaY = (R, x) => {
    const c = R.sem % 2 ? 128 : 300,
      k = clamp((26 - Math.abs(x - c)) / 12, 0, 1),
      y = rotaY0(R, x);
    return Math.round(y + (rotaY0(R, c) - y) * k * k * (3 - 2 * k));
  },
  /* reta perto do rio, para a ponte sair reta */ rotaRio = (R, y) =>
    Math.round((R.sem % 2 ? 128 : 300) + 7 * Math.sin(y / 11 + R.sem) + (R.sem % 5 ? 0 : 9));
const naRota = () => !!(MAP && MAP.rota),
  ROTC = {};
function rotaDef(id) {
  if (ROTC[id]) return JSON.parse(ROTC[id]);
  const R = ROTAS[id],
    W = ROT_W,
    H = ROT_H,
    r = rngFrom(R.sem * 7919),
    P0 = [],
    bl = [],
    d = {
      id,
      rota: 1,
      nome: R.nome,
      sub: R.sub,
      nivel: 1,
      icone: 'direction-signs',
      musica: R.musica,
      clima: 'auto',
      desc: 'Um caminho longo entre duas cidades.',
      W,
      H,
      base: null,
      ox: 0,
      oy: 0,
      objs: [],
      luzes: [],
      chamas: [],
      fumacas: [],
      coleta: [],
      portais: [],
      dportal: null,
      passeio: [[2, 2, W - 3, H - 3]],
      zonas: [],
      cidadaos: 0,
      fantoches: [],
      npcs: [],
    };
  const es = new Uint8Array(W * 2 * H * 2),
    M = { W, H, es },
    py = Array.from({ length: W }, (_, x) => rotaY(R, x)),
    dc = (x, y) => {
      let m = 99;
      for (let i = Math.max(0, x - 12); i <= Math.min(W - 1, x + 12); i++)
        m = Math.min(m, Math.hypot(i - x, py[i] - y));
      return m;
    };
  for (let y = 0; y < H; y++) {
    const a = [],
      b = [];
    for (let x = 0; x < W; x++) {
      const n = vruido(x / 15 + R.sem, y / 12),
        rio = Math.abs(x - rotaRio(R, y));
      let c = n > 0.68 ? 'c' : n < 0.2 ? 'd' : 'a',
        k = x < 2 || y < 2 || x >= W - 2 || y >= H - 2 ? 1 : 0;
      if (rio <= 5) c = 'f';
      if (rio <= 3) {
        c = 'j';
        k = 1;
      }
      if (Math.abs(y - py[x]) <= 2) {
        if (rio <= 5) c = 'u';
        k = 0;
      }
      a.push(c);
      b.push(k);
    }
    P0.push(a);
    bl.push(b);
  }
  for (let x = 0; x < W - 1; x++)
    estLinha(M, x * T + 16, py[x] * T + 16, (x + 1) * T + 16, py[x + 1] * T + 16, 2.3, ESTRADAS.terra_pedra.i + 1);
  for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) if (P0[y >> 1][x >> 1] === 'u') es[y * W * 2 + x] = 0;
  const poe = (s, x, y, o = {}) => {
    const S = objSrc(s);
    if (!S) return null;
    const w = S.r[2],
      h = S.r[3],
      by = (y + 1) * T - 2,
      q = { s, x: Math.round(x * T + 16 - w / 2), y: by - h, by };
    if (o.sc) q.sc = o.sc;
    if (o.fl) q.fl = 1;
    if (h > 90) q.occ = 1;
    d.objs.push(q);
    const bw = o.bw ?? 1;
    for (let i = 0; i < bw; i++) {
      const X = x - (bw >> 1) + i;
      if (bl[y] && bl[y][X] != null) bl[y][X] = 1;
    }
    for (let j = 1; j < (o.bh || 1); j++)
      for (let i = 0; i < bw; i++) {
        const X = x - (bw >> 1) + i;
        if (bl[y - j] && bl[y - j][X] != null) bl[y - j][X] = 1;
      }
    return q;
  };
  const livre = [],
    reserva = (x, y, q) => livre.push([x, y, q]),
    perto = (x, y) => livre.some(([a, b, q]) => Math.abs(a - x) <= q && Math.abs(b - y) <= q),
    my = py[ROT_MX];
  /* parada no meio do caminho */
  const cy = my > 44 ? my - 9 : my + 11;
  reserva(ROT_MX, cy, 11);
  poe('x:cabana_troncos', ROT_MX - 4, cy, { bw: 6, bh: 2 });
  poe('x:fogueira', ROT_MX + 3, cy + 2);
  d.chamas.push({ x: (ROT_MX + 3) * T + 16, y: (cy + 2) * T + 18, s: 0.9 });
  d.luzes.push({ x: (ROT_MX + 3) * T + 16, y: (cy + 2) * T, r: 230, c: [255, 190, 110], f: 1 });
  poe('x:mesa_bancos', ROT_MX + 7, cy + 1, { bw: 3 });
  poe('x:carroca_feno', ROT_MX + 8, cy - 3, { bw: 3 });
  poe('x:poco_coberto', ROT_MX + 1, cy - 4, { bw: 2 });
  poe('x:barris_pilha', ROT_MX - 8, cy + 1, { bw: 2 });
  for (let y = Math.min(cy, my); y <= Math.max(cy, my); y++)
    for (const x of [ROT_MX, ROT_MX + 1])
      estLinha(M, x * T, y * T + 16, x * T + 20, y * T + 16, 1.4, ESTRADAS.trilha.i + 1);
  const N = (id2, n, r2, x, y, o) => d.npcs.push({ id: id + '_' + id2, n, r: r2, x, y, dir: 0, ...o });
  const EST = { r_ap: ['Dona Rosalva', 'Batista'], r_pn: ['Seu Anselmo', 'Jacinta'], r_na: ['Tia Celeste', 'Noé'] }[id];
  N('loja', EST[0], 'Parada da estrada', ROT_MX - 1, cy + 2, {
    fn: 'loja',
    shop: 'suprimentos',
    look: { cls: 'sacerdotisa', of: 'sac_novica' },
  });
  N('dica', EST[1], 'Viajante', ROT_MX + 5, cy + 3, {
    fn: 'dica',
    look: { cls: 'monge', of: 'mon_andarilho', beard: id !== 'r_pn' },
  });
  /* torres de guarda, placas e luzes */
  for (const [k, x] of [
    ['g1', 92],
    ['g2', 338],
  ]) {
    const y = py[x],
      s = y > 42 ? -7 : 9;
    reserva(x, y + s, 5);
    poe('x:torre_vigia', x, y + s, { bw: 4, bh: 2 });
    poe('x:estandarte', x + 4, y + s);
    N(k, k === 'g1' ? 'Sentinela Rui' : 'Sentinela Alba', 'Guarda da estrada', x + 2, y + (s < 0 ? -3 : 3), {
      fn: 'fala',
      look: { cls: 'guardiao', of: 'gua_vigia', ...(k === 'g2' ? { bt: 'female' } : {}) },
      fala: [
        'A estrada é segura. O mato, nem tanto.',
        'Vi pegadas saindo do caminho. Alguém escondeu alguma coisa por aí.',
        'Dizem que existe uma gruta perto daqui. Eu não vou lá nem a pau.',
        'Se cansar, tem uma parada no meio do caminho.',
      ],
    });
  }
  for (const x of [9, W - 10]) {
    const y = py[x] - 4;
    poe('x:placa', x, y);
    reserva(x, y, 3);
  }
  for (let x = 22; x < W - 16; x += 24) {
    if (Math.abs(x - rotaRio(R, py[x])) < 9) continue;
    const y = py[x] + ((x / 24) & 1 ? 4 : -4);
    if (poe('x:poste_madeira', x, y)) reserva(x, y, 1);
  }
  /* lugares escondidos: longe da estrada, espalhados */
  const esc = [];
  for (let t = 0; t < 4000 && esc.length < 7; t++) {
    const x = 16 + Math.floor(r() * (W - 32)),
      y = 7 + Math.floor(r() * (H - 13));
    if (
      dc(x, y) < 15 ||
      Math.abs(x - rotaRio(R, y)) < 9 ||
      Math.abs(x - ROT_MX) < 24 ||
      esc.some(q => Math.abs(q[0] - x) < 40)
    )
      continue;
    esc.push([x, y]);
  }
  esc.sort((a, b) => dc(b[0], b[1]) - dc(a[0], a[1]));
  const [gx, gy] = esc[0];
  reserva(gx, gy, 6);
  poe('x:escada_porao', gx, gy, { bw: 2 });
  for (const [x, y, s] of [
    [-3, 0, 'mboulder0'],
    [3, 0, 'boulder0'],
    [-2, -2, 'boulder0'],
    [2, -2, 'mboulder0'],
    [0, -3, 'mboulder0'],
  ])
    poe(s, gx + x, gy + y, { bw: 2, sc: 1.15 });
  poe('x:tocha_chao', gx - 2, gy + 2);
  poe('x:ossada_grande', gx + 4, gy + 3);
  d.coleta.push({ k: 'gruta', x: gx, y: gy, id: id + 'g', lb: 'Gruta escondida' });
  esc.slice(1).forEach(([x, y], i) => {
    reserva(x, y, 3);
    poe('chest21', x, y, { bw: 2 });
    if (i % 3 === 0) {
      poe('x:muro_ruina', x, y - 3, { bw: 5 });
      poe('x:coluna_quebrada', x + 4, y);
    }
    if (i % 3 === 1) {
      poe('x:esqueleto_sentado', x - 3, y);
      poe('x:tronco_caido', x + 1, y + 3, { bw: 3 });
    }
    if (i % 3 === 2) {
      poe('x:cogumelo_gigante', x - 3, y - 1);
      poe('x:pedra_runica', x + 3, y - 1);
    }
    d.coleta.push({ k: 'bau', x, y, id: id + i, lb: 'Baú escondido' });
  });
  for (const [k, n] of [
    ['erva', 11],
    ['min', 7],
  ])
    for (let i = 0, t = 0; i < n && t < 900; t++) {
      const x = 12 + Math.floor(r() * (W - 24)),
        y = 6 + Math.floor(r() * (H - 12)),
        q = dc(x, y);
      if (q < 5 || q > 20 || bl[y][x] || perto(x, y) || Math.abs(x - rotaRio(R, y)) < 7) continue;
      if (k === 'min') poe('rcluster0', x, y - 1) || poe('boulder0', x, y - 1);
      d.coleta.push({ k, x, y });
      reserva(x, y, 2);
      i++;
    }
  /* mata: clareiras perto da estrada, fechada longe dela */
  const MATO = [
    'bush2',
    'bush5',
    'flowering1',
    'flowering4',
    'mixed2',
    'mixed3',
    'tgrass0',
    'tgrass1',
    'x:ch_folhas_verdes',
    'x:ch_pedrinhas',
  ];
  for (let y = 3; y < H - 1; y += 3)
    for (let x = 2; x < W - 1; x += 3) {
      const X = Math.min(W - 1, x + Math.floor(r() * 3)),
        Y = Math.min(H - 1, y + Math.floor(r() * 3)),
        q = dc(X, Y),
        bd = X < 6 || Y < 6 || X > W - 7 || Y > H - 5;
      if (q < 4.5 || Math.abs(X - rotaRio(R, Y)) < 6 || perto(X, Y) || (bl[Y][X] && !bd)) continue;
      const den = vruido(X / 11 + 40, Y / 9 + R.sem),
        k = r();
      if (bd ? k < 0.92 : q < 8 ? k < 0.2 : k < (den > 0.46 ? 0.72 : 0.26)) {
        const s = R.arv[Math.floor(r() * R.arv.length)];
        poe(s, X, Y, { fl: r() < 0.5 ? 1 : 0, sc: +(0.85 + r() * 0.35).toFixed(2) });
      } else if (k > 0.62) {
        const s = MATO[Math.floor(r() * MATO.length)];
        poe(s, X, Y, { bw: 0 });
      }
    }
  /* tudo o que está escondido precisa ter caminho: se fechou, abre uma trilha */
  for (const n of d.coleta) {
    for (let g = 0; g < 2; g++) {
      const v = new Uint8Array(W * H),
        f = [[n.x, n.y + 1]];
      bl[n.y + 1][n.x] = 0;
      v[(n.y + 1) * W + n.x] = 1;
      let ok = 0;
      for (let i = 0; i < f.length && !ok; i++) {
        const [x, y] = f[i];
        if (Math.abs(y - py[x]) <= 1) {
          ok = 1;
          break;
        }
        for (const [a, b] of D4) {
          const X = x + a,
            Y = y + b,
            k = Y * W + X;
          if (X < 2 || Y < 2 || X >= W - 2 || Y >= H - 2 || v[k] || bl[Y][X]) continue;
          v[k] = 1;
          f.push([X, Y]);
        }
      }
      if (ok) break;
      const s = Math.sign(py[n.x] - n.y) || 1,
        fora = new Set();
      for (let y = n.y + 1; y !== py[n.x]; y += s)
        for (const x of [n.x, n.x + 1]) {
          bl[y][x] = 0;
          fora.add(x + ',' + y);
        }
      d.objs = d.objs.filter(o => {
        const S = objSrc(o.s);
        return !fora.has(Math.floor((o.x + S.r[2] / 2) / T) + ',' + Math.floor((o.by - 4) / T));
      });
    }
  }
  d.piso = P0.map(l => l.join(''));
  d.bloqueio = bl.map(l => l.join(''));
  d.estrada = estEnc(es, W, H);
  d.inicio = [6, py[6]];
  ROTC[id] = JSON.stringify(d);
  return JSON.parse(ROTC[id]);
}
{
  const g0 = getCity;
  $set_getCity(function (id) {
    if (!ROTAS[id]) return g0(id);
    const ov = cityOverrides()[id];
    return ov ? unzipObjs(JSON.parse(JSON.stringify(ov))) : rotaDef(id);
  });
  const c0 = cityIds;
  $set_cityIds(function () {
    return c0().filter(i => !ROTAS[i]);
  });
  /* baús, gruta e saídas de cidade */
  const b0 = buildCityMap;
  $set_buildCityMap(function (def) {
    const M = b0(def);
    if (ROTAS[def.id]) {
      M.rota = ROTAS[def.id];
      return M;
    }
    const S = SAIDAS[def.id];
    if (S && !M.inside)
      M.saidas = S.map(([r, l, x, y]) => {
        const q = (def.saidas || {})[r];
        if (q) [x, y] = q;
        let f = [x, y];
        const ok = (a, b) => a > 0 && b > 0 && a < M.W && b < M.H && !M.blk[b * M.W + a] && !M.auto[b * M.W + a];
        if (!ok(x, y))
          busca: for (let k = 1; k < 14; k++)
            for (let j = -k; j <= k; j++)
              for (let i = -k; i <= k; i++)
                if (ok(x + i, y + j)) {
                  f = [x + i, y + j];
                  break busca;
                }
        return { r, l, x: f[0], y: f[1], n: ROTAS[r].nome, p: getCityNome(l === 'a' ? ROTAS[r].b : ROTAS[r].a) };
      });
    return M;
  });
  /* na estrada a cidade guardada continua sendo a de onde a pessoa saiu */
  const e0 = enterCity;
  $set_enterCity(async function (at, id) {
    const v = CH && CH.city;
    const p = e0(at, id);
    if (CH && ROTAS[CH.city]) CH.city = ROTAS[v] || !v ? CIDADE_INICIAL : v;
    ROT.t = now;
    ROT.mon = 0;
    return p;
  });
  const l0 = monLevel;
  $set_monLevel(function () {
    return RUN ? l0() : Math.max(1, Math.round(CH.lvl * (ROT.g ? 1.05 : 0.92 + Math.random() * 0.12)));
  });
  const o0 = objsVis;
  $set_objsVis(function (M, x0, y0, x1, y1, list) {
    o0(M, x0, y0, x1, y1, list);
    if (M.rota && ROT.car) {
      const o = ROT.car,
        b = objBox(o);
      if (b.x < x1 && b.x + b.w > x0) list.push({ k: o.by, o, b });
    }
    for (const s of M.saidas || []) {
      if (!s.o) {
        const S = objSrc('x:placa');
        s.o = { s: 'x:placa', x: s.x * T + 16 - S.r[2] / 2, y: (s.y - 1) * T - 2 - S.r[3], by: (s.y - 1) * T - 2 };
      }
      const b = objBox(s.o);
      if (b.x < x1 && b.x + b.w > x0 && b.y < y1 && b.foot > y0) list.push({ k: s.o.by, o: s.o, b });
    }
  });
  const u0 = useNode;
  $set_useNode(function (n) {
    if (n.k === 'bau') return rotaBau(n);
    if (n.k === 'gruta') return grutaEntra();
    return u0(n);
  });
}
const getCityNome = id => {
  const ov = cityOverrides()[id];
  return ((ov && ov.nome) || (CITIES[id] || {}).nome || id).replace('Nevália', 'Valdória');
};
const ROT = { t: 0, mon: 0, car: null, L: [], g: null, dica: 0 };
/* ---------- baús: cada um abre uma vez por dia por personagem (vai para o servidor junto com o personagem) ---------- */
function rotaDia() {
  const d = today();
  if (!CH.rota || CH.rota.d !== d) CH.rota = { d, b: {} };
  return CH.rota;
}
function rotaPremio(x, y, grande) {
  const L = CH.lvl,
    ouro = Math.round((4 + L * 1.1) * (grande ? 110 : 32)),
    pr = [`${fmt(ouro)} ouro`];
  CH.gold += ouro;
  sfx('tadaa');
  const mat = (k, n) => {
    CH.mats[k] = (CH.mats[k] || 0) + n;
    pr.push(`${n}× ${matNome(k, n)}`);
  };
  if (grande) {
    giveGem(2);
    pr.push('1 gema');
    mat('cristal', ri(1, 2));
  } else {
    const q = Math.random();
    if (q < 0.25) {
      giveGem(1);
      pr.push('1 gema');
    } else if (q < 0.75) mat(pick(['ferro', 'prata', 'ouro']), ri(3, 7));
    else {
      CH.ph += 3;
      CH.pm += 3;
      pr.push('3 poções de vida e 3 de mana');
    }
  }
  const X = x * T + 16,
    Y = y * T;
  for (let i = 0; i < 26; i++)
    part({
      x: X,
      y: Y,
      vx: rnd(-120, 120),
      vy: rnd(-230, -60),
      g: 420,
      life: 900,
      s0: 6,
      s1: 4,
      col: '#ffd166',
      shape: 'coin',
      blend: 'source-over',
    });
  ring(X, Y + 8, { r: 70, col: '#ffd166', life: 700, fill: 1 });
  banner(grande ? 'Tesouro da gruta!' : 'Baú aberto!', pr.join(' · '));
  log(`Você achou: ${pr.join(', ')}.`, 'y');
  salvaJa();
}
function rotaBau(n) {
  const D = rotaDia();
  if (D.b[n.id]) return log('Este baú está vazio. Ele enche de novo amanhã.', 'w');
  D.b[n.id] = 1;
  rotaAbre();
  rotaPremio(n.x, n.y);
  track('floor', 0);
  tpEv('bau', { tag: MAP.id });
}
function rotaAbre() {
  if (!naRota()) return;
  const D = rotaDia();
  let m = 0;
  for (const n of MAP.nodes)
    if (n.k === 'bau' && D.b[n.id])
      for (const o of MAP.objs)
        if (o.s === 'chest21' && Math.abs(o.x + 37 - (n.x * T + 16)) < 8 && Math.abs(o.by - ((n.y + 1) * T - 2)) < 6) {
          const S = objSrc('x:bau_aberto');
          o.s = 'x:bau_aberto';
          o.x = n.x * T + 16 - S.r[2] / 2;
          o.y = o.by - S.r[3];
          o._b = null;
          m = 1;
        }
  if (m) MAP._fx = null;
}
/* ---------- dica do viajante ---------- */
NPC_FN.dica = [
  'Dica de baú (estrada)',
  n => {
    const D = rotaDia(),
      L = MAP.nodes.filter(q => (q.k === 'bau' || q.k === 'gruta') && !D.b[q.id]);
    if (!L.length) return openWin(n.n, '<p class="say">“Você já achou tudo por aqui hoje. Volte amanhã!”</p>');
    const q = L[Math.floor(sorteio('dica', D.d, CH.id, MAP.id) * L.length)],
      dx = q.x - n.x,
      dy = q.y - rotaY(MAP.rota, q.x),
      k = getCityNome(dx < 0 ? MAP.rota.a : MAP.rota.b);
    openWin(
      n.n,
      `<p class="say">“${q.k === 'gruta' ? 'Vi uma escada descendo no meio das pedras' : 'Vi um baú no meio do mato'}. Siga a estrada na direção de ${esc(k)} por uns ${Math.round(Math.abs(dx) / 10) * 10} passos e depois entre no mato para ${dy < 0 ? 'cima' : 'baixo'}, uns ${Math.round(Math.abs(dy) / 5) * 5} passos.”</p><p class="mut">${pls(L.length, 'Falta', 'Faltam')} ${pl(L.length, 'lugar', 'lugares')} para você achar hoje nesta estrada.</p><div class="acts"><button class="sbtn" data-x>Obrigado!</button></div>`,
    );
  },
];
/* ---------- gruta: monstros, um chefe e um tesouro ---------- */
async function grutaEntra() {
  if (!naRota() || ROT.indo) return;
  ROT.indo = 1;
  try {
    const D = DUNGEONS.find(d => d.id === MAP.rota.gruta) || DUNGEONS[0],
      id = MAP.id,
      at = [P.x, P.y],
      K = [...new Set([...D.monstros, D.chefe])];
    uiCloseAll();
    await Promise.all([
      ensureSprites(K.map(k => MONSTERS[k].spr)),
      ...[D.tema, (CAV[D.id] || {}).tex]
        .filter(t => t && !A.theme[t])
        .map(t => img('assets/dungeon/' + t + '.webp?v=34').then(i => (A.theme[t] = i))),
    ]);
    if (!CH || !P || !MAP || MAP.id !== id) return;
    const M = buildDungeon({
      ...D,
      id: 'gruta_' + id,
      nome: 'Gruta escondida',
      mapa: floorInfo(D, 2 + (ROTAS[id].sem % 6)).mapa,
      cav: CAV[D.id] ? D.id : null,
      andar: 1 + (ROTAS[id].sem % 6),
      deco: null,
    });
    M.gruta = { id, at };
    $set_MAP(M);
    $set_MONS([]);
    $set_ALLY([]);
    $set_CORPSES([]);
    $set_ZONES([]);
    $set_NPCE([]);
    $set_CITIZ([]);
    FX.tele = [];
    $set_RUN(null);
    ROT.g = M.gruta;
    makePlayer(M.start);
    spawnPet();
    flash('#000', 0.8);
    const L = M.spawns.filter(q => cheb({ x: q[0], y: q[1] }, P) > 6);
    for (let i = 0; i < 12 && L.length; i++) {
      const [x, y] = L.splice(Math.floor(Math.random() * L.length), 1)[0];
      if (!blocked(x, y, null)) MONS.push(makeMon(pick(D.monstros), x, y, false));
    }
    const c = rotaDia().b[id + 'g'];
    if (!c) {
      let [x, y] = M.boss;
      if (blocked(x, y, null)) [x, y] = findFree(x, y) || [x, y];
      const b = makeMon(D.chefe, x, y, true);
      M.gruta.chefe = b;
      MONS.push(b);
    }
    $set_area('');
    uiMapChanged();
    audioScene();
    banner('Gruta escondida', c ? 'O tesouro de hoje já é seu.' : 'Um chefe guarda o tesouro no fundo.');
    sfx('door');
  } finally {
    ROT.indo = 0;
  }
}
async function grutaSai() {
  const g = ROT.g;
  if (!g || ROT.indo) return;
  ROT.indo = 1;
  try {
    flash('#000', 0.7);
    sfx('door');
    ROT.g = null;
    await enterCity([g.at[0], g.at[1]], g.id);
  } finally {
    ROT.indo = 0;
  }
}
{
  const k0 = killMon;
  $set_killMon(function (m) {
    const g = MAP && MAP.gruta;
    k0(m);
    if (g && g.chefe === m) {
      rotaDia().b[g.id + 'g'] = 1;
      rotaPremio(m.x, m.y, 1);
      tpEv('gruta', { tag: g.id });
      audioScene();
    }
  });
}
/* ---------- viagem: chegar na borda ---------- */
async function rotaVai(r, lado) {
  const R = ROTAS[r],
    x = lado === 'a' ? 7 : ROT_W - 8;
  flash('#000', 0.6);
  await enterCity([x, rotaY(R, x)], r);
  if (!CH || !MAP || MAP.id !== r) return; // voltou aos personagens no meio do caminho
  banner(R.nome, `Siga a estrada até ${getCityNome(lado === 'a' ? R.b : R.a)}`);
  if (!CH.set.rotaDica) {
    CH.set.rotaDica = 1;
    log('A estrada é longa. Saia do caminho para achar monstros, baús escondidos e uma gruta.', 'b');
  }
}
async function rotaChega(lado) {
  const R = MAP.rota,
    id = MAP.id,
    c = lado === 'a' ? R.a : R.b,
    def = getCity(c);
  if (CH.lvl < (def.nivel || 1) && !(ACCT && ACCT.adm)) {
    if (now - (ROT.av || -1e9) > 5000) {
      ROT.av = now;
      log(`Os guardas só deixam entrar em ${def.nome} a partir do nível ${fmt(def.nivel)}.`, 'r');
    }
    return;
  }
  const S = buildCityMap(def).saidas.find(s => s.r === id);
  flash('#000', 0.6);
  CH.city = c;
  await enterCity(S ? [S.x + (S.x < 120 ? 4 : -4), S.y] : null, c);
  banner(def.nome, 'Você chegou a pé');
  tpEv('viagem', { c, tag: c });
  sfx('bell');
}
/* ---------- carroça e guardas: posição sai do relógio do servidor ---------- */
const CARRO_MS = 300,
  CARRO_P = 25000;
function carroOnde(t) {
  const n = ROT_W - 14,
    ida = n * CARRO_MS,
    ciclo = 2 * (ida + CARRO_P),
    k = ((t % ciclo) + ciclo) % ciclo,
    v = k >= ida + CARRO_P,
    q = Math.min(n, (v ? k - ida - CARRO_P : k) / CARRO_MS);
  return { x: v ? ROT_W - 7 - q : 7 + q, v, anda: q < n };
}
function rotaGente() {
  const R = MAP.rota;
  if (ROT.m !== MAP) {
    ROT.m = MAP;
    ROT.L = [];
    rotaAbre();
    const G = (cls, of, o = {}) => npcSprite({ id: 'rota' + of, look: { cls, of, ...o } });
    ROT.rena = null;
    ensureSprites(['m3:pet_rena']).then(() => {
      if (ROT.m === MAP) {
        ROT.rena = ent({
          kind: 'c',
          rt: 1,
          x: 7,
          y: rotaY(R, 7),
          spr: spr('m3:pet_rena'),
          scale: 1.75,
          lastStep: Infinity,
          roam: [0, 0, 0, 0],
        });
        CITIZ.push(ROT.rena);
      }
    });
    ROT.car = { s: 'x:carruagem', x: 0, y: 0, by: 0 };
    ROT.G = [
      [40, 95],
      [150, 205],
      [225, 290],
      [345, 410],
    ].map(([a, b], i) => {
      const e = ent({
        kind: 'c',
        rt: 1,
        x: a,
        y: rotaY(R, a),
        spr: G('guardiao', i % 2 ? 'gua_vigia' : 'gua_imperial', i === 2 ? { bt: 'female' } : {}),
        lastStep: Infinity,
        roam: [0, 0, 0, 0],
        a,
        b,
        i,
      });
      CITIZ.push(e);
      return e;
    });
  }
  const t = RELOGIO.agora() + R.sem * 7e4,
    c = carroOnde(t),
    s = c.v ? -1 : 1,
    yy = x => {
      const a = Math.floor(x),
        f = x - a;
      return rotaY(R, a) * (1 - f) + rotaY(R, Math.min(ROT_W - 1, a + 1)) * f;
    },
    S = objSrc('x:carruagem'),
    cx = c.x - s * 2.6;
  ROT.cx = cx;
  ROT.cy = yy(cx);
  const by = ROT.cy * T + 30 + (c.anda ? Math.sin(now / 90) * 0.8 : 0);
  Object.assign(ROT.car, { fl: c.v ? 1 : 0, x: Math.round(cx * T + 16 - S.r[2] / 2), y: by - S.r[3], by, _b: null });
  const anda = (e, x, y, ms) => {
    if (e.moving && now - e.mt >= e.dur) e.moving = false;
    if ((e.x === x && e.y === y) || e.moving) return;
    if (cheb(e, { x, y }) <= 2) move(e, x, y, ms);
    else {
      e.x = e.fx = x;
      e.y = e.fy = y;
      e.moving = false;
    }
  };
  if (ROT.rena) {
    anda(ROT.rena, Math.round(c.x), Math.round(yy(c.x)), CARRO_MS);
    if (!ROT.rena.moving) ROT.rena.dir = c.v ? 2 : 3;
  }
  if (c.anda && Math.random() < 0.12 && Math.abs(cx - P.x) < 20)
    part({
      x: cx * T + 16 - s * 40,
      y: by - 4,
      vx: -s * 20,
      vy: -12,
      life: 700,
      s0: 5,
      s1: 12,
      col: 'rgba(190,160,120,.35)',
      blend: 'source-over',
    });
  for (const e of ROT.G) {
    const n = e.b - e.a,
      k = Math.floor((t / 620 + e.i * 40) % (2 * n)),
      x = e.a + (k < n ? k : 2 * n - k);
    anda(e, x, rotaY(R, x) + (e.i % 2 ? 1 : -1), 600);
    if (!e.fala_ && cheb(e, P) < 6 && Math.random() < 0.0015)
      bolhaNpc(
        e,
        pick([
          'Boa viagem!',
          'Fique na estrada, viajante.',
          'Tudo calmo por aqui.',
          'Viu algum lobo por aí?',
          'Falta pouco para a próxima cidade!',
        ]),
      );
  }
}
/* ---------- emboscada (v127): em 6 de cada 10 viagens a pé, um bando fecha a estrada num ponto qualquer ---------- */
function emboscada() {
  const R = MAP.rota;
  if (!ROT.emb || ROT.emb.id !== MAP.id || ROT.emb.t0 !== ROT.t)
    ROT.emb = { id: MAP.id, t0: ROT.t, t: now + rnd(12000, 34000), vai: Math.random() < 0.6 };
  const E = ROT.emb;
  if (!E.vai || E.feito || now < E.t || !ROT.ok || P.dead) return;
  /* só com o herói na estrada mesmo, longe da parada e das pontas */
  if (Math.abs(P.y - rotaY(R, P.x)) > 3 || Math.abs(P.x - ROT_MX) < 24 || P.x < 14 || P.x > MAP.W - 15) return;
  const L = [];
  for (let k = 0; k < 40 && L.length < 6; k++) {
    const a = Math.random() * TAU,
      q = rnd(5, 8),
      x = Math.round(P.x + Math.cos(a) * q * 1.2),
      y = Math.round(P.y + Math.sin(a) * q * 0.7);
    if (blocked(x, y, null) || L.some(p => p[0] === x && p[1] === y)) continue;
    L.push([x, y]);
  }
  if (L.length < 4) return;
  E.feito = 1;
  L.forEach(([x, y], i) => {
    const m = makeMon(pick(R.mons), x, y, false);
    m.emb = 1;
    if (!i) {
      /* o cabeça do bando: maior, aguenta mais e carrega mais ouro */
      m.mhp = m.hp = m.mhp * 3;
      m.atk *= 1.3;
      m.gold *= 3;
      m.scale = (m.scale || 1) * 1.25;
      m.aura = '#ff6a3a';
      m.M = { ...m.M, n: 'Cabeça do bando' };
    }
    MONS.push(m);
  });
  banner('Emboscada!', 'Um bando fechou a estrada');
  log('Emboscada! Um bando saiu do mato e cercou você na estrada.', 'r');
  sfx('boss');
}
/* ---------- monstros soltos fora da estrada ---------- */
function rotaMons() {
  if (now - ROT.mon < 450) return;
  ROT.mon = now;
  const R = MAP.rota,
    W = MAP.W;
  if (!ROT.sp || ROT.sp !== MAP.id) {
    ROT.sp = MAP.id;
    ROT.ok = 0;
    ensureSprites(R.mons.map(k => MONSTERS[k].spr)).then(() => (ROT.ok = 1));
  }
  const cy = rotaY(R, ROT_MX),
    py = cy > 44 ? cy - 7 : cy + 12;
  $set_MONS(
    MONS.filter(m => m.dummy || (cheb(m, P) <= 30 && !(Math.abs(m.x - ROT_MX) < 11 && Math.abs(m.y - py) < 7))),
  ); // na parada ninguém é atacado
  if (!ROT.ok || MONS.length >= 8 || P.dead || now - ROT.t < 2500) return;
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * TAU,
      q = rnd(10, 17),
      x = Math.round(P.x + Math.cos(a) * q * 1.3),
      y = Math.round(P.y + Math.sin(a) * q * 0.8);
    if (
      x < 6 ||
      y < 5 ||
      x > W - 7 ||
      y > MAP.H - 5 ||
      Math.abs(y - rotaY(R, x)) < 6 ||
      (Math.abs(x - ROT_MX) < 18 && Math.abs(y - rotaY(R, ROT_MX)) < 20) ||
      blocked(x, y, null)
    )
      continue;
    MONS.push(makeMon(pick(R.mons), x, y, false));
    return;
  }
}
{
  const u0 = updCitizens;
  $set_updCitizens(function () {
    u0();
    if (!P || !CH || !MAP || SCREEN !== 'game') return;
    if (MAP.gruta) {
      if (!P.dead && MAP.exit && P.x === MAP.exit[0] && P.y === MAP.exit[1] && now - P.inT0 > 1500) grutaSai();
      P.inT0 = P.inT0 || now;
      return;
    }
    if (ROT.g && !ROT.indo) ROT.g = null;
    if (naRota()) {
      if (CE.on) return;
      rotaGente();
      rotaMons();
      emboscada();
      for (const n of MAP.nodes)
        if (n.lb)
          n.lbl = cheb(n, P) <= 7 ? (rotaDia().b[n.id] && n.k === 'bau' ? 'Vazio até amanhã' : n.lb) : undefined;
      if (!ROT.indo && !P.dead && now - ROT.t > 1200 && (P.x <= 4 || P.x >= MAP.W - 5)) {
        ROT.indo = 1;
        rotaChega(P.x <= 4 ? 'a' : 'b')
          .catch(console.error)
          .finally(() => (ROT.indo = 0));
      }
      return;
    }
    ROT.m = null;
    if (MAP.saidas && !CE.on && !ROT.indo && !P.dead && now - ROT.t > 1200) {
      const s = MAP.saidas.find(s => cheb(s, P) <= 1);
      if (s && ROT.sai !== s) {
        ROT.sai = s;
        ROT.indo = 1;
        rotaVai(s.r, s.l)
          .catch(console.error)
          .finally(() => (ROT.indo = 0));
      } else if (!s) ROT.sai = null;
    }
  });
  /* placas das saídas e nome dos baús, por cima de tudo */
  const d0 = drawBubbles;
  $set_drawBubbles(function (c) {
    d0(c);
    for (const s of MAP.saidas || []) {
      const x = s.x * T + 16,
        y = s.y * T;
      if (x < camX - 90 || x > camX + vw + 90 || y < camY - 60 || y > camY + vh + 60) continue;
      const k = 0.5 + 0.5 * Math.sin(now / 420);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.25 + 0.3 * k;
      c.drawImage(glowTex('#ffd98a'), x - 44, y - 6, 88, 44);
      c.restore();
      label(s.n, x, y - 74, '#f2d488');
      label('até ' + s.p, x, y - 62, '#e6dcc2', 'italic 700 8px "Nunito Sans", sans-serif');
    }
  });
}
/* na gruta não existem andares nem modo Idle: o painel da dungeon some */
{
  const u0 = uiMapChanged;
  $set_uiMapChanged(function (...a) {
    const r = u0(...a);
    if (MAP && MAP.gruta) {
      $('runBox').hidden = true;
      if (!P.dead) log('Para sair, volte ao círculo de luz da entrada.', 'b');
    }
    return r;
  });
  const z0 = zoneName;
  $set_zoneName(function () {
    return MAP && MAP.gruta ? ['Gruta escondida', ROTAS[MAP.gruta.id].nome, 'ore'] : z0();
  });
}
/* o ADM muda a saída de lugar na aba Portais do editor */
{
  const c0 = cityFromMap;
  $set_cityFromMap(function (M) {
    const d = c0(M);
    if (M.rota) {
      d.rota = 1;
      d.objs = d.objs.map(o => (o.s === 'x:bau_aberto' ? { ...o, s: 'chest21' } : o));
      d.coleta = d.coleta.map(({ lbl, ...n }) => n);
    }
    return d;
  });
}
export { ROTAS };
