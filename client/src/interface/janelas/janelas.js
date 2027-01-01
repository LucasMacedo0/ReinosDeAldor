import '../../jogo/mundo/dona-lia.js'; // ordem de carga
import { encomenda, reabre } from '../../rede/livro.js';
import { irAte, puxar } from '../../jogo/eventos/puxar.js';
import { $, cheb, clamp, esc, fmt, isXmas, pl } from '../../core/util.js';
import { RELOGIO } from '../../core/relogio.js';
import { faltaDia } from '../../compartilhado/dias.js';
import { calcStats, power } from '../../regras/atributos.js';
import { statLine } from '../../regras/itens.js';
import { CH, saveAcct, $set_ACCT, $set_CH, ACCT } from '../../servicos/conta.js';
import { api, cloudFlush, CLOUD } from '../../servicos/nuvem.js';
import { missionReward, rollMissions, track } from '../../regras/missoes.js';
import { CLASSES, STAT_NAMES } from '../../dados/classes/base.js';
import { PET_EVOLVE, petFeedCost, RARITIES, PETS, LOGIN_REWARDS, profXp, RECIPES, MATS } from '../../dados/itens.js';
import { STORY } from '../../dados/historia.js';
import { rarAte } from '../../dados/dungeons/niveis.js';
import { P, $set_goal, MAP, NPCE, now, PET, $set_RUN, $set_MAP, $set_P } from '../../core/estado.js';
import { sfx, saveCfg, musicVolume, CFG } from '../../motor/audio.js';
import { ensureSprites } from '../../motor/carregador.js';
import { armaDe } from '../../motor/personagem/armas.js';
import { hexA, FXP } from '../../motor/efeitos/particulas.js';
import { findPath } from '../../jogo/mundo/mapas.js';
import { openMines } from '../../jogo/dungeon/minas.js';
import { refreshLook } from '../../jogo/mundo/viagem.js';
import { findFree } from '../../jogo/combate/monstros.js';
import { giveGem } from '../../jogo/heroi/saque.js';
import { toggleAtk, toggleSeguir } from '../../jogo/heroi/movimento.js';
import { openMacro, MACRO } from '../../jogo/combate/macro.js';
import { petForm, petName, spawnPet, petStage } from '../../jogo/pets/aliados.js';
import {
  petSprite,
  PET_NV,
  petItN,
  petItens,
  petVenda,
  petCusto,
  PET_MAX,
  petDrop,
  petBau,
  PET_SL,
  petBonus,
  petAtkPct,
  petDano,
  PET_REF,
  petItV,
  petItB,
  petItI,
  petKeys,
} from '../../jogo/pets/equipamento.js';
import { $set_openCosmetics, openCosmetics } from '../../jogo/heroi/cosmeticos.js';
import { AR_CLS } from '../../jogo/combate/arena.js';
import {
  openParty,
  partyOn,
  PARTY_MAX,
  hireCost,
  partyXpMul,
  partySize,
  partyData,
  $set_openParty,
} from '../../jogo/heroi/grupo.js';
import { story, storyStep } from '../../jogo/heroi/historia.js';
import { LIMITE, GFX, setGfx } from '../../motor/desenho/quadro.js';
import { UPS, setUps } from '../../motor/desenho/nitido.js';
import { walkToNpc, keyOf, keyLabel } from '../../motor/controles.js';
import { INV_MAX } from './mochila.js';
import { ic, openWin, uiCloseAll, log, $set_uiCloseAll, $set_show, show, $set_openWin } from '../base.js';
import { bootLogin } from '../entrada/login.js';
import { alertWin, bootChars } from '../entrada/personagens.js';
import { openAppearance, drawPreview } from '../entrada/criacao.js';
import { dispensa, contrata, durTxt } from '../../servicos/progresso-offline.js';
import { openMore, $set_openMore, miniMarks } from '../hud/hud.js';
import { openSkills } from './habilidades.js';
import { openMissions, $set_openMissions } from './missoes.js';
import { openPets, openPetSell, petThumb, $set_openPets } from './pets.js';
import { openProf, $set_openProf } from './profissoes.js';
import { openMap, $set_openMap } from './mapa.js';
import { openMenu, $set_installEvt, installEvt, openKeys, $set_openMenu } from './menu.js';
import { $set_openWardrobe, openWardrobe } from './guarda-roupa.js';
import { openTravel } from './viagem.js';
import { openFishLog } from './pesca.js';
import { openStory } from './historia.js';
import { startTutorial } from '../entrada/tutorial.js';
import { notifToggle } from '../hud/avisos.js';
import { olSend, OL, onlineStop } from '../../rede/online.js';
import { openGift, openEmotes, openFriends, needNet, qkDots, SOC, $set_qkDots } from '../../rede/social.js';
import { openPartidas } from '../../rede/partidas.js';
import { openLado } from '../../jogo/pets/lados.js';
import { saltaPara } from '../../jogo/mundo/castelos.js';
import { layPadrao, layEdita, layGet, LAY, ehCel } from '../hud/arranjo.js';
import { icHD } from './brasoes.js';
import { openGuilda } from './guilda.js';
import { openRanks } from './ranking.js';
import { tpEv } from '../../jogo/temporada/avisos.js';
/* =====================================================================
   JANELAS NOVAS (v46) — moldura com medalhão, barra de cima com todos os
   botões, e as telas de Menu, Visual, Profissões, Missões, Pets, Grupo e
   Mapa refeitas. O estilo fica em css/v46.css.
   ===================================================================== */
/* ---------- medalhão com o ícone de cada janela ---------- */
const WIN_ICO = [
  [/guilda/i, 'castle'],
  [/^rank/i, 'trophy-cup'],
  [/^mochila|venda|saque|desmonte/i, 'backpack'],
  [/^roda|especializa/i, 'star-swirl'],
  [/^habilidade/i, 'spell-book'],
  [/^miss/i, 'scroll-unfurled'],
  [/^pets|frida/i, 'paw'],
  [/^profiss|alquimia|cozinha/i, 'mining'],
  [/^mapa/i, 'treasure-map'],
  [/^portal|viagem/i, 'magic-portal'],
  [/dungeon/i, 'dungeon-gate'],
  [/arena|pvp|duelo|vit.ria|derrota/i, 'crossed-sabres'],
  [/grupo/i, 'triple-yin'],
  [/raide|batalha|partida/i, 'crossed-swords'],
  [/amigo|conversa/i, 'heart-plus'],
  [/emote/i, 'sparkles'],
  [/presente|c.digo de/i, 'present'],
  [/macro/i, 'sands-of-time'],
  [/visual|guarda|cosm/i, 'angel-outfit'],
  [/^menu|atalhos/i, 'star-medal'],
  [/forja/i, 'anvil-impact'],
  [/mina/i, 'ore'],
  [/joal|gema/i, 'cut-diamond'],
  [/hist.ria|cap.tulo/i, 'scroll-unfurled'],
  [/pesca|vara|peixe/i, 'fishing-pole'],
  [/denunc/i, 'shouting'],
  [/aviso|confirm/i, 'star-medal'],
  [/loja|suprimento|equipamento/i, 'shop'],
  [/casa|m.veis/i, 'house'],
  [/cassino|roleta|dados/i, 'dice-six-faces-six'],
];
{
  const o0 = openWin;
  $set_openWin(function (t, h, o = {}) {
    const p = String(t)
        .replace(/<[^>]+>/g, '')
        .trim(),
      m = o.ico || (WIN_ICO.find(q => q[0].test(p)) || [])[1];
    const r = o0(m && !/<i class="pi/.test(t) ? `<span class="wmed">${icHD(m)}</span><span>${t}</span>` : t, h, o);
    $('win').dataset.w = o.id || '';
    if (o.cls) $('win').classList.add(...o.cls.split(' '));
    return r;
  });
}
/* ---------- barra de cima: os ícones que ficavam ao lado do mapa agora estão aqui, do mesmo tamanho ---------- */
(function () {
  const L = [
    ['raide', 'crossed-swords', 'Raide e 5×5', () => openPartidas()],
    ['guilda', 'castle', 'Guilda', () => openGuilda()],
    ['ranks', 'trophy-cup', 'Ranks', () => openRanks()],
    ['friends', 'heart-plus', 'Amigos', () => openFriends()],
    ['emote', 'sparkles', 'Emotes', () => openEmotes()],
    ['visual', 'angel-outfit', 'Visual', () => openVisual()],
    ['gift', 'present', 'Presente', () => openGift()],
    ['macro', 'sands-of-time', 'Macro', () => openMacro()],
    ['atk', 'broadsword', 'Ataque', () => toggleAtk()],
    ['seguir', 'sprint', 'Seguir', () => toggleSeguir()],
  ];
  const at = document.querySelector('#top [data-m=more]');
  for (const [k, i, n, f] of L) {
    const b = document.createElement('button');
    b.className = 'tb frame';
    b.dataset.m = k;
    b.setAttribute('aria-label', n);
    b.innerHTML = `<span data-i="${i}">${ic(i)}</span><span class="lb">${n}</span><i class="dot" hidden></i>`;
    b.onclick = f;
    at.before(b);
  }
  const qk0 = qkDots;
  $set_qkDots(function () {
    qk0();
    const q = k => document.querySelector(`#top [data-m=${k}]`),
      d = q('friends').querySelector('.dot');
    d.hidden = !SOC.asks;
    q('macro').classList.toggle('on', !!(CH && MACRO.on));
    q('macro').title = `Macro ${MACRO.on ? 'ligado' : 'desligado'} (${keyLabel(keyOf('macro'))})`;
    if (CH) {
      const on = CH.set.autoAtk !== false,
        a = q('atk');
      a.classList.toggle('on', on);
      a.classList.toggle('desl', !on);
      {
        const sg = CH.set.seguir !== false,
          z = q('seguir');
        z.classList.toggle('on', sg);
        z.classList.toggle('desl', !sg);
        z.title = `Seguir o alvo ${sg ? 'ligado' : 'desligado'} (${keyLabel(keyOf('seguir'))})`;
      }
      a.title = `Ataque básico ${on ? 'ligado' : 'desligado'} (${keyLabel(keyOf('atk'))})`;
    }
  });
  if (innerWidth > 760) delete LAY.P.qk;
  const alt = () => {
    const r = $('top').getBoundingClientRect();
    if (r.height)
      document.documentElement.style.setProperty(
        '--topb',
        Math.round(layGet('top').ax ? 8 : r.bottom - $('view').getBoundingClientRect().top + 6) + 'px',
      );
  };
  new ResizeObserver(alt).observe($('top'));
  const s0 = show;
  $set_show(function (s) {
    s0(s);
    if (s === 'game') {
      qkDots();
      setTimeout(alt, 50);
    }
  });
})();
const barra = (v, m, txt, c) =>
  `<div class="nb"${c ? ` style="--c:${c}"` : ''}><i style="width:${clamp((100 * v) / m, 0, 100)}%"></i><span>${txt ?? `${fmt(v)} / ${fmt(m)}`}</span></div>`;
const matIc = k => ic(MATS[k].i);
/* ---------- MENU ---------- */
let menuTab = 'jogo';
/* senha e aparelhos (v193) */
function openSeguranca() {
  const campo = (id, t, ac) =>
    `<label for="${id}">${t}</label><input id="${id}" class="inp" type="password" maxlength="128" autocomplete="${ac}" style="width:100%;margin:4px 0 10px">`;
  openWin(
    'Segurança da conta',
    `<p class="mut">Nunca passe a sua senha para ninguém. Quem cuida do jogo não pede senha.</p>
    <h4>Trocar a senha</h4>${campo('sgA', 'Senha atual', 'current-password')}${campo('sgN', 'Senha nova', 'new-password')}${campo('sgR', 'Senha nova outra vez', 'new-password')}
    <p class="lerr" id="sgE" role="alert"></p><div class="acts"><button class="gbtn" id="sgT">Trocar a senha</button></div>
    <h4>Outros aparelhos</h4><p class="mut">Entrou num computador que não é seu, ou desconfia que alguém usa a sua conta? Tire todos os outros de uma vez. Este continua dentro.</p><div class="acts"><button class="sbtn" id="sgS">Sair dos outros aparelhos</button></div>`,
    {
      after: b => {
        const v = i => b.querySelector(i).value,
          e = b.querySelector('#sgE'),
          fora = n =>
            n
              ? `${pl(n, 'outro aparelho saiu', 'outros aparelhos saíram')} da conta.`
              : 'Nenhum outro aparelho estava na conta.';
        b.querySelector('#sgT').onclick = async x => {
          e.textContent = '';
          if (v('#sgN') !== v('#sgR')) return void (e.textContent = 'As senhas novas não são iguais.');
          x.target.disabled = true;
          try {
            const r = await api('senha', { method: 'POST', body: { atual: v('#sgA'), nova: v('#sgN') } });
            alertWin('Senha trocada. ' + fora(r.n));
          } catch (er) {
            e.textContent = er.message;
            x.target.disabled = false;
          }
        };
        b.querySelector('#sgS').onclick = async x => {
          x.target.disabled = true;
          try {
            alertWin(fora((await api('sairtodos', { method: 'POST' })).n));
          } catch (er) {
            e.textContent = er.message;
          }
          x.target.disabled = false;
        };
      },
    },
  );
}
$set_openMenu(function (tab) {
  if (typeof tab === 'string') menuTab = tab;
  const liga = (id, n, on, d) =>
      `<button class="nop" id="${id}" role="switch" aria-checked="${!!on}"><span><b>${n}</b>${d ? `<small>${d}</small>` : ''}</span><i></i></button>`,
    atl = (i, n, d, id, v = '') =>
      `<button class="ncard ${v}" id="${id}">${ic(i)}<b>${n}</b>${d ? `<small>${d}</small>` : ''}</button>`;
  const T = {
    jogo: ['star-medal', 'Jogo'],
    graficos: ['sparkles', 'Gráficos'],
    som: ['shouting', 'Som e avisos'],
    controles: ['fist', 'Controles'],
    conta: ['crown', 'Conta'],
  };
  const B = {
    jogo: `<h4>Ir para</h4><div class="ngrid">${atl('angel-outfit', 'Visual', 'trajes, asas, rosto', 'mVis')}${atl('scroll-unfurled', 'Missões', 'prêmios do dia', 'mQue')}${atl('treasure-map', 'Mapa', 'ir até um lugar', 'mMap')}${atl('sands-of-time', 'Macro', 'lutar sozinho', 'mMac')}${atl('present', 'Presente', 'usar um código', 'mGif')}${atl('fishing-pole', 'Pesca', 'peixes que pegou', 'mFis')}</div><h4>Durante a luta</h4>${liga('oPot', 'Poção automática no modo idle', CH.set.autoPot, 'Usa sozinho quando a vida ou a mana estão baixas')}${liga('oAtk', 'Ataque básico automático', CH.set.autoAtk !== false, `Tecla ${keyLabel(keyOf('atk'))}`)}${liga('oGear', 'Armadura aparece no visual', CH.set.gearLook !== false)}`,
    graficos: `<div class="nstat"><b>${Math.round(GFX.fps)}</b><span>quadros por segundo<small>qualidade ${{ media: 'Média', baixa: 'Baixa', alta: 'Alta' }[GFX.lvl]}</small></span></div><h4>Qualidade</h4><div class="nseg">${[
      ['auto', 'Automático'],
      ['alta', 'Alta'],
      ['media', 'Média'],
      ['baixa', 'Baixa'],
    ]
      .map(([k, n]) => `<button data-gfx="${k}" aria-pressed="${GFX.mode === k}">${n}</button>`)
      .join(
        '',
      )}</div>${LIMITE.ms ? '<p><b>O aparelho está segurando o jogo em 30 FPS.</b> Desligue a economia de bateria (no iPhone: Ajustes, Bateria, Modo Pouca Energia).</p>' : ''}<p class="mut">No Automático, o jogo baixa a qualidade se começar a travar. Em computador mais simples, use Média ou Baixa.</p><h4>Upscaling</h4><div class="nseg">${[
      ['auto', 'Automático'],
      ['on', 'Ligado'],
      ['off', 'Desligado'],
    ]
      .map(([k, n]) => `<button data-ups="${k}" aria-pressed="${UPS.modo === k}">${n}</button>`)
      .join(
        '',
      )}</div><p class="mut">Desenha o mundo menor e aumenta com nitidez, para ganhar quadros. No Automático só entra se o jogo estiver lento e só fica se ajudar. ${UPS.on ? '<b>Está funcionando agora.</b>' : UPS.ruim ? 'Este aparelho não consegue usar.' : ''}</p>${liga('oFps', 'Mostrar os quadros por segundo', GFX.showFps)}<h4>Painéis na tela</h4><div class="acts"><button class="sbtn" id="oLay">Mover e mudar o tamanho</button><button class="sbtn" id="oLayP">Voltar ao padrão</button></div>`,
    som: `${liga('oMute', 'Som e música', !CFG.mute)}${liga('oNotif', 'Avisos no celular', CH.set.notif, 'Avisa quando o modo idle termina e quando há invasão')}`,
    controles: `<div class="nkeys">${(ehCel()
      ? [
          ['Direcional', 'Arraste para andar em qualquer direção'],
          ['Chão', 'Toque para ir até lá'],
          ['Monstro ou pessoa', 'Toque para atacar ou falar'],
          ['Habilidade', 'Toque para usar, segure para ver o que faz'],
          ['Ampulheta', 'Liga e desliga o macro'],
          ['Espada', 'Liga e desliga o ataque automático'],
          ['Mensagens', 'Toque nelas para abrir a conversa'],
        ]
      : [
          ['Clique', 'Andar, atacar, falar e coletar'],
          [
            `${keyLabel(keyOf('up'))} ${keyLabel(keyOf('left'))} ${keyLabel(keyOf('down'))} ${keyLabel(keyOf('right'))}`,
            'Andar',
          ],
          [`${keyLabel(keyOf('sk1'))} a ${keyLabel(keyOf('sk10'))}`, 'Habilidades'],
          [`${keyLabel(keyOf('potH'))} · ${keyLabel(keyOf('potM'))}`, 'Poções de vida e de mana'],
          [keyLabel(keyOf('target')), 'Próximo alvo'],
          ['Enter', 'Escrever no chat'],
        ]
    )
      .map(([k, t]) => `<kbd>${k}</kbd><span>${t}</span>`)
      .join(
        '',
      )}</div><div class="acts">${ehCel() ? '' : '<button class="gbtn" id="oKeys">Mudar as teclas</button>'}<button class="sbtn" id="oTut">Rever o tutorial</button></div>`,
    conta: `<div class="nper"><canvas id="mFig" width="128" height="128"></canvas><div><b>${esc(CH.name)}</b><span>${CLASSES[CH.cls].nome} · nível ${fmt(CH.lvl)}</span><small>Poder ${fmt(power(CH))}</small></div></div><div class="ngrid">${atl('hourglass', 'Salvar agora', 'guarda o progresso', 'oSave')}${atl('male', 'Trocar personagem', 'voltar para a lista', 'oChars')}${installEvt ? atl('castle', 'Instalar o jogo', 'abre como aplicativo', 'oInst') : ''}${ACCT && ACCT.online ? atl('visored-helm', 'Segurança', 'senha e aparelhos', 'oSeg') : ''}${atl('dungeon-gate', 'Sair da conta', '', 'oOut', 'verm')}</div>`,
  };
  openWin(
    'Menu',
    `<div class="nlado"><nav>${Object.entries(T)
      .map(([k, [i, n]]) => `<button data-mt="${k}" aria-pressed="${menuTab === k}">${ic(i)}<span>${n}</span></button>`)
      .join('')}</nav><div class="ncorpo">${B[menuTab]}</div></div>`,
    {
      cls: 'medio',
      after: b => {
        const q = (s, f) => {
            const e = b.querySelector(s);
            if (e) e.onclick = f;
          },
          muda = f => () => {
            f();
            sfx('click', 0.5);
            openMenu();
          };
        b.querySelectorAll('[data-mt]').forEach(x => (x.onclick = () => openMenu(x.dataset.mt)));
        b.querySelectorAll('[data-gfx]').forEach(
          x =>
            (x.onclick = () => {
              setGfx(x.dataset.gfx);
              openMenu();
            }),
        );
        b.querySelectorAll('[data-ups]').forEach(
          x =>
            (x.onclick = () => {
              setUps(x.dataset.ups);
              openMenu();
            }),
        );
        q('#mVis', () => openVisual());
        q('#mQue', openMissions);
        q('#mMap', openMap);
        q('#mMac', openMacro);
        q('#mGif', openGift);
        q('#mFis', () => openFishLog());
        q(
          '#oFps',
          muda(() => {
            GFX.showFps = !GFX.showFps;
            try {
              localStorage.setItem('aldor-fps', GFX.showFps ? '1' : '0');
            } catch (e) {}
          }),
        );
        q(
          '#oMute',
          muda(() => {
            CFG.mute = !CFG.mute;
            musicVolume();
            saveCfg();
          }),
        );
        q(
          '#oPot',
          muda(() => (CH.set.autoPot = !CH.set.autoPot)),
        );
        q('#oAtk', muda(toggleAtk));
        q(
          '#oGear',
          muda(() => {
            CH.set.gearLook = CH.set.gearLook === false;
            refreshLook();
          }),
        );
        q('#oNotif', () => notifToggle().then(() => openMenu()));
        q('#oLay', () => {
          uiCloseAll();
          layEdita(true);
        });
        q('#oLayP', () => {
          layPadrao();
          log('Painéis de volta ao padrão.', 'b');
        });
        q('#oKeys', openKeys);
        q('#oTut', () => {
          uiCloseAll();
          startTutorial(true);
        });
        q('#oInst', async () => {
          installEvt.prompt();
          await installEvt.userChoice;
          $set_installEvt(null);
          openMenu();
        });
        q('#oSave', async () => {
          saveAcct();
          if (ACCT && ACCT.online) {
            CLOUD.dirty = true;
            await cloudFlush();
            log(
              CLOUD.dirty ? 'Não foi possível salvar agora. Tentando de novo…' : 'Progresso salvo.',
              CLOUD.dirty ? 'r' : 'b',
            );
          } else log('Progresso salvo.', 'b');
          const e = b.querySelector('#oSave b');
          if (e) e.textContent = 'Salvo!';
        });
        q('#oChars', () => {
          saveAcct();
          uiCloseAll();
          $set_CH(null);
          $set_P(null);
          $set_MAP(null);
          $set_RUN(null);
          bootChars();
        });
        q('#oSeg', openSeguranca);
        q('#oOut', async () => {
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
        });
        figura(b.querySelector('#mFig'));
      },
    },
  );
});
/* herói parado, respirando, dentro de uma janela */
function figura(c) {
  if (!c || !P || !P.spr || !P.spr.img) return;
  const l = () => {
    if (!c.isConnected || !P) return;
    drawPreview(c, P.spr.img, 0, performance.now(), false, armaDe(P));
    requestAnimationFrame(l);
  };
  l();
}
/* ---------- VISUAL: trajes, asas e rosto num lugar só ---------- */
function openVisual(t) {
  t === 'cos' ? openCosmetics() : openWardrobe(typeof t === 'string' ? t : undefined);
}
{
  const nav = a => {
    const b = $('winB');
    $('winT').innerHTML = `<span class="wmed">${ic('angel-outfit')}</span><span>Visual</span>`;
    $('win').classList.add('visual');
    b.insertAdjacentHTML(
      'afterbegin',
      `<div class="vnav">${[
        ['g', 'angel-outfit', 'Trajes e armas'],
        ['c', 'angel-wings', 'Asas, auras e chapéus'],
        ['r', 'male', 'Rosto, cabelo e cores'],
      ]
        .map(([k, i, n]) => `<button data-vn="${k}" aria-pressed="${k === a}">${ic(i)}<span>${n}</span></button>`)
        .join('')}<em>${ic('ficha')} ${pl(fmt(CH.fichas || 0), 'ficha', 'fichas')}</em></div>`,
    );
    b.querySelectorAll('[data-vn]').forEach(
      x =>
        (x.onclick = () =>
          x.dataset.vn === 'g'
            ? openWardrobe()
            : x.dataset.vn === 'c'
              ? openCosmetics()
              : (uiCloseAll(), openAppearance())),
    );
  };
  const w0 = openWardrobe,
    c0 = openCosmetics;
  $set_openWardrobe(function (t) {
    if (!CH) return;
    w0(t);
    nav('g');
  });
  $set_openCosmetics(function () {
    c0();
    nav('c');
  });
}
/* ---------- PROFISSÕES ---------- */
const PROF_L = {
  min: ['Mineração', 'mining', 'pedreira e minas', '#c8a070'],
  erva: ['Herbalismo', 'herbs-bundle', 'canteiros de ervas', '#6ad07a'],
  pesca: ['Pesca', 'fishing-pole', 'lagos e mar', '#6ab8ff'],
  alquimia: ['Alquimia', 'cauldron', 'poções e elixires', '#c58cff'],
  culinaria: ['Culinária', 'cooking-pot', 'comidas com bônus', '#ff9a5a'],
};
let profTab = 'alquimia';
$set_openProf(function (kind) {
  if (kind) profTab = kind;
  const PR = CH.prof,
    buffs = CH.buffs.filter(b => b.until > RELOGIO.agora()),
    aqui = profTab === kind;
  const max = r => Math.min(...Object.entries(r.need).map(([m, n]) => Math.floor((CH.mats[m] || 0) / n))),
    rec = r => {
      const n = max(r),
        lk = PR[profTab].l < r.lvl;
      return `<div class="nrec${lk ? ' lk' : n ? ' ok' : ''}"><div class="nri">${ic(r.i)}</div><div class="nrt"><b>${r.n}</b><small>${
        r.give.buff
          ? Object.entries(r.give.buff)
              .map(([k, v]) => statLine(k, v, 1))
              .join(', ') + ` · ${r.give.dur / 60000} min`
          : r.give.pet
            ? 'rende 1 peça de equipamento de pet'
            : `rende ${pl(r.give.n, 'poção', 'poções')}`
      }</small><div class="ning">${Object.entries(r.need)
        .map(
          ([m, q]) =>
            `<span class="${(CH.mats[m] || 0) >= q ? 'tem' : ''}" title="${MATS[m].n}">${matIc(m)}${MATS[m].n} <b>${fmt(CH.mats[m] || 0)}/${q}</b></span>`,
        )
        .join(
          '',
        )}</div></div><div class="nrb">${lk ? `<em>nível ${r.lvl}</em>` : aqui ? `<button class="gbtn" data-cr="${r.id}:1" ${n ? '' : 'disabled'}>Criar</button>${n > 1 ? `<button class="sbtn" data-cr="${r.id}:${n}">Tudo (${n})</button>` : ''}` : ''}</div></div>`;
    };
  const mats = Object.entries(CH.mats)
    .filter(([k, n]) => n > 0 && MATS[k])
    .sort((a, b) => b[1] - a[1]);
  const corpo = RECIPES[profTab]
    ? `${aqui ? '' : `<div class="ndica">${ic(profTab === 'alquimia' ? 'cauldron' : 'cooking-pot')}<span>Para criar, fale com ${profTab === 'alquimia' ? '<b>Lira</b>, a alquimista' : '<b>Mestre Hiro</b>, o cozinheiro'}.</span><button class="gbtn" id="nIr">Ir até ${profTab === 'alquimia' ? 'ela' : 'ele'}</button></div>`}${RECIPES[profTab].map(rec).join('')}`
    : profTab === 'mats'
      ? `<div class="nmats">${mats.map(([k, n]) => `<div style="--c:${MATS[k].c}">${matIc(k)}<b>${fmt(n)}</b><small>${MATS[k].n}</small></div>`).join('') || '<p class="mut">Nenhum material ainda. Clique numa rocha, num canteiro ou no lago para coletar.</p>'}</div>`
      : buffs
          .map(
            b =>
              `<div class="nrec ok"><div class="nri">${ic('sparkles')}</div><div class="nrt"><b>${esc(b.n)}</b><small>${Object.entries(
                b.b,
              )
                .map(([k, v]) => statLine(k, v, 1))
                .join(
                  ', ',
                )}</small></div><div class="nrb"><em>${Math.ceil((b.until - RELOGIO.agora()) / 60000)} min</em></div></div>`,
          )
          .join('') ||
        '<p class="mut">Nenhum efeito ativo. Beba um elixir ou coma algo para ganhar bônus por alguns minutos.</p>';
  openWin(
    'Profissões',
    `<div class="nprof">${Object.entries(PROF_L)
      .map(
        ([k, [n, i, d, c]]) =>
          `<div class="npc${k === profTab ? ' on' : ''}" style="--c:${c}" ${RECIPES[k] ? `data-pt="${k}" role="button" tabindex="0"` : ''}><div class="nlv">${PR[k].l}</div>${ic(i)}<b>${n}</b><small>${d}</small>${barra(PR[k].x, profXp(PR[k].l), null, c)}</div>`,
      )
      .join('')}</div>
    <div class="nseg">${[
      ['alquimia', 'Alquimia'],
      ['culinaria', 'Culinária'],
      ['mats', `Materiais (${mats.length})`],
      ['efeitos', `Efeitos ativos (${buffs.length})`],
    ]
      .map(([k, n]) => `<button data-pt="${k}" aria-pressed="${k === profTab}">${n}</button>`)
      .join('')}</div><div class="nlista">${corpo}</div>`,
    {
      cls: 'grande',
      after: b => {
        b.querySelectorAll('[data-pt]').forEach(
          x =>
            (x.onclick = () => {
              profTab = x.dataset.pt;
              openProf(kind === profTab ? kind : undefined);
            }),
        );
        const ir = b.querySelector('#nIr');
        if (ir) ir.onclick = () => irNpc(profTab === 'alquimia' ? ['lira', 'orvalho'] : ['hiro', 'nina']);
        b.querySelectorAll('[data-cr]').forEach(
          x =>
            (x.onclick = () => {
              const [id, q] = x.dataset.cr.split(':'),
                r = (RECIPES[profTab] || []).find(z => z.id === id); // já trocou de aba: o botão antigo não vale
              if (!r) return;
              const n = Math.min(+q, max(r));
              if (n < 1 || PR[profTab].l < r.lvl) return;
              for (const [m, k] of Object.entries(r.need)) CH.mats[m] -= k * n;
              if (r.give.pot) CH[r.give.pot === 'h' ? 'ph' : 'pm'] += r.give.n * n;
              if (r.give.pet) for (let k = 0; k < n; k++) petDrop(1, 0, 0, null, 1);
              if (r.give.buff) {
                const v = CH.buffs.find(z => z.n === r.n && z.until > RELOGIO.agora());
                CH.buffs = CH.buffs.filter(z => z.n !== r.n);
                CH.buffs.push({
                  n: r.n,
                  b: r.give.buff,
                  until: Math.min(RELOGIO.agora() + 6 * 3600e3, (v ? v.until : RELOGIO.agora()) + r.give.dur * n),
                });
              }
              const p = PR[profTab];
              p.x += 15 * n;
              while (p.x >= profXp(p.l)) {
                p.x -= profXp(p.l);
                p.l++;
                log(`${PROF_L[profTab][0]} subiu para o nível ${p.l}!`, 'y');
                sfx('tadaa', 0.5);
              }
              track('craft', n);
              for (let k = 0; k < Math.min(n, 30); k++) tpEv(profTab === 'alquimia' ? 'pocao' : 'prato');
              calcStats(CH);
              sfx('eat', 0.7);
              log(`Você criou: ${r.n}${n > 1 ? ' ×' + n : ''}.`, 'y');
              openProf(kind);
            }),
        );
      },
    },
  );
});
/* leva até o primeiro destes NPCs que existir aqui */
function irNpc(ids) {
  const n = ids.map(i => NPCE.find(q => q.id === i)).find(Boolean);
  if (n) return walkToNpc(n);
  uiCloseAll();
  log('Este personagem não está aqui. Vá até Valdória pela Viagem.', 'w');
}
/* ---------- MISSÕES ---------- */
const MIS_I = {
    kill: 'crossed-swords',
    floor: 'dungeon-gate',
    boss: 'death-skull',
    refine: 'anvil-impact',
    pesca: 'fishing-pole',
    min: 'mining',
    erva: 'herbs-bundle',
    craft: 'cauldron',
    rare: 'cut-diamond',
  },
  LOG_I = ['two-coins', 'health-potion', 'cut-diamond', 'coins', 'magic-potion', 'breastplate', 'chest'];
$set_openMissions(function () {
  rollMissions(CH);
  const L = CH.login,
    rw = LOGIN_REWARDS,
    pr = m => m.prog >= m.goal && !m.claimed,
    todas = [...CH.daily.list.map(m => [m, 0]), ...CH.weekly.list.map(m => [m, 1])],
    prontas = todas.filter(([m]) => pr(m)),
    st = storyStep(),
    S = story(),
    C = STORY[S.c];
  const row = (m, w) => {
    const r = missionReward(CH, w),
      ok = pr(m);
    return `<div class="nmis${m.claimed ? ' ja' : ok ? ' ok' : ''}"><div class="nri">${ic(MIS_I[m.ev] || 'scroll-unfurled')}</div><div class="nrt"><b>${esc(m.label.replace(/\d{4,}/, v => fmt(+v)))}</b>${barra(m.prog, m.goal)}<div class="ning"><span class="tem">${ic('two-coins')}<b>${fmt(r.gold)}</b></span><span class="tem">${ic('cut-diamond')}<b>${r.gem}</b></span>${r.item ? `<span class="tem">${ic('chest')}<b>item ${RARITIES[rarAte(3, CH.lvl)].n}</b></span>` : ''}</div></div><div class="nrb">${m.claimed ? '<em>✓ recebida</em>' : `<button class="gbtn" data-cl="${w ? 'w' : 'd'}:${m.id}" ${ok ? '' : 'disabled'}>Receber</button>`}</div></div>`;
  };
  const falta = () => {
    const m = Math.floor(faltaDia(RELOGIO.agora()) / 60000);
    return `${Math.floor(m / 60)} h ${m % 60} min`;
  };
  /* prêmio com item precisa de lugar na mochila (acima de 100 ele podia se perder) */
  const cheia = n =>
    CH.inv.length + n > INV_MAX && (alertWin('Mochila cheia. Libere espaço e volte para receber.'), true);
  const dar = (m, w) => {
    const r = missionReward(CH, w);
    m.claimed = true;
    CH.gold += r.gold;
    for (let i = 0; i < r.gem; i++) giveGem(w ? 2 : 1);
    if (r.item) encomenda({ k: 'item', por: 'mis', r: 3 });
  };
  openWin(
    'Missões',
    `${C && st ? `<div class="nhist">${ic('scroll-unfurled')}<div><small>${esc(C.n)}</small><b>${esc(st.obj)}</b>${st.qtd > 1 && s2(S.prog) ? barra(S.prog, st.qtd) : ''}</div><button class="sbtn" id="nHi">Ver história</button></div>` : ''}
    <div class="ntit"><h4>Prêmio por entrar todo dia</h4><span>dia ${L.streak} de 7</span></div><div class="ncal">${rw.map((r, i) => `<div class="${i + 1 < L.streak || (i + 1 === L.streak && L.claimed) ? 'ja' : i + 1 === L.streak ? 'hoje' : ''}"><small>Dia ${i + 1}</small>${ic(LOG_I[i])}<b>${r.item ? 'Item ' + RARITIES[rarAte(r.item, CH.lvl)].n : r.n}</b></div>`).join('')}</div>${L.claimed ? '' : '<button class="gbtn big nlarga" id="lgC">Receber o prêmio de hoje</button>'}
    <div class="ntit"><h4>Missões do dia</h4><span>novas em ${falta()}</span>${prontas.length > 1 ? `<button class="gbtn" id="nTud">Receber todas (${prontas.length})</button>` : ''}</div><div class="nmg">${CH.daily.list.map(m => row(m, 0)).join('')}</div>
    <div class="ntit"><h4>Missões da semana</h4><span>prêmio 8 vezes maior</span></div><div class="nmg">${CH.weekly.list.map(m => row(m, 1)).join('')}</div>`,
    {
      cls: 'grande',
      after: b => {
        const h = b.querySelector('#nHi');
        if (h) h.onclick = openStory;
        const lg = b.querySelector('#lgC');
        if (lg)
          lg.onclick = () => {
            if (L.claimed) return;
            const r = rw[L.streak - 1];
            if (r.item && cheia(1)) return;
            if (r.gold) CH.gold += (300 + CH.lvl * 50) * r.gold;
            if (r.pot) CH[r.pot === 'h' ? 'ph' : 'pm'] += r.q;
            if (r.gem) giveGem(2);
            if (r.item) {
              encomenda({ k: 'item', por: 'dia', r: r.item });
            }
            L.claimed = true;
            sfx('tadaa');
            log('Prêmio do dia recebido!', 'y');
            saveAcct();
            openMissions();
          };
        b.querySelectorAll('[data-cl]').forEach(
          x =>
            (x.onclick = () => {
              const [t, id] = x.dataset.cl.split(':'),
                w = t === 'w',
                m = (w ? CH.weekly : CH.daily).list.find(q => q.id === id);
              if (!m || !pr(m) || (missionReward(CH, w).item && cheia(1))) return;
              dar(m, w);
              sfx('coins');
              log('Missão concluída!', 'y');
              saveAcct();
              openMissions();
            }),
        );
        const tu = b.querySelector('#nTud');
        if (tu)
          tu.onclick = () => {
            if (cheia(prontas.filter(([, w]) => missionReward(CH, w).item).length)) return;
            prontas.filter(([m]) => pr(m)).forEach(([m, w]) => dar(m, w));
            sfx('tadaa');
            log(`${pl(prontas.length, 'missão concluída', 'missões concluídas')}!`, 'y');
            saveAcct();
            openMissions();
          };
      },
    },
  );
});
const s2 = v => v != null;
/* ---------- PETS ---------- */
let petSel = null,
  petTab = 'eq',
  petF = '',
  petPk = null;
/* os desenhos dos pets podem demorar: se o jogador fechou ou abriu outra janela enquanto isso, a dos pets não aparece mais por cima */
let petPedido = 0;
{
  const fecha0 = uiCloseAll;
  $set_uiCloseAll(function (...a) {
    petPedido++;
    return fecha0(...a);
  });
}
$set_openPets(async function (shop) {
  if (!CH) return;
  const pedido = ++petPedido;
  await ensureSprites(PETS.flatMap(p => petKeys(p, CH.pets.owned[p.id])));
  if (!CH || pedido !== petPedido) return;
  const own = CH.pets.owned,
    Ls = PETS.filter(p => !p.event || own[p.id] || p.quest || isXmas());
  shop = shop || NPCE.some(n => (n.id === 'kaia' || n.fn === 'pets') && P && cheb(P, n) <= 4);
  if (!petSel || !Ls.some(p => p.id === petSel)) petSel = CH.pets.active || (Ls.find(p => own[p.id]) || Ls[0]).id;
  const p = Ls.find(q => q.id === petSel),
    o = own[p.id],
    at = CH.pets.active === p.id,
    ev = petStage(o),
    nx = o && PET_EVOLVE.find(l => l > o.lvl),
    c1 = o ? petFeedCost(o.lvl) : p.price;
  let lote = 0,
    clote = 0;
  if (o) {
    let l = o.lvl;
    while (lote < 100 && l < PET_NV && clote + petFeedCost(l) <= CH.gold) {
      clote += petFeedCost(l);
      l++;
      lote++;
    }
  }
  const eq = o && (o.eq = o.eq || {}),
    itens = petItens()
      .filter(i => !petF || i.s === petF)
      .sort((a, b) => b.r - a.r || b.ref - a.ref),
    sel = petPk && [...petItens(), ...Object.values(eq || {})].find(i => i && i.u === petPk),
    usado = sel && eq && eq[sel.s] === sel;
  const cel = i =>
    `<button class="it pit${petPk === i.u ? ' on' : ''}" data-pi="${i.u}" style="--rc:${RARITIES[i.r].c}" title="${petItN(i)}">${ic(petItI(i))}${i.ref ? `<span class="rf">+${i.ref}</span>` : ''}${eq && eq[i.s] && eq[i.s] !== i && petItV(i) > petItV(eq[i.s]) ? '<span class="bt">▲</span>' : ''}</button>`;
  const det = i => {
    const cu = petCusto(i),
      fr = CH.mats.fragmento || 0,
      irm = petItens().filter(q => q !== i && q.s === i.s && q.r === i.r).length,
      cmp = !usado && eq && eq[i.s];
    return `<div class="iinfo" style="--rc:${RARITIES[i.r].c}"><h4 style="color:${RARITIES[i.r].c}">${petItN(i)}${i.ref ? ' +' + i.ref : ''}</h4><div class="mut">${RARITIES[i.r].n} · ${PET_SL[i.s].n} de pet</div><ul>${petItB(
      i,
    )
      .map(([n, , v]) => `<li>+${v.toFixed(1).replace('.', ',')}% ${n}</li>`)
      .join(
        '',
      )}</ul>${cmp ? `<div class="${petItV(i) > petItV(cmp) ? 'up' : 'down'}">${petItV(i) > petItV(cmp) ? '▲ melhor' : '▼ não é melhor'} que ${petItN(cmp)}${cmp.ref ? ' +' + cmp.ref : ''}</div>` : ''}</div><div class="acts">${usado ? '<button class="sbtn" data-pa="tira">Tirar</button>' : `<button class="gbtn" data-pa="poe" ${o ? '' : 'disabled'}>Equipar</button>`}${i.ref < PET_REF ? `<button class="sbtn" data-pa="ref" ${CH.gold >= cu.ouro && fr >= cu.fragmento ? '' : 'disabled'} title="Você tem ${pl(fmt(fr), 'fragmento', 'fragmentos')}">Melhorar · ${fmt(cu.ouro)} ouro e ${pl(cu.fragmento, 'fragmento', 'fragmentos')}</button>` : ''}${usado ? '' : `${i.r < 5 ? `<button class="sbtn" data-pa="fun" ${irm >= 2 ? '' : 'disabled'} title="Junta 3 iguais numa peça da raridade seguinte">Fundir 3 iguais (${Math.min(3, irm + 1)}/3)</button>` : ''}<button class="sbtn" data-pa="ven">Vender · ${fmt(petVenda(i))}</button>`}</div>`;
  };
  openWin(
    'Pets',
    `<div class="npets"><aside>${Ls.map(q => {
      const w = own[q.id];
      return `<button class="npl${q.id === petSel ? ' on' : ''}${w ? '' : ' nao'}" data-ps="${q.id}"><img src="${petThumb(q, w)}" alt=""><span><b>${esc(w ? petName(q, w).split(',')[0] : q.n.split(',')[0])}</b><small>${w ? `nível ${w.lvl}` : q.quest ? 'prêmio do Santuário' : q.event ? 'evento de Natal' : fmt(q.price) + ' ouro'}</small></span>${CH.pets.active === q.id ? '<em>em uso</em>' : ''}</button>`;
    }).join('')}</aside>
    <section class="npm" style="--c:${ev && p.cores ? p.cores[Math.max(0, petForm(p, o) - 1)] : '#f2d488'}"><div class="npv"><canvas id="petPv" width="320" height="250"></canvas>${o ? ['arma', 'armadura', 'amuleto'].map((s, i) => `<div class="nps s${i}">${eq[s] ? cel(eq[s]) : `<button class="it empty" data-pv="${s}">${ic(PET_SL[s].v)}</button>`}<small>${PET_SL[s].n}</small></div>`).join('') : ''}</div>
      <h3>${esc(o ? petName(p, o) : p.n)}${ev ? ` <i>${'★'.repeat(ev)}</i>` : ''}</h3><p class="mut">${p.desc}${p.esp ? ` <b style="color:#ffe08a">${p.esp}</b>` : ''}</p>${
        o
          ? `${barra(o.lvl - (PET_EVOLVE.filter(l => l <= o.lvl).pop() || 0), nx ? nx - (PET_EVOLVE.filter(l => l <= o.lvl).pop() || 0) : 1, nx ? `Nível ${o.lvl} · evolui no ${nx}` : `Nível ${o.lvl} · forma máxima`, '#f2c94c')}<div class="npt"><span>${ic('crossed-swords')}<b>${petDano(p, o).toFixed(1).replace('.', ',')}%</b> do seu ataque por golpe</span><span>${ic('muscle-up')}<b>+${petAtkPct(o).toFixed(1).replace('.', ',')}%</b> de ataque para você</span><span>${ic('sparkles')}<b>+${(() => {
              const B = {};
              petBonus({ pets: { active: p.id, owned: { [p.id]: o } } }, B);
              return (B[p.stat] || 0).toFixed(1).replace('.', ',');
            })()}%</b> ${STAT_NAMES[p.stat]}</span></div>
      <div class="acts"><button class="gbtn" data-pa="usa">${at ? 'Guardar' : 'Levar junto'}</button><button class="sbtn" data-pa="come" ${CH.gold >= c1 && o.lvl < PET_NV ? '' : 'disabled'}>${o.lvl >= PET_NV ? 'Nível máximo' : 'Alimentar · ' + fmt(c1)}</button>${lote > 1 ? `<button class="sbtn" data-pa="dez" title="Alimenta 10 vezes seguidas, ou até o ouro acabar">×10</button>` : ''}${lote > 10 ? `<button class="sbtn" data-pa="lote">+${pl(lote, 'nível', 'níveis')} · ${fmt(clote)}</button>` : ''}<button class="${o.lvl >= PET_NV && !o.lado ? 'gbtn' : 'sbtn'}" data-pa="lado" title="Lado Sombrio ou Divino, no nível 1.000">${o.lado ? 'Trocar de lado' : 'Evoluir PET'}</button></div>`
          : `<div class="npt"><span>${ic('crossed-swords')}<b>25%</b> do seu ataque por golpe</span><span>${ic('sparkles')}<b>+${p.v}%</b> ${STAT_NAMES[p.stat]}</span></div><div class="acts">${p.quest ? '<p class="mut">Vença o Pico do Inverno Eterno, no Santuário das Quests.</p>' : p.event ? '<p class="mut">Derrote o Krampus no evento de Natal.</p>' : shop ? `<button class="gbtn" data-pa="compra" ${CH.gold >= p.price ? '' : 'disabled'}>Adotar · ${fmt(p.price)} ouro</button>` : '<button class="gbtn" data-pa="kaia">Ir até a Kaia para adotar</button>'}</div>`
      }</section>
    <section class="npe"><div class="nseg">${[
      ['eq', 'Equipamentos'],
      ['formas', 'Formas'],
    ]
      .map(([k, n]) => `<button data-pt="${k}" aria-pressed="${petTab === k}">${n}</button>`)
      .join(
        '',
      )}</div>${petTab === 'formas' ? (o ? `<p class="mut">O pet muda de forma nos níveis ${PET_EVOLVE.join(', ')}. Escolha qual mostrar.</p><div class="npf">${[0, 1, 2, 3].map(f => `<button data-pf="${f}" ${f <= ev ? '' : 'disabled'} aria-pressed="${petForm(p, o) === f}">${f <= ev ? `<img src="${petThumb(p, o, f)}" alt="">` : ic('paw')}<b>${f ? esc(p.formas[f - 1].split(', ')[1] || p.formas[f - 1]) : 'Filhote'}</b><small>${f <= ev ? (f ? '★'.repeat(f) : 'original') : 'nível ' + PET_EVOLVE[f - 1]}</small></button>`).join('')}</div>` : '<p class="mut">Adote este pet para ver as formas dele.</p>') : `<div class="chips">${[['', 'Tudo'], ...Object.entries(PET_SL).map(([k, v]) => [k, v.n + 's'])].map(([k, n]) => `<button data-pq="${k}" aria-pressed="${petF === k}">${n}</button>`).join('')}</div><div class="igrid npg">${itens.map(cel).join('')}${itens.length ? '' : '<p class="mut">Nenhuma peça ainda. Chefes de dungeon deixam cair, e o baú abaixo sempre traz uma.</p>'}</div>${sel ? det(sel) : itens.length ? '<p class="mut">Clique numa peça para equipar, melhorar ou fundir.</p>' : ''}${petItens().length ? '<div class="acts"><button class="sbtn" data-pa="rapida">⚡ Venda rápida</button></div>' : ''}<div class="ndica">${ic('chest')}<span><b>Baú do pet</b><small>uma peça garantida, até Lendária · ${petItens().length}/${PET_MAX} guardadas</small></span><button class="gbtn" data-pa="bau" ${CH.gold >= petBau() && petItens().length < PET_MAX ? '' : 'disabled'}>${fmt(petBau())} ouro</button></div>`}</section></div>`,
    {
      cls: 'enorme',
      after: b => {
        const re = () => {
            calcStats(CH);
            saveAcct();
            openPets(shop);
          },
          troca = () => {
            if (CH.pets.active === p.id) spawnPet();
          };
        b.querySelectorAll('[data-ps]').forEach(
          x =>
            (x.onclick = () => {
              petSel = x.dataset.ps;
              petPk = null;
              openPets(shop);
            }),
        );
        b.querySelectorAll('[data-pt]').forEach(
          x =>
            (x.onclick = () => {
              petTab = x.dataset.pt;
              openPets(shop);
            }),
        );
        b.querySelectorAll('[data-pq]').forEach(
          x =>
            (x.onclick = () => {
              petF = x.dataset.pq;
              openPets(shop);
            }),
        );
        b.querySelectorAll('[data-pv]').forEach(
          x =>
            (x.onclick = () => {
              petTab = 'eq';
              petF = x.dataset.pv;
              openPets(shop);
            }),
        );
        b.querySelectorAll('[data-pi]').forEach(
          x =>
            (x.onclick = () => {
              petPk = x.dataset.pi;
              petTab = 'eq';
              openPets(shop);
            }),
        );
        b.querySelectorAll('[data-pf]').forEach(
          x =>
            (x.onclick = () => {
              o.forma = +x.dataset.pf;
              troca();
              if (PET && at) FXP.levelUp(PET);
              sfx('magic');
              re();
            }),
        );
        const A = {
          lado: () => openLado(p.id),
          rapida: () => openPetSell(),
          usa: () => {
            CH.pets.active = at ? null : p.id;
            spawnPet();
            sfx('click');
            re();
          },
          compra: () => {
            if (CH.gold < p.price || own[p.id]) return; // dois toques seguidos compravam de novo e o pet voltava ao nível 1
            CH.gold -= p.price;
            own[p.id] = { lvl: 1, eq: {} };
            CH.pets.active = p.id;
            spawnPet();
            log(`${p.n} agora é seu companheiro!`, 'y');
            sfx('tadaa');
            re();
          },
          kaia: () => irNpc(['kaia']),
          come: () => sobe(1),
          lote: () => sobe(lote),
          dez: () => sobe(10),
          bau: () => {
            /* as que já foram pedidas e ainda não chegaram contam no ouro e no espaço */
            const V = (CH.fit || []).filter(q => q.pg);
            if (CH.gold < petBau() + V.reduce((s, q) => s + q.pg, 0) || petItens().length + V.length >= PET_MAX) return;
            petDrop(
              Math.random() < 0.3 ? 1 : 0,
              0,
              0,
              i => {
                petPk = i.u;
                petF = '';
                sfx(i.r > 2 ? 'tadaa' : 'loot');
                reabre(re);
              },
              0,
              petBau(),
            );
          },
          poe: () => {
            if (!petItens().includes(sel)) return re(); // clique repetido: a peça já saiu da mochila
            const v = eq[sel.s];
            eq[sel.s] = sel;
            CH.pets.itens = petItens().filter(i => i !== sel);
            if (v) CH.pets.itens.push(v);
            troca();
            sfx('clang', 0.6);
            re();
          },
          tira: () => {
            if (petItens().length >= PET_MAX) return alertWin('A mochila dos pets está cheia.');
            if (eq[sel.s] !== sel) return re();
            delete eq[sel.s];
            petItens().push(sel);
            troca();
            re();
          },
          ref: () => {
            const c = petCusto(sel);
            if ((sel.ref || 0) >= PET_REF) return;
            if (CH.gold < c.ouro || (CH.mats.fragmento || 0) < c.fragmento) return;
            CH.gold -= c.ouro;
            CH.mats.fragmento -= c.fragmento;
            sel.ref++;
            sfx('clang');
            troca();
            re();
          },
          ven: () => {
            if (!petItens().includes(sel)) return re();
            CH.gold += petVenda(sel);
            CH.pets.itens = petItens().filter(i => i !== sel);
            petPk = null;
            sfx('coins');
            re();
          },
          fun: () => {
            const g = petItens()
              .filter(i => i !== sel && i.s === sel.s && i.r === sel.r)
              .sort((a, c) => a.ref - c.ref)
              .slice(0, 2);
            if (g.length < 2 || !petItens().includes(sel) || sel.r >= 5) return;
            CH.pets.itens = petItens().filter(i => !g.includes(i) && i !== sel);
            const n = { u: sel.u, s: sel.s, r: sel.r + 1, ref: Math.max(sel.ref - 2, 0) };
            CH.pets.itens.push(n);
            sfx('tadaa');
            log(`Fusão: ${petItN(n)} (${RARITIES[n.r].n})!`, 'loot', RARITIES[n.r].c);
            re();
          },
        };
        const sobe = n => {
          let g = 0;
          for (let i = 0; i < n; i++) {
            const c = petFeedCost(o.lvl);
            if (CH.gold < c || o.lvl >= PET_NV) break;
            CH.gold -= c;
            o.lvl++;
            g++;
            if (PET_EVOLVE.includes(o.lvl)) {
              o.forma = null;
              log(`${p.n} evoluiu: agora é ${petName(p, o)}!`, 'p');
              sfx('tadaa');
              if (PET && at) FXP.levelUp(PET);
            }
          }
          if (g) sfx('eat');
          troca();
          re();
        };
        b.querySelectorAll('[data-pa]').forEach(x => (x.onclick = () => A[x.dataset.pa]()));
        petPrev(b.querySelector('#petPv'), p, o);
      },
    },
  );
});
/* pet vivo na janela: anda, para e ataca, virando de lado */
function petPrev(c, p, o) {
  if (!c) return;
  const S = petSprite(p, o || { lvl: 1 }),
    m = S.m,
    g = c.getContext('2d'),
    t0 = performance.now(),
    fw = m.fw,
    z = Math.min(3, 215 / (fw * 0.78)),
    cor = o && petForm(p, o) && p.cores ? p.cores[petForm(p, o) - 1] : '#f2d488';
  const l = () => {
    if (!c.isConnected || !S.img) return;
    const t = (performance.now() - t0) / 1000,
      f = t % 9,
      col =
        f < 3
          ? 0
          : f < 5.4
            ? 1 + (Math.floor(t * 10) % m.walk)
            : f < 6
              ? Math.min(m.atk - 1, Math.floor((f - 5.4) * 9))
              : 0,
      dir = f < 3 ? 2 : f < 6 ? 3 : f < 7.5 ? 1 : 2,
      row = f >= 5.4 && f < 6 ? 4 + dir : dir;
    g.clearRect(0, 0, 320, 250);
    const r = g.createRadialGradient(160, 200, 10, 160, 180, 150);
    r.addColorStop(0, hexA(cor, 0.38));
    r.addColorStop(1, hexA(cor, 0));
    g.fillStyle = r;
    g.fillRect(0, 0, 320, 250);
    g.fillStyle = 'rgba(0,0,0,.4)';
    g.beginPath();
    g.ellipse(160, 222, 58, 14, 0, 0, 7);
    g.fill();
    g.imageSmoothingEnabled = false;
    g.globalAlpha = o ? 1 : 0.55;
    const by = m.fly ? Math.sin(t * 3) * 6 : 0;
    g.drawImage(S.img, col * fw, row * fw, fw, fw, 160 - (fw * z) / 2, 228 - (fw - m.foot) * z + by, fw * z, fw * z);
    g.globalAlpha = 1;
    requestAnimationFrame(l);
  };
  l();
}
/* ---------- GRUPO ---------- */
/* escolhe quem pode ocupar uma vaga: só aquela classe entra nela, por convite ou pela lista de grupos */
function openVaga(i) {
  if (!needNet()) return;
  const at = (OL.pv || [])[i] || '',
    op = [
      ['', 'triple-yin', 'Só por convite', '#c9bca0'],
      ['q', 'star-medal', 'Qualquer classe', '#ffd166'],
      ...Object.keys(AR_CLS).map(c => [c, CLS_I[c], CLASSES[c].nome, AR_CLS[c].col]),
    ];
  openWin(
    'Vaga do grupo',
    `<p>Quem você procura para esta vaga? Só essa classe vai conseguir entrar nela, e o seu grupo aparece em <b>Grupos procurando gente</b> para os outros jogadores.</p><div class="ngc">${op.map(([k, ico, n, c]) => `<button data-c="${k}" aria-pressed="${k === at}" style="--c:${c}">${ic(ico)}<span>${n}</span></button>`).join('')}</div>`,
    {
      after: b =>
        b.querySelectorAll('[data-c]').forEach(
          x =>
            (x.onclick = () => {
              const v = Array.from({ length: 4 }, (_, k) => (OL.pv || [])[k] || '');
              v[i] = x.dataset.c;
              OL.pv = v;
              olSend({ t: 'pvag', v });
              sfx('click');
              openParty();
            }),
        ),
    },
  );
}
const CLS_I = {
  guerreiro: 'crossed-swords',
  mago: 'wizard-staff',
  arqueira: 'bow-arrow',
  guardiao: 'round-shield',
  sacerdotisa: 'holy-symbol',
  necromante: 'skull-shield',
  monge: 'mailed-fist',
  invocador: 'crystal-ball',
};
$set_openParty(function () {
  const D = partyData(),
    n = partySize(),
    xpk = Math.round(partyXpMul() * 100),
    on = window.ONLINE && OL.party.length > 1,
    custo = hireCost(),
    cor = c => (AR_CLS[c] || {}).col || '#f2d488';
  const card = (nm, c, sub, bt = '', tag = '') =>
    `<div class="ngm" style="--c:${cor(c)}">${ic(CLS_I[c] || 'male')}<b>${esc(nm)}</b>${tag ? `<em>${tag}</em>` : ''}<small>${(CLASSES[c] || {}).nome || ''}</small><small>${sub}</small>${bt}</div>`;
  const membros = on
    ? OL.party.map(m =>
        card(
          m.name,
          m.cls,
          `nível ${fmt(m.lvl || 1)}`,
          m.id === OL.me
            ? ''
            : `<button class="sbtn" data-pi="${+m.id}" title="Os dois precisam estar na mesma cidade, do lado de fora. Uma vez por minuto.">Ir até ele</button><button class="sbtn" data-px="${+m.id}">Puxar até mim</button>${OL.pl === OL.me ? `<button class="sbtn" data-pl="${+m.id}">Passar a liderança</button><button class="sbtn" data-pe="${+m.id}">Expulsar</button>` : ''}`,
          m.id === OL.pl ? (m.id === OL.me ? 'você · líder' : 'líder') : m.id === OL.me ? 'você' : '',
        ),
      )
    : [
        card(CH.name, CH.cls, `nível ${fmt(CH.lvl)}`, '', 'líder'),
        ...D.members.map((m, i) =>
          card(
            m.name,
            m.cls,
            `<span data-ate="${m.ate || 0}">faltam ${durTxt(Math.max(0, (m.ate || 0) - RELOGIO.agora()))}</span>`,
            `<button class="sbtn" data-pk="${i}">Dispensar</button>`,
          ),
        ),
      ];
  openWin(
    'Grupo',
    `<div class="ngp">${membros.join('')}${Array.from({ length: Math.max(0, PARTY_MAX - membros.length) }, (_, i) => {
      const v = (OL.pv || [])[i] || '',
        lid = !OL.party.length || !OL.pl || OL.pl === OL.me;
      return `<button class="ngm vazio${v ? ' vaga' : ''}" data-vg="${i}" style="--c:${v === 'q' || !v ? '#ffd166' : cor(v)}" ${lid ? '' : 'disabled'}>${ic(CLS_I[v] || 'triple-yin')}<b>${v === 'q' ? 'Qualquer classe' : v ? CLASSES[v].nome : 'Vaga livre'}</b><small>${v ? 'procurando' : 'clique para escolher a classe'}</small></button>`;
    }).join('')}</div>
    <p class="mut">Você recebe <b>${xpk}%</b> da experiência de cada monstro${n > 1 ? '. O resto vai para o grupo, mas vocês matam bem mais rápido' : ''}.</p>
    <div class="ndois"><section><h4>Jogar com amigos</h4>${
      window.ONLINE
        ? `<div class="acts"><input id="pInvN" placeholder="Nome do personagem" maxlength="24"><button class="gbtn" id="pInv">Convidar</button></div><p class="mut">Você também pode clicar num jogador na cidade. No chat, a aba Grupo fala só com vocês.</p>${on ? '<button class="sbtn" id="pOLeave">Sair do grupo</button>' : ''}<h4>Grupos procurando gente</h4><div id="gpL" class="gpl">${
            (OL.gl || [])
              .map(g => {
                const ok = g.v.includes(CH.cls) || g.v.includes('q');
                return `<div class="row"><div><b>${esc(g.n)}</b> ${g.m.map(q => ic(CLS_I[q.c] || 'male')).join('')}<small>procura: ${[...new Set(g.v)].map(c => (c === 'q' ? 'qualquer classe' : CLASSES[c].nome)).join(', ')}</small></div><button class="gbtn" data-ge="${g.id}" ${ok ? '' : 'disabled'}>${ok ? 'Entrar' : 'Outra classe'}</button></div>`;
              })
              .join('') ||
            '<p class="mut">Nenhum grupo procurando agora. Escolha uma classe numa vaga livre e o seu aparece aqui para os outros.</p>'
          }</div>`
        : '<p class="mut">Funciona no jogo publicado no servidor.</p>'
    }</section>
    <section><h4>Contratar aventureiro</h4>${
      n < PARTY_MAX
        ? `<p class="mut">Ele luta ao seu lado nas dungeons. Custa <b class="gold">${fmt(custo)} ouro</b> e fica <b>2 horas</b> com você. O tempo conta mesmo com o jogo fechado; depois é só contratar de novo.</p><div class="ngc">${Object.keys(
            AR_CLS,
          )
            .map(
              c =>
                `<button data-ph="${c}" style="--c:${cor(c)}" ${CH.gold >= custo ? '' : 'disabled'}>${ic(CLS_I[c])}<span>${CLASSES[c].nome}</span></button>`,
            )
            .join('')}</div>`
        : '<p class="mut">O grupo está completo.</p>'
    }</section></div>
    <button class="nop" id="pHero" role="switch" aria-checked="${!!D.heroic}" ${partyOn() ? '' : 'disabled'}><span><b>Modo Heroico</b><small>Monstros muito mais fortes, +${60 * Math.max(1, n - 1)}% de chance de itens e +25% de ouro. ${partyOn() ? '' : 'Precisa de grupo.'}</small></span><i></i></button>${partyOn() ? '<div class="acts"><button class="sbtn" id="pLeave">Dispensar todos</button></div>' : ''}`,
    {
      cls: 'grande',
      after: b => {
        const q = (s, f) => {
          const e = b.querySelector(s);
          if (e) e.onclick = f;
        };
        b.querySelectorAll('[data-vg]').forEach(x => (x.onclick = () => openVaga(+x.dataset.vg)));
        b.querySelectorAll('[data-ge]').forEach(
          x =>
            (x.onclick = () => {
              olSend({ t: 'pent', id: +x.dataset.ge });
              x.disabled = true;
            }),
        );
        if (window.ONLINE && now - (OL.glT || -1e9) > 4000) {
          OL.glT = now;
          olSend({ t: 'plist' });
        }
        b.querySelectorAll('[data-ph]').forEach(
          x =>
            (x.onclick = async () => {
              b.querySelectorAll('[data-ph]').forEach(z => (z.disabled = true));
              await contrata(x.dataset.ph);
              openParty();
            }),
        );
        b.querySelectorAll('[data-pk]').forEach(
          x =>
            (x.onclick = () => {
              dispensa(+x.dataset.pk);
              openParty();
            }),
        );
        b.querySelectorAll('[data-px]').forEach(x => (x.onclick = () => puxar(+x.dataset.px, x)));
        b.querySelectorAll('[data-pi]').forEach(x => (x.onclick = () => irAte(+x.dataset.pi)));
        b.querySelectorAll('[data-pl]').forEach(x => (x.onclick = () => olSend({ t: 'plid', id: +x.dataset.pl })));
        b.querySelectorAll('[data-pe]').forEach(
          x =>
            (x.onclick = () => {
              if (x.dataset.certo) return olSend({ t: 'pkick', id: +x.dataset.pe });
              x.dataset.certo = 1;
              x.textContent = 'Expulsar mesmo?';
            }),
        );
        q('#pHero', () => {
          D.heroic = !D.heroic;
          log(
            D.heroic ? 'Modo Heroico ligado: vale a partir do próximo andar.' : 'Modo Heroico desligado.',
            D.heroic ? 'p' : 'w',
          );
          openParty();
        });
        q('#pLeave', () => {
          while (D.members.length) dispensa(0);
          openParty();
        });
        q('#pOLeave', () => {
          olSend({ t: 'pleave' });
          OL.party = [];
          openParty();
        });
        const iv = b.querySelector('#pInvN');
        if (iv) {
          iv.onkeydown = e => {
            e.stopPropagation();
            if (e.key === 'Enter') b.querySelector('#pInv').click();
          };
          q('#pInv', () => {
            if (iv.value.trim()) {
              olSend({ t: 'pinv', to: iv.value.trim() });
              iv.value = '';
            }
          });
        }
      },
    },
  );
});
/* ---------- MAPA ---------- */
const NPC_CAT = n => {
  const r = ((n.papel || n.role || '') + ' ' + (n.fn || '')).toLowerCase();
  return /forj|ferreir/.test(r)
    ? ['anvil-impact', 'forja']
    : /pet|fera/.test(r)
      ? ['paw', 'pets']
      : /dungeon/.test(r)
        ? ['dungeon-gate', 'dungeons']
        : /miner|mina/.test(r)
          ? ['mining', 'minas']
          : /alquim|po[cç]/.test(r)
            ? ['health-potion', 'poções']
            : /loja|arme|comida|quitut|sopa|suprim|m[oó]ve|pergam|gema|joal|peixe|isca|semente|ferrament/.test(r)
              ? ['shop', 'loja']
              : /miss|natal|lenda|hist/.test(r)
                ? ['scroll-unfurled', 'missões']
                : /apar|estilo/.test(r)
                  ? ['angel-outfit', 'visual']
                  : /ensina/.test(r)
                    ? ['spell-book', 'mestre']
                    : /arena/.test(r)
                      ? ['crossed-sabres', 'arena']
                      : /culin|tavern/.test(r)
                        ? ['cooking-pot', 'comida']
                        : /pesca/.test(r)
                          ? ['fishing-pole', 'pesca']
                          : ['male', 'conversa'];
};
let mapCat = '';
{
  const m0 = openMap;
  $set_openMap(function () {
    if (!MAP || !P) return;
    if (MAP.kind !== 'city') return m0();
    const mw = 960,
      mh = Math.round((mw * MAP.H) / MAP.W),
      VG = (!MAP.inside && MAP.def.viagens) || [],
      N = NPCE.map((n, i) => [n, i, NPC_CAT(n), cheb(P, n)])
        .filter(q => !q[0].guarda)
        .sort((a, b) => a[3] - b[3]),
      cats = [...new Map(N.map(q => [q[2][1], q[2][0]]))];
    if (!cats.some(q => q[0] === mapCat)) mapCat = ''; // o filtro da outra cidade escondia todo mundo nesta
    openWin(
      'Mapa de ' + esc(MAP.def.nome),
      `<div class="nmapa"><div class="nmc"><canvas id="bm" width="${mw}" height="${mh}"></canvas><div class="nleg"><span><i style="background:#fff"></i>você</span><span><i style="background:#f2d488"></i>NPC</span><span><i style="background:#7ee0a8"></i>jogador</span><span><i style="background:#4fc3ff"></i>grupo</span><span><i style="background:#ffd166"></i>objetivo</span></div></div>
    <aside>${VG.length ? `<h4>Viagem rápida</h4><div class="nvg">${VG.map((v, i) => `<button data-vg="${i}">${ic('magic-portal')}<span>${esc(v.n)}</span></button>`).join('')}</div>` : ''}<h4>Ir até alguém</h4><input id="mapQ" placeholder="Buscar pelo nome ou função…"><div class="ncat"><button data-ca="" aria-pressed="${!mapCat}">Todos</button>${cats.map(([n, i]) => `<button data-ca="${n}" aria-pressed="${mapCat === n}" title="${n}">${ic(i)}</button>`).join('')}</div><div class="nnl">${N.map(([n, i, c, d]) => `<button data-gn="${i}" data-c="${c[1]}" ${mapCat && mapCat !== c[1] ? 'hidden' : ''}>${ic(c[0])}<span><b>${esc(n.n)}</b><small>${esc(n.role || '')}</small></span><em>${d <= 1 ? 'aqui' : d + ' m'}</em></button>`).join('')}</div></aside></div><p class="mut">Clique em qualquer lugar do mapa e o herói vai andando até lá.</p>`,
      {
        cls: 'enorme',
        after: b => {
          const c = b.querySelector('#bm'),
            g = c.getContext('2d'),
            sx = mw / MAP.W,
            sy = mh / MAP.H,
            base = document.createElement('canvas');
          base.width = mw;
          base.height = mh;
          {
            const q = base.getContext('2d');
            q.imageSmoothingQuality = 'high';
            q.drawImage(MAP.mini, 0, 0, mw, mh);
            const v = q.createRadialGradient(mw / 2, mh / 2, mh * 0.45, mw / 2, mh / 2, mw * 0.62);
            v.addColorStop(0, 'rgba(20,12,4,.10)');
            v.addColorStop(1, 'rgba(10,6,2,.62)');
            q.fillStyle = v;
            q.fillRect(0, 0, mw, mh);
            const ocup = [],
              rot = (t, x, y, s, cor) => {
                q.font = `700 ${s}px Cinzel, serif`;
                const w = q.measureText(t).width + 14,
                  h = s + 8;
                x = clamp(x, w / 2 + 3, mw - w / 2 - 3);
                for (const dy of [0, 20, -20, 38, -38]) {
                  const R = [x - w / 2, y + dy - h / 2, w, h];
                  if (
                    R[1] < 2 ||
                    R[1] + h > mh - 2 ||
                    ocup.some(o => R[0] < o[0] + o[2] && R[0] + w > o[0] && R[1] < o[1] + o[3] && R[1] + h > o[1])
                  )
                    continue;
                  ocup.push(R);
                  q.fillStyle = 'rgba(14,9,5,.80)';
                  q.strokeStyle = cor;
                  q.lineWidth = 1;
                  q.beginPath();
                  q.roundRect(...R, 5);
                  q.fill();
                  q.stroke();
                  q.fillStyle = cor;
                  q.textAlign = 'center';
                  q.textBaseline = 'middle';
                  q.fillText(t, x, y + dy + 1);
                  return;
                }
              };
            const Z = new Map();
            for (const z of MAP.zonas) if (z.r[2] - z.r[0] < MAP.W - 2 && !Z.has(z.n)) Z.set(z.n, z);
            for (const p of MAP.portals) rot('Portal das Cidades', p.x * sx, (p.y - 3) * sy, 12, '#8fe8ff');
            if (MAP.portal) rot('Dungeons', MAP.portal.tx * sx, (MAP.portal.ty - 3) * sy, 12, '#c9a4ff');
            for (const z of [...Z.values()].sort((a, d) => d.r[2] - d.r[0] - (a.r[2] - a.r[0])))
              rot(z.n, ((z.r[0] + z.r[2]) / 2) * sx, ((z.r[1] + z.r[3]) / 2) * sy, 13, '#f2d488');
          }
          const pinta = () => {
            if (!c.isConnected || !P || !MAP) return;
            g.drawImage(base, 0, 0);
            for (const [n, , q] of N) {
              if (mapCat && mapCat !== q[1]) continue;
              g.fillStyle = '#1a1206';
              g.beginPath();
              g.arc(n.x * sx, n.y * sy, 4.4, 0, 7);
              g.fill();
              g.fillStyle = '#f2d488';
              g.beginPath();
              g.arc(n.x * sx, n.y * sy, 3.1, 0, 7);
              g.fill();
            }
            miniMarks(g, (x, y) => [x * sx, y * sy], mw, mh);
            if (P.path && P.path.length) {
              g.strokeStyle = 'rgba(255,255,255,.75)';
              g.setLineDash([5, 4]);
              g.lineWidth = 2;
              g.beginPath();
              g.moveTo(P.x * sx, P.y * sy);
              for (const q of P.path) g.lineTo(q.x * sx, q.y * sy);
              g.stroke();
              g.setLineDash([]);
            }
            const a = { 0: Math.PI / 2, 1: -Math.PI / 2, 2: Math.PI, 3: 0 }[P.dir] || 0,
              r = 10 + Math.sin(performance.now() / 300) * 1.5;
            g.save();
            g.translate(P.x * sx, P.y * sy);
            g.strokeStyle = 'rgba(255,255,255,.5)';
            g.lineWidth = 2;
            g.beginPath();
            g.arc(0, 0, r + 5, 0, 7);
            g.stroke();
            g.rotate(a);
            g.fillStyle = '#fff';
            g.strokeStyle = '#000';
            g.beginPath();
            g.moveTo(r, 0);
            g.lineTo(-r * 0.7, r * 0.7);
            g.lineTo(-r * 0.3, 0);
            g.lineTo(-r * 0.7, -r * 0.7);
            g.closePath();
            g.fill();
            g.stroke();
            g.restore();
            setTimeout(() => requestAnimationFrame(pinta), 60);
          };
          pinta();
          b.querySelectorAll('[data-vg]').forEach(
            x =>
              (x.onclick = () => {
                const v = VG[+x.dataset.vg];
                if (VG.some(q => cheb(q, P) <= 6)) saltaPara(v);
                else {
                  const p = VG.slice().sort((a, d) => cheb(a, P) - cheb(d, P))[0];
                  uiCloseAll();
                  $set_goal({ x: p.x, y: p.y });
                  P.path = findPath(P.x, P.y, (x, y) => x === p.x && y === p.y, 48000);
                  log(`Indo até a pedra de viagem mais perto (${p.n}). Lá você escolhe o destino.`, 'b');
                }
              }),
          );
          const filtra = () => {
            const q = b.querySelector('#mapQ').value.toLowerCase();
            b.querySelectorAll('[data-gn]').forEach(
              x => (x.hidden = (mapCat && x.dataset.c !== mapCat) || (q && !x.textContent.toLowerCase().includes(q))),
            );
            b.querySelectorAll('[data-ca]').forEach(x => x.setAttribute('aria-pressed', x.dataset.ca === mapCat));
          };
          b.querySelectorAll('[data-gn]').forEach(x => (x.onclick = () => walkToNpc(NPCE[+x.dataset.gn])));
          b.querySelectorAll('[data-ca]').forEach(
            x =>
              (x.onclick = () => {
                mapCat = x.dataset.ca;
                filtra();
              }),
          );
          b.querySelector('#mapQ').oninput = filtra;
          b.querySelector('#mapQ').onkeydown = e => e.stopPropagation();
          filtra();
          c.onclick = e => {
            const r = c.getBoundingClientRect(),
              f = findFree(
                Math.floor(((e.clientX - r.left) / r.width) * MAP.W),
                Math.floor(((e.clientY - r.top) / r.height) * MAP.H),
              );
            if (!f) return;
            uiCloseAll();
            $set_goal({ x: f[0], y: f[1] });
            P.path = findPath(P.x, P.y, (x, y) => x === f[0] && y === f[1], 48000);
          };
        },
      },
    );
  });
}
/* ---------- celular: tudo o que não cabe em cima ---------- */
$set_openMore(function () {
  const G = [
      [
        'Aventura',
        [
          ['Missões', 'scroll-unfurled', openMissions],
          ['Mapa', 'treasure-map', openMap],
          ['Viagem', 'magic-portal', openTravel],
          ['Minas', 'ore', openMines],
          ['Profissões', 'mining', () => openProf()],
        ],
      ],
      [
        'Herói',
        [
          ['Habilidades', 'spell-book', openSkills],
          ['Pets', 'paw', () => openPets()],
          ['Visual', 'angel-outfit', () => openVisual()],
          ['Macro', 'sands-of-time', openMacro],
        ],
      ],
      [
        'Com outros',
        [
          ['Grupo', 'triple-yin', openParty],
          ['Raide e 5×5', 'crossed-swords', () => openPartidas()],
          ['Guilda', 'castle', () => openGuilda()],
          ['Ranks', 'trophy-cup', () => openRanks()],
          ['Amigos', 'heart-plus', openFriends],
          ['Emotes', 'sparkles', openEmotes],
          ['Presente', 'present', openGift],
        ],
      ],
    ],
    F = G.flatMap(g => g[1]);
  openWin(
    'Tudo',
    G.map(
      ([t, L]) =>
        `<h4>${t}</h4><div class="ngrid">${L.map(q => `<button class="ncard" data-mo="${F.indexOf(q)}">${ic(q[1])}<b>${q[0]}</b></button>`).join('')}</div>`,
    ).join(''),
    {
      ico: 'star-medal',
      after: b => b.querySelectorAll('[data-mo]').forEach(x => (x.onclick = () => F[+x.dataset.mo][2]())),
    },
  );
});
/* botões que guardavam a função antiga passam a chamar a nova */
document.querySelectorAll('#top [data-m]').forEach(b => {
  const f = {
    menu: () => openMenu(),
    quest: () => openMissions(),
    pets: () => openPets(),
    prof: () => openProf(),
    map: () => openMap(),
    party: () => openParty(),
    more: () => openMore(),
  }[b.dataset.m];
  if (f)
    b.addEventListener(
      'click',
      e => {
        e.stopImmediatePropagation();
        f();
      },
      true,
    );
});

export { irNpc, barra, CLS_I, menuTab };
