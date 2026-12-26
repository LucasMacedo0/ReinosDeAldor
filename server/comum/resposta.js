/* Respostas HTTP: JSON, erro sempre em {error} e cabeçalhos de segurança. */

export const json = (o, st = 200, h = {}) =>
  new Response(JSON.stringify(o), {
    status: st,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h },
  });

export const err = (msg, st = 400) => json({ error: msg }, st);

const SEC = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin',
  'x-frame-options': 'SAMEORIGIN',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'cross-origin-opener-policy': 'same-origin',
  'strict-transport-security': 'max-age=31536000',
  /* só roda código do próprio site: um texto malicioso num nome ou no chat não consegue executar nada nem mandar dados para fora */
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
};

/* a mesma resposta, com os cabeçalhos de segurança */
export const comSeguranca = r => {
  const h = new Headers(r.headers);
  for (const k in SEC) h.set(k, SEC[k]);
  return new Response(r.body, { status: r.status, headers: h });
};
