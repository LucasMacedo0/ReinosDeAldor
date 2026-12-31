/* Ranks: grava os recordes e monta as listas de poder, nível, torre, PvP, raide, 5×5 e guilda. */
import { SRV, SRV_NOME } from './guilda.js';
import { nomeOk } from './nomes.js';

const RC = new Map();

/* resultado de grupo: raide (melhor tempo) e 5×5 (pontos). O grupo inteiro divide a mesma posição */
export function rankGrupo(env, tipo, mem, o) {
  const M = mem.filter(m => m.id > 0).sort((a, b) => a.id - b.id);
  if (!M.length) return [];
  const ch = (o.n ? o.n + ':' : '') + M.map(m => m.id).join(','),
    J = JSON.stringify(M.map(m => ({ id: m.id, n: m.name, c: m.cls }))),
    t = Date.now();
  if (tipo === 'raide')
    return [
      env.DB.prepare(
        `INSERT INTO rk_g (tipo, srv, chave, mem, v, info, w, l, ts) VALUES ('raide', ?1, ?2, ?3, ?4, ?5, 1, 0, ?6) ON CONFLICT(tipo, srv, chave) DO UPDATE SET mem = excluded.mem, info = CASE WHEN excluded.v > rk_g.v THEN excluded.info ELSE rk_g.info END, v = MAX(rk_g.v, excluded.v), w = rk_g.w + 1, ts = excluded.ts`,
      ).bind(
        SRV,
        ch,
        J,
        (o.n === 10 ? 5e14 : 0) + (o.nv || 1) * 1e4 + 9999 - Math.min(9999, Math.round(o.tempo / 1000)),
        JSON.stringify({ n: o.n, s: Math.round(o.tempo / 1000), nv: o.nv }),
        t,
      ),
    ];
  const d = o.win ? 20 : -12;
  return [
    env.DB.prepare(
      `INSERT INTO rk_g (tipo, srv, chave, mem, v, w, l, ts) VALUES ('5x5', ?1, ?2, ?3, MAX(0, ?4), ?5, ?6, ?7) ON CONFLICT(tipo, srv, chave) DO UPDATE SET mem = excluded.mem, v = MAX(0, rk_g.v + ?4), w = rk_g.w + ?5, l = rk_g.l + ?6, ts = excluded.ts`,
    ).bind(SRV, ch, J, d, o.win ? 1 : 0, o.win ? 0 : 1, t),
  ];
}

/* linha do personagem nos ranks (a cada 5 minutos de jogo) */
export const rankChar = (env, uid, c, pw, pve) =>
  env.DB.prepare(
    'INSERT INTO rk (user_id, id, srv, name, cls, lvl, pw, pve, pd, pf) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, id) DO UPDATE SET srv = excluded.srv, name = excluded.name, cls = excluded.cls, lvl = excluded.lvl, pw = excluded.pw, pve = excluded.pve, pd = excluded.pd, pf = excluded.pf',
  ).bind(
    uid,
    c.id,
    SRV,
    String(c.name || '').slice(0, 40),
    String(c.cls || '').slice(0, 20),
    Math.floor(+c.lvl || 1),
    pw,
    pve[0],
    pve[1],
    pve[2],
  );

/* Torre Infinita: andar mais alto de cada personagem */
export const rankTorre = (env, uid, c, t) =>
  env.DB.prepare(
    'INSERT INTO rk_t (user_id, id, srv, name, cls, lvl, f, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) ON CONFLICT(user_id, id) DO UPDATE SET name = excluded.name, cls = excluded.cls, lvl = excluded.lvl, ts = CASE WHEN excluded.f > rk_t.f THEN excluded.ts ELSE rk_t.ts END, f = excluded.f',
  ).bind(
    uid,
    c.id,
    SRV,
    String(c.name || '').slice(0, 40),
    String(c.cls || '').slice(0, 20),
    Math.floor(+c.lvl || 1),
    c.torre.f,
    t,
  );

export async function ranks(env, tipo, global) {
  const k = tipo + (global ? 'g' : 's'),
    h = RC.get(k);
  if (h && Date.now() - h.t < 60e3) return h.r;
  const W = global ? '' : ` AND r.srv = '${SRV}'`;
  let L = [];
  const q = s =>
      env.DB.prepare(s)
        .all()
        .then(r => r.results),
    g = ' LEFT JOIN guild_mem m ON m.user_id = r.user_id LEFT JOIN guilds g ON g.id = m.guild_id',
    N = ` AND u.banned = 0 AND u.adm = 0 AND u.id NOT IN (SELECT user_id FROM vigia WHERE nivel = 2) AND LOWER(u.login) <> '${String(
      env.ADMIN_LOGIN || '',
    )
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')}'`,
    J = `FROM rk r JOIN users u ON u.id = r.user_id${N}${g}`,
    C = 'r.user_id AS uid, r.id, r.name AS n, r.cls AS c, r.lvl AS l, g.nome AS gn, g.icone AS ge, r.srv';
  if (tipo === 'nivel')
    L = await q(`SELECT ${C}, r.lvl AS v ${J} WHERE 1 = 1${W} ORDER BY r.lvl DESC, r.pw DESC LIMIT 100`);
  if (tipo === 'torre')
    L = await q(
      `SELECT ${C}, r.f AS v ${J.replace('FROM rk r', 'FROM rk_t r')} WHERE r.f > 0 AND r.id NOT LIKE '%:d'${W} ORDER BY r.f DESC, r.ts LIMIT 200`,
    );
  /* Torre em dupla: o recorde fica na mesma tabela, numa linha com ":d" no fim do código do personagem */
  if (tipo === 'dupla')
    L = await q(
      `SELECT ${C}, r.f AS v ${J.replace('FROM rk r', 'FROM rk_t r')} WHERE r.f > 0 AND r.id LIKE '%:d'${W} ORDER BY r.f DESC, r.ts LIMIT 200`,
    );
  if (tipo === 'poder') L = await q(`SELECT ${C}, r.pw AS v ${J} WHERE r.pw > 0${W} ORDER BY r.pw DESC LIMIT 100`);
  if (tipo === 'pve')
    L = await q(
      `SELECT ${C}, r.pve AS v, r.pd, r.pf ${J} WHERE r.pve > 0${W} ORDER BY r.pve DESC, r.pf DESC LIMIT 100`,
    );
  if (tipo === 'pvp')
    L = await q(
      `SELECT r.user_id AS uid, r.name AS n, r.pts AS v, r.w, r.l AS d, g.nome AS gn, g.icone AS ge, '${SRV}' AS srv FROM pvp r JOIN users u ON u.id = r.user_id${N}${g} WHERE r.w + r.l > 0 ORDER BY r.pts DESC, r.w DESC LIMIT 100`,
    );
  if (tipo === 'raide' || tipo === '5x5')
    L = (
      await q(
        `SELECT r.mem, r.v, r.info, r.w, r.l AS d, r.srv FROM rk_g r WHERE r.tipo = '${tipo}'${W} ORDER BY r.v DESC, r.w DESC LIMIT 50`,
      )
    ).map(r => ({
      ...r,
      mem: JSON.parse(r.mem).map(q => ({ ...q, n: nomeOk(q.n, q.id) })),
      info: JSON.parse(r.info || 'null'),
    }));
  if (tipo === 'guilda')
    L = await q(
      `SELECT r.id AS gid, r.nome AS n, r.icone AS ge, r.lvl AS l, r.tot AS v, (SELECT COUNT(*) FROM guild_mem m WHERE m.guild_id = r.id) AS q, r.srv FROM guilds r WHERE 1 = 1${W} ORDER BY r.lvl DESC, r.tot DESC LIMIT 50`,
    );
  /* contas de ADM nunca aparecem nem são indicadas: ninguém pode descobrir quem é o ADM */
  let p = 0;
  for (const r of L) {
    r.p = ++p;
    if (r.uid && r.n) r.n = nomeOk(r.n, r.uid);
  }
  const r = { tipo, global: !!global, srv: SRV_NOME, L, t: Date.now() };
  RC.set(k, { t: Date.now(), r });
  return r;
}
