/* Comandos que as rotas mandam ao mundo pelo endereço interno /mod. A permissão já foi conferida na rota. */
import { proxInvasao } from '../../../client/src/compartilhado/invasao-motor.js';
import { EV_TIPOS, evHora, evPremio } from '../../regras.js';
import { tabela, tem } from '../../comum/tabela.js';

/* o.act → função. L = conexões abertas, r = resposta, nm = nome normalizado, all = manda a todos os que já entraram */
const comandos = {
  async tempo({ o, r, all }) {
    const T0 = this.tempo;
    if ('hora' in o) T0.off = o.hora - ((Date.now() / 60000) % 24);
    if ('clima' in o) T0.cl = o.clima ? { t: o.clima, ate: Date.now() + 36e5 } : null;
    if ('estacao' in o) T0.es = o.estacao;
    await this.ctx.storage.put('tempo', T0);
    all({ t: 'hora', ...this.hora() });
    return r({ ok: 1 });
  },
  atualiza({ o, L, r, nm }) {
    let n = 0;
    for (const [ws, a] of L)
      if (o.todos || nm(a.name) === nm(o.nome) || nm(a.login) === nm(o.nome)) {
        n++;
        this.send(ws, { t: 'atualiza', todos: o.todos ? 1 : 0 });
      }
    return r({ n });
  },
  list({ L, r }) {
    return r(
      L.map(([, a]) => ({
        uid: a.uid,
        login: a.login,
        name: a.name,
        cls: a.cls,
        lvl: a.lvl,
        map: a.map,
        x: a.x,
        y: a.y,
        rn: a.rn,
        fan: a.fan ? 1 : 0,
        mudo: this.mudoAte(a.uid),
      })),
    );
  },
  async mute({ o, L, r }) {
    const min = Math.min(10080, Math.max(1, +o.min || 60));
    if (o.act === 'mute') await this.cala(o.uid, min * 60e3, o.why || 'decisão do ADM', 1);
    else {
      this.mudo.delete(o.uid);
      await this.ctx.storage.delete('m' + o.uid);
      for (const [ws, a] of L) if (a.uid === o.uid) this.send(ws, { t: 'mudo', ate: 0 });
    }
    return r({ n: L.filter(([, a]) => a.uid === o.uid).length });
  },
  /* está sem falar? O mural e o aviso da guilda também seguem isso */
  calado({ o, r }) {
    return r({ ate: this.mudoAte(o.uid) });
  },
  unmute(c) {
    return comandos.mute.call(this, c);
  },
  online({ o, L, r }) {
    const on = {};
    for (const [, a] of L)
      if ((o.ids || []).includes(a.uid) && a.name && (!a.fan || o.eu))
        on[a.uid] = { name: a.name, lvl: a.lvl, cls: a.cls, map: a.map };
    return r({ on });
  },
  find({ o, L, r, nm }) {
    // ignora maiúsculas e espaços repetidos; com "pre", aceita o começo do nome se só um jogador combinar
    const n = nm(o.name);
    let f = L.filter(([, a]) => (nm(a.name) === n || (o.login && nm(a.login) === n)) && !(o.nf && a.fan)); // só as buscas do ADM procuram pelo login
    if (!f.length && o.pre) f = L.filter(([, a]) => nm(a.name).startsWith(n));
    const ids = [...new Set(f.map(([, a]) => a.uid))];
    return r({
      uid: ids.length === 1 ? ids[0] : 0,
      many: ids.length > 1,
      name: ids.length === 1 ? f[0][1].name : '',
    });
  },
  /* guilda: muda o que aparece em cima do nome, avisa os membros e entrega convites */
  guild({ o, L, r }) {
    for (const [ws, a] of L)
      if (o.act === 'guild' ? a.uid === o.uid : a.g && a.g.i === o.gid) {
        a.g = o.g || undefined;
        ws.serializeAttachment(a);
        this.send(ws, { t: 'gmin', g: o.g || null });
        if (a.name) this.near(ws, a, { t: 'pos', p: this.pub(a) });
      }
    return r({ ok: 1 });
  },
  gicone(c) {
    return comandos.guild.call(this, c);
  },
  gmuda({ o, L, r }) {
    for (const [ws, a] of L) if (a.g && a.g.i === o.gid) this.send(ws, { t: 'gmuda' });
    return r({ ok: 1 });
  },
  gconv({ o, L, r }) {
    for (const [ws, a] of L)
      if (a.uid === o.uid) this.send(ws, { t: 'gconv', gid: o.gid, nome: o.nome, icone: o.icone, de: o.de });
    return r({ ok: 1 });
  },
  async evtarde({ o, r }) {
    // o jogador ficou sem conexão bem no fim do evento
    const t = Date.now(),
      H = parseInt(String(o.id || '').slice(1), 10),
      e = this.evx && this.evx.id === o.id ? this.evx : /^e\d+$/.test(o.id) ? evHora((H + 3) * 36e5 + 1) : null;
    if (!e || e.id !== o.id || e.g || t < e.fim || t > e.fim + 30 * 60e3) return r({ no: 1 });
    const rec = await this.ctx.storage.get('ep' + o.uid);
    if (!rec || rec.id !== o.id || !(rec.v >= 1) || (rec.cid && rec.cid !== o.cid)) return r({ no: 1 });
    await this.ctx.storage.delete('ep' + o.uid);
    const Q = EV_TIPOS[e.k],
      v = Math.min(
        Q.max,
        25 + ((e.fim - e.ini) / 1000) * Q.ritmo,
        +o.p || 0,
        rec.v + (Math.min(90e3, Math.max(0, e.fim - rec.t)) / 1000) * Q.ritmo, // cair logo no começo não vale o evento inteiro
      );
    if (v < 1) return r({ no: 1 });
    const q = evPremio(e.k, v, 1, 1),
      fe = await this.festaDa({ uid: o.uid, cid: o.cid }, q.s, e.k, false, e.id);
    if (!fe) return r({ no: 1 });
    if (q.f)
      await this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts) VALUES (?, ?, ?)')
        .bind(o.uid, q.f * 10, t)
        .run();
    const g = await this.rende(o.uid, o.cid, Q.dur * Math.min(1, v / Q.meta));
    return r({ t: 'evfim', id: e.id, k: e.k, p: v, pos: 1, n: 1, s: q.s, f: q.f, L: [], fe, cid: o.cid, ...g });
  },
  // está mesmo numa dungeon com o grupo?
  /* o que os monstros já renderam a este personagem (colheita.js) */
  async colhido({ o, r }) {
    return r({ cl: await this.colheConta(o.uid, String(o.cid || '')) });
  },
  junto({ o, L, r }) {
    /* "g:quem abriu:andar". O andar não entra na conta: na troca de andar um chega antes do outro */
    const x = L.find(([, a]) => a.uid === o.uid),
      a = x && x[1],
      s = m => (/^g:/.test(m || '') ? m.split(':')[1] : '');
    /* nv = nível do mais forte dos outros: uma segunda conta de nível 1 parada ao lado não ajuda ninguém a vencer monstro forte */
    const T =
      a && a.party && s(a.map)
        ? L.filter(([, b]) => b.uid !== a.uid && b.party === a.party && s(b.map) === s(a.map))
        : [];
    return r({ ok: T.length ? 1 : 0, nv: Math.max(0, ...T.map(([, b]) => (b.adm ? 1e12 : b.lvl || 0))) });
  },
  log({ o, L, r, nm }) {
    let uid = o.uid,
      name = '';
    const f = L.find(([, a]) => !a.fan && (uid ? a.uid === uid : nm(a.name) === nm(o.name)));
    if (f) {
      uid = f[1].uid;
      name = f[1].name;
    }
    if (!uid) for (const [k, v] of this.said) if (v.length && nm(v[v.length - 1].n) === nm(o.name)) uid = k;
    const ms = this.said.get(uid) || [];
    return r({ uid: uid || 0, name: name || (ms.length ? ms[ms.length - 1].n : ''), msgs: ms });
  },
  reload({ o, L, r }) {
    let n = 0;
    for (const [ws, a] of L)
      if (a.uid === o.uid) {
        n++;
        this.send(ws, { t: 'reload', text: o.why });
      }
    return r({ n });
  },
  world({ o, L, r }) {
    if (this.mdo) this.mdo.delete(o.k);
    let n = 0;
    for (const [ws, a] of L)
      if (a.uid !== o.by) {
        n++;
        this.send(ws, { t: 'world', k: o.k });
      }
    return r({ n });
  },
  ev({ o, r, all }) {
    all({ t: 'ev', ev: o.ev });
    return r({ ok: 1 });
  },
  natal({ o, r, all }) {
    all({ t: 'natal', on: o.on });
    return r({ ok: 1 });
  },
  say({ o, L, r, all }) {
    all({ t: 'say', text: o.text });
    return r({ n: L.length });
  },
  /* a conta ganhou ou perdeu o ADM: quem já está conectado muda na hora */
  /* trocou a senha ou saiu de todos os aparelhos: quem está jogando por outra sessão cai */
  async sessao({ o, L, r }) {
    for (const [ws, a] of L)
      if (a.uid === o.uid && a.ses !== o.fica) {
        try {
          ws.close(4004, 'sessão encerrada');
        } catch (e) {}
        await this.gone(ws);
      }
    return r({ ok: 1 });
  },
  /* a conta acabou de passar do limite do anti-cheat */
  vigia({ o, L, r }) {
    for (const [ws, a] of L) if (a.uid === o.uid) this.vigiaAvisa(ws, a);
    return r({ ok: 1 });
  },
  poder({ o, L, r }) {
    for (const [ws, a] of L)
      if (a.uid === o.uid) {
        a.adm = !!o.adm;
        if (!a.adm) {
          delete a.fan;
          delete a.vg;
        }
        ws.serializeAttachment(a);
      }
    return r({ ok: 1 });
  },
  adm({ o, L, r }) {
    for (const [ws, a] of L) if (a.adm) this.send(ws, { t: 'admn', text: o.text });
    return r({ ok: 1 });
  },
  pres({ o, L, r }) {
    for (const [ws, a] of L) if (a.uid === o.uid) this.send(ws, { t: 'pres', de: o.de });
    return r({ ok: 1 });
  },
  fnew({ o, L, r }) {
    for (const [ws, a] of L) if (a.uid === o.uid) this.send(ws, { t: 'fnew', from: o.from, id: o.by, ok: o.ok });
    return r({ ok: 1 });
  },
  invget({ r }) {
    return r({ horas: this.invH, prox: this.invH.length ? proxInvasao(this.invH) : 0, on: !!this.inv });
  },
  async invcfg({ o, r, all }) {
    this.invH = o.horas;
    await this.ctx.storage.put('invh', o.horas);
    await this.agenda();
    all(this.invProx());
    return r({ horas: o.horas, prox: o.horas.length ? proxInvasao(o.horas) : 0 });
  },
  invja({ r }) {
    if (this.inv) return r({ error: 'Já existe uma invasão acontecendo.' });
    this.invIni();
    return r({ ok: true });
  },
  async evja({ o, r, all }) {
    if (!tem(EV_TIPOS, o.k)) return r({ error: 'Evento desconhecido.' });
    const i = Date.now() + 3000,
      T0 = EV_TIPOS[o.k];
    this.evx = { id: 'x' + i, k: o.k, g: 0, ini: i, fim: i + T0.dur * 1000 };
    await this.ctx.storage.put('evx', this.evx);
    all({ t: 'evx', e: this.evx });
    return r({ ok: true });
  },
  netget({ r }) {
    return r({ net: this.netPub() });
  },
  async errsget({ r }) {
    return r({ errs: await this.listaErros() });
  },
  async errsdel({ o, r }) {
    return r({ n: await this.apagaErros(o.k) });
  },
  async errsv({ o, r }) {
    await this.falha(o.onde, o.e);
    return r({ ok: 1 });
  },
  bossget({ r }) {
    return r({ boss: this.boss && { ...this.boss, dmg: undefined } });
  },
  async bossdel({ r }) {
    if (this.boss) await this.bossEnd(false);
    return r({ ok: 1 });
  },
  async boss({ o, r, all }) {
    if (this.boss) return r({ error: 'Já existe um chefe na cidade. Tire o atual antes.' });
    this.boss = {
      id: 'b' + Date.now(),
      key: o.key,
      name: o.name,
      spr: o.spr,
      city: o.city,
      x: o.x,
      y: o.y,
      hp: o.hp,
      mhp: o.hp,
      end: Date.now() + o.min * 60e3,
      dmg: {},
    };
    await this.ctx.storage.put('boss', this.boss);
    await this.agenda();
    all({ t: 'wb', b: this.bpub(), novo: 1 });
    return r({ ok: true });
  },
};

/* banir e expulsar: avisa e fecha a conexão */
async function encerra({ o, L, r }) {
  let n = 0;
  const kicked = [];
  for (const [ws, a] of L)
    if (a.uid === o.uid) {
      n++;
      this.send(ws, {
        t: 'note',
        text:
          o.act === 'ban'
            ? 'Sua conta foi bloqueada pelo ADM.' + (o.why ? ' Motivo: ' + o.why : '')
            : 'Você foi expulso pelo ADM.' + (o.why ? ' Motivo: ' + o.why : ''),
      });
      try {
        ws.close(o.act === 'ban' ? 4003 : 4004, o.act);
      } catch (e) {}
      kicked.push(ws);
    }
  for (const ws of kicked) await this.gone(ws);
  return r({ n });
}

const COMANDOS = tabela(comandos, { ban: encerra, kick: encerra });

/* métodos do World */
export const Comandos = {
  async mod(o) {
    // chamado só pelo próprio servidor (rota já conferida)
    const L = this.all(),
      r = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } }),
      nm = x =>
        String(x || '')
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .trim();
    const all = m => {
      for (const [ws, a] of L) if (a.name) this.send(ws, m);
    };
    const f = COMANDOS.get(o.act);
    if (!f) return r({ error: 'Comando desconhecido.' });
    return await f.call(this, { o, L, r, nm, all });
  },
};
