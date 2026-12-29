import './profissoes.js'; // ordem de carga
import { fmt, esc, isXmas, MAXLVL } from '../../core/util.js';
import { CH, livreNv, saveAcct, ADMF, ACCT } from '../../servicos/conta.js';
import { MONSTERS } from '../../dados/monstros.js';
import { RARITIES } from '../../dados/itens.js';
import { dgDif, dgPorNivel, DG_DROP, DG_NV } from '../../dados/dungeons/niveis.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { RUN, A } from '../../core/estado.js';
import { floorInfo, FLOORS_PER } from '../../jogo/dungeon/andares.js';
import { leaveRun, startRun } from '../../jogo/mundo/viagem.js';
import { openArena } from '../../jogo/combate/arena.js';
import { uiCloseAll, log, openWin, ic } from '../base.js';
import { uiTrava } from '../hud/hud.js';
import { openLootRules } from './mochila.js';
import { openDunEd } from '../../adm/editores/dungeons.js';
/* =====================================================================
   JANELA DE DUNGEONS — 10 andares por dungeon, cada um com nível mínimo
   ===================================================================== */
/* faixa de níveis: vai até a porta da próxima dungeon */
const dgNum = v => (v >= 1e6 ? (v / 1e6).toLocaleString('pt-BR') + ' mi' : v.toLocaleString('pt-BR'));
function dgFaixa(d) {
  const K = DUNGEONS.filter(q => DG_NV[q.id] && q.nivel > d.nivel).sort((a, b) => a.nivel - b.nivel)[0];
  return DG_NV[d.id] ? `Nível ${dgNum(d.nivel)} a ${dgNum(K ? K.nivel : MAXLVL)}` : 'Nível ' + fmt(d.nivel) + '+';
}
function openDungeons() {
  const adm = ACCT && ACCT.adm;
  const list = DUNGEONS.filter(
    d =>
      !d.evento ||
      !d.evento.mes ||
      (d.evento.mes === 12 ? isXmas() : new Date().getMonth() + 1 === d.evento.mes) ||
      (adm && ADMF.allEv),
  );
  const card = d => {
    const lock = CH.lvl < d.nivel && !livreNv() && !d.evento,
      best = Math.max(1, CH.dung[d.id] || 1),
      th = A.dthemes.themes[d.tema],
      cyc = Math.floor((best - 1) / FLOORS_PER);
    const lastBoss = Math.floor(best / FLOORS_PER) * FLOORS_PER,
      maxF = livreNv() ? 9999 : best;
    return `<div class="dg${lock ? ' lk' : ''}${d.evento ? ' ev' : ''}" style="--tc:rgb(${th.torch.join(',')})"><div class="dgh"><b>${esc(d.nome)}</b><span>${d.evento ? 'Evento · acompanha seu nível' : dgFaixa(d)}</span>${adm ? `<button class="dged" data-ed="${d.id}" title="Editar (ADM)">✎</button>` : ''}</div><p>${esc(d.descricao)}</p>
    ${(() => {
      const [r, p] = DG_DROP[DG_DROP[d.id] ? d.id : dgPorNivel(CH.lvl)],
        A0 = RARITIES[r],
        B0 = RARITIES[r + 1];
      return `<small>Itens: <b style="color:${A0.c}">${A0.n} ${100 - p}%</b> · <b style="color:${B0.c}">${B0.n} ${p}%</b></small>`;
    })()}
    ${dgDif(d.id) > 1 ? `<small>Monstros <b>${fmt(Math.round((dgDif(d.id) - 1) * 100))}%</b> mais fortes · experiência e ouro <b>+${Math.round((dgDif(d.id) - 1) * 100)}%</b></small>` : ''}<small>Chefe: <b>${runMonName(d, d.chefe)}</b> · Melhor andar: <b>${best}</b>${cyc ? ` · ciclo ${cyc + 1}` : ''}</small>
    ${
      lock
        ? `<div class="dglock">🔒 Requer nível ${dgNum(d.nivel)}</div>`
        : `<div class="fpick" data-fp="${d.id}" data-max="${maxF}"><button class="sbtn fm" data-st="-1">−</button><input type="number" inputmode="numeric" min="1" max="${maxF}" value="${best}" aria-label="Andar"><button class="sbtn fm" data-st="1">+</button></div>
      <div class="fq"><button data-q="1">Andar 1</button><button data-q="${best}">Melhor (${best})</button>${lastBoss >= FLOORS_PER ? `<button data-q="${lastBoss}">Último chefe (${lastBoss})</button>` : ''}</div>
      <div class="finfo" data-fi="${d.id}"></div>
      <div class="acts"><button class="sbtn" data-go="${d.id}:manual">${ic('crossed-swords', 'inl')} Manual</button><button class="gbtn" data-go="${d.id}:idle">${ic('hourglass', 'inl')} Idle</button></div>`
    }</div>`;
  };
  openWin(
    'Dungeons',
    `${RUN ? `<div class="row"><div>Você está em <b>${esc(RUN.d.nome)}</b>, ${esc(RUN.fi.nome)} (andar ${RUN.floor}).</div><button class="gbtn red" id="dLeave">Sair da dungeon</button></div>` : ''}<p class="mut">Cada andar pede um nível maior e a cada 10 andares há um <b>chefe</b>, com o dobro da chance de deixar um item melhor. No <b>Idle</b> o herói luta sozinho. Com o jogo fechado ele rende 40%, por até 12 horas. Itens Míticos não caem: são feitos na Forja.</p><div class="acts"><button class="sbtn" id="dAv">Auto venda</button><button class="sbtn" id="dTv" aria-pressed="${!!CH.set.trava}">${CH.set.trava ? '🔒 Repetir o mesmo andar' : '🔓 Subir de andar sozinho'}</button></div><div class="dgl">${list.map(card).join('')}</div>`,
    {
      wide: 1,
      after: b => {
        const ar = b.querySelector('#dArena');
        if (ar) ar.onclick = () => openArena();
        b.querySelector('#dAv').onclick = () => openLootRules('itens');
        b.querySelector('#dTv').onclick = () => {
          CH.set.trava = CH.set.trava ? 0 : 1;
          if (!CH.set.trava && RUN) RUN.segura = 0;
          saveAcct();
          uiTrava();
          openDungeons();
        };
        const pickers = {};
        b.querySelectorAll('[data-fp]').forEach(box => {
          const id = box.dataset.fp,
            d = DUNGEONS.find(q => q.id === id),
            inp = box.querySelector('input'),
            max = +box.dataset.max,
            info = b.querySelector(`[data-fi="${id}"]`),
            card = box.closest('.dg');
          const set = (v, warn) => {
            v = Math.floor(+v || 1);
            let msg = '';
            if (v > max) {
              msg = `🔒 Você ainda não chegou no andar ${v}. Seu melhor é o ${max}.`;
              v = max;
            }
            if (v < 1) v = 1;
            inp.value = v;
            const fi = floorInfo(d, v),
              boss = v % FLOORS_PER === 0;
            info.innerHTML =
              msg && warn
                ? `<span class="bad">${msg}</span>`
                : `${boss ? '<b class="boss">★ CHEFE</b> · ' : ''}Monstros nível <b>${dgNum(monLevelFor(d, v))}</b>${CH.lvl < fi.req && !livreNv() ? ` · <span class="bad">requer nível ${dgNum(fi.req)}</span>` : ''}`;
            pickers[id] = v;
          };
          set(inp.value);
          box.querySelectorAll('[data-st]').forEach(x => (x.onclick = () => set(+inp.value + +x.dataset.st, 1)));
          inp.oninput = () => {
            if (inp.value === '') return; // apagou para digitar outro: virava 1 na hora e o número saía errado
            if (+inp.value > max) set(inp.value, 1);
            else set(inp.value);
          };
          inp.onkeydown = e => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              set(inp.value, 1);
              card.querySelector('[data-go$=":manual"]').click();
            }
          };
          card.querySelectorAll('[data-q]').forEach(x => (x.onclick = () => set(x.dataset.q, 1)));
        });
        b.querySelectorAll('[data-go]').forEach(
          x =>
            (x.onclick = () => {
              const [id, mode] = x.dataset.go.split(':'),
                d = DUNGEONS.find(q => q.id === id),
                f = pickers[id] || 1,
                fi = floorInfo(d, f);
              if (CH.lvl < fi.req && !livreNv()) {
                log(`O andar ${f} de ${d.nome} exige nível ${fmt(fi.req)}.`, 'r');
                return;
              }
              uiCloseAll();
              startRun(d, f, mode);
            }),
        );
        b.querySelectorAll('[data-ed]').forEach(x => (x.onclick = () => openDunEd(x.dataset.ed)));
        const l = b.querySelector('#dLeave');
        if (l)
          l.onclick = () => {
            uiCloseAll();
            leaveRun();
          };
      },
    },
  );
}
function runMonName(d, k) {
  return (d.mobs && d.mobs[k] && d.mobs[k].n) || (MONSTERS[k] ? MONSTERS[k].n : k);
}
function monLevelFor(d, f) {
  if (d.evento && d.evento.escala) return Math.max(1, CH.lvl - 2 + f - 1);
  const fi = floorInfo(d, f);
  return fi.lvl ?? fi.req;
}

export { openDungeons, monLevelFor };
