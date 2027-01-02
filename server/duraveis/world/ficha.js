/* Ficha do jogador no mundo: nome, classe, nível e força saem do banco, nunca do que o jogo diz. */
import { teima } from '../../comum/teima.js';
import { aponta } from '../../servicos/vigia.js';
import { TP_PREMIOS } from '../../../client/src/compartilhado/temporada-regras.js';
import { CO_PREMIOS } from '../../../client/src/compartilhado/comitiva-motor.js';
import { skinDona } from '../../../client/src/compartilhado/pet-skins.js';
import { ARMA_Q, COS_Q, ESTILO_P, PET_EVOLVE, PET_Q, TIT_Q, ficha, pvpLimite } from '../../regras.js';
import { tem } from '../../comum/tabela.js';
import { clip, lookLimpo, small } from '../../comum/texto.js';
import { itensDe } from '../../servicos/conferencia/itens.js';
import { TITULOS } from '../../servicos/titulos.js';
import { nomeOk } from '../../servicos/nomes.js';
import { CLS, PVP_FOLGA, PVP_MAX } from '../../servicos/pvp.js';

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

/* v163: o que a pessoa tem de verdade, lido do salvamento. Traje, arma, asas, pet e título que não são dela não aparecem para os
   outros: antes bastava o jogo dizer que estava usando */
const obj = o => (o && typeof o === 'object' ? o : {}),
  lista = t => {
    try {
      const L = JSON.parse(t || '[]');
      return new Set(Array.isArray(L) ? L : []);
    } catch (e) {
      return new Set();
    }
  },
  ESTILO = [
    ['po', 'p'],
    ['vt', 'v'],
    ['bl', 'b'],
    ['en', 'e'],
  ];
function donoDe(r) {
  const W = JSON.parse(r.wd || '{}') || {},
    P = JSON.parse(r.pt || '{}') || {},
    D = { cos: lista(r.co), tits: lista(r.ti), pets: {} };
  for (const k of ['o', 'a', 'p', 'v', 'b', 'e', 't']) D[k] = new Set(Array.isArray(W[k]) ? W[k] : []);
  for (const k in P) if (P[k] && typeof P[k] === 'object') D.pets[k] = P[k];
  return D;
}
function donoTira(m, D) {
  const L = m.look;
  if (L) {
    if (L.of && !D.o.has(L.of)) delete L.of;
    if (L.arm && !D.a.has(L.arm)) delete L.arm;
    if (L.tt && !D.tits.has(L.tt)) delete L.tt;
    if (L.tin && !D.t.has(L.tin)) delete L.tin;
    for (const [campo, k] of ESTILO)
      if (L[campo] && !D[k].has(L[campo]) && (ESTILO_P[k][L[campo]] ?? 1) > 0) delete L[campo];
  }
  if (m.cos) {
    for (const k of ['asas', 'aura', 'chapeu', 'rastro']) if (m.cos[k] && !D.cos.has(m.cos[k])) delete m.cos[k];
    if (m.cos.ta && !D.t.has(m.cos.ta)) delete m.cos.ta;
  }
  if (m.pet) {
    const p = D.pets[m.pet.id];
    if (!p) m.pet = null;
    else {
      const l = Math.min(1000, Math.ceil((+p.lvl || 1) * 1.05 + 10)); // pode ter subido desde o último salvamento
      m.pet.l = Math.max(1, Math.min(+m.pet.l || 1, l));
      if (m.pet.f != null) m.pet.f = Math.max(0, Math.min(m.pet.f | 0, PET_EVOLVE.filter(q => q <= l).length));
      if (m.pet.d && l < 1000) m.pet.d = 0;
    }
  }
}

/* métodos do World */
export const Ficha = {
  /* o visual que os outros veem: título só da lista do jogo, e prêmio exclusivo de quest só para quem venceu (chars.srv.qs) */
  visual(a, m) {
    if (m.look) lookLimpo(m.look);
    if (a.adm) return m;
    tpTira(m, a.tpo || [], a.sks);
    coTira(m, a.con || 0);
    const D = this.donos && this.donos.get(a.uid);
    if (D && D.cid === a.cid) donoTira(m, D);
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
  /* o visual pedido (m) perdeu alguma peça na conferência (f)? */
  faltou(m, f) {
    const L = obj(m.look),
      C = obj(m.cos);
    return (
      ['of', 'arm', 'tt', 'en', 'vt', 'bl', 'po', 'tin'].some(k => L[k] && !obj(f.look)[k]) ||
      ['asas', 'aura', 'chapeu', 'rastro', 'ta'].some(k => C[k] && !obj(f.cos)[k]) ||
      (!!m.pet && !f.pet)
    );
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
    const D0 = this.donos && this.donos.get(a.uid);
    if (D0) donoTira(novo, D0);
    const falta =
      t - (a.lt || 0) > 3000 && (questsDe(m).some(q => !(a.qs || []).includes(q)) || JSON.stringify(novo) !== antes); // ganhou algo agora há pouco?
    if (a.cid !== cid || !a.name || !D0 || D0.cid !== cid || falta || (L > (a.lm || 0) && t - (a.lt || 0) > 10e3)) {
      a.lt = t;
      const r = cid
        ? await this.env.DB.prepare(
            "SELECT name, cls, lvl, json_extract(srv, '$.qs') AS qs, json_extract(srv, '$.tp.own') AS tpo, json_extract(srv, '$.co.n') AS con, json_extract(srv, '$.ps') AS ps, json_extract(data, '$.torre.loja') AS tl, json_extract(data, '$.fest.loja') AS fl, json_extract(data, '$.ward') AS wd, json_extract(data, '$.cosm.owned') AS co, json_extract(data, '$.tits') AS ti, json_extract(data, '$.pets.owned') AS pt FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
          )
            .bind(a.uid, cid)
            .first()
        : null;
      a.cid = cid;
      if (r) {
        a.name = nomeOk(r.name, a.uid);
        (this.donos = this.donos || new Map()).set(a.uid, { ...donoDe(r), cid });
        if (this.donos.size > 500) this.donos.delete(this.donos.keys().next().value);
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
  /* ficha que os outros veem ao inspecionar: a força tem o teto do personagem salvo e só aparece equipamento que é dele */
  async inspReal(a, d) {
    if (!d || a.adm) return d;
    const M = (this.insC = this.insC || new Map());
    let q = M.get(a.uid);
    if (!q || q.cid !== a.cid || Date.now() - q.t > 45e3) {
      const r = a.cid
        ? await this.env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
            .bind(a.uid, a.cid)
            .first()
        : null;
      if (!r) return null;
      const c = JSON.parse(r.data),
        f = ficha(c);
      q = {
        t: Date.now(),
        cid: a.cid,
        pw: f.pw,
        hp: f.S.mhp,
        atk: f.S.atkV,
        def: f.S.def,
        L: itensDe(c).map(i => [i.name + '|' + i.r, +i.ref || 0]),
      };
      M.set(a.uid, q);
      if (M.size > 200) M.delete(M.keys().next().value);
    }
    for (const k of ['pw', 'hp', 'atk', 'def']) d[k] = Math.max(0, Math.min(+d[k] || 0, q[k] * 1.4)); // poção em uso e item recém-vestido cabem na folga
    const novo = Date.now() - q.t > 20e3; // trocou de peça depois desta leitura: a próxima já traz
    for (const k in d.eq || {}) {
      const i = d.eq[k];
      if (!i || !q.L.some(([n, f]) => n === i.name + '|' + i.r && (+i.ref || 0) <= f + 3)) {
        delete d.eq[k];
        if (novo) q.t = 0;
      }
    }
    return d;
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
    return teima(() =>
      this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts) VALUES (?, ?, ?)')
        .bind(uid, Math.round(v), Date.now())
        .run(),
    ).catch(e => this.falha('prêmio não anotado', e));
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
  /* prova para o anti-cheat (servicos/vigia.js). Não segura a mensagem que está sendo tratada */
  prova(a, k, txt) {
    if (a.adm || !(a.uid > 0)) return;
    aponta(this.env, a.uid, k, txt)
      .then(n => {
        if (n !== 2) return;
        const x = this.all().find(([, b]) => b.uid === a.uid);
        if (x) this.vigiaAvisa(...x);
      })
      .catch(e => this.falha('vigia', e));
  },
  vigiaAvisa(ws, a) {
    this.send(ws, {
      t: 'note',
      text: 'O servidor encontrou valores impossíveis nesta conta. Por alguns dias ela fica fora dos ranks e o PvP não vale pontos.',
    });
    this.suspeito(a, 'restrita pelo anti-cheat');
  },
  suspeito(a, what) {
    this.env.DB.prepare('INSERT INTO flags (user_id, name, what, ts) VALUES (?, ?, ?, ?)')
      .bind(a.uid, clip(a.name, 40), clip('pvp  : ' + what, 200), Date.now())
      .run()
      .catch(() => {});
  },
};
