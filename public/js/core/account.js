/* ---------------- conta e personagens ---------------- */
const SAVE_KEY = 'aldor-v3';
let ACCT = null, CH = null;
/* Flags do modo ADM (usadas pelo motor) */
const ADMF = { god: 0, nocd: 0, infmp: 0, ts: 1, dmg: 1, drop: 1, xp: 1, spd: 1, invis: 0, freeze: 0, hit: 0, fps: 0, zoom: 1 };
const ADM_HASH = '5dc7af4e5cfc17d4f8e02501f31cc4ebfc9eed93ef26b5ea73923f1d5324600d';   // conta adm123 / senha adm123
function loadStore() {
  let s = null; try { s = JSON.parse(localStorage.getItem(SAVE_KEY)) } catch (e) { }
  if (s && s.v === 3 && !s.accounts) s = { v: 4, accounts: { [s.user || 'Aventureiro']: s }, last: s.user };   // migra saves antigos
  if (!s || !s.accounts) s = { v: 4, accounts: {}, last: '' };
  return s;
}
function loadAcct(user) { const s = loadStore(); const u = user ?? s.last; return u && s.accounts[u] ? s.accounts[u] : null }
function saveAcct() {
  if (!ACCT) return; if (CH) CH.lastSeen = Date.now();
  if (ACCT.online) { if (typeof cloudSave === 'function') cloudSave(); return }   // online: vai para o banco de dados do servidor
  try { const s = loadStore(); s.accounts[ACCT.user] = ACCT; s.last = ACCT.user; localStorage.setItem(SAVE_KEY, JSON.stringify(s)) } catch (e) { }
}
async function sha256(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') }
function newChar(name, cls, spec, look) {
  return {
    id: 'c' + Date.now().toString(36), name, cls, spec, look, lvl: 1, xp: 0, gold: 100, ph: 5, pm: 5, kills: 0,
    inv: [], eq: {}, gems: {}, mats: {}, wheel: {}, pets: { owned: {}, active: null }, buffs: [],
    prof: { min: { l: 1, x: 0 }, erva: { l: 1, x: 0 }, pesca: { l: 1, x: 0 }, alquimia: { l: 1, x: 0 }, culinaria: { l: 1, x: 0 } },
    dung: {}, idle: null, daily: null, weekly: null, login: null, set: { autoSell: 0, autoPot: true, hat: true }, created: Date.now(), lastSeen: Date.now(), krampus: 0,
    city: 'aurora', fish: {}, rod: 0, bait: null, farm: { plots: [], open: 4 }, seeds: { trigo: 3, cenoura: 2 }, story: { c: 0, p: 0, prog: 0 },
  };
}
function fixChar(c) {   // garante campos de saves antigos
  const d = newChar(c.name, c.cls, c.spec, c.look);
  for (const k in d) if (c[k] === undefined) c[k] = d[k];
  for (const k in d.prof) if (!c.prof[k]) c.prof[k] = { l: 1, x: 0 };
  for (const k in MATS) if (c.mats[k] === undefined) c.mats[k] = 0;
  return c;
}
