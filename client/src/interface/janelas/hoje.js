import '../../jogo/eventos/eventos.js'; // ordem de carga
import { $, esc, fmt, pl } from '../../core/util.js';
import { STATS, calcStats, power } from '../../regras/atributos.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { api, cloudFlush } from '../../servicos/nuvem.js';
import { rollMissions } from '../../regras/missoes.js';
import { CLASSES } from '../../dados/classes/base.js';
import { TORRE_LOJA, TORRE_MARCOS } from '../../dados/torre.js';
import { EV_LOJA, EV_TIPOS, EV_GN, evHora } from '../../dados/eventos.js';
import { petFeedCost, PETS } from '../../dados/itens.js';
import { FISH } from '../../dados/peixes.js';
import { SEEDS } from '../../dados/horta.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { P, RUN, now, MAP } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { poeH } from '../../motor/desenho/carimbos.js';
import { travelTo } from '../../jogo/mundo/viagem.js';
import { $set_playerDie, playerDie, $set_hurtPlayer, hurtPlayer } from '../../jogo/combate/dano.js';
import { petName } from '../../jogo/pets/aliados.js';
import { PET_NV } from '../../jogo/pets/equipamento.js';
import { plotStage, readyPlots, farm } from '../../jogo/profissoes/horta.js';
import { faReady, farmA } from '../../jogo/profissoes/animais.js';
import { SCREEN, ic, openWin, banner, log, uiCloseAll, WINSTACK, janelaFica } from '../base.js';
import { alertWin } from '../entrada/personagens.js';
import { openMissions } from './missoes.js';
import { openPets } from './pets.js';
import { openFishLog } from './pesca.js';
import { OL, olSend } from '../../rede/online.js';
import { SOC, $set_openFriends, openFriends, $set_openPlayer, openPlayer, needNet } from '../../rede/social.js';
import { nomeDe, $set_batHp, batHp, PT, $set_ptFere, ptFere, TIMEC, openPartidas, SALA } from '../../rede/partidas.js';
import { LAY, layGet, ehCel } from '../hud/arranjo.js';
import { openGuilda, GL } from './guilda.js';
import { torreDe, torreSaldo, nAnd, openTorre, torreSai } from '../../jogo/dungeon/torre.js';
import { festaSaldo, festaDe, evWeb, openEventos, evAgora, evT } from '../../jogo/eventos/eventos.js';
import { dgPreso } from '../../adm/poderes.js';
/* =====================================================================
   v69 — HOJE, METAS NA TELA, COMPARAR, MEDIDOR DO GRUPO E "POR QUE EU CAÍ?"
   · Hoje: uma tela só com o que está pronto (missões, evento, fazenda…).
   · Metas: até 3 objetivos presos na tela (CH.metas = [{ id, g }]).
   · Comparar: atributos lado a lado; no site quem calcula é o servidor
     (/api/comparar), com o que está salvo no banco.
   · Medidor: dano, cura e dano recebido na raide e no 5×5 (mensagem xm).
   · Queda: guarda os últimos golpes e explica o que derrubou o herói.
   ===================================================================== */
const curto = ms => {
  const m = Math.max(1, Math.ceil(ms / 60000));
  return m >= 1440
    ? `${Math.floor(m / 1440)} d`
    : m >= 60
      ? `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim()
      : `${m} min`;
};

/* ---------- HOJE ---------- */
function vaiPropriedade() {
  uiCloseAll();
  if (PT || OL.pvp || dgPreso()) return log('Termine o que está fazendo antes.', 'w');
  if (RUN && RUN.d.torre) torreSai(1);
  if (!MAP || MAP.id !== 'casa' || MAP.inside) travelTo('casa');
}
function hojeCartoes() {
  const L = [],
    t = evT(),
    add = (k, i, n, ok, d, bt, f) => L.push({ k, i, n, ok, d, bt, f });
  rollMissions(CH);
  add(
    'login',
    'present',
    'Presente do dia',
    !CH.login.claimed,
    CH.login.claimed ? `Recebido. Dia ${CH.login.streak} de 7` : `Dia ${CH.login.streak} de 7 esperando você`,
    CH.login.claimed ? 'Ver' : 'Receber',
    openMissions,
  );
  {
    const D = CH.daily.list,
      W = CH.weekly.list,
      p = [...D, ...W].filter(m => m.prog >= m.goal && !m.claimed).length,
      f = D.filter(m => m.claimed).length;
    add(
      'mis',
      'scroll-unfurled',
      'Missões',
      p > 0,
      p
        ? `${p} ${p > 1 ? 'prêmios prontos' : 'prêmio pronto'}`
        : `${f} de ${D.length} diárias feitas, ${W.filter(m => m.claimed).length} de ${W.length} semanais`,
      p ? 'Receber' : 'Ver',
      openMissions,
    );
  }
  {
    const e = evAgora(t),
      v = t >= e.ini && t < e.fim,
      q = v ? e : evHora(t + 36e5),
      n = q.g ? EV_GN[q.k][0] : EV_TIPOS[q.k].n;
    add(
      'ev',
      'sparkles',
      'Eventos',
      v,
      v ? `${n}: termina em ${curto(e.fim - t)}` : `${n} em ${curto(q.ini - t)}`,
      v ? 'Participar' : 'Agenda',
      () => openEventos('jogar'),
    );
  }
  {
    const F = farm(),
      r = readyPlots(),
      P0 = F.plots.slice(0, F.open),
      cres = P0.filter(p => p && plotStage(p) >= 0 && plotStage(p) < 1),
      vz = F.open - P0.filter(p => p && p.s).length,
      falta = p => {
        const S = SEEDS.find(x => x.id === p.s);
        return S.min * 6e4 * (p.agua ? 0.8 : 1) * (1 - plotStage(p));
      },
      sede = cres.filter(p => !p.agua).length;
    add(
      'horta',
      'wheat',
      'Horta',
      r > 0,
      r
        ? `${r} ${r > 1 ? 'canteiros prontos' : 'canteiro pronto'} para colher`
        : cres.length
          ? `Próxima colheita em ${curto(Math.min(...cres.map(falta)))}${sede ? ` · ${sede} sem água` : ''}`
          : pl(vz, 'canteiro vazio', 'canteiros vazios'),
      'Ir',
      vaiPropriedade,
    );
  }
  {
    const A = farmA(),
      n = A.reduce((s, a) => s + faReady(a), 0);
    add(
      'bic',
      'fa:ovo',
      'Animais',
      n > 0,
      n
        ? `${n} ${n > 1 ? 'produtos' : 'produto'} para coletar`
        : A.length
          ? `${A.length} ${A.length > 1 ? 'animais produzindo' : 'animal produzindo'}`
          : 'Você ainda não tem animais',
      'Ir',
      vaiPropriedade,
    );
  }
  {
    const o = CH.pets.owned[CH.pets.active],
      p = PETS.find(q => q.id === CH.pets.active);
    let n = 0;
    if (o) {
      let g = CH.gold,
        l = o.lvl;
      while (n < 100 && l < PET_NV && g >= petFeedCost(l)) {
        g -= petFeedCost(l);
        l++;
        n++;
      }
    }
    add(
      'pet',
      'wolf-head',
      'Pet',
      n > 0,
      o && p
        ? n
          ? `${petName(p, o)} pode subir ${n >= 100 ? 'mais de 100' : n} ${n > 1 ? 'níveis' : 'nível'} com o seu ouro`
          : `${petName(p, o)}, nível ${fmt(o.lvl)}`
        : 'Nenhum pet com você',
      o ? 'Alimentar' : 'Escolher',
      () => openPets(),
    );
  }
  {
    const g = FISH.filter(f => CH.fish && CH.fish[f.id]).length,
      b = CH.bait && CH.bait.n > 0;
    add(
      'pes',
      'fishing-pole',
      'Pescaria',
      false,
      `${g} de ${FISH.length} espécies · ${b ? pl(CH.bait.n, 'isca', 'iscas') : 'sem iscas'} · nível ${CH.prof.pesca.l}`,
      'Registro',
      openFishLog,
    );
  }
  {
    const T0 = torreDe(),
      pm = TORRE_MARCOS.find(q => q[0] > T0.f),
      loja = TORRE_LOJA.filter(q => !T0.loja[q.id] && T0.f >= q.a && torreSaldo() >= q.p).length;
    add(
      'tor',
      'castle',
      'Torre Infinita',
      loja > 0,
      loja
        ? `Dá para comprar ${loja} ${loja > 1 ? 'itens' : 'item'} na loja`
        : `Andar ${nAnd(T0.f)}${pm ? ` · próximo título no ${nAnd(pm[0])}` : ''}`,
      loja ? 'Loja' : 'Subir',
      () => openTorre(loja ? 'loja' : 'subir'),
    );
  }
  if (evWeb()) {
    const p = SALA.premio || {},
      f = [5, 10].filter(n => !p[n]);
    add(
      'raide',
      'crossed-swords',
      'Raide da semana',
      CH.lvl >= 50 && f.length > 0,
      CH.lvl < 50
        ? 'Abre no nível 50'
        : f.length
          ? `Prêmio grande esperando: ${f.map(n => (n === 5 ? 'Difícil' : 'Pesadelo')).join(' e ')}`
          : 'Os dois prêmios já são seus',
      'Salas',
      () => openPartidas('raide'),
    );
    if (GL.min) add('gui', 'castle', 'Guilda', false, `${esc(GL.min.n || 'Sua guilda')}`, 'Abrir', () => openGuilda());
  }
  return L.sort((a, b) => b.ok - a.ok);
}
let hojeT = 0;
function openHoje(rep) {
  if (!CH) return;
  if (!rep && evWeb()) {
    olSend({ t: 'xl' });
    olSend({ t: 'xu' });
    clearTimeout(hojeT);
    hojeT = setTimeout(() => {
      if (WINSTACK[0] === 'hoje' && document.querySelector('.hojG')) openHoje(1);
    }, 900);
  }
  const L = hojeCartoes(),
    n = L.filter(q => q.ok).length;
  openWin(
    'Hoje',
    `<p class="hojP">${n ? `<b>${n}</b> ${n > 1 ? 'coisas prontas' : 'coisa pronta'} para você` : 'Tudo em dia por aqui'}</p><div class="hojG">${L.map((q, i) => `<div class="hojC${q.ok ? ' ok' : ''}">${ic(q.i)}<div><b>${q.n}</b><small>${q.d}</small></div><button class="${q.ok ? 'gbtn' : 'sbtn'}" data-h="${i}">${q.bt}</button></div>`).join('')}</div>
    <h4>Metas na tela <span class="mut">até 3</span></h4><div class="metL">${
      metasDe()
        .map((m, i) => {
          const q = metaInfo(m);
          return q
            ? `<div><span><b>${esc(q.n)}</b><small>${q.t}</small></span><button class="sbtn" data-mr="${i}">Tirar</button></div>`
            : '';
        })
        .join('') || '<p class="mut">Nenhuma meta. Escolha uma para ela ficar sempre à vista.</p>'
    }</div><div class="acts"><button class="gbtn" id="hjM" ${metasDe().length >= 3 ? 'disabled' : ''}>Escolher meta</button>${QUEDA.ult ? '<button class="sbtn" id="hjQ">Ver minha última queda</button>' : ''}</div>`,
    {
      id: 'hoje',
      ico: 'sun',
      cls: 'medio',
      after: b => {
        b.querySelectorAll('[data-h]').forEach(x => (x.onclick = () => L[+x.dataset.h].f()));
        b.querySelectorAll('[data-mr]').forEach(
          x =>
            (x.onclick = () => {
              metasDe().splice(+x.dataset.mr, 1);
              saveAcct();
              metaHud();
              openHoje(1);
            }),
        );
        b.querySelector('#hjM').onclick = openMetas;
        const q = b.querySelector('#hjQ');
        if (q)
          q.onclick = () => {
            uiCloseAll();
            quedaMostra(QUEDA.ult);
          };
      },
    },
  );
}

/* ---------- METAS ---------- */
const metasDe = () => (CH.metas = Array.isArray(CH.metas) ? CH.metas.slice(0, 3) : []);
const redondo = v => {
  const p = Math.pow(10, Math.max(1, Math.floor(Math.log10(Math.max(10, v)))));
  return (Math.floor(v / p) + 1) * p;
};
/* cada meta: valor atual, alvo e texto. g = alvo guardado quando ela foi escolhida */
function metaInfo(m) {
  const [k, id] = m.id.split(':'),
    r = (n, a, g, t) => ({ n, a, g, p: Math.min(1, a / g), t: t || `${fmt(Math.min(a, g))} de ${fmt(g)}` });
  if (k === 'd' || k === 'w') {
    const q = (k === 'd' ? CH.daily : CH.weekly || {}).list.find(z => z.id === id);
    return q && q.goal === m.g && !q.claimed ? r(q.label, q.prog, q.goal) : null;
  }
  if (k === 'lvl') return r(`Chegar ao nível ${fmt(m.g)}`, CH.lvl, m.g);
  if (k === 'ouro') return r(`Juntar ${fmt(m.g)} de ouro`, CH.gold, m.g);
  if (k === 'poder') return r(`Chegar a ${fmt(m.g)} de poder`, metaPoder(), m.g);
  if (k === 'torre')
    return r(`Andar ${nAnd(m.g)} da Torre`, torreDe().f, m.g, `andar ${nAnd(torreDe().f)} de ${nAnd(m.g)}`);
  if (k === 'tl') {
    const q = TORRE_LOJA.find(z => z.id === id);
    return q && !torreDe().loja[id]
      ? r(q.n, torreSaldo(), q.p, `${fmt(Math.min(torreSaldo(), q.p))} de ${pl(fmt(q.p), 'fragmento', 'fragmentos')}`)
      : null;
  }
  if (k === 'el') {
    const q = EV_LOJA.find(z => z.id === id);
    return q && !festaDe().loja[id]
      ? r(q.n, festaSaldo(), q.p, `${fmt(Math.min(festaSaldo(), q.p))} de ${pl(fmt(q.p), 'selo', 'selos')}`)
      : null;
  }
  if (k === 'dg') {
    const d = DUNGEONS.find(z => z.id === id);
    return d
      ? r(`${d.nome}, andar ${fmt(m.g)}`, CH.dung[id] || 1, m.g, `andar ${fmt(CH.dung[id] || 1)} de ${fmt(m.g)}`)
      : null;
  }
  if (k === 'prof') {
    const N = { min: 'Mineração', erva: 'Herbalismo', pesca: 'Pesca' };
    return CH.prof[id] && N[id] ? r(`${N[id]} nível ${m.g}`, CH.prof[id].l, m.g) : null;
  }
  return null;
}
let mPw = [0, 0];
function metaPoder() {
  if (!CH._pvp && now - mPw[1] > 5000) {
    mPw = [power(CH), now];
    calcStats(CH);
  }
  return mPw[0];
}
function metaOpcoes() {
  rollMissions(CH);
  const pw = metaPoder(),
    L = [
      [
        'Missões',
        [
          ...CH.daily.list.map(q => ({ id: 'd:' + q.id, g: q.goal })),
          ...CH.weekly.list.map(q => ({ id: 'w:' + q.id, g: q.goal })),
        ].filter(m => {
          const i = metaInfo(m);
          return i && i.a < i.g;
        }),
      ],
      [
        'Herói',
        [
          { id: 'lvl', g: redondo(CH.lvl) },
          { id: 'poder', g: redondo(pw) },
          { id: 'ouro', g: redondo(CH.gold) },
        ],
      ],
      [
        'Torre',
        [
          ...TORRE_MARCOS.filter(q => q[0] > torreDe().f)
            .slice(0, 1)
            .map(q => ({ id: 'torre', g: q[0] })),
          ...TORRE_LOJA.filter(q => torreDe().f >= q.a).map(q => ({ id: 'tl:' + q.id, g: q.p })),
        ],
      ],
      ['Eventos', EV_LOJA.map(q => ({ id: 'el:' + q.id, g: q.p }))],
      [
        'Dungeons',
        DUNGEONS.filter(d => !d.evento && !d.mina && CH.lvl >= (d.nivel || 1))
          .slice(-4)
          .map(d => ({ id: 'dg:' + d.id, g: Math.floor((CH.dung[d.id] || 1) / 10) * 10 + 10 })),
      ],
      [
        'Profissões',
        ['min', 'erva', 'pesca'].map(k => ({ id: 'prof:' + k, g: Math.floor(CH.prof[k].l / 10) * 10 + 10 })),
      ],
    ];
  const T0 = new Set(metasDe().map(m => m.id));
  return L.map(([n, Q]) => [n, Q.filter(m => !T0.has(m.id) && metaInfo(m))]).filter(q => q[1].length);
}
function openMetas() {
  const L = metaOpcoes(),
    F = L.flatMap(q => q[1]);
  openWin(
    'Escolher meta',
    L.map(
      ([n, Q]) =>
        `<h4>${n}</h4><div class="metL">${Q.map(m => {
          const i = metaInfo(m);
          return `<div><span><b>${esc(i.n)}</b><small>${i.t}</small></span><button class="gbtn" data-ma="${F.indexOf(m)}">Seguir</button></div>`;
        }).join('')}</div>`,
    ).join(''),
    {
      cls: 'medio',
      ico: 'crosshair',
      after: b =>
        b.querySelectorAll('[data-ma]').forEach(
          x =>
            (x.onclick = () => {
              if (metasDe().length < 3) metasDe().push(F[+x.dataset.ma]);
              saveAcct();
              sfx('click', 0.5);
              metaHud();
              openHoje(1);
            }),
        ),
    },
  );
}
const METF = new Map();
/* embaixo do mapa (e do painel do grupo), quando o jogador não moveu o painel */
function abaixoMapa(h, id) {
  if (layGet(id).ax != null || ehCel()) {
    h.style.top = '';
    return;
  }
  let b = 0;
  for (const k of ['mm', 'pty']) {
    const e = $(k);
    if (e && !e.hidden && e.offsetHeight) {
      const r = e.getBoundingClientRect();
      if (r.right > innerWidth - 60) b = Math.max(b, r.bottom);
    }
  }
  h.style.top = (b || 60) + 8 + 'px';
}
function metaHud() {
  let h = $('metaH');
  if (!h) {
    h = document.createElement('div');
    h.id = 'metaH';
    h.className = 'frame';
    h.hidden = true;
    h.onclick = () => openHoje();
    $('hud').append(h);
  }
  if (!CH || SCREEN !== 'game' || PT || OL.pvp || (MAP && MAP.arena)) {
    h.hidden = true;
    return;
  }
  const M = metasDe();
  for (let i = M.length - 1; i >= 0; i--) {
    const q = metaInfo(M[i]),
      k = CH.id + M[i].id + M[i].g;
    if (!q) {
      M.splice(i, 1);
      continue;
    }
    if (q.a >= q.g) {
      if (!METF.has(k)) {
        METF.set(k, now);
        log(`Meta concluída: ${q.n}!`, 'y');
        banner('Meta concluída!', q.n);
        sfx('tadaa', 0.6);
      } else if (now - METF.get(k) > 45000) {
        METF.delete(k); // a mesma meta pode voltar outro dia
        M.splice(i, 1);
        saveAcct();
      }
    }
  }
  h.hidden = !M.length;
  if (!M.length) return;
  abaixoMapa(h, 'metaH');
  poeH(
    h,
    M.map(m => {
      const q = metaInfo(m),
        f = q.a >= q.g;
      return `<div class="${f ? 'ok' : ''}"><b>${f ? '✓ ' : ''}${esc(q.n)}</b><i><u style="width:${(q.p * 100).toFixed(1)}%"></u></i><small>${f ? 'Concluída!' : q.t}</small></div>`;
    }).join(''),
  );
}
setInterval(() => {
  try {
    metaHud();
  } catch (e) {
    console.error('metas', e);
  }
}, 1000);

/* ---------- COMPARAR ---------- */
function atributosDe(c) {
  const b = c.buffs,
    h = c.house,
    p = c._pvp,
    e = c._eqLvl;
  try {
    c.buffs = [];
    c.house = null;
    c._pvp = 0;
    c._eqLvl = 0;
    const pw = power(c),
      S = calcStats(c);
    return { n: c.name, c: c.cls, s: c.spec, l: c.lvl, ...compFicha(S, pw) };
  } finally {
    c.buffs = b;
    c.house = h;
    c._pvp = p;
    c._eqLvl = e;
    if (CH) calcStats(CH);
  }
}
const compFicha = (S, pw) => ({
  pw,
  hp: S.mhp,
  atk: S.atkV,
  def: S.def,
  cr: S.crit,
  cd: S.critDmg,
  as: 1000 / S.aspd,
  cdr: S.cdr,
  ls: S.B.ls,
  ms: S.mspd,
  xp: S.B.xp,
  ou: S.B.gold,
  mf: S.B.mf,
});
const COMP_L = [
  ['pw', 'Poder', fmt],
  ['l', 'Nível', fmt],
  ['hp', 'Vida', fmt],
  ['atk', 'Ataque', fmt],
  ['def', 'Defesa', fmt],
  ['cr', 'Chance de crítico', 1],
  ['cd', 'Dano crítico', 1],
  ['as', 'Ataques por segundo', v => v.toFixed(2).replace('.', ',')],
  ['cdr', 'Recarga menor', 1],
  ['ls', 'Roubo de vida', 1],
  ['ms', 'Movimento', 1],
  ['xp', 'Experiência extra', 1],
  ['ou', 'Ouro extra', 1],
  ['mf', 'Sorte nos itens', 1],
];
async function comparar(p) {
  // p = { id, name } de um jogador, ou { local: personagem da mesma conta }
  let E, L;
  if (p.local) {
    E = atributosDe(CH);
    L = atributosDe(p.local);
  } else {
    if (!needNet()) return;
    openWin('Comparar', '<p class="mut">Carregando…</p>');
    const fica = janelaFica();
    try {
      await cloudFlush().catch(() => {});
      const r = await api(`comparar?id=${p.id}&eu=${encodeURIComponent(CH.id)}`);
      E = r.eu;
      L = r.ele;
    } catch (e) {
      return fica() && alertWin(esc(e.message));
    }
    if (!fica()) return;
  }
  const f = (k, v) => (k === 1 ? (+v || 0).toFixed(1).replace('.', ',').replace(',0', '') + '%' : k(+v || 0)),
    sp = q => {
      const C = CLASSES[q.c] || {},
        s = (C.specs || []).find(z => z.id === q.s);
      return `${C.nome || ''}${s ? ' · ' + s.n : ''}`;
    };
  let g = 0,
    t = 0;
  const rows = COMP_L.map(([k, n, F]) => {
    const a = +E[k] || 0,
      b = +L[k] || 0,
      m = Math.max(a, b) || 1;
    if (Math.abs(a - b) > m * 0.001) a > b ? g++ : t++;
    return `<div class="cmpR"><b class="${a > b ? 'mais' : ''}">${f(F, a)}</b><i class="e"><u style="width:${(a / m) * 100}%"></u></i><span>${n}</span><i><u style="width:${(b / m) * 100}%"></u></i><b class="${b > a ? 'mais' : ''}">${f(F, b)}</b></div>`;
  }).join('');
  openWin(
    'Comparar',
    `<div class="cmpT"><div><b>${esc(E.n)}</b><small>${sp(E)}</small></div><em>${g} × ${t}</em><div><b>${esc(L.n)}</b><small>${sp(L)}</small></div></div>${rows}<p class="mut">Sem contar comidas, poções e bônus da casa. Os dois são medidos do mesmo jeito.</p>`,
    { ico: 'crossed-swords', cls: 'medio' },
  );
}
{
  const o0 = openPlayer;
  $set_openPlayer(function (p) {
    o0(p);
    const m = document.querySelector('#winB .pmenu');
    if (!m) return;
    const b = document.createElement('button');
    b.className = 'sbtn';
    b.innerHTML = `${ic('crossed-swords')}Comparar comigo`;
    b.onclick = () => comparar(p);
    m.children[0].after(b);
  });
  const f0 = openFriends;
  $set_openFriends(async function () {
    await f0();
    if (!SOC.fr) return;
    for (const x of document.querySelectorAll('#winB [data-fd]')) {
      const f = SOC.fr.find(q => q.id === +x.dataset.fd && q.st);
      if (!f) continue;
      const b = document.createElement('button');
      b.className = 'sbtn';
      b.textContent = 'Comparar';
      b.onclick = () => comparar({ id: f.id, name: f.name });
      x.before(b);
    }
  });
}

/* ---------- MEDIDOR DO GRUPO ---------- */
const MED = { L: [], t: 'dmg', min: 0, id: '' },
  MED_T = { dmg: 'Dano', heal: 'Cura', tank: 'Recebido' };
function medRecv(m) {
  if (!PT) return;
  MED.id = PT.id;
  MED.L = m.L.map(q => ({ id: q[0], dmg: q[1], heal: q[2], tank: q[3] }));
  medHud();
}
function medHud() {
  let h = $('medH');
  if (!h) {
    h = document.createElement('div');
    h.id = 'medH';
    h.className = 'frame';
    h.hidden = true;
    $('hud').append(h);
    h.addEventListener('click', e => {
      const z = e.target.closest('[data-md]');
      if (!z) return;
      if (z.dataset.md === 'x') MED.min = !MED.min;
      else MED.t = z.dataset.md;
      medHud();
    });
  }
  if (!PT || (PT.k === 'quest' && PT.P.size < 2) || MED.id !== PT.id) {
    h.hidden = true;
    return;
  }
  h.hidden = false;
  {
    const e = $('mm'),
      q = e && e.getBoundingClientRect();
    if (layGet('medH').ax == null) {
      h.style.top = innerWidth > 760 && q && q.width ? q.top + 'px' : '';
      h.style.right = innerWidth > 760 && q && q.width ? innerWidth - q.left + 8 + 'px' : '';
    }
  }
  const k = MED.t,
    L = MED.L.slice().sort((a, b) => b[k] - a[k]),
    m = Math.max(1, ...L.map(q => q[k])),
    tot = L.reduce((a, q) => a + q[k], 0) || 1;
  poeH(
    h,
    `<div class="md1"><b>Medidor</b><button data-md="x" aria-label="${MED.min ? 'Abrir' : 'Recolher'}">${MED.min ? '▾' : '▴'}</button></div>${
      MED.min
        ? ''
        : `<div class="md2">${Object.entries(MED_T)
            .map(([q, n]) => `<button data-md="${q}" aria-pressed="${q === k}">${n}</button>`)
            .join('')}</div>${L.filter((q, i) => i < 5 || q.id === OL.me)
            .map(q => {
              const p = PT.P.get(q.id) || {},
                c = p.time == null ? (q.id === OL.me ? '#d8a83a' : '#5a7ac0') : TIMEC[p.time];
              return `<div class="md3${q.id === OL.me ? ' eu' : ''}"><i style="width:${(q[k] / m) * 100}%;background:${c}"></i><span>${esc(q.id === OL.me ? CH.name : p.name || '?')}</span><b>${fmt(q[k])}</b><small>${Math.round((q[k] / tot) * 100)}%</small></div>`;
            })
            .join('')}`
    }`,
  );
}
setInterval(() => {
  if (!PT && $('medH') && !$('medH').hidden) medHud();
}, 700);

/* ---------- POR QUE EU CAÍ? ---------- */
const QUEDA = { L: [], ult: null, morto: 0 };
const QUEDA_RD = {
  selos: 'Selos não pisados',
  juntos: 'Golpe Dividido',
  abrigo: 'Explosão fora da luz',
  soco: 'Soco do chefe',
  aura: 'Aura do chefe',
  anel: 'Onda de choque',
  impacto: 'Impacto no chão',
  linhas: 'Linhas no chão',
  xadrez: 'Chão em xadrez',
  puxa: 'Puxão do chefe',
  marca: 'Marca nas costas',
  pocas: 'Poça venenosa',
  cone: 'Golpe em cone',
  cura: 'Cura não interrompida',
};
function quedaGuarda(n, v, k) {
  if (!(v > 0) || !STATS) return;
  QUEDA.L.push({ n, v, k, t: now, p: v / STATS.mhp });
  if (QUEDA.L.length > 24) QUEDA.L.shift();
}
{
  const h0 = hurtPlayer;
  $set_hurtPlayer(function (m, atk, pierce) {
    if (!P || P.dead) return h0(m, atk, pierce);
    const a = P.hp;
    QUEDA.neg = 0;
    h0(m, atk, pierce);
    const v = a - Math.max(0, P.hp) + QUEDA.neg;
    quedaGuarda(m ? (m.M && m.M.n) || m.name || 'Inimigo' : 'Área no chão', v, m ? 'm' : 'a');
  });
  const d0 = playerDie;
  $set_playerDie(function (m) {
    QUEDA.neg = Math.max(0, -P.hp);
    return d0(m);
  });
  const f0 = ptFere;
  $set_ptFere(function (v, tipo) {
    if (!P || P.dead) return f0(v, tipo);
    const a = P.hp;
    f0(v, tipo);
    quedaGuarda(
      QUEDA_RD[tipo] || (PT && PT.B ? PT.B.n.split(',')[0] : 'Chefe'),
      a - Math.max(0, P.hp),
      tipo === 'soco' ? 'm' : 'a',
    );
  });
  const b0 = batHp;
  $set_batHp(function (L) {
    for (const [id, , , , g] of L) if (id === OL.me) for (const [de, v] of g || []) quedaGuarda(nomeDe(de), v, 'j');
    return b0(L);
  });
}
function quedaDica(L) {
  const g = L.reduce((a, q) => (q.p > a.p ? q : a), L[0]),
    d = (L[L.length - 1].t - L[0].t) / 1000,
    nm = new Set(L.map(q => q.n)),
    ch = L.filter(q => q.k === 'a').length;
  if (g.p >= 0.6)
    return `${g.n} tirou ${Math.round(g.p * 100)}% da sua vida num golpe só. ${g.k === 'a' ? 'Saia da marca no chão antes de ela fechar.' : 'Você precisa de mais vida e defesa para este lugar.'}`;
  if (ch >= L.length / 2) return 'A maior parte veio de marcas no chão. Afaste-se quando elas aparecerem.';
  if (nm.size >= 3)
    return 'Foram vários inimigos ao mesmo tempo. Puxe menos de cada vez ou use uma habilidade em área.';
  if (d < 2.5 && L.length >= 3)
    return 'O dano veio muito rápido. Use escudo ou cura antes de chegar na metade da vida.';
  return 'Você foi perdendo aos poucos. Use a poção de vida (Q) mais cedo ou aumente o roubo de vida.';
}
function quedaMostra(q) {
  let h = $('quedaH');
  if (!h) {
    h = document.createElement('div');
    h.id = 'quedaH';
    h.className = 'frame';
    $('hud').append(h);
  }
  h.hidden = false;
  const f = q.L[q.L.length - 1].t;
  h.innerHTML = `<div class="qd1"><b>Por que você caiu</b><button aria-label="Fechar">✕</button></div>${q.L.map(z => `<div class="qd2"><span>${esc(z.n)}</span><i><u style="width:${Math.min(100, z.p * 100)}%"></u></i><b>-${fmt(z.v)}</b><small>${f - z.t < 60 ? 'golpe final' : ((f - z.t) / 1000).toFixed(1).replace('.', ',') + ' s antes'}</small></div>`).join('')}<p>${esc(quedaDica(q.L))}</p>`;
  h.querySelector('button').onclick = () => (h.hidden = true);
  clearTimeout(QUEDA.tm);
  QUEDA.tm = setTimeout(() => (h.hidden = true), 14000);
}
setInterval(() => {
  if (!P) return;
  if (P.dead && !QUEDA.morto) {
    QUEDA.morto = 1;
    const L = QUEDA.L.filter(q => now - q.t < 15000).slice(-5);
    QUEDA.L = [];
    if (!L.length) return;
    QUEDA.ult = { L };
    if (!(RUN && RUN.mode === 'idle') && !document.hidden)
      setTimeout(() => quedaMostra(QUEDA.ult), $('dead').hidden ? 300 : 2700);
  } else if (!P.dead) QUEDA.morto = 0;
}, 200);

/* ---------- botão e arranjo ---------- */
Object.assign(LAY.P, { metaH: { n: 'Metas', m: 'esc' }, medH: { n: 'Medidor do grupo', m: 'esc', so: 1 } });
{
  const F = [...document.querySelectorAll('#top .tf1')][2],
    b = document.createElement('button');
  b.className = 'tb frame';
  b.dataset.m = 'hoje';
  b.setAttribute('aria-label', 'Hoje');
  b.innerHTML = `<span data-i="sun">${ic('sun')}</span><span class="lb">Hoje</span><i class="dot" hidden></i>`;
  b.onclick = () => {
    if (CH) openHoje();
  };
  if (F) F.querySelector('.tb').before(b);
  setInterval(() => {
    if (CH && SCREEN === 'game')
      try {
        b.querySelector('.dot').hidden = !hojeCartoes().some(q => q.ok && !['pet', 'raide'].includes(q.k));
      } catch (e) {}
  }, 8000);
}

export { medRecv, curto };
