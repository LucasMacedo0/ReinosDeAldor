import './experiencia.js'; // ordem de carga
import { pick, fmt } from '../../core/util.js';
import { genItem, itemValue } from '../../regras/itens.js';
import { CH } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { GEM_TIERS, GEMS, RARITIES } from '../../dados/itens.js';
import { dgPorNivel, DG_DROP } from '../../dados/dungeons/niveis.js';
import { RUN } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { FXP, efeet } from '../../motor/efeitos/particulas.js';
import { log } from '../../interface/base.js';
import { INV_MAX } from '../../interface/janelas/mochila.js';
/* =====================================================================
   SAQUE — itens que caem dos monstros, venda e desmonte automáticos
   CH.set.loot[raridade] = 0 guardar · 1 vender · 2 desmontar (vira Fragmento Arcano)
   ===================================================================== */
const FRAG_BY_RARITY = [1, 2, 4, 8, 16, 32];
const LOOT_ACTS = ['Guardar', 'Vender', 'Desmontar'];
function lootRule(r) {
  const L = CH.set.loot || (CH.set.loot = [0, 1, 2, 3, 4, 5].map(i => (i < (CH.set.autoSell || 0) ? 1 : 0)));
  return L[r] || 0;
}
function dismantle(it) {
  const n = Math.ceil(FRAG_BY_RARITY[it.r] * (1 + it.ref * 0.3));
  CH.mats.fragmento = (CH.mats.fragmento || 0) + n;
  return n;
}
/* aplica a regra: devolve o que aconteceu ('kept' | 'sold' | 'frag') */
function handleLoot(it, quiet) {
  const rule = CH.inv.length >= INV_MAX && lootRule(it.r) === 0 ? 1 : lootRule(it.r),
    R = RARITIES[it.r];
  if (rule === 1) {
    const v = itemValue(it);
    CH.gold += v;
    if (it.r >= 2 && !quiet) log(`Vendido automaticamente: ${it.name} (+${fmt(v)} ouro).`, 'w');
    return ['sold', v];
  }
  if (rule === 2) {
    const n = dismantle(it);
    if (it.r >= 2 && !quiet) log(`Desmontado: ${it.name} (+${n} fragmentos).`, 'w');
    return ['frag', n];
  }
  CH.inv.push(it);
  if (it.r >= 2 && !quiet) log(`Item ${R.n}: ${it.name}`, 'loot', R.c);
  return ['kept', 0];
}
/* v53: regras separadas para itens de pet (por raridade) e gemas (por tamanho). 0 guardar · 1 vender */
const lootPet = r => (CH.set.lootPet || (CH.set.lootPet = [0, 0, 0, 0, 0, 0]))[r] || 0,
  lootGem = t => (CH.set.lootGem || (CH.set.lootGem = [0, 0, 0, 0, 0]))[t - 1] || 0;
const gemVenda = t => Math.round((400 + CH.lvl * 60) * 0.25 * Math.pow(3, t - 1));
function dropItem(m, o) {
  const it = genItem(m.lvl, CH.cls, {
    dg: RUN && DG_DROP[RUN.d.id] ? RUN.d.id : dgPorNivel(CH.lvl),
    chefe: m.boss,
    ...o,
  });
  const R = RARITIES[it.r];
  if (it.r >= 2) {
    const [x, y] = efeet(m);
    FXP.loot(x, y, R.c);
    track('rare');
    if (it.r >= 3) sfx('loot');
  }
  if (RUN) {
    RUN.items++;
    /* os três melhores da visita, para o resumo da saída */
    const T3 = RUN.top || (RUN.top = []);
    T3.push({ n: it.name, r: it.r, l: it.ilvl });
    T3.sort((a, b) => b.r - a.r || b.l - a.l);
    T3.length = Math.min(T3.length, 3);
  }
  handleLoot(it);
}
function giveGem(t = 1, auto) {
  if (auto && lootGem(t)) {
    CH.gold += gemVenda(t);
    return;
  }
  const G = pick(GEMS),
    k = G.id + '_' + t;
  CH.gems[k] = (CH.gems[k] || 0) + 1;
  log(`Gema obtida: ${G.n} ${GEM_TIERS[t - 1]}.`, 'p');
}

export { giveGem, dropItem, lootPet, handleLoot, dismantle, LOOT_ACTS, lootGem, gemVenda, FRAG_BY_RARITY, lootRule };
