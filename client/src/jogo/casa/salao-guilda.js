import '../../interface/janelas/estilo.js'; // ordem de carga
import { spawnDummies } from '../combate/fantoches.js';
import { T, cheb, esc, fmt, pick, pls, today } from '../../core/util.js';
import { sorteio, RELOGIO } from '../../core/relogio.js';
import { saveAcct, CH } from '../../servicos/conta.js';
import { api } from '../../servicos/nuvem.js';
import { P, NPCE, MAP, now, RUN } from '../../core/estado.js';
import { sfx, audioScene, MUSIC } from '../../motor/audio.js';
import { glowTex, rnd, part, $set_drawFX, drawFX, efeet, flash } from '../../motor/efeitos/particulas.js';
import { eShock } from '../../motor/efeitos/pecas.js';
import { CIDADE_INICIAL } from '../mundo/valdoria-principal.js';
import { leaveHouse } from '../mundo/interiores.js';
import { cosmOn, $set_cosFront, cosFront, cosmOf } from '../heroi/cosmeticos.js';
import { label } from '../../motor/desenho/quadro.js';
import { $set_useNode, useNode } from '../../motor/controles.js';
import { banner, openWin, log, uiCloseAll, janelaFica } from '../../interface/base.js';
import { alertWin } from '../../interface/entrada/personagens.js';
import { OL, olHello, olSend, $set_olMap, olMap } from '../../rede/online.js';
import { PT } from '../../rede/partidas.js';
import { bolhaNpc } from '../mundo/vida-na-cidade.js';
import { poeInterior, mapaSalas } from '../mundo/castelos.js';
import { openLia, liaTab, $set_openLia, $set_liaGente, liaGente } from '../mundo/dona-lia.js';
import {
  guildaOn,
  $set_openGuilda,
  openGuilda,
  GL,
  $set_guildaTela,
  guildaTela,
  $set_guildaRecv,
  guildaRecv,
  GIMG,
  brasao,
} from '../../interface/janelas/guilda.js';
import { nAnd } from '../dungeon/torre.js';
import { evWeb } from '../eventos/eventos.js';
import { curto } from '../../interface/janelas/hoje.js';
import { dgPreso } from '../../adm/poderes.js';
/* =====================================================================
   SALÃO DA GUILDA (v70) — a sala de cada guilda. Só os membros entram e
   todos se veem lá dentro. Oficiais arrumam a decoração com o ouro do
   cofre; os troféus vêm das raides e da Torre dos membros.
   Fogueira: quem senta em volta com um companheiro por 3 minutos ganha o
   Brilho da Fogueira, um efeito só visual que dura 1 hora.
   ===================================================================== */
const SAL_OP = {
  // a ordem vale no servidor também (guilda.js, SAL_N)
  fundo: [
    'Lugar de honra',
    [
      ['Trono Dourado', 'trono_aurora'],
      ['Trono das Marés', 'trono_porto'],
      ['Trono de Gelo', 'trono_nevalia'],
      ['Altar Arcano', 'altar_arcano'],
      ['Grande Lareira', 'lareira_real'],
    ],
  ],
  guarda: [
    'Estátuas guardiãs',
    [
      ['Cavaleiros', 'estatua_cavaleiro_a'],
      ['Lobos', 'estatua_lobo_n'],
      ['Dragões', 'estatua_dragao_a'],
      ['Grifos', 'estatua_grifo_p'],
      ['Anjos', 'estatua_anjo_p'],
      ['Magos', 'estatua_mago_n'],
    ],
  ],
  est: [
    'Estandartes',
    [
      ['Vermelhos', 'estandarte'],
      ['Areia', 'estandarte_areia'],
      ['Gelo', 'estandarte_gelo'],
      ['Bandeira azul', 'bandeira_azul'],
      ['Bandeira dourada', 'bandeira_dourada'],
      ['Bandeira branca', 'bandeira_branca'],
      ['Bandeira negra', 'bandeira_negra'],
    ],
  ],
  piso: [
    'Piso',
    [
      ['Laje clara', 'laje_clara'],
      ['Mármore', 'marmore'],
      ['Laje escura', 'laje_escura'],
      ['Madeira escura', 'madeira_escura'],
      ['Xadrez', 'xadrez'],
    ],
  ],
  tap: [
    'Tapete',
    [
      ['Vermelho', 'fita'],
      ['Azul', 'cloth_b'],
      ['Verde', 'verde'],
      ['Roxo', 'roxo'],
      ['Verde-água', 'teal'],
      ['Preto', 'preto'],
    ],
  ],
  mesa: [
    'Mesas',
    [
      ['Banquete', 'mesa_banquete'],
      ['Taverna', 'mesa_bancos'],
      ['Mapas de guerra', 'mesa_mapa'],
    ],
  ],
  esq: [
    'Canto esquerdo',
    [
      ['Estantes', 'estante_real'],
      ['Harpa', 'harpa'],
      ['Tonéis', 'tonel'],
      ['Canhão', 'canhao'],
      ['Espelho mágico', 'espelho_magico'],
      ['Fonte', 'fonte_pequena'],
    ],
  ],
  dir: [
    'Canto direito',
    [
      ['Armas', 'suporte_armas'],
      ['Harpa', 'harpa'],
      ['Tonéis', 'tonel'],
      ['Canhão', 'canhao'],
      ['Tesouro', 'tesouro'],
      ['Fonte', 'fonte_pequena'],
    ],
  ],
};
const SAL_P = 50e3,
  SAL_S = {
    W: 43,
    H: 36,
    sai: [21, 33],
    tap: [
      [19, 11, 24, 33],
      [15, 11, 28, 13.6],
    ],
    salas: [
      { n: 'Salão', r: [4, 7, 38, 28], p: 'laje_clara' },
      { r: [18, 29, 24, 33], p: 'laje_clara' },
    ],
  },
  FOGO = [21, 20];
const SALAO = { d: null, seg: 0, brilho: 0, t: 0 },
  noSalao = () => !!(MAP && MAP.inside && MAP.inside.salao);
const SAL_DEMO = {
  g: { id: 0, nome: 'Ordem do Falcão', icone: '0.7.6.0.0.12', lvl: 5 },
  d: {},
  tro: { r5: 12, r10: 3, torre: 240, tn: 'Sir Exemplo' },
  pode: 1,
  ouro: 5e6,
  demo: 1,
};
function salaoMapa(D, volta) {
  const v = k => SAL_OP[k][1][(D.d || {})[k] | 0] || SAL_OP[k][1][0],
    R = {
      nome: D.g.nome,
      piso: v('piso')[1],
      pedra: [130, 126, 120],
      face: ['#948c80', '#7c7468'],
      tapete: v('tap')[1],
    },
    q = mapaSalas(SAL_S, 'guilda' + D.g.id + ':salao', 'Salão da Guilda', D.g.nome, R),
    { O, luz, nodes } = q,
    cx = 21,
    X = s => 'x:' + s;
  O(X(v('fundo')[1]), cx, 10);
  luz(cx, 9, 210, [255, 220, 150], 0);
  for (const e of [-1, 1]) {
    O(X(v('guarda')[1]), cx + e * 6, 11);
    O('x:candelabro', cx + e * 3, 11);
    luz(cx + e * 3, 10.4, 130);
    O('x:lareira_real', cx + e * 12.5, 7);
    O('x:vitral', cx + e * 9, 6, { livre: 1 });
    for (const y of [15, 21, 27]) {
      O('x:coluna_salao', cx + e * 16, y);
      O(X(v('est')[1]), cx + e * 5.4, y + (y === 21 ? 5 : 0));
    }
  }
  for (const e of [-1, 1])
    for (const y of [17, 24]) {
      O(X(v('mesa')[1]), cx + e * 11, y);
      if (v('mesa')[1] === 'mesa_banquete') O('x:banco_longo', cx + e * 11, y + 1, { by: (y + 2) * T + 6 });
    }
  {
    const a = v('esq')[1],
      b = v('dir')[1];
    O(X(a), 6, 9);
    O(X(a), 8.6, 9);
    O(X(b), 36, 9);
    O(X(b), 33.4, 9);
  }
  /* fogueira com bancos em volta */
  O('x:fogueira', FOGO[0], FOGO[1]);
  luz(FOGO[0], FOGO[1] - 0.4, 300, [255, 160, 70]);
  /* bancos de tronco em volta do fogo */
  for (const e of [-1, 1]) for (const y of [18, 23]) O('x:en_banco_tronco', cx + e * 3, y);
  for (const e of [-1, 1]) O('x:braseiro_alto', cx + e * 2.4, 30);
  /* troféus */
  const t = D.tro || {},
    Z = [
      [8, 13, 'estatua_orc_n', t.r5, 'Raide Difícil', t.r5 + (t.r5 === 1 ? ' vitória' : ' vitórias')],
      [34, 13, 'estatua_dragao_n', t.r10, 'Raide Pesadelo', t.r10 + (t.r10 === 1 ? ' vitória' : ' vitórias')],
      [8, 27, 'obelisco', t.torre, 'Torre Infinita', `andar ${nAnd(t.torre || 0)}${t.tn ? ', por ' + t.tn : ''}`],
    ];
  for (const [x, y, s, n, a, b] of Z) {
    O(n ? X(s) : 'x:coluna_quebrada', x, y, n ? { tint: '#ffcf5a', ta: 0.45 } : {});
    nodes.push({
      k: 'trofeu',
      x,
      y,
      lbl: a,
      tx: n ? `${a}: ${b}.` : `${a}: este lugar espera o primeiro troféu da guilda.`,
    });
  }
  nodes.push({ k: 'salarr', x: 34, y: 27, lbl: 'Arrumar o salão' });
  O('x:mesa_mapa', 34, 27);
  const M = q.fim();
  M.def.musica = MUSIC.guilda;
  M.inside = { city: volta.id, door: volta.at, castelo: 1, salao: 1, wins: [] };
  M.exitDoor = SAL_S.sai;
  M.npcs = [];
  /* brasões pintados na parede do fundo */
  const g = M.ground.getContext('2d');
  g.imageSmoothingEnabled = true;
  for (const [x, z] of [
    [cx + 0.5, 74],
    [cx - 4, 46],
    [cx + 5, 46],
  ])
    g.drawImage(brasao(D.g.icone), x * T - z / 2, 5.4 * T - z / 2, z, z);
  return M;
}
async function entraSalao(demo) {
  if (PT || OL.pvp || dgPreso() || RUN) return log('Volte para a cidade antes de ir ao Salão.', 'w');
  let D = SAL_DEMO;
  if (!demo) {
    try {
      D = await api('guilda?salao=1');
    } catch (e) {
      return alertWin(esc(e.message));
    }
    if (PT || OL.pvp || dgPreso() || RUN) return; // entrou em outra coisa enquanto o salão carregava
  }
  uiCloseAll();
  await salaoPoe(D);
  banner('Salão da Guilda', D.g.nome);
  log('Sente-se perto da fogueira com um companheiro para ganhar o Brilho da Fogueira.', 'b');
}
async function salaoPoe(D, at) {
  const I = noSalao() ? MAP.inside : null,
    volta = I
      ? { id: I.city, at: I.door }
      : {
          id: (MAP && !MAP.inside && MAP.id) || CH.city || CIDADE_INICIAL,
          at: MAP && !MAP.inside && P ? [P.x, P.y] : null,
        };
  if (!GIMG.complete)
    await new Promise(r => {
      GIMG.addEventListener('load', r, { once: true });
      setTimeout(r, 1500);
    });
  SALAO.d = D;
  flash('#ffcf8a', 0.3);
  poeInterior(salaoMapa(D, volta), at || [21, 31]);
  if (at) P.dir = 0;
  /* dois bonecos de treino para testar o dano sem sair do salão */
  MAP.def.fantoches = [
    [12, 29],
    [30, 29],
  ];
  spawnDummies(MAP.def);
  audioScene();
}
{
  const o0 = olMap;
  $set_olMap(function () {
    return noSalao() && !PT ? (SALAO.d && !SALAO.d.demo ? 'gs:' + SALAO.d.g.id : '') : o0();
  });
  const u0 = useNode;
  $set_useNode(function (n) {
    if (n.k === 'trofeu') return log(n.tx, 'y');
    if (n.k === 'salarr') return openArruma();
    return u0(n);
  });
}
/* ---------- decoração ---------- */
function openArruma() {
  const D = SALAO.d;
  if (!D) return;
  const d = D.d || {};
  openWin(
    'Arrumar o salão',
    `<p>${D.pode ? `Cada mudança custa <b>${fmt(SAL_P)}</b> de ouro do cofre. O cofre tem <b class="gold">${fmt(D.ouro)}</b>.` : 'Só oficiais, sub-líderes e o líder mudam a decoração.'}</p>${Object.entries(
      SAL_OP,
    )
      .map(
        ([k, [n, L]]) =>
          `<h4>${n}</h4><div class="chips">${L.map(([q], i) => `<button data-sa="${k}:${i}" aria-pressed="${(d[k] | 0) === i}" ${D.pode ? '' : 'disabled'}>${q}</button>`).join('')}</div>`,
      )
      .join('')}`,
    {
      cls: 'medio',
      ico: 'hammer-drop',
      after: b =>
        b.querySelectorAll('[data-sa]').forEach(
          x =>
            (x.onclick = async () => {
              const [k, i] = x.dataset.sa.split(':');
              if ((d[k] | 0) === +i) return;
              let N;
              if (D.demo) {
                D.d = { ...d, [k]: +i };
                D.ouro -= SAL_P;
                N = D;
              } else {
                b.querySelectorAll('button').forEach(z => (z.disabled = true));
                try {
                  N = await api('guilda', { method: 'POST', body: { a: 'salao', k, v: +i } });
                } catch (e) {
                  return alertWin(esc(e.message));
                }
              }
              if (!noSalao()) return; // saiu do salão antes da resposta: não é puxado de volta
              sfx('hammer');
              await salaoPoe(N, [P.x, P.y]);
              openArruma();
            }),
        ),
    },
  );
}
function salaoRecv() {
  if (!noSalao() || SALAO.d.demo) return;
  clearTimeout(SALAO.tm);
  SALAO.tm = setTimeout(
    async () => {
      if (!noSalao()) return;
      try {
        const D = await api('guilda?salao=1');
        if (noSalao() && JSON.stringify(D.d) !== JSON.stringify(SALAO.d.d)) salaoPoe(D, [P.x, P.y]);
      } catch (e) {}
    },
    800 + Math.random() * 1500,
  );
}
{
  const g0 = guildaRecv;
  $set_guildaRecv(function (m) {
    g0(m);
    if (m.t === 'gmuda') salaoRecv();
    if (m.t === 'gmin' && !m.g && noSalao() && !SALAO.d.demo) leaveHouse();
  });
}
/* ---------- fogueira ---------- */
const FOG_S = 180,
  noFogo = e =>
    e.emo &&
    ['sentar', 'dormir'].includes(e.emo.k) &&
    !e.moving &&
    Math.max(Math.abs(e.x - FOGO[0]), Math.abs(e.y - FOGO[1])) <= 4;
const temBrilho = on => on && on.fg > RELOGIO.agora();
setInterval(() => {
  if (!noSalao() || !P || !CH) {
    SALAO.seg = 0;
    SALAO.txt = '';
    return;
  }
  const eu = noFogo(P),
    out = [...OL.rp.values()].filter(noFogo).length + (SALAO.d.demo ? 1 : 0),
    on = cosmOf(CH).on;
  if (eu && now - SALAO.t > 9000) {
    SALAO.t = now;
    if (OL.rp.size) olSend({ t: 'emote', e: P.emo.k });
  }
  if (temBrilho(on)) {
    SALAO.txt = 'Brilho da Fogueira: ' + curto(on.fg - RELOGIO.agora());
    return;
  }
  if (!eu) {
    SALAO.txt = cheb(P, { x: FOGO[0], y: FOGO[1] }) <= 6 ? 'Sente-se aqui (Emotes, Sentar)' : '';
    return;
  }
  if (!out) {
    SALAO.txt = 'Chame um companheiro para sentar com você';
    return;
  }
  SALAO.seg++;
  const f = FOG_S - SALAO.seg;
  SALAO.txt = `${out + 1} em volta do fogo · ${Math.floor(f / 60)}:${String(Math.max(0, f % 60)).padStart(2, '0')}`;
  if (f <= 0) {
    SALAO.seg = 0;
    on.fg = RELOGIO.agora() + 3600e3;
    olHello();
    saveAcct();
    banner('Brilho da Fogueira', 'por 1 hora');
    sfx('tadaa', 0.5);
    const [x, y] = efeet(P);
    eShock(x, y, 70, 'fogo');
  }
}, 1000);
{
  const f0 = drawFX;
  $set_drawFX(function (c) {
    f0(c);
    if (!noSalao()) return;
    const x = FOGO[0] * T + 16,
      y = FOGO[1] * T + 16;
    if (Math.random() < 0.5)
      part({
        x: x + rnd(-14, 14),
        y: y - rnd(0, 20),
        vx: rnd(-14, 14),
        vy: rnd(-90, -40),
        life: rnd(700, 1500),
        s0: rnd(2, 5),
        col: pick(['#ffb347', '#ff7a2f', '#ffe08a']),
      });
    if (SALAO.txt) label(SALAO.txt, x, y - 62, '#ffdf9a', '800 12px "Nunito Sans", sans-serif');
  });
  const c0 = cosFront;
  $set_cosFront(function (c, e, fx, fy) {
    c0(c, e, fx, fy);
    const on = cosmOn(e);
    if (!temBrilho(on) || e.deadT) return;
    const s = e.scale || 1,
      x = fx + T / 2,
      y = fy + T - 1 - (e.lift || 0);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const a = now / 900 + i * 1.57,
        X = x + Math.cos(a) * 19 * s,
        Y = y - (20 + 8 * Math.sin(now / 500 + i * 2)) * s + Math.sin(a) * 6 * s,
        z = (7 + 2 * Math.sin(now / 120 + i)) * s;
      c.globalAlpha = Math.sin(a) < 0 ? 0.45 : 1;
      c.drawImage(glowTex('#ff9a3a'), X - z, Y - z, z * 2, z * 2);
      c.fillStyle = '#fff0b8';
      c.beginPath();
      c.ellipse(X, Y, 1.3 * s, 2.2 * s, 0, 0, 7);
      c.fill();
    }
    c.restore();
  });
}
/* botão na janela da guilda (e um salão de exemplo no jogo local) */
{
  const t0 = guildaTela;
  $set_guildaTela(function () {
    t0();
    const h = GL.d && GL.d.g && document.querySelector('#glW .glhd');
    if (h && !h.querySelector('.salB')) {
      const b = document.createElement('button');
      b.className = 'gbtn salB';
      b.textContent = 'Entrar no Salão';
      b.onclick = () => entraSalao();
      h.append(b);
    }
  });
  const o0 = openGuilda;
  $set_openGuilda(async function (t) {
    const r = await o0(t);
    if (!guildaOn()) {
      const w = document.querySelector('#winB');
      if (w && !w.querySelector('.salB')) {
        const d = document.createElement('div');
        d.className = 'acts';
        d.innerHTML = '<button class="gbtn salB">Visitar um Salão de exemplo</button>';
        d.firstChild.onclick = () => entraSalao(1);
        w.append(d);
      }
    }
    return r;
  });
}

/* ---------- DONA LIA FOFOCA DE GENTE DE VERDADE ---------- */
const FOF = { L: null, t: 0, off: 0 };
const FOF_T = {
  nivel: q => [
    `${q.n} chegou ao nível <b>${q.v}</b>. Nível ${q.v}! Essa criatura dorme?`,
    `Dizem que ${q.n} é quem tem o maior nível daqui: <b>${q.v}</b>. E ainda passa por mim sem dar bom-dia.`,
  ],
  poder: q => [
    `${q.n} está com <b>${q.v}</b> de poder. Eu não ia querer dever dinheiro para essa pessoa.`,
    `Ninguém tem mais poder que ${q.n}: <b>${q.v}</b>. Aposto que abre pote de conserva com o olhar.`,
  ],
  torre: q => [
    `${q.n} subiu até o andar <b>${q.v}</b> da Torre. Eu canso subindo a escada de casa.`,
    `Vi ${q.n} descendo da Torre com cara de quem viu estrela. Andar <b>${q.v}</b>, viu?`,
  ],
  pvp: q => [
    `Não arrume briga com ${q.n}: ${pls(q.v, 'é', 'são')} <b>${q.v}</b> ${pls(q.v, 'ponto', 'pontos')} na Arena. Já avisei.`,
    `${q.n} ganhou de meio mundo na Arena. A outra metade está se escondendo.`,
  ],
  raide: q => [`O grupo de ${q.n} derrubou o chefe da raide <b>${q.v}</b>. Voltaram todos sujos e felizes.`],
  guilda: q => [`A guilda ${q.n} já está no nível <b>${q.v}</b>. Fazem reunião até tarde e nem me chamam.`],
  evento: q => [`${q.n} já participou de <b>${q.v}</b> eventos. Onde tem festa, essa pessoa está.`],
  subiu: q => [`${q.n} anda sumindo nas dungeons. Já chegou ao andar <b>${q.v}</b> lá no fundo.`],
};
async function fofocas() {
  if (!evWeb()) return [];
  if (FOF.L && now - FOF.t < 6e5) return FOF.L;
  try {
    const r = await api('fofocas');
    FOF.L = r.L;
    FOF.off = r.off;
    FOF.t = now;
  } catch (e) {
    FOF.L = FOF.L || [];
  }
  return FOF.L;
}
const fofTxt = (q, i) => {
  const f = FOF_T[q.k]({ n: `<b>${esc(q.n)}</b>`, v: typeof q.v === 'number' ? fmt(q.v) : esc(q.v) });
  return f[Math.floor(sorteio('ff', q.k, q.n, today()) * f.length)];
};
{
  const g0 = liaGente;
  $set_liaGente(function () {
    return [...(FOF.L || []).map(fofTxt), ...(OL.on && OL.rp.size ? g0() : FOF.L && FOF.L.length ? [] : g0())];
  });
  const o0 = openLia;
  $set_openLia(function (n, tab) {
    o0(n, tab);
    const b = document.querySelector('#winB');
    if (!b) return;
    const x = b.querySelector('[data-lt=gente]');
    if (x) x.textContent = 'Fofocas';
    if (liaTab !== 'gente' || !evWeb()) return;
    if (!FOF.L || now - FOF.t > 6e5)
      fofocas().then(() => {
        if (document.querySelector('#winB [data-lt=gente][aria-pressed=true]')) openLia(n);
      });
    const d = document.createElement('button');
    d.className = 'nop';
    d.setAttribute('role', 'switch');
    d.setAttribute('aria-checked', !FOF.off);
    d.innerHTML =
      '<span><b>A Dona Lia pode falar de mim</b><small>Desligado, ela não conta nada sobre você para ninguém</small></span><i></i>';
    d.onclick = async () => {
      const fica = janelaFica();
      try {
        const r = await api('fofocas', { method: 'POST', body: { off: FOF.off ? 0 : 1 } });
        FOF.off = r.off;
        FOF.t = -1e9;
        if (fica()) openLia(n);
      } catch (e) {
        alertWin(esc(e.message));
      }
    };
    b.append(d);
  });
  setInterval(() => {
    if (!evWeb() || !MAP || MAP.inside || !P) return;
    const l = NPCE.find(n => n.id === 'lia');
    if (!l || l.dentro || l.fala_ || cheb(l, P) > 9) return;
    fofocas().then(L => {
      if (L.length && !l.fala_) bolhaNpc(l, fofTxt(pick(L)).replace(/<[^>]+>/g, ''));
    });
  }, 24000);
}

export { openArruma };
