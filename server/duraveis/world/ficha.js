/* Ficha do jogador no mundo: nome, classe, nível e força saem do banco, nunca do que o jogo diz. */
import { ficha, pvpLimite } from '../../regras.js';
import { clip, small } from '../../comum/texto.js';
import { nomeOk } from '../../servicos/nomes.js';
import { CLS, PVP_FOLGA, PVP_MAX } from '../../servicos/pvp.js';

/* métodos do World */
export const Ficha = {
  /* nome, classe e nível vêm do banco de dados: o jogo só pode estar um pouco à frente do último salvamento */
  async quem(a, m, t) {
    const cid = clip(m.cid, 40),
      L = Math.max(1, Math.min(1e9, Math.floor(+m.lvl) || 1));
    if (a.adm) {
      a.name = nomeOk(m.name, a.uid, 1);
      a.cls = CLS.includes(m.cls) ? m.cls : 'guerreiro';
      a.lvl = L;
      a.cid = cid;
      return;
    }
    if (a.cid !== cid || !a.name || (L > (a.lm || 0) && t - (a.lt || 0) > 10e3)) {
      a.lt = t;
      const r = cid
        ? await this.env.DB.prepare('SELECT name, cls, lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
            .bind(a.uid, cid)
            .first()
        : null;
      a.cid = cid;
      if (r) {
        a.name = nomeOk(r.name, a.uid);
        const dn = await this.env.DB.prepare(
          'SELECT 1 AS x FROM chars WHERE name = ? COLLATE NOCASE AND user_id <> ? AND deleted = 0 AND rowid < (SELECT rowid FROM chars WHERE user_id = ? AND id = ?) LIMIT 1',
        )
          .bind(a.name, a.uid, a.uid, cid)
          .first();
        if (dn) a.name = clip(a.name, 17) + ' ' + a.uid;
        a.cls = CLS.includes(r.cls) ? r.cls : 'guerreiro';
        a.lm = Math.ceil(r.lvl * 1.06 + 12);
      } else {
        const o = await this.env.DB.prepare(
          'SELECT 1 AS x FROM chars WHERE name = ? COLLATE NOCASE AND user_id <> ? AND deleted = 0 LIMIT 1',
        )
          .bind(clip(m.name, 24), a.uid)
          .first();
        a.name = 'Herói ' + a.uid;
        a.cls = CLS.includes(m.cls) ? m.cls : 'guerreiro';
        a.lm = 20;
        a.lt = 0;
      }
    }
    a.lvl = Math.min(L, a.lm);
  },
  /* força de verdade do herói que está jogando, calculada do que está salvo no banco */
  async fichaDe(a) {
    if (!a.cid) return null;
    try {
      const r = await this.env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
        .bind(a.uid, a.cid)
        .first();
      return r ? ficha(JSON.parse(r.data), 0) : null;
    } catch (e) {
      console.log('ficha', e && e.message);
      return null;
    }
  },
  /* o que o ADM editou (guardado por 1 minuto) */
  async mundoDe(k) {
    const M = (this.mdo = this.mdo || new Map()),
      h = M.get(k);
    if (h && Date.now() - h.t < 60e3) return h.v;
    let v = {};
    try {
      const r = await this.env.DB.prepare('SELECT v FROM world WHERE k = ?').bind(k).first();
      if (r) v = JSON.parse(r.v) || {};
    } catch (e) {}
    M.set(k, { t: Date.now(), v });
    return v;
  },
  /* quests vencidas ficam gravadas no personagem: só assim os prêmios exclusivos valem */
  async qsMarca(uid, cid, m) {
    try {
      await this.env.DB.prepare(
        "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.qs', json(?)) WHERE user_id = ? AND id = ?",
      )
        .bind(JSON.stringify(m), uid, cid)
        .run();
    } catch (e) {
      console.log('qs', e && e.message);
    }
  },
  /* prêmio dado pelo servidor: a conferência passa a aceitar esse valor */
  doa(uid, v) {
    this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts) VALUES (?, ?, ?)')
      .bind(uid, Math.round(v), Date.now())
      .run()
      .catch(() => {});
  },
  /* ficha de luta: sai do personagem salvo, com as regras do jogo. O que o jogo mandar só vale até PVP_FOLGA acima disso */
  async snapV(a, s, eq = true) {
    if (!a.cid) return false;
    let f = null;
    if (!a.adm) {
      try {
        const r = await this.env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
          .bind(a.uid, a.cid)
          .first();
        if (r) f = ficha(JSON.parse(r.data), eq ? 1 : 2);
      } catch (e) {
        console.log('ficha', e && e.message);
      }
      if (!f || ![f.atk, f.def, f.mhp].every(Number.isFinite)) return false;
    }
    const v = {};
    for (const k of ['atk', 'def', 'mhp', 'ref', 'dps']) v[k] = Math.max(0, +(s || {})[k] || (f ? f[k] : 0));
    if (f) for (const k in v) v[k] = Math.min(v[k], f[k] * PVP_FOLGA);
    if (f) v.spec = f.S.spec.id; // a especialização também é a do personagem salvo
    this.snap(a, s && typeof s === 'object' ? { ...s, ...v } : v);
    this.info.get(a.uid).lim = f ? pvpLimite(f.S, f.S.spec.id) : null;
    return true;
  },
  snap(a, s) {
    const i = this.info.get(a.uid) || {},
      s0 = small(s, 4500) || {},
      q = {},
      n = (k, a0) => Math.max(a0, Math.min(PVP_MAX[k], +s0[k] || a0));
    q.atk = n('atk', 1);
    q.ref = q.atk;
    q.def = n('def', 0);
    q.mhp = n('mhp', 1e4);
    q.dps = Math.max(0, Math.min(+s0.dps || 0, q.atk * 60));
    q.spec = clip(s0.spec, 16);
    q.look = small(s0.look, 1500) || {};
    q.cos = small(s0.cos, 400) || {};
    if (Array.isArray(s0.wi)) q.wi = [5, 15, 15, 5].map((x, j) => Math.max(0, Math.min(x, s0.wi[j] | 0)));
    q.name = a.name;
    q.cls = a.cls;
    q.lvl = a.lvl;
    i.snap = q;
    this.info.set(a.uid, i);
  },
  suspeito(a, what) {
    this.env.DB.prepare('INSERT INTO flags (user_id, name, what, ts) VALUES (?, ?, ?, ?)')
      .bind(a.uid, clip(a.name, 40), clip('pvp  : ' + what, 200), Date.now())
      .run()
      .catch(() => {});
  },
};
