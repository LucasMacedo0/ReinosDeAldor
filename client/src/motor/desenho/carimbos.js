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
/* v153: esticar imagem com suavização é o que mais pesa num quadro; colar uma já do tamanho certo custa uns 15% disso.
   naEscala guarda a imagem no tamanho exato em que ela aparece na tela (w, h em pontos da tela) */
const ESCALA = { id: new WeakMap(), n: 0, M: new Map(), px: 0 };
function naEscala(im, w, h) {
  w = Math.max(1, Math.round(w));
  h = Math.max(1, Math.round(h));
  let i = ESCALA.id.get(im);
  if (!i) ESCALA.id.set(im, (i = ++ESCALA.n));
  const ch = i + '|' + w + '|' + h;
  let c = ESCALA.M.get(ch);
  if (c) return c;
  if (ESCALA.px > 8e6) {
    ESCALA.M.clear();
    ESCALA.px = 0;
  }
  c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'low';
  g.drawImage(im, 0, 0, w, h);
  ESCALA.M.set(ch, c);
  ESCALA.px += w * h;
  return c;
}
/* brilho redondo somado à tela: g já está em pontos da tela, com 'lighter' ligado. Com o zoom mexendo o tamanho muda a cada
   quadro: aí não vale a pena guardar */
const ZOOM_ANT = { q: 0 };
const zoomFirme = q => {
  const ok = ZOOM_ANT.q === q;
  ZOOM_ANT.q = q;
  return ok;
};
function brilhaEm(g, im, x, y, w, h, firme) {
  if (firme) {
    const c = naEscala(im, w, h);
    g.imageSmoothingEnabled = false;
    g.drawImage(c, Math.round(x), Math.round(y));
  } else {
    g.imageSmoothingEnabled = true;
    g.drawImage(im, x, y, w, h);
  }
}
/* a luz da tela inteira é um mapa pequeno esticado com suavização. Agora ele é suavizado só até metade do tamanho da tela
   (e só quando muda) e dobrado sem suavizar na hora de colar: numa luz macia não dá para ver a diferença, e o quadro
   gasta bem menos. No celular e no Safari a placa de vídeo já estica de graça: continua direto */
class LuzGrande {
  constructor() {
    this.c = null;
    this.pronta = false;
  }
  solta() {
    if (this.c) this.c.width = this.c.height = 1;
    this.pronta = false;
  }
  /* im cobre o pedaço do mundo que começa em (x, y) e mede larg × alt; q = pontos da tela por ponto do mundo */
  nova(im, x, y, larg, alt, q) {
    const w = Math.max(1, Math.round((larg * q) / 2)),
      h = Math.max(1, Math.round((alt * q) / 2)),
      c = (this.c = this.c || document.createElement('canvas'));
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'copy';
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'low';
    g.drawImage(im, 0, 0, w, h);
    this.pronta = true;
    Object.assign(this, { x, y, q });
  }
  /* cx, cy = canto da câmera em pontos da tela */
  cola(g, cx, cy) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    const { c, q } = this;
    g.drawImage(c, Math.round(this.x * q) - cx, Math.round(this.y * q) - cy, c.width * 2, c.height * 2);
    g.restore();
  }
}
/* escuridão dos eventos (Traidor e Labirinto): im cobre o mundo a partir de (ox, oy) e mede larg × alt */
function escuroNaTela(G, g, im, ox, oy, larg, alt) {
  if (CELULAR || APPLE) {
    g.imageSmoothingEnabled = true;
    g.drawImage(im, ox, oy, larg, alt);
    return;
  }
  const q = g.getTransform().a;
  G.nova(im, ox, oy, larg, alt, q);
  G.cola(g, Math.round(ox * q), Math.round(oy * q));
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

export {
  sombraTex,
  TINGIDA,
  folhaGelo,
  sombra,
  APPLE,
  CELULAR,
  brilhoTex,
  luzTex,
  txtQ,
  textoPronto,
  poeH,
  poe,
  larg,
  brilhaEm,
  zoomFirme,
  LuzGrande,
  escuroNaTela,
};
export function $set_sombraTex(v) {
  return (sombraTex = v);
}
