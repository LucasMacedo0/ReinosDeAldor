import './lojas.js'; // ordem de carga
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
  /* v99: ficam em assets/floors/floors2.webp, que só baixa quando a cidade usa um deles */
  tijolo: { i: 24, ch: 'y', n: 'Tijolo vermelho', c: '#985136', hard: 1 },
  tijolo_cinza: { i: 25, ch: 'z', n: 'Tijolo cinza', c: '#726967', hard: 1 },
  espinha: { i: 26, ch: 'A', n: 'Tijolo em espinha', c: '#7e4933', hard: 1 },
  espinha_clara: { i: 27, ch: 'B', n: 'Espinha clara', c: '#9c8560', hard: 1 },
  marmore_preto: { i: 28, ch: 'C', n: 'Mármore preto', c: '#393438', hard: 1 },
  marmore_rosa: { i: 29, ch: 'D', n: 'Mármore rosa', c: '#d7a996', hard: 1 },
  marmore_verde: { i: 30, ch: 'E', n: 'Mármore verde', c: '#597d61', hard: 1 },
  xadrez_vermelho: { i: 31, ch: 'F', n: 'Xadrez vermelho', c: '#ad7058', hard: 1 },
  xadrez_azul: { i: 32, ch: 'G', n: 'Xadrez azul', c: '#818997', hard: 1 },
  xadrez_pequeno: { i: 33, ch: 'H', n: 'Xadrez pequeno', c: '#7f7061', hard: 1 },
  azulejo_azul: { i: 34, ch: 'I', n: 'Azulejo azul', c: '#b5ab92', hard: 1 },
  azulejo_verde: { i: 35, ch: 'J', n: 'Azulejo verde', c: '#afa07f', hard: 1 },
  pedra_rio: { i: 36, ch: 'K', n: 'Pedra de rio', c: '#6c6457', hard: 1 },
  pedra_vermelha: { i: 37, ch: 'L', n: 'Pedra vermelha', c: '#774632', hard: 1 },
  pedra_neve: { i: 38, ch: 'M', n: 'Pedra com neve', c: '#878785', hard: 1 },
  pedra_vulcanica: { i: 39, ch: 'N', n: 'Pedra vulcânica', c: '#4a322d', hard: 1 },
  areia_branca: { i: 40, ch: 'O', n: 'Areia branca', c: '#ead4aa', pr: 3 },
  areia_vermelha: { i: 41, ch: 'P', n: 'Areia vermelha', c: '#c06a3b', pr: 3 },
  terra_arada: { i: 42, ch: 'Q', n: 'Terra arada', c: '#583921', pr: 4 },
  barro: { i: 43, ch: 'R', n: 'Barro', c: '#6a482c', pr: 4 },
  musgo: { i: 44, ch: 'S', n: 'Musgo', c: '#425b28', pr: 7 },
  folhas_outono: { i: 45, ch: 'T', n: 'Folhas de outono', c: '#7e642e', pr: 6 },
  petalas: { i: 46, ch: 'U', n: 'Grama com pétalas', c: '#556d3a', pr: 6 },
  palha: { i: 47, ch: 'V', n: 'Palha', c: '#bd954b', pr: 5 },
  grama_roxa: { i: 48, ch: 'W', n: 'Grama roxa', c: '#5c417a', pr: 7 },
  grama_azul: { i: 49, ch: 'X', n: 'Grama azul', c: '#316166', pr: 7 },
  madeira_clara: { i: 50, ch: 'Y', n: 'Assoalho claro', c: '#b28650', hard: 1 },
  madeira_cinza: { i: 51, ch: 'Z', n: 'Assoalho cinza', c: '#766959', hard: 1 },
  tapete_azul: { i: 52, ch: '2', n: 'Tapete azul', c: '#385086', hard: 1 },
  tapete_verde: { i: 53, ch: '3', n: 'Tapete verde', c: '#3a6d45', hard: 1 },
  tapete_roxo: { i: 54, ch: '4', n: 'Tapete roxo', c: '#603a7b', hard: 1 },
  ladrilho_ouro: { i: 55, ch: '5', n: 'Ladrilho dourado', c: '#bf8a32', hard: 1 },
};
const FLOOR_BY_CH = {};
for (const k in FLOORS) {
  FLOORS[k].id = k;
  FLOOR_BY_CH[FLOORS[k].ch] = FLOORS[k];
}

export { FLOORS, FLOOR_BY_CH };
