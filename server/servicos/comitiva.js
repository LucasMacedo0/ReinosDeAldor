/* A Comitiva: os prêmios ficam só em quem o servidor viu completar a jornada (chars.srv.co.n). */
import { CO_PREMIOS } from '../../client/src/compartilhado/comitiva-motor.js';

export function comitivaConfere(c, n) {
  for (const q of CO_PREMIOS) {
    if (n >= q.n) continue;
    if (q.t === 'titulo') {
      if (Array.isArray(c.tits)) c.tits = c.tits.filter(k => k !== q.id);
      if (c.look && c.look.tt === q.id) c.look.tt = '';
    } else if (q.t === 'aura' && c.cosm) {
      if (Array.isArray(c.cosm.owned)) c.cosm.owned = c.cosm.owned.filter(k => k !== q.id);
      for (const k in c.cosm.on || {}) if (c.cosm.on[k] === q.id) c.cosm.on[k] = null;
    } else if (q.t === 'movel' && c.house) {
      const H = c.house;
      if (Array.isArray(H.furn)) H.furn = H.furn.filter(f => !f || f.st || f.id !== q.id);
      if (H.stock) delete H.stock[q.id];
    }
  }
}
