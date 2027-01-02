import '../casa/quintal-porao-visitas.js'; // ordem de carga
import { esc, $, fmt, cheb, pl } from '../../core/util.js';
import { STATS, atkRef, chefeRef, monStats } from '../../regras/atributos.js';
import { CH } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { MONSTERS } from '../../dados/monstros.js';
import { INVS, invCidade } from '../../compartilhado/invasao-motor.js';
import '../../dados/dungeons/niveis.js';
import { P, now, CORPSES, MONS, $set_MONS, TX, RUN, MAP } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { ensureSprites } from '../../motor/carregador.js';
import { poeH } from '../../motor/desenho/carimbos.js';
import { rnd, ecen, efeet, shake, flash } from '../../motor/efeitos/particulas.js';
import { ePuffs, eShock } from '../../motor/efeitos/pecas.js';
import { isBlk, move, ent } from '../mundo/mapas.js';
import { enterCity } from '../mundo/viagem.js';
import { monSprite, findFree } from '../combate/monstros.js';
import { $set_dmgMon, chefeDez, dmgMon } from '../combate/dano.js';
import { gainXp } from '../heroi/experiencia.js';
import { ARN } from '../combate/arena.js';
import { SCREEN, openWin, log, banner } from '../../interface/base.js';
import { OL, olSend } from '../../rede/online.js';
import { giveReward } from '../../rede/social.js';
import { PT } from '../../rede/partidas.js';
/* =====================================================================
   INVASÃO DA CIDADE — monstros atacam a Praça dos Fundadores em horários
   marcados. Quem manda é o motor (js/net/invasao_motor.js): no site ele
   roda no servidor e todos veem os mesmos monstros; sem servidor roda
   aqui mesmo. Este arquivo mostra os monstros, o painel e dá o prêmio.
   ===================================================================== */
const IV = { on: 0, c: 'aurora', pc: '', est: null, acc: {}, loc: null, prox: 0, horas: [], timer: 0 };
/* a cidade atacada desta vez (nome, praça e general) */
const ivC = () => INVS[IV.c] || INVS.aurora;
const ivAqui = () => MAP && MAP.kind === 'city' && !MAP.inside && !MAP.arena && MAP.id === IV.c && !PT && !RUN;
function ivRecv(m) {
  switch (m.k) {
    case 'prox':
      IV.prox = m.t0;
      IV.horas = m.horas || [];
      IV.pc = INVS[m.c] ? m.c : '';
      /* acabou de se conectar: se a invasão ainda existe, o servidor avisa em seguida. Se não, estes monstros não são de ninguém */
      if (IV.on && !IV.loc) {
        IV.on = 0;
        IV.est = null;
        IV.acc = {};
        if (MONS.some(q => q.iv)) $set_MONS(MONS.filter(q => !q.iv));
      }
      break;
    case 'aviso':
      if (INVS[m.c]) IV.pc = m.c;
      banner(
        'Invasão a caminho!',
        `Monstros chegam a ${(INVS[IV.pc] || ivC()).nome} em ${pl(m.min, 'minuto', 'minutos')}`,
      );
      log(
        `Uma invasão chega a ${(INVS[IV.pc] || ivC()).nome} em ${pl(m.min, 'minuto', 'minutos')}. Todos podem defender a cidade!`,
        'p',
      );
      sfx('bell');
      break;
    case 'ini':
      IV.on = 1;
      IV.est = null;
      IV.c = INVS[m.c] ? m.c : 'aurora';
      banner('Invasão!', `Defendam ${ivC().nome}!`);
      log(`${ivC().nome} está sendo atacada! Corram para a ${ivC().praca}.`, 'r');
      sfx('evil');
      flash('#ff2020', 0.25);
      shake(8);
      if (!ivAqui() && CH && !RUN && !PT && !ARN) ivConvite();
      break;
    case 'onda':
      if (ivAqui()) {
        banner(`Onda ${m.onda}`, m.n);
        sfx(m.chefe ? 'boss' : 'bell');
        if (m.chefe) {
          flash('#ff2020', 0.3);
          shake(12);
        }
      }
      break;
    case 'est':
      IV.on = 1;
      IV.est = { ...m, t: now };
      ivMonstros(m.M);
      break;
    case 'morre': {
      const q = MONS.find(z => z.iv === m.id);
      if (q) ivMorre(q, m.por === (OL.me || 0));
      break;
    }
    case 'fim':
      ivFim(m);
      break;
  }
  ivPainel();
}
function ivConvite() {
  log(`Clique em Viagem ou aperte T para ir a ${ivC().nome}.`, 'b');
}
/* iguala os monstros da tela aos do motor */
function ivMonstros(L) {
  if (!ivAqui() || !CH || !P) {
    if (MONS.some(m => m.iv)) $set_MONS(MONS.filter(m => !m.iv));
    return;
  }
  const vivos = new Set();
  for (const [id, key, x, y, h, b] of L) {
    vivos.add(id);
    let m = MONS.find(q => q.iv === id);
    const M = MONSTERS[key];
    if (!M) continue;
    if (!m) {
      const s = monStats(key, CH.lvl, !!b),
        f = isBlk(x, y) ? findFree(x, y) || [x, y] : [x, y];
      m = ent({
        kind: 'm',
        key,
        iv: id,
        M: {
          ...M,
          n: b ? ivC().gn : M.n,
          spd: 9e9,
          aspd: b ? 1900 : 1500,
          range: Math.min(M.range || 1, 4),
          boss: b
            ? [
                { k: 'circle', every: 4200, rad: 2.2, mult: 1.6 },
                { k: 'ring', every: 7000, rad: 3.4, mult: 1.8 },
              ]
            : [],
        },
        x: f[0],
        y: f[1],
        lvl: CH.lvl,
        boss: false,
        chefeIv: b,
        hp: s.mhp,
        mhp: s.mhp,
        atk: s.atk * 0.55,
        def: 0,
        gold: 0,
        xp: s.xp || 0,
        spr: monSprite(M),
        scale: (M.scale || 1) * (b ? 1.6 : 1),
        fly: M.fly,
        aura: b ? '#ff5a2a' : null,
        anim: 'slash',
        home: { x, y },
        lastStep: 9e15,
        lastAtk: now + rnd(300, 1200),
        slow: 0,
        dots: [],
        dir: 0,
      });
      if (b) chefeDez(m).bossT = m.M.boss.map((q, i) => now + 2500 + i * 1500);
      MONS.push(m);
      const [px, py] = efeet(m);
      eShock(px, py, 26, 'vinganca');
      ePuffs(px, py, 4, 14, '#2a1a24', '#5a3040');
      ensureSprites([M.spr]).then(() => (m.spr = monSprite(M)));
    }
    m.hp = Math.max(1, (m.mhp * h) / 1000);
    if (m.x !== x || m.y !== y) {
      if (isBlk(x, y)) continue;
      if (cheb(m, { x, y }) > 3) {
        m.x = m.fx = x;
        m.y = m.fy = y;
        m.moving = false;
      } else move(m, x, y, 620);
    }
  }
  for (const m of MONS.filter(q => q.iv && !vivos.has(q.iv))) ivMorre(m, 0);
}
function ivMorre(m, meu) {
  $set_MONS(MONS.filter(q => q !== m));
  CORPSES.push({ ...m, deadT: now, moving: false });
  if (P && P.tgt === m) {
    P.lastTgt = m;
    P.tgt = null;
  }
  if (m.meu > 0) {
    const xp = m.xp * (m.chefeIv ? 4 : 1);
    if (xp > 0) gainXp(xp);
    track('kill');
    CH.kills++;
    const [x, y] = efeet(m);
    TX.push({ x, y: y - 50, t: '+' + fmt(xp) + ' xp', c: '#d8b4ff', t0: now, small: 1 });
  }
}
{
  const d0 = dmgMon;
  $set_dmgMon(function (m, amount, o = {}) {
    if (!m || !m.iv) return d0(m, amount, o);
    if (m.hp <= 0) return 0;
    const v = amount;
    IV.acc[m.iv] = (IV.acc[m.iv] || 0) + v / (m.chefeIv ? chefeRef() : atkRef());
    m.meu = (m.meu || 0) + v;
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
    return v;
  });
}
setInterval(() => {
  const L = Object.entries(IV.acc);
  if (!L.length) return;
  IV.acc = {};
  if (IV.loc) for (const [id, d] of L) IV.loc.golpe(0, CH.name, +id, d);
  else olSend({ t: 'ivh', L: L.slice(0, 26).map(([id, d]) => [+id, Math.round(d * 100) / 100]) });
}, 300);
/* painel no alto da tela */
function ivPainel() {
  let el = $('ivH');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ivH';
    el.className = 'frame';
    el.hidden = true;
    $('hud').appendChild(el);
  }
  const e = IV.est;
  el.hidden = !(IV.on && e && ivAqui());
  if (el.hidden) return;
  const s = Math.max(0, Math.ceil((e.falta - (now - e.t)) / 1000));
  poeH(
    el,
    `<div class="iv1"><b>Invasão</b><span>${e.onda ? `onda ${e.onda} de ${e.de} · ${esc(e.n)}` : esc(e.n)}</span><i>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</i></div><div class="tb2"><i style="width:${e.defesa}%;background:${e.defesa > 50 ? '#5bd06a' : e.defesa > 25 ? '#f2c94c' : '#ef4444'}"></i><span>Defesa da praça ${e.defesa}%</span></div><small>${e.M.length ? `${e.M.length} monstro${e.M.length > 1 ? 's' : ''} na praça` : 'Preparem-se para a próxima onda'}</small>`,
  );
}
setInterval(() => {
  if (IV.on) ivPainel();
}, 500);
function ivFim(m) {
  IV.on = 0;
  IV.est = null;
  IV.loc = null;
  clearInterval(IV.timer);
  for (const q of MONS.filter(z => z.iv)) {
    $set_MONS(MONS.filter(z => z !== q));
    CORPSES.push({ ...q, deadT: now, moving: false });
  }
  if (!CH) return;
  const i = m.L.findIndex(q => q.id === (OL.me || 0)),
    eu = m.L[i];
  log(
    m.win ? `${ivC().nome} venceu a invasão!` : 'Os monstros saquearam a praça. Na próxima a gente segura!',
    m.win ? 'y' : 'r',
  );
  sfx(m.win ? 'tadaa' : 'evil');
  if (!eu) return;
  /* o prêmio cresce com o nível: é do personagem que lutou, não de quem estiver aberto no fim */
  if (m.meu && m.meu !== CH.id) return log('O prêmio da invasão é do personagem que lutou.', 'w');
  const bom = m.win ? 1 : 0.35,
    pr = giveReward({
      gold: Math.round((400 + CH.lvl * 60) * bom),
      fichas: Math.round((60 + Math.min(120, eu.d * 3)) * bom),
      ph: m.win ? 10 : 3,
    });
  CH.inv_ = (CH.inv_ || 0) + (m.win ? 1 : 0);
  setTimeout(
    () =>
      openWin(
        m.win ? 'Cidade defendida!' : 'A praça caiu',
        `<p>${m.win ? `A defesa terminou com <b>${m.defesa}%</b>.` : `Vocês chegaram à onda ${m.onda} de 4.`} Você ficou em <b>${i + 1}º lugar</b>, com ${eu.d}% do dano e ${eu.k} monstro${eu.k === 1 ? '' : 's'}.</p><h4>Quem mais ajudou</h4>${m.L.slice(
          0,
          8,
        )
          .map(
            (q, j) =>
              `<div class="row"><div><b>${j + 1}. ${esc(q.n)}</b><small>${pl(q.k, 'monstro', 'monstros')}</small></div><span>${q.d}% do dano</span></div>`,
          )
          .join(
            '',
          )}<h4>Você recebeu</h4>${pr.map(t => `<div class="row"><b>${esc(t)}</b></div>`).join('')}<div class="acts"><button class="gbtn" data-x>Continuar</button></div>`,
      ),
    1200,
  );
}
/* ---------- sem servidor: roda aqui (horários do computador) ---------- */
async function ivLocal() {
  if (IV.loc || (typeof OL !== 'undefined' && OL.on)) return;
  const { Invasao } = await import('../../compartilhado/invasao-motor.js'),
    c = invCidade();
  IV.c = c;
  if (!ivAqui()) {
    await enterCity(null, c);
  }
  ivRecv({ k: 'ini', c });
  IV.loc = new Invasao(
    o => ivRecv(o),
    () => (ivAqui() && P && !P.dead ? [{ id: 0, name: CH.name, x: P.x, y: P.y }] : []),
    r => ivRecv({ k: 'fim', ...r }),
    Date.now(),
    c,
  );
  IV.loc.blk = (x, y) => isBlk(x, y);
  clearInterval(IV.timer);
  IV.timer = setInterval(() => IV.loc && IV.loc.passo(), 500);
}
{
  let ult = '';
  setInterval(() => {
    if (
      !CH ||
      SCREEN !== 'game' ||
      (typeof OL !== 'undefined' && OL.on) ||
      window.ONLINE ||
      !MAP ||
      MAP.kind !== 'city' ||
      MAP.inside ||
      RUN ||
      IV.on ||
      MAP.id !== invCidade()
    )
      return;
    const d = new Date(),
      h = d.getHours(),
      m = d.getMinutes(),
      k = d.toDateString() + h;
    if ([12, 21].includes(h) && m < 2 && ult !== k) {
      ult = k;
      ivLocal();
    }
  }, 15000);
}

export { ivRecv, IV, ivC };
export function $set_ivRecv(v) {
  return (ivRecv = v);
}
