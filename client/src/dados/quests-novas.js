import './monstros.js'; // ordem de carga
/* =====================================================================
   DEZ QUESTS NOVAS DO SANTUÁRIO (v177) — plantas, perigos, desafios e
   chefes. O servidor lê este mesmo arquivo.
   Salas novas:
     paginas    pegar as páginas do símbolo pedido, uma por vez
     palco      ficar na luz do picadeiro, que troca de lugar
     segue      andar junto com a luz que passeia no escuro
     alavancas  segurar cada alavanca até o fim
     vagoes     limpar um vagão de cada vez
   ===================================================================== */
/* ex, ey = distância até o meio da sala; m = coluna a partir do meio (0 a 18), igual dos dois lados */
const oval = (x, y, a, b) => (x / a) ** 2 + (y / b) ** 2,
  roda = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r,
  em = (L, m, y) => L.some(([a, b]) => a === m && b === y),
  onda = (x, y, k, f) =>
    1 + k * Math.sin(Math.atan2(y * 1.9, x) * 5 + f) + k * 0.6 * Math.sin(Math.atan2(y * 1.9, x) * 9 - f);
const se = b => (b ? '.' : '#');
const PLANTA_NOVA = {
  /* biblioteca: corredores de estantes */
  q11: [
    (x, y, m) =>
      se(
        Math.abs(x) < 16 &&
          !(Math.abs(y) === 5 && ((m >= 4 && m <= 6) || (m >= 9 && m <= 12))) &&
          !(y === 0 && m >= 6 && m <= 9),
      ),
    (x, y, m) =>
      se(
        Math.abs(x) < 16.5 &&
          !(Math.abs(x) > 13 && Math.abs(y) > 6) &&
          !((m === 6 || m === 11) && Math.abs(y) >= 2 && Math.abs(y) <= 5),
      ),
  ],
  /* circo: picadeiro e as três pistas */
  q12: [
    (x, y, m) =>
      se(
        oval(x, y, 16.6, 9.4) < 1 &&
          !em(
            [
              [6, 5],
              [6, -5],
              [12, 0],
            ],
            m,
            y,
          ),
      ),
    (x, y, m) =>
      se(
        (roda(x, y, 0, 0, 9) || roda(Math.abs(x), y, 11.4, 0, 5.6)) &&
          !em(
            [
              [11, 0],
              [5, 6],
              [5, -6],
            ],
            m,
            y,
          ),
      ),
  ],
  /* mina: galeria torta e o cruzamento dos trilhos */
  q13: [
    (x, y, m) =>
      se(
        oval(x, y, 16.8, 9) < onda(x, y, 0.09, 4) &&
          !em(
            [
              [7, 3],
              [7, -3],
              [12, 2],
              [12, -3],
            ],
            m,
            y,
          ),
      ),
    (x, y, m) =>
      se(
        Math.abs(x) < 16 &&
          !(m >= 5 && m <= 7 && Math.abs(y) >= 3 && Math.abs(y) <= 5) &&
          !(m >= 11 && m <= 13 && Math.abs(y) >= 3 && Math.abs(y) <= 5) &&
          !(Math.abs(x) > 14 && Math.abs(y) > 6),
      ),
  ],
  /* recife: bancos de coral com poças fundas */
  q14: [
    (x, y, m) =>
      oval(x, y, 16.6, 9) >= onda(x, y, 0.1, 1.5)
        ? '#'
        : roda(Math.abs(x), y, 10.5, -2.5, 1.7)
          ? '~'
          : em(
                [
                  [6, 4],
                  [13, 3],
                  [5, -5],
                ],
                m,
                y,
              )
            ? '#'
            : '.',
    (x, y, m) =>
      oval(x, y, 16.2, 9.2) >= onda(x, y, 0.13, 3.4)
        ? '#'
        : roda(Math.abs(x), y, 7.5, 0, 1.7)
          ? '~'
          : em(
                [
                  [11, 4],
                  [11, -4],
                  [4, 6],
                ],
                m,
                y,
              )
            ? '#'
            : '.',
  ],
  /* cemitério dos gigantes: ilhas de terra ligadas por ossos, e o círculo dos túmulos */
  q15: [
    (x, y, m) =>
      se(
        (roda(x, y, 0, 0, 7.8) ||
          roda(Math.abs(x), Math.abs(y), 11.6, 4.8, 4.1) ||
          (Math.abs(x) < 12 && Math.abs(Math.abs(y) - 4) <= 1) ||
          (Math.abs(Math.abs(x) - 11.5) < 1.6 && Math.abs(y) < 5)) &&
          !em(
            [
              [11, 5],
              [11, -5],
            ],
            m,
            y,
          ),
      ),
    (x, y, m) =>
      se(
        oval(x, y, 16.6, 9.2) < onda(x, y, 0.05, 2) &&
          !em(
            [
              [5, 5],
              [5, -5],
              [10, 4],
              [10, -4],
              [13, 0],
            ],
            m,
            y,
          ),
      ),
  ],
  /* floresta de cabeça para baixo: clareiras */
  q16: [
    (x, y, m) =>
      se(
        oval(x, y, 16.8, 9.2) < onda(x, y, 0.1, 0.6) &&
          !em(
            [
              [5, 4],
              [8, -4],
              [11, 3],
              [13, -2],
            ],
            m,
            y,
          ),
      ),
    (x, y, m) =>
      se(
        (roda(x, y, 0, 0, 7.6) || roda(Math.abs(x), y, 10.6, -2.6, 5) || roda(Math.abs(x), y, 9.4, 4, 4.4)) &&
          !em(
            [
              [10, -3],
              [9, 4],
              [4, 5],
            ],
            m,
            y,
          ),
      ),
  ],
  /* cidade de vidro: quarteirões */
  q17: [
    (x, y, m) =>
      se(
        Math.abs(x) < 16 &&
          !(m >= 5 && m <= 8 && Math.abs(y) >= 3 && Math.abs(y) <= 5) &&
          !(m >= 12 && m <= 14 && Math.abs(y) >= 3 && Math.abs(y) <= 5),
      ),
    (x, y, m) =>
      se(
        Math.abs(x) + Math.abs(y) * 0.9 < 18.4 &&
          Math.abs(x) < 16 &&
          !(m >= 6 && m <= 9 && Math.abs(y) <= 1) &&
          !em(
            [
              [5, 5],
              [5, -5],
              [11, 4],
              [11, -4],
            ],
            m,
            y,
          ),
      ),
  ],
  /* trem: um vagão comprido e, depois, dois lado a lado */
  q18: [
    (x, y, m) => se((Math.abs(x) < 17 && Math.abs(y) <= 5 && !(m === 8 && Math.abs(y) >= 2)) || Math.abs(x) < 2),
    (x, y, m) =>
      se(
        (Math.abs(x) < 17 && Math.abs(y) >= 2 && Math.abs(y) <= 7 && !(m === 8 && Math.abs(Math.abs(y) - 4.5) > 1)) ||
          Math.abs(x) < 3,
      ),
  ],
  /* lua partida: pedaços soltos. Só se chega nos de fora pelos saltos */
  q19: [
    (x, y, m) =>
      se(
        (roda(x, y, 0, 0, 7.6) || roda(Math.abs(x), y, 12.6, -4.4, 3.9) || roda(Math.abs(x), y, 12.6, 4.6, 3.7)) &&
          !em(
            [
              [5, 4],
              [5, -4],
            ],
            m,
            y,
          ),
      ),
    (x, y, m) =>
      se(
        (oval(x, y, 7.4, 8.8) < 1 || roda(Math.abs(x), y, 12.8, 0, 4.7)) &&
          !em(
            [
              [4, 5],
              [4, -5],
            ],
            m,
            y,
          ),
      ),
  ],
  /* fim do mapa: a folha rasgada e a rosa dos ventos */
  q20: [
    (x, y, m) =>
      se(
        Math.abs(x) < 16.6 + 0.9 * Math.sin(y * 1.7) &&
          Math.abs(x) * 0.5 + Math.abs(y) < 14.4 &&
          !em(
            [
              [6, 4],
              [6, -4],
              [12, 2],
              [12, -2],
            ],
            m,
            y,
          ),
      ),
    (x, y, m) =>
      se(
        oval(x, y, 17, 9.4) < (0.6 + 0.4 * Math.abs(Math.cos(2 * Math.atan2(y * 1.8, x)))) ** 2 * 1.02 &&
          !em(
            [
              [8, 3],
              [8, -3],
            ],
            m,
            y,
          ),
      ),
  ],
};
/* saltos: pisou em uma ponta, cai na outra */
const PULOS = {
  q19: [
    [13, 60, 9, 59],
    [24, 60, 28, 59],
    [13, 66, 9, 67],
    [24, 66, 28, 67],
    [12, 43, 9, 43],
    [25, 43, 28, 43],
  ],
};
const PERIGO_NOVO = {
  q11: { t: 'f', q: 3, dur: 2400, cada: 12, n: 'As estantes vão cair!' },
  q12: { t: 'c', q: 5, r: 2.1, dur: 2000, cada: 10, n: 'Malabares caindo!' },
  q13: { t: 'carro', q: 3, dur: 2200, viva: 2600, cada: 10, n: 'Carrinhos nos trilhos: saia da frente!' },
  q14: { t: 'c', q: 6, r: 1.9, dur: 1900, cada: 9, n: 'As águas-vivas vão dar choque!' },
  q15: { t: 'parado', r: 1.7, dur: 1700, cada: 9, n: 'Mãos saindo da terra: ande!' },
  q16: { t: 'inverte', dur: 1500, viva: 5000, cada: 13, n: 'O mundo virou: seus passos estão trocados!' },
  q17: { t: 'parado', r: 1.4, dur: 1500, viva: 4500, cada: 6, n: 'O vidro está rachando onde você pisa!' },
  q18: { t: 'f', q: 0, h: 2, dur: 2300, cada: 9, n: 'Túnel: saia da linha do vento!' },
  q19: { t: 'c', q: 6, r: 2, dur: 2000, cada: 10, n: 'Pedaços da lua caindo!' },
  q20: {
    t: 'zonas',
    q: 3,
    dur: 3600,
    viva: 2400,
    cada: 13,
    n: 'O mapa está sendo apagado: vá para onde ainda tem desenho!',
  },
};
/* gr = de qual degrau sai o prêmio menor (0 a 9): as novas pagam como a antiga de nível parecido */
const QUESTS_NOVAS = {
  q11: {
    id: 'q11',
    n: 'Biblioteca Afogada',
    nv: 300,
    gr: 0,
    chefe: 'mudo',
    tema: 'gelo',
    forma: 0,
    tinta: '#2f6a78',
    sub: 'Silêncio é a única regra',
    etapas: [
      { t: 'paginas', n: 6, L: 8, k: ['esqueleto'], vivos: 3, f: 1, hp: 1.3 },
      { t: 'onda', n: 17, vivos: 5, k: ['esqueleto', 'zumbi'], hp: 1.5, f: 1, mv: ['linhas'], cada: 8 },
    ],
    premio: { cos: 'aura_paginas', gemas: [4, 3], txt: 'Aura das Páginas Soltas e 3 gemas Perfeitas' },
  },
  q12: {
    id: 'q12',
    n: 'Circo da Meia-Noite',
    nv: 2500,
    gr: 1,
    chefe: 'cordas',
    tema: 'natal',
    forma: 1,
    tinta: '#a8283c',
    sub: 'O último espetáculo não acaba',
    etapas: [
      { t: 'palco', s: 32, troca: 7, r: 3.2, k: ['duende_ladrao'], vivos: 3, f: 1, hp: 1.4 },
      {
        t: 'alvos',
        n: 6,
        alvo: 'boneco_maldito',
        nome: 'Marionete',
        hp: 6,
        k: ['duende_ladrao', 'boneco_maldito'],
        f: 1.05,
        vivos: 4,
      },
    ],
    premio: {
      tit: 'Estrela do Picadeiro',
      cos: 'r_circo',
      gemas: [4, 3],
      txt: 'Rastro do Picadeiro, título “Estrela do Picadeiro” e 3 gemas Perfeitas',
    },
  },
  q13: {
    id: 'q13',
    n: 'Mina do Coração de Ferro',
    nv: 7500,
    gr: 2,
    chefe: 'fornalha',
    tema: 'mina',
    forma: 2,
    tinta: '#b8622a',
    sub: 'A máquina ainda pede carvão',
    etapas: [
      { t: 'alavancas', n: 5, s: 4, k: ['mineiro_perdido'], vivos: 3, f: 1.05, hp: 1.6 },
      { t: 'onda', n: 18, vivos: 6, k: ['mineiro_perdido', 'golem'], hp: 1.7, f: 1.1, mv: ['faixas'], cada: 9 },
    ],
    premio: { cos: 'aura_fornalha', gemas: [4, 4], txt: 'Aura da Fornalha e 4 gemas Perfeitas' },
  },
  q14: {
    id: 'q14',
    n: 'Recife das Mil Luzes',
    nv: 25000,
    gr: 3,
    chefe: 'lumina',
    tema: 'pantano',
    forma: 0,
    tinta: '#3a6ad0',
    sub: 'Siga a luz, nunca o canto',
    etapas: [
      { t: 'segue', s: 34, r: 3, v: 2.4, dano: 0.05, k: ['lamia'], vivos: 2, f: 1.1, hp: 1.5 },
      { t: 'onda', n: 19, vivos: 6, k: ['lamia', 'lodo_vivo'], hp: 1.75, f: 1.12, mv: ['pocas'], cada: 8 },
    ],
    premio: { cos: 'aura_recife', gemas: [4, 5], txt: 'Aura do Recife e 5 gemas Perfeitas' },
  },
  q15: {
    id: 'q15',
    n: 'Cemitério dos Gigantes',
    nv: 75000,
    gr: 4,
    chefe: 'tita',
    tema: 'esgoto',
    forma: 1,
    tinta: '#6a8a5a',
    sub: 'Eles só estão deitados',
    etapas: [
      { t: 'placas', n: 6, vezes: 2, k: ['zumbi'], vivos: 3, mv: ['impacto'], cada: 6 },
      {
        t: 'alvos',
        n: 7,
        alvo: 'golem',
        nome: 'Osso Desperto',
        hp: 7,
        k: ['zumbi', 'esqueleto', 'conde'],
        f: 1.18,
        vivos: 4,
      },
    ],
    premio: {
      tit: 'Coveiro de Titãs',
      cos: 'aura_titas',
      gemas: [5, 1],
      txt: 'Aura dos Titãs, título “Coveiro de Titãs” e 1 gema Imperial',
    },
  },
  q16: {
    id: 'q16',
    n: 'Floresta de Cabeça para Baixo',
    nv: 500000,
    gr: 5,
    chefe: 'cervo',
    tema: 'floresta',
    forma: 2,
    tinta: '#a8582a',
    sub: 'As folhas caem para cima',
    etapas: [
      { t: 'sobrevive', s: 45, mv: ['linhas', 'impacto', 'pocas'], cada: 3.6, k: ['urso_raizes'], vivos: 3 },
      { t: 'onda', n: 21, vivos: 6, k: ['urso_raizes', 'lobo_sombrio'], hp: 1.85, f: 1.2, mv: ['cruz'], cada: 8 },
    ],
    premio: { cos: 'r_outono', gemas: [5, 1], txt: 'Rastro do Outono Virado e 1 gema Imperial' },
  },
  q17: {
    id: 'q17',
    n: 'Cidade de Vidro',
    nv: 5e6,
    gr: 6,
    chefe: 'vidraceiro',
    tema: 'cristal',
    forma: 0,
    tinta: '#5ab8d8',
    sub: 'Pise leve',
    etapas: [
      { t: 'paginas', n: 8, L: 9, k: ['golem_cristal'], vivos: 3, f: 1.2, hp: 1.8 },
      {
        t: 'sobrevive',
        s: 55,
        mv: ['linhas', 'cruz', 'xadrez'],
        cada: 2.8,
        k: ['golem_cristal', 'morcego_cristal'],
        vivos: 3,
      },
    ],
    premio: { cos: 'aura_vitral', gemas: [5, 2], txt: 'Aura do Vitral e 2 gemas Imperiais' },
  },
  q18: {
    id: 'q18',
    n: 'Trem dos Mortos',
    nv: 5e7,
    gr: 7,
    chefe: 'maquinista',
    tema: 'cripta',
    forma: 1,
    tinta: '#3a4a5a',
    sub: 'Só ida',
    etapas: [
      { t: 'vagoes', por: 6, k: ['cavaleiro_vazio', 'noiva_palida'], vivos: 4, hp: 1.9, f: 1.28 },
      {
        t: 'alavancas',
        n: 6,
        s: 5,
        k: ['cavaleiro_vazio', 'conde'],
        vivos: 4,
        f: 1.28,
        hp: 1.8,
        mv: ['linhas'],
        cada: 6,
      },
    ],
    premio: {
      tit: 'Passageiro Sem Volta',
      cos: 'r_trem',
      gemas: [6, 1],
      txt: 'Rastro do Último Trem, título “Passageiro Sem Volta” e 1 gema Mítica',
    },
  },
  q19: {
    id: 'q19',
    n: 'Lua Partida',
    nv: 5e8,
    gr: 8,
    chefe: 'dama',
    tema: 'abismo',
    forma: 2,
    tinta: '#6a8ad0',
    sub: 'A maré também sente falta dela',
    etapas: [
      {
        t: 'alvos',
        n: 8,
        alvo: 'elemental_gelo',
        nome: 'Caco de Lua',
        hp: 6.5,
        k: ['demonio_vazio', 'anjo_caido'],
        f: 1.32,
        vivos: 4,
      },
      {
        t: 'segue',
        s: 38,
        r: 2.6,
        v: 2.2,
        dano: 0.06,
        k: ['anjo_caido'],
        vivos: 3,
        f: 1.3,
        hp: 1.9,
        mv: ['meteoros'],
        cada: 7,
      },
    ],
    premio: {
      coss: ['asa_lua', 'aura_mareviva'],
      gemas: [6, 1],
      txt: 'Asas da Lua Partida, Aura da Maré Viva e 1 gema Mítica',
    },
  },
  q20: {
    id: 'q20',
    n: 'O Fim do Mapa',
    nv: 2e9,
    gr: 9,
    chefe: 'cartografo',
    tema: 'caverna',
    forma: 0,
    tinta: '#c8a860',
    sub: 'Daqui em diante, ninguém desenhou',
    etapas: [
      {
        t: 'paginas',
        n: 10,
        L: 10,
        k: ['dragao_rubro', 'draco_geada'],
        vivos: 4,
        f: 1.4,
        hp: 2.1,
        mv: ['linhas'],
        cada: 7,
      },
      {
        t: 'onda',
        n: 28,
        vivos: 7,
        k: ['dragao_rubro', 'draco_geada', 'dragao_musgo'],
        hp: 2.2,
        f: 1.42,
        mv: ['cruz', 'meteoros', 'xadrez'],
        cada: 5,
      },
    ],
    premio: {
      tit: 'Autor do Mapa',
      coss: ['asa_mapa', 'aura_mapa'],
      gemas: [6, 2],
      txt: 'Asas de Pergaminho, Aura da Rosa dos Ventos, título “Autor do Mapa” e 2 gemas Míticas',
    },
  },
};
const chefeNovo = (id, o) => ({
  art: `assets/chefes/${id}.webp?v=177`,
  mus: 'batalha_chefe',
  fases: 3,
  ...o,
});
const CHEFES_NOVOS = {
  mudo: chefeNovo('mudo', {
    n: 'O Bibliotecário Mudo',
    el: 'arcano',
    el2: 'agua',
    gl: 'estrela',
    cor: [110, 210, 255],
    d: 1.27,
    r: 0.98,
    seg: 206,
    fala: '...',
    g: [
      ['linhas', 'impacto', 'faixas'],
      ['linhas', 'cone', 'pocas'],
      ['linhas', 'faixas', 'meteoros', 'cone'],
    ],
    m: { cura: [2, 46], abrigo: [3, 44] },
    x: { cone: 2 },
    f: ['As estantes começam a tombar', 'Ele arrancou as próprias páginas!'],
    txt: {
      linhas: 'Páginas cortantes!',
      faixas: 'Estantes caindo!',
      cone: 'Tinta: saia da frente!',
      pocas: 'Tinta derramada no chão!',
      meteoros: 'Chuva de livros!',
      cura: 'ELE ESTÁ SE REESCREVENDO: BATA!',
      abrigo: 'SILÊNCIO TOTAL: vá para a luz!',
    },
  }),
  cordas: chefeNovo('cordas', {
    n: 'O Mestre das Cordas',
    el: 'vinganca',
    el2: 'luz',
    gl: 'estrela',
    cor: [255, 110, 160],
    d: 1.33,
    r: 0.95,
    seg: 222,
    fala: 'Respeitável público! O prato de hoje é você.',
    g: [
      ['impacto', 'marca', 'linhas'],
      ['xadrez', 'marca', 'giro'],
      ['xadrez', 'giro', 'linhas', 'meteoros'],
    ],
    m: { servos: [2, 42], puxa: [2, 44] },
    servo: { k: 'boneco_maldito', n: 4, nome: 'Marionete' },
    x: { giro: 3, giroV: 0.5 },
    f: ['As luzes do circo se apagam', 'Ele cortou as próprias cordas!'],
    txt: {
      linhas: 'Cordas esticadas!',
      marca: 'O holofote está em você: fique longe dos outros!',
      xadrez: 'O chão do picadeiro está abrindo!',
      giro: 'Roda de facas: ande junto!',
      meteoros: 'Malabares em chamas!',
      servos: 'CORTE AS MARIONETES!',
      puxa: 'ELE ESTÁ PUXANDO AS CORDAS: corra!',
    },
  }),
  fornalha: chefeNovo('fornalha', {
    n: 'A Fornalha Andante',
    el: 'fogo',
    el2: 'terra',
    gl: 'chama',
    cor: [255, 150, 60],
    d: 1.38,
    r: 0.92,
    seg: 235,
    fala: 'Mais carvão. Mais ferro. Mais você.',
    g: [
      ['impacto', 'cone', 'faixas'],
      ['cone', 'pocas', 'cruz'],
      ['anel', 'cone', 'faixas', 'pocas'],
    ],
    m: { servos: [2, 44], cura: [3, 46] },
    servo: { k: 'elemental_fogo', n: 4, nome: 'Brasa Viva' },
    x: { cone: 2, pocas: 11000 },
    f: ['A caldeira passou do limite', 'O ferro derreteu: fuja dos vazamentos!'],
    txt: {
      cone: 'Bafo da caldeira!',
      faixas: 'Trilhos em brasa: saia das faixas!',
      cruz: 'Picareta em cruz!',
      pocas: 'Ferro derretido no chão!',
      servos: 'APAGUE AS BRASAS!',
      cura: 'ELA ESTÁ COMENDO CARVÃO: BATA!',
    },
  }),
  lumina: chefeNovo('lumina', {
    n: 'Lumina, a Rainha Água-Viva',
    el: 'agua',
    el2: 'tempestade',
    gl: 'bolha',
    cor: [120, 200, 255],
    d: 1.45,
    r: 0.9,
    seg: 246,
    voa: 1,
    fala: 'Que luz bonita você tem. Posso ficar com ela?',
    g: [
      ['linhas', 'pocas', 'impacto'],
      ['onda', 'giro', 'pocas'],
      ['onda', 'giro', 'linhas', 'meteoros'],
    ],
    m: { abrigo: [1, 38], servos: [2, 42] },
    servo: { k: 'lodo_vivo', n: 4, nome: 'Filhote de Luz' },
    x: { giro: 4, giroV: 0.4, onda: 0.27 },
    f: ['O recife inteiro se apaga', 'Ela acendeu todos os tentáculos!'],
    txt: {
      linhas: 'Tentáculos elétricos!',
      pocas: 'Água eletrificada!',
      onda: 'Corrente forte: passe pela abertura!',
      giro: 'Tentáculos girando: ande junto!',
      meteoros: 'Bolhas de choque!',
      abrigo: 'ESCURIDÃO: corra para a luz!',
      servos: 'APAGUE OS FILHOTES!',
    },
  }),
  tita: chefeNovo('tita', {
    n: 'O Último Titã',
    el: 'terra',
    el2: 'selvagem',
    gl: 'pedra',
    cor: [140, 235, 160],
    d: 1.52,
    r: 0.94,
    seg: 260,
    fala: 'Vocês cavaram a minha cama.',
    g: [
      ['impacto', 'faixas', 'anel'],
      ['anel', 'cruz', 'impacto'],
      ['anel', 'faixas', 'meteoros', 'cruz'],
    ],
    m: { servos: [2, 42], abrigo: [2, 48] },
    servo: { k: 'esqueleto', n: 5, nome: 'Osso Solto' },
    f: ['Ele se apoia para levantar', 'O Titã ficou de pé!'],
    txt: {
      faixas: 'Mão aberta no chão: saia das faixas!',
      cruz: 'Costelas em cruz!',
      meteoros: 'Lápides caindo!',
      servos: 'QUEBRE OS OSSOS!',
      abrigo: 'ELE VAI BATER O PUNHO: vá para a luz!',
    },
  }),
  cervo: chefeNovo('cervo', {
    n: 'O Cervo Oco',
    el: 'selvagem',
    el2: 'espectral',
    gl: 'folha',
    cor: [170, 255, 180],
    d: 1.58,
    r: 0.88,
    seg: 272,
    fala: 'A floresta me esvaziou para ter onde morar.',
    g: [
      ['linhas', 'cone', 'pocas'],
      ['cruz', 'cone', 'marca'],
      ['cruz', 'linhas', 'onda', 'pocas'],
    ],
    m: { cura: [2, 44], puxa: [2, 42] },
    x: { cone: 3, pocas: 10000 },
    f: ['As raízes viraram galhos', 'A luz do peito dele se partiu!'],
    txt: {
      linhas: 'Galhadas em linha!',
      cone: 'Investida: saia da frente!',
      pocas: 'Folhas podres no chão!',
      cruz: 'Raízes em cruz!',
      marca: 'A lanterna escolheu você: fique longe dos outros!',
      onda: 'Vendaval de folhas: passe pela abertura!',
      cura: 'ELE ESTÁ BEBENDO A FLORESTA: BATA!',
      puxa: 'O OCO ESTÁ PUXANDO: corra!',
    },
  }),
  vidraceiro: chefeNovo('vidraceiro', {
    n: 'O Vidraceiro',
    el: 'precisao',
    el2: 'fogo',
    gl: 'estrela',
    cor: [150, 230, 245],
    d: 1.63,
    r: 0.84,
    seg: 285,
    fala: 'Fique parado. Vou te soprar em forma de vaso.',
    g: [
      ['linhas', 'xadrez', 'cone'],
      ['xadrez', 'giro', 'linhas'],
      ['xadrez', 'giro', 'meteoros', 'cruz'],
    ],
    m: { servos: [1, 38], cura: [3, 44] },
    servo: { k: 'golem_cristal', n: 4, nome: 'Vaso Vivo' },
    x: { giro: 3, giroV: 0.52 },
    f: ['O vidro começa a derreter', 'A cidade inteira está estilhaçando!'],
    txt: {
      linhas: 'Cacos em linha!',
      xadrez: 'As lajes de vidro estão quebrando!',
      cone: 'Sopro incandescente!',
      giro: 'Vidro girando: ande junto!',
      meteoros: 'Chuva de cacos!',
      cruz: 'Corte de diamante!',
      servos: 'QUEBRE OS VASOS!',
      cura: 'ELE ESTÁ SE REMENDANDO: BATA!',
    },
  }),
  maquinista: chefeNovo('maquinista', {
    n: 'O Maquinista',
    el: 'espectral',
    el2: 'fogo',
    gl: 'caveira',
    cor: [150, 255, 190],
    d: 1.7,
    r: 0.8,
    seg: 298,
    fala: 'Bilhete, por favor. Serve a alma.',
    g: [
      ['faixas', 'impacto', 'linhas'],
      ['faixas', 'onda', 'marca'],
      ['faixas', 'onda', 'cruz', 'meteoros'],
    ],
    m: { puxa: [2, 40], servos: [2, 44], abrigo: [3, 42] },
    servo: { k: 'cavaleiro_vazio', n: 4, nome: 'Passageiro' },
    x: { onda: 0.25 },
    f: ['O trem acelera', 'Os freios se soltaram!'],
    txt: {
      faixas: 'O trem vai passar: saia dos trilhos!',
      linhas: 'Trilhos cruzados!',
      onda: 'Apito: passe pela abertura!',
      marca: 'O seu bilhete foi carimbado: fique longe dos outros!',
      cruz: 'Cruzamento!',
      meteoros: 'Carvão em brasa!',
      puxa: 'O TREM ESTÁ PUXANDO TUDO: corra!',
      servos: 'DERRUBE OS PASSAGEIROS!',
      abrigo: 'TÚNEL: vá para a luz!',
    },
  }),
  dama: chefeNovo('dama', {
    n: 'A Dama da Maré',
    el: 'gelo',
    el2: 'luz',
    gl: 'estrela',
    cor: [190, 220, 255],
    d: 1.82,
    r: 0.75,
    seg: 318,
    voa: 1,
    fala: 'Eu puxava os oceanos. Você não pesa nada.',
    g: [
      ['onda', 'linhas', 'meteoros'],
      ['onda', 'giro', 'anel'],
      ['onda', 'giro', 'xadrez', 'meteoros'],
    ],
    m: { puxa: [1, 38], servos: [2, 40], abrigo: [2, 46] },
    servo: { k: 'elemental_gelo', n: 5, nome: 'Caco de Lua' },
    x: { onda: 0.24, giro: 4, giroV: 0.45 },
    f: ['A maré subiu até o céu', 'A lua terminou de se partir!'],
    txt: {
      onda: 'Maré alta: passe pela abertura!',
      linhas: 'Raios de luar!',
      meteoros: 'Pedaços da lua!',
      giro: 'Órbita: ande junto!',
      xadrez: 'O chão está perdendo o peso!',
      puxa: 'A GRAVIDADE VIROU: corra!',
      servos: 'QUEBRE OS CACOS DE LUA!',
      abrigo: 'ECLIPSE: vá para a luz!',
    },
  }),
  cartografo: chefeNovo('cartografo', {
    n: 'O Cartógrafo',
    el: 'juramento',
    el2: 'arcano',
    gl: 'estrela',
    cor: [255, 215, 130],
    d: 2,
    r: 0.68,
    seg: 345,
    fala: 'Você não está no mapa. Vou corrigir isso.',
    g: [
      ['linhas', 'xadrez', 'cruz', 'impacto'],
      ['xadrez', 'giro', 'onda', 'marca'],
      ['xadrez', 'giro', 'onda', 'linhas', 'meteoros'],
    ],
    m: { abrigo: [1, 34], servos: [2, 38], puxa: [2, 42], cura: [3, 44] },
    servo: { k: 'dragao_rubro', n: 4, nome: 'Aqui Há Dragões' },
    x: { giro: 4, giroV: 0.52, onda: 0.22, abrigo: 3500 },
    f: ['Ele começa a apagar as bordas', 'Acabou o papel: ele desenha em você!'],
    txt: {
      linhas: 'Riscos de tinta!',
      xadrez: 'O mapa está sendo dobrado!',
      cruz: 'Latitude e longitude!',
      giro: 'Agulha da bússola: ande junto!',
      onda: 'Borracha: passe pela abertura!',
      marca: 'Um X em você: fique longe dos outros!',
      meteoros: 'Pingos de tinta!',
      abrigo: 'PÁGINA EM BRANCO: vá para onde ainda tem desenho!',
      servos: 'AQUI HÁ DRAGÕES: DERRUBE TODOS!',
      puxa: 'ELE ESTÁ ENROLANDO O MAPA: corra!',
      cura: 'ELE ESTÁ SE REDESENHANDO: BATA!',
    },
  }),
};

export { CHEFES_NOVOS, PERIGO_NOVO, PLANTA_NOVA, PULOS, QUESTS_NOVAS, em, onda, oval, roda };
