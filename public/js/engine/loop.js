/* ---------------- laço ---------------- */
let titT = 0, last = performance.now(), VT = performance.now();
/* um passo do jogo, sem desenhar: usado com a janela aberta e também minimizada */
function passo(t) {
  const rd = Math.min(50, t - last); last = t; VT += rd * ADMF.ts; now = VT; dt = Math.min(250, rd * ADMF.ts); if (ADMF.infmp && P && STATS) P.mp = STATS.mmp;
  if (!(CH && P && MAP)) return;
  if (now - lastStat > 1000) { lastStat = now; calcStats(CH) }
  if (RUN) { if (!RUN.bossAlive || MONS.length < 4) { if (now > RUN.spawnT && MONS.length < maxMon()) { RUN.spawnT = now + 550; spawnMon() } } }
  macroTick(); autoTarget(); updMonsters(); updArena(); updPlayer(); updAllies(); if (typeof updParty === 'function') updParty(); updZones(); updTele(); updCitizens(); updFishing();
  if (Date.now() - lastSave > 10000) { lastSave = Date.now(); saveAcct(1) }
}
/* janela minimizada: recupera em passos de 50 ms o que passou desde a última batida */
function fundoPasso(t) {
  if (CLOUD.halt || SCREEN !== 'game') { last = t; return } if (t - last > 20000) { parado(t - last); last = t - 50 } let n = 0; while (t - last >= 50 && n++ < 40) { passo(last + 50); updFX(dt) } if (t - last > 2000) last = t;
  FX.parts.length = 0; if (FX.s3.length > 60) FX.s3.splice(0, FX.s3.length - 60); if (TX.length > 40) TX.splice(0, TX.length - 40);
}
/* o aparelho parou o jogo de verdade (celular bloqueado, PC dormindo) */
function parado(ms) { if (ms > 60000 && typeof progParado === 'function') progParado(ms) }
/* v107: um erro num quadro nunca para o jogo: o próximo quadro sempre vem */
let FALHA = 0;
function frame(t) { try { quadro(t) } catch (e) { if (FALHA++ < 5) console.error(e); setTimeout(() => requestAnimationFrame(frame), FALHA > 50 ? 200 : 16) } }
function quadro(t) {
  if (CLOUD.halt) return;   // conta aberta em outro lugar: o jogo para aqui
  if (t - last > 20000 && SCREEN === 'game') parado(t - last);
  gfxTick(t); if (ZOOM.z !== ZOOM.al) { ZOOM.z += (ZOOM.al - ZOOM.z) * .22; if (Math.abs(ZOOM.z - ZOOM.al) < .004) ZOOM.z = ZOOM.al; zoomTela() } if (typeof zoomChefe79 === 'function') zoomChefe79();
  passo(t);
  drawTitle(); if (SCREEN === 'login' || SCREEN === 'chars') { if (SCREEN === 'chars') uiTick(); setTimeout(() => requestAnimationFrame(frame), 90); return }   // imagem parada: quase nada para fazer
  updFX(dt); updWeather(); if (SCREEN === 'game' || t - titT >= 48) { titT = t; if (MAP) render() } drawFishUI();
  uiTick();
  requestAnimationFrame(frame);
}
