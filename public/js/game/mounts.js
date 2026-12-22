/* =====================================================================
   MONTARIAS — pixel art no mesmo estilo das asas (assets/cos/m_*.png,
   feitas com ferramentas_arte/cos/montarias.py). Folha 6x4 quadros de
   150x120: linhas 0/1 de frente (atrás/na frente do cavaleiro), 2/3 de
   costas, 4/5 de lado. As voadoras usam as próprias asas do jogo.
   Só nas cidades (fora de casas, arena e dungeons): deixam o herói
   mais rápido. Compra com fichas, em Cosméticos → Montarias.
   ===================================================================== */
const MOUNTS = [
  { id: 'm_cavalo', n: 'Cavalo Baio', p: 600, spd: 35, seat: 31 },
  { id: 'm_guerra', n: 'Corcel de Guerra', p: 1400, spd: 40, seat: 31 },
  { id: 'm_unicornio', n: 'Unicórnio', p: 2200, spd: 45, seat: 31, sp: '#ffb0e8' },
  { id: 'm_lobo', n: 'Lobo Cinzento', p: 800, spd: 38, seat: 22 },
  { id: 'm_sombras', n: 'Lobo das Sombras', p: 1600, spd: 42, seat: 22, sp: '#b070ff' },
  { id: 'm_tigre', n: 'Tigre das Neves', p: 1800, spd: 42, seat: 22, sp: '#bfe8ff' },
  { id: 'm_javali', n: 'Javali de Guerra', p: 900, spd: 36, seat: 20 },
  { id: 'm_pegaso', n: 'Pégaso', p: 3000, spd: 55, seat: 31, fly: 1, wings: 'asa_celeste', wy: 25 },
  { id: 'm_grifo', n: 'Grifo Real', p: 3200, spd: 55, seat: 25, fly: 1, wings: 'asa_dourada', wy: 22 },
  { id: 'm_dragao', n: 'Dragão Rubro', p: 4500, spd: 60, seat: 24, fly: 1, wings: 'asa_diabo', wy: 22, sp: '#ff7a3a' },
  { id: 'm_dragao_gelo', n: 'Dragão de Gelo', p: 4500, spd: 60, seat: 24, fly: 1, wings: 'asa_gelo', wy: 22, sp: '#dff6ff' },
  { id: 'm_dragao_ossos', n: 'Dragão de Ossos', p: 4800, spd: 60, seat: 24, fly: 1, wings: 'asa_ossos', wy: 22, sp: '#9be37c' },
  { id: 'm_corcel_fogo', n: 'Corcel Flamejante', p: 5000, spd: 62, seat: 31, fly: 1, wings: 'asa_fogo', wy: 25, sp: '#ffb347', fire: 1 },
];
for (const m of MOUNTS) COSM.push({ ...m, t: 'montaria', c: [m.sp || '#f2d488'], mount: 1 });
COSM_T.montaria = 'Montarias';
const MFW = 150, MFH = 120, MCX = 75, MGY = 114, MK = .56;
function mountOf(e) { const on = cosmOn(e); return on && on.montaria ? MOUNTS.find(m => m.id === on.montaria) : null }
/* montaria aparece? só na cidade, fora de casas e da arena (ou na prévia) */
function riding(e) { if (e.pv) return !!mountOf(e); if (e !== P && !e.cos) return false; if (e === P && CH && CH.set && CH.set.noRide) return false; return !!(mountOf(e) && MAP && MAP.kind === 'city' && !MAP.inside && !MAP.arena && !e.deadT) }
function mountSpeed() { const m = P && riding(P) ? mountOf(P) : null; return m ? m.spd : 0 }
function mountFrame(e) { return e.moving ? Math.floor(now / 120 + (e.ph || 0) * 3) % 4 : 0 }
function mountHover(e, m) { return m.fly ? 9 + 3 * Math.sin(now / 520 + (e.ph || 0)) : 0 }
function drawMountLayer(c, e, m, x, gy, layer) {
  const im = cosImg(m.id); if (!im) return; const sc = e.scale || 1, fr = mountFrame(e), d = e.dir;
  const row = (d === 0 ? 0 : d === 1 ? 2 : 4) + layer; if (d >= 2 && layer === 1) return;
  const k = MK * sc, w = MFW * k, h = MFH * k; c.save(); c.imageSmoothingEnabled = false; c.translate(x, gy);
  if (d === 2) c.scale(-1, 1);
  c.drawImage(im, fr * MFW, row * MFH, MFW, MFH, -MCX * k, -MGY * k, w, h); c.restore();
}
function drawMountWings(c, e, m, x, gy) {
  if (!m.wings) return; const W = cosItem(m.wings); if (!W) return; const im = cosImg(W.spr); if (!im) return; const sc = e.scale || 1;
  const fake = { ...e, dir: e.dir, moving: true, ph: (e.ph || 0) + .3, pv: e.pv }; const side = e.dir >= 2;
  const ox = side ? (e.dir === 3 ? -2 : 2) * sc : 0, wy = (m.wy + (e.dir === 1 ? 4 : 0)) * sc;
  drawWingSprite(c, fake, { ...W, ay: (W.ay || 40) - 4 }, x + ox, gy - wy + 33 * sc, sc * (side ? 1.15 : 1.05), im);
}
/* troca a ordem de desenho: montaria atrás, cavaleiro, montaria na frente */
const cosBack0 = cosBack, cosFront0 = cosFront;
cosBack = function (c, e, fx, fy) {
  gearFx(e); const m = riding(e) ? mountOf(e) : null;
  if (!m) { cosBack0(c, e, fx, fy); return }
  const on = cosmOn(e), sc = e.scale || 1, x = fx + T / 2, hov = mountHover(e, m), fr = mountFrame(e), bob = e.moving ? Math.abs(Math.sin(fr / 4 * Math.PI * 2)) * 1.5 : Math.sin(now / 600) * .5;
  const gy = fy + T - 1 - hov; e.lift = m.seat * sc + hov + bob;
  if (on.aura) drawAura(c, e, on.aura, x, fy + T - 1, sc);
  if (hov) { c.save(); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, fy + T - 3, 20 * sc, 6 * sc, 0, 0, 7); c.fill(); c.restore() }
  if (e.dir !== 1) drawMountWings(c, e, m, x, gy);
  drawMountLayer(c, e, m, x, gy, 0);
  if (on.rastro) cosTrail(e, on.rastro);
  if (!e.pv && e.moving && Math.random() < (m.fire ? .5 : m.fly ? .15 : .25)) { const [px, py] = [x + rnd(-14, 14) * sc, fy + T - 2 - (m.fire ? hov : 0)]; part({ x: px, y: py, vx: rnd(-20, 20), vy: m.fire ? rnd(-50, -20) : rnd(-14, -4), life: m.fire ? 600 : 420, s0: m.fire ? 4 : 2.2, col: m.sp || (m.fly ? '#e6eeff' : 'rgba(160,140,110,.7)'), shape: m.sp ? 'spark' : undefined, blend: m.sp ? undefined : 'source-over' }) }
  e._mgy = gy;
};
cosFront = function (c, e, fx, fy) {
  const m = riding(e) ? mountOf(e) : null;
  if (!m) { cosFront0(c, e, fx, fy); return }
  const on = cosmOn(e), sc = e.scale || 1, x = fx + T / 2, gy = e._mgy ?? fy + T - 1;
  drawMountLayer(c, e, m, x, gy, 1);
  if (e.dir === 1) drawMountWings(c, e, m, x, gy);
  if (on.chapeu) drawHat(c, e, on.chapeu, x, fy + T - 1 - (e.lift || 0), sc);
};
/* o herói vai mais rápido montado */
function toggleRide() { CH.set.noRide = !CH.set.noRide; log(CH.set.noRide ? 'Você desceu da montaria.' : 'Você montou!', 'b'); sfx('click') }
