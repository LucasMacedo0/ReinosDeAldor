/* ---------------- jogador ---------------- */
const KD = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0], pu: [0, -1], pd: [0, 1], pl: [-1, 0], pr: [1, 0] };
const held = [];
const stepDur = () => (P.tb.some(b => b.b.spd && b.until > now) ? 150 : 225) / ADMF.spd / (1 + (((STATS && STATS.mspd) || 0) + (typeof mountSpeed === 'function' ? mountSpeed() : 0)) / 100);
function updPlayer() {
  if (!P || P.dead) return;
  if (P.moving && now - P.mt >= P.dur) P.moving = false;
  const S = STATS, R = S.C.range;
  if (P.tgt && (P.tgt.hp <= 0 || !MONS.includes(P.tgt))) P.tgt = null;
  const idle = RUN && RUN.mode === 'idle';
  if (!P.moving) {
    const hd = held.length ? KD[held[held.length - 1]] : null;
    if (hd) { P.path = null; P.talk = null; P.gather = null; goal = null; const nx = P.x + hd[0], ny = P.y + hd[1]; if (!blocked(nx, ny, P)) move(P, nx, ny, stepDur()); else { P.dir = hd[1] > 0 ? 0 : hd[1] < 0 ? 1 : hd[0] < 0 ? 2 : 3; if (hd[1] < 0) { const dr = doorAt(P.x, P.y); if (dr) enterHouse(dr) } } }
    else if (idle && idleAI()) { }
    else if (P.path && P.path.length) { const n = P.path[0]; if (blocked(n.x, n.y, P)) { P.path = goal ? findPath(P.x, P.y, (x, y) => x === goal.x && y === goal.y) : (P.talk ? findPath(P.x, P.y, (x, y) => cheb({ x, y }, P.talk) <= 1) : null) } else { P.path.shift(); move(P, n.x, n.y, stepDur()) } if (P.path && !P.path.length) goal = null }
    else if (P.talk) { const n = P.talk; P.talk = null; if (n.portal) { if (cheb(P, n) <= 1) openTravel() } else if (n.node) { if (cheb(P, n) <= 1) useNode(n) } else if (cheb(P, n) <= 1) { face(P, n); openNpc(n) } }
    else if (P.tgt && P.follow && cheb(P, P.tgt) > R) { const tg = P.tgt, p = findPath(P.x, P.y, (x, y) => Math.max(Math.abs(x - tg.x), Math.abs(y - tg.y)) <= R, 2500); if (p && p.length) move(P, p[0].x, p[0].y, stepDur()) }
  }
  if (P.tgt && cheb(P, P.tgt) <= R && now - P.lastAtk >= S.aspd && !P.moving) {
    P.lastAtk = now; P.atkT = now; const m = P.tgt; face(P, m); const f = FXP[S.C.proj] || FXP.slash;
    setTimeout(() => { if (m.hp > 0 && P) f(P, m, null, () => playerHit(m, 1)) }, 160);
  }
  if (idle) { if (CH.set.autoPot && P.hp < S.mhp * .4) usePot('h', 1); if (CH.set.autoPot && P.mp < S.mmp * .2) usePot('m', 1); autoSkills() }
  if (P.gather) updGather();
  houseTick(); mineTick();
  if (now - lastRegen >= 1000) {
    lastRegen = now; const city = MAP.kind === 'city' && !MAP.arena;
    P.hp = Math.min(S.mhp, P.hp + S.mhp * (city ? .06 : .006 + (S.B.regen || 0) / 100)); P.mp = Math.min(S.mmp, P.mp + S.mmp * (city ? .1 : .03) * (1 + S.B.mpr / 100));
  }
  if (RUN && MAP.exit && P.x === MAP.exit[0] && P.y === MAP.exit[1] && !idle && now - RUN.enterT > 1500) leaveRun();
  if (MAP.kind === 'city' && MAP.portal && cheb(P, { x: MAP.portal.tx, y: MAP.portal.ty }) <= 1 && !P.portalShown) { P.portalShown = 1; openDungeons() }
  if (MAP.kind === 'city' && MAP.portal && cheb(P, { x: MAP.portal.tx, y: MAP.portal.ty }) > 2) P.portalShown = 0;
  if (MAP.kind === 'city' && MAP.portals && !CE.on) { const near = MAP.portals.find(p => P.x === p.x && P.y === p.y + 1); if (near && !P.cportal) { P.cportal = 1; openTravel() } else if (!near) P.cportal = 0 }
}
function idleAI() {
  const [px, py] = efeet(P);
  const danger = FX.tele.find(t => { const dx = px - t.x, dy = (py - t.y) / .55; return dx * dx + dy * dy <= (t.r + 10) ** 2 });
  if (danger) { const o = D4.map(([dx, dy]) => ({ x: P.x + dx, y: P.y + dy })).filter(p => !blocked(p.x, p.y, P)); const best = o.sort((a, b) => Math.hypot(b.x * T - danger.x, (b.y * T - danger.y) / .55) - Math.hypot(a.x * T - danger.x, (a.y * T - danger.y) / .55))[0]; if (best) { move(P, best.x, best.y, stepDur()); return true } }
  if (!P.tgt) { const b = RUN.boss && RUN.boss.hp > 0 ? RUN.boss : null; P.tgt = b || nearest(P, 40)[0] || null; P.follow = true }
  const R = STATS.C.range;
  if (P.tgt && cheb(P, P.tgt) > R) { const tg = P.tgt, p = findPath(P.x, P.y, (x, y) => Math.max(Math.abs(x - tg.x), Math.abs(y - tg.y)) <= R, 3000); if (p && p.length) { move(P, p[0].x, p[0].y, stepDur()); return true } else P.tgt = null }
  if (!P.tgt && MAP.spawns.length) { const s = pick(MAP.spawns); const p = findPath(P.x, P.y, (x, y) => x === s[0] && y === s[1], 3000); if (p && p.length) P.path = p.slice(0, 6) }
  return false;
}
function autoSkills() {
  if (P.moving || now - (P.lastAuto || 0) < 350) return; P.lastAuto = now; const L = skillList();
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i]; if (!s || s.lvl > CH.lvl || (P.cds[s.id] || 0) > now) continue;
    if (['heal', 'hot', 'shield'].includes(s.k) && P.hp > STATS.mhp * .65) continue;
    if (s.k === 'buff' && !MONS.some(m => cheb(P, m) <= 6)) continue;
    if (s.healPct && P.hp > STATS.mhp * .5 && !MONS.some(m => m.boss)) continue;
    if (castSkill(i, 1)) return;
  }
}
