/* =====================================================================
   EVOLUÇÃO DAS HABILIDADES (v36) — só visual: o dano, a área e a recarga
   não mudam. O golpe em si fica do mesmo tamanho; o que evolui é a cor,
   o brilho e os detalhes em volta.
     nível 100     brilho mais vivo e faíscas na cor da classe
     nível 1.000   marca da classe no chão, embaixo do alvo
     nível 5.000   segunda cor: rastro que gira e sobe do herói
     nível 10.000  forma Suprema: cor exclusiva, símbolo no chão e aura
   Trajes divinos dão brilho dourado; os sombrios, roxo e preto.
   Efeitos dos outros jogadores aparecem reduzidos, para não pesar.
   ===================================================================== */
const EVO_NV = [100, 1000, 5000, 10000], EVO_NOME = ['Desperta', 'Marcada', 'Dupla', 'Suprema'];
const evoDe = l => l >= 1e4 ? 4 : l >= 5e3 ? 3 : l >= 1e3 ? 2 : l >= 100 ? 1 : 0;
const EVO_COR = {   // [cor da classe, segunda cor, cor Suprema]
  guerreiro: ['#ff7a3a', '#ffd34a', '#ff3a5a'], guardiao: ['#5aa8ff', '#ffe08a', '#3affd8'], mago: ['#8a7aff', '#ff8af0', '#5ae8ff'], arqueira: ['#8ae05a', '#ffe08a', '#3affa0'],
  sacerdotisa: ['#ffe08a', '#ff9ad0', '#fff6c0'], necromante: ['#7affb0', '#b46cff', '#c8ff5a'], monge: ['#ffb84a', '#5ae8ff', '#ff8a2a'], invocador: ['#c08aff', '#7af0ff', '#ff6af0'],
};
const evoCls = s => s === P ? CH && CH.cls : s && s.cls, evoNv = s => s === P ? (CH && (CH._eqLvl || CH.lvl)) || 0 : (s && s.lvl) || 0;
const evoTraje = s => { const o = s === P ? CH && CH.look && CH.look.of : s && s.look && s.look.of, t = o && TRAJE[o]; return t ? t.tipo || '' : '' };
/* símbolo de cada classe, desenhado uma vez e guardado */
const SELOS = new Map();
function selo(cls, cor) {
  const k = cls + cor; let c = SELOS.get(k); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.strokeStyle = cor; g.fillStyle = cor; g.lineCap = g.lineJoin = 'round'; g.shadowColor = cor; g.shadowBlur = 12;
  const L = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke() }, C = (x, y, r, w, a = 0, b = 7) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke() }, pol = (n, r, a0 = -Math.PI / 2) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(a0 + i * 2 * Math.PI / n) * r, Math.sin(a0 + i * 2 * Math.PI / n) * r]);
  C(0, 0, 112, 5); C(0, 0, 100, 2); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; L(i % 3 ? 2 : 5, [Math.cos(a) * 101, Math.sin(a) * 101], [Math.cos(a) * 111, Math.sin(a) * 111]) }
  if (cls === 'guerreiro') { for (const s of [-1, 1]) { L(10, [-s * 48, 52], [s * 54, -56]); L(6, [-s * 60, 30], [-s * 26, 62]) } C(0, 0, 84, 3) }
  else if (cls === 'mago') { L(5, ...pol(3, 86)); L(5, ...pol(3, 86, Math.PI / 2)); C(0, 0, 30, 5); g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill() }
  else if (cls === 'arqueira') { C(-26, 0, 74, 7, -1.15, 1.15); L(3, [4, -68], [4, 68]); L(7, [-74, 0], [70, 0]); L(7, [46, -20], [72, 0], [46, 20]) }
  else if (cls === 'guardiao') { g.lineWidth = 7; g.beginPath(); g.moveTo(0, -78); g.quadraticCurveTo(40, -58, 66, -60); g.quadraticCurveTo(70, 30, 0, 82); g.quadraticCurveTo(-70, 30, -66, -60); g.quadraticCurveTo(-40, -58, 0, -78); g.stroke(); L(8, [0, -44], [0, 44]); L(8, [-34, -12], [34, -12]) }
  else if (cls === 'sacerdotisa') { C(0, 0, 34, 6); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; L(i % 2 ? 3 : 7, [Math.cos(a) * 44, Math.sin(a) * 44], [Math.cos(a) * (i % 2 ? 66 : 86), Math.sin(a) * (i % 2 ? 66 : 86)]) } L(5, [0, -18], [0, 18]); L(5, [-14, -5], [14, -5]) }
  else if (cls === 'necromante') { g.lineWidth = 7; g.beginPath(); g.arc(0, -14, 50, Math.PI * .82, Math.PI * 2.18); g.lineTo(26, 32); g.lineTo(26, 58); g.lineTo(-26, 58); g.lineTo(-26, 32); g.closePath(); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 20, -10, 13, 15, 0, 0, 7); g.fill(); L(4, [s * 9, 40], [s * 9, 57]) } L(5, [-5, 20], [0, 10], [5, 20]) }
  else if (cls === 'monge') { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.lineWidth = 5; g.beginPath(); g.moveTo(0, -22); g.quadraticCurveTo(28, -52, 0, -88); g.quadraticCurveTo(-28, -52, 0, -22); g.stroke(); g.restore() } C(0, 0, 20, 6) }
  else { L(5, ...pol(4, 86)); L(3, ...pol(4, 86, -Math.PI / 4)); g.lineWidth = 6; g.beginPath(); g.moveTo(-50, 0); g.quadraticCurveTo(0, -46, 50, 0); g.quadraticCurveTo(0, 46, -50, 0); g.stroke(); g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill() }
  SELOS.set(k, c); return c;
}
function poeSelo(g, cls, cor, x, y, r, a, rot) { if (a <= .01) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.translate(x, y); g.scale(1, .5); g.rotate(rot); g.imageSmoothingEnabled = true; g.drawImage(selo(cls, cor), -r, -r, r * 2, r * 2); g.restore() }
let evoN = 0, evoT = 0;
function evolui(s, t, c, sk) {
  const n = evoDe(evoNv(s)), tj = evoTraje(s); if (!n && !tj) return; const cls = evoCls(s), K = EVO_COR[cls]; if (!K) return;
  if (now - evoT > 1000) { evoT = now; evoN = 0 } const meu = s === P; if (++evoN > (meu ? 14 : 8)) return;   // muita gente lutando: corta
  const leve = !meu || !gq().glow, cor = tj === 'div' ? '#ffe28a' : tj === 'som' ? '#a85cff' : n === 4 ? K[2] : K[0], p = palOf(cor), p2 = palOf(tj === 'som' ? '#5a2ab0' : tj === 'div' ? '#ffffff' : K[1]), [sx, sy] = efeet(s), al = sk && sk.rad && c && c.x != null, [ax, ay] = al ? [c.x, c.y] : t ? efeet(t) : [sx, sy];
  if (n >= 1 || tj) { eFlare(sx, sy - 22, 24, p, { life: 300 }); if (!leve) eFly(ax, ay - 16, 5 + n, 'faisca' in (typeof GL3 !== 'undefined' ? GL3 : {}) ? 'faisca' : 'estrela', p, { v: 62, life: 620 }) }
  if (n >= 2) { const r = al ? Math.min(74, sk.rad * T * .72) : 30, q = n === 4 && !leve; f3(q ? 1000 : 760, (g, k) => poeSelo(g, cls, cor, ax, ay, r * (.86 + .14 * eo(Math.min(1, k * 3))), (1 - k) * (k < .12 ? k * 8 : 1) * (leve ? .4 : .7), k * .9), { ground: 1 }) }
  if (n >= 3 && !leve) { const a0 = Math.random() * 6; f3(720, (g, k) => { for (let i = 0; i < 6; i++) { const a = a0 + i * 1.047 + k * 5, r = 26 - k * 10, x = sx + Math.cos(a) * r, y = sy - 6 - k * 46 + Math.sin(a) * r * .4, im = glowTex(i % 2 ? cor : K[1]), z = 9 * (1 - k) + 2; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k) * .9; g.drawImage(im, x - z, y - z, z * 2, z * 2); g.restore() } }) }
  if (n === 4) { eShock(sx, sy, 40, p, { w: 4, life: 460 }); if (!leve) { eShock(ax, ay, al ? Math.min(80, sk.rad * T * .8) : 34, p2, { w: 5, life: 560 }); f3(520, (g, k) => { const w = 15 * (1 - k), h = 92; g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(0, ay, 0, ay - h); q.addColorStop(0, hexA(cor, .55 * (1 - k))); q.addColorStop(1, hexA(cor, 0)); g.fillStyle = q; g.fillRect(ax - w, ay - h, w * 2, h); g.restore() }) } }
}
/* ---------- a cor da própria magia ---------- */
const EVO_HUE = { gf: 350, gm: 46, gg: 190, mf: 208, mg: 288, ma: 44, hp: 192, hv: 292, hh: 45, ap: 162, at: 292, as: 330, tb: 44, tv: 268, tj: 172, sl: 196, sn: 322, su: 345, no: 188, np: 296, ns: 276, ie: 272, id: 158, is: 338 };
/* nomes: 'v1~' mais viva · 'v2~' um pouco para o lado · 'm208~' mistura (segunda cor) · 'h208~' cor nova · 'div~' ouro e branco · 'som~' roxo e preto */
function hsl3(hex) { const [r, g, b] = hexRGB(hex).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d / (1 - Math.abs(2 * l - 1)), l] }
function hex3([h, s, l]) { h = (h % 360 + 360) % 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1); const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0') }; return '#' + f(0) + f(8) + f(4) }
function palVar(p, v) {
  const t = v[0], H = +v.slice(1, -1); return p.map((c, i) => { if (typeof c !== 'string' || c[0] !== '#') return c; let [h, s, l] = hsl3(c);
    if (v === 'v1~') { s *= 1.2; l += i > 0 ? .03 : 0 } else if (v === 'v2~') { h += 14; s *= 1.25; l += i > 0 ? .04 : 0 } else if (v === 'div~') { h = i === 0 ? 38 : 47; s = i === 3 ? .4 : .95; l = [.3, .56, .76, .97][i] } else if (v === 'som~') { h = 274; s = i === 3 ? .8 : .85; l = [.1, .42, .66, .9][i] } else if (t === 'h' || t === 'm') { h = H; s = Math.max(s, i === 3 ? .5 : .82); l = i === 3 ? Math.max(l, .93) : l } return hex3([h, s, l]) });
}
const evoSorteia = v => v[0] === 'm' && v !== 'mar~' ? (Math.random() < .5 ? 'h' + v.slice(1) : 'v2~') : v;   // segunda cor: metade dos brilhos já sai na cor nova
function evoVar(s, id) { const tj = evoTraje(s); if (tj === 'div') return 'div~'; if (tj === 'som') return 'som~'; const n = evoDe(evoNv(s)); if (n < 3) return n ? 'v' + n + '~' : ''; const h = EVO_HUE[id.slice(0, 2)]; return h == null ? 'v2~' : (n === 4 ? 'h' : 'm') + h + '~' }
const comVar = (v, f) => { const a = PALV; PALV = v; try { return f() } finally { PALV = a } };
for (const id in SKFX) {
  const o = SKFX[id]; SKFX[id] = function (s, t, c, hit, sk) {
    if (!s) return o.call(this, s, t, c, hit, sk); const pri = !(c && (c.tick || c.k)), v = evoVar(s, id); if (pri && now - (o._ev || 0) > (sk && sk.k === 'zone' ? 500 : 60)) { o._ev = now; try { evolui(s, t, c, sk) } catch (e) { window.__fxe = String(e.stack).slice(0, 300) } }
    if (!v) return o.call(this, s, t, c, hit, sk); const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => typeof f === 'function' ? st(() => comVar(v, () => f(...a)), ms) : st(f, ms, ...a);
    try { return comVar(v, () => o.call(this, s, t, c, hit && ((...a) => comVar(v, () => hit(...a))), sk)) } finally { window.setTimeout = st } };
}
/* aura Suprema: o símbolo gira devagar embaixo do herói, para todo mundo ver */
{ const b0 = cosBack; cosBack = function (c, e, fx, fy) { if (!e.deadT && !e.pv && evoNv(e) >= 1e4 && (e === P || e.kind === 'r')) { const cls = evoCls(e), K = EVO_COR[cls]; if (K) { const tj = evoTraje(e); poeSelo(c, cls, tj === 'div' ? '#ffe28a' : tj === 'som' ? '#a85cff' : K[2], fx + T / 2, fy + T - 3, 25, .5 + .14 * Math.sin(now / 420), now / 2600) } } b0(c, e, fx, fy) } }
/* aviso quando muda de etapa */
{ const g0 = gainXp; gainXp = function (n) { const a = CH ? evoDe(CH.lvl) : 0; g0(n); const b = CH ? evoDe(CH.lvl) : 0; if (b > a) { banner('Suas habilidades evoluíram!', `Forma ${EVO_NOME[b - 1]} · nível ${fmt(EVO_NV[b - 1])}`); log(`Suas habilidades chegaram à forma ${EVO_NOME[b - 1]}.`, 'y') } } }
