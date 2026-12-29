/* A Comitiva (v136). Cada expedição roda aqui: o jogo só manda para onde andar e se está atacando.
   O progresso da semana fica em chars.srv.co e só o servidor escreve ali. */
import { CO, CO_ETAPAS, Comitiva, coEstado, coSelos } from '../../../client/src/compartilhado/comitiva-motor.js';
import { srvDe } from '../../servicos/progresso.js';
import { freio } from '../../servicos/limites.js';

const MAX_JUNTAS = 8;

/* métodos do World */
export const ComitivaMundo = {
  coEnvia(ws, o) {
    this.send(ws, { t: 'co', ...o });
  },
  async coLe(uid, cid) {
    const r = await this.env.DB.prepare('SELECT srv FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
      .bind(uid, cid)
      .first();
    return r ? coEstado(srvDe(r).co, Date.now()) : null;
  },
  coDe(uid) {
    for (const R of (this.coR || new Map()).values()) if (R.jogam.has(uid)) return R;
    return null;
  },
  coIni(R, uid) {
    const m = R.m,
      t = Date.now();
    return {
      k: 'ini',
      etapa: R.etapa,
      s: R.semente,
      eu: uid,
      falta: Math.max(0, m.t0 - t),
      P: [...m.P.values()].map(p => [p.id, p.nome, p.cls, p.bot, R.looks[p.id] || null, p.mhp]),
      M: [...m.M.values()].map(q => [q.id, q.tipo]),
      r: [m.rel.x, m.rel.y],
    };
  },
  async coComeca(ws, a) {
    /* cada começo leva junto quem é do grupo: começar e sair sem parar arrastava os outros o tempo todo */
    if (freio('co' + a.uid, 3, 60e3))
      return this.coEnvia(ws, { k: 'no', erro: 'Você começou várias vezes seguidas. Espere um minuto.' });
    const s = a.cid && (await this.coLe(a.uid, a.cid));
    if (!s) return;
    if (s.p >= CO_ETAPAS.length) return this.coEnvia(ws, { k: 'no', erro: 'A jornada desta semana já terminou.' });
    const E = CO_ETAPAS[s.p];
    if (a.map !== 'c:' + E.cidade) return this.coEnvia(ws, { k: 'no', erro: `Esta etapa parte de ${E.onde}.` });
    this.coR = this.coR || new Map();
    const nao = this.porqueNao(a);
    if (nao) return this.coEnvia(ws, { k: 'no', erro: nao });
    if (this.coR.size >= MAX_JUNTAS)
      return this.coEnvia(ws, { k: 'no', erro: 'Há comitivas demais na estrada agora. Tente daqui a pouco.' });
    /* vai junto quem é do grupo e está na mesma cidade */
    const vistos = new Set([a.uid]),
      L = [[ws, a]];
    if (a.party)
      for (const [w, b] of this.all())
        if (
          b.party === a.party &&
          b.map === a.map &&
          b.name &&
          b.cid &&
          !b.fan &&
          !vistos.has(b.uid) &&
          this.podeEvento(b) &&
          L.length < CO.max
        ) {
          vistos.add(b.uid);
          L.push([w, b]);
        }
    const semente = 1 + Math.floor(Math.random() * 1e9),
      m = new Comitiva(semente, s.p, 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 2147483646)),
      R = { id: 'co' + semente, m, etapa: s.p, semente, jogam: new Map(), looks: {} };
    for (const [, b] of L) {
      m.entra(b.uid, b.name, b.cls, 0);
      R.jogam.set(b.uid, b.cid);
      R.looks[b.uid] = (this.info.get(b.uid) || {}).look || null;
    }
    m.inicia(Date.now());
    this.coR.set(R.id, R);
    for (const [w, b] of L) this.largaFilas(w, b, '');
    this.ejComeca(R.jogam);
    for (const [w, b] of L) this.coEnvia(w, this.coIni(R, b.uid));
    if (!this.coT) this.coT = setInterval(() => this.coPasso(), 100);
  },
  coSai(R, uid) {
    const p = R.m.P.get(uid);
    R.jogam.delete(uid);
    if (p) {
      p.bot = 1;
      p.dano *= 0.55;
      R.m.humanos--;
    }
    if (!R.jogam.size) this.coR.delete(R.id);
  },
  coPasso() {
    const t = Date.now(),
      socks = this.all();
    for (const R of this.coR.values()) {
      try {
        R.m.passo(t);
        const s = JSON.stringify({ t: 'co', k: 'f', ...R.m.foto() });
        let gente = 0;
        for (const [w, a] of socks)
          if (R.jogam.has(a.uid) && a.name) {
            gente++;
            try {
              this.conta('saem');
              w.send(s);
            } catch (e) {}
          }
        /* todo mundo saiu: a expedição acaba sem prêmio */
        R.vazio = gente ? 0 : R.vazio || t;
        if (R.m.fim) {
          this.coR.delete(R.id);
          this.coFim(R).catch(e => this.falha('comitiva fim', e));
        } else if (R.vazio && t - R.vazio > 30e3) this.coR.delete(R.id);
      } catch (e) {
        this.falha('comitiva', e);
        this.coR.delete(R.id);
        this.quebrou(R);
      }
    }
    if (!this.coR.size) {
      clearInterval(this.coT);
      this.coT = null;
    }
  },
  /* passa de etapa quem venceu, jogou de verdade e estava nesta etapa */
  async coAvanca(uid, cid, etapa, run) {
    for (let vez = 0; vez < 3; vez++) {
      const r = await this.env.DB.prepare('SELECT srv FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
        .bind(uid, cid)
        .first();
      if (!r) return null;
      const o = srvDe(r),
        antes = JSON.stringify(o.co || null),
        s = coEstado(o.co ? JSON.parse(antes) : null, Date.now());
      if (s.u.includes(run)) return null;
      const andou = s.p === etapa,
        ultima = andou && etapa === CO_ETAPAS.length - 1;
      if (andou) s.p++;
      if (ultima) s.n++;
      s.u = [...s.u, run].slice(-6);
      const up = await this.env.DB.prepare(
        "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.co', json(?)) WHERE user_id = ? AND id = ? AND COALESCE(json_extract(srv, '$.co'), 'null') = ?",
      )
        .bind(JSON.stringify(s), uid, cid, antes)
        .run();
      if (up.meta.changes) return { s, andou, ultima };
    }
    return null;
  },
  async coFim(R) {
    for (const q of R.m.fim.L) {
      const cid = !q.bot && R.jogam.get(q.id);
      if (!cid) continue;
      const r = { k: 'fim', venceu: R.m.fim.venceu, etapa: R.etapa, andou: false, selos: 0 };
      try {
        r.lutou = !!(q.mexeu && q.feito);
        if (r.venceu && r.lutou) {
          const a = await this.coAvanca(q.id, cid, R.etapa, R.id);
          if (a) {
            Object.assign(r, { andou: a.andou, ultima: a.ultima, s: a.s, cid });
            if (a.andou) {
              const fe = await this.festaDa({ uid: q.id, cid }, coSelos(R.etapa, a.ultima), '', false, R.id);
              if (fe)
                Object.assign(r, {
                  fe,
                  selos: coSelos(R.etapa, a.ultima),
                  ...(await this.rende(q.id, cid, (R.m.t - R.m.t0) / 1000)),
                });
            }
          }
        }
      } catch (e) {
        this.falha('comitiva premio', e);
      }
      await this.entregaEv(q.id, { t: 'co', ...r }).catch(e => this.falha('comitiva entrega', e));
    }
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador) */
export const mensagensComitiva = {
  async co({ ws, a, m }) {
    if (!a.name) return;
    const R = this.coDe(a.uid);
    if (m.k === 'in') {
      if (R) R.m.comando(a.uid, m);
      return;
    }
    if (m.k === 'vai') {
      await this.coComeca(ws, a);
    } else if (m.k === 'sai') {
      if (R) this.coSai(R, a.uid);
    } else if (m.k === 'quero') {
      const s = a.cid && (await this.coLe(a.uid, a.cid));
      if (s) this.coEnvia(ws, { k: 'info', s, cid: a.cid });
      if (R) this.coEnvia(ws, this.coIni(R, a.uid));
    }
  },
};
