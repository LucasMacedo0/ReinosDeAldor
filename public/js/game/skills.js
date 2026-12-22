/* ---------------- habilidades ---------------- */
function specSkills() { return (typeof SPEC_SKILLS !== 'undefined' && SPEC_SKILLS[CH.spec]) || CLASSES[CH.cls].skills }
/* barra de 10 espaços: a ordem que o jogador montou na tela Habilidades (null = espaço vazio) */
function skillList() { const L = specSkills(), S = CH.slotsBy && CH.slotsBy[CH.spec]; if (!S) return L; return S.map(id => id ? L.find(s => s.id === id) || null : null) }
function cdOf(s) { return s.cd * (s.tag === CH.spec ? .8 : 1) * (1 - STATS.cdr / 100) }
function nearest(from, maxD, n = 1, filter) { return MONS.filter(m => m.hp > 0 && cheb(from, m) <= maxD && (!filter || filter(m))).sort((a, b) => cheb(from, a) - cheb(from, b)).slice(0, n) }
function within(cx, cy, rad) { const R = rad * T; return MONS.filter(m => { const [x, y] = efeet(m); const dx = x - cx, dy = (y - cy) / .7; return dx * dx + dy * dy <= R * R }) }
function castSkill(i, auto) {
  if (!P || P.dead || !CH) return false; const s = skillList()[i]; if (!s || s.lvl > CH.lvl) return false;
  if ((P.cds[s.id] || 0) > now) return false;
  const cost = s.mp * (1 + CH.lvl * .02); if (P.mp < cost) { if (!auto) log('Recurso insuficiente.', 'r'); return false }
  let t = P.tgt && P.tgt.hp > 0 ? P.tgt : null; const R = s.range || 1;
  const needT = ['hit', 'dot', 'leech', 'dash', 'aoeT', 'line', 'chain'].includes(s.k) || (s.k === 'multi' && s.same) || (s.k === 'zone' && !s.self);
  if (needT) { if (!t || cheb(P, t) > R) t = nearest(P, R)[0]; if (!t) { if (!auto) log('Nenhum alvo ao alcance.', 'r'); return false } }
  if (s.k === 'multi' && !s.same && !nearest(P, R).length) { if (!auto) log('Nenhum alvo ao alcance.', 'r'); return false }
  if (s.k === 'aoe' && s.at && (!t || cheb(P, t) > R)) t = nearest(P, R)[0] || null;
  if (s.k === 'aoe' && auto && !within(...(s.at && t ? efeet(t) : efeet(P)), s.rad).length) return false;
  if (s.k === 'summon' && ALLY.filter(a => a.what === s.what).length >= s.max + (CH.spec === 'ossos' ? 1 : 0)) return false;
  P.mp -= ADMF.infmp ? 0 : cost; P.cds[s.id] = ADMF.nocd ? now + 150 : now + cdOf(s); P.atkT = now; TUTS.cast = 1; sfx(clsSfx(), .8); if (t) { face(P, t); if (!P.tgt) P.tgt = t }
  const o = { tag: s.tag, exec: s.exec, missing: s.missing, slow: s.slow, col: CLASSES[CH.cls].specs.find(x => x.id === s.tag)?.c }, mult = s.mult || 1, fx = FXP[s.fx] || FXP.slash;
  const [px, py] = efeet(P);
  switch (s.k) {
    case 'hit': fx(P, t, { x: 0, y: 0 }, () => playerHit(t, mult, o), s); break;
    case 'dash': { const f = findPath(P.x, P.y, (x, y) => cheb({ x, y }, t) <= 1, 600); if (f && f.length) { const e = f[f.length - 1]; for (let k = 0; k < 8; k++) part({ x: px, y: py - 20, vx: rnd(-40, 40), vy: rnd(-40, 0), life: 400, s0: 10, col: '#ffd166' }); P.x = P.fx = e.x; P.y = P.fy = e.y; P.moving = false } fx(P, t, null, () => playerHit(t, mult, o)); break }
    case 'multi': { const ts = s.same ? Array(s.cnt).fill(t) : nearest(P, R, s.cnt); ts.forEach((m, k) => setTimeout(() => m.hp > 0 && fx(P, m, null, () => playerHit(m, mult, o)), k * 90)); break }
    case 'chain': { const cfx = s.fx !== 'lightning' && FXP[s.fx]; if (!cfx) skyBolt(t); let cur = t, done = [t], sx = ecen(P), m2 = mult; for (let k = 0; k < s.cnt && cur; k++) { const [cx, cy] = ecen(cur); if (cfx) cfx(P, cur, { from: sx, k }); else { beam(sx[0], sx[1], cx, cy, { col: '#b9a6ff', w: 4, jag: 10, life: 320 }); impact(cx, cy, '#c58cff', .8) } playerHit(cur, m2, o); m2 *= .85; sx = [cx, cy]; cur = MONS.filter(x => x.hp > 0 && !done.includes(x) && cheb(x, done[done.length - 1]) <= 4)[0]; if (cur) done.push(cur) } if (!cfx) flash('#c8b8ff', .12); break }
    case 'line': { const [tx, ty] = ecen(t), [sx, sy] = ecen(P), a = Math.atan2(ty - sy, tx - sx), L = R * T; const ex = sx + Math.cos(a) * L, ey = sy + Math.sin(a) * L; if (FXP[s.fx] && s.fx !== 'pierce') FXP[s.fx](P, t, { sx, sy, ex, ey, a }); else { beam(sx, sy, ex, ey, { col: '#fde68a', w: 6, life: 380 }); for (let k = 0; k < 20; k++) part({ x: sx + (ex - sx) * k / 20, y: sy + (ey - sy) * k / 20, life: 500, s0: 8, col: '#fde68a' }) }
      MONS.filter(m => { const [mx, my] = ecen(m); const u = ((mx - sx) * (ex - sx) + (my - sy) * (ey - sy)) / (L * L); if (u < 0 || u > 1) return false; const qx = sx + (ex - sx) * u, qy = sy + (ey - sy) * u; return Math.hypot(mx - qx, my - qy) < 26 }).forEach(m => playerHit(m, mult, o)); break }
    case 'aoe': { const tg = s.at && t, [ax, ay] = tg ? efeet(t) : [px, py], src = tg ? { ...P, x: t.x, y: t.y, fx: t.x, fy: t.y, moving: false } : P;   // magias de área com alvo caem no alvo
      fx(src, t, { x: ax, y: ay }, () => { const hits = within(ax, ay, s.rad); hits.forEach(m => { const v = playerHit(m, mult, { ...o, aoe: 1 }); if (s.leech && v) P.hp = Math.min(STATS.mhp, P.hp + v * s.leech / 100); if (s.pull) { const f = findFree(P.x, P.y); } }); if (s.healPct) healP(s.healPct) }); break }
    case 'aoeT': { const [cx, cy] = efeet(t); fx(P, t, { x: cx, y: cy }, () => within(cx, cy, s.rad).forEach(m => playerHit(m, mult, { ...o, aoe: 1 }))); break }
    case 'zone': { const c = s.self ? null : efeet(t); ZONES.push({ s, x: c ? c[0] : px, y: c ? c[1] : py, self: s.self, end: now + s.dur, next: now, o, mult }); if (s.fx === 'consecrate') fx(P, t, { x: px, y: py }); break }
    case 'dot': { const r = rollDmg(mult, { ...o, dot: 1 }); fx(P, t, null, () => { if (t.hp > 0) t.dots.push({ dmg: r.v, tick: s.tick, next: now + s.tick, end: now + s.dur, col: o.col }) }); break }
    case 'leech': fx(P, t, null, () => { const v = playerHit(t, mult, o); healP(0, v * s.heal / 100) }); break;
    case 'heal': fx(P); healP(s.pct); break;
    case 'hot': fx(P); P.tb.push({ b: {}, until: now + s.dur, hot: s.pct, tick: s.tick, next: now + s.tick }); break;
    case 'shield': fx(P); P.shield = STATS.mhp * s.pct / 100 * (1 + STATS.B.heal / 100); P.shieldEnd = now + s.dur; break;
    case 'buff': fx(P); if (s.cost) P.hp = Math.max(1, P.hp - STATS.mhp * s.cost / 100); P.tb.push({ b: s.b, until: now + s.dur * (s.tag === CH.spec ? 1.3 : 1) }); calcStats(CH); break;
    case 'summon': { for (let k = 0; k < s.count; k++) { const f = findFree(P.x + ri(-1, 1), P.y + ri(-1, 1)); if (!f) continue; const A2 = ALLIES[s.what]; FXP[s.fx] && FXP[s.fx](P, null, { x: f[0] * T + 16, y: f[1] * T + 28 }); ALLY.push(ent({ kind: 'a', what: s.what, x: f[0], y: f[1], spr: spr(A2.spr), scale: A2.scale, aura: A2.tint, end: now + s.dur, pct: A2.atkPct, lastAtk: 0, lastStep: 0, anim: 'slash', spd: 300 })) } break }
  }
  return true;
}
function healP(pct, flat = 0) { if (!P) return; const v = (STATS.mhp * pct / 100 + flat) * (1 + STATS.B.heal / 100); if (v <= 0) return; P.hp = Math.min(STATS.mhp, P.hp + v); const [x, y] = ecen(P); TX.push({ x, y: y - 34, t: '+' + fmt(v), c: '#86efac', t0: now }) }
function updZones() {
  for (const z of ZONES) {
    if (now >= z.next && now < z.end) {
      z.next += z.s.tick; if (z.self) [z.x, z.y] = efeet(P);
      const hitFn = () => { within(z.x, z.y, z.s.rad).forEach(m => playerHit(m, z.mult, { ...z.o, aoe: 1, slow: z.s.slow })); if (z.s.heal) healP(z.s.heal) };
      const f = FXP[z.s.fx]; if (f && z.s.fx !== 'consecrate') f(P, null, { x: z.x, y: z.y }, hitFn, z.s); else hitFn();
    }
  }
  ZONES = ZONES.filter(z => now < z.end);
  if (P) { for (const b of P.tb) if (b.hot && now >= b.next && now < b.until) { b.next += b.tick; healP(b.hot) } const n = P.tb.length; P.tb = P.tb.filter(b => b.until > now); if (P.tb.length !== n) calcStats(CH); if (P.shield && now > P.shieldEnd) P.shield = 0 }
}
/* som do ataque de cada classe */
function clsSfx() { return { guerreiro: 'melee', guardiao: 'melee', arqueira: 'arrow', mago: 'fire', necromante: 'fire', sacerdotisa: 'magic' }[CH.cls] || 'melee' }
function usePot(k, auto) {
  if (!P || P.dead || (P.potCd || 0) > now) return;
  if (k === 'h') { if (CH.ph < 1) { if (!auto) log('Sem poções de vida.', 'r'); return } if (P.hp >= STATS.mhp) return; CH.ph--; healP(35); FXP.heal(P); sfx('heal') }
  else { if (CH.pm < 1) { if (!auto) log('Sem poções de mana.', 'r'); return } if (P.mp >= STATS.mmp) return; CH.pm--; P.mp = Math.min(STATS.mmp, P.mp + STATS.mmp * .4); const [x, y] = efeet(P); ring(x, y, { r: 40, col: '#5aa0ff', life: 600, fill: 1 }) }
  P.potCd = now + 1200;
}
function nextTarget() { if (!P || !MONS.length) return; const list = MONS.filter(m => cheb(P, m) <= 9).sort((a, b) => cheb(P, a) - cheb(P, b)); if (!list.length) return; const i = list.indexOf(P.tgt); P.tgt = list[(i + 1) % list.length]; P.follow = true; P.path = null; goal = null }
