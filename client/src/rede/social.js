import './dungeon-grupo.js'; // ordem de carga
import { encomenda } from './livro.js';
import { SEGUE, segue } from '../jogo/heroi/seguir.js';
import { $, cheb, fmt, esc, T, pl } from '../core/util.js';
import { RELOGIO } from '../core/relogio.js';
import { STATS, chefeRef, calcStats } from '../regras/atributos.js';
import { genItem } from '../regras/itens.js';
import { CH, saveAcct } from '../servicos/conta.js';
import { api, cloudFlush, cloudSave } from '../servicos/nuvem.js';
import { CLASSES } from '../dados/classes/base.js';
import { MONSTERS } from '../dados/monstros.js';
import { RARITIES, MATS, matNome } from '../dados/itens.js';
import { dgNova, rarAte } from '../dados/dungeons/niveis.js';
import { DUNGEONS, dgCaverna } from '../dados/dungeons/dungeons.js';
import { RUN, MONS, now, P, MAP, $set_MONS, TX, CORPSES, $set_goal } from '../core/estado.js';
import { sfx } from '../motor/audio.js';
import { ensureSprites } from '../motor/carregador.js';
import { LROW } from '../motor/personagem/sprites.js';
import { rnd, ecen, shake, efeet, FXP } from '../motor/efeitos/particulas.js';
import { PECA } from '../motor/magias/receitas.js';
import { getCity, cityOverrides, CITY_LS } from '../jogo/mundo/cidades.js';
import { ent, isBlk, pos } from '../jogo/mundo/mapas.js';
import { AUTO_MAPS } from '../jogo/dungeon/andares.js';
import { enterCity, $set_enterCity } from '../jogo/mundo/viagem.js';
import { monSprite, findFree } from '../jogo/combate/monstros.js';
import { $set_dmgMon, chefeDez, dmgMon } from '../jogo/combate/dano.js';
import { giveGem } from '../jogo/heroi/saque.js';
import { toggleAtk } from '../jogo/heroi/movimento.js';
import { MACRO, openMacro } from '../jogo/combate/macro.js';
import { spawnDummies } from '../jogo/combate/fantoches.js';
import { cosmOf, cosItem } from '../jogo/heroi/cosmeticos.js';
import { ARN } from '../jogo/combate/arena.js';
import { farmSpawn } from '../jogo/profissoes/animais.js';
import { keyOf, keyLabel } from '../motor/controles.js';
import { ic, log, banner, uiCloseAll, openWin, WINSTACK, janelaFica } from '../interface/base.js';
import { alertWin } from '../interface/entrada/personagens.js';
import { admMsg, MON_ORIG, ADM_LS, DUN_ORIG } from '../adm/base.js';
import { ceReload, CE } from '../adm/editores/cidade.js';
import { chatPush } from '../interface/hud/chat.js';
import { olSend, OL, pvpPede, pvpModo } from './online.js';
import { inspect } from './inspecionar.js';
import { PT } from './partidas.js';
import { poseDe } from '../interface/janelas/estilo.js';
import { larg } from '../motor/desenho/carimbos.js';
/* =====================================================================
   VIDA ONLINE — amigos, mensagens, duelo na cidade, emotes, denúncia,
   códigos de presente, eventos do ADM, chefe da cidade e mudanças do
   mundo feitas pelo ADM, que chegam na hora para todos.
   ===================================================================== */
/* quem foi silenciado continua assim depois de recarregar a página */
function mudosLe() {
  try {
    const L = JSON.parse(localStorage.getItem('aldor-mudos') || '[]');
    return Array.isArray(L) ? L.slice(-200) : [];
  } catch (e) {
    return [];
  }
}
const SOC = { ev: null, dm: {}, mute: new Set(mudosLe()), wbAcc: 0, asks: 0, boss: null };
const needNet = () => {
  if (OL.ws && OL.ws.readyState === 1) return true;
  alertWin(
    window.ONLINE
      ? 'Sem conexão com o servidor agora. Tente de novo em alguns segundos.'
      : 'Isso funciona no jogo publicado no servidor.',
  );
  return false;
};
const evMul = k => (SOC.ev && SOC.ev.until > RELOGIO.agora() ? SOC.ev[k] || 1 : 1);
/* ---------- menu do jogador (clicar nele ou no nome no chat) ---------- */
function duelEscolhe(p) {
  const eq = !!CH.set.duelEq;
  openWin(
    'Desafiar para duelo',
    `<p>Como você quer lutar contra <b>${esc(p.name)}</b>?</p>${pvpModo(eq)}<p class="mut">O outro jogador vê o modo antes de aceitar. Vale só a honra.</p><div class="acts"><button class="gbtn" id="duGo">Enviar desafio</button><button class="sbtn" data-x>Cancelar</button></div>`,
    {
      ico: 'crossed-sabres',
      after: b => {
        b.querySelectorAll('[data-eq]').forEach(
          x =>
            (x.onclick = () => {
              CH.set.duelEq = x.dataset.eq === '1';
              saveAcct();
              duelEscolhe(p);
            }),
        );
        b.querySelector('#duGo').onclick = () => {
          uiCloseAll();
          pvpPede({ t: 'dinv', id: p.id, eq });
        };
      },
    },
  );
}
function openPlayer(p) {
  // p = { id, name, lvl, cls }
  const inP = OL.party.some(x => x.id === p.id),
    near = OL.rp.has(p.id),
    C = CLASSES[p.cls];
  openWin(
    esc(p.name),
    `<p class="mut">${C ? C.nome : 'Aventureiro'}${p.lvl ? ' · nível ' + fmt(p.lvl) : ''}</p><div class="pmenu">
    <button class="sbtn" data-pm="insp">${ic('beast-eye')}Inspecionar</button><button class="sbtn" data-pm="dm">${ic('scroll-unfurled')}Mensagem</button><button class="sbtn" data-pm="party" ${inP ? 'disabled' : ''}>${ic('triple-yin')}${inP ? 'Já está no grupo' : 'Chamar para o grupo'}</button>
    <button class="sbtn" data-pm="friend">${ic('coracao')}${ic('heart-plus')}Adicionar amigo</button><button class="sbtn" data-pm="duel" ${near && MAP && MAP.kind === 'city' ? '' : 'disabled title="Vocês precisam estar na mesma cidade"'}>${ic('crossed-sabres')}Desafiar para duelo</button>
    <button class="sbtn" data-pm="seg" ${near ? '' : 'disabled title="Vocês precisam estar no mesmo lugar"'}>${ic('boots')}${SEGUE.id === p.id ? 'Parar de seguir' : 'Seguir'}</button><button class="sbtn" data-pm="mute">${ic('shield')}${SOC.mute.has(p.name) ? 'Ouvir de novo' : 'Silenciar'}</button><button class="sbtn" data-pm="rep">${ic('shouting')}Denunciar</button></div>`.replace(
      ic('coracao'),
      '',
    ),
    {
      after: b =>
        b.querySelectorAll('[data-pm]').forEach(
          x =>
            (x.onclick = () => {
              const k = x.dataset.pm;
              if (k === 'mute') {
                SOC.mute.has(p.name) ? SOC.mute.delete(p.name) : SOC.mute.add(p.name);
                try {
                  localStorage.setItem('aldor-mudos', JSON.stringify([...SOC.mute].slice(-200)));
                } catch (e) {}
                log(`${p.name} ${SOC.mute.has(p.name) ? 'silenciado' : 'pode falar de novo'}.`, 'w');
                uiCloseAll();
                return;
              }
              if (k === 'seg') {
                uiCloseAll();
                segue(SEGUE.id === p.id ? null : p);
                return;
              }
              if (!needNet()) return;
              if (k === 'insp') return inspect(p);
              uiCloseAll();
              if (k === 'dm') openDm(p);
              if (k === 'party') olSend({ t: 'pinv', id: p.id });
              if (k === 'friend') addFriend({ id: p.id });
              if (k === 'rep') openReport(p);
              if (k === 'duel') {
                if (OL.pvp || RUN || MAP.inside) return log('Você não pode duelar agora.', 'r');
                duelEscolhe(p);
                return;
              }
            }),
        ),
    },
  );
}
function olClickAt(tx, ty, wx, wy) {
  if (wx == null) return false;
  let best = null,
    bd = 1e9;
  for (const e of OL.rp.values()) {
    const [x, y] = pos(e),
      dx = Math.abs(wx - x - 16),
      dy = y + T - wy;
    if (dx < 17 && dy > -6 && dy < 62 + (e.lift || 0) && dx < bd) {
      best = e;
      bd = dx;
    }
  }
  if (!best || (OL.pvp && OL.pvp.duel)) return false;
  openPlayer({ id: best.rid, name: best.name, lvl: best.lvl, cls: best.cls });
  return true;
}
/* ---------- mensagens particulares ---------- */
function openDm(p) {
  const L = SOC.dm[p.id] || (SOC.dm[p.id] = []),
    i0 = WINSTACK[0] === 'dm' && SOC.dmOpen === p.id && $('dmI'),
    texto = i0 ? i0.value : '', // chegou mensagem enquanto a pessoa escrevia: o que ela digitou continua lá
    foco = !i0 || document.activeElement === i0;
  openWin(
    'Conversa com ' + esc(p.name),
    `<div class="dmbox" id="dmL">${L.map(m => `<p class="${m.me ? 'me' : ''}">${esc(m.t)}</p>`).join('') || '<p class="mut">Nenhuma mensagem ainda.</p>'}</div><form id="dmF" class="acts"><input id="dmI" maxlength="160" placeholder="Escreva e aperte Enter" style="flex:1" autocomplete="off"><button class="gbtn">Enviar</button></form>`,
    {
      id: 'dm',
      after: b => {
        SOC.dmOpen = p.id;
        const i = b.querySelector('#dmI'),
          box = b.querySelector('#dmL');
        box.scrollTop = 1e6;
        i.value = texto;
        if (foco) i.focus();
        i.onkeydown = e => e.stopPropagation();
        b.querySelector('#dmF').onsubmit = e => {
          e.preventDefault();
          const t = i.value.trim();
          if (t) {
            olSend({ t: 'dm', to: p.id, text: t });
            i.value = '';
          }
        };
      },
    },
  );
}
function dmPush(id, name, t, me) {
  const L = SOC.dm[id] || (SOC.dm[id] = []);
  L.push({ t, me });
  if (L.length > 60) L.shift();
  if (!$('win').hidden && WINSTACK[0] === 'dm' && SOC.dmOpen === id) openDm({ id, name });
  else if (!me) {
    chatPush({ ch: 'sys', t: `${name} (particular): ${t}`, c: 'p', id, from: name });
    sfx('bell', 0.6);
  }
}
/* ---------- amigos ---------- */
async function addFriend(o) {
  try {
    const r = await api('friends', { method: 'POST', body: { act: 'add', ...o } });
    log(r.st ? 'Agora vocês são amigos!' : 'Pedido de amizade enviado.', 'b');
    return true;
  } catch (e) {
    alertWin(esc(e.message));
    return false;
  }
}
async function openFriends() {
  if (!needNet()) return;
  openWin('Amigos', '<p class="mut">Carregando…</p>');
  const fica = janelaFica();
  let d;
  try {
    d = await api('friends');
  } catch (e) {
    return fica() && alertWin(esc(e.message));
  }
  if (!fica()) return;
  SOC.asks = d.asks.length;
  qkDots();
  const F = (SOC.fr = d.friends.sort((a, b) => !!b.on - !!a.on || (a.name || '').localeCompare(b.name || ''))),
    where = m =>
      !m
        ? 'em casa ou numa dungeon'
        : m.startsWith('c:')
          ? (getCity(m.slice(2)) || {}).nome || 'na cidade'
          : 'numa dungeon';
  openWin(
    `Amigos · ${F.filter(f => f.on).length} online`,
    `<form class="acts" id="frF"><input id="frN" maxlength="24" placeholder="Nome do personagem" style="flex:1;min-width:150px" autocomplete="off"><button class="gbtn">Adicionar</button></form>
    ${d.asks.length ? `<h4>Pedidos</h4>${d.asks.map(a => `<div class="row"><div><b>${esc(a.name || 'Jogador sem personagem')}</b><small>quer ser seu amigo</small></div><div class="acts" style="margin:0"><button class="gbtn" data-fa="${a.id}">Aceitar</button><button class="sbtn" data-fd="${a.id}">Recusar</button></div></div>`).join('')}` : ''}
    <h4>Sua lista</h4>${F.length ? F.map(f => `<div class="row"><div><b><i class="ond${f.on ? ' on' : ''}"></i>${esc((f.on && f.on.name) || f.name || 'Jogador sem personagem')}</b><small>${!f.st ? 'pedido enviado, esperando resposta' : f.on ? `${(CLASSES[f.on.cls] || {}).nome || ''} · nível ${fmt(f.on.lvl)} · ${esc(where(f.on.map))}` : f.name ? `nível ${fmt(f.lvl || 1)} · offline` : 'offline'}</small></div><div class="acts" style="margin:0">${f.on ? `<button class="sbtn" data-fm="${f.id}">Mensagem</button><button class="gbtn" data-fp="${f.id}">Grupo</button>` : ''}<button class="sbtn" data-fd="${f.id}" title="Remover">✕</button></div></div>`).join('') : '<p class="mut">Ninguém ainda. Clique num jogador na cidade ou escreva o nome acima.</p>'}`,
    {
      after: b => {
        b.querySelector('#frN').onkeydown = e => e.stopPropagation();
        b.querySelector('#frF').onsubmit = async e => {
          e.preventDefault();
          const n = b.querySelector('#frN').value.trim(),
            fica = janelaFica();
          if (n && (await addFriend({ name: n })) && fica()) openFriends();
        };
        b.querySelectorAll('[data-fa]').forEach(
          x =>
            (x.onclick = async () => {
              const fica = janelaFica();
              await addFriend({ id: +x.dataset.fa });
              if (fica()) openFriends();
            }),
        );
        b.querySelectorAll('[data-fd]').forEach(
          x =>
            (x.onclick = async () => {
              if (x.dataset.ok !== '1') {
                x.dataset.ok = '1';
                x.textContent = 'Certeza?';
                return;
              }
              const fica = janelaFica();
              await api('friends', { method: 'POST', body: { act: 'del', id: +x.dataset.fd } }).catch(e =>
                log(e.message, 'r'),
              );
              if (fica()) openFriends();
            }),
        );
        b.querySelectorAll('[data-fm]').forEach(
          x =>
            (x.onclick = () => {
              const f = F.find(q => q.id === +x.dataset.fm);
              openDm({ id: f.id, name: f.on.name });
            }),
        );
        b.querySelectorAll('[data-fp]').forEach(
          x =>
            (x.onclick = () => {
              olSend({ t: 'pinv', id: +x.dataset.fp });
              x.textContent = 'Enviado';
              x.disabled = true;
            }),
        );
      },
    },
  );
}
/* ---------- denúncia ---------- */
function openReport(p) {
  openWin(
    'Denunciar ' + esc(p.name),
    `<p class="mut">Conte o que aconteceu. As últimas mensagens desse jogador vão junto com a denúncia.</p><textarea id="rpT" maxlength="300" rows="4" style="width:100%" placeholder="O que aconteceu?"></textarea><div class="acts"><button class="gbtn" id="rpG">Enviar denúncia</button><button class="sbtn" data-x>Cancelar</button></div>`,
    {
      after: b => {
        const t = b.querySelector('#rpT');
        t.onkeydown = e => e.stopPropagation();
        t.focus();
        b.querySelector('#rpG').onclick = async () => {
          try {
            await api('report', { method: 'POST', body: { id: p.id, name: p.name, why: t.value } });
            alertWin('Denúncia enviada. Obrigado por avisar!');
          } catch (e) {
            alertWin(esc(e.message));
          }
        };
      },
    },
  );
}
/* ---------- código de presente ---------- */
function giveReward(r) {
  const L = [];
  if (r.gold) {
    CH.gold += r.gold;
    L.push(`${fmt(r.gold)} ouro`);
  }
  if (r.fichas) {
    CH.fichas = (CH.fichas || 0) + r.fichas;
    L.push(`${pl(fmt(r.fichas), 'ficha', 'fichas')}`);
  }
  if (r.ph) {
    CH.ph += r.ph;
    L.push(`${pl(r.ph, 'poção', 'poções')} de vida`);
  }
  if (r.pm) {
    CH.pm += r.pm;
    L.push(`${pl(r.pm, 'poção', 'poções')} de mana`);
  }
  if (r.gemas) {
    if (r.gm) for (const k of r.gm) CH.gems[k] = (CH.gems[k] || 0) + 1;
    else for (let i = 0; i < r.gemas; i++) giveGem(3);
    L.push(pl(r.gemas, 'gema lapidada', 'gemas lapidadas'));
  }
  if (r.mat && MATS[r.mat]) {
    CH.mats[r.mat] = (CH.mats[r.mat] || 0) + (+r.matN || 1);
    L.push(`${fmt(+r.matN || 1)} ${matNome(r.mat, +r.matN || 1)}`);
  }
  if (r.it) {
    CH.inv.push(r.it);
    L.push(`${r.it.name} (${RARITIES[r.it.r].n})`);
  } else if (r.item != null) {
    encomenda({ k: 'item', por: 'cod', r: r.item });
    L.push(`um item ${RARITIES[r.item].n}`);
  }
  if (r.cosm) {
    const c = cosItem(r.cosm),
      M = cosmOf(CH);
    if (c) {
      if (M.owned.includes(c.id)) {
        CH.fichas = (CH.fichas || 0) + Math.round(c.p / 2);
        L.push(`${pl(fmt(Math.round(c.p / 2)), 'ficha', 'fichas')} (você já tinha ${c.n})`);
      } else {
        M.owned.push(c.id);
        L.push(c.n);
      }
    }
  }
  calcStats(CH);
  saveAcct();
  cloudSave(true);
  sfx('tadaa');
  if (P) FXP.levelUp(P);
  return L;
}
function openGift() {
  openWin(
    'Código de presente',
    `<p class="mut">Digite o código que você recebeu. Cada conta usa cada código uma vez, e o prêmio vai para este personagem.</p><form id="gfF" class="acts"><input id="gfI" maxlength="24" placeholder="ALDOR2026" style="flex:1;text-transform:uppercase" autocomplete="off"><button class="gbtn">Resgatar</button></form><p id="gfE" class="lerr"></p>`,
    {
      after: b => {
        const i = b.querySelector('#gfI');
        i.focus();
        i.onkeydown = e => e.stopPropagation();
        b.querySelector('#gfF').onsubmit = async e => {
          e.preventDefault();
          const bt = b.querySelector('#gfF button'),
            dono = CH;
          if (!needNet() || bt.disabled) return;
          if (!i.value.trim()) return void (b.querySelector('#gfE').textContent = 'Escreva o código.');
          bt.disabled = true;
          try {
            saveAcct();
            await cloudFlush().catch(() => {}); // personagem novo: o prêmio precisa de alguém salvo para receber
            const r = await api('gift', { method: 'POST', body: { code: i.value, eu: CH.id } });
            if (CH !== dono) return;
            const L = giveReward(r.reward);
            openWin(
              'Presente recebido!',
              `${r.reward.msg ? `<p class="say">“${esc(r.reward.msg)}”</p>` : ''}${L.map(t => `<div class="row"><b>${esc(t)}</b></div>`).join('')}<div class="acts"><button class="gbtn" data-x>Oba!</button></div>`,
            );
          } catch (er) {
            b.querySelector('#gfE').textContent = er.message;
            bt.disabled = false;
          }
        };
      },
    },
  );
}
/* ---------- emotes ---------- */
const EMOTES = [
  ['acenar', 'Acenar', '👋', 2600],
  ['dancar', 'Dançar', '💃', 8000],
  ['sentar', 'Sentar', '🪑', 6e5, 1],
  ['rir', 'Rir', '😂', 3000],
  ['chorar', 'Chorar', '😢', 3500],
  ['coracao', 'Coração', '❤️', 2600],
  ['festa', 'Comemorar', '🎉', 3500],
  ['dormir', 'Dormir', '💤', 6e5],
];
function setEmote(e, k) {
  const m = EMOTES.find(q => q[0] === k);
  if (!e || !m) return;
  e.emo = { k, t0: now, end: now + m[3], ic: m[4] ? '' : m[2] };
}
function doEmote(k) {
  if (!P || P.dead || P.moving) return;
  P.path = null;
  $set_goal(null);
  setEmote(P, k);
  if (OL.rp.size) olSend({ t: 'emote', e: k });
  uiCloseAll();
}
function openEmotes() {
  openWin(
    'Emotes',
    `<div class="emo">${EMOTES.map(([k, n, i], j) => `<button data-em="${k}"><span>${i}</span>${n}</button>`).join('')}</div><p class="mut">Todos por perto veem. Andar cancela. No chat também dá: /dancar, /sentar, /rir…</p>`,
    { after: b => b.querySelectorAll('[data-em]').forEach(x => (x.onclick = () => doEmote(x.dataset.em))) },
  );
}
/* balão do emote em cima da cabeça */
function drawEmote(c, e, x, y) {
  const m = e.emo;
  if (!m) return;
  const t = now - m.t0;
  if (!m.ic && now < m.end && !e.moving) return;
  if (now > m.end || e.moving) {
    e.emo = null;
    return;
  }
  const a = Math.min(1, t / 160) * (t > 2600 && !['sentar', 'dormir', 'dancar'].includes(m.k) ? 0.9 : 1),
    yy = y - 12 - Math.abs(Math.sin(t / 260)) * 4;
  c.save();
  c.globalAlpha = a;
  c.font = '17px "Segoe UI Emoji","Noto Color Emoji",sans-serif';
  c.textAlign = 'center';
  c.fillStyle = '#fff';
  c.fillText(m.ic, x, yy);
  c.restore();
}
/* desenho do corpo em cada emote: devolve o quadro da folha e o deslocamento */
function emotePose(e) {
  const m = e.emo;
  if (!m || e.moving || now > m.end) return null;
  const t = now - m.t0;
  if (m.k.startsWith('po_')) return poseDe(m.k, t);
  if (m.k === 'dancar') {
    const b = Math.floor(t / 260) % 8;
    return {
      row: LROW[[0, 3, 1, 2, 0, 2, 1, 3][b]] + (b % 2 ? 4 : 0),
      col: b % 2 ? 3 : 0,
      dy: -Math.abs(Math.sin(t / 130)) * 5,
    };
  }
  if (m.k === 'acenar') return { row: 4 + 2, col: 3 + (Math.floor(t / 170) % 2), dy: 0 };
  if (m.k === 'festa') return { row: 4 + 2, col: 4, dy: -Math.abs(Math.sin(t / 150)) * 9 };
  if (m.k === 'sentar') return { row: LROW[e.dir | 0] ?? 2, col: 0, dy: 9, cut: 12 };
  if (m.k === 'dormir') return { row: 16, col: Math.min(5, Math.floor(t / 90)), dy: 0 };
  if (m.k === 'rir') return { row: 2, col: 0, dy: (Math.floor(t / 90) % 2) * -2 };
  if (m.k === 'chorar') return { row: 2, col: 0, dy: 2, dx: Math.sin(t / 60) };
  return { row: 2, col: 0, dy: 0 };
}
/* ---------- chefe da cidade ---------- */
/* quem luta de longe também precisa sair do lugar */
const CHUVA_EV = { k: 'rain', every: 9000, rad: 1.4, mult: 1.1, n: 4 };
function wbSpawn(b, novo) {
  SOC.boss = b;
  $set_MONS(MONS.filter(m => !m.wb));
  if (!b || !MAP || MAP.kind !== 'city' || MAP.inside || MAP.arena || (MAP.id || CH.city) !== b.city || !CH) return;
  const M = MONSTERS[b.key];
  if (!M) return;
  const f = isBlk(b.x, b.y) ? findFree(b.x, b.y) || [b.x, b.y] : [b.x, b.y];
  const m = ent({
    kind: 'm',
    key: b.key,
    wb: b.id,
    M: {
      ...M,
      n: b.name || M.n,
      spd: 9e9,
      aspd: 2200,
      range: 2,
      boss:
        M.boss && M.boss.length
          ? [...M.boss.filter(q => q.k !== 'summon'), CHUVA_EV]
          : [{ k: 'circle', every: 5000, rad: 2.4, mult: 2 }, CHUVA_EV],
    },
    x: f[0],
    y: f[1],
    lvl: CH.lvl,
    boss: true,
    hp: b.hp,
    mhp: b.mhp,
    atk: 1,
    def: 0,
    gold: 0,
    xp: 0,
    spr: monSprite(M),
    scale: (M.scale || 1) * 1.5,
    aura: M.tint || '#ff4d4d',
    anim: 'slash',
    home: { x: f[0], y: f[1] },
    lastStep: 0,
    lastAtk: now + 800,
    slow: 0,
    dots: [],
    dir: 0,
  });
  chefeDez(m);
  m.bossT = m.M.boss.map((q, i) => now + 2500 + i * 1500);
  MONS.push(m);
  ensureSprites([M.spr]).then(() => (m.spr = monSprite(M)));
}
function wbEnd(r) {
  const m = MONS.find(q => q.wb === r.id);
  if (m) {
    $set_MONS(MONS.filter(q => q !== m));
    if (r.win) {
      CORPSES.push({ ...m, deadT: now, moving: false });
      const [x, y] = efeet(m);
      PECA.colunas(x, y, 90, 'juramento');
      shake(14);
      sfx('evil');
    }
    if (P && P.tgt === m) P.tgt = null;
  }
  SOC.boss = null;
  $('bossbar').hidden = true;
  if (!CH) return;
  if (!r.win) {
    log(`${r.name} foi embora.`, 'w');
    return;
  }
  const top = r.top
    .map((t, i) => `<div class="row"><div><b>${i + 1}. ${esc(t.n)}</b></div><span>${t.p}% do dano</span></div>`)
    .join('');
  if (!r.pos) {
    log(`${r.name} foi derrotado!`, 'p');
    return;
  }
  if (r.meu && r.meu !== CH.id) return log(`${r.name} foi derrotado! O prêmio é do personagem que lutou.`, 'p');
  const rw = r.ev
      ? { fichas: r.pos === 1 ? 200 : r.pos <= 3 ? 120 : 60 }
      : {
          gold: Math.round((400 + CH.lvl * 90) * (1 + r.pct * 4)),
          fichas: r.pos === 1 ? 200 : r.pos <= 3 ? 120 : 60,
          item: rarAte(r.pos <= 3 ? 4 : 3, CH.lvl),
          gemas: r.pos === 1 ? 3 : 1,
        },
    L = giveReward(rw);
  openWin(
    `${esc(r.name)} foi derrotado!`,
    `<p>Você ficou em <b>${r.pos}º</b> lugar, com ${Math.round(r.pct * 100)}% do dano.</p>${top}<h4>Seu prêmio</h4>${L.map(t => `<div class="row"><b>${esc(t)}</b></div>`).join('')}<div class="acts"><button class="gbtn" data-x>Continuar</button></div>`,
  );
}
setInterval(() => {
  if (SOC.wbAcc > 0) {
    olSend({ t: 'wbh', d: Math.min(25, SOC.wbAcc) });
    SOC.wbAcc = 0;
  }
}, 400);
{
  const d0 = dmgMon;
  $set_dmgMon(function (m, amount, o = {}) {
    if (!m || !m.wb) return d0(m, amount, o);
    const v = amount;
    SOC.wbAcc += amount / chefeRef();
    m.hurtT = now;
    const [x, y] = ecen(m);
    TX.push({
      x: x + rnd(-16, 16),
      y: y - 20 * m.scale,
      t: o.crit ? fmt(v) + '!' : fmt(v),
      c: o.crit ? '#ffe066' : o.col || '#ffffff',
      t0: now,
      big: o.crit,
      small: o.small,
    });
    if (o.ls !== false && STATS.B.ls > 0 && P) P.hp = Math.min(STATS.mhp, P.hp + (v * STATS.B.ls) / 100);
    return v;
  });
}
{
  const e0 = enterCity;
  $set_enterCity(async function (...a) {
    if (OL.pvp && OL.pvp.duel) {
      olSend({ t: 'pdead' });
    }
    const r = await e0(...a);
    if (SOC.boss) wbSpawn(SOC.boss);
    return r;
  });
}
/* ---------- mudanças do mundo ao vivo ---------- */
async function worldLive(k) {
  const cid = MAP && MAP.kind === 'city' ? MAP.id : '',
    old = cid && JSON.stringify(cityOverrides()[cid] || 0);
  let v;
  try {
    v = (await api('world/' + encodeURIComponent(k))).v;
  } catch (e) {
    return;
  }
  if (window.lsRaw) window.lsRaw(k, v);
  const J = v ? JSON.parse(v) : null;
  if (k === ADM_LS.d) {
    const L = JSON.parse(JSON.stringify(DUN_ORIG));
    for (const d of (J || []).map(q => dgCaverna(dgNova(q)))) {
      const i = L.findIndex(x => x.id === d.id);
      if (i >= 0) L[i] = d;
      else L.push(d);
    }
    DUNGEONS.splice(0, DUNGEONS.length, ...L);
    for (const q in AUTO_MAPS) delete AUTO_MAPS[q];
    if (RUN) {
      const d = DUNGEONS.find(x => x.id === RUN.d.id);
      if (d) RUN.d = d;
    }
    log('As dungeons foram atualizadas. A mudança vale a partir do próximo andar.', 'b');
  } else if (k === ADM_LS.m) {
    Object.assign(MONSTERS, JSON.parse(JSON.stringify(MON_ORIG)), J || {});
  } else if (k === CITY_LS && CH && MAP && MAP.kind === 'city' && !MAP.inside && !MAP.arena && !CE.on) {
    const def = getCity(MAP.id);
    if (def && JSON.stringify(cityOverrides()[cid] || 0) !== old) {
      ceReload(def);
      $set_MONS(MONS.filter(m => m.pvp));
      spawnDummies(def);
      if (SOC.boss) wbSpawn(SOC.boss);
      if (typeof farmSpawn === 'function') farmSpawn();
      log('A cidade foi atualizada.', 'b');
    }
  }
}
/* ---------- mensagens do servidor ---------- */
function socRecv(m) {
  switch (m.t) {
    case 'emote':
      setEmote(OL.rp.get(m.id), m.e);
      break;
    case 'dm':
      if (!SOC.mute.has(m.from)) dmPush(m.id, m.from, m.text);
      break;
    case 'dmok':
      dmPush(m.id, m.to, m.text, 1);
      break;
    case 'fon':
      log(`Seu amigo ${m.name} entrou no jogo.`, 'b');
      sfx('bell', 0.4);
      break;
    case 'fnew':
      if (m.ok) log(`${m.from} aceitou o seu pedido de amizade!`, 'b');
      else {
        log(`${m.from} quer ser seu amigo. Abra Amigos para aceitar.`, 'p');
        SOC.asks++;
        qkDots();
      }
      break;
    case 'dinv':
      if (OL.pvp || RUN || SOC.mute.has(m.from) || (!$('win').hidden && WINSTACK[0] === 'duel')) break;
      openWin(
        'Desafio de duelo',
        `<p><b>${esc(m.from)}</b> (${(CLASSES[m.cls] || {}).nome || ''}, nível ${fmt(m.lvl || 1)}) quer duelar com você, aqui mesmo.</p><p class="mut">Vale só a honra: ninguém perde nada.</p>${pvpModo(m.eq)}<div class="acts"><button class="gbtn" id="duY">Aceitar</button><button class="sbtn" id="duN">Recusar</button></div>`,
        {
          id: 'duel',
          after: b => {
            b.querySelectorAll('[data-eq]').forEach(x => {
              x.disabled = true;
              if (x.getAttribute('aria-pressed') !== 'true') x.remove();
            });
            b.querySelector('#duY').onclick = () => {
              uiCloseAll();
              pvpPede({ t: 'dacc', id: m.id, eq: m.eq });
            };
            b.querySelector('#duN').onclick = () => {
              uiCloseAll();
              olSend({ t: 'dno', id: m.id });
            };
          },
        },
      );
      sfx('boss', 0.4);
      break;
    case 'natal':
      natalMuda(!!m.on);
      break;
    case 'ev':
      SOC.ev = m.ev && m.ev.until > RELOGIO.agora() ? m.ev : null;
      evBar();
      if (CH && SOC.ev) {
        const e = SOC.ev;
        log(`Evento ativo: ${evText()}!`, 'p');
        if (!m.quiet) banner('Evento!', evText());
      } else if (CH && !m.quiet) log('O evento terminou.', 'w');
      break;
    case 'say':
      banner('Aviso', m.text);
      log('Aviso: ' + m.text, 'p');
      sfx('bell');
      break;
    case 'admn':
      admMsg(m.text, 'r');
      break;
    case 'world':
      worldLive(m.k);
      break;
    case 'wb':
      wbSpawn(m.b);
      if (m.novo) {
        banner(m.b.name, `apareceu em ${(getCity(m.b.city) || {}).nome || 'uma cidade'}!`);
        log(`${m.b.name} apareceu em ${(getCity(m.b.city) || {}).nome || 'uma cidade'}! Todos podem lutar.`, 'p');
        sfx('boss');
      }
      break;
    case 'wbhp': {
      if (SOC.boss) SOC.boss.hp = m.hp;
      const b = MONS.find(q => q.wb === m.id);
      if (b) b.hp = m.hp;
      break;
    }
    case 'wbend':
      wbEnd(m);
      break;
    case 'semr':
      SOC.sem = { ...m, em: Date.now() };
      if (SOC.semVe) SOC.semVe();
      break;
  }
}
/* o Natal foi ligado ou desligado para todos: a cidade é remontada para o Noel e a neve entrarem ou saírem */
function natalMuda(on) {
  if (window.NATAL === on) return;
  window.NATAL = on;
  const livre =
    P &&
    MAP &&
    MAP.kind === 'city' &&
    !MAP.inside &&
    !MAP.arena &&
    !RUN &&
    !OL.pvp &&
    !(typeof PT !== 'undefined' && PT);
  if (livre) enterCity([P.x, P.y], MAP.id);
}
const evText = () => {
  const e = SOC.ev;
  const v = n => '×' + String(n).replace('.', ',');
  return [e.xp > 1 && `XP ${v(e.xp)}`, e.drop > 1 && `Itens ${v(e.drop)}`, e.gold > 1 && `Ouro ${v(e.gold)}`]
    .filter(Boolean)
    .join(' · ');
};
function evBar() {
  let el = $('evB');
  if (!el) {
    el = document.createElement('div');
    el.id = 'evB';
    el.className = 'frame';
    $('hud').appendChild(el);
  }
  const on = SOC.ev && SOC.ev.until > RELOGIO.agora();
  el.hidden = !on;
  if (on) {
    const s = Math.ceil((SOC.ev.until - RELOGIO.agora()) / 1000),
      h = Math.floor(s / 3600);
    el.textContent = `${evText()} · ${h ? h + 'h ' : ''}${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
}
setInterval(() => {
  if (SOC.ev) {
    if (SOC.ev.until < RELOGIO.agora()) SOC.ev = null;
    evBar();
  }
  if (OL.pvp && OL.pvp.duel && P && OL.pvp.opp && cheb(P, OL.pvp.opp) > 22 && ARN && now > ARN.start) {
    log('Você se afastou demais e perdeu o duelo.', 'r');
    olSend({ t: 'pdead' });
  }
  const b = MONS.find(m => m.wb);
  if (b && !RUN) {
    $('bossbar').hidden = false;
    $('bbN').textContent = b.M.n + ' · chefe da cidade';
    larg($('bbF'), (100 * b.hp) / b.mhp);
    $('bbT').textContent = Math.max(0, Math.ceil((100 * b.hp) / b.mhp)) + '%';
  } else if (!RUN && !PT && !$('bossbar').hidden) $('bossbar').hidden = true;
}, 500);
/* ---------- botões rápidos ao lado do minimapa ---------- */
$('hud').insertAdjacentHTML(
  'beforeend',
  `<div id="qk">${[
    ['friends', 'heart-plus', 'Amigos (L)'],
    ['emote', 'sparkles', 'Emotes (B)'],
    ['gift', 'present', 'Código de presente'],
    ['macro', 'sands-of-time', 'Macro (X liga e desliga)'],
    ['atk', 'broadsword', 'Ataque básico (C liga e desliga)'],
  ]
    .map(
      ([k, i, n]) =>
        `<button class="frame" data-qk="${k}" title="${n}" aria-label="${n}">${ic(i)}<i class="dot" hidden></i></button>`,
    )
    .join('')}</div>`,
);
document
  .querySelectorAll('#qk [data-qk]')
  .forEach(
    b =>
      (b.onclick = () =>
        ({ friends: openFriends, emote: openEmotes, gift: openGift, macro: openMacro, atk: toggleAtk })[
          b.dataset.qk
        ]()),
  );
function qkDots() {
  const d = document.querySelector('#qk [data-qk=friends] .dot');
  if (d) d.hidden = !SOC.asks;
  const m = document.querySelector('#qk [data-qk=macro]');
  if (m) m.classList.toggle('on', !!(CH && MACRO.on));
  const a = document.querySelector('#qk [data-qk=atk]');
  if (a && CH) {
    const on = CH.set.autoAtk !== false;
    a.classList.toggle('on', on);
    a.classList.toggle('desl', !on);
    a.title = `Ataque básico ${on ? 'ligado' : 'desligado'} (${keyLabel(keyOf('atk'))})`;
  }
}

export {
  emotePose,
  evMul,
  qkDots,
  drawEmote,
  olClickAt,
  openEmotes,
  openFriends,
  openGift,
  evText,
  SOC,
  openDm,
  doEmote,
  EMOTES,
  openPlayer,
  socRecv,
  needNet,
  giveReward,
};
export function $set_openPlayer(v) {
  return (openPlayer = v);
}
export function $set_openFriends(v) {
  return (openFriends = v);
}
export function $set_socRecv(v) {
  return (socRecv = v);
}
export function $set_qkDots(v) {
  return (qkDots = v);
}
