/* ---------------- itens ---------------- */
let UID = Date.now() % 1e7;
function rollRarity(mf, min = 0) {
  /* Mítico não cai mais de monstros: só sai da Forja Mítica */
  const ws = RARITIES.map((r, i) => i < min || i >= 5 ? 0 : r.w * (i >= 2 ? 1 + mf / 100 : 1)); let t = ws.reduce((a, b) => a + b) * Math.random();
  for (let i = 0; i < ws.length; i++) { t -= ws[i]; if (t <= 0) return i } return 0;
}
function genItem(ilvl, cls, o = {}) {
  const slot = o.slot || (o.set ? pick(SET_SLOTS) : pick(SLOTS).id), S = SLOTS.find(s => s.id === slot);
  const r = o.r != null ? o.r : rollRarity(o.mf || 0, o.min || 0), R = RARITIES[r];
  const main = {};
  for (const st in S.main) {
    const c = S.main[st];
    main[st] = st === 'atk' ? (5 + ilvl * 1.05) * c * R.mult * (.9 + Math.random() * .2) : st === 'def' ? (2 + ilvl * .5) * c * R.mult * (.9 + Math.random() * .2) : st === 'hp' ? (6 + ilvl * 1.3) * c * R.mult * (.9 + Math.random() * .2) : c * (1 + r * .5);
  }
  const aff = []; const pool = AFFIXES.filter(a => a.stat !== 'ls' || slot === 'arma').sort(() => Math.random() - .5);
  const scale = 1 + Math.log10(ilvl + 1) * .35;
  for (let i = 0; i < R.aff; i++) { const a = pool[i]; aff.push({ stat: a.stat, v: +(a.v * (r + 1) * scale * (.7 + Math.random() * .6)).toFixed(2), n: a.n }) }
  const tier = Math.min(MATERIALS.length - 1, Math.floor(Math.log10(ilvl + 1) * 2.2));
  let base = slot === 'arma' ? WEAPON_NAMES[cls] : pick(BASE_NAMES[slot]);
  let name = `${base} ${MATERIALS[tier]}`; if (aff[0]) name += ' ' + aff[0].n;
  const it = { uid: ++UID, slot, cls, r, ilvl: Math.floor(ilvl), main, aff, ref: 0, sock: Array(R.sock).fill(null), set: null, name };
  if (o.set) { const s = typeof o.set === 'string' ? o.set : pick(SETS).id; it.set = s; it.name = `${base} · ${SETS.find(x => x.id === s).n}` }
  return it;
}
/* v53: roubo de vida só existe na arma. Nas outras peças antigas ele vira Vida, na mesma força */
function semVampiro(it) { if (!it || it.slot === 'arma' || !Array.isArray(it.aff)) return; for (const a of it.aff) if (a.stat === 'ls') { a.stat = 'hp'; a.v = +(a.v * 4 / .6).toFixed(2); a.n = 'do Urso'; if (it.name) it.name = it.name.replace('do Vampiro', 'do Urso') } }
function itemValue(it) { return Math.floor((10 + it.ilvl * 2.2) * Math.pow(it.r + 1, 2.1) * (1 + it.ref * .2)) }
function itemScore(it) { const s = itemStats(it); let v = 0; for (const k in s.flat) v += k === 'atk' ? s.flat[k] * 3 : k === 'def' ? s.flat[k] * 2 : k === 'hp' ? s.flat[k] * .3 : s.flat[k] * 400; for (const k in s.pct) v += s.pct[k] * (it.ilvl + 10) * .4; return v }
function statLine(stat, v, pct) { const n = STAT_NAMES[stat] || stat; return pct ? `+${(+v).toFixed(v < 10 ? 1 : 0).replace('.', ',')}% ${n}` : `+${fmt(v)} ${n}` }
