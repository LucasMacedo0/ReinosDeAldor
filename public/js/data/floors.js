/* =====================================================================
   PISOS — texturas que o editor ADM pinta nas cidades.
   Cada piso tem uma letra (ch) usada nas linhas de "piso" das cidades.
   pr = prioridade da transição (o maior "invade" a borda do menor)
   hard = borda reta (pisos construídos)   blk = não dá para andar
   A textura fica em assets/floors/floors.jpg (8 por linha, 256 px cada).
   ===================================================================== */
const FLOORS = {
  grama: { i: 0, ch: 'a', n: 'Grama', c: '#305125', pr: 6 },
  flores: { i: 1, ch: 'b', n: 'Grama com flores', c: '#345428', pr: 6 },
  floresta: { i: 2, ch: 'c', n: 'Mata fechada', c: '#23301b', pr: 8 },
  grama_seca: { i: 3, ch: 'd', n: 'Grama seca', c: '#83763a', pr: 5 },
  terra: { i: 4, ch: 'e', n: 'Terra', c: '#725a3d', pr: 4 },
  areia: { i: 5, ch: 'f', n: 'Areia', c: '#b7a477', pr: 3 },
  cascalho: { i: 6, ch: 'g', n: 'Cascalho', c: '#4d4538', pr: 4 },
  neve: { i: 7, ch: 'h', n: 'Neve', c: '#e6ecf4', pr: 9 },
  gelo: { i: 8, ch: 'i', n: 'Gelo', c: '#93bed7', pr: 2 },
  agua: { i: 9, ch: 'j', n: 'Água', c: '#143b50', pr: 1, blk: 1, agua: 1 },
  agua_funda: { i: 10, ch: 'k', n: 'Água funda', c: '#0b233b', pr: 0, blk: 1, agua: 1 },
  lava: { i: 11, ch: 'l', n: 'Lava', c: '#762006', pr: 1, blk: 1 },
  laje: { i: 12, ch: 'm', n: 'Laje da praça', c: '#696764', hard: 1 },
  laje_clara: { i: 13, ch: 'n', n: 'Laje clara', c: '#9a9387', hard: 1 },
  laje_escura: { i: 14, ch: 'o', n: 'Laje escura', c: '#3a3941', hard: 1 },
  calcamento: { i: 15, ch: 'p', n: 'Calçamento', c: '#67625a', hard: 1 },
  pedras: { i: 16, ch: 'q', n: 'Pedras', c: '#6e6961', hard: 1 },
  pedra_musgo: { i: 17, ch: 'r', n: 'Pedra com musgo', c: '#5f6652', hard: 1 },
  marmore: { i: 18, ch: 's', n: 'Mármore', c: '#d4d1cc', hard: 1 },
  xadrez: { i: 19, ch: 't', n: 'Xadrez', c: '#847f7b', hard: 1 },
  madeira: { i: 20, ch: 'u', n: 'Assoalho', c: '#946a3e', hard: 1 },
  madeira_escura: { i: 21, ch: 'v', n: 'Assoalho escuro', c: '#513623', hard: 1 },
  tapete_real: { i: 22, ch: 'w', n: 'Tapete real', c: '#7f1c1e', hard: 1 },
  deque: { i: 23, ch: 'x', n: 'Deque de madeira', c: '#6c4d2d', hard: 1 },
};
const FLOOR_BY_CH = {}; for (const k in FLOORS) { FLOORS[k].id = k; FLOOR_BY_CH[FLOORS[k].ch] = FLOORS[k] }
