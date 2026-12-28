import '../../adm/painel-online.js'; // ordem de carga
import { $, esc, pl } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { api } from '../../servicos/nuvem.js';
import { now, P, MAP, RUN } from '../../core/estado.js';
import { toggleMacro } from '../../jogo/combate/macro.js';
import { partyReply, partyOn } from '../../jogo/heroi/grupo.js';
import { typing } from '../../motor/controles.js';
import { log, $set_log, SCREEN } from '../base.js';
import { alertWin } from '../entrada/personagens.js';
import { admMsg, $set_admMsg, isAdm, $set_admShow, admShow } from '../../adm/base.js';
import { runCmd, CMDS } from '../../adm/comandos.js';
import { OL } from '../../rede/online.js';
import { gInvite } from '../../rede/dungeon-grupo.js';
import { openGift, openFriends, doEmote, EMOTES, openPlayer, openDm } from '../../rede/social.js';
import { GL, openGuilda } from '../janelas/guilda.js';
$set_log(log$2);
$set_admMsg(admMsg$2);
/* =====================================================================
   CHAT — canais Local (só quem está perto, 14 quadros), Global (o
   servidor inteiro), Grupo (a sua party) e Sistema (avisos do jogo).
   Todo jogador pode falar. "/" só vira comando para o ADM (e para os
   atalhos /l /g /p /ajuda). Os comandos do ADM não aparecem no chat:
   o retorno deles sai num aviso pequeno, só para o ADM.
   Rede: sem servidor, as mensagens viajam entre as abas abertas deste
   navegador (BroadcastChannel). Com servidor, defina NET_URL (WebSocket)
   e o mesmo código passa a falar com todos os jogadores.
   ===================================================================== */
const CHAT = { tab: 'tudo', ch: 'local', msgs: [], max: 120, lastSend: 0, unread: {} };
const CHAT_CH = {
  local: ['Local', '#f1ead8'],
  global: ['Global', '#ffcf6e'],
  grupo: ['Grupo', '#7fd3ff'],
  guilda: ['Guilda', '#5fe07a'],
  sys: ['Sistema', null],
};
const LOCAL_R = 14;
const NET_URL = (() => {
  try {
    return localStorage.getItem('aldor-server') || '';
  } catch (e) {
    return '';
  }
})();
const NET = { bc: null, ws: null, id: Math.random().toString(36).slice(2, 10) };
function netInit() {
  if (window.ONLINE) return; // no servidor o chat vai pelo WebSocket (online.js)
  try {
    NET.bc = new BroadcastChannel('aldor-net');
    NET.bc.onmessage = e => netRecv(e.data);
  } catch (e) {}
  if (NET_URL)
    try {
      NET.ws = new WebSocket(NET_URL);
      NET.ws.onmessage = e => {
        try {
          netRecv(JSON.parse(e.data));
        } catch (er) {}
      };
    } catch (e) {}
}
function netSend(o) {
  o.sid = NET.id;
  try {
    NET.bc && NET.bc.postMessage(o);
  } catch (e) {}
  try {
    NET.ws && NET.ws.readyState === 1 && NET.ws.send(JSON.stringify(o));
  } catch (e) {}
}
function netRecv(o) {
  if (!o || o.sid === NET.id || o.k !== 'chat' || !CH) return;
  if (o.ch === 'local') {
    if (!MAP || o.map !== mapKey() || Math.max(Math.abs(o.x - P.x), Math.abs(o.y - P.y)) > LOCAL_R) return;
    showBubble(o.from, o.t, o.x, o.y);
  }
  if (o.ch === 'grupo' && !(CH.party && CH.party.net && CH.party.net === o.party)) return;
  chatPush({ ch: o.ch, from: o.from, t: o.t });
}
function mapKey() {
  return MAP
    ? MAP.kind === 'dungeon' && RUN
      ? 'd:' + RUN.d.id + ':' + RUN.floor
      : MAP.inside
        ? 'i:' + (MAP.inside.owner || '') + MAP.inside.door
        : 'c:' + (MAP.id || CH.city)
    : '';
}
/* ---------- montar a caixa ---------- */
(function () {
  const box = $('chat');
  box.innerHTML = `<div class="chtabs">${[
    ['tudo', 'Tudo'],
    ['local', 'Local'],
    ['global', 'Global'],
    ['grupo', 'Grupo'],
    ['sys', 'Sistema'],
  ]
    .map(([k, n]) => `<button data-ct="${k}" aria-pressed="${k === 'tudo'}">${n}<i></i></button>`)
    .join(
      '',
    )}${window.ONLINE ? '<i id="olDot" data-on="0" title="Online"></i>' : ''}<button class="chmin" id="chMin" title="Esconder/mostrar">–</button></div>
    <ul id="log" aria-live="polite"></ul>
    <form id="chF" autocomplete="off"><select id="chC" aria-label="Canal">${['local', 'global', 'grupo', 'guilda'].map(k => `<option value="${k}">${CHAT_CH[k][0]}</option>`).join('')}</select><input id="chI" maxlength="160" placeholder="Enter para falar…" aria-label="Mensagem"><button aria-label="Enviar">➤</button></form>`;
  box.querySelectorAll('[data-ct]').forEach(
    b =>
      (b.onclick = () => {
        CHAT.tab = b.dataset.ct;
        CHAT.unread[CHAT.tab] = 0;
        if (['local', 'global', 'grupo'].includes(CHAT.tab)) {
          CHAT.ch = CHAT.tab;
          $('chC').value = CHAT.ch;
        }
        chatRender();
      }),
  );
  $('chMin').onclick = () => box.classList.toggle('min');
  $('chC').onchange = e => (CHAT.ch = e.target.value);
  $('chF').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('chI').value.trim();
    $('chI').value = '';
    $('chI').blur();
    if (v) chatSubmit(v);
  });
  $('chI').addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      $('chI').value = '';
      $('chI').blur();
    }
    e.stopPropagation();
  });
  $('chI').addEventListener('keyup', e => e.stopPropagation());
  addEventListener(
    'keydown',
    e => {
      if (
        SCREEN === 'game' &&
        e.key === 'Enter' &&
        document.activeElement !== $('chI') &&
        !typing(e) &&
        $('win').hidden
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        $('chat').classList.remove('min');
        $('chI').focus();
      }
    },
    true,
  );
  $('log').addEventListener('click', e => {
    const w = e.target.closest('[data-pid]'),
      r = e.target.closest('[data-dm]');
    if (r) openDm({ id: +r.dataset.dm, name: r.dataset.nm });
    else if (w) {
      const id = +w.dataset.pid,
        q = OL.rp.get(id) || OL.party.find(x => x.id === id) || {};
      openPlayer({ id, name: q.name || w.textContent.replace(/:$/, ''), lvl: q.lvl, cls: q.cls });
    }
  });
  netInit();
})();
/* o log antigo do jogo passa a ir para o canal Sistema */
function log$2(t, c = 'g', col) {
  chatPush({ ch: 'sys', t, c, col });
}
function chatPush(m) {
  m.ts = Date.now();
  CHAT.msgs.push(m);
  if (CHAT.msgs.length > CHAT.max) CHAT.msgs.shift();
  if (CHAT.tab !== 'tudo' && CHAT.tab !== m.ch && m.ch !== 'sys') CHAT.unread[m.ch] = (CHAT.unread[m.ch] || 0) + 1;
  chatRender();
}
let chatRT = 0;
function chatRender() {
  if (chatRT) return;
  chatRT = requestAnimationFrame(() => {
    chatRT = 0;
    const ul = $('log');
    if (!ul) return;
    const L = CHAT.msgs
      .filter(m => (CHAT.tab === 'tudo' ? true : m.ch === CHAT.tab))
      .slice(CHAT.tab === 'tudo' ? -12 : -40);
    ul.innerHTML = L.map(m =>
      m.ch === 'sys'
        ? `<li class="${m.c || 'g'}"${m.col ? ` style="color:${m.col}"` : ''}>${esc(m.t)}${m.id ? ` <button class="rep" data-dm="${m.id}" data-nm="${esc(m.from)}">Responder</button>` : ''}</li>`
        : `<li class="cm ${m.ch}"><b class="chn" style="color:${CHAT_CH[m.ch][1]}">[${CHAT_CH[m.ch][0]}]</b> <b class="who"${m.id ? ` data-pid="${m.id}"` : ''}>${esc(m.from)}:</b> ${esc(m.t)}</li>`,
    ).join('');
    ul.scrollTop = ul.scrollHeight;
    document.querySelectorAll('#chat [data-ct]').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.ct === CHAT.tab);
      const n = CHAT.unread[b.dataset.ct] || 0;
      b.querySelector('i').textContent = n ? (n > 9 ? '9+' : n) : '';
    });
  });
}
/* o servidor barrou uma ofensa: a mensagem some daqui também e o jogador fica sem falar */
const mudoFalta = () => {
  const m = Math.ceil(((CHAT.mudo || 0) - Date.now()) / 60e3);
  return m > 1 ? m + ' minutos' : 'menos de 1 minuto';
};
function chatMudo(m) {
  CHAT.mudo = m.ate || 0;
  if (!m.ate) {
    log('Você já pode falar no chat de novo.', 'b');
    return;
  }
  if (!m.adm) {
    const i = CHAT.msgs.findLastIndex(q => q.ch !== 'sys' && q.eu);
    if (i >= 0 && Date.now() - CHAT.msgs[i].ts < 8000) CHAT.msgs.splice(i, 1);
    for (let k = BUBBLES.length - 1; k >= 0; k--) if (BUBBLES[k].e === P) BUBBLES.splice(k, 1);
  }
  if (m.falou) log(`Você está sem falar no chat. Tempo que falta: ${mudoFalta()}.`, 'r');
  else {
    log(`Você ficou sem falar por ${mudoFalta()}. Motivo: ${m.why || 'regras do chat'}.`, 'r');
    alertWin(
      `<b>Você ficou sem falar no chat por ${mudoFalta()}.</b><br>Motivo: ${esc(m.why || 'regras do chat')}.<br><span class="mut">Racismo, homofobia e xingamentos não são aceitos em Aldor.</span>`,
    );
  }
}
/* ---------- enviar ---------- */
function chatSubmit(v) {
  if (v.startsWith('/')) {
    const [w, ...rest] = v.slice(1).split(' '),
      cmd = w.toLowerCase(),
      txt = rest.join(' ').trim();
    if (['l', 'local', 's'].includes(cmd)) return txt && chatSend('local', txt);
    if (['g', 'global'].includes(cmd)) return txt && chatSend('global', txt);
    if (['gu', 'guilda'].includes(cmd)) return txt ? chatSend('guilda', txt) : openGuilda();
    if (['p', 'grupo', 'party'].includes(cmd)) {
      if (!txt && cmd === 'grupo' && typeof gInvite === 'function') return gInvite();
      return txt && chatSend('grupo', txt);
    }
    {
      const k = cmd.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (EMOTES.some(q => q[0] === k)) return doEmote(k);
      if (k === 'macro') return toggleMacro();
      if (k === 'amigos') return openFriends();
      if (k === 'codigo' || k === 'presente') return openGift();
    }
    if (['ajuda', 'help', '?'].includes(cmd) && !isAdm())
      return log(
        'Chat: /l mensagem (perto de você) · /g mensagem (todos) · /p mensagem (seu grupo) · /gu mensagem (sua guilda) · /grupo (entrar na dungeon do grupo) · /dancar /sentar /acenar /rir · /amigos · /codigo · /macro. Enter abre o chat, Esc fecha.',
        'b',
      );
    if (
      isAdm() &&
      window.ONLINE &&
      [
        'banir',
        'ban',
        'desbanir',
        'unban',
        'expulsar',
        'kick',
        'online',
        'quem',
        'mutar',
        'mute',
        'desmutar',
        'unmute',
      ].includes(cmd)
    ) {
      modCmd(cmd, rest);
      return;
    }
    if (
      isAdm() &&
      typeof CMDS !== 'undefined' &&
      CMDS.some(c => c.id === cmd.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    ) {
      runCmd(v);
      return;
    }
    if (isAdm()) {
      admMsg(`Comando "/${cmd}" não existe. Abra o painel (F10) e veja a aba Comandos.`, 'r');
      return;
    }
    log(`"/${cmd}" não é um comando. Para falar, escreva sem a barra. /ajuda mostra os atalhos.`, 'r');
    return;
  }
  chatSend(CHAT.ch, v);
}
/* comandos de moderação do ADM (só no servidor online; o servidor confere se é ADM) */
async function modCmd(cmd, rest) {
  const act = {
      banir: 'ban',
      ban: 'ban',
      desbanir: 'unban',
      unban: 'unban',
      expulsar: 'kick',
      kick: 'kick',
      online: 'list',
      quem: 'list',
      mutar: 'mute',
      mute: 'mute',
      desmutar: 'unmute',
      unmute: 'unmute',
    }[cmd],
    q = rest.join(' ').trim(),
    name = q,
    why = '';
  if (act !== 'list' && !name) {
    admMsg(`Use: /${cmd} nome${act === 'unban' ? '' : ' motivo (opcional)'}`, 'r');
    return;
  }
  try {
    const r = await api('admin/mod', { method: 'POST', body: { act, name: q.slice(0, 24), q, why } });
    if (act === 'list') {
      admMsg(
        `Online agora (${r.length}): ` +
          (r
            .map(a => `${a.name || '(escolhendo personagem)'} nv ${a.lvl || '?'}${a.mudo ? ' (sem falar)' : ''}`)
            .join(' · ') || 'ninguém'),
        'b',
      );
      return;
    }
    admMsg(
      {
        ban: `${r.login} foi banido${r.online ? ' e desconectado' : ''}.`,
        unban: `${r.login} foi desbanido e já pode entrar.`,
        kick: r.online ? `${r.login} foi expulso.` : `${r.login} não está online.`,
        mute: `${r.login} ficou sem falar por ${pl(r.min, 'minuto', 'minutos')}.`,
        unmute: `${r.login} já pode falar de novo.`,
      }[act],
    );
  } catch (e) {
    admMsg(e.message, 'r');
  }
}
function chatSend(ch, t) {
  if (!CH || !P) return;
  if (window.ONLINE && (CHAT.mudo || 0) > Date.now())
    return log(`Você está sem falar no chat. Tempo que falta: ${mudoFalta()}.`, 'r');
  if (Date.now() - CHAT.lastSend < 700) {
    log('Calma! Espere um instante para mandar outra mensagem.', 'w');
    if (!$('chI').value) $('chI').value = t; // o que foi escrito volta para o campo
    return;
  }
  CHAT.lastSend = Date.now();
  t = t.slice(0, 160);
  if (ch === 'grupo' && !partyOn() && !(typeof OL !== 'undefined' && OL.party.length)) {
    log('Você não está num grupo. Abra o botão Grupo para montar um.', 'w');
    return;
  }
  if (ch === 'guilda' && !GL.min) {
    log('Você não está numa guilda. Abra o botão Guilda.', 'w');
    return;
  }
  const o = { k: 'chat', ch, from: CH.name, t, map: mapKey(), x: P.x, y: P.y, party: CH.party && CH.party.net };
  chatPush({ ch, from: CH.name, t, eu: 1 });
  if (ch === 'local') showBubble(CH.name, t, P.x, P.y, P);
  netSend(o);
  if (ch === 'grupo' && typeof partyReply === 'function') partyReply(t);
}
/* balão de fala em cima da cabeça */
const BUBBLES = [];
function showBubble(from, t, x, y, ent2) {
  const e = ent2 || (from === CH.name ? P : null);
  BUBBLES.push({
    e,
    from,
    t: t.length > 60 ? t.slice(0, 58) + '…' : t,
    x,
    y,
    t0: now,
    until: now + 4500 + t.length * 40,
  });
  while (BUBBLES.length > 8) BUBBLES.shift();
}
let drawBubbles = function () {}; // desenho em js/ui/nova48.js
/* ---------- avisos do ADM fora do chat ---------- */
function admMsg$2(t, c = 'p') {
  let el = $('admToast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'admToast';
    $('hud').appendChild(el);
  }
  const d = document.createElement('div');
  d.className = 'at ' + c;
  d.textContent = '👑 ' + t;
  el.appendChild(d);
  setTimeout(() => d.classList.add('out'), 3200);
  setTimeout(() => d.remove(), 3800);
  while (el.children.length > 4) el.firstChild.remove();
}
/* o campo vermelho antigo de comando some: o chat faz as duas coisas */
const admShow0 = typeof admShow === 'function' ? admShow : null;
if (admShow0)
  $set_admShow(function () {
    admShow0();
    const f = $('admCmd');
    if (f) f.hidden = true;
    const i = $('chI');
    if (i)
      i.placeholder = isAdm()
        ? 'Enter: falar · /comando do ADM'
        : document.body.classList.contains('cel')
          ? 'Escreva aqui…'
          : 'Enter para falar… (/ajuda)';
  });

export { netSend, chatPush, drawBubbles, NET, chatMudo, showBubble, CHAT, chatRender, BUBBLES };
export function $set_netSend(v) {
  return (netSend = v);
}
export function $set_drawBubbles(v) {
  return (drawBubbles = v);
}
