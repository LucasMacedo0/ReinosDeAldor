function updAllies() {
  for (const a of ALLY) {
    if (a.ah || a.pm) continue;
    if (a.moving && now - a.mt >= a.dur) a.moving = false;
    const t = (P.tgt && P.tgt.hp > 0 ? P.tgt : null) || nearest(a, 7)[0];
    if (!a.moving && now - a.lastStep > (a.spd || 300)) {
      a.lastStep = now;
      if (t && !alcanca(a, t, a.rng || 1)) stepToward(a, t.x, t.y, a.spd || 260);
      else if (!t && cheb(a, P) > 2) stepToward(a, P.x, P.y, a.spd || 260);
    }
    if (t && alcanca(a, t, a.rng || 1) && now - a.lastAtk > 1100) { a.lastAtk = now; a.atkT = now; face(a, t); const pct = a.pct; if (a.orb) { const hit = () => { if (t.hp > 0) { const r = rollDmg(pct / 100, { summ: 1 }); dmgMon(t, r.v, { col: a.aura, small: 1, ls: false }) } }; shot(a, t, { pal: a.orb, head: HEAD.orbe(4), spd: .32 }, (x, y) => { boom(x, y, a.orb, SPG[a.orb] || 'estrela', '', .5); hit() }) } else setTimeout(() => { if (t.hp > 0) { const r = rollDmg(pct / 100, { summ: !a.pet }); dmgMon(t, r.v, { col: a.aura || '#cfe8ff', small: 1, ls: false }); const [x, y] = ecen(t); burst(x, y, { n: 6, col: a.aura || '#fff', spd: 100, life: 300, size: 5 }) } }, 150) }
  }
  if (PET && PET.trail && Math.random() < .35) { const [x, y] = ecen(PET); part({ x: x + rnd(-8, 8), y: y + rnd(-4, 10), vy: rnd(-30, -10), life: 700, s0: rnd(3, 6), col: PET.aura }) }
  ALLY = ALLY.filter(a => a.pet || a.ah || now < a.end);
}
/* pet: evolui nos níveis de PET_EVOLVE (fica maior, muda de cor e ganha aura) */
function petStage(o) { return o ? PET_EVOLVE.filter(l => o.lvl >= l).length : 0 }
function petForm(p, o) { const ev = Math.min(petStage(o), o && o.forma != null ? o.forma : 9); return ev }
function petName(p, o) { const ev = petForm(p, o); return ev && p.formas ? p.formas[ev - 1] : p.n }
function petSprite(p, o) { const S = spr(p.spr), ev = petForm(p, o); if (ev && p.cores && S.img) S.img = tintSheet(S.img, p.cores[ev - 1], [0, .35, .5, .55][ev]); return S }
function spawnPet() {
  if (typeof olHello === 'function') setTimeout(olHello, 0);
  ALLY = ALLY.filter(a => !a.pet); PET = null; const id = CH.pets.active; if (!id) { if (typeof partySpawn === 'function') partySpawn(); return } const p = PETS.find(x => x.id === id), o = CH.pets.owned[id]; if (!p || !o) return;
  const ev = petForm(p, o);
  PET = ent({ kind: 'a', pet: 1, x: P.x, y: P.y + 1, spr: petSprite(p, o), scale: 1 + ev * .15, aura: ev ? (p.cores ? p.cores[ev - 1] : '#ffd166') : null, trail: ev >= 3, pct: p.dmg + o.lvl, lastAtk: 0, lastStep: 0, spd: 240 });
  if (isBlk(PET.x, PET.y)) { PET.x = P.x; PET.y = P.y } ALLY.push(PET); if (typeof partySpawn === 'function') partySpawn();
  ensureSprites([p.spr]).then(() => { if (PET) PET.spr = petSprite(p, o) });
}
function updCitizens() {
  for (const c of CITIZ) { if (c.moving && now - c.mt >= c.dur) c.moving = false; if (!c.moving && now - c.lastStep > 900 + Math.random() * 1600) { c.lastStep = now; const [dx, dy] = pick(D4), nx = c.x + dx, ny = c.y + dy, R = c.roam; if (nx >= R[0] && nx <= R[2] && ny >= R[1] && ny <= R[3] && !blocked(nx, ny, c)) move(c, nx, ny, 420) } }
}
