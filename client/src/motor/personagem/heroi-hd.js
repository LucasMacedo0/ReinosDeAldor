import './suavizacao.js'; // ordem de carga
import { A, P, now } from '../../core/estado.js';
import { GFX, gq } from '../desenho/quadro.js';
import { FOLH, FOLW, camada, camadaRef, faixa, tinge, tingeTraje } from './aparencia.js';
import { OFI, blobDe, ofiPede } from './oficina.js';
import { $set_sv93, sv93 } from './suavizacao.js';
import { teima } from '../../core/util.js';
/* personagens em HD (v141): as mesmas camadas com o dobro do detalhe (quadros de 128), montadas só para
   os heróis que estão aparecendo. A folha antiga continua valendo até a HD ficar pronta. */
const W = FOLW * 2,
  H = FOLH * 2,
  MAX = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 2 : 6, // celular tem menos memória
  VIVAS = new Set();
let fila = Promise.resolve(),
  rasc = null;
const respira = () => new Promise(r => setTimeout(r, 0));
const tela = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
async function poeCamada(g, t, l, dom) {
  const nome = l.f && l.f.replace('.png', '');
  let bm = null;
  if (nome && A.hdHeroi.has(nome)) {
    const r = await fetch(`assets/chars/hd/${nome}.webp?v=143`);
    if (!r.ok) throw new Error('sem a camada ' + nome);
    bm = await createImageBitmap(await r.blob());
  }
  t.clearRect(0, 0, W, H);
  if (bm) {
    t.drawImage(bm, 0, 0);
    bm.close();
  } else {
    /* camada sem versão HD (armas especiais): a antiga, ampliada */
    const b = await (l.a ? faixa(l.a, l.i) : camada(l.f));
    if (b.im) t.drawImage(b.im, 0, b.y, FOLW, FOLH, 0, 0, W, H);
    else t.drawImage(b, 0, 0, W, H);
  }
  if (l.hex)
    for (let q = 0; q < 4; q++) {
      tinge(t, l.hex, W, H / 4, (q * H) / 4);
      await respira();
    }
  if (l.hue) {
    const d = t.getImageData(0, 0, W, H);
    dom = tingeTraje(d.data, l.hue, dom);
    t.putImageData(d, 0, 0);
  }
  g.drawImage(t.canvas, 0, 0);
  await respira();
  return dom;
}
/* na oficina (outro processador). Se não der, monta aqui, como antes */
async function montaFora(im) {
  const L = await Promise.all(
    im._hdL.map(async l => {
      const nome = l.f && l.f.replace('.png', ''),
        q = { hex: l.hex || null, hue: l.hue || null };
      if (nome && A.hdHeroi.has(nome)) {
        const r = await fetch(`assets/chars/hd/${nome}.webp?v=143`);
        if (!r.ok) throw new Error('sem a camada ' + nome);
        return { ...q, b: await r.blob() };
      }
      const [arq, i] = l.a ? [l.a, l.i] : camadaRef(l.f);
      return { ...q, b: await blobDe(arq), y: i * FOLH, s: 1 };
    }),
  );
  return (await ofiPede({ hd: 1, W, H, L }))[0];
}
async function monta(im) {
  if (!VIVAS.has(im)) return;
  if (!OFI.nao)
    try {
      const c = await montaFora(im);
      if (VIVAS.has(im)) im._hd = { c, q: new Map(), u: now };
      else c.close();
      return;
    } catch (e) {
      if (!VIVAS.has(im)) return;
    }
  const c = tela(W, H),
    g = c.getContext('2d');
  rasc = rasc || tela(W, H).getContext('2d', { willReadFrequently: true });
  let dom = null;
  for (const l of im._hdL) dom = await poeCamada(g, rasc, l, dom);
  rasc.canvas.width = rasc.canvas.height = 0; // devolve a memória do rascunho
  rasc = null;
  if (VIVAS.has(im)) im._hd = { c, q: new Map(), u: now };
}
function solta(im) {
  VIVAS.delete(im);
  if (im._hd) im._hd.c.close ? im._hd.c.close() : (im._hd.c.width = im._hd.c.height = 0);
  im._hd = null;
}
/* folha HD pronta, ou null enquanto monta (ou quando já há heróis demais na tela) */
function pede(im) {
  if (im._hd) {
    im._hd.u = now;
    return im._hd;
  }
  if (VIVAS.has(im)) return null;
  if (VIVAS.size >= MAX && !(P && P.spr && P.spr.img === im)) {
    let velha = null;
    for (const v of VIVAS) if (v._hd && now - v._hd.u > 4000 && (!velha || v._hd.u < velha._hd.u)) velha = v;
    if (!velha) return null;
    solta(velha);
  } else if (VIVAS.size >= MAX) {
    /* o próprio herói sempre tem vaga: sai o que foi visto há mais tempo */
    let velha = null;
    for (const v of VIVAS) if (v._hd && (!velha || v._hd.u < velha._hd.u)) velha = v;
    if (velha) solta(velha);
  }
  VIVAS.add(im);
  fila = fila
    .then(() => monta(im))
    .catch(e => {
      console.warn('herói HD', e && e.message); // se falhar, fica a folha antiga
      /* internet que piscou: daqui a pouco ele entra na fila de novo. Antes ficava sem HD até recarregar a página */
      im._hdF = (im._hdF || 0) + 1;
      if (im._hdF < 7) setTimeout(() => !im._hd && VIVAS.delete(im), 5000 * im._hdF);
    });
  return null;
}
/* moradores com desenho pronto (um arquivo só): o navegador cuida da memória da imagem, sem ocupar vaga de herói */
function pedeNpc(im) {
  let h = im._hd;
  if (!h) {
    const c = teima(new Image());
    h = im._hd = { c, q: new Map(), ok: 0 };
    c.onload = () => (h.ok = 1);
    c.src = `assets/chars/hd/npc_${im._npc}.webp?v=144`;
  }
  return h.ok ? h : null;
}
const sv0 = sv93;
$set_sv93((im, row, col, ja) => {
  if (!im || (!im._npc && (!im._hdL || !im._ok || !A.hdHeroi)) || GFX.lvl === 'baixa' || (!ja && !gq().glow))
    return sv0(im, row, col, ja);
  /* morador: o arquivo HD traz só parado e andando (4 linhas); o resto usa a folha comum */
  if (im._npc && row > 3) return sv0(im, row, col, ja);
  const h = im._npc ? pedeNpc(im) : pede(im);
  if (!h) return sv0(im, row, col, ja);
  const k = row * 32 + col;
  let q = h.q.get(k);
  if (!q) {
    q = tela(192, 192); // mesmo tamanho do quadro suavizado, para quem desenha não precisar mudar
    const g = q.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(h.c, col * 128, row * 128, 128, 128, 0, 0, 192, 192);
    if (h.q.size > (im._npc && MAX < 3 ? 20 : 48)) h.q.delete(h.q.keys().next().value);
    h.q.set(k, q);
  }
  return q;
});
