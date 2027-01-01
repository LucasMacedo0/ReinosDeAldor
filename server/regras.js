/* GERADO por tools/regras/gera.mjs — não edite. São as mesmas regras do jogo, para o servidor calcular a força de cada personagem. */
const localStorage={getItem:()=>null,setItem(){}},ADMF={},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=L=>L[0],A={},document={createElement:()=>({getContext:()=>null})};let CH=null,P=null;const PVP_EQ_LVL=100;

const COS_P={"asa_celeste":1200,"asa_dourada":1800,"asa_corvo":1200,"asa_demonio":1500,"asa_diabo":1500,"asa_ossos":1300,"asa_fogo":2000,"asa_raio":2000,"asa_gelo":1400,"asa_borboleta":1000,"asa_folhas":1300,"asa_anjo":400,"asa_morcego":400,"asa_fada":600,"asa_dragao":900,"asa_fenix":1500,"aura_ouro":300,"aura_sombra":300,"aura_gelo":300,"aura_fogo":500,"aura_arco":800,"aura_abismo":900,"aura_sangue":900,"aura_necro":900,"aura_eclipse":1400,"aura_divina":1200,"aura_celestial":1200,"aura_tempestade":1000,"aura_colosso":5000,"aura_rosa":400,"aura_esmeralda":400,"aura_nevasca":0,"asa_trovoada":0,"r_noite":0,"aura_andarilho":0,"aura_ocaso":0,"asa_horizonte":0,"r_estradas":0,"aura_areia":0,"asa_mare":0,"asa_seda":0,"aura_trovao":0,"asa_vazio":0,"aura_vazio":0,"asa_rei":0,"aura_rei":0,"asa_lua":0,"asa_mapa":0,"r_circo":0,"r_outono":0,"r_trem":0,"asa_infinito":0,"aura_infinito":0,"r_infinito":0,"asa_relogio":0,"asa_constela":0,"aura_tempo":0,"aura_galaxia":0,"r_tempo":0,"ch_relogio":0,"ch_eclipse":0,"asa_pavao":0,"asa_lanterna":0,"aura_doce":0,"aura_fogos":0,"r_lanternas":0,"r_serpentina":0,"asa_galhos":0,"asa_pipas":0,"aura_vagalumes":0,"aura_musica":0,"aura_labirinto":0,"r_vagalumes":0,"r_margaridas":0,"ch_galhos":0,"ch_pipoca":0,"ch_bobo":0,"ch_bolo":0,"asa_festa":0,"aura_festa":0,"r_confete":0,"r_magma":0,"r_vazio":0,"ch_coroa":600,"ch_festa":150,"ch_cartola":250,"ch_cozinheiro":200,"ch_rena":250,"ch_aureola":500,"ch_peixe":120,"ch_pato":180,"ch_bruxa":300,"ch_viking":400,"ch_tiara":500,"ch_chifres":400,"ch_flores":250,"ch_cogumelo":200,"ch_gato":250,"ch_pirata":350,"r_estrelas":250,"r_petalas":250,"r_fogo":400,"r_bolhas":200,"r_coracoes":300,"r_neve":200,"r_sombra":450,"r_raio":450,"r_folhas":250,"r_moedas":600,"r_arco":700,"r_almas":600,"asa_fantasma":0,"aura_cinzas":0,"aura_mare":0,"r_mare":0,"r_tinta":0,"r_caveiras":0,"r_ouro":0,"ch_gorro":0,"ch_polvo":0,"ch_almirante":0,"aura_santelmo":0,"aura_profunda":0,"aura_lua":0,"asa_arraia":0};
/* data/classes.js */
/* =====================================================================
   CLASSES, ESPECIALIZAÇÕES, HABILIDADES E RODAS DE HABILIDADE
   ---------------------------------------------------------------------
   Tipos de habilidade (campo k):
     hit     golpe/projétil num alvo         (mult, range)
     multi   vários projéteis/alvos          (mult, n, range)
     chain   raio que pula entre alvos       (mult, n, range)
     line    disparo que atravessa em linha  (mult, range)
     aoe     área em volta do herói          (mult, rad)
     aoeT    área em volta do alvo           (mult, rad, range)
     zone    área que causa dano por tempo   (mult por tique, rad, dur, tick, range)
     dot     dano por tempo no alvo          (mult por tique, dur, tick, range)
     leech   golpe que cura parte do dano    (mult, heal, range)
     dash    avança até o alvo e golpeia     (mult, range)
     heal    cura % da vida máxima           (pct)
     hot     cura % por tempo                (pct por tique, dur, tick)
     shield  escudo que absorve dano         (pct da vida, dur)
     buff    bônus temporário                (b:{atributo:valor}, dur)
     summon  invoca aliados                  (what, count, dur, max)
   tag: especialização que a habilidade favorece (+50% de efeito e -20% de recarga)
   fx:  efeito visual (veja FX em engine.js)
   ===================================================================== */
const UNLOCK = [1, 2, 4, 6, 9, 12, 16, 20, 25, 30];
const sk = list => list.map((s, i) => ({ lvl: UNLOCK[i], range: 1, ...s }));

const CLASSES = {
  guerreiro: {
    nome: 'Guerreiro',
    bt: 'male',
    anim: 'slash',
    papel: 'Dano corpo a corpo',
    res: 'Mana',
    range: 1,
    aspd: 950,
    desc: 'Luta de perto com armas pesadas. Avança no inimigo e acerta vários de uma vez.',
    base: { hp: 140, mp: 40, atk: 12, def: 6 },
    grow: { hp: 22, mp: 3, atk: 2.3, def: 1.2 },
    cores: { chest: '#8f96a3', legs: '#5d6270', feet: '#4b505c', acc: '#8b2323', hair: '#c49a62' },
    proj: null,
    specs: [
      {
        id: 'furia',
        n: 'Ruína',
        i: 'enrage',
        c: '#ff5a2e',
        desc: 'Golpes lentos e pesados, com muito dano crítico.',
        b: { atk: 10, critDmg: 30 },
      },
      {
        id: 'armas',
        n: 'Mestre de Armas',
        i: 'crossed-sabres',
        c: '#9cc8ff',
        desc: 'Faz o alvo sangrar e finaliza quem está com pouca vida.',
        b: { crit: 8, dot: 30 },
      },
      {
        id: 'gladiador',
        n: 'Gladiador',
        i: 'sword-spin',
        c: '#ffd166',
        desc: 'Golpes em volta do herói. Bom contra grupos.',
        b: { aoe: 20, ls: 4 },
      },
    ],
    skills: sk([
      {
        id: 'g1',
        n: 'Golpe Pesado',
        i: 'broadsword',
        k: 'hit',
        mult: 1.5,
        mp: 4,
        cd: 1000,
        fx: 'slash',
        tag: 'furia',
        desc: 'Um golpe esmagador no alvo.',
      },
      {
        id: 'g2',
        n: 'Investida',
        i: 'charging-bull',
        k: 'dash',
        mult: 1.7,
        mp: 10,
        cd: 8000,
        range: 6,
        fx: 'dash',
        tag: 'gladiador',
        desc: 'Avança até o inimigo e o atropela.',
      },
      {
        id: 'g3',
        n: 'Corte Sangrento',
        i: 'bloody-sword',
        k: 'dot',
        mult: 0.45,
        dur: 6000,
        tick: 1000,
        mp: 10,
        cd: 6000,
        fx: 'bleed',
        tag: 'armas',
        desc: 'Abre uma ferida que sangra por 6 s.',
      },
      {
        id: 'g4',
        n: 'Redemoinho de Aço',
        i: 'sword-spin',
        k: 'aoe',
        mult: 1.7,
        rad: 1.6,
        mp: 14,
        cd: 6000,
        fx: 'whirl',
        tag: 'gladiador',
        desc: 'Gira a lâmina atingindo todos em volta.',
      },
      {
        id: 'g5',
        n: 'Grito de Guerra',
        i: 'shouting',
        k: 'buff',
        b: { atk: 25 },
        dur: 10000,
        mp: 12,
        cd: 25000,
        fx: 'warcry',
        tag: 'furia',
        desc: '+25% de ataque por 10 s.',
      },
      {
        id: 'g6',
        n: 'Execução',
        i: 'decapitation',
        k: 'hit',
        mult: 3.4,
        exec: 2,
        mp: 16,
        cd: 10000,
        fx: 'execute',
        tag: 'armas',
        desc: 'Dano dobrado em alvos com menos de 30% de vida.',
      },
      {
        id: 'g7',
        n: 'Terremoto',
        i: 'earth-crack',
        k: 'aoe',
        mult: 2.3,
        rad: 2.6,
        slow: 1,
        mp: 22,
        cd: 14000,
        fx: 'quake',
        tag: 'gladiador',
        desc: 'Racha o chão e desacelera os inimigos.',
      },
      {
        id: 'g8',
        n: 'Fúria Sanguinária',
        i: 'bleeding-heart',
        k: 'buff',
        b: { aspd: 40, ls: 10 },
        dur: 8000,
        mp: 18,
        cd: 30000,
        fx: 'bloodrage',
        tag: 'furia',
        desc: '+40% de velocidade de ataque e roubo de vida.',
      },
      {
        id: 'g9',
        n: 'Lâminas Gêmeas',
        i: 'crossed-swords',
        k: 'multi',
        mult: 1.2,
        cnt: 3,
        same: 1,
        mp: 16,
        cd: 9000,
        fx: 'twinslash',
        tag: 'armas',
        desc: 'Três cortes rápidos no mesmo alvo.',
      },
      {
        id: 'g10',
        n: 'Ira do Titã',
        i: 'muscle-up',
        k: 'aoe',
        mult: 5.2,
        rad: 3.4,
        mp: 35,
        cd: 45000,
        fx: 'titan',
        tag: '',
        desc: 'Salta e despenca como um titã.',
      },
    ]),
  },
  mago: {
    nome: 'Mago',
    bt: 'male',
    anim: 'cast',
    papel: 'Dano mágico à distância',
    res: 'Mana',
    range: 5,
    aspd: 1100,
    desc: 'Ataca de longe com fogo, gelo ou energia. Bate forte, mas aguenta pouco.',
    base: { hp: 85, mp: 140, atk: 11, def: 2 },
    grow: { hp: 10, mp: 16, atk: 2.6, def: 0.55 },
    cores: { chest: '#2f4fa8', legs: '#2a2f5a', feet: '#4a3a2a', acc: '#2440a0', hair: '#e8e8e8' },
    proj: 'arcaneBasic',
    specs: [
      {
        id: 'fogo',
        n: 'Fogo',
        i: 'fire-wave',
        c: '#ff7a2f',
        desc: 'Queimaduras, meteoros e infernos.',
        b: { atk: 12, dot: 25 },
      },
      {
        id: 'gelo',
        n: 'Gelo',
        i: 'snowflake-2',
        c: '#8fd8ff',
        desc: 'Deixa os inimigos lentos e protege o mago.',
        b: { def: 15, hp: 10 },
      },
      {
        id: 'arcano',
        n: 'Arcano',
        i: 'orb-wand',
        c: '#c58cff',
        desc: 'Muito crítico e a mana volta rápido.',
        b: { crit: 10, mpr: 50 },
      },
    ],
    skills: sk([
      {
        id: 'm1',
        n: 'Bola de Fogo',
        i: 'fireball',
        k: 'hit',
        mult: 1.5,
        range: 6,
        mp: 4,
        cd: 1000,
        fx: 'fireball',
        tag: 'fogo',
        desc: 'Explode no alvo em chamas.',
      },
      {
        id: 'm2',
        n: 'Lança de Gelo',
        i: 'ice-bolt',
        k: 'hit',
        mult: 2.0,
        slow: 1,
        range: 6,
        mp: 12,
        cd: 3000,
        fx: 'frostbolt',
        tag: 'gelo',
        desc: 'Perfura e desacelera.',
      },
      {
        id: 'm3',
        n: 'Mísseis Arcanos',
        i: 'magic-swirl',
        k: 'multi',
        mult: 1.0,
        cnt: 4,
        range: 6,
        mp: 16,
        cd: 4000,
        fx: 'arcane',
        tag: 'arcano',
        desc: 'Quatro mísseis teleguiados.',
      },
      {
        id: 'm4',
        n: 'Nova Congelante',
        i: 'frozen-orb',
        k: 'aoe',
        mult: 1.9,
        rad: 2.2,
        slow: 1,
        mp: 20,
        cd: 9000,
        fx: 'frostnova',
        tag: 'gelo',
        desc: 'Explosão de gelo em volta do mago.',
      },
      {
        id: 'm5',
        n: 'Chuva de Meteoros',
        i: 'meteor-impact',
        k: 'zone',
        mult: 1.3,
        rad: 2,
        dur: 2000,
        tick: 500,
        range: 6,
        mp: 26,
        cd: 14000,
        fx: 'meteor',
        tag: 'fogo',
        desc: 'Meteoros caem sobre a área.',
      },
      {
        id: 'm6',
        n: 'Raio Encadeado',
        i: 'lightning-arc',
        k: 'chain',
        mult: 1.7,
        cnt: 5,
        range: 6,
        mp: 20,
        cd: 8000,
        fx: 'lightning',
        tag: 'arcano',
        desc: 'Salta entre até 5 inimigos.',
      },
      {
        id: 'm7',
        n: 'Nevasca',
        i: 'snowflake-2',
        k: 'zone',
        mult: 0.8,
        rad: 2.6,
        dur: 4000,
        tick: 500,
        slow: 1,
        range: 6,
        mp: 30,
        cd: 18000,
        fx: 'blizzard',
        tag: 'gelo',
        desc: 'Tempestade de gelo contínua.',
      },
      {
        id: 'm8',
        n: 'Explosão Arcana',
        i: 'laser-burst',
        k: 'aoe',
        mult: 2.9,
        rad: 3,
        mp: 32,
        cd: 16000,
        fx: 'arcaneburst',
        tag: 'arcano',
        desc: 'Liberação violenta de energia.',
      },
      {
        id: 'm9',
        n: 'Inferno',
        i: 'flame',
        k: 'zone',
        mult: 1.0,
        rad: 2.2,
        dur: 5000,
        tick: 500,
        range: 6,
        mp: 34,
        cd: 22000,
        fx: 'inferno',
        tag: 'fogo',
        desc: 'O chão vira um mar de fogo.',
      },
      {
        id: 'm10',
        n: 'Cometa Primordial',
        i: 'comet-spark',
        k: 'aoeT',
        mult: 7.0,
        rad: 3,
        range: 7,
        mp: 50,
        cd: 50000,
        fx: 'comet',
        tag: '',
        desc: 'Um cometa colossal desce dos céus.',
      },
    ]),
  },
  arqueira: {
    nome: 'Arqueira',
    bt: 'female',
    anim: 'shoot',
    papel: 'Dano físico à distância',
    res: 'Mana',
    range: 5,
    aspd: 780,
    desc: 'Ataca de longe com o arco. Pode focar em um alvo, em grupos ou em roubar vida.',
    base: { hp: 100, mp: 70, atk: 11, def: 3 },
    grow: { hp: 14, mp: 7, atk: 2.4, def: 0.75 },
    cores: { chest: '#3f6b35', legs: '#5a4630', feet: '#4a3626', acc: '#2f5a2a', hair: '#b4462a' },
    proj: 'arrow',
    specs: [
      {
        id: 'precisao',
        n: 'Precisão',
        i: 'arrow-scope',
        c: '#fde68a',
        desc: 'Um tiro por vez, de longe, com muito crítico.',
        b: { crit: 12, critDmg: 25 },
      },
      {
        id: 'tempestade',
        n: 'Tempestade',
        i: 'striking-arrows',
        c: '#7fc8ff',
        desc: 'Muitas flechas ao mesmo tempo. Boa contra grupos.',
        b: { aspd: 15, aoe: 20 },
      },
      {
        id: 'selvagem',
        n: 'Sombria',
        i: 'eclipse',
        c: '#a884ff',
        desc: 'Rouba vida e finaliza quem está fraco.',
        b: { atk: 10, ls: 2 },
      },
    ],
    skills: sk([
      {
        id: 'a1',
        n: 'Tiro Certeiro',
        i: 'arrow-scope',
        k: 'hit',
        mult: 1.5,
        range: 6,
        mp: 4,
        cd: 1000,
        fx: 'arrowPower',
        tag: 'precisao',
        desc: 'Uma flecha carregada de força.',
      },
      {
        id: 'a2',
        n: 'Flecha Venenosa',
        i: 'poison-bottle',
        k: 'dot',
        mult: 0.55,
        dur: 6000,
        tick: 1000,
        range: 6,
        mp: 10,
        cd: 5000,
        fx: 'arrowPoison',
        tag: 'selvagem',
        desc: 'Envenena o alvo por 6 s.',
      },
      {
        id: 'a3',
        n: 'Disparo Múltiplo',
        i: 'striking-arrows',
        k: 'multi',
        mult: 1.15,
        cnt: 5,
        range: 6,
        mp: 14,
        cd: 6000,
        fx: 'multishot',
        tag: 'tempestade',
        desc: 'Cinco flechas em alvos diferentes.',
      },
      {
        id: 'a4',
        n: 'Passo Ágil',
        i: 'sprint',
        k: 'buff',
        b: { aspd: 25, spd: 1 },
        dur: 6000,
        mp: 10,
        cd: 15000,
        fx: 'agility',
        tag: '',
        desc: 'Mais velocidade de movimento e ataque.',
      },
      {
        id: 'a5',
        n: 'Chuva de Flechas',
        i: 'arrow-cluster',
        k: 'zone',
        mult: 0.9,
        rad: 2,
        dur: 3000,
        tick: 500,
        range: 6,
        mp: 20,
        cd: 12000,
        fx: 'arrowRain',
        tag: 'tempestade',
        desc: 'Uma nuvem de flechas despenca.',
      },
      {
        id: 'a6',
        n: 'Tiro Perfurante',
        i: 'broadhead-arrow',
        k: 'line',
        mult: 2.7,
        range: 8,
        mp: 16,
        cd: 9000,
        fx: 'pierce',
        tag: 'precisao',
        desc: 'Atravessa todos em linha reta.',
      },
      {
        id: 'a7',
        n: 'Chamado da Fera',
        i: 'wolf-howl',
        k: 'summon',
        what: 'lobo_esp',
        count: 1,
        max: 2,
        dur: 20000,
        mp: 22,
        cd: 25000,
        fx: 'summonBeast',
        tag: 'selvagem',
        desc: 'Invoca um lobo espiritual.',
      },
      {
        id: 'a8',
        n: 'Flecha Explosiva',
        i: 'flaming-arrow',
        k: 'aoeT',
        mult: 2.5,
        rad: 1.6,
        range: 6,
        mp: 20,
        cd: 10000,
        fx: 'arrowBomb',
        tag: 'tempestade',
        desc: 'Explode ao atingir.',
      },
      {
        id: 'a9',
        n: 'Olho de Águia',
        i: 'eagle-emblem',
        k: 'buff',
        b: { crit: 25, critDmg: 40 },
        dur: 10000,
        mp: 16,
        cd: 30000,
        fx: 'eagle',
        tag: 'precisao',
        desc: '+25% de crítico por 10 s.',
      },
      {
        id: 'a10',
        n: 'Tempestade Estelar',
        i: 'falling-star',
        k: 'zone',
        mult: 1.6,
        rad: 3,
        dur: 5000,
        tick: 500,
        range: 7,
        mp: 45,
        cd: 50000,
        fx: 'starstorm',
        tag: '',
        desc: 'Flechas de luz caem como estrelas.',
      },
    ]),
  },
  guardiao: {
    nome: 'Guardião',
    bt: 'male',
    anim: 'slash',
    papel: 'Tanque',
    res: 'Mana',
    range: 1,
    aspd: 1100,
    desc: 'A classe que mais aguenta dano. Protege o grupo com escudo e armadura.',
    base: { hp: 190, mp: 50, atk: 9, def: 10 },
    grow: { hp: 30, mp: 4, atk: 1.9, def: 2.0 },
    cores: { chest: '#b9a45a', legs: '#6e6650', feet: '#5a5240', acc: '#e6e0d0', hair: '#6b4a2b' },
    proj: null,
    specs: [
      {
        id: 'bastiao',
        n: 'Bastião',
        i: 'checked-shield',
        c: '#c9d1d9',
        desc: 'Defesa máxima, praticamente imortal.',
        b: { def: 25, hp: 15 },
      },
      {
        id: 'vinganca',
        n: 'Vingança',
        i: 'shield-reflect',
        c: '#ff5a5a',
        desc: 'Devolve parte do dano para quem ataca.',
        b: { refl: 10, atk: 10 },
      },
      {
        id: 'juramento',
        n: 'Juramento Sagrado',
        i: 'sun-radiations',
        c: '#ffe08a',
        desc: 'Defende e cura com magia de luz.',
        b: { heal: 30, hp: 10 },
      },
    ],
    skills: sk([
      {
        id: 't1',
        n: 'Golpe de Escudo',
        i: 'shield-bash',
        k: 'hit',
        mult: 1.5,
        slow: 1,
        mp: 4,
        cd: 1000,
        fx: 'shieldbash',
        tag: 'bastiao',
        desc: 'Atordoa e desacelera.',
      },
      {
        id: 't2',
        n: 'Martelo Justo',
        i: 'thor-hammer',
        k: 'hit',
        mult: 2.3,
        mp: 10,
        cd: 4000,
        fx: 'hammer',
        tag: 'juramento',
        desc: 'Um martelo de luz desce no alvo.',
      },
      {
        id: 't3',
        n: 'Muralha de Ferro',
        i: 'checked-shield',
        k: 'buff',
        b: { def: 60 },
        dur: 8000,
        mp: 12,
        cd: 20000,
        fx: 'ironwall',
        tag: 'bastiao',
        desc: '+60% de defesa por 8 s.',
      },
      {
        id: 't4',
        n: 'Provocação',
        i: 'shouting',
        k: 'aoe',
        mult: 1.3,
        rad: 2.4,
        pull: 1,
        mp: 12,
        cd: 8000,
        fx: 'taunt',
        tag: 'vinganca',
        desc: 'Puxa e fere todos por perto.',
      },
      {
        id: 't5',
        n: 'Espinhos Retaliadores',
        i: 'thorn-helix',
        k: 'buff',
        b: { refl: 35 },
        dur: 10000,
        mp: 14,
        cd: 25000,
        fx: 'thorns',
        tag: 'vinganca',
        desc: 'Reflete 35% do dano recebido.',
      },
      {
        id: 't6',
        n: 'Consagração',
        i: 'holy-symbol',
        k: 'zone',
        self: 1,
        mult: 0.7,
        heal: 2.5,
        rad: 2.2,
        dur: 6000,
        tick: 1000,
        mp: 20,
        cd: 15000,
        fx: 'consecrate',
        tag: 'juramento',
        desc: 'Chão sagrado que fere e cura.',
      },
      {
        id: 't7',
        n: 'Escudo Sagrado',
        i: 'winged-shield',
        k: 'shield',
        pct: 35,
        dur: 10000,
        mp: 18,
        cd: 25000,
        fx: 'holyshield',
        tag: 'juramento',
        desc: 'Absorve 35% da vida em dano.',
      },
      {
        id: 't8',
        n: 'Represália',
        i: 'mailed-fist',
        k: 'hit',
        mult: 2.0,
        missing: 4,
        mp: 14,
        cd: 10000,
        fx: 'retaliate',
        tag: 'vinganca',
        desc: 'Mais forte quanto mais ferido você está.',
      },
      {
        id: 't9',
        n: 'Fortaleza Inabalável',
        i: 'castle',
        k: 'buff',
        b: { def: 100, regen: 2 },
        dur: 8000,
        mp: 22,
        cd: 40000,
        fx: 'fortress',
        tag: 'bastiao',
        desc: 'Defesa dobrada e regeneração.',
      },
      {
        id: 't10',
        n: 'Julgamento Celestial',
        i: 'sunbeams',
        k: 'aoe',
        mult: 4.6,
        rad: 3.4,
        mp: 35,
        cd: 45000,
        fx: 'judgement',
        tag: '',
        desc: 'Pilares de luz caem ao redor.',
      },
    ]),
  },
  sacerdotisa: {
    nome: 'Sacerdotisa',
    bt: 'female',
    anim: 'cast',
    papel: 'Cura e suporte',
    res: 'Mana',
    range: 5,
    aspd: 1050,
    desc: 'Cura a si e ao grupo. Também ataca com luz, plantas ou magia da lua.',
    base: { hp: 105, mp: 130, atk: 9, def: 3 },
    grow: { hp: 14, mp: 14, atk: 2.1, def: 0.8 },
    cores: { chest: '#e8e2d0', legs: '#8a8070', feet: '#c9a227', acc: '#d9b45a', hair: '#e2c27a' },
    proj: 'holyBasic',
    specs: [
      { id: 'luz', n: 'Luz', i: 'sun', c: '#ffe08a', desc: 'As maiores curas do jogo.', b: { heal: 30, def: 10 } },
      {
        id: 'natureza',
        n: 'Natureza',
        i: 'vine-leaf',
        c: '#86efac',
        desc: 'Regeneração constante e espinhos.',
        b: { hp: 12, dot: 30 },
      },
      {
        id: 'lua',
        n: 'Lua',
        i: 'moon',
        c: '#c8d0ff',
        desc: 'Mais ataque e crítico, com menos cura.',
        b: { crit: 10, atk: 15 },
      },
    ],
    skills: sk([
      {
        id: 's1',
        n: 'Castigo Sagrado',
        i: 'sun-radiations',
        k: 'hit',
        mult: 1.5,
        range: 6,
        mp: 4,
        cd: 1000,
        fx: 'smite',
        tag: 'luz',
        desc: 'Raio de luz no inimigo.',
      },
      {
        id: 's2',
        n: 'Cura',
        i: 'healing',
        k: 'heal',
        pct: 30,
        mp: 14,
        cd: 6000,
        fx: 'heal',
        tag: 'luz',
        desc: 'Cura 30% da vida.',
      },
      {
        id: 's3',
        n: 'Espinhos da Floresta',
        i: 'thorn-helix',
        k: 'dot',
        mult: 0.6,
        dur: 8000,
        tick: 1000,
        range: 6,
        mp: 12,
        cd: 5000,
        fx: 'thornsDot',
        tag: 'natureza',
        desc: 'Vinhas espinhosas prendem o alvo.',
      },
      {
        id: 's4',
        n: 'Raio Lunar',
        i: 'moon-orbit',
        k: 'hit',
        mult: 2.5,
        range: 6,
        mp: 14,
        cd: 4000,
        fx: 'moonbeam',
        tag: 'lua',
        desc: 'Um feixe de luar desce do céu.',
      },
      {
        id: 's5',
        n: 'Rejuvenescer',
        i: 'leaf-swirl',
        k: 'hot',
        pct: 4,
        dur: 8000,
        tick: 1000,
        mp: 16,
        cd: 15000,
        fx: 'rejuv',
        tag: 'natureza',
        desc: 'Cura 4% por segundo por 8 s.',
      },
      {
        id: 's6',
        n: 'Chuva de Estrelas',
        i: 'star-swirl',
        k: 'zone',
        mult: 1.0,
        rad: 2.2,
        dur: 3000,
        tick: 500,
        range: 6,
        mp: 24,
        cd: 12000,
        fx: 'starfall',
        tag: 'lua',
        desc: 'Estrelas caem sobre a área.',
      },
      {
        id: 's7',
        n: 'Égide Divina',
        i: 'angel-outfit',
        k: 'shield',
        pct: 40,
        dur: 10000,
        mp: 20,
        cd: 25000,
        fx: 'aegis',
        tag: 'luz',
        desc: 'Escudo de luz de 40% da vida.',
      },
      {
        id: 's8',
        n: 'Fúria da Natureza',
        i: 'oak-leaf',
        k: 'aoeT',
        mult: 2.5,
        rad: 2.2,
        slow: 1,
        range: 6,
        mp: 26,
        cd: 14000,
        fx: 'natureWrath',
        tag: 'natureza',
        desc: 'Raízes explodem do chão.',
      },
      {
        id: 's9',
        n: 'Eclipse',
        i: 'eclipse',
        k: 'buff',
        b: { atk: 35, crit: 10 },
        dur: 10000,
        mp: 20,
        cd: 30000,
        fx: 'eclipse',
        tag: 'lua',
        desc: '+35% de dano por 10 s.',
      },
      {
        id: 's10',
        n: 'Ascensão',
        i: 'angel-wings',
        k: 'aoe',
        mult: 4.0,
        rad: 3.4,
        healPct: 100,
        mp: 50,
        cd: 60000,
        fx: 'ascension',
        tag: '',
        desc: 'Cura total e explosão divina.',
      },
    ]),
  },
  necromante: {
    nome: 'Necromante',
    bt: 'male',
    anim: 'cast',
    papel: 'Mortos e maldições',
    res: 'Mana',
    range: 5,
    aspd: 1100,
    desc: 'Chama esqueletos, envenena e rouba vida. Bom para o modo Idle.',
    base: { hp: 95, mp: 120, atk: 10, def: 3 },
    grow: { hp: 12, mp: 13, atk: 2.4, def: 0.7 },
    cores: { chest: '#2b2633', legs: '#1f1c26', feet: '#2a2420', acc: '#3a2f4a', hair: '#2a2a2a' },
    proj: 'shadowBasic',
    specs: [
      {
        id: 'ossos',
        n: 'Ossos',
        i: 'skeleton',
        c: '#e8e2d0',
        desc: 'Chama esqueletos que lutam por você.',
        b: { summ: 50, def: 10 },
      },
      {
        id: 'praga',
        n: 'Praga',
        i: 'biohazard',
        c: '#9be37c',
        desc: 'Venenos e nuvens pútridas.',
        b: { dot: 40, aoe: 10 },
      },
      {
        id: 'sangue',
        n: 'Sangue',
        i: 'heart-drop',
        c: '#e5484d',
        desc: 'Rouba vida e bate mais forte quando está ferido.',
        b: { ls: 6, hp: 10 },
      },
    ],
    skills: sk([
      {
        id: 'n1',
        n: 'Lança de Osso',
        i: 'bone-knife',
        k: 'hit',
        mult: 1.5,
        range: 6,
        mp: 4,
        cd: 1000,
        fx: 'bonespear',
        tag: 'ossos',
        desc: 'Um osso afiado atravessa o alvo.',
      },
      {
        id: 'n2',
        n: 'Erguer Esqueleto',
        i: 'raise-skeleton',
        k: 'summon',
        what: 'esq_aliado',
        count: 1,
        max: 3,
        dur: 30000,
        mp: 16,
        cd: 6000,
        fx: 'raise',
        tag: 'ossos',
        desc: 'Ergue um esqueleto guerreiro.',
      },
      {
        id: 'n3',
        n: 'Praga',
        i: 'biohazard',
        k: 'dot',
        mult: 0.7,
        dur: 8000,
        tick: 1000,
        range: 6,
        mp: 12,
        cd: 4000,
        fx: 'plague',
        tag: 'praga',
        desc: 'Doença que consome o alvo.',
      },
      {
        id: 'n4',
        n: 'Drenar Vida',
        i: 'heart-drop',
        k: 'leech',
        mult: 1.7,
        heal: 50,
        range: 6,
        mp: 14,
        cd: 5000,
        fx: 'drain',
        tag: 'sangue',
        desc: 'Rouba vida do inimigo.',
      },
      {
        id: 'n5',
        n: 'Nuvem Pútrida',
        i: 'poison-gas',
        k: 'zone',
        mult: 0.75,
        rad: 2.2,
        dur: 4000,
        tick: 500,
        range: 6,
        mp: 22,
        cd: 12000,
        fx: 'poisonCloud',
        tag: 'praga',
        desc: 'Gás tóxico na área.',
      },
      {
        id: 'n6',
        n: 'Explosão de Cadáver',
        i: 'explosion-rays',
        k: 'aoeT',
        mult: 2.7,
        rad: 2.2,
        range: 6,
        mp: 22,
        cd: 9000,
        fx: 'corpseBoom',
        tag: 'ossos',
        desc: 'Detona restos mortais.',
      },
      {
        id: 'n7',
        n: 'Pacto de Sangue',
        i: 'blood',
        k: 'buff',
        b: { atk: 40, ls: 8 },
        cost: 10,
        dur: 10000,
        mp: 10,
        cd: 25000,
        fx: 'bloodpact',
        tag: 'sangue',
        desc: 'Troca 10% da vida por +40% de dano.',
      },
      {
        id: 'n8',
        n: 'Ceifar',
        i: 'scythe',
        k: 'aoe',
        mult: 2.3,
        rad: 1.8,
        leech: 20,
        mp: 18,
        cd: 8000,
        fx: 'reap',
        tag: 'sangue',
        desc: 'Corte em arco que drena vida.',
      },
      {
        id: 'n9',
        n: 'Exército dos Mortos',
        i: 'skeleton',
        k: 'summon',
        what: 'esq_aliado',
        count: 4,
        max: 7,
        dur: 20000,
        mp: 36,
        cd: 45000,
        fx: 'army',
        tag: 'ossos',
        desc: 'Quatro esqueletos de uma vez.',
      },
      {
        id: 'n10',
        n: 'Apocalipse Sombrio',
        i: 'death-skull',
        k: 'zone',
        mult: 1.8,
        rad: 3.2,
        dur: 5000,
        tick: 500,
        range: 7,
        mp: 50,
        cd: 55000,
        fx: 'apocalypse',
        tag: '',
        desc: 'Caveiras chovem dos céus.',
      },
    ]),
  },
};

/* Aliados invocados (esqueletos do necromante, lobo da arqueira) */
const ALLIES = {
  esq_aliado: { n: 'Esqueleto Servo', spr: 'm3:esqueleto', scale: 0.85, atkPct: 35, hpPct: 40, tint: '#9fd0ff' },
  lobo_esp: { n: 'Lobo Espiritual', spr: 'm3:lobo_cinza', scale: 1, atkPct: 60, hpPct: 60, tint: '#9be37c' },
};

/* ---------------- RODAS DE HABILIDADE ----------------
   Anel 1: igual para a classe. Anéis 2 e 3: próprios da especialização.
   stat: hp, atk, def, crit, critDmg, aspd, ls (roubo de vida), refl, heal, dot, aoe, summ, mpr, xp, gold, mf (sorte), cdr, sk (dano das habilidades da especialização)
   v = bônus por ponto, max = pontos máximos. O centro (Maestria) não tem limite. */
const WHEEL_RING1 = [
  { id: 'w_hp', n: 'Vigor', stat: 'hp', v: 2, max: 25, i: 'heart-plus' },
  { id: 'w_atk', n: 'Força', stat: 'atk', v: 2, max: 25, i: 'fist' },
  { id: 'w_def', n: 'Couraça', stat: 'def', v: 2, max: 25, i: 'shield' },
  { id: 'w_crit', n: 'Precisão', stat: 'crit', v: 0.4, max: 25, i: 'crosshair' },
  { id: 'w_mp', n: 'Fluxo', stat: 'mpr', v: 4, max: 15, i: 'water-drop' },
  { id: 'w_aspd', n: 'Agilidade', stat: 'aspd', v: 2, stat2: 'mspd', v2: 2, max: 20, i: 'sprint' },
  { id: 'w_mspd', n: 'Passos Leves', stat: 'mspd', v: 1.5, max: 20, i: 'boots' },
];
/* nós de velocidade iguais para todas as especializações (anéis 2 e 3) */
const WHEEL_SPEED = {
  2: [
    { id: 'w2_aspd', n: 'Ritmo de Combate', stat: 'aspd', v: 1, max: 20, i: 'lightning-arc' },
    { id: 'w2_mspd', n: 'Vento nos Pés', stat: 'mspd', v: 1, max: 20, i: 'boots' },
  ],
  3: [
    { id: 'w3_aspd', n: 'Frenesi', stat: 'aspd', v: 1.2, max: 25, i: 'lightning-storm' },
    { id: 'w3_mspd', n: 'Asas de Hermes', stat: 'mspd', v: 1.2, max: 25, i: 'angel-wings' },
  ],
};
const SPEC_WHEELS = {
  furia: [
    ['Sede de Sangue', 'critDmg', 3, 25, 'enrage'],
    ['Massacre', 'sk', 3, 25, 'broadsword'],
    ['Fio Negro', 'atk', 2, 25, 'muscle-up'],
    ['Ímpeto', 'aspd', 1, 20, 'sprint'],
    ['Couro Grosso', 'hp', 2, 20, 'heart-plus'],
    ['Carnificina', 'ls', 0.3, 20, 'bleeding-heart'],
    ['Golpe Final', 'critDmg', 4, 30, 'decapitation'],
    ['Maldição Eterna', 'sk', 4, 30, 'enrage'],
    ['Dominação', 'atk', 3, 30, 'strong'],
    ['Cobiça', 'gold', 3, 20, 'two-coins'],
    ['Instinto', 'crit', 0.5, 30, 'crosshair'],
    ['Veterano', 'xp', 2, 20, 'star-medal'],
  ],
  armas: [
    ['Fio da Navalha', 'crit', 0.6, 25, 'crossed-sabres'],
    ['Hemorragia', 'dot', 3, 25, 'bloody-sword'],
    ['Maestria', 'sk', 3, 25, 'swords-emblem'],
    ['Guarda Alta', 'def', 2, 20, 'shield'],
    ['Recuperação', 'cdr', 0.6, 20, 'sands-of-time'],
    ['Talho', 'critDmg', 3, 20, 'sword-wound'],
    ['Executor', 'sk', 4, 30, 'decapitation'],
    ['Veias Abertas', 'dot', 4, 30, 'blood'],
    ['Mão Firme', 'crit', 0.6, 30, 'crosshair'],
    ['Sorte', 'mf', 3, 20, 'dice-six-faces-six'],
    ['Lâmina Viva', 'atk', 3, 30, 'energy-sword'],
    ['Estudo', 'xp', 2, 20, 'spell-book'],
  ],
  gladiador: [
    ['Arena', 'aoe', 3, 25, 'sword-spin'],
    ['Glória', 'sk', 3, 25, 'trophy-cup'],
    ['Sangue na Areia', 'ls', 0.4, 25, 'heart-drop'],
    ['Pele de Aço', 'def', 2, 20, 'shield'],
    ['Resistência', 'hp', 3, 20, 'heart-plus'],
    ['Tempo', 'cdr', 0.6, 20, 'sands-of-time'],
    ['Campeão', 'aoe', 4, 30, 'crown'],
    ['Terremoto Vivo', 'sk', 4, 30, 'earth-crack'],
    ['Titânico', 'atk', 3, 30, 'muscle-up'],
    ['Multidão', 'gold', 3, 20, 'coins'],
    ['Rugido', 'hp', 3, 30, 'shouting'],
    ['Lenda', 'xp', 2, 20, 'star-medal'],
  ],
  fogo: [
    ['Combustão', 'dot', 3, 25, 'flame'],
    ['Ignição', 'sk', 3, 25, 'fireball'],
    ['Calor', 'atk', 2, 25, 'fire-wave'],
    ['Brasa Viva', 'crit', 0.5, 20, 'crosshair'],
    ['Chama Interna', 'mpr', 5, 20, 'water-drop'],
    ['Fênix', 'hp', 2, 20, 'heart-plus'],
    ['Supernova', 'sk', 4, 30, 'meteor-impact'],
    ['Inferno Eterno', 'dot', 4, 30, 'flame'],
    ['Labareda', 'aoe', 3, 30, 'fire-wave'],
    ['Cinzas Douradas', 'gold', 3, 20, 'two-coins'],
    ['Fúria Solar', 'critDmg', 4, 30, 'sun'],
    ['Sábio', 'xp', 2, 20, 'spell-book'],
  ],
  gelo: [
    ['Frio Cortante', 'sk', 3, 25, 'ice-bolt'],
    ['Armadura de Gelo', 'def', 3, 25, 'frozen-block'],
    ['Inverno', 'hp', 3, 25, 'snowflake-2'],
    ['Congelar', 'aoe', 3, 20, 'frozen-orb'],
    ['Clareza', 'mpr', 5, 20, 'water-drop'],
    ['Estilhaço', 'crit', 0.5, 20, 'crosshair'],
    ['Zero Absoluto', 'sk', 4, 30, 'snowflake-2'],
    ['Glaciar', 'def', 3, 30, 'frozen-block'],
    ['Tundra', 'atk', 3, 30, 'ice-bolt'],
    ['Tesouro Gélido', 'mf', 3, 20, 'cut-diamond'],
    ['Nevasca Eterna', 'aoe', 4, 30, 'tornado'],
    ['Erudito', 'xp', 2, 20, 'spell-book'],
  ],
  arcano: [
    ['Poder Arcano', 'sk', 3, 25, 'orb-wand'],
    ['Foco', 'crit', 0.6, 25, 'crystal-ball'],
    ['Mana Infinita', 'mpr', 6, 25, 'water-drop'],
    ['Escudo Arcano', 'def', 2, 20, 'shield'],
    ['Pressa', 'cdr', 0.6, 20, 'sands-of-time'],
    ['Ressonância', 'critDmg', 3, 20, 'magic-swirl'],
    ['Singularidade', 'sk', 4, 30, 'magic-portal'],
    ['Onisciência', 'crit', 0.6, 30, 'overmind'],
    ['Tempestade', 'atk', 3, 30, 'lightning-storm'],
    ['Alquimia', 'gold', 3, 20, 'two-coins'],
    ['Fenda', 'aoe', 4, 30, 'laser-burst'],
    ['Arquimago', 'xp', 2, 20, 'spell-book'],
  ],
  precisao: [
    ['Mira', 'crit', 0.6, 25, 'arrow-scope'],
    ['Tiro Mortal', 'critDmg', 3, 25, 'heavy-arrow'],
    ['Disciplina', 'sk', 3, 25, 'broadhead-arrow'],
    ['Esquiva', 'def', 2, 20, 'shield'],
    ['Calma', 'cdr', 0.6, 20, 'sands-of-time'],
    ['Pontaria', 'atk', 2, 20, 'crosshair'],
    ['Olho de Falcão', 'sk', 4, 30, 'eagle-emblem'],
    ['Coração Frio', 'critDmg', 4, 30, 'heavy-arrow'],
    ['Lenda Viva', 'crit', 0.6, 30, 'star-medal'],
    ['Caçadora de Tesouros', 'mf', 3, 20, 'chest'],
    ['Firmeza', 'hp', 3, 30, 'heart-plus'],
    ['Rastreadora', 'xp', 2, 20, 'spell-book'],
  ],
  tempestade: [
    ['Rajada', 'aspd', 1.2, 25, 'striking-arrows'],
    ['Vendaval', 'aoe', 3, 25, 'tornado'],
    ['Tormenta', 'sk', 3, 25, 'arrow-cluster'],
    ['Vento', 'def', 2, 20, 'shield'],
    ['Correnteza', 'mpr', 5, 20, 'water-drop'],
    ['Trovão', 'atk', 2, 20, 'lightning-storm'],
    ['Furacão', 'sk', 4, 30, 'tornado'],
    ['Céu Rubro', 'aoe', 4, 30, 'falling-star'],
    ['Velocidade', 'aspd', 1, 30, 'sprint'],
    ['Ventos da Sorte', 'gold', 3, 20, 'coins'],
    ['Relâmpago', 'crit', 0.5, 30, 'lightning-arc'],
    ['Andarilha', 'xp', 2, 20, 'spell-book'],
  ],
  selvagem: [
    ['Penumbra', 'sk', 3, 25, 'eclipse'],
    ['Golpe Cego', 'critDmg', 3, 25, 'broadhead-arrow'],
    ['Olhos na Noite', 'crit', 0.6, 25, 'overmind'],
    ['Manto', 'hp', 3, 20, 'heart-plus'],
    ['Fome', 'ls', 0.3, 20, 'heart-drop'],
    ['Fúria Fria', 'atk', 2, 20, 'scythe'],
    ['Meia-Noite', 'sk', 4, 30, 'moon'],
    ['Sem Piedade', 'critDmg', 4, 30, 'skull-crack'],
    ['Eclipse', 'aoe', 3, 30, 'moon-orbit'],
    ['Ladra de Túmulos', 'mf', 3, 20, 'chest'],
    ['Vulto', 'def', 3, 30, 'shield'],
    ['Segredos', 'xp', 2, 20, 'spell-book'],
  ],
  bastiao: [
    ['Muralha', 'def', 3, 25, 'checked-shield'],
    ['Colosso', 'hp', 3, 25, 'heart-plus'],
    ['Resiliência', 'sk', 3, 25, 'shield-bash'],
    ['Contra-golpe', 'refl', 1, 20, 'shield-reflect'],
    ['Firmeza', 'cdr', 0.6, 20, 'sands-of-time'],
    ['Peso', 'atk', 2, 20, 'mailed-fist'],
    ['Inquebrável', 'def', 4, 30, 'castle'],
    ['Monumento', 'hp', 4, 30, 'heart-plus'],
    ['Baluarte', 'sk', 4, 30, 'round-shield'],
    ['Tesoureiro', 'gold', 3, 20, 'two-coins'],
    ['Eternidade', 'refl', 1, 30, 'cracked-shield'],
    ['Sentinela', 'xp', 2, 20, 'spell-book'],
  ],
  vinganca: [
    ['Retaliação', 'refl', 1.5, 25, 'shield-reflect'],
    ['Ira', 'atk', 3, 25, 'mailed-fist'],
    ['Rancor', 'sk', 3, 25, 'thorn-helix'],
    ['Couraça', 'def', 2, 20, 'shield'],
    ['Sangue Frio', 'ls', 0.3, 20, 'heart-drop'],
    ['Fúria', 'crit', 0.5, 20, 'crosshair'],
    ['Olho por Olho', 'refl', 1.5, 30, 'cracked-shield'],
    ['Punição', 'sk', 4, 30, 'thor-hammer'],
    ['Desforra', 'critDmg', 4, 30, 'sword-wound'],
    ['Espólio', 'mf', 3, 20, 'chest'],
    ['Ódio', 'atk', 3, 30, 'enrage'],
    ['Cicatrizes', 'xp', 2, 20, 'spell-book'],
  ],
  juramento: [
    ['Luz Interior', 'heal', 3, 25, 'sun-radiations'],
    ['Martelo Divino', 'sk', 3, 25, 'thor-hammer'],
    ['Bênção', 'hp', 3, 25, 'holy-symbol'],
    ['Armadura Santa', 'def', 2, 20, 'shield'],
    ['Devoção', 'mpr', 5, 20, 'water-drop'],
    ['Zelo', 'atk', 2, 20, 'sunbeams'],
    ['Santo', 'heal', 4, 30, 'angel-wings'],
    ['Cruzada', 'sk', 4, 30, 'sunbeams'],
    ['Aura', 'aoe', 3, 30, 'sun'],
    ['Dízimo', 'gold', 3, 20, 'two-coins'],
    ['Mártir', 'hp', 3, 30, 'ankh'],
    ['Peregrino', 'xp', 2, 20, 'spell-book'],
  ],
  luz: [
    ['Graça', 'heal', 4, 25, 'healing'],
    ['Castigo', 'sk', 3, 25, 'sun-radiations'],
    ['Halo', 'def', 2, 25, 'holy-symbol'],
    ['Fé', 'mpr', 5, 20, 'water-drop'],
    ['Calor', 'hp', 2, 20, 'heart-plus'],
    ['Brilho', 'crit', 0.5, 20, 'sparkles'],
    ['Milagre', 'heal', 4, 30, 'angel-wings'],
    ['Sol Nascente', 'sk', 4, 30, 'sunrise'],
    ['Arcanjo', 'atk', 3, 30, 'winged-sword'],
    ['Oferenda', 'gold', 3, 20, 'two-coins'],
    ['Santuário', 'def', 3, 30, 'ankh'],
    ['Sabedoria', 'xp', 2, 20, 'spell-book'],
  ],
  natureza: [
    ['Raízes', 'hp', 3, 25, 'oak-leaf'],
    ['Espinhos', 'dot', 3, 25, 'thorn-helix'],
    ['Florescer', 'heal', 3, 25, 'flower-twirl'],
    ['Casca', 'def', 2, 20, 'shield'],
    ['Seiva', 'mpr', 5, 20, 'water-drop'],
    ['Fúria Verde', 'sk', 3, 20, 'vine-leaf'],
    ['Árvore Ancestral', 'hp', 4, 30, 'plants-and-animals'],
    ['Peçonha', 'dot', 4, 30, 'poison-bottle'],
    ['Primavera', 'sk', 4, 30, 'rose'],
    ['Colheita', 'mf', 3, 20, 'herbs-bundle'],
    ['Equilíbrio', 'aoe', 3, 30, 'triple-yin'],
    ['Druida', 'xp', 2, 20, 'spell-book'],
  ],
  lua: [
    ['Luar', 'sk', 3, 25, 'moon'],
    ['Maré', 'crit', 0.6, 25, 'moon-orbit'],
    ['Sombra Lunar', 'atk', 3, 25, 'eclipse'],
    ['Véu', 'def', 2, 20, 'shield'],
    ['Marés de Mana', 'mpr', 5, 20, 'water-drop'],
    ['Fases', 'critDmg', 3, 20, 'star-swirl'],
    ['Lua Cheia', 'sk', 4, 30, 'moon'],
    ['Constelação', 'aoe', 4, 30, 'star-swirl'],
    ['Eclipse Total', 'atk', 3, 30, 'eclipse'],
    ['Pó Estelar', 'gold', 3, 20, 'sparkles'],
    ['Prata', 'crit', 0.6, 30, 'crystal-ball'],
    ['Astróloga', 'xp', 2, 20, 'spell-book'],
  ],
  ossos: [
    ['Ossada', 'summ', 4, 25, 'skeleton'],
    ['Lança Óssea', 'sk', 3, 25, 'bone-knife'],
    ['Couraça de Ossos', 'def', 3, 25, 'skull-shield'],
    ['Vitalidade', 'hp', 2, 20, 'heart-plus'],
    ['Essência', 'mpr', 5, 20, 'water-drop'],
    ['Comando', 'atk', 2, 20, 'raise-skeleton'],
    ['Legião', 'summ', 5, 30, 'skeleton'],
    ['Rei dos Mortos', 'sk', 4, 30, 'crown'],
    ['Ossário', 'def', 3, 30, 'skull-crack'],
    ['Saque Fúnebre', 'mf', 3, 20, 'chest'],
    ['Necrópole', 'hp', 3, 30, 'death-skull'],
    ['Grimório', 'xp', 2, 20, 'spell-book'],
  ],
  praga: [
    ['Contágio', 'dot', 4, 25, 'biohazard'],
    ['Miasma', 'aoe', 3, 25, 'poison-gas'],
    ['Peste', 'sk', 3, 25, 'death-skull'],
    ['Imunidade', 'def', 2, 20, 'shield'],
    ['Podridão', 'atk', 2, 20, 'skull-crack'],
    ['Fluxo Negro', 'mpr', 5, 20, 'water-drop'],
    ['Pandemia', 'dot', 5, 30, 'biohazard'],
    ['Pestilência', 'aoe', 4, 30, 'poison-gas'],
    ['Flagelo', 'sk', 4, 30, 'death-skull'],
    ['Saqueador', 'gold', 3, 20, 'two-coins'],
    ['Corrupção', 'crit', 0.5, 30, 'crosshair'],
    ['Erudito', 'xp', 2, 20, 'spell-book'],
  ],
  sangue: [
    ['Hemofagia', 'ls', 0.5, 25, 'heart-drop'],
    ['Sangue Quente', 'atk', 3, 25, 'blood'],
    ['Ritual', 'sk', 3, 25, 'bleeding-heart'],
    ['Carne Viva', 'hp', 3, 20, 'heart-plus'],
    ['Sacrifício', 'critDmg', 3, 20, 'scythe'],
    ['Couro Rubro', 'def', 2, 20, 'shield'],
    ['Lorde Vampiro', 'ls', 0.5, 30, 'vampire-dracula'],
    ['Banquete', 'sk', 4, 30, 'heart-drop'],
    ['Carmesim', 'atk', 3, 30, 'blood'],
    ['Dívida de Sangue', 'mf', 3, 20, 'chest'],
    ['Imortal', 'hp', 4, 30, 'ankh'],
    ['Arcano Sombrio', 'xp', 2, 20, 'spell-book'],
  ],
};
/* v45: os 100 milhões de pontos do nível máximo cabem todos nos nódulos menores (7 × 4 mi + 8 × 4 mi + 8 × 5 mi).
   b = quantos pontos contam como antes (multiplicando); dali em diante cada ponto dá o mesmo valor, somado num só total (ver calcStats). */
const WHEEL_MAX = { 1: 4e6, 2: 4e6, 3: 5e6 },
  WHEEL_C = {};
function wheelFor(spec) {
  if (WHEEL_C[spec]) return WHEEL_C[spec];
  const r2 = SPEC_WHEELS[spec] || [];
  return (WHEEL_C[spec] = [
    ...WHEEL_RING1.map(n => ({ ...n, ring: 1 })),
    ...r2
      .slice(0, 6)
      .map((a, i) => ({ id: spec + '_a' + i, n: a[0], stat: a[1], v: a[2], max: a[3], i: a[4], ring: 2 })),
    ...WHEEL_SPEED[2].map(n => ({ ...n, ring: 2 })),
    ...r2
      .slice(6, 12)
      .map((a, i) => ({ id: spec + '_b' + i, n: a[0], stat: a[1], v: a[2], max: a[3], i: a[4], ring: 3 })),
    ...WHEEL_SPEED[3].map(n => ({ ...n, ring: 3 })),
  ].map(n => ({ ...n, b: n.max, max: WHEEL_MAX[n.ring] })));
}
const WHEEL_CORE = { id: 'core', n: 'Maestria', stat: 'all', v: 0.05, i: 'star-swirl' };
const RING_REQ = { 2: 15, 3: 45 };
const STAT_NAMES = {
  hp: 'Vida',
  atk: 'Ataque',
  def: 'Defesa',
  crit: 'Crítico',
  critDmg: 'Dano crítico',
  aspd: 'Vel. de ataque',
  mspd: 'Vel. de movimento',
  ls: 'Roubo de vida',
  refl: 'Reflexão',
  heal: 'Cura',
  dot: 'Dano contínuo',
  aoe: 'Dano em área',
  summ: 'Invocações',
  mpr: 'Regeneração de mana',
  xp: 'Experiência',
  gold: 'Ouro',
  mf: 'Sorte (mais itens)',
  cdr: 'Redução de recarga',
  sk: 'Habilidades da especialização',
  all: 'Todos os danos e vida',
  regen: 'Regeneração de vida',
  spd: 'Velocidade',
};

/* data/specskills.js */
/* =====================================================================
   HABILIDADES DE CADA ESPECIALIZAÇÃO
   Cada especialização tem as suas 10 habilidades, todas no tema dela.
   As do Guerreiro, do Monge e do Invocador estão em classes2.js.
   Campos iguais aos de classes.js (k, mult, rad, dur, tick, range, mp, cd, fx...).
   ===================================================================== */
const SPEC_SKILLS = {
  /* ---------------- MAGO ---------------- */
  fogo: [
    {
      id: 'mf1',
      n: 'Bola de Fogo',
      i: 'fireball',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'fireball',
      desc: 'Uma bola de fogo atravessa o ar e explode no alvo.',
    },
    {
      id: 'mf2',
      n: 'Serpente de Brasa',
      i: 'flame',
      k: 'dot',
      mult: 0.6,
      dur: 6000,
      tick: 1000,
      range: 6,
      mp: 10,
      cd: 5000,
      fx: 'ignite',
      desc: 'Uma serpente de fogo se enrola no alvo e queima por 6 s.',
    },
    {
      id: 'mf3',
      n: 'Rasgo Vulcânico',
      i: 'fire-wave',
      k: 'line',
      mult: 2.4,
      range: 6,
      mp: 14,
      cd: 6000,
      fx: 'flameLine',
      desc: 'O chão se abre em linha e as chamas saltam para fora.',
    },
    {
      id: 'mf4',
      n: 'Coroa Solar',
      i: 'fire',
      k: 'aoe',
      at: 1,
      range: 7,
      mult: 2,
      rad: 2.2,
      mp: 18,
      cd: 8000,
      fx: 'fireRing',
      desc: 'Dez labaredas fecham no alvo e abrem como um sol.',
    },
    {
      id: 'mf5',
      n: 'Chuva de Meteoros',
      i: 'meteor-impact',
      k: 'zone',
      mult: 1.3,
      rad: 2,
      dur: 2000,
      tick: 500,
      range: 6,
      mp: 26,
      cd: 14000,
      fx: 'meteor',
      desc: 'Meteoros em brasa caem um a um sobre a área.',
    },
    {
      id: 'mf6',
      n: 'Gêiser Infernal',
      i: 'lava',
      k: 'aoeT',
      mult: 2.8,
      rad: 1.6,
      range: 6,
      mp: 22,
      cd: 10000,
      fx: 'firePillar',
      desc: 'O chão incha e estoura numa coluna de fogo e lava.',
    },
    {
      id: 'mf7',
      n: 'Guarda da Fênix',
      i: 'checked-shield',
      k: 'shield',
      pct: 30,
      dur: 10000,
      mp: 18,
      cd: 25000,
      fx: 'emberShield',
      desc: 'Três fênix voam em volta e absorvem 30% da vida em dano.',
    },
    {
      id: 'mf8',
      n: 'Asas em Chamas',
      i: 'enrage',
      k: 'buff',
      b: { atk: 30, crit: 15 },
      dur: 10000,
      mp: 18,
      cd: 30000,
      fx: 'combust',
      desc: 'Asas de fogo se abrem: +30% de dano e +15% de crítico.',
    },
    {
      id: 'mf9',
      n: 'Caldeira',
      i: 'cauldron',
      k: 'zone',
      mult: 1,
      rad: 2.2,
      dur: 5000,
      tick: 500,
      range: 6,
      mp: 34,
      cd: 22000,
      fx: 'inferno',
      desc: 'Uma espiral de fogo gira no chão e queima quem estiver nela.',
    },
    {
      id: 'mf10',
      n: 'Supernova',
      i: 'sun',
      k: 'aoe',
      at: 1,
      range: 7,
      mult: 6.55,
      rad: 3.6,
      mp: 50,
      cd: 50000,
      fx: 'supernova',
      desc: 'Uma fênix sobe, vira estrela, a estrela encolhe e explode.',
    },
  ],
  gelo: [
    {
      id: 'mg1',
      n: 'Lança de Gelo',
      i: 'ice-bolt',
      k: 'hit',
      mult: 1.45,
      slow: 1,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'frostbolt',
      desc: 'Perfura e desacelera.',
    },
    {
      id: 'mg2',
      n: 'Andorinhas de Gelo',
      i: 'snowflake-1',
      k: 'multi',
      mult: 1.75,
      cnt: 4,
      range: 6,
      mp: 14,
      cd: 4500,
      fx: 'iceShards',
      desc: 'Quatro andorinhas de gelo voam até alvos diferentes.',
    },
    {
      id: 'mg3',
      n: 'Flor de Inverno',
      i: 'frozen-orb',
      k: 'aoe',
      at: 1,
      range: 7,
      mult: 3.3,
      rad: 2.2,
      slow: 1,
      mp: 20,
      cd: 9000,
      fx: 'frostnova',
      desc: 'Cristais abrem do chão como uma flor e deixam todos lentos.',
    },
    {
      id: 'mg4',
      n: 'Globo de Gelo',
      i: 'frozen-block',
      k: 'shield',
      pct: 35,
      dur: 10000,
      mp: 16,
      cd: 22000,
      fx: 'iceArmor',
      desc: 'Flocos rodam em volta e absorvem 35% da vida em dano.',
    },
    {
      id: 'mg5',
      n: 'Avalanche',
      i: 'snowflake-2',
      k: 'line',
      mult: 3.85,
      slow: 1,
      range: 5,
      mp: 18,
      cd: 8000,
      fx: 'coneCold',
      desc: 'Cristais rompem o chão em linha e desaceleram.',
    },
    {
      id: 'mg6',
      n: 'Pião Glacial',
      i: 'crystal-ball',
      k: 'zone',
      mult: 1.55,
      rad: 1.8,
      dur: 3000,
      tick: 500,
      slow: 1,
      range: 6,
      mp: 22,
      cd: 12000,
      fx: 'frozenOrb',
      desc: 'Lâminas de gelo giram em volta de um cristal.',
    },
    {
      id: 'mg7',
      n: 'Nevasca',
      i: 'snowflake',
      k: 'zone',
      mult: 1.4,
      rad: 2.6,
      dur: 4000,
      tick: 500,
      slow: 1,
      range: 6,
      mp: 30,
      cd: 18000,
      fx: 'blizzard',
      desc: 'Vento e agulhas de gelo caem sem parar na área.',
    },
    {
      id: 'mg8',
      n: 'Prisão de Gelo',
      i: 'crystal-growth',
      k: 'hit',
      mult: 5.6,
      slow: 1,
      range: 6,
      mp: 24,
      cd: 14000,
      fx: 'iceTomb',
      desc: 'Fecha o alvo num cristal, que racha e estoura.',
    },
    {
      id: 'mg9',
      n: 'Lança dos Céus',
      i: 'gem-necklace',
      k: 'aoeT',
      mult: 5.25,
      rad: 1.8,
      slow: 1,
      range: 6,
      mp: 30,
      cd: 16000,
      fx: 'glacialSpike',
      desc: 'Uma lança gigante de gelo cai do céu e levanta cristais.',
    },
    {
      id: 'mg10',
      n: 'Zero Absoluto',
      i: 'cut-diamond',
      k: 'aoe',
      at: 1,
      range: 7,
      mult: 9.8,
      rad: 3.6,
      slow: 1,
      mp: 50,
      cd: 50000,
      fx: 'absoluteZero',
      desc: 'Um floco gigante abre no céu, os cristais cercam a área e tudo quebra.',
    },
  ],
  arcano: [
    {
      id: 'ma1',
      n: 'Estrelas Arcanas',
      i: 'magic-swirl',
      k: 'multi',
      mult: 0.75,
      cnt: 4,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'arcane',
      desc: 'Quatro estrelas caçam os inimigos.',
    },
    {
      id: 'ma2',
      n: 'Feixe Prismático',
      i: 'laser-burst',
      k: 'hit',
      mult: 2.55,
      range: 6,
      mp: 14,
      cd: 4000,
      fx: 'arcaneBeam',
      desc: 'Três fios de luz viram um feixe só.',
    },
    {
      id: 'ma3',
      n: 'Constelação',
      i: 'lightning-arc',
      k: 'chain',
      mult: 1.65,
      cnt: 5,
      range: 6,
      mp: 20,
      cd: 8000,
      fx: 'lightning',
      desc: 'Acende uma estrela em até 5 inimigos e liga todas.',
    },
    {
      id: 'ma4',
      n: 'Cubo Instável',
      i: 'crystal-ball',
      k: 'aoeT',
      mult: 2.35,
      rad: 1.8,
      range: 6,
      mp: 20,
      cd: 9000,
      fx: 'arcaneBomb',
      desc: 'Um cubo de energia encolhe e explode no alvo.',
    },
    {
      id: 'ma5',
      n: 'Esfera Arcana',
      i: 'magic-portal',
      k: 'shield',
      pct: 35,
      dur: 10000,
      mp: 20,
      cd: 22000,
      fx: 'manaShield',
      desc: 'Órbitas de luz rodam em volta e absorvem 35% da vida em dano.',
    },
    {
      id: 'ma6',
      n: 'Mandala',
      i: 'explosion-rays',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 2.9,
      rad: 3,
      mp: 32,
      cd: 16000,
      fx: 'arcaneburst',
      desc: 'Selos se abrem em camadas e soltam pilares de luz.',
    },
    {
      id: 'ma7',
      n: 'Relógio do Tempo',
      i: 'hourglass',
      k: 'buff',
      b: { aspd: 40, cdr: 20 },
      dur: 10000,
      mp: 20,
      cd: 30000,
      fx: 'timeWarp',
      desc: 'Um relógio de luz gira atrás de você: ataque 40% mais rápido e recarga 20% menor.',
    },
    {
      id: 'ma8',
      n: 'Fenda do Vazio',
      i: 'overmind',
      k: 'line',
      mult: 3.35,
      range: 8,
      mp: 28,
      cd: 14000,
      fx: 'voidRay',
      desc: 'Rasga o espaço em linha e mostra o que há do outro lado.',
    },
    {
      id: 'ma9',
      n: 'Buraco Negro',
      i: 'eclipse',
      k: 'zone',
      mult: 1.05,
      rad: 2.4,
      dur: 3500,
      tick: 500,
      range: 6,
      mp: 34,
      cd: 22000,
      fx: 'singularity',
      desc: 'Um buraco negro tritura os inimigos.',
    },
    {
      id: 'ma10',
      n: 'Cometa Primordial',
      i: 'comet-spark',
      k: 'aoeT',
      mult: 6.85,
      rad: 3,
      range: 7,
      mp: 50,
      cd: 50000,
      fx: 'comet',
      desc: 'Três portais abrem no céu e um cometa colossal passa por eles.',
    },
  ],
  /* ---------------- ARQUEIRA ---------------- */
  precisao: [
    {
      id: 'ap1',
      n: 'Tiro Certeiro',
      i: 'arrow-scope',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'arrowPower',
      desc: 'Três flechas saem juntas e se fecham no alvo.',
    },
    {
      id: 'ap2',
      n: 'Tiro na Cabeça',
      i: 'crosshair',
      k: 'hit',
      mult: 2,
      exec: 2,
      range: 7,
      mp: 12,
      cd: 6000,
      fx: 'headshot',
      desc: 'Dano dobrado em alvos com menos de 30% de vida.',
    },
    {
      id: 'ap3',
      n: 'Tiro Perfurante',
      i: 'broadhead-arrow',
      k: 'line',
      mult: 1.9,
      range: 8,
      mp: 16,
      cd: 8000,
      fx: 'pierce',
      desc: 'Atravessa todos em linha reta.',
    },
    {
      id: 'ap4',
      n: 'Alvo Marcado',
      i: 'crosshair',
      k: 'marca',
      mult: 0.85,
      fim: 3.1,
      rad: 1.4,
      dur: 12000,
      range: 8,
      mp: 12,
      cd: 14000,
      fx: 'huntMark',
      desc: 'Marca o alvo. Cada acerto seu carrega a marca e, no quinto, ela explode.',
    },
    {
      id: 'ap5',
      n: 'Flecha do Destino',
      i: 'heavy-arrow',
      k: 'hit',
      mult: 1.6,
      longe: 0.16,
      range: 9,
      mp: 18,
      cd: 10000,
      fx: 'chargedShot',
      desc: 'Quanto mais longe o alvo, mais forte: até o dobro do dano na distância máxima.',
    },
    {
      id: 'ap6',
      n: 'Olho de Águia',
      i: 'eagle-emblem',
      k: 'buff',
      b: { crit: 25, critDmg: 40 },
      dur: 10000,
      mp: 16,
      cd: 30000,
      fx: 'eagle',
      desc: '+25% de crítico por 10 s.',
    },
    {
      id: 'ap7',
      n: 'Constelação da Caçadora',
      i: 'star-swirl',
      k: 'aoeT',
      mult: 3.05,
      rad: 2,
      slow: 1,
      range: 8,
      mp: 18,
      cd: 9000,
      fx: 'doubleShot',
      desc: 'Sete estrelas acendem em volta do alvo, ligam-se numa constelação e cada uma dispara uma flecha de luz ao mesmo tempo. Quem for atingido fica lento.',
    },
    {
      id: 'ap8',
      n: 'Flecha Sangrenta',
      i: 'bloody-sword',
      k: 'dot',
      mult: 0.5,
      dur: 6000,
      tick: 1000,
      range: 6,
      mp: 14,
      cd: 8000,
      fx: 'bleedArrow',
      desc: 'Abre uma ferida que sangra.',
    },
    {
      id: 'ap9',
      n: 'Flecha do Amanhecer',
      i: 'winged-sword',
      k: 'line',
      mult: 3.1,
      range: 9,
      mp: 30,
      cd: 20000,
      fx: 'falconShot',
      desc: 'Uma lança de sol atravessa todos em linha reta, com duas flechas girando em volta, e o caminho dela explode em lâminas de luz.',
    },
    {
      id: 'ap10',
      n: 'Julgamento do Falcão',
      i: 'falling-star',
      k: 'julg',
      mult: 4.75,
      larg: 46,
      range: 9,
      mp: 45,
      cd: 50000,
      fx: 'celestialArrow',
      desc: 'Tudo escurece, a mira trava no alvo e uma flecha gigante sai do seu arco, atravessando quem estiver no caminho.',
    },
  ],
  tempestade: [
    {
      id: 'at1',
      n: 'Disparo Múltiplo',
      i: 'striking-arrows',
      k: 'multi',
      mult: 0.65,
      cnt: 5,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'multishot',
      desc: 'Cinco flechas em alvos diferentes.',
    },
    {
      id: 'at2',
      n: 'Flecha Trovão',
      i: 'lightning-arc',
      k: 'chain',
      mult: 1.2,
      cnt: 4,
      range: 6,
      mp: 14,
      cd: 5000,
      fx: 'thunderArrow',
      desc: 'O raio pula entre 4 inimigos.',
    },
    {
      id: 'at3',
      n: 'Chuva de Flechas',
      i: 'arrow-cluster',
      k: 'zone',
      mult: 0.74,
      rad: 2,
      dur: 3000,
      tick: 500,
      range: 6,
      mp: 20,
      cd: 10000,
      fx: 'arrowRain',
      desc: 'Uma nuvem de flechas despenca.',
    },
    {
      id: 'at4',
      n: 'Passo do Trovão',
      i: 'sprint',
      k: 'passo',
      range: 7,
      b: { aspd: 25, spd: 1 },
      dur: 4000,
      mult: 0.57,
      rad: 1.6,
      pulo: 4,
      chao: 3000,
      tick: 500,
      mp: 12,
      cd: 13000,
      fx: 'agility',
      desc: 'Vira um raio e reaparece adiante. O chão do alvo fica eletrificado, e você ataca mais rápido por 4 s.',
    },
    {
      id: 'at5',
      n: 'Flecha Explosiva',
      i: 'flaming-arrow',
      k: 'aoeT',
      mult: 2.05,
      rad: 1.6,
      range: 6,
      mp: 20,
      cd: 9000,
      fx: 'arrowBomb',
      desc: 'Explode ao atingir.',
    },
    {
      id: 'at6',
      n: 'Vendaval',
      i: 'tornado',
      k: 'aoe',
      at: 1,
      range: 7,
      mult: 1.7,
      rad: 2.4,
      mp: 20,
      cd: 10000,
      fx: 'gale',
      desc: 'Uma rajada de vento corta o alvo e quem estiver perto dele.',
    },
    {
      id: 'at7',
      n: 'Tornado Caçador',
      i: 'magic-swirl',
      k: 'zone',
      caca: 95,
      puxa: 1,
      slow: 1,
      mult: 0.77,
      rad: 2,
      dur: 4500,
      tick: 500,
      range: 7,
      mp: 26,
      cd: 16000,
      fx: 'tornado',
      desc: 'Um tornado que persegue o inimigo e puxa quem estiver perto.',
    },
    {
      id: 'at8',
      n: 'Arco Sobrecarregado',
      i: 'lightning-storm',
      k: 'buff',
      b: { aspd: 20 },
      raios: 0.75,
      dur: 6000,
      mp: 24,
      cd: 18000,
      fx: 'boltVolley',
      desc: 'Por alguns segundos, cada ataque básico solta um raio que pula para outros inimigos.',
    },
    {
      id: 'at9',
      n: 'Olho da Tempestade',
      i: 'overmind',
      k: 'buff',
      b: { aspd: 45, aoe: 30 },
      dur: 10000,
      mp: 18,
      cd: 30000,
      fx: 'stormEye',
      desc: '+45% de velocidade de ataque.',
    },
    {
      id: 'at10',
      n: 'Olho do Furacão',
      i: 'falling-star',
      k: 'zone',
      mult: 1,
      fim: 3.4,
      rad: 3.2,
      dur: 4500,
      tick: 500,
      range: 7,
      mp: 45,
      cd: 50000,
      fx: 'starstorm',
      desc: 'A tempestade engole a área e termina com um raio gigante.',
    },
  ],
  selvagem: [
    // na tela: SOMBRIA (v77). O código interno continua "selvagem" para nenhum personagem salvo se perder
    {
      id: 'as1',
      n: 'Flecha Negra',
      i: 'broadhead-arrow',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      desc: 'Uma flecha de escuridão que se desfaz dentro do alvo.',
    },
    {
      id: 'as2',
      n: 'Corvos da Noite',
      i: 'eagle-emblem',
      k: 'multi',
      mult: 1.55,
      cnt: 4,
      range: 7,
      mp: 14,
      cd: 6000,
      desc: 'Quatro flechas viram corvos no ar e caçam alvos diferentes.',
    },
    {
      id: 'as3',
      n: 'Fome das Sombras',
      i: 'heart-drop',
      k: 'leech',
      mult: 2.26,
      heal: 35,
      range: 7,
      mp: 14,
      cd: 5000,
      desc: 'Uma boca de sombra morde o alvo e traz a vida dele para você.',
    },
    {
      id: 'as4',
      n: 'Poço Sem Fundo',
      i: 'eclipse',
      k: 'zone',
      puxa: 1,
      slow: 1,
      mult: 0.83,
      rad: 2,
      dur: 4000,
      tick: 500,
      range: 7,
      mp: 22,
      cd: 12000,
      desc: 'Um buraco negro se abre no chão, puxa e desacelera quem estiver perto.',
    },
    {
      id: 'as5',
      n: 'Véu da Meia-Noite',
      i: 'moon',
      k: 'buff',
      b: { atk: 20, crit: 15, ls: 4 },
      dur: 10000,
      mp: 16,
      cd: 28000,
      desc: '+20% de dano, +15% de crítico e +4% de roubo de vida.',
    },
    {
      id: 'as6',
      n: 'Passo nas Trevas',
      i: 'sprint',
      k: 'passo',
      range: 7,
      b: { aspd: 20, spd: 1 },
      dur: 4000,
      mult: 0.66,
      rad: 1.6,
      pulo: 4,
      chao: 3000,
      tick: 500,
      mp: 12,
      cd: 13000,
      desc: 'Some dentro da própria sombra e aparece adiante. No lugar ficam mãos de sombra que ferem os inimigos.',
    },
    {
      id: 'as7',
      n: 'Lua Partida',
      i: 'moon-orbit',
      k: 'aoeT',
      mult: 2.97,
      rad: 2.1,
      range: 8,
      mp: 20,
      cd: 9000,
      desc: 'Uma lua negra racha sobre a área e os pedaços caem.',
    },
    {
      id: 'as8',
      n: 'Ceifadora',
      i: 'scythe',
      k: 'hit',
      mult: 2.61,
      exec: 2,
      range: 7,
      mp: 16,
      cd: 8000,
      desc: 'O vulto da morte passa a foice. Dano dobrado em alvos com menos de 30% de vida.',
    },
    {
      id: 'as9',
      n: 'Cárcere de Sombras',
      i: 'skull-crack',
      k: 'hit',
      mult: 1.84,
      preso: 2000,
      range: 7,
      mp: 18,
      cd: 12000,
      desc: 'A sombra do alvo se levanta e o prende por 2 segundos. Chefes ficam só lentos.',
    },
    {
      id: 'as10',
      n: 'Noite Eterna',
      i: 'overmind',
      k: 'aoeT',
      mult: 6.53,
      rad: 3.3,
      range: 9,
      mp: 45,
      cd: 50000,
      desc: 'O céu se apaga, um olho abre na escuridão e uma chuva de lanças negras apaga tudo na área.',
    },
  ],
  /* ---------------- GUARDIÃO ---------------- */
  bastiao: [
    {
      id: 'tb1',
      n: 'Pancada de Luz',
      i: 'shield-bash',
      k: 'hit',
      mult: 1.45,
      slow: 1,
      mp: 4,
      cd: 1000,
      fx: 'shieldbash',
      desc: 'O escudo bate de frente e desacelera.',
    },
    {
      id: 'tb2',
      n: 'Falange',
      i: 'checked-shield',
      k: 'buff',
      b: { def: 60 },
      dur: 8000,
      mp: 12,
      cd: 18000,
      fx: 'ironwall',
      desc: 'Quatro escudos fecham em volta de você: +60% de defesa por 8 s.',
    },
    {
      id: 'tb3',
      n: 'Investida',
      i: 'charging-bull',
      k: 'dash',
      mult: 2.65,
      range: 6,
      mp: 10,
      cd: 8000,
      fx: 'shieldCharge',
      desc: 'Avança atrás de um escudo gigante e abre o chão na chegada.',
    },
    {
      id: 'tb4',
      n: 'Chamado do Rei',
      i: 'shouting',
      k: 'aoe',
      mult: 1.9,
      rad: 2.4,
      pull: 1,
      mp: 12,
      cd: 8000,
      fx: 'taunt',
      desc: 'O escudo do rei surge no ar, puxa e fere todos por perto.',
    },
    {
      id: 'tb5',
      n: 'Armadura de Favos',
      i: 'round-shield',
      k: 'shield',
      pct: 40,
      dur: 10000,
      mp: 18,
      cd: 25000,
      fx: 'stoneSkin',
      desc: 'Um globo de favos de luz absorve 40% da vida em dano.',
    },
    {
      id: 'tb6',
      n: 'Quebra-Terra',
      i: 'earth-crack',
      k: 'aoe',
      mult: 3.15,
      rad: 2.4,
      slow: 1,
      mp: 20,
      cd: 11000,
      fx: 'shieldSlam',
      desc: 'O escudo cai do alto e abre quatro fendas acesas. Desacelera.',
    },
    {
      id: 'tb7',
      n: 'Cidadela',
      i: 'castle',
      k: 'buff',
      b: { def: 100, regen: 2 },
      dur: 8000,
      mp: 22,
      cd: 40000,
      fx: 'fortress',
      desc: 'Torres e um domo de luz: defesa dobrada e regeneração por 8 s.',
    },
    {
      id: 'tb8',
      n: 'Escudo Errante',
      i: 'winged-shield',
      k: 'multi',
      mult: 2.2,
      cnt: 3,
      range: 5,
      mp: 18,
      cd: 9000,
      fx: 'shieldThrow',
      desc: 'O escudo gira pelo ar e acerta três inimigos.',
    },
    {
      id: 'tb9',
      n: 'Bastião Sagrado',
      i: 'skull-shield',
      k: 'zone',
      self: 1,
      mult: 0.88,
      heal: 3,
      rad: 2,
      dur: 6000,
      tick: 1000,
      mp: 22,
      cd: 20000,
      fx: 'stoneCircle',
      desc: 'Um anel de muros anda com você, fere e cura por 6 s.',
    },
    {
      id: 'tb10',
      n: 'Muralha Eterna',
      i: 'dungeon-gate',
      k: 'aoe',
      mult: 6.75,
      rad: 3.4,
      mp: 40,
      cd: 45000,
      fx: 'eternalWall',
      desc: 'Três muralhas sobem do chão, o grande escudo acende e tudo explode.',
    },
  ],
  vinganca: [
    {
      id: 'tv1',
      n: 'Revide',
      i: 'mailed-fist',
      k: 'hit',
      mult: 1.35,
      missing: 2,
      mp: 4,
      cd: 1000,
      fx: 'retaliate',
      desc: 'Dois cortes em brasa. Mais forte quanto mais ferido você está.',
    },
    {
      id: 'tv2',
      n: 'Coroa de Espinhos',
      i: 'thorn-helix',
      k: 'buff',
      b: { refl: 35 },
      dur: 10000,
      mp: 14,
      cd: 22000,
      fx: 'thorns',
      desc: 'Espinhos em brasa giram no corpo e devolvem 35% do dano recebido.',
    },
    {
      id: 'tv3',
      n: 'Corrente Ardente',
      i: 'blood',
      k: 'leech',
      mult: 1.6,
      heal: 40,
      mp: 12,
      cd: 5000,
      fx: 'crimsonStrike',
      desc: 'A corrente crava no alvo e traz a vida dele para você.',
    },
    {
      id: 'tv4',
      n: 'Correntes da Punição',
      i: 'cracked-shield',
      k: 'aoe',
      mult: 1.2,
      rad: 2.6,
      pull: 1,
      mp: 16,
      cd: 10000,
      fx: 'chains',
      desc: 'Oito correntes saem do corpo e puxam os inimigos.',
    },
    {
      id: 'tv5',
      n: 'Fúria Ardente',
      i: 'fire',
      k: 'aoe',
      mult: 1.8,
      rad: 2.2,
      mp: 18,
      cd: 9000,
      fx: 'vengeFire',
      desc: 'A brasa sai do corpo em espiral e queima em volta.',
    },
    {
      id: 'tv6',
      n: 'Pacto de Ferro',
      i: 'bleeding-heart',
      k: 'buff',
      b: { atk: 40, ls: 8 },
      cost: 10,
      dur: 10000,
      mp: 10,
      cd: 25000,
      fx: 'bloodOath',
      desc: 'Paga 10% da vida: +40% de dano e 8% de roubo de vida por 10 s.',
    },
    {
      id: 'tv7',
      n: 'Meteoro de Ferro',
      i: 'thor-hammer',
      k: 'aoeT',
      mult: 2.3,
      rad: 1.8,
      mp: 22,
      cd: 12000,
      range: 4,
      fx: 'doomHammer',
      desc: 'A bola de espinhos em brasa sobe na corrente e esmaga a área.',
    },
    {
      id: 'tv8',
      n: 'Couraça Incandescente',
      i: 'shield-reflect',
      k: 'shield',
      pct: 30,
      dur: 10000,
      mp: 18,
      cd: 25000,
      fx: 'thornShield',
      desc: 'Lâminas em brasa rodam em volta e absorvem 30% da vida.',
    },
    {
      id: 'tv9',
      n: 'Três Sentenças',
      i: 'swords-emblem',
      k: 'multi',
      mult: 1.1,
      cnt: 3,
      same: 1,
      mp: 20,
      cd: 10000,
      fx: 'judgeFury',
      desc: 'Três lanças caem do céu no mesmo alvo.',
    },
    {
      id: 'tv10',
      n: 'Jardim da Dor',
      i: 'enrage',
      k: 'aoe',
      mult: 4.1,
      rad: 3.4,
      mp: 40,
      cd: 45000,
      fx: 'redWrath',
      desc: 'Espinhos em brasa rasgam a terra em ondas e explodem.',
    },
  ],
  juramento: [
    {
      id: 'tj1',
      n: 'Martelo da Fé',
      i: 'thor-hammer',
      k: 'hit',
      mult: 1.5,
      mp: 4,
      cd: 1000,
      fx: 'hammer',
      desc: 'Um martelo de luz gira até o alvo.',
    },
    {
      id: 'tj2',
      n: 'Solo Sagrado',
      i: 'holy-symbol',
      k: 'zone',
      self: 1,
      mult: 0.74,
      heal: 2.5,
      rad: 2.2,
      dur: 6000,
      tick: 1000,
      mp: 20,
      cd: 15000,
      fx: 'consecrate',
      desc: 'O chão vira um selo de ouro que fere e cura por 6 s.',
    },
    {
      id: 'tj3',
      n: 'Égide da Trindade',
      i: 'winged-shield',
      k: 'shield',
      pct: 35,
      dur: 10000,
      mp: 18,
      cd: 22000,
      fx: 'holyshield',
      desc: 'Três escudos de ouro rodam em volta e absorvem 35% da vida.',
    },
    {
      id: 'tj4',
      n: 'Graça Divina',
      i: 'healing',
      k: 'heal',
      pct: 25,
      mp: 14,
      cd: 8000,
      fx: 'holyHeal',
      desc: 'Um raio de luz e penas caem do céu e curam 25% da vida.',
    },
    {
      id: 'tj5',
      n: 'Lança do Juramento',
      i: 'sunbeams',
      k: 'line',
      mult: 2.8,
      range: 6,
      mp: 16,
      cd: 8000,
      fx: 'lightSpear',
      desc: 'Uma lança enorme de luz cruza a linha.',
    },
    {
      id: 'tj6',
      n: 'Voo do Anjo',
      i: 'charging-bull',
      k: 'dash',
      mult: 1.6,
      preso: 1500,
      range: 6,
      mp: 14,
      cd: 10000,
      fx: 'shieldCharge',
      desc: 'Abre as asas, voa até o alvo e o prende por 1,5 s.',
    },
    {
      id: 'tj7',
      n: 'Forja Celeste',
      i: 'holy-grail',
      k: 'buff',
      b: { atk: 25, heal: 30 },
      dur: 12000,
      mp: 16,
      cd: 28000,
      fx: 'blessing',
      desc: 'Três marteladas de luz: +25% de dano e +30% de cura por 12 s.',
    },
    {
      id: 'tj8',
      n: 'Veredito',
      i: 'sun-radiations',
      k: 'aoeT',
      mult: 3.2,
      rad: 2,
      range: 5,
      mp: 24,
      cd: 13000,
      fx: 'verdict',
      desc: 'Uma espada de luz cai do céu sobre a área.',
    },
    {
      id: 'tj9',
      n: 'Asas do Arcanjo',
      i: 'angel-wings',
      k: 'buff',
      b: { def: 50, heal: 40, regen: 2 },
      dur: 10000,
      mp: 22,
      cd: 35000,
      fx: 'faithWings',
      desc: 'Asas enormes de luz: +50% de defesa, +40% de cura e regeneração.',
    },
    {
      id: 'tj10',
      n: 'Julgamento Celestial',
      i: 'sunrise',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 4.9,
      rad: 3.4,
      mp: 35,
      cd: 45000,
      fx: 'judgement',
      desc: 'O céu se abre em colunas de luz e o martelo colossal cai.',
    },
  ],
  /* ---------------- SACERDOTISA ---------------- */
  luz: [
    {
      id: 'sl1',
      n: 'Azagaia da Alvorada',
      i: 'sun-radiations',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'smite',
      desc: 'Uma azagaia de luz desce do céu e crava no alvo.',
    },
    {
      id: 'sl2',
      n: 'Fonte Sagrada',
      i: 'healing',
      k: 'heal',
      pct: 30,
      mp: 14,
      cd: 6000,
      fx: 'heal',
      desc: 'Um pilar de luz desce e cura 30% da vida.',
    },
    {
      id: 'sl3',
      n: 'Asas Guardiãs',
      i: 'angel-outfit',
      k: 'shield',
      pct: 40,
      dur: 10000,
      mp: 20,
      cd: 22000,
      fx: 'aegis',
      desc: 'Asas se fecham à sua volta: escudo de 40% da vida.',
    },
    {
      id: 'sl4',
      n: 'Corredor de Luz',
      i: 'sunbeams',
      k: 'line',
      mult: 3.3,
      range: 7,
      mp: 16,
      cd: 7000,
      fx: 'divineRay',
      desc: 'Colunas de luz se erguem dos dois lados da linha.',
    },
    {
      id: 'sl5',
      n: 'Rosário',
      i: 'heart-plus',
      k: 'hot',
      pct: 4,
      dur: 8000,
      tick: 1000,
      mp: 16,
      cd: 15000,
      fx: 'renew',
      desc: 'Contas de luz curam 4% por segundo por 8 s.',
    },
    {
      id: 'sl6',
      n: 'Chamas do Juízo',
      i: 'holy-symbol',
      k: 'dot',
      mult: 0.93,
      dur: 6000,
      tick: 1000,
      range: 6,
      mp: 14,
      cd: 7000,
      fx: 'holyFire',
      desc: 'Chamas brancas queimam em volta do alvo por 6 s.',
    },
    {
      id: 'sl7',
      n: 'Sino do Céu',
      i: 'sun',
      k: 'aoe',
      at: 1,
      range: 7,
      mult: 3.15,
      rad: 2.6,
      mp: 24,
      cd: 12000,
      fx: 'holyNova',
      desc: 'Um sino gigante toca sobre o alvo e o som explode.',
    },
    {
      id: 'sl8',
      n: 'Rosácea',
      i: 'ankh',
      k: 'zone',
      range: 7,
      mult: 0.66,
      heal: 4,
      rad: 2.2,
      dur: 6000,
      tick: 1000,
      mp: 24,
      cd: 22000,
      fx: 'lightCircle',
      desc: 'Um vitral de luz no chão queima os inimigos e cura você.',
    },
    {
      id: 'sl9',
      n: 'Três Auréolas',
      i: 'holy-grail',
      k: 'buff',
      b: { heal: 60, def: 25 },
      dur: 12000,
      mp: 20,
      cd: 30000,
      fx: 'grace',
      desc: '+60% de cura e +25% de defesa.',
    },
    {
      id: 'sl10',
      n: 'Portões do Céu',
      i: 'angel-wings',
      k: 'aoe',
      at: 1,
      range: 7,
      mult: 5.3,
      rad: 3.4,
      healPct: 100,
      mp: 50,
      cd: 60000,
      fx: 'ascension',
      desc: 'Os portões se abrem, a luz cai no alvo e cura toda a sua vida.',
    },
  ],
  natureza: [
    {
      id: 'sn1',
      n: 'Chicote de Vinhas',
      i: 'vine-leaf',
      k: 'hit',
      mult: 1.5,
      range: 5,
      mp: 4,
      cd: 1000,
      fx: 'vineWhip',
      desc: 'Uma vinha chicoteia o alvo.',
    },
    {
      id: 'sn2',
      n: 'Roseira Brava',
      i: 'thorn-helix',
      k: 'dot',
      mult: 0.59,
      dur: 8000,
      tick: 1000,
      range: 6,
      mp: 12,
      cd: 5000,
      fx: 'thornsDot',
      desc: 'Vinhas com rosas apertam o alvo por 8 s.',
    },
    {
      id: 'sn3',
      n: 'Ciranda de Folhas',
      i: 'leaf-swirl',
      k: 'hot',
      pct: 4,
      dur: 8000,
      tick: 1000,
      mp: 16,
      cd: 14000,
      fx: 'rejuv',
      desc: 'Cura 4% por segundo por 8 s.',
    },
    {
      id: 'sn4',
      n: 'Casulo de Folhas',
      i: 'oak',
      k: 'shield',
      pct: 35,
      dur: 10000,
      mp: 16,
      cd: 22000,
      fx: 'barkskin',
      desc: 'Folhas enormes se fecham em volta e absorvem 35% da vida.',
    },
    {
      id: 'sn5',
      n: 'Primavera',
      i: 'flower-twirl',
      k: 'heal',
      pct: 28,
      mp: 16,
      cd: 8000,
      fx: 'bloom',
      desc: 'Uma flor abre no chão e cura 28% da vida.',
    },
    {
      id: 'sn6',
      n: 'Vagalumes',
      i: 'plants-and-animals',
      k: 'zone',
      mult: 0.79,
      rad: 2,
      dur: 4000,
      tick: 500,
      range: 6,
      mp: 20,
      cd: 12000,
      fx: 'swarm',
      desc: 'Um enxame de vagalumes ferroa a área.',
    },
    {
      id: 'sn7',
      n: 'Mão da Floresta',
      i: 'oak-leaf',
      k: 'aoeT',
      mult: 2.45,
      rad: 2.2,
      slow: 1,
      range: 6,
      mp: 26,
      cd: 13000,
      fx: 'natureWrath',
      desc: 'Uma mão de luz verde sai da terra e esmaga a área.',
    },
    {
      id: 'sn8',
      n: 'Teia de Raízes',
      i: 'herbs-bundle',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 1.8,
      rad: 2.6,
      slow: 1,
      mp: 22,
      cd: 12000,
      fx: 'roots',
      desc: 'Raízes se espalham pelo chão e prendem todos em volta.',
    },
    {
      id: 'sn9',
      n: 'Círculo das Fadas',
      i: 'rose',
      k: 'zone',
      range: 7,
      mult: 0.4,
      heal: 4,
      rad: 2,
      dur: 6000,
      tick: 1000,
      mp: 22,
      cd: 22000,
      fx: 'healSpores',
      desc: 'Cogumelos acesos ferem os inimigos e curam você.',
    },
    {
      id: 'sn10',
      n: 'Árvore do Mundo',
      i: 'wheat',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 4.95,
      rad: 3.6,
      slow: 1,
      mp: 45,
      cd: 50000,
      fx: 'forestWrath',
      desc: 'Uma árvore gigante cresce no meio dos inimigos e explode em luz.',
    },
  ],
  lua: [
    {
      id: 'su1',
      n: 'Raio Lunar',
      i: 'moon-orbit',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'moonbeam',
      desc: 'Uma lua se abre sobre o alvo e solta um feixe.',
    },
    {
      id: 'su2',
      n: 'Lâminas Crescentes',
      i: 'moon',
      k: 'multi',
      mult: 1.05,
      cnt: 3,
      range: 6,
      mp: 14,
      cd: 4500,
      fx: 'crescent',
      desc: 'Três luas crescentes cortam os inimigos e voltam para a sua mão.',
    },
    {
      id: 'su3',
      n: 'Chuva de Estrelas',
      i: 'star-swirl',
      k: 'zone',
      mult: 0.97,
      rad: 2.2,
      dur: 3000,
      tick: 500,
      range: 6,
      mp: 24,
      cd: 11000,
      fx: 'starfall',
      desc: 'Estrelas caem sem parar sobre a área.',
    },
    {
      id: 'su4',
      n: 'Véu de Prata',
      i: 'angel-outfit',
      k: 'shield',
      pct: 35,
      dur: 10000,
      mp: 18,
      cd: 22000,
      fx: 'moonVeil',
      desc: 'Luas rodam em volta e absorvem 35% da vida.',
    },
    {
      id: 'su5',
      n: 'Estrela Cadente',
      i: 'falling-star',
      k: 'aoeT',
      mult: 2.6,
      rad: 1.8,
      range: 6,
      mp: 22,
      cd: 10000,
      fx: 'shootingStar',
      desc: 'Uma estrela crava no alvo e se abre em muitas outras.',
    },
    {
      id: 'su6',
      n: 'Fogo de Luar',
      i: 'sparkles',
      k: 'dot',
      mult: 0.68,
      dur: 6000,
      tick: 1000,
      range: 6,
      mp: 14,
      cd: 7000,
      fx: 'starfire',
      desc: 'Chamas azuis queimam em volta do alvo por 6 s.',
    },
    {
      id: 'su7',
      n: 'Maré Lunar',
      i: 'water-drop',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 2.25,
      rad: 2.6,
      mp: 22,
      cd: 12000,
      fx: 'lunarTide',
      desc: 'A maré sobe em círculo e quebra sobre o alvo.',
    },
    {
      id: 'su8',
      n: 'Eclipse',
      i: 'eclipse',
      k: 'buff',
      b: { atk: 35, crit: 10 },
      dur: 10000,
      mp: 20,
      cd: 30000,
      fx: 'eclipse',
      desc: 'A sombra cobre a lua acima de você: +35% de dano e +10% de crítico.',
    },
    {
      id: 'su9',
      n: 'Agulhas do Destino',
      i: 'star-medal',
      k: 'chain',
      mult: 1.7,
      cnt: 6,
      range: 6,
      mp: 26,
      cd: 14000,
      fx: 'constellation',
      desc: 'Uma agulha de luz costura 6 inimigos com fio de prata.',
    },
    {
      id: 'su10',
      n: 'Lua Cheia',
      i: 'sunrise',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 5.2,
      rad: 3.6,
      mp: 50,
      cd: 50000,
      fx: 'fullMoon',
      desc: 'A lua desce, racha e explode em pedaços.',
    },
  ],
  /* ---------------- NECROMANTE ---------------- */
  ossos: [
    {
      id: 'no1',
      n: 'Lança de Almas',
      i: 'bone-knife',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'bonespear',
      desc: 'Uma lança de fogo gelado atravessa o ar e explode no alvo.',
    },
    {
      id: 'no2',
      n: 'Erguer os Mortos',
      i: 'raise-skeleton',
      k: 'summon',
      what: 'esq_aliado',
      count: 1,
      max: 3,
      dur: 30000,
      mp: 16,
      cd: 6000,
      fx: 'raise',
      desc: 'O chão se abre em luz e um esqueleto sai para lutar.',
    },
    {
      id: 'no3',
      n: 'Explosão de Almas',
      i: 'explosion-rays',
      k: 'aoeT',
      mult: 4.1,
      rad: 2.2,
      range: 6,
      mp: 22,
      cd: 9000,
      fx: 'corpseBoom',
      desc: 'As almas são sugadas para um ponto e explodem na área.',
    },
    {
      id: 'no4',
      n: 'Manto dos Mortos',
      i: 'skull-shield',
      k: 'shield',
      pct: 35,
      dur: 10000,
      mp: 18,
      cd: 22000,
      fx: 'boneArmor',
      desc: 'Um globo de almas com crânios em volta absorve 35% da vida.',
    },
    {
      id: 'no5',
      n: 'Garras do Túmulo',
      i: 'skull-crack',
      k: 'aoeT',
      mult: 3,
      rad: 1.8,
      slow: 1,
      range: 6,
      mp: 18,
      cd: 10000,
      fx: 'boneCage',
      desc: 'Garras de luz rasgam o chão, se fecham na área e desaceleram.',
    },
    {
      id: 'no6',
      n: 'Redemoinho de Almas',
      i: 'skull-crossed-bones',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 3.65,
      rad: 2.4,
      mp: 22,
      cd: 12000,
      fx: 'boneStorm',
      desc: 'Um redemoinho de crânios e luz em volta do alvo.',
    },
    {
      id: 'no7',
      n: 'Cavaleiro Negro',
      i: 'skeleton',
      k: 'summon',
      what: 'cav_ossos',
      count: 1,
      max: 1,
      dur: 30000,
      mp: 26,
      cd: 30000,
      fx: 'boneKnight',
      desc: 'Uma caveira enorme anuncia o cavaleiro, que luta por você.',
    },
    {
      id: 'no8',
      n: 'Crânios Famintos',
      i: 'fishbone',
      k: 'multi',
      mult: 1.65,
      cnt: 4,
      range: 6,
      mp: 20,
      cd: 8000,
      fx: 'boneVolley',
      desc: 'Crânios de fogo caçam alvos diferentes.',
    },
    {
      id: 'no9',
      n: 'Exército dos Mortos',
      i: 'crossed-swords',
      k: 'summon',
      what: 'esq_aliado',
      count: 4,
      max: 7,
      dur: 20000,
      mp: 36,
      cd: 45000,
      fx: 'army',
      desc: 'Quatro esqueletos saem do chão de uma vez.',
    },
    {
      id: 'no10',
      n: 'Rei dos Mortos',
      i: 'death-skull',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 7.85,
      rad: 3.4,
      mp: 48,
      cd: 50000,
      fx: 'boneColossus',
      desc: 'A caveira do rei sobe do chão, ruge e tudo em volta vira alma.',
    },
  ],
  praga: [
    {
      id: 'np1',
      n: 'Gota Ácida',
      i: 'poison-bottle',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'plagueBolt',
      desc: 'Uma bola de ácido que estoura no alvo.',
    },
    {
      id: 'np2',
      n: 'Infecção',
      i: 'biohazard',
      k: 'dot',
      mult: 0.68,
      dur: 8000,
      tick: 1000,
      range: 6,
      mp: 12,
      cd: 4000,
      fx: 'plague',
      desc: 'O veneno entra no peito e pulsa por dentro por 8 s.',
    },
    {
      id: 'np3',
      n: 'Nuvem Tóxica',
      i: 'poison-gas',
      k: 'zone',
      mult: 0.73,
      rad: 2.2,
      dur: 4000,
      tick: 500,
      range: 6,
      mp: 22,
      cd: 11000,
      fx: 'poisonCloud',
      desc: 'Uma nuvem acesa fica na área por 4 s.',
    },
    {
      id: 'np4',
      n: 'Contágio',
      i: 'plants-and-animals',
      k: 'chain',
      mult: 1.35,
      cnt: 5,
      range: 6,
      mp: 18,
      cd: 8000,
      fx: 'contagion',
      desc: 'O ácido salta de um inimigo para o outro.',
    },
    {
      id: 'np5',
      n: 'Pântano Ácido',
      i: 'drop',
      k: 'zone',
      mult: 0.68,
      rad: 2.4,
      dur: 5000,
      tick: 500,
      slow: 1,
      range: 6,
      mp: 24,
      cd: 14000,
      fx: 'toxicSwamp',
      desc: 'O chão vira ácido por 5 s, fere e desacelera.',
    },
    {
      id: 'np6',
      n: 'Enxame',
      i: 'skull-crack',
      k: 'dot',
      mult: 0.88,
      dur: 6000,
      tick: 1000,
      range: 6,
      mp: 16,
      cd: 8000,
      fx: 'flySwarm',
      desc: 'Dezenas de pontos de luz grudam no alvo e mordem por 6 s.',
    },
    {
      id: 'np7',
      n: 'Implosão Tóxica',
      i: 'explosion-rays',
      k: 'aoeT',
      mult: 2.75,
      rad: 2,
      range: 6,
      mp: 24,
      cd: 11000,
      fx: 'rotBurst',
      desc: 'O veneno encolhe até brilhar e explode na área.',
    },
    {
      id: 'np8',
      n: 'Miasma',
      i: 'cauldron',
      k: 'buff',
      b: { dot: 60, aoe: 20 },
      dur: 12000,
      mp: 18,
      cd: 28000,
      fx: 'miasma',
      desc: 'Uma fumaça acesa envolve você: +60% de veneno e +20% em área por 12 s.',
    },
    {
      id: 'np9',
      n: 'Onda da Peste',
      i: 'death-skull',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 2.5,
      rad: 2.8,
      mp: 30,
      cd: 16000,
      fx: 'blackPlague',
      desc: 'Uma muralha de fumaça verde corre para todos os lados.',
    },
    {
      id: 'np10',
      n: 'Apocalipse Ácido',
      i: 'overmind',
      k: 'zone',
      mult: 1.75,
      rad: 3.2,
      dur: 5000,
      tick: 500,
      range: 7,
      mp: 50,
      cd: 55000,
      fx: 'apocalypse',
      desc: 'Meteoros de ácido caem sem parar por 5 s.',
    },
  ],
  sangue: [
    {
      id: 'ns1',
      n: 'Agulhas de Sangue',
      i: 'heart-drop',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      fx: 'bloodBolt',
      desc: 'Três agulhas vermelhas acertam o mesmo ponto.',
    },
    {
      id: 'ns2',
      n: 'Drenar Vida',
      i: 'vampire-dracula',
      k: 'leech',
      mult: 1.95,
      heal: 50,
      range: 6,
      mp: 14,
      cd: 5000,
      fx: 'drain',
      desc: 'Um feixe de sangue liga você ao alvo e devolve vida.',
    },
    {
      id: 'ns3',
      n: 'Hemorragia',
      i: 'blood',
      k: 'dot',
      mult: 0.93,
      dur: 6000,
      tick: 1000,
      range: 6,
      mp: 14,
      cd: 6000,
      fx: 'hemorrhage',
      desc: 'Um corte por dentro que pulsa e sangra por 6 s.',
    },
    {
      id: 'ns4',
      n: 'Pacto de Sangue',
      i: 'holy-grail',
      k: 'buff',
      b: { atk: 40, ls: 8 },
      cost: 10,
      dur: 10000,
      mp: 10,
      cd: 25000,
      fx: 'bloodpact',
      desc: 'Paga 10% da vida: +40% de ataque e 8% de roubo de vida por 10 s.',
    },
    {
      id: 'ns5',
      n: 'Foice Rubra',
      i: 'scythe',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 2.7,
      rad: 1.8,
      leech: 20,
      mp: 18,
      cd: 8000,
      fx: 'reap',
      desc: 'Duas luas vermelhas cortam a área e devolvem vida.',
    },
    {
      id: 'ns6',
      n: 'Escudo de Sangue',
      i: 'bleeding-heart',
      k: 'shield',
      pct: 35,
      dur: 10000,
      mp: 18,
      cd: 22000,
      fx: 'bloodShield',
      desc: 'Um globo de sangue gira e absorve 35% da vida.',
    },
    {
      id: 'ns7',
      n: 'Lâminas Rubras',
      i: 'sword-wound',
      k: 'multi',
      mult: 1.35,
      cnt: 4,
      range: 6,
      mp: 20,
      cd: 8000,
      fx: 'bloodBlades',
      desc: 'Lâminas de sangue sobem do chão sob cada alvo.',
    },
    {
      id: 'ns8',
      n: 'Poça Faminta',
      i: 'drop',
      k: 'zone',
      mult: 0.81,
      heal: 2,
      rad: 2.2,
      dur: 5000,
      tick: 500,
      range: 6,
      mp: 24,
      cd: 15000,
      fx: 'bloodPool',
      desc: 'Um redemoinho de sangue fere a área e cura você por 5 s.',
    },
    {
      id: 'ns9',
      n: 'Transfusão',
      i: 'healing',
      k: 'heal',
      pct: 30,
      mp: 18,
      cd: 12000,
      fx: 'transfusion',
      desc: 'O sangue sobe em espiral e cura 30% da vida.',
    },
    {
      id: 'ns10',
      n: 'Lua de Sangue',
      i: 'moon',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 5.75,
      rad: 3.4,
      leech: 30,
      mp: 48,
      cd: 50000,
      fx: 'bloodMoon',
      desc: 'Uma lua vermelha desce, lança seus raios e explode. Devolve vida.',
    },
  ],
};
for (const k in SPEC_SKILLS) SPEC_SKILLS[k] = sk(SPEC_SKILLS[k].map(s => ({ tag: k, ...s })));
if (typeof ALLIES !== 'undefined')
  ALLIES.cav_ossos = {
    n: 'Cavaleiro de Ossos',
    spr: 'm3:esqueleto',
    scale: 1.25,
    atkPct: 90,
    hpPct: 90,
    tint: '#c58cff',
  };

/* data/classes2.js */
/* =====================================================================
   CLASSES NOVAS (Monge e Invocador) e as habilidades próprias das
   especializações do Guerreiro. Campos iguais aos de classes.js.
   ===================================================================== */
CLASSES.monge = {
  nome: 'Monge',
  bt: 'male',
  anim: 'slash',
  papel: 'Golpes rápidos',
  res: 'Mana',
  range: 1,
  aspd: 700,
  desc: 'Luta com os punhos, bem de perto. É rápido e consegue se curar.',
  base: { hp: 125, mp: 80, atk: 11, def: 5 },
  grow: { hp: 19, mp: 7, atk: 2.25, def: 1.05 },
  cores: { chest: '#d8782a', legs: '#6b4226', feet: '#4a3a2e', acc: '#a82a2a', hair: '#2a1e1a' },
  proj: null,
  specs: [
    {
      id: 'punho',
      n: 'Punho de Ferro',
      i: 'fist',
      c: '#ffb03a',
      desc: 'Socos fortes em um alvo.',
      b: { atk: 12, critDmg: 20 },
    },
    {
      id: 'vento',
      n: 'Caminho do Vento',
      i: 'tornado',
      c: '#8ff0d8',
      desc: 'Ataca e se move muito rápido.',
      b: { aspd: 20, mspd: 10 },
    },
    {
      id: 'harmonia',
      n: 'Harmonia',
      i: 'triple-yin',
      c: '#ff9ed0',
      desc: 'Mistura cura, escudo e ataque.',
      b: { heal: 25, hp: 12 },
    },
  ],
  skills: [],
};
CLASSES.invocador = {
  nome: 'Invocador',
  bt: 'female',
  anim: 'cast',
  papel: 'Comanda criaturas',
  res: 'Mana',
  range: 5,
  aspd: 1100,
  desc: 'Chama elementais, dragões ou espíritos para lutar junto.',
  base: { hp: 100, mp: 135, atk: 10, def: 3 },
  grow: { hp: 13, mp: 14, atk: 2.35, def: 0.75 },
  cores: { chest: '#5a3f9a', legs: '#2f2a4a', feet: '#3a2a3a', acc: '#26356e', hair: '#e8dcc8' },
  proj: 'arcaneBasic',
  specs: [
    {
      id: 'elemental',
      n: 'Elementalista',
      i: 'crystal-ball',
      c: '#5fd0ff',
      desc: 'Usa fogo, gelo, terra e raio. Bom contra grupos.',
      b: { aoe: 15, atk: 8 },
    },
    {
      id: 'draconico',
      n: 'Dracomante',
      i: 'beast-eye',
      c: '#ff7a4a',
      desc: 'Luta com garras, sopro de fogo e dragões.',
      b: { atk: 12, dot: 20 },
    },
    {
      id: 'espectral',
      n: 'Espectralista',
      i: 'ghost',
      c: '#9ff5e8',
      desc: 'Chama fantasmas e rouba vida do alvo.',
      b: { summ: 40, ls: 3 },
    },
  ],
  skills: [],
};
CLASSES.necromante.papel = 'Mortos e maldições';
Object.assign(ALLIES, {
  elem_fogo: {
    n: 'Elemental de Fogo',
    spr: 'm3:elemental_fogo',
    scale: 0.85,
    atkPct: 60,
    hpPct: 50,
    tint: '#ff7a2f',
    rng: 4,
    orb: 'fogo',
  },
  elem_gelo: {
    n: 'Elemental de Gelo',
    spr: 'm3:elemental_gelo',
    scale: 0.85,
    atkPct: 50,
    hpPct: 60,
    tint: '#7fd3ff',
    rng: 4,
    orb: 'gelo',
  },
  golem_inv: { n: 'Golem de Pedra', spr: 'm3:golem', scale: 1.05, atkPct: 110, hpPct: 140, tint: '#b8935c' },
  filhote: { n: 'Draco Jovem', spr: 'm3:draconiano', scale: 0.85, atkPct: 50, hpPct: 60, tint: '#ff8a4a' },
  dragao_inv: {
    n: 'Dragão Ancestral',
    spr: 'm3:dragao',
    scale: 1.1,
    atkPct: 110,
    hpPct: 150,
    tint: '#ff7a4a',
    rng: 4,
    orb: 'draconico',
  },
  espirito: {
    n: 'Espírito Errante',
    spr: 'm3:observador',
    scale: 0.75,
    atkPct: 45,
    hpPct: 40,
    tint: '#9ff5e8',
    rng: 4,
    orb: 'espectral',
  },
});
const SPEC2 = {
  furia: [
    {
      id: 'gf1',
      n: 'Corte Abissal',
      i: 'broadsword',
      k: 'hit',
      mult: 1.6,
      mp: 4,
      cd: 1000,
      desc: 'Um corte negro fica aberto no ar e estoura.',
    },
    {
      id: 'gf2',
      n: 'Passo Sangrento',
      i: 'charging-bull',
      k: 'dash',
      mult: 1.85,
      mp: 10,
      cd: 8000,
      range: 6,
      desc: 'Atravessa o alvo. Os cortes só aparecem depois.',
    },
    {
      id: 'gf3',
      n: 'Pacto da Lâmina',
      i: 'shouting',
      k: 'buff',
      b: { atk: 25 },
      dur: 10000,
      mp: 12,
      cd: 24000,
      desc: 'A espada amaldiçoada desperta: +25% de ataque por 10 s.',
    },
    {
      id: 'gf4',
      n: 'Três Ruínas',
      i: 'crossed-swords',
      k: 'multi',
      mult: 1,
      cnt: 3,
      same: 1,
      mp: 14,
      cd: 7000,
      desc: 'Três golpes seguidos, cada um maior que o outro.',
    },
    {
      id: 'gf5',
      n: 'Fenda',
      i: 'enrage',
      k: 'aoe',
      mult: 2.05,
      rad: 2.2,
      mp: 16,
      cd: 9000,
      desc: 'Crava a espada e o chão se abre em brasa à sua volta.',
    },
    {
      id: 'gf6',
      n: 'Lua de Ruína',
      i: 'energy-sword',
      k: 'hit',
      mult: 2.55,
      range: 5,
      mp: 14,
      cd: 8000,
      desc: 'Um corte em meia-lua voa rasgando o chão até o alvo.',
    },
    {
      id: 'gf7',
      n: 'Sede de Sangue',
      i: 'bleeding-heart',
      k: 'buff',
      b: { aspd: 40, ls: 10 },
      dur: 8000,
      mp: 18,
      cd: 30000,
      desc: '+40% de velocidade de ataque e roubo de vida.',
    },
    {
      id: 'gf8',
      n: 'Execução',
      i: 'fist',
      k: 'aoeT',
      mult: 2.75,
      rad: 1.5,
      range: 3,
      mp: 20,
      cd: 11000,
      desc: 'Tudo para por um instante. Um único corte, e a área explode.',
    },
    {
      id: 'gf9',
      n: 'Solo Maldito',
      i: 'lava',
      k: 'zone',
      mult: 0.84,
      rad: 1.9,
      dur: 4000,
      tick: 500,
      range: 4,
      mp: 24,
      cd: 16000,
      desc: 'O chão racha e cortes negros se abrem no ar sem parar.',
    },
    {
      id: 'gf10',
      n: 'Fim dos Tempos',
      i: 'muscle-up',
      k: 'aoe',
      mult: 5.35,
      rad: 3.4,
      mp: 35,
      cd: 45000,
      desc: 'Um corte gigante parte o cenário ao meio e a fenda explode.',
    },
  ],
  armas: [
    {
      id: 'gm1',
      n: 'Fio de Luz',
      i: 'bloody-sword',
      k: 'dot',
      mult: 0.75,
      ini: 1,
      dur: 6000,
      tick: 1000,
      mp: 4,
      cd: 1000,
      desc: 'Um risco quase invisível. A ferida abre depois e sangra por 6 s.',
    },
    {
      id: 'gm2',
      n: 'Espada Viva',
      i: 'winged-sword',
      k: 'hit',
      mult: 2.45,
      range: 6,
      mp: 10,
      cd: 5000,
      desc: 'A lâmina de luz voa, atravessa o alvo e volta sozinha.',
    },
    {
      id: 'gm3',
      n: 'Corte Gêmeo',
      i: 'crossed-sabres',
      k: 'multi',
      mult: 1.6,
      cnt: 2,
      same: 1,
      mp: 12,
      cd: 5500,
      desc: 'Dois cortes espelhados que se cruzam no alvo.',
    },
    {
      id: 'gm4',
      n: 'Guarda Perfeita',
      i: 'swords-emblem',
      k: 'shield',
      pct: 28,
      dur: 8000,
      mp: 16,
      cd: 22000,
      desc: 'A espada risca um globo de prata que absorve 28% da vida.',
    },
    {
      id: 'gm5',
      n: 'Saque Relâmpago',
      i: 'sword-wound',
      k: 'line',
      mult: 3.05,
      range: 4,
      mp: 14,
      cd: 8000,
      desc: 'Um clarão atravessa todos à frente.',
    },
    {
      id: 'gm6',
      n: 'Silêncio',
      i: 'decapitation',
      k: 'hit',
      mult: 3.9,
      exec: 2,
      mp: 18,
      cd: 10000,
      desc: 'O mundo para, e só então o corte aparece. Dano dobrado em alvos com menos de 30% de vida.',
    },
    {
      id: 'gm7',
      n: 'Foco do Mestre',
      i: 'strong',
      k: 'buff',
      b: { crit: 20, dot: 40 },
      dur: 10000,
      mp: 14,
      cd: 28000,
      desc: '+20% de crítico e +40% de sangramento.',
    },
    {
      id: 'gm8',
      n: 'Cinco Luas',
      i: 'sword-spin',
      k: 'multi',
      mult: 1,
      cnt: 5,
      same: 1,
      mp: 22,
      cd: 12000,
      desc: 'Cinco cortes em estrela no mesmo alvo.',
    },
    {
      id: 'gm9',
      n: 'Voo das Lâminas',
      i: 'broadhead-arrow',
      k: 'multi',
      mult: 1.5,
      cnt: 5,
      range: 5,
      mp: 22,
      cd: 11000,
      desc: 'Cinco adagas de luz se armam no ar e partem para alvos diferentes.',
    },
    {
      id: 'gm10',
      n: 'Mil Cortes',
      i: 'holy-symbol',
      k: 'aoe',
      at: 1,
      range: 5,
      mult: 6.35,
      rad: 3.2,
      mp: 35,
      cd: 45000,
      desc: 'O ar se enche de riscos e, no fim, tudo se parte de uma vez.',
    },
  ],
  gladiador: [
    {
      id: 'gg1',
      n: 'Volta de Ouro',
      i: 'sword-spin',
      k: 'aoe',
      mult: 1.3,
      rad: 1.7,
      mp: 4,
      cd: 1000,
      desc: 'Um giro largo que atinge todos em volta.',
    },
    {
      id: 'gg2',
      n: 'Entrada Triunfal',
      i: 'charging-bull',
      k: 'dash',
      mult: 1.3,
      mp: 10,
      cd: 8000,
      range: 6,
      desc: 'Vira um cometa de ouro e cai em cima do alvo.',
    },
    {
      id: 'gg3',
      n: 'Lança do Sol',
      i: 'heavy-arrow',
      k: 'hit',
      mult: 1.7,
      range: 6,
      mp: 12,
      cd: 6000,
      desc: 'Uma lança de luz que atravessa o ar e explode.',
    },
    {
      id: 'gg4',
      n: 'Tempestade de Areia',
      i: 'tornado',
      k: 'hit',
      mult: 1.2,
      slow: 1,
      range: 2,
      mp: 10,
      cd: 8000,
      desc: 'Um sopro de areia acesa cega e desacelera o alvo.',
    },
    {
      id: 'gg5',
      n: 'Passo do Colosso',
      i: 'earth-crack',
      k: 'aoe',
      mult: 1.7,
      rad: 2.6,
      slow: 1,
      mp: 22,
      cd: 13000,
      desc: 'Um pisão, e o chão afunda em anéis de luz. Desacelera os inimigos.',
    },
    {
      id: 'gg6',
      n: 'Glória',
      i: 'trophy-cup',
      k: 'buff',
      b: { atk: 20, aoe: 25, ls: 5 },
      dur: 10000,
      mp: 16,
      cd: 28000,
      desc: '+20% de dano, +25% em área e roubo de vida.',
    },
    {
      id: 'gg7',
      n: 'Ciclone Dourado',
      i: 'crossed-swords',
      k: 'zone',
      self: 1,
      mult: 0.51,
      rad: 1.9,
      dur: 4000,
      tick: 500,
      mp: 24,
      cd: 16000,
      desc: 'Lâminas de ouro giram e andam com você.',
    },
    {
      id: 'gg8',
      n: 'Égide',
      i: 'round-shield',
      k: 'shield',
      pct: 32,
      dur: 10000,
      mp: 16,
      cd: 24000,
      desc: 'Um escudo de sol absorve 32% da vida em dano.',
    },
    {
      id: 'gg9',
      n: 'Queda do Sol',
      i: 'anvil-impact',
      k: 'aoeT',
      mult: 2.15,
      rad: 1.8,
      range: 4,
      mp: 24,
      cd: 12000,
      desc: 'Um pequeno sol cai e explode na área.',
    },
    {
      id: 'gg10',
      n: 'Arena Eterna',
      i: 'crown',
      k: 'aoe',
      mult: 3.85,
      rad: 3.6,
      mp: 36,
      cd: 45000,
      desc: 'Pilares de luz fecham o círculo, correm para o centro e tudo explode.',
    },
  ],
  punho: [
    {
      id: 'hp1',
      n: 'Um-Dois',
      i: 'fist',
      k: 'multi',
      mult: 0.8,
      cnt: 2,
      same: 1,
      mp: 4,
      cd: 1000,
      desc: 'Dois socos de luz, um de cada lado.',
    },
    {
      id: 'hp2',
      n: 'Punho Cometa',
      i: 'charging-bull',
      k: 'dash',
      mult: 1.75,
      mp: 10,
      cd: 7000,
      range: 6,
      desc: 'Você voa atrás de um punho em chamas.',
    },
    {
      id: 'hp3',
      n: 'Gancho Ascendente',
      i: 'mailed-fist',
      k: 'hit',
      mult: 2.55,
      slow: 1,
      mp: 12,
      cd: 6000,
      desc: 'Um punho de luz sobe e leva o alvo junto. Desacelera.',
    },
    {
      id: 'hp4',
      n: 'Punho de Chi',
      i: 'energy-sword',
      k: 'hit',
      mult: 2.25,
      range: 6,
      mp: 12,
      cd: 5500,
      desc: 'Lança a força do soco à distância.',
    },
    {
      id: 'hp5',
      n: 'Terremoto',
      i: 'earth-crack',
      k: 'aoe',
      mult: 2.05,
      rad: 2.2,
      slow: 1,
      mp: 18,
      cd: 10000,
      desc: 'Um punho gigante cai do alto e parte o chão. Desacelera.',
    },
    {
      id: 'hp6',
      n: 'Quatro Chamas',
      i: 'flame',
      k: 'buff',
      b: { atk: 25, critDmg: 40 },
      dur: 10000,
      mp: 16,
      cd: 26000,
      desc: 'Quatro chamas rodam em volta: +25% de ataque e +40% de dano crítico.',
    },
    {
      id: 'hp7',
      n: 'Cem Punhos',
      i: 'strong',
      k: 'multi',
      mult: 0.6,
      cnt: 7,
      same: 1,
      mp: 24,
      cd: 11000,
      desc: 'Uma rajada de punhos de luz que termina num golpe enorme.',
    },
    {
      id: 'hp8',
      n: 'Onda de Choque',
      i: 'ore',
      k: 'line',
      mult: 2.55,
      range: 6,
      mp: 18,
      cd: 9000,
      desc: 'O soco corre pelo chão e abre tudo na linha.',
    },
    {
      id: 'hp9',
      n: 'Corpo de Bronze',
      i: 'shield',
      k: 'shield',
      pct: 30,
      dur: 9000,
      mp: 16,
      cd: 24000,
      desc: 'Palmas de luz rodam em volta e absorvem 30% da vida em dano.',
    },
    {
      id: 'hp10',
      n: 'Palma do Céu',
      i: 'sunrise',
      k: 'aoeT',
      mult: 6.05,
      rad: 3,
      range: 5,
      mp: 40,
      cd: 48000,
      desc: 'Uma mão gigante se forma no céu e desce sobre os inimigos.',
    },
  ],
  vento: [
    {
      id: 'hv1',
      n: 'Chute Crescente',
      i: 'sprint',
      k: 'hit',
      mult: 1.6,
      mp: 4,
      cd: 1000,
      desc: 'Dois cortes de vento no mesmo chute.',
    },
    {
      id: 'hv2',
      n: 'Voo da Garça',
      i: 'eagle-emblem',
      k: 'dash',
      mult: 2.3,
      mp: 8,
      cd: 6000,
      range: 7,
      desc: 'Abre asas de vento e plana até o alvo.',
    },
    {
      id: 'hv3',
      n: 'Hélice de Ar',
      i: 'moon',
      k: 'hit',
      mult: 2.85,
      range: 6,
      mp: 10,
      cd: 4500,
      desc: 'Lâminas de vento giram até o alvo.',
    },
    {
      id: 'hv4',
      n: 'Roda dos Ventos',
      i: 'tornado',
      k: 'aoe',
      mult: 2.6,
      rad: 2.2,
      mp: 16,
      cd: 8000,
      desc: 'O vento abre em leque e corta tudo em volta.',
    },
    {
      id: 'hv5',
      n: 'Passo do Vento',
      i: 'boots',
      k: 'buff',
      b: { aspd: 40, spd: 1 },
      dur: 8000,
      mp: 12,
      cd: 20000,
      desc: 'Asas nos pés: você corre e ataca muito mais rápido por 8 s.',
    },
    {
      id: 'hv6',
      n: 'Quatro Ventos',
      i: 'magic-swirl',
      k: 'multi',
      mult: 1.15,
      cnt: 4,
      same: 1,
      mp: 16,
      cd: 7500,
      desc: 'Quatro rajadas, uma de cada lado, no mesmo alvo.',
    },
    {
      id: 'hv7',
      n: 'Olho do Furacão',
      i: 'lightning-storm',
      k: 'zone',
      mult: 1.05,
      rad: 2,
      dur: 3500,
      tick: 500,
      range: 5,
      mp: 24,
      cd: 15000,
      desc: 'Um furacão corta a área.',
    },
    {
      id: 'hv8',
      n: 'Véu de Brisa',
      i: 'leaf-swirl',
      k: 'shield',
      pct: 26,
      dur: 8000,
      mp: 14,
      cd: 20000,
      desc: 'Fitas de vento desviam 26% da vida em dano.',
    },
    {
      id: 'hv9',
      n: 'Sopro do Tufão',
      i: 'snowflake',
      k: 'line',
      mult: 3.4,
      range: 7,
      slow: 1,
      mp: 18,
      cd: 9500,
      desc: 'Uma rajada em espiral atravessa a linha e desacelera.',
    },
    {
      id: 'hv10',
      n: 'Dragão do Vento',
      i: 'star-swirl',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 7.1,
      rad: 3.4,
      mp: 40,
      cd: 46000,
      desc: 'Um dragão de vento sobe em círculos, mergulha e explode.',
    },
  ],
  harmonia: [
    {
      id: 'hh1',
      n: 'Palma Serena',
      i: 'sparkles',
      k: 'hit',
      mult: 1.5,
      range: 5,
      mp: 4,
      cd: 1000,
      desc: 'Uma palma de luz voa até o alvo.',
    },
    {
      id: 'hh2',
      n: 'Respiração Profunda',
      i: 'healing',
      k: 'heal',
      pct: 26,
      mp: 14,
      cd: 7500,
      desc: 'A luz entra, floresce e cura 26% da vida.',
    },
    {
      id: 'hh3',
      n: 'Flores Cortantes',
      i: 'rose',
      k: 'multi',
      mult: 1.15,
      cnt: 4,
      range: 6,
      mp: 14,
      cd: 5500,
      desc: 'Quatro flores de luz caçam alvos diferentes.',
    },
    {
      id: 'hh4',
      n: 'Chuva de Cerejeira',
      i: 'heart-plus',
      k: 'hot',
      pct: 3.5,
      dur: 9000,
      tick: 1000,
      mp: 14,
      cd: 16000,
      desc: 'Pétalas caem em volta e curam 3,5% por segundo por 9 s.',
    },
    {
      id: 'hh5',
      n: 'Bolha de Paz',
      i: 'water-drop',
      k: 'shield',
      pct: 34,
      dur: 10000,
      mp: 18,
      cd: 22000,
      desc: 'Um globo com pétalas absorve 34% da vida em dano.',
    },
    {
      id: 'hh6',
      n: 'Maré Serena',
      i: 'moon-orbit',
      k: 'aoe',
      mult: 2.3,
      rad: 2.5,
      leech: 15,
      mp: 20,
      cd: 10000,
      desc: 'Três ondas de luz ferem e devolvem vida.',
    },
    {
      id: 'hh7',
      n: 'Jardim de Luz',
      i: 'plants-and-animals',
      k: 'zone',
      self: 1,
      mult: 0.51,
      heal: 3,
      rad: 2.1,
      dur: 6000,
      tick: 1000,
      mp: 22,
      cd: 20000,
      desc: 'Uma flor enorme no chão anda com você, cura e fere.',
    },
    {
      id: 'hh8',
      n: 'Mente Vazia',
      i: 'triple-yin',
      k: 'buff',
      b: { atk: 20, heal: 40, def: 20 },
      dur: 12000,
      mp: 16,
      cd: 28000,
      desc: 'Uma mandala acende: +20% de dano, +40% de cura e +20% de defesa.',
    },
    {
      id: 'hh9',
      n: 'Véu da Aurora',
      i: 'sunbeams',
      k: 'line',
      mult: 2.95,
      range: 7,
      mp: 22,
      cd: 11000,
      desc: 'Uma cortina de cores atravessa a linha.',
    },
    {
      id: 'hh10',
      n: 'Lótus Infinito',
      i: 'flower-twirl',
      k: 'aoe',
      mult: 4.35,
      rad: 3.4,
      healPct: 60,
      mp: 44,
      cd: 55000,
      desc: 'Um lótus gigante abre, cura 60% e explode em pétalas.',
    },
  ],
  elemental: [
    {
      id: 'ie1',
      n: 'Esfera de Água',
      i: 'drop',
      k: 'hit',
      mult: 1.45,
      slow: 1,
      range: 6,
      mp: 4,
      cd: 1000,
      desc: 'Uma esfera viva de água estoura e desacelera.',
    },
    {
      id: 'ie2',
      n: 'Chamar Fogo',
      i: 'fire',
      k: 'summon',
      what: 'elem_fogo',
      count: 1,
      max: 2,
      dur: 25000,
      mp: 18,
      cd: 11000,
      desc: 'Brasas se juntam e nasce um elemental de fogo.',
    },
    {
      id: 'ie3',
      n: 'Cristais da Terra',
      i: 'crystal-growth',
      k: 'aoeT',
      mult: 1.3,
      rad: 1.8,
      range: 6,
      mp: 18,
      cd: 8000,
      desc: 'Cristais acesos rompem o chão na área.',
    },
    {
      id: 'ie4',
      n: 'Chamar Gelo',
      i: 'frozen-orb',
      k: 'summon',
      what: 'elem_gelo',
      count: 1,
      max: 2,
      dur: 25000,
      mp: 18,
      cd: 11000,
      desc: 'Um floco gigante gira, quebra e nasce um elemental de gelo.',
    },
    {
      id: 'ie5',
      n: 'Arco Voltaico',
      i: 'lightning-arc',
      k: 'chain',
      mult: 0.88,
      cnt: 5,
      range: 6,
      mp: 18,
      cd: 8500,
      desc: 'O raio pula entre 5 inimigos.',
    },
    {
      id: 'ie6',
      n: 'Pacto dos Quatro',
      i: 'mineral-heart',
      k: 'buff',
      b: { atk: 20, summ: 40, aoe: 15 },
      dur: 12000,
      mp: 16,
      cd: 28000,
      desc: 'Os quatro elementos rodam em volta e fortalecem você e os elementais.',
    },
    {
      id: 'ie7',
      n: 'Tempestade',
      i: 'lightning-storm',
      k: 'zone',
      mult: 0.52,
      rad: 2.2,
      dur: 4000,
      tick: 500,
      range: 6,
      mp: 26,
      cd: 15000,
      desc: 'Uma nuvem acesa castiga a área com chuva e raios.',
    },
    {
      id: 'ie8',
      n: 'Anel de Cristal',
      i: 'skull-shield',
      k: 'shield',
      pct: 34,
      dur: 10000,
      mp: 18,
      cd: 22000,
      desc: 'Seis cristais rodam em volta e absorvem 34% da vida em dano.',
    },
    {
      id: 'ie9',
      n: 'Despertar o Golem',
      i: 'troll',
      k: 'summon',
      what: 'golem_inv',
      count: 1,
      max: 1,
      dur: 30000,
      mp: 30,
      cd: 32000,
      desc: 'Um punho de pedra rompe o chão e o golem levanta para defender você.',
    },
    {
      id: 'ie10',
      n: 'Convergência',
      i: 'star-medal',
      k: 'aoeT',
      mult: 3.5,
      rad: 3.4,
      range: 7,
      mp: 48,
      cd: 50000,
      desc: 'Os quatro elementos se juntam num ponto e explodem.',
    },
  ],
  draconico: [
    {
      id: 'id1',
      n: 'Cabeça de Fogo',
      i: 'fireball',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      desc: 'Uma cabeça de dragão voa até o alvo.',
    },
    {
      id: 'id2',
      n: 'Ovo Ancestral',
      i: 'cut-diamond',
      k: 'summon',
      what: 'filhote',
      count: 1,
      max: 2,
      dur: 25000,
      mp: 18,
      cd: 12000,
      desc: 'Um ovo em brasa racha e sai um draco jovem.',
    },
    {
      id: 'id3',
      n: 'Sopro Rubro',
      i: 'fire-wave',
      k: 'line',
      mult: 1,
      range: 6,
      mp: 16,
      cd: 7500,
      desc: 'A cabeça do dragão surge ao seu lado e cospe fogo na linha.',
    },
    {
      id: 'id4',
      n: 'Olhar do Predador',
      i: 'beast-eye',
      k: 'buff',
      b: { crit: 18, atk: 15 },
      dur: 10000,
      mp: 14,
      cd: 24000,
      desc: 'Um olho de dragão abre no alto: +18% de crítico e +15% de dano.',
    },
    {
      id: 'id5',
      n: 'Garra Dracônica',
      i: 'flaming-claw',
      k: 'aoeT',
      mult: 1.05,
      rad: 1.6,
      range: 5,
      mp: 18,
      cd: 9000,
      desc: 'Três garras de luz rasgam a área.',
    },
    {
      id: 'id6',
      n: 'Manto do Dragão',
      i: 'winged-shield',
      k: 'shield',
      pct: 32,
      dur: 10000,
      mp: 18,
      cd: 22000,
      desc: 'Asas de dragão se fecham em volta e absorvem 32% da vida.',
    },
    {
      id: 'id7',
      n: 'Lava Viva',
      i: 'lava',
      k: 'zone',
      mult: 0.36,
      rad: 2.2,
      dur: 5000,
      tick: 500,
      range: 6,
      mp: 26,
      cd: 16000,
      desc: 'O chão vira lava.',
    },
    {
      id: 'id8',
      n: 'Forma de Dragão',
      i: 'wolf-head',
      k: 'buff',
      b: { atk: 35, def: 25, aspd: 15 },
      dur: 10000,
      mp: 24,
      cd: 40000,
      desc: 'Asas e cabeça de dragão nascem de você: +35% de dano, +25% de defesa e ataque mais rápido.',
    },
    {
      id: 'id9',
      n: 'Portal do Dragão',
      i: 'meteor-impact',
      k: 'summon',
      what: 'dragao_inv',
      count: 1,
      max: 1,
      dur: 25000,
      mp: 36,
      cd: 40000,
      desc: 'Um dragão adulto sai do portal para lutar por você.',
    },
    {
      id: 'id10',
      n: 'Revoada de Dragões',
      i: 'comet-spark',
      k: 'zone',
      mult: 0.67,
      rad: 3.2,
      dur: 5000,
      tick: 500,
      range: 7,
      mp: 48,
      cd: 52000,
      desc: 'Dragões mergulham do céu sobre a área por 5 s.',
    },
  ],
  espectral: [
    {
      id: 'is1',
      n: 'Assombrar',
      i: 'ghost',
      k: 'hit',
      mult: 1.5,
      range: 6,
      mp: 4,
      cd: 1000,
      desc: 'Um fantasma atravessa o alvo.',
    },
    {
      id: 'is2',
      n: 'Chamar Espírito',
      i: 'overmind',
      k: 'summon',
      what: 'espirito',
      count: 1,
      max: 3,
      dur: 28000,
      mp: 16,
      cd: 8000,
      desc: 'Um espírito sai do selo e ataca.',
    },
    {
      id: 'is3',
      n: 'Cavalgada das Almas',
      i: 'skull-crossed-bones',
      k: 'line',
      mult: 3.5,
      slow: 1,
      range: 7,
      mp: 16,
      cd: 8500,
      desc: 'Uma onda de fantasmas cruza a linha e desacelera.',
    },
    {
      id: 'is4',
      n: 'Sugar Alma',
      i: 'heart-drop',
      k: 'leech',
      mult: 2.6,
      heal: 45,
      range: 6,
      mp: 14,
      cd: 6000,
      desc: 'Arranca pedaços da alma do alvo e devolve vida.',
    },
    {
      id: 'is5',
      n: 'Véu dos Mortos',
      i: 'moon',
      k: 'shield',
      pct: 33,
      dur: 10000,
      mp: 18,
      cd: 22000,
      desc: 'Fantasmas rondam o globo e absorvem 33% da vida.',
    },
    {
      id: 'is6',
      n: 'Possessão',
      i: 'eclipse',
      k: 'chain',
      mult: 2.3,
      cnt: 5,
      range: 6,
      mp: 18,
      cd: 9000,
      desc: 'O espírito passa de corpo em corpo por 5 inimigos.',
    },
    {
      id: 'is7',
      n: 'Campo das Almas',
      i: 'skull-crack',
      k: 'zone',
      mult: 1.2,
      rad: 2.3,
      dur: 4500,
      tick: 500,
      range: 6,
      mp: 26,
      cd: 15000,
      desc: 'Almas sobem do chão e ferem quem está na área.',
    },
    {
      id: 'is8',
      n: 'Terceiro Olho',
      i: 'crystal-ball',
      k: 'buff',
      b: { summ: 50, cdr: 15, ls: 5 },
      dur: 12000,
      mp: 16,
      cd: 28000,
      desc: 'O olho do além abre: +50% de dano dos espíritos e recarga menor.',
    },
    {
      id: 'is9',
      n: 'Trio Espectral',
      i: 'magic-portal',
      k: 'summon',
      what: 'espirito',
      count: 3,
      max: 6,
      dur: 18000,
      mp: 34,
      cd: 38000,
      desc: 'Três espíritos descem de uma vez.',
    },
    {
      id: 'is10',
      n: 'Olho do Além',
      i: 'death-skull',
      k: 'aoe',
      at: 1,
      range: 6,
      mult: 7.2,
      rad: 3.4,
      leech: 20,
      mp: 48,
      cd: 50000,
      desc: 'Um olho gigante abre no céu, as almas cercam a área e tudo explode. Devolve vida.',
    },
  ],
};
for (const k in SPEC2) SPEC_SKILLS[k] = sk(SPEC2[k].map(s => ({ tag: k, ...s })));
Object.assign(SPEC_WHEELS, {
  punho: [
    ['Calo de Pedra', 'atk', 2, 25, 'fist'],
    ['Mestre dos Golpes', 'sk', 3, 25, 'mailed-fist'],
    ['Osso Partido', 'critDmg', 3, 25, 'skull-crack'],
    ['Postura', 'def', 2, 20, 'shield'],
    ['Fôlego', 'cdr', 0.6, 20, 'sands-of-time'],
    ['Corpo Forte', 'hp', 3, 20, 'heart-plus'],
    ['Punho do Céu', 'sk', 4, 30, 'sunrise'],
    ['Quebra-Montanha', 'atk', 3, 30, 'earth-crack'],
    ['Ponto Vital', 'crit', 0.6, 30, 'crosshair'],
    ['Voto de Riqueza', 'gold', 3, 20, 'two-coins'],
    ['Ruína', 'critDmg', 4, 30, 'strong'],
    ['Discípulo', 'xp', 2, 20, 'spell-book'],
  ],
  vento: [
    ['Rajada', 'aspd', 1.2, 25, 'sprint'],
    ['Fluidez', 'sk', 3, 25, 'tornado'],
    ['Leveza', 'mspd', 1.5, 20, 'boots'],
    ['Reflexo', 'def', 2, 20, 'shield'],
    ['Ritmo', 'cdr', 0.6, 20, 'sands-of-time'],
    ['Olhar Atento', 'crit', 0.5, 20, 'crosshair'],
    ['Furacão', 'sk', 4, 30, 'lightning-storm'],
    ['Mil Passos', 'aspd', 1.2, 30, 'magic-swirl'],
    ['Vendaval', 'aoe', 4, 30, 'tornado'],
    ['Vento da Sorte', 'mf', 3, 20, 'dice-six-faces-six'],
    ['Tempestade Interior', 'atk', 3, 30, 'lightning-arc'],
    ['Peregrino', 'xp', 2, 20, 'spell-book'],
  ],
  harmonia: [
    ['Respiração', 'heal', 3, 25, 'healing'],
    ['Chi Rosa', 'sk', 3, 25, 'sparkles'],
    ['Raiz', 'hp', 3, 25, 'oak-leaf'],
    ['Serenidade', 'def', 2, 20, 'shield'],
    ['Nascente', 'mpr', 5, 20, 'water-drop'],
    ['Foco', 'atk', 2, 20, 'triple-yin'],
    ['Lótus Aberto', 'heal', 4, 30, 'flower-twirl'],
    ['Iluminação', 'sk', 4, 30, 'sun'],
    ['Vida Longa', 'hp', 4, 30, 'heart-plus'],
    ['Oferenda', 'gold', 3, 20, 'two-coins'],
    ['Equilíbrio', 'atk', 3, 30, 'triple-yin'],
    ['Mestre', 'xp', 2, 20, 'spell-book'],
  ],
  elemental: [
    ['Quatro Forças', 'sk', 3, 25, 'crystal-ball'],
    ['Laço Elemental', 'summ', 4, 25, 'fire'],
    ['Tempestade', 'aoe', 3, 25, 'lightning-storm'],
    ['Rocha', 'def', 2, 20, 'ore'],
    ['Maré', 'mpr', 5, 20, 'water-drop'],
    ['Brasa', 'atk', 2, 20, 'flame'],
    ['Convergência', 'sk', 4, 30, 'star-medal'],
    ['Senhor dos Elementos', 'summ', 5, 30, 'crown'],
    ['Cataclismo', 'aoe', 4, 30, 'earth-crack'],
    ['Veio Raro', 'mf', 3, 20, 'cut-diamond'],
    ['Núcleo', 'atk', 3, 30, 'mineral-heart'],
    ['Estudioso', 'xp', 2, 20, 'spell-book'],
  ],
  draconico: [
    ['Sangue de Dragão', 'atk', 3, 25, 'blood'],
    ['Chama Antiga', 'dot', 3, 25, 'flame'],
    ['Domínio', 'sk', 3, 25, 'beast-eye'],
    ['Escamas', 'def', 2, 20, 'winged-shield'],
    ['Ninhada', 'summ', 3, 20, 'wolf-head'],
    ['Vigor Rubro', 'hp', 2, 20, 'heart-plus'],
    ['Rei Dragão', 'sk', 4, 30, 'crown'],
    ['Inferno Rubro', 'dot', 4, 30, 'fire-wave'],
    ['Garras', 'critDmg', 4, 30, 'flaming-claw'],
    ['Tesouro do Covil', 'gold', 3, 20, 'chest'],
    ['Fúria Ancestral', 'atk', 3, 30, 'enrage'],
    ['Linhagem', 'xp', 2, 20, 'spell-book'],
  ],
  espectral: [
    ['Coro', 'summ', 4, 25, 'ghost'],
    ['Sussurros', 'sk', 3, 25, 'overmind'],
    ['Fome', 'ls', 0.3, 25, 'heart-drop'],
    ['Névoa', 'def', 2, 20, 'shield'],
    ['Éter', 'mpr', 5, 20, 'water-drop'],
    ['Presságio', 'cdr', 0.6, 20, 'hourglass'],
    ['Legião Espectral', 'summ', 5, 30, 'death-skull'],
    ['Outro Lado', 'sk', 4, 30, 'magic-portal'],
    ['Dreno', 'ls', 0.4, 30, 'heart-drop'],
    ['Relíquias', 'mf', 3, 20, 'chest'],
    ['Horror', 'atk', 3, 30, 'skull-crack'],
    ['Vidente', 'xp', 2, 20, 'spell-book'],
  ],
});
/* índice de todas as habilidades pelo id (usado para mostrar as dos outros jogadores) */
const SKBY = {};
for (const k in SPEC_SKILLS) for (const s of SPEC_SKILLS[k]) SKBY[s.id] = s;
/* personagens antigos do Guerreiro: a ordem salva da barra usava os nomes da lista única */
for (const k of ['furia', 'armas', 'gladiador'])
  for (let i = 1; i <= 10; i++) SKBY['g' + i] = SKBY['g' + i] || SPEC_SKILLS.furia[i - 1];

/* data/items.js */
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

/* data/fish.js */
/* =====================================================================
   PEIXES — pescaria com minigame.
   onde: id da cidade (ou 'todas')   r: raridade 0..5 (igual aos itens)
   kg: [mínimo, máximo]   preco: ouro por kg   lvl: nível de pesca
   noite: só aparece entre 19h e 5h   vel/pulo: como ele foge no minigame
   ===================================================================== */
const FISH = [
  {
    id: 'lambari',
    n: 'Lambari',
    onde: ['aurora', 'casa'],
    r: 0,
    kg: [0.05, 0.3],
    preco: 40,
    lvl: 1,
    vel: 0.8,
    pulo: 0.2,
    c: '#c8d8e0',
  },
  {
    id: 'tilapia',
    n: 'Tilápia',
    onde: ['aurora', 'casa'],
    r: 0,
    kg: [0.3, 2.2],
    preco: 30,
    lvl: 1,
    vel: 1,
    pulo: 0.25,
    c: '#c8d8e0',
  },
  {
    id: 'truta',
    n: 'Truta Prateada',
    onde: ['aurora'],
    r: 1,
    kg: [0.6, 3.5],
    preco: 45,
    lvl: 5,
    vel: 1.3,
    pulo: 0.35,
    c: '#d8e8f0',
  },
  {
    id: 'carpa',
    n: 'Carpa Dourada',
    onde: ['aurora', 'casa'],
    r: 2,
    kg: [1, 9],
    preco: 70,
    lvl: 10,
    vel: 1.4,
    pulo: 0.45,
    c: '#f2c94c',
  },
  {
    id: 'salmao',
    n: 'Salmão Real',
    onde: ['aurora'],
    r: 3,
    kg: [3, 14],
    preco: 90,
    lvl: 18,
    vel: 1.8,
    pulo: 0.55,
    c: '#ff9f7a',
  },
  {
    id: 'girino',
    n: 'Girino Sorridente',
    onde: ['casa'],
    r: 1,
    kg: [0.01, 0.05],
    preco: 900,
    lvl: 1,
    vel: 1.6,
    pulo: 0.8,
    c: '#7bdc5a',
  },
  {
    id: 'koi',
    n: 'Carpa Koi',
    onde: ['casa'],
    r: 3,
    kg: [2, 8],
    preco: 160,
    lvl: 12,
    vel: 1.5,
    pulo: 0.4,
    c: '#ff8a3d',
  },
  {
    id: 'sardinha',
    n: 'Sardinha',
    onde: ['porto'],
    r: 0,
    kg: [0.05, 0.25],
    preco: 60,
    lvl: 1,
    vel: 1.1,
    pulo: 0.3,
    c: '#b8c8d8',
  },
  {
    id: 'robalo',
    n: 'Robalo',
    onde: ['porto'],
    r: 1,
    kg: [1, 7],
    preco: 55,
    lvl: 4,
    vel: 1.3,
    pulo: 0.35,
    c: '#9fb4c8',
  },
  {
    id: 'pargo',
    n: 'Pargo Coral',
    onde: ['porto'],
    r: 2,
    kg: [1.5, 9],
    preco: 85,
    lvl: 10,
    vel: 1.6,
    pulo: 0.4,
    c: '#ff6b6b',
  },
  {
    id: 'espada',
    n: 'Peixe-Espada',
    onde: ['porto'],
    r: 3,
    kg: [8, 60],
    preco: 70,
    lvl: 20,
    vel: 2.1,
    pulo: 0.6,
    c: '#c0d0ff',
  },
  {
    id: 'polvo',
    n: 'Polvo Abissal',
    onde: ['porto'],
    r: 4,
    kg: [10, 45],
    preco: 140,
    lvl: 30,
    vel: 1.9,
    pulo: 0.9,
    noite: 1,
    c: '#c58cff',
  },
  {
    id: 'dourado',
    n: 'Peixe Dourado da Lenda',
    onde: ['porto'],
    r: 5,
    kg: [3, 12],
    preco: 2500,
    lvl: 40,
    vel: 2.6,
    pulo: 1,
    noite: 1,
    c: '#ffd166',
  },
  {
    id: 'bacalhau',
    n: 'Bacalhau do Gelo',
    onde: ['nevalia'],
    r: 1,
    kg: [2, 12],
    preco: 80,
    lvl: 15,
    vel: 1.4,
    pulo: 0.3,
    c: '#dfefff',
  },
  {
    id: 'glacial',
    n: 'Truta Glacial',
    onde: ['nevalia'],
    r: 2,
    kg: [1, 6],
    preco: 160,
    lvl: 25,
    vel: 1.8,
    pulo: 0.5,
    c: '#7fd3ff',
  },
  {
    id: 'enguia',
    n: 'Enguia de Cristal',
    onde: ['nevalia'],
    r: 3,
    kg: [1, 5],
    preco: 420,
    lvl: 35,
    vel: 2.3,
    pulo: 0.7,
    c: '#9fe8ff',
  },
  {
    id: 'aurora_s',
    n: 'Salmão da Aurora',
    onde: ['nevalia'],
    r: 4,
    kg: [6, 25],
    preco: 380,
    lvl: 45,
    vel: 2.4,
    pulo: 0.8,
    c: '#b36bff',
  },
  {
    id: 'bota',
    n: 'Bota Velha',
    onde: ['todas'],
    r: 0,
    kg: [0.4, 1.2],
    preco: 1,
    lvl: 1,
    vel: 0.3,
    pulo: 0,
    lixo: 1,
    c: '#8a6a3a',
  },
  {
    id: 'bau',
    n: 'Baú Afundado',
    onde: ['todas'],
    r: 4,
    kg: [8, 20],
    preco: 0,
    lvl: 15,
    vel: 0.6,
    pulo: 0.1,
    tesouro: 1,
    c: '#c9a227',
  },
];
/* varas (vendidas pela Pérola, em Porto Coral) */
const RODS = [
  { n: 'Vara de Bambu', zona: 0.24, sorte: 0, preco: 0 },
  { n: 'Vara de Carvalho', zona: 0.29, sorte: 15, preco: 2500 },
  { n: 'Vara de Mitril', zona: 0.34, sorte: 35, preco: 40000 },
  { n: 'Vara Coral', zona: 0.39, sorte: 60, preco: 600000 },
  { n: 'Vara da Maré Eterna', zona: 0.45, sorte: 100, preco: 12000000 },
];
const BAITS = [
  { id: 'minhoca', n: 'Minhoca Gorda', sorte: 25, qtd: 10, preco: 300 },
  { id: 'brilho', n: 'Isca Brilhante', sorte: 60, qtd: 10, preco: 4000 },
  { id: 'lunar', n: 'Isca Lunar', sorte: 120, qtd: 5, preco: 60000 },
];
for (const f of FISH)
  if (!MATS[f.id] && !f.lixo && !f.tesouro) MATS[f.id] = { n: f.n, c: f.c, i: 'fishbone', peixe: 1 };
for (const k of ['tilapia', 'truta', 'salmao']) MATS[k].peixe = 1;

/* data/story.js */
/* =====================================================================
   HISTÓRIA — "A Chama de Aldor". Capítulos com passos em sequência.
   Tipos de passo:
     falar  (npc)                 matar  (qtd, dungeon opcional, monstro opcional)
     chefe  (dungeon)             andar  (dungeon, qtd = andar a alcançar)
     pescar (qtd, cidade opcional) coletar (k: min/erva, qtd)
     colher (qtd)                 cidade (id: entrar na cidade)
     nivel  (qtd)
   dialogo: falas mostradas ao CONCLUIR o passo  ([quem, texto])
   ===================================================================== */
const STORY = [
  {
    id: 'c1',
    n: 'Capítulo 1 · O Despertar',
    lvl: 1,
    passos: [
      {
        t: 'falar',
        npc: 'mirela',
        obj: 'Fale com a Anciã Mirela na praça',
        dialogo: [
          [
            'Anciã Mirela',
            'Ah, finalmente você chegou. Há trinta anos a Chama de Aldor protege estas terras… mas ela está se apagando.',
          ],
          [
            'Anciã Mirela',
            'Criaturas saem das profundezas cada vez com mais força. Precisamos de alguém corajoso. Precisamos de você.',
          ],
          ['Anciã Mirela', 'Comece pelos Esgotos de Aurora. Os ratos estão estranhos, com olhos vermelhos como brasa.'],
        ],
      },
      {
        t: 'matar',
        qtd: 10,
        dungeon: 'esgotos',
        obj: 'Derrote 10 monstros nos Esgotos de Aurora',
        dialogo: [['Você', 'Esses ratos… há uma marca roxa no pelo deles. Alguém está controlando as criaturas.']],
      },
      {
        t: 'falar',
        npc: 'valeria',
        obj: 'Conte à Guardiã Valéria o que você viu',
        dialogo: [
          ['Guardiã Valéria', 'Uma marca roxa? Isso é obra dos Cultistas da Cinza. Pensei que tinham sumido de Aldor.'],
          ['Guardiã Valéria', 'No fundo dos esgotos vive o rei deles. Derrote-o e talvez descubramos o que planejam.'],
        ],
      },
      {
        t: 'chefe',
        dungeon: 'esgotos',
        obj: 'Derrote o chefe dos Esgotos (andar 10)',
        dialogo: [['Você', 'Ele carregava um mapa… um porto à beira-mar, marcado com o mesmo símbolo roxo.']],
      },
      {
        t: 'falar',
        npc: 'mirela',
        obj: 'Volte à Anciã Mirela',
        recompensa: { ouro: 3000, gemas: 2, item: 3 },
        dialogo: [
          [
            'Anciã Mirela',
            'Porto Coral! Então é para lá que eles foram. Use o Portal das Cidades, no fim da avenida oeste.',
          ],
          ['Anciã Mirela', 'Leve isto. Foi meu quando eu era jovem e cheia de sonhos como você.'],
        ],
      },
    ],
  },
  {
    id: 'c2',
    n: 'Capítulo 2 · Marés Sombrias',
    lvl: 5,
    passos: [
      { t: 'cidade', id: 'porto', obj: 'Viaje até Porto Coral pelo Portal das Cidades' },
      {
        t: 'falar',
        npc: 'marina',
        obj: 'Procure a Capitã Marina no porto',
        dialogo: [
          [
            'Capitã Marina',
            'Cultistas? Aqui? Hm… os peixes andam fugindo do píer do meio há semanas. Algo assusta eles.',
          ],
          ['Capitã Marina', 'Pesque um pouco e me diga se você sente a mesma coisa. Os peixes não mentem.'],
        ],
      },
      {
        t: 'pescar',
        qtd: 3,
        cidade: 'porto',
        obj: 'Pesque 3 peixes em Porto Coral',
        dialogo: [['Você', 'A água fica gelada perto do píer… e tem uma luz roxa lá no fundo.']],
      },
      {
        t: 'matar',
        /* era na Toca dos Lupinos, que hoje abre no nível 500: a história parava no nível 5 */
        qtd: 25,
        dungeon: 'esgotos',
        obj: 'Derrote 25 monstros nos Esgotos de Aurora, por onde a água do píer passa',
        dialogo: [['Você', 'Atrás do ninho deles tem uma passagem… com runas de gelo. Isso vem do norte.']],
      },
      {
        t: 'falar',
        npc: 'marina',
        obj: 'Volte à Capitã Marina',
        recompensa: { ouro: 25000, vara: 1, gemas: 3 },
        dialogo: [
          [
            'Capitã Marina',
            'Runas de gelo… só podem vir de Valdória, nos picos. Fica longe, e é perigoso para quem é fraco.',
          ],
          ['Capitã Marina', 'Tome minha vara velha de carvalho. E fique mais forte antes de subir a montanha.'],
        ],
      },
    ],
  },
  {
    id: 'c3',
    n: 'Capítulo 3 · O Coração de Gelo',
    lvl: 500,
    passos: [
      { t: 'nivel', qtd: 500, obj: 'Alcance o nível 500' },
      { t: 'cidade', id: 'nevalia', obj: 'Viaje até Valdória' },
      {
        t: 'falar',
        npc: 'bjorn',
        obj: 'Fale com o Ancião Bjorn na praça da fogueira',
        dialogo: [
          [
            'Ancião Bjorn',
            'Você sobe a montanha procurando os cultistas? Eles roubaram o Coração de Gelo da nossa cripta.',
          ],
          [
            'Ancião Bjorn',
            'Sem ele, o frio desce para o sul e apaga a Chama de Aldor. Siga a trilha deles pela Toca dos Lupinos e traga de volta o que é nosso.',
          ],
        ],
      },
      { t: 'andar', dungeon: 'toca', qtd: 10, obj: 'Chegue ao andar 10 da Toca dos Lupinos' },
      { t: 'coletar', k: 'min', qtd: 5, obj: 'Minere 5 vezes na Pedreira de Cristal de Valdória' },
      {
        t: 'falar',
        npc: 'frida',
        obj: 'Leve os cristais à Domadora Frida',
        recompensa: { ouro: 400000, gemas: 5, item: 4 },
        dialogo: [
          [
            'Domadora Frida',
            'Estes cristais pulsam com a magia do Coração! Com eles posso despertar a forma verdadeira dos pets.',
          ],
          ['Domadora Frida', 'Mas veja… a magia aponta para baixo. Para o Abismo. O líder dos cultistas está lá.'],
        ],
      },
    ],
  },
  {
    id: 'c4',
    n: 'Capítulo 4 · Ecos do Abismo',
    lvl: 5000,
    passos: [
      { t: 'nivel', qtd: 5000, obj: 'Alcance o nível 5.000' },
      {
        t: 'andar',
        dungeon: 'cripta',
        qtd: 10,
        obj: "Desça ao andar 10 da Cripta de Kar'thul, a porta do Abismo",
        recompensa: { ouro: 50000000, gemas: 10, item: 4 },
        dialogo: [
          ['Voz no escuro', 'Você chegou longe, herói… mas a Chama já é minha. Continue descendo, se tiver coragem.'],
          ['', 'Continua nos próximos capítulos…'],
        ],
      },
    ],
  },
];

/* data/pvpbal.js */
/* =====================================================================
   PvP (v110): duelo sem limite de dano por golpe ou por segundo.

   Os dois modos usam a mesma conta. Todo herói parte do corpo de um nível
   100 (eqStats, em js/core/stats.js) e a força vem do que ele montou:
   · Poder real: roda, equipamento e pet, sempre medidos contra o que se
     espera do nível dele, e a diferença de nível entre os dois (pvpNv).
   · Balanceado: só a classe e o jeito de dividir a roda.

   Dano = golpe × pvpRed(ataque, defesa) × pvpFuria(tempo) × pvpNv(níveis).
   O servidor usa este mesmo arquivo (src/regras.js, feito por
   ferramentas/gera_regras.mjs). As tabelas por especialização são medidas
   com o jogo de verdade em ferramentas/pvp_sim.mjs.
   ===================================================================== */

/* dano de cada especialização entre jogadores: "dmg" vale nos dois modos e na batalha 5×5;
   "real" multiplica só no poder real, onde equipamento e roda ajudam mais umas do que outras */
const PVP_BAL = {
  dmg: {
    furia: 0.774,
    armas: 0.736,
    gladiador: 1.058,
    fogo: 0.875,
    gelo: 0.861,
    arcano: 1.127,
    precisao: 0.975,
    tempestade: 0.963,
    selvagem: 0.835,
    bastiao: 1.314,
    vinganca: 0.695,
    juramento: 1.35,
    luz: 1.382,
    natureza: 1.328,
    lua: 0.928,
    ossos: 0.956,
    praga: 0.808,
    sangue: 0.926,
    punho: 0.774,
    vento: 0.854,
    harmonia: 1.162,
    elemental: 0.996,
    draconico: 1.041,
    espectral: 0.936,
  },
  real: {
    furia: 0.751,
    armas: 0.781,
    gladiador: 0.761,
    fogo: 0.758,
    gelo: 0.779,
    arcano: 0.744,
    precisao: 0.711,
    tempestade: 0.748,
    selvagem: 0.759,
    bastiao: 0.828,
    vinganca: 0.81,
    juramento: 0.821,
    luz: 0.782,
    natureza: 0.803,
    lua: 0.756,
    ossos: 0.817,
    praga: 0.76,
    sangue: 0.781,
    punho: 0.74,
    vento: 0.769,
    harmonia: 0.809,
    elemental: 0.807,
    draconico: 0.794,
    espectral: 0.781,
  },
};
const pvpDano = (spec, real) => (PVP_BAL.dmg[spec] || 1) * (real ? PVP_BAL.real[spec] || 1 : 1);
/* firmeza de cada especialização: mexe na defesa, na vida (raiz) e no dano refletido */
const PVP_FIRME = {
  furia: 0.723,
  armas: 0.719,
  gladiador: 0.656,
  fogo: 0.836,
  gelo: 0.719,
  arcano: 0.839,
  precisao: 0.788,
  tempestade: 0.787,
  selvagem: 0.67,
  bastiao: 0.361,
  vinganca: 0.597,
  juramento: 0.458,
  luz: 0.749,
  natureza: 0.812,
  lua: 0.724,
  ossos: 0.734,
  praga: 0.856,
  sangue: 0.803,
  punho: 0.662,
  vento: 0.691,
  harmonia: 0.594,
  elemental: 0.752,
  draconico: 0.708,
  espectral: 0.656,
};
const pvpFirme = spec => PVP_FIRME[spec] || 1;
const pvpCorpo = spec => Math.sqrt(pvpFirme(spec));
const pvpRefl = spec => Math.min(1, pvpFirme(spec));

/* acerto fino dos duelos entre duas especializações, em %: linha "a", posição de "b" depois dela na lista.
   "a" bate em "b" com esse tanto a mais e "b" bate em "a" com o mesmo tanto a menos. Só no duelo entre jogadores.
   Serve para nenhum confronto já começar decidido */
const PVP_PAR = {
  furia: [-1, 4, -2, -2, -1, 1, 3, 1, 1, -2, 1, 7, 1, -1, 3, -2, 3, -2, -2, 2, 1, -4, 2],
  armas: [4, -4, -3, -3, -2, 1, 3, 0, -1, 2, 4, -1, -2, 0, -5, -4, -1, 0, 1, -2, -4, -3],
  gladiador: [5, 4, -1, 2, 9, 9, -3, -6, -3, 13, 5, 5, 6, 1, 5, -6, -5, -4, 3, 1, 4],
  fogo: [2, 0, -2, -4, -1, 2, 4, 4, -2, 3, 1, 0, 2, -1, 4, 6, 3, 1, 3, 0],
  gelo: [0, -2, -3, -5, 1, 3, 4, -6, 2, -1, -1, 0, 0, 5, 4, 1, -2, 0, 1],
  arcano: [-2, -1, -3, 1, 1, 5, 1, 3, -2, -4, 2, 0, 3, 2, 0, 0, 0, -2],
  precisao: [1, -3, -1, -3, 3, -2, 4, -1, -5, 0, 3, 5, 2, 1, -1, 1, -2],
  tempestade: [-2, -3, -7, -3, -2, 3, 2, -2, 0, 4, -2, 0, -2, 1, 3, 1],
  selvagem: [-3, -6, -5, -3, 2, 2, -2, 3, 3, -2, -2, -2, 0, 3, 1],
  bastiao: [-2, 0, 10, 0, 0, 5, -3, 1, -3, -2, -2, 2, -6, -1],
  vinganca: [2, 6, 2, -1, 3, -2, 3, 1, -1, -4, 3, -6, -3],
  juramento: [5, 3, -1, 2, -5, 2, -2, -3, 0, 0, -3, 1],
  luz: [-1, 5, 4, 5, 0, 1, -3, -8, 4, 4, 3],
  natureza: [-2, 0, 1, -1, 1, 2, 1, 0, -1, 0],
  lua: [-1, 0, 0, 5, 2, 0, -1, 1, 1],
  ossos: [4, -2, 0, 1, -2, 1, 3, 1],
  praga: [0, 5, 4, 2, -1, -1, -2],
  sangue: [1, -2, 3, -1, 3, 0],
  punho: [1, 2, 0, -4, -4],
  vento: [2, 0, -3, -3],
  harmonia: [0, -5, -1],
  elemental: [2, -2],
  draconico: [-2],
};
const PVP_ESP = Object.keys(PVP_BAL.dmg);
const pvpPar = (a, b) => {
  const i = PVP_ESP.indexOf(a),
    j = PVP_ESP.indexOf(b);
  if (i < 0 || j < 0 || i === j) return 1;
  const v = ((i < j ? PVP_PAR[a] : PVP_PAR[b]) || [])[Math.abs(i - j) - 1] || 0;
  return Math.exp((i < j ? v : -v) / 100);
};

/* vida de todos no PvP: acerta a duração da luta */
const PVP_HP = 41;
/* a mana volta rápido e cada habilidade gasta pouco */
const PVP_MP = { custo: 0.5, volta: 0.07 };
/* depois de 30 s o dano dos dois lados sobe 5% por segundo: nenhuma luta fica infinita */
const pvpFuria = t => 1 + (Math.max(0, t - 30000) / 1000) * 0.05;
/* curas e escudos demoram mais para voltar; a regeneração parada e o roubo de vida parado têm limite (o das habilidades vale inteiro) */
const PVP_CD_CURA = 6,
  PVP_REGEN = 0.5,
  PVP_LS = 8;
const lsPvp = S => Math.min(PVP_LS, S.B.ls - S.TB.ls) + S.TB.ls;
/* poções do duelo: poucas, para a hora de usar contar */
const PVP_POT = { n: 5, h: 25, m: 40, cd: 6000 };

/* diferença de nível no poder real: quanto o golpe de "a" vale em "b".
   2× o nível = 1,03×; 5× = 1,6×; 10× = 4,2×; 20× = 29×; 50× = 2.400×. Quem é menor perde na mesma medida. */
const pvpNv = (a, b) => {
  const x = Math.log((Math.max(1, +a || 1) + 20) / (Math.max(1, +b || 1) + 20));
  const v = Math.min(1e6, Math.exp(0.1 * Math.pow(Math.abs(x), 3.2)));
  return x >= 0 ? v : 1 / v;
};

/* extras e gemas no poder real: o máximo que cada atributo rende (em %).
   Chega à metade com PVP_MEIO extras Míticos do mesmo tipo, e cada um a mais rende menos */
const PVP_EQ = { atk: 40, hp: 52, def: 75, crit: 24, critDmg: 70, aspd: 25, cdr: 14, sk: 30, ls: 5 },
  PVP_MEIO = 4;
/* conjuntos valem PVP_CONJ do que dizem, o bônus do pet vale PVP_PETB (até PVP_PETM% por atributo) e o golpe dele vale PVP_PETG */
const PVP_CONJ = 0.3,
  PVP_PETB = 0.4,
  PVP_PETM = 12,
  PVP_PETG = 0.5;
/* bônus de cura do equipamento e da roda no poder real */
const PVP_CURA = 0.35;

/* equipamento e pet no poder real.
   Devolve atk, def e hp = parte da peça esperada que ele tem (raiz, até 2×; 1 = set Lendário do nível dele)
   e B = bônus em %. Sem equipamento, os três são 0 e fica só o corpo da classe. */
function pvpEquip(ch) {
  const L = Math.max(1, ch.lvl),
    B = emptyB(),
    sets = {},
    N = {};
  const tem = { atk: 0, def: 0, hp: 0 },
    espera = { atk: 0, def: 0, hp: 0 };
  const base = { atk: 5 + L * 1.05, def: 2 + L * 0.5, hp: 6 + L * 1.3 }; // igual a genItem
  const escala = 1 + Math.log10(L + 1) * 0.35;
  let crit = 0;
  for (const s of SLOTS) {
    for (const k in s.main) if (k in espera) espera[k] += base[k] * s.main[k] * 2.8;
    const it = ch.eq && ch.eq[s.id];
    if (!it) continue;
    const refino = 1 + ((it.ref || 0) * REFINE_BONUS) / 100;
    for (const k in it.main || {}) {
      if (k === 'crit') crit += it.main[k] * 100;
      else if (k in tem) tem[k] += it.main[k] * refino;
    }
    for (const a of it.aff || []) {
      if (!PVP_EQ[a.stat] || (a.stat === 'ls' && s.id !== 'arma')) continue;
      const cheio = AFFIXES.find(q => q.stat === a.stat).v * 6 * escala; // extra Mítico médio do nível dele
      N[a.stat] = (N[a.stat] || 0) + a.v / cheio;
    }
    for (const g of it.sock || []) {
      if (!g) continue;
      const [id, t] = String(g).split('_'),
        G = GEMS.find(q => q.id === id);
      if (!G || !PVP_EQ[G.stat]) continue;
      const V = GEM_VALUES[G.stat];
      N[G.stat] = (N[G.stat] || 0) + (0.6 * (V[t - 1] || 0)) / V[V.length - 1];
    }
    if (it.set) sets[it.set] = (sets[it.set] || 0) + 1;
  }
  for (const k in N) if (N[k] > 0) B[k] += (PVP_EQ[k] * N[k]) / (N[k] + (k === 'ls' ? 1 : PVP_MEIO));
  B.crit += Math.min(8, crit * 0.5);
  for (const id in sets) {
    const S = SETS.find(q => q.id === id);
    if (!S) continue;
    for (const [n, b] of [
      [2, S.b2],
      [4, S.b4],
      [6, S.b6],
    ])
      if (sets[id] >= n && b) addB(B, b, PVP_CONJ);
  }
  const pet = emptyB();
  petBonus(ch, pet);
  for (const k in pet)
    if (pet[k] > 0 && !LENTO[k] && k !== 'regen') B[k] = (B[k] || 0) + Math.min(PVP_PETM, pet[k] * PVP_PETB);
  const f = k => Math.min(2, Math.sqrt(Math.max(0, tem[k]) / espera[k]));
  return { atk: f('atk'), def: f('def'), hp: f('hp'), B, sets };
}

/* a roda vale pelo JEITO de distribuir: cada atributo tem um teto e recebe conforme a parte dos pontos que está nele.
   Ouro, experiência e sorte não contam: ponto gasto neles é ponto a menos na luta. */
const PVP_TETO = {
  atk: 20,
  hp: 30,
  def: 40,
  crit: 12,
  critDmg: 40,
  aspd: 20,
  mspd: 25,
  sk: 16,
  aoe: 18,
  dot: 22,
  summ: 25,
  heal: 40,
  cdr: 12,
  mpr: 80,
  ls: 4,
  refl: 8,
  all: 10,
};
function pvpRoda(spec, w, L, real) {
  const nos = wheelFor(spec),
    pts = Math.max(1, wheelPoints(L || 1)),
    B = {},
    Q = {};
  let t = 0;
  w = w || {};
  /* balanceado: quem ainda não montou a roda luta com ela dividida por igual */
  const vazia = !real && !Object.keys(w).length;
  for (const n of nos) {
    const r = vazia ? 1 : w[n.id] || 0;
    if (!PVP_TETO[n.stat] || !(r > 0)) continue;
    Q[n.stat] = (Q[n.stat] || 0) + r;
    t += r;
    if (n.stat2) Q[n.stat2] = (Q[n.stat2] || 0) + r * 0.5;
  }
  if (w.core > 0) {
    Q.all = (Q.all || 0) + w.core;
    t += w.core;
  }
  if (!t) return B;
  /* força da roda: no poder real, a parte dos pontos do nível que ele usou bem; no balanceado só conta a divisão, então todo nível fica igual */
  const f = real ? Math.sqrt(Math.min(1, t / pts)) : 1;
  for (const k in Q) B[k] = PVP_TETO[k] * f * Math.sqrt(Math.min(1, Q[k] / t));
  return B;
}

/* a defesa corta uma porcentagem do golpe (não um valor fixo), assim golpes rápidos e lentos valem igual */
const pvpRed = (atk, def) => {
  const A = 1.5 * Math.max(1, +atk || 1);
  return A / (A + Math.max(0, +def || 0));
};
/* a conta inteira de um golpe: "bruto" é o que sai da habilidade, ms é o tempo de luta e "de/para" são os níveis (só no poder real).
   Todo golpe tira pelo menos 1 de vida */
const pvpConta = (bruto, atk, def, ms, de, para) =>
  Math.max(1, bruto * pvpRed(atk, def) * pvpFuria(ms) * (de ? pvpNv(de, para) : 1));

/* o que esta ficha consegue mandar para o outro, antes da defesa dele. É o que o servidor usa para cortar golpe inventado:
   golpe = o maior golpe possível · ritmo = dano por segundo · reserva = tudo o que pode sair quase ao mesmo tempo
   vidas e cura = quantas vezes a própria vida ela aguenta tomar no começo, com poções e escudos, e quanto mais a cada segundo */
function pvpLimite(S, spec) {
  const B = S.B,
    L = SPEC_SKILLS[spec] || S.C.skills,
    p = v => 1 + (v || 0) / 100,
    E = emptyB();
  for (const s of L) if (s.b) addB(E, s.b); // todos os efeitos ligados ao mesmo tempo
  const comum = S.atk * p(E.atk) * p(B.all) * 1.1 * pvpDano(spec, S.real);
  const critico = p(S.critDmg + E.critDmg),
    medio = 1 + (Math.min(100, S.crit + E.crit) / 100) * (critico - 1);
  const aspd = Math.max(40, S.aspd / p(E.aspd)),
    recarga = 1 - Math.min(65, S.cdr + E.cdr) / 100;
  let golpe = critico,
    reserva = critico,
    ritmo = (medio * 1000) / aspd;
  const curaMais = p(E.heal) * p(S.real ? B.heal * PVP_CURA : 0);
  let vidas = 1 + (PVP_POT.n * PVP_POT.h) / 100,
    cura = 0.02;
  for (const s of L) {
    const tiques = s.tick ? Math.ceil(s.dur / s.tick) : 1;
    const volta =
      (['heal', 'shield', 'hot'].includes(s.k) ? s.pct * tiques : 0) +
      (s.k === 'zone' && s.heal ? s.heal * tiques : 0) +
      (s.healPct || 0) +
      (s.b && s.b.regen ? (s.b.regen * s.dur) / 1000 : 0);
    if (volta) {
      vidas += (volta * curaMais) / 100;
      cura += (volta * curaMais) / 100 / ((s.cd * PVP_CD_CURA) / 1000);
    }
    if (s.leech || s.k === 'leech' || (s.b && s.b.ls)) cura += 0.01; // vida roubada
    if (!s.mult && !s.raios && s.k !== 'summon') continue;
    if (s.k === 'summon') {
      ritmo += ((((s.max + 1) * ALLIES[s.what].atkPct) / 100) * p(B.summ) * p(E.summ) * medio) / 1.1;
      continue;
    }
    if (s.raios) {
      ritmo += (s.raios * 1.5 * p(B.sk) * medio * 1000) / aspd;
      continue;
    }
    let k = 1.5 * p(B.sk) * (s.exec || 1) * (s.venSe || 1) * (1 + (s.missing || 0)) * (1 + (s.longe || 0) * 8);
    if (['aoe', 'aoeT', 'zone', 'marca', 'passo', 'colhe'].includes(s.k)) k *= p(B.aoe) * p(E.aoe);
    if (s.k === 'dot' || s.k === 'colhe') k *= p(B.dot) * p(E.dot);
    const tempo = s.lvl === 1 ? 1000 : (s.lvl === 30 ? RITMO.sup : s.cd * RITMO.cd) * recarga;
    const vezes =
      s.k === 'multi'
        ? s.cnt
        : s.k === 'zone'
          ? Math.ceil(s.dur / s.tick)
          : s.k === 'passo'
            ? Math.ceil(s.chao / s.tick)
            : s.k === 'dot'
              ? Math.ceil(s.dur / s.tick) + 1
              : 1;
    const maior = Math.max(s.mult, s.fim || 0, (s.junta || 0) * 12),
      total = s.mult * vezes + (s.fim || 0) + (s.junta || 0) * 12;
    golpe = Math.max(golpe, maior * k * critico);
    reserva += (s.k === 'dot' || s.k === 'zone' ? Math.min(total, s.mult * 3 + (s.fim || 0)) : total) * k * critico;
    ritmo += ((total * k * medio) / tempo) * 1000;
  }
  ritmo += 1; // pet e dano devolvido
  return { golpe: comum * golpe, reserva: comum * reserva, ritmo: comum * ritmo, vidas, cura };
}

/* PODER (o número que aparece para o jogador e nos rankings) tem as próprias tabelas, separadas do PvP:
   mudar o equilíbrio dos duelos não muda o Poder de ninguém. Só use em power(), em js/core/stats.js */
const PODER_DANO = {
  furia: 0.589248,
  armas: 0.622696,
  gladiador: 0.66864,
  fogo: 2.58129,
  gelo: 1.754944,
  arcano: 2.245188,
  precisao: 1.629888,
  tempestade: 2.367558,
  selvagem: 1.617156,
  bastiao: 1.31983,
  vinganca: 0.745212,
  juramento: 1.22802,
  luz: 2.543497,
  natureza: 2.209545,
  lua: 1.236653,
  ossos: 2.23184,
  praga: 1.7568,
  sangue: 1.179435,
  punho: 0.422331,
  vento: 0.75465,
  harmonia: 0.94107,
  elemental: 2.137775,
  draconico: 1.813196,
  espectral: 1.845536,
};
const PODER_FIRME = {
  furia: 0.535,
  armas: 0.538,
  gladiador: 0.48,
  fogo: 0.627,
  gelo: 0.7,
  arcano: 0.977,
  precisao: 0.769,
  tempestade: 0.731,
  selvagem: 0.601,
  bastiao: 0.521,
  vinganca: 0.505,
  juramento: 0.427,
  luz: 0.776,
  natureza: 0.722,
  lua: 0.708,
  ossos: 0.817,
  praga: 0.72,
  sangue: 0.72,
  punho: 0.572,
  vento: 0.675,
  harmonia: 0.53,
  elemental: 0.711,
  draconico: 0.744,
  espectral: 0.868,
};

/* data/monsters.js */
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
   ia: jeito de lutar nas dungeons (jogo/combate/jeitos.js): cerca, investe, cura, uiva, cospe, recua, drena, furia
   boss: habilidades especiais do chefe (lista):
         circle → círculo vermelho no chão em volta do jogador que explode (desviável)
         ring   → onda em volta do próprio chefe
         rain   → vários círculos pequenos espalhados
         summon → invoca monstros da dungeon
   ===================================================================== */
const MONSTERS = {
  // esgotos
  rato: { n: 'Homem-Rato', spr: 'm3:rato', hp: 0.8, atk: 0.8, def: 0.5, xp: 1, gold: 1, spd: 520, aspd: 1300 },
  morcego: {
    n: 'Morcego das Sombras',
    spr: 'm3:morcego',
    hp: 0.55,
    atk: 0.7,
    def: 0.3,
    xp: 0.8,
    gold: 0.8,
    spd: 360,
    aspd: 1100,
    fly: 1,
  },
  ratazana: {
    n: 'Ratazana Gigante',
    spr: 'm3:ratazana',
    hp: 1.1,
    atk: 0.9,
    def: 0.7,
    xp: 1.1,
    gold: 1,
    spd: 480,
    aspd: 1300,
    scale: 1.1,
  },
  arquirato: {
    n: 'Arquirato Supremo',
    spr: 'm3:arquirato',
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 520,
    aspd: 1400,
    scale: 1.8,
    tint: '#c58cff',
    boss: [
      { k: 'circle', every: 6000, rad: 2, mult: 2.2 },
      { k: 'summon', every: 12000, n: 3 },
    ],
  },
  // floresta
  lobo: { n: 'Lupino Selvagem', spr: 'm3:lobo', hp: 1, atk: 1, def: 0.8, xp: 1, gold: 1, spd: 380, aspd: 1100 },
  lobo_cinza: {
    n: 'Lobo Cinzento',
    spr: 'm3:lobo_cinza',
    hp: 0.8,
    atk: 1.1,
    def: 0.6,
    xp: 0.9,
    gold: 0.9,
    spd: 330,
    aspd: 1000,
    scale: 1.2,
  },
  javali: {
    n: 'Homem-Javali',
    spr: 'm3:javali',
    hp: 1.3,
    atk: 1.1,
    def: 1.1,
    xp: 1.2,
    gold: 1.1,
    spd: 460,
    aspd: 1300,
  },
  lobo_alfa: {
    n: 'Alfa Uivante',
    spr: 'm3:lobo_alfa',
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 420,
    aspd: 1200,
    scale: 1.6,
    tint: '#ff5a5a',
    boss: [
      { k: 'ring', every: 5000, rad: 3, mult: 2.0 },
      { k: 'summon', every: 10000, n: 3 },
    ],
  },
  // covil goblin
  goblin: {
    n: 'Goblin Saqueador',
    spr: 'm3:goblin',
    hp: 0.9,
    atk: 1,
    def: 0.8,
    xp: 1,
    gold: 1.3,
    spd: 420,
    aspd: 1200,
  },
  kobold: {
    n: 'Kobold Ladrão',
    spr: 'm3:kobold',
    hp: 0.8,
    atk: 0.9,
    def: 0.6,
    xp: 0.9,
    gold: 1.5,
    spd: 400,
    aspd: 1100,
  },
  orc: { n: 'Orc Brutamontes', spr: 'm3:orc', hp: 1.5, atk: 1.2, def: 1.2, xp: 1.3, gold: 1.2, spd: 500, aspd: 1400 },
  orc_chefe: {
    n: 'Grokk, o Chefe Orc',
    spr: 'm3:orc_chefe',
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 500,
    aspd: 1400,
    scale: 1.6,
    tint: '#ffd166',
    boss: [
      { k: 'circle', every: 5000, rad: 2.4, mult: 2.4 },
      { k: 'ring', every: 9000, rad: 3, mult: 1.8 },
    ],
  },
  // cripta
  esqueleto: {
    n: 'Esqueleto Antigo',
    spr: 'm3:esqueleto',
    hp: 1,
    atk: 1,
    def: 1.1,
    xp: 1,
    gold: 1,
    spd: 480,
    aspd: 1300,
  },
  zumbi: { n: 'Zumbi Errante', spr: 'm3:zumbi', hp: 1.4, atk: 0.9, def: 0.8, xp: 1.1, gold: 0.9, spd: 620, aspd: 1400 },
  mumia: { n: 'Múmia Amaldiçoada', spr: 'm3:mumia', hp: 1.2, atk: 1, def: 1, xp: 1.1, gold: 1.1, spd: 560, aspd: 1300 },
  rei: {
    n: "Kar'thul, o Rei Ossudo",
    spr: 'm3:rei',
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 560,
    aspd: 1500,
    scale: 1.5,
    tint: '#c084fc',
    boss: [
      { k: 'ring', every: 6000, rad: 3.4, mult: 2.2 },
      { k: 'rain', every: 9000, n: 5, rad: 1.4, mult: 1.8 },
      { k: 'summon', every: 14000, n: 3 },
    ],
  },
  // pântano
  lagarto: {
    n: 'Lagarto Guerreiro',
    spr: 'm3:lagarto',
    hp: 1.1,
    atk: 1.1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 440,
    aspd: 1200,
  },
  sapo: {
    n: 'Homem-Sapo',
    spr: 'm3:sapo',
    hp: 0.9,
    atk: 1,
    def: 0.8,
    xp: 1,
    gold: 1,
    spd: 420,
    aspd: 1100,
    range: 4,
    shot: 'poisonShot',
  },
  cogumelo: {
    n: 'Cogumelo Venenoso',
    spr: 'm3:cogumelo',
    hp: 0.7,
    atk: 1.2,
    def: 0.5,
    xp: 0.9,
    gold: 0.9,
    spd: 700,
    aspd: 1000,
    scale: 1.3,
  },
  lamia: {
    n: 'Lâmia Ancestral',
    spr: 'm3:lamia',
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 520,
    aspd: 1300,
    scale: 1.1,
    tint: '#9be37c',
    range: 5,
    shot: 'poisonShot',
    boss: [
      { k: 'rain', every: 6000, n: 6, rad: 1.4, mult: 2.0 },
      { k: 'circle', every: 8000, rad: 2.6, mult: 2.4 },
    ],
  },
  // minas
  minotauro: {
    n: 'Minotauro',
    spr: 'm3:minotauro',
    hp: 1.5,
    atk: 1.3,
    def: 1.2,
    xp: 1.3,
    gold: 1.1,
    spd: 460,
    aspd: 1400,
  },
  golem: {
    n: 'Golem de Pedra',
    spr: 'm3:golem',
    hp: 2,
    atk: 1.1,
    def: 1.6,
    xp: 1.4,
    gold: 1.2,
    spd: 680,
    aspd: 1600,
    scale: 1.2,
  },
  troll: {
    n: 'Troll das Cavernas',
    spr: 'm3:troll',
    hp: 1.6,
    atk: 1.2,
    def: 1,
    xp: 1.2,
    gold: 1,
    spd: 520,
    aspd: 1400,
  },
  minotauro_rei: {
    n: 'Asterion, o Rei Touro',
    spr: 'm3:minotauro_rei',
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 460,
    aspd: 1400,
    scale: 1.7,
    tint: '#ff7a3d',
    boss: [
      { k: 'circle', every: 4500, rad: 2.2, mult: 2.6 },
      { k: 'ring', every: 8000, rad: 3.6, mult: 2.0 },
    ],
  },
  // gelo
  elemental_gelo: {
    n: 'Elemental de Gelo',
    spr: 'm3:elemental_gelo',
    hp: 1,
    atk: 1.1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 460,
    aspd: 1200,
    range: 4,
    shot: 'iceShot',
  },
  golem_gelo: {
    n: 'Golem de Gelo',
    spr: 'm3:golem_gelo',
    hp: 1.8,
    atk: 1.1,
    def: 1.5,
    xp: 1.3,
    gold: 1.1,
    spd: 640,
    aspd: 1500,
    scale: 1.2,
  },
  esqueleto_gelo: {
    n: 'Esqueleto Gélido',
    spr: 'm3:esqueleto_gelo',
    hp: 1.1,
    atk: 1.1,
    def: 1.1,
    xp: 1.1,
    gold: 1,
    spd: 480,
    aspd: 1300,
  },
  gigante_gelo: {
    n: 'Jötun, o Gigante de Gelo',
    spr: 'm3:gigante_gelo',
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 560,
    aspd: 1500,
    scale: 1.1,
    tint: '#8fd8ff',
    boss: [
      { k: 'rain', every: 5500, n: 7, rad: 1.4, mult: 2.0 },
      { k: 'ring', every: 9000, rad: 3.6, mult: 2.2 },
    ],
  },
  // lava
  demonio: {
    n: 'Demônio Menor',
    spr: 'm3:demonio',
    hp: 1.1,
    atk: 1.2,
    def: 1,
    xp: 1.1,
    gold: 1.1,
    spd: 440,
    aspd: 1200,
  },
  elemental_fogo: {
    n: 'Elemental de Fogo',
    spr: 'm3:elemental_fogo',
    hp: 1,
    atk: 1.2,
    def: 0.9,
    xp: 1,
    gold: 1,
    spd: 440,
    aspd: 1100,
    range: 4,
    shot: 'fireShot',
  },
  esqueleto_fogo: {
    n: 'Esqueleto Ardente',
    spr: 'm3:esqueleto_fogo',
    hp: 1.1,
    atk: 1.2,
    def: 1.1,
    xp: 1.1,
    gold: 1,
    spd: 470,
    aspd: 1300,
  },
  balrog: {
    n: 'Balrog das Profundezas',
    spr: 'm3:balrog',
    scale: 1.25,
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 600,
    aspd: 1600,
    tint: '#ff5a1f',
    boss: [
      { k: 'circle', every: 4000, rad: 2.6, mult: 2.6 },
      { k: 'rain', every: 7000, n: 8, rad: 1.5, mult: 2.0 },
      { k: 'ring', every: 11000, rad: 4, mult: 2.4 },
    ],
  },
  // abismo
  vampiro: {
    n: 'Vampiro Nobre',
    spr: 'm3:vampiro',
    hp: 1.1,
    atk: 1.2,
    def: 1,
    xp: 1.1,
    gold: 1.3,
    spd: 420,
    aspd: 1200,
  },
  gargula: {
    n: 'Gárgula',
    spr: 'm3:gargula',
    hp: 1.3,
    atk: 1.1,
    def: 1.4,
    xp: 1.2,
    gold: 1,
    spd: 480,
    aspd: 1300,
    fly: 1,
  },
  observador: {
    n: 'Observador',
    spr: 'm3:observador',
    hp: 1,
    atk: 1.3,
    def: 0.9,
    xp: 1.2,
    gold: 1.2,
    spd: 520,
    aspd: 1200,
    range: 5,
    shot: 'shadowShot',
    fly: 1,
  },
  serafim: {
    n: 'Serafim Caído',
    spr: 'm3:serafim',
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 520,
    aspd: 1400,
    scale: 1.15,
    tint: '#c58cff',
    range: 4,
    shot: 'shadowShot',
    boss: [
      { k: 'rain', every: 5000, n: 8, rad: 1.5, mult: 2.2 },
      { k: 'circle', every: 7000, rad: 2.8, mult: 2.6 },
      { k: 'summon', every: 12000, n: 2 },
    ],
  },
  // dragão
  draconiano: {
    n: 'Draconiano',
    spr: 'm3:draconiano',
    hp: 1.3,
    atk: 1.3,
    def: 1.2,
    xp: 1.2,
    gold: 1.2,
    spd: 440,
    aspd: 1200,
  },
  gargula_negra: {
    n: 'Gárgula Negra',
    spr: 'm3:gargula_negra',
    hp: 1.4,
    atk: 1.2,
    def: 1.4,
    xp: 1.3,
    gold: 1.1,
    spd: 460,
    aspd: 1300,
    fly: 1,
  },
  cavaleiro_caos: {
    n: 'Cavaleiro do Caos',
    spr: 'm3:cavaleiro_caos',
    hp: 1.5,
    atk: 1.4,
    def: 1.4,
    xp: 1.4,
    gold: 1.3,
    spd: 460,
    aspd: 1300,
  },
  dragao: {
    n: 'Ignaroth, o Dragão Ancestral',
    spr: 'm3:dragao',
    scale: 1.4,
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 560,
    aspd: 1500,
    tint: '#ff3d1f',
    boss: [
      { k: 'circle', every: 3800, rad: 2.8, mult: 2.8 },
      { k: 'rain', every: 6500, n: 9, rad: 1.6, mult: 2.2 },
      { k: 'ring', every: 10000, rad: 4.2, mult: 2.6 },
    ],
  },
  // evento de Natal
  floco: {
    n: 'Floco Assassino',
    spr: 'm3:floco',
    hp: 0.7,
    atk: 1,
    def: 0.6,
    xp: 1,
    gold: 1.2,
    spd: 380,
    aspd: 1000,
    scale: 1.3,
    fly: 1,
  },
  urso_polar: {
    n: 'Urso Polar Furioso',
    spr: 'm3:urso_polar',
    hp: 1.6,
    atk: 1.2,
    def: 1.2,
    xp: 1.3,
    gold: 1.2,
    spd: 520,
    aspd: 1400,
  },
  krampus: {
    n: 'Krampus, o Ladrão do Natal',
    spr: 'm3:krampus',
    hp: 1,
    atk: 1,
    def: 1,
    xp: 1,
    gold: 1,
    spd: 480,
    aspd: 1300,
    scale: 1.6,
    tint: '#ff4d4d',
    boss: [
      { k: 'rain', every: 5000, n: 7, rad: 1.4, mult: 2.0 },
      { k: 'summon', every: 9000, n: 3 },
      { k: 'circle', every: 7000, rad: 2.4, mult: 2.4 },
    ],
  },
  // esgotos: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  rato_curandeiro: {
    n: 'Rato Curandeiro',
    spr: 'm3:rato_curandeiro',
    hp: 0.65,
    atk: 0.754,
    def: 0.4,
    xp: 0.9,
    gold: 0.95,
    spd: 520,
    aspd: 1500,
    range: 4,
    shot: 'poisonShot',
    ia: 'cura',
  },
  rato_bruto: {
    n: 'Rato Brutamontes',
    spr: 'm3:rato_bruto',
    hp: 1.15,
    atk: 1.159,
    def: 0.7,
    xp: 1.1,
    gold: 0.95,
    spd: 540,
    aspd: 1500,
    scale: 1.05,
    ia: 'investe',
  },
  lodo_vivo: {
    n: 'Lodo Vivo',
    spr: 'm3:lodo_vivo',
    hp: 0.65,
    atk: 0.869,
    def: 0.4,
    xp: 0.9,
    gold: 0.9,
    spd: 640,
    aspd: 1300,
    ia: 'cospe',
  },
  // toca: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  lobo_sombrio: {
    n: 'Lobo Sombrio',
    spr: 'm3:lobo_sombrio',
    hp: 0.8,
    atk: 1.135,
    def: 0.6,
    xp: 0.9,
    gold: 0.9,
    spd: 320,
    aspd: 1000,
    scale: 1.2,
    ia: 'cerca',
  },
  urso_raizes: {
    n: 'Urso das Raízes',
    spr: 'm3:urso_raizes',
    hp: 1.45,
    atk: 1.243,
    def: 1.2,
    xp: 1.25,
    gold: 1.1,
    spd: 520,
    aspd: 1400,
    scale: 1.15,
    ia: 'investe',
  },
  uivador: {
    n: 'Uivador Ancião',
    spr: 'm3:uivador',
    hp: 0.85,
    atk: 1.081,
    def: 0.7,
    xp: 0.95,
    gold: 1.0,
    spd: 460,
    aspd: 1300,
    range: 4,
    shot: 'shadowShot',
    ia: 'uiva',
  },
  // covil: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  goblin_lanceiro: {
    n: 'Goblin Lanceiro',
    spr: 'm3:goblin_lanceiro',
    hp: 0.8,
    atk: 1.052,
    def: 0.7,
    xp: 0.95,
    gold: 1.25,
    spd: 440,
    aspd: 1300,
    range: 5,
    shot: 'arrow',
    ia: 'recua',
  },
  goblin_xama: {
    n: 'Xamã Goblin',
    spr: 'm3:goblin_xama',
    hp: 0.8,
    atk: 0.996,
    def: 0.6,
    xp: 0.95,
    gold: 1.4,
    spd: 480,
    aspd: 1400,
    range: 4,
    shot: 'poisonShot',
    ia: 'cura',
  },
  orc_furioso: {
    n: 'Orc Furioso',
    spr: 'm3:orc_furioso',
    hp: 1.6,
    atk: 1.384,
    def: 1.3,
    xp: 1.3,
    gold: 1.35,
    spd: 470,
    aspd: 1400,
    scale: 1.05,
    ia: 'furia',
  },
  // cripta: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  mumia_real: {
    n: 'Múmia Real',
    spr: 'm3:mumia_real',
    hp: 1.35,
    atk: 0.985,
    def: 1.1,
    xp: 1.15,
    gold: 1.1,
    spd: 580,
    aspd: 1400,
    scale: 1.05,
    range: 4,
    shot: 'shadowShot',
    ia: 'cospe',
  },
  noiva_palida: {
    n: 'Noiva Pálida',
    spr: 'm3:noiva_palida',
    hp: 0.95,
    atk: 0.936,
    def: 0.8,
    xp: 1.0,
    gold: 0.95,
    spd: 460,
    aspd: 1300,
    fly: 1,
    range: 5,
    shot: 'iceShot',
    ia: 'recua',
  },
  conde: {
    n: 'Conde da Meia-Noite',
    spr: 'm3:conde',
    hp: 1.3,
    atk: 0.985,
    def: 1.0,
    xp: 1.05,
    gold: 0.95,
    spd: 440,
    aspd: 1300,
    scale: 1.05,
    ia: 'drena',
  },
  // pantano: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  aranha_lodo: {
    n: 'Aranha do Lodo',
    spr: 'm3:aranha_lodo',
    hp: 1.1,
    atk: 1.178,
    def: 0.9,
    xp: 1.05,
    gold: 1.0,
    spd: 400,
    aspd: 1150,
    scale: 1.1,
    ia: 'cerca',
  },
  olho_sangue: {
    n: 'Olho de Sangue',
    spr: 'm3:olho_sangue',
    hp: 0.8,
    atk: 1.178,
    def: 0.7,
    xp: 0.95,
    gold: 0.95,
    spd: 520,
    aspd: 1150,
    fly: 1,
    range: 5,
    shot: 'fireShot',
    ia: 'cospe',
  },
  olho_lodo: {
    n: 'Olho do Lodo',
    spr: 'm3:olho_lodo',
    hp: 0.8,
    atk: 1.124,
    def: 0.7,
    xp: 0.9,
    gold: 0.95,
    spd: 500,
    aspd: 1150,
    fly: 1,
    range: 5,
    shot: 'poisonShot',
    ia: 'recua',
  },
  // minas: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  golem_cristal: {
    n: 'Golem de Cristal',
    spr: 'm3:golem_cristal',
    hp: 2.1,
    atk: 1.137,
    def: 1.6,
    xp: 1.4,
    gold: 1.2,
    spd: 680,
    aspd: 1600,
    scale: 1.2,
    ia: 'cospe',
  },
  mineiro_perdido: {
    n: 'Mineiro Perdido',
    spr: 'm3:mineiro_perdido',
    hp: 1.6,
    atk: 1.236,
    def: 1.2,
    xp: 1.3,
    gold: 1.1,
    spd: 480,
    aspd: 1400,
    ia: 'furia',
  },
  morcego_cristal: {
    n: 'Morcego de Cristal',
    spr: 'm3:morcego_cristal',
    hp: 1.4,
    atk: 1.187,
    def: 1.0,
    xp: 1.2,
    gold: 1.0,
    spd: 360,
    aspd: 1350,
    fly: 1,
    ia: 'cerca',
  },
  // gelo: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  lobo_branco: {
    n: 'Lobo Branco',
    spr: 'm3:lobo_branco',
    hp: 1.0,
    atk: 1.103,
    def: 0.9,
    xp: 1.05,
    gold: 1.0,
    spd: 340,
    aspd: 1200,
    scale: 1.2,
    ia: 'cerca',
  },
  urso_ancestral: {
    n: 'Urso Ancestral',
    spr: 'm3:urso_ancestral',
    hp: 1.65,
    atk: 1.103,
    def: 1.4,
    xp: 1.25,
    gold: 1.05,
    spd: 540,
    aspd: 1450,
    scale: 1.2,
    ia: 'investe',
  },
  draco_geada: {
    n: 'Dragão da Geada',
    spr: 'm3:draco_geada',
    hp: 1.25,
    atk: 1.103,
    def: 1.3,
    xp: 1.1,
    gold: 1.05,
    spd: 560,
    aspd: 1350,
    range: 4,
    shot: 'iceShot',
    ia: 'cospe',
  },
  // forja: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  arauto_brasa: {
    n: 'Arauto da Brasa',
    spr: 'm3:arauto_brasa',
    hp: 0.95,
    atk: 1.149,
    def: 0.9,
    xp: 1.05,
    gold: 1.0,
    spd: 480,
    aspd: 1200,
    range: 4,
    shot: 'fireShot',
    ia: 'cura',
  },
  touro_infernal: {
    n: 'Touro Infernal',
    spr: 'm3:touro_infernal',
    hp: 1.3,
    atk: 1.299,
    def: 1.2,
    xp: 1.15,
    gold: 1.1,
    spd: 460,
    aspd: 1350,
    ia: 'investe',
  },
  cao_infernal: {
    n: 'Cão Infernal',
    spr: 'm3:cao_infernal',
    hp: 0.95,
    atk: 1.149,
    def: 0.9,
    xp: 1.0,
    gold: 1.0,
    spd: 340,
    aspd: 1050,
    scale: 1.25,
    ia: 'cerca',
  },
  // abismo: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  anjo_caido: {
    n: 'Anjo Caído',
    spr: 'm3:anjo_caido',
    hp: 1.1,
    atk: 1.201,
    def: 1.1,
    xp: 1.15,
    gold: 1.2,
    spd: 460,
    aspd: 1250,
    fly: 1,
    ia: 'investe',
  },
  cavaleiro_vazio: {
    n: 'Cavaleiro Caído',
    spr: 'm3:cavaleiro_vazio',
    hp: 1.35,
    atk: 1.201,
    def: 1.3,
    xp: 1.25,
    gold: 1.15,
    spd: 500,
    aspd: 1300,
    ia: 'drena',
  },
  demonio_vazio: {
    n: 'Demônio do Vazio',
    spr: 'm3:demonio_vazio',
    hp: 0.95,
    atk: 1.201,
    def: 0.9,
    xp: 1.1,
    gold: 1.15,
    spd: 440,
    aspd: 1150,
    range: 4,
    shot: 'shadowShot',
    ia: 'cospe',
  },
  // ninho: os três novos somam a mesma vida, o mesmo golpe e o mesmo ganho dos três antigos (v160)
  dragao_rubro: {
    n: 'Dragão Rubro',
    spr: 'm3:dragao_rubro',
    hp: 1.568,
    atk: 1.437,
    def: 1.493,
    xp: 1.362,
    gold: 1.258,
    spd: 540,
    aspd: 1350,
    range: 4,
    shot: 'fireShot',
    ia: 'cospe',
  },
  dragao_musgo: {
    n: 'Dragão do Musgo',
    spr: 'm3:dragao_musgo',
    hp: 1.512,
    atk: 1.415,
    def: 1.44,
    xp: 1.342,
    gold: 1.238,
    spd: 560,
    aspd: 1350,
    range: 4,
    shot: 'poisonShot',
    ia: 'cospe',
  },
  xama_brasa: {
    n: 'Xamã da Brasa',
    spr: 'm3:xama_brasa',
    hp: 1.12,
    atk: 1.262,
    def: 1.067,
    xp: 1.196,
    gold: 1.104,
    spd: 480,
    aspd: 1300,
    range: 4,
    shot: 'fireShot',
    ia: 'cura',
  },
  // natal: mesma regra das cavernas
  duende_ladrao: {
    n: 'Duende Ladrão',
    spr: 'm3:duende_ladrao',
    hp: 0.8,
    atk: 1.003,
    def: 0.7,
    xp: 1.05,
    gold: 1.25,
    spd: 400,
    aspd: 1150,
    ia: 'cerca',
  },
  boneco_maldito: {
    n: 'Boneco de Neve Maldito',
    spr: 'm3:boneco_maldito',
    hp: 1.3,
    atk: 1.161,
    def: 1.1,
    xp: 1.2,
    gold: 1.1,
    spd: 580,
    aspd: 1350,
    range: 4,
    shot: 'iceShot',
    ia: 'cospe',
  },
  rena_sombria: {
    n: 'Rena Sombria',
    spr: 'm3:rena_sombria',
    hp: 1.3,
    atk: 1.214,
    def: 1.1,
    xp: 1.15,
    gold: 1.05,
    spd: 380,
    aspd: 1250,
    scale: 1.1,
    ia: 'investe',
  },
};

/* data/dgniveis.js */
/* =====================================================================
   NÍVEIS E ITENS DAS DUNGEONS (v72, v97) — usado pelo jogo e pelo servidor
   Do nível 1 ao 1 bilhão, cada dungeon cobre uma faixa inteira: os andares
   dela (uns 100) levam até a porta da próxima, então nenhuma fica para trás.
   id: [nível para entrar, níveis a mais por andar, dificuldade, nível antigo, por andar antigo]
   A dificuldade multiplica vida e ataque dos monstros; o xp e o ouro sobem junto.
   ===================================================================== */
const DG_NV = {
  esgotos: [1, 5, 1, 1, 1],
  toca: [500, 10, 1.6, 10, 1],
  covil: [1500, 35, 2, 25, 2],
  cripta: [5000, 250, 2.3, 50, 2],
  pantano: [30000, 1200, 2.3, 100, 3],
  minas: [150000, 8500, 2.3, 200, 4],
  gelo: [1e6, 90000, 2.4, 400, 6],
  forja: [1e7, 400000, 2.6, 700, 8],
  abismo: [5e7, 2e6, 2.8, 1000, 10],
  ninho: [2.5e8, 7.5e6, 3, 1500, 15],
};
/* níveis da v72 à v96, para converter os andares e as dungeons mudadas pelo ADM */
const DG_72 = {
  esgotos: [1, 1],
  toca: [50, 2],
  covil: [250, 8],
  cripta: [1000, 40],
  pantano: [5000, 250],
  minas: [30000, 2200],
  gelo: [250000, 22500],
  forja: [2500000, 225000],
  abismo: [25000000, 2250000],
  ninho: [250000000, 7500000],
};
/* o que cai em cada dungeon (v97): [raridade comum dela, % de vir a raridade seguinte]. 0 Comum · 1 Incomum · 2 Raro · 3 Épico · 4 Lendário.
   Mítico nunca cai: só sai da Forja Mítica. Chefe tem o dobro da chance. Fora das dungeons vale a dungeon do nível do herói */
const DG_DROP = {
  esgotos: [0, 10],
  toca: [1, 10],
  covil: [2, 10],
  cripta: [3, 1],
  pantano: [3, 2],
  minas: [3, 4],
  gelo: [3, 6],
  forja: [3, 8],
  abismo: [3, 10],
  ninho: [3, 15],
};
const dgPorNivel = L => Object.keys(DG_NV).reduce((a, k) => (L >= DG_NV[k][0] ? k : a), 'esgotos');
const dgSorteia = (id, chefe) => {
  const [b, p] = DG_DROP[id] || DG_DROP.esgotos;
  return b + (Math.random() * 100 < p * (chefe ? 2 : 1) ? 1 : 0);
};
/* melhor raridade que o herói pode receber no nível L (loja, bancada, prêmios) */
const rarMax = L => DG_DROP[dgPorNivel(L)][0] + 1,
  rarAte = (r, L) => Math.min(r, rarMax(L));
const dgDif = id => (DG_NV[id] || [])[2] || 1;
/* dungeon guardada com os níveis antigos (inclusive as editadas pelo ADM) passa para os novos; se o ADM escolheu outro nível, fica o dele */
/* os três monstros que cada dungeon tinha até a v159 e os três que entraram na v160 */
const DG_MON = {
  esgotos: ['rato,morcego,ratazana', 'rato_curandeiro,rato_bruto,lodo_vivo'],
  toca: ['lobo,lobo_cinza,javali', 'lobo_sombrio,urso_raizes,uivador'],
  covil: ['goblin,kobold,orc', 'goblin_lanceiro,goblin_xama,orc_furioso'],
  cripta: ['esqueleto,zumbi,mumia', 'mumia_real,noiva_palida,conde'],
  pantano: ['lagarto,sapo,cogumelo', 'aranha_lodo,olho_sangue,olho_lodo'],
  minas: ['minotauro,golem,troll', 'golem_cristal,mineiro_perdido,morcego_cristal'],
  gelo: ['elemental_gelo,golem_gelo,esqueleto_gelo', 'lobo_branco,urso_ancestral,draco_geada'],
  forja: ['demonio,elemental_fogo,esqueleto_fogo', 'arauto_brasa,touro_infernal,cao_infernal'],
  abismo: ['vampiro,gargula,observador', 'anjo_caido,cavaleiro_vazio,demonio_vazio'],
  ninho: ['draconiano,gargula_negra,cavaleiro_caos', 'dragao_rubro,dragao_musgo,xama_brasa'],
};
function dgNova(d) {
  const q = d && DG_NV[d.id],
    m = d && DG_MON[d.id];
  /* dungeon guardada antes da v160 com os monstros de fábrica: ganha os novos também (se o ADM trocou a lista, fica a dele) */
  if (m)
    for (const o of [d, ...(d.andares || [])])
      if (o && Array.isArray(o.monstros) && o.monstros.join() === m[0])
        o.monstros = [...o.monstros, ...m[1].split(',')];
  if (!q || d.dv >= 97) return d;
  const v = d.dv ? DG_72[d.id] : [q[3], q[4]];
  for (const [i, a] of (d.andares || []).entries()) if (a && a.nivel === v[0] + i * v[1]) delete a.nivel;
  if (d.nivel === v[0]) d.nivel = q[0];
  if ((d.nivelPorAndar || 1) === v[1]) d.nivelPorAndar = q[1];
  d.dv = 97;
  return d;
}
/* andares já vencidos: quem chegou a um nível de monstro continua no mesmo nível, agora na dungeon certa */
function dgConverte(c) {
  if (!c || typeof c !== 'object' || c.dv >= 97) return c;
  const V = c.dv ? DG_72 : null;
  c.dv = 97;
  const D = c.dung;
  if (!D || typeof D !== 'object') return c;
  let L = 0;
  for (const k in DG_NV) {
    const f = Math.floor(+D[k] || 0);
    if (f > 0) {
      const q = V ? V[k] : [DG_NV[k][3], DG_NV[k][4]];
      L = Math.max(L, q[0] + (f - 1) * q[1]);
    }
    delete D[k];
  }
  if (!L) return c;
  L = Math.min(L, Math.max(1, +c.lvl || 1));
  let ult = 'esgotos';
  for (const k in DG_NV)
    if (L >= DG_NV[k][0]) {
      D[k] = Math.floor((L - DG_NV[k][0]) / DG_NV[k][1]) + 1;
      ult = k;
    }
  const i = c.idle;
  if (i && DG_NV[i.id]) {
    if (!D[i.id]) i.id = ult;
    i.floor = D[i.id];
  }
  return c;
}

/* core/items.js */
/* ---------------- itens ---------------- */
let UID = Date.now() % 1e7;
/* o material concorda com a peça: "Espada Rúnica", "Perneiras Primordiais" */
const FEMEA = /^(Espada|Maça|Foice|Manopla|Coroa|Couraça|Calças|Grevas|Perneiras|Sandálias|Botas)$/,
  VARIOS = /^(Calças|Grevas|Perneiras|Sandálias|Botas|Escarpes)$/;
function materialDe(base, tier) {
  let m = MATERIALS[tier];
  if (m.startsWith('de ')) return m;
  if (FEMEA.test(base)) m = m.replace(/o$/, 'a');
  return VARIOS.test(base) ? m.replace(/l$/, 'is').replace(/([ao])$/, '$1s') : m;
}
/* raridade: segue a dungeon (o.dg) ou, fora dela, a dungeon do nível do item. A Sorte aumenta a quantidade de itens, não a raridade */
/* sorteio de verdade: no servidor, pick() devolve sempre o primeiro */
const umDe = L => L[Math.floor(Math.random() * L.length)];
function genItem(ilvl, cls, o = {}) {
  const slot = o.slot || (o.set ? umDe(SET_SLOTS) : umDe(SLOTS).id),
    S = SLOTS.find(s => s.id === slot);
  const r = o.r != null ? o.r : dgSorteia(o.dg && DG_DROP[o.dg] ? o.dg : dgPorNivel(ilvl), o.chefe),
    R = RARITIES[r];
  const main = {};
  for (const st in S.main) {
    const c = S.main[st];
    main[st] =
      st === 'atk'
        ? (5 + ilvl * 1.05) * c * R.mult * (0.9 + Math.random() * 0.2)
        : st === 'def'
          ? (2 + ilvl * 0.5) * c * R.mult * (0.9 + Math.random() * 0.2)
          : st === 'hp'
            ? (6 + ilvl * 1.3) * c * R.mult * (0.9 + Math.random() * 0.2)
            : c * (1 + r * 0.5);
  }
  const aff = [];
  const pool = AFFIXES.filter(a => a.stat !== 'ls' || slot === 'arma').sort(() => Math.random() - 0.5);
  const scale = 1 + Math.log10(ilvl + 1) * 0.35;
  for (let i = 0; i < R.aff; i++) {
    const a = pool[i];
    aff.push({ stat: a.stat, v: +(a.v * (r + 1) * scale * (0.7 + Math.random() * 0.6)).toFixed(2), n: a.n });
  }
  const tier = Math.min(MATERIALS.length - 1, Math.floor(Math.log10(ilvl + 1) * 2.2));
  let base = slot === 'arma' ? WEAPON_NAMES[cls] : umDe(BASE_NAMES[slot]);
  let name = `${base} ${materialDe(base, tier)}`;
  if (aff[0]) name += ' ' + aff[0].n;
  const it = {
    uid: ++UID,
    slot,
    cls,
    r,
    ilvl: Math.floor(ilvl),
    main,
    aff,
    ref: 0,
    sock: Array(R.sock).fill(null),
    set: null,
    name,
  };
  if (o.set) {
    const s = typeof o.set === 'string' ? o.set : umDe(SETS).id;
    it.set = s;
    it.name = `${base} · ${SETS.find(x => x.id === s).n}`;
  }
  return it;
}
/* v109: preço de criar um Mítico no nível L. O ouro acompanha o nível; os materiais sobem mais devagar depois do 100 mil */
function miticoCusto(L) {
  L = Math.max(1, +L || 1);
  const m = L <= 1e5 ? L : 1e5 * Math.pow(L / 1e5, 0.35);
  return {
    gold: Math.round(20000 + L * 900),
    fragmento: 120 + Math.floor(m / 4),
    adamantita: 15 + Math.floor(m / 25),
    mitril: 25 + Math.floor(m / 15),
    cristal: 10 + Math.floor(m / 30),
  };
}
/* v109: o Mítico evolui de 10 mil em 10 mil até 1 milhão, e de 10 em 10 milhões do 10 milhões em diante. Devolve o maior degrau que o nível L permite */
const evoDegrau = L => (L >= 1e7 ? Math.floor(L / 1e7) * 1e7 : Math.min(1e6, Math.floor((+L || 0) / 1e4) * 1e4));
/* preço pela distância: subir aos poucos ou de uma vez dá o mesmo total, sempre abaixo de um Mítico novo */
function evoCusto(de, para) {
  const a = miticoCusto(de),
    b = miticoCusto(para),
    o = {};
  for (const k in b) o[k] = Math.max(k === 'gold' ? 1 : 0, Math.ceil((b[k] - a[k]) * 0.8));
  return o;
}
/* o mesmo item no nível novo: guarda a qualidade de cada atributo, o refino, as gemas e o conjunto */
function evoItem(it, para) {
  const a = Math.max(1, it.ilvl),
    f = { atk: L => 5 + L * 1.05, def: L => 2 + L * 0.5, hp: L => 6 + L * 1.3 },
    e = L => 1 + Math.log10(L + 1) * 0.35,
    grau = L => Math.min(MATERIALS.length - 1, Math.floor(Math.log10(L + 1) * 2.2)),
    base = String(it.name).split(' ')[0],
    main = {};
  for (const k in it.main) main[k] = f[k] ? (it.main[k] * f[k](para)) / f[k](a) : it.main[k];
  return {
    ...it,
    ilvl: para,
    main,
    aff: it.aff.map(q => ({ ...q, v: +((q.v * e(para)) / e(a)).toFixed(2) })),
    sock: [...it.sock],
    name: it.set
      ? it.name
      : String(it.name)
          .replace(materialDe(base, grau(a)), '§')
          .replace(MATERIALS[grau(a)], '§')
          .replace('§', materialDe(base, grau(para))),
  };
}
/* v53: roubo de vida só existe na arma. Nas outras peças antigas ele vira Vida, na mesma força */
function semVampiro(it) {
  if (!it || it.slot === 'arma' || !Array.isArray(it.aff)) return;
  for (const a of it.aff)
    if (a.stat === 'ls') {
      a.stat = 'hp';
      a.v = +((a.v * 4) / 0.6).toFixed(2);
      a.n = 'do Urso';
      if (it.name) it.name = it.name.replace('do Vampiro', 'do Urso');
    }
}
function itemValue(it) {
  return Math.floor((10 + it.ilvl * 2.2) * Math.pow(it.r + 1, 2.1) * (1 + it.ref * 0.2));
}
function itemScore(it) {
  const s = itemStats(it);
  let v = 0;
  for (const k in s.flat)
    v += k === 'atk' ? s.flat[k] * 3 : k === 'def' ? s.flat[k] * 2 : k === 'hp' ? s.flat[k] * 0.3 : s.flat[k] * 400;
  for (const k in s.pct) v += s.pct[k] * (it.ilvl + 10) * 0.4;
  return v;
}
function statLine(stat, v, pct) {
  const n = STAT_NAMES[stat] || stat;
  return pct ? `+${(+v).toFixed(v < 10 ? 1 : 0).replace('.', ',')}% ${n}` : `+${fmt(v)} ${n}`;
}

/* core/stats.js */
/* ---------------- progressão ---------------- */
const xpFor = L => Math.floor(60 * Math.pow(L, 1.65) + 40);
const killsNeeded = L => 8 + 3.2 * Math.pow(Math.log(L + 1), 1.6);
const refAtk = L => 12 + 2.3 * (L - 1),
  refHP = L => 110 + 16 * (L - 1),
  refDef = L => 4 + (L - 1);
/* v45: os monstros acompanham os pontos da roda que alguém do nível deles teria. Defesa e dano também subiram na base. */
/* v53: do nível 10 em diante os jogadores batiam cada vez mais forte que os monstros do mesmo nível. A vida deles agora sobe junto,
   para todo nível ter o mesmo ritmo de luta da primeira dungeon (cerca de meia habilidade por monstro). */
const MON_VIDA = [
  [10, 1],
  [30, 1.6],
  [100, 2.4],
  [1000, 2.8],
  [5000, 3.3],
  [10000, 4.6],
  [20000, 6.4],
  [100000, 8],
];
const monVida = L => {
  const F = MON_VIDA,
    n = F.length - 1;
  if (L <= F[0][0]) return 1;
  if (L >= F[n][0]) return F[n][1];
  let i = 0;
  while (L > F[i + 1][0]) i++;
  const [a, x] = F[i],
    [b, y] = F[i + 1];
  return x + ((y - x) * Math.log(L / a)) / Math.log(b / a);
};
const monRoda = (L, k) => 1 + k * wheelPoints(L);
/* ritmo de combate (v91): ataque básico 20% mais rápido, recarga 10% menor, suprema em 20 s, mana 15% mais barata.
   Para as lutas não ficarem mais curtas, os monstros têm mais vida. Também vale no servidor. */
const RITMO = { vel: 1.224, cd: 0.72, sup: 20000, mana: 0.85, vida: 0.25 };
/* classes que lutam de perto (v91): andam 5% mais rápido só dentro das dungeons, e batem mais forte nos monstros para pagar o tempo de chegar até eles.
   Nada disso existe entre jogadores */
const PERTO = { mv: 5, dano: { guerreiro: 1.3, guardiao: 1.4, monge: 1.05 } };
/* v94: o ouro dos monstros das dungeons rende 15% menos; v95: mais 10% a menos */
const OURO_DG = 0.765;
/* v154: dungeons com 5% a mais de experiência. A Torre e os eventos dão pouco: 5% do que uma dungeon renderia */
const DG_XP = 1.05,
  POUCO = 0.05;
/* o que um evento de tantos segundos rende. Uma dungeon rende perto de 1,5 monstro do seu nível por segundo */
function evRende(lvl, seg) {
  const L = Math.max(1, Math.floor(+lvl) || 1),
    k = POUCO * 1.5 * Math.max(0, Math.min(600, +seg || 0));
  return {
    xp: Math.floor(Math.min((k * xpFor(L)) / killsNeeded(L), xpFor(L) * 0.3)),
    ouro: Math.round(k * (4 + L * 1.1) * OURO_DG),
  };
}
function monStats(key, L, boss, M, forca = 1) {
  const m = M || MONSTERS[key],
    b = boss ? 1 : 0,
    u = Math.min(1, L / 120); // u: do nível 1 ao 120 a dificuldade nova entra aos poucos
  return {
    mhp:
      3.4 *
      refAtk(L) *
      m.hp *
      (b ? 24 * (1 + 0.8 * Math.max(0, Math.log10(L / 1000))) : 1) *
      (1 + 0.7 * u) *
      (1 + RITMO.vida * (0.6 + 0.4 * u)) *
      forca *
      monVida(L) *
      (monRoda(L, 0.01) + 0.03 * Math.max(0, wheelPoints(L) - 400)),
    atk: (refDef(L) * 0.85 + 0.06 * refHP(L)) * m.atk * (b ? 1.5 : 1) * (1.15 + 0.65 * u) * forca * monRoda(L, 0.0012),
    def: (0.14 + 0.1 * u) * refAtk(L) * m.def * monRoda(L, 0.0012),
    gold: (4 + L * 1.1) * m.gold * (b ? 30 : 1),
    lvl: L,
    xp: ((xpFor(L) * m.xp) / killsNeeded(L)) * (b ? 12 : 1),
  };
}
/* v72: a folga acompanha o nível (10%), porque os andares agora ficam bem mais longe um do outro */
function xpPenalty(ml, pl) {
  const d = pl - Math.max(5, pl * 0.1) - ml;
  return d > 0 ? Math.max(0.1, 1 - (d / Math.max(1, pl / 100)) * 0.04) : 1;
}
function wheelPoints(L) {
  return L <= 300 ? L - 1 : 299 + Math.floor((L - 300) / 10);
}
/* ---------------- atributos do herói ---------------- */
function emptyB() {
  return {
    hp: 0,
    atk: 0,
    def: 0,
    crit: 0,
    critDmg: 0,
    aspd: 0,
    ls: 0,
    refl: 0,
    heal: 0,
    dot: 0,
    aoe: 0,
    summ: 0,
    mpr: 0,
    xp: 0,
    gold: 0,
    mf: 0,
    cdr: 0,
    sk: 0,
    all: 0,
    regen: 0,
    spd: 0,
    mspd: 0,
  };
}
function addB(a, b, k = 1) {
  for (const s in b) a[s] = (a[s] || 0) + b[s] * k;
}
function itemStats(it) {
  const flat = {},
    pct = {};
  const rm = 1 + (it.ref * REFINE_BONUS) / 100;
  for (const s in it.main) flat[s] = it.main[s] * rm;
  for (const a of it.aff) if (a.stat !== 'ls' || it.slot === 'arma') pct[a.stat] = (pct[a.stat] || 0) + a.v;
  for (const g of it.sock || [])
    if (g) {
      const [id, t] = g.split('_');
      const G = GEMS.find(x => x.id === id);
      pct[G.stat] = (pct[G.stat] || 0) + GEM_VALUES[G.stat][t - 1];
    }
  return { flat, pct };
}
/* bônus da roda que passam do antigo limite: ficam em X e somam entre si (dano, vida, defesa…) */
const emptyX = () => ({ all: 0, atk: 0, sk: 0, aoe: 0, dot: 0, summ: 0, cd: 0, hp: 0, def: 0 }),
  XNO = { atk: 'atk', sk: 'sk', aoe: 'aoe', dot: 'dot', summ: 'summ', critDmg: 'cd', hp: 'hp', def: 'def' };
/* ouro, experiência e sorte continuam subindo, mas cada vez mais devagar, para não estragar a economia */
const LENTO = { gold: 1, xp: 1, mf: 1 },
  lento = (n, r) => n.v * Math.min(r, n.b) + (r > n.b ? n.v * n.b * Math.log2(r / n.b) : 0);
function somaNo(B, X, n, r) {
  if (LENTO[n.stat]) {
    B[n.stat] += lento(n, r);
    return;
  }
  const a = Math.min(r, n.b),
    e = r - a;
  B[n.stat] = (B[n.stat] || 0) + n.v * a;
  if (n.stat2) B[n.stat2] = (B[n.stat2] || 0) + n.v2 * r;
  if (e > 0) {
    if (XNO[n.stat]) X[XNO[n.stat]] += n.v * e;
    else B[n.stat] += n.v * e;
  }
}
/* total dos bônus de dano da roda para este golpe */
function danoRoda(S, o, crit) {
  const X = S.X;
  return X
    ? 1 +
        (X.all +
          X.atk +
          (o.tag && o.tag === CH.spec ? X.sk : 0) +
          (o.aoe ? X.aoe : 0) +
          (o.dot ? X.dot : 0) +
          (o.summ ? X.summ : 0) +
          (crit ? X.cd : 0)) /
          100
    : 1;
}
/* ataque de referência para o que o servidor mede em "vezes o ataque" (raide, invasão, chefe mundial) */
const atkRef = (S = STATS) => {
  const X = S.X;
  return Math.max(
    1,
    S.atk * (X ? 1 + (X.all + X.atk + Math.max(X.sk + X.aoe, X.dot, X.summ) + (X.cd * S.crit) / 100) / 100 : 1),
  );
};
const critReal = v => (v <= 50 ? v : 50 + 35 * (1 - Math.exp(-(v - 50) / 110)));
let STATS = null;
/* os efeitos das habilidades (P.tb) usam o relógio do jogo; as poções e comidas (ch.buffs) usam a hora do servidor */
const relogio = () => (typeof VT === 'number' ? VT : 0);
/* bônus das habilidades ativas (v61): "+25% de ataque" é 25% do total, sem se perder no meio do que já vem do equipamento e da roda.
   Ataque, área, sangramento e invocações multiplicam o dano em rollDmg; vida e escudo em curaMul; o resto entra aqui */
function efeitos(B) {
  const E = emptyB();
  if (typeof P !== 'undefined' && P && P.tb) for (const t of P.tb) if (t.until > relogio()) addB(E, t.b);
  for (const k of ['ls', 'refl', 'regen', 'mpr', 'xp', 'gold', 'mf']) if (E[k]) B[k] = (B[k] || 0) + E[k];
  return E;
}
function comEfeitos(S, E) {
  S.TB = E;
  S.def *= 1 + E.def / 100;
  S.mhp *= 1 + E.hp / 100;
  S.crit = Math.min(100, S.crit + E.crit);
  S.critDmg += E.critDmg;
  S.aspd = Math.max(40, S.aspd / (1 + E.aspd / 100));
  S.cdr = Math.min(65, S.cdr + E.cdr);
  S.mspd += E.mspd || 0;
  return S;
}
/* hora que vale para poções e comidas: no jogo, a do servidor (servicos/progresso-offline.js) */
let agoraDe = () => Date.now();
function calcStats(ch, now = agoraDe()) {
  if (ch._eqLvl || ch._pvp) return eqStats(ch, now);
  const C = CLASSES[ch.cls],
    L = ch.lvl - 1,
    B = emptyB(),
    flat = { hp: 0, atk: 0, def: 0, crit: 0 };
  const spec = C.specs.find(s => s.id === ch.spec) || C.specs[0];
  addB(B, spec.b);
  const sets = {};
  for (const sl in ch.eq) {
    const it = ch.eq[sl];
    if (!it) continue;
    const s = itemStats(it);
    addB(flat, s.flat);
    addB(B, s.pct);
    if (it.set) sets[it.set] = (sets[it.set] || 0) + 1;
  }
  for (const id in sets) {
    const S = SETS.find(x => x.id === id);
    if (!S) continue;
    if (sets[id] >= 2) addB(B, S.b2);
    if (sets[id] >= 4) addB(B, S.b4);
    if (sets[id] >= 6 && S.b6) addB(B, S.b6);
  }
  const nodes = wheelFor(ch.spec),
    X = emptyX();
  for (const n of nodes) {
    const r = ch.wheel[n.id] || 0;
    if (r) somaNo(B, X, n, r);
  }
  const core = ch.wheel.core || 0;
  if (core) X.all += WHEEL_CORE.v * core;
  petBonus(ch, B);
  if (typeof guildaBonus === 'function') guildaBonus(B);
  for (const f of ch.buffs) if (f.until > now) addB(B, f.b);
  if (ch.house && typeof houseBonus === 'function') addB(B, houseBonus(ch));
  const TB = efeitos(B);
  /* o que passa do limite de um atributo vira outro, para nenhum ponto ser jogado fora */
  const passa = (k, lim, d, q) => {
    if (B[k] > lim) {
      X[d] += (B[k] - lim) * q;
      B[k] = lim;
    }
  };
  passa('aspd', 200, 'all', 0.5);
  passa('cdr', 50, 'sk', 1);
  passa('mspd', 120, 'hp', 0.5);
  passa('ls', 40, 'hp', 1);
  passa('refl', 150, 'def', 1);
  /* crítico: até 50% conta inteiro; daí para cima rende cada vez menos e nunca passa de 85%. A metade do que não coube vira dano crítico */
  const critT = 5 + B.crit + flat.crit * 100,
    crit = Math.max(0, critReal(critT));
  X.cd += Math.max(0, critT - crit) * 0.5;
  const base = C.base,
    g = C.grow;
  const mhp = (base.hp + g.hp * L + flat.hp) * (1 + (B.hp + B.all + X.hp + X.all) / 100);
  const mmp = (base.mp + g.mp * L) * (1 + B.mpr / 200);
  const atk = (base.atk + g.atk * L + flat.atk) * (1 + B.atk / 100);
  const def = (base.def + g.def * L + flat.def) * (1 + (B.def + X.def) / 100);
  STATS = {
    C,
    spec,
    B,
    X,
    atkV: atk * (1 + (X.all + X.atk) / 100),
    mhp,
    mmp,
    atk,
    def,
    crit,
    critT,
    critDmg: 50 + B.critDmg,
    aspd: Math.max(40, C.aspd / RITMO.vel / Math.max(0.1, 1 + (Math.min(B.aspd, 200) + (ADMF.vatq || 0)) / 100)),
    cdr: clamp(B.cdr, 0, 50),
    mspd: Math.min(B.mspd || 0, 120),
    sets,
  };
  return comEfeitos(STATS, TB);
}
/* PvP (v110): todos partem dos atributos do nível 100. No balanceado valem a classe, a especialização e a roda;
   no poder real entram também o equipamento e o pet. As contas ficam em js/data/pvpbal.js. */
const EQ_KIT = { atk: 493, def: 320, hp: 2320 };
function eqStats(ch, now) {
  const C = CLASSES[ch.cls],
    spec = C.specs.find(s => s.id === ch.spec) || C.specs[0],
    b = C.base,
    g = C.grow,
    L = PVP_EQ_LVL - 1;
  const real = ch._pvp === 2 && !ch._eqLvl,
    K = real ? pvpEquip(ch) : { atk: 1, def: 1, hp: 1, B: {}, sets: {} };
  const B = emptyB();
  addB(B, spec.b);
  addB(B, pvpRoda(ch.spec, ch.wheel, ch.lvl, real));
  addB(B, K.B);
  const TB = efeitos(B),
    firme = pvpFirme(ch.spec);
  const atk = (b.atk + g.atk * L + EQ_KIT.atk * K.atk) * (1 + B.atk / 100);
  const def = (b.def + g.def * L + EQ_KIT.def * K.def) * (1 + B.def / 100) * firme;
  const mhp = PVP_HP * (b.hp + g.hp * L + EQ_KIT.hp * K.hp) * (1 + (B.hp + B.all) / 100) * pvpCorpo(ch.spec);
  return (STATS = comEfeitos(
    {
      C,
      spec,
      B,
      X: null,
      real,
      atkV: atk,
      atk,
      def,
      mhp,
      mmp: 10 * (b.mp + g.mp * L) * (1 + B.mpr / 200),
      crit: clamp(10 + B.crit, 0, 60),
      critDmg: 50 + B.critDmg,
      aspd: C.aspd / RITMO.vel / (1 + Math.min(B.aspd, 200) / 100),
      cdr: clamp(B.cdr, 0, 50),
      mspd: Math.min(B.mspd || 0, 60),
      sets: K.sets,
    },
    TB,
  ));
}
/* quanto dano por segundo este herói faz, mais ou menos. Serve só para acertar o ritmo da luta com poder real */
const pvpForca = S =>
  atkRef(S) *
  (1 + S.B.all / 100) *
  (1 + S.B.sk / 200) *
  (1 + ((S.crit / 100) * S.critDmg) / 100) *
  ((0.35 * S.C.aspd) / RITMO.vel / S.aspd + 0.65 / (1 - S.cdr / 100));
/* v150, vida dos chefes de evento: conta o golpe pela força inteira do herói (ataque, crítico, velocidade e recarga). Pelo
   ataque sozinho, quem tem nível alto derrubava em 1 minuto o mesmo chefe que levava 9 no nível 50 */
const chefeRef = () => Math.max(1, pvpForca(STATS));
const pvpFicha = S => ({ atk: S.atk, def: S.def, mhp: S.mhp, ref: atkRef(S), dps: pvpForca(S) });
/* PODER (v72): um número só que diz quem tende a ganhar. Conta tudo que entra na luta: ataque, área, sangramento, invocação, crítico, velocidade, recarga,
   vida e defesa, com o ajuste de cada especialização no PvP. Antes ficavam de fora recarga, dano de habilidade, área e bônus gerais, e a velocidade contava demais:
   quem tinha 1,5× mais poder ganhava só 65% das lutas; agora são 80%. Medido com 9 mil lutas simuladas (ferramentas/poder_sim.mjs). O 1.08 mantém a escala antiga. */
function power(ch) {
  const S = calcStats(ch),
    id = S.spec.id,
    k = PODER_DANO[id] || 1,
    F = PODER_FIRME[id] || 1;
  return (
    1.08 * Math.sqrt(k * pvpForca(S) * S.mhp * Math.sqrt(F) * (1 + (F * S.def) / Math.max(1, 1.8 * k * atkRef(S))))
  );
}

/* game/petgear.js */
/* =====================================================================
   EQUIPAMENTO DE PET (v46) — arma, armadura e amuleto.
   CH.pets.itens = [{ u, s, r, ref }]  (mochila dos pets)   ·   pet.eq = { arma, armadura, amuleto }
   s = espaço, r = raridade 0–5, ref = melhoria 0–10. A arma e a armadura aparecem no corpo do pet.
   Conseguir: chefes e monstros de dungeon, baú do pet (ouro) e fusão de 3 iguais.
   No PvP balanceado não conta, como as armaduras do herói; no poder real conta.
   ===================================================================== */
const PET_SL = {
  arma: {
    n: 'Arma',
    i: [
      'eq_arma_monge_ferro',
      'eq_arma_monge_aco',
      'eq_arma_monge_runico',
      'eq_arma_monge_mitril',
      'eq_arma_monge_draconiano',
      'eq_arma_monge_celestial',
    ],
    v: 'flaming-claw',
    nomes: [
      'Garras de Ferro',
      'Presas de Aço',
      'Lâminas Gêmeas',
      'Garras Rúnicas',
      'Lâminas do Dragão',
      'Fúria Celestial',
    ],
  },
  armadura: {
    n: 'Armadura',
    i: [
      'eq_peito_0_ferro',
      'eq_peito_0_aco',
      'eq_peito_0_runico',
      'eq_peito_0_mitril',
      'eq_peito_0_draconiano',
      'eq_peito_0_celestial',
    ],
    v: 'breastplate',
    nomes: [
      'Colete de Couro',
      'Malha de Bronze',
      'Placas de Aço',
      'Couraça Rúnica',
      'Armadura do Dragão',
      'Égide Celestial',
    ],
  },
  amuleto: {
    n: 'Amuleto',
    i: [
      'eq_amuleto_0_ferro',
      'eq_amuleto_0_aco',
      'eq_amuleto_0_runico',
      'eq_amuleto_0_mitril',
      'eq_amuleto_0_draconiano',
      'eq_amuleto_0_celestial',
    ],
    v: 'gem-necklace',
    nomes: [
      'Coleira Simples',
      'Guizo de Prata',
      'Medalha da Sorte',
      'Pedra da Alma',
      'Coração Dracônico',
      'Estrela Eterna',
    ],
  },
};
const PET_V = [3, 5, 8, 12, 18, 26],
  PET_MAX = 60,
  PET_REF = 10;
const petItN = i => PET_SL[i.s].nomes[i.r],
  petItI = i => PET_SL[i.s].i[i.r],
  petItV = i => PET_V[i.r] * (1 + 0.12 * (i.ref || 0));
/* o que a peça dá: [texto, atributo do herói, valor] */
function petItB(i) {
  const v = petItV(i);
  return i.s === 'arma'
    ? [
        ['Dano do pet', '_pd', v * 0.5],
        ['Ataque', 'atk', v * 0.5],
      ]
    : i.s === 'armadura'
      ? [
          ['Vida', 'hp', v * 0.6],
          ['Defesa', 'def', v * 0.6],
        ]
      : [
          ['Bônus do pet', '_pp', v * 0.5],
          ['Dano crítico', 'critDmg', v * 0.8],
        ];
}
const petItens = () => CH.pets.itens || (CH.pets.itens = []);
const petCusto = i => ({
  ouro: Math.round(1500 * Math.pow(i.r + 1, 2.2) * Math.pow((i.ref || 0) + 1, 1.7)),
  fragmento: 2 * (i.r + 1) * ((i.ref || 0) + 1),
});
const petBau = () => 5000 + CH.lvl * 180,
  petVenda = i => Math.round(400 * Math.pow(i.r + 1, 2.4) * (1 + (i.ref || 0) * 0.4));
/* v50: o pet vai até o nível 1.000. No máximo ele dá +25% de ataque ao herói e fica 25% mais forte.
   O golpe dele é sempre 25% do ataque do mestre (com o aumento do nível e da arma por cima). O bônus próprio de cada pet também para em 25%. */
const PET_NV = 1000,
  petNv = o => Math.min(PET_NV, Math.max(1, +o.lvl || 1)) / PET_NV,
  petAtkPct = o => 25 * petNv(o);
/* v59: no nível 1.000 o pet escolhe um lado. Os dois têm a mesma força, um ataca e o outro protege */
const PET_LADO = {
  som: {
    n: 'Sombrio',
    c: '#c05aff',
    b: { atk: 14, crit: 6, critDmg: 24 },
    hab: 'Garra do Eclipse',
    txt: 'A cada 8 segundos explode em chamas roxas, fere todos em volta e envenena.',
  },
  div: {
    n: 'Divino',
    c: '#ffe08a',
    b: { hp: 14, def: 14, heal: 16 },
    hab: 'Bênção Celestial',
    txt: 'A cada 12 segundos cura 8% da sua vida e levanta um escudo de luz.',
  },
};
/* bônus passivo do pet ativo, com o equipamento */
function petBonus(ch, B) {
  const id = ch.pets && ch.pets.active;
  if (!id) return;
  const p = PETS.find(x => x.id === id),
    o = ch.pets.owned[id];
  if (!p || !o) return;
  let pp = 1;
  for (const k in o.eq || {})
    if (o.eq[k])
      for (const [, st, v] of petItB(o.eq[k]))
        if (st === '_pp') pp += v / 100;
        else if (st[0] !== '_') B[st] = (B[st] || 0) + v;
  B.atk = (B.atk || 0) + petAtkPct(o);
  B[p.stat] = (B[p.stat] || 0) + (p.v + ((p.max || 25) - p.v) * petNv(o)) * pp;
  if (o.lado && petNv(o) >= 1) {
    const L = PET_LADO[o.lado];
    if (L) for (const k in L.b) B[k] = (B[k] || 0) + L.b[k];
  }
}
function petDano(p, o) {
  let k = 1;
  const w = o.eq && o.eq.arma;
  if (w) k += petItB(w)[0][2] / 100;
  return 25 * (1 + petAtkPct(o) / 100) * k;
}
/* a peça vem sorteada e assinada pelo servidor (v180). aoVir(peça) serve para a janela que está esperando */
/* pg = preço, para a peça comprada: sai do ouro quando ela chega */
function petDrop(min, quieto, auto, aoVir, rec, pg) {
  encomenda(
    { k: 'pet', min: min || 0, q: quieto ? 1 : 0, a: auto ? 1 : 0, rec: rec ? 1 : 0, ...(pg ? { pg } : {}) },
    aoVir && (r => aoVir(r.pet)),
  );
}
function guardaPeca(i, quieto, auto) {
  const L = petItens();
  if (auto && lootPet(i.r)) {
    const v = petVenda(i);
    CH.gold += v;
    if (i.r >= 2) log(`Vendido automaticamente: ${petItN(i)} de pet (+${fmt(v)} ouro).`, 'w');
    return i;
  }
  if (L.length >= PET_MAX) {
    const v = petVenda(i);
    CH.gold += v;
    if (!quieto) log(`Mochila dos pets cheia: ${petItN(i)} vendida por ${fmt(v)} ouro.`, 'w');
    return i;
  }
  L.push(i);
  if (!quieto) log(`Equipamento de pet: ${petItN(i)} (${RARITIES[i.r].n})`, 'loot', RARITIES[i.r].c);
  return i;
}
/* ---------- desenho: pet + armadura + arma numa folha só ---------- */
const PETC = new Map();
function petSprite(p, o) {
  /* visual de loja: o pet continua o mesmo, só muda o desenho */
  if (o && skinDe(o.sk)) {
    const E = spr('m3:pet_' + o.sk);
    if (E.img) return E;
  }
  if (o && o.lado && +o.lvl >= PET_NV) {
    const E = spr(p.spr + '_' + o.lado);
    if (E.img) return E;
  }
  const S = spr(p.spr),
    n = p.spr.slice(3),
    ev = petForm(p, o);
  if (!S.img) return S;
  const a = o && (o.a ?? (o.eq && o.eq.armadura ? o.eq.armadura.r + 1 : 0)),
    w = o && (o.w ?? (o.eq && o.eq.arma ? o.eq.arma.r + 1 : 0)),
    ia = a && A.mon[n + '_ar'],
    iw = w && A.mon[n + '_wp'];
  const base = ev && p.cores ? tintSheet(S.img, p.cores[ev - 1], [0, 0.28, 0.42, 0.46][ev]) : S.img;
  if (!ia && !iw) {
    S.img = base;
    return S;
  }
  const k = n + ev + '|' + (ia ? a : 0) + '|' + (iw ? w : 0);
  let c = PETC.get(k);
  if (!c) {
    c = document.createElement('canvas');
    c.width = base.width;
    c.height = base.height;
    const g = c.getContext('2d');
    g.drawImage(base, 0, 0);
    const cor = r => RARITIES[clamp(r - 1, 0, 5)].c;
    if (ia) g.drawImage(a > 1 ? tintSheet(ia, cor(a), 0.45) : ia, 0, 0);
    if (iw) g.drawImage(w > 1 ? tintSheet(iw, cor(w), 0.4) : iw, 0, 0);
    PETC.set(k, c);
    if (PETC.size > 24) PETC.delete(PETC.keys().next().value);
  }
  S.img = c;
  return S;
}
/* imagens que este pet precisa */
const petKeys = (p, o) => [
  p.spr,
  ...(o && skinDe(o.sk) ? ['m3:pet_' + o.sk] : []),
  ...(o && o.lado && +o.lvl >= PET_NV ? [p.spr + '_' + o.lado] : []),
  ...(o && (o.a || (o.eq && o.eq.armadura)) ? [p.spr + '_ar'] : []),
  ...(o && (o.w || (o.eq && o.eq.arma)) ? [p.spr + '_wp'] : []),
];

/* data/questsnovas.js */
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

/* data/chefes.js */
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

/* data/torre.js */
/* =====================================================================
   TORRE INFINITA E TÍTULOS (v67) — números usados pelo jogo e pelo servidor
   v95: sobe um andar por vez. Fragmentos: 3 a cada chefe (10 andares), só na
   primeira vitória. O total ganho fica guardado em torre.g (jogo e servidor);
   saldo = torre.g − preço do que comprou.
   ===================================================================== */
/* v72: bem menos fragmentos e fichas por andar, e preços maiores. O que já foi comprado continua de quem comprou */
/* modo desafio: [vida, ataque, fragmentos a mais por chefe novo] de cada peso */
const TORRE_PESOS = [
  [1, 1, 0],
  [1.5, 1.25, 1],
  [2, 1.5, 2],
  [3, 2, 3],
];
const TORRE_PESO_MAX = 3;
const TORRE_MAX = 1e9,
  TORRE_FG = 3,
  torreG0 = f => (f > 0 ? Math.floor(14 * Math.pow(f, 0.4)) : 0),
  torreG = T => (T ? (T.g != null ? T.g : torreG0(T.f)) : 0),
  torreGanho = (a, f) => Math.max(0, Math.floor(f / 10) - Math.floor(a / 10)) * TORRE_FG,
  torreF = f => (f > 0 ? Math.floor(12 * Math.pow(f, 0.3)) : 0);
/* loja: k = cos (cosmético), of (traje da sua classe; pre = família), arma, pet · a = andar que libera · p = fragmentos */
const TORRE_LOJA = [
  { id: 'r_infinito', k: 'cos', n: 'Rastro do Infinito', a: 10, p: 30, d: 'Poeira de estrelas atrás de você.' },
  { id: 'ch_relogio', k: 'cos', n: 'Cartola do Relojoeiro', a: 25, p: 60, d: 'O relógio da cartola anda de verdade.' },
  {
    id: 'sk_livro',
    k: 'skin',
    sk: 'livro',
    n: 'Livro Vivo',
    a: 30,
    p: 70,
    d: 'Visual de pet: um livro que voa e folheia sozinho.',
  },
  { id: 'aura_infinito', k: 'cos', n: 'Aura do Infinito', a: 50, p: 90, d: 'Raios e estrelas em volta do herói.' },
  { id: 'r_tempo', k: 'cos', n: 'Rastro das Horas', a: 75, p: 120, d: 'Mostradores de relógio pelo caminho.' },
  {
    id: 'traje',
    k: 'of',
    pre: 'tor_',
    n: 'Traje do Infinito',
    a: 100,
    p: 160,
    d: 'Um desenho para cada classe. Você recebe o da sua.',
  },
  {
    id: 'infinito',
    k: 'arma',
    n: 'Arma do Infinito',
    a: 200,
    p: 220,
    d: 'Muda a aparência da arma de qualquer classe.',
  },
  {
    id: 'sk_polvo',
    k: 'skin',
    sk: 'polvo',
    n: 'Polvo Astral',
    a: 150,
    p: 180,
    d: 'Visual de pet: um polvo com estrelas em volta.',
  },
  { id: 'aura_tempo', k: 'cos', n: 'Aura do Tempo Parado', a: 300, p: 280, d: 'Bronze antigo e luz verde-água.' },
  {
    id: 'asa_infinito',
    k: 'cos',
    n: 'Asas dos Mil Anéis',
    a: 500,
    p: 350,
    d: 'Mudam de cor a cada 100 andares vencidos.',
  },
  {
    id: 'traje_tem',
    k: 'of',
    pre: 'tem_',
    n: 'Traje do Relojoeiro',
    a: 750,
    p: 420,
    d: 'Engrenagem nas costas. Um desenho para cada classe.',
  },
  {
    id: 'asa_relogio',
    k: 'cos',
    n: 'Asas de Relojoaria',
    a: 1000,
    p: 500,
    d: 'Lâminas de bronze e engrenagens que giram.',
  },
  { id: 'astro', k: 'pet', n: 'Astro, o Vigia da Torre', a: 1500, p: 600, d: 'Pet raro. Só existe aqui.' },
  {
    id: 'aura_galaxia',
    k: 'cos',
    n: 'Aura da Galáxia',
    a: 2000,
    p: 700,
    d: 'Uma galáxia inteira gira em volta do herói.',
  },
  { id: 'ch_eclipse', k: 'cos', n: 'Coroa do Eclipse', a: 3000, p: 850, d: 'Um sol escuro flutua sobre a cabeça.' },
  {
    id: 'traje_ecl',
    k: 'of',
    pre: 'ecl_',
    n: 'Traje do Eclipse',
    a: 4000,
    p: 1000,
    d: 'Preto, ouro e fogo. Um desenho para cada classe.',
  },
  { id: 'asa_constela', k: 'cos', n: 'Asas de Constelação', a: 5000, p: 1500, d: 'O prêmio mais raro da Torre.' },
];
const CL3 = {
    guerreiro: 'gue',
    guardiao: 'gua',
    arqueira: 'arq',
    mago: 'mag',
    sacerdotisa: 'sac',
    necromante: 'nec',
    monge: 'mon',
    invocador: 'inv',
  },
  trajeLoja = (q, cls) => q.pre + CL3[cls];
/* o que este personagem tem da loja: o que já era dele fica (mesmo com preço novo); o resto precisa de saldo */
/* pago(q, v) = quanto a pessoa pagou por q; a loja de Eventos guarda o preço em L[id], porque ele mudou na v152 */
function lojaConfere(LJ, T, ant, g, pode, pago) {
  const L = {},
    tem = (ant && ant.loja) || {},
    T1 = (T && T.loja) || {};
  for (const q of LJ)
    if (tem[q.id]) {
      L[q.id] = pago ? +tem[q.id] || 1 : 1;
      g -= pago ? pago(q, L[q.id]) : q.p;
    }
  for (const q of LJ)
    if (!L[q.id] && T1[q.id] && pode(q) && g >= q.p) {
      L[q.id] = pago && q.p > 1 ? q.p : 1;
      g -= q.p;
    }
  return L;
}
/* tira do personagem o que é da loja e não foi comprado */
function lojaTira(LJ, L, c) {
  if (c.cosm) {
    const fora = id => LJ.some(q => q.k === 'cos' && q.id === id) && !L[id];
    if (Array.isArray(c.cosm.owned)) c.cosm.owned = c.cosm.owned.filter(k => !fora(k));
    for (const k in c.cosm.on || {}) if (fora(c.cosm.on[k])) c.cosm.on[k] = null;
  }
  for (const q of LJ)
    if (q.k === 'of' && !L[q.id]) {
      if (c.ward && Array.isArray(c.ward.o)) c.ward.o = c.ward.o.filter(k => !String(k).startsWith(q.pre));
      if (c.look && String(c.look.of || '').startsWith(q.pre)) c.look.of = null;
    }
}
const TORRE_MARCOS = [
  [10, 'Desafiante', '#9fe3ff'],
  [25, 'Pé na Torre', '#8affc0'],
  [50, 'Escalador', '#7fd3ff'],
  [100, 'Centurião da Torre', '#ffd166'],
  [250, 'Quebra-Teto', '#ffb35a'],
  [500, 'Acima das Nuvens', '#dff6ff'],
  [1000, 'Mil Andares', '#ff9ad8'],
  [2000, 'Tocador de Estrelas', '#c8a8ff'],
  [3500, 'Além do Céu', '#8ab4ff'],
  [5000, 'Senhor da Torre', '#ff8a5a'],
  [7500, 'Um Milhão de Degraus', '#ff6a8a'],
  [10000, 'Vizinho do Infinito', '#6af0ff'],
  [15000, 'Quase Eterno', '#f6ff9a'],
  [20000, 'O Infinito', '#ffffff'],
];
/* Torre em dupla: o recorde fica em torre.d e vale só para o ranking e para estes títulos */
const TORRE_MARCOS2 = [
  [10, 'Dupla de Ferro', '#9fe3ff'],
  [50, 'Par Imbatível', '#ffd166'],
  [150, 'Dois contra o Infinito', '#ff9ad8'],
];
/* confere o que veio do jogo: devolve quantas fichas a mais são justas */
/* juntos = quantos andares em dupla cabem no tempo que passou (0 se o servidor não viu a outra pessoa na mesma Torre; true = sem limite) */
function torreConfere(c, ant, dt, lvl, juntos = true) {
  const N = v => (Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0),
    A = (ant && ant.torre) || {},
    a0 = N(A.f),
    T = c.torre && typeof c.torre === 'object' ? c.torre : null;
  let f = T ? Math.min(TORRE_MAX, N(T.f)) : 0,
    teto = a0;
  if (f > a0) {
    teto = a0 + Math.min(6000, 4 + Math.floor(dt / 2));
    f = Math.min(f, teto);
  }
  if (f < a0) f = a0;
  /* dupla: sobe no mesmo ritmo máximo, e nunca desce */
  const d0 = N(A.d),
    d = Math.max(
      d0,
      juntos ? Math.min(T ? Math.min(TORRE_MAX, N(T.d)) : 0, d0 + (juntos === true ? 6000 : juntos)) : 0,
    );
  /* modo desafio (v123): cada chefe novo vencido com peso dá até 3 fragmentos a mais. O que vier acima disso não conta */
  const base = torreG(A) + torreGanho(a0, f),
    extra = Math.min(Math.max(0, N(T && T.g) - base), (torreGanho(a0, f) / TORRE_FG) * TORRE_PESO_MAX),
    g = base + extra,
    L = lojaConfere(TORRE_LOJA, T, A, g, q => f >= q.a);
  if (T || f) c.torre = { f, g, loja: L, ...(d ? { d } : {}) };
  lojaTira(TORRE_LOJA, L, c);
  if (c.ward && Array.isArray(c.ward.a)) c.ward.a = c.ward.a.filter(k => k !== 'infinito' || L.infinito);
  if (c.look && c.look.arm === 'infinito' && !L.infinito) c.look.arm = null;
  if (c.pets && c.pets.owned && c.pets.owned.astro && !L.astro) {
    delete c.pets.owned.astro;
    if (c.pets.active === 'astro') c.pets.active = null;
  }
  const mt = n => {
    const m = TORRE_MARCOS.find(q => q[1] === n),
      m2 = TORRE_MARCOS2.find(q => q[1] === n);
    return (m && f < m[0]) || (m2 && d < m2[0]);
  };
  if (Array.isArray(c.tits)) c.tits = c.tits.filter(n => !mt(n));
  if (c.look && mt(c.look.tt)) c.look.tt = '';
  return torreF(f) - torreF(a0);
}

/* data/eventos.js */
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

export function ficha(c, pvp) { CH = c; const b = c.buffs, h = c.house; c.buffs = []; c.house = null; const a = c._pvp, e = c._eqLvl; c._pvp = pvp || 0; c._eqLvl = 0; try { const S = calcStats(c); return { ...pvpFicha(S), S, pw: pvp ? 0 : power(c), xp: S.B.xp, ouro: S.B.gold, mf: S.B.mf, golpe: danoRoda(S, { tag: c.spec }) } } finally { c.buffs = b; if (h) c.house = h; else delete c.house; if (a === undefined) delete c._pvp; else c._pvp = a; if (e === undefined) delete c._eqLvl; else c._eqLvl = e; CH = null } }
export { GATHER, genItem, evoItem, REFINE_CHANCE, rarAte, pvpConta, pvpLimite, pvpDano, pvpPar, miticoCusto, evoDegrau, evoCusto, OURO_DG, DG_XP, POUCO, evRende, DG_NV, DG_DROP, dgSorteia, dgPorNivel, dgDif, dgNova, DG_MON, dgConverte, xpPenalty, monStats, xpFor, killsNeeded, itemValue, itemStats, petFeedCost, petVenda, petCusto, refineCost, MONSTERS, CLASSES, SLOTS, SETS, GEMS, PETS, RODS, BAITS, wheelPoints, wheelFor, RING_REQ, SPEC_SKILLS, PET_EVOLVE, FISH, STORY, COS_P, RARITIES, AFFIXES, CHEFES, RAIDES, QUESTS, NIVEIS_RAIDE, REF_NV, refNv, pesoGolpe, RD_MIT, ARENA_B, chefeMapa, PULOS, PERIGO_Q, PERIGO_DANO, noPerigo, SALAS_Q, PORTAO, questMescla, Q_DIAS, Q_MITICA, PET_LADO, GEM_VALUES, torreConfere, eventosConfere, TORRE_MARCOS, EV_TITS, evHora, evPremio, EV_TIPOS, EV_ORDEM, EV_GRANDE_P, EV_CIDADE, EV_USO, EV_USO_MAX, evGasto, TORRE_MARCOS2, TORRE_LOJA, EV_LOJA, RECIPES, SHOP_MARTA, DAILY_POOL, WEEKLY_POOL, SET_SLOTS, STORY as HISTORIA };
export const MATS_ID = Object.keys(MATS);
export const COS_Q = {}, ARMA_Q = {}, TIT_Q = {}, PET_Q = {}; for (const id in QUESTS) { const p = QUESTS[id].premio; for (const c of [p.cos, ...(p.coss || [])]) if (c) COS_Q[c] = id; if (p.arma) ARMA_Q[p.arma] = id; if (p.tit) TIT_Q[p.tit] = id; if (p.pet) PET_Q[p.pet] = id; COS_Q['pes_' + id] = 'p' + id }

export const SEMENTES = {"trigo":["trigo",3,5],"cenoura":["cenoura",2,4],"erva_s":["erva",4,7],"morango":["morango",3,6],"flor_l":["flor",4,8],"abobora":["abobora",1,3],"raiz_d":["raiz",4,8],"estrela":["estrela",1,2]};
export const LADO_CUSTO = {"evolui":{"gold":25000000,"cristal":100,"adamantita":60},"troca":{"gold":60000000,"fichas":1500}};
export const SEMENTES_MIN = {"trigo":3,"cenoura":8,"erva_s":12,"morango":20,"flor_l":30,"abobora":60,"raiz_d":120,"estrela":360};
export const LOJA_EQUIP = {"armeiro":[[1,"",120,14,0],[2,"",900,60,0],[3,"",6000,320,30],[2,"arma",1400,80,0],[3,"arma",9000,420,40],[3,"anel",7000,360,40]],"minerios":[],"arcano":[],"moveis":[],"ferramentas":[],"suprimentos":[]};
export const VEIOS = [["carvao","cobre"],["cobre","carvao","ferro"],["ferro","cobre","prata"],["ferro","prata","ouro"],["prata","ouro"],["prata","ouro","cristal"],["ouro","cristal"],["ouro","cristal"],["mitril","adamantita","cristal"],["adamantita","mitril","cristal"]];
export const PRES_T = {"gue_viking":[900,"guerreiro"],"gue_samurai":[1200,"guerreiro"],"gue_gladiador":[1500,"guerreiro"],"gue_negro":[2000,"guerreiro"],"gue_dragao":[6000,"guerreiro"],"nec_vampiro":[900,"necromante"],"nec_peste":[1200,"necromante"],"nec_xama":[1500,"necromante"],"nec_ceifador":[2000,"necromante"],"nec_lich":[6000,"necromante"],"mon_mestre":[900,"monge"],"mon_ninja":[1200,"monge"],"mon_deserto":[1500,"monge"],"mon_tigre":[2000,"monge"],"mon_celestial":[6000,"monge"],"inv_domador":[900,"invocador"],"inv_cristal":[1200,"invocador"],"inv_abismo":[1500,"invocador"],"inv_tecela":[2000,"invocador"],"inv_portais":[6000,"invocador"],"gue_prata":[1000,"guerreiro"],"gue_barbaro":[1200,"guerreiro"],"gue_general":[1200,"guerreiro"],"gue_leao":[1400,"guerreiro"],"gue_azul":[1500,"guerreiro"],"gue_centuriao":[1600,"guerreiro"],"gue_cruzado":[1800,"guerreiro"],"gue_deserto":[2000,"guerreiro"],"gue_trovao":[5000,"guerreiro"],"gue_rei":[5000,"guerreiro"],"gue_divino":[15000,"guerreiro"],"gue_sombrio":[15000,"guerreiro"],"nec_corvos":[1000,"necromante"],"nec_rosa":[1200,"necromante"],"nec_alquimia":[1200,"necromante"],"nec_viuva":[1400,"necromante"],"nec_esquecido":[1500,"necromante"],"nec_sussurro":[1600,"necromante"],"nec_almas":[1800,"necromante"],"nec_gala":[2000,"necromante"],"nec_ouro":[2200,"necromante"],"nec_fantasma":[5000,"necromante"],"nec_divino":[15000,"necromante"],"nec_sombrio":[15000,"necromante"],"mon_jade":[1000,"monge"],"mon_lobo":[1200,"monge"],"mon_fogo":[1200,"monge"],"mon_lotus":[1400,"monge"],"mon_nevoa":[1500,"monge"],"mon_ronin":[1600,"monge"],"mon_garca":[1800,"monge"],"mon_trovao":[5000,"monge"],"mon_mestre2":[2200,"monge"],"mon_urso":[2500,"monge"],"mon_divino":[15000,"monge"],"mon_sombrio":[15000,"monge"],"inv_serpente":[1000,"invocador"],"inv_danca":[1200,"invocador"],"inv_raposa":[1200,"invocador"],"inv_coruja":[1400,"invocador"],"inv_druida":[1500,"invocador"],"inv_golem":[1600,"invocador"],"inv_fada":[1800,"invocador"],"inv_dragoes":[5000,"invocador"],"inv_ilhas":[2200,"invocador"],"inv_runas":[2500,"invocador"],"inv_divino":[15000,"invocador"],"inv_sombrio":[15000,"invocador"],"arq_celestial":[15000,"arqueira"],"arq_fenixsagrada":[15000,"arqueira"],"arq_tempestade":[15000,"arqueira"],"arq_estelar":[15000,"arqueira"],"arq_inverno":[15000,"arqueira"],"arq_faraonico":[15000,"arqueira"],"arq_feerico":[15000,"arqueira"],"arq_alfa":[15000,"arqueira"],"arq_senhor":[15000,"arqueira"],"arq_ceifador":[15000,"arqueira"],"arq_pesadelo":[15000,"arqueira"],"arq_cerejeira":[12000,"arqueira"],"arq_draconico":[12000,"arqueira"],"arq_carrasco":[12000,"arqueira"],"arq_cacador":[12000,"arqueira"],"arq_carmim":[12000,"arqueira"],"mag_solar":[15000,"mago"],"mag_cosmico":[15000,"mago"],"mag_julgamento":[15000,"mago"],"mag_trovao":[15000,"mago"],"mag_vazio":[15000,"mago"],"mag_abissal":[15000,"mago"],"mag_pesadelo":[15000,"mago"],"mag_peste":[15000,"mago"],"mag_alquimista":[12000,"mago"],"mag_carmesim":[12000,"mago"],"mag_ceifador":[12000,"mago"],"mag_vampiro":[12000,"mago"],"sac_luz":[15000,"sacerdotisa"],"sac_vida":[15000,"sacerdotisa"],"sac_alvorada":[15000,"sacerdotisa"],"sac_aguas":[15000,"sacerdotisa"],"sac_penumbra":[15000,"sacerdotisa"],"sac_ceifavida":[15000,"sacerdotisa"],"sac_eclipse":[15000,"sacerdotisa"],"sac_ceifalma":[15000,"sacerdotisa"],"sac_sangue":[12000,"sacerdotisa"],"sac_alqsangue":[12000,"sacerdotisa"],"sac_santificada":[12000,"sacerdotisa"],"sac_vital":[12000,"sacerdotisa"],"gua_fortaleza":[15000,"guardiao"],"gua_astral":[15000,"guardiao"],"gua_sol":[15000,"guardiao"],"gua_aurora":[15000,"guardiao"],"gua_vazio":[15000,"guardiao"],"gua_baluarte":[15000,"guardiao"],"gua_pesadelo":[15000,"guardiao"],"gua_abismo":[15000,"guardiao"],"gua_santificado":[12000,"guardiao"],"gua_carmesim":[12000,"guardiao"],"gua_cavaleiro":[12000,"guardiao"],"gua_monarca":[12000,"guardiao"]}, PRES_C = {"asa_celeste":1200,"asa_dourada":1800,"asa_corvo":1200,"asa_demonio":1500,"asa_diabo":1500,"asa_ossos":1300,"asa_fogo":2000,"asa_raio":2000,"asa_gelo":1400,"asa_borboleta":1000,"asa_folhas":1300,"asa_anjo":400,"asa_morcego":400,"asa_fada":600,"asa_dragao":900,"asa_fenix":1500,"aura_ouro":300,"aura_sombra":300,"aura_gelo":300,"aura_fogo":500,"aura_arco":800,"aura_abismo":900,"aura_sangue":900,"aura_necro":900,"aura_eclipse":1400,"aura_divina":1200,"aura_celestial":1200,"aura_tempestade":1000,"aura_rosa":400,"aura_esmeralda":400,"ch_coroa":600,"ch_festa":150,"ch_cartola":250,"ch_cozinheiro":200,"ch_rena":250,"ch_aureola":500,"ch_peixe":120,"ch_pato":180,"ch_bruxa":300,"ch_viking":400,"ch_tiara":500,"ch_chifres":400,"ch_flores":250,"ch_cogumelo":200,"ch_gato":250,"ch_pirata":350,"r_estrelas":250,"r_petalas":250,"r_fogo":400,"r_bolhas":200,"r_coracoes":300,"r_neve":200,"r_sombra":450,"r_raio":450,"r_folhas":250,"r_moedas":600,"r_arco":700,"r_almas":600}, ARM_P = {"chamas":1400,"geada":1400,"sombras":1800,"aurora":1500,"rosas":1600,"trovao":1700,"oceano":1800,"floresta":1900,"ouro":2000,"sangue":2100,"lunar":2200,"dragao":2300,"veneno":2400,"divina":9000,"sombria":9000};
export const MOVEL_P = {"tapete":300,"cadeira":150,"mesa":450,"vaso":120,"barril":100,"armario":900,"estante":1400,"lareira":6000,"planta":260,"flor":260,"banco":500,"caixotes":200,"bandeira_v":1200,"bandeira_r":1200,"braseiro":1500,"urna":800,"guirlanda":600,"estatua":25000,"leao":18000,"coluna":9000,"tapete_v":1400,"tapete_a":1300,"tapete_e":1300,"tapete_o":1500,"petalas":700,"circulo":16000,"candelabro":4200,"velas":600,"lanterna_v":1600,"lanterna_a":1600,"vagalumes":1800,"rosas":900,"lavanda":900,"girassol":900,"jardineira":2200,"livros":1100,"espelho":12000,"mesa_f":5200,"armas":4800,"cristal_r":8000,"cristal_z":8000,"fonte":26000,"cavaleiro":28000,"trono":60000,"band_a":1500,"band_d":1500,"vitrine":40000,"vitrine_g":25000};
export const TRAJE_CLS = {"gue_recruta":"guerreiro","gue_viking":"guerreiro","gue_samurai":"guerreiro","gue_gladiador":"guerreiro","gue_negro":"guerreiro","gue_dragao":"guerreiro","mag_real":"mago","mag_piromante":"mago","mag_gelo":"mago","mag_astronomo":"mago","arq_batedora":"arqueira","arq_noite":"arqueira","arq_neve":"arqueira","arq_pirata":"arqueira","arq_falcoeira":"arqueira","gua_vigia":"guardiao","gua_templario":"guardiao","gua_anao":"guardiao","gua_imperial":"guardiao","gua_cristal":"guardiao","sac_novica":"sacerdotisa","sac_sol":"sacerdotisa","sac_druida":"sacerdotisa","sac_lua":"sacerdotisa","sac_oraculo":"sacerdotisa","sac_serafim":"sacerdotisa","nec_coveiro":"necromante","nec_vampiro":"necromante","nec_peste":"necromante","nec_xama":"necromante","nec_ceifador":"necromante","nec_lich":"necromante","mon_andarilho":"monge","mon_mestre":"monge","mon_ninja":"monge","mon_deserto":"monge","mon_tigre":"monge","mon_celestial":"monge","inv_estudioso":"invocador","inv_domador":"invocador","inv_cristal":"invocador","inv_abismo":"invocador","inv_tecela":"invocador","inv_portais":"invocador","gue_prata":"guerreiro","gue_barbaro":"guerreiro","gue_general":"guerreiro","gue_leao":"guerreiro","gue_azul":"guerreiro","gue_centuriao":"guerreiro","gue_cruzado":"guerreiro","gue_deserto":"guerreiro","gue_trovao":"guerreiro","gue_rei":"guerreiro","gue_divino":"guerreiro","gue_sombrio":"guerreiro","nec_corvos":"necromante","nec_rosa":"necromante","nec_alquimia":"necromante","nec_viuva":"necromante","nec_esquecido":"necromante","nec_sussurro":"necromante","nec_almas":"necromante","nec_gala":"necromante","nec_ouro":"necromante","nec_fantasma":"necromante","nec_divino":"necromante","nec_sombrio":"necromante","mon_jade":"monge","mon_lobo":"monge","mon_fogo":"monge","mon_lotus":"monge","mon_nevoa":"monge","mon_ronin":"monge","mon_garca":"monge","mon_trovao":"monge","mon_mestre2":"monge","mon_urso":"monge","mon_divino":"monge","mon_sombrio":"monge","inv_serpente":"invocador","inv_danca":"invocador","inv_raposa":"invocador","inv_coruja":"invocador","inv_druida":"invocador","inv_golem":"invocador","inv_fada":"invocador","inv_dragoes":"invocador","inv_ilhas":"invocador","inv_runas":"invocador","inv_divino":"invocador","inv_sombrio":"invocador","npc_rei_aurora":"guardiao","npc_rei_porto":"guerreiro","npc_rei_nevalia":"guardiao","npc_mestre":"necromante","fes_gue":"guerreiro","fes_gua":"guardiao","fes_arq":"arqueira","fes_mag":"mago","fes_sac":"sacerdotisa","fes_nec":"necromante","fes_mon":"monge","fes_inv":"invocador","arq_celestial":"arqueira","arq_fenixsagrada":"arqueira","arq_tempestade":"arqueira","arq_estelar":"arqueira","arq_inverno":"arqueira","arq_faraonico":"arqueira","arq_feerico":"arqueira","arq_alfa":"arqueira","arq_senhor":"arqueira","arq_ceifador":"arqueira","arq_pesadelo":"arqueira","arq_cerejeira":"arqueira","arq_draconico":"arqueira","arq_carrasco":"arqueira","arq_cacador":"arqueira","arq_carmim":"arqueira","mag_solar":"mago","mag_cosmico":"mago","mag_julgamento":"mago","mag_trovao":"mago","mag_vazio":"mago","mag_abissal":"mago","mag_pesadelo":"mago","mag_peste":"mago","mag_alquimista":"mago","mag_carmesim":"mago","mag_ceifador":"mago","mag_vampiro":"mago","sac_luz":"sacerdotisa","sac_vida":"sacerdotisa","sac_alvorada":"sacerdotisa","sac_aguas":"sacerdotisa","sac_penumbra":"sacerdotisa","sac_ceifavida":"sacerdotisa","sac_eclipse":"sacerdotisa","sac_ceifalma":"sacerdotisa","sac_sangue":"sacerdotisa","sac_alqsangue":"sacerdotisa","sac_santificada":"sacerdotisa","sac_vital":"sacerdotisa","gua_fortaleza":"guardiao","gua_astral":"guardiao","gua_sol":"guardiao","gua_aurora":"guardiao","gua_vazio":"guardiao","gua_baluarte":"guardiao","gua_pesadelo":"guardiao","gua_abismo":"guardiao","gua_santificado":"guardiao","gua_carmesim":"guardiao","gua_cavaleiro":"guardiao","gua_monarca":"guardiao","tem_gue":"guerreiro","tem_gua":"guardiao","tem_arq":"arqueira","tem_mag":"mago","tem_sac":"sacerdotisa","tem_nec":"necromante","tem_mon":"monge","tem_inv":"invocador","ecl_gue":"guerreiro","ecl_gua":"guardiao","ecl_arq":"arqueira","ecl_mag":"mago","ecl_sac":"sacerdotisa","ecl_nec":"necromante","ecl_mon":"monge","ecl_inv":"invocador","bai_gue":"guerreiro","bai_gua":"guardiao","bai_arq":"arqueira","bai_mag":"mago","bai_sac":"sacerdotisa","bai_nec":"necromante","bai_mon":"monge","bai_inv":"invocador","car_gue":"guerreiro","car_gua":"guardiao","car_arq":"arqueira","car_mag":"mago","car_sac":"sacerdotisa","car_nec":"necromante","car_mon":"monge","car_inv":"invocador","flo_gue":"guerreiro","flo_gua":"guardiao","flo_arq":"arqueira","flo_mag":"mago","flo_sac":"sacerdotisa","flo_nec":"necromante","flo_mon":"monge","flo_inv":"invocador","lua_gue":"guerreiro","lua_gua":"guardiao","lua_arq":"arqueira","lua_mag":"mago","lua_sac":"sacerdotisa","lua_nec":"necromante","lua_mon":"monge","lua_inv":"invocador","mare_gue":"guerreiro","mare_gua":"guardiao","mare_arq":"arqueira","mare_mag":"mago","mare_sac":"sacerdotisa","mare_nec":"necromante","mare_mon":"monge","mare_inv":"invocador","tor_gue":"guerreiro","tor_gua":"guardiao","tor_arq":"arqueira","tor_mag":"mago","tor_sac":"sacerdotisa","tor_nec":"necromante","tor_mon":"monge","tor_inv":"invocador"}, COS_T = {"asa_celeste":"asas","asa_dourada":"asas","asa_corvo":"asas","asa_demonio":"asas","asa_diabo":"asas","asa_ossos":"asas","asa_fogo":"asas","asa_raio":"asas","asa_gelo":"asas","asa_borboleta":"asas","asa_folhas":"asas","asa_anjo":"asas","asa_morcego":"asas","asa_fada":"asas","asa_dragao":"asas","asa_fenix":"asas","aura_ouro":"aura","aura_sombra":"aura","aura_gelo":"aura","aura_fogo":"aura","aura_arco":"aura","aura_abismo":"aura","aura_sangue":"aura","aura_necro":"aura","aura_eclipse":"aura","aura_divina":"aura","aura_celestial":"aura","aura_tempestade":"aura","aura_colosso":"aura","aura_rosa":"aura","aura_esmeralda":"aura","aura_nevasca":"aura","asa_trovoada":"asas","r_noite":"rastro","aura_andarilho":"aura","aura_ocaso":"aura","asa_horizonte":"asas","r_estradas":"rastro","aura_areia":"aura","asa_mare":"asas","asa_seda":"asas","aura_trovao":"aura","asa_vazio":"asas","aura_vazio":"aura","asa_rei":"asas","aura_rei":"aura","asa_lua":"asas","asa_mapa":"asas","r_circo":"rastro","r_outono":"rastro","r_trem":"rastro","asa_infinito":"asas","aura_infinito":"aura","r_infinito":"rastro","asa_relogio":"asas","asa_constela":"asas","aura_tempo":"aura","aura_galaxia":"aura","r_tempo":"rastro","ch_relogio":"chapeu","ch_eclipse":"chapeu","asa_pavao":"asas","asa_lanterna":"asas","aura_doce":"aura","aura_fogos":"aura","r_lanternas":"rastro","r_serpentina":"rastro","asa_galhos":"asas","asa_pipas":"asas","aura_vagalumes":"aura","aura_musica":"aura","aura_labirinto":"aura","r_vagalumes":"rastro","r_margaridas":"rastro","ch_galhos":"chapeu","ch_pipoca":"chapeu","ch_bobo":"chapeu","ch_bolo":"chapeu","asa_festa":"asas","aura_festa":"aura","r_confete":"rastro","r_magma":"rastro","r_vazio":"rastro","ch_coroa":"chapeu","ch_festa":"chapeu","ch_cartola":"chapeu","ch_cozinheiro":"chapeu","ch_rena":"chapeu","ch_aureola":"chapeu","ch_peixe":"chapeu","ch_pato":"chapeu","ch_bruxa":"chapeu","ch_viking":"chapeu","ch_tiara":"chapeu","ch_chifres":"chapeu","ch_flores":"chapeu","ch_cogumelo":"chapeu","ch_gato":"chapeu","ch_pirata":"chapeu","r_estrelas":"rastro","r_petalas":"rastro","r_fogo":"rastro","r_bolhas":"rastro","r_coracoes":"rastro","r_neve":"rastro","r_sombra":"rastro","r_raio":"rastro","r_folhas":"rastro","r_moedas":"rastro","r_arco":"rastro","r_almas":"rastro","asa_fantasma":"asas","aura_cinzas":"aura","aura_mare":"aura","r_mare":"rastro","r_tinta":"rastro","r_caveiras":"rastro","r_ouro":"rastro","ch_gorro":"chapeu","ch_polvo":"chapeu","ch_almirante":"chapeu","aura_santelmo":"aura","aura_profunda":"aura","aura_lua":"aura","asa_arraia":"asas"}, ESTILO_P = {"p":{"heroi":0,"guarda":150,"magia":250,"passo":150,"descanso":200,"meditar":400,"triunfo":350,"levita":600},"v":{"fogos":300,"coroa":400,"petalas":300,"trovao":500,"moedas":400,"gelo":500,"fenix":700,"sombra":700},"b":{"pergaminho":150,"ouro":400,"gelo":250,"fogo":300,"noite":350,"doce":200,"mata":200,"vazio":500},"e":{"raio":0,"petalas":400,"portal":400,"folhas":600,"chamas":800,"geada":800,"sombras":1000,"luz":1500,"dragao":3000},"t":200}, SEMENTE_P = {"trigo":40,"cenoura":90,"erva_s":160,"morango":300,"flor_l":520,"abobora":1200,"raiz_d":4000,"estrela":25000}, EF_LOJA = {"Pergaminho do Saber":{"b":{"xp":20},"min":30,"p":504,"pl":25.2},"Pergaminho da Fortuna":{"b":{"gold":20},"min":30,"p":504,"pl":25.2},"Pergaminho da Sorte":{"b":{"mf":30},"min":30,"p":1008,"pl":37.8},"Elixir da Fúria":{"b":{"atk":10},"min":20,"p":756,"pl":31.5},"Elixir de Pedra":{"b":{"def":10,"hp":10},"min":20,"p":756,"pl":31.5}}, EF_CASA = {"Elixir do Sábio (+25% XP, 40 min)":{"b":{"xp":25},"min":40,"l":2,"p":300,"pl":20},"Elixir do Guerreiro (+15% ataque, 30 min)":{"b":{"atk":15},"min":30,"l":3,"p":400,"pl":25},"Elixir da Muralha (+15% defesa e vida, 30 min)":{"b":{"def":15,"hp":15},"min":30,"l":3,"p":400,"pl":25},"Elixir da Sorte (+60% de sorte: mais itens, 30 min)":{"b":{"mf":60},"min":30,"l":4,"p":900,"pl":40},"Elixir Supremo (+10% em tudo, 30 min)":{"b":{"all":10},"min":30,"l":5,"p":3000,"pl":80}};
for (const id in QUESTS) COS_T['pes_' + id] = 'aura';
