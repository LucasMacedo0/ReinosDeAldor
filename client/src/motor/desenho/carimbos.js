import '../personagem/aparencia.js'; // ordem de carga
import { now } from '../../core/estado.js';
/* =====================================================================
   DESENHO RÁPIDO — guarda prontos os desenhos que antes eram refeitos a
   cada quadro (luzes, brilhos, nomes, sombras, bichos congelados).
   É daqui que vem a maior parte do ganho de FPS.
   ===================================================================== */
/* que aparelho é este (v105) */
const APPLE =
  /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (/AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android|Edg/.test(navigator.userAgent));
const CELULAR =
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.maxTouchPoints > 1 && matchMedia('(pointer:coarse)').matches);
const CARIMBO = {};
/* luz redonda usada para abrir a escuridão */
function luzTex() {
  if (CARIMBO.luz) return CARIMBO.luz;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, '#000');
  r.addColorStop(0.55, 'rgba(0,0,0,.6)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return (CARIMBO.luz = c);
}
/* brilho colorido suave (uma imagem por cor) */
function brilhoTex(r, g, b) {
  const k = 'b' + (((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2));
  if (CARIMBO[k]) return CARIMBO[k];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgb(${r},${g},${b})`);
  gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr;
  x.fillRect(0, 0, 128, 128);
  return (CARIMBO[k] = c);
}
/* sombra oval dos personagens */
function sombraTex() {
  if (CARIMBO.sombra) return CARIMBO.sombra;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 24;
  const g = c.getContext('2d');
  g.scale(1, 24 / 64);
  const r = g.createRadialGradient(32, 32, 8, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,.5)');
  r.addColorStop(0.6, 'rgba(0,0,0,.36)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return (CARIMBO.sombra = c);
}
function sombra(c, x, y, rx, ry) {
  c.drawImage(sombraTex(), x - rx * 1.15, y - ry * 1.15, rx * 2.3, ry * 2.3);
}
/* textos com contorno: desenhados uma vez e reaproveitados */
const TXTC = new Map();
let txtQ = 0;
function textoPronto(t, col, font, q) {
  if (q !== txtQ) {
    TXTC.clear();
    txtQ = q;
  }
  const k = col + font + t;
  let e = TXTC.get(k);
  if (e) {
    e.u = now;
    return e;
  }
  if (TXTC.size > 500) {
    const lim = now - 4000;
    for (const [kk, v] of TXTC) if (v.u < lim) TXTC.delete(kk);
    if (TXTC.size > 500) TXTC.clear();
  }
  const px = parseFloat(/([\d.]+)px/.exec(font)[1]),
    c = document.createElement('canvas'),
    g = c.getContext('2d');
  g.font = font;
  const w = g.measureText(t).width + 8,
    h = px * 1.5 + 6;
  c.width = Math.ceil(w * q);
  c.height = Math.ceil(h * q);
  g.scale(q, q);
  g.font = font;
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(0,0,0,.9)';
  g.strokeText(t, w / 2, px * 1.1 + 3);
  g.fillStyle = col;
  g.fillText(t, w / 2, px * 1.1 + 3);
  e = { c, w: c.width / q, h: c.height / q, ox: w / 2, oy: px * 1.1 + 3, u: now };
  TXTC.set(k, e);
  return e;
}
/* folha de personagem tingida (gelo): pintada uma vez por folha, sem filtro */
const TINGIDA = new WeakMap();
function folhaGelo(im) {
  let c = TINGIDA.get(im);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = 0.45;
  g.fillStyle = '#6fc3ff';
  g.fillRect(0, 0, c.width, c.height);
  TINGIDA.set(im, c);
  return c;
}
/* só mexe na página quando o valor muda (evita recalcular a tela) */
function poe(el, t) {
  if (el && el._t !== t) {
    el._t = t;
    el.textContent = t;
  }
}
function poeH(el, t) {
  if (el && el._h !== t) {
    el._h = t;
    el.innerHTML = t;
  }
}
function larg(el, v) {
  v = Math.round(v * 5) / 5;
  if (el && el._w !== v) {
    el._w = v;
    el.style.width = v + '%';
  }
}

export { sombraTex, TINGIDA, folhaGelo, sombra, APPLE, CELULAR, brilhoTex, luzTex, txtQ, textoPronto, poeH, poe, larg };
export function $set_sombraTex(v) {
  return (sombraTex = v);
}
