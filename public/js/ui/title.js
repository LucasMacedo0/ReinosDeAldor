/* =====================================================================
   TELA DE ENTRADA ANIMADA — castelo à noite, lua, estrelas, nuvens
   passando e vagalumes. Desenhada num canvas de meia resolução.
   ===================================================================== */
const TTL = { c: null, g: null, night: null, wins: [], stars: [], clouds: [], flies: [], W: 0, H: 0 };
function titleInit() {
  const c = $('ttl'); if (!c) return false; TTL.c = c; TTL.g = c.getContext('2d');
  const im = A.castelo; if (!im) return false;
  /* castelo noturno: escurece e azula tudo, menos as janelas acesas */
  const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const g = k.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, k.width, k.height), p = d.data; TTL.wins = [];
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue; const r = p[i], gg = p[i + 1], b = p[i + 2];
    if (r > 200 && gg > 150 && b < 140) { const j = i / 4; if (Math.random() < .25) TTL.wins.push([j % k.width, (j / k.width) | 0]); continue }
    const l = (r * .3 + gg * .55 + b * .15) / 255; p[i] = 18 + l * 70; p[i + 1] = 22 + l * 78; p[i + 2] = 48 + l * 120;
  }
  g.putImageData(d, 0, 0); TTL.night = k;
  for (let i = 0; i < 140; i++) TTL.stars.push([Math.random(), Math.random() * .62, Math.random() * 6, Math.random() < .12 ? 2 : 1]);
  for (let i = 0; i < 7; i++) TTL.clouds.push({ x: Math.random(), y: .06 + Math.random() * .38, s: .6 + Math.random() * .9, v: .004 + Math.random() * .008, seed: i * 13.7 });
  for (let i = 0; i < 36; i++) TTL.flies.push({ x: Math.random(), y: .6 + Math.random() * .38, a: Math.random() * 6, b: Math.random() * 6, sp: .3 + Math.random() * .6 });
  return true;
}
const CLOUDC = new Map();
function cloudSprite(seed) {
  if (CLOUDC.has(seed)) return CLOUDC.get(seed); const c = document.createElement('canvas'); c.width = 220; c.height = 70; const g = c.getContext('2d'); let s = seed;
  const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 14; i++) { const x = 30 + R() * 160, y = 30 + R() * 20 - Math.abs(x - 110) * .1, r = 14 + R() * 18; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(150,160,200,.55)'); gr.addColorStop(1, 'rgba(150,160,200,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
  CLOUDC.set(seed, c); return c;
}
/* céu e lua, e depois colinas e castelo: pintados uma vez por tamanho de tela */
function titleCamadas(W, H) {
  const nova = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g] };
  { const [c, g] = nova(); TTL.ceu = c; const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#060818'); sky.addColorStop(.55, '#141a3a'); sky.addColorStop(1, '#2a2440'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const mx = W * .78, my = H * .18, mr = Math.max(14, H * .07), mg = g.createRadialGradient(mx, my, mr * .6, mx, my, mr * 4); mg.addColorStop(0, 'rgba(200,210,255,.35)'); mg.addColorStop(1, 'rgba(200,210,255,0)'); g.fillStyle = mg; g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    g.fillStyle = '#e8ecff'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.fillStyle = 'rgba(160,170,210,.5)'; for (const [dx, dy, r] of [[-.3, -.2, .22], [.25, .15, .16], [-.05, .4, .12]]) { g.beginPath(); g.arc(mx + dx * mr, my + dy * mr, r * mr, 0, 7); g.fill() } }
  { const [c, g] = nova(); TTL.terra = c; g.fillStyle = '#10142a'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H * .78 - Math.sin(x / W * 5 + 1) * H * .05 - Math.sin(x / W * 13) * H * .015); g.lineTo(W, H); g.fill();
    const N = TTL.night, k = Math.min(1.25, (H * .66) / N.height), cwid = N.width * k, chh = N.height * k, cx = (cw > 860 ? W * .34 : W * .5) - cwid / 2, cy = H * .9 - chh; TTL.cas = [Math.round(cx), Math.round(cy)];
    /* luz das janelas: três grupos prontos, que piscam em tempos diferentes */
    TTL.luz = [0, 1, 2].map(n => { const c = document.createElement('canvas'); c.width = Math.ceil(cwid) + 16; c.height = Math.ceil(chh) + 16; const q = c.getContext('2d'); q.globalCompositeOperation = 'lighter'; q.globalAlpha = .1; for (let i = n * 3; i < TTL.wins.length; i += 9) { const [wx, wy] = TTL.wins[i]; q.drawImage(glowTex('#ffb347'), wx * k + 1, wy * k + 1, 14, 14) } return c }); g.drawImage(N, cx, cy, cwid, chh);
    const fog = g.createLinearGradient(0, H * .82, 0, H); fog.addColorStop(0, 'rgba(60,70,120,0)'); fog.addColorStop(1, 'rgba(60,70,120,.45)'); g.fillStyle = fog; g.fillRect(0, H * .8, W, H * .2);
    g.fillStyle = '#080a16'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, H * .93 - Math.sin(x / W * 7 + 2) * H * .03); g.lineTo(W, H); g.fill() }
}
function drawTitle(passo) {
  const on = SCREEN === 'login' || SCREEN === 'chars', c = TTL.c || $('ttl'); if (!c) return; if (c.hidden === on) c.hidden = !on; if (!on) return;
  if (!TTL.night && !titleInit()) return;
  const q = Math.min(.5, 960 / cw), W = Math.ceil(cw * q), H = Math.ceil(ch_ * q); if (c.width !== W || c.height !== H || !TTL.ceu) { c.width = W; c.height = H; titleCamadas(W, H) } const g = TTL.g, t = now / 1000;
  g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(TTL.ceu, 0, 0); g.fillStyle = '#e6ebff';
  for (const [x, y, ph, sz] of TTL.stars) { g.globalAlpha = .35 + .65 * Math.max(0, Math.sin(t * 1.6 + ph)); g.fillRect((x * W) | 0, (y * H) | 0, sz, sz) }
  g.globalAlpha = .9; for (const cl of TTL.clouds) { cl.x += cl.v * (passo || 0) / 1000; if (cl.x > 1.25) cl.x = -.35; const sp = cloudSprite(cl.seed), w = sp.width * cl.s * (H / 400), h = sp.height * cl.s * (H / 400); g.drawImage(sp, cl.x * W - w / 2, cl.y * H, w, h) }
  g.globalAlpha = 1; g.drawImage(TTL.terra, 0, 0); g.globalCompositeOperation = 'lighter'; const [cx, cy] = TTL.cas;
  TTL.luz.forEach((c, i) => { g.globalAlpha = .55 + .45 * Math.sin(t * 2.2 + i * 2.1); g.drawImage(c, cx - 8, cy - 8) });
  for (const f of TTL.flies) { const x = (f.x + Math.sin(t * f.sp + f.a) * .03) * W, y = (f.y + Math.cos(t * f.sp * 1.3 + f.b) * .025) * H, a = Math.max(0, Math.sin(t * 2 * f.sp + f.a * 3)); if (a < .05) continue; g.globalAlpha = a; g.drawImage(glowTex('#d6ff6a'), x - 5, y - 5, 10, 10); g.fillStyle = '#f4ffc0'; g.fillRect(x | 0, y | 0, 1, 1) }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
