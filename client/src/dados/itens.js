import './quiz.js'; // ordem de carga
/* =====================================================================
   ITENS, RARIDADES, CONJUNTOS, GEMAS, FORJA, PETS, PROFISSÕES, MISSÕES
   ===================================================================== */
const RARITIES = [
  { id: 'comum', n: 'Comum', c: '#c9c9c9', mult: 1.0, aff: 0, sock: 0, w: 600 },
  { id: 'incomum', n: 'Incomum', c: '#5bd06a', mult: 1.25, aff: 1, sock: 0, w: 260 },
  { id: 'raro', n: 'Raro', c: '#4da3ff', mult: 1.6, aff: 2, sock: 1, w: 100 },
  { id: 'epico', n: 'Épico', c: '#b36bff', mult: 2.1, aff: 3, sock: 2, w: 32 },
  { id: 'lendario', n: 'Lendário', c: '#ff9f1a', mult: 2.8, aff: 4, sock: 2, w: 7 },
  { id: 'mitico', n: 'Mítico', c: '#ff3d6e', mult: 3.8, aff: 5, sock: 3, w: 1.2 },
];
const SLOTS = [
  { id: 'arma', n: 'Arma', i: 'broadsword', main: { atk: 1 } },
  { id: 'elmo', n: 'Elmo', i: 'visored-helm', main: { def: 0.45, hp: 1 } },
  { id: 'peito', n: 'Peitoral', i: 'breastplate', main: { def: 0.8, hp: 1.6 } },
  { id: 'calcas', n: 'Calças', i: 'armored-pants', main: { def: 0.6, hp: 1.3 } },
  { id: 'botas', n: 'Botas', i: 'boots', main: { def: 0.35, hp: 0.8 } },
  { id: 'anel', n: 'Anel', i: 'ring', main: { atk: 0.35, crit: 0.02 } },
  { id: 'amuleto', n: 'Amuleto', i: 'gem-necklace', main: { hp: 1.4, atk: 0.25 } },
];
const WEAPON_NAMES = {
  guerreiro: 'Espada',
  mago: 'Cajado',
  arqueira: 'Arco',
  guardiao: 'Maça',
  sacerdotisa: 'Cetro',
  necromante: 'Foice',
  monge: 'Manopla',
  invocador: 'Grimório',
};
const BASE_NAMES = {
  elmo: ['Capuz', 'Elmo', 'Coroa'],
  peito: ['Gibão', 'Couraça', 'Peitoral'],
  calcas: ['Calças', 'Grevas', 'Perneiras'],
  botas: ['Sandálias', 'Botas', 'Escarpes'],
  anel: ['Anel', 'Aro', 'Selo'],
  amuleto: ['Pingente', 'Amuleto', 'Talismã'],
};
const MATERIALS = ['de Ferro', 'de Aço', 'Rúnico', 'de Mitril', 'Celestial', 'Abissal', 'Draconiano', 'Primordial'];
/* afixos: stat, nome do sufixo, valor base por grau de raridade (multiplicado pelo grau) */
const AFFIXES = [
  { stat: 'atk', n: 'da Força', v: 3 },
  { stat: 'hp', n: 'do Urso', v: 4 },
  { stat: 'def', n: 'da Muralha', v: 3 },
  { stat: 'crit', n: 'da Precisão', v: 1.2 },
  { stat: 'critDmg', n: 'do Carrasco', v: 6 },
  { stat: 'aspd', n: 'do Vento', v: 2 },
  { stat: 'ls', n: 'do Vampiro', v: 0.6 },
  { stat: 'xp', n: 'do Sábio', v: 3 },
  { stat: 'gold', n: 'da Ganância', v: 4 },
  { stat: 'mf', n: 'da Sorte', v: 4 },
  { stat: 'cdr', n: 'do Tempo', v: 1.2 },
  { stat: 'sk', n: 'da Maestria', v: 4 },
];
/* Conjuntos: caem de chefes. Bônus em % com 2, 4 e 6 peças (qualquer uma das 7 posições conta) */
const SETS = [
  {
    id: 'bastiao',
    n: 'Vigília do Bastião',
    c: '#9ecbff',
    b2: { def: 20, hp: 15 },
    b4: { def: 40, refl: 15 },
    b6: { hp: 40, regen: 1.5, all: 8 },
  },
  {
    id: 'dragao',
    n: 'Fúria do Dragão',
    c: '#ff7a3d',
    b2: { atk: 20 },
    b4: { critDmg: 60, aoe: 25 },
    b6: { atk: 35, crit: 10, all: 8 },
  },
  {
    id: 'arcano',
    n: 'Sussurro Arcano',
    c: '#c58cff',
    b2: { crit: 8, mpr: 40 },
    b4: { sk: 40, cdr: 10 },
    b6: { sk: 60, cdr: 12, all: 8 },
  },
  {
    id: 'ceifador',
    n: 'Mortalha do Ceifador',
    c: '#9be37c',
    b2: { atk: 10, dot: 25 },
    b4: { summ: 60, atk: 25 },
    b6: { dot: 80, hp: 20, all: 8 },
  },
  {
    id: 'tempestade',
    n: 'Passos da Tempestade',
    c: '#7fe3ff',
    b2: { aspd: 12, mspd: 10 },
    b4: { crit: 10, critDmg: 35 },
    b6: { aspd: 35, mspd: 15, all: 8 },
  },
  {
    id: 'aurora',
    n: 'Luz da Aurora',
    c: '#ffe08a',
    b2: { heal: 25, hp: 10 },
    b4: { regen: 1.5, def: 25 },
    b6: { heal: 60, hp: 30, all: 8 },
  },
  {
    id: 'pacto',
    n: 'Pacto dos Espíritos',
    c: '#7fffd4',
    b2: { summ: 35, mpr: 20 },
    b4: { summ: 70, hp: 20 },
    b6: { summ: 130, atk: 15, all: 8 },
  },
  {
    id: 'lotus',
    n: 'Lótus de Ferro',
    c: '#ff9ec8',
    b2: { atk: 12, hp: 10 },
    b4: { atk: 12, aspd: 15 },
    b6: { atk: 30, refl: 20, all: 8 },
  },
  {
    id: 'fortuna',
    n: 'Tesouro do Rei',
    c: '#ffd166',
    b2: { gold: 40, mf: 30 },
    b4: { xp: 30, gold: 80 },
    b6: { mf: 120, xp: 40, all: 8 },
  },
];
const SET_SLOTS = ['arma', 'elmo', 'peito', 'calcas', 'botas', 'anel', 'amuleto'];
/* Gemas: valor em % por nível de gema (1 a 5). 3 gemas iguais viram 1 do nível seguinte. */
const GEMS = [
  { id: 'rubi', n: 'Rubi', stat: 'atk', c: '#ff4d5e', i: 'cut-diamond' },
  { id: 'safira', n: 'Safira', stat: 'def', c: '#4d8bff', i: 'cut-diamond' },
  { id: 'esmeralda', n: 'Esmeralda', stat: 'hp', c: '#3ddc84', i: 'cut-diamond' },
  { id: 'topazio', n: 'Topázio', stat: 'crit', c: '#ffd23d', i: 'cut-diamond' },
  { id: 'ametista', n: 'Ametista', stat: 'xp', c: '#b36bff', i: 'cut-diamond' },
];
const GEM_VALUES = {
  atk: [3, 6, 10, 16, 25, 35],
  def: [3, 6, 10, 16, 25, 35],
  hp: [4, 8, 13, 20, 30, 42],
  crit: [1, 2, 3.5, 5.5, 8, 11],
  xp: [3, 6, 10, 15, 22, 31],
};
const GEM_TIERS = ['Lascada', 'Bruta', 'Lapidada', 'Perfeita', 'Imperial', 'Mítica']; // a Mítica (v58) só nasce na Forja de Gemas ou, com muita sorte, nas quests do Santuário
/* "Topázio Mítico", "Safira Mítica": o corte concorda com a pedra */
const GEM_M = { rubi: 1, topazio: 1 },
  gemaCorte = (id, t) => {
    const n = GEM_TIERS[t - 1] || '';
    return GEM_M[id] ? n.replace(/a$/, 'o') : n;
  };
/* nome do material pela quantidade: "1 Cristal Arcano", "4 Cristais Arcanos". O número pode vir formatado */
const NAO_CONTA = /^(Carvão|Mitril|Adamantita|Leite|Lã|Pó )/,
  FORA_REGRA = { Raiz: 'Raízes', Coração: 'Corações', Fantasma: 'Fantasma', Koi: 'Koi' },
  um2 = p =>
    FORA_REGRA[p] ||
    (/ão$/.test(p)
      ? p.slice(0, -2) + 'ões'
      : /[^aeiou]?[ae]l$/.test(p)
        ? p.replace(/l$/, 'is').replace(/eis$/, 'éis')
        : /ol$/.test(p)
          ? p.replace(/ol$/, 'óis')
          : /[rz]$/.test(p)
            ? p + 'es'
            : /m$/.test(p)
              ? p.replace(/m$/, 'ns')
              : p + 's');
function plural(nome) {
  if (NAO_CONTA.test(nome)) return nome;
  /* só as palavras antes de "de", "do", "da" vão para o plural: Minérios de Ferro, Pedaços da Chave do Covil */
  const [, antes, resto] = /^(.*?)( d[eoa]s? .*)?$/.exec(nome);
  return (
    antes
      .split(' ')
      .map(p => {
        const [a, b] = p.split('-');
        return b ? um2(a) + '-' + (/^[A-Z].*r$/.test(b) ? um2(b) : b) : um2(p);
      })
      .join(' ') + (resto || '')
  );
}
const matNome = (k, q) => {
  const n = MATS[k] ? MATS[k].n : k;
  return String(q) === '1' ? n : plural(n);
};
/* Forja: chance de sucesso para ir de +n para +n+1. Falha a partir de +7 pode cair 1 nível. */
const REFINE_CHANCE = [100, 95, 90, 85, 80, 70, 60, 50, 42, 35, 28, 22, 17, 12, 8];
const REFINE_BONUS = 8; // % dos atributos base do item por nível de refino
const refineCost = it => ({
  gold: Math.floor((60 + it.ilvl * 9) * Math.pow(it.ref + 1, 1.6)),
  ore: it.ref < 7 ? 'ferro' : 'mitril',
  oreN: it.ref + 1,
});

/* Pets: stat = bônus próprio (de v até 25% no nível 1.000). O ataque é igual para todos: 25% do mestre (js/game/petgear.js) */
const PETS = [
  {
    id: 'gato',
    formas: ['Sombra, Gato Ágil', 'Sombra, Pantera Noturna', 'Sombra, Felino Astral'],
    cores: ['#c58cff', '#5b2aa0', '#ffd166'],
    n: 'Sombra, o Gato',
    spr: 'm3:pet_gato',
    stat: 'gold',
    v: 6,
    g: 0.5,
    dmg: 15,
    price: 500,
    desc: 'Fareja moedas por onde passa.',
  },
  {
    id: 'raposa',
    formas: ['Rubi, Raposa Esperta', 'Rubi, Raposa de Duas Caudas', 'Rubi, Kitsune de Fogo'],
    cores: ['#ff8a3d', '#ff4d4d', '#ffd166'],
    n: 'Rubi, a Raposa',
    spr: 'm3:pet_raposa',
    stat: 'mf',
    v: 6,
    g: 0.5,
    dmg: 20,
    price: 1500,
    desc: 'Os monstros deixam cair mais itens.',
  },
  {
    id: 'urso',
    formas: ['Bolota, Urso Forte', 'Bolota, Urso de Guerra', 'Bolota, Guardião Ancestral'],
    cores: ['#c49a62', '#8a5a2b', '#f2d488'],
    n: 'Bolota, o Ursinho',
    spr: 'm3:pet_urso',
    stat: 'hp',
    v: 6,
    g: 0.5,
    dmg: 25,
    price: 4000,
    desc: 'Fofo e resistente: mais vida para você.',
  },
  {
    id: 'fada',
    formas: ['Lumi, Fada Brilhante', 'Lumi, Fada da Aurora', 'Lumi, Rainha das Fadas'],
    cores: ['#9fe8ff', '#ff6bb0', '#fff3a0'],
    n: 'Lumi, a Fadinha',
    spr: 'm3:pet_fada',
    stat: 'xp',
    v: 6,
    g: 0.5,
    dmg: 15,
    price: 9000,
    desc: 'Você ganha mais experiência.',
  },
  {
    id: 'pegaso',
    formas: ['Nimbo, Pégaso Veloz', 'Nimbo, Pégaso da Tempestade', 'Nimbo, Corcel Celestial'],
    cores: ['#cfe8ff', '#6fa8ff', '#ffd166'],
    n: 'Nimbo, o Pégaso',
    spr: 'm3:pet_pegaso',
    stat: 'aspd',
    v: 4,
    g: 0.3,
    dmg: 25,
    price: 25000,
    desc: 'Você ataca mais rápido.',
  },
  {
    id: 'dragao',
    formas: ['Faísca, Dragão Jovem', 'Faísca, Dragão Rubro', 'Faísca, Dragão Ancião'],
    cores: ['#ff7a2f', '#e5484d', '#ffd166'],
    n: 'Faísca, o Dragãozinho',
    spr: 'm3:pet_dragao',
    stat: 'critDmg',
    v: 6,
    g: 0.5,
    dmg: 45,
    price: 80000,
    desc: 'Pequeno, mas cospe fogo de verdade.',
  },
  {
    id: 'rena',
    formas: ['Cometa, Rena Saltitante', 'Cometa, Rena do Norte', 'Cometa, Rena das Estrelas'],
    cores: ['#ff6b6b', '#9fd0ff', '#fff3a0'],
    n: 'Cometa, a Rena',
    spr: 'm3:pet_rena',
    stat: 'gold',
    v: 10,
    g: 0.7,
    dmg: 30,
    price: 0,
    event: 1,
    desc: 'Pet do evento de Natal: derrote o Krampus.',
  },
  /* v59: cada um tem uma habilidade própria (esp, em js/game/petlado.js). max = até onde vai o bônus no nível 1.000 (sem max: 25%) */
  {
    id: 'lobo',
    formas: ['Brasa, Lobo em Chamas', 'Brasa, Lobo do Vulcão', 'Brasa, Senhor da Lava'],
    cores: ['#ff8a3d', '#ff4d2d', '#ffd166'],
    n: 'Brasa, o Lobo de Lava',
    spr: 'm3:pet_lobo',
    stat: 'dot',
    v: 6,
    g: 0.5,
    dmg: 35,
    price: 120000,
    esp: 'O chão pega fogo onde ele morde.',
    desc: 'Nasceu dentro de um vulcão e ainda não esfriou.',
  },
  {
    id: 'tartaruga',
    formas: ['Maré, Tartaruga das Ondas', 'Maré, Ilha Viva', 'Maré, Continente Antigo'],
    cores: ['#6ad8ff', '#3a9ae0', '#c8f4ff'],
    n: 'Maré, a Tartaruga-Ilha',
    spr: 'm3:pet_tartaruga',
    stat: 'def',
    v: 6,
    g: 0.5,
    dmg: 20,
    price: 150000,
    esp: 'Com a sua vida baixa, ela levanta um escudo.',
    desc: 'Leva uma ilhota inteira nas costas.',
  },
  {
    id: 'coruja',
    formas: ['Trovão, Coruja do Vento', 'Trovão, Coruja Elétrica', 'Trovão, Voz da Tempestade'],
    cores: ['#8ae4ff', '#5a8aff', '#fff6a0'],
    n: 'Trovão, a Coruja da Tempestade',
    spr: 'm3:pet_coruja',
    stat: 'aoe',
    v: 6,
    g: 0.5,
    dmg: 30,
    price: 200000,
    esp: 'O golpe dela salta para outros inimigos.',
    desc: 'Voa em cima da própria nuvem.',
  },
  {
    id: 'golem',
    formas: ['Cristal, Golem Polido', 'Cristal, Golem Lapidado', 'Cristal, Coração da Montanha'],
    cores: ['#ff8ad8', '#6ae8ff', '#fff3a0'],
    n: 'Cristal, o Golem de Gema',
    spr: 'm3:pet_golem',
    stat: 'hp',
    v: 6,
    g: 0.5,
    dmg: 25,
    price: 250000,
    esp: 'Encontra gemas nos monstros derrotados.',
    desc: 'As pedras das costas dele não param de crescer.',
  },
  {
    id: 'espirito',
    formas: ['Musgo, Broto da Mata', 'Musgo, Guardião Verde', 'Musgo, Avô da Floresta'],
    cores: ['#a8e06a', '#5ab84a', '#ffd0e8'],
    n: 'Musgo, o Espírito da Floresta',
    spr: 'm3:pet_espirito',
    stat: 'heal',
    v: 6,
    g: 0.5,
    dmg: 15,
    price: 300000,
    esp: 'Cura você aos poucos, o tempo todo.',
    desc: 'Onde ele pisa nasce uma flor.',
  },
  {
    id: 'corvo',
    formas: ['Vésper, Corvo do Minuto', 'Vésper, Corvo da Hora', 'Vésper, Fim dos Tempos'],
    cores: ['#b48aff', '#7a5ad0', '#ffe08a'],
    n: 'Vésper, o Corvo do Tempo',
    spr: 'm3:pet_corvo',
    stat: 'cdr',
    v: 2,
    g: 0.1,
    max: 10,
    dmg: 25,
    price: 400000,
    esp: 'De vez em quando adianta uma habilidade sua.',
    desc: 'Já viu como esta história termina.',
  },
  {
    id: 'tigre',
    formas: ['Órion, Tigre da Noite', 'Órion, Tigre das Constelações', 'Órion, Caçador Celeste'],
    cores: ['#8ad8ff', '#6a7aff', '#fff6c8'],
    n: 'Órion, o Tigre Estelar',
    spr: 'm3:pet_tigre',
    stat: 'crit',
    v: 2,
    g: 0.1,
    max: 12,
    dmg: 45,
    price: 600000,
    esp: 'Depois de um crítico seu, ele ataca na hora.',
    desc: 'As estrelas do corpo dele são de verdade.',
  },
  {
    id: 'nevasca',
    formas: ['Nevasca, Filhote Valente', 'Nevasca, Fera das Neves', 'Nevasca, Herdeira do Inverno'],
    cores: ['#9aeeff', '#6ab8ff', '#ffffff'],
    n: 'Nevasca, a Filhote do Gelo',
    spr: 'm3:pet_nevasca',
    stat: 'aspd',
    v: 4,
    g: 0.3,
    dmg: 40,
    price: 0,
    event: 1,
    quest: 'q5',
    esp: 'O golpe dela congela o alvo por um instante.',
    desc: 'Só para quem venceu o Pico do Inverno Eterno, no Santuário.',
  },
  {
    id: 'astro',
    formas: ['Astro, Luz da Torre', 'Astro, Olho do Infinito', 'Astro, Senhor das Estrelas'],
    cores: ['#6af0ff', '#a070ff', '#fff6c8'],
    n: 'Astro, o Vigia da Torre',
    spr: 'm3:pet_astro',
    stat: 'xp',
    v: 6,
    g: 0.5,
    dmg: 40,
    price: 0,
    event: 1,
    torre: 1,
    esp: 'Só ilumina o caminho: companheiro de quem subiu muito.',
    desc: 'Vem da loja da Torre Infinita.',
  },
];
const petFeedCost = lvl => Math.floor(80 * Math.pow(lvl, 1.55));
const PET_EVOLVE = [25, 50, 100]; // níveis em que o pet evolui: muda de cor, cresce, ganha aura e um nome novo

/* Profissões */
const MATS = {
  ferro: { n: 'Minério de Ferro', c: '#b0b0b8', i: 'ore' },
  mitril: { n: 'Mitril', c: '#7fd0ff', i: 'mineral-heart' },
  cristal: { n: 'Cristal Arcano', c: '#c58cff', i: 'crystal-growth' },
  erva: { n: 'Erva-Sangue', c: '#e5484d', i: 'herbs-bundle' },
  flor: { n: 'Flor-Lunar', c: '#9fb4ff', i: 'flower-twirl' },
  raiz: { n: 'Raiz Dourada', c: '#f2c94c', i: 'vine-leaf' },
  tilapia: { n: 'Tilápia', c: '#c8d8e0', i: 'fishbone' },
  truta: { n: 'Truta Prateada', c: '#d8e8f0', i: 'fishbone' },
  salmao: { n: 'Salmão Real', c: '#ff9f7a', i: 'fishbone' },
  presente: { n: 'Presente Roubado', c: '#ff4d4d', i: 'present' },
  po_lunar: { n: 'Pó Lunar', c: '#cfd6ff', i: 'crystal-growth' },
  couro_noturno: { n: 'Couro Noturno', c: '#8a6a9a', i: 'vine-leaf' },
  presa_sombria: { n: 'Presa Sombria', c: '#b07cff', i: 'ore' },
  coracao_gelo: { n: 'Coração de Gelo', c: '#9fe4ff', i: 'mineral-heart' },
  pedaco_chave: { n: 'Pedaço da Chave do Covil', c: '#e8d9a8', i: 'ore' },
  pena_trovao: { n: 'Pena Trovejante', c: '#ffe066', i: 'flower-twirl' },
};
const GATHER = {
  min: {
    n: 'Mineração',
    i: 'mining',
    time: 2600,
    drops: [
      ['carvao', 100, 1],
      ['cobre', 70, 1],
      ['ferro', 55, 4],
      ['prata', 18, 12],
      ['ouro', 5, 25],
    ],
    gem: 2,
  },
  erva: {
    n: 'Herbalismo',
    i: 'herbs-bundle',
    time: 2200,
    drops: [
      ['erva', 100, 1],
      ['flor', 60, 5],
      ['raiz', 12, 20],
    ],
  },
  pesca: {
    n: 'Pesca',
    i: 'fishing-pole',
    time: 3200,
    drops: [
      ['tilapia', 100, 1],
      ['truta', 45, 8],
      ['salmao', 12, 20],
    ],
  },
};
const RECIPES = {
  alquimia: [
    {
      id: 'ellu',
      n: 'Elixir Lunar',
      i: 'magic-potion',
      need: { po_lunar: 4, flor: 2 },
      give: { buff: { atk: 30, xp: 10 }, dur: 900000 },
      lvl: 5,
    },
    {
      id: 'elg',
      n: 'Elixir Glacial',
      i: 'magic-potion',
      need: { coracao_gelo: 1, cristal: 1 },
      give: { buff: { mf: 60 }, dur: 900000 },
      lvl: 5,
    },
    {
      id: 'eltr',
      n: 'Elixir Trovejante',
      i: 'poison-bottle',
      need: { pena_trovao: 1, raiz: 1 },
      give: { buff: { atk: 45 }, dur: 900000 },
      lvl: 5,
    },
    {
      id: 'arm',
      n: 'Arreio Noturno (peça de pet)',
      i: 'vine-leaf',
      need: { couro_noturno: 8 },
      give: { pet: 1 },
      lvl: 5,
    },
    { id: 'pv', n: 'Poção de Vida', i: 'health-potion', need: { erva: 3 }, give: { pot: 'h', n: 2 }, lvl: 1 },
    { id: 'pm', n: 'Poção de Mana', i: 'magic-potion', need: { flor: 3 }, give: { pot: 'm', n: 2 }, lvl: 1 },
    {
      id: 'elf',
      n: 'Elixir de Fúria',
      i: 'poison-bottle',
      need: { erva: 2, flor: 2, raiz: 1 },
      give: { buff: { atk: 20 }, dur: 900000 },
      lvl: 10,
    },
    {
      id: 'els',
      n: 'Elixir da Sorte',
      i: 'magic-potion',
      need: { flor: 3, raiz: 2, cristal: 1 },
      give: { buff: { mf: 40, gold: 20 }, dur: 900000 },
      lvl: 20,
    },
  ],
  culinaria: [
    {
      id: 'banq',
      n: 'Banquete Noturno',
      i: 'cooking-pot',
      need: { presa_sombria: 2, salmao: 1 },
      give: { buff: { xp: 25, mf: 30 }, dur: 900000 },
      lvl: 1,
    },
    {
      id: 'pa',
      n: 'Peixe Assado',
      i: 'fish-cooked',
      need: { tilapia: 2 },
      give: { buff: { xp: 10 }, dur: 900000 },
      lvl: 1,
    },
    {
      id: 'ens',
      n: 'Ensopado do Caçador',
      i: 'cooking-pot',
      need: { truta: 2, erva: 1 },
      give: { buff: { hp: 10, atk: 5 }, dur: 900000 },
      lvl: 8,
    },
    {
      id: 'ban',
      n: 'Banquete Real',
      i: 'cooking-pot',
      need: { salmao: 2, raiz: 1, flor: 1 },
      give: { buff: { gold: 25, xp: 15 }, dur: 1200000 },
      lvl: 18,
    },
  ],
};
const profXp = lvl => Math.floor(30 * Math.pow(lvl, 1.5));

/* Lojas */
const SHOP_TOBIAS = [
  { id: 'pv', n: 'Poção de Vida', i: 'health-potion', pot: 'h', price: L => 15 + Math.floor(L * 2.5) },
  { id: 'pm', n: 'Poção de Mana', i: 'magic-potion', pot: 'm', price: L => 15 + Math.floor(L * 2.5) },
  {
    id: 'pv10',
    n: '10 Poções de Vida',
    i: 'health-potion',
    pot: 'h',
    qty: 10,
    price: L => (15 + Math.floor(L * 2.5)) * 9,
  },
  {
    id: 'pm10',
    n: '10 Poções de Mana',
    i: 'magic-potion',
    pot: 'm',
    qty: 10,
    price: L => (15 + Math.floor(L * 2.5)) * 9,
  },
];
const SHOP_MARTA = [
  { id: 'torta', n: 'Torta de Maçã', i: 'cooking-pot', buff: { xp: 8 }, dur: 600000, price: L => 60 + L * 6 },
  { id: 'pao', n: 'Pão de Mel', i: 'cooking-pot', buff: { gold: 10 }, dur: 600000, price: L => 60 + L * 6 },
];

/* Missões diárias e semanais. ev = evento contado, n = quantidade, r = recompensa */
const DAILY_POOL = [
  { id: 'd_kill', t: 'Derrote {n} monstros', ev: 'kill', n: 80 },
  { id: 'd_floor', t: 'Suba {n} andares em dungeons', ev: 'floor', n: 3 },
  { id: 'd_boss', t: 'Derrote {n} chefe', ev: 'boss', n: 1 },
  { id: 'd_refine', t: 'Refine um item {n} vezes', ev: 'refine', n: 2 },
  { id: 'd_fish', t: 'Pesque {n} peixes', ev: 'pesca', n: 8 },
  { id: 'd_mine', t: 'Minere {n} vezes', ev: 'min', n: 8 },
  { id: 'd_herb', t: 'Colha {n} ervas', ev: 'erva', n: 8 },
  { id: 'd_craft', t: 'Crie {n} itens (alquimia ou culinária)', ev: 'craft', n: 3 },
  { id: 'd_item', t: 'Encontre {n} itens raros ou melhores', ev: 'rare', n: 3 },
];
const WEEKLY_POOL = [
  { id: 'w_kill', t: 'Derrote {n} monstros', ev: 'kill', n: 1500 },
  { id: 'w_boss', t: 'Derrote {n} chefes', ev: 'boss', n: 8 },
  { id: 'w_floor', t: 'Suba {n} andares', ev: 'floor', n: 20 },
  { id: 'w_craft', t: 'Crie {n} itens', ev: 'craft', n: 20 },
];
/* Recompensas de login (7 dias seguidos) */
const LOGIN_REWARDS = [
  { n: 'Ouro', gold: 1 },
  { n: '5 Poções de Vida', pot: 'h', q: 5 },
  { n: 'Gema aleatória', gem: 1 },
  { n: 'Ouro em dobro', gold: 2 },
  { n: '5 Poções de Mana', pot: 'm', q: 5 },
  { n: 'Item Épico', item: 3 },
  { n: 'Baú Lendário', item: 4 },
];

export {
  SETS,
  GEM_VALUES,
  GEMS,
  REFINE_BONUS,
  MATERIALS,
  BASE_NAMES,
  WEAPON_NAMES,
  AFFIXES,
  RARITIES,
  SLOTS,
  SET_SLOTS,
  MATS,
  WEEKLY_POOL,
  DAILY_POOL,
  RECIPES,
  GATHER,
  GEM_TIERS,
  gemaCorte,
  matNome,
  plural,
  profXp,
  PETS,
  PET_EVOLVE,
  REFINE_CHANCE,
  refineCost,
  LOGIN_REWARDS,
  petFeedCost,
  SHOP_MARTA,
  SHOP_TOBIAS,
};
