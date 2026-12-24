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
const sk = (list) => list.map((s, i) => ({ lvl: UNLOCK[i], range: 1, ...s }));

const CLASSES = {
  guerreiro: {
    nome: 'Guerreiro', bt: 'male', anim: 'slash', papel: 'Dano corpo a corpo', res: 'Fúria', range: 1, aspd: 950,
    desc: 'Luta de perto com armas pesadas. Avança no inimigo e acerta vários de uma vez.',
    base: { hp: 140, mp: 40, atk: 12, def: 6 }, grow: { hp: 22, mp: 3, atk: 2.3, def: 1.2 },
    cores: { chest: '#8f96a3', legs: '#5d6270', feet: '#4b505c', acc: '#8b2323', hair: '#c49a62' }, proj: null,
    specs: [
      { id: 'furia', n: 'Ruína', i: 'enrage', c: '#ff5a2e', desc: 'Golpes lentos e pesados, com muito dano crítico.', b: { atk: 10, critDmg: 30 } },
      { id: 'armas', n: 'Mestre de Armas', i: 'crossed-sabres', c: '#9cc8ff', desc: 'Faz o alvo sangrar e finaliza quem está com pouca vida.', b: { crit: 8, dot: 30 } },
      { id: 'gladiador', n: 'Gladiador', i: 'sword-spin', c: '#ffd166', desc: 'Golpes em volta do herói. Bom contra grupos.', b: { aoe: 20, ls: 4 } },
    ],
    skills: sk([
      { id: 'g1', n: 'Golpe Pesado', i: 'broadsword', k: 'hit', mult: 1.5, mp: 4, cd: 1000, fx: 'slash', tag: 'furia', desc: 'Um golpe esmagador no alvo.' },
      { id: 'g2', n: 'Investida', i: 'charging-bull', k: 'dash', mult: 1.7, mp: 10, cd: 8000, range: 6, fx: 'dash', tag: 'gladiador', desc: 'Avança até o inimigo e o atropela.' },
      { id: 'g3', n: 'Corte Sangrento', i: 'bloody-sword', k: 'dot', mult: .45, dur: 6000, tick: 1000, mp: 10, cd: 6000, fx: 'bleed', tag: 'armas', desc: 'Abre uma ferida que sangra por 6 s.' },
      { id: 'g4', n: 'Redemoinho de Aço', i: 'sword-spin', k: 'aoe', mult: 1.7, rad: 1.6, mp: 14, cd: 6000, fx: 'whirl', tag: 'gladiador', desc: 'Gira a lâmina atingindo todos em volta.' },
      { id: 'g5', n: 'Grito de Guerra', i: 'shouting', k: 'buff', b: { atk: 25 }, dur: 10000, mp: 12, cd: 25000, fx: 'warcry', tag: 'furia', desc: '+25% de ataque por 10 s.' },
      { id: 'g6', n: 'Execução', i: 'decapitation', k: 'hit', mult: 3.4, exec: 2, mp: 16, cd: 10000, fx: 'execute', tag: 'armas', desc: 'Dano dobrado em alvos com menos de 30% de vida.' },
      { id: 'g7', n: 'Terremoto', i: 'earth-crack', k: 'aoe', mult: 2.3, rad: 2.6, slow: 1, mp: 22, cd: 14000, fx: 'quake', tag: 'gladiador', desc: 'Racha o chão e desacelera os inimigos.' },
      { id: 'g8', n: 'Fúria Sanguinária', i: 'bleeding-heart', k: 'buff', b: { aspd: 40, ls: 10 }, dur: 8000, mp: 18, cd: 30000, fx: 'bloodrage', tag: 'furia', desc: '+40% de velocidade de ataque e roubo de vida.' },
      { id: 'g9', n: 'Lâminas Gêmeas', i: 'crossed-swords', k: 'multi', mult: 1.2, cnt: 3, same: 1, mp: 16, cd: 9000, fx: 'twinslash', tag: 'armas', desc: 'Três cortes rápidos no mesmo alvo.' },
      { id: 'g10', n: 'Ira do Titã', i: 'muscle-up', k: 'aoe', mult: 5.2, rad: 3.4, mp: 35, cd: 45000, fx: 'titan', tag: '', desc: 'Salta e despenca como um titã.' },
    ]),
  },
  mago: {
    nome: 'Mago', bt: 'male', anim: 'cast', papel: 'Dano mágico à distância', res: 'Mana', range: 5, aspd: 1100,
    desc: 'Ataca de longe com fogo, gelo ou energia. Bate forte, mas aguenta pouco.',
    base: { hp: 85, mp: 140, atk: 11, def: 2 }, grow: { hp: 10, mp: 16, atk: 2.6, def: .55 },
    cores: { chest: '#2f4fa8', legs: '#2a2f5a', feet: '#4a3a2a', acc: '#2440a0', hair: '#e8e8e8' }, proj: 'arcaneBasic',
    specs: [
      { id: 'fogo', n: 'Fogo', i: 'fire-wave', c: '#ff7a2f', desc: 'Queimaduras, meteoros e infernos.', b: { atk: 12, dot: 25 } },
      { id: 'gelo', n: 'Gelo', i: 'snowflake-2', c: '#8fd8ff', desc: 'Deixa os inimigos lentos e protege o mago.', b: { def: 15, hp: 10 } },
      { id: 'arcano', n: 'Arcano', i: 'orb-wand', c: '#c58cff', desc: 'Muito crítico e a mana volta rápido.', b: { crit: 10, mpr: 50 } },
    ],
    skills: sk([
      { id: 'm1', n: 'Bola de Fogo', i: 'fireball', k: 'hit', mult: 1.5, range: 6, mp: 4, cd: 1000, fx: 'fireball', tag: 'fogo', desc: 'Explode no alvo em chamas.' },
      { id: 'm2', n: 'Lança de Gelo', i: 'ice-bolt', k: 'hit', mult: 2.0, slow: 1, range: 6, mp: 12, cd: 3000, fx: 'frostbolt', tag: 'gelo', desc: 'Perfura e desacelera.' },
      { id: 'm3', n: 'Mísseis Arcanos', i: 'magic-swirl', k: 'multi', mult: 1.0, cnt: 4, range: 6, mp: 16, cd: 4000, fx: 'arcane', tag: 'arcano', desc: 'Quatro mísseis teleguiados.' },
      { id: 'm4', n: 'Nova Congelante', i: 'frozen-orb', k: 'aoe', mult: 1.9, rad: 2.2, slow: 1, mp: 20, cd: 9000, fx: 'frostnova', tag: 'gelo', desc: 'Explosão de gelo em volta do mago.' },
      { id: 'm5', n: 'Chuva de Meteoros', i: 'meteor-impact', k: 'zone', mult: 1.3, rad: 2, dur: 2000, tick: 500, range: 6, mp: 26, cd: 14000, fx: 'meteor', tag: 'fogo', desc: 'Meteoros caem sobre a área.' },
      { id: 'm6', n: 'Raio Encadeado', i: 'lightning-arc', k: 'chain', mult: 1.7, cnt: 5, range: 6, mp: 20, cd: 8000, fx: 'lightning', tag: 'arcano', desc: 'Salta entre até 5 inimigos.' },
      { id: 'm7', n: 'Nevasca', i: 'snowflake-2', k: 'zone', mult: .8, rad: 2.6, dur: 4000, tick: 500, slow: 1, range: 6, mp: 30, cd: 18000, fx: 'blizzard', tag: 'gelo', desc: 'Tempestade de gelo contínua.' },
      { id: 'm8', n: 'Explosão Arcana', i: 'laser-burst', k: 'aoe', mult: 2.9, rad: 3, mp: 32, cd: 16000, fx: 'arcaneburst', tag: 'arcano', desc: 'Liberação violenta de energia.' },
      { id: 'm9', n: 'Inferno', i: 'flame', k: 'zone', mult: 1.0, rad: 2.2, dur: 5000, tick: 500, range: 6, mp: 34, cd: 22000, fx: 'inferno', tag: 'fogo', desc: 'O chão vira um mar de fogo.' },
      { id: 'm10', n: 'Cometa Primordial', i: 'comet-spark', k: 'aoeT', mult: 7.0, rad: 3, range: 7, mp: 50, cd: 50000, fx: 'comet', tag: '', desc: 'Um cometa colossal desce dos céus.' },
    ]),
  },
  arqueira: {
    nome: 'Arqueira', bt: 'female', anim: 'shoot', papel: 'Dano físico à distância', res: 'Foco', range: 5, aspd: 780,
    desc: 'Ataca de longe com o arco. Pode focar em um alvo, em grupos ou em roubar vida.',
    base: { hp: 100, mp: 70, atk: 11, def: 3 }, grow: { hp: 14, mp: 7, atk: 2.4, def: .75 },
    cores: { chest: '#3f6b35', legs: '#5a4630', feet: '#4a3626', acc: '#2f5a2a', hair: '#b4462a' }, proj: 'arrow',
    specs: [
      { id: 'precisao', n: 'Precisão', i: 'arrow-scope', c: '#fde68a', desc: 'Um tiro por vez, de longe, com muito crítico.', b: { crit: 12, critDmg: 25 } },
      { id: 'tempestade', n: 'Tempestade', i: 'striking-arrows', c: '#7fc8ff', desc: 'Muitas flechas ao mesmo tempo. Boa contra grupos.', b: { aspd: 15, aoe: 20 } },
      { id: 'selvagem', n: 'Sombria', i: 'eclipse', c: '#a884ff', desc: 'Rouba vida e finaliza quem está fraco.', b: { atk: 10, ls: 2 } },
    ],
    skills: sk([
      { id: 'a1', n: 'Tiro Certeiro', i: 'arrow-scope', k: 'hit', mult: 1.5, range: 6, mp: 4, cd: 1000, fx: 'arrowPower', tag: 'precisao', desc: 'Uma flecha carregada de força.' },
      { id: 'a2', n: 'Flecha Venenosa', i: 'poison-bottle', k: 'dot', mult: .55, dur: 6000, tick: 1000, range: 6, mp: 10, cd: 5000, fx: 'arrowPoison', tag: 'selvagem', desc: 'Envenena o alvo por 6 s.' },
      { id: 'a3', n: 'Disparo Múltiplo', i: 'striking-arrows', k: 'multi', mult: 1.15, cnt: 5, range: 6, mp: 14, cd: 6000, fx: 'multishot', tag: 'tempestade', desc: 'Cinco flechas em alvos diferentes.' },
      { id: 'a4', n: 'Passo Ágil', i: 'sprint', k: 'buff', b: { aspd: 25, spd: 1 }, dur: 6000, mp: 10, cd: 15000, fx: 'agility', tag: '', desc: 'Mais velocidade de movimento e ataque.' },
      { id: 'a5', n: 'Chuva de Flechas', i: 'arrow-cluster', k: 'zone', mult: .9, rad: 2, dur: 3000, tick: 500, range: 6, mp: 20, cd: 12000, fx: 'arrowRain', tag: 'tempestade', desc: 'Uma nuvem de flechas despenca.' },
      { id: 'a6', n: 'Tiro Perfurante', i: 'broadhead-arrow', k: 'line', mult: 2.7, range: 8, mp: 16, cd: 9000, fx: 'pierce', tag: 'precisao', desc: 'Atravessa todos em linha reta.' },
      { id: 'a7', n: 'Chamado da Fera', i: 'wolf-howl', k: 'summon', what: 'lobo_esp', count: 1, max: 2, dur: 20000, mp: 22, cd: 25000, fx: 'summonBeast', tag: 'selvagem', desc: 'Invoca um lobo espiritual.' },
      { id: 'a8', n: 'Flecha Explosiva', i: 'flaming-arrow', k: 'aoeT', mult: 2.5, rad: 1.6, range: 6, mp: 20, cd: 10000, fx: 'arrowBomb', tag: 'tempestade', desc: 'Explode ao atingir.' },
      { id: 'a9', n: 'Olho de Águia', i: 'eagle-emblem', k: 'buff', b: { crit: 25, critDmg: 40 }, dur: 10000, mp: 16, cd: 30000, fx: 'eagle', tag: 'precisao', desc: '+25% de crítico por 10 s.' },
      { id: 'a10', n: 'Tempestade Estelar', i: 'falling-star', k: 'zone', mult: 1.6, rad: 3, dur: 5000, tick: 500, range: 7, mp: 45, cd: 50000, fx: 'starstorm', tag: '', desc: 'Flechas de luz caem como estrelas.' },
    ]),
  },
  guardiao: {
    nome: 'Guardião', bt: 'male', anim: 'slash', papel: 'Tanque', res: 'Fé', range: 1, aspd: 1100,
    desc: 'A classe que mais aguenta dano. Protege o grupo com escudo e armadura.',
    base: { hp: 190, mp: 50, atk: 9, def: 10 }, grow: { hp: 30, mp: 4, atk: 1.9, def: 2.0 },
    cores: { chest: '#b9a45a', legs: '#6e6650', feet: '#5a5240', acc: '#e6e0d0', hair: '#6b4a2b' }, proj: null,
    specs: [
      { id: 'bastiao', n: 'Bastião', i: 'checked-shield', c: '#c9d1d9', desc: 'Defesa máxima, praticamente imortal.', b: { def: 25, hp: 15 } },
      { id: 'vinganca', n: 'Vingança', i: 'shield-reflect', c: '#ff5a5a', desc: 'Devolve parte do dano para quem ataca.', b: { refl: 10, atk: 10 } },
      { id: 'juramento', n: 'Juramento Sagrado', i: 'sun-radiations', c: '#ffe08a', desc: 'Defende e cura com magia de luz.', b: { heal: 30, hp: 10 } },
    ],
    skills: sk([
      { id: 't1', n: 'Golpe de Escudo', i: 'shield-bash', k: 'hit', mult: 1.5, slow: 1, mp: 4, cd: 1000, fx: 'shieldbash', tag: 'bastiao', desc: 'Atordoa e desacelera.' },
      { id: 't2', n: 'Martelo Justo', i: 'thor-hammer', k: 'hit', mult: 2.3, mp: 10, cd: 4000, fx: 'hammer', tag: 'juramento', desc: 'Um martelo de luz desce no alvo.' },
      { id: 't3', n: 'Muralha de Ferro', i: 'checked-shield', k: 'buff', b: { def: 60 }, dur: 8000, mp: 12, cd: 20000, fx: 'ironwall', tag: 'bastiao', desc: '+60% de defesa por 8 s.' },
      { id: 't4', n: 'Provocação', i: 'shouting', k: 'aoe', mult: 1.3, rad: 2.4, pull: 1, mp: 12, cd: 8000, fx: 'taunt', tag: 'vinganca', desc: 'Puxa e fere todos por perto.' },
      { id: 't5', n: 'Espinhos Retaliadores', i: 'thorn-helix', k: 'buff', b: { refl: 35 }, dur: 10000, mp: 14, cd: 25000, fx: 'thorns', tag: 'vinganca', desc: 'Reflete 35% do dano recebido.' },
      { id: 't6', n: 'Consagração', i: 'holy-symbol', k: 'zone', self: 1, mult: .7, heal: 2.5, rad: 2.2, dur: 6000, tick: 1000, mp: 20, cd: 15000, fx: 'consecrate', tag: 'juramento', desc: 'Chão sagrado que fere e cura.' },
      { id: 't7', n: 'Escudo Sagrado', i: 'winged-shield', k: 'shield', pct: 35, dur: 10000, mp: 18, cd: 25000, fx: 'holyshield', tag: 'juramento', desc: 'Absorve 35% da vida em dano.' },
      { id: 't8', n: 'Represália', i: 'mailed-fist', k: 'hit', mult: 2.0, missing: 4, mp: 14, cd: 10000, fx: 'retaliate', tag: 'vinganca', desc: 'Mais forte quanto mais ferido você está.' },
      { id: 't9', n: 'Fortaleza Inabalável', i: 'castle', k: 'buff', b: { def: 100, regen: 2 }, dur: 8000, mp: 22, cd: 40000, fx: 'fortress', tag: 'bastiao', desc: 'Defesa dobrada e regeneração.' },
      { id: 't10', n: 'Julgamento Celestial', i: 'sunbeams', k: 'aoe', mult: 4.6, rad: 3.4, mp: 35, cd: 45000, fx: 'judgement', tag: '', desc: 'Pilares de luz caem ao redor.' },
    ]),
  },
  sacerdotisa: {
    nome: 'Sacerdotisa', bt: 'female', anim: 'cast', papel: 'Cura e suporte', res: 'Graça', range: 5, aspd: 1050,
    desc: 'Cura a si e ao grupo. Também ataca com luz, plantas ou magia da lua.',
    base: { hp: 105, mp: 130, atk: 9, def: 3 }, grow: { hp: 14, mp: 14, atk: 2.1, def: .8 },
    cores: { chest: '#e8e2d0', legs: '#8a8070', feet: '#c9a227', acc: '#d9b45a', hair: '#e2c27a' }, proj: 'holyBasic',
    specs: [
      { id: 'luz', n: 'Luz', i: 'sun', c: '#ffe08a', desc: 'As maiores curas do jogo.', b: { heal: 30, def: 10 } },
      { id: 'natureza', n: 'Natureza', i: 'vine-leaf', c: '#86efac', desc: 'Regeneração constante e espinhos.', b: { hp: 12, dot: 30 } },
      { id: 'lua', n: 'Lua', i: 'moon', c: '#c8d0ff', desc: 'Mais ataque e crítico, com menos cura.', b: { crit: 10, atk: 15 } },
    ],
    skills: sk([
      { id: 's1', n: 'Castigo Sagrado', i: 'sun-radiations', k: 'hit', mult: 1.5, range: 6, mp: 4, cd: 1000, fx: 'smite', tag: 'luz', desc: 'Raio de luz no inimigo.' },
      { id: 's2', n: 'Cura', i: 'healing', k: 'heal', pct: 30, mp: 14, cd: 6000, fx: 'heal', tag: 'luz', desc: 'Cura 30% da vida.' },
      { id: 's3', n: 'Espinhos da Floresta', i: 'thorn-helix', k: 'dot', mult: .6, dur: 8000, tick: 1000, range: 6, mp: 12, cd: 5000, fx: 'thornsDot', tag: 'natureza', desc: 'Vinhas espinhosas prendem o alvo.' },
      { id: 's4', n: 'Raio Lunar', i: 'moon-orbit', k: 'hit', mult: 2.5, range: 6, mp: 14, cd: 4000, fx: 'moonbeam', tag: 'lua', desc: 'Um feixe de luar desce do céu.' },
      { id: 's5', n: 'Rejuvenescer', i: 'leaf-swirl', k: 'hot', pct: 4, dur: 8000, tick: 1000, mp: 16, cd: 15000, fx: 'rejuv', tag: 'natureza', desc: 'Cura 4% por segundo por 8 s.' },
      { id: 's6', n: 'Chuva de Estrelas', i: 'star-swirl', k: 'zone', mult: 1.0, rad: 2.2, dur: 3000, tick: 500, range: 6, mp: 24, cd: 12000, fx: 'starfall', tag: 'lua', desc: 'Estrelas caem sobre a área.' },
      { id: 's7', n: 'Égide Divina', i: 'angel-outfit', k: 'shield', pct: 40, dur: 10000, mp: 20, cd: 25000, fx: 'aegis', tag: 'luz', desc: 'Escudo de luz de 40% da vida.' },
      { id: 's8', n: 'Fúria da Natureza', i: 'oak-leaf', k: 'aoeT', mult: 2.5, rad: 2.2, slow: 1, range: 6, mp: 26, cd: 14000, fx: 'natureWrath', tag: 'natureza', desc: 'Raízes explodem do chão.' },
      { id: 's9', n: 'Eclipse', i: 'eclipse', k: 'buff', b: { atk: 35, crit: 10 }, dur: 10000, mp: 20, cd: 30000, fx: 'eclipse', tag: 'lua', desc: '+35% de dano por 10 s.' },
      { id: 's10', n: 'Ascensão', i: 'angel-wings', k: 'aoe', mult: 4.0, rad: 3.4, healPct: 100, mp: 50, cd: 60000, fx: 'ascension', tag: '', desc: 'Cura total e explosão divina.' },
    ]),
  },
  necromante: {
    nome: 'Necromante', bt: 'male', anim: 'cast', papel: 'Mortos e maldições', res: 'Essência', range: 5, aspd: 1100,
    desc: 'Chama esqueletos, envenena e rouba vida. Bom para o modo Idle.',
    base: { hp: 95, mp: 120, atk: 10, def: 3 }, grow: { hp: 12, mp: 13, atk: 2.4, def: .7 },
    cores: { chest: '#2b2633', legs: '#1f1c26', feet: '#2a2420', acc: '#3a2f4a', hair: '#2a2a2a' }, proj: 'shadowBasic',
    specs: [
      { id: 'ossos', n: 'Ossos', i: 'skeleton', c: '#e8e2d0', desc: 'Chama esqueletos que lutam por você.', b: { summ: 50, def: 10 } },
      { id: 'praga', n: 'Praga', i: 'biohazard', c: '#9be37c', desc: 'Venenos e nuvens pútridas.', b: { dot: 40, aoe: 10 } },
      { id: 'sangue', n: 'Sangue', i: 'heart-drop', c: '#e5484d', desc: 'Rouba vida e bate mais forte quando está ferido.', b: { ls: 6, hp: 10 } },
    ],
    skills: sk([
      { id: 'n1', n: 'Lança de Osso', i: 'bone-knife', k: 'hit', mult: 1.5, range: 6, mp: 4, cd: 1000, fx: 'bonespear', tag: 'ossos', desc: 'Um osso afiado atravessa o alvo.' },
      { id: 'n2', n: 'Erguer Esqueleto', i: 'raise-skeleton', k: 'summon', what: 'esq_aliado', count: 1, max: 3, dur: 30000, mp: 16, cd: 6000, fx: 'raise', tag: 'ossos', desc: 'Ergue um esqueleto guerreiro.' },
      { id: 'n3', n: 'Praga', i: 'biohazard', k: 'dot', mult: .7, dur: 8000, tick: 1000, range: 6, mp: 12, cd: 4000, fx: 'plague', tag: 'praga', desc: 'Doença que consome o alvo.' },
      { id: 'n4', n: 'Drenar Vida', i: 'heart-drop', k: 'leech', mult: 1.7, heal: 50, range: 6, mp: 14, cd: 5000, fx: 'drain', tag: 'sangue', desc: 'Rouba vida do inimigo.' },
      { id: 'n5', n: 'Nuvem Pútrida', i: 'poison-gas', k: 'zone', mult: .75, rad: 2.2, dur: 4000, tick: 500, range: 6, mp: 22, cd: 12000, fx: 'poisonCloud', tag: 'praga', desc: 'Gás tóxico na área.' },
      { id: 'n6', n: 'Explosão de Cadáver', i: 'explosion-rays', k: 'aoeT', mult: 2.7, rad: 2.2, range: 6, mp: 22, cd: 9000, fx: 'corpseBoom', tag: 'ossos', desc: 'Detona restos mortais.' },
      { id: 'n7', n: 'Pacto de Sangue', i: 'blood', k: 'buff', b: { atk: 40, ls: 8 }, cost: 10, dur: 10000, mp: 10, cd: 25000, fx: 'bloodpact', tag: 'sangue', desc: 'Troca 10% da vida por +40% de dano.' },
      { id: 'n8', n: 'Ceifar', i: 'scythe', k: 'aoe', mult: 2.3, rad: 1.8, leech: 20, mp: 18, cd: 8000, fx: 'reap', tag: 'sangue', desc: 'Corte em arco que drena vida.' },
      { id: 'n9', n: 'Exército dos Mortos', i: 'skeleton', k: 'summon', what: 'esq_aliado', count: 4, max: 7, dur: 20000, mp: 36, cd: 45000, fx: 'army', tag: 'ossos', desc: 'Quatro esqueletos de uma vez.' },
      { id: 'n10', n: 'Apocalipse Sombrio', i: 'death-skull', k: 'zone', mult: 1.8, rad: 3.2, dur: 5000, tick: 500, range: 7, mp: 50, cd: 55000, fx: 'apocalypse', tag: '', desc: 'Caveiras chovem dos céus.' },
    ]),
  },
};

/* Aliados invocados (esqueletos do necromante, lobo da arqueira) */
const ALLIES = {
  esq_aliado: { n: 'Esqueleto Servo', spr: 'm3:esqueleto', scale: .85, atkPct: 35, hpPct: 40, tint: '#9fd0ff' },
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
  { id: 'w_crit', n: 'Precisão', stat: 'crit', v: .4, max: 25, i: 'crosshair' },
  { id: 'w_mp', n: 'Fluxo', stat: 'mpr', v: 4, max: 15, i: 'water-drop' },
  { id: 'w_aspd', n: 'Agilidade', stat: 'aspd', v: 2, stat2: 'mspd', v2: 2, max: 20, i: 'sprint' },
  { id: 'w_mspd', n: 'Passos Leves', stat: 'mspd', v: 1.5, max: 20, i: 'boots' },
];
/* nós de velocidade iguais para todas as especializações (anéis 2 e 3) */
const WHEEL_SPEED = { 2: [{ id: 'w2_aspd', n: 'Ritmo de Combate', stat: 'aspd', v: 1, max: 20, i: 'lightning-arc' }, { id: 'w2_mspd', n: 'Vento nos Pés', stat: 'mspd', v: 1, max: 20, i: 'boots' }],
  3: [{ id: 'w3_aspd', n: 'Frenesi', stat: 'aspd', v: 1.2, max: 25, i: 'lightning-storm' }, { id: 'w3_mspd', n: 'Asas de Hermes', stat: 'mspd', v: 1.2, max: 25, i: 'angel-wings' }] };
const SPEC_WHEELS = {
  furia: [['Sede de Sangue', 'critDmg', 3, 25, 'enrage'], ['Massacre', 'sk', 3, 25, 'broadsword'], ['Fio Negro', 'atk', 2, 25, 'muscle-up'], ['Ímpeto', 'aspd', 1, 20, 'sprint'], ['Couro Grosso', 'hp', 2, 20, 'heart-plus'], ['Carnificina', 'ls', .3, 20, 'bleeding-heart'],
    ['Golpe Final', 'critDmg', 4, 30, 'decapitation'], ['Maldição Eterna', 'sk', 4, 30, 'enrage'], ['Dominação', 'atk', 3, 30, 'strong'], ['Cobiça', 'gold', 3, 20, 'two-coins'], ['Instinto', 'crit', .5, 30, 'crosshair'], ['Veterano', 'xp', 2, 20, 'star-medal']],
  armas: [['Fio da Navalha', 'crit', .6, 25, 'crossed-sabres'], ['Hemorragia', 'dot', 3, 25, 'bloody-sword'], ['Maestria', 'sk', 3, 25, 'swords-emblem'], ['Guarda Alta', 'def', 2, 20, 'shield'], ['Recuperação', 'cdr', .6, 20, 'sands-of-time'], ['Talho', 'critDmg', 3, 20, 'sword-wound'],
    ['Executor', 'sk', 4, 30, 'decapitation'], ['Veias Abertas', 'dot', 4, 30, 'blood'], ['Mão Firme', 'crit', .6, 30, 'crosshair'], ['Sorte', 'mf', 3, 20, 'dice-six-faces-six'], ['Lâmina Viva', 'atk', 3, 30, 'energy-sword'], ['Estudo', 'xp', 2, 20, 'spell-book']],
  gladiador: [['Arena', 'aoe', 3, 25, 'sword-spin'], ['Glória', 'sk', 3, 25, 'trophy-cup'], ['Sangue na Areia', 'ls', .4, 25, 'heart-drop'], ['Pele de Aço', 'def', 2, 20, 'shield'], ['Resistência', 'hp', 3, 20, 'heart-plus'], ['Tempo', 'cdr', .6, 20, 'sands-of-time'],
    ['Campeão', 'aoe', 4, 30, 'crown'], ['Terremoto Vivo', 'sk', 4, 30, 'earth-crack'], ['Titânico', 'atk', 3, 30, 'muscle-up'], ['Multidão', 'gold', 3, 20, 'coins'], ['Rugido', 'hp', 3, 30, 'shouting'], ['Lenda', 'xp', 2, 20, 'star-medal']],
  fogo: [['Combustão', 'dot', 3, 25, 'flame'], ['Ignição', 'sk', 3, 25, 'fireball'], ['Calor', 'atk', 2, 25, 'fire-wave'], ['Brasa Viva', 'crit', .5, 20, 'crosshair'], ['Chama Interna', 'mpr', 5, 20, 'water-drop'], ['Fênix', 'hp', 2, 20, 'heart-plus'],
    ['Supernova', 'sk', 4, 30, 'meteor-impact'], ['Inferno Eterno', 'dot', 4, 30, 'flame'], ['Labareda', 'aoe', 3, 30, 'fire-wave'], ['Cinzas Douradas', 'gold', 3, 20, 'two-coins'], ['Fúria Solar', 'critDmg', 4, 30, 'sun'], ['Sábio', 'xp', 2, 20, 'spell-book']],
  gelo: [['Frio Cortante', 'sk', 3, 25, 'ice-bolt'], ['Armadura de Gelo', 'def', 3, 25, 'frozen-block'], ['Inverno', 'hp', 3, 25, 'snowflake-2'], ['Congelar', 'aoe', 3, 20, 'frozen-orb'], ['Clareza', 'mpr', 5, 20, 'water-drop'], ['Estilhaço', 'crit', .5, 20, 'crosshair'],
    ['Zero Absoluto', 'sk', 4, 30, 'snowflake-2'], ['Glaciar', 'def', 3, 30, 'frozen-block'], ['Tundra', 'atk', 3, 30, 'ice-bolt'], ['Tesouro Gélido', 'mf', 3, 20, 'cut-diamond'], ['Nevasca Eterna', 'aoe', 4, 30, 'tornado'], ['Erudito', 'xp', 2, 20, 'spell-book']],
  arcano: [['Poder Arcano', 'sk', 3, 25, 'orb-wand'], ['Foco', 'crit', .6, 25, 'crystal-ball'], ['Mana Infinita', 'mpr', 6, 25, 'water-drop'], ['Escudo Arcano', 'def', 2, 20, 'shield'], ['Pressa', 'cdr', .6, 20, 'sands-of-time'], ['Ressonância', 'critDmg', 3, 20, 'magic-swirl'],
    ['Singularidade', 'sk', 4, 30, 'magic-portal'], ['Onisciência', 'crit', .6, 30, 'overmind'], ['Tempestade', 'atk', 3, 30, 'lightning-storm'], ['Alquimia', 'gold', 3, 20, 'two-coins'], ['Fenda', 'aoe', 4, 30, 'laser-burst'], ['Arquimago', 'xp', 2, 20, 'spell-book']],
  precisao: [['Mira', 'crit', .6, 25, 'arrow-scope'], ['Tiro Mortal', 'critDmg', 3, 25, 'heavy-arrow'], ['Disciplina', 'sk', 3, 25, 'broadhead-arrow'], ['Esquiva', 'def', 2, 20, 'shield'], ['Calma', 'cdr', .6, 20, 'sands-of-time'], ['Pontaria', 'atk', 2, 20, 'crosshair'],
    ['Olho de Falcão', 'sk', 4, 30, 'eagle-emblem'], ['Coração Frio', 'critDmg', 4, 30, 'heavy-arrow'], ['Lenda Viva', 'crit', .6, 30, 'star-medal'], ['Caçadora de Tesouros', 'mf', 3, 20, 'chest'], ['Firmeza', 'hp', 3, 30, 'heart-plus'], ['Rastreadora', 'xp', 2, 20, 'spell-book']],
  tempestade: [['Rajada', 'aspd', 1.2, 25, 'striking-arrows'], ['Vendaval', 'aoe', 3, 25, 'tornado'], ['Tormenta', 'sk', 3, 25, 'arrow-cluster'], ['Vento', 'def', 2, 20, 'shield'], ['Correnteza', 'mpr', 5, 20, 'water-drop'], ['Trovão', 'atk', 2, 20, 'lightning-storm'],
    ['Furacão', 'sk', 4, 30, 'tornado'], ['Céu Rubro', 'aoe', 4, 30, 'falling-star'], ['Velocidade', 'aspd', 1, 30, 'sprint'], ['Ventos da Sorte', 'gold', 3, 20, 'coins'], ['Relâmpago', 'crit', .5, 30, 'lightning-arc'], ['Andarilha', 'xp', 2, 20, 'spell-book']],
  selvagem: [['Penumbra', 'sk', 3, 25, 'eclipse'], ['Golpe Cego', 'critDmg', 3, 25, 'broadhead-arrow'], ['Olhos na Noite', 'crit', .6, 25, 'overmind'], ['Manto', 'hp', 3, 20, 'heart-plus'], ['Fome', 'ls', .3, 20, 'heart-drop'], ['Fúria Fria', 'atk', 2, 20, 'scythe'],
    ['Meia-Noite', 'sk', 4, 30, 'moon'], ['Sem Piedade', 'critDmg', 4, 30, 'skull-crack'], ['Eclipse', 'aoe', 3, 30, 'moon-orbit'], ['Ladra de Túmulos', 'mf', 3, 20, 'chest'], ['Vulto', 'def', 3, 30, 'shield'], ['Segredos', 'xp', 2, 20, 'spell-book']],
  bastiao: [['Muralha', 'def', 3, 25, 'checked-shield'], ['Colosso', 'hp', 3, 25, 'heart-plus'], ['Resiliência', 'sk', 3, 25, 'shield-bash'], ['Contra-golpe', 'refl', 1, 20, 'shield-reflect'], ['Firmeza', 'cdr', .6, 20, 'sands-of-time'], ['Peso', 'atk', 2, 20, 'mailed-fist'],
    ['Inquebrável', 'def', 4, 30, 'castle'], ['Monumento', 'hp', 4, 30, 'heart-plus'], ['Baluarte', 'sk', 4, 30, 'round-shield'], ['Tesoureiro', 'gold', 3, 20, 'two-coins'], ['Eternidade', 'refl', 1, 30, 'cracked-shield'], ['Sentinela', 'xp', 2, 20, 'spell-book']],
  vinganca: [['Retaliação', 'refl', 1.5, 25, 'shield-reflect'], ['Ira', 'atk', 3, 25, 'mailed-fist'], ['Rancor', 'sk', 3, 25, 'thorn-helix'], ['Couraça', 'def', 2, 20, 'shield'], ['Sangue Frio', 'ls', .3, 20, 'heart-drop'], ['Fúria', 'crit', .5, 20, 'crosshair'],
    ['Olho por Olho', 'refl', 1.5, 30, 'cracked-shield'], ['Punição', 'sk', 4, 30, 'thor-hammer'], ['Desforra', 'critDmg', 4, 30, 'sword-wound'], ['Espólio', 'mf', 3, 20, 'chest'], ['Ódio', 'atk', 3, 30, 'enrage'], ['Cicatrizes', 'xp', 2, 20, 'spell-book']],
  juramento: [['Luz Interior', 'heal', 3, 25, 'sun-radiations'], ['Martelo Divino', 'sk', 3, 25, 'thor-hammer'], ['Bênção', 'hp', 3, 25, 'holy-symbol'], ['Armadura Santa', 'def', 2, 20, 'shield'], ['Devoção', 'mpr', 5, 20, 'water-drop'], ['Zelo', 'atk', 2, 20, 'sunbeams'],
    ['Santo', 'heal', 4, 30, 'angel-wings'], ['Cruzada', 'sk', 4, 30, 'sunbeams'], ['Aura', 'aoe', 3, 30, 'sun'], ['Dízimo', 'gold', 3, 20, 'two-coins'], ['Mártir', 'hp', 3, 30, 'ankh'], ['Peregrino', 'xp', 2, 20, 'spell-book']],
  luz: [['Graça', 'heal', 4, 25, 'healing'], ['Castigo', 'sk', 3, 25, 'sun-radiations'], ['Halo', 'def', 2, 25, 'holy-symbol'], ['Fé', 'mpr', 5, 20, 'water-drop'], ['Calor', 'hp', 2, 20, 'heart-plus'], ['Brilho', 'crit', .5, 20, 'sparkles'],
    ['Milagre', 'heal', 4, 30, 'angel-wings'], ['Sol Nascente', 'sk', 4, 30, 'sunrise'], ['Arcanjo', 'atk', 3, 30, 'winged-sword'], ['Oferenda', 'gold', 3, 20, 'two-coins'], ['Santuário', 'def', 3, 30, 'ankh'], ['Sabedoria', 'xp', 2, 20, 'spell-book']],
  natureza: [['Raízes', 'hp', 3, 25, 'oak-leaf'], ['Espinhos', 'dot', 3, 25, 'thorn-helix'], ['Florescer', 'heal', 3, 25, 'flower-twirl'], ['Casca', 'def', 2, 20, 'shield'], ['Seiva', 'mpr', 5, 20, 'water-drop'], ['Fúria Verde', 'sk', 3, 20, 'vine-leaf'],
    ['Árvore Ancestral', 'hp', 4, 30, 'plants-and-animals'], ['Peçonha', 'dot', 4, 30, 'poison-bottle'], ['Primavera', 'sk', 4, 30, 'rose'], ['Colheita', 'mf', 3, 20, 'herbs-bundle'], ['Equilíbrio', 'aoe', 3, 30, 'triple-yin'], ['Druida', 'xp', 2, 20, 'spell-book']],
  lua: [['Luar', 'sk', 3, 25, 'moon'], ['Maré', 'crit', .6, 25, 'moon-orbit'], ['Sombra Lunar', 'atk', 3, 25, 'eclipse'], ['Véu', 'def', 2, 20, 'shield'], ['Marés de Mana', 'mpr', 5, 20, 'water-drop'], ['Fases', 'critDmg', 3, 20, 'star-swirl'],
    ['Lua Cheia', 'sk', 4, 30, 'moon'], ['Constelação', 'aoe', 4, 30, 'star-swirl'], ['Eclipse Total', 'atk', 3, 30, 'eclipse'], ['Pó Estelar', 'gold', 3, 20, 'sparkles'], ['Prata', 'crit', .6, 30, 'crystal-ball'], ['Astróloga', 'xp', 2, 20, 'spell-book']],
  ossos: [['Ossada', 'summ', 4, 25, 'skeleton'], ['Lança Óssea', 'sk', 3, 25, 'bone-knife'], ['Couraça de Ossos', 'def', 3, 25, 'skull-shield'], ['Vitalidade', 'hp', 2, 20, 'heart-plus'], ['Essência', 'mpr', 5, 20, 'water-drop'], ['Comando', 'atk', 2, 20, 'raise-skeleton'],
    ['Legião', 'summ', 5, 30, 'skeleton'], ['Rei dos Mortos', 'sk', 4, 30, 'crown'], ['Ossário', 'def', 3, 30, 'skull-crack'], ['Saque Fúnebre', 'mf', 3, 20, 'chest'], ['Necrópole', 'hp', 3, 30, 'death-skull'], ['Grimório', 'xp', 2, 20, 'spell-book']],
  praga: [['Contágio', 'dot', 4, 25, 'biohazard'], ['Miasma', 'aoe', 3, 25, 'poison-gas'], ['Peste', 'sk', 3, 25, 'death-skull'], ['Imunidade', 'def', 2, 20, 'shield'], ['Podridão', 'atk', 2, 20, 'skull-crack'], ['Fluxo Negro', 'mpr', 5, 20, 'water-drop'],
    ['Pandemia', 'dot', 5, 30, 'biohazard'], ['Pestilência', 'aoe', 4, 30, 'poison-gas'], ['Flagelo', 'sk', 4, 30, 'death-skull'], ['Saqueador', 'gold', 3, 20, 'two-coins'], ['Corrupção', 'crit', .5, 30, 'crosshair'], ['Erudito', 'xp', 2, 20, 'spell-book']],
  sangue: [['Hemofagia', 'ls', .5, 25, 'heart-drop'], ['Sangue Quente', 'atk', 3, 25, 'blood'], ['Ritual', 'sk', 3, 25, 'bleeding-heart'], ['Carne Viva', 'hp', 3, 20, 'heart-plus'], ['Sacrifício', 'critDmg', 3, 20, 'scythe'], ['Couro Rubro', 'def', 2, 20, 'shield'],
    ['Lorde Vampiro', 'ls', .5, 30, 'vampire-dracula'], ['Banquete', 'sk', 4, 30, 'heart-drop'], ['Carmesim', 'atk', 3, 30, 'blood'], ['Dívida de Sangue', 'mf', 3, 20, 'chest'], ['Imortal', 'hp', 4, 30, 'ankh'], ['Arcano Sombrio', 'xp', 2, 20, 'spell-book']],
};
/* v45: os 100 milhões de pontos do nível máximo cabem todos nos nódulos menores (7 × 4 mi + 8 × 4 mi + 8 × 5 mi).
   b = quantos pontos contam como antes (multiplicando); dali em diante cada ponto dá o mesmo valor, somado num só total (ver calcStats). */
const WHEEL_MAX = { 1: 4e6, 2: 4e6, 3: 5e6 }, WHEEL_C = {};
function wheelFor(spec) {
  if (WHEEL_C[spec]) return WHEEL_C[spec]; const r2 = SPEC_WHEELS[spec] || [];
  return WHEEL_C[spec] = [...WHEEL_RING1.map(n => ({ ...n, ring: 1 })),
    ...r2.slice(0, 6).map((a, i) => ({ id: spec + '_a' + i, n: a[0], stat: a[1], v: a[2], max: a[3], i: a[4], ring: 2 })), ...WHEEL_SPEED[2].map(n => ({ ...n, ring: 2 })),
    ...r2.slice(6, 12).map((a, i) => ({ id: spec + '_b' + i, n: a[0], stat: a[1], v: a[2], max: a[3], i: a[4], ring: 3 })), ...WHEEL_SPEED[3].map(n => ({ ...n, ring: 3 }))].map(n => ({ ...n, b: n.max, max: WHEEL_MAX[n.ring] }));
}
const WHEEL_CORE = { id: 'core', n: 'Maestria', stat: 'all', v: .05, i: 'star-swirl' };
const RING_REQ = { 2: 15, 3: 45 };
const STAT_NAMES = { hp: 'Vida', atk: 'Ataque', def: 'Defesa', crit: 'Crítico', critDmg: 'Dano crítico', aspd: 'Vel. de ataque', mspd: 'Vel. de movimento', ls: 'Roubo de vida', refl: 'Reflexão', heal: 'Cura', dot: 'Dano contínuo', aoe: 'Dano em área', summ: 'Invocações', mpr: 'Regeneração de recurso', xp: 'Experiência', gold: 'Ouro', mf: 'Sorte (mais itens)', cdr: 'Redução de recarga', sk: 'Habilidades da especialização', all: 'Todos os danos e vida', regen: 'Regeneração de vida', spd: 'Velocidade' };
