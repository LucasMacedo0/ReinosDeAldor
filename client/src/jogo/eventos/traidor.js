/* O TRAIDOR (v145): a janela de inscrição, o castelo na tela, a reunião e o resultado. O servidor decide tudo e só
   manda o que o personagem vê. No passeio o aparelho roda as mesmas regras, sem traidor e sem prêmio. */
import { held } from '../heroi/movimento.js';
import './comitiva.js'; // ordem de carga
import './traidor-arte.js';
import { esc, $, pl } from '../../core/util.js';
import { CH, salvaJa } from '../../servicos/conta.js';
import { now, RUN } from '../../core/estado.js';
import { openWin, uiCloseAll, log } from '../../interface/base.js';
import { OL, olSend } from '../../rede/online.js';
import { effLook } from '../../motor/personagem/aparencia.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { sv93 } from '../../motor/personagem/suavizacao.js';
import { textoPronto } from '../../motor/desenho/carimbos.js';
import { glowTex } from '../../motor/efeitos/particulas.js';
import { gq } from '../../motor/desenho/quadro.js';
import { ligaTela } from '../../motor/desenho/ajustes-safari.js';
import { sfx } from '../../motor/audio.js';
import { EV_TITS } from '../../dados/eventos.js';
import { evGanhou, evRendeu } from './eventos.js';
import { SV } from '../../compartilhado/sobrevivencia-motor.js';
import { Compasso, Nitidez, Previsao, horaDeMandar, rumo, segueCam, sumiu } from './fluidez.js';
import { fecha as fechaArena, pessoa, svLuta } from './sobrevivencia.js';
import { svChao, svReflexo, svLuzes, svPalco, svPeca, svPecas } from './sobrevivencia-arte.js';
import { COR, trEscuro, trGrade, trSoltaLuz, trItem, trRuna, trSelo, trSombra, trVela } from './traidor-arte.js';
import { ESPELHOS, PORTAS, SALAS, SELOS, SINO, VELAS, castelo, salaDe } from '../../compartilhado/traidor-castelo.js';
import { PODERES, TR, Traidor } from '../../compartilhado/traidor-motor.js';
import { Bonecos, NOMES_TESTE, escolhePapel } from '../../compartilhado/traidor-bonecos.js';
import { isAdm } from '../../adm/base.js';

const T = 32,
  EST = { info: null, at: 0, jogo: null, pedido: null, tn: 6 },
  online = () => !!(window.ONLINE && OL.on),
  relogio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`,
  PK = Object.keys(PODERES),
  SINAL = { luz: '🌑', tranca: '🔒', sombra: '👁', derruba: '🗡', espelho: '🪞' },
  NOME_ITEM = { chave: 'a chave', erva: 'a erva da lua', osso: 'o osso antigo', cristal: 'o pó de cristal' },
  USA = {
    caido: 'Avisar todos',
    sino: 'Tocar o sino',
    abre: 'Abrir o baú',
    poe: 'Pôr no caldeirão',
    vela: 'Acender',
    runas: 'Ler o livro',
    pega: 'Pegar',
    larga: 'Largar',
  };

/* ---------- janela ---------- */
export function openTraidor() {
  if (online() && Date.now() - EST.at > 1500) olSend({ t: 'tr', k: 'quero' });
  const I = EST.info,
    w = (CH.fest && CH.fest.w) || {},
    falta = I ? Math.max(0, TR.min - I.fila.length) : 0,
    st = !online()
      ? '<p class="mut">O Traidor só existe no jogo online. Aqui você pode passear pelo castelo.</p>'
      : !I
        ? '<p class="mut">Olhando a fila…</p>'
        : `<div class="tr-fila">${Array.from({ length: TR.max }, (_, i) => `<span class="${I.fila[i] ? 'on' : ''}">${I.fila[i] ? esc(I.fila[i][0]) : i < TR.min ? 'vaga' : '·'}</span>`).join('')}</div>
        <p>${I.fila.length >= TR.min ? `<b>Começa em <i class="sv-conta" id="trConta">${relogio((I.em - (Date.now() - EST.at)) / 1000)}</i></b>` : I.fila.length ? `<b>Falta${falta > 1 ? 'm' : ''} ${falta} para começar.</b>` : '<b>Ninguém na fila ainda.</b> Entre e chame os amigos.'}</p>
        <button class="${I.dentro ? 'sbtn' : 'gbtn'} big" id="trIn">${I.dentro ? 'Sair da fila' : 'Entrar na fila'}</button>`;
  openWin(
    'O Traidor',
    `<div class="sv-jan tr-jan">
      <div class="sv-col">
        <div class="sv-capa"><canvas width="720" height="300" id="trCapa"></canvas><p>Um castelo no escuro, selos para acender e alguém mentindo. Descubra quem é antes que ele acabe com o grupo.</p></div>
        <div class="sv-est on tr-est">${st}</div>
        <div class="acts"><button class="sbtn" id="trPas">Passear pelo castelo sozinho</button></div>
        ${
          isAdm()
            ? `<div class="tr-adm"><h4>Partida de teste <small>só o ADM vê</small></h4><p>Roda no seu aparelho, com bonecos. Ninguém é avisado e não vale prêmio.</p>
          <div class="tr-seg" role="group" aria-label="Quantos no castelo">${[3, 5, 6, 7, 8].map(n => `<button data-tn="${n}" aria-pressed="${n === EST.tn}">${n}</button>`).join('')}<span>no castelo</span></div>
          <div class="acts"><button class="gbtn" data-tp="0">Jogar com o grupo</button><button class="gbtn mau" data-tp="1">Jogar como traidor</button><button class="sbtn" data-tp="">Sortear</button></div></div>`
            : ''
        }
        ${I && I.hoje != null ? `<p class="sv-dia">✦ Selos de hoje: <b>${Math.min(TR.selosDia, I.hoje)} de ${TR.selosDia}</b></p>` : ''}
      </div>
      <div class="sv-col">
        <h4>Como funciona</h4>
        <ul class="sv-regras"><li><b>O grupo</b> acende os selos do castelo. Cada selo pede uma tarefa.</li><li><b>O traidor</b> finge que ajuda, apaga as luzes, tranca portas e derruba quem estiver sozinho.</li><li>Achou alguém caído ou desconfiou? Avise ou toque o <b>sino</b>: todos conversam e votam em quem sai.</li><li>Quem cai vira fantasma e continua ajudando nas tarefas.</li><li>O equipamento não conta.</li></ul>
        <table class="sv-tab"><tr><th>3 e 4 jogadores</th><td>4 selos, o traidor só atrapalha</td></tr><tr><th>5 a 7 jogadores</th><td>5 selos, 1 traidor</td></tr><tr><th>8 jogadores</th><td>5 selos, 2 traidores</td></tr><tr><th>Prêmio</th><td>✦ ${TR.selosVence} para quem vence, ✦ ${TR.selosPerde} para quem perde</td></tr></table>
        <h4>Títulos</h4>
        <div class="sv-tits tr-tits">${EV_TITS.filter(q => q[2] === 'trg' || q[2] === 'trt')
          .map(q => {
            const v = w[q[2]] || 0;
            return `<div class="${v >= q[3] ? 'ok' : ''}"><b style="color:${q[1]}">${q[0]}</b><span>${v >= q[3] ? '✓ seu' : `${v} de ${q[3]} ${q[2] === 'trt' ? 'como traidor' : 'com o grupo'}`}</span></div>`;
          })
          .join('')}</div>
      </div></div>`,
    {
      ico: 'visored-helm',
      cls: 'medio sv-win',
      after: b => {
        capa(b.querySelector('#trCapa'));
        b.querySelector('#trPas').onclick = passeio;
        b.querySelectorAll('[data-tn]').forEach(
          x =>
            (x.onclick = () => {
              EST.tn = +x.dataset.tn;
              b.querySelectorAll('[data-tn]').forEach(y => y.setAttribute('aria-pressed', y === x));
            }),
        );
        b.querySelectorAll('[data-tp]').forEach(
          x => (x.onclick = () => teste(EST.tn, x.dataset.tp === '' ? null : +x.dataset.tp)),
        );
        const i = b.querySelector('#trIn');
        if (i)
          i.onclick = () => {
            if (RUN && !I.dentro) return log('Saia da dungeon para entrar na fila.', 'b');
            olSend({ t: 'tr', k: I.dentro ? 'sair' : 'entrar' });
          };
      },
    },
  );
}
const naJanela = () => !$('win').hidden && $('winB').querySelector('.tr-jan');
let CARTAZ = null;
function capa(c) {
  const g = c.getContext('2d');
  if (!CARTAZ) {
    CARTAZ = document.createElement('canvas');
    CARTAZ.width = c.width;
    CARTAZ.height = c.height;
    const q = CARTAZ.getContext('2d'),
      z = 0.92,
      p = svPalco(castelo()),
      vw = c.width / z,
      vh = c.height / z,
      ox = 32 * T - vw / 2,
      oy = 18.4 * T;
    q.setTransform(z, 0, 0, z, -ox * z, -oy * z);
    svChao(q, p, ox, oy, vw, vh);
    for (const o of svPecas(p, ox, oy, vw, vh)) svPeca(q, o);
    svLuzes(q, p, ox, oy, vw, vh);
    q.setTransform(1, 0, 0, 1, 0, 0);
    const d = q.createRadialGradient(360, 150, 60, 360, 150, 400);
    d.addColorStop(0, 'rgba(6,4,16,.05)');
    d.addColorStop(1, 'rgba(6,4,16,.9)');
    q.fillStyle = d;
    q.fillRect(0, 0, 720, 300);
  }
  g.drawImage(CARTAZ, 0, 0);
}
setInterval(() => {
  if (naJanela() && EST.info && EST.info.em) {
    const i = document.getElementById('trConta');
    if (i) i.textContent = relogio(Math.max(0, (EST.info.em - (Date.now() - EST.at)) / 1000));
  }
  if (online() && CH && OL.ws && OL.ws.readyState === 1 && EST.pedido !== OL.ws) {
    EST.pedido = OL.ws;
    setTimeout(() => olSend({ t: 'tr', k: 'quero' }), 3500);
  }
}, 500);

/* ---------- a partida ---------- */
function monta(d) {
  fecha();
  fechaArena();
  uiCloseAll();
  const aviso = document.getElementById('trAviso');
  if (aviso) aviso.remove();
  const el = document.createElement('div');
  el.id = 'tr';
  el.innerHTML = `<canvas id="trC"></canvas>
    <div class="tr-topo"><span id="trTempo"></span><span id="trSel"></span></div>
    <div id="trObj"></div>
    <button class="sv-sair sbtn" id="trSair">Sair</button>
    <canvas id="trMini" width="${64 * 3}" height="${47 * 3}"></canvas>
    <div id="trSala"></div><div id="trNota"></div>
    <div id="trPod"></div>
    <div id="svStick" class="tr-stick"><i></i></div>
    <div class="tr-acoes"><button id="trBate" aria-label="Golpear">⚔</button><button id="trUsa" disabled></button></div>
    <div id="trFan" hidden><div class="tr-fl"></div><form><input maxlength="140" placeholder="Falar com os fantasmas…"><button class="sbtn">↵</button></form></div>
    <div id="trReu" hidden></div><div id="trRun" hidden></div>
    <p class="sv-teclas">WASD ou setas para andar · E usa · F golpeia${d.papel ? ' · 1 a 5 poderes' : ''}</p>`;
  if (matchMedia('(pointer:coarse)').matches) el.classList.add('toque');
  document.body.append(el);
  window.SV_ON = true;
  held.length = 0;
  const L = Object.assign(d, {
    el,
    c: el.querySelector('#trC'),
    palco: svPalco(castelo()),
    C: castelo(),
    vis: new Map(),
    prev: new Previsao(),
    compasso: new Compasso(),
    nit: new Nitidez(),
    X: new Map(),
    cai: [],
    I: [],
    S: [],
    tr: [],
    fx: [],
    falas: [],
    fant: [],
    teclas: new Set(),
    stick: [0, 0],
    ult: '',
    ultT: 0,
    cam: null,
    raio: 7,
    fase: d.fase || 'papel',
    vivoEu: 1,
    votei: null,
    votou: new Set(),
    mortos: new Set(d.mortos || []),
    f: null,
  });
  L.g = ligaTela(L.c.getContext('2d'));
  el.querySelector('#trSair').onclick = () => {
    if (L.fim || L.m) return fecha();
    if (confirm('Sair da partida? Você perde o prêmio.')) {
      manda({ k: 'larga' });
      fecha();
    }
  };
  const bt = (id, f) =>
    (el.querySelector(id).onpointerdown = e => {
      e.preventDefault();
      f();
    });
  bt('#trUsa', () => usa());
  bt('#trBate', () => manda({ k: 'bate' }));
  if (L.papel) {
    const P = el.querySelector('#trPod');
    P.innerHTML = PK.filter(k => !(k === 'derruba' && L.mini))
      .map(
        k =>
          `<button data-p="${k}"><i>${SINAL[k]}</i><b>${PODERES[k][0]}</b><em></em><kbd>${PK.indexOf(k) + 1}</kbd></button>`,
      )
      .join('');
    P.querySelectorAll('[data-p]').forEach(
      b =>
        (b.onpointerdown = e => {
          e.preventDefault();
          manda({ k: 'poder', v: b.dataset.p });
        }),
    );
  }
  el.querySelector('#trFan form').onsubmit = e => {
    e.preventDefault();
    const i = e.target.firstChild;
    if (i.value.trim()) manda({ k: 'fala', x: i.value.trim() });
    i.value = '';
  };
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
  if (L.B) barraTeste(L);
  papel(L);
  requestAnimationFrame(desenha);
}
export function fecha() {
  const L = EST.jogo;
  if (!L) return;
  EST.jogo = null;
  window.SV_ON = !!svLuta();
  L.el.remove();
  trSoltaLuz();
}
function manda(o) {
  const L = EST.jogo;
  if (!L || L.fim) return;
  if (L.m) {
    if (o.k === 'fala') {
      if (!L.B) return;
      falou(L, { de: L.eu, x: o.x, m: L.vivoEu ? 0 : 1 });
      if (L.vivoEu) L.B.ouve(L.eu, o.x);
    } else if (o.k !== 'larga') L.m.comando(L.eu, o);
  } else olSend({ t: 'tr', ...o });
}
function usa() {
  const L = EST.jogo;
  if (!L || !L.f || !L.f.u) return;
  manda({ k: 'usa' });
}

/* teclado: o jogo de trás não recebe tecla nenhuma enquanto o castelo está na tela */
const DIR = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
function tecla(e, v) {
  const L = EST.jogo;
  if (!L) return;
  e.stopImmediatePropagation();
  /* recarregar, copiar e as teclas do navegador continuam funcionando */
  if ((v && (e.ctrlKey || e.metaKey)) || /^F\d+$/.test(e.key)) return;
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) {
    L.teclas.clear();
    return;
  }
  e.preventDefault();
  if (DIR[e.code]) return void (v ? L.teclas.add(e.code) : L.teclas.delete(e.code));
  if (!v || e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'Space') usa();
  else if (e.code === 'KeyF') manda({ k: 'bate' });
  else if (e.code === 'Escape') L.el.querySelector('#trSair').click();
  else if (/^Digit[1-5]$/.test(e.code) && L.papel) manda({ k: 'poder', v: PK[+e.code[5] - 1] });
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
  nomeDe = (L, id) => (L.P.get(id) || {}).nome || 'Alguém';

/* mostra o papel no começo */
function papel(L) {
  if (L.fase !== 'papel' && !L.so) return;
  const f = document.createElement('div');
  f.className = 'tr-papel' + (L.papel ? ' mau' : '');
  f.innerHTML = `<div><small>${L.so ? 'Passeio pelo castelo' : 'Você é'}</small><h2>${L.so ? 'Conheça os caminhos' : L.papel ? 'O TRAIDOR' : 'Do grupo'}</h2><p>${
    L.so
      ? 'Aqui não há traidor nem prêmio. Aprenda onde fica cada selo.'
      : L.papel
        ? `Finja que ajuda e não deixe acender os ${pl(L.total, 'selo', 'selos')}.${L.aliados.length ? ` Seu parceiro: <b>${esc(L.aliados.map(i => nomeDe(L, i)).join(', '))}</b>.` : ''}`
        : `Acendam os ${pl(L.total, 'selo', 'selos')} e descubram quem está mentindo.`
  }</p></div>`;
  L.el.append(f);
  setTimeout(() => f.classList.add('vai'), Math.max(2200, (L.falta || 4000) - 600));
  setTimeout(() => f.remove(), Math.max(2900, (L.falta || 4000) + 100));
  sfx(L.papel ? 'evil' : 'tadaa');
}

/* ---------- o que chega ---------- */
function aplica(L, f) {
  const agora = performance.now();
  L.compasso.chegou(agora);
  L.f = f;
  L.fase = f.f;
  if (f.eu[2] !== L.vivoEu) L.vivoEu = f.eu[2];
  const aqui = new Set();
  for (const [id, x, y, dir, anda, vivo, tonto, leva] of f.p) {
    const e = L.P.get(id);
    if (!e) continue;
    aqui.add(id);
    /* apareceu agora ou pulou longe: entra direto no lugar */
    if (id === L.eu) {
      if (e.tx == null || !L.vis.has(id)) {
        e.x = x;
        e.y = y;
        L.prev.zera();
      }
      e.tx = x;
      e.ty = y;
      L.prev.confere(x, y);
      if (!L.prev.andando) e.dir = dir;
    } else {
      if (!L.vis.has(id)) e.tx = null;
      L.compasso.vai(e, x, y, agora);
      e.dir = dir;
    }
    Object.assign(e, { anda, vivo, tonto, leva });
    L.vis.set(id, 1);
  }
  for (const id of L.vis.keys()) if (!aqui.has(id)) L.vis.delete(id);
  const sx = new Set();
  for (const [id, x, y, dor] of f.x) {
    sx.add(id);
    const m = L.X.get(id) || { x, y };
    L.compasso.vai(m, x, y, agora);
    m.dor = dor;
    L.X.set(id, m);
  }
  for (const id of L.X.keys()) if (!sx.has(id)) L.X.delete(id);
  L.cai = f.c;
  L.I = f.i;
  L.S = f.s;
  L.tr = f.tr;
  for (const v of f.e) {
    if (v[0] === 'golpe') {
      const e = L.P.get(v[1]);
      if (e) {
        e.atkT = now;
        e.anim = 'slash';
      }
      if (v[1] === L.eu) sfx('melee');
    } else if (v[0] === 'sumiu') L.fx.push({ t: now, x: v[2], y: v[3], c: '#b06aff' });
    else if (v[0] === 'tonto') {
      L.fx.push({ t: now, x: v[2], y: v[3], c: '#ff6a8a' });
      if (v[1] === L.eu) {
        nota(L, 'Uma sombra atordoou você!', 1800, '#ff9ab0');
        sfx('evil', 0.5);
      }
    }
  }
}
function avisou(L, m) {
  const q = m.q;
  if (q === 'novo') nota(L, `Um selo apareceu: <b>${esc(m.n)}</b> · ${esc(m.sala)}`, 5000, '#ffe08a');
  else if (q === 'selo') {
    nota(L, `Selo aceso: <b>${esc(m.n)}</b> (${m.f} de ${m.de})`, 5000, '#9ff0b0');
    sfx('tadaa', 0.7);
  } else if (q === 'escuro') {
    nota(L, 'As luzes se apagaram…', 3500, '#c8a8ff');
    sfx('evil', 0.7);
  } else if (q === 'velas') nota(L, 'As velas da capela se apagaram. Acendam as quatro de novo.', 4200, '#ffb060');
  else if (q === 'errou') {
    nota(L, 'Sequência errada. Espere um pouco e leia de novo.', 3500, '#ff9ab0');
    sfx('click');
  } else if (q === 'caiu') {
    nota(L, 'Derrubaram você. Agora você é um fantasma: atravessa paredes e ainda ajuda nas tarefas.', 7500, '#a8d8ff');
    sfx('die');
  } else if (q === 'pulo') {
    L.cam = null;
    sfx('magic', 0.5);
  } else if (q === 'runas') runas(L, m.s);
  else if (q === 'reuniao') reuniao(L, m);
  else if (q === 'votou') {
    L.votou.add(m.id);
    cartas(L);
  } else if (q === 'apurou') apurou(L, m);
  else if (q === 'comeca') {
    L.el.querySelector('#trReu').hidden = true;
    L.cam = null;
  }
}

/* ---------- livro das runas: vê a sequência e repete ---------- */
function runas(L, S) {
  const b = L.el.querySelector('#trRun');
  b.hidden = false;
  const CR = ['#ff8a8a', '#ffd45a', '#8affc0', '#7fd3ff', '#d8a0ff'];
  b.innerHTML = `<div class="tr-cx"><button class="xbtn" aria-label="Fechar">✕</button><h3>O Livro das Runas</h3><p id="trRt">Guarde a ordem…</p><canvas id="trRg" width="180" height="180"></canvas><div class="tr-rs">${CR.map((c, i) => `<button data-r="${i}" disabled><canvas width="72" height="72"></canvas></button>`).join('')}</div><div class="tr-rp">${S.map(() => '<i></i>').join('')}</div></div>`;
  const des = (c, i, z) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    if (i == null) return;
    g.save();
    g.translate(c.width / 2, c.height / 2);
    g.strokeStyle = g.fillStyle = CR[i];
    g.shadowColor = CR[i];
    g.shadowBlur = 14;
    trRuna(g, i, z);
    g.restore();
  };
  const bs = [...b.querySelectorAll('[data-r]')],
    gr = b.querySelector('#trRg');
  bs.forEach((x, i) => des(x.firstChild, i, 1.7));
  b.querySelector('.xbtn').onclick = () => (b.hidden = true);
  const vivo = () => EST.jogo === L && !b.hidden && gr.isConnected;
  let k = 0;
  const mostra = () => {
    if (!vivo()) return;
    if (k < S.length) {
      des(gr, S[k++], 4.4);
      sfx('click');
      setTimeout(() => vivo() && des(gr, null), 420);
      setTimeout(mostra, 600);
      return;
    }
    muda('trRt', 'Agora repita.');
    const R = [];
    bs.forEach((x, i) => {
      x.disabled = false;
      x.onclick = () => {
        R.push(i);
        sfx('click');
        b.querySelectorAll('.tr-rp i')[R.length - 1].style.background = CR[i];
        if (R.length === S.length) {
          b.hidden = true;
          manda({ k: 'runa', v: R });
        }
      };
    });
  };
  setTimeout(mostra, 350);
}

/* ---------- reunião ---------- */
function retrato(c, e) {
  const g = c.getContext('2d'),
    im = e.spr.img,
    q = sv93(im, 2, 0, 1);
  g.clearRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = !!q;
  q
    ? g.drawImage(q, 42, 6, 108, 108, 0, 0, c.width, c.height)
    : g.drawImage(im, 14, 130, 36, 36, 0, 0, c.width, c.height);
}
function reuniao(L, m) {
  L.votei = null;
  L.votou = new Set();
  L.ap = null;
  L.falas = [];
  L.mortos = new Set([...m.mortos, ...m.fora]);
  L.fora = new Set(m.fora);
  L.reuFim = performance.now() + m.ms;
  L.el.querySelector('#trRun').hidden = true;
  const b = L.el.querySelector('#trReu');
  b.hidden = false;
  b.innerHTML = `<div class="tr-cx tr-reu"><header><div><small>${m.caido ? `${esc(nomeDe(L, m.quem))} encontrou <b>${esc(nomeDe(L, m.caido))}</b> no chão` : `${esc(nomeDe(L, m.quem))} tocou o sino`}</small><h3>Quem é o traidor?</h3></div><b id="trRel"></b></header>
    <div class="tr-cs" id="trCs"></div>
    <div class="tr-fl" id="trFl"></div>
    <form id="trFo"><input maxlength="140" placeholder="${L.vivoEu ? 'Fale com o grupo…' : 'Só os fantasmas leem você…'}" autocomplete="off"><button class="gbtn">Enviar</button></form></div>`;
  b.querySelector('#trFo').onsubmit = e => {
    e.preventDefault();
    const i = e.target.firstChild;
    if (i.value.trim()) manda({ k: 'fala', x: i.value.trim() });
    i.value = '';
  };
  cartas(L);
  sfx('bell');
}
function cartas(L) {
  const b = document.getElementById('trCs');
  if (!b) return;
  const pode = L.vivoEu && L.votei == null && !L.ap,
    nv = id => (L.ap ? L.ap.votos.filter(v => v[1] === id).map(v => nomeDe(L, v[0])) : []);
  b.innerHTML =
    [...L.P.values()]
      .map(e => {
        const m = L.mortos.has(e.id) || L.expulsos.has(e.id),
          V = nv(e.id);
        return `<button class="tr-c${m ? ' m' : ''}${L.votei === e.id ? ' v' : ''}${L.ap && L.ap.sai === e.id ? ' sai' : ''}" data-v="${e.id}" ${pode && !m && e.id !== L.eu ? '' : 'disabled'}><canvas width="72" height="72"></canvas><b>${esc(e.nome)}${e.id === L.eu ? ' (você)' : ''}</b><small>${L.fora && L.fora.has(e.id) ? 'saiu do castelo' : L.expulsos.has(e.id) ? `expulso${V.length ? ' · ' + V.length + (V.length > 1 ? ' votos: ' : ' voto: ') + esc(V.join(', ')) : ''}` : m ? 'caído' : V.length ? `${V.length} voto${V.length > 1 ? 's' : ''}: ${esc(V.join(', '))}` : L.votou.has(e.id) ? '✓ já votou' : L.papel && L.aliados.includes(e.id) ? 'seu parceiro' : ''}</small></button>`;
      })
      .join('') +
    `<button class="tr-c pula${L.votei === 0 ? ' v' : ''}" data-v="0" ${pode ? '' : 'disabled'}><b>Não expulsar</b><small>${nv(0).length ? `${nv(0).length} voto${nv(0).length > 1 ? 's' : ''}` : 'pular o voto'}</small></button>`;
  b.querySelectorAll('[data-v]').forEach(x => {
    const e = L.P.get(+x.dataset.v);
    if (e) retrato(x.firstChild, e);
    x.onclick = () => {
      L.votei = +x.dataset.v;
      manda({ k: 'voto', v: L.votei });
      sfx('click');
      cartas(L);
    };
  });
}
function apurou(L, m) {
  L.ap = m;
  if (m.sai) L.expulsos.add(m.sai);
  L.reuFim = performance.now() + TR.resultado;
  const b = L.el.querySelector('#trReu'),
    h = b.querySelector('h3');
  if (h) {
    h.innerHTML = m.sai
      ? `${esc(nomeDe(L, m.sai))} foi expulso. ${m.papel ? '<em class="mau">Era o traidor!</em>' : '<em>Não era o traidor…</em>'}`
      : 'Ninguém foi expulso.';
    b.querySelector('header small').textContent =
      m.sai && m.papel && m.resta ? 'Mas ainda há outro entre vocês' : 'Fim da votação';
  }
  cartas(L);
  sfx(m.sai && m.papel ? 'levelup' : 'evil');
}
function falou(L, m) {
  const e = L.P.get(m.de);
  if (!e) return;
  const reu = L.fase === 'reuniao' || L.fase === 'resultado',
    A = m.m ? L.fant : L.falas;
  A.push([e.nome, m.x, m.de === L.eu, m.m]);
  if (A.length > 40) A.shift();
  const linha = ([n, x, eu, f]) => `<p class="${eu ? 'eu' : ''}${f ? ' f' : ''}"><b>${esc(n)}</b> ${esc(x)}</p>`,
    c = reu ? document.getElementById('trFl') : null;
  if (c) {
    c.insertAdjacentHTML('beforeend', linha([e.nome, m.x, m.de === L.eu, m.m]));
    c.scrollTop = 1e6;
  }
  if (m.m) {
    const d = L.el.querySelector('#trFan .tr-fl');
    d.innerHTML = L.fant.slice(-5).map(linha).join('');
  }
  if (m.de !== L.eu) sfx('click', 0.4);
}

/* ---------- fim ---------- */
function fim(m) {
  const L = EST.jogo;
  if (m.fe && m.cid === CH.id) {
    evGanhou(m.fe);
    m.g = evRendeu(m);
    log(
      `O Traidor: ${m.venceu ? 'vitória' : 'derrota'}.${m.selos ? ` +${pl(m.selos, 'selo', 'selos')}.` : ''}${m.g ? ` ${m.g}.` : ''}`,
      'y',
    );
    salvaJa();
  }
  if (!L || m.tarde) return;
  L.fim = 1;
  const POR = {
      selos: 'Todos os selos foram acesos.',
      achou: 'O traidor foi descoberto.',
      fugiu: 'O traidor abandonou o castelo.',
      maioria: 'O traidor venceu pelo número.',
      tempo: L.so ? 'O passeio acabou.' : 'O tempo acabou com selos apagados.',
    },
    f = document.createElement('div');
  f.className = 'sv-fim tr-fim' + (m.quem === 'traidor' ? ' mau' : '');
  f.innerHTML = `<div class="sv-res"><div><small>${POR[m.por]}</small><h3>${L.so ? 'Passeio completo' : m.venceu ? '🏆 Você venceu!' : 'Você perdeu'}</h3><p>${L.so ? 'Agora você conhece o castelo.' : m.quem === 'traidor' ? 'Vitória do traidor' : 'Vitória do grupo'}</p>${L.so ? '' : m.selos ? `<div class="sv-ganho"><span>✦ +${pl(m.selos, 'selo', 'selos')}</span>${m.g ? `<span>${m.g}</span>` : ''}</div>` : `<p class="mut">${L.B ? 'Partida de teste: não vale prêmio.' : m.fe ? `${m.g ? m.g + '. ' : ''}Você já pegou os selos de hoje.` : m.curta ? 'Partida curta demais: sem prêmio.' : 'Sem prêmio: é preciso jogar a partida.'}</p>`}<button class="gbtn big" id="trOk">Continuar</button></div>
    <ol>${m.L.map(([id, n, pa, vivo, ex, feito, der]) => `<li class="${id === L.eu ? 'eu' : ''}${pa ? ' mau' : ''}"><canvas width="48" height="48" data-i="${id}"></canvas><span><b>${esc(n)}</b><small>${pa ? `traidor${der ? ` · derrubou ${der}` : ''}` : `${feito} tarefa${feito === 1 ? '' : 's'}`}${ex ? ' · expulso' : vivo ? '' : ' · caiu'}</small></span></li>`).join('')}</ol></div>`;
  L.el.append(f);
  f.querySelectorAll('[data-i]').forEach(c => L.P.get(+c.dataset.i) && retrato(c, L.P.get(+c.dataset.i)));
  f.querySelector('#trOk').onclick = () => {
    fecha();
    openTraidor();
  };
  sfx(m.venceu ? 'levelup' : 'die');
}

/* ---------- tela ---------- */
function comando(L) {
  let [x, y] = rumo(L);
  if (L.fase !== 'jogo' || !L.el.querySelector('#trRun').hidden) x = y = 0;
  L.dx = x;
  L.dy = y;
  x = Math.round(x * 100) / 100;
  y = Math.round(y * 100) / 100;
  const o = horaDeMandar(L, x + ',' + y, performance.now());
  if (o) manda({ k: 'in', x, y, ...o });
}
function objetivos(L) {
  const S = L.S.filter(q => !q[1]).map(([i, , p, d]) => {
    const q = SELOS[i],
      n = id => (SALAS.find(z => z.id === id) || {}).n;
    let tx = '';
    if (q.t === 'chave') tx = L.f.eu[4] === 'chave' ? 'Leve a chave ao baú' : `A chave está em: <b>${n(d)}</b>`;
    else if (q.t === 'caldeirao') {
      const tem = d ? d.split(',') : [];
      tx = [
        ['erva', 'Jardim'],
        ['osso', 'Masmorra'],
        ['cristal', 'Observatório'],
      ]
        .map(([k, s]) => (tem.includes(k) ? `<s>${s}</s>` : s))
        .join(' · ');
      tx = 'Ingredientes: ' + tx;
    } else if (q.t === 'velas') tx = `Acendam as 4 velas${d[1] ? ` · ${d[1]} s` : ' de uma vez'}`;
    else if (q.t === 'altar') tx = `Fiquem no círculo · ${Math.round(p * 100)}%`;
    else tx = 'Leia o livro e repita as runas';
    return `<div style="--c:${COR[q.t]}"><b>${q.n}</b><small>${salaDe(q.x, q.y).n}</small><span>${tx}</span></div>`;
  });
  return S.join('') || '<div><span>O próximo selo já vai aparecer…</span></div>';
}
function painel(L) {
  const f = L.f;
  if (!f) return;
  const t = performance.now();
  muda('trTempo', `⏳ ${relogio(f.r)}`);
  const ok = L.S.filter(q => q[1]).length;
  muda('trSel', Array.from({ length: f.n }, (_, i) => `<i class="${i < ok ? 'on' : ''}"></i>`).join(''));
  muda('trObj', L.fase === 'jogo' ? objetivos(L) : '');
  const s = salaDe(f.eu[0], f.eu[1]);
  muda('trSala', s ? s.n : 'Corredor');
  muda('trNota', L.nota && t < L.nota.ate ? `<span style="--c:${L.nota.cor || '#ffe08a'}">${L.nota.s}</span>` : '');
  const u = L.el.querySelector('#trUsa'),
    r = L.fase === 'jogo' && f.u ? USA[f.u] + (f.u === 'larga' ? ` ${NOME_ITEM[f.eu[4]] || ''}` : '') : '';
  if (u._v !== r) {
    u._v = r;
    u.textContent = r || 'Usar';
    u.disabled = !r;
    u.classList.toggle('forte', f.u === 'caido');
  }
  L.el.querySelector('#trBate').hidden = !L.vivoEu;
  if (L.B) L.el.querySelector('#trTeste').hidden = L.fase !== 'jogo';
  const P = L.el.querySelector('#trPod');
  P.hidden = !(f.pw && L.fase === 'jogo');
  if (f.pw)
    P.querySelectorAll('[data-p]').forEach(b => {
      const k = b.dataset.p,
        cd = f.pw[0][PK.indexOf(k)],
        pode = cd <= 0 && (k === 'derruba' ? f.pw[1] : k === 'tranca' ? f.pw[2] : k === 'espelho' ? f.pw[3] : 1);
      if (b._c !== cd) {
        b._c = cd;
        b.querySelector('em').textContent = cd > 0 ? cd : '';
      }
      if (b._p !== !!pode) {
        b._p = !!pode;
        b.classList.toggle('pode', !!pode);
      }
    });
  L.el.querySelector('#trFan').hidden = !!L.vivoEu || L.fase !== 'jogo' || !!L.so;
  if (L.reuFim) muda('trRel', String(Math.max(0, Math.ceil((L.reuFim - t) / 1000))));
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
    if (L.B) L.B.passo();
    aplica(L, L.B ? fotoTeste(L) : L.m.foto(L.eu));
    for (const [para, o] of L.m.limpaPasso()) {
      if (L.B && o.k === 'reuniao') L.B.caiu(o.caido, L.m.P.get(o.caido));
      if (!para || para === L.eu) avisou(L, { ...o, q: o.k });
    }
    if (L.B && L.fase === 'reuniao') for (const [, de, x] of L.B.falas(L.m.t)) falou(L, { de, x, m: 0 });
    if (L.m.fim) {
      const F = L.m.fim;
      fim({
        quem: F.quem,
        por: F.por,
        venceu: F.L.find(p => p.id === L.eu).venceu,
        L: F.L.map(p => [p.id, p.nome, p.papel, p.vivo, p.expulso, p.feito, p.derrubou]),
      });
    }
  }
  if (!L.m && sumiu(L, t)) return fecha();
  if (!L.fim) comando(L);
  const c = L.c,
    g = L.g,
    dpr = Math.min(2, gq().dpr || 2, devicePixelRatio || 1) * L.nit.mede(dt * 1000, t),
    W = c.clientWidth,
    H = c.clientHeight;
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  const tranca = new Set((L.tr || []).flatMap(i => PORTAS[i].q.map(([x, y]) => x + y * L.C.W))),
    r0 = SV.raio,
    livre = (x, y) => {
      const i = (x | 0) + (y | 0) * L.C.W;
      return x >= 0 && y >= 0 && x < L.C.W && y < L.C.H && !L.C.bloq.has(i) && !tranca.has(i);
    },
    cabe = (x, y) => livre(x - r0, y - r0) && livre(x + r0, y - r0) && livre(x - r0, y + r0) && livre(x + r0, y + r0),
    fantasma = (x, y) => x >= 2 && y >= 3 && x <= L.C.W - 2 && y <= L.C.H - 2;
  for (const id of L.vis.keys()) {
    const e = L.P.get(id);
    if (id === L.eu) {
      const v = L.fim || L.fase !== 'jogo' || e.tonto ? 0 : TR.vel * (e.vivo ? 1 : 1.25);
      e.moving = L.prev.andando = L.prev.anda(e, t, dt, L.dx || 0, L.dy || 0, v, e.vivo ? cabe : fantasma);
    } else {
      L.compasso.move(e, t);
      e.moving = !!e.anda;
    }
    if (e.moving) e.mt = now;
  }
  for (const m of L.X.values()) {
    L.compasso.move(m, t);
  }
  const eu = L.P.get(L.eu);
  painel(L);
  if (!L.f) return;
  segueCam(L, eu.x, eu.y, eu.id === L.eu, dt);
  const z = Math.max(1.15, Math.min(2.4, Math.min(W / (12 * T), H / (12 * T)))),
    vw = W / z,
    vh = H / z,
    qz = dpr * z,
    ox = Math.round((L.cam[0] * T - vw / 2) * qz) / qz,
    oy = Math.round((L.cam[1] * T - vh / 2) * qz) / qz;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#07060b';
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(dpr * z, 0, 0, dpr * z, -ox * dpr * z, -oy * dpr * z);
  svChao(g, L.palco, ox, oy, vw, vh);
  svReflexo(
    g,
    L.palco,
    [...L.vis.keys()].map(id => L.P.get(id)).filter(e => e.vivo),
  );
  for (const [i, ok, p] of L.S) trSelo(g, SELOS[i].x, SELOS[i].y, SELOS[i].t, ok, p);
  for (const [q, x, y] of L.I) {
    g.save();
    g.translate(x * T, y * T - 6 + Math.sin(now / 300 + x) * 2);
    g.globalAlpha = 0.6;
    g.drawImage(glowTex('#ffe8a0'), -24, -24, 48, 48);
    g.globalAlpha = 1;
    trItem(g, q);
    g.restore();
  }
  /* espelhos: só o traidor vê o brilho */
  if (L.papel && L.vivoEu)
    for (const e of ESPELHOS) {
      g.globalAlpha = 0.3 + 0.15 * Math.sin(now / 260 + e.x);
      g.drawImage(glowTex('#ff5a8a'), (e.x + 0.5) * T - 34, e.y * T - 46, 68, 88);
      g.globalAlpha = 1;
    }
  const ordem = [];
  for (const id of L.vis.keys()) {
    const e = L.P.get(id);
    e.k = e.y * T + 8;
    ordem.push(e);
  }
  for (const [id, x, y, dir] of L.cai) {
    const e = L.P.get(id);
    if (e)
      ordem.push({
        corpo: 1,
        k: y * T - 10,
        x,
        y,
        dir,
        spr: e.spr,
        deadT: now - 6000,
        scale: 1,
        ph: 0,
        atkT: -9e9,
        hurtT: -9e9,
      });
  }
  for (const m of L.X.values()) ordem.push({ sombra: m, k: m.y * T + 6 });
  for (const i of L.tr) ordem.push({ grade: PORTAS[i], k: (PORTAS[i].q[1][1] + 1) * T - 2 });
  const vs = L.S.find(q => SELOS[q[0]].t === 'velas');
  VELAS.forEach(([x, y], i) => ordem.push({ vela: [x, y, vs && (vs[1] || vs[3][0][i] === '1')], k: y * T }));
  ordem.push(...svPecas(L.palco, ox, oy, vw, vh));
  ordem.sort((a, b) => a.k - b.k);
  for (const e of ordem) {
    if (e.peca) svPeca(g, e, eu);
    else if (e.sombra) trSombra(g, e.sombra.x, e.sombra.y, e.sombra.dor);
    else if (e.grade) trGrade(g, e.grade);
    else if (e.vela) trVela(g, ...e.vela);
    else {
      g.imageSmoothingEnabled = false;
      const X = e.x * T,
        Y = e.y * T;
      if (e.id === L.eu) {
        g.strokeStyle = '#ffe07a';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(X, Y + 8, 15, 7, 0, 0, 6.2832);
        g.stroke();
      }
      const fant = !e.corpo && !e.vivo;
      e.lift = fant ? 6 + Math.sin(now / 340 + e.id) * 3 : 0;
      drawSprite(g, e, X - T / 2, Y + 9 - T, fant ? 0.45 : 1);
      g.globalAlpha = 1;
      if (e.leva) {
        g.save();
        g.translate(X, Y - 62);
        trItem(g, e.leva);
        g.restore();
      }
      if (e.tonto)
        for (let i = 0; i < 3; i++) {
          const a = now / 200 + (i * 6.28) / 3;
          g.fillStyle = '#ffe07a';
          g.fillRect(X + Math.cos(a) * 13 - 1.5, Y - 50 + Math.sin(a) * 4, 3, 3);
        }
    }
  }
  L.fx = L.fx.filter(f => now - f.t < 500);
  for (const f of L.fx) {
    const p = (now - f.t) / 500,
      r = 30 + p * 60;
    g.globalAlpha = 1 - p;
    g.drawImage(glowTex(f.c), f.x * T - r, f.y * T - 20 - r, r * 2, r * 2);
    g.globalAlpha = 1;
  }
  svLuzes(g, L.palco, ox, oy, vw, vh);
  const reu = L.fase !== 'jogo',
    alvo = !L.vivoEu || reu ? 16 : L.papel ? TR.vistaTraidor : L.f.z ? TR.vistaEscuro : TR.vista;
  L.raio += (alvo - L.raio) * Math.min(1, dt * 4);
  const tr = new Set();
  for (const i of L.tr) for (const [x, y] of PORTAS[i].q) tr.add(x + y * L.C.W);
  const tapa = (x, y) => {
    const i = (x | 0) + (y | 0) * L.C.W;
    return L.C.parede.has(i) || tr.has(i);
  };
  if (L.vivoEu && !L.tudo)
    trEscuro(g, eu, L.raio, reu ? () => false : tapa, ox, oy, vw, vh, L.f.z && !L.papel ? 0.97 : 0.86);
  else if (!L.tudo) {
    g.fillStyle = 'rgba(20,40,80,.28)';
    g.fillRect(ox, oy, vw, vh);
  }
  for (const id of L.vis.keys()) {
    const e = L.P.get(id),
      cor =
        L.tudo && L.m.P.get(id).papel
          ? '#ff5a78'
          : id === L.eu
            ? '#ffe07a'
            : L.papel && L.aliados.includes(id)
              ? '#ff8aa0'
              : e.vivo
                ? '#f0ece0'
                : '#a8d8ff',
      n = textoPronto(e.nome, cor, '700 9px "Nunito Sans",sans-serif', dpr * z);
    g.drawImage(n.c, e.x * T - n.ox, e.y * T - 50 - n.oy, n.w, n.h);
  }
  if (L.vivoEu && !L.so && L.f.b && L.f.eu[5] > 0 && Math.hypot(eu.x - SINO.x, eu.y - SINO.y) < 5) {
    const n = textoPronto('Sino da reunião', '#ffd45a', '700 9px "Nunito Sans",sans-serif', dpr * z);
    g.drawImage(n.c, SINO.x * T - n.ox, SINO.y * T - 92 - n.oy, n.w, n.h);
  }
  /* mapa pequeno: só você e os selos abertos */
  const m = document.getElementById('trMini').getContext('2d');
  m.drawImage(L.palco.mini, 0, 0);
  for (const [i, ok] of L.S) {
    const q = SELOS[i];
    m.fillStyle = ok ? 'rgba(255,255,255,.35)' : COR[q.t];
    m.beginPath();
    m.arc(q.x * 3, q.y * 3, ok ? 3 : 4.5 + Math.sin(now / 200), 0, 6.2832);
    m.fill();
  }
  m.fillStyle = '#fff';
  m.fillRect(eu.x * 3 - 3, eu.y * 3 - 3, 6, 6);
}

/* ---------- começo e mensagens ---------- */
function povo(P) {
  return new Map(
    P.map(([id, nome, cls, look]) => [id, Object.assign(pessoa(id, nome, cls, 0, look), { cls: undefined, vivo: 1 })]),
  );
}
function passeio() {
  const m = new Traidor(1 + Math.floor(Math.random() * 1e9)),
    t = performance.now();
  m.entra(1, CH.name, CH.cls);
  m.inicia(t - TR.papel + 3500, 1);
  monta({ ...m.comeco(1), falta: 3500, m, eu: 1, P: povo([[1, CH.name, CH.cls, effLook()]]), expulsos: new Set() });
}
/* partida de teste do ADM: as mesmas regras, no próprio aparelho, com bonecos no lugar dos outros. O servidor nem
   fica sabendo, então não há prêmio nem aviso para ninguém. */
function teste(n, quero) {
  if (!isAdm()) return;
  if (RUN) return log('Saia da dungeon para testar.', 'b');
  const m = new Traidor(1 + Math.floor(Math.random() * 1e9)),
    C = ['guerreiro', 'arqueira', 'mago', 'sacerdotisa', 'monge', 'necromante', 'guardiao', 'invocador'].filter(
      c => c !== CH.cls,
    ),
    t = performance.now(),
    P = [[1, CH.name, CH.cls, effLook()]];
  for (let i = 0; i < n - 1; i++) P.push([i + 2, NOMES_TESTE[i], C[i % C.length], null]);
  for (const [id, nome, cls] of P) m.entra(id, nome, cls);
  m.inicia(t - TR.papel + 4500);
  escolhePapel(m, 1, quero);
  monta({ ...m.comeco(1), falta: 4500, m, B: new Bonecos(m, 1), eu: 1, P: povo(P), expulsos: new Set() });
}
function barraTeste(L) {
  const m = L.m,
    b = document.createElement('details'),
    A = {
      ver: ['Ver tudo', () => (L.tudo = !L.tudo)],
      para: ['Parar bonecos', () => (L.B.parados = !L.B.parados)],
      livre: ['Sem espera', () => (L.livre = !L.livre)],
      reu: ['Reunião agora', () => m.fase === 'jogo' && m.reune(m.P.get(L.eu), null)],
      selo: [
        'Abrir selos',
        () => {
          while (m.fase === 'jogo' && m.falta.length) m.abreSelo(m.t);
        },
      ],
      cai: ['Me derrubar', () => m.fase === 'jogo' && m.P.get(L.eu).vivo && m.cai(m.P.get(L.eu))],
    };
  if (L.papel) delete A.cai; // traidor caído encerra a partida
  b.id = 'trTeste';
  b.innerHTML = `<summary>Teste</summary>${Object.entries(A)
    .map(([k, a]) => `<button data-k="${k}" aria-pressed="false">${a[0]}</button>`)
    .join('')}`;
  b.querySelectorAll('[data-k]').forEach(
    x =>
      (x.onclick = () => {
        const r = A[x.dataset.k][1]();
        if (typeof r === 'boolean' && ['ver', 'para', 'livre'].includes(x.dataset.k)) x.setAttribute('aria-pressed', r);
      }),
  );
  L.el.append(b);
}
/* foto da partida de teste: com "Ver tudo" ligado, o ADM enxerga o castelo inteiro e o papel de cada um */
function fotoTeste(L) {
  const m = L.m,
    eu = m.P.get(L.eu);
  if (L.livre) {
    for (const k in eu.cd) eu.cd[k] = Math.min(eu.cd[k], m.t);
    eu.sinos = 1;
    if (m.fase === 'jogo') m.sinoT = Math.min(m.sinoT, m.t);
  }
  if (L.tudo) {
    m.raioDe = () => 99;
    const f = m.foto(L.eu);
    delete m.raioDe; // volta a valer a regra da classe
    return f;
  }
  return m.foto(L.eu);
}
function chama(de) {
  if (EST.jogo || svLuta() || RUN || document.getElementById('trAviso')) return;
  const a = document.createElement('div');
  a.id = 'trAviso';
  a.className = 'frame';
  a.innerHTML = `<span><b>${esc(de)}</b> está chamando para <b>O Traidor</b></span><button class="gbtn">Ver</button><button class="sbtn" aria-label="Fechar">✕</button>`;
  const [ver, x] = a.querySelectorAll('button');
  ver.onclick = () => {
    a.remove();
    openTraidor();
  };
  x.onclick = () => a.remove();
  document.body.append(a);
  setTimeout(() => a.remove(), 25e3);
}
export function trRecv(m) {
  if (!CH) return;
  const L = EST.jogo;
  if (m.k === 'info') {
    EST.info = { hoje: (EST.info || {}).hoje, ...m };
    EST.at = Date.now();
    if (naJanela()) openTraidor();
  } else if (m.k === 'chama') chama(m.de);
  else if (m.k === 'no') log(m.erro, 'b');
  else if (m.k === 'ini') {
    if (RUN) {
      olSend({ t: 'tr', k: 'larga' });
      return log('O Traidor começou, mas você estava numa dungeon.', 'b');
    }
    if (L && !L.m && !L.fim) return;
    if (EST.info) EST.info.dentro = false;
    monta({ ...m, P: povo(m.P), expulsos: new Set() });
  } else if (!L || L.m) return void (m.k === 'fim' && fim(m));
  else if (m.k === 'f') aplica(L, m);
  else if (m.k === 'av') avisou(L, m);
  else if (m.k === 'fala') falou(L, m);
  else if (m.k === 'fim') fim(m);
}
window.openTraidor = openTraidor;
