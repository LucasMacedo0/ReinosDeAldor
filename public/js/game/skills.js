/* ---------------- habilidades ---------------- */
function specSkills() { return (typeof SPEC_SKILLS !== 'undefined' && SPEC_SKILLS[CH.spec]) || CLASSES[CH.cls].skills }
/* barra de 10 espaços: a ordem que o jogador montou na tela Habilidades (null = espaço vazio) */
function skillList() { const L = specSkills(), S = CH.slotsBy && CH.slotsBy[CH.spec]; if (!S || !S.some(id => L.some(s => s.id === id))) return L; return S.map(id => id ? L.find(s => s.id === id) || null : null) }
/* custo: sobe com o nível, mas nunca passa de uma fatia da barra (s.mp / 320). Assim a mana dura em qualquer nível e em qualquer classe */
function custoOf(s) { if (emLuta()) return STATS.mmp * s.mp / 320 * PVP_MP.custo; return Math.min(s.mp * (1 + CH.lvl * .02), STATS.mmp * s.mp / 320) }
function cdOf(s) { return s.cd * .8 * (1 - STATS.cdr / 100) / (1 + (ADMF.vhab || 0) / 100) }
function nearest(from, maxD, n = 1, filter) { return MONS.filter(m => m.hp > 0 && alcanca(from, m, maxD) && (!filter || filter(m))).sort((a, b) => cheb(from, a) - cheb(from, b)).slice(0, n) }
function within(cx, cy, rad) { const R = rad * T, o = { x: Math.floor(cx / T), y: Math.floor((cy - 4) / T) }; return MONS.filter(m => { if (!vendo(o, m)) return false; const [x, y] = efeet(m); const dx = Math.max(0, Math.abs(x - cx) - (m.rx || 0) * T), dy = (y - cy) / .7; return dx * dx + dy * dy <= R * R }) }
function castSkill(i, auto) {
  if (!P || P.dead || !CH) return false; const s = typeof i === 'object' ? i : skillList()[i]; if (!s || (!skOk(s) && !SKDEMO)) return false;
  if ((P.cds[s.id] || 0) > now && !SKDEMO) return false;
  const cost = SKDEMO ? 0 : custoOf(s); if (P.mp < cost) { if (!auto) log('Recurso insuficiente.', 'r'); return false }
  let t = P.tgt && P.tgt.hp > 0 ? P.tgt : null; const R = s.range || 1;
  const needT = ['hit', 'dot', 'leech', 'dash', 'aoeT', 'line', 'chain'].includes(s.k) || (s.k === 'multi' && s.same) || (s.k === 'zone' && !s.self) || (s.k === 'aoe' && s.at && CLASSES[CH.cls].range > 1);   // quem ataca de longe solta a suprema no alvo, nunca em si mesmo
  if (needT) { const t0 = t; if (!t || !alcanca(P, t, R)) t = nearest(P, R)[0]; if (!t) { if (!auto) log(t0 && cheb(P, t0) <= R ? 'Tem uma parede no caminho.' : 'Nenhum alvo ao alcance.', 'r'); return false } }
  if (s.k === 'multi' && !s.same && !nearest(P, R).length) { if (!auto) log('Nenhum alvo ao alcance.', 'r'); return false }
  if (s.k === 'aoe' && s.at && (!t || !alcanca(P, t, R))) t = nearest(P, R)[0] || null;
  if (s.k === 'aoe' && auto && !within(...(s.at && t ? efeet(t) : efeet(P)), s.rad).length) return false;
  if (s.k === 'summon' && ALLY.filter(a => a.what === s.what).length >= s.max + (['ossos', 'espectral'].includes(CH.spec) ? 1 : 0)) return false;
  P.mp -= ADMF.infmp ? 0 : cost; if (!SKDEMO) P.cds[s.id] = ADMF.nocd ? now + 150 : now + cdOf(s); P.atkT = now; TUTS.cast = 1; sfx(clsSfx(), .8); if (t) { face(P, t); if (!P.tgt) P.tgt = t }
  const o = { tag: s.tag, exec: s.exec, missing: s.missing, slow: s.slow, col: CLASSES[CH.cls].specs.find(x => x.id === s.tag)?.c }, mult = s.mult || 1, fx = fxOf(s);
  const [px, py] = efeet(P), seen = [];   // "seen" = pontos que os outros jogadores precisam para ver a mesma magia
  switch (s.k) {
    case 'hit': seen.push(t); fx(P, t, { x: 0, y: 0 }, () => playerHit(t, mult, o), s); break;
    case 'dash': { seen.push(t); const de = ecen(P), f = findPath(P.x, P.y, (x, y) => cheb({ x, y }, t) <= 1, 900); if (f && f.length) { const e = f[f.length - 1]; P.x = P.fx = e.x; P.y = P.fy = e.y; P.moving = false } fx(P, t, { de }, () => playerHit(t, mult, o), s); break }
    case 'multi': { const ts = s.same ? Array(s.cnt).fill(t) : nearest(P, R, s.cnt); if (!s.same && ts.length === 1) while (ts.length < Math.min(s.cnt, 3)) ts.push(ts[0]); if (s.same && SKFX[s.id] && s.cnt > 1 && s.id !== 'hp7' && s.id !== 'ap7') { seen.push(t); fx(P, t, null, null, s); ts.forEach((m, k) => setTimeout(() => m.hp > 0 && playerHit(m, mult, o), 90 + k * 75)); break } seen.push(...ts); ts.forEach((m, k) => setTimeout(() => m.hp > 0 && P && fx(P, m, null, () => playerHit(m, k && !s.same && ts[k] === ts[0] ? mult * .5 : mult, o), s), k * 90)); break }
    case 'chain': { let cur = t, done = [t], sx = ecen(P), m2 = mult; for (let k = 0; k < s.cnt && cur; k++) { seen.push(cur); fx(P, cur, { from: sx, k }, null, s); { const c0 = cur, mm = m2; setTimeout(() => c0.hp > 0 && playerHit(c0, mm, o), 60 + k * 70) } m2 *= .85; sx = ecen(cur); cur = MONS.filter(x => x.hp > 0 && !done.includes(x) && alcanca(done[done.length - 1], x, 4))[0]; if (cur) done.push(cur) } break }
    case 'line': { seen.push(t); const c = lineOf(P, t, R), L = R * T; fx(P, t, c, null, s);
      setTimeout(() => MONS.filter(m => { if (!P || !vendo(P, m)) return false; const [mx, my] = ecen(m); const u = ((mx - c.sx) * (c.ex - c.sx) + (my - c.sy) * (c.ey - c.sy)) / (L * L); if (u < 0 || u > 1) return false; const qx = c.sx + (c.ex - c.sx) * u, qy = c.sy + (c.ey - c.sy) * u; return Math.hypot(Math.max(0, Math.abs(mx - qx) - (m.rx || 0) * T), my - qy) < 28 + (m.rx || 0) * 14 }).forEach(m => playerHit(m, mult, o)), 110); break }
    case 'aoe': { const tg = s.at && t, [ax, ay] = tg ? efeet(t) : [px, py]; if (tg) seen.push(t);   // magias de área com alvo caem no alvo
      fx(P, t, { x: ax, y: ay }, () => { const hits = within(ax, ay, s.rad); hits.forEach(m => { const v = playerHit(m, mult, { ...o, aoe: 1 }); if (s.leech && v && P) P.hp = Math.min(STATS.mhp, P.hp + v * s.leech / 100 * (inPvp() ? .6 * pvpDamp() : 1)) }); if (s.healPct) healP(s.healPct) }, s); break }
    case 'aoeT': { seen.push(t); const [cx, cy] = efeet(t); fx(P, t, { x: cx, y: cy }, () => within(cx, cy, s.rad).forEach(m => playerHit(m, mult, { ...o, aoe: 1 })), s); break }
    case 'zone': { if (t && !s.self) seen.push(t); const c = s.self ? null : efeet(t), z = { s, x: c ? c[0] : px, y: c ? c[1] : py, self: s.self, end: now + s.dur, next: now + 150, o, mult }; ZONES.push(z); fx(P, t, { x: z.x, y: z.y, start: 1 }, null, s); break }
    case 'dot': { seen.push(t); const r = rollDmg(mult, { ...o, dot: 1 }); fx(P, t, null, () => { if (t.hp > 0) { t.dots = t.dots.filter(d => d.id !== s.id); t.dots.push({ id: s.id, dmg: r.v, tick: s.tick, next: now + s.tick, end: now + s.dur + 50, col: o.col }) } }, s); break }
    case 'leech': seen.push(t); fx(P, t, null, () => { const v = playerHit(t, mult, o); healP(0, v * s.heal / 100) }, s); break;
    case 'heal': fx(P); healP(s.pct); break;
    case 'hot': fx(P); P.tb = P.tb.filter(q => q.id !== s.id); P.tb.push({ id: s.id, b: {}, until: now + s.dur, hot: s.pct, tick: s.tick, next: now + s.tick }); break;
    case 'shield': P.shield = STATS.mhp * s.pct / 100 * (1 + STATS.B.heal / 100) * pvpMul('heal'); P.shieldEnd = now + s.dur; fx(P, null, null, null, s); break;
    case 'buff': fx(P, null, null, null, s); if (s.cost) P.hp = Math.max(1, P.hp - STATS.mhp * s.cost / 100); P.tb = P.tb.filter(q => q.id !== s.id); P.tb.push({ id: s.id, b: s.b, until: now + s.dur * 1.3 }); calcStats(CH); break;
    case 'summon': { for (let k = 0; k < s.count; k++) { const f = findFree(P.x + ri(-1, 1), P.y + ri(-1, 1)); if (!f) continue; const A2 = ALLIES[s.what]; fx(P, null, { x: f[0] * T + 16, y: f[1] * T + 28 }, null, s); const al = ent({ kind: 'a', what: s.what, x: f[0], y: f[1], spr: spr(A2.spr), scale: A2.scale, aura: A2.tint, end: now + s.dur, pct: A2.atkPct, rng: A2.rng || 1, orb: A2.orb, lastAtk: 0, lastStep: 0, anim: 'slash', spd: 300 }); ALLY.push(al); ensureSprites([A2.spr]).then(() => al.spr = spr(A2.spr)) } break }
  }
  if (typeof olAct === 'function') olAct(s.id, seen);
  return true;
}
function lineOf(a, b, R) { const [tx, ty] = ecen(b), [sx, sy] = ecen(a), an = Math.atan2(ty - sy, tx - sx), L = R * T; return { sx, sy, ex: sx + Math.cos(an) * L, ey: sy + Math.sin(an) * L, a: an } }
/* mostra a habilidade de OUTRO jogador (só o visual, sem dano) */
function castVisual(e, s, ts) {
  const fx = fxOf(s), t = ts[0], here = () => { const [x, y] = efeet(e); return { x, y } }, at = q => { const [x, y] = efeet(q); return { x, y } }; e.atkT = now; if (t) face(e, t);
  if (['hit', 'dot', 'leech'].includes(s.k)) return t && fx(e, t, null, null, s);
  if (s.k === 'dash') return t && fx(e, t, { de: ecen(e) }, null, s);
  if (s.k === 'multi') { if (s.same && s.id !== 'hp7' && s.id !== 'ap7') return t && fx(e, t, null, null, s); return ts.forEach((m, k) => setTimeout(() => fx(e, m, null, null, s), k * 90)) }
  if (s.k === 'chain') { let from = ecen(e); return ts.forEach((m, k) => { fx(e, m, { from, k }, null, s); from = ecen(m) }) }
  if (s.k === 'line') return t && fx(e, t, lineOf(e, t, s.range || 1), null, s);
  if (s.k === 'aoe') return fx(e, t, s.at && t ? at(t) : here(), null, s);
  if (s.k === 'aoeT') return t && fx(e, t, at(t), null, s);
  if (s.k === 'zone') { const c = s.self || !t ? here() : at(t); fx(e, t, { ...c, start: 1 }, null, s); RZON.push({ s, e: s.self ? e : null, x: c.x, y: c.y, next: now + 150, end: now + s.dur }); return }
  if (s.k === 'summon') { fx(e, null, here(), null, s); return typeof olSummon === 'function' && olSummon(e, s) }
  fx(e, null, null, null, s);
}
let RZON = [];
function updRZones() { for (const z of RZON) if (now >= z.next && now < z.end) { z.next += z.s.tick; if (z.e) [z.x, z.y] = efeet(z.e); fxOf(z.s)(z.e || P, null, { x: z.x, y: z.y, tick: 1 }, null, z.s) } RZON = RZON.filter(z => now < z.end) }
/* ajuste só do PvP (curas e escudos valem menos entre jogadores) */
/* cansaço: quanto mais longa a luta, menos as curas funcionam (senão dois curandeiros lutariam para sempre) */
const pvpT = () => ARN ? Math.max(0, now - ARN.start) : 0, pvpDamp = () => pvpCansaco(pvpT());
/* força usada contra a defesa do outro: no poder real inclui tudo o que a roda dá */
const pvpAtk = () => CH._pvp === 2 ? atkRef() : STATS.atk;
const inPvp = () => !!(typeof OL !== 'undefined' && OL.pvp), emLuta = () => inPvp() || !!(typeof ARN !== 'undefined' && ARN && ARN.bot && MAP && MAP.arena);
const pvpMul = k => (k === 'heal' ? emLuta() : inPvp()) ? k === 'heal' ? PVP_BAL.heal * pvpDamp() : (PVP_BAL.dmg[CH.spec] || 1) * PVP_BAL.all : 1;
function healP(pct, flat = 0) { if (!P) return; const v = (STATS.mhp * pct / 100 + flat) * (1 + STATS.B.heal / 100) * pvpMul('heal'); if (v <= 0) return; P.hp = Math.min(STATS.mhp, P.hp + v); const [x, y] = ecen(P); TX.push({ x, y: y - 34, t: '+' + fmt(v), c: '#86efac', t0: now }); curaGrupo(pct * (1 + STATS.B.heal / 100)) }
/* a Sacerdotisa cura também quem é do grupo e está perto: cada aliado recebe um terço da porcentagem, sobre a vida dele */
const CURA_ALI = 1 / 3, CURA_RAIO = 8;
function curaGrupo(pct) {
  if (!P || CH.cls !== 'sacerdotisa' || pct < .5) return; const f = Math.min(.35, pct / 100 * CURA_ALI);
  for (const q of ALLY) if ((q.pm || q.ah) && q.hp > 0 && q.hp < q.mhp && cheb(P, q) <= CURA_RAIO) { const v = Math.min(q.mhp - q.hp, q.mhp * f); q.hp += v; curaVista(q, v) }
  if (typeof OL !== 'undefined' && OL.on && OL.party.length > 1 && !OL.pvp && !(typeof PT !== 'undefined' && PT)) olSend({ t: 'cura', v: +f.toFixed(4) });
}
function curaVista(e, v) { const [x, y] = ecen(e), [fx, fy] = efeet(e); TX.push({ x, y: y - 34, t: '+' + fmt(v), c: '#86efac', t0: now }); eColumn(fx, fy, 22, 90, 'luz', { life: 600 }) }
function updZones() {
  updRZones();
  for (const z of ZONES) {
    if (now >= z.next && now < z.end) {
      z.next += z.s.tick; if (z.self) [z.x, z.y] = efeet(P);
      const hitFn = () => { within(z.x, z.y, z.s.rad).forEach(m => playerHit(m, z.mult, { ...z.o, aoe: 1, slow: z.s.slow })); if (z.s.heal) healP(z.s.heal) };
      fxOf(z.s)(P, null, { x: z.x, y: z.y, tick: 1 }, hitFn, z.s);
    }
  }
  ZONES = ZONES.filter(z => now < z.end);
  if (P) { for (const b of P.tb) if (b.hot && now >= b.next && now < b.until) { b.next += b.tick; healP(b.hot) } const n = P.tb.length; P.tb = P.tb.filter(b => b.until > now); if (P.tb.length !== n) calcStats(CH); if (P.shield && now > P.shieldEnd) P.shield = 0 }
}
/* som do ataque de cada classe */
function clsSfx() { return { guerreiro: 'melee', guardiao: 'melee', arqueira: 'arrow', mago: 'fire', necromante: 'fire', sacerdotisa: 'magic', monge: 'melee', invocador: 'magic' }[CH.cls] || 'melee' }
function usePot(k, auto) {
  if (!P || P.dead || (P.potCd || 0) > now) return; if (emLuta()) { if (!auto) log('Poções não valem no PvP.', 'w'); return }
  if (k === 'h') { if (CH.ph < 1) { if (!auto) log('Sem poções de vida.', 'r'); return } if (P.hp >= STATS.mhp) return; CH.ph--; healP(35); FXP.heal(P); sfx('heal') }
  else { if (CH.pm < 1) { if (!auto) log('Sem poções de mana.', 'r'); return } if (P.mp >= STATS.mmp) return; CH.pm--; P.mp = Math.min(STATS.mmp, P.mp + STATS.mmp * .4); const [x, y] = efeet(P); ring(x, y, { r: 40, col: '#5aa0ff', life: 600, fill: 1 }) }
  P.potCd = now + 1200;
}
function nextTarget() { if (!P || !MONS.length) return; const list = MONS.filter(m => cheb(P, m) <= 9).sort((a, b) => cheb(P, a) - cheb(P, b)); if (!list.length) return; const i = list.indexOf(P.tgt); P.tgt = list[(i + 1) % list.length]; P.follow = true; P.path = null; goal = null }
