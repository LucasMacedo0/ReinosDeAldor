/* =====================================================================
   O CASTELO DO TRAIDOR (v145) — salas, corredores, portas, móveis e os
   lugares das tarefas. O servidor usa os quadros bloqueados; o jogo usa a
   mesma lista para desenhar. É sempre o mesmo castelo: dá para aprender os
   caminhos. Medidas em quadros.
   ===================================================================== */
export const CAS = { W: 64, H: 47 };

/* id, nome, x0, y0, x1, y1 (quadros de chão, inclusive), piso, tapete */
export const SALAS = [
  { id: 'biblioteca', n: 'Biblioteca', r: [3, 4, 18, 13], piso: 'madeira_escura', tap: ['tapete_verde', 7, 7, 15, 11] },
  { id: 'trono', n: 'Sala do Trono', r: [24, 4, 39, 13], piso: 'marmore_preto', tap: ['tapete_real', 30, 5, 33, 13] },
  {
    id: 'observatorio',
    n: 'Observatório',
    r: [45, 4, 60, 13],
    piso: 'xadrez_azul',
    tap: ['tapete_azul', 49, 7, 56, 10],
  },
  { id: 'cozinha', n: 'Cozinha', r: [3, 19, 18, 28], piso: 'tijolo_cinza' },
  { id: 'salao', n: 'Grande Salão', r: [24, 19, 39, 28], piso: 'madeira', tap: ['tapete_real', 27, 22, 36, 26] },
  { id: 'jardim', n: 'Jardim Interno', r: [45, 19, 60, 28], piso: 'grama' },
  { id: 'masmorra', n: 'Masmorra', r: [3, 34, 18, 43], piso: 'pedra_musgo' },
  { id: 'capela', n: 'Capela', r: [24, 34, 39, 43], piso: 'laje_clara', tap: ['tapete_roxo', 30, 34, 33, 41] },
  { id: 'cripta', n: 'Cripta', r: [45, 34, 60, 43], piso: 'laje_escura' },
];
const CORREDORES = [
  [3, 15, 60, 17],
  [3, 30, 60, 32],
  [20, 4, 22, 43],
  [41, 4, 43, 43],
];
/* portas: x, y do primeiro quadro; v = porta em parede de pé (abre para os lados) */
export const PORTAS = [
  [10, 14],
  [31, 14],
  [52, 14],
  [19, 8, 1],
  [23, 8, 1],
  [40, 8, 1],
  [44, 8, 1],
  [10, 18],
  [31, 18],
  [52, 18],
  [19, 23, 1],
  [23, 23, 1],
  [40, 23, 1],
  [44, 23, 1],
  [10, 29],
  [31, 29],
  [52, 29],
  [10, 33],
  [31, 33],
  [52, 33],
  [19, 38, 1],
  [23, 38, 1],
  [40, 38, 1],
  [44, 38, 1],
].map(([x, y, v], id) => ({
  id,
  x,
  y,
  v: v || 0,
  q: v
    ? [
        [x, y],
        [x, y + 1],
      ]
    : [
        [x, y],
        [x + 1, y],
      ],
  cx: v ? x + 0.5 : x + 1,
  cy: v ? y + 1 : y + 0.5,
}));

/* espelhos: só o traidor atravessa. [sala, x, y de quem usa, para qual espelho] */
export const ESPELHOS = [
  { x: 18, y: 4, par: 1 },
  { x: 60, y: 34, par: 0 },
  { x: 18, y: 34, par: 3 },
  { x: 60, y: 4, par: 2 },
  { x: 13, y: 19, par: 5 },
  { x: 47, y: 19, par: 4 },
].map((e, id) => ({ ...e, id, ux: e.x + 0.5, uy: e.y + 1.5 }));

/* o sino da reunião e a mesa */
export const SINO = { x: 26.5, y: 21.6 };
export const MESA = { x: 32, y: 24.4 };

/* as cinco tarefas: onde fica cada selo */
export const SELOS = [
  { t: 'chave', n: 'O Baú do Rei', sala: 'trono', x: 32, y: 10.6 },
  { t: 'caldeirao', n: 'A Poção de Prata', sala: 'cozinha', x: 13.5, y: 25.4 },
  { t: 'velas', n: 'As Quatro Velas', sala: 'capela', x: 32, y: 39 },
  { t: 'altar', n: 'O Altar da Cripta', sala: 'cripta', x: 53, y: 39 },
  { t: 'runas', n: 'O Livro das Runas', sala: 'biblioteca', x: 11, y: 9.2 },
];
export const VELAS = [
  [25.5, 35.6],
  [38.5, 35.6],
  [25.5, 42.6],
  [38.5, 42.6],
];
/* onde a chave pode estar, e os três ingredientes */
export const CHAVES = [
  ['masmorra', 13.5, 39.5],
  ['jardim', 49.5, 25],
  ['observatorio', 57.5, 11.5],
  ['cripta', 50.5, 36.6],
];
export const INGREDIENTES = [
  { k: 'erva', n: 'Erva da lua', sala: 'jardim', x: 57.5, y: 25.6 },
  { k: 'osso', n: 'Osso antigo', sala: 'masmorra', x: 6.5, y: 39.6 },
  { k: 'cristal', n: 'Pó de cristal', sala: 'observatorio', x: 47.5, y: 9.6 },
];

/* móveis: [desenho, meio, linha da base, quadros de largura, de altura] (0 = enfeite) */
const MOVEIS = [
  /* biblioteca */
  ['x:estante_real', 5.5, 4, 4, 1],
  ['x:estante_real', 14, 4, 4, 1],
  ['x:en_livros_gigantes', 4.5, 11, 3, 1],
  ['x:pedestal_livro', 11, 7, 2, 1],
  ['x:es_globo', 16.5, 12, 2, 1],
  ['x:candelabro', 4, 7, 1, 1],
  ['x:candelabro', 17, 8, 1, 1],
  ['x:livros', 8, 12, 0, 0],
  ['x:livros', 14, 6, 0, 0],
  ['x:mesa_mapa', 6.2, 13, 0, 0],
  /* trono */
  ['x:trono_nevalia', 32, 5, 6, 1],
  ['x:coluna_salao', 27, 7, 1, 1],
  ['x:coluna_salao', 37, 7, 1, 1],
  ['x:coluna_salao', 27, 12, 1, 1],
  ['x:coluna_salao', 37, 12, 1, 1],
  ['x:armadura', 25, 4, 1, 1],
  ['x:armadura', 39, 4, 1, 1],
  ['x:braseiro_alto', 29, 8, 1, 1],
  ['x:braseiro_alto', 35, 8, 1, 1],
  ['chest21', 32, 8, 2, 1],
  /* observatório */
  ['x:altar_arcano', 53, 5, 5, 1],
  ['x:en_telescopio', 58, 7, 2, 1],
  ['x:coluna_arcana', 46, 5, 1, 1],
  ['x:es_lua', 58, 13, 2, 1],
  ['x:lz_orbe', 48, 12, 2, 1],
  ['x:cristal_azul', 54, 12, 2, 1],
  /* cozinha */
  ['x:fogao_real', 5.5, 20, 4, 1],
  ['x:en_forno_pao', 17, 20, 3, 1],
  ['x:balcao_cozinha', 6.5, 24, 4, 1],
  ['x:barris_pilha', 4.5, 28, 3, 1],
  ['x:sacos', 16.5, 28, 2, 1],
  ['x:caldeirao_verde', 13.5, 23, 2, 1],
  ['x:mesa_bancos', 8, 27, 3, 1],
  /* grande salão */
  ['x:mesa_banquete', 32, 24, 6, 1],
  ['x:sino', 26.5, 20, 2, 1],
  ['x:lareira_real', 36.8, 19, 5, 1],
  ['x:coluna_salao', 25, 27, 1, 1],
  ['x:coluna_salao', 39, 27, 1, 1],
  ['x:candelabro', 29, 28, 1, 1],
  ['x:candelabro', 35, 28, 1, 1],
  /* jardim */
  ['fountain', 53, 24, 5, 2],
  ['x:pl_topiaria_coelho', 50, 20, 1, 1],
  ['x:pl_topiaria_espiral', 56, 20, 1, 1],
  ['cherry0', 47, 28, 1, 1],
  ['x:ar_branca', 59.5, 28, 1, 1],
  ['x:pl_roseira', 59, 21, 2, 1],
  ['x:pl_canteiro_redondo', 47.5, 23, 2, 1],
  ['x:en_banco_ferro', 57, 28, 3, 1],
  ['x:pl_canteiro_azul', 50, 28, 0, 0],
  ['bush3', 59, 24, 0, 0],
  /* masmorra */
  ['x:grade_cela', 5, 37, 4, 1],
  ['x:grade_cela', 15.5, 37, 4, 1],
  ['x:jaula', 5, 43, 2, 1],
  ['x:en_armadura_quebrada', 14, 43, 3, 1],
  ['x:alavanca', 9.5, 40, 1, 1],
  ['x:esqueleto_sentado', 4.5, 35, 0, 0],
  ['x:esqueleto_sentado', 15, 35, 0, 0],
  ['bones', 11, 42, 0, 0],
  ['web', 3.8, 34, 0, 0],
  ['x:velas', 17.5, 41, 0, 0],
  /* capela */
  ['x:altar_sombrio', 32, 42, 3, 1],
  ['x:banco_longo', 27.6, 37, 4, 1],
  ['x:banco_longo', 36.6, 37, 4, 1],
  ['x:banco_longo', 27.6, 41, 4, 1],
  ['x:banco_longo', 36.6, 41, 4, 1],
  ['x:vitral', 27.5, 34, 0, 0],
  ['x:vitral', 36.5, 34, 0, 0],
  /* cripta */
  ['x:sarcofago', 47.5, 38, 4, 1],
  ['x:sarcofago', 58.5, 38, 3, 1],
  ['x:sarcofago', 47.5, 42, 4, 1],
  ['x:tumulo_arcano', 58, 42, 4, 1],
  ['x:estatua_sombria', 57, 35, 2, 1],
  ['x:lapide', 49.5, 34, 1, 1],
  ['x:gaiola_alma', 46, 35, 1, 1],
  ['x:velas', 51, 42, 0, 0],
  ['bones', 55, 36, 0, 0],
  ['web', 45.8, 34, 0, 0],
  /* corredores */
  ['x:armadura', 4, 15, 1, 1],
  ['x:armadura', 60, 15, 1, 1],
  ['x:armadura', 4, 30, 1, 1],
  ['x:armadura', 60, 30, 1, 1],
  ['x:tocha_chao', 7.5, 15, 0, 0],
  ['x:tocha_chao', 15, 15, 0, 0],
  ['x:tocha_chao', 27.5, 15, 0, 0],
  ['x:tocha_chao', 36.5, 15, 0, 0],
  ['x:tocha_chao', 48.5, 15, 0, 0],
  ['x:tocha_chao', 57, 15, 0, 0],
  ['x:tocha_chao', 7.5, 30, 0, 0],
  ['x:tocha_chao', 15, 30, 0, 0],
  ['x:tocha_chao', 27.5, 30, 0, 0],
  ['x:tocha_chao', 36.5, 30, 0, 0],
  ['x:tocha_chao', 48.5, 30, 0, 0],
  ['x:tocha_chao', 57, 30, 0, 0],
  ['potted0', 20.4, 4, 0, 0],
  ['potted0', 42.6, 4, 0, 0],
  ['x:vaso_lavanda', 20.5, 43, 0, 0],
  ['x:vaso_lavanda', 42.6, 43, 0, 0],
];

let PRONTO = null;
/* { O: peças, W, H, chao: 1 onde se anda, parede: Set, bloq: Set } — montado uma vez */
export function castelo() {
  if (PRONTO) return PRONTO;
  const { W, H } = CAS,
    chao = new Uint8Array(W * H),
    O = [];
  for (const [x0, y0, x1, y1] of [...SALAS.map(s => s.r), ...CORREDORES])
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) chao[x + y * W] = 1;
  for (const p of PORTAS) for (const [x, y] of p.q) chao[x + y * W] = 1;
  const parede = new Set();
  for (let i = 0; i < chao.length; i++) if (!chao[i]) parede.add(i);
  const bloq = new Set(parede),
    poe = (s, cx, y, w, h) => {
      const x0 = Math.round(cx - w / 2),
        o = { s, x: w ? x0 + w / 2 : cx, y: y + 1, w, h, x0, y0: y - h + 1 };
      O.push(o);
      for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) bloq.add(x0 + a + (o.y0 + b) * W);
    };
  for (const m of MOVEIS) poe(...m);
  for (const e of ESPELHOS) poe('x:espelho_magico', e.x + 0.5, e.y, 1, 1);
  return (PRONTO = { tema: 'castelo', modo: 'castelo', semente: 5, O, M: [], W, H, chao, parede, bloq });
}
export const salaDe = (x, y) => SALAS.find(s => x >= s.r[0] && x < s.r[2] + 1 && y >= s.r[1] && y < s.r[3] + 1) || null;
