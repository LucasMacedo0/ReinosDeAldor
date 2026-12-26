# Reinos de Aldor

RPG de navegador em Canvas 2D e JavaScript (ES Modules), com servidor na Cloudflare.

- `client/`: o jogo, montado pelo Vite
- `server/`: contas, banco de dados (D1) e tempo real (Durable Objects)
- `tools/`: verificação, regras do servidor, simuladores e arte
- `docs/`: [como o projeto está organizado](docs/ARQUITETURA.md), [servidor](docs/SERVIDOR.md), [onde foi parar cada arquivo](docs/MAPA_ARQUIVOS.md) e [como criar dungeons](docs/COMO_CRIAR_DUNGEON.md)

## Rodar no computador

Precisa do Node 22 ou mais novo.

```
npm install
npm run dev
```

Abra http://localhost:5173. Assim o jogo roda no modo sem internet. Para testar contas e tempo real, abra outro terminal:

```
npm run monta
npm run servidor
```

O servidor local usa um banco só do seu computador e não toca no jogo que está no ar.

## Antes de guardar uma mudança

```
npm run formata
npm run regras
npm run verifica
npm run monta
```

## Publicação

Cada commit na branch `main` é publicado sozinho pela Cloudflare (Workers Builds), com o comando de build `npm run build`.
O ID do banco D1 **não fica no código**: é a variável de build `D1_DATABASE_ID`, colocada na configuração só na hora de publicar.
As tabelas do banco são criadas sozinhas no primeiro acesso.

Para trocar a versão, mude o número em `package.json`. O jogo, o servidor e o cache usam esse mesmo número.

## ADM

Num banco vazio, a primeira conta criada vira ADM. Para fixar outra conta, use a variável `ADMIN_LOGIN` em `wrangler.jsonc`.
