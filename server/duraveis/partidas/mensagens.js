/* Porta de entrada das mensagens das partidas: salas, teste do ADM, batalha ou chefe. */
import { tabela } from '../../comum/tabela.js';
import { mensagensBatalha } from './batalha.js';
import { mensagensSalas } from './salas.js';

const SALAS = tabela(mensagensSalas),
  BATALHA = tabela(mensagensBatalha);

/* métodos de Partidas. Devolve true quando a mensagem era das partidas; false deixa o World tratar */
export const Mensagens = {
  async msg(ws, a, m, t, save) {
    const note = text => this.w.send(ws, { t: 'note', text });
    const daSala = SALAS.get(m.t);
    if (daSala) return daSala.call(this, { ws, a, m, t, save, note });
    if (m.t === 'xa') {
      const I = a.adm && a.inst && this.inst.get(a.inst);
      if (I && I.tst && !I.over) await this.admTeste(I, m, t);
      return true;
    }
    if (!a.inst) return m.t[0] === 'x' && m.t.length === 2;
    const I = this.inst.get(a.inst),
      p = I && I.P.get(a.uid);
    if (!p) return false;
    if (I.k !== 'batalha') return this.chefeMsg(I, p, a, m, t);
    const daBatalha = BATALHA.get(m.t);
    if (daBatalha) return daBatalha.call(this, { I, p, a, m, t });
    return false;
  },
};
