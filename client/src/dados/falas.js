import './cidades/enfeites.js'; // ordem de carga
import { CITIES } from '../jogo/mundo/cidades.js';
import { epoca } from '../core/relogio.js';
/* =====================================================================
   FALAS DOS NPCs (v48) — cada um fala como quem trabalha com aquilo.
   dia = o que solta sozinho de dia · noite = na taverna ou de noite
   fala = quando você conversa. Se o ADM escreveu a fala no editor, vale a dele.
   ===================================================================== */
const FALAS = {
  mirela: {
    dia: [
      'Missão nova todo dia. Preguiça velha também.',
      'Trinta anos nesta praça e ninguém nunca me trouxe um banco.',
      'Quem termina a missão ganha prêmio. Quem reclama ganha outra missão.',
    ],
    noite: ['Já contei as missões. Agora vou contar carneirinhos.'],
  },
  noel: {
    dia: [
      'Ho ho… hoje estou sem presente. O Krampus levou até a minha meia!',
      'Alguém viu uma rena? Nariz vermelho, meio metida.',
    ],
    noite: ['Trabalho uma noite por ano e mesmo assim chego cansado.'],
  },
  tobias: {
    dia: [
      'Poção de vida! Funciona melhor antes de morrer.',
      'A azul é mana. A vermelha é vida. A verde é suco, sobrou do almoço.',
      'Não aceito frasco de volta. Já me devolveram com um sapo dentro.',
    ],
    noite: ['Hoje vendi quarenta poções. Trinta foram para o mesmo guerreiro.'],
  },
  lira: {
    dia: [
      'Essa fumaça é normal. A cor é que não é.',
      'Mexe para a direita, nunca para a esquerda. Pergunte para as minhas sobrancelhas.',
      'Traga erva-sangue que eu faço milagre. E poção.',
    ],
    noite: ['Se o meu copo soltar bolha, não bebam!'],
  },
  elandra: {
    dia: [
      'Querido, esse capacete com essa bota? Coragem.',
      'Tenho asa, tenho capa, tenho solução para o seu cabelo.',
      'Matar dragão qualquer um mata. Quero ver matar com estilo.',
    ],
    noite: ['Vim à paisana. Esta é a minha roupa simples.'],
  },
  brasa: {
    dia: [
      'Passa para cá esse ferro torto!',
      'Bati nessa espada o dia todo e ela não reclamou. Já o cliente…',
      'Refinar até +15 é fácil. Difícil é não chorar no +14.',
    ],
    noite: ['Meu braço direito está de folga. O esquerdo segura o copo.'],
  },
  valeria: {
    dia: [
      'Dungeon por aqui! Entre inteiro, por favor.',
      'Quem vai no modo Idle luta até dormindo. Eu queria trabalhar assim.',
      'Esqueceu a poção? Eu vi. Volte e compre.',
    ],
    noite: ['O portal não fecha à noite. Nem eu, pelo visto.'],
  },
  kaia: {
    dia: [
      'Não é gordo, é fofo. E ele entende tudo o que você fala!',
      'Alguém deixou um gato na minha porta. Agora são sete.',
      'O dragãozinho só espirrou. A cortina que era fraca.',
    ],
    noite: ['Deixei os bichos dormindo. Um deles ronca igual ao Brasa.'],
  },
  bruno: {
    dia: [
      'Circulando, circulando… você não, pode ficar.',
      'Doze horas de pé. A bota já virou parte de mim.',
      'Ninguém passa sem eu ver! …Quem passou agora?',
    ],
    noite: ['Escuro assim, até moita tem cara de goblin.'],
    fala: [
      'Está tudo sob controle. O que caiu ali já estava caído quando cheguei.',
      'No modo idle o seu herói luta sozinho. Queria um desses para fazer a minha ronda.',
      'Chefe aparece a cada 10 andares. Se o chão ficar vermelho, saia de cima. Falo por experiência.',
    ],
  },
  gorim: {
    dia: [
      'Armadura no ponto! Cabe até quem jantou bem.',
      'Essa aqui aguentou um orc. O dono, mais ou menos.',
      'Troca só com nota. E sem mordida de lobo.',
    ],
    noite: ['Vou para casa polir a minha careca.'],
  },
  otavio: {
    dia: ['O Gorim vende barato. Eu vendo o que não quebra.', 'Escudo usado, um dono só. Ele não volta para reclamar.'],
    noite: ['Contei as espadas. Está faltando uma. Ninguém se mexa.'],
  },
  nara: {
    dia: ['Ferro fresquinho, saiu da pedra hoje!', 'Pedra pesada é pedra boa. As minhas costas discordam.'],
    noite: ['Vou dormir igual ao meu estoque: como uma pedra.'],
  },
  edrin: {
    dia: [
      'Pergaminho antigo! O café em cima é novo.',
      'Não leia em voz alta dentro da loja. Da última vez choveu sapo.',
      'Procuro meus óculos… estavam no meu rosto? Obrigado.',
    ],
    noite: ['Só mais uma página. Foi o que eu disse há seis horas.'],
  },
  merlo: {
    dia: ['Este pergaminho é raro. Tão raro que eu perdi.', 'Sou mestre, mas pode me chamar de mestre.'],
    noite: ['Silêncio. O livro está quase contando o final.'],
  },
  vesna: {
    dia: ['Esse sofá aguenta três amigos ou um guardião.', 'Casa vazia dá eco. Leve um tapete e resolva.'],
    noite: ['Vou deitar na mercadoria. Controle de qualidade.'],
  },
  petra: {
    dia: ['Flor não morre se você regar. Já expliquei isso ao Bruno três vezes.', 'Vaso bonito segura até casamento.'],
    noite: ['Boa noite, begônias. Boa noite, samambaia. Boa noite, cacto, seu grosso.'],
  },
  bento: {
    dia: ['Picareta boa canta: tim, tim, tim… ai, meu dedo!', 'Já vendi picareta para gente que achou que era cabide.'],
    noite: ['Tem ferro na minha barba. Deve valer alguma coisa.'],
  },
  durga: {
    dia: [
      'Lá embaixo é escuro, frio e perigoso. Eu adoro!',
      'Se ouvir a pedra estalar, corra. Se ouvir o Bento, corra também.',
      'Capacete na cabeça! O último sem capacete agora só fala “cristal”.',
    ],
    noite: ['Passei o dia embaixo da terra. Quem apagou o sol?'],
  },
  rosa: {
    dia: [
      'Poção em caixa sai mais barato e quebra tudo de uma vez.',
      'Leve dez! Você acha que não precisa. Todo mundo acha.',
    ],
    noite: ['No cassino eu só olho. Está bem, joguei uma vez. Duas.'],
  },
  zuri: {
    dia: ['Caixa fechada, preço aberto!', 'A Rosa vende igual? Vende. Mas eu sou mais simpática.'],
    noite: ['Fechando! Quem está dentro da caixa, saia da caixa.'],
  },
  safira: {
    dia: ['Brilhou, é meu. Se você pagar, é seu.', 'Três gemas iguais e eu faço uma melhor. Marido, com três não deu.'],
    noite: ['Escondi as joias. Agora preciso lembrar onde.'],
  },
  marta: {
    dia: [
      'Bolo quente! Quem encostar o dedo paga.',
      'Ninguém vence um chefe de barriga vazia, menino.',
      'Você está magro. Isso não foi pergunta. Coma.',
    ],
    noite: ['A torta sumiu. Tomé, limpe esse bigode e me conte.'],
  },
  amelia: {
    dia: ['Milho da roça! Colhi hoje, briguei com o corvo e ganhei.', 'Queijo fresco. A vaca mandou lembranças.'],
    noite: ['Galinha dorme cedo. Eu devia aprender com ela.'],
  },
  ingrid: {
    dia: [
      'A sopa está quente, a colher está quente, cuidado com tudo.',
      'O segredo é batata. Não tem segredo, é só batata.',
    ],
    noite: ['Sobrou sopa. Sempre sobra sopa. Amanhã tem sopa.'],
  },
  hiro: {
    dia: [
      'Ensopado do dia: não pergunte, prove!',
      'Tirei a mosca. Era tempero, agora falta tempero.',
      'Mesa para quantos? E algum de vocês é orc? Muda a cadeira.',
    ],
    noite: [
      'Entrem, entrem! Só não sentem na cadeira do Brasa.',
      'Mais uma rodada! O Tomé disse que paga. Ele ainda não sabe.',
    ],
  },
  salma: {
    dia: ['Leve duas poções. Uma para a luta, outra para o susto.', 'Sim, tem gosto ruim. É remédio, não é pudim.'],
    noite: ['Balcão limpo. Só não olhe embaixo do balcão.'],
  },
  elsa: {
    dia: ['Poção de inverno: esquenta por dentro, congela a língua.', 'Agite antes de usar. A poção, não você.'],
    noite: ['Congelou o estoque. Agora vendo picolé de mana.', 'Última poção do dia! A de amanhã é a mesma.'],
  },
  orvalho: {
    dia: ['Essa plantinha cura. Aquela mata. São gêmeas.', 'Conversei com as árvores. Elas acham você barulhento.'],
    noite: ['Os cogumelos brilham hoje. Comi um. Agora eu também.'],
  },
  jonas: {
    dia: ['Semente boa brota até em cima de guarda parado.', 'Choveu, eu sorrio. Não choveu, eu carrego balde.'],
    noite: ['O galo grita às cinco. Eu grito às cinco e um.'],
  },
  ventura: {
    dia: ['O moinho roda, a farinha sai e eu espirro.', 'Vento fraco hoje. Vou soprar e já volto.'],
    noite: ['Até o vento foi dormir.'],
  },
  garca: {
    dia: ['A minhoca é fresca. Ela mesma pode confirmar.', 'Silêncio, o peixe está lendo a placa.'],
    noite: ['De noite sai peixe grande. E mosquito maior ainda.'],
  },
  sven: {
    dia: [
      'Fiz um buraco no gelo e meu almoço caiu nele.',
      'Salmão da Aurora só tem aqui. Paciência também só tem aqui.',
    ],
    noite: ['O lago está rangendo. Ou são os meus joelhos.'],
    fala: [
      'Faça um buraco no gelo e espere. O Salmão da Aurora só aparece em Valdória.',
      'Ontem peguei um deste tamanho! …Olhe as minhas mãos, não a minha cara.',
      'O portal ao sul leva às dungeons. Leve casaco e testamento.',
    ],
  },
  nanuk: {
    dia: [
      'Peixe tão fresco que ainda está ofendido.',
      'Quanto mais pesado, melhor eu pago. Tirem a pedra de dentro, eu confiro.',
    ],
    noite: ['Meu cheiro de peixe já entrou primeiro na taverna.'],
  },
  tome: {
    dia: [
      'Shhh… quase… quase… era uma bota.',
      'Pesco neste lago há cinquenta anos. O mesmo peixe me vence todo dia.',
      'Mentira de pescador? Nunca! O peixe tinha doze metros mesmo.',
    ],
    noite: ['Eu estava contando do peixe de catorze metros…', 'Não fui eu que comi a torta. Foi o bigode.'],
    fala: [
      'O lago está cheio. Clique na água perto da margem e segure firme.',
      'De noite mudam os peixes. E de noite a Marta não vê que levei pão para isca.',
    ],
  },
  drago: {
    dia: [
      'Na arena não tem mamãe. Só a minha, que vende pipoca.',
      'Apanhar faz parte! Bater também, seria bom lembrar.',
    ],
    noite: ['Vim beber quieto. Quem vai lutar comigo?'],
  },
  ulf: {
    dia: ['Lutar no gelo é igual a dançar, só que dói.', 'Escorregou? Conta como esquiva!'],
    noite: ['A arena está vazia. Vou lutar com o boneco de neve.', 'A arena está vazia. Até o eco foi embora.'],
  },
  bjorn: {
    dia: [
      'No meu tempo a neve era mais fria.',
      'Já contei da vez que enfrentei um dragão? Já? Vou contar de novo.',
      'Eu não cochilei. Estava lembrando de olhos fechados.',
    ],
    noite: ['Lendas são melhores à noite. Assim ninguém vê que estou inventando.'],
  },
  frida: {
    dia: [
      'Todo pet guarda outra forma. O seu guarda três e um biscoito.',
      'Senta! …O pet, não você. Mas obrigada por ser educado.',
    ],
    noite: ['Ele só evolui se comer bem. Eu também.'],
  },
  helga: {
    dia: ['Forja no gelo é assim: metade do dia derreto, metade congelo.', 'O Brasa bate forte. Eu bato certo.'],
    noite: ['Só vou esfriar esta espada e a minha cabeça.'],
  },
  bardo: {
    dia: [
      '♪ O herói caiu no poço… ♪ Baseado em fatos reais. Foi ontem.',
      '♪ Lá vem o guerreiro, sem elmo e sem dinheiro… ♪',
      'Quem me der uma moeda, eu toco. Quem me der duas, eu paro.',
      '♪ Ô Lia, ô Lia, conta essa fofoca que eu faço a melodia… ♪',
    ],
    noite: [
      '♪ Boa noite, taverna, segura a minha perna… ♪',
      'Alguém tem corda de alaúde? A minha virou varal da Marta.',
    ],
    fala: [
      'Fiz uma canção sobre o Rei Aldemar. Ele pediu para eu parar. Virou o refrão.',
      'Vida de artista é assim: ontem me jogaram tomate. Hoje jantei salada!',
      'Quer uma música sobre você? Me conte uma vitória. Não tem? Então faço uma comédia.',
    ],
  },
  samir: {
    dia: [
      'Vim do deserto. Alguém pode me explicar essa areia gelada?',
      'Meu camelo olhou para a neve e voltou sozinho.',
    ],
    noite: [
      'No deserto também faz frio à noite. Mas lá ele pede licença.',
      'Este céu tem menos estrelas que o meu. Eu contei.',
    ],
    fala: [
      'Vim de longe. Em Porto Coral o rei já foi pirata. Contei os meus anéis duas vezes.',
      'Troquei um tapete voador por este casaco. Melhor negócio da minha vida.',
    ],
  },
  davi: {
    dia: [
      'Eu sou um cavaleiro! Pocotó, pocotó!',
      'Aposto que chego na fonte antes de você! …Já ganhei!',
      'Minha espada é de pau, mas a minha coragem é de verdade!',
    ],
    noite: ['Só mais cinco minutinhos, mãe!'],
    fala: [
      'Um dia eu vou ser nível 10 mil! Hoje eu sou nível 7. Anos.',
      'Eu vi o Rei! Ele acenou. Ou estava espantando uma mosca.',
      'Se você passar a mão no cachorro, às vezes ele traz presente. Eu ganhei um osso!',
    ],
  },
  ciro: {
    dia: ['Meus vizinhos são ótimos. Nunca fazem barulho.', 'Vaga tem. Mas não tenha pressa.'],
    noite: ['Se alguém bater aí embaixo, eu não estou.'],
    fala: [
      'Aqui todo mundo é silencioso. Só o do canto que ronca, e isso me preocupa.',
      'De noite os vagalumes aparecem. São vagalumes. Eu decidi que são.',
      'As ruínas são mais velhas que a cidade. A minha pá também.',
    ],
  },
  jard_nevalia: {
    dia: ['Eu plantei tulipas. Nasceu neve.', 'Quem pisou no canteiro? Tem pegada 44!'],
    noite: ['Boa noite, flores. Não cresçam sem mim.'],
    fala: [
      'Jardineiro na neve, sim. A vaga dizia “desafio”.',
      'O rei passeia aqui de manhã. Finge que entende de rosa e eu finjo que acredito.',
    ],
  },
  jard_aurora: {
    dia: ['Se pisar na grama, ela pisa de volta. Tenha medo.', 'Podei um arbusto em forma de leão. Ficou um pato.'],
    noite: ['O regador também merece descanso.'],
    fala: [
      'O rei passeia aqui ao amanhecer e cumprimenta as rosas pelo nome. Errado.',
      'Planto tudo isto com as minhas mãos. A lombar manda lembranças.',
    ],
  },
  jard_porto: {
    dia: ['Planta na areia? Só coqueiro e teimosia.', 'Caiu um coco. Não foi em mim. Hoje.'],
    noite: ['A maré levou o meu regador outra vez.'],
    fala: [
      'O rei pediu um jardim com vista para o mar. O mar já levou dois.',
      'Coqueiro é igual ao rei: alto, e de vez em quando derruba alguma coisa em alguém.',
    ],
  },
  lars: {
    dia: [
      'Corto lenha, rasgo camisa, corto lenha…',
      'A árvore caiu para o lado errado. Agora a cabana tem janela nova.',
    ],
    noite: ['Fogueira acesa, lenhador feliz.'],
    fala: [
      'O castelo gasta uma floresta por inverno. Brincadeira. Quase.',
      'Este machado era do meu avô. Já troquei o cabo três vezes e a lâmina duas.',
    ],
  },
  yuki: {
    dia: ['Casaco de pele! O dono anterior não precisa mais.', 'Quem treme economiza no casaco e gasta em poção.'],
    noite: ['Vou dormir dentro do estoque. É o lugar mais quente daqui.'],
  },
  tarn: {
    dia: ['Shh… rastro de lobo. Ou do cachorro do vizinho.', 'Uma flecha, um alvo. Na terceira eu acerto.'],
    noite: ['Escutaram? Eu também não. É isso que assusta.'],
    fala: [
      'Segui um rastro enorme até as ruínas. Voltei correndo, e mais rápido.',
      'Aquelas ossadas são de dragão. Dos grandes. O osso eu trouxe, o cachorro que levou.',
    ],
  },
  nix: {
    dia: ['O mestre mandou eu varrer as sombras. Todas elas.', 'Fiz um feitiço de invisibilidade. Perdi a minha meia.'],
    noite: ['Esta é a nossa hora! …Estou com sono.'],
    fala: [
      'O mestre ensina cada habilidade quando você tem nível e ouro. Eu paguei com faxina.',
      'Peça para ver a habilidade antes de pagar. Ele mostra no fantoche. Coitado do fantoche.',
      'A última habilidade só vem para quem vence o Guardião das Ruínas. Eu só venci a escada.',
    ],
  },
  eco: {
    dia: ['Aldor… dor… dor…', 'Eu disse oi… oi… oi…'],
    noite: ['Quem está aí?… aí… aí…'],
    fala: [
      'Eu… entrei naquele portal… uma vez… devia ter lido a placa… placa…',
      'Há uma passagem… entre a masmorra do rei… e este lugar… cuidado com a cabeça… eça…',
    ],
  },
  cap_aurora: {
    dia: ['Postura! Você parece uma mochila mal arrumada.'],
    fala: [
      'O inimigo não avisa quando vem. A minha sogra também não.',
      'Bata nos fantoches à vontade. Eles assinaram um termo.',
      'A porta do castelo está aberta. Limpe o pé, o tapete é mais caro que nós dois.',
    ],
  },
  cap_nevalia: {
    dia: ['Aqui se treina no frio. Quem treme conta como abdominal.', 'Mais dez voltas! O lago não vai fugir.'],
    fala: [
      'O inimigo não avisa quando vem. Por isso eu grito o tempo todo.',
      'Os fantoches aguentam qualquer golpe. O meu soldado novo, não.',
      'O rei recebe quem tem coragem. E quem fecha a porta, que está frio!',
    ],
  },
  cap_porto: {
    dia: ['Soldado de porto nada, luta e reclama do sal.'],
    fala: [
      'O inimigo vem pelo mar. Ou pela porta dos fundos, que ninguém tranca.',
      'Bata nos fantoches. Se sair areia, é normal.',
      'O rei está no trono, se não estiver no mar. Se não achar, siga a cantoria.',
    ],
  },
  marina: {
    dia: ['Já naveguei com uma perna de pau. Era emprestada.', 'Maré boa, vento bom, tripulação… temos maré boa.'],
    noite: ['O mar à noite fala. Hoje ele está fofocando.'],
  },
  lucio: {
    dia: ['Olha o peixe! Fresco, bonito e mais calmo que o dono!', 'Peso honesto! O dedo na balança é carinho.'],
    noite: ['O gato levou o robalo. De novo. Já virou sócio.'],
  },
  perola: {
    dia: ['Isca viva! Viva mesmo, segure o balde!', 'Vara boa não faz milagre. A minha quase faz.'],
    noite: ['Guardei as minhocas. Uma fugiu. Boa noite a todos.'],
  },
  nina: {
    dia: ['Peixe frito! Crocante por fora, segredo por dentro.', 'Tem espinha, sim. É peixe, meu bem, não é nuvem.'],
    noite: ['A panela está de molho. Eu também queria.'],
  },
  faroleiro: {
    dia: ['Subi os 212 degraus e esqueci o óleo.', 'O farol só gira. Quem trabalha sou eu.'],
    noite: ['A luz passa, volta, passa, volta… e eu ainda não dormi.'],
    fala: [
      'Um peixe dourado nada perto do píer do meio nas noites sem lua. Ele me deve dinheiro.',
      'Os lendários só aparecem para quem tem a vara certa e muita paciência. Eu tinha a vara.',
      'De noite os peixes são outros. As gaivotas são as mesmas, infelizmente.',
    ],
  },
  tonho: {
    dia: ['Terra firme balança demais. Prefiro barco.'],
    noite: ['Já disse que não vi sereia. Era o Zé Remo de peruca.'],
    fala: [
      'Dei a volta no mundo. Enjoei. Literalmente.',
      'O Rei Corálio era meu capitão. Ele me deve três rações e um papagaio.',
    ],
  },
  papagaio: {
    dia: ['Tesouro? Que tesouro? Quem falou em tesouro?!'],
    noite: ['X marca o lugar… de onde não tem nada, claro!'],
    fala: [
      'Tesouro? Não tem tesouro nenhum aqui. Principalmente embaixo daquela pedra.',
      'A caverna atrás da masmorra do palácio? Nunca ouvi falar! E vire à esquerda.',
    ],
  },
  luz: {
    dia: ['Lustrei o farol. Agora ele cega até gaivota.'],
    noite: ['Boa noite, barquinhos. Devagar na pedra!'],
    fala: [
      'O farol guia os barcos. As pessoas eu guio no grito.',
      'Em noite de neblina eu canto com o sino. Os marinheiros dizem que preferem o sino.',
    ],
  },
  canela: { dia: ['Arde? Um pouquinho. Respire pela boca.'] },
  jade: { dia: ['Arpão, sabre e âncora de bolso. A âncora sai pouco.'] },
  cravo: { dia: ['Suprimento para a viagem! Remédio para enjoo sai em dobro.'] },
  gema: { dia: ['Esta pérola estava dentro da ostra. A ostra não gostou.'] },
  iara: { dia: ['Tapete que não encolhe com maresia. A maré que encolhe.'] },
  sol: { dia: ['Peixe na brasa! O fogo está bom, a brasa está ótima, sente aí.'] },
  gancho: { dia: ['Perdi a mão numa luta. Achei outra mais afiada.'] },
};
const FALA_GUARDA = {
  aurora: [
    'O Rei Aldemar está no trono. Ajeitando a coroa, que é grande.',
    'Sem correr no salão! O último escorregou até a cozinha.',
    'Coceira no nariz e eu sem poder mexer. Fale rápido.',
  ],
  nevalia: [
    'O Rei Hrodgar está perto da lareira. Se a lareira andasse, ele iria junto.',
    'Bata a neve das botas. Ele repara. Ele sempre repara.',
    'Meu bigode congelou às oito. Se eu não rir, é por isso.',
  ],
  porto: [
    'O Rei Corálio está no trono, se não estiver no mar.',
    'Tire a areia das botas. Já varremos três praias hoje.',
    'Daqui de cima dá para ver o farol. E o Tonho enjoando.',
  ],
};
/* quem passeia pela rua */
const FALA_POVO = [
  'Vim comprar pão e já gastei tudo em poção.',
  'Se a Dona Lia perguntar, você não me viu.',
  'Esse portal faz um barulho… ou é o meu estômago?',
  'Minha vizinha comprou asas. Agora ninguém aguenta.',
  'O Mestre Hiro jura que aquilo é frango.',
  'Passei no castelo. O rei perguntou se eu tinha hora marcada.',
  'Estou andando de um lado para o outro para parecer ocupado.',
  'Você também ouviu que o Tomé pescou uma bota?',
  'Bonita a sua armadura! Aluga?',
  'Meu filho quer ser mago. Já queimou duas cortinas.',
];
const FALA_VAI = [
    'Fechou! Quem não comprou, compra amanhã.',
    'Partiu taverna!',
    'Hiro, separa a minha cadeira!',
    'Chega por hoje, as minhas costas pediram demissão.',
  ],
  FALA_VOLTA = [
    'Bom dia! Estou aberto, os olhos ainda não.',
    'Quem deixou eu ficar até tarde ontem?',
    'Café primeiro. Cliente depois.',
  ],
  FALA_TAV = [
    'Quem comeu o meu pão de queijo?',
    'Aposto dez moedas que o Brasa dorme sentado.',
    'Mais ensopado! E desta vez com carne.',
    'Eu só ia tomar um. Isso foi ontem.',
    'Conta aquela do goblin de novo!',
    'O bardo parou. Ninguém fala nada, aproveitem.',
  ];
/* ninguém reclama de neve no verão, nem espera vaga-lume no inverno: tira da lista o que não é da época */
const DE_FRIO = /neve|gelo|gelad|congel|inverno|no frio|faz frio|está frio|O frio|mais fria|casaco/i,
  DE_CALOR = /vagalume|vaga-lume/i;
function daEpoca(L) {
  if (!L || !L.length || !epoca()) return L;
  const fora = epoca() === 'inverno' ? DE_CALOR : DE_FRIO,
    Q = L.filter(t => !fora.test(t));
  return Q.length === L.length ? L : Q;
}
/* põe as falas novas nos NPCs que o ADM não editou */
function poeFalas(d) {
  const o = CITIES[d.id],
    orig = new Map(((o && o.npcs) || []).map(n => [n.id, JSON.stringify(n.fala || null)]));
  for (const id in CITIES)
    for (const n of CITIES[id].npcs || []) if (!orig.has(n.id)) orig.set(n.id, JSON.stringify(n.fala || null));
  for (const n of d.npcs || []) {
    if (FALAS[n.id]) delete n.bolhas;
    const F = n.id.startsWith('gua_') ? { fala: FALA_GUARDA[d.id] } : FALAS[n.id];
    if (!F || !F.fala || !F.fala.length) continue;
    if (n.fala && orig.has(n.id) && orig.get(n.id) !== JSON.stringify(n.fala)) continue;
    n.fala = F.fala;
    if (!n.fn) {
      if (!['bruno', 'tome'].includes(n.id)) n.fn = 'fala';
    }
  }
}

export { poeFalas, daEpoca, FALA_POVO, FALA_TAV, FALAS, FALA_VOLTA, FALA_VAI };
