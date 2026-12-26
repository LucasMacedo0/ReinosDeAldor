/* Prêmio de código de presente: só campos conhecidos, com limites. */
import { num } from '../comum/numeros.js';
import { clip } from '../comum/texto.js';

/* prêmio de código: só campos conhecidos, com limites */
export function cleanReward(r) {
  r = r && typeof r === 'object' ? r : {};
  const o = {};
  if (+r.gold) o.gold = Math.floor(num(r.gold, 0, 1e12));
  if (+r.fichas) o.fichas = Math.floor(num(r.fichas, 0, 1e6));
  if (+r.ph) o.ph = Math.floor(num(r.ph, 0, 9999));
  if (+r.pm) o.pm = Math.floor(num(r.pm, 0, 9999));
  if (+r.gemas) o.gemas = Math.floor(num(r.gemas, 0, 100));
  if (r.item != null && r.item !== '') o.item = num(r.item, 0, 5) | 0;
  if (typeof r.cosm === 'string' && /^[a-z_]{2,30}$/.test(r.cosm)) o.cosm = r.cosm;
  if (typeof r.mat === 'string' && /^[a-z_]{2,30}$/.test(r.mat) && +r.matN) {
    o.mat = r.mat;
    o.matN = Math.floor(num(r.matN, 1, 99999));
  }
  if (r.msg) o.msg = clip(r.msg, 120);
  return o;
}
