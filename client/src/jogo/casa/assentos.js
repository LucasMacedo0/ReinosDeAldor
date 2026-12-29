/* Sentar em cadeiras e bancos (clique neles) e os atalhos de dentro do Salão da Guilda. */
import { T, cheb, $, esc, fmt } from '../../core/util.js';
import { P, MAP, zoom, camX, camY, $set_goal } from '../../core/estado.js';
import { cv } from '../../motor/desenho/quadro.js';
import { findPath, isBlk } from '../mundo/mapas.js';
import { held } from '../heroi/movimento.js';
import { uiPlaying, openWin } from '../../interface/base.js';
import { doEmote, openPlayer } from '../../rede/social.js';
import { OL } from '../../rede/online.js';
import { CLASSES } from '../../dados/classes/base.js';
import { openArruma } from './salao-guilda.js';
import { openMural, metaSalao, openGuilda } from '../../interface/janelas/guilda.js';
import { leaveHouse } from '../mundo/interiores.js';

const BANCOS = {
  'x:cadeira': 0,
  'x:banco_longo': 2,
  'x:banco_pedra': 1,
  'x:en_banco_ferro': 1,
  'x:en_banco_tronco': 1,
};
/* o banco comprido fica na frente da mesa; no salão, os de baixo olham para o fogo */
const virado = (o, y) => (o.s === 'x:banco_longo' || (MAP.inside && MAP.inside.salao && y > 20) ? 1 : 0);
/* quadros em que dá para sentar no mapa atual */
function assentos() {
  const L = [];
  for (const o of MAP.objs) {
    const meia = BANCOS[o.s];
    if (meia == null) continue;
    const x = Math.floor((o._b ? o._b.cx : o.x + 16) / T),
      y = Math.floor(((o.by ?? o.y + 40) - 12) / T); // o herói fica atrás da frente do banco
    for (let d = -meia; d <= meia; d++) L.push({ x: x + d, y, d: virado(o, y) });
  }
  return L;
}
let alvo = null;
function vaiSentar(s) {
  if (!P || P.dead) return;
  P.tgt = null;
  P.talk = null;
  P.gather = null;
  P.emo = null;
  $set_goal(null);
  P.path = cheb(P, s) <= 1 ? [] : findPath(P.x, P.y, (x, y) => cheb({ x, y }, s) <= 1 && !isBlk(x, y), 48000);
  alvo = P.path ? { ...s, mapa: MAP, fim: P.path.length ? P.path[P.path.length - 1] : { x: P.x, y: P.y } } : null;
}
setInterval(() => {
  if (!alvo || !P || MAP !== alvo.mapa || P.dead || held.length || P.tgt) return (alvo = null);
  if (P.moving || (P.path && P.path.length)) return;
  if (cheb(P, alvo) <= 1) {
    /* por onde ele chegou: é por ali que levanta */
    const s =
      P.saida && P.saida.mapa === MAP && P.saida.x === P.x && P.saida.y === P.y ? P.saida : { fx: P.x, fy: P.y };
    P.saida = { x: alvo.x, y: alvo.y, fx: s.fx, fy: s.fy, mapa: MAP };
    Object.assign(P, { x: alvo.x, fx: alvo.x, y: alvo.y, fy: alvo.y, dir: alvo.d, path: null, moving: false });
    /* espera o lugar novo chegar aos outros antes de avisar que sentou */
    const a = alvo;
    setTimeout(() => {
      if (P && MAP === a.mapa && P.x === a.x && P.y === a.y && !P.moving) doEmote('sentar');
    }, 450);
  }
  alvo = null;
}, 100);
/* o clique na cadeira vem antes do clique comum de andar */
cv.addEventListener(
  'pointerdown',
  e => {
    if (!P || P.dead || !MAP || !uiPlaying() || e.shiftKey) return;
    const r = cv.getBoundingClientRect(),
      tx = Math.floor((camX + (e.clientX - r.left) / zoom) / T),
      ty = Math.floor((camY + (e.clientY - r.top) / zoom) / T),
      s = assentos().find(q => q.x === tx && (q.y === ty || q.y === ty + 1));
    if (!s) return (alvo = null);
    e.stopImmediatePropagation();
    vaiSentar(s);
  },
  true,
);
function sentaNoFogo() {
  const livres = assentos()
    .filter(s => Math.max(Math.abs(s.x - 21), Math.abs(s.y - 20)) <= 4)
    .sort((a, b) => cheb(P, a) - cheb(P, b));
  if (livres.length) vaiSentar(livres[0]);
}
function quemEsta() {
  const L = [...OL.rp.values()].filter(e => e.name);
  openWin(
    'Quem está no salão',
    L.length
      ? L.map(
          (e, i) =>
            `<div class="row"><div><b>${esc(e.name)}</b><small>${(CLASSES[e.cls] || {}).nome || ''} · nível ${fmt(e.lvl || 1)}</small></div><button class="sbtn" data-q="${i}">Abrir</button></div>`,
        ).join('')
      : '<p>Só você, por enquanto. Os bonecos de treino não contam.</p>',
    {
      after: b =>
        b.querySelectorAll('[data-q]').forEach(
          x =>
            (x.onclick = () => {
              const e = L[+x.dataset.q];
              openPlayer({ id: e.rid, name: e.name, lvl: e.lvl, cls: e.cls });
            }),
        ),
    },
  );
}
/* atalhos do salão */
setInterval(() => {
  const no = !!(P && MAP && MAP.inside && MAP.inside.salao);
  let el = $('salH');
  if (!el) {
    if (!no || !$('hud')) return;
    el = document.createElement('div');
    el.id = 'salH';
    el.className = 'frame';
    el.style.cssText =
      'position:absolute;right:8px;top:36%;z-index:5;display:flex;flex-direction:column;gap:4px;padding:6px;pointer-events:auto';
    el.innerHTML =
      '<div id="salM"></div>' +
      [
        ['mural', 'Mural de recados'],
        ['fogo', 'Sentar no fogo'],
        ['gente', 'Quem está aqui'],
        ['guilda', 'Guilda e cofre'],
        ['arruma', 'Arrumar o salão'],
        ['sair', 'Sair do salão'],
      ]
        .map(([k, n]) => `<button class="sbtn" data-s="${k}" style="padding:4px 10px;font-size:12px">${n}</button>`)
        .join('');
    el.onclick = ev => {
      const k = ev.target.closest('[data-s]')?.dataset.s;
      if (!k || !P || P.dead) return;
      if (k === 'fogo') sentaNoFogo();
      if (k === 'guilda') openGuilda();
      if (k === 'mural') openMural();
      if (k === 'arruma') openArruma();
      if (k === 'gente') quemEsta();
      if (k === 'sair') leaveHouse();
    };
    $('hud').appendChild(el);
  }
  el.hidden = !no;
  if (no) {
    const h = metaSalao(),
      m = el.querySelector('#salM');
    if (m && m.dataset.h !== h) {
      m.dataset.h = h;
      m.innerHTML = h;
    }
  }
}, 500);
export { assentos, vaiSentar };
