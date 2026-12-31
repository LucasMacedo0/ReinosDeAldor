/* Batalha 5×5: times, torres, bandeiras, golpes e placar. */
import { dist } from '../../comum/numeros.js';

export const BT = {
  W: 96,
  H: 48,
  alvo: 1000,
  min: 10 * 60e3,
  base: [
    [6, 24],
    [89, 24],
  ],
  torres: [
    [27, 12],
    [48, 24],
    [68, 36],
  ],
};

/* métodos de Partidas */
export const Batalha = {
  batStart(r, t) {
    const I = this.cria(r, t, 'batalha');
    I.end = I.t0 + BT.min;
    I.pts = [0, 0];
    I.tor = BT.torres.map(() => ({ d: -1, p: 0 }));
    I.band = [{ st: 0 }, { st: 0 }];
    let i = 0;
    /* quem está no mesmo grupo fica junto; o resto completa os times */
    const pt = new Map(this.w.all().map(([, a]) => [a.uid, a.party || 'u' + a.uid])),
      G = Object.values([...I.P.keys()].reduce((o, u) => ((o[pt.get(u)] = o[pt.get(u)] || []).push(u), o), {})).sort(
        (a, b) => b.length - a.length,
      ),
      T2 = [[], []],
      half = Math.ceil(I.P.size / 2);
    if (I.tst) this.robos(I, T2);
    else
      for (const g of G)
        for (const u of g) {
          const k = T2[0].length <= T2[1].length ? 0 : 1,
            pref = T2[0].includes(g[0]) ? 0 : T2[1].includes(g[0]) ? 1 : k;
          T2[T2[pref].length < half ? pref : 1 - pref].push(u);
        }
    T2.forEach((L, k) =>
      L.forEach((u, j) => {
        const p = I.P.get(u),
          s = p.sn;
        Object.assign(p, {
          time: k,
          atk: Math.min(+s.atk || 1, 1500),
          def: Math.max(0, Math.min(+s.def || 0, 4000)),
          mhp: Math.max(1, Math.min(+s.mhp || 1000, 1e6)),
          kills: 0,
          caps: 0,
          tor: 0,
          sh: 0,
          x: BT.base[k][0],
          y: BT.base[k][1] - 4 + j * 2,
        });
        p.hp = p.mhp;
        p.cap = Math.round(p.atk * 16);
        p.prot = I.t0 + 3000;
      }),
    );
    const S = this.lista(I);
    for (const p of I.P.values())
      this.to(p.uid, {
        t: 'xi',
        tst: I.tst,
        k: 'batalha',
        id: I.id,
        em: 6000,
        min: BT.min,
        time: p.time,
        at: [p.x, p.y],
        S,
        am: I.am,
        base: BT.base,
        torres: BT.torres,
        alvo: BT.alvo,
      });
  },
  lista(I) {
    return [...I.P.values()].map(p => ({
      id: p.uid,
      name: p.name,
      cls: p.cls,
      time: p.time,
      mhp: p.mhp,
      def: p.def,
      atk: p.atk,
    }));
  },
  morre(I, uid, p, t) {
    p.dead = 1;
    p.deadT = t;
    p.hp = 0;
    p.mortes++;
    p.sh = 0;
    const k = I.P.get(p.ult);
    if (k && k !== p) {
      k.kills++;
      I.pts[k.time] += 10;
    }
    if (p.band) this.soltaBand(I, p);
    this.allIn(I, { t: 'xo', k: 'matou', id: uid, por: p.ult, em: this.espera(I, t) });
  },
  espera(I, t) {
    return 6 + Math.min(8, Math.floor((t - I.t0) / 90e3));
  },
  soltaBand(I, p) {
    const b = I.band[1 - p.time];
    p.band = 0;
    Object.assign(b, { st: 2, x: p.x, y: p.y, quem: 0, tt: Date.now() });
    this.allIn(I, { t: 'xo', k: 'caiuband', time: 1 - p.time });
    I.suja = 1;
  },
  batTick(I, t) {
    if (I.tst) this.robosTick(I, t);
    if (t < I.t0) return;
    const V = this.vivos(I);
    for (const p of I.P.values()) {
      if (p.dead && t - p.deadT > this.espera(I, t) * 1000) {
        p.dead = 0;
        p.hp = p.mhp;
        p.prot = t + 3000;
        this.leva(p, ...BT.base[p.time], t);
        this.allIn(I, { t: 'xo', k: 'nasceu', id: p.uid, at: BT.base[p.time] });
        p.suja = 1;
      }
      if (!p.dead && p.hp < p.mhp && t - (p.ut || 0) > 6000 && t - (p.rg || 0) > 1000) {
        p.rg = t;
        p.hp = Math.min(p.mhp, p.hp + p.mhp * (dist(p, ...BT.base[p.time]) < 6 ? 0.15 : 0.03));
        p.suja = 1;
      }
    }
    /* torres: fica com quem estiver em maior número perto dela */
    I.tor.forEach((o, i) => {
      const [x, y] = BT.torres[i],
        n = [0, 1].map(k => V.filter(p => p.time === k && dist(p, x, y + 1) <= 4.2).length),
        dif = n[0] - n[1];
      if (!dif) return;
      const alvo = dif > 0 ? 0 : 1,
        passo = ((Math.min(3, Math.abs(dif)) * 0.2) / 7) * (alvo ? 1 : -1),
        a = o.p;
      o.p = Math.max(-1, Math.min(1, o.p + passo));
      if (a !== o.p) I.suja = 1;
      const novo = o.p <= -1 ? 0 : o.p >= 1 ? 1 : (o.d === 0 && o.p > 0) || (o.d === 1 && o.p < 0) ? -1 : o.d;
      if (novo !== o.d) {
        o.d = novo;
        if (novo >= 0) {
          for (const p of V) if (p.time === novo && dist(p, x, y + 1) <= 4.2) p.tor++;
          I.pts[novo] += 15;
        }
        this.allIn(I, { t: 'xo', k: 'torre', i, d: novo });
      }
    });
    if (t - (I.pt || 0) >= 1000) {
      I.pt = t;
      for (const o of I.tor)
        if (o.d >= 0) {
          I.pts[o.d] += 1;
          I.suja = 1;
        }
    }
    /* bandeiras: pegue a do outro time e leve até a sua base (a sua precisa estar lá) */
    for (const k of [0, 1]) {
      const b = I.band[k],
        [hx, hy] = BT.base[k],
        bx = b.st === 2 ? b.x : hx,
        by = b.st === 2 ? b.y : hy;
      if (b.st !== 1) {
        const q = V.find(p => p.time !== k && dist(p, bx, by) <= 1.6);
        if (q) {
          Object.assign(b, { st: 1, quem: q.uid });
          q.band = 1;
          q.prot = 0;
          this.allIn(I, { t: 'xo', k: 'pegou', id: q.uid, time: k });
          I.suja = 1;
        } else if (b.st === 2 && (t - b.tt > 20000 || V.some(p => p.time === k && dist(p, bx, by) <= 1.6))) {
          b.st = 0;
          this.allIn(I, { t: 'xo', k: 'voltou', time: k });
          I.suja = 1;
        }
      } else {
        const q = I.P.get(b.quem);
        if (!q || q.dead) {
          b.st = 0;
          continue;
        }
        const [mx, my] = BT.base[q.time];
        if (dist(q, mx, my) <= 2 && I.band[q.time].st === 0) {
          b.st = 0;
          q.band = 0;
          q.caps++;
          I.pts[q.time] += 150;
          this.allIn(I, { t: 'xo', k: 'entregou', id: q.uid, time: k });
          I.suja = 1;
        }
      }
    }
    if (t - (I.ht || 0) >= 200) {
      I.ht = t;
      const L = [...I.P.values()].filter(p => p.suja);
      if (L.length)
        this.allIn(I, {
          t: 'bh',
          L: L.map(p => {
            const o = [
              p.uid,
              Math.max(0, Math.round(p.hp)),
              Math.round(p.sh),
              p.lento > t ? 1 : 0,
              (p.g || []).slice(-6),
            ];
            p.suja = 0;
            p.g = [];
            return o;
          }),
        });
    }
    if (t - (I.et || 0) >= (I.suja ? 400 : 2000)) {
      I.et = t;
      I.suja = 0;
      this.allIn(I, {
        t: 'xt',
        pts: I.pts,
        fim: I.end - t,
        tor: I.tor.map(o => [o.d, Math.round(o.p * 100)]),
        band: I.band.map(b => [b.st, b.quem || 0, b.x | 0, b.y | 0]),
      });
    }
    const n0 = [...I.P.values()].filter(p => !p.time).length,
      vazio = !n0 ? 1 : n0 === I.P.size ? 0 : -1;
    if (I.pts[0] >= BT.alvo || I.pts[1] >= BT.alvo || t > I.end || vazio >= 0)
      this.batEnd(I, vazio >= 0 ? vazio : I.pts[0] === I.pts[1] ? -1 : I.pts[0] > I.pts[1] ? 0 : 1, t);
  },
  batEnd(I, w, t) {
    if (I.over) return;
    I.over = t + 90e3;
    const fez = p => p.caps > 0 || p.tor > 0 || this.lutou(I, p, t);
    if (!I.am && w >= 0)
      this.w.placar(
        'batalha',
        [...I.P.values()].filter(fez).map(p => [p.cls, p.time === w]), // quem ficou parado não conta na tabela das classes
      );
    if (!I.am && !I.tst && w >= 0 && t - I.t0 > 60e3)
      for (const k of [0, 1])
        this.w.rankG(
          '5x5',
          [...I.P.values(), ...I.saiu]
            .filter(p => p.time === k && (k !== w || fez(p)))
            .map(p => ({ id: p.uid, name: p.name, cls: p.cls })),
          { win: k === w },
        );
    const L = [...I.P.values(), ...I.saiu].map(p => ({
      id: p.uid,
      name: p.name,
      cls: p.cls,
      time: p.time,
      dmg: Math.round(p.dmg),
      heal: Math.round(p.heal),
      kills: p.kills,
      mortes: p.mortes,
      caps: p.caps,
      tor: p.tor,
      fora: p.fora,
    }));
    for (const p of I.P.values()) {
      const premio = !I.am && t - I.t0 > 60e3 && fez(p);
      /* o prêmio entra na conta do servidor (batalhaPremio, no jogo): ouro mais as fichas, que valem 10 cada */
      if (premio && !I.tst && p.uid > 0) this.w.doa(p.uid, 3600 + (p.lvl || 1) * 95);
      this.entrega(p, {
        t: 'xf',
        tst: I.tst,
        k: 'batalha',
        w,
        win: w === p.time,
        emp: w < 0,
        pts: I.pts,
        tempo: t - I.t0,
        L,
        am: I.am,
        /* parado na base não ganha o prêmio */
        premio,
      });
    }
  },
};

/* mensagens que chegam do jogo ("this" é Partidas). Devolver true = já tratada */
export const mensagensBatalha = {
  xz({ p, t }) {
    if (!p.dead && t - (p.zt || 0) > 5300) {
      p.zt = t;
      p.inv = t + 620;
    }
    return true;
  },
  bk({ I, p, a, m, t }) {
    if (I.k !== 'batalha' || p.dead || I.over || t < I.t0) return true;
    const q = I.P.get(+m.to);
    if (!q || q.dead || q.time === p.time || q.prot > t || q.inv > t || dist(p, q.x, q.y) > 15) return true;
    if (t - (p.dt || 0) > 1000) {
      p.dt = t;
      p.da = 0;
    }
    if (++p.da > 30) return true;
    p.prot = 0; // a proteção de quem acabou de voltar é para fugir, não para bater sem levar
    const A = 1.5 * Math.max(1, p.atk);
    /* v158: a mesma reserva do PvP, com folga para golpes que pegam o time inteiro. Só o limite por golpe deixava passar 30
       golpes máximos por segundo */
    const L = (this.w.info.get(a.uid) || {}).lim,
      quis = Math.max(0, Math.min(+m.h || 0, p.cap));
    let vale = quis;
    if (L) {
      const k = 5 * 1.3;
      p.rv = Math.max(0, (p.rv || 0) - (L.ritmo * k * (t - (p.rvt || t))) / 1000);
      p.rvt = t;
      vale = Math.max(0, Math.min(quis, Math.max(L.reserva, L.golpe) * k - p.rv));
      p.rv += vale;
    }
    let h = (vale * A) / (A + q.def);
    if (q.sh > 0) {
      const s = Math.min(q.sh, h * 0.5); // o escudo segura metade do golpe
      q.sh -= s;
      h -= s;
    }
    if (h > 0) this.agiu(p, t);
    q.hp -= h;
    p.dmg += h;
    q.tank += h;
    q.ult = a.uid;
    q.ut = t;
    q.suja = 1;
    (q.g = q.g || []).push([a.uid, Math.round(h)]);
    if (m.slow) q.lento = t + 1800;
    if (q.hp <= 0) this.morre(I, +m.to, q, t);
    return true;
  },
  bl({ I, p, m, t }) {
    if (I.k !== 'batalha' || p.dead || I.over || t < I.t0) return true;
    if (m.pot) {
      if (t - (p.pt || 0) < 3500 || (p.pn = p.pn || 0) >= 10) return true;
      p.pt = t;
      p.pn++;
    }
    const cb = Math.min(0.9, (p.cb ?? 0.9) + ((t - (p.rt || t)) / 1000) * 0.06);
    p.rt = t; // cura: guarda até 90% da vida e junta 6% por segundo; poção é contada à parte
    const v = m.pot ? p.mhp * 0.35 : Math.max(0, Math.min(+m.v || 0, p.mhp * cb));
    p.cb = m.pot ? cb : cb - v / p.mhp;
    if (p.hp < p.mhp && v > 0) this.agiu(p, t);
    p.heal += Math.min(v, p.mhp - p.hp);
    p.hp = Math.min(p.mhp, p.hp + v);
    p.suja = 1;
    if (p.cls === 'sacerdotisa' && !m.pot && v > p.mhp * 0.005)
      for (const q of I.P.values())
        if (q !== p && q.time === p.time && !q.dead && !q.off && q.hp < q.mhp && dist(q, p.x, p.y) <= 9) {
          const h = Math.min(q.mhp - q.hp, (v / p.mhp / 3) * q.mhp);
          q.hp += h;
          p.heal += h;
          this.agiu(p, t);
          q.suja = 1;
        }
    return true;
  },
  bs({ I, p, m, t }) {
    if (I.k === 'batalha' && !p.dead && !I.over && t >= I.t0 && t - (p.st || 0) > 6000) {
      p.st = t;
      p.sh = Math.max(0, Math.min(+m.v || 0, p.mhp * 0.45));
    }
    return true;
  },
};
