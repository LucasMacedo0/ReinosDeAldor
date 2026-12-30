import './andares.js'; // ordem de carga
import { oficio } from '../../rede/colheita.js';
import { fmt, cheb, $, T } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { MATS, GATHER, matNome } from '../../dados/itens.js';
import { MAP, RUN, P, now, TX, A } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { flash, burst, shake, rnd, ecen } from '../../motor/efeitos/particulas.js';
import { CIDADE_INICIAL } from '../mundo/valdoria-principal.js';
import { CAV, mapaProprio } from '../../dados/dungeons/cavernas.js';
import { MONSTERS } from '../../dados/monstros.js';
import { ensureSprites, img } from '../../motor/carregador.js';
import { enterCity, loadFloor, startRun } from '../mundo/viagem.js';
import { giveGem } from '../heroi/saque.js';
import { PICKS, pickLv } from '../profissoes/coleta.js';
import { walkToNode } from '../../motor/controles.js';
import { openWin, log, uiCloseAll, SCREEN, banner } from '../../interface/base.js';
/* =====================================================================
   MINAS DE ALDOR — 10 camadas. Quanto mais fundo, minério mais raro e
   monstros mais fortes. Minere os veios (clique neles) e desça pela
   escada. A Durga, a mineira da cidade, abre a entrada e compra minério.
   ===================================================================== */
const MINE_ORES = {
  carvao: { n: 'Carvão', c: '#4a4450', v: 4 },
  cobre: { n: 'Minério de Cobre', c: '#d0783a', v: 8 },
  ferro: { n: 'Minério de Ferro', c: '#b0b0b8', v: 12 },
  prata: { n: 'Minério de Prata', c: '#e4e8f0', v: 25 },
  ouro: { n: 'Minério de Ouro', c: '#f0c040', v: 50 },
  mitril: { n: 'Mitril', c: '#7fd0ff', v: 80 },
  cristal: { n: 'Cristal Arcano', c: '#c58cff', v: 60 },
  adamantita: { n: 'Adamantita', c: '#c070ff', v: 150 },
};
for (const k in MINE_ORES) if (!MATS[k]) MATS[k] = { n: MINE_ORES[k].n, c: MINE_ORES[k].c, i: 'm_' + k };
const MINE_LAYERS = [
  {
    n: 'Galerias de Carvão',
    ores: [
      ['carvao', 70],
      ['cobre', 30],
    ],
    mon: ['morcego', 'ratazana', 'kobold', 'goblin_lanceiro'],
    cav: 'mina_carvao',
  },
  {
    n: 'Veios de Cobre',
    ores: [
      ['cobre', 60],
      ['carvao', 25],
      ['ferro', 15],
    ],
    mon: ['morcego', 'kobold', 'goblin', 'goblin_lanceiro'],
    cav: 'mina_carvao',
  },
  {
    n: 'Túneis de Ferro',
    ores: [
      ['ferro', 55],
      ['cobre', 35],
      ['prata', 10],
    ],
    mon: ['kobold', 'goblin', 'orc', 'goblin_xama', 'orc_furioso'],
    cav: 'mina_carvao',
  },
  {
    n: 'Fendas de Prata',
    ores: [
      ['ferro', 45],
      ['prata', 40],
      ['ouro', 15],
    ],
    mon: ['goblin', 'orc', 'golem', 'mineiro_perdido', 'goblin_lanceiro'],
    cav: 'mina_carvao',
  },
  {
    n: 'Câmara Dourada',
    ores: [
      ['prata', 55],
      ['ouro', 45],
    ],
    mon: ['orc', 'golem', 'troll', 'mineiro_perdido', 'orc_furioso'],
    cav: 'mina_ouro',
  },
  {
    n: 'Grutas Cintilantes',
    ores: [
      ['prata', 35],
      ['ouro', 50],
      ['cristal', 15],
    ],
    mon: ['golem', 'troll', 'minotauro', 'golem_cristal', 'morcego_cristal', 'mineiro_perdido'],
    cav: 'mina_gruta',
  },
  {
    n: 'Abismo Fervente',
    ores: [
      ['ouro', 70],
      ['cristal', 30],
    ],
    mon: ['minotauro', 'esqueleto_fogo', 'elemental_fogo', 'cao_infernal', 'touro_infernal'],
    cav: 'mina_fogo',
  },
  {
    n: 'Raízes do Mundo',
    ores: [
      ['ouro', 55],
      ['cristal', 45],
    ],
    mon: ['elemental_fogo', 'gargula', 'observador', 'aranha_lodo', 'olho_sangue'],
    cav: 'mina_raiz',
  },
  {
    n: 'Coração de Pedra',
    ores: [
      ['mitril', 55],
      ['adamantita', 30],
      ['cristal', 15],
    ],
    mon: ['gargula', 'demonio', 'draconiano', 'demonio_vazio', 'cavaleiro_vazio', 'golem_cristal'],
    cav: 'mina_gruta',
  },
  {
    n: 'Núcleo de Adamantita',
    ores: [
      ['adamantita', 55],
      ['mitril', 35],
      ['cristal', 10],
    ],
    mon: ['draconiano', 'gargula_negra', 'cavaleiro_caos', 'dragao_rubro', 'xama_brasa', 'cavaleiro_vazio'],
    cav: 'mina_nucleo',
  },
];
const MINE_D = {
  id: 'minas_aldor',
  nome: 'Minas de Aldor',
  tema: 'mina',
  nivel: 1,
  nivelPorAndar: 0,
  killsPorAndar: 99999,
  maxMonstros: 6,
  mina: 1,
  chefe: 'minotauro_rei',
  monstros: MINE_LAYERS[0].mon,
  get mapa() {
    return this.andares[0].mapa;
  },
  andares: MINE_LAYERS.map((L, i) => ({
    nome: `Camada ${i + 1} · ${L.n}`,
    monstros: L.mon,
    forca: 1 + i * 0.12,
    cav: L.cav,
    get mapa() {
      return mapaProprio('mina:' + i, 40 + i * 2, 28 + (i >> 1) * 2, 6 + (i >> 1), L.cav);
    },
  })),
};
/* v94: a mina é perigosa de verdade: do dobro do seu nível (camada 1) até 2,5 vezes (camada 10) */
function mineLevel(f) {
  return Math.max(2, Math.round(CH.lvl * (2 + (f - 1) / 18)));
}
function mineBest() {
  return (CH.dung && CH.dung[MINE_D.id]) || 1;
}
function enterMine(f) {
  uiCloseAll();
  startRun(MINE_D, Math.min(f || 1, mineBest()), 'manual');
}
/* um veio neste quadro deixaria algum pedaço da camada sem acesso? */
function fechaCaminho(M, x, y) {
  const conta = () => {
    const V = new Uint8Array(M.W * M.H),
      q = [M.start[1] * M.W + M.start[0]];
    let n = 0;
    V[q[0]] = 1;
    while (q.length) {
      const k = q.pop();
      n++;
      for (const j of [k + 1, k - 1, k + M.W, k - M.W])
        if (!V[j] && !M.blk[j]) {
          V[j] = 1;
          q.push(j);
        }
    }
    return n;
  };
  const k = y * M.W + x,
    n = conta();
  M.blk[k] = 1;
  const m = conta();
  M.blk[k] = 0;
  return m !== n - 1;
}
/* coloca os veios e a escada ao montar a camada */
function mineSetup() {
  mineCarrega(RUN.floor + 1).catch(() => 0); // adianta a próxima
  const L = MINE_LAYERS[RUN.floor - 1],
    M = MAP,
    free = [];
  for (let y = 2; y < M.H - 1; y++)
    for (let x = 1; x < M.W - 1; x++)
      if (
        !M.blk[y * M.W + x] &&
        cheb({ x, y }, { x: M.start[0], y: M.start[1] }) > 3 &&
        (!M.exit || cheb({ x, y }, { x: M.exit[0], y: M.exit[1] }) > 2)
      )
        free.push([x, y]);
  const take = () => free.splice((Math.random() * free.length) | 0, 1)[0];
  // escada para a próxima camada: o ponto livre mais longe da entrada
  if (RUN.floor < MINE_LAYERS.length) {
    free.sort(
      (a, b) =>
        cheb({ x: b[0], y: b[1] }, { x: M.start[0], y: M.start[1] }) -
        cheb({ x: a[0], y: a[1] }, { x: M.start[0], y: M.start[1] }),
    );
    const s = free.shift();
    M.stairs = s;
    const r = A.extra.escada;
    M.objs.push({ s: 'x:escada', x: s[0] * T + 16 - r[2] / 2, y: (s[1] + 1) * T - 4 - r[3], by: s[1] * T + 2 });
    M.lights.push({ x: s[0] * T + 16, y: s[1] * T, r: 110, c: [255, 210, 140], f: 1 });
  }
  const n = 8 + RUN.floor;
  M.nodes = [];
  for (let i = 0; i < n && free.length; i++) {
    const [x, y] = take();
    if (fechaCaminho(M, x, y)) continue;
    if (M.stairs && cheb({ x, y }, { x: M.stairs[0], y: M.stairs[1] }) < 2) continue;
    let r = Math.random() * 100,
      ore = L.ores[0][0];
    for (const [k, p] of L.ores) {
      if (r < p) {
        ore = k;
        break;
      }
      r -= p;
    }
    const spr = 'veio_' + (ore === 'cristal' ? 'mitril' : ore),
      R0 = A.extra[spr],
      o = { s: 'x:' + spr, x: x * T + 16 - R0[2] / 2, y: (y + 1) * T - 2 - R0[3], by: (y + 1) * T - 2 };
    if (ore === 'cristal') {
      o.tint = '#c070ff';
      o.ta = 0.5;
    }
    M.objs.push(o);
    M.blk[y * M.W + x] = 1;
    M.nodes.push({ k: 'min', ore, x, y, hp: 3, obj: o, lbl: MINE_ORES[ore].n });
    if (['mitril', 'adamantita', 'cristal', 'ouro'].includes(ore))
      M.lights.push({
        veio: y * M.W + x,
        x: x * T + 16,
        y: y * T + 4,
        r: 70,
        c: ore === 'ouro' ? [255, 200, 80] : ore === 'mitril' ? [110, 220, 255] : [200, 110, 255],
        p: Math.random() * 6,
      });
  }
}
/* resultado de um golpe de picareta num veio */
function mineHit(n) {
  const depth = RUN ? RUN.floor : 1;
  oficio(
    'vei',
    { ore: n.ore, andar: depth },
    d => {
      const [x, y] = ecen(P);
      for (const m in d.mats)
        TX.push({
          x: x + rnd(-10, 10),
          y: y - 46,
          t: `+${d.mats[m]} ${matNome(m, d.mats[m])}`,
          c: MATS[m].c,
          t0: now,
          small: 1,
        });
    },
    { veios: MINE_LAYERS.map(L => L.ores.map(o => o[0])) },
  );
  n.hp--;
  shake(2);
  if (n.hp <= 0) {
    MAP.nodes = MAP.nodes.filter(q => q !== n);
    MAP.objs = MAP.objs.filter(o => o !== n.obj);
    MAP.lights = MAP.lights.filter(l => l.veio !== n.y * MAP.W + n.x); // o brilho do veio ficava aceso depois que ele acabava
    MAP.blk[n.y * MAP.W + n.x] = 0;
    burst(n.x * T + 16, n.y * T + 16, {
      n: 18,
      col: ['#5a5a6a', '#3a3a4a', MATS[n.ore].c],
      spd: 140,
      life: 600,
      size: 6,
      shape: 'shard',
      blend: 'source-over',
      g: 300,
    });
    P.gather = null;
    log(`O veio de ${MATS[n.ore].n} se esgotou.`, 'w');
  }
}
/* desenhos e texturas de uma camada: só os dela e os da próxima ficam carregados (a mina inteira pesava no celular) */
function mineCarrega(f) {
  const L = MINE_LAYERS[f - 1];
  if (!L) return Promise.resolve();
  const t = CAV[L.cav].tex;
  return Promise.all([
    ensureSprites(L.mon.map(k => MONSTERS[k].spr)),
    t && !A.theme[t] ? img('assets/dungeon/' + t + '.webp?v=34').then(i => (A.theme[t] = i)) : 0,
  ]);
}
/* pisou na escada: desce uma camada */
let descendo = 0;
async function mineTick() {
  if (descendo || !RUN || !RUN.d.mina || !MAP.stairs || P.moving) return;
  if (P.x === MAP.stairs[0] && P.y === MAP.stairs[1]) {
    const run = RUN,
      mapa = MAP;
    descendo = 1;
    try {
      await mineCarrega(run.floor + 1);
    } catch (e) {
      log('Não foi possível carregar a próxima camada. Tente de novo.', 'r');
      descendo = 0;
      return;
    }
    descendo = 0;
    if (RUN !== run || MAP !== mapa || P.dead) return;
    RUN.floor++;
    RUN.kills = 0;
    const nova = RUN.floor > mineBest();
    if (nova) CH.dung[MINE_D.id] = RUN.floor;
    /* descer correndo não é vencer andar: vale camada nova ou com pelo menos 3 monstros derrotados desde a última */
    if (nova || RUN.killsTotal - (RUN.desceu || 0) >= 3) track('floor');
    RUN.desceu = RUN.killsTotal;
    flash('#000000', 0.7);
    loadFloor();
    sfx('door');
    banner(`Camada ${RUN.floor}`, MINE_LAYERS[RUN.floor - 1].n);
  }
}
/* painel lateral: as camadas da mina, com a atual em destaque */
function mineHud() {
  const box = $('mineL');
  if (!box) return;
  const on = RUN && RUN.d.mina && SCREEN === 'game';
  if (box.hidden === !!on) box.hidden = !on;
  if (!on) return;
  const key = RUN.floor + ':' + mineBest();
  if (box._k === key) return;
  box._k = key;
  box.innerHTML =
    '<div class="mh">Mina · camadas</div>' +
    MINE_LAYERS.map((L, i) => {
      const f = i + 1,
        cur = f === RUN.floor,
        ok = f <= mineBest();
      return `<div class="ml${cur ? ' cur' : ''}${ok ? '' : ' lk'}" style="--d:${i / 9}"><span>${f}</span><i>${
        ok
          ? L.ores
              .slice(0, 2)
              .map(o => `<b style="background:${MINE_ORES[o[0]].c}"></b>`)
              .join('')
          : '?'
      }</i></div>`;
    }).join('');
}
/* janela da Durga */
/* taxa da mineração AFK (minério por hora) */
function afkMineRate() {
  const pr = CH.prof.min,
    L = pr.l,
    pk = pickLv(),
    sp = 3600e3 / (GATHER.min.time * Math.max(0.4, 1 - (L - 1) * 0.01) * (1 - pk * 0.12)),
    q = 1 + Math.floor(L / 15) + Math.floor(pk / 2);
  return GATHER.min.drops.filter(([, , l]) => L >= l).map(([m, ch]) => [m, Math.floor(((sp * ch) / 100) * q)]);
}
function startAfkMine() {
  uiCloseAll();
  const go = () => {
    const nds = (MAP.nodes || []).filter(n => n.k === 'min');
    if (!nds.length) {
      log('Esta cidade não tem pedreira.', 'r');
      return;
    }
    const nd = nds.sort((a, b) => cheb(a, P) - cheb(b, P))[0];
    walkToNode(nd);
    log(
      'Mineração AFK: seu herói vai minerar na pedreira até você mover. Continua rendendo com o jogo fechado (até 12 h).',
      'b',
    );
  };
  if (RUN || MAP.kind !== 'city' || MAP.inside || !(MAP.nodes || []).some(n => n.k === 'min'))
    enterCity(null, CIDADE_INICIAL).then(() => setTimeout(go, 300));
  else go();
}
function openMines() {
  const best = mineBest(),
    rate = afkMineRate(),
    pk = pickLv(),
    SELL = ['carvao', 'cobre', 'ferro', 'prata', 'ouro', 'mitril', 'cristal', 'adamantita'].filter(
      k => (CH.mats[k] || 0) > 0,
    ),
    mult = 1 + CH.lvl * 0.05;
  const val = k => Math.floor(MINE_ORES[k].v * mult);
  openWin(
    'Minas de Aldor',
    `<p class="say">“Dois jeitos de minerar, aventureiro: na pedreira da cidade, tranquilo e sem perigo, ou lá embaixo, na Sala de Mineração, onde a pedra é rica… e os bichos, bravos.”</p>
    <div class="minec"><div class="mcard"><h4>⛏ Pedreira da cidade · AFK</h4><p>Seu herói minera sozinho, sem monstros. Com o jogo fechado continua por até 12 h, a 35% do ritmo. Rende minérios comuns.</p>
      <small>Por hora: ${rate.map(([m, n]) => `${fmt(n)} ${matNome(m, n)}`).join(' · ')}</small><small>Picareta: <b>${pk ? PICKS[pk].n : 'nenhuma (compre com o Bento)'}</b> · Mineração nível ${CH.prof.min.l}</small>
      <div class="acts"><button class="gbtn" id="mAfk">${CH.afkMine ? 'Minerando…' : 'Minerar AFK'}</button></div></div>
    <div class="mcard dark"><h4>💎 Sala de Mineração · manual</h4><p>Desça camada por camada, clique nos veios e enfrente monstros. Os monstros têm de 2 a 2,5 vezes o seu nível. Mitril e adamantita só existem nas camadas 9 e 10.</p>
      <div class="mine-l">${MINE_LAYERS.map((L, i) => {
        const f = i + 1,
          ok = f <= best;
        return `<div class="row${ok ? '' : ' lk'}"><div><b>Camada ${f}</b> · ${L.n}<small>${L.ores.map(o => MINE_ORES[o[0]].n + ' ' + o[1] + '%').join(' · ')} · monstros nível ${fmt(mineLevel(f))}</small></div><button data-mf="${f}" ${ok ? '' : 'disabled'}>${ok ? 'Entrar' : '🔒 Bloqueada'}</button></div>`;
      }).join('')}</div></div></div>
    <h4>Vender minério</h4><p class="mut">Guarde o que precisa para a forja, a casa e a Forja Mítica.</p>${SELL.map(k => `<div class="row"><div>${MATS[k].n} ×${fmt(CH.mats[k])}<small>${fmt(val(k))} ouro cada</small></div><div class="chips"><button data-ms="${k}:h">Metade (${fmt(Math.floor(CH.mats[k] / 2) * val(k))})</button><button data-ms="${k}:a">Tudo (${fmt(CH.mats[k] * val(k))})</button></div></div>`).join('') || '<p class="mut">Nenhum minério.</p>'}`,
    {
      wide: 1,
      after: b => {
        b.querySelectorAll('[data-mf]').forEach(
          x =>
            (x.onclick = () => {
              CH.afkMine = null;
              enterMine(+x.dataset.mf);
            }),
        );
        b.querySelector('#mAfk').onclick = () => startAfkMine();
        b.querySelectorAll('[data-ms]').forEach(
          x =>
            (x.onclick = () => {
              const [k, h] = x.dataset.ms.split(':'),
                n = h === 'h' ? Math.floor(CH.mats[k] / 2) : CH.mats[k];
              CH.mats[k] -= n;
              CH.gold += n * val(k);
              sfx('coins');
              openMines();
            }),
        );
      },
    },
  );
}

export {
  mineCarrega,
  mineSetup,
  mineLevel,
  mineTick,
  mineHit,
  openMines,
  startAfkMine,
  afkMineRate,
  mineHud,
  MINE_LAYERS,
  MINE_D,
};
