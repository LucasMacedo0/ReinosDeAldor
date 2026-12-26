> Este é o histórico do jogo por versão. Os caminhos `js/...`, `css/...` e `src/...` são de antes da v111.
> Para achar o arquivo de hoje, use [MAPA_ARQUIVOS.md](MAPA_ARQUIVOS.md). A organização atual está em [ARQUITETURA.md](ARQUITETURA.md).

# Estrutura do código — Reinos de Aldor

O jogo é feito de arquivos simples (HTML, CSS e JavaScript), sem instalação. Cada arquivo cuida de uma coisa só. Os arquivos são carregados na ordem que aparece no fim do `index.html`.

```
aldor/
├── index.html            ← só a estrutura das telas; carrega os CSS e os JS
├── manifest.webmanifest  ← dados do app instalável (nome, ícone)
├── sw.js                 ← deixa o jogo instalável e mais rápido
├── ESTRUTURA.md          ← este arquivo
├── COMO_CRIAR_DUNGEON.md ← tutorial de dungeons e andares
│
├── css/
│   ├── base.css          ← cores (variáveis), fontes, botões, molduras
│   ├── telas.css         ← carregamento, login, escolha e criação de personagem
│   ├── hud.css           ← barra de cima, painel lateral, barra de habilidades, chat
│   ├── janelas.css       ← janelas (mochila, forja, roda, missões, pets…)
│   ├── recursos.css      ← pescaria, história, tutorial, viagem, andares
│   └── adm.css           ← painel e editores do modo ADM
│
├── js/
│   ├── lib/pixicons.js   ← mapa dos ícones em pixel art (gerado automaticamente)
│   ├── core/             ← regras sem desenho
│   │   ├── util.js       ← funções pequenas (números, sorteios, formatação)
│   │   ├── stats.js      ← fórmulas de nível, atributos e força dos monstros
│   │   ├── items.js      ← como os itens são criados e valem
│   │   ├── account.js    ← contas, personagens e salvamento
│   │   └── missions.js   ← missões diárias, semanais e de login
│   ├── data/             ← CONTEÚDO DO JOGO (o que você mais vai editar)
│   │   ├── classes.js    ← classes, especializações, habilidades e rodas
│   │   ├── monsters.js   ← monstros e chefes
│   │   ├── items.js      ← itens, gemas, pets, materiais, receitas, lojas
│   │   ├── dungeons.js   ← dungeons e seus 10 andares
│   │   ├── floors.js     ← pisos que o editor pinta nas cidades
│   │   ├── fish.js       ← peixes, varas e iscas
│   │   ├── farm.js       ← sementes da horta e receitas novas
│   │   ├── story.js      ← capítulos da história
│   │   ├── sprites_custom.js ← desenhos de monstros importados
│   │   ├── icones.js     ← liga cada item ao seu ícone (formato pelo nome, cor pelo material)
│   │   └── cities/       ← uma cidade por arquivo (porto.js, nevalia.js, casa.js)
│   ├── engine/           ← motor: desenho, som e controles
│   │   ├── state.js      ← variáveis globais (mapa atual, entidades, câmera)
│   │   ├── audio.js      ← música e efeitos sonoros
│   │   ├── loader.js     ← carrega imagens
│   │   ├── look.js       ← monta e pinta a roupa dos personagens
│   │   ├── sprites.js    ← desenha personagens e monstros
│   │   ├── objects.js    ← objetos do mapa (girar, espelhar, cor)
│   │   ├── ground.js     ← chão das cidades e transições entre pisos
│   │   ├── fx.js         ← efeitos de magia e partículas
│   │   ├── render.js     ← desenha um quadro da tela
│   │   ├── loop.js       ← laço principal (60 vezes por segundo)
│   │   └── input.js      ← teclado (atalhos), mouse e toque
│   ├── game/             ← regras do mundo
│   │   ├── cities.js     ← cidades: formato dos dados e montagem do mapa
│   │   ├── maps.js       ← mapas de dungeon, colisão e caminhos
│   │   ├── floors.js     ← os 10 andares e o gerador de mapas
│   │   ├── travel.js     ← entrar em cidades e dungeons
│   │   ├── monsters.js   ← inteligência dos monstros e chefes
│   │   ├── combat.js     ← dano, morte, subir de andar
│   │   ├── skills.js     ← habilidades e poções
│   │   ├── player.js     ← movimento e modo idle
│   │   ├── loot.js       ← itens que caem, venda e desmonte automáticos
│   │   ├── progress.js   ← experiência e níveis
│   │   ├── gather.js     ← mineração e ervas
│   │   ├── fishing.js    ← pescaria (minigame)
│   │   ├── farm.js       ← horta
│   │   ├── allies.js     ← pets (e evolução), aliados e cidadãos
│   │   ├── story.js      ← andamento da história
│   │   └── weather.js    ← dia, noite e clima
│   ├── ui/               ← telas e janelas (uma por arquivo)
│   ├── adm/              ← modo ADM (só para contas ADM)
│   │   ├── base.js, commands.js, panel.js, accounts.js
│   │   ├── editor_city.js     ← editor da cidade
│   │   ├── editor_dungeon.js  ← editor de dungeons e andares
│   │   ├── editor_monster.js  ← editor de monstros (global, por dungeon, por andar)
│   │   ├── sprite_import.js   ← imagem → monstro em pixel art
│   │   ├── theme.js           ← cores da interface
│   │   └── draw.js            ← desenho do ADM na tela
│   └── main.js           ← começa o jogo
│
└── assets/
    ├── city.jpg, city_atlas.png, city.json ← Vila Aurora e todos os objetos
    ├── floors/floors.jpg  ← texturas dos pisos
    ├── dungeon/           ← temas das dungeons
    ├── chars/             ← personagens (camadas que trocam de cor) e NPCs
    ├── mon/               ← monstros, chefes e pets (folhas "m3" + meta.json)
    ├── ui/icones.png      ← todos os ícones (itens, habilidades e interface)
    ├── custom/            ← imagens de monstros que você importar
    ├── audio/music, audio/sfx ← músicas e efeitos sonoros
    └── icons/             ← ícone do app
```

## Onde mexer para cada coisa

| Quero… | Arquivo | Ou no modo ADM |
|---|---|---|
| Criar ou mudar uma dungeon e seus andares | `js/data/dungeons.js` | Editores → Editor de dungeons |
| Criar ou mudar um monstro | `js/data/monsters.js` | Monstros |
| Mudar um monstro só numa dungeon | campo `mobs` da dungeon | Monstros → "Só em: …" |
| Editar uma cidade | `js/data/cities/<cidade>.js` | Editores → Editor da cidade → Gerar código |
| Criar uma cidade nova | arquivo novo em `js/data/cities/` + linha no `index.html` | Editor da cidade → Cidade → Criar cidade nova |
| Mudar as cores da interface | `css/base.css` (primeira linha) | Editores → Cores da interface |
| Peixes, varas, iscas | `js/data/fish.js` | — |
| Sementes da horta | `js/data/farm.js` | — |
| História | `js/data/story.js` | — |

## Imagens de monstros (importar)

Funcionam: **PNG com fundo transparente** (melhor), JPG/WEBP/PNG com **fundo de uma cor só**, GIF (só o 1º quadro). Um monstro inteiro por imagem, de frente ou de lado, entre 64 e 1024 px. Também aceita folha pronta **3×4 do Stendhal** ou **LPC 64×64**.

Depois de importar: **Baixar PNG** → coloque em `assets/custom/`, e cole a linha do **Gerar código** em `js/data/sprites_custom.js`. No monstro, use o desenho `cu:nome`.

## Salvar no navegador × gerar código

- **Salvar** guarda a mudança só neste navegador (bom para testar).
- **Gerar código** mostra o texto para colar no arquivo. Assim a mudança fica no jogo para todo mundo.

## Arte e som — tudo original

Toda a arte, a música e os efeitos sonoros do jogo foram feitos para ele, por programa (nada de terceiros; só as fontes Cinzel e Nunito Sans, de licença livre OFL).

- **Personagens, monstros, objetos e ícones**: cada um é montado como um pequeno modelo 3D (esferas, cones, caixas), iluminado e desenhado em pixel art com contorno. Os programas ficam fora do jogo, na pasta `arte/r3d/`:
  `chars3d.py` (classes e NPCs), `mons.py` (monstros, chefes e pets), `props3d.py` (casas, árvores, objetos), `icons3d.py` + `icons_misc.py` + `icons_ui.py` (ícones).
- **Cidade, pisos e dungeons**: texturas geradas por código (`build/build_city2.py`, `build_floors2.py`, `build_dungeon2.py`).
- **Músicas e sons**: compostos e sintetizados por código (`arte/som/music.py` e `arte/som/sfx.py`).

### Folha de monstro "m3"
Quadros quadrados (`fw` em `assets/mon/meta.json`). Linhas 0–3: andar (cima, esquerda, baixo, direita; coluna 0 = parado). Linhas 4–7: ataque. Linha 8: morte. `ns` é a escala em que a folha foi desenhada (o jogo desenha 1:1 quando `scale` do monstro é igual a `ns`).

## Novidades da versão 9

| Recurso | Arquivo | Como funciona |
|---|---|---|
| Fantoches de treino + medidor de dano | `js/game/dummies.js` | 3 bonecos imortais na praça de Aurora. Em outra cidade, use `fantoches: [[x, y], ...]` na definição da cidade. |
| Comparação de itens | `js/ui/bag.js` (`itemDiff`, `showItemTip`) | Passe o mouse num item: verde melhora, vermelho piora em relação ao equipado. |
| Magias novas | `js/engine/fx.js` (`emberFloor`, `skyBolt`, `freezeGround`) | Brasas no chão, raio que ilumina a tela, chão congelado que deixa monstros lentos. |
| Dungeons vivas | `js/game/maps.js` (`decoAnim`), `js/engine/objects.js` (`drawObjAnim`), `render.js` (`liquidBubbles`) | Cristais pulsam, teias balançam, tochas tremem, líquidos borbulham. |
| Tela de entrada | `js/ui/title.js` + `assets/castelo.png` | Castelo noturno, lua, estrelas, nuvens e vagalumes. |
| Interior das casas | `js/game/interior.js` | Clique numa casa ou pare na porta e aperte para cima. A casa perto do Mestre Hiro é a taverna. Móveis em `HOUSE_SETS`. |
| Cassino | `js/ui/casino.js` | Dados, 21 e roleta com fichas (1 ficha = 10 ouro). Sem dinheiro real. |
| Minas em camadas | `js/game/mines.js` | 10 camadas (`MINE_LAYERS`): minério e monstros por camada. Entrada pela Durga. |
| Cosméticos | `js/game/cosmetics.js` | Asas, auras, chapéus e rastros (`COSM`), comprados com fichas. Menu → Cosméticos. |
| Rosto e penteados | `js/engine/look.js`, `js/ui/create.js`, `assets/chars/faces_meta.json` | 4 estilos de olhos + cor, sobrancelhas, 3 cicatrizes, 4 tatuagens e 16 penteados. |
| Arena 1×1, 3×3, 5×5 | `js/game/arena.js` | Heróis controlados pelo computador (`AR_CLS`). Acesso: janela Dungeons → Arena. PvP entre jogadores precisa de servidor. |

Arte nova: `ferramentas_arte/r3d/extras3d.py` (móveis, cassino, mina, fantoche, castelo → `assets/extra.png`) e `faces.py` (olhos, marcas e penteados).

## Magias 2D animadas (versão 12)

- `assets/fx/fx_l.png` + `fx.json`: quadros em tons de cinza (explosão, cortes, faíscas, raio, onda, pilar de luz, círculos mágicos, vórtice, névoa, redemoinho, escudo, rachadura e projéteis). O jogo pinta cada um com uma paleta (`FXPAL` em `js/engine/fxanim.js`): fogo, arcano, gelo, sagrado, sombra, roxo, veneno, sangue, aço, natureza, lua, terra.
- `assets/fx/fx_c.png`: efeitos já coloridos (espinhos de gelo, lança de osso, estilhaço de gelo).
- `js/engine/fxanim.js`: `anim(nome, x, y, { pal, sc, rot, life, layer, follow })` toca um efeito; os projéteis usam os sprites automaticamente (`PSPR`).
- `js/engine/fxspells.js`: o visual de cada habilidade de cada classe. Para mudar uma magia, edite a linha dela aqui.
- Para redesenhar os quadros: `python3 ferramentas_arte/fx/fxgen.py jogo/assets/fx`.

Roda de habilidades: todas as classes têm velocidade de ataque e de movimento (anel 1: Agilidade e Passos Leves; anel 2: Ritmo de Combate e Vento nos Pés; anel 3: Frenesi e Asas de Hermes). A velocidade de movimento vai até +120%.

## v16 — grande atualização
- **Habilidades por especialização**: `js/data/specskills.js` (10 por especialização, sem repetir) + efeitos em `js/engine/fxspells2.js`. Guerreiro mantém as dele (classes.js).
- **Roda**: ícones vetoriais por atributo, arco de progresso, animações ao clicar e upar (`js/ui/wheel.js`).
- **Míticos**: não caem mais; Forja → aba "Forja Mítica" (Lendário → Mítico) ou Bigorna nível 5 na casa (`js/ui/forge.js`).
- **Mochila**: busca, filtro por tipo e raridade, ordenar, "▲ Melhores", selecionar vários, travar 🔒, venda rápida configurável. 100 lugares (`js/ui/bag.js`).
- **Lojas**: `js/data/shops.js` (SHOPS_BASE), 6 vendedores novos na Vila Aurora (cities.js, AURORA_NPCS2). Editor ADM: `js/adm/shop_editor.js`.
- **Casa própria**: `js/game/house.js` — placa com o nome do dono, modo Construir, móveis (Vesna), conforto = bônus de XP/ouro, 5 níveis de residência, estações (Bigorna, Caldeirão, Fornalha, Altar, Baú, Cama).
- **Mineração**: pedreira da cidade AFK (também com o jogo fechado, 35%) e Sala de Mineração manual (minas com monstros). Picaretas no Bento.
- **ADM**: editor de dungeon com "Visual do jogo" e "Editar no mapa (ao vivo)" (`js/adm/dun_live.js`); aba Fantoches no editor da cidade; NPC com função "Loja configurável".
- **Chat**: `js/ui/chat.js` — Local (14 quadros), Global, Grupo, Sistema; balões de fala; "/" só é comando para o ADM; retorno dos comandos em aviso, fora do chat. Rede: BroadcastChannel entre abas; WebSocket se `localStorage['aldor-server']` tiver um endereço.
- **Grupo**: `js/game/party.js` — até 5, aventureiros do computador, XP dividida, Modo Heroico.
- **Cidade**: estruturas novas (AURORA_OBJ2): acampamento, jardim do templo, feira, pátio da mineração, praça leste.
- **Telas**: `css/ui2.css` (molduras, animações, folha no celular); botão Arena no topo; grade de atalhos no Menu.

## v17
- **Asas**: cada asa gira a partir das costas (bate de verdade), mais rápido andando; o herói voa baixinho (7 a 14 px) com sombra menor (`js/game/cosmetics.js`, `drawWingSprite`).
- **Armas novas** (camadas `*_arma.png` dos dois corpos), feitas com `ferramentas_arte/r3d/weapons2.py` (`python3 weapons2.py prev` para ver, `build` para refazer).
- **Mochila nova**: boneco no centro com os 7 espaços em volta, cartões de atributos, barra de capacidade, grade com espaços vazios, painel de detalhes fixo (`js/ui/bag.js`, estilos em `css/ui2.css`).

## v18
- **Montarias** (`js/game/mounts.js`, arte em `assets/cos/m_*.png` feita com `ferramentas_arte/cos/montarias.py`): 13 montarias, 6 voadoras com as asas do jogo. Só na cidade, +35% a +62% de velocidade. Menu → "Montar / descer".
- **Animais** (`js/game/farm_animals.js`, arte `assets/farm/` feita com `ferramentas_arte/cos/animais.py`): cercado em Sua Casa, galinha/ovelha/vaca/porco, produção pelo relógio real, Celeiro, 4 receitas novas de culinária.
- **Armadura visível** (`effLook` em `js/engine/look.js`): peito, calça, bota e amuleto mudam as cores conforme a raridade; elmo mostra o capacete; épico+ solta brilho. Menu → "Armadura aparece no visual".
- **Auto-caminho**: busca e distância na lista de NPCs, lista "Ir até" no Mapa, trilha dourada até o destino.
- **Avisos** (`js/ui/notify.js`): horta pronta, animais com produto e mineração AFK com 12 h. Menu → "Avisos no celular".

## v19 — online, contas e habilidades
- **Servidor** (repositório GitHub `ReinosDeAldor`: `src/worker.js`, `wrangler.jsonc`): Cloudflare Workers + banco D1 + sala online (Durable Object). Contas com e-mail/login/senha, senha com PBKDF2, sessão por cookie seguro, salvamento na nuvem. A primeira conta criada vira ADM.
- **Rede no jogo** (`js/net/boot.js`, `cloud.js`, `online.js`): detecta se está no servidor; sem servidor o jogo funciona offline como antes. Online: ver outros jogadores, chat local/global/grupo, grupo, fila de PvP com nível igualado (100) e ranking.
- **ADM ao vivo**: salvar em qualquer editor (dungeon, cidade, loja, monstro) grava no servidor e vale para todos, sem copiar código.
- **Habilidades** (`js/ui/skills_ui.js`): tela com as habilidades da classe/especialização, dano, descrição, e barra 1–0 para arrastar ou trocar.
- **Dungeons**: escolha do andar por número (− / +), andares nunca alcançados ficam bloqueados.
- **Arena**: aba PvP online e aba Treino contra bots (nível, grau do set, refino, classe e especialização), sem recompensa.
- **Magias em área** com alvo agora caem no alvo, não no personagem.
- **Login**: abas Entrar / Criar conta e botão "Instalar o jogo".

## Versão 30
- **js/net/social.js** vida online: menu do jogador, amigos, mensagens, denúncia, código de presente, emotes, chefe da cidade, eventos e mundo ao vivo (`worldLive`).
- **js/game/macro.js** macro de habilidades e seleção de alvo (Tab, Shift+Tab, V, clique com folga).
- **js/adm/live.js** abas do ADM: Servidor, Eventos, Códigos, Denúncias (com suspeitas de trapaça).
- **js/data/classes2.js** Monge, Invocador e habilidades próprias das 3 especializações do Guerreiro.
- **js/engine/fx3.js + skfx.js** motor e receitas dos efeitos (uma receita por habilidade, em `SKFX`).
- **js/data/pvpbal.js** balanceamento do PvP. Para refazer: `node ferramentas/pvp_sim.mjs ajustar`.
- **js/game/floors.js** `KILLS_MIN` = monstros por andar (50) e `maxMon()` = quantos vivos ao mesmo tempo.
- **Servidor (src/worker.js)** `checkChar` confere cada salvamento (ouro, nível, itens); tabelas friends, codes, code_uses, grants, reports, flags, admlog.
- Montarias removidas (as fichas gastas voltam para o jogador).

## v31 · mapa novo, desempenho e visual
- **Arte do mapa**: `ferramentas_arte/pintura/` (C + Python). `montar.py <assets>` remonta os atlas. Um retângulo do atlas pode ter 8 números `[x,y,w,h,padL,padT,padR,padB]`: as folgas são o que passa da caixa lógica (copa, sombra). `rFull` devolve o recorte inteiro; `objBox` a caixa lógica.
- **`js/engine/rapido.js`**: carimbos prontos de luz, brilho, sombra e texto. Não use `shadowBlur`, `filter` nem `createRadialGradient` por quadro; peça um carimbo. Para o HUD use `poe/poeH/larg`, que só mexem na página quando o valor muda.
- **Luz**: `render.js` faz luz, brilho, névoa e vinheta num único passo em baixa resolução. `GFX_LV` limita os pixels por qualidade.
- **`js/engine/look.js`**: as camadas do personagem carregam aos poucos; `buildLook` devolve um canvas com `.pronto`. Camada que falha é pulada (o herói nunca some).
- **Trajes**: dados em `js/data/trajes.js`, arte em `assets/trajes/`, tela em `js/ui/guardaroupa.js`, entradas na cidade em `js/game/entradas.js`, inspecionar em `js/net/inspecionar.js`.

## v32 · Raide e Batalha 5×5
- **Servidor**: `src/partidas.js` (classe `Partidas`), dono da vida do chefe, fases, selos, golpe dividido, cura, placar, torres e bandeiras. O cliente só envia posição, dano (com teto por segundo) e a própria vida.
- **Cliente**: `js/net/partidas.js` (sala, mapas, avisos no chão, painel `#ptH`, relatório).
- **Regras**: a raide só começa com 5 ou 10 contas reais. Limite de 12 min; 5 ou 6 revividas do time; prêmio exclusivo uma vez por semana em cada modo. Quem cai da internet tem 90 s para voltar. A batalha com prêmio exige 10 jogadores; a amistosa aceita times iguais.
- **Ajustar a dificuldade**: a vida do chefe é `jogadores × 8,5 × segundos` (570 no modo 5, 600 no modo 10). Mude só esses números primeiro.
- **Teste**: as variáveis `TESTE` e `TESTE_HP` liberam a sala com menos gente. Use só na sua máquina; nunca coloque no `wrangler.jsonc`.

## v33 · Sala de teste do ADM
- Em Raide e Batalha, o ADM vê "Teste do ADM". O servidor confere o cargo (`a.adm`), a sala (`tst`) só aparece para ADM, começa com qualquer número e nunca dá prêmio. ADM do mesmo grupo entra automaticamente.
- Raide: vida e golpe dividido na proporção de quem entrou. Botões mandam `xa` (fase, golpe, imune, fim), tratado em `admTeste`.
- Batalha: `robos` completa o 5×5 e `robosTick` move os robôs pelas estradas (`VIAS`). Se mudar as estradas em `mapaBatalha`, mude também `VIAS`.

## v34 · chão HD, macro com regras, invasão, rotina e números
- **Chão HD**: `ferramentas_arte/pintura/hd.py` (rode com `HD=2`) pinta pisos com 512 pontos, dungeons e a Vila Aurora em pedaços (`assets/chao/X_Y.webp`, 1024 px = 512 unidades). `ground.js` monta blocos em `chaoK()` pontos por unidade (Alta 2, Média 1,5, Baixa 1). Sempre desenhe textura de piso com `tex()` e crie chão pronto com `telaChao()`: as medidas continuam em 256 por piso. Os blocos vão para pontos inteiros da tela; não volte a desenhá-los com escala quebrada, senão aparecem riscos.
- **Linha de visão**: `M.op` marca paredes e colunas da dungeon; `vendo(a, b)` e `alcanca(a, b, alcance)` em `maps.js`. Ataques, magias, aliados e monstros usam essas funções.
- **Ataque básico**: `CH.set.autoAtk` (tecla C). `atkAuto()` diz se ele bate sozinho; no modo Idle sempre bate.
- **Macro**: `macro.js`. `regraPadrao` sugere a regra pelo tipo; o que o jogador muda fica em `CH.set.macro[espec].cf[id]`; `regraOk` decide.
- **Cura do grupo**: `curaGrupo` (só Sacerdotisa). Aliado recebe `CURA_ALI` (um terço). Online passa pela mensagem `cura`; na raide por `xr` e na batalha por `bl`.
- **Arqueira**: receitas em `skfx3.js`.
- **Invasão**: motor em `public/js/net/invasao_motor.js`, usado pelo servidor e, sem servidor, pelo navegador. Horários no armazenamento do mundo (`invh`); `agenda()` é o único lugar que mexe no despertador do servidor.
- **Cidade viva**: `vida.js` (rotina dos NPCs e bichos). Com o editor aberto os NPCs voltam ao lugar para o ADM salvar certo.
- **Números**: tabelas `visitas`, `picos` e `placar`; rota `admin/numeros`; tela em `adm/live.js`.

## v35 — estradas naturais, catálogo do editor, interface do seu jeito e habilidades novas
- **Estradas** (`js/engine/estradas.js`, `js/data/estradas.js` gerado, `assets/estrada/<id>.webp`): camada própria `M.es`, em meios-quadros (16 unidades). Na cidade fica em `estrada` (linhas compactas "12.5A"). Cada pedra é desenhada inteira ou não é desenhada (`lim`), por isso a beirada é irregular. A imagem base da Vila Aurora não tem mais ruas; `estMigra` põe as ruas antigas como estrada em cidades salvas antes da v35.
  Novo estilo: acrescente um `ad(...)` em `ferramentas_arte/pintura/estradas.py` e rode `HD=2 python3 estradas.py <pasta do jogo>`.
- **Catálogo** (`assets/extra2.webp/json`, gerado por `ferramentas_arte/pintura/novos35.py`): casas, muros, luzes, enfeites, enfeites de chão (`x:ch_…`, sempre embaixo de tudo) e peças de dungeon. `luz`/`fumaca` do json viram luz, chama e fumaça que seguem o objeto (`luzesObj`). Campos novos no objeto: `cl` (cor da luz), `apagado`.
- **Editor** (`js/adm/editor_mapa.js`): abas Objetos e Estradas usadas na cidade e no "Editar no mapa" da dungeon. Decoração da dungeon: `andares[i].deco = { objs, estrada, luzes }`, lida por `decoDungeon`.
- **Interface** (`js/ui/layout.js`, `css/layout.css`): `LAY.P` lista os painéis. O arranjo fica em `ACCT.ui.pc` / `ACCT.ui.cel` (salvo na conta). A barra central só muda de tamanho.
- **Grupo na tela**: painel `#pty`; cada um manda a própria vida pela mensagem `pg` com `k:'v'` (no máximo uma a cada 0,7 s, só quando muda).
- **Roda**: clicar numa especialização abre a prévia (`wheelPrev`); `specTroca` muda de verdade, com 30 min de espera (`CH.specT`, ADM sem espera). Os pontos de cada especialização ficam em `CH.wheelBy`.
- **Mochila**: `vendeCerto` pede confirmação de Épico para cima.
- **Mordomo**: vende só `MORDOMO_DECO` (decoração exclusiva) e melhorias da casa.
- **Habilidades** (`js/engine/skfx4.js`): texturas de luz (`LUZ4`), folhas prontas por paleta (`folha4`, um desenho por efeito) e a assinatura de cada especialização (`ASSINA`).

## v36 — cidades 240×200, castelos, mestres sombrios, 102 trajes e evolução das habilidades
- **Cidades** (`js/data/cities/aurora.js`, `porto.js`, `nevalia.js`): geradas por `ferramentas_arte/cenario/cidades36.py` (+ `cidades36.js`, que roda dentro da página). A cidade antiga fica inteira no meio (`ox`, `oy`). Formato curto dos objetos: `oz` (`zipObjs`/`unzipObjs` em `js/game/cities.js`); o editor salva nesse formato. Campos novos: `viagens` (pedras de viagem), `bichos`, `zonas[].esc` (escuridão da zona). O gerador confere se dá para chegar a pé em todo NPC, porta e ponto de coleta.
- **Catálogo novo** `assets/extra3.webp/json` (`ferramentas_arte/pintura/novos36.py`): castelos, muralhas (3 cores), salão do trono, ruínas arcanas, porto, neve. Mesmo prefixo `x:`.
- **Castelos por dentro** (`js/game/reinos.js`): `SALAS` (salão, biblioteca, arsenal, cozinha, quarto, conselho, capela) e `PORAO` (celas, adega, tesouro, passagem secreta). Tudo fora de uma sala é parede. Jogadores se veem no castelo (mapa `c:<cidade>:castelo`).
- **Reis** (`REIS`): fala, missão do dia (`CH.mrei`), favor (`CH.favor`) e prêmios (`PREMIOS_REI`). NPC com `alc` conversa de longe; `sit` desenha sentado; `guarda` some da lista; `bolhas` são falas soltas.
- **NPCs**: a roupa (`look`, aceita `of` = traje) só fica na memória perto do jogador (`updReinos`).
- **Mestres sombrios** (`js/game/mestre.js`): `CH.apr` guarda as habilidades aprendidas (`null` = personagem antigo, sabe todas). `skOk(s)` diz se pode usar. A última pede a Prova das Sombras (`PROVA`, `CH.prova`).
- **Mana** (`custoOf`): o custo nunca passa de `s.mp / 320` da barra; regeneração de 5% por segundo. A arena foi rebalanceada (`ferramentas/pvp_sim.mjs ajustar`).
- **Agilidade** da roda: +2% de velocidade de ataque e +2% de movimento por ponto (`stat2`, `v2`).
- **Trajes** (`js/data/trajes36.js`, arte em `ferramentas_arte/r3d/outfits36.py`, depois `empacota36.py`): 12 por classe, com `tipo` `div`, `som` ou `npc`. Vários webp num arquivo só (`PACOTE`; `pedaco()` em `look.js`).

### v40
- A evolução visual das habilidades (cores por nível e por traje) foi removida a pedido: as magias usam sempre a cor da especialização.
- **Guarda-roupa**: miniaturas em `miniLook()` (look.js), montadas uma vez num quadro de 64×64 e guardadas; `folhaDe()` guarda as últimas folhas inteiras do herói.

### v41
- **Trajes lendários** (arqueiro na v41, mago na v42, sacerdotisa na v43, guardião na v44): os antigos dessas classes saíram do guarda-roupa (alguns continuam só em NPCs, `tipo: 'npc'`) e entraram 12 novos por classe em `js/data/trajes41.js`. Arte em `ferramentas_arte/r3d/arqueiros41.py` , `magos42.py` , `sacerdotisas43.py` e `guardioes44.py` (`build`), depois `empacota_lendarios.py <jogo> <classe>`. Cada um traz a sua arma (`arma`), usada quando o jogador não escolheu outro visual. `trocaTraje(c)` devolve as fichas dos comprados e troca os prêmios do rei e do mestre pelos novos.
- **/velcombate ‹ataque› ‹habilidades›** (ADM, v44): soma % de velocidade de ataque (`ADMF.vatq`, sem o limite de 200%) e de recarga das habilidades (`ADMF.vhab`), só no próprio personagem e até recarregar a página.

## v45 — PvP, roda, monstros, magias e tela de entrada
- **PvP** (`js/data/pvpbal.js`, `eqStats` em `js/core/stats.js`): armadura não conta; vale classe + especialização + jeito de dividir a roda. Nível pesa muito pouco (+0,7% de ataque e +1% de vida a cada 10× de nível). Conferir com `ferramentas/pvp_sim.mjs` (modos do arquivo, inclusive `niveis`).
- **Roda** (`js/data/classes.js`): `WHEEL_MAX` soma 100 milhões nos 23 nódulos menores; centro `WHEEL_CORE.v = .05`. Pontos antigos do centro voltam uma vez (`c.wv = 45`). Atributos com limite passam o excesso para outro (`passa`).
- **Monstros**: `monStats` (vida, dano e defesa maiores); raide em `src/partidas.js` (`RAIDE`).
- **Magias**: folhas em `assets/fx/efeitos45.webp` (`fxatlas45.js`, `js/engine/fx5.js`, `MAIOR` = tamanho). Só o desenho cresceu. Geradas por `ferramentas_arte/r3d/fxsim45.py`.
- **Desempenho**: os efeitos são pintados direto na tela (`drawF3`); a cidade não é limpa quando o chão cobre tudo; entrada e lista de personagens usam uma imagem pronta (`assets/ui/entrada.webp`, feita por `ferramentas_arte/tela/entrada45.py`) e o jogo fica parado.

## v46 — Nevália, estátuas, pets equipados, telas novas e segurança
- **Cidade inicial**: `CIDADE_INICIAL` em `js/game/cidades46.js`. NPCs, fantoches e monumentos extras entram por `js/data/cidades46.js` (gerado por `ferramentas_arte/cenario/enfeites46.py`). O que o ADM editou continua valendo.
- **Estátuas**: `assets/extra4.webp` + `extra4.json`, feitas por `ferramentas_arte/r3d/estatuas46.py`.
- **Pets**: `js/game/petgear.js` (arma, armadura, amuleto, melhoria, fusão, baú). Arte em `ferramentas_arte/r3d/pets46.py`; `_ar` é a armadura e `_wp` a arma.
- **Telas**: `js/ui/nova46.js` (barra de cima, menu, visual, profissões, missões, pets, grupo, mapa) e `css/v46.css`.
- **Chat**: `src/moderacao.js` no servidor. Racismo, homofobia e xingamento: 1 hora sem falar. ADM: `/mutar nome minutos motivo` e `/desmutar nome`.
- **Segurança**: limites de login, cadastro e salvamento; o servidor confere roda, pets, itens e golpes do PvP; cabeçalhos de proteção no `src/worker.js` e em `public/_headers`.

## v47 e v48
- **PvP**: escolha entre *Poder real* (tudo conta; `pvpK` acerta a vida dos dois lados) e *Balanceado* (`eqStats`). Contas em `js/data/pvpbal.js`; o servidor confere os limites em `src/worker.js` (`realMax`, `pvpK`).
- **Relógio do servidor**: `js/core/relogio.js`. Hora, clima, rotina dos NPCs e passeio das pessoas saem dele (`js/game/weather.js`, `js/game/vida.js`). O ADM muda por `/hora`, `/clima` ou pela aba Servidor (`/api/admin/mundo`).
- **Falas**: `js/data/falas.js`. **Dona Lia**: `js/game/lia.js` (dicas de verdade, segredos, quem está na cidade e o cafezinho do dia).
- **Taverna**: às 19h os lojistas entram pela porta da casa mais perto do Mestre Hiro e atendem lá dentro.
- **js/ui/nova48.js**: barra em fileiras, zoom do jogo (`ZOOM`), chat com foco, balões empilhados e atualização automática (`atualiza`, `voltaEntra`). ADM: `/atualizar nome` ou `/atualizar todos`.

## v49 — Arqueiro refeito e opção de seguir o alvo
- `js/data/specskills.js`: 12 habilidades trocadas (ap4, ap5, ap7, ap10, at4, at7, at8, at10, as7–as10). Tipos novos em `js/game/skills.js`: `salto`, `marca`, `julg`, `passo`, `colhe`; campos novos: `longe`, `preso`, `caca`, `puxa`, `raios`, `fim`, `venSe`, `larg`, `espera`.
- `js/engine/skfx49.js`: efeitos das 12 e o ataque básico novo. Pantera e urso: `assets/fx/bichos49.webp` (`ferramentas_arte/r3d/bichos49.py`).
- `CH.set.seguir` (padrão ligado): desligado, o herói não anda sozinho até o alvo. Opção na janela Macro, botão "Seguir" e tecla U.
- `preso`: monstros param 2 s; em PvP 1,5 s com 8 s de imunidade; chefes só ficam lentos.

## v50 — Otimização, pets, poder real e jogadores em tempo real
- `js/engine/oficina.js`: dois workers montam os heróis e pintam os efeitos fora da tela principal (`montaOfi`, `preparaFx`). Sem worker, volta ao jeito antigo.
- `js/engine/ground.js`: o chão é feito em pedaços (`blocoPassos` é um gerador; `blocoAosPoucos` usa 3–4 ms por quadro). Bloco velho continua na tela até o novo ficar pronto.
- `js/ui/chars.js`: `CFOL` guarda a folha de cada herói; escolher outro só troca a marcação.
- Pets: `PET_NV = 1000`, regras em `js/game/petgear.js`; movimento e ataque em `updPet` (`js/game/allies.js`).
- `pvpReal()`: poder real usa a mesma conta dos monstros (`danoReal`), sem ajuste. Balanceado: `pvpNivel` não muda mais nada.
- Tempo real: `olMuda` (online.js), mensagens `lv`, `inspr`, `inspf`, `inspx`.

## v51 — Vida × 50 no PvP e dano sem atraso
- `PVP_HP = 50` (js/data/pvpbal.js) vale no duelo, arena e 5×5, nos dois modos. `pvpCuraK` mantém a quantidade das curas em %.
- `lutaValendo` e `pvpEstado` (js/net/online.js) usam o relógio do computador. Cada golpe leva um número (`i`) e o alvo confirma com `r`.
- `limpaT5` (fx5.js) solta as folhas de efeito menos usadas.

## v52 — Dano do PvP cresce junto com a vida
- `pvpFreio(nível)` (js/data/pvpbal.js e src/worker.js, mesma tabela): só no poder real do duelo e da arena. O balanceado e o 5×5 já lutam todos como nível 100.

## v53 — Jogo em segundo plano, progresso no servidor e dungeons justas
- `js/core/fundo.js` (primeiro script): com a janela escondida, um worker bate a cada 50 ms, chama `fundoPasso` (loop.js) e dispara os setTimeout/setInterval vencidos. `passo(t)` é a simulação sem desenho.
- `js/net/progresso.js` + `POST /api/entrar`: o tempo fora e o ritmo do Idle são do servidor (`chars.srv.run`). Offline = 40% do ritmo medido, até 12 h, pago uma vez. Contratos de 2 h: `POST /api/contrato` (`chars.srv.ct`).
- `confereJogo` (worker.js): em todo salvamento corta andares sem nível (por personagem), Idle em dungeon proibida e aventureiros vencidos.
- Dungeons: `CH.set.trava` (jogador) e `RUN.segura` (caiu) repetem o andar; `renasce()` e `repeteAndar()` em combat.js. No andar do chefe, ele só volta depois de vencer a leva.
- Força por ciclo agora é logarítmica (floors.js) e a vida dos monstros sobe com o nível (`monVida`, stats.js).
- Crítico: `critReal` (inteiro até 50%, teto 85%). Roubo de vida só na arma (`semVampiro`).
- ADM também respeita o nível das dungeons; `/niveis 1` libera.

## v54 — Guildas e ranks
- `src/guilda.js`: tabelas (`guilds`, `guild_mem`, `guild_ped`, `guild_log`, `rk`, `rk_g`), regras, preços e limites. Rotas: `GET/POST /api/guilda`, `GET /api/guildas?q=`, `GET /api/ranks?t=&e=`.
- Experiência da guilda: `confereJogo` conta os monstros de cada salvamento (até 6 por segundo) e solta a cada 5 min (`somaGuilda`). A mesma batida grava a linha dos ranks (`rankChar`).
- Expedição: 2 h por dia por conta (`expIni`/`expFim`); se o jogo fechar, vale o último salvamento. No jogo é a dungeon `GDUN` (js/ui/guilda.js), fora da lista DUNGEONS.
- Brasão: texto `forma.cor1.cor2.divisão.símbolo.corSímbolo`; as opções são as do servidor (`BRASAO`) e o desenho é `brasao()`.
- Tempo real: o nome da guilda vai junto da posição (`a.g`); mensagens `gmin`, `gmuda`, `gconv` e canal de chat `guilda`.
- Ranks: `srv` separa Servidor de Global. Conta de ADM aparece com selo e sem posição. Raide e 5×5 guardam o grupo inteiro numa linha só.

## v55 — Conferência do progresso no servidor
- `src/regras.js` é GERADO por `ferramentas/gera_regras.mjs` a partir dos arquivos do jogo (classes, itens, atributos, monstros). Rode sempre que mudar uma dessas regras; o servidor usa as mesmas contas.
- `src/confere.js`: caixinhas de experiência e riqueza (`chars.srv.b`), que enchem no ritmo máximo do andar (`CH.loc`). O que passa é cortado e o personagem corrigido volta para o jogo em `fix.tudo` (`cloudFix`).
- Riqueza soma ouro, fichas, itens, materiais, gemas, pets, refino e cosméticos. Limites próprios: itens raros, andares e passos da história.
- `b.s` conta as correções: com 4 ou mais o personagem sai dos ranks até o ADM resolver os avisos (ou passar o tempo).
- Cassino: `/api/cassino` sorteia no servidor (`joga` em worker.js).
- Tempo real: `quem` (nome, classe e nível do banco) e `snapV` (ficha do PvP conferida com as regras).
- Cópias "suspeito" e "outro aparelho" só o ADM restaura. Contas de ADM nunca são indicadas aos outros.

## v56 e v57 — chefes gigantes, esquiva e armas grandes
- `js/data/chefes.js` (lido pelo jogo e pelo servidor): CHEFES (arte, golpes por fase, mecânicas, textos), RAIDES, NIVEIS_RAIDE, REF_NV (herói de referência por nível) e o mapa da arena em texto.
- `src/chefe.js`: a luta toda (raide e quest). O chefe tem um nível só, escolhido pelo líder. O dano chega em "vezes o ataque" e é multiplicado pela força de verdade (ficha do banco) dividida pela régua do nível do chefe. O golpe pesa pela vida e defesa de cada um (`pesoGolpe`). A vida de cada herói também é conferida: só sobe no ritmo de uma cura possível.
- Golpes: impacto, meteoros, faixas, cruz, anel, cone, giro, pocas, onda, marca, puxa, xadrez, linhas, abrigo, servos, juntos, selos, cura. Para criar um chefe: arte (ferramentas_arte/pintura/chefes56.py, 13 quadros), entrada em CHEFES e pronto.
- `js/net/chefe.js`: desenho, avisos no chão, monstros que o servidor controla. `js/game/esquiva.js`: tecla Espaço, 6 s, 0,48 s sem tomar golpe.
- PvP: vida × 100 (balanceado) e × 210 (poder real), FREIO_PVP novo (iguais em pvpbal.js e worker.js), nenhum golpe tira mais de 7% e no máximo 13% por segundo.
- `js/engine/armas.js`: a arma é um desenho grande preso à mão (assets/armas/armas57.*, 8 classes × 4 formas + escudo). Brilho por refino em +5, +9, +12 e +15, na arma e na armadura. Os outros veem por `w` no hello.

## v58, v59 e v60 — Santuário, pets novos e casa
- **Santuário** (`js/net/quest.js`, `src/quest.js`, dados em `js/data/chefes.js`): 10 quests com duas salas e um chefe. Tudo decidido no servidor. Prêmio principal uma vez por personagem (`chars.srv.qs`), prêmio menor a cada 3 dias (`storage 'qs'+uid+':'+cid`). O aviso `sala` precisa sair antes de `placas` e `braseiros`, porque ele limpa a tela. O ADM edita cada quest pelo portal (chave de mundo `aldor-adm-quests`).
- **Gema Mítica**: nível 6, só pela Forja de Gemas ou 5% nas quests.
- **Pets** (`js/game/petlado.js`): evolução Sombria ou Divina no nível 1.000.
- **Casa** (`js/game/casa60.js`): `CH.house.yard` (lugar da casa, Tio Zeca, celeiro e canteiros), `por` (porão), `vit` (vitrine), `est` (estação), `vis` (quem visita), `festaT`. `VIS` guarda o dono durante a visita; `/api/casa?u=` devolve só o que aparece. A festa usa a mensagem `hfesta`.

## v61 — balanceamento, curas em %, arco, guilda e cursor
- **Primeira habilidade** (lvl 1) volta sempre em 1 s (`cdOf`), sem redução nem PvP. As outras tiveram o `mult` ajustado por `ferramentas/pve_bal.mjs` (dano por segundo igual dentro de cada papel).
- **Bônus das habilidades** (`P.tb`) ficam em `STATS.TB` e multiplicam o total; não somam mais com os % do equipamento.
- **Curas e escudos**: `curaMul()`. No PvP valem exatamente a % escrita; a recarga delas lá é `cd × PVP_CD_CURA`. Não existe mais `pvpCuraK`, cansaço nem limite de cura.
- **Poções**: `POT` em `js/game/skills.js`. Em duelo, PvP, arena e 5×5 são 10 de cada por luta (`potLuta`), sem gastar a mochila; no 5×5 o servidor confere.
- **PvP**: `PVP_BAL.dmg` (dos dois modos) sai de `ferramentas/pvp_sim.mjs ajustar`.
- **Arco**: um só. `arcoE` grava `e.mira` e `armaPose` gira o arco da mão até o alvo.
- **Brasões**: `js/ui/brasoes.js` (24 símbolos em vetor) e `assets/ui/guilda_hd.webp` (`ferramentas_arte/r3d/icones_hd.py`).
- **Guilda**: espera de 30 min (`SAIU_MS`); o ADM pode mandar `livre: 1`.
- **Cursor**: variáveis `--cur`, `--cur-luz` e `--cur-alvo` em `css/base.css`.

## v62 — escudos, arqueira, vagas do grupo e escala 330
- **Escudo** (`escudoSegura` em combat.js): segura 70% de cada golpe fora do PvP e 50% no PvP (o 5×5 faz a mesma conta em `src/partidas.js`).
- **PvP poder real**: do nível 30 ao 5.000 a vida e o dano crescem 330 vezes (`FREIO_PVP` aqui e em `src/worker.js`, `pvpVida`). `PVP_REAL` sai de `REAL=arquivo.json node ferramentas/pvp_sim.mjs ajustar`, com atributos lidos do jogo.
- **Arqueira**: `js/engine/skfx62.js` (runas, flecha-cometa e finais de cada caminho). `ap7` agora é a Constelação da Caçadora.
- **Vagas do grupo**: `vagas`/`vagaEntra` em `src/worker.js`; mensagens `pvag` (líder escolhe), `plist` (grupos procurando) e `pent` (entrar). '' = só por convite, 'q' = qualquer classe.

## v63 — arcos e trajes da arqueira
- **Arcos**: `assets/armas/arcos63.webp` + `.json` (quadro 176×292, mão em `mao`, `geo` = onde a corda prende e a cor). Um desenho por raridade (`t0`–`t3`), por aparência comprada e por traje (`l_*`). Arte: `ferramentas_arte/pintura/arcos63.py <pasta>`. No jogo: `arcoSkin`, `armaFolha(..., id)`, `arcoCorda` (a corda é desenhada pelo jogo) e `ARCO_PO` (o que cada arco solta) em `armas.js`.
- **Trajes**: saíram arconte, astral, abismo e monarca (as fichas voltam por `trocaTraje`; o servidor aceita uma vez em `trajeDevolve`, `src/confere.js`). Entraram cerejeira, draconico, alfa, feerico, tempestade, estelar, inverno e faraonico (`r3d/arqueiros41.py`). Mudou o conteúdo de um pacote de trajes? Troque o nome do arquivo (`p63_`), por causa do cache.
- **Tiro Certeiro** (`ap1`, skfx3.js): três flechas, um dano só (igual ao de antes).

## v64 — posição do arco e Flecha do Amanhecer
- **Arco parado** (`armaPose`): a linha da flecha vai para onde o herói olha. De frente fica centralizado na frente do corpo, abaixo do rosto, encurtado pela perspectiva (`ex`); de costas, o mesmo atrás do corpo; de lado, à frente.
- **`ap9`** virou Flecha do Amanhecer (skfx3.js; mesmo dano e recarga de antes), com ícone novo em `habilidades.webp?v=66`.

## v65 — balanceamento do PvP com dois ajustes e grupo na dungeon
- **PvP**: cada especialização tem dano (`PVP_BAL.dmg`, `PVP_REAL`) e firmeza (`PVP_FIRME_B`/`_R`: defesa, vida pela raiz e reflexo). Cura, escudo e poção não mudam. O simulador (`ferramentas/pvp_sim.mjs ajustar`) mantém o dano por segundo na faixa da função (`FAIXA`) e a duração média (`DUR`: 118 s e 140 s). `real.json` é tirado com PVP_HPR 76 e firmeza 1.
- **Dungeon em grupo**: `gAndar` leva o convidado ao andar do líder (5 vezes por segundo); a correção do servidor não muda o andar do convidado; `loadFloor` limpa quem ficou no andar antigo.

## v66 — músicas, volume, novidades e Investida Sagrada
- **Músicas** `assets/audio/music/m66_*.ogg`: compostas em `ferramentas_arte/som/beepbox` (`musicas.js` = notas; `run.sh "nome"` grava e mixa). Mapa em `MUSIC` (audio.js); nomes antigos em `MUS_MIGRA`.
- **Volume** 20% por padrão (`CFG.v66`), controle em `js/ui/nova66.js` (tela de entrada e Menu → Som e avisos). **Novidades**: lista `NOVIDADES` no mesmo arquivo.
- **`tj6`** virou Investida Sagrada (`k: 'dash'` com `preso`).

## v67 — Torre Infinita e Títulos
- **Regras** em `js/data/torre.js` (jogo e servidor): `torreG`/`torreF` (fragmentos e fichas só dependem do recorde), `TORRE_LOJA`, `TORRE_MARCOS`, `torreSaltoMax`, `torreConfere` (usada em `src/confere.js`). Personagem: `CH.torre = { f, loja }`.
- **Jogo** em `js/game/torre.js`: `torreDg` (faixas de 25 andares com os temas das dungeons), relógio, saltos, bênçãos, loja, ranking (`rk_t` no servidor) e **Títulos** (`TITULOS`, `ganhaTitulo`, `openTitulos`).
- **Arte**: trajes `r3d/torre67.py`, arco `infinito` em `pintura/arcos63.py` (agora `arcos67.webp`), pet `pet_astro` em `r3d/pets59.py`.

## v68 — Eventos
- **Regras** em `js/data/eventos.js` (jogo e servidor): horários (`evHora`), prêmios (`evPremio`), loja (`EV_LOJA`), títulos e `eventosConfere`. Perguntas em `js/data/quiz.js`.
- **Jogo** em `js/game/eventos.js`: tudo sai do relógio do servidor e do id do evento (`sorteio`), então todos veem o mesmo. O jogo manda `evp` (pontos) e `evf` (acabou).
- **Servidor** (`World` em `src/worker.js`): os pontos ficam no `attachment` da conexão (`a.ev`), `evFim` paga uma vez só e grava em `chars.srv.fe`. O chefe das 19h sai de `chefeHora`. O objeto pode dormir a qualquer hora: o que precisa durar vai no storage (`evx`, `boss`).
- **Arte**: trajes `r3d/festa68.py`. Botões "Começar agora" na agenda só aparecem para o ADM.

## v69 — Hoje, metas, comparar, medidor e queda
- Tudo em `js/ui/hoje.js`: `hojeCartoes` (um cartão por assunto), metas (`CH.metas`, `metaInfo`), `comparar` (servidor: `/api/comparar`), medidor (`xm`, mandado por `medidor()` em `src/partidas.js`) e `QUEDA` (últimos golpes).

## v70 — Estilo, presentes, fofocas e Salão da Guilda
- `js/ui/estilo.js`: tinturas (`TINTAS`/`tingeTraje` em `engine/look.js`, também na oficina), poses (`poseDe`), vitória (`vitoriaFx`, mensagem `vt`), balões (`BALOES`), presentes (`/api/presentes`, tabela `presentes`).
- `js/game/salao.js`: salão (`SAL_OP`, `salaoMapa`; servidor: `salao()` e `SAL_N` em `src/guilda.js`, tabela `guild_sal`), fogueira (`cosm.on.fg` = até quando brilha) e fofocas da Dona Lia (`/api/fofocas`, tabela `sem_fofoca`).
- Mapa do salão no servidor: `gs:<id da guilda>`; só entra quem é da guilda.

## v71 — Magias exclusivas por especialização (menos a arqueira)
- `js/engine/skfx71.js`: `MUNDO` (jeito de escurecer a tela), `CARGA` (força se juntando), `IMP` (marca no alvo), `ESPM` (movimento do espírito) e `final71` (suprema). Envolve as receitas antigas de `SKFX`; só visual.
- Arte: `assets/fx/espiritos71.webp` e `selos71.webp`, feitas por `ferramentas_arte/pintura/espiritos71.py` (`prev` para ver, `build <pasta>` para gerar). As cores vêm de `PAL3`.

## v72 — Dungeons até 1 bilhão, economia da Torre e dos Eventos, foco e Poder
- `js/data/dgniveis.js`: `DG_NV` (nível, passo por andar, dificuldade e os valores antigos), `dgNova` (dungeons editadas pelo ADM) e `dgConverte` (andares guardados; marca `c.dv = 72`). Vale no jogo e no servidor.
- `xpPenalty` agora usa folga de 10% do nível. xp e ouro × `dgDif`.
- `js/data/torre.js` e `eventos.js`: ganhos menores e lojas novas; `lojaConfere`/`lojaTira` servem às duas (o que já foi comprado fica). Trajes por família com `pre` + `CL3`.
- `js/data/focos.js`: texto e notas de cada especialização (`focoHtml`, `focoSelo`).
- `power()` em `core/stats.js`: refeito; medição em `ferramentas/poder_sim.mjs`.
- Arte: `ferramentas_arte/r3d/trajes72.py`, `ferramentas_arte/pintura/asas72.py`.
- `js/game/torremapa.js`: cenário da Torre (`TORRE_CEU` regiões, `TORRE_PLANTA` plantas, `torrePinta`, `ceuTorre`). `MAP.torre` liga o céu.
- `skfx71.js`: figura, tela escura e carga agora só na habilidade 10.

## v73 — Magias refeitas, uma por uma
- `js/engine/skfx73.js`: peças (fio, em, aroRuna, risco, lascas, onda, brasaChao, poliN, estrelaP). `skfx73_<classe>.js`: receitas de cada classe, carregadas ANTES de `skfx71.js`, que põe a cena da suprema e a sombra de contraste (`contraste71`).


### v73–v76 — magias refeitas uma por uma
`js/engine/skfx73.js` tem as peças (fio, fita, lascas, bicho73…); cada classe tem o seu `skfx73_<classe>.js` com 30 funções `SKFX[id]`. Só visual: dano fica em `js/data/`. Figuras de luz: `assets/fx/figuras73.webp` (`ferramentas_arte/pintura/figuras73.py`).

### v77 — Arqueira Sombria
Tomou o lugar da Selvagem. O código interno continua `selvagem` (ids `as1`..`as10`) para os personagens salvos continuarem funcionando; na tela o nome é Sombria. Visual em `js/engine/skfx77_sombria.js`, ícones em `ferramentas_arte/r3d/skicons_lista.py`.

### v78 — Ruína e as peças de luz
A Ruína tomou o lugar da Fúria (código interno `furia`, ids `gf1`..`gf10`). `js/engine/skfx78.js` tem as peças: `golpe78` (corte curvo), `risca78` (talho reto), `estouro78`, `brasas78`, `racha78`, `aneis78`, `espada78`, `sombra78`. Regra do estilo: sem contorno; núcleo branco quente + brilho somado + mancha escura embaixo.

### v79 — Golpe Final e tela livre
`js/game/combo79.js` (contador, anel, dano = parte do que foi causado desde o último) e `js/ui/tela79.js` (modo combate, câmera no espaço livre, magias dos outros transparentes via `OUTRO79` em fx3.js). Estilo em `css/combo79.css`.

### v80 em diante — todas as classes em luz
`js/engine/skfx80.js` completa as peças: `espada80`, `pilar80`, `plasma80`, `tufos80`, `domo80`, `feixe80`, `raio80`, `tiro80`, `selo80`. Cada classe tem `skfx80_<classe>.js` e se registra com `classe80(especialização, prefixo, funções, folhas)`. Elas carregam depois de skfx71.js, então não usam os espíritos antigos.

v81: `js/engine/skfx80_necro.js` (ossos, praga, sangue). Peças novas no kit: `caveira80`, `poca80`, `espiral80`.

v82: `js/engine/skfx80_guard.js` (bastião, vingança, juramento). Peças novas no kit: `escudo80`, `muro80`, `martelo80`, `asa80`, `corrente80`, `espinho80`.

v83: `js/engine/skfx80_monge.js` (punho, vento, harmonia). Peça nova: `forma80(nome, w, h, paleta, silhueta, detalhe)` transforma qualquer silhueta em luz; daí saem `punho80`, `palma80`, `drag80`, `pet80`, `serpe80`, `lotus80`.

v84: `js/engine/skfx80_inv.js` (elemental, dracônico, espectral). Formas novas: `fant80`, `olho80`, `crist80`, `asaD80`.

v85: `js/engine/skfx80_mago.js` e `skfx80_sac.js`. mf3, mf4, mf6 e mf9 continuam nas chamas pintadas antigas. Formas novas: `fenix80`, `ave80`, `floco80`, `sino80`, `cresc80`, `arv80`, `cog80`, `port80`, `lua80`.

v86: `js/engine/skfx80_somb.js` (Arqueira Sombria, id interno `selvagem`). `forma80` aceita `esc` para miolo preto: `flec80`, `corv80`, `vult80`, `foice80`, `boca80`.

### v87 — armas
`js/engine/armas.js` lê `assets/armas/arm_<classe>.webp` (só quando a classe aparece). Desenho por raridade `t0`…`t5` e por aparência; os escudos são `e:<id>` na folha do guardião. A metade de baixo da folha guarda o brilho (runas e joias), que pulsa em `armaDesenha`. Arte: `ferramentas_arte/pintura/armas87.py`; ícones da mochila: `icones87.py`. Os arcos continuam em `arcos67`.

### v88 — trajes
`js/engine/traje88.js` desenha por cima do corpo as peças em alta (`assets/trajes/hd_<classe>.webp`: tronco e cabeça em 3 lados + brilho) e a capa viva. `HD88.X[id]` guarda cores, brilho, enfeite e força. `drawSprite` chama `traje88` antes (fase 0) e depois (fase 1) do corpo; nas prévias é `traje88Previa`. A arqueira só recebe capa e partículas. Os trajes que eram um arquivo cada estão juntos em `p88_<classe>.webp` (ver PACOTE). Arte: `ferramentas_arte/pintura/trajes88.py`.

### v89 — arqueira
A arqueira agora usa as mesmas peças em alta (`hd_arqueira.webp`; `python3 trajes88.py <jogo> arqueira` refaz só ela). A folha dela sai sem o chapéu antigo e a aljava é redesenhada por cima da capa (`ALJ88`).

### v90 — monstros
Folhas `assets/mon/<nome>.webp` com 9 colunas (parado + 8 passos; ataque 7; morte 6) e `hd: 1` no `meta.json`; `ns` e `fw` já vêm na escala maior, então `scale` do monstro continua valendo igual. Arte: `ferramentas_arte/r3d/monstros89.py` (modelos), `base89.py` (peças e movimentos) e `mon89.c` (luz e textura; `gcc -O3 -march=native -ffast-math -fopenmp mon89.c -o mon89 -lm`, caminho em `MON89`). `cao.png` é o cachorro da cidade. Partículas por monstro: `MONPO` em `sprites.js`.

### v91 — ritmo de combate
`RITMO` (js/core/stats.js): velocidade do básico, recarga, suprema (habilidade de nível 30) em 20 s, mana e vida extra dos monstros (`monStats`). Raide e quest usam `refNv().u × 1,25`. `PERTO`: classes de perto andam +5% nas dungeons e têm dano extra só contra monstros (nunca em `emLuta()`). PvP: `PVP_BAL.all = .82` e tabelas refeitas por `pvp_sim.mjs` (`RITMO=0` mede o ritmo antigo).

### v92 — asas, auras e rastros
`assets/cos/<id>.webp`: uma asa (direita) em 9 posições da batida, 64×92 unidades por quadro, raiz em (8, 58) (`ASA92`, `drawWings` em cosmetics.js). Arte: `ferramentas_arte/r3d/asas92.py` (usa `mon89.c`). Auras: `AURA92` diz os enfeites; `auraFaz` desenha cada camada uma vez e `drawAura` só gira. Rastro: um sinal por passada (`cosTrail`).

### v93 — personagens em alta
`js/engine/suave93.js`: `sv93(folha, linha, coluna)` amplia o quadro 64×64 para 192×192 com contorno liso e guarda (até 300 quadros; 2 novos por tela). Usado em `drawSprite`, `drawPreview` e no guarda-roupa. Desligado no gráfico Baixa.

### v94 — estações, anúncios e poderes do ADM
- `js/engine/estacoes94.js`: `estMundo()` (relógio do servidor, 3 dias cada; o ADM força em `/api/admin/mundo` com `estacao`). Pinta cada bloco de chão (`estPinta`) e uma cópia do atlas só com as peças usadas (`ESTC.monta`). Nevália guarda o mapa com neve; a troca neve → grama é só no desenho.
- `js/ui/arauto94.js` + `css/v94.css`: `arauto({k,t,s,i,c,b})`, faixa de anúncio em fila.
- `js/adm/poder94.js`: invisível (`fan` no hello; o servidor não manda nada dele aos outros), ir até um jogador (`adir`/`advg`/`vig`: o jogador visitado vira anfitrião em silêncio) e editor de atributos do item.
- Ritmo: `RITMO.cd` .72. `OURO_DG` .85 nas dungeons (cliente, offline e servidor). Mina: `mineLevel` 2× a 2,5×; ouro e XP seguem o nível do herói.
- `ferramentas/atributos.mjs`: mede quanto cada atributo rende por especialização.

### v95 — salvamento
- `salvaJa()` / `cloudJa()`: envio na hora (no máximo um a cada 5 s). Fora das dungeons todo `saveAcct()` usa isso; nas dungeons, a cada 30 s. `safeStore()` a cada 5 s neste aparelho, enviado no próximo login. `ACCT.prefs` leva som, teclas e tela.
- `confere.js`: o limite cresce com o tempo sem salvar (até 6 h), para quem ficou sem internet.
- Selos: `chars.srv.fe` manda; `/api/me` já devolve somado. Pontos do evento ficam em `aldor-evp` e vão por `/api/evfim` (uma vez só, `fe.u`).
- Torre: `torre = { f, g, loja }`, `g` = total de fragmentos ganhos; servidor confere um andar por vez.
- `/api/admin/copia`: cópia de todos os jogadores (sem senha nem e-mail).
- Editor: arrastar NPC no mapa (`npcEm`), clique preciso em objetos (`objTocado`).

### v96 — estradas entre as cidades
`js/game/rotas96.js`: `ROTAS` (r_ap, r_pn, r_na), mapa gerado por semente em `rotaDef` (430×84, formato de cidade, então o editor também abre), `SAIDAS` (lugar da placa em cada cidade; o ADM muda em Portais, `def.saidas`). Baús e gruta: `CH.rota = { d, b }`, uma vez por dia. Monstros são de cada jogador (`rotaMons`); carroça e guardas saem do relógio do servidor (`rotaGente`). `CH.loc.id = 'estrada'` para o servidor aceitar os ganhos.

### v97 — níveis e itens das dungeons
Tudo em `js/data/dgniveis.js`: `DG_NV` (nível de entrada e por andar), `DG_DROP` (raridade comum e % da seguinte), `dgSorteia`, `rarAte(r, nível)` para prêmios, loja e bancada. `c.dv = 97` marca personagem e dungeon já convertidos (`DG_72` são os níveis antigos). Mítico só sai de `js/ui/forge.js`. Loja da guilda: `LOJA` em `src/guilda.js` (último campo = nível do personagem). Torre: `TORRE_KILLS`, `TORRE_T`. Preço da roda: `rodaPreco`.

### v98
`ferramentas/nomes_repetidos.py` roda antes de cada envio: acusa funções globais com o mesmo nome (a última carregada apaga a outra).

### v99 — peças novas do editor e vistas de lado
228 peças em `assets/peca9_0..3.webp` + `extra5.json` (rects, nome, grupo, luz, `pe` = quadros que a base ocupa, `vis` = vistas `l` lado e `c` costas de todas as peças). As folhas só baixam quando alguém usa (`folha9`). `visObj(o)` em `js/engine/objects.js` escolhe a vista pelo `o.rot`: 90 lado, 180 costas, 270 lado espelhado; peças `x:ch_` giram de verdade. 32 pisos novos em `floors2.webp` (`pisoIm`). Arte: `ferramentas_arte/pintura/novos99.py`, `novos99b.py`, `pisos99.py`, `vistas99.py`.

### v100 — NPCs no editor
`js/adm/npcs100.js`: galeria de modelos (`NPC_MOD`), virar (`npcVira`, tecla R), roupa (`look.of`), falas em balão (`bolhas`), `guarda` (fora da lista) e duplicar. Ronda: `n.ronda = { v: lado, q: quadros }`, em `updRonda` (`js/game/vida.js`), pelo relógio do servidor. `cityFromMap` tira o `_k` (chave da folha) para a troca de roupa aparecer.

### v101 — Obras de Valdória
`js/game/valdoria101.js`: parque do balão, caminho do portal e Jardim da Árvore dos Desejos. `obras101(M)` roda no fim de `buildCityMap` por cima do mapa salvo no servidor, sem alterar o que está no banco; só tira 12 peças do mapa antigo (pedras, cristais da pedreira e 2 pinheiros). Ao salvar no editor, `m101` vai no mapa e as peças viram comuns.

### v102 — Lado de fora das cidades
`js/game/obras102.js`: `OBRAS102[cidade](k)` monta os lugares com a caixa `obrasK` (`tira`, `el`, `ret`, `rua`, `p`, `pp`, `zona`), por cima do mapa salvo. Só sai mato/pinheiro/pedra (`MATO102`) que é do mapa original; o que foi posto no editor fica. `SAIU102` = NPCs repetidos que saem, `NPC102` = moradores novos (com falas em `FALAS`), `MUDA102` = quem mudou de lugar. `m102` no mapa salvo diz que já entrou. `x:casa_taverna` abre o salão de jogos.

### v103 — Celular
`css/cel103.css` + `js/ui/cel103.js`: arranjo próprio quando `ehCel()` (layout.js) — tela estreita, deitada baixa ou toque até 1100 px. `body.cel`, `body.deitado`, `body.coarse`. `--ct` = altura livre em cima, `--cb` = em cima da barra, `--kb` = teclado aberto. `openCel()` = menu com todos os botões de `#top`. `#joy` = direcional. Painéis guardados por chave: `pc`, `celP`, `celD`. O computador não muda.

### v105 — FPS no Safari e HD no celular
`js/engine/apple105.js` (só `APPLE`): figuras pequenas ou de leitura frequente viram recortes de folhas grandes, porque o Safari só acelera telas acima de 257×256 (`acha`, `_mv` = versão da tela, `_cpu`). Chão: `CPU9`/`prontoChao` em ground.js montam o bloco na memória comum e só sobem pronto (sem idas e voltas com a placa de vídeo). `LUZ9` em render.js: mapa de luz preso ao mundo, refeito a cada 3 quadros no celular. `GFX_LV` muda se `CELULAR` (dpr 3/2/1,5). Medir no motor do Safari: /tmp/wk.py (webkit2gtk-driver).

### v106 — farm com o jogo fechado e reforço contra trapaça
`js/ui/farm106.js`: botão `#offB` no `#runBox`, janela de confirmação, `farmFecha()` (liga o Idle, salva, desconecta, tenta fechar a aba e recarrega numa tela parada, `sessionStorage aldor-farm`). O tempo é do servidor: `chars.srv.fz = {v,t}` e `bancoFora()` em worker.js (12 h; gasta fechado, enche no resto, hora por hora). `offRitmo()` em enter.js = ganho por segundo fechado. CSS no fim de cel103.css.
Servidor: `cobra()` (aventureiro, criar guilda e doar entram na conta `srv.cas`; o jogo confirma com `gastoNo(cn)`), `riqueza` conta Mítico, trajes, armas visuais, casa e poções, limite de profissão (`b.p`), `foraMax()` (teto do tempo fechado), tempo sem salvar vale 60% depois de 10 min, `/api/entrar` puxa `b.t`, restaurar cópia não devolve ouro gasto no cassino/presente, limite de personagens. `inspLimpa()` limpa a ficha recebida de outro jogador.

### v107 — revisão completa contra trapaça
Conferência (confere.js): tabelas só por chave própria (`tem`, `CHAVE`), `limpa()` também no salvo antigo, minério pelo preço de venda do nível (`vMat`), história com nível/andar e prêmio único (`b.hs`), Torre com caixinha (`b.tw`) e força, dívida (`b.dv`), sobra de prêmio (`b.gd`), `itemNovo`. Salvar: um por vez por conta (`FILA`), prêmios em `grants` com `used`, `cid`, `item` (`tomaPremio`), expedição só com tempo valendo, cópia "outro aparelho" a cada 10 min. `escondeAdm()`: a conta do ADM deixa de ser a número 1.
Tempo real: `save()` grava só o que a mensagem mudou, `limpaPa`, convite guardado (`cv`), `lutas` (23 s no mínimo), `parDia`, `nomeOk` (só letras latinas, nomes reservados), `freio`, evento perdido em `ep`. Partidas: posição limitada em `pos()`, dano médio na raide (`p.mb`). Cliente: `frame()` nunca para, `inspLimpa`, `gAndar`.

### v108 — aba Bloqueios no editor de cidade
`js/adm/bloqueios108.js`: `bqSobras()` acha quadros de `MAP.blk` sem objeto por perto (amarelo); ferramentas `sobra`, `pen` e `rect` (`CE.bqt`). Salva pelo botão de sempre. Sem novidade para os jogadores.

### v109 — Mítico que evolui e encantar com trava
`core/items.js`: `miticoCusto(L)` (materiais com expoente .35 acima de 100 mil), `evoDegrau(L)` (10 mil até 1 milhão, depois 10 milhões), `evoCusto(de, para)` = 80% da diferença, `evoItem`. `ui/forge.js`: abas Evoluir e Encantar, `encHtml/encBind/encCusto` também usados no altar (house.js). Servidor (confere.js): `evol` reconhece o mesmo uid num degrau válido, não gasta cota de raro e vale só o que custou; sem pagar, o item volta ao nível antigo.
