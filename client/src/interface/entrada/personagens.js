import '../janelas/cassino.js'; // ordem de carga
import { $, fmt, esc } from '../../core/util.js';
import { ACCT, saveAcct } from '../../servicos/conta.js';
import { openRestore, cloudFlush, cloudSave, CLOUD } from '../../servicos/nuvem.js';
import { CLASSES } from '../../dados/classes/base.js';
import { TRAJE } from '../../dados/trajes/base.js';
import { trocaTraje } from '../../dados/trajes/lendarios.js';
import { FOLHAS, buildLook, chLook, effLook } from '../../motor/personagem/aparencia.js';
import { armaduraR } from '../../motor/personagem/armas.js';
import { openWin, uiCloseAll, show } from '../base.js';
import { bootLogin, showcase } from './login.js';
import { bootCreate } from './criacao.js';
import { enterGame } from './entrar.js';
import { onlineStop } from '../../rede/online.js';
/* ---------------- seleção de personagem ---------------- */
let selChar = 0,
  pvT = 0;
/* a folha de cada herói fica guardada: escolher outro não refaz nada, só muda a marcação (v50) */
const CFOL = new Map();
function charFolha(c) {
  const L = effLook(c),
    k = chLook(c.cls, L);
  let v = CFOL.get(c.id);
  if (!v || v.k !== k) {
    v = { k, im: FOLHAS.get(k) || buildLook(c.cls, L) };
    CFOL.set(c.id, v);
  }
  return v.im;
}
function bootChars() {
  showcase();
  show('chars');
  $('cAcc').textContent = ACCT.user;
  const L = ACCT.chars;
  L.forEach(trocaTraje);
  if (selChar >= L.length) selChar = 0;
  $('cList').innerHTML = L.length
    ? L.map(
        (c, i) =>
          `<button class="cc${i === selChar ? ' on' : ''}" data-i="${i}"><canvas width="96" height="96" data-c="${i}"></canvas><div><b>${esc(c.name)}</b><span>${CLASSES[c.cls].nome} · ${CLASSES[c.cls].specs.find(s => s.id === c.spec).n}</span><span class="lv">Nível ${fmt(c.lvl)}</span></div></button>`,
      ).join('')
    : '<p class="mut">Nenhum personagem ainda. Crie o seu primeiro herói!</p>';
  $('cRec').hidden = !ACCT.online;
  $('cPlay').disabled = !L.length;
  $('cDel').disabled = !L.length;
  for (const id of CFOL.keys()) if (!L.some(c => c.id === id)) CFOL.delete(id);
  const ord = L.map((_, i) => i).sort((a, b) => (b === selChar) - (a === selChar));
  for (const i of ord) {
    const cnv = document.querySelector(`canvas[data-c="${i}"]`);
    if (cnv) {
      const E = L[i].eq || {},
        w = E.arma;
      cnv._img = charFolha(L[i]);
      cnv._w57 = {
        cls: L[i].cls,
        r: w ? w.r : 0,
        ref: w ? w.ref | 0 : 0,
        ar: armaduraR(E),
        look: L[i].look,
        s: (L[i].look || {}).arm || (TRAJE[(L[i].look || {}).of] || {}).arma,
      };
    }
  }
}
/* o herói que vai entrar usa a folha que já está pronta na lista */
function charPronto(c) {
  const v = CFOL.get(c.id);
  if (v && !FOLHAS.has(v.k)) FOLHAS.set(v.k, v.im);
}
$('cList').addEventListener('click', e => {
  const b = e.target.closest('[data-i]');
  if (!b || +b.dataset.i === selChar) return;
  selChar = +b.dataset.i;
  $('cList')
    .querySelectorAll('.cc')
    .forEach(x => x.classList.toggle('on', x === b));
});
$('cList').addEventListener('dblclick', e => {
  if (e.target.closest('[data-i]')) $('cPlay').click();
});
$('cNew').addEventListener('click', () => {
  if (ACCT.chars.length >= 8) {
    alertWin('Limite de 8 personagens por conta.');
    return;
  }
  bootCreate();
});
$('cPlay').addEventListener('click', () => {
  const c = ACCT.chars[selChar];
  if (c) {
    charPronto(c);
    enterGame(c);
  }
});
$('cDel').addEventListener('click', () => {
  const c = ACCT.chars[selChar];
  if (!c) return;
  openWin(
    'Excluir personagem',
    `<p>Excluir <b>${esc(c.name)}</b> (nível ${fmt(c.lvl)}) ${ACCT.online ? '— se mudar de ideia, use <b>Recuperar personagem</b> nesta tela.' : ' para sempre? Isso não pode ser desfeito.'}</p><div class="acts"><button class="gbtn red" id="delY">Excluir</button><button class="sbtn" data-x>Cancelar</button></div>`,
    {
      after: b =>
        (b.querySelector('#delY').onclick = () => {
          ACCT.chars.splice(selChar, 1);
          selChar = 0;
          if (ACCT.online) CLOUD.del.push(c.id);
          saveAcct();
          cloudSave(true);
          uiCloseAll();
          bootChars();
        }),
    },
  );
});
$('cBack').addEventListener('click', async () => {
  if (ACCT && ACCT.online) {
    await cloudFlush();
    if (typeof onlineStop === 'function') onlineStop();
  }
  bootLogin();
});
$('cRec').addEventListener('click', () => openRestore());
function alertWin(t) {
  openWin('Aviso', `<p>${t}</p><div class="acts"><button class="gbtn" data-x>Ok</button></div>`);
}

export { alertWin, bootChars };
export function $set_selChar(v) {
  return (selChar = v);
}
