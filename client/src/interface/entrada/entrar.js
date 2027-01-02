import '../../servicos/progresso-offline.js'; // ordem de carga
import { encomenda, ENTREGA, reabre } from '../../rede/livro.js';
import { ela } from '../../motor/personagem/aparencia.js';
import { fmt, esc, MAXLVL, isXmas, $, pl } from '../../core/util.js';
import { xpFor, calcStats, xpPenalty, danoRoda, OURO_DG, DG_XP, monStats } from '../../regras/atributos.js';
import { genItem } from '../../regras/itens.js';
import { CH, ACCT, fixChar, $set_CH, salvaJa } from '../../servicos/conta.js';
import { track, rollMissions } from '../../regras/missoes.js';
import { MATS, profXp } from '../../dados/itens.js';
import { dgPorNivel, DG_DROP, dgDif } from '../../dados/dungeons/niveis.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { $set_P } from '../../core/estado.js';
import { startAfkMine, afkMineRate } from '../../jogo/dungeon/minas.js';
import { startRun, enterCity } from '../../jogo/mundo/viagem.js';
import { handleLoot } from '../../jogo/heroi/saque.js';
import { storyEvent } from '../../jogo/heroi/historia.js';
import { uiCloseAll, openWin, log, show } from '../base.js';
import { durTxt, OFF_MAX, OFF_PCT, progEntra } from '../../servicos/progresso-offline.js';
import { uiMode, uiSkills, setNpcList } from '../hud/hud.js';
import { itemCell } from '../janelas/mochila.js';
import { monLevelFor } from '../janelas/dungeons.js';
import { uiStory } from '../janelas/historia.js';
import { startTutorial, TUT } from './tutorial.js';
import { olHello, onlineStart } from '../../rede/online.js';
/* ---------------- entrar no jogo ---------------- */
async function enterGame(c, volta) {
  $set_CH(fixChar(c));
  ACCT.last = c.id;
  CH._pvp = CH._eqLvl = 0; // fechou o jogo no meio de uma luta balanceada: voltava para a cidade com a força dela
  rollMissions(CH);
  calcStats(CH);
  $('log').innerHTML = '';
  show('game');
  $set_P(null);
  const fora = await progEntra(CH);
  if (!CH || CH.id !== c.id) return; // saiu para a tela de personagens enquanto o servidor respondia
  const off = offlineGains(fora);
  await enterCity(volta && volta.at, volta && volta.city);
  if (!CH || CH.id !== c.id) return;
  setNpcList();
  uiSkills();
  uiMode();
  if (typeof olHello === 'function' && window.ONLINE) {
    onlineStart();
    olHello();
  }
  log(`Bem-${ela() ? 'vinda' : 'vindo'} a Aldor, ${CH.name}!`, 'b');
  if (CH._mback) {
    log(`As montarias saíram do jogo. Você recebeu ${pl(fmt(CH._mback), 'ficha', 'fichas')} de volta.`, 'y');
    delete CH._mback;
  }
  if (CH._wback) {
    log(
      `A roda mudou: os nódulos menores aceitam muito mais pontos. Os seus ${pl(fmt(CH._wback), 'ponto', 'pontos')} do meio voltaram para você distribuir.`,
      'y',
    );
    delete CH._wback;
  }
  if (CH._trf) {
    log(
      `Os trajes da sua classe foram trocados por 12 novos. Você recebeu ${pl(fmt(CH._trf), 'ficha', 'fichas')} de volta.`,
      'y',
    );
    delete CH._trf;
  }
  if (CH.login && !CH.login.claimed) log('Recompensa de login disponível em Missões!', 'y');
  if (isXmas()) log('Evento de Natal ativo! Fale com o Noel na praça.', 'p');
  if (off) showOffline(off);
  uiStory();
  storyEvent('check');
  if (CH.tut == null) {
    if (CH.lvl <= 2 && !Object.keys(CH.dung).length) setTimeout(() => startTutorial(), 800);
    else CH.tut = TUT.length;
  } else if (CH.tut < TUT.length) startTutorial();
}
/* ganho por segundo com o jogo fechado, já nos 40%: k = monstros, x = experiência, o = ouro (g = ouro por monstro). Sem ritmo medido, calcula pela força */
function offRitmo(d, floor, r) {
  const L = monLevelFor(d, floor),
    S = calcStats(CH),
    B = S.B,
    st = monStats(d.monstros[0], L, false),
    g = dgDif(d.id) * OURO_DG * st.gold * (1 + B.gold / 100);
  let k, x;
  if (r.kps > 0) {
    k = r.kps * OFF_PCT;
    x = r.xps * OFF_PCT;
  } // o ritmo de verdade dele
  else {
    const dps =
        ((S.atk * danoRoda(S, { tag: CH.spec }) * (1 + ((S.crit / 100) * S.critDmg) / 100) * 1000) / S.aspd) * 2.2,
      hit = Math.max(1, st.mhp / Math.max(1, dps - st.def));
    k = OFF_PCT / (hit + 1.5);
    x = k * dgDif(d.id) * DG_XP * st.xp * (1 + B.xp / 100) * xpPenalty(L, CH.lvl);
  }
  return { k, x, g, o: k * g };
}
/* r = { el, xps, kps } vem do servidor (js/net/progresso.js): tempo fora e ritmo medido enquanto ele jogava no Idle */
function offlineGains(r) {
  const id = CH.idle,
    el = Math.min(OFF_MAX, (r && +r.el) || 0);
  if (!id && CH.afkMine && el >= 60e3 && typeof afkMineRate === 'function') {
    const got = afkMineRate()
      .map(([m, n]) => [m, Math.floor((n * 0.35 * el) / 3600e3)])
      .filter(([, n]) => n > 0);
    for (const [m, n] of got) CH.mats[m] = (CH.mats[m] || 0) + n;
    const pr = CH.prof.min;
    pr.x += Math.floor(el / 3000);
    while (pr.x >= profXp(pr.l)) {
      pr.x -= profXp(pr.l);
      pr.l++;
    }
    return { el, mine: got };
  }
  if (!id || el < 60e3) return null;
  const d = DUNGEONS.find(x => x.id === id.id);
  if (!d) return null;
  const floor = id.floor,
    L = monLevelFor(d, floor),
    q = offRitmo(d, floor, r),
    B = calcStats(CH).B,
    kills = Math.floor((q.k * el) / 1000),
    xpRaw = (q.x * el) / 1000;
  if (kills < 1) return null;
  const gold = kills * q.g,
    nItems = Math.min(40, Math.floor(kills * 0.055 * (1 + B.mf / 200))),
    items = [];
  /* os itens vêm do servidor logo depois; a janela é refeita quando chegam */
  const saida = { el, foi: +r.foi || el, d, floor, kills, gold, xp: xpRaw, items, frags: 0, lv: 0 };
  ENTREGA.off = res => {
    for (const it of res.L || []) {
      const [a, v] = handleLoot(it, 1);
      if (a === 'sold') saida.gold += v;
      else if (a === 'frag') saida.frags += v;
      else saida.items.push(it);
    }
    salvaJa();
  };
  if (nItems)
    encomenda({ k: 'off', q: nItems, l: L, dg: DG_DROP[d.id] ? d.id : dgPorNivel(CH.lvl) }, () =>
      reabre(() => $('#offGo') && showOffline(saida)),
    );
  const lv0 = CH.lvl;
  CH.gold += gold;
  CH.kills += kills;
  track('kill', kills);
  CH.xp += xpRaw;
  while (CH.xp >= xpFor(CH.lvl) && CH.lvl < MAXLVL) {
    CH.xp -= xpFor(CH.lvl);
    CH.lvl++;
  }
  saida.lv = CH.lvl - lv0;
  return saida;
}
function showOffline(o) {
  const h = Math.floor(o.el / 3600e3),
    m = Math.floor((o.el % 3600e3) / 60e3);
  if (o.mine) {
    openWin(
      'Enquanto você estava fora…',
      `<p>Seu herói ficou minerando na pedreira por <b>${h ? h + ' h ' : ''}${m} min</b>.</p>${o.mine.map(([k, n]) => `<div class="row"><div>${MATS[k].n}</div><b>+${fmt(n)}</b></div>`).join('')}<div class="acts"><button class="gbtn" id="offM">Continuar minerando</button><button class="sbtn" data-x>Parar</button></div>`,
      {
        after: b => {
          b.querySelector('#offM').onclick = () => startAfkMine();
          b.querySelector('[data-x]').addEventListener('click', () => (CH.afkMine = null));
        },
      },
    );
    return;
  }
  openWin(
    'Enquanto você estava fora…',
    `<p>Seu herói ficou farmando em <b>${esc(o.d.nome)}</b> (andar ${o.floor}) por <b>${h ? h + ' h ' : ''}${m} min</b>.</p>
  <div class="stats3"><div><b>${fmt(o.kills)}</b><span>monstros</span></div><div><b class="gold">${fmt(o.gold)}</b><span>ouro</span></div><div><b class="xp">${fmt(o.xp)}</b><span>experiência</span></div></div>
  ${o.frags ? `<p>Itens desmontados: <b>+${fmt(o.frags)} Fragmentos Arcanos</b></p>` : ''}${o.lv ? `<p class="rew">Você subiu ${fmt(o.lv)} ${o.lv === 1 ? 'nível' : 'níveis'}! Agora está no nível ${fmt(CH.lvl)}.</p>` : ''}
  ${o.items.length ? `<h4>Itens encontrados</h4><div class="igrid">${o.items.slice(0, 24).map(itemCell).join('')}</div>` : ''}
  <p class="mut">Com o jogo fechado o herói rende 40% do ritmo normal, por até 12 horas. Com o jogo aberto, mesmo minimizado, rende 100%.</p>${o.foi > o.el + 120e3 ? `<p class="mut">Você ficou fora ${durTxt(o.foi)}, mas o tempo de farm acabou depois de ${durTxt(o.el)}.</p>` : ''}
  <div class="acts"><button class="gbtn" id="offGo">Voltar para a dungeon</button><button class="sbtn" data-x>Ficar na cidade</button></div>`,
    {
      after: b =>
        (b.querySelector('#offGo').onclick = () => {
          uiCloseAll();
          startRun(o.d, o.floor, 'idle');
        }),
    },
  );
}

export { enterGame, offlineGains, showOffline, offRitmo };
