import '../interface/entrada/criacao.js'; // ordem de carga
import { pick, fmt } from '../core/util.js';
import { RELOGIO } from '../core/relogio.js';
import { calcStats, $set_agoraDe } from '../regras/atributos.js';
import { CH, saveAcct, ACCT } from './conta.js';
import { api, cloudFlush, CLOUD, cloudOn } from './nuvem.js';
import { P, RUN } from '../core/estado.js';
import { sfx } from '../motor/audio.js';
import { randCos, randLook, AR_NAMES } from '../jogo/combate/arena.js';
import { partySpawn, partyData, PARTY_MAX, partySize, hireCost } from '../jogo/heroi/grupo.js';
import { SCREEN, log } from '../interface/base.js';
import { offlineGains } from '../interface/entrada/entrar.js';
import { chatPush } from '../interface/hud/chat.js';
import { GL } from '../interface/janelas/guilda.js';
import { FARM } from '../interface/hud/farm-fechado.js';
/* =====================================================================
   PROGRESSO CONTADO PELO SERVIDOR (v53)
   · Tempo fora: o servidor anota a hora de cada salvamento e a experiência
     que o herói faz por segundo no Idle. Na volta, ele diz quanto tempo
     passou e quanto pagar: 40% do ritmo normal, até 12 horas, uma vez só.
     Mudar a hora do computador não muda nada.
   · Contratos: o aventureiro fica 2 horas. O fim é gravado no servidor e
     quem já venceu é retirado do salvamento.
   No jogo local (sem servidor) as mesmas regras rodam com o relógio do aparelho.
   ===================================================================== */
$set_agoraDe(() => RELOGIO.agora());
const OFF_PCT = 0.4,
  OFF_MAX = 12 * 3600e3,
  CONTRATO_MS = 2 * 3600e3;
const xpTotal = (L, x = 0) => (60 / 2.65) * Math.pow(Math.max(1, L), 2.65) + 40 * L + (+x || 0);
/* ritmo medido no Idle (só para o jogo local e para mostrar na tela; no site vale o do servidor) */
const RIT = { t: 0, x: 0, k: 0 };
setInterval(() => {
  if (!CH || !RUN || RUN.mode !== 'idle') {
    RIT.t = 0;
    return;
  }
  const t = Date.now();
  if (RIT.t && t - RIT.t < 200000) {
    const s = (t - RIT.t) / 1000,
      r = CH.ritmo && CH.ritmo.id === RUN.d.id ? CH.ritmo : (CH.ritmo = { id: RUN.d.id, x: 0, k: 0, n: 0 }),
      w = Math.max(0.1, 1 / ++r.n);
    r.x += (Math.max(0, RUN.xp - RIT.x) / s - r.x) * w;
    r.k += (Math.max(0, RUN.killsTotal - RIT.k) / s - r.k) * w;
  }
  RIT.t = t;
  RIT.x = RUN.xp;
  RIT.k = RUN.killsTotal;
}, 30000);
/* pede ao servidor o tempo fora e os contratos. Devolve { el, xps, kps } */
async function progEntra(c, desde) {
  if (window.ONLINE && ACCT && ACCT.online) {
    try {
      const r = await api('entrar', { method: 'POST', body: { id: c.id } });
      contratosPoe(c, r.ct || []);
      GL.min = r.guild || null;
      GL.d = null;
      if (r.fz != null) {
        FARM.v = r.fz;
        FARM.t = r.agora;
      }
      return r;
    } catch (e) {
      return { el: 0 };
    } // sem resposta: o tempo continua anotado e é pago na próxima entrada
  }
  const t = RELOGIO.agora(),
    r = c.ritmo && c.idle && c.ritmo.id === c.idle.id ? c.ritmo : null;
  for (const m of (c.party && c.party.members) || []) if (!m.ate) m.ate = t + CONTRATO_MS;
  contratosVe(c);
  const ini = desde || c.lastSeen || t,
    z = c.fz && +c.fz.t ? c.fz : { v: OFF_MAX, t: ini },
    tem = Math.min(OFF_MAX, Math.max(0, z.v + Math.max(0, ini - z.t))),
    foi = Math.max(0, t - ini),
    el = c.idle ? Math.min(tem, foi) : Math.min(OFF_MAX, foi);
  c.fz =
    c.idle && el >= 60e3 ? { v: Math.min(OFF_MAX, tem + foi - 2 * el), t } : { v: Math.min(OFF_MAX, tem + foi), t };
  FARM.v = c.fz.v;
  FARM.t = t;
  return { el, foi, xps: r ? r.x : 0, kps: r ? r.k : 0 };
}
/* o aparelho congelou com o jogo aberto: paga esse tempo como offline */
async function progParado() {
  if (!CH || !RUN || RUN.mode !== 'idle' || !CH.idle || PRG.on) return;
  PRG.on = 1;
  const c = CH,
    ant = c.lastSeen;
  const go = (async () => {
    const r = await progEntra(c, ant),
      o = CH === c && offlineGains(r);
    if (o) {
      calcStats(CH);
      log(
        `O aparelho pausou o jogo por ${durTxt(o.el)}. O servidor pagou ${fmt(o.xp)} xp e ${fmt(o.gold)} ouro desse tempo (40%).`,
        'y',
      );
    }
  })();
  if (cloudOn()) {
    const p = go.catch(() => {});
    CLOUD.busy = p;
    await p;
    CLOUD.busy = false;
  } else await go;
  PRG.on = 0;
}
const PRG = { on: 0 };
const durTxt = ms => {
  const m = Math.max(1, Math.round(ms / 60000)),
    h = Math.floor(m / 60);
  return h ? `${h} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${m} min`;
};
/* ---------- contratos ---------- */
function contratosPoe(c, ct) {
  const p = c.party || (c.party = { members: [], heroic: false, net: 'g' + Math.random().toString(36).slice(2, 9) }),
    M = new Map((p.members || []).map(m => [m.name, m]));
  p.members = ct.map(k => {
    const m = M.get(k.n) || { name: k.n, cls: k.c, look: randLook(k.c), cos: randCos() };
    m.cls = k.c;
    m.ate = k.u;
    return m;
  });
  if (!p.members.length) p.heroic = false;
}
function contratosVe(c = CH) {
  const p = c && c.party;
  if (!p || !p.members || !p.members.length) return;
  const t = RELOGIO.agora(),
    F = p.members.filter(m => !(m.ate > t));
  if (!F.length) return;
  p.members = p.members.filter(m => m.ate > t);
  if (!p.members.length) p.heroic = false;
  if (c === CH && P) {
    for (const m of F) log(`O contrato de ${m.name} terminou. Contrate de novo no Grupo.`, 'w');
    partySpawn();
    saveAcct();
  }
}
/* número do lançamento no servidor: avisa que este gasto já saiu do ouro daqui */
function gastoNo(n) {
  if (n > 0) {
    CH.casino = CH.casino || { ganho: 0, perdido: 0, jogos: 0 };
    CH.casino.sn = Math.max(+CH.casino.sn || 0, n);
  }
}
async function contrata(cls) {
  const D = partyData(),
    custo = hireCost();
  if (CH.gold < custo || partySize() >= PARTY_MAX || PRG.ct) return false;
  PRG.ct = 1;
  const dono = CH;
  try {
    const us = new Set(D.members.map(m => m.name).concat(CH.name)),
      name = pick(AR_NAMES.filter(q => !us.has(q))) || 'Aventureiro';
    let ate = RELOGIO.agora() + CONTRATO_MS;
    if (window.ONLINE && ACCT.online) {
      saveAcct();
      await cloudFlush();
      const r = await api('contrato', { method: 'POST', body: { id: CH.id, cls, name } });
      if (CH !== dono) return false;
      ate = r.ate;
      gastoNo(r.cn);
    }
    CH.gold -= custo;
    D.members.push({ name, cls, look: randLook(cls), cos: randCos(), ate });
    sfx('coins');
    log(`${name} entrou no seu grupo por 2 horas!`, 'b');
    chatPush({
      ch: 'grupo',
      from: name,
      t: pick(['Oi, chefe! Bora farmar?', 'Pronto pra aventura!', 'Me chama que eu vou.']),
    });
    partySpawn();
    saveAcct();
    return true;
  } catch (e) {
    log(e.message || 'O servidor não respondeu. Tente de novo.', 'r');
    return false;
  } finally {
    PRG.ct = 0;
  }
}
function dispensa(i) {
  const D = partyData(),
    m = D.members.splice(i, 1)[0];
  if (!m) return;
  log(`${m.name} saiu do grupo.`, 'w');
  if (!D.members.length) D.heroic = false;
  if (window.ONLINE && ACCT.online)
    api('contrato', { method: 'POST', body: { id: CH.id, fora: m.name } }).catch(() => {});
  partySpawn();
  saveAcct();
}
setInterval(() => {
  if (CH && SCREEN === 'game') {
    contratosVe();
    document.querySelectorAll('[data-ate]').forEach(e => {
      e.textContent = 'faltam ' + durTxt(Math.max(0, +e.dataset.ate - RELOGIO.agora()));
    });
  }
}, 5000);

export { progParado, durTxt, OFF_MAX, OFF_PCT, progEntra, dispensa, contrata, gastoNo };
