/* O Traidor: desenhos feitos por código (selos, itens, sombras, grade da porta) e a escuridão do castelo. */
import './sobrevivencia-arte.js'; // ordem de carga
import { now } from '../../core/estado.js';
import { LuzGrande, escuroNaTela } from '../../motor/desenho/carimbos.js';
import { glowTex } from '../../motor/efeitos/particulas.js';

const T = 32;
export const COR = { chave: '#ffd45a', caldeirao: '#8affc0', velas: '#ffb060', altar: '#c48aff', runas: '#7fd3ff' };
const el = (g, x, y, a, b, cor) => {
  g.fillStyle = cor;
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, 6.2832);
  g.fill();
};
/* círculo mágico no chão: apagado, girando ou aceso */
export function trSelo(g, x, y, tipo, ok, p) {
  const c = COR[tipo];
  g.save();
  g.translate(x * T, y * T);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = ok ? 0.7 : 0.3 + 0.12 * Math.sin(now / 300);
  g.drawImage(glowTex(c), -52, -34, 104, 68);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.scale(1, 0.58);
  g.strokeStyle = c;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 34, 0, 6.2832);
  g.stroke();
  g.rotate(ok ? 0.4 : now / 2600);
  g.lineWidth = 1.4;
  g.beginPath();
  g.arc(0, 0, 27, 0, 6.2832);
  for (let i = 0; i < 6; i++) {
    const a = (i * 6.2832) / 6,
      b = ((i + 2) * 6.2832) / 6;
    g.moveTo(Math.cos(a) * 27, Math.sin(a) * 27);
    g.lineTo(Math.cos(b) * 27, Math.sin(b) * 27);
  }
  g.stroke();
  if (!ok && p > 0) {
    g.rotate(-now / 2600);
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, 40, -1.5708, -1.5708 + 6.2832 * p);
    g.stroke();
  }
  g.restore();
}
/* chave, erva, osso e cristal, na origem */
export function trItem(g, k) {
  g.lineCap = 'round';
  if (k === 'chave') {
    g.strokeStyle = '#5a3a08';
    g.lineWidth = 5;
    const d = () => {
      g.beginPath();
      g.arc(-6, 0, 4.5, 0, 6.2832);
      g.moveTo(-1, 0);
      g.lineTo(11, 0);
      g.moveTo(7, 0);
      g.lineTo(7, 5);
      g.moveTo(11, 0);
      g.lineTo(11, 5);
      g.stroke();
    };
    d();
    g.strokeStyle = '#ffd45a';
    g.lineWidth = 2.6;
    d();
  } else if (k === 'erva') {
    for (const [a, cor] of [
      [-0.7, '#2f7a4a'],
      [0.7, '#2f7a4a'],
      [0, '#5ad07a'],
    ]) {
      g.save();
      g.rotate(a);
      el(g, 0, -7, 3.4, 8, cor);
      g.restore();
    }
    el(g, 0, -13, 2.6, 2.6, '#d8f0ff');
  } else if (k === 'osso') {
    g.save();
    g.rotate(-0.6);
    g.fillStyle = '#e8dfc8';
    g.fillRect(-7, -2, 14, 4);
    for (const x of [-8, 8]) for (const y of [-2.5, 2.5]) el(g, x, y, 3.2, 3.2, '#f4ecd8');
    g.restore();
  } else {
    g.fillStyle = '#4ab0e8';
    g.beginPath();
    g.moveTo(0, -12);
    g.lineTo(6, -3);
    g.lineTo(3, 8);
    g.lineTo(-3, 8);
    g.lineTo(-6, -3);
    g.fill();
    g.fillStyle = '#c8f0ff';
    g.beginPath();
    g.moveTo(0, -12);
    g.lineTo(1, 8);
    g.lineTo(-3, 8);
    g.lineTo(-6, -3);
    g.fill();
  }
}
/* sombra: fiapo escuro com olhos acesos */
export function trSombra(g, x, y, dor) {
  const X = x * T,
    Y = y * T;
  el(g, X, Y + 6, 13, 5, 'rgba(0,0,0,.4)');
  g.save();
  g.translate(X, Y);
  if (dor) g.translate(Math.sin(now / 14) * 3, 0);
  for (let i = 0; i < 6; i++) {
    const h = i * 7;
    el(
      g,
      Math.sin(now / 240 + i * 0.9) * (1.5 + i * 0.5),
      -4 - h,
      14 - i * 1.4,
      9,
      `rgba(${dor ? '120,40,90' : '26,14,44'},${0.85 - i * 0.05})`,
    );
  }
  g.globalCompositeOperation = 'lighter';
  g.drawImage(glowTex('#b06aff'), -26, -58, 52, 52);
  g.globalCompositeOperation = 'source-over';
  el(g, -4.5, -36, 2.4, 3, '#ffe6ff');
  el(g, 4.5, -36, 2.4, 3, '#ffe6ff');
  g.restore();
}
/* vela alta: apagada ou acesa */
export function trVela(g, x, y, on) {
  const X = x * T,
    Y = y * T;
  el(g, X, Y + 4, 9, 4, 'rgba(0,0,0,.45)');
  g.fillStyle = '#4a3a22';
  g.fillRect(X - 2, Y - 18, 4, 22);
  el(g, X, Y + 3, 8, 3, '#6a5230');
  el(g, X, Y - 18, 8, 3, '#8a6a3a');
  g.fillStyle = '#efe6d0';
  g.fillRect(X - 4, Y - 36, 8, 18);
  if (!on) return;
  g.globalCompositeOperation = 'lighter';
  g.drawImage(glowTex('#ffb060'), X - 44, Y - 84, 88, 88);
  g.globalCompositeOperation = 'source-over';
  const h = 10 + Math.sin(now / 70 + x) * 2;
  el(g, X, Y - 36 - h / 2, 3.6, h * 0.62, '#ff9a3a');
  el(g, X, Y - 37 - h / 3, 1.8, h * 0.36, '#fff0b0');
}
/* grade na porta trancada */
export function trGrade(g, p) {
  g.save();
  const [x, y] = p.q[0];
  g.translate(x * T, y * T);
  const w = p.v ? T : T * 2,
    h = p.v ? T * 2 : T;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.35 + 0.1 * Math.sin(now / 120);
  g.drawImage(glowTex('#ff4a6a'), -20, -30, w + 40, h + 50);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i <= (p.v ? 6 : 6); i++) {
    const a = 4 + (i * (w - 8)) / 6;
    g.fillStyle = '#14101a';
    g.fillRect(a - 2.5, -20, 5, h + 20);
    g.fillStyle = '#7a7488';
    g.fillRect(a - 1, -20, 1.6, h + 20);
  }
  for (const b of [-8, h - 10]) {
    g.fillStyle = '#14101a';
    g.fillRect(0, b, w, 5);
    g.fillStyle = '#8a8498';
    g.fillRect(0, b + 1, w, 1.5);
  }
  g.restore();
}
/* os cinco sinais das runas */
export function trRuna(g, i, z = 1) {
  g.save();
  g.scale(z, z);
  g.lineWidth = 3.4;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  const L = [
    [-7, 12, -7, -12, 8, -4, -7, 2],
    [0, 12, 0, -12, null, -9, -3, 0, -12, 9, -3],
    [-9, -10, 9, 10, null, 9, -10, -9, 10],
    [-8, 12, -8, -12, 8, 12, 8, -12],
    [0, -12, 9, 0, 0, 12, -9, 0, 0, -12, null, 0, -3, 0, 3],
  ][i];
  let novo = 1;
  for (let k = 0; k < L.length; k += 2) {
    if (L[k] === null) {
      novo = 1;
      k--;
      continue;
    }
    novo ? g.moveTo(L[k], L[k + 1]) : g.lineTo(L[k], L[k + 1]);
    novo = 0;
  }
  g.stroke();
  g.restore();
}

/* ---------- escuridão ----------
   A luz sai de quem joga e para na parede. A máscara é pequena e esticada: fica macia e pesa pouco. */
let MASC = null;
const ESCURO = new LuzGrande();
export const trSoltaLuz = () => ESCURO.solta();
export function trEscuro(g, eu, raio, tapa, ox, oy, vw, vh, forca) {
  const k = 0.25;
  MASC = MASC || document.createElement('canvas');
  const w = Math.ceil(vw * k) + 2,
    h = Math.ceil(vh * k) + 2;
  if (MASC.width !== w || MASC.height !== h) {
    MASC.width = w;
    MASC.height = h;
  }
  const m = MASC.getContext('2d');
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.globalCompositeOperation = 'copy';
  m.fillStyle = `rgba(4,3,12,${forca})`;
  m.fillRect(0, 0, w, h);
  m.globalCompositeOperation = 'destination-out';
  m.setTransform(k, 0, 0, k, -ox * k, -oy * k);
  const X = eu.x * T,
    Y = eu.y * T - 6,
    R = raio * T,
    d = m.createRadialGradient(X, Y, R * 0.3, X, Y, R);
  d.addColorStop(0, 'rgba(0,0,0,1)');
  d.addColorStop(0.72, 'rgba(0,0,0,.82)');
  d.addColorStop(1, 'rgba(0,0,0,0)');
  m.fillStyle = d;
  m.beginPath();
  const N = 150;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.2832,
      cx = Math.cos(a),
      cy = Math.sin(a);
    let r = 0.3;
    while (r < raio && !tapa(eu.x + cx * r, eu.y + cy * r)) r += 0.22;
    /* a face da parede aparece */
    r = Math.min(raio, r + (cy < -0.25 ? 1.5 : 0.75));
    i ? m.lineTo((eu.x + cx * r) * T, (eu.y + cy * r) * T) : m.moveTo((eu.x + cx * r) * T, (eu.y + cy * r) * T);
  }
  m.closePath();
  m.fill();
  escuroNaTela(ESCURO, g, MASC, ox, oy, w / k, h / k);
}
