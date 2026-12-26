import '../regras/itens.js'; // ordem de carga
import { RELOGIO } from '../core/relogio.js';
import { semVampiro } from '../regras/itens.js';
import { cloudJa, cloudSave } from './nuvem.js';
import { SPEC_SKILLS } from '../dados/classes/habilidades.js';
import { MATS } from '../dados/itens.js';
import { dgConverte } from '../dados/dungeons/niveis.js';
import { RUN, MAP, MONS } from '../core/estado.js';
import { trocaTraje } from '../dados/trajes/lendarios.js';
import { SCREEN } from '../interface/base.js';
import { OL } from '../rede/online.js';
/* ---------------- conta e personagens ---------------- */
const SAVE_KEY = 'aldor-v3';
let ACCT = null,
  CH = null;
/* Flags do modo ADM (usadas pelo motor) */
const ADMF = {
  god: 0,
  nocd: 0,
  infmp: 0,
  guildacd: 0,
  ts: 1,
  dmg: 1,
  drop: 1,
  xp: 1,
  spd: 1,
  invis: 0,
  freeze: 0,
  hit: 0,
  fps: 0,
  zoom: 1,
  vatq: 0,
  vhab: 0,
};
ADMF.allLv = 0; // o ADM também obedece ao nível das dungeons; o comando /niveis libera
const ADMF0 = { ...ADMF };
const livreNv = () => !!(ACCT && ACCT.adm && ADMF.allLv);
const ADM_HASH = '5dc7af4e5cfc17d4f8e02501f31cc4ebfc9eed93ef26b5ea73923f1d5324600d'; // conta adm123 / senha adm123
function loadStore() {
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem(SAVE_KEY));
  } catch (e) {}
  if (s && s.v === 3 && !s.accounts) s = { v: 4, accounts: { [s.user || 'Aventureiro']: s }, last: s.user }; // migra saves antigos
  if (!s || !s.accounts) s = { v: 4, accounts: {}, last: '' };
  return s;
}
function loadAcct(user) {
  const s = loadStore();
  const u = user ?? s.last;
  return u && s.accounts[u] ? s.accounts[u] : null;
}
/* v95: progresso importante vai na hora para o banco de dados (no máximo um envio a cada 5 s) */
function salvaJa() {
  saveAcct();
  if (typeof cloudJa === 'function') cloudJa();
}
function saveAcct(auto) {
  if (!ACCT) return;
  if (CH) CH.lastSeen = RELOGIO.agora();
  if (ACCT.online && CH) {
    const G = typeof OL !== 'undefined' && OL.dg;
    CH.loc =
      RUN && !RUN.edit
        ? { id: RUN.d.id, f: RUN.floor, ...(G ? { g: 1 } : {}) }
        : MAP && (MAP.rota || MAP.gruta)
          ? { id: 'estrada', f: 1 }
          : MONS.some(m => m.fora)
            ? { id: 'fora', f: 1 }
            : null;
  } // o servidor confere se dá para ganhar isso neste lugar
  if (ACCT.online) {
    if (typeof cloudSave === 'function') {
      cloudSave();
      if (!auto && !RUN && SCREEN === 'game') cloudJa();
    }
    return;
  } // online: vai para o banco de dados do servidor
  try {
    const s = loadStore();
    s.accounts[ACCT.user] = ACCT;
    s.last = ACCT.user;
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch (e) {}
}
async function sha256(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function newChar(name, cls, spec, look) {
  return {
    id: 'c' + Date.now().toString(36),
    name,
    cls,
    spec,
    look,
    lvl: 1,
    xp: 0,
    gold: 100,
    ph: 5,
    pm: 5,
    kills: 0,
    inv: [],
    eq: {},
    gems: {},
    mats: {},
    wheel: {},
    pets: { owned: {}, active: null },
    buffs: [],
    prof: {
      min: { l: 1, x: 0 },
      erva: { l: 1, x: 0 },
      pesca: { l: 1, x: 0 },
      alquimia: { l: 1, x: 0 },
      culinaria: { l: 1, x: 0 },
    },
    dung: {},
    idle: null,
    daily: null,
    weekly: null,
    login: null,
    set: { autoSell: 0, autoPot: true, hat: true },
    created: Date.now(),
    lastSeen: Date.now(),
    krampus: 0,
    city: 'nevalia',
    nv46: 1,
    fish: {},
    rod: 0,
    bait: null,
    farm: { plots: [], open: 4 },
    seeds: { trigo: 3, cenoura: 2 },
    story: { c: 0, p: 0, prog: 0 },
    apr: {},
  };
}
function fixChar(c) {
  // garante campos de saves antigos
  dgConverte(c);
  const d = newChar(c.name, c.cls, c.spec, c.look);
  if (c.apr === undefined) c.apr = null; // personagem de antes da v36: já sabe todas as habilidades
  if (c.nv46 === undefined) c.nv46 = 0;
  for (const k in d) if (c[k] === undefined) c[k] = d[k];
  for (const k in d.prof) if (!c.prof[k]) c.prof[k] = { l: 1, x: 0 };
  for (const k in MATS) if (c.mats[k] === undefined) c.mats[k] = 0;
  /* as montarias saíram do jogo: devolve as fichas gastas */
  const MP = {
    m_cavalo: 600,
    m_guerra: 1400,
    m_unicornio: 2200,
    m_lobo: 800,
    m_sombras: 1600,
    m_tigre: 1800,
    m_javali: 900,
    m_pegaso: 3000,
    m_grifo: 3200,
    m_dragao: 4500,
    m_dragao_gelo: 4500,
    m_dragao_ossos: 4800,
    m_corcel_fogo: 5000,
  };
  if (c.cosm && c.cosm.owned) {
    let back = 0;
    c.cosm.owned = c.cosm.owned.filter(id => {
      if (MP[id]) {
        back += MP[id];
        return false;
      }
      return true;
    });
    if (c.cosm.on) delete c.cosm.on.montaria;
    if (back) {
      c.fichas = (c.fichas || 0) + back;
      c._mback = back;
    }
  }
  for (const k in (c.pets && c.pets.owned) || {}) {
    const o = c.pets.owned[k];
    if (o && o.lvl > 1000) o.lvl = 1000;
  } // v50: o pet vai até o nível 1.000
  if (!c.nv46) {
    c.city = 'nevalia';
    c.nv46 = 1;
  } // v46: Valdória é a cidade principal, todos acordam no centro dela
  trocaTraje(c);
  for (const L of [c.inv, Object.values(c.eq || {}), c.house && c.house.chest])
    if (Array.isArray(L)) L.forEach(semVampiro);
  if (!c.wv) {
    let n = 0;
    for (const w of [c.wheel, ...Object.values(c.wheelBy || {})])
      if (w && w.core) {
        if (w === c.wheel) n = w.core;
        w.core = 0;
      }
    c.wv = 45;
    if (n) c._wback = n;
  } // v45: os pontos do meio voltam para distribuir
  if (c.slotsBy)
    for (const k in c.slotsBy)
      if (!SPEC_SKILLS[k] || !c.slotsBy[k].some(id => SPEC_SKILLS[k].some(s => s.id === id))) delete c.slotsBy[k];
  return c;
}

export {
  ACCT,
  ADMF,
  CH,
  saveAcct,
  loadStore,
  fixChar,
  ADMF0,
  livreNv,
  loadAcct,
  ADM_HASH,
  sha256,
  newChar,
  salvaJa,
  SAVE_KEY,
};
export function $set_ACCT(v) {
  return (ACCT = v);
}
export function $set_CH(v) {
  return (CH = v);
}
