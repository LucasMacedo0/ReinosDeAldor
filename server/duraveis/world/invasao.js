/* Invasão da cidade: os monstros são os mesmos para todos. */
import { INV, Invasao, proxInvasao } from '../../../client/src/compartilhado/invasao-motor.js';

/* métodos do World */
export const InvasaoCidade = {
  invProx() {
    return {
      t: 'iv',
      k: 'prox',
      t0: this.invH && this.invH.length ? proxInvasao(this.invH) : 0,
      horas: this.invH || [],
    };
  },
  invIni() {
    const mapa = 'c:' + INV.cidade,
      na = () => this.all().filter(([, a]) => a.map === mapa);
    for (const [w, a] of this.all()) if (a.name) this.send(w, { t: 'iv', k: 'ini' });
    this.inv = new Invasao(
      o => {
        const s = JSON.stringify(o);
        for (const [w] of na())
          try {
            w.send(s);
          } catch (e) {}
      },
      () => na().map(([, a]) => ({ id: a.uid, name: a.name, x: a.x, y: a.y })),
      r => {
        clearInterval(this.invT);
        this.inv = null;
        this.ivc = null;
        this.festaGrande(r.L.filter(q => q.d >= 1).map(q => q.id)).catch(() => {});
        const s = JSON.stringify({ t: 'iv', k: 'fim', ...r });
        for (const [w, a] of this.all())
          if (a.name)
            try {
              w.send(s);
            } catch (e) {}
      },
    );
    clearInterval(this.invT);
    this.invT = setInterval(() => {
      try {
        this.inv && this.inv.passo();
      } catch (e) {
        console.log('invasao', e && e.stack);
      }
    }, 500);
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensInvasao = {
  ivh({ a, m, t }) {
    if (!this.inv || a.map !== 'c:' + INV.cidade || !Array.isArray(m.L)) return;
    this.ivc = this.ivc || new Map();
    const c = this.ivc.get(a.uid) || { t: 0, d: 0 };
    if (t - c.t > 1000) {
      c.t = t;
      c.d = 0;
    }
    for (const [id, d] of m.L.slice(0, 26)) {
      const v = Math.max(0, Math.min(+d || 0, 25, 120 - c.d));
      c.d += v;
      if (v) this.inv.golpe(a.uid, a.name, +id, v, t);
    }
    this.ivc.set(a.uid, c);
  },
};
