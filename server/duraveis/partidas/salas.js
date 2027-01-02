/* Salas de espera da raide, do 5×5 e das quests: abrir, entrar, sair e começar. */
import { NIVEIS_RAIDE, QUESTS } from '../../regras.js';
import { criaFreio } from '../../comum/freio.js';

/* memória própria, separada da de servicos/limites.js */
const freio = criaFreio(1000);

/* métodos de Partidas */
export const Salas = {
  roomOf(uid) {
    for (const r of this.rooms.values()) if (r.mem.includes(uid)) return r;
    return null;
  },
  /* salas de teste (tst) só aparecem para o ADM */
  list(adm) {
    const A = new Map(this.w.all().map(([, a]) => [a.uid, a]));
    return [...this.rooms.values()]
      .filter(r => adm || !r.tst)
      .map(r => ({
        id: r.id,
        tst: r.tst ? 1 : 0,
        k: r.k,
        n: r.n,
        am: r.am,
        nv: r.nv,
        q: r.q,
        lead: r.mem[0],
        mem: r.mem.map(u => {
          const a = A.get(u) || {};
          return { id: u, name: a.name || '?', cls: a.cls, lvl: a.lvl };
        }),
      }));
  },
  push() {
    const L = this.list(0),
      LA = this.list(1);
    for (const [ws, a] of this.w.all())
      if (a.xl || this.roomOf(a.uid)) this.w.send(ws, { t: 'xs', rooms: a.adm ? LA : L });
  },
  /* cada mudança manda a lista inteira para todo mundo que está olhando */
  mexe(a) {
    return freio('m' + a.uid, 15, 10e3);
  },
  nivelRaide(v, max) {
    const L = NIVEIS_RAIDE.filter(n => n <= Math.max(50, max));
    return L.includes(+v) ? +v : L[L.length - 1];
  },
  leaveRoom(uid) {
    const r = this.roomOf(uid);
    if (!r) return;
    r.mem = r.mem.filter(u => u !== uid);
    if (!r.mem.length) this.rooms.delete(r.id);
  },
};

/* mensagens que chegam do jogo ("this" é Partidas). Devolver true = já tratada */
export const mensagensSalas = {
  async xl({ ws, a, t, save }) {
    if (freio('l' + a.uid, 12, 10e3)) return true; // abrir a janela lê os prêmios guardados
    a.xl = 1;
    save();
    this.w.send(ws, { t: 'xs', rooms: this.list(a.adm), premio: await this.premios(a.uid, t) });
    return true;
  },
  xu({ a, save }) {
    a.xl = 0;
    save();
    return true;
  },
  async ql({ ws, a }) {
    this.w.send(ws, { t: 'ql', e: await this.questEstado(a.uid, a.cid || '') });
    return true;
  },
  async qe({ ws, a, m, t, note }) {
    // entra sozinho (ou o ADM testando)
    const tst = !!(m.tst && a.adm),
      q = String(m.q),
      nao = this.questNao(a, q, !tst);
    if (nao) {
      note(nao);
      return true;
    }
    const pes = m.pes ? 1 : 0;
    if (pes && !tst) {
      const n2 = await this.pesadeloNao(a, q);
      if (n2) {
        note(n2);
        return true;
      }
    }
    /* cada entrada lê a ficha inteira no banco: entrar e sair sem parar gastava a cota de todo mundo */
    if (!tst && freio('qe' + a.uid, 5, 30e3)) {
      note('Você entrou várias vezes seguidas. Espere alguns segundos.');
      return true;
    }
    this.w.largaFilas(ws, a, '');
    await this.questStart({ mem: [a.uid], q, tst, pes, deco: tst && m.deco ? 1 : 0 }, t);
    return true;
  },
  async xc({ ws, a, m, t, save, note }) {
    if (m.k === 'quest') {
      const q = String(m.q),
        nao = this.questNao(a, q, 1);
      if (nao) {
        note(nao);
        return true;
      }
      const pes = m.pes ? 1 : 0;
      if (pes) {
        const n2 = await this.pesadeloNao(a, q);
        if (n2) {
          note(n2);
          return true;
        }
      }
      if (freio('x' + a.uid, 1, 8000)) {
        note('Espere alguns segundos para abrir outra sala.');
        return true;
      }
      this.w.largaFilas(ws, a, '');
      const id = 's' + t + a.uid;
      this.rooms.set(id, { id, k: 'quest', q, pes, n: 5, nv: QUESTS[q].nv, mem: [a.uid], t });
      a.xl = 1;
      save();
      this.push();
      for (const [w2, b] of this.w.all())
        if (b.uid !== a.uid && b.name && a.party && b.party === a.party)
          this.w.send(w2, { t: 'xn', from: a.name, k: 'quest', q, pes, id });
      return true;
    }
    if (this.w.ocupado(a)) {
      note('Termine a partida em que você está.');
      return true;
    }
    const k = m.k === 'batalha' ? 'batalha' : 'raide',
      n = k === 'batalha' ? 10 : m.n === 10 ? 10 : 5;
    const tst = !!m.tst && !!a.adm;
    if (m.tst && !a.adm) {
      note('Só o ADM abre sala de teste.');
      return true;
    }
    if (k === 'raide' && a.lvl < 50 && !tst) {
      note('A raide exige nível 50.');
      return true;
    }
    const nv = k === 'raide' ? this.nivelRaide(m.nv, tst ? 1e9 : a.lvl) : 0;
    if (freio('x' + a.uid, 1, 8000)) {
      note('Espere alguns segundos para abrir outra sala.');
      return true;
    }
    this.w.largaFilas(ws, a, '');
    if (!(await this.w.snapV(a, m.snap)) && !a.adm) {
      note('Espere o seu personagem ser salvo e tente de novo.');
      return true;
    }
    this.leaveRoom(a.uid);
    this.rooms.set('s' + t + a.uid, {
      id: 's' + t + a.uid,
      k,
      n,
      nv,
      tst,
      am: (!!m.am || tst) && k === 'batalha',
      mem: [a.uid],
      t,
    });
    this.push();
    for (const [w2, b] of this.w.all())
      if (b.uid !== a.uid && b.name && (!tst || b.adm))
        this.w.send(w2, {
          t: 'xn',
          from: a.name,
          k,
          n,
          nv,
          tst: tst ? 1 : 0,
          id: 's' + t + a.uid,
          gr: tst && a.party && b.party === a.party && !b.inst && !b.match && !this.roomOf(b.uid) ? 1 : 0,
        });
    return true;
  },
  async xj({ ws, a, m, note }) {
    if (this.mexe(a)) {
      note('Espere alguns segundos.');
      return true;
    }
    const r = this.rooms.get(String(m.id));
    if (!r || this.w.ocupado(a)) {
      note('Essa sala não existe mais.');
      return true;
    }
    if (r.tst && !a.adm) return true;
    if (r.mem.length >= r.n) {
      note('A sala está cheia.');
      return true;
    }
    if (r.k === 'raide' && a.lvl < 50 && !r.tst) {
      note('A raide exige nível 50.');
      return true;
    }
    if (r.k === 'quest') {
      const nao = this.questNao(a, r.q, 0);
      if (nao) {
        note(nao);
        return true;
      }
    }
    this.w.largaFilas(ws, a, '');
    if (!(await this.w.snapV(a, m.snap)) && !a.adm) {
      note('Espere o seu personagem ser salvo e tente de novo.');
      return true;
    }
    this.leaveRoom(a.uid);
    if (
      this.rooms.get(r.id) !== r ||
      r.mem.includes(a.uid) ||
      r.mem.length >= r.n ||
      (this.sock(a.uid) || [0, {}])[1].inst
    ) {
      note('Não deu para entrar nessa sala.');
      this.push();
      return true;
    }
    r.mem.push(a.uid);
    this.push();
    if (r.mem.length === r.n)
      for (const u of r.mem) this.to(u, { t: 'note', text: 'A sala está completa! O líder já pode começar.' });
    return true;
  },
  xq({ a }) {
    if (!this.roomOf(a.uid)) return true; // sair sem estar em sala nenhuma mandava a lista para todo mundo
    this.leaveRoom(a.uid);
    this.push();
    return true;
  },
  // o líder troca o nível do chefe
  xv({ a, m }) {
    const r = this.roomOf(a.uid);
    if (r && r.k === 'raide' && r.mem[0] === a.uid && !this.mexe(a)) {
      r.nv = this.nivelRaide(m.nv, r.tst ? 1e9 : a.lvl);
      this.push();
    }
    return true;
  },
  xk({ a, m }) {
    const r = this.roomOf(a.uid);
    if (r && r.mem[0] === a.uid && +m.id !== a.uid && r.mem.includes(+m.id)) {
      this.leaveRoom(+m.id);
      this.to(+m.id, { t: 'note', text: 'O líder tirou você da sala.' });
      this.push();
    }
    return true;
  },
  async xg({ a, t, note }) {
    const r = this.roomOf(a.uid);
    if (!r || r.mem[0] !== a.uid) return true;
    if (this.mexe(a)) return true;
    const antes = r.mem.length;
    r.mem = [...new Set(r.mem)].filter(u => {
      const s = this.sock(u);
      return s && !this.w.ocupado(s[1]) && (r.tst || r.k !== 'raide' || s[1].lvl >= 50);
    });
    if (r.mem.length < antes) this.push(); // alguém saiu da lista: a tela dos outros continuava mostrando a pessoa
    if (r.mem[0] !== a.uid) return true;
    /* alguém forte abria a sala da quest e saía antes de começar: os outros entravam sem ninguém do nível dela */
    if (r.k === 'quest' && !r.tst) {
      const nivel = u => (this.sock(u) || [0, {}])[1];
      if (!r.mem.some(u => nivel(u).adm || nivel(u).lvl >= QUESTS[r.q].nv)) {
        note(`${QUESTS[r.q].n} precisa de alguém no nível ${QUESTS[r.q].nv.toLocaleString('pt-BR')} no grupo.`);
        return true;
      }
      const n2 = r.pes ? await this.pesadeloNao(a, r.q) : '';
      if (n2) {
        note(n2);
        return true;
      }
    }
    const need = r.k === 'quest' ? 1 : r.am ? 2 : r.n,
      n = r.mem.length;
    if (!this.teste && !r.tst && (n < need || (r.am && n % 2))) {
      note(
        r.am
          ? 'A amistosa precisa de times iguais (2, 4, 6, 8 ou 10 jogadores).'
          : `Precisa de ${r.n} jogadores de verdade para começar. ${r.n - n === 1 ? 'Falta 1' : `Faltam ${r.n - n}`}.`,
      );
      return true;
    }
    this.rooms.delete(r.id);
    if (r.k === 'quest') await this.questStart(r, t);
    else if (r.k === 'raide') await this.raideStart(r, t);
    else this.batStart(r, t);
    this.push();
    return true;
  },
  xout({ ws, a }) {
    this.leave(a, ws);
    return true;
  },
};
