/* REINOS DE ALDOR: servidor (Cloudflare Workers + D1 + Durable Objects). Esta é só a entrada.
   · /api/*   contas, salvamento, mundo, ranks e tempo real: http/roteador.js
   · World    jogadores na cidade, chat, grupo, PvP e partidas (Durable Object): duraveis/world.js
   · o resto  arquivos do jogo (pasta dist/)
   Segurança: senhas com PBKDF2 e sal, sessão em cookie HttpOnly/Secure, proteção contra CSRF (cabeçalho próprio e
   origem), limite de tentativas, validação e limite de tamanho em tudo que entra. */
import { comSeguranca, err } from './comum/resposta.js';
import { api } from './http/roteador.js';
import { mundo } from './servicos/mundo-vivo.js';

export { World } from './duraveis/world.js';

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        const r = await api(req, env, url);
        if (r.status === 101) return r;
        return comSeguranca(r);
      } catch (e) {
        console.error('erro', url.pathname, e && e.stack);
        ctx.waitUntil(
          mundo(env, { act: 'errsv', onde: url.pathname.slice(0, 60), e: String((e && e.stack) || e).slice(0, 600) }),
        );
        return comSeguranca(err('Erro no servidor.', 500));
      }
    }
    return comSeguranca(await env.ASSETS.fetch(req));
  },
};
