import '../janelas/ranking.js'; // ordem de carga
import { $, esc, T, clamp } from '../../core/util.js';
import { RELOGIO } from '../../core/relogio.js';
import { livreNv, CH, ACCT, saveAcct } from '../../servicos/conta.js';
import {
  checkVersion,
  api,
  APPV,
  acctFromCloud,
  safeRecover,
  $set_checkVersion,
  CLOUD,
  safeStore,
  cloudPack,
  cloudFlush,
  cloudOn,
} from '../../servicos/nuvem.js';
import { DG_NV } from '../../dados/dungeons/niveis.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { RUN, MAP, P, now, $set_goal } from '../../core/estado.js';
import { spriteTop } from '../../motor/personagem/sprites.js';
import { pos } from '../../jogo/mundo/mapas.js';
import { startRun } from '../../jogo/mundo/viagem.js';
import { toggleMacro, MACRO } from '../../jogo/combate/macro.js';
import { ARN } from '../../jogo/combate/arena.js';
import { ZOOM, cv } from '../../motor/desenho/quadro.js';
import { SCREEN, log } from '../base.js';
import { $set_selChar } from '../entrada/personagens.js';
import { enterGame } from '../entrada/entrar.js';
import { admMsg } from '../../adm/base.js';
import { BUBBLES, $set_drawBubbles } from './chat.js';
import { onlineStart, onlineStop, OL } from '../../rede/online.js';
import { gOthers } from '../../rede/dungeon-grupo.js';
import { PT } from '../../rede/partidas.js';
import { balao } from '../../jogo/mundo/vida-na-cidade.js';
import { expEntra } from '../janelas/guilda.js';
/* =====================================================================
   v48 — barra de cima em fileiras, zoom do jogo, chat com e sem foco,
   balões empilhados e atualização automática.
   ===================================================================== */
/* ---------- barra de cima: uma fileira para o herói, uma para a luta, uma para o mundo ---------- */
(function () {
  const top = $('top'),
    G = [
      ['Herói', ['bag', 'wheel', 'skills', 'pets', 'visual', 'prof']],
      ['Combate', ['dung', 'arena', 'raide', 'macro', 'atk', 'seguir']],
      ['Mundo', ['quest', 'map', 'travel', 'party', 'guilda', 'ranks', 'friends', 'emote', 'gift']],
    ];
  const L = document.createElement('div');
  L.className = 'tfs';
  for (const [n, ks] of G) {
    const f = document.createElement('div');
    f.className = 'tf1';
    f.innerHTML = `<span class="tfn">${n}</span>`;
    for (const k of ks) {
      const b = top.querySelector(`[data-m=${k}]`);
      if (b) f.append(b);
    }
    L.append(f);
  }
  const lado = document.createElement('div');
  lado.className = 'tlado';
  for (const b of [...top.children]) lado.append(b);
  top.append(lado, L);
})();
/* ---------- zoom: roda do mouse, pinça e teclas. O zoom do navegador fica bloqueado para não bagunçar a tela ---------- */
function zoomPoe(v) {
  ZOOM.al = clamp(v, ZOOM.min, ZOOM.max);
  clearTimeout(ZOOM.t);
  ZOOM.t = setTimeout(() => {
    try {
      localStorage.setItem('aldor-zoom', ZOOM.al.toFixed(3));
    } catch (e) {}
  }, 400);
}
(function () {
  addEventListener(
    'wheel',
    e => {
      if (e.ctrlKey || e.metaKey) e.preventDefault();
      if (SCREEN !== 'game' || !MAP || e.target !== cv) return;
      e.preventDefault();
      zoomPoe(ZOOM.al * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * 0.0014));
    },
    { passive: false },
  );
  addEventListener(
    'keydown',
    e => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key;
      if (!['+', '-', '=', '0', '_'].includes(k)) return;
      e.preventDefault();
      if (SCREEN === 'game') zoomPoe(k === '0' ? 1 : ZOOM.al * (k === '-' || k === '_' ? 0.9 : 1.11));
    },
    true,
  );
  for (const t of ['gesturestart', 'gesturechange'])
    document.addEventListener(t, e => e.preventDefault(), { passive: false });
  document.addEventListener(
    'touchmove',
    e => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false },
  );
  const D = new Map();
  let d0 = 0,
    z0 = 1;
  const dist = () => {
    const [a, b] = [...D.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  addEventListener(
    'pointerdown',
    e => {
      if (e.pointerType !== 'touch' || e.target !== cv) return;
      D.set(e.pointerId, [e.clientX, e.clientY]);
      if (D.size === 2) {
        d0 = dist();
        z0 = ZOOM.al;
        if (P) {
          P.path = null;
          $set_goal(null);
          P.talk = null;
          P.house = null;
        }
      }
      if (D.size >= 2) e.stopPropagation();
    },
    true,
  );
  addEventListener(
    'pointermove',
    e => {
      if (!D.has(e.pointerId)) return;
      D.set(e.pointerId, [e.clientX, e.clientY]);
      if (D.size === 2 && d0 > 20) zoomPoe((z0 * dist()) / d0);
    },
    true,
  );
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => D.delete(e.pointerId), true);
})();
/* ---------- chat: sem foco só o texto aparece; com o mouse em cima (ou um toque) vira a caixa completa ---------- */
(function () {
  const c = $('chat');
  let t = 0;
  const poe = v => {
    clearTimeout(t);
    if (v) c.classList.add('foco');
    else
      t = setTimeout(() => {
        if (!c.matches(':hover') && !c.contains(document.activeElement)) {
          c.classList.remove('foco');
          const u = $('log');
          u.scrollTop = u.scrollHeight;
        }
      }, 350);
  };
  c.addEventListener('pointerenter', () => poe(1));
  c.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'touch') poe(0);
  });
  c.addEventListener('focusin', () => poe(1));
  c.addEventListener('focusout', () => poe(0));
  c.addEventListener('pointerdown', () => poe(1));
  addEventListener('pointerdown', e => {
    if (!c.contains(e.target)) {
      if (c.contains(document.activeElement)) document.activeElement.blur();
      poe(0);
    }
  });
})();
/* ---------- balões: a fala nova fica embaixo e empurra as antigas para cima ---------- */
$set_drawBubbles(function (c) {
  const alt = new Map();
  for (let i = BUBBLES.length - 1; i >= 0; i--) {
    const b = BUBBLES[i];
    if (now > b.until) {
      BUBBLES.splice(i, 1);
      continue;
    }
    let x, y;
    if (b.e) {
      const p = pos(b.e);
      x = p[0] + 16;
      y = p[1] + T - spriteTop(b.e) - 20 - (b.e.lift || 0);
    } else {
      x = b.x * T + 16;
      y = b.y * T - 46;
    }
    const k = b.e || b.from,
      up = alt.get(k) || 0,
      h = balao(
        c,
        x,
        y - up,
        b.t,
        Math.min(1, (b.until - now) / 400, (now - b.t0) / 150),
        11,
        150,
        b.e && ((b.e === P ? CH.look : b.e.look) || {}).bl,
      );
    alt.set(k, up + h + 7);
  }
});
/* ---------- ADM: hora, clima e atualização valem para o servidor ---------- */
async function mudaMundo(o) {
  if (!(window.ONLINE && ACCT && ACCT.online)) {
    const m = {};
    if ('hora' in o) m.off = o.hora - ((RELOGIO.agora() / 60000) % 24);
    if ('estacao' in o) m.es = o.estacao;
    if ('clima' in o) m.cl = o.clima ? { t: o.clima, ate: RELOGIO.agora() + 36e5 } : null;
    RELOGIO.acerta(m);
    admMsg('Pronto (só neste jogo local).');
    return;
  }
  try {
    await api('admin/mundo', { method: 'POST', body: o });
    admMsg('Mudou para todos os jogadores.');
  } catch (e) {
    admMsg(e.message, 'r');
  }
}
async function mandaAtualizar(nome) {
  if (!(window.ONLINE && ACCT && ACCT.online)) return admMsg('Isso só funciona no site, com jogadores online.', 'r');
  try {
    const r = await api('admin/mundo', { method: 'POST', body: { atualiza: String(nome || 'todos').trim() } });
    admMsg(
      r.n
        ? `${r.n} ${r.n === 1 ? 'jogador' : 'jogadores'} salvando e voltando com a versão nova.`
        : 'Ninguém com esse nome está online.',
      r.n ? 'p' : 'r',
    );
  } catch (e) {
    admMsg(e.message, 'r');
  }
}
/* =====================================================================
   ATUALIZAÇÃO AUTOMÁTICA
   1) o servidor avisa que há versão nova (ou o ADM pede)  2) salva e espera
   o servidor confirmar  3) recarrega  4) entra sozinho no mesmo herói, na
   mesma cidade, lugar e dungeon. Se algo falhar, a cópia deste aparelho é
   enviada no próximo login, como já acontecia.
   ===================================================================== */
const VOLTA_K = 'aldor-volta',
  ATU = { on: 0, t: 0, tent: 0 };
const voltaLe = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(VOLTA_K));
    return v && Date.now() - v.t < 180000 ? v : null;
  } catch (e) {
    return null;
  }
};
function atuTela(t, s) {
  let d = $('atuW');
  if (!d) {
    d = document.createElement('div');
    d.id = 'atuW';
    document.body.appendChild(d);
  }
  d.innerHTML = `<div><i></i><b>${esc(t)}</b><span>${esc(s)}</span></div>`;
}
const ocupado = () =>
  !!(
    (typeof OL !== 'undefined' && OL.pvp) ||
    (typeof PT !== 'undefined' && PT) ||
    (typeof ARN !== 'undefined' && ARN && !ARN.over)
  );
/* pede a atualização. força = o ADM mandou (não espera a luta acabar) */
function atualiza(forca, espera = 0) {
  if (ATU.on || !window.ONLINE) return;
  const ant = voltaLe();
  if (!forca && ant && ant.v === APPV && ant.n >= 3) return; // já recarregou 3 vezes e continua velho: tenta de novo mais tarde
  clearTimeout(ATU.t);
  if (!forca && ocupado()) {
    if (!ATU.av) {
      ATU.av = 1;
      log('Saiu uma atualização. O jogo atualiza sozinho assim que a sua luta terminar.', 'b');
    }
    ATU.t = setTimeout(() => atualiza(0), 4000);
    return;
  }
  if (espera > 0) {
    log('Saiu uma atualização. O jogo salva, atualiza e volta sozinho em alguns segundos.', 'b');
    ATU.t = setTimeout(() => atualiza(forca), espera);
    return;
  }
  ATU.on = 1;
  atuJa();
}
async function atuJa() {
  const jog = SCREEN === 'game' && CH && P,
    ant = voltaLe();
  atuTela('Atualizando Reinos de Aldor', jog ? 'Salvando o seu progresso…' : 'Buscando a versão nova…');
  try {
    if (jog) {
      const cid =
        MAP && MAP.kind === 'city' && !MAP.arena
          ? MAP.inside
            ? { at: MAP.inside.door, city: MAP.inside.city }
            : { at: [P.x, P.y], city: MAP.id }
          : { city: CH.city };
      const G = OL.dg && gOthers().length,
        run = RUN && !G ? { id: RUN.d.id, floor: RUN.floor, mode: RUN.mode } : null;
      sessionStorage.setItem(
        VOLTA_K,
        JSON.stringify({
          t: Date.now(),
          id: CH.id,
          user: ACCT.user,
          v: APPV,
          n: ant && ant.v === APPV ? (ant.n || 0) + 1 : 1,
          run,
          macro: MACRO.on ? 1 : 0,
          ...cid,
        }),
      );
      const idle = CH.idle;
      if (idle) CH.idle = null;
      saveAcct();
      if (idle) CH.idle = idle;
      safeStore(); // sem idle: o tempo da troca não vira ganho offline
      for (let i = 0; i < 4 && cloudOn(); i++) {
        await Promise.race([cloudFlush(), new Promise(r => setTimeout(r, 6000))]);
        if (!CLOUD.busy && !cloudPack().any) break;
        await new Promise(r => setTimeout(r, 900));
      }
      if (cloudPack().any) safeStore();
    }
  } catch (e) {
    try {
      safeStore();
    } catch (q) {}
  }
  CLOUD.stop = CLOUD.stop || true;
  if (typeof onlineStop === 'function') onlineStop();
  atuTela('Atualizando Reinos de Aldor', 'Voltando em instantes…');
  try {
    if ('serviceWorker' in navigator) {
      const r = await Promise.race([navigator.serviceWorker.getRegistration(), new Promise(q => setTimeout(q, 1500))]);
      if (r) await Promise.race([r.update(), new Promise(q => setTimeout(q, 2500))]);
    }
  } catch (e) {}
  location.reload();
}
/* o servidor está numa versão diferente da minha */
$set_checkVersion(function (v) {
  if (v && String(v) !== APPV) atualiza(0, 2500 + Math.random() * 6000);
});
/* na volta: entra sozinho na conta e no mesmo herói */
async function voltaEntra(me) {
  const v = voltaLe();
  if (!v || !me || v.user !== me.login) return false;
  atuTela('Voltando ao jogo', 'Carregando o seu herói…');
  try {
    me = await safeRecover(me);
    acctFromCloud(me);
    const c = ACCT.chars.find(q => q.id === v.id);
    if (!c) {
      $('atuW').remove();
      sessionStorage.removeItem(VOLTA_K);
      return false;
    }
    $set_selChar(ACCT.chars.indexOf(c));
    onlineStart();
    await Promise.race([enterGame(c, v), new Promise(r => setTimeout(r, 15000))]);
    if (v.run) {
      if (v.run.id === 'guilda') await expEntra();
      else {
        const d = DUNGEONS.find(q => q.id === v.run.id);
        if (d && DG_NV[d.id]) v.run.floor = Math.max(1, Math.min(v.run.floor, CH.dung[d.id] || 1));
        if (d && (!DG_NV[d.id] || CH.lvl >= d.nivel || livreNv())) await startRun(d, v.run.floor, v.run.mode);
      }
    }
    if (v.macro && !MACRO.on) toggleMacro();
    if (v.v !== APPV) {
      sessionStorage.removeItem(VOLTA_K);
      log('Jogo atualizado! Você voltou para o mesmo lugar.', 'y');
    } else log('Você voltou para o mesmo lugar.', 'b');
  } catch (e) {
    console.error(e);
    sessionStorage.removeItem(VOLTA_K);
    if (SCREEN !== 'game') {
      const d = $('atuW');
      if (d) d.remove();
      return false;
    }
  }
  const d = $('atuW');
  if (d) {
    d.classList.add('sai');
    setTimeout(() => d.remove(), 500);
  }
  return true;
}
if (voltaLe() && window.ONLINE) atuTela('Voltando ao jogo', 'Carregando o mundo…');
/* confere a versão de tempos em tempos e quando a aba volta a aparecer */
if (window.ONLINE) {
  let ult = Date.now();
  const ver = () => {
    if (document.hidden || Date.now() - ult < 60000) return;
    ult = Date.now();
    api('health')
      .then(r => {
        if (r.t) RELOGIO.acerta({ agora: r.t });
        checkVersion(r.v);
      })
      .catch(() => {});
  };
  setInterval(ver, 4 * 60e3);
  document.addEventListener('visibilitychange', ver);
}

export { voltaEntra, mudaMundo, mandaAtualizar, atualiza, voltaLe, VOLTA_K, atuTela };
