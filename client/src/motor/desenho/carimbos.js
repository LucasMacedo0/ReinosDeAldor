import '../personagem/aparencia.js'; // ordem de carga
import { now } from '../../core/estado.js';
import { semPlaca } from './quadro.js';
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
/* v167: caminhos de desenho que o teste do aparelho (core/laco.js) pode trocar.
   alb = álbum de imagens do Safari · lad = chão em quadrados prontos · meia = magias numa tela com metade dos pontos ·
   css = sem sombra e máscara nas peças da tela · para = desenho parado (só para medir) */
const ECON = { alb: 1, lad: 1, meia: 0, css: 0, para: 0, txt: '' };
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
/* v166: cola um pedaço de imagem que já foi esticado para o tamanho exato da tela. O desenho é o mesmo; o que muda é que a
   conta de esticar é feita uma vez só, e não em todo quadro. Vale quando o zoom está parado e não há giro nem espelho.
   No celular e no Safari a placa de vídeo já estica de graça: lá continua direto */
const COLA = { reto: false, q: 0, n: 0, ok: false, M: new Map(), visto: new Map(), f: 0, px: 0, max: 24e6, v: 0 };
function colaQuadro(q) {
  COLA.f++;
  if (q !== COLA.q) {
    COLA.visto.clear();
    COLA.q = q;
    COLA.n = 0;
    COLA.ok = COLA.reto = false;
    if (COLA.px > 6e6) colaSolta();
  } else if (!COLA.ok && ++COLA.n > 3) {
    COLA.ok = guardaPronta();
    COLA.reto = !COLA.ok && !CELULAR && !APPLE;
  }
}
/* v182: imagem pronta no tamanho exato só compensa quando é o processador que desenha. Com placa de vídeo, esticar sai de graça, e
   cada imagem guardada é mais uma para criar e mais uma troca para a placa: as lutas ficavam mais lentas, e não mais rápidas */
let PRONTA = null;
function guardaPronta() {
  if (PRONTA == null) PRONTA = !CELULAR && !APPLE && semPlaca();
  return PRONTA;
}
function colaSolta(parte = 1) {
  let n = Math.ceil(COLA.M.size * parte);
  for (const [k, c] of COLA.M) {
    if (n-- <= 0) break;
    COLA.px -= c.width * c.height;
    c.width = c.height = 0;
    COLA.M.delete(k);
  }
}
/* a mesma ideia para o que está girado, espelhado ou esticado (arma na mão, asa, raio): a posição dos cantos na tela, em pontos
   inteiros, diz qual imagem pronta serve */
function colaTorta(c, m, im, sx, sy, sw, sh, x, y, w, h) {
  const ux = Math.round(m.a * w),
    uy = Math.round(m.b * w),
    vx = Math.round(m.c * h),
    vy = Math.round(m.d * h),
    W = Math.abs(ux) + Math.abs(vx) + 2,
    H = Math.abs(uy) + Math.abs(vy) + 2;
  if (W * H > 1.2e5 || W * H < 40 || !im.width) return c.drawImage(im, sx, sy, sw, sh, x, y, w, h);
  let i = ESCALA.id.get(im);
  if (!i) ESCALA.id.set(im, (i = ++ESCALA.n));
  const liso = c.imageSmoothingEnabled,
    k =
      'r' +
      i +
      '|' +
      sx +
      '|' +
      sy +
      '|' +
      sw +
      '|' +
      sh +
      '|' +
      ux +
      '|' +
      uy +
      '|' +
      vx +
      '|' +
      vy +
      (liso ? 'l' : '');
  if (!COLA.M.has(k) && !jaVisto(k)) return c.drawImage(im, sx, sy, sw, sh, x, y, w, h);
  const px = Math.min(0, ux) + Math.min(0, vx) - 1,
    py = Math.min(0, uy) + Math.min(0, vy) - 1,
    q = colaFeita(k, W, H, g => {
      g.imageSmoothingEnabled = liso;
      g.imageSmoothingQuality = c.imageSmoothingQuality;
      g.setTransform(ux / sw, uy / sw, vx / sh, vy / sh, -px, -py);
      g.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
    });
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.drawImage(q, Math.round(m.a * x + m.c * y + m.e + px), Math.round(m.b * x + m.d * y + m.f + py));
  c.imageSmoothingEnabled = liso;
  c.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
}
/* só vale guardar o que volta em outros quadros com o mesmo tamanho: o que cresce ou gira sem parar passa dois ou três quadros
   igual e nunca mais se repete. v182: guardar isso criava 3 imagens novas por quadro na luta, mais caro que desenhar direto */
function jaVisto(k) {
  const f = COLA.visto.get(k);
  if (f && f.f === COLA.f) return f.n > 5;
  if (f) {
    f.f = COLA.f;
    return ++f.n > 5;
  }
  if (COLA.visto.size > 4000) COLA.visto.clear();
  COLA.visto.set(k, { f: COLA.f, n: 1 });
  return false;
}
function cola(c, im, sx, sy, sw, sh, x, y, w, h) {
  if (!COLA.ok && COLA.reto && w > 0 && h > 0) {
    /* com placa de vídeo: direto, mas nos mesmos pontos inteiros da tela, para o desenho sair igual */
    const m = c.getTransform();
    if (!m.b && !m.c && m.a === COLA.q && m.d === COLA.q) {
      const X = Math.round(x * m.a + m.e),
        Y = Math.round(y * m.d + m.f),
        W = Math.round((x + w) * m.a + m.e) - X,
        H = Math.round((y + h) * m.d + m.f) - Y;
      if (W > 0 && H > 0) c.drawImage(im, sx, sy, sw, sh, (X - m.e) / m.a, (Y - m.f) / m.d, W / m.a, H / m.d);
      return;
    }
  }
  if (!COLA.ok || w <= 0 || h <= 0) return c.drawImage(im, sx, sy, sw, sh, x, y, w, h);
  const m = c.getTransform();
  if (m.b || m.c || m.a !== COLA.q || m.d !== COLA.q) return colaTorta(c, m, im, sx, sy, sw, sh, x, y, w, h);
  const X = Math.round(x * m.a + m.e),
    Y = Math.round(y * m.d + m.f),
    W = Math.round((x + w) * m.a + m.e) - X,
    H = Math.round((y + h) * m.d + m.f) - Y;
  if (W < 1 || H < 1) return;
  if (W * H > 7e5) return c.drawImage(im, sx, sy, sw, sh, x, y, w, h);
  let i = ESCALA.id.get(im);
  if (!i) ESCALA.id.set(im, (i = ++ESCALA.n));
  const liso = c.imageSmoothingEnabled,
    k = i + '|' + sx + '|' + sy + '|' + sw + '|' + sh + '|' + W + '|' + H + (liso ? 'l' : '');
  let q = COLA.M.get(k);
  if (!q) {
    if (!jaVisto(k)) return c.drawImage(im, sx, sy, sw, sh, x, y, w, h);
    if (COLA.px > COLA.max) colaSolta(0.5);
    q = document.createElement('canvas');
    q.width = W;
    q.height = H;
    const g = q.getContext('2d');
    g.imageSmoothingEnabled = liso;
    g.imageSmoothingQuality = c.imageSmoothingQuality;
    g.drawImage(im, sx, sy, sw, sh, 0, 0, W, H);
    COLA.M.set(k, q);
    COLA.px += W * H;
  } else if (q._u !== COLA.v) {
    /* usado há pouco vai para o fim da fila: quem sai primeiro é o que ninguém usa */
    COLA.M.delete(k);
    COLA.M.set(k, q);
  }
  q._u = COLA.v;
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (liso) c.imageSmoothingEnabled = false;
  c.drawImage(q, X, Y);
  if (liso) c.imageSmoothingEnabled = true;
  c.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
}
setInterval(() => COLA.v++, 1000);
/* imagem pronta que o próprio desenho pinta (árvore inclinada pelo vento, tufo de capim): fn(g) desenha uma vez, depois é só colar */
function colaFeita(k, W, H, fn) {
  let q = COLA.M.get(k);
  if (!q) {
    if (COLA.px > COLA.max) colaSolta(0.5);
    q = document.createElement('canvas');
    q.width = W;
    q.height = H;
    const g = q.getContext('2d');
    g.imageSmoothingEnabled = true;
    fn(g);
    COLA.M.set(k, q);
    COLA.px += W * H;
  } else if (q._u !== COLA.v) {
    COLA.M.delete(k);
    COLA.M.set(k, q);
  }
  q._u = COLA.v;
  return q;
}
/* número fixo de cada imagem */
const imId = im => {
  let i = ESCALA.id.get(im);
  if (!i) ESCALA.id.set(im, (i = ++ESCALA.n));
  return i;
};
/* a câmera desta tela aceita imagem pronta? devolve a escala dela */
const colaServe = m => COLA.ok && !m.b && !m.c && m.a === COLA.q && m.d === COLA.q;
const colaInteira = (c, im, x, y, w = im.width, h = im.height) => cola(c, im, 0, 0, im.width, im.height, x, y, w, h);
/* "desenha e soma luz por cima" num desenho só: a imagem já sai com a luz somada. Onde a cor passa do branco, a opacidade sobe junto,
   e o resultado na tela é o mesmo dos dois passos. Vale para qualquer aparelho: é metade dos desenhos das magias */
const COM_LUZ = { M: new Map(), px: 0 };
function comLuz(im, luz) {
  luz = Math.round(luz * 20) / 20;
  if (luz <= 0) return im;
  let i = ESCALA.id.get(im);
  if (!i) ESCALA.id.set(im, (i = ++ESCALA.n));
  const k = i + '|' + luz;
  let c = COM_LUZ.M.get(k);
  if (c) {
    if (c._u !== COLA.v) {
      COM_LUZ.M.delete(k);
      COM_LUZ.M.set(k, c);
      c._u = COLA.v;
    }
    return c;
  }
  c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  /* a conta é feita num rascunho da memória comum: ler de volta da placa de vídeo parava o jogo no meio da luta */
  const r = document.createElement('canvas');
  r.width = im.width;
  r.height = im.height;
  const t = r.getContext('2d', { willReadFrequently: true });
  t.drawImage(im, 0, 0);
  const d = t.getImageData(0, 0, c.width, c.height),
    b = d.data,
    f = 1 + luz;
  for (let j = 0; j < b.length; j += 4) {
    const a = b[j + 3];
    if (!a) continue;
    const r = b[j] * f,
      v = b[j + 1] * f,
      z = b[j + 2] * f,
      m = Math.max(r, v, z);
    if (m <= 255) {
      b[j] = r;
      b[j + 1] = v;
      b[j + 2] = z;
    } else {
      /* cor × opacidade continua igual ao que os dois passos somavam */
      const q = Math.min(255 / a, m / 255);
      b[j] = r / q;
      b[j + 1] = v / q;
      b[j + 2] = z / q;
      b[j + 3] = a * q;
    }
  }
  c.getContext('2d').putImageData(d, 0, 0);
  c._u = COLA.v;
  COM_LUZ.M.set(k, c);
  COM_LUZ.px += c.width * c.height;
  if (COM_LUZ.px > (CELULAR ? 6e6 : 14e6))
    for (const [q, v] of COM_LUZ.M) {
      if (COM_LUZ.px < 5e6 || v === c) break;
      COM_LUZ.px -= v.width * v.height;
      COM_LUZ.M.delete(q);
    }
  return c;
}
const colaLuz = (c, im, luz, x, y, w = im.width, h = im.height) => {
  const q = comLuz(im, luz);
  cola(c, q, 0, 0, q.width, q.height, x, y, w, h);
};
/* luz macia centrada em (x, y): cresce em degraus de uns 3%, que o olho não separa, e por isso o tamanho quase sempre já está pronto */
const degrau = v => {
  const p = v < 48 ? 2 : v < 112 ? 4 : v < 240 ? 8 : 16;
  return Math.max(2, Math.round(v / p) * p);
};
function colaMacia(c, im, x, y, w, h) {
  if (COLA.ok && w > 0 && h > 0) {
    w = degrau(w * COLA.q) / COLA.q;
    h = degrau(h * COLA.q) / COLA.q;
  }
  cola(c, im, 0, 0, im.width, im.height, x - w / 2, y - h / 2, w, h);
}
/* desenho redondo e macio que gira e cresce (fumaça, névoa): 24 posições de giro e tamanhos de 6 em 6 pontos já dão o mesmo efeito.
   raio = metade do lado; o que passa do círculo é transparente */
function colaGiro(c, im, x, y, rot, raio) {
  const m = COLA.ok && raio > 0 ? c.getTransform() : null;
  if (!m || m.b || m.c || m.a !== COLA.q || m.d !== COLA.q) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.drawImage(im, -raio, -raio, raio * 2, raio * 2);
    c.restore();
    return;
  }
  const D = Math.max(6, Math.round((raio * 2 * m.a) / 6) * 6),
    r = ((Math.round((rot * 24) / 6.283185307) % 24) + 24) % 24;
  let i = ESCALA.id.get(im);
  if (!i) ESCALA.id.set(im, (i = ++ESCALA.n));
  const k = 'g' + i + '|' + D + '|' + r;
  let q = COLA.M.get(k);
  if (!q) {
    if (COLA.px > COLA.max) colaSolta(0.5);
    q = document.createElement('canvas');
    q.width = q.height = D;
    const g = q.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.translate(D / 2, D / 2);
    g.rotate((r * 6.283185307) / 24);
    g.drawImage(im, -D / 2, -D / 2, D, D);
    COLA.M.set(k, q);
    COLA.px += D * D;
  }
  const liso = c.imageSmoothingEnabled;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.drawImage(q, Math.round(x * m.a + m.e - D / 2), Math.round(y * m.d + m.f - D / 2));
  c.imageSmoothingEnabled = liso;
  c.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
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
  if (firme && guardaPronta()) {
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
  if (!guardaPronta()) {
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
  cola(c, sombraTex(), 0, 0, 64, 24, x - rx * 1.15, y - ry * 1.15, rx * 2.3, ry * 2.3);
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
const GELADAS = [];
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
  /* no celular cada folha destas pesa uns 7 MB: ficam só as três últimas */
  if (CELULAR && GELADAS.push(im) > 3) {
    const v = GELADAS.shift(),
      q = TINGIDA.get(v);
    if (q && v !== im) {
      TINGIDA.delete(v);
      q.width = q.height = 0;
    }
  }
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
/* barras: a peça tem sempre o tamanho todo e só é esticada. Mudar a largura fazia o Safari pintar a barra inteira de novo a cada quadro */
function larg(el, v) {
  v = Math.max(0, Math.round(v * 5) / 5);
  if (el && el._w !== v) {
    if (el._w === undefined) {
      el.style.width = '100%';
      el.style.transformOrigin = '0 50%';
      el.style.willChange = 'transform';
    }
    el._w = v;
    el.style.transform = `scaleX(${v / 100})`;
  }
}
/* sombra da recarga por cima do ícone (0 a 100) */
const tampa = (el, v) => {
  if (el && el._t9 !== v) {
    el._t9 = v;
    el.style.transform = `scaleY(${v / 100})`;
  }
};

export {
  guardaPronta,
  sombraTex,
  TINGIDA,
  ECON,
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
  tampa,
  cola,
  colaFeita,
  imId,
  colaServe,
  colaGiro,
  colaInteira,
  colaLuz,
  colaMacia,
  colaQuadro,
  colaSolta,
  COLA,
  brilhaEm,
  zoomFirme,
  LuzGrande,
  escuroNaTela,
};
export function $set_sombraTex(v) {
  return (sombraTex = v);
}
