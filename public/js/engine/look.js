/* ---------------- aparência (tinge camadas) ---------------- */
const TINTC = {};
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }
function tinted(f, hex) {
  const k = f + hex; if (TINTC[k]) return TINTC[k];
  const im = A.layers[f], c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  if (!hex) return TINTC[k] = c;
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data, [tr, tg, tb] = hexRGB(hex); let mn = 1, mx = 0;
  for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 30) { const l = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / 255; if (l < mn) mn = l; if (l > mx) mx = l }
  const rg = Math.max(.05, mx - mn), abs = A.meta.tint === 'abs';
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue; const l0 = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / 255, k2 = abs ? l0 * 2 : .28 + (l0 - mn) / rg * 1.42;
    if (k2 <= 1) { a[i] = tr * k2; a[i + 1] = tg * k2; a[i + 2] = tb * k2 } else { const e = (k2 - 1) * .8; a[i] = tr + (255 - tr) * e; a[i + 1] = tg + (255 - tg) * e; a[i + 2] = tb + (255 - tb) * e }
  }
  g.putImageData(d, 0, 0); return TINTC[k] = c;
}
function buildLook(cls, look) {
  const m = A.meta, C0 = m.classes[cls], C = look.bt && look.bt !== C0.bt && C0.alt ? { ...C0, bt: C0.alt.bt, body: C0.alt.body, head: C0.alt.head, layers: C0.alt.layers } : C0, bt = C.bt, b = m.base[bt], L = [];
  const add = (list, hex) => list.forEach(e => L.push({ z: e.z, im: tinted(e.f, hex) }));
  const BD = C.body || b.body, HD = C.head || b.head;
  add(BD[look.tone] || BD.light); add(HD[look.tone] || HD.light);
  if (b.eyeSt && b.eyeSt[look.eyes || 'normal']) b.eyeSt[look.eyes || 'normal'].forEach(e => L.push({ z: e.z, im: tinted(e.f, e.g === 'iris' ? (look.eyeC || '#3a2a2e') : null) })); else add(b.eyes);
  if (look.brows && b.brows) add(b.brows, look.hairC);
  if (b.marks) { if (look.scar && b.marks[look.scar]) add(b.marks[look.scar]); if (look.tattoo && b.marks[look.tattoo]) add(b.marks[look.tattoo], look.tatC || '#2a4a9a') }
  const hidesHair = look.hat && !look.cosHat && (C.hideHair ?? ['guerreiro', 'guardiao'].includes(cls));
  if (!hidesHair) add(b.hair[look.hair] || Object.values(b.hair)[0], look.hairC);
  if (bt === 'male' && look.beard && b.beard) add(b.beard, look.hairC);
  for (const e of C.layers) {
    if ((e.g === 'hat' || e.g === 'hatfix') && (!look.hat || look.cosHat)) continue;
    const hatT = 'hatTint' in C ? C.hatTint : (['mago', 'necromante'].includes(cls) ? 'acc' : null);
    const hex = e.g === 'chest' ? look.chestC : e.g === 'legs' ? look.legsC : e.g === 'feet' ? look.feetC : e.g === 'acc' ? look.accC : (e.g === 'hat' && hatT) ? look[hatT + 'C'] : null;
    L.push({ z: e.z, im: tinted(e.f, hex) });
  }
  const c = document.createElement('canvas'); c.width = 832; c.height = 1088; const g = c.getContext('2d');
  L.sort((a, b) => a.z - b.z).forEach(l => g.drawImage(l.im, 0, 0)); return c;
}
function defaultLook(cls) { const C = CLASSES[cls]; return { tone: 'light', hair: A.meta.hair[C.bt][0], hairC: C.cores.hair, chestC: C.cores.chest, legsC: C.cores.legs, feetC: C.cores.feet, accC: C.cores.acc, beard: cls === 'mago', hat: true, eyes: 'normal', eyeC: '#3a2a2e', tatC: '#2a4a9a', brows: false, scar: '', tattoo: '' } }
/* folha de sprite recolorida (pets evoluídos, monstros com cor do editor ADM)
   modo 'color' troca o tom mantendo luz e sombra */
const SHEETC = new Map();
function tintSheet(im, col, k = .6, mode = 'color') {
  if (!im || !col) return im; const key = (im.src || im._id || (im._id = Math.random())) + col + k + mode; let c = SHEETC.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  g.globalCompositeOperation = mode; g.globalAlpha = k; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); SHEETC.set(key, c); return c;
}
/* ---------- equipamento visível: a armadura muda a roupa conforme a raridade ---------- */
const GEAR_PAL = [   // [peito, calça, bota, detalhe] por raridade
  ['#7a6a58', '#5a4e44', '#4a3a2e', '#8a7a62'], ['#4a8a4a', '#3a5a3a', '#4a4030', '#7ac07a'], ['#3a6ab8', '#2a3e6a', '#3a3a4a', '#8ab8ff'],
  ['#8a4ac8', '#4a2a6a', '#3a2a4a', '#c890ff'], ['#e09a2a', '#7a4a1a', '#5a3a1a', '#ffd166'], ['#d8283e', '#5a1018', '#2a0a10', '#ff7a8a'],
];
function gearOn() { return !CH || !CH.set || CH.set.gearLook !== false }
function effLook(ch = CH) {
  const L = { ...ch.look }; if (!gearOn()) return L; const E = ch.eq || {}, P0 = i => it => GEAR_PAL[it.r][i];
  const lift = (hex, it) => { if (!it.ref) return hex; const k = 1 + Math.min(.25, it.ref * .018), [r, g, b] = hexRGB(hex); return '#' + [r, g, b].map(v => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')).join('') };
  if (E.peito) L.chestC = lift(GEAR_PAL[E.peito.r][0], E.peito);
  if (E.calcas) L.legsC = lift(GEAR_PAL[E.calcas.r][1], E.calcas);
  if (E.botas) L.feetC = lift(GEAR_PAL[E.botas.r][2], E.botas);
  const acc = E.amuleto || E.anel || E.peito; if (acc) L.accC = GEAR_PAL[acc.r][3];
  if (E.elmo) L.hat = true;
  return L;
}
/* brilho do equipamento raro (épico pra cima) */
function gearFx(e) {
  if (e.pv || e.deadT) return; let r = 0, n = 0; if (e === P) { if (!gearOn()) return; const E = CH.eq || {}; for (const k in E) if (E[k]) { r = Math.max(r, E[k].r); if (E[k].r >= 3) n++ } } else { r = e.gr || 0; n = r >= 3 ? 3 : 0 }
  if (r < 3 || Math.random() > .06 + n * .03) return; const col = RARITIES[r].c, [x, y] = ecen(e);
  part({ x: x + rnd(-10, 10), y: y + rnd(-14, 12) - (e.lift || 0), vy: rnd(-26, -10), vx: rnd(-6, 6), life: rnd(600, 1000), s0: r >= 5 ? 3 : 2.2, col, shape: 'spark' });
  if (r >= 5 && Math.random() < .3) part({ x: x + rnd(-8, 8), y: y + 14, vy: rnd(-40, -18), life: 520, s0: 4, col: '#ff3d5a' });
}
