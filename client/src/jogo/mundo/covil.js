/* =====================================================================
   COVIL DOS UIVOS — caverna de caça de Valdória, com 3 andares.
   Entra pela escada no meio da neve, desce e sobe andando. Cada monstro
   tem o seu canto e volta para ele depois de um tempo. No fundo há um
   altar que se abre com 5 pedaços de chave e chama a chefe.
   Sozinho a caverna é só sua; em grupo, todos lutam no mesmo lugar.
   ===================================================================== */
import { colheOn } from '../../rede/colheita.js';
import { T, cheb, pl, pls } from '../../core/util.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { atkRef, monStats } from '../../regras/atributos.js';
import { P, RUN, MAP, MONS, $set_MONS, now, A } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { flash, shake } from '../../motor/efeitos/particulas.js';
import { useNode, $set_useNode } from '../../motor/controles.js';
import { objSrc } from '../../motor/desenho/objetos.js';
import { blocked } from './mapas.js';
import { getCity, $set_getCity } from './cidades.js';
import { startRun, loadFloor, $set_loadFloor, leaveRun, $set_leaveRun, enterCity } from './viagem.js';
import { mapaProprio } from '../../dados/dungeons/cavernas.js';
import { makeMon, spawnBoss } from '../combate/monstros.js';
import { killMon, $set_killMon, playerDie, $set_playerDie } from '../combate/dano.js';
import { giveGem } from '../heroi/saque.js';
import { openWin, log, banner, uiCloseAll } from '../../interface/base.js';
import { OL } from '../../rede/online.js';
import { GDG, gGuest, gSend } from '../../rede/dungeon-grupo.js';

const ONDE = [198, 102],
  CIDADE = 'nevalia',
  RENDE = 0.1, // aqui não é lugar de subir de nível: 10% da experiência e do ouro (o servidor usa o mesmo número)
  PEDACOS = 5,
  VOLTA = 10000,
  MAX = 18;
const ANDARES = [
  { nome: 'Boca da Toca', forca: 1.25, monstros: ['morcego', 'ratazana', 'lobo_cinza', 'lobo_branco'], t: [46, 32, 8] },
  {
    nome: 'Galeria dos Ossos',
    forca: 1.9,
    monstros: ['lobo_cinza', 'lobo', 'esqueleto_gelo', 'lobo_branco', 'uivador'],
    t: [54, 38, 10],
  },
  {
    nome: 'Salão do Uivo',
    forca: 2.8,
    monstros: ['lobo', 'esqueleto_gelo', 'elemental_gelo', 'lobo_sombrio', 'uivador', 'urso_ancestral'],
    t: [60, 42, 11],
  },
];
let DEF = null;
function defCovil() {
  if (DEF) return DEF;
  const andares = ANDARES.map((a, i) => ({
    nome: a.nome,
    forca: a.forca,
    kills: 1e9,
    monstros: a.monstros,
    mapa: mapaProprio('covil:' + i, ...a.t, 'uivos'),
  }));
  return (DEF = {
    id: 'caca',
    caca: 1,
    cav: 'uivos',
    nome: 'Covil dos Uivos',
    nivel: 1,
    tema: 'gelo',
    mapa: andares[0].mapa,
    monstros: ANDARES.flatMap(a => a.monstros),
    chefe: 'lobo_alfa',
    maxMonstros: 0,
    evento: { escala: true },
    andares,
    mobs: {
      lobo_alfa: {
        n: 'Matriarca dos Uivos',
        scale: 2,
        tint: '#9fe4ff',
        boss: [
          { k: 'ring', every: 5200, rad: 3.2, mult: 1.9 },
          { k: 'circle', every: 3900, rad: 1.8, mult: 1.6 },
          { k: 'summon', every: 13000, n: 3 },
        ],
      },
    },
    hud: () => [
      RUN.bossAlive
        ? 'Derrote a Matriarca!'
        : `Chave ${Math.min(PEDACOS, pedacos())} / ${PEDACOS} · ${RUN.floor < 3 ? 'desça pela escada' : 'use no altar'}`,
      RUN.bossAlive ? 100 : (100 * Math.min(PEDACOS, pedacos())) / PEDACOS,
    ],
  });
}
GDG.extra.caca = defCovil;
const pedacos = () => CH.mats.pedaco_chave || 0,
  noCovil = () => !!(RUN && RUN.d.caca && MAP);

/* ---------- a escada na neve ---------- */
{
  const g0 = getCity;
  $set_getCity(function (id) {
    const d = g0(id);
    if (!d || d.id !== CIDADE || d.W !== 240 || (d.coleta || []).some(n => n.k === 'caca')) return d;
    const S = objSrc('x:escada_porao');
    if (!S) return d;
    const [x, y] = ONDE,
      by = (y + 1) * T - 2,
      cx = x * T + 16,
      obj = (s, dx, dy) => {
        const r = (objSrc(s) || S).r;
        return { s, x: Math.round(cx + dx - r[2] / 2), y: Math.round(by + dy - r[3]), by: Math.round(by + dy) };
      };
    return {
      ...d,
      objs: [...d.objs, obj('x:escada_porao', 0, 0), obj('x:tocha_chao', -52, 6), obj('x:tocha_chao', 52, 6)],
      luzes: [...(d.luzes || []), { x: cx, y: y * T, r: 170, c: [150, 210, 255], f: 1 }],
      coleta: [...(d.coleta || []), { k: 'caca', x, y, lbl: 'Covil dos Uivos' }],
    };
  });
}
function openCovil() {
  openWin(
    'Covil dos Uivos',
    `<p>Uma toca funda, cheia de lobo. São <b>3 andares</b>, cada um mais forte que o anterior. Aqui quase não se ganha experiência nem ouro: o que vale é a chave e a Matriarca.</p>
    ${ANDARES.map((a, i) => `<div class="row"><div><b>Andar ${i + 1} · ${a.nome}</b><small>${['para caçar tranquilo', 'já machuca', 'melhor levar companhia'][i]}</small></div></div>`).join('')}
    <p class="mut">Os monstros soltam pedaços de chave. Com ${PEDACOS} você acorda a Matriarca no altar do último andar. Você tem ${pedacos()}. Se cair sozinho, volta para a cidade e desce tudo de novo.</p>
    <div class="acts"><button class="gbtn" id="cvY">Descer</button><button class="sbtn" data-x>Agora não</button></div>`,
    {
      after: b =>
        (b.querySelector('#cvY').onclick = () => {
          uiCloseAll();
          startRun(defCovil(), 1, 'manual');
        }),
    },
  );
}

/* ---------- monta o andar ---------- */
function monta() {
  const M = MAP;
  delete CH.dung.caca; // não conta como dungeon no perfil nem no ranking
  M.nodes = [];
  M.cantos = M.spawns.map(([x, y], i) => ({
    x,
    y,
    k: RUN.fi.monstros[(i * 7 + (i >> 2)) % RUN.fi.monstros.length],
    t: 0,
  }));
  const [x, y] = M.boss;
  if (RUN.floor < ANDARES.length) {
    const r = A.extra.escada;
    M.stairs = [x, y];
    M.objs.push({ s: 'x:escada', x: x * T + 16 - r[2] / 2, y: (y + 1) * T - 4 - r[3], by: y * T + 2 });
    M.lights.push({ x: x * T + 16, y: y * T, r: 130, c: [160, 215, 255], f: 1 });
    M.nodes.push({ k: 'desce', x, y, lbl: 'Descer' });
  } else {
    const s = 'x:altar_sombrio',
      r = (objSrc(s) || objSrc('x:escada')).r;
    M.objs.push({ s, x: x * T + 16 - r[2] / 2, y: (y + 1) * T - 2 - r[3], by: (y + 1) * T - 2 });
    M.blk[y * M.W + x] = 1;
    M.nodes.push({ k: 'altar', x, y, lbl: 'Altar do Uivo' });
    M.boss = [x, y + 2];
  }
  if (M.exit) M.nodes.push({ k: 'sobe', x: M.exit[0], y: M.exit[1], lbl: RUN.floor > 1 ? 'Subir' : 'Sair da toca' });
}
{
  const l0 = loadFloor;
  $set_loadFloor(function () {
    l0();
    if (noCovil()) monta();
  });
}
function muda(f) {
  RUN.floor = f;
  RUN.kills = 0;
  flash('#000000', 0.7);
  loadFloor();
  sfx('door');
  banner(RUN.fi.nome, `Andar ${f} de ${ANDARES.length}`);
}
function desce() {
  if (gGuest()) return log('Quem abriu a toca é que escolhe a hora de descer.', 'w');
  if (RUN.floor < ANDARES.length) muda(RUN.floor + 1);
}
/* ---------- cada monstro no seu canto ---------- */
setInterval(() => {
  if (!noCovil() || !MAP.cantos || !P) return;
  if (MAP.stairs && !P.moving && !P.dead && P.x === MAP.stairs[0] && P.y === MAP.stairs[1] && !gGuest()) return desce();
  if (gGuest()) return;
  const gente = [P, ...(OL.dg ? OL.rp.values() : [])],
    dist = q => Math.min(...gente.map(e => cheb(e, q)));
  /* longe de todos e inteiro: sai da conta e volta quando alguém chegar perto */
  const longe = MONS.filter(m => m.canto && m.hp >= m.mhp && dist(m) > 30);
  if (longe.length) {
    for (const m of longe) m.canto.m = null;
    $set_MONS(MONS.filter(m => !longe.includes(m)));
  }
  let n = MONS.length;
  const livres = MAP.cantos
    .filter(c => !(c.m && c.m.hp > 0) && now >= c.t)
    .map(c => [dist(c), c])
    .filter(([d]) => d >= 5 && d <= 22)
    .sort((a, b) => a[0] - b[0]);
  for (const [, c] of livres) {
    if (n >= MAX) break;
    if (blocked(c.x, c.y, null)) continue;
    const m = makeMon(c.k, c.x, c.y, false);
    m.canto = c;
    c.m = m;
    MONS.push(m);
    n++;
  }
}, 400);
{
  const k0 = killMon;
  $set_killMon(function (m) {
    const covil = noCovil() && !m.ah;
    if (covil && !m.rendeu) {
      m.rendeu = 1;
      m.xp *= RENDE;
      m.gold *= RENDE;
    }
    const r = k0(m);
    if (!covil || MONS.includes(m)) return r;
    if (m.canto) {
      m.canto.m = null;
      m.canto.t = now + VOLTA;
    }
    if (m.boss) {
      banner('O uivo parou', 'A Matriarca caiu');
      sfx('tadaa');
      if (!colheOn()) {
        giveGem(2, 1);
        giveGem(2, 1);
      }
      saveAcct();
    } else if (!colheOn() && Math.random() < 0.02 + 0.01 * RUN.floor) {
      CH.mats.pedaco_chave = pedacos() + 1;
      log(`Pedaço da Chave do Covil (${pedacos()} de ${PEDACOS}).`, 'y');
      sfx('loot');
    }
    return r;
  });
}
/* ---------- altar ---------- */
/* quanto o herói passa do esperado para o nível dele (1 = equipamento comum) */
const poder = () => Math.max(1, Math.min(8, (atkRef() * 8) / Math.max(1, monStats('lobo', CH.lvl).mhp)));
/* a Matriarca tem uma vez e meia a força de um chefe à altura de quem a acordou */
function acorda(nome, deQuem = 1) {
  if (RUN.bossAlive) return;
  shake(10);
  sfx('wolf');
  if (nome) log(`${nome} usou a chave no altar.`, 'b');
  const antes = RUN.fi.forca;
  RUN.fi.forca = 1.5 * Math.max(poder(), Math.min(8, +deQuem || 1));
  try {
    spawnBoss();
  } finally {
    RUN.fi.forca = antes;
  }
}
GDG.chave = acorda;
function altar() {
  if (RUN.bossAlive) return log('A Matriarca já está acordada.', 'w');
  if (pedacos() < PEDACOS)
    return log(
      `O altar tem o encaixe de uma chave. ${pls(PEDACOS - pedacos(), 'Falta', 'Faltam')} ${pl(PEDACOS - pedacos(), 'pedaço', 'pedaços')}.`,
      'w',
    );
  CH.mats.pedaco_chave -= PEDACOS;
  if (gGuest()) gSend({ k: 'chave', p: Math.round(poder() * 100) / 100 }, OL.dg.host);
  else acorda();
  saveAcct();
}
{
  const u0 = useNode;
  $set_useNode(function (n) {
    if (n.k === 'caca') return openCovil();
    if (noCovil()) {
      if (n.k === 'desce') return desce();
      if (n.k === 'altar') return altar();
      if (n.k === 'sobe') return sobe();
    }
    return u0(n);
  });
}
/* ---------- subir, sair e cair ---------- */
function sai() {
  log('Você saiu do Covil dos Uivos.', 'y');
  enterCity([ONDE[0], ONDE[1] + 2], CIDADE);
}
function sobe() {
  if (gGuest() || RUN.floor === 1) return sai();
  muda(RUN.floor - 1);
}
{
  const l0 = leaveRun;
  $set_leaveRun(function () {
    if (!noCovil()) return l0();
    if (P && !P.dead && MAP.exit && P.x === MAP.exit[0] && P.y === MAP.exit[1]) return sobe();
    return sai();
  });
  const d0 = playerDie;
  $set_playerDie(function (m) {
    const run = RUN;
    d0(m);
    if (run && run.d.caca && !OL.dg)
      setTimeout(() => {
        if (RUN === run) sai();
      }, 2500);
  });
}
