import '../hud/hud.js'; // ordem de carga
import { $, esc, fmt, pl, pls } from '../../core/util.js';
import { calcStats, power, itemStats } from '../../regras/atributos.js';
import { itemValue, statLine, itemScore } from '../../regras/itens.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { RARITIES, GEM_TIERS, SLOTS, SETS, MATS, GEM_VALUES, GEMS, gemaCorte } from '../../dados/itens.js';
import { gemIcon, itemIconKey } from '../../dados/icones/itens.js';
import { P, MAP } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { armaDe } from '../../motor/personagem/armas.js';
import { refreshLook } from '../../jogo/mundo/viagem.js';
import { dismantle, lootPet, LOOT_ACTS, lootGem, gemVenda, FRAG_BY_RARITY, lootRule } from '../../jogo/heroi/saque.js';
import { petItens, petVenda } from '../../jogo/pets/equipamento.js';
import { celOn } from '../hud/celular.js';
import { log, ic, openWin } from '../base.js';
import { alertWin } from '../entrada/personagens.js';
import { drawPreview } from '../entrada/criacao.js';
import { openForge } from './forja.js';
import { autoEquip } from '../../adm/base.js';
/* ---------------- itens: mochila ---------------- */
function itemCell(it, sel) {
  const R = RARITIES[it.r];
  const icn = itemIconKey(it);
  return `<button class="it${sel ? ' on' : ''}${BAGF.picks.has(it.uid) ? ' pk' : ''}" data-uid="${it.uid}" data-r="${it.r}" data-slot="${it.slot}" data-n="${esc(it.name.toLowerCase())}" style="--rc:${R.c}" title="${esc(it.name)}">${ic(icn)}${it.ref ? `<span class="rf">+${it.ref}</span>` : ''}${it.set ? '<span class="st">◆</span>' : ''}${it.lock ? '<span class="lk">🔒</span>' : ''}${it.r <= 4 && CH.eq && CH.eq[it.slot] && CH.eq[it.slot] !== it && itemScore(it) > itemScore(CH.eq[it.slot]) ? '<span class="bt">▲</span>' : ''}</button>`;
}
const INV_MAX = 100;
const BAGF = { slot: '', r: [], q: '', sort: 'r', better: false, multi: false, picks: new Set() };
/* tipo na ordem do corpo (arma, elmo, peitoral…), depois raridade e nível */
const ORDEM = Object.fromEntries(SLOTS.map((s, i) => [s.id, i])),
  porTipo = (a, b) => ORDEM[a.slot] - ORDEM[b.slot] || b.r - a.r || b.ilvl - a.ilvl || itemScore(b) - itemScore(a);
/* gemas: as melhores primeiro e as iguais juntas. Materiais: por assunto (minério, planta, peixe…) e nome */
const ordemGema = ([a], [b]) => {
    const [ia, ta] = a.split('_'),
      [ib, tb] = b.split('_');
    return tb - ta || GEMS.findIndex(g => g.id === ia) - GEMS.findIndex(g => g.id === ib);
  },
  ordemMat = ([a], [b]) =>
    CH.set.matArr ? (MATS[a].i || '').localeCompare(MATS[b].i || '') || MATS[a].n.localeCompare(MATS[b].n, 'pt') : 0;
function arruma() {
  CH.inv.sort(porTipo);
  Object.assign(BAGF, { sort: 'slot', slot: '', r: [], q: '', better: false });
  CH.set.bagSort = 'slot';
  saveAcct();
  sfx('page');
  log('Mochila arrumada por tipo e raridade.', 'y');
}
function bagList() {
  if (CH.set.bagSort) BAGF.sort = CH.set.bagSort;
  let L = CH.inv.filter(
    i =>
      (!BAGF.slot || i.slot === BAGF.slot) &&
      (!BAGF.r.length || BAGF.r.includes(i.r)) &&
      (!BAGF.q || i.name.toLowerCase().includes(BAGF.q)) &&
      (!BAGF.better || (CH.eq[i.slot] ? itemScore(i) > itemScore(CH.eq[i.slot]) : true)),
  );
  const sorters = {
    r: (a, b) => b.r - a.r || b.ilvl - a.ilvl,
    lvl: (a, b) => b.ilvl - a.ilvl || b.r - a.r,
    pow: (a, b) => itemScore(b) - itemScore(a),
    val: (a, b) => itemValue(b) - itemValue(a),
    slot: porTipo,
  };
  return L.sort(sorters[BAGF.sort] || sorters.r);
}
/* itens de valor (Épico para cima) pedem confirmação antes de vender ou desmontar. Itens travados nunca vão */
const CARO = 3;
function vendeCerto(list, how, go) {
  const L = list.filter(i => !i.lock && i.r >= CARO).sort((a, b) => b.r - a.r || itemScore(b) - itemScore(a));
  if (!L.length) {
    go();
    return;
  }
  const cont = RARITIES.map((R, r) => [R, L.filter(i => i.r === r).length])
      .filter(q => q[1])
      .reverse(),
    all = list.filter(i => !i.lock),
    mix = how === 'mix' && lootRule, // venda e desmonte juntos, pela regra de cada raridade
    g = all.reduce((a, i) => a + (mix && mix(i.r) === 2 ? 0 : itemValue(i)), 0),
    f = all.reduce(
      (a, i) => a + (mix && mix(i.r) !== 2 ? 0 : 1) * Math.ceil(FRAG_BY_RARITY[i.r] * (1 + (i.ref || 0) * 0.3)),
      0,
    ),
    v = how === 'dis' ? 'desmontar' : mix ? 'vender ou desmontar' : 'vender';
  openWin(
    how === 'dis' ? 'Confirmar desmonte' : 'Confirmar venda',
    `<p>Você vai ${v} ${all.length === 1 ? '<b>1 item</b>' : `<b>${pl(all.length, 'item', 'itens')}</b>`}, entre eles ${cont.map(([R, n]) => `<b style="color:${R.c}">${n} ${R.n}${n > 1 && !/s$/.test(R.n) ? 's' : ''}</b>`).join(', ')}.</p><div class="igrid">${L.slice(
      0,
      24,
    )
      .map(i => itemCell(i))
      .join('')}</div>${L.length > 24 ? `<p class="mut">e mais ${L.length - 24}.</p>` : ''}
    <p>Você recebe <b class="gold">${how === 'dis' ? pl(fmt(f), 'fragmento', 'fragmentos') : fmt(g) + ' ouro' + (mix ? ` e ${pl(fmt(f), 'fragmento', 'fragmentos')}` : '')}</b>. Isso não tem volta.</p><p class="mut">Para nunca vender um item sem querer, use Travar na mochila.</p><div class="acts"><button class="gbtn red" id="vcS">${how === 'dis' ? 'Desmontar' : mix ? 'Aplicar' : 'Vender'}</button><button class="sbtn" id="vcN">Cancelar</button></div>`,
    {
      after: b => {
        b.querySelector('#vcS').onclick = go;
        b.querySelector('#vcN').onclick = () => openBag();
      },
    },
  );
}
function sellItems(list, how) {
  let g = 0,
    f = 0,
    n = 0;
  const set = new Set(list.filter(i => !i.lock).map(i => i.uid));
  CH.inv = CH.inv.filter(i => {
    if (!set.has(i.uid)) return true;
    n++;
    if (how === 'dis') f += dismantle(i);
    else g += itemValue(i);
    return false;
  });
  CH.gold += g;
  BAGF.picks.clear();
  bagSel = null;
  if (n) {
    sfx(how === 'dis' ? 'clang' : 'coins');
    log(
      how === 'dis'
        ? `${pl(n, 'item desmontado', 'itens desmontados')}: +${pl(fmt(f), 'fragmento', 'fragmentos')}.`
        : `${pl(n, 'item vendido', 'itens vendidos')} por ${fmt(g)} ouro.`,
      'y',
    );
  }
  saveAcct();
  return n;
}
/* venda rápida por filtro (configurável) */
function openQuickSell() {
  const Q = CH.set.qs || (CH.set.qs = { maxR: 1, worse: 1, keepSet: 1, below: 0, how: 'sell' });
  const pick = () =>
    CH.inv.filter(
      i =>
        !i.lock &&
        i.r <= Q.maxR &&
        (!Q.keepSet || !i.set) &&
        (!Q.worse || !CH.eq[i.slot] || itemScore(i) <= itemScore(CH.eq[i.slot])) &&
        (!Q.below || i.ilvl < Q.below),
    );
  const passa = CH.inv.filter(i => i.r <= Q.maxR && (!Q.below || i.ilvl < Q.below)),
    fora = {
      set: passa.filter(i => !i.lock && Q.keepSet && i.set),
      worse: passa.filter(
        i => !i.lock && !(Q.keepSet && i.set) && Q.worse && CH.eq[i.slot] && itemScore(i) > itemScore(CH.eq[i.slot]),
      ),
      lock: passa.filter(i => i.lock),
    };
  const nR = L => {
    const m = L.filter(i => i.r === 5).length;
    return `<b>${L.length}</b>${m ? ` (${m} mítico${m > 1 ? 's' : ''})` : ''}`;
  };
  const L = pick(),
    g = L.reduce((a, i) => a + itemValue(i), 0),
    f = L.reduce((a, i) => a + Math.ceil(FRAG_BY_RARITY[i.r] * (1 + i.ref * 0.3)), 0);
  openWin(
    'Venda rápida',
    `<p class="mut">Escolha as regras. Itens com 🔒 nunca são vendidos.</p>
    <div class="row"><div>Raridade até</div><div class="chips">${RARITIES.map((R, i) => `<button data-qr="${i}" aria-pressed="${Q.maxR === i}" style="color:${R.c}">${R.n}</button>`).join('')}</div></div>
    <div class="row"><div>Só piores que o equipado</div><button data-qt="worse" aria-pressed="${!!Q.worse}">${Q.worse ? 'Sim' : 'Não'}</button></div>
    <div class="row"><div>Guardar peças de conjunto</div><button data-qt="keepSet" aria-pressed="${!!Q.keepSet}">${Q.keepSet ? 'Sim' : 'Não'}</button></div>
    <div class="row"><div>Só abaixo do nível<small>0 = qualquer nível</small></div><input id="qsLv" type="number" min="0" value="${Q.below}" style="width:90px"></div>
    <div class="row"><div>O que fazer</div><div class="chips"><button data-qh="sell" aria-pressed="${Q.how === 'sell'}">Vender</button><button data-qh="dis" aria-pressed="${Q.how === 'dis'}">Desmontar</button></div></div>
    <div class="qsprev">${
      L.length
        ? `<b>${L.length}</b> ${pls(L.length, 'item', 'itens')} · ${Q.how === 'sell' ? `<b class="gold">${fmt(g)} ouro</b>` : `<b>${pl(fmt(f), 'fragmento', 'fragmentos')}</b>`}<div class="igrid">${L.slice(
            0,
            40,
          )
            .map(i => itemCell(i))
            .join('')}</div>`
        : '<span class="mut">Nenhum item com essas regras.</span>'
    }</div>
    ${fora.set.length + fora.worse.length + fora.lock.length ? `<h4>Ficaram de fora</h4>${fora.set.length ? `<div class="row"><div>${nR(fora.set)} por ser peça de conjunto</div><button class="sbtn" data-qt="keepSet">Incluir</button></div>` : ''}${fora.worse.length ? `<div class="row"><div>${nR(fora.worse)} por ser melhor que o seu equipado</div><button class="sbtn" data-qt="worse">Incluir</button></div>` : ''}${fora.lock.length ? `<div class="row"><div>${nR(fora.lock)} com cadeado 🔒</div><button class="sbtn" id="qsUn">Tirar os cadeados</button></div>` : ''}` : ''}
    <div class="acts"><button class="gbtn" id="qsGo" ${L.length ? '' : 'disabled'}>${Q.how === 'sell' ? 'Vender' : 'Desmontar'} ${pl(L.length, 'item', 'itens')}</button><button class="sbtn" id="qsBack">Voltar</button></div>`,
    {
      after: b => {
        b.querySelectorAll('[data-qr]').forEach(
          x =>
            (x.onclick = () => {
              Q.maxR = +x.dataset.qr;
              openQuickSell();
            }),
        );
        b.querySelectorAll('[data-qt]').forEach(
          x =>
            (x.onclick = () => {
              Q[x.dataset.qt] = Q[x.dataset.qt] ? 0 : 1;
              openQuickSell();
            }),
        );
        b.querySelectorAll('[data-qh]').forEach(
          x =>
            (x.onclick = () => {
              Q.how = x.dataset.qh;
              openQuickSell();
            }),
        );
        const un = b.querySelector('#qsUn');
        if (un)
          un.onclick = () => {
            for (const i of fora.lock) i.lock = false;
            saveAcct();
            openQuickSell();
          };
        b.querySelector('#qsLv').onchange = e => {
          Q.below = Math.max(0, +e.target.value || 0);
          openQuickSell();
        };
        b.querySelector('#qsGo').onclick = () => {
          const S = pick();
          vendeCerto(S, Q.how, () => {
            sellItems(S, Q.how);
            openQuickSell();
          });
        };
        b.querySelector('#qsBack').onclick = () => openBag();
      },
    },
  );
}
const setCount = id => (CH ? Object.values(CH.eq).filter(i => i && i.set === id).length : 0);
function itemInfo(it, cmp) {
  const R = RARITIES[it.r],
    s = itemStats(it),
    set = it.set && SETS.find(x => x.id === it.set);
  let h = `<div class="iinfo" style="--rc:${R.c}"><h4 style="color:${R.c}">${esc(it.name)}${it.ref ? ' +' + it.ref : ''}</h4><div class="mut">${R.n} · ${SLOTS.find(x => x.id === it.slot).n} · nível do item ${fmt(it.ilvl)}</div><ul>`;
  for (const k in s.flat)
    h += `<li>${k === 'crit' ? statLine('crit', s.flat[k] * 100, 1) : statLine(k, s.flat[k])}</li>`;
  for (const a of it.aff) h += `<li class="af">${statLine(a.stat, a.v, 1)}</li>`;
  (it.sock || []).forEach(g => {
    if (g) {
      const [id, t] = g.split('_');
      const G = GEMS.find(x => x.id === id);
      h += `<li style="color:${G.c}">${ic(gemIcon(id, +t), 'inl')} ${G.n} ${gemaCorte(G.id, t)}: ${statLine(G.stat, GEM_VALUES[G.stat][t - 1], 1)}</li>`;
    } else h += `<li class="mut">◇ engaste vazio</li>`;
  });
  h += '</ul>';
  if (set)
    h += `<div class="set" style="color:${set.c}">Conjunto ${set.n} <small>(${setCount(set.id)} de 6 equipadas)</small>${[
      2, 4, 6,
    ]
      .map(
        q =>
          `<br><span class="${setCount(set.id) >= q ? 'up' : 'mut'}">${setCount(set.id) >= q ? '✓ ' : ''}${pl(q, 'peça', 'peças')}: ${Object.entries(
            set['b' + q],
          )
            .map(([k, v]) => statLine(k, v, 1))
            .join(', ')}</span>`,
      )
      .join('')}</div>`;
  if (cmp !== undefined) h += itemDiff(it, cmp);
  h += `<div class="mut">Valor de venda: ${fmt(itemValue(it))} ouro</div></div>`;
  return h;
}
/* comparação: soma o que cada item dá (base, afixos e gemas) e mostra a diferença */
function itemStatMap(it) {
  const o = {};
  if (!it) return o;
  const add = (k, v) => (o[k] = (o[k] || 0) + v),
    s = itemStats(it);
  for (const k in s.flat) k === 'crit' ? add('p:crit', s.flat[k] * 100) : add('f:' + k, s.flat[k]);
  for (const a of it.aff) add('p:' + a.stat, a.v);
  (it.sock || []).forEach(g => {
    if (!g) return;
    const [id, t] = g.split('_'),
      G = GEMS.find(x => x.id === id);
    if (G) add('p:' + G.stat, GEM_VALUES[G.stat][t - 1]);
  });
  return o;
}
function itemDiff(it, cmp) {
  const a = itemStatMap(it),
    b = itemStatMap(cmp),
    keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  const rows = keys
    .map(k => {
      const d = (a[k] || 0) - (b[k] || 0),
        pct = k[0] === 'p',
        st = k.slice(2);
      if (Math.abs(d) < (pct ? 0.05 : 0.5)) return '';
      return `<li class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲ ' : '▼ '}${statLine(st, Math.abs(d), pct).replace('+', d > 0 ? '+' : '−')}</li>`;
    })
    .join('');
  const d = itemScore(it) - (cmp ? itemScore(cmp) : 0);
  return `<div class="cmpb"><div class="mut">${cmp ? 'Comparado com: <b style="color:' + RARITIES[cmp.r].c + '">' + esc(cmp.name) + '</b>' : 'Nada equipado neste espaço'}</div><ul>${rows || '<li class="mut">mesmos atributos</li>'}</ul><div class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲ melhor no geral' : '▼ pior no geral'} (poder ${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))})</div></div>`;
}
/* dica flutuante ao passar o mouse num item */
function showItemTip(el, it, cmp) {
  let t = $('itip');
  if (!t) {
    t = document.createElement('div');
    t.id = 'itip';
    document.body.appendChild(t);
  }
  t.innerHTML = itemInfo(it, cmp);
  t.hidden = false;
  const r = el.getBoundingClientRect(),
    w = t.offsetWidth,
    h = t.offsetHeight;
  let x = r.right + 10,
    y = r.top;
  if (x + w > innerWidth - 8) x = r.left - w - 10;
  if (x < 8) x = 8;
  if (y + h > innerHeight - 8) y = innerHeight - h - 8;
  t.style.left = x + 'px';
  t.style.top = Math.max(8, y) + 'px';
}
function hideItemTip() {
  const t = $('itip');
  if (t) t.hidden = true;
}
let bagSel = null,
  bagTab = 'inv';
function bagSlotCell(id) {
  const S = SLOTS.find(x => x.id === id),
    it = CH.eq[id];
  return `<div class="pslot" data-ps="${id}">${it ? itemCell(it, bagSel === it.uid) : `<button class="it empty" title="${S.n}">${ic(S.i)}</button>`}<span>${S.n}</span></div>`;
}
function openBag() {
  const S = calcStats(CH);
  const inv = bagList();
  const sel = bagSel && (CH.inv.find(i => i.uid === bagSel) || Object.values(CH.eq).find(i => i && i.uid === bagSel));
  const isEq = sel && Object.values(CH.eq).includes(sel);
  const gems =
    Object.entries(CH.gems)
      .filter(([, n]) => n > 0)
      .sort(ordemGema)
      .map(([k, n]) => {
        const [id, t] = k.split('_');
        const G = GEMS.find(x => x.id === id);
        return `<div class="mcell" style="--rc:${G.c}">${ic(gemIcon(id, +t))}<b>${G.n} ${gemaCorte(G.id, t)}</b><small>${statLine(G.stat, GEM_VALUES[G.stat][t - 1], 1)}</small><i>×${n}</i></div>`;
      })
      .join('') || '<p class="mut">Nenhuma gema ainda. Elas caem de chefes e da mineração.</p>';
  const mats =
    Object.entries(CH.mats)
      .filter(([, n]) => n > 0)
      .sort(ordemMat)
      .map(
        ([k, n]) =>
          `<div class="mcell" style="--rc:${MATS[k].c}">${ic(MATS[k].i)}<b>${MATS[k].n}</b><i>×${fmt(n)}</i></div>`,
      )
      .join('') || '<p class="mut">Nenhum material. Colete na pedreira, na horta e no lago.</p>';
  const setsOn = Object.entries(S.sets)
    .map(([id, n]) => {
      const s2 = SETS.find(x => x.id === id);
      return `<div class="setp" style="--rc:${s2.c}"><b>${s2.n}</b><span>${n}/6</span></div>`;
    })
    .join('');
  const stat = (i, n, v, c, d) =>
    `<div class="scard"${d ? ` title="${d}"` : ''}${c ? ` style="--sc:${c}"` : ''}>${ic(i)}<div><small>${n}</small><b>${v}</b></div></div>`;
  const filtered = inv.length !== CH.inv.length,
    empties = filtered ? 0 : Math.max(0, Math.min(INV_MAX, Math.ceil((CH.inv.length + 1) / 8) * 8 + 8) - CH.inv.length);
  const cap = CH.inv.length / INV_MAX;
  const det =
    sel && !BAGF.multi
      ? itemInfo(sel, isEq ? undefined : CH.eq[sel.slot] || null) +
        `<div class="acts i2acts">${isEq ? '<button class="sbtn" id="bUneq">Desequipar</button>' : `<button class="gbtn" id="bEq">Equipar</button><button class="sbtn" id="bLockOne">${sel.lock ? '🔓 Destravar' : '🔒 Travar'}</button>${sel.lock ? '' : '<button class="sbtn" id="bSell">Vender · ' + fmt(itemValue(sel)) + '</button><button class="sbtn" id="bDis">Desmontar · +' + Math.ceil(FRAG_BY_RARITY[sel.r] * (1 + sel.ref * 0.3)) + '</button>'}`}${MAP.kind === 'city' ? '<button class="sbtn" id="bForge">Forja</button>' : ''}</div>`
      : BAGF.multi
        ? `<div class="i2empty"><b>${BAGF.picks.size}</b> ${pls(BAGF.picks.size, 'item selecionado', 'itens selecionados')}<div class="acts"><button class="sbtn" id="mAll">Selecionar os mostrados</button><button class="gbtn" id="mSell" ${BAGF.picks.size ? '' : 'disabled'}>Vender</button><button class="sbtn" id="mDis" ${BAGF.picks.size ? '' : 'disabled'}>Desmontar</button><button class="sbtn" id="mLock" ${BAGF.picks.size ? '' : 'disabled'}>Travar/destravar</button></div></div>`
        : `<div class="i2empty">${ic('backpack')}${celOn() ? '<p>Toque num item para ver os detalhes.</p><p class="mut">▲ verde = melhor que o seu.</p>' : '<p>Clique num item para ver os detalhes.</p><p class="mut">Passe o mouse para comparar com o que está equipado. ▲ verde = melhor que o seu.</p><p class="mut">Dois cliques equipam ou tiram. Você também pode arrastar o item até o herói.</p>'}</div>`;
  openWin(
    'Mochila',
    `<div class="tabs i2tabs"><button data-tab="inv" aria-pressed="${bagTab === 'inv'}">${ic('backpack', 'inl')} Equipamento</button><button data-tab="gems" aria-pressed="${bagTab === 'gems'}">${ic('cut-diamond', 'inl')} Gemas</button><button data-tab="mats" aria-pressed="${bagTab === 'mats'}">${ic('ore', 'inl')} Materiais</button><span class="i2gold">${ic('coins', 'inl')} ${fmt(CH.gold)}</span></div>
  ${
    bagTab === 'inv'
      ? `<div class="inv2">
    <section class="i2doll"><div class="i2name"><b>${esc(CH.name)}</b><span>${CLASSES[CH.cls].nome} · nível ${fmt(CH.lvl)}</span></div>
      <div class="paper"><div class="pcol">${['elmo', 'peito', 'calcas', 'botas'].map(bagSlotCell).join('')}</div><div class="pfig"><canvas id="bagFig" width="160" height="160"></canvas><div class="ppow"><small>Poder</small><b>${fmt(power(CH))}</b></div></div><div class="pcol">${['arma', 'anel', 'amuleto'].map(bagSlotCell).join('')}</div></div>
      <div class="i2stats">${stat('broadsword', 'Ataque', fmt(S.atkV || S.atk), '#ff9a5a')}${stat('round-shield', 'Defesa', fmt(S.def), '#9fd0ff')}${stat('heart-plus', 'Vida', fmt(S.mhp), '#ff5a6a')}${stat('crosshair', 'Crítico', S.crit.toFixed(1).replace('.', ',') + '%', '#ffd166', S.critT > 50 ? `Seus itens, roda e gemas somam ${S.critT.toFixed(0)}% de crítico. Até 50% conta inteiro; acima disso rende cada vez menos e nunca passa de 85%. Metade do que sobra vira dano crítico.` : '')}${stat('explosion-rays', 'Dano crítico', '+' + S.critDmg.toFixed(0) + '%', '#ff8a3d')}${stat('sprint', 'Ataques/s', (1000 / S.aspd).toFixed(2).replace('.', ','), '#fff27a')}</div>
      ${setsOn ? `<div class="i2sets">${setsOn}</div>` : ''}</section>
    <section class="i2bag"><div class="bagtool"><input id="bQ" placeholder="🔍 Buscar item…" value="${esc(BAGF.q)}"><select id="bSlot"><option value="">Todos os tipos</option>${SLOTS.map(x => `<option value="${x.id}" ${BAGF.slot === x.id ? 'selected' : ''}>${x.n}</option>`).join('')}</select><select id="bSort">${[
      ['r', 'Raridade'],
      ['lvl', 'Nível'],
      ['pow', 'Poder'],
      ['val', 'Valor'],
      ['slot', 'Tipo'],
    ]
      .map(([k, n]) => `<option value="${k}" ${BAGF.sort === k ? 'selected' : ''}>Ordenar: ${n}</option>`)
      .join('')}</select></div>
      <div class="chips bagr">${RARITIES.map((R, i) => `<button data-fr="${i}" aria-pressed="${BAGF.r.includes(i)}" style="--c:${R.c}"><i style="background:${R.c}"></i>${R.n}</button>`).join('')}<button data-fb aria-pressed="${BAGF.better}">▲ Melhores</button><button data-fm aria-pressed="${BAGF.multi}">☑ Vários</button></div>
      <div class="capbar"><i style="width:${cap * 100}%;background:${cap > 0.9 ? '#e5484d' : cap > 0.7 ? '#ffb347' : '#5bd06a'}"></i><span>${CH.inv.length}/${INV_MAX} itens${filtered ? ` · mostrando ${inv.length}` : ''}</span></div>
      <div class="igrid i2grid">${inv.map(i => itemCell(i, bagSel === i.uid)).join('')}${'<div class="it slot0"></div>'.repeat(empties)}${!inv.length && filtered ? '<p class="mut" style="grid-column:1/-1">Nada aqui com esses filtros.</p>' : ''}</div>
      <div class="acts i2foot"><button class="gbtn" id="bBest" title="Coloca o item mais forte da mochila em cada espaço">▲ Equipar os melhores</button><button class="sbtn" id="bArr" title="Organiza por tipo e, dentro de cada tipo, do mais raro para o mais comum">Arrumar</button><button class="sbtn" id="bQuick">⚡ Venda rápida</button><button class="sbtn" id="bLoot">Auto venda</button></div></section>
    <section class="i2det">${det}</section></div>`
      : `<div class="mgrid2 bagm">${bagTab === 'gems' ? gems : mats}</div>${bagTab === 'mats' ? `<div class="acts"><button class="sbtn" id="bArrM">${CH.set.matArr ? 'Ordem de chegada' : 'Arrumar'}</button></div>` : ''}`
  }`,
    {
      cls: 'enorme',
      after: b => {
        const fig = b.querySelector('#bagFig');
        if (fig && P && P.spr && P.spr.img) {
          const loop = () => {
            if (!fig.isConnected) return;
            drawPreview(fig, P.spr.img, 0, performance.now(), false, armaDe(P));
            requestAnimationFrame(loop);
          };
          loop();
        }
        b.querySelectorAll('.pslot .empty').forEach(
          x =>
            (x.onclick = () => {
              BAGF.slot = x.closest('.pslot').dataset.ps;
              openBag();
            }),
        );

        b.querySelectorAll('[data-tab]').forEach(
          x =>
            (x.onclick = () => {
              bagTab = x.dataset.tab;
              openBag();
            }),
        );
        b.querySelectorAll('.i2grid [data-uid], .pslot [data-uid]').forEach(x => {
          bagArrasta(x, b);
          x.onclick = () => {
            hideItemTip();
            if (performance.now() - BDR.fim < 250) return;
            const u = +x.dataset.uid,
              t = performance.now();
            if (!BAGF.multi && BDR.u === u && t - BDR.t < 380) {
              BDR.u = 0;
              const it = bagAcha(u);
              if (it) return CH.eq[it.slot] === it ? desequipa(it) : equipa(it);
            }
            BDR.u = u;
            BDR.t = t;
            if (BAGF.multi && CH.inv.some(i => i.uid === u)) {
              BAGF.picks.has(u) ? BAGF.picks.delete(u) : BAGF.picks.add(u);
            } else bagSel = u;
            openBag();
          };
          if (matchMedia('(hover: hover)').matches) {
            x.onmouseenter = () => {
              const u = +x.dataset.uid,
                it = CH.inv.find(i => i.uid === u) || Object.values(CH.eq).find(i => i && i.uid === u);
              if (!it) return;
              const eq = Object.values(CH.eq).includes(it);
              showItemTip(x, it, eq ? undefined : CH.eq[it.slot] || null);
            };
            x.onmouseleave = hideItemTip;
          }
        });
        const q = id => b.querySelector(id);
        if (q('#bEq')) q('#bEq').onclick = () => equipa(sel);
        if (q('#bUneq')) q('#bUneq').onclick = () => desequipa(sel);
        if (q('#bSell'))
          q('#bSell').onclick = () =>
            vendeCerto([sel], 'sell', () => {
              sellItems([sel], 'sell');
              openBag();
            });
        if (q('#bForge')) q('#bForge').onclick = () => openForge(sel);
        if (q('#bQ')) {
          q('#bQ').oninput = e => {
            BAGF.q = e.target.value.toLowerCase().trim();
            b.querySelectorAll('.igrid .it').forEach(
              c => (c.hidden = !!BAGF.q && c.dataset.n != null && !c.dataset.n.includes(BAGF.q)),
            );
          };
          q('#bQ').onchange = () => openBag();
        }
        if (q('#bSlot'))
          q('#bSlot').onchange = e => {
            BAGF.slot = e.target.value;
            openBag();
          };
        if (q('#bArrM'))
          q('#bArrM').onclick = () => {
            CH.set.matArr = !CH.set.matArr;
            saveAcct();
            openBag();
          };
        if (q('#bArr'))
          q('#bArr').onclick = () => {
            arruma();
            openBag();
          };
        if (q('#bSort'))
          q('#bSort').onchange = e => {
            BAGF.sort = CH.set.bagSort = e.target.value;
            openBag();
          };
        b.querySelectorAll('[data-fr]').forEach(
          x =>
            (x.onclick = () => {
              const r = +x.dataset.fr,
                i = BAGF.r.indexOf(r);
              i >= 0 ? BAGF.r.splice(i, 1) : BAGF.r.push(r);
              openBag();
            }),
        );
        if (q('[data-fb]'))
          q('[data-fb]').onclick = () => {
            BAGF.better = !BAGF.better;
            openBag();
          };
        if (q('[data-fm]'))
          q('[data-fm]').onclick = () => {
            BAGF.multi = !BAGF.multi;
            BAGF.picks.clear();
            openBag();
          };
        if (q('#mAll'))
          q('#mAll').onclick = () => {
            inv.forEach(i => BAGF.picks.add(i.uid));
            openBag();
          };
        if (q('#mSell'))
          q('#mSell').onclick = () => {
            const S = CH.inv.filter(i => BAGF.picks.has(i.uid));
            vendeCerto(S, 'sell', () => {
              sellItems(S, 'sell');
              openBag();
            });
          };
        if (q('#mDis'))
          q('#mDis').onclick = () => {
            const S = CH.inv.filter(i => BAGF.picks.has(i.uid));
            vendeCerto(S, 'dis', () => {
              sellItems(S, 'dis');
              openBag();
            });
          };
        if (q('#mLock'))
          q('#mLock').onclick = () => {
            const L = CH.inv.filter(i => BAGF.picks.has(i.uid)),
              v = !L.every(i => i.lock);
            L.forEach(i => (i.lock = v));
            BAGF.picks.clear();
            openBag();
          };
        if (q('#bLockOne'))
          q('#bLockOne').onclick = () => {
            sel.lock = !sel.lock;
            openBag();
          };
        if (q('#bBest'))
          q('#bBest').onclick = () => {
            const a = power(CH);
            autoEquip();
            refreshLook();
            const d = power(CH) - a;
            sfx(d > 0 ? 'clang' : 'click');
            log(d > 0 ? `Equipado! Poder +${fmt(d)}.` : 'Você já usa os melhores itens.', d > 0 ? 'y' : 'w');
            saveAcct();
            openBag();
          };
        if (q('#bQuick')) q('#bQuick').onclick = () => openQuickSell();
        if (q('#bDis'))
          q('#bDis').onclick = () =>
            vendeCerto([sel], 'dis', () => {
              const n = dismantle(sel);
              CH.inv = CH.inv.filter(i => i !== sel);
              bagSel = null;
              log(`Desmontado: +${pl(n, 'Fragmento Arcano', 'Fragmentos Arcanos')}.`, 'p');
              sfx('clang');
              openBag();
            });
        if (q('#bLoot')) q('#bLoot').onclick = () => openLootRules('itens');
      },
    },
  );
}

/* regras de venda e desmonte automáticos: itens do personagem, itens de pet e gemas, cada um com as suas */
let lootTab = 'itens';
function openLootRules(tab) {
  if (typeof tab === 'string') lootTab = tab;
  lootRule(0);
  lootPet(0);
  lootGem(1);
  const L = CH.set.loot,
    T = {
      itens: ['broadsword', 'Itens do personagem'],
      pets: ['paw', 'Itens de pet'],
      gemas: ['cut-diamond', 'Gemas'],
    };
  const bts = (k, i, v, acts, forte) =>
    `<div class="chips">${acts.map((t, a) => `<button data-lr="${k}:${i}:${a}" ${forte ? 'data-forte="1"' : ''} aria-pressed="${v === a}">${t}</button>`).join('')}</div>`;
  const C = {
    itens: `<p class="mut">Vale para o que cai dos monstros, também no Idle e com o jogo fechado. Desmontar dá <b>Fragmentos Arcanos</b>, usados na forja. Com a mochila cheia, o que ia ser guardado é vendido.</p>${RARITIES.map((R, i) => `<div class="row"><div><b style="color:${R.c}">${R.n}</b><small>vende por ~${fmt(itemValue({ ilvl: CH.lvl, r: i, ref: 0 }))} ouro · desmonta em ${pl(FRAG_BY_RARITY[i], 'fragmento', 'fragmentos')}</small></div>${bts('loot', i, L[i], LOOT_ACTS, i >= CARO)}</div>`).join('')}`,
    pets: `<p class="mut">Armas, armaduras e amuletos dos pets que caem na dungeon. O que você compra no baú do pet nunca é vendido sozinho.</p>${RARITIES.map((R, i) => `<div class="row"><div><b style="color:${R.c}">${R.n}</b><small>vende por ${fmt(petVenda({ r: i, ref: 0 }))} ouro</small></div>${bts('lootPet', i, lootPet(i), ['Guardar', 'Vender'], i >= CARO)}</div>`).join('')}`,
    gemas: `<p class="mut">Gemas que caem dos chefes. As da mina e da joalheira ficam sempre com você.</p>${[1, 2].map(t => `<div class="row"><div><b>${GEM_TIERS[t - 1]}</b><small>vende por ${fmt(gemVenda(t))} ouro</small></div>${bts('lootGem', t - 1, lootGem(t), ['Guardar', 'Vender'])}</div>`).join('')}`,
  };
  openWin(
    'Auto venda',
    `<div class="tabs">${Object.entries(T)
      .map(([k, [i, n]]) => `<button data-lt="${k}" aria-pressed="${lootTab === k}">${ic(i, 'inl')} ${n}</button>`)
      .join('')}</div>${C[lootTab]}
  <div class="acts">${lootTab === 'gemas' ? '' : `<button class="gbtn" id="lrNow">Aplicar no que já tenho</button>`}<button class="sbtn" id="lrBack">Abrir a mochila</button></div>`,
    {
      ico: 'shop',
      after: b => {
        b.querySelectorAll('[data-lt]').forEach(x => (x.onclick = () => openLootRules(x.dataset.lt)));
        b.querySelectorAll('[data-lr]').forEach(
          x =>
            (x.onclick = () => {
              const [k, i, a] = x.dataset.lr.split(':'),
                S = CH.set[k];
              if (+a && x.dataset.forte && S[i] !== +a && x.dataset.ok !== '1') {
                x.dataset.ok = '1';
                x.textContent = `${LOOT_ACTS[a]} todo ${RARITIES[i].n}?`;
                return;
              }
              S[i] = +a;
              saveAcct();
              openLootRules();
            }),
        );
        const now1 = b.querySelector('#lrNow');
        if (now1)
          now1.onclick = () => {
            if (lootTab === 'pets') {
              const v = petItens().filter(i => lootPet(i.r)),
                g = v.reduce((a, i) => a + petVenda(i), 0);
              if (!v.length) {
                log('Nenhum item de pet com essas regras.', 'w');
                return;
              }
              CH.pets.itens = petItens().filter(i => !v.includes(i));
              CH.gold += g;
              sfx('coins');
              log(`${pl(v.length, 'item de pet vendido', 'itens de pet vendidos')} por ${fmt(g)} ouro.`, 'y');
              saveAcct();
              openLootRules();
              return;
            }
            const vai = CH.inv.filter(i => !i.lock && L[i.r]);
            if (!vai.length) return log('Nenhum item da mochila com essas regras.', 'w');
            vendeCerto(
              vai,
              vai.every(i => L[i.r] === 2) ? 'dis' : vai.every(i => L[i.r] === 1) ? 'sell' : 'mix',
              () => {
                const inv = CH.inv;
                CH.inv = [];
                let g = 0,
                  f = 0;
                for (const it of inv) {
                  const r = it.lock ? 0 : L[it.r];
                  if (r === 1) {
                    g += itemValue(it);
                  } else if (r === 2) f += dismantle(it);
                  else CH.inv.push(it);
                }
                CH.gold += g;
                log(`Mochila organizada: +${fmt(g)} ouro, +${pl(fmt(f), 'fragmento', 'fragmentos')}.`, 'y');
                if (g) sfx('coins');
                openLootRules();
              },
            );
          };
        b.querySelector('#lrBack').onclick = () => openBag();
      },
    },
  );
}
/* ---------- equipar e desequipar: botão, dois cliques ou arrastando ---------- */
function equipa(it) {
  if (!it || !CH.inv.includes(it)) return;
  const old = CH.eq[it.slot];
  CH.eq[it.slot] = it;
  CH.inv = CH.inv.filter(i => i !== it);
  if (old) CH.inv.push(old);
  bagSel = it.uid;
  calcStats(CH);
  refreshLook();
  sfx('clang', 0.5);
  saveAcct();
  openBag();
}
function desequipa(it) {
  if (!it || CH.eq[it.slot] !== it) return;
  if (CH.inv.length >= INV_MAX) return alertWin('Mochila cheia.');
  delete CH.eq[it.slot];
  CH.inv.push(it);
  bagSel = it.uid;
  calcStats(CH);
  refreshLook();
  sfx('click');
  saveAcct();
  openBag();
}
const bagAcha = u => CH.inv.find(i => i.uid === u) || Object.values(CH.eq).find(i => i && i.uid === u);
const BDR = { u: 0, t: 0, d: null, fim: 0 };
/* o mouse arrasta na hora; no toque, segure um instante (para não atrapalhar a rolagem) */
function bagArrasta(x, b) {
  x.addEventListener('dragstart', e => e.preventDefault());
  x.addEventListener('pointerdown', e => {
    if (e.button || BAGF.multi) return;
    const it = bagAcha(+x.dataset.uid);
    if (!it) return;
    const eq = CH.eq[it.slot] === it,
      D = (BDR.d = { x0: e.clientX, y0: e.clientY, on: 0, g: null, alvo: null }),
      toque = e.pointerType === 'touch';
    let tm = 0;
    const abre = () => {
      D.on = 1;
      hideItemTip();
      const g = (D.g = x.cloneNode(true));
      g.className = 'it barr';
      const r = x.getBoundingClientRect();
      g.style.width = r.width + 'px';
      g.style.height = r.height + 'px';
      document.body.append(g);
      mexe(D.x0, D.y0);
      x.classList.add('saiu');
      b.querySelectorAll(eq ? '.i2grid' : `.pslot[data-ps="${it.slot}"]`).forEach(z => z.classList.add('solta'));
    };
    const mexe = (cx, cy) => {
      D.g.style.left = cx + 'px';
      D.g.style.top = cy + 'px';
      const z = document.elementFromPoint(cx, cy),
        a = z && z.closest(eq ? '.i2bag' : '.i2doll');
      D.alvo = a;
      b.querySelectorAll('.solta').forEach(q => q.classList.toggle('em', !!a));
    };
    const mv = q => {
        if (q.pointerId !== e.pointerId) return;
        if (!D.on) {
          if (Math.hypot(q.clientX - D.x0, q.clientY - D.y0) < 6) return;
          if (toque) {
            fim();
            return;
          }
          abre();
        }
        mexe(q.clientX, q.clientY);
      },
      seg = q => {
        if (D.on) q.preventDefault();
      };
    const fim = q => {
      clearTimeout(tm);
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', fim);
      x.removeEventListener('touchmove', seg);
      if (D.g) D.g.remove();
      x.classList.remove('saiu');
      b.querySelectorAll('.solta').forEach(z => z.classList.remove('solta', 'em'));
    };
    const up = q => {
      if (q.pointerId !== e.pointerId) return;
      const on = D.on,
        al = D.alvo;
      fim();
      if (!on) return;
      BDR.fim = performance.now();
      if (al) eq ? desequipa(it) : equipa(it);
    };
    addEventListener('pointermove', mv);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', fim);
    if (toque) {
      x.addEventListener('touchmove', seg, { passive: false });
      tm = setTimeout(abre, 260);
    }
  });
}

export { INV_MAX, itemCell, itemInfo, openBag, hideItemTip, openLootRules, CARO, showItemTip, openQuickSell };
