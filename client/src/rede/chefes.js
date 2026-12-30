import './partidas.js'; // ordem de carga
import { GIG, soLuz } from '../motor/desenho/luz-viva.js';
import { CAV } from '../dados/dungeons/cavernas.js';
import { objSrc, luzesObj } from '../motor/desenho/objetos.js';
import { ronda } from '../jogo/dungeon/sombrio.js';
import { $, T, cheb, clamp, fmt, pl, pls } from '../core/util.js';
import { STATS } from '../regras/atributos.js';
import { CH } from '../servicos/conta.js';
import { MONSTERS } from '../dados/monstros.js';
import { PULOS, PERIGO_Q, PORTAO, chefeMapa, QUESTS, NIVEIS_RAIDE, CHEFES } from '../dados/chefes.js';
import { cw, ch_, now, P, MAP, TX, CORPSES, MONS, $set_MONS, CITIZ, A } from '../core/estado.js';
import { sfx, playMusic } from '../motor/audio.js';
import { ensureSprites, img } from '../motor/carregador.js';
import { brilhoTex, sombraTex, poe, larg } from '../motor/desenho/carimbos.js';
import { rnd, part, efeet, ecen, flash, shake, FXP } from '../motor/efeitos/particulas.js';
import { eColumn, eShock, boom, eCrack } from '../motor/efeitos/pecas.js';
import { put4 } from '../motor/efeitos/pecas-folhas.js';
import { move, blocked, ent, buildDungeon } from '../jogo/mundo/mapas.js';
import { monSprite } from '../jogo/combate/monstros.js';
import { gq } from '../motor/desenho/quadro.js';
import { log, banner } from '../interface/base.js';
import { isAdm } from '../adm/base.js';
import { admHud, $set_admHud } from '../adm/desenho.js';
import { OL } from './online.js';
import { PT, tc, ptMsg, nomeDe, ptMorre, ptFere, SALA } from './partidas.js';
import { questChao, questAviso, questDecora, QUESTS0 } from './quests.js';
import {
  LUGAR,
  luzesCenario,
  montaQuest,
  pisosProntos,
  temaCenario,
  temCenario,
} from '../jogo/dungeon/quest-cenario.js';
import { perigoBate, perigoChao } from '../jogo/dungeon/quest-perigos.js';
/* =====================================================================
   CHEFES GIGANTES no jogo (v56) — raides e quests.
   Quem manda é o servidor (src/chefe.js); aqui ficam o mapa, o desenho do
   chefe, os avisos no chão, os monstros das salas e os efeitos.
   As regras de cada chefe estão em js/data/chefes.js.
   ===================================================================== */
const chefeDe = id => (QUESTS[id] ? CHEFES[QUESTS[id].chefe] : CHEFES[id] || CHEFES.colosso);
/* escolha do nível do chefe (só o líder muda) */
function nvEscolhe(nv, lider, tst) {
  const L = NIVEIS_RAIDE.filter(n => tst || isAdm() || n <= Math.max(50, CH.lvl));
  if (!L.includes(+nv)) nv = SALA.nv = L[L.length - 1];
  return `<div class="nvr"><div><b>Nível do chefe</b><small>Vale para todos da sala</small></div>${lider ? `<select id="nvR">${L.map(n => `<option value="${n}" ${n === +nv ? 'selected' : ''}>${fmt(n)}</option>`).join('')}</select>` : `<b class="gold">${fmt(nv)}</b>`}</div>`;
}
/* ---------- carregar e montar ---------- */
async function chefeCarrega(m) {
  const B = chefeDe(m.ch),
    Q = QUESTS[m.ch],
    te = Q ? Q.tema : B.tema,
    ag = Q && temaCenario(m.ch);
  A.gig = A.gig || {};
  const S = [...new Set([B.servo && B.servo.k, ...(Q ? Q.etapas.flatMap(e => [...(e.k || []), e.alvo]) : [])])]
    .filter(k => k && MONSTERS[k])
    .map(k => MONSTERS[k].spr);
  await Promise.all([
    A.gig[B.art] || img(B.art).then(i => (A.gig[B.art] = i)),
    A.theme[te] || img(`assets/dungeon/${te}.webp?v=34`).then(i => (A.theme[te] = i)),
    ag && !A.theme[ag] ? img(`assets/dungeon/${ag}.webp?v=34`).then(i => (A.theme[ag] = i)) : 0,
    Q ? pisosProntos(m.ch) : 0,
    S.length ? ensureSprites(S) : 0,
  ]);
}
/* o chão e as bordas das arenas usam a pintura das cavernas; objetos e caminhos continuam os do servidor */
const CAV_DO_TEMA = {
  floresta: 'toca',
  caverna: 'covil',
  pantano: 'pantano',
  mina: 'minas',
  gelo: 'gelo',
  lava: 'forja',
  abismo: 'abismo',
  cripta: 'cripta',
  cristal: 'mina_gruta',
  esgoto: 'esgotos',
  natal: 'natal',
};
function mapaChefe(m) {
  const Q = QUESTS[m.ch],
    B = chefeDe(m.ch),
    te = Q ? Q.tema : B.tema,
    rows = chefeMapa(!!Q, Q ? Q.forma : 0, m.ch),
    H = rows.length,
    W = 38,
    py = Q ? 69 : 28;
  rows[py] = rows[py].slice(0, 18) + 'P' + rows[py].slice(19);
  /* v175: cada quest tem o próprio lugar. Se o ADM trocou o mapa ou a cor, vale a pintura antiga com a escolha dele */
  const cen = Q && temCenario(m.ch, Q, QUESTS0[m.ch]);
  const M = cen
      ? montaQuest(m.ch, rows, B)
      : buildDungeon({
          id: m.ch,
          tema: te,
          nome: Q ? Q.n : 'Santuário de ' + B.n,
          mapa: rows,
          cav: CAV_DO_TEMA[te],
          soChao: 1,
        }),
    g = M.ground.getContext('2d'),
    [r0, g0, b0] = B.cor;
  if (!cen) M.objs = M.objs.filter(o => (Q ? o.by > 34 * T || o.by < 7 * T : o.by > 27 * T || o.by < 7 * T));
  M.arena = 1;
  M.saltos = Q && PULOS[m.ch];
  M.raide = 1;
  M.exit = null;
  M.amb = (Q && Q.amb) || [r0 * 0.08, g0 * 0.08, b0 * 0.14 + 14, 0.44];
  if (cen) M.amb = Q.amb || LUGAR[m.ch].amb.slice();
  else if (Q) M.amb = [M.amb[0] * 0.6, M.amb[1] * 0.6, M.amb[2] * 0.6, Math.min(0.72, M.amb[3] + 0.18)];
  for (let i = 0; i < W * H; i++) M.blk[i] = '#~'.includes(rows[(i / W) | 0][i % W]) ? 1 : 0;
  for (let y = 5; y <= 8; y++) for (let x = 14; x <= 23; x++) M.blk[y * W + x] = 1;
  g.save();
  if (Q && Q.tinta && !cen) {
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.75;
    g.fillStyle = Q.tinta;
    g.fillRect(0, 0, W * T, H * T);
    g.globalAlpha = 1;
  }
  g.globalCompositeOperation = 'overlay';
  const cx = 19 * T,
    cy = 9 * T + 16;
  for (const [r, w] of [
    [11, 5],
    [10.4, 2],
    [6, 3],
  ]) {
    g.strokeStyle = `rgba(${r0},${g0},${b0},.6)`;
    g.lineWidth = w;
    g.beginPath();
    g.ellipse(cx, cy, r * T, r * T, 0, 0, 7);
    g.stroke();
  }
  g.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 6 * T, cy + Math.sin(a) * 6 * T);
    g.lineTo(cx + Math.cos(a) * 10.4 * T, cy + Math.sin(a) * 10.4 * T);
    g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  if (Q && !cen) {
    /* quests: chão mais escuro, sangue, rachaduras e a roda de velas e estacas */
    g.fillStyle = 'rgba(8,4,14,.28)';
    g.fillRect(0, 0, W * T, H * T);
    ronda(M, cx, cy, 11.6 * T, g);
  }
  /* raides: estátuas e colunas encostadas na parede do fundo e nos cantos (ficam em cima da parede: não atrapalham ninguém) */
  if (!Q) {
    const C = CAV[CAV_DO_TEMA[te]],
      F = ['x:estatua_sombria', 'x:coluna_arcana', 'x:gargula', 'x:braseiro_roxo'];
    [3, 7, 11, 26, 30, 34].forEach((x, i) => {
      const s = i % 2 ? F[(i + (B.n.length % 3)) % F.length] : C.beira[(i * 3 + B.n.length) % C.beira.length],
        S = objSrc(s),
        e = objSrc(F[0]),
        q = S && S.r && S.r[2] < 90 ? [s, S] : [F[0], e];
      if (!q[1] || !q[1].r) return;
      const by = 5 * T + 6;
      M.objs.push({ s: q[0], x: x * T + 16 - q[1].r[2] / 2, y: by - q[1].r[3], by });
    });
    luzesObj(M);
  }
  if (B.m.selos)
    for (const [x, y] of m.selos) {
      const X = x * T + 16,
        Y = y * T + 18;
      g.fillStyle = 'rgba(20,14,26,.55)';
      g.beginPath();
      g.ellipse(X, Y, 58, 46, 0, 0, 7);
      g.fill();
      g.strokeStyle = `rgb(${(r0 * 0.7) | 0},${(g0 * 0.7) | 0},${(b0 * 0.7) | 0})`;
      g.lineWidth = 4;
      g.stroke();
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(X, Y, 46, 36, 0, 0, 7);
      g.stroke();
      g.beginPath();
      for (let q = 0; q < 8; q++) {
        const a = (q * Math.PI) / 4;
        g.moveTo(X + Math.cos(a) * 46, Y + Math.sin(a) * 36);
        g.lineTo(X + Math.cos(a) * 57, Y + Math.sin(a) * 45);
      }
      g.stroke();
      g.fillStyle = `rgb(${r0},${g0},${b0})`;
      g.beginPath();
      g.moveTo(X, Y - 20);
      g.lineTo(X + 16, Y);
      g.lineTo(X, Y + 20);
      g.lineTo(X - 16, Y);
      g.fill();
      g.fillStyle = 'rgba(20,14,26,.8)';
      g.beginPath();
      g.moveTo(X, Y - 11);
      g.lineTo(X + 8, Y);
      g.lineTo(X, Y + 11);
      g.lineTo(X - 8, Y);
      g.fill();
    }
  g.restore();
  const lz = (x, y, r = 260) => ({ x: x * T, y: y * T, r, c: B.cor, f: 1 });
  M.lights = [
    ...(cen ? M.lights.slice(0, 14) : []),
    lz(8, 7),
    lz(29, 7),
    lz(5, 24),
    lz(32, 24),
    lz(18, 30),
    lz(19, 7, 400),
    ...(cen ? luzesCenario(m.ch) : Q ? [lz(8, 40), lz(29, 40), lz(18, 48), lz(8, 60), lz(29, 60), lz(18, 68)] : []),
  ];
  if (!cen) M.flames = [];
  if (Q) {
    M.portoes = PORTAO.slice();
    portao(M, m.et || 0);
  }
  if (Q && (!cen || QMAPA[m.ch])) questDecora(M, m.ch);
  return M;
}
/* portões das quests: fecham a passagem até a sala ser vencida */
function portao(M, et) {
  M.et = et;
  PORTAO.forEach((y, i) => {
    for (let x = 17; x < 21; x++) M.blk[y * M.W + x] = et > i ? 0 : 1;
  });
}
function chefeNasce(m) {
  const B = PT.B,
    q = m.k === 'quest',
    b = (PT.boss = ent({
      kind: 'm',
      rd: 1,
      rx: 4,
      gig: 1,
      M: { n: B.n, spd: 9e9, range: 1, aspd: 9e9, boss: [] },
      x: 18,
      y: 8,
      lvl: m.nv,
      hp: 1,
      mhp: 1,
      atk: 0,
      def: 0,
      gold: 0,
      xp: 0,
      spr: { type: 'gig', img: A.gig[B.art] },
      scale: 2.2,
      home: { x: 18, y: 8 },
      lastStep: 9e15,
      lastAtk: 9e15,
      slow: 0,
      dots: [],
      dir: 0,
    }));
  PT.dorme = q && (m.et || 0) < 2;
  if (!PT.dorme) {
    MONS.push(b);
    P.tgt = b;
    PT.nasce = q ? now : PT.t0 - 1600;
  } else CITIZ.length = 0;
}
/* o chefe acorda: entrada com tremor, coluna de luz e nome na tela */
function chefeAcorda() {
  if (!PT || !PT.dorme) return;
  PT.dorme = 0;
  PT.nasce = now;
  MONS.push(PT.boss);
  P.tgt = PT.boss;
  entradaFx();
  banner(PT.B.n, PT.B.fala || 'Nível ' + fmt(PT.m.nv));
  playMusic(PT.B.mus);
}
function entradaFx() {
  const B = PT.B,
    [x, y] = efeet(PT.boss);
  sfx('boss');
  shake(18);
  flash(`rgb(${B.cor})`, 0.35);
  PT.cine = now;
  for (let i = 0; i < 5; i++)
    setTimeout(() => {
      if (!PT) return;
      eShock(x + 16, y, (4 + i * 3) * T, B.el, { w: 10, flat: 1 });
      boom(x + 16 + rnd(-120, 120), y - rnd(0, 120), B.el, B.gl, 'luz', 1.8);
      shake(9);
    }, i * 260);
  eColumn(x + 16, y, 190, 420, B.el, { life: 1700 });
}
setInterval(() => {
  if (PT && PT.B && !PT.dorme && !PT.apres && now > PT.nasce) {
    PT.apres = 1;
    if (PT.k === 'raide') entradaFx();
  }
}, 150);

/* ---------- monstros e alvos que o servidor controla ---------- */
function svEntra(L) {
  for (const [id, k, x, y, t, hp, nome] of L) {
    if (PT.sv.has(id)) continue;
    const M0 = MONSTERS[k];
    if (!M0) continue;
    const M = { ...M0, n: nome || M0.n, spd: 9e9, aspd: 9e9, boss: [] },
      go = S => {
        if (!PT || PT.sv.get(id) !== S0) return;
        S0.e = ent({
          kind: 'm',
          rd: 2,
          falso: t === 'falso' ? 1 : 0,
          vero: t === 'vero' ? 1 : 0,
          sid: id,
          key: k,
          M,
          x,
          y,
          lvl: PT.m.nv,
          hp,
          mhp: 100,
          atk: 0,
          def: 0,
          gold: 0,
          xp: 0,
          spr: monSprite(M0),
          scale: (M0.scale || 1) * (t === 'alvo' ? 1.25 : 1),
          fly: M0.fly,
          aura: t === 'alvo' ? `rgb(${PT.B.cor})` : t === 'vero' ? '#ffcf4a' : null,
          anim: 'slash',
          home: { x, y },
          lastStep: 9e15,
          lastAtk: 9e15,
          slow: 0,
          dots: [],
          dir: 0,
        });
        MONS.push(S0.e);
        const [X, Y] = efeet(S0.e);
        boom(X, Y - 12, PT.B.el, PT.B.gl, 'luz', 1);
        /* nos espelhos quem escolhe o alvo é a pessoa: o jogo mirava sozinho em um falso */
        if (t === 'falso' || t === 'vero') return;
        if (!P.tgt || PT.dorme || t === 'alvo') P.tgt = P.tgt && P.tgt.rd === 2 ? P.tgt : S0.e;
      },
      S0 = { tp: t };
    PT.sv.set(id, S0);
    ensureSprites([M0.spr]).then(() => go(S0));
  }
}
function svAnda(L) {
  for (const [id, x, y, hp] of L) {
    const s = PT.sv.get(id),
      e = s && s.e;
    if (!e) continue;
    if (e.x !== x || e.y !== y) {
      const d = cheb(e, { x, y });
      d > 3 ? ((e.x = e.fx = x), (e.y = e.fy = y), (e.moving = false)) : move(e, x, y, 430);
    }
    e.hp = Math.max(1, hp);
  }
}
function svSai(m) {
  const s = PT.sv.get(m.id),
    e = s && s.e;
  PT.sv.delete(m.id);
  delete PT.accS[m.id];
  if (!e) return;
  $set_MONS(MONS.filter(z => z !== e));
  if (P.tgt === e)
    P.tgt =
      MONS.filter(z => z.rd === 2 && !z.falso && !z.vero).sort((a, b) => cheb(P, a) - cheb(P, b))[0] ||
      (PT.dorme ? null : PT.boss);
  CORPSES.push({ ...e, kind: 'c', deadT: now, moving: false, rd: 0 });
  const [x, y] = efeet(e);
  boom(x, y - 14, PT.B.el, PT.B.gl, 'luz', 1.3);
  sfx('hit', 0.4);
}

/* ---------- avisos do servidor ---------- */
function ptAnim(k) {
  if (PT) PT.an = { k, t0: now };
}
const GOLPE_TXT = {
    anel: e => (e.dentro ? 'Onda de choque: AFASTE-SE do chefe!' : 'Tremor: CHEGUE PERTO do chefe!'),
    juntos: () => 'GOLPE DIVIDIDO: juntem-se no círculo azul!',
    selos: () => 'PISEM EM TODOS OS SELOS AO MESMO TEMPO!',
    cura: () => 'O CHEFE ESTÁ SE CURANDO: BATAM!',
    abrigo: () => 'CORRA PARA A LUZ!',
    servos: () => 'DESTRUA OS ALVOS!',
    marca: () => 'Marcados: afastem-se dos outros!',
    puxa: () => 'Ele está puxando: corra para longe!',
  },
  GRANDE = ['juntos', 'selos', 'cura', 'abrigo', 'servos', 'puxa'];
function ptEvento(e) {
  e.t0 = now;
  const B = PT.B,
    mini = e.k === 'bote' || e.k === 'tiro';
  PT.ev.push(e);
  let t = e.k === 'lugar' ? PERIGO_Q[PT.m.ch].n : (B.txt || {})[e.k] || (GOLPE_TXT[e.k] ? GOLPE_TXT[e.k](e) : '');
  if (e.k === 'anel') t = GOLPE_TXT.anel(e);
  if (e.k === 'marca') t = e.q.includes(OL.me) ? 'VOCÊ ESTÁ MARCADO: fique longe dos outros!' : t;
  if (e.k === 'lugar') {
    /* o perigo é do lugar: o chefe não se mexe por causa dele */
    ptMsg(t, 0);
    setTimeout(() => PT && PT.ev.includes(e) && MAP.quest9 && perigoBate(e, PT.m.ch), e.dur);
    return;
  }
  if (t && !mini) ptMsg(t, GRANDE.includes(e.k) || (e.k === 'marca' && e.q.includes(OL.me)) ? 1 : 0);
  if (GRANDE.includes(e.k)) sfx('bell');
  if (e.sv) {
    const s = PT.sv.get(e.sv);
    if (s && s.e) {
      s.e.atkT = now + e.dur - 200;
      s.e.dir =
        Math.abs(e.c[0][0] - s.e.x) >= Math.abs(e.c[0][1] - s.e.y)
          ? e.c[0][0] > s.e.x
            ? 3
            : 2
          : e.c[0][1] > s.e.y
            ? 0
            : 1;
    }
  }
  if (e.k === 'cura') {
    PT.cura = { fim: now + e.dur, p: 0, q: 0, g: e.gente };
    ptAnim('cura');
  } else if (!mini || !e.sv)
    ptAnim(
      ['juntos', 'selos', 'meteoros', 'abrigo', 'puxa', 'servos', 'pocas', 'xadrez', 'marca', 'linhas'].includes(e.k)
        ? 'conjura'
        : 'ergue',
    );
  if (['cura', 'selos', 'servos'].includes(e.k)) return;
  setTimeout(() => {
    if (!PT || !PT.ev.includes(e)) return;
    if (!mini && !['meteoros', 'juntos', 'pocas', 'marca', 'abrigo', 'puxa'].includes(e.k)) ptAnim('soco');
    ptImpacto(e);
  }, e.dur);
}
function ptImpacto(e) {
  const B = PT.B,
    el = B.el,
    e2 = B.el2 || el,
    at = (x, y, b, p = el, st = 'luz') => {
      const [X, Y] = tc(x, y);
      boom(X, Y - 14, p, B.gl, st, b);
    },
    k = e.k;
  if (k === 'bote') {
    at(e.c[0][0], e.c[0][1], 0.7, e2);
    return;
  }
  if (k === 'tiro') {
    at(e.c[0][0], e.c[0][1], 1.1);
    return;
  }
  shake(k === 'impacto' ? 7 : 11);
  sfx('boss', 0.5);
  if (k === 'impacto')
    e.c.forEach(([x, y]) => {
      at(x, y, 2, e2, 'pedra');
      const [X, Y] = tc(x, y);
      eCrack(X, Y, 70, el, { life: 900 });
    });
  if (k === 'meteoros') e.c.forEach(([x, y], i) => setTimeout(() => at(x, y, 1.5), i * 26));
  if (k === 'faixas') for (const v of e.v) for (let y = 11; y < 30; y += 5) at(v + 4, y + (v % 3), 2);
  if (k === 'cruz')
    for (let i = 3; i < 35; i += 4) {
      at(i, e.y, 1.3);
      if (i > 9 && i < 31) at(e.x, i, 1.3);
    }
  if (k === 'anel') {
    const [X, Y] = tc(18.5, 9);
    for (let i = 0; i < 4; i++)
      eShock(X, Y, (e.dentro ? 3 + i * 2.6 : 12 + i * 3) * T, e2, { w: 9, flat: 1, delay: i * 60 });
  }
  if (k === 'juntos') {
    const [X, Y] = tc(e.x, e.y);
    eColumn(X, Y, 90, 260, 'gelo', { life: 700 });
    boom(X, Y - 10, 'gelo', 'estrela', 'luz', 2.4);
  }
  if (k === 'cone')
    for (const a of e.a)
      for (let i = 1; i < 7; i++)
        setTimeout(() => {
          if (PT) at(18.5 + Math.cos(a) * i * 3.2, 9 + Math.sin(a) * i * 3.2, 1.2 + i * 0.22);
        }, i * 45);
  if (k === 'xadrez') {
    const [x0, y0, x1, y1] = e.g;
    for (let y = Math.floor(y0 / e.l); y <= y1 / e.l; y++)
      for (let x = Math.floor(x0 / e.l); x <= x1 / e.l; x++)
        if ((x + y) % 2 === e.s) at(Math.min(x1, x * e.l + 2), Math.min(y1, y * e.l + 2), 1.5);
  }
  if (k === 'linhas')
    for (const [x, y, a] of e.l)
      for (let i = -4; i <= 4; i++) at(x + Math.cos(a) * i * 3, y + Math.sin(a) * i * 3, 1.05);
  if (k === 'puxa') {
    const [X, Y] = tc(e.x, e.y);
    at(e.x, e.y, 3);
    for (let i = 0; i < 3; i++) eShock(X, Y, (3 + i * 2.4) * T, el, { w: 10, flat: 0.8, delay: i * 70 });
  }
  if (k === 'abrigo') {
    flash(`rgb(${B.cor})`, 0.55);
    for (let i = 0; i < 12; i++) at(rnd(4, 33), rnd(e.c[0][1] - 9, e.c[0][1] + 9), 1.7);
  }
}
function chefeAviso(m, eu, r) {
  const B = PT.B;
  switch (m.k) {
    case 'dano':
      ptFere(m.v, m.tipo);
      return 1;
    case 'esquivou': {
      const [x, y] = ecen(P);
      TX.push({ x, y: y - 34, t: 'Esquivou!', c: '#9ff5e8', t0: now, big: 1 });
      sfx('click', 0.6);
      return 1;
    }
    case 'morre':
      if (P && !P.dead) {
        P.hp = 0;
        ptMorre();
      }
      return 1;
    case 'limpa':
      PT.ev = [];
      PT.cura = null;
      PT.tonto = 0;
      ptAnim('parado');
      return 1;
    case 'cura':
      if (P && !P.dead) {
        P.hp = Math.min(STATS.mhp, P.hp + STATS.mhp * m.v);
        const [x, y] = ecen(P);
        TX.push({ x, y: y - 34, t: '+' + fmt(STATS.mhp * m.v), c: '#86efac', t0: now });
      }
      return 1;
    case 'fase':
      ptMsg(`FASE ${m.v}`, 1);
      banner(`Fase ${m.v}`, B.f[m.v - 2] || '');
      entradaFx();
      ptAnim('conjura');
      sfx('evil');
      return 1;
    case 'caiu': {
      const q = PT.P.get(m.id);
      if (q) q.rv = 9;
      if (r) {
        r.deadT = now;
        r.hp = 0;
      }
      log(`${nomeDe(m.id)} caiu!`, 'r');
      return 1;
    }
    case 'volta': {
      const q = PT.P.get(m.id);
      if (q) q.rv = -1;
      if (m.rev != null) PT.rev = m.rev;
      if (r) {
        r.deadT = 0;
        r.hp = 1;
      }
      if (eu && P) {
        P.dead = false;
        P.deadT = 0;
        P.hp = STATS.mhp * (m.hp || 0.6);
        P.mp = Math.max(P.mp, STATS.mmp * 0.6);
        FXP.levelUp(P);
        if (PT.boss && !PT.dorme) P.tgt = PT.boss;
      }
      log(
        m.rev != null
          ? `${nomeDe(m.id)} voltou! ${pls(m.rev, 'Resta', 'Restam')} ${pl(m.rev, 'revivida', 'revividas')}.`
          : `${nomeDe(m.id)} foi levantado!`,
        'b',
      );
      return 1;
    }
    case 'soco':
      ptAnim('soco');
      if (r || eu) {
        const [x, y] = efeet(eu ? P : r);
        boom(x, y - 14, B.el2 || B.el, B.gl, 'pedra', 1.1);
      }
      return 1;
    case 'pedrada':
      ptAnim('soco');
      ptMsg('Ninguém na linha de frente: ele atira em todos!');
      return 1;
    case 'dividiu':
      log(m.v ? `Golpe dividido entre ${m.v}.` : 'Ninguém segurou o golpe dividido!', m.v ? 'b' : 'r');
      return 1;
    case 'marcou': {
      const [X, Y] = tc(...m.at);
      boom(X, Y - 12, B.el, B.gl, 'luz', 2.6);
      eShock(X, Y, 3.6 * T, B.el, { w: 9, flat: 0.8 });
      shake(9);
      return 1;
    }
    case 'selou':
      ptMsg('Selos ativados! O chefe está caído: BATAM!', 1);
      ptAnim('tonto');
      PT.tonto = now + 7000;
      flash('#ffe08a', 0.35);
      sfx('tadaa');
      for (const [x, y] of PT.m.selos) {
        const [X, Y] = tc(x, y);
        eColumn(X, Y, 40, 220, 'luz', { life: 1100 });
      }
      return 1;
    case 'falhou':
      ptMsg('Os selos falharam!', 1);
      flash('#ff2020', 0.4);
      shake(16);
      sfx('evil');
      return 1;
    case 'quebrou':
      PT.esc = 0;
      ptMsg('Escudo quebrado! Ele está atordoado!', 1);
      ptAnim('tonto');
      PT.tonto = now + 4000;
      sfx('tadaa');
      return 1;
    case 'explodiu':
      PT.esc = 0;
      ptMsg('Os alvos explodiram!', 1);
      flash('#ff2020', 0.4);
      shake(16);
      sfx('evil');
      return 1;
    case 'interrompeu':
      PT.cura = null;
      ptMsg('Cura interrompida! Ele está atordoado!', 1);
      ptAnim('tonto');
      PT.tonto = now + 5000;
      sfx('tadaa');
      return 1;
    case 'curou':
      PT.cura = null;
      ptMsg('O chefe se curou!', 1);
      ptAnim('parado');
      if (PT.boss) eColumn(...efeet(PT.boss), 120, 260, 'selvagem', { life: 900 });
      return 1;
    case 'furia':
      ptMsg('FÚRIA! O tempo acabou!', 1);
      flash('#ff2020', 0.5);
      return 1;
  }
  return typeof questAviso === 'function' ? questAviso(m, eu, r) : 0;
}
function chefeEstado(m) {
  if (m.cura) PT.cura = { ...(PT.cura || {}), p: m.cura[0], q: m.cura[1], g: m.cura[2] };
  else if (PT.cura && now > PT.cura.fim + 800) PT.cura = null;
  PT.esc = m.esc ? now + m.esc : 0;
  if (m.ob !== undefined) PT.ob = m.ob;
}
function chefeBarra() {
  const v = !PT.dorme;
  $('bossbar').hidden = !v;
  if (!v) return;
  const q = PT.esc > now ? [...PT.sv.values()].length : 0;
  poe(
    $('bbN'),
    PT.cura
      ? PT.cura.g > 1
        ? `Interrompa a cura! ${PT.cura.q || 0}/${PT.cura.g} jogadores batendo`
        : 'Interrompa a cura: bata sem parar!'
      : q
        ? `Escudo ativo: ${pls(q, 'falta', 'faltam')} ${pl(q, 'alvo', 'alvos')} (${Math.ceil((PT.esc - now) / 1000)} s)`
        : `${PT.B.n} · nível ${fmt(PT.m.nv)}`,
  );
  const f = PT.cura ? PT.cura.p || 0 : PT.boss.hp / PT.boss.mhp;
  larg($('bbF'), 100 * f);
  poe($('bbT'), PT.cura ? Math.round(100 * f) + '%' : (100 * f).toFixed(1).replace('.', ',') + '%');
}
/* ele puxa todo mundo para perto (a esquiva escapa) */
setInterval(() => {
  if (!PT || !PT.B || !P || P.dead) return;
  const e = PT.ev.find(q => q.k === 'puxa' && now - q.t0 < q.dur);
  if (!e || (P.esqT || 0) > now || P.moving) return;
  const dx = Math.sign(Math.round(e.x) - P.x),
    dy = Math.sign(e.y - P.y),
    h = Math.abs(e.x - P.x) > Math.abs(e.y - P.y),
    nx = P.x + (h ? dx : 0),
    ny = P.y + (h ? 0 : dy);
  if ((nx !== P.x || ny !== P.y) && !blocked(nx, ny, P) && Math.random() < 0.62) move(P, nx, ny, 170);
}, 230);
/* Cidadela da Tempestade: antes do raio o vento empurra quem está parado. Nunca joga no vazio: a beirada segura */
setInterval(() => {
  if (!PT || !P || P.dead || PT.m.ch !== 'q8') return;
  const e = PT.ev.find(q => q.k === 'lugar' && now - q.t0 < q.dur);
  if (!e || (P.esqT || 0) > now || P.moving) return;
  const nx = P.x + (e.id % 2 ? 1 : -1);
  if (!blocked(nx, P.y, P) && Math.random() < 0.5) move(P, nx, P.y, 190);
}, 420);

/* ---------- desenho no chão ---------- */
function chefeChao(c) {
  PT.ev = PT.ev.filter(e => now - e.t0 < e.dur + (e.viva || 150));
  c.save();
  const [CR, CG, CB] = PT.B.cor,
    [bx, by] = tc(18.5, 9),
    pul = 0.5 + 0.5 * Math.sin(now / 90),
    cor = (a, r = 255, g = 60, b = 40) => `rgba(${r},${g},${b},${a})`,
    borda = a => `rgba(${Math.min(255, CR + 60)},${Math.min(255, CG + 60)},${Math.min(255, CB + 60)},${a})`;
  if (MAP.portoes)
    MAP.portoes.forEach((y, i) => {
      if (MAP.et <= i)
        for (let x = 17; x < 21; x++) {
          const X = x * T + 16,
            Y = y * T + 16;
          c.fillStyle = `rgba(${CR},${CG},${CB},.22)`;
          c.fillRect(x * T, y * T, T, T);
          c.fillStyle = borda(0.75);
          for (let q = 0; q < 3; q++) c.fillRect(X - 11 + q * 10, Y - 40 + Math.sin(now / 300 + x + q) * 3, 3, 50);
        }
    });
  for (const e of PT.ev) {
    const t = now - e.t0,
      k = clamp(t / e.dur, 0, 1),
      vivo = t >= e.dur;
    const oval = (x, y, r, q = 1, C = [255, 60, 40]) => {
      const [X, Y] = tc(x, y);
      c.fillStyle = cor(0.16 + 0.1 * pul, ...C);
      c.beginPath();
      c.ellipse(X, Y, r * T, r * T * 0.8, 0, 0, 7);
      c.fill();
      c.fillStyle = cor(0.28, ...C);
      c.beginPath();
      c.ellipse(X, Y, r * T * q, r * T * 0.8 * q, 0, 0, 7);
      c.fill();
      c.strokeStyle = cor(0.95, ...C.map(v => Math.min(255, v + 70)));
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(X, Y, r * T, r * T * 0.8, 0, 0, 7);
      c.stroke();
    };
    if (e.k === 'lugar') {
      if (MAP.quest9) perigoChao(c, e, PT.m.ch);
    } else if (e.k === 'impacto' || e.k === 'meteoros' || e.k === 'bote' || e.k === 'tiro') {
      for (const [x, y] of e.c) {
        oval(x, y, e.r, k);
        if ((e.k === 'meteoros' || (e.k === 'tiro' && !e.sv)) && k > 0.5) {
          const [X, Y] = tc(x, y),
            q = (k - 0.5) * 2;
          put4(c, 'meteoro', PT.B.el, now / 60, X - (1 - q) * 90, Y - (1 - q) * 420 - 16, {
            s: e.k === 'tiro' ? 0.8 : 1.1,
          });
        }
        if (e.k === 'tiro' && e.sv && PT.sv.get(e.sv) && PT.sv.get(e.sv).e) {
          const [a, b] = ecen(PT.sv.get(e.sv).e),
            [X, Y] = tc(x, y);
          c.fillStyle = borda(0.95);
          c.beginPath();
          c.arc(a + (X - a) * k, b + (Y - b) * k - Math.sin(k * 3.14) * 46, 6, 0, 7);
          c.fill();
        }
      }
    } else if (e.k === 'faixas')
      for (const v of e.v) {
        c.fillStyle = cor(0.16 + 0.1 * pul);
        c.fillRect(v * T, 9 * T, 8 * T, 22 * T);
        c.fillStyle = cor(0.26);
        c.fillRect(v * T, 9 * T, 8 * T, 22 * T * k);
        c.strokeStyle = borda(0.85);
        c.lineWidth = 3;
        c.strokeRect(v * T, 9 * T, 8 * T, 22 * T);
      }
    else if (e.k === 'cruz') {
      const w = (e.r * 2 + 1) * T,
        X = (e.x - e.r) * T,
        Y = (e.y - e.r) * T;
      c.fillStyle = cor(0.2 + 0.14 * pul);
      c.fillRect(0, Y, 38 * T, w);
      c.fillRect(X, 5 * T, w, 27 * T);
      c.fillStyle = cor(0.3);
      c.fillRect(e.x * T + 16 - 19 * T * k, Y, 38 * T * k, w);
    } else if (e.k === 'anel') {
      const X = bx,
        Y = by,
        r = e.r * T;
      c.fillStyle = cor(0.2 + 0.12 * pul);
      c.beginPath();
      if (!e.dentro) c.rect(0, 0, 38 * T, 32 * T);
      c.ellipse(X, Y, r, r, 0, 0, 7);
      c.fill('evenodd');
      c.strokeStyle = borda(0.95);
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(X, Y, r, r, 0, 0, 7);
      c.stroke();
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(X, Y, e.dentro ? r * k : r + (1 - k) * 260, e.dentro ? r * k : r + (1 - k) * 260, 0, 0, 7);
      c.stroke();
    } else if (e.k === 'cone')
      for (const a of e.a) {
        const R = e.r * T;
        for (const [q, al] of [
          [1, 0.17 + 0.1 * pul],
          [k, 0.28],
        ]) {
          c.fillStyle = cor(al);
          c.beginPath();
          c.moveTo(bx, by);
          c.arc(bx, by, R * q, a - e.w, a + e.w);
          c.closePath();
          c.fill();
        }
        c.strokeStyle = borda(0.9);
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(bx, by);
        c.arc(bx, by, R, a - e.w, a + e.w);
        c.closePath();
        c.stroke();
      }
    else if (e.k === 'giro') {
      const s = Math.max(0, t - e.dur) / 1000,
        a0 = e.a + e.w * s;
      for (let i = 0; i < e.n; i++) {
        const a = a0 + (i * 6.28319) / e.n,
          L = 24 * T,
          x2 = bx + Math.cos(a) * L,
          y2 = by + Math.sin(a) * L;
        c.lineCap = 'round';
        if (!vivo) {
          c.strokeStyle = cor(0.2 + 0.2 * pul);
          c.lineWidth = 2.1 * T;
          c.beginPath();
          c.moveTo(bx, by);
          c.lineTo(x2, y2);
          c.stroke();
          c.strokeStyle = borda(0.7);
          c.lineWidth = 2;
        } else {
          c.strokeStyle = `rgba(${CR},${CG},${CB},.35)`;
          c.lineWidth = 2.2 * T;
          c.beginPath();
          c.moveTo(bx, by);
          c.lineTo(x2, y2);
          c.stroke();
          c.strokeStyle = `rgba(${CR},${CG},${CB},.85)`;
          c.lineWidth = T * (1 + 0.15 * pul);
          c.beginPath();
          c.moveTo(bx, by);
          c.lineTo(x2, y2);
          c.stroke();
          c.strokeStyle = '#fffbe8';
          c.lineWidth = 9 + 4 * pul;
        }
        c.beginPath();
        c.moveTo(bx, by);
        c.lineTo(x2, y2);
        c.stroke();
        if (vivo && Math.random() < 0.7) {
          const q = rnd(4, 22) * T;
          part({
            x: bx + Math.cos(a) * q,
            y: by + Math.sin(a) * q,
            vy: -50,
            vx: rnd(-20, 20),
            life: 500,
            s0: 4,
            col: borda(1),
          });
        }
      }
    } else if (e.k === 'pocas')
      for (const [x, y] of e.c) {
        if (!vivo) {
          oval(x, y, e.r, k);
          continue;
        }
        const [X, Y] = tc(x, y),
          f = Math.min(1, (e.dur + e.viva - t) / 700);
        c.globalAlpha = f;
        for (const [q, al] of [
          [1, 0.55],
          [0.72, 0.6],
          [0.4, 0.8],
        ]) {
          c.fillStyle = q === 0.4 ? borda(al * 0.7) : `rgba(${CR},${CG},${CB},${al})`;
          c.beginPath();
          c.ellipse(
            X,
            Y,
            e.r * T * q * (1 + 0.04 * Math.sin(now / 160 + x)),
            e.r * T * 0.8 * q * (1 + 0.05 * Math.cos(now / 190 + y)),
            0,
            0,
            7,
          );
          c.fill();
        }
        c.globalAlpha = 1;
        if (Math.random() < 0.12)
          part({ x: X + rnd(-40, 40), y: Y + rnd(-20, 20), vy: -46, vx: 0, life: 700, s0: 4, col: borda(1) });
      }
    else if (e.k === 'onda') {
      for (let i = 0; i < e.n; i++) {
        const g = e.ga + i * 0.5;
        if (!vivo || t < e.dur + i * 1400) {
          c.fillStyle = 'rgba(90,255,150,.22)';
          c.beginPath();
          c.moveTo(bx, by);
          c.arc(bx, by, 25 * T, g - e.gw, g + e.gw);
          c.fill();
          continue;
        }
        const r = ((t - e.dur) / 1000 - i * 1.4) * e.v * T;
        if (r > 26 * T) continue;
        c.fillStyle = 'rgba(90,255,150,.14)';
        c.beginPath();
        c.moveTo(bx, by);
        c.arc(bx, by, 25 * T, g - e.gw, g + e.gw);
        c.fill();
        for (const [w, C] of [
          [44, `rgba(${CR},${CG},${CB},.4)`],
          [22, `rgba(${CR},${CG},${CB},.9)`],
          [7, '#fffbe8'],
        ]) {
          c.strokeStyle = C;
          c.lineWidth = w;
          c.beginPath();
          c.arc(bx, by, Math.max(1, r), g + e.gw, g + 6.283 - e.gw);
          c.stroke();
        }
      }
    } else if (e.k === 'marca')
      for (const u of e.q) {
        const q = u === OL.me ? P : OL.rp.get(u);
        if (!q) continue;
        const [X, Y] = efeet(q);
        c.fillStyle = cor(0.18 + 0.12 * pul, 255, 120, 40);
        c.beginPath();
        c.ellipse(X, Y, e.r * T, e.r * T * 0.8, 0, 0, 7);
        c.fill();
        c.strokeStyle = borda(1);
        c.lineWidth = 4;
        c.beginPath();
        c.ellipse(X, Y, e.r * T, e.r * T * 0.8, 0, -1.57, -1.57 + 6.283 * k);
        c.stroke();
      }
    else if (e.k === 'puxa') {
      const [X, Y] = tc(e.x, e.y);
      oval(e.x, e.y, e.r, k);
      c.lineWidth = 4;
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698 - now / 420;
        c.strokeStyle = `rgba(${CR},${CG},${CB},.75)`;
        c.beginPath();
        for (let q = 0; q < 12; q++) {
          const r = (e.r + 6) * T * (1 - q / 12),
            b = a + q * 0.2;
          c.lineTo(X + Math.cos(b) * r, Y + Math.sin(b) * r * 0.8);
        }
        c.stroke();
      }
      c.fillStyle = 'rgba(6,2,14,.85)';
      c.beginPath();
      c.ellipse(X, Y, 58 + 6 * pul, 46 + 5 * pul, 0, 0, 7);
      c.fill();
    } else if (e.k === 'xadrez') {
      const [x0, y0, x1, y1] = e.g,
        l = e.l;
      if (t < e.dur - 2000) {
        c.globalAlpha = 0.4;
      }
      for (let y = Math.floor(y0 / l) * l; y <= y1; y += l)
        for (let x = Math.floor(x0 / l) * l; x <= x1; x += l)
          if ((x / l + y / l) % 2 === e.s) {
            const X = Math.max(x, x0) * T,
              Y = Math.max(y, y0) * T,
              w = Math.min(x + l, x1 + 1) * T - X,
              h = Math.min(y + l, y1 + 1) * T - Y;
            c.fillStyle = cor(0.16 + 0.1 * pul + 0.2 * k);
            c.fillRect(X + 2, Y + 2, w - 4, h - 4);
            c.strokeStyle = borda(0.7);
            c.lineWidth = 2;
            c.strokeRect(X + 3, Y + 3, w - 6, h - 6);
          }
      c.globalAlpha = 1;
    } else if (e.k === 'linhas')
      for (const [x, y, a] of e.l) {
        const [X, Y] = tc(x, y),
          dx = Math.cos(a) * 44 * T,
          dy = Math.sin(a) * 44 * T;
        for (const [w, C] of [
          [2.6 * T, cor(0.18 + 0.1 * pul)],
          [2.6 * T * k, cor(0.25)],
          [2, borda(0.95)],
        ]) {
          c.strokeStyle = C;
          c.lineWidth = Math.max(1, w);
          c.beginPath();
          c.moveTo(X - dx, Y - dy);
          c.lineTo(X + dx, Y + dy);
          c.stroke();
        }
      }
    else if (e.k === 'abrigo') {
      c.fillStyle = cor(0.12 + 0.14 * k + 0.06 * pul);
      c.beginPath();
      c.rect(0, 0, 38 * T, MAP.H * T);
      for (const [x, y] of e.c) {
        const [X, Y] = tc(x, y);
        c.moveTo(X + e.r * T, Y);
        c.ellipse(X, Y, e.r * T, e.r * T * 0.8, 0, 0, 6.2832, true);
      }
      c.fill('evenodd');
      for (const [x, y] of e.c) {
        oval(x, y, e.r, 1 - k, [80, 240, 150]);
        const [X, Y] = tc(x, y);
        c.fillStyle = 'rgba(200,255,220,.35)';
        c.fillRect(X - 3, Y - 260, 6, 250);
      }
    } else if (e.k === 'juntos') {
      oval(e.x, e.y, e.r, 1 - k, [60, 150, 255]);
      const [X, Y] = tc(e.x, e.y);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.785,
          d = 120 + 14 * pul;
        c.save();
        c.translate(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8);
        c.rotate(a + Math.PI);
        c.fillStyle = '#9fd4ff';
        c.beginPath();
        c.moveTo(16, 0);
        c.lineTo(-8, -11);
        c.lineTo(-8, 11);
        c.fill();
        c.restore();
      }
    } else if (e.k === 'selos') {
      const G = [P, ...OL.rp.values()].filter(q => q && !q.dead && !q.deadT),
        need = e.nec || 1;
      for (const [x, y] of e.sel) {
        const n = G.filter(q => Math.hypot(q.x - x, (q.y - y) / 0.8) <= 2.05).length,
          ok = n >= need;
        oval(x, y, 1.8, 1 - k, ok ? [70, 230, 120] : [255, 200, 60]);
        const [X, Y] = tc(x, y);
        c.fillStyle = ok ? '#8affb0' : '#ffe08a';
        c.globalAlpha = 0.5;
        c.fillRect(X - 2, Y - 220, 4, 214);
        c.globalAlpha = 1;
      }
    }
  }
  if (typeof questChao === 'function' && PT.k === 'quest') questChao(c, tc, borda, pul);
  c.restore();
}
/* chefe gigante: 13 quadros de 320×312 (7 por linha), pé 48 px acima da base */
/* qual quadro do chefe aparece agora */
function quadroGig() {
  const an = PT.an,
    t = now - an.t0,
    f = Math.floor(now / 320) % 4;
  if (PT.morto || now < PT.nasce || PT.tonto > now) return 12;
  if (an.k === 'ergue') return t < 260 ? 4 : 5;
  if (an.k === 'soco') return t < 380 ? 6 : t < 620 ? 7 : f;
  if (an.k === 'conjura') return t < 1700 ? 8 + (Math.floor(t / 180) % 2) : f;
  return PT.cura ? 10 + (Math.floor(now / 200) % 2) : f;
}
function ondeGig(e) {
  const B = PT.B,
    z = B.z || 1,
    w = 320 * z,
    h = 312 * z;
  return {
    w,
    h,
    x: e.x * T + 32 - w / 2,
    y: (e.y + 1) * T - h + 48 * z - 6 + (B.voa ? Math.sin(now / 520) * 7 - 8 : 0),
  };
}
/* v178: o chefe refletido no piso liso. Cada quadro é virado e apagado aos poucos uma vez só */
const VIRADO = new Map();
GIG.reflexo = (c, e, a) => {
  if (!PT || !PT.B || PT.morto || now < PT.nasce + 1500 || !e.spr.img) return;
  const f = quadroGig(),
    k = PT.B.art + f,
    { w, x, y } = ondeGig(e),
    S = soLuz(e.spr.img),
    pe = S ? S.pes[f] : 298,
    cor = 96;
  let q = VIRADO.get(k);
  if (!q) {
    if (VIRADO.size > 40) VIRADO.clear();
    q = document.createElement('canvas');
    q.width = 160;
    q.height = cor / 2;
    const g = q.getContext('2d');
    g.setTransform(0.5, 0, 0, -0.5, 0, pe / 2);
    g.drawImage(e.spr.img, (f % 7) * 320, ((f / 7) | 0) * 312, 320, 312, 0, 0, 320, 312);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    const d = g.createLinearGradient(0, 0, 0, cor / 2);
    d.addColorStop(0, 'rgba(0,0,0,1)');
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 160, cor / 2);
    VIRADO.set(k, q);
  }
  const z = PT.B.z || 1,
    liso = c.imageSmoothingEnabled;
  c.globalAlpha = Math.min(0.6, a * 1.7);
  c.imageSmoothingEnabled = true;
  c.drawImage(q, x, y + (pe - 4) * z + (PT.B.voa ? 14 : 0), w, cor * z);
  c.globalAlpha = 1;
  c.imageSmoothingEnabled = liso;
};
/* olhos, cristais e brasas do chefe continuam acesos depois do escuro */
GIG.brilho = (c, e) => {
  if (!PT || !PT.B || PT.morto || now < PT.nasce || !e.spr.img) return;
  const q = soLuz(e.spr.img);
  if (!q) return;
  const f = quadroGig(),
    { w, x, y } = ondeGig(e),
    W = q.cv.width / 7,
    H = q.cv.height / 2;
  c.globalAlpha = q.a * (0.42 + 0.1 * Math.sin(now / 420)) * clamp((now - PT.nasce) / 1500, 0, 1);
  /* só a caixa do que é aceso: olho é pequeno, não precisa colar o chefe inteiro */
  const [x0, y0, x1, y1] = q.cx[f],
    k = w / W,
    a = Math.max(0, x0 - 1),
    b = Math.max(0, y0 - 1),
    lw = Math.min(W, x1 + 2) - a,
    lh = Math.min(H, y1 + 2) - b;
  if (x1 < 0) return;
  c.drawImage(q.cv, (f % 7) * W + a, ((f / 7) | 0) * H + b, lw, lh, x + a * k, y + b * k, lw * k, lh * k);
};
function drawGig(c, e) {
  if (!PT || !PT.B) return;
  const B = PT.B,
    I = e.spr.img,
    an = PT.an,
    t = now - an.t0;
  let f = [0, 1, 2, 3][Math.floor(now / 320) % 4],
    dx = 0;
  const fim = PT.morto,
    dorme = now < PT.nasce;
  if (dorme) f = 12;
  else if (PT.tonto > now) f = 12;
  else if (an.k === 'ergue') f = t < 260 ? 4 : 5;
  else if (an.k === 'soco') {
    if (t < 380) f = 6;
    else if (t < 620) f = 7;
  } else if (an.k === 'conjura') {
    if (t < 1700) f = 8 + (Math.floor(t / 180) % 2);
  } else if (PT.cura) f = 10 + (Math.floor(now / 200) % 2);
  if (f === 5) dx = rnd(-1.5, 1.5);
  const ent0 = clamp((now - PT.nasce) / 1500, 0, 1),
    z = B.z || 1,
    w = 320 * z,
    h = 312 * z,
    x = e.x * T + 32 - w / 2 + dx + (ent0 < 1 && !dorme ? rnd(-3, 3) : 0),
    y = (e.y + 1) * T - h + 48 * z - 6 + (B.voa ? Math.sin(now / 520) * 7 - 8 : 0);
  c.save();
  if (fim) {
    const k = clamp((now - fim) / 2600, 0, 1);
    c.globalAlpha = 1 - k;
    f = 12;
  } else if (dorme) c.globalAlpha = 0.55;
  c.drawImage(sombraTex(), x + 20 * z, (e.y + 1) * T - 52, w - 40 * z, 70);
  const poeF = () => c.drawImage(I, (f % 7) * 320, ((f / 7) | 0) * 312, 320, 312, x, y, w, h);
  if (dorme) {
    poeF();
    c.globalCompositeOperation = 'source-atop';
    c.restore();
    return;
  }
  poeF();
  const br = a => {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = a;
    poeF();
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  };
  if (now - e.hurtT < 90 && !fim) br(0.22);
  if (ent0 < 1) br((1 - ent0) * 0.9);
  if (gq().glow && !fim) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.2 + 0.12 * Math.sin(now / 260);
    const r = 90 + (PT.ph || 1) * 18;
    c.drawImage(brilhoTex(...B.cor), x + w / 2 - r, y + h * 0.62 - r, r * 2, r * 2);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  if (PT.esc > now) {
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = `rgba(${B.cor},.8)`;
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(x + w / 2, y + h * 0.5, w * 0.5, h * 0.46, 0, 0, 7);
    c.stroke();
    c.fillStyle = `rgba(${B.cor},.13)`;
    c.fill();
  }
  c.restore();
  if (Math.random() < 0.2 + 0.08 * (PT.ph || 1))
    part({
      x: x + rnd(0.2, 0.8) * w,
      y: y + rnd(0.3, 0.82) * h,
      vy: rnd(-50, -16),
      vx: rnd(-8, 8),
      life: rnd(700, 1300),
      s0: rnd(2, 5),
      col: `rgb(${B.cor})`,
    });
}
/* faixas pretas na entrada do chefe */
{
  const a0 = admHud;
  $set_admHud(function (c) {
    if (PT && PT.cine && now - PT.cine < 2300) {
      const k = now - PT.cine,
        h = ch_ * 0.1 * Math.min(1, k / 250, (2300 - k) / 400);
      c.fillStyle = 'rgba(0,0,0,.92)';
      c.fillRect(0, 0, cw, h);
      c.fillRect(0, ch_ - h, cw, h);
    }
    if (a0) a0(c);
  });
}
const QMAPA = {};

export {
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
  portao,
  chefeAcorda,
  QMAPA,
};
