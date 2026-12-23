/* =====================================================================
   ESQUIVA (v56) — um passo rápido que evita o golpe.
   Vale em todo lugar: dungeons, chefes, arena, duelo e PvP online.
   Vai na direção em que você anda (ou para longe do alvo) e volta em 6 s.
   ===================================================================== */
const ESQ = { cd: 6000, dur: 480, passos: 3 };
const esquivando = () => !!P && (P.esqT || 0) > now;
function esquiva() {
  if (!P || P.dead || !uiPlaying()) return; const falta = (P.esqCd || 0) - now; if (falta > 0) return; if (P.presoT > now) return;
  const hd = held.length ? KD[held[held.length - 1]] : null, h2 = held.length > 1 ? KD[held[held.length - 2]] : null, al = P.tgt, d = hd ? [hd[0] || (h2 ? h2[0] : 0), hd[1] || (h2 ? h2[1] : 0)] : P.path && P.path.length ? [Math.sign(P.path[0].x - P.x), Math.sign(P.path[0].y - P.y)] : al && cheb(P, al) < 9 ? [Math.sign(P.x - al.x), Math.sign(P.y - al.y)] : [[0, 1], [0, -1], [-1, 0], [1, 0]][P.dir];
  const [ox, oy] = efeet(P), T0 = P.tgt, de = { x: P.x, y: P.y }; if (!fuga(d[0], d[1], ESQ.passos)) { if (!fuga(-d[1], d[0], ESQ.passos)) fuga(d[1], -d[0], ESQ.passos) } P.tgt = T0; P.esqT = now + ESQ.dur; P.esqCd = now + ESQ.cd * petEsq(); P.esqDe = { x: ox, y: oy, t0: now, tx: de.x, ty: de.y }; P.slowT = 0;
  if (PT) olSend({ t: 'xz' }); else if (OL.pvp) olSend({ t: 'pa', d: { esq: 1 } }); else if (OL.rp.size) olSend({ t: 'act', s: 'esq', x: P.x, y: P.y, d: P.dir, ts: [[de.x, de.y]] }); esqFx(P, ox, oy); sfx('arrow', .5);
}
const petEsq = () => 1;
/* rastro: três sombras do herói entre o lugar de antes e o de agora, com poeira */
function esqFx(e, ox, oy) { const [nx, ny] = efeet(e), pal = PAL3[e === P ? CH.spec : e.spec] ? (e === P ? CH.spec : e.spec) : 'vento'; ePuffs(ox, oy, 6, 14, '#f3ead6', '#b9a98a', { life: 480 }); for (let i = 0; i < 3; i++) (FX.fantasma = FX.fantasma || []).push({ e, x: ox + (nx - ox) * i / 3, y: oy + (ny - oy) * i / 3, t0: now + i * 40, dur: 420 }); eSquares(ox, oy - 16, 8, pal, { v: 60, life: 420 }) }
{ const d0 = drawDecals; drawDecals = function (c) { d0(c); if (!FX.fantasma || !FX.fantasma.length) return; FX.fantasma = FX.fantasma.filter(f => now - f.t0 < f.dur); for (const f of FX.fantasma) { const k = (now - f.t0) / f.dur; if (k < 0) continue; drawSprite(c, f.e, f.x - 16, f.y - 30, .45 * (1 - k)) } c.globalAlpha = 1 } }
const esqTxt = () => { const [x, y] = ecen(P); TX.push({ x, y: y - 34, t: 'Esquivou!', c: '#9ff5e8', t0: now, big: 1 }) };
{ const h0 = hurtPlayer; hurtPlayer = function (m, atk, pierce) { if (esquivando()) return esqTxt(); return h0(m, atk, pierce) } }
{ const h0 = hurtPvp; hurtPvp = function (e, hit) { if (esquivando()) return esqTxt(); return h0(e, hit) } }
{ const s0 = olShow; olShow = function (e, id, ts) { if (id === 'esq') { if (ts && ts[0]) esqFx(e, ts[0][0] * T + 16, (ts[0][1] + 1) * T - 2); return } return s0(e, id, ts) } }
{ const r0 = pvpRemote; pvpRemote = function (d) { if (d && d.esq && OL.pvp && OL.pvp.opp) { const e = OL.pvp.opp, [x, y] = efeet(e); setTimeout(() => { if (OL.pvp && OL.pvp.opp === e) esqFx(e, x, y) }, 90) } return r0(d) } }
/* botão junto das poções (js/ui/hud.js) */
setInterval(() => { const b = $('esqB'); if (!b || !P || SCREEN !== 'game') return; const f = Math.max(0, (P.esqCd || 0) - now), t = keyLabel(keyOf('esq')), k = b.querySelector('.k'), tk = t.length > 3 ? t.slice(0, 3) : t; b.querySelector('.cd').style.height = Math.min(100, 100 * f / ESQ.cd) + '%'; poe(b.querySelector('.cs'), f > 0 ? String(Math.ceil(f / 1000)) : ''); if (k.textContent !== tk) k.textContent = tk; b.title = `Esquiva (${t}): passo rápido que evita o golpe`; if (f > 0) b._cd = 1; else if (b._cd) { b._cd = 0; b.classList.remove('pronta'); void b.offsetWidth; b.classList.add('pronta') } }, 120);
/* PvP com poder real: juntando tudo (habilidade, roubo de vida, regeneração) a cura enche no máximo 0,55% da vida por segundo, com
   uma reserva de 6%. Sem isso, heróis de nível muito alto se curavam mais do que apanhavam e a luta não acabava */
{ const u0 = updPlayer; updPlayer = function () {
    u0(); if (!P || P.dead || !STATS || !pvpReal() || !(OL.pvp || (ARN && !ARN.over))) { if (P) P.cuA = null; return } const t = now; if (P.cuA == null || P.cuM !== STATS.mhp) { P.cuA = P.hp; P.cuM = STATS.mhp; P.cuB = STATS.mhp * .06; P.cuT = t; return }
    P.cuB = Math.min(STATS.mhp * .06, P.cuB + STATS.mhp * .0055 * (t - P.cuT) / 1000); P.cuT = t; if (P.hp > P.cuA) { const g = Math.min(P.hp - P.cuA, P.cuB); P.cuB -= g; P.hp = P.cuA + g } P.cuA = P.hp } }
