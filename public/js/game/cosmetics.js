/* =====================================================================
   COSMÉTICOS — asas, auras, chapéus engraçados e rastros de partículas.
   Só visual: não mudam atributos. Comprados com fichas do cassino.
   CH.cosm = { owned: [ids], on: { asas, aura, chapeu, rastro } }
   ===================================================================== */
const COSM = [
  { id: 'asa_celeste', t: 'asas', n: 'Asas Celestiais', p: 1200, c: ['#ffffff', '#e3e2f2', '#c9c7e0'], spr: 'asa_celeste', ay: 34 },
  { id: 'asa_dourada', t: 'asas', n: 'Asas Douradas', p: 1800, c: ['#ffe9a0', '#ffd166'], spr: 'asa_dourada', ay: 40, sp: '#ffe08a' },
  { id: 'asa_corvo', t: 'asas', n: 'Asas de Corvo', p: 1200, c: ['#3a3a44'], spr: 'asa_corvo', ay: 40, sp: '#8a8a9a' },
  { id: 'asa_demonio', t: 'asas', n: 'Asas de Demônio', p: 1500, c: ['#c8343c'], spr: 'asa_demonio', ay: 46, sp: '#ff5a5a' },
  { id: 'asa_diabo', t: 'asas', n: 'Asas do Diabo', p: 1500, c: ['#d23030'], spr: 'asa_diabo', ay: 46, sp: '#ff7a3a' },
  { id: 'asa_ossos', t: 'asas', n: 'Asas de Ossos', p: 1300, c: ['#e4dccb'], spr: 'asa_ossos', ay: 46, sp: '#9be37c' },
  { id: 'asa_fogo', t: 'asas', n: 'Asas de Fogo', p: 2000, c: ['#ff7a2f', '#ffd166'], spr: 'asa_fogo', ay: 40, sp: '#ffb347', fire: 1 },
  { id: 'asa_raio', t: 'asas', n: 'Asas de Raio', p: 2000, c: ['#5ac0ff', '#f6ff7a'], spr: 'asa_raio', ay: 40, sp: '#f6ff7a', zap: 1 },
  { id: 'asa_gelo', t: 'asas', n: 'Asas de Cristal de Gelo', p: 1400, c: ['#9fe3ff'], spr: 'asa_gelo', ay: 40, sp: '#dff6ff' },
  { id: 'asa_borboleta', t: 'asas', n: 'Asas de Borboleta', p: 1000, c: ['#ff4aa0'], spr: 'asa_borboleta', ay: 40, sp: '#ffc0e0' },
  { id: 'asa_folhas', t: 'asas', n: 'Asas da Floresta', p: 1300, c: ['#7ad04a'], spr: 'asa_folhas', ay: 40, sp: '#b6ff8a' },
  { id: 'asa_anjo', t: 'asas', n: 'Asas de Anjo', p: 400, c: ['#ffffff', '#dfe8f4', '#b8c8dc'] },
  { id: 'asa_morcego', t: 'asas', n: 'Asas de Morcego', p: 400, c: ['#3a2a44', '#5a3a64', '#a02a3a'] },
  { id: 'asa_fada', t: 'asas', n: 'Asas de Fada', p: 600, c: ['#9ff3ff', '#d0b8ff', '#ffffff'], glow: 1 },
  { id: 'asa_dragao', t: 'asas', n: 'Asas de Dragão', p: 900, c: ['#2e7a3e', '#4aa058', '#d0a040'] },
  { id: 'asa_fenix', t: 'asas', n: 'Asas de Fênix', p: 1500, c: ['#ff6a1f', '#ffb347', '#fff1a8'], glow: 1, fire: 1 },
  { id: 'aura_ouro', t: 'aura', n: 'Aura Dourada', p: 300, c: ['#ffd166', '#fff4c2'] },
  { id: 'aura_sombra', t: 'aura', n: 'Aura Sombria', p: 300, c: ['#8f4dff', '#3b1a66'] },
  { id: 'aura_gelo', t: 'aura', n: 'Aura Glacial', p: 300, c: ['#9fe3ff', '#ffffff'] },
  { id: 'aura_fogo', t: 'aura', n: 'Aura Flamejante', p: 500, c: ['#ff6a1f', '#ffd166'] },
  { id: 'aura_arco', t: 'aura', n: 'Aura Arco-Íris', p: 800, c: ['#ff5a5a', '#ffd166', '#5bd06a', '#5aa0ff', '#c58cff'], rainbow: 1 },
  { id: 'aura_abismo', t: 'aura', n: 'Aura do Abismo', p: 900, c: ['#5b21b6', '#1a0a2e', '#8f4dff'], dark: 1 },
  { id: 'aura_sangue', t: 'aura', n: 'Aura Sanguinária', p: 900, c: ['#b91c1c', '#3a0606', '#ff4d4d'], dark: 1 },
  { id: 'aura_necro', t: 'aura', n: 'Aura Necrótica', p: 900, c: ['#22c55e', '#06200e', '#9be37c'], dark: 1, ghost: 1 },
  { id: 'aura_eclipse', t: 'aura', n: 'Aura do Eclipse', p: 1400, c: ['#ffd166', '#0a0a12', '#fff4c2'], dark: 1, rays: 1 },
  { id: 'aura_divina', t: 'aura', n: 'Aura Divina', p: 1200, c: ['#fff4c2', '#ffd166', '#ffffff'], rays: 1 },
  { id: 'aura_celestial', t: 'aura', n: 'Aura Celestial', p: 1200, c: ['#bfe3ff', '#ffffff', '#c8d0ff'], rays: 1, stars: 1 },
  { id: 'aura_tempestade', t: 'aura', n: 'Aura da Tempestade', p: 1000, c: ['#5ac0ff', '#f6ff7a'], zap: 1 },
  { id: 'aura_colosso', t: 'aura', n: 'Aura do Colosso', p: 5000, raide: 1, c: ['#ffb04a', '#7a3a10', '#ffe08a'], rays: 1, dark: 1 },
  { id: 'aura_rosa', t: 'aura', n: 'Aura Rosa', p: 400, c: ['#ff6bb0', '#ffc0e0'] },
  { id: 'aura_esmeralda', t: 'aura', n: 'Aura Esmeralda', p: 400, c: ['#3ddc84', '#c8ffd8'] },
  /* prêmios principais das quests do Santuário (v58): não se compram */
  { id: 'aura_areia', t: 'aura', n: 'Aura da Areia Viva', p: 0, raide: 1, quest: 'q2', c: ['#ffcf7a', '#8a5a1a', '#fff0c0'], rays: 1, stars: 1 },
  { id: 'asa_mare', t: 'asas', n: 'Asas da Maré', p: 0, raide: 1, quest: 'q3', c: ['#4ad8e8', '#1a5a8a'], spr: 'asa_mare', q: .5, ay: 88, sp: '#a8f4ff' },
  { id: 'asa_seda', t: 'asas', n: 'Asas de Seda Viva', p: 0, raide: 1, quest: 'q7', c: ['#ff6aa8', '#ffd0e8'], spr: 'asa_seda', q: .5, ay: 88, sp: '#ffc0e0', fire: 1 },
  { id: 'aura_trovao', t: 'aura', n: 'Aura do Trovão Vivo', p: 0, raide: 1, quest: 'q8', c: ['#6ad4ff', '#f6ff9a', '#ffffff'], zap: 1, rays: 1, stars: 1 },
  { id: 'asa_vazio', t: 'asas', n: 'Asas do Vazio', p: 0, raide: 1, quest: 'q9', c: ['#a070ff', '#46f0e0'], spr: 'asa_vazio', q: .5, ay: 88, sp: '#d6c4ff', zap: 1 },
  { id: 'aura_vazio', t: 'aura', n: 'Aura do Vazio', p: 0, raide: 1, quest: 'q9', c: ['#8a5aff', '#0a0618', '#46f0e0'], dark: 1, rays: 1, stars: 1 },
  { id: 'asa_rei', t: 'asas', n: 'Asas do Primeiro Rei', p: 0, raide: 1, quest: 'q10', c: ['#ffe28a', '#ffffff'], spr: 'asa_rei', q: .5, ay: 88, sp: '#fff3b0', fire: 1 },
  { id: 'aura_rei', t: 'aura', n: 'Aura do Primeiro Rei', p: 0, raide: 1, quest: 'q10', c: ['#ffd84a', '#ffffff', '#ffb03a'], rays: 1, stars: 1, zap: 1 },
  /* loja da Torre Infinita (v67) */
  { id: 'asa_infinito', t: 'asas', n: 'Asas do Infinito', p: 0, raide: 1, torre: 1, c: ['#6af0ff', '#a070ff'], spr: 'asa_rei', q: .5, ay: 88, sp: '#e0fbff', zap: 1, cem: 1 },
  { id: 'aura_infinito', t: 'aura', n: 'Aura do Infinito', p: 0, raide: 1, torre: 1, c: ['#6af0ff', '#2a3478', '#f4cf6a'], rays: 1, stars: 1, zap: 1 },
  { id: 'r_infinito', t: 'rastro', n: 'Rastro do Infinito', p: 0, raide: 1, torre: 1, c: ['#6af0ff', '#ffffff', '#f4cf6a', '#a070ff'], sh: 'spark' },
  { id: 'asa_relogio', t: 'asas', n: 'Asas de Relojoaria', p: 0, raide: 1, torre: 1, c: ['#d89a44', '#7affe0'], spr: 'asa_relogio', q: .5, ay: 88, sp: '#7affe0' },
  { id: 'asa_constela', t: 'asas', n: 'Asas de Constelação', p: 0, raide: 1, torre: 1, c: ['#3a3f9a', '#ffffff'], spr: 'asa_constela', q: .5, ay: 88, sp: '#ffffff', zap: 1 },
  { id: 'aura_tempo', t: 'aura', n: 'Aura do Tempo Parado', p: 0, raide: 1, torre: 1, c: ['#7affe0', '#5a3c1a', '#e0a24a'], rays: 1, dark: 1 },
  { id: 'aura_galaxia', t: 'aura', n: 'Aura da Galáxia', p: 0, raide: 1, torre: 1, c: ['#c06aff', '#1a1050', '#6ac8ff', '#ff8ad0'], dark: 1, stars: 1, rays: 1, zap: 1 },
  { id: 'r_tempo', t: 'rastro', n: 'Rastro das Horas', p: 0, raide: 1, torre: 1, c: ['#7affe0', '#e0a24a', '#fff0c8'], sh: 'coin', so: 1 },
  { id: 'ch_relogio', t: 'chapeu', n: 'Cartola do Relojoeiro', p: 0, raide: 1, torre: 1 },
  { id: 'ch_eclipse', t: 'chapeu', n: 'Coroa do Eclipse', p: 0, raide: 1, torre: 1 },
  /* loja dos Eventos (v68) */
  { id: 'asa_pavao', t: 'asas', n: 'Asas de Pavão', p: 0, raide: 1, festa: 1, c: ['#1a8a6a', '#ffd24a'], spr: 'asa_pavao', q: .5, ay: 88, sp: '#6af0ff' },
  { id: 'asa_lanterna', t: 'asas', n: 'Asas de Lanternas', p: 0, raide: 1, festa: 1, c: ['#e0342c', '#ffd86a'], spr: 'asa_lanterna', q: .5, ay: 88, sp: '#ffd86a', fire: 1 },
  { id: 'aura_doce', t: 'aura', n: 'Aura de Algodão-Doce', p: 0, raide: 1, festa: 1, c: ['#ff9ad8', '#a8e0ff', '#ffffff'], stars: 1 },
  { id: 'aura_fogos', t: 'aura', n: 'Aura dos Fogos', p: 0, raide: 1, festa: 1, c: ['#ffd23a', '#ff4a6a', '#6affc0'], rays: 1, stars: 1, zap: 1 },
  { id: 'r_lanternas', t: 'rastro', n: 'Rastro de Lanternas', p: 0, raide: 1, festa: 1, c: ['#ff7a3a', '#ffd86a', '#e0342c'], sh: 'glow' },
  { id: 'r_serpentina', t: 'rastro', n: 'Rastro de Serpentina', p: 0, raide: 1, festa: 1, c: ['#6a2aa0', '#22b85a', '#ffd23a'], sh: 'leaf', so: 1 },
  { id: 'ch_bobo', t: 'chapeu', n: 'Chapéu do Bobo', p: 0, raide: 1, festa: 1 },
  { id: 'ch_bolo', t: 'chapeu', n: 'Bolo de Festa', p: 0, raide: 1, festa: 1 },
  { id: 'asa_festa', t: 'asas', n: 'Asas Arco-Íris', p: 0, raide: 1, festa: 1, c: ['#ff7ae0', '#6af0ff'], spr: 'asa_seda', q: .5, ay: 88, sp: '#ffffff', cem: 1, arco: 1 },
  { id: 'aura_festa', t: 'aura', n: 'Aura do Festival', p: 0, raide: 1, festa: 1, c: ['#ff5a8a', '#ffd45a', '#5affa0', '#5ac8ff', '#c88aff'], rainbow: 1, stars: 1, rays: 1 },
  { id: 'r_confete', t: 'rastro', n: 'Rastro de Confete', p: 0, raide: 1, festa: 1, c: ['#ff5a8a', '#ffd45a', '#5affa0', '#5ac8ff', '#c88aff'], sh: 'leaf', so: 1 },
  { id: 'r_magma', t: 'rastro', n: 'Rastro de Magma', p: 0, raide: 1, quest: 'q6', c: ['#ff5a1a', '#ffb03a', '#fff0a0', '#8a1a0a'], sh: 'glow' },
  { id: 'r_vazio', t: 'rastro', n: 'Rastro do Vazio', p: 0, raide: 1, quest: 'q9', c: ['#a070ff', '#46f0e0', '#1a0a3a'], sh: 'spark' },
  { id: 'ch_coroa', t: 'chapeu', n: 'Coroa', p: 600 }, { id: 'ch_festa', t: 'chapeu', n: 'Chapéu de Festa', p: 150 }, { id: 'ch_cartola', t: 'chapeu', n: 'Cartola', p: 250 },
  { id: 'ch_cozinheiro', t: 'chapeu', n: 'Chapéu de Cozinheiro', p: 200 }, { id: 'ch_rena', t: 'chapeu', n: 'Chifres de Rena', p: 250 }, { id: 'ch_aureola', t: 'chapeu', n: 'Auréola', p: 500 },
  { id: 'ch_peixe', t: 'chapeu', n: 'Peixe na Cabeça', p: 120 }, { id: 'ch_pato', t: 'chapeu', n: 'Patinho', p: 180 },
  { id: 'ch_bruxa', t: 'chapeu', n: 'Chapéu de Bruxa', p: 300 }, { id: 'ch_viking', t: 'chapeu', n: 'Elmo Viking', p: 400 }, { id: 'ch_tiara', t: 'chapeu', n: 'Tiara de Cristal', p: 500 },
  { id: 'ch_chifres', t: 'chapeu', n: 'Chifres de Demônio', p: 400 }, { id: 'ch_flores', t: 'chapeu', n: 'Coroa de Flores', p: 250 }, { id: 'ch_cogumelo', t: 'chapeu', n: 'Cogumelo', p: 200 },
  { id: 'ch_gato', t: 'chapeu', n: 'Orelhas de Gato', p: 250 }, { id: 'ch_pirata', t: 'chapeu', n: 'Chapéu de Pirata', p: 350 },
  { id: 'r_estrelas', t: 'rastro', n: 'Rastro de Estrelas', p: 250, c: ['#fff4c2', '#ffd166', '#ffffff'], sh: 'spark' },
  { id: 'r_petalas', t: 'rastro', n: 'Rastro de Pétalas', p: 250, c: ['#ff9ec8', '#ffc8dc', '#ffffff'], sh: 'leaf', so: 1 },
  { id: 'r_fogo', t: 'rastro', n: 'Pegadas de Fogo', p: 400, c: ['#ff7a2f', '#ffb347', '#ffdf7a'], sh: 'glow' },
  { id: 'r_bolhas', t: 'rastro', n: 'Rastro de Bolhas', p: 200, c: ['#9fd0ff', '#ffffff'], sh: 'bubble', so: 1 },
  { id: 'r_coracoes', t: 'rastro', n: 'Rastro de Corações', p: 300, c: ['#ff5a7a', '#ff9ec8'], sh: 'heart', so: 1 },
  { id: 'r_neve', t: 'rastro', n: 'Rastro de Neve', p: 200, c: ['#ffffff', '#dff4ff'], sh: 'glow' },
  { id: 'r_sombra', t: 'rastro', n: 'Rastro Sombrio', p: 450, c: ['#1a0a2e', '#3b1a66', '#5b21b6'], sh: 'smoke', so: 1 },
  { id: 'r_raio', t: 'rastro', n: 'Rastro de Raios', p: 450, c: ['#9ae8ff', '#f6ff7a', '#ffffff'], sh: 'spark' },
  { id: 'r_folhas', t: 'rastro', n: 'Rastro de Folhas', p: 250, c: ['#3ddc84', '#9be37c', '#2a7a3a'], sh: 'leaf', so: 1 },
  { id: 'r_moedas', t: 'rastro', n: 'Rastro de Moedas', p: 600, c: ['#ffd166', '#e8b440', '#fff4c2'], sh: 'coin', so: 1 },
  { id: 'r_arco', t: 'rastro', n: 'Rastro Arco-Íris', p: 700, c: ['#ff5a5a', '#ffd166', '#5bd06a', '#5aa0ff', '#c58cff'], sh: 'glow' },
  { id: 'r_almas', t: 'rastro', n: 'Rastro de Almas', p: 600, c: ['#9be37c', '#c8ffd8'], sh: 'skull' },
];
const COSM_T = { asas: 'Asas', aura: 'Auras', chapeu: 'Chapéus', rastro: 'Rastros' };
function cosmOf(ch) { ch.cosm = ch.cosm || { owned: [], on: {} }; return ch.cosm }
function cosmOn(e) { return e === P ? (CH && CH.cosm ? CH.cosm.on : null) : e.cos }
function cosItem(id) { return COSM.find(c => c.id === id) }
/* asas da Torre: a cor muda a cada 100 andares (o número vai em cosm.on.tf, para os outros verem) */
const asaTinta = (im, q) => tintSheet(im, `hsl(${q[1]},${Math.round(75 * Math.min(1, q[2]))}%,${Math.round(55 * q[3])}%)`, q[2] < .2 ? .92 : .72);
const ASACEM = new Map(); function asaCem(im, e, arco) { const on = cosmOn(e) || {}, n = (on.tf | 0) % 24, k = `hsl(${arco ? Math.floor(now / 380) % 18 * 20 : (185 + n * 47) % 360},85%,62%)`, ch = (arco ? 'a' : '') + k; let q = ASACEM.get(ch); if (!q) { q = tintSheet(im, k, .8); ASACEM.set(ch, q) } return q }   /* arco = arco-íris que não para (Festival) */
/* asas: atrás do corpo (ou na frente quando o herói está de costas) */
function drawWings(c, e, w, x, by, sc) {
  const C = cosItem(w); if (!C) return; if (C.spr) { let im = cosImg(C.spr); if (im && C.cem) im = asaCem(im, e, C.arco); else if (im) { const o = cosmOn(e), q = o && TINTAS[o.ta | 0]; if (q) im = asaTinta(im, q) } if (im) drawWingSprite(c, e, C, x, by, sc, im); return } const t = now / 1000, flap = Math.sin(t * (e.moving ? 9 : 5) + (e.ph || 0)) * (e.moving ? .42 : .3), side = e.dir === 2 || e.dir === 3;
  const cx = x, cy = by - 34 * sc; c.save(); c.translate(cx, cy);
  if (side) c.translate((e.dir === 2 ? 3 : -3) * sc, 0);
  if (C.glow) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .35 + .15 * Math.sin(t * 3); c.drawImage(glowTex(C.c[0]), -34 * sc, -26 * sc, 68 * sc, 52 * sc); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1 }
  const lado = e.dir === 2 ? 1 : -1; let nA = 0;   // de lado: as duas asas saem das costas, para trás (a de longe primeiro, mais apagada)
  for (const s of side ? [lado, lado] : [-1, 1]) {
    c.save(); const longe = side && !nA++; if (longe) c.translate(-s * 3 * sc, -5 * sc); c.scale(s * (side ? longe ? .92 : 1.12 : 1.24), longe ? 1 : 1.1); c.rotate((/morcego|dragao/.test(w) ? .12 : -.22) - flap * .7 - (longe ? .18 : 0)); if (/morcego|dragao/.test(w)) c.scale(1.35, 1.35); c.globalAlpha = (C.glow ? .82 : 1) * (longe ? .6 : 1);
    if (w === 'asa_anjo' || w === 'asa_fenix') {
      for (let i = 0; i < 5; i++) { c.fillStyle = C.c[i % 2 ? 1 : 0]; c.beginPath(); c.ellipse((6 + i * 4) * sc, (-4 + i * 3.4) * sc, (13 - i * 1.4) * sc, 3.4 * sc, -.5 + i * .18, 0, 7); c.fill() }
      c.fillStyle = C.c[2]; c.beginPath(); c.ellipse(9 * sc, -4 * sc, 9 * sc, 4 * sc, -.4, 0, 7); c.fill();
      if (C.fire && !e.pv && Math.random() < .3) part({ x: cx + s * rnd(8, 24) * sc, y: cy + rnd(-8, 10) * sc, vy: rnd(-40, -15), life: 600, s0: rnd(4, 7), col: pick(C.c) });
    } else if (w === 'asa_morcego' || w === 'asa_dragao') {
      c.fillStyle = C.c[0]; c.beginPath(); c.moveTo(0, -2 * sc); c.lineTo(10 * sc, -14 * sc); c.lineTo(26 * sc, -12 * sc); c.lineTo(24 * sc, -4 * sc); c.lineTo(20 * sc, 2 * sc); c.lineTo(15 * sc, 0); c.lineTo(11 * sc, 6 * sc); c.lineTo(6 * sc, 3 * sc); c.closePath(); c.fill();
      c.strokeStyle = C.c[2]; c.lineWidth = 1.2 * sc; c.beginPath(); c.moveTo(0, -2 * sc); c.lineTo(10 * sc, -14 * sc); c.lineTo(26 * sc, -12 * sc); c.moveTo(10 * sc, -14 * sc); c.lineTo(20 * sc, 2 * sc); c.moveTo(10 * sc, -14 * sc); c.lineTo(11 * sc, 6 * sc); c.stroke();
      c.fillStyle = C.c[1]; c.globalAlpha = .5; c.beginPath(); c.moveTo(10 * sc, -13 * sc); c.lineTo(24 * sc, -11 * sc); c.lineTo(19 * sc, 0); c.closePath(); c.fill();
    } else {   // fada: asas de borboleta translúcidas
      c.fillStyle = hexA(C.c[0], .6); c.strokeStyle = C.c[2]; c.lineWidth = 1 * sc;
      c.beginPath(); c.ellipse(10 * sc, -9 * sc, 11 * sc, 7 * sc, -.6, 0, 7); c.fill(); c.stroke();
      c.fillStyle = hexA(C.c[1], .6); c.beginPath(); c.ellipse(8 * sc, 4 * sc, 7 * sc, 5 * sc, .5, 0, 7); c.fill(); c.stroke();
      if (!e.pv && Math.random() < .08) part({ x: cx + s * rnd(6, 20) * sc, y: cy + rnd(-12, 8) * sc, vy: rnd(-20, 10), vx: rnd(-10, 10), life: 900, s0: 3, col: '#ffffff' });
    }
    c.restore();
  }
  c.restore();
}
/* asas desenhadas em pixel art (assets/cos): linha 0 = vista da frente, 1 = de costas; 4 quadros de bater */
const COSIMG = {};
function cosImg(n) { if (COSIMG[n] !== undefined) return COSIMG[n] && COSIMG[n].complete && COSIMG[n].naturalWidth ? COSIMG[n] : null; const im = new Image(); im.src = 'assets/cos/' + n + '.png?v=14'; COSIMG[n] = im; return null }
/* batida das asas: 0..1 de fase; mais rápida andando */
/* a fase anda sozinha: bate rápido correndo, plana parado e abre de uma vez no golpe (v57) */
function wingPhase(e) { if (e.wF == null) { e.wF = e.ph || 0; e.wT = now } const d = Math.min(200, Math.max(0, now - e.wT)); e.wT = now; const bate = now - (e.atkT || -9e9) < 420; e.wF = (e.wF + d / (bate ? 260 : e.moving ? 430 : 2300)) % 1; e.wG = (e.wG || 0) + ((bate ? 1 : e.moving ? .85 : .42) - (e.wG || 0)) * Math.min(1, d / 160); return e.wF }
/* cópia escurecida da folha de asas (asa do lado de lá) */
const ASAESC = new WeakMap();
function asaEscura(im) { let k = ASAESC.get(im); if (!k) { k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const g = k.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(18,14,34,.42)'; g.fillRect(0, 0, k.width, k.height); ASAESC.set(im, k) } return k }
/* quanto cada asa abre: [ponta mais alta, largura] */
const ASA_AB = { asa_borboleta: [.10, 1.34], asa_gelo: [.10, 1.34], asa_folhas: [.20, 1.36], asa_demonio: [.34, 1.40], asa_diabo: [.34, 1.40], asa_ossos: [.34, 1.40], asa_raio: [.30, 1.40] };
function drawWingSprite(c, e, C, x, by, sc, im) {
  const fw = im.width / 4, fh = im.height / 2, ph = wingPhase(e), fl = Math.sin(ph * Math.PI * 2) * (.25 + .85 * (e.wG || .5)), row = e.dir === 1 ? 1 : 0, side = e.dir === 2 || e.dir === 3;
  const fr = fl > .5 ? 2 : fl > -.2 ? 1 : 0; // quadro desenhado mais próximo da batida
  const k = .62 * sc * (C.q || 1), h = fh * k,   /* v35: maiores e mais abertas para o lado; abre = quanto a ponta sobe */ V = ASA_AB[C.spr] || [.60, 1.44], ab = now - (e.atkT || -9e9) < 420 ? Math.sin((now - e.atkT) / 420 * Math.PI) : 0, abre = V[0] + .10 * fl + .16 * ab, lg = V[1] * (1 + .10 * ab), ay = (C.ay || 34) * k, hw = fw / 2;
  c.save(); c.imageSmoothingEnabled = false; c.translate(x + (side ? (e.dir === 2 ? 2 : -2) * sc : 0), by - (row ? 27 : 33) * sc);
  if (side) {   // de lado: as duas asas saem das costas e abrem para trás; a de longe fica mais escura, um pouco acima
    if (e.dir === 3) c.scale(-1, 1); const esc = asaEscura(im);
    for (const [I, dx, dy, sx, sy, r] of [[esc, -3, -4, .80, .92, .16 + .16 * fl], [im, 1, 0, .96, 1, -.04 + .20 * fl]]) { c.save(); c.translate(dx * sc, dy * sc); c.rotate(-r); c.transform(sx * lg, -abre * .92, 0, sy * (1 - .05 * fl), 0, 0); c.drawImage(I, fr * fw + hw, row * fh, hw, fh, 0, -ay, hw * k, h); c.restore() }
  }
  else { const a = .02 + .16 * fl, sy = 1 - .05 * fl;   // cada asa gira a partir das costas: sobe e desce
    for (const s of [-1, 1]) { c.save(); c.rotate(-s * a); c.transform(lg, -s * abre, 0, sy, 0, 0); c.drawImage(im, fr * fw + (s < 0 ? 0 : hw), row * fh, hw, fh, s < 0 ? -hw * k : 0, -ay, hw * k, h); c.restore() } }
  c.restore();
  // ventinho embaixo quando a asa desce
  if (!e.pv && fl < -.9 && Math.random() < .5) for (let i = 0; i < 2; i++) part({ x: x + rnd(-16, 16) * sc, y: by + (e.lift || 0) - 2, vx: rnd(-40, 40), vy: rnd(-6, 2), life: 380, s0: 1.8, col: '#e6eeff', shape: 'spark' });
  if (!e.pv && Math.random() < (C.fire || C.zap ? .25 : .04)) part({ x: x + rnd(-30, 30) * sc, y: by - (e.lift || 0) - rnd(18, 56) * sc, vy: C.fire ? rnd(-50, -20) : rnd(10, 30), vx: rnd(-8, 8), life: C.zap ? 250 : 1100, s0: C.zap ? 4 : 2.4, col: C.sp || '#ffffff', shape: 'spark' });
  if (C.fire || C.zap) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .25 + .1 * Math.sin(now / 90); c.drawImage(glowTex(C.c[0]), x - 40 * sc, by - 70 * sc, 80 * sc, 60 * sc); c.restore() }
}
function drawAura(c, e, a, x, by, sc) {
  const C = cosItem(a); if (!C) return; const t = now / 1000, col = C.rainbow ? C.c[Math.floor(t * 2) % C.c.length] : C.c[0];
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, by - 2); c.scale(1, .42);
  for (let i = 0; i < 2; i++) { const k = (t * .6 + i * .5) % 1; c.globalAlpha = (1 - k) * .55; c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, (10 + k * 18) * sc, 0, 7); c.stroke() }
  c.globalAlpha = .35 + .1 * Math.sin(t * 4); c.drawImage(glowTex(col), -26 * sc, -26 * sc, 52 * sc, 52 * sc); c.restore();
  if (C.dark) { c.save(); c.translate(x, by - 2); c.scale(1, .42); c.globalAlpha = .45 + .1 * Math.sin(t * 3); const g = c.createRadialGradient(0, 0, 2, 0, 0, 30 * sc); g.addColorStop(0, hexA(C.c[1], .9)); g.addColorStop(1, hexA(C.c[1], 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 30 * sc, 0, 7); c.fill(); c.restore();
    if (!e.pv && Math.random() < .3) part({ x: x + rnd(-14, 14) * sc, y: by - rnd(0, 8), vy: rnd(-40, -16), vx: rnd(-6, 6), life: rnd(900, 1400), s0: rnd(4, 7), s1: rnd(9, 14), col: C.c[1], shape: 'smoke', blend: 'source-over', a: .55 });
    if (C.ghost && !e.pv && Math.random() < .05) part({ x: x + rnd(-16, 16) * sc, y: by - rnd(0, 10), vy: rnd(-50, -30), life: 1300, s0: 6, col: C.c[2], shape: 'skull' }) }
  if (C.rays) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, by - 26 * sc); for (let i = 0; i < 8; i++) { const a = t * .5 + i / 8 * 6.28, L = (36 + 6 * Math.sin(t * 2 + i)) * sc; c.globalAlpha = .16 + .08 * Math.sin(t * 3 + i); c.strokeStyle = C.c[0]; c.lineWidth = 3 * sc; c.beginPath(); c.moveTo(Math.cos(a) * 12 * sc, Math.sin(a) * 12 * sc); c.lineTo(Math.cos(a) * L, Math.sin(a) * L); c.stroke() } c.restore() }
  if (C.stars && !e.pv && Math.random() < .12) part({ x: x + rnd(-26, 26) * sc, y: by - rnd(10, 60) * sc, life: 700, s0: 3, col: '#ffffff', shape: 'spark', vy: -10 });
  if (C.zap && !e.pv && Math.random() < .12) { const a1 = Math.random() * 6.28, r1 = 18 * sc; beam(x + Math.cos(a1) * r1, by - 20 * sc + Math.sin(a1) * r1, x + Math.cos(a1 + .6) * r1 * 1.4, by - 20 * sc + Math.sin(a1 + .6) * r1 * 1.4, { col: pick(C.c), w: 2, life: 120, jag: 4 }) }
  if (!e.pv && Math.random() < .25) { const ang = Math.random() * 6.28; part({ x: x + Math.cos(ang) * 14 * sc, y: by - 2 + Math.sin(ang) * 5 * sc, vy: rnd(-46, -20), vx: rnd(-6, 6), life: rnd(700, 1100), s0: rnd(3, 6), col: C.rainbow ? pick(C.c) : pick(C.c) }) }
}
function drawHat(c, e, h, x, by, sc) {
  const hy = by - 45 * sc + (e.moving ? (Math.floor(now / 85) % 2) * -1 : 0), sd = e.dir === 2 ? -1 : e.dir === 3 ? 1 : 0, back = e.dir === 1, px = (a, b, w, hh, col) => { c.fillStyle = col; c.fillRect(x + a * sc, hy + b * sc, w * sc, hh * sc) };
  c.save(); if (sd) c.translate(sd * 1.5 * sc, 0);
  if (h === 'ch_coroa') { px(-7, -2, 14, 5, '#e8b440'); px(-7, -6, 3, 4, '#e8b440'); px(-1.5, -7, 3, 5, '#e8b440'); px(4, -6, 3, 4, '#e8b440'); px(-7, 2, 14, 1, '#a87a20'); if (!back) { px(-1, -1, 2, 2, '#e5484d'); px(-5, 0, 2, 2, '#3a6ad0'); px(3, 0, 2, 2, '#3ddc84') } px(-6, -2, 12, 1, '#fff1a8') }
  else if (h === 'ch_festa') { c.fillStyle = '#ff6bb0'; c.beginPath(); c.moveTo(x - 6 * sc, hy + 2 * sc); c.lineTo(x + 6 * sc, hy + 2 * sc); c.lineTo(x + sd * 2 * sc, hy - 14 * sc); c.fill(); px(-4, -3, 2, 2, '#ffd166'); px(1, -7, 2, 2, '#5bc0eb'); px(2, -1, 2, 2, '#3ddc84'); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x + sd * 2 * sc, hy - 14 * sc, 2.2 * sc, 0, 7); c.fill() }
  else if (h === 'ch_cartola') { px(-9, 1, 18, 2, '#1c1c22'); px(-6, -12, 12, 13, '#26262e'); px(-6, -3, 12, 2, '#a02a3a'); px(-5, -11, 2, 10, '#3a3a44') }
  else if (h === 'ch_cozinheiro') { px(-7, -1, 14, 4, '#f4f0ea'); c.fillStyle = '#ffffff'; for (const [a, b, r] of [[-4, -6, 5], [3, -7, 5], [0, -10, 5]]) { c.beginPath(); c.arc(x + a * sc, hy + b * sc, r * sc, 0, 7); c.fill() } px(-7, 2, 14, 1, '#d8d4cc') }
  else if (h === 'ch_rena') { c.strokeStyle = '#8a5a34'; c.lineWidth = 2 * sc; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 4 * sc, hy + 1 * sc); c.lineTo(x + s * 7 * sc, hy - 9 * sc); c.moveTo(x + s * 6 * sc, hy - 5 * sc); c.lineTo(x + s * 10 * sc, hy - 7 * sc); c.moveTo(x + s * 7 * sc, hy - 9 * sc); c.lineTo(x + s * 5 * sc, hy - 13 * sc); c.stroke() } if (!back) { c.fillStyle = '#e5484d'; c.beginPath(); c.arc(x + sd * 6 * sc, hy + 14 * sc, 2 * sc, 0, 7); c.fill() } }
  else if (h === 'ch_aureola') { const f = Math.sin(now / 300) * 1.2; c.globalCompositeOperation = 'lighter'; c.drawImage(glowTex('#ffd166'), x - 12 * sc, hy - 14 * sc + f, 24 * sc, 14 * sc); c.strokeStyle = '#ffe9a0'; c.lineWidth = 2 * sc; c.beginPath(); c.ellipse(x, hy - 7 * sc + f, 7 * sc, 2.4 * sc, 0, 0, 7); c.stroke() }
  else if (h === 'ch_peixe') { const w = Math.sin(now / 160) * .15; c.translate(x, hy - 2 * sc); c.rotate(w); c.fillStyle = '#ff9f7a'; c.beginPath(); c.ellipse(0, 0, 9 * sc, 4 * sc, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(8 * sc, 0); c.lineTo(14 * sc, -5 * sc); c.lineTo(14 * sc, 5 * sc); c.fill(); c.fillStyle = '#fff'; c.fillRect(-6 * sc, -2 * sc, 2 * sc, 2 * sc); c.fillStyle = '#000'; c.fillRect(-5.4 * sc, -1.4 * sc, 1 * sc, 1 * sc); c.fillStyle = '#ffc8a8'; c.fillRect(-2 * sc, 1 * sc, 8 * sc, 1 * sc) }
  else if (h === 'ch_bruxa') { c.fillStyle = '#3a2a4a'; c.beginPath(); c.moveTo(x - 6 * sc, hy + 1 * sc); c.lineTo(x + 6 * sc, hy + 1 * sc); c.lineTo(x + (sd * 4 + 5) * sc, hy - 16 * sc); c.fill(); px(-10, 0, 20, 3, '#2a1e38'); px(-6, -2, 12, 2, '#8f4dff'); px(-1, -3, 2, 2, '#ffd166') }
  else if (h === 'ch_viking') { px(-7, -4, 14, 7, '#9aa3ad'); px(-7, 2, 14, 2, '#6b4a2b'); px(-1, -4, 2, 8, '#c9d1d9'); c.strokeStyle = '#f4ecd8'; c.lineWidth = 2.4 * sc; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 6 * sc, hy - 1 * sc); c.quadraticCurveTo(x + s * 13 * sc, hy - 3 * sc, x + s * 11 * sc, hy - 11 * sc); c.stroke() } }
  else if (h === 'ch_tiara') { px(-6, 0, 12, 2, '#c9d1d9'); px(-1, -4, 2, 4, '#c9d1d9'); px(-4, -2, 2, 2, '#c9d1d9'); px(2, -2, 2, 2, '#c9d1d9'); if (!back) { px(-1, -5, 2, 2, '#9fe3ff'); c.globalCompositeOperation = 'lighter'; c.drawImage(glowTex('#9fe3ff'), x - 6 * sc, hy - 10 * sc, 12 * sc, 12 * sc); c.globalCompositeOperation = 'source-over' } }
  else if (h === 'ch_chifres') { c.fillStyle = '#2a1a1a'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 3 * sc, hy + 2 * sc); c.quadraticCurveTo(x + s * 10 * sc, hy - 1 * sc, x + s * 9 * sc, hy - 11 * sc); c.lineTo(x + s * 6 * sc, hy - 2 * sc); c.fill() } }
  else if (h === 'ch_flores') { px(-7, 0, 14, 2, '#3f7a3a'); const F = ['#ff6bb0', '#ffd166', '#ffffff', '#b36bff', '#ff8a3d']; for (let i = 0; i < 5; i++) { px(-7 + i * 3, -2, 3, 3, F[i]); px(-6 + i * 3, -1, 1, 1, '#ffd166') } }
  else if (h === 'ch_cogumelo') { c.fillStyle = '#d23030'; c.beginPath(); c.ellipse(x, hy - 2 * sc, 10 * sc, 6 * sc, 0, Math.PI, 0); c.fill(); px(-9, -2, 18, 2, '#f4ecd8'); for (const [a, b] of [[-5, -6], [2, -7], [5, -4]]) px(a, b, 2, 2, '#ffffff') }
  else if (h === 'ch_relogio') { px(-10, 0, 20, 3, '#3a2616'); px(-6, -13, 12, 13, '#5a3a20'); px(-6, -4, 12, 3, '#1f7a72'); if (!back) { c.fillStyle = '#e0a24a'; c.beginPath(); c.arc(x + sd * 3 * sc, hy - 7 * sc, 4.4 * sc, 0, 7); c.fill(); c.fillStyle = '#e8fff8'; c.beginPath(); c.arc(x + sd * 3 * sc, hy - 7 * sc, 3.2 * sc, 0, 7); c.fill(); c.strokeStyle = '#1a2a2a'; c.lineWidth = sc; for (const [v, l] of [[900, 2.6], [5400, 1.8]]) { const a = now / v; c.beginPath(); c.moveTo(x + sd * 3 * sc, hy - 7 * sc); c.lineTo(x + (sd * 3 + Math.sin(a) * l) * sc, hy - (7 + Math.cos(a) * l) * sc); c.stroke() } } }
  else if (h === 'ch_eclipse') { const Y = hy - 8 * sc, t = now / 1400; c.fillStyle = '#ff9a3a'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + t, r = (i % 2 ? 9 : 12) * sc; c.beginPath(); c.moveTo(x + Math.cos(a - .2) * 6 * sc, Y + Math.sin(a - .2) * 6 * sc); c.lineTo(x + Math.cos(a) * r, Y + Math.sin(a) * r); c.lineTo(x + Math.cos(a + .2) * 6 * sc, Y + Math.sin(a + .2) * 6 * sc); c.fill() } c.fillStyle = '#ffe0a0'; c.beginPath(); c.arc(x, Y, 6.6 * sc, 0, 7); c.fill(); c.fillStyle = '#120e18'; c.beginPath(); c.arc(x, Y, 5.4 * sc, 0, 7); c.fill() }
  else if (h === 'ch_bobo') { for (const [s, k] of [[-1, '#6a2aa0'], [0, '#ffd23a'], [1, '#22b85a']]) { const b = Math.sin(now / 240 + s) * 1.2; c.fillStyle = k; c.beginPath(); c.moveTo(x + (s * 4 - 4) * sc, hy + 2 * sc); c.quadraticCurveTo(x + (s * 7) * sc, hy - (s ? 11 : 15) * sc, x + (s * 13 + b) * sc, hy - (s ? 3 : 14) * sc); c.quadraticCurveTo(x + s * 8 * sc, hy - 2 * sc, x + (s * 4 + 4) * sc, hy + 2 * sc); c.fill(); c.fillStyle = '#fff0a0'; c.beginPath(); c.arc(x + (s * 13 + b) * sc, hy - (s ? 2 : 15) * sc, 2 * sc, 0, 7); c.fill() } px(-8, 1, 16, 3, '#fff4d8') }
  else if (h === 'ch_bolo') { px(-9, -3, 18, 6, '#ffb0d0'); px(-9, -4, 18, 2, '#fff4f8'); px(-6, -9, 12, 5, '#ff8ab8'); px(-6, -10, 12, 2, '#fff4f8'); for (const a of [-4, 0, 4]) { px(a - .6, -14, 1.4, 4, a ? '#6ac8ff' : '#ffe06a'); c.fillStyle = Math.sin(now / 90 + a) > 0 ? '#ffb03a' : '#ffe89a'; c.beginPath(); c.arc(x + a * sc, hy - 15 * sc, 1.5 * sc, 0, 7); c.fill() } for (const a of [-7, -3, 1, 5]) px(a, -1, 1.6, 1.6, ['#6ac8ff', '#ffe06a', '#8affb0', '#c08aff'][(a + 7) / 4]) }
  else if (h === 'ch_gato') { c.fillStyle = '#3a2a2a'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 2 * sc, hy + 1 * sc); c.lineTo(x + s * 8 * sc, hy + 1 * sc); c.lineTo(x + s * 6 * sc, hy - 7 * sc); c.fill(); c.fillStyle = '#ff9ec8'; c.beginPath(); c.moveTo(x + s * 4 * sc, hy); c.lineTo(x + s * 7 * sc, hy); c.lineTo(x + s * 6 * sc, hy - 4 * sc); c.fill(); c.fillStyle = '#3a2a2a' } }
  else if (h === 'ch_pirata') { c.fillStyle = '#1c1c22'; c.beginPath(); c.moveTo(x - 11 * sc, hy + 1 * sc); c.quadraticCurveTo(x, hy - 14 * sc, x + 11 * sc, hy + 1 * sc); c.fill(); px(-10, 0, 20, 2, '#2a2a32'); if (!back) { px(-2, -6, 4, 3, '#f4ecd8'); px(-1, -5, 1, 1, '#000'); px(1, -5, 1, 1, '#000') } px(-10, -1, 20, 1, '#c9a227') }
  else if (h === 'ch_pato') { const b = Math.abs(Math.sin(now / 200)) * -1.5; px(-5, -5 + b, 10, 6, '#f2c94c'); px(-2, -10 + b, 6, 6, '#f2c94c'); px(sd >= 0 ? 4 : -6, -8 + b, 3, 2, '#ff8a3d'); if (!back) px(sd >= 0 ? 1 : -3, -9 + b, 1, 1, '#000') }
  c.restore();
}
function cosTrail(e, r) {
  const C = cosItem(r); if (!C || !e.moving || Math.random() > .55) return; const [x, y] = efeet(e);
  const o = { x: x + rnd(-6, 6), y: y + rnd(-2, 3), vx: rnd(-14, 14), vy: rnd(-26, -6), life: rnd(700, 1200), s0: rnd(3, 6), col: pick(C.c), shape: C.sh === 'heart' ? 'heart' : C.sh, rot: Math.random() * 6, vr: rnd(-3, 3) };
  if (C.so) o.blend = 'source-over'; if (C.sh === 'bubble') { o.s0 = 1.5; o.s1 = rnd(3, 5); o.col2 = 'rgba(160,210,255,.35)' } if (r === 'r_neve') o.vy = rnd(-8, 4);
  part(o);
}
/* chamado pelo render: antes e depois do sprite */
function cosBack(c, e, fx, fy) {
  gearFx(e);
  const on = cosmOn(e); if (!on || e.deadT) { e.lift = 0; return } const sc = e.scale || 1, x = fx + T / 2; e.lift = on.asas ? 11 + 3.5 * Math.sin(wingPhase(e) * Math.PI * 2 + 1.6) : 0; const by = fy + T - 1 - e.lift;
  if (on.aura) drawAura(c, e, on.aura, x, by + e.lift, sc); if (on.asas && e.dir !== 1) drawWings(c, e, on.asas, x, by, sc); if (on.rastro) cosTrail(e, on.rastro);
}
function cosFront(c, e, fx, fy) {
  const on = cosmOn(e); if (!on || e.deadT) return; const sc = e.scale || 1, x = fx + T / 2, by = fy + T - 1 - (e.lift || 0);
  if (on.asas && e.dir === 1) drawWings(c, e, on.asas, x, by, sc); if (on.chapeu) drawHat(c, e, on.chapeu, x, by, sc);
}
function equipCos(id) {
  const C = cosItem(id), M = cosmOf(CH); if (!C) return; M.on[C.t] = M.on[C.t] === id ? null : id;
  const hat = !!M.on.chapeu; if (!!CH.look.cosHat !== hat) { CH.look.cosHat = hat; refreshLook() } else if (typeof olHello === 'function') olHello(); saveAcct();
}
/* janela: loja e guarda-roupa */
let cosTab = 'asas';
function openCosmetics() {
  const M = cosmOf(CH);
  openWin('Cosméticos', `<p class="mut">Só visual: não mudam atributos. Compre com fichas do cassino da taverna (fale com a Rosa). Você tem <b class="gold">${fmt(CH.fichas || 0)} fichas</b>.</p>
    <div class="cos-w"><canvas id="cosPv" width="168" height="168"></canvas><div><div class="tabs">${Object.entries(COSM_T).map(([k, n]) => `<button data-ct="${k}" aria-pressed="${cosTab === k}">${n}</button>`).join('')}</div>
    <div class="cos-g">${COSM.filter(c => c.t === cosTab).map(c => { const own = M.owned.includes(c.id), on = M.on[c.t] === c.id; return `<div class="cos-i${on ? ' on' : ''}"><b>${c.n}</b>${own ? `<button data-ce="${c.id}">${on ? 'Tirar' : 'Usar'}</button>` : c.raide ? `<span class="mut">${c.torre ? 'Loja da Torre' : c.festa ? 'Loja dos Eventos' : c.quest ? 'Prêmio do Santuário' : 'Prêmio da raide'}</span>` : `<button data-cb="${c.id}" ${(CH.fichas || 0) >= c.p ? '' : 'disabled'}>${fmt(c.p)} fichas</button>`}<button class="try" data-cv="${c.id}">ver</button></div>` }).join('')}</div></div></div>`, { wide: 1, after: b => {
      b.querySelectorAll('[data-ct]').forEach(x => x.onclick = () => { cosTab = x.dataset.ct; openCosmetics() });
      b.querySelectorAll('[data-ce]').forEach(x => x.onclick = () => { equipCos(x.dataset.ce); openCosmetics() });
      b.querySelectorAll('[data-cb]').forEach(x => x.onclick = () => { const C = cosItem(x.dataset.cb); if ((CH.fichas || 0) < C.p) return; CH.fichas -= C.p; M.owned.push(C.id); sfx('tadaa'); equipCos(C.id); openCosmetics() });
      b.querySelectorAll('[data-cv]').forEach(x => x.onclick = () => { const C = cosItem(x.dataset.cv); COS_PV.try = { ...M.on, [C.t]: C.id } });
      COS_PV.try = null; cosPreviewLoop(b.querySelector('#cosPv'));
    } });
}
const COS_PV = { try: null };
function cosPreviewLoop(cnv) {
  if (!cnv || !cnv.isConnected) return; const g = cnv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cnv.width, cnv.height); g.imageSmoothingEnabled = false;
  const gr = g.createRadialGradient(84, 140, 4, 84, 140, 80); gr.addColorStop(0, 'rgba(242,212,136,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 168, 168);
  const on = COS_PV.try || cosmOf(CH).on, hatOn = !!on.chapeu, img = hatOn === !!CH.look.cosHat ? P.spr.img : (COS_PV.alt && COS_PV.altK === hatOn ? COS_PV.alt : (COS_PV.altK = hatOn, COS_PV.alt = buildLook(CH.cls, { ...effLook(), cosHat: hatOn })));
  const e = { kind: 'p', spr: { type: 'lpc', img }, dir: Math.floor(now / 2500) % 4 === 3 ? 1 : [0, 3, 0, 2][Math.floor(now / 2500) % 4], moving: false, atkT: -9999, hurtT: -9999, scale: 1, ph: 0, cos: on, anim: 'slash', pv: 1, eu: 1 };
  const mk = 2.4; g.setTransform(mk, 0, 0, mk, 0, 0); const fx = 168 / mk / 2 - 16, fy = 168 / mk - 6 - T; const keepP = e; cosBack(g, keepP, fx, fy); drawSprite(g, e, fx, fy); cosFront(g, keepP, fx, fy);
  requestAnimationFrame(() => cosPreviewLoop(cnv));
}
