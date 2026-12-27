/* Puxar para o grupo: quem está numa cidade chama um amigo do grupo; o amigo aceita e aparece ao lado. */
import { esc } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { P, MAP, RUN, now } from '../../core/estado.js';
import { getCity } from '../mundo/cidades.js';
import { enterCity, findFreeTile, leaveRun } from '../mundo/viagem.js';
import { log, openWin, uiCloseAll } from '../../interface/base.js';
import { OL, olSend, olMap } from '../../rede/online.js';
import { PTY } from '../../interface/hud/arranjo.js';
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

/* Ir até o amigo (v123): os dois na mesma cidade, do lado de fora. Uma vez por minuto. */
let foiT = -1e9;
function irAte(id) {
  const v = PTY.v.get(id),
    nome = ((OL.party || []).find(q => q.id === id) || {}).name || 'seu amigo',
    falta = Math.ceil((60000 - (performance.now() - foiT)) / 1000);
  if (RUN || !MAP || MAP.kind !== 'city' || MAP.inside || MAP.arena || (P && P.dead))
    return log('Só dá para ir até um amigo quando você está numa cidade, do lado de fora.', 'w');
  if (!v || now - v.t > 30000 || v.m !== olMap())
    return log(`${nome} não está nesta cidade, do lado de fora. Use "Puxar até mim" ou viaje até lá.`, 'w');
  if (falta > 0) return log(`Você acabou de fazer isso. Espere ${falta} s.`, 'w');
  const livre = findFreeTile([v.x, v.y]);
  if (!livre) return log('Não achei um lugar livre ao lado dele.', 'w');
  foiT = performance.now();
  uiCloseAll();
  Object.assign(P, { x: livre[0], fx: livre[0], y: livre[1], fy: livre[1], path: null, moving: false, tgt: null });
  sfx('portal');
  log(`Você foi até ${nome}.`, 'b');
}

export { puxar, puxado, irAte };
