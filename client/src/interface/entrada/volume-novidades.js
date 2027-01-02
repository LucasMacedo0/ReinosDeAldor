import '../hud/barra-zoom-atualizacao.js'; // ordem de carga
import { $, esc, clamp } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { RUN, P } from '../../core/estado.js';
import { audioScene, saveCfg, musicVolume, CFG, sfx } from '../../motor/audio.js';
import { SCREEN, uiCloseAll, openWin, $set_show, show } from '../base.js';
import { $set_openMenu, openMenu } from '../janelas/menu.js';
import { OL } from '../../rede/online.js';
import { menuTab } from '../janelas/janelas.js';
/* =====================================================================
   v66 — VOLUME (tela de entrada e menu) E NOVIDADES
   O volume começa em 20%. Fica salvo neste aparelho (CFG).
   Para anunciar uma versão nova: acrescente no começo de NOVIDADES.
   ===================================================================== */
const volPct = v => Math.round(v * 100);
function volMuda(k, v) {
  CFG[k] = clamp(v, 0, 1);
  if (k === 'music' && v > 0 && CFG.mute) CFG.mute = false;
  if (k === 'music') musicVolume();
  saveCfg();
  volPinta();
}
function volPinta() {
  document.querySelectorAll('input[data-vol]').forEach(i => {
    const v = volPct(CFG[i.dataset.vol]);
    if (document.activeElement !== i || +i.value !== v) i.value = v;
    i.style.setProperty('--p', v + '%');
    const o = i.parentNode.querySelector('output');
    if (o) o.textContent = CFG.mute ? 'mudo' : v + '%';
  });
  const b = $('volB');
  if (b) {
    b.textContent = CFG.mute || !CFG.music ? '🔇' : '🔊';
    b.setAttribute('aria-label', CFG.mute ? 'Ligar o som' : 'Desligar o som');
    b.title = CFG.mute ? 'Ligar o som' : 'Desligar o som';
  }
}
const volLinha = (k, n) =>
  `<label class="volL"><span>${n}</span><input type="range" min="0" max="100" step="1" data-vol="${k}" value="${volPct(CFG[k])}" aria-label="${n}"><output>${volPct(CFG[k])}%</output></label>`;
function volLiga(b) {
  b.querySelectorAll('input[data-vol]').forEach(i => {
    i.oninput = () => volMuda(i.dataset.vol, i.value / 100);
    i.onchange = () => {
      if (i.dataset.vol === 'sfx') sfx('coins');
    };
  });
  volPinta();
}
/* caixinha no canto das telas de entrada, personagens e criação */
{
  const d = document.createElement('div');
  d.id = 'volT';
  d.className = 'frame';
  d.innerHTML = `<button id="volB" type="button"></button>${volLinha('music', 'Música')}`;
  ($('view') || document.body).append(d);
  $('volB').onclick = () => {
    CFG.mute = !CFG.mute;
    musicVolume();
    saveCfg();
    volPinta();
  };
  volLiga(d);
  const show0 = show;
  $set_show(function (s) {
    show0(s);
    d.hidden = !['login', 'chars', 'create'].includes(s);
  });
}
{
  const m0 = openMenu;
  $set_openMenu(function (t) {
    m0(t);
    if (menuTab !== 'som') return;
    const c = document.querySelector('#winB .ncorpo');
    if (!c) return;
    c.insertAdjacentHTML('afterbegin', `<h4>Volume</h4>${volLinha('music', 'Música')}${volLinha('sfx', 'Efeitos')}`);
    volLiga(c);
    c.insertAdjacentHTML(
      'beforeend',
      '<div class="acts"><button class="sbtn" id="oNov">Ver as novidades</button></div>',
    );
    c.querySelector('#oNov').onclick = () => openNovidades();
  });
}
setInterval(() => {
  if (typeof SCREEN !== 'undefined' && SCREEN === 'game') audioScene();
}, 1500); // duelo, evento e volta para a cidade trocam a música sozinhos

/* ---------- novidades ---------- */
const NOVIDADES = [
  [
    199,
    'Experiência da invasão',
    [
      'A experiência dos monstros da invasão volta a ficar com você. Desde ontem à noite ela aparecia na tela e sumia no fim.',
    ],
  ],
  [
    198,
    'Nenhum prêmio se perde',
    [
      'Lutou contra o chefe da cidade ou na invasão e a internet caiu bem no final? O prêmio chega quando você voltar.',
      'Item de missão, da história, do prêmio do dia e do rei não some mais se o servidor demorar para responder.',
      'Se o jogo for atualizado no meio de uma invasão, ela recomeça. Antes os monstros ficavam parados na praça.',
    ],
  ],
  [
    197,
    'Internet ruim não atrapalha mais',
    [
      'Se a internet piscar na hora de carregar, o jogo tenta de novo sozinho. Antes a dungeon parava de abrir, ou monstros, asas e sons sumiam até recarregar a página.',
      'O seu grupo não se desfaz mais quando o jogo é atualizado.',
      'Atualização no meio do evento da hora não tira mais os seus pontos.',
      'Quando o servidor corrige algum valor, o que você ganhou naquele instante não se perde.',
    ],
  ],
  [
    196,
    'Mais correções',
    [
      'Torre Infinita: o andar vencido agora é confirmado pelo servidor.',
      'Guilda: a experiência vem só dos monstros que caíram de verdade.',
      'Batalha 5×5: ninguém sai da base antes do sinal.',
      'Fechar o jogo no meio de um duelo balanceado não deixa mais a força diferente quando você volta.',
    ],
  ],
  [
    195,
    'Gemas e pets no valor certo',
    [
      'Gemas de raid, quests, chefes da cidade, guilda e códigos agora entram com o valor do seu nível: em nível alto, nenhuma se perde na hora de guardar ou vender.',
      'Corrigido: em nível alto, comprar várias peças de uma vez na loja podia devolver parte da compra.',
      'Forja de Gemas, engastes e a evolução do pet no nível 1.000 passam a ser conferidos pelo servidor.',
      'Item que já foi vendido, desmontado ou gasto não pode mais ser usado na forja.',
    ],
  ],
  [
    194,
    'Trocas mais justas',
    [
      'Restaurar uma cópia antiga não desfaz mais a forja: o item continua com a melhoria e o Lendário que virou Mítico volta como Mítico.',
      'Ao restaurar uma cópia, as peças Épicas ou melhores que você ganhou depois dela ficam com você. O que foi gasto na forja e nas lojas continua gasto.',
      'Lojas, baú do pet, fusão, horta e baús escondidos agora são conferidos um a um pelo servidor.',
    ],
  ],
  [
    193,
    'Sua conta mais segura',
    [
      'Menu → Conta → Segurança: agora dá para trocar a senha e sair de todos os outros aparelhos de uma vez.',
      'Quem erra a sua senha de propósito não consegue mais deixar você do lado de fora.',
      'Senhas fáceis de adivinhar, como 12345678, não são mais aceitas em contas novas.',
      'Minério ganho em código, quest e loja da guilda entra inteiro também nos níveis altos.',
      'Correções de segurança na forja, no refino e nas dungeons.',
    ],
  ],
  [
    192,
    'Jogo mais justo',
    [
      'O reino ganhou um anti-cheat. Quem mexe no jogo para ter ouro, nível ou item que não ganhou sai dos ranks, e o PvP dele não vale pontos.',
      'O ouro do porão, dos bichos da fazenda, do carinho nos bichos, da pesca e da arena agora é calculado pelo servidor e entra sempre inteiro.',
    ],
  ],
  [
    191,
    'Prêmios garantidos',
    [
      'Missões do dia e da semana, prêmio de entrada e missão do rei agora entram sempre inteiros, mesmo recebidos todos de uma vez.',
      'O servidor passou a calcular os bônus de experiência, ouro e sorte de cada um. Poção, casa, guilda e equipamento continuam valendo igual.',
      'Correções de segurança na loja da guilda e no chefe da cidade.',
    ],
  ],
  [
    190,
    'Prêmios que não chegavam',
    [
      'O equipamento do chefe da cidade, o Épico e o Lendário da loja da guilda e a peça do rei voltaram a chegar na mochila. A compra da guilda desta semana e a peça do rei que ficaram para trás chegam sozinhas.',
      'Um prêmio parado segurava os outros. As entregas presas foram soltas.',
      'As gemas grandes da raide, da guilda e do chefe da cidade vêm todas grandes, mesmo ganhando várias no mesmo dia.',
    ],
  ],
  [
    189,
    'Livro de monstros e missões',
    [
      'Corrigido: lutar na Torre dava pequenos trancos e apagava monstros do Livro. Agora eles também contam como derrotados.',
      'Corrigido: quem subia de nível rápido podia perder parte do ouro das missões da semana.',
    ],
  ],
  [188, 'Arena', ['Corrigido: sair da arena com um tiro ainda no ar fazia o jogo tropeçar num erro.']],
  [
    187,
    'Ganhos conferidos',
    [
      'A experiência da invasão agora entra na conta do servidor.',
      'O ganho com o jogo fechado passa a valer pelo ritmo da dungeon em que o herói ficou, sem ser cortado.',
      'Se o jogo for atualizado enquanto você luta, o que você acabou de ganhar não se perde.',
    ],
  ],
  [
    186,
    'Viagem mais rápida',
    [
      'Cidades e estradas abrem mais rápido, principalmente no celular e em lugares onde você já esteve.',
      'O chão e as imagens guardados no aparelho continuam valendo depois de uma atualização. Só o que mudou é baixado de novo.',
      'Parado na cidade, o jogo já adianta as imagens das dungeons do seu nível.',
    ],
  ],
  [
    185,
    'Chefes e temporada no servidor',
    [
      'O chefe de dungeon e o monstro de elite agora são conferidos pelo servidor. Para quem joga normalmente nada muda.',
      'As missões da temporada contam o que o servidor pagou: baú, peixe, minério, acampamento, portal, monstros e chefes.',
      'Em grupo, o elite derrotado conta na missão da temporada de todos que estão na dungeon.',
      'Corrigido: a colheita da horta podia se perder se a internet caísse na hora.',
    ],
  ],
  [
    184,
    'Ofícios conferidos',
    [
      'Mineração, coleta, pesca, baús e acampamentos passam pela mesma conferência dos monstros. Para quem joga normalmente nada muda.',
      'Quem já tem a melhor picareta e a mineração alta não perde mais golpes por minerar rápido.',
    ],
  ],
  [
    183,
    'Prêmios mais justos',
    [
      'Experiência, ouro e itens passam por uma conferência mais firme no servidor. Para quem joga normalmente nada muda.',
      'Quem é levado por um amigo a uma dungeon acima do próprio nível ganha como em um lugar do nível dele.',
    ],
  ],
  [
    182,
    'Jogo mais leve',
    [
      'Mais quadros por segundo nas lutas, com o mesmo desenho: cada computador e celular agora usa o caminho mais rápido para ele.',
      'O reflexo no piso de quem usa arma refinada não vira mais um clarão branco embaixo do herói.',
      'Quem lutava num lugar forte demais para o seu nível sentia trancos a cada monstro derrotado. Não acontece mais.',
    ],
  ],
  [
    181,
    'Prêmios dados pelo servidor',
    [
      'Experiência, ouro, itens, gemas e peças de pet de cada monstro agora são calculados pelo servidor. Os valores e as chances são os mesmos.',
      'Mineração, coleta, horta, pesca, porão e baús também.',
      'Colheita ou baú aberto na hora em que a internet cai não se perde: chega quando a conexão volta.',
    ],
  ],
  [
    180,
    'Itens feitos pelo servidor',
    [
      'Todo equipamento e toda peça de pet agora nascem no servidor: o que cai, o que você compra, forja, ganha em missão ou presente.',
      'Refinar, encantar, evoluir e a Forja Mítica também. Se a internet cair no meio, o pedido não é cobrado duas vezes.',
      'Prêmio que chega durante uma queda fica guardado e entra na mochila quando a conexão volta.',
    ],
  ],
  [
    179,
    'Lutas e quests corrigidas',
    [
      'O herói não fica mais preso entre dois monstros na diagonal: ele passa pelo vão.',
      'Quests, raides e 5×5: voltar da queda, da internet ou de um recomeço agora põe você no lugar certo, com a vida certa.',
      'Golpes de fugir (luz, cone e anel) dão o tempo certo para sair andando, em todos os chefes.',
      'Lua Partida: os saltos funcionam clicando do outro lado, e dá para terminar a quest.',
      'Dungeon em grupo: o golpe especial do chefe agora vale para todos, e todo mundo vê a marca no chão.',
      'Monstros, pets, invocações e companheiros dão a volta nas paredes em vez de empacar.',
      'Dezenas de textos arrumados em itens, receitas, prêmios e avisos.',
    ],
  ],
  [
    178,
    'Luz nova no mundo todo',
    [
      'Piso liso agora reflete você, os monstros, o chefe e as colunas: mármore, gelo, vidro e convés molhado.',
      'Raios de luz nas quests, raides e na Torre, cada lugar com a sua cor. Nas noites de céu limpo tem luar entre as árvores.',
      'Lava, cristais, tochas e os olhos dos chefes ficam acesos no escuro e clareiam o que está em volta.',
      'O Ninho ficou bem mais escuro, o Vulcão tem rocha preta e lava acesa, e o raio da Cidadela ilumina o chão por um instante.',
      'No Trono, a luz dourada sai de trás do Rei.',
    ],
  ],
  [
    177,
    'Santuário: dez quests novas',
    [
      'O Santuário agora tem 20 portais. São dez lugares novos, dez chefes novos e dez prêmios novos, do nível 300 ao 2 bilhões.',
      'Biblioteca Afogada, Circo da Meia-Noite, Mina do Coração de Ferro, Recife das Mil Luzes, Cemitério dos Gigantes, Floresta de Cabeça para Baixo, Cidade de Vidro, Trem dos Mortos, Lua Partida e O Fim do Mapa.',
      'Salas de um jeito novo: juntar as páginas do símbolo certo, ficar na luz do picadeiro, andar com a luz no escuro, puxar alavancas e limpar um vagão de cada vez.',
      'Golpe em área agora divide o dano certo entre os monstros da sala. Antes os monstros gastavam tudo e o alvo não caía.',
      'Quem tem uma travada de internet volta a ser visto no lugar certo pelo chefe.',
    ],
  ],
  [
    176,
    'Quests, raides e 5×5 consertados',
    [
      'Os monstros voltaram a aparecer nas quests do Santuário, e os alvos dos chefes voltaram a aparecer nas raides.',
      'Dentro de quest, raide e 5×5 o jogo não sabia onde você estava. Placas, braseiros, círculos e desvios voltaram a funcionar.',
      'Quem demora para carregar não perde mais nada da sala. A quest espera todo o grupo entrar.',
      'Salão dos Espelhos: o verdadeiro brilha em dourado, golpe em área não derruba os falsos e o tempo aumentou para 22 segundos.',
      'Ninho da Tecelã: a sala dos ovos agora termina. E os monstros dão a volta nos obstáculos para chegar em você.',
    ],
  ],
  [
    175,
    'Santuário: dez lugares novos',
    [
      'Os dez portais do Santuário foram refeitos. Cada quest acontece agora em um lugar só dela: jardim, templo na areia, navio, relógio gigante, pico gelado, vulcão, teia, torres nas nuvens, salão de espelhos e trono.',
      'Cada lugar tem um perigo próprio nas duas primeiras salas. A maré sobe no navio, o ponteiro passa no relógio, o raio cai em quem fica parado na cidadela. O aviso aparece antes em vermelho no chão.',
      'Os desafios, os chefes, os prêmios e os níveis continuam os mesmos.',
    ],
  ],
  [174, 'Neve só no inverno', ['No outono de Valdória não neva mais: agora chove, como nas outras cidades.']],
  [
    173,
    'Água, chuva e terra',
    [
      'Rios com correnteza: a água desvia das pedras, faz espuma e leva folhas. A margem agora é curva.',
      'Chuva: gotas no chão, água escorrendo dos telhados e respingo em volta de quem está na rua.',
      'Chão das cidades e estradas: falhas de terra, barro, pedrinhas e mato alto. A divisa entre areia, terra e grama não é mais reta.',
      'Monstro vencido vira cinza, gelo ou fumaça, conforme a magia que acertou nele.',
      'Cada lugar tem a sua cor: caverna fria, forja quente, floresta verde.',
      'Upscaling em Menu, Gráficos: para ganhar quadros em aparelho lento. No Automático ele só fica ligado se ajudar.',
    ],
  ],
  [
    172,
    'Cada coisa no seu tempo',
    [
      'Moradores de Valdória só reclamam da neve quando há neve. Borboletas e vaga-lumes somem no inverno.',
      'Porão secreto: a escada para o próximo subsolo não some mais quando uma sala se abre em cima dela.',
      'Dá para pescar nos dois pontos do laguinho da sua casa, e móvel não prende mais o dono lá dentro.',
      'Todas as salas secretas das dungeons agora têm caminho até a parede oca.',
      'Missão de achar itens raros só aparece a partir do nível 500, quando eles começam a cair.',
      'Celular: painéis do porão, da mina e dos eventos não cobrem mais o herói, os botões e os Arredores.',
      'Encomenda da temporada: tem que ir a pé até a outra cidade.',
      'Convite para festa no meio da luta vira aviso no chat.',
    ],
  ],
  [
    171,
    'Caminho livre',
    [
      'Neve só no inverno: parou de nevar fora de época em Valdória e no quintal, e os castelos perdem a neve quando ela derrete.',
      'Dungeons e Torre: pedra, barril e enfeite não deixam mais passagem apertada, onde o herói ficava preso.',
      'Cidades: sumiram as paredes invisíveis, e não dá mais para atravessar casa, barraca e pedra.',
      'Portas que ficavam tapadas por enfeite voltaram a abrir.',
      'Garganta Congelada, Oficina Gelada e Neves Eternas: neve nova no chão, no lugar das manchas que pareciam nuvens.',
      'Poças, rios e lava das cavernas ganharam margem de pedra.',
      'Invasão em Nevália: os monstros não saem mais de dentro de uma casa.',
    ],
  ],
  [
    170,
    'Janelas e guilda',
    [
      'Janela fechada não volta sozinha quando a internet demora: amigos, presentes, mural, loja de eventos, Viajante, pets, comparar e cassino.',
      'Convite de grupo no meio de um duelo vira aviso no chat, sem tapar a tela.',
      'Trocar asa, aura, chapéu ou visual do pet aparece na hora para os outros.',
      'Código de presente: o prêmio não se perde mais se o personagem ainda não foi salvo.',
      'Expedição da guilda: avisa quando outro personagem seu já está lá.',
    ],
  ],
  [
    169,
    'Mais consertos',
    [
      'Quintal no inverno, noite de festa e Santuário: a tela não trava mais durante o dia.',
      'Conversa: espaço e Enter voltaram a funcionar com uma história aberta.',
      'Missão do rei: a que foi cumprida perto da meia-noite pode ser entregue no dia seguinte.',
      'Roda: “Dividir por igual” com poucos pontos abre os anéis na ordem certa.',
      'Pets: tocar duas vezes no botão não repete mais a troca, a venda ou a fusão de peças.',
      'Guilda: o elixir comprado antes do primeiro salvamento não some mais com as moedas.',
      'Mochila: a busca por nome não para mais no meio da lista.',
      'Atalhos: fechar a janela no meio da troca de uma tecla não muda mais o atalho sozinho.',
    ],
  ],
  [
    168,
    'Consertos por toda parte',
    [
      'O recorde da semana na Muralha não se perde mais.',
      'Lojas de minério: o preço agora acompanha o seu nível, e não dá mais para comprar num balcão e vender no outro com lucro.',
      'Ao entrar de novo num andar de chefe logo depois de vencer, o chefe só volta quando você derrotar a leva de monstros.',
      'Quitutes e poções de efeito compradas de novo somam o tempo, até 6 horas.',
      'Fazenda: vender um animal guarda o que ele já tinha produzido.',
      'Conversa: a mensagem particular que não foi enviada continua escrita. Quem você silenciou continua silenciado depois de recarregar.',
      'Trocar de personagem não leva mais efeitos, eventos nem prévias do anterior.',
    ],
  ],
  [
    167,
    'iPhone mais leve e consertos',
    [
      'Lutas no iPhone e no iPad: o jogo parou de copiar imagens escondido a cada quadro, e a barra de habilidades não é mais repintada o tempo todo.',
      'Com o jogo travando, os monstros e as magias não ficam mais em câmera lenta.',
      'Se o celular ficar lento, o jogo testa sozinho o que pesa nele e guarda a melhor opção. Leva uns quinze segundos, uma vez só.',
      'Baú que morde: se você cair na luta, o baú continua lá esperando.',
      'Casa: móvel largo não tampa mais a porta, e mudar a casa de lugar não prende mais você.',
      'Bichos da fazenda guardam o tempo que já passou para o próximo produto. A festa em casa não some mais ao recarregar a página.',
    ],
  ],
  [
    166,
    'O vento, o sol e a tempestade',
    [
      'Árvores e capim balançam com o vento, e o capim abre quando alguém passa. A sombra das casas, das árvores e dos heróis acompanha o sol.',
      'Raios de luz com poeira entram pelas cavernas e pelas copas. Na chuva forte tem relâmpago, e o trovão chega depois.',
      'Borboletas e pássaros de dia, vaga-lumes à noite, ratos nas dungeons. As casas acendem as janelas uma a uma e apagam de madrugada.',
      'Rio e mar correm e batem na margem. A lava solta faíscas e faz o ar tremer. Magia forte deixa o chão marcado por mais tempo.',
      'Item lendário solta um feixe de luz da cor dele. Arma com refino alto deixa um rastro ao atacar.',
      'Ao entrar na dungeon, a tela abre do escuro e mostra o salão com o nome do lugar.',
      'Cidades e estradas ficaram bem mais leves.',
      'Quem perdia a conexão no fim de um evento ficava sem a experiência e o ouro. Agora o prêmio espera você voltar.',
    ],
  ],
  [
    165,
    'O mundo ficou mais vivo',
    [
      'Poças, rios e chão de gelo agora refletem o herói, os monstros e os cristais. Vale nas dungeons, na Torre, nas cidades, nas estradas e nos eventos.',
      'Cristais, monstros de fogo e magias colorem o chão em volta com uma luz fraca.',
      'Mais capim, pedrinhas, flores e cogumelos espalhados pelo chão.',
    ],
  ],
  [
    164,
    'Andar solto',
    [
      'Agora o herói anda em qualquer direção, sem ir de quadrado em quadrado. No teclado, segure duas teclas para ir na diagonal.',
      'No celular, o direcional segue o dedo. Puxe só um pouco para andar devagar.',
    ],
  ],
  [
    109,
    'O Mítico evolui com você',
    [
      'Na Forja, a aba Evoluir sobe o nível do seu Mítico. Vai de 10 mil em 10 mil até 1 milhão e, depois, de 10 em 10 milhões.',
      'O item fica com os mesmos atributos, refino, gemas e conjunto, só que mais fortes. Não falha.',
      'Encantar agora tem trava: segure os atributos bons e sorteie só os outros. Cada trava dobra o preço. Dá para usar na Forja ou no altar da sua casa.',
      'Criar Mítico acima do nível 100 mil pede menos materiais.',
    ],
  ],
  [
    107,
    'Jogo mais justo',
    [
      'O servidor confere muito mais coisas: ouro, nível, itens, história, Torre, eventos, PvP, raide e 5×5.',
      'PvP: luta curta demais não vale pontos, e a mesma dupla pontua no máximo 6 vezes por dia.',
      'Vender minério da mineração sozinha agora paga o valor inteiro.',
      'Convite de grupo vale por 3 minutos.',
      'Um erro na tela não trava mais o jogo.',
    ],
  ],
  [
    106,
    'Farmar com o jogo fechado',
    [
      'Dentro da dungeon há um botão novo com uma barra: toque, confirme e o seu herói fica farmando enquanto você está fora, no celular ou no computador.',
      'A barra mostra quanto tempo ainda dá para usar, até 12 horas. Ela gasta enquanto o herói farma sozinho e enche de novo no resto do tempo.',
      'Na volta, a tela mostra quantos monstros caíram, o ouro, a experiência e os itens.',
      'O servidor ficou mais rígido contra trapaças.',
    ],
  ],
  [
    105,
    'Mais liso e em HD no celular',
    [
      'O desenho do jogo foi refeito para o iPhone e o iPad: andar pela cidade e lutar ficou muito mais leve.',
      'A imagem do jogo no celular agora é HD, com a nitidez da tela do aparelho.',
      'Andar pela cidade também dá menos travadinhas no computador.',
    ],
  ],
  [
    104,
    'Menu do celular corrigido',
    [
      'No celular, o botão Menu agora mostra tudo: guilda, torre, arena, viagem, pets, ranks, amigos, conta, gráficos, som e o resto.',
    ],
  ],
  [
    103,
    'Jogo refeito para o celular',
    [
      'Em cima ficam só os botões principais, o mapa e o seu ouro. Toque em Menu para achar todo o resto.',
      'Vida e habilidades agora usam a largura toda da tela, com botões maiores.',
      'Direcional novo: arraste o dedo para andar. Com o celular deitado, ele fica na esquerda e as habilidades na direita.',
      'A conversa mostra as duas últimas mensagens. Toque nela para abrir e escrever.',
      'A Roda de Habilidades ficou maior: arraste para ver todos os pontos.',
    ],
  ],
  [
    102,
    'As cidades cresceram',
    [
      'Valdória: casa da bruxa, observatório, feira noturna, ninho do dragão, taverna do lago, horta e bosque das cerejeiras.',
      'Vila Aurora: feira com palco, vila dos duendes, jardim de topiaria, moinho do rio, praça dos livros e pomar.',
      'Porto Coral: ilha do tesouro (dá para ir andando pelo cais do meio), taverna dos piratas, vila da praia, campo de girassóis, templo do sol e mercado do peixe.',
      'São 18 moradores novos para conhecer. E cada serviço agora tem um só vendedor por cidade: um armeiro, um alquimista, uma loja de poções.',
    ],
  ],
  [
    101,
    'Valdória de cara nova',
    [
      'O balão ganhou um parque, com pracinha de tijolo, mesas de piquenique e flores.',
      'O caminho até o portal das dungeons agora é uma rua larga de pedra, com um arco de dragão e tochas azuis.',
      'No lugar da pedreira nasceu o Jardim da Árvore dos Desejos, uma ilha no meio do lago. Os minérios que ficavam ali foram para a Mina de Cristal, no leste da cidade.',
    ],
  ],
  [
    100,
    'Guardas em ronda',
    ['Os guardas e moradores das cidades agora podem fazer ronda: andam um trecho e voltam para o posto.'],
  ],
  [
    99,
    'Objetos virados de lado',
    [
      'Casas, muros, bancos e estátuas virados de lado ou de costas agora têm o desenho certo, com porta e base no lugar.',
    ],
  ],
  [98, 'Correções', ['O brilho da Forja Mítica voltou a aparecer quando você cria um item.']],
  [
    97,
    'Dungeons com níveis e itens novos',
    [
      'Os níveis das dungeons mudaram: Esgotos vai do 1 ao 500, Toca do 500 ao 1.500, Covil até 5.000 e assim por diante, até 1 bilhão no Ninho do Dragão. Seu andar foi convertido para a dungeon certa do seu nível.',
      'Cada dungeon mostra quais itens caem nela. Lendário só cai a partir do nível 5.000, e o chefe tem o dobro da chance.',
      'Itens Míticos não caem: são feitos na Forja.',
      'A Torre Infinita agora tem 50 monstros por andar, com 4 minutos de tempo. Nos andares de chefe são 6 minutos.',
      'A loja da guilda tem preços e níveis novos.',
      'Redistribuir os pontos da roda agora custa ouro.',
      'As descrições das classes, especializações e dungeons foram reescritas.',
    ],
  ],
  [
    96,
    'Viaje a pé entre as cidades',
    [
      'Três estradas novas ligam Vila Aurora, Porto Coral e Valdória. Siga a rua até a placa na saída da cidade.',
      'Fora do caminho há monstros do seu nível, ervas e minério, seis baús escondidos por estrada e uma gruta com chefe e tesouro. Baús e tesouro enchem de novo todo dia.',
      'No meio da viagem há uma parada segura com loja. O viajante dá dicas de onde estão os baús.',
      'Guardas patrulham a estrada e uma carroça vai e volta entre as cidades.',
      'O portal das cidades continua funcionando.',
    ],
  ],
  [
    95,
    'Tudo guardado no servidor',
    [
      'Seu progresso vai para o servidor na hora: nível, ouro, itens, gemas, fragmentos da Torre, Selos do Festival, visual, casa, som e teclas. Se a internet cair, o jogo guarda o que você fez e envia quando ela voltar.',
      'Torre Infinita: agora você sobe um andar por vez. Cada chefe dá 3 fragmentos, e os andares e preços da loja ficaram menores.',
      'Nevália agora se chama Valdória. Quando não é inverno, o lago derrete e dá para andar na água rasa.',
      'Asas, auras, chapéus e rastros aparecem com figura na loja.',
      'Velocidade de ataque 2% maior para todas as classes. O ouro das dungeons rende mais 10% a menos. As lojas não vendem mais Mitril.',
    ],
  ],
  [
    94,
    'As quatro estações chegaram',
    [
      'Primavera, verão, outono e inverno em todas as cidades: árvores, chão, telhados e clima mudam a cada 3 dias. Valdória não fica mais sempre na neve.',
      'Anúncios novos na tela quando um evento, bônus, chefe ou invasão começa.',
      'Minas mais perigosas: monstros com 2 a 2,5 vezes o seu nível. Mitril e adamantita só nas camadas 9 e 10.',
      'Fazer armadura e joia Mítica agora custa o mesmo que a arma.',
      'Recarga das habilidades 10% menor que a original (era 20%). O ouro das dungeons rende 15% menos.',
      'A Joalheria não vende mais gema aleatória.',
    ],
  ],
  [
    93,
    'Tudo em alta definição',
    [
      'Os heróis e os moradores das cidades agora têm contorno liso, combinando com os trajes, armas, asas e monstros novos.',
      'Os pets também aparecem mais nítidos.',
      'As telas de personagem e o guarda-roupa mostram o desenho em alta e não cortam mais as armas grandes.',
      'No gráfico Baixa o jogo continua com o desenho leve, para quem precisa de mais FPS.',
    ],
  ],
  [
    92,
    'Asas, auras e rastros novos',
    [
      'As 26 asas foram refeitas do zero em alta definição: penas, couro, cristal, engrenagens, lanternas e muito mais.',
      'A batida das asas agora é contínua, sem saltos, e elas abrem na hora do golpe.',
      'As 25 auras ficaram suaves: um anel fino e quase transparente no chão, com o desenho próprio de cada uma.',
      'Os rastros ficaram discretos: um sinal pequeno a cada passo, que some devagar.',
      'As Asas Arco-Íris agora têm as cores do arco-íris nas penas.',
    ],
  ],
  [
    91,
    'Combate mais rápido',
    [
      'Ataque básico 20% mais rápido em todas as classes.',
      'Habilidades voltam 20% mais rápido e gastam 15% menos mana.',
      'A habilidade suprema agora volta em 20 segundos em todas as classes. Redução de recarga do equipamento ainda abaixa mais.',
      'Monstros das dungeons, da Torre, das raides e das quests têm mais vida, para as lutas não ficarem curtas.',
      'Guerreiro, Guardião e Monge andam 5% mais rápido dentro das dungeons. O Guerreiro e o Guardião também batem mais forte nos monstros.',
      'No PvP nada disso muda a força: o dano por golpe caiu na mesma medida e as 24 especializações foram equilibradas de novo.',
    ],
  ],
  [
    90,
    'Monstros refeitos',
    [
      'Os 43 monstros e chefes foram redesenhados do zero, em alta definição: pelo, escama, pedra, gelo e metal de verdade.',
      'Os movimentos ficaram mais suaves: andar, atacar e cair têm mais quadros.',
      'Os chefes ganharam coroas, capas, armas gigantes e brilho. O Dragão Ancestral agora cospe fogo.',
      'Monstros de fogo soltam brasa e os de gelo soltam neve.',
      'A força, a vida e os prêmios deles não mudaram.',
    ],
  ],
  [
    89,
    'Arqueira de roupa nova',
    [
      'Os 22 trajes da Arqueira foram refeitos no mesmo estilo das outras classes.',
      'Agora ela tem capuz, chapéu ou coroa em cada traje, ombreiras, corpete e uma aljava com flechas nas costas.',
      'Sem traje, a roupa dela também muda conforme a raridade da armadura.',
      'Os arcos continuam iguais.',
    ],
  ],
  [
    88,
    'Trajes refeitos',
    [
      'Os trajes das 7 classes foram redesenhados: capacetes, ombreiras, peitos e cintos maiores e com muito mais detalhe.',
      'Os desenhos dos trajes da Arqueira continuam iguais.',
      'As capas agora têm pano de verdade e balançam quando você anda, em todas as classes.',
      'Traje lendário brilha: olhos acesos, runas, brasas e faíscas. O comum é simples, para dar para ver a diferença de longe.',
      'Sem traje, a sua armadura muda de aparência conforme a raridade.',
    ],
  ],
  [
    87,
    'Armas refeitas',
    [
      'As armas das 7 classes foram redesenhadas do zero: são mais de 200 desenhos. Os arcos continuam como estavam.',
      'Agora são 6 níveis de verdade: a comum é simples e pequena, a mítica é enorme e assustadora.',
      'Runas e joias acendem e apagam na arma, e as fortes soltam brasa, faísca, folha ou fumaça.',
      'Cada aparência comprada e cada traje lendário tem a sua própria arma e o seu próprio escudo.',
      'Os ícones das armas na mochila também mudaram.',
    ],
  ],
  [
    86,
    'Arqueira Sombria em luz',
    [
      'As 10 habilidades mantêm a mesma ideia, agora sem contorno grosso: miolo preto, borda roxa acesa e brasa vermelha.',
      'Corvos, boca de sombra, mãos do poço, a Ceifadora com foice vermelha e a Noite Eterna ficaram muito mais fortes de ver.',
      'Com isso, todas as classes já estão no visual novo.',
    ],
  ],
  [
    85,
    'Mago e Sacerdotisa novos',
    [
      'Revisei as 60 habilidades: 56 foram refeitas em luz e 4 chamas do mago ficaram.',
      'Mago: fênix que vira estrela na Supernova, floco gigante no Zero Absoluto e portais no Cometa Primordial.',
      'Sacerdotisa: Portões do Céu, Árvore do Mundo e a Lua Cheia que racha e explode.',
      'Ícones novos nas duas classes. Dano, área e recarga não mudaram.',
    ],
  ],
  [
    84,
    'Invocador novo',
    [
      'As 30 habilidades foram refeitas em luz.',
      'Elemental: cristais, raios, tempestade, golem e a suprema Convergência.',
      'Dracônico: cabeça, asas e garras de dragão, com a suprema Revoada de Dragões.',
      'Espectral: fantasmas, o Terceiro Olho e a suprema Olho do Além.',
      'Dano, área e recarga não mudaram.',
    ],
  ],
  [
    83,
    'Monge novo',
    [
      'As 30 habilidades foram refeitas em luz.',
      'Punho: punhos de chi, Terremoto, Cem Punhos e a suprema Palma do Céu.',
      'Vento: asas, furacão e a suprema Dragão do Vento, que voa em círculos e mergulha.',
      'Harmonia: pétalas, mandala, aurora e a suprema Lótus Infinito.',
      'Dano, área e recarga não mudaram.',
    ],
  ],
  [
    82,
    'Guardião novo',
    [
      'As 30 habilidades foram refeitas em luz.',
      'Bastião: escudos e muros de luz azul, Cidadela e a suprema Muralha Eterna.',
      'Vingança: ferro em brasa, correntes, Meteoro de Ferro e a suprema Jardim da Dor.',
      'Juramento: ouro sagrado, Asas do Arcanjo, Veredito e a suprema Julgamento Celestial.',
      'Dano, área e recarga não mudaram.',
    ],
  ],
  [
    81,
    'Necromante novo',
    [
      'As 30 habilidades foram refeitas em luz, no estilo da Ruína.',
      'Ossos: fogo de almas, Garras do Túmulo, Crânios Famintos e a suprema Rei dos Mortos.',
      'Praga: ácido aceso, Nuvem Tóxica, Implosão e a suprema Apocalipse Ácido.',
      'Sangue: Drenar Vida, Foice Rubra, Lâminas Rubras e a suprema Lua de Sangue.',
      'Dano, área e recarga não mudaram.',
    ],
  ],
  [
    80,
    'Mestre de Armas e Gladiador novos',
    [
      'As 20 habilidades são novas, feitas de luz como a Ruína e a arqueira.',
      'Mestre de Armas: Fio de Luz, Espada Viva, Saque Relâmpago, Silêncio, a suprema Mil Cortes e outras.',
      'Gladiador: Lança do Sol, Passo do Colosso, Ciclone Dourado, Queda do Sol, a suprema Arena Eterna e outras.',
      'Dano, área e recarga não mudaram.',
    ],
  ],
  [
    79,
    'Golpe Final e tela livre',
    [
      'Novo combo para quem joga na mão: acerte 10 golpes seguidos e aperte F (ou toque no botão) quando o anel fechar. O Golpe Final perfeito dá 15% a mais de dano. O macro não aperta.',
      'Na luta, os menus e o chat ficam quase transparentes e o clique atravessa. Pare o mouse em cima para trazer de volta.',
      'A câmera agora deixa o herói no centro do espaço livre, mesmo na borda do mapa, e afasta sozinha em chefes, raides e quests.',
      'As magias dos outros jogadores ficam transparentes. Mude em Menu › Gráficos.',
      'Todas as classes andam 5% mais rápido.',
    ],
  ],
  [
    78,
    'Guerreiro: nasce a Ruína',
    [
      'A Fúria saiu. No lugar entrou a Ruína: um guerreiro com uma espada amaldiçoada, em preto e brasa.',
      'As 10 habilidades são novas: Corte Abissal, Passo Sangrento, Lua de Ruína, Execução, a suprema Fim dos Tempos e outras.',
      'Os golpes agora são de luz, brasa e impacto, no estilo da arqueira.',
      'Dano, área e recarga são os mesmos. Quem era Fúria já virou Ruína, com tudo que tinha.',
    ],
  ],
  [
    77,
    'Arqueira Sombria',
    [
      'A especialização Selvagem saiu. No lugar entrou a Sombria, com 10 habilidades novas, ícones novos e roda nova.',
      'Corvos que caçam, mandíbula que rouba vida, buraco negro que puxa, a Ceifadora, o Cárcere de Sombras e a suprema Noite Eterna.',
      'Quem era Selvagem já vira Sombria sozinho, com os mesmos pontos na roda e o mesmo nível nas habilidades.',
    ],
  ],
  [
    76,
    'Necromante, Monge e Invocador: 90 magias refeitas',
    [
      'Com esta versão, as 210 habilidades das sete classes foram criadas de novo, cada uma com o seu desenho.',
      'Necromante: caixão explosivo, mão do túmulo, ratos da peste, chuva de caveiras, foice rubra e outras.',
      'Monge: salto do tigre, sino de bronze, voo da garça, aquário de paz, lótus infinito e outras.',
      'Invocador: nuvem carregada, ovo ancestral, forma de dragão, barca dos mortos, harpa das almas e outras.',
      'Dano, cura, alcance e recarga não mudaram.',
    ],
  ],
  [
    75,
    'Guerreiro e Guardião: 60 magias refeitas',
    [
      'As 60 habilidades do guerreiro e do guardião foram criadas de novo, cada uma com o seu desenho.',
      'Guerreiro: touro de fogo, mãos do titã, guilhotina, estrela de cinco cortes, biga dourada, coliseu que desaba e outras.',
      'Guardião: portão de ferro, fortaleza com torres, menires, âncoras, mangual, balança do veredito, templo que desce e outras.',
      'Dano, cura, alcance e recarga não mudaram. Faltam necromante, monge e invocador.',
    ],
  ],
  [
    74,
    'Sacerdotisa: 30 magias refeitas',
    [
      'As 30 magias da sacerdotisa foram criadas de novo. Nenhuma repete o desenho da outra.',
      'Luz: cálice que derrama cura, corredor de vitrais, sino do céu, rosácea, velas e os Portões do Céu.',
      'Natureza: roseira, mão da floresta, teia de raízes, libélulas, roda de cogumelos e árvores ancestrais.',
      'Lua: crescentes que voltam para a mão, maré, eclipse, agulhas do destino e a lua cheia que se parte.',
      'À noite, as magias agora iluminam o lugar onde caem. Dano, cura, alcance e recarga não mudaram.',
    ],
  ],
  [
    73,
    'Mago: 30 magias refeitas',
    [
      'As 30 magias do mago foram apagadas e criadas de novo. Cada uma tem forma e movimento só dela.',
      'Fogo: serpente de brasa, rasgo vulcânico, coroa solar, gêiser, fênix que giram em volta e outras.',
      'Gelo: andorinhas, flor de inverno, avalanche, pião glacial, caixão de gelo, lança dos céus e outras.',
      'Arcano: feixe prismático, constelação, cubo instável, mandala, fenda do vazio, buraco negro e outras.',
      'Nada cobre a tela: a cena grande fica só na suprema. Dano, alcance e recarga não mudaram.',
      'As outras classes serão refeitas a seguir, uma por uma.',
    ],
  ],
  [
    72,
    'Dungeons do nível 1 ao 1 bilhão',
    [
      'As 10 dungeons agora se dividem do nível 1 ao 1 bilhão. Os andares de uma levam até a porta da próxima, então nenhuma fica para trás.',
      'Os monstros ficaram bem mais fortes da segunda dungeon em diante, e cada um dá mais experiência e ouro.',
      'O seu progresso foi convertido: você continua lutando contra monstros do mesmo nível de antes.',
      'A Torre Infinita ganhou cenário próprio: terraços abertos acima das nuvens, com 10 regiões e 10 plantas diferentes.',
      'As habilidades comuns não cobrem mais a tela. A cena grande fica só na suprema.',
      'Torre e Eventos dão menos moedas, e as lojas ganharam 19 itens: 4 famílias de traje, asas, auras, chapéus e rastros. O que você já comprou continua seu.',
      'Cada especialização mostra o foco dela (ataque, defesa, cura, área…), o ponto forte e o cuidado. Veja na criação, na Roda e em Habilidades.',
      'O Poder foi refeito e agora conta tudo que pesa na luta. O seu número pode mudar um pouco, para cima ou para baixo.',
    ],
  ],
  [
    71,
    'Magias novas em 7 classes',
    [
      'Cada especialização ganhou a magia dela: 21 espíritos, como o Titã da Fúria, a Fênix, o Golem, o Anjo, o Cervo, o Corvo da Praga e o Dragão.',
      'Cada uma escurece a tela do seu jeito: sangue escorrendo, gelo nos cantos, correntes, lua cheia, escamas de dragão, muralha e outros.',
      'A força se junta no herói antes do golpe, e cada especialização deixa uma marca própria no alvo.',
      'As supremas viraram uma cena completa, com o espírito gigante e um impacto muito maior.',
      'A arqueira continua como estava. Dano, alcance e recarga não mudaram.',
    ],
  ],
  [
    70,
    'Estilo, presentes e Salão da Guilda',
    [
      'Visual, Estilo: 11 tinturas para trajes e asas, 8 poses de perfil, 8 efeitos de vitória no duelo e 8 balões de fala.',
      'Presentear: mande traje, asas, aura, chapéu ou rastro para um amigo. O botão fica em Amigos.',
      'Salão da Guilda: entre com os membros, arrume a decoração e veja os troféus das raides e da Torre.',
      'Fogueira do Salão: sente com um companheiro por 3 minutos e ganhe o Brilho da Fogueira por 1 hora.',
      'A Dona Lia agora fofoca sobre jogadores de verdade. Se não quiser aparecer, desligue na conversa com ela.',
    ],
  ],
  [
    69,
    'Hoje, metas e comparar',
    [
      'Botão Hoje: tudo o que está pronto numa tela só. Presente do dia, missões, evento, horta, animais, pet, pescaria, Torre e raide.',
      'Metas na tela: escolha até 3 objetivos e acompanhe o quanto falta.',
      'Comparar: veja seus atributos lado a lado com os de um amigo. Está em Amigos e no menu do jogador.',
      'Medidor do grupo na raide e no 5×5: dano, cura e dano recebido de cada um.',
      'Quando você cai, o jogo mostra os últimos 5 golpes e o que fazer diferente.',
    ],
  ],
  [
    68,
    'Eventos de hora em hora',
    [
      'Botão Eventos: toda hora começa um evento rápido em Valdória. Chuva de Meteoros, Caça ao Ladrão, Quiz do Bardo, Corrida pela Cidade e Pesca Maluca.',
      'Às 12h e às 21h há invasão numa das três cidades, e às 19h aparece um chefe para o servidor inteiro.',
      'Os eventos dão fichas e Selos do Festival, que valem traje para cada classe, asas arco-íris, aura e rastro. Também há 8 títulos novos.',
    ],
  ],
  [
    67,
    'Torre Infinita',
    [
      'Botão Torre, ao lado de Dungeons: suba sozinho, andar por andar, até o 1 bilhão. Você sempre continua de onde parou.',
      'Cada andar dá Fragmentos do Infinito e fichas. A loja da Torre tem traje para cada classe, asas, aura, rastro, arma e um pet.',
      'Ranking da Torre com filtro por classe.',
      'Botão Títulos: use e retire seus títulos quando quiser.',
    ],
  ],
  [
    66,
    'Músicas novas',
    [
      '16 músicas compostas para o jogo: cada cidade, tipo de dungeon, arena, chefes e taverna tem a sua.',
      'O som começa baixo, em 20%. Ajuste na tela de entrada ou em Menu, Som e avisos.',
      'Juramento Sagrado: a Investida Sagrada entrou no lugar da Aura de Devoção. Ela voa até o alvo e prende por 1,5 s. Ele também tem mais vida no PvP.',
    ],
  ],
  [
    65,
    'PvP equilibrado',
    [
      'As 24 especializações foram medidas de novo. Quem quase não dava dano agora bate de verdade.',
      'Dungeon em grupo: ninguém mais fica para trás quando o líder sobe de andar.',
    ],
  ],
  [
    63,
    'Arqueira nova',
    [
      '38 arcos com desenho próprio e 8 trajes novos.',
      'Tiro Certeiro solta três flechas e chegou a Flecha do Amanhecer.',
    ],
  ],
];
const novVista = () => {
  try {
    return +localStorage.getItem('aldor-nov') || 0;
  } catch (e) {
    return 0;
  }
};
function openNovidades(desde = 0) {
  const L = NOVIDADES.filter(n => n[0] > desde);
  if (!L.length) return;
  try {
    localStorage.setItem('aldor-nov', NOVIDADES[0][0]);
  } catch (e) {}
  openWin(
    'Novidades',
    `<div class="nov66">${L.map(([v, t, I]) => `<section><h4><span>v${v}</span>${esc(t)}</h4><ul>${I.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}</div><div class="acts"><button class="gbtn big" id="novOk">Entendi</button></div>`,
    { cls: 'medio', after: b => (b.querySelector('#novOk').onclick = uiCloseAll) },
  );
}
{
  let ok = 0;
  const t = setInterval(() => {
    if (
      typeof SCREEN === 'undefined' ||
      SCREEN !== 'game' ||
      !CH ||
      !P ||
      RUN ||
      OL.pvp ||
      !$('win').hidden ||
      document.querySelector('#tut:not([hidden])')
    ) {
      ok = 0;
      return;
    }
    if (++ok < 3) return;
    clearInterval(t);
    const v = novVista();
    if (CH.lvl < 2 && !v) {
      try {
        localStorage.setItem('aldor-nov', NOVIDADES[0][0]);
      } catch (e) {}
      return;
    }
    if (NOVIDADES[0][0] > v) openNovidades(v || NOVIDADES[0][0] - 1);
  }, 1000);
}
