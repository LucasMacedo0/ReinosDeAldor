import '../../dados/trajes/lojas-evento.js'; // ordem de carga
import { PACOTE } from '../../dados/trajes/classicos.js';
import { FOLH, FOLW, camadaRef, prazo, pedaco, tingeTraje } from './aparencia.js';
import { TINGIDA } from '../desenho/carimbos.js';
/* =====================================================================
   OFICINA (v50) — monta os heróis e pinta os efeitos fora do jogo.
   Abrir as imagens e tingir as camadas travava a tela por 2 a 3 segundos.
   Agora um "worker" (outro processador do computador) faz isso e devolve
   só o desenho pronto. Se o navegador não deixar, volta ao jeito antigo.
   ===================================================================== */
const OFI = { w: null, id: 0, P: new Map(), blobs: new Map() };
const OFI_FONTE = () => {
  const G = new Map(),
    fila = [];
  let ocupado = 0;
  async function corta(k, b, y, W, H) {
    let q = G.get(k);
    if (q) {
      G.delete(k);
      G.set(k, q);
      return q;
    }
    q = await createImageBitmap(b, 0, y, W, H);
    G.set(k, q);
    return q;
  }
  function tinge(t, hex, W, H) {
    const n = parseInt(hex.slice(1), 16),
      tr = (n >> 16) & 255,
      tg = (n >> 8) & 255,
      tb = n & 255,
      d = t.getImageData(0, 0, W, H),
      u = new Uint32Array(d.data.buffer),
      lut = new Uint32Array(256);
    for (let l = 0; l < 256; l++) {
      const k = (l / 255) * 2,
        f = c => (k <= 1 ? c * k : c + (255 - c) * (k - 1) * 0.8);
      lut[l] = Math.round(f(tr)) | (Math.round(f(tg)) << 8) | (Math.round(f(tb)) << 16);
    }
    for (let i = 0; i < u.length; i++) {
      const p = u[i];
      if (p >>> 24)
        u[i] = lut[((p & 255) * 77 + ((p >> 8) & 255) * 151 + ((p >> 16) & 255) * 28) >> 8] | (p & 0xff000000);
    }
    t.putImageData(d, 0, 0);
  }
  async function heroi(m) {
    const { W, H } = m,
      c = new OffscreenCanvas(W, H),
      g = c.getContext('2d'),
      R = new OffscreenCanvas(W, H),
      t = R.getContext('2d', { willReadFrequently: true });
    let dom = null;
    for (const l of m.L) {
      if (!l.b) continue;
      const im = await corta(l.k, l.b, l.y, W, H);
      if (!l.hex && !m.lend && !l.hue) {
        g.drawImage(im, 0, 0);
        continue;
      }
      t.clearRect(0, 0, W, H);
      t.drawImage(im, 0, 0);
      if (l.hex) tinge(t, l.hex, W, H);
      if (l.hue) {
        const d = t.getImageData(0, 0, W, H);
        dom = tingeTraje(d.data, l.hue, dom);
        t.putImageData(d, 0, 0);
      }
      if (m.lend && !l.t)
        for (let q = 9; q < 13; q++) {
          t.clearRect(q * 64, 0, 64, 256);
          t.drawImage(R, 0, 0, 64, 256, q * 64, 0, 64, 256);
        }
      g.drawImage(R, 0, 0);
    }
    const o = [c.transferToImageBitmap()];
    if (m.bri && m.bri.b) o.push(await createImageBitmap(m.bri.b, 0, m.bri.y, W, H));
    while (G.size > 18) {
      const [k, v] = G.entries().next().value;
      G.delete(k);
      v.close();
    }
    return o;
  }
  /* v154: a folha em HD também é montada aqui. Tingir as camadas dela na página dava trancos de 20 ms ao aparecer gente nova.
     s = camada sem versão HD: a antiga, ampliada */
  async function heroiHd(m) {
    const { W, H } = m,
      c = new OffscreenCanvas(W, H),
      g = c.getContext('2d'),
      t = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
    let dom = null;
    for (const l of m.L) {
      const im = await (l.s ? createImageBitmap(l.b, 0, l.y, W / 2, H / 2) : createImageBitmap(l.b));
      if (!l.hex && !l.hue) {
        l.s ? g.drawImage(im, 0, 0, W, H) : g.drawImage(im, 0, 0);
        im.close();
        continue;
      }
      t.clearRect(0, 0, W, H);
      l.s ? t.drawImage(im, 0, 0, W, H) : t.drawImage(im, 0, 0);
      im.close();
      if (l.hex) tinge(t, l.hex, W, H);
      if (l.hue) {
        const d = t.getImageData(0, 0, W, H);
        dom = tingeTraje(d.data, l.hue, dom);
        t.putImageData(d, 0, 0);
      }
      g.drawImage(t.canvas, 0, 0);
    }
    return [c.transferToImageBitmap()];
  }
  let FX = null;
  async function efeito(m) {
    // folha de magia pintada com as cores da especialização
    if (!FX) FX = createImageBitmap(m.b);
    const im = await FX,
      c = new OffscreenCanvas(m.w, m.h),
      g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, m.x, m.y, m.w, m.h, 0, 0, m.w, m.h);
    const d = g.getImageData(0, 0, m.w, m.h),
      u = new Uint32Array(d.data.buffer),
      L = m.lut;
    for (let i = 0; i < u.length; i++) {
      const v = u[i];
      if (v >>> 24) u[i] = (v & 0xff000000) | L[v & 255];
    }
    g.putImageData(d, 0, 0);
    return [c.transferToImageBitmap()];
  }
  async function anda() {
    if (ocupado) return;
    ocupado = 1;
    while (fila.length) {
      const m = fila.shift();
      try {
        const o = await (m.fx ? efeito(m) : m.hd ? heroiHd(m) : heroi(m));
        self.postMessage({ id: m.id, o }, o);
      } catch (e) {
        self.postMessage({ id: m.id, erro: String((e && e.message) || e) });
      }
    }
    ocupado = 0;
  }
  self.onmessage = e => {
    const m = e.data;
    m.ja ? fila.unshift(m) : fila.push(m);
    anda();
  };
};
/* duas mesas de trabalho: 0 = heróis, 1 = efeitos (uma não espera a outra) */
function oficina(n = 0) {
  if (OFI.nao) return null;
  if (!OFI.w) {
    try {
      if (
        typeof Worker === 'undefined' ||
        typeof OffscreenCanvas === 'undefined' ||
        typeof createImageBitmap === 'undefined'
      )
        throw 0;
      const u = URL.createObjectURL(new Blob([tingeTraje + ';(' + OFI_FONTE + ')()'], { type: 'text/javascript' }));
      OFI.w = [0, 1].map(() => {
        const w = new Worker(u);
        w.onmessage = e => {
          const p = OFI.P.get(e.data.id);
          if (!p) return;
          OFI.P.delete(e.data.id);
          e.data.erro ? p[1](new Error(e.data.erro)) : p[0](e.data.o);
        };
        w.onerror = () => oficinaFora();
        return w;
      });
    } catch (e) {
      oficinaFora();
    }
  }
  return OFI.w && OFI.w[n];
}
function oficinaFora() {
  OFI.nao = 1;
  OFI.w = null;
  const L = [...OFI.P.values()];
  OFI.P.clear();
  for (const p of L) p[1](new Error('sem oficina'));
}
function ofiPede(m) {
  const w = oficina(m.fx ? 1 : 0);
  if (!w) return Promise.reject(new Error('sem oficina'));
  return new Promise((ok, nao) => {
    const id = (m.id = ++OFI.id);
    OFI.P.set(id, [ok, nao]);
    setTimeout(() => {
      if (OFI.P.delete(id)) nao(new Error('oficina demorou'));
    }, 20000);
    w.postMessage(m);
  });
}
/* arquivo compactado, do jeito que veio da internet (guardado: são pequenos) */
function blobDe(arq) {
  if (typeof PACOTE !== 'undefined' && PACOTE[arq]) return pedaco(arq);
  let b = OFI.blobs.get(arq);
  if (!b) {
    b = fetch('assets/' + arq + '.webp?v=143').then(r => {
      if (!r.ok) throw new Error('imagem');
      return r.blob();
    });
    b.catch(() => OFI.blobs.delete(arq));
    OFI.blobs.set(arq, b);
  }
  return b;
}
/* monta a folha do herói na oficina e copia o resultado para o canvas c */
async function montaOfi(c, L, tj, sx, lend, urgente) {
  let falta = 0;
  const pega = async (arq, i) => {
      try {
        return await prazo(blobDe(arq), 15000);
      } catch (e) {
        falta++;
        return null;
      }
    },
    R = L.map(l => (l.a ? [l.a, l.i] : camadaRef(l.f))),
    B = await Promise.all(R.map(q => pega(q[0], q[1]))),
    bri = lend ? await pega('trajes/' + tj.id) : null;
  const o = await ofiPede({
    ja: urgente ? 1 : 0,
    W: FOLW,
    H: FOLH,
    lend: lend ? 1 : 0,
    L: L.map((l, i) => ({
      b: B[i],
      k: R[i][0] + '#' + R[i][1],
      y: R[i][1] * FOLH,
      hex: l.hex || null,
      hue: l.hue || null,
      t: l.t || 0,
    })),
    bri: bri ? { b: bri, y: (sx * 3 + 2) * FOLH } : null,
  });
  const g = c.getContext('2d');
  g.clearRect(0, 0, FOLW, FOLH);
  g.drawImage(o[0], 0, 0);
  o[0].close();
  if (o[1]) {
    const w = (c._bri = document.createElement('canvas'));
    w.width = FOLW;
    w.height = FOLH;
    w.getContext('2d').drawImage(o[1], 0, 0);
    o[1].close();
  }
  if (falta < L.length) c._ok = 1;
  if (falta) throw new Error(falta + ' camada(s) não carregaram');
  TINGIDA.delete(c);
}

export { montaOfi, oficina, blobDe, oficinaFora, OFI, ofiPede };
