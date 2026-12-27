/* Arena de sobrevivência (v135). A luta inteira roda aqui: o jogo só manda para onde quer andar e se está
   atacando. Posição, golpe, item e prêmio são decididos pelo servidor. */
import { Sobrevivencia, SV, svPremio } from '../../../client/src/compartilhado/sobrevivencia-motor.js';
import { proxInvasao } from '../../../client/src/compartilhado/invasao-motor.js';
import { xpFor } from '../../regras.js';

const MAX_INSCRITOS = 16;

/* métodos do World */
export const ArenaSobrevivencia = {
  svEnvia(ws, o) {
    this.send(ws, { t: 'sv', ...o });
  },
  svInscritos() {
    return this.svAb ? this.all().filter(([, a]) => a.sv === this.svAb && a.name) : [];
  },
  svInfo(ws, a) {
    this.svEnvia(ws, {
      k: 'info',
      aberta: this.svAb || 0,
      prox: proxInvasao(SV.horas),
      n: this.svInscritos().length,
      dentro: !!(this.svAb && a.sv === this.svAb),
      luta: !!this.svm,
      agora: Date.now(),
    });
  },
  async svAbre(t0) {
    if (this.svm || this.svAb) return;
    this.svAb = t0;
    await this.ctx.storage.put('svab', t0);
    for (const [w, a] of this.all()) if (a.name) this.svEnvia(w, { k: 'abriu', t0, agora: Date.now() });
  },
  /* chamado pelo despertador */
  async svHora(t) {
    if (this.svAb) {
      if (t >= this.svAb - 1500) await this.svComeca(t);
      return;
    }
    const p = await this.ctx.storage.get('svpr');
    if (p && t >= p - SV.inscricao - 1500) {
      await this.ctx.storage.delete('svpr');
      /* servidor vazio: não abre */
      if (t < p - 30e3 && this.all().some(([, a]) => a.name)) await this.svAbre(p);
    }
  },
  async svAgenda(t, L) {
    if (this.svAb) return L.push(this.svAb);
    const p = proxInvasao(SV.horas, t + SV.inscricao + 2000);
    await this.ctx.storage.put('svpr', p);
    L.push(p - SV.inscricao);
  },
  async svComeca(t) {
    const t0 = this.svAb,
      vistos = new Set(),
      L = this.svInscritos()
        /* quem está numa expedição não é puxado para a arena */
        .filter(([, a]) => !this.coDe(a.uid) && !vistos.has(a.uid) && vistos.add(a.uid))
        .slice(0, MAX_INSCRITOS);
    this.svAb = 0;
    await this.ctx.storage.delete('svab');
    if (!L.length) return;
    const semente = 1 + Math.floor(Math.random() * 1e9),
      m = new Sobrevivencia(semente),
      jogam = new Map(),
      looks = {};
    for (const [, a] of L) {
      m.entra(a.uid, a.name, a.cls, 0);
      jogam.set(a.uid, { cid: a.cid || '' });
      looks[a.uid] = (this.info.get(a.uid) || {}).look || null;
    }
    m.inicia(t);
    this.svm = { m, t0, jogam, looks, semente };
    for (const [w, a] of L) this.svEnvia(w, this.svIni(a.uid));
    clearInterval(this.svT);
    this.svT = setInterval(() => {
      try {
        this.svPasso();
      } catch (e) {
        console.log('sobrevivencia', e && e.stack);
      }
    }, 100);
  },
  /* tudo o que o jogo precisa para montar a arena (no começo e se a pessoa voltar) */
  svIni(uid) {
    const S = this.svm,
      m = S.m,
      t = Date.now();
    return {
      k: 'ini',
      s: S.semente,
      eu: uid,
      falta: Math.max(0, m.t0 - t),
      passou: Math.max(0, t - m.t0),
      P: [...m.P.values()].map(p => [p.id, p.nome, p.cls, p.bot, S.looks[p.id] || null]),
      I: [...m.I.values()].map(i => [i.id, i.k, i.x, i.y]),
      z: [m.cx, m.cy, m.raio],
    };
  },
  svPasso() {
    const S = this.svm;
    if (!S) return clearInterval(this.svT);
    const m = S.m;
    m.passo(Date.now());
    const s = JSON.stringify({ t: 'sv', k: 'f', ...m.foto() });
    for (const [w, a] of this.all())
      if (S.jogam.has(a.uid) && a.name)
        try {
          this.conta('saem');
          w.send(s);
        } catch (e) {}
    if (m.fim) {
      clearInterval(this.svT);
      this.svm = null;
      this.svFim(S).catch(e => console.log('sobrevivencia fim', e && e.stack));
    }
  },
  async svFim(S) {
    const F = S.m.fim,
      lista = F.map(q => [q.pos, q.nome, q.abates, q.id, q.bot]);
    for (const q of F) {
      const j = !q.bot && S.jogam.get(q.id);
      if (!j) continue;
      const r = { k: 'fim', L: lista, eu: q.id, pos: q.pos, abates: q.abates, xp: 0, ouro: 0, selos: 0 };
      try {
        const c =
          q.mexeu &&
          j.cid &&
          (await this.env.DB.prepare('SELECT lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
            .bind(q.id, j.cid)
            .first());
        if (c) {
          const pr = svPremio(q.pos),
            lvl = Math.max(1, c.lvl | 0),
            fe = await this.festaDa({ uid: q.id, cid: j.cid }, pr.selos, 'sobre', q.pos === 1, 'sv' + S.t0);
          if (fe) {
            r.xp = Math.floor(xpFor(lvl) * pr.xp);
            r.ouro = pr.ouro * (50 + 10 * lvl);
            r.selos = pr.selos;
            r.fe = fe;
            r.cid = j.cid;
            await this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts, cid, xp) VALUES (?, ?, ?, ?, ?)')
              .bind(q.id, r.ouro, Date.now(), j.cid, r.xp)
              .run();
          }
        }
      } catch (e) {
        console.log('sobrevivencia premio', e && e.message);
      }
      let entregue = 0;
      for (const [w, a] of this.all())
        if (a.uid === q.id && a.name) {
          this.svEnvia(w, r);
          if (!r.cid || a.cid === r.cid) entregue = 1; // trocou de personagem: o prêmio espera o dono
        }
      if (!entregue && r.fe) await this.ctx.storage.put('svr' + q.id, r); // caiu a conexão: recebe quando voltar
    }
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensSobrevivencia = {
  async sv({ ws, a, m, t, save }) {
    if (!a.name) return;
    const S = this.svm;
    if (m.k === 'in') {
      if (S && S.jogam.has(a.uid)) S.m.comando(a.uid, m);
      return;
    }
    if (m.k === 'entrar') {
      if (this.svAb && a.cid && this.svInscritos().length < MAX_INSCRITOS) {
        a.sv = this.svAb;
        save();
      }
    } else if (m.k === 'sair') {
      delete a.sv;
      save();
    } else if (m.k === 'abre' && a.adm && !S && !this.svAb) {
      await this.svAbre(t + 30e3);
      await this.agenda();
    }
    this.svInfo(ws, a);
    if (m.k === 'quero') {
      const r = await this.ctx.storage.get('svr' + a.uid);
      if (r && r.cid === a.cid) {
        await this.ctx.storage.delete('svr' + a.uid);
        this.svEnvia(ws, r);
      }
    }
    /* caiu e voltou no meio da luta */
    if (m.k === 'quero' && S && S.jogam.has(a.uid) && (S.m.P.get(a.uid) || {}).vivo)
      this.svEnvia(ws, this.svIni(a.uid));
  },
};
