/* A Muralha (v155). A partida inteira roda aqui: o jogo só manda para onde anda, se está atacando e o que quer fazer
   onde está. Posição, material, conserto, onda e prêmio são decididos pelo servidor. */
import { MU, Muralha, muSelos } from '../../../client/src/compartilhado/muralha-motor.js';
import { coSemana } from '../../../client/src/compartilhado/comitiva-motor.js';
import { diaBR } from '../../comum/numeros.js';
import { freio } from '../../servicos/limites.js';

const MAX_JOGOS = 8,
  CONVITE = 25e3,
  PLACAR = 8;

/* métodos do World */
export const MuralhaMundo = {
  muEnvia(ws, o) {
    this.send(ws, { t: 'mu', ...o });
  },
  muDe(uid) {
    for (const S of (this.muL || new Map()).values()) if (S.jogam.has(uid)) return S;
    return null;
  },
  async muHoje(uid) {
    const r = await this.env.DB.prepare(
      "SELECT SUM(json_extract(srv, '$.fe.mu[1]')) AS n FROM chars WHERE user_id = ? AND json_extract(srv, '$.fe.mu[0]') = ?",
    )
      .bind(uid, diaBR(Date.now()))
      .first();
    return (r && +r.n) || 0;
  },
  /* placar da semana: { w, L: [chave, nomes, onda, chama, tempo] } */
  async muPlacar() {
    const w = coSemana(Date.now());
    if (!this.muR) this.muR = (await this.ctx.storage.get('mur')) || { w, L: [] };
    if (this.muR.w !== w) this.muR = { w, L: [] };
    return this.muR;
  },
  async muMarca(F, jogam) {
    const R = await this.muPlacar(),
      G = F.L.filter(p => p.valeu && jogam.has(p.id));
    if (!G.length || F.onda < 1) return 0;
    const ch = G.map(p => p.id)
        .sort((a, b) => a - b)
        .join('-'),
      novo = [ch, G.map(p => p.nome), F.onda, F.chama, F.tempo],
      ordem = (a, b) => b[2] - a[2] || b[3] - a[3] || a[4] - b[4],
      i = R.L.findIndex(q => q[0] === ch);
    if (i >= 0) {
      if (ordem(R.L[i], novo) <= 0) return 0;
      R.L.splice(i, 1);
    }
    R.L.push(novo);
    R.L.sort(ordem);
    R.L.length = Math.min(R.L.length, 30);
    await this.ctx.storage.put('mur', R);
    return R.L.indexOf(novo) + 1;
  },
  async muInfo(ws, a) {
    const R = await this.muPlacar();
    this.muEnvia(ws, {
      k: 'info',
      hoje: await this.muHoje(a.uid),
      grupo: a.party ? this.muTurma(a).length : 0,
      L: R.L.slice(0, PLACAR).map(q => [q[1], q[2], q[3], q[4], q[0].split('-').includes(String(a.uid)) ? 1 : 0]),
    });
  },
  /* quem do grupo pode ir agora */
  muTurma(a) {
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
  muComeca(L) {
    this.muL = this.muL || new Map();
    if (this.muL.size >= MAX_JOGOS) {
      for (const [w] of L) this.muEnvia(w, { k: 'no', erro: 'Todas as muralhas estão ocupadas. Tente daqui a pouco.' });
      return;
    }
    const m = new Muralha(1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 2147483646)),
      S = { id: 'mu' + crypto.randomUUID().slice(0, 12), m, jogam: new Map(), looks: {}, aus: new Map() };
    for (const [w, a] of L) {
      m.entra(a.uid, a.name, a.cls, 0);
      S.jogam.set(a.uid, a.cid || '');
      S.looks[a.uid] = (this.info.get(a.uid) || {}).look || null;
      this.largaFilas(w, a, 'mu');
    }
    m.inicia(Date.now());
    this.muL.set(S.id, S);
    this.ejComeca(S.jogam);
    for (const [w, a] of L) this.muEnvia(w, this.muIni(S, a.uid));
    if (!this.muT) this.muT = setInterval(() => this.muPasso(), 100);
  },
  muIni(S, uid) {
    return {
      k: 'ini',
      eu: uid,
      falta: Math.max(0, S.m.t0 - Date.now()),
      P: [...S.m.P.values()].map(p => [p.id, p.nome, p.cls, p.bot, S.looks[p.id] || null, p.mhp]),
      ...S.m.situacao(),
    };
  },
  muPasso() {
    const socks = this.all(),
      t = Date.now();
    for (const S of this.muL.values()) {
      try {
        S.m.passo(t);
        const s = JSON.stringify({ t: 'mu', k: 'f', ...S.m.foto() }),
          aqui = new Set();
        for (const [w, a] of socks)
          if (a.name && S.jogam.has(a.uid)) {
            aqui.add(a.uid);
            try {
              this.conta('saem');
              w.send(s);
            } catch (e) {}
          }
        /* sumiu da conexão por 25 s: conta como quem saiu */
        for (const uid of S.jogam.keys()) {
          if (aqui.has(uid)) S.aus.delete(uid);
          else if (!S.aus.has(uid)) S.aus.set(uid, t);
          else if (t - S.aus.get(uid) > 25e3) this.muSai(S, uid);
        }
        if (S.m.fim) {
          this.muL.delete(S.id);
          this.muFim(S).catch(e => this.falha('muralha fim', e));
        } else if (!S.jogam.size) this.muL.delete(S.id);
      } catch (e) {
        this.falha('muralha', e);
        this.muL.delete(S.id);
        this.quebrou(S);
      }
    }
    if (!this.muL.size) {
      clearInterval(this.muT);
      this.muT = null;
    }
  },
  muSai(S, uid) {
    S.jogam.delete(uid);
    S.m.abandona(uid);
  },
  async muFim(S) {
    const F = S.m.fim;
    let lugar = 0;
    try {
      lugar = await this.muMarca(F, S.jogam);
    } catch (e) {
      this.falha('muralha placar', e);
    }
    for (const q of F.L) {
      const cid = S.jogam.get(q.id);
      if (cid == null) continue;
      const r = { k: 'fim', ...F, eu: q.id, lugar: q.valeu ? lugar : 0, quer: muSelos(F.onda, F.venceu), selos: 0 };
      try {
        if (q.valeu && cid) {
          const s = Math.max(0, Math.min(r.quer, MU.selosDia - (await this.muHoje(q.id)))),
            fe = await this.festaDa({ uid: q.id, cid }, s, 'mura', !!F.venceu, S.id, diaBR(Date.now()), 'mu');
          if (fe) Object.assign(r, { fe, selos: s, cid, ...(await this.rende(q.id, cid, F.tempo / 1000)) });
        }
      } catch (e) {
        this.falha('muralha premio', e);
      }
      await this.entregaEv(q.id, { t: 'mu', ...r }).catch(e => this.falha('muralha entrega', e));
    }
  },
  /* ---------- chamar o grupo ---------- */
  muLista(C) {
    for (const [w, b] of this.all())
      if (C.quem.has(b.uid))
        this.muEnvia(w, {
          k: 'sala',
          dono: C.dono,
          em: Math.max(0, C.ate - Date.now()),
          L: [...C.quem].map(([u, q]) => [u, q.n, q.ok]),
        });
  },
  muRecusa(uid) {
    for (const C of (this.muC || new Map()).values()) {
      if (!C.quem.has(uid)) continue;
      for (const [w, b] of this.all())
        if (C.quem.has(b.uid) && (C.dono === uid || b.uid === uid)) this.muEnvia(w, { k: 'fechou' });
      if (C.dono === uid) {
        clearTimeout(C.rel);
        this.muC.delete(C.party);
        continue;
      }
      C.quem.delete(uid);
      if ([...C.quem.values()].every(z => z.ok)) this.muVai(C);
      else this.muLista(C);
    }
  },
  muVai(C) {
    clearTimeout(C.rel);
    this.muC.delete(C.party);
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
    for (const [w, b] of this.all()) if (C.quem.has(b.uid) && !v.has(b.uid)) this.muEnvia(w, { k: 'fechou' });
    if (L.length) this.muComeca(L.slice(0, MU.max));
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador) */
export const mensagensMuralha = {
  async mu({ ws, a, m, t }) {
    if (!a.name) return;
    const S = this.muDe(a.uid);
    if (m.k === 'in') {
      if (S) S.m.comando(a.uid, { x: m.x, y: m.y, px: m.px, py: m.py, a: m.a, p: m.p });
      return;
    }
    if (m.k === 'faz') {
      const por = S && S.m.comando(a.uid, { f: String(m.f).slice(0, 12) });
      if (por && por !== 'nao') this.muEnvia(ws, { k: 'nf', por });
      return;
    }
    if (m.k === 'pronto') {
      if (S) S.m.comando(a.uid, { r: 1 });
      return;
    }
    if (m.k === 'larga') {
      if (S) this.muSai(S, a.uid);
      return;
    }
    this.muC = this.muC || new Map();
    const C = a.party && this.muC.get(a.party);
    if (m.k === 'so' || m.k === 'grupo' || m.k === 'vou') {
      if (!a.cid) return;
      const nao = this.porqueNao(a);
      if (nao) return this.muEnvia(ws, { k: 'no', erro: nao });
    }
    if (m.k === 'so' || m.k === 'grupo') {
      if (freio('mu' + a.uid, 1, 4000))
        return this.muEnvia(ws, { k: 'no', erro: 'Espere um instante e tente de novo.' });
      if (m.k === 'so') return this.muComeca([[ws, a]]);
      const L = this.muTurma(a);
      if (!a.party || L.length < 2) return this.muEnvia(ws, { k: 'no', erro: 'Ninguém do seu grupo pode ir agora.' });
      if (C) return;
      this.largaFilas(ws, a, 'mu');
      const N = {
        party: a.party,
        dono: a.uid,
        ate: t + CONVITE,
        quem: new Map(
          [[ws, a], ...L.filter(([, b]) => b.uid !== a.uid)]
            .slice(0, MU.max)
            .map(([, b]) => [b.uid, { n: b.name, ok: b.uid === a.uid ? 1 : 0 }]),
        ),
      };
      this.muC.set(a.party, N);
      N.rel = setTimeout(() => {
        try {
          this.muVai(N);
        } catch (e) {
          this.falha('muralha grupo', e);
        }
      }, CONVITE);
      for (const [w, b] of L) if (b.uid !== a.uid && N.quem.has(b.uid)) this.muEnvia(w, { k: 'chama', de: a.name });
      this.muLista(N);
    } else if (m.k === 'vou') {
      const q = C && C.quem.get(a.uid);
      if (!q) return;
      this.largaFilas(ws, a, 'mu');
      q.ok = 1;
      if ([...C.quem.values()].every(z => z.ok)) this.muVai(C);
      else this.muLista(C);
    } else if (m.k === 'nao') {
      if (C) this.muRecusa(a.uid);
    } else if (m.k === 'ja') {
      if (C && C.dono === a.uid) this.muVai(C);
    } else if (m.k === 'quero') {
      await this.muInfo(ws, a);
      if (S) this.muEnvia(ws, this.muIni(S, a.uid)); // caiu e voltou no meio
    }
  },
};
