import './mochila.js'; // ordem de carga
import { fmt, MAXLVL, esc } from '../../core/util.js';
import { calcStats, itemStats } from '../../regras/atributos.js';
import { statLine, genItem, evoItem, evoCusto, evoDegrau, miticoCusto } from '../../regras/itens.js';
import { CH, saveAcct, salvaJa } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { STAT_NAMES } from '../../dados/classes/base.js';
import { GEMS, REFINE_CHANCE, refineCost, MATS, GEM_VALUES, RARITIES, gemaCorte, matNome } from '../../dados/itens.js';
import { gemIcon } from '../../dados/icones/itens.js';
import { P } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { FXP, efeet, flash } from '../../motor/efeitos/particulas.js';
import { anim } from '../../motor/efeitos/animacoes.js';
import { eColumn } from '../../motor/efeitos/pecas.js';
import { log, openWin, ic } from '../base.js';
import { itemCell, itemInfo } from './mochila.js';
/* ---------------- forja ---------------- */
let forgeSel = null,
  forgeFrag = false;
let forgeTab = 'refino';
/* FORJA MÍTICA: transforma um item Lendário num Mítico do mesmo tipo (e do mesmo conjunto) */
/* o Mítico nasce no nível do item ou no seu, o que for maior: o custo segue esse mesmo nível, igual para arma, armadura e joia (v94) */
const mythicCost = it => miticoCusto(Math.max(it.ilvl, CH ? CH.lvl : 1, 1));
const FORJA_N = {
  gold: 'Ouro',
  fragmento: 'Fragmento Arcano (desmonte itens)',
  adamantita: 'Adamantita (Minas, camadas 9 e 10)',
  mitril: 'Mitril (Minas, camadas 9 e 10)',
  cristal: 'Cristal Arcano',
};
const forjaTem = k => (k === 'gold' ? CH.gold : CH.mats[k] || 0),
  forjaPode = c => Object.keys(c).every(k => forjaTem(k) >= c[k]),
  forjaPaga = c => {
    for (const k in c) k === 'gold' ? (CH.gold -= c[k]) : (CH.mats[k] = (CH.mats[k] || 0) - c[k]);
  };
/* onde conseguir cada coisa: aparece embaixo de tudo o que está faltando */
const ONDE = {
  gold: 'dungeons, eventos dos arredores e venda de itens',
  fragmento: 'desmonte equipamentos na Mochila; o Edrin também vende',
  cristal: 'Minas, nas camadas mais fundas; a Nara vende em Valdória',
  adamantita: 'só nas Minas, camadas 9 e 10',
  mitril: 'só nas Minas, camadas 9 e 10',
  ferro: 'Minas; a Nara vende',
  cobre: 'Minas, primeiras camadas; a Nara vende',
  carvao: 'Minas, primeiras camadas; a Nara vende',
  prata: 'Minas, camadas do meio; a Nara vende',
  ouro: 'Minas, camadas do meio; a Nara vende',
  erva: 'colha nos canteiros das cidades',
  flor: 'colha nos canteiros das cidades',
  raiz: 'colha nos canteiros das cidades',
  po_lunar: 'monstros da Noite perigosa, nos arredores das cidades',
  couro_noturno: 'monstros da Noite perigosa, nos arredores das cidades',
  presa_sombria: 'Noite perigosa (raro) e guardião do Portal instável',
  coracao_gelo: 'Besta de Gelo, quando neva',
  pena_trovao: 'Fera do Trovão, quando chove',
  pedaco_chave: 'altares do Covil dos Uivos, em Valdória',
};
const ondeDe = k => ONDE[k] || (/^(tilapia|truta|salmao)/.test(k) ? 'pescaria' : '');
const nomeMat = k => (FORJA_N[k] || (MATS[k] && MATS[k].n) || k).replace(/ \(.*\)$/, '');
const forjaFalta = c => {
  const falta = Object.keys(c).filter(k => c[k] > 0 && forjaTem(k) < c[k]);
  return falta.length
    ? `<div class="fj-falta"><b>O que falta</b>${falta.map(k => `<p><span>${fmt(c[k] - forjaTem(k))}× ${nomeMat(k)}</span>${ondeDe(k) ? `<small>Onde: ${ondeDe(k)}.</small>` : ''}</p>`).join('')}</div>`
    : '';
};
const forjaCusto = c =>
  Object.keys(c)
    .filter(k => c[k] > 0)
    .map(
      k =>
        `<div class="row"><div>${FORJA_N[k] || (MATS[k] && MATS[k].n) || k}</div><b class="${forjaTem(k) >= c[k] ? 'up' : 'down'}">${fmt(forjaTem(k))} / ${fmt(c[k])}</b></div>`,
    )
    .join('') + forjaFalta(c);
const forjaItens = f =>
    [...Object.values(CH.eq).filter(Boolean), ...CH.inv].filter(f).sort((a, b) => b.r - a.r || b.ilvl - a.ilvl),
  forjaGrade = (L, sel, det, vazio) =>
    `<div class="bag"><div class="invw"><div class="igrid">${L.map(i => itemCell(i, sel && sel.uid === i.uid)).join('') || `<p class="mut">${vazio}</p>`}</div></div><div class="invw">${det}</div></div>`;
/* ---------- evoluir (v109) ---------- */
function openEvoForge() {
  const L = forjaItens(i => i.r === 5),
    sel = L.find(i => i.uid === forgeSel) || L[0],
    alvo = evoDegrau(CH.lvl);
  let det = '<p class="mut">Só itens <b style="color:#ff3d6e">Míticos</b> evoluem. Crie um na aba Forja Mítica.</p>';
  if (sel) {
    const prox =
      sel.ilvl < 1e4
        ? 1e4
        : sel.ilvl < 1e6
          ? (Math.floor(sel.ilvl / 1e4) + 1) * 1e4
          : (Math.floor(sel.ilvl / 1e7) + 1) * 1e7;
    if (alvo > sel.ilvl) {
      const n = evoItem(sel, alvo),
        c = evoCusto(sel.ilvl, alvo),
        a = itemStats(sel),
        d = itemStats(n),
        lin = (k, x, y, p) =>
          `<div class="row"><div>${STAT_NAMES[k]}</div><b>${p ? x.toFixed(1).replace('.', ',') + '%' : fmt(x)} <span class="up">→ ${p ? y.toFixed(1).replace('.', ',') + '%' : fmt(y)}</span></b></div>`;
      det = `<h4 style="color:${RARITIES[5].c}">${esc(sel.name)}${sel.ref ? ' +' + sel.ref : ''}</h4><p>Nível do item: <b>${fmt(sel.ilvl)}</b> → <b class="up">${fmt(alvo)}</b></p>${Object.keys(
        a.flat,
      )
        .filter(k => k !== 'crit')
        .map(k => lin(k, a.flat[k], d.flat[k]))
        .join(
          '',
        )}${sel.aff.map((q, i) => lin(q.stat, q.v, n.aff[i].v, 1)).join('')}<h4>Custo</h4>${forjaCusto(c)}<div class="acts"><button class="gbtn" id="fEvo" ${forjaPode(c) ? '' : 'disabled'}>Evoluir</button></div><p class="mut">O item mantém os atributos, o refino, as gemas e o conjunto. Não falha.</p>`;
    } else
      det =
        itemInfo(sel) +
        `<p class="mut">${prox > MAXLVL ? 'Este item já está no nível máximo.' : `A próxima evolução é no nível <b>${fmt(prox)}</b>. Você está no ${fmt(CH.lvl)}.`}</p>`;
  }
  return forjaGrade(L, sel, det, 'Nenhum item mítico.');
}
function doEvo() {
  const L = forjaItens(i => i.r === 5),
    sel = L.find(i => i.uid === forgeSel) || L[0],
    alvo = evoDegrau(CH.lvl);
  if (!sel || alvo <= sel.ilvl) return;
  const c = evoCusto(sel.ilvl, alvo);
  if (!forjaPode(c)) return;
  forjaPaga(c);
  Object.assign(sel, evoItem(sel, alvo));
  forgeSel = sel.uid;
  calcStats(CH);
  salvaJa();
  sfx('tadaa');
  flash('#ff3d6e', 0.25);
  const [x, y] = efeet(P);
  FXP.loot(x, y, '#ff3d6e');
  anim && anim('pilar', x, y, { pal: 'sangue', sc: 1.2, ay: 0.96, life: 1200 });
  log(`${sel.name} evoluiu para o nível ${fmt(alvo)}!`, 'loot', '#ff3d6e');
}
/* ---------- encantar com trava (v109): na forja e no altar da casa, onde sai mais barato ---------- */
const ENC = { uid: 0, t: new Set() },
  encTrava = it => {
    if (ENC.uid !== it.uid) {
      ENC.uid = it.uid;
      ENC.t = new Set();
    }
    return ENC.t;
  };
const encCusto = (it, desc = 1.2) => {
  const m = 2 ** encTrava(it).size;
  return {
    gold: Math.round((300 + it.ilvl * 20) * (it.r + 1) * desc) * m,
    fragmento: Math.max(1, Math.round((it.r + 1) * 6 * desc)) * m,
  };
};
function encHtml(it, desc) {
  const t = encTrava(it),
    c = encCusto(it, desc),
    cheio = t.size >= it.aff.length - 1;
  return `<h4>Atributos extras</h4><p class="mut">Trave os que você quer manter. Encantar sorteia só os outros. Cada trava dobra o preço.</p>${it.aff.map((a, i) => `<div class="row"><div>${t.has(i) ? '<b class="up">' : ''}${statLine(a.stat, a.v, 1)}${t.has(i) ? '</b>' : ''}</div><button data-tr="${i}" aria-pressed="${t.has(i)}" ${!t.has(i) && cheio ? 'disabled' : ''}>${t.has(i) ? '🔒 Travado' : 'Travar'}</button></div>`).join('')}<h4>Custo</h4>${forjaCusto(c)}<div class="acts"><button class="gbtn" id="encB" ${forjaPode(c) ? '' : 'disabled'}>Encantar</button></div>`;
}
function encBind(b, it, desc, volta) {
  if (!it) return;
  b.querySelectorAll('[data-tr]').forEach(
    x =>
      (x.onclick = () => {
        const t = encTrava(it),
          i = +x.dataset.tr;
        t.has(i) ? t.delete(i) : t.add(i);
        volta();
      }),
  );
  const e = b.querySelector('#encB');
  if (!e) return;
  e.onclick = () => {
    const c = encCusto(it, desc);
    if (!forjaPode(c)) return;
    forjaPaga(c);
    const t = encTrava(it),
      nw = genItem(it.ilvl, it.cls || CH.cls, { slot: it.slot, r: it.r }),
      fica = new Set([...t].map(i => it.aff[i].stat)),
      L = nw.aff.filter(a => !fica.has(a.stat));
    it.aff = Array.from({ length: Math.max(RARITIES[it.r].aff, t.size) }, (_, i) =>
      t.has(i) ? it.aff[i] : L.shift(),
    ).filter(Boolean);
    if (!it.set) it.name = nw.name.replace(nw.aff[0].n, it.aff[0].n || nw.aff[0].n);
    calcStats(CH);
    salvaJa();
    sfx('magic');
    const [x, y] = efeet(P);
    FXP.loot(x, y, '#c58cff');
    volta();
  };
}
function openEncForge() {
  const L = forjaItens(i => i.r >= 1),
    sel = L.find(i => i.uid === forgeSel) || L[0];
  return forjaGrade(
    L,
    sel,
    sel
      ? itemInfo(sel) + encHtml(sel) + '<p class="mut">No Altar de Encantamento da sua casa sai mais barato.</p>'
      : '<p class="mut">Nenhum item Incomum ou melhor.</p>',
    'Nenhum item para encantar.',
  );
}
function openMythicForge() {
  const leg = [...Object.values(CH.eq).filter(Boolean), ...CH.inv]
    .filter(i => i.r === 4)
    .sort((a, b) => b.ilvl - a.ilvl);
  const sel = leg.find(i => i.uid === forgeSel) || leg[0];
  let det =
    '<p class="mut">Você precisa de um item <b style="color:#ff9f1a">Lendário</b>. Ele vira um <b style="color:#ff3d6e">Mítico</b> do mesmo tipo, com 5 atributos extras e 3 engastes. Itens de conjunto continuam no mesmo conjunto.</p>';
  if (sel) {
    const c = mythicCost(sel),
      ok = forjaPode(c);
    det = `${itemInfo(sel)}<h4>Custo da Forja Mítica</h4>${forjaCusto(c)}
      <div class="acts"><button class="gbtn" id="fMyth" ${ok ? '' : 'disabled'}>Forjar Mítico</button></div><p class="mut">O item novo mantém o refino e as gemas. Depois ele evolui com você na aba Evoluir.</p>`;
  }
  return `<div class="bag"><div class="invw"><div class="igrid">${leg.map(i => itemCell(i, sel && sel.uid === i.uid)).join('') || '<p class="mut">Nenhum item lendário.</p>'}</div></div><div class="invw">${det}</div></div>`;
}
function doMythic() {
  const all = [...Object.values(CH.eq).filter(Boolean), ...CH.inv],
    sel =
      all.filter(i => i.r === 4).find(i => i.uid === forgeSel) ||
      all.filter(i => i.r === 4).sort((a, b) => b.ilvl - a.ilvl)[0];
  if (!sel) return;
  const c = mythicCost(sel);
  if (!forjaPode(c)) return;
  forjaPaga(c);
  const it = genItem(Math.max(sel.ilvl, CH.lvl), sel.cls || CH.cls, { slot: sel.slot, r: 5, set: sel.set || null });
  it.ref = sel.ref;
  sel.sock.forEach((g, i) => {
    if (g && i < it.sock.length) it.sock[i] = g;
  });
  const eqSlot = Object.keys(CH.eq).find(k => CH.eq[k] === sel);
  if (eqSlot) CH.eq[eqSlot] = it;
  else CH.inv[CH.inv.indexOf(sel)] = it;
  forgeSel = it.uid;
  calcStats(CH);
  saveAcct();
  sfx('tadaa');
  flash('#ff3d6e', 0.25);
  const [x, y] = efeet(P);
  FXP.loot(x, y, '#ff3d6e');
  anim && anim('pilar', x, y, { pal: 'sangue', sc: 1.2, ay: 0.96, life: 1200 });
  log(`Forja Mítica: ${it.name}!`, 'loot', '#ff3d6e');
}
/* FORJA DE GEMAS (v58): 5 Imperiais iguais viram 1 Mítica */
const gemaCusto = () => ({ gold: 60000 + CH.lvl * 1200, fragmento: 250, cristal: 60, adamantita: 40 });
function openGemForge() {
  const c = gemaCusto(),
    row = (n, v, q) =>
      `<div class="row"><div>${n}</div><b class="${v >= q ? 'up' : 'down'}">${fmt(v)} / ${fmt(q)}</b></div>`,
    mats = CH.gold >= c.gold && ['fragmento', 'cristal', 'adamantita'].every(k => (CH.mats[k] || 0) >= c[k]);
  return `<p>Junte <b>5 gemas Imperiais iguais</b> e forje uma <b style="color:#ff6bb0">Gema Mítica</b>, 40% mais forte. Ela só nasce aqui ou, com muita sorte, nas quests do Santuário.</p><div class="gmf">${GEMS.map(
    G => {
      const n = CH.gems[G.id + '_5'] || 0,
        m = CH.gems[G.id + '_6'] || 0;
      return `<div class="gmf-c" style="--c:${G.c}">${ic(gemIcon(G.id, 6))}<b>${G.n} ${gemaCorte(G.id, 6)}</b><small>${statLine(G.stat, GEM_VALUES[G.stat][5], 1)}<br>Imperial dá ${statLine(G.stat, GEM_VALUES[G.stat][4], 1)}</small><span class="${n >= 5 ? 'up' : 'down'}">${n} / 5 Imperiais</span>${m ? `<small>Você tem ${m}</small>` : ''}<button class="gbtn" data-gm="${G.id}" ${n >= 5 && mats ? '' : 'disabled'}>Forjar</button></div>`;
    },
  ).join('')}</div>
    <h4>Custo de cada uma</h4>${row('Ouro', CH.gold, c.gold)}${['fragmento', 'cristal', 'adamantita'].map(k => row(MATS[k].n, CH.mats[k] || 0, c[k])).join('')}${forjaFalta(c)}`;
}
function doGema(id) {
  const c = gemaCusto(),
    k5 = id + '_5',
    k6 = id + '_6';
  if (
    (CH.gems[k5] || 0) < 5 ||
    CH.gold < c.gold ||
    ['fragmento', 'cristal', 'adamantita'].some(k => (CH.mats[k] || 0) < c[k])
  )
    return;
  CH.gems[k5] -= 5;
  CH.gold -= c.gold;
  for (const k of ['fragmento', 'cristal', 'adamantita']) CH.mats[k] -= c[k];
  CH.gems[k6] = (CH.gems[k6] || 0) + 1;
  saveAcct();
  const G = GEMS.find(g => g.id === id);
  log(`Gema Mítica forjada: ${G.n}!`, 'loot', '#ff6bb0');
  sfx('tadaa');
  flash(G.c, 0.3);
  if (P) {
    const [x, y] = efeet(P);
    FXP.loot(x, y, G.c);
    eColumn(x, y, 60, 280, 'harmonia', { life: 1100 });
  }
}
function openForge(it) {
  /* veio da mochila com um item que a última aba usada não aceita: abre no refino, que aceita todos */
  if (
    it &&
    ((forgeTab === 'mitica' && it.r !== 4) ||
      (forgeTab === 'evoluir' && it.r !== 5) ||
      (forgeTab === 'encantar' && it.r < 1) ||
      forgeTab === 'gemas')
  )
    forgeTab = 'refino';
  if (forgeTab === 'gemas') {
    openWin('Forja do Mestre Brasa', forgeTabs() + openGemForge(), {
      wide: 1,
      after: b => {
        forgeTabBind(b);
        b.querySelectorAll('[data-gm]').forEach(
          x =>
            (x.onclick = () => {
              doGema(x.dataset.gm);
              openForge();
            }),
        );
      },
    });
    return;
  }
  if (forgeTab === 'mitica') {
    if (it) forgeSel = it.uid;
    openWin('Forja do Mestre Brasa', forgeTabs() + openMythicForge(), {
      wide: 1,
      after: b => {
        forgeTabBind(b);
        b.querySelectorAll('[data-uid]').forEach(
          x =>
            (x.onclick = () => {
              forgeSel = +x.dataset.uid;
              openForge();
            }),
        );
        const m = b.querySelector('#fMyth');
        if (m)
          m.onclick = () => {
            doMythic();
            openForge();
          };
      },
    });
    return;
  }
  if (forgeTab === 'evoluir' || forgeTab === 'encantar') {
    const ev = forgeTab === 'evoluir';
    if (it) forgeSel = it.uid;
    openWin('Forja do Mestre Brasa', forgeTabs() + (ev ? openEvoForge() : openEncForge()), {
      wide: 1,
      after: b => {
        forgeTabBind(b);
        b.querySelectorAll('[data-uid]').forEach(
          x =>
            (x.onclick = () => {
              forgeSel = +x.dataset.uid;
              openForge();
            }),
        );
        const m = b.querySelector('#fEvo');
        if (m)
          m.onclick = () => {
            doEvo();
            openForge();
          };
        if (!ev) {
          const L = forjaItens(i => i.r >= 1);
          encBind(b, L.find(i => i.uid === forgeSel) || L[0], undefined, () => openForge());
        }
      },
    });
    return;
  }
  if (it) forgeSel = it.uid;
  const all = [...Object.values(CH.eq).filter(Boolean), ...CH.inv].sort((a, b) => b.r - a.r || b.ilvl - a.ilvl);
  const sel = all.find(i => i.uid === forgeSel);
  let det = '<p class="mut">Escolha um item para refinar ou engastar gemas.</p>';
  if (sel) {
    const c = refineCost(sel),
      ch = REFINE_CHANCE[sel.ref] ?? 0,
      can = sel.ref < 15 && CH.gold >= c.gold && (CH.mats[c.ore] || 0) >= c.oreN;
    const gemOpts = Object.entries(CH.gems)
      .filter(([, n]) => n > 0)
      .map(([k]) => {
        const [id, t] = k.split('_');
        const G = GEMS.find(x => x.id === id);
        return `<option value="${k}">${G.n} ${gemaCorte(G.id, t)} (${statLine(G.stat, GEM_VALUES[G.stat][t - 1], 1)})</option>`;
      })
      .join('');
    det =
      itemInfo(sel) +
      `<div class="forge"><h4>Refino +${sel.ref}${sel.ref >= 15 ? '' : ` → +${sel.ref + 1}`}</h4>${
        sel.ref >= 15
          ? '<p class="rew">Refino máximo!</p>'
          : `<p>Chance de sucesso: <b>${ch}%</b>${sel.ref >= 7 ? ' · se falhar, pode cair 1 nível' : ''}</p><p>Custo: <b class="gold">${fmt(c.gold)} ouro</b> + <b>${c.oreN}× ${matNome(c.ore, c.oreN)}</b> (você tem ${fmt(CH.mats[c.ore] || 0)})</p>${forjaFalta({ gold: c.gold, [c.ore]: c.oreN })}${(() => {
              const fc = 5 * (sel.ref + 1),
                hv = CH.mats.fragmento || 0;
              return `<label class="sel"><input type="checkbox" id="fFrag" ${forgeFrag && hv >= fc ? 'checked' : ''} ${hv >= fc ? '' : 'disabled'}> Usar ${fc} Fragmentos Arcanos (+15% de chance) · você tem ${fmt(hv)}</label>`;
            })()}<div class="acts"><button class="gbtn" id="fRef" ${can ? '' : 'disabled'}>Refinar</button>${sel.ref < 15 ? `<select id="fAte" aria-label="Refinar até">${Array.from({ length: 15 - sel.ref }, (_, i) => `<option value="${sel.ref + 1 + i}" ${forgeAte === sel.ref + 1 + i ? 'selected' : ''}>até +${sel.ref + 1 + i}</option>`).join('')}</select><button class="sbtn" id="fRefAte" ${can ? '' : 'disabled'} title="Repete o refino até chegar lá ou até acabar o ouro ou o minério">Refinar até lá</button>` : ''}</div>`
      }
    <h4>Engastes (${sel.sock.length})</h4>${sel.sock.length ? sel.sock.map((g, i) => (g ? `<div class="row"><div>Engaste ${i + 1}: ${GEMS.find(x => x.id === g.split('_')[0]).n} ${gemaCorte(...g.split('_'))}</div><button data-rm="${i}">Remover</button></div>` : `<div class="row"><div>Engaste ${i + 1}: vazio</div>${gemOpts ? `<select data-g="${i}"><option value="">Escolher gema…</option>${gemOpts}</select>` : '<span class="mut">sem gemas</span>'}</div>`)).join('') : '<p class="mut">Itens raros ou melhores têm engastes.</p>'}</div>`;
  }
  openWin(
    'Forja do Mestre Brasa',
    forgeTabs() +
      `<div class="bag"><div class="invw"><div class="igrid">${all.map(i => itemCell(i, forgeSel === i.uid)).join('')}</div></div><div class="invw">${det}</div></div>`,
    {
      wide: 1,
      after: b => {
        forgeTabBind(b);
        b.querySelectorAll('[data-uid]').forEach(
          x =>
            (x.onclick = () => {
              forgeSel = +x.dataset.uid;
              openForge();
            }),
        );
        /* um golpe de martelo: gasta, sorteia e devolve 1 (subiu), 0 (falhou) ou -1 (caiu um nível) */
        const martelo = () => {
          const c = refineCost(sel);
          if (sel.ref >= 15 || CH.gold < c.gold || (CH.mats[c.ore] || 0) < c.oreN) return null;
          CH.gold -= c.gold;
          CH.mats[c.ore] -= c.oreN;
          track('refine');
          const fc = 5 * (sel.ref + 1),
            useF = b.querySelector('#fFrag') && b.querySelector('#fFrag').checked && (CH.mats.fragmento || 0) >= fc;
          forgeFrag = useF;
          if (useF) CH.mats.fragmento -= fc;
          if (Math.random() * 100 < REFINE_CHANCE[sel.ref] + (useF ? 15 : 0)) {
            sel.ref++;
            return 1;
          }
          if (sel.ref >= 7 && Math.random() < 0.5) {
            sel.ref--;
            return -1;
          }
          return 0;
        };
        const f = b.querySelector('#fRef');
        if (f)
          f.onclick = () => {
            const r = martelo();
            if (r == null) return;
            sfx('hammer');
            if (r > 0) {
              log(`Sucesso! ${sel.name} agora é +${sel.ref}.`, 'y');
              const [x, y] = efeet(P);
              FXP.loot(x, y, '#f2d488');
            } else log(r < 0 ? `O refino falhou e o item caiu para +${sel.ref}.` : 'O refino falhou.', 'r');
            calcStats(CH);
            openForge();
          };
        const ate = b.querySelector('#fRefAte');
        if (ate) {
          b.querySelector('#fAte').onchange = e => (forgeAte = +e.target.value);
          ate.onclick = () => {
            const alvo = +b.querySelector('#fAte').value,
              ouro = CH.gold;
            let n = 0,
              quedas = 0;
            while (sel.ref < alvo && n < 500) {
              const r = martelo();
              if (r == null) break;
              n++;
              if (r < 0) quedas++;
            }
            if (!n) return;
            sfx('hammer');
            forgeAte = alvo;
            log(
              `${n} ${n === 1 ? 'tentativa' : 'tentativas'}, ${fmt(ouro - CH.gold)} de ouro${quedas ? ` e ${quedas} ${quedas === 1 ? 'queda' : 'quedas'}` : ''}: ${sel.name} ${sel.ref >= alvo ? 'chegou a' : 'parou em'} +${sel.ref}.`,
              sel.ref >= alvo ? 'y' : 'w',
            );
            if (sel.ref >= alvo) {
              const [x, y] = efeet(P);
              FXP.loot(x, y, '#f2d488');
            }
            calcStats(CH);
            saveAcct();
            openForge();
          };
        }
        b.querySelectorAll('[data-g]').forEach(
          s =>
            (s.onchange = () => {
              const k = s.value;
              if (!k) return;
              sel.sock[+s.dataset.g] = k;
              CH.gems[k]--;
              calcStats(CH);
              openForge();
            }),
        );
        b.querySelectorAll('[data-rm]').forEach(
          x =>
            (x.onclick = () => {
              const i = +x.dataset.rm,
                k = sel.sock[i];
              CH.gems[k] = (CH.gems[k] || 0) + 1;
              sel.sock[i] = null;
              calcStats(CH);
              openForge();
            }),
        );
      },
    },
  );
}
function forgeTabs() {
  return `<div class="tabs"><button data-ft="refino" aria-pressed="${forgeTab === 'refino'}">Refino e gemas</button><button data-ft="mitica" aria-pressed="${forgeTab === 'mitica'}" style="--c:#ff3d6e">Forja Mítica</button><button data-ft="evoluir" aria-pressed="${forgeTab === 'evoluir'}" style="--c:#ffb347">Evoluir</button><button data-ft="encantar" aria-pressed="${forgeTab === 'encantar'}" style="--c:#c58cff">Encantar</button><button data-ft="gemas" aria-pressed="${forgeTab === 'gemas'}" style="--c:#ff9ad8">Forja de Gemas</button></div>`;
}
function forgeTabBind(b) {
  b.querySelectorAll('[data-ft]').forEach(
    x =>
      (x.onclick = () => {
        forgeTab = x.dataset.ft;
        openForge();
      }),
  );
}
let forgeAte = 0;
function openJeweler() {
  const rows = GEMS.map(G =>
    [1, 2, 3, 4]
      .map(t => {
        const k = G.id + '_' + t,
          n = CH.gems[k] || 0;
        return n >= 3
          ? `<div class="row"><div>${ic(gemIcon(G.id, t), 'inl')} 3× ${G.n} ${gemaCorte(G.id, t)} → 1× ${gemaCorte(G.id, +t + 1)}</div><button data-cb="${k}">Fundir (${n})</button></div>`
          : '';
      })
      .join(''),
  ).join('');
  openWin(
    'Safira, a Joalheira',
    `<p>“Gemas dão poder aos engastes dos seus itens. Junte três iguais e eu fundo numa melhor.”</p>${rows ? '<div class="acts"><button class="gbtn" id="jwTudo">Fundir todas</button></div>' : ''}${rows || '<p class="mut">Você não tem 3 gemas iguais para fundir.</p>'}`,
    {
      after: b => {
        const tudo = b.querySelector('#jwTudo');
        if (tudo)
          tudo.onclick = () => {
            /* do nível mais baixo para o mais alto: as que nascem de uma fusão já entram na próxima */
            let n = 0;
            for (const t of [1, 2, 3, 4])
              for (const G of GEMS) {
                const k = G.id + '_' + t,
                  q = Math.floor((CH.gems[k] || 0) / 3);
                if (!q) continue;
                CH.gems[k] -= q * 3;
                CH.gems[G.id + '_' + (t + 1)] = (CH.gems[G.id + '_' + (t + 1)] || 0) + q;
                n += q;
              }
            log(`${n} ${n === 1 ? 'fusão feita' : 'fusões feitas'}.`, 'p');
            sfx('hammer');
            saveAcct();
            openJeweler();
          };
        b.querySelectorAll('[data-cb]').forEach(
          x =>
            (x.onclick = () => {
              const k = x.dataset.cb,
                [id, t] = k.split('_');
              if (!(CH.gems[k] >= 3)) return openJeweler();
              CH.gems[k] -= 3;
              const nk = id + '_' + (+t + 1);
              CH.gems[nk] = (CH.gems[nk] || 0) + 1;
              log('Gemas fundidas!', 'p');
              openJeweler();
            }),
        );
      },
    },
  );
}

export { encBind, encHtml, openForge, openJeweler };
export function $set_forgeTab(v) {
  return (forgeTab = v);
}
