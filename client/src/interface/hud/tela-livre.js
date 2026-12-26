import '../../jogo/casa/salao-guilda.js'; // ordem de carga
import { $, cheb } from '../../core/util.js';
import { zoom, camY, camX, P, MONS, MAP, now, cw, ch_ } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { ecen } from '../../motor/efeitos/particulas.js';
import { deOutro79 } from '../../motor/efeitos/pecas.js';
import { $set_hurtPlayer, hurtPlayer, $set_dmgMon, dmgMon } from '../../jogo/combate/dano.js';
import { zoomTela, ZOOM } from '../../motor/desenho/quadro.js';
import { openMenu, $set_openMenu } from '../janelas/menu.js';
import { OL, $set_olShow, olShow } from '../../rede/online.js';
import { menuTab } from '../janelas/janelas.js';
/* =====================================================================
   TELA LIVRE (v79) — ver o herói e a mecânica sem mudar painel de lugar
   · Câmera no espaço livre (render.js usa livre79).
   · Modo combate: os painéis que não são da luta ficam quase
     transparentes e o clique atravessa. Parar o mouse em cima os traz.
   · Painel que dá passagem: clareia se o herói, o alvo ou o chefe
     estiver atrás dele.
   · Câmera mais longe em chefe, raide e quest.
   · Magias dos outros jogadores transparentes.
   Tudo liga e desliga no Menu › Gráficos (fica neste aparelho).
   ===================================================================== */
const TELA = Object.assign(
  { luta: 1, passa: 1, longe: 1, outros: 0.4 },
  (() => {
    try {
      return JSON.parse(localStorage.getItem('aldor-tela') || '{}');
    } catch (e) {
      return {};
    }
  })(),
);
var OUTROS79 = TELA.outros;
const telaSalva = () => {
  OUTROS79 = TELA.outros;
  try {
    localStorage.setItem('aldor-tela', JSON.stringify(TELA));
  } catch (e) {}
};
const LV79 = { t: 0, b: 0, l: 0, r: 0, em: 0, ok: 0 },
  AL79 = { t: 0, b: 0, l: 0, r: 0 };
/* quanto os painéis ocupam de cada lado */
function livre79() {
  const a = performance.now();
  if (a - LV79.em > 350) {
    LV79.em = a;
    const T0 = $('top'),
      B0 = $('bar'),
      h = ch_,
      vis = e => e && !e.hidden && e.offsetParent !== null;
    let t = 0,
      b = 0;
    if (vis(T0)) {
      const r = T0.getBoundingClientRect();
      if (r.top < h * 0.3 && r.width > cw * 0.3) t = r.bottom;
    }
    if (vis(B0)) {
      const r = B0.getBoundingClientRect();
      if (r.bottom > h * 0.7) b = h - r.top;
    }
    AL79.t = Math.min(t * 0.85, h * 0.26);
    AL79.b = Math.min(b, h * 0.34);
    AL79.l = AL79.r = cw < 760 ? 24 : 150;
    if (!LV79.ok) {
      LV79.ok = 1;
      Object.assign(LV79, AL79);
    }
  }
  for (const k of ['t', 'b', 'l', 'r']) {
    const d = AL79[k] - LV79[k];
    LV79[k] = Math.abs(d) < 0.6 ? AL79[k] : LV79[k] + d * 0.12;
  }
  return LV79;
}
/* ---------- chefe à vista: a câmera afasta ---------- */
function zoomChefe79() {
  const perto =
      TELA.longe && P && MAP && (MAP.raide || MONS.some(m => m.boss && m.hp > 0 && !m.dummy && cheb(P, m) < 11)),
    al = perto ? 0.84 : 1,
    z = ZOOM.chefe || 1;
  if (z === al) return;
  ZOOM.chefe = Math.abs(z - al) < 0.004 ? al : z + (al - z) * 0.05;
  zoomTela();
}
/* ---------- modo combate ---------- */
const PNL79 = ['top', 'loc', 'side', 'chat', 'res', 'mm', 'dpsM', 'pty', 'evB', 'qk', 'bar'],
  SUMIR79 = new Set(['top', 'loc', 'side', 'chat', 'res', 'evB', 'qk']),
  MOU79 = { x: -1, y: -1, em: null, t: 0 };
let lutaAte79 = 0;
{
  const d0 = dmgMon;
  $set_dmgMon(function (m, a, o) {
    const v = d0(m, a, o);
    if (v > 0 && m && !m.dummy) lutaAte79 = now + 3800;
    return v;
  });
  const h0 = hurtPlayer;
  $set_hurtPlayer(function (m, a, p) {
    lutaAte79 = now + 3800;
    return h0(m, a, p);
  });
}
addEventListener(
  'pointermove',
  e => {
    if (e.pointerType !== 'mouse') return;
    MOU79.x = e.clientX;
    MOU79.y = e.clientY;
  },
  { passive: true },
);
const emLuta79 = () => now < lutaAte79 || !!(MAP && (MAP.raide || MAP.arena));
setInterval(() => {
  const hud = $('hud');
  if (!hud || hud.hidden || !P || !MAP) return;
  const lt = TELA.luta && emLuta79() && !hud.classList.contains('lay-ed') && !hud.classList.contains('ed-on');
  hud.classList.toggle('luta79', !!lt);
  const A = [];
  if ((TELA.passa && now < lutaAte79 + 4000) || MAP.raide) {
    const alv = [P, P.tgt, ...MONS.filter(m => m.boss)].filter(q => q && (q === P || q.hp > 0));
    for (const q of alv) {
      const [x, y] = ecen(q),
        z = zoom * 22 * (q.scale || 1);
      A.push([(x - camX) * zoom - z, (y - camY) * zoom - z * 1.3, z * 2, z * 2.4]);
    }
  }
  let em = null;
  for (const id of PNL79) {
    const e = $(id);
    if (!e || e.hidden || e.offsetParent === null) continue;
    const r = e.getBoundingClientRect(),
      dentro = MOU79.x >= r.left && MOU79.x <= r.right && MOU79.y >= r.top && MOU79.y <= r.bottom,
      foco = e.contains(document.activeElement) && document.activeElement !== document.body;
    if (dentro) em = id;
    const vivo = foco || (dentro && MOU79.em === id && performance.now() - MOU79.t > 260);
    e.classList.toggle('vivo79', vivo);
    e.classList.toggle(
      'passa79',
      !vivo && TELA.passa && A.some(([x, y, w, h]) => x < r.right && x + w > r.left && y < r.bottom && y + h > r.top),
    );
  }
  if (em !== MOU79.em) {
    MOU79.em = em;
    MOU79.t = performance.now();
  }
}, 120);
/* ---------- magias dos outros ---------- */
{
  const s0 = olShow;
  $set_olShow(function (e, id, ts) {
    if (OL.pvp || (e.bt && !e.pm) || TELA.outros >= 1) return s0(e, id, ts);
    return deOutro79(() => s0(e, id, ts));
  });
}
/* ---------- opções no Menu › Gráficos ---------- */
{
  const m0 = openMenu;
  $set_openMenu(function (t) {
    m0(t);
    const b = document.querySelector('#winB .ncorpo');
    if (!b || menuTab !== 'graficos') return;
    const L = [
      [
        'luta',
        'Modo combate',
        'Na luta, menus e chat ficam quase transparentes e o clique atravessa. Pare o mouse em cima para trazer de volta.',
      ],
      ['passa', 'Painel que dá passagem', 'O painel clareia quando o herói, o alvo ou o chefe está atrás dele.'],
      ['longe', 'Câmera mais longe em chefe e quest', 'Volta ao normal quando a luta acaba.'],
    ];
    b.insertAdjacentHTML(
      'beforeend',
      `<h4>Tela durante a luta</h4>${L.map(([k, n, d]) => `<button class="nop" data-tl="${k}" role="switch" aria-checked="${!!TELA[k]}"><span><b>${n}</b><small>${d}</small></span><i></i></button>`).join('')}<h4>Magias dos outros jogadores</h4><div class="nseg">${[
        [1, 'Normais'],
        [0.4, 'Transparentes'],
        [0.15, 'Bem fracas'],
        [0, 'Desligadas'],
      ]
        .map(([v, n]) => `<button data-ot="${v}" aria-pressed="${TELA.outros === v}">${n}</button>`)
        .join(
          '',
        )}</div><p class="mut">Vale para grupo, raide e cidade. No PvP e nos golpes de chefe nada fica transparente.</p>`,
    );
    b.querySelectorAll('[data-tl]').forEach(
      x =>
        (x.onclick = () => {
          TELA[x.dataset.tl] = TELA[x.dataset.tl] ? 0 : 1;
          telaSalva();
          sfx('click', 0.5);
          openMenu();
        }),
    );
    b.querySelectorAll('[data-ot]').forEach(
      x =>
        (x.onclick = () => {
          TELA.outros = +x.dataset.ot;
          telaSalva();
          sfx('click', 0.5);
          openMenu();
        }),
    );
  });
}

export { telaSalva, TELA, OUTROS79, livre79, zoomChefe79 };
