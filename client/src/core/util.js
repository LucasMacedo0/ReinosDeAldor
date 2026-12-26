import '../dados/icones/interface.js'; // ordem de carga
import { RELOGIO } from './relogio.js';
import { ADMF } from '../servicos/conta.js';
/* =====================================================================
   NÚCLEO: utilidades, fórmulas de progressão, atributos, itens e saves
   ===================================================================== */
const $ = id => document.getElementById(id);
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
  if (!isFinite(n)) return '∞';
  n = Math.floor(n);
  if (Math.abs(n) < 10000)
    return Math.abs(n) < 1000 ? '' + n : ((n / 1000) | 0) + '.' + String(Math.abs(n) % 1000).padStart(3, '0'); // antes usava toLocaleString, 20 vezes mais lento
  let i = 0;
  while (Math.abs(n) >= 1000 && i < SUF.length - 1) {
    n /= 1000;
    i++;
  }
  return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)).replace('.', ',') + SUF[i];
}
const today = () => {
  const d = new Date(RELOGIO.agora());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const weekId = () => {
  const d = new Date(RELOGIO.agora());
  const j = new Date(d.getFullYear(), 0, 1);
  return d.getFullYear() + '-S' + Math.ceil(((d - j) / 864e5 + j.getDay() + 1) / 7);
};
/* o Natal só acontece quando está ligado para todos (v110). Antes ligava sozinho em dezembro */
const isXmas = () => (typeof ADMF !== 'undefined' && ADMF.xmas != null ? ADMF.xmas : window.NATAL === true);
const MAXLVL = 1e9;

export { clamp, fmt, pick, esc, today, weekId, T, $, isXmas, D4, cheb, ri, MAXLVL };
