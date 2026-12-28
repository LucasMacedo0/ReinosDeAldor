/* =====================================================================
   A MURALHA (v155) — o mapa, igual no servidor e no jogo. Medidas em quadros.
   Em cima, a mata e três caminhos: pântano, estrada e trilha das pedras.
   No meio, a muralha: dá para andar em cima dela e pular para fora, mas de
   fora só se volta pela porta do portão. Embaixo, o pátio com a Chama.
   ===================================================================== */
import { sorteio } from './cenarios.js';

export const MR = {
  W: 44,
  H: 33,
  MURO: 15, // primeira fileira da muralha
  PATIO: 18, // primeira fileira do pátio
  raio: 0.32,
  vel: 4.2,
  chama: { x: 22, y: 27 },
  oficina: { x: 7.5, y: 23.4 },
  enfermaria: { x: 36.5, y: 23.4 },
};
export const LADOS = [
  { n: 'Muro oeste', c: 'Pântano', x0: 1, x1: 13, x: 7.5 },
  { n: 'Portão', c: 'Estrada', x0: 16, x1: 27, x: 22 },
  { n: 'Muro leste', c: 'Trilha das pedras', x0: 30, x1: 42, x: 36.5 },
];
export const BALISTAS = [
  { x: 15, y: 16 },
  { x: 29, y: 16 },
];
/* escadas do pátio para cima da muralha. A do meio é a porta: passa direto para fora */
const ESCADAS = [7, 21, 22, 36],
  PORTA = [21, 22];
export const ladoDe = x => (x < 14.5 ? 0 : x < 28.5 ? 1 : 2);
export const noPantano = (x, y) => x < 14 && y >= 5 && y < 13;

/* pedras e árvores: fixas, para todo mundo aprender o mapa */
export function mrPecas() {
  const O = [],
    R = sorteio(4242),
    poe = (s, x0, y0, w, h) => O.push({ s, x: x0 + (w || 0) / 2, y: y0 + 1, w, h, x0, y0: y0 - h + 1 });
  /* as duas cristas de pedra entre os caminhos */
  for (const x of [14, 28])
    for (let y = 5; y < 13; y++)
      poe(['x:estalagmites', 'x:coluna_quebrada', 'x:arvore_morta', 'x:cristal_verde'][y % 4], x, y, 2, 1);
  for (const [s, x, y, w] of [
    ['x:arvore_morta', 3, 7, 1],
    ['x:cogumelo_gigante', 11, 6, 1],
    ['x:tronco_caido', 5, 10, 3],
    ['x:arvore_morta', 12, 10, 1],
    ['x:barris_pilha', 17, 8, 2],
    ['x:estatua_cavaleiro', 26, 6, 2],
    ['x:carroca_feno', 25, 11, 3],
    ['mboulder0', 31, 7, 3],
    ['rcluster0', 38, 9, 3],
    ['x:obelisco', 41, 6, 1],
    ['mboulder0', 34, 11, 3],
    /* pátio */
    ['x:suporte_armas', 3, 20, 2],
    ['x:barris_pilha', 12, 21, 2],
    ['crates0', 29, 21, 3],
    ['x:barraca_militar', 38, 27, 4],
    ['x:caixas_frutas', 3, 28, 3],
    ['x:lenha', 17, 29, 2],
    ['x:tonel', 25, 29, 2],
  ])
    poe(s, x, y, w, 1);
  /* a oficina e a enfermaria */
  poe('x:ferraria', 5, 21, 5, 1);
  poe('x:tenda_listrada', 34, 21, 5, 1);
  /* o fogo da Chama ocupa o meio do pátio */
  for (let i = 0; i < 46; i++) {
    const y = i < 26 ? 4 + R() * 9 : 19 + R() * 11,
      x = 2 + R() * 40;
    if (O.some(b => b.w && Math.abs(b.x - x) < 1.4 + b.w / 2 && Math.abs(b.y - y) < 1.4)) continue;
    if (Math.hypot(x - MR.chama.x, y - MR.chama.y) < 4) continue;
    const L =
      y > 18
        ? ['bush7', 'x:tocha_chao', 'bush3', 'x:lampiao_chao']
        : x < 14
          ? ['mushG', 'x:cogumelo_luz', 'x:pl_samambaia', 'bush6']
          : x < 28
            ? ['bones', 'bush7', 'x:corvo']
            : ['bones', 'bush4', 'mixed9'];
    O.push({ s: L[(R() * L.length) | 0], x, y, w: 0, h: 0, x0: 0, y0: 0 });
  }
  return O;
}
let BLOQ = null;
function bloq() {
  if (BLOQ) return BLOQ;
  BLOQ = new Set();
  for (const o of mrPecas())
    for (let x = 0; x < o.w; x++) for (let y = 0; y < o.h; y++) BLOQ.add(o.x0 + x + (o.y0 + y) * MR.W);
  for (const x of [21, 22]) BLOQ.add(x + 26 * MR.W);
  return BLOQ;
}
/* caiu = [0, 1, 0]: qual trecho da muralha está no chão (por ele passa todo mundo).
   Uma pessoa lá fora não sobe a muralha: "fora" diz se ela já está do lado de fora */
function solido(x, y, bicho, fora, caiu) {
  if (x < 1 || y < 1 || x >= MR.W - 1 || y >= MR.H - 2) return true;
  const tx = x | 0,
    ty = y | 0;
  if (ty >= MR.MURO && ty < MR.PATIO) {
    const torre = tx === 14 || tx === 15 || tx === 28 || tx === 29;
    if (!torre && caiu[ladoDe(tx + 0.5)]) return false;
    if (bicho) return true;
    if (PORTA.includes(tx)) return false;
    if (ty === MR.PATIO - 1) return !ESCADAS.includes(tx);
    return fora;
  }
  return bloq().has(tx + ty * MR.W);
}
/* cabe um corpo em (x, y)? deY = de onde ele vem */
export function mrCabe(x, y, bicho, deY, caiu) {
  const r = MR.raio,
    fora = deY < MR.MURO - r + 0.001;
  return !(
    solido(x - r, y - r, bicho, fora, caiu) ||
    solido(x + r, y - r, bicho, fora, caiu) ||
    solido(x - r, y + r, bicho, fora, caiu) ||
    solido(x + r, y + r, bicho, fora, caiu)
  );
}

/* caminho dos monstros: para cada quadro, quantos passos faltam até o pé da muralha (0 a 2) ou até a Chama (3).
   Feito uma vez só, porque o mapa é sempre o mesmo */
const CAMPO = [];
function campo(q) {
  if (CAMPO[q]) return CAMPO[q];
  const D = new Int16Array(MR.W * MR.H).fill(999),
    F = [],
    y0 = q === 3 ? MR.PATIO : 1,
    y1 = q === 3 ? MR.H - 3 : MR.MURO - 1,
    pode = (x, y) => x >= 1 && x < MR.W - 1 && y >= y0 && y <= y1 && !bloq().has(x + y * MR.W),
    poe = (x, y, d) => {
      if (!pode(x, y) || D[x + y * MR.W] <= d) return;
      D[x + y * MR.W] = d;
      F.push([x, y]);
    };
  if (q === 3)
    for (const [x, y] of [
      [21, 25],
      [22, 25],
      [21, 27],
      [22, 27],
      [20, 26],
      [23, 26],
    ])
      poe(x, y, 0);
  else for (let x = LADOS[q].x0 + 1; x < LADOS[q].x1; x++) poe(x, y1, 0);
  for (let i = 0; i < F.length; i++) {
    const [x, y] = F[i],
      d = D[x + y * MR.W] + 1;
    poe(x + 1, y, d);
    poe(x - 1, y, d);
    poe(x, y + 1, d);
    poe(x, y - 1, d);
  }
  return (CAMPO[q] = D);
}
/* o próximo quadro para quem está em (x, y); null = já chegou ou está fora do caminho */
export function mrPasso(q, x, y) {
  const D = campo(q),
    tx = x | 0,
    ty = y | 0;
  let m = D[tx + ty * MR.W] || 0,
    r = null;
  for (const [a, b] of [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
  ]) {
    const v = D[tx + a + (ty + b) * MR.W];
    if (v < m) {
      m = v;
      r = [tx + a + 0.5, ty + b + 0.5];
    }
  }
  return r;
}
