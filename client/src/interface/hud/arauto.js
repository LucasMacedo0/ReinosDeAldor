import '../../motor/desenho/estacoes.js'; // ordem de carga
import { $, esc } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { EV_TIPOS } from '../../dados/eventos.js';
import { sfx } from '../../motor/audio.js';
import { getCity } from '../../jogo/mundo/cidades.js';
import { $set_banner, banner, log, SCREEN } from '../base.js';
import { $set_socRecv, socRecv } from '../../rede/social.js';
import { $set_ivRecv, ivRecv, ivC } from '../../jogo/eventos/invasao.js';
import { icHD } from '../janelas/brasoes.js';
import { openEventos, EVT, evT, $set_evRecv, evRecv } from '../../jogo/eventos/eventos.js';
/* =====================================================================
   ARAUTO (v94) — faixa bonita que desce na tela de todos quando algo
   grande começa: evento, bônus, invasão, chefe da cidade ou aviso.
   arauto({ t: título, s: frase, k: texto pequeno, i: ícone, c: cor, b: [texto do botão, ação] })
   ===================================================================== */
const ARA = { L: [], on: 0 };
function arauto(o) {
  if (SCREEN !== 'game' || !CH) return;
  ARA.L.push(o);
  if (ARA.L.length > 4) ARA.L.shift();
  if (!ARA.on) araPasso();
}
function araPasso() {
  const o = ARA.L.shift();
  if (!o) {
    ARA.on = 0;
    return;
  }
  ARA.on = 1;
  const old = document.getElementById('arauto');
  if (old) old.remove();
  const el = document.createElement('div');
  el.id = 'arauto';
  el.setAttribute('role', 'status');
  el.style.setProperty('--c', o.c || '#f2d488');
  el.innerHTML = `<div class="ar-l"></div><div class="ar-c"><i class="ar-i">${icHD(o.i || 'falling-star')}</i><div class="ar-t"><small>${esc(o.k || 'Anúncio do reino')}</small><b>${esc(o.t)}</b>${o.s ? `<span>${esc(o.s)}</span>` : ''}</div>${o.b ? `<button class="gbtn">${esc(o.b[0])}</button>` : ''}<u class="ar-b"></u></div>${Array.from({ length: 14 }, (_, i) => `<em style="--x:${(i * 37) % 100}%;--d:${((i * 0.19) % 1.4).toFixed(2)}s;--z:${2 + (i % 3)}px"></em>`).join('')}`;
  $('hud').appendChild(el);
  sfx('tadaa');
  const vai = () => {
    if (el._f) return;
    el._f = 1;
    el.classList.add('fim');
    setTimeout(() => {
      el.remove();
      araPasso();
    }, 450);
  };
  const b = el.querySelector('button');
  if (b)
    b.onclick = () => {
      vai();
      o.b[1]();
    };
  setTimeout(vai, o.ms || 7500);
}
{
  const e0 = evRecv;
  $set_evRecv(function (m) {
    e0(m);
    if (m.t !== 'evx' || !m.e) return;
    const e = m.e,
      I = EV_TIPOS[e.k];
    if (!I || evT() > e.fim) return;
    EVT.avis = e.id;
    log(`Evento começando: ${I.n}!`, 'p');
    arauto({
      k: 'Evento começando agora em Valdória',
      t: I.n,
      s: I.d,
      i: I.i,
      c: I.c,
      b: ['Participar', () => openEventos('agenda')],
    });
  });
  const s0 = socRecv;
  $set_socRecv(function (m) {
    if (m.t === 'say') {
      log(m.text, 'p');
      return arauto({ k: 'Aviso para todos', t: m.text, i: 'shouting', c: '#ffd76a' });
    }
    if (m.t === 'ev' && !m.quiet && m.ev && m.ev.until) {
      const b0 = banner;
      $set_banner(() => {});
      try {
        s0(m);
      } finally {
        $set_banner(b0);
      }
      const e = m.ev,
        f = v => '×' + String(v).replace('.', ',');
      return arauto({
        k: 'Bônus ligado para todos',
        t: [e.xp > 1 && `Experiência ${f(e.xp)}`, e.drop > 1 && `Itens ${f(e.drop)}`, e.gold > 1 && `Ouro ${f(e.gold)}`]
          .filter(Boolean)
          .join(' · '),
        s: `Aproveite até ${new Date(e.until).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}.`,
        i: 'falling-star',
        c: '#8ad8ff',
      });
    }
    if (m.t === 'wb' && m.novo && m.b) {
      const b0 = banner;
      $set_banner(() => {});
      try {
        s0(m);
      } finally {
        $set_banner(b0);
      }
      return arauto({
        k: 'Um chefe apareceu',
        t: m.b.name,
        s: `Ele está em ${(getCity(m.b.city) || {}).nome || 'uma cidade'}. Todos podem lutar juntos!`,
        i: 'evil-minion',
        c: '#ff7a5a',
      });
    }
    s0(m);
  });
  const i0 = ivRecv;
  $set_ivRecv(function (m) {
    if (m.k !== 'ini' || !CH) return i0(m);
    const b0 = banner;
    $set_banner(() => {});
    try {
      i0(m);
    } finally {
      $set_banner(b0);
    }
    arauto({
      k: 'A cidade está sob ataque',
      t: `Invasão em ${ivC().nome}!`,
      s: `Defendam a ${ivC().praca}!`,
      i: 'crossed-swords',
      c: '#ff5a5a',
    });
  });
}

export { arauto };
