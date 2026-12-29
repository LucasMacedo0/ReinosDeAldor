import './mapa.js'; // ordem de carga
import { esc } from '../../core/util.js';
import { $set_ACCT, $set_CH, ACCT, saveAcct, CH } from '../../servicos/conta.js';
import { api, cloudFlush, CLOUD } from '../../servicos/nuvem.js';
import { $set_RUN, $set_MAP, $set_P } from '../../core/estado.js';
import { saveCfg, CFG, musicVolume } from '../../motor/audio.js';
import { refreshLook } from '../../jogo/mundo/viagem.js';
import { openCosmetics } from '../../jogo/heroi/cosmeticos.js';
import { GFX, setGfx } from '../../motor/desenho/quadro.js';
import { keyOf, normKey, ACTIONS, ARROWS, $set_REBIND, REBIND, keyLabel } from '../../motor/controles.js';
import { openWin, uiCloseAll, log } from '../base.js';
import { bootLogin } from '../entrada/login.js';
import { bootChars } from '../entrada/personagens.js';
import { openAppearance } from '../entrada/criacao.js';
import { openWardrobe } from './guarda-roupa.js';
import { startTutorial } from '../entrada/tutorial.js';
import { notifToggle } from '../hud/avisos.js';
import { onlineStop } from '../../rede/online.js';
/* =====================================================================
   MENU — configurações, som, atalhos, tutorial, instalar app, créditos
   ===================================================================== */
let installEvt = null;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvt = e;
});
function openMenu() {
  openWin(
    'Menu',
    `<h4>Gráficos</h4><div class="chips" id="oGfx">${[
      ['auto', 'Automático'],
      ['alta', 'Alta'],
      ['media', 'Média'],
      ['baixa', 'Baixa'],
    ]
      .map(([k, n]) => `<button data-gfx="${k}" aria-pressed="${GFX.mode === k}">${n}</button>`)
      .join(
        '',
      )}<button id="oFps" aria-pressed="${GFX.showFps}">Mostrar FPS</button></div><p class="mut" style="margin:4px 0 10px">Agora: ${Math.round(GFX.fps)} FPS · qualidade ${GFX.lvl === 'media' ? 'Média' : GFX.lvl === 'baixa' ? 'Baixa' : 'Alta'}. No Automático o jogo baixa a qualidade sozinho se ficar travando.</p>
  <div class="chips"><button id="oMute" aria-pressed="${CFG.mute}">Sem som</button><button id="oPot" aria-pressed="${CH.set.autoPot}">Poção automática no idle</button><button id="oGear" aria-pressed="${CH.set.gearLook !== false}">Armadura aparece no visual</button><button id="oNotif" aria-pressed="${!!CH.set.notif}">Avisos no celular</button></div>
  <h4>Controles</h4><div class="ctl"><kbd>Clique</kbd><span>Andar, atacar, falar, coletar</span><kbd>${keyLabel(keyOf('up'))}${keyLabel(keyOf('left'))}${keyLabel(keyOf('down'))}${keyLabel(keyOf('right'))} / setas</kbd><span>Andar</span><kbd>${keyLabel(keyOf('sk1'))} a ${keyLabel(keyOf('sk10'))}</kbd><span>Habilidades</span><kbd>${keyLabel(keyOf('potH'))} · ${keyLabel(keyOf('potM'))}</kbd><span>Poções</span><kbd>Alt + direção</kbd><span>Virar sem andar</span><kbd>Shift + clique</kbd><span>Olhar o que é</span></div>
  <div class="acts"><button class="gbtn" id="oKeys">Mudar atalhos de teclado</button><button class="sbtn" id="oTut">Rever tutorial</button>${installEvt ? '<button class="gbtn" id="oInst">Instalar como app</button>' : ''}</div>
  <h4>Conta</h4><div class="acts"><button class="gbtn" id="oRoup">Guarda-roupa</button><button class="gbtn" id="oLook">Aparência</button><button class="gbtn" id="oCos">Cosméticos</button><button class="sbtn" id="oSave">Salvar agora</button>${ACCT && ACCT.online ? `<span class="mut" style="align-self:center">Conta: <b>${esc(ACCT.user)}</b> · salvo no servidor</span>` : ''}<button class="sbtn" id="oChars">Trocar personagem</button><button class="sbtn" id="oOut">Sair da conta</button></div>
`,
    {
      after: b => {
        const q = s => b.querySelector(s);
        b.querySelectorAll('[data-gfx]').forEach(
          x =>
            (x.onclick = () => {
              setGfx(x.dataset.gfx);
              openMenu();
            }),
        );
        q('#oFps').onclick = () => {
          GFX.showFps = !GFX.showFps;
          try {
            localStorage.setItem('aldor-fps', GFX.showFps ? '1' : '0');
          } catch (e) {}
          openMenu();
        };
        q('#oMute').onclick = () => {
          CFG.mute = !CFG.mute;
          musicVolume();
          saveCfg();
          openMenu();
        };
        q('#oPot').onclick = () => {
          CH.set.autoPot = !CH.set.autoPot;
          openMenu();
        };
        q('#oGear').onclick = () => {
          CH.set.gearLook = CH.set.gearLook === false;
          refreshLook();
          openMenu();
        };
        q('#oNotif').onclick = () => notifToggle().then(openMenu);
        q('#oKeys').onclick = openKeys;
        q('#oTut').onclick = () => {
          uiCloseAll();
          startTutorial(true);
        };
        if (q('#oInst'))
          q('#oInst').onclick = async () => {
            installEvt.prompt();
            await installEvt.userChoice;
            installEvt = null;
            openMenu();
          };
        q('#oLook').onclick = () => {
          uiCloseAll();
          openAppearance();
        };
        q('#oCos').onclick = () => openCosmetics();
        q('#oRoup').onclick = () => openWardrobe();
        q('#oSave').onclick = async () => {
          saveAcct();
          if (ACCT && ACCT.online) {
            CLOUD.dirty = true;
            await cloudFlush();
            log(
              CLOUD.dirty ? 'Não foi possível salvar agora. Tentando de novo…' : 'Progresso salvo no servidor.',
              CLOUD.dirty ? 'r' : 'b',
            );
          } else log('Progresso salvo.', 'b');
        };
        q('#oChars').onclick = () => {
          saveAcct();
          uiCloseAll();
          $set_CH(null);
          $set_P(null);
          $set_MAP(null);
          $set_RUN(null);
          bootChars();
        };
        q('#oOut').onclick = async () => {
          saveAcct();
          if (ACCT && ACCT.online) {
            await cloudFlush();
            if (typeof onlineStop === 'function') onlineStop();
            try {
              await api('logout', { method: 'POST' });
            } catch (e) {}
          }
          uiCloseAll();
          $set_CH(null);
          $set_P(null);
          $set_MAP(null);
          $set_RUN(null);
          $set_ACCT(null);
          bootLogin();
        };
      },
    },
  );
}
/* atalhos: clique na ação e aperte a tecla nova */
function openKeys() {
  openWin(
    'Atalhos de teclado',
    `<p class="mut">Clique numa ação e aperte a tecla nova. As setas sempre andam. Esc cancela.</p><div class="keys">${ACTIONS.map(([a, n]) => `<div class="row"><span>${n}</span><button class="kb" data-kb="${a}">${keyLabel(keyOf(a))}</button></div>`).join('')}</div><div class="acts"><button class="sbtn" id="kReset">Voltar ao padrão</button><button class="gbtn" id="kBack">Voltar ao menu</button></div>`,
    {
      after: b => {
        b.querySelectorAll('[data-kb]').forEach(
          x =>
            (x.onclick = () => {
              $set_REBIND(x.dataset.kb);
              x.textContent = 'aperte…';
              x.classList.add('wait');
            }),
        );
        b.querySelector('#kReset').onclick = () => {
          CFG.keys = {};
          saveCfg();
          openKeys();
        };
        b.querySelector('#kBack').onclick = openMenu;
      },
    },
  );
}
addEventListener(
  'keydown',
  e => {
    if (!REBIND) return;
    /* fechou a janela sem escolher: a próxima tecla apertada no jogo (ou no chat) virava o atalho */
    if (document.getElementById('win').hidden || !document.querySelector('#winB .kb.wait'))
      return void $set_REBIND(null);
    e.preventDefault();
    e.stopImmediatePropagation();
    const a = REBIND;
    $set_REBIND(null);
    if (e.key !== 'Escape' && !ARROWS[e.key]) {
      const k = normKey(e.key);
      for (const [o] of ACTIONS) if (o !== a && normKey(keyOf(o) || '') === k) CFG.keys[o] = '';
      CFG.keys[a] = k;
      saveCfg();
    }
    openKeys();
  },
  true,
);

export { installEvt, openMenu, openKeys };
export function $set_installEvt(v) {
  return (installEvt = v);
}
export function $set_openMenu(v) {
  return (openMenu = v);
}
