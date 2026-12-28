import './torre.js'; // ordem de carga
import { lojaTira, lojaConfere } from './torre.js';
/* =====================================================================
   EVENTOS (v68) — números e horários usados pelo jogo e pelo servidor
   De hora em hora (hora de Brasília) começa um evento rápido, sempre na
   Praça da Fogueira, em Valdória. Às 12h, 19h e 21h vem um evento grande.
   Prêmio: fichas e Selos do Festival (loja só de visuais) e títulos.
   ===================================================================== */
const EV_CIDADE = 'nevalia',
  EV_PRACA = [121, 104];
const EV_TIPOS = {
  // meta = pontos para o prêmio cheio · max/ritmo = teto aceito pelo servidor
  chuva: {
    n: 'Chuva de Meteoros',
    i: 'falling-star',
    dur: 240,
    meta: 55,
    max: 500,
    ritmo: 6,
    c: '#ffb35a',
    d: 'Meteoros caem na praça. Pegue os cristais que ficam no chão e fuja do impacto: ele tira pontos.',
    p: 'Cristal azul vale 1, dourado 3 e arco-íris 5.',
  },
  ladrao: {
    n: 'Caça ao Ladrão',
    i: 'goblin',
    dur: 240,
    meta: 14,
    max: 200,
    ritmo: 3,
    c: '#ff8a8a',
    d: 'Três ladrões correm pela vila com o saco cheio. Encoste neles para recuperar o que levaram.',
    p: 'Ladrão comum vale 1. O ladrão dourado é mais rápido e vale 3.',
  },
  quiz: {
    n: 'Quiz do Bardo',
    i: 'scroll-unfurled',
    dur: 246,
    meta: 130,
    max: 240,
    ritmo: 20,
    c: '#c8a8ff',
    d: 'O bardo faz 12 perguntas para todo mundo ao mesmo tempo.',
    p: 'Acertar vale 10 pontos, mais até 10 pela rapidez.',
  },
  corrida: {
    n: 'Corrida pela Cidade',
    i: 'sprint',
    dur: 240,
    meta: 170,
    max: 420,
    ritmo: 60,
    c: '#8affc0',
    d: 'Passe pelas 14 bandeiras na ordem. Uma seta mostra sempre a próxima.',
    p: 'Cada bandeira vale 10. Quem termina ganha 1 ponto por segundo que sobrou.',
  },
  pesca: {
    n: 'Pesca Maluca',
    i: 'fishing-pole',
    dur: 240,
    meta: 60,
    max: 500,
    ritmo: 6,
    c: '#7fd3ff',
    d: 'Os peixes enlouqueceram! Pesque no Lago do Norte, ao lado da praça. Eles mordem na hora.',
    p: 'Quanto mais raro o peixe maluco, mais pontos.',
  },
};
const EV_ORDEM = ['chuva', 'ladrao', 'quiz', 'corrida', 'pesca'],
  EV_GRANDES = { 12: 'invasao', 19: 'chefe', 21: 'invasao' };
const EV_GN = {
  invasao: [
    'Invasão da cidade',
    'Monstros atacam uma das três cidades em ondas, uma de cada vez. Defendam a praça juntos.',
    'crossed-swords',
    '#ff6a6a',
  ],
  chefe: [
    'Chefe da cidade',
    'Um chefe gigante aparece em Valdória. A vida dele é uma só para o servidor inteiro.',
    'skull-crossed-bones',
    '#ff9be0',
  ],
};
/* evento da hora t (ms). k = tipo; g = 1 quando é grande */
function evHora(t) {
  const H = Math.floor((t - 3 * 36e5) / 36e5),
    h = ((H % 24) + 24) % 24,
    ini = H * 36e5 + 3 * 36e5;
  if (EV_GRANDES[h]) return { id: 'g' + H, k: EV_GRANDES[h], g: 1, h, ini, fim: ini + 9 * 60e3 };
  const k = EV_ORDEM[((H % 5) + 5) % 5];
  return { id: 'e' + H, k, g: 0, h, ini, fim: ini + EV_TIPOS[k].dur * 1000 };
}
/* prêmio: depende dos pontos e, com 3 pessoas ou mais, também da colocação */
function evPremio(k, p, pos, n) {
  const q = Math.min(1, p / EV_TIPOS[k].meta),
    b = n >= 3 && pos <= 3 ? [3, 2, 1][pos - 1] : 0;
  return p > 0 ? { s: 1 + Math.floor(q * 2) + b, f: 10 + Math.floor(q * 30) + b * 5 } : { s: 0, f: 0 };
}
const EV_GRANDE_P = { s: 4, f: 0 }; // selos de quem ajuda na invasão ou no chefe
/* v72: um evento dá de 1 a 6 selos (antes, de 3 a 18) e a loja ficou maior e mais cara */
/* v152: preços 15% maiores e doze peças novas, duas de cada tipo. p0 = quanto custava antes: quem já tinha comprado pagou
   aquilo, e o saldo de selos dele não muda. w = prêmio de quem venceu tantas vezes (não se compra) */
const EV_LOJA = [
  { id: 'r_confete', k: 'cos', n: 'Rastro de Confete', p: 70, p0: 60, d: 'Papel picado a cada passo.' },
  { id: 'ch_bolo', k: 'cos', n: 'Bolo de Festa', p: 115, p0: 100, d: 'Com três velinhas acesas.' },
  { id: 'r_lanternas', k: 'cos', n: 'Rastro de Lanternas', p: 185, p0: 160, d: 'Luzes quentes que sobem devagar.' },
  { id: 'ch_bobo', k: 'cos', n: 'Chapéu do Bobo', p: 255, p0: 220, d: 'Três pontas e três guizos.' },
  {
    id: 'sk_abobora',
    k: 'skin',
    sk: 'abobora',
    n: 'Abóbora Travessa',
    p: 345,
    p0: 300,
    d: 'Visual de pet: abóbora de chapéu que flutua.',
  },
  {
    id: 'aura_festa',
    k: 'cos',
    n: 'Aura do Festival',
    p: 400,
    p0: 350,
    d: 'Luzes de todas as cores em volta do herói.',
  },
  { id: 'r_serpentina', k: 'cos', n: 'Rastro de Serpentina', p: 485, p0: 420, d: 'Fitas de Carnaval pelo caminho.' },
  {
    id: 'traje',
    k: 'of',
    pre: 'fes_',
    n: 'Traje do Festival',
    p: 690,
    p0: 600,
    d: 'Um desenho para cada classe. Você recebe o da sua.',
  },
  {
    id: 'sk_neve',
    k: 'skin',
    sk: 'neve',
    n: 'Boneco de Neve',
    p: 575,
    p0: 500,
    d: 'Visual de pet: boneco de neve de gorro e cachecol.',
  },
  { id: 'aura_doce', k: 'cos', n: 'Aura de Algodão-Doce', p: 860, p0: 750, d: 'Nuvem rosa e azul.' },
  { id: 'asa_festa', k: 'cos', n: 'Asas Arco-Íris', p: 1090, p0: 950, d: 'Mudam de cor sem parar.' },
  {
    id: 'traje_bai',
    k: 'of',
    pre: 'bai_',
    n: 'Traje do Baile de Inverno',
    p: 1495,
    p0: 1300,
    d: 'Branco, azul e um floco de gelo nas costas.',
  },
  { id: 'aura_fogos', k: 'cos', n: 'Aura dos Fogos', p: 1840, p0: 1600, d: 'Fogos de artifício em volta do herói.' },
  { id: 'asa_pavao', k: 'cos', n: 'Asas de Pavão', p: 2415, p0: 2100, d: 'Um leque de penas com olhos azuis.' },
  {
    id: 'traje_car',
    k: 'of',
    pre: 'car_',
    n: 'Traje de Carnaval',
    p: 3220,
    p0: 2800,
    d: 'Leque de plumas. Um desenho para cada classe.',
  },
  {
    id: 'asa_lanterna',
    k: 'cos',
    n: 'Asas de Lanternas',
    p: 4140,
    p0: 3600,
    d: 'Galhos cheios de lanternas de papel. O item mais raro da festa.',
  },
  /* v152 */
  { id: 'r_vagalumes', k: 'cos', n: 'Rastro de Vaga-lumes', p: 280, d: 'Pontos de luz que acordam onde você pisa.' },
  { id: 'r_margaridas', k: 'cos', n: 'Rastro de Margaridas', p: 520, d: 'Nasce uma flor em cada passo.' },
  { id: 'ch_pipoca', k: 'cos', n: 'Balde de Pipoca', p: 320, d: 'Ainda está estourando.' },
  { id: 'ch_galhos', k: 'cos', n: 'Coroa de Galhos', p: 450, d: 'Galhos trançados, folhas e uma flor.' },
  { id: 'aura_vagalumes', k: 'cos', n: 'Aura dos Vaga-lumes', p: 1100, d: 'Folhas em roda e luzes que sobem.' },
  { id: 'aura_musica', k: 'cos', n: 'Aura da Serenata', p: 1500, d: 'Notas musicais dançando em volta do herói.' },
  { id: 'asa_pipas', k: 'cos', n: 'Asas de Pipas', p: 2600, d: 'Papel de seda, varetas e rabiola.' },
  { id: 'asa_galhos', k: 'cos', n: 'Asas de Heras', p: 3400, d: 'Galhos vivos, cheios de folhas e flores.' },
  {
    id: 'traje_flo',
    k: 'of',
    pre: 'flo_',
    n: 'Traje da Floresta Viva',
    p: 2300,
    d: 'Folhas, musgo e uma coroa de galhos nas costas.',
  },
  {
    id: 'traje_lua',
    k: 'of',
    pre: 'lua_',
    n: 'Traje do Luar',
    p: 3600,
    d: 'Azul da noite e uma lua de prata nas costas.',
  },
  {
    id: 'sk_balao',
    k: 'skin',
    sk: 'balao',
    n: 'Balão Viajante',
    p: 750,
    d: 'Visual de pet: um balão com um ratinho no cesto.',
  },
  {
    id: 'sk_cogumelo',
    k: 'skin',
    sk: 'cogumelo',
    n: 'Cogumelo Lanterneiro',
    p: 950,
    d: 'Visual de pet: um cogumelo que carrega a própria luz.',
  },
  {
    id: 'aura_labirinto',
    k: 'cos',
    n: 'Aura do Labirinto',
    p: 0,
    w: ['lab', 5],
    d: 'Prêmio de quem escapou 5 vezes do Labirinto Vivo.',
  },
];
/* CONSUMÍVEIS: os pergaminhos e elixires do Edrin, pagos em selos. Quem cobra é o servidor (rota /api/festa).
   O tempo soma quando ainda há efeito, até EV_USO_MAX minutos */
const EV_USO = [
  { id: 'saber', n: 'Pergaminho do Saber', b: { xp: 20 }, min: 30, i: 'scroll-unfurled', p: 12 },
  { id: 'fortuna', n: 'Pergaminho da Fortuna', b: { gold: 20 }, min: 30, i: 'scroll-unfurled', p: 12 },
  { id: 'sorte', n: 'Pergaminho da Sorte', b: { mf: 30 }, min: 30, i: 'elixir_sorte', p: 20 },
  { id: 'furia', n: 'Elixir da Fúria', b: { atk: 10 }, min: 20, i: 'elixir_furia', p: 15 },
  { id: 'pedra', n: 'Elixir de Pedra', b: { def: 10, hp: 10 }, min: 20, i: 'elixir_glacial', p: 15 },
];
const EV_USO_MAX = 180;
/* selos gastos: o que foi pago por cada visual e os consumíveis */
const evPago = (q, v) => (v > 1 ? v : v ? (q.p0 ?? q.p) : 0);
const evGasto = f => EV_LOJA.reduce((a, q) => a + evPago(q, (f.loja || {})[q.id]), 0) + (+f.g || 0);
/* títulos: [nome, cor, campo ('n' = eventos jogados, ou o tipo = vitórias), quantos] */
const EV_TITS = [
  ['Festeiro', '#ffd45a', 'n', 10],
  ['Alma da Festa', '#ff9ad8', 'n', 50],
  ['Lenda das Festas', '#ffef9a', 'n', 200],
  ['Apanhador de Estrelas', '#ffb35a', 'chuva', 3],
  ['Terror dos Ladrões', '#ff8a8a', 'ladrao', 3],
  ['Sabe-Tudo', '#c8a8ff', 'quiz', 3],
  ['Pé de Vento', '#8affc0', 'corrida', 3],
  ['Rei da Pescaria', '#7fd3ff', 'pesca', 3],
  ['Sobrevivente', '#9fe870', 'sobre', 1],
  ['Último de Pé', '#ffcf5a', 'sobre', 5],
  ['Senhor da Arena', '#ff7a5a', 'sobre', 20],
  ['Faro Fino', '#8ad8ff', 'trg', 3],
  ['Olho de Coruja', '#ffe08a', 'trg', 15],
  ['Duas Caras', '#ff6a8a', 'trt', 1],
  ['Mestre da Mentira', '#c45cff', 'trt', 7],
  ['Achou a Saída', '#a8e06a', 'lab', 1],
  ['Guia do Labirinto', '#6ad0a8', 'lab', 10],
  ['Senhor do Labirinto', '#ffd98a', 'lab', 30],
  ['Vigia da Chama', '#ffb06a', 'mura', 1],
  ['Pedra Viva', '#c8d0e0', 'mura', 5],
  ['Guardião da Muralha', '#ff8a4a', 'mura', 15],
];
const evTem = (fe, q) => (q[2] === 'n' ? fe.n : (fe.w || {})[q[2]] || 0) >= q[3];
const TIT_EXTRA = EV_TITS.map(q => ({
  n: q[0],
  c: q[1],
  g: 'Eventos',
  d:
    q[2] === 'n'
      ? `Participe de ${q[3]} eventos`
      : q[2] === 'sobre'
        ? `Vença a Arena de sobrevivência ${q[3] > 1 ? q[3] + ' vezes' : '1 vez'}`
        : q[2] === 'trg'
          ? `Vença O Traidor com o grupo ${q[3]} vezes`
          : q[2] === 'trt'
            ? `Vença sendo o traidor ${q[3] > 1 ? q[3] + ' vezes' : '1 vez'}`
            : q[2] === 'lab'
              ? `Escape do Labirinto Vivo ${q[3] > 1 ? q[3] + ' vezes' : '1 vez'}`
              : q[2] === 'mura'
                ? `Vença as 10 ondas de A Muralha ${q[3] > 1 ? q[3] + ' vezes' : '1 vez'}`
                : `Fique em 1º em ${EV_TIPOS[q[2]].n} ${q[3]} vezes`,
}));
/* fe = o que o servidor já deu a este personagem: { s: selos, n: eventos, w: { tipo: vitórias } }; fg = selos gastos em consumíveis */
function eventosConfere(c, fe, ant, fg) {
  fe = fe || { s: 0, n: 0, w: {} };
  const T = c.fest && typeof c.fest === 'object' ? c.fest : null,
    g = Math.max(0, +fg || 0),
    L = lojaConfere(
      EV_LOJA,
      T,
      ant && ant.fest,
      (+fe.s || 0) - g,
      q => !q.w || ((fe.w || {})[q.w[0]] || 0) >= q.w[1],
      evPago,
    );
  if (T || fe.n) c.fest = { s: +fe.s || 0, n: +fe.n || 0, w: fe.w || {}, loja: L, ...(g ? { g } : {}) };
  lojaTira(EV_LOJA, L, c);
  const mt = n => {
    const q = EV_TITS.find(z => z[0] === n);
    return q && !evTem(fe, q);
  };
  if (Array.isArray(c.tits)) c.tits = c.tits.filter(n => !mt(n));
  if (c.look && mt(c.look.tt)) c.look.tt = '';
}

export {
  TIT_EXTRA,
  EV_LOJA,
  EV_USO,
  EV_USO_MAX,
  evGasto,
  EV_TIPOS,
  EV_TITS,
  EV_ORDEM,
  evHora,
  EV_GN,
  evPremio,
  evTem,
  EV_PRACA,
  EV_CIDADE,
};
