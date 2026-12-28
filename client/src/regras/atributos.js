import '../core/relogio.js'; // ordem de carga
import { clamp } from '../core/util.js';
import { ADMF, CH } from '../servicos/conta.js';
import { CLASSES, WHEEL_CORE, wheelFor } from '../dados/classes/base.js';
import { PODER_FIRME, PODER_DANO, pvpCorpo, PVP_HP, pvpFirme, pvpRoda, pvpEquip } from '../dados/balanceamento-pvp.js';
import { MONSTERS } from '../dados/monstros.js';
import { SETS, GEM_VALUES, GEMS, REFINE_BONUS } from '../dados/itens.js';
import { P } from '../core/estado.js';
import { petBonus } from '../jogo/pets/equipamento.js';
import { houseBonus } from '../jogo/casa/casa.js';
import { VT } from '../core/laco.js';
import { PVP_EQ_LVL } from '../rede/online.js';
import { guildaBonus } from '../interface/janelas/guilda.js';
/* ---------------- progressão ---------------- */
const xpFor = L => Math.floor(60 * Math.pow(L, 1.65) + 40);
const killsNeeded = L => 8 + 3.2 * Math.pow(Math.log(L + 1), 1.6);
const refAtk = L => 12 + 2.3 * (L - 1),
  refHP = L => 110 + 16 * (L - 1),
  refDef = L => 4 + (L - 1);
/* v45: os monstros acompanham os pontos da roda que alguém do nível deles teria. Defesa e dano também subiram na base. */
/* v53: do nível 10 em diante os jogadores batiam cada vez mais forte que os monstros do mesmo nível. A vida deles agora sobe junto,
   para todo nível ter o mesmo ritmo de luta da primeira dungeon (cerca de meia habilidade por monstro). */
const MON_VIDA = [
  [10, 1],
  [30, 1.6],
  [100, 2.4],
  [1000, 2.8],
  [5000, 3.3],
  [10000, 4.6],
  [20000, 6.4],
  [100000, 8],
];
const monVida = L => {
  const F = MON_VIDA,
    n = F.length - 1;
  if (L <= F[0][0]) return 1;
  if (L >= F[n][0]) return F[n][1];
  let i = 0;
  while (L > F[i + 1][0]) i++;
  const [a, x] = F[i],
    [b, y] = F[i + 1];
  return x + ((y - x) * Math.log(L / a)) / Math.log(b / a);
};
const monRoda = (L, k) => 1 + k * wheelPoints(L);
/* ritmo de combate (v91): ataque básico 20% mais rápido, recarga 10% menor, suprema em 20 s, mana 15% mais barata.
   Para as lutas não ficarem mais curtas, os monstros têm mais vida. Também vale no servidor. */
const RITMO = { vel: 1.224, cd: 0.72, sup: 20000, mana: 0.85, vida: 0.25 };
/* classes que lutam de perto (v91): andam 5% mais rápido só dentro das dungeons, e batem mais forte nos monstros para pagar o tempo de chegar até eles.
   Nada disso existe entre jogadores */
const PERTO = { mv: 5, dano: { guerreiro: 1.3, guardiao: 1.4, monge: 1.05 } };
/* v94: o ouro dos monstros das dungeons rende 15% menos; v95: mais 10% a menos */
const OURO_DG = 0.765;
/* v154: dungeons com 5% a mais de experiência. A Torre e os eventos dão pouco: 5% do que uma dungeon renderia */
const DG_XP = 1.05,
  POUCO = 0.05;
/* o que um evento de tantos segundos rende. Uma dungeon rende perto de 1,5 monstro do seu nível por segundo */
function evRende(lvl, seg) {
  const L = Math.max(1, Math.floor(+lvl) || 1),
    k = POUCO * 1.5 * Math.max(0, Math.min(600, +seg || 0));
  return {
    xp: Math.floor(Math.min((k * xpFor(L)) / killsNeeded(L), xpFor(L) * 0.3)),
    ouro: Math.round(k * (4 + L * 1.1) * OURO_DG),
  };
}
function monStats(key, L, boss, M, forca = 1) {
  const m = M || MONSTERS[key],
    b = boss ? 1 : 0,
    u = Math.min(1, L / 120); // u: do nível 1 ao 120 a dificuldade nova entra aos poucos
  return {
    mhp:
      3.4 *
      refAtk(L) *
      m.hp *
      (b ? 24 * (1 + 0.8 * Math.max(0, Math.log10(L / 1000))) : 1) *
      (1 + 0.7 * u) *
      (1 + RITMO.vida * (0.6 + 0.4 * u)) *
      forca *
      monVida(L) *
      (monRoda(L, 0.01) + 0.03 * Math.max(0, wheelPoints(L) - 400)),
    atk: (refDef(L) * 0.85 + 0.06 * refHP(L)) * m.atk * (b ? 1.5 : 1) * (1.15 + 0.65 * u) * forca * monRoda(L, 0.0012),
    def: (0.14 + 0.1 * u) * refAtk(L) * m.def * monRoda(L, 0.0012),
    gold: (4 + L * 1.1) * m.gold * (b ? 30 : 1),
    lvl: L,
    xp: ((xpFor(L) * m.xp) / killsNeeded(L)) * (b ? 12 : 1),
  };
}
/* v72: a folga acompanha o nível (10%), porque os andares agora ficam bem mais longe um do outro */
function xpPenalty(ml, pl) {
  const d = pl - Math.max(5, pl * 0.1) - ml;
  return d > 0 ? Math.max(0.1, 1 - (d / Math.max(1, pl / 100)) * 0.04) : 1;
}
function wheelPoints(L) {
  return L <= 300 ? L - 1 : 299 + Math.floor((L - 300) / 10);
}
/* ---------------- atributos do herói ---------------- */
function emptyB() {
  return {
    hp: 0,
    atk: 0,
    def: 0,
    crit: 0,
    critDmg: 0,
    aspd: 0,
    ls: 0,
    refl: 0,
    heal: 0,
    dot: 0,
    aoe: 0,
    summ: 0,
    mpr: 0,
    xp: 0,
    gold: 0,
    mf: 0,
    cdr: 0,
    sk: 0,
    all: 0,
    regen: 0,
    spd: 0,
    mspd: 0,
  };
}
function addB(a, b, k = 1) {
  for (const s in b) a[s] = (a[s] || 0) + b[s] * k;
}
function itemStats(it) {
  const flat = {},
    pct = {};
  const rm = 1 + (it.ref * REFINE_BONUS) / 100;
  for (const s in it.main) flat[s] = it.main[s] * rm;
  for (const a of it.aff) if (a.stat !== 'ls' || it.slot === 'arma') pct[a.stat] = (pct[a.stat] || 0) + a.v;
  for (const g of it.sock || [])
    if (g) {
      const [id, t] = g.split('_');
      const G = GEMS.find(x => x.id === id);
      pct[G.stat] = (pct[G.stat] || 0) + GEM_VALUES[G.stat][t - 1];
    }
  return { flat, pct };
}
/* bônus da roda que passam do antigo limite: ficam em X e somam entre si (dano, vida, defesa…) */
const emptyX = () => ({ all: 0, atk: 0, sk: 0, aoe: 0, dot: 0, summ: 0, cd: 0, hp: 0, def: 0 }),
  XNO = { atk: 'atk', sk: 'sk', aoe: 'aoe', dot: 'dot', summ: 'summ', critDmg: 'cd', hp: 'hp', def: 'def' };
/* ouro, experiência e sorte continuam subindo, mas cada vez mais devagar, para não estragar a economia */
const LENTO = { gold: 1, xp: 1, mf: 1 },
  lento = (n, r) => n.v * Math.min(r, n.b) + (r > n.b ? n.v * n.b * Math.log2(r / n.b) : 0);
function somaNo(B, X, n, r) {
  if (LENTO[n.stat]) {
    B[n.stat] += lento(n, r);
    return;
  }
  const a = Math.min(r, n.b),
    e = r - a;
  B[n.stat] = (B[n.stat] || 0) + n.v * a;
  if (n.stat2) B[n.stat2] = (B[n.stat2] || 0) + n.v2 * r;
  if (e > 0) {
    if (XNO[n.stat]) X[XNO[n.stat]] += n.v * e;
    else B[n.stat] += n.v * e;
  }
}
/* total dos bônus de dano da roda para este golpe */
function danoRoda(S, o, crit) {
  const X = S.X;
  return X
    ? 1 +
        (X.all +
          X.atk +
          (o.tag && o.tag === CH.spec ? X.sk : 0) +
          (o.aoe ? X.aoe : 0) +
          (o.dot ? X.dot : 0) +
          (o.summ ? X.summ : 0) +
          (crit ? X.cd : 0)) /
          100
    : 1;
}
/* ataque de referência para o que o servidor mede em "vezes o ataque" (raide, invasão, chefe mundial) */
const atkRef = (S = STATS) => {
  const X = S.X;
  return Math.max(
    1,
    S.atk * (X ? 1 + (X.all + X.atk + Math.max(X.sk + X.aoe, X.dot, X.summ) + (X.cd * S.crit) / 100) / 100 : 1),
  );
};
const critReal = v => (v <= 50 ? v : 50 + 35 * (1 - Math.exp(-(v - 50) / 110)));
let STATS = null;
/* os efeitos das habilidades (P.tb) usam o relógio do jogo; as poções e comidas (ch.buffs) usam a hora do servidor */
const relogio = () => (typeof VT === 'number' ? VT : 0);
/* bônus das habilidades ativas (v61): "+25% de ataque" é 25% do total, sem se perder no meio do que já vem do equipamento e da roda.
   Ataque, área, sangramento e invocações multiplicam o dano em rollDmg; vida e escudo em curaMul; o resto entra aqui */
function efeitos(B) {
  const E = emptyB();
  if (typeof P !== 'undefined' && P && P.tb) for (const t of P.tb) if (t.until > relogio()) addB(E, t.b);
  for (const k of ['ls', 'refl', 'regen', 'mpr', 'xp', 'gold', 'mf']) if (E[k]) B[k] = (B[k] || 0) + E[k];
  return E;
}
function comEfeitos(S, E) {
  S.TB = E;
  S.def *= 1 + E.def / 100;
  S.mhp *= 1 + E.hp / 100;
  S.crit = Math.min(100, S.crit + E.crit);
  S.critDmg += E.critDmg;
  S.aspd = Math.max(40, S.aspd / (1 + E.aspd / 100));
  S.cdr = Math.min(65, S.cdr + E.cdr);
  S.mspd += E.mspd || 0;
  return S;
}
/* hora que vale para poções e comidas: no jogo, a do servidor (servicos/progresso-offline.js) */
let agoraDe = () => Date.now();
function calcStats(ch, now = agoraDe()) {
  if (ch._eqLvl || ch._pvp) return eqStats(ch, now);
  const C = CLASSES[ch.cls],
    L = ch.lvl - 1,
    B = emptyB(),
    flat = { hp: 0, atk: 0, def: 0, crit: 0 };
  const spec = C.specs.find(s => s.id === ch.spec) || C.specs[0];
  addB(B, spec.b);
  const sets = {};
  for (const sl in ch.eq) {
    const it = ch.eq[sl];
    if (!it) continue;
    const s = itemStats(it);
    addB(flat, s.flat);
    addB(B, s.pct);
    if (it.set) sets[it.set] = (sets[it.set] || 0) + 1;
  }
  for (const id in sets) {
    const S = SETS.find(x => x.id === id);
    if (!S) continue;
    if (sets[id] >= 2) addB(B, S.b2);
    if (sets[id] >= 4) addB(B, S.b4);
    if (sets[id] >= 6 && S.b6) addB(B, S.b6);
  }
  const nodes = wheelFor(ch.spec),
    X = emptyX();
  for (const n of nodes) {
    const r = ch.wheel[n.id] || 0;
    if (r) somaNo(B, X, n, r);
  }
  const core = ch.wheel.core || 0;
  if (core) X.all += WHEEL_CORE.v * core;
  petBonus(ch, B);
  if (typeof guildaBonus === 'function') guildaBonus(B);
  for (const f of ch.buffs) if (f.until > now) addB(B, f.b);
  if (ch.house && typeof houseBonus === 'function') addB(B, houseBonus(ch));
  const TB = efeitos(B);
  /* o que passa do limite de um atributo vira outro, para nenhum ponto ser jogado fora */
  const passa = (k, lim, d, q) => {
    if (B[k] > lim) {
      X[d] += (B[k] - lim) * q;
      B[k] = lim;
    }
  };
  passa('aspd', 200, 'all', 0.5);
  passa('cdr', 50, 'sk', 1);
  passa('mspd', 120, 'hp', 0.5);
  passa('ls', 40, 'hp', 1);
  passa('refl', 150, 'def', 1);
  /* crítico: até 50% conta inteiro; daí para cima rende cada vez menos e nunca passa de 85%. A metade do que não coube vira dano crítico */
  const critT = 5 + B.crit + flat.crit * 100,
    crit = Math.max(0, critReal(critT));
  X.cd += Math.max(0, critT - crit) * 0.5;
  const base = C.base,
    g = C.grow;
  const mhp = (base.hp + g.hp * L + flat.hp) * (1 + (B.hp + B.all + X.hp + X.all) / 100);
  const mmp = (base.mp + g.mp * L) * (1 + B.mpr / 200);
  const atk = (base.atk + g.atk * L + flat.atk) * (1 + B.atk / 100);
  const def = (base.def + g.def * L + flat.def) * (1 + (B.def + X.def) / 100);
  STATS = {
    C,
    spec,
    B,
    X,
    atkV: atk * (1 + (X.all + X.atk) / 100),
    mhp,
    mmp,
    atk,
    def,
    crit,
    critT,
    critDmg: 50 + B.critDmg,
    aspd: Math.max(40, C.aspd / RITMO.vel / Math.max(0.1, 1 + (Math.min(B.aspd, 200) + (ADMF.vatq || 0)) / 100)),
    cdr: clamp(B.cdr, 0, 50),
    mspd: Math.min(B.mspd || 0, 120),
    sets,
  };
  return comEfeitos(STATS, TB);
}
/* PvP (v110): todos partem dos atributos do nível 100. No balanceado valem a classe, a especialização e a roda;
   no poder real entram também o equipamento e o pet. As contas ficam em js/data/pvpbal.js. */
const EQ_KIT = { atk: 493, def: 320, hp: 2320 };
function eqStats(ch, now) {
  const C = CLASSES[ch.cls],
    spec = C.specs.find(s => s.id === ch.spec) || C.specs[0],
    b = C.base,
    g = C.grow,
    L = PVP_EQ_LVL - 1;
  const real = ch._pvp === 2 && !ch._eqLvl,
    K = real ? pvpEquip(ch) : { atk: 1, def: 1, hp: 1, B: {}, sets: {} };
  const B = emptyB();
  addB(B, spec.b);
  addB(B, pvpRoda(ch.spec, ch.wheel, ch.lvl, real));
  addB(B, K.B);
  const TB = efeitos(B),
    firme = pvpFirme(ch.spec);
  const atk = (b.atk + g.atk * L + EQ_KIT.atk * K.atk) * (1 + B.atk / 100);
  const def = (b.def + g.def * L + EQ_KIT.def * K.def) * (1 + B.def / 100) * firme;
  const mhp = PVP_HP * (b.hp + g.hp * L + EQ_KIT.hp * K.hp) * (1 + (B.hp + B.all) / 100) * pvpCorpo(ch.spec);
  return (STATS = comEfeitos(
    {
      C,
      spec,
      B,
      X: null,
      real,
      atkV: atk,
      atk,
      def,
      mhp,
      mmp: 10 * (b.mp + g.mp * L) * (1 + B.mpr / 200),
      crit: clamp(10 + B.crit, 0, 60),
      critDmg: 50 + B.critDmg,
      aspd: C.aspd / RITMO.vel / (1 + Math.min(B.aspd, 200) / 100),
      cdr: clamp(B.cdr, 0, 50),
      mspd: Math.min(B.mspd || 0, 60),
      sets: K.sets,
    },
    TB,
  ));
}
/* quanto dano por segundo este herói faz, mais ou menos. Serve só para acertar o ritmo da luta com poder real */
const pvpForca = S =>
  atkRef(S) *
  (1 + S.B.all / 100) *
  (1 + S.B.sk / 200) *
  (1 + ((S.crit / 100) * S.critDmg) / 100) *
  ((0.35 * S.C.aspd) / RITMO.vel / S.aspd + 0.65 / (1 - S.cdr / 100));
/* v150, vida dos chefes de evento: conta o golpe pela força inteira do herói (ataque, crítico, velocidade e recarga). Pelo
   ataque sozinho, quem tem nível alto derrubava em 1 minuto o mesmo chefe que levava 9 no nível 50 */
const chefeRef = () => Math.max(1, pvpForca(STATS));
const pvpFicha = S => ({ atk: S.atk, def: S.def, mhp: S.mhp, ref: atkRef(S), dps: pvpForca(S) });
/* PODER (v72): um número só que diz quem tende a ganhar. Conta tudo que entra na luta: ataque, área, sangramento, invocação, crítico, velocidade, recarga,
   vida e defesa, com o ajuste de cada especialização no PvP. Antes ficavam de fora recarga, dano de habilidade, área e bônus gerais, e a velocidade contava demais:
   quem tinha 1,5× mais poder ganhava só 65% das lutas; agora são 80%. Medido com 9 mil lutas simuladas (ferramentas/poder_sim.mjs). O 1.08 mantém a escala antiga. */
function power(ch) {
  const S = calcStats(ch),
    id = S.spec.id,
    k = PODER_DANO[id] || 1,
    F = PODER_FIRME[id] || 1;
  return (
    1.08 * Math.sqrt(k * pvpForca(S) * S.mhp * Math.sqrt(F) * (1 + (F * S.def) / Math.max(1, 1.8 * k * atkRef(S))))
  );
}

export {
  chefeRef,
  itemStats,
  calcStats,
  STATS,
  RITMO,
  addB,
  emptyB,
  wheelPoints,
  LENTO,
  OURO_DG,
  DG_XP,
  POUCO,
  evRende,
  monStats,
  xpPenalty,
  xpFor,
  danoRoda,
  PERTO,
  power,
  lento,
  pvpFicha,
  atkRef,
};
export function $set_STATS(v) {
  return (STATS = v);
}

export function $set_agoraDe(v) {
  return (agoraDe = v);
}
