/* =====================================================================
   PISOS — texturas que o editor ADM pinta nas cidades.
   Cada piso tem uma letra (ch) usada nas linhas de "piso" das cidades.
   pr = prioridade da transição (o maior "invade" a borda do menor)
   hard = borda reta (pisos construídos)   blk = não dá para andar
   A textura fica em assets/floors/floors.webp (8 por linha, 256 px cada).
   ===================================================================== */
const FLOORS = {
  grama: { i: 0, ch: 'a', n: 'Grama', c: '#5a7232', pr: 6 },
  flores: { i: 1, ch: 'b', n: 'Grama com flores', c: '#5b7233', pr: 6 },
  floresta: { i: 2, ch: 'c', n: 'Mata fechada', c: '#355026', pr: 8 },
  grama_seca: { i: 3, ch: 'd', n: 'Grama seca', c: '#8d783d', pr: 5 },
  terra: { i: 4, ch: 'e', n: 'Terra', c: '#8f693f', pr: 4 },
  areia: { i: 5, ch: 'f', n: 'Areia', c: '#cea76a', pr: 3 },
  cascalho: { i: 6, ch: 'g', n: 'Cascalho', c: '#756752', pr: 4 },
  neve: { i: 7, ch: 'h', n: 'Neve', c: '#ded7cd', pr: 9 },
  gelo: { i: 8, ch: 'i', n: 'Gelo', c: '#9dbdc2', pr: 2 },
  agua: { i: 9, ch: 'j', n: 'Água', c: '#2d6d6e', pr: 1, blk: 1, agua: 1 },
  agua_funda: { i: 10, ch: 'k', n: 'Água funda', c: '#184554', pr: 0, blk: 1, agua: 1 },
  lava: { i: 11, ch: 'l', n: 'Lava', c: '#905124', pr: 1, blk: 1 },
  laje: { i: 12, ch: 'm', n: 'Laje da praça', c: '#99876b', hard: 1 },
  laje_clara: { i: 13, ch: 'n', n: 'Laje clara', c: '#bfa77e', hard: 1 },
  laje_escura: { i: 14, ch: 'o', n: 'Laje escura', c: '#625959', hard: 1 },
  calcamento: { i: 15, ch: 'p', n: 'Calçamento', c: '#71664a', hard: 1 },
  pedras: { i: 16, ch: 'q', n: 'Pedras', c: '#776851', hard: 1 },
  pedra_musgo: { i: 17, ch: 'r', n: 'Pedra com musgo', c: '#61643e', hard: 1 },
  marmore: { i: 18, ch: 's', n: 'Mármore', c: '#d7c5a7', hard: 1 },
  xadrez: { i: 19, ch: 't', n: 'Xadrez', c: '#887560', hard: 1 },
  madeira: { i: 20, ch: 'u', n: 'Assoalho', c: '#a06731', hard: 1 },
  madeira_escura: { i: 21, ch: 'v', n: 'Assoalho escuro', c: '#6a3e20', hard: 1 },
  tapete_real: { i: 22, ch: 'w', n: 'Tapete real', c: '#9a2925', hard: 1 },
  deque: { i: 23, ch: 'x', n: 'Deque de madeira', c: '#86592f', hard: 1 },
};
const FLOOR_BY_CH = {}; for (const k in FLOORS) { FLOORS[k].id = k; FLOOR_BY_CH[FLOORS[k].ch] = FLOORS[k] }
