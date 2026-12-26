import '../base.js'; // ordem de carga
import { $, esc, fmt } from '../../core/util.js';
import { saveAcct, ACCT, loadAcct, $set_ACCT, ADM_HASH, sha256, $set_CH, CH } from '../../servicos/conta.js';
import { api, cloudSave, localChars, acctFromCloud, safeRecover } from '../../servicos/nuvem.js';
import { CLASSES } from '../../dados/classes/base.js';
import { $set_CITIZ, MAP, $set_NPCE, $set_MAP, $set_ALLY, $set_MONS, $set_RUN, $set_P, P } from '../../core/estado.js';
import { npcSprite, getCity, buildCityMap } from '../../jogo/mundo/cidades.js';
import { CIDADE_INICIAL } from '../../jogo/mundo/valdoria-principal.js';
import { ent } from '../../jogo/mundo/mapas.js';
import { log, uiCloseAll, openWin, show } from '../base.js';
import { bootChars } from './personagens.js';
import { $set_installEvt, installEvt } from '../janelas/menu.js';
import { onlineStart } from '../../rede/online.js';
import { voltaEntra } from '../hud/barra-zoom-atualizacao.js';
/* ---------------- tela de login ---------------- */
function showcase() {
  if (P || CH || !MAP) {
    $set_CH(null);
    $set_P(null);
    $set_RUN(null);
    $set_MONS([]);
    $set_ALLY([]);
    $set_MAP(null);
    $set_NPCE([]);
    $set_CITIZ([]);
  }
}
/* cidade ao fundo: só a criação de personagem usa */
function fundoCidade() {
  if (!MAP) {
    $set_MAP(buildCityMap(getCity(CIDADE_INICIAL)));
    $set_NPCE(MAP.npcs.map(n => ent({ kind: 'n', ...n, spr: npcSprite(n), n: n.n, role: n.r })));
    $set_CITIZ([]);
  }
}
function bootLogin() {
  showcase();
  show('login');
  installUi();
  $('lOn').hidden = !window.ONLINE;
  $('lOff').hidden = !!window.ONLINE;
  if (!window.ONLINE) {
    const a = loadAcct();
    if (a) $('lUser').value = a.user;
    return;
  }
  $('lCont').hidden = true;
  $('lForms').hidden = false;
  api('me')
    .then(async me => {
      LOGIN_ME = me;
      if (await voltaEntra(me)) return;
      $('lContB').textContent = 'Continuar como ' + me.login;
      $('lCont').hidden = false;
      $('lForms').hidden = true;
    })
    .catch(() => {
      const d = $('atuW');
      if (d) d.remove();
    });
}
let LOGIN_ME = null;
async function enterOnline(me) {
  me = await safeRecover(me);
  acctFromCloud(me);
  if (typeof onlineStart === 'function') onlineStart();
  offerLocalImport();
  bootChars();
}
/* trazer personagens que estavam só neste navegador para a conta do servidor */
function offerLocalImport() {
  const L = localChars().filter(c => !ACCT.chars.some(x => x.id === c.id));
  if (!L.length || ACCT.importAsked) return;
  ACCT.importAsked = 1;
  setTimeout(
    () =>
      openWin(
        'Personagens deste navegador',
        `<p>${L.length > 1 ? `Encontramos ${L.length} personagens que estavam salvos` : 'Encontramos 1 personagem que estava salvo'} só neste navegador. Quer trazer para a sua conta? Assim ${L.length > 1 ? 'eles ficam salvos' : 'ele fica salvo'} no servidor.</p>${L.map((c, i) => `<label class="row"><div><b>${esc(c.name)}</b><small>${CLASSES[c.cls] ? CLASSES[c.cls].nome : c.cls} · nível ${fmt(c.lvl)} · conta local "${esc(c._from)}"</small></div><input type="checkbox" data-li="${i}" checked></label>`).join('')}
    <div class="acts"><button class="gbtn" id="liGo">Trazer para a conta</button><button class="sbtn" data-x>Agora não</button></div>`,
        {
          after: b =>
            (b.querySelector('#liGo').onclick = () => {
              const pick = [...b.querySelectorAll('[data-li]:checked')].map(x => L[+x.dataset.li]);
              for (const c of pick) {
                if (ACCT.chars.length >= 12) break;
                const o = { ...c };
                delete o._from;
                ACCT.chars.push(o);
              }
              saveAcct();
              cloudSave(true);
              uiCloseAll();
              bootChars();
              log(
                `${pick.length > 1 ? pick.length + ' personagens trazidos' : '1 personagem trazido'} para a conta.`,
                'y',
              );
            }),
        },
      ),
    400,
  );
}
function lTab(up) {
  $('fIn').hidden = up;
  $('fUp').hidden = !up;
  $('lTabIn').setAttribute('aria-pressed', !up);
  $('lTabUp').setAttribute('aria-pressed', up);
}
$('lTabIn').onclick = () => lTab(false);
$('lTabUp').onclick = () => lTab(true);
$('lContB').onclick = () => {
  if (LOGIN_ME) enterOnline(LOGIN_ME);
};
$('lOther').onclick = async () => {
  try {
    await api('logout', { method: 'POST' });
  } catch (e) {}
  LOGIN_ME = null;
  $('lCont').hidden = true;
  $('lForms').hidden = false;
};
$('fIn').addEventListener('submit', async e => {
  e.preventDefault();
  $('iErr').textContent = '';
  $('iGo').disabled = true;
  try {
    const me = await api('login', { method: 'POST', body: { id: $('iId').value.trim(), senha: $('iPw').value } });
    $('iPw').value = '';
    await enterOnline(me);
  } catch (er) {
    $('iErr').textContent = er.message;
  }
  $('iGo').disabled = false;
});
$('fUp').addEventListener('submit', async e => {
  e.preventDefault();
  $('uErr').textContent = '';
  if ($('uPw').value !== $('uPw2').value) {
    $('uErr').textContent = 'As senhas não são iguais.';
    return;
  }
  $('uGo').disabled = true;
  try {
    const me = await api('register', {
      method: 'POST',
      body: { email: $('uEm').value.trim(), login: $('uLg').value.trim(), senha: $('uPw').value },
    });
    $('uPw').value = $('uPw2').value = '';
    await enterOnline(me);
    if (me.adm) setTimeout(() => log('Você é o ADM deste servidor (primeira conta criada).', 'p'), 800);
  } catch (er) {
    $('uErr').textContent = er.message;
  }
  $('uGo').disabled = false;
});
/* instalar o jogo como app */
function installUi() {
  const st = matchMedia('(display-mode: standalone)').matches || navigator.standalone,
    ua = navigator.userAgent,
    ios = /iphone|ipad|ipod/i.test(ua),
    and = /Android/i.test(ua),
    win = /Windows/.test(ua) && !and;
  const b = $('lInst'),
    h = $('lInstHelp');
  b.hidden = st;
  h.hidden = true;
  if (st) return;
  const online =
    (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) && window.ONLINE;
  b.onclick = async () => {
    /* Windows: baixa o instalador (.exe) — funciona em qualquer navegador */
    if (win && online) {
      const a = document.createElement('a');
      a.href = '/api/instalador';
      a.download = 'Instalar Reinos de Aldor.exe';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 5000);
      h.hidden = false;
      h.innerHTML =
        '<b>Baixando o instalador…</b><br>1. Abra o arquivo <b>Instalar Reinos de Aldor</b> quando o download terminar.<br>2. Se o navegador perguntar, escolha <b>Manter</b>.<br>3. Se o Windows mostrar “O Windows protegeu o computador”, clique em <b>Mais informações</b> → <b>Executar assim mesmo</b>.<br>Pronto: o jogo ganha um ícone na Área de Trabalho e no Menu Iniciar e abre em janela própria.<br><small>Para remover: Configurações → Aplicativos → Reinos de Aldor → Desinstalar.</small>';
      return;
    }
    /* celular e outros: instalação do próprio navegador */
    if (!(typeof installEvt !== 'undefined' && installEvt) && !ios) {
      b.disabled = true;
      b.textContent = '📲 Preparando…';
      for (let i = 0; i < 30 && !installEvt; i++) await new Promise(r => setTimeout(r, 100));
      b.disabled = false;
      b.textContent = '📲 Instalar o jogo';
    }
    if (typeof installEvt !== 'undefined' && installEvt) {
      installEvt.prompt();
      const r = await installEvt.userChoice;
      $set_installEvt(null);
      if (r && r.outcome === 'accepted') b.hidden = true;
      return;
    }
    h.hidden = false;
    h.innerHTML =
      '<b>Como instalar:</b><br>' +
      (ios
        ? 'No iPhone/iPad, abra o jogo no <b>Safari</b>, toque em <b>Compartilhar</b> (o quadrado com a seta para cima) e depois em <b>Adicionar à Tela de Início</b>.'
        : and
          ? 'No Android: toque no menu <b>⋮</b> do navegador e depois em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).'
          : 'Clique no ícone de instalar no fim da barra de endereço ou procure <b>Instalar</b> no menu do navegador.') +
      '<br><small>Se já estiver instalado, procure “Reinos de Aldor” na tela inicial.</small>';
  };
}
addEventListener('appinstalled', () => {
  const b = document.getElementById('lInst');
  if (b) b.hidden = true;
});
$('lGo').addEventListener('click', async () => {
  const u = $('lUser').value.trim() || 'Aventureiro',
    pw = $('lPass').value;
  let adm = false;
  if (u.toLowerCase() === 'adm123' || pw) {
    let h = '';
    try {
      h = await sha256('aldor:' + u.toLowerCase() + ':' + pw);
    } catch (e) {}
    if (h === ADM_HASH) adm = true;
    else if (u.toLowerCase() === 'adm123') {
      $('lErr').textContent = 'Nome ou senha incorretos.';
      return;
    }
  }
  $('lErr').textContent = '';
  $set_ACCT(loadAcct(u) || { v: 3, user: u, chars: [] });
  ACCT.user = u;
  ACCT.adm = adm || !!ACCT.admFlag;
  $('lPass').value = '';
  saveAcct();
  bootChars();
});
$('lPass').addEventListener('keydown', e => {
  if (e.key === 'Enter') $('lGo').click();
});
$('lUser').addEventListener('keydown', e => {
  if (e.key === 'Enter') $('lGo').click();
});

export { bootLogin, showcase, fundoCidade };
