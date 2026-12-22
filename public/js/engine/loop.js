/* ---------------- laço ---------------- */
let last = performance.now(), VT = performance.now();
function frame(t) {
  gfxTick(t);
  const rd = Math.min(50, t - last); last = t; VT += rd * ADMF.ts; now = VT; dt = Math.min(250, rd * ADMF.ts); if (ADMF.infmp && P && STATS) P.mp = STATS.mmp;
  if (CH && P && MAP) {
    if (now - lastStat > 1000) { lastStat = now; calcStats(CH) }
    if (RUN) { if (!RUN.bossAlive || MONS.length < 4) { if (now > RUN.spawnT && MONS.length < maxMon()) { RUN.spawnT = now + 550; spawnMon() } } }
    macroTick(); autoTarget(); updMonsters(); updArena(); updPlayer(); updAllies(); if (typeof updParty === 'function') updParty(); updZones(); updTele(); updCitizens(); updFishing();
    if (Date.now() - lastSave > 10000) { lastSave = Date.now(); saveAcct() }
  }
  updFX(dt); updWeather(); render(); drawTitle(); drawFishUI(); uiTick();
  requestAnimationFrame(frame);
}
