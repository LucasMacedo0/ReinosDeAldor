import '../combate/habilidades.js'; // ordem de carga
import { cheb, pick, T, D4 } from '../../core/util.js';
import { STATS, PERTO } from '../../regras/atributos.js';
import { CH, saveAcct, ADMF } from '../../servicos/conta.js';
import { PVP_MP, PVP_REGEN } from '../../dados/balanceamento-pvp.js';
import { MONS, P, now, dt, MAP, RUN, $set_lastRegen, lastRegen, $set_goal, goal } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { FX, efeet, FXP } from '../../motor/efeitos/particulas.js';
import { BAS3 } from '../../motor/magias/receitas.js';
import { findPath, vendo, alcanca, blocked, face } from '../mundo/mapas.js';
import { sincroniza, levanta, andaLivre, segueTrilha, para, deslize } from '../mundo/passo-livre.js';
import { mineTick } from '../dungeon/minas.js';
import { leaveRun } from '../mundo/viagem.js';
import { playerHit } from '../combate/dano.js';
import { castSkill, skillList, emLuta, usePot, raioExtra, nearest } from '../combate/habilidades.js';
import { MACRO, MARCA } from '../combate/macro.js';
import { updGather } from '../profissoes/coleta.js';
import { houseTick, enterHouse, doorAt } from '../mundo/interiores.js';
import { ARN } from '../combate/arena.js';
import { WALK, useNode } from '../../motor/controles.js';
import { log } from '../../interface/base.js';
import { openDungeons } from '../../interface/janelas/dungeons.js';
import { openNpc } from '../../interface/janelas/npc.js';
import { openTravel } from '../../interface/janelas/viagem.js';
import { CE } from '../../adm/editores/cidade.js';
import { olAct, lutaValendo, OL } from '../../rede/online.js';
import { qkDots } from '../../rede/social.js';
import { skOk } from './mestres.js';
/* ---------------- jogador ---------------- */
const KD = {
  ArrowUp: [0, -1],
  w: [0, -1],
  W: [0, -1],
  ArrowDown: [0, 1],
  s: [0, 1],
  S: [0, 1],
  ArrowLeft: [-1, 0],
  a: [-1, 0],
  A: [-1, 0],
  ArrowRight: [1, 0],
  d: [1, 0],
  D: [1, 0],
  pu: [0, -1],
  pd: [0, 1],
  pl: [-1, 0],
  pr: [1, 0],
};
const held = [];
/* direcional de arrastar: qualquer ângulo. k = quanto a pessoa empurrou (de leve, o herói vai mais devagar) */
const DIREC = { on: 0, x: 0, y: 0, k: 1 };
/* para onde a pessoa aponta agora: [x, y, força] com tamanho 1, ou null. Duas teclas juntas = diagonal */
function rumoAtual() {
  if (!held.length) return null;
  if (DIREC.on) return [DIREC.x, DIREC.y, DIREC.k];
  let x = 0,
    y = 0;
  for (const t of new Set(held)) {
    x += (KD[t] || [0, 0])[0];
    y += (KD[t] || [0, 0])[1];
  }
  /* teclas opostas: vale a última */
  const u = KD[held[held.length - 1]] || [0, 0];
  if (!x && u[0]) x = u[0];
  if (!y && u[1]) y = u[1];
  x = Math.sign(x);
  y = Math.sign(y);
  const n = Math.hypot(x, y);
  return n ? [x / n, y / n, 1] : null;
}
/* o mesmo, em oito direções: a esquiva e os saltos vão por quadro */
function rumo8() {
  const r = rumoAtual();
  return r ? [Math.abs(r[0]) > 0.38 ? Math.sign(r[0]) : 0, Math.abs(r[1]) > 0.38 ? Math.sign(r[1]) : 0] : null;
}
/* vai por este caminho até a próxima decisão, daqui a pouco */
function segue(p) {
  P.seg = p;
  P.segT = now + 150;
}
const stepDur = () =>
  (((P.tb.some(b => b.b.spd && b.until > now) ? 143 : 214) / ADMF.spd) * (P.slowT > now ? 1.7 : 1)) /
  (1 +
    (((STATS && STATS.mspd) || 0) +
      (MAP && MAP.kind === 'city' && !MAP.arena ? 25 : 0) +
      (RUN && !emLuta() && PERTO.dano[CH.cls] ? PERTO.mv : 0)) /
      100);
/* ataque básico automático: ligado, o herói vai até o alvo e bate; desligado, só as habilidades atacam (no idle ele sempre bate) */
const atkAuto = () => CH.set.autoAtk !== false || (RUN && RUN.mode === 'idle');
function toggleAtk() {
  if (!CH) return;
  CH.set.autoAtk = CH.set.autoAtk === false;
  const on = CH.set.autoAtk;
  log(
    on
      ? 'Ataque básico ligado: o herói bate sozinho, parado ou andando.'
      : 'Ataque básico desligado: agora só as suas habilidades atacam.',
    on ? 'b' : 'w',
  );
  sfx('click');
  if (typeof qkDots === 'function') qkDots();
  saveAcct();
}
/* seguir o alvo: desligado, o herói nunca anda sozinho atrás do inimigo (no idle ele sempre anda) */
function toggleSeguir() {
  if (!CH) return;
  const on = (CH.set.seguir = CH.set.seguir === false);
  if (!on && P && P.follow) P.path = null;
  log(
    on
      ? 'Seguir o alvo ligado: o herói vai atrás do inimigo.'
      : 'Seguir o alvo desligado: o herói fica onde você parar e só ataca quem estiver ao alcance.',
    on ? 'b' : 'w',
  );
  sfx('click');
  if (typeof qkDots === 'function') qkDots();
  saveAcct();
}
/* Floresta de Cabeça para Baixo: por alguns segundos os passos saem ao contrário */
const INVERTE = { ate: 0 },
  trocado = r => (r && now < INVERTE.ate && MAP && MAP.quest9 ? [-r[0], -r[1], r[2]] : r);
function updPlayer() {
  if (!P || P.dead) return;
  sincroniza();
  if (P.emo && (P.moving || now - P.atkT < 60)) P.emo = null;
  const S = STATS,
    R = S.C.range;
  if (P.tgt && (P.tgt.hp <= 0 || !MONS.includes(P.tgt))) P.tgt = null;
  const idle = RUN && RUN.mode === 'idle';
  /* andar solto (v164): aqui se decide para onde ir; quem mexe o herói é o passo-livre.js */
  const vel = 1 / stepDur(),
    r = P.presoT > now ? null : trocado(rumoAtual());
  let andou = 0;
  if (P.saida && (r || P.seg || (P.path && P.path.length))) levanta();
  P.ritmo = 1;
  if (P.presoT > now) P.seg = null;
  else if (deslize()) andou = 1;
  else if (r) {
    P.path = null;
    P.talk = null;
    P.gather = null;
    P.seg = null;
    $set_goal(null);
    P.ritmo = r[2];
    const y0 = P.ly;
    andou = andaLivre(r[0], r[1], vel * r[2] * dt);
    if (r[1] < -0.6 && Math.abs(P.ly - y0) < 0.002) {
      const dr = doorAt(P.x, P.y);
      if (dr) enterHouse(dr);
    }
  } else if (P.seg && now < P.segT && segueTrilha(P.seg, vel)) andou = 1;
  else {
    P.seg = null;
    if (idle && idleAI()) {
    } else if (P.path && P.path.length) {
      if (cheb(P, P.path[0]) > 1 && P.fio !== P.path)
        P.path = null; // o caminho saía de outro lugar: ficou velho
      else if (segueTrilha(P.path, vel)) andou = 1;
      else
        P.path = goal
          ? findPath(P.x, P.y, (x, y) => x === goal.x && y === goal.y)
          : P.talk
            ? findPath(P.x, P.y, (x, y) => cheb({ x, y }, P.talk) <= (P.talk.alc || 1))
            : null;
      if (P.path && !P.path.length) $set_goal(null);
    } else if (P.talk) {
      const n = P.talk;
      P.talk = null;
      if (n.portal) {
        if (cheb(P, n) <= 1) openTravel();
      } else if (n.node) {
        if (cheb(P, n) <= 1) useNode(n);
      } else if (cheb(P, n) <= (n.alc || 1)) {
        face(P, n);
        openNpc(n);
      } else if (n.kind === 'n' && n.cx != null && now - (WALK.t0 || 0) < 60000) {
        P.talk = n;
        P.path = findPath(P.x, P.y, (x, y) => cheb({ x, y }, n) <= (n.alc || 1), 48000);
        if (!P.path) P.talk = null;
      }
    } else if (
      P.tgt &&
      P.follow &&
      (idle || CH.set.seguir !== false) &&
      (atkAuto() || MACRO.on) &&
      !alcanca(P, P.tgt, R)
    ) {
      const tg = P.tgt,
        p = findPath(
          P.x,
          P.y,
          (x, y) => Math.max(Math.abs(x - tg.x) - (tg.rx || 0), Math.abs(y - tg.y)) <= R && vendo({ x, y }, tg),
          2500,
        );
      if (p && p.length) segue(p);
    }
    if (P.seg) andou = segueTrilha(P.seg, vel) ? 1 : 0;
  }
  if (!andou) para();
  /* ligado, o ataque básico não para enquanto o herói anda: se o alvo ficou longe (ou não há alvo), bate em quem estiver ao alcance */
  if (atkAuto() && P.moving && (!P.tgt || !alcanca(P, P.tgt, R)) && !(P.tgt && (P.tgt.pvp || P.tgt.bt || P.tgt.rd))) {
    const q = nearest(P, R, 1, m => !m.dummy)[0];
    if (q) {
      P.tgt = q;
      P.follow = false;
    }
  }
  if (
    P.tgt &&
    atkAuto() &&
    !(OL.pvp && ARN && ARN.w0 && !lutaValendo()) &&
    alcanca(P, P.tgt, R) &&
    now - P.lastAtk >= S.aspd
  ) {
    P.lastAtk = now;
    P.atkT = now;
    const m = P.tgt;
    face(P, m);
    const f = BAS3[CH.cls] || FXP.slash;
    if (typeof olAct === 'function') olAct('0', [m]);
    setTimeout(
      () => {
        if (m.hp > 0 && P)
          f(P, m, null, () => {
            playerHit(m, 1);
            raioExtra(m);
          });
      },
      Math.min(160, S.aspd * 0.4),
    );
  }
  if (idle) {
    if (CH.set.autoPot && P.hp < S.mhp * 0.4) usePot('h', 1);
    if (CH.set.autoPot && P.mp < S.mmp * 0.2) usePot('m', 1);
    if (!MACRO.on) autoSkills();
  }
  if (P.gather) {
    updGather();
    P.semMina = 0;
  } else if (CH.afkMine && now - (P.semMina = P.semMina || now) > 60000) {
    /* longe da pedra há um minuto: não está mais minerando. Antes contava até com o jogo fechado, horas depois */
    CH.afkMine = null;
  }
  houseTick();
  mineTick();
  if (now - lastRegen >= 1000) {
    $set_lastRegen(now);
    const city = MAP.kind === 'city' && !MAP.arena;
    if (emLuta()) {
      P.hp = Math.min(S.mhp, P.hp + (S.mhp * (Math.min(PVP_REGEN, (S.B.regen || 0) - S.TB.regen) + S.TB.regen)) / 100);
      P.mp = Math.min(S.mmp, P.mp + S.mmp * PVP_MP.volta * (1 + S.B.mpr / 100));
    } else
      ((P.hp = Math.min(S.mhp, P.hp + S.mhp * (city ? 0.06 : 0.006 + (S.B.regen || 0) / 100))),
        (P.mp = Math.min(S.mmp, P.mp + S.mmp * (city ? 0.12 : 0.05) * (1 + S.B.mpr / 100))));
  }
  if (RUN && MAP.exit && P.x === MAP.exit[0] && P.y === MAP.exit[1] && !idle && now - RUN.enterT > 1500) leaveRun();
  if (MAP.kind === 'city' && MAP.portal && cheb(P, { x: MAP.portal.tx, y: MAP.portal.ty }) <= 1 && !P.portalShown) {
    P.portalShown = 1;
    openDungeons();
  }
  if (MAP.kind === 'city' && MAP.portal && cheb(P, { x: MAP.portal.tx, y: MAP.portal.ty }) > 2) P.portalShown = 0;
  if (MAP.kind === 'city' && MAP.portals && !CE.on) {
    const near = MAP.portals.find(p => P.x === p.x && P.y === p.y + 1);
    if (near && !P.cportal) {
      P.cportal = 1;
      openTravel();
    } else if (!near) P.cportal = 0;
  }
}
function idleAI() {
  const [px, py] = efeet(P);
  const danger = FX.tele.find(t => {
    const dx = px - t.x,
      dy = (py - t.y) / 0.55;
    return dx * dx + dy * dy <= (t.r + 10) ** 2;
  });
  if (danger) {
    const o = D4.map(([dx, dy]) => ({ x: P.x + dx, y: P.y + dy })).filter(p => !blocked(p.x, p.y, P));
    const best = o.sort(
      (a, b) =>
        Math.hypot(b.x * T - danger.x, (b.y * T - danger.y) / 0.55) -
        Math.hypot(a.x * T - danger.x, (a.y * T - danger.y) / 0.55),
    )[0];
    if (best) {
      P.path = null;
      segue([best]);
      return true;
    }
  }
  /* alvo: quem já está ao alcance vem primeiro; senão, o de caminho mais curto. Refaz a escolha o tempo todo. */
  const R = STATS.C.range,
    /* chefe em campo: é nele que o herói bate. Os monstros que voltam só entram se não der para chegar no chefe */
    /* a caveira do líder vem antes de tudo */
    chefe =
      (MARCA.n && MONS.find(m => m.nid === MARCA.n && m.hp > 0)) ||
      (RUN && RUN.bossAlive && RUN.boss && RUN.boss.hp > 0 ? RUN.boss : null);
  if (chefe && !(chefe.semRota > now)) {
    if (alcanca(P, chefe, R)) {
      P.tgt = chefe;
      P.follow = true;
      P.path = null;
      return false;
    }
    const p = findPath(
      P.x,
      P.y,
      (x, y) => Math.max(Math.abs(x - chefe.x), Math.abs(y - chefe.y)) <= R && vendo({ x, y }, chefe),
      48000,
    );
    if (p && p.length) {
      P.tgt = chefe;
      P.follow = true;
      P.path = null;
      segue(p);
      return true;
    }
    chefe.semRota = now + 2000; // sem caminho agora: tenta de novo daqui a pouco
  }
  const near = MONS.filter(m => m.hp > 0 && !m.dummy && alcanca(P, m, R)).sort(
    (a, b) => Math.hypot(P.x - a.x, P.y - a.y) - Math.hypot(P.x - b.x, P.y - b.y) || a.hp - b.hp,
  )[0];
  if (near) {
    if (!P.tgt || !alcanca(P, P.tgt, R)) P.tgt = near;
    P.follow = true;
    P.path = null;
    return false;
  }
  if (MONS.length) {
    const hit = (x, y) =>
        MONS.find(
          m => m.hp > 0 && !m.dummy && Math.max(Math.abs(x - m.x), Math.abs(y - m.y)) <= R && vendo({ x, y }, m),
        ),
      p = findPath(P.x, P.y, (x, y) => !!hit(x, y), 6000);
    if (p && p.length) {
      const e = p[p.length - 1];
      P.tgt = hit(e.x, e.y);
      P.follow = true;
      P.path = null; // o caminho antigo saía de outro lugar: seguir ele daqui faria o herói pular
      segue(p);
      return true;
    }
    P.tgt = null;
  }
  if (!P.tgt && (!P.path || !P.path.length)) {
    /* nada por perto. Em grupo, vai para junto do companheiro mais próximo (é lá que está a luta); sozinho, ronda */
    const amigo =
      OL.dg && OL.rp.size
        ? [...OL.rp.values()].filter(e => cheb(e, P) > 3).sort((a, b) => cheb(a, P) - cheb(b, P))[0]
        : null;
    if (amigo) {
      const p = findPath(P.x, P.y, (x, y) => cheb({ x, y }, amigo) <= 2, 48000);
      if (p && p.length) P.path = p.slice(0, 10);
    } else if (MAP.spawns.length && !(OL.dg && OL.rp.size)) {
      const s = pick(MAP.spawns),
        p = findPath(P.x, P.y, (x, y) => x === s[0] && y === s[1], 3000);
      if (p && p.length) P.path = p.slice(0, 6);
    }
  }
  return false;
}
function autoSkills() {
  if (P.moving || now - (P.lastAuto || 0) < 350) return;
  P.lastAuto = now;
  const L = skillList();
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i];
    if (!s || !skOk(s) || (P.cds[s.id] || 0) > now) continue;
    if (['heal', 'hot', 'shield'].includes(s.k) && P.hp > STATS.mhp * 0.65) continue;
    if (s.k === 'buff' && !MONS.some(m => cheb(P, m) <= 6)) continue;
    if (s.healPct && P.hp > STATS.mhp * 0.5 && !MONS.some(m => m.boss)) continue;
    if (castSkill(i, 1)) return;
  }
}

export { INVERTE, held, KD, DIREC, rumo8, toggleSeguir, toggleAtk, stepDur, updPlayer };
export function $set_updPlayer(v) {
  return (updPlayer = v);
}
