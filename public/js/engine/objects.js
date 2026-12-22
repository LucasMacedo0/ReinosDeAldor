/* =====================================================================
   OBJETOS DO MAPA — casas, árvores, enfeites. Suporta espelhar, girar,
   escala e cor (definidos no editor ADM).
   Campos de um objeto: s (sprite), x, y (canto de cima do desenho original),
   fl (espelhado), rot (0/90/180/270), sc (escala), tint (cor), ta (força da cor 0–1),
   tm (modo da cor: 'color' troca o tom, 'multiply' escurece, 'screen' clareia)
   Sprites "d:nome" vêm do atlas das dungeons (cristais, ossos, estandartes…)
   ===================================================================== */
function objSrc(s) { if (s.startsWith('x:')) { const r = A.extra && A.extra[s.slice(2)]; return r ? { im: A.extraAtlas, r } : null } if (s.startsWith('d:')) { const r = A.dthemes.rects[s.slice(2)]; return r ? { im: A.decor, r } : null } const r = A.city.rects[s]; return r ? { im: A.cityAtlas, r } : null }
function allObjNames() { return [...Object.keys(A.city.rects).filter(n => !/^flame/.test(n)), ...Object.keys(A.dthemes.rects).filter(n => !A.city.rects[n]).map(n => 'd:' + n), ...Object.keys(A.extra || {}).map(n => 'x:' + n)] }
const OBJC = new Map();
function objCanvas(o) {
  const S = objSrc(o.s); if (!S) return null; const key = `${o.s}|${o.fl ? 1 : 0}|${o.rot || 0}|${o.sc || 1}|${o.tint || ''}|${o.ta ?? .6}|${o.tm || ''}`;
  let c = OBJC.get(key); if (c) return c;
  const [rx, ry, rw, rh] = S.r, sc = o.sc || 1, rot = ((o.rot || 0) % 360 + 360) % 360, sw = rot % 180 ? rh : rw, sh = rot % 180 ? rw : rh;
  c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw * sc)); c.height = Math.max(1, Math.round(sh * sc)); const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.translate(c.width / 2, c.height / 2); g.rotate(rot * Math.PI / 180); if (o.fl) g.scale(-1, 1); g.scale(sc, sc);
  g.drawImage(S.im, rx, ry, rw, rh, -rw / 2, -rh / 2, rw, rh); g.setTransform(1, 0, 0, 1, 0, 0);
  if (o.tint) {   // cor: pinta o desenho mantendo luz, sombra e contorno
    g.globalCompositeOperation = o.tm || 'color'; g.globalAlpha = o.ta ?? .6; g.fillStyle = o.tint; g.fillRect(0, 0, c.width, c.height);
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(objCanvas({ ...o, tint: null }), 0, 0); g.globalCompositeOperation = 'source-over';
  }
  OBJC.set(key, c); if (OBJC.size > 3000) OBJC.delete(OBJC.keys().next().value); return c;
}
/* caixa onde o objeto é desenhado (mantém o pé no mesmo lugar) */
function objBox(o) {
  const S = objSrc(o.s); if (!S) return { x: o.x, y: o.y, w: 1, h: 1, foot: o.y };
  const [, , rw, rh] = S.r, sc = o.sc || 1, rot = ((o.rot || 0) % 360 + 360) % 360, w = (rot % 180 ? rh : rw) * sc, h = (rot % 180 ? rw : rh) * sc;
  const foot = o.y + rh, cx = o.x + rw / 2; return { x: Math.round(cx - w / 2), y: Math.round(foot - h), w: Math.round(w), h: Math.round(h), foot, cx };
}
function drawObj(c, o, alpha = 1) { const cv = objCanvas(o); if (!cv) return; const b = objBox(o); if (alpha < 1) c.globalAlpha = alpha; c.drawImage(cv, b.x, b.y); if (alpha < 1) c.globalAlpha = 1 }
/* desenho animado (dungeons): teia balança presa no topo; cristal pulsa com brilho */
function drawObjAnim(c, o, alpha = 1) {
  const cv = objCanvas(o); if (!cv) return; const b = objBox(o);
  if (o.anim === 'sway') { const a = Math.sin(now / 900 + o.ph) * .07 + Math.sin(now / 370 + o.ph * 2) * .02; c.save(); c.globalAlpha = alpha * .9; c.translate(b.x + b.w / 2, b.y); c.rotate(a); c.drawImage(cv, -b.w / 2, 0); c.restore(); return }
  drawObj(c, o, alpha);
  if (o.anim === 'pulse') { const k = .5 + .5 * Math.sin(now / 520 + o.ph), [r, g, bl] = o.ac; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .05 + .16 * k; c.drawImage(cv, b.x, b.y); c.globalAlpha = .12 + .18 * k; const R = Math.max(b.w, b.h) * (.5 + .1 * k); c.drawImage(glowTex(o.hx || (o.hx = '#' + [r, g, bl].map(v => v.toString(16).padStart(2, '0')).join(''))), b.x + b.w / 2 - R, b.y + b.h * .45 - R, R * 2, R * 2); c.restore();
    if (Math.random() < .04) part({ x: b.x + b.w * Math.random(), y: b.y + b.h * Math.random() * .7, vy: rnd(-24, -8), life: 900, s0: 3, col: o.hx || '#ffffff' }) }
}
/* quadros que um objeto bloqueia quando é colocado no editor */
function objFoot(o) {
  const b = objBox(o), s = o.s.replace(/^[dx]:/, ''), tw = Math.max(1, Math.round(b.w / T)), tiles = [];
  let fw = 1, fh = 1;
  if (/^(house|temple|tent|fbed|sfbed)/.test(s)) { fw = Math.max(1, Math.floor(b.w / T) - 1); fh = Math.max(1, Math.round(b.h / T) - 1) }
  else if (/^(stall|crates|carts|fountain|boulder|rcluster|mboulder|big|maple|sword)/.test(s)) { fw = Math.max(1, tw - 1); fh = Math.max(1, Math.round(b.h / T / 2.4)) }
  else if (/^(oak|cherry|apple|pine|tall|xtree|bcry1|gcry1|pcry1|rcry1|column|well|anvil|stove|cauldron|lion|goddess|pillar|portal|bench|barrels|urn|lamp|brazier|chest|potted|rowboat|beds|fantoche|cama|mesa|cadeira|estante|lareira|armario|vaso|barril|roleta|veio|carrinho|escora)/.test(s)) { fw = /^(rowboat|bench|beds|portal|well|cama|mesa|lareira|roleta|veio)/.test(s) ? Math.max(1, tw - 1) : 1; fh = 1 }
  else return tiles;   // flores, arbustos, grama: não bloqueiam
  const ftx = Math.floor((b.cx - fw * T / 2 + T / 2) / T), fty = Math.floor((b.foot - 4) / T);
  for (let dy = 0; dy < fh; dy++) for (let dx = 0; dx < fw; dx++) tiles.push([ftx + dx, fty - dy]);
  return tiles;
}
