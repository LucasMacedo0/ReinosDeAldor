/* =====================================================================
   RAIDE E BATALHA 5×5 (online)
   O servidor (src/partidas.js) manda em tudo: vida do chefe, golpes, selos,
   torres, bandeiras e prêmio. Aqui ficam as salas, os mapas, os avisos no
   chão, o desenho do Colosso e o relatório do fim.
   PT = partida em andamento { k: 'raide' | 'batalha', id, … }
   ===================================================================== */
let PT = null; const SALA = { L: [], tab: 'raide', premio: {} };
const inRaide = () => !!(PT && PT.k === 'raide'), inBat = () => !!(PT && PT.k === 'batalha');
const TIMEC = ['#4aa8ff', '#ff5a5a'], TIMEN = ['Azul', 'Vermelho'];
const mmss = ms => { ms = Math.min(ms, 72e4); const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };

/* ---------- salas ---------- */
function openPartidas(tab) {
  if (!needNet()) return; if (tab) SALA.tab = tab; olSend({ t: 'xl' }); const me = OL.me, minha = SALA.L.find(r => r.mem.some(p => p.id === me)), k = minha ? minha.k : SALA.tab;
  const nome = r => (r.tst ? 'Teste · ' : '') + (r.k === 'raide' ? (r.n === 10 ? 'Raide · Pesadelo (10)' : 'Raide · Difícil (5)') : r.am ? 'Batalha amistosa' : 'Batalha 5×5'), chip = p => `<span class="sl-p"><b>${esc(p.name)}</b><small>${(CLASSES[p.cls] || {}).nome || ''} · nv ${fmt(p.lvl || 1)}</small>${minha && minha.mem[0].id === me && p.id !== me ? `<button data-k="${p.id}" title="Tirar da sala">✕</button>` : ''}</span>`;
  let h;
  if (minha) { const lider = minha.mem[0].id === me, falta = minha.tst ? 0 : minha.am ? (minha.mem.length < 2 || minha.mem.length % 2 ? 1 : 0) : minha.n - minha.mem.length; h = `<h4>${nome(minha)}</h4><div class="sl-g">${minha.mem.map(chip).join('')}${'<span class="sl-p vaz">Vaga aberta</span>'.repeat(Math.max(0, minha.n - minha.mem.length))}</div><p class="mut">${minha.tst ? `Sala de teste do ADM: comece com quantos quiser, sem prêmio. ${minha.k === 'raide' ? 'A vida do chefe acompanha o número de pessoas.' : 'Vocês ficam no mesmo time e robôs completam o 5×5.'}` : minha.am ? 'Times iguais: 2, 4, 6, 8 ou 10 jogadores. Não vale prêmio.' : falta > 0 ? `Faltam ${falta} jogador${falta > 1 ? 'es' : ''} de verdade. Aventureiros do computador não contam.` : 'Sala completa!'}</p><div class="acts">${lider ? `<button class="gbtn big" id="slGo">${falta ? 'Aguardando jogadores' : 'Começar'}</button>` : '<p>O líder da sala começa a partida.</p>'}<button class="sbtn" id="slSai">Sair da sala</button></div>` }
  else {
    const L = SALA.L.filter(r => r.k === k), pr = n => SALA.premio[n] ? '<small class="mut">Prêmio desta semana já recebido</small>' : '<small class="up">Prêmio da semana disponível</small>';
    h = `<div class="tabs"><button data-t="raide" aria-pressed="${k === 'raide'}">Raide do Colosso</button><button data-t="batalha" aria-pressed="${k === 'batalha'}">Batalha 5×5</button></div>` + (k === 'raide' ? `<p>O <b>Colosso Ancestral</b> só cai com gente de verdade e bem combinada. São 4 fases em 12 minutos. O time divide poucas revividas.</p>
      <div class="sl-m"><div class="sl-c"><b>5 jogadores</b><span>Difícil</span><small>800 fichas, item lendário e a Aura do Colosso</small>${pr(5)}<button class="gbtn" data-c="5">Criar sala</button></div><div class="sl-c pes"><b>10 jogadores</b><span>Pesadelo</span><small>2.500 fichas, item mítico, arma Relíquia do Colosso e título</small>${pr(10)}<button class="gbtn" data-c="10">Criar sala</button></div></div>
      <details class="sl-r"><summary>Como vencer</summary><ul><li><b>Cinco selos:</b> todos precisam estar pisados ao mesmo tempo (no Pesadelo, dois jogadores em cada).</li><li><b>Golpe dividido:</b> entre no círculo azul com o time. Quanto mais gente dentro, menos cada um sofre.</li><li><b>Cura do chefe:</b> batam juntos para interromper. Precisa de vários jogadores diferentes.</li><li><b>Linha de frente:</b> alguém forte tem que ficar perto do Colosso, senão ele joga pedras em todos.</li></ul></details>`
      : `<p>Mapa grande com lago, ruínas e muralhas. Conquiste as <b>3 torres</b>, roube a <b>bandeira</b> do outro time e chegue a <b>1.000 pontos</b> primeiro.</p><div class="sl-m"><div class="sl-c"><b>Oficial</b><span>10 jogadores</span><small>Vitória: 300 fichas. Derrota: 100 fichas</small><button class="gbtn" data-c="b">Criar sala</button></div><div class="sl-c"><b>Amistosa</b><span>2 a 10 jogadores</span><small>Times iguais, sem prêmio</small><button class="gbtn" data-c="a">Criar sala</button></div></div><p class="mut">Todos lutam no nível ${PVP_EQ_LVL}. Quem está no mesmo grupo fica no mesmo time.</p>`)
      + (isAdm() ? `<div class="sl-adm"><b>Teste do ADM</b><small>${k === 'raide' ? 'Entre sozinho ou com outro ADM. Escolha a fase e os golpes durante a luta. Sem prêmio.' : 'Você e outros ADMs no mesmo time, contra robôs. Sem prêmio.'} Quem é ADM e está no seu grupo entra na sala automaticamente.</small><div class="acts">${k === 'raide' ? '<button class="sbtn" data-z="5">Testar modo 5</button><button class="sbtn" data-z="10">Testar modo 10</button>' : '<button class="sbtn" data-z="b">Testar 5×5 com robôs</button>'}</div></div>` : '')
      + `<h4>Salas abertas</h4>${L.length ? L.map(r => `<div class="row"><div><b>${nome(r)}</b><small>Líder: ${esc(r.mem[0].name)} · ${r.mem.length}/${r.n}</small></div><button class="gbtn" data-j="${r.id}" ${r.mem.length >= r.n ? 'disabled' : ''}>Entrar</button></div>`).join('') : '<p class="mut">Nenhuma sala aberta agora. Crie a sua: todos os jogadores online recebem um aviso.</p>'}`;
  }
  openWin('Raide e Batalha', h, { id: 'partidas', after: b => {
    const snap = kk => kk === 'raide' ? null : pvpSnap(true); b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => openPartidas(x.dataset.t));
    b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { const c = x.dataset.c; olSend(c === 'a' || c === 'b' ? { t: 'xc', k: 'batalha', am: c === 'a', snap: snap('batalha') } : { t: 'xc', k: 'raide', n: +c }) });
    b.querySelectorAll('[data-z]').forEach(x => x.onclick = () => { const c = x.dataset.z; olSend(c === 'b' ? { t: 'xc', k: 'batalha', tst: 1, snap: snap('batalha') } : { t: 'xc', k: 'raide', n: +c, tst: 1 }) });
    b.querySelectorAll('[data-j]').forEach(x => x.onclick = () => { const r = SALA.L.find(q => q.id === x.dataset.j); olSend({ t: 'xj', id: x.dataset.j, snap: r && snap(r.k) }) }); b.querySelectorAll('[data-k]').forEach(x => x.onclick = () => olSend({ t: 'xk', id: +x.dataset.k }));
    const g = b.querySelector('#slGo'), s = b.querySelector('#slSai'); if (g) g.onclick = () => olSend({ t: 'xg' }); if (s) s.onclick = () => olSend({ t: 'xq' });
  } });
}

/* ---------- mapas ---------- */
function mapaRaide(m) {
  const W = 38, H = 32, rows = []; for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const ex = Math.abs(x - 18.5), canto = ex + (y < 14 ? (14 - y) * .55 : Math.max(0, y - 24) * 1.4); r += y < 5 || y > H - 2 || x < 2 || x > W - 3 || canto > 20.5 ? '#' : (x < 5 || x > W - 6) && y > 16 && y < 22 ? '~' : '.' } rows.push(r) }
  rows[28] = rows[28].slice(0, 18) + 'P' + rows[28].slice(19); const M = buildDungeon({ id: 'raide', tema: 'cripta', nome: 'Santuário do Colosso', mapa: rows }), g = M.ground.getContext('2d');
  M.objs = M.objs.filter(o => o.by > 27 * T || o.by < 7 * T); M.arena = 1; M.raide = 1; M.exit = null; M.amb = [18, 12, 30, .46]; for (let i = 0; i < W * H; i++) M.blk[i] = '#~'.includes(rows[(i / W) | 0][i % W]) ? 1 : 0;
  for (let y = 5; y <= 8; y++) for (let x = 14; x <= 23; x++) M.blk[y * W + x] = 1;
  g.save(); g.globalCompositeOperation = 'overlay'; const cx = 19 * T, cy = 9 * T; for (const [r, w] of [[11, 5], [10.4, 2], [6, 3]]) { g.strokeStyle = 'rgba(255,190,90,.55)'; g.lineWidth = w; g.beginPath(); g.ellipse(cx, cy, r * T, r * T, 0, 0, 7); g.stroke() } g.globalCompositeOperation = 'source-over';
  for (const [x, y] of m.selos) { const X = x * T + 16, Y = y * T + 18; g.fillStyle = 'rgba(20,14,26,.55)'; g.beginPath(); g.ellipse(X, Y, 58, 46, 0, 0, 7); g.fill(); g.strokeStyle = '#a88a4a'; g.lineWidth = 4; g.stroke(); g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y, 46, 36, 0, 0, 7); g.stroke(); g.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4; g.moveTo(X + Math.cos(a) * 46, Y + Math.sin(a) * 36); g.lineTo(X + Math.cos(a) * 57, Y + Math.sin(a) * 45) } g.stroke(); g.fillStyle = '#c8a45a'; g.beginPath(); g.moveTo(X, Y - 20); g.lineTo(X + 16, Y); g.lineTo(X, Y + 20); g.lineTo(X - 16, Y); g.fill(); g.fillStyle = 'rgba(20,14,26,.8)'; g.beginPath(); g.moveTo(X, Y - 11); g.lineTo(X + 8, Y); g.lineTo(X, Y + 11); g.lineTo(X - 8, Y); g.fill() } g.restore();
  M.lights = [[8, 7], [29, 7], [5, 24], [32, 24], [18, 30]].map(([x, y]) => ({ x: x * T, y: y * T, r: 260, c: [255, 170, 90], f: 1 })); M.lights.push({ x: cx, y: 7 * T, r: 380, c: [255, 176, 90], f: 1 }); M.flames = []; return M;
}
const BOBS = { boulder0: 2, mboulder0: 2, rcluster0: 2, big1: 1, oak: 1, pine0: 1, pine1: 1, crates0: 2, hay0: 1, carts0: 2, 'p:ruina': 2, 'p:muralha': 3, apple0: 1 };
function mapaBatalha(m) {
  const W = 96, H = 48, G = Array.from({ length: H }, () => Array(W).fill('a')), bl = Array.from({ length: H }, () => Array(W).fill(0)), R = rngFrom(20261222), objs = [], livre = Array.from({ length: H }, () => Array(W).fill(0));
  const pinta = (x, y, r, c, ry = r) => { for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (G[j] && G[j][i] && ((i - x) / r) ** 2 + ((j - y) / ry) ** 2 <= 1.05) { G[j][i] = c; if (c !== 'j') livre[j][i] = 1 } };
  const via = (a, b, c = 'e', l = 1.4) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t + Math.sin(t * 6.28) * 1.4; pinta(Math.round(x), Math.round(y), l, c) } };
  const [A0, B0] = m.base, [T1, T2, T3] = m.torres; pinta(48, 7, 9, 'j', 4); pinta(47, 40, 9, 'j', 4); pinta(34, 34, 5, 'j', 3); pinta(61, 13, 5, 'j', 3);
  for (const [a, b] of [[A0, T1], [T1, T2], [T2, T3], [T3, B0], [A0, [27, 38]], [[27, 38], T2], [T2, [68, 9]], [[68, 9], B0], [A0, T2], [T2, B0]]) via(a, b); for (const t of m.torres) pinta(t[0], t[1] + 1, 5, 'p', 4); for (const b of m.base) pinta(b[0], b[1], 6, 'm', 5);
  const poe = (s, x, y) => { const S = objSrc(s); if (!S) return; const o = { s, x: x * T + 16 - S.r[2] / 2, y: (y + 1) * T - 2 - S.r[3], by: (y + 1) * T }; objs.push(o); const w = BOBS[s] || 1; for (let i = 0; i < w; i++) { const X = x - ((w - 1) >> 1) + i; if (bl[y] && X >= 0 && X < W) bl[y][X] = 1 } }, cabe = (x, y, w) => { for (let j = -1; j <= 1; j++) for (let i = -w; i <= w; i++) if (!G[y + j] || !G[y + j][x + i] || livre[y + j][x + i] || G[y + j][x + i] === 'j' || bl[y + j][x + i]) return false; return true };
  /* obstáculos iguais dos dois lados (espelhados), para ninguém levar vantagem */
  const tipos = ['boulder0', 'mboulder0', 'big1', 'oak', 'pine0', 'pine1', 'p:ruina', 'p:muralha', 'p:ruina', 'crates0', 'rcluster0', 'hay0', 'p:muralha', 'apple0', 'carts0'];
  for (let n = 0, t = 0; n < 74 && t < 2600; t++) { const x = 3 + Math.floor(R() * 44), y = 3 + Math.floor(R() * (H - 5)), s = tipos[Math.floor(R() * tipos.length)], w = BOBS[s] || 1; if (cabe(x, y, w) && cabe(W - 1 - x, H - 1 - y, w)) { poe(s, x, y); poe(s, W - 1 - x, H - 1 - y); n++ } }
  for (let x = 1; x < W; x += 2) { poe(x % 4 === 1 ? 'pine0' : 'big2', x, 1); poe(x % 4 === 1 ? 'big1' : 'pine1', x, H - 1) } for (let y = 3; y < H; y += 3) { poe('pine1', 0, y); poe('pine0', W - 1, y) }
  for (let i = 0; i < 150; i++) { const x = 2 + Math.floor(R() * (W - 4)), y = 2 + Math.floor(R() * (H - 4)); if (G[y][x] === 'a' && !bl[y][x]) { const s = pick2(R, ['flowering1', 'flowering4', 'bush2', 'bush5', 'mixed3', 'tgrass1', 'flowering8']), S = objSrc(s); if (S) objs.push({ s, x: x * T + 16 - S.r[2] / 2, y: (y + 1) * T - 2 - S.r[3], by: (y + 1) * T }) } }
  for (const [x, y] of m.torres) { const S = objSrc('p:torre'); objs.push({ s: 'p:torre', x: x * T + 16 - S.r[2] / 2, y: (y + 1) * T - S.r[3], by: (y + 1) * T, occ: 1 }); for (const d of [-1, 0, 1]) bl[y][x + d] = bl[y - 1][x + d] = 1 }
  for (const [x, y] of m.base) { const S = objSrc('p:altar'); objs.push({ s: 'p:altar', x: x * T + 16 - S.r[2] / 2, y: y * T - 2 - S.r[3] + 8, by: y * T - 6 }); for (const d of [-1, 0, 1]) bl[y - 1][x + d] = 1 }
  const luz = (x, y, c, r) => ({ x: x * T + 16, y: y * T, r, c, f: 1 }), M = buildCityMap({ id: 'batalha', nome: 'Vale da Bandeira', sub: 'Batalha 5×5', icone: 'crossed-swords', W, H, piso: G.map(r => r.join('')), bloqueio: bl.map(r => r.join('')), objs, luzes: [luz(...A0, [90, 160, 255], 240), luz(...B0, [255, 110, 90], 240)], chamas: [], coleta: [], inicio: m.at, passeio: [[2, 2, 4, 4]], cidadaos: 0, clima: 'limpo', musica: 'batalha_chefe', amb: [14, 16, 40] });
  M.arena = 1; M.batalha = 1; return M;
}
const pick2 = (R, L) => L[Math.floor(R() * L.length)];

/* ---------- entrar e sair ---------- */
async function ptStart(m) {
  if (PT) { const v = PT; PT = null; if (v.k === 'batalha') { CH._pvp = 0; CH._eqLvl = 0; OL.pvp = null } }
  uiCloseAll(); uiLoading(true); try { if (!A.colosso) { [A.colosso, A.part, A.partR] = await Promise.all([img('assets/raide/colosso.webp?v=32'), img('assets/raide/batalha.webp?v=32'), json('assets/raide/batalha.json?v=32')]) } if (!A.theme.cripta) A.theme.cripta = await img('assets/dungeon/cripta.webp?v=34') } catch (e) { uiLoading(false); olSend({ t: 'xout' }); return alertWin('Não foi possível carregar a partida. Tente de novo.') } uiLoading(false);
  if (OL.dg) gClose(true); if (ARN) ARN = null; RUN = null; CH.idle = null; OL.rp.clear(); PT = { tst: m.tst, k: m.k, id: m.id, n: m.n, t0: now + m.em, fim: m.em + m.min, fimT: now, P: new Map((m.P || m.S).map(p => [p.id, { ...p, hp: 100, rv: -1 }])), ev: [], acc: 0, hpS: 1, an: { k: 'parado', t0: now }, at: m.at, m };
  if (m.k === 'raide') { MAP = mapaRaide(m) } else { PT.time = m.time; PT.pts = [0, 0]; PT.tor = m.torres.map(() => [-1, 0]); PT.band = [[0], [0]]; MAP = mapaBatalha(m); CH._pvp = 1; CH._eqLvl = PVP_EQ_LVL; OL.pvp = { bat: 1, duel: 1, oppSnap: { id: 0, atk: 1 } } }
  MONS = []; ALLY = []; CORPSES = []; ZONES = []; FX.tele = []; NPCE = []; CITIZ = []; P = null; makePlayer(m.at); P.hp = STATS.mhp; P.mp = STATS.mmp; P.dir = m.k === 'raide' ? 1 : m.time ? 2 : 3; if (m.k === 'raide') spawnPet();
  if (m.k === 'raide') { const b = ent({ kind: 'm', rd: 1, rx: 4, gig: 1, M: { n: 'Colosso Ancestral', spd: 9e9, range: 1, aspd: 9e9, boss: [] }, x: 18, y: 8, lvl: CH.lvl, hp: m.mhp, mhp: m.mhp, atk: 0, def: 0, gold: 0, xp: 0, spr: { type: 'gig', img: A.colosso }, scale: 2.2, home: { x: 18, y: 8 }, lastStep: 9e15, lastAtk: 9e15, slow: 0, dots: [], dir: 0 }); PT.boss = b; MONS.push(b); P.tgt = b }
  OL.last = ''; area = ''; uiMapChanged(); $('runBox').hidden = true; $('npcBox').hidden = true; ptPanel(); playMusic('batalha_chefe'); sfx('boss'); banner(m.k === 'raide' ? 'Colosso Ancestral' : 'Batalha 5×5', m.k === 'raide' ? `${m.n} jogadores · acorda em 6 segundos` : `Você é do time ${TIMEN[m.time]} · começa em 6 segundos`);
}
function ptSai(quieto) { if (!PT) return; const bat = inBat(); PT = null; olSend({ t: 'xout' }); if (bat) { CH._pvp = 0; CH._eqLvl = 0; OL.pvp = null } calcStats(CH); MONS = []; OL.rp.clear(); ptPanel(); $('bossbar').hidden = true; if (P) { P.dead = false; P.deadT = 0; P.shield = 0; P.tb = [] } if (!quieto) enterCity().then(() => { calcStats(CH); P.hp = STATS.mhp; P.mp = STATS.mmp }) }
{ const e0 = enterCity; enterCity = function (...a) { if (PT) ptSai(true); return e0(...a) }; const o0 = olMap; olMap = function () { return PT ? PT.id : o0() }; const s0 = startRun; startRun = async function (...a) { if (PT) return log('Saia da partida primeiro.', 'w'); return s0(...a) } }
{ const p0 = usePot; usePot = function (k, auto) { if (inBat()) { if (!auto) log('Poções não valem na batalha.', 'w'); return } return p0(k, auto) } }

/* ---------- dano ---------- */
{ const d0 = dmgMon; dmgMon = function (m, amount, o = {}) {
    if (!m || (!m.rd && !m.bt)) return d0(m, amount, o); if (!PT || now < PT.t0 || m.hp <= 0 || !P || P.dead) return 0; let v = amount;
    if (m.rd) PT.acc += amount / atkRef(); else { amount *= pvpMul('dmg'); v = amount * (1.5 * STATS.atk) / (1.5 * STATS.atk + m.def); olSend({ t: 'bk', to: m.bt, h: Math.round(amount), slow: m.slow > now && !o.dot ? 1 : 0 }); m.hp = Math.max(1, m.hp - v) }
    m.hurtT = now; const [x, y] = ecen(m); TX.push({ x: x + rnd(-1, 1) * (m.rd ? 70 : 8), y: y - (m.rd ? rnd(0, 90) : 20), t: o.crit ? fmt(v) + '!' : fmt(v), c: o.crit ? '#ffe066' : (o.col || '#ffffff'), t0: now, big: o.crit, small: o.small });
    if (o.ls !== false && !o.small && STATS.B.ls > 0) { const c = v * STATS.B.ls / 100 * (m.rd ? .35 : .6 * PVP_BAL.heal); P.hp = Math.min(STATS.mhp, P.hp + c); if (m.bt) olSend({ t: 'bl', v: c }) } return v } }
{ const h0 = healP; healP = function (pct, flat = 0) { if (!PT || !P) return h0(pct, flat); const a = P.hp; h0(pct, flat); const v = STATS.mhp * pct / 100 * pvpCuraK() + flat; if (inBat()) olSend({ t: 'bl', v: Math.round(v * (1 + STATS.B.heal / 100) * PVP_BAL.heal) }); else if (CH.cls === 'sacerdotisa' && v / STATS.mhp > .01) olSend({ t: 'xr', v: Math.min(.5, v / STATS.mhp * (1 + STATS.B.heal / 100) * CURA_ALI) }); return a } }
const RD_MIT = { guardiao: .45, guerreiro: .62, monge: .72, sacerdotisa: .88 };
function ptFere(v, tipo) {
  if (!P || P.dead || ADMF.god) return; v *= STATS.mhp * (RD_MIT[CH.cls] || 1); const [x, y] = ecen(P); if (P.shield > 0) { const a = Math.min(P.shield, v); P.shield -= a; v -= a } if (v <= 0) return TX.push({ x, y: y - 30, t: 'absorvido', c: '#ffe08a', t0: now, small: 1 });
  P.hp -= v; P.hurtT = now; TX.push({ x: x + rnd(-6, 6), y: y - 26, t: '-' + fmt(v), c: '#ff6b6b', t0: now, big: v > STATS.mhp * .4 }); if (tipo !== 'aura') shake(5); if (P.hp <= 0) { P.hp = 0; ptMorre(); olSend({ t: 'xh', hp: 0, dead: 1 }) }
}
function ptMorre(em) { P.dead = true; P.deadT = now; P.tgt = null; P.path = null; P.tb = []; held.length = 0; PT.volta = em ? now + em * 1000 : 0; sfx('die') }
/* a cada 0,3 s manda o dano acumulado e a própria vida; na batalha liga os inimigos aos jogadores vistos */
setInterval(() => {
  if (!PT || !P || !CH) return; if (inRaide()) { if (PT.acc > 0) { olSend({ t: 'xd', d: Math.min(25, PT.acc) }); PT.acc = 0 } const h = P.dead ? 0 : P.hp / STATS.mhp; if (Math.abs(h - PT.hpS) > .015 || (h === 1 && PT.hpS !== 1)) { PT.hpS = h; if (!P.dead) olSend({ t: 'xh', hp: h }) } }
  else { if (P.shield > 0 && !PT.sh) olSend({ t: 'bs', v: Math.round(P.shield) }); PT.sh = P.shield > 0;
    for (const e of OL.rp.values()) { const q = PT.P.get(e.rid); if (!q) continue; e.mhp = q.mhp; e.hp = q.vida == null ? q.mhp : q.vida; e.time = q.time; if (q.time === PT.time) continue; const vivo = e.hp > 0 && !q.morto; e.morto = !vivo; if (vivo && !MONS.includes(e)) { Object.assign(e, { kind: 'm', bt: e.rid, def: q.def, atk: 0, dots: [], slow: 0, lastStep: 9e15, lastAtk: 9e15, M: { n: q.name, spd: 9e9, range: 1, aspd: 9e9, boss: [] } }); MONS.push(e) } else if (!vivo && MONS.includes(e)) { MONS = MONS.filter(z => z !== e); if (P.tgt === e) P.tgt = null } }
    MONS = MONS.filter(z => !z.bt || OL.rp.get(z.bt) === z) }
}, 300);
{ const r0 = remotes; remotes = function () { const L = r0(); if (!PT) return L; const Q = L.filter(e => !e.bt && !e.morto); if (inBat()) for (const k of [0, 1]) { const b = PT.band[k], [bx, by] = PT.m.base[k]; if (b[0] !== 1) Q.push(BANDS[k] = Object.assign(BANDS[k] || ent({ kind: 'q', spr: { type: 'band', k, img: 1 } }), { x: b[0] === 2 ? b[2] : bx, y: b[0] === 2 ? b[3] : by, fx: b[0] === 2 ? b[2] : bx, fy: b[0] === 2 ? b[3] : by })) } return Q } } const BANDS = [];
{ const s0 = objSrc; objSrc = function (s) { if (s[0] === 'p' && s[1] === ':') return A.partR ? { im: A.part, r: A.partR[s.slice(2)] } : null; return s0(s) } }

/* ---------- mensagens ---------- */
function ptRecv(m) {
  switch (m.t) {
    case 'xs': SALA.L = m.rooms || []; if (m.premio) SALA.premio = m.premio; if (!$('win').hidden && WINSTACK[0] === 'partidas') { const s = JSON.stringify([SALA.L, SALA.premio, SALA.tab]); if (s !== SALA.s) { SALA.s = s; const o = olSend; olSend = () => true; try { openPartidas() } finally { olSend = o } } } return true;
    case 'xn': if (m.tst) { log(`${m.from} abriu uma sala de teste (${m.k === 'raide' ? 'raide de ' + m.n : 'batalha 5×5'}). ${m.gr ? 'Você entrou junto.' : 'Entre pelo botão Raide, ao lado do mapa.'}`, 'p'); sfx('bell', .5); if (m.gr && !PT && !ARN) { SALA.tab = m.k; olSend({ t: 'xj', id: m.id, snap: m.k === 'raide' ? null : pvpSnap(true) }); openPartidas(m.k) } return true } log(`${m.from} abriu uma sala de ${m.k === 'raide' ? `raide para ${m.n} jogadores` : 'Batalha 5×5'}. Entre pelo botão Raide, ao lado do mapa.`, 'p'); sfx('bell', .5); return true;
    case 'xi': ptStart(m); return true;
    case 'bh': if (inBat()) batHp(m.L); return true;
    case 'xe': if (PT) ptEvento(m.e); return true;
    case 'xt': if (PT) ptEstado(m); return true;
    case 'xo': if (PT) ptAviso(m); return true;
    case 'xf': if (PT) ptFim(m); return true;
  } return false;
}
{ const s0 = socRecv; socRecv = function (m) { if (!ptRecv(m)) s0(m) } }
const nomeDe = id => id === OL.me ? 'Você' : (PT && PT.P.get(id) || {}).name || '?';
function anim(k) { if (PT) PT.an = { k, t0: now } }
const EVN = { impacto: '', meteoros: 'Chuva de rochas!', faixas: 'Fendas no chão: saia das faixas!', cruz: 'Cruz de lava!', anel: '', juntos: 'GOLPE DIVIDIDO: juntem-se no círculo azul!', selos: 'PISEM EM TODOS OS SELOS AO MESMO TEMPO!', cura: 'O COLOSSO ESTÁ SE CURANDO: BATAM JUNTOS!' };
function ptEvento(e) {
  e.t0 = now; PT.ev.push(e); let t = EVN[e.k]; if (e.k === 'anel') t = e.dentro ? 'Onda de choque: AFASTE-SE do Colosso!' : 'Tremor: CHEGUE PERTO do Colosso!'; if (t) ptMsg(t, ['juntos', 'selos', 'cura'].includes(e.k) ? 1 : 0); if (['juntos', 'selos', 'cura'].includes(e.k)) sfx('bell'); if (e.k === 'cura') { PT.cura = { fim: now + e.dur, p: 0, q: 0, g: e.gente }; anim('cura') } else anim(e.k === 'juntos' || e.k === 'selos' || e.k === 'meteoros' ? 'conjura' : 'ergue');
  if (e.k === 'cura' || e.k === 'selos') return; setTimeout(() => { if (!PT) return; if (e.k !== 'meteoros' && e.k !== 'juntos') anim('soco'); ptImpacto(e) }, e.dur);
}
const tc = (x, y) => [x * T + 16, y * T + 18];
function ptImpacto(e) {
  const at = (x, y, b, p = 'terra', st = 'pedra') => { const [X, Y] = tc(x, y); boom(X, Y - 14, p, 'pedra', st, b) }; shake(e.k === 'impacto' ? 7 : 11); sfx('boss', .5);
  if (e.k === 'impacto') e.c.forEach(([x, y]) => at(x, y, 1.9)); if (e.k === 'meteoros') e.c.forEach(([x, y], i) => setTimeout(() => at(x, y, 1.5, 'fogo', 'fogo'), i * 26));
  if (e.k === 'faixas') for (const v of e.v) for (let y = 11; y < 30; y += 5) at(v + 4, y + (v % 3), 2, 'fogo', 'fogo'); if (e.k === 'cruz') for (let i = 3; i < 35; i += 4) { at(i, e.y, 1.3, 'fogo', 'fogo'); if (i > 9 && i < 31) at(e.x, i, 1.3, 'fogo', 'fogo') }
  if (e.k === 'anel') { const [X, Y] = tc(18.5, 9); for (let i = 0; i < 4; i++) eShock(X, Y, (e.dentro ? 3 + i * 2.6 : 12 + i * 3) * T, 'terra', { w: 9, flat: 1, delay: i * 60 }) } if (e.k === 'juntos') { const [X, Y] = tc(e.x, e.y); eColumn(X, Y, 90, 260, 'gelo', { life: 700 }); boom(X, Y - 10, 'gelo', 'estrela', 'luz', 2.4) }
}
function ptAviso(m) {
  const eu = m.id === OL.me, r = OL.rp.get(m.id);
  switch (m.k) {
    case 'imune': PT.imune = m.v; ptMsg(m.v ? 'Teste: o time não toma dano' : 'Teste: dano normal'); ptPanel(); break; case 'limpa': PT.ev = []; PT.cura = null; PT.tonto = 0; anim('parado'); break;
    case 'dano': ptFere(m.v, m.tipo); break;
    case 'cura': if (P && !P.dead) { P.hp = Math.min(STATS.mhp, P.hp + STATS.mhp * m.v); const [x, y] = ecen(P); TX.push({ x, y: y - 34, t: '+' + fmt(STATS.mhp * m.v), c: '#86efac', t0: now }) } break;
    case 'fase': ptMsg(`FASE ${m.v}`, 1); banner(`Fase ${m.v}`, ['', '', 'O Colosso libera os selos antigos', 'O coração de lava desperta', 'Ele está em fúria: aguentem!'][m.v]); flash('#ff8a2a', .3); shake(14); anim('conjura'); sfx('evil'); break;
    case 'caiu': { const q = PT.P.get(m.id); if (q) q.rv = 9; if (r) { r.deadT = now; r.hp = 0 } log(`${nomeDe(m.id)} caiu!`, 'r'); break }
    case 'volta': { const q = PT.P.get(m.id); if (q) q.rv = -1; PT.rev = m.rev; if (r) { r.deadT = 0; r.hp = 1 } if (eu && P) { P.dead = false; P.deadT = 0; P.hp = STATS.mhp * .6; P.mp = Math.max(P.mp, STATS.mmp * .6); FXP.levelUp(P); if (PT.boss) P.tgt = PT.boss } log(`${nomeDe(m.id)} voltou! Restam ${m.rev} revividas.`, 'b'); break }
    case 'soco': anim('soco'); if (r || eu) { const [x, y] = efeet(eu ? P : r); boom(x, y - 14, 'terra', 'pedra', 'pedra', 1.1) } break; case 'pedrada': anim('soco'); ptMsg('Ninguém na linha de frente: pedras em todos!'); break;
    case 'dividiu': log(m.v ? `Golpe dividido entre ${m.v}.` : 'Ninguém segurou o golpe dividido!', m.v ? 'b' : 'r'); break;
    case 'selou': ptMsg('Selos ativados! O Colosso está caído: BATAM!', 1); anim('tonto'); PT.tonto = now + 7000; flash('#ffe08a', .35); sfx('tadaa'); for (const [x, y] of PT.m.selos) { const [X, Y] = tc(x, y); eColumn(X, Y, 40, 220, 'luz', { life: 1100 }) } break;
    case 'falhou': ptMsg('Os selos falharam!', 1); flash('#ff2020', .4); shake(16); sfx('evil'); break;
    case 'interrompeu': PT.cura = null; ptMsg('Cura interrompida! Ele está atordoado!', 1); anim('tonto'); PT.tonto = now + 5000; sfx('tadaa'); break; case 'curou': PT.cura = null; ptMsg('O Colosso se curou!', 1); anim('parado'); if (PT.boss) eColumn(...efeet(PT.boss), 120, 260, 'selvagem', { life: 900 }); break;
    case 'furia': ptMsg('FÚRIA! O tempo acabou!', 1); flash('#ff2020', .5); break;
    case 'saiu': log(`${m.name} saiu da partida.`, 'w'); PT.P.delete(m.id); OL.rp.delete(m.id); ptPanel(); break;
    /* batalha */
    case 'matou': { const q = PT.P.get(m.id), k = PT.P.get(m.por); if (q) { q.morto = 1; q.vida = 0 } if (eu && P) { P.hp = 0; ptMorre(m.em) } else if (r) { CORPSES.push({ ...r, kind: 'c', deadT: now, moving: false, bt: 0 }) } log(`${k ? nomeDe(m.por) : 'O campo'} derrotou ${eu ? 'você' : nomeDe(m.id)}.`, k && k.time === PT.time ? 'b' : 'r'); break }
    case 'nasceu': { const q = PT.P.get(m.id); if (q) { q.morto = 0; q.vida = q.mhp } if (eu && P) { P.dead = false; P.deadT = 0; P.hp = STATS.mhp; P.mp = STATS.mmp; P.x = P.fx = m.at[0]; P.y = P.fy = m.at[1]; P.moving = false; OL.last = ''; entrada(P, CH.look.en) } break }
    case 'torre': { const n = ['norte', 'do meio', 'sul'][m.i]; if (m.d < 0) log(`A torre ${n} ficou neutra.`, 'w'); else { ptMsg(`Torre ${n}: time ${TIMEN[m.d]}!`, 0, TIMEC[m.d]); sfx(m.d === PT.time ? 'quest' : 'evil', .6); const [x, y] = tc(...PT.m.torres[m.i]); eShock(x, y, 130, m.d ? 'fogo' : 'gelo', { w: 8 }); eColumn(x, y, 60, 240, m.d ? 'fogo' : 'gelo', { life: 900 }) } break }
    case 'pegou': ptMsg(`${nomeDe(m.id)} pegou a bandeira do time ${TIMEN[m.time]}!`, 1, TIMEC[1 - m.time]); sfx('bell'); break; case 'caiuband': ptMsg(`A bandeira do time ${TIMEN[m.time]} caiu no chão!`, 0, TIMEC[m.time]); break; case 'voltou': log(`A bandeira do time ${TIMEN[m.time]} voltou para a base.`, 'b'); break;
    case 'entregou': { ptMsg(`Time ${TIMEN[1 - m.time]} capturou a bandeira! +150`, 1, TIMEC[1 - m.time]); sfx(1 - m.time === PT.time ? 'tadaa' : 'evil'); const [x, y] = tc(...PT.m.base[1 - m.time]); eColumn(x, y, 80, 300, 'luz', { life: 1200 }); break }
  }
}
function ptEstado(m) {
  PT.fim = m.fim; PT.fimT = now; if (inRaide()) { if (PT.boss) { PT.boss.hp = Math.max(1, m.hp) } PT.ph = m.ph; PT.rev = m.rev; if (m.cura) { PT.cura = { ...(PT.cura || {}), p: m.cura[0], q: m.cura[1], g: m.cura[2] } } for (const [id, h, rv] of m.P) { const q = PT.P.get(id); if (q) { q.hp = h; q.rv = rv } const e = OL.rp.get(id); if (e) { e.mhp = 100; e.hp = h; if (rv >= 0 && !e.deadT) e.deadT = now; if (rv < 0) e.deadT = 0 } } }
  else { PT.pts = m.pts; PT.tor = m.tor; PT.band = m.band } ptPanel();
}
function batHp(L) {
  for (const [id, hp, sh, lento, g] of L) { const q = PT.P.get(id); if (q) q.vida = hp; if (id === OL.me) { if (P && !P.dead) { const d = P.hp - hp; P.hp = Math.min(STATS.mhp, hp); P.shield = Math.min(P.shield || 0, sh); if (lento) P.slowT = now + 900; for (const [de, v] of g) { const [x, y] = ecen(P); TX.push({ x: x + rnd(-8, 8), y: y - 26, t: '-' + fmt(v), c: '#ff6b6b', t0: now }); P.hurtT = now; if (!P.tgt) P.tgt = MONS.find(z => z.bt === de) || null } if (hp <= 0 && d > 0) P.hp = 1 } } else { const e = OL.rp.get(id); if (e) { e.hp = hp; if (g.length) e.hurtT = now } } }
}

/* ---------- desenho ---------- */
function ptMsg(t, forte, cor) { PT.msg = { t, t0: now, forte, cor } }
/* avisos no chão, por baixo dos personagens */
function ptChao(c) {
  if (!PT) return; if (inBat()) return batChao(c); PT.ev = PT.ev.filter(e => now - e.t0 < e.dur + 150); c.save();
  for (const e of PT.ev) {
    const k = clamp((now - e.t0) / e.dur, 0, 1), pul = .5 + .5 * Math.sin(now / 90), cor = (a, r = 255, g = 70, b = 40) => `rgba(${r},${g},${b},${a})`;
    const oval = (x, y, r, q = 1, C = [255, 70, 40]) => { const [X, Y] = tc(x, y); c.fillStyle = cor(.16 + .1 * pul, ...C); c.beginPath(); c.ellipse(X, Y, r * T, r * T * .8, 0, 0, 7); c.fill(); c.fillStyle = cor(.28, ...C); c.beginPath(); c.ellipse(X, Y, r * T * q, r * T * .8 * q, 0, 0, 7); c.fill(); c.strokeStyle = cor(.95, ...C.map(v => Math.min(255, v + 60))); c.lineWidth = 3; c.beginPath(); c.ellipse(X, Y, r * T, r * T * .8, 0, 0, 7); c.stroke() };
    if (e.k === 'impacto' || e.k === 'meteoros') { for (const [x, y] of e.c) { oval(x, y, e.r, k); if (e.k === 'meteoros' && k > .5) { const [X, Y] = tc(x, y), q = (k - .5) * 2; put4(c, 'meteoro', 'fogo', now / 60, X - (1 - q) * 90, Y - (1 - q) * 420 - 16, { s: 1.1 }) } } }
    else if (e.k === 'faixas') for (const v of e.v) { c.fillStyle = cor(.16 + .1 * pul); c.fillRect(v * T, 9 * T, 8 * T, 22 * T); c.fillStyle = cor(.26); c.fillRect(v * T, 9 * T, 8 * T, 22 * T * k); c.strokeStyle = cor(.8, 255, 130, 90); c.lineWidth = 3; c.strokeRect(v * T, 9 * T, 8 * T, 22 * T) }
    else if (e.k === 'cruz') { const w = (e.r * 2 + 1) * T, X = (e.x - e.r) * T, Y = (e.y - e.r) * T; c.fillStyle = cor(.2 + .14 * pul); c.fillRect(0, Y, 38 * T, w); c.fillRect(X, 5 * T, w, 27 * T); c.fillStyle = cor(.3); c.fillRect(e.x * T + 16 - 19 * T * k, Y, 38 * T * k, w) }
    else if (e.k === 'anel') { const [X, Y] = tc(18, 9), r = e.r * T; c.fillStyle = cor(.2 + .12 * pul); c.beginPath(); if (!e.dentro) c.rect(0, 0, 38 * T, 32 * T); c.ellipse(X, Y, r, r, 0, 0, 7); c.fill('evenodd'); c.strokeStyle = cor(.95, 255, 160, 90); c.lineWidth = 4; c.beginPath(); c.ellipse(X, Y, r, r, 0, 0, 7); c.stroke(); c.lineWidth = 2; c.beginPath(); c.ellipse(X, Y, e.dentro ? r * k : r + (1 - k) * 260, e.dentro ? r * k : r + (1 - k) * 260, 0, 0, 7); c.stroke() }
    else if (e.k === 'juntos') { oval(e.x, e.y, e.r, 1 - k, [60, 150, 255]); const [X, Y] = tc(e.x, e.y); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785, d = 120 + 14 * pul; c.save(); c.translate(X + Math.cos(a) * d, Y + Math.sin(a) * d * .8); c.rotate(a + Math.PI); c.fillStyle = '#9fd4ff'; c.beginPath(); c.moveTo(16, 0); c.lineTo(-8, -11); c.lineTo(-8, 11); c.fill(); c.restore() } }
    else if (e.k === 'selos') { const G = [P, ...OL.rp.values()].filter(q => q && !q.dead && !q.deadT), need = e.nec || 1; for (const [x, y] of e.sel) { const n = G.filter(q => Math.hypot(q.x - x, (q.y - y) / .8) <= 2.05).length, ok = n >= need; oval(x, y, 1.8, 1 - k, ok ? [70, 230, 120] : [255, 200, 60]); const [X, Y] = tc(x, y); c.fillStyle = ok ? '#8affb0' : '#ffe08a'; c.globalAlpha = .5; c.fillRect(X - 2, Y - 220, 4, 214); c.globalAlpha = 1 } }
  }
  c.restore();
}
function ptSeloTxt() { const e = PT && PT.ev.find(q => q.k === 'selos'), j = PT && PT.ev.find(q => q.k === 'juntos'); if (j) label('Todos aqui', ...tc(j.x, j.y - 2), '#cfe8ff', '900 15px "Nunito Sans", sans-serif'); if (!e) return; const G = [P, ...OL.rp.values()].filter(q => q && !q.dead && !q.deadT), need = e.nec || 1; for (const [x, y] of e.sel) { const n = G.filter(q => Math.hypot(q.x - x, (q.y - y) / .8) <= 2.05).length, [X, Y] = tc(x, y); label(`${Math.min(n, need)}/${need}`, X, Y - 40, n >= need ? '#8affb0' : '#ffe08a', '900 18px "Nunito Sans", sans-serif') } }
function batChao(c) {
  c.save(); PT.m.torres.forEach(([x, y], i) => { const [d, p] = PT.tor[i] || [-1, 0], [X, Y] = tc(x, y + 1), C = p < 0 ? TIMEC[0] : p > 0 ? TIMEC[1] : '#e8dcc0'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(X, Y, 4.2 * T, 4.2 * T * .8, 0, 0, 7); c.stroke(); c.lineWidth = 3; c.strokeStyle = hexA(d >= 0 ? TIMEC[d] : '#e8dcc0', .7); c.beginPath(); c.ellipse(X, Y, 4.2 * T, 4.2 * T * .8, 0, 0, 7); c.stroke(); if (p) { c.lineWidth = 7; c.strokeStyle = C; c.beginPath(); c.ellipse(X, Y, 4.2 * T, 4.2 * T * .8, 0, -1.571, -1.571 + Math.abs(p) / 100 * 6.283); c.stroke() } });
  PT.m.base.forEach(([x, y], k) => { const [X, Y] = tc(x, y); c.fillStyle = hexA(TIMEC[k], .16 + .06 * Math.sin(now / 400)); c.beginPath(); c.ellipse(X, Y, 64, 48, 0, 0, 7); c.fill(); c.strokeStyle = hexA(TIMEC[k], .8); c.lineWidth = 3; c.stroke() });
  for (const e of [P, ...OL.rp.values()]) { if (!e || e.dead || e.morto) continue; const k = e === P ? PT.time : e.time; if (k == null) continue; const [x, y] = efeet(e); c.strokeStyle = TIMEC[k]; c.lineWidth = 2; c.globalAlpha = .75; c.beginPath(); c.ellipse(x, y - 1, 14, 6, 0, 0, 7); c.stroke(); c.globalAlpha = 1 } c.restore();
}
/* pano da bandeira balançando */
function bandeira(c, x, y, k, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#5a3a20'; c.fillRect(-1.5, -46, 3, 46); c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(0, -47, 3, 0, 7); c.fill(); for (let i = 0; i < 26; i++) { const w = Math.sin(now / 160 - i * .32) * 2.4 * (i / 26); c.fillStyle = i % 26 > 23 ? '#fff4d0' : TIMEC[k]; c.globalAlpha = 1; c.fillRect(1.5 + i, -44 + w, 1.2, 18 - i * .12); c.fillStyle = 'rgba(0,0,0,.18)'; if (Math.sin(now / 160 - i * .32) > .2) c.fillRect(1.5 + i, -44 + w, 1.2, 18 - i * .12) } c.restore() }
function batTopo(c) {   // bandeiras das torres e de quem está carregando
  PT.m.torres.forEach(([x, y], i) => { const d = (PT.tor[i] || [-1])[0], X = x * T + 16, Y = (y + 1) * T - 148; if (d >= 0) bandeira(c, X, Y, d, 1.05) }); PT.band.forEach((b, k) => { if (b[0] !== 1) return; const e = b[1] === OL.me ? P : OL.rp.get(b[1]); if (e) { const [x, y] = efeet(e); bandeira(c, x - 8, y - 14 - (e.lift || 0), k, .95) } });
}
/* Colosso: 13 quadros de 320×312 (7 por linha), pé 48 px acima da base */
function drawColosso(c, e) {
  const an = PT ? PT.an : { k: 'parado', t0: 0 }, t = now - an.t0; let f = [0, 1, 2, 3][Math.floor(now / 320) % 4], dx = 0; const fim = PT && PT.morto;
  if (PT && PT.tonto > now) f = 12; else if (an.k === 'ergue') f = t < 260 ? 4 : 5; else if (an.k === 'soco') { if (t < 380) f = 6; else if (t < 620) f = 7 } else if (an.k === 'conjura') { if (t < 1700) f = 8 + (Math.floor(t / 180) % 2) } else if (PT && PT.cura) f = 10 + (Math.floor(now / 200) % 2); if (f === 5) dx = rnd(-1.5, 1.5);
  const x = e.x * T + 32 - 160 + dx, y = (e.y + 1) * T - 312 + 48 - 6; if (fim) { const k = clamp((now - fim) / 2600, 0, 1); c.globalAlpha = 1 - k; f = 12 }
  c.drawImage(sombraTex(), x + 20, y + 218, 280, 70); c.drawImage(A.colosso, (f % 7) * 320, (f / 7 | 0) * 312, 320, 312, x, y, 320, 312); if (now - e.hurtT < 90 && !fim) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .22; c.drawImage(A.colosso, (f % 7) * 320, (f / 7 | 0) * 312, 320, 312, x, y, 320, 312); c.globalCompositeOperation = 'source-over' } c.globalAlpha = 1;
  if (gq().glow) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .2 + .12 * Math.sin(now / 260); const r = 90 + (PT && PT.ph || 1) * 16; c.drawImage(brilhoTex(255, 150, 50), x + 160 - r, y + 196 - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over' } if (Math.random() < .25) part({ x: x + rnd(70, 250), y: y + rnd(90, 250), vy: rnd(-50, -16), vx: rnd(-8, 8), life: rnd(700, 1300), s0: rnd(2, 5), col: '#ffb04a' });
}
{ const d0 = drawSprite; drawSprite = function (c, e, x, y, a) { const s = e.spr; if (s && s.type === 'gig') return drawColosso(c, e); if (s && s.type === 'band') { sombra(c, x + 16, y + 28, 9, 4); return bandeira(c, x + 14, y + 28, s.k, 1.15) } return d0(c, e, x, y, a) } }
{ const s0 = spriteTop; spriteTop = function (e) { return e.spr && (e.spr.type === 'gig' || e.spr.type === 'band') ? 0 : s0(e) } }
{ const d0 = drawDecals; drawDecals = function (c) { ptChao(c); d0(c) }; const b0 = drawWalkTrail; drawWalkTrail = function (c) { b0(c); if (PT) { if (inBat()) batTopo(c); else ptSeloTxt() } } }
/* avisos grandes na tela */
{ const a0 = window.admHud; window.admHud = function (c) { if (a0) a0(c); if (!PT) return; const M = PT.msg, W = cw; c.textAlign = 'center'; c.lineJoin = 'round'; const txt = (t, y, s, cor) => { c.font = `900 ${s}px Cinzel, serif`; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.85)'; c.strokeText(t, W / 2, y); c.fillStyle = cor; c.fillText(t, W / 2, y) };
    if (M && now - M.t0 < (M.forte ? 3600 : 2400)) { const k = now - M.t0, s = Math.min(M.forte ? 30 : 22, W / 24) * (1 + Math.max(0, .35 - k / 500)); c.globalAlpha = Math.min(1, ((M.forte ? 3600 : 2400) - k) / 500); txt(M.t, ch_ * .27, s, M.cor || (M.forte ? '#ffd166' : '#ffb08a')); c.globalAlpha = 1 }
    if (now < PT.t0) txt(String(Math.ceil((PT.t0 - now) / 1000)), ch_ * .45, 84, '#ffffff');
    if (P && P.dead && !PT.over) { const q = PT.P.get(OL.me), s = inBat() ? Math.max(0, Math.ceil((PT.volta - now) / 1000)) : q ? q.rv : 0; txt('Você caiu', ch_ * .42, 40, '#ff8a8a'); txt(inBat() ? `Volta em ${s}` : PT.rev > 0 ? `Volta em ${Math.max(0, s)}` : 'Sem revividas: torça pelo time!', ch_ * .42 + 34, 20, '#ffffff') } } }

/* ---------- painel ---------- */
function ptPanel() {
  let el = $('ptH'); if (!el) { el = document.createElement('div'); el.id = 'ptH'; el.className = 'frame'; $('hud').appendChild(el); el.addEventListener('click', e => { const z = e.target.dataset; if (z.ta) { if (z.ta === 'abre') { PT.admO = !PT.admO; ptPanel() } else olSend({ t: 'xa', k: z.ta, v: isNaN(+z.v) ? z.v : +z.v }); return } if (e.target.id === 'ptX') { if (e.target.dataset.ok !== '1' && !PT.over) { e.target.dataset.ok = '1'; e.target.textContent = 'Sair mesmo?'; return } ptSai() } }) }
  el.hidden = !PT; document.body.classList.toggle('emPartida', !!PT); if (!PT) return; const fim = PT.fim - (now - PT.fimT), ok = el.querySelector('#ptX'), sair = ok && ok.dataset.ok === '1';
  let h; if (inRaide()) { h = `<div class="pt-t"><b>${mmss(fim)}</b><span>Fase ${PT.ph || 1}/4</span><span>${PT.rev ?? PT.m.rev} revividas</span></div><div class="pt-l">${[...PT.P.values()].map(p => `<div class="${p.rv >= 0 ? 'off' : ''}"><span>${esc(p.name)}</span><i><b style="width:${p.hp}%;background:${p.hp > 50 ? '#5bd06a' : p.hp > 25 ? '#f2c94c' : '#ef4444'}"></b></i></div>`).join('')}</div>` }
  else h = `<div class="pt-t"><b>${mmss(fim)}</b></div><div class="pt-s"><b style="color:${TIMEC[0]}">${PT.pts[0]}</b><div>${PT.tor.map(([d], i) => `<i style="background:${d < 0 ? '#6a6258' : TIMEC[d]}">${i + 1}</i>`).join('')}</div><b style="color:${TIMEC[1]}">${PT.pts[1]}</b></div><div class="pt-b"><i style="width:${PT.pts[0] / 10}%;background:${TIMEC[0]}"></i><i style="width:${PT.pts[1] / 10}%;background:${TIMEC[1]}"></i></div><small>${PT.band.map((b, k) => `Bandeira ${TIMEN[k]}: ${b[0] === 0 ? 'na base' : b[0] === 1 ? 'com ' + esc(nomeDe(b[1])) : 'no chão'}`).join('<br>')}</small>`;
  if (PT.tst && isAdm() && !PT.over) { const q = (k, v, n) => `<button data-ta="${k}" data-v="${v}">${n}</button>`; h += `<button class="sbtn" data-ta="abre">${PT.admO ? 'Fechar testes' : 'Testes do ADM'}</button>`; if (PT.admO) h += `<div class="pt-a">${inRaide() ? [1, 2, 3, 4].map(n => q('fase', n, 'Fase ' + n)).join('') + q('golpe', 'selos', 'Selos') + q('golpe', 'juntos', 'Dividido') + q('golpe', 'cura', 'Cura') + q('imune', 1, PT.imune ? 'Com dano' : 'Sem dano') : ''}${q('fim', 1, 'Vencer')}${q('fim', 0, 'Perder')}</div>` }
  h += `<button class="sbtn" id="ptX"${sair ? ' data-ok="1"' : ''}>${sair ? 'Sair mesmo?' : 'Sair da partida'}</button>`; if (el._h !== h) { el._h = h; el.innerHTML = h }
  if (inRaide() && PT.boss) { $('bossbar').hidden = false; poe($('bbN'), PT.cura ? `Interrompa a cura! ${PT.cura.q || 0}/${PT.cura.g} jogadores batendo` : `Colosso Ancestral · ${PT.n === 10 ? 'Pesadelo' : 'Difícil'}`); larg($('bbF'), PT.cura ? 100 * (PT.cura.p || 0) : 100 * PT.boss.hp / PT.boss.mhp); poe($('bbT'), PT.cura ? Math.round(100 * (PT.cura.p || 0)) + '%' : (100 * PT.boss.hp / PT.boss.mhp).toFixed(1).replace('.', ',') + '%') }
}
setInterval(() => { if (PT && SCREEN === 'game') ptPanel() }, 500);

/* ---------- fim ---------- */
function ptFim(m) {
  if (!PT) return; PT.over = 1; const L = m.L, top = (k, n) => { const s = L.slice().sort((a, b) => b[k] - a[k])[0]; return s && s[k] > 0 ? `<div class="sl-c"><span>${n}</span><b>${esc(s.name)}</b><small>${fmt(s[k])}</small></div>` : '' }; let pr = [];
  if (m.tst) { if (m.k === 'raide' && m.win) { PT.morto = now; shake(20); MONS = MONS.filter(z => !z.rd); CORPSES.push({ ...PT.boss, kind: 'c', deadT: now + 9e8 }) } if (P && P.dead) { P.dead = false; P.deadT = 0; P.hp = STATS.mhp } }
  else if (m.k === 'raide') { if (m.win) { PT.morto = now; shake(20); for (let i = 0; i < 9; i++) setTimeout(() => { if (PT && PT.boss) { const [x, y] = efeet(PT.boss); boom(x + rnd(-110, 130), y - rnd(20, 190), 'fogo', 'pedra', 'fogo', 2) } }, i * 240); MONS = MONS.filter(z => !z.rd); CORPSES.push({ ...PT.boss, kind: 'c', deadT: now + 9e8 }); if (P && P.dead) { P.dead = false; P.deadT = 0; P.hp = STATS.mhp } sfx('tadaa') }
    const R = CH.raide = CH.raide || { 5: 0, 10: 0 }; if (m.win) R[m.n] = (R[m.n] || 0) + 1; const rw = { gold: Math.round((m.win ? 900 : 120) + CH.lvl * (m.win ? 160 : 20)), fichas: m.win ? 80 : 20 };
    if (m.premio) { const dez = m.n === 10, w = wardOf(); rw.fichas += dez ? 2500 : 800; rw.item = dez ? 5 : 4; rw.gemas = dez ? 5 : 3; CH.tits = CH.tits || []; const ti = dez ? 'Lenda do Colosso' : 'Quebra-Colosso'; if (!CH.tits.includes(ti)) { CH.tits.push(ti); pr.push('Título: ' + ti) } if (!CH.look.tt || dez) CH.look.tt = ti; if (dez && !w.a.includes('colosso')) { w.a.push('colosso'); pr.push('Arma: Relíquia do Colosso (veja no Guarda-roupa)') } if (!cosmOf(CH).owned.includes('aura_colosso')) { cosmOf(CH).owned.push('aura_colosso'); pr.push('Aura do Colosso (veja em Cosméticos)') } refreshLook() } pr = [...pr, ...giveReward(rw)] }
  else if (m.premio) { const B = CH.bat = CH.bat || { v: 0, d: 0 }; B[m.win ? 'v' : 'd']++; pr = giveReward({ gold: Math.round((m.win ? 500 : 160) + CH.lvl * (m.win ? 90 : 30)), fichas: m.win ? 300 : m.emp ? 180 : 100 }) }
  sfx(m.win ? 'tadaa' : 'evil', .7); const raide = m.k === 'raide', cols = raide ? [['dmg', 'Dano'], ['heal', 'Cura'], ['tank', 'Dano recebido'], ['mortes', 'Quedas']] : [['kills', 'Vitórias'], ['mortes', 'Quedas'], ['dmg', 'Dano'], ['heal', 'Cura'], ['tor', 'Torres'], ['caps', 'Bandeiras']], ord = L.slice().sort((a, b) => raide ? b.dmg - a.dmg : a.time - b.time || b.kills - a.kills);
  setTimeout(() => openWin(raide ? m.win ? 'O Colosso caiu!' : 'A raide falhou' : m.emp ? 'Empate' : m.win ? 'Vitória do seu time!' : 'Derrota', `<p>${raide ? m.win ? `Vocês venceram em <b>${mmss(m.tempo)}</b>.` : `O Colosso ficou com <b>${(m.hp * 100).toFixed(1).replace('.', ',')}%</b> de vida. Combinem quem segura, quem cura e quem vai em cada selo.` : `Placar: <b style="color:${TIMEC[0]}">${m.pts[0]}</b> × <b style="color:${TIMEC[1]}">${m.pts[1]}</b> em ${mmss(m.tempo)}.`}</p>
    <div class="sl-m tres">${raide ? top('dmg', 'Mais dano') + top('heal', 'Mais cura') + top('tank', 'Aguentou mais') : top('kills', 'Mais vitórias') + top('caps', 'Mais bandeiras') + top('heal', 'Mais cura')}</div>
    <div class="sl-tb"><table><tr><th>Jogador</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr>${ord.map(p => `<tr class="${p.id === OL.me ? 'eu' : ''}"><td${raide ? '' : ` style="color:${TIMEC[p.time]}"`}>${esc(p.name)}${p.fora ? ' (saiu)' : ''}</td>${cols.map(c => `<td>${fmt(p[c[0]] || 0)}</td>`).join('')}</tr>`).join('')}</table></div>
    ${pr.length ? `<h4>Você recebeu</h4>${pr.map(t => `<div class="row"><b>${esc(t)}</b></div>`).join('')}` : ''}${m.tst ? '<p class="mut">Teste do ADM: não vale prêmio nem conta vitória.</p>' : ''}${raide && m.win && !m.premio && !m.tst ? '<p class="mut">O prêmio grande deste modo é uma vez por semana.</p>' : ''}<div class="acts"><button class="gbtn" id="ptV">Voltar para a cidade</button></div>`, { wide: 1, after: b => b.querySelector('#ptV').onclick = () => { uiCloseAll(); ptSai() } }), raide && m.win ? 3000 : 1200);
}
/* botão ao lado do minimapa */
{ const q = document.getElementById('qk'); q.insertAdjacentHTML('afterbegin', `<button class="frame" data-qk="raide" title="Raide e Batalha 5×5" aria-label="Raide e Batalha 5×5">${ic('crossed-swords')}</button>`); q.firstChild.onclick = () => PT ? log('Você já está numa partida.', 'w') : openPartidas() }
