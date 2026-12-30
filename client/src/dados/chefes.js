import './quests-novas.js'; // ordem de carga
import { CHEFES_NOVOS, PERIGO_NOVO, PLANTA_NOVA, PULOS, QUESTS_NOVAS, em, onda, oval, roda } from './quests-novas.js';
/* =====================================================================
   CHEFES GIGANTES (v56) — raides e quests do Santuário.
   O servidor (src/chefe.js) e o jogo leem este mesmo arquivo.
   nível   o chefe tem UM nível só, igual para todo mundo da sala
   REF_NV  como é um herói bem equipado de cada nível (lendário +7 em tudo):
           [nível, ataque, vida, defesa, golpes por segundo em vezes o ataque]
           É a régua que transforma a sua força de verdade em dano no chefe
   ===================================================================== */
const REF_NV = [
  [30, 416.9, 2381, 218.3, 9],
  [60, 856.4, 4733, 437, 12],
  [100, 1481, 8321, 756.1, 15.5],
  [300, 5546, 3e4, 2835, 23],
  [1000, 20070, 107800, 10350, 36],
  [2500, 59780, 305200, 29530, 44],
  [5000, 249800, 800900, 68520, 54],
  [1e4, 1541e3, 2524e3, 188700, 63],
  [2e4, 7268e3, 8736e3, 564700, 72],
  [5e4, 506e5, 5e7, 2854e3, 82],
  [1e5, 2143e5, 1934e5, 1047e4, 90],
  [1e6, 2304e7, 1872e7, 9711e5, 110],
  [1e7, 2375e9, 1867e9, 9602e7, 118],
  [1e8, 2459e11, 1860e11, 9591e9, 125],
  [1e9, 2474e13, 1861e13, 9619e11, 130],
];
function refNv(L) {
  L = Math.max(1, +L || 1);
  const F = REF_NV,
    n = F.length - 1;
  let i = 0;
  if (L <= F[0][0]) return { ref: (F[0][1] * L) / 30, mhp: (F[0][2] * L) / 30, def: (F[0][3] * L) / 30, u: 10 };
  while (i < n - 1 && L > F[i + 1][0]) i++;
  const a = F[i],
    b = F[i + 1],
    k = Math.log(L / a[0]) / Math.log(b[0] / a[0]),
    m = j => a[j] * Math.pow(b[j] / a[j], k);
  return { ref: m(1), mhp: m(2), def: m(3), u: m(4) * 1.25 };
} // × 1,25: ritmo novo de combate (v91), vale para a vida do chefe e para o limite de dano
/* quanto um golpe do chefe pesa para este herói, comparado com o herói de referência do nível do chefe */
const pesoGolpe = (R, f) =>
  Math.max(0.02, Math.min(30, ((R.mhp / Math.max(1, f.mhp)) * 2 * R.def) / (R.def + Math.max(0, f.def || 0))));
const NIVEIS_RAIDE = [50, 100, 300, 1000, 5000, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9];
/* golpes (g) por fase, mecânicas de grupo (m) com o intervalo em segundos, dano (d) e ritmo (r).
   el = cores dos efeitos · cor = luz · txt = frases de cada golpe */
const CHEFES = {
  colosso: {
    n: 'Colosso Ancestral',
    art: 'assets/raide/colosso.webp?v=32',
    tema: 'cripta',
    el: 'fogo',
    el2: 'terra',
    gl: 'pedra',
    cor: [255, 150, 50],
    mus: 'batalha_chefe',
    d: 1.4,
    r: 1,
    fases: 4,
    g: [
      ['impacto', 'impacto', 'faixas'],
      ['meteoros', 'anel', 'faixas'],
      ['cruz', 'meteoros', 'pocas'],
      ['anel', 'cruz', 'giro'],
    ],
    m: { juntos: [1, 34], selos: [2, 58], cura: [3, 52] },
    f: ['Os selos antigos se abrem', 'O coração de lava desperta', 'Ele está em fúria: aguentem!'],
    txt: {
      meteoros: 'Chuva de rochas!',
      faixas: 'Fendas no chão: saia das faixas!',
      cruz: 'Cruz de lava!',
      cura: 'O COLOSSO ESTÁ SE CURANDO: BATAM JUNTOS!',
      pocas: 'Lava no chão!',
      giro: 'Raios de lava girando!',
    },
  },
  vorgath: {
    n: 'Vorgath, o Devorador de Estrelas',
    art: 'assets/chefes/vorgath.webp?v=56',
    tema: 'cristal',
    el: 'arcano',
    el2: 'espectral',
    gl: 'estrela',
    cor: [190, 90, 255],
    mus: 'batalha_chefe',
    d: 1.6,
    r: 0.88,
    fases: 4,
    g: [
      ['cone', 'impacto', 'linhas'],
      ['xadrez', 'onda', 'cone'],
      ['puxa', 'giro', 'marca'],
      ['onda', 'xadrez', 'giro', 'meteoros'],
    ],
    m: { juntos: [1, 32], servos: [2, 46], abrigo: [2, 50], selos: [3, 64], cura: [3, 58] },
    servo: { k: 'gargula_negra', n: 6, nome: 'Fragmentos do Vazio' },
    f: ['As três cabeças acordam', 'As estrelas começam a cair', 'O céu foi devorado: agora é tudo ou nada!'],
    txt: {
      cone: 'Sopro das três cabeças!',
      linhas: 'Riscos de estrela!',
      xadrez: 'O chão está se partindo!',
      onda: 'Onda do vazio: passe pela abertura!',
      puxa: 'BURACO NEGRO: corra para longe!',
      giro: 'Olhar que gira: ande junto com ele!',
      marca: 'Quem está marcado, afaste-se do grupo!',
      abrigo: 'ECLIPSE: todos para dentro da luz!',
      servos: 'DESTRUAM OS FRAGMENTOS!',
      cura: 'VORGATH ESTÁ DEVORANDO ENERGIA: BATAM JUNTOS!',
      meteoros: 'Estrelas cadentes!',
    },
  },
  /* ---------- chefes das quests do Santuário (3 fases cada) ---------- */
  espinhos: {
    n: 'Rei dos Espinhos',
    art: 'assets/chefes/espinhos.webp?v=56',
    el: 'selvagem',
    el2: 'terra',
    gl: 'folha',
    cor: [150, 225, 80],
    mus: 'batalha_chefe',
    d: 1.25,
    r: 1,
    fases: 3,
    seg: 200,
    fala: 'Tudo que entra no meu jardim vira adubo.',
    g: [
      ['impacto', 'pocas', 'cruz'],
      ['pocas', 'meteoros', 'linhas'],
      ['linhas', 'cruz', 'giro', 'pocas'],
    ],
    m: { servos: [2, 40], cura: [2, 46] },
    servo: { k: 'cogumelo', n: 4, nome: 'Raiz Viva' },
    x: { pocas: 13000 },
    f: ['As raízes sobem do chão', 'Ele floresceu: espinhos por todo lado!'],
    txt: {
      pocas: 'Espinheiro venenoso no chão!',
      cruz: 'Raízes em cruz!',
      meteoros: 'Chuva de sementes!',
      linhas: 'Cipós cortantes!',
      servos: 'CORTE AS RAÍZES!',
      cura: 'ELE ESTÁ SUGANDO A TERRA: BATA!',
      giro: 'Chicote de cipó girando!',
    },
  },
  escorpiao: {
    n: 'Sáuria, a Rainha Escorpião',
    art: 'assets/chefes/escorpiao.webp?v=56',
    el: 'terra',
    el2: 'praga',
    gl: 'pedra',
    cor: [255, 190, 80],
    mus: 'batalha_chefe',
    d: 1.3,
    r: 0.92,
    fases: 3,
    seg: 215,
    fala: 'A areia já provou o seu sangue.',
    g: [
      ['cone', 'impacto', 'faixas'],
      ['cone', 'linhas', 'pocas'],
      ['cone', 'anel', 'linhas', 'meteoros'],
    ],
    m: { abrigo: [2, 38], puxa: [3, 44] },
    x: { cone: 2, pocas: 7000 },
    f: ['A tempestade de areia começa', 'O ferrão está cheio de veneno!'],
    txt: {
      cone: 'Pinças: saia da frente!',
      faixas: 'A areia está afundando!',
      linhas: 'Ferroadas em linha!',
      pocas: 'Veneno no chão!',
      abrigo: 'TEMPESTADE DE AREIA: vá para o abrigo!',
      puxa: 'AREIA MOVEDIÇA: corra para longe!',
      anel: '',
      meteoros: 'Pedras caindo!',
    },
  },
  kraken: {
    n: 'Almirante Maré-Negra',
    art: 'assets/chefes/kraken.webp?v=56',
    el: 'agua',
    el2: 'espectral',
    gl: 'bolha',
    cor: [80, 220, 230],
    mus: 'batalha_chefe',
    d: 1.35,
    r: 0.95,
    fases: 3,
    seg: 230,
    fala: 'O mar sempre volta para buscar o que é dele.',
    g: [
      ['onda', 'impacto', 'linhas'],
      ['onda', 'xadrez', 'marca'],
      ['onda', 'giro', 'xadrez', 'meteoros'],
    ],
    m: { servos: [1, 42], puxa: [2, 40] },
    servo: { k: 'lamia', n: 3, nome: 'Tentáculo Afogado' },
    x: { onda: 0.26 },
    f: ['A maré está subindo', 'O redemoinho abriu: segure firme!'],
    txt: {
      onda: 'Onda gigante: passe pela abertura!',
      linhas: 'Tentáculos em linha!',
      xadrez: 'O convés está rachando!',
      marca: 'Âncora em você: fique longe dos outros!',
      puxa: 'REDEMOINHO: corra para longe!',
      servos: 'CORTE OS TENTÁCULOS!',
      giro: 'Farol maldito: ande junto com a luz!',
      meteoros: 'Balas de canhão!',
    },
  },
  relojoeiro: {
    n: 'O Relojoeiro',
    art: 'assets/chefes/relojoeiro.webp?v=56',
    el: 'precisao',
    el2: 'tempestade',
    gl: 'raio',
    cor: [255, 205, 100],
    mus: 'batalha_chefe',
    d: 1.4,
    r: 0.8,
    fases: 3,
    seg: 240,
    fala: 'Você chegou exatamente na hora da sua morte.',
    g: [
      ['giro', 'xadrez', 'impacto'],
      ['giro', 'xadrez', 'linhas'],
      ['giro', 'xadrez', 'onda', 'cruz'],
    ],
    m: { abrigo: [2, 40], cura: [2, 48] },
    x: { giro: 2, giroV: 0.72 },
    f: ['Os ponteiros aceleram', 'O tempo quebrou: tudo ao mesmo tempo!'],
    txt: {
      giro: 'Ponteiros: ande junto com eles!',
      xadrez: 'O piso está trocando!',
      linhas: 'Molas em linha!',
      onda: 'Badalada: passe pela abertura!',
      cruz: 'Engrenagens em cruz!',
      abrigo: 'MEIA-NOITE: vá para a luz!',
      cura: 'ELE ESTÁ DANDO CORDA: BATA!',
    },
  },
  nevrasca: {
    n: 'Nevrasca, a Fera do Gelo',
    art: 'assets/chefes/nevrasca.webp?v=56',
    el: 'gelo',
    el2: 'gelo',
    gl: 'floco',
    cor: [160, 235, 255],
    mus: 'gelo_eterno',
    d: 1.5,
    r: 0.92,
    fases: 3,
    seg: 255,
    fala: 'O frio não mata. Eu mato.',
    g: [
      ['impacto', 'cone', 'meteoros'],
      ['anel', 'cone', 'linhas'],
      ['anel', 'meteoros', 'xadrez', 'onda'],
    ],
    m: { abrigo: [1, 36], servos: [2, 44] },
    servo: { k: 'elemental_gelo', n: 4, nome: 'Coração Congelado' },
    x: { cone: 3, abrigo: 3600 },
    f: ['A nevasca engole a caverna', 'O gelo está quebrando sob os seus pés!'],
    txt: {
      cone: 'Sopro congelante!',
      meteoros: 'Estalactites!',
      linhas: 'Rachaduras no gelo!',
      xadrez: 'O lago está quebrando!',
      onda: 'Avalanche: passe pela abertura!',
      abrigo: 'NEVASCA: corra para o calor!',
      servos: 'QUEBRE OS CORAÇÕES CONGELADOS!',
    },
  },
  ignara: {
    n: 'Ígnara, a Serpente do Vulcão',
    art: 'assets/chefes/ignara.webp?v=56',
    el: 'fogo',
    el2: 'draconico',
    gl: 'chama',
    cor: [255, 130, 40],
    mus: 'batalha_chefe',
    d: 1.55,
    r: 0.9,
    fases: 3,
    seg: 265,
    fala: 'O vulcão respira. E eu sou o fôlego dele.',
    g: [
      ['pocas', 'cone', 'meteoros'],
      ['pocas', 'giro', 'cone'],
      ['pocas', 'giro', 'meteoros', 'faixas'],
    ],
    m: { servos: [2, 42], abrigo: [3, 40] },
    servo: { k: 'elemental_fogo', n: 5, nome: 'Fumarola' },
    x: { cone: 2, pocas: 15000 },
    f: ['A lava transborda', 'O vulcão entrou em erupção!'],
    txt: {
      pocas: 'Lava no chão!',
      cone: 'Sopro de magma!',
      meteoros: 'Bombas de lava!',
      giro: 'Jato de fogo girando!',
      faixas: 'Rios de lava: saia das faixas!',
      servos: 'APAGUE AS FUMAROLAS!',
      abrigo: 'ERUPÇÃO: vá para a rocha fria!',
    },
  },
  tecela: {
    n: 'A Tecelã',
    art: 'assets/chefes/tecela.webp?v=56',
    el: 'vinganca',
    el2: 'sangue',
    gl: 'caveira',
    cor: [255, 110, 170],
    mus: 'batalha_chefe',
    d: 1.6,
    r: 0.86,
    fases: 3,
    seg: 280,
    fala: 'Cada fio que você quebra, eu coso na sua pele.',
    g: [
      ['linhas', 'impacto', 'marca'],
      ['linhas', 'pocas', 'xadrez'],
      ['linhas', 'marca', 'giro', 'onda'],
    ],
    m: { servos: [1, 34], puxa: [2, 40], cura: [3, 44] },
    servo: { k: 'observador', n: 5, nome: 'Casulo' },
    x: { pocas: 10000, giro: 4, giroV: 0.36 },
    f: ['A teia fecha as saídas', 'Ela puxa todos os fios de uma vez!'],
    txt: {
      linhas: 'Fios cortantes!',
      marca: 'Você está marcado pela agulha!',
      pocas: 'Teia grudenta e venenosa!',
      xadrez: 'O tecido está rasgando!',
      giro: 'Tear girando: ande junto!',
      onda: 'Onda de seda: passe pela abertura!',
      servos: 'ABRA OS CASULOS ANTES QUE NASÇAM!',
      puxa: 'ELA ESTÁ PUXANDO A TEIA: corra!',
      cura: 'ELA ESTÁ BEBENDO ALMAS: BATA!',
    },
  },
  arauto: {
    n: 'Arauto da Tempestade',
    art: 'assets/chefes/arauto.webp?v=56',
    el: 'tempestade',
    el2: 'ar',
    gl: 'raio',
    cor: [120, 210, 255],
    mus: 'batalha_chefe',
    d: 1.65,
    r: 0.8,
    fases: 3,
    seg: 290,
    voa: 1,
    fala: 'Ajoelhe-se. O céu está olhando.',
    g: [
      ['linhas', 'meteoros', 'cruz'],
      ['linhas', 'giro', 'marca'],
      ['linhas', 'giro', 'onda', 'meteoros'],
    ],
    m: { abrigo: [1, 34], selos: [2, 56] },
    x: { giro: 3, giroV: 0.55 },
    f: ['O olho da tempestade se abre', 'Ele chamou todos os raios do céu!'],
    txt: {
      linhas: 'Relâmpagos!',
      meteoros: 'O céu está caindo!',
      cruz: 'Lança de trovão!',
      giro: 'Raios girando!',
      marca: 'Para-raios em você: fique longe dos outros!',
      onda: 'Trovão: passe pela abertura!',
      abrigo: 'JUÍZO DO CÉU: vá para o olho da tempestade!',
    },
  },
  vazio: {
    n: 'O Espelho Vazio',
    art: 'assets/chefes/vazio.webp?v=56',
    el: 'arcano',
    el2: 'espectral',
    gl: 'estrela',
    cor: [170, 120, 255],
    mus: 'batalha_chefe',
    d: 1.75,
    r: 0.78,
    fases: 3,
    seg: 305,
    voa: 1,
    fala: 'Eu sou tudo o que você perdeu.',
    g: [
      ['xadrez', 'linhas', 'cone'],
      ['xadrez', 'puxa', 'giro', 'marca'],
      ['xadrez', 'onda', 'giro', 'linhas'],
    ],
    m: { servos: [1, 34], abrigo: [2, 38], cura: [3, 42] },
    servo: { k: 'gargula_negra', n: 5, nome: 'Reflexo' },
    x: { cone: 4, onda: 0.24, giro: 4, giroV: 0.42 },
    f: ['O espelho rachou: agora são dois mundos', 'Não existe mais lado de fora!'],
    txt: {
      xadrez: 'O reflexo do chão está quebrando!',
      linhas: 'Cacos cortantes!',
      cone: 'Olhar vazio!',
      puxa: 'O ESPELHO ENGOLE TUDO: corra!',
      giro: 'Reflexos girando!',
      marca: 'O seu reflexo quer você: fique sozinho!',
      onda: 'Onda do nada: passe pela abertura!',
      servos: 'QUEBRE OS REFLEXOS!',
      abrigo: 'O VAZIO CHEGOU: fique na luz!',
      cura: 'ELE ESTÁ COPIANDO A SUA VIDA: BATA!',
    },
  },
  aurelion: {
    n: 'Aurélion, o Primeiro Rei',
    art: 'assets/chefes/aurelion.webp?v=56',
    el: 'juramento',
    el2: 'luz',
    gl: 'estrela',
    cor: [255, 225, 120],
    mus: 'batalha_chefe',
    d: 1.9,
    r: 0.7,
    fases: 3,
    seg: 330,
    voa: 1,
    fala: 'Mil heróis chegaram até aqui. Nenhum saiu.',
    g: [
      ['cruz', 'linhas', 'cone', 'impacto'],
      ['giro', 'xadrez', 'onda', 'marca'],
      ['giro', 'onda', 'xadrez', 'meteoros', 'linhas'],
    ],
    m: { abrigo: [1, 32], servos: [2, 38], cura: [2, 46], puxa: [3, 40] },
    servo: { k: 'serafim', n: 4, nome: 'Guarda Eterno' },
    x: { cone: 3, giro: 4, giroV: 0.5, onda: 0.22, abrigo: 3500 },
    f: ['As asas se abrem: o julgamento começou', 'O Primeiro Rei luta com tudo o que tem!'],
    txt: {
      cruz: 'Espada do Juramento!',
      linhas: 'Lâminas de luz!',
      cone: 'Corte dourado!',
      giro: 'Coroa de raios: ande junto!',
      xadrez: 'O salão está ruindo!',
      onda: 'Decreto real: passe pela abertura!',
      marca: 'Sentença: fique longe dos outros!',
      meteoros: 'Queda das estrelas!',
      abrigo: 'JUÍZO FINAL: corra para a luz!',
      servos: 'DERRUBE OS GUARDAS ETERNOS!',
      cura: 'ELE CHAMA OS REIS ANTIGOS: BATA!',
      puxa: 'ELE ORDENA QUE VOCÊ SE CURVE: corra!',
    },
  },
};
Object.assign(CHEFES, CHEFES_NOVOS);
const RAIDES = {
  5: { nome: 'Difícil', chefe: 'colosso', seg: 540, rev: 4, juntos: 3.2, selo: 1, quebra: 3 },
  10: { nome: 'Pesadelo', chefe: 'vorgath', seg: 620, rev: 5, juntos: 6.4, selo: 2, quebra: 6 },
};
const RD_MIT = { guardiao: 0.45, guerreiro: 0.62, monge: 0.72, sacerdotisa: 0.88 }; // quem luta de perto aguenta mais
const ARENA_B = [18.5, 8.5]; // centro do chefe na arena
/* mapa em texto. A arena do chefe tem 38×32; as quests têm mais duas salas para baixo, separadas por portões */
/* v175: cada quest do Santuário tem a planta do próprio lugar. ex, ey = distância até o meio da sala; m = coluna a partir do meio
   (0 a 18), igual dos dois lados. '#' sozinho no meio do piso é coluna, estátua ou poste. O servidor usa a mesma planta */
const PLANTA_Q = {
  /* jardim: clareira com sebes e, depois, canteiros em volta de dois laguinhos */
  q1: [
    (x, y, m) =>
      oval(x, y, 17.2, 9.3) >= 1 || (m >= 7 && m <= 11 && Math.abs(y) === 4) || em([[14, 0]], m, y) ? '#' : '.',
    (x, y, m) =>
      Math.abs(x) > 16 || (Math.abs(x) > 13.5 && Math.abs(y) > 6)
        ? '#'
        : oval(Math.abs(x) - 11, y, 2.6, 2.1) < 1
          ? '~'
          : (m === 5 && Math.abs(y) >= 3 && Math.abs(y) <= 6) ||
              em(
                [
                  [9, 5],
                  [9, -5],
                ],
                m,
                y,
              )
            ? '#'
            : '.',
  ],
  /* areia: dunas com ruínas e o salão das colunas */
  q2: [
    (x, y, m) =>
      oval(x, y, 17.4, 9.4) >= onda(x, y, 0.05, 1) ||
      em(
        [
          [5, 5],
          [10, -4],
          [13, 3],
          [6, -5],
        ],
        m,
        y,
      )
        ? '#'
        : '.',
    (x, y, m) =>
      Math.abs(x) > 15 ||
      (Math.abs(x) > 12 && Math.abs(y) > 6) ||
      em(
        [
          [5, 5],
          [5, 0],
          [5, -5],
          [10, 4],
          [10, -4],
        ],
        m,
        y,
      )
        ? '#'
        : '.',
  ],
  /* navio: o convés, com a proa e a popa afinando, e o porão alagado */
  q3: [
    (x, y, m) =>
      Math.abs(y) > 9 * (1 - (Math.abs(x) / 18.2) ** 3)
        ? '#'
        : (x < -8.5 && x > -12 && y > 1 && y < 5) || (x > 8.5 && x < 12 && y < -1 && y > -5)
          ? '~'
          : em(
                [
                  [6, 0],
                  [12, 0],
                  [4, 6],
                  [4, -6],
                ],
                m,
                y,
              )
            ? '#'
            : '.',
    (x, y, m) =>
      Math.abs(x) > 15.5 || (Math.abs(x) > 13 && Math.abs(y) > 6)
        ? '#'
        : Math.abs(x) > 12 && Math.abs(y) < 3
          ? '~'
          : em(
                [
                  [7, 4],
                  [7, -4],
                  [10, 6],
                  [10, -6],
                  [4, 7],
                ],
                m,
                y,
              )
            ? '#'
            : '.',
  ],
  /* relógio: engrenagens encaixadas */
  q4: [
    (x, y, m) =>
      (roda(x, y, 0, 0, 8.9) || roda(Math.abs(x), y, 11, 0, 6.4)) &&
      !em(
        [
          [11, 0],
          [5, 5],
          [5, -5],
        ],
        m,
        y,
      )
        ? '.'
        : '#',
    (x, y, m) =>
      (roda(x, y, 0, 0, 8.9) || roda(Math.abs(x), Math.abs(y), 10.4, 4, 4.9)) &&
      !em(
        [
          [10, 4],
          [10, -4],
          [5, 0],
        ],
        m,
        y,
      )
        ? '.'
        : '#',
  ],
  /* pico: lago congelado com buracos e o topo da montanha */
  q5: [
    (x, y, m) =>
      oval(x, y, 16.6, 8.8) >= onda(x, y, 0.07, 2)
        ? '#'
        : roda(Math.abs(x), y, 9.5, 2, 1.7)
          ? '~'
          : em(
                [
                  [5, -5],
                  [12, -2],
                  [6, 6],
                ],
                m,
                y,
              )
            ? '#'
            : '.',
    (x, y, m) =>
      oval(x, y, 16, 9) >= onda(x, y, 0.1, 5) ||
      em(
        [
          [7, 3],
          [7, -3],
          [11, 0],
        ],
        m,
        y,
      )
        ? '#'
        : '.',
  ],
  /* vulcão: ilhas de pedra cercadas de lava */
  q6: [
    (x, y, m) => {
      const e = oval(x, y, 15, 8.4) / onda(x, y, 0.09, 3);
      return e >= 1.36
        ? '#'
        : e >= 1 || roda(Math.abs(x), y, 7.5, 0, 1.5)
          ? '~'
          : em(
                [
                  [11, 3],
                  [11, -3],
                  [4, 6],
                ],
                m,
                y,
              )
            ? '#'
            : '.';
    },
    (x, y, m) => {
      const d = Math.min(
        Math.hypot(Math.abs(x) - 11, y) - 5,
        Math.hypot(x, y) - 7.6,
        Math.abs(x) < 11 ? Math.abs(y) - 1.6 : 9,
      );
      return d >= 2
        ? '#'
        : d >= 0
          ? '~'
          : em(
                [
                  [11, 0],
                  [5, 4],
                  [5, -4],
                ],
                m,
                y,
              )
            ? '#'
            : '.';
    },
  ],
  /* ninho: teia de oito lados */
  q7: [
    (x, y, m) =>
      Math.max(Math.abs(x) * 0.53, Math.abs(y), (Math.abs(x) * 0.53 + Math.abs(y)) * 0.74) > 8.6 ||
      em(
        [
          [5, 4],
          [5, -4],
          [10, 2],
          [10, -2],
        ],
        m,
        y,
      )
        ? '#'
        : '.',
    (x, y, m) =>
      Math.max(Math.abs(x) * 0.55, Math.abs(y), (Math.abs(x) * 0.55 + Math.abs(y)) * 0.7) > 8.6 ||
      em(
        [
          [6, 0],
          [11, 3],
          [11, -3],
          [4, 6],
          [4, -6],
        ],
        m,
        y,
      )
        ? '#'
        : '.',
  ],
  /* cidadela: torres ligadas por pontes, com o céu embaixo */
  q8: [
    (x, y, m) =>
      (roda(x, y, 0, 0, 8.9) || roda(Math.abs(x), y, 13.6, 0, 4.4) || (Math.abs(x) < 14 && Math.abs(y) <= 1)) &&
      !em(
        [
          [6, 4],
          [6, -4],
          [15, 0],
        ],
        m,
        y,
      )
        ? '.'
        : '#',
    (x, y, m) =>
      (Math.abs(x) < 4 ||
        roda(Math.abs(x), Math.abs(y), 11, 4.4, 4.2) ||
        (Math.abs(x) < 12 && Math.abs(Math.abs(y) - 4) <= 1) ||
        (Math.abs(Math.abs(x) - 11) < 1.6 && Math.abs(y) < 5)) &&
      !em(
        [
          [11, 5],
          [11, -5],
        ],
        m,
        y,
      )
        ? '.'
        : '#',
  ],
  /* espelhos: salão reto e salão em losango */
  q9: [
    (x, y, m) =>
      Math.abs(x) > 16 ||
      em(
        [
          [5, 4],
          [5, -4],
          [10, 4],
          [10, -4],
          [10, 0],
        ],
        m,
        y,
      )
        ? '#'
        : '.',
    (x, y, m) =>
      Math.abs(x) / 17 + Math.abs(y) / 15 > 1 ||
      em(
        [
          [5, 5],
          [5, -5],
          [9, 2],
          [9, -2],
        ],
        m,
        y,
      )
        ? '#'
        : '.',
  ],
  /* trono: a nave da catedral e a rotunda dos reis */
  q10: [
    (x, y, m) =>
      Math.abs(x) < 9 || (Math.abs(y) < 5 && Math.abs(x) < 17)
        ? em(
            [
              [6, 6],
              [6, 3],
              [6, -3],
              [6, -6],
              [13, 3],
              [13, -3],
            ],
            m,
            y,
          )
          ? '#'
          : '.'
        : '#',
    (x, y, m) =>
      oval(x, y, 16.4, 9.2) >= 1 ||
      em(
        [
          [4, 6],
          [4, -6],
          [10, 4],
          [10, -4],
          [13, 0],
        ],
        m,
        y,
      )
        ? '#'
        : '.',
  ],
};
Object.assign(PLANTA_Q, PLANTA_NOVA);
/* o que cada lugar faz com quem está dentro. Só vale nas duas salas, nunca na luta do chefe.
   t: c = círculos, f = faixas, l = fios, meia = metade da sala, gira = ponteiro, parado = raio em quem não anda, espelho = o reflexo */
const PERIGO_Q = {
  q1: { t: 'c', q: 5, r: 1.6, dur: 2000, cada: 11, n: 'Os espinhos vão brotar!' },
  q2: { t: 'c', q: 4, r: 2, dur: 1900, viva: 4200, cada: 13, n: 'Areia movediça: saia de cima!' },
  q3: { t: 'meia', dur: 4000, viva: 2600, cada: 15, n: 'A maré vai subir: corra para o lado seco!' },
  q4: { t: 'gira', dur: 3200, viva: 3000, cada: 14, n: 'O ponteiro vai passar: saia da área vermelha!' },
  q5: { t: 'f', q: 3, dur: 2500, cada: 12, n: 'Avalanche: saia da frente!' },
  q6: { t: 'c', q: 5, r: 2.1, dur: 2100, cada: 11, n: 'O chão vai explodir!' },
  q7: { t: 'l', q: 3, dur: 2000, cada: 11, n: 'Fios da Tecelã: não toque!' },
  q8: { t: 'parado', r: 1.7, dur: 1700, cada: 9, n: 'O raio procura quem fica parado!' },
  q9: { t: 'espelho', r: 2.3, dur: 2200, cada: 10, n: 'O seu reflexo vai atacar do outro lado!' },
  q10: { t: 'f', q: 2, h: 1, dur: 2300, cada: 12, n: 'Sentença do Primeiro Rei!' },
};
Object.assign(PERIGO_Q, PERIGO_NOVO);
const PERIGO_DANO = 0.24;
/* p está dentro do perigo? s = segundos desde que ele começou a valer */
function noPerigo(e, p, s = 0) {
  if (e.c) return e.c.some(([x, y]) => Math.hypot(p.x - x, (p.y - y) / 0.8) <= e.r + 0.3);
  if (e.f) return e.f.some(([v, a, b]) => (v ? p.y : p.x) >= a && (v ? p.y : p.x) < b);
  if (e.l) return e.l.some(([x, y, a]) => Math.abs((p.x - x) * Math.sin(a) - (p.y - y) * Math.cos(a)) <= 0.75);
  if (e.meia) return e.meia < 0 ? p.x < 18.5 : p.x > 18.5;
  /* carrinho: um por trilho, atravessa a sala no tempo em que está valendo */
  if (e.v)
    return e.v.some(([y, d]) => {
      const x = d > 0 ? s * e.vel : 37 - s * e.vel;
      return Math.abs(p.y - y) < 1 && Math.abs(p.x - x) <= 2.2;
    });
  if (e.z) return e.z.some(([a, b, c, d]) => p.x >= a && p.x < c && p.y >= b && p.y < d);
  if (e.gira) {
    const a = e.a + e.gira * s,
      dx = p.x - 18.5,
      dy = p.y - e.cy;
    return Math.hypot(dx, dy) < 17 && Math.abs(dx * Math.sin(a) - dy * Math.cos(a)) <= 0.8;
  }
  return false;
}
function chefeMapa(quest, forma = 0, id = '') {
  const W = 38,
    rows = [],
    ruido = (x, y) => {
      const s = Math.sin(x * 127.1 + y * 311.7 + forma * 17.3) * 43758.5;
      return s - Math.floor(s);
    };
  for (let y = 0; y < 32; y++) {
    let r = '';
    for (let x = 0; x < W; x++) {
      const ex = Math.abs(x - 18.5),
        canto = ex + (y < 14 ? (14 - y) * 0.55 : Math.max(0, y - 24) * 1.4);
      r +=
        y < 5 || y > 30 || x < 2 || x > W - 3 || canto > 20.5
          ? '#'
          : (x < 5 || x > W - 6) && y > 16 && y < 22
            ? '~'
            : '.';
    }
    rows.push(r);
  }
  if (!quest) return rows;
  const sala = (y0, y1, tipo) => {
    const cy = (y0 + y1) / 2,
      h = (y1 - y0) / 2;
    const F = PLANTA_Q[id] && PLANTA_Q[id][y0 > 50 ? 0 : 1];
    for (let y = y0; y <= y1; y++) {
      let r = '';
      for (let x = 0; x < W; x++) {
        const ex = Math.abs(x - 18.5),
          ey = Math.abs(y - cy);
        if (F) {
          r += ex < 2 ? '.' : F(x - 18.5, y - cy, Math.floor(ex), y);
          continue;
        }
        const dentro =
          tipo === 0
            ? (ex / 17) ** 2 + (ey / (h + 1.2)) ** 2 < 1
            : tipo === 1
              ? ex < 16 && ex + ey * 1.1 < 19
              : ex < 13 + 3 * (Math.floor(y / 3) % 2);
        const mx = x > 18 ? 37 - x : x,
          col = dentro && (mx === 9 || mx === 13) && (y - y0) % 6 === 3 && ex > 4,
          agua = dentro && !col && ex > 7 && ex < 11 && ey < 2.4 && tipo !== 1 && y !== Math.round(cy);
        r += !dentro ? '#' : col ? '#' : agua ? '~' : ruido(mx, y) < 0.02 ? 'o' : '.';
      }
      rows.push(r);
    }
  };
  const passa = n => {
    for (let i = 0; i < n; i++) rows.push('#'.repeat(17) + '....' + '#'.repeat(17));
  };
  for (const y of [30, 31]) rows[y] = rows[y].slice(0, 17) + '....' + rows[y].slice(21);
  passa(3);
  sala(35, 51, (forma + 1) % 3);
  passa(3);
  sala(55, 71, forma % 3);
  rows.push('#'.repeat(W), '#'.repeat(W));
  for (const y of [35, 51, 55]) rows[y] = rows[y].slice(0, 17) + '....' + rows[y].slice(21);
  if (PLANTA_Q[id]) {
    /* pontinha de piso sem ligação com o resto vira parede: ninguém nasce onde não dá para chegar */
    const V = new Set(),
      q = [[18, 69]];
    while (q.length) {
      const [x, y] = q.pop(),
        k = x + y * W;
      if (V.has(k) || y < 0 || y >= rows.length || !rows[y][x] || '#~'.includes(rows[y][x])) continue;
      V.add(k);
      q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      for (const [a, b, c, d] of PULOS[id] || []) {
        if (a === x && b === y) q.push([c, d]);
        if (c === x && d === y) q.push([a, b]);
      }
    }
    rows.forEach((r, y) => (rows[y] = [...r].map((c, x) => (c === '.' && !V.has(x + y * W) ? '#' : c)).join('')));
  }
  return rows;
}
const PORTAO = [53, 33],
  SALAS_Q = [
    { y0: 55, y1: 71 },
    { y0: 35, y1: 51 },
    { y0: 9, y1: 30 },
  ]; // linha do portão que abre depois da 1ª e da 2ª sala
/* =====================================================================
   QUESTS DO SANTUÁRIO — 20 portais (as dez novas estão em quests-novas.js).
   etapas: uma por sala, antes do chefe.
     onda      vencer n monstros (vivos = quantos ao mesmo tempo)
     alvos     destruir n alvos enquanto chegam monstros (choca = segundos até o alvo virar monstros)
     placas    pisar nas placas na ordem que acende (vezes = quantas sequências)
     fogo      ficar s segundos em cada braseiro, no frio que tira vida
     sobrevive aguentar s segundos de golpes
     reflexo   achar o verdadeiro entre as cópias
   premio: principal (uma vez por personagem) e o menor (a cada 3 dias)
   ===================================================================== */
const Q_DIAS = 3 * 864e5,
  Q_MITICA = 0.05;
const QUESTS = {
  q1: {
    id: 'q1',
    n: 'Jardim dos Espinhos',
    nv: 100,
    chefe: 'espinhos',
    tema: 'floresta',
    forma: 0,
    tinta: '#3f7a2a',
    sub: 'As plantas têm fome',
    etapas: [
      { t: 'onda', n: 16, vivos: 5, k: ['lobo_cinza', 'javali'], hp: 1.5, f: 1, mv: ['pocas'], cada: 8 },
      { t: 'alvos', n: 5, alvo: 'cogumelo', nome: 'Raiz-Mãe', hp: 7, k: ['javali', 'cogumelo'], f: 1, vivos: 4 },
    ],
    premio: { tit: 'Podador de Reis', gemas: [4, 3], txt: 'Título “Podador de Reis” e 3 gemas Perfeitas' },
  },
  q2: {
    id: 'q2',
    n: 'Templo da Areia Viva',
    nv: 1000,
    chefe: 'escorpiao',
    tema: 'caverna',
    forma: 1,
    tinta: '#d8a24a',
    sub: 'O deserto guarda a rainha',
    etapas: [
      { t: 'onda', n: 18, vivos: 6, k: ['mumia', 'lagarto'], hp: 1.6, f: 1.05, mv: ['linhas'], cada: 7 },
      { t: 'sobrevive', s: 45, mv: ['abrigo', 'impacto', 'linhas'], cada: 3.4, k: ['mumia'], vivos: 3 },
    ],
    premio: { cos: 'aura_areia', gemas: [4, 3], txt: 'Aura da Areia Viva e 3 gemas Perfeitas' },
  },
  q3: {
    id: 'q3',
    n: 'Fosso da Maré Negra',
    nv: 5000,
    chefe: 'kraken',
    tema: 'pantano',
    forma: 2,
    tinta: '#1f6a8a',
    sub: 'Um navio afundado, uma tripulação acordada',
    etapas: [
      { t: 'placas', n: 5, vezes: 2, k: ['sapo'], vivos: 3, mv: ['impacto'], cada: 6 },
      { t: 'onda', n: 18, vivos: 6, k: ['lamia', 'sapo'], hp: 1.7, f: 1.1, mv: ['xadrez'], cada: 8 },
    ],
    premio: { cos: 'asa_mare', gemas: [4, 4], txt: 'Asas da Maré e 4 gemas Perfeitas' },
  },
  q4: {
    id: 'q4',
    n: 'Torre do Relógio Parado',
    nv: 10000,
    chefe: 'relojoeiro',
    tema: 'mina',
    forma: 0,
    tinta: '#a8782a',
    sub: 'Aqui sempre falta um minuto',
    etapas: [
      { t: 'placas', n: 6, vezes: 3, mv: ['xadrez', 'linhas'], cada: 5 },
      { t: 'sobrevive', s: 50, mv: ['xadrez', 'linhas', 'cruz'], cada: 2.7, k: ['golem'], vivos: 2 },
    ],
    premio: { arma: 'relogio', gemas: [4, 5], txt: 'Arma “Ponteiro Eterno” e 5 gemas Perfeitas' },
  },
  q5: {
    id: 'q5',
    n: 'Pico do Inverno Eterno',
    nv: 50000,
    chefe: 'nevrasca',
    tema: 'gelo',
    forma: 1,
    tinta: '#7ac0e8',
    sub: 'Ninguém lembra do último verão',
    etapas: [
      { t: 'fogo', n: 4, s: 6, frio: 0.016, k: ['esqueleto_gelo'], vivos: 4, f: 1.1 },
      {
        t: 'onda',
        n: 20,
        vivos: 6,
        k: ['golem_gelo', 'elemental_gelo', 'esqueleto_gelo'],
        hp: 1.8,
        f: 1.15,
        mv: ['meteoros'],
        cada: 8,
      },
    ],
    premio: { pet: 'nevasca', gemas: [5, 1], txt: 'Pet exclusivo Nevasca e 1 gema Imperial' },
  },
  q6: {
    id: 'q6',
    n: 'Coração do Vulcão',
    nv: 100000,
    chefe: 'ignara',
    tema: 'lava',
    forma: 2,
    tinta: '#c8441a',
    sub: 'O chão está vivo e com raiva',
    etapas: [
      { t: 'sobrevive', s: 50, mv: ['xadrez', 'pocas', 'meteoros'], cada: 3, k: ['demonio'], vivos: 3 },
      {
        t: 'alvos',
        n: 6,
        alvo: 'elemental_fogo',
        nome: 'Núcleo de Magma',
        hp: 7,
        k: ['demonio', 'esqueleto_fogo'],
        f: 1.2,
        vivos: 5,
      },
    ],
    premio: { cos: 'r_magma', gemas: [5, 1], txt: 'Rastro de Magma e 1 gema Imperial' },
  },
  q7: {
    id: 'q7',
    n: 'Ninho da Tecelã',
    nv: 1e6,
    chefe: 'tecela',
    tema: 'abismo',
    forma: 0,
    tinta: '#5a2a5a',
    sub: 'Não toque nos fios',
    etapas: [
      {
        t: 'alvos',
        n: 8,
        alvo: 'observador',
        nome: 'Ovo da Tecelã',
        hp: 6,
        choca: 16,
        k: ['gargula', 'vampiro'],
        f: 1.2,
        vivos: 4,
      },
      {
        t: 'onda',
        n: 22,
        vivos: 7,
        k: ['observador', 'gargula', 'vampiro'],
        hp: 1.9,
        f: 1.25,
        mv: ['linhas', 'pocas'],
        cada: 6,
      },
    ],
    premio: { cos: 'asa_seda', gemas: [5, 2], txt: 'Asas de Seda Viva (animadas) e 2 gemas Imperiais' },
  },
  q8: {
    id: 'q8',
    n: 'Cidadela da Tempestade',
    nv: 1e7,
    chefe: 'arauto',
    tema: 'cripta',
    forma: 1,
    tinta: '#3a5ac0',
    sub: 'O castelo que mora nas nuvens',
    etapas: [
      { t: 'sobrevive', s: 60, mv: ['linhas', 'linhas', 'meteoros', 'abrigo'], cada: 2.4, k: ['gargula'], vivos: 3 },
      { t: 'placas', n: 7, vezes: 3, mv: ['linhas', 'impacto'], cada: 3.6, k: ['gargula'], vivos: 3 },
    ],
    premio: { cos: 'aura_trovao', gemas: [6, 1], txt: 'Aura do Trovão Vivo (animada) e 1 gema Mítica' },
  },
  q9: {
    id: 'q9',
    n: 'Salão dos Espelhos',
    nv: 1e8,
    chefe: 'vazio',
    tema: 'cristal',
    forma: 2,
    tinta: '#6a4ad0',
    sub: 'Qual de vocês é o verdadeiro?',
    etapas: [
      { t: 'reflexo', n: 6, vezes: 4, alvo: 'cavaleiro_caos', nome: 'Reflexo', hp: 7, mv: ['linhas'], cada: 5 },
      {
        t: 'sobrevive',
        s: 60,
        mv: ['xadrez', 'linhas', 'abrigo', 'impacto'],
        cada: 2.3,
        k: ['gargula_negra', 'cavaleiro_caos'],
        vivos: 4,
      },
    ],
    premio: {
      traje: 'vazio',
      gemas: [6, 1],
      txt: 'Conjunto do Vazio (asas, aura, rastro e arma) e 1 gema Mítica',
      coss: ['asa_vazio', 'aura_vazio', 'r_vazio'],
      arma: 'vazio',
    },
  },
  q10: {
    id: 'q10',
    n: 'Trono do Primeiro Rei',
    nv: 1e9,
    chefe: 'aurelion',
    tema: 'cripta',
    forma: 0,
    tinta: '#e0b040',
    sub: 'O fim de todas as lendas',
    etapas: [
      {
        t: 'onda',
        n: 26,
        vivos: 8,
        k: ['cavaleiro_caos', 'serafim', 'draconiano'],
        hp: 2.1,
        f: 1.35,
        mv: ['linhas', 'cruz', 'meteoros'],
        cada: 5,
      },
      {
        t: 'sobrevive',
        s: 75,
        mv: ['xadrez', 'linhas', 'abrigo', 'meteoros', 'impacto'],
        cada: 2,
        k: ['serafim'],
        vivos: 4,
      },
    ],
    premio: {
      tit: 'Lenda Viva de Aldor',
      coss: ['asa_rei', 'aura_rei'],
      gemas: [6, 2],
      txt: 'Asas do Vitral Real, Aura do Primeiro Rei, título “Lenda Viva de Aldor” e 2 gemas Míticas, com aviso para o servidor inteiro',
    },
  },
};
Object.assign(QUESTS, QUESTS_NOVAS);

/* o que o ADM pode mudar em cada quest (painel Quests do Santuário). O servidor usa a mesma função */
function questMescla(id, ed) {
  const B = QUESTS[id],
    o = ed && ed[id];
  if (!B) return null;
  if (!o || typeof o !== 'object') return B;
  const Q = { ...B, premio: { ...B.premio } },
    tx = (k, n) => {
      if (typeof o[k] === 'string' && o[k].trim()) Q[k] = o[k].trim().slice(0, n);
    },
    nu = (k, a, b) => {
      const v = +o[k];
      if (Number.isFinite(v)) Q[k] = Math.max(a, Math.min(b, v));
    };
  tx('n', 40);
  tx('sub', 80);
  if (CHEFES[o.chefe]) Q.chefe = o.chefe;
  if (/^(esgoto|floresta|caverna|cripta|pantano|mina|gelo|lava|abismo|cristal|natal)$/.test(o.tema)) Q.tema = o.tema;
  if (/^#[0-9a-f]{6}$/i.test(o.tinta || '')) Q.tinta = o.tinta;
  nu('forca', 0.3, 5);
  nu('ouro', 0, 10);
  if (Array.isArray(o.gemas))
    Q.premio.gemas = [Math.max(1, Math.min(6, o.gemas[0] | 0)), Math.max(0, Math.min(10, o.gemas[1] | 0))];
  if (Array.isArray(o.deco)) Q.deco = o.deco.slice(0, 400);
  return Q;
}

export {
  PULOS,
  PERIGO_Q,
  noPerigo,
  QUESTS,
  RAIDES,
  RD_MIT,
  CHEFES,
  PORTAO,
  chefeMapa,
  NIVEIS_RAIDE,
  Q_DIAS,
  questMescla,
};
