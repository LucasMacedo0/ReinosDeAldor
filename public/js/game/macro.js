/* =====================================================================
   MACRO E ALVO
   · Macro: o jogador escolhe as habilidades e a ordem; ligado, o herói vai
     usando a primeira que estiver pronta, até desligar (tecla X ou botão).
   · Alvo: clique com folga em volta do monstro, Tab passa pelos inimigos
     do mais perto ao mais longe, V pega o mais perto, e o próximo alvo é
     escolhido sozinho quando o atual morre.
   ===================================================================== */
const MACRO = { on: false, t: 0, seen: [] };
function macOf() { CH.set.macro = CH.set.macro || {}; return CH.set.macro[CH.spec] || (CH.set.macro[CH.spec] = { sk: specSkills().filter(s => !['heal', 'hot'].includes(s.k)).slice(0, 4).map(s => s.id), atk: 1, heal: 60, pot: 40 }) }
function toggleMacro(v) { if (!CH) return; const on = v === undefined ? !MACRO.on : v; if (on && !macOf().sk.length) { openMacro(); return } MACRO.on = on; log(on ? 'Macro ligado. Aperte X para desligar.' : 'Macro desligado.', on ? 'b' : 'w'); sfx('click'); qkDots() }
const macFoe = m => m.hp > 0 && (!m.dummy || P.tgt === m);
function macroTick() {
  if (!MACRO.on || !P || P.dead || !MAP || (RUN && RUN.mode === 'idle') || now - MACRO.t < 180) return; MACRO.t = now; const M = macOf(), S = STATS, sk = specSkills();
  if (M.pot && P.hp < S.mhp * M.pot / 100 && !inPvp()) usePot('h', 1);
  let t = P.tgt && P.tgt.hp > 0 ? P.tgt : null; if (!t && M.atk) { t = nearest(P, 9, 1, macFoe)[0] || null; if (t && !held.length && !P.path) { P.tgt = t; P.follow = true } }
  const foe = t && cheb(P, t) <= 9; if (P.moving && S.C.range > 1 && held.length) return;
  for (const id of M.sk) { const s = sk.find(q => q.id === id); if (!s || s.lvl > CH.lvl || (P.cds[s.id] || 0) > now) continue;
    if (['heal', 'hot', 'shield'].includes(s.k) ? P.hp > S.mhp * M.heal / 100 || (s.k === 'shield' && (P.shield > 0 || !foe)) : !foe) continue;
    if (s.healPct && !foe) continue; if (castSkill(s, 1)) return }
}
function openMacro() {
  if (!CH) return; const M = macOf(), L = specSkills().filter(s => s.lvl <= CH.lvl), sel = M.sk.map(id => L.find(s => s.id === id)).filter(Boolean), rest = L.filter(s => !M.sk.includes(s.id)), col = (CLASSES[CH.cls].specs.find(x => x.id === CH.spec) || {}).c;
  const it = (s, i) => `<div class="mci"><span class="ski" style="color:${col}">${skIc(s)}</span><b>${i != null ? i + 1 + '. ' : ''}${esc(s.n)}</b>${i != null ? `<button class="sbtn" data-mu="${s.id}" ${i ? '' : 'disabled'} aria-label="Subir">▲</button><button class="sbtn" data-md="${s.id}" ${i < sel.length - 1 ? '' : 'disabled'} aria-label="Descer">▼</button><button class="sbtn" data-mr="${s.id}" aria-label="Tirar">✕</button>` : `<button class="gbtn" data-ma="${s.id}">Usar</button>`}</div>`;
  openWin('Macro de habilidades', `<p class="mut">Com o macro ligado, seu herói usa a primeira habilidade pronta desta lista, de cima para baixo. Curas e escudos esperam a sua vida baixar. Tecla <b>${keyLabel(keyOf('macro'))}</b> liga e desliga.</p>
    <div class="acts"><button class="gbtn big" id="mcT">${MACRO.on ? '■ Desligar macro' : '▶ Ligar macro'}</button></div><div class="mcw"><div><h4>Usar nesta ordem</h4>${sel.map(it).join('') || '<p class="mut">Escolha habilidades ao lado.</p>'}</div><div><h4>Outras habilidades</h4>${rest.map(s => it(s)).join('') || '<p class="mut">Todas já estão no macro.</p>'}</div></div>
    <h4>Opções</h4><label class="row"><div>Procurar alvo sozinho<small>Vai até o inimigo mais perto</small></div><input type="checkbox" id="mcA" ${M.atk ? 'checked' : ''}></label>
    <label class="row"><div>Curar quando a vida estiver abaixo de</div><select id="mcH">${[90, 80, 70, 60, 50, 40, 30].map(v => `<option value="${v}" ${M.heal === v ? 'selected' : ''}>${v}%</option>`).join('')}</select></label>
    <label class="row"><div>Beber poção de vida abaixo de</div><select id="mcP">${[0, 60, 50, 40, 30, 20].map(v => `<option value="${v}" ${M.pot === v ? 'selected' : ''}>${v ? v + '%' : 'não usar'}</option>`).join('')}</select></label>`, { wide: 1, after: b => {
      const on = (q, f) => b.querySelectorAll(q).forEach(x => x.onclick = () => { f(x); saveAcct(); openMacro() }), mv = (id, d) => { const i = M.sk.indexOf(id), j = i + d; if (j >= 0 && j < M.sk.length) [M.sk[i], M.sk[j]] = [M.sk[j], M.sk[i]] };
      M.sk = sel.map(s => s.id); on('[data-ma]', x => M.sk.push(x.dataset.ma)); on('[data-mr]', x => M.sk = M.sk.filter(i => i !== x.dataset.mr)); on('[data-mu]', x => mv(x.dataset.mu, -1)); on('[data-md]', x => mv(x.dataset.md, 1));
      b.querySelector('#mcT').onclick = () => { toggleMacro(); if (MACRO.on) uiCloseAll(); else openMacro() }; b.querySelector('#mcA').onchange = e => M.atk = e.target.checked ? 1 : 0; b.querySelector('#mcH').onchange = e => M.heal = +e.target.value; b.querySelector('#mcP').onchange = e => M.pot = +e.target.value;
    } });
}
/* ---------- alvo ---------- */
const foesNear = (d = 10) => MONS.filter(m => m.hp > 0 && cheb(P, m) <= d).sort((a, b) => (a.dummy ? 50 : 0) - (b.dummy ? 50 : 0) + Math.hypot(P.x - a.x, P.y - a.y) - Math.hypot(P.x - b.x, P.y - b.y));
function setTarget(m) { if (!m) return; P.tgt = m; P.follow = true; P.path = null; goal = null; P.talk = null; m.selT = now }
nextTarget = function (back) { if (!P) return; const L = foesNear(); if (!L.length) return; MACRO.seen = MACRO.seen.filter(m => L.includes(m)); if (back === 1) { MACRO.seen.pop(); const p = MACRO.seen[MACRO.seen.length - 1]; if (p) return setTarget(p) } let n = L.find(m => m !== P.tgt && !MACRO.seen.includes(m)); if (!n) { MACRO.seen = P.tgt ? [P.tgt] : []; n = L.find(m => m !== P.tgt) || L[0] } MACRO.seen.push(n); setTarget(n) };
function nearTarget() { const m = foesNear()[0]; if (m) { MACRO.seen = [m]; setTarget(m) } }
/* o monstro embaixo do ponteiro, com folga (escolhe o mais perto do clique) */
function monAt(wx, wy, slack = 8) { let best = null, bd = 1e9; for (const m of MONS) { if (m.hp <= 0) continue; const [x, y] = pos(m), s = m.scale || 1, h = Math.max(34, Math.min(90, spriteTop(m))), dx = Math.max(0, Math.abs(wx - x - 16) - 15 * s), dy = wy > y + T ? wy - y - T : wy < y + T - h ? y + T - h - wy : 0, d = Math.hypot(dx, dy); if (d <= slack && d + Math.abs(wx - x - 16) * .02 < bd) { best = m; bd = d + Math.abs(wx - x - 16) * .02 } } return best }
const HOV = { m: null };
cv.addEventListener('pointermove', e => { if (!P || !MAP || SCREEN !== 'game' || (typeof CE !== 'undefined' && CE.on)) { HOV.m = null; return } const r = cv.getBoundingClientRect(), wx = camX + (e.clientX - r.left) / zoom, wy = camY + (e.clientY - r.top) / zoom; HOV.m = monAt(wx, wy, 6); cv.style.cursor = HOV.m ? 'crosshair' : '' });
/* marca do alvo: quatro cantos que giram e uma seta */
function drawTarget(c, m, hover) { const [x, y] = pos(m), s = m.scale || 1, cx = x + 16, cy = y + 28, r = 17 * s, k = hover ? .55 : 1, pop = m.selT ? Math.max(0, 1 - (now - m.selT) / 220) * 10 : 0; c.save(); c.globalAlpha = k; c.translate(cx, cy); c.scale(1, .45); c.rotate(hover ? 0 : now / 1400); c.lineWidth = 3; for (const [w, col] of [[5, 'rgba(0,0,0,.65)'], [2.6, hover ? '#ffe08a' : m.wb || m.boss ? '#ff6ae0' : '#ff5a4a']]) { c.strokeStyle = col; c.lineWidth = w; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, r + pop, i * Math.PI / 2 + .3, i * Math.PI / 2 + 1.27); c.stroke() } } c.restore() }
/* fim do alvo atual: pega sozinho quem está mais perto */
function autoTarget() { if (!P || P.dead || !CH || CH.set.autoTgt === false || (RUN && RUN.mode === 'idle')) return; if (P.lastTgt && P.lastTgt.hp <= 0 && !P.tgt) { const m = foesNear(STATS.C.range > 1 ? 7 : 4).find(q => !q.dummy); P.lastTgt = null; if (m && !held.length && !(P.path && P.path.length)) setTarget(m) } if (P.tgt) P.lastTgt = P.tgt }
