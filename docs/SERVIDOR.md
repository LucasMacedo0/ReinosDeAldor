# Servidor

Entrada: `server/worker.js` (`default` e `export { World }`). Quem chama é a Cloudflare, pelo `wrangler.jsonc`.

## Pastas

| Onde | Para que serve |
|---|---|
| `config.js` | limites, versão e números fixos |
| `comum/` | funções pequenas sem estado: resposta, pedido, texto, números, freio, tabela |
| `http/roteador.js` | porta de `/api/*` e ordem das checagens |
| `http/rotas/` | uma família de rotas por arquivo |
| `servicos/` | regras do servidor: sessão, senha, conta, salvamento, conferência, guilda, ranks, cassino, moderação |
| `servicos/conferencia/` | partes da conferência do progresso: nível, itens, valor, limpeza, ritmo |
| `servicos/guilda/` | ações da guilda; `contexto.js` tem o que todas usam |
| `persistencia/` | tabelas do D1 e leituras com memória curta |
| `duraveis/world.js` | classe `World`: o que a Cloudflare chama (`fetch`, `alarm`, `webSocket*`) e o envio |
| `duraveis/world/` | resto da `World`, por assunto; `comandos.js` recebe os pedidos das rotas (`/mod`) |
| `duraveis/partidas/` | raide, 5×5, quests e salas; `base.js` tem a classe `Partidas` |
| `regras.js` | gerado por `npm run regras`. Nunca edite à mão |

`World` e `Partidas` recebem os métodos dos outros arquivos por `Object.assign` no `prototype`. Dentro deles, `this` é a própria classe. Dois arquivos não podem ter métodos com o mesmo nome.

## Ordem das checagens em `/api/*`

1. CSRF: `x-aldor: 1` e origem, em tudo que não é GET ou HEAD
2. 240 pedidos por minuto por endereço
3. `schema()`: cria as tabelas
4. rotas sem login (`publicas`)
5. sessão: sem ela, 401
6. rotas com login (`rotas`). As de ADM desta tabela chamam `isAdmin` dentro da função
7. `/api/admin/*`: o roteador confere o ADM e lê o corpo (`rotasAdm`)
8. 404

## Como acrescentar

**Rota.** Escreva a função no arquivo da família e ponha a chave na tabela certa no fim do arquivo:

```js
async function minhaRota({ req, env, url, u }) { … return json({ ok: true }); }
export const rotas = { …, 'POST /api/minha-rota': minhaRota };
```

`*` no lugar do método aceita qualquer um. Rota só de ADM vai em `rotasAdm` (recebe `b`, o corpo). Arquivo novo entra nas tabelas de `http/roteador.js`.

**Mensagem do jogo.** Acrescente um método com o nome da mensagem em `mensagens…`, em `duraveis/world/` ou `duraveis/partidas/`. Ele recebe `{ ws, a, m, t, save }`: conexão, dados do jogador, mensagem, hora e gravação. Chame `save()` depois de mudar `a`; a posição dele em relação a cada `await` importa.

**Comando de uma rota para o mundo.** Método em `duraveis/world/comandos.js`, chamado com `mundo(env, { act: 'nome', … })`. `act` desconhecido devolve erro e não faz nada.

**Ação da guilda.** Função em `servicos/guilda/` e nome na tabela do arquivo. Confira o cargo com `if (!pode(n)) return nao;`.

Chave repetida entre tabelas que se juntam dá erro ao ligar o servidor.

## Contratos

- Não mudam sem migração: tabelas, colunas, chaves do storage, nomes e campos das mensagens, classe `World`, ligações `DB` e `WORLD`, `idFromName('aldor')`.
- Erro sempre em `{ error }`. Cookie `aldor_s`.
- Salvamento: `{ sid, meta, chars, revs, del }` devolve `{ ok, revs, conflict, backup, fix }`. O formato antigo `{ data: { chars } }` ainda vale.
- Gasto e entrega vão na mesma transação: `cobra(env, u, id, custo, depois)` em `servicos/cobranca.js`. A gravação que não pode mais valer deixa vazia uma coluna `NOT NULL` e o banco desfaz tudo.
- Gasto feito no servidor devolve `cn`; o jogo guarda em `CH.casino.sn`. Sem isso o ouro é cobrado duas vezes.
- WebSocket fecha com 4000 (outra aba), 4003 (banido), 4004 (expulso).
- `chars.srv` só o servidor escreve. `rd5`/`rd10` = vitórias na raide, `rp5`/`rp10` = já ganhou o prêmio da semana.
- Chave que vem do jogador só consulta tabela com `tem(tabela, chave)` (`comum/tabela.js`).
- Nome de personagem mostrado a outro jogador passa por `nomeOk` (`servicos/nomes.js`).
- Cada memória tem um dono só: `limites.js` (`PEDE`, `SALVA`, `CAS_T`, `CMP_T`), `salvamento.js` (`FILA`), `conta.js` (`MIGR`), `ranks.js` (`RC`), `salao.js` (`SAL_T`), `fofocas.js` (`FOF`), `mundo-db.js` (`EV_C`, `MUNDO_DG`), `esquema.js` (`SCHEMA_OK`).
- Tabela nova com número de conta entra em `TAB_ID` (`persistencia/esquema.js`).

## Nomes parecidos

- `limpa`: em `conferencia/limpeza.js` conserta personagem; em `moderacao.js` normaliza texto.
- `pick`: em `comum/numeros.js` sorteia; em `regras.js` devolve o primeiro.
- `num`: em `comum/numeros.js` limita entre dois valores; em `conferencia/base.js` só troca o que não é número por 0.
- `freio`: `limites.js` e `partidas/salas.js` usam o mesmo código com memórias separadas.
