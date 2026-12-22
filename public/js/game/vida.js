/* =====================================================================
   VIDA NA CIDADE — NPCs com rotina (de dia na loja, à noite no pátio da
   taverna, onde continuam atendendo) e gatos e cachorros de rua.
   ===================================================================== */
const ROTINA = ['tobias', 'safira', 'marta', 'brasa', 'lira', 'elandra', 'tome', 'durga', 'kaia'];   // quem vai para a taverna
const FALA_N = ['Um caldo quente agora cai bem!', 'Fechei a loja, mas atendo você aqui.', 'O Hiro caprichou no ensopado hoje.', 'Alguém aí sabe cantar?', 'Que dia! As pernas pedem banco.', 'Viram o tamanho do peixe do Tomé?', 'Mais uma rodada de suco!'];
const FALA_D = ['Bom dia! Já abri a loja.', 'Hora de trabalhar.', 'Hoje tem novidade!'];
const VIDA = { noite: null, t: 0, fila: [], falaT: 0 };
const ehNoite = () => { const h = gameHour(); return h >= 19 || h < 6 };
/* lugares livres em volta do Mestre Hiro, um para cada NPC */
function lugaresTaverna() { const h = NPCE.find(n => n.id === 'hiro'); if (!h) return null; const L = []; for (let r = 2; r <= 6 && L.length < 30; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || (dx + dy) % 2) continue; const x = h.x + dx, y = h.y + dy; if (!isBlk(x, y) && !doorAt(x, y) && !(MAP.nodes || []).some(n => n.x === x && n.y === y)) L.push([x, y]) } return L }
function npcCasa(n) { if (n.cx == null) { n.cx = n.x; n.cy = n.y; n.cd = n.dir || 0; n.papel = n.role } return n }
function rotinaDestino(n, noite, L) { npcCasa(n); if (!noite) return [n.cx, n.cy]; const i = ROTINA.indexOf(n.id); return L[i % L.length] }
function rotinaRotulo(n, noite) { n.role = noite ? 'na taverna · atende aqui' : n.papel }
/* ao entrar na cidade todos já estão no lugar certo */
function rotinaEntra() { VIDA.fila = []; VIDA.noite = ehNoite(); const L = lugaresTaverna(); if (!L || !L.length) return; for (const n of NPCE) if (ROTINA.includes(n.id)) { npcCasa(n); if (VIDA.noite) { const [x, y] = rotinaDestino(n, 1, L); n.x = n.fx = x; n.y = n.fy = y; n.dir = pick([0, 2, 3]); rotinaRotulo(n, 1) } } }
function rotinaVolta() { for (const n of NPCE) if (n.cx != null) { n.x = n.fx = n.cx; n.y = n.fy = n.cy; n.dir = n.cd; n.moving = false; n.cam = null; n.role = n.papel } VIDA.fila = []; VIDA.noite = false }   // para o editor do ADM salvar os lugares de verdade
function updRotina() {
  if (!MAP || MAP.kind !== 'city' || MAP.inside || MAP.arena || PT || !P) return; if (typeof CE !== 'undefined' && CE.on) { if (VIDA.noite) rotinaVolta(); return }
  const N = NPCE.filter(n => n.cx != null); for (const n of N) { if (n.moving && now - n.mt >= n.dur) n.moving = false; if (n.moving || !n.cam) continue; const q = n.cam[0]; if (!q) { n.cam = null; n.dir = VIDA.noite ? pick([0, 2, 3]) : n.cd; continue } if (blocked(q.x, q.y, n)) { if ((n.esp = (n.esp || 0) + 1) > 90) { n.esp = 0; n.cam.shift(); n.x = n.fx = q.x; n.y = n.fy = q.y } continue } n.esp = 0; n.cam.shift(); move(n, q.x, q.y, 300) }
  if (now - VIDA.t < 900) return; VIDA.t = now; const nt = ehNoite();
  if (nt !== VIDA.noite) { VIDA.noite = nt; VIDA.fila = NPCE.filter(n => ROTINA.includes(n.id)); if (VIDA.fila.length && lugaresTaverna()) log(nt ? 'Anoiteceu: os lojistas fecham as portas e vão para a taverna do Hiro.' : 'Amanheceu: os lojistas estão voltando para as lojas.', 'b') }
  const n = VIDA.fila.shift(); if (n) { const L = lugaresTaverna(); if (L && L.length) { const [x, y] = rotinaDestino(n, nt, L), c = findPath(n.x, n.y, (a, b) => a === x && b === y, 16000, n); rotinaRotulo(n, nt); if (c && c.length) { n.cam = c; if (Math.random() < .7 && typeof bolhaNpc === 'function') bolhaNpc(n, pick(nt ? FALA_N.slice(0, 2) : FALA_D)) } else { n.x = n.fx = x; n.y = n.fy = y } } }
  if (nt && now > VIDA.falaT) { VIDA.falaT = now + rnd(7000, 14000); const L = N.filter(q => !q.cam && cheb(q, P) < 14); if (L.length) bolhaNpc(pick(L), pick(FALA_N)) }
}
/* balão de fala curto */
function bolhaNpc(n, t) { n.fala_ = { t, t0: now } }
function drawVida(c) {
  for (const n of [...NPCE, ...CITIZ]) { const f = n.fala_; if (!f) continue; const k = now - f.t0; if (k > 4200) { n.fala_ = null; continue } const [x, y] = pos(n), a = Math.min(1, k / 160, (4200 - k) / 400), X = x + 16, Y = y - 46; c.save(); c.globalAlpha = a; c.font = '700 9px "Nunito Sans", sans-serif'; const w = c.measureText(f.t).width + 14; c.fillStyle = 'rgba(255,250,236,.96)'; c.strokeStyle = '#3a2a16'; c.lineWidth = 1; c.beginPath(); c.roundRect(X - w / 2, Y - 17, w, 17, 6); c.fill(); c.stroke(); c.beginPath(); c.moveTo(X - 4, Y); c.lineTo(X, Y + 5); c.lineTo(X + 4, Y); c.fill(); c.fillStyle = '#2a1c0c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f.t, X, Y - 8); c.restore() }
}
/* ---------- gatos e cachorros ---------- */
const BICHOS = [   // [nome, tipo, cor, clareia]
  ['Biscoito', 'cao', '#b0763c', .1], ['Mingau', 'gato', '#e8e0d0', .8], ['Farofa', 'cao', '#8a5a34', 0], ['Pipoca', 'gato', '#e08a34', .55], ['Bento', 'cao', '#4a4038', -.4], ['Azeitona', 'gato', null, 0], ['Paçoca', 'cao', '#d8a860', .2], ['Fubá', 'gato', '#c9a86a', .5],
];
function bichoSpr(t, cor, cl) { const S = spr(t === 'gato' ? 'm3:pet_gato' : 'm3:lobo_cinza'); if (S.img && cor) { let im = S.img; if (cl > 0) im = tintSheet(im, '#a0a0a0', cl, 'screen'); if (cl < 0) im = tintSheet(im, '#303030', -cl, 'multiply'); S.img = tintSheet(im, cor, .85) } return S }
async function bichosEntra() {
  if (!MAP || MAP.inside || MAP.arena || !CH) return; const M = MAP, n = { aurora: 6, porto: 4, nevalia: 3, casa: 2 }[M.id] ?? 2, o = { aurora: 0, porto: 3, nevalia: 4, casa: 0 }[M.id] ?? 2; await ensureSprites(['m3:pet_gato', 'm3:lobo_cinza']); if (MAP !== M) return; CITIZ = CITIZ.filter(c => !c.bicho);
  for (let i = 0; i < n; i++) { const [nome, t, cor, cl] = BICHOS[(o + i) % BICHOS.length], R = M.id === 'aurora' && i > 3 ? [20, 30, 34, 44] : M.roam[i % M.roam.length]; let x, y, k = 0; do { x = ri(R[0], R[2]); y = ri(R[1], R[3]); k++ } while (isBlk(x, y) && k < 60); if (isBlk(x, y)) continue; CITIZ.push(ent({ kind: 'c', bicho: { nome, t }, x, y, spr: bichoSpr(t, cor, cl), scale: t === 'gato' ? .95 : .74, roam: R, lastStep: now + rnd(0, 2000), dir: pick([0, 2, 3]) })) }
}
function updBichos() { for (const e of CITIZ) { if (!e.bicho || !P) continue; if (e.segue > now && !e.moving && now - e.lastStep > 360) { e.lastStep = now; if (cheb(e, P) > 9) e.segue = 0; else if (cheb(e, P) > 1) stepToward(e, P.x, P.y, 330); else face(e, P) } if (e.segue > now) e.lastStep = Math.max(e.lastStep, now - 500) } }
function carinho(e) {
  if (!e || cheb(P, e) > 2) return; const B = e.bicho, [x, y] = efeet(e); face(P, e); face(e, P); if (now < (e.car || 0)) { bolhaNpc(e, B.t === 'gato' ? 'Purrr…' : 'Au!'); return } e.car = now + 9000; e.segue = now + 16000; e.lastStep = now + 1500; bolhaNpc(e, B.t === 'gato' ? 'Miau! ♥' : 'Au au! ♥'); sfx('heal', .5);
  for (let i = 0; i < 7; i++) part({ x: x + rnd(-14, 14), y: y - rnd(10, 26), vx: rnd(-10, 10), vy: rnd(-46, -24), life: rnd(700, 1200), s0: rnd(4, 7), col: pick(['#ff7aa8', '#ff9ec8', '#ffd0e0']), shape: 'heart' });
  const d = new Date().toDateString(), Q = CH.bichos = CH.bichos && CH.bichos.d === d ? CH.bichos : { d, n: 0, c: {} }; Q.c[B.nome] = (Q.c[B.nome] || 0) + 1; if (Q.c[B.nome] > 3 || Q.n >= 5 || Math.random() > .34) { log(`${B.nome} adorou o carinho!`, 'b'); return }
  Q.n++; const G = [() => { const v = 60 + CH.lvl * 12; CH.gold += v; return `${fmt(v)} de ouro` }, () => { CH.fichas = (CH.fichas || 0) + 15; return '15 fichas' }, () => { CH.ph += 3; return '3 poções de vida' }, () => { CH.mats.erva = (CH.mats.erva || 0) + 4; return '4 ervas' }, () => { giveGem(1); return 'uma gema' }], w = [.36, .2, .2, .18, .06]; let r = Math.random(), i = 0; while (i < 4 && r > w[i]) r -= w[i++]; const g = G[i]();
  log(`${B.nome} trouxe um presente para você: ${g}!`, 'y'); TX.push({ x, y: y - 40, t: 'Presente: ' + g, c: '#ffe08a', t0: now }); sfx('coins'); eFly(x, y - 14, 8, 'estrela', 'precisao', { v: 60, life: 700 }); saveAcct();
}
{ const e0 = enterCity; enterCity = async function (...a) { const r = await e0(...a); try { rotinaEntra(); bichosEntra() } catch (e) { } return r } }
{ const u0 = updCitizens; updCitizens = function () { u0(); updRotina(); updBichos() }; const w0 = drawWalkTrail; drawWalkTrail = function (c) { w0(c); drawVida(c) } }
