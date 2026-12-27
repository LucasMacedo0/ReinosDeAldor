/* O que todas as ações da guilda usam: consultas curtas, avisos, estado completo, entrada e saída de membros. */
import { diaBR, semBR } from '../../comum/numeros.js';
import { clip } from '../../comum/texto.js';
import {
  BEN,
  BRASAO,
  CARGOS,
  CRIA,
  EXP_MS,
  G_MAX,
  LOJA,
  METAS,
  SAIU_MS,
  benCusto,
  doaMax,
  ouroG,
  tempoG,
  vagas,
  xpG,
} from '../guilda.js';
import { apelido } from '../../persistencia/registro.js';
import { mundo } from '../mundo-vivo.js';
import { nomeOk } from '../nomes.js';

export function contextoGuilda(env, u) {
  const DB = env.DB,
    now = Date.now(),
    one = (s, ...a) =>
      DB.prepare(s)
        .bind(...a)
        .first(),
    run = (s, ...a) =>
      DB.prepare(s)
        .bind(...a)
        .run(),
    pp = (s, ...a) => DB.prepare(s).bind(...a);
  const diz = (g, t) => [
    pp('INSERT INTO guild_log (guild_id, txt, ts) VALUES (?, ?, ?)', g, clip(t, 160), now),
    pp(
      'DELETE FROM guild_log WHERE guild_id = ?1 AND id NOT IN (SELECT id FROM guild_log WHERE guild_id = ?1 ORDER BY id DESC LIMIT 40)',
      g,
    ),
  ];
  const nome = id => apelido(env, id);
  const avisa = (uid, g) => mundo(env, { act: 'guild', uid, g }),
    toca = gid => mundo(env, { act: 'gmuda', gid });
  /* o tempo de subir de nível acabou? */
  const fecha = async g => {
    if (g && g.sobe && now >= g.sobe) {
      const r = await run(
        'UPDATE guilds SET lvl = lvl + 1, xp = MAX(0, xp - ?), sobe = 0 WHERE id = ? AND sobe = ?',
        xpG(g.lvl),
        g.id,
        g.sobe,
      );
      if (r.meta.changes) await DB.batch(diz(g.id, `A guilda chegou ao nível ${g.lvl + 1}!`));
      return await one('SELECT * FROM guilds WHERE id = ?', g.id);
    }
    return g;
  };
  /* fecha a expedição de quem saiu sem avisar: conta até o último salvamento lá dentro */
  const exped = async m => {
    const d = diaBR(now);
    let ms = m.exp_d === d ? m.exp_ms : 0;
    if (!m.exp_i) return { ms, ativa: 0 };
    const r = await one(
        "SELECT json_extract(srv, '$.run.t') AS t, json_extract(srv, '$.run.id') AS id FROM chars WHERE user_id = ? AND id = ?",
        u.id,
        m.exp_c || '',
      ),
      vivo = r && r.id === 'guilda' && now - r.t < 150e3,
      fim = m.exp_i + Math.max(0, EXP_MS - m.exp_ms);
    if ((vivo || now - m.exp_i < 90e3) && now < fim) return { ms: m.exp_ms + now - m.exp_i, ativa: 1, fim };
    const at = Math.min(fim, Math.max(m.exp_i, r && r.id === 'guilda' ? r.t + 30e3 : m.exp_i + 60e3)),
      us = m.exp_ms + Math.max(0, at - m.exp_i);
    await run('UPDATE guild_mem SET exp_i = 0, exp_ms = ? WHERE user_id = ? AND exp_i = ?', us, u.id, m.exp_i);
    return { ms: m.exp_d === d ? us : 0, ativa: 0 };
  };
  const estado = async () => {
    const m = await one('SELECT * FROM guild_mem WHERE user_id = ?', u.id),
      cfg = { criar: CRIA, brasao: BRASAO, cargos: CARGOS };
    if (!m || !m.guild_id) {
      const c = (
          await DB.prepare(
            'SELECT g.id, g.nome, g.icone, g.lvl FROM guild_ped p JOIN guilds g ON g.id = p.guild_id WHERE p.user_id = ? AND p.conv = 1',
          )
            .bind(u.id)
            .all()
        ).results,
        pd = (
          await DB.prepare('SELECT guild_id FROM guild_ped WHERE user_id = ? AND conv = 0').bind(u.id).all()
        ).results.map(x => x.guild_id);
      return {
        g: null,
        conv: c,
        ped: pd,
        cfg,
        agora: now,
        esp: m && m.saiu > now && m.saiu - now <= SAIU_MS ? m.saiu : 0,
      };
    }
    const g = await fecha(await one('SELECT * FROM guilds WHERE id = ?', m.guild_id));
    if (!g) return { g: null, cfg, agora: now, conv: [], ped: [] };
    const M = (
      await DB.prepare(
        `SELECT m.user_id AS id, m.cargo, m.contrib, CASE WHEN m.sem = ? THEN m.semx ELSE 0 END AS sem, m.entrou, (SELECT name FROM chars c WHERE c.user_id = m.user_id AND deleted = 0 ORDER BY updated DESC LIMIT 1) AS n, (SELECT cls FROM chars c WHERE c.user_id = m.user_id AND deleted = 0 ORDER BY updated DESC LIMIT 1) AS c, (SELECT lvl FROM chars c WHERE c.user_id = m.user_id AND deleted = 0 ORDER BY updated DESC LIMIT 1) AS l, (SELECT MAX(updated) FROM chars c WHERE c.user_id = m.user_id) AS v FROM guild_mem m WHERE m.guild_id = ? ORDER BY m.cargo DESC, m.contrib DESC`,
      )
        .bind(semBR(now), g.id)
        .all()
    ).results;
    const on = ((await mundo(env, { act: 'online', ids: M.map(x => x.id) })) || {}).on || {};
    for (const x of M) {
      x.on = on[x.id] ? 1 : 0;
      if (x.n) x.n = nomeOk(x.n, x.id);
    }
    const ped =
      m.cargo >= 1
        ? (
            await DB.prepare(
              'SELECT p.user_id AS id, p.ts, (SELECT name FROM chars c WHERE c.user_id = p.user_id AND deleted = 0 ORDER BY updated DESC LIMIT 1) AS n, (SELECT lvl FROM chars c WHERE c.user_id = p.user_id AND deleted = 0 ORDER BY updated DESC LIMIT 1) AS l FROM guild_ped p WHERE p.guild_id = ? AND p.conv = 0 ORDER BY p.ts LIMIT 40',
            )
              .bind(g.id)
              .all()
          ).results
        : [];
    for (const x of ped) if (x.n) x.n = nomeOk(x.n, x.id);
    const lg = (
        await DB.prepare('SELECT txt, ts FROM guild_log WHERE guild_id = ? ORDER BY id DESC LIMIT 25').bind(g.id).all()
      ).results,
      mural = (
        await DB.prepare(
          'SELECT id, user_id AS u, nome AS n, txt, ts FROM guild_mural WHERE guild_id = ? ORDER BY id DESC LIMIT 30',
        )
          .bind(g.id)
          .all()
      ).results,
      e = await exped(m),
      sm = semBR(now),
      cp = JSON.parse(m.compras || '{}'),
      mine = cp.s === sm ? cp : { s: sm },
      ben = JSON.parse(g.ben || 'null'),
      ch = await one('SELECT MAX(lvl) AS l FROM chars WHERE user_id = ? AND deleted = 0', u.id);
    return {
      agora: now,
      cfg,
      g: {
        id: g.id,
        nome: g.nome,
        icone: g.icone,
        lvl: g.lvl,
        max: G_MAX,
        xp: Math.round(g.xp),
        prox: xpG(g.lvl),
        custo: ouroG(g.lvl),
        tempo: tempoG(g.lvl),
        sobe: g.sobe,
        ouro: Math.round(g.ouro),
        aviso: g.aviso || '',
        modo: g.modo,
        vagas: vagas(g.lvl),
        tot: Math.round(g.tot),
        sem: g.sem === sm ? Math.round(g.semx) : 0,
        ben: ben && ben.ate > now ? { ...ben, n: BEN[ben.k][0], b: BEN[ben.k][1] } : null,
        benCusto: benCusto(g.lvl),
        bens: Object.entries(BEN).map(([k, [n, b]]) => ({ k, n, b })),
        bonus: g.lvl * 0.5,
      },
      eu: {
        cargo: m.cargo,
        contrib: Math.round(m.contrib),
        moedas: Math.floor(m.moedas),
        doou: m.doa_d === diaBR(now) ? m.doa : 0,
        doaMax: doaMax((ch && ch.l) || 1),
        exp: { resta: Math.max(0, EXP_MS - e.ms), ativa: e.ativa },
      },
      mem: M,
      ped,
      log: lg,
      mural,
      metas: METAS.map(([v, p], i) => ({ v, p, ok: !!mine['m' + i] })),
      loja: LOJA.map(([id, n, i, p, l, q, , nv]) => ({ id, n, i, p, l, q, nv: nv || 0, foi: mine[id] || 0 })),
    };
  };
  const entra = async (uid, gid, cargo = 0) => {
    // põe alguém na guilda, conferindo as vagas na mesma gravação
    const g = await one('SELECT * FROM guilds WHERE id = ?', gid);
    if (!g) return 'Essa guilda não existe mais.';
    const r = await run(
      'INSERT INTO guild_mem (user_id, guild_id, cargo, entrou) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM guild_mem WHERE guild_id = ?2) < ?5 ON CONFLICT(user_id) DO UPDATE SET guild_id = excluded.guild_id, cargo = excluded.cargo, contrib = 0, semx = 0, entrou = excluded.entrou WHERE guild_mem.guild_id = 0',
      uid,
      gid,
      cargo,
      now,
      vagas(g.lvl),
    );
    if (!r.meta.changes)
      return ((await one('SELECT guild_id AS i FROM guild_mem WHERE user_id = ?', uid)) || {}).i
        ? 'Esse jogador já está numa guilda.'
        : 'A guilda está cheia.';
    await entrou(uid, g, cargo);
    return '';
  };
  /* depois de entrar: limpa os pedidos, escreve no registro e avisa */
  const entrou = async (uid, g, cargo = 0) => {
    const gid = g.id;
    await DB.batch([
      pp('DELETE FROM guild_ped WHERE user_id = ?', uid),
      ...diz(gid, cargo === 4 ? `${await nome(uid)} fundou a guilda.` : `${await nome(uid)} entrou na guilda.`),
    ]);
    await avisa(uid, { i: g.id, n: g.nome, e: g.icone });
    await toca(gid);
  };
  const tira = async (uid, gid, txt, esp) => {
    await DB.batch([
      pp(
        'UPDATE guild_mem SET guild_id = 0, cargo = 0, contrib = 0, semx = 0, saiu = ? WHERE user_id = ? AND guild_id = ?',
        esp ? now + SAIU_MS : 0,
        uid,
        gid,
      ),
      ...diz(gid, txt),
    ]);
    await avisa(uid, null);
    await toca(gid);
  };

  return { DB, now, one, run, pp, diz, nome, avisa, toca, fecha, exped, estado, entra, entrou, tira };
}

/* compras e metas já usadas nesta semana. cp0 é o texto guardado, para a gravação falhar se outra mudou no meio */
export function comprasDaSemana(m, now) {
  const sm = semBR(now),
    cp0 = m.compras || '',
    cp = (() => {
      const o = JSON.parse(cp0 || '{}');
      return o.s === sm ? o : { s: sm };
    })();

  return { sm, cp0, cp };
}
