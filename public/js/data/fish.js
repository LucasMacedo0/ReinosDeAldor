/* =====================================================================
   PEIXES — pescaria com minigame.
   onde: id da cidade (ou 'todas')   r: raridade 0..5 (igual aos itens)
   kg: [mínimo, máximo]   preco: ouro por kg   lvl: nível de pesca
   noite: só aparece entre 19h e 5h   vel/pulo: como ele foge no minigame
   ===================================================================== */
const FISH = [
  { id: 'lambari', n: 'Lambari', onde: ['aurora', 'casa'], r: 0, kg: [.05, .3], preco: 40, lvl: 1, vel: .8, pulo: .2, c: '#c8d8e0' },
  { id: 'tilapia', n: 'Tilápia', onde: ['aurora', 'casa'], r: 0, kg: [.3, 2.2], preco: 30, lvl: 1, vel: 1, pulo: .25, c: '#c8d8e0' },
  { id: 'truta', n: 'Truta Prateada', onde: ['aurora'], r: 1, kg: [.6, 3.5], preco: 45, lvl: 5, vel: 1.3, pulo: .35, c: '#d8e8f0' },
  { id: 'carpa', n: 'Carpa Dourada', onde: ['aurora', 'casa'], r: 2, kg: [1, 9], preco: 70, lvl: 10, vel: 1.4, pulo: .45, c: '#f2c94c' },
  { id: 'salmao', n: 'Salmão Real', onde: ['aurora'], r: 3, kg: [3, 14], preco: 90, lvl: 18, vel: 1.8, pulo: .55, c: '#ff9f7a' },
  { id: 'girino', n: 'Girino Sorridente', onde: ['casa'], r: 1, kg: [.01, .05], preco: 900, lvl: 1, vel: 1.6, pulo: .8, c: '#7bdc5a' },
  { id: 'koi', n: 'Carpa Koi', onde: ['casa'], r: 3, kg: [2, 8], preco: 160, lvl: 12, vel: 1.5, pulo: .4, c: '#ff8a3d' },
  { id: 'sardinha', n: 'Sardinha', onde: ['porto'], r: 0, kg: [.05, .25], preco: 60, lvl: 1, vel: 1.1, pulo: .3, c: '#b8c8d8' },
  { id: 'robalo', n: 'Robalo', onde: ['porto'], r: 1, kg: [1, 7], preco: 55, lvl: 4, vel: 1.3, pulo: .35, c: '#9fb4c8' },
  { id: 'pargo', n: 'Pargo Coral', onde: ['porto'], r: 2, kg: [1.5, 9], preco: 85, lvl: 10, vel: 1.6, pulo: .4, c: '#ff6b6b' },
  { id: 'espada', n: 'Peixe-Espada', onde: ['porto'], r: 3, kg: [8, 60], preco: 70, lvl: 20, vel: 2.1, pulo: .6, c: '#c0d0ff' },
  { id: 'polvo', n: 'Polvo Abissal', onde: ['porto'], r: 4, kg: [10, 45], preco: 140, lvl: 30, vel: 1.9, pulo: .9, noite: 1, c: '#c58cff' },
  { id: 'dourado', n: 'Peixe Dourado da Lenda', onde: ['porto'], r: 5, kg: [3, 12], preco: 2500, lvl: 40, vel: 2.6, pulo: 1, noite: 1, c: '#ffd166' },
  { id: 'bacalhau', n: 'Bacalhau do Gelo', onde: ['nevalia'], r: 1, kg: [2, 12], preco: 80, lvl: 15, vel: 1.4, pulo: .3, c: '#dfefff' },
  { id: 'glacial', n: 'Truta Glacial', onde: ['nevalia'], r: 2, kg: [1, 6], preco: 160, lvl: 25, vel: 1.8, pulo: .5, c: '#7fd3ff' },
  { id: 'enguia', n: 'Enguia de Cristal', onde: ['nevalia'], r: 3, kg: [1, 5], preco: 420, lvl: 35, vel: 2.3, pulo: .7, c: '#9fe8ff' },
  { id: 'aurora_s', n: 'Salmão da Aurora', onde: ['nevalia'], r: 4, kg: [6, 25], preco: 380, lvl: 45, vel: 2.4, pulo: .8, c: '#b36bff' },
  { id: 'bota', n: 'Bota Velha', onde: ['todas'], r: 0, kg: [.4, 1.2], preco: 1, lvl: 1, vel: .3, pulo: 0, lixo: 1, c: '#8a6a3a' },
  { id: 'bau', n: 'Baú Afundado', onde: ['todas'], r: 4, kg: [8, 20], preco: 0, lvl: 15, vel: .6, pulo: .1, tesouro: 1, c: '#c9a227' },
];
/* varas (vendidas pela Pérola, em Porto Coral) */
const RODS = [
  { n: 'Vara de Bambu', zona: .24, sorte: 0, preco: 0 },
  { n: 'Vara de Carvalho', zona: .29, sorte: 15, preco: 2500 },
  { n: 'Vara de Mitril', zona: .34, sorte: 35, preco: 40000 },
  { n: 'Vara Coral', zona: .39, sorte: 60, preco: 600000 },
  { n: 'Vara da Maré Eterna', zona: .45, sorte: 100, preco: 12000000 },
];
const BAITS = [
  { id: 'minhoca', n: 'Minhoca Gorda', sorte: 25, qtd: 10, preco: 300 },
  { id: 'brilho', n: 'Isca Brilhante', sorte: 60, qtd: 10, preco: 4000 },
  { id: 'lunar', n: 'Isca Lunar', sorte: 120, qtd: 5, preco: 60000 },
];
for (const f of FISH) if (!MATS[f.id] && !f.lixo && !f.tesouro) MATS[f.id] = { n: f.n, c: f.c, i: 'fishbone', peixe: 1 };
for (const k of ['tilapia', 'truta', 'salmao']) MATS[k].peixe = 1;
