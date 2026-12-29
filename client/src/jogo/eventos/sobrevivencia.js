/* ARENA DE SOBREVIVÊNCIA (v135): janela de inscrição, a tela da luta e o resultado.
   No online o servidor decide tudo; aqui só se mostra e se manda para onde andar. No treino o aparelho
   roda as mesmas regras, sem prêmio. */
import { evRende } from '../../regras/atributos.js';
import { held } from '../heroi/movimento.js';
import './eventos.js'; // ordem de carga
import { esc, fmt, $, pl } from '../../core/util.js';
import { CH, salvaJa } from '../../servicos/conta.js';
import { now, RUN } from '../../core/estado.js';
import { openWin, uiCloseAll, log } from '../../interface/base.js';
import { OL, olSend } from '../../rede/online.js';
import { buildLook, defaultLook, effLook } from '../../motor/personagem/aparencia.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { bloqueados } from '../../compartilhado/cenarios.js';
import { Compasso, Nitidez, Previsao, horaDeMandar, rumo, segueCam, sumiu } from './fluidez.js';
import { gainXp } from '../heroi/experiencia.js';
import { evGanhou } from './eventos.js';
import { EV_TITS } from '../../dados/eventos.js';
import { glowTex } from '../../motor/efeitos/particulas.js';
import { textoPronto } from '../../motor/desenho/carimbos.js';
import { gq } from '../../motor/desenho/quadro.js';
import { ligaTela } from '../../motor/desenho/ajustes-safari.js';
import { sfx } from '../../motor/audio.js';
import {
  Sobrevivencia,
  svCenario,
  SV,
  SV_ARMAS,
  SV_ARMADURAS,
  svPremio,
} from '../../compartilhado/sobrevivencia-motor.js';
import { svPalco, svChao, svReflexo, svPecas, svPeca, svLuzes, svCartaz, svItem } from './sobrevivencia-arte.js';

const T = 32,
  EST = { info: null, at: 0, pedido: null, luta: null };
const relogio = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const online = () => !!(window.ONLINE && OL.on);

/* ---------- janela ---------- */
function status() {
  const I = EST.info;
  if (!online()) return { t: 'A arena com outros jogadores só existe no jogo online.' };
  if (!I) return { t: 'Consultando a arena…' };
  const agora = I.agora + (Date.now() - EST.at),
    fila = I.aberta && I.aberta > agora;
  if (I.dentro && fila)
    return {
      aberta: 1,
      t: `<b>Você está na fila!</b> Começa em <i class="sv-conta">${relogio(I.aberta - agora)}</i> · ${I.n} de ${SV.vagas}`,
      btn: ['sair', 'Sair da fila', 'sbtn'],
    };
  return {
    aberta: 1,
    t: fila
      ? `<b>Fila aberta!</b> Começa em <i class="sv-conta">${relogio(I.aberta - agora)}</i> · ${I.n} na fila`
      : '<b>Arena livre.</b> Entre quando quiser.',
    btn: ['entrar', 'Lutar agora', 'gbtn'],
  };
}

export function openSobrevivencia() {
  if (online() && Date.now() - EST.at > 2000) olSend({ t: 'sv', k: 'quero' });
  const w = (CH.fest && CH.fest.w && CH.fest.w.sobre) || 0,
    s = status(),
    premio = (rot, pos) => {
      const p = svPremio(pos),
        r = evRende(CH.lvl, (SV.duracao / 1000) * p.vezes);
      return `<tr><th>${rot}</th><td>até ${fmt(r.xp)} XP</td><td>até ${fmt(r.ouro)} ouro</td><td>✦ ${p.selos}</td></tr>`;
    };
  openWin(
    'Arena de sobrevivência',
    `<div class="sv-jan">
      <div class="sv-col">
        <div class="sv-capa"><canvas width="360" height="150" id="svCapa"></canvas><p>Todos entram de mãos vazias. Pegue o que achar no chão e sobreviva enquanto a mata se fecha.</p></div>
        <div class="sv-est${s.aberta ? ' on' : ''}"><span>${s.t}</span>${s.btn ? `<button class="${s.btn[2]} big" data-sv="${s.btn[0]}">${s.btn[1]}</button>` : ''}</div>
        <div class="acts"><button class="sbtn" data-sv="treino">Treinar contra bots (sem prêmio)</button></div>
        <p class="sv-dia">✦ Selos de hoje: <b>${Math.min(SV.selosDia, (EST.info && EST.info.hoje) || 0)} de ${SV.selosDia}</b></p>
        <p class="mut">Aberta o dia todo. A luta começa em 15 segundos; faltou gente, bots completam as ${SV.vagas} vagas. Depois dos ${SV.selosDia} selos do dia você ainda ganha XP e ouro. Quem fica mais tempo de pé ganha mais.</p>
      </div>
      <div class="sv-col">
        <h4>Prêmios no seu nível</h4>
        <table class="sv-tab">${premio('1º lugar', 1)}${premio('2º e 3º', 2)}${premio('4º ao 6º', 4)}${premio('Demais', 7)}</table>
        <h4>Títulos</h4>
        <div class="sv-tits">${EV_TITS.filter(q => q[2] === 'sobre')
          .map(
            q =>
              `<div class="${w >= q[3] ? 'ok' : ''}"><b style="color:${q[1]}">${q[0]}</b><span>${w >= q[3] ? '✓ seu' : `${w} de ${pl(q[3], 'vitória', 'vitórias')}`}</span></div>`,
          )
          .join('')}</div>
        <h4>Na arena</h4>
        <ul class="sv-regras"><li>Seu equipamento e suas habilidades não contam.</li><li>Armas melhores e armadura de ferro ficam no meio.</li><li>Fora do círculo a vida some. Quem cai não volta.</li><li>Selos valem na loja de Eventos.</li></ul>
      </div></div>`,
    {
      ico: 'sparkles',
      cls: 'medio sv-win',
      after: b => {
        capa(b.querySelector('#svCapa'));
        b.querySelectorAll('[data-sv]').forEach(
          x =>
            (x.onclick = () => {
              const k = x.dataset.sv;
              if (k === 'treino') return treino();
              if (k === 'entrar' && RUN) return log('Saia da dungeon para entrar na fila.', 'b');
              olSend({ t: 'sv', k });
            }),
        );
      },
    },
  );
}
/* cartaz da janela: um pedaço da arena com as armas no chão */
function capa(c) {
  if (!c) return;
  const g = c.getContext('2d');
  svCartaz(g, 360, 150);
  ['adaga', 'espada', 'machado', 'arco', 'lanca', 'pocao'].forEach((k, i) => {
    g.save();
    g.translate(52 + i * 51, 96 + (i % 2) * 14);
    brilho(g, k);
    g.scale(1.3, 1.3);
    g.rotate(k === 'pocao' ? 0 : -0.7);
    svItem(g, k);
    g.restore();
  });
}
function brilho(g, k) {
  const cor = k === 'pocao' ? '#ff5a78' : SV_ARMAS[k] ? '#ffd66e' : '#82beff';
  g.globalAlpha = 0.55;
  g.drawImage(glowTex(cor), -20, -20, 40, 40);
  g.globalAlpha = 1;
}
const naJanela = () => !$('win').hidden && $('win').dataset.t === 'arena' && $('winB').querySelector('.sv-jan');
setInterval(() => {
  if (naJanela()) {
    const i = $('winB').querySelector('.sv-conta'),
      I = EST.info;
    if (i && I) {
      const agora = I.agora + (Date.now() - EST.at),
        alvo = I.aberta;
      i.textContent = relogio(alvo - agora);
      if (alvo <= agora) olSend({ t: 'sv', k: 'quero' });
    }
  }
  /* depois de conectar (ou reconectar), pergunta: luta em andamento, prêmio esperando, fila aberta */
  if (online() && CH && OL.ws && OL.ws.readyState === 1 && EST.pedido !== OL.ws) {
    EST.pedido = OL.ws;
    setTimeout(() => olSend({ t: 'sv', k: 'quero' }), 2500);
  }
}, 1000);

/* ---------- a luta ---------- */
export function monta(d) {
  fecha();
  uiCloseAll();
  const el = document.createElement('div');
  el.id = 'sv';
  el.innerHTML = `<canvas id="svC"></canvas>
    <div class="sv-topo"><span id="svVivos"></span><span id="svTempo"></span><span id="svZona"></span></div>
    <button class="sv-sair sbtn" id="svSair">Sair</button>
    <canvas id="svMini" width="${(d.W || SV.W) * 3}" height="${(d.H || SV.H) * 3}"></canvas>
    <div id="svFeed"></div>
    <div id="svCentro"></div>
    <div class="sv-base"><div class="sv-vida"><i id="svHp"></i><b id="svHpN"></b></div><div class="sv-equip"><span><canvas width="40" height="40" id="svIc1"></canvas><em id="svArma"></em></span><span><canvas width="40" height="40" id="svIc2"></canvas><em id="svArm"></em></span></div></div>
    <div id="svStick"><i></i></div>
    <div class="sv-acoes"><button id="svPot"><canvas width="44" height="44" id="svIc3"></canvas><b id="svPotN">0</b></button><button id="svAtk">⚔</button></div>
    <p class="sv-teclas">WASD ou setas para andar · Espaço ou clique para atacar · Q bebe poção</p>`;
  if (matchMedia('(pointer:coarse)').matches) el.classList.add('toque');
  document.body.append(el);
  window.SV_ON = true;
  held.length = 0; // a tecla que estava apertada é solta aqui dentro, e o jogo de fora nunca ficaria sabendo
  const cen = d.cenario || svCenario(d.semente),
    L = Object.assign(d, {
      el,
      c: el.querySelector('#svC'),
      g: null,
      palco: svPalco(cen),
      bloq: bloqueados(cen.O, d.W || SV.W),
      prev: new Previsao(),
      compasso: new Compasso(),
      nit: new Nitidez(),
      W: d.W || SV.W,
      H: d.H || SV.H,
      teclas: new Set(),
      stick: [0, 0],
      atk: 0,
      pot: 0,
      ult: '',
      ultT: 0,
      cam: null,
      fx: [],
      feed: [],
      caiu: 0,
    });
  L.g = ligaTela(L.c.getContext('2d'));
  el.querySelector('#svSair').onclick = () => {
    if (L.fim || L.treino) return fecha();
    if (L.co) {
      if (L.co.local || confirm(L.co.sairTx || 'Sair da expedição? Um ajudante fica no seu lugar.')) {
        L.co.sai();
        fecha();
      }
    } else if (L.caiu || confirm('Sair da luta? Você perde o prêmio.')) {
      if (!L.caiu) olSend({ t: 'sv', k: 'larga' });
      fecha();
    }
  };
  const atk = el.querySelector('#svAtk'),
    liga = v => e => {
      e.preventDefault();
      L.atk = v;
      atk.classList.toggle('on', !!v);
    };
  atk.onpointerdown = liga(1);
  atk.onpointerup = atk.onpointercancel = atk.onpointerleave = liga(0);
  el.querySelector('#svPot').onpointerdown = e => {
    e.preventDefault();
    L.pot = 1;
  };
  L.c.onpointerdown = e => {
    if (e.pointerType === 'mouse') L.atk = 1;
  };
  L.c.onpointerup = e => {
    if (e.pointerType === 'mouse') L.atk = 0;
  };
  const stick = el.querySelector('#svStick'),
    bolinha = stick.firstChild;
  let dedo = null;
  const mexe = e => {
    const r = stick.getBoundingClientRect();
    let x = (e.clientX - r.x - r.width / 2) / (r.width / 2.6),
      y = (e.clientY - r.y - r.height / 2) / (r.height / 2.6);
    const n = Math.hypot(x, y);
    if (n > 1) {
      x /= n;
      y /= n;
    }
    L.stick = n < 0.25 ? [0, 0] : [x, y];
    bolinha.style.transform = `translate(${x * 34}px,${y * 34}px)`;
  };
  stick.onpointerdown = e => {
    e.preventDefault();
    dedo = e.pointerId;
    stick.setPointerCapture(dedo);
    mexe(e);
  };
  stick.onpointermove = e => e.pointerId === dedo && mexe(e);
  stick.onpointerup = stick.onpointercancel = () => {
    dedo = null;
    L.stick = [0, 0];
    bolinha.style.transform = '';
  };
  EST.luta = L;
  L.quadro = performance.now();
  requestAnimationFrame(desenha);
}
export function fecha() {
  const L = EST.luta;
  if (!L) return;
  EST.luta = null;
  window.SV_ON = false;
  L.el.remove();
}

/* teclado: enquanto a arena está na tela, o jogo de trás não recebe tecla nenhuma */
const DIR = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1 };
function tecla(e, v) {
  const L = EST.luta;
  if (!L) return;
  e.stopImmediatePropagation();
  /* recarregar, copiar e as teclas do navegador continuam funcionando */
  if ((v && (e.ctrlKey || e.metaKey)) || /^F\d+$/.test(e.key)) return;
  e.preventDefault();
  if (DIR[e.code]) v ? L.teclas.add(e.code) : L.teclas.delete(e.code);
  else if (e.code === 'Space' || e.code === 'KeyJ') L.atk = v;
  else if (v && !e.repeat && (e.code === 'KeyQ' || e.code === 'Digit1')) L.pot = 1;
  else if (v && !e.repeat && L.co && L.co.tecla && L.co.tecla(e.code)) return;
  else if (v && e.code === 'Escape') L.el.querySelector('#svSair').click();
}
addEventListener('keydown', e => tecla(e, 1), true);
addEventListener('keyup', e => tecla(e, 0), true);
/* trocou de janela com a tecla apertada: sem isto o herói seguia andando sozinho */
addEventListener('blur', () => {
  if (!EST.luta) return;
  EST.luta.teclas.clear();
  EST.luta.atk = 0;
});

/* uma pessoa da arena, no formato que o desenho dos heróis entende */
function pessoa(id, nome, cls, bot, look) {
  return {
    id,
    nome,
    cls,
    bot,
    spr: { type: 'lpc', img: buildLook(cls, { ...defaultLook(cls), ...(look || {}) }) },
    x: 0,
    y: 0,
    tx: null,
    ty: 0,
    hp: SV.vida,
    arma: 'punho',
    arm: 0,
    pot: 0,
    dir: 0,
    vivo: 1,
    moving: false,
    mt: 0,
    dur: 300,
    atkT: -9e9,
    hurtT: -9e9,
    anim: 'slash',
    ph: id % 7,
  };
}
/* posição nova de uma pessoa: a própria só confere, as outras andam até lá (fluidez.js) */
export function svChega(L, e, x, y, dir, vivo) {
  if (e.id === L.eu && vivo) {
    if (e.tx == null) {
      e.x = x;
      e.y = y;
    }
    e.tx = x;
    e.ty = y;
    L.prev.confere(x, y);
    if (!L.prev.andando) e.dir = dir;
  } else {
    if (e.id === L.eu) L.prev.zera();
    L.compasso.vai(e, x, y, performance.now());
    e.dir = dir;
  }
}
function aplica(d) {
  const L = EST.luta;
  if (!L) return;
  L.compasso.chegou(performance.now());
  L.z = d.z;
  for (const [id, x, y, hp, arma, arm, pot, dir, anda, vivo] of d.p) {
    const e = L.P.get(id);
    if (!e) continue;
    if (hp < e.hp - 0.9) e.hurtT = now;
    svChega(L, e, x, y, dir, vivo);
    Object.assign(e, { hp, arma, arm, pot, anda, vivo });
  }
  for (const v of d.e) {
    if (v[0] === 'item') L.I.set(v[1], { k: v[2], x: v[3], y: v[4] });
    else if (v[0] === 'pegou') {
      L.I.delete(v[1]);
      if (v[2] === L.eu) sfx('loot');
    } else if (v[0] === 'golpe') {
      const a = L.P.get(v[1]),
        b = L.P.get(v[2]);
      if (!a || !b) continue;
      a.atkT = now;
      a.anim = v[3] === 'arco' ? 'shoot' : 'slash';
      b.hurtT = now;
      if (v[3] === 'arco') L.fx.push({ t: now, x0: a.x, y0: a.y, x1: b.x, y1: b.y });
      if (v[1] === L.eu || v[2] === L.eu) sfx(v[3] === 'arco' ? 'arrow' : 'melee');
    } else if (v[0] === 'caiu') {
      const q = L.P.get(v[1]),
        k = L.P.get(v[2]);
      if (!q) continue;
      q.vivo = 0;
      q.deadT = now;
      L.feed.push({ t: now, s: k ? `${k.nome} derrubou ${q.nome}` : `${q.nome} ficou na mata` });
      if (v[1] === L.eu) {
        L.caiu = v[3];
        L.segue = v[2];
      }
    } else if (v[0] === 'cura' && v[1] === L.eu) sfx('heal');
  }
}

function comando(L) {
  const [x, y] = rumo(L);
  L.dx = x;
  L.dy = y;
  const c = { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, a: L.atk, p: L.pot },
    o = horaDeMandar(L, `${c.x},${c.y},${c.a},${c.p}`, performance.now());
  if (!o) return;
  Object.assign(c, o);
  L.pot = 0;
  if (L.co) L.co.envia(c);
  else if (L.treino) L.m.comando(L.eu, c);
  else olSend({ t: 'sv', k: 'in', ...c });
}

function icone(id, k) {
  const c = document.getElementById(id);
  if (!c || c.dataset.k === k) return;
  c.dataset.k = k;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.save();
  g.translate(c.width / 2, c.height / 2);
  g.scale(1.25, 1.25);
  g.rotate(k === 'pocao' || k === 'couro' || k === 'ferro' || k === 'punho' ? 0 : -0.75);
  svItem(g, k);
  g.restore();
}
const muda = (id, v) => {
  const e = document.getElementById(id);
  if (e && e._v !== v) {
    e._v = v;
    e.innerHTML = v;
  }
};

function painel(L, eu, vivos) {
  if (L.co) return L.co.painel(L, eu, muda, icone);
  muda('svVivos', `<b>${vivos}</b> de pé`);
  const passou = performance.now() - L.ini;
  muda('svTempo', passou < 0 ? 'Prepare-se' : relogio(SV.duracao - passou));
  const fora = eu && eu.vivo && L.z && Math.hypot(eu.x - L.z[0], eu.y - L.z[1]) > L.z[2];
  muda('svZona', fora ? '⚠ Volte para o círculo!' : '');
  muda(
    'svCentro',
    passou < 0
      ? `<div class="sv-num">${Math.ceil(-passou / 1000)}</div>`
      : L.caiu && !L.fim
        ? `<div class="sv-caiu">Você caiu em <b>${L.caiu}º</b><span>Assistindo até o fim…</span></div>`
        : '',
  );
  if (eu) {
    document.getElementById('svHp').style.width = (100 * eu.hp) / SV.vida + '%';
    muda('svHpN', String(eu.hp | 0));
    icone('svIc1', eu.arma);
    muda('svArma', SV_ARMAS[eu.arma].n);
    icone('svIc2', eu.arm === 2 ? 'ferro' : 'couro');
    document.getElementById('svIc2').style.opacity = eu.arm ? 1 : 0.25;
    muda('svArm', SV_ARMADURAS[eu.arm].n);
    icone('svIc3', 'pocao');
    muda('svPotN', String(eu.pot));
  }
  muda(
    'svFeed',
    L.feed
      .filter(f => now - f.t < 5000)
      .slice(-4)
      .map(f => `<div>${esc(f.s)}</div>`)
      .join(''),
  );
}

function desenha(hora) {
  const L = EST.luta;
  if (!L) return;
  requestAnimationFrame(desenha);
  const t = performance.now(),
    /* a hora do quadro na tela, não a da conta: com ela o passo sai igual em todos */
    dt = Math.max(0, Math.min(0.1, (hora - L.quadro) / 1000));
  L.quadro = hora;
  if (!L.treino && !(L.co && L.co.local) && sumiu(L, t)) return fecha();
  if (!L.fim) comando(L);
  if (L.treino && !L.fim && t - (L.passoT || 0) >= 100) {
    L.passoT = t;
    L.m.passo(t);
    aplica(L.m.foto());
    if (L.m.fim) fimTreino(L);
  }
  const c = L.c,
    g = L.g,
    dpr = Math.min(2, gq().dpr || 2, devicePixelRatio || 1) * L.nit.mede(dt * 1000, t),
    W = c.clientWidth,
    H = c.clientHeight;
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  const k = 1 - Math.exp(-dt * 16),
    r = SV.raio,
    livre = (x, y) => x >= 1 && y >= 1 && x < L.W - 1 && y < L.H - 1 && !L.bloq.has((x | 0) + (y | 0) * L.W),
    cabe =
      (L.co && L.co.cabe) ||
      ((x, y) => livre(x - r, y - r) && livre(x + r, y - r) && livre(x - r, y + r) && livre(x + r, y + r));
  let vivos = 0;
  for (const e of L.P.values()) {
    if (e.vivo) vivos++;
    if (e.tx == null) continue;
    if (e.id === L.eu && e.vivo) {
      const v =
        L.fim || t < L.ini ? 0 : L.co && L.co.vel ? L.co.vel(e) : SV.vel * (!L.co && now - e.atkT < 260 ? SV.golpe : 1);
      e.moving = L.prev.andando = L.prev.anda(e, t, dt, L.dx || 0, L.dy || 0, v, cabe);
    } else {
      L.compasso.move(e, t);
      e.moving = !!e.anda && !!e.vivo;
    }
    if (e.moving) e.mt = now;
  }
  const eu = L.P.get(L.eu);
  let alvo = eu;
  if (eu && !eu.vivo) {
    alvo = L.P.get(L.segue);
    if (!alvo || !alvo.vivo) alvo = [...L.P.values()].find(e => e.vivo) || eu;
  }
  segueCam(L, alvo.x, alvo.y - (L.co && L.co.olha ? L.co.olha(alvo) : 0), alvo === eu, dt);
  const z = Math.max(1.1, Math.min(2.6, Math.min(W / (11 * T), H / (12 * T))) * ((L.co && L.co.zoom) || 1)),
    vw = W / z,
    vh = H / z,
    qz = dpr * z,
    ox = Math.round(Math.max(-40, Math.min(L.W * T - vw + 40, L.cam[0] * T - vw / 2)) * qz) / qz,
    oy = Math.round(Math.max(-70, Math.min(L.H * T - vh + 110, L.cam[1] * T - vh / 2)) * qz) / qz;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0a140a';
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(dpr * z, 0, 0, dpr * z, -ox * dpr * z, -oy * dpr * z);
  g.imageSmoothingEnabled = false;
  svChao(g, L.palco, ox, oy, vw, vh);
  if (L.co && L.co.fundo) L.co.fundo(g, ox, oy, vw, vh);
  for (const it of L.I.values()) {
    g.save();
    g.translate(it.x * T, it.y * T + Math.sin(now / 300 + it.x * 3) * 2);
    brilho(g, it.k);
    g.rotate(it.k === 'pocao' || it.k === 'couro' || it.k === 'ferro' ? 0 : -0.6);
    svItem(g, it.k);
    g.restore();
  }
  const ordem = [...L.P.values(), ...(L.co ? L.co.outros(k) : [])];
  for (const e of ordem) e.k = e.y * T + (e.vivo === 0 ? -14 : 8);
  svReflexo(g, L.palco, ordem);
  ordem.push(...svPecas(L.palco, ox, oy, vw, vh));
  ordem.sort((a, b) => a.k - b.k);
  const nomes = [];
  for (const e of ordem) {
    if (e.peca) {
      svPeca(g, e, eu);
      g.imageSmoothingEnabled = false;
      continue;
    }
    if (L.co && L.co.desenha(g, e)) continue;
    if (!e.vivo && (!e.deadT || now - e.deadT > 2500)) continue;
    const X = e.x * T,
      Y = e.y * T;
    if (e.id === L.eu && e.vivo) {
      g.strokeStyle = '#ffe07a';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(X, Y + 8, 15, 7, 0, 0, 6.2832);
      g.stroke();
    }
    const arma = () => {
      if (!e.vivo || e.arma === 'punho') return;
      const a = [1.5708, -1.5708, 3.1416, 0][e.dir],
        p = (now - e.atkT) / 240,
        giro = p >= 0 && p < 1 ? (e.arma === 'lanca' || e.arma === 'arco' ? 0 : -1.4 + 2.8 * p) : 0.5,
        ida = p >= 0 && p < 1 && e.arma === 'lanca' ? Math.sin(p * 3.14) * 12 : 0;
      g.save();
      g.translate(X + [6, -6, -8, 8][e.dir], Y - 12);
      g.rotate(a + giro * (e.dir === 2 ? -1 : 1));
      g.translate(11 + ida, 0);
      svItem(g, e.arma);
      g.restore();
    };
    if (e.dir === 1) arma();
    drawSprite(g, e, X - T / 2, Y + 9 - T);
    if (e.dir !== 1) arma();
    if (!e.vivo) continue;
    nomes.push([e, X, Y]);
  }
  svLuzes(g, L.palco, ox, oy, vw, vh);
  /* nomes e vida por cima das árvores e das luzes */
  for (const [e, X, Y] of nomes) {
    const n = textoPronto(e.nome, e.id === L.eu ? '#ffe07a' : '#f0ece0', '700 9px "Nunito Sans",sans-serif', dpr * z);
    g.drawImage(n.c, X - n.ox, Y - 55 - n.oy, n.w, n.h);
    g.fillStyle = 'rgba(0,0,0,.7)';
    g.fillRect(X - 17, Y - 52, 34, 5);
    g.fillStyle = e.id === L.eu ? '#62d86a' : L.co ? '#5aa8e0' : '#e0525a';
    g.fillRect(X - 16, Y - 51, (32 * e.hp) / (e.mhp || SV.vida), 3);
  }
  if (L.co) L.co.tiros(g, ox, oy, vw, vh);
  L.fx = L.fx.filter(f => now - f.t < 140);
  for (const f of L.fx) {
    const p = (now - f.t) / 140;
    g.save();
    g.translate((f.x0 + (f.x1 - f.x0) * p) * T, (f.y0 + (f.y1 - f.y0) * p) * T - 14);
    g.rotate(Math.atan2(f.y1 - f.y0, f.x1 - f.x0));
    g.fillStyle = '#e8d8a8';
    g.fillRect(-12, -1, 18, 2);
    g.fillStyle = '#fff';
    g.fillRect(6, -2.5, 5, 5);
    g.restore();
  }
  if (L.z) {
    const [zx, zy, r] = L.z;
    g.beginPath();
    g.rect(ox - 10, oy - 10, vw + 20, vh + 20);
    g.arc(zx * T, zy * T, r * T, 0, 6.2832, true);
    g.fillStyle = 'rgba(96,20,70,.42)';
    g.fill('evenodd');
    g.strokeStyle = `rgba(255,90,120,${0.7 + 0.25 * Math.sin(now / 200)})`;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(zx * T, zy * T, r * T, 0, 6.2832);
    g.stroke();
  }
  const mini = document.getElementById('svMini').getContext('2d');
  mini.drawImage(L.palco.mini, 0, 0);
  if (L.co) L.co.mini(mini);
  if (L.z) {
    mini.strokeStyle = '#ff6a8a';
    mini.lineWidth = 2;
    mini.beginPath();
    mini.arc(L.z[0] * 3, L.z[1] * 3, L.z[2] * 3, 0, 6.2832);
    mini.stroke();
  }
  if (eu) {
    mini.fillStyle = '#ffe07a';
    mini.fillRect(eu.x * 3 - 3, eu.y * 3 - 3, 6, 6);
  }
  painel(L, eu, vivos);
}

/* ---------- começo, fim e mensagens ---------- */
function comeca(d) {
  monta({
    eu: d.eu,
    treino: d.treino,
    m: d.m,
    semente: d.s,
    ini: performance.now() + d.falta - d.passou,
    z: d.z,
    P: new Map(d.P.map(q => [q[0], pessoa(...q)])),
    I: new Map(d.I.map(([id, k, x, y]) => [id, { k, x, y }])),
  });
  sfx('tadaa');
}
function treino() {
  const semente = 1 + Math.floor(Math.random() * 1e9),
    m = new Sobrevivencia(semente),
    t = performance.now();
  m.entra(1, CH.name, CH.cls, 0);
  m.inicia(t);
  comeca({
    treino: 1,
    m,
    s: semente,
    eu: 1,
    falta: SV.contagem,
    passou: 0,
    P: [...m.P.values()].map(p => [p.id, p.nome, p.cls, p.bot, p.bot ? null : effLook()]),
    I: [...m.I.values()].map(i => [i.id, i.k, i.x, i.y]),
    z: [m.cx, m.cy, m.raio],
  });
  EST.luta.P.forEach(e => {
    const p = m.P.get(e.id);
    e.x = e.tx = p.x;
    e.y = e.ty = p.y;
  });
}
function resultado(r) {
  const lista = r.L.map(
    ([pos, nome, abates, id]) =>
      `<li class="${id === r.eu ? 'eu' : ''}"><b>${pos}º</b><span>${esc(nome)}</span><em>${abates} ⚔</em></li>`,
  ).join('');
  return `<div class="sv-res"><div><small>${r.treino ? 'Treino' : 'Arena de sobrevivência'}</small><h3>${r.pos === 1 ? '🏆 Você venceu!' : `${r.pos}º lugar`}</h3><p>${r.abates} derrubado${r.abates === 1 ? '' : 's'}</p>${r.treino ? '<p class="mut">No treino não há prêmio.</p>' : r.xp ? `<div class="sv-ganho"><span>+${fmt(r.xp)} XP</span><span>+${fmt(r.ouro)} ouro</span>${r.selos ? `<span>✦ +${r.selos} selo${r.selos > 1 ? 's' : ''}</span>` : ''}</div>${r.selos ? '' : '<p class="mut">Você já pegou os selos de hoje.</p>'}` : '<p class="mut">Sem prêmio desta vez: é preciso jogar a luta.</p>'}<button class="gbtn big" id="svOk">Continuar</button></div><ol>${lista}</ol></div>`;
}
function mostraFim(r) {
  const L = EST.luta;
  if (L && !r.tarde) {
    L.fim = 1;
    const f = document.createElement('div');
    f.className = 'sv-fim';
    f.innerHTML = resultado(r);
    L.el.append(f);
    f.querySelector('#svOk').onclick = fecha;
  } else
    openWin('Arena de sobrevivência', resultado(r), {
      cls: 'medio sv-win',
      after: b => (b.querySelector('#svOk').onclick = uiCloseAll),
    });
  sfx(r.pos === 1 ? 'levelup' : 'tadaa');
}
function fimTreino(L) {
  const eu = L.m.fim.find(q => q.id === L.eu);
  mostraFim({
    treino: 1,
    eu: L.eu,
    pos: eu.pos,
    abates: eu.abates,
    L: L.m.fim.map(q => [q.pos, q.nome, q.abates, q.id]),
  });
}

export { pessoa, relogio };
export const svLuta = () => EST.luta;
export function svRecv(m) {
  if (!CH) return;
  if (m.k === 'info') {
    EST.info = m;
    EST.at = Date.now();
    if (naJanela()) openSobrevivencia();
  } else if (m.k === 'no') {
    log(m.erro, 'b');
  } else if (m.k === 'ini') {
    if (RUN) return log('A arena começou, mas você estava numa dungeon.', 'b');
    if (EST.luta && !EST.luta.treino && !EST.luta.fim) return;
    comeca(m);
  } else if (m.k === 'f') {
    if (EST.luta && !EST.luta.treino) aplica(m);
  } else if (m.k === 'fim') {
    if (m.fe && m.cid === CH.id) {
      evGanhou(m.fe);
      CH.gold = (CH.gold || 0) + m.ouro;
      gainXp(m.xp);
      log(
        `Arena: ${m.pos}º lugar. +${fmt(m.xp)} XP, +${fmt(m.ouro)} ouro${m.selos ? `, +${pl(m.selos, 'selo', 'selos')}` : ''}.`,
        'y',
      );
      salvaJa();
    }
    mostraFim(m);
  }
}

/* botão na janela de eventos */
window.openSobrevivencia = openSobrevivencia;
