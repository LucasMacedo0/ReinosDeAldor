/* Ficha do jogador no mundo: nome, classe, nível e força saem do banco, nunca do que o jogo diz. */
import { TP_PREMIOS, TP_TITULOS } from '../../../client/src/compartilhado/temporada-regras.js';
import { CO_PREMIOS } from '../../../client/src/compartilhado/comitiva-motor.js';
import { TIT_LIVRO } from '../../../client/src/compartilhado/titulos-livro.js';
import { skinDona } from '../../../client/src/compartilhado/pet-skins.js';
import { ARMA_Q, COS_Q, EV_TITS, PET_Q, TIT_Q, TORRE_MARCOS, ficha, pvpLimite } from '../../regras.js';
import { tem } from '../../comum/tabela.js';
import { clip, small } from '../../comum/texto.js';
import { nomeOk } from '../../servicos/nomes.js';
import { CLS, PVP_FOLGA, PVP_MAX } from '../../servicos/pvp.js';

/* títulos que existem no jogo (torre, eventos, santuário e raide): texto inventado não aparece em cima do nome */
const TITULOS = new Set([
  ...TORRE_MARCOS.map(q => q[1]),
  ...EV_TITS.map(q => q[0]),
  ...Object.keys(TIT_Q),
  ...TP_TITULOS,
  ...CO_PREMIOS.filter(q => q.t === 'titulo').map(q => q.id),
  ...Object.values(TIT_LIVRO),
  'Quebra-Colosso',
  'Domador do Vazio',
]);

/* prêmios da temporada que aparecem no visual: cada um precisa estar em chars.srv.tp.own */
const TP_DE = {
  look: {
    of: v => /^mare_/.test(v) && 'traje_mare',
    arm: v => v === 'mare' && 'arma_mare',
    tt: v => (TP_PREMIOS.find(q => q[1] === 'titulo' && q[2] === v) || [])[0],
  },
};
const tpFalta = (id, own) => !!id && !own.includes(id);
const tpCos = v => (TP_PREMIOS.some(q => q[0] === v) ? v : '');
/* prêmios da Comitiva no visual: só com jornadas completas */
function coTira(m, n) {
  for (const q of CO_PREMIOS) {
    if (n >= q.n) continue;
    if (m.look && m.look.tt === q.id) delete m.look.tt;
    if (m.cos) for (const k in m.cos) if (m.cos[k] === q.id) delete m.cos[k];
  }
}
function tpTira(m, own, skins = {}) {
  for (const k in TP_DE.look) if (m.look && m.look[k] && tpFalta(TP_DE.look[k](m.look[k]), own)) delete m.look[k];
  if (m.cos) for (const k in m.cos) if (tpFalta(tpCos(m.cos[k]), own)) delete m.cos[k];
  if (m.pet && m.pet.sk && !skinDona(m.pet.sk, { ...skins, tp: own })) delete m.pet.sk;
}

/* quests que o visual enviado mostra: arma, título, cosméticos e pet exclusivos do Santuário */
const questsDe = m => {
  const L = m.look || {},
    q = (T, k) => (tem(T, k) ? [T[k]] : []);
  return [
    ...q(ARMA_Q, L.arm),
    ...q(TIT_Q, L.tt),
    ...Object.values(m.cos || {}).flatMap(k => q(COS_Q, k)),
    ...q(PET_Q, (m.pet || {}).id),
  ];
};

/* métodos do World */
export const Ficha = {
  /* o visual que os outros veem: título só da lista do jogo, e prêmio exclusivo de quest só para quem venceu (chars.srv.qs) */
  visual(a, m) {
    if (a.adm) return m;
    tpTira(m, a.tpo || [], a.sks);
    coTira(m, a.con || 0);
    const S = new Set(a.qs || []),
      tira = (T, k) => tem(T, k) && !S.has(T[k]);
    if (m.look) {
      if ('tt' in m.look && (!TITULOS.has(m.look.tt) || tira(TIT_Q, m.look.tt))) delete m.look.tt;
      if (tira(ARMA_Q, m.look.arm)) delete m.look.arm;
    }
    if (m.cos) for (const k in m.cos) if (tira(COS_Q, m.cos[k])) delete m.cos[k];
    if (m.pet && tira(PET_Q, m.pet.id)) m.pet = null;
    return m;
  },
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
    const novo = { look: { ...(m.look || {}) }, cos: { ...(m.cos || {}) }, pet: m.pet ? { ...m.pet } : null },
      antes = JSON.stringify(novo);
    tpTira(novo, a.tpo || [], a.sks);
    coTira(novo, a.con || 0);
    const falta =
      t - (a.lt || 0) > 3000 && (questsDe(m).some(q => !(a.qs || []).includes(q)) || JSON.stringify(novo) !== antes); // ganhou algo agora há pouco?
    if (a.cid !== cid || !a.name || falta || (L > (a.lm || 0) && t - (a.lt || 0) > 10e3)) {
      a.lt = t;
      const r = cid
        ? await this.env.DB.prepare(
            "SELECT name, cls, lvl, json_extract(srv, '$.qs') AS qs, json_extract(srv, '$.tp.own') AS tpo, json_extract(srv, '$.co.n') AS con, json_extract(srv, '$.ps') AS ps, json_extract(data, '$.torre.loja') AS tl, json_extract(data, '$.fest.loja') AS fl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
          )
            .bind(a.uid, cid)
            .first()
        : null;
      a.cid = cid;
      if (r) {
        a.name = nomeOk(r.name, a.uid);
        a.qs = Object.keys(JSON.parse(r.qs || '{}'));
        a.tpo = JSON.parse(r.tpo || '[]');
        a.con = r.con | 0;
        a.sks = { ps: JSON.parse(r.ps || '[]'), torre: JSON.parse(r.tl || '{}'), fest: JSON.parse(r.fl || '{}') };
        const dn = await this.env.DB.prepare(
          'SELECT 1 AS x FROM chars WHERE name = ? COLLATE NOCASE AND user_id <> ? AND deleted = 0 AND rowid < (SELECT rowid FROM chars WHERE user_id = ? AND id = ?) LIMIT 1',
        )
          .bind(a.name, a.uid, a.uid, cid)
          .first();
        if (dn) a.name = clip(a.name, 17) + ' ' + a.uid;
        a.cls = CLS.includes(r.cls) ? r.cls : 'guerreiro';
        a.lm = Math.ceil(r.lvl * 1.06 + 12);
      } else {
        a.name = 'Herói ' + a.uid;
        a.qs = [];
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
      this.falha('ficha', e);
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
      this.falha('qs', e);
    }
  },
  /* vitória na raide: conta no personagem, e o prêmio da semana libera a arma, a aura e o título */
  async rdMarca(uid, cid, n, pr) {
    if (!cid) return;
    try {
      await this.env.DB.prepare(
        `UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.rd${n}', COALESCE(json_extract(srv, '$.rd${n}'), 0) + 1${pr ? `, '$.rp${n}', 1` : ''}) WHERE user_id = ? AND id = ?`,
      )
        .bind(uid, cid)
        .run();
    } catch (e) {
      this.falha('rd', e);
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
        this.falha('ficha', e);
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
    this.visual(a, q);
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
