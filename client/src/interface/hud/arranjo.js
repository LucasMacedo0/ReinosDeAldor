import '../../jogo/mundo/castelos.js'; // ordem de carga
import { $, clamp, esc, fmt } from '../../core/util.js';
import { STATS } from '../../regras/atributos.js';
import { CH, ACCT, saveAcct } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { P, now, MAP, ALLY } from '../../core/estado.js';
import { AR_CLS } from '../../jogo/combate/arena.js';
import { zoneName } from '../../motor/desenho/quadro.js';
import { SCREEN, $set_show, show, log } from '../base.js';
import { $set_uiTick, uiTick } from './hud.js';
import { openMenu } from '../janelas/menu.js';
import { chatRender } from './chat.js';
import { olMap, OL } from '../../rede/online.js';
import { gSend, gOthers } from '../../rede/dungeon-grupo.js';
import { PT } from '../../rede/partidas.js';
/* =====================================================================
   INTERFACE DO SEU JEITO (v35)
   · Cada painel pode ser arrastado, redimensionado pela borda (como uma
     janela do Windows), escondido e mostrado de novo.
   · A barra central (nome, vida, mana, habilidades) não sai do lugar nem
     some: só muda de tamanho, puxando um canto dela.
   · Fica salvo na conta (ACCT.ui), com um arranjo para tela grande e
     outro para celular. A posição é guardada em relação à borda mais
     próxima, então continua certa quando a janela muda de tamanho.
   modo 'cx'  = muda largura e altura de verdade (o conteúdo se ajeita)
   modo 'esc' = aumenta ou diminui tudo junto
   ===================================================================== */
const LAY = {
  on: false,
  ger: null,
  drag: null,
  cur: null,
  P: {
    top: { n: 'Menus de cima', m: 'cx', w: [44, 1600], h: [40, 900], alt: 0 },
    res: { n: 'Ouro e gemas', m: 'esc' },
    loc: { n: 'Lugar e hora', m: 'esc' },
    side: { n: 'NPCs e missão', m: 'cx', w: [150, 560], h: [70, 900] },
    mm: { n: 'Mapa', m: 'cx', w: [96, 640], h: [76, 520], mapa: 1 },
    qk: { n: 'Ícones do mapa', m: 'cx', w: [36, 420], h: [36, 420], alt: 0 },
    pty: { n: 'Grupo', m: 'cx', w: [130, 420], h: [40, 600], alt: 0 },
    chat: { n: 'Chat', m: 'cx', w: [180, 900], h: [96, 800] },
    tf: { n: 'Alvo', m: 'esc' },
    bossbar: { n: 'Vida do chefe', m: 'esc' },
    evB: { n: 'Aviso de evento', m: 'esc' },
    dpsM: { n: 'Medidor de dano', m: 'esc' },
    mineL: { n: 'Camadas da mina', m: 'esc', so: 1 },
    houseBar: { n: 'Construir (casa)', m: 'esc', so: 1 },
    ptH: { n: 'Placar da partida', m: 'esc', so: 1 },
    bar: { n: 'Vida e habilidades', m: 'barra', so: 1 },
  },
};
const ehCel = () =>
  innerWidth < 761 ||
  (innerHeight < 521 && innerWidth < 1000) ||
  (innerWidth < 1100 && matchMedia('(pointer:coarse)').matches);
const LAYV = () => (ehCel() ? 'cel' : 'pc');
/* o arranjo guardado: computador, celular em pé e celular deitado */
const layChave = () => (LAYV() === 'pc' ? 'pc' : innerWidth > innerHeight ? 'celD' : 'celP');
function layData() {
  if (!ACCT) return {};
  const u = ACCT.ui || (ACCT.ui = {});
  return u[layChave()] || (u[layChave()] = {});
}
const layGet = id => layData()[id] || {};
let laySv = 0;
function laySave() {
  clearTimeout(laySv);
  laySv = setTimeout(() => saveAcct(), 600);
}
function laySet(id, o) {
  const d = layData(),
    v = Object.assign(d[id] || {}, o);
  for (const k in v) if (v[k] == null) delete v[k];
  if (Object.keys(v).length) d[id] = v;
  else delete d[id];
  laySave();
}
const layEl = id => document.getElementById(id);
/* aplica o arranjo guardado de um painel */
function layApply(id) {
  const el = layEl(id),
    D = LAY.P[id];
  if (!el || !D) return;
  el.dataset.lay = id;
  const o = layGet(id),
    S = el.style,
    set = (k, v) => (v == null ? S.removeProperty(k) : S.setProperty(k, v, 'important'));
  el.classList.toggle('lay-off', !!o.off && !LAY.on && D.m !== 'barra');
  el.classList.toggle('lay-ap', !!o.off && LAY.on);
  if (D.m === 'barra') {
    const mx = Math.min(1.7, (innerWidth - 8) / Math.max(1, el.offsetWidth)),
      s = clamp(o.s || 1, 0.55, mx);
    S.transformOrigin = LAYV() === 'cel' ? 'bottom right' : 'bottom center';
    S.transform = LAYV() === 'cel' ? `scale(${s})` : `translateX(-50%) scale(${s})`;
    layBarraAlt();
    return;
  }
  const mov = o.ax != null;
  for (const k of ['left', 'right', 'top', 'bottom']) set(k, mov ? 'auto' : null);
  set('margin', mov ? '0' : null);
  let tx = 0;
  if (mov) {
    if (o.ax === 'l') set('left', o.x + 'px');
    else if (o.ax === 'r') set('right', o.x + 'px');
    else {
      set('left', `calc(50% + ${o.x}px)`);
      tx = 1;
    }
    set(o.ay === 't' ? 'top' : 'bottom', o.y + 'px');
  }
  const s = o.s || 1;
  if (mov || s !== 1) {
    const cen = !mov && /^(tf|bossbar|evB)$/.test(id) && LAYV() === 'pc';
    set('transform', `${tx || cen ? 'translateX(-50%) ' : ''}scale(${s})`);
    set(
      'transform-origin',
      `${mov ? { l: 'left', r: 'right', c: 'center' }[o.ax] : { loc: 'left', res: 'right', dpsM: 'right', mineL: 'right', houseBar: 'right', ptH: 'left' }[id] || 'center'} ${mov && o.ay === 'b' ? 'bottom' : 'top'}`,
    );
  } else {
    set('transform', null);
    set('transform-origin', null);
  }
  if (D.m === 'cx') {
    const w = o.w ? Math.min(o.w, innerWidth - 8) : null,
      h = o.h ? Math.min(o.h, innerHeight - 8) : null;
    set('width', w ? w + 'px' : null);
    set('min-width', w ? '0' : null);
    set('max-width', w ? 'none' : null);
    if (id === 'top' && mov && !w) {
      set('width', 'max-content');
      set('max-width', 'calc(100vw - 8px)');
    }
    el.classList.toggle('lay-w', !!w);
    el.classList.toggle('lay-h', !!h);
    if (D.mapa) {
      const c = $('mini'),
        W = w ? w - 12 : null,
        H = h ? h - 12 : null;
      if (W && H) {
        c.style.width = W + 'px';
        c.style.height = H + 'px';
        c.width = Math.round(W);
        c.height = Math.round(H);
      } else {
        c.style.width = c.style.height = '';
        const f = ehCel() ? 1.46 : 1;
        c.width = Math.round(216 * f);
        c.height = Math.round(150 * f);
      }
      const r = el.getBoundingClientRect();
      document.documentElement.style.setProperty(
        '--mmb',
        Math.round(!o.off && r.height && r.top < 90 ? r.bottom : LAYV() === 'cel' ? 104 : 56) + 'px',
      );
    } else if (D.alt !== 0) {
      set('height', h ? h + 'px' : null);
      set('max-height', h ? 'none' : null);
    }
  }
}
/* o chat e os outros painéis de baixo ficam acima da barra quando ela cresce */
function layBarraAlt() {
  const b = layEl('bar');
  if (b && b.offsetHeight)
    document.documentElement.style.setProperty('--barh', Math.round(b.getBoundingClientRect().height) + 'px');
}
function layAll() {
  if (!ACCT) return;
  for (const id in LAY.P) layApply(id);
  layDentro();
}
/* nada pode ficar fora da tela */
function layDentro() {
  for (const id in LAY.P) {
    const el = layEl(id),
      o = layGet(id);
    if (!el || o.ax == null || el.hidden || el.classList.contains('lay-off')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const dx = r.left < 2 ? 2 - r.left : r.right > innerWidth - 2 ? innerWidth - 2 - r.right : 0,
      dy = r.top < 2 ? 2 - r.top : r.bottom > innerHeight - 2 ? innerHeight - 2 - r.bottom : 0;
    if (dx || dy) layPos(id, Math.max(2, r.left + dx), Math.max(2, r.top + dy), r.width, r.height, 0);
  }
}
/* guarda a posição em relação à borda mais perto */
function layPos(id, x, y, w, h, salva = 1) {
  const W = innerWidth,
    H = innerHeight,
    cx = x + w / 2,
    ax = Math.abs(cx - W / 2) < W * 0.12 ? 'c' : cx < W / 2 ? 'l' : 'r',
    ay = y + h / 2 < H / 2 ? 't' : 'b',
    o = {
      ax,
      ay,
      x: Math.round(ax === 'l' ? x : ax === 'r' ? W - x - w : cx - W / 2),
      y: Math.round(ay === 't' ? y : H - y - h),
    };
  if (salva) laySet(id, o);
  else Object.assign(layData()[id] || (layData()[id] = {}), o);
  layApply(id);
}
/* ---------- arrastar e redimensionar ---------- */
const layTrava = () => !!(ACCT && ACCT.ui && ACCT.ui.trava);
const BORDA = 8;
function layBorda(el, e) {
  const r = el.getBoundingClientRect(),
    b = LAY.on && e.pointerType === 'touch' ? 18 : BORDA,
    x = e.clientX,
    y = e.clientY;
  let d = '';
  if (y <= r.top + b) d += 'n';
  else if (y >= r.bottom - b) d += 's';
  if (x <= r.left + b) d += 'w';
  else if (x >= r.right - b) d += 'e';
  if (el.id === 'bar') d = d.length === 2 && d[0] === 'n' ? d : '';
  return d;
}
const layCursor = d =>
  d ? { n: 'ns', s: 'ns', e: 'ew', w: 'ew', ne: 'nesw', sw: 'nesw', nw: 'nwse', se: 'nwse' }[d] + '-resize' : '';
const layMexe = e => LAY.on || (!layTrava() && e.pointerType !== 'touch' && LAYV() === 'pc');
/* a borda amarela só existe enquanto o cursor está encostado nela: um painel por vez (v50) */
let layBel = null;
function layMarca(el, d) {
  if (layBel && layBel !== el) {
    layBel.classList.remove('lay-b');
    layBel.style.cursor = '';
    layBel._cur = '';
  }
  layBel = d ? el : null;
  if (!el) return;
  const c = layCursor(d);
  if (el._cur !== c) {
    el._cur = c;
    el.style.cursor = c;
  }
  el.classList.toggle('lay-b', !!d);
}
const layLimpa = () => {
  if (!LAY.drag) layMarca(null, '');
};
document.documentElement.addEventListener('pointerleave', layLimpa);
addEventListener('blur', layLimpa);
const layAlvo = e => e.target.closest && e.target.closest('[data-lay]');
function layIni(id, d, e) {
  const el = layEl(id),
    r = el.getBoundingClientRect();
  LAY.drag = {
    id,
    el,
    d,
    x: e.clientX,
    y: e.clientY,
    r: { x: r.left, y: r.top, w: r.width, h: r.height },
    s: layGet(id).s || 1,
    go: 0,
    pid: e.pointerId,
  };
}
addEventListener(
  'pointerdown',
  e => {
    if (SCREEN !== 'game' || e.button || !layMexe(e)) return;
    const g = e.target.closest && e.target.closest('#layG');
    if (g && !e.target.closest('button')) {
      layIni(LAY.cur, 'm', e);
      LAY.drag.go = 1;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const el = layAlvo(e);
    if (!el) return;
    const d = layBorda(el, e),
      id = el.dataset.lay;
    if (d) {
      layIni(id, d, e);
      LAY.drag.go = 1;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (id === 'bar') {
      if (LAY.on) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
    if (LAY.on || !e.target.closest('button,input,select,textarea,a,label,li,#log,#npcL,#houseBar .hbl'))
      layIni(id, 'm', e);
    if (LAY.on) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true,
);
addEventListener(
  'pointermove',
  e => {
    const D = LAY.drag;
    if (!D) {
      if (SCREEN !== 'game' || e.buttons || !layMexe(e)) {
        layMarca(null, '');
        return;
      }
      const el = layAlvo(e);
      layMarca(el, el ? layBorda(el, e) : '');
      if (el) {
        layGrip(el.dataset.lay);
      } else if (!(e.target.closest && e.target.closest('#layG'))) layGripSai();
      return;
    }
    const dx = e.clientX - D.x,
      dy = e.clientY - D.y;
    if (!D.go) {
      if (Math.hypot(dx, dy) < 6) return;
      D.go = 1;
    }
    e.preventDefault();
    D.el.classList.add('lay-m');
    const P0 = LAY.P[D.id],
      r = D.r,
      k = clamp;
    if (D.d === 'm') {
      layPos(
        D.id,
        k(r.x + dx, 2, Math.max(2, innerWidth - r.w - 2)),
        k(r.y + dy, 2, Math.max(2, innerHeight - r.h - 2)),
        r.w,
        r.h,
      );
      layGrip(D.id, 1);
      return;
    }
    if (P0.m === 'barra') {
      const f = ((D.d.includes('w') ? -dx : dx) * 2) / r.w,
        g = -dy / r.h,
        q = Math.abs(f) > Math.abs(g) ? f : g;
      laySet('bar', { s: +k(D.s * (1 + q), 0.55, 1.7).toFixed(3) });
      layApply('bar');
      layDentro();
      return;
    }
    if (P0.m === 'esc') {
      const f = D.d.includes('e') ? dx / r.w : D.d.includes('w') ? -dx / r.w : 0,
        g = D.d.includes('s') ? dy / r.h : D.d.includes('n') ? -dy / r.h : 0,
        q = Math.abs(f) > Math.abs(g) ? f : g,
        s = +k(D.s * (1 + q), 0.6, 2).toFixed(3),
        z = s / D.s,
        w = r.w * z,
        h = r.h * z;
      laySet(D.id, { s });
      layPos(D.id, D.d.includes('w') ? r.x + r.w - w : r.x, D.d.includes('n') ? r.y + r.h - h : r.y, w, h);
      return;
    }
    let x = r.x,
      y = r.y,
      w = r.w,
      h = r.h;
    if (D.d.includes('e')) w = r.w + dx;
    if (D.d.includes('w')) w = r.w - dx;
    if (D.d.includes('s')) h = r.h + dy;
    if (D.d.includes('n')) h = r.h - dy;
    w = k(w, P0.w[0], Math.min(P0.w[1], innerWidth - 4));
    h = k(h, P0.h[0], Math.min(P0.h[1], innerHeight - 4));
    if (D.d.includes('w')) x = r.x + r.w - w;
    if (D.d.includes('n')) y = r.y + r.h - h;
    const o = {};
    if (/[ew]/.test(D.d) || P0.mapa) o.w = Math.round(w);
    if (/[ns]/.test(D.d) || P0.mapa) o.h = Math.round(h);
    if (P0.alt === 0) delete o.h;
    laySet(D.id, o);
    layPos(D.id, x, y, w, P0.alt === 0 ? r.h : h);
  },
  true,
);
function layFim() {
  const D = LAY.drag;
  if (!D) return;
  LAY.drag = null;
  D.el.classList.remove('lay-m');
  layMarca(null, '');
  if (D.go) {
    layDentro();
    LAY.clk = performance.now();
    if (typeof chatRender === 'function') chatRender();
  }
}
addEventListener('pointerup', layFim, true);
addEventListener('pointercancel', layFim, true);
addEventListener(
  'click',
  e => {
    if ((LAY.clk && performance.now() - LAY.clk < 60) || (LAY.on && layAlvo(e))) {
      e.preventDefault();
      e.stopPropagation();
    }
  },
  true,
);
/* alça com o nome do painel: aparece quando o mouse está em cima */
let layGt = 0;
function layGrip(id, ja) {
  clearTimeout(layGt);
  if (id === 'bar') {
    layGripSai();
    return;
  }
  let g = layEl('layG');
  if (!g) {
    g = document.createElement('div');
    g.id = 'layG';
    $('hud').appendChild(g);
    g.addEventListener('click', e => {
      const b = e.target.closest('[data-lg]');
      if (!b) return;
      const q = LAY.cur;
      if (b.dataset.lg === 'x') {
        layMostra(q, 0);
        log(
          `${LAY.P[q].n}: escondido. Para mostrar de novo, clique no botão Interface, em cima da barra de vida.`,
          'b',
        );
      } else {
        delete layData()[q];
        laySave();
        layApply(q);
      }
      g.hidden = true;
      LAY.cur = null;
    });
  }
  const el = layEl(id),
    r = el.getBoundingClientRect();
  if (LAY.cur !== id || g.hidden) {
    LAY.cur = id;
    g.hidden = false;
    g.innerHTML = `<span title="Arraste para mover">⠿ ${LAY.P[id].n}</span><button data-lg="r" title="Voltar este painel ao padrão" aria-label="Voltar ao padrão">↺</button>${LAY.P[id].so ? '' : '<button data-lg="x" title="Esconder" aria-label="Esconder">✕</button>'}`;
  }
  const h = ehCel() ? 36 : 22,
    y = r.top > h + 2 ? r.top - h : r.bottom;
  g.style.top = Math.min(y, innerHeight - h) + 'px';
  g.style.left = clamp(r.left + r.width / 2, 70, innerWidth - 70) + 'px';
  g.dataset.b = r.top > h + 2 ? 0 : 1;
}
function layGripSai() {
  const g = layEl('layG');
  if (!g || g.hidden) return;
  clearTimeout(layGt);
  layGt = setTimeout(() => {
    if (LAY.drag) return;
    g.hidden = true;
    LAY.cur = null;
  }, 320);
}
/* ---------- mostrar / esconder ---------- */
function layMostra(id, v) {
  laySet(id, { off: v ? null : 1 });
  layApply(id);
  layMenu(1);
  if (id === 'pty') ptyDraw(1);
}
function layEdita(v) {
  LAY.on = v;
  $('hud').classList.toggle('lay-ed', v);
  layAll();
  let b = layEl('layE');
  if (v && !b) {
    b = document.createElement('div');
    b.id = 'layE';
    b.className = 'frame';
    b.innerHTML =
      '<span>Arraste os painéis para mover. Puxe a borda para mudar o tamanho.</span><button class="gbtn">Pronto</button>';
    b.querySelector('button').onclick = () => layEdita(false);
    $('hud').appendChild(b);
  }
  if (b) b.hidden = !v;
  if (!v) {
    layGripSai(); // no celular não há mouse saindo do painel para esconder a alça
    laySave();
  }
}
function layPadrao() {
  if (ACCT && ACCT.ui) delete ACCT.ui[layChave()];
  laySave();
  layAll();
  ptyDraw(1);
}
function layMenu(refaz) {
  let m = layEl('layM');
  if (refaz && (!m || m.hidden)) return;
  if (!m) {
    m = document.createElement('div');
    m.id = 'layM';
    m.className = 'frame';
    m.hidden = true;
    $('hud').appendChild(m);
  }
  if (!refaz) {
    m.hidden = !m.hidden;
    if (m.hidden) return;
  }
  m.innerHTML = `<div class="lm-h"><b>Interface</b><button data-lm="fecha" aria-label="Fechar">✕</button></div><div class="lm-g">${Object.entries(
    LAY.P,
  )
    .filter(([, d]) => !d.so)
    .map(([k, d]) => `<button data-lk="${k}" aria-pressed="${!layGet(k).off}">${d.n}</button>`)
    .join('')}</div>
    <button class="gbtn" data-lm="ed">Mover e mudar tamanho</button><button class="sbtn" data-lm="tr" aria-pressed="${layTrava()}">${layTrava() ? '🔒 Travada: clique para destravar' : '🔓 Travar para não mexer sem querer'}</button><button class="sbtn" data-lm="pd">Voltar tudo ao padrão</button>${layGet('top').off ? '<button class="sbtn" data-lm="menu">Abrir o Menu do jogo</button>' : ''}<p class="mut">Fica salvo na sua conta.</p>`;
  m.querySelectorAll('[data-lk]').forEach(b => (b.onclick = () => layMostra(b.dataset.lk, !!layGet(b.dataset.lk).off)));
  m.querySelectorAll('[data-lm]').forEach(
    b =>
      (b.onclick = () =>
        ({
          fecha: () => (m.hidden = true),
          ed: () => {
            m.hidden = true;
            layEdita(true);
          },
          tr: () => {
            ACCT.ui = ACCT.ui || {};
            ACCT.ui.trava = layTrava() ? 0 : 1;
            laySave();
            layMenu(1);
          },
          pd: () => {
            layPadrao();
            layMenu(1);
          },
          menu: () => {
            m.hidden = true;
            openMenu();
          },
        })[b.dataset.lm]()),
  );
}
/* ---------- painel do grupo ---------- */
const PTY = { v: new Map(), t: 0, l: '', td: 0, txt: '' };
/* cada um manda a própria vida para o grupo, só quando muda */
function ptyEnvia() {
  if (!window.ONLINE || !OL.on || !P || !STATS || !gOthers().length || OL.match || PT) return;
  const h = P.dead ? 0 : Math.max(0, Math.round((100 * P.hp) / STATS.mhp)),
    s = P.shield > 0 ? Math.min(100, Math.round((100 * P.shield) / STATS.mhp)) : 0,
    d = { k: 'v', h, s, l: CH.lvl, m: olMap(), n: zoneName()[0], x: P.x, y: P.y, hp: Math.round(P.hp) },
    j = [h, s, d.m, d.x >> 1, d.y >> 1, d.l].join();
  if (j === PTY.l ? now - PTY.t < 9000 : now - PTY.t < 700) return;
  PTY.l = j;
  PTY.t = now;
  gSend(d);
}
function ptyLista() {
  const L = [];
  if (typeof PT !== 'undefined' && PT) {
    for (const e of OL.rp.values())
      if (e.mhp && !e.ini)
        L.push({
          id: e.rid,
          n: e.name,
          cls: e.cls,
          lvl: e.lvl,
          h: (100 * Math.max(0, e.hp)) / e.mhp,
          x: e.x,
          y: e.y,
          aqui: 1,
        });
    return L;
  }
  for (const m of OL.party || []) {
    if (m.id === OL.me) continue;
    const v = PTY.v.get(m.id),
      e = OL.rp.get(m.id),
      ok = v && now - v.t < 30000;
    L.push({
      id: m.id,
      n: m.name,
      cls: m.cls,
      lvl: ok ? v.l : m.lvl,
      h: ok ? v.h : null,
      hp: ok ? v.hp : 0,
      s: ok ? v.s : 0,
      x: e ? e.x : ok ? v.x : 0,
      y: e ? e.y : ok ? v.y : 0,
      aqui: !!e || (ok && v.m === olMap()),
      onde: ok ? v.n : '',
    });
  }
  for (const a of ALLY)
    if (a.pm)
      L.push({
        id: 'a' + a.id,
        n: a.M.n.split(' · ')[0],
        cls: a.cls,
        lvl: a.lvl,
        h: (100 * Math.max(0, a.hp)) / a.mhp,
        hp: Math.round(a.hp),
        x: a.x,
        y: a.y,
        aqui: 1,
      });
  return L;
}
const SETA = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
function ptyDraw(ja) {
  if (!ja && now - PTY.td < 200) return;
  PTY.td = now;
  let el = layEl('pty');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pty';
    el.className = 'frame';
    el.hidden = true;
    $('hud').appendChild(el);
    if (ACCT) layApply('pty');
  }
  if (!CH || !P || !MAP) return;
  const L = ptyLista(),
    vaz = !L.length;
  if (el.hidden !== (vaz && !LAY.on)) {
    el.hidden = vaz && !LAY.on;
    layApply('pty');
  }
  if (vaz) {
    if (LAY.on) el.innerHTML = '<div class="py"><b>Grupo</b><small>aparece quando você está em grupo</small></div>';
    PTY.txt = '';
    return;
  }
  const h = L.map(m => {
    const c = CLASSES[m.cls] || {},
      d = m.aqui ? Math.max(Math.abs(m.x - P.x), Math.abs(m.y - P.y)) : 0,
      s = m.aqui
        ? d <= 1
          ? 'do lado'
          : `${SETA[(Math.round(Math.atan2(m.y - P.y, m.x - P.x) / (Math.PI / 4)) + 8) % 8]} ${d} m`
        : m.onde || (m.h == null ? 'fora do jogo?' : 'longe'),
      p = m.h == null ? 100 : Math.round(m.h),
      q = m.h == null ? 'x' : p <= 0 ? 'mt' : p <= 35 ? 'r' : p <= 65 ? 'y' : 'g';
    return `<div class="py ${q}${m.aqui && d > 8 ? ' lg' : ''}" title="${esc(m.n)} · ${c.nome || ''} · nível ${fmt(m.lvl || 1)}${m.hp ? ' · ' + fmt(m.hp) + ' de vida' : ''}"><div><b style="color:${((typeof AR_CLS !== 'undefined' && AR_CLS[m.cls]) || {}).col || '#f2d488'}">${esc(m.n)}</b><small>nv ${fmt(m.lvl || 1)}</small><i>${esc(s)}</i></div><u><s style="width:${p}%"></s>${m.s ? `<em style="width:${m.s}%"></em>` : ''}<span>${m.h == null ? '…' : p <= 0 ? 'caído' : p + '%'}</span></u></div>`;
  }).join('');
  if (h !== PTY.txt) {
    PTY.txt = h;
    el.innerHTML = h;
  }
}
/* posição do grupo no minimapa: ponto com a inicial, vermelho quando está com pouca vida */
function ptyMini(g, to, w, h) {
  for (const m of ptyLista()) {
    if (!m.aqui) continue;
    let [a, b] = to(m.x, m.y);
    a = clamp(a, 8, w - 8);
    b = clamp(b, 8, h - 8);
    const r = m.h != null && m.h <= 35;
    g.fillStyle = '#04121c';
    g.beginPath();
    g.arc(a, b, 7.4, 0, 7);
    g.fill();
    g.fillStyle = r ? (now % 500 < 250 ? '#ff5a4d' : '#ffb0a8') : '#4fc3ff';
    g.beginPath();
    g.arc(a, b, 6, 0, 7);
    g.fill();
    g.fillStyle = '#04121c';
    g.font = '900 9px "Nunito Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(m.n || '?')[0].toUpperCase(), a, b + 0.5);
    g.textBaseline = 'alphabetic';
  }
}
/* ---------- liga tudo ---------- */
(function () {
  $('hud').insertBefore($('res'), $('loc'));
  const b = document.createElement('button');
  b.id = 'layB';
  b.title = 'Interface: mostrar, esconder, mover e mudar o tamanho';
  b.setAttribute('aria-label', 'Interface');
  b.innerHTML =
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor"><path d="M1 1h6v4H1zm8 0h6v8H9zM1 7h6v8H1zm8 4h6v4H9z"/></svg><span>Interface</span>';
  b.onclick = () => layMenu();
  $('bar').appendChild(b);
  const show0 = show;
  $set_show(function (s) {
    show0(s);
    if (s === 'game') {
      layAll();
      setTimeout(layAll, 400);
    } else {
      const m = layEl('layM');
      if (m) m.hidden = true;
      if (LAY.on) layEdita(false);
    }
  });
  const tick0 = uiTick;
  $set_uiTick(function () {
    tick0();
    if (SCREEN === 'game' && CH && P) {
      ptyEnvia();
      ptyDraw();
      for (const id in LAY.P) {
        const e = layEl(id);
        if (e && !e.dataset.lay) layApply(id);
      }
    }
  });
  let rz = 0;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (SCREEN === 'game') layAll();
    }, 120);
  });
  new ResizeObserver(() => SCREEN === 'game' && layBarraAlt()).observe($('bar'));
})();

export { ptyMini, PTY, layPadrao, layEdita, layGet, LAY, ehCel, layMenu };
