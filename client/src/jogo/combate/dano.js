import './monstros.js'; // ordem de carga
import { fmt, ri, cheb, pl } from '../../core/util.js';
import { xpPenalty, STATS, xpFor, danoRoda, PERTO } from '../../regras/atributos.js';
import { CH, livreNv, ADMF } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { lsPvp } from '../../dados/balanceamento-pvp.js';
import { RUN, now, TX, P, CORPSES, MONS, $set_MONS, MAP, ALLY } from '../../core/estado.js';
import { sfx, audioScene } from '../../motor/audio.js';
import { flash, efeet, rnd, ecen, shake } from '../../motor/efeitos/particulas.js';
import { eFlare } from '../../motor/efeitos/pecas.js';
import { FLOORS_PER, floorInfo } from '../dungeon/andares.js';
import { monLevel, loadFloor, enterCity, chefeCaiu } from '../mundo/viagem.js';
import { spawnBoss } from './monstros.js';
import { gainXp } from '../heroi/experiencia.js';
import { giveGem, dropItem, dungeonDeItens } from '../heroi/saque.js';
import { emLuta, marcaConta, fixo, clsSfx, pvpMul, pvpGolpe } from './habilidades.js';
import { petDrop } from '../pets/equipamento.js';
import { dummyHit } from './fantoches.js';
import { colhe, colheOn } from '../../rede/colheita.js';
import { arDown } from './arena.js';
import { partyXpMul } from '../heroi/grupo.js';
import { storyEvent } from '../heroi/historia.js';
import { banner, log, uiDead } from '../../interface/base.js';
import { uiTrava } from '../../interface/hud/hud.js';
import { TUTS } from '../../interface/entrada/tutorial.js';
import { OL } from '../../rede/online.js';
import { gHost } from '../../rede/dungeon-grupo.js';
import { evMul } from '../../rede/social.js';
import { tpEv } from '../temporada/avisos.js';
/* ---------------- combate ---------------- */
function rollDmg(mult, o = {}) {
  if (!CH) return { v: 0, crit: false }; // magia que ainda estava no ar quando a pessoa saiu do personagem
  const S = STATS,
    B = S.B,
    E = S.TB;
  let v =
    S.atk *
    mult *
    (1 + E.atk / 100) *
    (1 + B.all / 100) *
    (0.9 + Math.random() * 0.2) *
    ADMF.dmg *
    (emLuta() ? 1 : PERTO.dano[CH.cls] || 1);
  if (o.tag && o.tag === CH.spec) v *= 1.5 * (1 + B.sk / 100);
  if (o.aoe) v *= (1 + B.aoe / 100) * (1 + E.aoe / 100);
  if (o.dot) v *= (1 + B.dot / 100) * (1 + E.dot / 100);
  if (o.summ) v *= (1 + B.summ / 100) * (1 + E.summ / 100);
  const crit = !o.dot && Math.random() * 100 < S.crit;
  if (crit) v *= 1 + S.critDmg / 100;
  v *= danoRoda(S, o, crit);
  return { v, crit };
}
function dmgMon(m, amount, o = {}) {
  /* tiro de pet ou aliado que ainda voava na troca de andar: o monstro ficou para trás e não conta neste */
  if (m.hp <= 0 || !(m.ah || m.pm || MONS.includes(m))) return 0;
  const v =
    m.ah && m.bs
      ? o.bot
        ? amount
        : pvpGolpe(amount * pvpMul(), STATS.atk, m.def, CH.lvl, m.lvl)
      : Math.max(amount * 0.05, amount - m.def * (o.dot ? 0.3 : 1));
  m.hp -= v;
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
  if (o.ls !== false && STATS.B.ls > 0 && P)
    P.hp = Math.min(STATS.mhp, P.hp + (v * (m.ah && m.bs ? lsPvp(STATS) : STATS.B.ls)) / 100);
  if (!m.boss) m.lastStep = Math.min(m.lastStep, now - m.M.spd * 0.5);
  if (m.dummy) {
    dummyHit(m, v, o.crit);
    return v;
  }
  if (m.hp <= 0) killMon(m);
  return v;
}
function playerHit(m, mult, sk = {}) {
  if (!m || m.hp <= 0 || !CH || !P || !MONS.includes(m)) return 0; // o alvo ficou em outro andar ou outro lugar, ou o golpe que ainda estava no ar quando a pessoa saiu do jogo
  sfx(clsSfx(), 0.45);
  const r = rollDmg(mult, sk);
  let v = r.v;
  if (sk.exec && m.hp / m.mhp < 0.3) v *= sk.exec;
  if (sk.missing && P) v *= 1 + (1 - P.hp / STATS.mhp) * sk.missing;
  if (sk.slow) m.slow = now + 3500;
  if (sk.longe && P) v *= 1 + sk.longe * Math.max(0, cheb(P, m) - 2);
  if (sk.preso) {
    if (fixo(m) && !m.pvp && !m.bt) m.slow = now + 3500;
    else if (m.bt) m.slow = now + 2500;
    else m.preso = now + sk.preso;
  }
  if (r.crit && CH.cls === 'arqueira' && now - (P.crT || 0) > 1100 && v > STATS.atk * 2.2) {
    P.crT = now;
    const [x, y] = ecen(m);
    shake(3);
    eFlare(x, y, 40, CH.spec, { life: 240 });
  }
  const d = dmgMon(m, v, { crit: r.crit, col: sk.col, preso: sk.preso });
  if (m.marca && !sk.mk) marcaConta(m);
  return d;
}
/* a defesa nunca segura tudo: pelo menos esta parte do golpe sempre passa */
const MON_MIN = 0.2;
/* escudo (v62): nunca segura o golpe inteiro. No PvP pega metade de cada golpe e fora dele 70%, até a força dele acabar */
const ESC_PVP = 0.5,
  ESC_PVE = 0.7;
function escudoSegura(e, v, pvp) {
  if (!(e.shield > 0) || !(v > 0)) return 0;
  const a = Math.min(e.shield, v * (pvp ? ESC_PVP : ESC_PVE));
  e.shield -= a;
  return a;
}
/* v150, chefes de evento (cidade, semana e general da invasão): atacam com 10 vezes o ataque de quem está lutando, em
   qualquer nível e com qualquer equipamento. O golpe vira uma parte da vida: o comum tira de 22% a 40% e o círculo
   marcado no chão, de 55% a 95%. Tirar a arma para enfraquecer o chefe não adianta, porque há um mínimo. */
const CHEFE_X = 10;
function chefeDez(m) {
  m.dez = 1;
  Object.defineProperty(m, 'atk', { get: () => CHEFE_X * STATS.atk, enumerable: true, configurable: true });
  return m;
}
function golpeChefe(atk, marcado) {
  const S = STATS,
    r = Math.max(0.8, (atk - S.def * (marcado ? 0.4 : 0.85)) / Math.max(1, S.mhp)),
    k = marcado ? (0.95 * r) / (r + 0.5) : (0.5 * r) / (r + 1);
  return S.mhp * Math.min(marcado ? 0.95 : 0.42, k * (0.92 + Math.random() * 0.16));
}
function hurtPlayer(m, atk, pierce) {
  if (!P || P.dead || ADMF.god) return;
  const S = STATS;
  const sorte = 0.85 + Math.random() * 0.3;
  let v =
    m && m.dez
      ? golpeChefe(atk, pierce)
      : m && m.bs
        ? atk * sorte
        : Math.max(atk * MON_MIN, atk * sorte - S.def * (pierce ? 0.4 : 0.85)); // robôs da arena já mandam o golpe com a defesa descontada (pvpGolpe)
  {
    const a = escudoSegura(P, v, emLuta());
    v -= a;
    if (a > 0) TX.push({ x: ecen(P)[0], y: ecen(P)[1] - 30, t: 'absorvido', c: '#ffe08a', t0: now, small: 1 });
  }
  if (v <= 0) return;
  P.hp -= v;
  P.hurtT = now;
  const [x, y] = ecen(P);
  TX.push({ x: x + rnd(-6, 6), y: y - 26, t: '-' + fmt(v), c: '#ff6b6b', t0: now });
  if (m && S.B.refl > 0) dmgMon(m, (v * S.B.refl) / 100, { col: '#ff9a7a', small: 1, ls: false });
  if (m && !P.tgt) {
    P.tgt = m;
    P.follow = RUN && RUN.mode === 'idle';
  }
  if (P.hp <= 0) playerDie(m);
}
function playerDie(m) {
  if (MAP && MAP.arena) {
    P.hp = 0;
    P.dead = true;
    P.deadT = now;
    P.tgt = null;
    P.path = null;
    log(ALLY.some(a => a.ah) ? 'Você caiu! Seus aliados continuam lutando.' : 'Você caiu na arena!', 'r');
    return;
  }
  P.hp = 0;
  P.dead = true;
  P.deadT = now;
  P.tgt = null;
  P.path = null;
  P.gather = null;
  uiDead(true);
  /* quem cai várias vezes seguidas (descendo os andares) só perde experiência na primeira */
  const seg = now - (P0DIE.t || -1e9) < 300000;
  P0DIE.t = now;
  /* tentar de novo o andar em que já caiu não cobra experiência outra vez */
  const lost =
    seg || (RUN && RUN.caiuEm === RUN.floor) || (m && (m.iv || m.wb))
      ? 0
      : Math.min(CH.xp, Math.floor(xpFor(CH.lvl) * 0.1));
  CH.xp -= lost;
  log(`Você caiu${m ? ' diante de ' + m.M.n : ''}.${lost ? ` Perdeu ${fmt(lost)} de experiência.` : ''}`, 'r');
  const run = RUN;
  setTimeout(() => {
    uiDead(false);
    if (!CH || !P || !P.dead || RUN !== run) return;
    if (RUN) renasce();
    else {
      P.dead = false;
      P.deadT = 0;
      enterCity();
      P.hp = STATS.mhp;
      P.mp = STATS.mmp;
    }
  }, 2600);
}
const P0DIE = { t: 0 };
/* morreu na dungeon (qualquer uma, Manual ou Idle): renasce nela, no último andar vencido, e fica repetindo lá. Caiu de novo: desce mais um */
function renasce() {
  const grupo = typeof OL !== 'undefined' && OL.dg,
    de = RUN.floor;
  RUN.deaths++;
  RUN.kills = 0;
  /* em grupo ninguém recomeça o andar ao cair: volta para a entrada e a luta continua para todos.
     Antes, quando caía quem abriu a dungeon, o andar inteiro era montado de novo (chefe com a vida cheia
     e uma travada para o grupo todo) */
  if (grupo && (OL.dg.role === 'guest' || (OL.dg.guests && OL.dg.guests.size))) {
    const f = MAP.start;
    Object.assign(P, {
      dead: false,
      deadT: 0,
      x: f[0],
      fx: f[0],
      y: f[1],
      fy: f[1],
      hp: STATS.mhp,
      mp: STATS.mmp,
      moving: false,
    });
    return;
  }
  if (!grupo && !RUN.d.mina) {
    RUN.floor = Math.max(1, de - 1);
    /* v148: repete o andar de baixo 1, 2, 4 e no máximo 8 vezes, e tenta subir de novo sozinho.
       Antes ficava preso para sempre, até a pessoa achar o botão */
    RUN.quedas = RUN.caiuEm === de ? RUN.quedas + 1 : 1;
    RUN.caiuEm = de;
    RUN.segura = Math.min(8, 2 ** (RUN.quedas - 1));
  }
  if (CH.idle) CH.idle.floor = RUN.floor;
  loadFloor();
  uiTrava();
  if (RUN.d.guilda) return;
  if (!grupo && !RUN.d.mina)
    log(
      de > 1
        ? `Você renasceu no andar ${RUN.floor}, o último que venceu. ${CH.set.trava ? 'Ele está travado por você.' : `Vença ele ${RUN.segura === 1 ? 'mais uma vez' : `mais ${pl(RUN.segura, 'vez', 'vezes')}`} e a subida continua sozinha.`}`
        : 'Você renasceu no andar 1.',
      'b',
    );
}
/* o andar está travado? pelo jogador (CH.set.trava) ou porque ele caiu (RUN.segura) */
const andarPreso = () => !!(RUN && !RUN.d.mina && (RUN.d.guilda || CH.set.trava || RUN.segura));
/* repete o andar. No andar do chefe ele só volta depois de vencer a leva de monstros */
function repeteAndar() {
  RUN.kills = 0;
  RUN.voltas = (RUN.voltas || 0) + 1;
  if (RUN.floor % FLOORS_PER !== 0 && !RUN.d.guilda) return;
  if (RUN.espera || (RUN.d.guilda && !RUN.gch)) {
    RUN.espera = 0;
    RUN.gch = 1;
    spawnBoss();
  } else {
    RUN.espera = 1;
    RUN.gch = 0;
  }
}
function killMon(m) {
  if (m.ah) {
    arDown(m);
    return;
  }
  $set_MONS(MONS.filter(x => x !== m));
  CORPSES.push({ ...m, deadT: now, moving: false });
  if (P && P.tgt === m) {
    P.lastTgt = m;
    P.tgt = null;
  }
  CH.kills++;
  track('kill');
  TUTS.kills++;
  if (m.boss || Math.random() < 0.25) sfx(m.boss ? 'evil' : 'die', 0.6);
  const B = STATS.B,
    gold = m.gold * (1 + B.gold / 100) * evMul('gold'),
    xp =
      evMul('xp') *
      m.xp *
      (1 + B.xp / 100) *
      xpPenalty(m.lvl, CH.lvl) *
      ADMF.xp *
      (RUN && RUN.d.guilda ? 2.5 : 1) *
      (typeof partyXpMul === 'function' && !m.dummy ? partyXpMul() : 1);
  const deNovo = !!(RUN && RUN.d.prova && CH.prova && CH.prova[CH.spec]),
    online = colheOn(); // v181: quem dá o prêmio é o servidor (rede/colheita.js)
  if (online)
    colhe(m, {
      p: RUN ? '' : MAP && (MAP.rota || MAP.gruta) ? 'estrada' : 'fora',
      pm: typeof partyXpMul === 'function' && !m.dummy ? partyXpMul() : 1,
      novo: deNovo,
    });
  else {
    CH.gold += gold;
    gainXp(xp);
  }
  if (RUN) {
    if (!online) {
      RUN.gold += gold;
      RUN.xp += xp;
    }
    RUN.killsTotal++;
  }
  const [x, y] = efeet(m);
  TX.push({ x, y: y - 50 * m.scale, t: '+' + fmt(gold) + ' ouro', c: '#f2c94c', t0: now, small: 1 });
  const chance = m.boss ? 1 : Math.min(1, 0.055 * (1 + (B.mf + (m.heroic || 0)) / 200) * ADMF.drop * evMul('drop'));
  const guilda = !!(RUN && RUN.d.guilda); // expedição da guilda: só ouro e experiência
  if (!online && Math.random() < chance) dropItem(m, {});
  if (guilda) {
    if (m.boss) track('boss');
  } else if (m.boss) {
    if (!online) {
      dropItem(m, { set: Math.random() < 0.35 });
      if (Math.random() < 0.5 * evMul('drop')) dropItem(m, {});
    }
    /* a prova já vencida pode ser refeita, mas não dá gema nem pet: em segundos se fazia outra e outra */
    if (!online && !deNovo) giveGem(ri(1, 2), 1);
    track('boss');
    if (RUN && !RUN.d.torre) tpEv('chefe', { tag: RUN.d.id });
    if (!online && !deNovo && Math.random() < 0.4 * evMul('drop')) petDrop(m.lvl > 500 ? 2 : 1, 0, 1);
  } else if (!online && RUN && Math.random() < 0.004 * evMul('drop')) petDrop(0, 0, 1);
  if (!online && RUN && RUN.d.id === 'natal' && Math.random() < 0.12) {
    CH.mats.presente = (CH.mats.presente || 0) + 1;
    log('Você recuperou um Presente Roubado!', 'y');
  }
  if (m.boss && RUN && RUN.d.id === 'natal' && !CH.pets.owned.rena) {
    CH.pets.owned.rena = { lvl: 1 };
    log('O Krampus deixou cair um sino… Cometa, a Rena, agora é seu pet!', 'y');
  }
  if (!RUN) return;
  storyEvent('kill', RUN.d.id, 1);
  if (m.boss) {
    RUN.bossAlive = false;
    RUN.boss = null;
    log(`${m.M.n} foi derrotado!`, 'p');
    storyEvent('boss', RUN.d.id);
    audioScene();
    RUN.venceuChefe = 1;
    if (dungeonDeItens() && !(OL.dg && OL.dg.role)) chefeCaiu(RUN.d.id, RUN.floor);
    nextFloor();
  } else if (!RUN.bossAlive) {
    RUN.kills++;
    if (RUN.kills >= RUN.fi.kills) {
      if (RUN.espera && RUN.floor % FLOORS_PER === 0 && !RUN.d.guilda) repeteAndar();
      else nextFloor();
    }
  }
}
function nextFloor() {
  const chefe = RUN.venceuChefe;
  RUN.venceuChefe = 0;
  if (andarPreso() && !(typeof gHost === 'function' && gHost())) {
    /* no andar do chefe, só a vitória sobre ele conta */
    if (RUN.segura && (chefe || RUN.floor % FLOORS_PER !== 0)) RUN.segura--;
    if (andarPreso()) {
      repeteAndar();
      uiTrava();
      if (chefe && CH.set.trava && !RUN.d.guilda && !(now - RUN.avisoT < 60000)) {
        RUN.avisoT = now;
        banner('Andar travado', 'Toque no cadeado para voltar a subir');
        log(`Você travou o andar ${RUN.floor}, por isso ele se repete. Toque em "Andar travado" para subir.`, 'w');
      }
      return;
    }
    log('Você venceu e volta a subir de andar.', 'b');
  }
  const next = floorInfo(RUN.d, RUN.floor + 1);
  if (CH.lvl < next.req && !livreNv()) {
    // nível baixo: continua no mesmo andar
    repeteAndar();
    if (!RUN.warnLvl || now - RUN.warnLvl > 60000) {
      RUN.warnLvl = now;
      banner('Andar bloqueado', `O próximo andar exige nível ${fmt(next.req)}`);
      log(`Para descer ao andar ${RUN.floor + 1} você precisa do nível ${fmt(next.req)}. Continue caçando aqui!`, 'w');
    }
    return;
  }
  RUN.floor++;
  RUN.kills = 0;
  track('floor');
  const best = CH.dung[RUN.d.id] || 0;
  if (RUN.floor > best) CH.dung[RUN.d.id] = RUN.floor;
  if (RUN.floor > RUN.caiuEm) RUN.caiuEm = RUN.quedas = 0;
  if (CH.idle) CH.idle.floor = RUN.floor;
  flash('#000000', 0.6);
  loadFloor();
  sfx('door');
  banner(
    `${RUN.fi.nome}${RUN.fi.c ? ' · ciclo ' + (RUN.fi.c + 1) : ''}`,
    `Monstros nível ${fmt(monLevel())}${RUN.floor % FLOORS_PER === 0 ? ' · CHEFE!' : ''}`,
  );
}

export { chefeDez, hurtPlayer, dmgMon, playerHit, rollDmg, escudoSegura, andarPreso, killMon, playerDie, nextFloor };
export function $set_dmgMon(v) {
  return (dmgMon = v);
}
export function $set_hurtPlayer(v) {
  return (hurtPlayer = v);
}
export function $set_playerDie(v) {
  return (playerDie = v);
}
export function $set_killMon(v) {
  return (killMon = v);
}
export function $set_nextFloor(v) {
  return (nextFloor = v);
}
