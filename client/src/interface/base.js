import '../motor/controles.js'; // ordem de carga
import { PIXI } from '../dados/icones/interface.js';
import { $ } from '../core/util.js';
import { saveAcct } from '../servicos/conta.js';
import { MAP } from '../core/estado.js';
import { audioScene } from '../motor/audio.js';
import { hideItemTip } from './janelas/mochila.js';
import { TUTS } from './entrada/tutorial.js';
import { admShow } from '../adm/base.js';
/* =====================================================================
   INTERFACE: login, personagens, criação, HUD e janelas
   ===================================================================== */
/* ícones em pixel art (atlas assets/ui/icones.png) */
const pixIdx = n => PIXI.map[n] ?? PIXI.map['sparkles'] ?? 0;
const ic = (n, cls = '') => {
  if (n && n.startsWith('fa:')) {
    const i = ['ovo', 'leite', 'la', 'trufa'].indexOf(n.slice(3));
    return `<i class="pi ${cls}" style="background:url(assets/farm/farm.png?v=18) ${-i}em -6em/7.5em auto no-repeat" aria-hidden="true"></i>`;
  }
  if (n && n.startsWith('img:'))
    return `<i class="pi ${cls}" style="background:url(assets/${n.slice(4)}.png?v=18) center/contain no-repeat" aria-hidden="true"></i>`;
  const k = pixIdx(n);
  return `<i class="pi ${cls}" style="background-position:${-(k % PIXI.cols)}em ${-Math.floor(k / PIXI.cols)}em" aria-hidden="true"></i>`;
};
/* o mesmo ícone dentro de um desenho SVG (roda de habilidades) */
const pixSvg = (n, x, y, size, dim) => {
  const k = pixIdx(n),
    S = PIXI.size;
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${(k % PIXI.cols) * S} ${Math.floor(k / PIXI.cols) * S} ${S} ${S}"${dim ? ' opacity=".4"' : ''}><image href="assets/ui/icones.png" width="${PIXI.cols * S}" height="${PIXI.rows * S}" style="image-rendering:pixelated"/></svg>`;
};
let SCREEN = 'load',
  WINSTACK = [];
const SWATCH = [
  '#e8e2d0',
  '#c9c9c9',
  '#6b6f7a',
  '#2a2a2e',
  '#8b2323',
  '#c0392b',
  '#e5484d',
  '#ff8a3d',
  '#c9a227',
  '#f2d488',
  '#3f7a3a',
  '#2f5a2a',
  '#3ddc84',
  '#2f6fd6',
  '#2440a0',
  '#5bc0eb',
  '#6b3fa0',
  '#b36bff',
  '#ff6bb0',
  '#6b4a2b',
  '#8a6a3a',
  '#b4462a',
];
const HAIRC = [
  '#f1e3b4',
  '#e2c27a',
  '#c49a62',
  '#8a5a2b',
  '#4a2f1d',
  '#1d1a1a',
  '#b4462a',
  '#e8e8e8',
  '#7d7d86',
  '#6fa8ff',
  '#b36bff',
  '#ff6bb0',
  '#3ddc84',
];
const TONEC = {
  light: '#f0c8a0',
  amber: '#e0a874',
  olive: '#c69a6a',
  bronze: '#a8754c',
  brown: '#7a5034',
  black: '#4a3022',
};
const HAIRN = {
  plain: 'Curto',
  spiked: 'Espetado',
  long: 'Longo',
  messy1: 'Bagunçado',
  buzzcut: 'Raspado',
  ponytail: 'Rabo',
  bob: 'Chanel',
  pixie: 'Pixie',
  bunches: 'Marias',
  xlong: 'Muito longo',
  moicano: 'Moicano',
  coque: 'Coque',
  afro: 'Black power',
  tranca: 'Trança',
  topete: 'Topete',
  cachos: 'Cachos',
};
const EYEN = { normal: 'Normais', grandes: 'Grandes', finos: 'Finos', sonolentos: 'Sonolentos' };
const MARKN = {
  cicatriz_olho: 'No olho',
  cicatriz_bochecha: 'Na bochecha',
  cicatriz_x: 'Em X',
  tatu_tribal: 'Tribal',
  tatu_lua: 'Lua',
  tatu_lagrima: 'Lágrima',
  pintura_guerra: 'Pintura de guerra',
};
const EYEC = ['#3a2a2e', '#6b4a2b', '#3f7a3a', '#2f6fd6', '#5bc0eb', '#8a8a96', '#b36bff', '#e5484d', '#f2c94c'];
/* ---------------- log, banner ---------------- */
function log(t, c = 'g', col) {
  const ul = $('log');
  if (!ul) return;
  const li = document.createElement('li');
  li.textContent = t;
  li.className = c;
  if (col) li.style.color = col;
  ul.appendChild(li);
  while (ul.children.length > 10) ul.firstChild.remove();
}
let bnT = 0;
function banner(a, b) {
  $('bnN').textContent = a;
  $('bnS').textContent = b;
  const el = $('banner');
  el.style.opacity = 1;
  clearTimeout(bnT);
  bnT = setTimeout(() => (el.style.opacity = 0), 2400);
}
function uiArea(z) {
  $('locN').textContent = z[0];
  $('locS').textContent = z[1];
  $('locI').innerHTML = ic(z[2]);
  if (SCREEN === 'game' && MAP && MAP.kind === 'city' && z[0]) banner(z[0], z[1]);
}
function uiLoading(b) {
  $('busy').hidden = !b;
}
function uiDead(b) {
  $('dead').hidden = !b;
}
function uiPlaying() {
  return SCREEN === 'game';
}
function show(scr) {
  SCREEN = scr;
  for (const id of ['login', 'chars', 'create']) $(id).hidden = id !== scr;
  $('hud').hidden = scr !== 'game';
  if (typeof admShow === 'function') admShow();
  if (scr !== 'game') audioScene();
}
/* ---------------- janelas ---------------- */
function openWin(title, html, o = {}) {
  if (typeof hideItemTip === 'function') hideItemTip();
  TUTS.win = String(title)
    .replace(/<[^>]+>/g, '')
    .trim();
  const w = $('win');
  w.hidden = false;
  w.className = 'ov' + (o.wide ? ' wide' : '');
  // nome da janela, para o desenho de cada uma (css/janelas/largas.css)
  w.dataset.t = (TUTS.win.match(/[A-Za-zÀ-ÿ]+/) || [''])[0]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  $('winT').innerHTML = title;
  $('winB').innerHTML = html;
  WINSTACK = [o.id || 'w'];
  if (o.after) o.after($('winB'));
  return $('winB');
}
/* para quem espera o servidor com uma janela aberta: guarda qual era e diz depois se ela ainda está na tela. Sem isto, a resposta
   atrasada reabria uma janela que a pessoa já tinha fechado, às vezes no meio da luta */
function janelaFica() {
  const t = TUTS.win;
  return () => !$('win').hidden && TUTS.win === t;
}
function uiCloseTop() {
  if (!$('win').hidden) {
    $('win').hidden = true;
    WINSTACK = [];
    return true;
  }
  return false;
}
function uiCloseAll() {
  $('win').hidden = true;
  WINSTACK = [];
}
$('win').addEventListener('click', e => {
  if (e.target === $('win') || e.target.closest('[data-x]')) uiCloseAll();
  setTimeout(saveAcct, 30);
});
$('win').addEventListener('change', () => setTimeout(saveAcct, 30));

export {
  log,
  SCREEN,
  uiCloseAll,
  openWin,
  janelaFica,
  ic,
  banner,
  uiLoading,
  uiDead,
  EYEC,
  SWATCH,
  HAIRC,
  uiArea,
  uiPlaying,
  uiCloseTop,
  show,
  MARKN,
  EYEN,
  HAIRN,
  TONEC,
  pixSvg,
  WINSTACK,
};
export function $set_log(v) {
  return (log = v);
}
export function $set_banner(v) {
  return (banner = v);
}
export function $set_show(v) {
  return (show = v);
}
export function $set_openWin(v) {
  return (openWin = v);
}
export function $set_uiCloseAll(v) {
  return (uiCloseAll = v);
}
