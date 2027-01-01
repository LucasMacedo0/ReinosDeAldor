/* CHEFES GIGANTES: raide (5 e 10) e quests do Santuário. Tudo que decide a luta fica no servidor:
   vida e nível do chefe, golpes, vida de cada herói, monstros das salas, esquiva, quedas e prêmio.
   O dano do jogador chega em "vezes o ataque" e vira a força de verdade dele (ficha do banco), contra a régua do nível do chefe. */
import { CHEFES, GEMS, RAIDES, RD_MIT, chefeMapa, pesoGolpe, refNv } from '../../regras.js';
import { dist, pick, semana } from '../../comum/numeros.js';
import { tabela } from '../../comum/tabela.js';
import { vGema } from '../../servicos/conferencia/valor.js';
import { BX, BY, NOPAPO, R_MIN, SELOS } from './arena.js';

/* mensagens que chegam do jogo ("this" é Partidas). Devolver true = já tratada */
const mensagensChefe = {
  xz({ p, t }) {
    if (!p.dead && t - (p.zt || 0) > 5300) {
      p.zt = t;
      p.inv = t + 620;
    }
    return true;
  },
  async xd({ I, p, a, m, t }) {
    if (p.dead || I.over || t < I.t0) return true;
    if (t - (p.dt || 0) > 1000) {
      p.dt = t;
      p.da = 0;
    }
    const U = p.teto / 7;
    p.mb = Math.min(24 * U, (p.mb ?? 24 * U) + ((t - (p.mt0 || t)) / 1000) * 3.5 * U);
    p.mt0 = t;
    const S = m.s && typeof m.s === 'object' ? Object.entries(m.s).slice(0, 24) : [];
    const lim = x => {
      const d = Math.max(0, Math.min(+x || 0, p.teto - p.da, p.mb));
      p.da += d;
      p.mb -= d;
      return d * p.q;
    };
    /* monstros e alvos têm conta própria, três vezes maior: golpe em área pega vários ao mesmo tempo. E o que passa do limite sai um
       pouco de cada um. Antes era por ordem de chegada: com a sala cheia, os monstros comiam o dano todo e o alvo nunca caía */
    if (S.length) {
      if (t - (p.dts || 0) > 1000) {
        p.dts = t;
        p.das = 0;
      }
      p.mbs = Math.min(48 * U, (p.mbs ?? 48 * U) + ((t - (p.mts || t)) / 1000) * 10.5 * U);
      p.mts = t;
      const L = S.map(([id, x]) => [I.sv.get(+id), Math.max(0, +x || 0)]).filter(
          ([s, x]) => s && x && dist(p, s.x, s.y) <= 13,
        ),
        soma = L.reduce((a, [, x]) => a + x, 0),
        pode = Math.max(0, Math.min(soma, p.teto * 3 - p.das, p.mbs)),
        k = soma ? pode / soma : 0;
      p.das += pode;
      p.mbs -= pode;
      for (const [s, x] of L) {
        /* um só não recebe mais do que o limite de sempre */
        const d = Math.min(x * k, p.teto) * p.q;
        if (d) this.agiu(p, t);
        s.hp -= d;
        s.suja = 1;
        p.dmg += d * 0.3;
        s.q = p.uid;
        if (s.hp <= 0) this.svMorre(I, s, p);
      }
    }
    if (!m.d || !I.luta || t < I.luta) return true;
    let d = lim(m.d);
    /* na quest, só de dentro da sala do chefe: do corredor ele não alcança ninguém, e dava para vencer sem correr risco */
    if (!d || dist(p, BX, BY) > 24 || (I.Q && p.y >= 33)) return true;
    this.agiu(p, t);
    if (I.tonto > t) d *= 1.5;
    if (I.escudo) d *= 0.15;
    if (I.cura) {
      I.cura.d += d;
      I.cura.q.add(a.uid);
      d *= 0.25;
    }
    p.dmg += d;
    I.hp -= d;
    I.suja = 1;
    if (I.hp <= 0) await (I.Q ? this.questEnd(I, t) : this.raideEnd(I, true, t));
    return true;
  },
  xh({ I, p, m, t }) {
    // o jogo de cada um avisa a vida, mas ela só pode subir no ritmo de uma cura possível
    if (p.dead) return true;
    p.bg = Math.min(1.2, p.bg + Math.min(5, (t - (p.bt || t)) / 1000) * (p.cls === 'sacerdotisa' ? 0.3 : 0.18));
    p.bt = t;
    if (m.dead) {
      this.cai(I, p, t);
      return true;
    }
    const h = Math.max(0, Math.min(1, +m.hp || 0));
    if (h > p.hp) {
      const g = Math.min(h - p.hp, p.bg);
      p.bg -= g;
      p.hp += g;
    } else p.hp = h;
    if (p.hp > 0) p.mt = 0;
    I.suja = 1;
    return true;
  },
  xr({ I, p, a, m, t }) {
    /* v156: só a Sacerdotisa cura os outros. Qualquer classe conseguia mandar esta mensagem e deixar o grupo sem cair */
    if (p.dead || p.cls !== 'sacerdotisa') return true;
    if (t - (p.rt || 0) > 1000) {
      p.rt = t;
      p.ra = 0;
    }
    const v = Math.max(0, Math.min(+m.v || 0, 0.4, 0.7 - p.ra));
    p.ra += v;
    if (!v) return true;
    this.agiu(p, t);
    for (const [u, q] of I.P)
      if (u !== a.uid && !q.dead && dist(q, p.x, p.y) <= 9) {
        p.heal += Math.max(0, Math.min(v, 1 - q.hp));
        q.hp = Math.min(1, q.hp + v);
        if (q.hp > 0) q.mt = 0;
        this.to(u, { t: 'xo', k: 'cura', v, de: a.uid });
      }
    p.heal += v * 0.5;
    return true;
  },
};

const DO_CHEFE = tabela(mensagensChefe);

/* métodos de Partidas */
export const Chefe = {
  R_MIN,
  SELOS,
  /* prepara a luta: nível único do chefe, força de cada um e vida */
  arma(I, B, nv, n) {
    I.B = B;
    I.nv = nv;
    I.R = refNv(nv);
    I.C = { dano: B.d };
    I.ev = [];
    I.sv = new Map();
    I.svq = 0;
    I.sq = 0;
    I.ph = 1;
    I.tonto = 0;
    I.cura = null;
    I.tm = {};
    I.ultk = '';
    for (const p of I.P.values()) this.pesa(I, p);
    I.nj = Math.max(1, n);
  },
  pesa(I, p) {
    const f = p.f || refNv(p.lvl);
    p.q = Math.max(1, f.ref) / I.R.ref;
    p.k = pesoGolpe(I.R, f);
    p.teto = 7 * refNv(p.lvl).u;
    p.bg = 1.2;
    p.bt = 0;
    p.fraco = p.lvl < I.nv * 0.5 ? 1 : 0;
  },
  async raideStart(r, t) {
    const C = RAIDES[r.n],
      B = CHEFES[C.chefe],
      F = await this.fichas(r.mem),
      I = this.cria(r, t, 'raide');
    for (const p of I.P.values()) {
      p.f = F.get(p.uid);
      p.cid = (this.sock(p.uid) || [0, {}])[1].cid; // a vitória é deste personagem, mesmo se ele cair no fim
    }
    this.arma(I, B, r.nv, r.tst ? I.P.size : r.n);
    I.R0 = C;
    I.mhp = I.hp = this.teste && +this.w.env.TESTE_HP ? +this.w.env.TESTE_HP : I.nj * I.R.u * C.seg;
    I.jun = C.juntos * (r.tst ? I.nj / r.n : 1);
    I.rev = C.rev;
    I.end = I.t0 + R_MIN;
    I.reg = { x0: 2, y0: 9, x1: 36, y1: 31 };
    I.rows = chefeMapa(0);
    this.acorda(I, I.t0);
    let i = 0;
    const M = {};
    for (const p of I.P.values()) {
      p.x = 14 + (i % 5) * 2;
      p.y = 26 + ((i / 5) | 0) * 2;
      M[p.uid] = [p.x, p.y];
      i++;
    }
    for (const u of I.P.keys()) this.to(u, { ...this.entrada(I, t), at: M[u] });
  },
  entrada(I, t) {
    return {
      t: 'xi',
      tst: I.tst,
      k: I.k,
      id: I.id,
      n: I.n,
      em: Math.max(0, I.t0 - t),
      min: I.end ? I.end - Math.max(t, I.t0) : 0,
      mhp: I.mhp,
      rev: I.rev,
      nv: I.nv,
      ch: I.Q ? I.Q.id : RAIDES[I.n].chefe,
      selos: SELOS,
      et: I.et,
      P: this.time(I),
      sv: this.svLista(I),
      sala: I.Q && I.q ? this.salaAgora(I) : undefined,
    };
  },
  time(I) {
    return [...I.P.values()].map(p => ({ id: p.uid, name: p.name, cls: p.cls, lvl: p.lvl, time: p.time }));
  },
  async fichas(L) {
    const M = new Map();
    await Promise.all(
      L.map(async u => {
        const s = this.sock(u);
        if (s) {
          const f = await this.w.fichaDe(s[1]);
          if (f) M.set(u, { ref: f.ref, mhp: f.mhp, def: f.def });
        }
      }),
    );
    return M;
  },
  acorda(I, t) {
    I.next = t + 2500;
    I.auto = t + 3000;
    I.tm = {};
    for (const k in I.B.m) I.tm[k] = 0;
    I.luta = t;
  },
  ev(I, k, dur, o, t) {
    const e = { id: ++I.sq, k, at: t + dur, dur, ...o };
    I.ev.push(e);
    this.allIn(I, { t: 'xe', e: { ...e, at: undefined, pg: undefined } });
    return e;
  },
  vivos(I) {
    return [...I.P.values()].filter(p => !p.dead && !p.off);
  },
  /* golpe em quem foi pego. L = [[jogador, parte da vida de um herói do nível do chefe]] */
  fere(I, L, tipo) {
    if (I.imune) return;
    const t = Date.now(),
      livre = !NOPAPO.includes(tipo);
    for (const [p, pct] of L) {
      if (livre && p.inv > t) {
        this.to(p.uid, { t: 'xo', k: 'esquivou' });
        p.esq = (p.esq || 0) + 1;
        continue;
      }
      let v = pct * I.C.dano * (livre ? p.k : Math.min(1.4, Math.max(0.25, p.k)));
      v = Math.min(v, 5);
      p.tank += v * 100;
      const s = v * (RD_MIT[p.cls] || 1);
      p.hp -= s;
      if (p.hp <= 0 && !p.mt) p.mt = t;
      this.to(p.uid, { t: 'xo', k: 'dano', v, tipo });
    }
    I.suja = 1;
  },
  cai(I, p, t, avisa) {
    if (p.dead) return;
    p.dead = 1;
    p.hp = 0;
    p.mt = 0;
    p.deadT = t;
    p.mortes++;
    p.lev = 0;
    I.suja = 1;
    if (avisa) this.to(p.uid, { t: 'xo', k: 'morre' });
    this.allIn(I, { t: 'xo', k: 'caiu', id: p.uid });
  },
  /* mensagens da luta */
  async chefeMsg(I, p, a, m, t) {
    const trata = DO_CHEFE.get(m.t);
    if (trata) return trata.call(this, { I, p, a, m, t });
    return false;
  },
  /* resolve o que chegou na hora (120 ms de folga para a posição chegar) */
  eventos(I, V, t) {
    for (const e of I.ev) {
      if (!e.ok && t >= e.at + (e.viva ? 0 : 120)) {
        e.ok = 1;
        if (!e.viva) this.resolve(I, e, V, t);
      }
      if (e.ok && e.viva && t < e.at + e.viva) this.vivoTick(I, e, V, t);
    }
    I.ev = I.ev.filter(e => !e.ok || (e.viva && t < e.at + e.viva));
  },
  raideTick(I, t) {
    if (t < I.t0) return;
    for (const p of I.P.values()) if (p.mt && t - p.mt > 1500 && !p.dead) p.hp <= 0 ? this.cai(I, p, t, 1) : (p.mt = 0);
    /* quedas: volta em 10 s enquanto houver revividas. Amigo com menos da metade do nível do chefe volta sem gastar */
    for (const p of I.P.values())
      if (p.dead && t - p.deadT > 1e4 && (I.rev > 0 || p.fraco)) {
        if (!p.fraco) I.rev--;
        p.dead = 0;
        p.hp = 0.6;
        p.bg = 0.6;
        p.inv = t + 2000;
        this.allIn(I, { t: 'xo', k: 'volta', id: p.uid, rev: I.rev });
        I.suja = 1;
      }
    const V = this.vivos(I);
    if (!V.some(p => !p.fraco) && !(I.rev > 0 && [...I.P.values()].some(p => p.dead && !p.fraco))) {
      I.vazio = I.vazio || t;
      if (t - I.vazio > 1500 && (!V.length || t - I.vazio > 20e3)) return void this.raideEnd(I, false, t);
    } else I.vazio = 0;
    this.eventos(I, V, t);
    if (I.tonto <= t && t > I.end && t - (I.fur || 0) > 2500) {
      if (!I.fur) this.allIn(I, { t: 'xo', k: 'furia' });
      I.fur = t;
      this.fere(
        I,
        V.map(p => [p, 0.5]),
        'furia',
      );
    }
    I.vv = I.nj;
    this.svTick(I, V, t);
    this.chefeTick(I, V, t);
    this.estado(I, t);
  },
  estado(I, t) {
    if (t - (I.et_ || 0) < (I.suja ? 400 : 2000)) return;
    I.et_ = t;
    I.suja = 0;
    this.allIn(I, {
      t: 'xt',
      hp: Math.max(0, Math.round((I.hp / I.mhp) * 1e5) / 1e5),
      ph: I.ph,
      rev: I.rev,
      fim: I.end ? I.end - t : 0,
      et: I.et,
      ob: I.ob,
      cura: I.cura ? [Math.min(1, I.cura.d / I.cura.need), I.cura.q.size, I.cura.gente] : 0,
      esc: I.escudo ? Math.max(0, I.escudo - t) : 0,
      tonto: Math.max(0, I.tonto - t),
      P: [...I.P.values()].map(p => [
        p.uid,
        Math.round(Math.max(0, p.hp) * 100),
        p.dead ? (I.Q ? 0 : Math.max(0, 10 - Math.floor((t - p.deadT) / 1000))) : -1,
        p.lev ? Math.round(p.lev / 40) : 0,
      ]),
    });
  },
  async raideEnd(I, win, t) {
    if (I.over) return;
    I.over = t + 90e3;
    const G = [...I.P.values()],
      s = semana(t),
      fez = p => this.lutou(I, p, t) || I.tst;
    if (!I.tst)
      this.w.placar(
        'raide',
        G.filter(fez).map(p => [p.cls, win]), // quem ficou parado não conta na tabela das classes
      );
    if (win && !I.tst)
      this.w.rankG(
        'raide',
        G.filter(fez).map(p => ({ id: p.uid, name: p.name, cls: p.cls })),
        { n: I.n, tempo: t - I.t0, nv: I.nv },
      );
    const L = [...G, ...I.saiu].map(p => ({
      id: p.uid,
      name: p.name,
      cls: p.cls,
      dmg: Math.round(p.dmg),
      heal: Math.round(p.heal * 100),
      tank: Math.round(p.tank),
      mortes: p.mortes,
      esq: p.esq || 0,
      fora: p.fora,
    }));
    for (const p of G) {
      let pr = 0,
        gm;
      const nv = Math.min(p.lvl, I.nv);
      if (win && !I.tst) {
        const v = (await this.w.ctx.storage.get('rw' + p.uid)) || {};
        if (v[I.n] !== s && fez(p)) {
          v[I.n] = s;
          await this.w.ctx.storage.put('rw' + p.uid, v);
          pr = 1;
          /* as gemas grandes já saem daqui: pedidas uma a uma, esbarravam no limite por dia e viravam pequenas */
          gm = Array.from({ length: I.n === 10 ? 5 : 3 }, () => pick(GEMS).id + '_3');
        }
        if (fez(p)) {
          await this.w.rdMarca(p.uid, p.cid, I.n === 10 ? 10 : 5, pr);
          this.w.doa(
            p.uid,
            3000 + nv * 200 + (pr ? 6e4 + nv * 500 + gm.length * vGema(3, (p.lvl || 1) * 1.1 + 10) : 0),
          );
        }
      }
      this.entrega(p, {
        t: 'xf',
        k: 'raide',
        n: I.n,
        win,
        nv,
        ch: RAIDES[I.n].chefe,
        tst: I.tst,
        tempo: t - I.t0,
        hp: Math.max(0, I.hp / I.mhp),
        L,
        premio: pr,
        gm,
      });
    }
    if (win && !I.tst)
      for (const [ws, b] of this.w.all())
        if (!I.P.has(b.uid))
          this.w.send(ws, {
            t: 'note',
            text: `${I.B.n} (nível ${I.nv.toLocaleString('pt-BR')}) caiu na raide ${RAIDES[I.n].nome}! Parabéns a ${L.map(p => p.name).join(', ')}.`,
          });
  },
};
