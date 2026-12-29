/* A MURALHA (v155): a janela, a defesa na tela, o convite do grupo e o resultado. O servidor decide tudo.
   Sem internet, o aparelho roda as mesmas regras, sem prêmio e sem placar. */
import './muralha-arte.js'; // ordem de carga
import { esc, $, pl, pls } from '../../core/util.js';
import { CH, salvaJa } from '../../servicos/conta.js';
import { now, RUN } from '../../core/estado.js';
import { openWin, uiCloseAll, log } from '../../interface/base.js';
import { OL, olSend } from '../../rede/online.js';
import { ensureSprites } from '../../motor/carregador.js';
import { MONSTERS } from '../../dados/monstros.js';
import { monSprite } from '../combate/monstros.js';
import { effLook } from '../../motor/personagem/aparencia.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { glowTex } from '../../motor/efeitos/particulas.js';
import { sfx } from '../../motor/audio.js';
import { EV_TITS } from '../../dados/eventos.js';
import { evGanhou, evRendeu } from './eventos.js';
import { fecha, monta, pessoa, svChega, svLuta } from './sobrevivencia.js';
import { svChao, svLuzes, svPalco, svPeca, svPecas } from './sobrevivencia-arte.js';
import {
  muAriete,
  muArmadilhas,
  muBalista,
  muBase,
  muCenario,
  muChama,
  muChuva,
  muNeblina,
  muParapeito,
  muSolta,
} from './muralha-arte.js';
import { BALISTAS, LADOS, MR, ladoDe, mrCabe, noPantano } from '../../compartilhado/muralha-mapa.js';
import {
  MU,
  MU_BICHOS,
  MU_CHEFE,
  MU_CLIMA,
  MU_FAZ,
  Muralha,
  muLugar,
  muPapel,
  muPreco,
  muSelos,
} from '../../compartilhado/muralha-motor.js';
import { larg } from '../../motor/desenho/carimbos.js';

const T = 32,
  EST = { info: null, at: 0, pedido: null, sala: null },
  online = () => !!(window.ONLINE && OL.on),
  relogio = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`,
  LEVA = ['', 'espinho', 'gelo', 'oleo'],
  TECLAS = { KeyE: 0, KeyR: 1, KeyF: 2, KeyT: 3, KeyG: 4 },
  LETRAS = ['E', 'R', 'F', 'T', 'G'],
  PORQUE = {
    longe: 'Chegue mais perto.',
    max: 'Já está no máximo.',
    cheio: 'Não precisa.',
    monstro: 'Tire os monstros daí antes de levantar a muralha.',
    mao: 'Você já está levando uma armadilha. Arme ela primeiro.',
    ja: 'Este lado já tem essa armadilha.',
    falta: 'Falta material.',
  },
  TAM = { troll: 1.75, dragao: 1.5, golem: 1.15 };

/* ---------- janela ---------- */
export function openMuralha() {
  if (online() && Date.now() - EST.at > 1500) olSend({ t: 'mu', k: 'quero' });
  const I = EST.info,
    S = EST.sala,
    n = ((CH.fest && CH.fest.w) || {}).mura || 0,
    meu = S && S.L.find(q => q[0] === OL.me),
    junto = I && I.grupo > 1,
    st = !online()
      ? '<p class="mut">Sem internet você pode treinar, mas não vale prêmio nem placar.</p><button class="gbtn big" id="muSo">Treinar com ajudantes</button>'
      : S
        ? `<p><b>Chamando o grupo…</b> <i class="sv-conta" id="muConta">${relogio(Math.max(0, (S.em - (Date.now() - S.at)) / 1000))}</i></p><div class="lb-turma">${S.L.map(q => `<span class="${q[2] ? 'on' : ''}">${esc(q[1])}${q[2] ? ' ✓' : ''}</span>`).join('')}</div><div class="acts">${
            meu && !meu[2] ? '<button class="gbtn" id="muVou">Vou junto</button>' : ''
          }${S.dono === OL.me ? '<button class="gbtn" id="muJa">Começar agora</button>' : ''}<button class="sbtn" id="muNao">Desistir</button></div>`
        : `<div class="acts lb-ir"><button class="${junto ? 'sbtn' : 'gbtn'} big" id="muSo">Ir com ajudantes</button><button class="${junto ? 'gbtn' : 'sbtn'} big" id="muGr" ${junto ? '' : 'disabled'}>Ir com o grupo${junto ? ` (${Math.min(MU.max, I.grupo)})` : ''}</button></div>${I && !junto ? '<p class="mut">Para ir com amigos, convide eles para o seu grupo.</p>' : ''}`,
    placar =
      I && online()
        ? `<h4>Melhores da semana</h4><div class="lb-pl mu-pl"><ol>${
            I.L.length
              ? I.L.map(
                  (q, i) =>
                    `<li class="${q[4] ? 'eu' : ''}"><b>${i + 1}</b><span>${esc(q[0].join(', '))}</span><em>onda ${q[1]} · 🔥 ${q[2]}%</em></li>`,
                ).join('')
              : '<li class="mut">Ninguém defendeu ainda.</li>'
          }</ol></div>`
        : '';
  openWin(
    'A Muralha',
    `<div class="sv-jan mu-jan">
      <div class="sv-col">
        <div class="sv-capa"><canvas width="720" height="300" id="muCapa"></canvas><p>Dez ondas, três lados e uma chama que não pode apagar.</p></div>
        <div class="sv-est on tr-est">${st}</div>
        ${I && online() ? `<p class="sv-dia">✦ Selos de hoje: <b>${Math.min(MU.selosDia, I.hoje || 0)} de ${MU.selosDia}</b></p>` : ''}
        ${placar}
      </div>
      <div class="sv-col">
        <h4>Como funciona</h4>
        <ul class="sv-regras"><li><b>Pântano:</b> vêm muitos, bem devagar.</li><li><b>Estrada:</b> vêm os grandões, direto no portão.</li><li><b>Trilha das pedras:</b> vêm os rápidos, que escalam.</li><li>Em cima da muralha você apanha menos. Dá para pular para fora, mas só se volta pela <b>porta do portão</b>.</li><li>Os monstros deixam <b>material</b>, que é do grupo todo. No intervalo, conserte, arme e melhore.</li><li>Quem cai levanta mais rápido com um amigo do lado.</li></ul>
        <table class="sv-tab"><tr><th>Oficina</th><td>espinhos, gelo, óleo e melhorias</td></tr><tr><th>Torres</th><td>balistas que atiram sozinhas</td></tr><tr><th>Enfermaria</th><td>cura quem fica perto</td></tr><tr><th>Jogadores</th><td>1 a ${MU.max}, ajudantes completam ${MU.time}</td></tr><tr><th>Força</th><td>igual para todos, o equipamento não conta</td></tr><tr><th>Prêmio</th><td>✦ ${muSelos(3)} na onda 3, ✦ ${muSelos(5)} na 5, ✦ ${muSelos(7)} na 7, ✦ ${muSelos(9)} na 9 e ✦ ${muSelos(10, 1)} vencendo</td></tr></table>
        <h4>Títulos</h4>
        <div class="sv-tits">${EV_TITS.filter(q => q[2] === 'mura')
          .map(
            q =>
              `<div class="${n >= q[3] ? 'ok' : ''}"><b style="color:${q[1]}">${q[0]}</b><span>${n >= q[3] ? '✓ seu' : `${n} de ${pl(q[3], 'vitória', 'vitórias')}`}</span></div>`,
          )
          .join('')}</div>
      </div></div>`,
    {
      ico: 'sparkles',
      cls: 'medio sv-win',
      after: b => {
        capa(b.querySelector('#muCapa'));
        const liga = (id, f) => {
            const x = b.querySelector(id);
            if (x) x.onclick = f;
          },
          vai = f => () => (RUN ? log('Saia da dungeon para entrar na Muralha.', 'b') : f());
        liga(
          '#muSo',
          vai(() => (online() ? olSend({ t: 'mu', k: 'so' }) : treino())),
        );
        liga(
          '#muGr',
          vai(() => olSend({ t: 'mu', k: 'grupo' })),
        );
        liga(
          '#muVou',
          vai(() => olSend({ t: 'mu', k: 'vou' })),
        );
        liga('#muJa', () => olSend({ t: 'mu', k: 'ja' }));
        liga('#muNao', () => olSend({ t: 'mu', k: 'nao' }));
      },
    },
  );
}
const naJanela = () => !$('win').hidden && $('winB').querySelector('.mu-jan');
let CARTAZ = null;
function capa(c) {
  if (!CARTAZ) {
    CARTAZ = document.createElement('canvas');
    CARTAZ.width = c.width;
    CARTAZ.height = c.height;
    const g = CARTAZ.getContext('2d'),
      p = svPalco(muCenario()),
      z = 0.8,
      vw = 720 / z,
      vh = 300 / z,
      ox = 22 * T - vw / 2,
      oy = 9.4 * T,
      vis = () => true;
    g.setTransform(z, 0, 0, z, -ox * z, -oy * z);
    svChao(g, p, ox, oy, vw, vh);
    muBase(g, [100, 100, 100], vis);
    for (const l of [0, 1, 2]) muParapeito(g, l, 100);
    for (const i of [0, 1]) muBalista(g, i, 2, -1.2 - i * 0.7, 0);
    for (const o of svPecas(p, ox, oy, vw, vh)) svPeca(g, o);
    svLuzes(g, p, ox, oy, vw, vh);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const d = g.createLinearGradient(0, 0, 0, 300);
    d.addColorStop(0, 'rgba(6,8,14,.75)');
    d.addColorStop(0.45, 'rgba(6,8,14,.05)');
    d.addColorStop(1, 'rgba(60,20,4,.35)');
    g.fillStyle = d;
    g.fillRect(0, 0, 720, 300);
    p.chao.width = 0;
    if (!svLuta()) muSolta();
  }
  c.getContext('2d').drawImage(CARTAZ, 0, 0);
}
setInterval(() => {
  const S = EST.sala;
  if (S) {
    const i = document.getElementById('muConta');
    if (i) i.textContent = relogio(Math.max(0, (S.em - (Date.now() - S.at)) / 1000));
    if (Date.now() - S.at > S.em + 4000) EST.sala = null;
  }
  if (online() && CH && OL.ws && OL.ws.readyState === 1 && EST.pedido !== OL.ws) {
    EST.pedido = OL.ws;
    setTimeout(() => olSend({ t: 'mu', k: 'quero' }), 4400);
  }
}, 500);

/* ---------- a partida ---------- */
/* alguns nascem com a cara de um parente (só o desenho muda; vida e golpe são os do tipo) */
const PARENTE = { orc: 'orc_furioso', lobo_cinza: 'lobo_sombrio', golem: 'golem_cristal', minotauro: 'touro_infernal' },
  cara = (id, tipo) => (PARENTE[tipo] && +String(id).replace(/\D/g, '') % 3 === 0 ? PARENTE[tipo] : tipo);
function monstro(id, tipo) {
  const M = MONSTERS[cara(id, tipo)];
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
    M,
    scale: (M.scale || 1) * (TAM[tipo] || 1),
    sobeT: 0,
  };
}
function comeca(d) {
  const M = new Map(d.M.map(([id, tipo]) => [id, monstro(id, tipo)])),
    local = d.m,
    fx = [],
    bal = [
      { a: -1.57, t: -9e9 },
      { a: -1.57, t: -9e9 },
    ];
  let F = null,
    notas = [],
    treme = 0,
    neb = 0,
    BT = '',
    passoT = 0;
  ensureSprites([...MU_BICHOS, ...Object.values(PARENTE)].map(k => MONSTERS[k].spr));
  const manda = o => {
      if (!local) return olSend({ t: 'mu', ...o });
      const por = local.comando(d.eu, o.k === 'faz' ? { f: o.f } : o.k === 'pronto' ? { r: 1 } : o);
      if (por && por !== 'nao') nota(PORQUE[por] || '', 1800);
    },
    nota = (s, ms = 2600) => {
      if (!s) return;
      notas = notas.filter(q => q.s !== s).slice(-1);
      notas.push({ s, ate: performance.now() + ms });
    },
    eu = () => svLuta() && svLuta().P.get(d.eu),
    caiu = [0, 0, 0],
    nome = id => {
      const q = svLuta() && svLuta().P.get(id);
      return q ? esc(q.nome) : '';
    };
  /* o que dá para fazer onde a pessoa está: [ação, texto, preço, pode] */
  const opcoes = () => {
    const e = eu();
    if (!e || !e.vivo || !F) return [];
    const L = [],
      lugar = muLugar(e.x, e.y),
      l = ladoDe(e.x),
      poe = (q, tx, nv, pode = true) => {
        const c = muPreco(q, nv);
        L.push([q, tx || MU_FAZ[q].n, c, pode && F.mt >= c]);
      };
    if (lugar === 'muro') {
      if (F.w[l] < 100) poe('conserta', F.w[l] ? 'Consertar' : 'Levantar a muralha');
      if (e.leva) {
        const q = LEVA[e.leva];
        L.push(['arma', `Armar ${MU_FAZ[q].n.toLowerCase()} aqui`, 0, !F.a.some(z => z[0] === l && z[1] === q)]);
      }
    } else if (lugar === 'oficina') {
      if (!e.leva) for (const q of ['espinho', 'gelo', 'oleo']) poe(q);
      if (F.u[0] < 3) poe('reforco', `Reforçar muralha ${F.u[0] + 1}/3`, F.u[0]);
      if (F.u[1] < 3) poe('armas', `Afiar armas ${F.u[1] + 1}/3`, F.u[1]);
    } else if (lugar === 'balista') {
      const n = F.b[e.x < 22 ? 0 : 1];
      if (n < 3) poe('balista', n ? `Melhorar balista ${n + 1}/3` : 'Montar balista', n);
    } else if (lugar === 'chama' && F.c < 100) poe('lenha');
    return L;
  };
  const faz = i => {
    const q = opcoes()[i];
    if (!q) return false;
    if (!q[3]) nota(q[0] === 'arma' ? PORQUE.ja : PORQUE.falta, 1500);
    else manda({ k: 'faz', f: q[0] });
    return true;
  };
  const co = {
    local,
    sairTx: 'Sair da defesa? Um ajudante fica no seu lugar e você perde o prêmio.',
    nota,
    envia: c => manda({ k: 'in', ...c }),
    sai: () => manda({ k: 'larga' }),
    cabe: (x, y) => mrCabe(x, y, false, svLuta().prev.y ?? 30, caiu),
    vel: e => MR.vel * (noPantano(e.x, e.y) ? 0.65 : 1),
    /* o campo de batalha é grande: a câmera fica um pouco mais longe e, perto da muralha, olha para fora */
    zoom: 0.84,
    olha: e => 2.6 * Math.max(0, Math.min(1, (21 - e.y) / 3)) * Math.max(0, Math.min(1, (e.y - 8) / 4)),
    tecla(c) {
      if (c in TECLAS) return faz(TECLAS[c]);
      if (c === 'Enter' && F && !F.f) {
        manda({ k: 'pronto' });
        return true;
      }
      return false;
    },
    outros() {
      const L = svLuta(),
        t = performance.now();
      if (local && !L.fim && t - passoT >= 100) {
        passoT = t;
        local.passo(t);
        co.quadro(local.foto());
        if (local.fim) fim({ ...local.fim, eu: d.eu, treino: 1 });
      }
      for (const e of M.values()) {
        if (e.tx == null) continue;
        L.compasso.move(e, t);
        if (e.moving) e.mt = now;
      }
      const X = [...M.values()].filter(e => e.tx != null);
      for (let l = 0; l < 3; l++) X.push({ muro: l + 1, y: MR.MURO - 0.27 });
      for (let i = 0; i < 2; i++) X.push({ bal: i + 1, y: BALISTAS[i].y - 0.45 });
      X.push({ chama: 1, y: MR.chama.y - 0.2 });
      return X;
    },
    fundo(g, ox, oy, vw, vh) {
      if (!F) return;
      const vis = (x, y, w, h) => x < ox + vw && x + w > ox && y < oy + vh && y + h > oy;
      muArmadilhas(g, F.a, vis);
      muBase(g, F.w, vis);
      /* o lado que vai apanhar mais pisca no intervalo */
      if (!F.f && now % 900 < 600) {
        const x = LADOS[F.x[0]].x * T;
        g.fillStyle = 'rgba(255,90,70,.85)';
        for (let i = 0; i < 3; i++) {
          const y = (9.5 + i * 1.3) * T;
          g.beginPath();
          g.moveTo(x - 20, y);
          g.lineTo(x, y + 18);
          g.lineTo(x + 20, y);
          g.lineTo(x, y + 9);
          g.fill();
        }
      }
    },
    desenha(g, e) {
      if (!F) return true;
      if (e.muro) {
        muParapeito(g, e.muro - 1, F.w[e.muro - 1]);
        return true;
      }
      if (e.bal) {
        const b = bal[e.bal - 1];
        muBalista(g, e.bal - 1, F.b[e.bal - 1], b.a, b.t);
        return true;
      }
      if (e.chama) {
        muChama(g, F.c);
        return true;
      }
      const X = e.x * T;
      let Y = e.y * T;
      if (!e.mon) {
        if (e.vivo) return false;
        /* caído: o corpo e uma luzinha, para o amigo achar */
        drawSprite(g, { ...e, deadT: now - 6000, moving: false }, X - T / 2, Y + 9 - T);
        g.globalCompositeOperation = 'lighter';
        const y = Y - 30 + Math.sin(now / 320) * 4;
        g.drawImage(glowTex('#9fd8ff'), X - 34, y - 34, 68, 68);
        g.globalCompositeOperation = 'source-over';
        return true;
      }
      if (e.deadT && now - e.deadT > 600) {
        M.delete(e.id);
        return true;
      }
      if (!e.spr || !e.spr.img) e.spr = monSprite(MONSTERS[cara(e.id, e.tipo)]);
      if (e.sobeT) Y += Math.min(1, (now - e.sobeT) / 3200) * 34;
      drawSprite(g, e, X - T / 2, Y + 9 - T);
      const chefe = e.tipo === 'troll' || e.tipo === 'dragao';
      if (e.tipo === 'troll' && !e.deadT) {
        g.save();
        g.translate(X, Y + 6);
        muAriete(g, now - e.atkT < 260);
        g.restore();
      }
      if (!e.deadT && (e.hp < 1 || chefe)) {
        const w = chefe ? 84 : 28,
          h = e.tipo === 'dragao' ? 168 : chefe ? 108 : 42;
        g.fillStyle = 'rgba(0,0,0,.7)';
        g.fillRect(X - w / 2, Y - h, w, chefe ? 7 : 5);
        g.fillStyle = chefe ? '#ff7a2a' : '#e0525a';
        g.fillRect(X - w / 2 + 1, Y - h + 1, (w - 2) * e.hp, chefe ? 5 : 3);
      }
      return true;
    },
    mini(g) {
      if (!F) return;
      LADOS.forEach((q, l) => {
        g.fillStyle = F.w[l] <= 0 ? '#ff4a4a' : F.w[l] < 50 ? '#ffb04a' : '#c8c2d4';
        g.fillRect(q.x0 * 3, MR.MURO * 3, (q.x1 - q.x0 + 1) * 3, 6);
      });
      g.fillStyle = '#ffa030';
      g.fillRect(MR.chama.x * 3 - 3, MR.chama.y * 3 - 5, 6, 6);
      if (F.x[1] !== 'neblina' || !F.f) {
        g.fillStyle = '#ff5a5a';
        for (const e of M.values()) g.fillRect(e.x * 3 - 2, e.y * 3 - 2, 4, 4);
      }
      g.fillStyle = '#8af08a';
      for (const e of svLuta().P.values()) if (e.vivo) g.fillRect(e.x * 3 - 2, e.y * 3 - 2, 4, 4);
    },
    tiros(g, ox, oy, vw, vh) {
      for (let i = fx.length; i--;) {
        const f = fx[i],
          p = (now - f.t) / f.d;
        if (p >= 1) {
          fx.splice(i, 1);
          continue;
        }
        const x = (f.a.x + (f.b.x - f.a.x) * p) * T,
          y = (f.a.y + (f.b.y - f.a.y) * p) * T - 14;
        g.fillStyle = f.cor;
        if (f.lanca) {
          g.save();
          g.translate(x, y);
          g.rotate(Math.atan2(f.b.y - f.a.y, f.b.x - f.a.x));
          g.fillRect(-16, -1.5, 32, 3);
          g.restore();
        } else {
          g.beginPath();
          g.arc(x, y, 3.5, 0, 6.2832);
          g.fill();
        }
      }
      if (!F) return;
      const e = eu(),
        clima = F.f ? F.x[1] : '';
      if (clima === 'chuva') muChuva(g, ox, oy, vw, vh);
      neb += ((clima === 'neblina' ? 1 : 0) - neb) * 0.04;
      if (neb > 0.02 && e)
        muNeblina(g, (e.vivo ? e.x : svLuta().cam[0]) * T, (e.vivo ? e.y : svLuta().cam[1]) * T, ox, oy, vw, vh, neb);
    },
    painel(L, e, muda, icone) {
      const passou = performance.now() - L.ini,
        t = performance.now();
      notas = notas.filter(q => q.ate > t);
      muda(
        'svCentro',
        passou < 0
          ? `<div class="sv-num">${Math.ceil(-passou / 1000)}</div>`
          : notas.length && !L.fim
            ? `<div class="mu-nota">${notas[notas.length - 1].s}</div>`
            : '',
      );
      if (!F) return;
      const viva = [...M.values()].filter(q => !q.deadT).length;
      muda('svVivos', `Onda <b>${F.n}</b> de ${MU.ondas}`);
      muda(
        'svTempo',
        F.f ? `<b>${viva + F.r}</b> ${pls(viva + F.r, 'monstro', 'monstros')}` : `Começa em <b>${relogio(F.s)}</b>`,
      );
      const c = F.x[1] && MU_CLIMA[F.x[1]];
      muda(
        'svZona',
        !e || L.fim
          ? ''
          : !e.vivo
            ? 'Você caiu. Um amigo do lado levanta você mais rápido.'
            : F.f
              ? c
                ? `${c[0]}: ${c[1]}`
                : ''
              : `Mais forte: ${LADOS[F.x[0]].c}${c ? ` · ${c[0]}` : ''}`,
      );
      const barra = (n, v, k) =>
        `<div class="${k} ${v <= 0 ? 'caiu' : v < 35 ? 'mal' : ''}"><i style="width:${v}%"></i><small>${n}</small><b>${v > 0 ? v + '%' : 'no chão'}</b></div>`;
      muda(
        'muBarras',
        LADOS.map((q, l) => barra(q.n, F.w[l], 'muro')).join('') +
          barra('Chama', F.c, 'chama') +
          `<div class="mat"><small>Material</small><b>${F.mt}</b></div>`,
      );
      const O = opcoes(),
        prontos = F.p ? F.p.filter(q => q[9]).length : 0,
        gente = [...L.P.values()].filter(q => !q.bot).length,
        euP = F.p && F.p.find(q => q[0] === d.eu),
        h =
          O.map(
            (q, i) =>
              `<button data-f="${i}" class="${q[3] ? '' : 'nao'}"><kbd>${LETRAS[i]}</kbd>${q[1]}${q[2] ? `<em>${q[2]}</em>` : ''}</button>`,
          ).join('') +
          (!F.f && F.s > 2 && passou > 0
            ? `<button data-ok class="ok ${euP && euP[9] ? 'foi' : ''}">${euP && euP[9] ? 'Pronto!' : 'Estou pronto'}${gente > 1 ? ` (${prontos}/${gente})` : ''}</button>`
            : '');
      if (h !== BT) {
        BT = h;
        document.getElementById('muFaz').innerHTML = L.fim ? '' : h;
      }
      if (e) {
        larg(document.getElementById('svHp'), (100 * e.hp) / e.mhp);
        muda('svHpN', String(e.hp | 0));
        const longe = muPapel(e.cls)[2] > 2;
        icone('svIc1', longe ? 'arco' : 'espada');
        muda(
          'svArma',
          e.leva ? `Levando: ${MU_FAZ[LEVA[e.leva]].n.toLowerCase()}` : longe ? 'À distância' : 'Corpo a corpo',
        );
        muda('svPotN', String(e.pot));
        icone('svIc3', 'pocao');
      }
      treme *= 0.9;
      L.c.style.transform =
        treme > 0.5 ? `translate(${(Math.random() - 0.5) * treme}px,${(Math.random() - 0.5) * treme}px)` : '';
    },
    quadro(f) {
      const L = svLuta();
      if (!L || L.co !== co) return;
      L.compasso.chegou(performance.now());
      F = f;
      f.w.forEach((v, i) => (caiu[i] = v <= 0 ? 1 : 0));
      for (const [id, x, y, hp, pot, dir, anda, vivo, leva] of f.p) {
        const e = L.P.get(id);
        if (!e) continue;
        if (hp < e.hp - 0.9) e.hurtT = now;
        if (e.vivo && !vivo) e.deadT = now;
        if (vivo) e.deadT = 0;
        svChega(L, e, x, y, dir, vivo);
        Object.assign(e, { hp, pot, anda, vivo, leva });
      }
      const vistos = new Set();
      for (const [id, tipo, x, y, hp, dir, anda, sobe] of f.m) {
        let e = M.get(id);
        if (!e) M.set(id, (e = monstro(id, tipo)));
        vistos.add(id);
        if (hp < e.hp - 0.001) e.hurtT = now;
        L.compasso.vai(e, x, y, performance.now());
        if (sobe && !e.sobeT) e.sobeT = now;
        if (!sobe) e.sobeT = 0;
        Object.assign(e, { hp, dir, moving: !!anda });
      }
      for (const v of f.e) evento(L, v);
      for (const e of M.values()) if (!vistos.has(e.id) && !e.deadT) e.deadT = now;
    },
  };
  function evento(L, v) {
    const k = v[0],
      meu = v[1] === d.eu;
    if (k === 'golpe') {
      const a = L.P.get(v[1]),
        b = M.get(v[2]);
      if (!a || !b) return;
      a.atkT = now;
      a.anim = v[3] ? (a.cls === 'arqueira' ? 'shoot' : 'cast') : 'slash';
      if (v[3]) fx.push({ t: now, d: 160, a, b, cor: a.cls === 'arqueira' ? '#e8d8a8' : '#a8d8ff' });
      if (meu) sfx(v[3] ? (a.cls === 'arqueira' ? 'arrow' : 'magic') : 'melee');
    } else if (k === 'bate') {
      const a = M.get(v[1]),
        b = L.P.get(v[2]);
      if (!a || !b) return;
      a.atkT = now;
      b.hurtT = now;
      if (v[3]) fx.push({ t: now, d: 220, a, b, cor: '#ff8a4a' });
    } else if (k === 'muro' || k === 'chama') {
      const a = M.get(v[1]);
      if (a) a.atkT = now;
      if (a && (a.tipo === 'troll' || a.tipo === 'dragao')) treme = 7;
    } else if (k === 'morreu') {
      const e = M.get(v[1]);
      if (e) Object.assign(e, { deadT: now, hp: 0, moving: false });
    } else if (k === 'balista') {
      const b = M.get(v[2]),
        B = BALISTAS[v[1]];
      if (!b) return;
      bal[v[1]].a = Math.atan2(b.y - B.y, b.x - B.x);
      bal[v[1]].t = now;
      fx.push({ t: now, d: 190, a: B, b, cor: '#f0ead8', lanca: 1 });
    } else if (k === 'aviso') {
      const c = v[3] && MU_CLIMA[v[3]];
      nota(
        `<b>Onda ${v[1]}</b>${MU_CHEFE[v[1]] === 'troll' ? 'Um gigante com aríete vem direto no portão.' : MU_CHEFE[v[1]] ? 'O dragão está vindo. Ele troca de lado no meio da luta.' : `Mais monstros pelo lado: ${LADOS[v[2]].c}.`}${c ? `<small>${c[0]}. ${c[1]}</small>` : ''}`,
        5200,
      );
      sfx('bell', 0.6);
    } else if (k === 'onda') {
      nota(`<b>Onda ${v[1]}</b>Aos seus lugares!`, 2200);
      sfx('boss', 0.6);
    } else if (k === 'venceu') {
      nota(`<b>Onda ${v[1]} vencida</b>`, 2200);
      sfx('tadaa', 0.6);
    } else if (k === 'ruiu') {
      nota(`<b>${LADOS[v[1]].n} caiu!</b>Eles estão entrando. Protejam a Chama.`, 3600);
      treme = 16;
      sfx('boss');
    } else if (k === 'conserta' && meu) sfx('melee', 0.7);
    else if (k === 'pegou' && meu) {
      nota(`Leve até um lado da muralha para armar: <b>${MU_FAZ[v[2]].n}</b>`, 3000);
      sfx('loot');
    } else if (k === 'armou') {
      nota(`${nome(v[1])} armou ${MU_FAZ[v[3]].n.toLowerCase()}: ${LADOS[v[2]].c}.`, 1800);
      if (meu) sfx('loot');
    } else if (k === 'melhora') {
      nota(
        `${nome(v[1])}: ${v[2] === 'reforco' ? 'muralha reforçada' : v[2] === 'armas' ? 'armas afiadas' : v[3] === 1 ? 'balista montada' : 'balista melhorada'}.`,
        2000,
      );
      sfx('levelup', 0.4);
    } else if (k === 'fogo') sfx('magic');
    else if (k === 'troca') nota(`<b>O dragão mudou de lado!</b>Agora ele vai pelo lado: ${LADOS[v[2]].c}.`, 3400);
    else if (k === 'caiu') {
      if (meu) sfx('die');
      else nota(`${nome(v[1])} caiu.`, 1500);
    } else if ((k === 'cura' || k === 'levanta') && meu) sfx('heal');
  }
  const P = new Map(
    d.P.map(([id, nm, cls, bot, look, mhp]) => [
      id,
      Object.assign(pessoa(id, nm, cls, bot, look), {
        mhp,
        hp: mhp,
        leva: 0,
        w57: { cls, r: 2, ref: 0, a: 0, ar: 0, look, s: (look && look.arm) || null },
      }),
    ]),
  );
  EST.sala = null;
  const av = document.getElementById('muAviso');
  if (av) av.remove();
  monta({
    co,
    eu: d.eu,
    semente: 1,
    W: MR.W,
    H: MR.H,
    cenario: muCenario(),
    ini: performance.now() + d.falta,
    z: null,
    P,
    I: new Map(),
  });
  const el = svLuta().el;
  el.classList.add('co', 'mu');
  el.insertAdjacentHTML('beforeend', '<div id="muBarras"></div><div id="muFaz"></div>');
  el.querySelector('.sv-teclas').textContent = 'WASD para andar · Espaço ataca · Q poção · E, R, F: ações';
  /* segurar o botão repete (consertar) */
  const caixa = el.querySelector('#muFaz');
  let seg = 0;
  caixa.onpointerdown = e => {
    const b = e.target.closest('button');
    if (!b) return;
    e.preventDefault();
    if ('ok' in b.dataset) return manda({ k: 'pronto' });
    const i = +b.dataset.f,
      q = (opcoes()[i] || [])[0];
    faz(i);
    clearInterval(seg);
    if (q === 'conserta')
      seg = setInterval(() => ((opcoes()[i] || [])[0] === q && svLuta() ? faz(i) : clearInterval(seg)), 460);
  };
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) caixa.addEventListener(k, () => clearInterval(seg));
  sfx('tadaa');
}
function fim(m) {
  const L = svLuta();
  if (m.fe && m.cid === CH.id) {
    evGanhou(m.fe);
    m.g = evRendeu(m);
    log(
      `A Muralha: ${m.venceu ? 'defesa completa' : `${pl(m.onda, 'onda', 'ondas')}`}.${m.selos ? ` +${pl(m.selos, 'selo', 'selos')}.` : ''}${m.g ? ` ${m.g}.` : ''}`,
      'y',
    );
    salvaJa();
  }
  const lista = m.L.slice()
      .sort((a, b) => b.abates - a.abates)
      .map(
        q =>
          `<li class="${q.id === m.eu ? 'eu' : ''}"><span>${esc(q.nome)}${q.bot ? ' <small>(ajudante)</small>' : ''}</span><em>${q.abates} ⚔ · ${q.consertou} 🔨</em></li>`,
      )
      .join(''),
    premio = m.treino
      ? '<p class="mut">No treino não há prêmio.</p>'
      : m.fe
        ? `<div class="sv-ganho">${m.selos ? `<span>✦ +${m.selos} selo${m.selos > 1 ? 's' : ''}</span>` : ''}${m.g ? `<span>${m.g}</span>` : ''}</div>${m.quer && !m.selos ? '<p class="mut">Você já pegou os selos de hoje.</p>' : ''}${m.lugar ? `<p>${m.lugar}º no placar da semana</p>` : ''}`
        : '<p class="mut">Sem prêmio desta vez: é preciso ajudar na defesa.</p>',
    h = `<div class="sv-res mu-res"><div><small>A Muralha</small><h3>${m.venceu ? '🔥 A Chama resistiu!' : 'A Chama apagou'}</h3><p>${m.venceu ? `As ${MU.ondas} ondas caíram, com ${m.chama}% de fogo.` : m.onda ? `Vocês venceram ${m.onda} onda${m.onda > 1 ? 's' : ''}.` : 'Nem a primeira onda caiu.'}</p>${premio}<button class="gbtn big" id="svOk">Continuar</button></div><ol>${lista}</ol></div>`;
  sfx(m.venceu ? 'levelup' : 'die');
  if (L && L.co && !L.fim && !m.tarde) {
    L.fim = 1;
    const f = document.createElement('div');
    f.className = 'sv-fim';
    f.innerHTML = h;
    L.el.append(f);
    f.querySelector('#svOk').onclick = () => {
      fecha();
      muSolta();
      openMuralha();
    };
  } else openWin('A Muralha', h, { cls: 'medio sv-win', after: b => (b.querySelector('#svOk').onclick = uiCloseAll) });
}

/* ---------- começo e mensagens ---------- */
function treino() {
  const m = new Muralha(1 + Math.floor(Math.random() * 1e9));
  m.entra(1, CH.name, CH.cls, 0);
  m.inicia(performance.now());
  comeca({
    m,
    eu: 1,
    falta: 3000,
    P: [...m.P.values()].map(p => [p.id, p.nome, p.cls, p.bot, p.bot ? null : effLook(), p.mhp]),
    ...m.situacao(),
  });
}
function chama(de) {
  if (window.SV_ON || document.getElementById('muAviso')) return;
  const a = document.createElement('div');
  a.id = 'muAviso';
  a.className = 'frame';
  a.innerHTML = `<span><b>${esc(de)}</b> chamou o grupo para <b>A Muralha</b></span><button class="gbtn">Vou</button><button class="sbtn" aria-label="Recusar">✕</button>`;
  const [vou, x] = a.querySelectorAll('button');
  vou.onclick = () => {
    if (RUN) return log('Saia da dungeon para ir junto.', 'b');
    a.remove();
    olSend({ t: 'mu', k: 'vou' });
    openMuralha();
  };
  x.onclick = () => {
    a.remove();
    olSend({ t: 'mu', k: 'nao' });
  };
  document.body.append(a);
  sfx('bell', 0.6);
  setTimeout(() => a.remove(), 25e3);
}
export function muRecv(m) {
  if (!CH) return;
  const L = svLuta();
  if (m.k === 'info') {
    EST.info = m;
    EST.at = Date.now();
    if (naJanela()) openMuralha();
  } else if (m.k === 'sala') {
    EST.sala = { ...m, at: Date.now() };
    if (naJanela()) openMuralha();
  } else if (m.k === 'fechou') {
    EST.sala = null;
    const a = document.getElementById('muAviso');
    if (a) a.remove();
    if (naJanela()) openMuralha();
  } else if (m.k === 'chama') chama(m.de);
  else if (m.k === 'no') log(m.erro, 'b');
  else if (m.k === 'nf') {
    if (L && L.co && L.co.nota) L.co.nota(PORQUE[m.por] || '', 1800);
  } else if (m.k === 'ini') {
    if (RUN) {
      olSend({ t: 'mu', k: 'larga' });
      return log('A defesa começou, mas você estava em uma dungeon.', 'b');
    }
    if (L && L.co && L.co.nota && !L.co.local && !L.fim) return;
    comeca(m);
  } else if (m.k === 'f') {
    if (L && L.co && L.co.nota && !L.co.local) L.co.quadro(m);
  } else if (m.k === 'fim') fim(m);
}

/* botão na janela de eventos */
window.openMuralha = openMuralha;
