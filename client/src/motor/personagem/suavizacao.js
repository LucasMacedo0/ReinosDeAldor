import './trajes-hd.js'; // ordem de carga
import { now } from '../../core/estado.js';
import { gq } from '../desenho/quadro.js';
/* =====================================================================
   PERSONAGENS EM ALTA (v93)
   Os corpos são folhas de pixel art de 64×64. Aqui cada quadro usado é ampliado 3× com contorno liso (regra de cantos, duas passadas)
   e guardado. Assim o corpo combina com os trajes, armas e asas em alta. No gráfico Baixa fica o desenho antigo.
   No máximo 2 quadros novos por tela: enquanto não fica pronto, usa o pixel.
   ===================================================================== */
const SV93 = { m: new WeakMap(), fila: [], max: 300, t: 0, n: 0 };
function sv93Passa(s, w, h) {
  const W = w * 2,
    o = new Uint32Array(W * h * 2),
    perto = (a, b) => {
      if (a === b) return true;
      if (a >>> 24 !== b >>> 24) return false;
      const r = (a & 255) - (b & 255),
        g = ((a >> 8) & 255) - ((b >> 8) & 255),
        l = ((a >> 16) & 255) - ((b >> 16) & 255);
      return r < 27 && r > -27 && g < 27 && g > -27 && l < 27 && l > -27;
    },
    meio = (a, b) => (((a & 0xfefefefe) >>> 1) + ((b & 0xfefefefe) >>> 1) + (a & b & 0x01010101)) >>> 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        e = s[i],
        b = y ? s[i - w] : 0,
        d = x ? s[i - 1] : 0,
        f = x < w - 1 ? s[i + 1] : 0,
        g = y < h - 1 ? s[i + w] : 0,
        j = y * 2 * W + x * 2;
      let p = e,
        q = e,
        r = e,
        t = e;
      if (!(b === g && d === f) && !perto(b, g) && !perto(d, f)) {
        if (perto(d, b)) p = meio(d, b);
        if (perto(b, f)) q = meio(b, f);
        if (perto(d, g)) r = meio(d, g);
        if (perto(g, f)) t = meio(g, f);
      }
      o[j] = p;
      o[j + 1] = q;
      o[j + W] = r;
      o[j + W + 1] = t;
    }
  return o;
}
let SVA = null,
  SVB = null;
function sv93Faz(im, sx, sy) {
  if (!SVA) {
    SVA = document.createElement('canvas');
    SVA.width = SVA.height = 64;
    SVA = SVA.getContext('2d', { willReadFrequently: true });
    SVB = document.createElement('canvas');
    SVB.width = SVB.height = 256;
    SVB = SVB.getContext('2d', { willReadFrequently: true });
  }
  SVA.clearRect(0, 0, 64, 64);
  SVA.drawImage(im, sx, sy, 64, 64, 0, 0, 64, 64);
  const d = SVA.getImageData(0, 0, 64, 64),
    u = new Uint32Array(d.data.buffer);
  for (let i = 0; i < u.length; i++) if (!(u[i] >>> 24)) u[i] = 0;
  const q = sv93Passa(sv93Passa(u, 64, 64), 128, 128),
    o = SVB.createImageData(256, 256);
  new Uint32Array(o.data.buffer).set(q);
  SVB.putImageData(o, 0, 0);
  const c = document.createElement('canvas');
  c.width = c.height = 192;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(SVB.canvas, 0, 0, 192, 192);
  return c;
}
/* quadro pronto (canvas 192×192) ou null. ja = faz na hora (prévias) */
function sv93(im, row, col, ja) {
  if (!im || (!ja && !gq().glow)) return null;
  let M = SV93.m.get(im);
  if (!M) SV93.m.set(im, (M = new Map()));
  if (M.v !== (im._ok || 0)) {
    M.clear();
    M.v = im._ok || 0;
  }
  const k = row * 32 + col;
  let e = M.get(k);
  if (e) {
    e.u = now;
    return e.c;
  }
  if (SV93.t !== now) {
    SV93.t = now;
    SV93.n = 0;
  }
  if (!ja && SV93.n >= 2) return null;
  SV93.n++;
  try {
    e = { c: sv93Faz(im, col * 64, row * 64), u: now, M, k };
  } catch (x) {
    return null;
  }
  M.set(k, e);
  SV93.fila.push(e);
  if (SV93.fila.length > SV93.max) {
    SV93.fila.sort((a, b) => b.u - a.u);
    for (const v of SV93.fila.splice((SV93.max * 0.75) | 0)) if (v.M.get(v.k) === v) v.M.delete(v.k);
  }
  return e.c;
}

export function $set_sv93(v) {
  sv93 = v;
}
export { sv93 };
