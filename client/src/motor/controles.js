import '../core/laco.js'; // ordem de carga
import { cheb, pick, T } from '../core/util.js';
import { P, $set_goal, now, RUN, MAP, CITIZ, NPCE, zoom, camY, camX } from '../core/estado.js';
import { CFG } from './audio.js';
import { FALA_POVO } from '../dados/falas.js';
import { findPath, isBlk, face, blocked } from '../jogo/mundo/mapas.js';
import { pontoLivre } from '../jogo/mundo/passo-livre.js';
import { openMines } from '../jogo/dungeon/minas.js';
import { setMode } from '../jogo/mundo/viagem.js';
import { nextTarget, usePot, castSkill } from '../jogo/combate/habilidades.js';
import { held, toggleSeguir, toggleAtk } from '../jogo/heroi/movimento.js';
import { MARCA, setTarget, monAt, toggleMacro, nearTarget } from '../jogo/combate/macro.js';
import { startGather } from '../jogo/profissoes/coleta.js';
import { walkToDoor, houseObjAt } from '../jogo/mundo/interiores.js';
import { openStation } from '../jogo/casa/casa.js';
import { startFishing } from '../jogo/profissoes/pesca.js';
import { openBarn, collectAnimal } from '../jogo/profissoes/animais.js';
import { cv } from './desenho/quadro.js';
import { log, uiCloseAll, uiPlaying, uiCloseTop } from '../interface/base.js';
import { openCasino } from '../interface/janelas/cassino.js';
import { uiMode } from '../interface/hud/hud.js';
import { openBag } from '../interface/janelas/mochila.js';
import { openWheel } from '../interface/janelas/roda.js';
import { openMissions } from '../interface/janelas/missoes.js';
import { openPets } from '../interface/janelas/pets.js';
import { openProf } from '../interface/janelas/profissoes.js';
import { openDungeons } from '../interface/janelas/dungeons.js';
import { openMap } from '../interface/janelas/mapa.js';
import { openNpc } from '../interface/janelas/npc.js';
import { openTravel } from '../interface/janelas/viagem.js';
import { openFishLog } from '../interface/janelas/pesca.js';
import { openPlot } from '../interface/janelas/horta.js';
import { openStory } from '../interface/janelas/historia.js';
import { olClickAt, openEmotes, openFriends } from '../rede/social.js';
import { esquiva } from '../jogo/combate/esquiva.js';
import { carinho, vaiTaverna, bolhaNpc } from '../jogo/mundo/vida-na-cidade.js';
/* =====================================================================
   ENTRADA — teclado (atalhos configuráveis no Menu → Atalhos), mouse e toque
   ===================================================================== */
const typing = e =>
  e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
/* ações e teclas padrão */
const ACTIONS = [
  ['up', 'Andar para cima', 'w'],
  ['down', 'Andar para baixo', 's'],
  ['left', 'Andar para a esquerda', 'a'],
  ['right', 'Andar para a direita', 'd'],
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => ['sk' + i, 'Habilidade ' + i, String(i % 10)]),
  ['potH', 'Poção de vida', 'q'],
  ['potM', 'Poção de mana', 'e'],
  ['target', 'Próximo alvo (Shift volta)', 'Tab'],
  ['near', 'Alvo mais perto', 'v'],
  ['macro', 'Ligar/desligar macro', 'x'],
  ['atk', 'Ligar/desligar ataque básico', 'c'],
  ['seguir', 'Ligar/desligar seguir o alvo', 'u'],
  ['esq', 'Esquiva (evita o golpe)', ' '],
  ['talk', 'Falar / interagir', 'f'],
  ['idle', 'Ligar/desligar idle', 'z'],
  ['bag', 'Mochila', 'i'],
  ['wheel', 'Roda de habilidades', 'r'],
  ['map', 'Mapa', 'm'],
  ['dung', 'Dungeons', 'g'],
  ['quest', 'Missões', 'j'],
  ['pets', 'Pets', 'p'],
  ['travel', 'Viagem (cidades)', 't'],
  ['story', 'História', 'h'],
  ['fish', 'Registro de pesca', 'k'],
  ['prof', 'Profissões', 'o'],
  ['friends', 'Amigos', 'l'],
  ['emote', 'Emotes', 'b'],
];
const MOVE_TOK = { up: 'pu', down: 'pd', left: 'pl', right: 'pr' },
  ARROWS = { ArrowUp: 'pu', ArrowDown: 'pd', ArrowLeft: 'pl', ArrowRight: 'pr' };
function keyOf(a) {
  const d = ACTIONS.find(x => x[0] === a);
  return CFG.keys && a in CFG.keys ? CFG.keys[a] : d && d[2];
}
function normKey(k) {
  return k.length === 1 ? k.toLowerCase() : k;
}
function actionFor(k) {
  k = normKey(k);
  for (const [a] of ACTIONS) if (normKey(keyOf(a) || '') === k) return a;
  return null;
}
const keyLabel = k =>
  ({
    ' ': 'Espaço',
    Tab: 'Tab',
    Escape: 'Esc',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Enter: 'Enter',
    Shift: 'Shift',
  })[k] || (k || '—').toUpperCase();
const KEYTOK = {};
addEventListener('keydown', e => {
  if (typing(e) || !P || !uiPlaying() || REBIND) return;
  if (e.key === 'Escape') {
    if (!uiCloseTop()) P.tgt = null;
    return;
  }
  /* com Alt, alguns teclados mandam um símbolo no lugar da letra: vale a tecla apertada */
  const tk = e.altKey && /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : e.key,
    tok = ARROWS[tk] || MOVE_TOK[actionFor(tk)];
  if (tok && e.altKey) {
    // Alt + direção: só vira, sem andar
    e.preventDefault();
    if (!P.dead && !P.moving) P.dir = { pd: 0, pu: 1, pl: 2, pr: 3 }[tok];
    return;
  }
  if (tok) {
    e.preventDefault();
    KEYTOK[e.key] = tok;
    if (!held.includes(tok)) held.push(tok);
    return;
  }
  const a = actionFor(e.key);
  if (!a) return;
  if (a === 'target' || a === 'talk' || a === 'esq') e.preventDefault();
  if (a === 'esq' && e.repeat) return;
  if (a.startsWith('sk')) {
    castSkill(+a.slice(2) - 1);
    return;
  }
  const run = {
    potH: () => usePot('h'),
    potM: () => usePot('m'),
    target: () => nextTarget(e.shiftKey ? 1 : 0),
    near: nearTarget,
    macro: () => toggleMacro(),
    atk: () => toggleAtk(),
    seguir: () => toggleSeguir(),
    esq: () => esquiva(),
    friends: () => openFriends(),
    emote: () => openEmotes(),
    talk: () => {
      const n = NPCE.find(n => !n.dentro && cheb(P, n) <= (n.alc || 1));
      if (n) {
        face(P, n);
        openNpc(n);
      }
    },
    idle: () => {
      if (RUN) {
        setMode(RUN.mode === 'idle' ? 'manual' : 'idle');
        uiMode();
      }
    },
    bag: openBag,
    wheel: openWheel,
    map: openMap,
    dung: openDungeons,
    quest: openMissions,
    pets: () => openPets(),
    travel: openTravel,
    story: openStory,
    fish: openFishLog,
    prof: () => openProf(),
  }[a];
  if (run) run();
});
addEventListener('keyup', e => {
  const t = KEYTOK[e.key] || KEYTOK[e.key.toLowerCase()] || KEYTOK[e.key.toUpperCase()];
  for (const k of [e.key, e.key.toLowerCase(), e.key.toUpperCase()]) delete KEYTOK[k];
  if (t && !Object.values(KEYTOK).includes(t)) {
    const j = held.indexOf(t);
    if (j >= 0) held.splice(j, 1);
  }
});
/* o Alt sozinho não pode abrir o menu do navegador no meio do jogo */
addEventListener('keyup', e => {
  if (e.key === 'Alt' && P && uiPlaying()) e.preventDefault();
});
addEventListener('blur', () => {
  held.length = 0;
  for (const k in KEYTOK) delete KEYTOK[k];
});
let REBIND = null;
cv.addEventListener('pointerdown', e => {
  if (!P || P.dead || !uiPlaying()) return;
  const r = cv.getBoundingClientRect(),
    wx = camX + (e.clientX - r.left) / zoom,
    wy = camY + (e.clientY - r.top) / zoom,
    tx = Math.floor(wx / T),
    ty = Math.floor(wy / T);
  if (P.emo) P.emo = null;
  const m = monAt(wx, wy, e.pointerType === 'touch' ? 16 : 8);
  if (m) {
    if (e.ctrlKey && MARCA.poe && MARCA.poe(m)) return; // Ctrl + clique: o líder marca o alvo do grupo
    P.gather = null;
    setTarget(m);
    return;
  }
  const n = NPCE.find(n => !n.dentro && n.x === tx && (n.y === ty || n.y === ty + 1));
  if (n) {
    walkToNpc(n);
    return;
  }
  if (typeof olClickAt === 'function' && olClickAt(tx, ty, wx, wy)) return;
  const ca = CITIZ.find(n => n.animal && Math.abs(n.x - tx) <= 1 && (n.y === ty || n.y === ty + 1));
  if (ca) {
    walkToNode({ k: 'animal', e: ca, x: ca.x, y: ca.y });
    return;
  }
  const bi = CITIZ.find(
    n => n.bicho && Math.abs(n.x - tx) <= (e.pointerType === 'touch' ? 1 : 0) && (n.y === ty || n.y === ty + 1),
  );
  if (bi) {
    bi.lastStep = now + 6000;
    cheb(P, bi) <= 1 ? carinho(bi) : walkToNode({ k: 'bicho', e: bi, x: bi.x, y: bi.y });
    return;
  }
  const c = CITIZ.find(n => n.x === tx && (n.y === ty || n.y === ty + 1));
  if (c) {
    bolhaNpc(c, pick(FALA_POVO), 1);
    return;
  }
  if (MAP.nodes) {
    const nd = MAP.nodes.find(n => n.x === tx && (n.y === ty || n.y === ty + 1));
    if (nd) {
      walkToNode(nd);
      return;
    }
  }
  {
    const hd = houseObjAt(wx, wy);
    if (hd) {
      walkToDoor(hd);
      return;
    }
  }
  if (MAP.portals) {
    const pt = MAP.portals.find(p => Math.abs(tx - p.x) <= 2 && ty >= p.y - 4 && ty <= p.y);
    if (pt) {
      walkToPortal(pt);
      return;
    }
  }
  if (MAP.portal && Math.abs(tx - MAP.portal.tx) <= 2 && ty >= MAP.portal.ty - 4 && ty <= MAP.portal.ty) {
    openDungeons();
    return;
  }
  if (RUN && RUN.mode === 'idle') {
    setMode('manual');
    uiMode();
  }
  P.follow = false;
  P.talk = null;
  P.gather = null;
  P.house = null;
  if (!blocked(tx, ty, P)) {
    $set_goal({ x: tx, y: ty });
    P.path = findPath(P.x, P.y, (x, y) => x === tx && y === ty);
    /* vai até o ponto clicado, e não até o meio do quadro */
    if (P.path)
      P.path.length
        ? (([u]) => u.x === tx && u.y === ty && Object.assign(u, pontoLivre(tx, ty, wx / T - 0.5, wy / T - 0.7)))(
            P.path.slice(-1),
          )
        : P.path.push({ x: tx, y: ty, ...pontoLivre(tx, ty, wx / T - 0.5, wy / T - 0.7) });
  } else {
    $set_goal(null);
    P.path = findPath(P.x, P.y, (x, y) => Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= 1);
  }
});
const WALK = { to: null, t0: 0 };
function walkToNpc(n) {
  if (!P || P.dead || !n) return;
  if (n.dentro) return vaiTaverna(n);
  uiCloseAll();
  WALK.to = n;
  WALK.t0 = now;
  if (cheb(P, n) <= (n.alc || 1)) {
    face(P, n);
    openNpc(n);
    return;
  }
  P.talk = n;
  P.follow = false;
  $set_goal(null);
  P.gather = null;
  P.path = findPath(P.x, P.y, (x, y) => cheb({ x, y }, n) <= (n.alc || 1), 48000);
  if (!P.path) {
    P.talk = null;
    log('Não encontrei um caminho até ' + n.n + '.', 'r');
  }
}
function walkToNode(nd) {
  const t = { node: 1, ...nd };
  if (cheb(P, nd) <= 1) {
    useNode(nd);
    return;
  }
  P.talk = t;
  P.follow = false;
  $set_goal(null);
  P.path = findPath(P.x, P.y, (x, y) => cheb({ x, y }, nd) <= 1 && !isBlk(x, y), 48000);
  if (!P.path) P.talk = null;
}
/* chegou num ponto de coleta: pesca, horta ou coleta normal */
function useNode(n) {
  if (n.k === 'bicho') {
    carinho(n.e);
    return;
  }
  if (n.k === 'animal') {
    collectAnimal(n.e);
    return;
  }
  if (n.k === 'celeiro') {
    openBarn();
    return;
  }
  if (n.k === 'st') {
    openStation(n.st);
    return;
  }
  if (n.k === 'afkmin') {
    openMines();
    return;
  }
  if (['dados', 'cartas', 'roleta'].includes(n.k)) openCasino(n.k);
  else if (n.k === 'pesca') startFishing(n);
  else if (n.k === 'horta') openPlot(n.i);
  else startGather(n);
}
function walkToPortal(p) {
  if (cheb(P, { x: p.x, y: p.y + 1 }) <= 1) {
    openTravel();
    return;
  }
  P.talk = { portal: 1, x: p.x, y: p.y + 1 };
  P.follow = false;
  $set_goal(null);
  P.path =
    findPath(P.x, P.y, (x, y) => cheb({ x, y }, P.talk) <= 0, 48000) ||
    findPath(P.x, P.y, (x, y) => cheb({ x, y }, P.talk) <= 1, 9000);
}

export { walkToNode, WALK, useNode, keyOf, keyLabel, walkToNpc, normKey, ACTIONS, ARROWS, REBIND, typing };
export function $set_REBIND(v) {
  return (REBIND = v);
}
export function $set_useNode(v) {
  return (useNode = v);
}
