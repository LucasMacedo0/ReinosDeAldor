/* O LABIRINTO VIVO (v152): a janela, o labirinto na tela, o convite do grupo e o resultado. O servidor decide tudo e só
   manda as casas que o grupo já viu. Sem internet, o aparelho roda as mesmas regras, sem prêmio e sem placar. */
import { held } from '../heroi/movimento.js';
import './labirinto-arte.js'; // ordem de carga
import { esc, $, pl } from '../../core/util.js';
import { CH, salvaJa } from '../../servicos/conta.js';
import { now, RUN } from '../../core/estado.js';
import { openWin, uiCloseAll, log } from '../../interface/base.js';
import { OL, olSend } from '../../rede/online.js';
import { effLook } from '../../motor/personagem/aparencia.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { ensureSprites } from '../../motor/carregador.js';
import { MONSTERS } from '../../dados/monstros.js';
import { monSprite } from '../combate/monstros.js';
import { LuzGrande, escuroNaTela, textoPronto } from '../../motor/desenho/carimbos.js';
import { drawObj, objBox, objSrc } from '../../motor/desenho/objetos.js';
import { flames, gq } from '../../motor/desenho/quadro.js';
import { Compasso, Nitidez, Previsao, horaDeMandar, rumo, segueCam, sumiu } from './fluidez.js';
import { glowTex } from '../../motor/efeitos/particulas.js';
import { ligaTela } from '../../motor/desenho/ajustes-safari.js';
import { sfx } from '../../motor/audio.js';
import { EV_LOJA, EV_TITS } from '../../dados/eventos.js';
import { evGanhou, evRendeu } from './eventos.js';
import { fecha as fechaArena, pessoa, svLuta } from './sobrevivencia.js';
import { svLuzes, svPeca } from './sobrevivencia-arte.js';
import {
  lbEspinhos,
  lbFrente,
  lbFundo,
  lbPalco,
  lbParede,
  lbPortal,
  lbSelo,
  lbSolta,
  lbSuja,
} from './labirinto-arte.js';
import {
  AGUAS,
  AREAS,
  CENTRO,
  ENTRADA,
  ESP,
  ESPINHOS,
  ESTATUAS,
  FOGOS,
  LADOS,
  LB,
  SELOS_LB,
  abertoSempre,
  areaDe,
  casaDe,
  espinho,
  fixo,
  meioCasa,
  pino,
  vao,
} from '../../compartilhado/labirinto-mapa.js';
import { SV } from '../../compartilhado/sobrevivencia-motor.js';
import { LV, Labirinto } from '../../compartilhado/labirinto-motor.js';

const T = 32,
  EST = { info: null, at: 0, jogo: null, pedido: null, sala: null },
  online = () => !!(window.ONLINE && OL.on),
  relogio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`,
  /* desenho de cada bicho */
  BICHO = {
    bicho: { entrada: 'ratazana', jardim: 'javali', ruinas: 'sapo', raizes: 'morcego', centro: 'ratazana' },
    fera: ['lobo_alfa', 'minotauro'],
    guarda: 'troll',
  },
  chaveDe = (m, x, y) =>
    m.tipo === 'bicho'
      ? BICHO.bicho[areaDe(x, y)]
      : m.tipo === 'fera'
        ? BICHO.fera[m.id % 2]
        : m.tipo === 'guarda'
          ? BICHO.guarda
          : 'esqueleto',
  EST_COR = ['#ff8a7a', '#ffe07a', '#8ae0ff', '#c8a0ff'];

/* ---------- janela ---------- */
export function openLabirinto() {
  if (online() && Date.now() - EST.at > 1500) olSend({ t: 'lb', k: 'quero' });
  const I = EST.info,
    w = (CH.fest && CH.fest.w) || {},
    S = EST.sala,
    n = w.lab || 0,
    meu = S && S.L.find(q => q[0] === OL.id),
    linha = L =>
      L.length
        ? L.slice(0, 5)
            .map(
              (q, i) =>
                `<li class="${q[2] ? 'eu' : ''}"><b>${i + 1}</b><span>${esc(q[0].join(', '))}</span><em>${relogio(q[1] / 1000)}</em></li>`,
            )
            .join('')
        : '<li class="mut">Ninguém escapou ainda.</li>',
    st = !online()
      ? '<p class="mut">Sem internet você pode treinar, mas não vale prêmio nem placar.</p><button class="gbtn big" id="lbSo">Treinar sozinho</button>'
      : S
        ? `<p><b>Chamando o grupo…</b> <i class="sv-conta" id="lbConta">${relogio(Math.max(0, (S.em - (Date.now() - S.at)) / 1000))}</i></p><div class="lb-turma">${S.L.map(q => `<span class="${q[2] ? 'on' : ''}">${esc(q[1])}${q[2] ? ' ✓' : ''}</span>`).join('')}</div><div class="acts">${
            meu && !meu[2] ? '<button class="gbtn" id="lbVou">Vou junto</button>' : ''
          }${S.dono === OL.id ? '<button class="gbtn" id="lbJa">Começar agora</button>' : ''}<button class="sbtn" id="lbNao">Desistir</button></div>`
        : `<div class="acts lb-ir"><button class="gbtn big" id="lbSo">Ir sozinho</button><button class="${I && I.grupo > 1 ? 'gbtn' : 'sbtn'} big" id="lbGr" ${I && I.grupo > 1 ? '' : 'disabled'}>Ir com o grupo${I && I.grupo > 1 ? ` (${Math.min(LV.max, I.grupo)})` : ''}</button></div>${I && I.grupo < 2 ? '<p class="mut">Para ir junto, convide os amigos para o seu grupo.</p>' : ''}`;
  openWin(
    'Labirinto Vivo',
    `<div class="sv-jan lb-jan">
      <div class="sv-col">
        <div class="sv-capa"><canvas width="720" height="300" id="lbCapa"></canvas><p>Três selos, uma saída e paredes que mudam quando anoitece.</p></div>
        <div class="sv-est on tr-est">${st}</div>
        ${I && online() ? `<p class="sv-dia">✦ Selos de hoje: <b>${Math.min(LV.selosDia, I.hoje || 0)} de ${LV.selosDia}</b></p>` : ''}
        ${I && online() ? `<div class="lb-pl"><div><h4>Sozinho</h4><ol>${linha(I.s)}</ol></div><div><h4>Em grupo</h4><ol>${linha(I.g)}</ol></div></div><p class="mut">Melhores tempos da semana. Recomeça na segunda-feira.</p>` : ''}
      </div>
      <div class="sv-col">
        <h4>Como funciona</h4>
        <ul class="sv-regras"><li>Pegue os <b>3 selos</b>, um em cada área, e leve ao coração do labirinto.</li><li><b>De dia</b>, explore. Quando o sino tocar, procure uma <b>fogueira</b>.</li><li><b>À noite</b> as paredes mudam e as feras saem. Elas não entram na luz da fogueira.</li><li>Cada fogueira protege por uma noite e depois se apaga.</li><li>Com os 3 selos no centro, aguente ${LV.abre / 1000} segundos até o portal abrir.</li></ul>
        <table class="sv-tab"><tr><th>Jogadores</th><td>1 a ${LV.max}</td></tr><tr><th>Tempo</th><td>até ${LV.limite / 60e3} minutos</td></tr><tr><th>Força</th><td>igual para todos, o equipamento não conta</td></tr><tr><th>Prêmio</th><td>✦ ${LV.selosVence} por escapar, ✦ ${LV.selosPerde} se soltar um selo e não sair</td></tr></table>
        <h4>Conquistas</h4>
        <div class="sv-tits tr-tits">${EV_TITS.filter(q => q[2] === 'lab')
          .map(
            q =>
              `<div class="${n >= q[3] ? 'ok' : ''}"><b style="color:${q[1]}">${q[0]}</b><span>${n >= q[3] ? '✓ seu' : `${n} de ${pl(q[3], 'fuga', 'fugas')}`}</span></div>`,
          )
          .join('')}${EV_LOJA.filter(q => q.w && q.w[0] === 'lab')
          .map(
            q =>
              `<div class="${n >= q.w[1] ? 'ok' : ''}"><b style="color:#9fe8b0">${q.n}</b><span>${n >= q.w[1] ? '✓ sua' : `${n} de ${pl(q.w[1], 'fuga', 'fugas')}`}</span></div>`,
          )
          .join('')}</div>
      </div></div>`,
    {
      ico: 'sparkles',
      cls: 'medio sv-win',
      after: b => {
        capa(b.querySelector('#lbCapa'));
        const liga = (id, f) => {
          const x = b.querySelector(id);
          if (x) x.onclick = f;
        };
        liga('#lbSo', () => {
          if (RUN) return log('Saia da dungeon para entrar no labirinto.', 'b');
          online() ? olSend({ t: 'lb', k: 'so' }) : treino();
        });
        liga('#lbGr', () => {
          if (RUN) return log('Saia da dungeon para entrar no labirinto.', 'b');
          olSend({ t: 'lb', k: 'grupo' });
        });
        liga('#lbVou', () => olSend({ t: 'lb', k: 'vou' }));
        liga('#lbJa', () => olSend({ t: 'lb', k: 'ja' }));
        liga('#lbNao', () => olSend({ t: 'lb', k: 'nao' }));
      },
    },
  );
}
const naJanela = () => !$('win').hidden && $('winB').querySelector('.lb-jan');
let CARTAZ = null;
function capa(c) {
  const g = c.getContext('2d');
  if (!CARTAZ) {
    CARTAZ = document.createElement('canvas');
    CARTAZ.width = c.width;
    CARTAZ.height = c.height;
    const q = CARTAZ.getContext('2d'),
      z = 0.86,
      m = new Labirinto(2024),
      vw = c.width / z,
      vh = c.height / z,
      ox = CENTRO.x * T - vw / 2,
      oy = (CENTRO.y - 0.9) * T - vh / 2,
      p = lbPalco();
    m.gera();
    const par = (x, y) => x >= 0 && y >= 0 && x < LB.W && y < LB.H && m.par[x + y * LB.W] === 1;
    lbFundo(q, p, z, ox, oy, vw, vh, par);
    lbPortal(q, 0, 0);
    svLuzes(q, p, ox, oy, vw, vh);
    q.setTransform(1, 0, 0, 1, 0, 0);
    const d = q.createRadialGradient(360, 150, 70, 360, 150, 400);
    d.addColorStop(0, 'rgba(8,12,6,0)');
    d.addColorStop(1, 'rgba(6,10,8,.88)');
    q.fillStyle = d;
    q.fillRect(0, 0, 720, 300);
    if (!EST.jogo) lbSolta();
  }
  g.drawImage(CARTAZ, 0, 0);
}
setInterval(() => {
  const S = EST.sala;
  if (S) {
    const i = document.getElementById('lbConta');
    if (i) i.textContent = relogio(Math.max(0, (S.em - (Date.now() - S.at)) / 1000));
    if (Date.now() - S.at > S.em + 4000) EST.sala = null;
  }
  if (online() && CH && OL.ws && OL.ws.readyState === 1 && EST.pedido !== OL.ws) {
    EST.pedido = OL.ws;
    setTimeout(() => olSend({ t: 'lb', k: 'quero' }), 3900);
  }
}, 500);

/* ---------- a partida ---------- */
function monta(d) {
  fecha();
  fechaArena();
  uiCloseAll();
  EST.sala = null;
  const aviso = document.getElementById('lbAviso');
  if (aviso) aviso.remove();
  const el = document.createElement('div');
  el.id = 'lb';
  el.innerHTML = `<canvas id="lbC"></canvas>
    <div class="lb-topo"><span id="lbFase"></span><span id="lbSel"></span></div>
    <div id="lbObj"></div>
    <button class="sv-sair sbtn" id="lbSair">Sair</button>
    <canvas id="lbMini" width="${LB.W * 3}" height="${LB.H * 3}"></canvas>
    <div id="lbArea"></div><div id="lbNota"></div>
    <div id="lbVida"><i></i><b></b></div>
    <div id="svStick" class="tr-stick"><i></i></div>
    <div class="tr-acoes"><button id="lbBate" aria-label="Golpear">⚔</button><button id="lbUsa" disabled>Usar</button></div>
    <p class="sv-teclas">WASD ou setas para andar · F ou espaço golpeia · E usa</p>`;
  if (matchMedia('(pointer:coarse)').matches) el.classList.add('toque');
  document.body.append(el);
  window.SV_ON = true;
  held.length = 0; // a tecla que estava apertada é solta aqui dentro, e o jogo de fora nunca ficaria sabendo
  ensureSprites([
    ...new Set([...Object.values(BICHO.bicho), ...BICHO.fera, BICHO.guarda, 'esqueleto'].map(k => MONSTERS[k].spr)),
  ]);
  const L = Object.assign(d, {
    el,
    c: el.querySelector('#lbC'),
    palco: lbPalco(),
    M: new Map(),
    prev: new Previsao(),
    compasso: new Compasso(),
    nit: new Nitidez(),
    par: new Int8Array(LB.W * LB.H).fill(-1), // -1 não sei, 0 livre, 1 parede
    viu: new Uint8Array(LB.CX * LB.CY),
    lig: new Uint8Array(LB.CX * LB.CY),
    queb: new Set(d.q || []),
    fx: [],
    txt: [],
    acende: [],
    teclas: new Set(),
    stick: [0, 0],
    ult: '',
    ultT: 0,
    cam: null,
    raio: 7,
    noite: 0,
    portal: 0,
    treme: 0,
    fase: d.fase || 'espera',
    f: null,
    mini: document.createElement('canvas'),
    nevoa: document.createElement('canvas'),
  });
  L.g = ligaTela(L.c.getContext('2d'));
  L.mini.width = LB.W * 3;
  L.mini.height = LB.H * 3;
  L.nevoa.width = LB.W * 2;
  L.nevoa.height = LB.H * 2;
  L.palco.queb = L.queb;
  limpaMapa(L);
  conhece(L, d.n || []);
  el.querySelector('#lbSair').onclick = () => {
    if (L.fim || L.m) return fecha();
    if (confirm('Sair do labirinto? Você perde o prêmio.')) {
      manda({ k: 'larga' });
      fecha();
    }
  };
  const bt = (id, f) =>
    (el.querySelector(id).onpointerdown = e => {
      e.preventDefault();
      f();
    });
  bt('#lbUsa', () => manda({ k: 'usa' }));
  bt('#lbBate', () => manda({ k: 'bate' }));
  /* segurar o botão continua golpeando */
  const bate = el.querySelector('#lbBate');
  let seg = 0;
  bate.addEventListener('pointerdown', () => {
    clearInterval(seg);
    seg = setInterval(() => (EST.jogo === L ? manda({ k: 'bate' }) : clearInterval(seg)), 460);
  });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) bate.addEventListener(k, () => clearInterval(seg));
  /* direcional do celular */
  const s = el.querySelector('#svStick'),
    bola = s.firstChild;
  let dedo = null;
  const mexe = e => {
    const r = s.getBoundingClientRect();
    let x = (e.clientX - r.x - r.width / 2) / (r.width / 2.6),
      y = (e.clientY - r.y - r.height / 2) / (r.height / 2.6);
    const n = Math.hypot(x, y);
    if (n > 1) {
      x /= n;
      y /= n;
    }
    L.stick = n < 0.25 ? [0, 0] : [x, y];
    bola.style.transform = `translate(${x * 34}px,${y * 34}px)`;
  };
  s.onpointerdown = e => {
    e.preventDefault();
    dedo = e.pointerId;
    s.setPointerCapture(dedo);
    mexe(e);
  };
  s.onpointermove = e => e.pointerId === dedo && mexe(e);
  s.onpointerup = s.onpointercancel = () => {
    dedo = null;
    L.stick = [0, 0];
    bola.style.transform = '';
  };
  EST.jogo = L;
  L.quadro = performance.now();
  nota(L, 'Encontrem os <b>3 selos</b>. O mapa mostra onde cada um está.', 5200);
  sfx('tadaa', 0.6);
  requestAnimationFrame(desenha);
}
export function fecha() {
  const L = EST.jogo;
  if (!L) return;
  EST.jogo = null;
  window.SV_ON = !!svLuta();
  L.el.remove();
  ESCURO.solta();
  lbSolta();
}
function manda(o) {
  const L = EST.jogo;
  if (!L || L.fim) return;
  /* o golpe aparece na hora; quem decide se acertou é o servidor */
  const eu = L.P.get(L.eu);
  if (o.k === 'bate' && eu && eu.vivo && L.fase !== 'espera' && now - (L.golpeT || -9e9) >= 440) {
    L.golpeT = eu.atkT = now;
    eu.anim = 'slash';
    sfx('melee', 0.7);
  }
  if (L.m) {
    if (o.k !== 'larga') L.m.comando(L.eu, o, performance.now());
  } else olSend({ t: 'lb', ...o });
}

/* teclado: o jogo de trás não recebe tecla nenhuma enquanto o labirinto está na tela */
const DIR = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
function tecla(e, v) {
  const L = EST.jogo;
  if (!L) return;
  e.stopImmediatePropagation();
  /* recarregar, copiar e as teclas do navegador continuam funcionando */
  if ((v && (e.ctrlKey || e.metaKey)) || /^F\d+$/.test(e.key)) return;
  e.preventDefault();
  if (DIR[e.code]) return void (v ? L.teclas.add(e.code) : L.teclas.delete(e.code));
  if (!v) return;
  if (e.code === 'KeyF' || e.code === 'Space') {
    const t = performance.now();
    if (t - (L.bateu || 0) > 200) {
      L.bateu = t;
      manda({ k: 'bate' });
    }
  } else if (e.repeat) return;
  else if (e.code === 'KeyE') manda({ k: 'usa' });
  else if (e.code === 'Escape') L.el.querySelector('#lbSair').click();
}
addEventListener('keydown', e => tecla(e, 1), true);
addEventListener('keyup', e => tecla(e, 0), true);
addEventListener('blur', () => EST.jogo && EST.jogo.teclas.clear());

const muda = (id, v) => {
    const e = document.getElementById(id);
    if (e && e._v !== v) {
      e._v = v;
      e.innerHTML = v;
    }
  },
  nota = (L, s, ms = 4200, cor = '') => (L.nota = { s, ate: performance.now() + ms, cor }),
  nomeDe = (L, id) => (id === L.eu ? 'Você' : (L.P.get(id) || {}).nome || 'Alguém');

/* ---------- o que o grupo já viu ---------- */
function limpaMapa(L) {
  L.par.fill(-1);
  L.viu.fill(0);
  /* pinos e a borda são sempre parede */
  for (let y = 0; y < LB.H; y++)
    for (let x = 0; x < LB.W; x++)
      if (pino(x, y) || !x || !y || x === LB.W - 1 || y === LB.H - 1) L.par[x + y * LB.W] = 1;
  lbSuja(L.palco);
  const m = L.mini.getContext('2d');
  m.fillStyle = '#0b0f0c';
  m.fillRect(0, 0, L.mini.width, L.mini.height);
  const n = L.nevoa.getContext('2d');
  n.globalCompositeOperation = 'copy';
  n.fillStyle = '#05080a';
  n.fillRect(0, 0, L.nevoa.width, L.nevoa.height);
  n.globalCompositeOperation = 'destination-out';
}
const sujaCasa = (L, i) => {
  const m = meioCasa(i);
  lbSuja(L.palco, Math.floor(m.x), Math.floor(m.y));
};
const COR_MAPA = { entrada: '#6f9a48', jardim: '#b07c40', ruinas: '#5f9ab0', raizes: '#7a58a8', centro: '#d8c890' };
function conhece(L, N) {
  const m = L.mini.getContext('2d'),
    n = L.nevoa.getContext('2d');
  for (const [i, lig] of N) {
    L.viu[i] = 1;
    L.lig[i] = lig;
    const X = (i % LB.CX) * 3,
      Y = Math.floor(i / LB.CX) * 3;
    for (let b = 1; b < 3; b++) for (let a = 1; a < 3; a++) L.par[X + a + (Y + b) * LB.W] = 0;
    m.fillStyle = COR_MAPA[areaDe(X + 2, Y + 2)];
    m.fillRect(X * 3 + 3, Y * 3 + 3, 6, 6);
    for (const [lado] of LADOS)
      for (const [x, y] of vao(i, lado)) {
        const aberto = lig & lado || abertoSempre(x, y);
        if (L.par[x + y * LB.W] < 0) lbSuja(L.palco, x, y);
        L.par[x + y * LB.W] = aberto ? 0 : 1;
        if (aberto) m.fillRect(x * 3, y * 3, 3, 3);
      }
    /* os cantos dentro das clareiras são chão */
    for (const [a, b] of [
      [0, 0],
      [3, 0],
      [0, 3],
      [3, 3],
    ])
      if (abertoSempre(X + a, Y + b)) {
        L.par[X + a + (Y + b) * LB.W] = 0;
        m.fillRect((X + a) * 3, (Y + b) * 3, 3, 3);
      }
    n.fillStyle = '#000';
    n.fillRect(X * 2, Y * 2 - 1, 8, 9);
  }
}

/* ---------- o que chega ---------- */
function aplica(L, f) {
  const agora = performance.now();
  L.f = f;
  L.compasso.chegou(agora);
  if (f.f !== L.fase) L.fase = f.f;
  L.t0 = performance.now() - f.h; // relógio da partida, para os espinhos
  if (f.n) conhece(L, f.n);
  const aqui = new Set();
  for (const [id, x, y, dir, anda, hp, vivo, erg, lento] of f.p) {
    const e = L.P.get(id);
    if (!e) continue;
    aqui.add(id);
    if (id === L.eu) {
      if (e.x == null || e.tx == null) {
        e.x = x;
        e.y = y;
      }
      e.tx = x;
      e.ty = y;
      if (!vivo) L.prev.zera();
      else L.prev.confere(x, y);
      if (!L.prev.andando) e.dir = dir;
    } else {
      L.compasso.vai(e, x, y, agora);
      e.dir = dir;
    }
    Object.assign(e, { anda, hp, vivo, erg, lento, aqui: 1 });
  }
  for (const [id, e] of L.P) if (!aqui.has(id)) e.aqui = 0;
  const ms = new Set();
  for (const [id, tipo, x, y, dir, anda, hp, prep] of f.m) {
    ms.add(id);
    let e = L.M.get(id);
    if (!e) {
      e = {
        id,
        tipo,
        x,
        y,
        mt: 0,
        dur: 300,
        atkT: -9e9,
        hurtT: -9e9,
        ph: id % 7,
        scale: tipo === 'guarda' ? 1.5 : tipo === 'fera' ? 1.2 : 0.92,
      };
      e.ch = chaveDe(e, x, y);
      e.nasce = now;
      L.M.set(id, e);
    }
    if (prep && !e.prep) {
      e.prepT = now;
      if (tipo !== 'bicho') sfx('melee', 0.2);
    }
    L.compasso.vai(e, x, y, agora);
    Object.assign(e, { dir, anda, hp, prep });
  }
  for (const id of L.M.keys()) if (!ms.has(id)) L.M.delete(id);
  for (const v of f.e) {
    const [k, id, n, x, y] = v;
    if (k === 'golpe') {
      const e = L.P.get(id);
      /* o próprio golpe já apareceu quando a pessoa apertou */
      if (id === L.eu && now - (L.golpeT || -9e9) < 700) continue;
      if (e) {
        e.atkT = now;
        e.anim = 'slash';
      }
      if (id === L.eu) sfx('melee', 0.7);
    } else if (k === 'dor') {
      const e = L.M.get(id);
      if (e) e.hurtT = now;
      L.txt.push({ t: now, x, y, s: n, c: '#ffe07a' });
    } else if (k === 'ai') {
      const e = L.P.get(id);
      if (e) e.hurtT = now;
      L.txt.push({ t: now, x, y, s: '−' + n, c: '#ff7a7a' });
      if (id === L.eu) {
        L.treme = now;
        sfx('hit', 0.7);
      }
    } else if (k === 'morde') {
      const e = L.M.get(id);
      if (e) e.atkT = now;
    } else if (k === 'sumiu')
      L.fx.push({ t: now, x, y, c: n === 'fogo' ? '#c48aff' : n === 'fera' ? '#ff8a5a' : '#cfd8e0' });
    else if (k === 'tabua') {
      L.queb.add(id);
      sujaCasa(L, id);
      sfx('click', 0.5);
    } else if (k === 'toca') {
      L.acende.push({ t: now, i: id, c: n ? EST_COR[id] : '#ff3a3a' });
      sfx(n ? 'bell' : 'evil', 0.6);
    }
  }
  if (f.g !== L.fg) L.fg = f.g;
}
function avisou(L, m) {
  const q = m.q,
    s = m.i != null ? SELOS_LB[m.i] : null;
  if (q === 'sino') {
    nota(L, 'O sino tocou. <b>Procurem uma fogueira!</b>', 6000, '#ffcf7a');
    sfx('bell');
  } else if (q === 'muda') {
    limpaMapa(L);
    L.queb.clear();
    L.treme = now + 500;
  } else if (q === 'noite') {
    nota(L, 'Anoiteceu. As paredes mudaram e <b>as feras saíram</b>.', 5000, '#a8b8ff');
    sfx('evil');
  } else if (q === 'dia') {
    nota(L, `Amanheceu.${m.apagou ? ' A fogueira que protegeu vocês se apagou.' : ''}`, 4200, '#ffe9a0');
    sfx('tadaa', 0.5);
  } else if (q === 'ordem') {
    m.s.forEach((i, k) => L.acende.push({ t: now + 500 + k * 620, i, c: EST_COR[i], som: 1 }));
    nota(L, 'Guarde a ordem das estátuas.', 3800, '#6ad0ff');
  } else if (q === 'errou') nota(L, 'Ordem errada. Leia a pedra de novo.', 3400, '#ff9ab0');
  else if (q === 'solto') {
    nota(L, `<b>${s.n}</b> está livre! Pegue e leve ao centro.`, 5000, s.c);
    sfx('tadaa');
  } else if (q === 'pegou') {
    nota(L, `${esc(nomeDe(L, m.id))} pegou o <b>${s.n}</b>.`, 3600, s.c);
    sfx('coins', 0.7);
  } else if (q === 'entregou') {
    nota(L, `<b>${s.n}</b> no portal: ${m.n} de 3.`, 4200, s.c);
    sfx('levelup', 0.6);
  } else if (q === 'final') {
    nota(L, `O portal está abrindo. <b>Aguentem ${LV.abre / 1000} segundos!</b>`, 6500, '#ff9a7a');
    sfx('evil');
    L.treme = now + 700;
  } else if (q === 'aberto') {
    nota(L, '<b>O portal abriu. Corram!</b>', 7000, '#d8a8ff');
    sfx('levelup');
  } else if (q === 'saiu') nota(L, `${esc(nomeDe(L, m.id))} saiu do labirinto!`, 3600, '#d8a8ff');
  else if (q === 'caiu') {
    const eu = m.id === L.eu;
    nota(
      L,
      eu
        ? L.P.size > 1
          ? 'Você caiu. Um amigo pode levantar você.'
          : 'Você caiu.'
        : `${esc(nomeDe(L, m.id))} caiu! Chegue perto e aperte Levantar.`,
      5200,
      '#ff9a9a',
    );
    sfx('die', eu ? 1 : 0.5);
  } else if (q === 'ergueu') nota(L, `${esc(nomeDe(L, m.id))} está de pé.`, 3000, '#9ff0b0');
  else if (q === 'todos') nota(L, 'Todos caíram. <b>É a última chance.</b>', 4000, '#ff9a9a');
  else if (q === 'volta') L.cam = null;
}

/* ---------- fim ---------- */
function fim(m) {
  const L = EST.jogo;
  if (m.fe && m.cid === CH.id) {
    evGanhou(m.fe);
    m.g = evRendeu(m);
    log(
      `Labirinto Vivo: ${m.venceu ? 'você escapou' : 'você não saiu'}.${m.selos ? ` +${pl(m.selos, 'selo', 'selos')}.` : ''}${m.g ? ` ${m.g}.` : ''}`,
      'y',
    );
    salvaJa();
  }
  if (!L || m.tarde) return;
  L.fim = 1;
  const f = document.createElement('div'),
    st = m.selosG ?? m.selos;
  f.className = 'sv-fim tr-fim lb-fim' + (m.venceu ? '' : ' mau');
  f.innerHTML = `<div class="sv-res"><div><small>${m.venceu ? `Tempo: ${relogio(m.tempo / 1000)}` : m.por === 'tempo' ? 'O tempo acabou.' : m.por === 'cairam' ? 'O labirinto venceu desta vez.' : 'A partida acabou.'}</small><h3>${m.venceu ? '🏆 Vocês escaparam!' : 'Vocês não saíram'}</h3><p>${m.venceu ? (m.lugar ? `<b>${m.lugar}º lugar</b> no placar da semana` : '') : `Selos no portal: ${st} de 3`}</p>${
    m.fe && m.selos
      ? `<div class="sv-ganho"><span>✦ +${pl(m.selos, 'selo', 'selos')}</span>${m.g ? `<span>${m.g}</span>` : ''}</div>`
      : `<p class="mut">${L.m ? 'Treino: não vale prêmio.' : m.fe ? `${m.g ? m.g + '. ' : ''}Você já pegou os selos de hoje.` : 'Sem prêmio: solte pelo menos um selo e fique até o fim.'}</p>`
  }<button class="gbtn big" id="lbOk">Continuar</button></div>
    <ol>${m.L.map(q => `<li class="${q.id === L.eu ? 'eu' : ''}"><span><b>${esc(q.nome)}</b><small>${q.saiu ? 'saiu antes do fim' : q.fora ? 'passou pelo portal' : 'ficou lá dentro'} · ${q.dano} de dano · ${q.quedas} queda${q.quedas === 1 ? '' : 's'}</small></span></li>`).join('')}</ol></div>`;
  if (m.L.length === 1 && !m.venceu) f.querySelector('h3').textContent = 'Você não saiu';
  else if (m.L.length === 1) f.querySelector('h3').textContent = '🏆 Você escapou!';
  L.el.append(f);
  f.querySelector('#lbOk').onclick = () => {
    fecha();
    openLabirinto();
  };
  sfx(m.venceu ? 'levelup' : 'die');
}

/* ---------- tela ---------- */
function comando(L) {
  let [x, y] = rumo(L);
  L.dx = x;
  L.dy = y;
  x = Math.round(x * 100) / 100;
  y = Math.round(y * 100) / 100;
  const o = horaDeMandar(L, x + ',' + y, performance.now());
  if (o) manda({ k: 'in', x, y, ...o });
}
const FASE = { espera: '…', dia: '☀ Dia', noite: '🌙 Noite', final: '🌀 Portal' };
function painel(L) {
  const f = L.f,
    t = performance.now(),
    eu = L.P.get(L.eu);
  L.el.dataset.fase = f.f;
  muda(
    'lbFase',
    f.f === 'espera'
      ? 'Preparem-se'
      : f.f === 'final' && f.a
        ? '🌀 Portal aberto'
        : `${FASE[f.f]} <b>${relogio(f.r)}</b>`,
  );
  muda(
    'lbSel',
    SELOS_LB.map((s, i) => `<i class="s${f.s[i][0]}" style="--c:${s.c}"></i>`).join('') +
      (f.c ? '<u title="Recomeço do grupo">♥</u>' : ''),
  );
  const O = SELOS_LB.map((s, i) => {
    const [st, , , com] = f.s[i];
    if (st === 3) return '';
    const p =
      i === 1 && !st && f.d[0]
        ? ` · ${f.d[0]} de 5`
        : i === 2 && !st && f.d[1] > 0.01
          ? ` · ${Math.round(f.d[1] * 100)}%`
          : '';
    return `<div style="--c:${s.c}"><b>${AREAS[s.k]}</b><span>${st === 0 ? s.d + p : st === 1 ? 'Selo caído no chão' : com === L.eu ? 'Leve o selo ao centro' : `Com ${esc(nomeDe(L, com))}`}</span></div>`;
  }).join('');
  muda(
    'lbObj',
    f.f === 'final'
      ? `<div style="--c:#d8a8ff"><b>${AREAS.centro}</b><span>${f.a ? 'Entrem no portal!' : 'Aguentem até o portal abrir'}</span></div>`
      : O,
  );
  muda('lbArea', AREAS[areaDe(L.cam[0], L.cam[1])]);
  muda('lbNota', L.nota && t < L.nota.ate ? `<span style="--c:${L.nota.cor || '#ffe08a'}">${L.nota.s}</span>` : '');
  const v = L.el.querySelector('#lbVida'),
    hp = eu.aqui ? eu.hp : 0;
  if (v._v !== hp) {
    v._v = hp;
    v.firstChild.style.width = hp + '%';
    v.lastChild.textContent = hp ? `${hp}` : eu.aqui ? 'Caído' : 'Fora';
    v.classList.toggle('baixa', hp > 0 && hp < 35);
  }
  const u = L.el.querySelector('#lbUsa'),
    r = { ergue: 'Levantar', le: 'Ler a pedra', estatua: 'Tocar' }[f.u] || '';
  if (u._v !== r) {
    u._v = r;
    u.textContent = r || 'Usar';
    u.disabled = !r;
    u.classList.toggle('forte', f.u === 'ergue');
  }
}
function desenha(hora) {
  const L = EST.jogo;
  if (!L) return;
  requestAnimationFrame(desenha);
  const t = performance.now(),
    /* a hora do quadro na tela, não a da conta: com ela o passo sai igual em todos */
    dt = Math.max(0, Math.min(0.1, (hora - L.quadro) / 1000));
  L.quadro = hora;
  if (L.m && !L.fim && t - (L.passoT || 0) >= 100) {
    L.passoT = t;
    L.m.passo(t);
    aplica(L, L.m.foto(L.eu));
    for (const [para, o] of L.m.limpaPasso()) if (!para || para === L.eu) avisou(L, { ...o, q: o.k });
    if (L.m.fim) fim({ ...L.m.fim, selosG: L.m.fim.selos, selos: 0 });
  }
  if (!L.m && sumiu(L, t)) return fecha();
  if (!L.fim) comando(L);
  if (!L.f) return;
  const c = L.c,
    g = L.g,
    f = L.f,
    dpr = Math.min(2, gq().dpr || 2, devicePixelRatio || 1) * L.nit.mede(dt * 1000, t),
    W = c.clientWidth,
    H = c.clientHeight;
  const cabe = (x, y) => {
    const r = SV.raio,
      livre = (a, b) => a >= 0 && b >= 0 && a < LB.W && b < LB.H && L.par[(a | 0) + (b | 0) * LB.W] === 0;
    return livre(x - r, y - r) && livre(x + r, y - r) && livre(x - r, y + r) && livre(x + r, y + r);
  };
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  const eu0 = L.P.get(L.eu);
  for (const M of [L.P, L.M])
    for (const e of M.values()) {
      if (e.tx == null) continue;
      if (e === eu0 && e.vivo) {
        /* o mesmo passo do servidor: água e espinho deixam lento */
        const i = casaDe(e.x, e.y),
          v =
            L.fim || f.f === 'espera'
              ? 0
              : LV.vel * (e.lento ? 0.5 : 1) * (AGUAS.includes(i) && L.queb.has(i) ? 0.55 : 1);
        L.prev.andando = L.prev.anda(e, t, dt, L.dx || 0, L.dy || 0, v, cabe);
        e.moving = L.prev.andando;
      } else {
        L.compasso.move(e, t);
        e.moving = !!e.anda;
      }
      if (e.moving) e.mt = now;
    }
  const ol = L.P.get(f.o) || L.P.get(L.eu);
  segueCam(L, ol.x, ol.y, ol.id === L.eu, dt);
  painel(L);
  const z = Math.max(1.15, Math.min(2.3, Math.min(W / (12 * T), H / (12 * T)))),
    vw = W / z,
    vh = H / z,
    tr = Math.max(0, 1 - Math.abs(now - L.treme) / 380) * 5,
    qz = dpr * z,
    ox = Math.round((L.cam[0] * T - vw / 2 + (tr && Math.sin(now / 17) * tr)) * qz) / qz,
    oy = Math.round((L.cam[1] * T - vh / 2 + (tr && Math.cos(now / 21) * tr)) * qz) / qz,
    ve = (x, y, r = 60) => x > ox - r && y > oy - r && x < ox + vw + r && y < oy + vh + r,
    p = L.palco;
  p.eu = ol;
  const par = (x, y) => x >= 0 && y >= 0 && x < LB.W && y < LB.H && L.par[x + y * LB.W] === 1,
    tapa = (x, y) => x < 0 || y < 0 || x >= LB.W || y >= LB.H || L.par[(x | 0) + (y | 0) * LB.W] !== 0;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#05080a';
  g.fillRect(0, 0, c.width, c.height);
  if (!lbFundo(g, p, qz, ox, oy, vw, vh, par, 1)) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#d8e0c8';
    g.font = '700 17px Cinzel, serif';
    g.textAlign = 'center';
    g.fillText('Entrando no labirinto…', W / 2, H / 2);
    return;
  }
  /* chão que mexe: espinhos, círculo e fogueiras */
  const tp = t - L.t0,
    ordem = [];
  for (const i of ESPINHOS) {
    const m = meioCasa(i);
    if (!L.viu[i] || !ve(m.x * T, m.y * T)) continue;
    const e = espinho(i, tp),
      fa = (tp + fixo(i, 3) * ESP.ciclo) % ESP.ciclo,
      s = e === 2 ? Math.min(1, fa / 90) * Math.min(1, (ESP.dura - fa) / 140) : 0;
    if (e === 1 || s < 0.05) lbEspinhos(g, i, 0, e === 1);
    else ordem.push({ esp: i, s, k: m.y * T });
  }
  if (!f.s[2][0]) circulo(g, SELOS_LB[2], f.d[1]);
  FOGOS.forEach((q, i) => {
    const X = q.x * T,
      Y = q.y * T;
    if (!ve(X, Y, 130)) return;
    if (f.g[i] === '1') {
      g.save();
      g.globalAlpha = 0.5 + 0.1 * Math.sin(now / 300);
      g.strokeStyle = '#ffb45a';
      g.lineWidth = 1.6;
      g.setLineDash([7, 6]);
      g.beginPath();
      g.ellipse(X, Y, LV.fogo * T, LV.fogo * T * 0.82, 0, 0, 6.3);
      g.stroke();
      g.restore();
    }
    ordem.push({ fogo: f.g[i] === '1', x: X, y: Y, k: Y + 8 });
  });
  /* selos parados: guardados, caídos ou com alguém */
  f.s.forEach(([st, x, y], i) => {
    if (st === 1)
      ordem.push({ selo: i, x: x * T, y: y * T - 14 + Math.sin(now / 280 + i) * 3, k: y * T + 6, chao: y * T });
    else if (st === 0 && i === 2)
      ordem.push({ selo: i, x: SELOS_LB[2].x * T, y: SELOS_LB[2].y * T - 34, k: SELOS_LB[2].y * T - 30, z: 0.9 });
  });
  for (const e of L.P.values()) if (e.aqui) ordem.push(((e.k = e.y * T + 8), e));
  for (const e of L.M.values()) ordem.push(((e.k = e.y * T + 8), e));
  const pf = f.f === 'final' ? (f.a ? 1 : 1 - f.r / (LV.abre / 1000)) : 0;
  L.portal += (pf - L.portal) * Math.min(1, dt * 3);
  ordem.push({
    portal: 1,
    f: L.portal,
    n: f.s.reduce((a, s, i) => a | (s[0] === 3 ? 1 << i : 0), 0),
    k: (CENTRO.y - 0.35) * T,
  });
  for (const e of ordem) {
    /* tamanho de cada um na tela, para saber que parede passa na frente */
    if (e.portal) continue;
    const grande = e.tipo === 'guarda' ? 60 : e.fogo != null ? 48 : e.tipo === 'fera' ? 38 : e.esp != null ? 34 : 24;
    e.cx = e.esp != null ? meioCasa(e.esp).x * T : e.tx != null ? e.x * T : e.x;
    e.lw = grande;
    e.lh = grande * 1.9;
  }
  const fila = [...ordem, ...lbFrente(p, ordem, par)].sort((a, b) => a.k - b.k);
  for (const e of fila)
    if (e.mx != null) {
      g.imageSmoothingEnabled = true;
      lbParede(g, e.mx, e.my, par);
    } else if (e.peca) svPeca(g, e, ol);
    else if (e.portal) lbPortal(g, e.f, e.n);
    else coisa(L, g, e);
  /* estátuas acesas */
  L.acende = L.acende.filter(a => now - a.t < 560);
  for (const a of L.acende) {
    if (now < a.t) continue;
    if (a.som) {
      a.som = 0;
      sfx('bell', 0.4);
    }
    const q = ESTATUAS[a.i],
      v = 1 - (now - a.t) / 560;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, v * 1.6);
    g.drawImage(glowTex(a.c), q.x * T - 62, q.y * T - 100, 124, 134);
    g.drawImage(glowTex('#ffffff'), q.x * T - 24, q.y * T - 58, 48, 48);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  L.fx = L.fx.filter(q => now - q.t < 520);
  for (const q of L.fx) {
    const a = (now - q.t) / 520,
      r = 22 + a * 48;
    g.globalAlpha = 1 - a;
    g.drawImage(glowTex(q.c), q.x * T - r, q.y * T - 16 - r, r * 2, r * 2);
    g.globalAlpha = 1;
  }
  svLuzes(g, p, ox, oy, vw, vh);
  /* noite azulada, o que ninguém viu ainda e a luz de quem joga: tudo numa tela pequena, colada uma vez só */
  L.noite += ((f.f === 'noite' || f.f === 'final' ? 1 : 0) - L.noite) * Math.min(1, dt * 1.6);
  L.raio += (f.v - L.raio) * Math.min(1, dt * 3);
  lbEscuro(g, L, ol, tapa, ox, oy, vw, vh);
  FOGOS.forEach((q, i) => {
    if (f.g[i] !== '1' || !ve(q.x * T, q.y * T, 160)) return;
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.3 + 0.05 * Math.sin(now / 90 + i);
    g.drawImage(glowTex('#ff9a3a'), q.x * T - 130, q.y * T - 130, 260, 230);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  });
  /* nomes, vida e números */
  for (const e of L.P.values()) {
    if (!e.aqui || !ve(e.x * T, e.y * T)) continue;
    if (L.P.size > 1) {
      const n = textoPronto(
        e.nome,
        e.id === L.eu ? '#ffe07a' : e.vivo ? '#e8f0dc' : '#ff9a9a',
        '700 9px "Nunito Sans",sans-serif',
        dpr * z,
      );
      g.drawImage(n.c, e.x * T - n.ox, e.y * T - 52 - n.oy, n.w, n.h);
      if (e.vivo && e.id !== L.eu) barra(g, e.x * T, e.y * T - 46, 26, e.hp / 100, '#7ad06a');
    }
    if (e.erg) barra(g, e.x * T, e.y * T - 60, 40, e.erg, '#ffe07a');
  }
  L.txt = L.txt.filter(q => now - q.t < 700);
  for (const q of L.txt) {
    const a = (now - q.t) / 700,
      n = textoPronto(String(q.s), q.c, '900 13px "Nunito Sans",sans-serif', dpr * z);
    g.globalAlpha = 1 - a * a;
    g.drawImage(n.c, q.x * T - n.ox, q.y * T - 44 - a * 22 - n.oy, n.w, n.h);
    g.globalAlpha = 1;
  }
  if (t - (L.miniT || 0) > 90) {
    L.miniT = t;
    mapinha(L, f, t);
  }
}
/* a luz sai de quem joga e para na parede */
let MASC = null;
const ESCURO = new LuzGrande();
function lbEscuro(g, L, eu, tapa, ox, oy, vw, vh) {
  const k = 0.25,
    raio = L.raio,
    w = Math.ceil(vw * k) + 2,
    h = Math.ceil(vh * k) + 2;
  MASC = MASC || document.createElement('canvas');
  if (MASC.width !== w || MASC.height !== h) {
    MASC.width = w;
    MASC.height = h;
  }
  const m = MASC.getContext('2d');
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.globalCompositeOperation = 'copy';
  m.fillStyle = `rgba(4,3,12,${0.7 + 0.2 * L.noite})`;
  m.fillRect(0, 0, w, h);
  m.globalCompositeOperation = 'destination-out';
  m.setTransform(k, 0, 0, k, -ox * k, -oy * k);
  const X = eu.x * T,
    Y = eu.y * T - 6,
    R = raio * T,
    d = m.createRadialGradient(X, Y, R * 0.3, X, Y, R);
  d.addColorStop(0, 'rgba(0,0,0,1)');
  d.addColorStop(0.72, 'rgba(0,0,0,.82)');
  d.addColorStop(1, 'rgba(0,0,0,0)');
  m.fillStyle = d;
  m.beginPath();
  const N = 132;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.2832,
      cx = Math.cos(a),
      cy = Math.sin(a);
    let r = 0.3;
    while (r < raio && !tapa(eu.x + cx * r, eu.y + cy * r)) r += 0.25;
    /* a face da parede aparece */
    r = Math.min(raio, r + (cy < -0.25 ? 1.5 : 0.75));
    m.lineTo((eu.x + cx * r) * T, (eu.y + cy * r) * T);
  }
  m.closePath();
  m.fill();
  m.globalCompositeOperation = 'source-over';
  if (L.noite > 0.02) {
    m.fillStyle = `rgba(10,18,60,${0.34 * L.noite})`;
    m.fillRect(ox, oy, vw + 8, vh + 8);
  }
  m.imageSmoothingEnabled = true;
  m.drawImage(L.nevoa, 0, -10, LB.W * T, LB.H * T);
  escuroNaTela(ESCURO, g, MASC, ox, oy, w / k, h / k);
}
function barra(g, x, y, w, v, cor) {
  g.fillStyle = 'rgba(0,0,0,.72)';
  g.fillRect(x - w / 2, y, w, 4.4);
  g.fillStyle = cor;
  g.fillRect(x - w / 2 + 0.8, y + 0.8, (w - 1.6) * Math.max(0, Math.min(1, v)), 2.8);
}
function circulo(g, q, p) {
  g.save();
  g.translate(q.x * T, q.y * T);
  g.scale(1, 0.8);
  g.globalAlpha = 0.45 + 0.15 * Math.sin(now / 260);
  g.strokeStyle = '#c48aff';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 1.9 * T, 0, 6.3);
  g.stroke();
  if (p > 0) {
    g.globalAlpha = 0.95;
    g.lineWidth = 6;
    g.beginPath();
    g.arc(0, 0, 1.9 * T - 6, -1.5708, -1.5708 + 6.2832 * p);
    g.stroke();
  }
  g.restore();
}
/* fogueira: peça do editor, com chama própria enquanto está acesa */
const FOGO_P = {};
function fogueira(g, e) {
  const s = e.fogo ? 'x:lz_fogueira_grande' : 'x:fogueira';
  let q = FOGO_P[s];
  if (!q) {
    const S = objSrc(s);
    if (!S) return;
    q = FOGO_P[s] = { s, w: S.r[2], h: S.r[3] };
  }
  q.x = e.x - q.w / 2;
  q.y = e.y + 12 - q.h;
  q._b = objBox(q);
  drawObj(g, q);
  if (!e.fogo) return;
  const F = flames('fire'),
    n = Math.floor(now / 100);
  g.imageSmoothingEnabled = true;
  for (const [dx, z] of [
    [-11, 0.9],
    [11, 0.95],
    [0, 1.35],
  ])
    g.drawImage(F[(n + (dx & 3)) % 4], e.x + dx - 12 * z, e.y - 2 - 44 * z, 24 * z, 48 * z);
}
function coisa(L, g, e) {
  if (e.esp != null) return lbEspinhos(g, e.esp, e.s);
  if (e.fogo != null) return fogueira(g, e);
  if (e.selo != null) {
    if (e.chao) {
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.beginPath();
      g.ellipse(e.x, e.chao + 4, 9, 4, 0, 0, 6.3);
      g.fill();
    }
    g.save();
    g.translate(e.x, e.y);
    lbSelo(g, e.selo, e.z || 1);
    g.restore();
    return;
  }
  const X = e.x * T,
    Y = e.y * T;
  if (e.tipo) {
    if (e.tipo === 'fogo') {
      const y = Y - 18 + Math.sin(now / 300 + e.id) * 4;
      g.globalCompositeOperation = 'lighter';
      g.drawImage(glowTex('#c48aff'), X - 34, y - 34, 68, 68);
      g.drawImage(glowTex('#ffffff'), X - 8, y - 8, 16, 16);
      g.globalCompositeOperation = 'source-over';
      return;
    }
    if (!e.spr || !e.spr.img)
      e.spr = monSprite(
        e.tipo === 'sombra' ? { ...MONSTERS.esqueleto, cor: '#4a2a80', corForca: 0.85 } : MONSTERS[e.ch],
      );
    if (e.prep) {
      /* aviso do golpe: a roda enche e então ele acerta */
      const r = (e.tipo === 'guarda' ? 2.4 : e.tipo === 'fera' ? 1.6 : 1.3) * T,
        v = Math.min(1, (now - (e.prepT || now)) / (e.tipo === 'guarda' ? 750 : e.tipo === 'fera' ? 460 : 280));
      g.save();
      g.translate(X, Y + 6);
      g.scale(1, 0.72);
      g.fillStyle = 'rgba(255,50,40,.20)';
      g.strokeStyle = 'rgba(255,90,70,.9)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(0, 0, r, 0, 6.3);
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(255,60,40,.34)';
      g.beginPath();
      g.arc(0, 0, r * v, 0, 6.3);
      g.fill();
      g.restore();
    }
    g.imageSmoothingEnabled = false;
    drawSprite(g, e, X - T / 2, Y + 9 - T, Math.min(1, (now - e.nasce) / 250) * (e.tipo === 'sombra' ? 0.8 : 1));
    if (e.hp < 1)
      barra(
        g,
        X,
        Y - (e.tipo === 'guarda' ? 78 : e.tipo === 'fera' ? 62 : 40),
        e.tipo === 'guarda' ? 60 : 30,
        e.hp,
        '#e0525a',
      );
    return;
  }
  /* gente */
  g.imageSmoothingEnabled = false;
  if (e.id === L.eu && e.vivo) {
    g.strokeStyle = '#ffe07a';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(X, Y + 8, 15, 7, 0, 0, 6.2832);
    g.stroke();
  }
  if (!e.vivo) {
    /* caído: o corpo no chão e uma luzinha em cima, que se vê de longe */
    drawSprite(g, { ...e, deadT: now - 6000, moving: false }, X - T / 2, Y + 9 - T);
    g.globalCompositeOperation = 'lighter';
    const y = Y - 30 + Math.sin(now / 320) * 4;
    g.drawImage(glowTex('#9fd8ff'), X - 34, y - 34, 68, 68);
    g.drawImage(glowTex('#ffffff'), X - 9, y - 9, 18, 18);
    g.globalCompositeOperation = 'source-over';
    return;
  }
  drawSprite(g, e, X - T / 2, Y + 9 - T);
  let n = 0;
  L.f.s.forEach((s, i) => {
    if (s[0] !== 2 || s[3] !== e.id) return;
    g.save();
    g.translate(X + (n++ - 0.5) * 16 + 8, Y - 66 + Math.sin(now / 260 + i) * 2);
    lbSelo(g, i, 0.72);
    g.restore();
  });
}
function mapinha(L, f, t) {
  const m = document.getElementById('lbMini').getContext('2d'),
    ponto = (x, y, r, cor, borda) => {
      m.fillStyle = cor;
      m.beginPath();
      m.arc(x * 3, y * 3, r, 0, 6.2832);
      m.fill();
      if (borda) {
        m.strokeStyle = borda;
        m.lineWidth = 1.2;
        m.stroke();
      }
    };
  m.drawImage(L.mini, 0, 0);
  ponto(CENTRO.x, CENTRO.y, 5, f.f === 'final' ? '#d8a8ff' : '#efe4b8', '#000');
  f.s.forEach(([st, x, y], i) => {
    const s = SELOS_LB[i];
    if (st < 2) ponto(st ? x : s.x, st ? y : s.y, 4.4 + Math.sin(t / 200 + i) * 0.8, s.c, '#000');
  });
  FOGOS.forEach((q, i) => {
    const X = q.x * 3,
      Y = q.y * 3;
    m.fillStyle = f.g[i] === '1' ? '#ffb03a' : '#4a4640';
    m.beginPath();
    m.moveTo(X, Y - 5.4);
    m.lineTo(X + 4.4, Y + 3.6);
    m.lineTo(X - 4.4, Y + 3.6);
    m.closePath();
    m.fill();
    m.strokeStyle = '#000';
    m.lineWidth = 1;
    m.stroke();
  });
  for (const e of L.P.values())
    if (e.aqui)
      ponto(e.x, e.y, e.id === L.eu ? 3.6 : 3, e.id === L.eu ? '#ffffff' : e.vivo ? '#8af08a' : '#ff6a6a', '#000');
}

/* ---------- começo e mensagens ---------- */
const povo = P =>
  new Map(
    P.map(([id, nome, cls, look]) => [
      id,
      Object.assign(pessoa(id, nome, cls, 0, look), { cls: undefined, hp: 100, aqui: 0 }),
    ]),
  );
function treino() {
  const m = new Labirinto(1 + Math.floor(Math.random() * 1e9));
  m.entra(1, CH.name, CH.cls);
  m.inicia(performance.now());
  const P = povo([[1, CH.name, CH.cls, effLook()]]);
  Object.assign(P.get(1), { x: ENTRADA.x, y: ENTRADA.y });
  monta({ ...m.comeco(), m, eu: 1, P });
}
function chama(de) {
  if (EST.jogo || svLuta() || document.getElementById('lbAviso')) return;
  const a = document.createElement('div');
  a.id = 'lbAviso';
  a.className = 'frame';
  a.innerHTML = `<span><b>${esc(de)}</b> chamou o grupo para o <b>Labirinto Vivo</b></span><button class="gbtn">Vou</button><button class="sbtn" aria-label="Recusar">✕</button>`;
  const [vou, x] = a.querySelectorAll('button');
  vou.onclick = () => {
    if (RUN) return log('Saia da dungeon para ir junto.', 'b');
    a.remove();
    olSend({ t: 'lb', k: 'vou' });
    openLabirinto();
  };
  x.onclick = () => {
    a.remove();
    olSend({ t: 'lb', k: 'nao' });
  };
  document.body.append(a);
  sfx('bell', 0.6);
  setTimeout(() => a.remove(), 25e3);
}
export function lbRecv(m) {
  if (!CH) return;
  const L = EST.jogo;
  if (m.k === 'info') {
    EST.info = m;
    EST.at = Date.now();
    if (naJanela()) openLabirinto();
  } else if (m.k === 'sala') {
    EST.sala = { ...m, at: Date.now() };
    if (naJanela()) openLabirinto();
  } else if (m.k === 'fechou') {
    EST.sala = null;
    const a = document.getElementById('lbAviso');
    if (a) a.remove();
    if (naJanela()) openLabirinto();
  } else if (m.k === 'chama') chama(m.de);
  else if (m.k === 'no') log(m.erro, 'b');
  else if (m.k === 'ini') {
    if (RUN) {
      olSend({ t: 'lb', k: 'larga' });
      return log('O labirinto começou, mas você estava numa dungeon.', 'b');
    }
    if (L && !L.m && !L.fim) return;
    monta({ ...m, P: povo(m.P) });
  } else if (!L || L.m) return void (m.k === 'fim' && fim(m));
  else if (m.k === 'f') aplica(L, m);
  else if (m.k === 'av') avisou(L, m);
  else if (m.k === 'fim') fim(m);
}
window.openLabirinto = openLabirinto;
