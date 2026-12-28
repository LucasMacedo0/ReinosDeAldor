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
    /* v156: a hora chegou e o despertador ainda não atendeu? Fica como está. Antes, alguém entrando na fila da Arena bem nesse
       instante marcava o próximo por cima, e o chefe ou a invasão daquele dia não vinha */
    const venceu = v => !!v && t >= v - 1500 && t < v + 10 * 60e3,
      S = await this.ctx.storage.get(['cht', 'semt', 'invt']);
    if (venceu(S.get('cht'))) L.push(t + 1000);
    else {
      const c = proxInvasao(['19:00'], t + 1000);
      await this.ctx.storage.put('cht', c);
      L.push(c);
    }
    if (venceu((S.get('semt') || {}).t)) L.push(t + 1000);
    else {
      const q = semProx(t)[0];
      if (q) {
        await this.ctx.storage.put('semt', { t: q.t, c: q.c, xy: q.xy });
        L.push(q.t);
      }
    }
    if (this.invH && this.invH.length && venceu(S.get('invt'))) L.push(t + 1000);
    else if (this.invH && this.invH.length) {
      const g = proxInvasao(this.invH, t + 1000);
      await this.ctx.storage.put('invt', g);
      L.push(g - t > 5 * 60e3 + 5000 ? g - 5 * 60e3 : g);
    } else await this.ctx.storage.delete('invt');
    this.svAgenda(t, L);
    if (L.length) await this.ctx.storage.setAlarm(Math.max(t + 1000, Math.min(...L)));
    else await this.ctx.storage.deleteAlarm();
  },
};
