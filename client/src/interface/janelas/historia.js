import './horta.js'; // ordem de carga
import { esc, fmt, $ } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { STORY } from '../../dados/historia.js';
import { P, NPCE, now } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { story, storyStep } from '../../jogo/heroi/historia.js';
import { openWin } from '../base.js';
/* =====================================================================
   TELA DA HISTÓRIA — caixa de diálogo e acompanhamento do objetivo
   ===================================================================== */
$('hud').insertAdjacentHTML(
  'beforeend',
  `<div id="dlg" class="frame" hidden role="dialog" aria-live="polite"><canvas id="dlgPic" width="96" height="96"></canvas><div class="dtx"><b id="dlgN"></b><p id="dlgT"></p><div class="acts"><button class="gbtn" id="dlgGo">Continuar</button></div></div></div>`,
);
$('side').insertAdjacentHTML(
  'afterbegin',
  `<button id="storyBox" class="stb" hidden><small id="stC"></small><b id="stO"></b><span id="stP"></span></button>`,
);
let DLG = null;
function showDialog(lines, done) {
  DLG = { lines, i: 0, done, t0: now };
  $('dlg').hidden = false;
  dlgShow();
  sfx('page');
}
function dlgShow() {
  const [who, txt] = DLG.lines[DLG.i];
  $('dlgN').textContent = who || '';
  $('dlgT').textContent = txt;
  $('dlgGo').textContent = DLG.i < DLG.lines.length - 1 ? 'Continuar' : 'Fechar';
  const c = $('dlgPic'),
    g = c.getContext('2d');
  g.clearRect(0, 0, 96, 96);
  g.imageSmoothingEnabled = false;
  const npc = NPCE.find(n => n.n === who),
    im = who === 'Você' && P ? P.spr.img : npc ? npc.spr.img : null;
  c.hidden = !im;
  if (im) g.drawImage(im, 0, 2 * 64, 64, 64, 0, -8, 96, 96);
}
$('dlgGo').onclick = () => {
  if (!DLG) return;
  DLG.i++;
  if (DLG.i >= DLG.lines.length) {
    const d = DLG.done;
    DLG = null;
    $('dlg').hidden = true;
    if (d) d();
  } else {
    dlgShow();
    sfx('page');
  }
};
addEventListener(
  'keydown',
  e => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target && e.target.tagName)) return; // escrevendo no chat: espaço e Enter são da mensagem
    if (DLG && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      $('dlgGo').click();
    }
  },
  true,
);
function uiStory() {
  if (!CH) return;
  const s = story(),
    C = STORY[s.c],
    st = storyStep(),
    b = $('storyBox');
  if (!C || !st) {
    b.hidden = !C ? false : true;
    if (!C) {
      $('stC').textContent = 'História';
      $('stO').textContent = 'Novos capítulos em breve!';
      $('stP').textContent = '';
    }
    return;
  }
  b.hidden = false;
  $('stC').textContent = C.n;
  $('stO').textContent = st.obj;
  $('stP').textContent =
    st.qtd && ['matar', 'pescar', 'coletar', 'colher'].includes(st.t)
      ? `${Math.min(s.prog, st.qtd)} / ${st.qtd}`
      : st.t === 'nivel'
        ? `nível ${fmt(CH.lvl)} / ${fmt(st.qtd)}`
        : '';
}
$('storyBox').onclick = () => openStory();
function openStory() {
  const s = story();
  openWin(
    'A Chama de Aldor',
    STORY.map(
      (C, ci) =>
        `<div class="mis"><div><b>${esc(C.n)}</b>${ci < s.c ? ' <span class="rew">✓ concluído</span>' : ci > s.c ? ` <span class="mut">· nível ${fmt(C.lvl)}+</span>` : ''}${ci === s.c ? `<ol class="steps">${C.passos.map((p, pi) => `<li class="${pi < s.p ? 'done' : pi === s.p ? 'now' : ''}">${esc(p.obj)}</li>`).join('')}</ol>` : ''}</div></div>`,
    ).join(''),
  );
}

export { showDialog, uiStory, openStory };
