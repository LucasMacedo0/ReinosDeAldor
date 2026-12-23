/* ---------------- seleção de personagem ---------------- */
let selChar = 0, pvT = 0;
function bootChars() {
  showcase(); show('chars'); $('cAcc').textContent = ACCT.user;
  const L = ACCT.chars; L.forEach(trocaTraje);
  $('cList').innerHTML = L.length ? L.map((c, i) => `<button class="cc${i === selChar ? ' on' : ''}" data-i="${i}"><canvas width="96" height="96" data-c="${i}"></canvas><div><b>${esc(c.name)}</b><span>${CLASSES[c.cls].nome} · ${CLASSES[c.cls].specs.find(s => s.id === c.spec).n}</span><span class="lv">Nível ${fmt(c.lvl)}</span></div></button>`).join('') : '<p class="mut">Nenhum personagem ainda. Crie o seu primeiro herói!</p>';
  $('cRec').hidden = !ACCT.online; $('cPlay').disabled = !L.length; $('cDel').disabled = !L.length;
  L.forEach((c, i) => { const cnv = document.querySelector(`canvas[data-c="${i}"]`); if (cnv) { cnv._img = i === selChar ? folhaDe(c.cls, effLook(c)) : buildLook(c.cls, c.look) } });   // o herói escolhido já fica pronto aqui: entrar no jogo não espera
}
$('cList').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; selChar = +b.dataset.i; bootChars() });
$('cList').addEventListener('dblclick', e => { if (e.target.closest('[data-i]')) $('cPlay').click() });
$('cNew').addEventListener('click', () => { if (ACCT.chars.length >= 8) { alertWin('Limite de 8 personagens por conta.'); return } bootCreate() });
$('cPlay').addEventListener('click', () => { const c = ACCT.chars[selChar]; if (c) enterGame(c) });
$('cDel').addEventListener('click', () => {
  const c = ACCT.chars[selChar]; if (!c) return;
  openWin('Excluir personagem', `<p>Excluir <b>${esc(c.name)}</b> (nível ${fmt(c.lvl)}) ${ACCT.online ? '— se mudar de ideia, use <b>Recuperar personagem</b> nesta tela.' : ' para sempre? Isso não pode ser desfeito.'}</p><div class="acts"><button class="gbtn red" id="delY">Excluir</button><button class="sbtn" data-x>Cancelar</button></div>`, { after: b => b.querySelector('#delY').onclick = () => { ACCT.chars.splice(selChar, 1); selChar = 0; if (ACCT.online) CLOUD.del.push(c.id); saveAcct(); cloudSave(true); uiCloseAll(); bootChars() } });
});
$('cBack').addEventListener('click', async () => { if (ACCT && ACCT.online) { await cloudFlush(); if (typeof onlineStop === 'function') onlineStop() } bootLogin() });
$('cRec').addEventListener('click', () => openRestore());
function alertWin(t) { openWin('Aviso', `<p>${t}</p><div class="acts"><button class="gbtn" data-x>Ok</button></div>`) }
