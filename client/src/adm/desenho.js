import './tema.js'; // ordem de carga
import { fmt, T } from '../core/util.js';
import { STATS } from '../regras/atributos.js';
import { ADMF } from '../servicos/conta.js';
import { cw, RUN, MONS, P, vh, camY, MAP, vw, camX } from '../core/estado.js';
import { FX } from '../motor/efeitos/particulas.js';
import { isBlk } from '../jogo/mundo/mapas.js';
import { drawDunLive } from './editores/dungeon-no-mapa.js';
import { drawCityEd, CE } from './editores/cidade.js';
/* =====================================================================
   DESENHO DO ADM — colisão, editor da cidade e painel de números (FPS)
   ===================================================================== */
function admDraw(c) {
  if (!MAP) return;
  if (ADMF.hit || (CE.on && CE.tab === 'mapa' && CE.col)) {
    c.fillStyle = 'rgba(255,40,40,.28)';
    const x0 = Math.max(0, Math.floor(camX / T)),
      y0 = Math.max(0, Math.floor(camY / T)),
      x1 = Math.min(MAP.W, Math.ceil((camX + vw) / T) + 1),
      y1 = Math.min(MAP.H, Math.ceil((camY + vh) / T) + 1);
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) if (isBlk(x, y)) c.fillRect(x * T + 1, y * T + 1, T - 2, T - 2);
  }
  drawCityEd(c);
  if (typeof drawDunLive === 'function') drawDunLive(c);
}
let fpsA = 60,
  fpsT = performance.now();
function admHud(c) {
  if (!ADMF.fps || !P) return;
  const t = performance.now();
  fpsA = fpsA * 0.92 + (1000 / Math.max(1, t - fpsT)) * 0.08;
  fpsT = t;
  const L = [
    `FPS ${fpsA.toFixed(0)}  ·  x${ADMF.ts} tempo`,
    `Pos ${P.x}, ${P.y}  ·  monstros ${MONS.length}  ·  partículas ${FX.parts.length}`,
    `Ataque ${fmt(STATS.atkV)}  ·  Defesa ${fmt(STATS.def)}  ·  Vida ${fmt(STATS.mhp)}`,
    `DPS aprox. ${fmt((STATS.atkV * (1 + ((STATS.crit / 100) * STATS.critDmg) / 100) * 1000) / STATS.aspd)}`,
  ];
  if (RUN) {
    const h = Math.max(1 / 60, (Date.now() - RUN.t0) / 36e5);
    L.push(`XP/h ${fmt(RUN.xp / h)}  ·  ouro/h ${fmt(RUN.gold / h)}  ·  abates/h ${fmt(RUN.killsTotal / h)}`);
  }
  c.font = '800 12px ui-monospace, monospace';
  c.textAlign = 'left';
  const w = 420,
    x = cw / 2 - w / 2,
    y = 120;
  c.fillStyle = 'rgba(0,0,0,.65)';
  c.fillRect(x, y, w, L.length * 17 + 10);
  c.fillStyle = '#b8f5b8';
  L.forEach((s, i) => c.fillText(s, x + 10, y + 20 + i * 17));
}

export { admHud, admDraw };
export function $set_admHud(v) {
  return (admHud = v);
}
