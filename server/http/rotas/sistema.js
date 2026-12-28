/* Rotas do sistema: saúde do servidor e instalador do Windows. */
import { APPV } from '../../config.js';
import { err, json } from '../../comum/resposta.js';
import { freio } from '../../servicos/limites.js';

function saude() {
  return json({ ok: true, v: APPV, t: Date.now() });
}

async function instalador({ env, url, ip }) {
  /* monta o arquivo inteiro na memória a cada pedido: sem limite, uma pessoa sozinha gastava o servidor */
  if (freio('ex' + ip, 6, 60e3)) return err('Espere um minuto para baixar de novo.', 429);
  // instalador do Windows com o endereço deste servidor gravado dentro
  const r = await env.ASSETS.fetch(new Request(url.origin + '/downloads/ReinosDeAldor-base.exe'));
  if (!r.ok) return err('Instalador indisponível.', 404);
  const b = new Uint8Array(await r.arrayBuffer()),
    mk = new TextEncoder().encode('@@ALDOR_URL@@'),
    u = new TextEncoder().encode(url.origin + '/');
  let at = -1;
  for (let i = 0; i <= b.length - mk.length && at < 0; i++) {
    let ok = true;
    for (let j = 0; j < mk.length; j++)
      if (b[i + j] !== mk[j]) {
        ok = false;
        break;
      }
    if (ok) at = i;
  }
  if (at >= 0 && u.length < 280) {
    const s0 = at + mk.length;
    b.fill(0, s0, at + 300);
    b.set(u, s0);
  }
  return new Response(b, {
    headers: {
      'content-type': 'application/vnd.microsoft.portable-executable',
      'content-disposition': 'attachment; filename="Instalar Reinos de Aldor.exe"',
      'cache-control': 'no-store',
    },
  });
}

/* sem login */
export const publicas = { '* /api/health': saude, 'GET /api/instalador': instalador };
