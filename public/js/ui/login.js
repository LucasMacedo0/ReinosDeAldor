/* ---------------- tela de login ---------------- */
function showcase() { if (!MAP || MAP.kind !== 'city' || P) { CH = null; P = null; RUN = null; MONS = []; ALLY = []; MAP = buildCityMap(getCity('aurora')); NPCE = MAP.npcs.map(n => ent({ kind: 'n', ...n, spr: npcSprite(n), n: n.n, role: n.r })); CITIZ = [] } }
function bootLogin() {
  showcase(); show('login'); installUi();
  $('lOn').hidden = !window.ONLINE; $('lOff').hidden = !!window.ONLINE;
  if (!window.ONLINE) { const a = loadAcct(); if (a) $('lUser').value = a.user; return }
  $('lCont').hidden = true; $('lForms').hidden = false;
  api('me').then(me => { LOGIN_ME = me; $('lContB').textContent = 'Continuar como ' + me.login; $('lCont').hidden = false; $('lForms').hidden = true }).catch(() => { });
}
let LOGIN_ME = null;
function enterOnline(me) { acctFromCloud(me); if (typeof onlineStart === 'function') onlineStart(); offerLocalImport(); bootChars() }
/* trazer personagens que estavam só neste navegador para a conta do servidor */
function offerLocalImport() {
  const L = localChars().filter(c => !ACCT.chars.some(x => x.id === c.id)); if (!L.length || ACCT.importAsked) return; ACCT.importAsked = 1;
  setTimeout(() => openWin('Personagens deste navegador', `<p>Encontramos ${L.length} personagem(ns) que estavam salvos só neste navegador. Quer trazer para a sua conta? Assim eles ficam salvos no servidor.</p>${L.map((c, i) => `<label class="row"><div><b>${esc(c.name)}</b><small>${CLASSES[c.cls] ? CLASSES[c.cls].nome : c.cls} · nível ${fmt(c.lvl)} · conta local "${esc(c._from)}"</small></div><input type="checkbox" data-li="${i}" checked></label>`).join('')}
    <div class="acts"><button class="gbtn" id="liGo">Trazer para a conta</button><button class="sbtn" data-x>Agora não</button></div>`, { after: b => b.querySelector('#liGo').onclick = () => {
      const pick = [...b.querySelectorAll('[data-li]:checked')].map(x => L[+x.dataset.li]); for (const c of pick) { if (ACCT.chars.length >= 12) break; const o = { ...c }; delete o._from; ACCT.chars.push(o) } saveAcct(); cloudSave(true); uiCloseAll(); bootChars(); log(`${pick.length} personagem(ns) trazidos para a conta.`, 'y') } }), 400);
}
function lTab(up) { $('fIn').hidden = up; $('fUp').hidden = !up; $('lTabIn').setAttribute('aria-pressed', !up); $('lTabUp').setAttribute('aria-pressed', up) }
$('lTabIn').onclick = () => lTab(false); $('lTabUp').onclick = () => lTab(true);
$('lContB').onclick = () => { if (LOGIN_ME) enterOnline(LOGIN_ME) };
$('lOther').onclick = async () => { try { await api('logout', { method: 'POST' }) } catch (e) { } LOGIN_ME = null; $('lCont').hidden = true; $('lForms').hidden = false };
$('fIn').addEventListener('submit', async e => { e.preventDefault(); $('iErr').textContent = ''; $('iGo').disabled = true;
  try { const me = await api('login', { method: 'POST', body: { id: $('iId').value.trim(), senha: $('iPw').value } }); $('iPw').value = ''; enterOnline(me) } catch (er) { $('iErr').textContent = er.message } $('iGo').disabled = false });
$('fUp').addEventListener('submit', async e => { e.preventDefault(); $('uErr').textContent = '';
  if ($('uPw').value !== $('uPw2').value) { $('uErr').textContent = 'As senhas não são iguais.'; return } $('uGo').disabled = true;
  try { const me = await api('register', { method: 'POST', body: { email: $('uEm').value.trim(), login: $('uLg').value.trim(), senha: $('uPw').value } }); $('uPw').value = $('uPw2').value = ''; enterOnline(me); if (me.adm) setTimeout(() => log('Você é o ADM deste servidor (primeira conta criada).', 'p'), 800) } catch (er) { $('uErr').textContent = er.message } $('uGo').disabled = false });
/* instalar o jogo como app */
function installUi() {
  const st = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const b = $('lInst'), h = $('lInstHelp'); b.hidden = st; h.hidden = true; if (st) return;
  b.onclick = async () => {
    if (!(typeof installEvt !== 'undefined' && installEvt) && !ios) { b.disabled = true; b.textContent = '📲 Preparando…'; for (let i = 0; i < 30 && !installEvt; i++) await new Promise(r => setTimeout(r, 100)); b.disabled = false; b.textContent = '📲 Instalar o jogo' }   // o navegador pode liberar a instalação alguns segundos depois de abrir
    if (typeof installEvt !== 'undefined' && installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; installEvt = null; if (r && r.outcome === 'accepted') b.hidden = true; return }
    const ua = navigator.userAgent, edge = /Edg\//.test(ua), and = /Android/i.test(ua), embed = /Claude\//.test(ua);
    h.hidden = false; h.innerHTML = '<b>Como instalar:</b><br>' + (ios ? 'No iPhone/iPad (Safari): toque em <b>Compartilhar</b> (o quadrado com a seta para cima) e depois em <b>Adicionar à Tela de Início</b>.'
      : embed ? 'Este navegador não instala apps. Abra o endereço do jogo no <b>Edge</b> ou no <b>Chrome</b> e aperte de novo em Instalar.'
      : and ? 'No Android: toque no menu <b>⋮</b> do navegador e depois em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).'
      : edge ? 'No Edge: clique nos <b>três pontinhos (…)</b> no canto de cima → <b>Aplicativos</b> → <b>Instalar Reinos de Aldor</b>. Ou clique no ícone de app que aparece no fim da barra de endereço.'
      : 'No Chrome: clique no <b>ícone de instalar</b> no fim da barra de endereço (um monitor com uma seta) ou no menu <b>⋮</b> → <b>Transmitir, salvar e compartilhar</b> → <b>Instalar página como app</b>.')
      + '<br><small>Se já estiver instalado, procure “Reinos de Aldor” no menu Iniciar ou na área de trabalho.</small>'
      + (/Windows/.test(ua) && !embed && location.protocol === 'https:' ? '<br><button class="sbtn" id="lShort" style="margin-top:8px;width:100%">⬇ Baixar atalho para a área de trabalho</button>' : '');
    const sc = $('lShort'); if (sc) sc.onclick = () => {   // atalho do Windows (.url): abre o jogo no navegador com o ícone do Aldor
      const o = location.origin, txt = `[InternetShortcut]\r\nURL=${o}/\r\nIconFile=${o}/assets/icons/aldor.ico\r\nIconIndex=0\r\n`;
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/internet-shortcut' })); a.download = 'Reinos de Aldor.url'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 1000);
      h.innerHTML += '<br><small>Pronto! Arraste o arquivo <b>Reinos de Aldor</b> dos Downloads para a área de trabalho e abra com dois cliques.</small>';
    };
  };
}
addEventListener('appinstalled', () => { const b = document.getElementById('lInst'); if (b) b.hidden = true });
$('lGo').addEventListener('click', async () => {
  const u = $('lUser').value.trim() || 'Aventureiro', pw = $('lPass').value;
  let adm = false;
  if (u.toLowerCase() === 'adm123' || pw) {
    let h = ''; try { h = await sha256('aldor:' + u.toLowerCase() + ':' + pw) } catch (e) { }
    if (h === ADM_HASH) adm = true; else if (u.toLowerCase() === 'adm123') { $('lErr').textContent = 'Senha incorreta para a conta ADM.'; return }
  }
  $('lErr').textContent = '';
  ACCT = loadAcct(u) || { v: 3, user: u, chars: [] }; ACCT.user = u; ACCT.adm = adm || !!ACCT.admFlag; $('lPass').value = ''; saveAcct(); bootChars();
});
$('lPass').addEventListener('keydown', e => { if (e.key === 'Enter') $('lGo').click() });
$('lUser').addEventListener('keydown', e => { if (e.key === 'Enter') $('lGo').click() });
