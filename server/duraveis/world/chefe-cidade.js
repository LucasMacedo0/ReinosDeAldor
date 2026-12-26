/* Chefe da cidade: a vida é uma só, para todos. */
import { EV_CIDADE, MONSTERS } from '../../regras.js';
import { CHEFES_HORA } from '../../config.js';

/* métodos do World */
export const ChefeCidade = {
  bpub() {
    const b = this.boss;
    return (
      b && {
        id: b.id,
        key: b.key,
        name: b.name,
        spr: b.spr,
        city: b.city,
        x: b.x,
        y: b.y,
        hp: Math.max(0, Math.round(b.hp)),
        mhp: b.mhp,
        end: b.end,
      }
    );
  },
  /* chefe das 19h, em Valdória: a vida cresce com a quantidade de gente online */
  async chefeHora(t) {
    const n = this.all().filter(([, a]) => a.name).length;
    if (this.boss || !n) return;
    const L = CHEFES_HORA,
      key = L[Math.floor(t / 864e5) % L.length],
      hp = Math.round(2250 * Math.pow(n, 0.85));
    this.boss = {
      id: 'b' + t,
      ev: 1,
      key,
      name: MONSTERS[key].n,
      city: EV_CIDADE,
      x: 121,
      y: 118,
      hp,
      mhp: hp,
      end: t + 15 * 60e3,
      dmg: {},
    };
    await this.ctx.storage.put('boss', this.boss);
    for (const [w, a] of this.all()) if (a.name) this.send(w, { t: 'wb', b: this.bpub(), novo: 1 });
  },
  async bossEnd(win) {
    const b = this.boss;
    this.boss = null;
    await this.ctx.storage.delete('boss');
    if (!b) return;
    const rank = Object.entries(b.dmg)
        .map(([id, d]) => ({ id: +id, n: d.n, d: d.d }))
        .filter(x => x.d >= Math.max(20, b.mhp * 0.005))
        .sort((x, y) => y.d - x.d),
      tot = rank.reduce((a, x) => a + x.d, 0) || 1;
    for (const [ws, a] of this.all()) {
      const i = rank.findIndex(x => x.id === a.uid);
      this.send(ws, {
        t: 'wbend',
        ev: b.ev,
        id: b.id,
        name: b.name,
        win,
        top: rank.slice(0, 5).map(x => ({ n: x.n, p: Math.round((x.d / tot) * 100) })),
        pos: i + 1,
        pct: i >= 0 ? rank[i].d / tot : 0,
      });
    }
    if (b.ev) {
      if (win) {
        for (const x of rank.slice(0, 60)) this.doa(x.id, 2000);
        await this.festaGrande(rank.map(x => x.id));
      }
      return;
    }
    if (win) {
      const st = rank
        .slice(0, 60)
        .map(x =>
          this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts) VALUES (?, ?, ?)').bind(x.id, 5e6, Date.now()),
        );
      if (st.length)
        try {
          await this.env.DB.batch(st);
        } catch (e) {}
    }
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensChefeCidade = {
  /* golpe no chefe da cidade: "d" vem em múltiplos do ataque do jogador, então todo nível ajuda igual */
  async wbh({ a, m, t, save }) {
    const b = this.boss;
    if (!b || a.map !== 'c:' + b.city || b.hp <= 0 || Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) > 24) return;
    a.wb = a.wbt && t - a.wbt < 1000 ? a.wb || 0 : 0;
    if (!a.wb) a.wbt = t;
    const d = Math.max(0, Math.min(+m.d || 0, 25, 60 - a.wb));
    a.wb += d;
    save();
    if (!d) return;
    const e = b.dmg[a.uid] || (b.dmg[a.uid] = { n: a.name, d: 0 });
    e.d += d;
    b.hp -= d;
    if (b.hp <= 0) {
      await this.bossEnd(true);
      return;
    }
    if (t - (this.bt || 0) > 350) {
      this.bt = t;
      for (const [w, q] of this.all())
        if (q.map === 'c:' + b.city) this.send(w, { t: 'wbhp', id: b.id, hp: Math.round(b.hp) });
    }
    if (t - (this.bs || 0) > 5000) {
      this.bs = t;
      await this.ctx.storage.put('boss', b);
    }
  },
};
