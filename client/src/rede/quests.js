import './chefes.js'; // ordem de carga
import { T, $, esc, fmt, cheb } from '../core/util.js';
import { RELOGIO } from '../core/relogio.js';
import { calcStats, STATS } from '../regras/atributos.js';
import { saveAcct, CH } from '../servicos/conta.js';
import { cloudSave } from '../servicos/nuvem.js';
import { CLASSES } from '../dados/classes/base.js';
import { PULOS, QUESTS, CHEFES, PORTAO, Q_DIAS, questMescla } from '../dados/chefes.js';
import { GEM_TIERS, GEMS, matNome, gemaCorte } from '../dados/itens.js';
import { MAP, zoom, camY, camX, P, now, CORPSES, MONS, $set_MONS, $set_goal, goal } from '../core/estado.js';
import { sfx } from '../motor/audio.js';
import { ARMAS_V } from '../dados/trajes/base.js';
import { brilhoTex, sombra } from '../motor/desenho/carimbos.js';
import { objSrc, allObjNames, $set_objsVis, objsVis, chaoObj } from '../motor/desenho/objetos.js';
import { rnd, efeet, shake, part, flash } from '../motor/efeitos/particulas.js';
import { boom, eColumn } from '../motor/efeitos/pecas.js';
import { $set_buildCityMap, buildCityMap, CITIES, $set_getCity, getCity, registerCity } from '../jogo/mundo/cidades.js';
import { findPath } from '../jogo/mundo/mapas.js';
import { travelTo, refreshLook } from '../jogo/mundo/viagem.js';
import { $set_updPlayer, updPlayer } from '../jogo/heroi/movimento.js';
import { cosItem, cosmOf } from '../jogo/heroi/cosmeticos.js';
import { entrada } from '../jogo/mundo/entradas.js';
import { cv, flames, label, $set_drawWalkTrail, drawWalkTrail } from '../motor/desenho/quadro.js';
import { uiCloseAll, openWin, banner, WINSTACK, log, uiPlaying } from '../interface/base.js';
import { alertWin } from '../interface/entrada/personagens.js';
import { durTxt } from '../servicos/progresso-offline.js';
import { wardOf } from '../interface/janelas/guarda-roupa.js';
import { NPC_FN } from '../interface/janelas/npc.js';
import { isAdm, admMsg } from '../adm/base.js';
import { objNome, openCityEd, CE } from '../adm/editores/cidade.js';
import { olSend, OL } from './online.js';
import { PT, ptSai, mmss, ptMsg, tc, SALA, $set_ptRecv, ptRecv } from './partidas.js';
import { portao, chefeAcorda, QMAPA } from './chefes.js';
/* =====================================================================
   SANTUÁRIO DAS QUESTS (v58) — mapa, portais, janelas e avisos.
   As regras de cada quest estão em js/data/chefes.js (QUESTS) e quem
   decide tudo é o servidor (src/quest.js).
   O mapa é uma cidade comum: o ADM edita com o editor de cidade. Os 10
   portais ficam em def.qp e mudam de lugar na aba Portais.
   ===================================================================== */
const QS_LS = 'aldor-adm-quests',
  QS = { e: null, t: 0, sel: '' };
const questEd = () => {
  try {
    return JSON.parse(localStorage.getItem(QS_LS)) || {};
  } catch (e) {
    return {};
  }
};
const QUESTS0 = JSON.parse(JSON.stringify(QUESTS));
function questAplica() {
  const ed = questEd();
  for (const id in QUESTS0) QUESTS[id] = JSON.parse(JSON.stringify(QUESTS0[id]));
  const N = {};
  for (const id in QUESTS0) N[id] = questMescla(id, ed);
  for (const id in N) {
    QUESTS[id] = N[id];
    QMAPA[id] = N[id].deco || null;
  }
}
questAplica();
/* enfeites de cada quest, iguais dos dois lados */
const Q_DECO = {
  q1: ['x:arvore_morta', 'x:cogumelo_gigante', 'x:muro_ruina', 'cherry0'],
  q2: ['x:obelisco', 'x:sarcofago', 'x:coluna_quebrada', 'x:estatua_grifo_a'],
  q3: ['x:ancora', 'x:canhao', 'x:barris_pilha', 'x:rede_pesca'],
  q4: ['x:relogio_sol', 'x:coluna_salao', 'x:armadura', 'x:sino'],
  q5: ['x:estatua_urso', 'x:boneco_neve', 'x:cristal_azul', 'x:lapide'],
  q6: ['x:braseiro_alto', 'x:ossada_grande', 'x:estatua_dragao_p', 'x:gargula'],
  q7: ['x:ovos_aranha', 'x:jaula', 'x:gaiola_alma', 'x:altar_sombrio'],
  q8: ['x:estandarte', 'x:coluna_salao', 'x:estatua_anjo_p', 'x:lanterna_azul'],
  q9: ['x:espelho_magico', 'x:cristal_roxo', 'x:cristal_gigante', 'x:coluna_arcana'],
  q10: ['x:estatua_cavaleiro_n', 'x:estandarte', 'x:estatua_anjo_a', 'x:coluna_salao'],
};
const Q_PTS = [
  [7, 14],
  [30, 14],
  [6, 27],
  [31, 27],
  [8, 38],
  [29, 38],
  [8, 49],
  [29, 49],
  [8, 58],
  [29, 58],
  [8, 69],
  [29, 69],
];
function questMapaPoe(M, s, x, y, sc) {
  const S = objSrc(s);
  if (!S) return;
  const k = sc || 1,
    o = { s, x: x * T + 16 - S.r[2] / 2, y: (y + 1) * T - 2 - S.r[3], by: (y + 1) * T };
  if (k !== 1) o.sc = k;
  o.qd = 1;
  M.objs.push(o);
}
function questDecora(M, id) {
  const D = QMAPA[id];
  if (D) {
    for (const [s, x, y, sc] of D) questMapaPoe(M, s, x, y, sc);
    return;
  }
  const L = Q_DECO[id] || [];
  if (L.length)
    Q_PTS.forEach(([x, y], i) => {
      if (!M.blk[y * M.W + x]) questMapaPoe(M, L[(i >> 1) % L.length], x, y);
    });
}
/* os dez portais da v177: duas filas por dentro das antigas e dois no tapete do meio */
const QP_NOVOS = [
  { q: 'q11', x: 15, y: 14 },
  { q: 'q12', x: 15, y: 21 },
  { q: 'q13', x: 15, y: 28 },
  { q: 'q14', x: 15, y: 35 },
  { q: 'q15', x: 35, y: 14 },
  { q: 'q16', x: 35, y: 21 },
  { q: 'q17', x: 35, y: 28 },
  { q: 'q18', x: 35, y: 35 },
  { q: 'q19', x: 25, y: 20 },
  { q: 'q20', x: 25, y: 12 },
];
/* ---------- o mapa do Santuário ---------- */
(() => {
  const W = 50,
    H = 52,
    P0 = Array.from({ length: H }, () => Array(W).fill('k')),
    bl = P0.map(r => r.map(() => 1)),
    objs = [],
    cx = 25,
    el = (x, y, a, b) => ((x - cx) / a) ** 2 + ((y - 25) / b) ** 2;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const e = el(x, y, 23, 24);
      if (e < 1.08) P0[y][x] = 'j';
      if (e < 1) {
        P0[y][x] = e > 0.93 ? 'r' : 's';
        bl[y][x] = 0;
      }
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (!bl[y][x]) {
        if (x >= 23 && x <= 27 && y > 8 && y < 46) P0[y][x] = 'w';
        else if (el(x, y, 6, 6) < 1) P0[y][x] = 't';
        for (const r of [8, 15, 22, 29, 36])
          if (Math.abs(y - r - 1) <= 1 && x > 6 && x < 44 && P0[y][x] === 's') P0[y][x] = 'n';
      }
  const poe = (s, x, y, b = 1) => {
    const q = { s, qx: x, qy: y };
    objs.push(q);
    if (b) bl[y][x] = 1;
  };
  poe('x:estatua_anjo_n', 25, 5, 0);
  for (const x of [23, 24, 25, 26, 27]) bl[5][x] = bl[4][x] = 1;
  poe('x:ch_circulo_arcano', 25, 28, 0);
  for (const y of [11, 18, 32, 39]) for (const x of [21, 29]) poe('x:coluna_salao', x, y);
  for (const [x, y] of [
    [21, 14],
    [29, 14],
    [21, 36],
    [29, 36],
    [19, 25],
    [31, 25],
  ])
    poe('x:braseiro_alto', x, y);
  for (const [s, x, y] of [
    ['x:estatua_mago_a', 16, 6],
    ['x:estatua_cavaleiro_a', 34, 6],
    ['cherry0', 13, 43],
    ['cherry0', 37, 43],
    ['x:vaso_rosas', 21, 44],
    ['x:vaso_rosas', 29, 44],
    ['x:lanterna_dourada', 22, 47],
    ['x:lanterna_dourada', 28, 47],
    ['x:cristal_azul', 17, 45],
    ['x:cristal_roxo', 33, 45],
    ['x:pedra_runica', 18, 41],
    ['x:pedra_runica', 32, 41],
  ])
    poe(s, x, y);
  const qp = Object.keys(QUESTS0)
    .slice(0, 10)
    .map((q, i) => ({ q, x: i < 5 ? 9 : 41, y: 11 + (i % 5) * 7 }));
  qp[0].x = qp[5].x = 11;
  qp[0].y = qp[5].y = 11;
  qp[4].x = 12;
  qp[9].x = 38;
  qp.push(...QP_NOVOS);
  const luz = (x, y, c, r = 200) => ({ x: x * T + 16, y: y * T, r, c, f: 1 });
  registerCity({
    id: 'santuario',
    nome: 'Santuário das Quests',
    sub: 'Vinte portais, vinte lendas',
    nivel: 30,
    icone: 'portal',
    musica: 'cripta',
    clima: 'limpo',
    amb: [18, 14, 46],
    desc: 'Uma ilha com 20 portais. Cada um leva a uma quest diferente, com desafios e um chefe no final.',
    portais: [{ x: 25, y: 47, n: 'Portal das Cidades' }],
    inicio: [25, 44],
    passeio: [[20, 20, 30, 40]],
    cidadaos: 0,
    bichos: 0,
    fantoches: [],
    zonas: [{ n: 'Santuário das Quests', s: 'escolha um portal', i: 'portal', r: [0, 0, W, H] }],
    W,
    H,
    piso: P0.map(r => r.join('')),
    bloqueio: bl.map(r => r.join('')),
    objs,
    luzes: [
      luz(25, 7, [255, 230, 160], 320),
      ...[
        [21, 13],
        [29, 13],
        [21, 35],
        [29, 35],
        [19, 24],
        [31, 24],
      ].map(([x, y]) => luz(x, y, [255, 190, 110])),
    ],
    chamas: [],
    coleta: [],
    qp,
    npcs: [
      {
        id: 'iris',
        n: 'Íris',
        r: 'Guardiã do Santuário',
        x: 27,
        y: 42,
        dir: 0,
        fn: 'santuario',
        look: {
          cls: 'sacerdotisa',
          tone: 'olive',
          hair: 'long',
          hairC: '#e8e0ff',
          chestC: '#6a5ad8',
          legsC: '#3a2f6a',
          feetC: '#3a2f6a',
          accC: '#ffd166',
          hat: false,
        },
      },
    ],
  });
})();
/* os objetos do mapa só ganham posição quando as imagens já carregaram */
{
  const g0 = getCity;
  $set_getCity(function (id) {
    const d = g0(id);
    if (d && d.objs)
      for (const o of d.objs)
        if (o.qx != null) {
          const S = objSrc(o.s);
          if (!S) {
            o.s = 'x:lapide';
            o.x = o.y = -999;
            o.by = 0;
            delete o.qx;
            delete o.qy;
            continue;
          }
          o.x = o.qx * T + 16 - S.r[2] / 2;
          o.y = (o.qy + 1) * T - 2 - S.r[3];
          o.by = (o.qy + 1) * T;
          if (chaoObj(o.s)) o.by = 1;
          delete o.qx;
          delete o.qy;
        }
    if (d && id === 'santuario') {
      d.qp = d.qp || (CITIES.santuario || {}).qp;
      /* mapa editado antes da v177 só tem dez portais: os novos entram no lugar deles */
      const falta = QP_NOVOS.filter(n => !d.qp.some(p => p.q === n.q));
      if (falta.length) d.qp = [...d.qp, ...falta.map(n => ({ ...n }))];
      d.portais = d.portais && d.portais.length ? d.portais : [{ x: 25, y: 47, n: 'Portal das Cidades' }];
    }
    return d;
  });
}
{
  const b0 = buildCityMap;
  $set_buildCityMap(function (def) {
    const M = b0(def);
    if (def.qp) {
      M.qp = def.qp;
      for (const p of def.qp) {
        for (let d = -1; d <= 1; d++) M.blk[p.y * M.W + p.x + d] = 1;
      }
    }
    return M;
  });
}
NPC_FN.santuario = ['Quests do Santuário', () => openQuests()];
/* ---------- portal da quest ---------- */
const questFeita = id => !!(QS.e && QS.e.m && QS.e.m[id]),
  pesFeito = id => !!(QS.e && QS.e.p && QS.e.p[id]),
  questEspera = id => (QS.e && QS.e.s && QS.e.s[id] ? QS.e.s[id] + Q_DIAS - RELOGIO.agora() : 0);
function drawQPortal(c, p) {
  const Q = QUESTS[p.q],
    B = CHEFES[Q.chefe],
    [r, g, b] = B.cor,
    X = p.x * T + 16,
    Y = (p.y + 1) * T,
    ok = CH.lvl >= Q.nv,
    t = now / 1000 + p.x,
    C = a => `rgba(${r},${g},${b},${a})`;
  sombra(c, X, Y - 4, 52, 13);
  c.save();
  c.fillStyle = '#2a2436';
  c.beginPath();
  c.ellipse(X, Y - 6, 50, 14, 0, 0, 7);
  c.fill();
  c.fillStyle = '#473d58';
  c.beginPath();
  c.ellipse(X, Y - 10, 46, 12, 0, 0, 7);
  c.fill();
  c.strokeStyle = C(0.8);
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(X, Y - 10, 40, 10, 0, 0, 7);
  c.stroke();
  for (const s of [-1, 1]) {
    c.fillStyle = '#3a3248';
    c.fillRect(X + s * 36 - 7, Y - 92, 14, 82);
    c.fillStyle = '#5c5070';
    c.fillRect(X + s * 36 - 7, Y - 92, 4, 82);
    c.fillStyle = '#6c5f84';
    c.fillRect(X + s * 36 - 9, Y - 96, 18, 6);
    c.fillRect(X + s * 36 - 9, Y - 16, 18, 6);
    c.fillStyle = C(0.55 + 0.4 * Math.sin(t * 2 + s));
    for (let i = 0; i < 4; i++) c.fillRect(X + s * 36 - 1.5, Y - 82 + i * 17, 3, 9);
  }
  c.strokeStyle = '#4a4060';
  c.lineWidth = 13;
  c.beginPath();
  c.arc(X, Y - 92, 36, Math.PI, 0);
  c.stroke();
  c.strokeStyle = '#6c5f84';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(X, Y - 92, 41, Math.PI, 0);
  c.stroke();
  c.fillStyle = C(1);
  c.beginPath();
  c.moveTo(X, Y - 146);
  c.lineTo(X + 9, Y - 133);
  c.lineTo(X, Y - 120);
  c.lineTo(X - 9, Y - 133);
  c.fill();
  c.beginPath();
  c.rect(X - 29, Y - 92, 58, 80);
  c.arc(X, Y - 92, 29, Math.PI, 0);
  c.clip();
  const G = c.createRadialGradient(X, Y - 62, 4, X, Y - 62, 66);
  G.addColorStop(0, ok ? '#ffffff' : '#9a94a8');
  G.addColorStop(0.25, C(ok ? 0.95 : 0.45));
  G.addColorStop(1, C(0.16));
  c.fillStyle = '#0c0818';
  c.fillRect(X - 34, Y - 130, 68, 122);
  c.fillStyle = G;
  c.fillRect(X - 34, Y - 130, 68, 122);
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    c.strokeStyle = C(0.55);
    c.beginPath();
    for (let q = 0; q < 14; q++) {
      const R = q * 4.6,
        a = i * 1.047 + t * 1.3 + q * 0.24;
      c.lineTo(X + Math.cos(a) * R * 0.72, Y - 62 + Math.sin(a) * R);
    }
    c.stroke();
  }
  c.restore();
  if (ok && Math.random() < 0.12)
    part({
      x: X + rnd(-24, 24),
      y: Y - rnd(10, 90),
      vy: rnd(-34, -12),
      vx: rnd(-6, 6),
      life: 900,
      s0: rnd(2, 4),
      col: C(1),
    });
}
function questPlacas() {
  // placa de cada portal, só de perto
  if (!MAP || !MAP.qp || !P) return;
  for (const p of MAP.qp) {
    const d = Math.max(Math.abs(P.x - p.x), Math.abs(P.y - p.y));
    if (d > 9) continue;
    const Q = QUESTS[p.q],
      X = p.x * T + 16,
      Y = (p.y + 1) * T - 164,
      ok = CH.lvl >= Q.nv,
      f = questFeita(p.q),
      e = questEspera(p.q);
    label(Q.n, X, Y, '#ffe9b0', '900 12px Cinzel, serif');
    label('Nível ' + fmt(Q.nv), X, Y + 13, ok ? '#8affb0' : '#ff9a9a', '800 10px "Nunito Sans", sans-serif');
    if (d <= 5)
      label(
        f
          ? e > 0
            ? 'Vencida · prêmio menor em ' + durTxt(e)
            : 'Vencida · prêmio menor pronto'
          : 'Prêmio: ' + Q.premio.txt.split(' e ')[0],
        X,
        Y + 25,
        f ? '#cfe8ff' : '#ffd166',
        '700 9px "Nunito Sans", sans-serif',
      );
  }
}
{
  const o0 = objsVis;
  $set_objsVis(function (M, a, b, c, d, L) {
    o0(M, a, b, c, d, L);
    if (M.qp) for (const p of M.qp) L.push({ k: (p.y + 1) * T, qp: p });
  });
}
{
  const w0 = drawWalkTrail;
  $set_drawWalkTrail(function (c) {
    w0(c);
    questPlacas();
  });
}
/* clicar no portal ou encostar nele abre a janela */
cv.addEventListener(
  'pointerdown',
  e => {
    if (!MAP || !MAP.qp || !P || P.dead || !uiPlaying() || CE.on) return;
    const r = cv.getBoundingClientRect(),
      tx = Math.floor((camX + (e.clientX - r.left) / zoom) / T),
      ty = Math.floor((camY + (e.clientY - r.top) / zoom) / T),
      p = MAP.qp.find(q => Math.abs(tx - q.x) <= 1 && ty >= q.y - 3 && ty <= q.y);
    if (!p) return;
    e.stopImmediatePropagation();
    if (cheb(P, { x: p.x, y: p.y + 1 }) <= 2) return openQuest(p.q);
    P.follow = false;
    P.talk = { qp: p.q, x: p.x, y: p.y + 1 };
    $set_goal(null);
    P.path = findPath(P.x, P.y, (x, y) => cheb({ x, y }, P.talk) <= 1, 48000);
  },
  true,
);
{
  const u0 = updPlayer;
  $set_updPlayer(function () {
    if (P && P.talk && P.talk.qp && (!P.path || !P.path.length) && !P.moving) {
      const q = P.talk;
      P.talk = null;
      if (cheb(P, q) <= 1) openQuest(q.qp);
    }
    u0();
    if (P && MAP && MAP.qp && !CE.on && !PT) {
      const n = MAP.qp.find(q => P.x === q.x && P.y === q.y + 1);
      if (n && P.qpo !== n.q) {
        P.qpo = n.q;
        openQuest(n.q);
      } else if (!n) P.qpo = '';
    }
  });
}
/* ---------- janelas ---------- */
const questPede = () => {
  if (window.ONLINE && OL.on) olSend({ t: 'ql' });
};
/* o que se conta de cada portal */
const LORE = {
  q1: 'O jardineiro do rei plantou os mortos junto das rosas para economizar adubo. Elas gostaram. Hoje o jardim colhe sozinho quem passa pelo portão.',
  q2: 'Os sacerdotes selaram a rainha viva sob a areia e juraram silêncio. Nas noites sem vento ainda se ouve alguém raspando a pedra por baixo.',
  q3: 'O navio afundou com os porões trancados por fora. A tripulação levou cem anos para quebrar a porta, e agora procura quem girou a chave.',
  q4: 'O relojoeiro parou todos os ponteiros no minuto em que a filha morreu. Quem entra na torre não envelhece, mas também não consegue mais sair dela.',
  q5: 'A última fogueira da aldeia queimou até as cadeiras. Os moradores continuam lá, sentados no chão, esperando o degelo de olhos abertos.',
  q6: 'Os mineiros cavaram fundo atrás de ouro e acharam algo quente que respirava. Nenhum voltou. As picaretas seguem batendo lá embaixo.',
  q7: 'Cada casulo pendurado no teto tem um nome bordado. Alguns ainda se mexem quando ouvem o próprio nome. Não responda se ouvir o seu.',
  q8: 'A cidade subiu ao céu para fugir da guerra e esqueceu como descer. O que sobrou do povo reza para o trovão, e o trovão atende.',
  q9: 'Um mago cobriu as paredes de espelhos para nunca ficar sozinho. Um dos reflexos aprendeu a andar, e ninguém sabe qual dos dois saiu do salão.',
  q10: 'O primeiro rei trocou o nome de todos os súditos por uma coroa que não apodrece. Ele continua no trono, contando quem ainda falta.',
  q11: 'A maré entrou pela porta da frente e ninguém gritou, porque gritar era proibido. O bibliotecário continua devolvendo cada livro ao lugar, mesmo os que já viraram lama.',
  q12: 'O circo chegou numa noite sem lua e nunca foi embora. A plateia ainda bate palma. Quem olha por baixo da arquibancada vê os fios saindo das mãos deles.',
  q13: 'Construíram uma máquina para cavar sozinha. Ela cavou. Quando acabou o carvão, começou a escolher outra coisa para queimar.',
  q14: 'Os mergulhadores seguiam as luzes para achar pérolas. As luzes aprenderam a seguir os mergulhadores.',
  q15: 'A colina tinha costelas. Os coveiros acharam graça e plantaram as cruzes assim mesmo. Na primeira geada, a colina virou de lado para dormir melhor.',
  q16: 'Um lenhador cortou a árvore mais velha e ela caiu para cima. A mata inteira foi atrás. As raízes ainda procuram o chão.',
  q17: 'O vidraceiro prometeu uma cidade em que ninguém tivesse segredos. Hoje se vê tudo através das paredes, menos os moradores.',
  q18: 'O trem das onze levou os soldados para a guerra e não parou quando ela acabou. O maquinista cobra a passagem de volta, e ninguém tem o valor.',
  q19: 'Quando a lua rachou, o mar esqueceu para onde ir. Ela ficou lá em cima catando os pedaços e chamando cada onda pelo nome.',
  q20: 'Os mapas antigos terminavam num espaço em branco. O cartógrafo jurou que ali não havia nada. Para não passar por mentiroso, começou a apagar o que encontrou.',
};
function openQuests() {
  questPede();
  openWin(
    'Quests do Santuário',
    `<p class="say">“Dez portais, dez lugares onde algo deu muito errado. Ninguém vai cronometrar você, e ninguém vai ter pena.”</p><p>Entre sozinho ou com até 4 amigos. Não há limite de tempo, de vidas nem de poções, mas quem cai <b>recomeça do início</b> e o chefe volta inteiro. Não existe modo automático aqui.</p><div class="qsl">${Object.values(
      QUESTS,
    )
      .map(Q => {
        const B = CHEFES[Q.chefe],
          f = questFeita(Q.id);
        return `<button class="qs-i${CH.lvl >= Q.nv ? '' : ' lk'}" data-q="${Q.id}" style="--c:rgb(${B.cor})"><i class="gig-p mini" style="background-image:url('${B.art}')"></i><span><b>${esc(Q.n)}</b><small>nível ${fmt(Q.nv)}${f ? ' · vencida' : ''}</small></span></button>`;
      })
      .join(
        '',
      )}</div>${isAdm() ? '<div class="acts"><button class="sbtn" id="qAdm">Editar quests (ADM)</button></div>' : ''}`,
    {
      wide: 1,
      id: 'quests',
      after: b => {
        b.querySelectorAll('[data-q]').forEach(x => (x.onclick = () => openQuest(x.dataset.q)));
        const a = b.querySelector('#qAdm');
        if (a) a.onclick = () => openQuestAdm();
      },
    },
  );
}
function openQuest(id) {
  const Q = QUESTS[id];
  if (!Q) return;
  const B = CHEFES[Q.chefe];
  QS.sel = id;
  questPede();
  const ok = CH.lvl >= Q.nv || isAdm(),
    f = questFeita(id),
    e = questEspera(id),
    minha = SALA.L.find(r => r.mem.some(p => p.id === OL.me)),
    sala = minha && minha.k === 'quest' && minha.q === id ? minha : null,
    abertas = SALA.L.filter(r => r.k === 'quest' && r.q === id && r !== sala),
    pes = QS.pes && (f || isAdm()) ? 1 : 0,
    ET = {
      onda: 'Monstros fortes',
      alvos: 'Alvos para destruir',
      placas: 'Placas na ordem certa',
      fogo: 'Braseiros no frio',
      sobrevive: 'Sobreviver aos golpes',
      reflexo: 'Achar o verdadeiro',
      paginas: 'Juntar as páginas certas',
      palco: 'Ficar na luz do picadeiro',
      segue: 'Andar com a luz no escuro',
      alavancas: 'Puxar as alavancas',
      vagoes: 'Avançar pelos vagões',
    };
  const lider = sala && sala.mem[0].id === OL.me;
  let h = `<div class="qs-h" style="--c:rgb(${B.cor})"><i class="gig-p" style="background-image:url('${B.art}')"></i><div><h3>${esc(Q.n)}</h3><p class="mut">${esc(Q.sub)}</p>${LORE[id] ? `<p class="qs-lore">${LORE[id]}</p>` : ''}<p><b class="${ok ? 'up' : 'down'}">Nível ${fmt(Q.nv)}</b> · chefe: <b>${esc(B.n)}</b></p><p>${Q.etapas.map((q, i) => `<span class="chip">${i + 1}ª sala: ${ET[q.t]}</span>`).join('')}<span class="chip">Chefe em 3 fases</span></p></div></div>
    <div class="sl-m"><div class="sl-c"><b>Prêmio principal</b><small>${esc(Q.premio.txt.replace(/ e (?=[^,]*$)/, ', '))} e ouro</small><span class="${f ? 'mut' : 'up'}">${f ? 'Já recebido' : 'Uma vez por personagem'}</span></div><div class="sl-c"><b>Prêmio menor</b><small>Ouro, materiais, gemas e 5% de chance de uma Gema Mítica</small><span class="${e > 0 ? 'mut' : 'up'}">${e > 0 ? 'Volta em ' + durTxt(e) : 'Disponível (a cada 3 dias)'}</span></div></div>`;
  if (f || isAdm())
    h += `<button class="nop" data-a="pes" role="switch" aria-checked="${!!pes}"><span><b>Pesadelo</b><small>O mesmo portal, com tudo muito mais forte. ${pesFeito(id) ? 'Você já tem o visual deste chefe: daqui em diante rende ouro.' : `Na primeira vitória você ganha ${esc(cosItem('pes_' + id).n)} e as gemas do prêmio principal de novo.`}</small></span><i></i></button>`;
  if (!window.ONLINE || !OL.on)
    h += '<p class="mut">As quests são decididas pelo servidor. Entre com a sua conta no jogo online para jogar.</p>';
  else if (sala)
    h += `<h4>Seu grupo</h4><div class="sl-g">${sala.mem.map(p => `<span class="sl-p"><b>${esc(p.name)}</b><small>${(CLASSES[p.cls] || {}).nome || ''} · nv ${fmt(p.lvl || 1)}${p.lvl < Q.nv ? ' · só prêmio menor' : ''}</small></span>`).join('')}${'<span class="sl-p vaz">Vaga aberta</span>'.repeat(5 - sala.mem.length)}</div><div class="acts">${lider ? `<button class="gbtn big" data-a="go">Entrar com ${sala.mem.length}</button>` : '<p>O líder abre o portal.</p>'}<button class="sbtn" data-a="sai">Sair do grupo</button></div>`;
  else
    h += `${abertas.length ? '<h4>Grupos esperando</h4>' + abertas.map(r => `<div class="row"><div><b>${esc(r.mem[0].name)}</b><small>${r.mem.length}/5</small></div><button class="gbtn" data-j="${r.id}">Entrar no grupo</button></div>`).join('') : ''}<div class="acts"><button class="gbtn big" data-a="solo" ${ok ? '' : 'disabled'}>Entrar sozinho</button><button class="gbtn" data-a="cria" ${ok ? '' : 'disabled'}>Montar um grupo</button></div>${ok ? '' : `<p class="mut">Você ainda não tem o nível, mas pode entrar no grupo de um amigo que tenha. Nesse caso você leva o prêmio menor.</p>`}`;
  if (isAdm())
    h += `<div class="sl-adm"><b>ADM</b><div class="acts"><button class="sbtn" data-a="tst">Testar sozinho (sem prêmio)</button><button class="sbtn" data-a="ed">Editar esta quest</button></div></div>`;
  openWin(Q.n, h, {
    id: 'quest1',
    after: b => {
      b.querySelectorAll('[data-j]').forEach(x => (x.onclick = () => olSend({ t: 'xj', id: x.dataset.j })));
      b.querySelectorAll('[data-a]').forEach(
        x =>
          (x.onclick = () =>
            ({
              solo: () => olSend({ t: 'qe', q: id, pes }),
              tst: () => olSend({ t: 'qe', q: id, tst: 1 }),
              cria: () => olSend({ t: 'xc', k: 'quest', q: id, pes }),
              pes: () => {
                QS.pes = QS.pes ? 0 : 1;
                openQuest(id);
              },
              go: () => olSend({ t: 'xg' }),
              sai: () => olSend({ t: 'xq' }),
              ed: () => openQuestAdm(id),
            })[x.dataset.a]()),
      );
    },
  });
}
{
  const r0 = ptRecv;
  $set_ptRecv(function (m) {
    if (m.t === 'ql') {
      QS.e = m.e;
      if (!$('win').hidden && WINSTACK[0] === 'quest1' && QS.sel) {
        const s = JSON.stringify(m.e);
        if (s !== QS.k) {
          QS.k = s;
          openQuest(QS.sel);
        }
      }
      return true;
    }
    if (m.t === 'xn' && m.k === 'quest') {
      log(`${m.from} está montando um grupo para ${QUESTS[m.q].n}. Entre pelo portal no Santuário.`, 'p');
      sfx('bell', 0.5);
      return true;
    }
    const r = r0(m);
    if (m.t === 'xs' && !$('win').hidden && WINSTACK[0] === 'quest1' && QS.sel) {
      const s = JSON.stringify(SALA.L);
      if (s !== QS.sl) {
        QS.sl = s;
        openQuest(QS.sel);
      }
    }
    return r;
  });
}
/* ---------- dentro da quest ---------- */
function questPainel() {
  return `<div class="pt-t"><b>${PT.et >= 2 ? `Fase ${PT.ph || 1}/${PT.B.fases}` : `${(PT.et || 0) + 1}ª sala`}</b>${PT.tent ? `<span>${PT.tent + 1}ª tentativa</span>` : ''}</div>${PT.ob ? `<p class="qob">${esc(PT.ob)}</p>` : ''}<div class="pt-l">${[...PT.P.values()].map(p => `<div class="${p.rv >= 0 ? 'off' : ''}"><span>${esc(p.name)}${p.lev ? ` · levantando ${p.lev}%` : ''}</span><i><b style="width:${p.hp}%;background:${p.hp > 50 ? '#5bd06a' : p.hp > 25 ? '#f2c94c' : '#ef4444'}"></b></i></div>`).join('')}</div>`;
}
function questAviso(m, eu, r) {
  switch (m.k) {
    case 'sala':
      PT.q = {};
      ptMsg(
        {
          onda: 'Os monstros chegaram!',
          alvos: 'Destrua os alvos!',
          placas: 'Decore a ordem das placas!',
          fogo: 'O frio tira a sua vida: acenda os braseiros!',
          sobrevive: 'Sobreviva!',
          reflexo: 'Só um é de verdade: bata no que BRILHA!',
          paginas: 'Olhe o símbolo pedido e pegue só essa página!',
          palco: 'Fique dentro da luz do picadeiro!',
          segue: 'O escuro machuca: ande junto com a luz!',
          alavancas: 'Fique ao lado de cada alavanca até ela descer!',
          vagoes: 'Limpe um vagão de cada vez!',
        }[m.tipo] || '',
        1,
      );
      sfx('bell');
      return 1;
    case 'porta':
      PT.et = m.n;
      portao(MAP, m.n);
      PT.q = {};
      ptMsg('O portão abriu!', 1);
      sfx('tadaa');
      flash('#ffe08a', 0.25);
      {
        const [X, Y] = tc(18.5, PORTAO[m.n - 1] || 33);
        for (let i = -1; i <= 1; i++) boom(X + i * 34, Y - 20, PT.B.el, PT.B.gl, 'pedra', 1.6);
      }
      return 1;
    case 'acorda':
      chefeAcorda();
      return 1;
    case 'recomeca': {
      PT.et = 0;
      PT.tent = m.n;
      PT.q = {};
      PT.ev = [];
      PT.cura = null;
      PT.esc = 0;
      PT.tonto = 0;
      PT.apres = 0;
      portao(MAP, 0);
      $set_MONS(MONS.filter(z => z !== PT.boss));
      PT.boss.hp = 1;
      PT.dorme = 1;
      for (const q of PT.P.values()) q.rv = -1;
      for (const e of OL.rp.values()) {
        e.deadT = 0;
        e.hp = 100;
      }
      const a = m.at[OL.me];
      if (a && P) {
        P.dead = false;
        P.deadT = 0;
        P.x = P.fx = a[0];
        P.y = P.fy = a[1];
        P.moving = false;
        P.path = null;
        P.tgt = null;
        P.hp = STATS.mhp;
        P.mp = STATS.mmp;
        OL.last = '';
        entrada(P, CH.look.en);
      }
      banner('Do começo', `${m.n + 1}ª tentativa · o chefe recuperou a vida toda`);
      sfx('evil');
      return 1;
    }
    case 'placas':
      PT.q = { t: 'placas', L: m.L, ord: m.ord, t0: now, ok: [] };
      ptMsg('Olhe a ordem!', 0);
      return 1;
    case 'placa':
      if (PT.q && PT.q.L) {
        const [X, Y] = tc(...PT.q.L[m.i]);
        if (m.ok) {
          PT.q.ok.push(m.i);
          eColumn(X, Y, 34, 170, 'luz', { life: 600 });
          sfx('click');
        } else {
          boom(X, Y - 10, PT.B.el, PT.B.gl, 'fogo', 1.8);
          ptMsg('Placa errada: a ordem mudou!', 1);
          shake(9);
          sfx('evil', 0.6);
        }
      }
      return 1;
    case 'braseiros':
      PT.q = { t: 'fogo', L: m.L, s: m.s || 6 };
      return 1;
    /* salas novas (v177): o servidor manda a foto inteira do que está no chão quando muda */
    case 'desafio': {
      const v = PT.q && PT.q.t === m.d ? PT.q : null;
      PT.q = { ...m, t: m.d, t0: v ? v.t0 : now, m0: now, de: v && v.c ? v.c : null };
      if (m.d === 'palco' && v) {
        ptMsg('A luz mudou de lugar: corra!', 0);
        sfx('bell', 0.6);
      }
      if (m.d === 'vagoes' && v) {
        ptMsg('Vagão livre: siga para o próximo!', 0);
        sfx('quest', 0.6);
      }
      return 1;
    }
    case 'luz':
      if (PT.q && PT.q.t === 'segue') Object.assign(PT.q, { de: luzOnde(PT.q), c: m.c, m0: now, ms: m.ms });
      return 1;
    case 'folha': {
      const [X, Y] = tc(...m.at);
      if (m.ok) {
        eColumn(X, Y, 34, 170, 'luz', { life: 600 });
        sfx('click');
      } else {
        boom(X, Y - 10, PT.B.el, PT.B.gl, 'fogo', 1.4);
        ptMsg('Página errada!', 0, '#ff9a9a');
        shake(6);
        sfx('evil', 0.5);
      }
      return 1;
    }
    case 'chocou': {
      const [X, Y] = tc(...m.at);
      boom(X, Y - 14, PT.B.el, PT.B.gl, 'pedra', 1.7);
      ptMsg('Um ovo chocou!');
      return 1;
    }
    case 'falso':
      ptMsg('Era falso!', 0, '#ff9a9a');
      shake(7);
      return 1;
  }
  return 0;
}
/* os seis símbolos das páginas: cor e desenho bem diferentes, para quem não separa bem as cores também achar */
const SIMB = [
    ['#e0503a', 'sol'],
    ['#3a8ae0', 'gota'],
    ['#3aa85a', 'folha'],
    ['#d8a030', 'coroa'],
    ['#9a5ae0', 'lua'],
    ['#303848', 'olho'],
  ],
  SIMB_N = ['do Sol', 'da Gota', 'da Folha', 'da Coroa', 'da Lua', 'do Olho'];
function simbolo(c, i, X, Y, r) {
  const [cor, k] = SIMB[i];
  c.save();
  c.translate(X, Y);
  c.scale(r / 10, r / 10);
  c.fillStyle = c.strokeStyle = cor;
  c.lineWidth = 2;
  c.beginPath();
  if (k === 'sol') {
    for (let q = 0; q < 16; q++) {
      const a = q * 0.3927,
        z = q % 2 ? 6 : 10;
      c.lineTo(Math.cos(a) * z, Math.sin(a) * z);
    }
  } else if (k === 'gota') {
    c.moveTo(0, -10);
    c.bezierCurveTo(4, -3, 7, 1, 7, 4);
    c.arc(0, 4, 7, 0, Math.PI);
    c.bezierCurveTo(-7, 1, -4, -3, 0, -10);
  } else if (k === 'folha') {
    c.moveTo(-8, 8);
    c.quadraticCurveTo(-9, -8, 9, -9);
    c.quadraticCurveTo(9, 7, -8, 8);
  } else if (k === 'coroa') {
    for (const [x, y] of [
      [-9, 7],
      [-10, -6],
      [-4, 0],
      [0, -9],
      [4, 0],
      [10, -6],
      [9, 7],
    ])
      c.lineTo(x, y);
  } else if (k === 'lua') {
    c.arc(0, 0, 9, 0.7, 5.6);
    c.arc(4, 0, 6.4, 5.2, 1.1, true);
  } else {
    c.ellipse(0, 0, 10, 6, 0, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(0, 0, 3.4, 0, 7);
  }
  c.closePath();
  c.fill();
  c.restore();
}
function folhaDes(c, X, Y, i, e) {
  c.save();
  c.translate(X, Y);
  c.scale(e, e);
  c.fillStyle = 'rgba(0,0,0,.35)';
  c.beginPath();
  c.ellipse(0, 12, 20, 7, 0, 0, 7);
  c.fill();
  c.rotate(-0.08);
  c.fillStyle = '#f4ead0';
  c.fillRect(-17, -36, 34, 44);
  c.strokeStyle = '#8a6a3a';
  c.lineWidth = 2;
  c.strokeRect(-17, -36, 34, 44);
  c.restore();
  simbolo(c, i, X, Y - 14 * e, 11 * e);
}
const DESAFIO = {
  paginas(c, tc, q, pul) {
    q.L.forEach(([x, y, i], n) => {
      const [X, Y] = tc(x, y);
      folhaDes(c, X, Y + Math.sin(now / 400 + n) * 3, i, 1);
    });
    /* o pedido fica em cima do herói: dá para ver também no celular */
    if (P && !P.dead) {
      const [X, Y] = efeet(P);
      c.save();
      c.globalAlpha = 0.95;
      c.fillStyle = 'rgba(16,12,26,.85)';
      c.beginPath();
      c.arc(X, Y - 104, 23 + pul, 0, 7);
      c.fill();
      c.strokeStyle = '#ffd98a';
      c.lineWidth = 2.5;
      c.stroke();
      c.fillStyle = '#f4ead0';
      c.beginPath();
      c.arc(X, Y - 104, 17, 0, 7);
      c.fill();
      simbolo(c, q.quer, X, Y - 104, 11);
      c.restore();
      label('Página ' + SIMB_N[q.quer], X, Y - 134, '#ffe9b0', '900 13px "Nunito Sans", sans-serif');
    }
  },
  palco(c, tc, q, pul) {
    const [X, Y] = tc(...q.c),
      r = (q.r + 0.35) * T,
      falta = Math.max(0, q.prox - (now - q.m0));
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = `rgba(255,220,140,${0.2 + 0.05 * pul})`;
    c.beginPath();
    c.ellipse(X, Y, r, r * 0.8, 0, 0, 7);
    c.fill();
    const g = c.createLinearGradient(0, Y - 420, 0, Y);
    g.addColorStop(0, 'rgba(255,230,170,0)');
    g.addColorStop(1, 'rgba(255,230,170,.2)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(X - 16, Y - 420);
    c.lineTo(X + 16, Y - 420);
    c.lineTo(X + r, Y);
    c.lineTo(X - r, Y);
    c.fill();
    c.restore();
    /* o contorno some um pouco antes de a luz trocar de lugar */
    c.strokeStyle = falta < 2000 && Math.sin(now / 70) > 0 ? '#ff7a5a' : '#ffe28a';
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(X, Y, r, r * 0.8, 0, 0, 7);
    c.stroke();
  },
  segue(c, tc, q, pul) {
    const [X, Y] = tc(...luzOnde(q)),
      r = (q.r + 0.35) * T;
    c.save();
    /* tudo escuro, menos o círculo */
    c.fillStyle = 'rgba(2,4,20,.66)';
    c.beginPath();
    c.rect(X - 60 * T, Y - 60 * T, 120 * T, 120 * T);
    c.ellipse(X, Y, r, r * 0.8, 0, 0, 6.2832, true);
    c.fill('evenodd');
    c.globalCompositeOperation = 'lighter';
    c.drawImage(brilhoTex(150, 230, 255), X - r * 1.5, Y - r * 1.3, r * 3, r * 2.6);
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = `rgba(190,240,255,${0.7 + 0.3 * pul})`;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(X, Y, r, r * 0.8, 0, 0, 7);
    c.stroke();
    c.restore();
  },
  alavancas(c, tc, q) {
    for (const [x, y, n] of q.L) {
      const [X, Y] = tc(x, y),
        k = Math.min(1, n / q.s),
        ok = k >= 1,
        r = 1.85 * T;
      c.strokeStyle = ok ? 'rgba(120,255,160,.8)' : 'rgba(255,255,255,.55)';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(X, Y, r, r * 0.8, 0, 0, 7);
      c.stroke();
      if (k > 0 && !ok) {
        c.strokeStyle = '#ffd166';
        c.lineWidth = 6;
        c.beginPath();
        c.ellipse(X, Y, r, r * 0.8, 0, -1.57, -1.57 + 6.283 * k);
        c.stroke();
      }
      c.fillStyle = 'rgba(0,0,0,.4)';
      c.beginPath();
      c.ellipse(X, Y + 7, 24, 9, 0, 0, 7);
      c.fill();
      c.fillStyle = '#4a4a54';
      c.fillRect(X - 17, Y - 10, 34, 17);
      c.fillStyle = '#7a7e88';
      c.fillRect(X - 17, Y - 14, 34, 6);
      const a = -0.8 + 1.6 * k;
      c.strokeStyle = '#c8ccd4';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(X, Y - 11);
      c.lineTo(X + Math.sin(a) * 40, Y - 11 - Math.cos(a) * 40);
      c.stroke();
      c.fillStyle = ok ? '#5ad87a' : '#e0503a';
      c.beginPath();
      c.arc(X + Math.sin(a) * 40, Y - 11 - Math.cos(a) * 40, 8, 0, 7);
      c.fill();
    }
  },
  vagoes(c, tc, q, pul) {
    const y0 = (P && P.y > 52 ? 55 : 35) * T,
      [a, b] = q.v;
    c.strokeStyle = `rgba(140,255,190,${0.4 + 0.35 * pul})`;
    c.lineWidth = 4;
    c.strokeRect(a * T, y0 + 2.6 * T, (b - a + 1) * T, 11.6 * T);
  },
};
/* onde a luz está agora, no meio do passo */
function luzOnde(q) {
  const k = q.de && q.ms ? Math.min(1, (now - q.m0) / q.ms) : 1;
  return q.de ? [q.de[0] + (q.c[0] - q.de[0]) * k, q.de[1] + (q.c[1] - q.de[1]) * k] : q.c;
}
/* voltou da queda de conexão no meio da sala: o que estava no chão já está lá */
function questSala(s) {
  if (s.k === 'desafio') return void questAviso(s);
  PT.q =
    s.k === 'placas'
      ? {
          t: 'placas',
          L: s.L,
          ord: s.ord,
          t0: now - 700 - s.ord.length * 620 * (s.ok.length ? 1 : 0),
          ok: s.ok.slice(),
        }
      : { t: 'fogo', L: s.L, s: s.s };
}
function questChao(c, tc, borda, pul) {
  if (PULOS[PT.m.ch]) saltosChao(c, tc);
  /* espelhos: o verdadeiro tem luz dourada no chão. Contorno escuro por fora para aparecer também no mármore branco */
  for (const s of PT.sv.values())
    if (s.e && s.tp === 'vero') {
      const [X, Y] = efeet(s.e);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.drawImage(brilhoTex(255, 190, 60), X - 90, Y - 78, 180, 144);
      c.globalCompositeOperation = 'source-over';
      for (const [w, cor] of [
        [8, 'rgba(60,30,0,.75)'],
        [4, '#ffcf4a'],
      ]) {
        c.lineWidth = w;
        c.strokeStyle = cor;
        c.beginPath();
        c.ellipse(X, Y, 26 + 5 * pul, 17 + 3 * pul, 0, 0, 7);
        c.stroke();
      }
      c.restore();
    }
  const q = PT.q;
  if (!q || !q.t) return;
  if (DESAFIO[q.t]) return DESAFIO[q.t](c, tc, q, pul);
  if (q.t === 'placas') {
    const t = now - q.t0 - 700,
      k = Math.floor(t / 620),
      vendo = t < q.ord.length * 620;
    q.L.forEach(([x, y], i) => {
      const [X, Y] = tc(x, y),
        ac = vendo ? t >= 0 && q.ord[k] === i && t % 620 < 480 : q.ok.includes(i);
      c.fillStyle = 'rgba(16,12,26,.75)';
      c.beginPath();
      c.ellipse(X, Y, 34, 26, 0, 0, 7);
      c.fill();
      c.lineWidth = 4;
      c.strokeStyle = ac ? '#fff3b0' : borda(0.6);
      c.stroke();
      c.fillStyle = ac ? 'rgba(255,240,150,.95)' : borda(0.25);
      c.beginPath();
      c.ellipse(X, Y, 24, 18, 0, 0, 7);
      c.fill();
      if (ac) {
        c.globalCompositeOperation = 'lighter';
        c.drawImage(brilhoTex(255, 230, 130), X - 60, Y - 70, 120, 120);
        c.globalCompositeOperation = 'source-over';
      }
      if (vendo && ac) label(String(k + 1), X, Y - 30, '#fff3b0', '900 22px "Nunito Sans", sans-serif');
    });
  }
  if (q.t === 'fogo')
    for (const [x, y, n] of q.L) {
      const [X, Y] = tc(x, y),
        k = Math.min(1, n / q.s);
      c.strokeStyle = k >= 1 ? '#ffb03a' : 'rgba(255,255,255,.55)';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(X, Y, (k >= 1 ? 3 : 1.9) * T, (k >= 1 ? 3 : 1.9) * T * 0.8, 0, 0, 7);
      c.stroke();
      if (k > 0 && k < 1) {
        c.strokeStyle = '#ffd166';
        c.lineWidth = 6;
        c.beginPath();
        c.ellipse(X, Y, 1.9 * T, 1.9 * T * 0.8, 0, -1.57, -1.57 + 6.283 * k);
        c.stroke();
      }
      const S = objSrc('x:braseiro_alto');
      if (S) c.drawImage(S.im, ...S.r, X - S.r[2] / 2, Y - S.r[3] + 6, S.r[2], S.r[3]);
      if (k >= 1) {
        const F = flames('fire')[Math.floor(now / 110) % 4];
        c.drawImage(F, X - 22, Y - 84, 44, 66);
        c.globalCompositeOperation = 'lighter';
        c.drawImage(brilhoTex(255, 170, 80), X - 110, Y - 100, 220, 200);
        c.globalCompositeOperation = 'source-over';
      }
    }
}
/* Lua Partida: pisou na ponta do salto, cai na outra. Só vale de novo depois de sair de cima */
setInterval(() => {
  if (!PT || PT.k !== 'quest' || !P || P.dead) return;
  const L = PULOS[PT.m.ch];
  if (!L) return;
  let para = null;
  for (const [a, b, c, d] of L) {
    if (P.x === a && P.y === b) para = [c, d];
    if (P.x === c && P.y === d) para = [a, b];
  }
  if (!para) return void (PT.pulou = 0);
  if (PT.pulou) return;
  PT.pulou = 1;
  const [x0, y0] = efeet(P);
  boom(x0, y0 - 10, 'gelo', 'estrela', 'luz', 1);
  P.x = P.fx = para[0];
  P.y = P.fy = para[1];
  P.lx = null;
  P.path = P.seg = null;
  P.moving = false;
  OL.last = '';
  const [x, y] = efeet(P);
  eColumn(x, y, 30, 150, 'gelo', { life: 420 });
  sfx('click');
  /* o clique era do outro lado: continua andando até lá */
  if (goal) P.path = findPath(P.x, P.y, (a, b) => a === goal.x && b === goal.y, 6000);
}, 60);
/* o desenho dos saltos no chão */
function saltosChao(c, tc) {
  for (const [a, b, d, e] of PULOS[PT.m.ch] || [])
    for (const [x, y, u, v] of [
      [a, b, d, e],
      [d, e, a, b],
    ]) {
      const [X, Y] = tc(x, y),
        g = Math.atan2(v - y, u - x);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.drawImage(brilhoTex(170, 210, 255), X - 46, Y - 40, 92, 80);
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = '#dce8ff';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(X, Y, 19, 14, 0, 0, 7);
      c.stroke();
      c.translate(X, Y);
      c.rotate(g);
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i++) {
        const q = ((now / 260 + i) % 3) * 9;
        c.globalAlpha = 1 - q / 30;
        c.beginPath();
        c.moveTo(q + 2, -7);
        c.lineTo(q + 11, 0);
        c.lineTo(q + 2, 7);
        c.fill();
      }
      c.restore();
    }
}
/* o verdadeiro respira luz; as cópias não */
setInterval(() => {
  if (!PT || PT.k !== 'quest') return;
  for (const s of PT.sv.values())
    if (s.e && s.tp === 'vero') {
      const [x, y] = efeet(s.e);
      for (let i = 0; i < 2; i++)
        part({
          x: x + rnd(-14, 14),
          y: y - rnd(4, 40),
          vy: rnd(-46, -20),
          life: 1100,
          s0: 4,
          col: '#ffb81e',
          blend: 'source-over',
          keep: 1,
        });
    }
}, 260);
/* o que a vitória deu: ouro, gemas, materiais e, na primeira vez, o prêmio principal */
function questGanha(m) {
  const Q = QUESTS[m.q];
  const o = m.pr || {},
    pr = [],
    gem = L => {
      for (const [g, t] of L || []) {
        const k = g + '_' + t;
        CH.gems[k] = (CH.gems[k] || 0) + 1;
        pr.push(`${GEMS.find(q => q.id === g).n} ${gemaCorte(g, t)}${t === 6 ? ' ✦ que sorte!' : ''}`);
      }
    },
    mt = [];
  if (o.maior) {
    const R = Q.premio,
      M = cosmOf(CH),
      w = wardOf();
    if (R.tit) {
      CH.tits = CH.tits || [];
      if (!CH.tits.includes(R.tit)) CH.tits.push(R.tit);
      CH.look.tt = R.tit;
      mt.push(`Título: ${R.tit}`);
    }
    for (const id of [R.cos, ...(R.coss || [])].filter(Boolean))
      if (!M.owned.includes(id)) {
        M.owned.push(id);
        mt.push(`${cosItem(id).n} (veja em Visual)`);
      }
    if (R.arma && !w.a.includes(R.arma)) {
      w.a.push(R.arma);
      mt.push(`Arma: ${ARMAS_V.find(a => a.id === R.arma).n} (veja no Guarda-roupa)`);
    }
    if (R.pet && !CH.pets.owned[R.pet]) {
      CH.pets.owned[R.pet] = { lvl: 1, eq: {} };
      mt.push('Pet: Nevasca, a Filhote do Gelo');
    }
    gem(o.gemasM);
    refreshLook();
  }
  if (o.pes) {
    const M = cosmOf(CH),
      id = 'pes_' + Q.id;
    if (!M.owned.includes(id)) {
      M.owned.push(id);
      mt.push(`${cosItem(id).n} (veja em Visual)`);
    }
    gem(o.gemasM);
  }
  if (o.menor) {
    gem(o.gemas);
    for (const [k, n] of o.mats || []) {
      CH.mats[k] = (CH.mats[k] || 0) + n;
      pr.push(`${n}× ${matNome(k, n)}`);
    }
  }
  if (o.gold) {
    CH.gold += o.gold;
    pr.unshift(`${fmt(o.gold)} ouro`);
  }
  return { pr, mt, o };
}
function questPremio(m) {
  QS.e = m.qs || QS.e;
  const { pr, mt } = questGanha(m);
  calcStats(CH);
  cloudSave(true);
  return [...mt, ...pr];
}
function questFim(m) {
  if (!PT) return;
  PT.over = 1;
  PT.morto = now;
  shake(22);
  const B = PT.B,
    Q = QUESTS[m.q];
  for (let i = 0; i < 12; i++)
    setTimeout(() => {
      if (PT && PT.boss) {
        const [x, y] = efeet(PT.boss);
        boom(x + rnd(-120, 140), y - rnd(20, 200), B.el, B.gl, B.el, 2.2);
      }
    }, i * 220);
  $set_MONS(MONS.filter(z => !z.rd));
  CORPSES.push({ ...PT.boss, kind: 'c', deadT: now + 9e8 });
  if (P && P.dead) {
    P.dead = false;
    P.deadT = 0;
    P.hp = STATS.mhp;
  }
  sfx('tadaa');
  QS.e = m.qs || QS.e;
  const { pr, mt } = questGanha(m);
  calcStats(CH);
  saveAcct();
  cloudSave(true);
  setTimeout(
    () =>
      openWin(
        `${B.n} caiu!`,
        `<p>${esc(Q.n)} vencida em <b>${mmss(m.tempo)}</b>, na ${m.tent + 1}ª tentativa.</p>${mt.length ? `<h4>Prêmio principal</h4>${mt.map(t => `<div class="row gold"><b>${esc(t)}</b></div>`).join('')}` : ''}${pr.length ? `<h4>Você recebeu</h4>${pr.map(t => `<div class="row"><b>${esc(t)}</b></div>`).join('')}` : ''}${m.tst ? '<p class="mut">Teste do ADM: sem prêmio.</p>' : ''}${m.falta ? `<p class="mut">O prêmio principal é para quem tem nível ${fmt(Q.nv)}. Volte quando chegar lá!</p>` : ''}
    <div class="sl-tb"><table><tr><th>Herói</th><th>Dano</th><th>Cura</th><th>Recebido</th><th>Esquivas</th><th>Quedas</th></tr>${m.L.map(p => `<tr class="${p.id === OL.me ? 'eu' : ''}"><td>${esc(p.name)}</td><td>${fmt(p.dmg)}</td><td>${fmt(p.heal)}</td><td>${fmt(p.tank)}</td><td>${p.esq}</td><td>${p.mortes}</td></tr>`).join('')}</table></div><div class="acts"><button class="gbtn" id="ptV">Voltar ao Santuário</button></div>`,
        {
          wide: 1,
          after: b =>
            (b.querySelector('#ptV').onclick = () => {
              uiCloseAll();
              ptSai();
            }),
        },
      ),
    3200,
  );
}
/* ---------- ADM: editar quests ---------- */
const QDE = { on: false, obj: 'x:cristal_azul', sc: 1 };
function questSalva(id, o) {
  const ed = questEd();
  if (o) ed[id] = { ...(ed[id] || {}), ...o };
  else delete ed[id];
  localStorage.setItem(QS_LS, JSON.stringify(ed));
  questAplica();
}
function openQuestAdm(id) {
  if (!isAdm()) return;
  id = id || 'q1';
  const Q = QUESTS[id],
    TE = ['floresta', 'caverna', 'pantano', 'mina', 'gelo', 'lava', 'abismo', 'cripta', 'cristal', 'esgoto', 'natal'];
  openWin(
    'Editar quests do Santuário',
    `<div class="chips">${Object.values(QUESTS)
      .map(q => `<button data-q="${q.id}" aria-pressed="${q.id === id}">${fmt(q.nv)}</button>`)
      .join(
        '',
      )}</div><div class="af1"><label>Nome<input id="qaN" maxlength="40" value="${esc(Q.n)}"></label><label>Frase da placa<input id="qaS" maxlength="80" value="${esc(Q.sub)}"></label><label>Chefe<select id="qaC">${Object.entries(
      CHEFES,
    )
      .map(([k, b]) => `<option value="${k}" ${Q.chefe === k ? 'selected' : ''}>${b.n}</option>`)
      .join(
        '',
      )}</select></label><label>Mapa<select id="qaT">${TE.map(t => `<option ${Q.tema === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Cor do mapa<input type="color" id="qaK" value="${Q.tinta || '#808080'}"></label><label>Força do chefe e dos monstros<input type="number" id="qaF" step="0.1" min="0.3" max="5" value="${Q.forca || 1}"></label><label>Ouro do prêmio (vezes)<input type="number" id="qaO" step="0.1" min="0" max="10" value="${Q.ouro ?? 1}"></label><label>Gemas do prêmio principal<select id="qaG">${GEM_TIERS.map((t, i) => `<option value="${i + 1}" ${Q.premio.gemas[0] === i + 1 ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Quantidade de gemas<input type="number" id="qaGn" min="0" max="10" value="${Q.premio.gemas[1]}"></label></div>
    <p class="mut">Os enfeites de dentro do portal você edita em “Decorar por dentro”. O mapa do Santuário e o lugar dos portais ficam no Editor da cidade.</p><div class="acts"><button class="gbtn" id="qaV">Salvar</button><button class="sbtn" id="qaD">Decorar por dentro</button><button class="sbtn" id="qaM">Editar o Santuário</button><button class="sbtn" id="qaR">Voltar ao original</button></div>`,
    {
      wide: 1,
      after: b => {
        const v = k => b.querySelector(k).value;
        b.querySelectorAll('[data-q]').forEach(x => (x.onclick = () => openQuestAdm(x.dataset.q)));
        b.querySelectorAll('input').forEach(i => (i.onkeydown = e => e.stopPropagation()));
        b.querySelector('#qaV').onclick = () => {
          questSalva(id, {
            n: v('#qaN'),
            sub: v('#qaS'),
            chefe: v('#qaC'),
            tema: v('#qaT'),
            tinta: v('#qaK'),
            forca: +v('#qaF') || 1,
            ouro: +v('#qaO'),
            gemas: [+v('#qaG'), +v('#qaGn')],
          });
          admMsg(`${QUESTS[id].n} salva. Vale para quem entrar a partir de agora.`);
          openQuestAdm(id);
        };
        b.querySelector('#qaR').onclick = () => {
          questSalva(id, null);
          admMsg('Quest voltou ao original.');
          openQuestAdm(id);
        };
        b.querySelector('#qaD').onclick = () => {
          QDE.on = true;
          QDE.abre = id;
          if (window.ONLINE && OL.on) olSend({ t: 'qe', q: id, tst: 1, deco: 1 });
          else alertWin('Decorar por dentro funciona no jogo online.');
        };
        b.querySelector('#qaM').onclick = async () => {
          uiCloseAll();
          if (!MAP || MAP.id !== 'santuario') await travelTo('santuario');
          openCityEd();
        };
      },
    },
  );
}
function qdPainel() {
  let el = $('qdP');
  if (!el) {
    el = document.createElement('div');
    el.id = 'qdP';
    el.className = 'frame';
    $('hud').appendChild(el);
  }
  const on = QDE.on && PT && PT.k === 'quest' && PT.tst && isAdm();
  el.hidden = !on;
  if (!on) return;
  if (el._id === PT.id) return;
  el._id = PT.id;
  const N = allObjNames()
    .filter(n => n !== 'portal')
    .sort();
  el.innerHTML = `<b>Decorar ${esc(QUESTS[PT.m.ch].n)}</b><input id="qdB" placeholder="Buscar objeto…"><select id="qdO" size="7"></select><label>Tamanho <input type="range" id="qdS" min="0.5" max="2.5" step="0.1" value="1"></label><small>Clique no chão para colocar. Shift + clique tira o mais perto.</small><div class="acts"><button class="gbtn" id="qdV">Salvar</button><button class="sbtn" id="qdL">Limpar tudo</button><button class="sbtn" id="qdX">Fechar</button></div>`;
  const li = f => {
    $('qdO').innerHTML = N.filter(n => !f || n.toLowerCase().includes(f) || objNome(n).toLowerCase().includes(f))
      .slice(0, 300)
      .map(n => `<option value="${n}" ${n === QDE.obj ? 'selected' : ''}>${esc(objNome(n))}</option>`)
      .join('');
  };
  li('');
  $('qdB').onkeydown = e => e.stopPropagation();
  $('qdB').oninput = e => li(e.target.value.trim().toLowerCase());
  $('qdO').onchange = e => (QDE.obj = e.target.value);
  $('qdS').oninput = e => (QDE.sc = +e.target.value);
  $('qdL').onclick = () => {
    MAP.objs = MAP.objs.filter(o => !o.qd);
    ceMudouQ();
  };
  $('qdX').onclick = () => {
    QDE.on = false;
    qdPainel();
  };
  $('qdV').onclick = () => {
    questSalva(PT.m.ch, {
      deco: MAP.objs
        .filter(o => o.qd)
        .map(o => {
          const S = objSrc(o.s);
          return [o.s, Math.round((o.x + S.r[2] / 2 - 16) / T), Math.round(o.by / T) - 1, o.sc || 1];
        }),
    });
    admMsg('Decoração salva para todos.');
  };
}
function ceMudouQ() {
  MAP._fx = null;
  MAP._idx = null;
}
setInterval(qdPainel, 600);
cv.addEventListener(
  'pointerdown',
  e => {
    if (!QDE.on || !PT || PT.k !== 'quest' || !PT.tst || !isAdm()) return;
    e.stopImmediatePropagation();
    const r = cv.getBoundingClientRect(),
      x = Math.floor((camX + (e.clientX - r.left) / zoom) / T),
      y = Math.floor((camY + (e.clientY - r.top) / zoom) / T);
    if (e.shiftKey) {
      const L = MAP.objs
        .filter(o => o.qd)
        .map(o => [Math.hypot(o.x + objSrc(o.s).r[2] / 2 - x * T - 16, o.by - (y + 1) * T), o])
        .sort((a, b) => a[0] - b[0])[0];
      if (L && L[0] < 90) MAP.objs = MAP.objs.filter(o => o !== L[1]);
    } else questMapaPoe(MAP, QDE.obj, x, y, QDE.sc);
    ceMudouQ();
  },
  true,
);

export { questSala, QUESTS0, drawQPortal, questFim, questPremio, questPainel, questChao, questAviso, questDecora };
