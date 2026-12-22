/* =====================================================================
   ONLINE EM TEMPO REAL — conexão com o servidor (WebSocket /api/ws):
   · outros jogadores andando na mesma cidade (com visual, montaria, asas)
   · chat Local / Global / Grupo entre pessoas de verdade
   · grupo com outros jogadores (convite pelo nome ou clicando no jogador)
   · PvP 1×1 na arena, com opção de "nível igualado"
   ===================================================================== */
const OL = { ws: null, on: false, rp: new Map(), last: '', lastT: 0, party: [], tries: 0, online: 0, pvp: null, q: false };
const PVP_EQ_LVL = 100;
function onlineStart() { if (!window.ONLINE || OL.on) return; OL.on = true; olConnect() }
function onlineStop() { OL.on = false; try { OL.ws && OL.ws.close() } catch (e) { } OL.ws = null; OL.rp.clear() }
function olConnect() {
  if (!OL.on) return; const u = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/ws';
  let ws; try { ws = new WebSocket(u) } catch (e) { return setTimeout(olConnect, 5000) } OL.ws = ws;
  ws.onopen = () => { OL.tries = 0; OL.last = ''; olHello(); olStatus(true) };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data) } catch (er) { return } olRecv(m) };
  ws.onclose = e => { if (OL.ws !== ws) return; OL.ws = null; OL.rp.clear(); olStatus(false); if (e.code === 4003) { OL.on = false; if (typeof cloudFlush === 'function') CLOUD.dirty = false; alert('Sua conta foi bloqueada pelo ADM.'); location.reload(); return } if (e.code === 4004) { OL.on = false; alert('Você foi expulso do servidor pelo ADM.'); location.reload(); return } if (e.code === 4000) { OL.on = false; safeClear(); cloudHalt('Sua conta foi aberta em outro lugar', 'Só dá para jogar em uma aba ou aparelho por vez. Seu progresso está no servidor e continua lá.'); return } if (OL.on) setTimeout(olConnect, Math.min(15000, 1500 * ++OL.tries)) };
}
function olSend(o) { if (OL.ws && OL.ws.readyState === 1) { try { OL.ws.send(JSON.stringify(o)) } catch (e) { } return true } return false }
function olStatus(on) { const el = document.getElementById('olDot'); if (el) { el.dataset.on = on ? 1 : 0; el.title = on ? `Online · ${OL.online} jogador(es)` : 'Desconectado do online' } }
function olHello() { if (!CH) return; olSend({ t: 'hello', name: CH.name, cls: CH.cls, lvl: CH.lvl, look: typeof effLook === 'function' ? effLook() : CH.look, cos: (CH.cosm && CH.cosm.on) || {} }) }
function olMap() { return MAP && MAP.kind === 'city' && !MAP.inside && !MAP.arena ? 'c:' + (MAP.id || CH.city) : '' }
/* manda a posição quando muda (e de vez em quando, para quem acabou de chegar) */
function olTick() {
  if (!OL.ws || OL.ws.readyState !== 1 || !CH || !P || SCREEN !== 'game') return;
  const k = olMap() + ':' + P.x + ':' + P.y + ':' + P.dir;
  if (k !== OL.last || now - OL.lastT > 6000) { OL.last = k; OL.lastT = now; olSend({ t: 'pos', map: olMap(), x: P.x, y: P.y, dir: P.dir }) }
  for (const e of OL.rp.values()) if (e.moving && now - e.mt >= e.dur) e.moving = false;
  if (OL.pvp && ARN && now > ARN.start + 4000 && now - (OL.pvp.rx || ARN.start) > 8000 && now - (OL.pvp.claimT || 0) > 4000) { OL.pvp.claimT = now; olSend({ t: 'pclaim' }); if (!OL.pvp.warned) { OL.pvp.warned = 1; log('O oponente parou de responder. Se ele saiu, a vitória é sua.', 'w') } }
  if (OL.pvp && OL.pvp.opp && now - (OL.pvp.lastS || 0) > 90) { OL.pvp.lastS = now; olSend({ t: 'pa', d: { x: P.x, y: P.y, dir: P.dir, hp: Math.max(0, P.hp), mhp: STATS.mhp, at: P.atkT } }) }
}
setInterval(olTick, 120);
const LOOKC = new Map();
function lookImg(cls, look) { const k = cls + JSON.stringify(look || {}); if (!LOOKC.has(k)) { try { LOOKC.set(k, buildLook(cls, { ...defaultLook(cls), ...(look || {}) })) } catch (e) { LOOKC.set(k, null) } if (LOOKC.size > 60) LOOKC.delete(LOOKC.keys().next().value) } return LOOKC.get(k) }
function olRemote(p) {
  if (!p || !CH || p.map !== olMap() || !p.map) { OL.rp.delete(p && p.id); return }
  let e = OL.rp.get(p.id); const img = CLASSES[p.cls] ? lookImg(p.cls, p.look) : null;
  if (!e) { e = ent({ kind: 'r', rid: p.id, name: p.name, x: p.x, y: p.y, dir: p.dir || 0, lvl: p.lvl, cos: p.cos || {}, spr: { type: 'lpc', img }, ph: Math.random() * 6 }); OL.rp.set(p.id, e); return }
  e.name = p.name; e.lvl = p.lvl; e.cos = p.cos || {}; if (img) e.spr = { type: 'lpc', img };
  const d = Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y)); if (d > 3) { e.x = e.fx = p.x; e.y = e.fy = p.y; e.moving = false } else if (d > 0) move(e, p.x, p.y, 150); e.dir = p.dir;
}
function remotes() { return OL.on ? [...OL.rp.values()] : [] }
function olRecv(m) {
  switch (m.t) {
    case 'welcome': checkVersion(m.v); OL.me = m.id; OL.online = m.online; olStatus(true); log(`Conectado ao servidor · ${m.online} jogador(es) online.`, 'b'); break;
    case 'pos': olRemote(m.p); break;
    case 'leave': OL.rp.delete(m.id); break;
    case 'chat': { chatPush({ ch: m.ch, from: m.from, t: m.text }); if (m.ch === 'local') { const e = OL.rp.get(m.id); showBubble(m.from, m.text, m.x, m.y, e) } break }
    case 'note': log(m.text, 'b'); break;
    case 'reload': CLOUD.stop = false; safeClear(); cloudHalt('Personagem restaurado', m.text || 'Seu personagem foi atualizado pelo ADM.'); break;
    case 'pinv': openWin('Convite de grupo', `<p><b>${esc(m.from)}</b> chamou você para o grupo.</p><div class="acts"><button class="gbtn" id="piY">Aceitar</button><button class="sbtn" data-x>Recusar</button></div>`, { after: b => b.querySelector('#piY').onclick = () => { olSend({ t: 'pacc', id: m.id }); uiCloseAll() } }); sfx('bell'); break;
    case 'party': { OL.party = m.members || []; if (OL.party.length) log(`Grupo: ${OL.party.map(x => x.name).join(', ')}`, 'b'); else log('Você saiu do grupo online.', 'w'); break }
    case 'pqok': if (typeof pvpQueued === 'function') pvpQueued(m.waiting); break;
    case 'pm': pvpStart(m); break;
    case 'pa': pvpRemote(m.d || {}); break;
    case 'pend': pvpEnd(m); break;
    case 'pg': if (typeof gRecv === 'function') gRecv(m); break;
  }
}
/* chat: no online as mensagens vão para o servidor */
function netSend(o) { if (window.ONLINE && OL.on) { if (o.k === 'chat') olSend({ t: 'chat', ch: o.ch, text: o.t }); return } try { NET.bc && NET.bc.postMessage({ ...o, sid: NET.id }) } catch (e) { } }
/* clicar em outro jogador */
function olClickAt(tx, ty) {
  for (const e of OL.rp.values()) if (e.x === tx && (e.y === ty || e.y === ty + 1)) {
    const inParty = OL.party.some(x => x.id === e.rid);
    openWin(esc(e.name), `<p>${esc(e.name)} · nível ${fmt(e.lvl || 1)}</p><div class="acts">${inParty ? '<span class="mut">Já está no seu grupo.</span>' : '<button class="gbtn" id="rpInv">Convidar para o grupo</button>'}<button class="sbtn" id="rpMsg">Mandar mensagem no Local</button></div>`, { after: b => {
      const i = b.querySelector('#rpInv'); if (i) i.onclick = () => { olSend({ t: 'pinv', to: e.name }); uiCloseAll() };
      b.querySelector('#rpMsg').onclick = () => { uiCloseAll(); CHAT.ch = 'local'; $('chC').value = 'local'; $('chI').value = '@' + e.name + ' '; $('chI').focus() };
    } }); return true }
  return false;
}
/* ---------------------------- PvP 1×1 ---------------------------- */
function pvpSnap(eq) { const keep = CH._eqLvl; if (eq) CH._eqLvl = PVP_EQ_LVL; const S = calcStats(CH); const o = { name: CH.name, cls: CH.cls, spec: CH.spec, lvl: eq ? PVP_EQ_LVL : CH.lvl, look: effLook(), cos: (CH.cosm && CH.cosm.on) || {}, atk: S.atk, def: S.def, mhp: S.mhp }; CH._eqLvl = keep; calcStats(CH); return o }
function pvpPanel() {
  if (!window.ONLINE) return '<p class="mut">O PvP online funciona quando o jogo está no servidor (no site publicado).</p>';
  const eq = CH.set.pvpEq !== false;
  return `<div class="pvpbox"><p>Lute contra outro jogador de verdade. Vitória: <b>+15</b> pontos de ranking · derrota: <b>−10</b>.</p>
    <div class="row"><div><b>Formato</b><small>3×3 e 5×5 online chegam depois</small></div><div class="chips"><button aria-pressed="true">1×1</button><button disabled>3×3</button><button disabled>5×5</button></div></div>
    <div class="row"><div><b>Nível igualado</b><small>Todos lutam no nível ${PVP_EQ_LVL}: só o equipamento, a roda e a habilidade fazem diferença</small></div><button id="pvEq" aria-pressed="${eq}">${eq ? 'Ligado' : 'Desligado'}</button></div>
    <div class="acts"><button class="gbtn big" id="pvGo">${OL.q ? 'Procurando oponente… (cancelar)' : '⚔ Procurar partida'}</button></div><p class="mut" id="pvW"></p>
    <h4>Ranking PvP</h4><div id="pvRank" class="mut">Carregando…</div></div>`;
}
function pvpBind(b) {
  const eqB = b.querySelector('#pvEq'); if (!eqB) return; eqB.onclick = () => { CH.set.pvpEq = CH.set.pvpEq === false; saveAcct(); openArena() };
  b.querySelector('#pvGo').onclick = () => { if (OL.q) { OL.q = false; olSend({ t: 'pcancel' }); openArena(); return } if (!OL.ws || OL.ws.readyState !== 1) { alertWin('Sem conexão com o servidor agora. Tente de novo em alguns segundos.'); return } const eq = CH.set.pvpEq !== false; OL.q = true; olSend({ t: 'pq', eq, snap: pvpSnap(eq) }); openArena() };
  api('rank').then(L => { const el = b.querySelector('#pvRank'); if (el) el.innerHTML = L.length ? L.map((r, i) => `<div class="row"><div><b>${i + 1}. ${esc(r.name || '?')}</b></div><span>${fmt(r.pts)} pts · ${r.w}V ${r.l}D</span></div>`).join('') : 'Ninguém lutou ainda. Seja o primeiro!' }).catch(() => { });
}
function pvpQueued(n) { const el = document.getElementById('pvW'); if (el) el.textContent = `Na fila… (${n} procurando). A partida começa assim que outro jogador entrar.` }
function pvpStart(m) {
  OL.q = false; uiCloseAll(); OL.pvp = { id: m.id, eq: m.eq, oppSnap: m.opp };
  if (m.eq) { CH._eqLvl = PVP_EQ_LVL } calcStats(CH);
  startArena(1, { pvp: true }); ARN.pvp = OL.pvp; ARN.bot = false;
  const s = m.opp, side = m.side, [ox, oy] = side === 0 ? [AR_W - 6, AR_H >> 1] : [5, AR_H >> 1];
  if (side === 1) { P.x = P.fx = AR_W - 6; P.dir = 2 }
  const e = ent({ kind: 'm', pvp: 1, cls: s.cls, M: { n: s.name + ' · ' + (CLASSES[s.cls] ? CLASSES[s.cls].nome : ''), spd: 99999, range: 1, aspd: 1000 }, x: ox, y: oy, lvl: s.lvl, hp: s.mhp, mhp: s.mhp, atk: 0, def: (s.def || 0) * .85, xp: 0, gold: 0,
    spr: { type: 'lpc', img: lookImg(s.cls, s.look) }, scale: 1, dots: [], slow: 0, lastStep: 0, lastAtk: 0, dir: side === 0 ? 2 : 3, cos: s.cos || {}, home: { x: ox, y: oy } });
  MONS.push(e); OL.pvp.opp = e; banner('PvP · ' + s.name, m.eq ? `Nível igualado (${PVP_EQ_LVL}) · começa em 3 segundos` : 'Começa em 3 segundos'); sfx('boss', .5);
}
function pvpRemote(d) {
  const p = OL.pvp; if (!p || !p.opp) return; const e = p.opp; p.rx = now;
  if ('x' in d) { const dd = Math.max(Math.abs(d.x - e.x), Math.abs(d.y - e.y)); if (dd > 3) { e.x = e.fx = d.x; e.y = e.fy = d.y; e.moving = false } else if (dd > 0) move(e, d.x, d.y, 130); e.dir = d.dir | 0 }
  if ('hp' in d) { e.hp = Math.max(0, +d.hp || 0); if (d.mhp) e.mhp = +d.mhp } if (d.at && d.at !== p.lastAt) { p.lastAt = d.at; e.atkT = now }
  if ('hit' in d && P && !P.dead && now >= ARN.start) hurtPlayer(e, +d.hit || 0);
}
/* dano do jogador no oponente: vai para o outro lado, que aplica na própria vida */
const dmgMon0 = dmgMon;
dmgMon = function (m, amount, o = {}) {
  if (!m || !m.pvp) return dmgMon0(m, amount, o); if (!ARN || now < ARN.start || m.hp <= 0) return 0;
  olSend({ t: 'pa', d: { hit: amount } }); const v = Math.max(amount * .05, amount - m.def); m.hurtT = now; const [x, y] = ecen(m);
  TX.push({ x: x + rnd(-8, 8), y: y - 20, t: o.crit ? fmt(v) + '!' : fmt(v), c: o.crit ? '#ffe066' : (o.col || '#ffffff'), t0: now, big: o.crit, small: o.small }); return v;
};
const playerDie0 = playerDie;
playerDie = function (m) { if (MAP && MAP.arena && ARN && ARN.pvp) { if (!P.dead) { P.hp = 0; P.dead = true; P.deadT = now; P.tgt = null; P.path = null; olSend({ t: 'pdead' }) } return } return playerDie0(m) };
function pvpEnd(m) {
  const p = OL.pvp; OL.pvp = null; CH._eqLvl = 0; calcStats(CH); if (m.left) log('O oponente saiu da partida. Vitória sua!', 'y'); if (!ARN || !MAP || !MAP.arena) return; ARN.over = 1; if (p && p.opp) { p.opp.hp = m.win ? 0 : p.opp.hp } const R = arenaRec(); if (m.win) { R.w++; sfx('tadaa') } else { R.l++; sfx('evil', .6) } R.pts = Math.max(0, (R.pts || 0) + m.pts); saveAcct();
  setTimeout(() => openWin(m.win ? 'Vitória no PvP!' : 'Derrota no PvP', `<p class="say">${m.win ? '“Você venceu um jogador de verdade!”' : '“Faz parte. Treine e volte!”'}</p><div class="ar-res"><span>Oponente <b>${esc(p && p.oppSnap ? p.oppSnap.name : '?')}</b></span><span>Pontos <b class="${m.win ? 'up' : 'down'}">${m.pts > 0 ? '+' : ''}${m.pts}</b></span></div>
    <div class="acts"><button class="gbtn" id="pvAgain">Procurar outra</button><button class="sbtn" id="pvOut">Voltar para a cidade</button></div>`, { after: b => { b.querySelector('#pvAgain').onclick = () => { leaveArena(); setTimeout(() => { arTab = 'pvp'; openArena() }, 600) }; b.querySelector('#pvOut').onclick = () => leaveArena() } }), 1200);
}
