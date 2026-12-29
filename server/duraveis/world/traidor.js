/* O Traidor (v145). A partida inteira roda aqui. Cada pessoa recebe uma foto só do que o personagem dela vê, e o
   papel de cada um não sai do servidor antes da hora: nem mexendo no jogo dá para descobrir. */
import { TR, Traidor } from '../../../client/src/compartilhado/traidor-motor.js';
import { diaBR } from '../../comum/numeros.js';
import { clip } from '../../comum/texto.js';

const FILA_MS = 30e3, // com gente suficiente, espera isto por mais jogadores
  FILA_MAX = 75e3,
  CHAMA_MS = 8 * 60e3,
  MAX_JOGOS = 6;

/* métodos do World */
export const TraidorMundo = {
  trEnvia(ws, o) {
    this.send(ws, { t: 'tr', ...o });
  },
  trDe(uid) {
    for (const S of (this.trL || new Map()).values()) if (S.jogam.has(uid)) return S;
    return null;
  },
  trFila() {
    const vistos = new Set();
    return this.all().filter(([, a]) => a.tr && a.name && !vistos.has(a.uid) && vistos.add(a.uid));
  },
  async trHoje(uid) {
    const r = await this.env.DB.prepare(
      "SELECT SUM(json_extract(srv, '$.fe.tr[1]')) AS n FROM chars WHERE user_id = ? AND json_extract(srv, '$.fe.tr[0]') = ?",
    )
      .bind(uid, diaBR(Date.now()))
      .first();
    return (r && +r.n) || 0;
  },
  async trInfo(ws, a, hoje) {
    const L = this.trFila();
    this.trEnvia(ws, {
      k: 'info',
      fila: L.map(([, b]) => [b.name, b.cls]),
      dentro: !!a.tr,
      em: this.trT0 ? Math.max(0, this.trT0 - Date.now()) : 0,
      ...(hoje ? { hoje: await this.trHoje(a.uid) } : {}),
    });
  },
  async trMuda() {
    const L = this.trFila(),
      t = Date.now();
    if (L.length >= TR.max) return this.trComeca();
    if (L.length >= TR.min) {
      if (!this.trT0) {
        this.trT0 = t + FILA_MS;
        this.trLim = t + FILA_MAX;
      } else this.trT0 = Math.min(this.trLim, Math.max(this.trT0, t + 15e3)); // chegou mais um: dá tempo de vir outro
      clearTimeout(this.trRel);
      this.trRel = setTimeout(() => this.trComeca().catch(e => this.falha('traidor começo', e)), this.trT0 - t);
    } else {
      clearTimeout(this.trRel);
      this.trT0 = 0;
    }
    for (const [w, a] of L) await this.trInfo(w, a);
  },
  async trComeca() {
    clearTimeout(this.trRel);
    this.trT0 = 0;
    const L = this.trFila()
      .filter(([, a]) => this.podeEvento(a))
      .slice(0, TR.max);
    if (L.length < TR.min) return this.trMuda();
    this.trL = this.trL || new Map();
    if (this.trL.size >= MAX_JOGOS) {
      /* tudo cheio: tenta de novo daqui a pouco. Antes a fila ficava parada até alguém entrar */
      this.trT0 = Date.now() + 15e3;
      this.trRel = setTimeout(() => this.trComeca().catch(e => this.falha('traidor começo', e)), 15e3);
      for (const [w, a] of L) await this.trInfo(w, a);
      return;
    }
    /* número tirado do sorteio seguro: a semente nunca é mandada, porque dela dá para calcular os papéis */
    const m = new Traidor(1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 2147483646)),
      S = { id: 'tr' + crypto.randomUUID().slice(0, 12), m, jogam: new Map(), looks: {}, falas: 0 };
    for (const [w, a] of L) {
      m.entra(a.uid, a.name, a.cls);
      S.jogam.set(a.uid, a.cid || '');
      S.looks[a.uid] = (this.info.get(a.uid) || {}).look || null;
      delete a.tr;
      w.serializeAttachment(a);
      this.largaFilas(w, a, '');
    }
    m.inicia(Date.now());
    this.trL.set(S.id, S);
    this.ejComeca(S.jogam);
    for (const [w, a] of L) this.trEnvia(w, this.trIni(S, a.uid));
    if (!this.trT) this.trT = setInterval(() => this.trPasso(), 100);
  },
  trIni(S, uid) {
    return {
      k: 'ini',
      eu: uid,
      P: S.m.gente().map(p => [p.id, p.nome, p.cls, S.looks[p.id] || null]),
      ...S.m.comeco(uid),
    };
  },
  trPasso() {
    const socks = this.all(),
      t = Date.now();
    for (const S of this.trL.values()) {
      try {
        S.m.passo(t);
        const meus = socks.filter(([, a]) => a.name && S.jogam.has(a.uid));
        for (const [w, a] of meus) this.trEnvia(w, { k: 'f', ...S.m.foto(a.uid) });
        for (const [para, o] of S.m.limpaPasso())
          for (const [w, a] of meus) if (!para || a.uid === para) this.trEnvia(w, { ...o, k: 'av', q: o.k });
        /* sumiu da conexão por 25 s: conta como quem saiu */
        S.aus = S.aus || new Map();
        for (const uid of S.jogam.keys()) {
          if (meus.some(([, a]) => a.uid === uid)) S.aus.delete(uid);
          else if (!S.aus.has(uid)) S.aus.set(uid, t);
          else if (t - S.aus.get(uid) > 25e3) this.trSai(S, uid);
        }
        if (S.m.fim) {
          this.trL.delete(S.id);
          this.trFim(S).catch(e => this.falha('traidor fim', e));
        } else if (!S.jogam.size) this.trL.delete(S.id);
      } catch (e) {
        this.falha('traidor', e);
        this.trL.delete(S.id);
        this.quebrou(S);
      }
    }
    if (!this.trL.size) {
      clearInterval(this.trT);
      this.trT = null;
    }
  },
  trSai(S, uid) {
    S.jogam.delete(uid);
    S.m.abandona(uid);
  },
  async trFim(S) {
    const F = S.m.fim,
      /* partida que acabou rápido demais (combinada ou com gente saindo) não paga */
      curta = F.jogou < 45e3,
      L = F.L.map(p => [p.id, p.nome, p.papel, p.vivo, p.expulso, p.feito, p.derrubou, p.saiu]);
    for (const q of F.L) {
      const cid = S.jogam.get(q.id);
      if (cid == null) continue;
      const r = { k: 'fim', quem: F.quem, por: F.por, eu: q.id, venceu: q.venceu, L, selos: 0 };
      try {
        if (q.valeu && cid && !curta) {
          const quer = q.venceu ? TR.selosVence : TR.selosPerde,
            s = Math.max(0, Math.min(quer, TR.selosDia - (await this.trHoje(q.id)))),
            fe = await this.festaDa(
              { uid: q.id, cid },
              s,
              q.papel ? 'trt' : 'trg',
              q.venceu,
              S.id,
              diaBR(Date.now()),
              'tr',
            );
          if (fe)
            Object.assign(r, {
              fe,
              selos: s,
              cid,
              hoje: await this.trHoje(q.id),
              ...(await this.rende(q.id, cid, F.jogou / 1000)),
            });
        } else r.curta = curta ? 1 : 0;
      } catch (e) {
        this.falha('traidor premio', e);
      }
      await this.entregaEv(q.id, { t: 'tr', ...r }).catch(e => this.falha('traidor entrega', e));
    }
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensTraidor = {
  async tr({ ws, a, m, t, save }) {
    if (!a.name) return;
    const S = this.trDe(a.uid);
    if (['in', 'usa', 'bate', 'runa', 'poder', 'voto'].includes(m.k)) {
      if (S) S.m.comando(a.uid, { k: m.k, x: m.x, y: m.y, px: m.px, py: m.py, v: m.v });
      return;
    }
    if (m.k === 'fala') {
      if (!S) return;
      const p = S.m.P.get(a.uid),
        reu = S.m.fase !== 'jogo' && S.m.fase !== 'papel';
      /* vivos só conversam na reunião; fantasmas conversam entre si a qualquer hora */
      if (!p || (p.vivo && !reu)) return;
      const txt = clip(m.x, 140)
        .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ')
        .trim();
      if (!txt || !(await this.podeFalar(ws, a, txt, t))) return;
      for (const [w, b] of this.all()) {
        const q = S.jogam.has(b.uid) && S.m.P.get(b.uid);
        if (q && (p.vivo || !q.vivo)) this.trEnvia(w, { k: 'fala', de: a.uid, x: txt, m: p.vivo ? 0 : 1 });
      }
      await this.remember(a, 'traidor', txt);
      return;
    }
    if (m.k === 'larga') {
      if (S) this.trSai(S, a.uid);
      return;
    }
    if (m.k === 'entrar') {
      if (a.tr || !a.cid) return;
      const nao = this.porqueNao(a);
      if (nao) return this.trEnvia(ws, { k: 'no', erro: nao });
      a.tr = 1;
      save();
      this.largaFilas(ws, a, 'tr');
      await this.trInfo(ws, a, 1);
      await this.trMuda();
      /* chama quem está no jogo: uma vez a cada 8 minutos, e nunca em nome de quem está invisível */
      if (!a.fan && t - (this.trCh || 0) > CHAMA_MS && this.trFila().length < TR.min) {
        this.trCh = t;
        for (const [w, b] of this.all())
          if (b.uid !== a.uid && b.name && !b.tr && this.podeEvento(b)) this.trEnvia(w, { k: 'chama', de: a.name });
      }
      return;
    }
    if (m.k === 'sair') {
      if (!a.tr) return;
      delete a.tr;
      save();
      await this.trInfo(ws, a);
      await this.trMuda();
      return;
    }
    if (m.k === 'quero') {
      await this.trInfo(ws, a, 1);
      if (S) this.trEnvia(ws, this.trIni(S, a.uid)); // caiu e voltou no meio
    }
  },
};
