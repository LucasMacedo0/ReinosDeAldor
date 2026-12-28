import './niveis.js'; // ordem de carga
import { DG_NV } from './niveis.js';
import { mapaCaverna } from './cavernas.js';
/* =====================================================================
   DUNGEONS  —  edite este arquivo para criar novas dungeons
   (veja o tutorial COMO_CRIAR_DUNGEON.md)
   ---------------------------------------------------------------------
   Campos:
     id            identificador único, sem espaços
     nome          nome exibido
     nivel         nível mínimo para entrar e nível dos monstros no andar 1
     tema          visual: esgoto, floresta, caverna, cripta, pantano, mina,
                   gelo, lava, abismo, cristal, natal
     nivelPorAndar quanto o nível dos monstros sobe a cada andar
     killsPorAndar monstros derrotados para subir de andar
     maxMonstros   monstros vivos ao mesmo tempo
     monstros      lista de chaves de MONSTERS (monsters.js)
     chefe         chave do chefe (aparece a cada 10 andares)
     evento        (opcional) { mes: 12 } mostra só naquele mês; escala: true usa o nível do herói
     cav           (opcional) a dungeon é uma caverna (cavernas.js): os andares sem mapa próprio são gerados por lá
     mobs          (opcional) mudanças nos monstros só nesta dungeon
     mapa          desenho em texto. Legenda:
        #  parede          .  chão            ~  líquido (não dá para andar)
        P  início          X  portal de saída m  ponto de nascimento de monstro
        B  chefe           T  tocha (numa parede logo acima de um chão)
        b  braseiro        c  coluna          o  decoração aleatória
        ,  chão com detalhe (ossos, pedras)
   ===================================================================== */
const DUNGEONS = [
  {
    id: 'esgotos',
    cav: 'esgotos',
    nome: 'Esgotos de Aurora',
    nivel: 1,
    tema: 'esgoto',
    nivelPorAndar: 1,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['rato', 'morcego', 'ratazana', 'rato_curandeiro', 'rato_bruto', 'lodo_vivo'],
    mobs: { ratazana: { ia: 'cerca' } },
    chefe: 'arquirato',
    descricao:
      'Túneis de água suja embaixo da cidade. No fundo fica o ninho dos ratos. É por aqui que todo herói começa.',
  },
  {
    id: 'toca',
    cav: 'toca',
    nome: 'Toca dos Lupinos',
    nivel: 50,
    tema: 'floresta',
    nivelPorAndar: 2,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['lobo', 'lobo_cinza', 'javali', 'lobo_sombrio', 'urso_raizes', 'uivador'],
    mobs: { lobo_cinza: { ia: 'cerca' }, javali: { ia: 'investe' } },
    chefe: 'lobo_alfa',
    descricao: 'Uma toca funda, cheia de raízes e ossos, onde os lobos caçam em bando.',
  },
  {
    id: 'covil',
    cav: 'covil',
    nome: 'Covil Goblin',
    nivel: 250,
    tema: 'caverna',
    nivelPorAndar: 8,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['goblin', 'kobold', 'orc', 'goblin_lanceiro', 'goblin_xama', 'orc_furioso'],
    mobs: { kobold: { ia: 'cerca' } },
    chefe: 'orc_chefe',
    descricao: 'Os goblins e os orcs montaram um acampamento dentro da caverna para guardar o que roubaram.',
  },
  {
    id: 'cripta',
    cav: 'cripta',
    nome: "Cripta de Kar'thul",
    nivel: 1000,
    tema: 'cripta',
    nivelPorAndar: 40,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['esqueleto', 'zumbi', 'mumia', 'mumia_real', 'noiva_palida', 'conde'],
    chefe: 'rei',
    descricao: 'A Tumba dos Antigos: sarcófagos abertos, múmias e vampiros que não querem visita.',
  },
  {
    id: 'pantano',
    cav: 'pantano',
    nome: 'Caverna dos Mil Olhos',
    nivel: 5000,
    tema: 'pantano',
    nivelPorAndar: 250,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['lagarto', 'sapo', 'cogumelo', 'aranha_lodo', 'olho_sangue', 'olho_lodo'],
    mobs: { lagarto: { ia: 'cerca' } },
    chefe: 'lamia',
    descricao: 'Uma caverna alagada embaixo do pântano. Os cogumelos brilham, as teias balançam e tudo observa você.',
  },
  {
    id: 'minas',
    cav: 'minas',
    nome: 'Mina Abandonada',
    nivel: 30000,
    tema: 'mina',
    nivelPorAndar: 2200,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['minotauro', 'golem', 'troll', 'golem_cristal', 'mineiro_perdido', 'morcego_cristal'],
    mobs: { minotauro: { ia: 'investe' } },
    chefe: 'minotauro_rei',
    descricao: 'Trilhos quebrados, carrinhos virados e cristais que ninguém voltou para buscar.',
  },
  {
    id: 'gelo',
    cav: 'gelo',
    nome: 'Garganta Congelada',
    nivel: 250000,
    tema: 'gelo',
    nivelPorAndar: 22500,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['elemental_gelo', 'golem_gelo', 'esqueleto_gelo', 'lobo_branco', 'urso_ancestral', 'draco_geada'],
    chefe: 'gigante_gelo',
    descricao: 'Um desfiladeiro de cristal e neve que nunca derrete. Os gigantes moram no fim.',
  },
  {
    id: 'forja',
    cav: 'forja',
    nome: 'Cidade em Cinzas',
    nivel: 2500000,
    tema: 'lava',
    nivelPorAndar: 225000,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['demonio', 'elemental_fogo', 'esqueleto_fogo', 'arauto_brasa', 'touro_infernal', 'cao_infernal'],
    mobs: { demonio: { ia: 'cerca' } },
    chefe: 'balrog',
    descricao: 'O que sobrou de uma cidade que os demônios queimaram, cortada por rios de lava.',
  },
  {
    id: 'abismo',
    cav: 'abismo',
    nome: 'Templo Caído',
    nivel: 25000000,
    tema: 'abismo',
    nivelPorAndar: 2250000,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['vampiro', 'gargula', 'observador', 'anjo_caido', 'cavaleiro_vazio', 'demonio_vazio'],
    mobs: { gargula: { ia: 'investe' } },
    chefe: 'serafim',
    descricao: 'Um templo que afundou no Abismo. Demônios e anjos caídos ainda guardam o altar.',
  },
  {
    id: 'ninho',
    cav: 'ninho',
    nome: 'Ninho do Dragão Ancestral',
    nivel: 250000000,
    tema: 'cristal',
    nivelPorAndar: 7500000,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['draconiano', 'gargula_negra', 'cavaleiro_caos', 'dragao_rubro', 'dragao_musgo', 'xama_brasa'],
    mobs: { gargula_negra: { ia: 'investe' }, draconiano: { ia: 'cerca' } },
    chefe: 'dragao',
    descricao: 'O lugar mais difícil do jogo. Montes de ouro, ovos e dragões. O último dos antigos mora no fundo.',
  },
  {
    id: 'natal',
    nome: 'Oficina Gelada do Krampus',
    nivel: 1,
    tema: 'natal',
    nivelPorAndar: 1,
    killsPorAndar: 50,
    maxMonstros: 14,
    monstros: ['floco', 'urso_polar', 'esqueleto_gelo'],
    chefe: 'krampus',
    evento: { mes: 12, escala: true },
    descricao: 'Evento de Natal: recupere os presentes que o Krampus roubou. Os monstros têm o seu nível.',
    mapa: [
      '##############################################',
      '##############################################',
      '############T##T##T###########################',
      '###########...........#############T##T#######',
      '###########..........,############o....,.#####',
      '###########...m.....m......#######..m..m.#####',
      '###########..m....m,........######o....m.#####',
      '###########o....m..m........######..,m...#####',
      '###########o.......,.o###...######o..,m..#####',
      '###############...#######...######.......#####',
      '###############...#######...######.......#####',
      '###############...####T##...T#####.......#####',
      '###############...###........,.#####...#######',
      '###############...###..m.m.....#####...#######',
      '###############...###.,c~~~~c..#####...#######',
      '########T##T##T...###o.m~~~~...#####...#######',
      '#######...........###.mc,..mc.o#####...#######',
      '#######...........###.mm.......#####...#######',
      '#######...........###o...,.....#####...#######',
      '#######..X.P......######...#########...#######',
      '#######..........#######...########T...#######',
      '#######.........#####T##...T######........####',
      '####################...........###.b....b.####',
      '####################.m.......m.###....B...####',
      '####################,.c.....c.o###...cc...####',
      '####################.m....................####',
      '####################..m...m........b....b.####',
      '####################..c.....c.o...........####',
      '####################...m...m.m.###############',
      '####################.,.........###############',
      '##############################################',
      '##############################################',
    ],
  },
];
for (const d of DUNGEONS)
  if (DG_NV[d.id]) {
    d.nivel = DG_NV[d.id][0];
    d.nivelPorAndar = DG_NV[d.id][1];
    d.dv = 97;
    if (d.cav) d.mapa = mapaCaverna(d.cav, 0);
  } // os níveis e a dificuldade ficam em js/data/dgniveis.js

export { DUNGEONS };
