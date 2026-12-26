import './cidade.js'; // ordem de carga
import { T, fmt } from '../../core/util.js';
import { MAP, vh, camY, vw, camX, A } from '../../core/estado.js';
import { objBox, chaoObj, objFoot } from '../../motor/desenho/objetos.js';
import { FLOOR_LIST } from '../../motor/desenho/chao.js';
import { isBlk } from '../../jogo/mundo/mapas.js';
import { admMsg } from '../base.js';
import { CE, renderCityEd, ceSnap } from './cidade.js';
/* =====================================================================
   EDITOR DE CIDADE · ABA BLOQUEIOS (v108)
   Mostra onde não dá para andar. Vermelho = tem objeto, água ou borda ali.
   Amarelo = sobra: bloqueado, mas sem nada desenhado (algo foi apagado e o
   chão ficou fechado). Ferramentas: pincel, retângulo e "clicar na sobra".
   Só mexe em MAP.blk. Salvar é o botão de sempre e vale para todos.
   ===================================================================== */
const bqN = () => {
  let n = 0;
  for (const v of bqSobras()) n += v;
  return n;
};
/* 1 = quadro bloqueado sem motivo à vista. Na dúvida (perto de qualquer desenho) não conta como sobra */
function bqSobras() {
  if (CE.bqs && CE.bqm === MAP) return CE.bqs;
  const W = MAP.W,
    H = MAP.H,
    ok = new Uint8Array(W * H),
    S = new Uint8Array(W * H),
    poe = (x, y) => {
      if (x >= 0 && y >= 0 && x < W && y < H) ok[y * W + x] = 1;
    },
    area = (x0, y0, x1, y1) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) poe(x, y);
    };
  for (const o of MAP.objs) {
    for (const [x, y] of objFoot(o)) poe(x, y);
    if (chaoObj(o.s)) continue;
    const b = objBox(o),
      alt = b.w > 110 ? b.h : Math.min(b.h, 40);
    area(
      Math.floor((b.x + 6) / T),
      Math.floor((b.foot - alt) / T),
      Math.floor((b.x + b.w - 6) / T),
      Math.floor((b.foot - 1) / T),
    );
  }
  for (const n of MAP.nodes || []) poe(n.x, n.y);
  for (const p of [...(MAP.portals || []), ...(MAP.qp || [])]) area(p.x - 2, p.y - 2, p.x + 2, p.y + 1);
  if (MAP.portal) area(MAP.portal.tx - 2, MAP.portal.ty - 2, MAP.portal.tx + 2, MAP.portal.ty + 1);
  if (MAP.def.base)
    area(MAP.def.ox || 0, MAP.def.oy || 0, (MAP.def.ox || 0) + A.city.W - 1, (MAP.def.oy || 0) + A.city.H - 1); // cidade pintada: o motivo do bloqueio pode estar na pintura
  for (let y = 2; y < H - 2; y++)
    for (let x = 2; x < W - 2; x++) {
      const i = y * W + x,
        f = MAP.fl[i];
      if (MAP.blk[i] === 1 && !ok[i] && !(MAP.auto && MAP.auto[i] === 1) && !(f && FLOOR_LIST[f - 1].agua)) S[i] = 1;
    }
  CE.bqs = S;
  CE.bqm = MAP;
  return S;
}
function bloqHtml() {
  CE.bqt = CE.bqt || 'sobra';
  CE.bqv = CE.bqv || 0;
  CE.bqb = CE.bqb || 1;
  CE.bqs = null;
  const n = bqN(),
    t = (k, x) => `<button data-bt="${k}" aria-pressed="${CE.bqt === k}">${x}</button>`;
  return `<p><b style="color:#ff7a6a">Vermelho</b>: fechado por um objeto, água ou borda.<br><b style="color:#ffd84a">Amarelo</b>: fechado sem nada ali. É o bloqueio invisível.</p>
    <div class="modes2">${t('sobra', 'Clicar no amarelo')}${t('pen', 'Pincel')}${t('rect', 'Retângulo')}</div>
    ${CE.bqt === 'sobra' ? '<p class="mut">Clique num bloco amarelo: ele é liberado inteiro.</p>' : `<div class="modes2"><button data-bv="0" aria-pressed="${!CE.bqv}">Liberar</button><button data-bv="1" aria-pressed="${!!CE.bqv}">Bloquear</button></div>${CE.bqt === 'pen' ? `<div class="tools">Tamanho ${[1, 2, 3, 5].map(b => `<button data-bb="${b}" aria-pressed="${CE.bqb === b}">${b}</button>`).join('')}</div>` : ''}<p class="mut">Clique e arraste no mapa.</p>`}
    <p>Quadros amarelos nesta cidade: <b>${fmt(n)}</b></p><div class="acts"><button class="sbtn" id="bqT" ${n ? '' : 'disabled'}>${CE.bqc ? 'Clique de novo para liberar todos' : 'Liberar todos os amarelos'}</button></div><p class="mut">Confira andando pelo mapa antes de liberar todos. Errou? Use Desfazer. Depois clique em Salvar: vale para todos na hora.</p>`;
}
function bloqBind(R) {
  const all = (s, f) => R.querySelectorAll(s).forEach(f),
    re = () => {
      CE.bqc = 0;
      renderCityEd();
    };
  all(
    '[data-bt]',
    b =>
      (b.onclick = () => {
        CE.bqt = b.dataset.bt;
        re();
      }),
  );
  all(
    '[data-bv]',
    b =>
      (b.onclick = () => {
        CE.bqv = +b.dataset.bv;
        re();
      }),
  );
  all(
    '[data-bb]',
    b =>
      (b.onclick = () => {
        CE.bqb = +b.dataset.bb;
        re();
      }),
  );
  R.querySelector('#bqT').onclick = () => {
    if (!CE.bqc) {
      CE.bqc = 1;
      renderCityEd();
      return;
    }
    const S = bqSobras();
    ceSnap();
    let n = 0;
    for (let i = 0; i < S.length; i++)
      if (S[i]) {
        MAP.blk[i] = 0;
        n++;
      }
    admMsg(`${fmt(n)} quadros liberados. Clique em Salvar para valer para todos.`);
    re();
  };
}
function bloqPoe(x0, y0, x1, y1) {
  for (let y = Math.max(0, y0); y <= Math.min(MAP.H - 1, y1); y++)
    for (let x = Math.max(0, x0); x <= Math.min(MAP.W - 1, x1); x++) MAP.blk[y * MAP.W + x] = CE.bqv;
}
function bloqPinta(tx, ty) {
  const r = CE.bqb,
    h = Math.floor((r - 1) / 2);
  bloqPoe(tx - h, ty - h, tx - h + r - 1, ty - h + r - 1);
}
function bloqDown(tx, ty) {
  CE.bqc = 0;
  if (CE.bqt !== 'sobra') {
    ceSnap();
    CE.bqd = [tx, ty];
    if (CE.bqt === 'pen') bloqPinta(tx, ty);
    return;
  }
  const S = bqSobras(),
    W = MAP.W;
  if (!S[ty * W + tx]) {
    admMsg('Aqui não há bloqueio invisível. Para abrir este ponto, use o Pincel.', 'w');
    return;
  }
  ceSnap();
  const L = [[tx, ty]];
  let n = 0;
  S[ty * W + tx] = 0;
  while (L.length) {
    const [x, y] = L.pop();
    MAP.blk[y * W + x] = 0;
    n++;
    for (let j = -1; j < 2; j++)
      for (let i = -1; i < 2; i++) {
        const k = (y + j) * W + x + i;
        if (S[k]) {
          S[k] = 0;
          L.push([x + i, y + j]);
        }
      }
  }
  admMsg(`${n} quadro${n > 1 ? 's' : ''} liberado${n > 1 ? 's' : ''}. Clique em Salvar para valer para todos.`);
  renderCityEd();
}
function bloqUp(p) {
  const [x, y] = CE.bqd,
    tx = p[2],
    ty = p[3];
  CE.bqd = null;
  if (CE.bqt === 'rect') bloqPoe(Math.min(x, tx), Math.min(y, ty), Math.max(x, tx), Math.max(y, ty));
  renderCityEd();
}
function bloqDraw(c) {
  const S = bqSobras(),
    W = MAP.W,
    x0 = Math.max(0, Math.floor(camX / T)),
    y0 = Math.max(0, Math.floor(camY / T)),
    x1 = Math.min(W, Math.ceil((camX + vw) / T) + 1),
    y1 = Math.min(MAP.H, Math.ceil((camY + vh) / T) + 1);
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++)
      if (isBlk(x, y)) {
        c.fillStyle = S[y * W + x] && MAP.blk[y * W + x] ? 'rgba(255,214,60,.55)' : 'rgba(255,50,40,.32)';
        c.fillRect(x * T + 1, y * T + 1, T - 2, T - 2);
      }
  if (CE.hov && CE.bqt !== 'sobra') {
    const [tx, ty] = CE.hov,
      r = CE.bqt === 'pen' ? CE.bqb : 1,
      h = Math.floor((r - 1) / 2),
      D = CE.bqt === 'rect' && CE.bqd;
    c.strokeStyle = CE.bqv ? '#ff6a5a' : '#8affa0';
    c.lineWidth = 2;
    D
      ? c.strokeRect(
          Math.min(D[0], tx) * T,
          Math.min(D[1], ty) * T,
          (Math.abs(tx - D[0]) + 1) * T,
          (Math.abs(ty - D[1]) + 1) * T,
        )
      : c.strokeRect((tx - h) * T, (ty - h) * T, r * T, r * T);
  }
}

export { bloqDraw, bloqUp, bloqPinta, bloqDown, bloqBind, bloqHtml };
