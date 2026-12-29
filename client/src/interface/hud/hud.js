import '../entrada/entrar.js'; // ordem de carga
import { clamp, $, cheb, fmt, esc, pl } from '../../core/util.js';
import { RELOGIO } from '../../core/relogio.js';
import { wheelPoints, xpFor, STATS } from '../../regras/atributos.js';
import { CH, livreNv, saveAcct } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { skIc } from '../../dados/icones/habilidades.js';
import { P, MAP, MONS, NPCE, A, now, WX, RUN } from '../../core/estado.js';
import { CELULAR, poeH, poe, larg, tampa } from '../../motor/desenho/carimbos.js';
import { armaDe } from '../../motor/personagem/armas.js';
import { floorInfo } from '../../jogo/dungeon/andares.js';
import { openMines, mineHud, MINE_LAYERS } from '../../jogo/dungeon/minas.js';
import { monLevel, leaveRun, setMode } from '../../jogo/mundo/viagem.js';
import { andarPreso } from '../../jogo/combate/dano.js';
import { skillList, custoOf, cdOf, potLuta, usePot, castSkill } from '../../jogo/combate/habilidades.js';
import { openMacro } from '../../jogo/combate/macro.js';
import { dpsTick } from '../../jogo/combate/fantoches.js';
import { uiHouseBar } from '../../jogo/casa/casa.js';
import { openArena, arenaHud } from '../../jogo/combate/arena.js';
import { openParty } from '../../jogo/heroi/grupo.js';
import { storyStep } from '../../jogo/heroi/historia.js';
import { gameHour } from '../../jogo/mundo/clima.js';
import { GFX, nameCol } from '../../motor/desenho/quadro.js';
import { walkToNpc } from '../../motor/controles.js';
import { ic, openWin, SCREEN, log } from '../base.js';
import { CR, drawPreview } from '../entrada/criacao.js';
import { durTxt } from '../../servicos/progresso-offline.js';
import { openBag, openLootRules } from '../janelas/mochila.js';
import { openWheel, spentPts } from '../janelas/roda.js';
import { openSkills, SKT } from '../janelas/habilidades.js';
import { openMissions } from '../janelas/missoes.js';
import { openPets } from '../janelas/pets.js';
import { openProf } from '../janelas/profissoes.js';
import { openDungeons } from '../janelas/dungeons.js';
import { openMap } from '../janelas/mapa.js';
import { openMenu } from '../janelas/menu.js';
import { openTravel } from '../janelas/viagem.js';
import { uiStory } from '../janelas/historia.js';
import { TUTS, tutTick } from '../entrada/tutorial.js';
import { OL } from '../../rede/online.js';
import { openGift, openEmotes, openFriends } from '../../rede/social.js';
import { openPartidas } from '../../rede/partidas.js';
import { esquiva } from '../../jogo/combate/esquiva.js';
import { skOk } from '../../jogo/heroi/mestres.js';
import { ptyMini } from './arranjo.js';
import { GL } from '../janelas/guilda.js';
import { estMundo, EST_NOME, estVale } from '../../motor/desenho/estacoes.js';
/* ---------------- HUD ---------------- */
function setNpcList() {
  const L = MAP && MAP.kind === 'city' ? NPCE : [];
  $('npcL').innerHTML =
    (L.length > 6 ? '<input id="npcQ" placeholder="Buscar NPC…" autocomplete="off">' : '') +
    L.map((n, i) =>
      n.guarda
        ? ''
        : `<button data-n="${i}" title="Clique para ir até ${esc(n.n)}"><b>${esc(n.n)}</b>: ${esc(n.role)}<i class="nd" data-nd="${i}"></i></button>`,
    ).join('');
  const q = $('npcQ');
  if (q) {
    q.oninput = () => {
      const v = q.value.toLowerCase();
      $('npcL')
        .querySelectorAll('[data-n]')
        .forEach(b => (b.hidden = v && !b.textContent.toLowerCase().includes(v)));
    };
    q.onkeydown = e => e.stopPropagation();
  }
}
function npcDist() {
  if (!P || !MAP || MAP.kind !== 'city') return;
  document.querySelectorAll('#npcL [data-nd]').forEach(el => {
    const n = NPCE[+el.dataset.nd];
    if (n) {
      const d = cheb(P, n);
      poe(el, P.talk === n ? '➜' : d <= 1 ? 'aqui' : d + 'm');
    }
  });
}
$('npcL').addEventListener('click', e => {
  const b = e.target.closest('[data-n]');
  if (b) walkToNpc(NPCE[+b.dataset.n]);
});
$('npcT').addEventListener('click', () => {
  $('side').classList.toggle('min');
  $('npcT').textContent = $('side').classList.contains('min') ? 'mostrar' : 'ocultar';
});
function uiTopIcons() {
  document.querySelectorAll('#top [data-i],#res [data-i]').forEach(s => {
    if (!s.firstChild) s.innerHTML = ic(s.dataset.i);
  });
}
function uiMapChanged() {
  uiTopIcons();
  const d = MAP.kind === 'dungeon';
  if (typeof uiHouseBar === 'function') uiHouseBar();
  $('npcBox').hidden = d;
  $('runBox').hidden = !d;
  setNpcList();
  uiMode();
  buildMini();
  $('bossbar').hidden = true;
}
/* sem nível para o próximo andar: devolve o nível que falta */
function nivelQueFalta() {
  const d = RUN.d;
  if (d.mina || d.guilda || d.torre || d.portal || d.caca || d.prova || livreNv()) return 0;
  const r = floorInfo(d, RUN.floor + 1).req;
  return CH.lvl < r ? r : 0;
}
function uiTrava() {
  const b = $('mTrava');
  if (!b || !RUN) return;
  const cai = RUN.segura && !CH.set.trava,
    on = andarPreso(),
    falta = on ? 0 : nivelQueFalta();
  b.hidden = !!(RUN.d.mina || RUN.d.guilda || RUN.d.torre || RUN.d.portal || RUN.d.caca || RUN.d.prova);
  b.setAttribute('aria-pressed', on);
  b.title = on ? 'Fica repetindo este andar' : 'Sobe de andar sozinho';
  b.innerHTML = on
    ? cai
      ? `⏳ Sobe após ${RUN.segura === 1 ? '1 vitória' : `${pl(RUN.segura, 'vitória', 'vitórias')}`}<small>você caiu no andar de cima · toque para subir já</small>`
      : '🔒 Andar travado<small>toque para subir andares</small>'
    : falta
      ? `⛔ Próximo andar: nível ${fmt(falta)}<small>suba de nível para continuar</small>`
      : '🔓 Subir andares<small>toque para travar neste andar</small>';
}
function uiMode() {
  if (!RUN) return;
  uiTrava();
  $('mManual').setAttribute('aria-pressed', RUN.mode === 'manual');
  $('mIdle').setAttribute('aria-pressed', RUN.mode === 'idle');
}
$('mManual').addEventListener('click', () => {
  setMode('manual');
  uiMode();
});
$('mIdle').addEventListener('click', () => {
  setMode('idle');
  uiMode();
});
$('mTrava').addEventListener('click', () => {
  if (!RUN) return;
  if (andarPreso()) {
    CH.set.trava = 0;
    RUN.segura = 0;
    log('Você volta a subir de andar.', 'b');
  } else if (nivelQueFalta()) {
    return log(`Para o andar ${RUN.floor + 1} você precisa do nível ${fmt(nivelQueFalta())}.`, 'w');
  } else {
    CH.set.trava = 1;
    log(`Andar ${RUN.floor} travado: ele se repete até você destravar.`, 'b');
  }
  saveAcct();
  uiTrava();
});
$('runAv').addEventListener('click', () => openLootRules('itens'));
$('runExit').addEventListener('click', () => leaveRun());
function uiSkills() {
  if (!CH) return;
  const C = CLASSES[CH.cls];
  $('slots').innerHTML =
    skillList()
      .map((s, i) => {
        if (!s)
          return `<button class="sl empty" data-s="${i}" title="Espaço vazio. Monte em Habilidades"><span class="k">${(i + 1) % 10}</span><i class="cd"></i><span class="cs"></span></button>`;
        const lock = !skOk(s),
          sp = C.specs.find(x => x.id === s.tag),
          col = sp ? sp.c : '#f2d488',
          fav = s.tag === CH.spec;
        return `<button class="sl${lock ? ' lock' : ''}${fav ? ' fav' : ''}" data-s="${i}" aria-label="${esc(s.n)}: ${esc(s.desc)}${lock ? ' (nível ' + s.lvl + ')' : ''}"><span class="k">${(i + 1) % 10}</span><span style="color:${col}">${skIc(s)}</span>${lock ? `<span class="lk">${s.lvl}</span>` : ''}<i class="cd"></i><span class="cs"></span></button>`;
      })
      .join('') +
    `<span class="sep"></span><button class="sl pot" data-p="h" title="Poção de vida (Q)"><span class="k">Q</span><span style="color:#ff5a5a">${ic('health-potion')}</span><span class="n" id="ph">0</span></button><button class="sl pot" data-p="m" title="Poção de mana (E)"><span class="k">E</span><span style="color:#5aa0ff">${ic('magic-potion')}</span><span class="n" id="pm">0</span></button><button class="sl esq" id="esqB" data-e="1" aria-label="Esquiva"><span class="k"></span><span style="color:#9ff5e8">${ic('sprint')}</span><i class="cd"></i><span class="cs"></span></button>`;
}
$('slots').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || SKT.longo) {
    SKT.longo = 0;
    return;
  }
  if (b.dataset.e) esquiva();
  else if (b.dataset.s) castSkill(+b.dataset.s);
  else if (b.dataset.p) usePot(b.dataset.p);
});
let lastUi = 0,
  miniCnv = null;
function buildMini() {
  if (!MAP) return;
  if (MAP.kind === 'city') {
    miniCnv = null;
    return;
  }
  const c = document.createElement('canvas');
  c.width = MAP.W * 3;
  c.height = MAP.H * 3;
  const g = c.getContext('2d');
  for (let y = 0; y < MAP.H; y++)
    for (let x = 0; x < MAP.W; x++) {
      g.fillStyle = MAP.blk[y * MAP.W + x] ? '#0c0b10' : '#4a4658';
      g.fillRect(x * 3, y * 3, 3, 3);
    }
  miniCnv = c;
}
let chT = 0;
let miniT = 0;
const PASSO_CD = matchMedia('(pointer: coarse)').matches ? 4 : 1; // no celular a sombra da recarga anda de 4 em 4%

function uiTick() {
  if (SCREEN === 'chars' && now - chT > 110) {
    chT = now;
    document.querySelectorAll('#cList canvas').forEach(c => drawPreview(c, c._img, 0, now, 0, c._w57));
  }
  if (SCREEN === 'create' && CR && CR.img)
    drawPreview(
      $('crPv'),
      CR.img,
      CR.dir,
      now,
      1,
      CR.edit && P ? { ...armaDe(P), look: CR.look } : { cls: CR.cls, r: 0, ref: 0, ar: 0, look: CR.look },
    );
  if (SCREEN !== 'game' || !CH || !P || now - lastUi < (CELULAR ? 150 : 100)) return;
  lastUi = now;
  if (TUTS.lx !== undefined && (TUTS.lx !== P.x || TUTS.ly !== P.y)) TUTS.moved++;
  TUTS.lx = P.x;
  TUTS.ly = P.y;
  tutTick();
  if (now - (TUTS.st || 0) > 1000) {
    TUTS.st = now;
    uiStory();
  }
  const S = STATS,
    C = S.C;
  poeH($('bname'), `${esc(CH.name)}<small>${C.nome} · ${S.spec.n}</small>`);
  poe($('blvl'), 'Nível ' + fmt(CH.lvl));
  larg($('hpb'), (100 * Math.max(0, P.hp)) / S.mhp);
  poe($('hpt'), `${fmt(Math.max(0, P.hp))} / ${fmt(S.mhp)}${P.shield > 0 ? '  (+' + fmt(P.shield) + ')' : ''}`);
  larg($('mpb'), (100 * P.mp) / S.mmp);
  poe($('mpt'), `${C.res} ${fmt(P.mp)} / ${fmt(S.mmp)}`);
  const need = xpFor(CH.lvl);
  larg($('xpb'), (100 * CH.xp) / need);
  poe($('xpt'), `${((100 * CH.xp) / need).toFixed(1).replace('.', ',')}%`);
  poe($('gold'), fmt(CH.gold));
  poe($('gems'), fmt(Object.values(CH.gems).reduce((a, b) => a + b, 0)));
  const ph = $('ph'),
    pm = $('pm');
  if (ph) {
    const L = potLuta();
    poe(ph, fmt(L ? L.h : CH.ph));
    poe(pm, fmt(L ? L.m : CH.pm));
  }
  skillList().forEach((s, i) => {
    const b = document.querySelector(`#slots [data-s="${i}"]`);
    if (!b || !s) return;
    const left = (P.cds[s.id] || 0) - now,
      cd = Math.max(left, (P.cdt || {})[s.id] || cdOf(s));
    const hc = left > 0 ? Math.min(100, Math.round((100 * left) / cd / PASSO_CD) * PASSO_CD) : 0;
    if (b._hc !== hc) {
      b._hc = hc;
      tampa(b.querySelector('.cd'), hc);
    }
    const sc = left > 0 ? Math.ceil(left / 1000) : '';
    if (b._sc !== sc) {
      b._sc = sc;
      b.querySelector('.cs').textContent = sc;
    }
    if (left > 0) b._cd = 1;
    else if (b._cd) {
      b._cd = 0;
      if (!CELULAR) {
        b.classList.remove('pronta');
        void b.offsetWidth;
      }
      b.classList.add('pronta');
      clearTimeout(b._pr);
      b._pr = setTimeout(() => b.classList.remove('pronta'), 600);
    }
    b.classList.toggle('off', P.mp < custoOf(s));
  });
  if (
    CH.lvl >= 2 &&
    document.querySelector('#slots .lock') &&
    skillList().some(s => s && skOk(s) && document.querySelector(`#slots [data-s="${skillList().indexOf(s)}"].lock`))
  )
    uiSkills();
  const t = P.tgt,
    tf = $('tf');
  if (t && !t.boss && t.rd !== 1) {
    tf.hidden = false;
    poe($('tfn'), t.dummy ? t.M.n : `${t.M.n} · nível ${fmt(t.lvl)}`);
    $('tfn').style.color = nameCol(t);
    larg($('tfb'), (100 * t.hp) / t.mhp);
    poe($('tfh'), t.dummy ? '∞' : t.rd ? Math.ceil(t.hp) + '%' : fmt(t.hp));
  } else tf.hidden = true;
  if (RUN) {
    poe($('runN'), RUN.d.nome);
    poe(
      $('runF'),
      RUN.d.guilda
        ? `Faltam ${durTxt(Math.max(0, (GL.exp ? GL.exp.fim : 0) - RELOGIO.agora()))} · nível ${fmt(monLevel())}`
        : `Andar ${RUN.floor} · nível ${fmt(monLevel())}`,
    );
    const bossF = RUN.floor % 10 === 0 && !RUN.d.mina && !RUN.espera;
    const H = RUN.d.hud && RUN.d.hud();
    larg($('runP'), H ? H[1] : bossF ? 100 : (100 * RUN.kills) / RUN.fi.kills);
    poe(
      $('runPt'),
      H
        ? H[0]
        : RUN.d.mina
          ? `${MINE_LAYERS[RUN.floor - 1].n} · ${RUN.floor < 10 ? 'desça pela escada' : 'fundo da mina'}`
          : bossF
            ? 'Derrote o chefe!'
            : `${RUN.kills} / ${RUN.fi.kills} · ${RUN.d.guilda ? 'guardião' : RUN.fi.nome}`,
    );
    const hrs = Math.max(1 / 60, (Date.now() - RUN.t0) / 3600e3);
    poeH(
      $('runS'),
      `<span>${pl(fmt(RUN.killsTotal), 'abate', 'abates')}</span><span class="gold">${fmt(RUN.gold / hrs)} ouro/h</span><span class="xp">${fmt(RUN.xp / hrs)} xp/h</span>`,
    );
    const b = RUN.boss;
    if (b && b.hp > 0) {
      $('bossbar').hidden = false;
      poe($('bbN'), `${b.M.n} · nível ${fmt(b.lvl)}`);
      larg($('bbF'), (100 * b.hp) / b.mhp);
      poe($('bbT'), `${fmt(b.hp)} / ${fmt(b.mhp)}`);
    } else $('bossbar').hidden = true;
  }
  const h = gameHour();
  poeH(
    $('clock'),
    MAP.kind === 'city'
      ? `${ic(h >= 6 && h < 18 ? 'sun' : 'moon')}${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}${WX.type !== 'clear' ? ' · ' + (WX.type === 'rain' ? 'chuva' : 'neve') : ''}${estVale(MAP) ? ' · ' + EST_NOME[estMundo()] : ''}`
      : '',
  );
  /* na Baixa do celular o mapinha é refeito 4 vezes por segundo */
  if (!CELULAR || GFX.lvl !== 'baixa' || now - miniT > 240) {
    miniT = now;
    drawMini();
  }
  dpsTick();
  mineHud();
  arenaHud();
  npcDist();
  const dl =
    (CH.daily && CH.daily.list.some(m => m.prog >= m.goal && !m.claimed)) ||
    (CH.weekly && CH.weekly.list.some(m => m.prog >= m.goal && !m.claimed)) ||
    (CH.login && !CH.login.claimed);
  $('qDot').hidden = !dl;
  $('wDot').hidden = !(wheelPoints(CH.lvl) - spentPts() > 0);
}
/* objetivo da história no mapa atual: NPC, portal de viagem ou portal de dungeons */
function questSpot() {
  const st = storyStep();
  if (!st || !MAP || MAP.kind !== 'city' || MAP.inside) return null;
  const por = () => MAP.portals && MAP.portals[0] && [MAP.portals[0].x, MAP.portals[0].y],
    dun = () => MAP.portal && [MAP.portal.tx, MAP.portal.ty];
  if (st.t === 'falar') {
    const n = NPCE.find(n => n.id === st.npc);
    return n ? [n.x, n.y] : por();
  }
  if (['matar', 'chefe', 'andar'].includes(st.t)) return dun();
  if (st.t === 'cidade' || (st.cidade && st.cidade !== MAP.id)) return por();
  if (['pescar', 'coletar', 'colher'].includes(st.t)) {
    const k = { pescar: 'pesca', colher: 'horta' }[st.t],
      N = (MAP.nodes || [])
        .filter(n => (k ? n.k === k : n.k === 'erva' || n.k === 'min'))
        .sort((a, b) => cheb(P, a) - cheb(P, b))[0];
    return N ? [N.x, N.y] : null;
  }
  return null;
}
/* jogadores (azul = seu grupo), chefe da cidade e o objetivo da missão. O que está fora do quadro aparece na borda */
/* marcas a mais no minimapa, postas por outros módulos: f(ponto, tela, mapaGrande) */
const MINIX = [];
function miniMarks(g, to, w, h) {
  const dot = (x, y, c, r, edge) => {
    let [a, b] = to(x, y);
    const out = a < 0 || b < 0 || a > w || b > h;
    if (out && !edge) return;
    a = clamp(a, 6, w - 6);
    b = clamp(b, 6, h - 6);
    g.fillStyle = '#000';
    g.beginPath();
    g.arc(a, b, r + 1.4, 0, 7);
    g.fill();
    g.fillStyle = c;
    g.beginPath();
    g.arc(a, b, r, 0, 7);
    g.fill();
    return [a, b];
  };
  for (const e of OL.rp.values()) {
    const gp = OL.party.some(q => q.id === e.rid);
    if (!gp) dot(e.x, e.y, '#7ee0a8', 2.5, 0);
  }
  if (MAP.kind === 'city') for (const f of MINIX) f(dot, g, w > 320);
  ptyMini(g, to, w, h);
  for (const m of MONS) if (m.wb) dot(m.x, m.y, '#ff6ae0', 5, 1);
  const q = questSpot();
  if (q) {
    const r = dot(q[0], q[1], '#ffd166', 5.5 + Math.sin(now / 250), 1);
    if (r) {
      g.fillStyle = '#2a1a05';
      g.font = '900 9px "Nunito Sans", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('!', r[0], r[1] + 0.5);
      g.textBaseline = 'alphabetic';
    }
  }
}
function drawMini() {
  const m = $('mini'),
    g = m.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.fillStyle = '#000';
  g.fillRect(0, 0, m.width, m.height);
  if (MAP.kind === 'city') {
    const s = 4,
      vwT = Math.min(MAP.W, m.width / 3),
      vhT = Math.min(MAP.H, m.height / 3);
    const x0 = clamp((P.lx ?? P.x) - vwT / 2, 0, MAP.W - vwT),
      y0 = clamp((P.ly ?? P.y) - vhT / 2, 0, MAP.H - vhT);
    g.drawImage(MAP.mini || A.cityMini, x0 * s, y0 * s, vwT * s, vhT * s, 0, 0, m.width, m.height);
    g.fillStyle = '#f2d488';
    for (const n of NPCE) g.fillRect((n.x - x0) * 3 - 1, (n.y - y0) * 3 - 1, 4, 4);
    miniMarks(g, (x, y) => [(x - x0) * 3, (y - y0) * 3], m.width, m.height);
    g.fillStyle = '#fff';
    g.fillRect(((P.lx ?? P.x) - x0) * 3 - 2, ((P.ly ?? P.y) - y0) * 3 - 2, 5, 5);
  } else if (miniCnv) {
    const sc = Math.min(m.width / miniCnv.width, m.height / miniCnv.height);
    const ox = (m.width - miniCnv.width * sc) / 2,
      oy = (m.height - miniCnv.height * sc) / 2;
    g.drawImage(miniCnv, ox, oy, miniCnv.width * sc, miniCnv.height * sc);
    g.fillStyle = '#ff4d4d';
    for (const mo of MONS) g.fillRect(ox + mo.x * 3 * sc, oy + mo.y * 3 * sc, mo.boss ? 6 : 3, mo.boss ? 6 : 3);
    g.fillStyle = '#9fd0ff';
    if (MAP.exit) g.fillRect(ox + MAP.exit[0] * 3 * sc - 1, oy + MAP.exit[1] * 3 * sc - 1, 5, 5);
    miniMarks(g, (x, y) => [ox + x * 3 * sc, oy + y * 3 * sc], m.width, m.height);
    g.fillStyle = '#fff';
    g.fillRect(ox + (P.lx ?? P.x) * 3 * sc - 2, oy + (P.ly ?? P.y) * 3 * sc - 2, 5, 5);
  }
}
document.querySelectorAll('#top [data-m]').forEach(b =>
  b.addEventListener('click', () =>
    ({
      menu: openMenu,
      bag: openBag,
      wheel: openWheel,
      quest: openMissions,
      pets: () => openPets(),
      prof: () => openProf(),
      map: openMap,
      dung: openDungeons,
      travel: openTravel,
      arena: () => openArena(),
      party: () => openParty(),
      skills: () => openSkills(),
      more: () => openMore(),
    })[b.dataset.m](),
  ),
);

/* celular: os botões que não cabem no topo ficam aqui */
function openMore() {
  const L = [
    ['quest', 'scroll-unfurled', 'Missões', openMissions],
    ['skills', 'spell-book', 'Habilidades', () => openSkills()],
    ['pets', 'paw', 'Pets', () => openPets()],
    ['prof', 'mining', 'Profissões', () => openProf()],
    ['map', 'treasure-map', 'Mapa', openMap],
    ['travel', 'magic-portal', 'Viagem', openTravel],
    ['party', 'triple-yin', 'Grupo', () => openParty()],
    ['mine', 'ore', 'Minas', () => openMines()],
    ['raide', 'crossed-swords', 'Raide e Batalha', () => openPartidas()],
    ['friends', 'heart-plus', 'Amigos', () => openFriends()],
    ['emote', 'sparkles', 'Emotes', () => openEmotes()],
    ['macro', 'sands-of-time', 'Macro', () => openMacro()],
    ['gift', 'present', 'Presente', () => openGift()],
  ];
  openWin(
    'Mais',
    `<div class="mgrid">${L.map(([k, i, n]) => `<button data-mo="${k}">${ic(i)}<span>${n}</span></button>`).join('')}</div>`,
    {
      after: b =>
        b.querySelectorAll('[data-mo]').forEach(x => (x.onclick = () => L.find(g => g[0] === x.dataset.mo)[3]())),
    },
  );
}
/* desempenho: os textos do HUD só são reescritos quando mudam (antes eram refeitos 10x por segundo) */
(function () {
  const dH = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'),
    dT = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  for (const id of [
    'bbN',
    'bbT',
    'blvl',
    'bname',
    'clock',
    'gems',
    'gold',
    'hpt',
    'mpt',
    'runF',
    'runN',
    'runPt',
    'runS',
    'tfh',
    'tfn',
    'xpt',
  ]) {
    const e = document.getElementById(id);
    if (!e || e._memo) continue;
    e._memo = 1;
    let last = null;
    Object.defineProperty(e, 'innerHTML', {
      configurable: true,
      get() {
        return dH.get.call(e);
      },
      set(v) {
        const k = 'h' + v;
        if (k === last) return;
        last = k;
        dH.set.call(e, v);
      },
    });
    Object.defineProperty(e, 'textContent', {
      configurable: true,
      get() {
        return dT.get.call(e);
      },
      set(v) {
        const k = 't' + v;
        if (k === last) return;
        last = k;
        dT.set.call(e, v);
      },
    });
  }
})();

export { MINIX, uiSkills, uiMode, uiMapChanged, uiTrava, uiTick, setNpcList, miniMarks, miniCnv, buildMini, openMore };
export function $set_uiMapChanged(v) {
  return (uiMapChanged = v);
}
export function $set_uiMode(v) {
  return (uiMode = v);
}
export function $set_uiTick(v) {
  return (uiTick = v);
}
export function $set_openMore(v) {
  return (openMore = v);
}
