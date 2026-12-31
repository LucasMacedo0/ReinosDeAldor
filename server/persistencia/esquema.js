/* Tabelas do banco (D1): cria e atualiza na primeira visita. Nomes de tabelas e colunas não mudam sem migração. */
import { G_TABELAS } from './esquema-guilda.js';

let SCHEMA_OK = false;

export async function schema(env) {
  if (SCHEMA_OK) return;
  await env.DB.batch([
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, login TEXT NOT NULL UNIQUE COLLATE NOCASE, email TEXT NOT NULL UNIQUE COLLATE NOCASE, pass TEXT NOT NULL, salt TEXT NOT NULL, adm INTEGER NOT NULL DEFAULT 0, banned INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL)`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS saves (user_id INTEGER PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL)`,
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS segredo (k TEXT PRIMARY KEY, v TEXT NOT NULL)`), // nunca sai por rota nenhuma
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS world (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated INTEGER NOT NULL, by_user INTEGER)`,
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS attempts (ip TEXT NOT NULL, ts INTEGER NOT NULL)`),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS pvp (user_id INTEGER PRIMARY KEY, name TEXT, pts INTEGER NOT NULL DEFAULT 0, w INTEGER NOT NULL DEFAULT 0, l INTEGER NOT NULL DEFAULT 0)`,
    ),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS att_ip ON attempts (ip, ts)`),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS chars (user_id INTEGER NOT NULL, id TEXT NOT NULL, name TEXT, cls TEXT, lvl INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, sid TEXT, updated INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, id))`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS metas (user_id INTEGER PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS backups (bid INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, char_id TEXT NOT NULL, name TEXT, lvl INTEGER, data TEXT NOT NULL, created INTEGER NOT NULL, why TEXT)`,
    ),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS bk_uc ON backups (user_id, char_id, created)`),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS visitas (user_id INTEGER NOT NULL, dia INTEGER NOT NULL, PRIMARY KEY (user_id, dia))`,
    ),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS visitas_dia ON visitas (dia)`),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS placar (cls TEXT NOT NULL, tipo TEXT NOT NULL, v INTEGER NOT NULL DEFAULT 0, d INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (cls, tipo))`,
    ),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS picos (dia INTEGER PRIMARY KEY, n INTEGER NOT NULL)`),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS friends (user_id INTEGER NOT NULL, friend_id INTEGER NOT NULL, st INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, PRIMARY KEY (user_id, friend_id))`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY COLLATE NOCASE, reward TEXT NOT NULL, max INTEGER NOT NULL DEFAULT 0, uses INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS code_uses (code TEXT NOT NULL COLLATE NOCASE, user_id INTEGER NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (code, user_id))`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS grants (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, gold REAL NOT NULL DEFAULT 0, lvl INTEGER NOT NULL DEFAULT 0, ts INTEGER NOT NULL)`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, by_user INTEGER NOT NULL, by_name TEXT, target INTEGER, target_name TEXT, why TEXT, msgs TEXT, ts INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0)`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS flags (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT, what TEXT NOT NULL, ts INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0)`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS admlog (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, login TEXT, what TEXT NOT NULL, ts INTEGER NOT NULL)`,
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS vigia (user_id INTEGER PRIMARY KEY, pts REAL NOT NULL DEFAULT 0, ts INTEGER NOT NULL, nivel INTEGER NOT NULL DEFAULT 0, det TEXT, livre INTEGER NOT NULL DEFAULT 0)`,
    ),
    ...G_TABELAS.map(t => env.DB.prepare(t)),
  ]);
  try {
    await env.DB.prepare('ALTER TABLE chars ADD COLUMN srv TEXT').run();
  } catch (e) {} // v53: parte do personagem que só o servidor escreve (Idle, contratos, expedição)
  /* v107: prêmio com dono (cid), item (presente) e marca de já contado */
  try {
    await env.DB.prepare('ALTER TABLE grants ADD COLUMN used INTEGER NOT NULL DEFAULT 0').run();
    await env.DB.prepare('UPDATE grants SET used = 1 WHERE ts < ?')
      .bind(Date.now() - 600e3)
      .run();
  } catch (e) {}
  for (const q of ['cid', 'item'])
    try {
      await env.DB.prepare(`ALTER TABLE grants ADD COLUMN ${q} TEXT`).run();
    } catch (e) {}
  try {
    await env.DB.prepare('ALTER TABLE grants ADD COLUMN xp INTEGER NOT NULL DEFAULT 0').run();
  } catch (e) {} // v135: experiência da arena de sobrevivência
  await escondeAdm(env);
  if (!(await env.DB.prepare('SELECT 1 AS x FROM rk LIMIT 1').first()))
    await env.DB.prepare(
      "INSERT OR IGNORE INTO rk (user_id, id, srv, name, cls, lvl) SELECT user_id, id, 'aldor-1', name, cls, lvl FROM chars WHERE deleted = 0",
    ).run(); // primeira vez: quem já existia entra nos ranks
  SCHEMA_OK = true;
}

/* v107: a primeira conta é a do ADM, então o número 1 entregava quem ele é. Ela passa a usar um número comum, em todas as tabelas de uma vez */
const TAB_ID = {
  sessions: ['user_id'],
  saves: ['user_id'],
  world: ['by_user'],
  pvp: ['user_id'],
  chars: ['user_id'],
  metas: ['user_id'],
  backups: ['user_id'],
  visitas: ['user_id'],
  friends: ['user_id', 'friend_id'],
  code_uses: ['user_id'],
  grants: ['user_id'],
  reports: ['by_user', 'target'],
  flags: ['user_id'],
  vigia: ['user_id'],
  admlog: ['user_id'],
  guild_mem: ['user_id'],
  guild_ped: ['user_id'],
  presentes: ['de', 'para'],
  sem_fofoca: ['user_id'],
  rk: ['user_id'],
  rk_t: ['user_id'],
};

async function escondeAdm(env) {
  try {
    const a = await env.DB.prepare(
      'SELECT u.id, u.adm, u.login, (SELECT MAX(id) FROM users) AS m, (SELECT COUNT(*) FROM users) AS n FROM users u ORDER BY u.id LIMIT 1',
    ).first();
    if (
      !a ||
      a.id > 3 ||
      a.n < 2 ||
      !(a.adm || (env.ADMIN_LOGIN && a.login.toLowerCase() === env.ADMIN_LOGIN.toLowerCase()))
    )
      return;
    const de = a.id,
      novo = a.m + 1 + (crypto.getRandomValues(new Uint8Array(1))[0] % 7),
      Q = [];
    for (const t in TAB_ID)
      for (const k of TAB_ID[t]) Q.push(env.DB.prepare(`UPDATE ${t} SET ${k} = ? WHERE ${k} = ?`).bind(novo, de));
    Q.push(
      env.DB.prepare('UPDATE rk_g SET mem = REPLACE(mem, ?, ?) WHERE mem LIKE ?').bind(
        `"id":${de},`,
        `"id":${novo},`,
        `%"id":${de},%`,
      ),
      env.DB.prepare('UPDATE users SET id = ? WHERE id = ?').bind(novo, de),
    );
    await env.DB.batch(Q);
  } catch (e) {
    console.log('id', e && e.message);
  }
}
