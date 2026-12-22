/* ---------------- progressão ---------------- */
const xpFor = (L) => Math.floor(60 * Math.pow(L, 1.65) + 40);
const killsNeeded = (L) => 8 + 3.2 * Math.pow(Math.log(L + 1), 1.6);
const refAtk = (L) => 12 + 2.3 * (L - 1), refHP = (L) => 110 + 16 * (L - 1), refDef = (L) => 4 + (L - 1);
function monStats(key, L, boss, M, forca = 1) {
  const m = M || MONSTERS[key], b = boss ? 1 : 0;
  return {
    mhp: 3.4 * refAtk(L) * m.hp * (b ? 24 : 1) * forca, atk: (refDef(L) * .85 + .06 * refHP(L)) * m.atk * (b ? 1.5 : 1) * forca,
    def: .12 * refAtk(L) * m.def, gold: (4 + L * 1.1) * m.gold * (b ? 30 : 1), lvl: L,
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
let STATS = null;
function calcStats(ch, now = Date.now()) {
  if (ch._eqLvl) return eqStats(ch, now); const C = CLASSES[ch.cls], L = ch.lvl - 1, B = emptyB(), flat = { hp: 0, atk: 0, def: 0, crit: 0 };
  const spec = C.specs.find(s => s.id === ch.spec) || C.specs[0];
  addB(B, spec.b);
  const sets = {};
  for (const sl in ch.eq) { const it = ch.eq[sl]; if (!it) continue; const s = itemStats(it); addB(flat, s.flat); addB(B, s.pct); if (it.set) sets[it.set] = (sets[it.set] || 0) + 1 }
  for (const id in sets) { const S = SETS.find(x => x.id === id); if (!S) continue; if (sets[id] >= 2) addB(B, S.b2); if (sets[id] >= 4) addB(B, S.b4); if (sets[id] >= 6 && S.b6) addB(B, S.b6) }
  const nodes = wheelFor(ch.spec);
  for (const n of nodes) { const r = ch.wheel[n.id] || 0; if (r) { B[n.stat] = (B[n.stat] || 0) + n.v * r; if (n.stat2) B[n.stat2] = (B[n.stat2] || 0) + n.v2 * r } }
  const core = ch.wheel.core || 0; if (core) B.all += WHEEL_CORE.v * core;
  if (ch.pets.active) { const p = PETS.find(x => x.id === ch.pets.active), o = ch.pets.owned[p.id]; if (o) B[p.stat] = (B[p.stat] || 0) + p.v + p.g * (o.lvl - 1) }
  for (const f of ch.buffs) if (f.until > now) addB(B, f.b);
  if (ch.house && typeof houseBonus === 'function') addB(B, houseBonus(ch));
  if (typeof P !== 'undefined' && P && P.tb) for (const t of P.tb) if (t.until > now) addB(B, t.b);
  const base = C.base, g = C.grow;
  const mhp = (ch._pvp ? PVP_HP : 1) * (base.hp + g.hp * L + flat.hp) * (1 + (B.hp + B.all) / 100);
  const mmp = (base.mp + g.mp * L) * (1 + B.mpr / 200);
  const atk = (base.atk + g.atk * L + flat.atk) * (1 + B.atk / 100);
  const def = (base.def + g.def * L + flat.def) * (1 + B.def / 100);
  const crit = clamp(5 + B.crit + flat.crit * 100, 0, 85);
  STATS = { C, spec, B, mhp, mmp, atk, def, crit, critDmg: 50 + B.critDmg, aspd: Math.max(40, C.aspd / Math.max(.1, 1 + (Math.min(B.aspd, 200) + (ADMF.vatq || 0)) / 100)), cdr: clamp(B.cdr, 0, 50), mspd: Math.min(B.mspd || 0, 120), sets };
  return STATS;
}
/* PvP com nível igualado: todos usam o mesmo equipamento emprestado; só a classe, a barra e a mão do jogador contam */
const EQ_KIT = { atk: 493, def: 320, hp: 2320 };
function eqStats(ch, now) {
  const C = CLASSES[ch.cls], L = ch._eqLvl - 1, B = emptyB(), spec = C.specs.find(s => s.id === ch.spec) || C.specs[0]; addB(B, spec.b);
  if (typeof P !== 'undefined' && P && P.tb) for (const t of P.tb) if (t.until > now) addB(B, t.b); const b = C.base, g = C.grow;
  return STATS = { C, spec, B, mhp: PVP_HP * (b.hp + g.hp * L + EQ_KIT.hp) * (1 + (B.hp + B.all) / 100), mmp: (b.mp + g.mp * L) * (1 + B.mpr / 200), atk: (b.atk + g.atk * L + EQ_KIT.atk) * (1 + B.atk / 100), def: (b.def + g.def * L + EQ_KIT.def) * (1 + B.def / 100), crit: clamp(10 + B.crit, 0, 60), critDmg: 50 + B.critDmg, aspd: C.aspd / (1 + Math.min(B.aspd, 200) / 100), cdr: clamp(B.cdr, 0, 50), mspd: Math.min(B.mspd || 0, 60), sets: {} };
}
function power(ch) { const S = calcStats(ch); return S.atk * (1 + S.crit / 100 * S.critDmg / 100) * 1000 / S.aspd + S.mhp * .3 + S.def * 2 }
