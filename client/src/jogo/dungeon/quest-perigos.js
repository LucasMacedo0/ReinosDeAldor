/* =====================================================================
   O PERIGO DE CADA LUGAR (v175) — aviso no chão e golpe.
   O servidor manda onde e quando (dados/chefes.js, PERIGO_Q) e tira a
   vida; aqui é só o desenho. O aviso é sempre vermelho, como o dos
   chefes, para ninguém confundir com enfeite.
   ===================================================================== */
import { T, clamp } from '../../core/util.js';
import { MAP, P, now } from '../../core/estado.js';
import { flash, shake } from '../../motor/efeitos/particulas.js';
import { boom, eColumn, eCrack, hsh } from '../../motor/efeitos/pecas.js';
import { sfx } from '../../motor/audio.js';

const pc = (x, y) => [x * T + 16, y * T + 20],
  salaDe = e => {
    const y = e.c ? e.c[0][1] : e.cy || (e.l ? e.l[0][1] : P ? P.y : 63);
    return y > 52 ? [55, 71] : [35, 51];
  };
function circulos(c, e, id, k, vivo, pul) {
  for (const [x, y] of e.c) {
    const [X, Y] = pc(x, y),
      r = e.r * T,
      elip = (q, a, cor = '255,60,40') => {
        c.fillStyle = `rgba(${cor},${a})`;
        c.beginPath();
        c.ellipse(X, Y, r * q, r * 0.8 * q, 0, 0, 7);
        c.fill();
      };
    if (id === 'q2') {
      /* areia girando para dentro */
      elip(1, vivo ? 0.55 : 0.3, '92,48,14');
      c.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        c.strokeStyle = i % 2 ? 'rgba(255,214,150,.6)' : 'rgba(50,22,4,.6)';
        c.beginPath();
        for (let q = 0; q < 14; q++) {
          const z = r * (1 - q / 14),
            a = i * 1.57 + q * 0.3 + now / (vivo ? 260 : 700);
          c.lineTo(X + Math.cos(a) * z, Y + Math.sin(a) * z * 0.8);
        }
        c.stroke();
      }
    }
    if (vivo && !e.viva) continue;
    elip(1, 0.16 + 0.1 * pul);
    if (!vivo) elip(k, 0.26);
    c.strokeStyle = 'rgba(255,130,110,.95)';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(X, Y, r, r * 0.8, 0, 0, 7);
    c.stroke();
    if (id === 'q1') {
      /* pontas saindo da terra */
      c.fillStyle = '#2c4218';
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + x,
          z = r * (0.25 + 0.6 * hsh(i + x * 3)),
          h = 4 + 12 * k * hsh(i + y),
          px = X + Math.cos(a) * z,
          py = Y + Math.sin(a) * z * 0.8;
        c.beginPath();
        c.moveTo(px - 3, py);
        c.lineTo(px, py - h);
        c.lineTo(px + 3, py);
        c.fill();
      }
    }
  }
}
/* a água sobe da beirada até o meio da sala e depois desce */
function mare(c, e, t, k, vivo, pul, y0, y1) {
  const esq = e.meia < 0,
    X = esq ? 0 : 19 * T,
    Y = y0 * T,
    h = (y1 - y0 + 1) * T,
    fim = (t - e.dur) / e.viva;
  if (!vivo) {
    c.fillStyle = `rgba(255,60,40,${0.12 + 0.09 * pul})`;
    c.fillRect(X, Y, 19 * T, h);
    c.strokeStyle = 'rgba(255,130,110,.95)';
    c.lineWidth = 3;
    c.strokeRect(X, Y, 19 * T, h);
  }
  const w = 19 * T * (vivo ? (fim > 0.75 ? Math.max(0, 1 - (fim - 0.75) * 3) : 1) : k * 0.96),
    borda = esq ? w : 38 * T - w,
    fora = esq ? 0 : 38 * T,
    linha = () => {
      for (let y = 0; y <= h; y += 16) c.lineTo(borda + Math.sin(y / 34 + now / 260) * 7, Y + y);
    };
  c.fillStyle = `rgba(20,120,150,${vivo ? 0.6 : 0.34})`;
  c.beginPath();
  c.moveTo(fora, Y);
  linha();
  c.lineTo(fora, Y + h);
  c.fill();
  c.strokeStyle = 'rgba(220,250,255,.85)';
  c.lineWidth = 4;
  c.beginPath();
  linha();
  c.stroke();
  c.lineWidth = 1.6;
  c.strokeStyle = 'rgba(190,240,250,.4)';
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const y = Y + hsh(i) * h,
      x = (esq ? 0 : borda) + ((hsh(i + 30) * w + now / 40) % Math.max(1, w - 50));
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 14, y - 6, x + 28, y);
  }
  c.stroke();
}
/* o ponteiro do relógio: antes de andar, mostra toda a volta que vai dar */
function ponteiro(c, e, t, k, vivo, pul) {
  const [X, Y] = pc(18.5, e.cy),
    a = e.a + (vivo ? (e.gira * (t - e.dur)) / 1000 : 0),
    R = 17 * T;
  c.translate(X, Y);
  if (!vivo) {
    c.fillStyle = `rgba(255,60,40,${0.12 + 0.1 * pul})`;
    for (const o of [0, Math.PI]) {
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, R, a + o, a + o + (e.gira * e.viva * Math.min(1, k * 2)) / 1000, e.gira < 0);
      c.fill();
    }
  }
  c.rotate(a);
  c.globalAlpha = vivo ? 1 : 0.5 + 0.3 * pul;
  c.fillStyle = `rgba(255,80,40,${vivo ? 0.3 : 0.16})`;
  c.fillRect(-R, -0.8 * T, R * 2, 1.6 * T);
  c.fillStyle = '#3a2208';
  c.strokeStyle = '#ffd884';
  c.lineWidth = 3;
  c.beginPath();
  for (const [x, y] of [
    [-R, 0],
    [40 - R, -13],
    [0, -8],
    [R - 40, -13],
    [R, 0],
    [R - 40, 13],
    [0, 8],
    [40 - R, 13],
  ])
    c.lineTo(x, y);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#e2b054';
  c.beginPath();
  c.arc(0, 0, 20, 0, 7);
  c.fill();
  c.stroke();
}
function perigoChao(c, e, id) {
  const t = now - e.t0,
    k = clamp(t / e.dur, 0, 1),
    vivo = t >= e.dur,
    pul = 0.5 + 0.5 * Math.sin(now / 90),
    [y0, y1] = salaDe(e);
  c.save();
  if (e.c) circulos(c, e, id, k, vivo, pul);
  if (e.f && !vivo)
    for (const [v, a, b] of e.f) {
      const q = v ? [2 * T, a * T, 34 * T, (b - a) * T] : [a * T, y0 * T, (b - a) * T, (y1 - y0 + 1) * T];
      c.fillStyle = `rgba(255,60,40,${0.15 + 0.1 * pul})`;
      c.fillRect(...q);
      c.fillStyle = 'rgba(255,60,40,.24)';
      if (v) c.fillRect(q[0], q[1], q[2] * k, q[3]);
      else c.fillRect(q[0], q[1], q[2], q[3] * k);
      c.strokeStyle = id === 'q10' ? 'rgba(255,220,130,.95)' : 'rgba(225,242,255,.95)';
      c.lineWidth = 3;
      c.strokeRect(...q);
    }
  if (e.l) {
    c.beginPath();
    c.rect(0, y0 * T, 38 * T, (y1 - y0 + 1) * T);
    c.clip();
    const FIO = vivo
      ? [
          [10, 'rgba(230,190,255,.5)'],
          [3, '#ffffff'],
        ]
      : [
          [1.5 * T, `rgba(255,60,40,${0.14 + 0.1 * pul})`],
          [1.5 * T * k, 'rgba(255,60,40,.2)'],
          [2, 'rgba(240,226,255,.95)'],
        ];
    for (const [x, y, a] of e.l) {
      const [X, Y] = pc(x, y),
        dx = Math.cos(a) * 40 * T,
        dy = Math.sin(a) * 40 * T;
      for (const [w, cor] of FIO) {
        c.strokeStyle = cor;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(X - dx, Y - dy);
        c.lineTo(X + dx, Y + dy);
        c.stroke();
      }
    }
  }
  if (e.meia) mare(c, e, t, k, vivo, pul, y0, y1);
  if (e.gira) ponteiro(c, e, t, k, vivo, pul);
  c.restore();
}
const COR_Q = { q1: 'terra', q5: 'gelo', q6: 'fogo', q7: 'arcano', q8: 'raio', q9: 'arcano', q10: 'luz' };
function perigoBate(e, id) {
  if (e.viva) return;
  const el = COR_Q[id] || 'terra',
    [y0, y1] = salaDe(e),
    bum = (x, y, st, b, ms = 0) =>
      setTimeout(() => {
        if (MAP && MAP.quest9) boom(...pc(x, y - 0.4), el, null, st, b);
      }, ms);
  shake(5);
  sfx('boss', 0.35);
  if (id === 'q8') flash('#cfe0ff', 0.16);
  for (const [x, y] of e.c || []) {
    const [X, Y] = pc(x, y);
    if (id === 'q8') eColumn(X, Y, 34, 420, 'raio', { life: 340 });
    if (id === 'q6') eColumn(X, Y, 80, 230, 'fogo', { life: 620 });
    if (id === 'q1' || id === 'q6') eCrack(X, Y, e.r * 26, el, { life: 900 });
    bum(x, y, id === 'q1' ? 'pedra' : 'luz', e.r * 0.8);
  }
  for (const [v, a, b] of e.f || [])
    for (let i = 0; i < 6; i++) {
      const m = (a + b) / 2 - 0.5;
      bum(v ? 5 + i * 5.4 : m, v ? m : y0 + 1 + (i * (y1 - y0 - 1)) / 5, id === 'q5' ? 'pedra' : 'luz', 1.4, i * 55);
    }
  for (const [x, y, a] of e.l || [])
    for (let i = -3; i <= 3; i++) {
      const X = x + Math.cos(a) * i * 3.4,
        Y = y + Math.sin(a) * i * 3.4;
      if (X > 3 && X < 34 && Y >= y0 && Y <= y1) bum(X, Y, 'luz', 0.8);
    }
}

export { perigoBate, perigoChao };
