/* Seguir um jogador: o herói anda atrás dele até você andar, clicar no chão ou ele sumir. */
import { cheb, esc } from '../../core/util.js';
import { P, MAP, now, $set_goal } from '../../core/estado.js';
import { cv } from '../../motor/desenho/quadro.js';
import { findPath, isBlk } from '../mundo/mapas.js';
import { held } from './movimento.js';
import { log } from '../../interface/base.js';
import { OL } from '../../rede/online.js';

const SEGUE = { id: 0, nome: '', visto: 0, t: 0 };
function segue(p) {
  if (!p) {
    if (SEGUE.id) log(`Você parou de seguir ${SEGUE.nome}.`, 'w');
    SEGUE.id = 0;
    return;
  }
  Object.assign(SEGUE, { id: p.id, nome: p.name, visto: now });
  if (P) {
    P.tgt = null;
    P.talk = null;
    P.gather = null;
    P.emo = null;
    $set_goal(null);
  }
  log(`Seguindo ${esc(p.name)}. Ande ou clique no chão para parar.`, 'b');
}
setInterval(() => {
  if (!SEGUE.id || !P || !MAP) return;
  if (held.length || P.dead) return segue(null);
  const e = OL.rp.get(SEGUE.id);
  if (!e) {
    if (now - SEGUE.visto > 4000) {
      log(`${SEGUE.nome} sumiu de vista.`, 'w');
      SEGUE.id = 0;
    }
    return;
  }
  SEGUE.visto = now;
  if (P.tgt) return; // no meio da luta ele cuida do alvo e volta a seguir depois
  const d = cheb(P, e);
  if (d <= 2) {
    if (P.path && P.path.length) P.path = null;
    return;
  }
  const fim = P.path && P.path[P.path.length - 1];
  if (fim && cheb(fim, e) <= 2) return;
  if (now - SEGUE.t < 350) return;
  SEGUE.t = now;
  P.path = findPath(P.x, P.y, (x, y) => cheb({ x, y }, e) <= 1 && !isBlk(x, y), d < 20 ? 6000 : 48000);
}, 150);
cv.addEventListener('pointerdown', e => SEGUE.id && !e.shiftKey && segue(null), true);
/* um toque rápido na tecla de andar também para */
addEventListener('keydown', () => SEGUE.id && setTimeout(() => held.length && segue(null), 0));

export { SEGUE, segue };
