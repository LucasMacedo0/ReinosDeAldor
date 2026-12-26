import '../heroi/historia.js'; // ordem de carga
import { isXmas } from '../../core/util.js';
import { RELOGIO, sorteio } from '../../core/relogio.js';
import { camY, camX, zoom, now, vh, vw, WX, MAP, $set_WX } from '../../core/estado.js';
import { gq } from '../../motor/desenho/quadro.js';
/* ---------------- dia/noite e clima ---------------- */
function gameHour() {
  return (((RELOGIO.agora() / 60000 + RELOGIO.off) % 24) + 24) % 24;
}
function dayDark(h) {
  const N = 0.44,
    D = 0;
  if (h >= 7 && h < 17) return D;
  if (h >= 17 && h < 20) return D + ((h - 17) / 3) * (N - D);
  if (h >= 20 || h < 5) return N;
  return N - ((h - 5) / 2) * (N - D);
}
/* o clima muda a cada 5 minutos e sai do relógio do servidor, então é igual para todos. O ADM pode trocar por um tempo. */
function climaAgora() {
  if (!MAP || MAP.kind !== 'city' || MAP.inside) return 'clear';
  const a = RELOGIO.clima();
  if (a) return a;
  if (MAP.clima && MAP.clima !== 'auto') return { limpo: 'clear', chuva: 'rain', neve: 'snow' }[MAP.clima] || 'clear';
  const r = sorteio('clima', MAP.id, Math.floor(RELOGIO.agora() / 300000));
  return isXmas() ? (r < 0.45 ? 'snow' : r < 0.6 ? 'rain' : 'clear') : r < 0.25 ? 'rain' : 'clear';
}
function updWeather() {
  const t = climaAgora();
  if (WX.type !== t) $set_WX({ type: t });
}
/* Neve e chuva caem num ponto do mapa: cada floco tem um lugar no mundo e fica para trás quando você anda.
   Nada fica guardado: a posição sai do tempo, e só existem os flocos que cabem na tela. */
const FLOCO = { n: 0, v: null, im: null };
function floco() {
  if (FLOCO.im) return FLOCO.im;
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(8, 8, 0, 8, 8, 8);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.45, 'rgba(255,255,255,.9)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 16, 16);
  return (FLOCO.im = c);
}
function drawClima(c) {
  if (WX.type === 'clear' || !MAP || MAP.kind !== 'city' || MAP.inside) return;
  const ch = WX.type === 'rain',
    n = Math.min(260, Math.round((ch ? 150 : 120) * gq().wx * Math.max(1, (vw * vh) / 560000))),
    M = 40,
    W = vw + 2 * M,
    H = vh + 2 * M;
  if (!FLOCO.v) {
    FLOCO.v = new Float32Array(260 * 3);
    for (let i = 0; i < 780; i++) FLOCO.v[i] = Math.random();
  }
  const v = FLOCO.v,
    s = now / 1000,
    mod = (a, m) => a - m * Math.floor(a / m);
  if (ch) {
    c.strokeStyle = 'rgba(178,206,234,.5)';
    c.lineWidth = 1.1 / Math.sqrt(zoom);
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const h = v[i * 3 + 2],
        x = camX - M + mod(v[i * 3] * 9973 - s * 60 - camX, W),
        y = camY - M + mod(v[i * 3 + 1] * 9973 + s * (430 + h * 260) - camY, H);
      c.moveTo(x, y);
      c.lineTo(x - 2, y + 9);
    }
    c.stroke();
    return;
  }
  const im = floco();
  for (let i = 0; i < n; i++) {
    const h = v[i * 3 + 2],
      z = 2.2 + h * 3,
      x = camX - M + mod(v[i * 3] * 9973 + s * 7 + Math.sin(s * 0.9 + h * 20) * 9 - camX, W),
      y = camY - M + mod(v[i * 3 + 1] * 9973 + s * (24 + h * 30) - camY, H);
    c.drawImage(im, x, y, z, z);
  }
}

export { gameHour, drawClima, dayDark, updWeather, climaAgora };
export function $set_climaAgora(v) {
  return (climaAgora = v);
}
