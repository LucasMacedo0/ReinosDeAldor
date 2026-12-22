/* =====================================================================
   GRUPO (PARTY) — até 5 heróis. Sem servidor, os companheiros são
   aventureiros controlados pelo computador, contratados na Taverna
   (ou no botão Grupo). O sistema já guarda um id de grupo (CH.party.net)
   para quando houver servidor e os membros forem outros jogadores.
   · Na dungeon, os membros entram com você, lutam e usam golpes.
   · A experiência é dividida: cada membro a mais tira um pouco da sua
     parte, mas o grupo mata muito mais rápido.
   · Modo Heroico (só em grupo): monstros bem mais fortes, mais itens.
   ===================================================================== */
const PARTY_MAX = 5;
const PT_LINES = ['Pode deixar!', 'Tô contigo!', 'Bora!', 'Cuidado com o chefe.', 'Vou na frente.', 'Preciso de mana…', 'Boa!', 'Ha! Fácil.', 'Mais um andar?', 'Segura aí que eu curo.'];
function partyData() { const p = CH.party || (CH.party = { members: [], heroic: false, net: 'g' + Math.random().toString(36).slice(2, 9) }); p.members = p.members || []; return p }
function partyOn() { return !!(CH && CH.party && CH.party.members.length) }
function partySize() { return 1 + (CH && CH.party ? CH.party.members.length : 0) }
/* quanto da experiência fica com você: a parte de cada um, mais um bônus de grupo */
function partyXpMul() { const n = partySize(); return n <= 1 ? 1 : (1 + .3 * (n - 1)) / n }
function partyHeroic() { return partyOn() && CH.party.heroic && RUN && !RUN.d.mina && !RUN.edit }
function partyMf() { return partyHeroic() ? 60 * (partySize() - 1) : 0 }
function hireCost() { return Math.round(500 + CH.lvl * 60) }
function openParty() {
  const P0 = partyData(), n = partySize(), xpk = Math.round(partyXpMul() * 100);
  const rows = P0.members.map((m, i) => `<div class="row"><div><b>${esc(m.name)}</b> <span class="tag" style="color:${AR_CLS[m.cls].col}">${CLASSES[m.cls].nome}</span><small>Controlado pelo computador · nível ${fmt(CH.lvl)}</small></div><button class="sbtn" data-pk="${i}">Dispensar</button></div>`).join('');
  openWin('Grupo', `<div class="row"><div><b>${esc(CH.name)}</b> <span class="tag">líder</span><small>${CLASSES[CH.cls].nome} · nível ${fmt(CH.lvl)}</small></div></div>${rows}
    <p class="mut">Membros: <b>${n}/${PARTY_MAX}</b> · você recebe <b>${xpk}%</b> da experiência de cada monstro${n > 1 ? ' (o resto vai para o grupo, mas vocês matam bem mais rápido)' : ''}.</p>
    ${n < PARTY_MAX ? `<h4>Contratar aventureiro</h4><p class="mut">Ele luta ao seu lado nas dungeons. Custa <b class="gold">${fmt(hireCost())} ouro</b> (uma vez).</p><div class="chips">${Object.keys(AR_CLS).map(c => `<button data-ph="${c}" ${CH.gold >= hireCost() ? '' : 'disabled'} style="color:${AR_CLS[c].col}">${CLASSES[c].nome}</button>`).join('')}</div>` : ''}
    <div class="row"><div><b>Modo Heroico</b><small>Só com grupo. Monstros com muito mais vida e força, +${60 * Math.max(1, n - 1)}% de chance de itens e +25% de ouro.</small></div><button id="pHero" ${partyOn() ? '' : 'disabled'} aria-pressed="${!!P0.heroic}">${P0.heroic ? 'Ligado' : 'Desligado'}</button></div>
    ${window.ONLINE ? `<h4>Grupo com outros jogadores</h4>${OL.party.length ? OL.party.map(m => `<div class="row"><div><b>${esc(m.name)}</b><small>${CLASSES[m.cls] ? CLASSES[m.cls].nome : ''} · nível ${fmt(m.lvl || 1)}</small></div></div>`).join('') + '<div class="acts"><button class="sbtn" id="pOLeave">Sair do grupo online</button></div>' : '<p class="mut">Você ainda não está num grupo online.</p>'}
      <div class="acts"><input id="pInvN" placeholder="Nome do personagem" maxlength="24" style="flex:1;min-width:160px"><button class="gbtn" id="pInv">Convidar</button></div><p class="mut">Dica: clique num jogador na cidade para convidar. O chat de Grupo fala com todos do grupo.</p>` : '<p class="mut">Jogar em grupo com outras pessoas funciona no jogo publicado no servidor.</p>'}
    <div class="acts">${partyOn() ? '<button class="sbtn" id="pLeave">Desfazer grupo</button>' : ''}<button class="sbtn" data-x>Fechar</button></div>`, { after: b => {
      b.querySelectorAll('[data-ph]').forEach(x => x.onclick = () => { if (CH.gold < hireCost() || partySize() >= PARTY_MAX) return; CH.gold -= hireCost(); const used = new Set(P0.members.map(m => m.name).concat(CH.name)); const name = pick(AR_NAMES.filter(q => !used.has(q))) || 'Aventureiro';
        P0.members.push({ name, cls: x.dataset.ph, look: randLook(x.dataset.ph), cos: randCos() }); sfx('coins'); log(`${name} entrou no seu grupo!`, 'b'); chatPush({ ch: 'grupo', from: name, t: pick(['Oi, chefe! Bora farmar?', 'Pronto pra aventura!', 'Me chama que eu vou.']) }); partySpawn(); openParty() });
      b.querySelectorAll('[data-pk]').forEach(x => x.onclick = () => { const m = P0.members.splice(+x.dataset.pk, 1)[0]; log(`${m.name} saiu do grupo.`, 'w'); if (!P0.members.length) P0.heroic = false; partySpawn(); openParty() });
      const h = b.querySelector('#pHero'); if (h) h.onclick = () => { P0.heroic = !P0.heroic; log(P0.heroic ? 'Modo Heroico ligado: vale a partir do próximo andar.' : 'Modo Heroico desligado.', P0.heroic ? 'p' : 'w'); openParty() };
      const iv = b.querySelector('#pInv'); if (iv) { const n = b.querySelector('#pInvN'); n.onkeydown = e => e.stopPropagation(); iv.onclick = () => { if (n.value.trim()) { olSend({ t: 'pinv', to: n.value.trim() }); n.value = '' } } }
      const ol = b.querySelector('#pOLeave'); if (ol) ol.onclick = () => { olSend({ t: 'pleave' }); OL.party = []; openParty() };
      const l = b.querySelector('#pLeave'); if (l) l.onclick = () => { P0.members = []; P0.heroic = false; partySpawn(); openParty() };
    } });
}
/* coloca os membros no mapa (dungeons e cidade) */
function partySpawn() {
  ALLY = ALLY.filter(a => !a.pm); if (!partyOn() || !P || !MAP || MAP.arena || MAP.inside) return;
  const base = Math.max(STATS.mhp, 100);
  CH.party.members.forEach((m, i) => { const f = findFree(P.x + (i % 2 ? 1 : -1), P.y + 1 + (i >> 1)) || [P.x, P.y]; const C = AR_CLS[m.cls], mhp = Math.round(base * C.hp);
    if (!m.look.cosHat && m.cos && m.cos.chapeu) m.look.cosHat = true;
    ALLY.push(ent({ kind: 'a', pm: 1, cls: m.cls, M: { n: m.name + ' · ' + CLASSES[m.cls].nome }, x: f[0], y: f[1], lvl: CH.lvl, hp: mhp, mhp, spr: { type: 'lpc', img: buildLook(m.cls, m.look) }, scale: 1, cos: m.cos || {}, lastStep: 0, lastAtk: now + rnd(300, 900), spT: now + rnd(3000, 6000), dir: 0, end: Infinity, home: { x: f[0], y: f[1] } })) });
}
/* dano de um membro do grupo: parte do dano do jogador */
function pmHit(a, t, k, col) { if (!t || t.hp <= 0) return; const r = rollDmg(k, { summ: 1 }); dmgMon(t, r.v, { col: col || AR_CLS[a.cls].col, small: 1, ls: false, crit: r.crit }) }
function updParty() {
  if (!partyOn()) return; const inD = MAP && MAP.kind === 'dungeon';
  for (const a of ALLY) { if (!a.pm) continue;
    if (a.moving && now - a.mt >= a.dur) a.moving = false; const C = AR_CLS[a.cls];
    if (a.hp < a.mhp && now - (a.hurtT || 0) > 4000) a.hp = Math.min(a.mhp, a.hp + a.mhp * .002);
    const foes = inD ? MONS.filter(m => !m.dummy && m.hp > 0 && alcanca(m, a, 8)) : [], t = (P.tgt && P.tgt.hp > 0 && !P.tgt.dummy && cheb(P.tgt, a) <= 9 ? P.tgt : null) || foes.sort((p, q) => cheb(a, p) - cheb(a, q))[0];
    if (!a.moving && now - a.lastStep > C.spd) { a.lastStep = now; const dist = cheb(a, P);
      if (dist > 10) { const f = findFree(P.x, P.y); if (f) { a.x = f[0]; a.y = f[1] } }
      else if (t && !alcanca(a, t, C.range)) stepToward(a, t.x, t.y, C.spd * .9);
      else if (!t && dist > 2) stepToward(a, P.x, P.y, C.spd * .9);
      else if (t && C.range > 1 && cheb(a, t) <= 1 && Math.random() < .5) stepToward(a, t.x, t.y, C.spd * .9, true); }
    if (t && alcanca(a, t, C.range) && now - a.lastAtk > C.aspd) { a.lastAtk = now; a.atkT = now; face(a, t);
      if (C.range > 1) { const [x, y] = ecen(a); proj(x, y, t, { style: C.shot, col: C.col, spd: 380, size: 7, onHit: () => pmHit(a, t, .32) }) } else setTimeout(() => pmHit(a, t, .38), 150) }
    if (t && now >= a.spT && vendo(a, t)) { a.spT = now + rnd(6000, 9000); pmSpecial(a, t) }
    if (Math.random() < .00025 && inD) chatPush({ ch: 'grupo', from: a.M.n.split(' · ')[0], t: pick(PT_LINES) });
  }
}
function pmSpecial(a, t) {
  const C = AR_CLS[a.cls], [bx, by] = ecen(a); a.atkT = now;
  if (C.sp === 'whirl') { ring(bx, by + 14, { r: 60, col: C.col, life: 400, w: 6 }); burst(bx, by, { n: 20, col: [C.col, '#fff'], spd: 160, life: 400, size: 6 }); for (const m of MONS) if (!m.dummy && cheb(a, m) <= 1) pmHit(a, m, .9) }
  else if (C.sp === 'fireball') proj(bx, by, t, { style: 'fireball', col: '#ff7a2f', spd: 300, size: 12, onHit: () => { const [x, y] = ecen(t); burst(x, y, { n: 26, col: ['#ff7a2f', '#ffd166', '#fff1a8'], spd: 170, life: 600, size: 8 }); decal(x, y + 8, { r: 30 }); for (const m of MONS) if (!m.dummy && cheb(t, m) <= 1) pmHit(a, m, 1.1, '#ff7a2f') } });
  else if (C.sp === 'volley') for (let i = 0; i < 3; i++) setTimeout(() => { if (t.hp > 0) { const [x, y] = ecen(a); proj(x, y, t, { style: 'arrow', col: '#ffe08a', spd: 460, size: 6, onHit: () => pmHit(a, t, .45) }) } }, i * 140);
  else if (C.sp === 'shield') { P.shield = Math.max(P.shield || 0, STATS.mhp * .12); ring(bx, by + 10, { r: 34, col: '#ffd166', life: 600, w: 5 }); TX.push({ x: bx, y: by - 40, t: 'Escudo no líder!', c: '#ffd166', t0: now, small: 1 }) }
  else if (C.sp === 'heal') { const v = STATS.mhp * .14; P.hp = Math.min(STATS.mhp, P.hp + v); const [x, y] = ecen(P); burst(x, y, { n: 18, col: ['#9dffb0', '#ffffff'], spd: 60, life: 800, size: 6, up: 60 }); TX.push({ x, y: y - 36, t: '+' + fmt(v), c: '#7dff9a', t0: now, small: 1 }); for (const q of ALLY) if (q.pm) q.hp = Math.min(q.mhp, q.hp + q.mhp * .14) }
  else if (C.sp === 'drain') proj(bx, by, t, { style: 'shadow', col: '#b05cff', spd: 300, size: 10, onHit: () => pmHit(a, t, .9, '#b05cff') });
}
/* respostas no chat de grupo */
function partyReply(t) { if (!partyOn()) return; const m = pick(CH.party.members); setTimeout(() => chatPush({ ch: 'grupo', from: m.name, t: /\?$/.test(t) ? pick(['Acho que sim!', 'Não sei não…', 'Bora ver!', 'Com certeza.']) : pick(PT_LINES) }), 700 + Math.random() * 1600) }
/* Modo Heroico: monstros mais fortes */
const makeMon0 = makeMon;
makeMon = function (...args) { const m = makeMon0(...args); if (partyHeroic()) { const n = partySize(), k = 1 + .7 * (n - 1); m.mhp *= k * 1.6; m.hp = m.mhp; m.atk *= 1 + .25 * (n - 1); m.gold *= 1.25; m.xp *= 1.3; m.heroic = 1; if (!m.aura) m.aura = '#ff7ad9' } return m };
