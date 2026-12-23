/* ---------------- laço ---------------- */
let titT = 0, last = performance.now(), VT = performance.now();
function frame(t) {
  if (CLOUD.halt) return;   // conta aberta em outro lugar: o jogo para aqui
  gfxTick(t); if (ZOOM.z !== ZOOM.al) { ZOOM.z += (ZOOM.al - ZOOM.z) * .22; if (Math.abs(ZOOM.z - ZOOM.al) < .004) ZOOM.z = ZOOM.al; zoomTela() }
  const rd = Math.min(50, t - last); last = t; VT += rd * ADMF.ts; now = VT; dt = Math.min(250, rd * ADMF.ts); if (ADMF.infmp && P && STATS) P.mp = STATS.mmp;
  if (CH && P && MAP) {
    if (now - lastStat > 1000) { lastStat = now; calcStats(CH) }
    if (RUN) { if (!RUN.bossAlive || MONS.length < 4) { if (now > RUN.spawnT && MONS.length < maxMon()) { RUN.spawnT = now + 550; spawnMon() } } }
    macroTick(); autoTarget(); updMonsters(); updArena(); updPlayer(); updAllies(); if (typeof updParty === 'function') updParty(); updZones(); updTele(); updCitizens(); updFishing();
    if (Date.now() - lastSave > 10000) { lastSave = Date.now(); saveAcct() }
  }
  drawTitle(); if (SCREEN === 'login' || SCREEN === 'chars') { if (SCREEN === 'chars') uiTick(); setTimeout(() => requestAnimationFrame(frame), 90); return }   // imagem parada: quase nada para fazer
  updFX(dt); updWeather(); if (SCREEN === 'game' || t - titT >= 48) { titT = t; if (MAP) render() } drawFishUI();
  uiTick();
  requestAnimationFrame(frame);
}
