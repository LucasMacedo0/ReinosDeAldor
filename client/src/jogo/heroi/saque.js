import './experiencia.js'; // ordem de carga
import { ENTREGA, anota, encomenda } from '../../rede/livro.js';
import { pick, fmt, pl } from '../../core/util.js';
import { genItem, itemValue } from '../../regras/itens.js';
import { guardaPeca } from '../pets/equipamento.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { GEMS, RARITIES, gemaCorte } from '../../dados/itens.js';
import { dgPorNivel, DG_DROP } from '../../dados/dungeons/niveis.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { RUN, P } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { FXP, efeet } from '../../motor/efeitos/particulas.js';
import { itemRaro } from '../../motor/desenho/natureza.js';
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
    if (it.r >= 2 && !quiet) log(`Desmontado: ${it.name} (+${pl(n, 'fragmento', 'fragmentos')}).`, 'w');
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
/* ---------------------------------------------------------------------
   v127: online, quem sorteia a raridade é o servidor. O item que caiu entra numa fila e os pedidos saem em
   pacotes; quando a resposta chega, o item aparece, já pronto e assinado (v180). O jogo não cria item nenhum online.
   --------------------------------------------------------------------- */
const SORTE = { fila: [], n: 0, t: 0, manda: null, nasc: 0, elite: 0, totem: null };
const noServidor = () => !!(window.ONLINE && SORTE.manda && SORTE.manda());
/* v144: equipamento só cai nas dungeons da lista. Expedição da guilda, covil, portal, arredores e o resto do mundo não dão item */
const dungeonDeItens = () => !!(RUN && !RUN.d.guilda && DUNGEONS.some(d => d.id === RUN.d.id));
function dropItem(m, o = {}) {
  if (!dungeonDeItens()) return;
  if (!window.ONLINE) return solta({ lvl: m.lvl, boss: m.boss, xy: efeet(m) }, o);
  const dg = RUN && DG_DROP[RUN.d.id] ? RUN.d.id : dgPorNivel(CH.lvl);
  if (SORTE.fila.length < 300)
    SORTE.fila.push({ m: { lvl: m.lvl, boss: m.boss, xy: efeet(m) }, o, dg, t: Date.now(), run: RUN, ch: CH });
  if (!SORTE.t) SORTE.t = setTimeout(sortePede, 500);
}
function sortePede() {
  SORTE.t = 0;
  const L = SORTE.fila.filter(q => !q.n).slice(0, 24);
  if (!L.length && !SORTE.nasc) return;
  const n = ++SORTE.n;
  for (const q of L) q.n = n;
  if (!SORTE.manda({ t: 'kl', n, L: L.map(q => [q.dg, q.m.boss ? 1 : 0, q.m.lvl, q.o.set ? 1 : 0]), s: SORTE.nasc }))
    for (const q of L) q.n = 0;
  else SORTE.nasc = 0;
}
/* resposta do servidor */
function sorteChega(m) {
  if (m.t === 'anr') return SORTE.totem && SORTE.totem(m);
  SORTE.elite = Math.min(6, SORTE.elite + (m.el | 0));
  const L = SORTE.fila.filter(q => q.n === m.n);
  SORTE.fila = SORTE.fila.filter(q => q.n !== m.n);
  L.forEach((q, i) => q.ch === CH && m.L[i] && (anota(m.L[i]), solta(q.m, { it: m.L[i] }, q.run)));
}
setInterval(() => {
  const t = Date.now();
  /* sem resposta em 12 s (a internet caiu): o pedido volta para a fila e sai de novo quando ela voltar */
  for (const q of SORTE.fila)
    if (q.n && t - q.t > 12000) {
      q.n = 0;
      q.t = t;
    }
  SORTE.fila = SORTE.fila.filter(q => q.ch === CH); // trocou de personagem: o item não vai para o outro
  if ((SORTE.nasc >= 8 || SORTE.fila.some(q => !q.n)) && !SORTE.t && noServidor()) sortePede();
}, 2500);
function solta(m, o, run) {
  const it =
    o.it ||
    genItem(m.lvl, CH.cls, {
      dg: RUN && DG_DROP[RUN.d.id] ? RUN.d.id : dgPorNivel(CH.lvl),
      chefe: m.boss,
      ...o,
    });
  const R = RARITIES[it.r];
  if (it.r >= 2) {
    const [x, y] = m.xy;
    FXP.loot(x, y, R.c);
    if (it.r >= 4) itemRaro(x, y, R.c);
    track('rare');
    if (it.r >= 3) sfx('loot');
  }
  if (RUN && (!run || run === RUN)) {
    RUN.items++;
    /* os três melhores da visita, para o resumo da saída */
    const T3 = RUN.top || (RUN.top = []);
    T3.push({ n: it.name, r: it.r, l: it.ilvl });
    T3.sort((a, b) => b.r - a.r || b.l - a.l);
    T3.length = Math.min(T3.length, 3);
  }
  handleLoot(it);
}
/* item que veio na colheita */
function recebeItem(it, run) {
  anota(it);
  solta({ xy: P ? efeet(P) : [0, 0] }, { it }, run);
}
function giveGem(t = 1, auto) {
  if (window.ONLINE) return void encomenda({ k: 'of', of1: 'gem', q: t, auto: auto ? 1 : 0 });
  if (auto && lootGem(t)) {
    CH.gold += gemVenda(t);
    return;
  }
  const G = pick(GEMS),
    k = G.id + '_' + t;
  CH.gems[k] = (CH.gems[k] || 0) + 1;
  log(`Gema obtida: ${G.n} ${gemaCorte(G.id, t)}.`, 'p');
}

ENTREGA.pet = (r, o) => {
  guardaPeca(r.pet, o.q, o.a);
  saveAcct();
};
ENTREGA.item = r => {
  CH.inv.push(r.it);
  log(`Você recebeu: ${r.it.name}`, 'loot', RARITIES[r.it.r].c);
  saveAcct();
};

export {
  SORTE,
  recebeItem,
  sorteChega,
  giveGem,
  dropItem,
  dungeonDeItens,
  lootPet,
  handleLoot,
  dismantle,
  LOOT_ACTS,
  lootGem,
  gemVenda,
  FRAG_BY_RARITY,
  lootRule,
};
