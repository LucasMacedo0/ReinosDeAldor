import '../../interface/hud/tela-livre.js'; // ordem de carga
import { clamp, $, cheb } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { SKBY } from '../../dados/classes/monge-invocador.js';
import { skIc } from '../../dados/icones/habilidades.js';
import { P, now, zoom, camY, camX, MAP, MONS } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { shake, flash, rnd, ecen } from '../../motor/efeitos/particulas.js';
import { TAU, eColumn, ei, f3, glow3, PAL3 } from '../../motor/efeitos/pecas.js';
import { SKFX } from '../../motor/magias/receitas.js';
import { flechaG, fitaF, anelF } from '../../motor/magias/arqueira/base.js';
import { nucleo, fio, soma, rumo } from '../../motor/magias/desenho/base.js';
import {
  trinca78,
  racha78,
  aneis78,
  brasas78,
  estouro78,
  golpe78,
  risca78,
  penumbra78,
} from '../../motor/efeitos/luz-golpes.js';
import { face } from '../mundo/mapas.js';
import { dmgMon, $set_dmgMon } from './dano.js';
import { nearest, specSkills } from './habilidades.js';
import { $set_render, render, cv } from '../../motor/desenho/quadro.js';
import { keyOf, keyLabel, normKey, REBIND, ACTIONS } from '../../motor/controles.js';
import { SCREEN } from '../../interface/base.js';
import { openMenu, $set_openMenu } from '../../interface/janelas/menu.js';
import { olAct } from '../../rede/online.js';
import { menuTab } from '../../interface/janelas/janelas.js';
/* =====================================================================
   GOLPE FINAL (v79) — o combo de quem joga na mão.
   · Cada acerto seguido sobe o contador; 3 s sem acertar e ele zera.
   · Com 10 acertos (e no mínimo 7 s desde o último), abre um botão perto
     do herói com um anel fechando. Apertou no instante certo: PERFEITO.
   · O golpe vale uma parte do dano que você causou desde o anterior
     (15% perfeito, 7,5% fora do tempo). Por isso o bônus é igual para
     todas as classes e níveis. O macro nunca aperta.
   ===================================================================== */
const CMB = { n: 0, last: 0, carga: 0, soma: 0, fim: -9e9, ab: 0, dur: 0, hit: 0, usos: 0, alvo: null },
  CMB_N = 10,
  CMB_ESP = 7000,
  CMB_JAN = 115,
  CMB_DEPOIS = 230,
  CMB_BOM = 0.15,
  CMB_OK = 0.075,
  CMB_PVP = 0.4;
const cmbOn = () => CH && CH.set.combo !== false,
  cmbPal = sp => ({ furia: 'ruina', selvagem: 'sombria' })[sp] || (PAL3[sp] ? sp : 'arcano');
{
  const d0 = dmgMon;
  $set_dmgMon(function (m, a, o = {}) {
    const h0 = m ? m.hp : 0,
      v = d0(m, a, o);
    if (!m || o.final || !(v > 0) || !P || P.dead || !cmbOn()) return v;
    /* carregado e sem poder abrir (janela aberta, tela sem foco): para de juntar. Minutos assim viravam um golpe que matava chefe */
    if (CMB.carga < CMB_N || CMB.ab || now - CMB.fim < CMB_ESP + 4000) CMB.soma += a * Math.min(1, h0 / v);
    if (o.dot || o.summ || o.small || now - CMB.hit < 90) return v;
    CMB.hit = CMB.last = now;
    CMB.n++;
    if (!CMB.ab) CMB.carga = Math.min(CMB_N, CMB.carga + 1);
    cmbNum();
    return v;
  });
}
/* ---------- a peça na tela ---------- */
const cmbE = (() => {
  const e = document.createElement('div');
  e.id = 'cmb';
  e.innerHTML = `<div id="cmbC" aria-hidden="true"><b></b><span>acertos</span><i>${'<u></u>'.repeat(CMB_N)}</i></div><button id="cmbB" type="button" aria-label="Golpe Final"><span class="ca"></span><span class="cm"></span><span class="ci"></span><kbd></kbd><em></em></button><div id="cmbT" role="status"></div>`;
  $('hud').appendChild(e);
  const q = s => e.querySelector(s);
  return {
    r: e,
    c: q('#cmbC'),
    n: q('#cmbC b'),
    u: [...e.querySelectorAll('#cmbC u')],
    b: q('#cmbB'),
    a: q('.ca'),
    i: q('.ci'),
    k: q('kbd'),
    d: q('#cmbB em'),
    t: q('#cmbT'),
  };
})();
function cmbNum() {
  const n = CMB.n,
    f = n >= 100 ? 4 : n >= 50 ? 3 : n >= 25 ? 2 : n >= 10 ? 1 : 0;
  cmbE.n.textContent = n;
  cmbE.c.dataset.f = f;
  cmbE.c.classList.add('on');
  cmbE.u.forEach((u, i) => u.classList.toggle('on', i < CMB.carga));
  cmbE.n.animate([{ transform: 'scale(1.32)' }, { transform: 'scale(1)' }], {
    duration: 170,
    easing: 'cubic-bezier(.2,.9,.3,1)',
  });
}
function cmbZera(tudo) {
  CMB.carga = 0;
  CMB.ab = 0;
  CMB.soma = 0;
  cmbE.b.classList.remove('on', 'ja');
  if (tudo) {
    CMB.n = 0;
    cmbE.c.classList.remove('on');
  } else cmbE.u.forEach(u => u.classList.remove('on'));
}
function cmbAbre() {
  CMB.ab = performance.now();
  CMB.dur = 860 + Math.random() * 420;
  const p = PAL3[cmbPal(CH.spec)],
    S = specSkills().slice(-1)[0];
  cmbE.r.style.setProperty('--c1', p[1]);
  cmbE.r.style.setProperty('--c2', p[2]);
  cmbE.r.style.setProperty('--c3', p[3]);
  cmbE.i.innerHTML = S ? skIc(S) : '';
  cmbE.k.textContent = matchMedia('(pointer:coarse)').matches ? 'toque' : keyLabel(keyOf('final'));
  cmbE.d.textContent = (CH.set.cbN || 0) < 6 ? 'aperte quando o anel encostar' : '';
  cmbE.b.classList.add('on');
}
function cmbAperta(ts) {
  if (!CMB.ab || !P || P.dead) return false;
  const t = (ts || performance.now()) - CMB.ab,
    dif = Math.abs(t - CMB.dur),
    perf = dif <= CMB_JAN;
  let m = P.tgt && P.tgt.hp > 0 ? P.tgt : null;
  const R = Math.max(2, CLASSES[CH.cls].range + 1);
  if (!m || cheb(P, m) > R + 2) m = nearest(P, R + 1)[0];
  if (!m) {
    cmbTxt('sem alvo', 'ok');
    cmbZera();
    CMB.fim = now;
    return true;
  }
  const V = CMB.soma * (perf ? CMB_BOM : CMB_OK) * (m.pvp || m.bt || m.ah ? CMB_PVP : 1),
    id = perf ? 'cb2' : 'cb1';
  CH.set.cbN = (CH.set.cbN || 0) + 1;
  cmbZera();
  CMB.fim = now;
  CMB.usos++;
  P.atkT = now;
  face(P, m);
  cmbTxt(perf ? 'PERFEITO!' : t < CMB.dur ? 'cedo' : 'tarde', perf ? 'perf' : 'ok');
  cmbE.b.animate(
    [
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: `translate(-50%,-50%) scale(${perf ? 1.7 : 1.15})`, opacity: 0 },
    ],
    { duration: perf ? 300 : 180, easing: 'ease-out' },
  );
  if (perf) sfx('click', 0.7);
  SKFX[id](P, m, null, () => cmbDano(m, V, perf), SKBY[id]);
  if (typeof olAct === 'function') olAct(id, [m]);
  return true;
}
/* o que sobrar do alvo passa para quem estiver do lado */
function cmbDano(m, V, perf) {
  const L = [m, ...MONS.filter(q => q !== m && q.hp > 0 && !m.pvp && cheb(q, m) <= 2).slice(0, 3)],
    col = PAL3[cmbPal(CH.spec)][2];
  for (const q of L) {
    if (!(V > 1) || q.hp <= 0) continue;
    const h = q.hp,
      v = dmgMon(q, V, { crit: perf, col, final: 1, ls: false });
    if (!(v > h)) break;
    V *= 1 - h / v;
  }
}
function cmbTxt(t, c) {
  const e = cmbE.t;
  e.textContent = t;
  e.className = c;
  e.getAnimations().forEach(a => a.cancel());
  e.animate(
    [
      { opacity: 0, transform: 'translate(-50%,-20%) scale(.6)' },
      { opacity: 1, transform: 'translate(-50%,-60%) scale(1.12)', offset: 0.18 },
      { opacity: 1, transform: 'translate(-50%,-80%) scale(1)', offset: 0.6 },
      { opacity: 0, transform: 'translate(-50%,-130%) scale(1)' },
    ],
    { duration: c === 'perf' ? 950 : 620, fill: 'forwards' },
  );
}
const cmbToque = matchMedia('(pointer:coarse)');
function cmbTick() {
  if (!CH || !P || !MAP || SCREEN !== 'game') return;
  if (!cmbOn()) {
    if (CMB.n || CMB.ab) cmbZera(1);
    return;
  }
  if (CMB.n && (now - CMB.last > 3000 || P.dead)) cmbZera(1);
  if (
    !CMB.ab &&
    CMB.carga >= CMB_N &&
    now - CMB.fim > CMB_ESP &&
    now - CMB.last < 700 &&
    $('win').hidden &&
    document.hasFocus()
  )
    cmbAbre();
  if (!CMB.ab) return;
  const t = performance.now() - CMB.ab,
    u = t / CMB.dur,
    [hx, hy] = ecen(P),
    cw1 = cv.clientWidth,
    ch1 = cv.clientHeight;
  let x = (hx - camX) * zoom + 104,
    y = (hy - camY) * zoom - 46;
  if (cmbToque.matches) {
    x = cw1 - 84;
    y = ch1 * 0.5;
  }
  x = clamp(x, 70, cw1 - 70);
  y = clamp(y, 150, ch1 - 235);
  cmbE.b.style.left = cmbE.t.style.left = x + 'px';
  cmbE.b.style.top = y + 'px';
  cmbE.t.style.top = y - 46 + 'px';
  const z = u < 1 ? 2.35 - 1.35 * u : Math.max(0.5, 1 - (t - CMB.dur) / 420);
  cmbE.a.style.transform = `scale(${z})`;
  cmbE.a.style.opacity = u < 1 ? Math.min(1, 0.25 + u) : 1 - (t - CMB.dur) / 320;
  cmbE.b.classList.toggle('ja', Math.abs(t - CMB.dur) <= CMB_JAN);
  if (t > CMB.dur + CMB_DEPOIS) {
    cmbZera();
    CMB.fim = now;
  }
}
{
  const r0 = render;
  $set_render(function () {
    r0();
    cmbTick();
  });
}
/* só vale tecla ou toque de verdade */
ACTIONS.push(['final', 'Golpe Final (combo)', 'f']);
addEventListener(
  'keydown',
  e => {
    if (
      !CMB.ab ||
      !e.isTrusted ||
      e.repeat ||
      REBIND ||
      /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') ||
      normKey(e.key) !== normKey(keyOf('final') || 'f')
    )
      return;
    e.preventDefault();
    e.stopImmediatePropagation();
    cmbAperta(e.timeStamp);
  },
  true,
);
cmbE.b.addEventListener('pointerdown', e => {
  if (!e.isTrusted) return;
  e.preventDefault();
  e.stopPropagation();
  cmbAperta(e.timeStamp);
});
/* ---------- o golpe de cada especialização ---------- */
for (const i of [1, 2]) SKBY['cb' + i] = { id: 'cb' + i, n: 'Golpe Final', k: 'hit', range: 9, tag: 'arcano' };
const CB_ESC = new Set(['ruina', 'sombria', 'vinganca', 'ossos', 'praga', 'sangue', 'espectral']),
  CB_TIPO = { guerreiro: 'corte', guardiao: 'corte', monge: 'soco', arqueira: 'flecha' };
function golpeFinal(s, t, hit, perf) {
  const sp = s === P && CH ? CH.spec : s.spec || s.sp || (s.snap && s.snap.spec),
    cls = s === P && CH ? CH.cls : s.cls,
    pal = cmbPal(sp),
    p = PAL3[pal],
    esc = CB_ESC.has(pal) ? 1 : 0,
    r = rumo(s, t),
    [X, Y] = ecen(t),
    me = s === P,
    z = perf ? 1 : 0.68,
    tipo = CB_TIPO[cls] || 'magia',
    V = tipo === 'corte' || tipo === 'soco' ? 90 : 170;
  if (perf && me) penumbra78(X, Y, 520, 0.42, '#05030a');
  if (tipo === 'corte') {
    golpe78(X, Y, 66 * z, r.a - 2.1, pal, { esc: esc * 0.9, life: 300 });
    risca78(X, Y, r.a + 0.8, 92 * z, pal, { esc, w: 44 * z, delay: 70, life: 360 });
    if (perf) risca78(X, Y, r.a - 0.8, 92, pal, { esc, w: 44, delay: 130, life: 330 });
  } else if (tipo === 'soco') {
    for (let i = 0; i < (perf ? 3 : 1); i++)
      anelF(X - Math.cos(r.a) * (26 - i * 14), Y - Math.sin(r.a) * (26 - i * 14), r.a, pal, 30 + i * 12, i * 40);
    golpe78(X, Y, 50 * z, r.a - 1.8, pal, { esc: 0, life: 260 });
  } else if (tipo === 'flecha') {
    f3(V, (g, k) => {
      const tr = Array.from({ length: 10 }, (_, i) => {
          const q = Math.max(0, k - (9 - i) * 0.05);
          return [r.x + (X - r.x) * q, r.y + (Y - r.y) * q];
        }),
        x = tr[9][0],
        y = tr[9][1];
      fitaF(g, tr, p, 34 * z);
      flechaG(g, x, y, r.a, p, 54 * z, { w: 1.9 * z });
      glow3(x, y, 60 * z, p[1], 0.8);
    });
  } else {
    soma;
    f3(V, (g, k) =>
      soma(g, () => {
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU + k * 1.6,
            d = 92 * z * (1 - ei(k)) + 5;
          fio(
            g,
            [
              [X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8],
              [X + Math.cos(a - 0.12) * (d + 20), Y + Math.sin(a - 0.12) * (d + 20) * 0.8],
            ],
            [
              [6 * z, p[1], 0.6],
              [2, p[3]],
            ],
          );
        }
        nucleo(g, pal, X, Y, 20 + 24 * k, k);
      }),
    );
  }
  setTimeout(() => {
    const [x, y] = ecen(t);
    hit && hit();
    estouro78(x, y, 78 * z, pal, { n: perf ? 38 : 22, life: 430 });
    brasas78(x, y, perf ? 26 : 10, pal, { v: 260 * z });
    aneis78(x, y + 16, 74 * z, pal, perf ? 2 : 1, 6);
    if (perf) {
      eColumn(x, y + 16, 28, 170, pal, { life: 420 });
      for (let i = 0; i < 6; i++)
        racha78(trinca78(x, y + 16, (i / 6) * TAU + rnd(-0.3, 0.3), 70, 6), 5, pal, { h: 40, life: 900 });
      if (me) {
        shake(8);
        flash(p[2], 0.2);
      }
    } else if (me) shake(3);
  }, V);
}
SKFX.cb1 = (s, t, c, hit) => golpeFinal(s, t, hit, 0);
SKFX.cb2 = (s, t, c, hit) => golpeFinal(s, t, hit, 1);
/* liga e desliga no Menu › Jogo */
{
  const m0 = openMenu;
  $set_openMenu(function (t) {
    m0(t);
    const b = document.querySelector('#winB .ncorpo');
    if (!b || menuTab !== 'jogo') return;
    b.insertAdjacentHTML(
      'beforeend',
      `<button class="nop" id="oCmb" role="switch" aria-checked="${cmbOn()}"><span><b>Golpe Final (combo)</b><small>Aperte ${keyLabel(keyOf('final'))} quando o anel fechar. Perfeito dá 15% a mais de dano. O macro não aperta.</small></span><i></i></button>`,
    );
    b.querySelector('#oCmb').onclick = () => {
      CH.set.combo = !cmbOn();
      sfx('click', 0.5);
      openMenu();
    };
  });
}
