/* Invasão da cidade: os monstros são os mesmos para todos. */
import { INVS, Invasao, invCidade, proxInvasao } from '../../../client/src/compartilhado/invasao-motor.js';

import { somaConta } from '../../comum/conta.js';
import { monStats } from '../../regras.js';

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
  /* v198: o servidor reiniciou no meio da invasão (atualização do jogo): ela recomeça quando o primeiro jogador volta. Antes sumia sem
     fim e sem prêmio, e os monstros ficavam parados na praça de quem estava lá */
  invVolta(t) {
    const q = this.invOn;
    if (!q || this.inv) return;
    this.invOn = null;
    if (t - q.t < 9 * 60e3) this.invIni(q.c, q.t);
    else this.ctx.storage.delete('invon');
  },
  invIni(cidade, desde) {
    this.invOn = null;
    const c = (this.invC = INVS[cidade] ? cidade : invCidade()),
      mapa = 'c:' + INVS[c].cidade,
      na = () => this.all().filter(([, a]) => a.map === mapa && a.name),
      alvos = () => na().filter(([, a]) => !a.fan); // monstro correndo atrás de quem ninguém vê entregava o ADM invisível
    this.ctx.storage.put('invon', { t: desde || Date.now(), c });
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
        this.ctx.storage.delete('invon');
        this.ivc = this.ivp = this.ivx = null;
        const luta = r.L.filter(q => q.d >= 1).map(q => q.id); // d = parte do dano, em %
        this.festaGrande(
          luta.map(u => [u, cids.get(u)]),
          'invasao',
        ).catch(() => {});
        this.tpDe(luta, 'invasao').catch(() => {});
        /* o ouro, as fichas e as poções do fim (ivFim, no jogo) entram na conta do servidor */
        for (const [, a] of this.all()) if (r.L.some(q => q.id === a.uid)) this.doa(a.uid, 2600 + (a.lvl || 1) * 60);
        const s = JSON.stringify({ t: 'iv', k: 'fim', c, ...r });
        for (const [w, a] of this.all())
          if (a.name)
            try {
              w.send(cids.has(a.uid) ? JSON.stringify({ t: 'iv', k: 'fim', c, ...r, meu: cids.get(a.uid) }) : s);
            } catch (e) {}
        this.faltam(luta.map(u => [u, cids.get(u)]))
          .then(async F => {
            for (const [u, cid, lvl] of F) {
              await this.guardaEv(u, { t: 'iv', k: 'fim', c, ...r, meu: cid, cid });
              if (!this.all().some(([, a]) => a.uid === u)) this.doa(u, 2600 + lvl * 60);
            }
          })
          .catch(e => this.falha('invasão: prêmio atrasado', e));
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
  ivh({ a, m, t, save }) {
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
    let xp = 0,
      novos = 0;
    for (const [id, d] of m.L.slice(0, 26).filter(Array.isArray)) {
      const q = this.inv.M.get(+id);
      if (!q || Math.max(Math.abs(a.x - q.x), Math.abs(a.y - q.y)) > 24) continue; // monstro do outro lado da cidade
      const v = Math.max(0, Math.min(+d || 0, 25, 120 - c.d, c.v));
      c.d += v;
      c.v -= v;
      if (!v) continue;
      this.inv.golpe(a.uid, a.name, +id, v, t);
      /* v187: a experiência deste monstro entra na conta do servidor na primeira vez que a pessoa acerta nele (é como o jogo paga) */
      const X = (this.ivx = this.ivx || new Map()),
        eu = X.get(a.uid) || new Set();
      if (eu.has(+id)) continue;
      eu.add(+id);
      novos++;
      X.set(a.uid, eu);
      xp += monStats(q.key, Math.max(1, a.lvl || 1), !!q.b).xp * (q.b ? 4 : 1) * 1.05;
    }
    if (c.d) {
      this.ejMarca(a, t);
      this.ivp = this.ivp || new Map();
      if (!this.ivp.has(a.uid)) this.ivp.set(a.uid, a.cid || '');
    }
    this.ivc.set(a.uid, c);
    if (xp > 0 && a.cid) {
      a.cl = somaConta(a.cl, [xp, 0, 0, 0, 0, novos]);
      save();
    }
  },
};
