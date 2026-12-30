import './pesca.js'; // ordem de carga
import { esc, fmt, pl } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { matNome } from '../../dados/itens.js';
import { SEEDS, FARM_PLOT_COST } from '../../dados/horta.js';
import { sfx } from '../../motor/audio.js';
import { waterPlot, harvestPlot, readyPlots, farm, plantSeed, plotStage } from '../../jogo/profissoes/horta.js';
import { openBarn } from '../../jogo/profissoes/animais.js';
import { log, openWin, uiCloseAll, ic } from '../base.js';
/* =====================================================================
   TELAS DA FAZENDA — canteiro, loja de sementes do Tio Zeca
   ===================================================================== */
const mins = m =>
  m >= 60
    ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + Math.round(m % 60) + ' min' : ''}`
    : `${Math.max(1, Math.ceil(m))} min`;
function seedRow(S, i) {
  const have = CH.seeds[S.id] || 0,
    lock = CH.prof.erva.l < S.lvl;
  return `<div class="row"><div>${ic(S.i, 'inl')} ${esc(S.n)}<small>${mins(S.min)} para crescer · dá ${S.da[1]}–${S.da[2]} ${matNome(S.da[0], S.da[2])}${lock ? ` · requer Herbalismo ${S.lvl}` : ''}</small></div>${i === undefined ? `<button data-buy="${S.id}" ${CH.gold >= S.preco && !lock ? '' : 'disabled'}>Comprar · ${fmt(S.preco)}</button>` : `<button data-pl="${S.id}" ${(have || CH.gold >= S.preco) && !lock ? '' : 'disabled'}>${have ? `Plantar (${have})` : 'Comprar e plantar · ' + fmt(S.preco)}</button>`}</div>`;
}
function openPlot(i) {
  const F = farm();
  if (i >= F.open) {
    const cost = FARM_PLOT_COST[i] || 0;
    openWin(
      'Canteiro bloqueado',
      `<p>Libere este canteiro para plantar mais.</p><div class="acts"><button class="gbtn" id="fpU" ${CH.gold >= cost && i === F.open ? '' : 'disabled'}>Liberar · ${fmt(cost)} ouro</button></div>${i > F.open ? '<p class="mut">Libere os canteiros em ordem.</p>' : ''}`,
      {
        after: b =>
          (b.querySelector('#fpU').onclick = () => {
            if (CH.gold < cost) return;
            CH.gold -= cost;
            F.open++;
            sfx('coins');
            uiCloseAll();
          }),
      },
    );
    return;
  }
  const p = F.plots[i],
    s = plotStage(p);
  if (s < 0) {
    openWin(
      `Canteiro ${i + 1}`,
      `<p class="mut">Escolha o que plantar. As plantas crescem mesmo com o jogo fechado.</p>${SEEDS.map(S => seedRow(S, i)).join('')}`,
      {
        after: b =>
          b.querySelectorAll('[data-pl]').forEach(
            x =>
              (x.onclick = () => {
                plantSeed(i, x.dataset.pl);
                uiCloseAll();
              }),
          ),
      },
    );
    return;
  }
  const S = SEEDS.find(q => q.id === p.s);
  if (s >= 1) {
    harvestPlot(i, d => {
      const k = Object.keys(d.mats)[0];
      log(`Colheu ${d.mats[k]}× ${matNome(k, d.mats[k])}!`, 'y');
    });
    return;
  }
  const left = (1 - s) * S.min * (p.agua ? 0.8 : 1);
  openWin(
    `Canteiro ${i + 1} · ${esc(S.n)}`,
    `<div class="pbar"><i style="width:${s * 100}%"></i><span>${Math.floor(s * 100)}%</span></div><p>Fica pronto em <b>${mins(left)}</b>.</p><div class="acts">${p.agua ? '<span class="mut">Já regado (cresce 20% mais rápido)</span>' : '<button class="gbtn" id="fpW">Regar</button>'}<button class="sbtn" id="fpR">Arrancar</button></div>`,
    {
      after: b => {
        const w = b.querySelector('#fpW');
        if (w)
          w.onclick = () => {
            waterPlot(i);
            openPlot(i);
          };
        b.querySelector('#fpR').onclick = () => {
          F.plots[i] = null;
          uiCloseAll();
        };
      },
    },
  );
}
function openSeedShop(n) {
  const F = farm();
  openWin(
    n.n,
    `<p class="say">“Terra boa, semente boa! Volte depois e a colheita estará esperando.”</p><p>Canteiros liberados: <b>${F.open} / ${FARM_PLOT_COST.length}</b> · prontos para colher: <b>${readyPlots()}</b></p><div class="acts"><button class="gbtn" id="fsH" ${readyPlots() ? '' : 'disabled'}>Colher tudo</button><button class="sbtn" id="fsW">Regar tudo</button><button class="sbtn" id="fsA">Animais (celeiro)</button></div><h4>Sementes</h4>${SEEDS.map(S => seedRow(S)).join('')}`,
    {
      after: b => {
        b.querySelector('#fsH').onclick = () => {
          let t = 0;
          for (let i = 0; i < F.open; i++) if (harvestPlot(i)) t++;
          log(`Colheu ${pl(t, 'canteiro', 'canteiros')}.`, 'y');
          openSeedShop(n);
        };
        b.querySelector('#fsW').onclick = () => {
          for (let i = 0; i < F.open; i++) waterPlot(i);
          openSeedShop(n);
        };
        b.querySelector('#fsA').onclick = () => openBarn();
        b.querySelectorAll('[data-buy]').forEach(
          x =>
            (x.onclick = () => {
              const S = SEEDS.find(q => q.id === x.dataset.buy);
              if (CH.gold < S.preco) return;
              CH.gold -= S.preco;
              CH.seeds[S.id] = (CH.seeds[S.id] || 0) + 1;
              sfx('coins');
              openSeedShop(n);
            }),
        );
      },
    },
  );
}

export { openPlot, openSeedShop };
export function $set_openPlot(v) {
  return (openPlot = v);
}
