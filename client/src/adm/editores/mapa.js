import './cidade-bloqueios.js'; // ordem de carga
import { T, $, esc } from '../../core/util.js';
import { FLOORS } from '../../dados/pisos.js';
import { ESTRADAS, ESTRADA_LIST } from '../../dados/estradas.js';
import { MAP, zoom, camY, camX, A } from '../../core/estado.js';
import { objBox, chaoObj, drawObj, objSrc, luzesObj, allObjNames } from '../../motor/desenho/objetos.js';
import { buildCityMini, hasBase, floorAt } from '../../motor/desenho/chao.js';
import {
  estEnc,
  estSujo,
  estLinha,
  estPinta,
  estPadrao,
  estDec,
  estPrevia,
  estIm,
} from '../../motor/desenho/estradas.js';
import { refreshAutoBlock, CITIES } from '../../jogo/mundo/cidades.js';
import { estDungeon } from '../../jogo/mundo/mapas.js';
import { cv } from '../../motor/desenho/quadro.js';
import { typing } from '../../motor/controles.js';
import { admMsg } from '../base.js';
import { DE } from './dungeons.js';
import { DL, renderDunLive, dunLiveRebuild } from './dungeon-no-mapa.js';
import {
  objOp,
  objChanged,
  CE,
  objAt,
  ceMudou,
  footSet,
  ceSnap,
  placeObj,
  renderCityEd,
  cePal,
  objNaCat,
  OBJ_CATS,
  objNome,
} from './cidade.js';
/* =====================================================================
   PARTES DO EDITOR USADAS NA CIDADE E NA DUNGEON (v35)
   · Objetos: paleta com nomes, tamanho antes de colocar, luz do objeto.
   · Estradas: pincel redondo, linha, borracha, trocar um estilo por outro.
   ===================================================================== */
const VIRA9 = ['De frente', 'Virado para a direita', 'De costas', 'Virado para a esquerda'];
function ceNovoGira() {
  CE.novoRot = ((CE.novoRot || 0) + 90) % 360;
  const b = $('ceNr');
  if (b) b.textContent = '⟳ ' + VIRA9[CE.novoRot / 90];
}
const temLuz = o => o && o.s.startsWith('x:') && A.luzObj[o.s.slice(2)];
function ceObjHtml() {
  const o = CE.sel;
  return `<div class="modes2"><button data-ct="colocar" aria-pressed="${CE.tool === 'colocar'}">Colocar</button><button data-ct="selecionar" aria-pressed="${CE.tool === 'selecionar'}">Selecionar / mover</button><button data-ct="apagar" aria-pressed="${CE.tool === 'apagar'}">Apagar</button></div>
    ${
      o
        ? `<div class="selbox"><b>${esc(objNome(o.s))}</b><div class="tools"><button data-op="fl" title="Espelhar (F)">↔ Espelhar</button><button data-op="rot" title="Girar 90° (R)">⟳ ${VIRA9[((o.rot || 0) / 90) % 4]}</button><label>Tamanho <input type="range" id="ceSc" min=".3" max="3" step=".05" value="${o.sc || 1}"></label><span id="ceScv">${Math.round((o.sc || 1) * 100)}%</span></div>
      <div class="tools"><label>Cor <input type="color" id="ceTint" value="${o.tint || '#ff8a3d'}"></label><select id="ceTm" aria-label="Modo da cor"><option value="color" ${(o.tm || 'color') === 'color' ? 'selected' : ''}>trocar tom</option><option value="multiply" ${o.tm === 'multiply' ? 'selected' : ''}>escurecer</option><option value="screen" ${o.tm === 'screen' ? 'selected' : ''}>clarear</option></select><input type="range" id="ceTa" min="0" max="1" step=".05" value="${o.ta ?? 0.6}" aria-label="Força da cor"><button data-op="notint">sem cor</button></div>
      ${temLuz(o) ? `<div class="tools"><button data-op="lz">${o.apagado ? 'Luz apagada' : 'Luz acesa ✓'}</button><label>Cor da luz <input type="color" id="ceCl" value="${o.cl || '#ffce82'}"></label><button data-op="clx">cor original</button></div>` : ''}
      <div class="tools"><button data-op="up" title="Desenhar na frente">▲ Frente</button><button data-op="down" title="Desenhar atrás">▼ Trás</button>${chaoObj(o.s) ? '' : `<button data-op="blk">${o.bk ? 'Bloqueia ✓' : 'Não bloqueia'}</button>`}<button data-op="dup">Duplicar</button><button data-op="del" class="red">Apagar</button></div></div>`
        : `<div class="tools"><label class="sel"><input type="checkbox" id="ceBlk" ${CE.blk ? 'checked' : ''}> bloqueia a passagem</label><label class="sel"><input type="checkbox" id="ceNf" ${CE.novoFl ? 'checked' : ''}> espelhado</label><button id="ceNr" title="Girar antes de colocar (R)">⟳ ${VIRA9[(CE.novoRot || 0) / 90]}</button><label>Tamanho <input type="range" id="ceNs" min=".4" max="2.5" step=".05" value="${CE.novoSc || 1}"></label></div>`
    }
    <div class="tools"><select id="ceCat" aria-label="Categoria" style="flex:1">${Object.entries(OBJ_CATS)
      .map(
        ([k, v]) =>
          `<option value="${k}" ${CE.cat === k ? 'selected' : ''}>${v} (${allObjNames().filter(n => objNaCat(n, k)).length})</option>`,
      )
      .join(
        '',
      )}</select><input id="ceFind" placeholder="Buscar…" value="${esc(CE.find)}" style="flex:1;min-width:90px"></div><div id="cePal"></div>`;
}
function ceObjBind(R) {
  const q = s => R.querySelector(s),
    all = (s, f) => R.querySelectorAll(s).forEach(f);
  all(
    '[data-ct]',
    b =>
      (b.onclick = () => {
        CE.tool = b.dataset.ct;
        if (CE.tool !== 'selecionar') CE.sel = null;
        renderCityEd();
      }),
  );
  if (q('#ceNr')) q('#ceNr').onclick = ceNovoGira;
  if (q('#ceBlk')) {
    q('#ceBlk').onchange = e => (CE.blk = e.target.checked);
    q('#ceNf').onchange = e => (CE.novoFl = e.target.checked);
    q('#ceNs').oninput = e => (CE.novoSc = +e.target.value);
  }
  q('#ceCat').onchange = e => {
    CE.cat = e.target.value;
    cePal();
  };
  q('#ceFind').oninput = e => {
    CE.find = e.target.value;
    cePal();
  };
  all('[data-op]', b => (b.onclick = () => objOp(b.dataset.op)));
  if (q('#ceTint')) {
    for (const [i, op] of [
      ['#ceTint', 'tint'],
      ['#ceTa', 'ta'],
      ['#ceSc', 'sc'],
      ['#ceCl', 'cl'],
    ]) {
      const el = q(i);
      if (!el) continue;
      el.onpointerdown = () => ceSnap();
      el.oninput = e => {
        objOp(op, op === 'ta' || op === 'sc' ? +e.target.value : e.target.value);
        if (op === 'sc') q('#ceScv').textContent = Math.round(e.target.value * 100) + '%';
      };
    }
    q('#ceTm').onchange = e => objOp('tm', e.target.value);
  }
  cePal();
}
/* ---------- estradas ---------- */
function ceEstHtml() {
  const dg = DL.on;
  return `<div class="modes2"><button data-ef="pen" aria-pressed="${CE.eft === 'pen'}">Pincel</button><button data-ef="line" aria-pressed="${CE.eft === 'line'}">Linha</button><button data-ef="rect" aria-pressed="${CE.eft === 'rect'}">Praça</button><button data-ef="del" aria-pressed="${CE.eft === 'del'}">Borracha</button><button data-ef="troca" aria-pressed="${CE.eft === 'troca'}">Trocar estilo</button></div>
    <div class="tools">Largura ${[1, 1.5, 2, 3, 4, 6, 9].map(b => `<button data-et="${b}" aria-pressed="${CE.etam === b}">${String(b).replace('.', ',')}</button>`).join('')}</div>
    <p class="mut">${{ pen: 'Arraste no mapa para desenhar. Botão direito apaga.', line: 'Clique e arraste: sai uma estrada reta de um ponto ao outro.', rect: 'Clique e arraste para fazer uma praça.', del: 'Arraste em cima de qualquer estrada para apagar, inclusive as originais.', troca: 'Clique numa estrada: todo aquele trecho ligado muda para o estilo escolhido.' }[CE.eft]}</p>
    <div class="epal">${ESTRADA_LIST.map(e => `<button data-es="${e.id}" aria-pressed="${CE.est === e.id}" title="${esc(e.n)}"><canvas width="128" height="80" data-ep="${e.id}"></canvas><small>${esc(e.n)}</small></button>`).join('')}</div>
    <div class="tools">${dg ? '' : '<button data-ea="conv" title="Laje, calçamento, pedras… pintados na aba Piso viram estrada de borda natural">Transformar pisos retos em estrada</button>'}${dg || !MAP.def.base ? '' : '<button data-ea="orig">Voltar às estradas originais</button>'}<button data-ea="limpa" class="red">Apagar todas as estradas</button></div>`;
}
function ceEstBind(R) {
  const all = (s, f) => R.querySelectorAll(s).forEach(f);
  all(
    '[data-ef]',
    b =>
      (b.onclick = () => {
        CE.eft = b.dataset.ef;
        renderCityEd();
      }),
  );
  all(
    '[data-et]',
    b =>
      (b.onclick = () => {
        CE.etam = +b.dataset.et;
        all('[data-et]', x => x.setAttribute('aria-pressed', x === b));
      }),
  );
  all(
    '[data-es]',
    b =>
      (b.onclick = () => {
        CE.est = b.dataset.es;
        if (CE.eft === 'del') {
          CE.eft = 'pen';
          renderCityEd();
          return;
        }
        all('[data-es]', x => x.setAttribute('aria-pressed', x === b));
      }),
  );
  let i = 0;
  const L = [...R.querySelectorAll('[data-ep]')],
    go = () => {
      const c = L[i++];
      if (!c || !c.isConnected) return;
      const e = ESTRADAS[c.dataset.ep],
        k = estPrev[e.id];
      if (k) c.getContext('2d').drawImage(k, 0, 0);
      else if (estIm(e)) {
        estPrevia(c, e);
        const z = (estPrev[e.id] = document.createElement('canvas'));
        z.width = c.width;
        z.height = c.height;
        z.getContext('2d').drawImage(c, 0, 0);
      } else {
        L.push(c);
        if (L.length > 900) return;
        setTimeout(go, 40);
        return;
      }
      k ? go() : setTimeout(go, 8);
    };
  go();
  all(
    '[data-ea]',
    b =>
      (b.onclick = () => {
        const a = b.dataset.ea;
        if (a === 'limpa' && b.dataset.ok !== '1') {
          b.dataset.ok = '1';
          b.textContent = 'Apagar mesmo?';
          return;
        }
        ceSnap();
        const w = MAP.W * 2;
        if (a === 'limpa') MAP.es.fill(0);
        if (a === 'orig') {
          const O = CITIES[MAP.id];
          MAP.es.set(
            estDec(
              O && O.estrada && O.W === MAP.W && O.H === MAP.H ? O.estrada : estPadrao(MAP.def, false),
              MAP.W,
              MAP.H,
            ),
          );
        }
        if (a === 'conv') {
          const Q = {
              laje: 'praca',
              laje_clara: 'nobre',
              laje_escura: 'sombria',
              calcamento: 'antiga',
              pedras: 'cinza',
              pedra_musgo: 'musgo',
              marmore: 'marmore',
              deque: 'tabuas',
              cascalho: 'cascalho',
              terra: 'terra',
              areia: 'areia',
            },
            viz = new Map();
          let n = 0;
          const alvo = (x, y) => {
            const f = floorAt(MAP, x, y);
            return f && Q[f.id] && (f.hard || f.id === 'terra' || f.id === 'cascalho') ? f : null;
          };
          for (let y = 0; y < MAP.H; y++)
            for (let x = 0; x < MAP.W; x++) {
              const f = floorAt(MAP, x, y);
              if (f && !alvo(x, y) && !f.agua && !f.blk && !f.hard) viz.set(f.i, (viz.get(f.i) || 0) + 1);
            }
          const base = [...viz.entries()].sort((a, b) => b[1] - a[1])[0],
            bf = base ? base[0] + 1 : FLOORS.grama.i + 1;
          for (let y = 0; y < MAP.H; y++)
            for (let x = 0; x < MAP.W; x++) {
              const f = alvo(x, y);
              if (!f) continue;
              const v = ESTRADAS[Q[f.id]].i + 1;
              for (const [i, j] of [
                [0, 0],
                [1, 0],
                [0, 1],
                [1, 1],
              ])
                MAP.es[(y * 2 + j) * w + x * 2 + i] = v;
              MAP.fl[y * MAP.W + x] = MAP.def.base && hasBase(MAP, x, y) ? 0 : bf;
              n++;
            }
          refreshAutoBlock(MAP);
          admMsg(n ? `${n} quadros viraram estrada natural.` : 'Não achei piso reto nesta cidade.');
        }
        if (MAP.chunks) MAP.chunks.clear();
        ceEstFim();
        renderCityEd();
      }),
  );
}
const estPrev = {};
function ceEstDown(e, wx, wy) {
  const w = MAP.W * 2,
    v = CE.eft === 'del' || e.button === 2 ? 0 : ESTRADAS[CE.est].i + 1;
  ceSnap();
  if (CE.eft === 'troca' && e.button !== 2) {
    const x = Math.floor(wx / 16),
      y = Math.floor(wy / 16),
      a = MAP.es[y * w + x];
    if (a && a !== v) {
      const st = [x, y];
      let n = 0;
      while (st.length && n < 200000) {
        const Y = st.pop(),
          X = st.pop();
        if (X < 0 || Y < 0 || X >= w || Y >= MAP.H * 2 || MAP.es[Y * w + X] !== a) continue;
        MAP.es[Y * w + X] = v;
        n++;
        st.push(X + 1, Y, X - 1, Y, X, Y + 1, X, Y - 1);
      }
      if (MAP.chunks) for (const c of MAP.chunks.values()) c._velho = 1;
      ceEstFim();
    }
    return;
  }
  CE.eds = { x: wx, y: wy, lx: wx, ly: wy, v, m: v ? CE.eft : 'pen' };
  if (CE.eds.m === 'pen') estPinta(MAP, wx, wy, CE.etam, v);
  if (DL.on) dlEstTempo();
}
function ceEstMove(e, wx, wy) {
  CE.ehov = [wx, wy];
  const D = CE.eds;
  if (!D || !e.buttons) return;
  if (D.m === 'pen') {
    estLinha(MAP, D.lx, D.ly, wx, wy, CE.etam, D.v);
    if (DL.on) dlEstTempo();
  }
  D.lx = wx;
  D.ly = wy;
}
function ceEstUp() {
  const D = CE.eds;
  if (!D) return;
  CE.eds = null;
  if (D.m === 'line') estLinha(MAP, D.x, D.y, D.lx, D.ly, CE.etam, D.v);
  if (D.m === 'rect') {
    const w = MAP.W * 2,
      a = Math.floor(Math.min(D.x, D.lx) / 16),
      b = Math.floor(Math.max(D.x, D.lx) / 16),
      c = Math.floor(Math.min(D.y, D.ly) / 16),
      d = Math.floor(Math.max(D.y, D.ly) / 16);
    for (let y = Math.max(0, c); y <= Math.min(MAP.H * 2 - 1, d); y++)
      for (let x = Math.max(0, a); x <= Math.min(w - 1, b); x++) MAP.es[y * w + x] = D.v;
    estSujo(MAP, a, c, b, d);
  }
  ceEstFim();
  {
    const b = $('dlUndo');
    if (b) b.disabled = false;
  }
}
function ceEstFim() {
  if (DL.on) {
    dlGuarda();
    if (MAP._refaz) MAP._refaz();
    else dunLiveRebuild();
    return;
  }
  buildCityMini(MAP);
}
let dlEt = 0;
function dlEstTempo() {
  if (dlEt) return;
  dlEt = setTimeout(() => {
    dlEt = 0;
    if (DL.on && MAP._refaz) MAP._refaz();
  }, 90);
}
function ceEstDraw(c, wx, wy) {
  const D = CE.eds;
  c.strokeStyle = CE.eft === 'del' ? '#ff6a6a' : '#ffe08a';
  c.lineWidth = 2;
  if (D && D.m === 'rect') {
    c.strokeRect(Math.min(D.x, wx), Math.min(D.y, wy), Math.abs(wx - D.x), Math.abs(wy - D.y));
    return;
  }
  if (D && D.m === 'line') {
    c.save();
    c.globalAlpha = 0.4;
    c.lineCap = 'round';
    c.lineWidth = CE.etam * T;
    c.beginPath();
    c.moveTo(D.x, D.y);
    c.lineTo(wx, wy);
    c.stroke();
    c.restore();
  }
  c.beginPath();
  c.arc(wx, wy, CE.eft === 'troca' ? 6 : CE.etam * 16, 0, 7);
  c.stroke();
}
/* ---------- a mesma edição dentro da dungeon ---------- */
function dlDeco() {
  const limpa = o => {
    const r = {};
    for (const k of ['s', 'x', 'y', 'by', 'fl', 'rot', 'sc', 'tint', 'ta', 'tm', 'occ', 'bk', 'cl', 'apagado'])
      if (o[k]) r[k] = typeof o[k] === 'number' && k !== 'sc' && k !== 'ta' ? Math.round(o[k]) : o[k];
    return r;
  };
  return {
    objs: MAP.objs.filter(o => o.dc).map(limpa),
    estrada: MAP.es ? estEnc(MAP.es, MAP.W, MAP.H) : [],
    luzes: MAP.lights.filter(l => l.dc).map(l => ({ x: l.x | 0, y: l.y | 0, r: l.r, c: l.c, f: l.f ? 1 : 0 })),
  };
}
function dlGuarda() {
  const d = dlDeco(),
    a = DE.d.andares[DE.fl];
  if (d.objs.length || d.estrada.length || d.luzes.length) a.deco = d;
  else delete a.deco;
}
function dlPt(e) {
  const r = cv.getBoundingClientRect();
  return [camX + (e.clientX - r.left) / zoom, camY + (e.clientY - r.top) / zoom];
}
function dlDown(e) {
  const [wx, wy] = dlPt(e),
    tx = Math.floor(wx / T),
    ty = Math.floor(wy / T);
  if (tx < 0 || ty < 0 || tx >= MAP.W || ty >= MAP.H) return;
  if (DL.modo === 'est') {
    if (!MAP.es) MAP.es = new Uint8Array(MAP.W * 2 * MAP.H * 2);
    if (!MAP._refaz) {
      dlGuarda();
      const px = MAP.es;
      MAP.es[0] = 1;
      const G = DEG;
      estDungeon(MAP, (x, y) => '#T'.includes((G[y] || [])[x] ?? '#'));
      px[0] = 0;
    }
    ceEstDown(e, wx, wy);
    return;
  }
  if (DL.modo === 'luz') {
    ceSnap();
    if (e.shiftKey || e.button === 2) {
      const l = MAP.lights
        .filter(l => l.dc)
        .map(l => [l, Math.hypot(l.x - wx, l.y - wy)])
        .sort((a, b) => a[1] - b[1])[0];
      if (l && l[1] < 90) MAP.lights = MAP.lights.filter(q => q !== l[0]);
    } else
      MAP.lights.push({
        x: wx | 0,
        y: wy | 0,
        r: DL.luz.r,
        c: [1, 3, 5].map(j => parseInt(DL.luz.c.slice(j, j + 2), 16)),
        f: 1,
        dc: 1,
      });
    dlGuarda();
    renderDunLive();
    return;
  }
  if (CE.tool === 'colocar' && e.button !== 2) {
    placeObj(tx, ty);
    renderDunLive();
  } else if (CE.tool === 'apagar' || e.button === 2) {
    const o = objAt(wx, wy);
    if (o) {
      CE.sel = o;
      objOp('del');
    }
  } else {
    const o = objAt(wx, wy);
    CE.sel = o || null;
    if (o) {
      ceSnap();
      CE.drag = { o, wx, wy, x: o.x, y: o.y, by: o.by ?? objBox(o).foot, bk: o.bk };
      if (o.bk) footSet(o, 0);
    }
    renderDunLive();
  }
}
function dlMove(e) {
  const [wx, wy] = dlPt(e);
  DL.w = [wx, wy];
  if (DL.modo === 'est') {
    ceEstMove(e, wx, wy);
    return;
  }
  const D = CE.drag;
  if (D && e.buttons) {
    const o = D.o,
      dx = Math.round((wx - D.wx) / 4) * 4,
      dy = Math.round((wy - D.wy) / 4) * 4;
    o.x = D.x + dx;
    o.y = D.y + dy;
    o.by = D.by + dy;
    o._b = null;
    MAP._fx = null;
    luzesObj(MAP);
  }
}
function dlUp() {
  if (DL.modo === 'est') {
    ceEstUp();
    renderDunLive();
    return;
  }
  if (CE.drag) {
    if (CE.drag.bk) footSet(CE.drag.o, 1);
    CE.drag = null;
    ceMudou();
  }
}
function dlDraw(c) {
  if (!DL.w) return;
  const [wx, wy] = DL.w,
    tx = Math.floor(wx / T),
    ty = Math.floor(wy / T);
  if (DL.modo === 'est') {
    ceEstDraw(c, wx, wy);
    return;
  }
  if (DL.modo === 'luz') {
    for (const l of MAP.lights)
      if (l.dc) {
        c.fillStyle = `rgb(${l.c.join(',')})`;
        c.beginPath();
        c.arc(l.x, l.y, 5, 0, 7);
        c.fill();
      }
    c.strokeStyle = DL.luz.c;
    c.beginPath();
    c.arc(wx, wy, DL.luz.r * 0.5, 0, 7);
    c.stroke();
    return;
  }
  if (CE.tool === 'colocar') {
    const S = objSrc(CE.spr);
    if (S) {
      const [, , rw, rh] = S.r,
        foot = (ty + 1) * T - 2;
      drawObj(
        c,
        {
          s: CE.spr,
          x: tx * T + 16 - Math.round(rw / 2),
          y: chaoObj(CE.spr) ? ty * T + 16 - rh / 2 : foot - rh,
          sc: CE.novoSc || 1,
          fl: CE.novoFl ? 1 : 0,
          rot: CE.novoRot || 0,
        },
        0.6,
      );
    }
  } else if (!CE.drag) {
    const o = objAt(wx, wy);
    if (o) {
      const b = objBox(o);
      c.strokeStyle = CE.tool === 'apagar' ? '#ff4d4d' : '#9fd0ff';
      c.lineWidth = 2;
      c.strokeRect(b.x, b.y, b.w, b.h);
    }
  }
  if (CE.sel) {
    const b = objBox(CE.sel);
    c.strokeStyle = '#9fd0ff';
    c.setLineDash([5, 4]);
    c.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
    c.setLineDash([]);
  }
}
/* teclas com um objeto selecionado, também na dungeon */
addEventListener(
  'keydown',
  e => {
    if (!DL.on || typing(e)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const b = $('dlUndo');
      if (b) b.click();
      return;
    }
    if (!CE.sel && DL.modo === 'obj' && CE.tool === 'colocar' && /^r$/i.test(e.key) && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
      ceNovoGira();
      return;
    }
    const o = CE.sel;
    if (!o || DL.modo !== 'obj') return;
    const k = e.key,
      st = e.shiftKey ? T : 4,
      mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[k];
    if (mv) {
      e.preventDefault();
      e.stopImmediatePropagation();
      objChanged(o, () => {
        o.x += mv[0];
        o.y += mv[1];
        o.by = (o.by ?? objBox(o).foot) + mv[1];
      });
      return;
    }
    const op = {
      f: 'fl',
      F: 'fl',
      r: 'rot',
      R: 'rot',
      '+': 'bg',
      '=': 'bg',
      '-': 'sm',
      Delete: 'del',
      Backspace: 'del',
    }[k];
    if (op) {
      e.preventDefault();
      e.stopImmediatePropagation();
      objOp(op);
    }
  },
  true,
);

export {
  dlDraw,
  dlUp,
  dlMove,
  dlDown,
  ceEstBind,
  ceObjBind,
  ceEstHtml,
  ceObjHtml,
  ceEstDraw,
  ceNovoGira,
  ceEstUp,
  ceEstMove,
  ceEstDown,
  dlGuarda,
  dlDeco,
};
