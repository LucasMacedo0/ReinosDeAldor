/* Servos do chefe e monstros das salas: nascer, andar, bater e cair. */
import { dist, rnd } from '../../comum/numeros.js';

/* métodos de Partidas */
export const ChefeServos = {
  /* monstros e alvos */
  svLista(I) {
    return I.sv ? [...I.sv.values()].map(s => this.svPub(s)) : [];
  },
  svPub: s => [s.id, s.k, s.x, s.y, s.t, Math.round(100 * Math.max(0, s.hp / s.mhp)), s.nome || ''],
  chama(I, L) {
    const N = L.map(o => {
      const s = { id: ++I.svq, t: 'mob', alc: 1, mv: 520, at: 0, st: 0, ...o };
      s.mhp = s.hp = Math.max(0.1, o.hp) * I.R.u * (1 + 0.55 * (I.vv - 1));
      I.sv.set(s.id, s);
      return s;
    });
    this.allIn(I, { t: 'sv', L: N.map(s => this.svPub(s)) });
  },
  svMorre(I, s, p) {
    if (!I.sv.delete(s.id)) return;
    if (p) p.ab = (p.ab || 0) + 1;
    this.allIn(I, { t: 'so', id: s.id, por: p ? p.uid : 0 });
  },
  livre(I, x, y) {
    const r = I.rows && I.rows[y];
    return !!r && !'#~'.includes(r[x] || '#') && !(y >= 5 && y <= 8 && x >= 14 && x <= 23);
  },
  vaga(I, G = I.reg, longe = 5) {
    for (let i = 0; i < 60; i++) {
      const x = Math.floor(rnd(G.x0 + 1, G.x1)),
        y = Math.floor(rnd(G.y0 + 1, G.y1));
      if (this.livre(I, x, y) && (i > 40 || this.vivos(I).every(p => dist(p, x, y) >= longe))) return [x, y];
    }
    return [18, Math.round((G.y0 + G.y1) / 2)];
  },
  svTick(I, V, t) {
    const U = [];
    for (const s of I.sv.values()) {
      if (s.t === 'mob' && V.length) {
        const q = V.reduce((a, b) => (dist(b, s.x, s.y) < dist(a, s.x, s.y) ? b : a)),
          dx = q.x - s.x,
          dy = q.y - s.y,
          d = Math.max(Math.abs(dx), Math.abs(dy));
        if (d <= s.alc && t > s.at) {
          s.at = t + s.cd * (0.85 + Math.random() * 0.3);
          s.st = t + 650;
          this.ev(
            I,
            s.alc > 1 ? 'tiro' : 'bote',
            s.alc > 1 ? 950 : 620,
            { c: [[q.x, q.y]], r: s.alc > 1 ? 1.35 : 1.05, sv: s.id, f: s.f },
            t,
          );
        } else if (d > s.alc && t > s.st) {
          s.st = t + s.mv;
          const O = (
            Math.abs(dx) > Math.abs(dy)
              ? [
                  [Math.sign(dx), 0],
                  [0, Math.sign(dy) || 1],
                  [0, -(Math.sign(dy) || 1)],
                ]
              : [
                  [0, Math.sign(dy)],
                  [Math.sign(dx) || 1, 0],
                  [-(Math.sign(dx) || 1), 0],
                ]
          )
            .map(([a, b]) => [s.x + a, s.y + b])
            .filter(
              ([x, y]) => this.livre(I, x, y) && ![...I.sv.values()].some(z => z !== s && z.x === x && z.y === y),
            );
          if (O.length) {
            [s.x, s.y] = O[Math.random() < 0.88 ? 0 : O.length - 1];
            s.suja = 1;
          }
        }
      }
      if (s.suja) {
        s.suja = 0;
        U.push([s.id, s.x, s.y, Math.round((100 * s.hp) / s.mhp)]);
      }
    }
    if (U.length) this.allIn(I, { t: 'su', L: U });
  },
};
