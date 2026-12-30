import '../janelas/historia.js'; // ordem de carga
import { $ } from '../../core/util.js';
import { saveAcct, CH } from '../../servicos/conta.js';
import { zoom, camY, camX, MAP, RUN, NPCE } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { pos } from '../../jogo/mundo/mapas.js';
import { alvoVisivel } from '../hud/menu-grupos.js';
/* =====================================================================
   TUTORIAL GUIADO — aparece para personagens novos (dá para pular).
   Cada passo: texto, elemento para destacar (sel) e quando conclui (ok)
   ===================================================================== */
const TUT = [
  { t: 'Você chegou a Aldor! Clique no chão (ou use WASD) para andar.', ok: () => TUTS.moved >= 6 },
  {
    t: 'Esta é a Anciã Mirela. Clique nela para conversar.',
    ok: () => TUTS.npc,
    focus: () => NPCE.find(n => n.id === 'mirela'),
  },
  { t: 'Abra a Mochila para ver seu equipamento.', sel: '[data-m="bag"]', ok: () => TUTS.win === 'Mochila' },
  { t: 'Agora abra a janela de Dungeons.', sel: '[data-m="dung"]', ok: () => TUTS.win === 'Dungeons' },
  { t: 'Entre nos Esgotos de Aurora no modo Manual.', ok: () => RUN && RUN.d.id === 'esgotos' },
  { t: 'Use uma habilidade com a tecla 1 (ou toque no primeiro botão da barra).', sel: '#slots', ok: () => TUTS.cast },
  { t: 'Derrote 3 monstros clicando neles.', ok: () => TUTS.kills >= 3 },
  {
    t: 'Ligue o modo Idle: o herói luta sozinho, até com o jogo fechado.',
    sel: '#mIdle',
    ok: () => RUN && RUN.mode === 'idle',
  },
  {
    t: 'Abra a Roda de Habilidades para gastar seus pontos.',
    sel: '[data-m="wheel"]',
    ok: () => /^roda de habilidades/i.test(TUTS.win),
  },
  {
    t: 'Pronto! Siga a história no quadro da esquerda e use a Viagem para conhecer outras cidades. Boa aventura!',
    sel: '#storyBox',
    end: 1,
  },
];
const TUTS = { moved: 0, npc: 0, win: '', cast: 0, kills: 0 };
$('hud').insertAdjacentHTML(
  'beforeend',
  `<div id="tut" class="frame" hidden role="status" aria-live="polite"><small id="tutN"></small><p id="tutT"></p><div class="acts"><button class="sbtn" id="tutSkip">Pular tutorial</button><button class="gbtn" id="tutOk" hidden>Começar!</button></div></div><div id="tutRing" hidden></div>`,
);
function startTutorial(force) {
  if (!CH) return;
  if (force || CH.tut == null) CH.tut = 0;
  if (CH.tut >= TUT.length) {
    /* o tutorial do personagem anterior não fica na tela deste */
    $('tut').hidden = $('tutRing').hidden = true;
    return;
  }
  Object.assign(TUTS, { moved: 0, npc: 0, win: '', cast: 0, kills: 0 });
  $('tut').hidden = false;
  tutShow();
}
function tutShow() {
  const s = TUT[CH.tut];
  if (!s) {
    $('tut').hidden = true;
    $('tutRing').hidden = true;
    return;
  }
  $('tutN').textContent = `Tutorial · ${CH.tut + 1} de ${TUT.length}`;
  $('tutT').textContent = s.t;
  $('tutOk').hidden = !s.end;
  $('tutSkip').hidden = !!s.end;
}
function tutEnd() {
  CH.tut = TUT.length;
  $('tut').hidden = true;
  $('tutRing').hidden = true;
  saveAcct();
}
$('tutSkip').onclick = tutEnd;
$('tutOk').onclick = tutEnd;
function tutTick() {
  if (!CH || $('tut').hidden) return;
  const s = TUT[CH.tut];
  if (!s) return;
  if (!s.end && s.ok()) {
    CH.tut++;
    sfx('quest');
    tutShow();
    saveAcct();
    return;
  }
  const ring = $('tutRing'),
    el = s.sel && (typeof alvoVisivel === 'function' ? alvoVisivel(s.sel) : document.querySelector(s.sel));
  if (el && el.offsetParent) {
    const r = el.getBoundingClientRect(),
      v = $('view').getBoundingClientRect();
    ring.hidden = false;
    Object.assign(ring.style, {
      left: r.left - v.left - 6 + 'px',
      top: r.top - v.top - 6 + 'px',
      width: r.width + 12 + 'px',
      height: r.height + 12 + 'px',
    });
  } else if (s.focus && s.focus() && MAP) {
    const n = s.focus(),
      [x, y] = pos(n);
    ring.hidden = false;
    Object.assign(ring.style, {
      left: (x - camX) * zoom - 8 + 'px',
      top: (y - 36 - camY) * zoom + 'px',
      width: 48 * zoom + 'px',
      height: 72 * zoom + 'px',
    });
  } else ring.hidden = true;
}

export { TUTS, startTutorial, TUT, tutTick, tutShow };
export function $set_tutShow(v) {
  return (tutShow = v);
}
