/* Texto: cortar, limitar tamanho e converter bytes. */

export const enc = new TextEncoder();
export const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

export const quanto = ms => {
  const m = Math.max(1, Math.ceil(ms / 60e3));
  return m >= 60 ? '1 hora' : `${m} minuto${m > 1 ? 's' : ''}`;
};

export const clip = (s, n) => String(s ?? '').slice(0, n);

export const small = (o, n) => {
  if (!o || typeof o !== 'object') return null;
  const t = JSON.stringify(o);
  return t.length <= n ? JSON.parse(t) : null;
};
