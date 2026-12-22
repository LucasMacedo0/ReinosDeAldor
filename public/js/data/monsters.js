/* =====================================================================
   MONSTROS
   ---------------------------------------------------------------------
   spr:  'm3:nome'   → folha em assets/mon/nome.png (arte original, gerada por arte/r3d/mons.py:
                       andar, ataque e morte nas 4 direções; tamanho do quadro em assets/mon/meta.json)
         'cu:nome'   → imagem enviada pelo ADM (Importar imagem)
   hp/atk/def/xp/gold: multiplicadores (1 = monstro comum do nível)
   spd: ms por passo (menor = mais rápido)   aspd: ms entre ataques
   scale: tamanho na tela                    range: 1 = corpo a corpo, >1 = ataca à distância
   shot: efeito do projétil quando range > 1  tint: cor da aura (opcional)
   boss: habilidades especiais do chefe (lista):
         circle → círculo vermelho no chão em volta do jogador que explode (desviável)
         ring   → onda em volta do próprio chefe
         rain   → vários círculos pequenos espalhados
         summon → invoca monstros da dungeon
   ===================================================================== */
const MONSTERS = {
  // esgotos
  rato:        { n: 'Homem-Rato', spr: 'm3:rato', hp: .8, atk: .8, def: .5, xp: 1, gold: 1, spd: 520, aspd: 1300 },
  morcego:     { n: 'Morcego das Sombras', spr: 'm3:morcego', hp: .55, atk: .7, def: .3, xp: .8, gold: .8, spd: 360, aspd: 1100, fly: 1 },
  ratazana:    { n: 'Ratazana Gigante', spr: 'm3:ratazana', hp: 1.1, atk: .9, def: .7, xp: 1.1, gold: 1, spd: 480, aspd: 1300, scale: 1.1 },
  arquirato:   { n: 'Arquirato Supremo', spr: 'm3:arquirato', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 520, aspd: 1400, scale: 1.8, tint: '#c58cff', boss: [{ k: 'circle', every: 6000, rad: 2, mult: 2.2 }, { k: 'summon', every: 12000, n: 3 }] },
  // floresta
  lobo:        { n: 'Lupino Selvagem', spr: 'm3:lobo', hp: 1, atk: 1, def: .8, xp: 1, gold: 1, spd: 380, aspd: 1100 },
  lobo_cinza:  { n: 'Lobo Cinzento', spr: 'm3:lobo_cinza', hp: .8, atk: 1.1, def: .6, xp: .9, gold: .9, spd: 330, aspd: 1000, scale: 1.2 },
  javali:      { n: 'Homem-Javali', spr: 'm3:javali', hp: 1.3, atk: 1.1, def: 1.1, xp: 1.2, gold: 1.1, spd: 460, aspd: 1300 },
  lobo_alfa:   { n: 'Alfa Uivante', spr: 'm3:lobo_alfa', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 420, aspd: 1200, scale: 1.6, tint: '#ff5a5a', boss: [{ k: 'ring', every: 5000, rad: 3, mult: 2.0 }, { k: 'summon', every: 10000, n: 3 }] },
  // covil goblin
  goblin:      { n: 'Goblin Saqueador', spr: 'm3:goblin', hp: .9, atk: 1, def: .8, xp: 1, gold: 1.3, spd: 420, aspd: 1200 },
  kobold:      { n: 'Kobold Ladrão', spr: 'm3:kobold', hp: .8, atk: .9, def: .6, xp: .9, gold: 1.5, spd: 400, aspd: 1100 },
  orc:         { n: 'Orc Brutamontes', spr: 'm3:orc', hp: 1.5, atk: 1.2, def: 1.2, xp: 1.3, gold: 1.2, spd: 500, aspd: 1400 },
  orc_chefe:   { n: 'Grokk, o Chefe Orc', spr: 'm3:orc_chefe', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 500, aspd: 1400, scale: 1.6, tint: '#ffd166', boss: [{ k: 'circle', every: 5000, rad: 2.4, mult: 2.4 }, { k: 'ring', every: 9000, rad: 3, mult: 1.8 }] },
  // cripta
  esqueleto:   { n: 'Esqueleto Antigo', spr: 'm3:esqueleto', hp: 1, atk: 1, def: 1.1, xp: 1, gold: 1, spd: 480, aspd: 1300 },
  zumbi:       { n: 'Zumbi Errante', spr: 'm3:zumbi', hp: 1.4, atk: .9, def: .8, xp: 1.1, gold: .9, spd: 620, aspd: 1400 },
  mumia:       { n: 'Múmia Amaldiçoada', spr: 'm3:mumia', hp: 1.2, atk: 1, def: 1, xp: 1.1, gold: 1.1, spd: 560, aspd: 1300 },
  rei:         { n: "Kar'thul, o Rei Ossudo", spr: 'm3:rei', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 560, aspd: 1500, scale: 1.5, tint: '#c084fc', boss: [{ k: 'ring', every: 6000, rad: 3.4, mult: 2.2 }, { k: 'rain', every: 9000, n: 5, rad: 1.4, mult: 1.8 }, { k: 'summon', every: 14000, n: 3 }] },
  // pântano
  lagarto:     { n: 'Lagarto Guerreiro', spr: 'm3:lagarto', hp: 1.1, atk: 1.1, def: 1, xp: 1, gold: 1, spd: 440, aspd: 1200 },
  sapo:        { n: 'Homem-Sapo', spr: 'm3:sapo', hp: .9, atk: 1, def: .8, xp: 1, gold: 1, spd: 420, aspd: 1100, range: 4, shot: 'poisonShot' },
  cogumelo:    { n: 'Cogumelo Venenoso', spr: 'm3:cogumelo', hp: .7, atk: 1.2, def: .5, xp: .9, gold: .9, spd: 700, aspd: 1000, scale: 1.3 },
  lamia:       { n: 'Lâmia Ancestral', spr: 'm3:lamia', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 520, aspd: 1300, scale: 1.1, tint: '#9be37c', range: 5, shot: 'poisonShot', boss: [{ k: 'rain', every: 6000, n: 6, rad: 1.4, mult: 2.0 }, { k: 'circle', every: 8000, rad: 2.6, mult: 2.4 }] },
  // minas
  minotauro:   { n: 'Minotauro', spr: 'm3:minotauro', hp: 1.5, atk: 1.3, def: 1.2, xp: 1.3, gold: 1.1, spd: 460, aspd: 1400 },
  golem:       { n: 'Golem de Pedra', spr: 'm3:golem', hp: 2, atk: 1.1, def: 1.6, xp: 1.4, gold: 1.2, spd: 680, aspd: 1600, scale: 1.2 },
  troll:       { n: 'Troll das Cavernas', spr: 'm3:troll', hp: 1.6, atk: 1.2, def: 1, xp: 1.2, gold: 1, spd: 520, aspd: 1400 },
  minotauro_rei: { n: 'Asterion, o Rei Touro', spr: 'm3:minotauro_rei', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 460, aspd: 1400, scale: 1.7, tint: '#ff7a3d', boss: [{ k: 'circle', every: 4500, rad: 2.2, mult: 2.6 }, { k: 'ring', every: 8000, rad: 3.6, mult: 2.0 }] },
  // gelo
  elemental_gelo: { n: 'Elemental de Gelo', spr: 'm3:elemental_gelo', hp: 1, atk: 1.1, def: 1, xp: 1, gold: 1, spd: 460, aspd: 1200, range: 4, shot: 'iceShot' },
  golem_gelo:  { n: 'Golem de Gelo', spr: 'm3:golem_gelo', hp: 1.8, atk: 1.1, def: 1.5, xp: 1.3, gold: 1.1, spd: 640, aspd: 1500, scale: 1.2 },
  esqueleto_gelo: { n: 'Esqueleto Gélido', spr: 'm3:esqueleto_gelo', hp: 1.1, atk: 1.1, def: 1.1, xp: 1.1, gold: 1, spd: 480, aspd: 1300 },
  gigante_gelo: { n: 'Jötun, o Gigante de Gelo', spr: 'm3:gigante_gelo', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 560, aspd: 1500, scale: 1.1, tint: '#8fd8ff', boss: [{ k: 'rain', every: 5500, n: 7, rad: 1.4, mult: 2.0 }, { k: 'ring', every: 9000, rad: 3.6, mult: 2.2 }] },
  // lava
  demonio:     { n: 'Demônio Menor', spr: 'm3:demonio', hp: 1.1, atk: 1.2, def: 1, xp: 1.1, gold: 1.1, spd: 440, aspd: 1200 },
  elemental_fogo: { n: 'Elemental de Fogo', spr: 'm3:elemental_fogo', hp: 1, atk: 1.2, def: .9, xp: 1, gold: 1, spd: 440, aspd: 1100, range: 4, shot: 'fireShot' },
  esqueleto_fogo: { n: 'Esqueleto Ardente', spr: 'm3:esqueleto_fogo', hp: 1.1, atk: 1.2, def: 1.1, xp: 1.1, gold: 1, spd: 470, aspd: 1300 },
  balrog:      { n: 'Balrog das Profundezas', spr: 'm3:balrog', scale: 1.25, hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 600, aspd: 1600, tint: '#ff5a1f', boss: [{ k: 'circle', every: 4000, rad: 2.6, mult: 2.6 }, { k: 'rain', every: 7000, n: 8, rad: 1.5, mult: 2.0 }, { k: 'ring', every: 11000, rad: 4, mult: 2.4 }] },
  // abismo
  vampiro:     { n: 'Vampiro Nobre', spr: 'm3:vampiro', hp: 1.1, atk: 1.2, def: 1, xp: 1.1, gold: 1.3, spd: 420, aspd: 1200 },
  gargula:     { n: 'Gárgula', spr: 'm3:gargula', hp: 1.3, atk: 1.1, def: 1.4, xp: 1.2, gold: 1, spd: 480, aspd: 1300, fly: 1 },
  observador:  { n: 'Observador', spr: 'm3:observador', hp: 1, atk: 1.3, def: .9, xp: 1.2, gold: 1.2, spd: 520, aspd: 1200, range: 5, shot: 'shadowShot', fly: 1 },
  serafim:     { n: 'Serafim Caído', spr: 'm3:serafim', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 520, aspd: 1400, scale: 1.15, tint: '#c58cff', range: 4, shot: 'shadowShot', boss: [{ k: 'rain', every: 5000, n: 8, rad: 1.5, mult: 2.2 }, { k: 'circle', every: 7000, rad: 2.8, mult: 2.6 }, { k: 'summon', every: 12000, n: 2 }] },
  // dragão
  draconiano:  { n: 'Draconiano', spr: 'm3:draconiano', hp: 1.3, atk: 1.3, def: 1.2, xp: 1.2, gold: 1.2, spd: 440, aspd: 1200 },
  gargula_negra: { n: 'Gárgula Negra', spr: 'm3:gargula_negra', hp: 1.4, atk: 1.2, def: 1.4, xp: 1.3, gold: 1.1, spd: 460, aspd: 1300, fly: 1 },
  cavaleiro_caos: { n: 'Cavaleiro do Caos', spr: 'm3:cavaleiro_caos', hp: 1.5, atk: 1.4, def: 1.4, xp: 1.4, gold: 1.3, spd: 460, aspd: 1300 },
  dragao:      { n: 'Ignaroth, o Dragão Ancestral', spr: 'm3:dragao', scale: 1.4, hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 560, aspd: 1500, tint: '#ff3d1f', boss: [{ k: 'circle', every: 3800, rad: 2.8, mult: 2.8 }, { k: 'rain', every: 6500, n: 9, rad: 1.6, mult: 2.2 }, { k: 'ring', every: 10000, rad: 4.2, mult: 2.6 }] },
  // evento de Natal
  floco:       { n: 'Floco Assassino', spr: 'm3:floco', hp: .7, atk: 1, def: .6, xp: 1, gold: 1.2, spd: 380, aspd: 1000, scale: 1.3, fly: 1 },
  urso_polar:  { n: 'Urso Polar Furioso', spr: 'm3:urso_polar', hp: 1.6, atk: 1.2, def: 1.2, xp: 1.3, gold: 1.2, spd: 520, aspd: 1400 },
  krampus:     { n: 'Krampus, o Ladrão do Natal', spr: 'm3:krampus', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 480, aspd: 1300, scale: 1.6, tint: '#ff4d4d', boss: [{ k: 'rain', every: 5000, n: 7, rad: 1.4, mult: 2.0 }, { k: 'summon', every: 9000, n: 3 }, { k: 'circle', every: 7000, rad: 2.4, mult: 2.4 }] },
};
