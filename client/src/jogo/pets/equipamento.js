import './aliados.js'; // ordem de carga
import { encomenda } from '../../rede/livro.js';
import { clamp, fmt, pick } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { RARITIES, PETS } from '../../dados/itens.js';
import { A } from '../../core/estado.js';
import { spr } from '../../motor/carregador.js';
import { tintSheet } from '../../motor/personagem/aparencia.js';
import { lootPet } from '../heroi/saque.js';
import { petForm } from './aliados.js';
import { log } from '../../interface/base.js';
import { skinDe } from '../../compartilhado/pet-skins.js';
/* =====================================================================
   EQUIPAMENTO DE PET (v46) — arma, armadura e amuleto.
   CH.pets.itens = [{ u, s, r, ref }]  (mochila dos pets)   ·   pet.eq = { arma, armadura, amuleto }
   s = espaço, r = raridade 0–5, ref = melhoria 0–10. A arma e a armadura aparecem no corpo do pet.
   Conseguir: chefes e monstros de dungeon, baú do pet (ouro) e fusão de 3 iguais.
   No PvP balanceado não conta, como as armaduras do herói; no poder real conta.
   ===================================================================== */
const PET_SL = {
  arma: {
    n: 'Arma',
    i: [
      'eq_arma_monge_ferro',
      'eq_arma_monge_aco',
      'eq_arma_monge_runico',
      'eq_arma_monge_mitril',
      'eq_arma_monge_draconiano',
      'eq_arma_monge_celestial',
    ],
    v: 'flaming-claw',
    nomes: [
      'Garras de Ferro',
      'Presas de Aço',
      'Lâminas Gêmeas',
      'Garras Rúnicas',
      'Lâminas do Dragão',
      'Fúria Celestial',
    ],
  },
  armadura: {
    n: 'Armadura',
    i: [
      'eq_peito_0_ferro',
      'eq_peito_0_aco',
      'eq_peito_0_runico',
      'eq_peito_0_mitril',
      'eq_peito_0_draconiano',
      'eq_peito_0_celestial',
    ],
    v: 'breastplate',
    nomes: [
      'Colete de Couro',
      'Malha de Bronze',
      'Placas de Aço',
      'Couraça Rúnica',
      'Armadura do Dragão',
      'Égide Celestial',
    ],
  },
  amuleto: {
    n: 'Amuleto',
    i: [
      'eq_amuleto_0_ferro',
      'eq_amuleto_0_aco',
      'eq_amuleto_0_runico',
      'eq_amuleto_0_mitril',
      'eq_amuleto_0_draconiano',
      'eq_amuleto_0_celestial',
    ],
    v: 'gem-necklace',
    nomes: [
      'Coleira Simples',
      'Guizo de Prata',
      'Medalha da Sorte',
      'Pedra da Alma',
      'Coração Dracônico',
      'Estrela Eterna',
    ],
  },
};
const PET_V = [3, 5, 8, 12, 18, 26],
  PET_MAX = 60,
  PET_REF = 10;
const petItN = i => PET_SL[i.s].nomes[i.r],
  petItI = i => PET_SL[i.s].i[i.r],
  petItV = i => PET_V[i.r] * (1 + 0.12 * (i.ref || 0));
/* o que a peça dá: [texto, atributo do herói, valor] */
function petItB(i) {
  const v = petItV(i);
  return i.s === 'arma'
    ? [
        ['Dano do pet', '_pd', v * 0.5],
        ['Ataque', 'atk', v * 0.5],
      ]
    : i.s === 'armadura'
      ? [
          ['Vida', 'hp', v * 0.6],
          ['Defesa', 'def', v * 0.6],
        ]
      : [
          ['Bônus do pet', '_pp', v * 0.5],
          ['Dano crítico', 'critDmg', v * 0.8],
        ];
}
const petItens = () => CH.pets.itens || (CH.pets.itens = []);
const petCusto = i => ({
  ouro: Math.round(1500 * Math.pow(i.r + 1, 2.2) * Math.pow((i.ref || 0) + 1, 1.7)),
  fragmento: 2 * (i.r + 1) * ((i.ref || 0) + 1),
});
const petBau = () => 5000 + CH.lvl * 180,
  petVenda = i => Math.round(400 * Math.pow(i.r + 1, 2.4) * (1 + (i.ref || 0) * 0.4));
/* v50: o pet vai até o nível 1.000. No máximo ele dá +25% de ataque ao herói e fica 25% mais forte.
   O golpe dele é sempre 25% do ataque do mestre (com o aumento do nível e da arma por cima). O bônus próprio de cada pet também para em 25%. */
const PET_NV = 1000,
  petNv = o => Math.min(PET_NV, Math.max(1, +o.lvl || 1)) / PET_NV,
  petAtkPct = o => 25 * petNv(o);
/* v59: no nível 1.000 o pet escolhe um lado. Os dois têm a mesma força, um ataca e o outro protege */
const PET_LADO = {
  som: {
    n: 'Sombrio',
    c: '#c05aff',
    b: { atk: 14, crit: 6, critDmg: 24 },
    hab: 'Garra do Eclipse',
    txt: 'A cada 8 segundos explode em chamas roxas, fere todos em volta e envenena.',
  },
  div: {
    n: 'Divino',
    c: '#ffe08a',
    b: { hp: 14, def: 14, heal: 16 },
    hab: 'Bênção Celestial',
    txt: 'A cada 12 segundos cura 8% da sua vida e levanta um escudo de luz.',
  },
};
/* bônus passivo do pet ativo, com o equipamento */
function petBonus(ch, B) {
  const id = ch.pets && ch.pets.active;
  if (!id) return;
  const p = PETS.find(x => x.id === id),
    o = ch.pets.owned[id];
  if (!p || !o) return;
  let pp = 1;
  for (const k in o.eq || {})
    if (o.eq[k])
      for (const [, st, v] of petItB(o.eq[k]))
        if (st === '_pp') pp += v / 100;
        else if (st[0] !== '_') B[st] = (B[st] || 0) + v;
  B.atk = (B.atk || 0) + petAtkPct(o);
  B[p.stat] = (B[p.stat] || 0) + (p.v + ((p.max || 25) - p.v) * petNv(o)) * pp;
  if (o.lado && petNv(o) >= 1) {
    const L = PET_LADO[o.lado];
    if (L) for (const k in L.b) B[k] = (B[k] || 0) + L.b[k];
  }
}
function petDano(p, o) {
  let k = 1;
  const w = o.eq && o.eq.arma;
  if (w) k += petItB(w)[0][2] / 100;
  return 25 * (1 + petAtkPct(o) / 100) * k;
}
/* a peça vem sorteada e assinada pelo servidor (v180). aoVir(peça) serve para a janela que está esperando */
/* pg = preço, para a peça comprada: sai do ouro quando ela chega */
function petDrop(min, quieto, auto, aoVir, rec, pg) {
  encomenda(
    { k: 'pet', min: min || 0, q: quieto ? 1 : 0, a: auto ? 1 : 0, rec: rec ? 1 : 0, ...(pg ? { pg } : {}) },
    aoVir && (r => aoVir(r.pet)),
  );
}
function guardaPeca(i, quieto, auto) {
  const L = petItens();
  if (auto && lootPet(i.r)) {
    const v = petVenda(i);
    CH.gold += v;
    if (i.r >= 2) log(`Vendido automaticamente: ${petItN(i)} de pet (+${fmt(v)} ouro).`, 'w');
    return i;
  }
  if (L.length >= PET_MAX) {
    const v = petVenda(i);
    CH.gold += v;
    if (!quieto) log(`Mochila dos pets cheia: ${petItN(i)} vendida por ${fmt(v)} ouro.`, 'w');
    return i;
  }
  L.push(i);
  if (!quieto) log(`Equipamento de pet: ${petItN(i)} (${RARITIES[i.r].n})`, 'loot', RARITIES[i.r].c);
  return i;
}
/* ---------- desenho: pet + armadura + arma numa folha só ---------- */
const PETC = new Map();
function petSprite(p, o) {
  /* visual de loja: o pet continua o mesmo, só muda o desenho */
  if (o && skinDe(o.sk)) {
    const E = spr('m3:pet_' + o.sk);
    if (E.img) return E;
  }
  if (o && o.lado && +o.lvl >= PET_NV) {
    const E = spr(p.spr + '_' + o.lado);
    if (E.img) return E;
  }
  const S = spr(p.spr),
    n = p.spr.slice(3),
    ev = petForm(p, o);
  if (!S.img) return S;
  const a = o && (o.a ?? (o.eq && o.eq.armadura ? o.eq.armadura.r + 1 : 0)),
    w = o && (o.w ?? (o.eq && o.eq.arma ? o.eq.arma.r + 1 : 0)),
    ia = a && A.mon[n + '_ar'],
    iw = w && A.mon[n + '_wp'];
  const base = ev && p.cores ? tintSheet(S.img, p.cores[ev - 1], [0, 0.28, 0.42, 0.46][ev]) : S.img;
  if (!ia && !iw) {
    S.img = base;
    return S;
  }
  const k = n + ev + '|' + (ia ? a : 0) + '|' + (iw ? w : 0);
  let c = PETC.get(k);
  if (!c) {
    c = document.createElement('canvas');
    c.width = base.width;
    c.height = base.height;
    const g = c.getContext('2d');
    g.drawImage(base, 0, 0);
    const cor = r => RARITIES[clamp(r - 1, 0, 5)].c;
    if (ia) g.drawImage(a > 1 ? tintSheet(ia, cor(a), 0.45) : ia, 0, 0);
    if (iw) g.drawImage(w > 1 ? tintSheet(iw, cor(w), 0.4) : iw, 0, 0);
    PETC.set(k, c);
    if (PETC.size > 24) PETC.delete(PETC.keys().next().value);
  }
  S.img = c;
  return S;
}
/* imagens que este pet precisa */
const petKeys = (p, o) => [
  p.spr,
  ...(o && skinDe(o.sk) ? ['m3:pet_' + o.sk] : []),
  ...(o && o.lado && +o.lvl >= PET_NV ? [p.spr + '_' + o.lado] : []),
  ...(o && (o.a || (o.eq && o.eq.armadura)) ? [p.spr + '_ar'] : []),
  ...(o && (o.w || (o.eq && o.eq.arma)) ? [p.spr + '_wp'] : []),
];

export {
  petBonus,
  petDrop,
  guardaPeca,
  petSprite,
  petKeys,
  petDano,
  PET_LADO,
  PET_NV,
  petItens,
  petVenda,
  PET_SL,
  petItI,
  petItN,
  petItV,
  petAtkPct,
  petNv,
  petCusto,
  PET_MAX,
  petBau,
  PET_REF,
  petItB,
};
