# Reinos de Aldor

RPG de navegador (Canvas 2D, JavaScript puro) com servidor na Cloudflare.

- `public/` — o jogo (HTML, CSS, JS, imagens, sons)
- `src/worker.js` — o servidor: contas, banco de dados (D1), tempo real (Durable Objects)
- `wrangler.jsonc` — configuração da Cloudflare
- `docs/` — como o código está organizado e como criar dungeons
- `ferramentas_arte/` — scripts Python que geram a arte original do jogo

## Publicação automática
Cada commit na branch `main` é publicado sozinho pela Cloudflare (Workers Builds).
O ID do banco D1 **não fica no código**: ele é guardado na Cloudflare como variável de build `D1_DATABASE_ID`
e o comando de build (`npm run build`) o coloca na configuração só na hora de publicar.
As tabelas do banco são criadas sozinhas no primeiro acesso (tabelas `users`, `sessions`, `saves`, `world`, `pvp`).

## ADM
A **primeira conta criada** no servidor vira ADM. Para escolher outra, defina a variável `ADMIN_LOGIN`
no painel da Cloudflare (Worker → Configurações → Variáveis). No ADM, tudo que você salvar nos editores
(dungeons, cidades, lojas, monstros) vai para o servidor e já vale para todos os jogadores.

## Rodar no computador
```
npm install
npx wrangler dev
```
e abra http://localhost:8787
