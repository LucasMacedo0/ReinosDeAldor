/* Arena de sobrevivência (v135). A luta inteira roda aqui: o jogo só manda para onde quer andar e se está
   atacando. Posição, golpe, item e prêmio são decididos pelo servidor. */
import { Sobrevivencia, SV, svPremio } from '../../../client/src/compartilhado/sobrevivencia-motor.js';
import { diaBR } from '../../comum/numeros.js';

/* v144: a arena é livre, a qualquer hora. Quem entra abre uma fila curta; encheu ou acabou o tempo, a luta começa.
   Várias lutas podem correr ao mesmo tempo. Os selos têm limite por dia, por conta */
const FILA_MS = 15e3,
  MAX_LUTAS = 8;

/* métodos do World */
export const ArenaSobrevivencia = {
  svEnvia(ws, o) {
    this.send(ws, { t: 'sv', ...o });
  },
  svInscritos(ab = this.svAb) {
    return ab ? this.all().filter(([, a]) => a.sv === ab && a.name) : [];
  },
  /* a luta em que a pessoa está, se ainda estiver acontecendo */
  svDe(uid) {
    for (const S of (this.svL || new Map()).values()) if (S.jogam.has(uid)) return S;
    return null;
  },
  async svInfo(ws, a) {
    this.svEnvia(ws, {
      k: 'info',
      aberta: this.svAb || 0,
      n: this.svInscritos().length,
      dentro: !!(this.svAb && a.sv === this.svAb),
      lutas: (this.svL || new Map()).size,
      hoje: await this.svHoje(a.uid),
      agora: Date.now(),
    });
  },
  /* selos que a conta já ganhou hoje na arena (soma de todos os personagens, até os apagados) */
  async svHoje(uid) {
    const r = await this.env.DB.prepare(
      "SELECT SUM(json_extract(srv, '$.fe.sv[1]')) AS n FROM chars WHERE user_id = ? AND json_extract(srv, '$.fe.sv[0]') = ?",
    )
      .bind(uid, diaBR(Date.now()))
      .first();
    return (r && +r.n) || 0;
  },
  async svAbre(t0) {
    if (this.svAb) return;
    this.svAb = t0;
    await this.ctx.storage.put('svab', t0);
    clearTimeout(this.svRel);
    this.svRel = setTimeout(
      () => this.svHora(Date.now() + 1500).catch(e => this.falha('sobrevivencia fila', e)),
      Math.max(0, t0 - Date.now()),
    );
  },
  /* chamado pelo relógio da fila e pelo despertador (se o servidor reiniciou no meio) */
  async svHora(t) {
    if (this.svAb && t >= this.svAb - 1500) await this.svComeca(Date.now());
  },
  svAgenda(t, L) {
    if (this.svAb) L.push(this.svAb);
  },
  async svComeca(t) {
    const t0 = this.svAb;
    if (!t0) return;
    this.svAb = 0;
    clearTimeout(this.svRel);
    await this.ctx.storage.delete('svab');
    /* a lista é feita depois da espera: ninguém entra em outra coisa no meio */
    const vistos = new Set(),
      L = this.svInscritos(t0)
        /* quem está numa expedição ou noutra luta não é puxado */
        .filter(([, a]) => this.podeEvento(a) && !vistos.has(a.uid) && vistos.add(a.uid))
        .slice(0, SV.vagas);
    /* quem estava ocupado na hora sai da fila de verdade: antes ficava marcado como inscrito numa luta que já tinha começado */
    for (const [w, a] of this.svInscritos(t0))
      if (!L.some(([, b]) => b.uid === a.uid)) {
        delete a.sv;
        w.serializeAttachment(a);
        this.svEnvia(w, { k: 'no', erro: 'A luta começou sem você: você estava em outra partida.' });
      }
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
    this.svL = this.svL || new Map();
    const S = { id: 'sv' + semente, m, t0, jogam, looks, semente };
    this.svL.set(S.id, S);
    for (const [w, a] of L) this.largaFilas(w, a, '');
    this.ejComeca([...jogam].map(([u, q]) => [u, q.cid]));
    for (const [w, a] of L) this.svEnvia(w, this.svIni(S, a.uid));
    if (!this.svT) this.svT = setInterval(() => this.svPasso(), 100);
  },
  /* tudo o que o jogo precisa para montar a arena (no começo e se a pessoa voltar) */
  svIni(S, uid) {
    const m = S.m,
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
  svSai(S, uid) {
    const p = S.m.P.get(uid);
    S.jogam.delete(uid);
    if (p) p.bot = 1;
    if (!S.jogam.size) this.svL.delete(S.id);
  },
  svPasso() {
    const socks = this.all(),
      t = Date.now();
    for (const S of this.svL.values()) {
      try {
        S.m.passo(t);
        const s = JSON.stringify({ t: 'sv', k: 'f', ...S.m.foto() });
        let gente = 0;
        for (const [w, a] of socks)
          if (S.jogam.has(a.uid) && a.name) {
            gente++;
            try {
              this.conta('saem');
              w.send(s);
            } catch (e) {}
          }
        /* todo mundo saiu: a luta acaba sem prêmio */
        S.vazio = gente ? 0 : S.vazio || t;
        if (S.m.fim) {
          this.svL.delete(S.id);
          this.svFim(S).catch(e => this.falha('sobrevivencia fim', e));
        } else if (S.vazio && t - S.vazio > 30e3) this.svL.delete(S.id);
      } catch (e) {
        this.falha('sobrevivencia', e);
        this.svL.delete(S.id);
        this.quebrou(S);
      }
    }
    if (!this.svL.size) {
      clearInterval(this.svT);
      this.svT = null;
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
            /* selos: até SV.selosDia por dia somando a conta toda; depois disso a luta ainda dá experiência e ouro */
            selos = Math.max(0, Math.min(pr.selos, SV.selosDia - (await this.svHoje(q.id)))),
            fe = await this.festaDa({ uid: q.id, cid: j.cid }, selos, 'sobre', q.pos === 1, S.id, diaBR(Date.now()));
          if (fe) {
            r.selos = selos;
            r.hoje = await this.svHoje(q.id);
            r.fe = fe;
            r.cid = j.cid;
            /* v158: XP e ouro como nos outros eventos (uns 5% do que a dungeon dá no mesmo tempo). Antes era meio nível por luta,
               sem limite, até contra bots */
            Object.assign(r, await this.rende(q.id, j.cid, q.seg * pr.vezes));
          }
        }
      } catch (e) {
        this.falha('sobrevivencia premio', e);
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
    const S = this.svDe(a.uid);
    if (m.k === 'in') {
      if (S) S.m.comando(a.uid, m);
      return;
    }
    if (m.k === 'entrar') {
      const nao = this.porqueNao(a);
      if (nao) return this.svEnvia(ws, { k: 'no', erro: nao });
      if (a.cid) {
        if ((this.svL || new Map()).size >= MAX_LUTAS)
          return this.svEnvia(ws, { k: 'no', erro: 'Todas as arenas estão ocupadas. Tente daqui a pouco.' });
        /* a cada entrada nova a fila espera por mais gente, sem passar do primeiro horário marcado */
        if (!this.svAb) await this.svAbre(t + FILA_MS);
        a.sv = this.svAb;
        save();
        this.largaFilas(ws, a, 'sv');
        const L = this.svInscritos();
        if (L.length >= SV.vagas) return this.svComeca(t);
        for (const [w, b] of L) if (w !== ws) await this.svInfo(w, b);
        await this.agenda();
      }
    } else if (m.k === 'sair') {
      delete a.sv;
      save();
    } else if (m.k === 'larga') {
      /* saiu no meio da luta: vira bot e não recebe prêmio */
      if (S) this.svSai(S, a.uid);
      return;
    }
    await this.svInfo(ws, a);
    if (m.k === 'quero') {
      const r = await this.ctx.storage.get('svr' + a.uid);
      if (r && r.cid === a.cid) {
        await this.ctx.storage.delete('svr' + a.uid);
        this.svEnvia(ws, r);
      }
      /* caiu e voltou no meio da luta */
      if (S && (S.m.P.get(a.uid) || {}).vivo) this.svEnvia(ws, this.svIni(S, a.uid));
    }
  },
};
