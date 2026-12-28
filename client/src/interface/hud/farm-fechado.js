import './celular.js'; // ordem de carga
import { esc, $, fmt } from '../../core/util.js';
import { RELOGIO } from '../../core/relogio.js';
import { CH, ACCT, saveAcct } from '../../servicos/conta.js';
import { APPV, safeClear, CLOUD, cloudOn, cloudFlush } from '../../servicos/nuvem.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { RUN, P, MAP } from '../../core/estado.js';
import { log, uiCloseAll, openWin, SCREEN } from '../base.js';
import { durTxt, OFF_MAX } from '../../servicos/progresso-offline.js';
import { offRitmo } from '../entrada/entrar.js';
import { uiMode, $set_uiMode } from './hud.js';
import { onlineStop, OL } from '../../rede/online.js';
import { gClose } from '../../rede/dungeon-grupo.js';
import { VOLTA_K, atuTela } from './barra-zoom-atualizacao.js';
/* =====================================================================
   FARM COM O JOGO FECHADO (v106)
   · Botão com barra dentro da dungeon: mostra quanto tempo ainda dá para
     farmar com o jogo fechado (12 horas). Gasta enquanto o herói farma
     sozinho e enche de novo no resto do tempo, hora por hora.
   · Ao tocar: liga o Idle, salva no servidor, desconecta e fecha a página
     (ou mostra uma tela parada, leve, que pode ser fechada).
   · O tempo é contado pelo servidor (/api/entrar). No jogo local, pelo relógio do aparelho.
   ===================================================================== */
const FARM_K = 'aldor-farm',
  FARM = { v: OFF_MAX, t: 0, on: 0 };
const farmResta = () =>
  FARM.t ? Math.max(0, Math.min(OFF_MAX, FARM.v + Math.max(0, RELOGIO.agora() - FARM.t))) : OFF_MAX;
const farmPode = () =>
  !!(
    RUN &&
    P &&
    !RUN.edit &&
    !RUN.d.mina &&
    !RUN.d.guilda &&
    !RUN.d.torre &&
    !RUN.d.edit &&
    MAP &&
    MAP.kind === 'dungeon' &&
    !MAP.gruta &&
    DUNGEONS.some(d => d.id === RUN.d.id)
  );
(function () {
  const b = document.createElement('button');
  b.id = 'offB';
  b.className = 'offb';
  b.hidden = true;
  b.innerHTML = '<i></i><span><b>Farmar com o jogo fechado</b><small></small></span>';
  $('mTrava').after(b);
  b.addEventListener('click', openFarm);
})();
function uiFarm() {
  const b = $('offB'),
    ok = farmPode();
  if (b.hidden !== !ok) b.hidden = !ok;
  if (!ok) return;
  const r = farmResta(),
    v = Math.round(r / 60e3);
  if (b._v === v) return;
  b._v = v;
  b.querySelector('i').style.width = ((r / OFF_MAX) * 100).toFixed(1) + '%';
  b.querySelector('small').textContent = v < 1 ? 'sem tempo agora, enche sozinho' : `${durTxt(r)} de 12 h`;
  b.title = 'Seu herói continua nesta dungeon com o jogo fechado';
}
{
  const u0 = uiMode;
  $set_uiMode(function (...a) {
    const r = u0(...a);
    uiFarm();
    return r;
  });
}
setInterval(() => {
  if (SCREEN === 'game' && CH) uiFarm();
}, 3000);
function openFarm() {
  if (!farmPode()) return;
  const r = farmResta(),
    d = RUN.d,
    fl = RUN.floor;
  if (r < 60e3) {
    openWin(
      'Farmar com o jogo fechado',
      '<p>O tempo acabou por agora. Ele enche sozinho: cada hora sem usar devolve uma hora, até 12.</p><div class="acts"><button class="sbtn" data-x>Entendi</button></div>',
    );
    return;
  }
  const q = offRitmo(
      d,
      fl,
      CH.ritmo && CH.ritmo.id === d.id && CH.ritmo.n > 1 ? { kps: CH.ritmo.k, xps: CH.ritmo.x } : {},
    ),
    s = Math.min(r, 8 * 3600e3) / 1000,
    est = v => fmt(Math.floor(v * s));
  openWin(
    'Farmar com o jogo fechado',
    `<p><b>${esc(CH.name)}</b> fica lutando em <b>${esc(d.nome)}</b>, andar ${fmt(fl)}. Pode fechar o jogo e bloquear o celular.</p>
    <div class="offv"><i style="width:${((r / OFF_MAX) * 100).toFixed(1)}%"></i><span>${durTxt(r)} de 12 h</span></div>
    <h4>Em ${durTxt(s * 1000)}, mais ou menos</h4><div class="stats3"><div><b>${est(q.k)}</b><span>monstros</span></div><div><b class="gold">${est(q.o)}</b><span>ouro</span></div><div><b class="xp">${est(q.x)}</b><span>experiência</span></div></div>
    <p class="mut">Com o jogo fechado o herói rende 40% do ritmo normal e ainda acha itens. Você fica offline para os outros jogadores.</p>
    <div class="acts"><button class="gbtn" id="fmGo">Fechar e farmar</button><button class="sbtn" data-x>Continuar jogando</button></div>`,
    {
      after: b => {
        b.querySelector('#fmGo').onclick = farmFecha;
      },
    },
  );
}
async function farmFecha() {
  if (FARM.on || !farmPode()) return;
  FARM.on = 1;
  const net = window.ONLINE && ACCT.online;
  uiCloseAll();
  atuTela('Salvando o seu progresso', 'Só um instante…');
  try {
    if (OL.dg) gClose(true);
    RUN.mode = 'idle';
    CH.idle = { id: RUN.d.id, floor: RUN.floor };
    if (P.dead) P.dead = false;
    if (net && CLOUD.busy) await CLOUD.busy;
    CH.fz = net ? undefined : { v: farmResta(), t: RELOGIO.agora() };
    saveAcct();
    if (net) {
      let ok = 0;
      for (let i = 0; i < 4 && !ok; i++) {
        if (i) saveAcct();
        await Promise.race([cloudFlush(), new Promise(r => setTimeout(r, 7000))]);
        if (!cloudOn()) throw new Error('parou');
        ok = !CLOUD.busy && !CLOUD.fails && Date.now() - CLOUD.last < 15e3;
        if (!ok) await new Promise(r => setTimeout(r, 900));
      }
      if (!ok) throw new Error('rede');
    }
    if (!CH.idle) throw new Error('andar');
    const f = {
      nome: CH.name,
      dg: RUN.d.nome,
      fl: RUN.floor,
      t: Date.now(),
      r: farmResta(),
      id: CH.id,
      user: ACCT.user,
      city: CH.city,
      net: net ? 1 : 0,
    };
    try {
      sessionStorage.removeItem(VOLTA_K);
      sessionStorage.setItem(FARM_K, JSON.stringify(f));
    } catch (e) {}
    if (net) {
      CLOUD.stop = 'fora';
      safeClear();
      onlineStop();
    }
    try {
      window.close();
    } catch (e) {}
    setTimeout(() => location.reload(), 500);
  } catch (e) {
    FARM.on = 0;
    const d = $('atuW');
    if (d) d.remove();
    if (CH && RUN) uiMode();
    log(
      e.message === 'andar'
        ? 'O herói ainda não tem nível para farmar aqui.'
        : 'Não deu para salvar agora. Confira a internet e tente de novo: o jogo só fecha depois de salvar.',
      'r',
    );
  }
}
/* ao recarregar: tela parada, sem o jogo rodando por trás */
(function () {
  let f = null;
  try {
    f = JSON.parse(sessionStorage.getItem(FARM_K));
  } catch (e) {}
  if (!f || !f.t) return;
  try {
    sessionStorage.removeItem(VOLTA_K);
  } catch (e) {}
  const d = document.createElement('div');
  d.id = 'farmW';
  d.innerHTML = `<div><b>${esc(f.nome)} está farmando</b><p>${esc(f.dg)}, andar ${esc(String(f.fl))}</p><div class="offv"><i></i><span></span></div><p class="mut">Pode fechar esta página e bloquear o aparelho. Quando você voltar, os ganhos entram na hora.</p><button class="gbtn" id="fmV">Voltar ao jogo</button></div>`;
  document.body.appendChild(d);
  const pinta = () => {
    const u = Date.now() - f.t,
      r = Math.max(0, f.r - u);
    d.querySelector('i').style.width = (r / OFF_MAX) * 100 + '%';
    d.querySelector('span').textContent =
      r < 60e3
        ? 'O tempo acabou. Venha buscar os ganhos!'
        : `farmando há ${durTxt(u)} · ${/^1 /.test(durTxt(r)) ? 'falta' : 'faltam'} ${durTxt(r)}`;
  };
  pinta();
  const t = setInterval(pinta, 15000);
  d.querySelector('#fmV').onclick = () => {
    clearInterval(t);
    try {
      sessionStorage.removeItem(FARM_K);
      if (f.net)
        sessionStorage.setItem(
          VOLTA_K,
          JSON.stringify({ t: Date.now(), id: f.id, user: f.user, v: APPV, n: 1, run: null, city: f.city }),
        );
    } catch (e) {}
    if (f.net) location.reload();
    else d.remove();
  };
})();

export { FARM };
