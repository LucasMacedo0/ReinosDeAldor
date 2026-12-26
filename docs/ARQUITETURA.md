# Arquitetura do Reinos de Aldor

Este documento é o contrato do projeto: onde cada coisa fica e como as partes conversam.

## Pastas

```
client/                 o jogo (Vite, ES Modules, Canvas 2D)
  index.html
  public/               vai para o ar como está: assets, sw.js, manifesto, _headers
  src/
    main.js             só dá a partida
    core/               segundo plano, início online, utilidades, relógio, estado, laço do jogo
    regras/             contas do jogo: atributos, itens, missões (sem tela)
    dados/              tabelas: classes, itens, dungeons, cidades, trajes, efeitos
    servicos/           conta, nuvem, progresso com o jogo fechado
    rede/               tempo real: grupo, PvP, partidas, chefes, quests, social
    motor/              desenho, personagem, efeitos, magias, áudio, controles
    jogo/               combate, herói, pets, mundo, dungeon, casa, profissões, eventos
    interface/          telas: entrada, hud e janelas, uma pasta por funcionalidade
    adm/                painel e editores
    compartilhado/      código usado igual no jogo e no servidor
server/                 Cloudflare Worker, banco e tempo real
tools/                  verificação, regras do servidor, simuladores, testes, arte
docs/                   documentação
```

## Regras

1. **Nomes** em português, minúsculos, sem acento, com hífen, sem número de versão.
2. **Só imports explícitos.** Nada de variável global nova. `window` é só para o que é do navegador.
3. **Estado compartilhado** (herói, mapa, monstros, conta) tem um dono só, que é o arquivo que o declara. Quem lê, importa.
   Quem precisa trocar o valor usa a função `$set_nome` que o dono exporta.
4. **Extensões**: vários sistemas acrescentam algo a uma função de outro (dano, morte do monstro, entrada na cidade).
   Cada um chama a versão anterior. A ordem importa e segue `tools/ordem.json`.
5. **Ordem de carga**: a primeira linha de cada módulo importa o anterior. Não apague nem troque essa linha.
   Módulo novo entra em `tools/ordem.json` e em `tools/classico.json`. `npm run verifica` acusa qualquer erro.
6. **Camadas**: `dados` e `regras` não desenham nada. `interface` não faz conta de jogo. O servidor confere tudo que vale prêmio.
7. **Regras do servidor**: `server/regras.js` é gerado a partir do jogo. Nunca edite à mão. Mudou regra: `npm run regras`.
8. **Versão**: um número só, em `package.json`. O jogo, o servidor e o cache leem dele.
9. **Banco**: nomes de tabelas, colunas, chaves e mensagens não mudam sem migração.
10. **Código com quebras de linha**: `npm run formata` antes de guardar.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | baixa as ferramentas |
| `npm run dev` | abre o jogo em http://localhost:5173, atualizando ao salvar |
| `npm run servidor` | servidor local em http://localhost:8787, com banco local (rode `npm run monta` antes) |
| `npm run regras` | gera as regras do servidor |
| `npm run verifica` | confere ordem, regras e configuração |
| `npm run monta` | monta a versão final em `dist/` |
| `npm run formata` | arruma quebras de linha e recuo |

Com `dev` e `servidor` abertos juntos, o jogo local usa o servidor local. Só com `dev`, o jogo abre no modo sem internet.

A publicação roda sozinha quando a `main` recebe um commit: `npm run build` põe o ID do banco, que fica só na Cloudflare, e monta o jogo.
