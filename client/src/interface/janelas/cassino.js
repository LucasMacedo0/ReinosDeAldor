import '../entrada/titulo.js'; // ordem de carga
import { ela } from '../../motor/personagem/aparencia.js';
import { $, fmt, ri, esc, pl, pls } from '../../core/util.js';
import { CH, saveAcct, ACCT } from '../../servicos/conta.js';
import { api, cloudFlush, CLOUD } from '../../servicos/nuvem.js';
import { track } from '../../regras/missoes.js';
import { sfx } from '../../motor/audio.js';
import { openCosmetics } from '../../jogo/heroi/cosmeticos.js';
import { openWin, ic, log, janelaFica } from '../base.js';
import { alertWin } from '../entrada/personagens.js';
/* =====================================================================
   CASSINO DA TAVERNA — dados, cartas (21) e roleta, jogados com fichas.
   As fichas são compradas com ouro do jogo. Não existe dinheiro real.
   1 ficha = 10 ouro (compra e troca de volta pelo mesmo valor).
   ===================================================================== */
const FICHA = 10;
function chips() {
  return CH.fichas || 0;
}
function addChips(n) {
  CH.fichas = Math.max(0, chips() + n);
  CH.casino = CH.casino || { ganho: 0, perdido: 0, jogos: 0 };
  if (n > 0) CH.casino.ganho += n;
  else CH.casino.perdido -= n;
}
let CAS = { msg: '', bet: 10, game: 'dados', bj: null, spin: null, dice: null };
function casinoHead() {
  return `<div class="cas-h"><span>${ic('ficha', 'inl')} Fichas: <b id="casF">${fmt(chips())}</b></span><span class="mut">Ouro: ${fmt(CH.gold)}</span></div>`;
}
function betBox() {
  return `<div class="cas-bet"><span>Aposta</span>${[5, 10, 50, 100, 500].map(v => `<button data-bet="${v}" aria-pressed="${CAS.bet === v}">${v}</button>`).join('')}<button data-bet="max" title="Todas as fichas">tudo</button></div>`;
}
function openCasino(game) {
  if (game) CAS.game = game;
  if (CAS.de !== CH.id) Object.assign(CAS, { de: CH.id, bj: null, dice: null, spin: null }); // a mesa era do outro personagem
  const g = CAS.game;
  const tabs = `<div class="tabs"><button data-g="dados" aria-pressed="${g === 'dados'}">Dados</button><button data-g="cartas" aria-pressed="${g === 'cartas'}">Cartas · 21</button><button data-g="roleta" aria-pressed="${g === 'roleta'}">Roleta</button><button data-g="caixa" aria-pressed="${g === 'caixa'}">Caixa</button></div>`;
  let body = '';
  if (g === 'caixa') {
    const st = CH.casino || { ganho: 0, perdido: 0 };
    body = `<p class="say">“Bem-${ela() ? 'vinda' : 'vindo'} ao salão! Aqui se joga só com fichas. Cada ficha vale ${FICHA} ouro, e você troca de volta quando quiser.”</p>
      <div class="row"><div>Comprar fichas<small>${FICHA} ouro cada · com seu ouro dá para comprar até <b>${fmt(Math.floor(CH.gold / FICHA))}</b> ${pls(fmt(Math.floor(CH.gold / FICHA)), 'ficha', 'fichas')}</small></div><div class="cas-buy">${[10, 50, 100, 1000].map(n => `<button data-buy="${n}" ${CH.gold >= n * FICHA ? '' : 'disabled'} title="${CH.gold >= n * FICHA ? '' : 'Falta ' + fmt(n * FICHA - CH.gold) + ' ouro'}">+${fmt(n)}<small>${fmt(n * FICHA)} ouro</small></button>`).join('')}<button data-buy="max" ${CH.gold >= FICHA ? '' : 'disabled'}>Máximo<small>${pl(fmt(Math.floor(CH.gold / FICHA)), 'ficha', 'fichas')}</small></button></div></div>
      ${CH.gold < FICHA ? '<p class="down">Você não tem ouro suficiente. Ganhe ouro nas dungeons, vendendo itens ou minérios.</p>' : ''}${CAS.msg ? `<p class="up">${CAS.msg}</p>` : ''}
      <div class="row"><div>Trocar fichas por ouro<small>${FICHA} ouro cada</small></div><button data-sell="1" ${chips() ? '' : 'disabled'}>Trocar todas (${fmt(chips() * FICHA)} ouro)</button></div>
      <div class="acts"><button class="gbtn" id="casCos">Loja de asas, auras e chapéus</button></div><p class="mut">Fichas ganhas: ${fmt(st.ganho)} · perdidas: ${fmt(st.perdido)}. Jogue por diversão: a casa sempre tem uma pequena vantagem.</p>`;
  } else if (g === 'dados') {
    const d = CAS.dice;
    body = `${betBox()}<div class="dice-t"><canvas id="diceC" width="260" height="110"></canvas><div id="diceR" class="cas-res">${d && d.msg ? d.msg : 'Escolha um palpite e role os dois dados.'}</div></div>
      <div class="cas-opts"><button data-dice="baixo">Baixo (2–6)<small>paga 1×</small></button><button data-dice="sete">Sete<small>paga 4×</small></button><button data-dice="alto">Alto (8–12)<small>paga 1×</small></button><button data-dice="par">Dupla<small>paga 5×</small></button></div>`;
  } else if (g === 'cartas') {
    const b = CAS.bj;
    const hand = (h, hide) =>
      h.map((c, i) => (hide && i === 1 ? '<span class="pcard back"></span>' : cardHtml(c))).join('');
    body = `${betBox()}<div class="bj">${b ? `<div>Banca: <b>${b.done ? bjVal(b.d) : '?'}</b></div><div class="hand">${hand(b.d, !b.done)}</div><div>Você: <b>${bjVal(b.p)}</b></div><div class="hand">${hand(b.p)}</div>` : '<p class="mut">Chegue o mais perto de 21 sem passar. Figuras valem 10 e o Ás vale 1 ou 11. A banca compra até 17.</p>'}
      <div class="cas-res">${b && b.msg ? b.msg : ''}</div></div>
      <div class="cas-opts">${!b || b.done ? '<button data-bj="deal" class="gbtn">Distribuir</button>' : '<button data-bj="hit">Pedir carta</button><button data-bj="stand">Parar</button>' + (b.p.length === 2 && chips() >= b.bet ? '<button data-bj="double">Dobrar</button>' : '')}</div>`;
  } else {
    body = `${betBox()}<div class="rol"><canvas id="rolC" width="230" height="230"></canvas><div class="cas-res" id="rolR">${CAS.spin && CAS.spin.msg ? CAS.spin.msg : 'Aposte numa cor, em par/ímpar ou num número.'}</div></div>
      <div class="cas-opts"><button data-rol="v">Vermelho<small>1×</small></button><button data-rol="p">Preto<small>1×</small></button><button data-rol="par">Par<small>1×</small></button><button data-rol="imp">Ímpar<small>1×</small></button><button data-rol="baixo">1–18<small>1×</small></button><button data-rol="alto">19–36<small>1×</small></button></div>
      <div class="cas-num"><input id="rolN" type="number" min="0" max="36" value="${CAS.num ?? 7}"><button data-rol="n">Número exato<small>35×</small></button></div>`;
  }
  openWin('Cassino da Taverna', casinoHead() + tabs + body, {
    wide: 1,
    after: b => {
      b.querySelectorAll('[data-g]').forEach(x => (x.onclick = () => openCasino(x.dataset.g)));
      b.querySelectorAll('[data-bet]').forEach(
        x =>
          (x.onclick = () => {
            CAS.bet = x.dataset.bet === 'max' ? Math.max(1, chips()) : +x.dataset.bet;
            openCasino();
          }),
      );
      b.querySelectorAll('[data-buy]').forEach(
        x =>
          (x.onclick = () => {
            const n = x.dataset.buy === 'max' ? Math.floor(CH.gold / FICHA) : +x.dataset.buy;
            if (n <= 0 || CH.gold < n * FICHA) return;
            CH.gold -= n * FICHA;
            CH.fichas = chips() + n;
            sfx('coins');
            CAS.msg = `Você comprou ${pl(fmt(n), 'ficha', 'fichas')} por ${fmt(n * FICHA)} ouro.`;
            saveAcct();
            openCasino();
            CAS.msg = '';
          }),
      );
      const cc = b.querySelector('#casCos');
      if (cc) cc.onclick = () => openCosmetics();
      const sl = b.querySelector('[data-sell]');
      if (sl)
        sl.onclick = () => {
          const v = chips() * FICHA;
          CH.gold += v;
          CH.fichas = 0;
          sfx('coins');
          CAS.msg = `Você trocou suas fichas por ${fmt(v)} ouro.`;
          saveAcct();
          openCasino();
          CAS.msg = '';
        };
      b.querySelectorAll('[data-dice]').forEach(x => (x.onclick = () => playDice(x.dataset.dice)));
      b.querySelectorAll('[data-bj]').forEach(x => (x.onclick = () => playBJ(x.dataset.bj)));
      b.querySelectorAll('[data-rol]').forEach(
        x => (x.onclick = () => playRoulette(x.dataset.rol, +(b.querySelector('#rolN') || {}).value || 0)),
      );
      if (g === 'dados') drawDice();
      if (g === 'roleta') drawWheel(CAS.spin ? CAS.spin.ang : 0, CAS.spin && CAS.spin.done ? CAS.spin.n : null);
    },
  });
}
/* no site quem sorteia é o servidor; aqui só aparece o resultado */
const casOn = () => !!(window.ONLINE && ACCT && ACCT.online);
async function casPede(o) {
  if (CAS.oc) return null;
  CAS.oc = 1;
  const dono = CH;
  try {
    if (!CLOUD.revs[CH.id]) {
      saveAcct();
      await cloudFlush();
    }
    const d = await api('cassino', { method: 'POST', body: { id: CH.id, ...o } });
    return CH === dono ? d : null; // trocou de personagem no meio: o servidor acerta as fichas do certo
  } catch (e) {
    alertWin(esc(e.message));
    return null;
  } finally {
    CAS.oc = 0;
  }
}
function casPaga(d, nova = true) {
  if (!CH) return;
  CH.casino = CH.casino || { ganho: 0, perdido: 0, jogos: 0 };
  CH.casino.sn = d.n;
  if (nova) CH.casino.jogos++; // cada carta pedida contava como um jogo
  CH.fichas = Math.max(0, chips() + d.delta);
  if (d.delta > 0) CH.casino.ganho += d.delta;
  else CH.casino.perdido -= d.delta;
  saveAcct();
}
const casAposta = () => {
  const v = Math.min(CAS.bet, chips());
  if (v <= 0) alertWin('Você não tem fichas. Compre no Caixa.');
  return Math.floor(v);
};
const casCarta = c => ({ s: NAIPES[Math.floor(c / 13)], v: VALS[c % 13] });
function takeBet() {
  const v = Math.min(CAS.bet, chips());
  if (v <= 0) {
    alertWin('Você não tem fichas. Compre no Caixa.');
    return 0;
  }
  addChips(-v);
  CH.casino.jogos++;
  track('cassino');
  return v;
}
/* ---------- dados ---------- */
async function playDice(kind) {
  if (CAS.dice && CAS.dice.rolling) return;
  const on = casOn(),
    v = on ? casAposta() : takeBet();
  if (!v) return;
  const fica = janelaFica();
  const R = on ? await casPede({ jogo: 'dados', q: kind, v }) : null;
  if (on && !R) return;
  if (on) track('cassino');
  sfx('click');
  const a = on ? R.a : ri(1, 6),
    b = on ? R.b : ri(1, 6),
    s = a + b;
  CAS.dice = { rolling: 1, t0: performance.now(), a, b, msg: '' };
  const win = kind === 'baixo' ? s <= 6 : kind === 'alto' ? s >= 8 : kind === 'sete' ? s === 7 : a === b,
    mult = { baixo: 1, alto: 1, sete: 4, par: 5 }[kind];
  if (on) casPaga(R);
  const anim = () => {
    if (!CAS.dice) return;
    /* fechou a janela no meio: a rodada termina do mesmo jeito. Antes os dados ficavam presos até recarregar o jogo */
    const aberta = !!$('diceC'),
      k = (performance.now() - CAS.dice.t0) / 900;
    if (k < 1) {
      if (aberta) drawDice(ri(1, 6), ri(1, 6), k);
      requestAnimationFrame(anim);
      return;
    }
    CAS.dice.rolling = 0;
    if (win) {
      if (!on) addChips(v * (mult + 1));
      sfx('coins');
    }
    CAS.dice.msg = `Saiu <b>${a} + ${b} = ${s}</b>. ${win ? `<span class="up">Você ganhou ${pl(fmt(v * mult), 'ficha', 'fichas')}!</span>` : `<span class="down">Perdeu ${pl(fmt(v), 'ficha', 'fichas')}.</span>`}`;
    if (aberta) openCasino();
    else if (win) log(`Dados: você ganhou ${pl(fmt(v * mult), 'ficha', 'fichas')}.`, 'y');
  };
  if (fica()) openCasino();
  requestAnimationFrame(anim);
}
function drawDice(a, b, k = 1) {
  const c = $('diceC');
  if (!c) return;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#1f5e38';
  g.beginPath();
  g.roundRect(4, 4, c.width - 8, c.height - 8, 12);
  g.fill();
  g.strokeStyle = '#6a4426';
  g.lineWidth = 6;
  g.stroke();
  const d = CAS.dice;
  a = a || (d ? d.a : 6);
  b = b || (d ? d.b : 6);
  [
    [a, 80],
    [b, 180],
  ].forEach(([n, x], i) => {
    const j = k < 1 ? Math.sin(k * 30 + i) * 10 * (1 - k) : 0,
      y = 55 + j,
      r = k < 1 ? (1 - k) * Math.sin(k * 20 + i * 2) : 0;
    g.save();
    g.translate(x, y);
    g.rotate(r);
    g.fillStyle = '#f4ecd8';
    g.beginPath();
    g.roundRect(-24, -24, 48, 48, 9);
    g.fill();
    g.strokeStyle = '#b8a888';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#a82020';
    const P = {
      1: [[0, 0]],
      2: [
        [-1, -1],
        [1, 1],
      ],
      3: [
        [-1, -1],
        [0, 0],
        [1, 1],
      ],
      4: [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ],
      5: [
        [-1, -1],
        [1, -1],
        [0, 0],
        [-1, 1],
        [1, 1],
      ],
      6: [
        [-1, -1],
        [1, -1],
        [-1, 0],
        [1, 0],
        [-1, 1],
        [1, 1],
      ],
    }[n];
    for (const [px, py] of P) {
      g.beginPath();
      g.arc(px * 12, py * 12, 4.6, 0, 7);
      g.fill();
    }
    g.restore();
  });
}
/* ---------- cartas (21) ---------- */
const NAIPES = ['♠', '♥', '♦', '♣'],
  VALS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
function newDeck() {
  const d = [];
  for (const s of NAIPES) for (const v of VALS) d.push({ s, v });
  for (let i = d.length - 1; i > 0; i--) {
    const j = ri(0, i);
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
function cardHtml(c) {
  return `<span class="pcard${c.s === '♥' || c.s === '♦' ? ' red' : ''}">${c.v}<i>${c.s}</i></span>`;
}
function bjVal(h) {
  let t = 0,
    a = 0;
  for (const c of h) {
    t += c.v === 'A' ? 11 : 'JQK'.includes(c.v) || c.v === '10' ? 10 : +c.v;
    if (c.v === 'A') a++;
  }
  while (t > 21 && a) {
    t -= 10;
    a--;
  }
  return t;
}
async function bjOnline(act) {
  let v = 0;
  if (act === 'deal') {
    if (CAS.bj && !CAS.bj.done) return;
    v = casAposta();
    if (!v) return;
  } else if (!CAS.bj || CAS.bj.done) return;
  const fica = janelaFica();
  let d = await casPede({ jogo: 'cartas', q: act, v });
  if (!d && act === 'deal') {
    d = await casPede({ jogo: 'cartas', q: 'ver' });
    if (!d) return;
  }
  if (!d) return;
  if (act === 'deal') track('cassino');
  casPaga(d, act === 'deal');
  sfx(d.paga > d.v ? 'coins' : 'click');
  const b = (CAS.bj = { dk: [], bet: d.v, p: d.p.map(casCarta), d: d.d.map(casCarta), done: d.fim ? 1 : 0, msg: '' });
  if (!d.fim) {
    if (b.d.length < 2) b.d.push({ s: NAIPES[0], v: '2' });
    return void (fica() && openCasino());
  }
  const pv = bjVal(b.p),
    dv = bjVal(b.d),
    pay = d.paga;
  b.msg =
    pv > 21
      ? `<span class="down">Passou de 21! Perdeu ${pl(fmt(b.bet), 'ficha', 'fichas')}.</span>`
      : d.nat && pay > b.bet
        ? `<span class="up">Vinte e um de primeira! Ganhou ${pl(fmt(pay - b.bet), 'ficha', 'fichas')}.</span>`
        : pay > b.bet
          ? `<span class="up">Você venceu! Ganhou ${pl(fmt(b.bet), 'ficha', 'fichas')}.</span>`
          : pay === b.bet
            ? 'Empate: a aposta volta para você.'
            : `<span class="down">A banca venceu com ${dv}. Perdeu ${pl(fmt(b.bet), 'ficha', 'fichas')}.</span>`;
  if (fica()) openCasino();
  else if (pay > 0) log(`Cartas: voltaram ${pl(fmt(pay), 'ficha', 'fichas')}.`, 'y');
}
function playBJ(act) {
  if (casOn()) return bjOnline(act);
  let b = CAS.bj;
  if (act === 'deal') {
    const v = takeBet();
    if (!v) return;
    const dk = newDeck();
    b = CAS.bj = { dk, bet: v, p: [dk.pop(), dk.pop()], d: [dk.pop(), dk.pop()], done: 0, msg: '' };
    sfx('click');
    if (bjVal(b.p) === 21) return bjEnd(true);
  } else if (!b || b.done) return;
  else if (act === 'hit') {
    b.p.push(b.dk.pop());
    sfx('click');
    if (bjVal(b.p) > 21) return bjEnd();
  } else if (act === 'double') {
    if (chips() < b.bet) return;
    addChips(-b.bet);
    b.bet *= 2;
    b.p.push(b.dk.pop());
    return bjEnd();
  } else if (act === 'stand') return bjEnd();
  openCasino();
}
function bjEnd(natural) {
  const b = CAS.bj;
  b.done = 1;
  const pv = bjVal(b.p);
  if (pv <= 21 && !natural) while (bjVal(b.d) < 17) b.d.push(b.dk.pop());
  const dv = bjVal(b.d);
  let pay = 0,
    msg;
  if (pv > 21) msg = `<span class="down">Passou de 21! Perdeu ${pl(fmt(b.bet), 'ficha', 'fichas')}.</span>`;
  else if (natural && dv !== 21) {
    pay = Math.floor(b.bet * 2.5);
    msg = `<span class="up">Vinte e um de primeira! Ganhou ${pl(fmt(pay - b.bet), 'ficha', 'fichas')}.</span>`;
  } else if (dv > 21 || pv > dv) {
    pay = b.bet * 2;
    msg = `<span class="up">Você venceu! Ganhou ${pl(fmt(b.bet), 'ficha', 'fichas')}.</span>`;
  } else if (pv === dv) {
    pay = b.bet;
    msg = 'Empate: a aposta volta para você.';
  } else msg = `<span class="down">A banca venceu com ${dv}. Perdeu ${pl(fmt(b.bet), 'ficha', 'fichas')}.</span>`;
  if (pay) {
    addChips(pay);
    sfx('coins');
  }
  b.msg = msg;
  openCasino();
}
/* ---------- roleta ---------- */
const ROL = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7,
  28, 12, 35, 3, 26,
];
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
async function playRoulette(kind, num) {
  if (CAS.spin && !CAS.spin.done) return;
  num = Math.floor(num);
  if (kind === 'n') CAS.num = num; // continua no campo para a próxima rodada
  if (kind === 'n' && (num < 0 || num > 36)) return alertWin('Escolha um número de 0 a 36.');
  const on = casOn(),
    v = on ? casAposta() : takeBet();
  if (!v) return;
  const fica = janelaFica();
  const R = on ? await casPede({ jogo: 'roleta', q: kind, num, v }) : null;
  if (on && !R) return;
  if (on) {
    casPaga(R);
    track('cassino');
  }
  const n = on ? R.n : ROL[ri(0, 36)],
    idx = ROL.indexOf(n),
    seg = (Math.PI * 2) / 37,
    end = Math.PI * 2 * 5 - idx * seg - seg / 2 - Math.PI / 2;
  CAS.spin = { t0: performance.now(), ang: 0, end, n, done: 0, msg: 'Girando…' };
  sfx('click');
  if (fica()) openCasino('roleta');
  const win =
      kind === 'v'
        ? RED.has(n)
        : kind === 'p'
          ? n && !RED.has(n)
          : kind === 'par'
            ? n && n % 2 === 0
            : kind === 'imp'
              ? n % 2 === 1
              : kind === 'baixo'
                ? n >= 1 && n <= 18
                : kind === 'alto'
                  ? n >= 19
                  : n === num,
    mult = kind === 'n' ? 35 : 1;
  const anim = () => {
    const s = CAS.spin;
    if (!s) return;
    const k = Math.min(1, (performance.now() - s.t0) / 3200),
      e = 1 - Math.pow(1 - k, 3);
    s.ang = s.end * e;
    drawWheel(s.ang, k >= 1 ? n : null);
    if (k < 1) {
      requestAnimationFrame(anim);
      return;
    }
    s.done = 1;
    if (win) {
      if (!on) addChips(v * (mult + 1));
      sfx('coins');
    }
    s.msg = `Saiu <b style="color:${n === 0 ? '#5bd06a' : RED.has(n) ? '#ff6b6b' : '#ddd'}">${n}${n ? (RED.has(n) ? ' vermelho' : ' preto') : ' verde'}</b>. ${win ? `<span class="up">Ganhou ${pl(fmt(v * mult), 'ficha', 'fichas')}!</span>` : `<span class="down">Perdeu ${pl(fmt(v), 'ficha', 'fichas')}.</span>`}`;
    if ($('rolC')) openCasino('roleta');
    else if (CH)
      log(
        win ? `Roleta: saiu ${n}, você ganhou ${pl(fmt(v * mult), 'ficha', 'fichas')}.` : `Roleta: saiu ${n}.`,
        win ? 'y' : 'w',
      ); // a janela fechada não abre sozinha em cima do jogo
  };
  requestAnimationFrame(anim);
}
function drawWheel(ang, res) {
  const c = $('rolC');
  if (!c) return;
  const g = c.getContext('2d'),
    R = 108,
    cx = 115,
    cy = 115,
    seg = (Math.PI * 2) / 37;
  g.clearRect(0, 0, 230, 230);
  g.fillStyle = '#4a3020';
  g.beginPath();
  g.arc(cx, cy, R + 6, 0, 7);
  g.fill();
  ROL.forEach((n, i) => {
    const a0 = ang + i * seg;
    g.fillStyle = n === 0 ? '#2a8a4a' : RED.has(n) ? '#b02a2a' : '#1c1c22';
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, R, a0, a0 + seg);
    g.fill();
    g.save();
    g.translate(cx, cy);
    g.rotate(a0 + seg / 2);
    g.fillStyle = '#fff';
    g.font = '700 9px "Nunito Sans",sans-serif';
    g.textAlign = 'center';
    g.fillText(n, R - 12, 3);
    g.restore();
  });
  g.fillStyle = '#c8963a';
  g.beginPath();
  g.arc(cx, cy, 30, 0, 7);
  g.fill();
  g.fillStyle = '#e8b440';
  g.beginPath();
  g.arc(cx, cy, 12, 0, 7);
  g.fill();
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(cx - 8, 2);
  g.lineTo(cx + 8, 2);
  g.lineTo(cx, 18);
  g.fill();
  if (res != null) {
    g.fillStyle = 'rgba(0,0,0,.6)';
    g.beginPath();
    g.arc(cx, cy, 28, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '900 22px "Nunito Sans",sans-serif';
    g.textAlign = 'center';
    g.fillText(res, cx, cy + 8);
  }
}

export { openCasino };
