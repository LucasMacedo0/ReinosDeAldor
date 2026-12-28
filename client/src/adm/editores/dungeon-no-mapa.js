import './dungeons.js'; // ordem de carga
import { CAV } from '../../dados/dungeons/cavernas.js';
import { T, esc, $ } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { vw, camX, vh, camY, MAP, RUN, zoom, P, $set_MONS, $set_MAP, A } from '../../core/estado.js';
import { img } from '../../motor/carregador.js';
import { luzesDe, drawObj } from '../../motor/desenho/objetos.js';
import { isBlk, buildDungeon } from '../../jogo/mundo/mapas.js';
import { FLOORS_PER } from '../../jogo/dungeon/andares.js';
import { leaveRun, startRun } from '../../jogo/mundo/viagem.js';
import { cv } from '../../motor/desenho/quadro.js';
import { uiCloseAll } from '../../interface/base.js';
import { buildMini } from '../../interface/hud/hud.js';
import { admMsg } from '../base.js';
import {
  TCOL,
  paint,
  floodFill,
  snap,
  DE,
  TILES,
  validateMap,
  renderDunEd,
  dunObj,
  saveDunLS,
  validateDun,
  $set_renderDunEd,
  drawDunEd,
  $set_drawDunEd,
} from './dungeons.js';
import { CE } from './cidade.js';
import { dlDraw, dlUp, dlMove, dlDown, ceEstBind, ceObjBind, ceEstHtml, ceObjHtml } from './mapa.js';
/* =====================================================================
   EDITOR DE DUNGEONS AO VIVO
   1) No painel: a grade pode mostrar o visual de verdade do jogo
      (paredes, chão, tochas, colunas) enquanto você pinta.
   2) "Editar no mapa": entra no andar sem monstros e você pinta direto
      no mundo, vendo cada parede e cada tocha aparecer na hora.
   ===================================================================== */
const DL = {
  on: false,
  real: true,
  tool: 'pen',
  tile: '#',
  pend: new Map(),
  down: null,
  hov: null,
  pv: null,
  pvKey: '',
  modo: 'mapa',
  und: [],
  luz: { r: 180, c: '#ffb060' },
};
async function dlTheme(t) {
  if (!A.theme[t]) A.theme[t] = await img('assets/dungeon/' + t + '.webp?v=34');
  const tx = (CAV[DE.d && DE.d.cav] || {}).tex;
  if (tx && !A.theme[tx]) A.theme[tx] = await img('assets/dungeon/' + tx + '.webp?v=34');
}
/* desenha o mapa como no jogo dentro de um canvas (para a prévia do painel) */
function dunRealCanvas(rows, tema) {
  const M = buildDungeon({ ...DE.d, andar: DE.fl, tema, mapa: rows, deco: (DE.d.andares[DE.fl] || {}).deco }),
    c = document.createElement('canvas');
  c.width = M.W * T;
  c.height = M.H * T;
  const g = c.getContext('2d');
  g.drawImage(M.ground, 0, 0, M.W * T, M.H * T);
  for (const o of [...M.objs].sort((a, b) => a.by - b.by)) drawObj(g, o);
  for (const l of luzesDe(M)) {
    const gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 0.6);
    gr.addColorStop(0, `rgba(${l.c.join(',')},.22)`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
  }
  return c;
}
const DL_MARK = {
  P: ['#3ddc84', 'Início'],
  X: ['#9fd0ff', 'Saída'],
  m: ['#e5484d', 'Monstro'],
  B: ['#ff3dd0', 'Chefe'],
};
function markCell(g, ch, x, y, s) {
  const M = DL_MARK[ch];
  if (!M) return;
  g.save();
  g.globalAlpha = 0.9;
  g.fillStyle = M[0];
  g.beginPath();
  g.arc(x + s / 2, y + s / 2, s * 0.32, 0, 7);
  g.fill();
  g.strokeStyle = '#000';
  g.lineWidth = Math.max(1, s / 12);
  g.stroke();
  g.fillStyle = '#000';
  g.font = `900 ${Math.floor(s * 0.42)}px sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(ch, x + s / 2, y + s / 2 + 1);
  g.restore();
}
/* troca o desenho da grade do painel: com "Visual do jogo" ligado, mostra a prévia real */
const drawDunEdGrid = drawDunEd;
$set_drawDunEd(function () {
  const cv = $('deCv');
  if (!cv || !DE) return;
  if (!DL.real || !A.theme[DE.d.tema]) {
    drawDunEdGrid();
    if (DL.real) dlTheme(DE.d.tema).then(() => drawDunEd());
    return;
  }
  const G = DEG,
    rows = G.map(r => r.join('')),
    key = DE.d.tema + '|' + rows.join('\n');
  if (DL.pvKey !== key) {
    clearTimeout(DL.pvT);
    if (!DL.pv || !DE.down) {
      DL.pv = dunRealCanvas(rows, DE.d.tema);
      DL.pvKey = key;
    } else
      DL.pvT = setTimeout(() => {
        DL.pv = dunRealCanvas(rows, DE.d.tema);
        DL.pvKey = key;
        drawDunEd();
      }, 120);
  }
  const g = cv.getContext('2d'),
    cs = DE.cs;
  g.imageSmoothingEnabled = true;
  g.drawImage(DL.pv, 0, 0, cv.width, cv.height);
  G.forEach((r, y) => r.forEach((c, x) => markCell(g, c, x * cs, y * cs, cs)));
  g.strokeStyle = 'rgba(255,255,255,.07)';
  for (let x = 0; x <= G[0].length; x++) {
    g.beginPath();
    g.moveTo(x * cs, 0);
    g.lineTo(x * cs, cv.height);
    g.stroke();
  }
  for (let y = 0; y <= G.length; y++) {
    g.beginPath();
    g.moveTo(0, y * cs);
    g.lineTo(cv.width, y * cs);
    g.stroke();
  }
  if (DE.down && DE.tool === 'rect' && DE.hover) {
    const [x0, y0] = DE.from,
      [x, y] = DE.hover;
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.strokeRect(Math.min(x0, x) * cs, Math.min(y0, y) * cs, (Math.abs(x - x0) + 1) * cs, (Math.abs(y - y0) + 1) * cs);
  }
});
/* acrescenta os botões no painel do editor */
const renderDunEdBase = renderDunEd;
$set_renderDunEd(function () {
  renderDunEdBase();
  const root = $('dunEd'),
    bar = root.querySelector('.acts');
  const b1 = document.createElement('button');
  b1.className = 'sbtn';
  b1.textContent = DL.real ? '👁 Visual do jogo ✓' : '👁 Visual do jogo';
  b1.setAttribute('aria-pressed', DL.real);
  b1.onclick = () => {
    DL.real = !DL.real;
    DL.pvKey = '';
    renderDunEd();
  };
  const b2 = document.createElement('button');
  b2.className = 'gbtn';
  b2.textContent = '🎨 Editar no mapa (ao vivo)';
  b2.onclick = () => dunLiveStart();
  bar.append(b1, b2);
});
/* ---------- edição direto no mundo ---------- */
async function dunLiveStart() {
  if (!CH || !DE) return;
  const dd = dunObj();
  saveDunLS(dd);
  $('dunEd').hidden = true;
  uiCloseAll();
  await startRun(dd, DE.fl + 1, 'manual');
  if (!RUN) return;
  RUN.d = { ...RUN.d, maxMonstros: 0 };
  RUN.edit = 1;
  $set_MONS([]);
  RUN.bossAlive = false;
  RUN.boss = null;
  $('bossbar').hidden = true;
  {
    const x = DE.d.andares[DE.fl].deco;
    DL.deco0 = x ? JSON.stringify(x) : null;
  }
  CE.on = false;
  $('cityEd').innerHTML = '';
  DL.on = true;
  $('hud').classList.add('ed-on');
  DL.modo = 'mapa';
  DL.und = [];
  DL.tile = DE.tile;
  DL.tool = 'pen';
  renderDunLive();
  admMsg('Editando ao vivo: pinte direto no mapa. Botão direito vira parede.');
}
function dunLiveRebuild() {
  const rows = DEG.map(r => r.join('')),
    px = P.x,
    py = P.y;
  DE.edited[DE.fl] = true;
  $set_MAP(buildDungeon({ ...RUN.d, andar: DE.fl, mapa: rows, deco: DE.d.andares[DE.fl].deco }));
  CE.sel = null;
  $set_MONS([]);
  if (P) {
    P.x = px;
    P.y = py;
    P.moving = false;
    if (isBlk(px, py)) {
      P.x = MAP.start[0];
      P.y = MAP.start[1];
    }
  }
  buildMini && buildMini();
  validateDun();
}
function dunLiveStop(save) {
  DL.on = false;
  $('hud').classList.remove('ed-on');
  CE.sel = null;
  DL.und = [];
  if (!save && DL.deco0 !== undefined) {
    if (DL.deco0) DE.d.andares[DE.fl].deco = JSON.parse(DL.deco0);
    else delete DE.d.andares[DE.fl].deco;
  }
  DL.pvKey = '';
  $('dunLive').hidden = true;
  if (save) {
    if (validateDun().ok) {
      saveDunLS(dunObj());
      admMsg('Andar salvo neste navegador.');
    } else admMsg('O mapa tem problemas. Veja a lista no editor.', 'r');
  }
  if (RUN) leaveRun();
  setTimeout(() => {
    $('dunEd').hidden = false;
    renderDunEd();
  }, 400);
}
function renderDunLive() {
  let el = $('dunLive');
  if (!el) {
    el = document.createElement('div');
    el.id = 'dunLive';
    $('hud').appendChild(el);
  }
  el.hidden = false;
  const v = validateMap(DEG, DE.fl === FLOORS_PER - 1);
  el.innerHTML = `<div class="ceh"><b>Ao vivo · ${esc(DE.d.nome)} · andar ${DE.fl + 1}</b></div>
    <div class="ctabs">${[
      ['mapa', 'Paredes'],
      ['obj', 'Objetos'],
      ['est', 'Estradas'],
      ['luz', 'Luzes'],
    ]
      .map(([k, n]) => `<button data-dm2="${k}" aria-pressed="${DL.modo === k}">${n}</button>`)
      .join('')}</div>
    ${
      DL.modo === 'obj'
        ? `<div class="cebody">${ceObjHtml()}</div>`
        : DL.modo === 'est'
          ? `<div class="cebody">${ceEstHtml()}</div>`
          : DL.modo === 'luz'
            ? `<p class="mut">Clique para criar uma luz. Shift + clique apaga a mais perto. Os objetos da categoria Luzes já acendem sozinhos.</p><div class="tools"><label>Cor <input type="color" id="dlLc" value="${DL.luz.c}"></label><label>Tamanho <input type="range" id="dlLr" min="60" max="420" value="${DL.luz.r}"></label></div>`
            : `<div class="modes2"><button data-lt="pen" aria-pressed="${DL.tool === 'pen'}">Pincel</button><button data-lt="rect" aria-pressed="${DL.tool === 'rect'}">Retângulo</button><button data-lt="fill" aria-pressed="${DL.tool === 'fill'}">Balde</button></div>
    <div class="pal">${TILES.map(t => `<button data-ltile="${t[0]}" aria-pressed="${DL.tile === t[0]}" style="background:${t[2]};color:${['#', 'm', 'B'].includes(t[0]) ? '#fff' : '#111'}">${t[0]}<small>${t[1]}</small></button>`).join('')}</div>
    `
    }
    <div class="val">${v.msgs.length ? v.msgs.map(t => `<div class="bad">✗ ${t}</div>`).join('') : '<div class="ok">✓ Mapa válido</div>'}</div>
    <div class="acts"><button class="sbtn" id="dlUndo" ${(DL.modo === 'mapa' ? DE.undo : DL.und).length ? '' : 'disabled'}>Desfazer</button><button class="gbtn" id="dlSave">Salvar e voltar</button><button class="sbtn" id="dlBack">Voltar sem salvar</button></div>`;
  el.querySelectorAll('[data-lt]').forEach(
    b =>
      (b.onclick = () => {
        DL.tool = b.dataset.lt;
        renderDunLive();
      }),
  );
  el.querySelectorAll('[data-ltile]').forEach(
    b =>
      (b.onclick = () => {
        DL.tile = b.dataset.ltile;
        renderDunLive();
      }),
  );
  el.querySelectorAll('[data-dm2]').forEach(
    b =>
      (b.onclick = () => {
        DL.modo = b.dataset.dm2;
        CE.sel = null;
        renderDunLive();
      }),
  );
  if (DL.modo === 'obj') ceObjBind(el);
  if (DL.modo === 'est') ceEstBind(el);
  if (DL.modo === 'luz') {
    el.querySelector('#dlLc').oninput = e => (DL.luz.c = e.target.value);
    el.querySelector('#dlLr').oninput = e => (DL.luz.r = +e.target.value);
  }
  el.querySelector('#dlUndo').onclick = () => {
    if (DL.modo !== 'mapa') {
      const s = DL.und.pop();
      if (s) {
        DE.d.andares[DE.fl].deco = JSON.parse(s);
        dunLiveRebuild();
      }
      renderDunLive();
      return;
    }
    const g = DE.undo.pop();
    if (g) {
      DE.grids[DE.fl] = g;
      dunLiveRebuild();
      renderDunLive();
    }
  };
  el.querySelector('#dlSave').onclick = () => dunLiveStop(true);
  el.querySelector('#dlBack').onclick = () => dunLiveStop(false);
}
function dlTile(e) {
  const r = cv.getBoundingClientRect();
  return [Math.floor((camX + (e.clientX - r.left) / zoom) / T), Math.floor((camY + (e.clientY - r.top) / zoom) / T)];
}
cv.addEventListener(
  'pointerdown',
  e => {
    if (!DL.on || !RUN || MAP.kind !== 'dungeon') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    if (DL.modo !== 'mapa') {
      dlDown(e);
      return;
    }
    const [x, y] = dlTile(e),
      t = e.button === 2 ? '#' : DL.tile;
    snap();
    DL.down = { t, from: [x, y] };
    if (DL.tool === 'fill') {
      floodFill(x, y, t);
      DL.down = null;
      dunLiveRebuild();
      renderDunLive();
    } else if (DL.tool === 'pen') {
      paint(x, y, t);
      DL.pend.set(x + ',' + y, t);
    }
  },
  true,
);
cv.addEventListener(
  'pointermove',
  e => {
    if (!DL.on || !RUN) return;
    const [x, y] = dlTile(e);
    DL.hov = [x, y];
    if (DL.modo !== 'mapa') {
      dlMove(e);
      return;
    }
    if (DL.down && DL.tool === 'pen' && e.buttons) {
      paint(x, y, DL.down.t);
      DL.pend.set(x + ',' + y, DL.down.t);
    }
  },
  true,
);
cv.addEventListener(
  'pointerup',
  e => {
    if (DL.on && DL.modo !== 'mapa') {
      dlUp(e);
      return;
    }
    if (!DL.on || !DL.down) return;
    const [x, y] = dlTile(e);
    if (DL.tool === 'rect') {
      const [x0, y0] = DL.down.from;
      for (let yy = Math.min(y0, y); yy <= Math.max(y0, y); yy++)
        for (let xx = Math.min(x0, x); xx <= Math.max(x0, x); xx++) paint(xx, yy, DL.down.t);
    }
    DL.down = null;
    DL.pend.clear();
    dunLiveRebuild();
    renderDunLive();
  },
  true,
);
cv.addEventListener('contextmenu', e => {
  if (DL.on) e.preventDefault();
});
function drawDunLive(c) {
  if (!DL.on || !RUN || MAP.kind !== 'dungeon') return;
  const G = DEG;
  c.save();
  c.strokeStyle = 'rgba(255,255,255,.06)';
  c.lineWidth = 1;
  for (let x = Math.floor(camX / T); x * T < camX + vw; x++) {
    c.beginPath();
    c.moveTo(x * T, camY);
    c.lineTo(x * T, camY + vh);
    c.stroke();
  }
  for (let y = Math.floor(camY / T); y * T < camY + vh; y++) {
    c.beginPath();
    c.moveTo(camX, y * T);
    c.lineTo(camX + vw, y * T);
    c.stroke();
  }
  G.forEach((r, y) =>
    r.forEach((ch, x) => {
      if (DL_MARK[ch]) markCell(c, ch, x * T, y * T, T);
    }),
  );
  for (const [k, t] of DL.pend) {
    const [x, y] = k.split(',').map(Number);
    c.fillStyle = TCOL[t] || '#000';
    c.globalAlpha = 0.75;
    c.fillRect(x * T, y * T, T, T);
    c.globalAlpha = 1;
  }
  if (DL.modo !== 'mapa') dlDraw(c);
  else if (DL.hov) {
    const [x, y] = DL.hov;
    c.strokeStyle = '#ffd166';
    c.lineWidth = 2;
    if (DL.down && DL.tool === 'rect') {
      const [x0, y0] = DL.down.from;
      c.strokeRect(Math.min(x0, x) * T, Math.min(y0, y) * T, (Math.abs(x - x0) + 1) * T, (Math.abs(y - y0) + 1) * T);
    } else c.strokeRect(x * T, y * T, T, T);
  }
  c.restore();
}

export { DL, renderDunLive, dunLiveRebuild, drawDunLive };
