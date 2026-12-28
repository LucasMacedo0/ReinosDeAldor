import './chat.js'; // ordem de carga
import { RELOGIO } from '../../core/relogio.js';
import { pl } from '../../core/util.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { MATS } from '../../dados/itens.js';
import { plotStage } from '../../jogo/profissoes/horta.js';
import { FA_TYPES, faReady } from '../../jogo/profissoes/animais.js';
import { log, SCREEN } from '../base.js';
import { alertWin } from '../entrada/personagens.js';
/* =====================================================================
   AVISOS NO CELULAR — horta pronta, animais com produto e mineração AFK
   no limite de 12 h. Funcionam enquanto o jogo está aberto, mesmo em
   segundo plano (melhor com o jogo instalado como app). Com o jogo
   totalmente fechado seria preciso um servidor de avisos (push).
   ===================================================================== */
async function notifToggle() {
  if (!('Notification' in window)) {
    alertWin(
      'Este navegador não mostra avisos. No celular, instale o jogo como app (Menu → Instalar) e tente de novo.',
    );
    return;
  }
  if (CH.set.notif) {
    CH.set.notif = false;
    saveAcct();
    log('Avisos desligados.', 'w');
    return;
  }
  let p = Notification.permission;
  if (p === 'default') p = await Notification.requestPermission();
  if (p !== 'granted') {
    alertWin('Os avisos estão bloqueados neste navegador. Libere nas configurações do site para receber os lembretes.');
    return;
  }
  CH.set.notif = true;
  saveAcct();
  notifShow('Avisos ligados!', 'Vamos avisar quando a horta e os animais ficarem prontos.', 'teste');
}
function notifShow(title, body, tag) {
  const o = {
    body,
    tag: 'aldor-' + tag,
    icon: 'assets/icons/icon-192.png',
    badge: 'assets/icons/icon-192.png',
    renotify: false,
  };
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.controller)
      navigator.serviceWorker.ready.then(r => r.showNotification(title, o)).catch(() => new Notification(title, o));
    else new Notification(title, o);
  } catch (e) {}
}
function notifEvents() {
  const ev = [];
  if (CH.farm && CH.farm.plots) {
    const ready = CH.farm.plots.filter(p => p && plotStage(p) >= 1);
    if (ready.length)
      ev.push([
        'horta:' + ready.map(p => p.t0).join(','),
        'A horta está pronta!',
        `${pl(ready.length, 'canteiro', 'canteiros')} esperando a colheita em Sua Casa.`,
      ]);
  }
  if (CH.farmA && CH.farmA.length) {
    const r = CH.farmA.filter(a => faReady(a) >= 1);
    if (r.length)
      ev.push([
        'anim:' + r.map(a => a.last).join(','),
        'Os animais produziram!',
        r
          .map(a => `${FA_TYPES[a.t].n}: ${faReady(a) * FA_TYPES[a.t].q} ${MATS[FA_TYPES[a.t].prod].n.toLowerCase()}`)
          .slice(0, 4)
          .join(' · '),
      ]);
  }
  if (CH.afkMine && RELOGIO.agora() - CH.afkMine.t >= 12 * 3600e3)
    ev.push([
      'mina:' + CH.afkMine.t,
      'Mineração AFK cheia',
      'Seu herói minerou 12 horas. Entre para guardar os minérios e começar de novo.',
    ]);
  return ev;
}
function notifTick() {
  if (!CH || !CH.set || SCREEN !== 'game') return;
  const S = CH.notifSent || (CH.notifSent = {});
  for (const [k, t, b] of notifEvents()) {
    if (S[k]) continue;
    S[k] = RELOGIO.agora();
    if (CH.set.notif && document.hidden && 'Notification' in window && Notification.permission === 'granted')
      notifShow(t, b, k.split(':')[0]);
    else log(`🔔 ${t} ${b}`, 'y');
  }
  for (const k in S) if (RELOGIO.agora() - S[k] > 3 * 86400e3) delete S[k];
}
setInterval(notifTick, 30000);
document.addEventListener('visibilitychange', notifTick);

export { notifToggle };
