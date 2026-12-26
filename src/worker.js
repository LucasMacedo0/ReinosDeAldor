/* =====================================================================
   REINOS DE ALDOR — servidor (Cloudflare Workers + D1 + Durable Objects)
   · /api/*      contas, sessão, salvamento, mundo (edições do ADM), ranking
   · /api/ws     tempo real: jogadores na cidade, chat, grupo e PvP (Durable Object "World")
   · o resto     arquivos do jogo (pasta public/)
   Segurança: senhas com PBKDF2 + sal, sessão em cookie HttpOnly/Secure,
   proteção contra CSRF (cabeçalho próprio + origem), limite de tentativas,
   validação e limite de tamanho em tudo que entra.
   ===================================================================== */
const APPV = '110';                // versão do jogo (ferramentas/versao.sh troca aqui e no jogo)
const ITER = 15000;               // PBKDF2 (o plano grátis tem pouco tempo de CPU por pedido)
const SESSION_DAYS = 30;
const MAX_SAVE = 1_500_000;       // 1,5 MB por conta
const MAX_WORLD = 900_000;
const enc = new TextEncoder();
const json = (o, st = 200, h = {}) => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...h } });
const err = (msg, st = 400) => json({ error: msg }, st);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function sha(s) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))) }
async function pbkdf2(pass, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: ITER }, k, 256));
}
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0 }
/* dia de Brasília (UTC−3) em número inteiro */
const diaBR = (t = Date.now()) => Math.floor((t - 3 * 36e5) / 864e5);
/* painel de números do ADM: quem entrou, onde param e que classe vence */
async function numeros(env) {
  const h = diaBR(), de = h - 13, ini = d => d * 864e5 + 3 * 36e5, q = (s, ...a) => env.DB.prepare(s).bind(...a);
  const [V, N, P, L, C, PL, R] = await env.DB.batch([
    q('SELECT dia, COUNT(*) AS n FROM visitas WHERE dia >= ? GROUP BY dia', de),
    q('SELECT CAST((created - 10800000) / 86400000 AS INTEGER) AS dia, COUNT(*) AS n FROM users WHERE created >= ? GROUP BY dia', ini(de)),
    q('SELECT dia, n FROM picos WHERE dia >= ?', de),
    q(`SELECT lvl, CASE WHEN updated < ? THEN 1 ELSE 0 END AS parou, COUNT(*) AS n FROM (SELECT user_id, MAX(lvl) AS lvl, MAX(updated) AS updated FROM chars WHERE deleted = 0 GROUP BY user_id) GROUP BY lvl, parou`, Date.now() - 3 * 864e5),
    q('SELECT cls, COUNT(*) AS n, AVG(lvl) AS lvl FROM chars WHERE deleted = 0 GROUP BY cls'),
    q('SELECT cls, tipo, v, d FROM placar'),
    q('SELECT COUNT(DISTINCT u.id) AS novos, COUNT(DISTINCT v.user_id) AS volta FROM users u LEFT JOIN visitas v ON v.user_id = u.id AND v.dia = CAST((u.created - 10800000) / 86400000 AS INTEGER) + 1 WHERE u.created >= ? AND u.created < ?', ini(h - 14), ini(h - 1)),
  ]);
  const m = L => Object.fromEntries(L.results.map(r => [r.dia, r.n])), v = m(V), n = m(N), p = m(P);
  return { dias: Array.from({ length: 14 }, (_, i) => ({ dia: ini(de + i), v: v[de + i] || 0, n: n[de + i] || 0, p: p[de + i] || 0 })), niveis: L.results, classes: C.results, placar: PL.results, volta: R.results[0] };
}
let SCHEMA_OK = false;
async function schema(env) {
  if (SCHEMA_OK) return; await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, login TEXT NOT NULL UNIQUE COLLATE NOCASE, email TEXT NOT NULL UNIQUE COLLATE NOCASE, pass TEXT NOT NULL, salt TEXT NOT NULL, adm INTEGER NOT NULL DEFAULT 0, banned INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS saves (user_id INTEGER PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS world (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated INTEGER NOT NULL, by_user INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS attempts (ip TEXT NOT NULL, ts INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS pvp (user_id INTEGER PRIMARY KEY, name TEXT, pts INTEGER NOT NULL DEFAULT 0, w INTEGER NOT NULL DEFAULT 0, l INTEGER NOT NULL DEFAULT 0)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS att_ip ON attempts (ip, ts)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS chars (user_id INTEGER NOT NULL, id TEXT NOT NULL, name TEXT, cls TEXT, lvl INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 1, sid TEXT, updated INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, id))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS metas (user_id INTEGER PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS backups (bid INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, char_id TEXT NOT NULL, name TEXT, lvl INTEGER, data TEXT NOT NULL, created INTEGER NOT NULL, why TEXT)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS bk_uc ON backups (user_id, char_id, created)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS visitas (user_id INTEGER NOT NULL, dia INTEGER NOT NULL, PRIMARY KEY (user_id, dia))`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS visitas_dia ON visitas (dia)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS placar (cls TEXT NOT NULL, tipo TEXT NOT NULL, v INTEGER NOT NULL DEFAULT 0, d INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (cls, tipo))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS picos (dia INTEGER PRIMARY KEY, n INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS friends (user_id INTEGER NOT NULL, friend_id INTEGER NOT NULL, st INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, PRIMARY KEY (user_id, friend_id))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS codes (code TEXT PRIMARY KEY COLLATE NOCASE, reward TEXT NOT NULL, max INTEGER NOT NULL DEFAULT 0, uses INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS code_uses (code TEXT NOT NULL COLLATE NOCASE, user_id INTEGER NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (code, user_id))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS grants (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, gold REAL NOT NULL DEFAULT 0, lvl INTEGER NOT NULL DEFAULT 0, ts INTEGER NOT NULL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, by_user INTEGER NOT NULL, by_name TEXT, target INTEGER, target_name TEXT, why TEXT, msgs TEXT, ts INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS flags (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, name TEXT, what TEXT NOT NULL, ts INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS admlog (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, login TEXT, what TEXT NOT NULL, ts INTEGER NOT NULL)`),
    ...G_TABELAS.map(t => env.DB.prepare(t)),
  ]);
  try { await env.DB.prepare('ALTER TABLE chars ADD COLUMN srv TEXT').run() } catch (e) { }   // v53: parte do personagem que só o servidor escreve (Idle, contratos, expedição)
  /* v107: prêmio com dono (cid), item (presente) e marca de já contado */
  try { await env.DB.prepare('ALTER TABLE grants ADD COLUMN used INTEGER NOT NULL DEFAULT 0').run(); await env.DB.prepare('UPDATE grants SET used = 1 WHERE ts < ?').bind(Date.now() - 600e3).run() } catch (e) { }
  for (const q of ['cid', 'item']) try { await env.DB.prepare(`ALTER TABLE grants ADD COLUMN ${q} TEXT`).run() } catch (e) { }
  await escondeAdm(env);
  if (!(await env.DB.prepare('SELECT 1 AS x FROM rk LIMIT 1').first())) await env.DB.prepare("INSERT OR IGNORE INTO rk (user_id, id, srv, name, cls, lvl) SELECT user_id, id, 'aldor-1', name, cls, lvl FROM chars WHERE deleted = 0").run();   // primeira vez: quem já existia entra nos ranks
  SCHEMA_OK = true;
}
/* v107: a primeira conta é a do ADM, então o número 1 entregava quem ele é. Ela passa a usar um número comum, em todas as tabelas de uma vez */
const TAB_ID = { sessions: ['user_id'], saves: ['user_id'], world: ['by_user'], pvp: ['user_id'], chars: ['user_id'], metas: ['user_id'], backups: ['user_id'], visitas: ['user_id'], friends: ['user_id', 'friend_id'], code_uses: ['user_id'], grants: ['user_id'], reports: ['by_user', 'target'], flags: ['user_id'], admlog: ['user_id'], guild_mem: ['user_id'], guild_ped: ['user_id'], presentes: ['de', 'para'], sem_fofoca: ['user_id'], rk: ['user_id'], rk_t: ['user_id'] };
async function escondeAdm(env) {
  try {
    const a = await env.DB.prepare('SELECT u.id, u.adm, u.login, (SELECT MAX(id) FROM users) AS m, (SELECT COUNT(*) FROM users) AS n FROM users u ORDER BY u.id LIMIT 1').first(); if (!a || a.id > 3 || a.n < 2 || !(a.adm || (env.ADMIN_LOGIN && a.login.toLowerCase() === env.ADMIN_LOGIN.toLowerCase()))) return;
    const de = a.id, novo = a.m + 1 + crypto.getRandomValues(new Uint8Array(1))[0] % 7, Q = []; for (const t in TAB_ID) for (const k of TAB_ID[t]) Q.push(env.DB.prepare(`UPDATE ${t} SET ${k} = ? WHERE ${k} = ?`).bind(novo, de));
    Q.push(env.DB.prepare("UPDATE rk_g SET mem = REPLACE(mem, ?, ?) WHERE mem LIKE ?").bind(`"id":${de},`, `"id":${novo},`, `%"id":${de},%`), env.DB.prepare('UPDATE users SET id = ? WHERE id = ?').bind(novo, de)); await env.DB.batch(Q);
  } catch (e) { console.log('id', e && e.message) }
}
function cookie(req, name) { const c = req.headers.get('cookie') || ''; for (const p of c.split(';')) { const [k, ...v] = p.trim().split('='); if (k === name) return v.join('=') } return null }
async function userOf(req, env) {
  const t = cookie(req, 'aldor_s'); if (!t || !/^[0-9a-f]{64}$/.test(t)) return null;
  const r = await env.DB.prepare('SELECT u.id, u.login, u.email, u.adm, u.banned, s.expires FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?').bind(await sha(t)).first();
  if (!r || r.expires < Date.now() || r.banned) return null; return r;
}
async function newSession(env, uid, req) {
  const t = rand(32), exp = Date.now() + SESSION_DAYS * 864e5; await env.DB.prepare('INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)').bind(await sha(t), uid, exp).run();
  await env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()).run();
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `aldor_s=${t}; HttpOnly${secure}; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`;
}
async function tooMany(env, ip) { const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE ip = ? AND ts > ?').bind(ip, Date.now() - 15 * 60e3).first(); return (r && r.n) >= 15 }
async function failed(env, ip) { await env.DB.batch([env.DB.prepare('INSERT INTO attempts (ip, ts) VALUES (?, ?)').bind(ip, Date.now()), env.DB.prepare('DELETE FROM attempts WHERE ts < ?').bind(Date.now() - 864e5)]) }
async function body(req, max = 20000) { const t = await req.text(); if (t.length > max) throw new Error('grande'); try { return JSON.parse(t || '{}') } catch (e) { throw new Error('json') } }
const LOGIN_RE = /^[A-Za-z0-9_]{3,20}$/, EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
async function isAdmin(env, u) { if (!u) return false; if (u.adm) return true; const a = (env.ADMIN_LOGIN || '').toLowerCase(); return !!a && u.login.toLowerCase() === a }
/* ---------------------------------------------------------------------
   SALVAMENTO — cada personagem é uma linha própria na tabela "chars".
   · Um personagem só sai da conta se o jogador apagar (e mesmo assim fica guardado).
   · A cada 30 minutos de jogo é feita uma cópia de segurança (tabela "backups").
   · Se dois aparelhos salvarem o mesmo personagem, a versão que perdeu também vira cópia.
   --------------------------------------------------------------------- */
const BACKUP_MS = 30 * 60e3, BACKUP_KEEP = 12, CHAR_ID = /^[A-Za-z0-9_-]{1,40}$/;
const metaOf = d => { const o = { ...d }; delete o.chars; delete o.adm; delete o.online; return o };
async function loadAccount(env, uid) {
  let [cs, mt] = await env.DB.batch([env.DB.prepare('SELECT id, data, rev, srv FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY rowid').bind(uid), env.DB.prepare('SELECT data FROM metas WHERE user_id = ?').bind(uid)]);
  let meta = mt.results[0] ? JSON.parse(mt.results[0].data) : null;
  if (!meta) {   // conta do formato antigo (tudo num texto só): passa para o novo, sem apagar o antigo
    const old = await env.DB.prepare('SELECT data, updated FROM saves WHERE user_id = ?').bind(uid).first(); if (!old) return { data: null, revs: {} };
    const d = JSON.parse(old.data); meta = metaOf(d); const q = [env.DB.prepare('INSERT OR IGNORE INTO metas (user_id, data, updated) VALUES (?, ?, ?)').bind(uid, JSON.stringify(meta), old.updated)];
    for (const c of d.chars || []) if (c && CHAR_ID.test(String(c.id))) q.push(env.DB.prepare('INSERT OR IGNORE INTO chars (user_id, id, name, cls, lvl, data, rev, sid, updated) VALUES (?, ?, ?, ?, ?, ?, 1, NULL, ?)').bind(uid, c.id, clip(c.name, 40), clip(c.cls, 20), c.lvl | 0 || 1, JSON.stringify(c), old.updated));
    await env.DB.batch(q); cs = await env.DB.prepare('SELECT id, data, rev, srv FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY rowid').bind(uid).all();
  }
  const revs = {}, chars = []; for (const r of cs.results) { revs[r.id] = r.rev; try { const c = JSON.parse(r.data), fe = srvDe(r).fe; if (fe && fe.n) c.fest = { loja: {}, ...(c.fest || {}), s: +fe.s || 0, n: +fe.n || 0, w: fe.w || {} }; chars.push(c) } catch (e) { } }
  return { data: { ...meta, chars }, revs };
}
/* b = { sid, meta, chars: [só os que mudaram], revs: {id: rev}, del: [ids apagados pelo jogador] } */
/* ANTI-TRAPAÇA — o combate roda no jogo de cada um, então o servidor confere o resultado:
   quanto ouro e nível subiram no tempo que passou, e se os itens cabem nas regras.
   Estranho = vira aviso para o ADM. Impossível = volta ao limite (com cópia guardada). Nunca apaga o personagem. */
/* ---------- v53: tempo, andares e contratos contados pelo servidor ----------
   chars.srv = { run: { on, id, f, t, x, k, n }, ct: [{ n, c, u }] } — nunca vem do jogador.
   run: último salvamento com o Idle ligado (t) e o ritmo medido entre salvamentos (x = xp por segundo, k = monstros por segundo). */
const OFF_PCT = .4, OFF_MAX = 12 * 3600e3, CONTRATO_MS = 2 * 3600e3, CONTRATO_CLS = ['guerreiro', 'mago', 'arqueira', 'guardiao', 'sacerdotisa', 'necromante', 'monge', 'invocador'];
const DGN = DG_NV;   // níveis das dungeons: js/data/dgniveis.js
const MUNDO_DG = { t: 0, ed: false };   // o ADM mudou as dungeons? Então o nível exigido vem da edição dele e não desta tabela
async function dgEditada(env) { const n = Date.now(); if (n - MUNDO_DG.t > 300e3) { MUNDO_DG.t = n; const r = await env.DB.prepare("SELECT v FROM world WHERE k = 'aldor-adm-dungeons'").first(); MUNDO_DG.v = {}; if (r) try { const o = JSON.parse(r.v); for (const d of Array.isArray(o) ? o : Object.values(o)) if (d && d.id && dgNova(d)) MUNDO_DG.v[d.id] = [+d.nivel || 1, +d.nivelPorAndar || 1, (d.andares || []).some(a => a && a.nivel != null)] } catch (e) { } } return MUNDO_DG.v }
/* v106: o farm com o jogo fechado tem um banco de 12 horas. Gasta enquanto o herói farma sozinho e volta a encher no resto do tempo, hora por hora.
   ini = quando o jogo fechou · el = tempo pago · fica = o que sobra depois de pagar · agora = o que ele teria sem gastar nada */
function bancoFora(fz, ini, now) { const v = fz && Number.isFinite(+fz.v) ? Math.max(0, +fz.v) : OFF_MAX, t = fz && +fz.t || ini, lim = x => Math.max(0, Math.min(OFF_MAX, x)), tinha = lim(v + Math.max(0, ini - t)), fora = Math.max(0, now - ini), el = Math.min(tinha, fora); return { el, fica: lim(tinha - el + fora - el), agora: lim(v + Math.max(0, now - t)) } }
const srvDe = r => { try { return JSON.parse((r && r.srv) || '{}') || {} } catch (e) { return {} } };
/* andar que o nível do personagem permite: vale por personagem, não por conta */
const proprio = (o, k) => o && Object.hasOwn(o, k) ? o[k] : undefined;
function andarMax(id, lvl, ed) { const e = proprio(ed, id), q = e || proprio(DGN, id); if (!q || (e && e[2])) return 1e9; return lvl < q[0] ? 0 : Math.floor((lvl - q[0]) / q[1]) + 1 }
function confereJogo(c, r, now, ed, kMax = 6, exped = true) {
  if (!exped && c.idle && c.idle.id === 'guilda') c.idle = null; if (c.idle && typeof c.idle.id !== 'string') c.idle = null;
  dgConverte(c); const o = srvDe(r), lvl = Math.max(1, +c.lvl || 1), F = []; if (c.dung && typeof c.dung === 'object') for (const k in c.dung) { const m = andarMax(k, lvl, ed), v = Math.max(0, Math.floor(+c.dung[k] || 0)); if (v > m) { if (m) c.dung[k] = m; else delete c.dung[k]; if (v > m + 1) F.push(['andar', `andar ${v} de ${k} sem ter o nível`]) } else c.dung[k] = v }
  const run = o.run || { on: 0 }, i = c.idle && typeof c.idle === 'object' ? c.idle : null; let id = i ? clip(i.id, 30) : '';
  if (i && id !== 'guilda' && andarMax(id, lvl, ed) < 1) { c.idle = null; id = '' } if (i && id && +i.floor > andarMax(id, lvl, ed)) i.floor = andarMax(id, lvl, ed);
  if (id && r && run.on && run.id === id) { const dt = (now - run.t) / 1000; if (dt >= 5 && dt <= 300) { const x = Math.max(0, xpTotal(lvl, c.xp) - xpTotal(Math.max(1, +r.lvl || 1), r.xp0)) / dt, k = Math.min(6, Math.max(0, (+c.kills || 0) - (+r.kills0 || 0)) / dt), n = Math.min(40, (run.n || 0) + 1), w = Math.max(.05, 1 / n); run.x = (run.x || 0) + (x - (run.x || 0)) * w; run.k = (run.k || 0) + (k - (run.k || 0)) * w; run.n = n } }
  else if (id) { run.x = 0; run.k = 0; run.n = 0 }
  /* monstros para a guilda: nunca mais do que 6 por segundo */
  if (r) { const dt = Math.min(300, Math.max(0, (now - r.updated) / 1000)), k = Math.floor(Math.min(kMax * dt, Math.max(0, (+c.kills || 0) - (+r.kills0 || 0)))); if (id === 'guilda' && run.id === 'guilda') run.ge = (run.ge || 0) + k; else run.gk = (run.gk || 0) + k }
  let solta = null; if (!run.gt || now - run.gt >= 300e3) { solta = { k: run.gk || 0, e: run.ge || 0 }; run.gt = now; run.gk = 0; run.ge = 0 }
  run.on = id ? 1 : 0; run.id = id; run.f = i ? Math.max(1, Math.floor(+i.floor || 1)) : 0; run.t = now;
  /* aventureiros: só fica quem tem contrato valendo */
  const p = c.party; if (p && Array.isArray(p.members)) { const ct = o.ct ? o.ct.filter(q => q.u > now) : null; if (ct) { p.members = p.members.filter(m => m && ct.some(q => q.n === m.name)).slice(0, 4); for (const m of p.members) { const q = ct.find(q => q.n === m.name); m.cls = q.c; m.ate = q.u } } else p.members = p.members.slice(0, 4) }
  /* ranks: poder com teto pelo nível, e o andar mais fundo já vencido (pelo nível dos monstros) */
  let pve = [0, '', 0]; if (solta) for (const k in c.dung || {}) { const q = (ed || {})[k] || DGN[k], f = c.dung[k] | 0; if (!q || f < 1) continue; const v = q[0] + (f - 1) * q[1]; if (v > pve[0]) pve = [v, k, f] }
  delete c.pw; return { run, F, solta, pve, pw: solta ? ficha(c).pw : 0 };   // o poder é calculado aqui, com as regras do jogo
}
/* evento de xp, ouro e itens ligado pelo ADM */
const EV_C = { t: 0, v: {} }; async function eventoDe(env) { const n = Date.now(); if (n - EV_C.t > 30e3) { EV_C.t = n; const r = await env.DB.prepare("SELECT v FROM world WHERE k = '_evento'").first(); try { EV_C.v = JSON.parse((r && r.v) || '{}') } catch (e) { EV_C.v = {} } } const e = EV_C.v; return e.until > n - 180e3 ? e : {} }
const NASCE = { lvl: 1, xp: 0, gold: 100, fichas: 0, inv: [], eq: {}, mats: {}, gems: {}, wheel: {}, pets: { owned: {}, active: null }, buffs: [], dung: {}, story: { c: 0, p: 0 } };
/* resultados do cassino que este salvamento já conta (ou que têm mais de 2 minutos: aí contam de qualquer jeito) */
function cassinoSoma(srv, b, c, now) { let s = 0, u = b.cn || 0; const nx = +(srv.cas && srv.cas.n) || 0; if (c.casino && +c.casino.sn > nx) c.casino.sn = nx; const sn = +(c.casino && c.casino.sn) || 0; for (const [n, d, t] of (srv.cas && srv.cas.q) || []) if (n > (b.cn || 0) && (n <= sn || now - t > 120e3)) { s += d; u = Math.max(u, n) } b.cn = u; return s }
/* x = { ed, ev, grant, gid, ajuda }. Devolve os avisos e a caixinha nova; muda o próprio c quando algo é impossível */
function checkChar(c, r, now, x) {
  const srv = srvDe(r), b = srv.b || {}; let ant = null; try { ant = r ? JSON.parse(r.data) : null } catch (e) { } if (!ant) ant = { ...structuredClone(NASCE), cls: c.cls, spec: c.spec };
  if (!r) { b.t = now - 300e3; b.x = 0; b.w = 20e3; b.r4 = 3; b.r5 = 0; b.f = 6; b.h = 8 }   // personagem novo: até 5 minutos de jogo antes do primeiro salvamento
  const cas = cassinoSoma(srv, b, c, now), tab = k => proprio(x.ed, k) || proprio(DGN, k), q = confere(c, ant, b, now, { tab, ev: x.ev, loc0: srv.run && srv.run.loc, off: srv.off || 0, run: srv.run, doado: x.grant || 0, exped: x.exped, cassino: cas, ajuda: x.ajuda, andarMax: (k, l) => andarMax(k, l, x.ed) }), F = q.F; if (q.invalido) return { F, invalido: 1 }; let hard = !!q.duro; const num0 = v => Number.isFinite(+v) ? +v : 0, lvl = c.lvl;
  /* roda e pets: nada pode passar do que o nível permite */
  const pts = lvl <= 300 ? lvl - 1 : 299 + Math.floor((lvl - 300) / 10), rodas = [c.wheel, ...Object.values(c.wheelBy && typeof c.wheelBy === 'object' ? c.wheelBy : {})]; for (const w of rodas) if (w && typeof w === 'object') { let t = 0; for (const k in w) { const v = Math.floor(num0(w[k])); w[k] = v > 0 ? v : 0; t += w[k] } if (t > pts + 5) { for (const k in w) w[k] = Math.floor(w[k] * pts / t); F.push(['roda', `roda com ${t} pontos, mas o nível só dá ${pts}`]); hard = true } }
  for (const k in (c.pets && c.pets.owned) || {}) { const o = c.pets.owned[k]; if (!o || typeof o !== 'object') { delete c.pets.owned[k]; continue } o.lvl = Math.max(1, Math.min(1000, Math.floor(num0(o.lvl)) || 1)) }
  for (const L of [c.pets && c.pets.itens, ...Object.values((c.pets && c.pets.owned) || {}).map(o => Object.values((o && o.eq) || {}))]) if (Array.isArray(L)) { if (L.length > 200) L.length = 200; for (const i of L) if (i && typeof i === 'object') { i.r = Math.max(0, Math.min(5, num0(i.r) | 0)); i.ref = Math.max(0, Math.min(10, num0(i.ref) | 0)) } }
  /* prêmios exclusivos das quests: só fica com quem venceu de verdade (chars.srv.qs) */
  { const qs = srv.qs || {}, tira = (L, Q) => Array.isArray(L) ? L.filter(k => !Q[k] || qs[Q[k]]) : L; if (c.cosm) { c.cosm.owned = tira(c.cosm.owned, COS_Q); for (const k in c.cosm.on || {}) if (COS_Q[c.cosm.on[k]] && !qs[COS_Q[c.cosm.on[k]]]) c.cosm.on[k] = null } if (c.ward) c.ward.a = tira(c.ward.a, ARMA_Q); if (c.look && ARMA_Q[c.look.arm] && !qs[ARMA_Q[c.look.arm]]) c.look.arm = null; c.tits = tira(c.tits, TIT_Q); if (c.look && TIT_Q[c.look.tt] && !qs[TIT_Q[c.look.tt]]) c.look.tt = ''; const pw = (c.pets && c.pets.owned) || {}; for (const k in PET_Q) if (pw[k] && !qs[PET_Q[k]]) { delete pw[k]; if (c.pets.active === k) c.pets.active = null } for (const k in pw) if (pw[k] && pw[k].lado && (!PET_LADO[pw[k].lado] || pw[k].lvl < 1000)) delete pw[k].lado }
  eventosConfere(c, srv.fe, ant);   // selos, loja e títulos dos eventos: só o que o servidor entregou
  if (ofensa(c.name)) c.name = 'Herói'; return { F, hard, toca: q.toca, b, loc: q.loc, k: q.k, ajuda: x.ajuda };
}
/* prêmios guardados: cada linha conta uma vez, para um personagem só. Presente de traje ou cosmético só libera aquele item */
async function tomaPremio(env, G, c, r) {
  let ant = {}; const L = G.filter(g => !g.foi && (!g.cid || g.cid === c.id)); if (!L.length) return 0; try { ant = r ? JSON.parse(r.data) : {} } catch (e) { }
  const tem = (q, i) => (q.ward && Array.isArray(q.ward.o) && q.ward.o.includes(i)) || (q.cosm && Array.isArray(q.cosm.owned) && q.cosm.owned.includes(i)), P = L.filter(g => !g.item || (tem(c, g.item) && !tem(ant, g.item))); let s = 0;
  for (const g of P) { g.foi = 1; const u = await env.DB.prepare('UPDATE grants SET used = 1 WHERE id = ? AND used = 0').bind(g.id).run(); if (u.meta.changes) s += g.gold } return s;
}
/* um salvamento por vez em cada conta */
const FILA = new Map();
async function saveAccount(env, uid, ...a) { const p = (FILA.get(uid) || Promise.resolve()).catch(() => { }).then(() => saveAccount1(env, uid, ...a)); FILA.set(uid, p); try { return await p } finally { if (FILA.get(uid) === p) FILA.delete(uid) } }
async function saveAccount1(env, uid, b, now = Date.now(), adm = false) {
  const sid = clip(b.sid, 24), vi = new Set(), list = (b.chars || []).filter(c => c && typeof c === 'object' && typeof c.id === 'string' && CHAR_ID.test(c.id) && !vi.has(c.id) && vi.add(c.id)).slice(0, 12), ids = list.map(c => c.id), out = {}, conflict = [], q = [];
  const cur = new Map(); if (ids.length) for (const r of (await env.DB.prepare(`SELECT id, data, rev, sid, name, lvl, updated, deleted, srv, json_extract(data, '$.xp') AS xp0, json_extract(data, '$.kills') AS kills0, json_extract(data, '$.gold') AS gold0, json_extract(data, '$.casino.ganho') AS cas0, (SELECT MAX(created) FROM backups k WHERE k.user_id = chars.user_id AND k.char_id = chars.id) AS lastbk, (SELECT MAX(created) FROM backups k WHERE k.user_id = chars.user_id AND k.char_id = chars.id AND k.why = 'outro aparelho') AS ltab FROM chars WHERE user_id = ? AND id IN (${ids.map(() => '?').join(',')})`).bind(uid, ...ids).all()).results) cur.set(r.id, r);
  const bk = (id, name, lvl, data, why) => q.push(env.DB.prepare('INSERT INTO backups (user_id, char_id, name, lvl, data, created, why) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(uid, id, clip(name, 40), lvl | 0, data, now, why));
  const nov = ids.filter(i => !cur.has(i)).length; if (nov) { const n = await env.DB.prepare('SELECT SUM(deleted = 0) AS n, COUNT(*) AS t FROM chars WHERE user_id = ?').bind(uid).first(); if ((n.n || 0) + nov > 12 || (n.t || 0) + nov > 80) return { error: 'Limite de personagens.' } }
  const ed = ids.length ? await dgEditada(env) : null; let fix = null, G = [], ev = {}, junto = 0, exped = 0; if (!adm && ids.length) { G = (await env.DB.prepare('SELECT id, gold, cid, item FROM grants WHERE user_id = ? AND used = 0 AND ts > ? LIMIT 200').bind(uid, now - 30 * 864e5).all()).results; if (list.some(c => (c.loc && c.loc.id === 'guilda') || (c.idle && c.idle.id === 'guilda')) || [...cur.values()].some(r => ((srvDe(r).run || {}).id) === 'guilda')) { const g = await env.DB.prepare('SELECT exp_i, exp_ms, exp_c FROM guild_mem WHERE user_id = ? AND guild_id > 0').bind(uid).first(); if (g && g.exp_i > 0 && g.exp_ms + now - g.exp_i < 2 * 3600e3 + 180e3) exped = g.exp_c || 1 } ev = await eventoDe(env); if (list.some(c => c.loc && c.loc.g)) junto = (await mundo(env, { act: 'junto', uid })).ok ? 1 : 0 }
  for (const c of list) {
    const r = cur.get(c.id); let text = JSON.stringify(c); const base = +(b.revs || {})[c.id] || 0; if (text.length > MAX_SAVE) continue;
    if (r && r.rev !== base && !(sid && r.sid === sid)) { conflict.push(c.id); if (!r.deleted && text !== r.data && text.length < 6e5 && now - (r.ltab || 0) > 600e3) bk(c.id, c.name, c.lvl, text, 'outro aparelho'); continue }   // a mesma aba nunca conflita com ela mesma
    const antes = { torre: JSON.stringify(c.torre), fest: JSON.stringify(c.fest) }; let K = null; if (!adm) { K = checkChar(c, r, now, { ed, ev, grant: await tomaPremio(env, G, c, r), exped: exped === 1 || exped === c.id, ajuda: junto ? 2 : (srvDe(r).ct || []).some(q => q.u > now) ? 1 : 0 }); if (K.invalido) { K = null; conflict.push(c.id); continue } for (const [t, w] of K.F) q.push(env.DB.prepare('INSERT INTO flags (user_id, name, what, ts) SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM flags WHERE user_id = ? AND done = 0 AND ts > ? AND substr(what, 1, 5) = ?)').bind(uid, clip(c.name, 40), clip(t.padEnd(5).slice(0, 5) + ': ' + w, 200), now, uid, now - 1800e3, t.padEnd(5).slice(0, 5)));
      if (K.toca && !K.hard) fix = { id: c.id, tudo: c };
      if (K.hard) { if (!r || now - (r.lastbk || 0) > 60e3) bk(c.id, c.name, c.lvl, text, 'suspeito'); fix = { id: c.id, tudo: c } } }
    else { let ant = null; try { ant = r ? JSON.parse(r.data) : null } catch (e) { } torreConfere(c, ant, 1e5, 1); const fe = srvDe(r).fe; if (fe && fe.n) eventosConfere(c, fe, ant) }
    if (!fix && ['torre', 'fest'].some(k => JSON.stringify(c[k]) !== antes[k])) fix = { id: c.id, torre: c.torre, fest: c.fest };   // o jogo mostra sempre o que está no banco
    const J = confereJogo(c, r, now, adm ? new Proxy({}, { get: (_, k) => { const q = (ed || {})[k] || DGN[k]; return q ? [q[0], q[1], true] : undefined } }) : ed, K ? Math.min(6, K.k + 1) : 6, adm || exped === 1 || exped === c.id); if (K) J.run.loc = K.loc;
    if (J.solta || (K && K.hard && K.b.s >= 4)) { if (K && K.b.s >= 4) q.push(env.DB.prepare('DELETE FROM rk WHERE user_id = ? AND id = ?').bind(uid, c.id)); else { q.push(rankChar(env, uid, c, J.pw, J.pve)); if (c.torre && c.torre.f > 0) q.push(rankTorre(env, uid, c, now)) } if (J.solta && J.solta.k + J.solta.e > 0) q.push(...somaGuilda(env, uid, J.solta.k, J.solta.e, now)) }
    for (const [t, w] of J.F) q.push(env.DB.prepare('INSERT INTO flags (user_id, name, what, ts) SELECT ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM flags WHERE user_id = ? AND done = 0 AND ts > ? AND substr(what, 1, 5) = ?)').bind(uid, clip(c.name, 40), clip(t + ': ' + w, 200), now, uid, now - 1800e3, t)); text = JSON.stringify(c);
    if (r && now - (r.lastbk || 0) >= BACKUP_MS) bk(c.id, r.name, r.lvl, r.data, r.lastbk ? 'a cada 30 min' : 'primeira cópia');
    const rev = (r ? r.rev : 0) + 1; out[c.id] = rev;
    q.push(env.DB.prepare(`INSERT INTO chars (user_id, id, name, cls, lvl, data, rev, sid, updated, srv, deleted) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, json_set('{}', '$.run', json(?10), '$.b', json(?11)), 0) ON CONFLICT(user_id, id) DO UPDATE SET name = excluded.name, cls = excluded.cls, lvl = excluded.lvl, data = excluded.data, rev = excluded.rev, sid = excluded.sid, updated = excluded.updated, srv = json_remove(json_set(COALESCE(chars.srv, '{}'), '$.run', json(?10), '$.b', json(?11)), '$.off'), deleted = 0`).bind(uid, c.id, clip(c.name, 40), clip(c.cls, 20), c.lvl | 0 || 1, text, rev, sid, now, JSON.stringify(J.run), JSON.stringify(K ? K.b : {})));
  }
  for (const id of (b.del || []).slice(0, 12)) if (CHAR_ID.test(String(id))) q.push(env.DB.prepare('UPDATE chars SET deleted = ?, rev = rev + 1 WHERE user_id = ? AND id = ?').bind(now, uid, id), env.DB.prepare('DELETE FROM rk WHERE user_id = ? AND id = ?').bind(uid, id), env.DB.prepare('DELETE FROM rk_t WHERE user_id = ? AND id = ?').bind(uid, id));
  const mt = b.meta && typeof b.meta === 'object' ? JSON.stringify(metaOf(b.meta)) : ''; if (mt && mt.length <= 200000) q.push(env.DB.prepare('INSERT INTO metas (user_id, data, updated) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated = excluded.updated').bind(uid, mt, now));
  const bks = [...cur.values()].filter(r => now - (r.lastbk || 0) >= BACKUP_MS); for (const r of bks) q.push(env.DB.prepare('DELETE FROM backups WHERE user_id = ? AND char_id = ? AND bid NOT IN (SELECT bid FROM backups WHERE user_id = ? AND char_id = ? ORDER BY bid DESC LIMIT ?) AND created < ?').bind(uid, r.id, uid, r.id, BACKUP_KEEP, now - 3 * 864e5));
  if (q.length) await env.DB.batch(q); return { ok: true, revs: out, conflict, backup: bks.length, fix: fix || undefined };
}
/* fala com o mundo em tempo real (Durable Object) */
async function mundo(env, o) { try { return await (await env.WORLD.get(env.WORLD.idFromName('aldor')).fetch('https://mundo/mod', { method: 'POST', body: JSON.stringify(o) })).json() } catch (e) { return {} } }
/* nome do personagem mais recente: é o que os outros veem no lugar do login */
async function apelido(env, uid) { const r = await env.DB.prepare('SELECT name FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY updated DESC LIMIT 1').bind(uid).first(); return (r && r.name) || 'Um jogador' }
async function admLog(env, u, what) { await env.DB.prepare('INSERT INTO admlog (user_id, login, what, ts) VALUES (?, ?, ?, ?)').bind(u.id, u.login, clip(what, 200), Date.now()).run() }
const num = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d };
/* prêmio de código: só campos conhecidos, com limites */
function cleanReward(r) {
  r = r && typeof r === 'object' ? r : {}; const o = {}; if (+r.gold) o.gold = Math.floor(num(r.gold, 0, 1e12)); if (+r.fichas) o.fichas = Math.floor(num(r.fichas, 0, 1e6)); if (+r.ph) o.ph = Math.floor(num(r.ph, 0, 9999)); if (+r.pm) o.pm = Math.floor(num(r.pm, 0, 9999)); if (+r.gemas) o.gemas = Math.floor(num(r.gemas, 0, 100));
  if (r.item != null && r.item !== '') o.item = num(r.item, 0, 5) | 0; if (typeof r.cosm === 'string' && /^[a-z_]{2,30}$/.test(r.cosm)) o.cosm = r.cosm; if (typeof r.mat === 'string' && /^[a-z_]{2,30}$/.test(r.mat) && +r.matN) { o.mat = r.mat; o.matN = Math.floor(num(r.matN, 1, 99999)) } if (r.msg) o.msg = clip(r.msg, 120); return o;
}
/* v106: gasto feito numa rota do servidor (aventureiro, guilda, doação). Entra na mesma conta do cassino: quem não descontar no próprio jogo paga na conferência.
   Devolve o número do lançamento, 0 para o ADM e -1 se falta ouro */
const junta = P => { while (P.length > 300) { const a = P.shift(); P[0] = [P[0][0], a[1] + P[0][1], a[2]] } return P };
async function cobra(env, u, id, custo) {
  if (await isAdmin(env, u)) return 0; for (let k = 0; k < 3; k++) {
    const r = await env.DB.prepare("SELECT srv, json_extract(data, '$.gold') AS g, json_extract(data, '$.casino.sn') AS sn FROM chars WHERE user_id = ? AND id = ? AND deleted = 0").bind(u.id, id).first(); if (!r) return -1;
    const s = srvDe(r), C = s.cas || { n: 0, q: [] }, ja = Math.max((s.b || {}).cn || 0, 0), pend = C.q.filter(q => q[0] > ja), g = (+r.g || 0) + pend.reduce((a, q) => a + Math.min(0, q[1]), 0); if (g < custo * .98) return -1; const n = C.n + 1; pend.push([n, -custo, Date.now()]);
    const up = await env.DB.prepare("UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.cas', json(?)) WHERE user_id = ? AND id = ? AND COALESCE(json_extract(srv, '$.cas.n'), 0) = ?").bind(JSON.stringify({ n, q: junta(pend) }), u.id, id, C.n).run(); if (up.meta.changes) return n } return -1;
}
const PEDE = new Map(), MIGR = new Set(), SALVA = new Map();
async function loadAccountOnce(env, uid) { if (MIGR.has(uid)) return; if (!(await env.DB.prepare('SELECT 1 FROM metas WHERE user_id = ?').bind(uid).first())) await loadAccount(env, uid); MIGR.add(uid) }
/* ---------- cassino: a sorte é do servidor. delta = fichas ganhas ou perdidas ---------- */
const CAS_T = new Map(), dado = n => { const L = 4294967296 - 4294967296 % n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= L); return a[0] % n };
const VERM = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]), bjV = h => { let t = 0, a = 0; for (const c of h) { const v = c % 13; t += v === 0 ? 11 : v >= 9 ? 10 : v + 1; if (!v) a++ } while (t > 21 && a) { t -= 10; a-- } return t };
function joga(b, bj, tem) {
  const v = Math.floor(+b.v || 0), q = String(b.q || ''), aposta = () => !(v >= 1 && v <= 1e9) ? 'Aposta inválida.' : v > tem ? 'Você não tem essas fichas.' : '';
  if (b.jogo === 'dados') { const M = { baixo: 1, alto: 1, sete: 4, par: 5 }; if (!M[q]) return { erro: 'Palpite inválido.' }; const e = aposta(); if (e) return { erro: e }; const x = dado(6) + 1, y = dado(6) + 1, s = x + y, w = q === 'baixo' ? s <= 6 : q === 'alto' ? s >= 8 : q === 'sete' ? s === 7 : x === y; return { r: { a: x, b: y, win: w }, delta: w ? v * M[q] : -v, bj } }
  if (b.jogo === 'roleta') { const num = b.num | 0, n = dado(37), T = { v: VERM.has(n), p: n > 0 && !VERM.has(n), par: n > 0 && n % 2 === 0, imp: n % 2 === 1, baixo: n >= 1 && n <= 18, alto: n >= 19, n: n === num }; if (!(q in T) || (q === 'n' && (num < 0 || num > 36))) return { erro: 'Palpite inválido.' }; const e = aposta(); if (e) return { erro: e }; return { r: { n, win: T[q] }, delta: T[q] ? v * (q === 'n' ? 35 : 1) : -v, bj } }
  if (b.jogo !== 'cartas') return { erro: 'Jogo inválido.' }; const tira = h => { let c; do c = dado(52); while ([...h.p, ...h.d].includes(c)); return c };
  const fim = (h, nat) => { const pv = bjV(h.p); if (pv <= 21 && !nat) while (bjV(h.d) < 17) h.d.push(tira(h)); const dv = bjV(h.d), g = pv > 21 ? 0 : nat && dv !== 21 ? Math.floor(h.v * 2.5) : dv > 21 || pv > dv ? h.v * 2 : pv === dv ? h.v : 0; return { r: { p: h.p, d: h.d, v: h.v, fim: 1, nat: nat ? 1 : 0, paga: g }, delta: g, bj: null } };
  if (q === 'deal') { if (bj) return { erro: 'Termine a mão que está na mesa.' }; const e = aposta(); if (e) return { erro: e }; const h = { v, p: [], d: [] }; h.p.push(tira(h)); h.p.push(tira(h)); h.d.push(tira(h)); h.d.push(tira(h)); if (bjV(h.p) === 21) { const f = fim(h, 1); f.delta -= v; return f } return { r: { p: h.p, d: [h.d[0]], v }, delta: -v, bj: h } }
  if (!bj) return { erro: 'Nenhuma mão na mesa. Distribua as cartas.' }; if (q === 'hit') { bj.p.push(tira(bj)); if (bjV(bj.p) > 21) return fim(bj); return { r: { p: bj.p, d: [bj.d[0]], v: bj.v }, delta: 0, bj } } if (q === 'stand') return fim(bj);
  if (q === 'double') { if (bj.p.length !== 2) return { erro: 'Só dá para dobrar com duas cartas.' }; if (bj.v > tem) return { erro: 'Você não tem essas fichas.' }; const x = bj.v; bj.v *= 2; bj.p.push(tira(bj)); const f = fim(bj); f.delta -= x; return f }
  if (q === 'ver') return { r: { p: bj.p, d: [bj.d[0]], v: bj.v }, delta: 0, bj }; return { erro: 'Jogada inválida.' };
}
async function api(req, env, url) {
  const m = req.method, p = url.pathname, ip = req.headers.get('cf-connecting-ip') || 'local';
  if (m !== 'GET' && m !== 'HEAD') {   // CSRF: só aceita pedidos do próprio jogo
    if (req.headers.get('x-aldor') !== '1') return err('pedido recusado', 403);
    const o = req.headers.get('origin'); if (o && o !== url.origin) return err('origem recusada', 403);
  }
  { const k = PEDE.get(ip) || { t: 0, n: 0 }, n0 = Date.now(); if (n0 - k.t > 60e3) { k.t = n0; k.n = 0 } if (++k.n > 240) return err('Pedidos demais. Espere um minuto.', 429); PEDE.set(ip, k); if (PEDE.size > 3000) PEDE.delete(PEDE.keys().next().value) }   // antes de tocar no banco
  await schema(env);
  if (p === '/api/health') return json({ ok: true, v: APPV, t: Date.now() });
  if (p === '/api/register' && m === 'POST') {
    if (await tooMany(env, ip)) return err('Muitas tentativas. Espere 15 minutos.', 429);
    let b; try { b = await body(req) } catch (e) { return err('Pedido inválido.') }
    const login = String(b.login || '').trim(), email = String(b.email || '').trim().toLowerCase(), pass = String(b.senha || '');
    const novas = await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE ip = ? AND ts > ?').bind('r' + ip, Date.now() - 3600e3).first(); if (ip !== 'local' && novas.n >= 15) return err('Muitas contas novas neste endereço. Tente de novo em uma hora.', 429);
    if (!LOGIN_RE.test(login)) return err('O login precisa ter de 3 a 20 letras, números ou _.');
    if (!EMAIL_RE.test(email) || email.length > 254) return err('E-mail inválido.');
    if (pass.length < 8 || pass.length > 128) return err('A senha precisa ter de 8 a 128 caracteres.');
    if (await env.DB.prepare('SELECT 1 FROM users WHERE login = ? OR email = ?').bind(login, email).first()) { await failed(env, ip); return err('Esse login ou e-mail já está em uso.', 409) }
    const salt = rand(16), hash = await pbkdf2(pass, salt), first = !(await env.DB.prepare('SELECT 1 FROM users LIMIT 1').first());
    const adm = first || (env.ADMIN_LOGIN && login.toLowerCase() === env.ADMIN_LOGIN.toLowerCase()) ? 1 : 0;   // a primeira conta criada vira ADM
    const r = await env.DB.prepare('INSERT INTO users (login, email, pass, salt, adm, created) VALUES (?, ?, ?, ?, ?, ?)').bind(login, email, hash, salt, adm, Date.now()).run();
    const uid = r.meta.last_row_id; await failed(env, 'r' + ip); return json({ login, adm: !!adm, data: null, revs: {} }, 200, { 'set-cookie': await newSession(env, uid, req) });
  }
  if (p === '/api/login' && m === 'POST') {
    if (await tooMany(env, ip)) return err('Muitas tentativas. Espere 15 minutos.', 429);
    let b; try { b = await body(req) } catch (e) { return err('Pedido inválido.') }
    const id = String(b.id || '').trim(), pass = String(b.senha || ''); if (!id || !pass || id.length > 254 || pass.length > 128) return err('Preencha login e senha.');
    const alvo = 'l' + clip(id.toLowerCase(), 60); if (await tooMany(env, alvo)) return err('Muitas tentativas nesta conta. Espere 15 minutos.', 429);   // também por conta, para quem troca de endereço
    const u = await env.DB.prepare('SELECT * FROM users WHERE login = ? OR email = ?').bind(id, id.toLowerCase()).first();
    const h = u ? await pbkdf2(pass, u.salt) : await pbkdf2(pass, 'x'.repeat(32));
    if (!u || !safeEq(h, u.pass)) { await failed(env, ip); await failed(env, alvo); return err('Login ou senha incorretos.', 401) }
    if (u.banned) return err('Esta conta está bloqueada.', 403);
    return json({ login: u.login, adm: await isAdmin(env, u), ...await loadAccount(env, u.id) }, 200, { 'set-cookie': await newSession(env, u.id, req) });
  }
  if (p === '/api/logout' && m === 'POST') { const t = cookie(req, 'aldor_s'); if (t) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await sha(t)).run(); return json({ ok: true }, 200, { 'set-cookie': 'aldor_s=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }) }
  if (p === '/api/instalador' && m === 'GET') {   // instalador do Windows com o endereço deste servidor gravado dentro
    const r = await env.ASSETS.fetch(new Request(url.origin + '/downloads/ReinosDeAldor-base.exe')); if (!r.ok) return err('Instalador indisponível.', 404);
    const b = new Uint8Array(await r.arrayBuffer()), mk = new TextEncoder().encode('@@ALDOR_URL@@'), u = new TextEncoder().encode(url.origin + '/');
    let at = -1; for (let i = 0; i <= b.length - mk.length && at < 0; i++) { let ok = true; for (let j = 0; j < mk.length; j++) if (b[i + j] !== mk[j]) { ok = false; break } if (ok) at = i }
    if (at >= 0 && u.length < 280) { const s0 = at + mk.length; b.fill(0, s0, at + 300); b.set(u, s0) }
    return new Response(b, { headers: { 'content-type': 'application/vnd.microsoft.portable-executable', 'content-disposition': 'attachment; filename="Instalar Reinos de Aldor.exe"', 'cache-control': 'no-store' } }) }
  if (p === '/api/world' && m === 'GET') { const r = await env.DB.prepare('SELECT k, v FROM world').all(); const o = {}; for (const x of r.results) o[x.k] = x.v; return json(o) }
  if (p.startsWith('/api/world/') && m === 'GET') { const k = decodeURIComponent(p.slice(11)), r = await env.DB.prepare('SELECT v FROM world WHERE k = ?').bind(k).first(); return json({ k, v: r ? r.v : null }) }
  if (p === '/api/rank' && m === 'GET') { const r = await env.DB.prepare('SELECT p.name, p.pts, p.w, p.l FROM pvp p JOIN users u ON u.id = p.user_id WHERE u.adm = 0 AND u.banned = 0 AND LOWER(u.login) <> ? ORDER BY p.pts DESC, p.w DESC LIMIT 50').bind(String(env.ADMIN_LOGIN || '').toLowerCase()).all(); return json(r.results) }
  if (p === '/api/ranks' && m === 'GET') { const t = url.searchParams.get('t'); if (!['poder', 'nivel', 'pvp', 'pve', 'torre', 'raide', '5x5', 'guilda'].includes(t)) return err('Rank inválido.'); return json(await ranks(env, t, url.searchParams.get('e') === 'global')) }
  const u = await userOf(req, env); if (!u) return err('Entre na sua conta.', 401);
  if (p === '/api/guilda' || (p === '/api/guildas' && m === 'GET')) return guildaApi(req, env, url, u, { json, err, body, ofensa, mundo, clip, adm: () => isAdmin(env, u), cobra: (id, v) => cobra(env, u, id, v) });
  if (p === '/api/me' && m === 'GET') return json({ login: u.login, adm: await isAdmin(env, u), ...await loadAccount(env, u.id) });
  /* presente para um amigo: o servidor confere a amizade, o preço e as fichas */
  if (p === '/api/presentes') {
    const DB = env.DB, heroi = id => DB.prepare("SELECT name, cls, json_extract(data, '$.ward.o') AS o, json_extract(data, '$.cosm.owned') AS c FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY updated DESC LIMIT 1").bind(id).first(), amigo = id => DB.prepare('SELECT 1 AS x FROM friends WHERE user_id = ? AND friend_id = ? AND st = 1').bind(u.id, id).first(), J = t => { try { return JSON.parse(t) || [] } catch (e) { return [] } };
    if (m === 'GET') { const para = +url.searchParams.get('para') || 0; if (!para) return json({ L: (await DB.prepare('SELECT id, nome AS de, tipo, item FROM presentes WHERE para = ? AND st = 0 ORDER BY id LIMIT 20').bind(u.id).all()).results });
      if (!(await amigo(para))) return err('Só dá para presentear amigos.'); const h = await heroi(para); if (!h) return err('Esse amigo ainda não tem personagem.'); const pd = (await DB.prepare('SELECT item FROM presentes WHERE para = ? AND st = 0').bind(para).all()).results.map(x => x.item); return json({ nome: h.name, cls: h.cls, tem: [...J(h.o), ...J(h.c), ...pd], precos: { of: Object.fromEntries(Object.entries(PRES_T).filter(([, q]) => q[1] === h.cls).map(([k, q]) => [k, q[0]])), cos: PRES_C } }) }
    let b; try { b = await body(req) } catch (e) { return err('Inválido.') }
    if (b.a === 'manda') { const para = +b.para || 0, tipo = b.tipo === 'of' ? 'of' : 'cos', item = clip(b.item, 40), q = tipo === 'of' ? Object.hasOwn(PRES_T, item) && PRES_T[item] : Object.hasOwn(PRES_C, item) && [PRES_C[item]], pr = q && q[0]; if (!pr || !(await amigo(para))) return err('Não dá para enviar esse presente.'); const h = await heroi(para); if (!h) return err('Esse amigo ainda não tem personagem.'); if (q[1] && q[1] !== h.cls) return err('Esse traje é de outra classe.');
      if ([...J(h.o), ...J(h.c)].includes(item) || await DB.prepare('SELECT 1 AS x FROM presentes WHERE para = ? AND item = ? AND st = 0').bind(para, item).first()) return err('Seu amigo já tem isso.'); if ((await DB.prepare('SELECT COUNT(*) AS n FROM presentes WHERE de = ? AND ts > ?').bind(u.id, Date.now() - 864e5).first()).n >= 10) return err('Você já mandou 10 presentes hoje. Amanhã dá para mandar mais.');
      const r = await DB.prepare("UPDATE chars SET data = json_set(data, '$.fichas', json_extract(data, '$.fichas') - ?1) WHERE user_id = ?2 AND id = ?3 AND deleted = 0 AND json_extract(data, '$.fichas') >= ?1").bind(pr, u.id, String(b.eu || '')).run(); if (!r.meta.changes) return err('Faltam fichas.'); const eu = (await DB.prepare('SELECT name FROM chars WHERE user_id = ? AND id = ?').bind(u.id, String(b.eu || '')).first() || {}).name || 'Um amigo';
      await DB.prepare('INSERT INTO presentes (de, nome, para, tipo, item, ts) VALUES (?, ?, ?, ?, ?, ?)').bind(u.id, clip(eu, 40), para, tipo, item, Date.now()).run(); await mundo(env, { act: 'pres', uid: para, de: clip(eu, 40) }); return json({ ok: true, p: pr }) }
    if (b.a === 'abre') { const g = await DB.prepare('SELECT * FROM presentes WHERE id = ? AND para = ? AND st = 0').bind(+b.id || 0, u.id).first(); if (!g) return err('Esse presente já foi aberto.'); const h = await DB.prepare('SELECT cls FROM chars WHERE user_id = ? AND id = ? AND deleted = 0').bind(u.id, String(b.eu || '')).first(); if (!h || (g.tipo === 'of' && (PRES_T[g.item] || [])[1] !== h.cls)) return err('Entre com um herói da classe desse traje.'); const r = await DB.prepare('UPDATE presentes SET st = 1 WHERE id = ? AND st = 0').bind(g.id).run(); if (r.meta.changes) await DB.prepare('INSERT INTO grants (user_id, gold, ts, cid, item) VALUES (?, ?, ?, ?, ?)').bind(u.id, 9 * (g.tipo === 'of' ? (PRES_T[g.item] || [0])[0] : PRES_C[g.item] || 0), Date.now(), String(b.eu), g.item).run(); return r.meta.changes ? json({ ok: true }) : err('Esse presente já foi aberto.') } return err('Inválido.');
  }
  /* fofocas da Dona Lia: só o que já é público nos ranks. O ADM nunca aparece (os ranks já o escondem), nem quem desligou */
  if (p === '/api/fofocas') {
    if (m === 'POST') { let b; try { b = await body(req) } catch (e) { return err('Inválido.') } await env.DB.prepare(b.off ? 'INSERT OR IGNORE INTO sem_fofoca (user_id) VALUES (?)' : 'DELETE FROM sem_fofoca WHERE user_id = ?').bind(u.id).run(); FOF.t = 0; return json({ off: b.off ? 1 : 0 }) }
    if (Date.now() - FOF.t > 6e5) { const S = new Set((await env.DB.prepare('SELECT user_id AS i FROM sem_fofoca').all()).results.map(x => x.i)), L = []; for (const [t, k, n] of [['nivel', 'nivel', 4], ['poder', 'poder', 3], ['torre', 'torre', 4], ['pvp', 'pvp', 2], ['pve', 'subiu', 3], ['guilda', 'guilda', 2]]) for (const r of (await ranks(env, t, false)).L.slice(0, n)) if (r.n && !S.has(r.uid)) L.push({ k, n: r.n, v: t === 'pve' ? r.pf : Math.round(r.v ?? r.l), u: r.uid }); for (const x of L) if (x.k === 'guilda') { const g = (await ranks(env, 'guilda', false)).L.find(q => q.n === x.n); if (g) x.v = g.l }
      for (const r of (await ranks(env, 'raide', false)).L.slice(0, 2)) { const g = (r.mem || [])[0]; if (g && !(r.mem || []).some(q => S.has(q.id))) { const a = await env.DB.prepare('SELECT 1 AS x FROM users WHERE adm = 1 AND id IN (' + r.mem.map(() => '?').join(',') + ')').bind(...r.mem.map(q => q.id)).first(); if (!a) L.push({ k: 'raide', n: g.n, v: r.w + (r.w === 1 ? ' vez' : ' vezes'), u: g.id }) } } FOF.L = L; FOF.t = Date.now() }
    const off = !!(await env.DB.prepare('SELECT 1 AS x FROM sem_fofoca WHERE user_id = ?').bind(u.id).first()); return json({ off: off ? 1 : 0, L: FOF.L.filter(x => x.u !== u.id).sort(() => Math.random() - .5).slice(0, 7).map(({ u, ...x }) => x) });
  }
  /* comparar atributos: os dois são calculados aqui, com o que está salvo e sem efeitos temporários */
  if (p === '/api/comparar' && m === 'GET') {
    const id = +url.searchParams.get('id') || 0, eu = String(url.searchParams.get('eu') || ''), k = CMP_T.get(u.id) || 0; if (Date.now() - k < 1500) return err('Espere um instante e tente de novo.', 429); CMP_T.set(u.id, Date.now()); if (CMP_T.size > 1000) CMP_T.clear();
    const podeVer = id && (id === u.id || ((await mundo(env, { act: 'online', ids: [id] })).on || {})[id] || await env.DB.prepare('SELECT 1 AS x FROM friends WHERE user_id = ? AND friend_id = ? AND st = 1').bind(u.id, id).first()); if (!podeVer) return err('Este jogador não está no jogo agora.');
    const on = id ? ((await mundo(env, { act: 'online', ids: [id] })).on || {})[id] : null, [a, b] = await env.DB.batch([env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ? AND deleted = 0').bind(u.id, eu), env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY name = ? DESC, updated DESC LIMIT 1').bind(id, on ? on.name : '')]); if (!a.results[0]) return err('Espere o seu personagem ser salvo e tente de novo.'); if (!b.results[0]) return err('Este jogador ainda não tem personagem.');
    const F = r => { const c = JSON.parse(r.data), f = ficha(c), S = f.S; return { n: c.name, c: c.cls, s: c.spec, l: c.lvl, pw: f.pw, hp: S.mhp, atk: S.atkV, def: S.def, cr: S.crit, cd: S.critDmg, as: 1000 / S.aspd, cdr: S.cdr, ls: S.B.ls, ms: S.mspd, xp: S.B.xp, ou: S.B.gold, mf: S.B.mf } }; return json({ eu: F(a.results[0]), ele: F(b.results[0]) });
  }
  if (p === '/api/save' && m === 'PUT') {
    { const k = SALVA.get(u.id) || { t: 0, n: 0 }, n0 = Date.now(); if (n0 - k.t > 60e3) { k.t = n0; k.n = 0 } if (++k.n > 40) return err('Salvando rápido demais. Espere um pouco.', 429); SALVA.set(u.id, k); if (SALVA.size > 2000) SALVA.delete(SALVA.keys().next().value) }
    const t = await req.text(); if (t.length > MAX_SAVE) return err('Save grande demais.', 413);
    let b; try { b = JSON.parse(t) } catch (e) { return err('Save inválido.') } if (!b || typeof b !== 'object') return err('Save inválido.');
    await loadAccountOnce(env, u.id);
    if (b.data && Array.isArray(b.data.chars)) {   // aba aberta antes da atualização: aceita o formato antigo, sem nunca apagar ninguém
      const revs = {}; for (const c of b.data.chars) if (c) revs[c.id] = 1; const r = await saveAccount(env, u.id, { sid: 'v1', meta: b.data, chars: b.data.chars, revs }, Date.now(), await isAdmin(env, u));
      return r.conflict && r.conflict.length ? json({ error: 'conflito' }, 409) : json({ ok: true, rev: (+b.rev || 0) + 1 }) }
    if (!Array.isArray(b.chars)) return err('Save inválido.'); const r = await saveAccount(env, u.id, b, Date.now(), await isAdmin(env, u)); return r.error ? err(r.error) : json(r);
  }
  /* a conexão caiu no fim de um evento: os pontos chegam por aqui e o prêmio é entregue uma vez só */
  if (p === '/api/evfim' && m === 'POST') { let b; try { b = await body(req) } catch (e) { return err('Inválido.') } if (!CHAR_ID.test(String(b.cid || ''))) return err('Inválido.'); return json(await mundo(env, { act: 'evtarde', uid: u.id, cid: String(b.cid), id: clip(b.id, 24), p: Math.floor(num(b.p, 0, 1e4)) })) }
  /* entrou com um personagem: o servidor diz quanto tempo passou, o ritmo do Idle e os contratos que ainda valem. Cada período é pago uma vez só */
  if (p === '/api/entrar' && m === 'POST') {
    let b; try { b = await body(req) } catch (e) { return err('Inválido.') } const id = String(b.id || ''), now = Date.now(); if (!CHAR_ID.test(id)) return err('Inválido.');
    const r = await env.DB.prepare("SELECT srv, updated, json_extract(data, '$.party.members') AS pm, json_extract(data, '$.afkMine') AS am FROM chars WHERE user_id = ? AND id = ? AND deleted = 0").bind(u.id, id).first(); if (!r) return json({ el: 0, ct: [], agora: now, guild: await guildaCurta(env, u.id) });
    const o = srvDe(r), run = o.run && o.run.id === 'guilda' ? { ...o.run, on: 0 } : o.run, ini = (run && run.t) || r.updated, B = bancoFora(o.fz, ini, now), dg = !run || !!run.on, el = dg ? B.el : Math.min(OFF_MAX, Math.max(0, now - ini)), out = { el: 0, xps: 0, kps: 0, agora: now, fz: B.agora, foi: 0 }; let ct = o.ct;
    const cx = o.b && o.b.t ? `, '$.b.t', ${Math.floor(Math.max(+o.b.t || 0, now - 180e3))}` : '';   // o tempo com o jogo fechado não vale também como tempo jogado
    if (!ct) { ct = []; try { for (const m of JSON.parse(r.pm || '[]').slice(0, 4)) if (m && CONTRATO_CLS.includes(m.cls)) ct.push({ n: clip(m.name, 24), c: m.cls, u: now + CONTRATO_MS }) } catch (e) { } }   // quem já tinha aventureiros ganha um último contrato de 2 horas
    ct = ct.filter(q => q.u > now); const novo = { ...(run || { on: 0 }), t: now };
    if (el >= 60e3 && ((run && run.on) || r.am || !run)) { const q = await env.DB.prepare("UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.run', json(?), '$.ct', json(?), '$.fz', json(?), '$.off', COALESCE(json_extract(srv, '$.off'), 0) + ?" + cx + ") WHERE user_id = ? AND id = ? AND COALESCE(json_extract(srv, '$.run.t'), 0) = ?").bind(JSON.stringify(novo), JSON.stringify(ct), JSON.stringify(dg ? { v: B.fica, t: now } : { v: B.agora, t: now }), el / 1000, u.id, id, (run && run.t) || 0).run(); if (q.meta.changes) Object.assign(out, { el, foi: now - ini, fz: dg ? B.fica : B.agora, xps: (run && run.n >= 2 && run.x) || 0, kps: (run && run.n >= 2 && run.k) || 0 }) }
    else if (!o.ct || o.ct.length !== ct.length || (cx && now - ini > 600e3)) await env.DB.prepare("UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.ct', json(?)" + (now - ini > 600e3 ? cx : '') + ") WHERE user_id = ? AND id = ?").bind(JSON.stringify(ct), u.id, id).run();
    return json({ ...out, ct, guild: await guildaCurta(env, u.id) });
  }
  if (p === '/api/cassino' && m === 'POST') {
    let b; try { b = await body(req) } catch (e) { return err('Inválido.') } const id = String(b.id || ''), now = Date.now(); if (!CHAR_ID.test(id)) return err('Inválido.'); const k = CAS_T.get(u.id) || 0; if (now - k < 350) return err('Calma! Uma jogada por vez.', 429); CAS_T.set(u.id, now); if (CAS_T.size > 2000) CAS_T.delete(CAS_T.keys().next().value);
    const r = await env.DB.prepare("SELECT srv, json_extract(data, '$.gold') AS g, json_extract(data, '$.fichas') AS f FROM chars WHERE user_id = ? AND id = ? AND deleted = 0").bind(u.id, id).first(); if (!r) return err('Espere o personagem ser salvo e tente de novo.');
    const s = srvDe(r), cn = (s.b || {}).cn || 0, C = s.cas || { n: 0, q: [] }, pend = C.q.filter(q => q[0] > cn), tem = (+r.f || 0) + (+r.g || 0) / 10 + pend.reduce((a, q) => a + q[1], 0) / 10 + Math.max(0, (s.b || {}).w || 0) / 10, J = joga(b, s.bj, tem); if (J.erro) return err(J.erro);
    let n = C.n; if (J.delta) { n++; pend.push([n, J.delta * 10, now]) } const up = await env.DB.prepare("UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.cas', json(?), '$.bj', json(?)) WHERE user_id = ? AND id = ? AND COALESCE(json_extract(srv, '$.cas.n'), 0) = ?").bind(JSON.stringify({ n, q: junta(pend) }), JSON.stringify(J.bj || null), u.id, id, C.n).run(); if (!up.meta.changes) return err('Tente de novo.', 409); return json({ ...J.r, delta: J.delta, n });
  }
  /* contratar ou dispensar um aventureiro */
  if (p === '/api/contrato' && m === 'POST') {
    let b; try { b = await body(req) } catch (e) { return err('Inválido.') } const id = String(b.id || ''), now = Date.now(); if (!CHAR_ID.test(id)) return err('Inválido.');
    const r = await env.DB.prepare("SELECT srv, lvl, json_extract(data, '$.gold') AS g FROM chars WHERE user_id = ? AND id = ? AND deleted = 0").bind(u.id, id).first(); if (!r) return err('Espere o personagem ser salvo e tente de novo.');
    let ct = (srvDe(r).ct || []).filter(q => q.u > now), ate = 0;
    if (b.fora) ct = ct.filter(q => q.n !== String(b.fora)); else { if (!CONTRATO_CLS.includes(b.cls)) return err('Escolha um aventureiro.'); const n = clip(String(b.name || '').replace(/[^\p{L} ]/gu, ''), 24).trim() || 'Aventureiro'; if (ct.length >= 4) return err('O grupo está completo.'); if (ct.some(q => q.n === n)) return err('Esse aventureiro já está com você.'); ate = now + CONTRATO_MS; ct.push({ n, c: b.cls, u: ate }) }
    let cn; if (ate) { cn = await cobra(env, u, id, Math.round(500 + (r.lvl || 1) * 60)); if (cn === -1) return err('Falta ouro.') }
    await env.DB.prepare("UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.ct', json(?)) WHERE user_id = ? AND id = ?").bind(JSON.stringify(ct), u.id, id).run(); return json({ ok: true, ate, ct, cn });
  }
  /* cópias de segurança: o jogador vê e restaura as próprias; o ADM, as de qualquer conta */
  if (p === '/api/backups' && m === 'GET') {
    let uid = u.id; const q = +url.searchParams.get('uid'); if (q && q !== u.id) { if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); uid = q }
    const [b, d, o] = await env.DB.batch([env.DB.prepare('SELECT bid, char_id, name, lvl, created, why FROM backups WHERE user_id = ? ORDER BY bid DESC LIMIT 80').bind(uid), env.DB.prepare('SELECT id, name, lvl, cls, updated, deleted FROM chars WHERE user_id = ?').bind(uid), env.DB.prepare('SELECT data, updated FROM saves WHERE user_id = ?').bind(uid)]);
    let old = []; if (o.results[0]) try { old = JSON.parse(o.results[0].data).chars.map(c => ({ id: c.id, name: c.name, lvl: c.lvl, updated: o.results[0].updated })) } catch (e) { }
    return json({ backups: b.results, chars: d.results, old });
  }
  if (p === '/api/restore' && m === 'POST') {
    let b; try { b = await body(req) } catch (e) { return err('Inválido.') } let uid = u.id; if (+b.uid && +b.uid !== u.id) { if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); uid = +b.uid }
    const souAdm = await isAdmin(env, u); let bkT = 0, data = null, id = String(b.id || ''); if (!souAdm && (b.bid || b.old) && (await env.DB.prepare("SELECT COUNT(*) AS n FROM backups WHERE user_id = ? AND why = 'antes de restaurar' AND created > ?").bind(uid, Date.now() - 864e5).first()).n >= 3) return err('Você já restaurou 3 vezes hoje. Tente de novo amanhã.');
    if (b.bid) { const r = await env.DB.prepare('SELECT char_id, data, why, created FROM backups WHERE bid = ? AND user_id = ?').bind(+b.bid, uid).first(); if (r) { bkT = r.created; data = r.data; id = r.char_id; if (!souAdm && (r.why === 'suspeito' || r.why === 'outro aparelho')) return err('Esta cópia tem valores que o servidor não aceita e não pode ser restaurada.') } }
    else if (b.old) { const r = await env.DB.prepare('SELECT data FROM saves WHERE user_id = ?').bind(uid).first(); if (r) { const c = (JSON.parse(r.data).chars || []).find(c => c.id === id); if (c) { if (!souAdm) limpa(c, Date.now()); data = JSON.stringify(c) } } }
    else { const r = await env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ?').bind(uid, id).first(); if (r) data = r.data }   // só tirar da lixeira
    if (!data || !CHAR_ID.test(id)) return err('Cópia não encontrada.', 404); const c = JSON.parse(data), now = Date.now();
    if (!souAdm && (b.bid || b.old)) { const a = await env.DB.prepare("SELECT srv, json_extract(data, '$.gold') AS g, json_extract(data, '$.fichas') AS f, data AS d FROM chars WHERE user_id = ? AND id = ?").bind(uid, id).first(), dep = +(a && (srvDe(a).cas || {}).n) || 0, deu = (await env.DB.prepare('SELECT COUNT(*) AS n FROM presentes WHERE de = ? AND ts > ?').bind(uid, bkT).first()).n; if (a && (dep > (+(c.casino && c.casino.sn) || 0) || deu)) { c.gold = Math.min(+c.gold || 0, Math.max(0, +a.g || 0)); c.fichas = Math.min(+c.fichas || 0, Math.max(0, +a.f || 0)); data = JSON.stringify(c);
      try { const at = JSON.parse(a.d), dif = riqueza(c, at.lvl) - riqueza(at, at.lvl) - 1; if (dif > 1) await env.DB.prepare("UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.b.dv', COALESCE(json_extract(srv, '$.b.dv'), 0) + ?) WHERE user_id = ? AND id = ?").bind(dif, uid, id).run() } catch (e) { } } }
    await env.DB.batch([env.DB.prepare("INSERT INTO backups (user_id, char_id, name, lvl, data, created, why) SELECT user_id, id, name, lvl, data, ?, 'antes de restaurar' FROM chars WHERE user_id = ? AND id = ? AND data <> ?").bind(now, uid, id, data),
      env.DB.prepare('INSERT INTO chars (user_id, id, name, cls, lvl, data, rev, sid, updated, deleted) VALUES (?, ?, ?, ?, ?, ?, 1, NULL, ?, 0) ON CONFLICT(user_id, id) DO UPDATE SET name = excluded.name, cls = excluded.cls, lvl = excluded.lvl, data = excluded.data, rev = chars.rev + 1, sid = NULL, updated = excluded.updated, deleted = 0').bind(uid, id, clip(c.name, 40), clip(c.cls, 20), c.lvl | 0 || 1, data, now)]);
    if (uid !== u.id) { const stub = env.WORLD.get(env.WORLD.idFromName('aldor')); await stub.fetch('https://mundo/mod', { method: 'POST', body: JSON.stringify({ act: 'reload', uid, why: 'O ADM restaurou um personagem seu.' }) }) }
    return json({ ok: true, name: c.name, lvl: c.lvl });
  }
  if (p.startsWith('/api/world/') && (m === 'PUT' || m === 'DELETE')) {
    if (!(await isAdmin(env, u))) return err('Só o ADM pode mudar o mundo.', 403);
    const k = decodeURIComponent(p.slice(11)); if (!/^aldor-adm-[a-z0-9-]{1,40}$/.test(k)) return err('Chave inválida.');
    if (m === 'DELETE') { await env.DB.prepare('DELETE FROM world WHERE k = ?').bind(k).run(); await mundo(env, { act: 'world', k, by: u.id }); await admLog(env, u, 'voltou ao original: ' + k); return json({ ok: true }) }
    const t = await req.text(); if (t.length > MAX_WORLD) return err('Grande demais.', 413); let b; try { b = JSON.parse(t) } catch (e) { return err('Inválido.') }
    if (typeof b.v !== 'string') return err('Inválido.');
    await env.DB.prepare('INSERT INTO world (k, v, updated, by_user) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated = excluded.updated, by_user = excluded.by_user').bind(k, b.v, Date.now(), u.id).run();
    const r = await mundo(env, { act: 'world', k, by: u.id }); await admLog(env, u, 'salvou ' + k); return json({ ok: true, n: r.n || 0 });
  }
  if (p === '/api/admin/users' && m === 'GET') { if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); const r = await env.DB.prepare('SELECT id, login, email, adm, banned, created FROM users ORDER BY id DESC LIMIT 200').all(); return json(r.results) }
  if (p === '/api/admin/user' && m === 'POST') { if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); let b; try { b = await body(req) } catch (e) { return err('Inválido.') } const id = +b.id; if (!id || id === u.id) return err('Inválido.');
    if ('adm' in b) await env.DB.prepare('UPDATE users SET adm = ? WHERE id = ?').bind(b.adm ? 1 : 0, id).run(); if ('banned' in b) { await env.DB.prepare('UPDATE users SET banned = ? WHERE id = ?').bind(b.banned ? 1 : 0, id).run(); if (b.banned) await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run() } return json({ ok: true }) }
  if (p === '/api/admin/mundo' && m === 'POST') {   // hora e clima do servidor, e atualização forçada: só ADM
    if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); let b; try { b = await body(req) } catch (e) { return err('Inválido.') }
    if ('atualiza' in b) { const nome = clip(String(b.atualiza || '').trim(), 24); const r = await mundo(env, { act: 'atualiza', nome, todos: !nome || nome.toLowerCase() === 'todos' }); await admLog(env, u, `mandou atualizar o jogo: ${nome || 'todos'} (${r.n})`); return json(r) }
    const o = { act: 'tempo' }; if ('hora' in b) { const h = +b.hora; if (!(h >= 0 && h < 24)) return err('A hora vai de 0 a 23.'); o.hora = h } if ('clima' in b) { if (!['', 'clear', 'rain', 'snow'].includes(b.clima)) return err('Clima inválido.'); o.clima = b.clima }
    if ('estacao' in b) { if (!['', 'primavera', 'verao', 'outono', 'inverno'].includes(b.estacao)) return err('Estação inválida.'); o.estacao = b.estacao }
    if (!('hora' in o) && !('clima' in o) && !('estacao' in o)) return err('Inválido.'); const r = await mundo(env, o); await admLog(env, u, 'estacao' in o ? `mudou a estação: ${o.estacao || 'automática'}` : 'hora' in o ? `mudou a hora do servidor para ${Math.floor(o.hora)}h` : `mudou o clima: ${{ clear: 'limpo', rain: 'chuva', snow: 'neve' }[o.clima] || 'automático'}`); return json(r);
  }
  if (p === '/api/admin/mod' && m === 'POST') {   // banir / desbanir / expulsar / lista de quem está online
    if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); let b; try { b = await body(req) } catch (e) { return err('Inválido.') }
    const act = String(b.act || ''), name = clip(String(b.name || '').trim(), 24); if (!['ban', 'unban', 'kick', 'list', 'mute', 'unmute'].includes(act)) return err('Inválido.');
    const stub = env.WORLD.get(env.WORLD.idFromName('aldor'));
    const ask = async o => (await stub.fetch('https://mundo/mod', { method: 'POST', body: JSON.stringify(o) })).json();
    if (act === 'list') return json(await ask({ act: 'list' }));
    // o nome pode ter espaços ("A Super Cura"): tenta do texto inteiro para o menor; o que sobrar é o motivo
    const words = String(b.q || name).replace(/["“”]/g, ' ').trim().split(/\s+/).filter(Boolean).slice(0, 12); if (!words.length) return err('Escreva o nome do jogador.');
    let t = null, why = String(b.why || ''), shown = name;
    for (let i = words.length; i >= 1 && !t; i--) { const n = clip(words.slice(0, i).join(' '), 24);
      t = await env.DB.prepare('SELECT id, login, adm FROM users WHERE login = ?').bind(n).first();
      if (!t) { const r = await ask({ act: 'find', name: n }); if (r.uid) t = await env.DB.prepare('SELECT id, login, adm FROM users WHERE id = ?').bind(r.uid).first() }
      if (t) { shown = n; if (b.q) why = words.slice(i).join(' ') } }
    for (let i = words.length; i >= 1 && !t; i--) { const n = clip(words.slice(0, i).join(' '), 24), r = await ask({ act: 'find', name: n, pre: 1 });
      if (r.many) return err(`Mais de um jogador online começa com "${n}". Escreva o nome inteiro.`);
      if (r.uid) { t = await env.DB.prepare('SELECT id, login, adm FROM users WHERE id = ?').bind(r.uid).first(); shown = r.name || n; if (b.q) why = words.slice(i).join(' ') } }
    if (!t) return err(`Jogador "${words.join(' ')}" não encontrado. Use o login da conta ou o nome do personagem que está online (veja com /online).`, 404);
    if (t.id === u.id && act !== 'unmute') return err('Você não pode fazer isso com a sua própria conta.');
    if ((act === 'ban' || act === 'kick' || act === 'mute') && (t.adm || (env.ADMIN_LOGIN && t.login.toLowerCase() === env.ADMIN_LOGIN.toLowerCase()))) return err('Não dá para banir, expulsar ou silenciar outro ADM. Tire o ADM dele antes.');
    if (act === 'ban' || act === 'unban') { await env.DB.prepare('UPDATE users SET banned = ? WHERE id = ?').bind(act === 'ban' ? 1 : 0, t.id).run(); if (act === 'ban') await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(t.id).run() }
    let min = 60; if (act === 'mute') { const q = /^(\d{1,5})\b\s*(.*)$/.exec(why.trim()); if (q) { min = Math.max(1, Math.min(10080, +q[1])); why = q[2] } } let on = false; if (act !== 'unban') on = (await ask({ act, uid: t.id, min, why: clip(why, 120) })).n > 0; await admLog(env, u, `${{ ban: 'baniu', unban: 'desbaniu', kick: 'expulsou', mute: `silenciou por ${min} min`, unmute: 'deixou falar de novo' }[act]}: ${shown}${why ? ' (' + clip(why, 80) + ')' : ''}`);
    return json({ ok: true, login: shown, online: on, min });
  }
  /* ---------- amigos ---------- */
  /* visita: só o que aparece na casa. O dono escolhe quem entra (house.vis) */
  if (p === '/api/casa' && m === 'GET') {
    const id = +url.searchParams.get('u') || 0, r = id && await env.DB.prepare('SELECT id, name, data FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY updated DESC LIMIT 1').bind(id).first(); if (!r) return err('Casa não encontrada.', 404); let c = {}; try { c = JSON.parse(r.data) } catch (e) { } const H = c.house || {}, v = H.vis || 'amigos', am = v === 'amigos' ? await env.DB.prepare('SELECT 1 FROM friends WHERE user_id = ? AND friend_id = ? AND st = 1').bind(id, u.id).first() : 1; if (v === 'fechada' || !am) return err('Essa casa não está recebendo visitas.');
    const pets = {}; for (const k in (c.pets && c.pets.owned) || {}) { const o = c.pets.owned[k]; if (o) pets[k] = { lvl: o.lvl, forma: o.forma, lado: o.lado, eq: o.eq ? { arma: o.eq.arma, armadura: o.eq.armadura } : {} } } const ate = Math.min(+H.festaT || 0, Date.now()) + 6e5;
    return json({ casa: { id: r.id, name: r.name, cls: c.cls, lvl: c.lvl, house: { lvl: H.lvl, furn: H.furn || [], st: H.st || {}, stock: {}, chest: [], init: 1, v34: 1, yard: H.yard || {}, vit: H.vit || {}, est: H.est }, pets: { owned: pets }, farm: { plots: (c.farm && c.farm.plots) || [], open: (c.farm && c.farm.open) || 4 }, farmA: (c.farmA || []).map(a => ({ t: a.t, last: Date.now() })) }, festa: ate > Date.now() ? ate : 0 });
  }
  if (p === '/api/friends' && m === 'GET') {
    const Q = 'SELECT f.friend_id AS id, f.st, (SELECT name FROM chars c WHERE c.user_id = u.id AND c.deleted = 0 ORDER BY c.updated DESC LIMIT 1) AS name, (SELECT lvl FROM chars c WHERE c.user_id = u.id AND c.deleted = 0 ORDER BY c.updated DESC LIMIT 1) AS lvl, (SELECT cls FROM chars c WHERE c.user_id = u.id AND c.deleted = 0 ORDER BY c.updated DESC LIMIT 1) AS cls FROM friends f JOIN users u ON u.id = f.friend_id WHERE f.user_id = ?';
    const [a, b] = await env.DB.batch([env.DB.prepare(Q).bind(u.id), env.DB.prepare('SELECT f.user_id AS id, (SELECT name FROM chars c WHERE c.user_id = u.id AND c.deleted = 0 ORDER BY c.updated DESC LIMIT 1) AS name FROM friends f JOIN users u ON u.id = f.user_id WHERE f.friend_id = ? AND f.st = 0').bind(u.id)]);
    const on = (await mundo(env, { act: 'online', ids: a.results.filter(x => x.st).map(x => x.id) })).on || {};
    return json({ friends: a.results.map(x => x.st ? x : { ...x, lvl: 0, cls: '' }).map(x => ({ ...x, on: x.st ? on[x.id] || null : null })), asks: b.results });
  }
  if (p === '/api/friends' && m === 'POST') {
    let b; try { b = await body(req) } catch (e) { return err('Inválido.') } const now = Date.now(); let id = +b.id || 0;
    if (b.act === 'add') {
      if (id && !((await mundo(env, { act: 'online', ids: [id] })).on || {})[id] && !(await env.DB.prepare('SELECT 1 AS x FROM friends WHERE user_id = ? AND friend_id = ?').bind(id, u.id).first())) return err('Esse jogador não está mais no jogo. Adicione pelo nome.');
      if (!id) { const n = clip(String(b.name || '').trim(), 24); if (!n) return err('Escreva o nome do jogador.'); const f = await mundo(env, { act: 'find', name: n, nf: 1 }); id = f.uid || 0;
        if (!id) { const r = (await env.DB.prepare('SELECT DISTINCT user_id FROM chars WHERE name = ? COLLATE NOCASE AND deleted = 0 LIMIT 3').bind(n).all()).results; if (r.length > 1) return err('Mais de um jogador usa esse nome. Clique nele na cidade para adicionar.'); id = r[0] ? r[0].user_id : 0 } }
      if (!id || !(await env.DB.prepare('SELECT 1 FROM users WHERE id = ?').bind(id).first())) return err('Jogador não encontrado. Confira o nome do personagem.', 404); if (id === u.id) return err('Esse é você!');
      if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM friends WHERE user_id = ?').bind(u.id).first()).n >= 100) return err('Sua lista está cheia (100).');
      const back = await env.DB.prepare('SELECT st FROM friends WHERE user_id = ? AND friend_id = ?').bind(id, u.id).first();
      if (back) { await env.DB.batch([env.DB.prepare('INSERT INTO friends (user_id, friend_id, st, created) VALUES (?, ?, 1, ?) ON CONFLICT(user_id, friend_id) DO UPDATE SET st = 1').bind(u.id, id, now), env.DB.prepare('UPDATE friends SET st = 1 WHERE user_id = ? AND friend_id = ?').bind(id, u.id)]); await mundo(env, { act: 'fnew', uid: id, from: await apelido(env, u.id), ok: 1 }); return json({ ok: true, st: 1 }) }
      await env.DB.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, st, created) VALUES (?, ?, 0, ?)').bind(u.id, id, now).run(); await mundo(env, { act: 'fnew', uid: id, from: await apelido(env, u.id), by: u.id }); return json({ ok: true, st: 0 });
    }
    if (b.act === 'del' && id) { await env.DB.prepare('DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)').bind(u.id, id, id, u.id).run(); return json({ ok: true }) }
    return err('Inválido.');
  }
  /* ---------- código de presente ---------- */
  if (p === '/api/gift' && m === 'POST') {
    if (await tooMany(env, 'g' + u.id)) return err('Muitas tentativas. Espere 15 minutos.', 429); let b; try { b = await body(req) } catch (e) { return err('Inválido.') }
    const code = clip(String(b.code || '').trim().toUpperCase(), 24), c = code && await env.DB.prepare('SELECT * FROM codes WHERE code = ?').bind(code).first(), now = Date.now();
    if (!c) { await failed(env, 'g' + u.id); return err('Código não encontrado.', 404) } if (c.expires && c.expires < now) return err('Este código já venceu.');
    if (await env.DB.prepare('SELECT 1 FROM code_uses WHERE code = ? AND user_id = ?').bind(code, u.id).first()) return err('Você já usou este código.');
    const up = await env.DB.prepare('UPDATE codes SET uses = uses + 1 WHERE code = ? AND (max = 0 OR uses < max)').bind(code).run(); if (!up.meta.changes) return err('Este código já foi usado por todos os jogadores possíveis.');
    const ins = await env.DB.prepare('INSERT OR IGNORE INTO code_uses (code, user_id, ts) VALUES (?, ?, ?)').bind(code, u.id, now).run(); if (!ins.meta.changes) { await env.DB.prepare('UPDATE codes SET uses = uses - 1 WHERE code = ?').bind(code).run(); return err('Você já usou este código.') }
    const rw = JSON.parse(c.reward), vale = (rw.gold || 0) + (rw.fichas || 0) * 10 + (rw.matN || 0) * 500 + (rw.gemas || 0) * 4000 + (rw.item != null ? 2e6 : 0) + (rw.item === 5 ? 2e5 + 1500 * ((await env.DB.prepare('SELECT MAX(lvl) AS l FROM chars WHERE user_id = ? AND deleted = 0').bind(u.id).first() || {}).l || 1) : 0); if (vale) await env.DB.prepare('INSERT INTO grants (user_id, gold, ts, cid) VALUES (?, ?, ?, ?)').bind(u.id, vale, now, CHAR_ID.test(String(b.eu || '')) ? String(b.eu) : null).run(); return json({ ok: true, reward: rw });
  }
  /* ---------- denúncia ---------- */
  if (p === '/api/report' && m === 'POST') {
    let b; try { b = await body(req) } catch (e) { return err('Inválido.') } const why = clip(String(b.why || '').trim(), 300); if (why.length < 3) return err('Conte o que aconteceu.');
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE by_user = ? AND ts > ?').bind(u.id, Date.now() - 3600e3).first(); if (n.n >= 5) return err('Você já fez 5 denúncias nesta hora.', 429);
    const f = await mundo(env, { act: 'log', uid: +b.id || 0, name: clip(b.name, 24) }); if (!f.uid) return err('Jogador não encontrado. Ele precisa ter falado ou estar online.', 404); if (f.uid === u.id) return err('Esse é você!');
    const me = await mundo(env, { act: 'online', ids: [u.id] });
    await env.DB.prepare('INSERT INTO reports (by_user, by_name, target, target_name, why, msgs, ts) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(u.id, (me.on && me.on[u.id] && me.on[u.id].name) || await apelido(env, u.id), f.uid, f.name || '', why, JSON.stringify(f.msgs || []).slice(0, 6000), Date.now()).run(); await mundo(env, { act: 'adm', text: `Denúncia nova contra ${f.name}: ${why.slice(0, 80)}` }); return json({ ok: true });
  }
  /* ---------- ferramentas do ADM ---------- */
  if (p.startsWith('/api/admin/')) {
    if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); const q = p.slice(11); let b = {}; if (m === 'POST') try { b = await body(req) } catch (e) { return err('Inválido.') }
    if (q === 'codes' && m === 'GET') return json((await env.DB.prepare('SELECT * FROM codes ORDER BY created DESC LIMIT 100').all()).results.map(c => ({ ...c, reward: JSON.parse(c.reward) })));
    if (q === 'codes' && m === 'POST') { const code = clip(String(b.code || '').trim().toUpperCase(), 24); if (!/^[A-Z0-9_-]{3,24}$/.test(code)) return err('O código precisa ter de 3 a 24 letras ou números, sem espaço.'); if (b.act === 'del') { await env.DB.prepare('DELETE FROM codes WHERE code = ?').bind(code).run(); await admLog(env, u, 'apagou o código ' + code); return json({ ok: true }) }
      const rw = cleanReward(b.reward); if (!Object.keys(rw).filter(k => k !== 'msg').length) return err('Escolha pelo menos um prêmio.'); if (await env.DB.prepare('SELECT 1 FROM codes WHERE code = ?').bind(code).first()) return err('Já existe um código com esse nome.', 409);
      await env.DB.prepare('INSERT INTO codes (code, reward, max, expires, created) VALUES (?, ?, ?, ?, ?)').bind(code, JSON.stringify(rw), num(b.max, 0, 1e6) | 0, num(b.dias, 0, 3650) ? Date.now() + num(b.dias, 0, 3650) * 864e5 : 0, Date.now()).run(); await admLog(env, u, 'criou o código ' + code); return json({ ok: true }) }
    if (q === 'event' && m === 'POST') { const ev = { xp: num(b.xp, 1, 10, 1), drop: num(b.drop, 1, 10, 1), gold: num(b.gold, 1, 10, 1), until: b.min ? Date.now() + num(b.min, 1, 10080) * 60e3 : 0 }; const v = ev.until && (ev.xp > 1 || ev.drop > 1 || ev.gold > 1) ? JSON.stringify(ev) : '{}';
      await env.DB.prepare("INSERT INTO world (k, v, updated, by_user) VALUES ('_evento', ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated = excluded.updated").bind(v, Date.now(), u.id).run(); await mundo(env, { act: 'ev', ev: JSON.parse(v) }); await admLog(env, u, v === '{}' ? 'desligou o evento' : `evento xp ×${ev.xp}, drop ×${ev.drop}, ouro ×${ev.gold}`); return json({ ok: true, ev: JSON.parse(v) }) }
    if (q === 'natal' && m === 'POST') {
      const on = b.on ? 1 : 0;
      await env.DB.prepare("INSERT INTO world (k, v, updated, by_user) VALUES ('_natal', ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated = excluded.updated").bind(String(on), Date.now(), u.id).run();
      await mundo(env, { act: 'natal', on });
      await admLog(env, u, on ? 'ligou o evento de Natal' : 'desligou o evento de Natal');
      return json({ ok: true, on });
    }
    if (q === 'boss' && m === 'POST') { if (b.act === 'del') { await mundo(env, { act: 'bossdel' }); return json({ ok: true }) } const r = await mundo(env, { act: 'boss', key: clip(b.key, 30), name: clip(b.name, 40), spr: clip(b.spr, 60), city: clip(b.city, 40), x: b.x | 0, y: b.y | 0, hp: num(b.hp, 50, 500000, 2000), min: num(b.min, 1, 120, 20) }); if (r.error) return err(r.error); await admLog(env, u, 'soltou o chefe ' + clip(b.name, 40)); return json(r) }
    if (q === 'say' && m === 'POST') { const t = clip(String(b.text || '').trim(), 200); if (!t) return err('Escreva o aviso.'); const r = await mundo(env, { act: 'say', text: t }); await admLog(env, u, 'aviso: ' + t); return json({ ok: true, n: r.n }) }
    if (q === 'reports' && m === 'GET') return json((await env.DB.prepare('SELECT r.*, t.login AS tlogin FROM reports r LEFT JOIN users t ON t.id = r.target ORDER BY r.done, r.id DESC LIMIT 60').all()).results.map(r => ({ ...r, msgs: JSON.parse(r.msgs || '[]') })));
    if (q === 'reports' && m === 'POST') { await env.DB.prepare('UPDATE reports SET done = 1 WHERE id = ?').bind(+b.id || 0).run(); return json({ ok: true }) }
    if (q === 'flags' && m === 'GET') return json((await env.DB.prepare('SELECT f.*, u.login FROM flags f JOIN users u ON u.id = f.user_id WHERE f.done = 0 ORDER BY f.id DESC LIMIT 80').all()).results);
    /* cópia de todos os jogadores para o ADM guardar (sem senha nem e-mail), em partes */
    if (q === 'copia' && m === 'GET') { const de = Math.max(0, Math.floor(+url.searchParams.get('de') || 0)), L = (await env.DB.prepare('SELECT c.rowid AS r, u.login, c.user_id, c.id, c.name, c.lvl, c.data, c.srv, c.updated, c.deleted FROM chars c JOIN users u ON u.id = c.user_id WHERE c.rowid > ? ORDER BY c.rowid LIMIT 40').bind(de).all()).results, extra = de ? {} : { metas: (await env.DB.prepare('SELECT user_id, data FROM metas').all()).results, mundo: (await env.DB.prepare('SELECT k, v FROM world').all()).results, guildas: (await env.DB.prepare('SELECT * FROM guilds').all()).results, membros: (await env.DB.prepare('SELECT * FROM guild_mem').all()).results, amigos: (await env.DB.prepare('SELECT * FROM friends').all()).results }; return json({ ...extra, L, prox: L.length === 40 ? L[39].r : 0 }) }
    if (q === 'flags' && m === 'POST') { if (b.uid) await env.DB.prepare("UPDATE chars SET srv = json_set(srv, '$.b.s', 0) WHERE user_id = ? AND json_extract(srv, '$.b.s') > 0").bind(+b.uid).run(); await env.DB.prepare(b.uid ? 'UPDATE flags SET done = 1 WHERE user_id = ?' : 'UPDATE flags SET done = 1 WHERE id = ?').bind(+(b.uid || b.id) || 0).run(); return json({ ok: true }) }
    if (q === 'numeros' && m === 'GET') return json(await numeros(env));
    if (q === 'invasao' && m === 'GET') return json(await mundo(env, { act: 'invget' }));
    if (q === 'evento' && m === 'POST' && b.act === 'ja') { const r = await mundo(env, { act: 'evja', k: clip(b.k, 12) }); if (r.error) return err(r.error); await admLog(env, u, 'começou o evento ' + clip(b.k, 12)); return json(r) }
    if (q === 'invasao' && m === 'POST') { const r = await mundo(env, b.act === 'ja' ? { act: 'invja' } : { act: 'invcfg', horas: horasOk(b.horas) }); if (r.error) return err(r.error); await admLog(env, u, b.act === 'ja' ? 'começou uma invasão' : 'mudou os horários da invasão: ' + (r.horas.join(', ') || 'desligada')); return json(r) }
    if (q === 'log' && m === 'GET') return json((await env.DB.prepare('SELECT login, what, ts FROM admlog ORDER BY id DESC LIMIT 80').all()).results);
    if (q === 'stats' && m === 'GET') { const [a, c, d, r, f] = await env.DB.batch([env.DB.prepare('SELECT COUNT(*) AS n FROM users'), env.DB.prepare('SELECT COUNT(*) AS n, MAX(lvl) AS top FROM chars WHERE deleted = 0'), env.DB.prepare('SELECT COUNT(DISTINCT user_id) AS n FROM chars WHERE updated > ?').bind(Date.now() - 864e5), env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE done = 0'), env.DB.prepare('SELECT COUNT(*) AS n FROM flags WHERE done = 0')]); const l = await mundo(env, { act: 'list' }); return json({ users: a.results[0].n, chars: c.results[0].n, top: c.results[0].top, day: d.results[0].n, reports: r.results[0].n, flags: f.results[0].n, online: Array.isArray(l) ? l : [], boss: (await mundo(env, { act: 'bossget' })).boss || null }) }
  }
  if (p === '/api/ws') {
    if (req.headers.get('upgrade') !== 'websocket') return err('WebSocket', 426);
    const o = req.headers.get('origin'); if (o && o !== url.origin) return err('origem recusada', 403);
    const id = env.WORLD.idFromName('aldor'), stub = env.WORLD.get(id); const fwd = new URL(req.url); fwd.search = `?uid=${u.id}&login=${encodeURIComponent(u.login)}&adm=${(await isAdmin(env, u)) ? 1 : 0}`;
    return stub.fetch(new Request(fwd, req));
  }
  return err('não encontrado', 404);
}
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'SAMEORIGIN', 'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'cross-origin-opener-policy': 'same-origin', 'strict-transport-security': 'max-age=31536000',
  /* só roda código do próprio site: um texto malicioso num nome ou no chat não consegue executar nada nem mandar dados para fora */
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'" };
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) { try { const r = await api(req, env, url); if (r.status === 101) return r; const h = new Headers(r.headers); for (const k in SEC) h.set(k, SEC[k]); return new Response(r.body, { status: r.status, headers: h }) } catch (e) { console.log('erro', url.pathname, e && e.stack); return err('Erro no servidor.', 500) } }
    const r = await env.ASSETS.fetch(req); const h = new Headers(r.headers); for (const k in SEC) h.set(k, SEC[k]); return new Response(r.body, { status: r.status, headers: h });
  },
};
/* ---------------------------------------------------------------------
   MUNDO EM TEMPO REAL — um Durable Object para o servidor inteiro.
   Usa a "hibernação" de WebSockets (barato no plano grátis): os dados de
   cada jogador ficam no "attachment" do socket.
   --------------------------------------------------------------------- */
import { Invasao, INV, proxInvasao, horasOk } from '../public/js/net/invasao_motor.js';
import { DurableObject } from 'cloudflare:workers';
import { pvpConta, pvpLimite, pvpPar, DG_NV, dgNova, dgConverte, COS_Q, ARMA_Q, TIT_Q, PET_Q, PET_LADO, MONSTERS, eventosConfere, torreConfere, evHora, evPremio, EV_TIPOS, EV_GRANDE_P, EV_CIDADE, PRES_T, PRES_C } from './regras.js';
const CHEFES_HORA = ['dragao', 'balrog', 'lamia', 'gigante_gelo', 'serafim', 'minotauro_rei', 'rei'];
import { Partidas } from './partidas.js';
import { confere, limpa, riqueza, ficha, xpTotal } from './confere.js';
import { G_TABELAS, somaGuilda, rankChar, rankTorre, rankGrupo, ranks, guildaApi, guildaCurta, guildaDe } from './guilda.js';
import { ofensa, MUTE_MS, MOTIVO, limpa as limpaTx } from './moderacao.js';
/* nome que os outros veem: nunca o login da conta, sem símbolos invisíveis e sem ofensa */
const RESERV = /^(o |a )?(adm|adms|admin|admins|administra\w*|gm|gms|game ?master|sistema|moderador\w*|mod|suporte|servidor|staff|equipe)\b/;
const nomeOk = (n, uid, adm) => { n = clip(n, 24).normalize('NFC').replace(/[^\p{Script=Latin}\p{N}\p{M} '.\-_]/gu, '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim(); return n && !ofensa(n) && (adm || !RESERV.test(limpaTx(n).replace(/[^a-z0-9 ]+/g, ' ').trim())) ? n : 'Herói ' + uid };
const repete = new Map(); /* freio de avisos: no máximo n a cada ms */
const freio = (k, n, ms) => { const t = Date.now(), L = (repete.get(k) || []).filter(x => t - x < ms); if (L.length >= n) return true; L.push(t); repete.set(k, L); if (repete.size > 2000) repete.delete(repete.keys().next().value); return false };
/* PvP: só os campos que a luta usa, sempre números dentro do limite */
const nPv = (v, m) => { v = +v; return Number.isFinite(v) ? Math.max(0, Math.min(m, v)) : 0 };
function limpaPa(d) { const o = {}; if (!d || typeof d !== 'object') return o; if ('x' in d) { o.x = nPv(d.x, 400) | 0; o.y = nPv(d.y, 400) | 0; o.dir = d.dir & 3 } for (const k of ['hp', 'mhp', 'at', 'r', 'i']) if (k in d) o[k] = nPv(d[k], 1e15); if ('hit' in d) o.hit = +d.hit || 0; for (const k of ['slow', 'preso', 'esq']) if (d[k]) o[k] = 1; if ('act' in d) o.act = clip(d.act, 24); if (Array.isArray(d.ts)) o.ts = d.ts.slice(0, 8).filter(Array.isArray).map(q => [nPv(q[0], 400) | 0, nPv(q[1], 400) | 0]); return o }
const quanto = ms => { const m = Math.max(1, Math.ceil(ms / 60e3)); return m >= 60 ? '1 hora' : `${m} minuto${m > 1 ? 's' : ''}` };
const LOCAL_R = 14;
const clip = (s, n) => String(s ?? '').slice(0, n);
const CMP_T = new Map(), FOF = { t: 0, L: [] };
const small = (o, n) => { if (!o || typeof o !== 'object') return null; const t = JSON.stringify(o); return t.length <= n ? JSON.parse(t) : null };
const CLS_N = { guerreiro: 'Guerreiro', mago: 'Mago', arqueira: 'Arqueira', guardiao: 'Guardião', sacerdotisa: 'Sacerdotisa', necromante: 'Necromante', monge: 'Monge', invocador: 'Invocador' }, CLS = Object.keys(CLS_N);
/* PvP (v110): as contas do golpe, do limite e da diferença de nível são as mesmas do jogo (js/data/pvpbal.js, dentro de regras.js) */
const PVP_MAX = { atk: 4e3, ref: 4e3, mhp: 3e6, def: 4e3 };   // só para a conta do ADM, que não tem ficha conferida
const PVP_FOLGA = 1.05;                                      // sobra para arredondamento e atraso da rede (o jogo salva antes de pedir a luta)
const PVP_RAPIDA = 20e3, PVP_ESQ = { dura: 800, volta: 5500 };
const eqm = a => a.me !== 0;   // luta no modo balanceado
export class World extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.env = env; this.info = new Map(); this.boss = null; this.said = new Map(); this.mudo = new Map(); this.px = new Partidas(this);
    this.tempo = {}; ctx.blockConcurrencyWhile(async () => { this.tempo = (await ctx.storage.get('tempo')) || {}; for (const [k, v] of await ctx.storage.list({ prefix: 'i' })) this.info.set(+k.slice(1), v); this.boss = (await ctx.storage.get('boss')) || null; this.evx = (await ctx.storage.get('evx')) || null; for (const [k, v] of await ctx.storage.list({ prefix: 'c' })) this.said.set(+k.slice(1), v); for (const [k, v] of await ctx.storage.list({ prefix: 'm' })) v > Date.now() ? this.mudo.set(+k.slice(1), v) : ctx.storage.delete(k); this.invH = (await ctx.storage.get('invh')) || ['12:00', '21:00']; if (this.invH.join() === '12:00,18:00,21:00') { this.invH = ['12:00', '21:00']; await ctx.storage.put('invh', this.invH) } if (!(await ctx.storage.getAlarm())) await this.agenda() });
  }
  async fetch(req) {
    if (new URL(req.url).pathname === '/mod') return await this.mod(await req.json());
    const u = new URL(req.url), pair = new WebSocketPair(), [client, server] = Object.values(pair);
    const me = { uid: +u.searchParams.get('uid'), login: clip(u.searchParams.get('login'), 20), adm: u.searchParams.get('adm') === '1', name: '', map: '', x: 0, y: 0, party: '', q: 0, match: '' };
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.uid === me.uid) { await this.gone(ws); try { ws.close(4000, 'outra aba') } catch (e) { } } }   // uma conexão por conta
    this.ctx.acceptWebSocket(server); server.serializeAttachment(me);
    return new Response(null, { status: 101, webSocket: client });
  }
  hora() { const T0 = this.tempo; return { agora: Date.now(), off: T0.off || 0, cl: T0.cl && T0.cl.ate > Date.now() ? T0.cl : null, es: T0.es || '' } }
  async mod(o) {   // chamado só pelo próprio servidor (rota já conferida)
    const L = this.all(), r = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } }), nm = x => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const all = m => { for (const [ws, a] of L) if (a.name) this.send(ws, m) };
    if (o.act === 'tempo') { const T0 = this.tempo; if ('hora' in o) T0.off = o.hora - (Date.now() / 60000) % 24; if ('clima' in o) T0.cl = o.clima ? { t: o.clima, ate: Date.now() + 36e5 } : null; if ('estacao' in o) T0.es = o.estacao; await this.ctx.storage.put('tempo', T0); all({ t: 'hora', ...this.hora() }); return r({ ok: 1 }) }
    if (o.act === 'atualiza') { let n = 0; for (const [ws, a] of L) if (o.todos || nm(a.name) === nm(o.nome) || nm(a.login) === nm(o.nome)) { n++; this.send(ws, { t: 'atualiza', todos: o.todos ? 1 : 0 }) } return r({ n }) }
    if (o.act === 'list') return r(L.map(([, a]) => ({ uid: a.uid, login: a.login, name: a.name, cls: a.cls, lvl: a.lvl, map: a.map, x: a.x, y: a.y, rn: a.rn, fan: a.fan ? 1 : 0, mudo: this.mudoAte(a.uid) })));
    if (o.act === 'mute' || o.act === 'unmute') { const min = Math.min(10080, Math.max(1, +o.min || 60)); if (o.act === 'mute') await this.cala(o.uid, min * 60e3, o.why || 'decisão do ADM', 1); else { this.mudo.delete(o.uid); await this.ctx.storage.delete('m' + o.uid); for (const [ws, a] of L) if (a.uid === o.uid) this.send(ws, { t: 'mudo', ate: 0 }) } return r({ n: L.filter(([, a]) => a.uid === o.uid).length }) }
    if (o.act === 'online') { const on = {}; for (const [, a] of L) if ((o.ids || []).includes(a.uid) && a.name && (!a.fan || o.eu)) on[a.uid] = { name: a.name, lvl: a.lvl, cls: a.cls, map: a.map }; return r({ on }) }
    if (o.act === 'find') {   // ignora maiúsculas e espaços repetidos; com "pre", aceita o começo do nome se só um jogador combinar
      const n = nm(o.name); let f = L.filter(([, a]) => (nm(a.name) === n || (o.login && nm(a.login) === n)) && !(o.nf && a.fan));   // só as buscas do ADM procuram pelo login
       if (!f.length && o.pre) f = L.filter(([, a]) => nm(a.name).startsWith(n));
      const ids = [...new Set(f.map(([, a]) => a.uid))]; return r({ uid: ids.length === 1 ? ids[0] : 0, many: ids.length > 1, name: ids.length === 1 ? f[0][1].name : '' }) }
    /* guilda: muda o que aparece em cima do nome, avisa os membros e entrega convites */
    if (o.act === 'guild' || o.act === 'gicone') { for (const [ws, a] of L) if (o.act === 'guild' ? a.uid === o.uid : a.g && a.g.i === o.gid) { a.g = o.g || undefined; ws.serializeAttachment(a); this.send(ws, { t: 'gmin', g: o.g || null }); if (a.name) this.near(ws, a, { t: 'pos', p: this.pub(a) }) } return r({ ok: 1 }) }
    if (o.act === 'gmuda') { for (const [ws, a] of L) if (a.g && a.g.i === o.gid) this.send(ws, { t: 'gmuda' }); return r({ ok: 1 }) }
    if (o.act === 'gconv') { for (const [ws, a] of L) if (a.uid === o.uid) this.send(ws, { t: 'gconv', gid: o.gid, nome: o.nome, icone: o.icone, de: o.de }); return r({ ok: 1 }) }
    if (o.act === 'evtarde') {   // o jogador ficou sem conexão bem no fim do evento
      const t = Date.now(), H = parseInt(String(o.id || '').slice(1), 10), e = this.evx && this.evx.id === o.id ? this.evx : /^e\d+$/.test(o.id) ? evHora((H + 3) * 36e5 + 1) : null; if (!e || e.id !== o.id || e.g || t < e.fim || t > e.fim + 30 * 60e3) return r({ no: 1 });
      const rec = await this.ctx.storage.get('ep' + o.uid); if (!rec || rec.id !== o.id || !(rec.v >= 1) || (rec.cid && rec.cid !== o.cid)) return r({ no: 1 }); await this.ctx.storage.delete('ep' + o.uid);
      const Q = EV_TIPOS[e.k], v = Math.min(Q.max, 25 + (e.fim - e.ini) / 1000 * Q.ritmo, +o.p || 0, rec.v + Math.max(0, e.fim - rec.t) / 1000 * Q.ritmo); if (v < 1) return r({ no: 1 }); const q = evPremio(e.k, v, 1, 1), fe = await this.festaDa({ uid: o.uid, cid: o.cid }, q.s, e.k, false, e.id); if (!fe) return r({ no: 1 });
      if (q.f) await this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts) VALUES (?, ?, ?)').bind(o.uid, q.f * 10, t).run(); return r({ t: 'evfim', id: e.id, k: e.k, p: v, pos: 1, n: 1, s: q.s, f: q.f, L: [], fe }) }
    if (o.act === 'junto') { const x = L.find(([, a]) => a.uid === o.uid), a = x && x[1]; return r({ ok: a && a.party && /^g:/.test(a.map || '') && L.some(([, b]) => b.uid !== a.uid && b.party === a.party && b.map === a.map) ? 1 : 0 }) }   // está mesmo numa dungeon com o grupo?
    if (o.act === 'log') { let uid = o.uid, name = ''; const f = L.find(([, a]) => uid ? a.uid === uid : nm(a.name) === nm(o.name)); if (f) { uid = f[1].uid; name = f[1].name } if (!uid) for (const [k, v] of this.said) if (v.length && nm(v[v.length - 1].n) === nm(o.name)) uid = k; const ms = this.said.get(uid) || []; return r({ uid: uid || 0, name: name || (ms.length ? ms[ms.length - 1].n : ''), msgs: ms }) }
    if (o.act === 'reload') { let n = 0; for (const [ws, a] of L) if (a.uid === o.uid) { n++; this.send(ws, { t: 'reload', text: o.why }) } return r({ n }) }
    if (o.act === 'world') { if (this.mdo) this.mdo.delete(o.k); let n = 0; for (const [ws, a] of L) if (a.uid !== o.by) { n++; this.send(ws, { t: 'world', k: o.k }) } return r({ n }) }
    if (o.act === 'ev') { all({ t: 'ev', ev: o.ev }); return r({ ok: 1 }) }
    if (o.act === 'natal') { all({ t: 'natal', on: o.on }); return r({ ok: 1 }) }
    if (o.act === 'say') { all({ t: 'say', text: o.text }); return r({ n: L.length }) }
    if (o.act === 'adm') { for (const [ws, a] of L) if (a.adm) this.send(ws, { t: 'admn', text: o.text }); return r({ ok: 1 }) }
    if (o.act === 'pres') { for (const [ws, a] of L) if (a.uid === o.uid) this.send(ws, { t: 'pres', de: o.de }); return r({ ok: 1 }) }
    if (o.act === 'fnew') { for (const [ws, a] of L) if (a.uid === o.uid) this.send(ws, { t: 'fnew', from: o.from, id: o.by, ok: o.ok }); return r({ ok: 1 }) }
    if (o.act === 'invget') return r({ horas: this.invH, prox: this.invH.length ? proxInvasao(this.invH) : 0, on: !!this.inv });
    if (o.act === 'invcfg') { this.invH = o.horas; await this.ctx.storage.put('invh', o.horas); await this.agenda(); all(this.invProx()); return r({ horas: o.horas, prox: o.horas.length ? proxInvasao(o.horas) : 0 }) }
    if (o.act === 'invja') { if (this.inv) return r({ error: 'Já existe uma invasão acontecendo.' }); this.invIni(); return r({ ok: true }) }
    if (o.act === 'evja') { const i = Date.now() + 3000, T0 = EV_TIPOS[o.k]; if (!T0) return r({ error: 'Evento desconhecido.' }); this.evx = { id: 'x' + i, k: o.k, g: 0, ini: i, fim: i + T0.dur * 1000 }; await this.ctx.storage.put('evx', this.evx); all({ t: 'evx', e: this.evx }); return r({ ok: true }) }
    if (o.act === 'bossget') return r({ boss: this.boss && { ...this.boss, dmg: undefined } });
    if (o.act === 'bossdel') { if (this.boss) await this.bossEnd(false); return r({ ok: 1 }) }
    if (o.act === 'boss') { if (this.boss) return r({ error: 'Já existe um chefe na cidade. Tire o atual antes.' }); this.boss = { id: 'b' + Date.now(), key: o.key, name: o.name, spr: o.spr, city: o.city, x: o.x, y: o.y, hp: o.hp, mhp: o.hp, end: Date.now() + o.min * 60e3, dmg: {} }; await this.ctx.storage.put('boss', this.boss); await this.agenda(); all({ t: 'wb', b: this.bpub(), novo: 1 }); return r({ ok: true }) }
    let n = 0; const kicked = []; for (const [ws, a] of L) if (a.uid === o.uid) { n++; this.send(ws, { t: 'note', text: o.act === 'ban' ? 'Sua conta foi bloqueada pelo ADM.' + (o.why ? ' Motivo: ' + o.why : '') : 'Você foi expulso pelo ADM.' + (o.why ? ' Motivo: ' + o.why : '') }); try { ws.close(o.act === 'ban' ? 4003 : 4004, o.act) } catch (e) { } kicked.push(ws) }
    for (const ws of kicked) await this.gone(ws);
    return r({ n });
  }
  /* ---------- chefe da cidade: a vida é uma só, para todos ---------- */
  bpub() { const b = this.boss; return b && { id: b.id, key: b.key, name: b.name, spr: b.spr, city: b.city, x: b.x, y: b.y, hp: Math.max(0, Math.round(b.hp)), mhp: b.mhp, end: b.end } }
  /* ---------- eventos (v68): o jogo manda os pontos, o servidor confere, junta a colocação e entrega ---------- */
  evDe(id, t) { if (this.evx && this.evx.id === id) return this.evx; for (const q of [t, t - 60e3]) { const e = evHora(q); if (e.id === id && !e.g) return e } return null }
  evLista(id) { return this.all().filter(([, b]) => b.ev && b.ev[0] === id).sort((x, y) => y[1].ev[1] - x[1].ev[1]) }
  async evFim(id, t) {
    const e = this.evDe(id, t); if (!e || t < e.fim + 1800) return; const L = this.evLista(id).filter(([, b]) => !b.ev[2]); if (!L.length) return; for (const [w, b] of L) { b.ev[2] = 1; if (w) w.serializeAttachment(b) } const top = L.slice(0, 10).map(([, b]) => [b.name, b.ev[1]]);
    await Promise.all(L.map(async ([w, b], i) => { const r = evPremio(e.k, b.ev[1], i + 1, L.length), fe = await this.festaDa(b, r.s, e.k, i === 0 && L.length > 1, id); if (!fe) return; if (r.f) await this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts) VALUES (?, ?, ?)').bind(b.uid, r.f * 10, Date.now()).run(); if (w) this.send(w, { t: 'evfim', id, k: e.k, p: b.ev[1], pos: i + 1, n: L.length, s: r.s, f: r.f, L: top, fe }) }));
  }
  /* soma os selos no banco (chars.srv.fe). k = tipo do evento; vazio nos eventos grandes */
  async festaDa(b, s, k, venceu, ev) {
    if (!b.cid) return null; try { const r = await this.env.DB.prepare("SELECT json_extract(srv, '$.fe') AS fe FROM chars WHERE user_id = ? AND id = ? AND deleted = 0").bind(b.uid, b.cid).first(); if (!r) return null; let fe = { s: 0, n: 0, w: {} }; try { fe = { ...fe, ...JSON.parse(r.fe || '{}') } } catch (e) { } if (ev) { if ((fe.u || []).includes(ev)) return null; fe.u = [...(fe.u || []), ev].slice(-6) } fe.s += s; fe.n++; if (k && venceu) fe.w[k] = (fe.w[k] || 0) + 1;
      await this.env.DB.prepare("UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.fe', json(?)) WHERE user_id = ? AND id = ?").bind(JSON.stringify(fe), b.uid, b.cid).run(); return fe } catch (e) { console.log('festa', e && e.message); return null }
  }
  async festaGrande(ids) { for (const [w, b] of this.all()) if (ids.includes(b.uid)) { const fe = await this.festaDa(b, EV_GRANDE_P.s); if (fe) this.send(w, { t: 'evg', s: EV_GRANDE_P.s, fe }) } }
  /* chefe das 19h, em Valdória: a vida cresce com a quantidade de gente online */
  async chefeHora(t) {
    const n = this.all().filter(([, a]) => a.name).length; if (this.boss || !n) return; const L = CHEFES_HORA, key = L[Math.floor(t / 864e5) % L.length], hp = Math.round(2250 * Math.pow(n, .85)); this.boss = { id: 'b' + t, ev: 1, key, name: MONSTERS[key].n, city: EV_CIDADE, x: 121, y: 118, hp, mhp: hp, end: t + 15 * 60e3, dmg: {} }; await this.ctx.storage.put('boss', this.boss);
    for (const [w, a] of this.all()) if (a.name) this.send(w, { t: 'wb', b: this.bpub(), novo: 1 });
  }
  async alarm() {
    const t = Date.now(); if (this.boss && t >= this.boss.end - 500) await this.bossEnd(false); { const c = (await this.ctx.storage.get('cht')) || 0; if (c && t >= c - 1500) { if (t < c + 10 * 60e3) await this.chefeHora(t); await this.ctx.storage.delete('cht') } }
    const g = (await this.ctx.storage.get('invt')) || 0; if (g && t >= g - 1500) { if (t < g + 10 * 60e3 && !this.inv && this.all().some(([, a]) => a.name)) this.invIni(); await this.ctx.storage.delete('invt') }   // servidor vazio na hora: não gasta nada
    else if (g && g - t < 5.5 * 60e3 && g - t > 4e3) for (const [w, a] of this.all()) if (a.name) this.send(w, { t: 'iv', k: 'aviso', min: Math.max(1, Math.round((g - t) / 60e3)) });
    await this.agenda();
  }
  /* despertador único: fim do chefe, aviso de 5 minutos ou começo da próxima invasão, o que vier antes */
  async agenda() {
    const t = Date.now(), L = []; if (this.boss) L.push(this.boss.end); { const c = proxInvasao(['19:00'], t + 1000); await this.ctx.storage.put('cht', c); L.push(c) } if (this.invH && this.invH.length) { const g = proxInvasao(this.invH, t + 1000); await this.ctx.storage.put('invt', g); L.push(g - t > 5 * 60e3 + 5000 ? g - 5 * 60e3 : g) } else await this.ctx.storage.delete('invt'); if (L.length) await this.ctx.storage.setAlarm(Math.max(t + 1000, Math.min(...L))); else await this.ctx.storage.deleteAlarm();
  }
  invProx() { return { t: 'iv', k: 'prox', t0: this.invH && this.invH.length ? proxInvasao(this.invH) : 0, horas: this.invH || [] } }
  /* ---------- invasão da cidade: os monstros são os mesmos para todos ---------- */
  invIni() {
    const mapa = 'c:' + INV.cidade, na = () => this.all().filter(([, a]) => a.map === mapa); for (const [w, a] of this.all()) if (a.name) this.send(w, { t: 'iv', k: 'ini' });
    this.inv = new Invasao(o => { const s = JSON.stringify(o); for (const [w] of na()) try { w.send(s) } catch (e) { } }, () => na().map(([, a]) => ({ id: a.uid, name: a.name, x: a.x, y: a.y })), r => { clearInterval(this.invT); this.inv = null; this.festaGrande(r.L.filter(q => q.d >= 1).map(q => q.id)).catch(() => { }); const s = JSON.stringify({ t: 'iv', k: 'fim', ...r }); for (const [w, a] of this.all()) if (a.name) try { w.send(s) } catch (e) { } });
    clearInterval(this.invT); this.invT = setInterval(() => { try { this.inv && this.inv.passo() } catch (e) { console.log('invasao', e && e.stack) } }, 500);
  }
  async bossEnd(win) {
    const b = this.boss; this.boss = null; await this.ctx.storage.delete('boss'); if (!b) return; const rank = Object.entries(b.dmg).map(([id, d]) => ({ id: +id, n: d.n, d: d.d })).filter(x => x.d >= Math.max(20, b.mhp * .005)).sort((x, y) => y.d - x.d), tot = rank.reduce((a, x) => a + x.d, 0) || 1;
    for (const [ws, a] of this.all()) { const i = rank.findIndex(x => x.id === a.uid); this.send(ws, { t: 'wbend', ev: b.ev, id: b.id, name: b.name, win, top: rank.slice(0, 5).map(x => ({ n: x.n, p: Math.round(x.d / tot * 100) })), pos: i + 1, pct: i >= 0 ? rank[i].d / tot : 0 }) }
    if (b.ev) { if (win) { for (const x of rank.slice(0, 60)) this.doa(x.id, 2000); await this.festaGrande(rank.map(x => x.id)) } return }
    if (win) { const st = rank.slice(0, 60).map(x => this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts) VALUES (?, ?, ?)').bind(x.id, 5e6, Date.now())); if (st.length) try { await this.env.DB.batch(st) } catch (e) { } }
  }
  all() { return this.ctx.getWebSockets().map(ws => [ws, ws.deserializeAttachment()]).filter(([, a]) => a) }
  send(ws, o) { try { ws.send(JSON.stringify(o)) } catch (e) { } }
  pub(a) { const i = this.info.get(a.uid) || {}; return { id: a.uid, name: a.name, cls: a.cls, spec: i.spec, lvl: a.lvl, look: i.look, cos: i.cos, pet: i.pet, r: i.r, w: i.w, g: a.g, map: a.map, x: a.x, y: a.y, dir: a.dir, party: a.party } }
  /* ADM invisível: nada dele é enviado aos outros jogadores */
  vistos() { return this.all().filter(([, b]) => !b.fan) }
  near(ws, a, m) { if (!a.map || a.fan) return; for (const [w, b] of this.all()) if (w !== ws && b.map === a.map) this.send(w, m) }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 6000) return; let m; try { m = JSON.parse(raw) } catch (e) { return }
    const a = ws.deserializeAttachment(); if (!a) return;
    /* v107: grava só o que ESTA mensagem mudou. Enquanto ela esperava o banco, outra pode ter mudado o resto (fim de luta, grupo…) */
    let base = structuredClone(a); const save = () => { const c = ws.deserializeAttachment(); if (!c) return; for (const k of new Set([...Object.keys(a), ...Object.keys(base)])) { const x = a[k], y = base[k]; if (x === y || (x && y && typeof x === 'object' && JSON.stringify(x) === JSON.stringify(y))) continue; if (x === undefined) delete c[k]; else c[k] = x } ws.serializeAttachment(c); for (const k in a) if (!(k in c)) delete a[k]; Object.assign(a, c); base = structuredClone(a) };
    const t = Date.now(); a.n = (a.nt && t - a.nt < 1000) ? (a.n || 0) + 1 : 1; a.nt = a.n === 1 ? t : a.nt; if (a.n > (a.match ? 90 : 50)) return save();   // limite de mensagens por segundo
    if (await this.px.msg(ws, a, m, t, save)) return;
    switch (m.t) {
      case 'hello': { const first = !a.name, lv0 = a.lvl, fan = a.adm && m.fan ? 1 : 0; if (!first && fan && !a.fan) this.near(ws, a, { t: 'leave', id: a.uid }); const voltou = !first && a.fan && !fan; if (fan) a.fan = 1; else delete a.fan; if (first) { const g = await guildaDe(this.env, a.uid).catch(() => null); if (g) a.g = g } await this.quem(a, m, t); save(); const inf = { look: small(m.look, 1500), cos: small(m.cos, 400), pet: small(m.pet, 120), spec: clip(m.spec, 16), r: Math.max(0, Math.min(5, m.r | 0)), w: Array.isArray(m.w) ? [5, 15, 15, 5].map((x, i) => Math.max(0, Math.min(x, m.w[i] | 0))) : undefined };
        const o0 = this.info.get(a.uid) || {}, { snap: sn0, ...rest0 } = o0; if (JSON.stringify(inf) !== JSON.stringify(rest0)) { this.info.set(a.uid, { ...inf, snap: sn0 }); if (t - (a.it || 0) > 15e3) { a.it = t; save(); await this.ctx.storage.put('i' + a.uid, inf) } this.near(ws, a, { t: 'pos', p: this.pub(a) }) } else if (!first && lv0 !== a.lvl) this.near(ws, a, { t: 'lv', id: a.uid, lvl: a.lvl });   // subiu de nível: mensagem curtinha
        if (!first && lv0 !== a.lvl && a.party) for (const [w, b] of this.all()) if (w !== ws && b.party === a.party && b.map !== a.map) this.send(w, { t: 'lv', id: a.uid, lvl: a.lvl });
        if (voltou) this.near(ws, a, { t: 'pos', p: this.pub(a) });
        /* quem recarregou para atualizar volta para o mesmo grupo */
        if (first && !a.party) { const g = await this.ctx.storage.get('g' + a.uid); if (g) { if (t - g.t < (g.s ? 150e3 : 6 * 36e5) && (g.s || m.volta)) { a.party = g.p; save(); await this.ctx.storage.put('g' + a.uid, { p: g.p, t }); this.party(g.p) } else await this.ctx.storage.delete('g' + a.uid) } }
        if (first) { this.send(ws, { t: 'welcome', v: APPV, ...this.hora(), id: a.uid, online: this.vistos().length, mudo: this.mudoAte(a.uid) }); this.px.volta(a, ws); this.visita(a); this.send(ws, this.invProx()); if (this.inv) this.send(ws, { t: 'iv', k: 'ini' }); if (this.boss) this.send(ws, { t: 'wb', b: this.bpub() }); if (this.evx && t < this.evx.fim) this.send(ws, { t: 'evx', e: this.evx });
          const ev = await this.env.DB.prepare("SELECT v FROM world WHERE k = '_evento'").first(); if (ev && ev.v !== '{}' && (JSON.parse(ev.v).until || 0) > t) this.send(ws, { t: 'ev', ev: JSON.parse(ev.v), quiet: 1 });
          const fr = (await this.env.DB.prepare('SELECT friend_id FROM friends WHERE user_id = ? AND st = 1').bind(a.uid).all()).results.map(x => x.friend_id); if (fr.length && !a.fan) for (const [w, b] of this.all()) if (fr.includes(b.uid)) this.send(w, { t: 'fon', id: a.uid, name: a.name }) } break }
      case 'pos': { const old = a.map; a.map = clip(m.map, 60); if (/^gs:/.test(a.map) && !(a.g && a.map === 'gs:' + a.g.i)) a.map = ''; a.x = m.x | 0; a.y = m.y | 0; a.dir = m.dir & 3; a.rn = Array.isArray(m.r) ? [clip(m.r[0], 40), Math.max(1, m.r[1] | 0)] : undefined; save(); this.px.pos(a); const P = { t: 'pos', p: this.pub(a) }, S = { t: 'mv', id: a.uid, x: a.x, y: a.y, d: a.dir };
        for (const [w, b] of this.all()) { if (w === ws) continue;
          if (a.fan) { if (b.map === a.map && a.map && old !== a.map && !b.fan) this.send(ws, { t: 'pos', p: this.pub(b) }); continue }
          if (b.map === a.map && a.map) { this.send(w, old === a.map && !m.full ? S : old !== a.map ? { ...P, nv: 1 } : P); if (old !== a.map && !b.fan) this.send(ws, { t: 'pos', p: this.pub(b) }) }
          else if (b.map === old && old && old !== a.map) this.send(w, { t: 'leave', id: a.uid }) } break }
      case 'who': { const b = this.all().find(([, b]) => b.uid === +m.id && b.map === a.map && !b.fan); if (b) this.send(ws, { t: 'pos', p: this.pub(b[1]) }); break }   // quem chegou pede o visual completo
      /* habilidade ou ataque: os outros veem o efeito */
      case 'act': { const ts = Array.isArray(m.ts) ? m.ts.slice(0, 8).filter(Array.isArray).map(q => [q[0] | 0, q[1] | 0]) : []; this.near(ws, a, { t: 'act', id: a.uid, s: clip(m.s, 8), x: m.x | 0, y: m.y | 0, d: m.d & 3, ts }); break }
      /* cura da Sacerdotisa: chega a quem é do mesmo grupo, no mesmo mapa e perto */
      case 'cura': { const v = Math.min(.35, +m.v || 0), n = Date.now(); if (!(v > 0) || !a.party || a.cls !== 'sacerdotisa' || a.match || n - ((this.ctm = this.ctm || new Map()).get(a.uid) || 0) < 250) break; this.ctm.set(a.uid, n);
        for (const [w, b] of this.all()) if (b.uid !== a.uid && b.party === a.party && b.map === a.map && a.map && Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) <= 9) this.send(w, { t: 'cura', v, de: a.uid }); break }
      /* inspecionar: pede e devolve o resumo do equipamento */
      case 'insp': { const to = this.all().find(([, b]) => b.uid === +m.id && b.map === a.map && !b.fan); if (to) { a.insp = to[1].uid; save(); this.send(to[0], { t: 'insp', id: a.uid }) } break }
      case 'inspr': { const to = this.all().find(([, b]) => b.uid === +m.to && b.insp === a.uid), d = small(m.d, 5000); if (to && d) this.send(to[0], { t: 'inspr', id: a.uid, lvl: a.lvl, d }); else if (!to) this.send(ws, { t: 'inspf', id: +m.to }); break }   // enquanto a janela estiver aberta, cada troca de set chega na hora
      case 'inspx': { a.insp = 0; save(); break }
      case 'vt': if (t - (this['vt' + a.uid] || 0) > 8000) { this['vt' + a.uid] = t; this.near(ws, a, { t: 'vt', id: a.uid }) } break;
      case 'emote': { const e = clip(m.e, 12); if (/^[a-z]+$/.test(e)) this.near(ws, a, { t: 'emote', id: a.uid, e }); break }
      case 'chat': { const txt = clip(m.text, 160).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').trim(); if (!txt || !(await this.podeFalar(ws, a, txt, t))) break; if (a.fan && (m.ch || 'local') === 'local') { this.send(ws, { t: 'note', text: 'Você está invisível: a sua fala não aparece por perto. Use o chat Global ou desligue o invisível.' }); break } const ch = ['local', 'global', 'grupo', ...(a.g ? ['guilda'] : [])].includes(m.ch) ? m.ch : 'local'; const o = { t: 'chat', ch, from: a.name, text: txt, x: a.x, y: a.y, id: a.uid };
        for (const [w, b] of this.all()) { if (w === ws) continue; if (ch === 'global' || (ch === 'local' && b.map === a.map && Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) <= LOCAL_R) || (ch === 'grupo' && a.party && b.party === a.party) || (ch === 'guilda' && a.g && b.g && b.g.i === a.g.i)) this.send(w, o) } await this.remember(a, ch, txt); break }
      case 'dm': { const txt = clip(m.text, 160).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').trim(); if (!txt || !(await this.podeFalar(ws, a, txt, t))) break; const to = this.all().find(([, b]) => (!b.fan || (b.falo || []).includes(a.uid)) && b.name && (m.to ? b.uid === +m.to : b.name.toLowerCase() === clip(m.name, 24).toLowerCase())); if (to && a.fan && !(a.falo || []).includes(to[1].uid)) { a.falo = [...(a.falo || []), to[1].uid].slice(-20); save() } if (!txt) break; if (!to) { this.send(ws, { t: 'note', text: 'Esse jogador não está online.' }); break } this.send(to[0], { t: 'dm', from: a.name, id: a.uid, text: txt }); this.send(ws, { t: 'dmok', to: to[1].name, id: to[1].uid, text: txt }); await this.remember(a, 'para ' + to[1].name, txt); break }
      case 'hfesta': {   // convite da festa: amigos e grupo, no máximo uma vez a cada 4 horas
        const k = 'hf' + a.uid, ult = await this.ctx.storage.get(k) || 0; if (t - ult < 4 * 36e5 - 6e4) break; await this.ctx.storage.put(k, t); let am = new Set(); try { am = new Set((await this.env.DB.prepare('SELECT friend_id AS f FROM friends WHERE user_id = ? AND st = 1').bind(a.uid).all()).results.map(x => x.f)) } catch (e) { }
        for (const [w2, b] of this.all()) if (b.uid !== a.uid && b.name && !b.match && !b.inst && (am.has(b.uid) || (a.party && b.party === a.party))) this.send(w2, { t: 'hfesta', from: a.name, id: a.uid, ate: t + 6e5 }); break }
      case 'pinv': { const to = this.all().find(([, b]) => !b.fan && (m.id ? b.uid === +m.id : b.name.toLowerCase() === clip(m.to, 24).toLowerCase())); if (!to) { this.send(ws, { t: 'note', text: 'Jogador não encontrado ou fora do jogo.' }); break } if (to[1].uid === a.uid) break; if (freio('i' + a.uid + '>' + to[1].uid, 1, 5000) || freio('i' + a.uid, 8, 60e3)) { this.send(ws, { t: 'note', text: 'Espere um pouco para convidar de novo.' }); break } await this.ctx.storage.put('cv' + a.uid + '>' + to[1].uid, t); this.send(to[0], { t: 'pinv', from: a.name, id: a.uid }); this.send(ws, { t: 'note', text: `Convite enviado para ${to[1].name}.` }); break }
      case 'pacc': { const ck = 'cv' + (+m.id || 0) + '>' + a.uid, cv = await this.ctx.storage.get(ck); if (!cv || t - cv > 180e3) { this.send(ws, { t: 'note', text: 'Esse convite não vale mais.' }); break } await this.ctx.storage.delete(ck); if (!this.all().some(([, b]) => b.uid === +m.id)) break; let inv = this.all().find(([, b]) => b.uid === +m.id); const pid = inv[1].party || 'p' + inv[1].uid + '_' + t; const nao = await this.vagaEntra(pid, inv[1].uid, a, 1); if (nao) { this.send(ws, { t: 'note', text: nao }); this.send(inv[0], { t: 'note', text: `${a.name} não pôde entrar: ${nao}` }); break }
        inv = this.all().find(([, b]) => b.uid === +m.id); if (!inv) break; const pv = a.party; inv[1].party = pid; inv[0].serializeAttachment(inv[1]); a.party = pid; save(); if (pv && pv !== pid) this.party(pv); this.party(pid); for (const u of [inv[1].uid, a.uid]) await this.ctx.storage.put('g' + u, { p: pid, t: Date.now() }); break }
      /* vagas do grupo: o líder diz qual classe procura em cada uma ('' = só por convite, 'q' = qualquer classe) */
      case 'pvag': { if (!Array.isArray(m.v)) break; if (!a.party) { a.party = 'p' + a.uid + '_' + t; save(); await this.ctx.storage.put('g' + a.uid, { p: a.party, t }) } const G = await this.vagas(a.party, a.uid); if (G.l !== a.uid) { this.send(ws, { t: 'note', text: 'Só o líder do grupo escolhe as vagas.' }); break } G.v = m.v.slice(0, 4).map(c => c === 'q' || CLS.includes(c) ? c : ''); await this.ctx.storage.put('gv' + a.party, G); this.party(a.party); break }
      case 'plist': { const M = new Map(); for (const [, b] of this.all()) if (b.party && b.name) { const q = M.get(b.party) || []; q.push(b); M.set(b.party, q) } const L = []; for (const [pid, q] of M) { if (pid === a.party || q.length >= 5 || L.length >= 30) continue; const G = await this.vagas(pid); const v = G.v.slice(0, 5 - q.length).filter(Boolean), l = q.find(b => b.uid === G.l); if (v.length && l) L.push({ id: l.uid, n: l.name, m: q.map(b => ({ c: b.cls, l: b.lvl })), v }) } this.send(ws, { t: 'plist', L }); break }
      case 'pent': { const o = this.all().find(([, b]) => b.uid === +m.id && b.party && !b.fan); if (!o || o[1].party === a.party) break; const pid = o[1].party, nao = await this.vagaEntra(pid, o[1].uid, a, 0); if (nao) { this.send(ws, { t: 'note', text: nao }); break } const pv = a.party; a.party = pid; save(); if (pv) this.party(pv); this.party(pid); await this.ctx.storage.put('g' + a.uid, { p: pid, t }); this.send(ws, { t: 'note', text: `Você entrou no grupo de ${o[1].name}.` }); break }
      case 'pg': {   // dungeon em grupo: repassa para os outros membros do grupo (ou só para um, com "to")
        if (!m.d || typeof m.d !== 'object') break; const d = JSON.stringify(m.d); if (d.length > 5000) break;   // o ADM que foi até um jogador (vg) também recebe e fala com ele, mesmo sem grupo
        for (const [w, b] of this.all()) if (b.uid !== a.uid && (!m.to || b.uid === +m.to) && (a.party && b.party === a.party || b.adm && b.vg === a.uid || a.adm && a.vg === b.uid)) this.send(w, { t: 'pg', from: a.adm && !(a.party && b.party === a.party) ? 0 : a.uid, name: a.fan ? '' : a.name, d: m.d }); break }
      /* só o ADM: onde está um jogador, e entrar na dungeon dele */
      case 'adir': { if (!a.adm) break; const o = this.all().find(([, b]) => b.uid === +m.id && b.name); if (!o) { this.send(ws, { t: 'adir', id: +m.id, no: 1 }); break } const b = o[1]; this.send(ws, { t: 'adir', id: b.uid, name: b.name, map: b.map, x: b.x, y: b.y, rn: b.rn || null }); break }
      case 'advg': { if (!a.adm) break; const id = +m.id || 0, solta = u => { const o = this.all().find(([, b]) => b.uid === u); if (o && !this.all().some(([, b]) => b.uid !== a.uid && b.adm && b.vg === u)) this.send(o[0], { t: 'vig', on: 0 }) }; if (a.vg && a.vg !== id) solta(a.vg); if (id) { a.vg = id; const o = this.all().find(([, b]) => b.uid === id); if (o) this.send(o[0], { t: 'vig', on: 1 }) } else delete a.vg; save(); break }
      case 'pleave': { const pid = a.party; a.party = ''; save(); await this.ctx.storage.delete('g' + a.uid); this.send(ws, { t: 'party', members: [] }); if (pid) this.party(pid); break }
      /* PvP de ranking (fila) e duelo na cidade (convite, sem ranking) */
      case 'pq': { if (a.match) break; if (!(await this.snapV(a, m.snap, !!m.eq))) { this.send(ws, { t: 'note', text: 'Espere o seu personagem ser salvo e tente de novo.' }); break } a.q = 1; a.eq = !!m.eq; save(); if (a.match) break;
        const opp = this.all().find(([w, b]) => w !== ws && b.q && b.eq === a.eq && !b.match);
        if (opp) this.start([ws, a], opp, 'm', !!m.eq); else this.send(ws, { t: 'pqok', waiting: this.all().filter(([, b]) => b.q && b.eq === a.eq).length, outra: this.all().filter(([, b]) => b.q && b.eq !== a.eq).length }); break }
      case 'pcancel': { a.q = 0; save(); break }
      case 'dinv': { if (a.match) break; const to = this.all().find(([, b]) => b.uid === +m.id && b.map === a.map && !b.fan); if (!to || to[1].match || to[1].uid === a.uid) { this.send(ws, { t: 'note', text: 'Esse jogador não pode duelar agora.' }); break } if (freio('d' + a.uid + '>' + to[1].uid, 1, 5000) || freio('i' + a.uid, 8, 60e3)) { this.send(ws, { t: 'note', text: 'Espere um pouco para desafiar de novo.' }); break } a.deq = !!m.eq; if (!(await this.snapV(a, m.snap, a.deq))) break; a.duel = +m.id; a.duelT = t; save(); this.send(to[0], { t: 'dinv', from: a.name, id: a.uid, lvl: a.lvl, cls: a.cls, eq: a.deq }); this.send(ws, { t: 'note', text: `Desafio enviado para ${to[1].name}.` }); break }
      case 'dacc': { let o = this.all().find(([, b]) => b.uid === +m.id && b.duel === a.uid && t - b.duelT < 60000); if (!o || o[1].match || a.match || o[1].map !== a.map) { this.send(ws, { t: 'note', text: 'O desafio não vale mais.' }); break } if (!(await this.snapV(a, m.snap, !!o[1].deq))) break; save(); o = this.all().find(([, b]) => b.uid === +m.id && b.duel === a.uid); if (!o || o[1].match || a.match) break; o[1].duel = 0; this.start(o, [ws, a], 'd', !!o[1].deq); break }
      case 'dno': { const o = this.all().find(([, b]) => b.uid === +m.id && b.duel === a.uid); if (o) { o[1].duel = 0; o[0].serializeAttachment(o[1]); this.send(o[0], { t: 'note', text: `${a.name} recusou o duelo.` }) } break }
      case 'pa': { if (!a.match) break; const o = this.all().find(([, b]) => b.uid === a.opp && b.match === a.match); if (!o) break; const d = limpaPa(small(m.d, 1500));
        const V = (this.visto = this.visto || new Map()); V.set(a.uid, { t, hp: 'hp' in d ? Math.min(1, d.hp / Math.max(1, d.mhp || 0, ((this.info.get(a.uid) || {}).snap || {}).mhp || 0)) : (V.get(a.uid) || { hp: 1 }).hp }); if (V.size > 500) V.delete(V.keys().next().value);
        if (d.esq) this.esquivou(a, t);
        const pego = 'hit' in d ? this.golpePvp(a, o[1], d, t) : '';
        if (pego) {
          const fim = 'A luta foi encerrada pelo servidor.';
          if (pego === 'bate') { this.suspeito(a, 'mandou no PvP muito mais dano do que consegue dar'); this.send(ws, { t: 'note', text: fim }); await this.finish(o, [ws, a]); break }
          /* quem ficou mudo (celular bloqueado, internet travada) só perde a luta; quem continua respondendo e não cai é suspeito */
          if (t - (V.get(o[1].uid) || { t: 0 }).t < 2500) this.suspeito(o[1], 'não cai no PvP mesmo depois de tomar muitas vezes a própria vida');
          this.send(o[0], { t: 'note', text: fim }); await this.finish([ws, a], o); break;
        } this.send(o[0], { t: 'pa', d }); break }
      case 'pdead': { if (!a.match) break; const o = this.all().find(([, b]) => b.uid === a.opp && b.match === a.match); await this.finish(o, [ws, a]); break }
      case 'pclaim': { if (!a.match) break; const o = this.all().find(([w, b]) => w !== ws && b.uid === a.opp && b.match === a.match); if (o) break;   // o oponente sumiu: vitória
        const LT = (this.lutas = this.lutas || new Map()).get(a.match); this.lutas.delete(a.match); const lost = a.opp, du = a.match[0] === 'd'; const PR = (this.pares = this.pares || new Map()), par = [a.uid, lost].sort().join('_'), pl = (PR.get(par) || []).filter(x => t - x < 3600e3); pl.push(t); PR.set(par, pl); const vale = !!LT && t - LT.t > PVP_RAPIDA + 3e3 && pl.length <= 5 && await this.parDia(par); a.match = ''; a.q = 0; save(); this.send(ws, { t: 'pend', win: true, pts: du || !vale ? 0 : 15, left: true, duel: du }); if (du || !vale) break;
        await this.env.DB.batch([this.env.DB.prepare('INSERT INTO pvp (user_id, name, pts, w, l) VALUES (?, ?, 15, 1, 0) ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, pts = pts + 15, w = w + 1').bind(a.uid, a.name), this.env.DB.prepare('UPDATE pvp SET pts = MAX(0, pts - 10), l = l + 1 WHERE user_id = ?').bind(lost)]); break }
      /* golpe no chefe da cidade: "d" vem em múltiplos do ataque do jogador, então todo nível ajuda igual */
      case 'ivh': { if (!this.inv || a.map !== 'c:' + INV.cidade || !Array.isArray(m.L)) break; this.ivc = this.ivc || new Map(); const c = this.ivc.get(a.uid) || { t: 0, d: 0 }; if (t - c.t > 1000) { c.t = t; c.d = 0 } for (const [id, d] of m.L.slice(0, 26)) { const v = Math.max(0, Math.min(+d || 0, 25, 120 - c.d)); c.d += v; if (v) this.inv.golpe(a.uid, a.name, +id, v, t) } this.ivc.set(a.uid, c); break }
      case 'wbh': { const b = this.boss; if (!b || a.map !== 'c:' + b.city || b.hp <= 0 || Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) > 24) break; a.wb = (a.wbt && t - a.wbt < 1000) ? a.wb || 0 : 0; if (!a.wb) a.wbt = t; const d = Math.max(0, Math.min(+m.d || 0, 25, 60 - a.wb)); a.wb += d; save(); if (!d) break;
        const e = b.dmg[a.uid] || (b.dmg[a.uid] = { n: a.name, d: 0 }); e.d += d; b.hp -= d; if (b.hp <= 0) { await this.bossEnd(true); break }
        if (t - (this.bt || 0) > 350) { this.bt = t; for (const [w, q] of this.all()) if (q.map === 'c:' + b.city) this.send(w, { t: 'wbhp', id: b.id, hp: Math.round(b.hp) }) } if (t - (this.bs || 0) > 5000) { this.bs = t; await this.ctx.storage.put('boss', b) } break }
      case 'evp': { const id = clip(m.id, 24), e = this.evDe(id, t); if (!e || t < e.ini || t > e.fim + 1500 || !a.name || a.ev && a.ev[0] === id && a.ev[2]) break; const Q = EV_TIPOS[e.k], v = Math.floor(Math.max(0, Math.min(Q.max, 25 + (t - e.ini) / 1000 * Q.ritmo, +m.p || 0))); if (v > 0) { if (!a.ev || a.ev[0] !== id) await this.ctx.storage.delete('ep' + a.uid); a.ev = [id, v, 0] } else if (a.ev) a.ev[1] = 0; save();
        if (t - (this.evt || 0) > 1200) { this.evt = t; const L = this.evLista(id), top = L.slice(0, 5).map(([, b]) => [b.name, b.ev[1]]); L.forEach(([w], i) => this.send(w, { t: 'evt', id, L: top, pos: i + 1, n: L.length })) } break }
      case 'evf': await this.evFim(clip(m.id, 24), t); break;
      case 'ping': this.send(ws, { t: 'pong' }); break;
    }
  }
  /* nome, classe e nível vêm do banco de dados: o jogo só pode estar um pouco à frente do último salvamento */
  async quem(a, m, t) {
    const cid = clip(m.cid, 40), L = Math.max(1, Math.min(1e9, Math.floor(+m.lvl) || 1)); if (a.adm) { a.name = nomeOk(m.name, a.uid, 1); a.cls = CLS.includes(m.cls) ? m.cls : 'guerreiro'; a.lvl = L; a.cid = cid; return }
    if (a.cid !== cid || !a.name || (L > (a.lm || 0) && t - (a.lt || 0) > 10e3)) { a.lt = t; const r = cid ? await this.env.DB.prepare('SELECT name, cls, lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0').bind(a.uid, cid).first() : null; a.cid = cid; if (r) { a.name = nomeOk(r.name, a.uid); const dn = await this.env.DB.prepare('SELECT 1 AS x FROM chars WHERE name = ? COLLATE NOCASE AND user_id <> ? AND deleted = 0 AND rowid < (SELECT rowid FROM chars WHERE user_id = ? AND id = ?) LIMIT 1').bind(a.name, a.uid, a.uid, cid).first(); if (dn) a.name = clip(a.name, 17) + ' ' + a.uid; a.cls = CLS.includes(r.cls) ? r.cls : 'guerreiro'; a.lm = Math.ceil(r.lvl * 1.06 + 12) } else { const o = await this.env.DB.prepare('SELECT 1 AS x FROM chars WHERE name = ? COLLATE NOCASE AND user_id <> ? AND deleted = 0 LIMIT 1').bind(clip(m.name, 24), a.uid).first(); a.name = 'Herói ' + a.uid; a.cls = CLS.includes(m.cls) ? m.cls : 'guerreiro'; a.lm = 20; a.lt = 0 } }
    a.lvl = Math.min(L, a.lm);
  }
  /* ficha de luta: nunca passa do que o personagem salvo consegue ter, calculado com as regras do jogo */
  /* força de verdade do herói que está jogando, calculada do que está salvo no banco */
  async fichaDe(a) { if (!a.cid) return null; try { const r = await this.env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ? AND deleted = 0').bind(a.uid, a.cid).first(); return r ? ficha(JSON.parse(r.data), 0) : null } catch (e) { console.log('ficha', e && e.message); return null } }
  /* o que o ADM editou (guardado por 1 minuto) */
  async mundoDe(k) { const M = (this.mdo = this.mdo || new Map()), h = M.get(k); if (h && Date.now() - h.t < 60e3) return h.v; let v = {}; try { const r = await this.env.DB.prepare('SELECT v FROM world WHERE k = ?').bind(k).first(); if (r) v = JSON.parse(r.v) || {} } catch (e) { } M.set(k, { t: Date.now(), v }); return v }
  /* quests vencidas ficam gravadas no personagem: só assim os prêmios exclusivos valem */
  async qsMarca(uid, cid, m) { try { await this.env.DB.prepare("UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.qs', json(?)) WHERE user_id = ? AND id = ?").bind(JSON.stringify(m), uid, cid).run() } catch (e) { console.log('qs', e && e.message) } }
  /* prêmio dado pelo servidor: a conferência passa a aceitar esse valor */
  doa(uid, v) { this.env.DB.prepare('INSERT INTO grants (user_id, gold, ts) VALUES (?, ?, ?)').bind(uid, Math.round(v), Date.now()).run().catch(() => { }) }
  /* ficha de luta: sai do personagem salvo, com as regras do jogo. O que o jogo mandar só vale até PVP_FOLGA acima disso */
  async snapV(a, s, eq = true) {
    if (!a.cid) return false; let f = null;
    if (!a.adm) {
      try {
        const r = await this.env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ? AND deleted = 0').bind(a.uid, a.cid).first();
        if (r) f = ficha(JSON.parse(r.data), eq ? 1 : 2);
      } catch (e) { console.log('ficha', e && e.message) }
      if (!f || ![f.atk, f.def, f.mhp].every(Number.isFinite)) return false;
    }
    const v = {}; for (const k of ['atk', 'def', 'mhp', 'ref', 'dps']) v[k] = Math.max(0, +(s || {})[k] || (f ? f[k] : 0));
    if (f) for (const k in v) v[k] = Math.min(v[k], f[k] * PVP_FOLGA);
    if (f) v.spec = f.S.spec.id;   // a especialização também é a do personagem salvo
    this.snap(a, s && typeof s === 'object' ? { ...s, ...v } : v);
    this.info.get(a.uid).lim = f ? pvpLimite(f.S, f.S.spec.id) : null; return true;
  }
  /* o servidor viu o aviso de esquiva: os golpes desse instante não contam como dano tomado. Só vale uma por recarga */
  esquivou(a, t) {
    const E = (this.esqs = this.esqs || new Map()), k = a.match + ':' + a.uid; if (t - (E.get(k) || 0) < PVP_ESQ.volta) return;
    E.set(k, t); if (E.size > 200) E.delete(E.keys().next().value);
  }
  /* um golpe de "a" em "b". Corta o que passa do que o personagem consegue fazer e soma quantas vidas o outro já tomou.
     Devolve 'bate' quando "a" manda dano impossível e 'aguenta' quando "b" já devia ter caído (jogador honesto nunca chega perto dos dois) */
  golpePvp(a, b, d, t) {
    const D = (this.duo = this.duo || new Map()), k = a.match + ':' + a.uid, q = D.get(k) || { t, n: 0, tot: 0, t5: 0, fora: 0 }, L = a.lim;
    if (L) {   // reserva que enche com o tempo: aceita uma rajada honesta e segura quem manda dano sem parar
      q.n = Math.max(0, q.n - L[2] * PVP_FOLGA * (t - q.t) / 1000);
      const quis = Math.max(0, +d.hit || 0); d.hit = Math.max(0, Math.min(quis, L[0] * PVP_FOLGA, L[1] * PVP_FOLGA - q.n)); q.n += d.hit; q.fora += quis - d.hit;
      if (quis > L[0] * 10 || q.fora > L[1] * 3) return 'bate';
    } else d.hit = nPv(d.hit, 1e12);
    q.t = t;
    const sb = (this.info.get(b.uid) || {}).snap || {}, dur = this.pvpDur(a.match, t);
    const v = d.hit > 0 ? pvpConta(d.hit, a.ra, sb.def, dur, eqm(a) ? 0 : a.lvl, b.lvl) : 0;
    if (t - ((this.esqs || new Map()).get(a.match + ':' + b.uid) || 0) > PVP_ESQ.dura) q.tot += Math.min(1, v / (+sb.mhp || 1e9));
    D.set(k, q); if (D.size > 200) D.delete(D.keys().next().value);
    if (this.passou(b, q.tot, dur)) q.t5 = q.t5 || t; else q.t5 = 0;
    return q.t5 && t - q.t5 > 3000 ? 'aguenta' : '';
  }
  /* tempo de luta, sem os 3 segundos de espera */
  pvpDur(id, t) { return Math.max(0, t - ((this.lutas || new Map()).get(id) || { t }).t - 3000) }
  /* "b" já tomou mais do que a vida, as poções, os escudos e as curas dele aguentam? (jogador honesto não passa de 80% disso) */
  passou(b, tot, dur) { const L = b.lim, hp = ((this.visto || new Map()).get(b.uid) || { hp: 1 }).hp; return !!L && tot > 1.1 * (L[3] - hp + L[4] * dur / 1000) + .1 }
  suspeito(a, what) { this.env.DB.prepare('INSERT INTO flags (user_id, name, what, ts) VALUES (?, ?, ?, ?)').bind(a.uid, clip(a.name, 40), clip('pvp  : ' + what, 200), Date.now()).run().catch(() => { }) }
  /* ---------- moderação ---------- */
  mudoAte(uid) { const m = this.mudo.get(uid) || 0; if (m && m <= Date.now()) { this.mudo.delete(uid); this.ctx.storage.delete('m' + uid); return 0 } return m }
  async cala(uid, ms, why, adm) {
    const ate = Date.now() + ms; this.mudo.set(uid, ate); await this.ctx.storage.put('m' + uid, ate);
    for (const [ws, a] of this.all()) if (a.uid === uid) this.send(ws, { t: 'mudo', ate, why, adm: adm ? 1 : 0 });
  }
  /* silêncio, repetição rápida e ofensas: a mensagem ofensiva não chega a ninguém e o jogador fica 1 hora sem falar */
  async podeFalar(ws, a, txt, t) {
    const ate = this.mudoAte(a.uid); if (ate) { this.send(ws, { t: 'mudo', ate, falou: 1 }); return false }
    const F = (this.fala = this.fala || new Map()), L = (F.get(a.uid) || []).filter(x => t - x < 20e3); if (L.length >= 12) { this.send(ws, { t: 'note', text: 'Muitas mensagens seguidas. Espere alguns segundos.' }); return false } L.push(t); F.set(a.uid, L); if (F.size > 500) F.delete(F.keys().next().value);
    const o = ofensa(txt); if (!o) return true;
    await this.cala(a.uid, MUTE_MS, MOTIVO[o]); await this.remember(a, 'barrada', txt);
    try { await this.env.DB.prepare('INSERT INTO flags (user_id, name, what, ts) VALUES (?, ?, ?, ?)').bind(a.uid, clip(a.name, 40), clip(`chat : ${MOTIVO[o]}: "${txt}" (sem falar por 1 hora)`, 200), t).run() } catch (e) { }
    for (const [w, b] of this.all()) if (b.adm && b.uid !== a.uid) this.send(w, { t: 'admn', text: `${a.name} ficou 1 hora sem falar: ${MOTIVO[o]}.` }); return false;
  }
  /* últimas mensagens de cada jogador (para as denúncias) */
  async remember(a, ch, text) { const L = this.said.get(a.uid) || []; L.push({ n: a.name, ch, text, ts: Date.now() }); while (L.length > 15) L.shift(); this.said.set(a.uid, L); await this.ctx.storage.put('c' + a.uid, L); if (this.said.size > 400) { const k = this.said.keys().next().value; this.said.delete(k); await this.ctx.storage.delete('c' + k) } }
  snap(a, s) {
    const i = this.info.get(a.uid) || {}, s0 = small(s, 4500) || {}, q = {}, n = (k, a0) => Math.max(a0, Math.min(PVP_MAX[k], +s0[k] || a0));
    q.atk = n('atk', 1); q.ref = q.atk; q.def = n('def', 0); q.mhp = n('mhp', 1e4); q.dps = Math.max(0, Math.min(+s0.dps || 0, q.atk * 60));
    q.spec = clip(s0.spec, 16); q.look = small(s0.look, 1500) || {}; q.cos = small(s0.cos, 400) || {};
    if (Array.isArray(s0.wi)) q.wi = [5, 15, 15, 5].map((x, j) => Math.max(0, Math.min(x, s0.wi[j] | 0)));
    q.name = a.name; q.cls = a.cls; q.lvl = a.lvl; i.snap = q; this.info.set(a.uid, i);
  }
  start(A1, B1, kind, eq) {
    const [aw, a] = A1, [bw, b] = B1, id = kind + Date.now() + '_' + a.uid, sa = (this.info.get(a.uid) || {}).snap || {}, sb = (this.info.get(b.uid) || {}).snap || {};
    (this.lutas = this.lutas || new Map()).set(id, { t: Date.now() }); if (this.lutas.size > 300) this.lutas.delete(this.lutas.keys().next().value);
    const du = kind === 'd';
    for (const [w, x, y, eu, ele] of [[aw, a, b, sa, sb], [bw, b, a, sb, sa]]) {
      const L = (this.info.get(x.uid) || {}).lim; x.match = id; x.q = 0; x.opp = y.uid; x.ra = eu.atk || 1; x.me = eq ? 1 : 0;
      (this.visto = this.visto || new Map()).delete(x.uid);
      x.lim = L ? [...[L.golpe, L.reserva, L.ritmo].map(v => Math.ceil(v * pvpPar(eu.spec, ele.spec))), L.vidas, L.cura] : null; w.serializeAttachment(x);
    }
    this.send(aw, { t: 'pm', id, side: 0, eq, duel: du, opp: { ...sb, id: b.uid }, at: [b.x, b.y] });
    this.send(bw, { t: 'pm', id, side: 1, eq, duel: du, opp: { ...sa, id: a.uid }, at: [a.x, a.y] });
  }
  /* { l: líder, v: [classe procurada em cada vaga livre] } */
  async vagas(pid, eu) { const M = this.gvs = this.gvs || new Map(), ids = this.all().filter(([, b]) => b.party === pid).map(([, b]) => b.uid); let G = M.get(pid); if (!G) { G = await this.ctx.storage.get('gv' + pid) || { l: +(/^p(\d+)_/.exec(pid) || [])[1] || eu || 0, v: [] }; M.set(pid, G); if (M.size > 400) M.delete(M.keys().next().value) } if (!ids.includes(G.l) && ids.length) G.l = eu && ids.includes(eu) ? eu : ids[0]; return G }
  /* este herói cabe? ocupa a vaga e devolve '' ou o motivo de não caber */
  async vagaEntra(pid, lider, a, convite) {
    const n = this.all().filter(([, b]) => b.party === pid && b.uid !== a.uid).length || 1; if (n >= 5) return 'O grupo está cheio.'; const G = await this.vagas(pid, lider), v = Array.from({ length: 5 - n }, (_, i) => G.v[i] || ''); let i = v.indexOf(a.cls); if (i < 0) i = v.indexOf('q'); if (i < 0 && convite) i = v.indexOf('');
    if (i < 0) { const q = [...new Set(v.filter(c => c && c !== 'q'))].map(c => CLS_N[c]); return q.length ? `Este grupo só está procurando: ${q.join(', ')}.` : 'Este grupo só aceita quem for convidado.' } v.splice(i, 1); G.v = v; await this.ctx.storage.put('gv' + pid, G); return ''
  }
  async party(pid) { const mem = this.all().filter(([, b]) => b.party === pid); if (!mem.length) { (this.gvs || new Map()).delete(pid); await this.ctx.storage.delete('gv' + pid); return } const G = await this.vagas(pid), names = mem.map(([, b]) => ({ id: b.uid, name: b.name, cls: b.cls, lvl: b.lvl })); for (const [w] of mem) this.send(w, { t: 'party', members: names, v: G.v.slice(0, 5 - mem.length), l: G.l }) }
  /* números para o painel do ADM: uma visita por conta e por dia, e o pico de gente online */
  visita(a) { const d = diaBR(); this.vis = this.vis && this.vis.d === d ? this.vis : { d, s: new Set(), p: 0 }; const L = [], n = this.all().length; if (!this.vis.s.has(a.uid)) { this.vis.s.add(a.uid); L.push(this.env.DB.prepare('INSERT OR IGNORE INTO visitas (user_id, dia) VALUES (?, ?)').bind(a.uid, d)) } if (n > this.vis.p) { this.vis.p = n; L.push(this.env.DB.prepare('INSERT INTO picos (dia, n) VALUES (?, ?) ON CONFLICT(dia) DO UPDATE SET n = MAX(n, excluded.n)').bind(d, n)) } if (L.length) this.env.DB.batch(L).catch(() => { }) }
  rankG(tipo, mem, o) { const S = rankGrupo(this.env, tipo, mem, o); if (S.length) this.env.DB.batch(S).catch(e => console.log('rank', e && e.message)) }
  placar(tipo, L) { const S = L.filter(q => q[0]).map(([c, v]) => this.env.DB.prepare('INSERT INTO placar (cls, tipo, v, d) VALUES (?, ?, ?, ?) ON CONFLICT(cls, tipo) DO UPDATE SET v = v + excluded.v, d = d + excluded.d').bind(clip(c, 16), tipo, v ? 1 : 0, v ? 0 : 1)); if (S.length) this.env.DB.batch(S).catch(() => { }) }
  /* a mesma dupla só vale pontos 6 vezes por dia */
  async parDia(par) { const d = diaBR(), v = await this.ctx.storage.get('pd' + par) || {}; const n = v.d === d ? v.n : 0; if (n >= 6) return false; await this.ctx.storage.put('pd' + par, { d, n: n + 1 }); return true }
  async finish(win, lose) {   // win/lose = [ws, attachment]
    const [lw, la] = lose, id = la.match, du = id[0] === 'd', t = Date.now();
    const LT = (this.lutas = this.lutas || new Map()).get(id), DN = win && (this.duo || new Map()).get(id + ':' + win[1].uid); this.lutas.delete(id);
    la.match = ''; la.q = 0; try { lw.serializeAttachment(la) } catch (e) { }
    /* vale pontos se durou 20 s com dano de verdade. Luta mais rápida (nível ou preparo muito diferente) só vale se o servidor viu o outro tomar a vida inteira */
    const tot = DN ? DN.tot : 0, levou = win && (this.duo || new Map()).get(id + ':' + la.uid), imortal = !!levou && !!LT && this.passou(win[1], levou.tot, t - LT.t - 3000);
    if (imortal) this.suspeito(win[1], 'venceu no PvP depois de tomar mais dano do que aguenta');
    const valeu = !!win && !!LT && !imortal && tot > 0 && (t - LT.t - 3000 >= PVP_RAPIDA || tot >= .85);
    this.send(lw, { t: 'pend', win: false, pts: du || !valeu ? 0 : -10, duel: du }); if (!win) return;
    const [ww, wa] = win; wa.match = ''; wa.q = 0; ww.serializeAttachment(wa);
    this.send(ww, { t: 'pend', win: true, pts: du || !valeu ? 0 : 15, duel: du });
    if (du) { for (const [w, b] of this.all()) if (b.map === wa.map && w !== ww && w !== lw) this.send(w, { t: 'note', text: `${wa.name} venceu ${la.name} num duelo!` }); return }
    const par = [wa.uid, la.uid].sort().join('_'), PR = (this.pares = this.pares || new Map()), pl = (PR.get(par) || []).filter(x => t - x < 3600e3);
    pl.push(t); PR.set(par, pl); if (PR.size > 500) PR.delete(PR.keys().next().value);
    if (!valeu) { this.send(ww, { t: 'note', text: imortal ? 'O servidor não confirmou esta vitória: não valeu pontos no ranking.' : 'O oponente saiu antes de lutar: não valeu pontos no ranking.' }); return }
    if (pl.length > 5 || !(await this.parDia(par))) { this.send(ww, { t: 'note', text: 'Vocês já lutaram muitas vezes hoje: esta não valeu pontos no ranking.' }); return }   // evita combinar vitórias
    this.placar('arena', [[wa.cls, 1], [la.cls, 0]]);
    await this.env.DB.batch([
      this.env.DB.prepare('INSERT INTO pvp (user_id, name, pts, w, l) VALUES (?, ?, 15, 1, 0) ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, pts = pts + 15, w = w + 1').bind(wa.uid, wa.name),
      this.env.DB.prepare('INSERT INTO pvp (user_id, name, pts, w, l) VALUES (?, ?, 0, 0, 1) ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, pts = MAX(0, pts - 10), l = l + 1').bind(la.uid, la.name)]);
  }
  async webSocketClose(ws, code) { try { ws.close(code >= 3000 || code === 1000 ? code : 1000) } catch (e) { } await this.gone(ws) }
  async webSocketError(ws) { await this.gone(ws) }
  async gone(ws) {
    let a = null; try { a = ws.deserializeAttachment() } catch (e) { } if (!a) return; try { ws.serializeAttachment(null) } catch (e) { }
    if (a.vg) { const o = this.all().find(([w, b]) => w !== ws && b.uid === a.vg); if (o) this.send(o[0], { t: 'vig', on: 0 }) }
    if (a.map && !a.fan) for (const [w, b] of this.all()) if (w !== ws && b.map === a.map) this.send(w, { t: 'leave', id: a.uid });
    if (a.ev && !a.ev[2] && a.ev[1] > 0) await this.ctx.storage.put('ep' + a.uid, { id: a.ev[0], v: a.ev[1], cid: a.cid || '', t: Date.now() });   // caiu no meio do evento
    if (a.party) { const pid = a.party; await this.ctx.storage.put('g' + a.uid, { p: pid, t: Date.now(), s: 1 }); this.party(pid) }
    this.px.gone(a, ws);
    if (a.match) { const o = this.all().find(([w, b]) => w !== ws && b.uid === a.opp && b.match === a.match); if (o) await this.finish(o, [ws, a]) }
    if (!this.all().some(([w, b]) => w !== ws && b.uid === a.uid)) { this.info.delete(a.uid); await this.ctx.storage.delete('i' + a.uid) }
  }
}
