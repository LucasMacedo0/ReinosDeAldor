import './hoje.js'; // ordem de carga
import { $, esc, fmt, T, pick, pl } from '../../core/util.js';
import { CH, ACCT, saveAcct } from '../../servicos/conta.js';
import { api, cloudFlush } from '../../servicos/nuvem.js';
import { CLASSES } from '../../dados/classes/base.js';
import { P, RUN, now, MAP } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { TRAJE, TRAJES } from '../../dados/trajes/base.js';
import { defaultLook, miniLook, folhaDe, effLook, TINTAS } from '../../motor/personagem/aparencia.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { flash, glowTex, FX, rnd, shake, part, efeet } from '../../motor/efeitos/particulas.js';
import { f3, eShock, eColumn } from '../../motor/efeitos/pecas.js';
import { refreshLook } from '../../jogo/mundo/viagem.js';
import { cosItem, cosmOf, COSM, cosFront, cosBack } from '../../jogo/heroi/cosmeticos.js';
import { SCREEN, log, uiCloseAll, ic, openWin, janelaFica } from '../base.js';
import { alertWin } from '../entrada/personagens.js';
import { wardOf, openWardrobe } from './guarda-roupa.js';
import { OL } from '../../rede/online.js';
import { gastoNo } from '../../servicos/progresso-offline.js';
import { SOC, $set_openFriends, openFriends, needNet } from '../../rede/social.js';
import { PT } from '../../rede/partidas.js';
import { balao } from '../../jogo/mundo/vida-na-cidade.js';
/* =====================================================================
   ESTILO (v70) — tinturas, pose no perfil, efeito de vitória no duelo,
   balão de fala decorado e presente para amigo. Só aparência.
   Em uso: CH.look.tin (tinta do traje), .po (pose), .vt (vitória), .bl
   (balão) e cosm.on.ta (tinta das asas). O que é seu: CH.ward.t, .p, .v, .b
   As cores ficam em TINTAS e a pintura em tingeTraje (engine/look.js).
   ===================================================================== */
const TINTA_P = 200;
const POSES = [
  ['heroi', 'Heroica', 0],
  ['guarda', 'Em guarda', 150],
  ['magia', 'Conjurando', 250],
  ['passo', 'Em marcha', 150],
  ['descanso', 'Descansando', 200],
  ['meditar', 'Meditando', 400],
  ['triunfo', 'Triunfo', 350],
  ['levita', 'Levitando', 600],
];
const VITORIAS = [
  ['fogos', 'Fogos de Artifício', 300, '#ff7ab8'],
  ['coroa', 'Coroa de Luz', 400, '#ffd45a'],
  ['petalas', 'Chuva de Pétalas', 300, '#ff9ec8'],
  ['trovao', 'Ira do Trovão', 500, '#6ad4ff'],
  ['moedas', 'Banho de Ouro', 400, '#ffc83a'],
  ['gelo', 'Trono de Gelo', 500, '#9fe3ff'],
  ['fenix', 'Fênix', 700, '#ff7a2f'],
  ['sombra', 'Eclipse', 700, '#a070ff'],
];
/* balão: fundo de cima, fundo de baixo, borda, texto e enfeite */
const BALOES = {
  pergaminho: ['Pergaminho', 150, '#f6e4b8', '#e2c48a', '#7a5226', '#3a2410', 'rolo'],
  ouro: ['Real', 400, '#fff6d0', '#f0d078', '#a87a1c', '#3a2606', 'joia'],
  gelo: ['Gelo', 250, '#eefaff', '#b4e0f8', '#3a84b8', '#0e3450', 'pinga'],
  fogo: ['Brasa', 300, '#4a1810', '#7a2410', '#ff9a3a', '#ffe8c8', 'chama'],
  noite: ['Noite Estrelada', 350, '#1c2452', '#38286c', '#8aa0ff', '#eef0ff', 'estrela'],
  doce: ['Algodão-doce', 200, '#ffe6f4', '#ffc4e0', '#e06aa8', '#5a1a3e', 'coracao'],
  mata: ['Floresta', 200, '#eaf6d8', '#bce09a', '#3f7a34', '#16340e', 'folha'],
  vazio: ['Vazio', 500, '#160c26', '#2c1448', '#b070ff', '#f0e4ff', 'olho'],
};
function balaoEst(c, x, y, bx, by, q, h, lh, px, B) {
  const [, , a, b, bo, tx, k] = B,
    g = c.createLinearGradient(0, by, 0, by + h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  bx -= 4;
  const w = q.w + 8;
  c.lineJoin = 'round';
  c.fillStyle = g;
  c.strokeStyle = bo;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(bx, by, w, h, 7);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(x - 5, y - 0.5);
  c.lineTo(x, y + 6);
  c.lineTo(x + 5, y - 0.5);
  c.closePath();
  c.fillStyle = b;
  c.fill();
  c.beginPath();
  c.moveTo(x - 5, y);
  c.lineTo(x, y + 6);
  c.lineTo(x + 5, y);
  c.stroke();
  c.globalAlpha *= 0.4;
  c.lineWidth = 1;
  c.strokeStyle = bo;
  c.beginPath();
  c.roundRect(bx + 2.6, by + 2.6, w - 5.2, h - 5.2, 5);
  c.stroke();
  c.globalAlpha /= 0.4;
  const P0 = [
      [bx, by, 1],
      [bx + w, by, -1],
    ],
    t = now;
  for (const [X, Y, s] of P0) {
    c.save();
    c.translate(X, Y);
    c.scale(s, 1);
    c.fillStyle = bo;
    if (k === 'rolo') {
      for (const yy of [0, h]) {
        c.beginPath();
        c.arc(0, yy, 4, 0, 7);
        c.fill();
        c.fillStyle = a;
        c.beginPath();
        c.arc(0, yy, 1.8, 0, 7);
        c.fill();
        c.fillStyle = bo;
      }
    } else if (k === 'joia') {
      c.rotate(0.785);
      c.fillRect(-4.5, -4.5, 9, 9);
      c.fillStyle = '#e0304a';
      c.fillRect(-2.6, -2.6, 5.2, 5.2);
      c.fillStyle = '#ffc0c8';
      c.fillRect(-2.6, -2.6, 2, 2);
    } else if (k === 'pinga')
      for (let i = 0; i < 3; i++) {
        c.fillStyle = '#e8faff';
        c.beginPath();
        c.moveTo(4 + i * 7, h - 1);
        c.lineTo(6.5 + i * 7, h + 5 + (i % 2) * 4);
        c.lineTo(9 + i * 7, h - 1);
        c.fill();
      }
    else if (k === 'chama')
      for (let i = 0; i < 3; i++) {
        const z = 7 + 3 * Math.sin(t / 110 + i * 2 + s);
        c.fillStyle = i % 2 ? '#ffd45a' : '#ff7a2a';
        c.beginPath();
        c.moveTo(3 + i * 7, 1);
        c.quadraticCurveTo(4 + i * 7, -z * 0.6, 6.5 + i * 7, -z);
        c.quadraticCurveTo(9 + i * 7, -z * 0.4, 10 + i * 7, 1);
        c.fill();
      }
    else if (k === 'estrela') {
      c.fillStyle = '#ffe88a';
      for (const [i, j, r] of [
        [0, 0, 5.5],
        [13, -3, 2.8],
      ]) {
        const z = r * (0.8 + 0.25 * Math.sin(t / 260 + i));
        c.beginPath();
        for (let n = 0; n < 8; n++)
          c.lineTo(i + Math.cos(n * 0.785) * (n % 2 ? z * 0.35 : z), j + Math.sin(n * 0.785) * (n % 2 ? z * 0.35 : z));
        c.fill();
      }
    } else if (k === 'coracao') {
      c.fillStyle = '#ff5a94';
      const z = 1 + 0.15 * Math.sin(t / 200);
      c.scale(z, z);
      c.beginPath();
      c.moveTo(0, 5);
      c.bezierCurveTo(-9, -2, -4, -8, 0, -3);
      c.bezierCurveTo(4, -8, 9, -2, 0, 5);
      c.fill();
    } else if (k === 'folha')
      for (const [i, r] of [
        [0, -0.6],
        [5, 0.5],
      ]) {
        c.save();
        c.translate(i, 0);
        c.rotate(r + 0.1 * Math.sin(t / 400));
        c.fillStyle = i ? '#5aa040' : '#3f7a34';
        c.beginPath();
        c.ellipse(0, -4, 3, 6.4, 0, 0, 7);
        c.fill();
        c.restore();
      }
    else {
      c.beginPath();
      c.ellipse(2, 0, 6.5, 4, 0, 0, 7);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(2 + 1.6 * Math.sin(t / 700), 0, 2.2, 0, 7);
      c.fill();
    }
    c.restore();
  }
  c.fillStyle = tx;
  c.textAlign = 'center';
  c.textBaseline = 'top';
  q.L.forEach((z, i) => c.fillText(z, x, by + 5 + i * lh));
}
/* quadro da folha para cada pose do perfil */
function poseDe(k, t0) {
  const t = now;
  switch (k.slice(3)) {
    case 'heroi':
      return { row: 8 + 2, col: 0, dy: Math.sin(t / 500) * 0.6 };
    case 'guarda':
      return { row: 12 + 2, col: 3, dy: 0 };
    case 'magia':
      return { row: 6, col: 3 + (Math.floor(t / 260) % 3), dy: -1.5 + Math.sin(t / 350) * 1.5 };
    case 'passo':
      return { row: 3, col: 1 + (Math.floor(t / 110) % 8), dy: 0 };
    case 'descanso':
      return { row: 2, col: 0, dy: 9, cut: 12 };
    case 'meditar':
      return { row: 2, col: 0, dy: 1 + Math.sin(t / 600) * 3, cut: 12 };
    case 'triunfo':
      return { row: 6, col: 4, dy: -Math.abs(Math.sin(t / 260)) * 6 };
    case 'levita':
      return { row: 2, col: 0, dy: -9 + Math.sin(t / 520) * 4 };
  }
  return { row: 2, col: 0, dy: 0 };
}

/* ---------- efeitos de vitória ---------- */
function vitoriaFx(e, id) {
  if (!e) return;
  const [x, y] = efeet(e),
    H = y - 34,
    vez = (n, ms, f) => {
      for (let i = 0; i < n; i++)
        setTimeout(() => {
          if (MAP) f(i);
        }, i * ms);
    },
    P0 = (n, o) => {
      for (let i = 0; i < n; i++) part({ keep: 1, ...o(i) });
    };
  if (id === 'fogos')
    vez(9, 230, () => {
      const a = x + rnd(-90, 90),
        b = y - rnd(90, 190),
        c = pick(['#ff5a8a', '#ffd45a', '#5affa0', '#5ac8ff', '#c88aff']);
      part({ keep: 1, x, y: H, vx: (a - x) * 2.6, vy: (b - H) * 2.6, life: 380, s0: 7, col: '#fff0c0', drag: 1 });
      setTimeout(() => {
        P0(26, i => ({
          x: a,
          y: b,
          vx: Math.cos(i * 0.2417) * rnd(70, 150),
          vy: Math.sin(i * 0.2417) * rnd(70, 150),
          g: 90,
          life: rnd(700, 1200),
          s0: rnd(4, 8),
          col: i % 4 ? c : '#ffffff',
          shape: 'spark',
          drag: 0.96,
        }));
        sfx('hit', 0.15);
      }, 370);
    });
  else if (id === 'coroa') {
    eColumn(x, y, 80, 340, 'luz', { life: 1500 });
    vez(4, 200, i => eShock(x, y, 50 + i * 38, 'luz', { w: 7 }));
    f3(2600, (g, k) => {
      const b = H - 42 - 16 * Math.sin(Math.min(1, k * 3) * 1.57),
        s = 1.5 * Math.min(1, k * 5),
        a = k > 0.8 ? (1 - k) * 5 : 1;
      g.globalAlpha = a;
      g.save();
      g.translate(x, b);
      g.scale(s * Math.cos(k * 9), s);
      g.fillStyle = '#6a430c';
      g.beginPath();
      for (const [i, j] of [
        [-15, 8],
        [-17, -8],
        [-8, -1],
        [0, -14],
        [8, -1],
        [17, -8],
        [15, 8],
      ])
        g.lineTo(i, j);
      g.closePath();
      g.fill();
      g.scale(0.86, 0.82);
      g.fillStyle = '#ffd45a';
      g.beginPath();
      for (const [i, j] of [
        [-15, 8],
        [-17, -8],
        [-8, -1],
        [0, -14],
        [8, -1],
        [17, -8],
        [15, 8],
      ])
        g.lineTo(i, j);
      g.closePath();
      g.fill();
      g.fillStyle = '#fff6c8';
      g.fillRect(-14, 3, 28, 3);
      g.restore();
      g.globalAlpha = 1;
    });
  } else if (id === 'petalas')
    vez(26, 90, () =>
      P0(4, () => ({
        x: x + rnd(-110, 110),
        y: y - rnd(150, 210),
        vx: rnd(-40, 40),
        vy: rnd(45, 90),
        life: rnd(1500, 2300),
        s0: rnd(5, 9),
        s1: 5,
        col: pick(['#ff9ec8', '#ffc8dc', '#ffffff', '#ff6aa8']),
        shape: 'leaf',
        blend: 'source-over',
        rot: rnd(0, 6),
        vr: rnd(-3, 3),
        drag: 1,
      })),
    );
  else if (id === 'trovao') {
    flash('#cfe8ff', 0.4);
    vez(6, 210, i => {
      const a = x + (i % 2 ? 1 : -1) * rnd(20, 90) * (i < 5),
        L = [];
      let px = a + rnd(-30, 30);
      for (let j = 0; j <= 9; j++) L.push([j === 9 ? a : (px += rnd(-20, 20)), y - 330 + j * 36.6]);
      f3(260, (g, k) => {
        g.globalAlpha = 1 - k;
        for (const [w, c] of [
          [15, 'rgba(90,170,255,.35)'],
          [6, '#7ad4ff'],
          [2.4, '#ffffff'],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.beginPath();
          for (const [i2, j2] of L) g.lineTo(i2, j2);
          g.stroke();
        }
        g.globalAlpha = 1;
      });
      eShock(a, y, 46, 'gelo');
      shake(5);
      sfx('hit', 0.3);
    });
  } else if (id === 'moedas')
    vez(16, 110, () =>
      P0(7, () => ({
        x: x + rnd(-20, 20),
        y: H,
        vx: rnd(-130, 130),
        vy: rnd(-330, -170),
        g: 560,
        life: 1300,
        s0: 7,
        s1: 6,
        col: pick(['#ffd166', '#ffe9a0', '#e8a83a']),
        shape: 'coin',
        blend: 'source-over',
        rot: rnd(0, 6),
        vr: 8,
        drag: 1,
      })),
    );
  else if (id === 'gelo') {
    eShock(x, y, 90, 'gelo', { w: 9 });
    shake(6);
    const Q = Array.from({ length: 9 }, (_, i) => [
      (i - 4) * 17,
      46 + 46 * (1 - Math.abs(i - 4) / 5) + rnd(0, 14),
      rnd(8, 12),
    ]);
    f3(
      2600,
      (g, k) => {
        const s = Math.min(1, k * 9),
          a = k > 0.8 ? (1 - k) * 5 : 0.92;
        g.globalAlpha = a;
        for (const [dx, h, w] of Q) {
          const X = x + dx,
            Y = y - 6 - Math.abs(dx) * -0.1,
            h2 = h * s;
          for (const [m, c] of [
            [1.25, '#1a4a70'],
            [1, '#8ad4f8'],
            [0.45, '#f0fcff'],
          ]) {
            g.fillStyle = c;
            g.beginPath();
            g.moveTo(X - (w / 2) * m, Y);
            g.lineTo(X - (w / 3) * m + dx * 0.12, Y - h2 * 0.8);
            g.lineTo(X + dx * 0.2, Y - h2 * (m > 1 ? 1.05 : 1));
            g.lineTo(X + (w / 2) * m, Y);
            g.fill();
          }
        }
        g.globalAlpha = 1;
      },
      { ground: 1 },
    );
  } else if (id === 'fenix') {
    flash('#ff9a3a', 0.25);
    shake(7);
    f3(2300, (g, k) => {
      const Y = H - 10 - 130 * k * k,
        a = k > 0.75 ? (1 - k) * 4 : Math.min(1, k * 6),
        f = Math.sin(k * 26) * 0.5;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = a;
      for (const [m, c] of [
        [1.3, '#a8200a'],
        [1, '#ff6a1a'],
        [0.62, '#ffc83a'],
        [0.3, '#fff6d8'],
      ]) {
        g.fillStyle = c;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(x, Y + 8 * m);
          g.bezierCurveTo(
            x + s * 38 * m,
            Y - (46 + 40 * f) * m,
            x + s * 84 * m,
            Y - (52 + 60 * f) * m,
            x + s * 112 * m,
            Y - (14 + 72 * f) * m,
          );
          g.bezierCurveTo(x + s * 80 * m, Y - 8 * f, x + s * 46 * m, Y + 22 * m, x, Y + 18 * m);
          g.fill();
        }
        g.beginPath();
        g.ellipse(x, Y - 4, 11 * m, 27 * m, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(x - 9 * m, Y + 12);
        g.quadraticCurveTo(x + 14 * Math.sin(k * 20), Y + 60 * m, x, Y + 92 * m);
        g.quadraticCurveTo(x - 6, Y + 50 * m, x + 9 * m, Y + 12);
        g.fill();
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    });
    vez(24, 80, () =>
      P0(4, () => ({
        x: x + rnd(-60, 60),
        y: y - rnd(10, 110),
        vx: rnd(-40, 40),
        vy: rnd(-130, -40),
        life: rnd(500, 1000),
        s0: rnd(5, 11),
        col: pick(['#ff7a2f', '#ffb347', '#ffe08a']),
      })),
    );
  } else {
    FX.lit;
    f3(2400, (g, k) => {
      const r = 62 * Math.sin(Math.min(1, k * 2.4) * 1.57),
        a = k > 0.8 ? (1 - k) * 5 : 1,
        Y = H - 74;
      g.globalAlpha = a;
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 22; i++) {
        const q = (i / 22) * 6.283 + k * 3,
          l = r * (1.45 + 0.4 * Math.sin(k * 30 + i * 2));
        g.strokeStyle = i % 2 ? '#a070ff' : '#ffd8a0';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x + Math.cos(q) * r, Y + Math.sin(q) * r);
        g.lineTo(x + Math.cos(q) * l, Y + Math.sin(q) * l);
        g.stroke();
      }
      g.drawImage(glowTex('#a070ff'), x - r * 2.2, Y - r * 2.2, r * 4.4, r * 4.4);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#0a0414';
      g.beginPath();
      g.arc(x, Y, r, 0, 7);
      g.fill();
      g.strokeStyle = '#ffe8c0';
      g.lineWidth = 3;
      g.stroke();
      g.globalAlpha = 1;
    });
    flash('#2a0a4a', 0.5);
  }
  sfx('tadaa', 0.5);
}

/* ---------- janela ---------- */
const ESTI = { t: 'tinta', a: 'of', po: '', bl: '' },
  estW = () => {
    const w = wardOf();
    for (const k of 't p v b'.split(' ')) w[k] = w[k] || [];
    return w;
  };
function openEstilo(t) {
  if (t) ESTI.t = t;
  ESTI.pv = 0; // a cor que era só prévia continuava no desenho depois de trocar de aba
  const w = estW(),
    L = CH.look,
    on = cosmOf(CH).on,
    fi = CH.fichas || 0,
    bt = (meu, uso, id, p) =>
      meu
        ? `<button class="${uso ? 'sbtn' : 'gbtn'}" data-us="${id}">${uso ? 'Tirar' : 'Usar'}</button>`
        : `<button class="gbtn" data-co="${id}" ${fi >= p ? '' : 'disabled'}>${pl(fmt(p), 'ficha', 'fichas')}</button>`;
  const B = {
    tinta: () => {
      const at = ESTI.a === 'of' ? L.tin | 0 : on.ta | 0;
      return `<div class="estT"><canvas id="esP" width="256" height="256"></canvas><div><div class="chips"><button data-ea="of" aria-pressed="${ESTI.a === 'of'}">Traje</button><button data-ea="asas" aria-pressed="${ESTI.a === 'asas'}">Asas</button></div>${ESTI.a === 'of' && !L.of ? '<p class="mut">Vista um traje primeiro. A roupa da classe muda de cor em Rosto, cabelo e cores.</p>' : ESTI.a === 'asas' && !on.asas ? '<p class="mut">Coloque umas asas primeiro.</p>' : ''}<div class="estC"><button data-ti="0" class="${at ? '' : 'on'}"><i class="orig"></i><b>Original</b><small>grátis</small></button>${TINTAS.map((q, i) => (i ? `<button data-ti="${i}" class="${at === i ? 'on' : ''}"><i style="background:hsl(${q[1]},${75 * Math.min(1, q[2])}%,${50 * q[3]}%)"></i><b>${q[0]}</b><small>${w.t.includes(i) ? 'sua' : TINTA_P + ' fichas'}</small></button>` : '')).join('')}</div><p class="mut">Cada tinta é comprada uma vez e serve para todos os trajes e asas. Só a cor principal muda: ouro e brilhos continuam.</p></div></div>`;
    },
    pose: () =>
      `<p class="mut">É como você aparece quando alguém clica em Inspecionar.</p><div class="estG">${POSES.map(([k, n, p]) => `<div class="${L.po === k ? 'on' : ''}"><canvas width="128" height="128" data-po="${k}"></canvas><b>${n}</b>${bt(!p || w.p.includes(k), L.po === k, k, p)}</div>`).join('')}</div>`,
    vitoria: () =>
      `<p class="mut">Toca quando você vence um duelo. Todos por perto veem.</p><div class="estG">${VITORIAS.map(([k, n, p, c]) => `<div class="${L.vt === k ? 'on' : ''}"><i class="estV" style="--c:${c}"></i><b>${n}</b>${bt(w.v.includes(k), L.vt === k, k, p)}<button class="sbtn" data-ve="${k}">Ver</button></div>`).join('')}</div>`,
    balao: () =>
      `<p class="mut">Muda o balão das suas falas no chat para todos.</p><div class="estG">${Object.entries(BALOES)
        .map(
          ([k, q]) =>
            `<div class="${L.bl === k ? 'on' : ''}"><canvas width="336" height="136" data-bl="${k}"></canvas><b>${q[0]}</b>${bt(w.b.includes(k), L.bl === k, k, q[1])}</div>`,
        )
        .join('')}</div>`,
  };
  openWin(
    'Estilo',
    `<div class="torT"><div class="tabs">${[
      ['tinta', 'Tinturas'],
      ['pose', 'Pose do perfil'],
      ['vitoria', 'Vitória'],
      ['balao', 'Balão de fala'],
    ]
      .map(([k, n]) => `<button data-et="${k}" aria-pressed="${ESTI.t === k}">${n}</button>`)
      .join(
        '',
      )}</div><em class="fch">${ic('ficha', 'inl')} ${pl(fmt(fi), 'ficha', 'fichas')}</em></div>${B[ESTI.t]()}<div class="acts"><button class="sbtn" id="esG">Guarda-roupa</button></div>`,
    {
      ico: 'sparkles',
      cls: 'grande',
      id: 'estilo',
      after: b => {
        const K = { pose: ['p', 'po', POSES], vitoria: ['v', 'vt', VITORIAS], balao: ['b', 'bl', null] }[ESTI.t],
          salva = () => {
            refreshLook();
            saveAcct();
            openEstilo();
          },
          paga = p => {
            if ((CH.fichas || 0) < p) return 0;
            CH.fichas -= p;
            sfx('tadaa', 0.5);
            return 1;
          };
        b.querySelector('#esG').onclick = () => openWardrobe();
        b.querySelectorAll('[data-et]').forEach(x => (x.onclick = () => openEstilo(x.dataset.et)));
        b.querySelectorAll('[data-ea]').forEach(
          x =>
            (x.onclick = () => {
              ESTI.a = x.dataset.ea;
              openEstilo();
            }),
        );
        b.querySelectorAll('[data-us]').forEach(
          x =>
            (x.onclick = () => {
              L[K[1]] = L[K[1]] === x.dataset.us ? '' : x.dataset.us;
              salva();
            }),
        );
        b.querySelectorAll('[data-co]').forEach(
          x =>
            (x.onclick = () => {
              const id = x.dataset.co,
                p = ESTI.t === 'balao' ? BALOES[id][1] : K[2].find(q => q[0] === id)[2];
              if (!paga(p)) return;
              w[K[0]].push(id);
              L[K[1]] = id;
              salva();
            }),
        );
        b.querySelectorAll('[data-ve]').forEach(
          x =>
            (x.onclick = () => {
              uiCloseAll();
              setTimeout(() => vitoriaFx(P, x.dataset.ve), 250);
              setTimeout(() => {
                if ($('win').hidden) openEstilo('vitoria');
              }, 3400);
            }),
        );
        b.querySelectorAll('[data-ti]').forEach(
          x =>
            (x.onclick = () => {
              const i = +x.dataset.ti;
              if (i && !w.t.includes(i)) {
                if (x.dataset.ok !== '1') {
                  x.dataset.ok = '1';
                  x.querySelector('small').textContent = 'comprar?';
                  ESTI.pv = i;
                  return;
                }
                if (!paga(TINTA_P)) return log('Faltam fichas.', 'r');
                w.t.push(i);
              }
              ESTI.pv = 0;
              if (ESTI.a === 'of') L.tin = i;
              else on.ta = i;
              salva();
            }),
        );
        const pv = b.querySelector('#esP');
        if (pv)
          estiloPrevia(
            pv,
            () => {
              const i = ESTI.pv;
              return {
                look: { ...effLook(), ...(i && ESTI.a === 'of' ? { tin: i } : {}) },
                cos: { ...on, ...(i && ESTI.a === 'asas' ? { ta: i } : {}) },
              };
            },
            3.6,
          );
        b.querySelectorAll('[data-po]').forEach(c =>
          estiloPrevia(c, () => ({ look: effLook(), cos: {}, pose: 'po_' + c.dataset.po }), 1.8),
        );
        b.querySelectorAll('[data-bl]').forEach(c => {
          const l = () => {
            if (!c.isConnected) return;
            const g = c.getContext('2d');
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.clearRect(0, 0, 336, 136);
            g.setTransform(2, 0, 0, 2, 0, 0);
            balao(g, 84, 48, 'Quem vem comigo?', 1, 12, 150, c.dataset.bl);
            requestAnimationFrame(l);
          };
          l();
        });
      },
    },
  );
}
function estiloPrevia(c, f, mk) {
  const l = () => {
    if (!c.isConnected) return;
    const q = f(),
      W = c.width,
      g = c.getContext('2d');
    let im = folhaDe(CH.cls, q.look);
    if (!im._ok && c._im) im = c._im;
    else c._im = im;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, W);
    g.imageSmoothingEnabled = false;
    g.setTransform(mk, 0, 0, mk, 0, 0);
    const e = {
        kind: 'p',
        eu: 1,
        spr: { type: 'lpc', img: im },
        dir: q.pose ? 0 : [0, 3, 1, 2][Math.floor(now / 1600) % 4],
        moving: false,
        atkT: -9e3,
        hurtT: -9e3,
        scale: 1,
        ph: 0,
        cos: q.cos,
        anim: 'slash',
        pv: 1,
        lookPv: q.look,
        emo: q.pose ? { k: q.pose, t0: 0, end: 9e15 } : null,
      },
      X = W / mk / 2 - 16,
      Y = W / mk - 7 - T;
    cosBack(g, e, X, Y);
    drawSprite(g, e, X, Y);
    cosFront(g, e, X, Y);
    requestAnimationFrame(l);
  };
  l();
}

/* ---------- PRESENTE PARA AMIGO ---------- */
const PRES = { L: [], tab: 'of' };
const presNome = q => (q.tipo === 'of' ? (TRAJE[q.item] || {}).n || 'Traje' : (cosItem(q.item) || {}).n || 'Visual');
async function openPresentear(f) {
  if (!needNet()) return;
  openWin('Presentear', '<p class="mut">Carregando…</p>');
  const fica = janelaFica();
  let d;
  try {
    saveAcct();
    await cloudFlush().catch(() => {});
    d = await api('presentes?para=' + f.id);
  } catch (e) {
    return fica() && alertWin(esc(e.message));
  }
  if (!fica()) return;
  const tela = () => {
    const fi = CH.fichas || 0,
      tem = new Set(d.tem),
      L =
        PRES.tab === 'of'
          ? TRAJES.filter(t => t.cls === d.cls && t.p && t.tipo !== 'npc' && t.id in d.precos.of).map(t => [
              t.id,
              t.n,
              d.precos.of[t.id],
            ])
          : COSM.filter(c => c.t === PRES.tab && c.id in d.precos.cos).map(c => [c.id, c.n, d.precos.cos[c.id]]);
    openWin(
      'Presentear ' + esc(d.nome),
      `<p>${esc(d.nome)} é ${(CLASSES[d.cls] || {}).nome || 'herói'}. Você tem <b>${pl(fmt(fi), 'ficha', 'fichas')}</b>.</p><div class="tabs">${[
        ['of', 'Trajes'],
        ['asas', 'Asas'],
        ['aura', 'Auras'],
        ['chapeu', 'Chapéus'],
        ['rastro', 'Rastros'],
      ]
        .map(([k, n]) => `<button data-pt="${k}" aria-pressed="${PRES.tab === k}">${n}</button>`)
        .join(
          '',
        )}</div><div class="estG pres">${L.map(([id, n, p]) => `<div>${PRES.tab === 'of' ? `<canvas width="96" height="96" data-pm="${id}"></canvas>` : ''}<b>${n}</b>${tem.has(id) ? '<span class="mut">já tem</span>' : `<button class="gbtn" data-pd="${id}" ${fi >= p ? '' : 'disabled'}>${pl(fmt(p), 'ficha', 'fichas')}</button>`}</div>`).join('')}</div>`,
      {
        cls: 'grande',
        ico: 'present',
        after: b => {
          b.querySelectorAll('[data-pt]').forEach(
            x =>
              (x.onclick = () => {
                PRES.tab = x.dataset.pt;
                tela();
              }),
          );
          b.querySelectorAll('[data-pm]').forEach(c => {
            const m = miniLook(d.cls, { ...defaultLook(d.cls), of: c.dataset.pm });
            m.pronto.then(() => {
              if (c.isConnected) {
                const g = c.getContext('2d');
                g.imageSmoothingEnabled = false;
                g.drawImage(m, 0, 0, 96, 96);
              }
            });
          });
          b.querySelectorAll('[data-pd]').forEach(
            x =>
              (x.onclick = async () => {
                if (x.dataset.ok !== '1') {
                  x.dataset.ok = '1';
                  x.textContent = 'Enviar mesmo?';
                  return;
                }
                x.disabled = true;
                const id = x.dataset.pd,
                  tipo = PRES.tab === 'of' ? 'of' : 'cos';
                const dono = CH,
                  ficou = janelaFica();
                try {
                  const r = await api('presentes', {
                    method: 'POST',
                    body: { a: 'manda', para: f.id, tipo, item: id, eu: CH.id },
                  });
                  if (CH !== dono) return;
                  CH.fichas = Math.max(0, (CH.fichas || 0) - r.p);
                  gastoNo(r.cn);
                  saveAcct();
                  d.tem.push(id);
                  sfx('tadaa');
                  log(`Presente enviado para ${d.nome}: ${presNome({ tipo, item: id })}.`, 'p');
                  if (ficou()) tela();
                } catch (e) {
                  alertWin(esc(e.message));
                }
              }),
          );
        },
      },
    );
  };
  tela();
}
function presRecv(m) {
  log(`${m.de} mandou um presente para você!`, 'p');
  sfx('bell');
  presBusca();
}
async function presBusca() {
  if (!(window.ONLINE && ACCT && ACCT.online && CH)) return;
  try {
    PRES.L = (await api('presentes')).L;
  } catch (e) {
    return;
  }
  if (PRES.L.length && !RUN && !PT && !OL.pvp && $('win').hidden) presAbre();
}
function presAbre() {
  /* um traje de outra classe na frente da fila escondia todos os outros presentes */
  const serve = z => z.tipo !== 'of' || !TRAJE[z.item] || TRAJE[z.item].cls === CH.cls,
    q = PRES.L.find(serve) || PRES.L[0];
  if (!q) return;
  openWin(
    'Você ganhou um presente!',
    `<div class="presA"><span>${ic('present')}</span><p><b>${esc(q.de)}</b> mandou <b class="gold">${esc(presNome(q))}</b>${q.tipo === 'of' ? ` <small>(traje de ${(CLASSES[(TRAJE[q.item] || {}).cls] || {}).nome})</small>` : ''}.</p></div><div class="acts"><button class="gbtn big" id="prS">Abrir</button><button class="sbtn" data-x>Depois</button></div>`,
    {
      ico: 'present',
      after: b =>
        (b.querySelector('#prS').onclick = async e => {
          const bt = e.currentTarget,
            dono = CH,
            t = TRAJE[q.item];
          if (q.tipo === 'of' && t && t.cls !== CH.cls)
            return alertWin(
              `Este traje é de ${(CLASSES[t.cls] || {}).nome}. Entre com um herói dessa classe para abrir.`,
            );
          if (bt.disabled) return;
          bt.disabled = true;
          try {
            await api('presentes', { method: 'POST', body: { a: 'abre', id: q.id, eu: CH.id } });
          } catch (e) {
            return alertWin(esc(e.message));
          }
          if (CH !== dono) return;
          const w = wardOf(),
            M = cosmOf(CH);
          if (q.tipo === 'of') {
            if (!w.o.includes(q.item)) w.o.push(q.item);
            CH.look.of = q.item;
          } else {
            if (!M.owned.includes(q.item)) M.owned.push(q.item);
            M.on[cosItem(q.item).t] = q.item;
            CH.look.cosHat = !!M.on.chapeu;
          }
          refreshLook();
          saveAcct();
          PRES.L = PRES.L.filter(z => z !== q);
          uiCloseAll();
          vitoriaFx(P, 'petalas');
          log(`${presNome(q)} é seu! Presente de ${q.de}.`, 'p');
          setTimeout(() => PRES.L.length && $('win').hidden && presAbre(), 2600);
        }),
    },
  );
}
{
  const f0 = openFriends;
  $set_openFriends(async function () {
    await f0();
    if (!SOC.fr) return;
    for (const x of document.querySelectorAll('#winB [data-fd]')) {
      const f = SOC.fr.find(q => q.id === +x.dataset.fd && q.st);
      if (!f) continue;
      const b = document.createElement('button');
      b.className = 'sbtn';
      b.textContent = 'Presentear';
      b.onclick = () => openPresentear(f);
      x.before(b);
    }
  });
}
{
  let id = null;
  setInterval(() => {
    if (CH && CH.id !== id && SCREEN === 'game' && P && window.ONLINE && ACCT.online) {
      id = CH.id;
      setTimeout(presBusca, 6000);
    }
  }, 2000);
}

export { openEstilo, vitoriaFx, presRecv, poseDe, BALOES, balaoEst };
