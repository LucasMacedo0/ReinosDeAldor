import '../interface/hud/direcional.js'; // ordem de carga
import { clamp, pick, $ } from '../core/util.js';
import { calcStats, monStats } from '../regras/atributos.js';
import { itemScore, genItem } from '../regras/itens.js';
import { ADMF, CH, ACCT } from '../servicos/conta.js';
import { MONSTERS } from '../dados/monstros.js';
import { SLOTS, GEMS } from '../dados/itens.js';
import { dgNova } from '../dados/dungeons/niveis.js';
import { DUNGEONS } from '../dados/dungeons/dungeons.js';
import { P, now } from '../core/estado.js';
import { ring, burst, proj, rnd, efeet } from '../motor/efeitos/particulas.js';
import { ent } from '../jogo/mundo/mapas.js';
import { monSprite } from '../jogo/combate/monstros.js';
import { typing } from '../motor/controles.js';
import { SCREEN, log, ic } from '../interface/base.js';
import { runCmd } from './comandos.js';
import { openAdm } from './painel.js';
import { closeCityEd } from './editores/cidade.js';
/* =====================================================================
   MODO ADM · base — botão, campo de /comando e funções de apoio.
   Os outros arquivos de js/adm/ fazem: commands (lista de comandos),
   panel (painel com abas), editor_dungeon, editor_city, editor_monster,
   sprite_import (imagem → monstro), theme (cores da interface), accounts.
   Só aparece para contas marcadas como ADM.
   Conta padrão: usuário adm123 · senha adm123
   AVISO: enquanto o jogo roda só no navegador, esta proteção serve para
   testes. A proteção real exige servidor (veja a conversa).
   ===================================================================== */
const ADM_LS = { d: 'aldor-adm-dungeons', m: 'aldor-adm-mons', c: 'aldor-adm-city' };
const lsGet = (k, d) => {
  try {
    const v = JSON.parse(localStorage.getItem(k));
    return v ?? d;
  } catch (e) {
    return d;
  }
};
const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    admMsg('Não foi possível salvar no navegador.', 'r');
  }
};
const isAdm = () => !!(ACCT && ACCT.adm);
const LPC_SPR = []; // (as folhas LPC antigas foram trocadas pela arte própria em assets/mon)
/* ---------- aplica edições salvas (monstros, dungeons, cidade) ---------- */
const DUN_ORIG = JSON.parse(JSON.stringify(DUNGEONS)),
  MON_ORIG = JSON.parse(JSON.stringify(MONSTERS)); // originais, para voltar atrás ao vivo
for (const [k, v] of Object.entries(lsGet(ADM_LS.m, {}))) MONSTERS[k] = v;
for (const d of lsGet(ADM_LS.d, []).map(dgNova)) {
  const i = DUNGEONS.findIndex(x => x.id === d.id);
  if (i >= 0) DUNGEONS[i] = d;
  else DUNGEONS.push(d);
}
/* ---------- interface base ---------- */

$('res').insertAdjacentHTML(
  'beforebegin',
  `<button class="tb frame" id="admB" hidden aria-label="Painel ADM">${ic('crown')}<span class="lb">ADM</span></button>`,
);
$('hud').insertAdjacentHTML(
  'beforeend',
  `<form id="admCmd" hidden><input id="admIn" placeholder="/comando (Enter) — ex.: /nivel 500" autocomplete="off" aria-label="Comando ADM"><button>▶</button></form>
<div id="cityEd" class="frame" hidden></div>`,
);
$('view').insertAdjacentHTML('beforeend', `<div id="dunEd" hidden></div>`);
$('admB').onclick = () => openAdm();
function admShow() {
  const on = isAdm() && SCREEN === 'game';
  $('admB').hidden = !on;
  $('admCmd').hidden = !on;
  $('view').classList.toggle('isadm', on);
  if (!on && typeof closeCityEd === 'function') closeCityEd();
}
function admMsg(t, c = 'p') {
  log('[ADM] ' + t, c);
}
function need(city) {
  if (!CH || !P) {
    admMsg('Entre no jogo primeiro.', 'r');
    return false;
  }
  return true;
}
const admHist = [];
let admHi = 0;
$('admCmd').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('admIn').value.trim();
  if (!v) return;
  admHist.unshift(v);
  admHi = -1;
  runCmd(v);
  $('admIn').value = '';
});
$('admIn').addEventListener('keydown', e => {
  if (e.key === 'ArrowUp') {
    admHi = Math.min(admHist.length - 1, admHi + 1);
    $('admIn').value = admHist[admHi] || '';
    e.preventDefault();
  }
  if (e.key === 'Escape') $('admIn').blur();
});
addEventListener('keydown', e => {
  if (isAdm() && SCREEN === 'game' && e.key === 'Enter' && document.activeElement !== $('admIn') && !typing(e)) {
    $('admIn').focus();
    e.preventDefault();
  }
  if (isAdm() && SCREEN === 'game' && e.key === 'F10') {
    e.preventDefault();
    openAdm();
  }
});
/* ---------- auxiliares ---------- */
function admMon(key, x, y, lvl, boss) {
  const M = MONSTERS[key];
  if (!M) return null;
  const s = monStats(key, lvl, boss);
  return ent({
    kind: 'm',
    key,
    M,
    x,
    y,
    lvl,
    boss,
    hp: s.mhp,
    mhp: s.mhp,
    atk: s.atk,
    def: s.def,
    gold: s.gold,
    xp: s.xp,
    spr: monSprite(M),
    scale: M.scale || 1,
    fly: M.fly,
    aura: boss ? M.tint || '#ff4d4d' : null,
    anim: 'slash',
    home: { x, y },
    lastStep: now,
    lastAtk: now + 600,
    slow: 0,
    dots: [],
    bossT: boss && M.boss ? M.boss.map(b => now + b.every) : null,
    dir: 0,
  });
}
function fireworks(n = 12) {
  const [x, y] = efeet(P);
  for (let i = 0; i < n; i++)
    setTimeout(() => {
      const fx = x + rnd(-260, 260),
        fy = y - rnd(80, 260),
        c = pick(['#ff4d4d', '#ffd166', '#3ddc84', '#4da3ff', '#c58cff', '#ff8cf0']);
      proj(fx, y + 20, null, {
        style: 'star',
        col: c,
        fall: 1,
        dur: 500,
        tx: fx,
        ty: fy,
        size: 4,
        onHit: () => {
          burst(fx, fy, { n: 40, col: [c, '#ffffff'], spd: 260, life: 1100, size: 6, g: 80, flat: 1 });
          ring(fx, fy, { r: 70, col: c, life: 600, flat: 1 });
        },
      });
    }, i * 180);
}
function bestKit(L) {
  for (const s of SLOTS) {
    const it = genItem(L, CH.cls, { slot: s.id, r: 5 });
    it.ref = 15;
    it.sock = it.sock.map(() => pick(GEMS).id + '_5');
    CH.eq[s.id] = it;
  }
  calcStats(CH);
}
function autoEquip() {
  for (const s of SLOTS) {
    const best = CH.inv.filter(i => i.slot === s.id).sort((a, b) => itemScore(b) - itemScore(a))[0];
    if (best && (!CH.eq[s.id] || itemScore(best) > itemScore(CH.eq[s.id]))) {
      if (CH.eq[s.id]) CH.inv.push(CH.eq[s.id]);
      CH.eq[s.id] = best;
      CH.inv = CH.inv.filter(i => i !== best);
    }
  }
  calcStats(CH);
}
const RN = { comum: 0, incomum: 1, raro: 2, epico: 3, épico: 3, lendario: 4, lendário: 4, mitico: 5, mítico: 5 };
const rar = v => (isNaN(+v) ? (RN[String(v).toLowerCase()] ?? 5) : clamp(+v, 0, 5));
const tog = (k, v) => {
  ADMF[k] = v === undefined || v === '' ? (ADMF[k] ? 0 : 1) : +v ? 1 : 0;
  admMsg(`${k}: ${ADMF[k] ? 'ligado' : 'desligado'}`);
  return ADMF[k];
};

export {
  admMsg,
  admShow,
  autoEquip,
  isAdm,
  need,
  tog,
  fireworks,
  admMon,
  bestKit,
  rar,
  ADM_LS,
  lsSet,
  lsGet,
  MON_ORIG,
  DUN_ORIG,
};
export function $set_admShow(v) {
  return (admShow = v);
}
export function $set_admMsg(v) {
  return (admMsg = v);
}
