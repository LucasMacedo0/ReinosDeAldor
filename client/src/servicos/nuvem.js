import './conta.js'; // ordem de carga
import { devolveRecentes } from '../rede/livro.js';
import { fmt, esc } from '../core/util.js';
import { RELOGIO } from '../core/relogio.js';
import { calcStats, STATS, xpFor } from '../regras/atributos.js';
import { gainXp } from '../jogo/heroi/experiencia.js';
import { saveAcct, loadStore, CH, ACCT, fixChar, ADMF, ADMF0, $set_ACCT } from './conta.js';
import { P, RUN } from '../core/estado.js';
import { musicVolume, CFG } from '../motor/audio.js';
import { refreshLook, loadFloor } from '../jogo/mundo/viagem.js';
import { uiCloseAll, openWin, SCREEN, log } from '../interface/base.js';
import { alertWin, bootChars } from '../interface/entrada/personagens.js';
import { uiSkills, uiMode } from '../interface/hud/hud.js';
import { admMsg } from '../adm/base.js';
import { OL, onlineStop } from '../rede/online.js';
import { telaSalva, TELA } from '../interface/hud/tela-livre.js';
import { setGfx, GFX, ZOOM } from '../motor/desenho/quadro.js';
import { CELULAR } from '../motor/desenho/carimbos.js';
/* =====================================================================
   CONTA NA NUVEM — login, criar conta e salvamento no banco de dados.
   · Cada personagem é salvo separado no servidor (só vai o que mudou).
   · Salva a cada 30 s, ao trocar de aba, ao sair e em momentos importantes.
   · O servidor guarda uma cópia de segurança a cada 30 minutos.
   · Se a internet cair, o progresso fica guardado neste aparelho e é
     enviado sozinho quando a conexão voltar ou no próximo login.
   ===================================================================== */
const CLOUD = {
  sid: Math.random().toString(36).slice(2, 12),
  revs: {},
  sent: {},
  del: [],
  t: 0,
  dirty: false,
  busy: false,
  last: 0,
  stop: false,
  fails: 0,
  bk: 0,
};
async function api(path, o = {}) {
  const r = await fetch('/api/' + path, {
    method: o.method || 'GET',
    headers: { 'x-aldor': '1', ...(o.body ? { 'content-type': 'application/json' } : {}) },
    body: o.body ? JSON.stringify(o.body) : undefined,
    credentials: 'same-origin',
  });
  let d = null;
  try {
    d = await r.json();
  } catch (e) {}
  if (!r.ok) {
    const e = new Error((d && d.error) || 'Erro ' + r.status);
    e.status = r.status;
    e.data = d;
    throw e;
  }
  return d;
}
function acctFromCloud(me) {
  const d = me.data && Array.isArray(me.data.chars) ? me.data : { v: 3, chars: [] };
  $set_ACCT({ ...d, v: d.v || 3, user: me.login, online: true });
  const souAdm = !!me.adm;
  /* no servidor, quem não é ADM não consegue ligar as funções de ADM pelo console do navegador (e o servidor confere tudo de novo) */
  Object.defineProperty(ACCT, 'adm', { value: souAdm, enumerable: true, writable: false, configurable: false });
  if (souAdm) {
    if (Object.isFrozen(ADMF)) location.reload();
  } else if (!Object.isFrozen(ADMF)) {
    Object.assign(ADMF, ADMF0);
    Object.freeze(ADMF);
  }
  clearTimeout(CLOUD.t);
  CLOUD.revs = { ...(me.revs || {}) };
  CLOUD.sent = {};
  CLOUD.del = [];
  CLOUD.dirty = false;
  CLOUD.stop = false;
  CLOUD.fails = 0;
  CLOUD.last = Date.now();
  for (const c of ACCT.chars) CLOUD.sent[c.id] = JSON.stringify(c);
  CLOUD.sent._meta = JSON.stringify(cloudMeta());
  prefsPoe(ACCT.prefs);
  return ACCT;
}
const cloudOn = () => !!(window.ONLINE && ACCT && ACCT.online && !CLOUD.stop);
function cloudMeta() {
  const o = { ...ACCT };
  delete o.adm;
  delete o.online;
  delete o.chars;
  return o;
}
/* o que mudou desde o último salvamento confirmado */
function cloudPack() {
  const chars = [],
    texts = {};
  for (const c of ACCT.chars) {
    const t = JSON.stringify(c);
    if (t !== CLOUD.sent[c.id]) {
      chars.push(c);
      texts[c.id] = t;
    }
  }
  const m = cloudMeta(),
    mt = JSON.stringify(m),
    b = { sid: CLOUD.sid, chars, revs: { ...CLOUD.revs }, del: CLOUD.del.slice() };
  if (mt !== CLOUD.sent._meta) {
    b.meta = m;
    texts._meta = mt;
  }
  return { b, texts, any: chars.length || b.del.length || b.meta };
}
function cloudSave(now) {
  if (!cloudOn()) return;
  CLOUD.dirty = true;
  if (now) {
    clearTimeout(CLOUD.t);
    CLOUD.t = setTimeout(cloudFlush, 0);
  }
}
/* envio na hora: fora das dungeons, tudo o que o jogador faz (comprar, forjar, engastar, mudar visual…) já vai para o banco */
let cloudJT = 0;
function cloudJa() {
  if (!cloudOn()) return;
  CLOUD.dirty = true;
  if (cloudJT) return;
  cloudJT = setTimeout(
    () => {
      cloudJT = 0;
      cloudFlush();
    },
    Math.max(400, CLOUD.last + 5000 - Date.now()),
  );
}
/* preferências do jogador (som, teclas, avisos) também ficam na conta */
const PREFS = ['aldor-cfg', 'aldor-tela', 'aldor-nov'];
/* gráficos, zoom e contador de FPS (v124): também vão para a conta, mas separados por tipo de aparelho,
   porque o que serve no computador não serve no celular */
const PREFS_AP = ['aldor-gfx', 'aldor-zoom', 'aldor-fps'],
  doAparelho = k => k + (CELULAR ? '@cel' : '@pc');
function prefsLe() {
  const o = {};
  for (const k of PREFS)
    try {
      const v = localStorage.getItem(k);
      if (v != null) o[k] = v;
    } catch (e) {}
  for (const k of PREFS_AP)
    try {
      const v = localStorage.getItem(k);
      if (v != null) o[doAparelho(k)] = v;
    } catch (e) {}
  /* o que veio do outro tipo de aparelho continua guardado na conta */
  for (const k in ACCT.prefs || {})
    if (/@(cel|pc)$/.test(k) && !(k in o) && !k.endsWith(CELULAR ? '@cel' : '@pc')) o[k] = ACCT.prefs[k];
  return o;
}
function prefsPoe(o) {
  if (!o || typeof o !== 'object') return;
  for (const k of PREFS_AP) {
    const v = o[doAparelho(k)];
    if (typeof v !== 'string' || v.length > 20) continue;
    try {
      if (localStorage.getItem(k) === v) continue;
      localStorage.setItem(k, v);
      if (k === 'aldor-gfx' && /^(auto|alta|media|baixa)$/.test(v)) setGfx(v);
      if (k === 'aldor-fps') GFX.showFps = v === '1';
      if (k === 'aldor-zoom' && +v > 0) ZOOM.al = Math.min(ZOOM.max, Math.max(ZOOM.min, +v));
    } catch (e) {}
  }
  for (const k of PREFS)
    if (typeof o[k] === 'string' && o[k].length < 5000)
      try {
        localStorage.setItem(k, o[k]);
        if (k === 'aldor-cfg') Object.assign(CFG, JSON.parse(o[k]));
        if (k === 'aldor-tela') {
          Object.assign(TELA, JSON.parse(o[k]));
          telaSalva();
        }
      } catch (e) {}
  if (typeof musicVolume === 'function') musicVolume();
}
/* cópia neste aparelho a cada 5 s: se a internet, a luz ou o jogo cair, no próximo login ela é enviada */
setInterval(() => {
  if (!cloudOn() || SCREEN !== 'game' || !CH) return;
  const p = JSON.stringify(prefsLe());
  if (JSON.stringify(ACCT.prefs || {}) !== p) {
    ACCT.prefs = JSON.parse(p);
    CLOUD.dirty = true;
  }
  if (CLOUD.dirty) safeStore();
}, 5000);
addEventListener('online', () => {
  if (cloudOn()) {
    CLOUD.fails = 0;
    cloudFlush();
  }
});
async function cloudFlush() {
  if (!cloudOn()) return;
  /* já tem um salvamento a caminho: espera e manda o que mudou depois dele. Quem ia pagar algo com ouro recém-ganho ouvia que não tinha */
  if (CLOUD.busy) {
    await CLOUD.busy;
    if (CLOUD.busy || CLOUD.fails || !CLOUD.dirty) return CLOUD.busy || undefined;
  }
  const { b, texts, any } = cloudPack();
  CLOUD.saiu = Date.now();
  CLOUD.dirty = false;
  if (!any) return;
  CLOUD.busy = (async () => {
    try {
      const r = await api('save', { method: 'PUT', body: b });
      Object.assign(CLOUD.revs, r.revs || {});
      CLOUD.del = CLOUD.del.filter(id => !b.del.includes(id));
      for (const k in texts) if (k === '_meta' || (r.revs || {})[k]) CLOUD.sent[k] = texts[k];
      if (r.fix) cloudFix(r.fix, texts[r.fix.id]);
      if (r.conflict && r.conflict.length) {
        cloudHalt(
          'Este personagem foi salvo por outro aparelho',
          'Para não misturar os dois progressos, esta aba parou. O que você fez aqui ficou guardado como cópia de segurança.',
        );
        return;
      }
      CLOUD.last = Date.now();
      CLOUD.fails = 0;
      if (CLOUD.dirty) safeStore();
      else safeClear();
      cloudStatus('ok');
      if (r.backup) {
        CLOUD.bk = Date.now();
      }
    } catch (e) {
      CLOUD.dirty = true;
      CLOUD.fails++;
      safeStore();
      if (e.status === 401)
        cloudHalt(
          'Sua sessão terminou',
          'Entre de novo para continuar. Seu progresso ficou guardado neste aparelho e será enviado quando você entrar.',
        );
      else {
        cloudStatus('off');
        if (CLOUD.fails === 3)
          log(
            'Sem conexão com o servidor. Seu progresso está guardado neste aparelho e será enviado quando a conexão voltar.',
            'r',
          );
      }
    }
  })();
  try {
    await CLOUD.busy;
  } finally {
    CLOUD.busy = false;
  }
}
/* para o jogo por completo: ninguém fica jogando sem salvar */
function cloudHalt(title, text) {
  if (CLOUD.stop) return;
  CLOUD.stop = true;
  cloudStatus('err');
  if (typeof onlineStop === 'function') onlineStop();
  const d = document.createElement('div');
  d.className = 'ov';
  d.id = 'haltW';
  d.style.cssText =
    'z-index:9999;position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(4,5,8,.88)';
  d.innerHTML = `<div class="win frame" style="max-width:440px"><h2><span>${esc(title)}</span></h2><p>${esc(text)}</p><div class="acts"><button class="gbtn" id="haltGo">Continuar nesta aba</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector('#haltGo').onclick = () => location.reload();
  CLOUD.halt = 1;
}
/* v197: o que aconteceu entre a saída do salvamento e a volta da resposta. A correção traz o personagem de quando ele saiu: o que a pessoa
   ganhou, gastou ou vendeu nesse meio-tempo precisa valer. Antes, tudo isso se perdia */
const CONTAS = ['gold', 'fichas', 'ph', 'pm'],
  PILHAS = ['mats', 'gems', 'seeds'],
  numero = v => (Number.isFinite(+v) ? +v : 0),
  chaveDe = i => i.uid + '|' + i.slot,
  todosDe = c =>
    [...Object.values(c.eq || {}), ...(c.inv || []), ...((c.house && c.house.chest) || [])].filter(Boolean);
function meioTempo(foi, c) {
  let a = null;
  try {
    a = JSON.parse(foi);
  } catch (e) {}
  if (!a) return null;
  const d = { n: {}, m: {}, xp: numero(c.xp) - numero(a.xp) },
    tem = new Set(todosDe(c).map(chaveDe)),
    pecas = new Set(((a.pets && a.pets.itens) || []).map(e => e && e.u));
  for (const k of CONTAS) d.n[k] = numero(c[k]) - numero(a[k]);
  for (const k of PILHAS) {
    const A = a[k] || {},
      B = c[k] || {};
    for (const i of new Set([...Object.keys(A), ...Object.keys(B)])) {
      const v = numero(B[i]) - numero(A[i]);
      if (v) (d.m[k] ||= {})[i] = v;
    }
  }
  for (let l = a.lvl; l < c.lvl && l < a.lvl + 500; l++) d.xp += xpFor(l);
  d.saiu = new Set(
    todosDe(a)
      .map(chaveDe)
      .filter(k => !tem.has(k)),
  );
  d.pecas = ((c.pets && c.pets.itens) || []).filter(e => e && !pecas.has(e.u));
  return d;
}
function poeMeioTempo(d) {
  for (const k in d.n) if (d.n[k]) CH[k] = Math.max(0, numero(CH[k]) + d.n[k]);
  for (const k in d.m) for (const i in d.m[k]) (CH[k] ||= {})[i] = Math.max(0, numero((CH[k] || {})[i]) + d.m[k][i]);
  if (d.saiu.size) CH.inv = (CH.inv || []).filter(i => !i || !d.saiu.has(chaveDe(i)));
  if (d.pecas.length && CH.pets) CH.pets.itens = [...(CH.pets.itens || []), ...d.pecas];
  if (d.xp > 0) P ? gainXp(d.xp) : (CH.xp += d.xp);
  CLOUD.dirty = true;
}
function cloudFix(f, foi) {
  if (!f.tudo && ('torre' in f || 'fest' in f)) {
    const c = ACCT.chars.find(q => q.id === f.id);
    if (c) for (const k of ['torre', 'fest']) if (f[k]) c[k] = f[k];
    return;
  }
  if (!CH || f.id !== CH.id) {
    const c = ACCT && ACCT.chars.find(q => q.id === f.id);
    if (c && f.tudo) {
      Object.assign(c, f.tudo);
      CLOUD.sent[c.id] = JSON.stringify(c);
    }
    return;
  }
  if (f.tudo) {
    const lp = CH.loc,
      tinha = new Set(
        [...Object.values(CH.eq || {}), ...(CH.inv || [])].filter(Boolean).map(i => i.uid + '|' + i.slot),
      ),
      fit = CH.fit,
      meio = foi ? meioTempo(foi, CH) : null;
    for (const k in CH) if (k[0] !== '_' && !(k in f.tudo)) delete CH[k];
    Object.assign(CH, f.tudo);
    CH.loc = lp;
    if (fit) CH.fit = fit;
    devolveRecentes(CLOUD.saiu || 0, tinha);
    CLOUD.sent[CH.id] = JSON.stringify(f.tudo);
    fixChar(CH);
    if (meio) poeMeioTempo(meio);
    if (
      RUN &&
      !(OL.dg && OL.dg.role === 'guest') &&
      RUN.floor > (CH.dung[RUN.d.id] || 1) &&
      !RUN.d.guilda &&
      !RUN.d.mina &&
      !RUN.d.torre &&
      P
    ) {
      RUN.floor = Math.max(1, CH.dung[RUN.d.id] || 1);
      RUN.kills = 0;
      loadFloor();
      uiMode();
    }
    if (CH.idle && RUN) CH.idle.floor = RUN.floor;
    calcStats(CH);
    if (P) {
      P.hp = Math.min(P.hp, STATS.mhp);
      refreshLook();
      uiSkills();
    }
    log('O servidor corrigiu valores que não eram possíveis neste personagem.', 'r');
    return;
  }
  for (const k of ['gold', 'lvl', 'xp']) if (typeof f[k] === 'number') CH[k] = f[k];
  calcStats(CH);
  log('O servidor corrigiu valores fora do normal neste personagem.', 'r');
}
function cloudStatus(s) {
  const el = document.getElementById('cloudS');
  if (!el) return;
  el.dataset.s = s;
  el.title = s === 'ok' ? 'Salvo no servidor' : s === 'off' ? 'Sem conexão. Tentando de novo…' : 'Não salvou';
}
/* ---------- cópia neste aparelho, para quando a internet falha ---------- */
const safeKey = u => 'aldor-safe-' + String(u || (ACCT && ACCT.user) || '').toLowerCase();
function safeStore() {
  if (!ACCT || !ACCT.online || CLOUD.stop === 'fora') return;
  try {
    const { b, any } = cloudPack();
    if (any) localStorage.setItem(safeKey(), JSON.stringify({ t: Date.now(), b }));
  } catch (e) {}
}
function safeClear() {
  try {
    localStorage.removeItem(safeKey());
  } catch (e) {}
}
/* no login: envia o que ficou preso neste aparelho e devolve a conta atualizada */
async function safeRecover(me) {
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem(safeKey(me.login)));
  } catch (e) {}
  if (!s || !s.b || !Array.isArray(s.b.chars)) return me;
  try {
    await api('save', { method: 'PUT', body: s.b });
    localStorage.removeItem(safeKey(me.login));
    return await api('me');
  } catch (e) {
    if (!e.status || e.status >= 500 || e.status === 429)
      try {
        localStorage.setItem(safeKey(me.login) + '-ant', JSON.stringify(s));
      } catch (q) {}
    return me;
  }
}
/* envio do login que não chegou: vira cópia de segurança no servidor (não troca o personagem atual) */
setInterval(async () => {
  if (!cloudOn() || SCREEN !== 'game') return;
  const k = safeKey() + '-ant';
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem(k));
  } catch (e) {}
  if (!s || !s.b) return;
  try {
    await api('save', {
      method: 'PUT',
      body: {
        sid: 'antigo' + (Date.now() % 1e6),
        chars: s.b.chars,
        revs: Object.fromEntries((s.b.chars || []).map(c => [c.id, -1])),
        del: [],
      },
    });
    localStorage.removeItem(k);
  } catch (e) {}
}, 60000);
let cloudV = 0;
setInterval(() => {
  if (document.hidden && ++cloudV % 2) return;
  if (cloudOn() && (CLOUD.dirty || CLOUD.del.length)) cloudFlush();
}, 30000); // minimizado: a cada 1 minuto
document.addEventListener('visibilitychange', () => {
  if (document.hidden && cloudOn()) {
    if (typeof saveAcct === 'function') saveAcct();
    safeStore();
    cloudFlush();
  }
});
addEventListener('pagehide', () => {
  if (cloudOn()) {
    if (CH) CH.lastSeen = RELOGIO.agora();
    safeStore();
    try {
      const { b, any } = cloudPack(),
        t = JSON.stringify(b);
      if (any && t.length < 60000)
        fetch('/api/save', {
          method: 'PUT',
          keepalive: true,
          headers: { 'x-aldor': '1', 'content-type': 'application/json' },
          body: t,
        });
    } catch (e) {}
  }
});
/* personagens antigos guardados neste navegador (antes do servidor) */
function localChars() {
  try {
    const s = loadStore();
    return Object.values(s.accounts || {}).flatMap(a => (a.chars || []).map(c => ({ ...c, _from: a.user })));
  } catch (e) {
    return [];
  }
}
/* ---------- recuperar personagem ---------- */
async function openRestore(uid, who) {
  let d;
  try {
    d = await api('backups' + (uid ? '?uid=' + uid : ''));
  } catch (e) {
    alertWin(e.message);
    return;
  }
  const dt = t =>
    new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const row = (n, l, sub, at) =>
    `<div class="row"><div><b>${esc(n || '?')}</b><small>nível ${fmt(l || 1)} · ${sub}</small></div><button class="sbtn" ${at}>Restaurar</button></div>`;
  const del = d.chars.filter(c => c.deleted),
    have = new Set(d.chars.map(c => c.id)),
    old = d.old.filter(c => {
      const n = d.chars.find(x => x.id === c.id);
      return !n || n.lvl < c.lvl || !have.has(c.id);
    });
  openWin(
    'Recuperar personagem' + (who ? ' · ' + esc(who) : ''),
    `<p class="mut">O servidor guarda uma cópia a cada 30 minutos de jogo. Ao restaurar, a versão atual também vira cópia, então dá para voltar atrás.</p>
    ${del.length ? '<h4>Apagados</h4>' + del.map(c => row(c.name, c.lvl, 'apagado em ' + dt(c.deleted), `data-rid="${esc(c.id)}"`)).join('') : ''}
    ${old.length ? '<h4>Do salvamento antigo</h4>' + old.map(c => row(c.name, c.lvl, dt(c.updated), `data-rold="${esc(c.id)}"`)).join('') : ''}
    <h4>Cópias de segurança</h4>${d.backups.length ? d.backups.map(b => row(b.name, b.lvl, dt(b.created) + ' · ' + esc(b.why || ''), `data-rb="${b.bid}"`)).join('') : '<p class="mut">Ainda não há cópias. A primeira é feita no próximo salvamento.</p>'}`,
    {
      after: b => {
        const go = async (x, body) => {
          if (x.dataset.sure !== '1') {
            x.dataset.sure = '1';
            x.textContent = 'Confirmar?';
            return;
          }
          x.disabled = true;
          try {
            const r = await api('restore', { method: 'POST', body: { ...body, uid } });
            if (uid) {
              x.textContent = 'Restaurado';
              admMsg(`${r.name} (nível ${fmt(r.lvl)}) restaurado.`);
              return;
            }
            acctFromCloud(await api('me'));
            uiCloseAll();
            bootChars();
            alertWin(`${esc(r.name)} voltou para a sua conta, no nível ${fmt(r.lvl)}.`);
          } catch (e) {
            x.disabled = false;
            x.textContent = 'Restaurar';
            alertWin(e.message);
          }
        };
        b.querySelectorAll('[data-rb]').forEach(x => (x.onclick = () => go(x, { bid: +x.dataset.rb })));
        b.querySelectorAll('[data-rid]').forEach(x => (x.onclick = () => go(x, { id: x.dataset.rid })));
        b.querySelectorAll('[data-rold]').forEach(x => (x.onclick = () => go(x, { id: x.dataset.rold, old: 1 })));
      },
    },
  );
}
/* ---------- aviso de versão nova ---------- */
const APPV = __VERSAO__;
function checkVersion(v) {
  if (!v || String(v) === APPV || document.getElementById('newV')) return;
  const d = document.createElement('button');
  d.id = 'newV';
  d.className = 'gbtn';
  d.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:900';
  d.textContent = 'Nova versão do jogo. Clique para atualizar';
  d.onclick = async () => {
    d.disabled = true;
    if (typeof saveAcct === 'function') saveAcct();
    await cloudFlush();
    location.reload();
  };
  document.body.appendChild(d);
}
/* a troca automática fica em js/ui/nova48.js */

export {
  cloudJa,
  cloudSave,
  APPV,
  CLOUD,
  api,
  localChars,
  acctFromCloud,
  safeRecover,
  cloudFlush,
  openRestore,
  cloudOn,
  cloudHalt,
  safeClear,
  checkVersion,
  safeStore,
  cloudPack,
};
export function $set_checkVersion(v) {
  return (checkVersion = v);
}
