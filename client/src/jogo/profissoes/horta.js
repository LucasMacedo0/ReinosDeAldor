import './pesca.js'; // ordem de carga
import { oficio } from '../../rede/colheita.js';
import { RELOGIO } from '../../core/relogio.js';
import { T, ri, clamp } from '../../core/util.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { MATS, profXp } from '../../dados/itens.js';
import { SEEDS } from '../../dados/horta.js';
import { now, MAP, TX } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { glowTex, burst } from '../../motor/efeitos/particulas.js';
import { storyEvent } from '../heroi/historia.js';
import { label } from '../../motor/desenho/quadro.js';
import { log } from '../../interface/base.js';
import { VIS } from '../casa/quintal-porao-visitas.js';
import { tpEv } from '../temporada/avisos.js';
/* =====================================================================
   FAZENDA — canteiros da horta em "Sua Casa". O crescimento usa o relógio
   real (Date.now), então continua com o jogo fechado.
   ===================================================================== */
function farm() {
  if (!CH.farm) CH.farm = { plots: [], open: 4 };
  return CH.farm;
}
function plotStage(p) {
  if (!p || !p.s) return -1;
  const S = SEEDS.find(x => x.id === p.s);
  return S ? clamp((RELOGIO.agora() - p.t0) / (S.min * 60000 * (p.agua ? 0.8 : 1)), 0, 1) : -1;
}
function plantSeed(i, id) {
  const F = farm(),
    S = SEEDS.find(x => x.id === id);
  if (!S || i >= F.open || F.plots[i]) return;
  if ((CH.seeds[id] || 0) < 1) {
    if (CH.gold < S.preco) {
      log('Ouro insuficiente.', 'r');
      return;
    }
    CH.gold -= S.preco;
  } else CH.seeds[id]--;
  F.plots[i] = { s: id, t0: RELOGIO.agora() };
  sfx('dig');
  const n = MAP.nodes.find(q => q.k === 'horta' && q.i === i);
  if (n) burst(n.x * T + 16, n.y * T + 24, { n: 10, col: ['#6b4a2b', '#9a7a4a'], spd: 50, life: 500, size: 4, up: 30 });
  saveAcct();
}
function waterPlot(i) {
  const p = farm().plots[i];
  if (p && p.s && !p.agua && plotStage(p) < 1) {
    const done = plotStage(p);
    p.agua = 1;
    const S = SEEDS.find(x => x.id === p.s);
    p.t0 = RELOGIO.agora() - done * S.min * 60000 * 0.8;
    sfx('water');
    saveAcct();
  }
}
function harvestPlot(i, veio) {
  if (VIS) return null; // a horta da visita é do dono
  const F = farm(),
    p = F.plots[i];
  if (!p || plotStage(p) < 1) return null;
  const S = SEEDS.find(x => x.id === p.s),
    pr = CH.prof.erva;
  const nd = MAP && MAP.nodes.find(q => q.k === 'horta' && q.i === i),
    n = S.da[1] + Math.floor(pr.l / 20); // o mínimo garantido; o número certo vem do servidor
  const chegou = d => {
    if (veio) veio(d);
    if (d.volta) CH.seeds[S.id] = (CH.seeds[S.id] || 0) + 1; // às vezes devolve uma semente
    if (nd)
      TX.push({
        x: nd.x * T + 16,
        y: nd.y * T - 10,
        t: `+${d.mats[S.da[0]]} ${MATS[S.da[0]].n}`,
        c: S.cor,
        t0: now,
      });
  };
  oficio('hor', { s: S.id }, chegou, { certo: 1 }); // colheita feita não se perde se a internet cair agora
  F.plots[i] = null;
  pr.x += 6 + Math.round(S.min / 4);
  while (pr.x >= profXp(pr.l)) {
    pr.x -= profXp(pr.l);
    pr.l++;
    log(`Herbalismo subiu para o nível ${pr.l}!`, 'y');
  }
  track('colher');
  tpEv('colheita');
  storyEvent('colher');
  sfx('harvest');
  if (nd) {
    const x = nd.x * T + 16,
      y = nd.y * T + 10;
    burst(x, y, { n: 16, col: [S.cor, '#ffffff', S.folha], spd: 90, life: 700, size: 5, up: 60 });
  }
  return { S, n };
}
function readyPlots() {
  const F = farm();
  let n = 0;
  for (let i = 0; i < F.open; i++) if (plotStage(F.plots[i]) >= 1) n++;
  return n;
}
/* desenho dos canteiros no mapa */
const CROPC = {};
function cropSprite(S, st) {
  const k = S.id + st;
  if (CROPC[k]) return CROPC[k];
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 40;
  const g = c.getContext('2d');
  const leaf = S.folha,
    fr = S.cor,
    px = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  if (st === 0) {
    px(13, 32, 2, 2, '#3a2a18');
    px(18, 31, 2, 2, '#3a2a18');
  } else if (st === 1) {
    for (const x of [10, 16, 22]) {
      px(x, 28, 2, 6, leaf);
      px(x - 2, 27, 3, 2, leaf);
      px(x + 1, 26, 3, 2, leaf);
    }
  } else {
    const big = st === 3,
      h = big ? 22 : 16;
    for (const x of [8, 15, 22]) {
      px(x + 1, 36 - h, 2, h, leaf);
      px(x - 2, 30 - h / 3, 4, 3, leaf);
      px(x + 2, 26 - h / 2, 4, 3, leaf);
      px(x - 1, 22 - h / 2, 3, 2, leaf);
    }
    if (big) {
      if (S.grande) {
        g.fillStyle = fr;
        g.beginPath();
        g.ellipse(16, 31, 11, 7, 0, 0, 7);
        g.fill();
        px(15, 22, 2, 3, '#5a3a1a');
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(12, 25, 1, 12);
        g.fillRect(19, 25, 1, 12);
      } else
        for (const [x, y] of [
          [7, 18],
          [14, 13],
          [22, 17],
          [11, 24],
          [19, 23],
        ]) {
          g.fillStyle = fr;
          g.beginPath();
          g.arc(x + 2, y + 2, 2.6, 0, 7);
          g.fill();
          px(x + 1, y, 1, 1, 'rgba(255,255,255,.7)');
        }
    }
  }
  return (CROPC[k] = c);
}
function drawCrops(c) {
  if (!MAP || !MAP.nodes || MAP.id !== 'casa' || !CH) return;
  const F = farm();
  for (const n of MAP.nodes) {
    if (n.k !== 'horta') continue;
    const x = n.x * T,
      y = n.y * T,
      locked = n.i >= F.open;
    c.fillStyle = locked ? 'rgba(40,30,20,.5)' : '#3e2b1a';
    c.fillRect(x - 6, y + 4, T + 12, T - 4);
    c.fillStyle = 'rgba(0,0,0,.35)';
    for (let k = 0; k < 3; k++) c.fillRect(x - 4, y + 9 + k * 8, T + 8, 2);
    c.strokeStyle = 'rgba(120,90,50,.9)';
    c.lineWidth = 2;
    c.strokeRect(x - 6, y + 4, T + 12, T - 4);
    if (locked) {
      label('Bloqueado', x + 16, y + 22, '#c9b48a', '700 8px "Nunito Sans", sans-serif');
      continue;
    }
    const p = F.plots[n.i],
      s = plotStage(p);
    if (s < 0) continue;
    const S = SEEDS.find(q => q.id === p.s),
      st = s >= 1 ? 3 : s >= 0.6 ? 2 : s >= 0.25 ? 1 : 0;
    if (p.agua && s < 1) {
      c.fillStyle = 'rgba(40,80,140,.25)';
      c.fillRect(x - 6, y + 4, T + 12, T - 4);
    }
    c.drawImage(cropSprite(S, st), x, y - 6);
    if (st === 3) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.25 + 0.2 * Math.sin(now / 300 + n.i);
      c.drawImage(glowTex(S.brilho ? '#fff3a0' : '#b8f5b8'), x - 10, y - 8, 52, 44);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
  }
}

export { drawCrops, waterPlot, harvestPlot, readyPlots, farm, plantSeed, plotStage };
export function $set_farm(v) {
  return (farm = v);
}
