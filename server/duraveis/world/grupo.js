/* Grupo: convites, vagas por classe, lista e repasse da dungeon em grupo. */
import { clip } from '../../comum/texto.js';
import { freio } from '../../servicos/limites.js';
import { ofensa } from '../../servicos/moderacao.js';
import { CLS, CLS_N } from '../../servicos/pvp.js';

/* métodos do World */
export const Grupo = {
  /* { l: líder, v: [classe procurada em cada vaga livre] } */
  async vagas(pid, eu) {
    const M = (this.gvs = this.gvs || new Map()),
      ids = this.all()
        .filter(([, b]) => b.party === pid)
        .map(([, b]) => b.uid);
    let G = M.get(pid);
    if (!G) {
      G = (await this.ctx.storage.get('gv' + pid)) || { l: +(/^p(\d+)_/.exec(pid) || [])[1] || eu || 0, v: [] };
      M.set(pid, G);
      if (M.size > 400) M.delete(M.keys().next().value);
    }
    if (!ids.includes(G.l) && ids.length) G.l = eu && ids.includes(eu) ? eu : ids[0];
    return G;
  },
  /* este herói cabe? ocupa a vaga e devolve '' ou o motivo de não caber */
  async vagaEntra(pid, lider, a, convite) {
    const n = this.all().filter(([, b]) => b.party === pid && b.uid !== a.uid).length || 1;
    if (n >= 5) return 'O grupo está cheio.';
    const G = await this.vagas(pid, lider),
      v = Array.from({ length: 5 - n }, (_, i) => G.v[i] || '');
    let i = v.indexOf(a.cls);
    if (i < 0) i = v.indexOf('q');
    if (i < 0 && convite) i = v.indexOf('');
    if (i < 0) {
      const q = [...new Set(v.filter(c => c && c !== 'q'))].map(c => CLS_N[c]);
      return q.length ? `Este grupo só está procurando: ${q.join(', ')}.` : 'Este grupo só aceita quem for convidado.';
    }
    v.splice(i, 1);
    G.v = v;
    await this.ctx.storage.put('gv' + pid, G);
    return '';
  },
  async party(pid) {
    const mem = this.all().filter(([, b]) => b.party === pid);
    if (!mem.length) {
      (this.gvs || new Map()).delete(pid);
      await this.ctx.storage.delete('gv' + pid);
      return;
    }
    const G = await this.vagas(pid),
      names = mem.map(([, b]) => ({ id: b.uid, name: b.name, cls: b.cls, lvl: b.lvl }));
    for (const [w] of mem) this.send(w, { t: 'party', members: names, v: G.v.slice(0, 5 - mem.length), l: G.l });
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensGrupo = {
  async pinv({ ws, a, m, t }) {
    if (!a.name) return; // ainda não entrou com um personagem
    const to = this.all().find(
      ([, b]) =>
        !b.fan && (m.id ? b.uid === +m.id && b.name : b.name && b.name.toLowerCase() === clip(m.to, 24).toLowerCase()),
    );
    if (!to) {
      this.send(ws, { t: 'note', text: 'Jogador não encontrado ou fora do jogo.' });
      return;
    }
    if (to[1].uid === a.uid) return;
    if (freio('i' + a.uid + '>' + to[1].uid, 1, 5000) || freio('i' + a.uid, 8, 60e3)) {
      this.send(ws, { t: 'note', text: 'Espere um pouco para convidar de novo.' });
      return;
    }
    await this.ctx.storage.put('cv' + a.uid + '>' + to[1].uid, t);
    this.send(to[0], { t: 'pinv', from: a.name, id: a.uid });
    this.send(ws, { t: 'note', text: `Convite enviado para ${to[1].name}.` });
  },
  /* puxar: quem está no mesmo grupo recebe o lugar de quem chamou e decide se vai */
  puxa({ ws, a, m }) {
    const to = a.party && this.all().find(([, b]) => b.uid === +m.id && b.party === a.party && b.uid !== a.uid);
    if (!to) {
      this.send(ws, { t: 'note', text: 'Essa pessoa não está no seu grupo agora.' });
      return;
    }
    /* o lugar é onde a pessoa está de verdade, e não o que o jogo dela disser */
    const c = /^c:/.test(a.map || '') ? a.map.slice(2) : '';
    if (!c) {
      this.send(ws, { t: 'note', text: 'Só dá para puxar quando você está numa cidade ou estrada.' });
      return;
    }
    if (freio('px' + a.uid + '>' + to[1].uid, 1, 10e3)) {
      this.send(ws, { t: 'note', text: 'Espere um pouco para puxar de novo.' });
      return;
    }
    this.send(to[0], { t: 'puxa', from: a.name, id: a.uid, c, x: a.x, y: a.y });
    this.send(ws, { t: 'note', text: `Chamado enviado para ${to[1].name}.` });
  },
  async pacc({ ws, a, m, t, save }) {
    if (!a.name) return;
    const ck = 'cv' + (+m.id || 0) + '>' + a.uid,
      cv = await this.ctx.storage.get(ck);
    if (!cv || t - cv > 180e3) {
      this.send(ws, { t: 'note', text: 'Esse convite não vale mais.' });
      return;
    }
    await this.ctx.storage.delete(ck);
    if (!this.all().some(([, b]) => b.uid === +m.id)) return;
    let inv = this.all().find(([, b]) => b.uid === +m.id);
    const pid = inv[1].party || 'p' + inv[1].uid + '_' + t;
    if (a.party === pid) return; // já está no grupo: aceitar de novo gastava uma vaga
    const nao = await this.vagaEntra(pid, inv[1].uid, a, 1);
    if (nao) {
      this.send(ws, { t: 'note', text: nao });
      this.send(inv[0], { t: 'note', text: `${a.name} não pôde entrar: ${nao}` });
      return;
    }
    inv = this.all().find(([, b]) => b.uid === +m.id);
    if (!inv) return;
    const pv = a.party;
    inv[1].party = pid;
    inv[0].serializeAttachment(inv[1]);
    a.party = pid;
    save();
    if (pv && pv !== pid) this.party(pv);
    this.party(pid);
    for (const u of [inv[1].uid, a.uid]) await this.ctx.storage.put('g' + u, { p: pid, t: Date.now() });
  },
  /* vagas do grupo: o líder diz qual classe procura em cada uma ('' = só por convite, 'q' = qualquer classe) */
  async pvag({ ws, a, m, t, save }) {
    if (!a.name || !Array.isArray(m.v) || freio('pv' + a.uid, 12, 10e3)) return;
    if (!a.party) {
      a.party = 'p' + a.uid + '_' + t;
      save();
      await this.ctx.storage.put('g' + a.uid, { p: a.party, t });
    }
    const G = await this.vagas(a.party, a.uid);
    if (G.l !== a.uid) {
      this.send(ws, { t: 'note', text: 'Só o líder do grupo escolhe as vagas.' });
      return;
    }
    G.v = m.v.slice(0, 4).map(c => (c === 'q' || CLS.includes(c) ? c : ''));
    await this.ctx.storage.put('gv' + a.party, G);
    this.party(a.party);
  },
  async plist({ ws, a }) {
    const M = new Map();
    for (const [, b] of this.all())
      if (b.party && b.name && !b.fan) {
        const q = M.get(b.party) || [];
        q.push(b);
        M.set(b.party, q);
      }
    const L = [];
    for (const [pid, q] of M) {
      if (pid === a.party || q.length >= 5 || L.length >= 30) continue;
      const G = await this.vagas(pid);
      const v = G.v.slice(0, 5 - q.length).filter(Boolean),
        l = q.find(b => b.uid === G.l);
      if (v.length && l) L.push({ id: l.uid, n: l.name, m: q.map(b => ({ c: b.cls, l: b.lvl })), v });
    }
    this.send(ws, { t: 'plist', L });
  },
  async pent({ ws, a, m, t, save }) {
    const o = this.all().find(([, b]) => b.uid === +m.id && b.party && !b.fan);
    if (freio('pe' + a.uid, 6, 30e3)) return; // entrar e sair sem parar avisava o grupo inteiro
    if (!a.name || !o || o[1].party === a.party) return;
    const pid = o[1].party,
      nao = await this.vagaEntra(pid, o[1].uid, a, 0);
    if (nao) {
      this.send(ws, { t: 'note', text: nao });
      return;
    }
    const pv = a.party;
    a.party = pid;
    save();
    if (pv) this.party(pv);
    this.party(pid);
    await this.ctx.storage.put('g' + a.uid, { p: pid, t });
    this.send(ws, { t: 'note', text: `Você entrou no grupo de ${o[1].name}.` });
  },
  pg({ a, m }) {
    // dungeon em grupo: repassa para os outros membros do grupo (ou só para um, com "to")
    if (!m.d || typeof m.d !== 'object') return;
    /* o nome do lugar aparece no painel do grupo: não vira jeito de falar para quem está calado, nem de xingar */
    if (m.d.k === 'v' && m.d.n && (this.mudoAte(a.uid) || ofensa(String(m.d.n)))) m.d.n = '';
    const d = JSON.stringify(m.d);
    if (d.length > 5000) return; // o ADM que foi até um jogador (vg) também recebe e fala com ele, mesmo sem grupo
    for (const [w, b] of this.all())
      if (
        b.uid !== a.uid &&
        (!m.to || b.uid === +m.to) &&
        ((a.party && b.party === a.party) || (b.adm && b.vg === a.uid) || (a.adm && a.vg === b.uid))
      )
        this.send(w, {
          t: 'pg',
          from: a.adm && !(a.party && b.party === a.party) ? 0 : a.uid,
          name: a.fan ? '' : a.name,
          d: m.d,
        });
  },
  /* só o líder expulsa e passa a liderança */
  async pkick({ ws, a, m }) {
    const pid = a.party,
      G = pid && (await this.vagas(pid)),
      to = G && G.l === a.uid && this.all().find(([, b]) => b.uid === +m.id && b.party === pid && b.uid !== a.uid);
    if (!to) {
      this.send(ws, { t: 'note', text: 'Só o líder do grupo pode fazer isso.' });
      return;
    }
    to[1].party = '';
    to[0].serializeAttachment(to[1]);
    await this.ctx.storage.delete('g' + to[1].uid);
    this.send(to[0], { t: 'party', members: [], fora: 1 });
    this.send(to[0], { t: 'note', text: `${a.name} tirou você do grupo.` });
    this.party(pid);
  },
  async plid({ ws, a, m }) {
    const pid = a.party,
      G = pid && (await this.vagas(pid)),
      to = G && G.l === a.uid && this.all().find(([, b]) => b.uid === +m.id && b.party === pid && b.uid !== a.uid);
    if (!to) {
      this.send(ws, { t: 'note', text: 'Só o líder do grupo pode fazer isso.' });
      return;
    }
    G.l = to[1].uid;
    await this.ctx.storage.put('gv' + pid, G);
    this.party(pid);
  },
  async pleave({ ws, a, save }) {
    const pid = a.party;
    a.party = '';
    save();
    await this.ctx.storage.delete('g' + a.uid);
    this.send(ws, { t: 'party', members: [] });
    if (pid) this.party(pid);
  },
};
