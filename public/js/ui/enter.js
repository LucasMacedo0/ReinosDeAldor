/* ---------------- entrar no jogo ---------------- */
async function enterGame(c, volta) {
  CH = fixChar(c); ACCT.last = c.id; rollMissions(CH); calcStats(CH);
  $('log').innerHTML = ''; show('game'); P = null;
  const off = offlineGains(); await enterCity(volta && volta.at, volta && volta.city);
  setNpcList(); uiSkills(); uiMode(); if (typeof olHello === 'function' && window.ONLINE) { onlineStart(); olHello() }
  log(`Bem-vindo a Aldor, ${CH.name}!`, 'b');
  if (CH._mback) { log(`As montarias saíram do jogo. Você recebeu ${fmt(CH._mback)} fichas de volta.`, 'y'); delete CH._mback }
  if (CH._wback) { log(`A roda mudou: os nódulos menores aceitam muito mais pontos. Os seus ${fmt(CH._wback)} pontos do meio voltaram para você distribuir.`, 'y'); delete CH._wback }
  if (CH._trf) { log(`Os trajes da sua classe foram trocados por 12 novos. Você recebeu ${fmt(CH._trf)} fichas de volta.`, 'y'); delete CH._trf }
  if (CH.login && !CH.login.claimed) log('Recompensa de login disponível em Missões!', 'y');
  if (isXmas()) log('Evento de Natal ativo! Fale com o Noel na praça.', 'p');
  if (off) showOffline(off);
  uiStory(); storyEvent('check');
  if (CH.tut == null) { if (CH.lvl <= 2 && !Object.keys(CH.dung).length) setTimeout(() => startTutorial(), 800); else CH.tut = TUT.length } else if (CH.tut < TUT.length) startTutorial();
}
function offlineGains() {
  const id = CH.idle, el = Math.min(12 * 3600e3, RELOGIO.agora() - (CH.lastSeen || RELOGIO.agora()));
  if (!id && CH.afkMine && el >= 60e3 && typeof afkMineRate === 'function') { const got = afkMineRate().map(([m, n]) => [m, Math.floor(n * .35 * el / 3600e3)]).filter(([, n]) => n > 0); for (const [m, n] of got) CH.mats[m] = (CH.mats[m] || 0) + n; const pr = CH.prof.min; pr.x += Math.floor(el / 3000); while (pr.x >= profXp(pr.l)) { pr.x -= profXp(pr.l); pr.l++ } return { el, mine: got } }
  if (!id || el < 60e3) return null; const d = DUNGEONS.find(x => x.id === id.id); if (!d) return null;
  const floor = id.floor, L = d.evento && d.evento.escala ? CH.lvl : d.nivel + (floor - 1) * (d.nivelPorAndar || 1), S = calcStats(CH);
  const avgKey = d.monstros[0], st = monStats(avgKey, L, false);
  const dps = S.atk * danoRoda(S, { tag: CH.spec }) * (1 + S.crit / 100 * S.critDmg / 100) * 1000 / S.aspd * 2.2, hit = Math.max(1, st.mhp / Math.max(1, dps - st.def));
  const tk = (hit + 1.5) * 1000, kills = Math.floor(el / tk * .6), B = S.B;
  if (kills < 1) return null;
  const gold = kills * st.gold * (1 + B.gold / 100), xpRaw = kills * st.xp * (1 + B.xp / 100);
  const nItems = Math.min(40, Math.floor(kills * .055 * (1 + B.mf / 200))), items = [];
  let sold = 0, frags = 0; for (let i = 0; i < nItems; i++) { const it = genItem(L, CH.cls, { mf: B.mf }); const [a, v] = handleLoot(it, 1); if (a === 'sold') sold += v; else if (a === 'frag') frags += v; else items.push(it) }
  const lv0 = CH.lvl; CH.gold += gold + sold; CH.kills += kills; track('kill', kills);
  let xp = 0; for (let k = 0; k < 60; k++) { const g = xpRaw / 60 * xpPenalty(L, CH.lvl); xp += g; CH.xp += g; while (CH.xp >= xpFor(CH.lvl) && CH.lvl < MAXLVL) { CH.xp -= xpFor(CH.lvl); CH.lvl++ } }
  return { el, d, floor, kills, gold: gold + sold, xp, items, frags, lv: CH.lvl - lv0 };
}
function showOffline(o) {
  const h = Math.floor(o.el / 3600e3), m = Math.floor(o.el % 3600e3 / 60e3);
  if (o.mine) { openWin('Enquanto você estava fora…', `<p>Seu herói ficou minerando na pedreira por <b>${h ? h + ' h ' : ''}${m} min</b>.</p>${o.mine.map(([k, n]) => `<div class="row"><div>${MATS[k].n}</div><b>+${fmt(n)}</b></div>`).join('')}<div class="acts"><button class="gbtn" id="offM">Continuar minerando</button><button class="sbtn" data-x>Parar</button></div>`, { after: b => { b.querySelector('#offM').onclick = () => startAfkMine(); b.querySelector('[data-x]').addEventListener('click', () => CH.afkMine = null) } }); return }
  openWin('Enquanto você estava fora…', `<p>Seu herói ficou farmando em <b>${esc(o.d.nome)}</b> (andar ${o.floor}) por <b>${h ? h + ' h ' : ''}${m} min</b>.</p>
  <div class="stats3"><div><b>${fmt(o.kills)}</b><span>monstros</span></div><div><b class="gold">${fmt(o.gold)}</b><span>ouro</span></div><div><b class="xp">${fmt(o.xp)}</b><span>experiência</span></div></div>
  ${o.frags ? `<p>Itens desmontados: <b>+${fmt(o.frags)} Fragmentos Arcanos</b></p>` : ''}${o.lv ? `<p class="rew">Você subiu ${fmt(o.lv)} níveis! Agora está no nível ${fmt(CH.lvl)}.</p>` : ''}
  ${o.items.length ? `<h4>Itens encontrados</h4><div class="igrid">${o.items.slice(0, 24).map(itemCell).join('')}</div>` : ''}
  <p class="mut">O ganho offline vai até 12 horas e rende 60% do ritmo normal.</p>
  <div class="acts"><button class="gbtn" id="offGo">Voltar para a dungeon</button><button class="sbtn" data-x>Ficar na cidade</button></div>`, { after: b => b.querySelector('#offGo').onclick = () => { uiCloseAll(); startRun(o.d, o.floor, 'idle') } });
}
