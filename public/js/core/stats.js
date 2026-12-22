/* ---------------- progressão ---------------- */
const xpFor = (L) => Math.floor(60 * Math.pow(L, 1.65) + 40);
const killsNeeded = (L) => 8 + 3.2 * Math.pow(Math.log(L + 1), 1.6);
const refAtk = (L) => 12 + 2.3 * (L - 1), refHP = (L) => 110 + 16 * (L - 1), refDef = (L) => 4 + (L - 1);
/* v45: os monstros acompanham os pontos da roda que alguém do nível deles teria. Defesa e dano também subiram na base. */
const monRoda = (L, k) => 1 + k * wheelPoints(L);
function monStats(key, L, boss, M, forca = 1) {
  const m = M || MONSTERS[key], b = boss ? 1 : 0, u = Math.min(1, L / 120);   // u: do nível 1 ao 120 a dificuldade nova entra aos poucos
  return {
    mhp: 3.4 * refAtk(L) * m.hp * (b ? 24 * (1 + .8 * Math.max(0, Math.log10(L / 1000))) : 1) * (1 + .7 * u) * forca * (monRoda(L, .010) + .03 * Math.max(0, wheelPoints(L) - 400)), atk: (refDef(L) * .85 + .06 * refHP(L)) * m.atk * (b ? 1.5 : 1) * (1.15 + .65 * u) * forca * monRoda(L, .0012),
    def: (.14 + .1 * u) * refAtk(L) * m.def * monRoda(L, .0012), gold: (4 + L * 1.1) * m.gold * (b ? 30 : 1), lvl: L,
    xp: xpFor(L) * m.xp / killsNeeded(L) * (b ? 12 : 1)
  };
}
function xpPenalty(ml, pl) { const d = pl - 5 - ml; return d > 0 ? Math.max(.1, 1 - d * .04) : 1 }
function wheelPoints(L) { return L <= 300 ? L - 1 : 299 + Math.floor((L - 300) / 10) }
/* ---------------- atributos do herói ---------------- */
function emptyB() { return { hp: 0, atk: 0, def: 0, crit: 0, critDmg: 0, aspd: 0, ls: 0, refl: 0, heal: 0, dot: 0, aoe: 0, summ: 0, mpr: 0, xp: 0, gold: 0, mf: 0, cdr: 0, sk: 0, all: 0, regen: 0, spd: 0, mspd: 0 } }
function addB(a, b, k = 1) { for (const s in b) a[s] = (a[s] || 0) + b[s] * k }
function itemStats(it) {
  const flat = {}, pct = {}; const rm = 1 + it.ref * REFINE_BONUS / 100;
  for (const s in it.main) flat[s] = it.main[s] * rm;
  for (const a of it.aff) pct[a.stat] = (pct[a.stat] || 0) + a.v;
  for (const g of it.sock || []) if (g) { const [id, t] = g.split('_'); const G = GEMS.find(x => x.id === id); pct[G.stat] = (pct[G.stat] || 0) + GEM_VALUES[G.stat][t - 1] }
  return { flat, pct };
}
/* bônus da roda que passam do antigo limite: ficam em X e somam entre si (dano, vida, defesa…) */
const emptyX = () => ({ all: 0, atk: 0, sk: 0, aoe: 0, dot: 0, summ: 0, cd: 0, hp: 0, def: 0 }), XNO = { atk: 'atk', sk: 'sk', aoe: 'aoe', dot: 'dot', summ: 'summ', critDmg: 'cd', hp: 'hp', def: 'def' };
/* ouro, experiência e sorte continuam subindo, mas cada vez mais devagar, para não estragar a economia */
const LENTO = { gold: 1, xp: 1, mf: 1 }, lento = (n, r) => n.v * Math.min(r, n.b) + (r > n.b ? n.v * n.b * Math.log2(r / n.b) : 0);
function somaNo(B, X, n, r) {
  if (LENTO[n.stat]) { B[n.stat] += lento(n, r); return } const a = Math.min(r, n.b), e = r - a;
  B[n.stat] = (B[n.stat] || 0) + n.v * a; if (n.stat2) B[n.stat2] = (B[n.stat2] || 0) + n.v2 * r;
  if (e > 0) { if (XNO[n.stat]) X[XNO[n.stat]] += n.v * e; else B[n.stat] += n.v * e }
}
/* total dos bônus de dano da roda para este golpe */
function danoRoda(S, o, crit) { const X = S.X; return X ? 1 + (X.all + X.atk + (o.tag && o.tag === CH.spec ? X.sk : 0) + (o.aoe ? X.aoe : 0) + (o.dot ? X.dot : 0) + (o.summ ? X.summ : 0) + (crit ? X.cd : 0)) / 100 : 1 }
/* ataque de referência para o que o servidor mede em "vezes o ataque" (raide, invasão, chefe mundial) */
const atkRef = (S = STATS) => { const X = S.X; return Math.max(1, S.atk * (X ? 1 + (X.all + X.atk + Math.max(X.sk + X.aoe, X.dot, X.summ) + X.cd * S.crit / 100) / 100 : 1)) };
let STATS = null;
/* os efeitos das habilidades (P.tb) usam o relógio do jogo; as poções e comidas (ch.buffs) usam a hora do computador */
const relogio = () => typeof VT === 'number' ? VT : 0;
function calcStats(ch, now = Date.now()) {
  if (ch._eqLvl || ch._pvp === 1) return eqStats(ch, now); const C = CLASSES[ch.cls], L = ch.lvl - 1, B = emptyB(), flat = { hp: 0, atk: 0, def: 0, crit: 0 };
  const spec = C.specs.find(s => s.id === ch.spec) || C.specs[0];
  addB(B, spec.b);
  const sets = {};
  for (const sl in ch.eq) { const it = ch.eq[sl]; if (!it) continue; const s = itemStats(it); addB(flat, s.flat); addB(B, s.pct); if (it.set) sets[it.set] = (sets[it.set] || 0) + 1 }
  for (const id in sets) { const S = SETS.find(x => x.id === id); if (!S) continue; if (sets[id] >= 2) addB(B, S.b2); if (sets[id] >= 4) addB(B, S.b4); if (sets[id] >= 6 && S.b6) addB(B, S.b6) }
  const nodes = wheelFor(ch.spec), X = emptyX();
  for (const n of nodes) { const r = ch.wheel[n.id] || 0; if (r) somaNo(B, X, n, r) }
  const core = ch.wheel.core || 0; if (core) X.all += WHEEL_CORE.v * core;
  petBonus(ch, B);
  for (const f of ch.buffs) if (f.until > now) addB(B, f.b);
  if (ch.house && typeof houseBonus === 'function') addB(B, houseBonus(ch));
  if (typeof P !== 'undefined' && P && P.tb) for (const t of P.tb) if (t.until > relogio()) addB(B, t.b);
  /* o que passa do limite de um atributo vira outro, para nenhum ponto ser jogado fora */
  const passa = (k, lim, d, q) => { if (B[k] > lim) { X[d] += (B[k] - lim) * q; B[k] = lim } }; passa('aspd', 200, 'all', .5); passa('cdr', 50, 'sk', 1); passa('mspd', 120, 'hp', .5); passa('ls', 40, 'hp', 1); passa('refl', 150, 'def', 1); passa('crit', 80, 'cd', .5);
  const base = C.base, g = C.grow;
  const mhp = (base.hp + g.hp * L + flat.hp) * (1 + (B.hp + B.all + X.hp + X.all) / 100);
  const mmp = (base.mp + g.mp * L) * (1 + B.mpr / 200);
  const atk = (base.atk + g.atk * L + flat.atk) * (1 + B.atk / 100);
  const def = (base.def + g.def * L + flat.def) * (1 + (B.def + X.def) / 100);
  const crit = clamp(5 + B.crit + flat.crit * 100, 0, 85), real = ch._pvp === 2;   // PvP com poder real: tudo conta, só a vida é ajustada ao ritmo da luta
  if (real) B.ls = Math.min(B.ls, 12);
  STATS = { C, spec, B, X, atkV: atk * (1 + (X.all + X.atk) / 100), mhp: mhp * (real ? ch._pvpK || 1 : 1), mmp, atk, def, crit, critDmg: 50 + B.critDmg, aspd: Math.max(40, C.aspd / Math.max(.1, 1 + (Math.min(B.aspd, 200) + (ADMF.vatq || 0)) / 100)), cdr: clamp(B.cdr, 0, 50), mspd: Math.min(B.mspd || 0, 120), sets };
  return STATS;
}
/* PvP (v45): a armadura não conta. Valem a classe, a especialização, a roda e um pouquinho o nível.
   Todos partem dos atributos do nível 100; as contas de nível e roda ficam em js/data/pvpbal.js. */
const EQ_KIT = { atk: 493, def: 320, hp: 2320 };
function eqStats(ch, now) {
  const C = CLASSES[ch.cls], B = emptyB(), spec = C.specs.find(s => s.id === ch.spec) || C.specs[0], N = pvpNivel(ch.lvl); addB(B, spec.b); addB(B, pvpRoda(ch.spec, ch.wheel, ch.lvl));
  if (typeof P !== 'undefined' && P && P.tb) for (const t of P.tb) if (t.until > relogio()) addB(B, t.b); const b = C.base, g = C.grow, L = PVP_EQ_LVL - 1, atk = (b.atk + g.atk * L + EQ_KIT.atk) * (1 + B.atk / 100) * N.atk;
  return STATS = { C, spec, B, X: null, atkV: atk, mhp: PVP_HP * (b.hp + g.hp * L + EQ_KIT.hp) * (1 + (B.hp + B.all) / 100) * N.hp, mmp: 10 * (b.mp + g.mp * L) * (1 + B.mpr / 200), atk, def: (b.def + g.def * L + EQ_KIT.def) * (1 + B.def / 100), crit: clamp(10 + B.crit, 0, 60), critDmg: 50 + B.critDmg, aspd: C.aspd / (1 + Math.min(B.aspd, 200) / 100), cdr: clamp(B.cdr, 0, 50), mspd: Math.min(B.mspd || 0, 60), sets: {} };
}
/* quanto dano por segundo este herói faz, mais ou menos. Serve só para acertar o ritmo da luta com poder real */
const pvpForca = S => atkRef(S) * (1 + S.B.all / 100) * (1 + S.B.sk / 200) * (1 + S.crit / 100 * S.critDmg / 100) * (.35 * S.C.aspd / S.aspd + .65 / (1 - S.cdr / 100));
/* vida × K para os dois lados: quem é mais forte continua mais forte na mesma proporção, mas uma luta entre iguais dura uns 25 s */
function pvpK(a, b) { const seg = (x, y) => y.mhp / Math.max(1, x.dps) * (1.5 * x.ref + y.def) / (1.5 * x.ref); return PVP_RITMO / Math.sqrt(Math.max(1e-9, seg(a, b) * seg(b, a))) }
const pvpFicha = S => ({ atk: S.atk, def: S.def, mhp: S.mhp, ref: atkRef(S), dps: pvpForca(S) });
function power(ch) { const S = calcStats(ch); return S.atkV * (1 + S.crit / 100 * S.critDmg / 100) * 1000 / S.aspd + S.mhp * .3 + S.def * 2 }
