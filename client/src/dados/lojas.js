import './itens.js'; // ordem de carga
import { CH } from '../servicos/conta.js';
/* =====================================================================
   LOJAS DOS NPCs — tudo configurável (o painel ADM edita isto e salva
   por cima no navegador, em localStorage 'aldor-adm-shops').
   Cada produto: t = tipo, n = nome, i = ícone, p = preço base, pl = preço extra por nível do herói
     t: 'pot' (h|m, q)     'mat' (id, q)      'gem' (tier: 1-3, gem opcional)
        'equip' (r = raridade 0-4, slot opcional)   'buff' (b = {stat: %}, min = minutos)
        'furn' (id do móvel da casa)   'tool' (id da ferramenta, nv = nível)
        'chips' (q fichas do cassino)
     lvl = nível mínimo para comprar (opcional)
   ===================================================================== */
const SHOPS_BASE = {
  armeiro: {
    n: 'Armaria do Gorim',
    fala: 'Aço bom não tem preço. Mas aqui tem, e é justo!',
    itens: [
      { t: 'equip', r: 1, n: 'Peça Incomum aleatória', i: 'broadsword', p: 120, pl: 14 },
      { t: 'equip', r: 2, n: 'Peça Rara aleatória', i: 'broadsword', p: 900, pl: 60 },
      { t: 'equip', r: 3, n: 'Peça Épica aleatória', i: 'broadsword', p: 6000, pl: 320, lvl: 30 },
      { t: 'equip', r: 2, slot: 'arma', n: 'Arma Rara da sua classe', i: 'crossed-swords', p: 1400, pl: 80 },
      { t: 'equip', r: 3, slot: 'arma', n: 'Arma Épica da sua classe', i: 'crossed-swords', p: 9000, pl: 420, lvl: 40 },
      { t: 'equip', r: 3, slot: 'anel', n: 'Anel Épico', i: 'ring', p: 7000, pl: 360, lvl: 40 },
    ],
  },
  minerios: {
    n: 'Minérios da Nara',
    fala: 'Sem tempo de cavar? Eu cavei por você.',
    itens: [
      { t: 'mat', id: 'carvao', q: 20, n: '20× Carvão', i: 'm_carvao', p: 60, pl: 0 },
      { t: 'mat', id: 'cobre', q: 20, n: '20× Minério de Cobre', i: 'm_cobre', p: 140, pl: 0 },
      { t: 'mat', id: 'ferro', q: 20, n: '20× Minério de Ferro', i: 'ore', p: 220, pl: 1 },
      { t: 'mat', id: 'prata', q: 10, n: '10× Minério de Prata', i: 'm_prata', p: 450, pl: 2 },
      { t: 'mat', id: 'ouro', q: 10, n: '10× Minério de Ouro', i: 'm_ouro', p: 900, pl: 3 },
      { t: 'mat', id: 'cristal', q: 3, n: '3× Cristal Arcano', i: 'crystal-growth', p: 2200, pl: 8, lvl: 30 },
    ],
  },
  arcano: {
    n: 'Gabinete do Edrin',
    fala: 'Pergaminhos, gemas e um pouco de sorte engarrafada.',
    itens: [
      { t: 'buff', b: { xp: 20 }, min: 30, n: 'Pergaminho do Saber', i: 'scroll-unfurled', p: 504, pl: 25.2 },
      { t: 'buff', b: { gold: 20 }, min: 30, n: 'Pergaminho da Fortuna', i: 'scroll-unfurled', p: 504, pl: 25.2 },
      { t: 'buff', b: { mf: 30 }, min: 30, n: 'Pergaminho da Sorte', i: 'elixir_sorte', p: 1008, pl: 37.8 },
      { t: 'buff', b: { atk: 10 }, min: 20, n: 'Elixir da Fúria', i: 'elixir_furia', p: 756, pl: 31.5 },
      { t: 'buff', b: { def: 10, hp: 10 }, min: 20, n: 'Elixir de Pedra', i: 'elixir_glacial', p: 756, pl: 31.5 },
      { t: 'gem', tier: 1, n: 'Gema Lascada aleatória', i: 'gema_safira_0', p: 630, pl: 63 },
      { t: 'gem', tier: 2, n: 'Gema Polida aleatória', i: 'gema_ametista_1', p: 3276, pl: 226.8, lvl: 25 },
      { t: 'mat', id: 'fragmento', q: 10, n: '10× Fragmento Arcano', i: 'crystal-growth', p: 1890, pl: 25.2 },
    ],
  },
  moveis: { n: 'Marcenaria da Vesna', fala: 'Uma casa bonita é meio caminho para uma vida feliz!', itens: [] }, // preenchida em house.js
  ferramentas: { n: 'Ferramentas do Bento', fala: 'Picareta boa rende o dobro. E sem bolha na mão!', itens: [] }, // preenchida em mines.js
  suprimentos: {
    n: 'Suprimentos da Rosa',
    fala: 'Poções em caixas e fichas para a taverna.',
    itens: [
      { t: 'pot', pot: 'h', q: 50, n: '50 Poções de Vida', i: 'health-potion', p: 600, pl: 110 },
      { t: 'pot', pot: 'm', q: 50, n: '50 Poções de Mana', i: 'magic-potion', p: 600, pl: 110 },
      { t: 'pot', pot: 'h', q: 250, n: '250 Poções de Vida', i: 'health-potion', p: 2600, pl: 480 },
      { t: 'chips', q: 50, n: '50 fichas do cassino', i: 'ficha', p: 500, pl: 0 },
    ],
  },
};
const SHOP_LS = 'aldor-adm-shops';
function shopOverrides() {
  try {
    return JSON.parse(localStorage.getItem(SHOP_LS)) || {};
  } catch (e) {
    return {};
  }
}
/* mitril e adamantita só existem nas minas (v95): saem até das lojas mudadas pelo ADM */
function getShop(id) {
  const o = shopOverrides()[id] || SHOPS_BASE[id];
  if (o && Array.isArray(o.itens) && o.itens.some(s => s.t === 'mat' && /^(mitril|adamantita)$/.test(s.id)))
    return { ...o, itens: o.itens.filter(s => !(s.t === 'mat' && /^(mitril|adamantita)$/.test(s.id))) };
  return o;
}
function shopIds() {
  return [...new Set([...Object.keys(SHOPS_BASE), ...Object.keys(shopOverrides())])];
}
/* quanto a Durga paga por minério no nível 1 (ela paga 5% a mais por nível). A loja cobra sempre 25% acima disso: com o preço
   parado, dava para comprar carvão num balcão e vender no outro com lucro, sem fim */
const REVENDA = { carvao: 4, cobre: 8, ferro: 12, prata: 25, ouro: 50, mitril: 80, cristal: 60, adamantita: 150 };
function shopPrice(s) {
  const p = Math.max(0, Math.round((+s.p || 0) + (+s.pl || 0) * CH.lvl)),
    r = s.t === 'mat' && REVENDA[s.id];
  return r ? Math.max(p, Math.ceil(r * (1 + CH.lvl * 0.05) * (+s.q || 1) * 1.25)) : p;
}
const SHOP_T = {
  pot: 'Poções',
  mat: 'Material',
  gem: 'Gema',
  equip: 'Equipamento',
  buff: 'Pergaminho/elixir',
  furn: 'Móvel',
  tool: 'Ferramenta',
  chips: 'Fichas',
};

export { SHOPS_BASE, SHOP_T, shopPrice, getShop, SHOP_LS, shopOverrides, shopIds };
