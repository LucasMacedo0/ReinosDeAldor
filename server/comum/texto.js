/* Texto: cortar, limitar tamanho e converter bytes. */

export const enc = new TextEncoder();
export const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

export const quanto = ms => {
  const m = Math.max(1, Math.ceil(ms / 60e3));
  return m >= 60 ? '1 hora' : `${m} minuto${m > 1 ? 's' : ''}`;
};

export const clip = (s, n) => String(s ?? '').slice(0, n);

/* aparência do herói: cor é #rrggbb e nome de peça é texto simples. Uma cor quebrada parava o desenho no aparelho de quem visse a pessoa */
export function lookLimpo(L) {
  if (!L || typeof L !== 'object') return L;
  for (const k in L) {
    const v = L[k];
    if (typeof v !== 'string') continue;
    if (/^(hair|chest|legs|feet|acc|eye|tat)C$/.test(k)) {
      if (!/^#[0-9a-f]{6}$/i.test(v)) L[k] = '#808080';
    } else if (/[<>&"`\u0000-\u001f]/.test(v)) L[k] = '';
  }
  return L;
}
export const small = (o, n) => {
  if (!o || typeof o !== 'object') return null;
  const t = JSON.stringify(o);
  return t.length <= n ? JSON.parse(t) : null;
};
