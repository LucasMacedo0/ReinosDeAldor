/* A COMITIVA (v136): a janela da jornada, a expedição na tela e os prêmios. O servidor decide tudo. */
import './sobrevivencia.js'; // ordem de carga
import { $, pl } from '../../core/util.js';
import { CH, salvaJa } from '../../servicos/conta.js';
import { now, MAP, RUN } from '../../core/estado.js';
import { openWin, uiCloseAll, log } from '../../interface/base.js';
import { OL, olSend } from '../../rede/online.js';
import { ensureSprites } from '../../motor/carregador.js';
import { MONSTERS } from '../../dados/monstros.js';
import { monSprite } from '../combate/monstros.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { objSrc, $set_objSrc } from '../../motor/desenho/objetos.js';
import { sfx } from '../../motor/audio.js';
import { TIT_EXTRA } from '../../dados/eventos.js';
import { FURN } from '../casa/casa.js';
import { evGanhou, evRendeu } from './eventos.js';
import { ganhaTitulo } from '../dungeon/torre.js';
import { monta, pessoa, svChega, svLuta } from './sobrevivencia.js';
import { svCoroa, svBraseiro } from './sobrevivencia-arte.js';
import { CO, CO_ETAPAS, CO_PREMIOS, coCenario, coPapel } from '../../compartilhado/comitiva-motor.js';
import { larg } from '../../motor/desenho/carimbos.js';

const T = 32,
  EST = { s: null, cid: '', pedido: null };
const online = () => !!(window.ONLINE && OL.on);

/* ---------- prêmios ---------- */
for (const q of CO_PREMIOS)
  if (q.t === 'titulo')
    TIT_EXTRA.push({ n: q.id, c: '#ff9a4a', g: 'A Comitiva', d: `Complete ${q.n} jornada${q.n > 1 ? 's' : ''}` });
FURN.co_braseiro = { n: 'Braseiro do Monte', spr: 'co:braseiro', b: [0], c: 12, p: 0, temp: 1 };
let BRASEIRO = null;
{
  const s0 = objSrc;
  $set_objSrc(function (s) {
    if (s !== 'co:braseiro') return s0(s);
    BRASEIRO = BRASEIRO || svBraseiro();
    return { im: BRASEIRO, r: [0, 0, 56, 76] };
  });
}
function entrega(s) {
  if (!CH || !s) return;
  let mudou = false;
  for (const q of CO_PREMIOS) {
    if (s.n < q.n) continue;
    if (q.t === 'titulo') {
      if (!(CH.tits || []).includes(q.id)) {
        ganhaTitulo(q.id, 'A Comitiva');
        mudou = true;
      }
    } else if (q.t === 'aura') {
      const M = (CH.cosm = CH.cosm || { owned: [], on: {} });
      if (!M.owned.includes(q.id)) {
        M.owned.push(q.id);
        log(`Prêmio da Comitiva: ${q.nome}.`, 'y');
        mudou = true;
      }
    } else if (CH.house) {
      const H = CH.house,
        tem = (H.stock || {})[q.id] || (H.furn || []).some(f => f && f.id === q.id);
      if (!tem) {
        (H.stock = H.stock || {})[q.id] = 1;
        log(`Prêmio da Comitiva: ${q.nome} (está nos móveis da sua casa).`, 'y');
        mudou = true;
      }
    }
  }
  if (mudou) salvaJa();
}

/* ---------- janela ---------- */
export function openComitiva() {
  if (online()) olSend({ t: 'co', k: 'quero' });
  desenhaJanela();
}
function desenhaJanela() {
  const s = EST.cid === CH.id && EST.s,
    p = s ? s.p : 0,
    n = s ? s.n : 0,
    E = CO_ETAPAS[Math.min(p, CO_ETAPAS.length - 1)],
    aqui = MAP && MAP.id === E.cidade,
    feita = p >= CO_ETAPAS.length;
  const trilha = CO_ETAPAS.map(
    (q, i) =>
      `<li class="${i < p ? 'ok' : i === p ? 'atual' : ''}"><b>${i < p ? '✓' : i + 1}</b><div>${q.n}<small>${q.onde}</small></div></li>`,
  ).join('');
  const premios = CO_PREMIOS.map(
    q =>
      `<div class="${n >= q.n ? 'ok' : ''}"><b>${q.nome || q.id}</b><span>${q.t === 'titulo' ? 'Título' : q.t === 'aura' ? 'Aura' : 'Móvel'} · ${n >= q.n ? '✓ seu' : `${n} de ${q.n}`}</span></div>`,
  ).join('');
  const acao = !online()
    ? '<p class="mut">A Comitiva só existe no jogo online.</p>'
    : !s
      ? '<p class="mut">Consultando a sua jornada…</p>'
      : feita
        ? '<p><b>A Coroa queimou.</b> Jornada completa! A próxima começa na segunda-feira.</p>'
        : aqui
          ? '<button class="gbtn big" id="coVai">Partir</button>'
          : `<button class="gbtn big" disabled>Vá até ${E.onde}</button>`;
  openWin(
    'A Comitiva',
    `<div class="co-jan">
      <div><ol class="co-trilha">${trilha}</ol><p class="mut">Faça no seu ritmo: o que passar fica guardado até domingo. Na segunda a jornada recomeça.</p></div>
      <div>
        ${feita ? '' : `<div class="co-etapa"><small>Etapa ${p + 1} de ${CO_ETAPAS.length} · ${E.onde}</small><h3>${E.n}</h3><p>${E.tx}</p></div>`}
        <div class="co-acao">${acao}</div>
        <p class="mut">Quem for do seu grupo e estiver na mesma cidade vai junto. Faltou gente, ajudantes completam a comitiva. Na jornada o equipamento não conta.</p>
        <h4>Prêmios da jornada completa</h4><div class="co-premios">${premios}</div>
        <p class="mut">Cada etapa dá 2 selos do Festival; a última dá 6.</p>
      </div></div>`,
    {
      ico: 'sparkles',
      cls: 'medio co-win',
      after: b => {
        const v = b.querySelector('#coVai');
        if (v)
          v.onclick = () => {
            if (RUN) return log('Saia da dungeon antes de partir.', 'b');
            v.disabled = true;
            olSend({ t: 'co', k: 'vai' });
          };
      },
    },
  );
}
const naJanela = () => !$('win').hidden && $('winB').querySelector('.co-jan');

/* ---------- a expedição ---------- */
function monstro(id, tipo) {
  return {
    id,
    tipo,
    mon: 1,
    x: 0,
    y: 0,
    tx: null,
    ty: 0,
    hp: 1,
    dir: 0,
    dur: 300,
    mt: 0,
    atkT: -9e9,
    hurtT: -9e9,
    ph: id % 7,
    vivo: 1,
    kind: 'm',
    M: MONSTERS[tipo],
    scale: MONSTERS[tipo].scale || 1,
  };
}
function comeca(d) {
  const E = CO_ETAPAS[d.etapa],
    M = new Map(d.M.map(([id, tipo]) => [id, monstro(id, tipo)])),
    nomes = [...new Set([...E.ondas.flat(), E.chefe].filter(Boolean))],
    R = { x: d.r[0], y: d.r[1], tx: d.r[0], ty: d.r[1] },
    fx = [];
  /* o desenho do monstro tem nome próprio (m3:lobo), diferente do nome dele na lista */
  ensureSprites([...new Set(nomes.map(k => MONSTERS[k].spr))]);
  uiCloseAll();
  let alvos = null;
  const co = {
    envia: c => olSend({ t: 'co', k: 'in', ...c }),
    sai: () => olSend({ t: 'co', k: 'sai' }),
    outros(k) {
      const L = svLuta();
      R.x += (R.tx - R.x) * k;
      R.y += (R.ty - R.y) * k;
      for (const e of M.values()) {
        if (e.tx == null) continue;
        L.compasso.move(e, performance.now());
        if (e.moving) e.mt = now;
      }
      return [...M.values(), { coroa: 1, y: R.y }];
    },
    desenha(g, e) {
      if (e.coroa) {
        g.save();
        g.translate(R.x * T, R.y * T + 6);
        svCoroa(g, now);
        g.restore();
        return true;
      }
      if (!e.mon) return false;
      if (e.tx == null) return true;
      /* a imagem pode chegar depois do primeiro quadro: só guarda quando ela existe */
      if (!e.spr || !e.spr.img) e.spr = monSprite(MONSTERS[e.tipo]);
      const X = e.x * T,
        Y = e.y * T;
      if (e.deadT && now - e.deadT > 600) {
        M.delete(e.id);
        return true;
      }
      drawSprite(g, e, X - T / 2, Y + 9 - T);
      if (!e.deadT && e.hp < 1) {
        const w = e.tipo === E.chefe ? 70 : 28,
          h = e.tipo === E.chefe ? 76 : 40;
        g.fillStyle = 'rgba(0,0,0,.7)';
        g.fillRect(X - w / 2, Y - h - 8, w, 5);
        g.fillStyle = e.tipo === E.chefe ? '#ff7a2a' : '#e0525a';
        g.fillRect(X - w / 2 + 1, Y - h - 7, (w - 2) * e.hp, 3);
      }
      return true;
    },
    mini(g) {
      g.fillStyle = '#ff5a5a';
      for (const e of M.values()) g.fillRect(e.x * 3 - 2, e.y * 3 - 2, 4, 4);
      g.fillStyle = '#ffa030';
      g.fillRect(R.x * 3 - 4, R.y * 3 - 4, 8, 8);
    },
    painel(L, eu, muda, icone) {
      const passou = performance.now() - L.ini,
        time = [...L.P.values()];
      muda('svVivos', `<b>${time.filter(q => q.vivo).length}</b> de ${time.length} de pé`);
      muda('svTempo', passou < 0 ? E.n : alvos || E.n);
      if (L.atk !== L.atkVisto || L.stick + '' !== L.stickVisto || [...L.teclas].join() !== L.teclasVisto) {
        L.atkVisto = L.atk;
        L.stickVisto = L.stick + '';
        L.teclasVisto = [...L.teclas].join();
        L.mexi = performance.now();
      }
      const parado = passou > CO.parado && performance.now() - L.mexi > CO.parado;
      muda(
        'svZona',
        !eu || L.fim
          ? ''
          : !eu.vivo
            ? 'Você caiu. Levanta já já.'
            : parado
              ? 'Você está parado. Mexa-se para voltar a lutar.'
              : '',
      );
      muda('svCentro', passou < 0 ? `<div class="sv-num">${Math.ceil(-passou / 1000)}</div>` : '');
      if (eu) {
        larg(document.getElementById('svHp'), (100 * eu.hp) / eu.mhp);
        muda('svHpN', String(eu.hp | 0));
        const longe = coPapel(eu.cls)[2] > 2;
        icone('svIc1', longe ? 'arco' : 'espada');
        muda('svArma', coPapel(eu.cls)[4] ? 'Golpe e cura' : longe ? 'À distância' : 'Corpo a corpo');
        muda('svPotN', String(eu.pot));
        icone('svIc3', 'pocao');
      }
    },
    quadro(d) {
      const L = svLuta();
      if (!L || L.co !== co) return;
      L.compasso.chegou(performance.now());
      R.tx = d.r[0];
      R.ty = d.r[1];
      alvos = d.o;
      for (const [id, x, y, hp, pot, dir, anda, vivo] of d.p) {
        const e = L.P.get(id);
        if (!e) continue;
        if (hp < e.hp - 0.9) e.hurtT = now;
        if (e.vivo && !vivo) e.deadT = now;
        if (vivo) e.deadT = 0;
        svChega(L, e, x, y, dir, vivo);
        Object.assign(e, { hp, pot, anda, vivo });
      }
      for (const [id, tipo, x, y, hp, dir, anda] of d.m) {
        let e = M.get(id);
        if (!e) M.set(id, (e = monstro(id, tipo)));
        if (hp < e.hp - 0.001) e.hurtT = now;
        L.compasso.vai(e, x, y, performance.now());
        Object.assign(e, { hp, dir, moving: !!anda });
      }
      for (const v of d.e) {
        if (v[0] === 'golpe') {
          const a = L.P.get(v[1]),
            b = M.get(v[2]);
          if (!a || !b) continue;
          a.atkT = now;
          a.anim = v[3] ? (a.cls === 'arqueira' ? 'shoot' : 'cast') : 'slash';
          if (v[3]) fx.push({ t: now, a, b, cor: a.cls === 'arqueira' ? '#e8d8a8' : '#a8d8ff' });
          if (v[1] === L.eu) sfx(v[3] ? (a.cls === 'arqueira' ? 'arrow' : 'magic') : 'melee');
        } else if (v[0] === 'bate') {
          const a = M.get(v[1]),
            b = L.P.get(v[2]);
          if (!a || !b) continue;
          a.atkT = now;
          b.hurtT = now;
          if (v[3]) fx.push({ t: now, a, b, cor: '#ff8a4a' });
        } else if (v[0] === 'morreu') {
          const e = M.get(v[1]);
          if (e) {
            e.deadT = now;
            e.hp = 0;
            e.moving = false;
          }
        } else if (v[0] === 'cura' && v[1] === L.eu) sfx('heal');
      }
    },
    tiros(g) {
      for (let i = fx.length; i--;) {
        const f = fx[i],
          p = (now - f.t) / 160;
        if (p >= 1) {
          fx.splice(i, 1);
          continue;
        }
        g.fillStyle = f.cor;
        g.beginPath();
        g.arc((f.a.x + (f.b.x - f.a.x) * p) * T, (f.a.y + (f.b.y - f.a.y) * p) * T - 14, 3.5, 0, 6.2832);
        g.fill();
      }
    },
  };
  const P = new Map(
    d.P.map(([id, nome, cls, bot, look, mhp]) => [
      id,
      Object.assign(pessoa(id, nome, cls, bot, look), {
        mhp,
        hp: mhp,
        /* na jornada cada um leva a arma da sua classe */
        w57: { cls, r: 2, ref: 0, a: 0, ar: 0, look, s: (look && look.arm) || null },
      }),
    ]),
  );
  monta({
    co,
    eu: d.eu,
    semente: d.s,
    W: CO.W,
    H: CO.H,
    cenario: coCenario(d.s, d.etapa),
    ini: performance.now() + d.falta,
    z: null,
    P,
    I: new Map(),
  });
  svLuta().el.classList.add('co');
  sfx('tadaa');
}
function fim(m) {
  const L = svLuta();
  const meu = !!m.cid && m.cid === CH.id;
  if (meu && m.s) EST.s = m.s;
  if (m.fe && m.cid === CH.id) {
    evGanhou(m.fe);
    m.g = evRendeu(m);
    log(`Comitiva: etapa vencida. +${pl(m.selos, 'selo', 'selos')}.${m.g ? ` ${m.g}.` : ''}`, 'y');
    salvaJa();
  }
  if (meu && m.s) entrega(m.s);
  if (!L || !L.co || m.tarde) return;
  L.fim = 1;
  const E = CO_ETAPAS[m.etapa],
    f = document.createElement('div');
  f.className = 'sv-fim';
  f.innerHTML = `<div class="sv-res co-res"><div><small>${E.n}</small><h3>${m.venceu ? (m.ultima ? '🔥 A Coroa queimou!' : 'Etapa vencida!') : 'A comitiva caiu'}</h3><p>${m.venceu ? (m.andou ? `✦ +${pl(m.selos, 'selo', 'selos')}${m.g ? ` · ${m.g}` : ''}` : m.lutou ? 'Você já tinha passado desta etapa.' : 'Para avançar é preciso lutar junto.') : 'Descansem e tentem de novo quando quiserem.'}</p><button class="gbtn big" id="svOk">Continuar</button></div></div>`;
  L.el.append(f);
  f.querySelector('#svOk').onclick = () => {
    L.el.querySelector('#svSair').click();
    openComitiva();
  };
  sfx(m.venceu ? 'levelup' : 'die');
}

export function coRecv(m) {
  if (!CH) return;
  if (m.k === 'info') {
    EST.s = m.s;
    EST.cid = m.cid;
    if (m.cid === CH.id) entrega(m.s);
    if (naJanela()) desenhaJanela();
  } else if (m.k === 'ini') {
    if (svLuta() && !svLuta().fim && !svLuta().treino) return;
    comeca(m);
  } else if (m.k === 'f') {
    const L = svLuta();
    if (L && L.co) L.co.quadro(m);
  } else if (m.k === 'fim') fim(m);
  else if (m.k === 'no') {
    log(m.erro, 'b');
    if (naJanela()) desenhaJanela();
  }
}
setInterval(() => {
  if (online() && CH && OL.ws && OL.ws.readyState === 1 && EST.pedido !== OL.ws) {
    EST.pedido = OL.ws;
    setTimeout(() => olSend({ t: 'co', k: 'quero' }), 3000);
  }
}, 1000);

window.openComitiva = openComitiva;
