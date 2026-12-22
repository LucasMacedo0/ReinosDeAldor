/* ---------------- laço ---------------- */
let titT = 0, last = performance.now(), VT = performance.now();
function frame(t) {
  gfxTick(t);
  const rd = Math.min(50, t - last); last = t; VT += rd * ADMF.ts; now = VT; dt = Math.min(250, rd * ADMF.ts); if (ADMF.infmp && P && STATS) P.mp = STATS.mmp;
  if (CH && P && MAP) {
    if (now - lastStat > 1000) { lastStat = now; calcStats(CH) }
    if (RUN) { if (!RUN.bossAlive || MONS.length < 4) { if (now > RUN.spawnT && MONS.length < maxMon()) { RUN.spawnT = now + 550; spawnMon() } } }
    macroTick(); autoTarget(); updMonsters(); updArena(); updPlayer(); updAllies(); if (typeof updParty === 'function') updParty(); updZones(); updTele(); updCitizens(); updFishing();
    if (Date.now() - lastSave > 10000) { lastSave = Date.now(); saveAcct() }
  }
  /* entrada e lista de personagens: a cidade fica escondida atrás do castelo, então nem é desenhada; o castelo anda a 20 quadros */
  if (SCREEN === 'login' || SCREEN === 'chars') { if (t - titT >= 48) { drawTitle(Math.min(120, t - titT)); titT = t } }
  else { updFX(dt); updWeather(); if (SCREEN === 'game' || t - titT >= 48) { titT = t; if (MAP) render() } drawTitle(0); drawFishUI() }
  uiTick();
  requestAnimationFrame(frame);
}
