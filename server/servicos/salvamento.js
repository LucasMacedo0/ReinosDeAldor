/* SALVAMENTO: cada personagem é uma linha própria na tabela "chars".
   · Um personagem só sai da conta se o jogador apagar (e mesmo assim fica guardado).
   · A cada 30 minutos de jogo é feita uma cópia de segurança (tabela "backups").
   · Se dois aparelhos salvarem o mesmo personagem, a versão que perdeu também vira cópia.
   · O combate roda no jogo de cada um, então o servidor confere quanto ouro e nível subiram no tempo que passou e se os
     itens cabem nas regras. Estranho = aviso para o ADM. Impossível = volta ao limite (com cópia guardada). */
import {
  ARM_P,
  ARMA_Q,
  COS_P,
  COS_Q,
  PET_EVOLVE,
  PET_LADO,
  PET_Q,
  PRES_T,
  RING_REQ,
  TIT_Q,
  eventosConfere,
  torreConfere,
  wheelFor,
} from '../regras.js';
import { BACKUP_KEEP, BACKUP_MS, CHAR_ID, MAX_CHARS, MAX_SAVE } from '../config.js';
import { clip } from '../comum/texto.js';
import { dgEditada, eventoDe, lojasEditadas, precoFrag } from '../persistencia/mundo-db.js';
import { confere } from './conferencia.js';
import { metaOf } from './conta.js';
import { somaGuilda } from './guilda.js';
import { seloCobra, selosDe } from './selo.js';
import { ofensa } from './moderacao.js';
import { mundo } from './mundo-vivo.js';
import { aponta, restrito } from './vigia.js';
import { DGN, andarMax, confereJogo, proprio, srvDe } from './progresso.js';
import { VJ_VENDA } from '../../client/src/compartilhado/viajante-regras.js';

const VJ_ID = new Set(VJ_VENDA.map(q => q[0]));
import { rankChar, rankTorre } from './ranks.js';
import { temporadaConfere } from './temporada.js';
import { comitivaConfere } from './comitiva.js';
import { skinDona } from '../../client/src/compartilhado/pet-skins.js';

const NASCE = {
  lvl: 1,
  xp: 0,
  gold: 100,
  fichas: 0,
  inv: [],
  eq: {},
  mats: {},
  gems: {},
  wheel: {},
  pets: { owned: {}, active: null },
  buffs: [],
  dung: {},
  story: { c: 0, p: 0 },
  apr: {}, // v196: sem a lista o jogo entende "já sabe todas": personagem novo nascia com as dez habilidades sem pagar mestre nenhum
};

/* resultados do cassino que este salvamento já conta (ou que têm mais de 2 minutos: aí contam de qualquer jeito) */
function cassinoSoma(srv, b, c, now) {
  let s = 0,
    u = b.cn || 0;
  const nx = +(srv.cas && srv.cas.n) || 0;
  if (c.casino && +c.casino.sn > nx) c.casino.sn = nx;
  const sn = +(c.casino && c.casino.sn) || 0;
  for (const [n, d, t] of (srv.cas && srv.cas.q) || [])
    if (n > (b.cn || 0) && (n <= sn || now - t > 120e3)) {
      s += d;
      u = Math.max(u, n);
    }
  b.cn = u;
  return s;
}

/* x = { ed, ev, grant, gid, ajuda }. Devolve os avisos e a caixinha nova; muda o próprio c quando algo é impossível */
/* os comprados com fichas ficam em chars.srv.ps; os das outras lojas, na lista de cada uma */
function skinsConfere(c, srv) {
  const ps = Array.isArray(srv.ps) ? srv.ps : [];
  if (ps.length || c.ps) c.ps = [...ps];
  const dono = {
    tp: (srv.tp && srv.tp.own) || [],
    ps,
    torre: (c.torre && c.torre.loja) || {},
    fest: (c.fest && c.fest.loja) || {},
  };
  for (const o of Object.values((c.pets && c.pets.owned) || {})) if (o && o.sk && !skinDona(o.sk, dono)) delete o.sk;
}
/* v158: vestido só com o que é da pessoa. Traje, arma visual, cosmético e pet da loja que não foram comprados saem do corpo */
function vesteConfere(c) {
  const de = (o, k) => (o && Array.isArray(o[k]) ? o[k] : []),
    L = c.look,
    on = c.cosm && c.cosm.on,
    P = c.pets || {},
    tem = (T, k) => typeof k === 'string' && Object.hasOwn(T, k);
  if (L && tem(PRES_T, L.of) && !de(c.ward, 'o').includes(L.of)) L.of = null;
  if (L && tem(ARM_P, L.arm) && !de(c.ward, 'a').includes(L.arm)) L.arm = null;
  if (on && typeof on === 'object')
    for (const k in on) if (tem(COS_P, on[k]) && !de(c.cosm, 'owned').includes(on[k])) on[k] = null;
  if (P.active && !(P.owned && Object.hasOwn(P.owned, P.active))) P.active = null;
  for (const o of Object.values(P.owned || {}))
    if (o && o.forma != null) {
      const f = Math.floor(+o.forma) || 0,
        m = PET_EVOLVE.filter(l => l <= (+o.lvl || 1)).length;
      if (!(f >= 0 && f <= m)) o.forma = m;
    }
}
/* v158: cada ponto da roda no lugar certo: dentro do máximo do nó e com o anel aberto. O que passar vai para a Maestria, que não
   tem máximo: ninguém perde ponto, mas empilhar tudo no melhor nó não funciona mais */
function rodaConfere(w, spec) {
  const N = wheelFor(spec);
  let sobra = 0;
  for (const n of N)
    if (w[n.id] > n.max) {
      sobra += w[n.id] - n.max;
      w[n.id] = n.max;
    }
  for (const r of [2, 3]) {
    const dentro = N.filter(n => n.ring < r).reduce((a, n) => a + (w[n.id] || 0), 0);
    if (dentro + sobra >= RING_REQ[r]) continue;
    for (const n of N)
      if (n.ring === r && w[n.id]) {
        sobra += w[n.id];
        delete w[n.id];
      }
  }
  if (sobra) w.core = (w.core || 0) + sobra;
  return sobra;
}
function checkChar(c, r, now, x) {
  const srv = srvDe(r),
    b = srv.b || {};
  let ant = null;
  try {
    ant = r ? JSON.parse(r.data) : null;
  } catch (e) {}
  if (!ant) ant = { ...structuredClone(NASCE), cls: c.cls, spec: c.spec };
  if (!r) {
    b.t = now - 300e3;
    b.x = 0;
    b.w = 20e3;
    b.r4 = 3;
    b.r5 = 0;
    b.f = 6;
    b.h = 8;
  } // personagem novo: até 5 minutos de jogo antes do primeiro salvamento
  const cas = cassinoSoma(srv, b, c, now),
    tab = k => proprio(x.ed, k) || proprio(DGN, k),
    q = confere(c, ant, b, now, {
      dr4: srv.dr4 || 0,
      tab,
      ev: x.ev,
      loc0: srv.run && srv.run.loc,
      off: srv.off || 0,
      ej: srv.ej,
      run: srv.run,
      doado: x.grant || 0,
      xpDado: x.xpDado || 0,
      exped: x.exped,
      ft: srv.ft,
      fu: srv.fu,
      gu: srv.gu,
      cm: srv.cm,
      lojas: x.lojas,
      precoFrag,
      cassino: cas,
      selo: x.selo,
      cl: x.cl,
      mz: srv.mz,
      vig: x.vig,
      ajuda: x.ajuda,
      amigo: x.amigo,
      andarMax: (k, l) => andarMax(k, l, x.ed),
    }),
    F = q.F;
  if (q.invalido) return { F, invalido: 1 };
  let hard = !!q.duro;
  const num0 = v => (Number.isFinite(+v) ? +v : 0),
    lvl = c.lvl;
  /* roda e pets: nada pode passar do que o nível permite */
  const pts = lvl <= 300 ? lvl - 1 : 299 + Math.floor((lvl - 300) / 10),
    rodas = [c.wheel, ...Object.values(c.wheelBy && typeof c.wheelBy === 'object' ? c.wheelBy : {})];
  for (const w of rodas)
    if (w && typeof w === 'object') {
      let t = 0;
      for (const k in w) {
        const v = Math.floor(num0(w[k]));
        w[k] = v > 0 ? v : 0;
        t += w[k];
      }
      if (t > pts + 5) {
        for (const k in w) w[k] = Math.floor((w[k] * pts) / t);
        F.push(['roda', `roda com ${t} pontos, mas o nível só dá ${pts}`]);
        hard = true;
      }
    }
  /* a roda que já estava guardada assim (limites antigos) é só acertada, sem marcar ninguém */
  const roda0 = JSON.stringify(c.wheel);
  if (c.wheel && typeof c.wheel === 'object' && rodaConfere(c.wheel, c.spec)) {
    q.toca = 1;
    if (roda0 !== JSON.stringify(ant.wheel)) {
      F.push(['roda', 'pontos da roda acima do máximo do nó ou em anel fechado']);
      hard = true;
    }
  }
  for (const k in (c.pets && c.pets.owned) || {}) {
    const o = c.pets.owned[k];
    if (!o || typeof o !== 'object') {
      delete c.pets.owned[k];
      continue;
    }
    o.lvl = Math.max(1, Math.min(1000, Math.floor(num0(o.lvl)) || 1));
  }
  for (const L of [
    c.pets && c.pets.itens,
    ...Object.values((c.pets && c.pets.owned) || {}).map(o => Object.values((o && o.eq) || {})),
  ])
    if (Array.isArray(L)) {
      if (L.length > 200) L.length = 200;
      for (const i of L)
        if (i && typeof i === 'object') {
          i.r = Math.max(0, Math.min(5, num0(i.r) | 0));
          i.ref = Math.max(0, Math.min(10, num0(i.ref) | 0));
        }
    }
  /* prêmios exclusivos das quests: só fica com quem venceu de verdade (chars.srv.qs) */
  {
    const qs = srv.qs || {},
      tira = (L, Q) => (Array.isArray(L) ? L.filter(k => !Q[k] || qs[Q[k]]) : L);
    if (c.cosm) {
      c.cosm.owned = tira(c.cosm.owned, COS_Q);
      for (const k in c.cosm.on || {}) if (COS_Q[c.cosm.on[k]] && !qs[COS_Q[c.cosm.on[k]]]) c.cosm.on[k] = null;
    }
    /* visuais do Viajante: só os comprados na rota do servidor (srv.vj). Quem já tinha antes da v126 continua com eles */
    if (c.cosm && Array.isArray(c.cosm.owned)) {
      const pode = new Set([...(Array.isArray(srv.vj) ? srv.vj : []), ...((ant.cosm && ant.cosm.owned) || [])]);
      c.cosm.owned = c.cosm.owned.filter(k => !VJ_ID.has(k) || pode.has(k));
      for (const k in c.cosm.on || {}) if (VJ_ID.has(c.cosm.on[k]) && !pode.has(c.cosm.on[k])) c.cosm.on[k] = null;
    }
    if (c.ward) c.ward.a = tira(c.ward.a, ARMA_Q);
    if (c.look && ARMA_Q[c.look.arm] && !qs[ARMA_Q[c.look.arm]]) c.look.arm = null;
    c.tits = tira(c.tits, TIT_Q);
    if (c.look && TIT_Q[c.look.tt] && !qs[TIT_Q[c.look.tt]]) c.look.tt = '';
    const pw = (c.pets && c.pets.owned) || {};
    for (const k in PET_Q)
      if (pw[k] && !qs[PET_Q[k]]) {
        delete pw[k];
        if (c.pets.active === k) c.pets.active = null;
      }
    for (const k in pw) if (pw[k] && pw[k].lado && (!PET_LADO[pw[k].lado] || pw[k].lvl < 1000)) delete pw[k].lado;
  }
  /* raide: vitórias e prêmios novos só os que o servidor viu (rdMarca). O que já estava guardado fica */
  {
    const A = ant.raide || {},
      tinha = (L, k) => Array.isArray(L) && L.includes(k),
      p10 = srv.rp10,
      p5 = srv.rp5 || p10,
      tira = (o, L0, chave, k, ok) => {
        if (o && tinha(o[chave], k) && !ok && !tinha((L0 || {})[chave], k)) o[chave] = o[chave].filter(q => q !== k);
      };
    if (c.raide != null) {
      const N = {};
      for (const n of [5, 10]) {
        const a0 = Math.max(0, Math.floor(num0(A[n]))),
          k = 'rd' + n,
          v = Math.min(Math.max(a0, Math.floor(num0(c.raide[n]))), a0 + Math.max(0, num0(srv[k]) - num0(b[k])));
        N[n] = v;
        b[k] = num0(b[k]) + v - a0;
      }
      c.raide = N;
    }
    tira(c.ward, ant.ward, 'a', 'colosso', p10);
    tira(c.cosm, ant.cosm, 'owned', 'aura_colosso', p5);
    tira(c, ant, 'tits', 'Domador do Vazio', p10);
    tira(c, ant, 'tits', 'Quebra-Colosso', srv.rp5);
  }
  temporadaConfere(c, (srv.tp && srv.tp.own) || []);
  comitivaConfere(c, (srv.co && srv.co.n) || 0);
  eventosConfere(c, srv.fe, ant, srv.fg); // selos, loja e títulos dos eventos: só o que o servidor entregou
  skinsConfere(c, srv); // visual de pet: só o que foi comprado (depois das lojas, que já foram conferidas)
  vesteConfere(c);
  if (!r) c.name = clip(String(c.name || ''), 24).trim() || 'Herói';
  if (ofensa(c.name)) c.name = 'Herói';
  return { F, hard, toca: q.toca, b, loc: q.loc, k: q.k, ajuda: x.ajuda };
}

/* prêmios guardados: cada linha conta uma vez, para um personagem só. Presente de traje ou cosmético só libera aquele item.
   A marca de "já contado" entra em q, na mesma transação do salvamento: se ele falhar, o prêmio continua guardado. Se outro
   salvamento já tiver contado a linha, "used" fica vazio, o banco desfaz este e o jogo tenta de novo */
function tomaPremio(env, G, c, r, q) {
  let ant = {};
  const L = G.filter(g => !g.foi && (!g.cid || g.cid === c.id));
  if (!L.length) return 0;
  try {
    ant = r ? JSON.parse(r.data) : {};
  } catch (e) {}
  const tem = (q, i) =>
      (q.ward && Array.isArray(q.ward.o) && q.ward.o.includes(i)) ||
      (q.cosm && Array.isArray(q.cosm.owned) && q.cosm.owned.includes(i)),
    P = L.filter(g => !g.item || (tem(c, g.item) && !tem(ant, g.item)));
  let s = 0,
    x = 0;
  for (const g of P) {
    g.foi = 1;
    q.push(env.DB.prepare('UPDATE grants SET used = CASE WHEN used = 0 THEN 1 END WHERE id = ?').bind(g.id));
    s += g.gold;
    x += g.xp || 0;
  }
  return { ouro: s, xp: x };
}

/* v194: quanto a pessoa já tinha gasto na forja e nas lojas quando cada cópia foi feita (b.rh = [[hora da cópia, total]]). Restaurar uma
   cópia devolvia o ouro do refino e da compra, e a peça pronta continuava valendo */
export function marcaForja(s, now) {
  const b = s.b || {};
  return [...(Array.isArray(b.rh) ? b.rh : []).filter(q => now - q[0] < 15 * 864e5), [now, +(b.rg ?? s.rg) || 0]].slice(
    -40,
  );
}

/* um salvamento por vez em cada conta */
const FILA = new Map();

export async function saveAccount(env, uid, ...a) {
  const p = (FILA.get(uid) || Promise.resolve()).catch(() => {}).then(() => saveAccount1(env, uid, ...a));
  FILA.set(uid, p);
  try {
    return await p;
  } finally {
    if (FILA.get(uid) === p) FILA.delete(uid);
  }
}

/* b = { sid, meta, chars: [só os que mudaram], revs: {id: rev}, del: [ids apagados pelo jogador] } */
async function saveAccount1(env, uid, b, now = Date.now(), adm = false) {
  const sid = clip(b.sid, 24),
    vi = new Set(),
    list = (Array.isArray(b.chars) ? b.chars : [])
      .filter(
        c =>
          c && typeof c === 'object' && typeof c.id === 'string' && CHAR_ID.test(c.id) && !vi.has(c.id) && vi.add(c.id),
      )
      .slice(0, MAX_CHARS),
    del = [...new Set(Array.isArray(b.del) ? b.del.map(String) : [])].filter(i => CHAR_ID.test(i)).slice(0, MAX_CHARS),
    ids = list.map(c => c.id),
    out = {},
    conflict = [],
    q = [];
  const cur = new Map();
  if (ids.length)
    for (const r of (
      await env.DB.prepare(
        `SELECT id, data, rev, sid, name, lvl, updated, deleted, srv, json_extract(data, '$.xp') AS xp0, json_extract(data, '$.kills') AS kills0, json_extract(data, '$.gold') AS gold0, json_extract(data, '$.casino.ganho') AS cas0, (SELECT MAX(created) FROM backups k WHERE k.user_id = chars.user_id AND k.char_id = chars.id) AS lastbk, (SELECT MAX(created) FROM backups k WHERE k.user_id = chars.user_id AND k.char_id = chars.id AND k.why = 'outro aparelho') AS ltab FROM chars WHERE user_id = ? AND id IN (${ids.map(() => '?').join(',')})`,
      )
        .bind(uid, ...ids)
        .all()
    ).results)
      cur.set(r.id, r);
  const bk = (id, name, lvl, data, why) =>
    q.push(
      env.DB.prepare(
        'INSERT INTO backups (user_id, char_id, name, lvl, data, created, why) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).bind(uid, id, clip(name, 40), lvl | 0, data, now, why),
    );
  /* limite de personagens: conta os novos e os que voltam da lixeira, e desconta os que este mesmo pedido apaga */
  const nov = ids.filter(i => !cur.has(i)).length,
    volta = ids.filter(i => cur.has(i) && cur.get(i).deleted).length;
  if (nov + volta) {
    const n = await env.DB.prepare(
      'SELECT SUM(deleted = 0) AS n, COUNT(*) AS t, SUM(deleted = 0 AND id IN (SELECT value FROM json_each(?2))) AS d FROM chars WHERE user_id = ?1',
    )
      .bind(uid, JSON.stringify(del))
      .first();
    if ((n.n || 0) - (n.d || 0) + nov + volta > MAX_CHARS || (n.t || 0) + nov > 80)
      return { error: 'Limite de personagens.' };
  }
  const ed = ids.length ? await dgEditada(env) : null;
  const vig = !adm && ids.length ? await restrito(env, uid, now) : false,
    provas = new Map();
  const lojas = !adm && ids.length ? await lojasEditadas(env) : {};
  let fix = null,
    G = [],
    ev = {},
    junto = 0,
    amigo = null,
    exped = 0;
  if (!adm && ids.length) {
    G = (
      await env.DB.prepare(
        'SELECT id, gold, cid, item, xp FROM grants WHERE user_id = ? AND used = 0 AND ts > ? LIMIT 200',
      )
        .bind(uid, now - 30 * 864e5)
        .all()
    ).results;
    if (
      list.some(c => (c.loc && c.loc.id === 'guilda') || (c.idle && c.idle.id === 'guilda')) ||
      [...cur.values()].some(r => (srvDe(r).run || {}).id === 'guilda')
    ) {
      const g = await env.DB.prepare('SELECT exp_i, exp_ms, exp_c FROM guild_mem WHERE user_id = ? AND guild_id > 0')
        .bind(uid)
        .first();
      if (g && g.exp_i > 0 && g.exp_ms + now - g.exp_i < 2 * 3600e3 + 180e3) exped = g.exp_c || 1;
    }
    ev = await eventoDe(env);
    if (list.some(c => c.loc && c.loc.g)) {
      const q = await mundo(env, { act: 'junto', uid });
      junto = q.ok ? 1 : 0;
      amigo = q.nv;
    }
  }
  for (const c of list) {
    const r = cur.get(c.id),
      n0 = q.length;
    let text = JSON.stringify(c);
    const base = +(b.revs || {})[c.id] || 0;
    if (text.length > MAX_SAVE) continue;
    if (r && r.rev !== base && !(sid && r.sid === sid)) {
      conflict.push(c.id);
      if (!r.deleted && text !== r.data && text.length < 6e5 && now - (r.ltab || 0) > 600e3)
        bk(c.id, c.name, c.lvl, text, 'outro aparelho');
      continue;
    } // a mesma aba nunca conflita com ela mesma
    const antes = { torre: JSON.stringify(c.torre), fest: JSON.stringify(c.fest) };
    let K = null;
    if (!adm) {
      const premio = tomaPremio(env, G, c, r, q);
      let antS = null;
      try {
        antS = r ? JSON.parse(r.data) : null;
      } catch (e) {}
      const selo = await selosDe(env, uid, c, antS, srvDe(r), now);
      /* null = o mundo não respondeu: vale a conta antiga, pelo ritmo máximo do lugar */
      const co = seloCobra(env, now) ? await mundo(env, { act: 'colhido', uid, cid: c.id }) : {};
      K = checkChar(c, r, now, {
        selo,
        vig,
        cl: 'cl' in co ? co.cl || ['', 0, 0] : null,
        ed,
        ev,
        lojas,
        grant: premio.ouro,
        xpDado: premio.xp,
        exped: exped === 1 || exped === c.id,
        amigo,
        ajuda: junto ? 2 : (srvDe(r).ct || []).some(q => q.u > now) ? 1 : 0,
      });
      if (K.invalido) {
        q.length = n0;
        conflict.push(c.id);
        continue;
      }
      for (const [t, w, forte] of K.F) if (forte && !provas.has(t)) provas.set(t, w);
      for (const [t, w] of K.F)
        q.push(
          env.DB.prepare(
            'INSERT INTO flags (user_id, name, what, ts) SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM flags WHERE user_id = ? AND done = 0 AND ts > ? AND substr(what, 1, 5) = ?)',
          ).bind(
            uid,
            clip(c.name, 40),
            clip(t.padEnd(5).slice(0, 5) + ': ' + w, 200),
            now,
            uid,
            now - 1800e3,
            t.padEnd(5).slice(0, 5),
          ),
        );
      if (K.toca && !K.hard) fix = { id: c.id, tudo: c };
      if (K.hard) {
        if (!r || now - (r.lastbk || 0) > 60e3) bk(c.id, c.name, c.lvl, text, 'suspeito');
        fix = { id: c.id, tudo: c };
      }
    } else {
      let ant = null;
      try {
        ant = r ? JSON.parse(r.data) : null;
      } catch (e) {}
      torreConfere(c, ant, 1e5, 1);
      const fe = srvDe(r).fe;
      if (fe && fe.n) eventosConfere(c, fe, ant, srvDe(r).fg);
    }
    if (!fix && ['torre', 'fest'].some(k => JSON.stringify(c[k]) !== antes[k]))
      fix = { id: c.id, torre: c.torre, fest: c.fest }; // o jogo mostra sempre o que está no banco
    const J = confereJogo(
      c,
      r,
      now,
      adm
        ? new Proxy(
            {},
            {
              get: (_, k) => {
                const q = (ed || {})[k] || DGN[k];
                return q ? [q[0], q[1], true] : undefined;
              },
            },
          )
        : ed,
      K ? Math.min(6, K.k + 1) : 6,
      adm || exped === 1 || exped === c.id,
      K && K.b,
    );
    if (K) J.run.loc = K.loc;
    if (J.solta || (K && K.hard && K.b.s >= 4)) {
      if (K && K.b.s >= 4) q.push(env.DB.prepare('DELETE FROM rk WHERE user_id = ? AND id = ?').bind(uid, c.id));
      else {
        q.push(rankChar(env, uid, c, J.pw, J.pve));
        if (c.torre && c.torre.f > 0) q.push(rankTorre(env, uid, c, now));
        if (c.torre && c.torre.d > 0)
          q.push(rankTorre(env, uid, { ...c, id: c.id + ':d', torre: { f: c.torre.d } }, now));
      }
      if (J.solta && J.solta.k + J.solta.e > 0) q.push(...somaGuilda(env, uid, J.solta.k, J.solta.e, now));
    }
    for (const [t, w] of J.F)
      q.push(
        env.DB.prepare(
          'INSERT INTO flags (user_id, name, what, ts) SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM flags WHERE user_id = ? AND done = 0 AND ts > ? AND substr(what, 1, 5) = ?)',
        ).bind(uid, clip(c.name, 40), clip(t + ': ' + w, 200), now, uid, now - 1800e3, t),
      );
    text = JSON.stringify(c);
    if (r && now - (r.lastbk || 0) >= BACKUP_MS) {
      bk(c.id, r.name, r.lvl, r.data, r.lastbk ? 'a cada 30 min' : 'primeira cópia');
      if (K) K.b.rh = marcaForja(srvDe(r), now);
    }
    const rev = (r ? r.rev : 0) + 1;
    out[c.id] = rev;
    q.push(
      env.DB.prepare(
        `INSERT INTO chars (user_id, id, name, cls, lvl, data, rev, sid, updated, srv, deleted) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, json_set('{}', '$.run', json(?10), '$.b', json(?11)), 0) ON CONFLICT(user_id, id) DO UPDATE SET name = excluded.name, cls = excluded.cls, lvl = excluded.lvl, data = excluded.data, rev = excluded.rev, sid = excluded.sid, updated = excluded.updated, srv = json_remove(json_set(COALESCE(chars.srv, '{}'), '$.run', json(?10), '$.b', json(?11)), '$.off'), deleted = 0`,
      ).bind(
        uid,
        c.id,
        clip(c.name, 40),
        clip(c.cls, 20),
        c.lvl | 0 || 1,
        text,
        rev,
        sid,
        now,
        JSON.stringify(J.run),
        JSON.stringify(K ? K.b : {}),
      ),
    );
  }
  for (const id of del)
    q.push(
      env.DB.prepare('UPDATE chars SET deleted = ?, rev = rev + 1 WHERE user_id = ? AND id = ?').bind(now, uid, id),
      env.DB.prepare('DELETE FROM rk WHERE user_id = ? AND id = ?').bind(uid, id),
      env.DB.prepare('DELETE FROM rk_t WHERE user_id = ? AND (id = ? OR id = ?)').bind(uid, id, id + ':d'),
    );
  const mt = b.meta && typeof b.meta === 'object' ? JSON.stringify(metaOf(b.meta)) : '';
  if (mt && mt.length <= 200000)
    q.push(
      env.DB.prepare(
        'INSERT INTO metas (user_id, data, updated) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated = excluded.updated',
      ).bind(uid, mt, now),
    );
  const bks = [...cur.values()].filter(r => now - (r.lastbk || 0) >= BACKUP_MS);
  for (const r of bks)
    q.push(
      env.DB.prepare(
        'DELETE FROM backups WHERE user_id = ? AND char_id = ? AND bid NOT IN (SELECT bid FROM backups WHERE user_id = ? AND char_id = ? ORDER BY bid DESC LIMIT ?) AND created < ?',
      ).bind(uid, r.id, uid, r.id, BACKUP_KEEP, now - 3 * 864e5),
    );
  if (q.length) await env.DB.batch(q);
  /* anti-cheat: o que passou muito do possível vira prova (vigia.js) */
  try {
    for (const [k, w] of provas) if ((await aponta(env, uid, k, w, now)) === 2) await mundo(env, { act: 'vigia', uid });
  } catch (e) {
    console.log('vigia', String(e && e.message));
  }
  return { ok: true, revs: out, conflict, backup: bks.length, fix: fix || undefined };
}
