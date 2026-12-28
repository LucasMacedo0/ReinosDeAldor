/* =====================================================================
   AS DEZ CAVERNAS (v160) — o desenho de cada andar e o que enfeita cada uma.
   Só dados e conta: quem pinta é jogo/dungeon/cavernas.js.

   tex       textura própria de chão, parede e líquido (sem ela, vale a do tema)
   tema      troca o tema (tochas, luz e música) só dentro da caverna
   andares   nome dos 10 andares
   salas     [quantas a mais, largura, altura] dos salões
   agua      chance de um salão ter líquido    canal: líquido acompanhando os túneis
   colunas   chance de um salão ter colunas em pares
   beira     enfeites encostados na parede     meio: enfeites do chão (ninguém tropeça)
   marco     o que existe no salão do chefe: [desenho, x, y, tamanho] a partir do chefe
   luz       cores dos pontos de luz           salpico: cores espalhadas no chão
   ===================================================================== */
const CAV = {
  esgotos: {
    andares: [
      'Entrada do Esgoto',
      'Túneis de Água Suja',
      'Canal Velho',
      'Galeria dos Ratos',
      'Poço do Lodo',
      'Cano Partido',
      'Depósito Roubado',
      'Túnel dos Ossos',
      'Berçário das Ratazanas',
      'Ninho do Arquirato',
    ],
    canal: 0.5,
    agua: 0.5,
    colunas: 0.25,
    beira: ['d:barrels10', 'd:crates0', 'x:barris_pilha', 'x:sacos', 'd:mushG', 'x:barril', 'd:web', 'x:caixas_frutas'],
    meio: ['x:ch_ossos', 'x:ch_poca_verde', 'x:ch_pedrinhas', 'x:ch_bueiro', 'x:ch_rachadura'],
    marco: [
      ['x:sacos', -2, -3],
      ['x:tesouro', 1, -3],
      ['x:barris_pilha', 4, -3],
      ['x:ossada_grande', -5, 2],
      ['x:en_caldeirao_verde', -5, -2],
      ['x:caixas_frutas', 5, 1],
      ['x:ch_moedas', 2, -2],
    ],
    luz: [
      [150, 255, 120],
      [255, 190, 110],
    ],
    salpico: ['#2c3a1e', '#5a7a30', '#1c2416'],
  },
  toca: {
    tex: 'cav_toca',
    andares: [
      'Boca da Toca',
      'Caminho das Raízes',
      'Túnel dos Uivos',
      'Clareira Enterrada',
      'Restos da Caçada',
      'Raiz Funda',
      'Covil dos Filhotes',
      'Garganta dos Lobos',
      'Pedra da Matilha',
      'Trono do Alfa',
    ],
    agua: 0.25,
    beira: [
      'x:arvore_morta',
      'x:toco_machado',
      'x:tronco_caido',
      'x:pl_samambaia',
      'd:mushG',
      'd:mushR',
      'x:estalagmites',
      'x:cogumelo_luz',
      'x:esqueleto_sentado',
    ],
    meio: ['x:ch_ossos', 'x:ch_folhas', 'd:bones', 'x:ch_pedrinhas', 'x:ch_folhas_verdes'],
    marco: [
      ['x:arvore_morta', -4, -3],
      ['x:arvore_morta', 4, -3],
      ['x:ossada_grande', 0, -3],
      ['x:ossada_grande', -5, 2],
      ['x:en_circulo_pedras', 5, 2, 0.7],
      ['x:ch_ossos', 1, -2],
      ['x:ch_ossos', -2, 1],
    ],
    luz: [
      [255, 190, 110],
      [140, 255, 170],
    ],
    salpico: ['#3c5a24', '#6b4a28', '#24321a', '#7a6a3a'],
  },
  covil: {
    andares: [
      'Portão de Paus',
      'Posto dos Vigias',
      'Acampamento de Baixo',
      'Cozinha Goblin',
      'Depósito do Saque',
      'Arena dos Orcs',
      'Jaulas',
      'Tenda dos Xamãs',
      'Muralha de Estacas',
      'Salão do Chefe Orc',
    ],
    agua: 0.2,
    beira: [
      'x:barraca_militar',
      'x:palicada',
      'x:caixas_frutas',
      'x:suporte_armas',
      'd:crates0',
      'x:barris_pilha',
      'x:sacos',
      'x:lenha',
      'x:jaula',
      'x:barril',
      'd:rcluster0',
    ],
    meio: ['x:ch_ossos', 'x:ch_pedrinhas', 'd:bones', 'x:ch_palha'],
    centro: 'x:fogueira',
    marco: [
      ['x:trono', 0, -3],
      ['x:estandarte', -2, -3],
      ['x:estandarte', 2, -3],
      ['x:barraca_militar', -5, -2],
      ['x:barraca_militar', 5, -2],
      ['x:tesouro', 4, 2],
      ['x:suporte_armas', -5, 2],
      ['x:ch_moedas', 2, 1],
    ],
    luz: [
      [255, 170, 80],
      [255, 210, 130],
    ],
    salpico: ['#4a3420', '#7a5c38', '#2c2014'],
  },
  cripta: {
    andares: [
      'Escada da Tumba',
      'Corredor das Velas',
      'Galeria dos Sarcófagos',
      'Sala dos Embalsamados',
      'Jardim de Lápides',
      'Capela Partida',
      'Câmara das Noivas',
      'Salão do Conde',
      'Antessala do Rei',
      "Trono de Kar'thul",
    ],
    agua: 0.12,
    colunas: 0.7,
    beira: [
      'x:sarcofago',
      'x:lapide',
      'x:coluna_quebrada',
      'x:lapide_quebrada',
      'x:velas',
      'x:esqueleto_sentado',
      'dk:gaiola',
      'dk:tumulo',
      'd:web',
    ],
    meio: ['x:ch_ossos', 'd:bones', 'x:ch_rachadura', 'x:ch_teia'],
    marco: [
      ['x:tumulo_arcano', 0, -3],
      ['x:braseiro_roxo', -3, -3],
      ['x:braseiro_roxo', 3, -3],
      ['x:gargula', -5, -2],
      ['x:gargula', 5, -2],
      ['x:sarcofago', -5, 2],
      ['x:sarcofago', 5, 2],
      ['x:ch_circulo_arcano', 0, 0, 0.6],
    ],
    luz: [
      [170, 110, 255],
      [130, 255, 170],
    ],
    salpico: ['#3a3450', '#8a84a0', '#221e30'],
  },
  pantano: {
    andares: [
      'Boca do Brejo',
      'Trilha dos Cogumelos',
      'Teia Velha',
      'Lagoa Parada',
      'Olhos na Parede',
      'Berço das Aranhas',
      'Raiz Podre',
      'Fonte do Lodo',
      'Olho do Fundo',
      'Covil da Lâmia',
    ],
    agua: 0.75,
    canal: 0.25,
    beira: [
      'x:cogumelo_luz',
      'x:cogumelo_gigante',
      'd:mushG',
      'd:mushP',
      'x:estalagmites',
      'd:grcry0',
      'x:ovos_aranha',
      'x:pl_samambaia',
      'd:web',
      'x:cogumelo_luz',
    ],
    meio: ['x:ch_poca_verde', 'x:ch_teia', 'd:bones', 'x:ch_pedrinhas'],
    marco: [
      ['x:cogumelo_gigante', -5, -2],
      ['x:cogumelo_gigante', 5, -3],
      ['x:ovos_aranha', 3, -3],
      ['x:en_caldeirao_verde', 0, -3],
      ['x:pl_carnivora', -3, -3],
      ['x:cogumelo_luz', 5, 2],
      ['x:cogumelo_luz', -5, 2],
      ['x:ch_teia', 2, 1],
    ],
    luz: [
      [120, 255, 130],
      [170, 110, 255],
    ],
    salpico: ['#4a5c22', '#8aa03c', '#2a3416', '#6a4a7a'],
  },
  minas: {
    andares: [
      'Boca da Mina',
      'Trilho Quebrado',
      'Veio Esquecido',
      'Elevador Caído',
      'Galeria dos Cristais',
      'Desmoronamento',
      'Salão das Picaretas',
      'Coração de Pedra',
      'Labirinto do Touro',
      'Trono de Asterion',
    ],
    agua: 0.18,
    trilho: 1,
    beira: [
      'x:carrinho',
      'x:cristal_roxo',
      'x:cristal_dourado',
      'x:lenha',
      'd:crates0',
      'x:barril_explosivo',
      'x:escora',
      'x:cristal_azul',
      'x:estalagmites',
      'd:rcluster0',
      'x:lampiao_chao',
    ],
    meio: ['x:ch_pedrinhas', 'x:ch_rachadura', 'd:bones', 'x:ch_pedrinhas'],
    marco: [
      ['x:cristal_gigante', 0, -3],
      ['x:en_cristais_mistos', -4, -3],
      ['x:cristal_roxo', 3, -3],
      ['x:cristal_dourado', 5, -2],
      ['x:carrinho', -5, 2],
      ['x:cristal_azul', 5, 2],
      ['x:ch_pedrinhas', 1, 1],
    ],
    luz: [
      [255, 200, 120],
      [190, 130, 255],
    ],
    salpico: ['#5a5046', '#a8987e', '#2e2a26', '#7a5cb0'],
  },
  gelo: {
    tex: 'cav_gelo',
    andares: [
      'Fenda de Neve',
      'Corredor de Vidro',
      'Lago Preso',
      'Pingentes',
      'Expedição Perdida',
      'Toca do Urso',
      'Salão Azul',
      'Ossos do Dragão',
      'Porta dos Gigantes',
      'Salão de Jötun',
    ],
    agua: 0.4,
    beira: ['x:cristal_azul', 'd:bcry0', 'd:bcry1', 'd:spikeI', 'x:cristal_azul', 'd:spikeI'],
    meio: ['x:ch_neve_monte', 'd:bones', 'x:ch_pedrinhas', 'x:ch_neve_monte'],
    marco: [
      ['x:cristal_gigante', -4, -3],
      ['x:cristal_gigante', 4, -3],
      ['x:en_esqueleto_dragao', 0, -3, 0.8],
      ['x:cristal_azul', -5, 1],
      ['x:cristal_azul', 5, 1],
      ['x:ossada_grande', 4, 3],
      ['x:ch_neve_monte', -2, 1],
    ],
    luz: [
      [120, 200, 255],
      [190, 235, 255],
    ],
    salpico: ['#eaf6ff', '#a8d0ea', '#6a9ac0'],
  },
  forja: {
    andares: [
      'Portão Queimado',
      'Rua das Cinzas',
      'Praça Partida',
      'Rio de Lava',
      'Mercado em Brasa',
      'Muralha Caída',
      'Bairro dos Ossos',
      'Fornalha',
      'Ponte dos Condenados',
      'Coração do Balrog',
    ],
    canal: 0.4,
    agua: 0.65,
    colunas: 0.2,
    beira: [
      'x:muro_ruina',
      'x:coluna_quebrada',
      'd:spikeR',
      'd:rcry0',
      'd:rcry1',
      'x:arvore_morta',
      'x:en_armadura_quebrada',
      'x:mr_escuro_quebrado',
      'x:braseiro_alto',
      'x:estalagmites',
    ],
    meio: ['x:ch_ossos', 'd:bones', 'x:ch_rachadura', 'x:ch_pedrinhas'],
    marco: [
      ['x:arco_ruina', 0, -3],
      ['x:estatua_sombria', -4, -3],
      ['x:estatua_sombria', 4, -3],
      ['x:lz_fogueira_grande', -5, 2],
      ['x:lz_fogueira_grande', 5, 2],
      ['x:ch_circulo_vermelho', 0, 0],
    ],
    luz: [
      [255, 110, 40],
      [255, 180, 90],
    ],
    salpico: ['#1c1412', '#6a3a24', '#d8501c', '#3a2a24'],
  },
  abismo: {
    andares: [
      'Degraus do Vazio',
      'Nave Caída',
      'Corredor das Asas',
      'Vitral Partido',
      'Prisão das Almas',
      'Claustro',
      'Salão dos Cavaleiros',
      'Biblioteca Afundada',
      'Última Oração',
      'Altar do Serafim',
    ],
    agua: 0.25,
    colunas: 0.85,
    beira: [
      'x:gargula',
      'x:estatua_sombria',
      'x:coluna_quebrada',
      'x:gaiola_alma',
      'x:braseiro_roxo',
      'd:pcry0',
      'x:pedestal_livro',
      'x:candelabro',
      'x:estatua_cavaleiro',
    ],
    meio: ['x:ch_rachadura', 'd:bones', 'x:ch_teia', 'x:ch_ossos'],
    marco: [
      ['x:altar_sombrio', 0, -3],
      ['x:estatua_anjo_p', -5, -3, 0.62],
      ['x:estatua_anjo_p', 5, -3, 0.62],
      ['x:braseiro_roxo', -2, -3],
      ['x:braseiro_roxo', 2, -3],
      ['x:gaiola_alma', -6, 2],
      ['x:gaiola_alma', 6, 2],
      ['x:ch_circulo_arcano', 0, 0, 0.7],
    ],
    luz: [
      [190, 110, 255],
      [255, 220, 160],
    ],
    salpico: ['#5a4880', '#2a2040', '#9a86c8'],
  },
  ninho: {
    tex: 'cav_ninho',
    tema: 'lava',
    andares: [
      'Rastro de Garras',
      'Escamas no Chão',
      'Berçário',
      'Galeria Dourada',
      'Osso Antigo',
      'Fenda de Brasa',
      'Guarda do Ninho',
      'Tesouro dos Reis',
      'Respiração do Dragão',
      'Ninho do Último Dragão',
    ],
    agua: 0.3,
    beira: [
      'x:estalagmites',
      'x:cristal_dourado',
      'x:en_ninho_ovos',
      'x:tesouro',
      'd:rcluster0',
      'x:en_armadura_quebrada',
      'd:bcry1',
      'd:pcry1',
      'x:coluna_quebrada',
    ],
    meio: ['x:ch_moedas', 'x:ch_ossos', 'd:bones', 'x:ch_pedrinhas', 'x:ch_moedas'],
    marco: [
      ['x:en_esqueleto_dragao', -4, -3, 0.9],
      ['x:tesouro', 2, -3],
      ['x:tesouro', 4, -3],
      ['x:en_ninho_ovos', 5, 2],
      ['x:en_ninho_ovos', -5, 2],
      ['x:ch_moedas', 3, -2, 1.4],
      ['x:ch_moedas', 1, -2, 1.3],
      ['x:ch_moedas', -2, 1, 1.2],
      ['x:ch_moedas', 0, 2, 1.4],
      ['x:ch_moedas', 4, 1, 1.2],
      ['x:ch_moedas', -4, 0, 1.1],
      ['x:arco_dragao', 0, -4, 0.8],
    ],
    luz: [
      [255, 200, 90],
      [255, 130, 60],
    ],
    salpico: ['#c8a040', '#3a5860', '#243a42', '#e8c860'],
  },
};
CAV.natal = {
  andares: [
    'Porta dos Fundos',
    'Esteira Parada',
    'Depósito de Neve',
    'Presentes Roubados',
    'Pinheiral Preso',
    'Estábulo Sombrio',
    'Sala dos Bonecos',
    'Forno Apagado',
    'Pilha de Sacos',
    'Sala do Krampus',
  ],
  agua: 0.3,
  colunas: 0.3,
  beira: [
    'd:xtree0',
    'x:ar_pinheiro_neve',
    'x:en_caixa_presentes',
    'd:crates0',
    'x:cristal_azul',
    'x:lenha',
    'd:spikeI',
    'x:sacos',
    'x:en_caixa_presentes',
  ],
  meio: ['x:ch_neve_monte', 'x:ch_pedrinhas', 'x:ch_neve_monte', 'd:bones'],
  marco: [
    ['x:trono', 0, -3],
    ['x:ar_pinheiro_neve', -4, -3],
    ['x:ar_pinheiro_neve', 4, -3],
    ['x:en_caixa_presentes', -2, -3],
    ['x:en_caixa_presentes', 2, -3],
    ['x:en_caixa_presentes', -5, 2],
    ['x:en_caixa_presentes', 5, 2],
    ['x:tesouro', 4, 3],
    ['x:ch_tapete_redondo_vermelho', 0, 0],
  ],
  luz: [
    [255, 190, 120],
    [255, 110, 100],
    [130, 220, 150],
  ],
  salpico: ['#f4f8ff', '#c8d4e4', '#a83a3a'],
};
/* ---------- Covil dos Uivos (jogo/mundo/covil.js): os 3 andares têm mapa próprio, daqui sai só o enfeite ---------- */
CAV.uivos = {
  tex: 'cav_gelo',
  andares: [],
  agua: 0.35,
  beira: [
    'x:arvore_morta',
    'x:cristal_azul',
    'd:bcry0',
    'd:bcry1',
    'd:spikeI',
    'x:esqueleto_sentado',
    'x:estalagmites',
    'x:ar_pinheiro_neve',
    'x:tronco_caido',
    'x:ossada_grande',
  ],
  meio: ['x:ch_neve_monte', 'x:ch_ossos', 'd:bones', 'x:ch_pegadas', 'x:ch_ossos'],
  marco: [
    ['x:ossada_grande', -3, -3],
    ['x:ossada_grande', 3, -3],
    ['x:cristal_gigante', -5, -2],
    ['x:cristal_gigante', 5, -2],
    ['x:es_leao', 0, -4, 0.8],
    ['x:arvore_morta', -6, 1],
    ['x:arvore_morta', 6, 1],
    ['x:ch_ossos', -2, 1],
    ['x:ch_ossos', 3, 1],
  ],
  luz: [
    [130, 205, 255],
    [200, 235, 255],
    [255, 170, 110],
  ],
  salpico: ['#eaf6ff', '#a8d0ea', '#6a9ac0'],
};
/* ---------- Minas de Aldor, a mina da cidade (jogo/dungeon/minas.js): um enfeite para cada trecho ---------- */
const MINA = {
  andares: [],
  trilho: 1,
  agua: 0.15,
  meio: ['x:ch_pedrinhas', 'x:ch_rachadura', 'd:bones', 'x:ch_pedrinhas'],
  salpico: ['#5a5046', '#a8987e', '#2e2a26'],
};
CAV.mina_carvao = {
  ...MINA,
  beira: [
    'x:escora',
    'x:carrinho',
    'x:lampiao_chao',
    'x:lenha',
    'd:crates0',
    'x:barril_explosivo',
    'x:barris_pilha',
    'x:sacos',
    'x:toco_machado',
    'x:suporte_armas',
  ],
  marco: [
    ['x:fogueira', 0, 3],
    ['x:carrinho', -3, -3],
    ['x:carrinho', 3, -3],
    ['x:barris_pilha', -5, -2],
    ['x:lenha', 5, -2],
    ['x:banco_pedra', -4, 2],
    ['x:escora', 0, -3],
  ],
  luz: [
    [255, 190, 110],
    [255, 220, 160],
  ],
};
CAV.mina_ouro = {
  ...MINA,
  tex: 'cav_ninho',
  beira: [
    'x:escora',
    'x:carrinho',
    'x:lampiao_chao',
    'x:lenha',
    'd:crates0',
    'x:barril_explosivo',
    'x:cristal_dourado',
    'x:tesouro',
    'x:estalagmites',
    'x:cristal_dourado',
    'x:esqueleto_sentado',
  ],
  marco: [
    ['x:cristal_dourado', -4, -3],
    ['x:cristal_dourado', 4, -3],
    ['x:tesouro', -2, -3],
    ['x:tesouro', 2, -3],
    ['x:carrinho', -5, 2],
    ['x:ch_moedas', 0, 2, 1.3],
    ['x:ch_moedas', 3, 1],
  ],
  luz: [
    [255, 205, 100],
    [255, 170, 80],
  ],
  salpico: ['#c8a040', '#7a5c38', '#e8c860'],
};
CAV.mina_gruta = {
  ...MINA,
  agua: 0.5,
  beira: [
    'x:cristal_roxo',
    'x:cristal_azul',
    'x:cristal_verde',
    'x:cristal_dourado',
    'd:pcry1',
    'd:bcry1',
    'd:gcry1',
    'x:escora',
    'x:carrinho',
    'x:lampiao_chao',
  ],
  marco: [
    ['x:cristal_gigante', 0, -3],
    ['x:en_cristais_mistos', -4, -3],
    ['x:en_cristais_mistos', 4, -3],
    ['x:cristal_verde', -5, 2],
    ['x:cristal_azul', 5, 2],
  ],
  luz: [
    [190, 130, 255],
    [110, 220, 255],
    [255, 200, 120],
  ],
  salpico: ['#7a5cb0', '#4a9ab8', '#2e2a36'],
};
CAV.mina_fogo = {
  ...MINA,
  tema: 'lava',
  tex: 'lava',
  agua: 0.75,
  canal: 0.35,
  beira: [
    'd:rcry0',
    'd:rcry1',
    'd:spikeR',
    'x:estalagmites',
    'x:escora',
    'x:carrinho',
    'x:braseiro_alto',
    'x:barril_explosivo',
    'x:coluna_quebrada',
  ],
  meio: ['x:ch_ossos', 'x:ch_rachadura', 'd:bones', 'x:ch_pedrinhas'],
  marco: [
    ['x:lz_fogueira_grande', -5, -2],
    ['x:lz_fogueira_grande', 5, -2],
    ['d:rcry1', -2, -3],
    ['d:rcry1', 2, -3],
    ['x:carrinho', -4, 2],
    ['x:ch_rachadura', 0, 2],
  ],
  luz: [
    [255, 110, 40],
    [255, 180, 90],
  ],
  salpico: ['#1c1412', '#6a3a24', '#d8501c'],
};
CAV.mina_raiz = {
  ...MINA,
  tex: 'cav_toca',
  agua: 0.45,
  beira: [
    'x:arvore_morta',
    'x:cogumelo_luz',
    'x:cogumelo_gigante',
    'x:pl_samambaia',
    'x:tronco_caido',
    'd:mushG',
    'd:mushP',
    'x:escora',
    'x:cogumelo_luz',
    'x:ovos_aranha',
  ],
  meio: ['x:ch_folhas_verdes', 'x:ch_ossos', 'x:ch_pedrinhas', 'x:ch_teia'],
  marco: [
    ['x:arvore_morta', 0, -3],
    ['x:cogumelo_gigante', -4, -3],
    ['x:cogumelo_gigante', 4, -3],
    ['x:cogumelo_luz', -5, 1],
    ['x:cogumelo_luz', 5, 1],
    ['x:pl_carnivora', 2, -3],
  ],
  luz: [
    [130, 255, 170],
    [120, 220, 255],
  ],
  salpico: ['#3c5a24', '#6b4a28', '#7a6a3a'],
};
CAV.mina_nucleo = {
  ...MINA,
  tema: 'abismo',
  tex: 'abismo',
  colunas: 0.5,
  beira: [
    'd:pcry0',
    'd:pcry1',
    'x:cristal_roxo',
    'x:coluna_arcana',
    'x:braseiro_roxo',
    'x:coluna_quebrada',
    'x:estatua_sombria',
    'x:gaiola_alma',
    'x:escora',
  ],
  meio: ['x:ch_rachadura', 'd:bones', 'x:ch_ossos', 'x:ch_pedrinhas'],
  marco: [
    ['x:cristal_gigante', 0, -3],
    ['x:estatua_sombria', -4, -3],
    ['x:estatua_sombria', 4, -3],
    ['x:braseiro_roxo', -2, -3],
    ['x:braseiro_roxo', 2, -3],
    ['x:es_golem', -6, 1, 0.8],
    ['x:es_golem', 6, 1, 0.8],
    ['x:ch_circulo_arcano', 0, 0, 0.6],
  ],
  luz: [
    [200, 110, 255],
    [150, 170, 255],
  ],
  salpico: ['#5a4880', '#2a2040', '#9a86c8'],
};
/* portal instável e expedição da guilda: o templo caído com mapa e nomes próprios */
CAV.portal = { ...CAV.abismo, andares: ['Além do Portal'], agua: 0.5 };
CAV.expedicao = { ...CAV.abismo, andares: ['Ruínas da Expedição'], agua: 0.35 };
/* sorteio fixo pela semente: o mesmo andar sai igual para todo mundo */
function semente(txt) {
  let a = 2166136261;
  for (let i = 0; i < txt.length; i++) a = Math.imul(a ^ txt.charCodeAt(i), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* quadros livres que dá para alcançar a partir de (x, y) */
function alcance(g, x, y) {
  const H = g.length,
    W = g[0].length,
    V = new Uint8Array(W * H),
    q = [x, y];
  let n = 1;
  V[y * W + x] = 1;
  while (q.length) {
    const b = q.pop(),
      a = q.pop();
    for (const [i, j] of [
      [a + 1, b],
      [a - 1, b],
      [a, b + 1],
      [a, b - 1],
    ])
      if (!V[j * W + i] && !'#T~cb'.includes(g[j][i])) {
        V[j * W + i] = 1;
        n++;
        q.push(i, j);
      }
  }
  return { V, n };
}
/* um andar: salões tortos ligados por túneis que serpenteiam */
function geraCaverna(W, H, txt, nSalas, o) {
  const R = semente(txt),
    ri = (a, b) => Math.floor(a + R() * (b - a + 1)),
    g = Array.from({ length: H }, () => Array(W).fill('#')),
    S = [],
    dentro = (x, y) => x > 1 && x < W - 2 && y > 3 && y < H - 3;
  for (let t = 0; S.length < nSalas && t < 5000; t++) {
    const fim = S.length === 0, // o salão do chefe entra primeiro, para sempre caber
      rx = fim ? 7 + R() : 3.7 + R() * 1.9,
      ry = fim ? 5 + R() * 0.6 : 3 + R() * 1.3,
      cx = fim ? ri(W - 13, W - 11) : ri(rx + 3, W - rx - 4),
      cy = ri(ry + 5, H - ry - 5),
      folga = t < 3000 ? 2.6 : 1.2;
    if (S.some(s => Math.abs(s.cx - cx) < s.rx + rx + folga && Math.abs(s.cy - cy) < s.ry + ry + folga)) continue;
    S.push({ cx, cy, rx, ry, fim });
  }
  S.sort((a, b) => (a.fim ? 1 : 0) - (b.fim ? 1 : 0) || a.cx + a.cy * 0.3 - (b.cx + b.cy * 0.3));
  const cava = (x, y, r) => {
    for (let j = Math.floor(y - r); j <= y + r; j++)
      for (let i = Math.floor(x - r); i <= x + r; i++)
        if (dentro(i, j) && (i - x) ** 2 + (j - y) ** 2 <= r * r + 0.4) g[j][i] = '.';
  };
  /* salão: contorno irregular, feito de três ondas */
  for (const s of S) {
    const f = [R() * 6, R() * 6, R() * 6];
    for (let y = Math.floor(s.cy - s.ry * 1.4); y <= s.cy + s.ry * 1.4; y++)
      for (let x = Math.floor(s.cx - s.rx * 1.4); x <= s.cx + s.rx * 1.4; x++) {
        const a = Math.atan2((y - s.cy) / s.ry, (x - s.cx) / s.rx),
          k = 1 + 0.13 * Math.sin(a * 2 + f[0]) + 0.1 * Math.sin(a * 3 + f[1]) + 0.07 * Math.sin(a * 5 + f[2]);
        if (((x - s.cx) / s.rx) ** 2 + ((y - s.cy) / s.ry) ** 2 <= k * k && dentro(x, y)) g[y][x] = '.';
      }
  }
  /* túnel: curva com um desvio para o lado e largura que muda */
  const tunel = (a, b) => {
    const dx = b.cx - a.cx,
      dy = b.cy - a.cy,
      L = Math.hypot(dx, dy) || 1,
      d = (R() < 0.5 ? -1 : 1) * Math.min(5, L * 0.26) * (0.5 + R() * 0.5),
      mx = (a.cx + b.cx) / 2 - (dy / L) * d,
      my = (a.cy + b.cy) / 2 + (dx / L) * d,
      f = R() * 6,
      n = Math.ceil(L * 2.2);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        u = 1 - t,
        w = Math.sin(t * Math.PI);
      cava(
        u * u * a.cx + 2 * u * t * mx + t * t * b.cx + Math.sin(t * L * 0.5 + f) * 0.8 * w,
        u * u * a.cy + 2 * u * t * my + t * t * b.cy + Math.cos(t * L * 0.45 + f) * 0.6 * w,
        1.25 + 0.45 * Math.sin(t * 9 + f),
      );
    }
  };
  for (let i = 1; i < S.length; i++) tunel(S[i - 1], S[i]);
  /* um atalho entre salões vizinhos, para dar para rodar o andar sem voltar */
  let elo = null;
  for (let i = 0; i < S.length; i++)
    for (let j = i + 2; j < S.length; j++) {
      const q = Math.hypot(S[i].cx - S[j].cx, S[i].cy - S[j].cy);
      if (!elo || q < elo.q) elo = { q, i, j };
    }
  if (elo) tunel(S[elo.i], S[elo.j]);
  /* arredonda e tira parede fina (o desenho da parede precisa de 3 quadros de altura) */
  const viz = (x, y) => {
    let n = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if ((i || j) && g[y + j][x + i] === '#') n++;
    return n;
  };
  for (let v = 0; v < 2; v++)
    for (let y = 4; y < H - 3; y++)
      for (let x = 2; x < W - 2; x++) if (g[y][x] === '#' && viz(x, y) <= 3) g[y][x] = '.';
  for (let v = 0; v < 3; v++)
    for (let x = 2; x < W - 2; x++)
      for (let y = 4; y < H - 3; y++) {
        if (g[y][x] !== '#' || g[y - 1][x] === '#') continue;
        let e = y;
        while (e < H && g[e][x] === '#') e++;
        if (e < H && e - y <= 2) for (let j = y; j < e; j++) g[j][x] = '.';
      }
  for (let y = 4; y < H - 3; y++)
    for (let x = 2; x < W - 2; x++) if (g[y][x] === '#' && g[y][x - 1] !== '#' && g[y][x + 1] !== '#') g[y][x] = '.';
  const A = S[0],
    B = S[S.length - 1],
    ini = [Math.round(A.cx), Math.round(A.cy)],
    chefe = [Math.round(B.cx), Math.round(B.cy)];
  {
    const { V } = alcance(g, ...ini);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === '.' && !V[y * W + x]) g[y][x] = '#';
  }
  const poe = (x, y, k) => g[y] && g[y][x] === '.' && ((g[y][x] = k), true),
    longe = (x, y, p, n) => Math.max(Math.abs(x - p[0]), Math.abs(y - p[1])) >= n;
  /* líquido e colunas: só ficam se todo o resto continuar ligado */
  const tenta = L => {
    const v = L.filter(([x, y]) => g[y] && g[y][x] === '.' && longe(x, y, ini, 3) && longe(x, y, chefe, 3));
    if (!v.length) return false;
    let livres = 0;
    for (const l of g) for (const k of l) if (k === '.') livres++;
    for (const [x, y, k] of v) g[y][x] = k;
    if (alcance(g, ...ini).n === livres - v.length) return true;
    for (const [x, y] of v) g[y][x] = '.';
    return false;
  };
  for (const s of S) {
    if (s !== A && R() < (o.agua || 0)) {
      const l = (R() < 0.5 ? -1 : 1) * s.rx * (0.25 + R() * 0.35),
        rx = 1.4 + R() * (s.fim ? 1.4 : 1),
        ry = 1 + R() * 0.8,
        cy = s.cy + (R() - 0.3) * s.ry * 0.7,
        L = [];
      for (let y = Math.floor(cy - 3); y <= cy + 3; y++)
        for (let x = Math.floor(s.cx + l - 4); x <= s.cx + l + 4; x++)
          if (((x - s.cx - l) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.85 + R() * 0.5) L.push([x, y, '~']);
      tenta(L);
    }
    if (R() < (o.colunas || 0) && s !== A) {
      const a = Math.round(s.rx * 0.58),
        b = Math.round(s.ry * 0.45);
      for (const [i, j] of s.fim
        ? [
            [-a, -b],
            [a, -b],
            [-a, b],
            [a, b],
          ]
        : [
            [-a, -b],
            [a, -b],
          ])
        tenta([[Math.round(s.cx) + i, Math.round(s.cy) + j, 'c']]);
    }
  }
  /* canal: o líquido corre encostado na parede de baixo dos túneis */
  if (o.canal)
    for (let y = 5; y < H - 3; y++)
      for (let x = 3; x < W - 4; x++) {
        let n = 0;
        const L = [];
        while (x + n < W - 3 && n < 9 && g[y][x + n] === '.' && g[y + 1][x + n] === '#' && g[y - 1][x + n] === '.') {
          L.push([x + n, y, '~']);
          n++;
        }
        if (n >= 3 && R() < o.canal) tenta(L);
        x += n;
      }
  g[ini[1]][ini[0]] = 'P';
  for (const [i, j] of [
    [-2, 0],
    [2, 0],
    [0, 2],
    [-1, 1],
    [1, 1],
  ])
    if (poe(ini[0] + i, ini[1] + j, 'X')) break;
  g[chefe[1]][chefe[0]] = 'B';
  /* bandos: cada salão tem o seu, mais cheio quanto mais fundo */
  const V = alcance(g, ...ini).V,
    nasce = (x, y) => V[y * W + x] && longe(x, y, ini, 5) && poe(x, y, 'm');
  S.forEach((s, i) => {
    if (!i) return;
    const n = 6 + Math.round((i / S.length) * 4);
    for (let k = 0, t = 0; k < n && t < 90; t++) {
      const a = R() * 6.283,
        d = Math.sqrt(R()) * 0.8,
        x = Math.round(s.cx + Math.cos(a) * d * s.rx),
        y = Math.round(s.cy + Math.sin(a) * d * s.ry);
      if (g[y] && longe(x, y, chefe, 2) && nasce(x, y)) k++;
    }
  });
  /* andar pequeno: completa os lugares, para o monstro não nascer sempre no mesmo ponto */
  for (
    let k = g.reduce((a, l) => a + l.filter(q => q === 'm').length, 0), t = 0;
    k < 28 && t < 400 && S.length > 1;
    t++
  ) {
    const s = S[1 + ((R() * (S.length - 1)) | 0)],
      x = Math.round(s.cx + (R() - 0.5) * 1.7 * s.rx),
      y = Math.round(s.cy + (R() - 0.5) * 1.7 * s.ry);
    if (g[y] && longe(x, y, chefe, 2) && nasce(x, y)) k++;
  }
  /* tochas nas paredes de frente */
  let ult = [];
  for (let y = 3; y < H - 3; y++)
    for (let x = 2; x < W - 2; x++)
      if (
        g[y][x] === '#' &&
        g[y - 1][x] === '#' &&
        '.m'.includes(g[y + 1][x]) &&
        g[y][x - 1] === '#' &&
        g[y][x + 1] === '#' &&
        R() < 0.3 &&
        !ult.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 8)
      ) {
        g[y][x] = 'T';
        ult.push([x, y]);
      }
  return g.map(r => r.join(''));
}
const FEITAS = {};
/* tem rocha maciça para a sala secreta (jogo/dungeon/secreta.js) abrir ao lado de algum corredor? */
function temBolso(L) {
  const H = L.length,
    W = L[0].length,
    ch = (x, y) => (L[y] && L[y][x]) || '!';
  for (let y = 4; y < H - 4; y++)
    for (let x = 2; x < W - 2; x++) {
      if (ch(x, y) !== '#' || ch(x, y - 1) !== '#' || ch(x, y + 1) !== '#') continue;
      for (const s of [1, -1]) {
        if (ch(x - s, y) !== '.' || ch(x - s, y - 1) === '#') continue;
        const x0 = s > 0 ? x + 1 : x - 6;
        let ok = true;
        for (let b = y - 3; b <= y + 3 && ok; b++)
          for (let a = x0 - 1; a <= x0 + 6; a++) if (ch(a, b) !== '#' && a !== x - s) ok = false;
        if (ok) return true;
      }
    }
  return false;
}
/* mapa do andar i (0 a 9) da caverna */
function mapaCaverna(id, i) {
  const k = id + ':' + i;
  if (FEITAS[k]) return FEITAS[k];
  let m;
  for (let t = 0; t < 8; t++) {
    m = geraCaverna(42 + i * 2, 30 + Math.floor(i / 2) * 2, 'cav160:' + k + (t || ''), 6 + (i >> 2), CAV[id] || {});
    if (!i || i === 9 || temBolso(m)) break;
  }
  return (FEITAS[k] = m);
}

/* mapa de um lugar com medidas próprias (covil e mina): fica guardado depois da primeira vez */
const mapaProprio = (k, W, H, n, id) => FEITAS[k] || (FEITAS[k] = geraCaverna(W, H, 'cav162:' + k, n, CAV[id] || {}));

export { CAV, mapaCaverna, mapaProprio, geraCaverna, alcance, semente };
