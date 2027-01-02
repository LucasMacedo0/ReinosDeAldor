import '../dados/icones/interface.js'; // ordem de carga
import { RELOGIO } from './relogio.js';
import { diaTxt, semTxt } from '../compartilhado/dias.js';
import { ADMF } from '../servicos/conta.js';
/* =====================================================================
   NÚCLEO: utilidades, fórmulas de progressão, atributos, itens e saves
   ===================================================================== */
const $ = id => document.getElementById(id);
/* v182: esconder o que já está escondido fazia o navegador refazer a conta dos painéis umas 40 vezes por segundo */
if (typeof HTMLElement !== 'undefined') {
  const h = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidden');
  if (h && h.set)
    Object.defineProperty(HTMLElement.prototype, 'hidden', {
      ...h,
      set(v) {
        if (typeof v !== 'boolean' || v !== this.hasAttribute('hidden')) h.set.call(this, v);
      },
    });
}
const esc = s =>
  String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x) - (a.rx || 0) - (b.rx || 0), Math.abs(a.y - b.y)); // rx = meia largura dos chefes gigantes
const D4 = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];
const T = 32;
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
function fmt(n) {
  if (!isFinite(n)) return Math.abs(n) === Infinity ? '∞' : '0'; // valor que faltou é zero, e não infinito
  n = Math.floor(n);
  if (Math.abs(n) < 10000)
    return Math.abs(n) < 1000 ? '' + n : ((n / 1000) | 0) + '.' + String(Math.abs(n) % 1000).padStart(3, '0'); // antes usava toLocaleString, 20 vezes mais lento
  let i = 0;
  while (Math.abs(n) >= 999.5 && i < SUF.length - 1) {
    // 999.999 é "1,00M", e não "1000K"
    n /= 1000;
    i++;
  }
  return (
    (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace(/\.0+$/, '').replace('.', ',') + SUF[i]
  ); // 25K, e não 25,0K
}
/* "1 item", "3 itens". O número pode já vir formatado. pls: só a palavra, para quando o número está em negrito */
const pls = (v, um, mais) => (String(v) === '1' ? um : mais),
  pl = (v, um, mais) => `${v} ${pls(v, um, mais)}`;
const today = () => diaTxt(RELOGIO.agora());
const weekId = () => semTxt(RELOGIO.agora());
/* o Natal só acontece quando está ligado para todos (v110). Antes ligava sozinho em dezembro */
const isXmas = () => (typeof ADMF !== 'undefined' && ADMF.xmas != null ? ADMF.xmas : window.NATAL === true);
const MAXLVL = 1e9;

/* imagem que não chegou (a internet piscou) é pedida de novo, cada vez com mais calma. Antes ela sumia até a pessoa recarregar a página */
function teima(im) {
  let n = 0;
  im.addEventListener('error', () => {
    if (n++ < 8) setTimeout(() => (im.src = String(im.src)), Math.min(30e3, 1000 * 2 ** n));
  });
  return im;
}
export { teima, clamp, fmt, pl, pls, pick, esc, today, weekId, T, $, isXmas, D4, cheb, ri, MAXLVL };
