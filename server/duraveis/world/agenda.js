/* Agenda: um despertador só para chefe, invasão e avisos. Quem acorda é World.alarm. */
import { semProx } from './chefe-cidade.js';
import { proxInvasao } from '../../../client/src/compartilhado/invasao-motor.js';

/* métodos do World */
export const Agenda = {
  /* despertador único: fim do chefe, aviso de 5 minutos ou começo da próxima invasão, o que vier antes */
  async agenda() {
    const t = Date.now(),
      L = [];
    if (this.boss) L.push(this.boss.end);
    {
      const c = proxInvasao(['19:00'], t + 1000);
      await this.ctx.storage.put('cht', c);
      L.push(c);
    }
    {
      const q = semProx(t)[0];
      if (q) {
        await this.ctx.storage.put('semt', { t: q.t, c: q.c, xy: q.xy });
        L.push(q.t);
      }
    }
    if (this.invH && this.invH.length) {
      const g = proxInvasao(this.invH, t + 1000);
      await this.ctx.storage.put('invt', g);
      L.push(g - t > 5 * 60e3 + 5000 ? g - 5 * 60e3 : g);
    } else await this.ctx.storage.delete('invt');
    await this.svAgenda(t, L);
    if (L.length) await this.ctx.storage.setAlarm(Math.max(t + 1000, Math.min(...L)));
    else await this.ctx.storage.deleteAlarm();
  },
};
