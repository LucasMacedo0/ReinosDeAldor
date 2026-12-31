import './inspecionar.js'; // ordem de carga
import { $, T, esc, fmt, pl, pls } from '../core/util.js';
import { STATS, atkRef, calcStats } from '../regras/atributos.js';
import { CH, ADMF } from '../servicos/conta.js';
import { cloudSave } from '../servicos/nuvem.js';
import { CLASSES } from '../dados/classes/base.js';
import { lsPvp } from '../dados/balanceamento-pvp.js';
import { RAIDES, RD_MIT, QUESTS, CHEFES } from '../dados/chefes.js';
import '../dados/dungeons/niveis.js';
import {
  P,
  now,
  CORPSES,
  MONS,
  $set_MONS,
  ch_,
  cw,
  TX,
  A,
  $set_P,
  $set_CITIZ,
  $set_NPCE,
  $set_ZONES,
  $set_CORPSES,
  $set_ALLY,
  $set_MAP,
  $set_RUN,
} from '../core/estado.js';
import { sfx, playMusic } from '../motor/audio.js';
import { json, img } from '../motor/carregador.js';
import { sombra } from '../motor/desenho/carimbos.js';
import { $set_spriteTop, spriteTop, $set_drawSprite, drawSprite } from '../motor/personagem/sprites.js';
import { $set_objSrc, objSrc } from '../motor/desenho/objetos.js';
import { rnd, efeet, shake, $set_drawDecals, drawDecals, hexA, ecen, FX } from '../motor/efeitos/particulas.js';
import { boom, eColumn, eShock } from '../motor/efeitos/pecas.js';
import { buildCityMap } from '../jogo/mundo/cidades.js';
import { ent } from '../jogo/mundo/mapas.js';
import { refreshLook, $set_startRun, startRun, $set_enterCity, enterCity, makePlayer } from '../jogo/mundo/viagem.js';
import { escudoSegura, $set_dmgMon, dmgMon } from '../jogo/combate/dano.js';
import { CURA_ALI, curaMul, $set_healP, healP, pvpMul } from '../jogo/combate/habilidades.js';
import { held } from '../jogo/heroi/movimento.js';
import { spawnPet } from '../jogo/pets/aliados.js';
import { cosmOf } from '../jogo/heroi/cosmeticos.js';
import { entrada } from '../jogo/mundo/entradas.js';
import { ARN, $set_ARN } from '../jogo/combate/arena.js';
import { $set_drawWalkTrail, drawWalkTrail, label, $set_area } from '../motor/desenho/quadro.js';
import { keyOf, keyLabel } from '../motor/controles.js';
import { log, ic, uiCloseAll, openWin, SCREEN, WINSTACK, banner, uiLoading } from '../interface/base.js';
import { alertWin } from '../interface/entrada/personagens.js';
import { uiMapChanged } from '../interface/hud/hud.js';
import { wardOf } from '../interface/janelas/guarda-roupa.js';
import { isAdm } from '../adm/base.js';
import { admHud, $set_admHud } from '../adm/desenho.js';
import {
  OL,
  olSend,
  pvpSnap,
  $set_olSend,
  $set_remotes,
  remotes,
  $set_olRecv,
  olRecv,
  $set_olMap,
  olMap,
  PVP_EQ_LVL,
} from './online.js';
import { gClose, rngFrom } from './dungeon-grupo.js';
import { giveReward, $set_socRecv, socRecv, needNet } from './social.js';
import {
  chefeBarra,
  drawGig,
  chefeChao,
  chefeEstado,
  ptAnim,
  chefeAviso,
  ptEvento,
  svSai,
  svAnda,
  svEntra,
  chefeNasce,
  mapaChefe,
  chefeDe,
  chefeCarrega,
  nvEscolhe,
} from './chefes.js';
import { questFim, questPremio, questPainel, questSala } from './quests.js';
import { medRecv } from '../interface/janelas/hoje.js';
/* =====================================================================
   RAIDE E BATALHA 5×5 (online)
   O servidor (src/partidas.js) manda em tudo: vida do chefe, golpes, selos,
   torres, bandeiras e prêmio. Aqui ficam as salas, os mapas, os avisos no
   chão, o desenho do Colosso e o relatório do fim.
   PT = partida em andamento { k: 'raide' | 'batalha', id, … }
   ===================================================================== */
let PT = null;
const SALA = { L: [], tab: 'raide', premio: {}, nv: 0 };
const inRaide = () => !!(PT && (PT.k === 'raide' || PT.k === 'quest')),
  inBat = () => !!(PT && PT.k === 'batalha');
const TIMEC = ['#4aa8ff', '#ff5a5a'],
  TIMEN = ['Azul', 'Vermelho'];
const mmss = ms => {
  ms = Math.min(ms, 36e5);
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/* ---------- salas ---------- */
function openPartidas(tab) {
  if (!needNet()) return;
  if (tab) SALA.tab = tab;
  olSend({ t: 'xl' });
  const me = OL.me,
    minha = SALA.L.find(r => r.mem.some(p => p.id === me)),
    k = minha ? minha.k : SALA.tab;
  const nome = r =>
      (r.tst ? 'Teste · ' : '') +
      (r.k === 'raide'
        ? `Raide · ${RAIDES[r.n].nome} (${r.n}) · chefe nível ${fmt(r.nv || 50)}`
        : r.am
          ? 'Batalha amistosa'
          : 'Batalha 5×5'),
    chip = p =>
      `<span class="sl-p"><b>${esc(p.name)}</b><small>${(CLASSES[p.cls] || {}).nome || ''} · nv ${fmt(p.lvl || 1)}</small>${minha && minha.mem[0].id === me && p.id !== me ? `<button data-k="${p.id}" title="Tirar da sala">✕</button>` : ''}</span>`;
  let h;
  if (minha) {
    const lider = minha.mem[0].id === me,
      falta = minha.tst
        ? 0
        : minha.am
          ? minha.mem.length < 2 || minha.mem.length % 2
            ? 1
            : 0
          : minha.n - minha.mem.length;
    h = `<h4>${nome(minha)}</h4><div class="sl-g">${minha.mem.map(chip).join('')}${'<span class="sl-p vaz">Vaga aberta</span>'.repeat(Math.max(0, minha.n - minha.mem.length))}</div><p class="mut">${minha.tst ? `Sala de teste do ADM: comece com quantos quiser, sem prêmio. ${minha.k === 'raide' ? 'A vida do chefe acompanha o número de pessoas.' : 'Vocês ficam no mesmo time e robôs completam o 5×5.'}` : minha.am ? 'Times iguais: 2, 4, 6, 8 ou 10 jogadores. Não vale prêmio.' : falta > 0 ? `${pls(falta, 'Falta', 'Faltam')} ${pl(falta, 'jogador', 'jogadores')} de verdade. Aventureiros do computador não contam.` : 'Sala completa!'}</p>${minha.k === 'raide' ? nvEscolhe(minha.nv, lider, minha.tst) : ''}<div class="acts">${lider ? `<button class="gbtn big" id="slGo">${falta ? 'Aguardando jogadores' : 'Começar'}</button>` : '<p>O líder da sala começa a partida.</p>'}<button class="sbtn" id="slSai">Sair da sala</button></div>`;
  } else {
    const L = SALA.L.filter(r => r.k === k),
      pr = n =>
        SALA.premio[n]
          ? '<small class="mut">Prêmio desta semana já recebido</small>'
          : '<small class="up">Prêmio da semana disponível</small>';
    const card = n => {
      const R = RAIDES[n],
        B = CHEFES[R.chefe];
      return `<div class="sl-c rd${n === 10 ? ' pes' : ''}"><i class="gig-p" style="background-image:url('${B.art}')"></i><b>${B.n}</b><span>${R.nome} · ${pl(n, 'jogador', 'jogadores')}</span><small>${n === 10 ? '2.500 fichas, 5 gemas, arma Relíquia do Colosso e título' : '800 fichas, 3 gemas e a Aura do Colosso'}</small>${pr(n)}<button class="gbtn" data-c="${n}">Criar sala</button></div>`;
    };
    h =
      `<div class="tabs"><button data-t="raide" aria-pressed="${k === 'raide'}">Raides</button><button data-t="batalha" aria-pressed="${k === 'batalha'}">Batalha 5×5</button></div>` +
      (k === 'raide'
        ? `<p>Dois chefes gigantes, cada um com os seus golpes. O chefe tem <b>um nível só, igual para todos</b>: quem é mais forte causa mais dano e aguenta mais.</p>${nvEscolhe(SALA.nv, true, 0)}
      <div class="sl-m">${card(5)}${card(10)}</div>
      <details class="sl-r"><summary>Como vencer</summary><ul><li><b>Esquiva (${keyLabel(keyOf('esq'))}):</b> um passo rápido que evita o golpe. Volta em 6 segundos.</li><li><b>Selos:</b> todos precisam estar pisados ao mesmo tempo (no Pesadelo, dois jogadores em cada).</li><li><b>Golpe dividido:</b> entre no círculo azul com o time. Quanto mais gente dentro, menos cada um sofre.</li><li><b>Cura do chefe:</b> batam juntos para interromper.</li><li><b>Fragmentos e eclipse (Pesadelo):</b> destruam os fragmentos antes do tempo e corram para a luz.</li><li><b>Linha de frente:</b> alguém forte tem que ficar perto do chefe, senão ele atira em todos.</li><li><b>Prêmio:</b> vale pelo menor número entre o seu nível e o nível do chefe. Quem tem menos da metade do nível do chefe volta sem gastar as revividas do time.</li></ul></details>`
        : `<p>Mapa grande com lago, ruínas e muralhas. Conquiste as <b>3 torres</b>, roube a <b>bandeira</b> do outro time e chegue a <b>1.000 pontos</b> primeiro.</p><div class="sl-m"><div class="sl-c"><b>Oficial</b><span>10 jogadores</span><small>Vitória: 300 fichas. Derrota: 100 fichas</small><button class="gbtn" data-c="b">Criar sala</button></div><div class="sl-c"><b>Amistosa</b><span>2 a 10 jogadores</span><small>Times iguais, sem prêmio</small><button class="gbtn" data-c="a">Criar sala</button></div></div><p class="mut">Todos lutam no nível ${PVP_EQ_LVL}. Quem está no mesmo grupo fica no mesmo time.</p>`) +
      (isAdm()
        ? `<div class="sl-adm"><b>Teste do ADM</b><small>${k === 'raide' ? 'Entre sozinho ou com outro ADM. Escolha a fase e os golpes durante a luta. Sem prêmio.' : 'Você e outros ADMs no mesmo time, contra robôs. Sem prêmio.'} Quem é ADM e está no seu grupo entra na sala automaticamente.</small><div class="acts">${k === 'raide' ? '<button class="sbtn" data-z="5">Testar modo 5</button><button class="sbtn" data-z="10">Testar modo 10</button>' : '<button class="sbtn" data-z="b">Testar 5×5 com robôs</button>'}</div></div>`
        : '') +
      `<h4>Salas abertas</h4>${L.length ? L.map(r => `<div class="row"><div><b>${nome(r)}</b><small>Líder: ${esc(r.mem[0].name)} · ${r.mem.length}/${r.n}</small></div><button class="gbtn" data-j="${r.id}" ${r.mem.length >= r.n ? 'disabled' : ''}>Entrar</button></div>`).join('') : '<p class="mut">Nenhuma sala aberta agora. Crie a sua: todos os jogadores online recebem um aviso.</p>'}`;
  }
  openWin('Raide e Batalha', h, {
    id: 'partidas',
    after: b => {
      const snap = kk => (kk === 'raide' ? null : pvpSnap(true));
      b.querySelectorAll('[data-t]').forEach(x => (x.onclick = () => openPartidas(x.dataset.t)));
      b.querySelectorAll('[data-c]').forEach(
        x =>
          (x.onclick = () => {
            const c = x.dataset.c;
            olSend(
              c === 'a' || c === 'b'
                ? { t: 'xc', k: 'batalha', am: c === 'a', snap: snap('batalha') }
                : { t: 'xc', k: 'raide', n: +c, nv: SALA.nv },
            );
          }),
      );
      const sn = b.querySelector('#nvR');
      if (sn)
        sn.onchange = () => {
          SALA.nv = +sn.value;
          if (minha) olSend({ t: 'xv', nv: SALA.nv });
        };
      b.querySelectorAll('[data-z]').forEach(
        x =>
          (x.onclick = () => {
            const c = x.dataset.z;
            olSend(
              c === 'b'
                ? { t: 'xc', k: 'batalha', tst: 1, snap: snap('batalha') }
                : { t: 'xc', k: 'raide', n: +c, tst: 1, nv: SALA.nv },
            );
          }),
      );
      b.querySelectorAll('[data-j]').forEach(
        x =>
          (x.onclick = () => {
            const r = SALA.L.find(q => q.id === x.dataset.j);
            olSend({ t: 'xj', id: x.dataset.j, snap: r && snap(r.k) });
          }),
      );
      b.querySelectorAll('[data-k]').forEach(x => (x.onclick = () => olSend({ t: 'xk', id: +x.dataset.k })));
      const g = b.querySelector('#slGo'),
        s = b.querySelector('#slSai');
      if (g) g.onclick = () => olSend({ t: 'xg' });
      if (s) s.onclick = () => olSend({ t: 'xq' });
    },
  });
}

/* ---------- mapas ---------- */
const BOBS = {
  boulder0: 2,
  mboulder0: 2,
  rcluster0: 2,
  big1: 1,
  oak: 1,
  pine0: 1,
  pine1: 1,
  crates0: 2,
  hay0: 1,
  carts0: 2,
  'p:ruina': 2,
  'p:muralha': 3,
  apple0: 1,
};
function mapaBatalha(m) {
  const W = 96,
    H = 48,
    G = Array.from({ length: H }, () => Array(W).fill('a')),
    bl = Array.from({ length: H }, () => Array(W).fill(0)),
    R = rngFrom(20261222),
    objs = [],
    livre = Array.from({ length: H }, () => Array(W).fill(0));
  const pinta = (x, y, r, c, ry = r) => {
    for (let j = Math.floor(y - ry); j <= y + ry; j++)
      for (let i = Math.floor(x - r); i <= x + r; i++)
        if (G[j] && G[j][i] && ((i - x) / r) ** 2 + ((j - y) / ry) ** 2 <= 1.05) {
          G[j][i] = c;
          if (c !== 'j') livre[j][i] = 1;
        }
  };
  const via = (a, b, c = 'e', l = 1.4) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = a[0] + (b[0] - a[0]) * t,
        y = a[1] + (b[1] - a[1]) * t + Math.sin(t * 6.28) * 1.4;
      pinta(Math.round(x), Math.round(y), l, c);
    }
  };
  const [A0, B0] = m.base,
    [T1, T2, T3] = m.torres;
  pinta(48, 7, 9, 'j', 4);
  pinta(47, 40, 9, 'j', 4);
  pinta(34, 34, 5, 'j', 3);
  pinta(61, 13, 5, 'j', 3);
  for (const [a, b] of [
    [A0, T1],
    [T1, T2],
    [T2, T3],
    [T3, B0],
    [A0, [27, 38]],
    [[27, 38], T2],
    [T2, [68, 9]],
    [[68, 9], B0],
    [A0, T2],
    [T2, B0],
  ])
    via(a, b);
  for (const t of m.torres) pinta(t[0], t[1] + 1, 5, 'p', 4);
  for (const b of m.base) pinta(b[0], b[1], 6, 'm', 5);
  const poe = (s, x, y) => {
      const S = objSrc(s);
      if (!S) return;
      const o = { s, x: x * T + 16 - S.r[2] / 2, y: (y + 1) * T - 2 - S.r[3], by: (y + 1) * T };
      objs.push(o);
      const w = BOBS[s] || 1;
      for (let i = 0; i < w; i++) {
        const X = x - ((w - 1) >> 1) + i;
        if (bl[y] && X >= 0 && X < W) bl[y][X] = 1;
      }
    },
    cabe = (x, y, w) => {
      for (let j = -1; j <= 1; j++)
        for (let i = -w; i <= w; i++)
          if (!G[y + j] || !G[y + j][x + i] || livre[y + j][x + i] || G[y + j][x + i] === 'j' || bl[y + j][x + i])
            return false;
      return true;
    };
  /* obstáculos iguais dos dois lados (espelhados), para ninguém levar vantagem */
  const tipos = [
    'boulder0',
    'mboulder0',
    'big1',
    'oak',
    'pine0',
    'pine1',
    'p:ruina',
    'p:muralha',
    'p:ruina',
    'crates0',
    'rcluster0',
    'hay0',
    'p:muralha',
    'apple0',
    'carts0',
  ];
  for (let n = 0, t = 0; n < 74 && t < 2600; t++) {
    const x = 3 + Math.floor(R() * 44),
      y = 3 + Math.floor(R() * (H - 5)),
      s = tipos[Math.floor(R() * tipos.length)],
      w = BOBS[s] || 1;
    if (cabe(x, y, w) && cabe(W - 1 - x, H - 1 - y, w)) {
      poe(s, x, y);
      poe(s, W - 1 - x, H - 1 - y);
      n++;
    }
  }
  for (let x = 1; x < W; x += 2) {
    poe(x % 4 === 1 ? 'pine0' : 'big2', x, 1);
    poe(x % 4 === 1 ? 'big1' : 'pine1', x, H - 1);
  }
  for (let y = 3; y < H; y += 3) {
    poe('pine1', 0, y);
    poe('pine0', W - 1, y);
  }
  for (let i = 0; i < 150; i++) {
    const x = 2 + Math.floor(R() * (W - 4)),
      y = 2 + Math.floor(R() * (H - 4));
    if (G[y][x] === 'a' && !bl[y][x]) {
      const s = pick2(R, ['flowering1', 'flowering4', 'bush2', 'bush5', 'mixed3', 'tgrass1', 'flowering8']),
        S = objSrc(s);
      if (S) objs.push({ s, x: x * T + 16 - S.r[2] / 2, y: (y + 1) * T - 2 - S.r[3], by: (y + 1) * T });
    }
  }
  for (const [x, y] of m.torres) {
    const S = objSrc('p:torre');
    objs.push({ s: 'p:torre', x: x * T + 16 - S.r[2] / 2, y: (y + 1) * T - S.r[3], by: (y + 1) * T, occ: 1 });
    for (const d of [-1, 0, 1]) bl[y][x + d] = bl[y - 1][x + d] = 1;
  }
  for (const [x, y] of m.base) {
    const S = objSrc('p:altar');
    objs.push({ s: 'p:altar', x: x * T + 16 - S.r[2] / 2, y: y * T - 2 - S.r[3] + 8, by: y * T - 6 });
    for (const d of [-1, 0, 1]) bl[y - 1][x + d] = 1;
  }
  const luz = (x, y, c, r) => ({ x: x * T + 16, y: y * T, r, c, f: 1 }),
    M = buildCityMap({
      id: 'batalha',
      nome: 'Vale da Bandeira',
      sub: 'Batalha 5×5',
      icone: 'crossed-swords',
      W,
      H,
      piso: G.map(r => r.join('')),
      bloqueio: bl.map(r => r.join('')),
      objs,
      luzes: [luz(...A0, [90, 160, 255], 240), luz(...B0, [255, 110, 90], 240)],
      chamas: [],
      coleta: [],
      inicio: m.at,
      passeio: [[2, 2, 4, 4]],
      cidadaos: 0,
      clima: 'limpo',
      musica: 'm66_arena',
      amb: [14, 16, 40],
    });
  M.arena = 1;
  M.batalha = 1;
  return M;
}
const pick2 = (R, L) => L[Math.floor(R() * L.length)];

/* ---------- entrar e sair ---------- */
/* o que o servidor manda enquanto o mapa ainda está carregando fica guardado e entra em ordem. Antes ia para o lixo, e a sala
   ficava sem monstro, sem placa e sem braseiro */
let CARGA = null;
const NA_CARGA = new Set(['xk', 'su', 'so', 'xe', 'xt', 'xo', 'bh', 'xf']);
async function ptStart(m) {
  const eu = (CARGA = { L: [], t: now });
  try {
    await ptEntra(m, eu);
  } finally {
    if (CARGA === eu) CARGA = null;
  }
  if (!PT || PT.m !== m) return;
  for (const [t, q] of eu.L) {
    /* golpe que já caiu não aparece de novo; o que ainda vai cair entra com o tempo que falta */
    if (q.t === 'xe') {
      const foi = now - t;
      if (foi > q.e.dur) continue;
      q.e.dur -= foi;
    }
    ptRecv(q);
  }
}
async function ptEntra(m, eu) {
  if (PT) {
    const v = PT;
    PT = null;
    if (v.k === 'batalha') {
      CH._pvp = 0;
      CH._eqLvl = 0;
      OL.pvp = null;
    }
  }
  uiCloseAll();
  uiLoading(true);
  try {
    if (m.k === 'batalha') {
      if (!A.part)
        [A.part, A.partR] = await Promise.all([
          img('assets/raide/batalha.webp?v=32'),
          json('assets/raide/batalha.json?v=32'),
        ]);
    } else await chefeCarrega(m);
  } catch (e) {
    if (CARGA !== eu) return;
    uiLoading(false);
    olSend({ t: 'xout' });
    return alertWin('Não foi possível carregar a partida. Tente de novo.');
  }
  if (CARGA !== eu) return; // reconectou no meio: vale a entrada mais nova
  uiLoading(false);
  if (OL.dg) gClose(true);
  if (ARN) $set_ARN(null);
  $set_RUN(null);
  CH.idle = null;
  OL.rp.clear();
  PT = {
    tst: m.tst,
    k: m.k,
    id: m.id,
    n: m.n,
    t0: eu.t + m.em,
    fim: m.em + m.min,
    fimT: eu.t,
    P: new Map((m.P || m.S).map(p => [p.id, { ...p, hp: 100, rv: -1 }])),
    ev: [],
    acc: 0,
    accS: {},
    hpS: 1,
    an: { k: 'parado', t0: now },
    at: m.at,
    m,
  };
  if (m.k !== 'batalha') {
    PT.B = chefeDe(m.ch);
    PT.sv = new Map();
    PT.et = m.et || 0;
    $set_MAP(mapaChefe(m));
  } else {
    PT.time = m.time;
    PT.pts = [0, 0];
    PT.tor = m.torres.map(() => [-1, 0]);
    PT.band = [[0], [0]];
    $set_MAP(mapaBatalha(m));
    CH._pvp = 1;
    CH._eqLvl = PVP_EQ_LVL;
    OL.pvp = { bat: 1, duel: 1, oppSnap: { id: 0, atk: 1 } };
  }
  $set_MONS([]);
  $set_ALLY([]);
  $set_CORPSES([]);
  $set_ZONES([]);
  FX.tele = [];
  $set_NPCE([]);
  $set_CITIZ([]);
  $set_P(null);
  makePlayer(m.at);
  P.hp = STATS.mhp;
  P.mp = STATS.mmp;
  P.dir = m.k !== 'batalha' ? 1 : m.time ? 2 : 3;
  if (m.k !== 'batalha') spawnPet();
  if (m.k !== 'batalha') {
    chefeNasce(m);
    svEntra(m.sv || []);
    if (m.sala) questSala(m.sala);
  }
  if (m.eu) {
    /* voltou da queda de conexão: a vida e a queda são as que o servidor guardou */
    P.hp = STATS.mhp * m.eu.hp;
    PT.hpS = m.eu.hp;
    if (m.eu.dead) {
      P.hp = 0;
      ptMorre(m.eu.em);
    }
  }
  OL.last = '';
  $set_area('');
  uiMapChanged();
  $('runBox').hidden = true;
  $('npcBox').hidden = true;
  ptPanel();
  playMusic(PT.B ? PT.B.mus : 'batalha_chefe');
  sfx('boss');
  banner(
    PT.B ? (m.k === 'quest' ? QUESTS[m.ch].n : PT.B.n) : 'Batalha 5×5',
    m.k === 'quest'
      ? `Nível ${fmt(m.nv)} · ${QUESTS[m.ch].sub}`
      : m.k === 'raide'
        ? `Nível ${fmt(m.nv)} · ${pl(m.n, 'jogador', 'jogadores')} · acorda em 6 segundos`
        : `Você é do time ${TIMEN[m.time]} · começa em 6 segundos`,
  );
}
function ptSai(quieto) {
  if (!PT) return;
  const bat = inBat();
  PT = null;
  olSend({ t: 'xout' });
  if (bat) {
    CH._pvp = 0;
    CH._eqLvl = 0;
    OL.pvp = null;
  }
  calcStats(CH);
  $set_MONS([]);
  OL.rp.clear();
  ptPanel();
  $('bossbar').hidden = true;
  if (P) {
    P.dead = false;
    P.deadT = 0;
    P.shield = 0;
    P.tb = [];
  }
  if (!quieto)
    enterCity().then(() => {
      if (!P || !CH) return; // saiu para a tela de personagens no meio
      calcStats(CH);
      P.hp = STATS.mhp;
      P.mp = STATS.mmp;
    });
}
{
  const e0 = enterCity;
  $set_enterCity(function (...a) {
    if (PT) ptSai(true);
    return e0(...a);
  });
  const o0 = olMap;
  $set_olMap(function () {
    return PT ? PT.id : o0();
  });
  const s0 = startRun;
  $set_startRun(async function (...a) {
    if (PT) return log('Saia da partida primeiro.', 'w');
    /* v155: evento e dungeon ao mesmo tempo, não */
    if (window.SV_ON) return log('Você está em um evento. Saia dele para entrar na dungeon.', 'b');
    return s0(...a);
  });
}

/* reconectou e a partida não existe mais (servidor reiniciou): volta para a cidade */
let PTV = 0;
{
  const r0 = olRecv;
  $set_olRecv(function (m) {
    if (m.t === 'welcome' && PT && !PT.over) {
      const id = PT.id;
      PTV = id;
      setTimeout(() => {
        if (PT && PTV === id && PT.id === id && !PT.over) {
          ptSai();
          log('A partida terminou porque a conexão caiu. Você voltou para a cidade.', 'w');
        }
        PTV = 0;
      }, 4000);
    }
    return r0(m);
  });
}

/* ---------- dano ---------- */
{
  const d0 = dmgMon;
  $set_dmgMon(function (m, amount, o = {}) {
    if (!m || (!m.rd && !m.bt)) return d0(m, amount, o);
    if (!PT || now < PT.t0 || m.hp <= 0 || !P || P.dead) return 0;
    /* reflexo falso só conta se a pessoa escolheu bater nele: golpe em área não estraga a sala */
    if (m.falso && P.tgt !== m) return 0;
    let v = amount;
    if (m.rd === 2) PT.accS[m.sid] = (PT.accS[m.sid] || 0) + amount / atkRef();
    else if (m.rd) PT.acc += amount / atkRef();
    else {
      amount *= pvpMul();
      v = (amount * (1.5 * STATS.atk)) / (1.5 * STATS.atk + m.def);
      olSend({ t: 'bk', to: m.bt, h: Math.round(amount), slow: m.slow > now && !o.dot ? 1 : 0 });
      m.hp = Math.max(1, m.hp - v);
    }
    m.hurtT = now;
    const [x, y] = ecen(m);
    TX.push({
      x: x + rnd(-1, 1) * (m.rd === 1 ? 70 : 8),
      y: y - (m.rd === 1 ? rnd(0, 90) : 20),
      t: o.crit ? fmt(v) + '!' : fmt(v),
      c: o.crit ? '#ffe066' : o.col || '#ffffff',
      t0: now,
      big: o.crit,
      small: o.small,
    });
    if (o.ls !== false && !o.small && STATS.B.ls > 0) {
      const c = m.rd ? roubo((v * STATS.B.ls) / 100) : (v * lsPvp(STATS)) / 100;
      P.hp = Math.min(STATS.mhp, P.hp + c);
      if (m.bt) olSend({ t: 'bl', v: c });
    }
    return m.rd ? Math.min(v, STATS.mhp * 0.08) : v;
  });
}
{
  const h0 = healP;
  $set_healP(function (pct, flat = 0) {
    if (!PT || !P) return h0(pct, flat);
    const a = P.hp;
    h0(pct, flat);
    const v = ((STATS.mhp * pct) / 100 + flat) * curaMul();
    if (inBat()) olSend({ t: 'bl', v: Math.round(v) });
    else if (CH.cls === 'sacerdotisa' && v / STATS.mhp > 0.01)
      olSend({ t: 'xr', v: Math.min(0.5, (v / STATS.mhp) * CURA_ALI) });
    return a;
  });
}
/* roubo de vida contra chefes: no máximo 3% da vida por segundo */
function roubo(v) {
  const t = now;
  if (t - (PT.rbT || 0) > 1000) {
    PT.rbT = t;
    PT.rb = 0;
  }
  const c = Math.max(0, Math.min(v, STATS.mhp * 0.03 - PT.rb));
  PT.rb += c;
  return c;
}
function ptFere(v, tipo) {
  if (!P || P.dead || ADMF.god) return;
  v *= STATS.mhp * (RD_MIT[CH.cls] || 1);
  const [x, y] = ecen(P);
  v -= escudoSegura(P, v);
  if (v <= 0) return TX.push({ x, y: y - 30, t: 'absorvido', c: '#ffe08a', t0: now, small: 1 });
  P.hp -= v;
  P.hurtT = now;
  TX.push({ x: x + rnd(-6, 6), y: y - 26, t: '-' + fmt(v), c: '#ff6b6b', t0: now, big: v > STATS.mhp * 0.4 });
  if (tipo !== 'aura') shake(5);
  if (P.hp <= 0) {
    P.hp = 0;
    ptMorre();
    olSend({ t: 'xh', hp: 0, dead: 1 });
  }
}
function ptMorre(em) {
  P.dead = true;
  P.deadT = now;
  P.tgt = null;
  P.path = null;
  P.tb = [];
  held.length = 0;
  PT.volta = em ? now + em * 1000 : 0;
  sfx('die');
}
/* a cada 0,3 s manda o dano acumulado e a própria vida; na batalha liga os inimigos aos jogadores vistos */
setInterval(() => {
  if (!PT || !P || !CH) return;
  if (inRaide()) {
    let temS = 0;
    for (const k in PT.accS) temS = 1;
    if (PT.acc > 0 || temS) {
      olSend({
        t: 'xd',
        d: +PT.acc.toFixed(2),
        s: temS ? Object.fromEntries(Object.entries(PT.accS).map(([k, v]) => [k, +v.toFixed(2)])) : undefined,
      });
      PT.acc = 0;
      PT.accS = {};
    }
    const h = P.dead ? 0 : P.hp / STATS.mhp;
    if (Math.abs(h - PT.hpS) > 0.015 || (h === 1 && PT.hpS !== 1)) {
      PT.hpS = h;
      if (!P.dead) olSend({ t: 'xh', hp: h });
    }
  } else {
    if (P.shield > 0 && !PT.sh) olSend({ t: 'bs', v: Math.round(P.shield) });
    PT.sh = P.shield > 0;
    for (const e of OL.rp.values()) {
      const q = PT.P.get(e.rid);
      if (!q) continue;
      e.mhp = q.mhp;
      e.hp = q.vida == null ? q.mhp : q.vida;
      e.time = q.time;
      if (q.time === PT.time) continue;
      const vivo = e.hp > 0 && !q.morto;
      e.morto = !vivo;
      if (vivo && !MONS.includes(e)) {
        Object.assign(e, {
          kind: 'm',
          bt: e.rid,
          def: q.def,
          atk: 0,
          dots: [],
          slow: 0,
          lastStep: 9e15,
          lastAtk: 9e15,
          M: { n: q.name, spd: 9e9, range: 1, aspd: 9e9, boss: [] },
        });
        MONS.push(e);
      } else if (!vivo && MONS.includes(e)) {
        $set_MONS(MONS.filter(z => z !== e));
        if (P.tgt === e) P.tgt = null;
      }
    }
    $set_MONS(MONS.filter(z => !z.bt || OL.rp.get(z.bt) === z));
  }
}, 300);
{
  const r0 = remotes;
  $set_remotes(function () {
    const L = r0();
    if (!PT) return L;
    const Q = L.filter(e => !e.bt && !e.morto);
    if (inBat())
      for (const k of [0, 1]) {
        const b = PT.band[k],
          [bx, by] = PT.m.base[k];
        if (b[0] !== 1)
          Q.push(
            (BANDS[k] = Object.assign(BANDS[k] || ent({ kind: 'q', spr: { type: 'band', k, img: 1 } }), {
              x: b[0] === 2 ? b[2] : bx,
              y: b[0] === 2 ? b[3] : by,
              fx: b[0] === 2 ? b[2] : bx,
              fy: b[0] === 2 ? b[3] : by,
            })),
          );
      }
    return Q;
  });
}
const BANDS = [];
{
  const s0 = objSrc;
  $set_objSrc(function (s) {
    if (s[0] === 'p' && s[1] === ':') return A.partR ? { im: A.part, r: A.partR[s.slice(2)] } : null;
    return s0(s);
  });
}

/* ---------- mensagens ---------- */
function ptRecv(m) {
  if (CARGA && NA_CARGA.has(m.t)) {
    CARGA.L.push([now, m]);
    return true;
  }
  switch (m.t) {
    case 'xs':
      SALA.L = m.rooms || [];
      if (m.premio) SALA.premio = m.premio;
      if (!$('win').hidden && WINSTACK[0] === 'partidas') {
        const s = JSON.stringify([SALA.L, SALA.premio, SALA.tab]);
        if (s !== SALA.s) {
          SALA.s = s;
          const o = olSend;
          $set_olSend(() => true);
          try {
            openPartidas();
          } finally {
            $set_olSend(o);
          }
        }
      }
      return true;
    case 'xn':
      if (m.tst) {
        log(
          `${m.from} abriu uma sala de teste (${m.k === 'raide' ? 'raide de ' + m.n : 'batalha 5×5'}). ${m.gr ? 'Você entrou junto.' : 'Entre pelo botão Raide, ao lado do mapa.'}`,
          'p',
        );
        sfx('bell', 0.5);
        if (m.gr && !PT && !ARN) {
          SALA.tab = m.k;
          olSend({ t: 'xj', id: m.id, snap: m.k === 'raide' ? null : pvpSnap(true) });
          openPartidas(m.k);
        }
        return true;
      }
      log(
        `${m.from} abriu uma sala de ${m.k === 'raide' ? `raide ${RAIDES[m.n].nome} (chefe nível ${fmt(m.nv)}) para ${pl(m.n, 'jogador', 'jogadores')}` : 'Batalha 5×5'}. Entre pelo botão Raide, ao lado do mapa.`,
        'p',
      );
      sfx('bell', 0.5);
      return true;
    case 'xi':
      PTV = 0;
      ptStart(m);
      return true;
    case 'xk':
      if (PT) svEntra(m.L);
      return true;
    case 'su':
      if (PT) svAnda(m.L);
      return true;
    case 'so':
      if (PT) svSai(m);
      return true;
    case 'bh':
      if (inBat()) batHp(m.L);
      return true;
    case 'xe':
      if (PT) ptEvento(m.e);
      return true;
    case 'xt':
      if (PT) ptEstado(m);
      return true;
    case 'xo':
      if (PT) ptAviso(m);
      return true;
    case 'xf':
      if (PT && PT.id && !m.tarde) ptFim(m);
      else if (m.tarde) ptTarde(m);
      return true;
    case 'xm':
      medRecv(m);
      return true;
  }
  return false;
}
{
  const s0 = socRecv;
  $set_socRecv(function (m) {
    if (!ptRecv(m)) s0(m);
  });
}
const nomeDe = id => (id === OL.me ? 'Você' : ((PT && PT.P.get(id)) || {}).name || '?');
const tc = (x, y) => [x * T + 16, y * T + 18];
function ptAviso(m) {
  const eu = m.id === OL.me,
    r = OL.rp.get(m.id);
  if (inRaide() && chefeAviso(m, eu, r)) return;
  switch (m.k) {
    case 'imune':
      PT.imune = m.v;
      ptMsg(m.v ? 'Teste: o time não toma dano' : 'Teste: dano normal');
      ptPanel();
      break;
    case 'limpa':
      PT.ev = [];
      PT.cura = null;
      PT.tonto = 0;
      ptAnim('parado');
      break;
    case 'saiu':
      log(`${m.name} saiu da partida.`, 'w');
      PT.P.delete(m.id);
      OL.rp.delete(m.id);
      ptPanel();
      break;
    /* batalha */
    case 'matou': {
      const q = PT.P.get(m.id),
        k = PT.P.get(m.por);
      if (q) {
        q.morto = 1;
        q.vida = 0;
      }
      if (eu && P) {
        P.hp = 0;
        ptMorre(m.em);
      } else if (r) {
        CORPSES.push({ ...r, kind: 'c', deadT: now, moving: false, bt: 0 });
      }
      log(
        `${k ? nomeDe(m.por) : 'O campo'} derrotou ${eu ? 'você' : nomeDe(m.id)}.`,
        k && k.time === PT.time ? 'b' : 'r',
      );
      break;
    }
    case 'nasceu': {
      const q = PT.P.get(m.id);
      if (q) {
        q.morto = 0;
        q.vida = q.mhp;
      }
      if (eu && P) {
        P.dead = false;
        P.deadT = 0;
        P.hp = STATS.mhp;
        P.mp = STATS.mmp;
        P.x = P.fx = m.at[0];
        P.y = P.fy = m.at[1];
        P.moving = false;
        OL.last = '';
        entrada(P, CH.look.en);
      }
      break;
    }
    case 'torre': {
      const n = ['norte', 'do meio', 'sul'][m.i];
      if (m.d < 0) log(`A torre ${n} ficou neutra.`, 'w');
      else {
        ptMsg(`Torre ${n}: time ${TIMEN[m.d]}!`, 0, TIMEC[m.d]);
        sfx(m.d === PT.time ? 'quest' : 'evil', 0.6);
        const [x, y] = tc(...PT.m.torres[m.i]);
        eShock(x, y, 130, m.d ? 'fogo' : 'gelo', { w: 8 });
        eColumn(x, y, 60, 240, m.d ? 'fogo' : 'gelo', { life: 900 });
      }
      break;
    }
    case 'pegou':
      ptMsg(`${nomeDe(m.id)} pegou a bandeira do time ${TIMEN[m.time]}!`, 1, TIMEC[1 - m.time]);
      sfx('bell');
      break;
    case 'caiuband':
      ptMsg(`A bandeira do time ${TIMEN[m.time]} caiu no chão!`, 0, TIMEC[m.time]);
      break;
    case 'voltou':
      log(`A bandeira do time ${TIMEN[m.time]} voltou para a base.`, 'b');
      break;
    case 'entregou': {
      ptMsg(`Time ${TIMEN[1 - m.time]} capturou a bandeira! +150`, 1, TIMEC[1 - m.time]);
      sfx(1 - m.time === PT.time ? 'tadaa' : 'evil');
      const [x, y] = tc(...PT.m.base[1 - m.time]);
      eColumn(x, y, 80, 300, 'luz', { life: 1200 });
      break;
    }
  }
}
function ptEstado(m) {
  PT.fim = m.fim;
  PT.fimT = now;
  if (inRaide()) {
    if (PT.boss) {
      PT.boss.hp = Math.max(1e-6, m.hp);
    }
    chefeEstado(m);
    PT.ph = m.ph;
    PT.rev = m.rev;
    if (m.cura) {
      PT.cura = { ...(PT.cura || {}), p: m.cura[0], q: m.cura[1], g: m.cura[2] };
    }
    for (const [id, h, rv, lev] of m.P) {
      const q = PT.P.get(id);
      if (q) {
        q.hp = h;
        q.rv = rv;
        q.lev = lev || 0;
      }
      const e = OL.rp.get(id);
      if (e) {
        e.mhp = 100;
        e.hp = h;
        if (rv >= 0 && !e.deadT) e.deadT = now;
        if (rv < 0) e.deadT = 0;
      }
    }
  } else {
    PT.pts = m.pts;
    PT.tor = m.tor;
    PT.band = m.band;
  }
  ptPanel();
}
function batHp(L) {
  for (const [id, hp, sh, lento, g] of L) {
    const q = PT.P.get(id);
    if (q) q.vida = hp;
    if (id === OL.me) {
      if (P && !P.dead) {
        const d = P.hp - hp;
        P.hp = Math.min(STATS.mhp, hp);
        P.shield = Math.min(P.shield || 0, sh);
        if (lento) P.slowT = now + 900;
        for (const [de, v] of g) {
          const [x, y] = ecen(P);
          TX.push({ x: x + rnd(-8, 8), y: y - 26, t: '-' + fmt(v), c: '#ff6b6b', t0: now });
          P.hurtT = now;
          if (!P.tgt) P.tgt = MONS.find(z => z.bt === de) || null;
        }
        if (hp <= 0 && d > 0) P.hp = 1;
      }
    } else {
      const e = OL.rp.get(id);
      if (e) {
        e.hp = hp;
        if (g.length) e.hurtT = now;
      }
    }
  }
}

/* ---------- desenho ---------- */
function ptMsg(t, forte, cor) {
  PT.msg = { t, t0: now, forte, cor };
}
/* avisos no chão, por baixo dos personagens */
function ptChao(c) {
  if (!PT) return;
  if (inBat()) return batChao(c);
  chefeChao(c);
}
function ptSeloTxt() {
  const e = PT && PT.ev.find(q => q.k === 'selos'),
    j = PT && PT.ev.find(q => q.k === 'juntos');
  if (j) label('Todos aqui', ...tc(j.x, j.y - 2), '#cfe8ff', '900 15px "Nunito Sans", sans-serif');
  if (!e) return;
  const G = [P, ...OL.rp.values()].filter(q => q && !q.dead && !q.deadT),
    need = e.nec || 1;
  for (const [x, y] of e.sel) {
    const n = G.filter(q => Math.hypot(q.x - x, (q.y - y) / 0.8) <= 2.05).length,
      [X, Y] = tc(x, y);
    label(
      `${Math.min(n, need)}/${need}`,
      X,
      Y - 40,
      n >= need ? '#8affb0' : '#ffe08a',
      '900 18px "Nunito Sans", sans-serif',
    );
  }
}
function batChao(c) {
  c.save();
  PT.m.torres.forEach(([x, y], i) => {
    const [d, p] = PT.tor[i] || [-1, 0],
      [X, Y] = tc(x, y + 1),
      C = p < 0 ? TIMEC[0] : p > 0 ? TIMEC[1] : '#e8dcc0';
    c.lineWidth = 5;
    c.strokeStyle = 'rgba(0,0,0,.4)';
    c.beginPath();
    c.ellipse(X, Y, 4.2 * T, 4.2 * T * 0.8, 0, 0, 7);
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = hexA(d >= 0 ? TIMEC[d] : '#e8dcc0', 0.7);
    c.beginPath();
    c.ellipse(X, Y, 4.2 * T, 4.2 * T * 0.8, 0, 0, 7);
    c.stroke();
    if (p) {
      c.lineWidth = 7;
      c.strokeStyle = C;
      c.beginPath();
      c.ellipse(X, Y, 4.2 * T, 4.2 * T * 0.8, 0, -1.571, -1.571 + (Math.abs(p) / 100) * 6.283);
      c.stroke();
    }
  });
  PT.m.base.forEach(([x, y], k) => {
    const [X, Y] = tc(x, y);
    c.fillStyle = hexA(TIMEC[k], 0.16 + 0.06 * Math.sin(now / 400));
    c.beginPath();
    c.ellipse(X, Y, 64, 48, 0, 0, 7);
    c.fill();
    c.strokeStyle = hexA(TIMEC[k], 0.8);
    c.lineWidth = 3;
    c.stroke();
  });
  for (const e of [P, ...OL.rp.values()]) {
    if (!e || e.dead || e.morto) continue;
    const k = e === P ? PT.time : e.time;
    if (k == null) continue;
    const [x, y] = efeet(e);
    c.strokeStyle = TIMEC[k];
    c.lineWidth = 2;
    c.globalAlpha = 0.75;
    c.beginPath();
    c.ellipse(x, y - 1, 14, 6, 0, 0, 7);
    c.stroke();
    c.globalAlpha = 1;
  }
  c.restore();
}
/* pano da bandeira balançando */
function bandeira(c, x, y, k, s = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#5a3a20';
  c.fillRect(-1.5, -46, 3, 46);
  c.fillStyle = '#ffd76a';
  c.beginPath();
  c.arc(0, -47, 3, 0, 7);
  c.fill();
  for (let i = 0; i < 26; i++) {
    const w = Math.sin(now / 160 - i * 0.32) * 2.4 * (i / 26);
    c.fillStyle = i % 26 > 23 ? '#fff4d0' : TIMEC[k];
    c.globalAlpha = 1;
    c.fillRect(1.5 + i, -44 + w, 1.2, 18 - i * 0.12);
    c.fillStyle = 'rgba(0,0,0,.18)';
    if (Math.sin(now / 160 - i * 0.32) > 0.2) c.fillRect(1.5 + i, -44 + w, 1.2, 18 - i * 0.12);
  }
  c.restore();
}
function batTopo(c) {
  // bandeiras das torres e de quem está carregando
  PT.m.torres.forEach(([x, y], i) => {
    const d = (PT.tor[i] || [-1])[0],
      X = x * T + 16,
      Y = (y + 1) * T - 148;
    if (d >= 0) bandeira(c, X, Y, d, 1.05);
  });
  PT.band.forEach((b, k) => {
    if (b[0] !== 1) return;
    const e = b[1] === OL.me ? P : OL.rp.get(b[1]);
    if (e) {
      const [x, y] = efeet(e);
      bandeira(c, x - 8, y - 14 - (e.lift || 0), k, 0.95);
    }
  });
}
{
  const d0 = drawSprite;
  $set_drawSprite(function (c, e, x, y, a) {
    const s = e.spr;
    if (s && s.type === 'gig') return drawGig(c, e);
    if (s && s.type === 'band') {
      sombra(c, x + 16, y + 28, 9, 4);
      return bandeira(c, x + 14, y + 28, s.k, 1.15);
    }
    return d0(c, e, x, y, a);
  });
}
{
  const s0 = spriteTop;
  $set_spriteTop(function (e) {
    return e.spr && (e.spr.type === 'gig' || e.spr.type === 'band') ? 0 : s0(e);
  });
}
{
  const d0 = drawDecals;
  $set_drawDecals(function (c) {
    ptChao(c);
    d0(c);
  });
  const b0 = drawWalkTrail;
  $set_drawWalkTrail(function (c) {
    b0(c);
    if (PT) {
      if (inBat()) batTopo(c);
      else ptSeloTxt();
    }
  });
}
/* avisos grandes na tela */
{
  const a0 = admHud;
  $set_admHud(function (c) {
    if (a0) a0(c);
    if (!PT) return;
    const M = PT.msg,
      W = cw;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    const txt = (t, y, s, cor) => {
      c.font = `900 ${s}px Cinzel, serif`;
      c.lineWidth = 6;
      c.strokeStyle = 'rgba(0,0,0,.85)';
      c.strokeText(t, W / 2, y);
      c.fillStyle = cor;
      c.fillText(t, W / 2, y);
    };
    if (M && now - M.t0 < (M.forte ? 3600 : 2400)) {
      const k = now - M.t0,
        s = Math.min(M.forte ? 30 : 22, W / 24) * (1 + Math.max(0, 0.35 - k / 500));
      c.globalAlpha = Math.min(1, ((M.forte ? 3600 : 2400) - k) / 500);
      txt(M.t, ch_ * 0.27, s, M.cor || (M.forte ? '#ffd166' : '#ffb08a'));
      c.globalAlpha = 1;
    }
    if (now < PT.t0) txt(String(Math.ceil((PT.t0 - now) / 1000)), ch_ * 0.45, 84, '#ffffff');
    if (P && P.dead && !PT.over) {
      const q = PT.P.get(OL.me),
        s = inBat() ? Math.max(0, Math.ceil((PT.volta - now) / 1000)) : q ? q.rv : 0;
      txt('Você caiu', ch_ * 0.42, 40, '#ff8a8a');
      txt(
        inBat()
          ? `Volta em ${s}`
          : PT.k === 'quest'
            ? PT.P.size > 1
              ? 'Um amigo pode levantar você ficando 4 segundos ao seu lado'
              : 'A quest vai recomeçar'
            : PT.rev > 0
              ? `Volta em ${Math.max(0, s)}`
              : 'Sem revividas: torça pelo time!',
        ch_ * 0.42 + 34,
        20,
        '#ffffff',
      );
    }
  });
}

/* ---------- painel ---------- */
function ptPanel() {
  let el = $('ptH');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ptH';
    el.className = 'frame';
    $('hud').appendChild(el);
    el.addEventListener('click', e => {
      const z = e.target.dataset;
      if (z.ta) {
        if (z.ta === 'abre') {
          PT.admO = !PT.admO;
          ptPanel();
        } else olSend({ t: 'xa', k: z.ta, v: isNaN(+z.v) ? z.v : +z.v });
        return;
      }
      if (e.target.id === 'ptX') {
        if (e.target.dataset.ok !== '1' && !PT.over) {
          e.target.dataset.ok = '1';
          e.target.textContent = 'Sair mesmo?';
          const x = e.target; // passou o tempo sem confirmar: o próximo toque pergunta de novo
          setTimeout(() => {
            const q = document.getElementById('ptX');
            for (const z of [x, q])
              if (z) {
                delete z.dataset.ok;
                z.textContent = 'Sair da partida';
              }
          }, 5000);
          return;
        }
        ptSai();
      }
    });
  }
  el.hidden = !PT;
  document.body.classList.toggle('emPartida', !!PT);
  if (!PT) return;
  const fim = PT.fim - (now - PT.fimT),
    ok = el.querySelector('#ptX'),
    sair = ok && ok.dataset.ok === '1';
  let h;
  if (PT.k === 'quest') h = questPainel();
  else if (inRaide()) {
    h = `${`<div class="pt-t"><b>${mmss(fim)}</b><span>Fase ${PT.ph || 1}/${PT.B.fases}</span><span>${PT.rev ?? PT.m.rev} revividas</span></div>`}<div class="pt-l">${[...PT.P.values()].map(p => `<div class="${p.rv >= 0 ? 'off' : ''}"><span>${esc(p.name)}</span><i><b style="width:${p.hp}%;background:${p.hp > 50 ? '#5bd06a' : p.hp > 25 ? '#f2c94c' : '#ef4444'}"></b></i></div>`).join('')}</div>`;
  } else
    h = `<div class="pt-t"><b>${mmss(fim)}</b></div><div class="pt-s"><b style="color:${TIMEC[0]}">${PT.pts[0]}</b><div>${PT.tor.map(([d], i) => `<i style="background:${d < 0 ? '#6a6258' : TIMEC[d]}">${i + 1}</i>`).join('')}</div><b style="color:${TIMEC[1]}">${PT.pts[1]}</b></div><div class="pt-b"><i style="width:${PT.pts[0] / 10}%;background:${TIMEC[0]}"></i><i style="width:${PT.pts[1] / 10}%;background:${TIMEC[1]}"></i></div><small>${PT.band.map((b, k) => `Bandeira ${TIMEN[k]}: ${b[0] === 0 ? 'na base' : b[0] === 1 ? 'com ' + esc(nomeDe(b[1])) : 'no chão'}`).join('<br>')}</small>`;
  if (PT.tst && isAdm() && !PT.over) {
    const q = (k, v, n) => `<button data-ta="${k}" data-v="${v}">${n}</button>`;
    h += `<button class="sbtn" data-ta="abre">${PT.admO ? 'Fechar testes' : 'Testes do ADM'}</button>`;
    if (PT.admO)
      h += `<div class="pt-a">${inRaide() ? [1, 2, 3, 4].map(n => q('fase', n, 'Fase ' + n)).join('') + q('golpe', 'selos', 'Selos') + q('golpe', 'juntos', 'Dividido') + q('golpe', 'cura', 'Cura') + (PT.B.servo ? q('golpe', 'servos', 'Fragmentos') : '') + (PT.B.m.abrigo ? q('golpe', 'abrigo', 'Eclipse') : '') + [...new Set(PT.B.g.flat())].map(k => q('atk', k, k)).join('') + q('imune', 1, PT.imune ? 'Com dano' : 'Sem dano') : ''}${q('fim', 1, 'Vencer')}${q('fim', 0, 'Perder')}</div>`;
  }
  h += `<button class="sbtn" id="ptX"${sair ? ' data-ok="1"' : ''}>${sair ? 'Sair mesmo?' : 'Sair da partida'}</button>`;
  if (el._h !== h) {
    el._h = h;
    el.innerHTML = h;
  }
  if (inRaide()) chefeBarra();
}
setInterval(() => {
  if (PT && SCREEN === 'game') ptPanel();
}, 500);

/* ---------- fim ---------- */
/* prêmio da raide: vitória, título, arma e aura. Devolve o que aparece na tela */
function raidePremio(m) {
  const pr = [],
    R = (CH.raide = CH.raide || { 5: 0, 10: 0 });
  if (m.win) R[m.n] = (R[m.n] || 0) + 1;
  const rw = { gold: Math.round((m.win ? 900 : 120) + m.nv * (m.win ? 160 : 20)), fichas: m.win ? 80 : 20, nv: m.nv };
  if (m.premio) {
    const dez = m.n === 10,
      w = wardOf();
    rw.fichas += dez ? 2500 : 800;
    rw.gemas = dez ? 5 : 3;
    rw.gm = m.gm;
    CH.tits = CH.tits || [];
    const ti = dez ? 'Domador do Vazio' : 'Quebra-Colosso';
    if (!CH.tits.includes(ti)) {
      CH.tits.push(ti);
      pr.push('Título: ' + ti);
    }
    if (!CH.look.tt || dez) CH.look.tt = ti;
    if (dez && !w.a.includes('colosso')) {
      w.a.push('colosso');
      pr.push('Arma: Relíquia do Colosso (veja no Guarda-roupa)');
    }
    if (!cosmOf(CH).owned.includes('aura_colosso')) {
      cosmOf(CH).owned.push('aura_colosso');
      pr.push('Aura do Colosso (veja em Cosméticos)');
    }
    refreshLook();
  }
  return [...pr, ...giveReward(rw)];
}
function batalhaPremio(m) {
  if (!m.premio) return [];
  const B = (CH.bat = CH.bat || { v: 0, d: 0 });
  B[m.win ? 'v' : 'd']++;
  return giveReward({
    gold: Math.round((m.win ? 500 : 160) + CH.lvl * (m.win ? 90 : 30)),
    fichas: m.win ? 300 : m.emp ? 180 : 100,
  });
}
/* a conexão caiu bem no fim: o resultado chega quando a pessoa volta */
function ptTarde(m) {
  if (!CH || (m.cid && m.cid !== CH.id)) return;
  if (PT) {
    PTV = 0;
    ptSai();
  }
  const pr = m.k === 'quest' ? questPremio(m) : m.k === 'raide' ? raidePremio(m) : batalhaPremio(m);
  if (!pr.length) return;
  cloudSave(true);
  sfx('tadaa', 0.6);
  const h = `<p>Sua conexão caiu antes do resultado. O que é seu está aqui.</p><h4>Você recebeu</h4>${pr.map(t => `<div class="row"><b>${esc(t)}</b></div>`).join('')}`;
  setTimeout(() => CH && openWin('A partida terminou sem você', h), 900);
}
function ptFim(m) {
  if (!PT) return;
  if (m.k === 'quest') return questFim(m);
  PT.over = 1;
  const B = PT.B,
    nv0 = m.nv0 || PT.m.nv, // a janela abre depois: a pessoa pode já ter saído da partida
    L = m.L,
    top = (k, n) => {
      const s = L.slice().sort((a, b) => b[k] - a[k])[0];
      return s && s[k] > 0
        ? `<div class="sl-c"><span>${n}</span><b>${esc(s.name)}</b><small>${fmt(s[k])}</small></div>`
        : '';
    };
  let pr = [];
  if (m.tst) {
    if (m.k === 'raide' && m.win) {
      PT.morto = now;
      shake(20);
      $set_MONS(MONS.filter(z => !z.rd));
      CORPSES.push({ ...PT.boss, kind: 'c', deadT: now + 9e8 });
    }
    if (P && P.dead) {
      P.dead = false;
      P.deadT = 0;
      P.hp = STATS.mhp;
    }
  } else if (m.k === 'raide') {
    if (m.win) {
      PT.morto = now;
      shake(20);
      for (let i = 0; i < 9; i++)
        setTimeout(() => {
          if (PT && PT.boss) {
            const [x, y] = efeet(PT.boss);
            boom(x + rnd(-110, 130), y - rnd(20, 190), B.el, B.gl, B.el, 2);
          }
        }, i * 240);
      $set_MONS(MONS.filter(z => !z.rd));
      CORPSES.push({ ...PT.boss, kind: 'c', deadT: now + 9e8 });
      if (P && P.dead) {
        P.dead = false;
        P.deadT = 0;
        P.hp = STATS.mhp;
      }
      sfx('tadaa');
    }
    pr = raidePremio(m);
  } else pr = batalhaPremio(m);
  sfx(m.win ? 'tadaa' : 'evil', 0.7);
  const raide = m.k === 'raide',
    cols = raide
      ? [
          ['dmg', 'Dano'],
          ['heal', 'Cura'],
          ['tank', 'Dano recebido'],
          ['esq', 'Esquivas'],
          ['mortes', 'Quedas'],
        ]
      : [
          ['kills', 'Vitórias'],
          ['mortes', 'Quedas'],
          ['dmg', 'Dano'],
          ['heal', 'Cura'],
          ['tor', 'Torres'],
          ['caps', 'Bandeiras'],
        ],
    ord = L.slice().sort((a, b) => (raide ? b.dmg - a.dmg : a.time - b.time || b.kills - a.kills));
  setTimeout(
    () =>
      openWin(
        raide
          ? m.win
            ? B.n + ' caiu!'
            : 'A raide falhou'
          : m.emp
            ? 'Empate'
            : m.win
              ? 'Vitória do seu time!'
              : 'Derrota',
        `<p>${raide ? (m.win ? `Vocês venceram em <b>${mmss(m.tempo)}</b>.` : `${B.n} (nível ${fmt(nv0)}) ficou com <b>${(m.hp * 100).toFixed(1).replace('.', ',')}%</b> de vida. Combinem quem segura, quem cura e quem vai em cada selo.`) : `Placar: <b style="color:${TIMEC[0]}">${m.pts[0]}</b> × <b style="color:${TIMEC[1]}">${m.pts[1]}</b> em ${mmss(m.tempo)}.`}</p>
    <div class="sl-m tres">${raide ? top('dmg', 'Mais dano') + top('heal', 'Mais cura') + top('tank', 'Aguentou mais') : top('kills', 'Mais vitórias') + top('caps', 'Mais bandeiras') + top('heal', 'Mais cura')}</div>
    <div class="sl-tb"><table><tr><th>Jogador</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr>${ord.map(p => `<tr class="${p.id === OL.me ? 'eu' : ''}"><td${raide ? '' : ` style="color:${TIMEC[p.time]}"`}>${esc(p.name)}${p.fora ? ' (saiu)' : ''}</td>${cols.map(c => `<td>${fmt(p[c[0]] || 0)}</td>`).join('')}</tr>`).join('')}</table></div>
    ${pr.length ? `<h4>Você recebeu</h4>${pr.map(t => `<div class="row"><b>${esc(t)}</b></div>`).join('')}` : ''}${m.tst ? '<p class="mut">Teste do ADM: não vale prêmio nem conta vitória.</p>' : ''}${raide && m.win && !m.premio && !m.tst ? '<p class="mut">O prêmio grande deste modo é uma vez por semana.</p>' : ''}<div class="acts"><button class="gbtn" id="ptV">Voltar para a cidade</button></div>`,
        {
          wide: 1,
          after: b =>
            (b.querySelector('#ptV').onclick = () => {
              uiCloseAll();
              ptSai();
            }),
        },
      ),
    raide && m.win ? 3000 : 1200,
  );
}
/* botão ao lado do minimapa */
{
  const q = document.getElementById('qk');
  q.insertAdjacentHTML(
    'afterbegin',
    `<button class="frame" data-qk="raide" title="Raide e Batalha 5×5" aria-label="Raide e Batalha 5×5">${ic('crossed-swords')}</button>`,
  );
  q.firstChild.onclick = () => (PT ? log('Você já está numa partida.', 'w') : openPartidas());
}

export { PT, inBat, openPartidas, tc, ptMsg, nomeDe, ptMorre, ptFere, SALA, ptSai, mmss, ptRecv, batHp, TIMEC };
export function $set_ptFere(v) {
  return (ptFere = v);
}
export function $set_ptRecv(v) {
  return (ptRecv = v);
}
export function $set_batHp(v) {
  return (batHp = v);
}
