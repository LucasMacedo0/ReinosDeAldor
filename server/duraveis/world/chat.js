/* Chat, mensagem privada, convite de festa e silêncio. */
import { LOCAL_R } from '../../config.js';
import { clip } from '../../comum/texto.js';
import { MOTIVO, MUTE_MS, ofensa } from '../../servicos/moderacao.js';

/* métodos do World */
export const Chat = {
  mudoAte(uid) {
    const m = this.mudo.get(uid) || 0;
    if (m && m <= Date.now()) {
      this.mudo.delete(uid);
      this.ctx.storage.delete('m' + uid);
      return 0;
    }
    return m;
  },
  async cala(uid, ms, why, adm) {
    const ate = Date.now() + ms;
    this.mudo.set(uid, ate);
    await this.ctx.storage.put('m' + uid, ate);
    for (const [ws, a] of this.all()) if (a.uid === uid) this.send(ws, { t: 'mudo', ate, why, adm: adm ? 1 : 0 });
  },
  /* silêncio, repetição rápida e ofensas: a mensagem ofensiva não chega a ninguém e o jogador fica 1 hora sem falar */
  async podeFalar(ws, a, txt, t) {
    const ate = this.mudoAte(a.uid);
    if (ate) {
      this.send(ws, { t: 'mudo', ate, falou: 1 });
      return false;
    }
    const F = (this.fala = this.fala || new Map()),
      L = (F.get(a.uid) || []).filter(x => t - x < 20e3);
    if (L.length >= 12) {
      this.send(ws, { t: 'note', text: 'Muitas mensagens seguidas. Espere alguns segundos.' });
      return false;
    }
    L.push(t);
    F.set(a.uid, L);
    if (F.size > 500) F.delete(F.keys().next().value);
    const o = ofensa(txt);
    if (!o) return true;
    await this.cala(a.uid, MUTE_MS, MOTIVO[o]);
    await this.remember(a, 'barrada', txt);
    try {
      await this.env.DB.prepare('INSERT INTO flags (user_id, name, what, ts) VALUES (?, ?, ?, ?)')
        .bind(a.uid, clip(a.name, 40), clip(`chat : ${MOTIVO[o]}: "${txt}" (sem falar por 1 hora)`, 200), t)
        .run();
    } catch (e) {}
    for (const [w, b] of this.all())
      if (b.adm && b.uid !== a.uid)
        this.send(w, { t: 'admn', text: `${a.name} ficou 1 hora sem falar: ${MOTIVO[o]}.` });
    return false;
  },
  /* últimas mensagens de cada jogador (para as denúncias) */
  async remember(a, ch, text) {
    const L = this.said.get(a.uid) || [];
    L.push({ n: a.name, ch, text, ts: Date.now() });
    while (L.length > 15) L.shift();
    this.said.set(a.uid, L);
    await this.ctx.storage.put('c' + a.uid, L);
    if (this.said.size > 400) {
      const k = this.said.keys().next().value;
      this.said.delete(k);
      await this.ctx.storage.delete('c' + k);
    }
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensChat = {
  async chat({ ws, a, m, t }) {
    if (!a.name) return; // ainda não entrou com um personagem
    const txt = clip(m.text, 160)
      .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .trim();
    if (!txt || !(await this.podeFalar(ws, a, txt, t))) return;
    if (a.fan && (m.ch || 'local') === 'local') {
      this.send(ws, {
        t: 'note',
        text: 'Você está invisível: a sua fala não aparece por perto. Use o chat Global ou desligue o invisível.',
      });
      return;
    }
    const ch = ['local', 'global', 'grupo', ...(a.g ? ['guilda'] : [])].includes(m.ch) ? m.ch : 'local';
    const o = { t: 'chat', ch, from: a.name, text: txt, x: a.x, y: a.y, id: a.uid };
    for (const [w, b] of this.all()) {
      if (w === ws) continue;
      if (
        ch === 'global' ||
        (ch === 'local' && a.map && b.map === a.map && Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) <= LOCAL_R) ||
        (ch === 'grupo' && a.party && b.party === a.party) ||
        (ch === 'guilda' && a.g && b.g && b.g.i === a.g.i)
      )
        this.send(w, o);
    }
    await this.remember(a, ch, txt);
  },
  async dm({ ws, a, m, t, save }) {
    if (!a.name) return;
    const txt = clip(m.text, 160)
      .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ')
      .trim();
    if (!txt || !(await this.podeFalar(ws, a, txt, t))) return;
    const to = this.all().find(
      ([, b]) =>
        (!b.fan || (b.falo || []).includes(a.uid)) &&
        b.name &&
        (m.to ? b.uid === +m.to : b.name.toLowerCase() === clip(m.name, 24).toLowerCase()),
    );
    if (to && a.fan && !(a.falo || []).includes(to[1].uid)) {
      a.falo = [...(a.falo || []), to[1].uid].slice(-20);
      save();
    }
    if (!txt) return;
    if (!to) {
      this.send(ws, { t: 'note', text: 'Esse jogador não está online.' });
      return;
    }
    this.send(to[0], { t: 'dm', from: a.name, id: a.uid, text: txt });
    this.send(ws, { t: 'dmok', to: to[1].name, id: to[1].uid, text: txt });
    await this.remember(a, 'para ' + to[1].name, txt);
  },
  async hfesta({ a, t }) {
    if (!a.name || a.fan) return;
    // convite da festa: amigos e grupo, no máximo uma vez a cada 4 horas
    const k = 'hf' + a.uid,
      ult = (await this.ctx.storage.get(k)) || 0;
    if (t - ult < 4 * 36e5 - 6e4) return;
    /* a festa foi paga? O convite chamava os amigos para uma casa vazia */
    await this.ctx.storage.put(k, t);
    let paga = false;
    for (let vez = 0; vez < 4 && !paga; vez++) {
      if (vez) await new Promise(r => setTimeout(r, 1500)); // o salvamento com a festa pode chegar logo depois deste aviso
      const f = await this.env.DB.prepare(
        "SELECT json_extract(data, '$.house.festaT') AS f FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
      )
        .bind(a.uid, a.cid || '')
        .first();
      paga = !!f && +f.f > t - 10 * 60e3;
    }
    if (!paga) return void (await this.ctx.storage.delete(k));
    let am = new Set();
    try {
      am = new Set(
        (
          await this.env.DB.prepare('SELECT friend_id AS f FROM friends WHERE user_id = ? AND st = 1').bind(a.uid).all()
        ).results.map(x => x.f),
      );
    } catch (e) {}
    for (const [w2, b] of this.all())
      if (b.uid !== a.uid && b.name && !b.match && !b.inst && (am.has(b.uid) || (a.party && b.party === a.party)))
        this.send(w2, { t: 'hfesta', from: a.name, id: a.uid, ate: t + 6e5 });
  },
};
