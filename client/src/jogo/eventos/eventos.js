import '../dungeon/torre.js'; // ordem de carga
import { skinAtiva, skinUsa } from '../pets/visual-loja.js';
import { $, D4, T, cheb, esc, fmt, pick, pl, pls } from '../../core/util.js';
import { RELOGIO, sorteio } from '../../core/relogio.js';
import { calcStats, evRende } from '../../regras/atributos.js';
import { gainXp } from '../heroi/experiencia.js';
import { CH, saveAcct, ACCT, salvaJa } from '../../servicos/conta.js';
import { cloudOn, cloudFlush, api } from '../../servicos/nuvem.js';
import { statLine } from '../../regras/itens.js';
import { MONSTERS } from '../../dados/monstros.js';
import { trajeLoja } from '../../dados/torre.js';
import {
  EV_LOJA,
  EV_USO,
  EV_USO_MAX,
  evGasto,
  EV_TIPOS,
  TIT_EXTRA,
  EV_TITS,
  EV_ORDEM,
  evHora,
  EV_GN,
  evPremio,
  evTem,
  EV_PRACA,
  EV_CIDADE,
} from '../../dados/eventos.js';
import { QUIZ } from '../../dados/quiz.js';
import { FISH } from '../../dados/peixes.js';
import { P, RUN, MAP, now, dt, CITIZ, vh, camY, vw, camX, TX, $set_CITIZ } from '../../core/estado.js';
import { sfx, audioScene, MUSIC, playMusic, ACX, $set_audioScene } from '../../motor/audio.js';
import { ensureSprites } from '../../motor/carregador.js';
import { tintSheet } from '../../motor/personagem/aparencia.js';
import { poeH } from '../../motor/desenho/carimbos.js';
import {
  $set_drawFX,
  drawFX,
  $set_drawDecals,
  drawDecals,
  ecen,
  glowTex,
  rnd,
  part,
  efeet,
  shake,
  flash,
} from '../../motor/efeitos/particulas.js';
import { eShock, eColumn, ePuffs } from '../../motor/efeitos/pecas.js';
import { getCity } from '../mundo/cidades.js';
import { isBlk, pos, move, ent } from '../mundo/mapas.js';
import { refreshLook, enterCity } from '../mundo/viagem.js';
import { monSprite } from '../combate/monstros.js';
import { cosItem, cosmOf } from '../heroi/cosmeticos.js';
import {
  FISHG,
  $set_catchFish,
  catchFish,
  startFishing,
  $set_FISHG,
  $set_updFishing,
  updFishing,
  $set_startFishing,
  $set_pickFish,
  pickFish,
} from '../profissoes/pesca.js';
import { label, ctx } from '../../motor/desenho/quadro.js';
import { SCREEN, ic, log, uiCloseAll, openWin, banner, janelaFica } from '../../interface/base.js';
import { wardOf } from '../../interface/janelas/guarda-roupa.js';
import { uiFishing } from '../../interface/janelas/pesca.js';
import { admPost } from '../../adm/painel-online.js';
import { OL, olSend } from '../../rede/online.js';
import { SOC } from '../../rede/social.js';
import { PT } from '../../rede/partidas.js';
import { IV, ivC } from './invasao.js';
import { bolhaNpc } from '../mundo/vida-na-cidade.js';
import { torreFig, ganhaTitulo, torreSai } from '../dungeon/torre.js';
import { dgPreso } from '../../adm/poderes.js';
import { tpEv } from '../temporada/avisos.js';
/* =====================================================================
   EVENTOS (v68) — o que acontece na tela
   Tudo sai do relógio do servidor e do número do evento, então todos veem
   os mesmos meteoros, ladrões, perguntas e bandeiras. O jogo só manda os
   pontos (evp); o servidor junta a colocação e entrega o prêmio (evfim).
   Regras, horários e loja: js/data/eventos.js. Perguntas: js/data/quiz.js.
   ===================================================================== */
const EVT = {
  x: null,
  on: 0,
  e: null,
  p: 0,
  env: -1,
  tEnv: 0,
  top: null,
  hud: '',
  d: {},
  fim: 0,
  avis: '',
  aba: 'jogar',
  loja: 'traje',
};
const evT = () => RELOGIO.agora(),
  evWeb = () => !!(window.ONLINE && OL.on);
function evAgora(t = evT()) {
  if (EVT.x && t < EVT.x.fim + 6000) return EVT.x;
  return evHora(t);
}
const evLa = () => MAP && MAP.kind === 'city' && !MAP.inside && !MAP.arena && MAP.id === EV_CIDADE && !PT && !RUN && P;
const festaDe = () => (CH.fest = CH.fest || { s: 0, n: 0, w: {}, loja: {} });
const festaSaldo = () => {
  const T = festaDe();
  return Math.max(0, T.s - evGasto(T));
};

/* ---------- entrar e sair ---------- */
async function evEntra() {
  const e = evAgora(),
    t = evT();
  if (e.g || t >= e.fim) return log('Nenhum evento rápido agora. Veja o próximo horário em Eventos.', 'w');
  if (PT || OL.pvp || dgPreso()) return log('Termine a partida antes de ir para o evento.', 'w');
  if (RUN && RUN.d.torre) torreSai(1);
  uiCloseAll();
  if (EVT.e !== e) evZera(e);
  EVT.on = 1;
  if (!evLa()) {
    flash('#ffd45a', 0.35);
    await enterCity(EV_PRACA, EV_CIDADE);
  }
  if (!P) return;
  EVT.d.L = null;
  const T0 = EV_TIPOS[e.k];
  banner(T0.n, T0.p);
  log(`Você entrou no evento ${T0.n}.`, 'p');
  sfx('bell');
  audioScene();
  if (e.k === 'pesca') {
    const n = (MAP.nodes || []).filter(q => q.k === 'pesca').sort((a, b) => cheb(a, P) - cheb(b, P))[0];
    if (n) EVT.d.lago = n;
  }
  evHud();
}
function evZera(e) {
  evLimpa();
  Object.assign(EVT, { e, ch: CH && CH.id, p: 0, env: -1, top: null, d: {}, fim: 0 });
}
function evLimpa() {
  if (EVT.d.ent) $set_CITIZ(CITIZ.filter(c => !EVT.d.ent.includes(c)));
  const q = $('evQ');
  if (q) q.remove();
}
function evSai() {
  EVT.on = 0;
  evLimpa();
  evHud();
  audioScene();
  log('Você saiu do evento. Seus pontos continuam valendo.', 'w');
}
function evPonto(v, x, y, txt) {
  EVT.p = Math.max(0, Math.min(EV_TIPOS[EVT.e.k].max, EVT.p + v));
  if (x != null)
    TX.push({
      x,
      y,
      t: txt || (v > 0 ? '+' + v : '' + v),
      c: v > 0 ? '#ffe066' : '#ff7a7a',
      t0: now,
      big: Math.abs(v) >= 3,
    });
}

/* ---------- lugares livres da praça, iguais em todos os computadores ---------- */
function evLivres(x0, y0, x1, y1) {
  const W = MAP.W,
    viu = new Uint8Array(W * MAP.H),
    q = [EV_PRACA],
    L = [];
  viu[EV_PRACA[1] * W + EV_PRACA[0]] = 1;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    if (x >= x0 && x <= x1 && y >= y0 && y <= y1) L.push([x, y]);
    for (const [a, b] of D4) {
      const X = x + a,
        Y = y + b,
        k = Y * W + X;
      if (X < x0 - 12 || Y < y0 - 12 || X > x1 + 12 || Y > y1 + 12 || viu[k] || isBlk(X, Y)) continue;
      viu[k] = 1;
      q.push([X, Y]);
    }
  }
  return L.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
const evArea = (...a) => EVT.d.L || (EVT.d.L = evLivres(...a));

/* ---------- 1. chuva de meteoros ---------- */
const MET_MS = 620,
  MET_CAI = 1700,
  MET_FICA = 9000;
function metInfo(i) {
  const L = evArea(108, 92, 135, 115),
    id = EVT.e.id,
    r = sorteio('mv', id, i);
  return {
    p: L[Math.floor(sorteio('mp', id, i) * L.length)],
    v: r < 0.06 ? 5 : r < 0.24 ? 3 : 1,
    t: EVT.e.ini + 3000 + i * MET_MS,
  };
}
const MET_C = { 1: ['#6ad8ff', '#e8fbff'], 3: ['#ffc83a', '#fff6c8'], 5: ['#ff7ae0', '#ffffff'] };
function metPasso(t) {
  const D = EVT.d,
    k = Math.floor((t - EVT.e.ini - 3000) / MET_MS);
  D.pego = D.pego || new Set();
  D.caiu = D.caiu ?? k;
  D.V = [];
  for (let i = Math.max(0, k - Math.ceil((MET_CAI + MET_FICA) / MET_MS)); i <= k; i++) {
    const m = metInfo(i);
    m.i = i;
    m.k = t - m.t;
    if (m.k < MET_CAI + MET_FICA && !D.pego.has(i) && m.t + MET_CAI < EVT.e.fim) D.V.push(m);
  }
  for (const m of D.V) {
    if (m.k < MET_CAI) continue;
    const [x, y] = [m.p[0] * T + 16, m.p[1] * T + 20];
    if (m.i > D.caiu) {
      D.caiu = m.i;
      if (Math.abs(m.p[0] - P.x) < 15 && Math.abs(m.p[1] - P.y) < 11) {
        const C = MET_C[m.v];
        eShock(x, y, 46, 'vinganca');
        ePuffs(x, y, 6, 18, '#3a2a20', '#7a5a40');
        for (let j = 0; j < 14; j++)
          part({
            x,
            y,
            vx: rnd(-150, 150),
            vy: rnd(-190, -30),
            g: 300,
            life: rnd(400, 800),
            s0: rnd(4, 9),
            col: pick(['#ffb347', '#ff7a2f', C[0]]),
          });
        shake(3);
        if (cheb(P, { x: m.p[0], y: m.p[1] }) <= 1 && m.k < MET_CAI + 500) {
          evPonto(-2, x, y - 40, 'Ai! −2');
          flash('#ff5a2a', 0.25);
          shake(9);
          sfx('hit', 0.6);
          P.hurtT = now;
        } else sfx('hit', 0.15);
      }
    }
    if (m.k > MET_CAI + 250 && P.x === m.p[0] && P.y === m.p[1] && !P.dead) {
      D.pego.add(m.i);
      evPonto(m.v, x, y - 40);
      sfx(m.v > 1 ? 'tadaa' : 'coins', 0.5);
      for (let j = 0; j < 8; j++)
        part({
          x,
          y: y - 10,
          vx: rnd(-80, 80),
          vy: rnd(-120, -20),
          life: 500,
          s0: 6,
          col: MET_C[m.v][0],
          shape: 'spark',
        });
    }
  }
}
function metChao(c) {
  for (const m of EVT.d.V || []) {
    const x = m.p[0] * T + 16,
      y = m.p[1] * T + 22;
    if (x < camX - 60 || x > camX + vw + 60 || y < camY - 60 || y > camY + vh + 60 || EVT.d.pego.has(m.i)) continue;
    if (m.k < MET_CAI) {
      const k = m.k / MET_CAI;
      c.save();
      c.translate(x, y);
      c.scale(1, 0.55);
      c.fillStyle = `rgba(255,70,30,${0.12 + 0.28 * k})`;
      c.beginPath();
      c.arc(0, 0, 48, 0, 7);
      c.fill();
      c.strokeStyle = `rgba(255,170,80,${0.5 + 0.5 * k})`;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 48, -1.57, -1.57 + 6.283 * k);
      c.stroke();
      c.restore();
    } else {
      const f = (MET_CAI + MET_FICA - m.k) / 2000,
        C = m.v === 5 ? [`hsl(${(now / 6) % 360},95%,68%)`, '#ffffff'] : MET_C[m.v],
        b = Math.sin(now / 260 + m.i) * 2.5,
        s = 1 + m.v * 0.09;
      if (f < 1 && Math.floor(now / 110) % 2) continue;
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.75;
      c.drawImage(glowTex(MET_C[m.v][0]), x - 30 * s, y - 40 * s, 60 * s, 52 * s);
      c.restore();
      c.fillStyle = 'rgba(0,0,0,.35)';
      c.beginPath();
      c.ellipse(x, y, 9, 3.5, 0, 0, 7);
      c.fill();
      c.save();
      c.translate(x, y - 14 + b);
      c.scale(s, s);
      for (const [pts, col] of [
        [[0, -13, 8, -4, 0, 12, -8, -4], '#1a1030'],
        [[0, -11, 6.4, -3.6, 0, 9.6, -6.4, -3.6], C[0]],
        [[0, -11, 0, 9.6, -6.4, -3.6], C[1]],
      ]) {
        c.fillStyle = col;
        c.globalAlpha = col === C[1] ? 0.55 : 1;
        c.beginPath();
        for (let j = 0; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
  }
}
function metCeu(c) {
  for (const m of EVT.d.V || []) {
    if (m.k >= MET_CAI || m.k < MET_CAI * 0.35) continue;
    const k = (m.k / MET_CAI - 0.35) / 0.65,
      x1 = m.p[0] * T + 16,
      y1 = m.p[1] * T + 18,
      x = x1 + (1 - k) * 210,
      y = y1 - (1 - k) * 420,
      C = MET_C[m.v][0];
    if (x1 < camX - 260 || x1 > camX + vw + 60 || y1 < camY - 60 || y1 > camY + vh + 440) continue;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let j = 9; j >= 0; j--) {
      const s = 15 - j * 1.1,
        q = j * 11;
      c.globalAlpha = 1 - j / 10;
      c.drawImage(
        glowTex(j < 2 ? '#fff0b0' : j < 5 ? '#ff9a3a' : C),
        x + q * 0.45 - s * 1.7,
        y - q * 0.9 - s * 1.7,
        s * 3.4,
        s * 3.4,
      );
    }
    c.restore();
    c.fillStyle = '#4a2a1e';
    c.beginPath();
    c.arc(x, y, 8, 0, 7);
    c.fill();
    c.fillStyle = '#a8603a';
    c.beginPath();
    c.arc(x - 2, y - 2, 5, 0, 7);
    c.fill();
    c.fillStyle = C;
    c.beginPath();
    c.arc(x + 2, y + 2, 2.4, 0, 7);
    c.fill();
  }
}

/* ---------- 2. caça ao ladrão ---------- */
const LAD = [
  { n: 'Ladrão', v: 1, ms: 235, par: 1100 },
  { n: 'Ladrão', v: 1, ms: 225, par: 900 },
  { n: 'Ladrão Dourado', v: 3, ms: 195, par: 650, ouro: 1 },
];
const LAD_R = [
  'Ei! Meu saco!',
  'Você não viu nada!',
  'De novo, não!',
  'Socorro, guardas! Digo… sem guardas!',
  'Eu ia devolver!',
  'Assim não vale!',
];
function ladCaminho(a, b) {
  const W = MAP.W,
    prev = new Map([[a[1] * W + a[0], -1]]),
    q = [a];
  for (let i = 0; i < q.length && i < 6000; i++) {
    const [x, y] = q[i];
    if (x === b[0] && y === b[1]) {
      const L = [];
      let k = y * W + x;
      while (k !== -1) {
        L.push([k % W, (k / W) | 0]);
        k = prev.get(k);
      }
      return L.reverse();
    }
    for (const [dx, dy] of D4) {
      const X = x + dx,
        Y = y + dy,
        k = Y * W + X;
      if (prev.has(k) || isBlk(X, Y)) continue;
      prev.set(k, y * W + x);
      q.push([X, Y]);
    }
  }
  return [a, b];
}
function ladOnde(j, t) {
  const D = EVT.d,
    L = evArea(98, 88, 148, 126),
    Q = LAD[j],
    R = (D.rota =
      D.rota ||
      LAD.map((_, i) => ({ t: EVT.e.ini, de: L[Math.floor(sorteio('l0', EVT.e.id, i) * L.length)], n: 0, S: null })))[
      j
    ];
  while (!R.S || t >= R.t + (R.S.length - 1) * Q.ms + Q.par) {
    if (R.S) {
      R.t += (R.S.length - 1) * Q.ms + Q.par;
      R.de = R.S[R.S.length - 1];
    }
    let b,
      i = 0;
    do b = L[Math.floor(sorteio('l', EVT.e.id, j, R.n, i) * L.length)];
    while (++i < 12 && Math.abs(b[0] - R.de[0]) + Math.abs(b[1] - R.de[1]) < 9);
    R.n++;
    R.S = ladCaminho(R.de, b);
  }
  return R.S[Math.max(0, Math.min(R.S.length - 1, Math.floor((t - R.t) / Q.ms)))];
}
function ladPasso(t) {
  const D = EVT.d;
  if (!D.spr) {
    if (D.spr === undefined) {
      D.spr = 0;
      ensureSprites([MONSTERS.goblin.spr]).then(() => (D.spr = monSprite(MONSTERS.goblin)));
    }
    return;
  }
  D.pg = D.pg || [0, 0, 0];
  if (!D.ent || D.mapa !== MAP) {
    D.mapa = MAP;
    D.ent = LAD.map((q, j) => {
      const [x, y] = ladOnde(j, t);
      return ent({
        kind: 'c',
        lad: j,
        x,
        y,
        spr: q.ouro && D.spr.img ? { ...D.spr, img: tintSheet(D.spr.img, '#ffc83a', 0.7) } : D.spr,
        scale: 1.05,
        anim: 'slash',
        pego: D.pg[j],
      });
    });
  }
  D.ent.forEach((e, j) => {
    if (!CITIZ.includes(e)) CITIZ.push(e);
    if (e.moving && now - e.mt >= e.dur) e.moving = false;
    const q = ladOnde(j, t),
      Q = LAD[j];
    if (q[0] !== e.x || q[1] !== e.y) {
      if (cheb(e, { x: q[0], y: q[1] }) <= 2) move(e, q[0], q[1], Q.ms);
      else {
        e.x = e.fx = q[0];
        e.y = e.fy = q[1];
        e.moving = false;
      }
    }
    if (!P.dead && now > e.pego && cheb(e, P) <= 1) {
      e.pego = D.pg[j] = now + 5500;
      const [x, y] = efeet(e);
      evPonto(Q.v, x, y - 60);
      sfx(Q.ouro ? 'tadaa' : 'coins', 0.6);
      bolhaNpc(e, pick(LAD_R));
      for (let i = 0; i < 14; i++)
        part({
          x,
          y: y - 20,
          vx: rnd(-110, 110),
          vy: rnd(-200, -60),
          g: 420,
          life: 800,
          s0: 6,
          s1: 4,
          col: '#ffd166',
          shape: 'coin',
          blend: 'source-over',
        });
      ePuffs(x, y, 5, 14, '#d8d0c0', '#fff');
    }
  });
}
function ladCeu() {
  for (const e of EVT.d.ent || []) {
    const [x, y] = pos(e),
      Q = LAD[e.lad],
      livre = now > e.pego;
    label(livre ? Q.n : 'sem saco', x + 16, y - 24, livre ? (Q.ouro ? '#ffd84a' : '#ff9a8a') : '#b8b0a0');
  }
  const L = (EVT.d.ent || []).filter(e => now > e.pego).sort((a, b) => cheb(a, P) - cheb(b, P));
  if (L[0]) evSeta(L[0].x, L[0].y, '#ff9a5a');
}

/* ---------- seta em volta do herói ---------- */
function evSeta(tx, ty, cor) {
  const d = Math.hypot(tx - P.x, ty - P.y);
  if (d < 3) return;
  const [px, py] = pos(P),
    a = Math.atan2(ty - P.y, tx - P.x),
    r = 46 + Math.sin(now / 160) * 3,
    x = px + 16 + Math.cos(a) * r,
    y = py + 6 + Math.sin(a) * r * 0.8;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = '#140c06';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -11);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-8, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.moveTo(10.5, 0);
  ctx.lineTo(-5, -7.6);
  ctx.lineTo(-0.5, 0);
  ctx.lineTo(-5, 7.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  label(Math.round(d) + ' m', x, y + 20, '#ffffff');
}

/* ---------- 3. quiz do bardo ---------- */
const QZ_N = 12,
  QZ_MS = 20000,
  QZ_RESP = 14000;
function qzLista() {
  if (EVT.d.Q) return EVT.d.Q;
  const L = QUIZ.map((q, i) => [sorteio('qz', EVT.e.id, i), q])
    .sort((a, b) => a[0] - b[0])
    .slice(0, QZ_N);
  return (EVT.d.Q = L.map(([, q], n) => ({
    q: q[0],
    c: q[1],
    R: q
      .slice(1)
      .map((r, i) => [sorteio('qr', EVT.e.id, n, i), r])
      .sort((a, b) => a[0] - b[0])
      .map(z => z[1]),
  })));
}
function qzPasso(t) {
  const n = Math.floor((t - EVT.e.ini - 5000) / QZ_MS),
    D = EVT.d;
  let q = $('evQ');
  if (n < 0 || n >= QZ_N) {
    if (q && n >= QZ_N) q.remove();
    return;
  }
  const k = t - EVT.e.ini - 5000 - n * QZ_MS,
    Q = qzLista()[n];
  if (!q) {
    q = document.createElement('div');
    q.id = 'evQ';
    q.className = 'frame';
    $('hud').append(q);
  }
  if (D.n !== n) {
    D.n = n;
    D.r = null;
    D.rev = 0;
    q.innerHTML = `<div class="qzT"><small>Pergunta ${n + 1} de ${QZ_N}</small><i><u></u></i></div><h3>${esc(Q.q)}</h3><div class="qzR">${Q.R.map((r, i) => `<button data-r="${i}"><b>${'ABCD'[i]}</b>${esc(r)}</button>`).join('')}</div>`;
    sfx('bell', 0.4);
    q.querySelectorAll('button').forEach(
      b =>
        (b.onclick = () => {
          const kk = evT() - EVT.e.ini - 5000 - n * QZ_MS;
          if (D.r != null || kk > QZ_RESP) return;
          D.r = +b.dataset.r;
          D.rk = kk;
          b.classList.add('meu');
          q.querySelectorAll('button').forEach(z => (z.disabled = true));
          sfx('click', 0.5);
        }),
    );
  }
  q.querySelector('u').style.width = Math.max(0, 100 - (k / QZ_RESP) * 100) + '%';
  if (k > QZ_RESP && !D.rev) {
    D.rev = 1;
    const ok = D.r != null && Q.R[D.r] === Q.c;
    q.querySelectorAll('button').forEach((b, i) => {
      b.disabled = true;
      if (Q.R[i] === Q.c) b.classList.add('certa');
      else if (i === D.r) b.classList.add('erro');
    });
    if (ok) {
      const v = 10 + Math.round(10 * Math.max(0, 1 - D.rk / QZ_RESP)),
        [x, y] = ecen(P);
      evPonto(v, x, y - 50);
      sfx('tadaa', 0.6);
    } else sfx('evil', 0.25);
    q.querySelector('.qzT small').textContent = ok
      ? 'Certa resposta!'
      : D.r == null
        ? 'O tempo acabou'
        : 'Não foi dessa vez';
  }
}

/* ---------- 4. corrida pela cidade ---------- */
const COR_N = 14;
function corRota() {
  if (EVT.d.B) return EVT.d.B;
  const L = evArea(70, 78, 172, 146).filter(([x, y]) => [-1, 0, 1].every(a => !isBlk(x + a, y) && !isBlk(x, y + a))),
    B = [EV_PRACA];
  for (let n = 0; B.length <= COR_N && n < 400; n++) {
    const p = L[Math.floor(sorteio('cr', EVT.e.id, n) * L.length)],
      u = B[B.length - 1],
      d = Math.abs(p[0] - u[0]) + Math.abs(p[1] - u[1]);
    if (
      d < 14 ||
      d > 34 ||
      B.slice(1).some(q => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) < 10) ||
      ladCaminho(u, p).length > d * 1.7
    )
      continue;
    B.push(p);
  }
  return (EVT.d.B = B.slice(1));
}
function corPasso(t) {
  const B = corRota(),
    D = EVT.d;
  D.b = D.b || 0;
  if (D.b >= B.length || P.dead) return;
  const [x, y] = B[D.b];
  if (cheb(P, { x, y }) > 1) return;
  D.b++;
  const X = x * T + 16,
    Y = y * T + 20;
  eColumn(X, Y, 40, 200, 'precisao', { life: 500 });
  eShock(X, Y, 50, 'precisao');
  sfx(D.b === B.length ? 'levelup' : 'bell', 0.6);
  if (D.b === B.length) {
    const s = Math.max(0, Math.floor((EVT.e.fim - t) / 1000));
    evPonto(10 + s, X, Y - 60, `Chegou! +${10 + s}`);
    banner('Você terminou a corrida!', `${pls(s, 'Sobrou', 'Sobraram')} ${pl(s, 'segundo', 'segundos')}`);
  } else evPonto(10, X, Y - 60, `${D.b} de ${B.length}`);
}
function corChao(c) {
  const B = corRota(),
    b = EVT.d.b || 0;
  for (let i = b; i < Math.min(B.length, b + 2); i++) {
    const x = B[i][0] * T + 16,
      y = B[i][1] * T + 22,
      a = i === b ? 1 : 0.35,
      cor = i === b ? '#5affa0' : '#ffffff';
    c.save();
    c.globalAlpha = a;
    c.save();
    c.translate(x, y);
    c.scale(1, 0.5);
    c.strokeStyle = cor;
    c.lineWidth = 4;
    for (let j = 0; j < 3; j++) {
      const q = now / 500 + j * 2.09;
      c.beginPath();
      c.arc(0, 0, 40, q, q + 1.4);
      c.stroke();
    }
    c.globalCompositeOperation = 'lighter';
    c.drawImage(glowTex(cor), -52, -52, 104, 104);
    c.restore();
    c.restore();
  }
}
function corCeu(c) {
  const B = corRota(),
    b = EVT.d.b || 0;
  if (b >= B.length) return;
  for (let i = b; i < Math.min(B.length, b + 2); i++) {
    const x = B[i][0] * T + 16,
      y = B[i][1] * T + 22,
      w = Math.sin(now / 200) * 2.4;
    c.save();
    c.globalAlpha = i === b ? 1 : 0.45;
    c.fillStyle = '#2a1a0e';
    c.fillRect(x - 2.5, y - 62, 5, 62);
    c.fillStyle = '#c8a060';
    c.fillRect(x - 1.5, y - 61, 2, 60);
    c.fillStyle = '#0c2a1a';
    c.beginPath();
    c.moveTo(x + 1, y - 63);
    c.quadraticCurveTo(x + 16, y - 68 + w, x + 34, y - 60 + w);
    c.lineTo(x + 33, y - 39 + w);
    c.quadraticCurveTo(x + 16, y - 46 + w, x + 1, y - 40);
    c.closePath();
    c.fill();
    c.fillStyle = i === b ? '#2fc878' : '#8a9a90';
    c.beginPath();
    c.moveTo(x + 2, y - 61);
    c.quadraticCurveTo(x + 16, y - 66 + w, x + 32, y - 58 + w);
    c.lineTo(x + 31, y - 41 + w);
    c.quadraticCurveTo(x + 16, y - 48 + w, x + 2, y - 42);
    c.closePath();
    c.fill();
    c.restore();
    label('' + (i + 1), x + 17, y - 47 + w, '#ffffff', '900 13px "Nunito Sans", sans-serif');
  }
  evSeta(B[b][0], B[b][1], '#5affa0');
}

/* ---------- 5. pesca maluca ---------- */
const EV_PEIXES = [
  [30, 1, 'Bota que Canta', 'bota', 0, '#8a6a3a'],
  [24, 2, 'Sardinha de Óculos', 'sardinha', 1, '#b8c8d8'],
  [18, 2, 'Tilápia Tonta', 'tilapia', 1, '#c8d8e0'],
  [12, 4, 'Carpa de Bigode', 'carpa', 2, '#f2c94c'],
  [8, 5, 'Polvo Dançarino', 'polvo', 3, '#c58cff'],
  [5, 7, 'Salmão Astronauta', 'aurora_s', 4, '#b36bff'],
  [3, 12, 'Peixe-Rei do Festival', 'dourado', 5, '#ffd166'],
];
{
  const p0 = pickFish;
  $set_pickFish(function (c) {
    if (!evPesca()) return p0(c);
    let r = Math.random() * 100,
      q = EV_PEIXES[0];
    for (const z of EV_PEIXES) {
      r -= z[0];
      if (r <= 0) {
        q = z;
        break;
      }
    }
    const F = FISH.find(f => f.id === q[3]) || FISH[0];
    return {
      ...F,
      id: 'ev',
      ev: q[1],
      n: q[2],
      r: q[4],
      c: q[5],
      kg: [0.1, 30],
      vel: 0.7 + q[4] * 0.22,
      pulo: 0.15 + q[4] * 0.1,
      lixo: 0,
      tesouro: 0,
    };
  });
  const s0 = startFishing;
  $set_startFishing(function (n) {
    s0(n);
    if (FISHG && FISHG.f.ev) FISHG.wait = 350 + Math.random() * 700;
  });
  const u0 = updFishing;
  $set_updFishing(function () {
    const g = FISHG;
    if (g && g.f.ev) {
      if (g.st === 'reel' && g.inside) g.prog = Math.min(1, g.prog + (0.3 * dt) / 1000);
      if ((g.st === 'won' || g.st === 'lost') && now - g.t0 > 900) {
        const n = g.node;
        $set_FISHG(null);
        if (evPesca()) startFishing(n);
        else uiFishing(false);
        return;
      }
    }
    u0();
  });
  const c0 = catchFish;
  $set_catchFish(function () {
    const g = FISHG;
    if (!g.f.ev) return c0();
    g.st = 'won';
    g.t0 = now;
    g.kg = +(g.f.kg[0] + Math.random() * 30).toFixed(1);
    g.extra = `+${g.f.ev} ponto${g.f.ev > 1 ? 's' : ''}`;
    if (EVT.on && EVT.e && evT() < EVT.e.fim) {
      const [x, y] = ecen(P);
      evPonto(g.f.ev, x, y - 50, `${g.f.n} +${g.f.ev}`);
    }
    sfx(g.f.r >= 3 ? 'tadaa' : 'catch');
    uiFishing(true);
  });
}
const evPesca = () => EVT.on && EVT.e && EVT.e.k === 'pesca' && evLa() && evT() < EVT.e.fim;
function pesCeu() {
  if (FISHG) return;
  const n = EVT.d.lago;
  if (!n) return;
  if (cheb(n, P) > 3) evSeta(n.x, n.y, '#7fd3ff');
  label(
    'Pesque aqui!',
    n.x * T + 16,
    n.y * T - 6 + Math.sin(now / 250) * 3,
    '#7fd3ff',
    '800 12px "Nunito Sans", sans-serif',
  );
}

/* ---------- desenho ---------- */
const evVale = () => EVT.on && EVT.e && evLa() && evT() < EVT.e.fim && evT() >= EVT.e.ini;
{
  const d0 = drawDecals;
  $set_drawDecals(function (c) {
    d0(c);
    if (evVale()) {
      if (EVT.e.k === 'chuva') metChao(c);
      if (EVT.e.k === 'corrida') corChao(c);
    }
  });
  const f0 = drawFX;
  $set_drawFX(function (c) {
    f0(c);
    if (!evVale()) return;
    const k = EVT.e.k;
    c.save();
    if (k === 'chuva') metCeu(c);
    if (k === 'ladrao') ladCeu();
    if (k === 'corrida') corCeu(c);
    if (k === 'pesca') pesCeu();
    c.restore();
  });
  const a0 = audioScene;
  $set_audioScene(function () {
    if (ACX && SCREEN === 'game' && EVT.on && evLa() && !OL.pvp) return playMusic(MUSIC.eventos);
    a0();
  });
}

/* ---------- andamento ---------- */
const EV_PASSO = { chuva: metPasso, ladrao: ladPasso, quiz: qzPasso, corrida: corPasso, pesca() {} };
setInterval(() => {
  if (!evVale()) return;
  try {
    EV_PASSO[EVT.e.k](evT());
  } catch (e) {
    console.error('evento', e);
  }
}, 70);
setInterval(() => {
  if (SCREEN !== 'game' || !CH) return;
  /* trocou de personagem: os pontos eram do outro */
  if (EVT.e && EVT.ch !== CH.id) {
    EVT.on = 0;
    evZera(null);
    evHud();
  }
  const t = evT(),
    e = evAgora(t);
  if (!e.g && t < e.fim && t >= e.ini && EVT.avis !== e.id && P) {
    EVT.avis = e.id;
    if (EVT.e !== e && !EVT.on) {
      log(`Evento começando em Valdória: ${EV_TIPOS[e.k].n}! Clique em Eventos para participar.`, 'p');
      if (!RUN && !PT && !OL.pvp) {
        banner(EV_TIPOS[e.k].n, 'Evento começando! Clique em Eventos');
        sfx('bell');
      }
    }
  } else {
    const q = evHora(t + 2 * 60e3);
    if (q.id !== e.id && q.ini > t && EVT.avis !== 'a' + q.id && !EVT.x) {
      EVT.avis = 'a' + q.id;
      log(`Em 2 minutos: ${q.g ? EV_GN[q.k][0] : EV_TIPOS[q.k].n}.`, 'b');
    }
  }
  const b = document.querySelector('#top [data-m=eventos]');
  if (b) {
    const v = t >= e.ini && t < e.fim && !EVT.on;
    b.classList.toggle('evOn', v);
    b.querySelector('.dot').hidden = !v;
  }
  evHud();
  if (!EVT.e) return;
  if (t < EVT.e.fim) {
    if (evWeb() && EVT.p > 0 && (EVT.p !== EVT.env || now - EVT.tEnv > 7000)) {
      EVT.env = EVT.p;
      EVT.tEnv = now;
      olSend({ t: 'evp', id: EVT.e.id, p: EVT.p });
    }
  } else if (!EVT.fim) {
    EVT.fim = 1;
    const E = EVT.e,
      foi = EVT.p > 0;
    EVT.on = 0;
    evLimpa();
    evHud();
    audioScene();
    if (foi) {
      banner('Fim do evento!', `Você fez ${pl(EVT.p, 'ponto', 'pontos')}`);
      if (evWeb()) {
        if (EVT.env !== EVT.p) olSend({ t: 'evp', id: E.id, p: EVT.p });
        setTimeout(() => olSend({ t: 'evf', id: E.id }), 2600 + Math.random() * 1500);
      } else evLocalFim(E, EVT.p);
    }
  }
}, 1000);
function evHud() {
  let h = $('evH');
  if (!h) {
    h = document.createElement('div');
    h.id = 'evH';
    h.className = 'frame';
    h.hidden = true;
    h.innerHTML =
      '<div class="ev1"><b></b><i></i><button class="sbtn" aria-label="Sair do evento">Sair</button></div><div class="ev2"></div><div class="ev3"></div>';
    $('hud').append(h);
    h.querySelector('button').onclick = evSai;
  }
  if (!EVT.on || !EVT.e || !evLa()) {
    h.hidden = true;
    return;
  }
  h.hidden = false;
  const e = EVT.e,
    s = Math.max(0, Math.ceil((e.fim - evT()) / 1000));
  h.querySelector('.ev1 b').textContent = EV_TIPOS[e.k].n;
  h.querySelector('.ev1 i').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  poeH(
    h.querySelector('.ev2'),
    `<b>${EVT.p}</b> ponto${EVT.p === 1 ? '' : 's'}${EVT.top ? ` · ${EVT.top.pos}º de ${EVT.top.n}` : ''}`,
  );
  poeH(
    h.querySelector('.ev3'),
    EVT.top ? EVT.top.L.map((q, i) => `<div><span>${i + 1}. ${esc(q[0])}</span><b>${q[1]}</b></div>`).join('') : '',
  );
}

/* ---------- fim e prêmio ---------- */
export function evGanhou(fe) {
  const T = festaDe();
  T.s = fe.s;
  T.n = fe.n;
  T.w = fe.w || {};
  for (const q of EV_TITS) if (evTem(T, q)) ganhaTitulo(q[0], 'Eventos');
  festaEntrega();
}
/* v154: experiência e ouro do evento (quem calcula é o servidor). Devolve o texto do ganho */
export function evRendeu(m) {
  if (!CH || (!m.xp && !m.ouro) || (m.cid && m.cid !== CH.id)) return '';
  CH.gold = (CH.gold || 0) + (m.ouro || 0);
  gainXp(m.xp || 0);
  return `+${fmt(m.xp || 0)} XP · +${fmt(m.ouro || 0)} ouro`;
}
/* v95: os selos ficam no servidor. Se a conexão caiu no fim do evento, os pontos ficam guardados e são enviados quando ela voltar */
const EVP_LS = 'aldor-evp';
async function evTarde() {
  let q = null;
  try {
    q = JSON.parse(localStorage.getItem(EVP_LS));
  } catch (e) {}
  if (!q || !cloudOn() || !CH || q.cid !== CH.id || RELOGIO.agora() < (q.fim || 0) + 12000) return;
  try {
    const r = await api('evfim', { method: 'POST', body: q });
    localStorage.removeItem(EVP_LS);
    if (r && r.t) evRecv(r);
  } catch (e) {
    if (e.status && e.status < 500 && e.status !== 429) localStorage.removeItem(EVP_LS);
  }
}
setInterval(() => {
  if (SCREEN === 'game') evTarde();
}, 20000);
setInterval(() => {
  const e = EVT.e;
  if (e && EVT.p > 0 && CH && cloudOn() && !EVT.fim && RELOGIO.agora() < e.fim)
    try {
      localStorage.setItem(EVP_LS, JSON.stringify({ cid: CH.id, id: e.id, p: EVT.p, fim: e.fim }));
    } catch (q) {}
}, 3000); // recarregou ou caiu no meio: os pontos não se perdem
function evLocalFim(E, p) {
  if (window.ONLINE && ACCT && ACCT.online) {
    try {
      localStorage.setItem(EVP_LS, JSON.stringify({ cid: CH.id, id: E.id, p, fim: E.fim }));
    } catch (e) {}
    log('Sem conexão agora: seus pontos do evento foram guardados e o prêmio chega quando ela voltar.', 'w');
    return setTimeout(evTarde, 4000);
  }
  const T = festaDe(),
    r = evPremio(E.k, p, 1, 1);
  evRecv({
    t: 'evfim',
    id: E.id,
    k: E.k,
    p,
    pos: 1,
    n: 1,
    s: r.s,
    f: r.f,
    ...evRende(CH.lvl, EV_TIPOS[E.k].dur * Math.min(1, p / EV_TIPOS[E.k].meta)),
    L: [[CH.name, p]],
    fe: { s: T.s + r.s, n: T.n + 1, w: T.w },
  });
}
function evRecv(m) {
  /* prêmio de outro personagem da conta: ele recebe quando entrar (fichas e selos iam para quem estivesse aberto) */
  if ((m.t === 'evg' || m.t === 'evfim') && m.cid && CH && m.cid !== CH.id) return;
  if (m.t === 'evx') {
    EVT.x = m.e;
    EVT.avis = '';
    return;
  }
  if (m.t === 'evt') {
    if (EVT.e && m.id === EVT.e.id) {
      EVT.top = m;
      evHud();
    }
    return;
  }
  if (m.t === 'evg') {
    evGanhou(m.fe);
    tpEv('evento', { tag: (EVT.e && EVT.e.id) || 'ajuda' });
    const g = evRendeu(m);
    log(`Você ganhou ${m.s} Selos do Festival por ajudar.${g ? ` ${g}.` : ''}`, 'p');
    return salvaJa();
  }
  if (m.t !== 'evfim' || !CH) return;
  try {
    localStorage.removeItem(EVP_LS);
  } catch (e) {}
  CH.fichas = (CH.fichas || 0) + m.f;
  evGanhou(m.fe);
  const g = evRendeu(m);
  tpEv('evento', { tag: String(m.k) });
  salvaJa();
  sfx('tadaa');
  const T0 = EV_TIPOS[m.k];
  openWin(
    'Resultado do evento',
    `<div class="evF"><small>${T0.n}</small><b>${m.pos}º lugar</b><span>${pl(m.p, 'ponto', 'pontos')}${m.n > 1 ? ` · ${pl(m.n, 'participante', 'participantes')}` : ''}</span><div><em class="selo">✦ +${pl(m.s, 'selo', 'selos')}</em><em>${ic('ficha', 'inl')} +${pl(m.f, 'ficha', 'fichas')}</em></div>${g ? `<div><em>${g}</em></div>` : ''}</div>${m.L.length > 1 ? `<h4>Colocação</h4><div class="evL">${m.L.map((q, i) => `<div><span>${i + 1}. ${esc(q[0])}</span><b>${q[1]}</b></div>`).join('')}</div>` : ''}<div class="acts"><button class="gbtn big" data-x>Continuar</button><button class="sbtn" id="efL">Ver a loja</button></div>`,
    { cls: 'medio', after: b => (b.querySelector('#efL').onclick = () => openEventos('loja')) },
  );
}

/* ---------- janela ---------- */
const evRel = h => String(h).padStart(2, '0') + ':00',
  evDur = ms => {
    const s = Math.max(0, Math.ceil(ms / 1000)),
      h = Math.floor(s / 3600),
      m = Math.floor((s % 3600) / 60);
    return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`;
  };
/* ganchos de outros módulos para a agenda (o Viajante entra por aqui) */
const EVX = { viajante: null };
function openEventos(aba) {
  if (typeof aba === 'string') EVT.aba = aba;
  const t = evT(),
    e = evAgora(t),
    viva = t >= e.ini && t < e.fim,
    T = festaDe(),
    s = festaSaldo(),
    inf = q => (q.g ? { n: EV_GN[q.k][0], d: EV_GN[q.k][1], i: EV_GN[q.k][2], c: EV_GN[q.k][3] } : EV_TIPOS[q.k]);
  const P0 = [];
  for (let i = 1; i <= 24; i++) P0.push(evHora(t + i * 36e5));
  const px = P0[0],
    a = viva ? e : px,
    A = inf(a),
    adm = ACCT && ACCT.adm;
  const carta = (id, cor, img, n, d, tags, bt) =>
      `<button class="evC" id="${id}" style="--c:${cor}"><i>${img}</i><b>${n}</b><span>${d}</span><em>${tags.map(q => `<u>${q}</u>`).join('')}</em><strong>${bt}</strong></button>`,
    secao = (n, d, h) => `<section class="evS"><header><h4>${n}</h4><small>${d}</small></header>${h}</section>`,
    mundo = [
      IV.on ? `<p>⚔ <b>${ivC().nome}</b> está sendo invadida agora!</p>` : '',
      SOC.boss
        ? `<p>☠ <b>${esc(SOC.boss.name)}</b> está em ${esc((getCity(SOC.boss.city) || {}).nome || 'uma cidade')} agora!</p>`
        : '',
      EVX.viajante ? `<p>🧳 ${EVX.viajante()}</p>` : '',
    ].join('');
  const B = {
    jogar: () =>
      secao(
        'Evento da hora',
        'Um por hora, em Valdória',
        `<div class="evA" style="--c:${A.c}"><span class="evI">${ic(A.i)}</span><div><small>${viva ? 'Acontecendo agora' : 'Próximo, às ' + evRel(px.h)}</small><b>${A.n}</b><p>${A.d}${A.p ? ' ' + A.p : ''}</p></div><div class="evB"><i id="evTm">${viva ? 'termina em ' + evDur(e.fim - t) : 'começa em ' + evDur(px.ini - t)}</i>${viva ? `<button class="gbtn big" id="evGo">${EVT.on ? 'Voltar ao evento' : 'Participar'}</button>` : ''}</div></div>`,
      ) +
      secao(
        'A qualquer hora',
        'Escolha um e entre',
        `<div class="evCs">${carta('evMuB', '#ffa04a', '🏰', 'A Muralha', 'Dez ondas, três lados e uma chama para proteger.', ['1 a 6', '✦ 6 por dia', 'um pouco de XP e ouro'], 'Abrir')}${carta('evLbB', '#8fd06a', '🌿', 'Labirinto Vivo', 'Três selos e paredes que mudam à noite.', ['1 a 5', '✦ 6 por dia', 'um pouco de XP e ouro'], 'Abrir')}${carta('evTrB', '#ff6a8a', '🎭', 'O Traidor', 'Alguém do grupo está mentindo.', ['3 a 8', '✦ 6 por dia', 'um pouco de XP e ouro'], 'Abrir')}${carta('evSvB', '#ffb35a', '⚔', 'Arena', 'De mãos vazias. O último de pé vence.', ['1 a 10', '✦ 6 por dia', 'XP e ouro'], 'Abrir')}</div>`,
      ) +
      secao(
        'Da semana',
        'Recomeçam na segunda-feira',
        `<div class="evCs">${carta('evCoB', '#ff8a4a', '🔥', 'A Comitiva', 'Cinco etapas até o Monte Ardente.', ['1 a 6', '✦ 14 por jornada', 'um pouco de XP e ouro'], 'Abrir')}${carta('evSeB', '#ff6ae0', '☠', 'Chefe da semana', 'Sexta, sábado e domingo às 20h.', ['Todo o servidor'], 'Ver placar')}</div>`,
      ) +
      (mundo ? secao('No mundo agora', 'Vale a visita', `<div class="evM">${mundo}</div>`) : '') +
      (adm
        ? secao(
            'Começar agora',
            'Só o ADM vê',
            `<div class="acts">${EV_ORDEM.map(k => `<button class="sbtn" data-ev="${k}">${EV_TIPOS[k].n}</button>`).join('')}</div>`,
          )
        : ''),
    agenda: () => {
      const L = P0.slice(viva ? 0 : 1, 25),
        linha = q => {
          const I = inf(q);
          return `<div class="${q.g ? 'gr' : ''}" style="--c:${I.c}"><b>${evRel(q.h)}</b>${ic(I.i, 'inl')}<span>${I.n}</span></div>`;
        };
      return (
        secao(
          'Eventos grandes',
          '12h, 19h e 21h, todo dia',
          `<div class="evG">${L.filter(q => q.g)
            .map(linha)
            .join('')}</div>`,
        ) +
        secao(
          'Eventos rápidos',
          'De hora em hora, em Valdória',
          `<div class="evG">${L.filter(q => !q.g)
            .slice(0, 12)
            .map(linha)
            .join('')}</div>`,
        ) +
        '<p class="mut">Horário de Brasília.</p>'
      );
    },
    semana: () => {
      const S = SOC.sem,
        dia = q =>
          new Date(q).toLocaleString('pt-BR', {
            weekday: 'long',
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'America/Sao_Paulo',
          });
      if (!(window.ONLINE && OL.on)) return '<p class="mut">O chefe da semana só existe no jogo online.</p>';
      if (!S || Date.now() - S.em > 20000) {
        SOC.semVe = () => EVT.aba === 'semana' && document.querySelector('.evSem') && openEventos();
        olSend({ t: 'semr' });
        if (!S) return '<div class="evSem"><p class="mut">Buscando o placar…</p></div>';
      }
      return `<div class="evSem"><p>Toda semana um chefe aparece três vezes, às 20h (horário de Brasília): sexta em Vila Aurora, sábado em Porto Coral e domingo em Valdória. Todo mundo bate no mesmo chefe, e o dano dos três dias soma num placar só.</p>${S.vivo ? `<p>☠ Ele está em ${esc((getCity(S.vivo) || {}).nome || 'uma cidade')} agora!</p>` : ''}<h4>Próximas aparições</h4><div class="evG">${S.prox.map(q => `<div class="gr" style="--c:#ff6ae0"><b>${esc(dia(q[0]))}</b><span>${esc(q[1])}</span></div>`).join('')}</div><h4>Placar desta semana</h4>${S.L.length ? S.L.map((q, i) => `<div class="row"><div><b>${i + 1}. ${esc(q[0])}</b></div><span>${fmt(q[1])} de dano</span></div>`).join('') : '<p class="mut">Ninguém bateu no chefe ainda nesta semana.</p>'}${S.pos ? `<p>Você está em <b>${S.pos}º</b> de ${S.n}, com ${fmt(S.eu)} de dano.</p>` : ''}${S.ant.length ? `<h4>Semana passada</h4>${S.ant.map((q, i) => `<div class="row"><div>${i + 1}. ${esc(q[0])}</div><span>${fmt(q[1])}</span></div>`).join('')}` : ''}<p class="mut">O dano conta igual para todos os níveis. Quem ajuda a derrubar ganha selos do Festival, como nos eventos grandes. Não dá ouro, experiência nem itens.</p></div>`;
    },
    premios: () => {
      const tit = f =>
        `<div class="evP">${EV_TITS.filter(q => f(q[2]))
          .map(q => {
            const v = q[2] === 'n' ? T.n : (T.w || {})[q[2]] || 0;
            return `<div class="${v >= q[3] ? 'ok' : ''}"><b style="color:${q[1]}">${q[0]}</b><span>${TIT_EXTRA.find(z => z.n === q[0]).d}</span><span>${v >= q[3] ? '✓ seu' : `${v} de ${q[3]}`}</span></div>`;
          })
          .join('')}</div>`;
      const linha = (n, x, y) => `<div><b>${n}</b><span class="selo">${x}</span><span>${y}</span></div>`;
      return (
        secao(
          'Selos do Festival',
          'Valem na loja de eventos',
          `<div class="evP">${linha('Evento rápido', '✦ 1 a 3 por participar', 'e ' + ic('ficha', 'inl') + ' 10 a 40 fichas')}${linha('1º, 2º e 3º lugar', '✦ +3, +2 e +1', 'com 3 pessoas ou mais')}${linha('Evento grande', '✦ 4', 'além do prêmio normal')}${linha('A Muralha', '✦ 1 a 6 pela onda', 'até 6 por dia')}${linha('Labirinto Vivo', '✦ 5 por escapar', 'até 6 por dia')}${linha('O Traidor', '✦ 5 na vitória, 2 na derrota', 'até 6 por dia')}${linha('Arena de sobrevivência', '✦ 1 a 6 pela colocação', 'até 6 por dia')}${linha('A Comitiva', '✦ 2 por etapa, 6 na última', 'uma jornada por semana')}</div>`,
        ) +
        secao(
          'Títulos dos eventos rápidos',
          '',
          tit(k => !/^(sobre|trg|trt|lab|mura)$/.test(k)),
        ) +
        secao(
          'Títulos de A Muralha',
          '',
          tit(k => k === 'mura'),
        ) +
        secao(
          'Títulos do Labirinto',
          '',
          tit(k => k === 'lab'),
        ) +
        secao(
          'Títulos de O Traidor',
          '',
          tit(k => /^tr[gt]$/.test(k)),
        ) +
        secao(
          'Títulos da Arena',
          '',
          tit(k => k === 'sobre'),
        )
      );
    },
    loja: () => {
      const item = q => {
          const tem = T.loja[q.id];
          return `<div class="torI evIt${tem ? ' tem' : ''}"><canvas width="112" height="112" data-ti="${q.id}"></canvas><b>${q.n}</b><small>${q.d}</small>${tem ? `<button class="sbtn" data-us="${q.id}">${q.k === 'skin' && skinAtiva() === q.sk ? 'Tirar' : 'Usar'}</button>` : `<button class="gbtn" data-tc="${q.id}" ${s >= q.p ? '' : 'disabled'}>✦ ${fmt(q.p)}</button>`}</div>`;
        },
        uso = q => {
          const v = CH.buffs.find(z => z.n === q.n && z.until > RELOGIO.agora()),
            m = v ? Math.ceil((v.until - RELOGIO.agora()) / 60e3) : 0,
            cheio = m + q.min > EV_USO_MAX;
          return `<div class="evU"><span class="evUi">${ic(q.i)}</span><div><b>${q.n}</b><small>${Object.entries(q.b)
            .map(([k, x]) => statLine(k, x, 1))
            .join(
              ', ',
            )} · ${q.min} min</small>${m ? `<em>Ativo por mais ${m} min</em>` : ''}</div><button class="gbtn" data-cu="${q.id}" ${s >= q.p && !cheio ? '' : 'disabled'}>${cheio ? 'Cheio' : `✦ ${q.p}`}</button></div>`;
        },
        G = [
          ['traje', 'Trajes', 'Um desenho para cada classe', q => q.k === 'of'],
          ['asa', 'Asas', 'Batem de verdade nas costas do herói', q => /^asa_/.test(q.id)],
          ['aura', 'Auras', 'Em volta dos pés', q => /^aura_/.test(q.id)],
          ['chapeu', 'Chapéus e rastros', 'Na cabeça e no caminho', q => /^(ch|r)_/.test(q.id)],
          ['pet', 'Pets', 'Trocam o desenho do pet que está com você', q => q.k === 'skin'],
          ['uso', 'Consumíveis', 'Os mesmos pergaminhos e elixires do Edrin, pagos em selos', null],
        ],
        [, n, d, f] = G.find(q => q[0] === EVT.loja) || G[0];
      return (
        `<div class="evSub" role="group" aria-label="Partes da loja">${G.map(q => `<button data-lo="${q[0]}" aria-pressed="${q[0] === EVT.loja}">${q[1]}</button>`).join('')}</div>` +
        secao(
          n,
          d,
          f
            ? `<div class="torL evLj">${EV_LOJA.filter(q => f(q) && (!q.w || T.loja[q.id]))
                .sort((x, y) => x.p - y.p)
                .map(item)
                .join('')}</div>`
            : `<div class="evUs">${EV_USO.map(uso).join('')}</div>`,
        ) +
        `<p class="mut">${f ? 'Visual não dá bônus.' : `O tempo soma, até ${EV_USO_MAX / 60} horas.`} Os selos vêm só dos eventos.</p>`
      );
    },
  };
  openWin(
    'Eventos',
    `<div class="torT"><div class="tabs">${[
      ['jogar', 'sparkles', 'Jogar'],
      ['agenda', 'sands-of-time', 'Agenda'],
      ['semana', 'death-skull', 'Chefe<u> da semana</u>'],
      ['premios', 'trophy-cup', 'Prêmios'],
      ['loja', 'present', 'Loja'],
    ]
      .map(([k, i, n]) => `<button data-to="${k}" aria-pressed="${EVT.aba === k}">${ic(i, 'inl')} ${n}</button>`)
      .join('')}</div><em class="selo">✦ ${pl(fmt(s), 'selo', 'selos')}</em></div>${B[EVT.aba]()}`,
    {
      ico: 'sparkles',
      cls: 'medio',
      after: b => {
        b.querySelectorAll('[data-to]').forEach(x => (x.onclick = () => openEventos(x.dataset.to)));
        const sv = b.querySelector('#evSvB');
        if (sv) sv.onclick = () => window.openSobrevivencia();
        const tr = b.querySelector('#evTrB');
        if (tr) tr.onclick = () => window.openTraidor();
        const mu = b.querySelector('#evMuB');
        if (mu) mu.onclick = () => window.openMuralha();
        const lb = b.querySelector('#evLbB');
        if (lb) lb.onclick = () => window.openLabirinto();
        const se = b.querySelector('#evSeB');
        if (se) se.onclick = () => openEventos('semana');
        const co = b.querySelector('#evCoB');
        if (co) co.onclick = () => window.openComitiva();
        const g = b.querySelector('#evGo');
        if (g) g.onclick = () => (e.g ? evGrande(e) : evEntra());
        b.querySelectorAll('[data-ev]').forEach(
          x =>
            (x.onclick = async () => {
              if (window.ONLINE && ACCT.online)
                await admPost('evento', { act: 'ja', k: x.dataset.ev }, 'Evento começando.');
              else {
                const i = evT() + 3000;
                EVT.x = { id: 'x' + i, k: x.dataset.ev, g: 0, ini: i, fim: i + EV_TIPOS[x.dataset.ev].dur * 1000 };
              }
              setTimeout(() => openEventos('jogar'), 3300);
            }),
        );
        b.querySelectorAll('[data-ti]').forEach(c =>
          torreFig(
            c,
            EV_LOJA.find(q => q.id === c.dataset.ti),
          ),
        );
        const parte = b.querySelector('.evSub [aria-pressed=true]');
        if (parte) parte.parentNode.scrollLeft = parte.offsetLeft - 60;
        b.querySelectorAll('[data-lo]').forEach(
          x =>
            (x.onclick = () => {
              EVT.loja = x.dataset.lo;
              openEventos('loja');
            }),
        );
        b.querySelectorAll('[data-cu]').forEach(x => (x.onclick = () => usoCompra(x.dataset.cu, x)));
        b.querySelectorAll('[data-us]').forEach(
          x =>
            (x.onclick = () => {
              festaUsa(x.dataset.us);
              openEventos();
            }),
        );
        b.querySelectorAll('[data-tc]').forEach(
          x =>
            (x.onclick = () => {
              const q = EV_LOJA.find(z => z.id === x.dataset.tc);
              if (T.loja[q.id] || festaSaldo() < q.p) return;
              openWin(
                'Comprar',
                `<p>Trocar <b class="selo">✦ ${q.p}</b> por <b>${q.n}</b>?</p><div class="acts"><button class="gbtn" id="tcS">Comprar</button><button class="sbtn" id="tcN">Voltar</button></div>`,
                {
                  after: d => {
                    d.querySelector('#tcN').onclick = () => openEventos();
                    d.querySelector('#tcS').onclick = () => {
                      T.loja[q.id] = q.p;
                      festaEntrega();
                      festaUsa(q.id);
                      saveAcct();
                      sfx('tadaa', 0.6);
                      openEventos('loja');
                    };
                  },
                },
              );
            }),
        );
        if (EVT.aba === 'jogar') {
          const r = setInterval(() => {
            const m = b.querySelector('#evTm');
            if (!m || !m.isConnected) return clearInterval(r);
            const n = evT();
            if (viva !== (n >= e.ini && n < e.fim) || (!viva && evAgora(n).id !== e.id)) {
              clearInterval(r);
              return openEventos();
            }
            m.textContent = viva ? 'termina em ' + evDur(e.fim - n) : 'começa em ' + evDur(px.ini - n);
          }, 1000);
        }
      },
    },
  );
}
async function evGrande(e) {
  uiCloseAll();
  if (PT || OL.pvp || dgPreso() || (RUN && RUN.d.torre)) return log('Termine o que está fazendo antes.', 'w');
  if (e.k === 'invasao') {
    if (MAP.id !== 'aurora' || MAP.inside || RUN) await enterCity([120, 121], 'aurora');
    return;
  }
  const b = SOC.boss;
  if (!b)
    return log(evWeb() ? 'O chefe já caiu. Volte amanhã!' : 'O chefe da cidade só aparece jogando pelo site.', 'w');
  await enterCity([b.x, b.y + 5], b.city);
}
/* consumível: o servidor cobra os selos; o efeito entra na hora */
async function usoCompra(id, bt) {
  const q = EV_USO.find(z => z.id === id),
    T = festaDe();
  if (!q || festaSaldo() < q.p || bt.disabled) return;
  bt.disabled = true;
  if (window.ONLINE && ACCT && ACCT.online) {
    if (!cloudOn()) {
      bt.disabled = false;
      return log('Sem conexão agora. Tente de novo daqui a pouco.', 'w');
    }
    const dono = CH,
      fica = janelaFica();
    try {
      await cloudFlush(); // o que acabou de ser comprado precisa estar no servidor antes de gastar mais
      const r = await api('festa', { method: 'POST', body: { id: CH.id, k: id } });
      if (CH !== dono) return;
      T.g = r.g;
    } catch (e) {
      log(e.message || 'Não deu certo. Tente de novo.', 'r');
      return void (fica() && openEventos('loja'));
    }
  } else T.g = (T.g || 0) + q.p;
  const t = RELOGIO.agora(),
    v = CH.buffs.find(z => z.n === q.n && z.until > t);
  CH.buffs = CH.buffs.filter(z => z.n !== q.n);
  CH.buffs.push({ n: q.n, b: { ...q.b }, until: Math.min(t + EV_USO_MAX * 60e3, (v ? v.until : t) + q.min * 60e3) });
  calcStats(CH);
  salvaJa();
  sfx('magic');
  log(`${q.n} em uso.`, 'y');
  if (document.querySelector('.evUs')) openEventos('loja');
}
function festaEntrega() {
  const T = festaDe(),
    W = wardOf(),
    M = cosmOf(CH);
  /* prêmios de conquista entram sozinhos */
  for (const q of EV_LOJA)
    if (q.w && !T.loja[q.id] && ((T.w || {})[q.w[0]] || 0) >= q.w[1]) {
      T.loja[q.id] = 1;
      log(`Você ganhou: ${q.n}. Está no menu Cosméticos.`, 'y');
    }
  for (const q of EV_LOJA)
    if (T.loja[q.id]) {
      if (q.k === 'cos' && !M.owned.includes(q.id)) M.owned.push(q.id);
      if (q.k === 'of' && !W.o.includes(trajeLoja(q, CH.cls))) W.o.push(trajeLoja(q, CH.cls));
    }
}
function festaUsa(id) {
  const q = EV_LOJA.find(z => z.id === id);
  if (q.k === 'skin')
    return log(
      skinUsa(q.sk)
        ? skinAtiva() === q.sk
          ? `${q.n} em uso.`
          : `${q.n} guardado.`
        : 'Escolha um pet para acompanhar você e tente de novo.',
      'b',
    );
  if (q.k === 'cos') cosmOf(CH).on[cosItem(id).t] = id;
  else CH.look.of = trajeLoja(q, CH.cls);
  calcStats(CH);
  refreshLook();
  saveAcct();
  log(`${q.n} em uso.`, 'b');
}
{
  const a = document.querySelector('#top [data-m=presente], #top .tf1:last-child .tb:last-child'),
    F = [...document.querySelectorAll('#top .tf1')],
    b = document.createElement('button');
  b.className = 'tb frame';
  b.dataset.m = 'eventos';
  b.setAttribute('aria-label', 'Eventos');
  b.innerHTML = `<span data-i="sparkles">${ic('sparkles')}</span><span class="lb">Eventos</span><i class="dot" hidden></i>`;
  b.onclick = () => {
    if (CH) openEventos('jogar');
  };
  const m = F[2] && F[2].querySelector('.tb');
  if (m) m.before(b);
  else if (a) a.after(b);
}
{
  let id = null;
  setInterval(() => {
    if (CH && CH.id !== id && SCREEN === 'game' && P) {
      id = CH.id;
      if (CH.fest) festaEntrega();
    }
  }, 1500);
}

export { EVX, evRecv, festaSaldo, festaDe, evWeb, openEventos, evAgora, evT, EVT };
export function $set_evRecv(v) {
  return (evRecv = v);
}
