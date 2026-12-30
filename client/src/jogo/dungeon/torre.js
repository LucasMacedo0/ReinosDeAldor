import './torre-cenario.js'; // ordem de carga
import { colhe, colheOn } from '../../rede/colheita.js';
import { skinAtiva, skinUsa, skinPrevia } from '../pets/visual-loja.js';
import { clamp, esc, fmt, $, pl } from '../../core/util.js';
import { calcStats, STATS } from '../../regras/atributos.js';
import { gainXp } from '../heroi/experiencia.js';
import { evMul } from '../../rede/social.js';
import { CH, saveAcct, ACCT, salvaJa } from '../../servicos/conta.js';
import { api } from '../../servicos/nuvem.js';
import { CLASSES } from '../../dados/classes/base.js';
import { MONSTERS } from '../../dados/monstros.js';
import { QUESTS } from '../../dados/chefes.js';
import {
  TORRE_MARCOS,
  TORRE_MARCOS2,
  trajeLoja,
  TORRE_LOJA,
  torreF,
  torreGanho,
  TORRE_FG,
  TORRE_MAX,
  torreG,
  TORRE_PESOS,
} from '../../dados/torre.js';
import { TIT_EXTRA } from '../../dados/eventos.js';
import { PETS } from '../../dados/itens.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { P, RUN, now, $set_MONS, CORPSES, MONS, $set_ALLY, A } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { spr, ensureSprites, img } from '../../motor/carregador.js';
import { folhaDe, effLook } from '../../motor/personagem/aparencia.js';
import { LROW, sprPreview } from '../../motor/personagem/sprites.js';
import { armaDesenha } from '../../motor/personagem/armas.js';
import { glowTex, flash, ecen } from '../../motor/efeitos/particulas.js';
import { eShock, eColumn } from '../../motor/efeitos/pecas.js';
import { getCity } from '../mundo/cidades.js';
import { CIDADE_INICIAL } from '../mundo/valdoria-principal.js';
import { $set_floorInfo, floorInfo } from './andares.js';
import {
  refreshLook,
  enterCity,
  loadFloor,
  $set_setMode,
  setMode,
  $set_leaveRun,
  leaveRun,
  runMonSpr,
} from '../mundo/viagem.js';
import { $set_playerDie, playerDie, $set_killMon, killMon } from '../combate/dano.js';
import { spawnPet } from '../pets/aliados.js';
import { cosmOf, cosItem, drawHat, drawWings } from '../heroi/cosmeticos.js';
import { SCREEN, ic, openWin, log, uiDead, banner, uiCloseAll } from '../../interface/base.js';
import { wardOf } from '../../interface/janelas/guarda-roupa.js';
import { OL } from '../../rede/online.js';
import { startRun0, gClose } from '../../rede/dungeon-grupo.js';
import { PT } from '../../rede/partidas.js';
import { brasaoEl } from '../../interface/janelas/guilda.js';
import { RK, rkLinha } from '../../interface/janelas/ranking.js';
import { TORRE_ENFEITE } from '../../dados/torre-enfeites.js';
import { torreMapa, TORRE_CEU } from './torre-cenario.js';
import { tpEv } from '../temporada/avisos.js';
/* =====================================================================
   TORRE INFINITA (v67) — sempre sozinho, sem itens. Ouro e xp: 5% de uma dungeon (v154).
   Vence o andar e sobe para o próximo, um por vez.
   Caiu, saiu ou o tempo acabou: volta depois do último andar vencido.
   Regras e preços: js/data/torre.js (o servidor confere com as mesmas contas).
   ===================================================================== */
const torreDe = (c = CH) => {
  const t = (c.torre = c.torre && typeof c.torre === 'object' ? c.torre : { f: 0, loja: {} });
  t.loja = t.loja || {};
  return t;
};
const torreSaldo = (c = CH) => {
  const t = torreDe(c);
  return Math.max(0, torreG(t) - TORRE_LOJA.reduce((s, q) => s + (t.loja[q.id] ? q.p : 0), 0));
};
const nAnd = n => Math.floor(n).toLocaleString('pt-BR');
const TORRE_KILLS = 50,
  TORRE_T = f => (f % 10 === 0 ? 360 : 240),
  TORRE_FAIXA = TORRE_CEU.map(q => q.n);
const TORRED = new Map();
const virg = v => String(v).replace('.', ',');
function torreDg(f) {
  const D = DUNGEONS.filter(d => !d.evento && !d.mina && d.id !== 'natal').slice(0, 10),
    b = Math.floor((f - 1) / 25) % D.length;
  let q = TORRED.get(b);
  if (q) return q;
  const o = D[b];
  q = {
    id: 'torre',
    torre: 1,
    nome: 'Torre Infinita',
    faixa: TORRE_FAIXA[b] || o.nome,
    nivel: 1,
    nivelPorAndar: 1,
    tema: o.tema,
    monstros: o.monstros,
    chefe: o.chefe,
    mobs: o.mobs,
    maxMonstros: 14,
    descricao: '',
    reg: b,
    andares: Array.from({ length: 10 }, (_, i) => ({ mapa: torreMapa(b, i) })),
  };
  TORRED.set(b, q);
  return q;
}
{
  const f0 = floorInfo;
  $set_floorInfo(function (d, f) {
    const o = f0(d, f);
    if (d.torre) {
      o.nome = `${d.faixa} · andar ${nAnd(f)}`;
      o.kills = TORRE_KILLS;
      d.pl = (f - 1) % 10;
      o.req = 1;
      o.c = 0;
    }
    return o;
  });
}
const naTorre = () => !!(RUN && RUN.d.torre);
async function torreCarrega(d) {
  const K = [...new Set([...d.monstros, d.chefe].filter(k => MONSTERS[k]).flatMap(k => runMonSpr(d, k)))];
  await Promise.all([
    ensureSprites(K),
    ...[d.tema, TORRE_ENFEITE[d.reg].tex]
      .filter(t => !A.theme[t])
      .map(t => img('assets/dungeon/' + t + '.webp?v=34').then(i => (A.theme[t] = i))),
  ]);
}
async function torreEntra() {
  if (OL.pvp || PT) {
    log('Termine a luta antes de entrar na Torre.', 'w');
    return;
  }
  if (OL.dg) gClose(true);
  const f = Math.min(TORRE_MAX, torreDe().f + 1),
    d = torreDg(f);
  uiCloseAll();
  $set_ALLY([]);
  TORJ.pesoAtivo = clamp(CH.set.torrePeso | 0, 0, 3);
  await startRun0(d, f, 'manual');
  if (!naTorre()) return;
  if (TORJ.pesoAtivo)
    log(
      `Modo desafio, peso ${TORJ.pesoAtivo}: monstros com ${virg(TORRE_PESOS[TORJ.pesoAtivo][0])}× a vida. Cada chefe novo dá ${pl(TORRE_PESOS[TORJ.pesoAtivo][2], 'fragmento', 'fragmentos')} a mais.`,
      'p',
    );
  torreRelogio();
  torreHud();
}
function torreRelogio() {
  RUN.tI = now;
  RUN.tF = now + TORRE_T(RUN.floor) * 1e3;
  RUN.fimT = 0;
}
/* monstro da Torre: some, conta e não deixa nada */
function torreMata(m) {
  $set_MONS(MONS.filter(x => x !== m));
  CORPSES.push({ ...m, deadT: now, moving: false });
  if (P && P.tgt === m) {
    P.lastTgt = m;
    P.tgt = null;
  }
  if (m.boss || Math.random() < 0.25) sfx(m.boss ? 'evil' : 'die', 0.6);
  RUN.killsTotal++;
  const ouro = m.gold * (1 + STATS.B.gold / 100) * evMul('gold'),
    xp = m.xp * (1 + STATS.B.xp / 100) * evMul('xp');
  if (colheOn()) colhe(m);
  else {
    CH.gold += ouro;
    RUN.gold += ouro;
    RUN.xp += xp;
    gainXp(xp);
  }
  if (m.boss) {
    RUN.bossAlive = false;
    RUN.boss = null;
    return torreVence();
  }
  if (!RUN.bossAlive && ++RUN.kills >= RUN.fi.kills) torreVence();
  torreHud();
}
{
  const k0 = killMon;
  $set_killMon(function (m) {
    if (!naTorre() || m.dummy || m.pvp) return k0(m);
    if (RUN.fimT) return;
    torreMata(m);
  });
  const d0 = playerDie;
  $set_playerDie(function (m) {
    if (!naTorre()) return d0(m);
    P.hp = 0;
    P.dead = true;
    P.deadT = now;
    P.tgt = null;
    P.path = null;
    torreFim('Você caiu');
  });
  const l0 = leaveRun;
  $set_leaveRun(function () {
    if (!naTorre()) return l0();
    torreSai();
  });
  const s0 = setMode;
  $set_setMode(function (m) {
    if (naTorre() && m === 'idle') {
      log('Na Torre você joga no modo Manual. O macro de habilidades funciona.', 'w');
      return;
    }
    return s0(m);
  });
}
/* a cada 5 andares, uma bênção que vale até o fim desta subida */
const TORRE_BEN = [
  ['Fúria', '+15% de dano', { atk: 15 }, 'fist'],
  ['Pressa', '+12% de velocidade de ataque', { aspd: 12 }, 'sands-of-time'],
  ['Couraça', '+20% de defesa', { def: 20 }, 'winged-shield'],
  ['Precisão', '+8% de crítico', { crit: 8 }, 'crosshair'],
  ['Crueldade', '+30% de dano crítico', { critDmg: 30 }, 'crossed-sabres'],
  ['Seiva', 'Recupera 1% da vida por segundo', { regen: 1 }, 'healing'],
  ['Vento', '+15% de movimento', { mspd: 15 }, 'eagle-emblem'],
  ['Onda', '+18% de dano em área', { aoe: 18 }, 'sun-radiations'],
];
function torreBencao() {
  return new Promise(ok => {
    const run = RUN,
      L = [...TORRE_BEN].sort(() => Math.random() - 0.5).slice(0, 3),
      d = document.createElement('div');
    d.id = 'torB';
    d.innerHTML = `<div class="frame"><h3>Escolha uma bênção</h3><p>Vale até o fim desta subida.</p><div>${L.map((q, i) => `<button data-b="${i}">${ic(q[3])}<b>${q[0]}</b><span>${q[1]}</span></button>`).join('')}</div></div>`;
    $('hud').append(d);
    let foi = 0;
    const fim = i => {
        if (foi) return;
        foi = 1;
        clearTimeout(t);
        d.remove();
        /* saiu da Torre com a escolha aberta: a bênção caía no herói na cidade e não acabava mais */
        if (!P || RUN !== run) return ok();
        RUN.bn = (RUN.bn || 0) + 1;
        P.tb.push({ id: 'ben' + RUN.bn, b: L[i][2], until: now + 9e9 });
        calcStats(CH);
        log(`Bênção: ${L[i][0]} (${L[i][1]}).`, 'b');
        sfx('magic', 0.5);
        ok();
      },
      t = setTimeout(() => fim(0), 12000);
    d.querySelectorAll('button').forEach(x => (x.onclick = () => fim(+x.dataset.b)));
  });
}
const torreMarco = f => TORRE_MARCOS.filter(q => q[0] <= f);
function torreVence() {
  if (RUN.fimT) return;
  if (RUN.dupla) return DUPLA.vence();
  RUN.fimT = now;
  const f = RUN.floor,
    t = (now - RUN.tI) / 1000,
    T = torreDe(),
    a0 = T.f,
    novo = Math.min(TORRE_MAX, f),
    gb = novo > a0 ? torreGanho(a0, novo) : 0,
    g = gb + (gb / TORRE_FG) * TORRE_PESOS[TORJ.pesoAtivo || 0][2], // modo desafio: mais fragmentos por chefe novo
    g0 = torreG(T); // v95: um andar por vez
  T.g = g0 + g;
  if (novo > a0) {
    T.f = novo;
    tpEv('torre');
  }
  const fi = torreF(T.f) - torreF(a0);
  if (fi > 0) CH.fichas = (CH.fichas || 0) + fi;
  RUN.ganhoG = (RUN.ganhoG || 0) + g;
  RUN.ganhoF = (RUN.ganhoF || 0) + fi;
  cosmOf(CH).on.tf = Math.floor(T.f / 100);
  for (const [n, nome] of torreMarco(T.f)) if (n > a0) ganhaTitulo(nome, `andar ${nAnd(n)} da Torre`);
  for (const q of TORRE_LOJA) if (q.a > a0 && q.a <= T.f) log(`A loja da Torre abriu: ${q.n}.`, 'p');
  const [x, y] = ecen(P);
  eColumn(x, y + 16, 60, 300, 'precisao', { life: 700 });
  for (let i = 0; i < 3; i++) eShock(x, y + 16, 60 + i * 34, 'precisao', { delay: i * 90, w: 7 });
  sfx('levelup', 0.6);
  $set_MONS([]);
  banner(
    `Andar ${nAnd(f)} vencido`,
    `${t.toFixed(1).replace('.', ',')} s${g ? ` · +${pl(fmt(g), 'fragmento', 'fragmentos')}` : ''}${fi ? ` · +${pl(fmt(fi), 'ficha', 'fichas')}` : ''}`,
  );
  salvaJa();
  const run = RUN;
  setTimeout(async () => {
    if (RUN !== run || !P || P.dead) return;
    if (novo % 5 === 0) await torreBencao();
    if (RUN !== run) return;
    const n = Math.min(TORRE_MAX, novo + 1),
      d = torreDg(n);
    try {
      await torreCarrega(d);
    } catch (e) {}
    if (RUN !== run) return;
    RUN.d = d;
    RUN.floor = n;
    RUN.kills = 0;
    flash('#ffffff', 0.5);
    loadFloor();
    torreRelogio();
    torreHud();
  }, 1300);
}
function torreFim(pq) {
  if (!naTorre() || RUN.fimT === -1) return;
  RUN.fimT = -1;
  const r = RUN;
  torreHud(1);
  setTimeout(() => {
    if (RUN !== r) return;
    const f = r.floor,
      T = torreDe(),
      prox = TORRE_MARCOS.find(q => q[0] > T.f);
    torreSai(1);
    openWin(
      'Fim da subida',
      `<div class="torF"><b>${esc(pq)}</b><span>${r.dupla ? 'A dupla parou' : 'Você parou'} no andar <b>${nAnd(f)}</b>. Seu recorde${r.dupla ? ' em dupla' : ''} é o <b>${nAnd(r.dupla ? T.d || 0 : T.f)}</b>.</span><div class="torG"><span class="fch">${ic('ficha', 'inl')} +${pl(fmt(r.ganhoF || 0), 'ficha', 'fichas')}</span><span class="frg">◆ +${pl(fmt(r.ganhoG || 0), 'fragmento', 'fragmentos')}</span><span>+${fmt(r.xp || 0)} XP</span><span>+${fmt(r.gold || 0)} ouro</span></div>${prox && !r.dupla ? `<p class="mut">Próximo título: <b>${prox[1]}</b>, no andar ${nAnd(prox[0])}.</p>` : ''}</div><div class="acts">${r.dupla ? '' : '<button class="gbtn big" id="tfV">Tentar de novo</button>'}<button class="sbtn" id="tfT">Ver a Torre</button></div>`,
      {
        cls: 'medio',
        after: b => {
          if (b.querySelector('#tfV')) b.querySelector('#tfV').onclick = torreEntra;
          b.querySelector('#tfT').onclick = () => openTorre();
        },
      },
    );
  }, 1500);
}
function torreSai(quieto) {
  if (!RUN) return;
  if (P) P.tb = P.tb.filter(q => !/^ben/.test(q.id));
  const tb = $('torB');
  if (tb) tb.remove();
  uiDead(false);
  if (P) {
    P.dead = false;
    P.deadT = 0;
  }
  torreHud(1);
  const def = getCity(CH.city || CIDADE_INICIAL),
    dp = def && def.dportal;
  if (!quieto) log(`Você saiu da Torre. Recorde: andar ${nAnd(torreDe().f)}.`, 'y');
  enterCity(dp ? [dp.tx - 2, dp.ty + 1] : null);
  if (P) {
    P.hp = STATS.mhp;
    P.mp = STATS.mmp;
  }
}
/* painel pequeno: andar, monstros e tempo */
function torreHud(some) {
  let h = $('torH');
  if (!h) {
    h = document.createElement('div');
    h.id = 'torH';
    h.className = 'frame';
    h.hidden = true;
    h.innerHTML = '<b></b><span class="tq"></span><i><u></u></i><button class="sbtn">Sair</button>';
    $('hud').append(h);
    h.querySelector('button').onclick = () => torreSai();
  }
  if (some || !naTorre()) {
    h.hidden = true;
    return;
  }
  h.hidden = false;
  const s = Math.max(0, (RUN.tF - now) / 1000),
    tot = TORRE_T(RUN.floor);
  h.querySelector('b').textContent = 'Andar ' + nAnd(RUN.floor);
  h.querySelector('.tq').textContent =
    RUN.floor % 10 === 0 ? 'Derrote o chefe' : `${RUN.kills} de ${pl(RUN.fi.kills, 'monstro', 'monstros')}`;
  h.querySelector('u').style.width = (s / tot) * 100 + '%';
  h.classList.toggle('fim', s < 15);
  h.querySelector('i').dataset.s = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
}
setInterval(() => {
  if (!naTorre()) {
    const h = $('torH');
    if (h && !h.hidden) h.hidden = true;
    const b = $('torB'); // saiu por convite de grupo com a escolha da bênção aberta: ela ficava tapando a tela
    if (b) b.remove();
    return;
  }
  if (RUN.fimT) return;
  torreHud();
  if (P && !P.dead && now > RUN.tF) {
    P.tgt = null;
    torreFim('O tempo acabou');
  }
}, 250);

/* ---------- janela da Torre ---------- */
const TORJ = { t: 'subir', c: '' };
async function openTorre(t) {
  if (typeof t === 'string') TORJ.t = t;
  const T = torreDe(),
    s = torreSaldo(),
    pr = Math.min(TORRE_MAX, T.f + 1),
    mk = TORRE_MARCOS.find(q => q[0] > T.f),
    W = wardOf(),
    tab = {
      subir: ['crossed-swords', 'Subir'],
      premios: ['trophy-cup', 'Prêmios'],
      loja: ['present', 'Loja'],
      rank: ['star-medal', 'Ranking'],
    };
  const B = {
    subir: () => {
      const d = torreDg(pr);
      return `<div class="tor2"><section class="torS"><h4>Solo</h4><div class="torA"><small>Próximo andar</small><b>${nAnd(pr)}</b><span>${esc(d.faixa)}${pr % 10 === 0 ? ' · chefe' : ''} · monstros nível ${nAnd(pr)}</span></div><div class="torP"><small>Modo desafio</small>${TORRE_PESOS.map((p, i) => `<button data-tp="${i}" class="${(CH.set.torrePeso | 0) === i ? 'on' : ''}" title="${i ? `Monstros com ${virg(p[0])}× a vida e ${virg(p[1])}× o ataque. Cada chefe novo dá ${p[2]} fragmento${p[2] > 1 ? 's' : ''} a mais.` : 'Sem peso'}">${i ? `Peso ${i}<em>+${p[2]} ◆</em>` : 'Normal'}</button>`).join('')}</div><button class="gbtn big" id="toV">${T.f ? 'Continuar subindo' : 'Entrar na Torre'}</button><dl><div><dt>Seu recorde</dt><dd>${T.f ? 'andar ' + nAnd(T.f) : 'nenhum ainda'}</dd></div><div><dt>Próximo título</dt><dd>${mk ? `${mk[1]} (andar ${nAnd(mk[0])})` : 'você tem todos'}</dd></div></dl><p class="mut">Você sobe sozinho. Cada chefe vencido pela primeira vez dá ${TORRE_FG} fragmentos, e mais com peso. Se cair, continua depois de onde parou.</p></section>${DUPLA.botao ? DUPLA.botao() : ''}</div><p class="mut">Nos dois jeitos: derrote ${TORRE_KILLS} monstros em 4 minutos para passar de andar. A cada 10 andares há um chefe, com 6 minutos. A cada 25 vem um andar especial, com uma regra só dele. A Torre dá só um pouco de experiência e ouro (5% de uma dungeon) e nenhum item.</p>`;
    },
    premios: () => {
      const c0 = torreF(T.f),
        L = [],
        b = Math.floor(T.f / 10) * 10;
      for (let i = 1; i <= 5; i++) {
        const f = b + i * 10;
        L.push([f, torreGanho(T.f, f), torreF(f) - c0]);
      }
      return `<h4>Chegando até lá, você ganha</h4><div class="torP">${L.map(([f, g, c]) => `<div><b>Andar ${nAnd(f)}</b><span class="frg">◆ +${fmt(g)}</span><span class="fch">${ic('ficha', 'inl')} +${fmt(c)}</span></div>`).join('')}</div><h4>Marcos</h4><div class="torP">${TORRE_MARCOS.map(([f, n, c]) => `<div class="${T.f >= f ? 'ok' : ''}"><b>Andar ${nAnd(f)}</b><span style="color:${c}">Título: ${n}</span><span>${T.f >= f ? '✓ seu' : ''}</span></div>`).join('')}</div>`;
    },
    loja: () =>
      `<div class="torL">${TORRE_LOJA.map(q => {
        const tem = T.loja[q.id],
          ab = T.f >= q.a;
        return `<div class="torI${tem ? ' tem' : ab ? '' : ' fec'}"><canvas width="112" height="112" data-ti="${q.id}"></canvas><b>${q.n}</b><small>${q.d}</small>${tem ? `<button class="sbtn" data-us="${q.id}">${q.k === 'skin' && skinAtiva() === q.sk ? 'Tirar' : 'Usar'}</button>` : ab ? `<button class="gbtn" data-tc="${q.id}" ${s >= q.p ? '' : 'disabled'}>◆ ${fmt(q.p)}</button>` : `<span class="mut">Abre no andar ${nAnd(q.a)}</span>`}</div>`;
      }).join(
        '',
      )}</div><p class="mut">Os Fragmentos do Infinito vêm só dos andares vencidos pela primeira vez. Os itens daqui só mudam o visual. O pet ajuda na luta como os outros.</p>`,
    rank: () =>
      `<div class="tabs"><button data-td="" aria-pressed="${!TORJ.d}">Sozinho</button><button data-td="1" aria-pressed="${!!TORJ.d}">Em dupla</button></div><div class="tabs rkt">${[['', 'Todos'], ...Object.entries(CLASSES).map(([k, c]) => [k, c.nome])].map(([k, n]) => `<button data-tk="${k}" aria-pressed="${TORJ.c === k}">${n}</button>`).join('')}</div><div class="rkl" id="toR"><p class="mut">Carregando…</p></div>`,
  };
  openWin(
    'Torre Infinita',
    `<div class="torT"><div class="tabs">${Object.entries(tab)
      .map(([k, [i, n]]) => `<button data-to="${k}" aria-pressed="${TORJ.t === k}">${ic(i, 'inl')} ${n}</button>`)
      .join('')}</div><em class="frg">◆ ${pl(fmt(s), 'fragmento', 'fragmentos')}</em></div>${B[TORJ.t]()}`,
    {
      ico: 'castle',
      cls: 'medio',
      after: b => {
        b.querySelectorAll('[data-to]').forEach(x => (x.onclick = () => openTorre(x.dataset.to)));
        const v = b.querySelector('#toV');
        if (v) v.onclick = torreEntra;
        b.querySelectorAll('[data-tp]').forEach(
          x =>
            (x.onclick = () => {
              CH.set.torrePeso = +x.dataset.tp;
              saveAcct();
              openTorre();
            }),
        );
        b.querySelectorAll('[data-tk]').forEach(
          x =>
            (x.onclick = () => {
              TORJ.c = x.dataset.tk;
              openTorre();
            }),
        );
        b.querySelectorAll('[data-ti]').forEach(c =>
          torreFig(
            c,
            TORRE_LOJA.find(q => q.id === c.dataset.ti),
          ),
        );
        b.querySelectorAll('[data-tc]').forEach(x => (x.onclick = () => torreCompra(x.dataset.tc)));
        b.querySelectorAll('[data-us]').forEach(
          x =>
            (x.onclick = () => {
              torreUsa(x.dataset.us);
              openTorre();
            }),
        );
        if (DUPLA.liga) DUPLA.liga(b);
        if (TORJ.t === 'rank') torreRank(b.querySelector('#toR'));
      },
    },
  );
}
async function torreRank(el) {
  const RT = RK.t;
  let L;
  if (window.ONLINE && ACCT.online) {
    try {
      L = (await api(`ranks?t=${TORJ.d ? 'dupla' : 'torre'}&e=srv`)).L;
    } catch (e) {
      if (el.isConnected) el.innerHTML = `<p class="mut">${esc(e.message)}</p>`;
      return;
    }
  } else
    L = ACCT.chars
      .filter(c => c.torre && c.torre[TORJ.d ? 'd' : 'f'])
      .map((c, i) => ({ n: c.name, c: c.cls, l: c.lvl, v: c.torre[TORJ.d ? 'd' : 'f'], id: c.id, uid: -1 }))
      .sort((a, b) => b.v - a.v);
  if (!el.isConnected) return;
  L = L.filter(r => !TORJ.c || r.c === TORJ.c)
    .map((r, i) => ({ ...r, p: i + 1 }))
    .slice(0, 100);
  RK.t = 'torre';
  try {
    el.innerHTML = L.length
      ? L.map(rkLinha).join('')
      : `<p class="mut">${TORJ.c ? 'Ninguém desta classe subiu ainda.' : 'Ninguém subiu ainda.'} Seja o primeiro!</p>`;
  } finally {
    RK.t = RT;
  }
  el.querySelectorAll('[data-br]').forEach(x => x.replaceWith(brasaoEl(x.dataset.br, 30)));
}
/* figura de cada item da loja: o próprio herói usando */
function torreFig(c, q) {
  const g = c.getContext('2d'),
    t0 = performance.now();
  if (q.k === 'skin') return skinPrevia(c, q.sk);
  if (q.k === 'pet') {
    const p = PETS.find(z => z.id === 'astro');
    ensureSprites([p.spr]).then(() => {
      if (!c.isConnected) return;
      const F = sprPreview(spr(p.spr));
      if (!F) return;
      g.imageSmoothingEnabled = true;
      const k = Math.min(108 / F.sw, 104 / F.sh);
      g.drawImage(F.img, F.sx, F.sy, F.sw, F.sh, 56 - (F.sw * k) / 2, 108 - F.sh * k, F.sw * k, F.sh * k);
    });
    return;
  }
  const L = { ...effLook() };
  if (q.k === 'of') L.of = trajeLoja(q, CH.cls);
  const im = folhaDe(CH.cls, L),
    e = {
      pv: 1,
      ph: 1,
      dir: 0,
      x: 0,
      y: 0,
      mt: 0,
      dur: 1,
      cos: { tf: Math.floor(torreDe().f / 100), ...(q.k === 'cos' ? { [cosItem(q.id).t]: q.id } : {}) },
    };
  const w = { cls: CH.cls, r: 5, ref: 0, s: q.k === 'arma' ? 'infinito' : CH.look.arm || null };
  im.pronto.then(() => {
    const l = () => {
      if (!c.isConnected) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, 112, 112);
      const s = 1.34,
        x = 56,
        y = 100;
      if (q.k === 'cos' && cosItem(q.id).t !== 'chapeu') {
        const C = cosItem(q.id);
        if (C.t === 'asas') drawWings(g, e, q.id, x, y, s * 0.8);
        else {
          const t = (performance.now() - t0) / 1000;
          g.globalCompositeOperation = 'lighter';
          g.drawImage(glowTex(C.c[0]), 6, 20, 100, 92);
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * 6.283 + t,
              r = C.t === 'aura' ? 34 + 8 * Math.sin(t * 3 + i) : 46 * ((t * 0.5 + i / 12) % 1);
            g.fillStyle = C.c[i % C.c.length];
            g.beginPath();
            g.arc(
              x + Math.cos(a) * r,
              C.t === 'aura' ? y - 38 + Math.sin(a) * r : y - 2 + Math.sin(a) * r * 0.3,
              2.4,
              0,
              7,
            );
            g.fill();
          }
          g.globalCompositeOperation = 'source-over';
        }
      }
      if (q.k === 'arma') armaDesenha(g, e, w, x, y, s, 0, 0, 1);
      g.imageSmoothingEnabled = false;
      g.drawImage(im, 0, LROW[0] * 64, 64, 64, x - 32 * s, y - 62 * s + (/^ch_/.test(q.id) ? 14 : 0), 64 * s, 64 * s);
      if (q.k === 'arma') armaDesenha(g, e, w, x, y, s, 0, 1, 1);
      if (/^ch_/.test(q.id)) {
        g.save();
        g.translate(0, 14);
        drawHat(g, e, q.id, x, y, s);
        g.restore();
      }
      requestAnimationFrame(l);
    };
    l();
  });
}
function torreCompra(id) {
  const q = TORRE_LOJA.find(z => z.id === id),
    T = torreDe();
  if (!q || T.loja[id] || T.f < q.a || torreSaldo() < q.p) return;
  openWin(
    'Comprar',
    `<p>Trocar <b class="frg">◆ ${fmt(q.p)}</b> por <b>${q.n}</b>?</p><div class="acts"><button class="gbtn" id="tcS">Comprar</button><button class="sbtn" id="tcN">Voltar</button></div>`,
    {
      after: b => {
        b.querySelector('#tcN').onclick = () => openTorre();
        b.querySelector('#tcS').onclick = () => {
          T.loja[id] = 1;
          torreEntrega();
          torreUsa(id);
          saveAcct();
          sfx('tadaa', 0.6);
          log(`${q.n} é seu!`, 'p');
          openTorre('loja');
        };
      },
    },
  );
}
/* o que foi comprado aparece na coleção (e volta se sumir) */
function torreEntrega() {
  const T = torreDe(),
    W = wardOf(),
    M = cosmOf(CH);
  for (const q of TORRE_LOJA)
    if (T.loja[q.id]) {
      if (q.k === 'cos' && !M.owned.includes(q.id)) M.owned.push(q.id);
      if (q.k === 'of' && !W.o.includes(trajeLoja(q, CH.cls))) W.o.push(trajeLoja(q, CH.cls));
      if (q.k === 'arma' && !W.a.includes('infinito')) W.a.push('infinito');
      if (q.k === 'pet' && !CH.pets.owned.astro) CH.pets.owned.astro = { lvl: 1 };
    }
}
function torreUsa(id) {
  const q = TORRE_LOJA.find(z => z.id === id),
    M = cosmOf(CH);
  if (q.k === 'skin')
    return log(
      skinUsa(q.sk)
        ? skinAtiva() === q.sk
          ? `${q.n} em uso.`
          : `${q.n} guardado.`
        : 'Escolha um pet para acompanhar você e tente de novo.',
      'b',
    );
  if (q.k === 'cos') M.on[cosItem(id).t] = id;
  if (q.k === 'of') CH.look.of = trajeLoja(q, CH.cls);
  if (q.k === 'arma') CH.look.arm = 'infinito';
  if (q.k === 'pet') {
    CH.pets.active = 'astro';
    spawnPet();
  }
  calcStats(CH);
  refreshLook();
  saveAcct();
  log(`${q.n} em uso.`, 'b');
}

/* ---------- TÍTULOS ---------- */
const TITULOS = () => [
  ...TORRE_MARCOS.map(([f, n, c]) => ({ n, c, g: 'Torre Infinita', d: `Vença o andar ${nAnd(f)}` })),
  ...TORRE_MARCOS2.map(([f, n, c]) => ({ n, c, g: 'Torre em dupla', d: `Vença o andar ${nAnd(f)} com um parceiro` })),
  ...Object.entries(QUESTS)
    .filter(([, q]) => q.premio && q.premio.tit)
    .map(([id, q]) => ({ n: q.premio.tit, c: '#ffcf6a', g: 'Santuário', d: `Vença ${q.n}` })),
  { n: 'Quebra-Colosso', c: '#ffcf6a', g: 'Raide', d: 'Vença a raide Difícil' },
  { n: 'Domador do Vazio', c: '#c8a8ff', g: 'Raide', d: 'Vença a raide Pesadelo' },
  ...(typeof TIT_EXTRA !== 'undefined' ? TIT_EXTRA : []),
];
const TITC = new Map();
function titCor(n) {
  if (!TITC.size) for (const t of TITULOS()) TITC.set(t.n, t.c);
  return TITC.get(n) || '#ffcf6a';
}
function ganhaTitulo(n, pq) {
  CH.tits = CH.tits || [];
  if (CH.tits.includes(n)) return;
  CH.tits.push(n);
  log(`Título novo: ${n}${pq ? ' (' + pq + ')' : ''}. Veja em Títulos.`, 'p');
  sfx('tadaa', 0.6);
  if (!CH.look.tt) {
    CH.look.tt = n;
    refreshLook();
  }
  saveAcct();
}
function openTitulos() {
  const M = CH.tits || [],
    L = TITULOS().filter(t => t.g !== 'Temporada Maré Negra' || M.includes(t.n)), // da temporada só quem tem vê
    G = [...new Set(L.map(t => t.g))],
    u = CH.look.tt;
  openWin(
    'Títulos',
    `<div class="titU"><small>Em uso</small><b style="color:${u ? titCor(u) : ''}">${u ? esc(u) : 'Nenhum título'}</b>${u ? '<button class="sbtn" id="ttN">Retirar</button>' : ''}</div><p class="mut">O título aparece em cima do seu nome para todos. Ele não dá bônus. Você tem ${L.filter(t => M.includes(t.n)).length} de ${L.length}.</p>${G.map(
      g =>
        `<h4>${g}</h4><div class="titL">${L.filter(t => t.g === g)
          .map(t => {
            const m = M.includes(t.n);
            return `<div class="${m ? '' : 'fec'}"><span><b style="color:${m ? t.c : ''}">${esc(t.n)}</b><small>${esc(t.d)}</small></span>${m ? `<button class="${u === t.n ? 'sbtn' : 'gbtn'}" data-tt="${esc(t.n)}">${u === t.n ? 'Retirar' : 'Usar'}</button>` : '<i>🔒</i>'}</div>`;
          })
          .join('')}</div>`,
    ).join('')}`,
    {
      ico: 'laurel-crown',
      cls: 'medio',
      after: b => {
        const p = n => {
          CH.look.tt = n;
          refreshLook();
          saveAcct();
          sfx('click', 0.5);
          openTitulos();
        };
        const r = b.querySelector('#ttN');
        if (r) r.onclick = () => p('');
        b.querySelectorAll('[data-tt]').forEach(
          x => (x.onclick = () => p(CH.look.tt === x.dataset.tt ? '' : x.dataset.tt)),
        );
      },
    },
  );
}
/* botões na barra de cima */
{
  const F = [...document.querySelectorAll('#top .tf1')],
    bt = (k, i, n, f, fila, depois) => {
      const b = document.createElement('button');
      b.className = 'tb frame';
      b.dataset.m = k;
      b.setAttribute('aria-label', n);
      b.innerHTML = `<span data-i="${i}">${ic(i)}</span><span class="lb">${n}</span><i class="dot" hidden></i>`;
      b.onclick = () => {
        if (CH) f();
      };
      const a = fila && fila.querySelector(`[data-m=${depois}]`);
      if (a) a.after(b);
      else if (fila) fila.append(b);
    };
  bt('torre', 'castle', 'Torre', () => openTorre(), F[1], 'dung');
  bt('titulos', 'star-medal', 'Títulos', openTitulos, F[0], 'visual');
}
{
  let id = null;
  setInterval(() => {
    if (CH && CH.id !== id && SCREEN === 'game' && P) {
      id = CH.id;
      torreEntrega();
      cosmOf(CH).on.tf = Math.floor(torreDe().f / 100);
    }
  }, 1500);
}

/* ganchos da Torre em dupla (torre-dupla.js) */
const DUPLA = { vence: null, botao: null, liga: null };
export {
  torreDe,
  titCor,
  torreFig,
  ganhaTitulo,
  torreSai,
  torreSaldo,
  nAnd,
  openTorre,
  DUPLA,
  TORJ,
  torreDg,
  torreCarrega,
  torreRelogio,
  torreHud,
  torreFim,
  TORRE_T,
};
