/* Chefe da cidade: a vida é uma só, para todos. */
import { teima } from '../../comum/teima.js';
import { pick } from '../../comum/numeros.js';
import { EV_CIDADE, GEMS, MONSTERS, genItem, rarAte } from '../../regras.js';
import { vGema } from '../../servicos/conferencia/valor.js';
import { sela } from '../../servicos/selo.js';
import { CHEFES_HORA } from '../../config.js';

/* Chefe da semana (v124): sexta, sábado e domingo às 20h (Brasília), um em cada cidade.
   O dano dos três soma num placar que dura a semana. Dá selos do Festival, como os eventos grandes. */
const SEM_AGENDA = [
  [5, 20, 'aurora', [120, 117]],
  [6, 20, 'porto', [120, 123]],
  [0, 20, 'nevalia', [121, 118]],
];
const SEM_NOME = { aurora: 'Vila Aurora', porto: 'Porto Coral', nevalia: 'Valdória' };
/* número da semana, virando na segunda-feira à meia-noite de Brasília */
export const semanaDe = t => Math.floor((t - 3 * 36e5 - 4 * 864e5) / (7 * 864e5));
/* as próximas aparições, em ordem */
export function semProx(t) {
  const d = new Date(t - 3 * 36e5),
    hoje = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + 3 * 36e5,
    L = [];
  for (let i = 0; i < 8; i++)
    for (const [dia, h, c, xy] of SEM_AGENDA) {
      const q = hoje + i * 864e5 + h * 36e5;
      if (new Date(q - 3 * 36e5).getUTCDay() === dia && q > t + 500) L.push({ t: q, c, xy });
    }
  return L.sort((a, b) => a.t - b.t).slice(0, 3);
}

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
    const n = this.vistos().filter(([, a]) => a.name).length; // o ADM invisível não aumenta a vida do chefe
    if (this.boss || !n) return;
    const L = CHEFES_HORA,
      key = L[Math.floor(t / 864e5) % L.length],
      hp = Math.round(4500 * Math.pow(n, 0.85));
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
      end: t + 20 * 60e3,
      dmg: {},
    };
    await this.ctx.storage.put('boss', this.boss);
    for (const [w, a] of this.all()) if (a.name) this.send(w, { t: 'wb', b: this.bpub(), novo: 1 });
  },
  async chefeSemana(t, c, xy) {
    const n = this.vistos().filter(([, a]) => a.name).length; // o ADM invisível não aumenta a vida do chefe
    if (this.boss || !n) return;
    const w = semanaDe(t),
      key = CHEFES_HORA[(w * 3 + 1) % CHEFES_HORA.length],
      hp = Math.round(8000 * Math.pow(n, 0.85));
    this.boss = {
      id: 's' + t,
      ev: 1,
      sem: w,
      key,
      name: MONSTERS[key].n + ', Chefe da Semana',
      city: c,
      x: xy[0],
      y: xy[1],
      hp,
      mhp: hp,
      end: t + 30 * 60e3,
      dmg: {},
    };
    await this.ctx.storage.put('boss', this.boss);
    for (const [ws, a] of this.all()) if (a.name) this.send(ws, { t: 'wb', b: this.bpub(), novo: 1 });
  },
  /* junta o dano deste chefe no placar da semana (vencendo ou não) */
  async semSoma(b) {
    const k = 'sem' + b.sem,
      P = (await this.ctx.storage.get(k)) || {};
    for (const [id, d] of Object.entries(b.dmg)) {
      const e = P[id] || (P[id] = { n: d.n, d: 0 });
      e.n = d.n;
      e.d += Math.round(d.d);
    }
    await this.ctx.storage.put(k, P);
    await this.ctx.storage.delete('sem' + (b.sem - 3)); // placar velho não fica guardado para sempre
  },
  async bossEnd(win) {
    const b = this.boss;
    this.boss = null;
    await this.ctx.storage.delete('boss');
    if (!b) return;
    if (b.sem != null) await this.semSoma(b);
    const rank = Object.entries(b.dmg)
        .map(([id, d]) => ({ id: +id, n: d.n, d: d.d }))
        .filter(x => x.d >= Math.max(20, b.mhp * 0.005))
        .sort((x, y) => y.d - x.d),
      tot = rank.reduce((a, x) => a + x.d, 0) || 1;
    /* o equipamento do prêmio sai pronto daqui, para o personagem que lutou. Antes o jogo pedia depois, e o pedido não era aceito */
    const itens = new Map();
    if (win && !b.ev)
      await Promise.all(
        this.all().map(async ([, a]) => {
          const i = rank.findIndex(x => x.id === a.uid);
          if (i < 0 || i >= 60 || !a.cid || itens.has(a.uid) || b.dmg[a.uid].c !== a.cid) return;
          itens.set(a.uid, null);
          const lvl = Math.max(1, a.lvl || 1);
          try {
            itens.set(
              a.uid,
              await sela(this.env, a.uid, a.cid, genItem(lvl, a.cls, { r: rarAte(i < 3 ? 4 : 3, lvl) }), 1),
            );
          } catch (e) {
            this.falha('chefe: item do prêmio', e);
          }
        }),
      );
    const fim = (uid, it) => {
      const i = rank.findIndex(x => x.id === uid);
      return {
        t: 'wbend',
        ev: b.ev,
        id: b.id,
        name: b.name,
        win,
        top: rank.slice(0, 5).map(x => ({ n: x.n, p: Math.round((x.d / tot) * 100) })),
        pos: i + 1,
        pct: i >= 0 ? rank[i].d / tot : 0,
        meu: (b.dmg[uid] || {}).c || '',
        /* as gemas do prêmio já saem daqui: pedidas uma a uma, esbarravam no limite por dia */
        it: it || undefined,
        gm:
          win && !b.ev && i >= 0 && i < 60 ? Array.from({ length: i ? 1 : 3 }, () => pick(GEMS).id + '_3') : undefined,
      };
    };
    for (const [ws, a] of this.all()) this.send(ws, fim(a.uid, itens.get(a.uid)));
    /* quem caiu no último segundo recebe quando voltar */
    const nv = new Map(this.all().map(([, a]) => [a.uid, a.lvl || 1]));
    if (win)
      try {
        for (const [uid, cid, lvl, cls] of await this.faltam(
          rank.slice(0, 60).map(x => [x.id, (b.dmg[x.id] || {}).c]),
        )) {
          const i = rank.findIndex(x => x.id === uid),
            it = b.ev ? null : await sela(this.env, uid, cid, genItem(lvl, cls, { r: rarAte(i < 3 ? 4 : 3, lvl) }), 1);
          nv.set(uid, lvl);
          await this.guardaEv(uid, { ...fim(uid, it), cid });
        }
      } catch (e) {
        this.falha('chefe: prêmio atrasado', e);
      }
    /* missões da temporada: quem lutou de verdade, vencendo ou não */
    if (b.ev || b.sem != null)
      await this.tpDe(
        rank.map(x => x.id),
        b.sem != null ? 'chefesem' : 'chefe19',
      ).catch(() => {});
    if (b.ev) {
      if (win) {
        for (const x of rank.slice(0, 60)) this.doa(x.id, 2000);
        await this.festaGrande(rank.map(x => [x.id, (b.dmg[x.id] || {}).c]));
      }
      return;
    }
    if (win) {
      /* o valor do prêmio de cada um (wbend, no jogo): ouro, fichas e gemas. Eram 5 milhões para todos, bem mais do que se ganha */
      const st = rank
        .slice(0, 60)
        .filter(x => nv.has(x.id))
        .map((x, i) =>
          this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts, cid) VALUES (?, ?, ?, ?)').bind(
            x.id,
            Math.round((400 + nv.get(x.id) * 1.1 * 90 + 900) * (1 + (x.d / tot) * 4)) +
              2000 +
              vGema(3, nv.get(x.id) * 1.1 + 10) * (i ? 1 : 3) * 1.1,
            Date.now(),
            (b.dmg[x.id] || {}).c || null,
          ),
        );
      if (st.length)
        try {
          await teima(() => this.env.DB.batch(st));
        } catch (e) {
          this.falha('chefe: prêmio não anotado', e);
        }
    }
  },
};

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensChefeCidade = {
  /* golpe no chefe da cidade: "d" vem em múltiplos da força do jogador, então todo nível ajuda igual (uns 8 por segundo) */
  async wbh({ a, m, t, save }) {
    const b = this.boss;
    if (!a.name || a.fan || !this.podeEvento(a)) return; // ADM invisível não aparece no placar
    if (!b || a.map !== 'c:' + b.city || b.hp <= 0 || Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) > 24) return;
    a.wb = a.wbt && t - a.wbt < 1000 ? a.wb || 0 : 0;
    if (!a.wb) a.wbt = t;
    /* 60 num segundo é uma rajada; sem parar, a média é 20 (jogando de verdade dá uns 8) */
    const Q = (this.wbq = this.wbq || new Map()),
      q = Q.get(a.uid) || { v: 120, t };
    q.v = Math.min(120, q.v + ((t - q.t) / 1000) * 20);
    q.t = t;
    const d = Math.max(0, Math.min(+m.d || 0, 25, 60 - a.wb, q.v));
    q.v -= d;
    Q.set(a.uid, q);
    a.wb += d;
    save();
    if (!d) return;
    this.ejMarca(a, t);
    const e = b.dmg[a.uid] || (b.dmg[a.uid] = { n: a.name, d: 0, c: a.cid || '' });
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
  /* placar e agenda do chefe da semana */
  async semr({ ws, a, t }) {
    const w = semanaDe(t),
      lista = P =>
        Object.entries(P || {})
          .map(([id, e]) => ({ id: +id, n: e.n, d: e.d }))
          .sort((x, y) => y.d - x.d),
      A = lista(await this.ctx.storage.get('sem' + w)),
      B = lista(await this.ctx.storage.get('sem' + (w - 1))),
      i = A.findIndex(x => x.id === a.uid);
    this.send(ws, {
      t: 'semr',
      L: A.slice(0, 20).map(x => [x.n, x.d]),
      pos: i + 1,
      eu: i >= 0 ? A[i].d : 0,
      n: A.length,
      ant: B.slice(0, 3).map(x => [x.n, x.d]),
      prox: semProx(t).map(q => [q.t, SEM_NOME[q.c]]),
      vivo: this.boss && this.boss.sem != null ? this.boss.city : '',
    });
  },
};
