/* =====================================================================
   NATUREZA (v166) — o cenário que se mexe: vento, sol, chuva forte, bichos,
   água correndo, marcas da luta e a chegada na dungeon.
   Quase tudo sai do lugar no mapa e do relógio: nada fica guardado por
   objeto, e só existe conta para o que está na tela.
   ===================================================================== */
import { T, clamp } from '../../core/util.js';
import { RELOGIO, sorteio, epoca } from '../../core/relogio.js';
import { A, MAP, P, RUN, WX, now, camX, camY, vw, vh, amb } from '../../core/estado.js';
import { trovao } from '../audio.js';
import { gameHour } from '../../jogo/mundo/clima.js';
import { pos } from '../../jogo/mundo/mapas.js';
import { part, rnd } from '../efeitos/particulas.js';
import { brilhoTex, CELULAR, colaFeita, colaServe, imId, sombraTex } from './carimbos.js';
import { carimba, forca, sorte } from './atmosfera.js';
import { chaoObj, drawObj, objBox, objCanvas, objSrc, objsVis } from './objetos.js';
import { floorAt, GRAMAS } from './chao.js';
import { avisaClarao, feixesDe, raioDoLugar } from './luz-viva.js';
import { noRio, rio } from './rio.js';
import { curvo } from './terreno.js';

const folha = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'));
    return c;
  },
  GUARDA = {},
  pronta = (k, w, h, f) => GUARDA[k] || (GUARDA[k] = folha(w, h, f)),
  aoAr = () => MAP.kind === 'city' && !MAP.inside && !MAP.porao;

/* ---------- vento ---------- */
const PLANTA =
  /^(oak|big\d|maple|cherry|apple|pine|tall|xtree|bush|flowering|planted|tgrass|x:ar_|x:pl_(?!topiaria|cacto)|x:trigo|x:arvore_morta|x:bandeira|x:estandarte|x:en_bandeirao|banner)/;
const VENTO = { n: 0 };
const rajada = x => (tempestade() ? 2.4 : 1) * (0.7 + 0.5 * Math.sin(now / 2600 + x / 420));
/* árvore perto de quem joga balança a partir do pé. Longe ela vai parando, então não dá para ver onde acaba */
function balanca(c, o, a, b) {
  if (o._pl === undefined) o._pl = PLANTA.test(o.s) && !o.rot;
  const f = forca();
  if (!o._pl || !f || !P || MAP.inside || VENTO.n >= (f === 2 ? (CELULAR ? 9 : 22) : 5)) return false;
  const d = Math.max(Math.abs(b.cx - P.x * T) / 1.5, Math.abs(b.foot - P.y * T)),
    k = clamp((9 * T - d) / (3 * T), 0, 1);
  if (k <= 0) return false;
  VENTO.n++;
  const s = Math.sin(now / 780 + b.cx * 0.013 + b.foot * 0.021) * 0.02 * k * rajada(b.cx) * (b.h < 50 ? 2 : 1),
    liso = c.imageSmoothingEnabled,
    m = c.getTransform();
  const fonte = colaServe(m) && b.w * b.h * m.a * m.a < 4e5 && objSrc(o.s);
  if (fonte && fonte.im && fonte.im.width > 8) {
    /* inclinações de ponto em ponto, cada uma pintada só na primeira vez */
    const q = m.a,
      n = Math.round(s * b.h * q),
      t = n / (b.h * q),
      pad = Math.abs(n) + 3;
    if (o._vk === undefined)
      o._vk = [o.s, o.tint || 0, o.ta || 0, o.fl ? 1 : 0, o.sc || 1, b.w, b.h, b.foot - b.y].join();
    const im = colaFeita(
      'v' + o._vk + '|' + imId(fonte.hd ? fonte.hd.im : fonte.im) + '|' + n,
      Math.ceil(b.w * q) + pad * 2,
      Math.ceil(b.h * q) + 4,
      g => {
        g.setTransform(q, 0, t * q, q, pad - b.x * q - t * b.foot * q, 2 - b.y * q);
        drawObj(g, o, 1);
      },
    );
    if (a < 1) c.globalAlpha = a;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(im, Math.round(b.x * q + m.e) - pad, Math.round(b.y * q + m.f) - 2);
    c.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    c.imageSmoothingEnabled = liso;
    if (a < 1) c.globalAlpha = 1;
    return true;
  }
  c.save();
  c.imageSmoothingEnabled = true;
  c.transform(1, 0, s, 1, -s * b.foot, 0);
  drawObj(c, o, a);
  c.restore();
  c.imageSmoothingEnabled = liso;
  return true;
}
/* a mesma coisa para as peças das telas de evento, que têm a própria câmera */
function balancaPeca(g, o, a, b) {
  if (o._pl === undefined) o._pl = PLANTA.test(o.s) && !o.rot;
  if (!o._pl || forca() < 1 || a < 1) return false;
  const s = Math.sin(now / 780 + b.cx * 0.013 + b.foot * 0.021) * 0.018 * (b.h < 50 ? 2 : 1);
  g.save();
  g.imageSmoothingEnabled = true;
  g.transform(1, 0, s, 1, -s * b.foot, 0);
  drawObj(g, o, a);
  g.restore();
  return true;
}
const TEMA_CAPIM = { floresta: 0, pantano: 0, esgoto: 0, gelo: 20, natal: 20 };
/* capim solto em volta do herói: balança e abre para quem passa */
function capimVivo(c, gente) {
  const f = forca();
  if (!f || !A.tufos || !P || MAP.inside || MAP.id === 'casa') return;
  const dg = MAP.kind === 'dungeon';
  if (dg && !(MAP.theme in TEMA_CAPIM)) return;
  const [hx, hy] = pos(P),
    R = 7 * T,
    x0 = Math.floor((hx - R) / T),
    y0 = Math.floor((hy - R * 0.8) / T),
    q = A.tufos.width / 672,
    liso = c.imageSmoothingEnabled,
    M = c.getTransform(),
    pronto = colaServe(M),
    perto = gente.filter(g => Math.abs(g.x - hx) < R && Math.abs(g.y - hy) < R),
    chance = f === 2 ? (CELULAR ? 0.2 : 0.34) : 0.12;
  c.imageSmoothingEnabled = true;
  if (pronto) c.setTransform(1, 0, 0, 1, 0, 0);
  for (let ty = Math.max(0, y0); ty <= y0 + 12 && ty < MAP.H; ty++)
    for (let tx = Math.max(0, x0); tx <= x0 + 15 && tx < MAP.W; tx++) {
      if (sorte(tx, ty, 90) > chance || MAP.blk[ty * MAP.W + tx]) continue;
      let i0;
      if (dg) i0 = TEMA_CAPIM[MAP.theme];
      else {
        const p = floorAt(MAP, tx, ty);
        if (!p || !(p.id in GRAMAS) || (MAP.es && MAP.es[ty * 2 * MAP.W * 2 + tx * 2])) continue;
        i0 = [0, 16, 20][GRAMAS[p.id]];
      }
      const X = (tx + 0.15 + sorte(tx, ty, 91) * 0.7) * T,
        Y = (ty + 0.35 + sorte(tx, ty, 92) * 0.6) * T,
        d = Math.max(Math.abs(X - hx - 16), Math.abs(Y - hy - 16) * 1.25),
        k = clamp((R - d) / (1.6 * T), 0, 1) * 0.95;
      if (k < 0.1) continue;
      let s = Math.sin(now / 520 + X * 0.03 + Y * 0.02) * 0.14 * rajada(X),
        alt = 1;
      for (const g of perto) {
        const dx = X - g.x,
          dy = (Y - g.y) * 1.4,
          l = Math.hypot(dx, dy);
        if (l < 24) {
          const e = 1 - l / 24;
          s -= (dx >= 0 ? 1 : -1) * e * 1.1; // deita para fora de quem passa
          alt = Math.min(alt, 1 - e * 0.45);
        }
      }
      const i = i0 + Math.floor(sorte(tx, ty, 93) * (i0 ? 4 : 16) * 0.999);
      if (pronto) {
        const q9 = M.a,
          kq = Math.round(k * 10) / 10,
          aq = Math.round(alt * 10) / 10,
          n = Math.round((s * kq * 21 * q9) / 2) * 2,
          s9 = n / (21 * q9),
          px = Math.ceil(15 * q9) + Math.abs(n) + 1,
          py = Math.ceil(21 * q9) + 1,
          im = colaFeita('t' + i + '|' + kq + '|' + aq + '|' + n, px * 2, py + Math.ceil(4 * q9), g => {
            g.setTransform(q9 * kq, 0, q9 * s9, q9 * kq * aq, px, py);
            g.drawImage(A.tufos, i * 28 * q, 0, 28 * q, 24 * q, -14, -21, 28, 24);
          });
        c.drawImage(im, Math.round(X * q9 + M.e) - px, Math.round(Y * q9 + M.f) - py);
        continue;
      }
      c.setTransform(M.a * k, 0, M.a * s * k, M.d * k * alt, X * M.a + M.e, Y * M.d + M.f);
      c.drawImage(A.tufos, i * 28 * q, 0, 28 * q, 24 * q, -14, -21, 28, 24);
    }
  c.setTransform(M.a, M.b, M.c, M.d, M.e, M.f);
  c.imageSmoothingEnabled = liso;
}

/* ---------- sol ---------- */
/* direção e força da sombra: comprida para o lado de manhã e à tarde, curta ao meio-dia. Muda em passos */
const SOL = { p: null, kx: 0, ky: 0, f: 0 };
function sol() {
  const h = gameHour();
  if (!aoAr() || h < 5.6 || h > 18.4) return null;
  const p = Math.round(h * 4);
  if (SOL.p !== p) {
    const t = (p / 4 - 12) / 6.4;
    SOL.p = p;
    SOL.kx = t * 1.35;
    SOL.ky = 0.2 + Math.abs(t) * 0.16;
    SOL.f = clamp((1 - Math.abs(t)) * 5, 0, 1);
  }
  return SOL;
}
const nublado = () => (WX.type === 'rain' ? 0.25 : WX.type === 'snow' ? 0.6 : 1);
/* sombra dos objetos, em blocos de meia resolução. Só é refeita quando o sol anda um passo, um bloco por quadro */
const SB = { M: null, B: new Map(), n: 0 },
  LADO = 512;
function blocoSombra(M, cx, cy, S, velho) {
  const k = 0.5,
    c = velho || document.createElement('canvas'),
    g = c.getContext('2d'),
    x0 = cx * LADO,
    y0 = cy * LADO,
    L = [];
  if (!velho) c.width = c.height = LADO * k;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, c.width, c.height);
  objsVis(M, x0 - 460, y0 - 8, x0 + LADO + 460, y0 + LADO + 200, L);
  let tem = 0;
  g.imageSmoothingEnabled = true;
  for (const { o, b } of L) {
    if (!o || !b) continue; // neve no telhado, luz da festa e portal de quest são desenhos avulsos, sem objeto
    if (chaoObj(o.s) || b.h < 34 || /^(portal|web|d:web|x:veio|x:ponte|x:luz)/.test(o.s)) continue;
    const im = objCanvas(o);
    if (!im || im.width < 2) continue;
    const p = b.foot - 3;
    g.setTransform(k, 0, -S.kx * k, S.ky * k, (S.kx * p - x0) * k, (p * (1 - S.ky) - y0) * k);
    g.drawImage(im, b.x, b.y, b.w, b.h);
    tem++;
  }
  if (tem) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#0a1020';
    g.fillRect(0, 0, c.width, c.height);
  }
  c._p = S.p;
  c._n = M.objs.length;
  c._tem = tem;
  c._t = now;
  c._v = (c._v | 0) + 1;
  return c;
}
/* blocos de sombra que aparecem na tela, já em dia (um refeito por quadro). null = sem sol */
function sombrasProntas() {
  const S = sol();
  if (!S || !forca() || S.f * nublado() < 0.05) return null;
  if (SB.M !== MAP) {
    for (const q of SB.B.values()) q.width = q.height = 0;
    SB.B.clear();
    SB.M = MAP;
  }
  const x0 = Math.max(0, Math.floor(camX / LADO)),
    y0 = Math.max(0, Math.floor(camY / LADO)),
    x1 = Math.min(Math.ceil((MAP.W * T) / LADO) - 1, Math.floor((camX + vw) / LADO)),
    y1 = Math.min(Math.ceil((MAP.H * T) / LADO) - 1, Math.floor((camY + vh) / LADO)),
    L = [];
  let feitos = 0;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const k = x + ',' + y;
      let b = SB.B.get(k);
      /* a folha HD de uma peça pode chegar depois: o bloco novo é conferido de novo passados 4 s */
      const velho = b && (b._p !== S.p || b._n !== MAP.objs.length || (!b._dois && now - b._t > 4000));
      if ((!b || velho) && feitos < 1) {
        const dois = b && b._p === S.p;
        b = blocoSombra(MAP, x, y, S, b);
        b._dois = dois || b._dois;
        SB.B.set(k, b);
        feitos++;
      }
      if (b && b._tem) L.push([b, x, y]);
    }
  if (SB.B.size > 40)
    for (const [k, b] of SB.B) {
      const [x, y] = k.split(',').map(Number);
      if (x < x0 - 2 || x > x1 + 2 || y < y0 - 2 || y > y1 + 2) {
        b.width = b.height = 0;
        SB.B.delete(k);
      }
    }
  return { L, a: Math.round(0.38 * S.f * nublado() * 50) / 50 };
}
function sombrasDoSol(c, Q = sombrasProntas()) {
  if (!Q || !Q.L.length) return;
  const liso = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = true;
  c.globalAlpha = Q.a;
  for (const [b, x, y] of Q.L) c.drawImage(b, x * LADO, y * LADO, LADO, LADO);
  c.globalAlpha = 1;
  c.imageSmoothingEnabled = liso;
}
/* herói, moradores e monstros: a mesma sombra deitada, numa mancha macia */
function sombraDeGente(c, V) {
  const S = sol();
  if (!S || !forca()) return;
  const f = 0.62 * S.f * nublado() * clamp(Math.abs(S.kx) * 1.8, 0.15, 1);
  if (f < 0.05) return;
  const im = sombraTex(),
    M = c.getTransform();
  c.globalAlpha = f;
  for (const v of V) {
    const k = v.k || 1;
    c.setTransform(M.a, 0, -S.kx * M.a, S.ky * M.d, S.kx * v.pe * M.a + M.e, v.pe * (1 - S.ky) * M.d + M.f);
    c.drawImage(im, v.x - 13 * k, v.pe - 50 * k, 26 * k, 54 * k);
  }
  c.setTransform(M.a, M.b, M.c, M.d, M.e, M.f);
  c.globalAlpha = 1;
}

/* ---------- raios de luz ---------- */
const raioTex = () =>
  pronta('raio', 64, 256, g => {
    const h = g.createLinearGradient(0, 0, 64, 0);
    h.addColorStop(0, 'rgba(255,255,255,0)');
    h.addColorStop(0.35, 'rgba(255,255,255,.85)');
    h.addColorStop(0.6, 'rgba(255,255,255,1)');
    h.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = h;
    g.fillRect(0, 0, 64, 256);
    const v = g.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, 'rgba(0,0,0,.2)');
    v.addColorStop(0.25, 'rgba(0,0,0,1)');
    v.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = v;
    g.fillRect(0, 0, 64, 256);
  });
const LUZ_RAIO = { lava: '#ffb070', gelo: '#cfeaff', cripta: '#c8c4ff', abismo: '#c9a8ff', cristal: '#d0c8ff' };
const raioCor = cor =>
  pronta('raio' + cor, 64, 256, g => {
    g.drawImage(raioTex(), 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = cor;
    g.fillRect(0, 0, 64, 256);
  });
/* o raio já inclinado e no tamanho da tela: colar sem girar nem esticar custa uma fração */
const RAIO9 = new Map();
function raioFeito(cor, l, h, k) {
  l = Math.round(l / 8) * 8;
  h = Math.round(h / 24) * 24;
  const ch = cor + l + '|' + h + '|' + k;
  let q = RAIO9.get(ch);
  if (q) return q;
  if (RAIO9.size > 30) RAIO9.clear();
  q = document.createElement('canvas');
  q.width = Math.ceil((l * 1.3 + h * 0.42) * k);
  q.height = Math.ceil(h * k);
  const g = q.getContext('2d'),
    im = raioCor(cor);
  g.setTransform(k, 0, 0.42 * k, k, (l / 2) * k, 0);
  g.drawImage(im, -l / 2, 0, l, h);
  g.globalCompositeOperation = 'lighter';
  g.drawImage(im, l * 0.35, 0, l * 0.4, h * 0.85);
  q._l = l;
  RAIO9.set(ch, q);
  return q;
}
function frestas(M) {
  if (M._fre) return M._fre;
  const L = [];
  for (let y = 2; y < M.H - 3; y++)
    for (let x = 2; x < M.W - 2; x++) {
      if (!M.op || !M.op[(y - 1) * M.W + x] || M.op[y * M.W + x] || M.op[(y + 1) * M.W + x]) continue;
      if (sorte(x, y, 95) < 0.1 && !L.some(q => Math.abs(q.x / T - x) + Math.abs(q.y / T - y) < 9))
        L.push({ x: x * T + 16, y: (y - 1) * T, l: 26 + sorte(x, y, 96) * 26, h: 150 + sorte(x, y, 97) * 70 });
    }
  return (M._fre = L);
}
function raios(c, list) {
  const f = forca();
  if (!f || MAP.inside) return;
  let L,
    a = 0.2,
    cor = '#ffeecb';
  if (MAP.kind === 'dungeon') {
    const q = raioDoLugar(MAP);
    if (q) {
      /* quest, raide e Torre: raios com a cor do lugar */
      [cor, a] = q;
      L = feixesDe(MAP);
    } else {
      if (!MAP.d || MAP.torre || MAP.raide) return;
      L = frestas(MAP);
      cor = LUZ_RAIO[MAP.theme] || cor;
    }
  } else {
    const h = gameHour();
    if (!aoAr() || WX.type !== 'clear') return;
    if (h < 5 || h > 19.5) {
      /* noite de céu limpo: luar */
      a = 0.13 * clamp(h < 5 ? 5 - h : (h - 19.5) * 2, 0, 1);
      cor = '#b6caff';
    } else if (h < 6.5 || h > 17.8) return;
    else a = 0.2 * clamp(Math.min(h - 6.5, 17.8 - h), 0, 1);
    L = [];
    for (const { o, b } of list)
      if (o && o._pl && b.h > 88 && sorte(b.cx | 0, b.foot | 0, 98) < 0.24)
        L.push({ x: b.cx + b.w * 0.36, y: b.y + b.h * 0.1, l: 30, h: b.h * 1.05 });
  }
  const liso = c.imageSmoothingEnabled,
    m9 = c.getTransform(),
    k9 = Math.round(m9.a * 100) / 100;
  let n = 0;
  c.globalCompositeOperation = 'lighter';
  c.imageSmoothingEnabled = true;
  for (const r of L) {
    if (r.x < camX - 120 || r.x > camX + vw + 40 || r.y + r.h < camY || r.y > camY + vh) continue;
    if (++n > (f === 2 ? (CELULAR ? (r.pe ? 2 : 4) : r.pe ? 5 : 8) : CELULAR && r.pe ? 1 : 2)) break;
    const im = raioFeito(cor, r.l, r.h, k9);
    c.globalAlpha = a * (0.78 + 0.22 * Math.sin(now / 1900 + r.x));
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(im, Math.round((r.x - im._l / 2) * m9.a + m9.e), Math.round(r.y * m9.d + m9.f));
    c.setTransform(m9.a, m9.b, m9.c, m9.d, m9.e, m9.f);
    c.save();
    c.transform(1, 0, 0.42, 1, r.x - r.y * 0.42, 0);
    /* poeira parada no feixe */
    c.fillStyle = cor;
    for (let i = 0; i < 7; i++) {
      const v = sorte(r.x | 0, i, 99),
        w = (v + now / (9000 + v * 7000)) % 1;
      c.globalAlpha = Math.min(1, a * 3.6) * Math.sin(w * 3.14);
      c.fillRect(
        (sorte(r.y | 0, i, 100) - 0.5) * r.l * 0.9 + Math.sin(now / 1300 + i * 2) * 4,
        r.y + w * r.h * 0.9,
        1.3,
        1.3,
      );
    }
    c.restore();
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingEnabled = liso;
}

/* ---------- tempestade ---------- */
/* parte das chuvas vira tempestade. Sai do relógio do servidor: é a mesma para todo mundo */
const TEMP = { k: '', v: false, som: 0 };
function tempestade() {
  if (WX.type !== 'rain' || !MAP) return false;
  const k = MAP.id + '|' + Math.floor(RELOGIO.agora() / 300000);
  if (TEMP.k !== k) {
    TEMP.k = k;
    TEMP.v = sorteio('tempestade', k) < 0.45;
  }
  return TEMP.v;
}
const CALMO = matchMedia('(prefers-reduced-motion: reduce)');
/* clarão suave, no máximo um a cada 11 s; o trovão vem depois */
function relampago(c) {
  if (!tempestade() || !aoAr()) return;
  const t = RELOGIO.agora(),
    q = Math.floor(t / 11000),
    s = sorteio('raio', q);
  if (s > 0.6) return;
  const em = t - q * 11000 - s * 9000,
    longe = 500 + sorteio('longe', q) * 1900;
  if (em > longe && em < longe + 600 && TEMP.som !== q) {
    TEMP.som = q;
    trovao(1 - longe / 3600);
  }
  if (em < 0 || em > 620 || CALMO.matches) return;
  const a = em < 90 ? em / 90 : em < 200 ? 0.45 : em < 260 ? 0.8 : 1 - (em - 260) / 360;
  avisaClarao(Math.max(0, a));
  c.fillStyle = `rgba(206,222,255,${(0.24 * Math.max(0, a)).toFixed(3)})`;
  c.fillRect(camX - 2, camY - 2, vw + 4, vh + 4);
}

/* ---------- bichos ---------- */
const asaTex = cor =>
  pronta('asa' + cor, 16, 12, g => {
    g.fillStyle = cor;
    g.beginPath();
    g.ellipse(5, 4, 4.4, 3.4, 0.5, 0, 7);
    g.ellipse(5.5, 8.6, 3, 2.4, -0.4, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)';
    g.fillRect(3, 3, 2, 2);
  });
const BORB = ['#ffb347', '#7ec8ff', '#ff8fb8', '#fff2a0', '#b59bff'],
  FUGA = new Map(),
  RATOS = [];
/* pássaro de lado: 0 parado, 1 bicando, 2 e 3 voando */
const passaro = (q, cor) =>
  pronta('ave' + q + cor, 32, 24, g => {
    g.scale(2, 2);
    g.fillStyle = cor;
    g.beginPath();
    if (q < 2) {
      g.ellipse(7, 7.4, 3.6, 2.3, q ? 0.35 : -0.15, 0, 7);
      g.ellipse(q ? 11 : 10.4, q ? 9 : 5, 1.8, 1.7, 0, 0, 7);
      g.moveTo(4, 7);
      g.lineTo(0.6, q ? 4.6 : 7);
      g.lineTo(4, 8.4);
    } else {
      g.ellipse(8, 7, 3.6, 1.7, 0, 0, 7);
      g.moveTo(5.4, 6.6);
      g.lineTo(q === 2 ? 4 : 5, q === 2 ? 0.6 : 11.4);
      g.lineTo(10, 7);
    }
    g.fill();
    if (q < 2) {
      g.fillStyle = '#e8a23a';
      g.fillRect(q ? 12.4 : 12, q ? 9.6 : 5, 1.6, 0.8);
      g.fillRect(6, 9.6, 0.6, 1.8);
      g.fillRect(8, 9.6, 0.6, 1.8);
    }
  });
function bichos(c) {
  const f = forca();
  if (!f || !P) return;
  const [hx, hy] = pos(P);
  if (MAP.kind === 'dungeon') return ratos(c, hx + 16, hy + 26);
  if (!aoAr() || MAP.id === 'casa') return;
  const h = gameHour(),
    dia = h > 6.5 && h < 17.5,
    noite = amb[3] > 0.22,
    frio = epoca() === 'inverno', // na neve não há borboleta nem vaga-lume
    C = 9 * T,
    max = f === 2 ? 14 : 5;
  let n = 0;
  if (WX.type !== 'clear') return;
  for (let j = Math.floor(camY / C); j <= (camY + vh) / C && n < max; j++)
    for (let i = Math.floor(camX / C); i <= (camX + vw) / C && n < max; i++) {
      const s = sorte(i, j, 110),
        X = (i + 0.2 + sorte(i, j, 111) * 0.6) * C,
        Y = (j + 0.2 + sorte(i, j, 112) * 0.6) * C,
        tx = Math.floor(X / T),
        ty = Math.floor(Y / T);
      if (tx < 1 || ty < 1 || tx >= MAP.W - 1 || ty >= MAP.H - 1 || MAP.blk[ty * MAP.W + tx]) continue;
      const p = floorAt(MAP, tx, ty);
      if (!p || p.agua || p.blk) continue;
      const mato = p.id in GRAMAS;
      if (dia && mato && !frio && s < 0.34) {
        const t = now / 1000 + s * 90,
          x = X + Math.sin(t * 0.7) * 44 + Math.sin(t * 1.9) * 12,
          y = Y + Math.cos(t * 0.53) * 26 + Math.sin(t * 3.1) * 5 - 18,
          asa = 0.25 + 0.75 * Math.abs(Math.sin(t * 9)),
          im = asaTex(BORB[((s * 997) % BORB.length) | 0]);
        for (const l of [-1, 1]) {
          c.save();
          c.translate(x, y);
          c.scale(l * asa * 0.75, 0.75);
          c.drawImage(im, -8.6, -6);
          c.restore();
        }
        c.fillStyle = '#3a2a22';
        c.fillRect(x - 0.6, y - 3, 1.2, 5.5);
        n++;
      } else if (dia && s > 0.76) {
        const k = MAP.id + i + ',' + j,
          t0 = FUGA.get(k) || 0,
          voa = now - t0;
        if (Math.hypot(hx + 16 - X, hy + 24 - Y) < 74 && voa > 26000) FUGA.set(k, now);
        if (t0 && voa > 1900 && voa < 26000) continue;
        const cor = s > 0.88 ? '#4a4652' : '#8a6a4a',
          lado = hx + 16 < X ? 1 : -1;
        for (let b = 0; b < 3; b++) {
          const v = sorte(i * 7 + b, j, 113),
            bx = X + (v - 0.5) * 46,
            by = Y + (sorte(i, j * 5 + b, 114) - 0.5) * 20;
          let q = Math.sin(now / 420 + v * 40) > 0.35 ? 1 : 0,
            x = bx,
            y = by;
          if (t0 && voa < 1900) {
            const w = Math.max(0, voa - b * 90) / 1000;
            x += lado * w * w * 95 + lado * w * 40;
            y -= w * 92 + w * w * 30;
            q = w > 0 ? 2 + ((now / 70 + b) & 1) : 0;
            c.globalAlpha = clamp(1.9 - w * 1.05, 0, 1);
          } else {
            c.fillStyle = 'rgba(0,0,0,.25)';
            c.fillRect(x - 4, y + 5, 8, 1.4);
          }
          c.save();
          c.translate(x, y);
          c.scale((t0 && voa < 1900 ? lado : v > 0.5 ? 1 : -1) * 0.62, 0.62);
          c.drawImage(passaro(q, cor), -16, -12);
          c.restore();
          c.globalAlpha = 1;
        }
        n++;
      }
      if (noite && mato && !frio && sorte(i, j, 115) < 0.7) {
        const M = c.getTransform();
        c.globalCompositeOperation = 'lighter';
        c.setTransform(1, 0, 0, 1, 0, 0);
        for (let b = 0; b < 3; b++) {
          const v = sorte(i + b * 3, j, 116),
            t = now / 1000 + v * 60,
            br = Math.max(0, Math.sin(t * 1.4));
          if (br < 0.05) continue;
          carimba(
            c,
            M,
            [190, 255, 120],
            X + Math.sin(t * 0.4 + b) * 60 + (v - 0.5) * 80,
            Y + Math.cos(t * 0.33 + b * 2) * 36,
            7,
            1,
            br * 0.75,
          );
        }
        c.setTransform(M.a, M.b, M.c, M.d, M.e, M.f);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        n++;
      }
    }
  if (FUGA.size > 60) FUGA.clear();
}
/* ratinho de enfeite: sai de um canto e foge do herói. Não é monstro: não dá alvo nem prêmio */
const COM_RATO = { esgoto: 1, cripta: 1, caverna: 1, mina: 1, floresta: 1, pantano: 1 };
let RATO_T = 0;
function ratos(c, hx, hy) {
  if (!COM_RATO[MAP.theme] || MAP.raide) {
    RATOS.length = 0;
    return;
  }
  const livre = (x, y) => {
    const i = Math.floor(y / T) * MAP.W + Math.floor(x / T);
    return !MAP.blk[i] && !(MAP.op && MAP.op[i]);
  };
  if (now > RATO_T) {
    RATO_T = now + rnd(3500, 9000);
    if (RATOS.length < 2) {
      const a = rnd(0, 6.28),
        x = hx + Math.cos(a) * 130,
        y = hy + Math.sin(a) * 96;
      if (x > T && y > T && x < (MAP.W - 1) * T && y < (MAP.H - 1) * T && livre(x, y))
        RATOS.push({ M: MAP, x, y, a: a + rnd(-0.5, 0.5), t0: now, ult: now });
    }
  }
  for (let i = RATOS.length - 1; i >= 0; i--) {
    const r = RATOS[i],
      dt = Math.min(50, now - r.ult) / 1000,
      vida = (now - r.t0) / 3600;
    r.ult = now;
    if (vida > 1 || r.M !== MAP) {
      RATOS.splice(i, 1);
      continue;
    }
    const anda = Math.sin(now / 260 + r.t0) > -0.35,
      v = anda ? 95 : 0,
      nx = r.x + Math.cos(r.a) * v * dt,
      ny = r.y + Math.sin(r.a) * v * 0.8 * dt;
    if (livre(nx, ny)) {
      r.x = nx;
      r.y = ny;
    } else r.a += 1.9 + Math.random();
    const l = Math.cos(r.a) < 0 ? -1 : 1;
    c.save();
    c.globalAlpha = Math.min(1, (1 - vida) * 5, vida * 12);
    c.translate(r.x, r.y);
    c.scale(l, 1);
    c.drawImage(
      pronta('rato', 40, 20, g => {
        g.scale(2, 2);
        g.strokeStyle = '#8a6a62';
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(5, 7);
        g.quadraticCurveTo(1, 8, 0.6, 4);
        g.stroke();
        g.fillStyle = 'rgba(0,0,0,.3)';
        g.fillRect(4, 8.4, 11, 1.2);
        g.fillStyle = '#4a403c';
        g.beginPath();
        g.ellipse(9, 6.4, 4.6, 2.5, 0, 0, 7);
        g.ellipse(14, 6.6, 2.4, 1.7, 0.1, 0, 7);
        g.ellipse(12.6, 4.4, 1.2, 1.2, 0, 0, 7);
        g.fill();
        g.fillStyle = '#e8b0a8';
        g.fillRect(16, 6.4, 0.9, 0.9);
      }),
      -10,
      -8 + (anda ? Math.abs(Math.sin(now / 50)) * -1 : 0),
      20,
      10,
    );
    c.restore();
  }
}

/* ---------- marcas da luta ---------- */
const MARCAS = [];
const marcaTex = tipo =>
  pronta('mk' + tipo, 256, 256, g => {
    const S = i => sorte(i, tipo.length * 7, 120),
      grad = (c0, c1, r) => {
        const q = g.createRadialGradient(128, 128, 6, 128, 128, r);
        q.addColorStop(0, c0);
        q.addColorStop(0.55, c1);
        q.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, 256, 256);
      },
      racha = (cor, w, n) => {
        g.strokeStyle = cor;
        g.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          let a = (i / n) * 6.28 + S(i) * 0.7,
            x = 128,
            y = 128;
          g.beginPath();
          g.moveTo(x, y);
          for (let j = 0; j < 5; j++) {
            a += (S(i * 9 + j) - 0.5) * 1.1;
            const l = 13 + S(i * 5 + j) * 11;
            x += Math.cos(a) * l;
            y += Math.sin(a) * l;
            g.lineTo(x, y);
          }
          g.lineWidth = w * (0.6 + S(i + 50) * 0.7);
          g.stroke();
        }
      };
    if (tipo === 'fogo') {
      grad('rgba(12,7,4,.8)', 'rgba(26,14,8,.46)', 118);
      racha('rgba(0,0,0,.5)', 2.6, 8);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(${200 + S(i) * 55},${70 + S(i + 30) * 60},20,.5)`;
        const a = S(i + 60) * 6.28,
          r = 14 + S(i + 90) * 66;
        g.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2.4, 2.4);
      }
    } else if (tipo === 'gelo') {
      grad('rgba(206,238,255,.62)', 'rgba(150,206,240,.34)', 118);
      racha('rgba(240,252,255,.75)', 2, 10);
    } else if (tipo === 'veneno') {
      grad('rgba(40,74,20,.66)', 'rgba(60,110,30,.34)', 112);
      g.fillStyle = 'rgba(150,220,80,.3)';
      for (let i = 0; i < 12; i++) {
        const a = S(i) * 6.28,
          r = S(i + 20) * 70;
        g.beginPath();
        g.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3 + S(i + 40) * 7, 3 + S(i + 40) * 6, 0, 0, 7);
        g.fill();
      }
    } else {
      grad('rgba(10,8,14,.5)', 'rgba(14,12,18,.22)', 104);
      racha('rgba(8,6,10,.72)', 4.2, 9);
      racha('rgba(255,255,255,.12)', 1, 9);
    }
  });
const TIPO_MARCA = {
  fogo: 'fogo',
  furia: 'fogo',
  vinganca: 'fogo',
  draconico: 'fogo',
  gelo: 'gelo',
  lua: 'gelo',
  praga: 'veneno',
};
const VIDA_MARCA = 45000;
/* golpe forte deixa o chão marcado por 45 s. Some aos poucos, e as mais velhas saem primeiro */
function marcaDeLuta(x, y, spec, r) {
  if (!forca()) return;
  MARCAS.push({ M: MAP, x, y, r: clamp(r, 40, 120), tipo: TIPO_MARCA[spec] || 'racha', t0: now + 650 });
  if (MARCAS.length > (CELULAR ? 8 : 14)) MARCAS.shift();
}
function marcas(c) {
  if (!MARCAS.length) return;
  const liso = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = true;
  for (let i = MARCAS.length - 1; i >= 0; i--) {
    const m = MARCAS[i],
      t = now - m.t0;
    if (m.M !== MAP || t > VIDA_MARCA) {
      MARCAS.splice(i, 1);
      continue;
    }
    if (t < 0 || m.x < camX - m.r || m.x > camX + vw + m.r || m.y < camY - m.r || m.y > camY + vh + m.r) continue;
    c.globalAlpha = Math.min(1, t / 250, (VIDA_MARCA - t) / 12000) * 0.85;
    c.drawImage(marcaTex(m.tipo), m.x - m.r, m.y - m.r * 0.56, m.r * 2, m.r * 1.12);
  }
  c.globalAlpha = 1;
  c.imageSmoothingEnabled = liso;
}

/* ---------- água, lodo e lava ---------- */
/* desenho das ondas: linhas claras que emendam nas quatro bordas */
const ondaTex = tipo =>
  pronta('onda' + tipo, 256, 256, g => {
    const cor = { agua: '#dff6ff', lava: '#ffd27a', lodo: '#d8ff9a' }[tipo];
    g.strokeStyle = cor;
    g.lineCap = 'round';
    const n = tipo === 'agua' ? 30 : 18;
    for (let i = 0; i < n; i++) {
      const x = sorte(i, 1, 130) * 256,
        y = sorte(i, 2, 130) * 256,
        l = 18 + sorte(i, 3, 130) * 40,
        h = 2 + sorte(i, 4, 130) * 5;
      g.globalAlpha = 0.35 + sorte(i, 5, 130) * 0.6;
      g.lineWidth = tipo === 'agua' ? 1.4 : 2.4;
      for (const dx of [-256, 0, 256])
        for (const dy of [-256, 0, 256]) {
          g.beginPath();
          g.moveTo(x + dx - l / 2, y + dy);
          g.quadraticCurveTo(x + dx - l / 4, y + dy - h, x + dx, y + dy);
          g.quadraticCurveTo(x + dx + l / 4, y + dy + h, x + dx + l / 2, y + dy);
          g.stroke();
        }
    }
  });
/* contorno da água por bloco: juntar os quadros numa forma só deixa pintar tudo de uma vez */
function blocosDeAgua(M) {
  if (M._agB && M._agN === M.water && M._agL === M.liquid.length + M.water.length) return M._agB;
  M._agN = M.water;
  M._agL = M.liquid.length + M.water.length;
  const S = new Set(),
    B = new Map(),
    N = 16;
  for (const [x, y] of M.kind === 'dungeon' ? M.liquid : M.water) S.add(x + y * M.W);
  for (const i of S) {
    const x = i % M.W,
      y = (i / M.W) | 0,
      k = ((x / N) | 0) + ',' + ((y / N) | 0);
    let b = B.get(k);
    if (!b)
      B.set(
        k,
        (b = {
          x0: ((x / N) | 0) * N * T,
          y0: ((y / N) | 0) * N * T,
          p: new Path2D(),
          m: new Path2D(),
          f: [],
          n: 0,
        }),
      );
    b.p.rect(x * T, y * T, T, T);
    b.n++;
    b.i = i;
    /* margens: em cima e dos lados */
    const terra = (a, z) => a >= 0 && z >= 0 && a < M.W && z < M.H && !S.has(a + z * M.W);
    const linha = new Path2D();
    if (terra(x, y - 1)) {
      linha.moveTo(x * T, y * T + 5);
      linha.quadraticCurveTo(x * T + 8, y * T + 8, x * T + 16, y * T + 5);
      linha.quadraticCurveTo(x * T + 24, y * T + 2, x * T + 32, y * T + 5);
    }
    for (const [d, X] of [
      [-1, x * T + 4],
      [1, x * T + 28],
    ])
      if (terra(x + d, y)) {
        linha.moveTo(X, y * T);
        linha.quadraticCurveTo(X + 3, y * T + 8, X, y * T + 16);
        linha.quadraticCurveTo(X - 3, y * T + 24, X, y * T + 32);
      }
    b.m.addPath(linha);
    /* água da pintura antiga ou de mapa sem beira em curva: fica com a própria linha */
    if (!curvo(M) || !floorAt(M, x, y)) (b.so || (b.so = new Path2D())).addPath(linha);
    /* folha descendo o rio: só onde há um trecho livre à frente */
    if (M.kind === 'city' && sorte(x, y, 140) < 0.02) {
      let l = 0;
      while (l < 9 && S.has(x + l + y * M.W)) l++;
      if (l > 4) b.f.push([x * T, y * T + 10 + sorte(x, y, 141) * 12, (l - 0.6) * T, sorte(x, y, 142), i]);
    }
  }
  return (M._agB = [...B.values()]);
}
const PADRAO = {};
function correnteza(c) {
  const f = forca();
  if (!f || MAP.inside || !(MAP.liquid.length || MAP.water.length)) return;
  const tipo =
    MAP.kind !== 'dungeon'
      ? 'agua'
      : MAP.theme === 'lava'
        ? 'lava'
        : MAP.theme === 'esgoto' || MAP.theme === 'pantano'
          ? 'lodo'
          : 'agua';
  let P1 = PADRAO[tipo];
  if (!P1) P1 = PADRAO[tipo] = c.createPattern(ondaTex(tipo), 'repeat');
  const v = tipo === 'agua' ? 1 : tipo === 'lava' ? 0.35 : 0.28,
    alfa = tipo === 'agua' ? 0.2 : tipo === 'lava' ? 0.3 : 0.17,
    t = now / 1000;
  for (const b of blocosDeAgua(MAP)) {
    if (b.x0 > camX + vw || b.x0 + 16 * T < camX || b.y0 > camY + vh || b.y0 + 16 * T < camY) continue;
    c.globalCompositeOperation = 'lighter';
    P1.setTransform(new DOMMatrix([1, 0, 0, 1, (t * 20 * v) % 256, (t * 7 * v) % 256]));
    c.fillStyle = P1;
    c.globalAlpha = alfa;
    c.fill(b.p);
    /* no rio as linhas da corrente fazem o papel da segunda camada de ondas */
    if (f === 2 && !CELULAR && !noRio(b.i)) {
      P1.setTransform(new DOMMatrix([1.35, 0, 0, 1.35, (t * 11 * v + 90) % 345.6, (-t * 5 * v + 700) % 345.6]));
      c.globalAlpha = alfa * 0.7;
      c.fill(b.p);
    }
    c.globalCompositeOperation = 'source-over';
    if (tipo === 'lava') continue;
    const curva = MAP._rio && MAP._rio.margem, // a beira em curva tem a própria espuma (rio.js)
      margem = curva ? b.so : b.m;
    c.strokeStyle = tipo === 'agua' ? '#eefaff' : '#cfe8a0';
    c.lineWidth = 1.8;
    for (let i = margem ? 0 : 2; i < 2; i++) {
      const w = Math.sin(t * 1.5 + i * 3.14);
      c.globalAlpha = (tipo === 'agua' ? 0.34 : 0.16) * (0.55 + 0.45 * w);
      c.save();
      c.translate(w * 1.4, i * 3.2 + w * 1.3);
      c.stroke(margem);
      c.restore();
    }
    for (const [x, y, l, s, i] of b.f) {
      if (noRio(i)) continue; // no rio as folhas seguem a corrente (rio.js)
      const w = (s + t / (l / 15)) % 1,
        X = x + w * l,
        Y = y + Math.sin(t * 1.2 + s * 9) * 2;
      c.save();
      c.globalAlpha = Math.min(1, w * 6, (1 - w) * 6) * 0.95;
      c.translate(X, Y);
      c.rotate(Math.sin(t * 0.8 + s * 20) * 0.8);
      c.fillStyle = s > 0.5 ? '#c98a3a' : '#7f9a3a';
      c.beginPath();
      c.ellipse(0, 0, 4, 1.8, 0, 0, 7);
      c.fill();
      c.restore();
    }
  }
  c.globalAlpha = 1;
  rio(c);
  if (tipo === 'lava') calor(c);
}
/* lava: faíscas que sobem e o ar tremendo logo acima */
function calor(c) {
  let n = 0;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = '#ff9a4a';
  c.lineWidth = 5;
  c.lineCap = 'round';
  for (const [x, y] of MAP.liquid) {
    const X = x * T,
      Y = y * T;
    if (X < camX - T || X > camX + vw || Y < camY - T || Y > camY + vh + 40) continue;
    if (Math.random() < 0.004)
      part({
        x: X + rnd(4, 28),
        y: Y + rnd(4, 24),
        vx: rnd(-14, 14),
        vy: rnd(-95, -45),
        life: rnd(700, 1300),
        s0: 2.6,
        s1: 0.4,
        col: '#ffb24a',
        shape: 'spark',
        drag: 0.985,
      });
    if ((x + y) % 3 || ++n > (CELULAR ? 6 : 16)) continue;
    const t = now / 640 + x * 1.7,
      s = (now / 2400 + sorte(x, y, 150)) % 1;
    c.globalAlpha = 0.075 * Math.sin(s * 3.14);
    c.beginPath();
    c.moveTo(X + 16 + Math.sin(t) * 5, Y + 14 - s * 26);
    c.quadraticCurveTo(X + 16 + Math.sin(t + 1.4) * 9, Y - 2 - s * 26, X + 16 + Math.sin(t + 2.8) * 6, Y - 20 - s * 26);
    c.stroke();
  }
  c.restore();
}

/* ---------- item raro e arma refinada ---------- */
const FEIXES = [];
const feixeTex = cor =>
  pronta('feixe' + cor, 32, 128, g => {
    const h = g.createLinearGradient(0, 0, 32, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)');
    h.addColorStop(0.5, cor);
    h.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = h;
    g.fillRect(0, 0, 32, 128);
    const v = g.createLinearGradient(0, 0, 0, 128);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(0.6, 'rgba(0,0,0,.8)');
    v.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = v;
    g.fillRect(0, 0, 32, 128);
  });
function itemRaro(x, y, cor) {
  FEIXES.push({ M: MAP, x, y, cor, t0: now });
  if (FEIXES.length > 5) FEIXES.shift();
}
function feixes(c) {
  if (!FEIXES.length) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.imageSmoothingEnabled = true;
  for (let i = FEIXES.length - 1; i >= 0; i--) {
    const q = FEIXES[i],
      t = now - q.t0;
    if (q.M !== MAP || t > 8000) {
      FEIXES.splice(i, 1);
      continue;
    }
    const a = Math.min(1, t / 300, (8000 - t) / 1800),
      h = 250 * Math.min(1, t / 420),
      l = 26 + Math.sin(now / 230) * 3,
      n = parseInt(q.cor.slice(1), 16);
    c.globalAlpha = 0.5 * a;
    c.drawImage(feixeTex(q.cor), q.x - l / 2, q.y - h, l, h);
    c.globalAlpha = 0.4 * a;
    c.drawImage(feixeTex('#ffffff'), q.x - 3, q.y - h * 0.8, 6, h * 0.8);
    c.globalAlpha = 0.34 * a;
    c.drawImage(brilhoTex(n >> 16, (n >> 8) & 255, n & 255), q.x - 46, q.y - 20, 92, 40);
    c.fillStyle = q.cor;
    for (let k = 0; k < 6; k++) {
      const w = (now / 1500 + k / 6) % 1;
      c.globalAlpha = a * Math.sin(w * 3.14) * 0.9;
      c.fillRect(q.x + Math.sin(now / 320 + k * 2.1) * 13 - 1, q.y - w * 130, 2, 2);
    }
  }
  c.restore();
}
/* arma com refino 9 ou mais: a luz do golpe fica no ar mais um pouco depois que a arma passa. O golpe em si já tinha o risco dele */
function rastroArma(c, e, x, y) {
  const q = e._ras,
    t = q ? now - q.t : 1e9;
  if (t < 34 || t > 330 || !forca() || e.deadT) return;
  const k = 1 - t / 330,
    X = x + 16 + q.x,
    Y = y + T - 1 + q.y;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = q.cor;
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    c.globalAlpha = k * [0.12, 0.2, 0.34][i];
    c.lineWidth = q.r * [0.42, 0.22, 0.07][i] * k + 0.6;
    c.beginPath();
    c.arc(X, Y, q.r * [0.74, 0.84, 0.94][i], Math.min(q.a, q.b), Math.max(q.a, q.b));
    c.stroke();
  }
  c.restore();
}

/* ---------- chegada na dungeon ---------- */
const CHEGA = { t0: -9e9, dx: 0, dy: 0 };
function chegada(nome, sub) {
  const M = MAP;
  CHEGA.t0 = now;
  CHEGA.dx = CHEGA.dy = 0;
  if (!CALMO.matches && M.start && !M.raide) {
    /* mostra o salão mais perto e volta para o herói */
    const L = (M.spawns || [])
      .map(([x, y]) => [x - M.start[0], y - M.start[1]])
      .filter(([x, y]) => Math.hypot(x, y) > 5)
      .sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
    if (L) {
      CHEGA.dx = clamp(L[0], -9, 9) * T;
      CHEGA.dy = clamp(L[1], -7, 7) * T;
    }
  }
  const v = document.getElementById('chegada');
  if (v) v.remove();
  const el = document.createElement('div');
  el.id = 'chegada';
  const a = document.createElement('b'),
    b = document.createElement('span');
  a.textContent = nome;
  b.textContent = sub || '';
  el.append(a, b);
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  setTimeout(() => el.remove(), 2900);
}
/* quanto a câmera está longe do herói agora */
function camChegada() {
  const t = now - CHEGA.t0;
  if (t > 1700 || t < 0 || !RUN) return null;
  const k = t < 750 ? 1 : 1 - (t - 750) / 950,
    s = k * k * (3 - 2 * k);
  return [CHEGA.dx * s, CHEGA.dy * s];
}

/* ---------- casas ---------- */
/* cada janela tem a sua hora de acender e de apagar; algumas ficam a noite inteira */
function janelaAcesa(j) {
  const h = gameHour(),
    liga = 17.4 + j * 2.3,
    apaga = j < 0.28 ? 30 : 22.6 + j * 3.6,
    H = h < 12 ? h + 24 : h;
  return H >= liga && H < Math.min(apaga, 30);
}
const chamine = () => {
  const h = gameHour();
  return (h > 5 && h < 8) || (h > 11 && h < 13.5) || (h > 17 && h < 22) ? 0.034 : 0.014;
};
const novoQuadro = () => {
  VENTO.n = 0;
};

export {
  balanca,
  balancaPeca,
  bichos,
  camChegada,
  capimVivo,
  chamine,
  chegada,
  correnteza,
  feixes,
  itemRaro,
  janelaAcesa,
  marcaDeLuta,
  marcas,
  novoQuadro,
  raios,
  rastroArma,
  relampago,
  sol,
  sombraDeGente,
  LADO,
  sombrasDoSol,
  sombrasProntas,
  tempestade,
};
