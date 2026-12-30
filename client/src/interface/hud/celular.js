import '../../adm/poderes.js'; // ordem de carga
import { $ } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { held, DIREC } from '../../jogo/heroi/movimento.js';
import { cv } from '../../motor/desenho/quadro.js';
import { SCREEN, $set_show, show, uiCloseAll, ic, openWin } from '../base.js';
import { $set_openWheel, openWheel } from '../janelas/roda.js';
import { openMap } from '../janelas/mapa.js';
import { openMenu } from '../janelas/menu.js';
import { $set_tutShow, tutShow } from '../entrada/tutorial.js';
import { chatRender } from './chat.js';
import { LAY, layMenu, ehCel } from './arranjo.js';
/* =====================================================================
   CELULAR (v103) — liga o arranjo de celular (css/cel103.css), menu com
   tudo, conversa que abre no toque e direcional de arrastar.
   ===================================================================== */
const celOn = () => document.body.classList.contains('cel');
function celAjusta() {
  const b = document.body.classList;
  b.toggle('cel', ehCel());
  b.toggle('deitado', ehCel() && innerWidth > innerHeight * 1.05);
  b.toggle('coarse', matchMedia('(pointer:coarse)').matches);
  const v = window.visualViewport;
  document.documentElement.style.setProperty(
    '--kb',
    v ? Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)) + 'px' : '0px',
  );
}
celAjusta();
addEventListener('resize', celAjusta);
if (window.visualViewport) visualViewport.addEventListener('resize', celAjusta);
/* ---------- menu com todos os botões ---------- */
function openCel() {
  const G = [...document.querySelectorAll('#top .tf1')].map(f => [
      f.querySelector('.tfn').textContent,
      [...f.querySelectorAll('.tb')],
    ]),
    T = G.flatMap(g => g[1]),
    adm = $('admB');
  const bt = (i, ic0, n, x = '') => `<button data-ce="${i}"${x}>${ic0}<span>${n}</span></button>`,
    dos = e => {
      const d = e.querySelector('.dot'),
        k = e.classList.contains('on') ? ' class="on"' : e.classList.contains('desl') ? ' class="desl"' : '';
      return bt(
        T.indexOf(e),
        (e.querySelector('[data-i]') || {}).innerHTML || '',
        e.querySelector('.lb').textContent,
        k,
      ).replace('</button>', d && !d.hidden ? '<i class="dot"></i></button>' : '</button>');
    };
  openWin(
    'Menu',
    G.map(([t, L]) => `<h4>${t}</h4><div class="celG">${L.map(dos).join('')}</div>`).join('') +
      `<h4>Jogo</h4><div class="celG">${bt('conta', ic('crown'), 'Conta')}${bt('jogo', ic('star-medal'), 'Opções')}${bt('graficos', ic('sparkles'), 'Gráficos')}${bt('som', ic('shouting'), 'Som')}${bt('controles', ic('fist'), 'Controles')}${bt('lay', ic('scroll-unfurled'), 'Painéis')}${bt('npc', ic('male'), 'Pessoas')}${adm && !adm.hidden && adm.isConnected ? bt('adm', ic('crown'), 'ADM', ' class="adm"') : ''}</div>`,
    {
      ico: 'star-medal',
      after: b =>
        b.querySelectorAll('[data-ce]').forEach(
          x =>
            (x.onclick = () => {
              const k = x.dataset.ce;
              if (/^(conta|jogo|graficos|som|controles)$/.test(k)) {
                openMenu(k);
                document.querySelector('#win .win').scrollTop = 0;
                return;
              }
              if (k === 'npc') return openMap();
              if (k === 'lay') {
                uiCloseAll();
                return layMenu();
              }
              if (k === 'adm') {
                uiCloseAll();
                return adm.click();
              }
              const e = T[+k],
                liga = /^(atk|seguir)$/.test(e.dataset.m);
              if (!liga) uiCloseAll();
              e.click();
              if (liga) setTimeout(openCel, 30);
            }),
        ),
    },
  );
}
/* na janela, antes de todos: o botão já tem outros ouvintes que abririam só as opções */
window.addEventListener(
  'click',
  e => {
    if (!celOn() || !(e.target.closest && e.target.closest('#menuB')) || LAY.on) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    openCel();
  },
  true,
);
/* bolinha no Menu quando um botão que está lá dentro tem novidade */
setInterval(() => {
  if (!celOn() || SCREEN !== 'game') return;
  const m = $('menuB'),
    v = [...document.querySelectorAll('#top .tf1 .tb')].some(b => {
      const d = b.querySelector('.dot');
      return d && !d.hidden && !b.offsetWidth;
    });
  v ? (m.dataset.ponto = 1) : delete m.dataset.ponto;
}, 1000);
/* ---------- conversa ---------- */
(function () {
  const c = $('chat'),
    fecha = () => {
      if (!c.classList.contains('aberto')) return;
      c.classList.remove('aberto');
      $('chI').blur();
      chatRender();
    };
  addEventListener(
    'click',
    e => {
      if (!celOn()) return;
      if (!c.classList.contains('aberto')) {
        if (c.contains(e.target)) {
          c.classList.remove('min');
          c.classList.add('aberto');
          e.stopPropagation();
          e.preventDefault();
          chatRender();
        }
        return;
      }
      if (e.target.closest('#chMin')) {
        e.stopPropagation();
        e.preventDefault();
        fecha();
      }
    },
    true,
  );
  cv.addEventListener(
    'pointerdown',
    e => {
      if (celOn() && c.classList.contains('aberto')) {
        e.stopImmediatePropagation();
        fecha();
      }
    },
    true,
  );
  $('chI').addEventListener('focus', () => {
    if (celOn()) c.classList.add('aberto');
  });
  const s0 = show;
  $set_show(function (s) {
    s0(s);
    if (s === 'game') chatRender();
  });
})();
/* ---------- direcional: arrasta para andar ---------- */
(function () {
  const j = document.createElement('div'),
    k = document.createElement('i');
  j.id = 'joy';
  j.setAttribute('aria-label', 'Direcional');
  j.append(k);
  $('hud').insertBefore(j, $('bar'));
  let id = null,
    t = '';
  const poe = n => {
      if (n === t) return;
      const i = held.indexOf(t);
      if (i >= 0) held.splice(i, 1);
      t = n;
      if (n) held.push(n);
    },
    solta = () => {
      id = null;
      DIREC.on = 0;
      poe('');
      k.style.transform = '';
      j.classList.remove('usa');
    };
  const mexe = e => {
    const r = j.getBoundingClientRect(),
      R = r.width / 2,
      x = e.clientX - r.left - R,
      y = e.clientY - r.top - R,
      d = Math.hypot(x, y),
      m = Math.min(1, (R * 0.72) / (d || 1));
    k.style.transform = `translate(${x * m}px,${y * m}px)`;
    if (d < R * 0.22) {
      DIREC.on = 0;
      return poe('');
    }
    /* anda no ângulo exato do dedo. Empurrando de leve, anda devagar */
    DIREC.x = x / d;
    DIREC.y = y / d;
    DIREC.k = d < R * 0.45 ? 0.6 : 1;
    DIREC.on = 1;
    const h = t === 'pl' || t === 'pr' ? 1.25 : t ? 0.8 : 1;
    poe(Math.abs(x) * h > Math.abs(y) ? (x < 0 ? 'pl' : 'pr') : y < 0 ? 'pu' : 'pd');
  };
  j.addEventListener('pointerdown', e => {
    if (id != null) return;
    id = e.pointerId;
    try {
      j.setPointerCapture(id);
    } catch (x) {}
    j.classList.add('usa');
    mexe(e);
    e.preventDefault();
    e.stopPropagation();
  });
  j.addEventListener('pointermove', e => {
    if (e.pointerId === id) mexe(e);
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    j.addEventListener(n, e => {
      if (e.pointerId === id) solta();
    });
  addEventListener('blur', solta);
  document.addEventListener('visibilitychange', solta);
})();
/* ---------- roda de habilidades: maior que a tela, começa no meio e não pula a cada ponto ---------- */
{
  const w0 = openWheel;
  let pos = null,
    em = 0;
  $set_openWheel(function (...a) {
    const r = w0(...a);
    if (!celOn()) return r;
    const s = document.querySelector('#winB svg.wheel');
    if (!s) return r;
    const c = document.createElement('div');
    c.className = 'celR';
    s.before(c);
    c.append(s);
    if (!pos || performance.now() - em > 60e3)
      pos = [(c.scrollWidth - c.clientWidth) / 2, (c.scrollHeight - c.clientHeight) / 2];
    c.scrollLeft = pos[0];
    c.scrollTop = pos[1];
    em = performance.now();
    c.onscroll = () => {
      pos = [c.scrollLeft, c.scrollTop];
      em = performance.now();
    };
    return r;
  });
}
/* em pé, o alvo e o chefe ficam embaixo da caixa da esquerda, que muda de altura na dungeon */
setInterval(() => {
  const b = document.body;
  if (!celOn() || SCREEN !== 'game' || b.classList.contains('deitado')) {
    b.style.removeProperty('--ct');
    return;
  }
  const v = Math.max(
    ...['side', 'res', 'ptH'].map(i => {
      const e = $(i);
      return e && !e.hidden && e.offsetHeight ? e.getBoundingClientRect().bottom : 0;
    }),
  );
  if (v > 0) b.style.setProperty('--ct', Math.round(Math.min(innerHeight * 0.42, v + 7)) + 'px');
}, 350);
{
  const i = $('chI'),
    t = i.placeholder,
    f = () => {
      i.placeholder = celOn() ? 'Escreva aqui…' : t;
    };
  f();
  addEventListener('resize', f);
}
{
  const s0 = tutShow;
  $set_tutShow(function () {
    s0();
    if (!celOn()) return;
    const t = {
      0: 'Você chegou a Aldor! Toque no chão ou arraste o direcional para andar.',
      1: 'Esta é a Anciã Mirela. Toque nela para conversar.',
      5: 'Toque no primeiro botão da barra para usar uma habilidade.',
      6: 'Derrote 3 monstros: toque neles para atacar.',
      9: 'Pronto! Siga a história no aviso de cima. No Menu você acha tudo: viagem, pets, guilda e mais. Boa aventura!',
    }[CH.tut];
    if (t) $('tutT').textContent = t;
  });
}

export { celOn };
