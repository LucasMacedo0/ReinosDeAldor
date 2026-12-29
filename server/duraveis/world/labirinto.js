/* O Labirinto Vivo (v152). A partida inteira roda aqui. As paredes nascem de um número secreto e o jogo só recebe as
   casas que o grupo já viu e os bichos que estão à vista: nem mexendo no jogo dá para ver o mapa inteiro. */
import { LV, Labirinto } from '../../../client/src/compartilhado/labirinto-motor.js';
import { coSemana } from '../../../client/src/compartilhado/comitiva-motor.js';
import { diaBR } from '../../comum/numeros.js';
import { freio } from '../../servicos/limites.js';

const MAX_JOGOS = 10,
  CONVITE = 25e3,
  PLACAR = 10;

/* métodos do World */
export const LabirintoMundo = {
  lbEnvia(ws, o) {
    this.send(ws, { t: 'lb', ...o });
  },
  lbDe(uid) {
    for (const S of (this.lbL || new Map()).values()) if (S.jogam.has(uid)) return S;
    return null;
  },
  async lbHoje(uid) {
    const r = await this.env.DB.prepare(
      "SELECT SUM(json_extract(srv, '$.fe.lb[1]')) AS n FROM chars WHERE user_id = ? AND json_extract(srv, '$.fe.lb[0]') = ?",
    )
      .bind(uid, diaBR(Date.now()))
      .first();
    return (r && +r.n) || 0;
  },
  /* placar da semana: { w, s: sozinhos, g: grupos }, cada linha [chave, nomes, tempo] */
  async lbPlacar() {
    const w = coSemana(Date.now());
    if (!this.lbR) this.lbR = (await this.ctx.storage.get('lbr')) || { w, s: [], g: [] };
    if (this.lbR.w !== w) this.lbR = { w, s: [], g: [], ant: { s: this.lbR.s.slice(0, 3), g: this.lbR.g.slice(0, 3) } };
    return this.lbR;
  },
  async lbMarca(F, jogam) {
    const R = await this.lbPlacar(),
      G = F.L.filter(p => p.valeu && jogam.has(p.id));
    if (!G.length) return 0;
    const L = F.n === 1 ? R.s : R.g,
      ch = G.map(p => p.id)
        .sort((a, b) => a - b)
        .join('-'),
      i = L.findIndex(q => q[0] === ch);
    if (i >= 0 && L[i][2] <= F.tempo) return 0;
    if (i >= 0) L.splice(i, 1);
    const novo = [ch, G.map(p => p.nome), F.tempo];
    L.push(novo);
    L.sort((a, b) => a[2] - b[2]);
    L.length = Math.min(L.length, 30);
    await this.ctx.storage.put('lbr', R);
    return L.indexOf(novo) + 1;
  },
  async lbInfo(ws, a) {
    const R = await this.lbPlacar(),
      lista = L => L.slice(0, PLACAR).map(q => [q[1], q[2], q[0].split('-').includes(String(a.uid)) ? 1 : 0]);
    this.lbEnvia(ws, {
      k: 'info',
      hoje: await this.lbHoje(a.uid),
      grupo: a.party ? this.lbTurma(a).length : 0,
      s: lista(R.s),
      g: lista(R.g),
    });
  },
  /* quem do grupo pode ir agora */
  lbTurma(a) {
    const v = new Set();
    return this.all().filter(
      ([, b]) =>
        b.party &&
        b.party === a.party &&
        b.name &&
        b.cid &&
        !b.fan &&
        this.podeEvento(b) &&
        !v.has(b.uid) &&
        v.add(b.uid),
    );
  },
  lbComeca(L) {
    this.lbL = this.lbL || new Map();
    if (this.lbL.size >= MAX_JOGOS) {
      for (const [w] of L) this.lbEnvia(w, { k: 'no', erro: 'O labirinto está cheio agora. Tente daqui a pouco.' });
      return;
    }
    /* número tirado do sorteio seguro e nunca mandado: dele sairia o mapa inteiro */
    const m = new Labirinto(1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 2147483646)),
      S = { id: 'lb' + crypto.randomUUID().slice(0, 12), m, jogam: new Map(), looks: {}, aus: new Map() };
    for (const [w, a] of L) {
      m.entra(a.uid, a.name, a.cls);
      S.jogam.set(a.uid, a.cid || '');
      S.looks[a.uid] = (this.info.get(a.uid) || {}).look || null;
      this.largaFilas(w, a, 'lb');
    }
    m.inicia(Date.now());
    this.lbL.set(S.id, S);
    this.ejComeca(S.jogam);
    for (const [w, a] of L) this.lbEnvia(w, this.lbIni(S, a.uid));
    if (!this.lbT) this.lbT = setInterval(() => this.lbPasso(), 100);
  },
  lbIni(S, uid) {
    return {
      k: 'ini',
      eu: uid,
      P: [...S.m.P.values()].filter(p => !p.saiu).map(p => [p.id, p.nome, p.cls, S.looks[p.id] || null]),
      ...S.m.comeco(),
    };
  },
  lbPasso() {
    const socks = this.all(),
      t = Date.now();
    for (const S of this.lbL.values()) {
      try {
        S.m.passo(t);
        const meus = socks.filter(([, a]) => a.name && S.jogam.has(a.uid));
        for (const [w, a] of meus) this.lbEnvia(w, { k: 'f', ...S.m.foto(a.uid) });
        for (const [para, o] of S.m.limpaPasso())
          for (const [w, a] of meus) if (!para || a.uid === para) this.lbEnvia(w, { ...o, k: 'av', q: o.k });
        /* sumiu da conexão por 25 s: conta como quem saiu */
        for (const uid of S.jogam.keys()) {
          if (meus.some(([, a]) => a.uid === uid)) S.aus.delete(uid);
          else if (!S.aus.has(uid)) S.aus.set(uid, t);
          else if (t - S.aus.get(uid) > 25e3) this.lbSai(S, uid);
        }
        if (S.m.fim) {
          this.lbL.delete(S.id);
          this.lbFim(S).catch(e => this.falha('labirinto fim', e));
        } else if (!S.jogam.size) this.lbL.delete(S.id);
      } catch (e) {
        this.falha('labirinto', e);
        this.lbL.delete(S.id);
        this.quebrou(S);
      }
    }
    if (!this.lbL.size) {
      clearInterval(this.lbT);
      this.lbT = null;
    }
  },
  lbSai(S, uid) {
    S.jogam.delete(uid);
    S.m.abandona(uid);
  },
  async lbFim(S) {
    const F = S.m.fim;
    let lugar = 0;
    if (F.venceu)
      try {
        lugar = await this.lbMarca(F, S.jogam);
      } catch (e) {
        this.falha('labirinto placar', e);
      }
    for (const q of F.L) {
      const cid = S.jogam.get(q.id);
      if (cid == null) continue;
      const r = { k: 'fim', ...F, eu: q.id, lugar: q.valeu ? lugar : 0, selosG: F.selos, selos: 0 };
      try {
        if (q.valeu && cid) {
          const quer = F.venceu ? LV.selosVence : LV.selosPerde,
            s = Math.max(0, Math.min(quer, LV.selosDia - (await this.lbHoje(q.id)))),
            fe = await this.festaDa({ uid: q.id, cid }, s, 'lab', !!F.venceu, S.id, diaBR(Date.now()), 'lb');
          if (fe) Object.assign(r, { fe, selos: s, cid, ...(await this.rende(q.id, cid, F.tempo / 1000)) });
        }
      } catch (e) {
        this.falha('labirinto premio', e);
      }
      await this.entregaEv(q.id, { t: 'lb', ...r }).catch(e => this.falha('labirinto entrega', e));
    }
  },
  /* ---------- chamar o grupo ---------- */
  /* recusa o convite. Se foi quem chamou, desfaz o grupo */
  lbRecusa(uid) {
    for (const C of (this.lbC || new Map()).values()) {
      if (!C.quem.has(uid)) continue;
      const L = this.all().filter(([, b]) => C.quem.has(b.uid) && (C.dono === uid || b.uid === uid));
      for (const [w] of L) this.lbEnvia(w, { k: 'fechou' });
      if (C.dono === uid) {
        clearTimeout(C.rel);
        this.lbC.delete(C.party);
        continue;
      }
      C.quem.delete(uid);
      if ([...C.quem.values()].every(z => z.ok)) this.lbVai(C);
      else this.lbLista(C);
    }
  },
  lbLista(C) {
    const L = this.all().filter(([, b]) => C.quem.has(b.uid));
    for (const [w] of L)
      this.lbEnvia(w, {
        k: 'sala',
        dono: C.dono,
        em: Math.max(0, C.ate - Date.now()),
        L: [...C.quem].map(([u, q]) => [u, q.n, q.ok]),
      });
  },
  lbVai(C) {
    clearTimeout(C.rel);
    (this.lbC || new Map()).delete(C.party);
    const v = new Set(),
      L = this.all().filter(
        ([, b]) =>
          b.name &&
          b.cid &&
          (C.quem.get(b.uid) || {}).ok &&
          b.party === C.party &&
          this.podeEvento(b) &&
          !v.has(b.uid) &&
          v.add(b.uid),
      );
    for (const [w, b] of this.all()) if (C.quem.has(b.uid) && !v.has(b.uid)) this.lbEnvia(w, { k: 'fechou' });
    if (L.length) this.lbComeca(L.slice(0, LV.max));
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador) */
export const mensagensLabirinto = {
  async lb({ ws, a, m, t }) {
    if (!a.name) return;
    const S = this.lbDe(a.uid);
    if (m.k === 'in' || m.k === 'usa' || m.k === 'bate') {
      if (S) S.m.comando(a.uid, { k: m.k, x: m.x, y: m.y, px: m.px, py: m.py }, t);
      return;
    }
    if (m.k === 'larga') {
      if (S) this.lbSai(S, a.uid);
      return;
    }
    this.lbC = this.lbC || new Map();
    const C = a.party && this.lbC.get(a.party);
    if (m.k === 'so' || m.k === 'grupo') {
      if (!a.cid) return;
      const nao = this.porqueNao(a);
      if (nao) return this.lbEnvia(ws, { k: 'no', erro: nao });
      if (freio('lb' + a.uid, 1, 4000))
        return this.lbEnvia(ws, { k: 'no', erro: 'Espere um instante e tente de novo.' });
      if (m.k === 'so') return this.lbComeca([[ws, a]]);
      const L = this.lbTurma(a);
      if (!a.party || L.length < 2) return this.lbEnvia(ws, { k: 'no', erro: 'Ninguém do seu grupo pode ir agora.' });
      if (C) return;
      const N = {
        party: a.party,
        dono: a.uid,
        ate: t + CONVITE,
        /* quem chamou vem primeiro: em grupo cheio ele podia ficar de fora da própria partida */
        quem: new Map(
          [[ws, a], ...L.filter(([, b]) => b.uid !== a.uid)]
            .slice(0, LV.max)
            .map(([, b]) => [b.uid, { n: b.name, ok: b.uid === a.uid ? 1 : 0 }]),
        ),
      };
      this.largaFilas(ws, a, 'lb');
      this.lbC.set(a.party, N);
      N.rel = setTimeout(() => {
        try {
          this.lbVai(N);
        } catch (e) {
          this.falha('labirinto grupo', e);
        }
      }, CONVITE);
      for (const [w, b] of L) if (b.uid !== a.uid && N.quem.has(b.uid)) this.lbEnvia(w, { k: 'chama', de: a.name });
      this.lbLista(N);
      return;
    }
    if (m.k === 'vou' || m.k === 'nao') {
      const q = C && C.quem.get(a.uid);
      if (!q) return;
      if (m.k === 'nao') return this.lbRecusa(a.uid);
      const nao = this.porqueNao(a);
      if (nao) return this.lbEnvia(ws, { k: 'no', erro: nao });
      q.ok = 1;
      this.largaFilas(ws, a, 'lb');
      if ([...C.quem.values()].every(z => z.ok)) return this.lbVai(C);
      this.lbLista(C);
      return;
    }
    if (m.k === 'ja') {
      if (C && C.dono === a.uid) this.lbVai(C);
      return;
    }
    if (m.k === 'quero') {
      await this.lbInfo(ws, a);
      if (S) this.lbEnvia(ws, this.lbIni(S, a.uid)); // caiu e voltou no meio
    }
  },
};
