import './peixes.js'; // ordem de carga
import { RECIPES, MATS } from './itens.js';
/* =====================================================================
   FAZENDA — sementes da horta (em "Sua Casa"). Crescem em tempo real,
   também com o jogo fechado.
   min: minutos para crescer   da: [material, mínimo, máximo]
   cor: cor do fruto no desenho   lvl: nível de Herbalismo
   ===================================================================== */
const SEEDS = [
  { id: 'trigo', n: 'Trigo Dourado', min: 3, preco: 40, lvl: 1, da: ['trigo', 3, 5], cor: '#f2c94c', folha: '#9aa84a' },
  { id: 'cenoura', n: 'Cenoura', min: 8, preco: 90, lvl: 1, da: ['cenoura', 2, 4], cor: '#ff8a3d', folha: '#4f9a3a' },
  {
    id: 'erva_s',
    n: 'Muda de Erva-Sangue',
    min: 12,
    preco: 160,
    lvl: 3,
    da: ['erva', 4, 7],
    cor: '#e5484d',
    folha: '#3f7a3a',
  },
  { id: 'morango', n: 'Morango', min: 20, preco: 300, lvl: 5, da: ['morango', 3, 6], cor: '#ff3d5a', folha: '#3f8a3a' },
  {
    id: 'flor_l',
    n: 'Semente de Flor-Lunar',
    min: 30,
    preco: 520,
    lvl: 8,
    da: ['flor', 4, 8],
    cor: '#9fb4ff',
    folha: '#3d6a5a',
  },
  {
    id: 'abobora',
    n: 'Abóbora Gigante',
    min: 60,
    preco: 1200,
    lvl: 12,
    da: ['abobora', 1, 3],
    cor: '#ff7a1a',
    folha: '#3f7a3a',
    grande: 1,
  },
  {
    id: 'raiz_d',
    n: 'Raiz Dourada',
    min: 120,
    preco: 4000,
    lvl: 18,
    da: ['raiz', 4, 8],
    cor: '#ffd166',
    folha: '#6b8a3a',
  },
  {
    id: 'estrela',
    n: 'Fruta-Estrela',
    min: 360,
    preco: 25000,
    lvl: 25,
    da: ['estrela', 1, 2],
    cor: '#fff3a0',
    folha: '#2f6a4a',
    brilho: 1,
  },
];
const FARM_PLOT_COST = [0, 0, 0, 0, 2000, 8000, 30000, 120000]; // preço para liberar cada canteiro
Object.assign(MATS, {
  trigo: { n: 'Trigo Dourado', c: '#f2c94c', i: 'wheat' },
  cenoura: { n: 'Cenoura', c: '#ff8a3d', i: 'carrot' },
  morango: { n: 'Morango', c: '#ff3d5a', i: 'strawberry' },
  abobora: { n: 'Abóbora Gigante', c: '#ff7a1a', i: 'pumpkin' },
  estrela: { n: 'Fruta-Estrela', c: '#fff3a0', i: 'star-swirl' },
  fragmento: { n: 'Fragmento Arcano', c: '#c58cff', i: 'crystal-shine' },
});
/* receitas novas que usam peixes e colheitas */
RECIPES.culinaria.push(
  {
    id: 'pao',
    n: 'Pão de Trigo Dourado',
    i: 'bread',
    need: { trigo: 4 },
    give: { buff: { hp: 8 }, dur: 900000 },
    lvl: 1,
  },
  {
    id: 'sopa',
    n: 'Sopa de Cenoura',
    i: 'cooking-pot',
    need: { cenoura: 3, sardinha: 2 },
    give: { buff: { mpr: 25, hp: 5 }, dur: 900000 },
    lvl: 4,
  },
  {
    id: 'torta',
    n: 'Torta de Morango',
    i: 'pie-slice',
    need: { morango: 4, trigo: 2 },
    give: { buff: { xp: 20 }, dur: 1200000 },
    lvl: 8,
  },
  {
    id: 'moqueca',
    n: 'Moqueca de Pargo',
    i: 'cooking-pot',
    need: { pargo: 2, cenoura: 2 },
    give: { buff: { atk: 12, crit: 3 }, dur: 1200000 },
    lvl: 12,
  },
  {
    id: 'abob',
    n: 'Abóbora Recheada',
    i: 'pumpkin',
    need: { abobora: 1, bacalhau: 1, trigo: 2 },
    give: { buff: { hp: 20, def: 15 }, dur: 1800000 },
    lvl: 18,
  },
  {
    id: 'festim',
    n: 'Festim da Fruta-Estrela',
    i: 'star-swirl',
    need: { estrela: 1, aurora_s: 1, morango: 3 },
    give: { buff: { all: 12, xp: 25, mf: 40 }, dur: 3600000 },
    lvl: 28,
  },
);
RECIPES.alquimia.push({
  id: 'elg',
  n: 'Elixir Glacial',
  i: 'magic-potion',
  need: { enguia: 1, flor: 3 },
  give: { buff: { cdr: 10, mpr: 30 }, dur: 1200000 },
  lvl: 22,
});

export { SEEDS, FARM_PLOT_COST };
