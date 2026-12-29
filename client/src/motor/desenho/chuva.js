/* =====================================================================
   CHUVA (v173) — a gota chega ao chão, a água escorre do telhado e respinga
   em volta de quem está na rua. Só existe conta quando chove e só para o que
   está na tela: nada fica guardado.
   ===================================================================== */
import { T } from '../../core/util.js';
import { MAP, WX, now, camX, camY, vw, vh } from '../../core/estado.js';
import { CELULAR } from './carimbos.js';
import { forca, sorte } from './atmosfera.js';
import { objCanvas, objSrc } from './objetos.js';
import { gq } from './quadro.js';
import { tempestade } from './natureza.js';
import { floorAt } from './chao.js';

const chove = () => WX.type === 'rain' && MAP && MAP.kind === 'city' && !MAP.inside && !MAP.porao,
  mod = (a, m) => a - m * Math.floor(a / m);
/* pingos no chão: um anel que abre e duas gotinhas que pulam. Na água o anel é maior */
function pingos(c) {
  if (!chove()) return;
  const n = Math.min(
      CELULAR ? 34 : 120,
      Math.round((CELULAR ? 20 : 64) * gq().wx * (tempestade() ? 1.5 : 1) * Math.max(1, (vw * vh) / 560000)),
    ),
    V = 430,
    agua = MAP._agua9 || (MAP._agua9 = new Set((MAP.water || []).map(a => a[0] + a[1] * MAP.W)));
  c.imageSmoothingEnabled = true;
  c.fillStyle = '#e4f1fa';
  for (let i = 0; i < n; i++) {
    const t = now / V + sorte(i, 1, 240),
      ciclo = Math.floor(t) % 9973,
      k = t - Math.floor(t),
      x = camX + mod(sorte(i, ciclo, 241) * 9973 - camX, vw),
      y = camY + mod(sorte(i, ciclo, 242) * 9973 - camY, vh),
      na = agua.has(Math.floor(x / T) + Math.floor(y / T) * MAP.W),
      z = (na ? 1.9 : 1) * (0.75 + sorte(i, 2, 243) * 0.5);
    c.globalAlpha = 0.5 * (1 - k);
    c.drawImage(anel(Math.floor(k * 6)), x - 7 * z, y - 3.5 * z, 14 * z, 7 * z);
    if (k < 0.62) {
      const h = Math.sin((k / 0.62) * 3.14) * (na ? 3 : 5);
      c.globalAlpha = 0.7;
      c.fillRect(x - 1 - k * 5, y - h - 1, 1.1, 1.6);
      c.fillRect(x + k * 5, y - h * 0.8 - 1, 1.1, 1.6);
    }
  }
  c.globalAlpha = 1;
}
/* o anel em seis tamanhos, já pintado */
const ANEL = [];
function anel(i) {
  if (ANEL[i]) return ANEL[i];
  const c = document.createElement('canvas');
  c.width = 56;
  c.height = 28;
  const g = c.getContext('2d'),
    r = 5 + i * 4;
  g.strokeStyle = '#dcebf5';
  g.lineWidth = 3.2;
  g.beginPath();
  g.ellipse(28, 14, r, r * 0.46, 0, 0, 7);
  g.stroke();
  return (ANEL[i] = c);
}
/* gotas que batem na cabeça e nos ombros e saltam para os lados */
function respingos(c, list) {
  if (!chove() || !forca()) return;
  let n = 0;
  c.globalAlpha = 0.72;
  c.fillStyle = '#e8f3fb';
  for (const { e, x, y } of list) {
    if (!e || e.deadT || e.gig || (e.spr && e.spr.type === 'farm') || x < camX - 20 || x > camX + vw || y < camY - 40)
      continue;
    if (++n > (CELULAR ? 5 : 14)) break;
    const k = e.scale || 1,
      id = (e.ph || 0) * 100 + n;
    for (let i = 0; i < 7; i++) {
      const t = now / 300 + sorte(i, 4, 244) + id,
        q = Math.floor(t) % 9973,
        w = t - Math.floor(t),
        lado = sorte(i, q, 245) - 0.5,
        cabeca = i < 3,
        X = x + 16 + lado * (cabeca ? 11 : 21) * k,
        Y = y + T - (cabeca ? 45 : 33) * k - (e.lift || 0),
        v = Math.sign(lado) * w * 6 * (0.5 + sorte(i, q, 246)),
        h = 9 * w * (1 - w) * 2.4 - w * w * 5;
      c.fillRect(X + v, Y - h, 1.2, 1.5);
    }
  }
  c.globalAlpha = 1;
}

/* ---------- telhado ---------- */
const CASA =
  /^(house\d|x:(casa_(?!cogumelo|arvore)|sobrado|cabana|celeiro|capela|ferraria|taverna|padaria|quartel|estabulo|moinho|biblioteca))/;
const BEIRAL = new Map();
/* onde acaba o telhado: nas pontas da casa ele passa da parede, então ali o ponto mais baixo do desenho é o beiral */
function beiral(o) {
  const k = o.s;
  if (BEIRAL.has(k)) return BEIRAL.get(k);
  const im = objCanvas({ s: o.s });
  if (!im || im.width < 24) return null;
  const W = 72,
    H = Math.max(8, Math.round((W * im.height) / im.width)),
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, W, H);
  const D = g.getImageData(0, 0, W, H).data,
    baixo = [];
  let vazio = true;
  for (let x = 0; x < W; x++) {
    let y = H - 1;
    while (y >= 0 && D[(y * W + x) * 4 + 3] < 120) y--;
    baixo.push(y);
    if (y >= 0) vazio = false;
  }
  if (vazio) return null; // a folha da casa ainda está chegando
  const cheias = baixo.map((y, x) => [x, y]).filter(q => q[1] >= 0),
    x0 = cheias[0][0],
    x1 = cheias[cheias.length - 1][0],
    pe = Math.max(...baixo),
    lado = (a, d) => {
      const L = [];
      for (let i = 1; i < 9; i++) {
        const y = baixo[a + d * i];
        if (y >= 0 && y < pe * 0.9 && y > pe * 0.32) L.push(y);
      }
      L.sort((p, q) => p - q);
      return L.length > 1 ? L[L.length >> 1] : 0;
    },
    a = lado(x0, 1),
    b = lado(x1, -1),
    r = {
      e: (a || b || pe * 0.62) / H,
      d: (b || a || pe * 0.62) / H,
      x0: (x0 + 1.5) / W,
      x1: (x1 - 1.5) / W,
      pe: pe / H,
    };
  BEIRAL.set(k, r);
  return r;
}
/* fios de água caindo do beiral, com respingo no pé da parede */
function telhado(c, o, b, a) {
  if (!chove() || !forca()) return;
  if (o._ch === undefined) o._ch = CASA.test(o.s) && !o.rot && !!objSrc(o.s);
  if (!o._ch) return;
  const q = beiral(o);
  if (!q) return;
  const forte = tempestade() ? 1.35 : 1,
    n = Math.max(5, Math.round((b.w / (CELULAR ? 19 : 9)) * forte)),
    pe = b.y + b.h * q.pe,
    sx = b.cx | 0,
    sy = b.foot | 0;
  c.fillStyle = '#d6e8f5';
  for (let i = 0; i < n; i++) {
    let u = (i + 0.15 + sorte(sx + i, sy, 250) * 0.7) / n;
    if (o.fl) u = 1 - u;
    const x = b.x + b.w * (q.x0 + (q.x1 - q.x0) * u),
      y0 = b.y + b.h * (q.e + (q.d - q.e) * u) - 1,
      y1 = pe - 2 - Math.abs(u - 0.5) * 5,
      h = y1 - y0,
      v = sorte(sx, sy + i, 251);
    if (h < 6) continue;
    /* de longe em longe escorre um fio inteiro; o resto pinga */
    if (v > 0.66) {
      c.globalAlpha = 0.26 * a;
      c.fillRect(x - 0.5 + Math.sin(now / 190 + i) * 0.4, y0, 1, h);
    }
    for (let j = 0; j < (v > 0.66 ? 3 : 2); j++) {
      const w = mod(now / (330 + v * 260) + v * 7 + j * 0.47, 1),
        y = y0 + w * w * h;
      c.globalAlpha = 0.6 * a;
      c.fillRect(x - 0.55, y, 1.1, Math.min(y1 - y, 3 + w * 6));
      if (w > 0.82) {
        const e = (w - 0.82) * 24;
        c.globalAlpha = 0.5 * a;
        c.fillRect(x - e, y1 - 1.6, 1.8, 1);
        c.fillRect(x + e - 1.8, y1 - 1.6, 1.8, 1);
      }
    }
  }
  c.globalAlpha = 1;
}

export { pingos, respingos, telhado, beiral, CASA };
