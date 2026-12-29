/* =====================================================================
   LADRILHOS (v166) — o chão da cidade (piso, sombra do sol e
   poças) fica pronto em quadrados do tamanho exato da tela. Em vez de
   esticar doze blocos e somar mais duas camadas a cada quadro, o jogo só
   cola quadrados prontos. Cada um é refeito quando algo dele muda, no
   máximo dois por quadro. O resultado é ponto por ponto o mesmo desenho.
   ===================================================================== */
import { MAP, camX, camY, now, vh, vw } from '../../core/estado.js';
import { CELULAR, ECON } from './carimbos.js';

/* na tela de celular (muitos pontos por centímetro) os quadrados são maiores: menos colagens por quadro */
const L = CELULAR ? 512 : 256,
  LD = { M: null, q: 0, n: 0, C: new Map(), livres: [], ok: false };
function solta() {
  for (const t of LD.C.values()) LD.livres.push(t.c);
  LD.C.clear();
  while (LD.livres.length > (CELULAR ? 12 : 90)) {
    const c = LD.livres.pop();
    c.width = c.height = 0;
  }
}
/* número que muda quando qualquer desenho que entra no quadrado muda */
let ID = 0;
const marca = c => (c ? c._ld || (c._ld = ++ID) : 0);
/* fontes: [{ marca(x0,y0,x1,y1), pinta(g,x0,y0,x1,y1) }] em medidas do mapa. falta = ainda há pedaço chegando */
function ladrilhos(c, q, fontes) {
  if (MAP.kind !== 'city' || !MAP.chunks || !ECON.lad) {
    /* fora da cidade o celular devolve essa memória */
    if (CELULAR && LD.C.size) {
      solta();
      for (const c of LD.livres) c.width = c.height = 0;
      LD.livres.length = 0;
      LD.M = null;
    }
    return false;
  }
  if (LD.M !== MAP || LD.q !== q) {
    solta();
    LD.M = MAP;
    LD.q = q;
    LD.n = 0;
  }
  if (++LD.n < 4) return false; // zoom mexendo: direto
  const ox = Math.round(camX * q),
    oy = Math.round(camY * q),
    w = c.canvas.width,
    h = c.canvas.height,
    i0 = Math.floor(ox / L),
    j0 = Math.floor(oy / L),
    i1 = Math.floor((ox + w) / L),
    j1 = Math.floor((oy + h) / L),
    P = [];
  let refeitos = 0;
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = i * 100003 + j,
        x0 = (i * L) / q,
        y0 = (j * L) / q,
        x1 = x0 + L / q,
        y1 = y0 + L / q;
      let t = LD.C.get(k),
        v = 0;
      for (const f of fontes) v = (Math.imul(v, 1000003) + f.marca(x0, y0, x1, y1)) | 0;
      if (!t || (t.v !== v && refeitos < 2)) {
        if (t) refeitos++;
        else {
          const cv = LD.livres.pop() || document.createElement('canvas');
          if (cv.width !== L) cv.width = cv.height = L;
          t = { c: cv, g: cv.getContext('2d', { alpha: false }) };
          LD.C.set(k, t);
        }
        const g = t.g;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = '#050608';
        g.fillRect(0, 0, L, L);
        for (const f of fontes) f.pinta(g, i * L, j * L, L, q, x0, y0, x1, y1);
        t.v = v;
      }
      t.u = now;
      P.push(t.c, i * L - ox, j * L - oy);
    }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  for (let i = 0; i < P.length; i += 3) c.drawImage(P[i], P[i + 1], P[i + 2]);
  c.restore();
  if (LD.C.size > P.length / 3 + (CELULAR ? 8 : 30))
    for (const [k, t] of LD.C)
      if (now - t.u > 2500) {
        LD.C.delete(k);
        if (LD.livres.length < (CELULAR ? 12 : 90)) LD.livres.push(t.c);
        else t.c.width = t.c.height = 0;
      }
  return true;
}

export { ladrilhos, marca, LD };
