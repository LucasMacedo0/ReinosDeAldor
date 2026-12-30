import '../desenho/estradas.js'; // ordem de carga
import { pick, T } from '../../core/util.js';
import { now, dt } from '../../core/estado.js';
import { sfx } from '../audio.js';
import { drawProjSprite, updAnims } from './animacoes.js';
import { pos } from '../../jogo/mundo/mapas.js';
import { gq, GFX } from '../desenho/quadro.js';
/* =====================================================================
   EFEITOS VISUAIS: partículas com brilho, projéteis, raios, pilares,
   ondas de choque, marcas no chão, tremor de tela.
   Para criar um efeito novo, adicione uma entrada em FXP no fim do arquivo.
   ===================================================================== */
const FX = { parts: [], projs: [], rings: [], beams: [], pillars: [], decals: [], tele: [], flash: null };
const GLOW = {};
function glowTex(col) {
  if (GLOW[col]) return GLOW[col];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.18, col);
  gr.addColorStop(0.5, hexA(col, 0.35));
  gr.addColorStop(1, hexA(col, 0));
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return (GLOW[col] = c);
}
function hexA(h, a) {
  if (h[0] !== '#') return h;
  const n = parseInt(h.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
const rnd = (a, b) => a + Math.random() * (b - a);
/* v182: on = o reflexo de alguém está sendo fotografado: a arma e o traje não soltam faísca uma segunda vez.
   f = parte das faíscas de enfeite que sai neste quadro. O sorteio delas é feito a cada quadro: num monitor de 144 saíam mais que o
   dobro de brasas e bolhas do que num de 60, e elas mesmas derrubavam o FPS. Agora todo mundo vê a quantidade dos 60 */
const FOTO = { on: 0, f: 1 };
function part(o) {
  if (FOTO.on || (FOTO.f < 1 && Math.random() > FOTO.f)) return;
  if (typeof GFX !== 'undefined' && gq().pskip && !o.keep && Math.random() < gq().pskip) return;
  FX.parts.push({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 600,
    t: 0,
    s0: 8,
    s1: 0,
    col: '#ffffff',
    a: 1,
    g: 0,
    drag: 0.98,
    shape: 'glow',
    blend: 'lighter',
    rot: 0,
    vr: 0,
    z: 0,
    vz: 0,
    ...o,
  });
}
function burst(x, y, o = {}) {
  const n = o.n || 14;
  for (let i = 0; i < n; i++) {
    const a = (o.ang ?? Math.random() * Math.PI * 2) + (o.ang != null ? rnd(-(o.spread || 0.5), o.spread || 0.5) : 0),
      s = rnd(o.spd0 ?? (o.spd || 120) * 0.3, o.spd || 120);
    part({
      x: x + rnd(-(o.jx || 0), o.jx || 0),
      y: y + rnd(-(o.jy || 0), o.jy || 0),
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s * (o.flat ?? 0.6) - (o.up || 0),
      life: rnd((o.life || 600) * 0.6, o.life || 600),
      s0: rnd((o.size || 8) * 0.6, o.size || 8),
      s1: o.size1 ?? 0,
      col: Array.isArray(o.col) ? pick(o.col) : o.col || '#fff',
      g: o.g || 0,
      drag: o.drag ?? 0.94,
      shape: o.shape || 'glow',
      blend: o.blend || 'lighter',
      a: o.a ?? 1,
      vr: rnd(-6, 6),
      rot: Math.random() * 6,
    });
  }
}
function ring(x, y, o = {}) {
  FX.rings.push({
    x,
    y,
    r0: o.r0 || 4,
    r1: o.r || 60,
    col: o.col || '#fff',
    life: o.life || 450,
    t: 0,
    w: o.w || 4,
    fill: o.fill || 0,
    flat: o.flat ?? 0.55,
  });
}
function pillar(x, y, o = {}) {
  FX.pillars.push({ x, y, col: o.col || '#ffe08a', h: o.h || 260, w: o.w || 26, life: o.life || 700, t: 0 });
}
function beam(x1, y1, x2, y2, o = {}) {
  FX.beams.push({
    x1,
    y1,
    x2,
    y2,
    col: o.col || '#9fd0ff',
    life: o.life || 260,
    t: 0,
    w: o.w || 4,
    jag: o.jag || 0,
    pts: null,
  });
}
function decal(x, y, o = {}) {
  FX.decals.push({
    x,
    y,
    r: o.r || 30,
    col: o.col || 'rgba(0,0,0,.5)',
    life: o.life || 4000,
    t: 0,
    kind: o.kind || 'scorch',
    rot: Math.random() * 6,
    seed: Math.random() * 1e4,
  });
}
/* v144: a tela não treme mais. Quem chama continua igual; aqui não acontece nada */
function shake() {}
function flash(col, a = 0.35) {
  FX.flash = { col, a, t: 0, life: 260 };
}
function proj(x, y, tgt, o) {
  FX.projs.push({
    x,
    y,
    sx: x,
    sy: y,
    tgt,
    tx: o.tx ?? 0,
    ty: o.ty ?? 0,
    spd: o.spd || 520,
    style: o.style || 'orb',
    col: o.col || '#9fd0ff',
    col2: o.col2 || '#ffffff',
    size: o.size || 10,
    onHit: o.onHit,
    t: 0,
    arc: o.arc || 0,
    homing: o.homing ?? 1,
    dead: 0,
    wob: Math.random() * 6,
    fall: o.fall || 0,
    dur: o.dur || 0,
    pal: o.pal,
  });
}
const ecen = e => {
  const [x, y] = pos(e);
  return [x + T / 2, y + T / 2 - 14 * (e.scale || 1)];
};
const efeet = e => {
  const [x, y] = pos(e);
  return [x + T / 2, y + T - 4];
};

/* ---------------- atualização ---------------- */
function updFX(dt) {
  const s = dt / 1000;
  if (typeof updAnims === 'function') updAnims(dt);
  for (const p of FX.parts) {
    p.t += dt;
    p.vx *= p.drag;
    p.vy = p.vy * p.drag + p.g * s;
    p.x += p.vx * s;
    p.y += p.vy * s;
    p.rot += p.vr * s;
  }
  FX.parts = FX.parts.filter(p => p.t < p.life);
  if (FX.parts.length > 2600) FX.parts.splice(0, FX.parts.length - 2600);
  for (const k of ['rings', 'pillars', 'beams', 'decals']) {
    for (const r of FX[k]) r.t += dt;
    FX[k] = FX[k].filter(r => r.t < r.life);
  }
  for (const p of FX.projs) {
    p.t += dt;
    let tx = p.tx,
      ty = p.ty;
    if (p.tgt && p.homing && (p.tgt.hp > 0 || p.tgt.deadT)) {
      [tx, ty] = ecen(p.tgt);
      p.tx = tx;
      p.ty = ty;
    }
    if (p.fall) {
      const k = Math.min(1, p.t / p.dur);
      p.x = p.sx + (tx - p.sx) * k;
      p.y = p.sy + (ty - p.sy) * k * k;
      if (k >= 1) {
        p.dead = 1;
        p.onHit && p.onHit(tx, ty);
      }
    } else {
      const dx = tx - p.x,
        dy = ty - p.y,
        d = Math.hypot(dx, dy),
        st = p.spd * s;
      if (d <= st + 4) {
        p.dead = 1;
        p.x = tx;
        p.y = ty;
        p.onHit && p.onHit(tx, ty);
      } else {
        p.x += (dx / d) * st;
        p.y += (dy / d) * st;
        if (p.arc) p.y -= Math.sin(Math.min(1, p.t / 400) * Math.PI) * p.arc * s;
      }
    }
    trail(p);
  }
  FX.projs = FX.projs.filter(p => !p.dead && p.t < 4000);
  for (const t of FX.tele) t.t += dt;
  if (FX.lit) {
    FX.lit.t += dt;
    if (FX.lit.t > FX.lit.life) FX.lit = null;
  }
  if (FX.flash) {
    FX.flash.t += dt;
    if (FX.flash.t > FX.flash.life) FX.flash = null;
  }
}
function trail(p) {
  const st = p.style,
    x = p.x,
    y = p.y;
  if (st === 'fireball') {
    if (Math.random() < 0.8)
      part({
        x: x + rnd(-4, 4),
        y: y + rnd(-4, 4),
        vx: rnd(-50, 50),
        vy: rnd(-60, 10),
        g: 260,
        drag: 0.97,
        life: rnd(500, 900),
        s0: rnd(4, 7),
        s1: 1,
        col: pick(['#ffdf7a', '#ffb347', '#fff1a8']),
        shape: 'spark',
      });
    part({
      x: x + rnd(-3, 3),
      y: y + rnd(-3, 3),
      vx: rnd(-20, 20),
      vy: rnd(-40, -10),
      life: 380,
      s0: rnd(10, 16),
      col: pick(['#ff7a2f', '#ffb347', '#ff4d1f']),
    });
    if (Math.random() < 0.35)
      part({
        x,
        y,
        vx: rnd(-10, 10),
        vy: rnd(-30, -10),
        life: 700,
        s0: 10,
        s1: 22,
        col: 'rgba(40,30,30,1)',
        shape: 'smoke',
        blend: 'source-over',
        a: 0.35,
      });
  } else if (st === 'frost') {
    part({
      x: x + rnd(-4, 4),
      y: y + rnd(-4, 4),
      vx: rnd(-25, 25),
      vy: rnd(-25, 25),
      life: 450,
      s0: 6,
      col: pick(['#bfefff', '#7fd3ff', '#ffffff']),
    });
    if (Math.random() < 0.4)
      part({ x, y, vx: rnd(-40, 40), vy: rnd(-10, 40), life: 600, s0: 3, col: '#ffffff', shape: 'spark' });
  } else if (st === 'arcane') {
    const a = p.t / 40 + p.wob;
    part({
      x: x + Math.cos(a) * 8,
      y: y + Math.sin(a) * 8,
      life: 420,
      s0: 7,
      col: pick(['#c58cff', '#8f6bff', '#ff8cf0']),
    });
  } else if (st === 'shadow') {
    part({
      x: x + rnd(-5, 5),
      y: y + rnd(-5, 5),
      vx: rnd(-20, 20),
      vy: rnd(-30, 0),
      life: 500,
      s0: rnd(8, 14),
      col: pick(['#7a3cff', '#3b1a66', '#c084fc']),
    });
  } else if (st === 'holy') {
    part({
      x: x + rnd(-3, 3),
      y: y + rnd(-3, 3),
      vx: rnd(-15, 15),
      vy: rnd(-15, 15),
      life: 420,
      s0: 8,
      col: pick(['#ffe08a', '#fff4c2', '#ffd166']),
    });
  } else if (st === 'poison') {
    part({
      x: x + rnd(-4, 4),
      y: y + rnd(-4, 4),
      vx: rnd(-10, 10),
      vy: rnd(-25, 5),
      life: 520,
      s0: rnd(7, 12),
      col: pick(['#9be37c', '#4fd15a', '#c8ff70']),
    });
  } else if (st === 'bone') {
    part({ x, y, life: 260, s0: 6, col: '#e8e2d0' });
  } else if (st.startsWith('arrow')) {
    const c =
      st === 'arrowFire'
        ? '#ff9a3d'
        : st === 'arrowPoison'
          ? '#9be37c'
          : st === 'arrowPower'
            ? '#fde68a'
            : st === 'arrowStar'
              ? '#bfe3ff'
              : null;
    if (c) part({ x, y, life: 300, s0: 9, col: c });
    else if (Math.random() < 0.5) part({ x, y, life: 200, s0: 4, col: '#fff4d8' });
  } else if (st === 'meteor') {
    part({
      x: x + rnd(-6, 6),
      y: y + rnd(-6, 6),
      vx: rnd(-20, 20),
      vy: rnd(-60, -20),
      life: 500,
      s0: rnd(14, 22),
      col: pick(['#ff7a2f', '#ffb347', '#ff4d1f', '#fff1a8']),
    });
    part({
      x,
      y,
      vy: -20,
      life: 900,
      s0: 12,
      s1: 30,
      col: 'rgba(40,30,30,1)',
      shape: 'smoke',
      blend: 'source-over',
      a: 0.3,
    });
  } else if (st === 'star') {
    part({ x: x + rnd(-2, 2), y, life: 360, s0: 9, col: pick([p.col, '#ffffff']) });
  } else if (st === 'skull') {
    part({
      x: x + rnd(-6, 6),
      y: y + rnd(-6, 6),
      vy: -30,
      life: 600,
      s0: 14,
      col: pick(['#7a3cff', '#c084fc', '#3b1a66']),
    });
  } else if (st === 'ice') {
    part({ x: x + rnd(-3, 3), y, life: 300, s0: 6, col: '#cfefff' });
  } else {
    part({ x: x + rnd(-2, 2), y: y + rnd(-2, 2), life: 300, s0: p.size * 0.9, col: p.col });
  }
}

/* ---------------- desenho ---------------- */
function drawDecals(c) {
  for (const d of FX.decals) {
    const k = d.t / d.life,
      a = k < 0.1 ? k * 10 : k > 0.7 ? (1 - k) / 0.3 : 1;
    c.save();
    c.globalAlpha = a;
    c.translate(d.x, d.y);
    c.scale(1, 0.55);
    if (d.kind === 'scorch') {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, d.r);
      g.addColorStop(0, 'rgba(10,6,4,.75)');
      g.addColorStop(0.6, 'rgba(20,10,6,.4)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, d.r, 0, 7);
      c.fill();
    } else if (d.kind === 'ice') {
      drawIce(c, d, a);
      c.restore();
      continue;
    } else if (d.kind === 'ember') {
      c.globalCompositeOperation = 'lighter';
      const fl = 0.6 + 0.4 * Math.sin(now / 90 + d.seed);
      c.globalAlpha = a * fl;
      c.drawImage(glowTex('#ff8a2f'), -d.r, -d.r, d.r * 2, d.r * 2);
      c.fillStyle = '#ffd27a';
      c.fillRect(-1.5, -1.5, 3, 3);
    } else if (d.kind === 'glyph') {
      c.globalCompositeOperation = 'lighter';
      c.rotate(d.rot + d.t / 1500);
      c.strokeStyle = d.col;
      c.lineWidth = 2.5;
      c.shadowColor = d.col;
      c.beginPath();
      c.arc(0, 0, d.r, 0, 7);
      c.stroke();
      c.beginPath();
      c.arc(0, 0, d.r * 0.72, 0, 7);
      c.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        c.beginPath();
        c.moveTo(Math.cos(a) * d.r * 0.72, Math.sin(a) * d.r * 0.72);
        c.lineTo(Math.cos(a + 2.1) * d.r * 0.72, Math.sin(a + 2.1) * d.r * 0.72);
        c.stroke();
      }
      const g = c.createRadialGradient(0, 0, 0, 0, 0, d.r);
      g.addColorStop(0, hexA(d.col, 0.25));
      g.addColorStop(1, hexA(d.col, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, d.r, 0, 7);
      c.fill();
    } else {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, d.r);
      g.addColorStop(0, d.col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.globalCompositeOperation = d.kind === 'glow' ? 'lighter' : 'source-over';
      c.beginPath();
      c.arc(0, 0, d.r, 0, 7);
      c.fill();
    }
    c.restore();
  }
  for (const t of FX.tele) {
    const k = Math.min(1, t.t / t.dur);
    c.save();
    c.translate(t.x, t.y);
    c.scale(1, 0.55);
    c.fillStyle = `rgba(255,40,40,${0.12 + 0.1 * k})`;
    c.beginPath();
    c.arc(0, 0, t.r, 0, 7);
    c.fill();
    c.fillStyle = `rgba(255,60,40,${0.25 + 0.25 * k})`;
    c.beginPath();
    c.arc(0, 0, t.r * k, 0, 7);
    c.fill();
    c.strokeStyle = `rgba(255,120,90,${0.6 + 0.4 * Math.sin(t.t / 60)})`;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, t.r, 0, 7);
    c.stroke();
    c.restore();
  }
}
/* bolha pronta, uma imagem para cada tamanho (de quarto em quarto de ponto) e cor */
const BOLHAS = new Map();
function bolhaTex(dentro, fora, n) {
  const k = dentro + fora + n;
  let q = BOLHAS.get(k);
  if (q) return q;
  if (BOLHAS.size > 300) BOLHAS.clear();
  const s = n / 4,
    l = Math.ceil(s + 1) * 2;
  q = document.createElement('canvas');
  q.width = q.height = l * 4;
  const g = q.getContext('2d');
  g.scale(4, 4);
  g.translate(l / 2, l / 2);
  g.fillStyle = dentro;
  g.beginPath();
  g.arc(0, 0, s, 0, 7);
  g.fill();
  g.strokeStyle = fora;
  g.stroke();
  g.globalAlpha = 0.8;
  g.fillStyle = '#ffffff';
  g.fillRect(-s * 0.45, -s * 0.5, Math.max(1, s * 0.35), Math.max(1, s * 0.35));
  BOLHAS.set(k, q);
  return q;
}
function drawFX(c) {
  c.save();
  for (const r of FX.rings) {
    const k = r.t / r.life,
      e = 1 - Math.pow(1 - k, 3),
      rr = r.r0 + (r.r1 - r.r0) * e;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 1 - k;
    c.save();
    c.translate(r.x, r.y);
    c.scale(1, r.flat);
    if (r.fill) {
      const g = c.createRadialGradient(0, 0, rr * 0.3, 0, 0, rr);
      g.addColorStop(0, hexA(r.col, 0));
      g.addColorStop(0.8, hexA(r.col, 0.35));
      g.addColorStop(1, hexA(r.col, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, rr, 0, 7);
      c.fill();
    }
    c.strokeStyle = r.col;
    c.lineWidth = r.w * (1 - k) + 1;
    c.beginPath();
    c.arc(0, 0, rr, 0, 7);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.globalAlpha = (1 - k) * 0.6;
    c.lineWidth = Math.max(1, r.w * 0.35 * (1 - k));
    c.beginPath();
    c.arc(0, 0, rr, 0, 7);
    c.stroke();
    c.restore();
  }
  for (const p of FX.pillars) {
    const k = p.t / p.life,
      a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85,
      w = p.w * (k < 0.15 ? 0.4 + k * 4 : 1 - (k - 0.15) * 0.6);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = a;
    const g = c.createLinearGradient(p.x - w, 0, p.x + w, 0);
    g.addColorStop(0, hexA(p.col, 0));
    g.addColorStop(0.5, p.col);
    g.addColorStop(1, hexA(p.col, 0));
    c.fillStyle = g;
    c.fillRect(p.x - w, p.y - p.h, w * 2, p.h);
    const g2 = c.createLinearGradient(p.x - w * 0.3, 0, p.x + w * 0.3, 0);
    g2.addColorStop(0, 'rgba(255,255,255,0)');
    g2.addColorStop(0.5, 'rgba(255,255,255,.9)');
    g2.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g2;
    c.fillRect(p.x - w * 0.3, p.y - p.h, w * 0.6, p.h);
    c.drawImage(glowTex(p.col), p.x - w * 2.5, p.y - w * 1.4, w * 5, w * 2.8);
  }
  for (const b of FX.beams) {
    const k = b.t / b.life;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 1 - k;
    let pts = [
      [b.x1, b.y1],
      [b.x2, b.y2],
    ];
    if (b.jag) {
      if (!b.pts || Math.random() < 0.5) {
        const n = 9;
        b.pts = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          b.pts.push([
            b.x1 + (b.x2 - b.x1) * t + (i % n ? rnd(-b.jag, b.jag) : 0),
            b.y1 + (b.y2 - b.y1) * t + (i % n ? rnd(-b.jag, b.jag) : 0),
          ]);
        }
      }
      pts = b.pts;
    }
    for (const [w, col] of [
      [b.w * 3, hexA(b.col, 0.35)],
      [b.w, b.col],
      [Math.max(1, b.w * 0.4), '#ffffff'],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (const q of pts.slice(1)) c.lineTo(q[0], q[1]);
      c.stroke();
    }
  }
  for (const p of FX.projs) {
    if (typeof drawProjSprite === 'function' && drawProjSprite(c, p)) continue;
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter';
    if (p.style.startsWith('arrow')) {
      const a = Math.atan2(p.ty - p.y, p.tx - p.x);
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = '#d9c7a0';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(p.x - Math.cos(a) * 16, p.y - Math.sin(a) * 16);
      c.lineTo(p.x, p.y);
      c.stroke();
      c.fillStyle = '#e8eef5';
      c.beginPath();
      c.moveTo(p.x + Math.cos(a) * 4, p.y + Math.sin(a) * 4);
      c.lineTo(p.x + Math.cos(a + 2.5) * 4, p.y + Math.sin(a + 2.5) * 4);
      c.lineTo(p.x + Math.cos(a - 2.5) * 4, p.y + Math.sin(a - 2.5) * 4);
      c.fill();
      if (p.style !== 'arrow') {
        c.globalCompositeOperation = 'lighter';
        const col =
          p.style === 'arrowFire'
            ? '#ff9a3d'
            : p.style === 'arrowPoison'
              ? '#9be37c'
              : p.style === 'arrowStar'
                ? '#bfe3ff'
                : '#fde68a';
        c.drawImage(glowTex(col), p.x - 16, p.y - 16, 32, 32);
      }
    } else if (p.style === 'bone' || p.style === 'ice') {
      const a = Math.atan2(p.ty - p.y, p.tx - p.x);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(a);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = p.style === 'bone' ? '#efe8d6' : '#d8f4ff';
      c.beginPath();
      c.moveTo(14, 0);
      c.lineTo(-10, -4);
      c.lineTo(-6, 0);
      c.lineTo(-10, 4);
      c.closePath();
      c.fill();
      c.restore();
      c.globalCompositeOperation = 'lighter';
      c.drawImage(glowTex(p.style === 'bone' ? '#e8e2d0' : '#7fd3ff'), p.x - 14, p.y - 14, 28, 28);
    } else {
      const s =
        p.size * (p.style === 'meteor' ? 3.2 : p.style === 'fireball' ? 2.4 : 2) * (1 + 0.12 * Math.sin(p.t / 40));
      c.drawImage(glowTex(p.col), p.x - s, p.y - s, s * 2, s * 2);
      c.drawImage(glowTex(p.col2), p.x - s * 0.45, p.y - s * 0.45, s * 0.9, s * 0.9);
    }
  }
  for (const p of FX.parts) {
    const k = p.t / p.life,
      s = p.s0 + (p.s1 - p.s0) * k,
      a = p.a * (1 - k) * (k < 0.08 ? k / 0.08 : 1);
    if (a <= 0 || s <= 0) continue;
    c.globalAlpha = a;
    c.globalCompositeOperation = p.blend;
    if (p.shape === 'glow') c.drawImage(glowTex(p.col), p.x - s, p.y - s, s * 2, s * 2);
    else if (p.shape === 'spark') {
      c.strokeStyle = p.col;
      c.lineWidth = Math.max(1, s * 0.35);
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
      c.stroke();
    } else if (p.shape === 'smoke') {
      c.fillStyle = p.col;
      c.beginPath();
      c.arc(p.x, p.y, s, 0, 7);
      c.fill();
    } else if (p.shape === 'shard' || p.shape === 'leaf') {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.col;
      c.beginPath();
      if (p.shape === 'shard') {
        c.moveTo(0, -s);
        c.lineTo(s * 0.35, 0);
        c.lineTo(0, s);
        c.lineTo(-s * 0.35, 0);
      } else c.ellipse(0, 0, s, s * 0.45, 0, 0, 7);
      c.fill();
      c.restore();
    } else if (p.shape === 'coin') {
      c.fillStyle = p.col;
      c.beginPath();
      c.ellipse(p.x, p.y, s * 0.6 * Math.abs(Math.cos(p.t / 90)) + 0.5, s * 0.6, 0, 0, 7);
      c.fill();
      c.fillStyle = '#fff4c2';
      c.fillRect(p.x - 0.5, p.y - s * 0.3, 1, s * 0.6);
    } else if (p.shape === 'flor') {
      c.fillStyle = p.col;
      for (let i = 0; i < 6; i++) {
        const a = (p.rot || 0) + i * 1.0472;
        c.beginPath();
        c.arc(p.x + Math.cos(a) * s * 0.75, p.y + Math.sin(a) * s * 0.5, s * 0.46, 0, 6.3);
        c.fill();
      }
      c.fillStyle = '#ffc83a';
      c.beginPath();
      c.arc(p.x, p.y, s * 0.42, 0, 6.3);
      c.fill();
    } else if (p.shape === 'heart') {
      c.fillStyle = p.col;
      c.beginPath();
      c.arc(p.x - s * 0.28, p.y - s * 0.1, s * 0.32, 0, 7);
      c.arc(p.x + s * 0.28, p.y - s * 0.1, s * 0.32, 0, 7);
      c.fill();
      c.beginPath();
      c.moveTo(p.x - s * 0.58, p.y);
      c.lineTo(p.x + s * 0.58, p.y);
      c.lineTo(p.x, p.y + s * 0.6);
      c.fill();
    } else if (p.shape === 'bubble') {
      c.globalAlpha = Math.min(1, a * 1.3);
      const im = bolhaTex(p.col2 || p.col, p.col, Math.max(1, Math.round(s * 4)));
      c.drawImage(im, p.x - im.width / 8, p.y - im.width / 8, im.width / 4, im.width / 4);
      if (p.t > p.life - dt * 1.5 && !p.pop) {
        p.pop = 1;
        burst(p.x, p.y, { n: 4, col: p.col, spd: 50, life: 300, size: 2, shape: 'spark' });
      }
    } else if (p.shape === 'skull') {
      c.fillStyle = p.col;
      c.beginPath();
      c.arc(p.x, p.y, s * 0.6, 0, 7);
      c.fill();
      c.fillStyle = '#000';
      c.fillRect(p.x - s * 0.3, p.y - s * 0.1, s * 0.2, s * 0.2);
      c.fillRect(p.x + s * 0.1, p.y - s * 0.1, s * 0.2, s * 0.2);
    }
  }
  c.restore();
}

/* ---------------- efeitos especiais v9 ---------------- */
/* brasas que ficam no chão piscando depois da bola de fogo */
function emberFloor(x, y, n, r) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28,
      d = Math.random() * r;
    decal(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.55, { r: rnd(6, 11), kind: 'ember', life: rnd(1200, 2600) });
  }
}
/* raio que cai do céu: ilumina a tela inteira por um instante */
function skyBolt(t) {
  if (!t) return;
  const [x, y] = ecen(t),
    top = y - 520;
  beam(x + rnd(-60, 60), top, x, y, { col: '#cfe0ff', w: 7, jag: 22, life: 260 });
  for (let i = 0; i < 2; i++) {
    const k = rnd(0.3, 0.6),
      bx = x + rnd(-40, 40),
      by = top + (y - top) * k;
    beam(bx, by, bx + rnd(-80, 80), by + rnd(40, 120), { col: '#b9c8ff', w: 3, jag: 12, life: 200 });
  }
  flash('#e8efff', 0.45);
  FX.lit = { t: 0, life: 380 };
  shake(5);
  ring(x, y + 18, { r: 46, col: '#cfe0ff', life: 320, w: 5 });
  sfx && sfx('magic', 0.5);
}
/* chão congelado: placa de gelo com rachaduras, deixa os monstros lentos */
function freezeGround(x, y, r, life) {
  decal(x, y, { r, kind: 'ice', life });
  FX.ice = (FX.ice || []).filter(z => z.end > now);
  FX.ice.push({ x, y, r, end: now + life });
}
function onIce(m) {
  if (!FX.ice || !FX.ice.length) return false;
  const [x, y] = efeet(m);
  return FX.ice.some(z => z.end > now && (x - z.x) ** 2 + ((y - z.y) / 0.55) ** 2 < z.r * z.r);
}
function drawIce(c, d, a) {
  let s = d.seed;
  const R = () => (s = (s * 9301 + 49297) % 233280) / 233280,
    n = 11,
    pts = [];
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * 6.283,
      rr = d.r * (0.78 + R() * 0.3);
    pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]);
  }
  c.globalAlpha = a * 0.85;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, d.r);
  g.addColorStop(0, 'rgba(225,246,255,.75)');
  g.addColorStop(0.7, 'rgba(150,215,250,.55)');
  g.addColorStop(1, 'rgba(120,190,240,.25)');
  c.fillStyle = g;
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,.9)';
  c.lineWidth = 1.6;
  c.stroke();
  c.lineWidth = 1;
  c.strokeStyle = 'rgba(255,255,255,.65)';
  for (let i = 0; i < 7; i++) {
    const ang = R() * 6.283;
    let px = 0,
      py = 0;
    c.beginPath();
    c.moveTo(px, py);
    for (let k = 0; k < 3; k++) {
      px += Math.cos(ang + (R() - 0.5)) * d.r * 0.3;
      py += Math.sin(ang + (R() - 0.5)) * d.r * 0.3;
      c.lineTo(px, py);
    }
    c.stroke();
  }
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const gx = (R() - 0.5) * d.r * 1.2,
      gy = (R() - 0.5) * d.r * 1.2,
      tw = Math.max(0, Math.sin(now / 160 + i * 2 + d.seed));
    if (tw > 0.6) {
      c.globalAlpha = a * (tw - 0.6) * 2.5;
      c.fillStyle = '#ffffff';
      c.fillRect(gx - 3, gy - 0.5, 6, 1);
      c.fillRect(gx - 0.5, gy - 3, 1, 6);
    }
  }
}
/* ---------------- predefinições (FXP) ----------------
   Cada efeito recebe (de, para, centro {x,y}, aoImpacto, skill).
   Se houver aoImpacto, o efeito chama quando o golpe "acerta". */
function impact(x, y, col, big = 1) {
  burst(x, y, { n: 14 * big, col: [col, '#ffffff'], spd: 160 * big, life: 500, size: 9 * big, flat: 0.7 });
  burst(x, y, { n: 8 * big, col, spd: 260 * big, life: 380, size: 5, shape: 'spark' });
  ring(x, y + 8, { r: 26 * big, col, life: 360, w: 4 });
}
function projFX(style, col, col2, big = 1, extra) {
  return (s, t, c, hit) => {
    const [x, y] = ecen(s);
    proj(x, y - 6, t, {
      style,
      col,
      col2,
      spd: style.startsWith('arrow') ? 900 : 560,
      size: 8 * big,
      onHit: (hx, hy) => {
        impact(hx, hy, col, big);
        extra && extra(hx, hy);
        hit && hit();
      },
    });
  };
}
function fallFX(style, col, n, rad, big = 1, extra) {
  return (s, t, c, hit, sk) => {
    const R = (rad || 1) * T;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        d = Math.sqrt(Math.random()) * R,
        tx = c.x + Math.cos(a) * d,
        ty = c.y + Math.sin(a) * d * 0.55;
      setTimeout(
        () =>
          proj(tx - 60 - rnd(0, 40), ty - 320, null, {
            style,
            col,
            col2: '#ffffff',
            fall: 1,
            dur: 380 + rnd(0, 140),
            tx,
            ty,
            size: 8 * big,
            onHit: (hx, hy) => {
              impact(hx, hy, col, big * 0.7);
              extra && extra(hx, hy);
            },
          }),
        i * 70,
      );
    }
    if (hit) setTimeout(hit, 420);
  };
}
function auraFX(col, n = 26, ringR = 46) {
  return s => {
    const [x, y] = efeet(s);
    ring(x, y, { r: ringR, col, life: 700, w: 5, fill: 1 });
    for (let i = 0; i < n; i++)
      part({
        x: x + rnd(-18, 18),
        y: y - rnd(0, 10),
        vy: rnd(-90, -40),
        vx: rnd(-10, 10),
        life: rnd(600, 1100),
        s0: rnd(5, 9),
        col,
        drag: 0.99,
      });
    pillar(x, y, { col, h: 120, w: 16, life: 600 });
  };
}
function novaFX(col, cols, rad, big = 1, extra) {
  return (s, t, c, hit) => {
    const [x, y] = efeet(s);
    const R = (rad || 2) * T;
    ring(x, y, { r: R, col, life: 520, w: 7, fill: 1 });
    ring(x, y, { r: R * 0.6, col: '#ffffff', life: 380, w: 3 });
    burst(x, y - 8, { n: 40 * big, col: cols, spd: R * 3.2, life: 650, size: 10, flat: 0.55 });
    burst(x, y - 8, { n: 20, col: cols, spd: R * 4, life: 450, size: 6, shape: 'spark', flat: 0.55 });
    shake(5 * big);
    extra && extra(x, y);
    hit && hit();
  };
}
const FXP = {
  slash: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    ring(x, y, { r: 30, col: '#ffffff', life: 220, w: 5, flat: 0.9 });
    burst(x, y, { n: 10, col: ['#ffffff', '#ffd9a0'], spd: 200, life: 300, size: 4, shape: 'spark' });
    hit && hit();
  },
  arcaneBasic: projFX('arcane', '#a06bff', '#ffffff', 0.8),
  holyBasic: projFX('holy', '#ffd166', '#ffffff', 0.8),
  shadowBasic: projFX('shadow', '#8f4dff', '#e9d5ff', 0.8),
  arrow: projFX('arrow', '#fff4d8', '#ffffff', 0.7),
  poisonShot: projFX('poison', '#7bdc5a', '#e7ffd0', 0.7),
  iceShot: projFX('frost', '#7fd3ff', '#ffffff', 0.7),
  fireShot: projFX('fireball', '#ff7a2f', '#fff1a8', 0.7),
  shadowShot: projFX('shadow', '#b05cff', '#ffffff', 0.7),
  // guerreiro
  dash: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    impact(x, y, '#ffd166', 1.4);
    shake(6);
    hit && hit();
  },
  bleed: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    burst(x, y, {
      n: 24,
      col: ['#ff2a2a', '#9c0f14'],
      spd: 160,
      life: 600,
      size: 6,
      g: 300,
      blend: 'source-over',
      shape: 'smoke',
      a: 0.9,
    });
    ring(x, y, { r: 30, col: '#ff3d3d', life: 300 });
    hit && hit();
  },
  whirl: (s, t, c, hit) => {
    const [x, y] = efeet(s);
    for (let i = 0; i < 3; i++)
      setTimeout(() => ring(x, y - 10, { r: 70 + i * 10, col: '#ffe9b0', life: 300, w: 6, flat: 0.6 }), i * 90);
    burst(x, y - 10, { n: 30, col: ['#ffffff', '#ffd166'], spd: 260, life: 400, size: 5, shape: 'spark', flat: 0.5 });
    shake(3);
    hit && hit();
  },
  warcry: auraFX('#ff6b3d', 40, 70),
  bloodrage: auraFX('#ff2a40', 40, 60),
  agility: auraFX('#a7f3d0', 26, 46),
  eagle: auraFX('#fde68a', 30, 50),
  ironwall: auraFX('#c9d1d9', 30, 54),
  thorns: auraFX('#ff8f5a', 30, 54),
  fortress: auraFX('#9ecbff', 50, 74),
  eclipse: auraFX('#c8a0ff', 40, 64),
  bloodpact: auraFX('#d10f3a', 40, 60),
  execute: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    pillar(x, y + 10, { col: '#ff3d3d', h: 140, w: 10, life: 360 });
    impact(x, y, '#ff4d4d', 1.6);
    shake(7);
    flash('#ff2020', 0.15);
    hit && hit();
  },
  quake: (s, t, c, hit) => {
    const [x, y] = efeet(s);
    novaFX('#c9a26b', ['#c9a26b', '#8a6a3a', '#ffe0a0'], 2.6, 1.4)(s);
    for (let i = 0; i < 14; i++)
      part({
        x: x + rnd(-70, 70),
        y: y + rnd(-30, 30),
        vy: rnd(-200, -80),
        vx: rnd(-40, 40),
        g: 600,
        life: 800,
        s0: rnd(3, 6),
        col: '#6b5236',
        shape: 'shard',
        blend: 'source-over',
      });
    decal(x, y, { r: 80, kind: 'scorch', life: 3000 });
    shake(12);
    hit && hit();
  },
  twinslash: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    for (let i = 0; i < 3; i++)
      setTimeout(() => {
        ring(x, y, { r: 34, col: i % 2 ? '#ffd166' : '#ffffff', life: 200, w: 6, flat: i % 2 ? 0.3 : 1.4 });
        burst(x, y, { n: 8, col: '#ffffff', spd: 220, life: 260, size: 4, shape: 'spark' });
      }, i * 110);
    hit && hit();
  },
  titan: (s, t, c, hit) => {
    const [x, y] = efeet(s);
    flash('#fff1c2', 0.4);
    setTimeout(() => {
      novaFX('#ffd166', ['#ffd166', '#ff9a3d', '#ffffff'], 3.4, 2)(s);
      pillar(x, y, { col: '#ffd166', h: 320, w: 50, life: 700 });
      decal(x, y, { r: 120, kind: 'scorch', life: 5000 });
      shake(18);
      hit && hit();
    }, 220);
  },
  // mago
  fireball: projFX('fireball', '#ff6a1f', '#fff1a8', 1.6, (x, y) => {
    burst(x, y, { n: 26, col: ['#ff7a2f', '#ffb347', '#ffdf7a'], spd: 240, life: 700, size: 14 });
    burst(x, y, {
      n: 10,
      col: 'rgba(40,30,30,1)',
      spd: 60,
      life: 1200,
      size: 14,
      size1: 30,
      shape: 'smoke',
      blend: 'source-over',
      a: 0.4,
    });
    decal(x, y + 8, { r: 36 });
    emberFloor(x, y + 10, 9, 40);
    flash('#ff9a3d', 0.1);
    shake(4);
  }),
  frostbolt: projFX('frost', '#7fd3ff', '#ffffff', 1.2, (x, y) => {
    for (let i = 0; i < 10; i++)
      part({
        x,
        y,
        vx: rnd(-160, 160),
        vy: rnd(-160, 60),
        g: 300,
        life: 600,
        s0: rnd(4, 8),
        col: '#d8f4ff',
        shape: 'shard',
        blend: 'source-over',
      });
    decal(x, y + 8, { r: 34, col: 'rgba(180,230,255,.55)', kind: 'glow' });
    freezeGround(x, y + 10, 34, 3500);
  }),
  arcane: (s, t, c, hit) => {
    const [x, y] = ecen(s);
    proj(x + rnd(-14, 14), y - 10 + rnd(-10, 6), t, {
      style: 'arcane',
      col: '#a96bff',
      col2: '#ffffff',
      spd: 380 + rnd(0, 120),
      arc: rnd(-200, 200),
      size: 8,
      onHit: (hx, hy) => {
        impact(hx, hy, '#c58cff', 0.8);
        hit && hit();
      },
    });
  },
  frostnova: novaFX('#9fe3ff', ['#cfefff', '#7fd3ff', '#ffffff'], 2.2, 1.3, (x, y) => {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.28;
      part({
        x: x + Math.cos(a) * 60,
        y: y + Math.sin(a) * 34,
        vy: -40,
        life: 1200,
        s0: 12,
        s1: 4,
        col: '#d8f4ff',
        shape: 'shard',
        blend: 'source-over',
        drag: 0.9,
      });
    }
    decal(x, y, { r: 80, col: 'rgba(180,230,255,.45)', kind: 'glow', life: 3000 });
    freezeGround(x, y, 2.4 * T, 5500);
  }),
  meteor: fallFX('meteor', '#ff6a1f', 3, 1.6, 1.4, (x, y) => {
    decal(x, y, { r: 40 });
    shake(6);
    burst(x, y, {
      n: 10,
      col: 'rgba(40,30,30,1)',
      spd: 80,
      life: 1300,
      size: 14,
      size1: 34,
      shape: 'smoke',
      blend: 'source-over',
      a: 0.45,
    });
  }),
  lightning: (s, t, c, hit) => {
    skyBolt(t);
    hit && hit();
  },
  blizzard: fallFX('ice', '#9fe3ff', 7, 2.4, 0.7, (x, y) => {
    if (Math.random() < 0.35) freezeGround(x, y, 30, 3000);
    for (let i = 0; i < 4; i++)
      part({
        x,
        y,
        vx: rnd(-80, 80),
        vy: rnd(-80, 0),
        g: 300,
        life: 500,
        s0: 4,
        col: '#e6f7ff',
        shape: 'shard',
        blend: 'source-over',
      });
  }),
  arcaneburst: novaFX('#c58cff', ['#c58cff', '#8f6bff', '#ff8cf0', '#ffffff'], 3, 1.6, (x, y) => {
    decal(x, y, { r: 90, col: '#c58cff', kind: 'glyph', life: 1400 });
    flash('#b07cff', 0.18);
  }),
  inferno: fallFX('fireball', '#ff5a1f', 4, 2, 1, (x, y) => {
    for (let i = 0; i < 6; i++)
      part({
        x: x + rnd(-14, 14),
        y,
        vy: rnd(-160, -60),
        life: 700,
        s0: rnd(10, 18),
        col: pick(['#ff7a2f', '#ffb347', '#ff3d1f']),
      });
    decal(x, y, { r: 30 });
  }),
  comet: (s, t, c, hit) => {
    const tx = c.x,
      ty = c.y;
    proj(tx - 220, ty - 420, null, {
      style: 'meteor',
      col: '#9fd0ff',
      col2: '#ffffff',
      fall: 1,
      dur: 700,
      tx,
      ty,
      size: 18,
      onHit: () => {
        novaFX('#9fd0ff', ['#9fd0ff', '#c58cff', '#ffffff'], 3, 2.4)({ x: tx / T - 0.5, y: ty / T - 1 });
        flash('#dff0ff', 0.5);
        shake(22);
        decal(tx, ty, { r: 130, life: 6000 });
        decal(tx, ty, { r: 100, col: '#9fd0ff', kind: 'glyph', life: 1800 });
        hit && hit();
      },
    });
  },
  // arqueira
  arrowPower: projFX('arrowPower', '#fde68a', '#ffffff', 1.2),
  arrowPoison: projFX('arrowPoison', '#9be37c', '#ffffff', 1, (x, y) =>
    burst(x, y, { n: 14, col: ['#9be37c', '#4fd15a'], spd: 60, life: 900, size: 10, up: 30 }),
  ),
  multishot: projFX('arrow', '#fff4d8', '#ffffff', 0.8),
  pierce: (s, t, c, hit) => {
    hit && hit();
  },
  arrowRain: fallFX('arrow', '#fff4d8', 9, 2, 0.6),
  summonBeast: s => {
    const [x, y] = efeet(s);
    ring(x, y, { r: 50, col: '#9be37c', life: 700, w: 5, fill: 1 });
    burst(x, y - 10, { n: 30, col: ['#9be37c', '#ffffff'], spd: 120, life: 800, size: 8, up: 60 });
  },
  arrowBomb: projFX('arrowFire', '#ff9a3d', '#ffffff', 1.2, (x, y) => {
    burst(x, y, { n: 30, col: ['#ff7a2f', '#ffb347', '#ffffff'], spd: 260, life: 600, size: 12 });
    ring(x, y + 6, { r: 60, col: '#ff9a3d', life: 450, w: 6, fill: 1 });
    decal(x, y, { r: 50 });
    shake(6);
  }),
  starstorm: fallFX('star', '#bfe3ff', 10, 3, 0.8, (x, y) =>
    burst(x, y, { n: 6, col: ['#bfe3ff', '#ffffff', '#fde68a'], spd: 120, life: 400, size: 6 }),
  ),
  // guardião
  shieldbash: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    impact(x, y, '#c9d1d9', 1.3);
    ring(x, y, { r: 44, col: '#9ecbff', life: 380, w: 6 });
    shake(5);
    hit && hit();
  },
  hammer: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    pillar(x, y, { col: '#ffe08a', h: 300, w: 22, life: 520 });
    setTimeout(() => {
      impact(x, y - 16, '#ffe08a', 1.5);
      shake(6);
      hit && hit();
    }, 160);
  },
  taunt: novaFX('#ff5a5a', ['#ff5a5a', '#ffb0a0'], 2.4, 1),
  retaliate: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    impact(x, y, '#ff4d4d', 1.6);
    beam(...ecen(s), x, y, { col: '#ff4d4d', w: 6, life: 300 });
    shake(7);
    hit && hit();
  },
  consecrate: (s, t, c) => {
    decal(c.x, c.y, { r: 2.2 * T, col: '#ffe08a', kind: 'glyph', life: 6000 });
  },
  holyshield: auraFX('#ffe08a', 40, 56),
  aegis: auraFX('#fff4c2', 40, 56),
  judgement: (s, t, c, hit) => {
    const [x, y] = efeet(s);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.28;
      setTimeout(() => {
        const px = x + Math.cos(a) * 80,
          py = y + Math.sin(a) * 46;
        pillar(px, py, { col: '#ffe08a', h: 340, w: 20, life: 600 });
        impact(px, py - 10, '#ffe08a', 0.9);
      }, i * 50);
    }
    setTimeout(() => {
      novaFX('#ffe08a', ['#ffe08a', '#ffffff'], 3.4, 1.8)(s);
      flash('#fff4c2', 0.4);
      shake(14);
      hit && hit();
    }, 420);
  },
  // sacerdotisa
  smite: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    pillar(x, y, { col: '#ffd166', h: 280, w: 16, life: 480 });
    setTimeout(() => {
      impact(x, y - 18, '#ffd166');
      hit && hit();
    }, 120);
  },
  heal: s => {
    const [x, y] = efeet(s);
    pillar(x, y, { col: '#86efac', h: 180, w: 22, life: 800 });
    for (let i = 0; i < 30; i++)
      part({
        x: x + rnd(-20, 20),
        y: y - rnd(0, 30),
        vy: rnd(-120, -50),
        life: rnd(700, 1200),
        s0: rnd(5, 9),
        col: pick(['#86efac', '#ffffff', '#d9ffe4']),
        drag: 0.99,
      });
    ring(x, y, { r: 50, col: '#86efac', life: 700, w: 4, fill: 1 });
  },
  thornsDot: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    for (let i = 0; i < 16; i++)
      part({
        x: x + rnd(-16, 16),
        y: y + rnd(-4, 4),
        vy: rnd(-60, -20),
        life: 900,
        s0: rnd(5, 8),
        col: pick(['#3ddc84', '#9be37c', '#2a7a3a']),
        shape: 'leaf',
        blend: 'source-over',
      });
    ring(x, y, { r: 30, col: '#3ddc84', life: 600 });
    hit && hit();
  },
  moonbeam: (s, t, c, hit) => {
    const [x, y] = efeet(t);
    pillar(x, y, { col: '#c8d0ff', h: 340, w: 26, life: 650 });
    setTimeout(() => {
      impact(x, y - 16, '#c8d0ff', 1.3);
      decal(x, y, { r: 40, col: 'rgba(200,210,255,.5)', kind: 'glow', life: 1500 });
      hit && hit();
    }, 160);
  },
  rejuv: s => {
    const [x, y] = efeet(s);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.28;
      part({
        x: x + Math.cos(a) * 30,
        y: y + Math.sin(a) * 16 - 10,
        vx: -Math.sin(a) * 60,
        vy: Math.cos(a) * 30 - 40,
        life: 1200,
        s0: 7,
        col: pick(['#86efac', '#3ddc84']),
        shape: 'leaf',
        blend: 'source-over',
      });
    }
    ring(x, y, { r: 46, col: '#86efac', life: 900, fill: 1 });
  },
  starfall: fallFX('star', '#c8d0ff', 8, 2.2, 0.9),
  natureWrath: (s, t, c, hit) => {
    const R = 2.2 * T;
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * 6.28,
        d = Math.random() * R;
      const x = c.x + Math.cos(a) * d,
        y = c.y + Math.sin(a) * d * 0.55;
      setTimeout(() => {
        for (let k = 0; k < 6; k++)
          part({
            x,
            y,
            vy: rnd(-260, -120),
            vx: rnd(-30, 30),
            g: 500,
            life: 700,
            s0: rnd(5, 9),
            col: pick(['#3ddc84', '#2a7a3a', '#9be37c']),
            shape: 'leaf',
            blend: 'source-over',
          });
        ring(x, y, { r: 20, col: '#3ddc84', life: 300 });
      }, i * 30);
    }
    shake(6);
    decal(c.x, c.y, { r: R, col: 'rgba(60,140,60,.45)', kind: 'glow', life: 2500 });
    hit && setTimeout(hit, 200);
  },
  ascension: (s, t, c, hit) => {
    const [x, y] = efeet(s);
    pillar(x, y, { col: '#fff4c2', h: 420, w: 60, life: 1200 });
    flash('#fff4c2', 0.5);
    for (let i = 0; i < 60; i++)
      part({
        x: x + rnd(-40, 40),
        y: y - rnd(0, 40),
        vy: rnd(-260, -80),
        vx: rnd(-40, 40),
        life: rnd(900, 1600),
        s0: rnd(5, 10),
        col: pick(['#ffe08a', '#ffffff', '#86efac']),
      });
    setTimeout(() => {
      novaFX('#ffe08a', ['#ffe08a', '#ffffff'], 3.4, 2)(s);
      shake(14);
      hit && hit();
    }, 300);
  },
  // necromante
  bonespear: projFX('bone', '#e8e2d0', '#ffffff', 1.1, (x, y) => {
    for (let i = 0; i < 8; i++)
      part({
        x,
        y,
        vx: rnd(-140, 140),
        vy: rnd(-140, 40),
        g: 400,
        life: 600,
        s0: 4,
        col: '#efe8d6',
        shape: 'shard',
        blend: 'source-over',
      });
  }),
  raise: (s, t, c) => {
    const x = c.x,
      y = c.y;
    decal(x, y, { r: 30, col: '#8f4dff', kind: 'glyph', life: 1400 });
    burst(x, y - 10, { n: 24, col: ['#8f4dff', '#3b1a66', '#c084fc'], spd: 80, life: 900, size: 10, up: 80 });
    pillar(x, y, { col: '#7a3cff', h: 110, w: 14, life: 600 });
  },
  army: (s, t, c) => {
    const [x, y] = efeet(s);
    decal(x, y, { r: 90, col: '#8f4dff', kind: 'glyph', life: 2000 });
    flash('#5b21b6', 0.25);
    shake(8);
  },
  plague: (s, t, c, hit) => {
    const [x, y] = ecen(t);
    burst(x, y, { n: 24, col: ['#9be37c', '#4fd15a', '#506a20'], spd: 80, life: 1200, size: 12, up: 30 });
    hit && hit();
  },
  drain: (s, t, c, hit) => {
    const [x1, y1] = ecen(t),
      [x2, y2] = ecen(s);
    beam(x1, y1, x2, y2, { col: '#e5484d', w: 5, life: 500, jag: 6 });
    for (let i = 0; i < 16; i++)
      setTimeout(
        () =>
          proj(x1 + rnd(-8, 8), y1 + rnd(-8, 8), s, {
            style: 'orb',
            col: '#ff3d5a',
            col2: '#ffffff',
            spd: 380,
            size: 4,
          }),
        i * 25,
      );
    hit && hit();
  },
  poisonCloud: (s, t, c) => {
    for (let i = 0; i < 6; i++)
      part({
        x: c.x + rnd(-60, 60),
        y: c.y + rnd(-30, 30),
        vx: rnd(-10, 10),
        vy: rnd(-12, -2),
        life: 1400,
        s0: 26,
        s1: 40,
        col: pick(['#4fd15a', '#86c040', '#9be37c']),
        a: 0.35,
      });
  },
  corpseBoom: (s, t, c, hit) => {
    const x = c.x,
      y = c.y;
    novaFX('#9be37c', ['#9be37c', '#e8e2d0', '#4fd15a'], 2.2, 1.4)({ x: x / T - 0.5, y: y / T - 1 });
    for (let i = 0; i < 14; i++)
      part({
        x,
        y: y - 10,
        vx: rnd(-220, 220),
        vy: rnd(-260, -40),
        g: 600,
        life: 800,
        s0: rnd(3, 6),
        col: '#efe8d6',
        shape: 'shard',
        blend: 'source-over',
      });
    hit && hit();
  },
  reap: (s, t, c, hit) => {
    const [x, y] = efeet(s);
    ring(x, y - 10, { r: 64, col: '#c084fc', life: 320, w: 9, flat: 0.5 });
    burst(x, y - 10, { n: 30, col: ['#e5484d', '#c084fc'], spd: 230, life: 450, size: 5, shape: 'spark', flat: 0.5 });
    hit && hit();
  },
  apocalypse: fallFX('skull', '#8f4dff', 9, 3.2, 1.1, (x, y) => {
    burst(x, y, { n: 8, col: ['#8f4dff', '#c084fc', '#22c55e'], spd: 160, life: 500, size: 9 });
    decal(x, y, { r: 26 });
  }),
  // chefes
  bossBlast: (x, y, r) => {
    ring(x, y, { r, col: '#ff4d2f', life: 500, w: 8, fill: 1 });
    burst(x, y, { n: 36, col: ['#ff4d2f', '#ffb347', '#ffffff'], spd: r * 3, life: 600, size: 12, flat: 0.55 });
    decal(x, y, { r: r * 0.9 });
    shake(9);
  },
  levelUp: s => {
    const [x, y] = efeet(s);
    pillar(x, y, { col: '#f2d488', h: 360, w: 34, life: 1300 });
    ring(x, y, { r: 80, col: '#f2d488', life: 900, w: 6, fill: 1 });
    for (let i = 0; i < 50; i++)
      part({
        x: x + rnd(-30, 30),
        y: y - rnd(0, 30),
        vy: rnd(-240, -80),
        vx: rnd(-50, 50),
        life: rnd(900, 1500),
        s0: rnd(4, 8),
        col: pick(['#f2d488', '#ffffff', '#ffe9a8']),
      });
    flash('#fff1c2', 0.3);
  },
  loot: (x, y, col) => {
    pillar(x, y, { col, h: 140, w: 10, life: 1600 });
    burst(x, y - 10, { n: 16, col: [col, '#ffffff'], spd: 90, life: 900, size: 6, up: 50 });
  },
};

export {
  rnd,
  part,
  FOTO,
  ecen,
  glowTex,
  beam,
  efeet,
  FX,
  hexA,
  updFX,
  FXP,
  shake,
  freezeGround,
  flash,
  burst,
  onIce,
  ring,
  proj,
  emberFloor,
  decal,
  drawFX,
  drawDecals,
  impact,
};
export function $set_updFX(v) {
  return (updFX = v);
}
export function $set_drawDecals(v) {
  return (drawDecals = v);
}
export function $set_drawFX(v) {
  return (drawFX = v);
}
export function $set_impact(v) {
  return (impact = v);
}
