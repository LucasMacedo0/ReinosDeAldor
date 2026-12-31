/* PvP: fila, duelo, golpes conferidos e fim de luta. */
import { restrito } from '../../servicos/vigia.js';
import { pvpConta, pvpPar } from '../../regras.js';
import { diaBR, dist } from '../../comum/numeros.js';
import { small } from '../../comum/texto.js';
import { freio } from '../../servicos/limites.js';
import { PVP_ESQ, PVP_FOLGA, PVP_LONGE, PVP_RAPIDA, eqm, limpaPa, nPv } from '../../servicos/pvp.js';

/* métodos do World */
export const Pvp = {
  start(A1, B1, kind, eq) {
    const [aw, a] = A1,
      [bw, b] = B1,
      id = kind + Date.now() + '_' + a.uid,
      sa = (this.info.get(a.uid) || {}).snap || {},
      sb = (this.info.get(b.uid) || {}).snap || {};
    (this.lutas = this.lutas || new Map()).set(id, { t: Date.now() });
    if (this.lutas.size > 300) this.lutas.delete(this.lutas.keys().next().value);
    const du = kind === 'd';
    /* quem estava numa fila e aceitou um duelo sai dela: a partida começava sem ele, ou não começava para ninguém */
    for (const [w, x] of [A1, B1]) this.largaFilas(w, x, '');
    for (const [w, x, y, eu, ele] of [
      [aw, a, b, sa, sb],
      [bw, b, a, sb, sa],
    ]) {
      const L = (this.info.get(x.uid) || {}).lim;
      x.match = id;
      x.q = 0;
      x.opp = y.uid;
      x.ra = eu.atk || 1;
      x.me = eq ? 1 : 0;
      (this.visto = this.visto || new Map()).delete(x.uid);
      x.lim = L
        ? [...[L.golpe, L.reserva, L.ritmo].map(v => Math.ceil(v * pvpPar(eu.spec, ele.spec))), L.vidas, L.cura]
        : null;
      w.serializeAttachment(x);
    }
    this.send(aw, { t: 'pm', id, side: 0, eq, duel: du, opp: { ...sb, id: b.uid }, at: [b.x, b.y] });
    this.send(bw, { t: 'pm', id, side: 1, eq, duel: du, opp: { ...sa, id: a.uid }, at: [a.x, a.y] });
  },
  /* o servidor viu o aviso de esquiva: os golpes desse instante não contam como dano tomado. Só vale uma por recarga */
  esquivou(a, t) {
    const E = (this.esqs = this.esqs || new Map()),
      k = a.match + ':' + a.uid;
    if (t - (E.get(k) || 0) < PVP_ESQ.volta) return;
    E.set(k, t);
    if (E.size > 200) E.delete(E.keys().next().value);
  },
  /* um golpe de "a" em "b". Corta o que passa do que o personagem consegue fazer e soma quantas vidas o outro já tomou.
     Devolve 'bate' quando "a" manda dano impossível e 'aguenta' quando "b" já devia ter caído (jogador honesto nunca chega perto dos dois) */
  golpePvp(a, b, d, t) {
    const D = (this.duo = this.duo || new Map()),
      k = a.match + ':' + a.uid,
      q = D.get(k) || { t, n: 0, tot: 0, t5: 0, fora: 0 },
      L = a.lim;
    if (L) {
      // reserva que enche com o tempo: aceita uma rajada honesta e segura quem manda dano sem parar
      q.n = Math.max(0, q.n - (L[2] * PVP_FOLGA * (t - q.t)) / 1000);
      const quis = Math.max(0, +d.hit || 0);
      d.hit = Math.max(0, Math.min(quis, L[0] * PVP_FOLGA, L[1] * PVP_FOLGA - q.n));
      q.n += d.hit;
      q.fora += quis - d.hit;
      if (quis > L[0] * 10 || q.fora > L[1] * 3) return 'bate';
    } else d.hit = nPv(d.hit, 1e12);
    q.t = t;
    const sb = (this.info.get(b.uid) || {}).snap || {},
      dur = this.pvpDur(a.match, t);
    const v = d.hit > 0 ? pvpConta(d.hit, a.ra, sb.def, dur, eqm(a) ? 0 : a.lvl, b.lvl) : 0;
    if (t - ((this.esqs || new Map()).get(a.match + ':' + b.uid) || 0) > PVP_ESQ.dura)
      q.tot += Math.min(1, v / (+sb.mhp || 1e9));
    D.set(k, q);
    if (D.size > 200) D.delete(D.keys().next().value);
    if (this.passou(b, q.tot, dur)) q.t5 = q.t5 || t;
    else q.t5 = 0;
    return q.t5 && t - q.t5 > 3000 ? 'aguenta' : '';
  },
  /* anda no ritmo de quem corre, com folga para as habilidades de salto. Quem pula de um canto ao outro aparece no meio do caminho */
  andaPvp(v, d, t) {
    if (!('x' in d)) return v && v.x != null ? { x: v.x, y: v.y, pb: v.pb, pt: v.pt } : null;
    if (!v || v.x == null) return { x: d.x, y: d.y, pb: 16, pt: t };
    const pb = Math.min(16, v.pb + ((t - v.pt) / 1000) * 14),
      q = dist(v, d.x, d.y);
    if (q > pb) {
      d.x = Math.round(v.x + ((d.x - v.x) * pb) / q);
      d.y = Math.round(v.y + ((d.y - v.y) * pb) / q);
      delete d.o;
    }
    return { x: d.x, y: d.y, pb: Math.max(0, pb - q), pt: t };
  },
  /* tempo de luta, sem os 3 segundos de espera */
  pvpDur(id, t) {
    return Math.max(0, t - ((this.lutas || new Map()).get(id) || { t }).t - 3000);
  },
  /* "b" já tomou mais do que a vida, as poções, os escudos e as curas dele aguentam? (jogador honesto não passa de 80% disso) */
  passou(b, tot, dur) {
    const L = b.lim,
      hp = ((this.visto || new Map()).get(b.uid) || { hp: 1 }).hp;
    return !!L && tot > 1.1 * (L[3] - hp + (L[4] * dur) / 1000) + 0.1;
  },
  /* a mesma dupla só vale pontos 6 vezes por dia */
  async parDia(par) {
    const d = diaBR(),
      v = (await this.ctx.storage.get('pd' + par)) || {};
    const n = v.d === d ? v.n : 0;
    if (n >= 6) return false;
    await this.ctx.storage.put('pd' + par, { d, n: n + 1 });
    return true;
  },
  async finish(win, lose) {
    // win/lose = [ws, attachment]
    const [lw, la] = lose,
      id = la.match,
      du = id[0] === 'd',
      t = Date.now();
    const LT = (this.lutas = this.lutas || new Map()).get(id),
      DN = win && (this.duo || new Map()).get(id + ':' + win[1].uid);
    this.lutas.delete(id);
    la.match = '';
    la.q = 0;
    try {
      lw.serializeAttachment(la);
    } catch (e) {}
    /* vale pontos se durou 20 s com dano de verdade. Luta mais rápida (nível ou preparo muito diferente) só vale se o servidor viu o outro tomar a vida inteira */
    const tot = DN ? DN.tot : 0,
      levou = win && (this.duo || new Map()).get(id + ':' + la.uid),
      imortal = !!levou && !!LT && this.passou(win[1], levou.tot, t - LT.t - 3000);
    if (imortal) this.suspeito(win[1], 'venceu no PvP depois de tomar mais dano do que aguenta');
    if (imortal) this.prova(win[1], 'pvp', 'venceu depois de tomar mais dano do que aguenta');
    let valeu = !!win && !!LT && !imortal && tot > 0 && (t - LT.t - 3000 >= PVP_RAPIDA || tot >= 0.85);
    if (!win) {
      this.send(lw, { t: 'pend', win: false, pts: 0, duel: du });
      return;
    }
    const [ww, wa] = win;
    /* o ouro da vitória (arenaGold, no jogo) */
    if (LT && tot > 0 && wa.uid > 0 && !freio('ag' + wa.uid, 40, 864e5))
      this.doa(wa.uid, (40 + (wa.lvl || 1) * 1.1 * 12) * 1.1);
    wa.match = '';
    wa.q = 0;
    ww.serializeAttachment(wa);
    /* quem está restrito pelo anti-cheat luta, mas não mexe no ranking */
    let preso = false;
    if (valeu && !du && ((await restrito(this.env, wa.uid)) || (await restrito(this.env, la.uid)))) {
      preso = true;
      valeu = false;
    }
    /* conta os encontros da dupla antes de anunciar: a tela dizia +15 pontos mesmo quando a luta não valia mais */
    let muitas = false,
      pts = 0;
    const par = [wa.uid, la.uid].sort().join('_');
    if (!du) {
      const PR = (this.pares = this.pares || new Map()),
        pl = (PR.get(par) || []).filter(x => t - x < 3600e3);
      pl.push(t);
      PR.set(par, pl);
      if (PR.size > 500) PR.delete(PR.keys().next().value);
      if (valeu) muitas = pl.length > 5 || !(await this.parDia(par));
      pts = valeu && !muitas ? 1 : 0;
    }
    this.send(lw, { t: 'pend', win: false, pts: -10 * pts, duel: du });
    this.send(ww, { t: 'pend', win: true, pts: 15 * pts, duel: du });
    if (du) {
      for (const [w, b] of this.all())
        if (b.map === wa.map && w !== ww && w !== lw)
          this.send(w, { t: 'note', text: `${wa.name} venceu ${la.name} num duelo!` });
      return;
    }
    if (!valeu) {
      this.send(ww, {
        t: 'note',
        text: preso
          ? 'Esta luta não valeu pontos no ranking.'
          : imortal
            ? 'O servidor não confirmou esta vitória: não valeu pontos no ranking.'
            : 'O oponente saiu antes de lutar: não valeu pontos no ranking.',
      });
      return;
    }
    if (muitas) {
      this.send(ww, { t: 'note', text: 'Vocês já lutaram muitas vezes hoje: esta não valeu pontos no ranking.' });
      return;
    } // evita combinar vitórias
    this.placar('arena', [
      [wa.cls, 1],
      [la.cls, 0],
    ]);
    await this.env.DB.batch([
      this.env.DB.prepare(
        'INSERT INTO pvp (user_id, name, pts, w, l) VALUES (?, ?, 15, 1, 0) ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, pts = pts + 15, w = w + 1',
      ).bind(wa.uid, wa.name),
      this.env.DB.prepare(
        'INSERT INTO pvp (user_id, name, pts, w, l) VALUES (?, ?, 0, 0, 1) ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, pts = MAX(0, pts - 10), l = l + 1',
      ).bind(la.uid, la.name),
    ]);
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensPvp = {
  /* PvP de ranking (fila) e duelo na cidade (convite, sem ranking) */
  async pq({ ws, a, m, save }) {
    if (a.match) return;
    if (this.ocupado(a)) return this.send(ws, { t: 'note', text: 'Termine a outra partida antes.' });
    if (freio('pq' + a.uid, 8, 20e3))
      return this.send(ws, { t: 'note', text: 'Espere uns segundos para entrar na fila de novo.' });
    if (!(await this.snapV(a, m.snap, !!m.eq))) {
      this.send(ws, { t: 'note', text: 'Espere o seu personagem ser salvo e tente de novo.' });
      return;
    }
    if (this.ocupado(a)) return; // entrou em outra partida enquanto a ficha era lida
    this.largaFilas(ws, a, '');
    a.q = 1;
    a.eq = !!m.eq;
    save();
    if (a.match) return;
    const opp = this.all().find(([w, b]) => w !== ws && b.q && b.eq === a.eq && !this.ocupado(b));
    if (opp) this.start([ws, a], opp, 'm', !!m.eq);
    else
      this.send(ws, {
        t: 'pqok',
        waiting: this.all().filter(([, b]) => b.q && b.eq === a.eq).length,
        outra: this.all().filter(([, b]) => b.q && b.eq !== a.eq).length,
      });
  },
  pcancel({ a, save }) {
    a.q = 0;
    save();
  },
  async dinv({ ws, a, m, t, save }) {
    if (a.match) return;
    const to = this.all().find(([, b]) => b.uid === +m.id && b.map === a.map && !b.fan);
    if (!to || to[1].match || to[1].uid === a.uid || this.ocupado(a) || this.ocupado(to[1])) {
      this.send(ws, { t: 'note', text: 'Esse jogador não pode duelar agora.' });
      return;
    }
    if (freio('d' + a.uid + '>' + to[1].uid, 1, 5000) || freio('i' + a.uid, 8, 60e3)) {
      this.send(ws, { t: 'note', text: 'Espere um pouco para desafiar de novo.' });
      return;
    }
    a.deq = !!m.eq;
    if (!(await this.snapV(a, m.snap, a.deq))) return;
    a.duel = +m.id;
    a.duelT = t;
    save();
    this.send(to[0], { t: 'dinv', from: a.name, id: a.uid, lvl: a.lvl, cls: a.cls, eq: a.deq });
    this.send(ws, { t: 'note', text: `Desafio enviado para ${to[1].name}.` });
  },
  async dacc({ ws, a, m, t, save }) {
    let o = this.all().find(([, b]) => b.uid === +m.id && b.duel === a.uid && t - b.duelT < 60000);
    if (!o || o[1].match || a.match || o[1].map !== a.map || this.ocupado(a) || this.ocupado(o[1])) {
      this.send(ws, { t: 'note', text: 'O desafio não vale mais.' });
      return;
    }
    if (!(await this.snapV(a, m.snap, !!o[1].deq))) return;
    save();
    o = this.all().find(([, b]) => b.uid === +m.id && b.duel === a.uid);
    if (!o || o[1].match || a.match || this.ocupado(a) || this.ocupado(o[1])) return;
    o[1].duel = 0;
    this.start(o, [ws, a], 'd', !!o[1].deq);
  },
  dno({ a, m }) {
    const o = this.all().find(([, b]) => b.uid === +m.id && b.duel === a.uid);
    if (o) {
      o[1].duel = 0;
      o[0].serializeAttachment(o[1]);
      this.send(o[0], { t: 'note', text: `${a.name} recusou o duelo.` });
    }
  },
  async pa({ ws, a, m, t }) {
    if (!a.match) return;
    const o = this.all().find(([, b]) => b.uid === a.opp && b.match === a.match);
    if (!o) return;
    const d = limpaPa(small(m.d, 1500));
    const V = (this.visto = this.visto || new Map()),
      lugar = this.andaPvp(V.get(a.uid), d, t),
      dele = V.get(o[1].uid);
    /* golpe de um lado ao outro do mapa não existe: a habilidade que vai mais longe não passa disto */
    if (d.hit > 0 && lugar && dele && dele.x != null && dist(lugar, dele.x, dele.y) > PVP_LONGE) d.hit = 0;
    V.set(a.uid, {
      ...lugar,
      t,
      hp:
        'hp' in d
          ? Math.min(1, d.hp / Math.max(1, d.mhp || 0, ((this.info.get(a.uid) || {}).snap || {}).mhp || 0))
          : (V.get(a.uid) || { hp: 1 }).hp,
    });
    if (V.size > 500) V.delete(V.keys().next().value);
    if (d.esq) this.esquivou(a, t);
    const pego = 'hit' in d ? this.golpePvp(a, o[1], d, t) : '';
    if (pego) {
      const fim = 'A luta foi encerrada pelo servidor.';
      if (pego === 'bate') {
        this.suspeito(a, 'mandou no PvP muito mais dano do que consegue dar');
        this.send(ws, { t: 'note', text: fim });
        await this.finish(o, [ws, a]);
        return;
      }
      /* quem ficou mudo (celular bloqueado, internet travada) só perde a luta; quem continua respondendo e não cai é suspeito */
      if (t - (V.get(o[1].uid) || { t: 0 }).t < 2500)
        this.suspeito(o[1], 'não cai no PvP mesmo depois de tomar muitas vezes a própria vida');
      this.send(o[0], { t: 'note', text: fim });
      await this.finish([ws, a], o);
      return;
    }
    this.send(o[0], { t: 'pa', d });
  },
  async pdead({ ws, a }) {
    if (!a.match) return;
    const o = this.all().find(([, b]) => b.uid === a.opp && b.match === a.match);
    await this.finish(o, [ws, a]);
  },
  async pclaim({ ws, a, t, save }) {
    if (!a.match) return;
    const o = this.all().find(([w, b]) => w !== ws && b.uid === a.opp && b.match === a.match);
    if (o) return; // o oponente sumiu: vitória
    const LT = (this.lutas = this.lutas || new Map()).get(a.match);
    this.lutas.delete(a.match);
    const lost = a.opp,
      du = a.match[0] === 'd';
    const PR = (this.pares = this.pares || new Map()),
      par = [a.uid, lost].sort().join('_'),
      pl = (PR.get(par) || []).filter(x => t - x < 3600e3);
    pl.push(t);
    PR.set(par, pl);
    /* sem nenhum golpe dado, o outro ter saído não é vitória: valia ponto ficar escondido esperando a internet dele cair */
    const D = (this.duo || new Map()).get(a.match + ':' + a.uid),
      vale =
        !!LT &&
        !!D &&
        D.tot > 0 &&
        (t - LT.t > PVP_RAPIDA + 3e3 || D.tot >= 0.85) &&
        pl.length <= 5 &&
        (await this.parDia(par));
    a.match = '';
    a.q = 0;
    save();
    this.send(ws, { t: 'pend', win: true, pts: du || !vale ? 0 : 15, left: true, duel: du });
    if (du || !vale) return;
    await this.env.DB.batch([
      this.env.DB.prepare(
        'INSERT INTO pvp (user_id, name, pts, w, l) VALUES (?, ?, 15, 1, 0) ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, pts = pts + 15, w = w + 1',
      ).bind(a.uid, a.name),
      this.env.DB.prepare('UPDATE pvp SET pts = MAX(0, pts - 10), l = l + 1 WHERE user_id = ?').bind(lost),
    ]);
  },
};
