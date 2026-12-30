/* =====================================================================
   ATMOSFERA (v165) — três coisas que valem para o jogo inteiro:
   1. detalhes espalhados por regra no chão (capim, pedrinha, cogumelo,
      cristal miúdo). Pintados uma vez só, junto com o chão: não custam
      nada por quadro e não bloqueiam ninguém;
   2. poças que refletem objetos, heróis e monstros. A água e o gelo também;
   3. luz fraca e colorida que magia, projétil, monstro de fogo e cristal
      jogam no chão em volta.
   Tudo sai do lugar no mapa, e não de sorteio: todo mundo vê igual.
   ===================================================================== */
import { T } from '../../core/util.js';
import { A, now, camX, camY, vw, vh } from '../../core/estado.js';
import { FOTO, FX } from '../efeitos/particulas.js';
import { brilhaEm, brilhoTex, CELULAR } from './carimbos.js';
import { drawObj, objSrc, objBox, chaoObj } from './objetos.js';
import { floorAt } from './chao.js';
import { GFX } from './quadro.js';
import { pos } from '../../jogo/mundo/mapas.js';

/* 2 = tudo; 1 = metade; 0 = só o que já vem pintado */
const forca = () => (GFX.lvl === 'alta' ? 2 : GFX.lvl === 'media' ? 1 : 0);
/* número de 0 a 1 que depende só do lugar */
const sorte = (x, y, s) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s + 11, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = Math.imul(n ^ (n >>> 16), 2246822519);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
};

/* ---------- 1. detalhes ---------- */
const pedrinha = (g, x, y, r, cor) => {
  g.fillStyle = 'rgba(0,0,0,.34)';
  g.beginPath();
  g.ellipse(x + 0.7, y + 0.8, r * 1.1, r * 0.75, 0, 0, 7);
  g.fill();
  g.fillStyle = cor;
  g.beginPath();
  g.ellipse(x, y, r, r * 0.72, 0, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.2)';
  g.beginPath();
  g.ellipse(x - r * 0.3, y - r * 0.28, r * 0.45, r * 0.24, 0, 0, 7);
  g.fill();
};
/* faixa de capins na folha: verde, seco, neve */
const TUFO = { verde: [0, 16], seco: [16, 4], neve: [20, 4] };
function tufo(g, x, y, qual, r, k = 1) {
  if (!A.tufos) return;
  const [i0, n] = TUFO[qual],
    q = A.tufos.width / 672,
    i = i0 + Math.floor(r * n * 0.999);
  g.drawImage(A.tufos, i * 28 * q, 0, 28 * q, 24 * q, x - 14 * k, y - 21 * k, 28 * k, 24 * k);
}
function cogumelo(g, x, y, h, cor) {
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.beginPath();
  g.ellipse(x + 0.6, y, h * 0.5, h * 0.2, 0, 0, 7);
  g.fill();
  g.fillStyle = '#d8ceb4';
  g.fillRect(x - h * 0.12, y - h * 0.65, h * 0.24, h * 0.65);
  g.fillStyle = cor;
  g.beginPath();
  g.ellipse(x, y - h * 0.62, h * 0.48, h * 0.36, 0, Math.PI, 0);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.45)';
  g.fillRect(x - h * 0.2, y - h * 0.86, h * 0.13, h * 0.1);
}
function florzinha(g, x, y, cor) {
  g.fillStyle = cor;
  for (const [a, b] of [
    [-1.3, 0],
    [1.3, 0],
    [0, -1.3],
    [0, 1.3],
  ])
    g.fillRect(x + a - 0.7, y + b - 0.7, 1.4, 1.4);
  g.fillStyle = '#ffe08a';
  g.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
}
function folhaSeca(g, x, y, r, cor) {
  g.save();
  g.translate(x, y);
  g.rotate(r * 6.28);
  g.fillStyle = cor;
  g.beginPath();
  g.ellipse(0, 0, 2.6, 1.2, 0, 0, 7);
  g.fill();
  g.restore();
}
/* tema da dungeon: pedra, capim, cogumelo, cristal miúdo, cor da poça e quanta poça */
const FRIO = [26, 40, 58],
  TEMAS = {
    esgoto: { pedra: ['#6c7a5c', '#4e5a44'], capim: 'verde', cap: 0.25, cogu: '#8fc85a', poca: [30, 52, 26], n: 0.6 },
    floresta: { pedra: ['#7c7a66', '#5c5a48'], capim: 'verde', cap: 1, cogu: '#d8553a', poca: [24, 40, 44], n: 0.42 },
    caverna: { pedra: ['#84715a', '#5e5040'], capim: 'seco', cap: 0.5, cogu: '#c88a4a', poca: [26, 34, 42], n: 0.4 },
    cripta: { pedra: ['#74748a', '#54546a'], capim: 'seco', cap: 0.2, cogu: '#8a7ab8', poca: FRIO, n: 0.45 },
    pantano: { pedra: ['#5e6a4a', '#424c34'], capim: 'verde', cap: 0.9, cogu: '#5ac8d8', poca: [22, 46, 38], n: 0.65 },
    mina: {
      pedra: ['#8a7a66', '#605446'],
      capim: 'seco',
      cap: 0.3,
      cri: ['d:pcry0', 'd:gcry0'],
      poca: [26, 32, 44],
      n: 0.42,
    },
    gelo: { pedra: ['#c4d8ec', '#8aa8c8'], capim: 'neve', cap: 0.6, cri: ['d:bcry0'], poca: [70, 120, 160], n: 0.4 },
    lava: { pedra: ['#5a3c34', '#3a2420'], cap: 0, cri: ['d:rcry0'], n: 0 },
    abismo: {
      pedra: ['#5c5474', '#3c3654'],
      capim: 'seco',
      cap: 0.1,
      cogu: '#a86ad8',
      cri: ['d:pcry0'],
      poca: [30, 24, 58],
      n: 0.42,
    },
    cristal: { pedra: ['#74749a', '#52527a'], cap: 0, cri: ['d:bcry0', 'd:pcry0'], poca: [34, 36, 74], n: 0.45 },
    natal: { pedra: ['#c4d8ec', '#8aa8c8'], capim: 'neve', cap: 0.6, poca: [80, 128, 166], n: 0.35 },
  };
const temaDe = M => TEMAS[M.theme] || TEMAS.caverna;
/* chão inteiro pronto numa tela só: dungeon, Torre, covil, arena de chefe, quest */
function enfeitaDungeon(M) {
  M._atm = 1;
  const K = temaDe(M),
    g = M.ground.getContext('2d'),
    k = M.ground._k || 1,
    { W, H } = M,
    agua = new Set(M.liquid.map(q => q[0] + q[1] * W)),
    chao = (x, y) => x > 0 && y > 0 && x < W && y < H && !(M.op && M.op[y * W + x]) && !agua.has(x + y * W),
    preso = (x, y) => M.blk[y * W + x];
  g.save();
  g.setTransform(k, 0, 0, k, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.imageSmoothingEnabled = true;
  /* lava e cristal: a cor deles encosta no chão em volta */
  g.globalCompositeOperation = 'lighter';
  if (M.glow)
    for (const [x, y] of M.liquid) {
      if (![-1, 1].some(d => chao(x + d, y) || chao(x, y + d)) || (x + y) % 2) continue;
      g.globalAlpha = 0.09;
      g.drawImage(brilhoTex(255, 110, 40), x * T - 36, y * T - 36, 104, 104);
    }
  for (const o of M.objs) {
    const cor = emite(o);
    if (!cor) continue;
    const b = o._b || objBox(o),
      r = 34 + Math.min(70, b.w * 0.7);
    g.globalAlpha = 0.13;
    g.drawImage(brilhoTex(...cor), b.cx - r, b.foot - 8 - r * 0.62, r * 2, r * 1.24);
  }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  const L = [];
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if (!chao(x, y) || preso(x, y)) continue;
      const beira = !chao(x, y - 1) || !chao(x - 1, y) || !chao(x + 1, y) || !chao(x, y + 1),
        moita = sorte(x >> 2, y >> 2, 1) * 0.6 + sorte(x >> 1, y >> 1, 2) * 0.4; // junta em grupos em vez de espalhar por igual
      for (let i = 0; i < 3; i++) {
        const s = sorte(x, y, 20 + i),
          X = (x + 0.12 + sorte(x, y, 30 + i) * 0.76) * T,
          Y = (y + 0.2 + sorte(x, y, 40 + i) * 0.74) * T,
          v = sorte(x, y, 50 + i),
          lim = beira ? 0.34 : moita > 0.6 ? 0.2 : 0.05;
        if (s < lim * 0.55) L.push([Y, 0, X, v]);
        else if (K.capim && s < lim * 0.55 + lim * K.cap * 0.8) L.push([Y, 1, X, v]);
        else if (K.cogu && beira && s > 0.965) L.push([Y, 2, X, v]);
        else if (K.cri && beira && s > 0.975) L.push([Y, 3, X, v]);
      }
    }
  L.sort((a, b) => a[0] - b[0]);
  for (const [Y, t, X, v] of L)
    if (t === 0) pedrinha(g, X, Y, 1.2 + v * 2, K.pedra[v > 0.5 ? 1 : 0]);
    else if (t === 1) {
      g.globalAlpha = 0.85;
      tufo(g, X, Y, K.capim, v, 0.62 + v * 0.3);
      g.globalAlpha = 1;
    } else if (t === 2) {
      cogumelo(g, X, Y, 6 + v * 5, K.cogu);
      if (v > 0.45) cogumelo(g, X + 5, Y + 2, 4 + v * 2, K.cogu);
    } else {
      const s = K.cri[v > 0.5 ? K.cri.length - 1 : 0],
        S = objSrc(s);
      if (!S) continue;
      const sc = 0.3 + v * 0.16;
      drawObj(g, { s, sc, x: X - S.r[2] / 2, y: Y - S.r[3] });
    }
  g.restore();
}
/* bloco de chão das cidades, estradas e arredores */
const SOLO = {
  grama: 'g',
  flores: 'g',
  floresta: 'm',
  grama_seca: 's',
  terra: 't',
  barro: 't',
  cascalho: 't',
  areia: 'a',
  areia_branca: 'a',
  areia_vermelha: 'a',
  neve: 'n',
};
const PEDRA_SOLO = {
  g: ['#8c8a78', '#6c6a5a'],
  m: ['#74745f', '#54563f'],
  s: ['#9a8a64', '#756747'],
  t: ['#9c8a70', '#6e5c44'],
  a: ['#e8d8b4', '#b89a6c'],
  n: ['#dfe8f2', '#9fb2c8'],
  d: ['#8a8478', '#5e594e'],
};
const FLOR = ['#f4f0ff', '#ffd1e0', '#ffe48a', '#bcd4ff'];
function* detalhesBloco(g, M, x0, y0, n) {
  if (M.inside || M.id === 'casa') return;
  const L = [];
  for (let ty = y0; ty < y0 + n; ty++)
    for (let tx = x0; tx < x0 + n; tx++) {
      const f = floorAt(M, tx, ty);
      if (!f || f.agua || f.blk) continue;
      const s = SOLO[f.id] || (f.hard && /^(laje|calc|pedra)/.test(f.id) ? 'd' : '');
      if (!s) continue;
      const junto = M.blk && (M.blk[(ty - 1) * M.W + tx] || M.blk[ty * M.W + tx - 1] || M.blk[ty * M.W + tx + 1]),
        moita = sorte(tx >> 2, ty >> 2, 1) * 0.6 + sorte(tx >> 1, ty >> 1, 2) * 0.4,
        lim = (s === 'd' ? 0.035 : s === 't' ? 0.16 : 0.085) * (junto ? 1.9 : 1) * (moita > 0.55 ? 1.6 : 0.6);
      for (let i = 0; i < 2; i++) {
        const q = sorte(tx, ty, 20 + i);
        if (q > lim * 2 && q < 0.985) continue;
        /* longe da beirada do bloco: o desenho não é cortado no meio */
        const X = Math.max(9, Math.min(n * T - 9, (tx - x0 + 0.1 + sorte(tx, ty, 30 + i) * 0.8) * T)),
          Y = Math.max(16, Math.min(n * T - 4, (ty - y0 + 0.2 + sorte(tx, ty, 40 + i) * 0.75) * T));
        L.push([Y, X, s, q < lim ? 0 : q < lim * 2 ? 1 : 2, sorte(tx, ty, 50 + i), !!junto]);
      }
    }
  L.sort((a, b) => a[0] - b[0]);
  yield;
  let feitos = 0;
  for (const [Y, X, s, t, v, junto] of L) {
    if (++feitos % 90 === 0) yield;
    if (t === 0) pedrinha(g, X, Y, 1.1 + v * 1.8, PEDRA_SOLO[s][v > 0.5 ? 1 : 0]);
    else if (t === 1) {
      if (s === 'g') florzinha(g, X, Y, FLOR[(v * 4) | 0]);
      else if (s === 'm') folhaSeca(g, X, Y, v, v > 0.5 ? '#8a6a34' : '#6a7a34');
      else if (s === 't' || s === 's') tufo(g, X, Y, v > 0.4 && s === 't' ? 'verde' : 'seco', v, 0.6);
      else if (s === 'n') tufo(g, X, Y, 'neve', v, 0.65);
      else if (s === 'a') folhaSeca(g, X, Y, v, '#f4e6d0');
      else if (junto) tufo(g, X, Y, 'verde', v, 0.5);
    } else if (junto && (s === 'g' || s === 'm')) {
      cogumelo(g, X, Y, 5.5 + v * 3.5, v > 0.5 ? '#c8503a' : '#c89a5a');
      cogumelo(g, X + 5, Y + 1.5, 4, v > 0.5 ? '#c8503a' : '#c89a5a');
    }
  }
}

/* ---------- 2. reflexos ---------- */
/* poças de um mapa. Q = { W, H, livre(x, y), chance(x, y), cor(x, y), s }: quadros inteiros */
function achaPocas(Q) {
  const L = [],
    CX = 6,
    CY = 5;
  for (let j = 0; j * CY < Q.H; j++)
    for (let i = 0; i * CX < Q.W; i++) {
      let x = 0,
        y = 0,
        cabe = false;
      for (let t = 0; t < 4 && !cabe; t++) {
        x = i * CX + 1 + Math.floor(sorte(i, j, 60 + t * 100) * (CX - 1));
        y = j * CY + 1 + Math.floor(sorte(i, j, 61 + t * 100) * (CY - 1));
        cabe = Q.livre(x, y) && Q.livre(x - 1, y) && Q.livre(x + 1, y) && Q.livre(x, y + 1);
      }
      if (!cabe || sorte(i, j, 62) >= Q.chance(x, y)) continue;
      const g = sorte(i, j, 63),
        rx = 33 + g * 24,
        ry = 14 + g * 8;
      if (rx > 46 && !(Q.livre(x - 2, y) && Q.livre(x + 2, y))) continue;
      const X = x * T + 16,
        Y = y * T + 16,
        E = [[X, Y, rx * 0.72, ry * 0.8]];
      for (let q = 0; q < 4; q++) {
        const a = sorte(i, j, 64 + q) * 6.28;
        E.push([
          X + Math.cos(a) * rx * 0.42,
          Y + Math.sin(a) * ry * 0.4,
          rx * (0.36 + sorte(i, j, 70 + q) * 0.2),
          ry * (0.42 + sorte(i, j, 74 + q) * 0.18),
        ]);
      }
      L.push({ x: X, y: Y, rx: rx + 6, ry: ry + 5, E, cor: Q.cor(x, y) });
    }
  return L;
}
/* quadros ocupados pelo pé dos objetos */
function pesDe(objs, W) {
  const S = new Set();
  for (const o of objs) {
    if (chaoObj(o.s) && !/trilho|tapete|poca/.test(o.s)) continue;
    const b = o._b || objBox(o),
      l = chaoObj(o.s) ? b.w : b.lw || b.w,
      a = Math.floor((b.cx - l / 2 + 3) / T),
      z = Math.floor((b.cx + l / 2 - 3) / T),
      y1 = Math.floor((b.foot - 2) / T),
      y0 = chaoObj(o.s) ? Math.floor(b.y / T) : y1;
    for (let y = y0; y <= y1; y++) for (let x = a; x <= z; x++) S.add(x + y * W);
  }
  return S;
}
const MOLHA = { terra: 0.34, barro: 0.5, cascalho: 0.26, gelo: 0.55, neve: 0.14 };
function pocasDe(M) {
  if (M.quest9) return M._poc; // v175: cada lugar já traz o próprio chão
  if (M._poc && M._pocO === M.objs && M._pocN === M.objs.length) return M._poc;
  M._pocO = M.objs;
  M._pocN = M.objs.length;
  if (M.inside || M.id === 'casa' || M.porao) return (M._poc = []);
  const { W, H } = M,
    pe = pesDe(M.objs, W),
    dentro = (x, y) => x > 1 && y > 1 && x < W - 2 && y < H - 2;
  if (M.ground) {
    const K = temaDe(M),
      ag = new Set(M.liquid.map(q => q[0] + q[1] * W)),
      sai = M.exit || [-99, -99];
    if (!K.n) return (M._poc = []);
    return (M._poc = achaPocas({
      W,
      H,
      livre: (x, y) => dentro(x, y) && !M.blk[y * W + x] && !ag.has(x + y * W) && !pe.has(x + y * W),
      chance: (x, y) =>
        Math.abs(x - sai[0]) + Math.abs(y - sai[1]) < 3 ? 0 : M.arena ? K.n * 0.6 : Math.min(0.9, K.n * 1.6),
      cor: () => K.poca,
    }));
  }
  if (!M.fl) return (M._poc = []);
  return (M._poc = achaPocas({
    W,
    H,
    livre: (x, y) => {
      if (!dentro(x, y) || M.blk[y * W + x] || pe.has(x + y * W)) return false;
      const f = floorAt(M, x, y);
      return !!f && !f.agua && !f.blk;
    },
    chance: (x, y) => {
      const f = floorAt(M, x, y);
      if (M.es && M.es[y * 2 * M.W * 2 + x * 2]) return M.rota ? 0.3 : 0.13; // estrada pintada por cima do piso
      return MOLHA[f.id] || (f.hard && /^(laje|calc|pedra)/.test(f.id) ? 0.2 : 0);
    },
    cor: (x, y) => (/^(gelo|neve)/.test(floorAt(M, x, y).id) ? [92, 134, 164] : FRIO),
  }));
}
const caminho = (g, p, k = 1) => {
  g.beginPath();
  for (const [x, y, a, b] of p.E) {
    g.moveTo(x + a * k, y);
    g.ellipse(x, y, a * k, b * k, 0, 0, 6.2832);
  }
};
/* só a linha de fora: risca tudo e cobre o miolo com o que já estava */
function caminhoFora(g, p) {
  for (const [x, y, a, b] of p.E) {
    if (p.E.some(q => q[0] !== x && ((x - q[0]) / q[2]) ** 2 + ((y + b - q[1]) / q[3]) ** 2 < 0.9)) continue;
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0.35, 2.8);
    g.stroke();
  }
}
/* a poça pronta, já com o reflexo de tudo que está parado em volta */
function imagemPoca(p, objs, k) {
  const w = Math.ceil(p.rx * 2),
    h = Math.ceil(p.ry * 2),
    x0 = p.x - p.rx,
    y0 = p.y - p.ry,
    c = document.createElement('canvas'),
    m = document.createElement('canvas');
  c.width = w * k;
  c.height = h * k;
  /* forma desenhada menor e esticada: a beirada não fica serrilhada */
  m.width = w;
  m.height = h;
  const mg = m.getContext('2d');
  mg.translate(-x0, -y0);
  caminho(mg, p);
  mg.fill('nonzero');
  const g = c.getContext('2d'),
    [r, v, b] = p.cor,
    gr = g.createLinearGradient(0, 0, 0, c.height);
  gr.addColorStop(0, `rgba(${r + 6},${v + 10},${b + 14},.86)`);
  gr.addColorStop(1, `rgba(${r + 48},${v + 62},${b + 72},.74)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = true;
  g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  for (const o of objs) {
    const q = o._b;
    if (q.foot >= p.y + p.ry || q.foot + q.h < y0 || q.x > x0 + w || q.x + q.w < x0) continue;
    g.save();
    g.transform(1, 0, 0, -1, 0, q.foot * 2 - 4);
    g.globalAlpha = 0.5;
    drawObj(g, { ...o, _b: q });
    g.restore();
    g.globalAlpha = 1;
  }
  /* margem molhada escura e um fio de luz na beirada de cima */
  g.globalCompositeOperation = 'source-atop';
  g.strokeStyle = 'rgba(0,0,0,.3)';
  g.lineWidth = 3;
  caminhoFora(g, p);
  g.strokeStyle = 'rgba(215,232,255,.24)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.ellipse(p.x - 3, p.y - 1, p.rx * 0.62, p.ry * 0.58, 0, 3.4, 4.9);
  g.stroke();
  g.strokeStyle = 'rgba(235,245,255,.3)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.ellipse(p.x + p.rx * 0.2, p.y + p.ry * 0.22, p.rx * 0.2, p.ry * 0.1, 0, 0.2, 2.6);
  g.moveTo(p.x - p.rx * 0.36, p.y + p.ry * 0.1);
  g.ellipse(p.x - p.rx * 0.42, p.y + p.ry * 0.1, p.rx * 0.09, p.ry * 0.05, 0, 0, 2.8);
  g.stroke();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(m, 0, 0, c.width, c.height);
  return c;
}
/* poças na tela. objs(p) = o que está parado perto dela. so = só deixa as imagens prontas, sem desenhar */
function desenhaPocas(c, L, ox, oy, lw, lh, objs, so) {
  if (!L || !L.length) return;
  const liso = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = true;
  /* a imagem é feita já no tamanho em que aparece: colar sem esticar custa bem menos */
  const M = c.getTransform(),
    k = Math.min(3, Math.round(M.a * 100) / 100),
    exato = Math.abs(k - M.a) < 0.006;
  let feitas = 0;
  for (const p of L) {
    if (p.x + p.rx < ox || p.x - p.rx > ox + lw || p.y + p.ry < oy || p.y - p.ry > oy + lh) {
      if (p.im && now - p.visto > 12e3) {
        p.im.width = p.im.height = 0;
        p.im = null;
      }
      continue;
    }
    p.visto = now;
    /* refeita uma vez depois de uns segundos: as folhas de imagem dos objetos podem chegar atrasadas */
    if ((!p.im || (!p.dois && now - p.t > 3500) || (p.k !== k && now - p.t > 700)) && feitas++ < 2) {
      if (p.im && p.k === k) p.dois = 1;
      p.k = k;
      p.t = now;
      p.im = imagemPoca(p, objs(p), k);
    }
    if (!p.im || so) continue;
    if (exato && p.k === k) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.imageSmoothingEnabled = false;
      c.drawImage(p.im, Math.round((p.x - p.rx) * M.a + M.e), Math.round((p.y - p.ry) * M.d + M.f));
      c.setTransform(M.a, M.b, M.c, M.d, M.e, M.f);
      c.imageSmoothingEnabled = true;
    } else c.drawImage(p.im, p.x - p.rx, p.y - p.ry, p.rx * 2, p.ry * 2);
  }
  c.imageSmoothingEnabled = liso;
}
const pertoDe = (M, p) => {
  const L = [];
  for (const o of M.objs) {
    if (chaoObj(o.s)) continue;
    const b = o._b || (o._b = objBox(o));
    if (b.foot < p.y + p.ry && b.foot + b.h > p.y - p.ry && b.x < p.x + p.rx && b.x + b.w > p.x - p.rx) L.push(o);
  }
  return L.sort((a, b) => a._b.foot - b._b.foot);
};
/* quem está de pé na beirada aparece de cabeça para baixo na água.
   V = [{ x, pe, faz(g) }]: x = meio, pe = linha do pé, faz desenha a pessoa no lugar de sempre */
/* v182: cada pessoa é fotografada uma vez, no tamanho da tela, e o reflexo é essa foto de cabeça para baixo. Antes a pessoa
   inteira (corpo, traje, arma e brilho) era desenhada de novo em cada reflexo, até duas vezes por quadro. A foto é refeita a
   cada 40 ms: a passada muda de 70 em 70. Cada pessoa tem a sua folha: mexer numa não mexe nas outras */
const ESP = { q: 0, M: new Map(), livre: [] },
  ESP_L = 128, // largura fotografada em volta do meio da pessoa
  ESP_A = 72; // do pé para cima
function fotoDe(v, q) {
  const E = ESP,
    w = Math.ceil(ESP_L * q),
    h = Math.ceil(ESP_A * q);
  if (E.q !== q) {
    for (const f of E.M.values()) f.c.width = f.c.height = 0;
    for (const f of E.livre) f.c.width = f.c.height = 0;
    E.M.clear();
    E.livre = [];
    E.q = q;
  }
  let f = E.M.get(v.e);
  if (f && now - f.t < 40 && now >= f.t) {
    f.u = now;
    return f;
  }
  if (!f) {
    /* a folha de quem saiu da tela serve para quem chegou */
    if (E.M.size > 11)
      for (const [e, x] of E.M)
        if (x.u !== now && now - x.u > 200) {
          E.M.delete(e);
          E.livre.push(x);
        }
    f = E.livre.pop();
    if (!f) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      f = { c, g: c.getContext('2d'), w, h };
    }
    E.M.set(v.e, f);
  }
  f.t = f.u = now;
  const g = f.g;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, w, h);
  g.save();
  g.imageSmoothingEnabled = false;
  g.setTransform(q, 0, 0, q, Math.round((ESP_L / 2 - v.x) * q), Math.round(h - (v.pe + 3) * q));
  FOTO.on = 1;
  try {
    v.faz(g, 1);
  } finally {
    FOTO.on = 0;
    g.restore();
  }
  return f;
}
/* cola a foto virada: só o pedaço de d0 a d1 abaixo do pé e até lado para cada lado do meio */
function colaFoto(c, v, a, d0, d1, lado) {
  const m = c.getTransform(),
    q = m.a,
    f = !m.b && !m.c && m.d === q && fotoDe(v, q);
  if (!f) return;
  const y0 = Math.round(d0 * q),
    y1 = Math.min(f.h, Math.round(d1 * q)),
    x0 = Math.max(0, Math.round((ESP_L / 2 - lado) * q)),
    l = f.w - x0 * 2,
    liso = c.imageSmoothingEnabled;
  if (y1 <= y0) return;
  c.globalAlpha = a;
  c.imageSmoothingEnabled = false;
  c.setTransform(1, 0, 0, -1, Math.round((v.x - ESP_L / 2) * q + m.e) + x0, Math.round((v.pe - 3) * q + m.f) + y1);
  c.drawImage(f.c, x0, f.h - y1, l, y1 - y0, 0, 0, l, y1 - y0);
  c.setTransform(m.a, 0, 0, m.d, m.e, m.f);
  c.imageSmoothingEnabled = liso;
  c.globalAlpha = 1;
}
function vira(c, v, a, corta) {
  c.save();
  corta(c);
  c.clip();
  colaFoto(c, v, a, 0, ESP_A, ESP_L / 2);
  c.restore();
}
function refletePocas(c, L, V, max) {
  let n = 0;
  if (!L || !L.length || max < 1) return n;
  for (const p of L) {
    if (!p.im || p.visto !== now) continue;
    for (const v of V) {
      if (Math.abs(v.x - p.x) > p.rx + 8 || v.pe > p.y + p.ry - 3 || v.pe < p.y - p.ry - 46) continue;
      vira(c, v, 0.42, g => caminho(g, p, 0.94));
      if (++n >= max) return n;
    }
  }
  return n;
}
/* chão de gelo ou encerado: reflexo bem fraco, sem poça */
function refleteLiso(c, V, max, a = 0.12) {
  let n = 0;
  for (const v of V) {
    if (++n > max) break;
    colaFoto(c, v, a, 0, 46, 40);
  }
}
/* água do mapa: rio, lago, esgoto */
function refleteAgua(c, V, agua, max) {
  let n = 0;
  for (const v of V) {
    const tx = Math.floor(v.x / T),
      ty = Math.floor((v.pe - 6) / T);
    if (!agua(tx, ty + 1)) continue;
    vira(c, v, 0.3, g => {
      g.beginPath();
      for (let y = 1; y <= 2; y++)
        for (let x = -1; x <= 1; x++)
          if (agua(tx + x, ty + y)) g.rect((tx + x) * T, (ty + y) * T + (y === 1 ? 4 : 0), T, T);
    });
    if (++n >= max) return;
  }
}

/* ---------- 3. luz ---------- */
/* objeto que tem luz própria: a cor dela */
const EMITE = [
  [/bcry|cristal_azul|coluna_arcana|cogumelo_luz|lz_cristal/, [90, 190, 255]],
  [/pcry|cristal_roxo|cristal_gigante|braseiro_roxo|altar_arcano|tumulo_arcano|altar_sombrio/, [170, 110, 255]],
  [/gcry|grcry|cristal_verde/, [120, 240, 130]],
  [/rcry|ch_poca_lava/, [255, 100, 60]],
  [/cristal_dourado|cristais_mistos/, [255, 210, 110]],
  [/portal/, [90, 190, 255]],
];
function emite(o) {
  if (o._em !== undefined) return o._em;
  const q = EMITE.find(([r]) => r.test(o.s));
  return (o._em = q ? q[1] : null);
}
/* brilho em volta do cristal, por cima dele. Os que já pulsam (o.anim) ficam como estavam */
function halo(c, o, b) {
  const cor = emite(o);
  if (!cor || o.anim || !forca()) return;
  if (CELULAR && forca() < 2) return;
  const r = Math.min(70, Math.max(b.w, b.h) * 0.55),
    m = c.getTransform(),
    liso = c.imageSmoothingEnabled;
  c.globalCompositeOperation = 'lighter';
  c.setTransform(1, 0, 0, 1, 0, 0);
  carimba(c, m, cor, b.cx, b.foot - b.h * 0.45, r, 1, 0.09 + 0.025 * Math.sin(now / 700 + b.x));
  c.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingEnabled = liso;
}
const MON_LUZ = {
  demonio: [255, 90, 50],
  elemental_fogo: [255, 130, 50],
  esqueleto_fogo: [255, 120, 50],
  balrog: [255, 90, 40],
  dragao: [255, 100, 50],
  dragao_rubro: [255, 90, 50],
  arauto_brasa: [255, 130, 60],
  touro_infernal: [255, 100, 50],
  cao_infernal: [255, 110, 50],
  xama_brasa: [255, 130, 60],
  elemental_gelo: [110, 200, 255],
  draco_geada: [120, 205, 255],
  gigante_gelo: [120, 200, 255],
  golem_gelo: [130, 210, 255],
  golem_cristal: [180, 120, 255],
  morcego_cristal: [110, 200, 255],
  lodo_vivo: [120, 230, 110],
  aranha_lodo: [130, 230, 100],
  olho_lodo: [130, 230, 100],
  olho_sangue: [255, 80, 90],
  observador: [180, 110, 255],
  cavaleiro_vazio: [160, 100, 255],
  demonio_vazio: [170, 100, 255],
  serafim: [255, 225, 150],
  lobo_sombrio: [140, 90, 230],
};
/* luzes que as magias acendem: guardadas por um instante */
const MAGIA = [];
function luzMagia(x, y, cor, r = 95, vida = 700) {
  if (!forca() || !cor) return;
  MAGIA.push({ x, y, cor: typeof cor === 'string' ? hex(cor) : cor, r, vida, t0: now });
  if (MAGIA.length > 12) MAGIA.shift();
}
const HEX = {};
const hex = s => {
  if (HEX[s]) return HEX[s];
  let v = String(s).replace('#', '');
  if (v.length === 3) v = v.replace(/./g, '$&$&');
  const n = parseInt(v.slice(0, 6), 16);
  return (HEX[s] = Number.isFinite(n) ? [n >> 16, (n >> 8) & 255, n & 255] : [200, 220, 255]);
};
/* carimba o brilho em pontos da tela. O raio anda de 8 em 8: a mesma imagem já no tamanho certo serve para quase todos */
function carimba(c, m, cor, x, y, r, ach, a) {
  const l = Math.max(8, Math.round((r * 2 * m.a) / 16) * 16),
    h = Math.round(l * ach);
  c.globalAlpha = a;
  brilhaEm(c, brilhoTex(...cor), x * m.a + m.e - l / 2, y * m.d + m.f - h / 2, l, h, !CELULAR);
}
/* o clarão no chão, por baixo de quem está em cima dele. Fraco de propósito: colore, não ofusca */
function luzNoChao(c, mons) {
  const f = forca(),
    max = f === 2 ? (CELULAR ? 6 : 12) : f === 1 ? 4 : 0;
  if (!max) return;
  const L = [];
  for (let i = MAGIA.length - 1; i >= 0; i--) {
    const m = MAGIA[i],
      k = (now - m.t0) / m.vida;
    if (k >= 1 || k < 0) MAGIA.splice(i, 1);
    else L.push([m.x, m.y, m.r * (0.7 + 0.3 * k), m.cor, 0.2 * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85)]);
  }
  for (const p of FX.projs) if (L.length < max) L.push([p.x, p.y + 14, 46, hex(p.col), 0.17]);
  for (const p of FX.pillars) if (L.length < max) L.push([p.x, p.y, 78, hex(p.col), 0.16 * (1 - p.t / p.life)]);
  for (const m of mons) {
    if (L.length >= max) break;
    const cor = MON_LUZ[m.key];
    if (!cor || m.deadT) continue;
    const [x, y] = pos(m);
    L.push([x + 16, y + 27, 40 * Math.min(1.8, m.scale || 1), cor, 0.12 + 0.03 * Math.sin(now / 240 + x)]);
  }
  if (!L.length) return;
  const liso = c.imageSmoothingEnabled,
    M = c.getTransform();
  c.globalCompositeOperation = 'lighter';
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (const [x, y, r, cor, a] of L) {
    if (x < camX - r || x > camX + vw + r || y < camY - r || y > camY + vh + r || a < 0.01) continue;
    carimba(c, M, cor, x, y, r, 0.6, a);
  }
  c.setTransform(M.a, M.b, M.c, M.d, M.e, M.f);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingEnabled = liso;
}

export {
  carimba,
  colaFoto,
  emite,
  MON_LUZ,
  sorte,
  forca,
  enfeitaDungeon,
  detalhesBloco,
  pedrinha,
  tufo,
  achaPocas,
  pesDe,
  pocasDe,
  pertoDe,
  desenhaPocas,
  refletePocas,
  refleteLiso,
  refleteAgua,
  halo,
  luzMagia,
  luzNoChao,
};
