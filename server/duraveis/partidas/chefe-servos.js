/* Servos do chefe e monstros das salas: nascer, andar, bater e cair. */
import { dist, rnd } from '../../comum/numeros.js';
import { PULOS } from '../../regras.js';

const VIZ = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/* os vizinhos de um quadro, contando os saltos da Lua Partida */
function vizinhos(I, x, y) {
  const L = VIZ.map(([a, b]) => [x + a, y + b]);
  for (const [a, b, c, d] of (I.Q && PULOS[I.Q.id]) || []) {
    if (a === x && b === y) L.push([c, d]);
    if (c === x && d === y) L.push([a, b]);
  }
  return L;
}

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
    this.allIn(I, { t: 'xk', L: N.map(s => this.svPub(s)) });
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
    /* nada em 60 tentativas: o primeiro quadro livre da sala, a partir do meio. O meio exato pode ser um buraco */
    const mx = 18,
      my = Math.round((G.y0 + G.y1) / 2),
      L = [];
    for (let y = G.y0; y <= G.y1; y++) for (let x = G.x0; x <= G.x1; x++) if (this.livre(I, x, y)) L.push([x, y]);
    return L.sort((a, b) => dist({ x: mx, y: my }, ...a) - dist({ x: mx, y: my }, ...b))[0] || [mx, my];
  },
  /* o tiro tem caminho livre? Água e buraco não seguram tiro, parede segura */
  mira(I, a, b) {
    const n = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    for (let i = 1; i < n; i++)
      if ((I.rows[Math.round(a.y + ((b.y - a.y) * i) / n)] || '')[Math.round(a.x + ((b.x - a.x) * i) / n)] === '#')
        return false;
    return true;
  },
  /* quantos passos faltam de cada quadro até a pessoa, dando a volta em coluna, buraco e água. Antes o monstro só andava reto e
     ficava preso atrás da primeira parede. Refaz só quando a pessoa muda de quadro */
  rota(I, p) {
    const R = (I.rota = I.rota || new Map()),
      k = p.x + ',' + p.y,
      v = R.get(p.uid);
    if (v && v.k === k) return v.D;
    const D = new Map([[p.x + p.y * 64, 0]]),
      F = [[p.x, p.y, 0]];
    for (const [x, y, d] of F) {
      if (d > 45) break;
      for (const [a, b] of vizinhos(I, x, y)) {
        const c = a + b * 64;
        if (!D.has(c) && this.livre(I, a, b)) {
          D.set(c, d + 1);
          F.push([a, b, d + 1]);
        }
      }
    }
    R.set(p.uid, { k, D });
    return D;
  },
  svTick(I, V, t) {
    const U = [];
    for (const s of I.sv.values()) {
      if (s.t === 'mob' && V.length) {
        const q = V.reduce((a, b) => (dist(b, s.x, s.y) < dist(a, s.x, s.y) ? b : a)),
          dx = q.x - s.x,
          dy = q.y - s.y,
          d = Math.max(Math.abs(dx), Math.abs(dy)),
          ve = d <= s.alc && (s.alc < 2 || this.mira(I, s, q)); // quem atira de longe acertava através da parede
        if (ve && t > s.at) {
          s.at = t + s.cd * (0.85 + Math.random() * 0.3);
          s.st = t + 650;
          this.ev(
            I,
            s.alc > 1 ? 'tiro' : 'bote',
            s.alc > 1 ? 950 : 620,
            { c: [[q.x, q.y]], r: s.alc > 1 ? 1.35 : 1.05, sv: s.id, f: s.f },
            t,
          );
        } else if (!ve && t > s.st) {
          s.st = t + s.mv;
          const D = this.rota(I, q),
            aqui = D.get(s.x + s.y * 64) ?? 99,
            O = vizinhos(I, s.x, s.y)
              .map(([a, b]) => [a, b, D.get(a + b * 64) ?? 99])
              .filter(
                ([x, y, n]) =>
                  n <= aqui && this.livre(I, x, y) && ![...I.sv.values()].some(z => z !== s && z.x === x && z.y === y),
              )
              .sort((a, b) => a[2] - b[2] || Math.random() - 0.5);
          if (O.length) {
            [s.x, s.y] = O[0];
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
