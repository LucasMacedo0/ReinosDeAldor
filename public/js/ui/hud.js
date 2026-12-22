/* ---------------- HUD ---------------- */
function setNpcList() { const L = MAP && MAP.kind === 'city' ? NPCE : []; $('npcL').innerHTML = (L.length > 6 ? '<input id="npcQ" placeholder="Buscar NPC…" autocomplete="off">' : '') + L.map((n, i) => `<button data-n="${i}" title="Clique para ir até ${esc(n.n)}"><b>${esc(n.n)}</b>: ${esc(n.role)}<i class="nd" data-nd="${i}"></i></button>`).join(''); const q = $('npcQ'); if (q) { q.oninput = () => { const v = q.value.toLowerCase(); $('npcL').querySelectorAll('[data-n]').forEach(b => b.hidden = v && !b.textContent.toLowerCase().includes(v)) }; q.onkeydown = e => e.stopPropagation() } }
function npcDist() { if (!P || !MAP || MAP.kind !== 'city') return; document.querySelectorAll('#npcL [data-nd]').forEach(el => { const n = NPCE[+el.dataset.nd]; if (n) { const d = cheb(P, n); el.textContent = P.talk === n ? '➜' : d <= 1 ? 'aqui' : d + 'm' } }) }
$('npcL').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) walkToNpc(NPCE[+b.dataset.n]) });
$('npcT').addEventListener('click', () => { $('side').classList.toggle('min'); $('npcT').textContent = $('side').classList.contains('min') ? 'mostrar' : 'ocultar' });
function uiTopIcons() { document.querySelectorAll('#top [data-i]').forEach(s => { if (!s.firstChild) s.innerHTML = ic(s.dataset.i) }) }
function uiMapChanged() { uiTopIcons(); const d = MAP.kind === 'dungeon'; if (typeof uiHouseBar === 'function') uiHouseBar(); $('npcBox').hidden = d; $('runBox').hidden = !d; setNpcList(); uiMode(); buildMini(); $('bossbar').hidden = true }
function uiMode() { if (!RUN) return; $('mManual').setAttribute('aria-pressed', RUN.mode === 'manual'); $('mIdle').setAttribute('aria-pressed', RUN.mode === 'idle') }
$('mManual').addEventListener('click', () => { setMode('manual'); uiMode() }); $('mIdle').addEventListener('click', () => { setMode('idle'); uiMode() });
$('runExit').addEventListener('click', () => leaveRun());
function uiSkills() {
  if (!CH) return; const C = CLASSES[CH.cls];
  $('slots').innerHTML = skillList().map((s, i) => { if (!s) return `<button class="sl empty" data-s="${i}" title="Espaço vazio — monte em Habilidades"><span class="k">${(i + 1) % 10}</span><i class="cd"></i><span class="cs"></span></button>`; const lock = s.lvl > CH.lvl, sp = C.specs.find(x => x.id === s.tag), col = sp ? sp.c : '#f2d488', fav = s.tag === CH.spec;
    return `<button class="sl${lock ? ' lock' : ''}${fav ? ' fav' : ''}" data-s="${i}" title="${esc(s.n)} — ${esc(s.desc)}${lock ? ' (nível ' + s.lvl + ')' : ''}"><span class="k">${(i + 1) % 10}</span><span style="color:${col}">${ic(s.i)}</span>${lock ? `<span class="lk">${s.lvl}</span>` : ''}<i class="cd"></i><span class="cs"></span></button>` }).join('') +
    `<span class="sep"></span><button class="sl pot" data-p="h" title="Poção de vida (Q)"><span class="k">Q</span><span style="color:#ff5a5a">${ic('health-potion')}</span><span class="n" id="ph">0</span></button><button class="sl pot" data-p="m" title="Poção de mana (E)"><span class="k">E</span><span style="color:#5aa0ff">${ic('magic-potion')}</span><span class="n" id="pm">0</span></button>`;
}
$('slots').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) castSkill(+b.dataset.s); else if (b.dataset.p) usePot(b.dataset.p) });
let lastUi = 0, miniCnv = null;
function buildMini() {
  if (!MAP) return; if (MAP.kind === 'city') { miniCnv = null; return }
  const c = document.createElement('canvas'); c.width = MAP.W * 3; c.height = MAP.H * 3; const g = c.getContext('2d');
  for (let y = 0; y < MAP.H; y++) for (let x = 0; x < MAP.W; x++) { g.fillStyle = MAP.blk[y * MAP.W + x] ? '#0c0b10' : '#4a4658'; g.fillRect(x * 3, y * 3, 3, 3) }
  miniCnv = c;
}
function uiTick() {
  if (SCREEN === 'chars') { document.querySelectorAll('#cList canvas').forEach(c => drawPreview(c, c._img, 0, now)) }
  if (SCREEN === 'create' && CR && CR.img) drawPreview($('crPv'), CR.img, CR.dir, now, 1);
  if (SCREEN !== 'game' || !CH || !P || now - lastUi < 100) return; lastUi = now;
  if (TUTS.lx !== undefined && (TUTS.lx !== P.x || TUTS.ly !== P.y)) TUTS.moved++; TUTS.lx = P.x; TUTS.ly = P.y; tutTick(); if (now - (TUTS.st || 0) > 1000) { TUTS.st = now; uiStory() }
  const S = STATS, C = S.C;
  $('bname').innerHTML = `${esc(CH.name)}<small>${C.nome} · ${S.spec.n}</small>`; $('blvl').textContent = 'Nível ' + fmt(CH.lvl);
  $('hpb').style.width = (100 * Math.max(0, P.hp) / S.mhp) + '%'; $('hpt').textContent = `${fmt(Math.max(0, P.hp))} / ${fmt(S.mhp)}${P.shield > 0 ? '  (+' + fmt(P.shield) + ')' : ''}`;
  $('mpb').style.width = (100 * P.mp / S.mmp) + '%'; $('mpt').textContent = `${C.res} ${fmt(P.mp)} / ${fmt(S.mmp)}`;
  const need = xpFor(CH.lvl); $('xpb').style.width = (100 * CH.xp / need) + '%'; $('xpt').textContent = `${(100 * CH.xp / need).toFixed(1).replace('.', ',')}%`;
  $('gold').textContent = fmt(CH.gold); $('gems').textContent = fmt(Object.values(CH.gems).reduce((a, b) => a + b, 0));
  const ph = $('ph'), pm = $('pm'); if (ph) { ph.textContent = fmt(CH.ph); pm.textContent = fmt(CH.pm) }
  skillList().forEach((s, i) => { const b = document.querySelector(`#slots [data-s="${i}"]`); if (!b || !s) return; const left = (P.cds[s.id] || 0) - now, cd = cdOf(s); b.querySelector('.cd').style.height = (left > 0 ? 100 * left / cd : 0) + '%'; b.querySelector('.cs').textContent = left > 0 ? Math.ceil(left / 1000) : ''; b.classList.toggle('off', P.mp < s.mp * (1 + CH.lvl * .02)) });
  if (CH.lvl >= 2 && skillList().some(s => s && s.lvl <= CH.lvl && document.querySelector(`#slots [data-s="${skillList().indexOf(s)}"].lock`))) uiSkills();
  const t = P.tgt, tf = $('tf'); if (t && !t.boss) { tf.hidden = false; $('tfn').textContent = t.dummy ? t.M.n : `${t.M.n} · nível ${fmt(t.lvl)}`; $('tfn').style.color = nameCol(t); $('tfb').style.width = (100 * t.hp / t.mhp) + '%'; $('tfh').textContent = t.dummy ? '∞' : fmt(t.hp) } else tf.hidden = true;
  if (RUN) {
    $('runN').textContent = RUN.d.nome; $('runF').textContent = `Andar ${RUN.floor} · nível ${fmt(monLevel())}`;
    const bossF = RUN.floor % 10 === 0 && !RUN.d.mina; $('runP').style.width = bossF ? '100%' : (100 * RUN.kills / RUN.fi.kills) + '%'; $('runPt').textContent = RUN.d.mina ? `${MINE_LAYERS[RUN.floor - 1].n} · ${RUN.floor < 10 ? 'desça pela escada' : 'fundo da mina'}` : bossF ? 'Derrote o chefe!' : `${RUN.kills} / ${RUN.fi.kills} monstros · ${RUN.fi.nome}`;
    const hrs = Math.max(1 / 60, (Date.now() - RUN.t0) / 3600e3); $('runS').innerHTML = `<span>${fmt(RUN.killsTotal)} abates</span><span class="gold">${fmt(RUN.gold / hrs)} ouro/h</span><span class="xp">${fmt(RUN.xp / hrs)} xp/h</span>`;
    const b = RUN.boss; if (b && b.hp > 0) { $('bossbar').hidden = false; $('bbN').textContent = `${b.M.n} · nível ${fmt(b.lvl)}`; $('bbF').style.width = (100 * b.hp / b.mhp) + '%'; $('bbT').textContent = `${fmt(b.hp)} / ${fmt(b.mhp)}` } else $('bossbar').hidden = true;
  }
  const h = gameHour(); $('clock').innerHTML = MAP.kind === 'city' ? `${ic(h >= 6 && h < 18 ? 'sun' : 'moon')}${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}${WX.type !== 'clear' ? ' · ' + (WX.type === 'rain' ? 'chuva' : 'neve') : ''}` : '';
  drawMini(); dpsTick(); mineHud(); arenaHud(); npcDist();
  const dl = CH.daily && CH.daily.list.some(m => m.prog >= m.goal && !m.claimed) || CH.weekly && CH.weekly.list.some(m => m.prog >= m.goal && !m.claimed) || (CH.login && !CH.login.claimed);
  $('qDot').hidden = !dl; $('wDot').hidden = !(wheelPoints(CH.lvl) - spentPts() > 0);
}
function drawMini() {
  const m = $('mini'), g = m.getContext('2d'); g.imageSmoothingEnabled = true; g.fillStyle = '#000'; g.fillRect(0, 0, m.width, m.height);
  if (MAP.kind === 'city') { const s = 4, vwT = Math.min(MAP.W, m.width / 3), vhT = Math.min(MAP.H, m.height / 3); const x0 = clamp(P.x - vwT / 2, 0, MAP.W - vwT), y0 = clamp(P.y - vhT / 2, 0, MAP.H - vhT); g.drawImage(MAP.mini || A.cityMini, x0 * s, y0 * s, vwT * s, vhT * s, 0, 0, m.width, m.height); g.fillStyle = '#f2d488'; for (const n of NPCE) g.fillRect((n.x - x0) * 3 - 1, (n.y - y0) * 3 - 1, 4, 4); g.fillStyle = '#fff'; g.fillRect((P.x - x0) * 3 - 2, (P.y - y0) * 3 - 2, 5, 5) }
  else if (miniCnv) { const sc = Math.min(m.width / miniCnv.width, m.height / miniCnv.height); const ox = (m.width - miniCnv.width * sc) / 2, oy = (m.height - miniCnv.height * sc) / 2; g.drawImage(miniCnv, ox, oy, miniCnv.width * sc, miniCnv.height * sc); g.fillStyle = '#ff4d4d'; for (const mo of MONS) g.fillRect(ox + mo.x * 3 * sc, oy + mo.y * 3 * sc, mo.boss ? 6 : 3, mo.boss ? 6 : 3); g.fillStyle = '#9fd0ff'; if (MAP.exit) g.fillRect(ox + MAP.exit[0] * 3 * sc - 1, oy + MAP.exit[1] * 3 * sc - 1, 5, 5); g.fillStyle = '#fff'; g.fillRect(ox + P.x * 3 * sc - 2, oy + P.y * 3 * sc - 2, 5, 5) }
}
document.querySelectorAll('#top [data-m]').forEach(b => b.addEventListener('click', () => ({ menu: openMenu, bag: openBag, wheel: openWheel, quest: openMissions, pets: () => openPets(), prof: () => openProf(), map: openMap, dung: openDungeons, travel: openTravel, arena: () => openArena(), party: () => openParty(), skills: () => openSkills(), more: () => openMore() })[b.dataset.m]()));

/* celular: os botões que não cabem no topo ficam aqui */
function openMore() {
  const L = [['quest', 'scroll-unfurled', 'Missões', openMissions], ['skills', 'spell-book', 'Habilidades', () => openSkills()], ['pets', 'paw', 'Pets', () => openPets()], ['prof', 'mining', 'Profissões', () => openProf()], ['map', 'treasure-map', 'Mapa', openMap], ['travel', 'magic-portal', 'Viagem', openTravel], ['party', 'triple-yin', 'Grupo', () => openParty()], ['mine', 'ore', 'Minas', () => openMines()]];
  openWin('Mais', `<div class="mgrid">${L.map(([k, i, n]) => `<button data-mo="${k}">${ic(i)}<span>${n}</span></button>`).join('')}</div>`, { after: b => b.querySelectorAll('[data-mo]').forEach(x => x.onclick = () => L.find(g => g[0] === x.dataset.mo)[3]()) });
}
/* desempenho: os textos do HUD só são reescritos quando mudam (antes eram refeitos 10x por segundo) */
(function () {
  const dH = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'), dT = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  for (const id of ['bbN','bbT','blvl','bname','clock','gems','gold','hpt','mpt','runF','runN','runPt','runS','tfh','tfn','xpt']) { const e = document.getElementById(id); if (!e || e._memo) continue; e._memo = 1; let last = null;
    Object.defineProperty(e, 'innerHTML', { configurable: true, get() { return dH.get.call(e) }, set(v) { const k = 'h' + v; if (k === last) return; last = k; dH.set.call(e, v) } });
    Object.defineProperty(e, 'textContent', { configurable: true, get() { return dT.get.call(e) }, set(v) { const k = 't' + v; if (k === last) return; last = k; dT.set.call(e, v) } }) }
})();
