/* =====================================================================
   O LABIRINTO VIVO (v152) — o terreno. Tudo que não muda (áreas, clareiras,
   fogueiras, estátuas, enfeites) sai daqui, igual no servidor e no jogo.
   As paredes mudam a cada noite e só o servidor conhece o labirinto inteiro.
   Medidas em quadros. Cada casa tem 2 × 2 quadros livres e paredes de 1.
   ===================================================================== */
export const LB = {
  CX: 19,
  CY: 15,
  P: 3, // de uma casa até a outra
  W: 58,
  H: 46,
};
/* clareiras: x, y da primeira casa, largura, altura */
export const SALAS_LB = {
  centro: [8, 6, 3, 3],
  entrada: [8, 13, 3, 2],
  jardim: [1, 6, 2, 2],
  ruinas: [16, 6, 2, 2],
  raizes: [9, 1, 2, 2],
  f0: [4, 2, 2, 2],
  f1: [13, 2, 2, 2],
  f2: [4, 11, 2, 2],
  f3: [13, 11, 2, 2],
};
export const meioSala = k => {
  const [x, y, w, h] = SALAS_LB[k];
  return { x: x * 3 + (w * 3 + 1) / 2, y: y * 3 + (h * 3 + 1) / 2 };
};
export const CENTRO = meioSala('centro');
export const ENTRADA = { x: meioSala('entrada').x, y: meioSala('entrada').y + 0.6 };
export const FOGOS = ['f0', 'f1', 'f2', 'f3'].map(meioSala);
/* os três selos: onde nascem e o desafio que guarda cada um */
export const SELOS_LB = [
  { k: 'jardim', n: 'Selo do Jardim', d: 'Vença o Guardião do Jardim', c: '#ffb060' },
  { k: 'ruinas', n: 'Selo das Ruínas', d: 'Repita a ordem das estátuas', c: '#6ad0ff' },
  { k: 'raizes', n: 'Selo das Raízes', d: 'Fique no círculo de pedras', c: '#c48aff' },
].map(s => ({ ...s, ...meioSala(s.k) }));
/* as quatro estátuas ficam nos cantos da clareira das ruínas; a pedra que mostra a ordem, no meio */
export const ESTATUAS = [
  [-1.7, -1.3],
  [1.7, -1.3],
  [-1.7, 1.9],
  [1.7, 1.9],
].map(([a, b]) => ({ x: SELOS_LB[1].x + a, y: SELOS_LB[1].y + b }));
export const AREAS = {
  entrada: 'Portão das Heras',
  jardim: 'Jardim Murcho',
  ruinas: 'Ruínas Afundadas',
  raizes: 'Raízes Negras',
  centro: 'Coração do Labirinto',
};
const dentroSala = (cx, cy, k) => {
  const [x, y, w, h] = SALAS_LB[k];
  return cx >= x && cy >= y && cx < x + w && cy < y + h;
};
export const salaDaCasa = (cx, cy) => {
  for (const k in SALAS_LB) if (dentroSala(cx, cy, k)) return k;
  return '';
};
/* a área de um ponto (em quadros) */
export function areaDe(x, y) {
  const a = x / LB.W - 0.5,
    b = y / LB.H - 0.5;
  if (Math.abs(a) < 0.085 && Math.abs(b) < 0.107) return 'centro';
  if (Math.abs(b) >= Math.abs(a)) return b < 0 ? 'raizes' : 'entrada';
  return a < 0 ? 'jardim' : 'ruinas';
}
export const casaDe = (x, y) =>
  Math.max(0, Math.min(LB.CX - 1, Math.floor(x / 3))) + Math.max(0, Math.min(LB.CY - 1, Math.floor(y / 3))) * LB.CX;
export const meioCasa = i => ({ x: (i % LB.CX) * 3 + 2, y: Math.floor(i / LB.CX) * 3 + 2 });

/* número sempre igual para o mesmo lugar */
export const fixo = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/* armadilhas do chão: espinhos no jardim, água nas ruínas. Lugar fixo: dá para aprender */
export const ESPINHOS = [],
  AGUAS = [];
for (let i = 0; i < LB.CX * LB.CY; i++) {
  const cx = i % LB.CX,
    cy = Math.floor(i / LB.CX),
    m = meioCasa(i),
    r = fixo(cx, cy, 5);
  if (salaDaCasa(cx, cy) || (Math.abs(cx - 9) < 3 && Math.abs(cy - 7) < 3)) continue;
  const a = areaDe(m.x, m.y);
  if (a === 'jardim' && r < 0.4) ESPINHOS.push(i);
  if (a === 'ruinas' && r < 0.42) AGUAS.push(i);
}
export const ESP = { ciclo: 3400, avisa: 700, dura: 900 };
/* 0 = guardado, 1 = tremendo, 2 = para fora. t = tempo da partida */
export function espinho(i, t) {
  const f = (t + fixo(i, 3) * ESP.ciclo) % ESP.ciclo;
  return f < ESP.dura ? 2 : f > ESP.ciclo - ESP.avisa ? 1 : 0;
}
/* quadros que nunca são parede dentro das clareiras (o miolo delas é aberto) */
export function abertoSempre(x, y) {
  for (const k in SALAS_LB) {
    const [a, b, w, h] = SALAS_LB[k];
    if (x > a * 3 && y > b * 3 && x < (a + w) * 3 && y < (b + h) * 3) return true;
  }
  return false;
}
/* pinos: cantos das casas, sempre de pé */
export const pino = (x, y) => x % 3 === 0 && y % 3 === 0 && !abertoSempre(x, y);
/* a casa i liga para: 1 direita, 2 baixo, 4 esquerda, 8 cima */
export const LADOS = [
  [1, 1, 0],
  [2, 0, 1],
  [4, -1, 0],
  [8, 0, -1],
];
/* os dois quadros do vão entre a casa e a vizinha do lado dado */
export function vao(i, lado) {
  const x = (i % LB.CX) * 3,
    y = Math.floor(i / LB.CX) * 3;
  if (lado === 1)
    return [
      [x + 3, y + 1],
      [x + 3, y + 2],
    ];
  if (lado === 4)
    return [
      [x, y + 1],
      [x, y + 2],
    ];
  if (lado === 2)
    return [
      [x + 1, y + 3],
      [x + 2, y + 3],
    ];
  return [
    [x + 1, y],
    [x + 2, y],
  ];
}
