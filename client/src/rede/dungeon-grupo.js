import './online.js'; // ordem de carga
import { MARCA } from '../jogo/combate/macro.js';
import { fmt, esc, clamp, cheb } from '../core/util.js';
import { atkRef, STATS } from '../regras/atributos.js';
import { livreNv, CH, ADMF, saveAcct } from '../servicos/conta.js';
import { MONSTERS } from '../dados/monstros.js';
import { DUNGEONS } from '../dados/dungeons/dungeons.js';
import { RUN, P, now, MONS, MAP, TX, $set_MONS } from '../core/estado.js';
import { sfx } from '../motor/audio.js';
import { FX, onIce, flash, rnd, ecen, FXP } from '../motor/efeitos/particulas.js';
import { face, move, vendo, $set_buildDungeon, buildDungeon } from '../jogo/mundo/mapas.js';
import { floorInfo, FLOORS_PER } from '../jogo/dungeon/andares.js';
import {
  startRun,
  monLevel,
  loadFloor,
  $set_loadFloor,
  $set_enterCity,
  enterCity,
  $set_leaveRun,
  leaveRun,
  $set_startRun,
} from '../jogo/mundo/viagem.js';
import {
  makeMon,
  bossAI,
  passoRota,
  stepToward,
  $set_updMonsters,
  $set_spawnBoss,
  $set_spawnMon,
  updMonsters,
  spawnBoss,
  spawnMon,
  viraElite,
} from '../jogo/combate/monstros.js';
import {
  hurtPlayer,
  $set_dmgMon,
  dmgMon,
  $set_killMon,
  $set_nextFloor,
  killMon,
  nextFloor,
} from '../jogo/combate/dano.js';
import { fixo } from '../jogo/combate/habilidades.js';
import { uiCloseAll, openWin, log, banner, uiDead } from '../interface/base.js';
import { OL, dmgMon0, remotes, olTick, $set_olMap, olMap, olSend } from './online.js';
import { PTY } from '../interface/hud/arranjo.js';
import { admSolta, souFan } from '../adm/poderes.js';
/* =====================================================================
   DUNGEON EM GRUPO (online)
   Quem entra primeiro numa dungeon (modo Manual) estando num grupo online
   vira o "anfitrião": os monstros rodam no jogo dele e ele manda a posição
   e a vida deles para os outros. Os outros membros recebem um convite,
   entram no mesmo andar, veem uns aos outros e batem nos mesmos monstros.
   Cada membro ganha ouro, xp e itens de cada monstro que o grupo derrota.
   ===================================================================== */
const GDG = { extra: {}, seq: 0, hits: [], allowKill: false };
const gHost = () => !!(OL.dg && OL.dg.role === 'host' && RUN);
const gGuest = () => !!(OL.dg && OL.dg.role === 'guest' && RUN);
const gOthers = () => (OL.party || []).filter(x => x.id !== OL.me);
function gSend(d, to) {
  return olSend(to ? { t: 'pg', to, d } : { t: 'pg', d });
}

/* o mapa do andar sai igual para todos (mesma "semente" para o sorteio da decoração) */
function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function strHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const buildDungeon0 = buildDungeon;
$set_buildDungeon(function (d) {
  const r0 = Math.random;
  Math.random = rngFrom(
    strHash((d.id || '') + ':' + (RUN ? RUN.floor : 0) + ':' + (d.mapa ? JSON.stringify(d.mapa).length : 0)),
  );
  try {
    return buildDungeon0(d);
  } finally {
    Math.random = r0;
  }
});

/* posição: dentro da dungeon do grupo todos usam a mesma "sala" */
const olMap0 = olMap;
$set_olMap(function () {
  if (OL.dg && RUN && MAP && !MAP.arena) return OL.dg.key + ':' + RUN.floor;
  return olMap0();
});

/* ---------- entrar / sair ---------- */
const startRun0 = startRun;
$set_startRun(async function (d, floor, mode) {
  const joining = GDG.joining;
  GDG.joining = null;
  if (OL.dg && !joining) gClose(true);
  if (joining) OL.dg = { role: 'guest', key: joining.key, host: joining.host, hostName: joining.hostName, d: d.id };
  await startRun0(d, floor, mode);
  if (!RUN || RUN.d !== d) {
    if (joining) OL.dg = null;
    return;
  }
  if (joining) {
    GDG.msT = now;
    lembra(joining.key);
    $set_MONS([]);
    RUN.bossAlive = false;
    gSend({ k: 'join', ...(souFan() ? { q: 1 } : {}), ...(GDG.aoEntrar ? GDG.aoEntrar(d) : {}) }, joining.host);
    if (!ADMF.vg)
      log(`Você entrou na dungeon do grupo de ${joining.hostName}. Os monstros são os mesmos para todos.`, 'b');
    return;
  }
  if (window.ONLINE && OL.on && RUN.mode === 'manual' && !d.mina && gOthers().length) {
    OL.dg = { role: 'host', key: 'g:' + OL.me, d: d.id, guests: new Set() };
    gSend({ k: 'open', d: d.id, f: RUN.floor, key: OL.dg.key });
    log(
      `Seu grupo (${gOthers()
        .map(x => x.name)
        .join(', ')}) foi chamado para ${d.nome}.`,
      'b',
    );
  }
});
const leaveRun0 = leaveRun;
$set_leaveRun(function () {
  lembra('');
  gClose();
  return leaveRun0();
});
function gClose(quiet) {
  if (!OL.dg) return;
  const was = OL.dg;
  OL.dg = null;
  OL.rp.clear();
  if (was.role === 'host') gSend({ k: 'close' });
  else gSend({ k: 'bye' }, was.host);
  if (!quiet && was.role === 'host') log('A dungeon do grupo foi encerrada.', 'w');
}
const enterCity0 = enterCity;
$set_enterCity(function (...a) {
  if (OL.dg) gClose(true);
  return enterCity0(...a);
});

/* ---------- o anfitrião controla os monstros ---------- */
const spawnMon0 = spawnMon,
  spawnBoss0 = spawnBoss,
  nextFloor0 = nextFloor,
  loadFloor0 = loadFloor,
  killMon0 = killMon,
  updMonsters0 = updMonsters;
$set_spawnMon(function () {
  if (gGuest()) return;
  return spawnMon0();
});
$set_spawnBoss(function () {
  if (gGuest()) return;
  return spawnBoss0();
});
$set_nextFloor(function () {
  if (gGuest()) {
    RUN.kills = 0;
    return;
  }
  return nextFloor0();
});
$set_loadFloor(function () {
  loadFloor0();
  if (OL.dg) {
    OL.rp.clear();
    OL.last = '';
    olTick();
  } // some com a imagem de quem ainda está no andar antigo
  if (gGuest()) {
    $set_MONS([]);
    RUN.bossAlive = false;
    RUN.boss = null;
  } else if (gHost()) gSend({ k: 'floor', f: RUN.floor });
});
$set_killMon(function (m) {
  if (gGuest() && !GDG.allowKill) {
    if (m.hp <= 0) m.hp = 1;
    return;
  }
  if (gHost() && m.nid) gSend({ k: 'kill', n: m.nid });
  return killMon0(m);
});
/* monstros perto de outro membro vão atrás dele (o anfitrião manda o golpe para o membro) */
$set_updMonsters(function () {
  if (gGuest()) {
    gGuestMons();
    return;
  }
  const R = gHost() ? remotes().filter(r => r.kind === 'r') : [];
  if (!R.length) return updMonsters0();
  const mine = [],
    theirs = [];
  for (const m of MONS) {
    if (m.dummy || m.hp <= 0) {
      mine.push(m);
      continue;
    }
    let best = null,
      bd = P && !P.dead ? cheb(m, P) : 99;
    for (const r of R) {
      const d = cheb(m, r);
      if (d < bd) {
        bd = d;
        best = r;
      }
    }
    if (best && bd <= 8) {
      m._rt = best;
      theirs.push(m);
    } else {
      m._rt = null;
      mine.push(m);
    }
  }
  $set_MONS(mine);
  try {
    updMonsters0();
  } finally {
    const alive = theirs.filter(m => m.hp > 0);
    $set_MONS(MONS.concat(alive));
  }
  for (const m of theirs) if (m.hp > 0) gChase(m, m._rt);
});
function gChase(m, r) {
  if (m.moving && now - m.mt >= m.dur) m.moving = false;
  if (ADMF.freeze) return;
  if (onIce(m)) m.slow = Math.max(m.slow, now + 600);
  const M = m.M,
    slow = now < m.slow ? 1.8 : 1,
    d = cheb(m, r),
    rng = M.range || 1,
    ve = d <= rng && vendo(m, r);
  for (const o of m.dots)
    if (now >= o.next && now < o.end) {
      o.next += o.tick;
      dmgMon(m, o.dmg, { col: o.col, small: 1 });
    }
  m.dots = m.dots.filter(o => now < o.end);
  if (m.hp <= 0) return;
  if (!m.moving && !(m.preso > now) && now - m.lastStep >= M.spd * slow) {
    m.lastStep = now;
    const dur = M.spd * slow;
    if (!ve) passoRota(m, dur, r) || stepToward(m, r.x, r.y, dur);
    else if (rng > 1 && d <= 1) stepToward(m, r.x, r.y, dur, true);
    if (ve) face(m, r);
  }
  if (ve && now - m.lastAtk >= M.aspd) {
    m.lastAtk = now;
    m.atkT = now;
    face(m, r);
    if (rng > 1) (FXP[M.shot] || FXP.shadowShot)(m, r, null, null);
    gSend({ k: 'dmg', n: m.nid, a: m.atk }, r.rid);
  }
  if (m.boss) bossAI(m, r);
}
/* a cada 200 ms o anfitrião manda onde estão os monstros e a vida deles */
setInterval(() => {
  if (!gHost() || !OL.ws || OL.ws.readyState !== 1) return;
  if (!OL.dg.guests.size && !remotes().length) return;
  const L = [];
  for (const m of MONS) {
    if (m.dummy || m.hp <= 0) continue;
    if (!m.nid) m.nid = ++GDG.seq;
    L.push([
      m.nid,
      m.key,
      m.x,
      m.y,
      Math.round(m.hp),
      Math.round(m.mhp),
      m.boss ? 1 : m.elite ? 2 : 0,
      m.atkT > now - 250 ? 1 : 0,
    ]);
    if (L.length >= 40) break;
  }
  gSend({ k: 'ms', f: RUN.floor, kk: RUN.kills, m: L });
}, 200);

/* ---------- quem entrou no grupo do anfitrião ---------- */
function gGuestMons() {
  for (const m of MONS) {
    if (m.moving && now - m.mt >= m.dur) m.moving = false;
    for (const o of m.dots)
      if (now >= o.next && now < o.end) {
        o.next += o.tick;
        dmgMon(m, o.dmg, { col: o.col, small: 1 });
      }
    m.dots = m.dots.filter(o => now < o.end);
  }
}
function gSync(d) {
  if (!gGuest() || d.f !== RUN.floor) return;
  const seen = new Set();
  if (typeof d.kk === 'number') RUN.kills = d.kk;
  for (const [n, key, x, y, hp, mhp, boss, atk] of d.m) {
    seen.add(n);
    let m = MONS.find(q => q.nid === n);
    if (!m) {
      if (!MONSTERS[key]) continue;
      try {
        m = makeMon(key, x, y, boss === 1);
        if (boss === 2) viraElite(m);
      } catch (e) {
        continue;
      }
      m.nid = n;
      m.nasc = now;
      MONS.push(m);
      if (boss === 1) {
        RUN.bossAlive = true;
        RUN.boss = m;
      }
    }
    m.mhp = mhp;
    m.hp = Math.min(m.hp, hp) > 0 && now - m.hurtT < 400 ? Math.min(m.hp, hp) : hp;
    const dd = Math.max(Math.abs(x - m.x), Math.abs(y - m.y));
    if (dd > 2) {
      m.x = m.fx = x;
      m.y = m.fy = y;
      m.moving = false;
    } else if (dd > 0) {
      face(m, { x, y });
      move(m, x, y, 230); // um pouco mais que o intervalo: o próximo lugar chega antes de ele parar
    }
    if (atk && now - m.atkT > 300) {
      m.atkT = now;
      if (P) face(m, P);
    }
  }
  $set_MONS(MONS.filter(m => m.dummy || !m.nid || seen.has(m.nid)));
  if (!MONS.some(m => m.boss)) {
    RUN.bossAlive = false;
    RUN.boss = null;
  }
}
/* dano de quem entrou: aparece na hora e vai para o anfitrião, que aplica no monstro de verdade */
const dmgMonG = dmgMon;
$set_dmgMon(function (m, amount, o = {}) {
  if (!gGuest() || !m || !m.nid || m.pvp) return dmgMonG(m, amount, o);
  if (m.hp <= 0) return 0;
  const v = Math.max(amount * 0.05, amount - m.def * (o.dot ? 0.3 : 1));
  m.hp = Math.max(1, m.hp - v);
  m.hurtT = now;
  const [x, y] = ecen(m);
  TX.push({
    x: x + rnd(-8, 8),
    y: y - 20 * m.scale,
    t: o.crit ? fmt(v) + '!' : fmt(v),
    c: o.crit ? '#ffe066' : o.col || '#ffffff',
    t0: now,
    big: o.crit,
    small: o.small,
  });
  if (o.ls !== false && STATS.B.ls > 0 && P) P.hp = Math.min(STATS.mhp, P.hp + (v * STATS.B.ls) / 100);
  GDG.hits.push([m.nid, Math.round(amount), o.dot ? 1 : 0, o.crit ? 1 : 0, o.preso ? 1 : 0]);
  return v;
});
setInterval(() => {
  if (!GDG.hits.length) return;
  if (!gGuest()) {
    GDG.hits = [];
    return;
  }
  const h = GDG.hits.splice(0, 60);
  gSend({ k: 'hit', h }, OL.dg.host);
}, 100);

/* saiu ou foi tirado do grupo: não fica na dungeon dos outros */
setInterval(() => {
  if (!OL.dg || !RUN) return;
  const no = id => (OL.party || []).some(q => q.id === id);
  if (gGuest() && !no(OL.dg.host)) {
    lembra('');
    OL.dg = null;
    OL.rp.clear();
    log('Você não está mais no grupo. Voltando para a cidade.', 'w');
    leaveRun0();
  } else if (gHost()) for (const id of [...OL.dg.guests]) if (!no(id)) OL.dg.guests.delete(id);
  /* quem abriu a dungeon sumiu por muito tempo: não adianta ficar numa dungeon parada */
  if (gGuest() && OL.ws && OL.ws.readyState === 1 && now - (GDG.msT || now) > 20000) {
    const nome = OL.dg.hostName;
    OL.dg = null;
    OL.rp.clear();
    log(`${nome} parou de responder. Voltando para a cidade. Se ele voltar, você é chamado de novo.`, 'w');
    leaveRun0();
  }
}, 1000);
/* voltei para o grupo (a internet caiu ou a página recarregou): pergunta se tem dungeon aberta */
const LEMBRA = 'aldor-gdg';
function lembra(key) {
  try {
    key ? localStorage.setItem(LEMBRA, JSON.stringify({ key, t: Date.now() })) : localStorage.removeItem(LEMBRA);
  } catch (e) {}
}
function lembrado(key) {
  try {
    const q = JSON.parse(localStorage.getItem(LEMBRA) || 'null');
    return !!q && q.key === key && Date.now() - q.t < 15 * 60e3;
  } catch (e) {
    return false;
  }
}
setInterval(() => {
  const n = gOthers().length;
  if (n && !GDG.gente && !RUN && !OL.dg && OL.ws && OL.ws.readyState === 1) gSend({ k: 'cade' });
  GDG.gente = n;
}, 1500);

/* Ctrl + clique num monstro: o líder do grupo põe a caveira nele (ou tira, clicando de novo) */
MARCA.poe = m => {
  if (!OL.dg || !gOthers().length) return false;
  if (OL.pl !== OL.me) {
    log('Só o líder do grupo marca o alvo.', 'w');
    return true;
  }
  if (!m.nid) return true; // ainda não foi contado para o grupo: tenta de novo num instante
  MARCA.n = MARCA.n === m.nid ? 0 : m.nid;
  gSend({ k: 'marca', n: MARCA.n });
  if (MARCA.n) log(`Você marcou ${m.M.n} para o grupo.`, 'y');
  return true;
};
setInterval(() => {
  if (MARCA.n && (!RUN || !OL.dg || !MONS.some(q => q.nid === MARCA.n && q.hp > 0))) MARCA.n = 0;
}, 1000);
/* avisa o grupo quando alguém cai e quando volta */
let caido = false;
setInterval(() => {
  const m = !!(P && P.dead && CH);
  if (m === caido) return;
  caido = m;
  if (gOthers().length && OL.ws && OL.ws.readyState === 1) gSend({ k: m ? 'caiu' : 'voltou', r: RUN ? 1 : 0 });
}, 400);
/* ---------- mensagens do grupo ---------- */
function gRecv(m) {
  const d = m.d || {};
  switch (d.k) {
    case 'marca':
      if (OL.dg && m.from === OL.pl) {
        MARCA.n = +d.n || 0;
        const t = MARCA.n && MONS.find(q => q.nid === MARCA.n);
        if (t) log(`O líder marcou ${t.M.n}. Todos nele!`, 'y');
      }
      break;
    case 'caiu':
    case 'voltou': {
      const q = gOthers().find(x => x.id === m.from);
      if (q)
        log(
          d.k === 'caiu' ? `${q.name} caiu${d.r ? ' na dungeon' : ''}.` : `${q.name} voltou para a luta.`,
          d.k === 'caiu' ? 'r' : 'b',
        );
      break;
    }
    case 'v':
      PTY.v.set(m.from, {
        h: clamp(+d.h || 0, 0, 100),
        s: clamp(+d.s || 0, 0, 100),
        l: +d.l || 1,
        m: String(d.m || ''),
        n: String(d.n || '').slice(0, 40),
        x: d.x | 0,
        y: d.y | 0,
        hp: +d.hp || 0,
        t: now,
      });
      break; // vida e lugar de quem está no grupo
    case 'open': {
      d.f = Math.floor(+d.f);
      if (!(d.f >= 1 && d.f <= 1e9) || typeof d.d !== 'string' || typeof d.key !== 'string' || d.d in {}) break;
      if (OL.dg || (MAP && MAP.arena)) {
        log(`${m.name} entrou numa dungeon com o grupo. Saia de onde está e use /grupo para entrar junto.`, 'b');
        GDG.lastOpen = { ...d, host: m.from, hostName: m.name };
        break;
      }
      GDG.lastOpen = { ...d, host: m.from, hostName: m.name };
      /* eu estava nesta dungeon quando caí: volto direto, sem perguntar */
      if (d.volta && lembrado(d.key) && !RUN && MAP && !MAP.arena) {
        const dg = GDG.extra[d.d] ? GDG.extra[d.d](d) : DUNGEONS.find(q => q.id === d.d);
        if (dg && (livreNv() || CH.lvl >= floorInfo(dg, d.f).req)) {
          log(`Voltando para a dungeon do grupo de ${m.name}.`, 'b');
          GDG.joining = { key: d.key, host: m.from, hostName: m.name };
          startRun(dg, d.f, 'manual');
          break;
        }
      }
      gInvite(1);
      break;
    }
    case 'cade':
      if (gHost()) gSend({ k: 'open', d: OL.dg.d, f: RUN.floor, key: OL.dg.key, volta: 1 }, m.from);
      break;
    case 'join':
      if (gHost()) {
        OL.dg.guests.add(m.from);
        gSend({ k: 'floor', f: RUN.floor }, m.from);
        if (!d.q && m.name) log(`${m.name} entrou na sua dungeon.`, 'b');
        if (GDG.entrou) GDG.entrou(m.from, d);
      }
      break;
    case 'bye':
      if (gHost()) {
        OL.dg.guests.delete(m.from);
        OL.rp.delete(m.from);
        if (m.name) log(`${m.name} saiu da dungeon.`, 'w');
      }
      break;
    case 'close':
      if (OL.dg && OL.dg.role === 'guest' && m.from === OL.dg.host) {
        const av = ADMF.vg === m.from;
        OL.dg = null;
        log(
          av
            ? 'O jogador saiu da dungeon. Voltando para a cidade.'
            : `${m.name} saiu e a dungeon do grupo terminou. Voltando para a cidade.`,
          'w',
        );
        if (av) admSolta();
        leaveRun0();
      }
      GDG.lastOpen = null;
      break;
    case 'floor':
      if (OL.dg && m.from === OL.dg.host) gAndar(d.f);
      break;
    case 'ms':
      if (OL.dg && m.from === OL.dg.host) {
        GDG.msT = now;
        gAndar(d.f);
        gSync(d);
      }
      break; // v65: se ficou em outro andar por qualquer motivo, alcança o líder na hora
    case 'kill':
      if (gGuest() && m.from === OL.dg.host) {
        const t = MONS.find(q => q.nid === d.n),
          K = (GDG.kr = GDG.kr && now - GDG.kr.t < 1000 ? GDG.kr : { t: now, n: 0 });
        if (t && now - (t.nasc || 0) > 120 && ++K.n <= 16) {
          GDG.allowKill = true;
          t.hp = 0;
          try {
            if (RUN.d.torre)
              $set_MONS(MONS.filter(q => q !== t)); // na Torre o monstro some sem deixar nada
            else killMon0(t);
          } finally {
            GDG.allowKill = false;
          }
        }
      }
      break;
    case 'hit':
      if (gHost() && Array.isArray(d.h))
        for (const [n, a, dot, crit, pr] of d.h.slice(0, 60)) {
          const t = MONS.find(q => q.nid === n);
          if (t && pr && !fixo(t)) t.preso = now + 2000;
          if (t && t.hp > 0)
            dmgMon0(t, Math.min(+a || 0, atkRef() * 60 + 1e6), {
              dot: !!dot,
              crit: !!crit,
              small: 1,
              col: '#9fd3ff',
              ls: false,
            });
        }
      break;
    case 'secreta':
      if (OL.dg && GDG.secreta) GDG.secreta(Math.floor(+d.f), m.name);
      break;
    case 'chave':
      if (gHost() && RUN.d.caca && GDG.chave) GDG.chave(m.name, d.p);
      break;
    case 'tele':
      if (gGuest() && m.from === OL.dg.host && d.f === RUN.floor && FX.tele.length < 60)
        FX.tele.push({
          x: +d.x || 0,
          y: +d.y || 0,
          r: clamp(+d.r || 0, 0, 400),
          t: 0,
          dur: clamp(+d.u || 1200, 900, 6000),
          dmg: Math.max(0, +d.a || 0),
          m: null,
        });
      break;
    case 'dmg':
      if (gGuest() && m.from === OL.dg.host && P && !P.dead) {
        const t = MONS.find(q => q.nid === d.n);
        if (t) {
          t.atkT = now;
          face(t, P);
        }
        hurtPlayer(t || null, +d.a || 0);
      }
      break;
  }
}
/* o convidado vai para o andar do líder. O líder manda o andar 5 vezes por segundo, então ninguém fica para trás */
function gAndar(f) {
  f = Math.floor(+f);
  if (!gGuest() || !(f >= 1 && f <= 1e9) || f === RUN.floor) return;
  if (RUN.d.torre) return GDG.torreVai && GDG.torreVai(f); // a Torre troca de região: quem cuida é ela
  RUN.floor = f;
  RUN.kills = 0;
  const best = CH.dung[RUN.d.id] || 0;
  if (f > best && (livreNv() || CH.lvl >= floorInfo(RUN.d, f).req)) CH.dung[RUN.d.id] = f;
  if (P && P.dead) {
    P.dead = false;
    P.deadT = 0;
    uiDead(false);
  }
  flash('#000000', 0.6);
  loadFloor();
  sfx('door');
  banner(`${RUN.fi.nome}`, `Monstros nível ${fmt(monLevel())}${RUN.floor % FLOORS_PER === 0 ? ' · CHEFE!' : ''}`);
}
function gInvite(chegou) {
  const o = GDG.lastOpen,
    d = o && (GDG.extra[o.d] ? GDG.extra[o.d](o) : DUNGEONS.find(q => q.id === o.d));
  if (!d) {
    log('Nenhuma dungeon do grupo aberta agora.', 'w');
    return;
  }
  const fi = floorInfo(d, o.f),
    low = CH.lvl < fi.req && !livreNv();
  const entra = () => {
    uiCloseAll();
    if (OL.dg) gClose(true);
    GDG.joining = { key: o.key, host: o.host, hostName: o.hostName };
    startRun(d, o.f, 'manual');
  };
  /* "entrar sempre junto": quem marcou não vê mais a janela, vai direto com quem abriu */
  if (chegou && CH.set.dgJunto && !low && !GDG.extra[o.d] && !RUN) {
    log(
      `Entrando junto com ${o.hostName} em ${d.nome}. Para voltar a escolher, digite /grupo e desmarque "Entrar sempre junto".`,
      'b',
    );
    return entra();
  }
  openWin(
    'Dungeon do grupo',
    `<p><b>${esc(o.hostName)}</b> entrou em <b>${esc(d.nome)}</b>, andar ${o.f}.</p>${low ? `<p class="mut">Esse andar exige nível ${fmt(fi.req)}. Você ainda não pode entrar.</p>` : '<p class="mut">Vocês lutam contra os mesmos monstros e cada um ganha a sua parte.</p>'}${GDG.extra[o.d] ? '' : `<label class="gd-s"><input type="checkbox" id="gdS"${CH.set.dgJunto ? ' checked' : ''}> Entrar sempre junto, sem perguntar</label>`}<div class="acts">${low ? '' : '<button class="gbtn" id="gdY">Entrar junto</button>'}<button class="sbtn" data-x>Agora não</button></div>`,
    {
      after: b => {
        const y = b.querySelector('#gdY');
        if (y) y.onclick = entra;
        const sj = b.querySelector('#gdS');
        if (sj)
          sj.onchange = () => {
            CH.set.dgJunto = sj.checked ? 1 : 0;
            saveAcct();
          };
      },
    },
  );
}

export { gHost, gGuest, gInvite, gRecv, gClose, rngFrom, strHash, gSend, gOthers, startRun0, GDG };
export function $set_gClose(v) {
  return (gClose = v);
}
