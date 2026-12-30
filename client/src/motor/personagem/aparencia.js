import './oficina.js'; // ordem de carga
import { CH } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { RARITIES } from '../../dados/itens.js';
import { P, A } from '../../core/estado.js';
import { img } from '../carregador.js';
import { ARMAS_V, TRAJE } from '../../dados/trajes/base.js';
import { PACOTE } from '../../dados/trajes/classicos.js';
import { montaOfi, oficina, blobDe } from './oficina.js';
import { CELULAR, TINGIDA } from '../desenho/carimbos.js';
import { hdTemElmo } from './trajes-hd.js';
import { rnd, part, ecen } from '../efeitos/particulas.js';
import { SCREEN } from '../../interface/base.js';
/* ---------------- aparência ----------------
   O herói é montado por camadas (corpo, roupa, cabelo, arma…). As imagens só são baixadas quando
   alguém na tela usa aquela camada. buildLook devolve a folha na hora e pinta assim que as
   camadas chegam; folha.pronto é a promessa de que terminou. */
function hexRGB(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const FOLW = 832,
  FOLH = 1088,
  BMPS = new Map();
let LKT = null,
  LKF = Promise.resolve();
/* trajes da v36: vários webp num arquivo só; baixa uma vez e recorta o pedaço */
const PACS = new Map();
function pedaco(arq) {
  const [f, o, n] = PACOTE[arq];
  let p = PACS.get(f);
  if (!p) {
    p = fetch('assets/trajes/' + f + '.webp?v=88').then(r => {
      if (!r.ok) throw new Error('pacote');
      return r.blob();
    });
    p.catch(() => PACS.delete(f));
    PACS.set(f, p);
  }
  return p.then(b => b.slice(o, o + n, 'image/webp'));
}
/* uma peça só sai da memória quando nenhum herói está sendo montado com ela. Antes ela saía depois de 20 s: com a aba escondida
   ou o PC lento, o herói terminava vazio e o jogador aparecia só como uma sombra no chão */
const USO = new Map(),
  usa = (q, d) => {
    if (q && q.close) USO.set(q, Math.max(0, (USO.get(q) || 0) + d));
    if (d < 0 && !USO.get(q)) USO.delete(q);
  };
function fechaDepois(q) {
  if (!q || !q.close) return;
  setTimeout(function tenta() {
    if (USO.get(q)) setTimeout(tenta, 5000);
    else q.close();
  }, 20000);
}
/* pausa que não fica lenta com a aba escondida */
const PAUSA = { c: new MessageChannel(), L: [] };
PAUSA.c.port1.onmessage = () => {
  const f = PAUSA.L.shift();
  if (f) f();
};
const pausaCurta = () =>
  new Promise(r => {
    PAUSA.L.push(r);
    PAUSA.c.port2.postMessage(0);
  });
const prazo = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('demorou')), ms))]);
/* recorta uma faixa do arquivo (fica guardada só por pouco tempo, para não encher a memória) */
function faixa(arq, i) {
  const k = arq + '#' + i;
  let b = BMPS.get(k);
  if (b) {
    BMPS.delete(k);
    BMPS.set(k, b);
    return b;
  }
  if (typeof PACOTE !== 'undefined' && PACOTE[arq]) {
    b = pedaco(arq).then(bl => createImageBitmap(bl, 0, i * FOLH, FOLW, FOLH));
    b.catch(() => BMPS.delete(k));
    BMPS.set(k, b);
    if (BMPS.size > 14) {
      const [k0, v] = BMPS.entries().next().value;
      BMPS.delete(k0);
      v.then(fechaDepois).catch(() => {});
    }
    return b;
  }
  b = (
    typeof createImageBitmap === 'function'
      ? blobDe(arq).then(bl => createImageBitmap(bl, 0, i * FOLH, FOLW, FOLH))
      : Promise.reject()
  ).catch(() =>
    img('assets/' + arq + '.webp?v=143').then(im =>
      typeof createImageBitmap === 'function'
        ? createImageBitmap(im, 0, i * FOLH, FOLW, FOLH).catch(() => ({ im, y: i * FOLH }))
        : { im, y: i * FOLH },
    ),
  );
  b.catch(() => BMPS.delete(k));
  BMPS.set(k, b);
  if (BMPS.size > 14) {
    const [k0, v] = BMPS.entries().next().value;
    BMPS.delete(k0);
    v.then(fechaDepois).catch(() => {});
  }
  return b;
}
function camadaRef(f) {
  const p = A.pack[f];
  if (p) return ['chars/' + p[0], p[1]];
  const m = /^(monge|invocador)_(male|female)_(\w+)$/.exec(f);
  return [`chars/${m[1]}_${m[2]}`, ['legs', 'feet', 'chest', 'det', 'acc', 'hatfix', 'arma'].indexOf(m[3])];
}
function camada(f) {
  return faixa(...camadaRef(f));
}
function poeFaixa(g, b) {
  if (b.im) g.drawImage(b.im, 0, b.y, FOLW, FOLH, 0, 0, FOLW, FOLH);
  else g.drawImage(b, 0, 0);
}
/* pinta as cinzas da camada com a cor escolhida, mantendo luz e sombra */
function tinge(g, hex, w = FOLW, h = FOLH, y0 = 0) {
  const d = g.getImageData(0, y0, w, h),
    a = d.data,
    u = new Uint32Array(a.buffer),
    [tr, tg, tb] = hexRGB(hex),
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
  g.putImageData(d, 0, y0);
}
/* tinturas (v70): gira só a cor principal do traje; ouro, pele e brilhos de outra cor ficam como estão.
   tin = [matiz, saturação, luz]. Devolve o matiz principal, para o chapéu usar o mesmo do corpo. Roda aqui e na oficina */
const TINTAS = [
  null,
  ['Carmim', 350, 1.1, 0.95],
  ['Laranja', 24, 1.15, 1.05],
  ['Dourado', 45, 1.1, 1.1],
  ['Verde', 130, 1, 0.95],
  ['Verde-água', 172, 1.05, 1],
  ['Azul', 212, 1.1, 1],
  ['Anil', 240, 1.05, 0.95],
  ['Roxo', 276, 1.05, 1],
  ['Rosa', 325, 1.1, 1.1],
  ['Branco', 40, 0.1, 1.45],
  ['Preto', 240, 0.16, 0.5],
  ['Vinho', 340, 0.9, 0.62],
];
function tingeTraje(a, tin, dom) {
  const hsl = (r, g, b) => {
    const M = Math.max(r, g, b),
      m = Math.min(r, g, b),
      l = (M + m) / 2,
      d = M - m;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1) + 1e-6),
      h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, Math.min(1, s), l];
  };
  if (!dom) {
    const H = new Float64Array(24);
    let c = 0,
      t = 0;
    for (let i = 0; i < a.length; i += 28)
      if (a[i + 3] > 128) {
        const [h, s, l] = hsl(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255);
        if (l < 0.08 || l > 0.95) continue;
        t++;
        if (s > 0.2) {
          c++;
          H[Math.floor(h / 15) % 24] += s;
        }
      }
    let b = 0,
      v = -1;
    for (let i = 0; i < 24; i++) {
      const q = H[i] + 0.6 * (H[(i + 1) % 24] + H[(i + 23) % 24]);
      if (q > v) {
        v = q;
        b = i;
      }
    }
    dom = { h: b * 15 + 7.5, cinza: c < t * 0.3 };
  }
  const [, th, ts, tl] = tin;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    let [h, s, l] = hsl(a[i] / 255, a[i + 1] / 255, a[i + 2] / 255);
    if (l < 0.06) continue;
    const dh = Math.abs(((((h - dom.h) % 360) + 540) % 360) - 180);
    let k = dom.cinza ? (s < 0.3 ? 1 : 0) : s < 0.12 ? 0 : dh < 34 ? 1 : dh < 58 ? (58 - dh) / 24 : 0;
    if (!k) continue;
    const ns = Math.min(1, (dom.cinza ? 0.55 : Math.max(0.3, s)) * ts),
      nl = Math.min(0.96, tl > 1 ? 1 - (1 - l) / tl : l * tl),
      c = (1 - Math.abs(2 * nl - 1)) * ns,
      x = c * (1 - Math.abs(((th / 60) % 2) - 1)),
      m = nl - c / 2,
      q = Math.floor(th / 60) % 6,
      R = [
        [c, x, 0],
        [x, c, 0],
        [0, c, x],
        [0, x, c],
        [x, 0, c],
        [c, 0, x],
      ][q];
    for (let j = 0; j < 3; j++) a[i + j] = a[i + j] * (1 - k) + (R[j] + m) * 255 * k;
  }
  return dom;
}
/* lista de camadas de uma aparência, de baixo para cima */
function listaLook(cls, look, inteira) {
  // inteira: folha do jogo, em que o elmo novo (traje88.js) vai por cima
  const m = A.meta,
    C0 = m.classes[cls],
    C =
      look.bt && look.bt !== C0.bt && C0.alt
        ? { ...C0, bt: C0.alt.bt, body: C0.alt.body, head: C0.alt.head, layers: C0.alt.layers }
        : C0,
    bt = C.bt,
    b = m.base[bt],
    L = [];
  const tj = look.of && TRAJE[look.of] && TRAJE[look.of].cls === cls ? TRAJE[look.of] : null,
    av = look.arm ? ARMAS_V.findIndex(q => q.id === look.arm) : -1,
    sx = bt === 'male' ? 0 : 1,
    cabeca = tj && !look.ofSem && !look.cosHat;
  const add = (list, hex) => list.forEach(e => L.push({ z: e.z, f: e.f, hex }));
  const BD = C.body || b.body,
    HD = C.head || b.head;
  add(BD[look.tone] || BD.light);
  add(HD[look.tone] || HD.light);
  if (b.eyeSt && b.eyeSt[look.eyes || 'normal'])
    b.eyeSt[look.eyes || 'normal'].forEach(e =>
      L.push({ z: e.z, f: e.f, hex: e.g === 'iris' ? look.eyeC || '#3a2a2e' : null }),
    );
  else add(b.eyes);
  if (look.brows && b.brows) add(b.brows, look.hairC);
  if (b.marks) {
    if (look.scar && b.marks[look.scar]) add(b.marks[look.scar]);
    if (look.tattoo && b.marks[look.tattoo]) add(b.marks[look.tattoo], look.tatC || '#2a4a9a');
  }
  const hidesHair = tj
    ? cabeca && tj.semCab
    : look.hat && !look.cosHat && (C.hideHair ?? ['guerreiro', 'guardiao'].includes(cls));
  if (!hidesHair) add(b.hair[look.hair] || Object.values(b.hair)[0], look.hairC);
  if (bt === 'male' && look.beard && b.beard && !(hidesHair && tj)) add(b.beard, look.hairC);
  for (const e of C.layers) {
    const arma = /_arma/.test(e.f);
    if (arma && !look.npcArma) continue;
    if (tj && !arma) continue; // v57: a arma do jogador é desenhada à parte (armas.js)
    if (arma && av >= 0) {
      const w = ARMAS_V[av];
      L.push(
        w.v36 ? { z: e.z, a: `trajes/a_${cls}_${w.id}`, i: sx } : { z: e.z, a: 'trajes/arma_' + cls, i: av * 2 + sx },
      );
      continue;
    }
    if (arma && tj && tj.arma) {
      L.push({ z: e.z, a: `trajes/a_${cls}_${tj.arma}`, i: sx });
      continue;
    } // traje que já vem com a sua arma
    if (
      (e.g === 'hat' || e.g === 'hatfix') &&
      (!look.hat || look.cosHat || (inteira && cls === 'arqueira' && !look.npcArma))
    )
      continue;
    const hatT = 'hatTint' in C ? C.hatTint : ['mago', 'necromante'].includes(cls) ? 'acc' : null;
    const hex =
      e.g === 'chest'
        ? look.chestC
        : e.g === 'legs'
          ? look.legsC
          : e.g === 'feet'
            ? look.feetC
            : e.g === 'acc'
              ? look.accC
              : e.g === 'hat' && hatT
                ? look[hatT + 'C']
                : null;
    L.push({ z: e.z, f: e.f, hex });
  }
  const hue = TINTAS[look.tin | 0] || null;
  if (tj) {
    L.push({ z: 60, a: 'trajes/' + tj.id, i: sx * 3, t: 1, hue });
    if (cabeca && !(inteira && hdTemElmo(cls, look)))
      L.push({ z: 131, a: 'trajes/' + tj.id, i: sx * 3 + 1, t: 1, hue });
  }
  L.sort((a, b) => a.z - b.z);
  return { L, tj, sx };
}
function buildLook(cls, look, urgente) {
  const { L, tj, sx } = listaLook(cls, look, 1),
    c = document.createElement('canvas');
  c._lk = look;
  c.width = FOLW;
  c.height = FOLH;
  const g = c.getContext('2d');
  const lend = tj && tj.lend;
  if (lend) c._lend = 1;
  if (!tj) c._hdL = L; // camadas para a versão HD (heroi-hd.js); trajes já são desenhados em HD por cima
  /* as imagens só são pedidas quando chega a vez desta folha: pedir tudo antes fazia algumas serem descartadas na fila, e o herói sumia */
  const pega = () => {
    const q = L.map(l => (l.a ? faixa(l.a, l.i) : camada(l.f)));
    if (lend) q.push(faixa('trajes/' + tj.id, sx * 3 + 2));
    return q;
  };
  /* uma folha de cada vez, com pausa entre as camadas: o jogo não engasga quando chega gente */
  const antes = urgente ? Promise.resolve() : LKF,
    monta = async () => {
      let falta = 0;
      const B = await Promise.all(
        pega().map(q =>
          prazo(q, 15000)
            .then(b => {
              usa(b, 1);
              return b;
            })
            .catch(() => {
              falta++;
              return null;
            }),
        ),
      );
      try {
        /* a folha urgente usa um rascunho só dela: assim também pode pausar entre as camadas sem misturar com outra */
        let R = LKT;
        if (urgente || !R) {
          R = document.createElement('canvas');
          R.width = FOLW;
          R.height = FOLH;
          if (!urgente) LKT = R;
        }
        const t = R.getContext('2d', { willReadFrequently: true }),
          pausa = async () => {
            if (performance.now() - tp > 9) {
              await pausaCurta();
              tp = performance.now();
            }
          };
        let tp = performance.now(),
          dom = null;
        g.clearRect(0, 0, FOLW, FOLH);
        for (let i = 0; i < L.length; i++) {
          const l = L[i];
          if (!B[i]) continue;
          const dir = !l.hex && !lend && !l.hue;
          if (dir) {
            poeFaixa(g, B[i]);
            continue;
          }
          t.clearRect(0, 0, FOLW, FOLH);
          poeFaixa(t, B[i]);
          if (l.hex)
            for (let q = 0; q < 4; q++) {
              tinge(t, l.hex, FOLW, FOLH / 4, (q * FOLH) / 4);
              if (SCREEN === 'game') await pausa();
            }
          if (l.hue) {
            const d = t.getImageData(0, 0, FOLW, FOLH);
            dom = tingeTraje(d.data, l.hue, dom);
            t.putImageData(d, 0, 0);
            if (SCREEN === 'game') await pausa();
          }
          if (lend && !l.t)
            for (let q = 9; q < 13; q++) {
              t.clearRect(q * 64, 0, 64, 256);
              t.drawImage(R, 0, 0, 64, 256, q * 64, 0, 64, 256);
            } // parado com capa ao vento
          g.drawImage(R, 0, 0);
        }
        if (lend && B[L.length]) {
          const w = (c._bri = document.createElement('canvas'));
          w.width = FOLW;
          w.height = FOLH;
          const wg = w.getContext('2d');
          poeFaixa(wg, B[L.length]);
        }
      } finally {
        for (const q of B) usa(q, -1);
      }
      if (falta < L.length) c._ok = 1;
      if (falta) throw new Error(falta + ' camada(s) não carregaram');
      if (typeof ImageData !== 'undefined' && TINGIDA.has(c)) TINGIDA.delete(c);
    };
  /* se algo falhar (internet caiu, peça sumiu), monta de novo mais tarde em vez de deixar o herói invisível para sempre */
  c._mini = [cls, look];
  let vez = 0;
  const tenta = () =>
      (oficina()
        ? montaOfi(c, L, tj, sx, lend, urgente).catch(e => {
            if (!/camada/.test(e.message)) return monta();
            throw e;
          })
        : monta()
      ).catch(e => {
        console.warn('aparência', e && e.message);
        if (++vez < 6) setTimeout(tenta, 1500 * vez);
      }),
    feito = antes.then(tenta);
  c.pronto = feito;
  /* celular: morador e gente da rua só andam. Guardar as 17 linhas de cada um somava uns 70 MB (v144) */
  if (look.npcArma && CELULAR)
    feito.then(() => {
      if (!c._ok || c.height !== FOLH) return;
      const t = document.createElement('canvas');
      t.width = FOLW;
      t.height = 256;
      t.getContext('2d').drawImage(c, 0, 0);
      c.height = 256;
      c.getContext('2d').drawImage(t, 0, 0);
      t.width = t.height = 0;
    });
  if (!urgente) LKF = feito;
  return c;
}
/* últimas folhas inteiras do herói: provar, vestir e voltar atrás não monta de novo */
const FOLHAS = new Map(),
  chLook = (cls, L) => {
    const q = { ...L };
    for (const k of ['en', 'cos', 'tt', 'po', 'vt', 'bl']) delete q[k];
    if (!q.of || !q.tin) delete q.tin;
    return cls + JSON.stringify(q);
  };
function folhaDe(cls, look) {
  const k = chLook(cls, look);
  let c = FOLHAS.get(k);
  if (c) FOLHAS.delete(k);
  else c = buildLook(cls, look, 1);
  FOLHAS.set(k, c);
  if (FOLHAS.size > 6) FOLHAS.delete(FOLHAS.keys().next().value);
  return c;
}
/* miniatura: só o quadro parado de frente (64×64), montada uma vez, uma de cada vez */
const MINIS = new Map(),
  PEDS = new Map(),
  COLS = new Map();
let MINIF = Promise.resolve();
function pedMini(l) {
  const arq = l.a,
    k = arq ? arq + '#' + l.i : l.f;
  let p = PEDS.get(k);
  if (p) return p;
  if (arq && typeof PACOTE !== 'undefined' && PACOTE[arq]) {
    // abre cada arquivo uma vez só e guarda a coluna do quadro parado enquanto a lista carrega
    let c = COLS.get(arq);
    if (!c) {
      c = pedaco(arq).then(b => createImageBitmap(b, 0, 0, 64, FOLH * 6));
      COLS.set(arq, c);
      const fim = () => setTimeout(() => COLS.delete(arq), 4000);
      c.then(fim, fim);
    }
    p = c.then(b => {
      const q = document.createElement('canvas');
      q.width = q.height = 64;
      q.getContext('2d').drawImage(b, 0, l.i * FOLH + 128, 64, 64, 0, 0, 64, 64);
      return q;
    });
  } else
    p = (arq ? faixa(arq, l.i) : camada(l.f)).then(b => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      c.getContext('2d').drawImage(b.im || b, 0, (b.y || 0) + 128, 64, 64, 0, 0, 64, 64);
      return c;
    });
  p.catch(() => PEDS.delete(k));
  PEDS.set(k, p);
  return p;
}
function miniLook(cls, look) {
  const k = chLook(cls, look),
    m = MINIS.get(k);
  if (m) return m;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  MINIS.set(k, c);
  if (MINIS.size > 160) MINIS.delete(MINIS.keys().next().value);
  c.pronto = MINIF = MINIF.then(async () => {
    const g = c.getContext('2d'),
      t = document.createElement('canvas');
    t.width = t.height = 64;
    const tg = t.getContext('2d', { willReadFrequently: true });
    let dom = null;
    for (const l of listaLook(cls, look).L) {
      const b = await pedMini(l).catch(() => null);
      if (!b) continue;
      if (!l.hex && !l.hue) {
        g.drawImage(b, 0, 0);
        continue;
      }
      tg.clearRect(0, 0, 64, 64);
      tg.drawImage(b, 0, 0);
      if (l.hue) {
        const d = tg.getImageData(0, 0, 64, 64);
        dom = tingeTraje(d.data, l.hue, dom);
        tg.putImageData(d, 0, 0);
      } else tinge(tg, l.hex, 64, 64);
      g.drawImage(t, 0, 0);
    }
    c._ok = 1;
    await new Promise(r => setTimeout(r, 0));
  }).catch(() => MINIS.delete(k));
  return c;
}
function defaultLook(cls) {
  const C = CLASSES[cls];
  return {
    tone: 'light',
    hair: A.meta.hair[C.bt][0],
    hairC: C.cores.hair,
    chestC: C.cores.chest,
    legsC: C.cores.legs,
    feetC: C.cores.feet,
    accC: C.cores.acc,
    beard: cls === 'mago',
    hat: true,
    eyes: 'normal',
    eyeC: '#3a2a2e',
    tatC: '#2a4a9a',
    brows: false,
    scar: '',
    tattoo: '',
  };
}
/* folha de sprite recolorida (pets evoluídos, monstros com cor do editor ADM)
   modo 'color' troca o tom mantendo luz e sombra */
const SHEETC = new Map();
function tintSheet(im, col, k = 0.6, mode = 'color') {
  if (!im || !col) return im;
  const key = (im.src || im._id || (im._id = Math.random())) + col + k + mode;
  let c = SHEETC.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = mode;
  g.globalAlpha = k;
  g.fillStyle = col;
  g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(im, 0, 0);
  SHEETC.set(key, c);
  return c;
}
/* ---------- equipamento visível: a armadura muda a roupa conforme a raridade ---------- */
const GEAR_PAL = [
  // [peito, calça, bota, detalhe] por raridade
  ['#7a6a58', '#5a4e44', '#4a3a2e', '#8a7a62'],
  ['#4a8a4a', '#3a5a3a', '#4a4030', '#7ac07a'],
  ['#3a6ab8', '#2a3e6a', '#3a3a4a', '#8ab8ff'],
  ['#8a4ac8', '#4a2a6a', '#3a2a4a', '#c890ff'],
  ['#e09a2a', '#7a4a1a', '#5a3a1a', '#ffd166'],
  ['#d8283e', '#5a1018', '#2a0a10', '#ff7a8a'],
];
function gearOn() {
  return !CH || !CH.set || CH.set.gearLook !== false;
}
function effLook(ch = CH) {
  const L = { ...ch.look };
  if (!gearOn() || L.of) return L;
  const E = ch.eq || {},
    P0 = i => it => GEAR_PAL[it.r][i];
  const lift = (hex, it) => {
    if (!it.ref) return hex;
    const k = 1 + Math.min(0.25, it.ref * 0.018),
      [r, g, b] = hexRGB(hex);
    return (
      '#' +
      [r, g, b]
        .map(v =>
          Math.min(255, Math.round(v * k))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  };
  if (E.peito) L.chestC = lift(GEAR_PAL[E.peito.r][0], E.peito);
  if (E.calcas) L.legsC = lift(GEAR_PAL[E.calcas.r][1], E.calcas);
  if (E.botas) L.feetC = lift(GEAR_PAL[E.botas.r][2], E.botas);
  const acc = E.amuleto || E.anel || E.peito;
  if (acc) L.accC = GEAR_PAL[acc.r][3];
  if (E.elmo) L.hat = true;
  return L;
}
/* brilho do equipamento raro (épico pra cima) */
function gearFx(e) {
  if (e.pv || e.deadT) return;
  let r = 0,
    n = 0;
  if (e === P) {
    if (!gearOn()) return;
    const E = CH.eq || {};
    for (const k in E)
      if (E[k]) {
        r = Math.max(r, E[k].r);
        if (E[k].r >= 3) n++;
      }
  } else {
    r = e.gr || 0;
    n = r >= 3 ? 3 : 0;
  }
  if (r < 3 || Math.random() > 0.06 + n * 0.03) return;
  const col = RARITIES[r].c,
    [x, y] = ecen(e);
  part({
    x: x + rnd(-10, 10),
    y: y + rnd(-14, 12) - (e.lift || 0),
    vy: rnd(-26, -10),
    vx: rnd(-6, 6),
    life: rnd(600, 1000),
    s0: r >= 5 ? 3 : 2.2,
    col,
    shape: 'spark',
  });
  if (r >= 5 && Math.random() < 0.3)
    part({ x: x + rnd(-8, 8), y: y + 14, vy: rnd(-40, -18), life: 520, s0: 4, col: '#ff3d5a' });
}

/* a heroína é chamada no feminino: "Bem-vinda", "Menina" */
const ela = (ch = CH) => {
  const C = ch && A.meta && A.meta.classes[ch.cls];
  return !!C && ((ch.look && C.alt && ch.look.bt) || C.bt) === 'female';
};
export {
  ela,
  FOLH,
  FOLW,
  camadaRef,
  prazo,
  pedaco,
  tingeTraje,
  tinge,
  camada,
  faixa,
  miniLook,
  gearOn,
  TINTAS,
  hexRGB,
  defaultLook,
  buildLook,
  effLook,
  folhaDe,
  tintSheet,
  gearFx,
  FOLHAS,
  chLook,
  MINIS,
};
