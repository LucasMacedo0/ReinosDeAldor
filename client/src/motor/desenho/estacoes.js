import './objetos-hd.js'; // ordem de carga
import { pick, clamp, T } from '../../core/util.js';
import { RELOGIO, sorteio, EPOCA } from '../../core/relogio.js';
import { FLOORS } from '../../dados/pisos.js';
import { ESTRADAS } from '../../dados/estradas.js';
import { MAP, P, CITIZ, NPCE, now, vh, camY, vw, camX } from '../../core/estado.js';
import { $set_objCanvas, objCanvas, rFull, VAZIA9, OBJC, $set_objSrc, objSrc } from './objetos.js';
import {
  buildCityMini,
  $set_BLOCO,
  BLOCO,
  FLOOR_LIST,
  vruido,
  $set_buildCityMini,
  $set_floorAt,
  floorAt,
  CHUNK,
  $set_blocoPassos,
  blocoPassos,
} from './chao.js';
import { $set_estMini, estMini, $set_estradaPassos, estradaPassos, gramaEm } from './estradas.js';
import { rnd, part, ring, efeet } from '../efeitos/particulas.js';
import { TAU } from '../efeitos/pecas.js';
import { gameHour, $set_climaAgora, climaAgora } from '../../jogo/mundo/clima.js';
import { GFX } from './quadro.js';
import { SCREEN } from '../../interface/base.js';
import { buildMini, $set_uiMapChanged, uiMapChanged } from '../../interface/hud/hud.js';
import { OL } from '../../rede/online.js';
import { arauto } from '../../interface/hud/arauto.js';
/* =====================================================================
   ESTAÇÕES DO ANO (v94) — primavera, verão, outono e inverno em todas as
   cidades, iguais para todos (saem do relógio do servidor). Trocam a cada
   3 dias; o ADM pode escolher uma.
   · Chão: cada bloco é pintado de novo na cor da estação.
   · Árvores, arbustos e telhados: cópia do atlas já na cor da estação.
   · Valdória guarda o mapa com neve; fora do inverno a neve vira grama só
     na hora de desenhar (os dados da cidade e o editor não mudam).
   ===================================================================== */
const EST_ORD = ['inverno', 'primavera', 'verao', 'outono'],
  EST_NOME = { primavera: 'primavera', verao: 'verão', outono: 'outono', inverno: 'inverno' },
  EST_T0 = Date.UTC(2026, 11, 24, 3),
  EST_DUR = 3 * 864e5;
const estMundo = () => {
  const f = RELOGIO.est();
  if (EST_NOME[f]) return f;
  return EST_ORD[((Math.floor((RELOGIO.agora() - EST_T0) / EST_DUR) % 4) + 4) % 4];
};
EPOCA.fn = estMundo; // para quem carrega antes deste arquivo
const ESTC = { k: '', at: {}, ok: new Set(), hd: new Map(), fl: null };
const estFria = M => !!(M && M.def && M.def.clima === 'neve');
const estVale = M => !!(M && M.kind === 'city' && !M.inside && !M.arena && M.def && M.id !== 'casa');
const estDe = M => (estVale(M) ? estMundo() : '');
/* ---------- cor de um ponto: devolve em E3 ---------- */
const E3 = [0, 0, 0];
const eVerde = (r, g, b) => {
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    d = mx - mn;
  if (d < 14 || (mx !== g && r - g > 26)) return 0;
  const h = mx === r ? (60 * (g - b)) / d : mx === g ? 60 * (2 + (b - r) / d) : 60 * (4 + (r - g) / d);
  return clamp((h - 42) / 14, 0, 1) * clamp((172 - h) / 14, 0, 1) * clamp((d / mx - 0.12) / 0.12, 0, 1);
};
const eMix = (r, g, b, R, G, B, k) => {
  E3[0] = r + (R - r) * k;
  E3[1] = g + (G - g) * k;
  E3[2] = b + (B - b) * k;
};
function eChao(e, r, g, b) {
  const v = eVerde(r, g, b),
    l = r * 0.3 + g * 0.59 + b * 0.11;
  if (e === 'primavera') return eMix(r, g, b, l * 0.84 + 4, l * 1.24 + 8, l * 0.52, v * 0.55);
  if (e === 'verao') return eMix(r, g, b, l * 1.12 + 6, l * 1.1 + 4, l * 0.46, v * 0.42);
  if (e === 'outono') return eMix(r, g, b, l * 1.4 + 10, l * 1.02 + 2, l * 0.42, v * 0.62);
  const azul = b > r + 10 ? 0 : 0.2,
    s = 128 + l * 0.92;
  return eMix(r, g, b, Math.min(250, s - 6), Math.min(252, s + 1), Math.min(255, s + 14), Math.max(v * 0.95, azul));
}
const LUTE = {};
function estLut(e) {
  let L = LUTE[e];
  if (L) return L;
  L = LUTE[e] = new Int16Array(32768 * 3);
  for (let i = 0; i < 32768; i++) {
    const r = (i >> 10) * 8 + 4,
      g = ((i >> 5) & 31) * 8 + 4,
      b = (i & 31) * 8 + 4;
    eChao(e, r, g, b);
    L[i * 3] = E3[0] - r;
    L[i * 3 + 1] = E3[1] - g;
    L[i * 3 + 2] = E3[2] - b;
  }
  return L;
}
/* ---------- chão ---------- */
const ESC = document.createElement('canvas'),
  ESG = ESC.getContext('2d', { willReadFrequently: true });
function* tingeBloco(c, e, x0, y0) {
  const L = estLut(e),
    W = c.width,
    H = c.height,
    k = c._k || 1,
    F = 64,
    g = c.getContext('2d');
  if (ESC.width < W || ESC.height !== F) {
    ESC.width = W;
    ESC.height = F;
  }
  const nev = e === 'inverno',
    N = 33,
    passo = W / (N - 1),
    nr = new Float32Array(N);
  for (let Y = 0; Y < H; Y += F) {
    const h = Math.min(F, H - Y);
    ESG.globalCompositeOperation = 'copy';
    ESG.drawImage(c, 0, Y, W, h, 0, 0, W, h);
    const D = ESG.getImageData(0, 0, W, h),
      a = D.data;
    for (let y = 0; y < h; y++) {
      if (nev && y % 4 === 0)
        for (let i = 0; i < N; i++) {
          const wx = x0 * T + (i * passo) / k,
            wy = y0 * T + (Y + y) / k;
          nr[i] = clamp(0.52 + vruido(wx / 120, wy / 95) * 0.62 + (vruido(wx / 19, wy / 17) - 0.5) * 0.34, 0.5, 1);
        }
      for (let x = 0, o = y * W * 4; x < W; x++, o += 4) {
        const q = (((a[o] >> 3) << 10) | ((a[o + 1] >> 3) << 5) | (a[o + 2] >> 3)) * 3;
        let m = 1;
        if (nev) {
          const f = x / passo,
            i = f | 0;
          m = nr[i] + (nr[i + 1] - nr[i]) * (f - i);
        }
        a[o] += L[q] * m;
        a[o + 1] += L[q + 1] * m;
        a[o + 2] += L[q + 2] * m;
      }
    }
    ESG.putImageData(D, 0, 0);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'copy';
    g.beginPath();
    g.rect(0, Y, W, h);
    g.clip();
    g.drawImage(ESC, 0, 0, W, h, 0, Y, W, h);
    g.restore();
    yield;
  }
}
/* flores (primavera) e folhas caídas (outono) no chão de grama */
function estEnfeita(c, M, e, x0, y0) {
  const g = c.getContext('2d'),
    P_ =
      e === 'primavera'
        ? ['#ff9ecb', '#fff3f8', '#ffe066', '#c9a2ff', '#ff7a8a']
        : ['#d8602a', '#e8a030', '#b83a22', '#f0c040', '#8a4a22'],
    F = e === 'primavera';
  const h = (a, b, s) => vruido(a * 9.17 + s * 5.3 + 0.5, b * 7.71 + s * 11.9 + 0.5);
  for (let y = y0; y < y0 + CHUNK; y++)
    for (let x = x0; x < x0 + CHUNK; x++) {
      if (
        !(gramaEm(M, x, y) >= 0) ||
        (M.es && (M.es[y * 2 * M.W * 2 + x * 2] || M.es[(y * 2 + 1) * M.W * 2 + x * 2 + 1]))
      )
        continue;
      const mancha = vruido(x / 5.3, y / 4.7),
        n = mancha > 0.56 ? (F ? 3 : 5) : h(x, y, 1) > 0.72 ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const px = (x - x0 + h(x, y, i + 2)) * T,
          py = (y - y0 + h(x, y, i + 9)) * T,
          q = P_[Math.floor(h(x, y, i + 20) * 4.99)],
          r = 1.3 + h(x, y, i + 30) * 1.1;
        if (F) {
          g.fillStyle = 'rgba(20,40,10,.35)';
          g.fillRect(px - 0.6, py, 1.2, 4);
          g.fillStyle = q;
          for (let j = 0; j < 5; j++) {
            const a = (j / 5) * TAU;
            g.beginPath();
            g.arc(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.8, r * 0.75, 0, TAU);
            g.fill();
          }
          g.fillStyle = q === '#ffe066' ? '#c8801a' : '#ffd23a';
          g.beginPath();
          g.arc(px, py, r * 0.6, 0, TAU);
          g.fill();
        } else {
          g.save();
          g.translate(px, py);
          g.rotate(h(x, y, i + 40) * 9);
          g.fillStyle = 'rgba(30,14,4,.4)';
          g.beginPath();
          g.ellipse(0.8, 1, r * 1.9, r * 0.95, 0, 0, TAU);
          g.fill();
          g.fillStyle = q;
          g.beginPath();
          g.ellipse(0, 0, r * 1.9, r * 0.95, 0, 0, TAU);
          g.fill();
          g.strokeStyle = 'rgba(60,24,6,.55)';
          g.lineWidth = 0.5;
          g.beginPath();
          g.moveTo(-r * 2.2, 0);
          g.lineTo(r * 1.7, 0);
          g.stroke();
          g.restore();
        }
      }
    }
}
{
  const b0 = blocoPassos;
  $set_blocoPassos(function* (M, cx, cy) {
    const c = yield* b0(M, cx, cy),
      e = estDe(M);
    if (!e || (estFria(M) && e === 'inverno')) return c;
    yield* tingeBloco(c, e, cx * CHUNK, cy * CHUNK);
    if (e === 'primavera' || e === 'outono') {
      yield;
      estEnfeita(c, M, e, cx * CHUNK, cy * CHUNK);
    }
    return c;
  });
}
/* Valdória sem neve: troca só o que é desenhado */
{
  const f0 = floorAt;
  $set_floorAt(function (M, x, y) {
    const f = f0(M, x, y);
    return f && (f.id === 'neve' || f.id === 'gelo') && estFria(M) && estVale(M) && estMundo() !== 'inverno'
      ? f.id === 'neve'
        ? FLOORS.grama
        : FLOORS.agua
      : f;
  }); // v95: o gelo do lago derrete e vira água rasa, dá para andar com os pés na água
  const semNeve = M => {
    if (!M.es || !estFria(M) || !estVale(M) || estMundo() === 'inverno') return M;
    if (M._esV && M._esV.o === M.es) return M._esV;
    const tr = {
        [ESTRADAS.neve_pedra.i + 1]: ESTRADAS.terra_pedra.i + 1,
        [ESTRADAS.neve_trilha.i + 1]: ESTRADAS.terra.i + 1,
      },
      V = Object.create(M);
    V.es = M.es.map(v => tr[v] || v);
    V.o = M.es;
    return (M._esV = V);
  };
  const e0 = estradaPassos;
  $set_estradaPassos(function (g, M, ...a) {
    return e0(g, semNeve(M), ...a);
  });
  const m0 = estMini;
  $set_estMini(function (g, M) {
    return m0(g, semNeve(M));
  });
}
/* mapa pequeno na cor da estação */
{
  const m0 = buildCityMini;
  $set_buildCityMini(function (M) {
    const c = m0(M),
      e = estDe(M);
    if (e && !(estFria(M) && e === 'inverno'))
      try {
        const g = c.getContext('2d'),
          D = g.getImageData(0, 0, c.width, c.height),
          a = D.data,
          L = estLut(e);
        for (let o = 0; o < a.length; o += 4) {
          const q = (((a[o] >> 3) << 10) | ((a[o + 1] >> 3) << 5) | (a[o + 2] >> 3)) * 3;
          a[o] += L[q];
          a[o + 1] += L[q + 1];
          a[o + 2] += L[q + 2];
        }
        g.putImageData(D, 0, 0);
      } catch (er) {}
    return c;
  });
}
/* ---------- árvores, arbustos e telhados ---------- */
const EST_FOLHA =
    /^(pine|oak|maple|cherry|apple|tall|big\d|mixed|bush|flowering|tgrass|planted|xtree|x:cerca_viva|x:trigo|x:cr_flores|x:ar_(pinheiro_alto|laranj|limo|salg)|x:pl_(topi|rose|sama|bonsai|parre))/,
  EST_TETO =
    /^(house|temple|x:casa_(?!cogumelo|nevada)|x:sobrado|x:cabana|x:capela|x:ferraria|x:celeiro|x:moinho|x:torre_vigia|x:torre_mago|x:coreto|x:poco_coberto|x:estabulo|x:galinheiro|x:casinha_c|x:silo|x:torre_relogio|x:castelo_|x:torre_muralha|x:iurta|x:tenda|x:barraca|tent|stall|x:banca)/,
  EST_BORDA =
    /^(x:muralha|x:muro|x:portao|x:guarita|x:estatua|x:fonte|x:banco|x:cerca|x:carr|x:lenha|x:tronco|x:barris|x:caixas|x:sacos|x:obelisco|x:poste|x:canhao|x:arvore_morta|x:palicada|x:mr_|x:cr_|x:es_|x:arco_|x:en_(banco|mesa|fonte|totem|circulo|dolmen|carrinho)|x:quartel|x:quadro|x:placa|fenceH|hay|carts|crates|barrels|bench|boulder|rcluster|mboulder|anvil|well|lamp|fountain|pillar|lion|goddess)/;
/* castelo e muralhas de Valdória vêm com neve no próprio desenho: fora do inverno ela derrete e aparece a pedra */
const EST_GELO = /^x:(muralha_gelo|muralha_v_gelo|torre_muralha_gelo|portao_castelo_gelo|castelo_nevalia)$/;
function derrete(a, w, h) {
  for (let o = 0; o < w * h * 4; o += 4) {
    if (a[o + 3] < 40) continue;
    const r = a[o],
      g = a[o + 1],
      b = a[o + 2],
      l = r * 0.3 + g * 0.59 + b * 0.11;
    if (l < 150 || b < r - 4) continue; // só o branco azulado da neve; janela, tocha e bandeira ficam como estão
    const k = clamp((l - 150) / 45, 0, 1) * clamp((34 - (b - r)) / 12, 0, 1),
      n = 0.9 + vruido(((o / 4) % w) / 5, Math.floor(o / 4 / w) / 4) * 0.28,
      z = (62 + (l - 150) * 0.42) * n;
    a[o] += (z * 1.0 - r) * k;
    a[o + 1] += (z * 1.03 - g) * k;
    a[o + 2] += (z * 1.02 - b) * k;
  }
}
/* cores de cada árvore no outono e quem floresce na primavera */
const E_OUT = [
    [1.75, 0.78, 0.3],
    [1.62, 0.98, 0.3],
    [1.7, 0.52, 0.32],
    [1.55, 1.18, 0.34],
    [1.4, 0.72, 0.34],
  ],
  E_FLOR = {
    apple: [1.28, 1.06, 1.12],
    tall0: [1.34, 0.98, 1.16],
    tall2: [1.26, 1.18, 1.16],
    big3: [1.34, 1.0, 1.18],
    mixed: [1.2, 1.1, 1.2],
  };
const eHash = s => {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};
function estSprite(s, e, a, w, h, k0 = 1) {
  const folha = EST_FOLHA.test(s),
    teto = EST_TETO.test(s),
    pinho = /^(pine|xtree)/.test(s),
    cer = /^cherry/.test(s),
    H0 = eHash(s),
    out = /^maple/.test(s) ? E_OUT[2] : E_OUT[H0 % 5],
    fl = Object.keys(E_FLOR).find(k => s.startsWith(k)),
    seed = H0 % 97;
  if (e !== 'inverno' && EST_GELO.test(s)) return derrete(a, w, h);
  const rasteira = /^(mixed|bush|flowering|tgrass|planted|x:cerca_viva|x:trigo)/.test(s);
  if (folha && !(e === 'inverno' && /^x:trigo/.test(s)))
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4;
        if (a[o + 3] < 60) continue;
        const r = a[o],
          g = a[o + 1],
          b = a[o + 2];
        let v = eVerde(r, g, b);
        const l = r * 0.3 + g * 0.59 + b * 0.11;
        if (cer && !v && r > g + 16 && b > g) v = 1; // rosa da cerejeira
        if (pinho && !v && g >= r && l < 90) v = 0.8;
        if (!v) continue;
        const n = vruido(x / (7 * k0) + seed, y / (6 * k0));
        if (e === 'primavera') {
          if (cer) continue;
          if (fl) {
            const k = clamp((n - 0.34) * 5, 0, 1) * (l > 46 ? 1 : 0.45),
              q = E_FLOR[fl],
              z = l * 0.8 + 66;
            eMix(r, g, b, z * q[0], z * q[1], z * q[2], v * k * 0.92);
          } else eMix(r, g, b, l * 0.86, l * 1.24 + 6, l * 0.5, v * 0.45);
        } else if (e === 'verao') {
          if (!cer) continue;
          eMix(r, g, b, l * 0.58, l * 0.8, l * 0.3, v);
        } else if (e === 'outono') {
          if (pinho) continue;
          const q = n > 0.6 ? E_OUT[(H0 + 1) % 5] : out,
            z = cer ? l * 0.72 : l * 1.04;
          eMix(r, g, b, z * q[0] + 6, z * q[1], z * q[2], v * (rasteira ? 0.72 : 0.92));
        } else {
          const alto = 1 - y / h,
            k = clamp((l - (cer ? 120 : 44)) / 44, 0, 1) * clamp(0.35 + alto * 0.75 + (n - 0.5) * 0.9, 0, 1),
            z = 172 + Math.min(80, l * 0.55);
          eMix(r, g, b, z, z + 5, Math.min(255, z + 18), k * 0.94);
          const R = E3[0],
            G = E3[1],
            B = E3[2],
            c = (R + G + B) / 3;
          eMix(R, G, B, c * 0.92, c, c * 1.12, 0.4);
        }
        a[o] = clamp(E3[0], 0, 255);
        a[o + 1] = clamp(E3[1], 0, 255);
        a[o + 2] = clamp(E3[2], 0, 255);
      }
  if (e !== 'inverno' || !(teto || folha || EST_BORDA.test(s))) return;
  if (teto && !/^(x:castelo_|x:torre|x:iurta|x:tenda|x:barraca|tent|stall|x:banca|temple)/.test(s))
    for (let y = 0; y < h * 0.62; y++)
      for (let x = 0; x < w; x++) {
        // neve no telhado: mais em cima, falhando para baixo
        const o = (y * w + x) * 4;
        if (a[o + 3] < 200) continue;
        const r = a[o],
          g = a[o + 1],
          b = a[o + 2],
          l = r * 0.3 + g * 0.59 + b * 0.11;
        if (r > 215 && g > 180 && b < 170) continue;
        const k = clamp(1.45 - (y / h) * 1.9 + (vruido(x / (17 * k0) + seed, y / (9 * k0)) - 0.5) * 1.5, 0, 0.96),
          z = 186 + Math.min(62, l * 0.5);
        eMix(r, g, b, z, z + 5, Math.min(255, z + 16), k);
        a[o] = E3[0];
        a[o + 1] = E3[1];
        a[o + 2] = E3[2];
      }
  const esp = teto ? 7 : folha ? (rasteira ? 2 : 4) : 5;
  for (let x = 0; x < w; x++) {
    // camada por cima do contorno
    const lim = Math.min(h * 0.3, k0 * (esp + 1.6 * Math.sin((x * 0.5) / k0 + seed) + 1.4 * Math.sin((x * 0.19) / k0)));
    let n = 0;
    for (let y = 0; y < h * 0.8 && n < lim; y++) {
      const o = (y * w + x) * 4;
      if (a[o + 3] > 150) {
        n++;
        const f = n > lim - 1.4 * k0 ? 206 : 244,
          k = folha ? 0.75 : 0.95;
        a[o] += (f - a[o]) * k;
        a[o + 1] += (f + 4 - a[o + 1]) * k;
        a[o + 2] += (255 - a[o + 2]) * k;
      } else if (n) break;
    }
  }
}
/* fora do inverno, as peças de neve de Valdória dão lugar a outras do mesmo tamanho */
const EST_TROCA = { 'x:casa_nevada': 'x:casa_pedra', 'x:boneco_neve': 'x:vaso_girassol', 'x:iglu': 'x:iurta' };
/* a versão HD leva o mesmo tratamento da estação, cada peça numa cópia própria */
function estHD(s, hd) {
  let q = ESTC.hd.get(s);
  if (q) return q;
  const [x, y, w, h] = hd.r,
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(hd.im, x, y, w, h, 0, 0, w, h);
  const D = g.getImageData(0, 0, w, h);
  estSprite(s, ESTC.k, D.data, w, h, hd.k);
  g.putImageData(D, 0, 0);
  q = { im: c, r: [0, 0, w, h], k: hd.k };
  ESTC.hd.set(s, q);
  return q;
}
{
  const s0 = objSrc;
  $set_objSrc(function (s) {
    if (!ESTC.k) return s0(s);
    if (ESTC.k !== 'inverno' && EST_TROCA[s]) s = EST_TROCA[s];
    if (!ESTC.ok.has(s)) return s0(s);
    const S = s0(s);
    return S && { im: ESTC.at[S.r.at || (s[1] === ':' ? 1 : 0)], r: S.r, hd: S.hd && estHD(s, S.hd) };
  });
  /* prepara as peças que a cidade usa, antes de ela aparecer */
  ESTC.monta = function (M) {
    const e = estDe(M);
    if (e !== ESTC.k) {
      ESTC.k = e;
      ESTC.at = {};
      ESTC.ok = new Set();
      ESTC.hd = new Map();
      OBJC.clear();
    }
    if (!e) return;
    const usa = new Set(M.objs.map(o => (e !== 'inverno' && EST_TROCA[o.s]) || o.s));
    for (const s of usa) {
      if (
        ESTC.ok.has(s) ||
        s.startsWith('d:') ||
        s.startsWith('x:ch_') ||
        !(EST_FOLHA.test(s) || (e === 'inverno' ? EST_TETO.test(s) || EST_BORDA.test(s) : EST_GELO.test(s)))
      )
        continue;
      if (e === 'verao' && !/^cherry/.test(s) && !EST_GELO.test(s)) continue;
      const S = s0(s);
      if (!S || S.im === VAZIA9) continue;
      const i = S.r.at || (s[1] === ':' ? 1 : 0);
      let c = ESTC.at[i];
      if (!c) {
        c = ESTC.at[i] = document.createElement('canvas');
        c.width = S.im.width;
        c.height = S.im.height;
        c.getContext('2d').drawImage(S.im, 0, 0);
      }
      const [x, y, w, h] = rFull(S.r),
        t = document.createElement('canvas');
      t.width = w;
      t.height = h;
      const g = t.getContext('2d', { willReadFrequently: true });
      g.drawImage(S.im, x, y, w, h, 0, 0, w, h);
      const D = g.getImageData(0, 0, w, h);
      estSprite(s, e, D.data, w, h);
      const q = c.getContext('2d');
      g.putImageData(D, 0, 0);
      q.clearRect(x, y, w, h);
      q.drawImage(t, x, y);
      ESTC.ok.add(s);
    }
  };
  const u0 = uiMapChanged;
  $set_uiMapChanged(function (...a) {
    try {
      ESTC.monta(MAP);
    } catch (er) {
      console.error('estação', er);
      ESTC.k = '';
    }
    return u0(...a);
  });
}
/* em Valdória as árvores e pedras levam uma tinta branca de geada: fora do inverno ela some */
{
  const c0 = objCanvas,
    clara = t => /^#[c-f].[c-f].[c-f]./i.test(t || ''),
    W = new WeakMap();
  $set_objCanvas(function (o) {
    if (!o.tint || !ESTC.k || ESTC.k === 'inverno' || !estFria(MAP) || !clara(o.tint)) return c0(o);
    let q = W.get(o);
    if (!q || q.sc !== o.sc || q.fl !== o.fl || q.rot !== o.rot || q.s !== o.s)
      W.set(o, (q = { s: o.s, sc: o.sc, fl: o.fl, rot: o.rot }));
    return c0(q);
  });
}
/* ---------- clima de cada estação ---------- */
const EST_CLIMA = {
  q: { inverno: [0.45, 0], primavera: [0, 0.24], verao: [0, 0.1], outono: [0, 0.34] },
  f: { inverno: [0.8, 0], primavera: [0, 0.24], verao: [0, 0.08], outono: [0.22, 0.18] },
}; // [chance de neve, chance de chuva] · q = cidades comuns, f = Valdória
{
  const c0 = climaAgora;
  $set_climaAgora(function () {
    if (!estVale(MAP) || RELOGIO.clima() || !['auto', 'neve', undefined].includes(MAP.clima)) return c0();
    const [n, c] = EST_CLIMA[estFria(MAP) ? 'f' : 'q'][estMundo()],
      r = sorteio('clima', MAP.id, Math.floor(RELOGIO.agora() / 300000));
    return r < n ? 'snow' : r < n + c ? 'rain' : 'clear';
  });
}
/* pétalas, folhas e vaga-lumes */
setInterval(() => {
  if (document.hidden || SCREEN !== 'game' || !P || !estVale(MAP) || GFX.lvl === 'baixa') return;
  const e = estMundo(),
    x0 = camX - 30,
    w = vw + 60,
    h = gameHour();
  const cai = (cor, s) =>
    part({
      x: x0 + Math.random() * w,
      y: camY - 10 + Math.random() * vh * 0.6,
      vx: rnd(-22, 10),
      vy: rnd(16, 34),
      life: rnd(3400, 5600),
      s0: rnd(s, s + 3),
      col: pick(cor),
      shape: 'leaf',
      blend: 'source-over',
      rot: Math.random() * 6,
      vr: rnd(-3, 3),
    });
  if (e === 'outono') cai(['#d8762a', '#c8442a', '#e8b03a', '#9a5a2a'], 4);
  else if (e === 'primavera' && Math.random() < 0.7) cai(['#ffb0d0', '#ffd6e6', '#ffffff'], 3);
  else if (e === 'verao' && (h >= 19 || h < 5))
    part({
      x: x0 + Math.random() * w,
      y: camY + Math.random() * vh,
      vx: rnd(-14, 14),
      vy: rnd(-12, 8),
      life: rnd(1600, 3000),
      s0: rnd(3, 5),
      col: '#d8ff7a',
      keep: 1,
    });
}, 460);
/* pés na água rasa: anéis e respingos em quem anda onde o lago derreteu */
let estPe = 0;
setInterval(() => {
  if (document.hidden || SCREEN !== 'game' || !P || !estFria(MAP) || !estVale(MAP)) return;
  const q = estMundo() !== 'inverno';
  if (!q || now - estPe < 200) return;
  estPe = now;
  for (const e of [P, ...NPCE, ...CITIZ, ...(OL.rp ? OL.rp.values() : [])]) {
    if ((!e.moving && e !== P && Math.random() > 0.12) || Math.abs(e.x - P.x) > 22 || Math.abs(e.y - P.y) > 14)
      continue;
    const v = MAP.fl[e.y * MAP.W + e.x];
    if (!v || FLOOR_LIST[v - 1].id !== 'gelo') continue;
    const [x, y] = efeet(e);
    if (e.moving || Math.random() < 0.3) ring(x, y, { r: e.moving ? 17 : 12, col: '#cfeefa', life: 700, w: 1.5 });
    if (e.moving)
      for (let i = 0; i < 3; i++)
        part({
          x: x + rnd(-7, 7),
          y,
          vx: rnd(-26, 26),
          vy: rnd(-46, -16),
          g: 170,
          life: 420,
          s0: 2.4,
          col: '#d8f4ff',
          blend: 'source-over',
        });
  }
}, 220);
/* a estação virou com o jogo aberto : refaz o chão aos poucos */
let estViE = '';
setInterval(() => {
  if (SCREEN !== 'game' || !MAP || MAP.kind !== 'city' || MAP.inside || MAP.arena || !MAP.chunks) return;
  const m = estMundo(),
    k = estDe(MAP),
    id = MAP.id + ':' + k;
  if (ESTC.k !== k) {
    ESTC.monta(MAP);
    MAP._fx = null;
    for (const o of MAP.objs) o._b = null;
    for (const c of MAP.chunks.values()) c._velho = 1;
    if (typeof BLOCO !== 'undefined') $set_BLOCO(null);
    buildCityMini(MAP);
    if (typeof buildMini === 'function') buildMini();
  }
  if (estViE && estViE !== m)
    arauto({
      k: 'A estação mudou',
      t: {
        primavera: 'Chegou a primavera!',
        verao: 'Chegou o verão!',
        outono: 'Chegou o outono!',
        inverno: 'Chegou o inverno!',
      }[m],
      s: {
        primavera: 'As árvores floresceram em todas as cidades.',
        verao: 'Sol forte e noites de vaga-lumes.',
        outono: 'As folhas ficaram douradas e o vento soprou.',
        inverno: 'A neve cobriu todas as cidades de Aldor.',
      }[m],
      i: { primavera: 'sprout', verao: 'sun', outono: 'falling-leaf', inverno: 'snowflake-1' }[m],
      c: { primavera: '#ff9ecb', verao: '#ffd24a', outono: '#f08a3a', inverno: '#a8dcff' }[m],
    });
  estViE = m;
}, 900);

export { EST_CLIMA, ESTC, estSprite, EST_BORDA, EST_TETO, EST_FOLHA, estDe, estMundo, EST_NOME, estVale, EST_ORD };
