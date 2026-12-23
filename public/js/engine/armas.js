/* =====================================================================
   ARMAS GRANDES E BRILHO DO REFINO (v57)
   A arma não faz mais parte da folha do herói (64×64): é um desenho grande
   preso à mão, que gira com o golpe. Arte: ferramentas_arte/pintura/armas57.py
   Forma por raridade: comum · rara · lendária · mítica.
   Brilho (arma e armadura): +5 lustro · +9 brilho colorido · +12 brilho
   forte com faíscas · +15 energia viva e rastro de luz.
   Os outros jogadores veem: a raridade e o refino vão no "hello".
   ===================================================================== */
const ARM = { im: null, m: null, C: new Map() };
(async () => { try { const [i, m] = await Promise.all([img('assets/armas/armas57.webp?v=62'), json('assets/armas/armas57.json?v=62')]); ARM.im = i; ARM.m = m } catch (e) { console.warn('armas', e) } })();
const armaTier = r => r >= 5 ? 3 : r >= 4 ? 2 : r >= 2 ? 1 : 0, REF_COR = ['#c8b090', '#7ae08a', '#6ab0ff', '#c88aff', '#ffc23a', '#ff4a66'];
/* aparência comprada de arma: usa a forma de uma arma melhor com as cores dela */
const armaSkin = id => { const a = id && ARMAS_V.find(q => q.id === id); return a ? { t: a.raide || a.tipo ? 3 : 2, cor: a.br } : null };
/* folha pronta de uma arma: desenho, silhueta clara e halo borrado, na metade do tamanho */
function armaFolha(cls, t, cor, halo) {
  const k = cls + t + (cor || '') + '|' + (halo || ''); let q = ARM.C.get(k); if (q) return q; const m = ARM.m, i = m.L.indexOf(cls); if (i < 0) return null; const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }, W = m.w, H = m.h, a = mk(W, H), g = a.getContext('2d'); g.drawImage(ARM.im, t * W, i * H, W, H, 0, 0, W, H);
  if (cor) { g.globalCompositeOperation = 'color'; g.globalAlpha = .78; g.fillStyle = cor; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(ARM.im, t * W, i * H, W, H, 0, 0, W, H); g.globalCompositeOperation = 'source-over' }
  q = { im: a, W, H, mao: H - m.foot - m.mao[cls] * .985, px: m.alt[cls] / 200 * [.95, 1, 1.07, 1.16][t] }; if (halo) { const M = 24, s = mk(W + M * 2, H + M * 2), sg = s.getContext('2d'); sg.drawImage(a, M, M); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = halo; sg.fillRect(0, 0, s.width, s.height); const h = mk(s.width >> 1, s.height >> 1), hg = h.getContext('2d'); for (const [r, al] of [[9, .9], [4, .9]]) { hg.globalAlpha = al; if ('filter' in hg) hg.filter = `blur(${r / 2}px)`; hg.drawImage(s, 0, 0, h.width, h.height) } q.halo = h; q.M = M; q.sil = s }
  ARM.C.set(k, q); if (ARM.C.size > 60) ARM.C.delete(ARM.C.keys().next().value); return q;
}
/* o que este personagem carrega: { r, ref, a: refino médio da armadura, s: aparência } */
function armaDe(e) {
  if (e.w57) return e.w57; if (e === P || e.eu) { const E = CH.eq || {}, w = E.arma, L = e.lookPv || CH.look, tj = TRAJE[L.of]; return { cls: e.cls || CH.cls, r: w ? w.r : 0, ref: w ? w.ref | 0 : 0, a: armaduraRef(E), ar: armaduraR(E), s: L.arm || (tj && tj.arma) || null } }
  if (!e.cls || !CLASSES[e.cls]) return null; if (e.kind === 'r' || e.pvp) { const w = e.wi || [0, 0, 0, 0], L = e.look || {}, tj = TRAJE[L.of]; return { cls: e.cls, r: w[0], ref: w[1], a: w[2], ar: w[3], s: L.arm || (tj && tj.arma) || null } }
  if (e.ah || e.pm) return e.w57 = { cls: e.cls, r: e.lvl > 5000 ? 5 : e.lvl > 300 ? 4 : e.lvl > 60 ? 3 : 1, ref: e.lvl > 5000 ? 13 : e.lvl > 300 ? 9 : 0, a: 0, ar: 0 }; return null;
}
const PECAS_A = ['elmo', 'peito', 'calcas', 'botas', 'luvas'], armaduraRef = E => { let s = 0, n = 0; for (const k of PECAS_A) if (E[k]) { s += E[k].ref | 0; n++ } return n >= 3 ? Math.floor(s / n) : 0 }, armaduraR = E => { let r = 0; for (const k of PECAS_A) if (E[k]) r = Math.max(r, E[k].r); return r };
const armaInfo = () => { const E = CH.eq || {}, w = E.arma; return gearOn() ? [w ? w.r : 0, w ? w.ref | 0 : 0, armaduraRef(E), armaduraR(E)] : [w ? w.r : 0, 0, 0, 0] };
/* ---------- onde está a mão em cada quadro (quadro de 64×64) ---------- */
const MAO_SL = { 1: [[41, 42], [42, 34], [40, 32], [30, 36], [23, 40], [24, 44]], 2: [[27, 44], [33, 36], [33, 37], [19, 42], [23, 47], [27, 47]], 0: [[24, 47], [22, 33], [22, 35], [27, 45], [34, 48], [40, 46]] }; MAO_SL[3] = MAO_SL[2].map(([x, y]) => [64 - x, y]);
const ARCO_W = [34, 37, 40, 42];   // distância da empunhadura ao centro do desenho
const MAO_ID = { 0: [24, 47], 1: [41, 42], 2: [24, 44], 3: [40, 44] }, GIRO = { 0: [-40, -235], 1: [70, -95], 2: [50, -135], 3: [-50, 135] }, SUAVE = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
/* posição e ângulo da arma agora: x, y (no quadro), a (graus), atras (atrás do corpo), f (espelha) */
function armaPose(e, cls, dir) {
  const an = (CLASSES[cls] || {}).anim || 'slash', d = e === P && STATS && STATS.aspd < AN[an].d ? STATS.aspd : AN[an].d, at = now - (e.atkT || -9e9), bate = at < d && !e.pv, p = clamp(at / d, 0, 1), anda = e.moving && now - e.mt < e.dur, t = now / 1000 + (e.ph || 0), bob = anda ? Math.sin(now / 70 * Math.PI / 4) * 1.2 : Math.sin(now / 420 + (e.ph || 0)) * .5, sw = anda ? Math.sin(now / 140) * 5 : Math.sin(t * 1.3) * 1.6, L = dir === 2 ? -1 : 1, lado = dir > 1;
  if (cls === 'arqueira') {   // v61: um arco só, na mão. Atirando, ele gira para onde está o alvo (e.mira vem de arcoE)
    const M = !e.pv && e.mira && now < e.mira.ate ? e.mira : null;
    if (M || bate) { const A = M ? M.a : [Math.PI / 2, -Math.PI / 2, Math.PI, 0][dir], co = Math.cos(A), si = Math.sin(A), f = co >= 0, tm = M ? now - M.t0 : at, T0 = M ? M.T0 : d * .4; return { x: 32 + co * 13, y: 41 + si * 10, a: (f ? A : A - Math.PI) * 180 / Math.PI, f, atras: si < -.5, puxa: tm < T0 ? 1 - (1 - tm / T0) ** 2 : Math.max(0, 1 - (tm - T0) / 60) * .5, solta: tm >= T0, bate: 1, p } }
    /* parado: menor, na mão e do lado de fora do corpo, com a corda virada para fora (nunca na frente do rosto) */
    const m = MAO_ID[dir], f = dir === 0 || dir === 3; return { x: m[0] + [-2, 2, -3, 3][dir] + (anda && lado ? Math.sin(now / 140) * 1.5 : 0), y: m[1] - 2 + bob, a: lado ? (f ? 8 : -8) + sw * .5 : (f ? 5 : -5) + sw * .4, atras: dir === 1, f, solto: 1 } }
  if (bate && an === 'slash') { const f = MAO_SL[dir], i = Math.min(5, p * 6), j = i | 0, A1 = f[j], B = f[Math.min(5, j + 1)], k = i - j, [g0, g1] = GIRO[dir], q = SUAVE(clamp((p - .1) / .72, 0, 1)); return { x: A1[0] + (B[0] - A1[0]) * k, y: A1[1] + (B[1] - A1[1]) * k, a: g0 + (g1 - g0) * q, atras: dir === 1, bate: 1, p, ra: q > .02 && q < 1 ? (g1 > g0 ? -1 : 1) * Math.min(95, 200 * Math.sin(q * Math.PI)) : 0 } }
  if (bate) { const k = Math.sin(p * Math.PI), H = { 0: [24, 46 - 9 * k], 1: [41, 42 - 9 * k], 2: [23 - 3 * k, 44 - 5 * k], 3: [41 + 3 * k, 44 - 5 * k] }[dir]; return { x: H[0], y: H[1], a: (lado ? L * 38 : dir ? 14 : -14) * k, atras: dir === 1, bate: 1, p, carga: k } }
  const m = MAO_ID[dir], b0 = { guerreiro: 24, guardiao: 20, necromante: 9 }[cls] ?? 7; return { x: m[0] + (anda && lado ? Math.sin(now / 140) * 1.5 : 0), y: m[1] + bob, a: (lado ? -L * b0 * .7 : dir ? b0 : -b0) + sw, atras: dir === 1, f: cls === 'necromante' && (dir === 0 || dir === 2) };
}
/* desenha a arma. fx, fy = canto do quadro; frente = 0 (antes do corpo) ou 1 (depois) */
function armaDesenha(c, e, w, cx, by, sc, dir, frente, alpha) {
  if (!ARM.im || !ARM.m) return; const p = armaPose(e, w.cls, dir); const sk = armaSkin(w.s), t = sk ? Math.max(sk.t, armaTier(w.r)) : armaTier(w.r), g = w.ref >= 15 ? 4 : w.ref >= 12 ? 3 : w.ref >= 9 ? 2 : w.ref >= 5 ? 1 : 0, cor = sk ? sk.cor : REF_COR[w.r] || REF_COR[0], alto = gq().glow;
  const peca = (nome, x, y, a, f, k = 1) => {
    const q = armaFolha(nome, t, sk && sk.cor, g || sk ? cor : ''); if (!q) return; const s = q.px * sc * k; c.save(); c.translate(cx + (x - 32) * sc, by + (y - 62) * sc); c.rotate(a * Math.PI / 180); c.scale(f ? -s : s, s); c.imageSmoothingEnabled = true; const arc = nome === 'arqueira', aw = arc ? ARCO_W[t] : 0, X = -q.W / 2 + aw, Y = -q.mao, pul = .5 + .5 * Math.sin(now / 260 + (e.ph || 0));
    if ((g >= 2 || (sk && g < 2)) && q.halo) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha * (g >= 4 ? .56 + .2 * pul : g === 3 ? .5 + .2 * pul : g === 2 ? .26 + .14 * pul : .26); const n = g >= 4 && alto ? 2 : 1; for (let i = 0; i < n; i++) c.drawImage(q.halo, X - q.M - i * 3, Y - q.M - i * 3, q.halo.width * 2 + i * 6, q.halo.height * 2 + i * 6); c.globalCompositeOperation = 'source-over' }
    c.globalAlpha = alpha; c.drawImage(q.im, X, Y);
    if (arc && p.puxa > .04) { const cx = X + q.W / 2 + aw * .3, h = [82, 88, 94, 98][t] * .95, k = 46 * p.puxa; c.strokeStyle = g >= 2 ? cor : '#fff4d8'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(cx, -h); c.lineTo(cx + k, 0); c.lineTo(cx, h); c.stroke();
      if (!p.solta) { c.strokeStyle = '#2a1a0e'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx + k, 0); c.lineTo(-26, 0); c.stroke(); c.strokeStyle = g >= 2 ? '#ffffff' : '#e8d8b0'; c.lineWidth = 3; c.stroke(); c.fillStyle = g >= 2 ? cor : '#dfe6f0'; c.beginPath(); c.moveTo(-46, 0); c.lineTo(-24, -9); c.lineTo(-24, 9); c.fill() } }
    if (g >= 1 && q.sil && alto) { c.globalCompositeOperation = 'lighter'; const u = (now / (g >= 3 ? 900 : 2100) + (e.ph || 0)) % 1.7; if (u < 1) { const h = 44, sy = q.H * (1 - u); c.globalAlpha = alpha * (g >= 4 ? .75 : .5); c.drawImage(q.im, 0, sy, q.W, h, X, Y + sy, q.W, h) } if (g >= 4) { c.globalAlpha = alpha * (.22 + .2 * pul); c.drawImage(q.sil, X - q.M, Y - q.M) } c.globalCompositeOperation = 'source-over' }
    c.restore();
    /* pontos ao longo da arma para faíscas e energia */
    if (g >= 3 && !e.pv && Math.random() < (g >= 4 ? .55 : .22)) { const r = rnd(10, 150) * s, A0 = (a - 90) * Math.PI / 180, X0 = cx + (x - 32) * sc + Math.cos(A0) * r, Y0 = by + (y - 62) * sc + Math.sin(A0) * r - (e.lift || 0); part({ x: X0, y: Y0, vx: rnd(-14, 14), vy: rnd(-34, -8), life: rnd(320, 720), s0: rnd(1.6, 3), col: Math.random() < .3 ? '#ffffff' : cor, shape: 'spark' }); if (g >= 4 && alto && Math.random() < .09) beam(X0, Y0, X0 + rnd(-16, 16), Y0 + rnd(-18, 18), { col: Math.random() < .4 ? '#ffffff' : cor, w: 1.6, life: 110, jag: 4 }) }
  };
  if (w.cls === 'monge') {   // duas manoplas: uma em cada mão
    const pr = p.bate ? Math.sin(p.p * Math.PI) : 0, D = { 0: [0, 1, 180], 1: [0, -1, 0], 2: [-1, 0, -90], 3: [1, 0, 90] }[dir], par = Math.floor((e.atkT || 0) / 7) % 2, mov = e.moving && now - e.mt < e.dur ? Math.sin(now / 140) * 2 : 0;
    const M2 = dir === 0 ? [[24, 45], [40, 45]] : dir === 1 ? [[24, 43], [40, 43]] : dir === 2 ? [[26, 42], [35, 45]] : [[38, 42], [29, 45]]; M2.forEach(([x, y], i) => { const k = p.bate ? (i === par ? pr : pr * .35) : 0, fr = dir === 1 ? 0 : dir === 0 ? 1 : i === 0 ? 1 : 0; if (fr === frente) peca('monge', x + D[0] * 11 * k + (dir > 1 ? (i ? mov : -mov) : 0), y + D[1] * 9 * k + (dir < 2 ? (i ? mov : -mov) * .6 : 0), p.bate ? D[2] : dir === 1 ? (i ? 14 : -14) : dir === 0 ? (i ? 166 : -166) : D[2] * .92, i === 1, 1) }); if (frente && p.bate && pr > .4 && g >= 2 && !e.pv && Math.random() < .5) part({ x: cx + D[0] * 26, y: by - 20 + D[1] * 18, life: 260, s0: 5, col: cor, shape: 'spark' }); return;
  }
  if (w.cls === 'guardiao') { const S = { 0: [42, 47, 1], 1: [23, 45, 0], 2: [34, 47, dir === 2 ? 0 : 1], 3: [30, 47, 0] }[dir]; if (S[2] === frente) peca('escudo', S[0], S[1] + (p.y - MAO_ID[dir][1]) * .3, dir > 1 ? (dir === 2 ? 6 : -6) : 0, 0, dir > 1 ? .82 : 1) }
  if ((p.atras ? 0 : 1) !== frente) return;
  if (p.ra && !e.pv) {   // rastro do golpe
    const q = armaFolha(w.cls, t, sk && sk.cor, g || sk ? cor : ''); if (q) { const R = (q.mao - 26) * q.px * sc, X = cx + (p.x - 32) * sc, Y = by + (p.y - 62) * sc, a1 = (p.a - 90) * Math.PI / 180, a0 = a1 + p.ra * Math.PI / 180; c.save(); c.globalCompositeOperation = 'lighter'; const N = 14; for (let i = 0; i < N; i++) { const u0 = a0 + (a1 - a0) * i / N, u1 = a0 + (a1 - a0) * (i + 1) / N; c.globalAlpha = alpha * (i + 1) / N * [.16, .26, .5, .68, .9][g]; c.fillStyle = i > N - 2 && g >= 3 ? '#ffffff' : g ? cor : '#fff4dc'; c.beginPath(); c.arc(X, Y, R, Math.min(u0, u1), Math.max(u0, u1)); c.arc(X, Y, R * (.38 + .3 * (1 - i / N)), Math.max(u0, u1), Math.min(u0, u1), true); c.fill() } c.restore() }
  }
  if (p.carga > .3 && g >= 2 && alto) { const q = armaFolha(w.cls, t, sk && sk.cor, cor), A0 = (p.a - 90) * Math.PI / 180, r = (q.mao - 40) * q.px * sc, X = cx + (p.x - 32) * sc + Math.cos(A0) * r, Y = by + (p.y - 62) * sc + Math.sin(A0) * r, z = (10 + 7 * g) * p.carga * sc; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha * .8 * p.carga; c.drawImage(glowTex(cor), X - z, Y - z, z * 2, z * 2); c.restore() }
  peca(w.cls, p.x, p.y, p.a, p.f, w.cls === 'arqueira' ? p.solto ? .62 : .78 : 1);
}
/* halo da armadura: o próprio herói desenhado em luz, um pouco maior, atrás dele */
function armaduraBrilho(c, e, w, cx, by, sc, S, quadro) {
  const g = w.a >= 15 ? 4 : w.a >= 12 ? 3 : w.a >= 9 ? 2 : w.a >= 5 ? 1 : 0; if (g < 2) return; const cor = REF_COR[w.ar] || REF_COR[3], pul = .5 + .5 * Math.sin(now / 340 + (e.ph || 0)), [col, row] = quadro; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = [0, 0, .2, .27, .34][g] + .08 * pul; const z = (24 + g * 4) * sc; c.drawImage(glowTex(cor), cx - z, by - 26 * sc - z * 1.12, z * 2, z * 2.24);
  if (gq().glow) { const o = [0, 0, 1, 1.6, 2.2][g] * sc; c.globalAlpha = [0, 0, .24, .3, .36][g]; for (const [a, b] of [[-o, 0], [o, 0], [0, -o], [0, o]]) c.drawImage(S.img, col * 64, row * 64, 64, 64, cx - 32 * sc + a, by - 62 * sc + b, 64 * sc, 64 * sc) } c.restore();
  if (!e.pv && g >= 3 && Math.random() < (g >= 4 ? .3 : .13)) { const a = Math.random() * 6.28; part({ x: cx + Math.cos(a) * 13, y: by - 6 + Math.sin(a) * 5 - (e.lift || 0), vy: rnd(-70, -30), vx: rnd(-6, 6), life: rnd(500, 900), s0: rnd(2, 3.6), col: Math.random() < .25 ? '#ffffff' : cor, shape: 'spark' }) }
  if (!e.pv && g >= 4 && gq().glow && Math.random() < .05) beam(cx + rnd(-12, 12), by - rnd(6, 40), cx + rnd(-15, 15), by - rnd(6, 40), { col: cor, w: 1.6, life: 120, jag: 4 });
}
/* entra antes e depois do corpo em todo desenho de herói (js/engine/sprites.js chama) */
function armaAntes(c, e, cx, by, sc, S, col, row, alpha) { const w = !e.deadT && !e.semArma && armaDe(e); if (!w) return; armaduraBrilho(c, e, w, cx, by, sc, S, [col, row]); if (!(e.emo && e.emo.k !== 'acenar')) armaDesenha(c, e, w, cx, by, sc, e.dir | 0, 0, alpha) }
function armaDepois(c, e, cx, by, sc, alpha) { const w = !e.deadT && !e.semArma && armaDe(e); if (!w || (e.emo && e.emo.k !== 'acenar')) return; armaDesenha(c, e, w, cx, by, sc, e.dir | 0, 1, alpha) }
/* roupa e capa balançando: o corpo é desenhado em fatias, e as de baixo vão e voltam */
const PANO = { mago: 1, sacerdotisa: 1, necromante: 1, invocador: 1, monge: .7, arqueira: .6, guardiao: .4, guerreiro: .4 };
function corpoVento(c, im, sx, sy, dx, dy, sc, e, cls) {
  const anda = e.moving && now - e.mt < e.dur, k = (PANO[cls] || .5) * sc * (anda ? 1.1 : .8), t = now / (anda ? 150 : 520) + (e.ph || 0) * 2; c.drawImage(im, sx, sy, 64, 44, dx, dy, 64 * sc, 44 * sc); for (let i = 0; i < 5; i++) { const o = Math.sin(t - i * .7) * k * (i + 1) / 5, y = 44 + i * 4; c.drawImage(im, sx, sy + y, 64, 4, dx + o, dy + y * sc, 64 * sc, 4 * sc + .4) }
}
/* desenha a arma num quadro de prévia (seleção, criação, guarda-roupa) */
function armaPrevia(g, w, s, dir, frente, anda) { const e = { ph: 0, pv: 1, dir, moving: anda, mt: now, dur: 9e9 }; if (w && ARM.im) armaDesenha(g, e, w, s / 2, s * 62 / 64, s / 64, dir, frente, 1) }
/* só a arma, grande, para as cartas da loja de aparências */
function armaCarta(cv, cls, r, id) { const go = () => { if (!ARM.im) return setTimeout(go, 200); const sk = armaSkin(id), q = armaFolha(cls, sk ? Math.max(sk.t, armaTier(r)) : armaTier(r), sk && sk.cor, sk ? sk.cor : ''), g = cv.getContext('2d'), k = cv.height / q.H * (cls === 'monge' ? 1.5 : 1); g.clearRect(0, 0, cv.width, cv.height); g.save(); g.translate(cv.width / 2, cv.height / 2); g.rotate(cls === 'monge' ? 0 : .42); g.scale(k, k); if (q.halo) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .7; g.drawImage(q.halo, -q.W / 2 - q.M, -q.H / 2 - q.M, q.halo.width * 2, q.halo.height * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 } g.drawImage(q.im, -q.W / 2, -q.H / 2 - (cls === 'monge' ? 60 : 0)); g.restore() }; go() }
