# Como criar uma dungeon em Reinos de Aldor

Este tutorial mostra, passo a passo, como adicionar uma dungeon nova ao jogo. Você não precisa saber programar: basta copiar um bloco, trocar alguns textos e desenhar o mapa com letras.

---

## 1. Onde ficam os arquivos

```
aldor/
├── index.html              ← a página do jogo
├── ESTRUTURA.md            ← o que cada pasta e arquivo faz
├── COMO_CRIAR_DUNGEON.md   ← este tutorial
├── assets/                 ← imagens e sons
├── css/                    ← aparência das telas
└── js/
    ├── data/
    │   ├── dungeons.js     ← AQUI você cria as dungeons
    │   ├── monsters.js     ← aqui ficam os monstros e chefes
    │   └── …               ← classes, itens, peixes, sementes, história, cidades
    └── core/ engine/ game/ ui/ adm/   ← motor do jogo (não precisa mexer)
```

> **Dica:** dá para fazer quase tudo deste tutorial sem abrir o código, pelo **modo ADM**: botão ADM → Editores → Editor de dungeons. Depois é só clicar em **Gerar código** e colar o bloco no `dungeons.js`.

Para criar dungeons você só vai editar **`js/data/dungeons.js`** e, se quiser monstros novos, **`js/data/monsters.js`**.

Use um editor de texto simples. O **VS Code** (gratuito) é o melhor, porque colore o código e mostra erros. O Bloco de Notas também funciona.

---

## 2. Como é uma dungeon

Abra `js/data/dungeons.js`. Você vai ver uma lista chamada `DUNGEONS = [ ... ]`. Cada dungeon é um bloco entre `{` e `},` assim:

```js
  {
    id: 'esgotos', nome: "Esgotos de Aurora", nivel: 1, tema: 'esgoto', nivelPorAndar: 1, killsPorAndar: 12, maxMonstros: 7,
    monstros: ["rato","morcego","ratazana"], chefe: 'arquirato',
    descricao: 'Túneis úmidos sob a cidade. Ótimo lugar para começar.',
    mapa: [
      '##############################',
      '#..........#####.............#',
      '#..P.X.....#####......m......#',
      '#...................m....B...#',
      '##############################',
    ],
  },
```

### O que cada campo faz

| Campo | O que é | Exemplo |
|---|---|---|
| `id` | Nome interno, único, sem espaços nem acentos | `'templo_sol'` |
| `nome` | Nome que aparece no jogo | `"Templo do Sol Negro"` |
| `nivel` | Nível mínimo para entrar e nível dos monstros no andar 1 | `2000` |
| `tema` | Visual do chão, paredes, tochas e neblina (veja a lista na seção 4) | `'lava'` |
| `nivelPorAndar` | Quanto o nível dos monstros sobe a cada andar | `20` |
| `killsPorAndar` | Quantos monstros derrotar para subir de andar | `18` |
| `maxMonstros` | Quantos monstros vivos ao mesmo tempo | `10` |
| `monstros` | Lista de monstros comuns (chaves de `monsters.js`) | `["demonio","balrog"]` |
| `chefe` | Chefe que aparece a cada 10 andares | `'dragao'` |
| `descricao` | Texto curto mostrado na janela de Dungeons | `'Um templo...'` |
| `evento` | (Opcional) para dungeons de evento | `{ mes: 12, escala: true }` |
| `mapa` | O desenho do andar 1, linha por linha | veja a seção 3 |
| `andares` | (Opcional) até 10 andares, cada um com mapa, nível e monstros próprios | veja a seção 3.5 |
| `mobs` | (Opcional) mudanças nos monstros **só nesta dungeon** | `{ orc: { hp: 3, cor: '#3fa0ff' } }` |

> **Como o nível funciona:** cada dungeon tem **10 andares**. O andar N exige o nível `nivel + (N - 1) × nivelPorAndar`, e os monstros dele têm esse nível.
> Exemplo: `nivel: 2000` e `nivelPorAndar: 20` → andar 1 = nível 2000, andar 5 = 2080, andar 10 (chefe) = 2180.
> Depois do andar 10 começa um **novo ciclo** (andares 11 a 20 usam os mesmos mapas, com monstros mais fortes). Não tem fim.

---

## 3. Desenhando o mapa

O mapa é uma lista de linhas de texto. Cada letra é um quadrado do chão (32×32 pixels no jogo).

### Legenda

| Letra | Significa |
|---|---|
| `#` | Parede |
| `.` | Chão |
| `~` | Líquido (água, lava, veneno, conforme o tema). Não dá para andar |
| `P` | **Ponto de início** do jogador (obrigatório, só 1) |
| `X` | **Portal de saída**: andar em cima dele volta para a cidade (obrigatório, coloque perto do `P`) |
| `m` | Ponto onde os monstros nascem (coloque **vários**, espalhados) |
| `B` | Onde o **chefe** aparece (obrigatório, só 1, de preferência numa sala grande) |
| `T` | Tocha na parede. Use numa parede `#` que tenha chão logo **abaixo** dela |
| `b` | Braseiro aceso no chão (bloqueia a passagem) |
| `c` | Coluna de pedra (bloqueia a passagem) |
| `o` | Decoração aleatória do tema (barris, cristais, ossos…) |
| `,` | Chão com detalhe (ossos ou pedrinhas). Dá para andar |

### Regras importantes

1. **Todas as linhas devem ter o mesmo tamanho.** Se uma linha for menor, o resto vira parede.
2. **Cerque tudo com `#`**: a primeira e a última linha, e a primeira e a última coluna, devem ser paredes.
3. Deixe **2 ou 3 linhas de parede no topo**: as paredes ganham uma "face" de tijolos de 2 quadrados de altura, e fica mais bonito.
4. Corredores com **3 quadrados de largura** ficam melhores para lutar.
5. Garanta que **todas as salas estão ligadas** ao `P`. O herói precisa conseguir andar até os `m` e o `B`.
6. Cada linha fica entre aspas simples `'...'` e termina com vírgula `,`.

### Exemplo pequeno e completo

```js
    mapa: [
      '##################################',
      '##################################',
      '####T###T###T########T####T####T##',
      '###..........######..............#',
      '###..P...X...######....m....m....#',
      '###..........######..............#',
      '###....................,....c....#',
      '###..........######..m......~~...#',
      '###..o.......######.........~~...#',
      '###########...#########...########',
      '###########...#########...########',
      '######T###T...T###T####...T###T###',
      '######.................b.....b####',
      '######..m......m.....m..........##',
      '######.........c.......B......####',
      '######..m..............m.......###',
      '######.................b.....b####',
      '##################################',
    ],
```

> Dica: escreva o mapa num editor com **fonte monoespaçada** (todas as letras com a mesma largura), como o VS Code. Assim fica fácil alinhar as colunas.

---

## 3.5. Os 10 andares

Se você não escrever `andares`, o jogo cria os andares 2 a 10 sozinho, cada um com um mapa diferente. Para controlar um andar, adicione a lista `andares` (o primeiro item é o andar 1, o segundo é o andar 2…). Tudo é opcional:

```js
andares: [
  /* andar 1 */ { nome: 'Entrada' },
  /* andar 2 */ { nome: 'Túneis', nivel: 5, forca: 1.2, monstros: ['rato', 'orc'] },
  /* andar 3 */ { kills: 20, mobs: { orc: { hp: 2 } }, mapa: [ '#####…', '…' ] },
  // …até o andar 10
],
```

| Campo do andar | O que é |
|---|---|
| `nome` | Nome que aparece ao entrar no andar |
| `nivel` | Nível mínimo para entrar (e nível dos monstros) |
| `forca` | Multiplica vida e ataque dos monstros (1 = normal, 1.5 = 50% mais fortes) |
| `kills` | Monstros para derrotar antes de descer |
| `monstros` | Lista de monstros só deste andar (vazio = usa os da dungeon) |
| `chefe` | Chefe deste andar (só conta no andar 10) |
| `mobs` | Mudanças nos monstros só neste andar, igual ao `mobs` da dungeon |
| `mapa` | Mapa deste andar (sem ele o jogo gera um) |

O andar 10 é sempre o do chefe: o mapa dele precisa ter o `B`.

### Mudar um monstro só nesta dungeon

Use `mobs` com a chave do monstro e só os campos que mudam:

```js
mobs: { orc: { n: 'Orc dos Esgotos', hp: 3, atk: 1.5, cor: '#5bd06a' } },
```

No modo ADM: **Monstros → Onde vale a mudança → Só em: (dungeon)** e escolha o andar.

---

## 4. Temas disponíveis

| `tema` | Visual |
|---|---|
| `esgoto` | Tijolos úmidos, musgo, gosma verde, tochas verdes |
| `floresta` | Ruínas de pedra com musgo, água, tochas laranja |
| `caverna` | Terra e pedra marrom, água escura |
| `cripta` | Lajes roxas com runas, tochas verdes fantasmagóricas |
| `pantano` | Lama, veneno verde brilhante, névoa verde |
| `mina` | Pedra cinza, terra, tochas amarelas |
| `gelo` | Lajes de gelo, geada, água congelante, tochas azuis |
| `lava` | Basalto com rachaduras brilhantes, rios de lava |
| `abismo` | Lajes negras com runas roxas, vazio |
| `cristal` | Pedra azul-petróleo, runas cianas, líquido brilhante |
| `natal` | Neve, tijolos vermelhos, clima festivo |

Criar um **tema novo** (outras texturas) exige gerar imagens com o script Python do projeto. Se quiser um, me peça que eu faço.

---

## 5. Escolhendo monstros

Use as **chaves** (nomes da esquerda) que já existem em `js/data/monsters.js`:

| Faixa | Monstros comuns | Chefes |
|---|---|---|
| Esgotos | `rato`, `morcego`, `ratazana` | `arquirato` |
| Floresta | `lobo`, `lobo_cinza`, `javali` | `lobo_alfa` |
| Goblins | `goblin`, `kobold`, `orc` | `orc_chefe` |
| Mortos-vivos | `esqueleto`, `zumbi`, `mumia` | `rei` |
| Pântano | `lagarto`, `sapo`, `cogumelo` | `lamia` |
| Minas | `minotauro`, `golem`, `troll` | `minotauro_rei` |
| Gelo | `elemental_gelo`, `golem_gelo`, `esqueleto_gelo` | `gigante_gelo` |
| Fogo | `demonio`, `elemental_fogo`, `esqueleto_fogo` | `balrog` |
| Abismo | `vampiro`, `gargula`, `observador` | `serafim` |
| Dragões | `draconiano`, `gargula_negra`, `cavaleiro_caos` | `dragao` |
| Natal | `floco`, `urso_polar` | `krampus` |

Você pode **misturar** monstros de faixas diferentes. Os atributos sempre se ajustam ao nível da dungeon, então um `rato` numa dungeon de nível 5000 também é nível 5000.

### Criando um monstro novo

No fim da lista `MONSTERS` em `js/data/monsters.js`, antes do `};`, adicione uma linha:

```js
  cavaleiro_sombrio: { n: 'Cavaleiro Sombrio', spr: 'st:chaos_warrior', hp: 1.4, atk: 1.3, def: 1.3, xp: 1.3, gold: 1.2, spd: 460, aspd: 1300 },
```

| Campo | O que é |
|---|---|
| `n` | Nome exibido |
| `spr` | Desenho do monstro (veja a lista abaixo) |
| `hp`, `atk`, `def` | Vida, ataque e defesa. `1` = normal, `1.5` = 50% a mais |
| `xp`, `gold` | Experiência e ouro que dá. `1` = normal |
| `spd` | Milissegundos por passo. Menor = mais rápido (300 a 700) |
| `aspd` | Milissegundos entre ataques (1000 a 1600) |
| `scale` | (Opcional) tamanho. `1.5` = 50% maior |
| `range` + `shot` | (Opcional) ataque à distância: `range: 4, shot: 'fireShot'` (`poisonShot`, `iceShot`, `fireShot`, `shadowShot`) |
| `fly` | (Opcional) `fly: 1` faz o monstro flutuar |
| `tint` | (Opcional) cor da aura, ex.: `'#ff3d3d'` |

**Desenhos disponíveis para `spr`:**

- Personagens com animação de ataque, `'lpc:NOME'`: `rato`, `lobo`, `lobo_alfa`, `javali`, `goblin`, `orc`, `orc_chefe`, `esqueleto`, `esqueleto_gelo`, `esqueleto_fogo`, `zumbi`, `zumbi_putrido`, `rei`, `lagarto`, `lagarto_dragao`, `minotauro`, `minotauro_rei`, `troll`, `vampiro`, `vampiro_lorde`, `demonio`, `krampus`
- Criaturas, `'st:NOME'`: `bat`, `giantrat`, `archrat`, `wolf`, `kobold`, `giant_kobold`, `mummy`, `royal_mummy`, `frogman`, `poison_shroom`, `lamia`, `naga`, `stone_golem`, `ice_elemental`, `ice_golem`, `ice_giant`, `killer_snowflake`, `fire_elemental`, `imp`, `fire_demon`, `balrog`, `beholder`, `elder_beholder`, `gargoyle`, `dark_gargoyle`, `dark_angel`, `chaos_warrior`, `red_dragon`, `bone_dragon`, `green_dragon`, `twin_head_dragon`, `polar_bear`, `old_ent`

### Criando um chefe novo

Um chefe é um monstro com o campo `boss`, que lista os ataques especiais:

```js
  dragao_osso: { n: 'Morthrax, o Dragão de Ossos', spr: 'st:bone_dragon', hp: 1, atk: 1, def: 1, xp: 1, gold: 1, spd: 560, aspd: 1500, scale: .9, tint: '#c8f0ff',
    boss: [
      { k: 'circle', every: 4000, rad: 2.6, mult: 2.6 },
      { k: 'rain',   every: 7000, n: 8, rad: 1.5, mult: 2.0 },
      { k: 'ring',   every: 10000, rad: 4, mult: 2.4 },
      { k: 'summon', every: 12000, n: 3 },
    ] },
```

| Ataque `k` | O que faz |
|---|---|
| `circle` | Círculo vermelho sob o jogador que explode depois de 1,3 s (dá para desviar) |
| `ring` | Onda em volta do próprio chefe |
| `rain` | `n` círculos pequenos espalhados perto do jogador |
| `summon` | Invoca `n` monstros comuns da dungeon |

`every` = intervalo em milissegundos, `rad` = raio em quadrados, `mult` = força do golpe.
O chefe já ganha automaticamente 24× a vida e 1,5× o ataque de um monstro comum do mesmo nível.

---

## 6. Passo a passo para adicionar a dungeon

1. Abra `js/data/dungeons.js`.
2. Vá até o fim da lista, logo antes da linha `];`.
3. Copie um bloco inteiro de outra dungeon (de `{` até `},`) e cole ali.
4. Troque `id` e `nome` (o `id` não pode repetir).
5. Ajuste `nivel`, `tema`, `monstros`, `chefe` e `descricao`.
6. Desenhe o `mapa` seguindo as regras da seção 3.
7. Salve o arquivo.
8. Abra o jogo e clique em **Dungeons**. A nova dungeon aparece na lista, em ordem.

### Exemplo de dungeon nova, completa

```js
  {
    id: 'templo_sol', nome: "Templo do Sol Negro", nivel: 2000, tema: 'lava', nivelPorAndar: 20, killsPorAndar: 18, maxMonstros: 10,
    monstros: ["demonio","esqueleto_fogo","cavaleiro_caos"], chefe: 'balrog',
    descricao: 'Sacerdotes do fogo guardam um sol que nunca nasce.',
    mapa: [
      '##################################',
      '##################################',
      '####T###T###T########T####T####T##',
      '###..........######..............#',
      '###..P...X...######....m....m....#',
      '###..........######..............#',
      '###....................,....c....#',
      '###..........######..m......~~...#',
      '###..o.......######.........~~...#',
      '###########...#########...########',
      '###########...#########...########',
      '######T###T...T###T####...T###T###',
      '######.................b.....b####',
      '######..m......m.....m..........##',
      '######.........c.......B......####',
      '######..m..............m.......###',
      '######.................b.....b####',
      '##################################',
    ],
  },
```

---

## 7. Dicas de equilíbrio

- Mantenha a sequência de níveis crescente: 1, 10, 25, 50, 100, 200, 400, 700, 1000, 1500… As próximas poderiam ser 2000, 3000, 5000, 8000, 12000…
- `nivelPorAndar` alto deixa a dungeon difícil rápido. Use cerca de 1% do `nivel` (nível 2000 → 20).
- `killsPorAndar` entre 12 e 20 dá um bom ritmo.
- `maxMonstros` entre 7 e 12. Mais do que isso pode pesar em celulares.
- Mapas entre 40×28 e 60×40 quadrados funcionam bem.

---

## 8. Se algo der errado

Se o jogo ficar com a tela preta ou parar de carregar, quase sempre é um erro de digitação. Confira:

- Faltou uma **vírgula** no fim de uma linha ou de um bloco `},`.
- Faltou fechar **aspas** `'` ou **colchetes** `]`.
- Usou um `id` de monstro que não existe (confira a grafia em `monsters.js`).
- O mapa não tem `P` ou nenhum `m` (o do andar 10 precisa do `B`).

Para ver o erro exato: no navegador, aperte **F12** e abra a aba **Console**. A mensagem em vermelho mostra o arquivo e a linha do problema.

---

## 9. Mandando o código de volta

Quando terminar, compacte a pasta inteira do jogo (botão direito → **Compactar** / **Enviar para → Pasta compactada**) e envie o `.zip` na conversa. Eu coloco tudo de volta no jogo publicado e sigo com as próximas melhorias.
