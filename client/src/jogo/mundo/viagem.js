import '../dungeon/minas.js'; // ordem de carga
import { fmt, ri, esc, pl } from '../../core/util.js';
import { RARITIES } from '../../dados/itens.js';
import { STATS, calcStats } from '../../regras/atributos.js';
import { CH, saveAcct, livreNv, ACCT } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { CAV } from '../../dados/dungeons/cavernas.js';
import { MONSTERS } from '../../dados/monstros.js';
import {
  $set_goal,
  P,
  RUN,
  MAP,
  $set_CITIZ,
  $set_NPCE,
  $set_ZONES,
  $set_CORPSES,
  $set_ALLY,
  $set_MONS,
  $set_MAP,
  now,
  $set_RUN,
  A,
  $set_P,
} from '../../core/estado.js';
import { audioScene, sfx } from '../../motor/audio.js';
import { img, adianta, ensureSprites } from '../../motor/carregador.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { effLook, folhaDe } from '../../motor/personagem/aparencia.js';
import { FX, flash } from '../../motor/efeitos/particulas.js';
import { getCity, npcSprite, buildCityMap } from './cidades.js';
import { AQUECE, aquecerChao, soltaChao } from '../../motor/desenho/chao.js';
import { CIDADE_INICIAL } from './valdoria-principal.js';
import { buildDungeon, isBlk, ent } from './mapas.js';
import { FLOORS_PER, maxMon, floorInfo } from '../dungeon/andares.js';
import { mineCarrega, mineSetup, mineLevel } from '../dungeon/minas.js';
import { spawnBoss, spawnMon } from '../combate/monstros.js';
import { spawnPet } from '../pets/aliados.js';
import { spawnDummies } from '../combate/fantoches.js';
import { entrada } from './entradas.js';
import { farmSpawn } from '../profissoes/animais.js';
import { storyEvent } from '../heroi/historia.js';
import { $set_area } from '../../motor/desenho/quadro.js';
import { log, banner, uiLoading, uiCloseAll, openWin } from '../../interface/base.js';
import { uiMapChanged } from '../../interface/hud/hud.js';
import { olHello } from '../../rede/online.js';
import { chegada } from '../../motor/desenho/natureza.js';
/* ---------------- entrar na cidade / dungeon ---------------- */
function makePlayer(at) {
  const C = CLASSES[CH.cls];
  calcStats(CH);
  const old = P;
  $set_P(
    ent({
      kind: 'p',
      x: at[0],
      y: at[1],
      spr: {
        type: 'lpc',
        img: old && old.spr && old.lk === JSON.stringify(effLook()) ? old.spr.img : folhaDe(CH.cls, effLook()),
      },
      lk: JSON.stringify(effLook()),
      anim: C.anim,
      hp: old && old.hp > 0 ? old.hp : STATS.mhp, // viajou caído: chegava de pé com zero de vida
      mp: old ? old.mp : STATS.mmp,
      cds: old ? old.cds : {},
      shield: 0,
      /* as bênçãos da Torre ficam na Torre, também para quem sai por um atalho */
      tb: old ? (RUN && RUN.d.torre ? old.tb : old.tb.filter(q => !/^ben/.test(q.id))) : [],
      lastAtk: 0,
      path: null,
      tgt: null,
      follow: false,
      talk: null,
      gather: null,
      dead: false,
    }),
  );
  P.hp = Math.min(P.hp, STATS.mhp);
  P.mp = Math.min(P.mp, STATS.mmp);
}
function refreshLook() {
  if (P && CH) {
    const k = JSON.stringify(effLook()),
      im = folhaDe(CH.cls, effLook());
    P.lk = k;
    im.pronto.then(() => {
      if (P && P.lk === k) P.spr = { type: 'lpc', img: im };
    });
  }
  if (typeof olHello === 'function') olHello();
}
/* entra numa cidade (id da cidade; padrão = a última visitada) */
async function enterCity(at, id) {
  id = id || (CH && CH.city) || CIDADE_INICIAL;
  let def = getCity(id);
  if (!def) {
    id = CIDADE_INICIAL;
    def = getCity(id);
  }
  if (CH) CH.city = id;
  soltaChao(MAP);
  $set_MAP(buildCityMap(def));
  $set_MONS([]);
  $set_ALLY([]);
  $set_CORPSES([]);
  $set_ZONES([]);
  FX.tele = [];
  $set_RUN(null);
  $set_NPCE(MAP.npcs.map(n => ent({ kind: 'n', ...n, spr: npcSprite(n), n: n.n, role: n.r })));
  spawnDummies(def);
  const cz = def.cidadaos ?? 6;
  $set_CITIZ(
    Array.from({ length: cz }, (_, i) => {
      const id2 = ['cid1', 'cid2', 'cid3', 'cid4'][i % 4],
        R = MAP.roam[i % MAP.roam.length];
      let x,
        y,
        t = 0;
      do {
        x = ri(R[0], R[2]);
        y = ri(R[1], R[3]);
        t++;
      } while (isBlk(x, y) && t < 60);
      return ent({ kind: 'c', x, y, spr: { type: 'lpc', img: A.lpc[id2] }, roam: R, lastStep: 0 });
    }).filter(c => !isBlk(c.x, c.y)),
  );
  if (CH) {
    makePlayer(at && !isBlk(at[0], at[1]) ? at : findFreeTile(at || MAP.start) || MAP.start);
    spawnPet();
    CH.idle = null;
    saveAcct();
  }
  if (typeof farmSpawn === 'function') farmSpawn();
  $set_area('');
  uiMapChanged();
  if (typeof audioScene === 'function') audioScene();
  const dono = CH;
  if (CH && P) {
    const tela = telaViagem(def.nome);
    try {
      await aquecerChao(MAP, P.x, P.y);
      /* os dois primeiros quadros montam muita coisa de uma vez: saem ainda atrás da tela, para o tranco não aparecer */
      await Promise.race([
        new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
        new Promise(r => setTimeout(r, 1200)),
      ]);
    } finally {
      tela.remove();
    }
    if (!P || CH !== dono) return; // saiu para a tela de personagens no meio da viagem
    await Promise.race([P.spr.img.pronto, new Promise(r => setTimeout(r, 4000))]);
    if (MAP && MAP.kind === 'city' && !MAP.inside && P) entrada(P, CH.look.en);
  }
  if (CH === dono && typeof storyEvent === 'function') storyEvent('cidade', id);
}
/* tela curta enquanto o chão é pintado; só aparece se demorar mais que um instante */
function telaViagem(nome) {
  const d = document.createElement('div');
  d.setAttribute('role', 'status');
  d.textContent = `Viajando para ${nome}…`;
  d.style.cssText =
    'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#07090b;color:#f2d488;font:600 20px Georgia,serif;opacity:0';
  document.body.append(d);
  const t = setTimeout(() => (d.style.opacity = '1'), 150);
  return {
    remove() {
      clearTimeout(t);
      d.remove();
    },
  };
}
function findFreeTile(p) {
  if (!isBlk(p[0], p[1])) return p;
  for (let r = 1; r < 8; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) if (!isBlk(p[0] + dx, p[1] + dy)) return [p[0] + dx, p[1] + dy];
  return null;
}
/* viaja para outra cidade pelo portal */
async function travelTo(id) {
  const def = getCity(id);
  if (!def) return;
  if (CH.lvl < (def.nivel || 1) && !(ACCT && ACCT.adm)) {
    log(`Requer nível ${fmt(def.nivel)}.`, 'r');
    return;
  }
  uiCloseAll();
  flash('#b9a6ff', 0.35);
  await enterCity(def.portais && def.portais[0] ? [def.portais[0].x, def.portais[0].y + 2] : null, id);
  banner(def.nome, def.sub || '');
  if (typeof sfx === 'function') sfx('portal');
}
function monLevel() {
  const d = RUN.d;
  if (d.guilda) return CH.lvl;
  if (d.mina) return mineLevel(RUN.floor);
  return d.evento && d.evento.escala ? Math.max(1, CH.lvl - 2 + (RUN.floor - 1)) : RUN.fi.lvl;
}
const urlTema = t => 'assets/dungeon/' + t + '.webp?v=34';
/* todas as imagens de monstro que a dungeon usa */
function spritesDe(d) {
  const all = new Set([...d.monstros, d.chefe]);
  /* a mina carrega uma camada de cada vez (mineCarrega) */
  for (const a of d.mina ? [] : d.andares || []) {
    (a.monstros || []).forEach(k => all.add(k));
    if (a.chefe) all.add(a.chefe);
  }
  return [
    ...new Set(
      [...all]
        .filter(k => MONSTERS[k])
        .map(k => runMonSpr(d, k))
        .flat()
        .concat(['m3:esqueleto', 'm3:lobo_cinza']),
    ),
  ];
}
/* parado na cidade: adianta a dungeon mais alta que o nível dele abre, e a de antes dela */
setInterval(() => {
  if (!CH || RUN || !MAP || MAP.kind !== 'city' || AQUECE.on || document.hidden) return;
  for (const d of DUNGEONS.filter(d => !d.evento && d.nivel <= CH.lvl)
    .sort((a, b) => b.nivel - a.nivel)
    .slice(0, 2))
    adianta(spritesDe(d), [d.tema, (CAV[d.cav || d.id] || {}).tex].filter(t => t && !A.theme[t]).map(urlTema));
}, 20e3);
async function startRun(d, floor, mode) {
  if (d.mina) mode = 'manual';
  const fi = floorInfo(d, floor);
  if (CH.lvl < Math.max(fi.req, d.evento ? 1 : d.nivel || 1) && !livreNv()) {
    log(`O ${fi.nome} de ${d.nome} exige nível ${fmt(fi.req)}.`, 'r');
    return;
  }
  const keys = spritesDe(d);
  uiLoading(true);
  const dono = CH;
  try {
    await Promise.all([
      ensureSprites(keys),
      d.mina ? mineCarrega(floor) : 0,
      ...[d.tema, (CAV[d.cav || d.id] || {}).tex]
        .filter(t => t && !A.theme[t])
        .map(t => img(urlTema(t)).then(i => (A.theme[t] = i))),
    ]);
  } catch (e) {
    uiLoading(false);
    log('Não foi possível carregar a dungeon.', 'r');
    return;
  }
  uiLoading(false);
  if (!CH || CH !== dono) return; // saiu para a tela de personagens (ou já entrou com outro) enquanto carregava
  CH.afkMine = null; // entrou numa dungeon: parou de minerar na pedreira
  $set_RUN({
    d,
    floor,
    fi,
    kills: 0,
    mode,
    t0: Date.now(),
    enterT: now,
    gold: 0,
    xp: 0,
    items: 0,
    killsTotal: 0,
    bossAlive: false,
    spawnT: 0,
    deaths: 0,
  });
  loadFloor();
  sfx('door');
  CH.idle = mode === 'idle' ? { id: d.id, floor } : null;
  saveAcct();
  /* o nome grande com a tela abrindo do escuro (v166); antes era a faixa pequena, com o mesmo texto */
  chegada(
    d.nome,
    `${fi.nome} · monstros nível ${fmt(monLevel())} · modo ${mode === 'idle' ? 'Idle (automático)' : 'Manual'}`,
  );
  /* mochila cheia: avisa antes da primeira luta, porque o que cair vai ser vendido na hora */
  if (!d.torre && !d.mina && !d.guilda && CH.inv.length >= 97) {
    const cheia = CH.inv.length >= 100;
    log(
      cheia
        ? 'Sua mochila está cheia. Os equipamentos que caírem aqui serão vendidos na hora. Venda ou desmonte antes, se quiser guardar algum.'
        : `Sua mochila está quase cheia (${CH.inv.length} de 100). Quando encher, o que cair será vendido na hora.`,
      'r',
    );
    const run = RUN;
    setTimeout(
      () => RUN === run && banner(cheia ? 'Mochila cheia' : 'Mochila quase cheia', 'O que cair será vendido na hora'),
      2600,
    );
  }
}
/* sprites que a dungeon pode usar (inclui trocas de desenho por dungeon/andar) */
function runMonSpr(d, k) {
  const out = [MONSTERS[k].spr];
  if (d.mobs && d.mobs[k] && d.mobs[k].spr) out.push(d.mobs[k].spr);
  for (const a of d.andares || []) if (a.mobs && a.mobs[k] && a.mobs[k].spr) out.push(a.mobs[k].spr);
  return out;
}
/* quando cada chefe caiu, neste personagem: sair e entrar no mesmo andar dava o chefe e a gema de novo, sem lutar com mais ninguém */
const CHF = { de: '', q: {} },
  chefeRecente = (id, f) => CHF.de === CH.id && Date.now() - (CHF.q[id + ':' + f] || 0) < 180e3;
function chefeCaiu(id, f) {
  if (CHF.de !== CH.id) Object.assign(CHF, { de: CH.id, q: {} });
  CHF.q[id + ':' + f] = Date.now();
}
/* monta o mapa do andar atual */
function loadFloor() {
  const d = RUN.d,
    fi = (RUN.fi = floorInfo(d, RUN.floor));
  soltaChao(MAP);
  $set_MAP(buildDungeon({ ...d, mapa: fi.mapa, cav: fi.cav, andar: fi.i, deco: fi.a.deco }));
  $set_MONS([]);
  $set_ALLY([]);
  $set_CORPSES([]);
  $set_ZONES([]);
  $set_NPCE([]);
  $set_CITIZ([]);
  FX.tele = [];
  RUN.bossAlive = false;
  RUN.boss = null;
  RUN.espera = 0;
  RUN.volta = null;
  makePlayer(MAP.start);
  P.hp = STATS.mhp;
  P.mp = STATS.mmp;
  spawnPet();
  if (d.mina) mineSetup();
  for (let i = 0; i < maxMon(); i++) spawnMon();
  if (RUN.floor % FLOORS_PER === 0 && !d.mina) {
    /* venceu este chefe há menos de 3 minutos e entrou de novo: ele volta depois da leva, como para quem fica no andar */
    if (!RUN.deaths && chefeRecente(d.id, RUN.floor)) {
      RUN.espera = 1;
      log('O chefe deste andar acabou de cair. Ele volta depois que você derrotar a leva de monstros.', 'w');
    } else spawnBoss();
  }
  $set_area('');
  uiMapChanged();
  audioScene();
  storyEvent('floor', d.id, RUN.floor);
}
function leaveRun() {
  if (!RUN) return;
  const r = RUN;
  log(`Você saiu de ${r.d.nome}. Ganhos: ${fmt(r.gold)} ouro, ${fmt(r.xp)} xp, ${pl(r.items, 'item', 'itens')}.`, 'y');
  const def = getCity(CH.city || CIDADE_INICIAL),
    dp = def && def.dportal;
  const fim = enterCity(dp ? [dp.tx - 2, dp.ty + 1] : null);
  /* resumo da visita (a Torre e a expedição já têm o delas) */
  const seg = Math.round((Date.now() - r.t0) / 1000);
  if (r.d.torre || r.d.guilda || seg < 30 || !r.killsTotal) return;
  const tempo =
      seg >= 3600
        ? `${Math.floor(seg / 3600)}h ${Math.floor((seg % 3600) / 60)}min`
        : `${Math.floor(seg / 60)}min ${seg % 60}s`,
    mostra = () => {
      if (RUN || document.querySelector('#win:not([hidden]) #winB *')) return;
      openWin(
        `Resumo: ${esc(r.d.nome)}`,
        `<div class="rsm"><div><small>Tempo</small><b>${tempo}</b></div><div><small>Monstros</small><b>${fmt(r.killsTotal)}</b></div><div><small>Ouro</small><b class="gold">${fmt(r.gold)}</b></div><div><small>Experiência</small><b class="xp">${fmt(r.xp)}</b></div><div><small>Itens</small><b>${fmt(r.items)}</b></div><div><small>Quedas</small><b>${fmt(r.deaths || 0)}</b></div></div>${r.top && r.top.length ? `<h4>Melhores itens</h4>${r.top.map(t => `<div class="row"><div style="color:${RARITIES[t.r].c}">${esc(t.n)}</div><small class="mut">${RARITIES[t.r].n} · nível ${fmt(t.l)}</small></div>`).join('')}` : ''}<p class="mut">Você parou no andar ${fmt(r.floor)}.</p><div class="acts"><button class="gbtn" data-x>Fechar</button></div>`,
      );
    };
  Promise.resolve(fim).then(() => setTimeout(mostra, 400));
}
function setMode(m) {
  if (!RUN) return;
  if ((RUN.d.portal || RUN.d.caca) && m === 'idle') {
    log('Aqui você joga no modo manual.', 'w');
    return;
  }
  if (RUN.d.mina && m === 'idle') {
    log('Nas minas você joga no modo manual.', 'w');
    return;
  }
  if (RUN.d.guilda && m !== 'idle') {
    log('Na expedição o herói luta sozinho.', 'w');
    return;
  }
  RUN.mode = m;
  CH.idle = m === 'idle' ? { id: RUN.d.id, floor: RUN.floor } : null;
  P.path = null;
  $set_goal(null);
  log(m === 'idle' ? 'Modo Idle ligado: seu herói luta sozinho.' : 'Modo Manual: você controla o herói.', 'b');
}

export {
  chefeCaiu,
  refreshLook,
  loadFloor,
  enterCity,
  startRun,
  monLevel,
  leaveRun,
  findFreeTile,
  makePlayer,
  setMode,
  travelTo,
  runMonSpr,
};
export function $set_enterCity(v) {
  return (enterCity = v);
}
export function $set_monLevel(v) {
  return (monLevel = v);
}
export function $set_startRun(v) {
  return (startRun = v);
}
export function $set_loadFloor(v) {
  return (loadFloor = v);
}
export function $set_leaveRun(v) {
  return (leaveRun = v);
}
export function $set_setMode(v) {
  return (setMode = v);
}
