import '../entrada/tutorial.js'; // ordem de carga
import { $ } from '../../core/util.js';
import { saveAcct } from '../../servicos/conta.js';
import { held } from '../../jogo/heroi/movimento.js';
/* ---------------- controles móveis ---------------- */
document.querySelectorAll('#pad button[data-d]').forEach(b => {
  const d = b.dataset.d;
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!held.includes(d)) held.push(d);
  });
  const up = () => {
    const i = held.indexOf(d);
    if (i >= 0) held.splice(i, 1);
  };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointerleave', up);
  b.addEventListener('pointercancel', up);
});
if (matchMedia('(pointer:coarse)').matches) $('view').classList.add('coarse');
addEventListener('visibilitychange', () => {
  if (document.hidden) saveAcct();
});
addEventListener('pagehide', () => saveAcct());
