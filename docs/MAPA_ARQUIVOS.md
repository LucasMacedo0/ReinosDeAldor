# Onde foi parar cada arquivo

Lista da reorganização da v111. Nenhum arquivo do jogo foi descartado: cada script antigo virou um módulo.

## Jogo

| Antes | Agora |
|---|---|
| `public/js/main.js` | `client/src/main.js` |
| `public/js/core/fundo.js` | `client/src/core/segundo-plano.js` |
| `public/js/net/boot.js` | `client/src/core/inicio-online.js` |
| `public/js/core/util.js` | `client/src/core/util.js` |
| `public/js/core/relogio.js` | `client/src/core/relogio.js` |
| `public/js/engine/state.js` | `client/src/core/estado.js` |
| `public/js/engine/loop.js` | `client/src/core/laco.js` |
| `public/js/core/stats.js` | `client/src/regras/atributos.js` |
| `public/js/core/items.js` | `client/src/regras/itens.js` |
| `public/js/core/missions.js` | `client/src/regras/missoes.js` |
| `public/js/core/account.js` | `client/src/servicos/conta.js` |
| `public/js/net/cloud.js` | `client/src/servicos/nuvem.js` |
| `public/js/net/progresso.js` | `client/src/servicos/progresso-offline.js` |
| `public/js/net/online.js` | `client/src/rede/online.js` |
| `public/js/net/groupdg.js` | `client/src/rede/dungeon-grupo.js` |
| `public/js/net/social.js` | `client/src/rede/social.js` |
| `public/js/net/inspecionar.js` | `client/src/rede/inspecionar.js` |
| `public/js/net/partidas.js` | `client/src/rede/partidas.js` |
| `public/js/net/chefe.js` | `client/src/rede/chefes.js` |
| `public/js/net/quest.js` | `client/src/rede/quests.js` |
| `public/js/net/invasao_motor.js` | `client/src/compartilhado/invasao-motor.js` |
| `public/js/lib/pixicons.js` | `client/src/dados/icones/interface.js` |
| `public/js/data/icones.js` | `client/src/dados/icones/itens.js` |
| `public/js/data/skicones.js` | `client/src/dados/icones/habilidades.js` |
| `public/js/data/classes.js` | `client/src/dados/classes/base.js` |
| `public/js/data/classes2.js` | `client/src/dados/classes/monge-invocador.js` |
| `public/js/data/specskills.js` | `client/src/dados/classes/habilidades.js` |
| `public/js/data/focos.js` | `client/src/dados/classes/focos.js` |
| `public/js/data/pvpbal.js` | `client/src/dados/balanceamento-pvp.js` |
| `public/js/data/monsters.js` | `client/src/dados/monstros.js` |
| `public/js/data/chefes.js` | `client/src/dados/chefes.js` |
| `public/js/data/torre.js` | `client/src/dados/torre.js` |
| `public/js/data/eventos.js` | `client/src/dados/eventos.js` |
| `public/js/data/quiz.js` | `client/src/dados/quiz.js` |
| `public/js/data/items.js` | `client/src/dados/itens.js` |
| `public/js/data/shops.js` | `client/src/dados/lojas.js` |
| `public/js/data/floors.js` | `client/src/dados/pisos.js` |
| `public/js/data/estradas.js` | `client/src/dados/estradas.js` |
| `public/js/data/fish.js` | `client/src/dados/peixes.js` |
| `public/js/data/farm.js` | `client/src/dados/horta.js` |
| `public/js/data/story.js` | `client/src/dados/historia.js` |
| `public/js/data/dgniveis.js` | `client/src/dados/dungeons/niveis.js` |
| `public/js/data/dungeons.js` | `client/src/dados/dungeons/dungeons.js` |
| `public/js/data/sprites_custom.js` | `client/src/dados/sprites-importados.js` |
| `public/js/data/falas.js` | `client/src/dados/falas.js` |
| `public/js/data/trajes.js` | `client/src/dados/trajes/base.js` |
| `public/js/data/trajes36.js` | `client/src/dados/trajes/classicos.js` |
| `public/js/data/trajes41.js` | `client/src/dados/trajes/lendarios.js` |
| `public/js/data/trajes67.js` | `client/src/dados/trajes/torre.js` |
| `public/js/data/trajes68.js` | `client/src/dados/trajes/festival.js` |
| `public/js/data/trajes72.js` | `client/src/dados/trajes/lojas-evento.js` |
| `public/js/data/fxatlas.js` | `client/src/dados/efeitos/atlas-base.js` |
| `public/js/data/fxatlas45.js` | `client/src/dados/efeitos/atlas-fluido.js` |
| `public/js/data/cities/aurora.js` | `client/src/dados/cidades/aurora.js` |
| `public/js/data/cities/porto.js` | `client/src/dados/cidades/porto.js` |
| `public/js/data/cities/nevalia.js` | `client/src/dados/cidades/nevalia.js` |
| `public/js/data/cities/casa.js` | `client/src/dados/cidades/casa.js` |
| `public/js/data/cidades46.js` | `client/src/dados/cidades/enfeites.js` |
| `public/js/engine/audio.js` | `client/src/motor/audio.js` |
| `public/js/engine/loader.js` | `client/src/motor/carregador.js` |
| `public/js/engine/input.js` | `client/src/motor/controles.js` |
| `public/js/engine/render.js` | `client/src/motor/desenho/quadro.js` |
| `public/js/engine/rapido.js` | `client/src/motor/desenho/carimbos.js` |
| `public/js/engine/apple105.js` | `client/src/motor/desenho/ajustes-safari.js` |
| `public/js/engine/objects.js` | `client/src/motor/desenho/objetos.js` |
| `public/js/engine/ground.js` | `client/src/motor/desenho/chao.js` |
| `public/js/engine/estradas.js` | `client/src/motor/desenho/estradas.js` |
| `public/js/engine/estacoes94.js` | `client/src/motor/desenho/estacoes.js` |
| `public/js/engine/oficina.js` | `client/src/motor/personagem/oficina.js` |
| `public/js/engine/look.js` | `client/src/motor/personagem/aparencia.js` |
| `public/js/engine/sprites.js` | `client/src/motor/personagem/sprites.js` |
| `public/js/engine/armas.js` | `client/src/motor/personagem/armas.js` |
| `public/js/engine/traje88.js` | `client/src/motor/personagem/trajes-hd.js` |
| `public/js/engine/suave93.js` | `client/src/motor/personagem/suavizacao.js` |
| `public/js/engine/fx.js` | `client/src/motor/efeitos/particulas.js` |
| `public/js/engine/fxanim.js` | `client/src/motor/efeitos/animacoes.js` |
| `public/js/engine/fx3.js` | `client/src/motor/efeitos/pecas.js` |
| `public/js/engine/fx4.js` | `client/src/motor/efeitos/pecas-folhas.js` |
| `public/js/engine/fx5.js` | `client/src/motor/efeitos/pecas-fluido.js` |
| `public/js/engine/skfx71.js` | `client/src/motor/efeitos/espiritos-selos.js` |
| `public/js/engine/skfx78.js` | `client/src/motor/efeitos/luz-golpes.js` |
| `public/js/engine/skfx80.js` | `client/src/motor/efeitos/luz-formas.js` |
| `public/js/engine/skfx.js` | `client/src/motor/magias/receitas.js` |
| `public/js/engine/skfx2.js` | `client/src/motor/magias/toques-especiais.js` |
| `public/js/engine/skfx4.js` | `client/src/motor/magias/acabamento.js` |
| `public/js/engine/skfx3.js` | `client/src/motor/magias/arqueira/base.js` |
| `public/js/engine/skfx49.js` | `client/src/motor/magias/arqueira/precisao-tempestade.js` |
| `public/js/engine/skfx62.js` | `client/src/motor/magias/arqueira/runas-cometa.js` |
| `public/js/engine/skfx77_sombria.js` | `client/src/motor/magias/arqueira/sombria.js` |
| `public/js/engine/skfx73.js` | `client/src/motor/magias/desenho/base.js` |
| `public/js/engine/skfx73_mago.js` | `client/src/motor/magias/desenho/mago.js` |
| `public/js/engine/skfx73_sacer.js` | `client/src/motor/magias/desenho/sacerdotisa.js` |
| `public/js/engine/skfx73_guer.js` | `client/src/motor/magias/desenho/guerreiro.js` |
| `public/js/engine/skfx73_guard.js` | `client/src/motor/magias/desenho/guardiao.js` |
| `public/js/engine/skfx73_necro.js` | `client/src/motor/magias/desenho/necromante.js` |
| `public/js/engine/skfx73_monge.js` | `client/src/motor/magias/desenho/monge.js` |
| `public/js/engine/skfx73_invoc.js` | `client/src/motor/magias/desenho/invocador.js` |
| `public/js/engine/skfx78_ruina.js` | `client/src/motor/magias/luz/guerreiro-ruina.js` |
| `public/js/engine/skfx80_necro.js` | `client/src/motor/magias/luz/necromante.js` |
| `public/js/engine/skfx80_guard.js` | `client/src/motor/magias/luz/guardiao.js` |
| `public/js/engine/skfx80_monge.js` | `client/src/motor/magias/luz/monge.js` |
| `public/js/engine/skfx80_inv.js` | `client/src/motor/magias/luz/invocador.js` |
| `public/js/engine/skfx80_mago.js` | `client/src/motor/magias/luz/mago.js` |
| `public/js/engine/skfx80_sac.js` | `client/src/motor/magias/luz/sacerdotisa.js` |
| `public/js/engine/skfx80_somb.js` | `client/src/motor/magias/luz/arqueira-sombria.js` |
| `public/js/engine/skfx80_guer.js` | `client/src/motor/magias/luz/guerreiro.js` |
| `public/js/game/maps.js` | `client/src/jogo/mundo/mapas.js` |
| `public/js/game/cities.js` | `client/src/jogo/mundo/cidades.js` |
| `public/js/game/cidades46.js` | `client/src/jogo/mundo/valdoria-principal.js` |
| `public/js/game/valdoria101.js` | `client/src/jogo/mundo/obras-valdoria.js` |
| `public/js/game/obras102.js` | `client/src/jogo/mundo/obras-arredores.js` |
| `public/js/game/rotas96.js` | `client/src/jogo/mundo/rotas.js` |
| `public/js/game/reinos.js` | `client/src/jogo/mundo/castelos.js` |
| `public/js/game/interior.js` | `client/src/jogo/mundo/interiores.js` |
| `public/js/game/entradas.js` | `client/src/jogo/mundo/entradas.js` |
| `public/js/game/travel.js` | `client/src/jogo/mundo/viagem.js` |
| `public/js/game/weather.js` | `client/src/jogo/mundo/clima.js` |
| `public/js/game/vida.js` | `client/src/jogo/mundo/vida-na-cidade.js` |
| `public/js/game/lia.js` | `client/src/jogo/mundo/dona-lia.js` |
| `public/js/game/floors.js` | `client/src/jogo/dungeon/andares.js` |
| `public/js/game/mines.js` | `client/src/jogo/dungeon/minas.js` |
| `public/js/game/torremapa.js` | `client/src/jogo/dungeon/torre-cenario.js` |
| `public/js/game/torre.js` | `client/src/jogo/dungeon/torre.js` |
| `public/js/game/monsters.js` | `client/src/jogo/combate/monstros.js` |
| `public/js/game/combat.js` | `client/src/jogo/combate/dano.js` |
| `public/js/game/skills.js` | `client/src/jogo/combate/habilidades.js` |
| `public/js/game/macro.js` | `client/src/jogo/combate/macro.js` |
| `public/js/game/esquiva.js` | `client/src/jogo/combate/esquiva.js` |
| `public/js/game/combo79.js` | `client/src/jogo/combate/golpe-final.js` |
| `public/js/game/dummies.js` | `client/src/jogo/combate/fantoches.js` |
| `public/js/game/arena.js` | `client/src/jogo/combate/arena.js` |
| `public/js/game/player.js` | `client/src/jogo/heroi/movimento.js` |
| `public/js/game/progress.js` | `client/src/jogo/heroi/experiencia.js` |
| `public/js/game/loot.js` | `client/src/jogo/heroi/saque.js` |
| `public/js/game/cosmetics.js` | `client/src/jogo/heroi/cosmeticos.js` |
| `public/js/game/mestre.js` | `client/src/jogo/heroi/mestres.js` |
| `public/js/game/story.js` | `client/src/jogo/heroi/historia.js` |
| `public/js/game/party.js` | `client/src/jogo/heroi/grupo.js` |
| `public/js/game/allies.js` | `client/src/jogo/pets/aliados.js` |
| `public/js/game/petgear.js` | `client/src/jogo/pets/equipamento.js` |
| `public/js/game/petlado.js` | `client/src/jogo/pets/lados.js` |
| `public/js/game/gather.js` | `client/src/jogo/profissoes/coleta.js` |
| `public/js/game/fishing.js` | `client/src/jogo/profissoes/pesca.js` |
| `public/js/game/farm.js` | `client/src/jogo/profissoes/horta.js` |
| `public/js/game/farm_animals.js` | `client/src/jogo/profissoes/animais.js` |
| `public/js/game/house.js` | `client/src/jogo/casa/casa.js` |
| `public/js/game/casa60.js` | `client/src/jogo/casa/quintal-porao-visitas.js` |
| `public/js/game/salao.js` | `client/src/jogo/casa/salao-guilda.js` |
| `public/js/game/invasao.js` | `client/src/jogo/eventos/invasao.js` |
| `public/js/game/eventos.js` | `client/src/jogo/eventos/eventos.js` |
| `public/js/ui/base.js` | `client/src/interface/base.js` |
| `public/js/ui/hud.js` | `client/src/interface/hud/hud.js` |
| `public/js/ui/layout.js` | `client/src/interface/hud/arranjo.js` |
| `public/js/ui/mobile.js` | `client/src/interface/hud/direcional.js` |
| `public/js/ui/cel103.js` | `client/src/interface/hud/celular.js` |
| `public/js/ui/farm106.js` | `client/src/interface/hud/farm-fechado.js` |
| `public/js/ui/tela79.js` | `client/src/interface/hud/tela-livre.js` |
| `public/js/ui/nova48.js` | `client/src/interface/hud/barra-zoom-atualizacao.js` |
| `public/js/ui/arauto94.js` | `client/src/interface/hud/arauto.js` |
| `public/js/ui/chat.js` | `client/src/interface/hud/chat.js` |
| `public/js/ui/notify.js` | `client/src/interface/hud/avisos.js` |
| `public/js/ui/login.js` | `client/src/interface/entrada/login.js` |
| `public/js/ui/title.js` | `client/src/interface/entrada/titulo.js` |
| `public/js/ui/chars.js` | `client/src/interface/entrada/personagens.js` |
| `public/js/ui/create.js` | `client/src/interface/entrada/criacao.js` |
| `public/js/ui/enter.js` | `client/src/interface/entrada/entrar.js` |
| `public/js/ui/tutorial.js` | `client/src/interface/entrada/tutorial.js` |
| `public/js/ui/nova66.js` | `client/src/interface/entrada/volume-novidades.js` |
| `public/js/ui/nova46.js` | `client/src/interface/janelas/janelas.js` |
| `public/js/ui/hoje.js` | `client/src/interface/janelas/hoje.js` |
| `public/js/ui/estilo.js` | `client/src/interface/janelas/estilo.js` |
| `public/js/ui/bag.js` | `client/src/interface/janelas/mochila.js` |
| `public/js/ui/forge.js` | `client/src/interface/janelas/forja.js` |
| `public/js/ui/wheel.js` | `client/src/interface/janelas/roda.js` |
| `public/js/ui/skills_ui.js` | `client/src/interface/janelas/habilidades.js` |
| `public/js/ui/missions.js` | `client/src/interface/janelas/missoes.js` |
| `public/js/ui/pets.js` | `client/src/interface/janelas/pets.js` |
| `public/js/ui/prof.js` | `client/src/interface/janelas/profissoes.js` |
| `public/js/ui/dungeons.js` | `client/src/interface/janelas/dungeons.js` |
| `public/js/ui/map.js` | `client/src/interface/janelas/mapa.js` |
| `public/js/ui/menu.js` | `client/src/interface/janelas/menu.js` |
| `public/js/ui/guardaroupa.js` | `client/src/interface/janelas/guarda-roupa.js` |
| `public/js/ui/npc.js` | `client/src/interface/janelas/npc.js` |
| `public/js/ui/travel.js` | `client/src/interface/janelas/viagem.js` |
| `public/js/ui/fishing.js` | `client/src/interface/janelas/pesca.js` |
| `public/js/ui/farm.js` | `client/src/interface/janelas/horta.js` |
| `public/js/ui/story.js` | `client/src/interface/janelas/historia.js` |
| `public/js/ui/casino.js` | `client/src/interface/janelas/cassino.js` |
| `public/js/ui/brasoes.js` | `client/src/interface/janelas/brasoes.js` |
| `public/js/ui/guilda.js` | `client/src/interface/janelas/guilda.js` |
| `public/js/ui/ranks.js` | `client/src/interface/janelas/ranking.js` |
| `public/js/adm/base.js` | `client/src/adm/base.js` |
| `public/js/adm/commands.js` | `client/src/adm/comandos.js` |
| `public/js/adm/panel.js` | `client/src/adm/painel.js` |
| `public/js/adm/live.js` | `client/src/adm/painel-online.js` |
| `public/js/adm/accounts.js` | `client/src/adm/contas.js` |
| `public/js/adm/theme.js` | `client/src/adm/tema.js` |
| `public/js/adm/draw.js` | `client/src/adm/desenho.js` |
| `public/js/adm/poder94.js` | `client/src/adm/poderes.js` |
| `public/js/adm/editor_monster.js` | `client/src/adm/editores/monstros.js` |
| `public/js/adm/editor_dungeon.js` | `client/src/adm/editores/dungeons.js` |
| `public/js/adm/dun_live.js` | `client/src/adm/editores/dungeon-no-mapa.js` |
| `public/js/adm/shop_editor.js` | `client/src/adm/editores/lojas.js` |
| `public/js/adm/editor_city.js` | `client/src/adm/editores/cidade.js` |
| `public/js/adm/bloqueios108.js` | `client/src/adm/editores/cidade-bloqueios.js` |
| `public/js/adm/editor_mapa.js` | `client/src/adm/editores/mapa.js` |
| `public/js/adm/npcs100.js` | `client/src/adm/editores/npcs.js` |
| `public/js/adm/sprite_import.js` | `client/src/adm/editores/importar-sprite.js` |
| `public/js/ui/menu110.js` | `client/src/interface/hud/menu-grupos.js` |

## Visual (CSS)

Os 20 arquivos de `public/css` foram divididos por funcionalidade em `client/css/` (`base`, `entrada`, `hud`, `janelas`, `adm`).
Quem carrega tudo é `client/css/principal.css`, na ordem que mantém o visual igual. Arquivo com número (`mochila.2.css`) guarda ajustes que precisam vir depois de outros módulos.

## Servidor

Os 7 arquivos de `src/` viraram `server/`. Veja [SERVIDOR.md](SERVIDOR.md).

## Ferramentas

| Antes | Agora |
|---|---|
| `ferramentas/gera_regras.mjs` | `tools/regras/gera.mjs` (`npm run regras`) |
| `ferramentas/*` | `tools/jogo/` |
| `ferramentas_arte/` | `tools/arte/` |
| `ferramentas/nomes_repetidos.py` | não é mais preciso: o build acusa nome repetido |
| `ferramentas/poder_sim.mjs` | saiu: já não rodava |
