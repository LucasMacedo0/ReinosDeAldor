/* Placar e números: visitas, pico de gente, vitórias por classe e ranks de grupo. */
import { diaBR } from '../../comum/numeros.js';
import { clip } from '../../comum/texto.js';
import { rankGrupo } from '../../servicos/ranks.js';

/* métodos do World */
export const Placar = {
  /* números para o painel do ADM: uma visita por conta e por dia, e o pico de gente online */
  visita(a) {
    const d = diaBR();
    this.vis = this.vis && this.vis.d === d ? this.vis : { d, s: new Set(), p: 0 };
    const L = [],
      n = this.all().length;
    if (!this.vis.s.has(a.uid)) {
      this.vis.s.add(a.uid);
      L.push(this.env.DB.prepare('INSERT OR IGNORE INTO visitas (user_id, dia) VALUES (?, ?)').bind(a.uid, d));
    }
    if (n > this.vis.p) {
      this.vis.p = n;
      L.push(
        this.env.DB.prepare(
          'INSERT INTO picos (dia, n) VALUES (?, ?) ON CONFLICT(dia) DO UPDATE SET n = MAX(n, excluded.n)',
        ).bind(d, n),
      );
    }
    if (L.length) this.env.DB.batch(L).catch(() => {});
  },
  rankG(tipo, mem, o) {
    /* v158: o mesmo time só sobe no rank do 5×5 dez vezes por dia, como já era no PvP: dois times combinados subiam sem parar */
    if (tipo === '5x5' && o.win) {
      const k =
          diaBR() +
          ':' +
          mem
            .map(m => m.id)
            .sort()
            .join(),
        M = (this.rgd = this.rgd || new Map());
      M.set(k, (M.get(k) || 0) + 1);
      if (M.size > 300) M.delete(M.keys().next().value);
      if (M.get(k) > 10) return;
    }
    const S = rankGrupo(this.env, tipo, mem, o);
    if (S.length) this.env.DB.batch(S).catch(e => this.falha('rank', e));
  },
  placar(tipo, L) {
    const S = L.filter(q => q[0]).map(([c, v]) =>
      this.env.DB.prepare(
        'INSERT INTO placar (cls, tipo, v, d) VALUES (?, ?, ?, ?) ON CONFLICT(cls, tipo) DO UPDATE SET v = v + excluded.v, d = d + excluded.d',
      ).bind(clip(c, 16), tipo, v ? 1 : 0, v ? 0 : 1),
    );
    if (S.length) this.env.DB.batch(S).catch(() => {});
  },
};
