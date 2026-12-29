import './sprites.js'; // ordem de carga
import { clamp } from '../../core/util.js';
import { STATS } from '../../regras/atributos.js';
import { CH } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { now, P } from '../../core/estado.js';
import { json, img } from '../carregador.js';
import { TRAJE, ARMAS_V } from '../../dados/trajes/base.js';
import { gearOn } from './aparencia.js';
import { AN } from './sprites.js';
import { traje88Previa } from './trajes-hd.js';
import { rnd, beam, part, glowTex } from '../efeitos/particulas.js';
import { colaInteira } from '../desenho/carimbos.js';
import { gq } from '../desenho/quadro.js';
/* =====================================================================
   ARMAS GRANDES E BRILHO DO REFINO (v57)
   A arma não faz mais parte da folha do herói (64×64): é um desenho grande
   preso à mão, que gira com o golpe. Arte: ferramentas_arte/pintura/armas57.py
   Forma por raridade: comum · rara · lendária · mítica.
   Brilho (arma e armadura): +5 lustro · +9 brilho colorido · +12 brilho
   forte com faíscas · +15 energia viva e rastro de luz.
   Os outros jogadores veem: a raridade e o refino vão no "hello".
   ===================================================================== */
const ARM = { im: null, m: null, C: new Map() };
/* v87: cada classe tem a sua folha, com um desenho por raridade (t0…t5) e por aparência. Embaixo dela, na metade do tamanho, o que brilha (runas, joias).
   Arte: ferramentas_arte/pintura/armas87.py. A folha só é baixada quando alguém com aquela classe aparece. */
const A87 = {
  W: 196,
  H: 300,
  foot: 22,
  col: 10,
  com: 't0 t1 t2 t3 t4 t5 chamas geada sombras colosso relogio vazio aurora rosas trovao oceano floresta ouro sangue lunar dragao veneno divina sombria infinito'.split(
    ' ',
  ),
  ex: {
    mago: [
      'solar',
      'cosmico',
      'julgamento',
      'trovao',
      'vazio',
      'abissal',
      'pesadelo',
      'peste',
      'alquimista',
      'carmesim',
      'ceifador',
      'vampiro',
    ],
    sacerdotisa: [
      'luz',
      'vida',
      'alvorada',
      'aguas',
      'penumbra',
      'ceifavida',
      'eclipse',
      'ceifalma',
      'sangue',
      'alqsangue',
      'santificada',
      'vital',
    ],
    guardiao: [
      'fortaleza',
      'astral',
      'sol',
      'aurora',
      'vazio',
      'baluarte',
      'pesadelo',
      'abismo',
      'santificado',
      'carmesim',
      'cavaleiro',
      'monarca',
    ],
  },
  mao: { guerreiro: 17, mago: 56, guardiao: 40, sacerdotisa: 54, necromante: 60, monge: 34, invocador: 52 },
  alt: { guerreiro: 66, mago: 76, guardiao: 66, sacerdotisa: 74, necromante: 76, monge: 35, invocador: 73, escudo: 53 },
  cor: {
    t0: '#cfd8e4',
    t1: '#9af08a',
    t2: '#6ac0ff',
    t3: '#d08aff',
    t4: '#ffe06a',
    t5: '#ff4a62',
    chamas: '#ffd84a',
    geada: '#bff4ff',
    sombras: '#d07aff',
    colosso: '#ffe08a',
    relogio: '#7af0ff',
    vazio: '#a070ff',
    aurora: '#7affd8',
    rosas: '#ffb0cc',
    trovao: '#8af0ff',
    oceano: '#7af4ff',
    floresta: '#c8ff7a',
    ouro: '#fff0b0',
    sangue: '#ff3a4a',
    lunar: '#cfdcff',
    dragao: '#ffe04a',
    veneno: '#a8ff4a',
    divina: '#fff0a0',
    sombria: '#b85cff',
    infinito: '#6af0ff',
    l_solar: '#ffe884',
    l_cosmico: '#9adcff',
    l_julgamento: '#ffe884',
    l_trovao: '#8af0ff',
    l_vazio: '#b85cff',
    l_abissal: '#46ffa4',
    l_pesadelo: '#c060ff',
    l_peste: '#7aff3a',
    l_alquimista: '#ff3a44',
    l_carmesim: '#ff5a2a',
    l_ceifador: '#ff3a34',
    l_vampiro: '#ff3a48',
    l_luz: '#ffe884',
    l_vida: '#a8ffb0',
    l_alvorada: '#ffd0e8',
    l_aguas: '#7aeaff',
    l_penumbra: '#b86aff',
    l_ceifavida: '#46ffc4',
    l_eclipse: '#b07aff',
    l_ceifalma: '#4affa8',
    l_sangue: '#ff3a44',
    l_alqsangue: '#ff4a3a',
    l_santificada: '#ff3a48',
    l_vital: '#ff4a4a',
    l_fortaleza: '#ffe884',
    l_astral: '#96dcff',
    l_sol: '#ffe070',
    l_aurora: '#ffc0e0',
    l_baluarte: '#46ffa8',
    l_abismo: '#4affc0',
    l_santificado: '#ff3a44',
    l_cavaleiro: '#ff3a40',
    l_monarca: '#ff4a3a',
  },
  orn: {
    t0: null,
    t1: 'espinho',
    t2: 'pena',
    t3: 'cristal',
    t4: 'pena',
    t5: 'espinho',
    chamas: 'chama',
    geada: 'cristal',
    sombras: 'gomo',
    colosso: 'roca',
    relogio: 'dente',
    vazio: 'cristal',
    aurora: 'fio',
    rosas: 'folha',
    trovao: 'raio',
    oceano: 'onda',
    floresta: 'folha',
    ouro: 'espinho',
    sangue: 'espinho',
    lunar: 'estrela',
    dragao: 'asa',
    veneno: 'gomo',
    divina: 'pena',
    sombria: 'gomo',
    infinito: 'estrela',
    l_solar: 'raio',
    l_cosmico: 'estrela',
    l_julgamento: 'pena',
    l_trovao: 'raio',
    l_vazio: 'cristal',
    l_abissal: 'gomo',
    l_pesadelo: 'gomo',
    l_peste: 'gomo',
    l_alquimista: 'fio',
    l_carmesim: 'chama',
    l_ceifador: 'espinho',
    l_vampiro: 'asa',
    l_luz: 'pena',
    l_vida: 'folha',
    l_alvorada: 'pena',
    l_aguas: 'onda',
    l_penumbra: 'cristal',
    l_ceifavida: 'espinho',
    l_eclipse: 'estrela',
    l_ceifalma: 'gomo',
    l_sangue: 'espinho',
    l_alqsangue: 'fio',
    l_santificada: 'pena',
    l_vital: 'folha',
    l_fortaleza: 'pena',
    l_astral: 'estrela',
    l_sol: 'raio',
    l_aurora: 'pena',
    l_baluarte: 'gomo',
    l_abismo: 'onda',
    l_santificado: 'pena',
    l_cavaleiro: 'espinho',
    l_monarca: 'espinho',
  },
};
A87.cor.mare = '#6dffc0';
A87.orn.mare = 'onda';
A87.L = {};
for (const c in A87.mao) {
  const l = A87.com.concat((A87.ex[c] || []).map(k => 'l_' + k));
  A87.L[c] = c === 'guardiao' ? l.concat(l.map(k => 'e:' + k)) : l;
}
ARM.f = {};
/* armas da temporada: folha à parte, para não mexer na ordem das folhas de cada classe */
const MARE_COL = [
    'guerreiro',
    'mago',
    'guardiao',
    'sacerdotisa',
    'necromante',
    'monge',
    'invocador',
    'escudo',
    'arqueira',
  ],
  mareIm = () => armaFolhaIm('mare');
function armaFolhaIm(cls) {
  if (cls === 'escudo') cls = 'guardiao';
  const f = ARM.f;
  if (!(cls in f)) {
    f[cls] = null;
    img(cls === 'mare' ? 'assets/armas/mare.webp?v=128' : `assets/armas/arm_${cls}.webp?v=87`)
      .then(i => (f[cls] = i))
      .catch(() =>
        setTimeout(() => {
          delete f[cls];
        }, 4000),
      );
  }
  return f[cls];
}
(async () => {
  try {
    ARM.m = A87;
    ARM.im = 1;
    const [ai, am] = await Promise.all([img('assets/armas/arcos67.webp?v=67'), json('assets/armas/arcos67.json?v=67')]);
    ARM.ai = ai;
    ARM.am = am;
  } catch (e) {
    console.warn('armas', e);
  }
})();
const armaTier = r => (r >= 5 ? 3 : r >= 4 ? 2 : r >= 2 ? 1 : 0),
  REF_COR = ['#c8b090', '#7ae08a', '#6ab0ff', '#c88aff', '#ffc23a', '#ff4a66'];
/* aparência comprada de arma: usa a forma de uma arma melhor com as cores dela */
const armaSkin = (id, cls) => {
    if (!id || !A87.L[cls] || !(id === 'mare' || A87.L[cls].includes(id))) return null;
    const a = ARMAS_V.find(q => q.id === id);
    return { t: 5, cor: a ? a.br : A87.cor[id], id };
  },
  armaNivel = (cls, r) => (cls === 'arqueira' ? armaTier(r) : clamp(r | 0, 0, 5));
/* arqueira (v63): cada aparência é um arco com desenho próprio (assets/armas/arcos63, arte em ferramentas_arte/pintura/arcos63.py), inclusive os arcos dos trajes */
const arcoSkin = id => {
    if (id === 'mare') return { t: 3, cor: '#6dffc0', id };
    if (!id || !ARM.am || !ARM.am.L.includes(id)) return null;
    const a = ARMAS_V.find(q => q.id === id);
    return { t: 3, cor: a ? a.br : ARM.am.geo[id][2], id };
  },
  armaVis = (cls, id) => (cls === 'arqueira' ? arcoSkin(id) : armaSkin(id, cls));
/* o que solta de cada arco: [forma, cores, vai para cima ou para baixo] */
const ARCO_PO = {
  chamas: ['glow', ['#ffd84a', '#ff7a1a'], -40],
  l_fenixsagrada: ['glow', ['#ffe06a', '#ff6a1a'], -44],
  l_draconico: ['glow', ['#ffb04a', '#ff5a1a'], -36],
  dragao: ['glow', ['#ffb04a', '#ff5a1a'], -30],
  geada: ['shard', ['#e8f8ff', '#8ad8ff'], 26],
  l_inverno: ['shard', ['#ffffff', '#a8e4ff'], 26],
  rosas: ['leaf', ['#ff6a9a', '#ffc0d4'], 24],
  l_cerejeira: ['leaf', ['#ffc0d8', '#ffffff'], 24],
  floresta: ['leaf', ['#8ad04a', '#c8ff7a'], 22],
  l_feerico: ['leaf', ['#c8ff7a', '#ffd8ff'], 20],
  oceano: ['bubble', ['#8ae8f4', '#ffffff'], -22],
  veneno: ['bubble', ['#a8ff4a', '#d0ff8a'], 26],
  sangue: ['smoke', ['#c81e34', '#7a1424'], 40],
  l_carrasco: ['glow', ['#ff4a2e', '#ff8a4a'], -34],
  l_cacador: ['smoke', ['#c81e34', '#7a1424'], 40],
  sombras: ['smoke', ['#5a3a90', '#3a2a58'], -26],
  l_senhor: ['smoke', ['#6a4ab0', '#3a2a58'], -26],
  sombria: ['smoke', ['#6a3ab0', '#2e2442'], -26],
  l_pesadelo: ['smoke', ['#6a4ad0', '#241c40'], -26],
  l_ceifador: ['glow', ['#3affa8', '#1a9a6a'], -32],
  divina: ['leaf', ['#ffffff', '#ffe9a0'], 16],
  l_celestial: ['leaf', ['#ffffff', '#ffe9a0'], 16],
  l_alfa: ['shard', ['#ffffff', '#cfe4ff'], 20],
};
ARCO_PO.mare = ['bubble', ['#6dffc0', '#e8fff4'], -22];
/* a corda: reta, ou puxada k para trás */
function arcoCorda(c, q, k, cor) {
  const [cx, ch, cg] = q.geo;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [w, s] of [
    [4.6, 'rgba(20,12,22,.55)'],
    [2.2, cor || cg],
  ]) {
    c.strokeStyle = s;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(cx, -ch);
    if (k > 0.5) c.lineTo(cx + k, 0);
    c.lineTo(cx, ch);
    c.stroke();
  }
}
/* folha pronta de uma arma: desenho, silhueta clara e halo borrado, na metade do tamanho */
function armaFolha(cls, t, cor, halo, id) {
  if (cls !== 'arqueira') return armaFolha87(cls, t, halo, id);
  const k = cls + (id || t) + '|' + (halo || '');
  let q = ARM.C.get(k);
  if (q) return q;
  const mare = id === 'mare',
    im = mare ? mareIm() : ARM.ai,
    m = mare
      ? { w: A87.W, h: A87.H, col: MARE_COL.length, mao: 146, L: MARE_COL, geo: { arqueira: [50, 110, '#6dffc0'] } }
      : ARM.am,
    i = m ? (mare ? MARE_COL.indexOf('arqueira') : m.L.indexOf(id || 't' + t)) : -1;
  if (i < 0 || !im) return null;
  const mk = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    },
    W = m.w,
    H = m.h,
    a = mk(W, H);
  a.getContext('2d').drawImage(im, (i % m.col) * W, ((i / m.col) | 0) * H, W, H, 0, 0, W, H);
  q = { im: a, W, H, mao: H - m.mao, px: 0.208 * (id ? 1.04 : [0.9, 0.95, 1, 1.05][t]), geo: m.geo[m.L[i]] };
  if (halo) {
    const M = 24,
      s = mk(W + M * 2, H + M * 2),
      sg = s.getContext('2d');
    sg.drawImage(a, M, M);
    sg.globalCompositeOperation = 'source-in';
    sg.fillStyle = halo;
    sg.fillRect(0, 0, s.width, s.height);
    const h = mk(s.width >> 1, s.height >> 1),
      hg = h.getContext('2d');
    for (const [r, al] of [
      [9, 0.9],
      [4, 0.9],
    ]) {
      hg.globalAlpha = al;
      if ('filter' in hg) hg.filter = `blur(${r / 2}px)`;
      hg.drawImage(s, 0, 0, h.width, h.height);
    }
    q.halo = h;
    q.M = M;
    q.sil = s;
  }
  ARM.C.set(k, q);
  if (ARM.C.size > 60) ARM.C.delete(ARM.C.keys().next().value);
  return q;
}
function armaFolha87(cls, t, halo, id) {
  const esc = cls === 'escudo',
    L = A87.L[esc ? 'guardiao' : cls];
  if (!L) return null;
  const mare = id === 'mare';
  let nm = (esc ? 'e:' : '') + (id || 't' + t),
    i = mare ? MARE_COL.indexOf(cls) : L.indexOf(nm);
  if (i < 0) i = L.indexOf((nm = (esc ? 'e:t' : 't') + t));
  const k = cls + nm + '|' + (halo || '');
  let q = ARM.C.get(k);
  if (q) return q;
  const im = mare ? mareIm() : armaFolhaIm(cls);
  if (!im || i < 0) return null;
  const { W, H } = A87,
    col = mare ? MARE_COL.length : A87.col,
    ln = Math.ceil(L.length / col),
    mk = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    },
    a = mk(W, H),
    l = mk(W >> 1, H >> 1);
  a.getContext('2d').drawImage(im, (i % col) * W, ((i / col) | 0) * H, W, H, 0, 0, W, H);
  l.getContext('2d').drawImage(
    im,
    (mare ? i : i % 20) * (W >> 1),
    ln * H + (mare ? 0 : (i / 20) | 0) * (H >> 1),
    W >> 1,
    H >> 1,
    0,
    0,
    W >> 1,
    H >> 1,
  );
  const bl = mk(W >> 1, H >> 1),
    bg = bl.getContext('2d');
  bg.globalCompositeOperation = 'lighter';
  if ('filter' in bg) bg.filter = 'blur(4px)';
  bg.drawImage(l, 0, 0);
  bg.drawImage(l, 0, 0);
  if ('filter' in bg) bg.filter = 'blur(1.5px)';
  bg.drawImage(l, 0, 0);
  q = {
    im: a,
    W,
    H,
    luz: l,
    bri: bl,
    nm,
    mao: H - A87.foot - (esc ? 74 : A87.mao[cls]) * 0.985,
    px: (A87.alt[cls] / 200) * (id ? 1.1 : [0.88, 0.94, 1, 1.04, 1.09, 1.14][t] || 1),
  };
  if (halo) {
    const M = 24,
      s = mk(W + M * 2, H + M * 2),
      sg = s.getContext('2d');
    sg.drawImage(a, M, M);
    sg.globalCompositeOperation = 'source-in';
    sg.fillStyle = halo;
    sg.fillRect(0, 0, s.width, s.height);
    const h = mk(s.width >> 1, s.height >> 1),
      hg = h.getContext('2d');
    for (const r of [9, 4]) {
      hg.globalAlpha = 0.9;
      if ('filter' in hg) hg.filter = `blur(${r / 2}px)`;
      hg.drawImage(s, 0, 0, h.width, h.height);
    }
    q.halo = h;
    q.M = M;
    q.sil = s;
  }
  ARM.C.set(k, q);
  if (ARM.C.size > 60) ARM.C.delete(ARM.C.keys().next().value);
  return q;
}
/* o que cada enfeite solta no ar: [forma, sobe ou desce] */
const ORN_PO = {
  chama: ['glow', -42],
  cristal: ['shard', 22],
  pena: ['spark', -16],
  espinho: ['glow', -28],
  folha: ['leaf', 22],
  raio: ['spark', -10],
  onda: ['bubble', -22],
  gomo: ['smoke', -26],
  roca: ['spark', 18],
  dente: ['spark', -14],
  estrela: ['spark', -12],
  asa: ['glow', -36],
  fio: ['spark', -18],
};
/* o que este personagem carrega: { r, ref, a: refino médio da armadura, s: aparência } */
function armaDe(e) {
  if (e.w57) return e.w57;
  if (e === P || e.eu) {
    const E = CH.eq || {},
      w = E.arma,
      L = e.lookPv || CH.look,
      tj = TRAJE[L.of];
    return {
      cls: e.cls || CH.cls,
      r: w ? w.r : 0,
      ref: w ? w.ref | 0 : 0,
      /* v144: "Armadura aparece no visual" desligado: fica só a roupa da classe */
      a: gearOn() ? armaduraRef(E) : 0,
      ar: gearOn() ? armaduraR(E) : 0,
      look: L,
      s: L.arm || (tj && tj.arma) || null,
    };
  }
  if (!e.cls || !CLASSES[e.cls]) return null;
  if (e.kind === 'r' || e.pvp) {
    const w = e.wi || [0, 0, 0, 0],
      L = e.look || {},
      tj = TRAJE[L.of];
    return { cls: e.cls, r: w[0], ref: w[1], a: w[2], ar: w[3], s: L.arm || (tj && tj.arma) || null };
  }
  if (e.ah || e.pm)
    return (e.w57 = {
      cls: e.cls,
      r: e.lvl > 5000 ? 5 : e.lvl > 300 ? 4 : e.lvl > 60 ? 3 : 1,
      ref: e.lvl > 5000 ? 13 : e.lvl > 300 ? 9 : 0,
      a: 0,
      ar: 0,
    });
  return null;
}
const PECAS_A = ['elmo', 'peito', 'calcas', 'botas', 'luvas'],
  armaduraRef = E => {
    let s = 0,
      n = 0;
    for (const k of PECAS_A)
      if (E[k]) {
        s += E[k].ref | 0;
        n++;
      }
    return n >= 3 ? Math.floor(s / n) : 0;
  },
  armaduraR = E => {
    let r = 0;
    for (const k of PECAS_A) if (E[k]) r = Math.max(r, E[k].r);
    return r;
  };
const armaInfo = () => {
  const E = CH.eq || {},
    w = E.arma;
  return gearOn() ? [w ? w.r : 0, w ? w.ref | 0 : 0, armaduraRef(E), armaduraR(E)] : [w ? w.r : 0, 0, 0, 0];
};
/* ---------- onde está a mão em cada quadro (quadro de 64×64) ---------- */
const MAO_SL = {
  1: [
    [41, 42],
    [42, 34],
    [40, 32],
    [30, 36],
    [23, 40],
    [24, 44],
  ],
  2: [
    [27, 44],
    [33, 36],
    [33, 37],
    [19, 42],
    [23, 47],
    [27, 47],
  ],
  0: [
    [24, 47],
    [22, 33],
    [22, 35],
    [27, 45],
    [34, 48],
    [40, 46],
  ],
};
MAO_SL[3] = MAO_SL[2].map(([x, y]) => [64 - x, y]);
const MAO_ID = { 0: [24, 47], 1: [41, 42], 2: [24, 44], 3: [40, 44] },
  GIRO = { 0: [-40, -235], 1: [70, -95], 2: [50, -135], 3: [-50, 135] },
  SUAVE = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
/* posição e ângulo da arma agora: x, y (no quadro), a (graus), atras (atrás do corpo), f (espelha) */
function armaPose(e, cls, dir) {
  const an = (CLASSES[cls] || {}).anim || 'slash',
    d = e === P && STATS && STATS.aspd < AN[an].d ? STATS.aspd : AN[an].d,
    at = now - (e.atkT || -9e9),
    bate = at < d && !e.pv,
    p = clamp(at / d, 0, 1),
    anda = e.moving && now - e.mt < e.dur,
    t = now / 1000 + (e.ph || 0),
    bob = anda ? Math.sin(((now / 70) * Math.PI) / 4) * 1.2 : Math.sin(now / 420 + (e.ph || 0)) * 0.5,
    sw = anda ? Math.sin(now / 140) * 5 : Math.sin(t * 1.3) * 1.6,
    L = dir === 2 ? -1 : 1,
    lado = dir > 1;
  if (cls === 'arqueira') {
    // v61: um arco só, na mão. Atirando, ele gira para onde está o alvo (e.mira vem de arcoE)
    const M = !e.pv && e.mira && now < e.mira.ate ? e.mira : null;
    if (M || bate) {
      const A = M ? M.a : [Math.PI / 2, -Math.PI / 2, Math.PI, 0][dir],
        co = Math.cos(A),
        si = Math.sin(A),
        f = co >= 0,
        tm = M ? now - M.t0 : at,
        T0 = M ? M.T0 : d * 0.4;
      return {
        x: 32 + co * 13,
        y: 41 + si * 10,
        a: ((f ? A : A - Math.PI) * 180) / Math.PI,
        f,
        atras: si < -0.25,
        puxa: tm < T0 ? 1 - (1 - tm / T0) ** 2 : Math.max(0, 1 - (tm - T0) / 60) * 0.5,
        solta: tm >= T0,
        bate: 1,
        p,
      };
    }
    /* parado (v64): a linha da flecha vai sempre para onde o herói olha. De frente, o arco fica centralizado na frente do corpo, abaixo do rosto, apontado para a câmera (encurtado pela perspectiva: ex); de costas, o mesmo do outro lado do corpo */
    const f = dir === 1 || dir === 3,
      m = [
        [32, 49],
        [32, 37],
        [21, 43],
        [43, 43],
      ][dir];
    return {
      x: m[0] + (anda && lado ? Math.sin(now / 140) * 1.5 : 0),
      y: m[1] + bob,
      a: [-90, -90, 0, 0][dir] + sw * 0.5,
      atras: dir === 1,
      f,
      ex: lado ? 1 : 0.8,
      solto: 1,
    };
  }
  if (bate && an === 'slash') {
    const f = MAO_SL[dir],
      i = Math.min(5, p * 6),
      j = i | 0,
      A1 = f[j],
      B = f[Math.min(5, j + 1)],
      k = i - j,
      [g0, g1] = GIRO[dir],
      q = SUAVE(clamp((p - 0.1) / 0.72, 0, 1));
    return {
      x: A1[0] + (B[0] - A1[0]) * k,
      y: A1[1] + (B[1] - A1[1]) * k,
      a: g0 + (g1 - g0) * q,
      atras: dir === 1,
      bate: 1,
      p,
      ra: q > 0.02 && q < 1 ? (g1 > g0 ? -1 : 1) * Math.min(95, 200 * Math.sin(q * Math.PI)) : 0,
    };
  }
  if (bate) {
    const k = Math.sin(p * Math.PI),
      H = { 0: [24, 46 - 9 * k], 1: [41, 42 - 9 * k], 2: [23 - 3 * k, 44 - 5 * k], 3: [41 + 3 * k, 44 - 5 * k] }[dir];
    return { x: H[0], y: H[1], a: (lado ? L * 38 : dir ? 14 : -14) * k, atras: dir === 1, bate: 1, p, carga: k };
  }
  const m = MAO_ID[dir],
    b0 = { guerreiro: 24, guardiao: 20, necromante: 9 }[cls] ?? 7;
  return {
    x: m[0] + (anda && lado ? Math.sin(now / 140) * 1.5 : 0),
    y: m[1] + bob,
    a: (lado ? -L * b0 * 0.7 : dir ? b0 : -b0) + sw,
    atras: dir === 1,
    f: cls === 'necromante' && (dir === 0 || dir === 2),
  };
}
/* desenha a arma. fx, fy = canto do quadro; frente = 0 (antes do corpo) ou 1 (depois) */
function armaDesenha(c, e, w, cx, by, sc, dir, frente, alpha) {
  if (!ARM.im || !ARM.m) return;
  const p = armaPose(e, w.cls, dir);
  const sk = armaVis(w.cls, w.s),
    t = sk ? (w.cls === 'arqueira' ? Math.max(sk.t, armaTier(w.r)) : 5) : armaNivel(w.cls, w.r),
    g = w.ref >= 15 ? 4 : w.ref >= 12 ? 3 : w.ref >= 9 ? 2 : w.ref >= 5 ? 1 : 0,
    cor = sk ? sk.cor : REF_COR[w.r] || REF_COR[0],
    alto = gq().glow;
  const peca = (nome, x, y, a, f, k = 1) => {
    const q = armaFolha(nome, t, sk && sk.cor, g || sk ? cor : '', sk && sk.id);
    if (!q) return;
    const s = q.px * sc * k;
    c.save();
    c.translate(cx + (x - 32) * sc, by + (y - 62) * sc);
    c.rotate((a * Math.PI) / 180);
    c.scale((f ? -s : s) * (p.ex || 1), s);
    c.imageSmoothingEnabled = true;
    const arc = nome === 'arqueira';
    if (arc) c.imageSmoothingQuality = 'medium';
    const X = -q.W / 2,
      Y = -q.mao,
      pul = 0.5 + 0.5 * Math.sin(now / 260 + (e.ph || 0));
    if ((g >= 2 || (sk && g < 2)) && q.halo) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha =
        alpha * (g >= 4 ? 0.56 + 0.2 * pul : g === 3 ? 0.5 + 0.2 * pul : g === 2 ? 0.26 + 0.14 * pul : 0.26);
      const n = g >= 4 && alto ? 2 : 1;
      for (let i = 0; i < n; i++)
        colaInteira(c, q.halo, X - q.M - i * 3, Y - q.M - i * 3, q.halo.width * 2 + i * 6, q.halo.height * 2 + i * 6);
      c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha = alpha;
    colaInteira(c, q.im, X, Y, q.im.width, q.im.height);
    if (q.luz && (t > 0 || sk)) {
      // runas e joias acesas, respirando
      const u = 0.5 + 0.5 * Math.sin(now / 420 + (e.ph || 0) * 3),
        fo = sk || t > 4 ? 1 : [0.2, 0.4, 0.55, 0.75, 0.9][t];
      c.globalCompositeOperation = 'lighter';
      if (alto) {
        c.globalAlpha = Math.min(1, alpha * fo * (0.34 + 0.5 * u + (p.bate ? 0.3 : 0)));
        colaInteira(c, q.bri, X, Y, q.W, q.H);
      }
      c.globalAlpha = alpha * fo * (0.12 + 0.4 * u);
      colaInteira(c, q.luz, X, Y, q.W, q.H);
      c.globalCompositeOperation = 'source-over';
      if (
        !e.pv &&
        alto &&
        (sk || t >= 3) &&
        nome !== 'escudo' &&
        Math.random() < (p.bate ? 0.34 : [0, 0, 0, 0.035, 0.06, 0.1, 0.1][sk ? 6 : t])
      ) {
        const po = ORN_PO[A87.orn[q.nm]] || ORN_PO.pena,
          d = rnd(30, 170) * s,
          A = ((a - 90) * Math.PI) / 180,
          o = rnd(-16, 16) * s,
          fu = /smoke|leaf|bubble/.test(po[0]);
        part({
          x: cx + (x - 32) * sc + Math.cos(A) * d - Math.sin(A) * o,
          y: by + (y - 62) * sc + Math.sin(A) * d + Math.cos(A) * o - (e.lift || 0),
          vx: rnd(-10, 10),
          vy: po[1] + rnd(-8, 8),
          life: rnd(500, 1000),
          s0: po[0] === 'glow' ? rnd(3, 6) : /smoke|bubble/.test(po[0]) ? rnd(1.1, 2.2) : rnd(2, 3.6),
          s1: 0,
          col: Math.random() < 0.3 && !fu ? '#ffffff' : A87.cor[q.nm],
          shape: po[0],
          rot: Math.random() * 6,
          blend: fu ? 'source-over' : 'lighter',
        });
      }
    }
    if (arc) {
      const k = p.puxa > 0.04 ? 52 * p.puxa : 0,
        K = q.geo[0] + k,
        luz = g >= 2 || sk;
      arcoCorda(c, q, k, g >= 3 ? cor : '');
      if (k && !p.solta) {
        c.strokeStyle = '#2a1a0e';
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(K, 0);
        c.lineTo(-34, 0);
        c.stroke();
        c.strokeStyle = luz ? '#ffffff' : '#e8d8b0';
        c.lineWidth = 3.4;
        c.stroke();
        c.fillStyle = luz ? cor : '#dfe6f0';
        c.beginPath();
        c.moveTo(-58, 0);
        c.lineTo(-30, -11);
        c.lineTo(-36, 0);
        c.lineTo(-30, 11);
        c.fill();
        for (const v of [0, 8, 16]) {
          c.beginPath();
          c.moveTo(K - v, 0);
          c.lineTo(K - v + 9, -8);
          c.moveTo(K - v, 0);
          c.lineTo(K - v + 9, 8);
          c.strokeStyle = luz ? cor : '#c8a06a';
          c.lineWidth = 3;
          c.stroke();
        }
      }
    }
    if (g >= 1 && q.sil && alto) {
      c.globalCompositeOperation = 'lighter';
      const u = (now / (g >= 3 ? 900 : 2100) + (e.ph || 0)) % 1.7;
      if (u < 1) {
        const h = 44,
          sy = q.H * (1 - u);
        c.globalAlpha = alpha * (g >= 4 ? 0.75 : 0.5);
        c.drawImage(q.im, 0, sy, q.W, h, X, Y + sy, q.W, h);
      }
      if (g >= 4) {
        c.globalAlpha = alpha * (0.22 + 0.2 * pul);
        c.drawImage(q.sil, X - q.M, Y - q.M);
      }
      c.globalCompositeOperation = 'source-over';
    }
    c.restore();
    if (arc && sk && !e.pv) {
      const po = ARCO_PO[sk.id] || ['spark', ['#ffffff', cor], -14];
      if (Math.random() < (p.bate ? 0.3 : 0.1)) {
        const u = rnd(-100, 100) * s,
          d = (30 - Math.abs(u / s) * 0.2) * s * (f ? 1 : -1),
          A = (a * Math.PI) / 180;
        part({
          x: cx + (x - 32) * sc + Math.cos(A) * d - Math.sin(A) * u,
          y: by + (y - 62) * sc + Math.sin(A) * d + Math.cos(A) * u - (e.lift || 0),
          vx: rnd(-12, 12),
          vy: po[2] + rnd(-8, 8),
          life: rnd(500, 1000),
          s0: po[0] === 'glow' ? rnd(3, 6) : /smoke|bubble/.test(po[0]) ? rnd(1.1, 2.2) : rnd(2, 3.6),
          s1: 0,
          col: po[1][Math.random() < 0.5 ? 0 : 1],
          shape: po[0],
          rot: Math.random() * 6,
          blend: /smoke|leaf|bubble/.test(po[0]) ? 'source-over' : 'lighter',
        });
      }
    }
    /* pontos ao longo da arma para faíscas e energia */
    if (g >= 3 && !e.pv && Math.random() < (g >= 4 ? 0.55 : 0.22)) {
      const r = rnd(arc ? -100 : 10, arc ? 100 : 150) * s,
        A0 = ((a - 90) * Math.PI) / 180,
        X0 = cx + (x - 32) * sc + Math.cos(A0) * r,
        Y0 = by + (y - 62) * sc + Math.sin(A0) * r - (e.lift || 0);
      part({
        x: X0,
        y: Y0,
        vx: rnd(-14, 14),
        vy: rnd(-34, -8),
        life: rnd(320, 720),
        s0: rnd(1.6, 3),
        col: Math.random() < 0.3 ? '#ffffff' : cor,
        shape: 'spark',
      });
      if (g >= 4 && alto && Math.random() < 0.09)
        beam(X0, Y0, X0 + rnd(-16, 16), Y0 + rnd(-18, 18), {
          col: Math.random() < 0.4 ? '#ffffff' : cor,
          w: 1.6,
          life: 110,
          jag: 4,
        });
    }
  };
  if (w.cls === 'monge') {
    // duas manoplas: uma em cada mão
    const pr = p.bate ? Math.sin(p.p * Math.PI) : 0,
      D = { 0: [0, 1, 180], 1: [0, -1, 0], 2: [-1, 0, -90], 3: [1, 0, 90] }[dir],
      par = Math.floor((e.atkT || 0) / 7) % 2,
      mov = e.moving && now - e.mt < e.dur ? Math.sin(now / 140) * 2 : 0;
    const M2 =
      dir === 0
        ? [
            [24, 45],
            [40, 45],
          ]
        : dir === 1
          ? [
              [24, 43],
              [40, 43],
            ]
          : dir === 2
            ? [
                [26, 42],
                [35, 45],
              ]
            : [
                [38, 42],
                [29, 45],
              ];
    M2.forEach(([x, y], i) => {
      const k = p.bate ? (i === par ? pr : pr * 0.35) : 0,
        fr = dir === 1 ? 0 : dir === 0 ? 1 : i === 0 ? 1 : 0;
      if (fr === frente)
        peca(
          'monge',
          x + D[0] * 11 * k + (dir > 1 ? (i ? mov : -mov) : 0),
          y + D[1] * 9 * k + (dir < 2 ? (i ? mov : -mov) * 0.6 : 0),
          p.bate ? D[2] : dir === 1 ? (i ? 14 : -14) : dir === 0 ? (i ? 166 : -166) : D[2] * 0.92,
          i === 1,
          1,
        );
    });
    if (frente && p.bate && pr > 0.4 && g >= 2 && !e.pv && Math.random() < 0.5)
      part({ x: cx + D[0] * 26, y: by - 20 + D[1] * 18, life: 260, s0: 5, col: cor, shape: 'spark' });
    return;
  }
  if (w.cls === 'guardiao') {
    const S = { 0: [42, 47, 1], 1: [23, 45, 0], 2: [34, 47, dir === 2 ? 0 : 1], 3: [30, 47, 0] }[dir];
    if (S[2] === frente)
      peca(
        'escudo',
        S[0],
        S[1] + (p.y - MAO_ID[dir][1]) * 0.3,
        dir > 1 ? (dir === 2 ? 6 : -6) : 0,
        0,
        dir > 1 ? 0.82 : 1,
      );
  }
  if ((p.atras ? 0 : 1) !== frente) return;
  if (p.ra && !e.pv) {
    // rastro do golpe
    const q = armaFolha(w.cls, t, sk && sk.cor, g || sk ? cor : '', sk && sk.id);
    if (q) {
      const R = (q.mao - 26) * q.px * sc,
        X = cx + (p.x - 32) * sc,
        Y = by + (p.y - 62) * sc,
        a1 = ((p.a - 90) * Math.PI) / 180,
        a0 = a1 + (p.ra * Math.PI) / 180;
      if (g >= 2) e._ras = { t: now, x: X - cx, y: Y - by, r: R, a: a0, b: a1, cor };
      c.save();
      c.globalCompositeOperation = 'lighter';
      const N = 14;
      for (let i = 0; i < N; i++) {
        const u0 = a0 + ((a1 - a0) * i) / N,
          u1 = a0 + ((a1 - a0) * (i + 1)) / N;
        c.globalAlpha = ((alpha * (i + 1)) / N) * [0.16, 0.26, 0.5, 0.68, 0.9][g];
        c.fillStyle = i > N - 2 && g >= 3 ? '#ffffff' : g ? cor : '#fff4dc';
        c.beginPath();
        c.arc(X, Y, R, Math.min(u0, u1), Math.max(u0, u1));
        c.arc(X, Y, R * (0.38 + 0.3 * (1 - i / N)), Math.max(u0, u1), Math.min(u0, u1), true);
        c.fill();
      }
      c.restore();
    }
  }
  if (p.carga > 0.3 && g >= 2 && alto) {
    const q = armaFolha(w.cls, t, sk && sk.cor, cor, sk && sk.id),
      A0 = ((p.a - 90) * Math.PI) / 180,
      r = q ? (q.mao - 40) * q.px * sc : 20 * sc,
      X = cx + (p.x - 32) * sc + Math.cos(A0) * r,
      Y = by + (p.y - 62) * sc + Math.sin(A0) * r,
      z = (10 + 7 * g) * p.carga * sc;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = alpha * 0.8 * p.carga;
    c.drawImage(glowTex(cor), X - z, Y - z, z * 2, z * 2);
    c.restore();
  }
  peca(w.cls, p.x, p.y, p.a, p.f, w.cls === 'arqueira' ? (p.solto ? 0.9 : 1) : 1);
}
/* halo da armadura: o próprio herói desenhado em luz, um pouco maior, atrás dele */
function armaduraBrilho(c, e, w, cx, by, sc, S, quadro) {
  const g = w.a >= 15 ? 4 : w.a >= 12 ? 3 : w.a >= 9 ? 2 : w.a >= 5 ? 1 : 0;
  if (g < 2) return;
  const cor = REF_COR[w.ar] || REF_COR[3],
    pul = 0.5 + 0.5 * Math.sin(now / 340 + (e.ph || 0)),
    [col, row] = quadro;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = [0, 0, 0.2, 0.27, 0.34][g] + 0.08 * pul;
  const z = (24 + g * 4) * sc;
  c.drawImage(glowTex(cor), cx - z, by - 26 * sc - z * 1.12, z * 2, z * 2.24);
  if (gq().glow) {
    const o = [0, 0, 1, 1.6, 2.2][g] * sc;
    c.globalAlpha = [0, 0, 0.24, 0.3, 0.36][g];
    for (const [a, b] of [
      [-o, 0],
      [o, 0],
      [0, -o],
      [0, o],
    ])
      c.drawImage(S.img, col * 64, row * 64, 64, 64, cx - 32 * sc + a, by - 62 * sc + b, 64 * sc, 64 * sc);
  }
  c.restore();
  if (!e.pv && g >= 3 && Math.random() < (g >= 4 ? 0.3 : 0.13)) {
    const a = Math.random() * 6.28;
    part({
      x: cx + Math.cos(a) * 13,
      y: by - 6 + Math.sin(a) * 5 - (e.lift || 0),
      vy: rnd(-70, -30),
      vx: rnd(-6, 6),
      life: rnd(500, 900),
      s0: rnd(2, 3.6),
      col: Math.random() < 0.25 ? '#ffffff' : cor,
      shape: 'spark',
    });
  }
  if (!e.pv && g >= 4 && gq().glow && Math.random() < 0.05)
    beam(cx + rnd(-12, 12), by - rnd(6, 40), cx + rnd(-15, 15), by - rnd(6, 40), {
      col: cor,
      w: 1.6,
      life: 120,
      jag: 4,
    });
}
/* entra antes e depois do corpo em todo desenho de herói (js/engine/sprites.js chama) */
function armaAntes(c, e, cx, by, sc, S, col, row, alpha) {
  const w = !e.deadT && !e.semArma && armaDe(e);
  if (!w) return;
  armaduraBrilho(c, e, w, cx, by, sc, S, [col, row]);
  if (!(e.emo && e.emo.k !== 'acenar')) armaDesenha(c, e, w, cx, by, sc, e.dir | 0, 0, alpha);
}
function armaDepois(c, e, cx, by, sc, alpha) {
  const w = !e.deadT && !e.semArma && armaDe(e);
  if (!w || (e.emo && e.emo.k !== 'acenar')) return;
  armaDesenha(c, e, w, cx, by, sc, e.dir | 0, 1, alpha);
}
/* roupa e capa balançando: o corpo é desenhado em fatias, e as de baixo vão e voltam */
const PANO = {
  mago: 1,
  sacerdotisa: 1,
  necromante: 1,
  invocador: 1,
  monge: 0.7,
  arqueira: 0.6,
  guardiao: 0.4,
  guerreiro: 0.4,
};
function corpoVento(c, im, sx, sy, dx, dy, sc, e, cls, q = 1) {
  const anda = e.moving && now - e.mt < e.dur,
    k = (PANO[cls] || 0.5) * sc * (anda ? 1.1 : 0.8),
    t = now / (anda ? 150 : 520) + (e.ph || 0) * 2;
  c.drawImage(im, sx, sy, 64 * q, 44 * q, dx, dy, 64 * sc, 44 * sc);
  for (let i = 0; i < 5; i++) {
    const o = (Math.sin(t - i * 0.7) * k * (i + 1)) / 5,
      y = 44 + i * 4;
    c.drawImage(im, sx, sy + y * q, 64 * q, 4 * q, dx + o, dy + y * sc, 64 * sc, 4 * sc + 0.4);
  }
}
/* desenha a arma num quadro de prévia (seleção, criação, guarda-roupa) */
function armaPrevia(g, w, s, dir, frente, anda, col) {
  if (frente) traje88Previa(g, w, s, dir, 1, anda, col);
  try {
    armaPrevia57(g, w, s, dir, frente, anda);
  } finally {
    if (!frente) traje88Previa(g, w, s, dir, 0, anda, col);
  }
}
function armaPrevia57(g, w, s, dir, frente, anda) {
  const e = { ph: 0, pv: 1, dir, moving: anda, mt: now, dur: 9e9 };
  if (w && ARM.im) armaDesenha(g, e, w, s / 2, (s * 62) / 64, s / 64, dir, frente, 1);
}
/* só a arma, grande, para as cartas da loja de aparências */
function armaCarta(cv, cls, r, id) {
  const go = () => {
    if (!ARM.im) return setTimeout(go, 200);
    const sk = armaVis(cls, id),
      arc = cls === 'arqueira',
      q = armaFolha(cls, sk ? (arc ? 3 : 5) : armaNivel(cls, r), sk && sk.cor, sk ? sk.cor : '', sk && sk.id);
    if (!q) return cv.isConnected && setTimeout(go, 200);
    const g = cv.getContext('2d'),
      k = (cv.height / q.H) * (cls === 'monge' ? 1.5 : arc ? 1.12 : 1);
    g.clearRect(0, 0, cv.width, cv.height);
    g.save();
    g.translate(cv.width / 2, cv.height / 2);
    g.rotate(cls === 'monge' ? 0 : 0.42);
    g.scale(k, k);
    if (arc) {
      g.imageSmoothingQuality = 'high';
      g.translate(14, 0);
    }
    if (q.halo) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.7;
      g.drawImage(q.halo, -q.W / 2 - q.M, -q.H / 2 - q.M, q.halo.width * 2, q.halo.height * 2);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }
    g.drawImage(q.im, -q.W / 2, -q.H / 2 - (cls === 'monge' ? 60 : 0));
    if (arc) {
      g.translate(0, q.mao - q.H / 2);
      arcoCorda(g, q, 0);
    }
    g.restore();
  };
  go();
}

export {
  armaDepois,
  corpoVento,
  armaDe,
  armaAntes,
  ORN_PO,
  ARM,
  armaduraR,
  armaPrevia,
  armaCarta,
  arcoSkin,
  armaInfo,
  arcoCorda,
  armaFolha,
  REF_COR,
  armaNivel,
  armaDesenha,
};
