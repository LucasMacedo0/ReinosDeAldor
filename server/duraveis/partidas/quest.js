/* QUESTS DO SANTUÁRIO: duas salas de desafio e um chefe. Sem limite de tempo, de vidas ou de poções.
   Quem cai sozinho recomeça do início e o chefe volta inteiro; em grupo, um amigo levanta o outro ficando 4 segundos ao lado.
   Se todos caem, recomeça. Prêmios decididos e registrados aqui (storage e chars.srv.qs). */
import { CHEFES, GEMS, QUESTS, Q_DIAS, Q_MITICA, SALAS_Q, chefeMapa, questMescla } from '../../regras.js';
import { dist, pick } from '../../comum/numeros.js';
import { vMat } from '../../servicos/conferencia/valor.js';

/* métodos de Partidas */
/* Pesadelo: quantas vezes o portal fica mais forte (vida inteira; os golpes sobem pela raiz disso) */
const PES_FORCA = 3.5;
/* o que fica gravado no personagem: portais vencidos e, com "p" na frente, os vencidos em Pesadelo */
const marcas = v => ({ ...v.m, ...Object.fromEntries(Object.keys(v.p || {}).map(k => ['p' + k, v.p[k]])) });

export const Quest = {
  chaveQ(p) {
    return 'qs' + p.uid + ':' + (p.cid || '');
  },
  async questEstado(uid, cid) {
    return (await this.w.ctx.storage.get('qs' + uid + ':' + cid)) || { m: {}, s: {}, v: {} };
  },
  /* pode entrar? devolve o motivo quando não */
  questNao(a, q, lider) {
    const Q = Object.hasOwn(QUESTS, q) ? QUESTS[q] : null;
    if (!Q) return 'Esse portal não existe.';
    if (this.w.ocupado(a)) return 'Termine a partida em que você está.';
    if (lider && !a.adm && a.lvl < Q.nv)
      return `${Q.n} exige nível ${Q.nv.toLocaleString('pt-BR')}. Você pode ir com um amigo que já tenha esse nível.`;
    if (a.lvl < 30 && !a.adm) return 'Junte pelo menos nível 30 antes de entrar no Santuário.';
    return '';
  },
  /* Pesadelo: só para quem já venceu o portal na versão normal */
  async pesadeloNao(a, q) {
    if (a.adm) return '';
    const v = await this.questEstado(a.uid, a.cid || '');
    return v.m && v.m[q] ? '' : 'O Pesadelo abre depois que você vence este portal na versão normal.';
  },
  async questStart(r, t) {
    const ed = await this.w.mundoDe('aldor-adm-quests'),
      Q = questMescla(r.q, ed) || QUESTS[r.q],
      fo = (Q.forca || 1) * (r.pes ? PES_FORCA : 1),
      B = { ...CHEFES[Q.chefe], d: CHEFES[Q.chefe].d * Math.sqrt(fo) },
      F = await this.fichas(r.mem),
      I = this.cria({ ...r, n: 5 }, t, 'quest');
    I.t0 = t + 3000;
    I.Q = Q;
    I.pes = r.pes ? 1 : 0;
    I.tent = 0;
    I.rows = chefeMapa(1, Q.forma, Q.id);
    let i = 0;
    for (const p of I.P.values()) {
      p.f = F.get(p.uid);
      const s = this.sock(p.uid);
      p.cid = s ? s[1].cid : '';
    }
    this.arma(I, B, Q.nv, 1 + 0.75 * (I.P.size - 1));
    I.vv = I.nj;
    I.mhp = I.hp = this.teste && +this.w.env.TESTE_HP ? +this.w.env.TESTE_HP : I.nj * I.R.u * (B.seg || 260) * fo;
    I.fo = fo;
    I.jun = 2.4;
    this.questZera(I, I.t0);
    if (r.deco) {
      I.deco = 1;
      I.et = 2;
    }
    for (const u of I.P.keys()) {
      const p = I.P.get(u);
      [p.x, p.y] = this.inicioQ(i++);
      this.to(u, { ...this.entrada(I, t), at: [p.x, p.y] });
    }
  },
  inicioQ: i => [16 + (i % 5), 69 + ((i / 5) | 0)],
  questZera(I, t) {
    I.et = 0;
    I.q = null;
    I.ev = [];
    for (const s of [...I.sv.values()]) this.svMorre(I, s);
    I.vv = I.nj; // os servos do chefe mexem nisto: depois de recomeçar, os monstros do grupo vinham mais fracos
    I.hp = I.mhp;
    I.ph = 1;
    I.cura = null;
    I.escudo = 0;
    I.tonto = 0;
    I.luta = 0;
    I.solo = 0;
    I.tm = {};
    I.ob = '';
    I.suja = 1;
    I.comeca = t + 1200;
  },
  /* sala que está valendo agora (0, 1) ou o chefe (2) */
  questTick(I, t) {
    if (t < I.t0) return;
    /* a sala só começa quando todo mundo terminou de carregar (no máximo 25 s depois, para ninguém prender o grupo) */
    if (!I.on) {
      if (t < I.t0 + 25e3 && [...I.P.values()].some(p => p.uid > 0 && !p.off && !p.on)) {
        if (I.ob !== 'Esperando todos carregarem') {
          I.ob = 'Esperando todos carregarem';
          I.suja = 1;
        }
        return this.estado(I, t);
      }
      I.on = 1;
      I.ob = '';
      I.t0 = t;
      I.comeca = t + 1500;
      I.suja = 1;
    }
    if (I.deco) return this.estado(I, t);
    for (const p of I.P.values()) if (p.mt && t - p.mt > 1500 && !p.dead) p.hp <= 0 ? this.cai(I, p, t, 1) : (p.mt = 0);
    let V = this.vivos(I);
    /* quem está de pé só perdeu a conexão: a sala fica parada esperando, até a vaga dele acabar. Antes 3 segundos sem internet
       recomeçavam a quest inteira, e o relógio de "sobreviva" continuava contando sem ninguém correr risco */
    if (!V.length && [...I.P.values()].some(p => p.off && !p.dead)) {
      this.adia(I, t - (I.ult || t));
      I.ult = t;
      I.vazio = 0;
      return this.estado(I, t);
    }
    I.ult = t;
    if (!V.length) {
      I.vazio = I.vazio || t;
      if (t - I.vazio > 3000) {
        I.vazio = 0;
        I.tent++;
        this.questZera(I, t);
        let i = 0;
        const A = {};
        for (const p of I.P.values()) {
          p.dead = 0;
          p.hp = 1;
          p.mt = 0;
          p.bg = 1.2;
          p.inv = t + 2500;
          this.leva(p, ...this.inicioQ(i++), t);
          A[p.uid] = [p.x, p.y];
        }
        this.allIn(I, { t: 'xo', k: 'recomeca', at: A, n: I.tent });
      }
      return this.estado(I, t);
    }
    I.vazio = 0;
    /* levantar um amigo: 4 s ao lado dele (cada queda deixa mais demorado) */
    for (const p of I.P.values())
      if (p.dead && !p.off) {
        const a = V.some(q => dist(q, p.x, p.y) <= 1.6);
        p.lev = a ? (p.lev || 0) + 200 : Math.max(0, (p.lev || 0) - 100);
        if (p.lev) I.suja = 1;
        if (p.lev >= 4000 + 2000 * Math.min(4, p.mortes - 1)) {
          p.dead = 0;
          p.lev = 0;
          p.hp = 0.4;
          p.bg = 0.6;
          p.mt = 0;
          p.inv = t + 1800;
          this.allIn(I, { t: 'xo', k: 'volta', id: p.uid, hp: 0.4 });
        }
      }
    this.eventos(I, V, t);
    V = this.vivos(I);
    if (I.et < 2) {
      const S = SALAS_Q[I.et];
      I.reg = { x0: 4, y0: S.y0, x1: 33, y1: S.y1 };
      if (!I.q) {
        if (t > (I.comeca || 0) && V.some(p => p.y <= S.y1 && p.y >= S.y0)) this.salaAbre(I, t);
      } else this.salaTick(I, V, t);
    } else {
      I.reg = { x0: 3, y0: 10, x1: 34, y1: 30 };
      if (!I.luta) {
        if (V.some(p => p.y < 27)) {
          this.allIn(I, { t: 'xo', k: 'acorda' });
          this.acorda(I, t + 2600);
          I.ob = '';
        }
      } else if (t >= I.luta) {
        const D = V.filter(p => p.y < 33);
        if (D.length) {
          I.solo = t;
          this.chefeTick(I, D, t);
        } else if (t - (I.solo = I.solo || t) > 8000 && I.hp < I.mhp && !I.tst) {
          /* todos foram para o corredor: o chefe se recupera. Dava para bater, fugir, curar tudo e voltar quantas vezes quisesse */
          if (!I.volt) this.allIn(I, { t: 'note', text: `${I.B.n} se recupera enquanto ninguém luta com ele.` });
          I.volt = 1;
          I.hp = Math.min(I.mhp, I.hp + I.mhp * 0.004);
          I.suja = 1;
        }
        if (D.length) I.volt = 0;
      }
    }
    this.svTick(I, V, t);
    this.estado(I, t);
  },
  /* empurra todos os relógios da quest para a frente: o tempo em que ela ficou parada não conta */
  adia(I, ms) {
    if (!(ms > 0)) return;
    const anda = o => {
      for (const k in o) if (typeof o[k] === 'number' && o[k] > 1e12) o[k] += ms;
    };
    if (I.q) anda(I.q);
    if (I.tm) anda(I.tm);
    if (I.cura) anda(I.cura);
    for (const s of I.sv.values()) anda(s);
    for (const k of ['luta', 'next', 'auto', 'tonto', 'escudo', 'aura', 'comeca']) if (I[k] > 1e12) I[k] += ms;
    I.ev = [];
  },
  async questEnd(I, t) {
    if (I.over) return;
    I.over = t + 60e3;
    const Q = I.Q,
      S = this.w.ctx.storage,
      L = [...I.P.values(), ...I.saiu].map(p => ({
        id: p.uid,
        name: p.name,
        cls: p.cls,
        dmg: Math.round(p.dmg),
        heal: Math.round(p.heal * 100),
        tank: Math.round(p.tank),
        mortes: p.mortes,
        esq: p.esq || 0,
        fora: p.fora,
      })),
      herois = [];
    for (const p of I.P.values()) {
      const k = this.chaveQ(p),
        v = (await S.get(k)) || { m: {}, s: {}, v: {} },
        fez = this.lutou(I, p, t), // só estar presente não é vencer: dava o prêmio inteiro a quem ficava parado na entrada
        tem = p.lvl >= Q.nv,
        o = { gold: 0 },
        nv = Math.min(p.lvl, Q.nv);
      if (fez && !I.tst && I.pes) {
        /* Pesadelo: ouro sempre; na primeira vez, o visual do chefe e as gemas do prêmio principal de novo */
        v.p = v.p || {};
        o.gold = Math.round((1500 + nv * 120) * (Q.ouro ?? 1));
        if (tem && v.m[Q.id] && !v.p[Q.id]) {
          v.p[Q.id] = t;
          o.pes = 1;
          const [g, n] = Q.premio.gemas;
          o.gemasM = Array.from({ length: n }, () => [pick(GEMS).id, g]);
          await this.w.qsMarca(p.uid, p.cid, marcas(v));
          herois.push(p.name);
        }
        await S.put(k, v);
        this.w.doa(
          p.uid,
          o.gold + (o.gemasM || []).reduce((s, [, g]) => s + 400 * 3 ** (g - 1) * (g === 6 ? 2 : 1), 0) * 1.1,
        );
      } else if (fez && !I.tst) {
        v.v[Q.id] = (v.v[Q.id] || 0) + 1;
        o.gold = 500 + nv * 40;
        if (t - (v.s[Q.id] || 0) >= Q_DIAS) {
          v.s[Q.id] = t;
          const i = Q.gr ?? Object.keys(QUESTS).indexOf(Q.id);
          o.menor = 1;
          o.gold += (4000 + nv * 220) * (Q.ouro ?? 1);
          o.mats = [
            ['cristal', 6 + i * 3],
            ['mitril', 8 + i * 4],
            ['adamantita', 2 + i * 2],
          ];
          o.gemas = Array.from({ length: 2 + (i >> 1) }, () => [
            pick(GEMS).id,
            Math.min(4, 1 + (i >> 1) + (Math.random() < 0.25 ? 1 : 0)),
          ]);
          if (Math.random() < Q_MITICA) o.gemas.push([pick(GEMS).id, 6]);
        }
        if (tem && !v.m[Q.id]) {
          v.m[Q.id] = t;
          o.maior = 1;
          o.gold += (9000 + nv * 600) * (Q.ouro ?? 1);
          const [g, n] = Q.premio.gemas;
          o.gemasM = Array.from({ length: n }, () => [pick(GEMS).id, g]);
          await this.w.qsMarca(p.uid, p.cid, marcas(v));
          herois.push(p.name);
        }
        o.gold = Math.round(o.gold);
        await S.put(k, v);
        const G = [...(o.gemas || []), ...(o.gemasM || [])];
        this.w.doa(
          p.uid,
          o.gold +
            G.reduce((s, [, g]) => s + 400 * 3 ** (g - 1) * (g === 6 ? 2 : 1), 0) * 1.1 +
            (o.mats || []).reduce((s, [k, n]) => s + n * Math.max(450, vMat(k, (p.lvl || 1) * 1.1 + 10)), 0) +
            (o.maior ? 2e4 : 0),
        );
      }
      this.entrega(p, {
        t: 'xf',
        k: 'quest',
        q: Q.id,
        win: true,
        pes: I.pes,
        tst: I.tst,
        tempo: t - I.t0,
        tent: I.tent,
        L,
        pr: o,
        falta: tem ? 0 : 1,
        prox: v.s[Q.id] ? v.s[Q.id] + Q_DIAS - t : 0,
        qs: v,
      });
    }
    if (herois.length && !I.tst)
      for (const [ws, b] of this.w.all())
        if (!I.P.has(b.uid))
          this.w.send(
            ws,
            Q.id === 'q10' && !I.pes
              ? {
                  t: 'say',
                  de: 'Santuário',
                  big: 1,
                  text: `${herois.join(' e ')} derrotou Aurélion, o Primeiro Rei, e virou LENDA VIVA DE ALDOR!`,
                }
              : {
                  t: 'note',
                  text: `${herois.join(' e ')} venceu ${Q.n} (nível ${Q.nv.toLocaleString('pt-BR')}) no Santuário${I.pes ? ', em Pesadelo' : ''}!`,
                },
          );
  },
};
