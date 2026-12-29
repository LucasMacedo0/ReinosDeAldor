import './menu.js'; // ordem de carga
import { $, T, fmt, esc, pl } from '../../core/util.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { now, P, RUN } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { TRAJE, ARMAS_V, TRAJES } from '../../dados/trajes/base.js';
import { effLook, miniLook, chLook, MINIS, folhaDe, gearOn } from '../../motor/personagem/aparencia.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { armaCarta, armaPrevia, arcoSkin, armaduraR, ARM } from '../../motor/personagem/armas.js';
import { hdDe, hdFolha, HD88, traje88Previa } from '../../motor/personagem/trajes-hd.js';
import { sv93 } from '../../motor/personagem/suavizacao.js';
import { refreshLook } from '../../jogo/mundo/viagem.js';
import { cosFront, cosBack, cosmOf, openCosmetics } from '../../jogo/heroi/cosmeticos.js';
import { ENTRADA, entrada, ENTRADAS } from '../../jogo/mundo/entradas.js';
import { uiCloseAll, openWin, SCREEN } from '../base.js';
import { openAppearance } from '../entrada/criacao.js';
import { openEstilo } from './estilo.js';
/* =====================================================================
   GUARDA-ROUPA — trajes, visuais de arma, entradas e 3 combinações salvas.
   Dá para provar tudo antes de ter. Só aparência: não muda atributos.
   CH.ward = { o: [trajes], a: [armas], e: [entradas], set: [c1, c2, c3] }
   O que está em uso fica em CH.look: of (traje), arm (arma), en (entrada), ofSem (sem chapéu)
   ===================================================================== */
const GR = { tab: 'trajes', try: {}, dir: 0, anda: 0, key: '', img: null };
function wardOf(ch = CH) {
  const w = (ch.ward = ch.ward || {});
  w.o = w.o || [];
  w.a = w.a || [];
  w.e = w.e || [];
  w.set = w.set || [null, null, null];
  const f = TRAJES.find(t => t.cls === ch.cls && !t.p && !t.tipo);
  if (f && !w.o.includes(f.id)) w.o.push(f.id);
  if (!w.e.includes('raio')) w.e.push('raio');
  return w;
}
function grLook() {
  return { ...CH.look, ...GR.try };
}
function grImg() {
  const L = effLook({ ...CH, look: grLook() }),
    k = JSON.stringify(L);
  if (GR.key !== k) {
    GR.key = k;
    const im = folhaDe(CH.cls, L);
    if (!GR.img || GR.cls !== CH.cls) GR.img = im;
    GR.cls = CH.cls;
    im.pronto.then(() => {
      if (GR.key === k) GR.img = im;
    });
  }
  return GR.img;
}
function openWardrobe(tab) {
  if (!CH) return;
  if (tab) GR.tab = tab;
  if (GR.de !== CH.id) Object.assign(GR, { de: CH.id, try: {}, key: '' }); // a prova era do outro personagem
  const w = wardOf(),
    L = grLook(),
    fi = CH.fichas || 0,
    prova = Object.keys(GR.try).length > 0;
  const card = (id, n, own, on, preco, sub, mini, br) =>
    `<div class="gr-c${on ? ' on' : ''}${sub === 'Lendário' ? ' lend' : /^Divin/.test(sub) ? ' lend div' : /^Sombri/.test(sub) ? ' lend som' : sub === 'Sangue' ? ' lend' : ''}" data-v="${id}" style="--br:${br || '#f2d488'}">${mini}<b>${n}</b><small>${sub}</small>${own ? `<button class="${on && !prova ? 'sbtn' : 'gbtn'}" data-u="${id}">${on && !prova ? 'Em uso' : 'Usar'}</button>` : preco == null ? `<span class="mut">${sub === 'Eventos' ? 'Loja dos Eventos' : sub === 'Torre' || id === 'infinito' ? 'Loja da Torre' : sub === 'Temporada' ? 'Loja da Temporada' : 'Prêmio da raide'}</span>` : `<button class="gbtn" data-b="${id}" ${fi >= preco ? '' : 'disabled'}>${pl(fmt(preco), 'ficha', 'fichas')}</button>`}</div>`;
  let body = '';
  if (GR.tab === 'trajes')
    body = `<div class="gr-f">${[['', 'Todos'], ['meus', 'Meus'], ['lend', 'Lendários'], ['div', 'Divino'], ['som', 'Sombrio'], ...(TRAJES.some(t => t.cls === CH.cls && t.tipo === 'san') ? [['san', 'Sangue']] : [])].map(([k, n]) => `<button data-f="${k}" aria-pressed="${(GR.f || '') === k}">${n}</button>`).join('')}</div>${GR.f === 'div' ? '<p class="mut">O rei de qualquer cidade dá um traje divino com 10 favores.</p>' : GR.f === 'som' ? '<p class="mut">O mestre sombrio dá um traje sombrio a quem aprende as 10 habilidades e vence a prova.</p>' : ''}<div class="gr-g">${card('', 'Roupa da classe', 1, !L.of, 0, 'Padrão', '<canvas width="96" height="96" data-m=""></canvas>')}${TRAJES.filter(
      t =>
        t.cls === CH.cls &&
        t.tipo !== 'npc' &&
        (t.tipo !== 'temporada' || w.o.includes(t.id)) && // da temporada só quem tem vê
        (!GR.f || (GR.f === 'meus' ? w.o.includes(t.id) : GR.f === 'lend' ? t.lend && !t.tipo : t.tipo === GR.f)),
    )
      .map(t =>
        card(
          t.id,
          t.n,
          w.o.includes(t.id),
          L.of === t.id,
          t.p,
          t.tipo === 'temporada'
            ? 'Temporada'
            : t.tipo === 'torre'
              ? 'Torre'
              : t.tipo === 'festa'
                ? 'Eventos'
                : t.tipo === 'div'
                  ? 'Divino'
                  : t.tipo === 'som'
                    ? 'Sombrio'
                    : t.tipo === 'san'
                      ? 'Sangue'
                      : t.lend
                        ? 'Lendário'
                        : t.p
                          ? 'Traje'
                          : 'Grátis',
          `<canvas width="96" height="96" data-m="${t.id}"></canvas>`,
          t.br,
        ),
      )
      .join('')}</div>`;
  else if (GR.tab === 'armas')
    body = `<div class="gr-g">${card('', L.of && TRAJE[L.of] && TRAJE[L.of].arma ? 'Arma do traje' : 'Arma normal', 1, !L.arm, 0, 'Padrão', '<canvas width="96" height="96" data-a=""></canvas>')}${ARMAS_V.filter(
      t => !t.temporada || w.a.includes(t.id),
    )
      .map(t =>
        card(
          t.id,
          t.n,
          w.a.includes(t.id),
          L.arm === t.id,
          t.raide ? null : t.p,
          t.temporada
            ? 'Temporada'
            : t.raide
              ? 'Exclusiva'
              : t.tipo === 'div'
                ? 'Divina'
                : t.tipo === 'som'
                  ? 'Sombria'
                  : 'Visual',
          `<canvas width="96" height="96" data-a="${t.id}"></canvas>`,
          t.br,
        ),
      )
      .join('')}</div><p class="mut">O dano não muda.</p>`;
  else if (GR.tab === 'entradas')
    body = `<div class="gr-g">${ENTRADAS.map(t => card(t.id, t.n, w.e.includes(t.id), (L.en || 'raio') === t.id, t.p, 'Entrada na cidade', `<i class="gr-e" style="--br:${t.c}"></i>`, t.c)).join('')}</div><p class="mut">Aparece para todos quando você chega numa cidade.</p>`;
  else
    body = `<div class="gr-s">${w.set.map((s, i) => `<div class="gr-c${s ? '' : ' vaz'}"><canvas width="96" height="96" data-s="${i}"></canvas><b>Combinação ${i + 1}</b><small>${s ? esc([s.of ? (TRAJE[s.of] || {}).n : 'Roupa da classe', s.arm ? (ARMAS_V.find(a => a.id === s.arm) || {}).n : ''].filter(Boolean).join(' · ')) : 'Vazia'}</small><div class="acts">${s ? `<button class="gbtn" data-su="${i}">Vestir</button>` : ''}<button class="sbtn" data-ss="${i}">Salvar atual</button></div></div>`).join('')}</div><p class="mut">Guarda traje, arma, chapéu, entrada, asas, aura e rastro.</p>`;
  const rola = ['#winB', '.gr-r', '.gr-g'].map(q => {
    const e = GR.ult === GR.tab + (GR.f || '') && document.querySelector('.gr') && document.querySelector(q);
    return e ? e.scrollTop : 0;
  });
  GR.ult = GR.tab + (GR.f || '');
  openWin(
    'Guarda-roupa',
    `<div class="gr"><div class="gr-l"><canvas id="grPv" width="256" height="256"></canvas><div class="acts"><button class="sbtn" data-r="1">Girar</button><button class="sbtn" data-w="1" aria-pressed="${!!GR.anda}">Andar</button></div>
    <label class="gr-h"><input type="checkbox" id="grH" ${L.ofSem ? '' : 'checked'}> Mostrar chapéu do traje</label>
    ${prova ? '<p class="gr-p">Provando</p><button class="sbtn" data-x0="1">Tirar prova</button>' : ''}<p class="gold">${pl(fmt(fi), 'ficha', 'fichas')}</p><button class="sbtn" data-ap="1">Rosto, cabelo e cores</button></div>
    <div class="gr-r"><div class="tabs">${[
      ['trajes', 'Trajes'],
      ['armas', 'Armas'],
      ['entradas', 'Entradas'],
      ['combos', 'Combinações'],
    ]
      .map(([k, n]) => `<button data-t="${k}" aria-pressed="${GR.tab === k}">${n}</button>`)
      .join(
        '',
      )}<button data-cosm="1">Asas e auras</button><button data-est="1">Estilo</button></div>${body}</div></div>`,
    {
      wide: 1,
      id: 'guarda',
      after: b => {
        const K = { trajes: 'of', armas: 'arm', entradas: 'en' }[GR.tab],
          O = { trajes: 'o', armas: 'a', entradas: 'e' }[GR.tab];
        const veste = id => {
          CH.look[K] = id || null;
          if (K === 'of' && id && TRAJE[id].arma) {
            CH.look.arm = null;
            delete GR.try.arm;
          }
          delete GR.try[K];
          refreshLook();
          saveAcct();
          sfx('clang', 0.5);
        };
        b.querySelectorAll('[data-f]').forEach(
          x =>
            (x.onclick = () => {
              GR.f = x.dataset.f;
              openWardrobe();
            }),
        );
        b.querySelectorAll('[data-t]').forEach(x => (x.onclick = () => openWardrobe(x.dataset.t)));
        b.querySelector('[data-cosm]').onclick = () => openCosmetics();
        b.querySelector('[data-est]').onclick = () => openEstilo();
        b.querySelectorAll('.gr-c[data-v]').forEach(
          x =>
            (x.onclick = e => {
              if (e.target.closest('button')) return;
              const v = x.dataset.v;
              if ((CH.look[K] || '') === v) delete GR.try[K];
              else GR.try[K] = v;
              if (K === 'of') {
                if (v && TRAJE[v].arma && GR.try.of) GR.try.arm = null;
                else delete GR.try.arm;
              }
              if (K === 'en') {
                uiCloseAll();
                entrada(P, v);
                setTimeout(() => {
                  if ($('win').hidden && !RUN && SCREEN === 'game') openWardrobe(); // abriu outra coisa enquanto via: não atropela
                }, 1900);
              } else openWardrobe();
            }),
        );
        b.querySelectorAll('[data-u]').forEach(
          x =>
            (x.onclick = () => {
              veste(x.dataset.u);
              openWardrobe();
            }),
        );
        b.querySelectorAll('[data-b]').forEach(
          x =>
            (x.onclick = () => {
              const id = x.dataset.b,
                it =
                  GR.tab === 'trajes' ? TRAJE[id] : GR.tab === 'armas' ? ARMAS_V.find(a => a.id === id) : ENTRADA[id];
              if (!it || (CH.fichas || 0) < it.p || w[O].includes(id)) return;
              CH.fichas -= it.p;
              w[O].push(id);
              veste(id);
              sfx('tadaa');
              openWardrobe();
            }),
        );
        b.querySelector('[data-r]').onclick = () => {
          GR.dir = (GR.dir + 1) % 4;
        };
        b.querySelector('[data-w]').onclick = e => {
          GR.anda = !GR.anda;
          e.currentTarget.setAttribute('aria-pressed', GR.anda);
        };
        b.querySelector('#grH').onchange = e => {
          CH.look.ofSem = e.target.checked ? 0 : 1;
          refreshLook();
          openWardrobe();
        };
        b.querySelector('[data-ap]').onclick = () => {
          uiCloseAll();
          openAppearance();
        };
        const x0 = b.querySelector('[data-x0]');
        if (x0)
          x0.onclick = () => {
            GR.try = {};
            openWardrobe();
          };
        b.querySelectorAll('[data-ss]').forEach(
          x =>
            (x.onclick = () => {
              w.set[+x.dataset.ss] = {
                of: CH.look.of || null,
                arm: CH.look.arm || null,
                en: CH.look.en || null,
                ofSem: CH.look.ofSem || 0,
                cos: { ...cosmOf(CH).on },
              };
              saveAcct();
              openWardrobe();
            }),
        );
        b.querySelectorAll('[data-su]').forEach(
          x =>
            (x.onclick = () => {
              const s = w.set[+x.dataset.su];
              GR.try = {};
              Object.assign(CH.look, {
                of: s.of,
                arm: s.arm,
                en: s.en,
                ofSem: s.ofSem,
                cosHat: !!(s.cos && s.cos.chapeu),
              });
              cosmOf(CH).on = { ...s.cos };
              refreshLook();
              saveAcct();
              sfx('clang', 0.5);
              openWardrobe();
            }),
        );
        /* miniaturas: prontas aparecem na hora; as outras só são montadas quando ficam à vista */
        const fila = new Map(),
          IO = new IntersectionObserver(E => {
            for (const e of E)
              if (e.isIntersecting && fila.has(e.target)) {
                const f = fila.get(e.target);
                fila.delete(e.target);
                IO.unobserve(e.target);
                f();
              }
          }),
          pinta = (c, im) => {
            const g = c.getContext('2d'),
              tj = c.dataset.m && TRAJE[c.dataset.m],
              ar = tj && CH.cls === 'arqueira' && ARM.am && arcoSkin(tj.arma) && tj.arma;
            g.imageSmoothingEnabled = false;
            const aq = CH.cls === 'arqueira',
              arV = gearOn() ? armaduraR(CH.eq || {}) : 0,
              hid = tj ? tj.id : c.dataset.m === '' ? hdDe(CH.cls, { ...CH.look, of: null }, arV) || '' : '',
              pv = aq ? armaPrevia : traje88Previa;
            if (HD88.X[hid]) {
              const S = 288,
                w = {
                  cls: CH.cls,
                  r: ar ? 5 : 0,
                  ref: 0,
                  ar: tj ? 0 : arV,
                  s: ar || null,
                  look: { ...CH.look, of: tj ? tj.id : null, tin: 0 },
                },
                go = () => {
                  if (!c.isConnected) return;
                  if (!hdFolha(hid, 0)) return setTimeout(go, 160);
                  c.width = c.height = S;
                  c.style.width = c.style.height = '96px';
                  g.imageSmoothingEnabled = false;
                  g.setTransform(0.84, 0, 0, 0.84, S * 0.08, S * 0.16);
                  pv(g, w, S, 0, 0, 0, 0);
                  {
                    const q = sv93(im, 0, 0, 1);
                    g.imageSmoothingEnabled = !!q;
                    q ? g.drawImage(q, 0, 0, S, S) : g.drawImage(im, 0, 0, 64, 64, 0, 0, S, S);
                  }
                  pv(g, w, S, 0, 1, 0, 0);
                };
              g.drawImage(im, 0, 0, 64, 64, 0, 0, 96, 96);
              return go();
            }
            {
              const q = sv93(im, 0, 0, 1);
              if (q) {
                c.width = c.height = 192;
                c.style.width = c.style.height = '96px';
                g.drawImage(q, 0, 0);
              } else g.drawImage(im, 0, 0, 64, 64, 0, 0, 96, 96);
            }
          },
          mini = (c, L2) => {
            const m = MINIS.get(chLook(CH.cls, L2));
            if (m && m._ok) return pinta(c, m);
            fila.set(c, () => {
              const q = miniLook(CH.cls, L2);
              q.pronto.then(() => {
                if (c.isConnected) pinta(c, q);
              });
            });
            IO.observe(c);
          },
          base = effLook();
        b.querySelectorAll('canvas[data-m]').forEach(c =>
          mini(c, {
            ...base,
            of: c.dataset.m || null,
            arm: TRAJE[c.dataset.m] && TRAJE[c.dataset.m].arma ? null : L.arm,
          }),
        );
        b.querySelectorAll('canvas[data-a]').forEach(c =>
          armaCarta(c, CH.cls, CH.eq.arma ? CH.eq.arma.r : 0, c.dataset.a || (L.of && TRAJE[L.of] && TRAJE[L.of].arma)),
        );
        b.querySelectorAll('canvas[data-s]').forEach(c => {
          const s = w.set[+c.dataset.s];
          if (s) mini(c, { ...base, ...s, cos: undefined });
        });
        ['#winB', '.gr-r', '.gr-g'].forEach((q, i) => {
          const e = document.querySelector(q);
          if (e && rola[i]) e.scrollTop = rola[i];
        });
        grLoop(b.querySelector('#grPv'));
      },
    },
  );
}
function grLoop(c) {
  if (!c || !c.isConnected) return;
  const g = c.getContext('2d'),
    t = performance.now();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, 256, 256);
  g.imageSmoothingEnabled = false;
  const gr = g.createRadialGradient(128, 216, 4, 128, 216, 120);
  gr.addColorStop(0, 'rgba(242,212,136,.28)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  const on = cosmOf(CH).on,
    e = {
      kind: 'p',
      spr: { type: 'lpc', img: grImg() },
      dir: [0, 3, 1, 2][GR.dir],
      moving: !!GR.anda,
      mt: t,
      dur: 1e9,
      atkT: -9999,
      hurtT: -9999,
      scale: 1,
      ph: 0,
      cos: on,
      anim: 'slash',
      pv: 1,
      eu: 1,
      lookPv: grLook(),
    };
  if (GR.anda) e.mt = now;
  const mk = 2.9,
    fx = 256 / mk / 2 - 16,
    fy = 256 / mk - 7 - T;
  g.setTransform(mk, 0, 0, mk, 0, 0);
  cosBack(g, e, fx, fy);
  drawSprite(g, e, fx, fy);
  cosFront(g, e, fx, fy);
  requestAnimationFrame(() => grLoop(c));
}

export { openWardrobe, wardOf };
export function $set_openWardrobe(v) {
  return (openWardrobe = v);
}
