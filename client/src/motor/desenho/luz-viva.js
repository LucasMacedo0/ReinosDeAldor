/* =====================================================================
   LUZ VIVA (v178) — vale para o jogo inteiro:
   1. piso liso reflete quem está em cima dele, o chefe e as colunas;
   2. raios de luz com a cor do lugar;
   3. o que tem luz própria (lava, cristal, runa, tocha, olho de chefe)
      continua aceso no escuro e clareia o que está em volta;
   4. o relâmpago ilumina o lugar por um instante.
   Tudo que está parado é pintado uma vez, numa tela 8 vezes menor que o
   mapa. Por quadro sobra uma colagem só. Não muda parede, área nem dano.
   ===================================================================== */
import { T } from '../../core/util.js';
import { MAP, MONS, WX, now, camX, camY, vw, vh } from '../../core/estado.js';
import { brilhoTex, CELULAR } from './carimbos.js';
import { chaoObj, drawObj, luzesDe, objBox, objSrc } from './objetos.js';
import { carimba, emite, forca, MON_LUZ, sorte, vira } from './atmosfera.js';
import { floorAt } from './chao.js';
import { pos } from '../../jogo/mundo/mapas.js';

/* liso = quanto o piso reflete; raio = [cor, força]; rei = leque de luz atrás do chefe */
const LUZ_QUEST = {
  q1: { raio: ['#e4ffb4', 0.17] },
  q2: { raio: ['#ffdf9a', 0.17] },
  q3: { liso: 0.19, raio: ['#7fdcff', 0.2] },
  q4: { liso: 0.17, raio: ['#ffd08a', 0.15] },
  q5: { liso: 0.24, raio: ['#d4eaff', 0.14] },
  q6: { liso: 0.13, raio: ['#ff9a50', 0.1] },
  q7: { liso: 0.08, raio: ['#b08cff', 0.08] },
  q8: { liso: 0.21, raio: ['#a8bcff', 0.2] },
  q9: { liso: 0.36, raio: ['#d8c8ff', 0.14] },
  q10: { liso: 0.25, rei: 0.62 },
  q11: { liso: 0.19, raio: ['#7fe6e0', 0.18] },
  q12: { liso: 0.14, raio: ['#ffdca4', 0.22] },
  q13: { liso: 0.09, raio: ['#ffb070', 0.1] },
  q14: { liso: 0.17, raio: ['#6fb8ff', 0.18] },
  q15: { liso: 0.09, raio: ['#b8f0c0', 0.11] },
  q16: { raio: ['#ffc870', 0.19] },
  q17: { liso: 0.3, raio: ['#d8f6ff', 0.18] },
  q18: { liso: 0.17, raio: ['#a8ffd0', 0.1] },
  q19: { liso: 0.14, raio: ['#d4e2ff', 0.17] },
  q20: { raio: ['#ffe6b0', 0.14] },
};
const LISO_TEMA = { gelo: 0.21, cristal: 0.16, abismo: 0.12, cripta: 0.1, natal: 0.12, esgoto: 0.08 };
const NADA = {};
const cfg = M => (M.quest9 && LUZ_QUEST[M.d && M.d.id]) || NADA;
/* quanto o piso do mapa inteiro reflete; nas cidades depende do quadro */
function lisoDe(M) {
  if (M.inside || M.kind !== 'dungeon') return 0;
  if (M.quest9) return cfg(M).liso || 0;
  if (M.torre) return 0.12;
  return LISO_TEMA[M.theme] || 0;
}
const LISO_PISO = /^(marmore|gelo|cristal|vidro)/;
function lisoCidade(M, x, y) {
  if (!M.fl || M.inside || x < 0 || y < 0 || x >= M.W || y >= M.H) return 0;
  const f = floorAt(M, x, y);
  if (!f || f.agua) return 0;
  if (LISO_PISO.test(f.id)) return 0.17;
  return WX.type === 'rain' && f.hard && M.id !== 'casa' ? 0.12 : 0;
}

/* ---------- 1. reflexo ---------- */
/* V = [{ x, pe, faz }], o herói primeiro */
function refleteChao(c, V, max) {
  const M = MAP,
    todo = lisoDe(M),
    cid = !todo && M.kind === 'city' && !M.inside;
  if (!todo && !cid) return;
  let n = 0;
  for (const v of V) {
    const tx = Math.floor(v.x / T),
      ty = Math.floor((v.pe - 4) / T),
      a = todo || lisoCidade(M, tx, ty);
    if (!a) continue;
    /* o reflexo para onde o piso acaba: na parede, no buraco e na beirada das ilhas */
    const preso = ty + 1 >= M.H || M.blk[(ty + 1) * M.W + tx],
      h = preso ? Math.max(8, (ty + 1) * T - v.pe + 6) : 44,
      h1 = Math.min(h, 22);
    vira(c, v, a, g => {
      g.beginPath();
      g.rect(v.x - 40, v.pe - 3, 80, h1);
    });
    if (h > h1 && n < 4)
      vira(c, v, a * 0.45, g => {
        g.beginPath();
        g.rect(v.x - 40, v.pe - 3 + h1, 80, h - h1);
      });
    if (++n >= max) return;
  }
}
/* colunas, estátuas e cristais refletidos: pintado uma vez no chão, quando as imagens já chegaram */
function espelhaObjetos(M) {
  pintaLuzes(M);
  if (M._esp || !M.ground) return;
  const a = lisoDe(M);
  if (!a || !forca()) return;
  if (!M._espT) M._espT = now + 900;
  if (now < M._espT) return;
  const falta = M.objs.some(o => {
    const S = objSrc(o.s);
    return !S || !S.im || !(S.im.width || S.im.naturalWidth);
  });
  /* imagem atrasada: olha de novo daqui a pouco, e uma hora pinta com o que tem */
  if (falta && (M._espN = (M._espN || 0) + 1) < 20) {
    M._espT = now + 400;
    return;
  }
  M._esp = 1;
  const g = M.ground.getContext('2d'),
    k = M.ground._k || 1,
    t = document.createElement('canvas'),
    q = t.getContext('2d');
  g.save();
  g.setTransform(k, 0, 0, k, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.imageSmoothingEnabled = true;
  for (const o of M.objs) {
    if (chaoObj(o.s) || !objSrc(o.s)) continue;
    const b = o._b || objBox(o),
      x = Math.floor(b.cx / T),
      y = Math.floor((b.foot + 12) / T);
    if (x < 1 || y < 1 || x >= M.W - 1 || y >= M.H - 1 || M.blk[y * M.W + x] || (M.op && M.op[y * M.W + x])) continue;
    const w = Math.ceil(b.w) + 4,
      h = Math.ceil(Math.min(62, b.h * 0.7));
    t.width = w * k;
    t.height = h * k;
    q.setTransform(k, 0, 0, -k, -(b.x - 2) * k, (b.foot - 3) * k);
    drawObj(q, { ...o, _b: b });
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalAlpha = 1;
    q.globalCompositeOperation = 'destination-in';
    const d = q.createLinearGradient(0, 0, 0, t.height);
    d.addColorStop(0, `rgba(0,0,0,${Math.min(0.6, a * 1.5)})`);
    d.addColorStop(1, 'rgba(0,0,0,0)');
    q.fillStyle = d;
    q.fillRect(0, 0, t.width, t.height);
    q.globalCompositeOperation = 'source-over';
    g.drawImage(t, b.x - 2, b.foot - 3, w, h);
  }
  g.restore();
  t.width = t.height = 0;
  M.ground._gv = (M.ground._gv | 0) + 1;
}
/* o chefe gigante é desenhado em rede/chefes.js: ele registra aqui o reflexo e o brilho dele */
const GIG = { reflexo: null, brilho: null };

/* ---------- 2. raios ---------- */
function feixesDe(M) {
  if (M._feixe) return M._feixe;
  const L = [],
    ch = M.torre ? 0.05 : 0.035;
  for (let y = 3; y < M.H - 2; y++)
    for (let x = 3; x < M.W - 3; x++) {
      if (M.blk[y * M.W + x] || M.blk[(y - 1) * M.W + x] || sorte(x, y, 95) > ch) continue;
      if (L.some(q => Math.abs(q.tx - x) + Math.abs(q.ty - y) < 10)) continue;
      const h = 190 + sorte(x, y, 97) * 90;
      L.push({ tx: x, ty: y, x: x * T + 16 - h * 0.42, y: y * T + 16 - h, l: 34 + sorte(x, y, 96) * 34, h, pe: 1 });
    }
  return (M._feixe = L);
}
/* cor e força dos raios nas quests, raides, Torre e arenas. Nada = não tem raio aqui */
function raioDoLugar(M) {
  if (M.quest9) return cfg(M).raio || null;
  if (M.torre) return [clara(M.fog), 0.13];
  if (M.raide) return [clara(M.fog), 0.13];
  return null;
}
const clara = c =>
  '#' +
  (c || [200, 210, 255])
    .map(v =>
      Math.round(150 + v * 0.41)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
/* leque de luz atrás do chefe */
const LEQUE = {};
function leque(cor) {
  const k = cor.join();
  if (LEQUE[k]) return LEQUE[k];
  const c = document.createElement('canvas'),
    R = 256;
  c.width = c.height = R * 2;
  const g = c.getContext('2d');
  g.translate(R, R);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 6.2832 + (sorte(i, 1, 401) - 0.5) * 0.14,
      w = 0.045 + sorte(i, 2, 401) * 0.07,
      f = 0.3 + sorte(i, 3, 401) * 0.5;
    for (const [z, q] of [
      [1.7, 0.35],
      [1, 0.65],
    ]) {
      g.fillStyle = `rgba(${cor},${f * q})`;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R, a - w * z, a + w * z);
      g.fill();
    }
  }
  g.globalCompositeOperation = 'destination-in';
  const d = g.createRadialGradient(0, 0, 20, 0, 0, R);
  d.addColorStop(0, 'rgba(0,0,0,1)');
  d.addColorStop(0.4, 'rgba(0,0,0,.6)');
  d.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = d;
  g.fillRect(-R, -R, R * 2, R * 2);
  return (LEQUE[k] = c);
}
/* o leque do chefe e a mancha de cada raio são pintados uma vez no chão: não custam nada por quadro */
function pintaLuzes(M) {
  if (M._luz9 || !M.ground || !(M.raide || M.torre)) return;
  M._luz9 = 1;
  const g = M.ground.getContext('2d'),
    k = M.ground._k || 1,
    a = !M.raide ? 0 : M.quest9 ? cfg(M).rei || 0 : 0.2,
    q = raioDoLugar(M);
  g.save();
  g.setTransform(k, 0, 0, k, 0, 0);
  g.globalCompositeOperation = 'lighter';
  g.imageSmoothingEnabled = true;
  if (a) {
    const r = 15 * T;
    g.globalAlpha = a;
    g.drawImage(leque(M.fog || [255, 220, 130]), 19 * T - r, 5.5 * T - r, r * 2, r * 2);
  }
  if (q) {
    const im = brilhoTex(...[1, 3, 5].map(i => parseInt(q[0].slice(i, i + 2), 16)));
    g.globalAlpha = q[1] * 0.9;
    for (const f of feixesDe(M))
      g.drawImage(im, f.tx * T + 16 - f.l * 1.2, f.ty * T + 16 - f.l * 0.55, f.l * 2.4, f.l * 1.1);
  }
  g.restore();
  M.ground._gv = (M.ground._gv | 0) + 1;
}

/* ---------- 3. o que tem luz própria ---------- */
const K = 8, // uma casa do mapa de brilho vale 8 pontos do jogo
  CEL = 256; // quadrados marcados: onde não há brilho não se cola nada
function mapaBrilho(M) {
  if (M._bri && M._briO === M.objs && M._briN === M.objs.length && M._briL === M.lights) return M._bri;
  M._briO = M.objs;
  M._briN = M.objs.length;
  M._briL = M.lights;
  const cid = M.kind === 'city',
    CW = Math.ceil((M.W * T) / CEL),
    CH = Math.ceil((M.H * T) / CEL),
    B = { cw: CW, ch: CH, dia: null, noite: null };
  const poe = (qual, x, y, r, cor, a) => {
    let q = B[qual];
    if (!q) {
      const cv = document.createElement('canvas');
      cv.width = Math.ceil((M.W * T) / K);
      cv.height = Math.ceil((M.H * T) / K);
      const g = cv.getContext('2d');
      g.globalCompositeOperation = 'lighter';
      q = B[qual] = { cv, g, tem: new Uint8Array(CW * CH) };
    }
    q.g.globalAlpha = a;
    q.g.drawImage(brilhoTex(...cor), (x - r) / K, (y - r) / K, (r * 2) / K, (r * 2) / K);
    const x0 = Math.max(0, Math.floor((x - r) / CEL)),
      y0 = Math.max(0, Math.floor((y - r) / CEL)),
      x1 = Math.min(CW - 1, Math.floor((x + r) / CEL)),
      y1 = Math.min(CH - 1, Math.floor((y + r) / CEL));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) q.tem[j * CW + i] = 1;
  };
  const Q = M.quest9,
    te = Q ? Q.tex || Q.tema : M.theme,
    lava = M.kind === 'dungeon' && te === 'lava',
    roxo = te === 'abismo';
  if (lava || roxo)
    for (const [x, y] of M.liquid) {
      poe('dia', x * T + 16, y * T + 16, 52, lava ? [255, 96, 24] : [150, 60, 235], lava ? 0.13 : 0.09);
      if (lava) poe('dia', x * T + 16, y * T + 16, 22, [255, 190, 90], 0.1);
    }
  for (const [x, y] of M.lava || []) poe('dia', x * T + 16, y * T + 16, 50, [255, 96, 24], 0.1);
  for (const o of M.objs) {
    const cor = emite(o);
    if (!cor || /portal/.test(o.s)) continue;
    const b = o._b || objBox(o),
      r = Math.min(110, 26 + Math.max(b.w, b.h) * 0.62);
    poe(cid ? 'noite' : 'dia', b.cx, b.foot - b.h * 0.42, r, cor, 0.3);
  }
  for (const l of luzesDe(M)) {
    /* as luzes grandes só clareiam a sala; janela acende e apaga sozinha */
    if (l.lq || l.r >= 170 || l.jan !== undefined || l.x2) continue;
    const r = 20 + l.r * 0.34;
    poe(cid ? 'noite' : 'dia', l.x, l.y, r, l.c, 0.24);
    poe(cid ? 'noite' : 'dia', l.x, l.y, r * 0.36, [255, 236, 200], 0.24);
  }
  for (const k of ['dia', 'noite']) if (B[k]) delete B[k].g;
  return (M._bri = B);
}
/* cola o pedaço que aparece. (ox, oy, k) = canto e escala da tela de destino; lw, lh = quanto ela mostra */
function colaBrilho(g, q, B, ox, oy, k, lw, lh) {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1,
    y1 = -1;
  const a = Math.max(0, Math.floor(ox / CEL)),
    b = Math.max(0, Math.floor(oy / CEL)),
    c = Math.min(B.cw - 1, Math.floor((ox + lw) / CEL)),
    d = Math.min(B.ch - 1, Math.floor((oy + lh) / CEL));
  for (let j = b; j <= d; j++)
    for (let i = a; i <= c; i++)
      if (q.tem[j * B.cw + i]) {
        if (i < x0) x0 = i;
        if (i > x1) x1 = i;
        if (j < y0) y0 = j;
        if (j > y1) y1 = j;
      }
  if (x1 < 0) return;
  const X0 = Math.max(x0 * CEL, Math.floor(ox / K) * K, 0),
    Y0 = Math.max(y0 * CEL, Math.floor(oy / K) * K, 0),
    X1 = Math.min((x1 + 1) * CEL, Math.ceil((ox + lw) / K) * K, q.cv.width * K),
    Y1 = Math.min((y1 + 1) * CEL, Math.ceil((oy + lh) / K) * K, q.cv.height * K);
  if (X1 <= X0 || Y1 <= Y0) return;
  g.drawImage(
    q.cv,
    X0 / K,
    Y0 / K,
    (X1 - X0) / K,
    (Y1 - Y0) / K,
    (X0 - ox) * k,
    (Y0 - oy) * k,
    (X1 - X0) * k,
    (Y1 - Y0) * k,
  );
}
const camadas = noite => {
  const M = MAP;
  if (!M || M.inside || !forca()) return [];
  const B = mapaBrilho(M),
    L = [];
  if (B.dia) L.push([B.dia, M.kind === 'city' ? 0.35 + noite * 0.6 : 0.8, B]);
  if (B.noite && noite > 0.12) L.push([B.noite, Math.min(1, noite * 1.5), B]);
  return L;
};
/* no mapa de luz: a escuridão não cobre o que brilha */
function abreNoEscuro(g, ox, oy, k, lw, lh, noite) {
  g.globalCompositeOperation = 'destination-out';
  for (const [q, a, B] of camadas(noite)) {
    g.globalAlpha = Math.min(1, a * 1.1);
    colaBrilho(g, q, B, ox, oy, k, lw, lh);
  }
  g.globalAlpha = 1;
}
/* a cor vai junto no mapa de luz: nenhuma passada a mais na tela */
function tingeEscuro(g, ox, oy, k, lw, lh, noite) {
  g.globalCompositeOperation = 'lighter';
  for (const [q, a, B] of camadas(noite)) {
    g.globalAlpha = a * 0.42;
    colaBrilho(g, q, B, ox, oy, k, lw, lh);
  }
  g.globalAlpha = 1;
}
/* depois do escuro: a luz por cima */
function brilhoVivo(c) {
  const f = forca();
  if (!f || MAP.inside) return;
  const liso = c.imageSmoothingEnabled;
  c.globalCompositeOperation = 'lighter';
  c.imageSmoothingEnabled = true;
  /* monstro de fogo, gelo, cristal: o corpo também é a lâmpada */
  let n = 0;
  const m = c.getTransform(),
    max = CELULAR ? 3 : 8;
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const e of MONS) {
    const cor = MON_LUZ[e.key];
    if (!cor || e.deadT || e.gig) continue;
    const [x, y] = pos(e);
    if (x < camX - 40 || x > camX + vw + 20 || y < camY - 40 || y > camY + vh + 40) continue;
    carimba(c, m, cor, x + 16, y + 8, 26 * Math.min(1.8, e.scale || 1), 1.1, 0.13);
    if (++n >= max) break;
  }
  c.setTransform(m);
  c.globalAlpha = 1;
  if (GIG.brilho) for (const e of MONS) if (e.gig) GIG.brilho(c, e);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingEnabled = liso;
}
/* só o que é aceso no desenho: olho, cristal, brasa. Um quarto do tamanho: esticado, já sai macio */
const SO = new WeakMap();
function soLuz(im) {
  if (SO.has(im)) return SO.get(im);
  const w = Math.round((im.naturalWidth || im.width) / 4),
    h = Math.round((im.naturalHeight || im.height) / 4);
  if (!w || !h) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'medium';
  g.drawImage(im, 0, 0, w, h);
  let D;
  try {
    D = g.getImageData(0, 0, w, h);
  } catch (e) {
    SO.set(im, null);
    return null;
  }
  const p = D.data,
    /* linha do pé em cada um dos 14 quadros (7 por fila), em pontos do desenho original */
    pes = Array.from({ length: 14 }, (_, i) => {
      const l = w / 7,
        a = h / 2,
        x0 = Math.floor((i % 7) * l) + 1,
        y0 = Math.floor(((i / 7) | 0) * a);
      for (let y = Math.floor(a) - 1; y > a * 0.4; y--) {
        let n = 0;
        for (let x = x0; x < x0 + l - 2; x++) if (p[((y0 + y) * w + x) * 4 + 3] > 200) n++;
        if (n > 4) return Math.round((y + 1) * 4);
      }
      return 298;
    });
  const cx = pes.map(() => [1e9, 1e9, -1, -1]); // caixa do que é aceso em cada quadro
  let corpo = 0,
    aceso = 0;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 60) {
      p[i + 3] = 0;
      continue;
    }
    corpo++;
    const hi = Math.max(p[i], p[i + 1], p[i + 2]),
      lo = Math.min(p[i], p[i + 1], p[i + 2]),
      s = (hi - lo) / (hi || 1),
      k = Math.max(0, Math.min(1, (hi - 172) / 60)) * Math.max(0, Math.min(1, (s - 0.34) / 0.22));
    aceso += k;
    p[i + 3] = 255 * k;
    if (k > 0.08) {
      const n = i >> 2,
        x = n % w,
        y = (n / w) | 0,
        l = Math.min(6, ((x * 7) / w) | 0),
        f = y >= h / 2 ? 1 : 0,
        q = cx[f * 7 + l],
        X = x - (l * w) / 7,
        Y = y - (f * h) / 2;
      if (X < q[0]) q[0] = X;
      if (Y < q[1]) q[1] = Y;
      if (X > q[2]) q[2] = X;
      if (Y > q[3]) q[3] = Y;
    }
  }
  g.putImageData(D, 0, 0);
  /* corpo quase todo claro: baixa, para não virar uma lâmpada */
  const parte = aceso / (corpo || 1),
    r = { cv: c, pes, cx, a: parte > 0.1 ? Math.max(0.18, 0.1 / parte) : 1 };
  SO.set(im, r);
  return r;
}

/* ---------- 4. relâmpago ---------- */
const CALMO = matchMedia('(prefers-reduced-motion: reduce)'),
  CLARAO = { v: 0, t: 0 };
/* um clarão só, que sobe e apaga devagar; no máximo um a cada 9 s */
function clarao() {
  if (CALMO.matches || !MAP) return 0;
  if (MAP.quest9 && MAP.quest9.raios) {
    const q = Math.floor(now / 9000),
      t = now % 9000;
    if (t > 760 || sorte(q, 7, 402) > 0.7) return 0;
    return t < 90 ? t / 90 : (1 - (t - 90) / 670) ** 1.6;
  }
  return now - CLARAO.t < 60 ? CLARAO.v : 0;
}
/* a tempestade das cidades já tem o clarão dela: aqui ele só conta que aconteceu */
function avisaClarao(v) {
  CLARAO.v = v;
  CLARAO.t = now;
}

export {
  abreNoEscuro,
  avisaClarao,
  brilhoVivo,
  clarao,
  espelhaObjetos,
  feixesDe,
  GIG,
  lisoDe,
  lisoCidade,
  raioDoLugar,
  refleteChao,
  soLuz,
  tingeEscuro,
};
