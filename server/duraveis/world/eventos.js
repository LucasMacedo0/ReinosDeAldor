/* Eventos: o jogo manda os pontos; o servidor confere, junta a colocação e entrega os selos. */
import { teima } from '../../comum/teima.js';
import { EV_CIDADE, EV_GRANDE_P, EV_TIPOS, evHora, evPremio, evRende } from '../../regras.js';
import { clip } from '../../comum/texto.js';

/* métodos do World */
export const Eventos = {
  evDe(id, t) {
    if (this.evx && this.evx.id === id) return this.evx;
    for (const q of [t, t - 60e3]) {
      const e = evHora(q);
      if (e.id === id && !e.g) return e;
    }
    return null;
  },
  evLista(id) {
    return this.all()
      .filter(([, b]) => b.ev && b.ev[0] === id)
      .sort((x, y) => y[1].ev[1] - x[1].ev[1]);
  },
  async evFim(id, t) {
    const e = this.evDe(id, t);
    if (!e || t < e.fim + 1800) return;
    const L = this.evLista(id).filter(([, b]) => !b.ev[2]);
    if (!L.length) return;
    for (const [w, b] of L) {
      b.ev[2] = 1;
      if (w) w.serializeAttachment(b);
    }
    const top = L.slice(0, 10).map(([, b]) => [b.name, b.ev[1]]);
    await Promise.all(
      L.map(async ([w, b], i) => {
        const r = evPremio(e.k, b.ev[1], i + 1, L.length),
          fe = await this.festaDa(b, r.s, e.k, i === 0 && L.length > 1, id);
        if (!fe) return;
        this.tpDe([b.uid], 'evento', e.k).catch(() => {});
        const g = await this.rende(b.uid, b.cid, (EV_TIPOS[e.k].dur * Math.min(1, b.ev[1] / EV_TIPOS[e.k].meta)) | 0);
        if (r.f) await this.doa(b.uid, r.f * 10);
        if (w)
          this.send(w, {
            t: 'evfim',
            id,
            k: e.k,
            p: b.ev[1],
            pos: i + 1,
            n: L.length,
            s: r.s,
            f: r.f,
            L: top,
            fe,
            cid: b.cid,
            ...g,
          });
      }),
    );
  },
  /* soma os selos no banco (chars.srv.fe). k = tipo do evento; vazio nos eventos grandes */
  async festaDa(b, s, k, venceu, ev, diaSv, campo = 'sv') {
    if (!b.cid) return null;
    try {
      /* v153: só grava se ninguém mexeu nos selos desde a leitura (dois eventos acabando juntos perdiam um dos prêmios) */
      for (let vez = 0; vez < 4; vez++) {
        const r = await teima(() =>
          this.env.DB.prepare(
            "SELECT json_extract(srv, '$.fe') AS fe FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
          )
            .bind(b.uid, b.cid)
            .first(),
        );
        if (!r) return null;
        let fe = { s: 0, n: 0, w: {} };
        try {
          fe = { ...fe, ...JSON.parse(r.fe || '{}') };
        } catch (e) {}
        if (ev) {
          if ((fe.u || []).includes(ev)) return null;
          fe.u = [...(fe.u || []), ev].slice(-6);
        }
        fe.s += s;
        /* arena de sobrevivência (sv) e O Traidor (tr): selos do dia, para o limite diário */
        if (diaSv)
          fe[campo] = [diaSv, (Array.isArray(fe[campo]) && fe[campo][0] === diaSv ? +fe[campo][1] || 0 : 0) + s];
        fe.n++;
        if (k && venceu) fe.w[k] = (fe.w[k] || 0) + 1;
        const up = await this.env.DB.prepare(
          "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.fe', json(?)) WHERE user_id = ? AND id = ? AND COALESCE(json_extract(srv, '$.fe'), '') = ?",
        )
          .bind(JSON.stringify(fe), b.uid, b.cid, r.fe || '')
          .run();
        if (up.meta.changes) return fe;
      }
      return null;
    } catch (e) {
      this.falha('festa', e);
      return null;
    }
  },
  /* v154: todo evento dá um pouco de experiência e ouro, pelo nível salvo e pelo tempo jogado. Fica guardado como prêmio
     (grants): a conferência do salvamento aceita exatamente isso, uma vez */
  async rende(uid, cid, seg) {
    if (!cid || !(seg > 0)) return {};
    try {
      const r = await teima(() =>
        this.env.DB.prepare('SELECT lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
          .bind(uid, cid)
          .first(),
      );
      if (!r) return {};
      const v = evRende(r.lvl, seg);
      if (!v.xp && !v.ouro) return {};
      await teima(() =>
        this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts, cid, xp) VALUES (?, ?, ?, ?, ?)')
          .bind(uid, v.ouro, Date.now(), cid, v.xp)
          .run(),
      );
      return v;
    } catch (e) {
      this.falha('evento: xp e ouro', e);
      return {};
    }
  },
  /* resultado de evento: quem estava sem conexão (ou com outro personagem) na hora recebe quando voltar. Sem isso a experiência e o
     ouro ficavam guardados e o jogo nunca somava */
  async entregaEv(uid, o) {
    let foi = 0;
    for (const [w, a] of this.all())
      if (a.uid === uid && a.name) {
        this.send(w, o);
        if (!o.cid || a.cid === o.cid) foi = 1;
      }
    if (foi || !o.cid) return;
    await this.guardaEv(uid, o);
  },
  async guardaEv(uid, o) {
    const k = 'evp' + uid,
      L = ((await this.ctx.storage.get(k)) || []).filter(q => Date.now() - q.em < 7 * 864e5);
    L.push({ em: Date.now(), o: { ...o, tarde: 1 } });
    await this.ctx.storage.put(k, L.slice(-6));
  },
  /* v198: quem lutou até o fim e estava sem conexão (ou com outro personagem) bem no último segundo. L = [[conta, personagem], ...].
     Devolve [conta, personagem, nível, classe] de cada um que não vai ouvir o resultado agora */
  async faltam(L) {
    const aqui = new Set(this.all().map(([, a]) => a.uid + '|' + a.cid)),
      F = L.filter(([u, c]) => c && !aqui.has(u + '|' + c));
    if (!F.length) return [];
    const R = await teima(() =>
      this.env.DB.batch(
        F.map(([u, c]) =>
          this.env.DB.prepare(
            "SELECT lvl, json_extract(data, '$.cls') AS cls FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
          ).bind(u, c),
        ),
      ),
    );
    return F.map(([u, c], i) => [u, c, R[i].results[0]])
      .filter(q => q[2])
      .map(([u, c, r]) => [u, c, r.lvl || 1, r.cls]);
  },
  async evAtrasado(a, ws) {
    const k = 'evp' + a.uid,
      L = await this.ctx.storage.get(k);
    if (!L) return;
    const meu = L.filter(q => q.o.cid === a.cid),
      resto = L.filter(q => q.o.cid !== a.cid && Date.now() - q.em < 7 * 864e5);
    if (resto.length) await this.ctx.storage.put(k, resto);
    else await this.ctx.storage.delete(k);
    for (const q of meu) this.send(ws, q.o);
  },
  /* L = [[conta, personagem que lutou], ...]. O prêmio é de quem bateu: antes ia para o personagem que estivesse aberto no fim,
     e quem perdia a conexão no último golpe ficava sem nada */
  async festaGrande(L, k = 'chefe') {
    this.tpDe(
      L.map(q => q[0]),
      'evento',
      k,
    ).catch(() => {});
    for (const [uid, c] of L) {
      const cid = c || ((this.all().find(([, b]) => b.uid === uid && b.name) || [0, {}])[1].cid ?? '');
      if (!cid) continue;
      const fe = await this.festaDa({ uid, cid }, EV_GRANDE_P.s);
      if (!fe) continue;
      const o = { t: 'evg', s: EV_GRANDE_P.s, fe, cid, ...(await this.rende(uid, cid, 300)) };
      await this.entregaEv(uid, o).catch(e => this.falha('evento grande entrega', e));
    }
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensEventos = {
  async evp({ a, m, t, save }) {
    const id = clip(m.id, 24),
      e = this.evDe(id, t);
    if (!e || t < e.ini || t > e.fim + 1500 || !a.name || a.fan || (a.ev && a.ev[0] === id && a.ev[2])) return;
    /* os eventos da hora são na praça de Valdória: ponto só vale para quem está lá, e não no meio de outra partida */
    if (a.map !== 'c:' + EV_CIDADE || !this.podeEvento(a)) return;
    const Q = EV_TIPOS[e.k],
      quer = Math.floor(Math.max(0, Math.min(Q.max, 25 + ((t - e.ini) / 1000) * Q.ritmo, +m.p || 0)));
    /* o teto conta de quando a pessoa começou a pontuar (com 20 s de folga), e não do começo do evento: chegar no último
       segundo e dizer que fez tudo valia o prêmio cheio. Quem caiu e voltou continua de onde estava */
    let de = a.ev && a.ev[0] === id ? a.ev[3] || e.ini : 0;
    if (quer > 0 && !de) {
      const r = await this.ctx.storage.get('ep' + a.uid),
        meu = r && r.id === id && (!r.cid || r.cid === a.cid);
      de = Math.max(e.ini, t - 20e3 - (meu ? (r.v / Q.ritmo) * 1000 + Math.min(90e3, Math.max(0, t - r.t)) : 0));
    }
    const v = Math.floor(Math.min(quer, 25 + ((t - de) / 1000) * Q.ritmo));
    if (v > 0) {
      this.ejMarca(a, t);
      if (!a.ev || a.ev[0] !== id) await this.ctx.storage.delete('ep' + a.uid);
      a.ev = [id, v, 0, de];
      /* v197: guardado de tempos em tempos. Numa atualização do jogo a conexão cai sem aviso, e os pontos iam embora com ela */
      const G = (this.epG = this.epG || new Map());
      if (t - (G.get(a.uid) || 0) > 15e3) {
        G.set(a.uid, t);
        if (G.size > 600) G.delete(G.keys().next().value);
        await this.ctx.storage.put('ep' + a.uid, { id, v, cid: a.cid || '', t });
      }
    } else if (a.ev) a.ev[1] = 0;
    save();
    if (t - (this.evt || 0) > 1200) {
      this.evt = t;
      const L = this.evLista(id),
        top = L.slice(0, 5).map(([, b]) => [b.name, b.ev[1]]);
      L.forEach(([w], i) => this.send(w, { t: 'evt', id, L: top, pos: i + 1, n: L.length }));
    }
  },
  async evf({ m, t }) {
    await this.evFim(clip(m.id, 24), t);
  },
};
