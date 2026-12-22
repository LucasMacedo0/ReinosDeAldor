/* =====================================================================
   REINOS DE ALDOR — servidor (Cloudflare Workers + D1 + Durable Objects)
   · /api/*      contas, sessão, salvamento, mundo (edições do ADM), ranking
   · /api/ws     tempo real: jogadores na cidade, chat, grupo e PvP (Durable Object "World")
   · o resto     arquivos do jogo (pasta public/)
   Segurança: senhas com PBKDF2 + sal, sessão em cookie HttpOnly/Secure,
   proteção contra CSRF (cabeçalho próprio + origem), limite de tentativas,
   validação e limite de tamanho em tudo que entra.
   ===================================================================== */
const APPV = '29';                // versão do jogo (ferramentas/versao.sh troca aqui e no jogo)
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
  ]); SCHEMA_OK = true;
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
  let [cs, mt] = await env.DB.batch([env.DB.prepare('SELECT id, data, rev FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY rowid').bind(uid), env.DB.prepare('SELECT data FROM metas WHERE user_id = ?').bind(uid)]);
  let meta = mt.results[0] ? JSON.parse(mt.results[0].data) : null;
  if (!meta) {   // conta do formato antigo (tudo num texto só): passa para o novo, sem apagar o antigo
    const old = await env.DB.prepare('SELECT data, updated FROM saves WHERE user_id = ?').bind(uid).first(); if (!old) return { data: null, revs: {} };
    const d = JSON.parse(old.data); meta = metaOf(d); const q = [env.DB.prepare('INSERT OR IGNORE INTO metas (user_id, data, updated) VALUES (?, ?, ?)').bind(uid, JSON.stringify(meta), old.updated)];
    for (const c of d.chars || []) if (c && CHAR_ID.test(String(c.id))) q.push(env.DB.prepare('INSERT OR IGNORE INTO chars (user_id, id, name, cls, lvl, data, rev, sid, updated) VALUES (?, ?, ?, ?, ?, ?, 1, NULL, ?)').bind(uid, c.id, clip(c.name, 40), clip(c.cls, 20), c.lvl | 0 || 1, JSON.stringify(c), old.updated));
    await env.DB.batch(q); cs = await env.DB.prepare('SELECT id, data, rev FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY rowid').bind(uid).all();
  }
  const revs = {}, chars = []; for (const r of cs.results) { revs[r.id] = r.rev; try { chars.push(JSON.parse(r.data)) } catch (e) { } }
  return { data: { ...meta, chars }, revs };
}
/* b = { sid, meta, chars: [só os que mudaram], revs: {id: rev}, del: [ids apagados pelo jogador] } */
async function saveAccount(env, uid, b, now = Date.now()) {
  const sid = clip(b.sid, 24), list = (b.chars || []).filter(c => c && typeof c === 'object' && CHAR_ID.test(String(c.id))).slice(0, 12), ids = list.map(c => c.id), out = {}, conflict = [], q = [];
  const cur = new Map(); if (ids.length) for (const r of (await env.DB.prepare(`SELECT id, data, rev, sid, name, lvl, updated, deleted, (SELECT MAX(created) FROM backups k WHERE k.user_id = chars.user_id AND k.char_id = chars.id) AS lastbk FROM chars WHERE user_id = ? AND id IN (${ids.map(() => '?').join(',')})`).bind(uid, ...ids).all()).results) cur.set(r.id, r);
  const bk = (id, name, lvl, data, why) => q.push(env.DB.prepare('INSERT INTO backups (user_id, char_id, name, lvl, data, created, why) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(uid, id, clip(name, 40), lvl | 0, data, now, why));
  if (!cur.size && ids.length) { const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM chars WHERE user_id = ? AND deleted = 0').bind(uid).first(); if (n.n + ids.length > 12) return { error: 'Limite de personagens.' } }
  for (const c of list) {
    const r = cur.get(c.id), text = JSON.stringify(c), base = +(b.revs || {})[c.id] || 0; if (text.length > MAX_SAVE) continue;
    if (r && r.rev !== base && !(sid && r.sid === sid)) { conflict.push(c.id); if (!r.deleted && text !== r.data) bk(c.id, c.name, c.lvl, text, 'outro aparelho'); continue }   // a mesma aba nunca conflita com ela mesma
    if (r && now - (r.lastbk || 0) >= BACKUP_MS) bk(c.id, r.name, r.lvl, r.data, r.lastbk ? 'a cada 30 min' : 'primeira cópia');
    const rev = (r ? r.rev : 0) + 1; out[c.id] = rev;
    q.push(env.DB.prepare('INSERT INTO chars (user_id, id, name, cls, lvl, data, rev, sid, updated, deleted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0) ON CONFLICT(user_id, id) DO UPDATE SET name = excluded.name, cls = excluded.cls, lvl = excluded.lvl, data = excluded.data, rev = excluded.rev, sid = excluded.sid, updated = excluded.updated, deleted = 0').bind(uid, c.id, clip(c.name, 40), clip(c.cls, 20), c.lvl | 0 || 1, text, rev, sid, now));
  }
  for (const id of (b.del || []).slice(0, 12)) if (CHAR_ID.test(String(id))) q.push(env.DB.prepare('UPDATE chars SET deleted = ?, rev = rev + 1 WHERE user_id = ? AND id = ?').bind(now, uid, id));
  if (b.meta && typeof b.meta === 'object') q.push(env.DB.prepare('INSERT INTO metas (user_id, data, updated) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated = excluded.updated').bind(uid, clip(JSON.stringify(metaOf(b.meta)), 200000), now));
  const bks = [...cur.values()].filter(r => now - (r.lastbk || 0) >= BACKUP_MS); for (const r of bks) q.push(env.DB.prepare('DELETE FROM backups WHERE user_id = ? AND char_id = ? AND bid NOT IN (SELECT bid FROM backups WHERE user_id = ? AND char_id = ? ORDER BY bid DESC LIMIT ?) AND created < ?').bind(uid, r.id, uid, r.id, BACKUP_KEEP, now - 3 * 864e5));
  if (q.length) await env.DB.batch(q); return { ok: true, revs: out, conflict, backup: bks.length };
}
const MIGR = new Set();
async function loadAccountOnce(env, uid) { if (MIGR.has(uid)) return; if (!(await env.DB.prepare('SELECT 1 FROM metas WHERE user_id = ?').bind(uid).first())) await loadAccount(env, uid); MIGR.add(uid) }
async function api(req, env, url) {
  const m = req.method, p = url.pathname, ip = req.headers.get('cf-connecting-ip') || 'local';
  if (m !== 'GET' && m !== 'HEAD') {   // CSRF: só aceita pedidos do próprio jogo
    if (req.headers.get('x-aldor') !== '1') return err('pedido recusado', 403);
    const o = req.headers.get('origin'); if (o && o !== url.origin) return err('origem recusada', 403);
  }
  await schema(env);
  if (p === '/api/health') return json({ ok: true, v: APPV });
  if (p === '/api/register' && m === 'POST') {
    if (await tooMany(env, ip)) return err('Muitas tentativas. Espere 15 minutos.', 429);
    let b; try { b = await body(req) } catch (e) { return err('Pedido inválido.') }
    const login = String(b.login || '').trim(), email = String(b.email || '').trim().toLowerCase(), pass = String(b.senha || '');
    if (!LOGIN_RE.test(login)) return err('O login precisa ter de 3 a 20 letras, números ou _.');
    if (!EMAIL_RE.test(email) || email.length > 254) return err('E-mail inválido.');
    if (pass.length < 8 || pass.length > 128) return err('A senha precisa ter de 8 a 128 caracteres.');
    if (await env.DB.prepare('SELECT 1 FROM users WHERE login = ? OR email = ?').bind(login, email).first()) { await failed(env, ip); return err('Esse login ou e-mail já está em uso.', 409) }
    const salt = rand(16), hash = await pbkdf2(pass, salt), first = !(await env.DB.prepare('SELECT 1 FROM users LIMIT 1').first());
    const adm = first || (env.ADMIN_LOGIN && login.toLowerCase() === env.ADMIN_LOGIN.toLowerCase()) ? 1 : 0;   // a primeira conta criada vira ADM
    const r = await env.DB.prepare('INSERT INTO users (login, email, pass, salt, adm, created) VALUES (?, ?, ?, ?, ?, ?)').bind(login, email, hash, salt, adm, Date.now()).run();
    const uid = r.meta.last_row_id; return json({ login, adm: !!adm, data: null, revs: {} }, 200, { 'set-cookie': await newSession(env, uid, req) });
  }
  if (p === '/api/login' && m === 'POST') {
    if (await tooMany(env, ip)) return err('Muitas tentativas. Espere 15 minutos.', 429);
    let b; try { b = await body(req) } catch (e) { return err('Pedido inválido.') }
    const id = String(b.id || '').trim(), pass = String(b.senha || ''); if (!id || !pass || id.length > 254 || pass.length > 128) return err('Preencha login e senha.');
    const u = await env.DB.prepare('SELECT * FROM users WHERE login = ? OR email = ?').bind(id, id.toLowerCase()).first();
    const h = u ? await pbkdf2(pass, u.salt) : await pbkdf2(pass, 'x'.repeat(32));
    if (!u || !safeEq(h, u.pass)) { await failed(env, ip); return err('Login ou senha incorretos.', 401) }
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
  if (p === '/api/rank' && m === 'GET') { const r = await env.DB.prepare('SELECT name, pts, w, l FROM pvp ORDER BY pts DESC, w DESC LIMIT 50').all(); return json(r.results) }
  const u = await userOf(req, env); if (!u) return err('Entre na sua conta.', 401);
  if (p === '/api/me' && m === 'GET') return json({ login: u.login, adm: await isAdmin(env, u), ...await loadAccount(env, u.id) });
  if (p === '/api/save' && m === 'PUT') {
    const t = await req.text(); if (t.length > MAX_SAVE) return err('Save grande demais.', 413);
    let b; try { b = JSON.parse(t) } catch (e) { return err('Save inválido.') } if (!b || typeof b !== 'object') return err('Save inválido.');
    await loadAccountOnce(env, u.id);
    if (b.data && Array.isArray(b.data.chars)) {   // aba aberta antes da atualização: aceita o formato antigo, sem nunca apagar ninguém
      const revs = {}; for (const c of b.data.chars) if (c) revs[c.id] = 1; const r = await saveAccount(env, u.id, { sid: 'v1', meta: b.data, chars: b.data.chars, revs });
      return r.conflict && r.conflict.length ? json({ error: 'conflito' }, 409) : json({ ok: true, rev: (+b.rev || 0) + 1 }) }
    if (!Array.isArray(b.chars)) return err('Save inválido.'); const r = await saveAccount(env, u.id, b); return r.error ? err(r.error) : json(r);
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
    let data = null, id = String(b.id || '');
    if (b.bid) { const r = await env.DB.prepare('SELECT char_id, data FROM backups WHERE bid = ? AND user_id = ?').bind(+b.bid, uid).first(); if (r) { data = r.data; id = r.char_id } }
    else if (b.old) { const r = await env.DB.prepare('SELECT data FROM saves WHERE user_id = ?').bind(uid).first(); if (r) { const c = (JSON.parse(r.data).chars || []).find(c => c.id === id); if (c) data = JSON.stringify(c) } }
    else { const r = await env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ?').bind(uid, id).first(); if (r) data = r.data }   // só tirar da lixeira
    if (!data || !CHAR_ID.test(id)) return err('Cópia não encontrada.', 404); const c = JSON.parse(data), now = Date.now();
    await env.DB.batch([env.DB.prepare("INSERT INTO backups (user_id, char_id, name, lvl, data, created, why) SELECT user_id, id, name, lvl, data, ?, 'antes de restaurar' FROM chars WHERE user_id = ? AND id = ? AND data <> ?").bind(now, uid, id, data),
      env.DB.prepare('INSERT INTO chars (user_id, id, name, cls, lvl, data, rev, sid, updated, deleted) VALUES (?, ?, ?, ?, ?, ?, 1, NULL, ?, 0) ON CONFLICT(user_id, id) DO UPDATE SET name = excluded.name, cls = excluded.cls, lvl = excluded.lvl, data = excluded.data, rev = chars.rev + 1, sid = NULL, updated = excluded.updated, deleted = 0').bind(uid, id, clip(c.name, 40), clip(c.cls, 20), c.lvl | 0 || 1, data, now)]);
    if (uid !== u.id) { const stub = env.WORLD.get(env.WORLD.idFromName('aldor')); await stub.fetch('https://mundo/mod', { method: 'POST', body: JSON.stringify({ act: 'reload', uid, why: 'O ADM restaurou um personagem seu.' }) }) }
    return json({ ok: true, name: c.name, lvl: c.lvl });
  }
  if (p.startsWith('/api/world/') && (m === 'PUT' || m === 'DELETE')) {
    if (!(await isAdmin(env, u))) return err('Só o ADM pode mudar o mundo.', 403);
    const k = decodeURIComponent(p.slice(11)); if (!/^aldor-adm-[a-z0-9-]{1,40}$/.test(k)) return err('Chave inválida.');
    if (m === 'DELETE') { await env.DB.prepare('DELETE FROM world WHERE k = ?').bind(k).run(); return json({ ok: true }) }
    const t = await req.text(); if (t.length > MAX_WORLD) return err('Grande demais.', 413); let b; try { b = JSON.parse(t) } catch (e) { return err('Inválido.') }
    if (typeof b.v !== 'string') return err('Inválido.');
    await env.DB.prepare('INSERT INTO world (k, v, updated, by_user) VALUES (?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated = excluded.updated, by_user = excluded.by_user').bind(k, b.v, Date.now(), u.id).run();
    return json({ ok: true });
  }
  if (p === '/api/admin/users' && m === 'GET') { if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); const r = await env.DB.prepare('SELECT id, login, email, adm, banned, created FROM users ORDER BY id DESC LIMIT 200').all(); return json(r.results) }
  if (p === '/api/admin/user' && m === 'POST') { if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); let b; try { b = await body(req) } catch (e) { return err('Inválido.') } const id = +b.id; if (!id || id === u.id) return err('Inválido.');
    if ('adm' in b) await env.DB.prepare('UPDATE users SET adm = ? WHERE id = ?').bind(b.adm ? 1 : 0, id).run(); if ('banned' in b) { await env.DB.prepare('UPDATE users SET banned = ? WHERE id = ?').bind(b.banned ? 1 : 0, id).run(); if (b.banned) await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run() } return json({ ok: true }) }
  if (p === '/api/admin/mod' && m === 'POST') {   // banir / desbanir / expulsar / lista de quem está online
    if (!(await isAdmin(env, u))) return err('Só o ADM.', 403); let b; try { b = await body(req) } catch (e) { return err('Inválido.') }
    const act = String(b.act || ''), name = clip(String(b.name || '').trim(), 24); if (!['ban', 'unban', 'kick', 'list'].includes(act)) return err('Inválido.');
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
    if (t.id === u.id) return err('Você não pode fazer isso com a sua própria conta.');
    if ((act === 'ban' || act === 'kick') && (t.adm || (env.ADMIN_LOGIN && t.login.toLowerCase() === env.ADMIN_LOGIN.toLowerCase()))) return err('Não dá para banir ou expulsar outro ADM. Tire o ADM dele antes.');
    if (act === 'ban' || act === 'unban') { await env.DB.prepare('UPDATE users SET banned = ? WHERE id = ?').bind(act === 'ban' ? 1 : 0, t.id).run(); if (act === 'ban') await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(t.id).run() }
    let on = false; if (act !== 'unban') on = (await ask({ act, uid: t.id, why: clip(why, 120) })).n > 0;
    return json({ ok: true, login: shown.toLowerCase() === t.login.toLowerCase() ? t.login : `${shown} (conta ${t.login})`, online: on });
  }
  if (p === '/api/ws') {
    if (req.headers.get('upgrade') !== 'websocket') return err('WebSocket', 426);
    const o = req.headers.get('origin'); if (o && o !== url.origin) return err('origem recusada', 403);
    const id = env.WORLD.idFromName('aldor'), stub = env.WORLD.get(id); const fwd = new URL(req.url); fwd.search = `?uid=${u.id}&login=${encodeURIComponent(u.login)}&adm=${(await isAdmin(env, u)) ? 1 : 0}`;
    return stub.fetch(new Request(fwd, req));
  }
  return err('não encontrado', 404);
}
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'SAMEORIGIN', 'permissions-policy': 'camera=(), microphone=(), geolocation=()' };
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) { try { const r = await api(req, env, url); if (r.status === 101) return r; const h = new Headers(r.headers); for (const k in SEC) h.set(k, SEC[k]); return new Response(r.body, { status: r.status, headers: h }) } catch (e) { return err('Erro no servidor.', 500) } }
    const r = await env.ASSETS.fetch(req); const h = new Headers(r.headers); for (const k in SEC) h.set(k, SEC[k]); return new Response(r.body, { status: r.status, headers: h });
  },
};
/* ---------------------------------------------------------------------
   MUNDO EM TEMPO REAL — um Durable Object para o servidor inteiro.
   Usa a "hibernação" de WebSockets (barato no plano grátis): os dados de
   cada jogador ficam no "attachment" do socket.
   --------------------------------------------------------------------- */
import { DurableObject } from 'cloudflare:workers';
const LOCAL_R = 14;
const clip = (s, n) => String(s ?? '').slice(0, n);
export class World extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.env = env }
  async fetch(req) {
    if (new URL(req.url).pathname === '/mod') return await this.mod(await req.json());
    const u = new URL(req.url), pair = new WebSocketPair(), [client, server] = Object.values(pair);
    const me = { uid: +u.searchParams.get('uid'), login: clip(u.searchParams.get('login'), 20), adm: u.searchParams.get('adm') === '1', name: '', map: '', x: 0, y: 0, party: '', q: null, match: '' };
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.uid === me.uid) { try { ws.close(4000, 'outra aba') } catch (e) { } } }   // uma conexão por conta
    this.ctx.acceptWebSocket(server); server.serializeAttachment(me);
    return new Response(null, { status: 101, webSocket: client });
  }
  async mod(o) {   // chamado só pelo próprio servidor (rota de ADM já conferida)
    const L = this.all(), r = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } });
    if (o.act === 'list') return r(L.map(([, a]) => ({ login: a.login, name: a.name, lvl: a.lvl, map: a.map })));
    if (o.act === 'find') {   // ignora maiúsculas e espaços repetidos; com "pre", aceita o começo do nome se só um jogador combinar
      const nm = x => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim(), n = nm(o.name);
      let f = L.filter(([, a]) => nm(a.name) === n || nm(a.login) === n); if (!f.length && o.pre) f = L.filter(([, a]) => nm(a.name).startsWith(n));
      const ids = [...new Set(f.map(([, a]) => a.uid))]; return r({ uid: ids.length === 1 ? ids[0] : 0, many: ids.length > 1, name: ids.length === 1 ? f[0][1].name : '' }) }
    if (o.act === 'reload') { let n = 0; for (const [ws, a] of L) if (a.uid === o.uid) { n++; this.send(ws, { t: 'reload', text: o.why }) } return r({ n }) }
    let n = 0; const kicked = []; for (const [ws, a] of L) if (a.uid === o.uid) { n++; this.send(ws, { t: 'note', text: o.act === 'ban' ? 'Sua conta foi bloqueada pelo ADM.' + (o.why ? ' Motivo: ' + o.why : '') : 'Você foi expulso pelo ADM.' + (o.why ? ' Motivo: ' + o.why : '') }); try { ws.close(o.act === 'ban' ? 4003 : 4004, o.act) } catch (e) { } kicked.push(ws) }
    for (const ws of kicked) await this.gone(ws);
    return r({ n });
  }
  all() { return this.ctx.getWebSockets().map(ws => [ws, ws.deserializeAttachment()]).filter(([, a]) => a) }
  send(ws, o) { try { ws.send(JSON.stringify(o)) } catch (e) { } }
  pub(a) { return { id: a.uid, name: a.name, cls: a.cls, lvl: a.lvl, look: a.look, cos: a.cos, map: a.map, x: a.x, y: a.y, dir: a.dir, party: a.party } }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 6000) return; let m; try { m = JSON.parse(raw) } catch (e) { return }
    const a = ws.deserializeAttachment(); if (!a) return; const save = () => ws.serializeAttachment(a);
    const t = Date.now(); a.n = (a.nt && t - a.nt < 1000) ? (a.n || 0) + 1 : 1; a.nt = a.n === 1 ? t : a.nt; if (a.n > 40) return save();   // limite de mensagens por segundo
    switch (m.t) {
      case 'hello': { a.name = clip(m.name, 24) || a.login; a.cls = clip(m.cls, 16); a.lvl = +m.lvl || 1; a.look = m.look && typeof m.look === 'object' ? JSON.parse(clip(JSON.stringify(m.look), 1500)) : null; a.cos = m.cos && typeof m.cos === 'object' ? JSON.parse(clip(JSON.stringify(m.cos), 400)) : null; save();
        this.send(ws, { t: 'welcome', v: APPV, id: a.uid, online: this.all().length }); break }
      case 'pos': { const old = a.map; a.map = clip(m.map, 60); a.x = m.x | 0; a.y = m.y | 0; a.dir = m.dir | 0; save(); const P = this.pub(a);
        for (const [w, b] of this.all()) { if (w === ws) continue;
          if (b.map === a.map) { this.send(w, { t: 'pos', p: P }); if (old !== a.map) this.send(ws, { t: 'pos', p: this.pub(b) }) }
          else if (b.map === old && old !== a.map) this.send(w, { t: 'leave', id: a.uid }) } break }
      case 'chat': { const txt = clip(m.text, 160).trim(); if (!txt) break; const ch = ['local', 'global', 'grupo'].includes(m.ch) ? m.ch : 'local'; const o = { t: 'chat', ch, from: a.name, text: txt, x: a.x, y: a.y, id: a.uid, adm: a.adm };
        for (const [w, b] of this.all()) { if (w === ws) continue; if (ch === 'global' || (ch === 'local' && b.map === a.map && Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) <= LOCAL_R) || (ch === 'grupo' && a.party && b.party === a.party)) this.send(w, o) } break }
      case 'pinv': { const to = this.all().find(([, b]) => b.name.toLowerCase() === clip(m.to, 24).toLowerCase()); if (!to) { this.send(ws, { t: 'note', text: 'Jogador não encontrado ou fora do jogo.' }); break } this.send(to[0], { t: 'pinv', from: a.name, id: a.uid }); this.send(ws, { t: 'note', text: `Convite enviado para ${to[1].name}.` }); break }
      case 'pacc': { const inv = this.all().find(([, b]) => b.uid === +m.id); if (!inv) break; const pid = inv[1].party || 'p' + inv[1].uid + '_' + t; const mem = this.all().filter(([, b]) => b.party === pid).length; if (mem >= 5) { this.send(ws, { t: 'note', text: 'O grupo está cheio.' }); break }
        inv[1].party = pid; inv[0].serializeAttachment(inv[1]); a.party = pid; save(); this.party(pid); break }
      case 'pg': {   // dungeon em grupo: repassa para os outros membros do grupo (ou só para um, com "to")
        if (!a.party || !m.d || typeof m.d !== 'object') break; const d = JSON.stringify(m.d); if (d.length > 5000) break;
        for (const [w, b] of this.all()) if (b.party === a.party && b.uid !== a.uid && (!m.to || b.uid === +m.to)) this.send(w, { t: 'pg', from: a.uid, name: a.name, d: m.d }); break }
      case 'pleave': { const pid = a.party; a.party = ''; save(); this.send(ws, { t: 'party', members: [] }); if (pid) this.party(pid); break }
      case 'pq': { if (a.match) break; a.cap = Math.max(1, (+((m.snap || {}).atk) || 1) * 16); a.q = { eq: !!m.eq, snap: m.snap && typeof m.snap === 'object' ? JSON.parse(clip(JSON.stringify(m.snap), 3500)) : null, at: t }; save();
        const opp = this.all().find(([w, b]) => w !== ws && b.q && b.q.eq === a.q.eq && !b.match);
        if (opp) { const id = 'm' + t + '_' + a.uid, [ow, ob] = opp; a.match = id; ob.match = id; a.side = 0; ob.side = 1; a.opp = ob.uid; ob.opp = a.uid; const sa = a.q.snap, sb = ob.q.snap; a.q = null; ob.q = null; save(); ow.serializeAttachment(ob);
          this.send(ws, { t: 'pm', id, side: 0, eq: !!m.eq, opp: { ...sb, id: ob.uid } }); this.send(ow, { t: 'pm', id, side: 1, eq: !!m.eq, opp: { ...sa, id: a.uid } }) }
        else this.send(ws, { t: 'pqok', waiting: this.all().filter(([, b]) => b.q).length }); break }
      case 'pcancel': { a.q = null; save(); break }
      case 'pa': { if (!a.match) break; const o = this.all().find(([, b]) => b.uid === a.opp && b.match === a.match); if (!o) break; const d = m.d && typeof m.d === 'object' ? m.d : {};
        if ('hit' in d) d.hit = Math.max(0, Math.min(+d.hit || 0, a.cap || 1)); /* dano máximo para os atributos de quem bateu */ this.send(o[0], { t: 'pa', d }); break }
      case 'pdead': { if (!a.match) break; const o = this.all().find(([, b]) => b.uid === a.opp && b.match === a.match); await this.finish(o, [ws, a]); break }
      case 'pclaim': { if (!a.match) break; const o = this.all().find(([w, b]) => w !== ws && b.uid === a.opp && b.match === a.match); if (o) break;   // o oponente sumiu: vitória
        const lost = a.opp; a.match = ''; a.q = null; save(); this.send(ws, { t: 'pend', win: true, pts: 15, left: true });
        await this.env.DB.batch([this.env.DB.prepare('INSERT INTO pvp (user_id, name, pts, w, l) VALUES (?, ?, 15, 1, 0) ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, pts = pts + 15, w = w + 1').bind(a.uid, a.name), this.env.DB.prepare('UPDATE pvp SET pts = MAX(0, pts - 10), l = l + 1 WHERE user_id = ?').bind(lost)]); break }
      case 'ping': this.send(ws, { t: 'pong' }); break;
    }
  }
  party(pid) { const mem = this.all().filter(([, b]) => b.party === pid), names = mem.map(([, b]) => ({ id: b.uid, name: b.name, cls: b.cls, lvl: b.lvl })); for (const [w] of mem) this.send(w, { t: 'party', members: names }) }
  async finish(win, lose) {   // win/lose = [ws, attachment]
    const [lw, la] = lose; la.match = ''; la.q = null; try { lw.serializeAttachment(la) } catch (e) { } this.send(lw, { t: 'pend', win: false, pts: -10 });
    if (win) { const [ww, wa] = win; wa.match = ''; wa.q = null; ww.serializeAttachment(wa); this.send(ww, { t: 'pend', win: true, pts: 15 });
      await this.env.DB.batch([
        this.env.DB.prepare('INSERT INTO pvp (user_id, name, pts, w, l) VALUES (?, ?, 15, 1, 0) ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, pts = pts + 15, w = w + 1').bind(wa.uid, wa.name),
        this.env.DB.prepare('INSERT INTO pvp (user_id, name, pts, w, l) VALUES (?, ?, 0, 0, 1) ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, pts = MAX(0, pts - 10), l = l + 1').bind(la.uid, la.name)]) }
  }
  async webSocketClose(ws) { await this.gone(ws) }
  async webSocketError(ws) { await this.gone(ws) }
  async gone(ws) {
    let a = null; try { a = ws.deserializeAttachment() } catch (e) { } if (!a) return; try { ws.serializeAttachment(null) } catch (e) { }
    for (const [w, b] of this.all()) if (w !== ws && b.map === a.map) this.send(w, { t: 'leave', id: a.uid });
    if (a.party) this.party(a.party);
    if (a.match) { const o = this.all().find(([w, b]) => w !== ws && b.uid === a.opp && b.match === a.match); if (o) await this.finish(o, [ws, a]) }
  }
}
