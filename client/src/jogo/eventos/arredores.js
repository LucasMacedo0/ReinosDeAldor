/* =====================================================================
   ARREDORES — o que acontece fora do centro das cidades:
   noite perigosa, monstro do clima, acampamentos, cemitério inquieto e
   portal instável. Lugar e horário saem do relógio do servidor, então
   são os mesmos para todos. Os monstros ao ar livre são de cada jogador;
   no portal o grupo luta junto, como numa dungeon.
   ===================================================================== */
import './arredores-desenho.js';
import { $, fmt, cheb, esc } from '../../core/util.js';
import { monStats, atkRef, OURO_DG, STATS } from '../../regras/atributos.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { RELOGIO, sorteio } from '../../core/relogio.js';
import { P, now, MONS, $set_MONS, RUN, MAP } from '../../core/estado.js';
import { MONSTERS } from '../../dados/monstros.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { MATS } from '../../dados/itens.js';
import { ensureSprites } from '../../motor/carregador.js';
import { sfx } from '../../motor/audio.js';
import { shake, flash } from '../../motor/efeitos/particulas.js';
import { isBlk, ent, findPath } from '../mundo/mapas.js';
import { gameHour, climaAgora } from '../mundo/clima.js';
import { startRun, leaveRun, $set_leaveRun } from '../mundo/viagem.js';
import { monSprite, findFree, spawnBoss } from '../combate/monstros.js';
import { killMon, $set_killMon, playerDie, $set_playerDie, nextFloor, $set_nextFloor } from '../combate/dano.js';
import { giveGem, dropItem } from '../heroi/saque.js';
import { petDrop } from '../pets/equipamento.js';
import { log, banner, openWin, uiCloseAll, SCREEN } from '../../interface/base.js';
import { GDG } from '../../rede/dungeon-grupo.js';
import { PT } from '../../rede/partidas.js';
import { ARREDOR } from './arredores-estado.js';

const aoAr = () => !!(CH && P && MAP && MAP.kind === 'city' && !MAP.inside && !MAP.arena && !RUN && !PT);
const minutos = () => RELOGIO.agora() / 60000;
const ehNoite = () => {
  const h = gameHour();
  return h >= 19 || h < 6;
};
const idNoite = () => Math.floor((minutos() + RELOGIO.off + 5) / 24);
const janela = m => Math.floor(minutos() / m);
/* uma vez por vez: o que este herói já fez fica guardado nele */
const feito = () => CH.arr || (CH.arr = {});

/* ---------- lugares: clareiras longe do centro, alcançáveis a pé ---------- */
const LUGARES = new WeakMap();
function lugares() {
  let L = LUGARES.get(MAP);
  if (L) return L;
  L = [];
  const cx = MAP.W / 2,
    cy = MAP.H / 2;
  for (let y = 8; y < MAP.H - 8; y += 5)
    for (let x = 8; x < MAP.W - 8; x += 5) {
      if (((x - cx) / cx) ** 2 + ((y - cy) / cy) ** 2 < 0.28) continue;
      let livres = 0;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (!isBlk(x + dx, y + dy)) livres++;
      if (livres >= 45 && !isBlk(x, y)) L.push([x, y]);
    }
  /* só ficam os que têm caminho até o herói (testados na ordem sorteada, poucos por mapa) */
  L.sort((a, b) => sorteio('lugar', MAP.id, a[0], a[1]) - sorteio('lugar', MAP.id, b[0], b[1]));
  const ok = [];
  for (const [x, y] of L) {
    if (ok.length >= 14) break;
    if (ok.some(q => cheb(q, { x, y }) < 24)) continue;
    const c = findPath(P.x, P.y, (px, py) => px === x && py === y, 48000);
    if (c && c.length) ok.push({ x, y });
  }
  LUGARES.set(MAP, ok);
  return ok;
}
/* cada acontecimento fica num lugar diferente dos outros que existem na mesma hora */
const USADOS = new Set();
const lugar = (...chave) => {
  const L = lugares();
  if (!L.length) return null;
  let i = Math.floor(sorteio(MAP.id, ...chave) * L.length);
  while (USADOS.has(i) && USADOS.size < L.length) i = (i + 1) % L.length;
  USADOS.add(i);
  return L[i];
};

/* ---------- monstros ao ar livre ---------- */
function cria(g, key, o) {
  const M = MONSTERS[key];
  if (!M) return;
  const forca = o.forca || 1.3,
    s = monStats(key, CH.lvl, false, null, forca),
    f = findFree(g.x + Math.round((Math.random() - 0.5) * 8), g.y + Math.round((Math.random() - 0.5) * 8));
  if (!f) return;
  const dados = { ...M, n: o.nome || M.n, ...(o.cor ? { cor: o.cor, corForca: 0.6 } : {}) },
    vida = s.mhp * (o.vida || 1),
    m = ent({
      kind: 'm',
      key,
      M: dados,
      x: f[0],
      y: f[1],
      lvl: CH.lvl,
      boss: false,
      fora: g.id,
      drop: o.drop,
      hp: vida,
      mhp: vida,
      atk: s.atk,
      def: s.def,
      gold: s.gold * OURO_DG * 1.2 * Math.min(10, o.vida || 1),
      xp: s.xp * 1.2 * Math.min(10, o.vida || 1),
      spr: monSprite(dados),
      scale: (M.scale || 1) * (o.tam || 1),
      fly: M.fly,
      aura: o.aura || null,
      anim: 'slash',
      home: { x: f[0], y: f[1] },
      lastStep: now + Math.random() * 600,
      lastAtk: now + 900,
      slow: 0,
      dots: [],
      bossT: null,
      dir: 0,
    });
  MONS.push(m);
  ensureSprites([M.spr]).then(() => (m.spr = monSprite(dados)));
}
/* grupo ativo: { id, x, y, ondas: [[key, quantos, extras]], onda, volta, ate } */
const GRUPOS = new Map();
function grupo(id, onde, ondas, extra = {}) {
  let g = GRUPOS.get(id);
  if (!g) GRUPOS.set(id, (g = { id, ...onde, ondas, onda: 0, dentro: false, ...extra }));
  g.vivo = true;
  return g;
}
function povoa(g) {
  for (const [key, n, o] of g.ondas[g.onda]) for (let i = 0; i < n; i++) cria(g, key, o || {});
  g.dentro = true;
}
function tira(g) {
  if (MONS.some(m => m.fora === g.id)) $set_MONS(MONS.filter(m => m.fora !== g.id));
  g.dentro = false;
}

/* ---------- o que existe agora ---------- */
const AGORA = [];
function eventos() {
  AGORA.length = 0;
  USADOS.clear();
  ARREDOR.bau = ARREDOR.portal = ARREDOR.cemiterio = null;
  for (const g of GRUPOS.values()) g.vivo = false;
  const F = feito(),
    noite = ehNoite();
  if (noite)
    for (let i = 0; i < 3; i++) {
      const q = lugar('noite', idNoite(), i);
      if (!q) continue;
      const g = grupo(`n${MAP.id}${idNoite()}_${i}`, q, [
        [
          ['lobo_cinza', 3, { nome: 'Lobo da Noite', forca: 1.5, drop: 'noite' }],
          ['vampiro', 2, { nome: 'Vampiro Errante', forca: 1.6, drop: 'noite' }],
          ['gargula_negra', 1, { forca: 1.7, vida: 2, drop: 'noite' }],
        ],
      ]);
      if (!i) AGORA.push({ n: 'Noite perigosa', q: g });
    }
  const tempo = climaAgora();
  if (tempo !== 'clear') {
    const id = `c${MAP.id}${janela(5)}`;
    const q = lugar('clima', janela(5));
    if (q && F.clima !== id) {
      const neve = tempo === 'snow',
        g = grupo(
          id,
          q,
          [
            [
              neve
                ? ['golem_gelo', 1, { nome: 'Besta de Gelo', forca: 1.7, vida: 12, tam: 1.7, aura: '#9fe4ff', drop: 'neve' }]
                : ['gargula', 1, { nome: 'Ave do Trovão', forca: 1.7, vida: 12, tam: 1.7, aura: '#ffe066', cor: '#ffe066', drop: 'trovao' }],
            ],
          ],
          { fim: () => (feito().clima = id) },
        );
      AGORA.push({ n: neve ? 'Besta de Gelo' : 'Ave do Trovão', q: g });
    }
  }
  {
    const id = `a${MAP.id}${janela(20)}`,
      q = lugar('campo', janela(20));
    if (q && F.campo !== id) {
      const g = grupo(id, q, [
        [
          ['goblin', 3, { nome: 'Saqueador', forca: 1.4 }],
          ['kobold', 2, { nome: 'Saqueador Atirador', forca: 1.4 }],
          ['orc', 2, { nome: 'Saqueador Brutamontes', forca: 1.5 }],
          ['orc_chefe', 1, { nome: 'Líder do Bando', forca: 1.7, vida: 6, tam: 1.2, aura: '#ff6a3a' }],
        ],
      ]);
      ARREDOR.bau = { x: q.x, y: q.y, aberto: g.limpo, id };
      AGORA.push({ n: g.limpo ? 'Baú do acampamento' : 'Acampamento', q: g });
    }
  }
  if (noite) {
    const id = `m${MAP.id}${idNoite()}`,
      q = lugar('cemiterio', idNoite());
    if (q && F.cem !== id) {
      const g = grupo(
        id,
        q,
        [
          [['esqueleto', 6, { nome: 'Morto Inquieto', forca: 1.4 }]],
          [
            ['zumbi', 4, { forca: 1.5 }],
            ['mumia', 3, { forca: 1.5 }],
          ],
          [['esqueleto', 1, { nome: 'Fantasma do Velho Herói', forca: 1.9, vida: 16, tam: 1.6, aura: '#9fd8ff', cor: '#9fd8ff', drop: 'heroi' }]],
        ],
        { fim: () => (feito().cem = id) },
      );
      ARREDOR.cemiterio = q;
      AGORA.push({ n: 'Cemitério inquieto', q: g });
    }
  }
  {
    const w = janela(30),
      id = `p${w}`,
      q = minutos() - w * 30 < 6 ? lugar('portal', w) : null;
    if (q && F.portal !== id) {
      ARREDOR.portal = q;
      AGORA.push({ n: `Portal instável (${Math.max(1, Math.ceil(w * 30 + 6 - minutos()))} min)`, q });
    }
  }
}

/* ---------- passo (duas vezes por segundo) ---------- */
function passo() {
  if (typeof document !== 'undefined' && document.hidden) return;
  if (SCREEN !== 'game' || !aoAr()) {
    if (GRUPOS.size) GRUPOS.clear();
    ARREDOR.bau = ARREDOR.portal = ARREDOR.cemiterio = null;
    painel(false);
    return;
  }
  if (P.dead) return;
  eventos();
  for (const g of [...GRUPOS.values()]) {
    const d = cheb(P, g);
    if (!g.vivo) {
      // acabou o horário: some, a não ser que a luta esteja acontecendo
      if (d > 20) {
        tira(g);
        GRUPOS.delete(g.id);
        continue;
      }
    }
    if (g.limpo) continue;
    if (g.volta) {
      if (now < g.volta) continue;
      g.volta = 0;
      povoa(g);
      continue;
    }
    if (!g.dentro) {
      if (d <= 24) povoa(g);
      continue;
    }
    if (d > 44) {
      tira(g);
      continue;
    }
    if (MONS.some(m => m.fora === g.id)) continue;
    if (g.onda + 1 < g.ondas.length) {
      g.onda++;
      banner('Mais mortos se levantam', g.onda + 1 === g.ondas.length ? 'E alguém antigo vem junto…' : '');
      sfx('evil');
      povoa(g);
    } else if (g.fim) {
      g.fim();
      GRUPOS.delete(g.id);
      saveAcct();
    } else if (g.id[0] === 'a') {
      g.limpo = true;
      log('O acampamento está limpo. Vá até o baú.', 'y');
    } else g.volta = now + 45000;
  }
  painel(true);
}
setInterval(passo, 500);

/* ---------- prêmios ---------- */
function mat(k, n) {
  CH.mats[k] = (CH.mats[k] || 0) + n;
  log(`${MATS[k].n} ×${n}`, 'p');
}
const DROPS = {
  noite() {
    const r = Math.random();
    if (r < 0.04) mat('presa_sombria', 1);
    else if (r < 0.18) mat('couro_noturno', 1);
    else if (r < 0.6) mat('po_lunar', 1);
  },
  neve(m) {
    mat('coracao_gelo', 1 + (Math.random() < 0.3 ? 1 : 0));
    giveGem(2, 1);
    dropItem(m, {});
  },
  trovao(m) {
    mat('pena_trovao', 1 + (Math.random() < 0.3 ? 1 : 0));
    giveGem(2, 1);
    dropItem(m, {});
  },
  heroi(m) {
    banner('Descanse, herói', 'O fantasma finalmente encontrou paz');
    giveGem(2, 1);
    dropItem(m, { set: Math.random() < 0.35 });
    dropItem(m, {});
    mat('po_lunar', 4);
  },
};
{
  const antes = killMon;
  $set_killMon(function (m) {
    const r = antes(m);
    if (MONS.includes(m)) return r;
    if (m.fora && DROPS[m.drop]) DROPS[m.drop](m);
    if (RUN && RUN.d.portal) portalMorte(m);
    return r;
  });
}
function abreBau(b) {
  const g = GRUPOS.get(b.id);
  if (!g || !g.limpo || feito().campo === b.id) return;
  feito().campo = b.id;
  GRUPOS.delete(b.id);
  ARREDOR.bau = null;
  if (Math.random() < 0.08) {
    // baú que morde
    const h = grupo(`x${b.id}`, { x: b.x, y: b.y }, [
      [['observador', 1, { nome: 'Baú Faminto', forca: 1.8, vida: 8, tam: 1.3, aura: '#e8b93c' }]],
    ], { fim: () => premioBau() });
    povoa(h);
    banner('Era uma armadilha!', 'O baú está vivo');
    sfx('evil');
    shake(8);
    return;
  }
  premioBau();
}
function premioBau() {
  const L = CH.lvl,
    ouro = Math.round((4 + L * 1.1) * OURO_DG * 40);
  CH.gold += ouro;
  CH.ph = (CH.ph || 0) + 5;
  CH.pm = (CH.pm || 0) + 5;
  log(`Baú: ${fmt(ouro)} de ouro e 5 poções de cada.`, 'y');
  const M = ['mitril', 'cristal', 'raiz'];
  mat(M[Math.floor(Math.random() * 3)], 2 + Math.floor(Math.random() * 4));
  const eu = { lvl: L, x: P.x, y: P.y, boss: false, scale: 1 };
  if (Math.random() < 0.45) dropItem(eu, {});
  if (Math.random() < 0.3) giveGem(2, 1);
  if (Math.random() < 0.05) petDrop(1, 0, 1);
  sfx('loot');
  saveAcct();
}

/* ---------- portal instável ---------- */
function defPortal() {
  const base = DUNGEONS.find(d => d.id === 'abismo') || DUNGEONS[DUNGEONS.length - 2],
    /* o portal cresce com o seu Poder: um monstro comum aguenta pelo menos 8 golpes seus, e nunca é fraco */
    forca = Math.max(1.8, Math.min(4, (atkRef() * 8) / Math.max(1, monStats('lobo', CH.lvl + 15).mhp)));
  return {
    id: 'portal',
    nome: 'Portal Instável',
    portal: 1,
    nivel: CH.lvl + 15,
    tema: base.tema,
    mapa: base.mapa,
    monstros: base.monstros,
    chefe: base.chefe,
    maxMonstros: 14,
    evento: { portal: 1 },
    andares: [{ forca, kills: 1e9 }],
    descricao: 'Vença 25 monstros e o guardião.',
  };
}
GDG.portal = defPortal;
function entraPortal() {
  openWin(
    'Portal instável',
    '<p>Lá dentro é <b>bem mais forte que você</b>. Derrote 25 monstros e depois o guardião.</p><p class="mut">Se cair, o portal expulsa você. Quem está no seu grupo é chamado para entrar junto.</p><div class="acts"><button class="gbtn" id="ptY">Entrar</button><button class="sbtn" data-x>Agora não</button></div>',
    {
      after: b =>
        (b.querySelector('#ptY').onclick = () => {
          uiCloseAll();
          startRun(defPortal(), 1, 'manual');
        }),
    },
  );
}
function portalMorte(m) {
  if (RUN.fim) return;
  if (m.boss) {
    RUN.fim = 1;
    feito().portal = `p${janela(30)}`;
    banner('Portal vencido!', 'Ele vai fechar em instantes');
    flash('#c58cff', 0.3);
    sfx('tadaa');
    giveGem(3, 1);
    dropItem(m, { set: true });
    dropItem(m, {});
    mat(Math.random() < 0.5 ? 'coracao_gelo' : 'pena_trovao', 2);
    mat('presa_sombria', 2);
    saveAcct();
    const run = RUN;
    setTimeout(() => RUN === run && leaveRun(), 7000);
    return;
  }
  RUN.abates = (RUN.abates || 0) + 1;
  if (RUN.abates === 25 && !RUN.bossAlive) spawnBoss();
}
{
  const n0 = nextFloor;
  $set_nextFloor(function () {
    if (RUN && RUN.d.portal) return;
    return n0();
  });
  const d0 = playerDie;
  $set_playerDie(function (m) {
    const run = RUN;
    d0(m);
    if (run && run.d.portal)
      setTimeout(() => {
        if (RUN !== run) return;
        log('O portal expulsou você.', 'r');
        leaveRun();
      }, 2500);
  });
  const l0 = leaveRun;
  $set_leaveRun(function () {
    const r = l0();
    if (P && !P.dead && STATS) P.hp = STATS.mhp;
    return r;
  });
}

/* ---------- painel: o que está acontecendo e o botão de ir ---------- */
let ultimo = '';
function seta(q) {
  const dx = q.x - P.x,
    dy = q.y - P.y;
  return ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
}
function painel(on) {
  let el = $('arrH');
  if (!el) {
    if (!on || !$('hud')) return;
    el = document.createElement('div');
    el.id = 'arrH';
    el.className = 'frame';
    el.style.cssText =
      'position:absolute;right:8px;top:36%;z-index:5;padding:6px 8px;font-size:12px;max-width:230px;pointer-events:auto';
    if (window.innerWidth < 900) el.dataset.f = '1'; // em tela pequena começa fechado
    $('hud').appendChild(el);
    el.addEventListener('click', clique);
  }
  el.hidden = !on || !AGORA.length;
  if (el.hidden) return;
  const linhas = AGORA.map((e, i) => {
    const d = cheb(P, e.q),
      perto = d <= 3,
      acao =
        perto && e.q === ARREDOR.portal
          ? 'Entrar'
          : ARREDOR.bau && ARREDOR.bau.aberto && e.q.id === ARREDOR.bau.id && d <= 3
            ? 'Abrir'
            : d > 6
              ? 'Ir'
              : '';
    return `<div style="display:flex;gap:6px;align-items:center;justify-content:space-between;margin:2px 0"><span>${esc(e.n)} <small>${d > 6 ? seta(e.q) + ' ' + d + ' m' : 'aqui'}</small></span>${acao ? `<button class="sbtn" data-a="${i}" style="padding:2px 8px;font-size:11px">${acao}</button>` : ''}</div>`;
  }).join('');
  const aberto = !el.dataset.f,
    html = `<b data-dobra style="cursor:pointer">Arredores ${aberto ? '▾' : '▸ ' + AGORA.length}</b>${aberto ? linhas : ''}`;
  if (html !== ultimo) el.innerHTML = ultimo = html;
}
function clique(ev) {
  const el = $('arrH');
  if (ev.target.closest('[data-dobra]')) {
    el.dataset.f = el.dataset.f ? '' : '1';
    painel(true);
    return;
  }
  const b = ev.target.closest('[data-a]');
  if (!b || !aoAr() || P.dead) return;
  const e = AGORA[+b.dataset.a];
  if (!e) return;
  if (b.textContent === 'Entrar') return entraPortal();
  if (b.textContent === 'Abrir') return abreBau(ARREDOR.bau);
  const q = e.q;
  P.tgt = null;
  P.path = findPath(P.x, P.y, (x, y) => Math.max(Math.abs(x - q.x), Math.abs(y - q.y)) <= 2, 48000);
  if (!P.path) log('Não achei caminho até lá.', 'w');
}
