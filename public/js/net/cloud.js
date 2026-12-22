/* =====================================================================
   CONTA NA NUVEM — login, criar conta e salvamento no banco de dados.
   Tudo do jogador (personagens, itens, casa, animais...) fica no servidor:
   trocar de navegador ou de aparelho não perde nada.
   ===================================================================== */
const CLOUD = { rev: 0, t: 0, dirty: false, busy: false, last: 0, warned: false };
async function api(path, o = {}) {
  const r = await fetch('/api/' + path, { method: o.method || 'GET', headers: { 'x-aldor': '1', ...(o.body ? { 'content-type': 'application/json' } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined, credentials: 'same-origin' });
  let d = null; try { d = await r.json() } catch (e) { } if (!r.ok) { const e = new Error((d && d.error) || 'Erro ' + r.status); e.status = r.status; e.data = d; throw e } return d;
}
function acctFromCloud(me) {
  const d = me.data && Array.isArray(me.data.chars) ? me.data : { v: 3, chars: [] };
  ACCT = { ...d, v: d.v || 3, user: me.login, adm: !!me.adm, online: true }; CLOUD.rev = me.rev || 0; return ACCT;
}
function cloudData() { const o = { ...ACCT }; delete o.adm; delete o.online; return o }
function cloudSave(now) { if (!window.ONLINE || !ACCT || !ACCT.online) return; CLOUD.dirty = true; clearTimeout(CLOUD.t); CLOUD.t = setTimeout(cloudFlush, now ? 0 : 2500) }
async function cloudFlush(force) {
  if (!CLOUD.dirty || CLOUD.busy || !ACCT || !ACCT.online) return; CLOUD.busy = true; CLOUD.dirty = false;
  try { const r = await api('save', { method: 'PUT', body: { data: cloudData(), rev: CLOUD.rev, force } }); CLOUD.rev = r.rev; CLOUD.last = Date.now(); cloudStatus('ok') }
  catch (e) { CLOUD.dirty = true;
    if (e.status === 409) { cloudStatus('err'); if (!CLOUD.warned) { CLOUD.warned = true; alertWin('Esta conta foi salva em outro aparelho ou aba mais recentemente. Recarregue a página para continuar de onde parou (o progresso desta aba não será salvo por cima).') } }
    else if (e.status === 401) { cloudStatus('err'); log('Sua sessão expirou. Entre de novo para continuar salvando.', 'r') }
    else { cloudStatus('off'); setTimeout(() => cloudFlush(), 8000) } }
  CLOUD.busy = false;
}
function cloudStatus(s) { const el = document.getElementById('cloudS'); if (!el) return; el.dataset.s = s; el.title = s === 'ok' ? 'Salvo no servidor' : s === 'off' ? 'Sem conexão — tentando de novo' : 'Não salvou' }
setInterval(() => { if (CLOUD.dirty) cloudFlush() }, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden && window.ONLINE && ACCT && ACCT.online) { if (typeof saveAcct === 'function') saveAcct(); CLOUD.dirty = true; cloudFlush() } });
addEventListener('pagehide', () => { if (window.ONLINE && ACCT && ACCT.online && CLOUD.dirty) { try { const b = JSON.stringify({ data: cloudData(), rev: CLOUD.rev }); if (b.length < 60000) fetch('/api/save', { method: 'PUT', keepalive: true, headers: { 'x-aldor': '1', 'content-type': 'application/json' }, body: b }) } catch (e) { } } });
/* personagens antigos guardados neste navegador (antes do servidor) */
function localChars() { try { const s = loadStore(); return Object.values(s.accounts || {}).flatMap(a => (a.chars || []).map(c => ({ ...c, _from: a.user }))) } catch (e) { return [] } }
