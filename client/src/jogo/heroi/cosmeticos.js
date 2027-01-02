import '../casa/casa.js'; // ordem de carga
import { T, fmt, pick, clamp, pl, teima } from '../../core/util.js';
import { TAU } from '../../motor/efeitos/pecas.js';
import { CH, ACCT, saveAcct } from '../../servicos/conta.js';
import { now, P } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { effLook, buildLook, gearFx, TINTAS, tintSheet } from '../../motor/personagem/aparencia.js';
import { sombraTex, $set_sombraTex } from '../../motor/desenho/carimbos.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { part, rnd, efeet, glowTex } from '../../motor/efeitos/particulas.js';
import { refreshLook } from '../mundo/viagem.js';
import { GFX } from '../../motor/desenho/quadro.js';
import { openWin, log, janelaFica } from '../../interface/base.js';
import { PET_SKINS, skinDona } from '../../compartilhado/pet-skins.js';
import { DONO, skinAtiva, skinUsa, skinPrevia } from '../pets/visual-loja.js';
import { api, cloudFlush } from '../../servicos/nuvem.js';
import { gastoNo } from '../../servicos/progresso-offline.js';
import { olHello } from '../../rede/online.js';
import { torreDe } from '../dungeon/torre.js';
import { QUESTS, CHEFES } from '../../dados/chefes.js';
$set_sombraTex(sombraTex$2);
/* =====================================================================
   COSMÉTICOS — asas, auras, chapéus engraçados e rastros de partículas.
   Só visual: não mudam atributos. Comprados com fichas do cassino.
   CH.cosm = { owned: [ids], on: { asas, aura, chapeu, rastro } }
   ===================================================================== */
const COSM = [
  { id: 'asa_celeste', t: 'asas', n: 'Asas Celestiais', p: 1200, c: ['#ffffff', '#e3e2f2', '#c9c7e0'] },
  { id: 'asa_dourada', t: 'asas', n: 'Asas Douradas', p: 1800, c: ['#ffe9a0', '#ffd166'], sp: '#ffe08a' },
  { id: 'asa_corvo', t: 'asas', n: 'Asas de Corvo', p: 1200, c: ['#3a3a44'], sp: '#8a8a9a' },
  { id: 'asa_demonio', t: 'asas', n: 'Asas de Demônio', p: 1500, c: ['#c8343c'], sp: '#ff5a5a' },
  { id: 'asa_diabo', t: 'asas', n: 'Asas de Correntes', p: 1500, c: ['#d23030'], sp: '#ff7a3a' },
  { id: 'asa_ossos', t: 'asas', n: 'Asas de Ossos', p: 1300, c: ['#e4dccb'], sp: '#9be37c' },
  { id: 'asa_fogo', t: 'asas', n: 'Asas de Fogo', p: 2000, c: ['#ff7a2f', '#ffd166'], sp: '#ffb347', fire: 1 },
  { id: 'asa_raio', t: 'asas', n: 'Asas de Raio', p: 2000, c: ['#5ac0ff', '#f6ff7a'], sp: '#f6ff7a', zap: 1 },
  { id: 'asa_gelo', t: 'asas', n: 'Asas de Cristal de Gelo', p: 1400, c: ['#9fe3ff'], sp: '#dff6ff' },
  { id: 'asa_borboleta', t: 'asas', n: 'Asas de Borboleta', p: 1000, c: ['#ff4aa0'], sp: '#ffc0e0' },
  { id: 'asa_folhas', t: 'asas', n: 'Asas da Floresta', p: 1300, c: ['#7ad04a'], sp: '#b6ff8a' },
  { id: 'asa_anjo', t: 'asas', n: 'Asas de Origami', p: 400, c: ['#ffffff', '#dfe8f4', '#b8c8dc'] },
  { id: 'asa_morcego', t: 'asas', n: 'Asas de Morcego', p: 400, c: ['#3a2a44', '#5a3a64', '#a02a3a'] },
  { id: 'asa_fada', t: 'asas', n: 'Asas de Fada', p: 600, c: ['#9ff3ff', '#d0b8ff', '#ffffff'], glow: 1 },
  { id: 'asa_dragao', t: 'asas', n: 'Asas de Dragão', p: 900, c: ['#2e7a3e', '#4aa058', '#d0a040'] },
  { id: 'asa_fenix', t: 'asas', n: 'Asas de Fênix', p: 1500, c: ['#ff6a1f', '#ffb347', '#fff1a8'], glow: 1, fire: 1 },
  { id: 'aura_ouro', t: 'aura', n: 'Aura Dourada', p: 300, c: ['#ffd166', '#fff4c2'] },
  { id: 'aura_sombra', t: 'aura', n: 'Aura Sombria', p: 300, c: ['#8f4dff', '#3b1a66'] },
  { id: 'aura_gelo', t: 'aura', n: 'Aura Glacial', p: 300, c: ['#9fe3ff', '#ffffff'] },
  { id: 'aura_fogo', t: 'aura', n: 'Aura Flamejante', p: 500, c: ['#ff6a1f', '#ffd166'] },
  {
    id: 'aura_arco',
    t: 'aura',
    n: 'Aura Arco-Íris',
    p: 800,
    c: ['#ff5a5a', '#ffd166', '#5bd06a', '#5aa0ff', '#c58cff'],
    rainbow: 1,
  },
  { id: 'aura_abismo', t: 'aura', n: 'Aura do Abismo', p: 900, c: ['#5b21b6', '#1a0a2e', '#8f4dff'], dark: 1 },
  { id: 'aura_sangue', t: 'aura', n: 'Aura Sanguinária', p: 900, c: ['#b91c1c', '#3a0606', '#ff4d4d'], dark: 1 },
  { id: 'aura_necro', t: 'aura', n: 'Aura Necrótica', p: 900, c: ['#22c55e', '#06200e', '#9be37c'], dark: 1, ghost: 1 },
  {
    id: 'aura_eclipse',
    t: 'aura',
    n: 'Aura do Eclipse',
    p: 1400,
    c: ['#ffd166', '#0a0a12', '#fff4c2'],
    dark: 1,
    rays: 1,
  },
  { id: 'aura_divina', t: 'aura', n: 'Aura Divina', p: 1200, c: ['#fff4c2', '#ffd166', '#ffffff'], rays: 1 },
  {
    id: 'aura_celestial',
    t: 'aura',
    n: 'Aura Celestial',
    p: 1200,
    c: ['#bfe3ff', '#ffffff', '#c8d0ff'],
    rays: 1,
    stars: 1,
  },
  { id: 'aura_tempestade', t: 'aura', n: 'Aura da Tempestade', p: 1000, c: ['#5ac0ff', '#f6ff7a'], zap: 1 },
  {
    id: 'aura_colosso',
    t: 'aura',
    n: 'Aura do Colosso',
    p: 5000,
    raide: 1,
    c: ['#ffb04a', '#7a3a10', '#ffe08a'],
    rays: 1,
    dark: 1,
  },
  { id: 'aura_rosa', t: 'aura', n: 'Aura Rosa', p: 400, c: ['#ff6bb0', '#ffc0e0'] },
  { id: 'aura_esmeralda', t: 'aura', n: 'Aura Esmeralda', p: 400, c: ['#3ddc84', '#c8ffd8'] },
  /* trocados por materiais dos arredores (v117): não se compram */
  { id: 'aura_nevasca', t: 'aura', n: 'Aura da Nevasca', p: 0, raide: 1, fora: 1, c: ['#eaf8ff', '#9fd8ff'], neve: 1 },
  {
    id: 'asa_trovoada',
    t: 'asas',
    n: 'Asas da Nuvem Carregada',
    p: 0,
    raide: 1,
    fora: 1,
    c: ['#4a55c8', '#f6ff9a'],
    sp: '#f6ff9a',
    raio: 1,
  },
  {
    id: 'r_noite',
    t: 'rastro',
    n: 'Rastro da Noite',
    p: 0,
    raide: 1,
    fora: 1,
    c: ['#5b4ad0', '#b07cff', '#cfd6ff'],
    sh: 'spark',
    noite: 1,
  },
  /* vendidos só pelo Viajante, por ouro (v124) */
  {
    id: 'aura_andarilho',
    t: 'aura',
    n: 'Aura do Andarilho',
    p: 0,
    raide: 1,
    viaj: 1,
    c: ['#ffcf6b', '#7a4ae0', '#ffffff'],
    rays: 1,
    stars: 1,
  },
  {
    id: 'aura_ocaso',
    t: 'aura',
    n: 'Aura do Ocaso',
    p: 0,
    raide: 1,
    viaj: 1,
    c: ['#ff7a4a', '#3a1a5a', '#ffd166'],
    rays: 1,
    dark: 1,
  },
  {
    id: 'asa_horizonte',
    t: 'asas',
    n: 'Asas de Vela Errante',
    p: 0,
    raide: 1,
    viaj: 1,
    c: ['#e07a3a', '#ffd9a0'],
    sp: '#fff0c0',
  },
  {
    id: 'r_estradas',
    t: 'rastro',
    n: 'Rastro das Mil Estradas',
    p: 0,
    raide: 1,
    viaj: 1,
    c: ['#ffcf6b', '#e07a3a', '#7a4ae0'],
    sh: 'spark',
  },
  /* prêmios principais das quests do Santuário (v58): não se compram */
  {
    id: 'aura_areia',
    t: 'aura',
    n: 'Aura da Areia Viva',
    p: 0,
    raide: 1,
    quest: 'q2',
    c: ['#ffcf7a', '#8a5a1a', '#fff0c0'],
    rays: 1,
    stars: 1,
  },
  {
    id: 'asa_mare',
    t: 'asas',
    n: 'Asas da Maré',
    p: 0,
    raide: 1,
    quest: 'q3',
    c: ['#4ad8e8', '#1a5a8a'],
    sp: '#a8f4ff',
  },
  {
    id: 'asa_seda',
    t: 'asas',
    n: 'Asas de Seda Viva',
    p: 0,
    raide: 1,
    quest: 'q7',
    c: ['#ff6aa8', '#ffd0e8'],
    sp: '#ffc0e0',
    fire: 1,
  },
  {
    id: 'aura_trovao',
    t: 'aura',
    n: 'Aura do Trovão Vivo',
    p: 0,
    raide: 1,
    quest: 'q8',
    c: ['#6ad4ff', '#f6ff9a', '#ffffff'],
    zap: 1,
    rays: 1,
    stars: 1,
  },
  {
    id: 'asa_vazio',
    t: 'asas',
    n: 'Asas do Vazio',
    p: 0,
    raide: 1,
    quest: 'q9',
    c: ['#a070ff', '#46f0e0'],
    sp: '#d6c4ff',
    zap: 1,
  },
  {
    id: 'aura_vazio',
    t: 'aura',
    n: 'Aura do Vazio',
    p: 0,
    raide: 1,
    quest: 'q9',
    c: ['#8a5aff', '#0a0618', '#46f0e0'],
    dark: 1,
    rays: 1,
    stars: 1,
  },
  {
    id: 'asa_rei',
    t: 'asas',
    n: 'Asas do Vitral Real',
    p: 0,
    raide: 1,
    quest: 'q10',
    c: ['#ffe28a', '#ffffff'],
    sp: '#fff3b0',
    fire: 1,
  },
  {
    id: 'aura_rei',
    t: 'aura',
    n: 'Aura do Primeiro Rei',
    p: 0,
    raide: 1,
    quest: 'q10',
    c: ['#ffd84a', '#ffffff', '#ffb03a'],
    rays: 1,
    stars: 1,
    zap: 1,
  },
  /* prêmios das dez quests novas (v177) */
  ...[
    ['aura_paginas', 'Aura das Páginas Soltas', 'q11', ['#f4ead0', '#2f6a78', '#8af0ff'], { stars: 1 }],
    ['aura_fornalha', 'Aura da Fornalha', 'q13', ['#ff8a2a', '#3a1a0a', '#ffd06a'], { rays: 1 }],
    ['aura_recife', 'Aura do Recife', 'q14', ['#5affe0', '#3a2a8a', '#ff9ae0'], { stars: 1 }],
    ['aura_titas', 'Aura dos Titãs', 'q15', ['#c8dc9a', '#2a3424', '#9affb8'], { dark: 1 }],
    ['aura_vitral', 'Aura do Vitral', 'q17', ['#8fe0ee', '#d86a9a', '#f0b850'], { rays: 1, stars: 1 }],
    ['aura_mareviva', 'Aura da Maré Viva', 'q19', ['#a8d0ff', '#1a2a6a', '#ffffff'], { rays: 1, stars: 1 }],
    ['aura_mapa', 'Aura da Rosa dos Ventos', 'q20', ['#ffd98a', '#7a3a1a', '#fff6d8'], { rays: 1, stars: 1, zap: 1 }],
  ].map(([id, n, quest, c, o]) => ({ id, t: 'aura', n, p: 0, raide: 1, quest, c, ...o })),
  {
    id: 'asa_lua',
    t: 'asas',
    n: 'Asas da Lua Partida',
    p: 0,
    raide: 1,
    quest: 'q19',
    c: ['#dfe6ff', '#7a8ad0'],
    sp: '#ffffff',
  },
  {
    id: 'asa_mapa',
    t: 'asas',
    n: 'Asas de Pergaminho',
    p: 0,
    raide: 1,
    quest: 'q20',
    c: ['#f0dca8', '#a83a24'],
    sp: '#ffe6a8',
  },
  {
    id: 'r_circo',
    t: 'rastro',
    n: 'Rastro do Picadeiro',
    p: 0,
    raide: 1,
    quest: 'q12',
    c: ['#e0405a', '#ffe28a', '#fff6e0', '#9a5ae0'],
    sh: 'leaf',
    so: 1,
  },
  {
    id: 'r_outono',
    t: 'rastro',
    n: 'Rastro do Outono Virado',
    p: 0,
    raide: 1,
    quest: 'q16',
    c: ['#e08a34', '#c8582a', '#e8b84a', '#8a3a1a'],
    sh: 'leaf',
    so: 1,
  },
  {
    id: 'r_trem',
    t: 'rastro',
    n: 'Rastro do Último Trem',
    p: 0,
    raide: 1,
    quest: 'q18',
    c: ['#9affc8', '#c8d0d0', '#5a7a72'],
    sh: 'glow',
  },
  /* loja da Torre Infinita (v67) */
  {
    id: 'asa_infinito',
    t: 'asas',
    n: 'Asas dos Mil Anéis',
    p: 0,
    raide: 1,
    torre: 1,
    c: ['#6af0ff', '#a070ff'],
    sp: '#e0fbff',
    zap: 1,
    cem: 1,
  },
  {
    id: 'aura_infinito',
    t: 'aura',
    n: 'Aura do Infinito',
    p: 0,
    raide: 1,
    torre: 1,
    c: ['#6af0ff', '#2a3478', '#f4cf6a'],
    rays: 1,
    stars: 1,
    zap: 1,
  },
  {
    id: 'r_infinito',
    t: 'rastro',
    n: 'Rastro do Infinito',
    p: 0,
    raide: 1,
    torre: 1,
    c: ['#6af0ff', '#ffffff', '#f4cf6a', '#a070ff'],
    sh: 'spark',
  },
  {
    id: 'asa_relogio',
    t: 'asas',
    n: 'Asas de Relojoaria',
    p: 0,
    raide: 1,
    torre: 1,
    c: ['#d89a44', '#7affe0'],
    sp: '#7affe0',
  },
  {
    id: 'asa_constela',
    t: 'asas',
    n: 'Asas de Constelação',
    p: 0,
    raide: 1,
    torre: 1,
    c: ['#3a3f9a', '#ffffff'],
    sp: '#ffffff',
    zap: 1,
  },
  {
    id: 'aura_tempo',
    t: 'aura',
    n: 'Aura do Tempo Parado',
    p: 0,
    raide: 1,
    torre: 1,
    c: ['#7affe0', '#5a3c1a', '#e0a24a'],
    rays: 1,
    dark: 1,
  },
  {
    id: 'aura_galaxia',
    t: 'aura',
    n: 'Aura da Galáxia',
    p: 0,
    raide: 1,
    torre: 1,
    c: ['#c06aff', '#1a1050', '#6ac8ff', '#ff8ad0'],
    dark: 1,
    stars: 1,
    rays: 1,
    zap: 1,
  },
  {
    id: 'r_tempo',
    t: 'rastro',
    n: 'Rastro das Horas',
    p: 0,
    raide: 1,
    torre: 1,
    c: ['#7affe0', '#e0a24a', '#fff0c8'],
    sh: 'coin',
    so: 1,
  },
  { id: 'ch_relogio', t: 'chapeu', n: 'Cartola do Relojoeiro', p: 0, raide: 1, torre: 1 },
  { id: 'ch_eclipse', t: 'chapeu', n: 'Coroa do Eclipse', p: 0, raide: 1, torre: 1 },
  /* loja dos Eventos (v68) */
  {
    id: 'asa_pavao',
    t: 'asas',
    n: 'Asas de Pavão',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#1a8a6a', '#ffd24a'],
    sp: '#6af0ff',
  },
  {
    id: 'asa_lanterna',
    t: 'asas',
    n: 'Asas de Lanternas',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#e0342c', '#ffd86a'],
    sp: '#ffd86a',
    fire: 1,
  },
  {
    id: 'aura_doce',
    t: 'aura',
    n: 'Aura de Algodão-Doce',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#ff9ad8', '#a8e0ff', '#ffffff'],
    stars: 1,
  },
  {
    id: 'aura_fogos',
    t: 'aura',
    n: 'Aura dos Fogos',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#ffd23a', '#ff4a6a', '#6affc0'],
    rays: 1,
    stars: 1,
    zap: 1,
  },
  {
    id: 'r_lanternas',
    t: 'rastro',
    n: 'Rastro de Lanternas',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#ff7a3a', '#ffd86a', '#e0342c'],
    sh: 'glow',
  },
  {
    id: 'r_serpentina',
    t: 'rastro',
    n: 'Rastro de Serpentina',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#6a2aa0', '#22b85a', '#ffd23a'],
    sh: 'leaf',
    so: 1,
  },
  /* v152 */
  {
    id: 'asa_galhos',
    t: 'asas',
    n: 'Asas de Heras',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#6fb03c', '#ff9ac0'],
    sp: '#d8ff9a',
  },
  {
    id: 'asa_pipas',
    t: 'asas',
    n: 'Asas de Pipas',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#ff5a4a', '#3ab4ff'],
    sp: '#ffd23a',
  },
  {
    id: 'aura_vagalumes',
    t: 'aura',
    n: 'Aura dos Vaga-lumes',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#8fd04c', '#f4ff9a', '#c8ff7a'],
    neve: '#f0ff8a',
  },
  {
    id: 'aura_musica',
    t: 'aura',
    n: 'Aura da Serenata',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#ffb0e0', '#ffe08a', '#a8c8ff'],
  },
  {
    id: 'aura_labirinto',
    t: 'aura',
    n: 'Aura do Labirinto',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#9fe8b0', '#ffe0a0', '#ffffff'],
  },
  {
    id: 'r_vagalumes',
    t: 'rastro',
    n: 'Rastro de Vaga-lumes',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#f0ff8a', '#c8ff7a', '#fff6b0'],
    sh: 'glow',
    sobe: 1,
  },
  {
    id: 'r_margaridas',
    t: 'rastro',
    n: 'Rastro de Margaridas',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#ffffff', '#ffe0f0', '#fff2c0'],
    sh: 'flor',
    so: 1,
  },
  { id: 'ch_galhos', t: 'chapeu', n: 'Coroa de Galhos', p: 0, raide: 1, festa: 1 },
  { id: 'ch_pipoca', t: 'chapeu', n: 'Balde de Pipoca', p: 0, raide: 1, festa: 1 },
  { id: 'ch_bobo', t: 'chapeu', n: 'Chapéu do Bobo', p: 0, raide: 1, festa: 1 },
  { id: 'ch_bolo', t: 'chapeu', n: 'Bolo de Festa', p: 0, raide: 1, festa: 1 },
  {
    id: 'asa_festa',
    t: 'asas',
    n: 'Asas Arco-Íris',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#ff7ae0', '#6af0ff'],
    sp: '#ffffff',
  },
  {
    id: 'aura_festa',
    t: 'aura',
    n: 'Aura do Festival',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#ff5a8a', '#ffd45a', '#5affa0', '#5ac8ff', '#c88aff'],
    rainbow: 1,
    stars: 1,
    rays: 1,
  },
  {
    id: 'r_confete',
    t: 'rastro',
    n: 'Rastro de Confete',
    p: 0,
    raide: 1,
    festa: 1,
    c: ['#ff5a8a', '#ffd45a', '#5affa0', '#5ac8ff', '#c88aff'],
    sh: 'leaf',
    so: 1,
  },
  {
    id: 'r_magma',
    t: 'rastro',
    n: 'Rastro de Magma',
    p: 0,
    raide: 1,
    quest: 'q6',
    c: ['#ff5a1a', '#ffb03a', '#fff0a0', '#8a1a0a'],
    sh: 'glow',
  },
  {
    id: 'r_vazio',
    t: 'rastro',
    n: 'Rastro do Vazio',
    p: 0,
    raide: 1,
    quest: 'q9',
    c: ['#a070ff', '#46f0e0', '#1a0a3a'],
    sh: 'spark',
  },
  { id: 'ch_coroa', t: 'chapeu', n: 'Coroa', p: 600 },
  { id: 'ch_festa', t: 'chapeu', n: 'Chapéu de Festa', p: 150 },
  { id: 'ch_cartola', t: 'chapeu', n: 'Cartola', p: 250 },
  { id: 'ch_cozinheiro', t: 'chapeu', n: 'Chapéu de Cozinheiro', p: 200 },
  { id: 'ch_rena', t: 'chapeu', n: 'Chifres de Rena', p: 250 },
  { id: 'ch_aureola', t: 'chapeu', n: 'Auréola', p: 500 },
  { id: 'ch_peixe', t: 'chapeu', n: 'Peixe na Cabeça', p: 120 },
  { id: 'ch_pato', t: 'chapeu', n: 'Patinho', p: 180 },
  { id: 'ch_bruxa', t: 'chapeu', n: 'Chapéu de Bruxa', p: 300 },
  { id: 'ch_viking', t: 'chapeu', n: 'Elmo Viking', p: 400 },
  { id: 'ch_tiara', t: 'chapeu', n: 'Tiara de Cristal', p: 500 },
  { id: 'ch_chifres', t: 'chapeu', n: 'Chifres de Demônio', p: 400 },
  { id: 'ch_flores', t: 'chapeu', n: 'Coroa de Flores', p: 250 },
  { id: 'ch_cogumelo', t: 'chapeu', n: 'Cogumelo', p: 200 },
  { id: 'ch_gato', t: 'chapeu', n: 'Orelhas de Gato', p: 250 },
  { id: 'ch_pirata', t: 'chapeu', n: 'Chapéu de Pirata', p: 350 },
  { id: 'r_estrelas', t: 'rastro', n: 'Rastro de Estrelas', p: 250, c: ['#fff4c2', '#ffd166', '#ffffff'], sh: 'spark' },
  {
    id: 'r_petalas',
    t: 'rastro',
    n: 'Rastro de Pétalas',
    p: 250,
    c: ['#ff9ec8', '#ffc8dc', '#ffffff'],
    sh: 'leaf',
    so: 1,
  },
  { id: 'r_fogo', t: 'rastro', n: 'Pegadas de Fogo', p: 400, c: ['#ff7a2f', '#ffb347', '#ffdf7a'], sh: 'glow' },
  { id: 'r_bolhas', t: 'rastro', n: 'Rastro de Bolhas', p: 200, c: ['#9fd0ff', '#ffffff'], sh: 'bubble', so: 1 },
  { id: 'r_coracoes', t: 'rastro', n: 'Rastro de Corações', p: 300, c: ['#ff5a7a', '#ff9ec8'], sh: 'heart', so: 1 },
  { id: 'r_neve', t: 'rastro', n: 'Rastro de Neve', p: 200, c: ['#ffffff', '#dff4ff'], sh: 'glow' },
  {
    id: 'r_sombra',
    t: 'rastro',
    n: 'Rastro Sombrio',
    p: 450,
    c: ['#1a0a2e', '#3b1a66', '#5b21b6'],
    sh: 'smoke',
    so: 1,
  },
  { id: 'r_raio', t: 'rastro', n: 'Rastro de Raios', p: 450, c: ['#9ae8ff', '#f6ff7a', '#ffffff'], sh: 'spark' },
  {
    id: 'r_folhas',
    t: 'rastro',
    n: 'Rastro de Folhas',
    p: 250,
    c: ['#3ddc84', '#9be37c', '#2a7a3a'],
    sh: 'leaf',
    so: 1,
  },
  {
    id: 'r_moedas',
    t: 'rastro',
    n: 'Rastro de Moedas',
    p: 600,
    c: ['#ffd166', '#e8b440', '#fff4c2'],
    sh: 'coin',
    so: 1,
  },
  {
    id: 'r_arco',
    t: 'rastro',
    n: 'Rastro Arco-Íris',
    p: 700,
    c: ['#ff5a5a', '#ffd166', '#5bd06a', '#5aa0ff', '#c58cff'],
    sh: 'glow',
  },
  { id: 'r_almas', t: 'rastro', n: 'Rastro de Almas', p: 600, c: ['#9be37c', '#c8ffd8'], sh: 'skull' },
  /* temporada Maré Negra: só pela loja da temporada */
  {
    id: 'asa_fantasma',
    t: 'asas',
    n: 'Asas do Galeão Fantasma',
    p: 0,
    raide: 1,
    temp: 1,
    c: ['#6dffc0'],
    sp: '#d8fff0',
  },
  { id: 'aura_cinzas', t: 'aura', n: 'Aura das Cinzas', p: 0, raide: 1, temp: 1, c: ['#ff6a20', '#8a8088'] },
  { id: 'aura_mare', t: 'aura', n: 'Aura do Redemoinho', p: 0, raide: 1, temp: 1, mare: 1, c: ['#2fbf9a', '#d8fff0'] },
  {
    id: 'r_mare',
    t: 'rastro',
    n: 'Rastro de Espuma Fantasma',
    p: 0,
    raide: 1,
    temp: 1,
    sh: 'mare',
    c: ['#6dffc0', '#d8fff0'],
  },
  /* trilha da temporada: cada um só aparece para quem ganhou */
  {
    id: 'r_tinta',
    t: 'rastro',
    n: 'Rastro de Tinta do Polvo',
    p: 0,
    raide: 1,
    temp: 1,
    sh: 'smoke',
    so: 1,
    c: ['#12102a', '#3a2a7a', '#6a3fb0'],
  },
  {
    id: 'r_caveiras',
    t: 'rastro',
    n: 'Rastro dos Afogados',
    p: 0,
    raide: 1,
    temp: 1,
    sh: 'skull',
    c: ['#6dffc0', '#c8fff0'],
  },
  {
    id: 'r_ouro',
    t: 'rastro',
    n: 'Rastro de Ouro Maldito',
    p: 0,
    raide: 1,
    temp: 1,
    sh: 'coin',
    so: 1,
    c: ['#d8f06a', '#a8c040', '#f0ffb0'],
  },
  { id: 'ch_gorro', t: 'chapeu', n: 'Gorro de Marujo', p: 0, raide: 1, temp: 1 },
  { id: 'ch_polvo', t: 'chapeu', n: 'Polvo na Cabeça', p: 0, raide: 1, temp: 1 },
  { id: 'ch_almirante', t: 'chapeu', n: 'Tricórnio do Almirante', p: 0, raide: 1, temp: 1 },
  {
    id: 'aura_santelmo',
    t: 'aura',
    n: 'Aura do Fogo de Santelmo',
    p: 0,
    raide: 1,
    temp: 1,
    c: ['#7ae8ff', '#e8fcff'],
    zap: 1,
  },
  {
    id: 'aura_profunda',
    t: 'aura',
    n: 'Aura das Profundezas',
    p: 0,
    raide: 1,
    temp: 1,
    c: ['#1a6a8a', '#04121c', '#40d0e0'],
    dark: 1,
    ghost: 1,
  },
  {
    id: 'aura_lua',
    t: 'aura',
    n: 'Aura da Lua Afogada',
    p: 0,
    raide: 1,
    temp: 1,
    c: ['#d8fff0', '#8ad8c0', '#ffffff'],
    rays: 1,
  },
  {
    id: 'asa_arraia',
    t: 'asas',
    n: 'Asas da Arraia Abissal',
    p: 0,
    raide: 1,
    temp: 1,
    c: ['#2a7a9a', '#40d0e0'],
    sp: '#a8f0ff',
  },
];
/* Santuário em Pesadelo (v120): uma aura com a cor de cada chefe. Só sai da primeira vitória em Pesadelo */
const PES_AURA = [
  ['crescente', 1, 'raio', 12],
  ['espiral', 3, 'losango', 4],
  ['runa', 6, 'arco', 3],
  ['zigue', 5, 'estrela', 3],
  ['gota', 6, 'ponto', 6],
  ['hex', 1, 'losango', 6],
  ['coroa', 5, 'raio', 16],
  ['galaxia', 1, 'estrela', 4],
  ['chama', 8, 'ponto', 4],
  ['infinito', 1, 'estrela', 5],
];
Object.keys(QUESTS).forEach((id, i) => {
  const B = CHEFES[QUESTS[id].chefe] || {},
    cor = `rgb(${(B.cor || [200, 120, 255]).join(',')})`;
  COSM.push({
    id: 'pes_' + id,
    t: 'aura',
    n: `Aura do Pesadelo: ${B.n || QUESTS[id].n}`,
    p: 0,
    raide: 1,
    quest: id,
    pes: 1,
    c: [cor, '#07060d', cor],
    dark: 1,
  });
});
const COSM_T = { asas: 'Asas', aura: 'Auras', chapeu: 'Chapéus', rastro: 'Rastros', pet: 'Pets' };
function cosmOf(ch) {
  ch.cosm = ch.cosm || { owned: [], on: {} };
  return ch.cosm;
}
function cosmOn(e) {
  return e === P ? (CH && CH.cosm ? CH.cosm.on : null) : e.cos;
}
function cosItem(id) {
  return COSM.find(c => c.id === id);
}
/* asas da Torre: a cor muda a cada 100 andares (o número vai em cosm.on.tf, para os outros verem) */
const asaTinta = (im, q) =>
  tintSheet(
    im,
    `hsl(${q[1]},${Math.round(75 * Math.min(1, q[2]))}%,${Math.round(55 * q[3])}%)`,
    q[2] < 0.2 ? 0.92 : 0.72,
  );
const ASACEM = new Map();
function asaCem(im, e) {
  const on = cosmOn(e) || {},
    k = `hsl(${(185 + ((on.tf | 0) % 24) * 47) % 360},85%,62%)`;
  let q = ASACEM.get(k);
  if (!q) {
    if (ASACEM.size > 5) ASACEM.delete(ASACEM.keys().next().value);
    q = tintSheet(im, k, 0.8);
    ASACEM.set(k, q);
  }
  return q;
}
/* ---------- asas (v92): assets/cos/<id>.webp, só a asa da direita em 9 posições da batida (0 embaixo, 8 em cima).
   Cada quadro tem 64×92 unidades e a raiz fica em (8, 58). A da esquerda é espelho; entre dois quadros a asa gira um pouco, então a batida não dá salto.
   Arte: ferramentas_arte/r3d/asas92.py ---------- */
const COSIMG = {};
function cosImg(n) {
  if (COSIMG[n] !== undefined) return COSIMG[n] && COSIMG[n].complete && COSIMG[n].naturalWidth ? COSIMG[n] : null;
  const im = teima(new Image());
  im.src = 'assets/cos/' + n + '.webp?v=137';
  COSIMG[n] = im;
  return null;
}
/* a fase anda sozinha: bate rápido correndo, plana parado e abre de uma vez no golpe (v57) */
function wingPhase(e) {
  if (e.wF == null) {
    e.wF = e.ph || 0;
    e.wT = now;
  }
  const d = Math.min(200, Math.max(0, now - e.wT));
  e.wT = now;
  const bate = now - (e.atkT || -9e9) < 420;
  e.wF = (e.wF + d / (bate ? 300 : e.moving ? 560 : 2600)) % 1;
  e.wG = (e.wG || 0) + ((bate ? 1 : e.moving ? 0.8 : 0.36) - (e.wG || 0)) * Math.min(1, d / 220);
  return e.wF;
}
/* cópia escurecida (asa do lado de lá) */
const ASAESC = new WeakMap();
function asaEscura(im) {
  let k = ASAESC.get(im);
  if (!k) {
    k = document.createElement('canvas');
    k.width = im.width;
    k.height = im.height;
    const g = k.getContext('2d');
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(14,12,30,.40)';
    g.fillRect(0, 0, k.width, k.height);
    ASAESC.set(im, k);
  }
  return k;
}
const ASA92 = { n: 9, w: 64, h: 92, rx: 8, ry: 58, k: 0.86 };
function asaUma(c, im, p, z) {
  const f = ((p + 1) / 2) * (ASA92.n - 1),
    i = Math.max(0, Math.min(ASA92.n - 1, Math.round(f))),
    W = im.width / ASA92.n;
  c.rotate(-(f - i) * 0.0873);
  c.drawImage(im, i * W, 0, W, im.height, -ASA92.rx * z, -ASA92.ry * z, ASA92.w * z, ASA92.h * z);
}
/* asas: atrás do corpo (ou na frente quando o herói está de costas) */
/* faíscas correndo pela asa: poucas linhas, trocadas 9 vezes por segundo */
function raiosDaAsa(c, e, sc, lado, abre) {
  const t = Math.floor(now / 110) + (((e.ph || 0) * 10) | 0),
    acaso = i => {
      const v = Math.sin(t * 12.9898 + i * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
  c.globalCompositeOperation = 'lighter';
  c.lineJoin = 'round';
  for (const s of lado ? [1] : [-1, 1])
    for (let r = 0; r < 2; r++) {
      if (acaso(r + s * 7) < 0.35) continue;
      const alt = -(14 + 20 * acaso(r + 3) + 12 * abre) * sc;
      c.beginPath();
      c.moveTo(s * 5 * sc, -2 * sc);
      for (let k = 1; k <= 5; k++)
        c.lineTo(s * (5 + k * 7) * sc, (alt * k) / 5 + (acaso(k * 5 + r * 11 + s) - 0.5) * 11 * sc);
      c.strokeStyle = 'rgba(120,150,255,.4)';
      c.lineWidth = 3.4 * sc;
      c.stroke();
      c.strokeStyle = '#fbffd0';
      c.lineWidth = 1.1 * sc;
      c.stroke();
    }
  c.globalCompositeOperation = 'source-over';
}
function drawWings(c, e, w, x, by, sc) {
  const C = cosItem(w);
  if (!C) return;
  let im = cosImg(C.base || w);
  if (!im) return;
  if (C.cor) im = tintSheet(im, C.cor, 0.72);
  if (C.cem) im = asaCem(im, e);
  else {
    const o = cosmOn(e),
      q = o && TINTAS[o.ta | 0];
    if (q) im = asaTinta(im, q);
  }
  const ph = wingPhase(e) * Math.PI * 2,
    G = e.wG || 0.4,
    golpe = now - (e.atkT || -9e9) < 420 ? Math.sin(((now - e.atkT) / 420) * Math.PI) : 0;
  const bat = d => clamp((Math.sin(ph - d) + 0.18 * Math.sin(2 * (ph - d))) * G + 0.06 + golpe * 0.5, -1, 1),
    z = ASA92.k * sc * (1 + 0.05 * golpe),
    lado = e.dir === 2 || e.dir === 3,
    costas = e.dir === 1;
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'medium';
  if (lado) {
    c.translate(x + (e.dir === 2 ? 2.5 : -2.5) * sc, by - 31 * sc);
    if (e.dir === 3) c.scale(-1, 1);
    c.save();
    c.translate(-2 * sc, -4 * sc);
    c.scale(0.74, 0.92);
    c.rotate(-0.16);
    asaUma(c, asaEscura(im), bat(0.35), z);
    c.restore();
    c.scale(0.92, 1);
    asaUma(c, im, bat(0), z);
  } else {
    c.translate(x, by - (costas ? 29 : 32) * sc);
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      c.translate((costas ? 0.6 : 1.6) * sc, 0);
      asaUma(c, im, bat(0), z);
      c.restore();
    }
  }
  if (C.raio) raiosDaAsa(c, e, sc, lado, bat(0));
  c.restore();
  c.globalAlpha = 1;
  if (!e.pv && C.sp && Math.random() < 0.018)
    part({
      x: x + rnd(-30, 30) * sc,
      y: by - (e.lift || 0) - rnd(22, 58) * sc,
      vy: C.fire ? rnd(-22, -10) : rnd(6, 16),
      vx: rnd(-5, 5),
      life: 1300,
      s0: 1.8,
      col: C.sp,
      shape: 'spark',
    });
}
/* ---------- auras (v92): suaves. Um anel fino no chão, quase transparente, com o enfeite de cada uma girando devagar, e uma luz de vez em quando.
   [enfeite, quantos, segundo enfeite, quantos]. Cada desenho é feito uma vez e só gira ---------- */
const AURA92 = {
  aura_cinzas: ['chama', 6, 'risco', 10],
  aura_santelmo: ['chama', 8, 'estrela', 4],
  aura_profunda: ['gota', 7, 'espiral', 3],
  aura_lua: ['crescente', 4, 'ponto', 10],
  aura_ouro: ['losango', 4, 'ponto', 8],
  aura_sombra: ['meia', 3, 'arco', 2],
  aura_gelo: ['floco', 6, 'risco', 12],
  aura_fogo: ['chama', 8, 'ponto', 4],
  aura_arco: ['cores', 1, 'ponto', 5],
  aura_abismo: ['espiral', 3, 'ponto', 3],
  aura_sangue: ['gota', 6, 'arco', 3],
  aura_necro: ['runa', 6, 'ponto', 6],
  aura_eclipse: ['crescente', 1, 'raio', 16],
  aura_divina: ['raio', 12, 'anel', 1],
  aura_celestial: ['estrela', 5, 'ponto', 10],
  aura_tempestade: ['zigue', 4, 'risco', 8],
  aura_colosso: ['hex', 1, 'losango', 6],
  aura_rosa: ['petala', 6, 'ponto', 6],
  aura_esmeralda: ['folha', 6, 'ponto', 3],
  aura_areia: ['onda', 5, 'ponto', 10],
  aura_trovao: ['zigue', 6, 'estrela', 3],
  aura_vazio: ['espiral', 2, 'losango', 4],
  aura_rei: ['coroa', 5, 'raio', 20],
  aura_infinito: ['infinito', 1, 'estrela', 4],
  aura_tempo: ['tique', 12, 'ponteiro', 1],
  aura_galaxia: ['galaxia', 1, 'estrela', 3],
  aura_doce: ['bolha', 6, 'ponto', 5],
  aura_fogos: ['fagulha', 4, 'ponto', 8],
  aura_festa: ['cores', 1, 'losango', 5],
  aura_nevasca: ['floco', 8, 'floco', 5],
  aura_vagalumes: ['folha', 9, 'ponto', 12],
  aura_musica: ['nota', 6, 'ponto', 9],
  aura_labirinto: ['muro', 1, 'losango', 4],
  aura_paginas: ['losango', 7, 'runa', 5],
  aura_fornalha: ['chama', 7, 'tique', 12],
  aura_recife: ['bolha', 7, 'gota', 4],
  aura_titas: ['hex', 1, 'risco', 14],
  aura_vitral: ['cores', 1, 'losango', 8],
  aura_mareviva: ['onda', 6, 'crescente', 3],
  aura_mapa: ['ponteiro', 1, 'raio', 16],
};
Object.keys(QUESTS).forEach((id, i) => (AURA92['pes_' + id] = PES_AURA[i % PES_AURA.length]));
const AURTX = new Map();
function auraFaz(id, cam) {
  const ch = id + cam;
  let k = AURTX.get(ch);
  if (k) return k;
  const C = cosItem(id),
    [m1, n1, m2, n2] = AURA92[id] || ['ponto', 6, 'arco', 2],
    m = cam ? m2 : m1,
    n = cam ? n2 : n1,
    S = 176,
    R = cam ? 50 : 66;
  k = document.createElement('canvas');
  k.width = k.height = S;
  const g = k.getContext('2d'),
    Q = 6.28318;
  g.translate(S / 2, S / 2);
  g.lineCap = g.lineJoin = 'round';
  const cor = i =>
    C.rainbow || C.c.length > 3 ? C.c[i % C.c.length] : C.dark ? C.c[2] || C.c[0] : cam ? C.c[1] || C.c[0] : C.c[0];
  const traco = f => {
      for (const [w, a] of [
        [5, 0.16],
        [1.7, 0.95],
      ]) {
        g.lineWidth = w;
        g.globalAlpha = a;
        f();
      }
      g.globalAlpha = 1;
    },
    P = (...p) => {
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    };
  if (!cam)
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Q,
        f = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(a * 2), 1.4);
      g.strokeStyle = m === 'cores' ? C.c[Math.floor((i / 60) * C.c.length)] : cor(0);
      for (const [w, q] of [
        [5, 0.12],
        [1.5, 0.8],
      ]) {
        g.lineWidth = w;
        g.globalAlpha = q * f;
        g.beginPath();
        g.arc(0, 0, 76, a, a + Q / 60 + 0.01);
        g.stroke();
      }
    }
  for (let i = 0; i < n; i++) {
    g.save();
    g.rotate((i / n) * Q);
    g.translate(0, -R);
    g.strokeStyle = g.fillStyle = cor(i);
    const cheio = f => {
      g.globalAlpha = 0.22;
      g.lineWidth = 6;
      f();
      g.stroke();
      g.globalAlpha = 0.95;
      f();
      g.fill();
      g.globalAlpha = 1;
    };
    if (m === 'losango')
      cheio(() => {
        P([0, -7], [3.6, 0], [0, 7], [-3.6, 0]);
        g.closePath();
      });
    else if (m === 'ponto')
      cheio(() => {
        g.beginPath();
        g.arc(0, 0, 1.9, 0, Q);
      });
    else if (m === 'bolha')
      traco(() => {
        g.beginPath();
        g.arc(0, 0, 4 + (i % 3) * 1.6, 0, Q);
        g.stroke();
      });
    else if (m === 'floco')
      traco(() => {
        for (let j = 0; j < 3; j++) {
          const a = (j / 3) * Math.PI,
            x = Math.cos(a) * 7,
            y = Math.sin(a) * 7;
          P([-x, -y], [x, y]);
          g.stroke();
        }
      });
    else if (m === 'risco')
      traco(() => {
        P([0, -3], [0, 4]);
        g.stroke();
      });
    else if (m === 'raio')
      traco(() => {
        P([0, 2], [0, i % 2 ? -5 : -11]);
        g.stroke();
      });
    else if (m === 'chama')
      cheio(() => {
        g.beginPath();
        g.moveTo(-3.6, 3);
        g.quadraticCurveTo(-4, -4, 1.4, -12);
        g.quadraticCurveTo(4.6, -4, 3.6, 3);
        g.closePath();
      });
    else if (m === 'gota')
      cheio(() => {
        g.beginPath();
        g.moveTo(0, -8);
        g.quadraticCurveTo(5, 1, 0, 4);
        g.quadraticCurveTo(-5, 1, 0, -8);
      });
    else if (m === 'petala' || m === 'folha') {
      g.rotate(1.1);
      cheio(() => {
        g.beginPath();
        g.moveTo(0, -8);
        g.quadraticCurveTo(5.4, 0, 0, 7);
        g.quadraticCurveTo(-5.4, 0, 0, -8);
      });
      if (m === 'folha') {
        g.strokeStyle = C.c[1];
        g.lineWidth = 1;
        P([0, -5], [0, 6]);
        g.stroke();
      }
    } else if (m === 'estrela')
      cheio(() => {
        g.beginPath();
        for (let j = 0; j < 8; j++) {
          const a = (j / 8) * Q,
            r = j % 2 ? 1.7 : 7;
          g.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
        }
        g.closePath();
      });
    else if (m === 'zigue')
      traco(() => {
        P([-9, 3], [-3, -4], [1, 3], [8, -4]);
        g.stroke();
      });
    else if (m === 'runa')
      traco(() => {
        [
          () => P([-3, 6], [-3, -6], [4, -1], [-3, 2]),
          () => P([0, 7], [0, -7], [4, -3], [0, 0], [-4, -3]),
          () => P([-4, 6], [0, -6], [4, 6], [-2, 1]),
        ][i % 3]();
        g.stroke();
      });
    else if (m === 'nota')
      cheio(() => {
        const par = i % 2;
        g.beginPath();
        g.ellipse(par ? -4 : 0, 5, 3.4, 2.5, -0.4, 0, Q);
        if (par) g.ellipse(5, 3.6, 3.4, 2.5, -0.4, 0, Q);
        g.rect(par ? -1.6 : 2.2, -9, 1.6, 14);
        if (par) {
          g.rect(7, -10.4, 1.6, 14);
          g.moveTo(-1.6, -9);
          g.lineTo(8.6, -12);
          g.lineTo(8.6, -8);
          g.lineTo(-1.6, -5);
        } else {
          g.moveTo(3.8, -9);
          g.quadraticCurveTo(9, -6, 6.4, -1);
          g.quadraticCurveTo(6.4, -4, 3.8, -5);
        }
      });
    else if (m === 'muro') {
      /* labirinto redondo: três anéis com vãos e paredes entre eles */
      g.translate(0, R);
      traco(() => {
        for (const [r, vaos] of [
          [64, [0.4, 2.6, 4.7]],
          [51, [1.5, 3.7, 5.6]],
          [38, [0.2, 3.0]],
        ])
          vaos.forEach((v, k) => {
            g.beginPath();
            g.arc(0, 0, r, v + 0.32, (vaos[k + 1] ?? vaos[0] + Q) - 0.02);
            g.stroke();
          });
        for (const [a, r0, r1] of [
          [1.0, 51, 64],
          [2.1, 38, 51],
          [3.3, 51, 64],
          [4.3, 38, 51],
          [5.9, 51, 64],
        ]) {
          P([Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1]);
          g.stroke();
        }
      });
    } else if (m === 'tique')
      traco(() => {
        P([0, -5], [0, i % 3 ? 0 : 6]);
        g.stroke();
      });
    else if (m === 'ponteiro') {
      g.translate(0, R);
      traco(() => {
        P([0, 0], [0, -44]);
        g.stroke();
        P([0, 0], [24, 12]);
        g.stroke();
      });
    } else if (m === 'coroa')
      cheio(() => {
        P([-8, 4], [-9, -5], [-3.6, 0], [0, -9], [3.6, 0], [9, -5], [8, 4]);
        g.closePath();
      });
    else if (m === 'arco' || m === 'meia') {
      g.translate(0, R);
      traco(() => {
        g.beginPath();
        g.arc(0, 0, m === 'meia' ? 66 : 48, -1.57 - (m === 'meia' ? 0.7 : 0.9), -1.57 + (m === 'meia' ? 0.7 : 0.9));
        g.stroke();
      });
    } else if (m === 'anel') {
      g.translate(0, R);
      traco(() => {
        g.beginPath();
        g.arc(0, 0, 50, 0, Q);
        g.stroke();
      });
    } else if (m === 'onda') {
      g.translate(0, R);
      traco(() => {
        g.beginPath();
        for (let j = 0; j <= 14; j++) {
          const a = -1.57 + (j / 14 - 0.5) * 0.95,
            r = 62 + Math.sin((j / 14) * Q) * 5;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.stroke();
      });
    } else if (m === 'espiral' || m === 'galaxia') {
      g.translate(0, R);
      for (let b = 0; b < (m === 'galaxia' ? 3 : 1); b++)
        for (let j = 0; j < 40; j++) {
          const u = j / 40,
            a = b * 2.094 + u * 2.6,
            r = 14 + u * 54;
          g.fillStyle = cor(b);
          g.globalAlpha = 0.8 * (1 - Math.abs(u - 0.45) * 1.5);
          g.beginPath();
          g.arc(Math.cos(a) * r, Math.sin(a) * r, 1.9 - u, 0, Q);
          g.fill();
        }
    } else if (m === 'infinito') {
      g.translate(0, R);
      traco(() => {
        g.beginPath();
        for (let j = 0; j <= 60; j++) {
          const t = (j / 60) * Q,
            d = 1 + Math.sin(t) ** 2;
          g.lineTo((58 * Math.cos(t)) / d, (58 * Math.sin(t) * Math.cos(t)) / d);
        }
        g.stroke();
      });
    } else if (m === 'crescente') {
      g.translate(0, R);
      cheio(() => {
        g.beginPath();
        g.arc(0, 0, 66, -2.7, 0.5);
        g.arc(7, 9, 62, 0.32, -2.52, true);
        g.closePath();
      });
    } else if (m === 'hex') {
      g.translate(0, R);
      traco(() => {
        P(...[0, 1, 2, 3, 4, 5].map(j => [Math.cos(j * 1.0472) * 64, Math.sin(j * 1.0472) * 64]));
        g.closePath();
        g.stroke();
      });
    } else if (m === 'fagulha')
      traco(() => {
        for (let j = 0; j < 7; j++) {
          const a = (j / 7) * Q;
          P([Math.cos(a) * 3, Math.sin(a) * 3], [Math.cos(a) * 8, Math.sin(a) * 8]);
          g.stroke();
        }
      });
    g.restore();
  }
  AURTX.set(ch, k);
  return k;
}
/* redemoinho no chão: três braços de espuma girando, ondas que se abrem e bolhas subindo */
function auraMare(c, e, x, by, sc) {
  const t = now / 1000 + (e.ph || 0) * 2,
    r = 26 * sc;
  c.save();
  c.translate(x, by - 2 * sc);
  c.scale(1, 0.44);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = 0.2;
  c.drawImage(glowTex('#2fbf9a'), -r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
  c.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const a0 = t * 1.6 + (k * TAU) / 3;
    for (const [w, al, cor] of [
      [4.6, 0.28, '#2fbf9a'],
      [1.6, 0.75, '#d8fff0'],
    ]) {
      c.globalAlpha = al;
      c.strokeStyle = cor;
      c.lineWidth = w * sc;
      c.beginPath();
      for (let i = 0; i <= 14; i++) {
        const u = i / 14,
          a = a0 + u * 2.7,
          rr = r * (0.28 + 0.82 * u);
        c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.stroke();
    }
  }
  for (let k = 0; k < 2; k++) {
    const u = (t * 0.55 + k * 0.5) % 1;
    c.globalAlpha = (1 - u) * 0.5;
    c.strokeStyle = '#6dffc0';
    c.lineWidth = 1.4 * sc;
    c.beginPath();
    c.arc(0, 0, r * (0.5 + u * 0.95), 0, TAU);
    c.stroke();
  }
  c.scale(1, 1 / 0.44);
  c.fillStyle = '#d8fff0';
  for (let i = 0; i < 6; i++) {
    const u = (t * 0.45 + i * 0.167) % 1,
      a = i * 2.4 + t * 0.7;
    c.globalAlpha = Math.sin(u * Math.PI) * 0.8;
    c.beginPath();
    c.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.36 - u * 30 * sc, (1 + (i % 2)) * sc, 0, TAU);
    c.fill();
  }
  c.restore();
  c.globalAlpha = 1;
}
function drawAura(c, e, a, x, by, sc) {
  const C = cosItem(a);
  if (!C) return;
  if (C.mare) return auraMare(c, e, x, by, sc);
  const t = now / 1000 + (e.ph || 0) * 2,
    r = 25 * sc,
    u = 0.5 + 0.5 * Math.sin(t * 1.5),
    gira = a === 'aura_tempo' ? Math.floor(t) * 0.5236 : t * 0.22;
  c.save();
  c.translate(x, by - 2 * sc);
  c.scale(1, 0.44);
  c.imageSmoothingEnabled = true;
  if (C.dark) {
    c.globalAlpha = 0.34 + 0.06 * u;
    c.drawImage(sombraTex(), -r * 1.05, -r * 1.05, r * 2.1, r * 2.1);
  }
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = 0.13 + 0.06 * u;
  c.drawImage(
    glowTex(C.rainbow ? C.c[Math.floor(t * 0.5) % C.c.length] : C.dark ? C.c[2] || C.c[0] : C.c[0]),
    -r * 1.2,
    -r * 1.2,
    r * 2.4,
    r * 2.4,
  );
  c.globalCompositeOperation = 'source-over';
  for (const [cam, v, al] of [
    [0, gira, 0.5 + 0.12 * u],
    [1, a === 'aura_tempo' ? gira : -t * 0.34, 0.26 + 0.1 * (1 - u)],
  ]) {
    c.save();
    c.rotate(v);
    c.globalAlpha = al;
    c.drawImage(auraFaz(a, cam), -r * 1.12, -r * 1.12, r * 2.24, r * 2.24);
    c.restore();
  }
  c.restore();
  if (C.neve) {
    /* flocos caindo em volta: saem do relógio, nada fica guardado */
    const sobe = C.neve !== 1;
    c.fillStyle = sobe ? C.neve : '#ffffff';
    for (let i = 0; i < 9; i++) {
      const q0 = (t * (sobe ? 0.2 : 0.32) + i * 0.377) % 1,
        q = sobe ? 1 - q0 : q0,
        a = i * 2.39 + t * 0.5;
      c.globalAlpha = Math.sin(q * Math.PI) * 0.9;
      c.beginPath();
      c.arc(
        x + Math.cos(a) * 24 * sc,
        by - (58 - 56 * q) * sc + Math.sin(a) * 5 * sc,
        (1.1 + (i % 3) * 0.45) * sc,
        0,
        7,
      );
      c.fill();
    }
    c.globalAlpha = 1;
  }
  if (!e.pv && Math.random() < 0.022) {
    const g = Math.random() * 6.28;
    part({
      x: x + Math.cos(g) * 19 * sc,
      y: by - 2 + Math.sin(g) * 8 * sc,
      vy: rnd(-20, -11),
      vx: rnd(-3, 3),
      life: rnd(1100, 1700),
      s0: rnd(1.6, 2.6),
      s1: 0,
      col: C.dark ? C.c[2] || C.c[0] : pick(C.c),
      a: 0.75,
    });
  }
}
let SOMTX = null;
function sombraTex$2() {
  if (SOMTX) return SOMTX;
  const k = (SOMTX = document.createElement('canvas'));
  k.width = k.height = 96;
  const g = k.getContext('2d'),
    r = g.createRadialGradient(48, 48, 4, 48, 48, 48);
  r.addColorStop(0, 'rgba(8,4,18,.95)');
  r.addColorStop(0.6, 'rgba(8,4,18,.6)');
  r.addColorStop(1, 'rgba(8,4,18,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 96, 96);
  return k;
}
function drawHat(c, e, h, x, by, sc) {
  const hy = by - 45 * sc + (e.moving ? (Math.floor(now / 85) % 2) * -1 : 0),
    sd = e.dir === 2 ? -1 : e.dir === 3 ? 1 : 0,
    back = e.dir === 1,
    px = (a, b, w, hh, col) => {
      c.fillStyle = col;
      c.fillRect(x + a * sc, hy + b * sc, w * sc, hh * sc);
    };
  c.save();
  if (sd) c.translate(sd * 1.5 * sc, 0);
  if (h === 'ch_gorro') {
    for (let i = 0; i < 4; i++) px(-7 + i * 0.6, -1 - i * 2.4, 14 - i * 1.2, 2.4, i % 2 ? '#f4f0e8' : '#1f6a7a');
    px(-7.5, 1, 15, 2.4, '#14424e');
    px(-2, -12, 4, 3.4, '#c02438');
  } else if (h === 'ch_polvo') {
    c.fillStyle = '#8a4ac8';
    c.beginPath();
    c.ellipse(x, hy - 5 * sc, 8 * sc, 7 * sc, 0, 0, 7);
    c.fill();
    c.strokeStyle = '#8a4ac8';
    c.lineCap = 'round';
    c.lineWidth = 2.6 * sc;
    const onda = Math.sin(now / 260) * 1.5;
    for (const [a, d] of [
      [-7, -5],
      [-4, -1],
      [4, 1],
      [7, 5],
    ]) {
      c.beginPath();
      c.moveTo(x + a * sc * 0.6, hy - 1 * sc);
      c.quadraticCurveTo(x + a * sc * 1.4, hy + (3 + onda) * sc, x + (a + d) * sc, hy + (6 - onda) * sc);
      c.stroke();
    }
    if (!back)
      for (const a of [-4, 1]) {
        px(a, -7, 3, 3.4, '#ffffff');
        px(a + 1, -6, 1.4, 2, '#14101c');
      }
  } else if (h === 'ch_almirante') {
    c.fillStyle = '#12303a';
    c.beginPath();
    c.moveTo(x - 13 * sc, hy);
    c.quadraticCurveTo(x - 6 * sc, hy - 14 * sc, x, hy - 9 * sc);
    c.quadraticCurveTo(x + 6 * sc, hy - 14 * sc, x + 13 * sc, hy);
    c.quadraticCurveTo(x, hy + 4 * sc, x - 13 * sc, hy);
    c.fill();
    c.strokeStyle = '#e6b84a';
    c.lineWidth = 1.4 * sc;
    c.stroke();
    if (!back) {
      px(-2.5, -8, 5, 4, '#6dffc0');
      px(-1.5, -7, 1, 1.4, '#06201a');
      px(0.5, -7, 1, 1.4, '#06201a');
    }
    c.strokeStyle = '#d8fff0';
    c.lineWidth = 2.4 * sc;
    c.beginPath();
    c.moveTo(x + 7 * sc, hy - 6 * sc);
    c.quadraticCurveTo(x + 15 * sc, hy - 18 * sc, x + 6 * sc, hy - 19 * sc);
    c.stroke();
  } else if (h === 'ch_coroa') {
    px(-7, -2, 14, 5, '#e8b440');
    px(-7, -6, 3, 4, '#e8b440');
    px(-1.5, -7, 3, 5, '#e8b440');
    px(4, -6, 3, 4, '#e8b440');
    px(-7, 2, 14, 1, '#a87a20');
    if (!back) {
      px(-1, -1, 2, 2, '#e5484d');
      px(-5, 0, 2, 2, '#3a6ad0');
      px(3, 0, 2, 2, '#3ddc84');
    }
    px(-6, -2, 12, 1, '#fff1a8');
  } else if (h === 'ch_festa') {
    c.fillStyle = '#ff6bb0';
    c.beginPath();
    c.moveTo(x - 6 * sc, hy + 2 * sc);
    c.lineTo(x + 6 * sc, hy + 2 * sc);
    c.lineTo(x + sd * 2 * sc, hy - 14 * sc);
    c.fill();
    px(-4, -3, 2, 2, '#ffd166');
    px(1, -7, 2, 2, '#5bc0eb');
    px(2, -1, 2, 2, '#3ddc84');
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(x + sd * 2 * sc, hy - 14 * sc, 2.2 * sc, 0, 7);
    c.fill();
  } else if (h === 'ch_cartola') {
    px(-9, 1, 18, 2, '#1c1c22');
    px(-6, -12, 12, 13, '#26262e');
    px(-6, -3, 12, 2, '#a02a3a');
    px(-5, -11, 2, 10, '#3a3a44');
  } else if (h === 'ch_cozinheiro') {
    px(-7, -1, 14, 4, '#f4f0ea');
    c.fillStyle = '#ffffff';
    for (const [a, b, r] of [
      [-4, -6, 5],
      [3, -7, 5],
      [0, -10, 5],
    ]) {
      c.beginPath();
      c.arc(x + a * sc, hy + b * sc, r * sc, 0, 7);
      c.fill();
    }
    px(-7, 2, 14, 1, '#d8d4cc');
  } else if (h === 'ch_rena') {
    c.strokeStyle = '#8a5a34';
    c.lineWidth = 2 * sc;
    c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + s * 4 * sc, hy + 1 * sc);
      c.lineTo(x + s * 7 * sc, hy - 9 * sc);
      c.moveTo(x + s * 6 * sc, hy - 5 * sc);
      c.lineTo(x + s * 10 * sc, hy - 7 * sc);
      c.moveTo(x + s * 7 * sc, hy - 9 * sc);
      c.lineTo(x + s * 5 * sc, hy - 13 * sc);
      c.stroke();
    }
    if (!back) {
      c.fillStyle = '#e5484d';
      c.beginPath();
      c.arc(x + sd * 6 * sc, hy + 14 * sc, 2 * sc, 0, 7);
      c.fill();
    }
  } else if (h === 'ch_aureola') {
    const f = Math.sin(now / 300) * 1.2;
    c.globalCompositeOperation = 'lighter';
    c.drawImage(glowTex('#ffd166'), x - 12 * sc, hy - 14 * sc + f, 24 * sc, 14 * sc);
    c.strokeStyle = '#ffe9a0';
    c.lineWidth = 2 * sc;
    c.beginPath();
    c.ellipse(x, hy - 7 * sc + f, 7 * sc, 2.4 * sc, 0, 0, 7);
    c.stroke();
  } else if (h === 'ch_peixe') {
    const w = Math.sin(now / 160) * 0.15;
    c.translate(x, hy - 2 * sc);
    c.rotate(w);
    c.fillStyle = '#ff9f7a';
    c.beginPath();
    c.ellipse(0, 0, 9 * sc, 4 * sc, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(8 * sc, 0);
    c.lineTo(14 * sc, -5 * sc);
    c.lineTo(14 * sc, 5 * sc);
    c.fill();
    c.fillStyle = '#fff';
    c.fillRect(-6 * sc, -2 * sc, 2 * sc, 2 * sc);
    c.fillStyle = '#000';
    c.fillRect(-5.4 * sc, -1.4 * sc, 1 * sc, 1 * sc);
    c.fillStyle = '#ffc8a8';
    c.fillRect(-2 * sc, 1 * sc, 8 * sc, 1 * sc);
  } else if (h === 'ch_bruxa') {
    c.fillStyle = '#3a2a4a';
    c.beginPath();
    c.moveTo(x - 6 * sc, hy + 1 * sc);
    c.lineTo(x + 6 * sc, hy + 1 * sc);
    c.lineTo(x + (sd * 4 + 5) * sc, hy - 16 * sc);
    c.fill();
    px(-10, 0, 20, 3, '#2a1e38');
    px(-6, -2, 12, 2, '#8f4dff');
    px(-1, -3, 2, 2, '#ffd166');
  } else if (h === 'ch_viking') {
    px(-7, -4, 14, 7, '#9aa3ad');
    px(-7, 2, 14, 2, '#6b4a2b');
    px(-1, -4, 2, 8, '#c9d1d9');
    c.strokeStyle = '#f4ecd8';
    c.lineWidth = 2.4 * sc;
    c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + s * 6 * sc, hy - 1 * sc);
      c.quadraticCurveTo(x + s * 13 * sc, hy - 3 * sc, x + s * 11 * sc, hy - 11 * sc);
      c.stroke();
    }
  } else if (h === 'ch_tiara') {
    px(-6, 0, 12, 2, '#c9d1d9');
    px(-1, -4, 2, 4, '#c9d1d9');
    px(-4, -2, 2, 2, '#c9d1d9');
    px(2, -2, 2, 2, '#c9d1d9');
    if (!back) {
      px(-1, -5, 2, 2, '#9fe3ff');
      c.globalCompositeOperation = 'lighter';
      c.drawImage(glowTex('#9fe3ff'), x - 6 * sc, hy - 10 * sc, 12 * sc, 12 * sc);
      c.globalCompositeOperation = 'source-over';
    }
  } else if (h === 'ch_chifres') {
    c.fillStyle = '#2a1a1a';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + s * 3 * sc, hy + 2 * sc);
      c.quadraticCurveTo(x + s * 10 * sc, hy - 1 * sc, x + s * 9 * sc, hy - 11 * sc);
      c.lineTo(x + s * 6 * sc, hy - 2 * sc);
      c.fill();
    }
  } else if (h === 'ch_flores') {
    px(-7, 0, 14, 2, '#3f7a3a');
    const F = ['#ff6bb0', '#ffd166', '#ffffff', '#b36bff', '#ff8a3d'];
    for (let i = 0; i < 5; i++) {
      px(-7 + i * 3, -2, 3, 3, F[i]);
      px(-6 + i * 3, -1, 1, 1, '#ffd166');
    }
  } else if (h === 'ch_galhos') {
    const g = (a, b, w, k) => {
      c.strokeStyle = k;
      c.lineWidth = w * sc;
      c.lineCap = 'round';
      c.beginPath();
      a.forEach(([u, v], i) => (i ? c.lineTo(x + u * sc, hy + v * sc) : c.moveTo(x + u * sc, hy + v * sc)));
      c.stroke();
    };
    const R = [
      [
        [-8, 1],
        [-3, -1],
        [3, 1],
        [8, -1],
      ],
      [
        [-8, 0],
        [-3, 2],
        [3, 0],
        [8, 2],
      ],
      [
        [-6, 0],
        [-9, -6],
        [-7, -11],
      ],
      [
        [-9, -6],
        [-13, -8],
      ],
      [
        [6, 0],
        [9, -6],
        [7, -11],
      ],
      [
        [9, -6],
        [13, -8],
      ],
    ];
    for (const r of R) g(r, 0, 3.2, '#2e1c0e');
    for (const r of R) g(r, 0, 1.8, '#8a5c34');
    for (const [a, b, r, k] of [
      [-13, -9, -0.8, '#6fb03c'],
      [-6, -12, 0.4, '#a8d858'],
      [-10, -4, -0.3, '#4f8a30'],
      [13, -9, 0.8, '#6fb03c'],
      [6, -12, -0.4, '#a8d858'],
      [10, -4, 0.3, '#4f8a30'],
      [-3, -3, -0.5, '#6fb03c'],
      [4, -2, 0.6, '#a8d858'],
    ]) {
      c.fillStyle = k;
      c.beginPath();
      c.ellipse(x + a * sc, hy + b * sc, 1.8 * sc, 3 * sc, r, 0, 7);
      c.fill();
    }
    if (!back) {
      c.fillStyle = '#ffb0d0';
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        c.beginPath();
        c.arc(x + (sd * 3 + Math.sin(a) * 2) * sc, hy + (-1 - Math.cos(a) * 2) * sc, 1.5 * sc, 0, 7);
        c.fill();
      }
      c.fillStyle = '#ffe07a';
      c.beginPath();
      c.arc(x + sd * 3 * sc, hy - sc, 1.2 * sc, 0, 7);
      c.fill();
    }
  } else if (h === 'ch_pipoca') {
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#fff6e4' : '#e0303a';
      c.beginPath();
      c.moveTo(x + (-9 + i * 3) * sc, hy - 11 * sc);
      c.lineTo(x + (-6 + i * 3) * sc, hy - 11 * sc);
      c.lineTo(x + (-4.7 + i * 2.35) * sc, hy + 2 * sc);
      c.lineTo(x + (-7 + i * 2.35) * sc, hy + 2 * sc);
      c.fill();
    }
    const t = now / 1000 + (e.ph || 0);
    for (let i = 0; i < 13; i++) {
      const pula = i > 9 ? Math.max(0, Math.sin(t * 3.4 + i * 2.1)) * 7 : 0,
        a = -8 + ((i * 5) % 17),
        b = -12 - (i % 3) * 2 - pula;
      c.fillStyle = '#e8c46a';
      c.beginPath();
      c.arc(x + a * sc, hy + (b + 0.7) * sc, 2.3 * sc, 0, 7);
      c.fill();
      c.fillStyle = '#fffbe8';
      c.beginPath();
      c.arc(x + (a - 0.5) * sc, hy + (b - 0.3) * sc, 1.9 * sc, 0, 7);
      c.fill();
    }
  } else if (h === 'ch_cogumelo') {
    c.fillStyle = '#d23030';
    c.beginPath();
    c.ellipse(x, hy - 2 * sc, 10 * sc, 6 * sc, 0, Math.PI, 0);
    c.fill();
    px(-9, -2, 18, 2, '#f4ecd8');
    for (const [a, b] of [
      [-5, -6],
      [2, -7],
      [5, -4],
    ])
      px(a, b, 2, 2, '#ffffff');
  } else if (h === 'ch_relogio') {
    px(-10, 0, 20, 3, '#3a2616');
    px(-6, -13, 12, 13, '#5a3a20');
    px(-6, -4, 12, 3, '#1f7a72');
    if (!back) {
      c.fillStyle = '#e0a24a';
      c.beginPath();
      c.arc(x + sd * 3 * sc, hy - 7 * sc, 4.4 * sc, 0, 7);
      c.fill();
      c.fillStyle = '#e8fff8';
      c.beginPath();
      c.arc(x + sd * 3 * sc, hy - 7 * sc, 3.2 * sc, 0, 7);
      c.fill();
      c.strokeStyle = '#1a2a2a';
      c.lineWidth = sc;
      for (const [v, l] of [
        [900, 2.6],
        [5400, 1.8],
      ]) {
        const a = now / v;
        c.beginPath();
        c.moveTo(x + sd * 3 * sc, hy - 7 * sc);
        c.lineTo(x + (sd * 3 + Math.sin(a) * l) * sc, hy - (7 + Math.cos(a) * l) * sc);
        c.stroke();
      }
    }
  } else if (h === 'ch_eclipse') {
    const Y = hy - 8 * sc,
      t = now / 1400;
    c.fillStyle = '#ff9a3a';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283 + t,
        r = (i % 2 ? 9 : 12) * sc;
      c.beginPath();
      c.moveTo(x + Math.cos(a - 0.2) * 6 * sc, Y + Math.sin(a - 0.2) * 6 * sc);
      c.lineTo(x + Math.cos(a) * r, Y + Math.sin(a) * r);
      c.lineTo(x + Math.cos(a + 0.2) * 6 * sc, Y + Math.sin(a + 0.2) * 6 * sc);
      c.fill();
    }
    c.fillStyle = '#ffe0a0';
    c.beginPath();
    c.arc(x, Y, 6.6 * sc, 0, 7);
    c.fill();
    c.fillStyle = '#120e18';
    c.beginPath();
    c.arc(x, Y, 5.4 * sc, 0, 7);
    c.fill();
  } else if (h === 'ch_bobo') {
    for (const [s, k] of [
      [-1, '#6a2aa0'],
      [0, '#ffd23a'],
      [1, '#22b85a'],
    ]) {
      const b = Math.sin(now / 240 + s) * 1.2;
      c.fillStyle = k;
      c.beginPath();
      c.moveTo(x + (s * 4 - 4) * sc, hy + 2 * sc);
      c.quadraticCurveTo(x + s * 7 * sc, hy - (s ? 11 : 15) * sc, x + (s * 13 + b) * sc, hy - (s ? 3 : 14) * sc);
      c.quadraticCurveTo(x + s * 8 * sc, hy - 2 * sc, x + (s * 4 + 4) * sc, hy + 2 * sc);
      c.fill();
      c.fillStyle = '#fff0a0';
      c.beginPath();
      c.arc(x + (s * 13 + b) * sc, hy - (s ? 2 : 15) * sc, 2 * sc, 0, 7);
      c.fill();
    }
    px(-8, 1, 16, 3, '#fff4d8');
  } else if (h === 'ch_bolo') {
    px(-9, -3, 18, 6, '#ffb0d0');
    px(-9, -4, 18, 2, '#fff4f8');
    px(-6, -9, 12, 5, '#ff8ab8');
    px(-6, -10, 12, 2, '#fff4f8');
    for (const a of [-4, 0, 4]) {
      px(a - 0.6, -14, 1.4, 4, a ? '#6ac8ff' : '#ffe06a');
      c.fillStyle = Math.sin(now / 90 + a) > 0 ? '#ffb03a' : '#ffe89a';
      c.beginPath();
      c.arc(x + a * sc, hy - 15 * sc, 1.5 * sc, 0, 7);
      c.fill();
    }
    for (const a of [-7, -3, 1, 5]) px(a, -1, 1.6, 1.6, ['#6ac8ff', '#ffe06a', '#8affb0', '#c08aff'][(a + 7) / 4]);
  } else if (h === 'ch_gato') {
    c.fillStyle = '#3a2a2a';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + s * 2 * sc, hy + 1 * sc);
      c.lineTo(x + s * 8 * sc, hy + 1 * sc);
      c.lineTo(x + s * 6 * sc, hy - 7 * sc);
      c.fill();
      c.fillStyle = '#ff9ec8';
      c.beginPath();
      c.moveTo(x + s * 4 * sc, hy);
      c.lineTo(x + s * 7 * sc, hy);
      c.lineTo(x + s * 6 * sc, hy - 4 * sc);
      c.fill();
      c.fillStyle = '#3a2a2a';
    }
  } else if (h === 'ch_pirata') {
    c.fillStyle = '#1c1c22';
    c.beginPath();
    c.moveTo(x - 11 * sc, hy + 1 * sc);
    c.quadraticCurveTo(x, hy - 14 * sc, x + 11 * sc, hy + 1 * sc);
    c.fill();
    px(-10, 0, 20, 2, '#2a2a32');
    if (!back) {
      px(-2, -6, 4, 3, '#f4ecd8');
      px(-1, -5, 1, 1, '#000');
      px(1, -5, 1, 1, '#000');
    }
    px(-10, -1, 20, 1, '#c9a227');
  } else if (h === 'ch_pato') {
    const b = Math.abs(Math.sin(now / 200)) * -1.5;
    px(-5, -5 + b, 10, 6, '#f2c94c');
    px(-2, -10 + b, 6, 6, '#f2c94c');
    px(sd >= 0 ? 4 : -6, -8 + b, 3, 2, '#ff8a3d');
    if (!back) px(sd >= 0 ? 1 : -3, -9 + b, 1, 1, '#000');
  }
  c.restore();
}
/* rastros (v92): um sinal pequeno por passada, alternando os pés, que some devagar no chão. Nada de chuva de partículas */
function cosTrail(e, r) {
  const C = cosItem(r);
  if (!C || !e.moving || now - (e.rsT || 0) < 150) return;
  e.rsT = now;
  e.rsP = !e.rsP;
  const [x, y] = efeet(e),
    h = e.dir > 1,
    s = e.rsP ? 1 : -1,
    o = {
      x: x + (h ? rnd(-2, 2) : s * 5),
      y: y + (h ? s * 2.4 : 0) + rnd(-1, 1),
      vx: 0,
      vy: 0,
      life: 1100,
      s0: 3.2,
      s1: 0.5,
      col: pick(C.c),
      shape: C.sh,
      a: 0.8,
      rot: Math.random() * 6,
    };
  if (C.sh === 'mare') {
    /* a espuma fica no chão e solta bolhas */
    part({ ...o, col: '#6dffc0', shape: 'smoke', s0: 3.6, s1: 8, a: 0.24, life: 1300 });
    part({
      ...o,
      col: '#d8fff0',
      col2: 'rgba(109,255,192,.3)',
      shape: 'bubble',
      s0: 1.4,
      s1: 3,
      vy: rnd(-14, -7),
      vx: rnd(-4, 4),
    });
    part({ ...o, x: o.x + rnd(-6, 6), col: '#d8fff0', shape: 'spark', s0: 2.6, life: 700 });
    return;
  }
  if (C.so) o.blend = 'source-over';
  const leve = () => {
    o.vy = rnd(-10, -5);
    o.vx = rnd(-4, 4);
    o.vr = rnd(-1.4, 1.4);
  };
  if (C.sh === 'glow') {
    o.s0 = 4.4;
    o.a = 0.55;
    if (C.sobe) {
      leve();
      o.life = 1700;
      o.vy *= 1.6;
    }
  } else if (C.sh === 'flor') {
    o.s0 = 1.2;
    o.s1 = 4.6;
    o.a = 1;
    o.life = 1500;
  } else if (C.sh === 'smoke') {
    o.s0 = 3;
    o.s1 = 6.5;
    o.a = 0.3;
  } else if (C.sh === 'bubble') {
    o.s0 = 1.2;
    o.s1 = 2.8;
    o.col2 = 'rgba(160,210,255,.35)';
    leve();
  } else if (C.sh === 'skull') {
    o.s0 = 3.2;
    o.a = 0.5;
    leve();
  } else if (C.sh === 'spark') o.s0 = 3.6;
  else {
    o.s0 = C.sh === 'coin' ? 2.4 : 3.4;
    o.s1 = 1.8;
    leve();
  }
  part(o);
  /* rastro da noite: um véu escuro embaixo da faísca */
  if (C.noite)
    part({ ...o, col: '#1a1440', shape: 'smoke', blend: 'source-over', s0: 4, s1: 9, a: 0.34, life: 1500, vy: -4 });
}
/* chamado pelo render: antes e depois do sprite */
function cosBack(c, e, fx, fy) {
  gearFx(e);
  const on = cosmOn(e);
  if (!on || e.deadT) {
    e.lift = 0;
    return;
  }
  const sc = e.scale || 1,
    x = fx + T / 2;
  e.lift = on.asas ? 11 + 3.5 * Math.sin(wingPhase(e) * Math.PI * 2 + 1.6) : 0;
  const by = fy + T - 1 - e.lift;
  if (on.aura) drawAura(c, e, on.aura, x, by + e.lift, sc);
  if (on.asas && e.dir !== 1) drawWings(c, e, on.asas, x, by, sc);
  if (on.rastro) cosTrail(e, on.rastro);
}
function cosFront(c, e, fx, fy) {
  const on = cosmOn(e);
  if (!on || e.deadT) return;
  const sc = e.scale || 1,
    x = fx + T / 2,
    by = fy + T - 1 - (e.lift || 0);
  if (on.asas && e.dir === 1) drawWings(c, e, on.asas, x, by, sc);
  if (on.chapeu) drawHat(c, e, on.chapeu, x, by, sc);
}
function equipCos(id) {
  const C = cosItem(id),
    M = cosmOf(CH);
  if (!C) return;
  M.on[C.t] = M.on[C.t] === id ? null : id;
  const hat = !!M.on.chapeu;
  if (!!CH.look.cosHat !== hat) {
    CH.look.cosHat = hat;
    refreshLook();
  } else if (typeof olHello === 'function') olHello();
  saveAcct();
}
/* janela: loja e guarda-roupa */
let cosTab = 'asas';
function openCosmetics() {
  const M = cosmOf(CH);
  openWin(
    'Cosméticos',
    `<p class="mut">Só visual: não mudam atributos. Compre com fichas do cassino da taverna (fale com a Rosa). Você tem <b class="gold">${pl(fmt(CH.fichas || 0), 'ficha', 'fichas')}</b>.</p>
    <div class="cos-w"><canvas id="cosPv" width="168" height="168"></canvas><div><div class="tabs">${Object.entries(
      COSM_T,
    )
      .map(([k, n]) => `<button data-ct="${k}" aria-pressed="${cosTab === k}">${n}</button>`)
      .join('')}</div>
    <div class="cos-g">${cosTab === 'pet' ? cartasPet() : ''}${COSM.filter(
      c => c.t === cosTab && (!c.temp || M.owned.includes(c.id)),
    )
      .map(c => {
        const own = M.owned.includes(c.id),
          on = M.on[c.t] === c.id;
        return `<div class="cos-i${on ? ' on' : ''}"><canvas width="150" height="126" data-cf="${c.id}" role="img" aria-label="${c.n}"></canvas><b>${c.n}</b>${own ? `<button data-ce="${c.id}">${on ? 'Tirar' : 'Usar'}</button>` : c.raide ? `<span class="mut">${c.temp ? 'Loja da Temporada' : c.viaj ? 'Só com o Viajante' : c.fora ? 'Troca nos Arredores' : c.pes ? 'Santuário em Pesadelo' : c.torre ? 'Loja da Torre' : c.festa ? 'Loja dos Eventos' : c.quest ? 'Prêmio do Santuário' : 'Prêmio da raide'}</span>` : `<button data-cb="${c.id}" ${(CH.fichas || 0) >= c.p ? '' : 'disabled'}>${pl(fmt(c.p), 'ficha', 'fichas')}</button>`}<button class="try" data-cv="${c.id}">Provar</button></div>`;
      })
      .join('')}</div></div></div>`,
    {
      wide: 1,
      after: b => {
        b.querySelectorAll('[data-ct]').forEach(
          x =>
            (x.onclick = () => {
              cosTab = x.dataset.ct;
              openCosmetics();
            }),
        );
        b.querySelectorAll('[data-ce]').forEach(
          x =>
            (x.onclick = () => {
              equipCos(x.dataset.ce);
              openCosmetics();
            }),
        );
        b.querySelectorAll('[data-cb]').forEach(
          x =>
            (x.onclick = () => {
              const C = cosItem(x.dataset.cb);
              if ((CH.fichas || 0) < C.p) return;
              CH.fichas -= C.p;
              M.owned.push(C.id);
              sfx('tadaa');
              equipCos(C.id);
              openCosmetics();
            }),
        );
        b.querySelectorAll('[data-cv]').forEach(
          x =>
            (x.onclick = () => {
              const C = cosItem(x.dataset.cv);
              COS_PV.try = { ...M.on, [C.t]: C.id };
            }),
        );
        cosFiguras(b);
        ligaPets(b);
        COS_PV.try = null;
        cosPreviewLoop(b.querySelector('#cosPv'));
      },
    },
  );
}
const COS_PV = { try: null };
/* visuais de pet: os dois das fichas são comprados aqui; os das outras lojas aparecem para você saber onde ficam */
const ONDE = { temporada: 'Loja da Temporada', torre: 'Loja da Torre', eventos: 'Loja dos Eventos' };
function temSkin(k) {
  return skinDona(k, {
    tp: DONO.tp,
    ps: CH.ps || [],
    torre: (CH.torre && CH.torre.loja) || {},
    fest: (CH.fest && CH.fest.loja) || {},
  });
}
function cartasPet() {
  return Object.entries(PET_SKINS)
    .filter(([k, q]) => q.loja !== 'temporada' || temSkin(k)) // os da temporada só aparecem para quem tem
    .sort((a, b) => (a[1].loja === 'fichas' ? 0 : 1) - (b[1].loja === 'fichas' ? 0 : 1))
    .map(([k, q]) => {
      const on = skinAtiva() === k;
      return `<div class="cos-i${on ? ' on' : ''}"><canvas width="150" height="126" data-sk="${k}" role="img" aria-label="${q.n}"></canvas><b>${q.n}</b>${temSkin(k) ? `<button data-sku="${k}">${on ? 'Tirar' : 'Usar'}</button>` : q.loja === 'fichas' ? `<button data-skc="${k}" ${(CH.fichas || 0) >= q.p ? '' : 'disabled'}>${pl(fmt(q.p), 'ficha', 'fichas')}</button>` : `<span class="mut">${ONDE[q.loja]}</span>`}</div>`;
    })
    .join('');
}
function ligaPets(b) {
  const usar = k => {
    if (!skinUsa(k)) log('Escolha um pet para acompanhar você e tente de novo.', 'w');
    openCosmetics();
  };
  b.querySelectorAll('[data-sk]').forEach(c => skinPrevia(c, c.dataset.sk));
  b.querySelectorAll('[data-sku]').forEach(x => (x.onclick = () => usar(x.dataset.sku)));
  b.querySelectorAll('[data-skc]').forEach(x => (x.onclick = () => compraSkin(x, x.dataset.skc)));
}
/* online a compra é do servidor: ele cobra as fichas e guarda que o visual é seu */
async function compraSkin(botao, k) {
  const q = PET_SKINS[k],
    fica = janelaFica(),
    entrega = () => {
      CH.ps = [...(CH.ps || []), k];
      sfx('tadaa');
      log(`${q.n} é seu!`, 'p');
      saveAcct();
      if (skinAtiva() !== k) skinUsa(k);
      if (fica()) openCosmetics();
    };
  if ((CH.fichas || 0) < q.p) return;
  botao.disabled = true;
  if (!(window.ONLINE && ACCT && ACCT.online)) {
    CH.fichas -= q.p;
    return entrega();
  }
  const dono = CH;
  try {
    await cloudFlush();
    const r = await api('petskin', { method: 'POST', body: { id: CH.id, k } });
    if (CH !== dono) return; // trocou de personagem: o servidor já cobrou e guardou no certo
    CH.fichas = Math.max(0, CH.fichas - q.p);
    gastoNo(r.cn);
    entrega();
  } catch (e) {
    log(e.message || 'Não deu para comprar agora.', 'r');
    if (fica()) openCosmetics();
  }
}
/* figuras da loja (v95): o próprio herói com cada item, animado, só as que estão à vista */
function cosFiguras(b) {
  const L = [...b.querySelectorAll('[data-cf]')],
    ch = buildLook(CH.cls, { ...effLook(), cosHat: true }),
    t0 = now;
  const pinta = c => {
    const C = cosItem(c.dataset.cf),
      g = c.getContext('2d'),
      W = c.width,
      H = c.height,
      k = C.t === 'asas' ? 1.42 : C.t === 'chapeu' ? 2.3 : 1.55,
      x = W / 2,
      y = C.t === 'chapeu' ? H + 44 : H - 14,
      on = { tf: Math.floor(torreDe().f / 100), [C.t]: C.id };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    const e = {
      kind: 'p',
      spr: { type: 'lpc', img: C.t === 'chapeu' ? ch : P.spr.img },
      dir: 0,
      moving: false,
      atkT: -9999,
      hurtT: -9999,
      scale: 1,
      ph: 0,
      cos: on,
      anim: 'slash',
      pv: 1,
      eu: 1,
    };
    if (C.t === 'rastro') {
      const t = (now - t0) / 1000;
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) {
        const q = (t * 0.55 + i / 16) % 1,
          a = i * 2.4;
        g.globalAlpha = 1 - q;
        g.fillStyle = C.c[i % C.c.length];
        g.beginPath();
        g.arc(x - 8 - q * 58 + Math.sin(a) * 5, y - 3 + Math.cos(a) * 7 - q * 10, 3.4 * (1 - q * 0.5), 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    g.setTransform(k, 0, 0, k, 0, 0);
    const fx = x / k - 16,
      fy = y / k - T + 2;
    cosBack(g, e, fx, fy);
    drawSprite(g, e, fx, fy);
    cosFront(g, e, fx, fy);
  };
  const passo = () => {
    if (!L[0] || !L[0].isConnected) return;
    if (!document.hidden && P) {
      const h = innerHeight;
      for (const c of L) {
        const r = c.getBoundingClientRect();
        if (r.bottom > 0 && r.top < h)
          try {
            pinta(c);
          } catch (e) {}
      }
    }
    setTimeout(passo, GFX.lvl === 'baixa' ? 400 : 110);
  };
  passo();
}
function cosPreviewLoop(cnv) {
  if (!cnv || !cnv.isConnected) return;
  const g = cnv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cnv.width, cnv.height);
  g.imageSmoothingEnabled = false;
  const gr = g.createRadialGradient(84, 140, 4, 84, 140, 80);
  gr.addColorStop(0, 'rgba(242,212,136,.25)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 168, 168);
  const on = COS_PV.try || cosmOf(CH).on,
    hatOn = !!on.chapeu,
    img =
      hatOn === !!CH.look.cosHat
        ? P.spr.img
        : COS_PV.alt && COS_PV.altK === hatOn
          ? COS_PV.alt
          : ((COS_PV.altK = hatOn), (COS_PV.alt = buildLook(CH.cls, { ...effLook(), cosHat: hatOn })));
  const e = {
    kind: 'p',
    spr: { type: 'lpc', img },
    dir: Math.floor(now / 2500) % 4 === 3 ? 1 : [0, 3, 0, 2][Math.floor(now / 2500) % 4],
    moving: false,
    atkT: -9999,
    hurtT: -9999,
    scale: 1,
    ph: 0,
    cos: on,
    anim: 'slash',
    pv: 1,
    eu: 1,
  };
  const mk = 2;
  g.setTransform(mk, 0, 0, mk, 0, 0);
  const fx = 168 / mk / 2 - 16,
    fy = 168 / mk - 6 - T;
  const keepP = e;
  cosBack(g, keepP, fx, fy);
  drawSprite(g, e, fx, fy);
  cosFront(g, keepP, fx, fy);
  requestAnimationFrame(() => cosPreviewLoop(cnv));
}

export { COSM, equipCos, cosFront, cosBack, openCosmetics, cosmOf, cosItem, drawHat, drawWings, cosmOn };
export function $set_cosFront(v) {
  return (cosFront = v);
}
export function $set_openCosmetics(v) {
  return (openCosmetics = v);
}
