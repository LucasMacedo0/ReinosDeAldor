/* Invasão da cidade: os monstros são os mesmos para todos. */
import { INVS, Invasao, invCidade, proxInvasao } from '../../../client/src/compartilhado/invasao-motor.js';

/* métodos do World */
export const InvasaoCidade = {
  invProx() {
    return {
      t: 'iv',
      k: 'prox',
      t0: this.invH && this.invH.length ? proxInvasao(this.invH) : 0,
      horas: this.invH || [],
      c: this.invH && this.invH.length ? invCidade(proxInvasao(this.invH)) : '',
    };
  },
  invIni() {
    const c = (this.invC = invCidade()),
      mapa = 'c:' + INVS[c].cidade,
      na = () => this.all().filter(([, a]) => a.map === mapa && a.name),
      alvos = () => na().filter(([, a]) => !a.fan); // monstro correndo atrás de quem ninguém vê entregava o ADM invisível
    for (const [w, a] of this.all()) if (a.name) this.send(w, { t: 'iv', k: 'ini', c });
    this.inv = new Invasao(
      o => {
        const s = JSON.stringify(o);
        for (const [w] of na())
          try {
            w.send(s);
          } catch (e) {}
      },
      () => alvos().map(([, a]) => ({ id: a.uid, name: a.name, x: a.x, y: a.y })),
      r => {
        clearInterval(this.invT);
        const cids = this.ivp || new Map(); // conta → personagem que lutou
        this.inv = null;
        this.ivc = this.ivp = null;
        const luta = r.L.filter(q => q.d >= 1).map(q => q.id); // d = parte do dano, em %
        this.festaGrande(
          luta.map(u => [u, cids.get(u)]),
          'invasao',
        ).catch(() => {});
        this.tpDe(luta, 'invasao').catch(() => {});
        const s = JSON.stringify({ t: 'iv', k: 'fim', c, ...r });
        for (const [w, a] of this.all())
          if (a.name)
            try {
              w.send(cids.has(a.uid) ? JSON.stringify({ t: 'iv', k: 'fim', c, ...r, meu: cids.get(a.uid) }) : s);
            } catch (e) {}
      },
      Date.now(),
      c,
    );
    clearInterval(this.invT);
    this.invT = setInterval(() => {
      try {
        this.inv && this.inv.passo();
      } catch (e) {
        this.falha('invasao', e);
      }
    }, 500);
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensInvasao = {
  ivh({ a, m, t }) {
    if (!this.inv || !a.name || a.fan || !this.podeEvento(a) || a.map !== 'c:' + this.invC || !Array.isArray(m.L))
      return;
    this.ivc = this.ivc || new Map();
    const c = this.ivc.get(a.uid) || { t: 0, d: 0, v: 240, u: t };
    if (t - c.t > 1000) {
      c.t = t;
      c.d = 0;
    }
    /* rajada de 120 num segundo; sem parar, 45 por segundo */
    c.v = Math.min(240, c.v + ((t - c.u) / 1000) * 45);
    c.u = t;
    for (const [id, d] of m.L.slice(0, 26).filter(Array.isArray)) {
      const q = this.inv.M.get(+id);
      if (!q || Math.max(Math.abs(a.x - q.x), Math.abs(a.y - q.y)) > 24) continue; // monstro do outro lado da cidade
      const v = Math.max(0, Math.min(+d || 0, 25, 120 - c.d, c.v));
      c.d += v;
      c.v -= v;
      if (v) this.inv.golpe(a.uid, a.name, +id, v, t);
    }
    if (c.d) {
      this.ejMarca(a, t);
      this.ivp = this.ivp || new Map();
      if (!this.ivp.has(a.uid)) this.ivp.set(a.uid, a.cid || '');
    }
    this.ivc.set(a.uid, c);
  },
};
