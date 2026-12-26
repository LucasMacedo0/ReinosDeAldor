/* Base da conferência: número seguro e chave própria. Aqui "num" vira 0 no que não é número. */

/* v107: consulta a tabelas só por chave própria: 'constructor' e afins nunca valem nada */
export const tem = (o, k) => o != null && Object.hasOwn(o, k);
export const CHAVE = k => typeof k === 'string' && /^[a-z_0-9]{1,40}$/i.test(k) && !(k in Object.prototype);
export const num = v => (Number.isFinite(+v) ? +v : 0);
export const clampN = (v, a, b) => Math.max(a, Math.min(b, num(v)));
