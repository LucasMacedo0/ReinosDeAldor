import './particulas.js'; // ordem de carga
import { A, P } from '../../core/estado.js';
import { efeet, FX } from './particulas.js';
/* =====================================================================
   EFEITOS ANIMADOS 2D — quadros desenhados (assets/fx, gerados por
   arte/fx/fxgen.py). As folhas em tons de cinza são coloridas aqui
   por paletas; cada classe usa as suas cores.
   anim(nome, x, y, { pal, sc, sy, rot, vr, life, layer:'g'|'t', follow, a, loop, light })
   ===================================================================== */
const FXPAL = {
  fogo: [
    [60, 8, 4],
    [200, 40, 10],
    [255, 120, 30],
    [255, 210, 90],
    [255, 255, 235],
  ],
  arcano: [
    [30, 10, 60],
    [110, 40, 200],
    [180, 100, 255],
    [230, 180, 255],
    [255, 255, 255],
  ],
  gelo: [
    [10, 30, 70],
    [40, 120, 220],
    [110, 200, 255],
    [200, 240, 255],
    [255, 255, 255],
  ],
  sagrado: [
    [60, 40, 0],
    [200, 140, 30],
    [255, 210, 90],
    [255, 240, 180],
    [255, 255, 255],
  ],
  sombra: [
    [20, 0, 30],
    [90, 20, 150],
    [150, 60, 230],
    [120, 255, 140],
    [240, 255, 240],
  ],
  roxo: [
    [20, 0, 40],
    [80, 20, 140],
    [150, 70, 240],
    [210, 160, 255],
    [255, 240, 255],
  ],
  veneno: [
    [10, 30, 5],
    [40, 120, 30],
    [110, 210, 60],
    [190, 255, 120],
    [240, 255, 220],
  ],
  sangue: [
    [40, 0, 0],
    [140, 10, 20],
    [230, 40, 40],
    [255, 140, 120],
    [255, 240, 230],
  ],
  aco: [
    [30, 30, 40],
    [120, 130, 150],
    [200, 210, 225],
    [240, 245, 255],
    [255, 255, 255],
  ],
  natureza: [
    [5, 30, 10],
    [30, 140, 60],
    [110, 230, 120],
    [200, 255, 200],
    [255, 255, 255],
  ],
  lua: [
    [20, 20, 60],
    [90, 100, 200],
    [170, 180, 255],
    [220, 225, 255],
    [255, 255, 255],
  ],
  terra: [
    [40, 20, 5],
    [130, 70, 25],
    [210, 140, 60],
    [255, 210, 130],
    [255, 250, 220],
  ],
};
const FXC = new Map();
function fxRect(name) {
  return A.fxj && (A.fxj.l[name] ? { r: A.fxj.l[name], c: 0 } : A.fxj.c[name] ? { r: A.fxj.c[name], c: 1 } : null);
}
/* v166: um quadro de cada vez, na hora em que aparece. Pintar a folha inteira segurava o jogo na primeira magia */
const RASCX = {};
function fxQuadro(name, pal, fi) {
  const key = name + '|' + pal + '|' + fi,
    pronto = FXC.get(key);
  if (pronto) return pronto;
  const R = fxRect(name);
  if (!R) return null;
  const r = R.r,
    w = r.fw,
    h = r.fh,
    sx = r.x + (fi % r.per) * w,
    sy = r.y + Math.floor(fi / r.per) * h,
    cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  if (R.c) {
    g.drawImage(A.fxc, sx, sy, w, h, 0, 0, w, h);
    FXC.set(key, cv);
    return cv;
  }
  const t = w + 'x' + h;
  if (!RASCX[t]) {
    const q = document.createElement('canvas');
    q.width = w;
    q.height = h;
    RASCX[t] = q.getContext('2d', { willReadFrequently: true });
  }
  const s = RASCX[t];
  s.clearRect(0, 0, w, h);
  s.drawImage(A.fxl, sx, sy, w, h, 0, 0, w, h);
  const d = s.getImageData(0, 0, w, h),
    p = d.data,
    P = FXPAL[pal] || FXPAL.aco,
    lut = P._lut || (P._lut = new Uint8Array(768));
  if (!P._ok) {
    P._ok = 1;
    for (let v = 0; v < 256; v++) {
      const t = (v / 255) * (P.length - 1),
        i = Math.min(P.length - 2, Math.floor(t)),
        f = t - i;
      for (let k = 0; k < 3; k++) lut[v * 3 + k] = P[i][k] + (P[i + 1][k] - P[i][k]) * f;
    }
  }
  for (let i = 0; i < p.length; i += 4) {
    const v = p[i];
    p[i] = lut[v * 3];
    p[i + 1] = lut[v * 3 + 1];
    p[i + 2] = lut[v * 3 + 2];
    p[i + 3] = Math.min(255, v * 1.15);
  }
  g.putImageData(d, 0, 0);
  FXC.set(key, cv);
  return cv;
}
FX.anims = [];
function anim(name, x, y, o = {}) {
  const R = fxRect(name);
  if (!R) return null;
  const a = {
    name,
    pal: o.pal || 'aco',
    x,
    y,
    t: -(o.delay || 0),
    life: o.life || R.r.n * 55,
    sc: o.sc || 1,
    sy: o.sy || 1,
    rot: o.rot || 0,
    vr: o.vr || 0,
    layer: o.layer || 't',
    follow: o.follow,
    a: o.a ?? 1,
    loop: o.loop || 0,
    light: o.light,
    ay: o.ay ?? 0.5,
    solid: R.c,
    fade: o.fade,
  };
  FX.anims.push(a);
  return a;
}
function updAnims(dt) {
  for (const a of FX.anims) {
    a.t += dt;
    a.rot += (a.vr * dt) / 1000;
  }
  FX.anims = FX.anims.filter(a => a.t < a.life);
}
function drawAnims(c, layer) {
  for (const a of FX.anims) {
    if (a.layer !== layer || a.t < 0) continue;
    const R = fxRect(a.name),
      r = R.r;
    const k = a.t / a.life,
      fi = a.loop ? Math.floor(a.t / a.loop) % r.n : Math.min(r.n - 1, Math.floor(k * r.n)),
      cv = fxQuadro(a.name, a.pal, fi);
    if (!cv) continue;
    let x = a.x,
      y = a.y;
    if (a.follow) {
      const f = a.follow === P ? efeet(P) : efeet(a.follow);
      x = f[0] + (a.ox || 0);
      y = f[1] + (a.oy || 0);
    }
    const w = r.fw * a.sc,
      h = r.fh * a.sc * a.sy;
    c.save();
    c.globalCompositeOperation = a.solid ? 'source-over' : 'lighter';
    c.globalAlpha = a.a * (a.fade ? Math.min(1, (1 - k) * 4, a.t / 120) : 1);
    c.translate(x, y);
    if (a.rot) c.rotate(a.rot);
    c.drawImage(cv, 0, 0, r.fw, r.fh, -w / 2, -h * a.ay, w, h);
    c.restore();
  }
}
/* luz das animações no mapa escuro */
function animLights(hole) {
  for (const a of FX.anims)
    if (a.light && a.t >= 0)
      hole(
        a.follow ? efeet(a.follow)[0] : a.x,
        a.follow ? efeet(a.follow)[1] : a.y,
        a.light * (1 - (a.t / a.life) * 0.6),
        0.8,
      );
}
/* sprites de projéteis */
const PSPR = {
  fireball: ['p_cometa', 'fogo'],
  meteor: ['p_meteoro', 'fogo'],
  arcane: ['p_orbe', 'arcano'],
  holy: ['p_orbe', 'sagrado'],
  shadow: ['p_orbe', 'sombra'],
  poison: ['p_orbe', 'veneno'],
  orb: ['p_orbe', 'aco'],
  star: ['p_orbe', 'lua'],
  skull: ['p_orbe', 'sombra'],
  frost: ['p_gelo'],
  ice: ['p_gelo'],
  bone: ['p_osso'],
  arrow: ['p_flecha', 'aco'],
  arrowPower: ['p_flecha', 'sagrado'],
  arrowPoison: ['p_flecha', 'veneno'],
  arrowFire: ['p_flecha', 'fogo'],
  arrowStar: ['p_flecha', 'lua'],
};
function drawProjSprite(c, p) {
  const m = PSPR[p.style];
  if (!m || !A.fxj) return false;
  const name = m[0],
    pal = p.pal || m[1] || 'aco',
    R = fxRect(name);
  if (!R) return false;
  const r = R.r;
  const ang = p.fall ? Math.atan2(p.ty - p.sy, p.tx - p.sx) : Math.atan2(p.ty - p.y || 0.001, p.tx - p.x || 0.001),
    fi = Math.floor(p.t / 60) % r.n,
    cv = fxQuadro(name, pal, fi);
  if (!cv) return false;
  const base =
    name === 'p_orbe'
      ? p.size / 12
      : name === 'p_flecha'
        ? Math.max(0.8, p.size / 8)
        : name === 'p_meteoro'
          ? p.size / 12
          : p.size / 11;
  const w = r.fw * base,
    h = r.fh * base;
  c.save();
  c.globalCompositeOperation = R.c ? 'source-over' : 'lighter';
  c.globalAlpha = 1;
  c.translate(p.x, p.y);
  c.rotate(name === 'p_orbe' ? p.t / 120 : ang);
  c.drawImage(cv, 0, 0, r.fw, r.fh, -w * (name === 'p_orbe' ? 0.5 : 0.72), -h / 2, w, h);
  c.restore();
  if (name === 'p_flecha') {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(ang);
    c.fillStyle = '#e8eef5';
    c.beginPath();
    c.moveTo(6, 0);
    c.lineTo(-2, -3.4);
    c.lineTo(-2, 3.4);
    c.fill();
    c.restore();
  }
  return true;
}

export { drawProjSprite, updAnims, drawAnims, animLights, anim };
export function $set_drawAnims(v) {
  return (drawAnims = v);
}
export function $set_animLights(v) {
  return (animLights = v);
}
