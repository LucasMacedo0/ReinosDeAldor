import '../horta.js'; // ordem de carga
/* =====================================================================
   FOCO DAS ESPECIALIZAÇÕES (v72) — o que cada uma é e para que serve
   f = foco principal · t = quem é · n = notas de 1 a 5 (ataque, defesa,
   cura, área) · bom = melhor uso · cuidado = ponto fraco
   ===================================================================== */
const FOCO_C = {
  Ataque: '#ff6a5a',
  Defesa: '#7fb4ff',
  Cura: '#6ae09a',
  Área: '#ffb24a',
  Veneno: '#a8e04a',
  Invocação: '#c08aff',
  Controle: '#6ad8f0',
  Velocidade: '#8affd8',
  Sombras: '#a070e0',
};
const FOCO = {
  furia: {
    f: 'Ataque',
    t: 'Usa uma espada pesada. Defende pouco, mas o dano crítico é enorme.',
    n: [5, 2, 1, 3],
    bom: 'Derrubar chefes e um alvo por vez.',
    cuidado: 'Apanha bastante: precisa de poção.',
  },
  armas: {
    f: 'Ataque',
    t: 'Abre feridas que sangram e finaliza quem está com pouca vida.',
    n: [4, 3, 1, 2],
    bom: 'Duelos e alvos com muita vida.',
    cuidado: 'O dano demora um pouco para aparecer.',
  },
  gladiador: {
    f: 'Área',
    t: 'Lutador de arena que gira no meio da multidão e recupera vida batendo.',
    n: [4, 3, 2, 5],
    bom: 'Limpar salas cheias nas dungeons.',
    cuidado: 'Rende menos contra um alvo só.',
  },
  fogo: {
    f: 'Ataque',
    t: 'Queima tudo de longe. Os golpes deixam fogo no alvo, que continua perdendo vida.',
    n: [5, 1, 1, 4],
    bom: 'Dano alto à distância.',
    cuidado: 'Frágil: não deixe chegarem perto.',
  },
  gelo: {
    f: 'Controle',
    t: 'Congela, prende e deixa todos lentos. Bate menos que os outros magos, mas quase ninguém encosta nele.',
    n: [3, 3, 1, 4],
    bom: 'Segurar grupos e lutar com calma.',
    cuidado: 'Mata mais devagar.',
  },
  arcano: {
    f: 'Ataque',
    t: 'Quase nunca fica sem mana. Usa uma magia atrás da outra, com muito crítico.',
    n: [5, 1, 1, 3],
    bom: 'Lutas longas sem parar de atacar.',
    cuidado: 'Pouca defesa.',
  },
  precisao: {
    f: 'Ataque',
    t: 'Ataca um alvo por vez, de muito longe, com muito crítico.',
    n: [5, 1, 1, 2],
    bom: 'Chefes e alvos isolados.',
    cuidado: 'Sofre quando é cercada.',
  },
  tempestade: {
    f: 'Área',
    t: 'Rajadas e chuvas de flechas com vento e raio. Atira muito rápido e acerta todo mundo.',
    n: [4, 1, 1, 5],
    bom: 'Muitos inimigos ao mesmo tempo.',
    cuidado: 'Cada flecha sozinha bate menos.',
  },
  selvagem: {
    f: 'Ataque',
    t: 'Rouba vida, prende o alvo na sombra e finaliza quando ele está fraco.',
    n: [4, 2, 3, 3],
    bom: 'Duelos e caçar sozinha, sem depender de cura.',
    cuidado: 'Bate menos que a Precisão em alvos com a vida cheia.',
  },
  bastiao: {
    f: 'Defesa',
    t: 'Tem escudos e muita vida. Segura o chefe enquanto o grupo ataca.',
    n: [2, 5, 2, 3],
    bom: 'Proteger o grupo e aguentar chefes.',
    cuidado: 'Demora para derrubar o alvo.',
  },
  vinganca: {
    f: 'Ataque',
    t: 'Devolve parte de cada golpe para quem bateu. Quanto mais inimigos atacam, mais dano ele causa.',
    n: [4, 4, 1, 3],
    bom: 'Enfrentar muitos de uma vez e duelos.',
    cuidado: 'Rende menos contra quem quase não ataca.',
  },
  juramento: {
    f: 'Cura',
    t: 'Defende bem e cura a si e ao grupo.',
    n: [3, 4, 4, 3],
    bom: 'Grupos pequenos sem sacerdotisa.',
    cuidado: 'Não é o melhor em nada sozinho.',
  },
  luz: {
    f: 'Cura',
    t: 'Tem as maiores curas do jogo e também ataca com luz.',
    n: [3, 3, 5, 3],
    bom: 'Manter o grupo vivo em raides.',
    cuidado: 'Sozinha, mata mais devagar.',
  },
  natureza: {
    f: 'Cura',
    t: 'Cura aos poucos, sem parar, e prende os inimigos com raízes e espinhos que machucam com o tempo.',
    n: [3, 3, 4, 3],
    bom: 'Lutas longas e regeneração do grupo.',
    cuidado: 'Não cura muito de uma vez só.',
  },
  lua: {
    f: 'Ataque',
    t: 'A especialização de ataque da classe. Muito crítico e uma cura para emergência.',
    n: [4, 2, 2, 4],
    bom: 'Quem quer a classe para causar dano.',
    cuidado: 'Cura bem menos que Luz e Natureza.',
  },
  ossos: {
    f: 'Invocação',
    t: 'Levanta um exército de esqueletos que luta por ele e fica na frente.',
    n: [4, 3, 1, 3],
    bom: 'Lutar sozinho com ajuda ao lado.',
    cuidado: 'Sem os esqueletos, perde muita força.',
  },
  praga: {
    f: 'Veneno',
    t: 'Espalha doença. Os alvos perdem vida sem parar enquanto ele se afasta.',
    n: [4, 2, 1, 5],
    bom: 'Grupos grandes e chefes com muita vida.',
    cuidado: 'O dano leva alguns segundos para somar.',
  },
  sangue: {
    f: 'Ataque',
    t: 'Gasta a própria vida para atacar e rouba a dos inimigos. Bate mais forte quando está ferido.',
    n: [4, 3, 3, 3],
    bom: 'Sobreviver roubando vida.',
    cuidado: 'Errar a hora pode matar você.',
  },
  punho: {
    f: 'Ataque',
    t: 'Socos pesados que quebram armadura, um depois do outro, bem de perto.',
    n: [5, 3, 1, 3],
    bom: 'Dano muito alto corpo a corpo.',
    cuidado: 'Precisa ficar colado no alvo.',
  },
  vento: {
    f: 'Velocidade',
    t: 'O mais rápido do jogo. Bate muitas vezes por segundo e sai de perto com facilidade.',
    n: [4, 2, 1, 3],
    bom: 'Duelos e quem gosta de movimento.',
    cuidado: 'Cada golpe é leve.',
  },
  harmonia: {
    f: 'Cura',
    t: 'Tem cura, escudo e ataque. Funciona bem sozinho ou em grupo.',
    n: [3, 4, 4, 3],
    bom: 'Jogar sozinho com segurança ou ajudar o grupo.',
    cuidado: 'Não brilha só no ataque.',
  },
  elemental: {
    f: 'Área',
    t: 'Usa fogo, gelo, terra e raio e chama elementais.',
    n: [4, 2, 1, 5],
    bom: 'Situações variadas e muitos inimigos.',
    cuidado: 'Pouca defesa.',
  },
  draconico: {
    f: 'Ataque',
    t: 'Ataca com garras e sopro de fogo e chama dragões.',
    n: [5, 2, 1, 4],
    bom: 'Dano alto com queimadura.',
    cuidado: 'Recargas mais longas.',
  },
  espectral: {
    f: 'Invocação',
    t: 'Chama fantasmas que atacam o alvo e devolvem vida para você.',
    n: [4, 2, 3, 3],
    bom: 'Lutar sozinho com fantasmas e roubo de vida.',
    cuidado: 'Depende dos espíritos por perto.',
  },
};
/* cartão do foco: usado na criação, na roda e na troca de especialização */
function focoHtml(id) {
  const q = FOCO[id];
  if (!q) return '';
  return `<div class="foco" style="--fc:${FOCO_C[q.f] || '#ffd166'}"><div class="foH"><em>Foco: ${q.f}</em><p>${q.t}</p></div><dl>${['Ataque', 'Defesa', 'Cura', 'Área'].map((n, i) => `<div><dt>${n}</dt><dd aria-label="${q.n[i]} de 5">${'<i class="on"></i>'.repeat(q.n[i])}${'<i></i>'.repeat(5 - q.n[i])}</dd></div>`).join('')}</dl><p class="foB"><b>Bom para:</b> ${q.bom}</p><p class="foB"><b>Cuidado:</b> ${q.cuidado}</p></div>`;
}
const focoSelo = id => {
  const q = FOCO[id];
  return q ? `<em class="foS" style="--fc:${FOCO_C[q.f]}">${q.f}</em>` : '';
};

export { focoHtml, focoSelo };
