/* Teste do ADM: sala que só ADM abre e entra. Começa com qualquer número, não dá prêmio e não avisa ninguém.
   Raide: vida e golpe divididos na proporção de quem entrou. Batalha: robôs completam o 5×5. */
import { dist, pick, rnd } from '../../comum/numeros.js';
import { BT } from './batalha.js';

/* caminhos dos robôs: as mesmas estradas desenhadas em client/src/rede/partidas.js (mapaBatalha), que nunca têm obstáculo */
const BCLS = ['guerreiro', 'mago', 'arqueira', 'sacerdotisa', 'guardiao', 'necromante', 'monge', 'invocador'];

const NOS = {
  A: BT.base[0],
  B: BT.base[1],
  1: BT.torres[0],
  2: BT.torres[1],
  3: BT.torres[2],
  s: [27, 38],
  n: [68, 9],
};

const VIAS = ['A1', '12', '23', '3B', 'As', 's2', '2n', 'nB', 'A2', '2B'];

function trecho(v) {
  const a = NOS[v[0]],
    b = NOS[v[1]],
    n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2),
    L = [];
  let u = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = Math.round(a[0] + (b[0] - a[0]) * t);
    let y = Math.round(a[1] + (b[1] - a[1]) * t + Math.sin(t * 6.28) * 1.4);
    for (const [tx, ty] of BT.torres) if (Math.abs(x - tx) <= 1 && (y === ty || y === ty - 1)) y = ty + 1;
    for (const [bx, by] of BT.base) if (Math.abs(x - bx) <= 1 && y === by - 1) y = by;
    const k = x + ',' + y;
    if (k !== u) {
      u = k;
      L.push([x, y]);
    }
  }
  return L;
}

function rota(a, b) {
  // menor número de estradas, com sorteio na ordem para variar
  const F = [[a]],
    V = new Set([a]);
  while (F.length) {
    const c = F.shift(),
      q = c[c.length - 1];
    if (q === b) {
      const L = [];
      for (let i = 1; i < c.length; i++) {
        const d = VIAS.includes(c[i - 1] + c[i]);
        const s = trecho(d ? c[i - 1] + c[i] : c[i] + c[i - 1]);
        L.push(...(d ? s : s.reverse()));
      }
      return L;
    }
    for (const v of VIAS.slice().sort(() => Math.random() - 0.5)) {
      const o = v[0] === q ? v[1] : v[1] === q ? v[0] : '';
      if (o && !V.has(o)) {
        V.add(o);
        F.push([...c, o]);
      }
    }
  }
  return [];
}

/* métodos de Partidas */
export const TesteAdm = {
  async admTeste(I, m, t) {
    if (m.k === 'fim')
      return I.k === 'quest'
        ? this.questEnd(I, t)
        : I.k === 'raide'
          ? this.raideEnd(I, !!m.v, t)
          : this.batEnd(I, m.v ? 0 : 1, t);
    if (I.k === 'batalha' || t < I.t0) return;
    if (m.k === 'etapa' && I.Q) {
      for (const s of [...I.sv.values()]) this.svMorre(I, s);
      I.ev = [];
      I.q = null;
      I.et = Math.max(0, Math.min(2, m.v | 0));
      I.comeca = t + 500;
      I.ob = '';
      this.allIn(I, { t: 'xo', k: 'porta', n: I.et });
      return;
    }
    I.suja = 1;
    if (m.k === 'imune') {
      I.imune = I.imune ? 0 : 1;
      this.allIn(I, { t: 'xo', k: 'imune', v: I.imune });
    }
    const limpa = () => {
      I.ev = [];
      I.cura = null;
      I.tonto = 0;
      I.escudo = 0;
      for (const s of [...I.sv.values()]) this.svMorre(I, s);
      this.allIn(I, { t: 'xo', k: 'limpa' });
    };
    if (m.k === 'atk' && I.B.g.flat().includes(m.v)) {
      this.golpe(I, m.v, this.vivos(I), t, 4);
      I.next = t + 3500;
    }
    if (m.k === 'fase' && [1, 2, 3, 4].includes(m.v)) {
      limpa();
      if (I.B.fases === 3) {
        I.hp = I.mhp * [0, 1, 0.66, 0.33, 0.1][m.v];
        I.ph = Math.min(3, m.v);
      } else {
        I.hp = I.mhp * [0, 1, 0.74, 0.49, 0.24][m.v];
        I.ph = m.v === 1 ? 1 : m.v - 1;
      }
      if (I.R0) I.rev = I.R0.rev;
    }
    if (m.k === 'golpe' && ['selos', 'juntos', 'cura', 'servos', 'abrigo'].includes(m.v)) {
      limpa();
      I.fz = m.v;
    }
  },
  robos(I, T2) {
    const R = [...I.P.keys()],
      md = k => R.reduce((s, u) => s + (+I.P.get(u).sn[k] || 0), 0) / R.length;
    R.forEach((u, i) => T2[i < 5 ? 0 : 1].push(u));
    const sn = { atk: md('atk') || 400, def: md('def') || 400, mhp: (md('mhp') || 20000) * 0.85 };
    let n = 0;
    for (const L of T2)
      while (L.length < 5) {
        const u = -++n;
        I.P.set(u, {
          uid: u,
          bot: 1,
          name: 'Robô ' + n,
          cls: BCLS[(n - 1) % 8],
          lvl: 100,
          hp: 1,
          dmg: 0,
          heal: 0,
          tank: 0,
          mortes: 0,
          ab: 0,
          x: 0,
          y: 0,
          dead: 0,
          sn,
          cam: [],
        });
        L.push(u);
      }
  },
  robosTick(I, t) {
    const cheio = t - (I.bp || 0) > 3000;
    if (cheio) I.bp = t;
    for (const p of I.P.values()) {
      if (!p.bot) continue;
      const pos = cheio || p.novo;
      p.novo = 0;
      let andou = 0;
      if (p.dead) {
        p.cam = [];
        p.no = null;
        continue;
      }
      if (t >= I.t0) {
        const E = [...I.P.values()]
            .filter(q => q.time !== p.time && !q.dead && !q.off && q.prot < t)
            .sort((a, b) => dist(a, p.x, p.y) - dist(b, p.x, p.y))[0],
          d = E ? dist(E, p.x, p.y) : 99,
          casa = p.time ? 'B' : 'A';
        if (E && d < 6 && t > (p.ba || 0)) {
          p.ba = t + rnd(1100, 1700);
          const h = E.mhp * rnd(0.025, 0.05);
          E.hp -= h;
          p.dmg += h;
          E.ult = p.uid;
          E.ut = t;
          E.suja = 1;
          (E.g = E.g || []).push([p.uid, Math.round(h)]);
          this.allIn(I, { t: 'act', id: p.uid, s: '0', x: p.x, y: p.y, d: 0, ts: [[E.x, E.y]] });
          if (E.hp <= 0) this.morre(I, E.uid, E, t);
        }
        if (p.no == null) p.no = casa;
        if (p.band && p.ir !== casa && !p.cam.length) p.cam = rota(p.no, (p.ir = casa));
        if (!p.cam.length && t > (p.fica || 0) && !p.band) {
          const i = ['1', '2', '3'].indexOf(p.no);
          if (i >= 0 && I.tor[i].d !== p.time && t < (p.max || 0))
            p.fica = t + 1000; // segura a torre até conquistar
          else {
            const L = ['1', '2', '3'].filter((q, j) => q !== p.no && I.tor[j].d !== p.time),
              al = Math.random() < 0.25 || !L.length ? (p.time ? 'A' : 'B') : pick(L);
            p.cam = al === p.no ? rota(p.no, casa) : rota(p.no, al);
            p.ir = al === p.no ? casa : al;
          }
        }
        if (p.cam.length && (d > 4.5 || p.band)) {
          const [x, y] = p.cam.shift();
          p.dir = Math.abs(x - p.x) >= Math.abs(y - p.y) ? (x > p.x ? 3 : 2) : y > p.y ? 0 : 1;
          p.x = x;
          p.y = y;
          andou = 1;
          if (!p.cam.length) {
            p.no = p.ir;
            p.fica = t + 1500;
            p.max = t + 14000;
            p.ir = '';
          }
        }
      }
      if (pos)
        this.allIn(I, {
          t: 'pos',
          p: {
            id: p.uid,
            name: p.name,
            cls: p.cls,
            lvl: p.lvl,
            look: {},
            cos: {},
            map: I.id,
            x: p.x,
            y: p.y,
            dir: p.dir || 0,
          },
        });
      else if (andou) this.allIn(I, { t: 'mv', id: p.uid, x: p.x, y: p.y, d: p.dir });
    }
  },
};
