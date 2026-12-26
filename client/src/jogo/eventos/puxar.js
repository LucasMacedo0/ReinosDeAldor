/* Puxar para o grupo: quem está numa cidade chama um amigo do grupo; o amigo aceita e aparece ao lado. */
import { esc } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { P, MAP, RUN } from '../../core/estado.js';
import { getCity } from '../mundo/cidades.js';
import { enterCity, findFreeTile, leaveRun } from '../mundo/viagem.js';
import { log, openWin, uiCloseAll } from '../../interface/base.js';
import { OL, olSend } from '../../rede/online.js';
import { sfx } from '../../motor/audio.js';

function puxar(id, botao) {
  if (RUN || !MAP || MAP.kind !== 'city' || MAP.inside || MAP.arena) {
    log('Só dá para puxar quando você está numa cidade, do lado de fora.', 'w');
    return;
  }
  olSend({ t: 'puxa', id, c: MAP.id, x: P.x, y: P.y });
  if (botao) botao.disabled = true;
}
function puxado(m) {
  const def = getCity(String(m.c));
  if (!def || !CH || !(OL.party || []).some(q => q.id === m.id)) return;
  openWin(
    'Chamado do grupo',
    `<p><b>${esc(m.from)}</b> está chamando você para <b>${esc(def.nome)}</b>.</p><div class="acts"><button class="gbtn" id="pxY">Ir até lá</button><button class="sbtn" data-x>Agora não</button></div>`,
    {
      after: b =>
        (b.querySelector('#pxY').onclick = async () => {
          uiCloseAll();
          if (P && P.dead) return;
          if (MAP && MAP.arena) return log('Saia da arena primeiro.', 'w');
          if (CH.lvl < (def.nivel || 1)) return log(`${def.nome} exige nível ${def.nivel}.`, 'r');
          if (RUN) leaveRun();
          const x = Math.max(0, m.x | 0),
            y = Math.max(0, m.y | 0);
          await enterCity([x, y], def.id);
          const livre = findFreeTile([x, y]);
          if (livre && P) Object.assign(P, { x: livre[0], fx: livre[0], y: livre[1], fy: livre[1], path: null });
          sfx('portal');
        }),
    },
  );
  sfx('bell');
}

export { puxar, puxado };
