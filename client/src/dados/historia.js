import './classes/focos.js'; // ordem de carga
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

export { STORY };
