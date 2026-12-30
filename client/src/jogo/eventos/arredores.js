/* =====================================================================
   ARREDORES — o que acontece fora do centro das cidades:
   noite perigosa, monstro do clima, acampamentos, cemitério inquieto e
   portal instável. Lugar e horário saem do relógio do servidor, então
   são os mesmos para todos. Quem está por perto luta contra os mesmos monstros:
   o jogo de um dos presentes manda onde eles estão e os outros acompanham. A vida
   é contada em partes, então cada um enfrenta a força do seu próprio nível.
   ===================================================================== */
import { oficio } from '../../rede/colheita.js';
import './arredores-desenho.js';
import { mapaProprio } from '../../dados/dungeons/cavernas.js';
import { $, fmt, cheb, esc } from '../../core/util.js';
import { monStats, atkRef, OURO_DG, STATS } from '../../regras/atributos.js';
import { ADMF, CH, saveAcct } from '../../servicos/conta.js';
import { RELOGIO, sorteio } from '../../core/relogio.js';
import { P, now, MONS, $set_MONS, CORPSES, TX, RUN, MAP } from '../../core/estado.js';
import { MONSTERS } from '../../dados/monstros.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { MATS } from '../../dados/itens.js';
import { ensureSprites } from '../../motor/carregador.js';
import { sfx } from '../../motor/audio.js';
import { shake, flash, ecen, rnd } from '../../motor/efeitos/particulas.js';
import { AQUECE } from '../../motor/desenho/chao.js';
import { codigoMapa, isBlk, ent, findPath, face, move, vendo } from '../mundo/mapas.js';
import { gameHour, climaAgora } from '../mundo/clima.js';
import { startRun, leaveRun, $set_leaveRun } from '../mundo/viagem.js';
import { monSprite, findFree, spawnBoss, stepToward, chegaPerto } from '../combate/monstros.js';
import {
  dmgMon,
  $set_dmgMon,
  killMon,
  $set_killMon,
  playerDie,
  $set_playerDie,
  nextFloor,
  $set_nextFloor,
} from '../combate/dano.js';
import { giveGem } from '../heroi/saque.js';
import { cosItem, cosmOf, equipCos } from '../heroi/cosmeticos.js';
import { useNode } from '../../motor/controles.js';
import { OL, olSend } from '../../rede/online.js';
import { petDrop } from '../pets/equipamento.js';
import { log, banner, openWin, uiCloseAll, SCREEN, ic } from '../../interface/base.js';
import { LAY } from '../../interface/hud/arranjo.js';
import { GDG } from '../../rede/dungeon-grupo.js';
import { PT } from '../../rede/partidas.js';
import { ARREDOR } from './arredores-estado.js';
import { tpEv } from '../temporada/avisos.js';

/* só nas três cidades: nada de quintal, Santuário, estrada ou outro mapa */
const CIDADES = ['nevalia', 'aurora', 'porto'];
const aoAr = () =>
  !!(CH && P && MAP && MAP.kind === 'city' && CIDADES.includes(MAP.id) && !MAP.inside && !MAP.arena && !RUN && !PT);
const minutos = () => RELOGIO.agora() / 60000;
const ehNoite = () => {
  const h = gameHour();
  return h >= 19 || h < 6;
};
const idNoite = () => Math.floor((minutos() + RELOGIO.off + 5) / 24);
const janela = m => Math.floor(minutos() / m);
/* uma vez por vez: o que este herói já fez fica guardado nele */
const feito = () => CH.arr || (CH.arr = {}),
  /* guarda os últimos de cada tipo: com um só, limpar o de outra cidade fazia o primeiro nascer de novo, sem fim */
  jaFiz = (k, id) => {
    const v = feito()[k];
    return Array.isArray(v) ? v.includes(id) : v === id;
  },
  marcaFeito = (k, id) => {
    const v = feito()[k];
    if (!jaFiz(k, id)) feito()[k] = [...(Array.isArray(v) ? v : v ? [v] : []), id].slice(-6);
  };

/* ---------- lugares: clareiras longe do centro, alcançáveis a pé ---------- */
const LUGARES = new WeakMap(),
  VISTOS = new Map(); // de uma visita para a outra, enquanto o mapa for o mesmo
function lugares() {
  let L = LUGARES.get(MAP);
  if (L) return L;
  const ch = MAP.id + '|' + codigoMapa(MAP),
    v = VISTOS.get(ch);
  if (v && v.alcance.has(P.y * MAP.W + P.x) && !v.ok.some(q => q.x === P.x && q.y === P.y)) {
    LUGARES.set(MAP, v.ok);
    return v.ok;
  }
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
  /* uma varredura só marca tudo que dá para alcançar; um caminho por lugar travava a chegada na cidade */
  const alcance = new Set();
  findPath(P.x, P.y, (px, py) => (alcance.add(py * MAP.W + px), false), 48000);
  const ok = [];
  for (const [x, y] of L) {
    if (ok.length >= 14) break;
    if ((x === P.x && y === P.y) || !alcance.has(y * MAP.W + x)) continue;
    if (ok.some(q => cheb(q, { x, y }) < 24)) continue;
    ok.push({ x, y });
  }
  LUGARES.set(MAP, ok);
  VISTOS.set(ch, { alcance, ok });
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
/* lista corrida do que nasce numa onda: o número de cada um é igual para todos */
const lista = g => g.ondas[g.onda].flatMap(([key, n, o]) => Array.from({ length: n }, () => [key, o || {}]));
function cria(g, i, em) {
  const q = lista(g)[i];
  if (!q) return null;
  const [key, o] = q,
    M = MONSTERS[key];
  if (!M) return null;
  const s = monStats(key, CH.lvl, false, null, o.forca || 1.3),
    f = em || findFree(g.x + Math.round((Math.random() - 0.5) * 8), g.y + Math.round((Math.random() - 0.5) * 8));
  if (!f) return null;
  const dados = { ...M, spd: 9e9, n: o.nome || M.n, ...(o.cor ? { cor: o.cor, corForca: 0.6 } : {}) },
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
      ni: i,
      nf: `${g.onda}.${g.giro}.${i}`,
      vel: M.spd,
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
      lastAnda: now + Math.random() * 600,
      lastAtk: now + 900,
      slow: 0,
      dots: [],
      bossT: null,
      dir: 0,
    });
  MONS.push(m);
  ensureSprites([M.spr]).then(() => (m.spr = monSprite(dados)));
  return m;
}
/* grupo ativo: { id, x, y, ondas: [[key, quantos, extras]], onda, giro, volta }. "host" é quem manda nele (0 = eu) */
const GRUPOS = new Map();
function grupo(id, onde, ondas, extra = {}) {
  let g = GRUPOS.get(id);
  if (!g)
    GRUPOS.set(id, (g = { id, ...onde, ondas, onda: 0, giro: 0, dentro: false, host: 0, mortos: new Set(), ...extra }));
  g.vivo = true;
  return g;
}
/* só nasce quem ainda não foi derrotado: sair do mapa e voltar não traz ninguém de volta */
function povoa(g) {
  if (!g.mortos.size) g.giro++;
  lista(g).forEach((_, i) => g.mortos.has(i) || cria(g, i));
  g.dentro = true;
}
const caiu = m => {
  const g = m.fora && GRUPOS.get(m.fora);
  if (g) g.mortos.add(m.ni);
};
function tira(g) {
  if (MONS.some(m => m.fora === g.id)) $set_MONS(MONS.filter(m => m.fora !== g.id));
  g.dentro = false;
  g.host = 0;
  g.espera = 0;
}

/* ---------- os mesmos monstros para quem está perto ---------- */
const AO_LADO = 48,
  SUMIU = 2500; // sem notícia de quem manda por este tempo, outro assume
const temGente = g => !g.so && OL.on && [...OL.rp.values()].some(e => cheb(e, g) <= AO_LADO);
const manda = g => g.dentro && !g.host;
const doGrupo = id => id === OL.me || (OL.party || []).some(q => q.id === id);
const envia = d => olSend({ t: 'ar', d });
setInterval(() => {
  if (!GRUPOS.size || !aoAr()) return;
  for (const g of GRUPOS.values()) {
    if (!manda(g) || g.limpo || !temGente(g)) continue;
    envia({
      k: 'ms',
      g: g.id,
      o: g.onda,
      m: MONS.filter(m => m.fora === g.id && m.hp > 0)
        .slice(0, 26)
        .map(m => [m.nf, m.ni, m.x, m.y, Math.max(1, Math.round((1000 * m.hp) / m.mhp))]),
    });
  }
}, 300);
function some(m) {
  caiu(m);
  $set_MONS(MONS.filter(q => q !== m));
  CORPSES.push({ ...m, deadT: now, moving: false });
  if (P && P.tgt === m) P.tgt = null;
}
/* morreu nas mãos de outro: ganha quem também bateu ou está no grupo de quem matou */
function morre(m, por) {
  if (m.meu || doGrupo(por)) {
    m.hp = 0;
    m.certo = 1;
    killMon(m);
  } else some(m);
}
function acompanha(g, d) {
  g.onda = Math.max(0, Math.min(g.ondas.length - 1, d.o | 0));
  g.dentro = true;
  const vivos = new Set();
  for (const q of (Array.isArray(d.m) ? d.m : []).slice(0, 26)) {
    if (!Array.isArray(q)) continue;
    const nf = String(q[0]).slice(0, 16),
      x = q[2] | 0,
      y = q[3] | 0;
    vivos.add(nf);
    let m = MONS.find(z => z.fora === g.id && z.nf === nf);
    if (!m) {
      if (isBlk(x, y) || !(m = cria(g, q[1] | 0, [x, y]))) continue;
      m.nf = nf;
    }
    const hp = (m.mhp * Math.max(1, Math.min(1000, +q[4] || 1))) / 1000;
    m.hp = now - m.hurtT < 600 ? Math.min(m.hp, hp) : hp;
    const dd = cheb(m, { x, y });
    if (dd > 3) Object.assign(m, { x, y, fx: x, fy: y, moving: false });
    else if (dd && !isBlk(x, y)) {
      face(m, { x, y });
      move(m, x, y, 280);
    }
  }
  for (const m of MONS) if (m.fora === g.id && !vivos.has(m.nf)) g.mortos.add(m.ni);
  $set_MONS(MONS.filter(m => m.fora !== g.id || vivos.has(m.nf)));
}
function arRecv(q) {
  const d = q.d;
  if (!d || typeof d !== 'object' || !aoAr()) return;
  const g = GRUPOS.get(String(d.g)),
    de = q.from;
  if (!g || g.so || g.limpo) return;
  if (d.k === 'ms') {
    if (cheb(P, g) > 44) return;
    if (manda(g) && !(de < OL.me)) return; // dois mandando ao mesmo tempo: fica o de número menor
    if (g.host && g.host !== de && de > g.host && now - g.ht < SUMIU) return;
    g.host = de;
    g.ht = now;
    acompanha(g, d);
    return;
  }
  if (d.k === 'hit' && manda(g) && Array.isArray(d.h)) {
    for (const [nf, parte, preso] of d.h.slice(0, 40)) {
      const m = MONS.find(z => z.fora === g.id && z.nf === nf);
      if (!m || !(parte > 0)) continue;
      if (preso) m.preso = now + 2000;
      m.hp -= Math.min(1, parte) * m.mhp;
      m.hurtT = now;
      if (m.hp > 0) continue;
      envia({ k: 'kill', g: g.id, n: m.nf, por: de });
      morre(m, de);
    }
    return;
  }
  if (g.host !== de) return;
  if (d.k === 'kill') {
    const m = MONS.find(z => z.fora === g.id && z.nf === d.n);
    if (m) morre(m, d.por);
  } else if (d.k === 'limpo' && g.meu) limpou(g);
  else if (d.k === 'fim' || d.k === 'limpo') {
    if (g.meu) conclui(g);
    else {
      tira(g);
      GRUPOS.delete(g.id);
    }
  }
}
/* golpe de quem acompanha: aparece na hora e vai para quem manda */
let GOLPES = new Map();
{
  const d0 = dmgMon;
  $set_dmgMon(function (m, amount, o = {}) {
    if (!m || !m.fora) return d0(m, amount, o);
    const g = GRUPOS.get(m.fora);
    m.meu = 1;
    if (g) g.meu = 1;
    if (!g || !g.host) return d0(m, amount, o);
    if (m.hp <= 0) return 0;
    const v = Math.max(amount * 0.05, amount - m.def * (o.dot ? 0.3 : 1)),
      [x, y] = ecen(m);
    m.hp = Math.max(1, m.hp - v);
    m.hurtT = now;
    TX.push({
      x: x + rnd(-8, 8),
      y: y - 20 * m.scale,
      t: o.crit ? fmt(v) + '!' : fmt(v),
      c: o.crit ? '#ffe066' : o.col || '#ffffff',
      t0: now,
      big: o.crit,
      small: o.small,
    });
    if (o.ls !== false && STATS.B.ls > 0 && P) P.hp = Math.min(STATS.mhp, P.hp + (v * STATS.B.ls) / 100);
    const k = g.id + '|' + m.nf,
      q = GOLPES.get(k) || [g.id, m.nf, 0, 0];
    q[2] += v / m.mhp;
    if (o.preso) q[3] = 1;
    GOLPES.set(k, q);
    return v;
  });
}
setInterval(() => {
  if (!GOLPES.size) return;
  const G = new Map();
  for (const [g, n, v, p] of GOLPES.values()) {
    if (!G.has(g)) G.set(g, []);
    G.get(g).push([n, Math.round(v * 1e5) / 1e5, p]);
  }
  GOLPES = new Map();
  for (const [g, h] of G) envia({ k: 'hit', g, h: h.slice(0, 40) });
}, 200);
/* passo dos monstros: vão atrás de quem estiver mais perto, e voltam para o lugar deles */
setInterval(() => {
  if (!GRUPOS.size || !aoAr() || ADMF.freeze) return;
  const gente = [...(P.dead || ADMF.invis ? [] : [P]), ...(OL.on ? OL.rp.values() : [])];
  for (const m of MONS) {
    const g = m.fora && GRUPOS.get(m.fora);
    if (!g || g.host || m.hp <= 0 || m.moving || m.preso > now) continue;
    const lento = now < m.slow ? 1.8 : 1;
    if (now - m.lastAnda < m.vel * lento) continue;
    m.lastAnda = now;
    let alvo = null,
      dist = 9;
    for (const e of gente) {
      const d = cheb(m, e);
      if (d < dist && cheb(e, g) <= 24) {
        dist = d;
        alvo = e;
      }
    }
    const dur = m.vel * 0.9 * lento;
    if (!alvo) {
      if (cheb(m, m.home) > 2) stepToward(m, m.home.x, m.home.y, dur * 1.3);
    } else if (dist > (m.M.range || 1) || !vendo(m, alvo)) chegaPerto(m, alvo, dur);
    else face(m, alvo);
  }
}, 100);

/* ---------- o que existe agora ---------- */
const AGORA = [];
function eventos() {
  AGORA.length = 0;
  USADOS.clear();
  ARREDOR.bau = ARREDOR.portal = ARREDOR.cemiterio = null;
  for (const g of GRUPOS.values()) g.vivo = false;
  const noite = ehNoite();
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
    if (q && !jaFiz('clima', id)) {
      const neve = tempo === 'snow',
        g = grupo(
          id,
          q,
          [
            [
              neve
                ? [
                    'golem_gelo',
                    1,
                    { nome: 'Besta de Gelo', forca: 1.7, vida: 12, tam: 1.7, aura: '#9fe4ff', drop: 'neve' },
                  ]
                : [
                    'gargula',
                    1,
                    {
                      nome: 'Ave do Trovão',
                      forca: 1.7,
                      vida: 12,
                      tam: 1.7,
                      aura: '#ffe066',
                      cor: '#ffe066',
                      drop: 'trovao',
                    },
                  ],
            ],
          ],
          { fim: () => marcaFeito('clima', id) },
        );
      AGORA.push({ n: neve ? 'Besta de Gelo' : 'Ave do Trovão', q: g });
    }
  }
  {
    const id = `a${MAP.id}${janela(20)}`,
      q = lugar('campo', janela(20));
    if (q && !jaFiz('campo', id)) {
      const g = grupo(id, q, [
        [
          ['goblin', 3, { nome: 'Saqueador', forca: 1.4 }],
          ['kobold', 2, { nome: 'Saqueador Atirador', forca: 1.4 }],
          ['orc', 2, { nome: 'Saqueador Brutamontes', forca: 1.5 }],
          ['orc_chefe', 1, { nome: 'Líder do Bando', forca: 1.7, vida: 6, tam: 1.2, aura: '#ff6a3a' }],
        ],
      ]);
      if (!GRUPOS.has('x' + id)) ARREDOR.bau = { x: q.x, y: q.y, aberto: g.limpo, id }; // o baú que morde está solto: não há baú para abrir
      AGORA.push({ n: g.limpo ? 'Baú do acampamento' : 'Acampamento', q: g });
    }
  }
  if (noite) {
    const id = `m${MAP.id}${idNoite()}`,
      q = lugar('cemiterio', idNoite());
    if (q && !jaFiz('cem', id)) {
      const g = grupo(
        id,
        q,
        [
          [['esqueleto', 6, { nome: 'Morto Inquieto', forca: 1.4 }]],
          [
            ['zumbi', 4, { forca: 1.5 }],
            ['mumia', 3, { forca: 1.5 }],
          ],
          [
            [
              'esqueleto',
              1,
              {
                nome: 'Fantasma do Velho Herói',
                forca: 1.9,
                vida: 16,
                tam: 1.6,
                aura: '#9fd8ff',
                cor: '#9fd8ff',
                drop: 'heroi',
              },
            ],
          ],
        ],
        { fim: () => marcaFeito('cem', id) },
      );
      ARREDOR.cemiterio = q;
      AGORA.push({ n: 'Cemitério inquieto', q: g });
    }
  }
  if (MAP.caca === undefined) MAP.caca = (MAP.nodes || []).find(n => n.k === 'caca') || null;
  if (MAP.caca) AGORA.push({ n: 'Covil dos Uivos', q: MAP.caca });
  {
    const w = janela(30),
      id = `p${w}`,
      q = minutos() - w * 30 < 6 ? lugar('portal', w) : null;
    if (q && !jaFiz('portal', id)) {
      ARREDOR.portal = q;
      AGORA.push({ n: `Portal instável (${Math.max(1, Math.ceil(w * 30 + 6 - minutos()))} min)`, q });
    }
  }
}

/* cemitério e monstro do clima: terminou, fica marcado para este herói */
function limpou(g) {
  tira(g);
  g.limpo = true;
  log('O acampamento está limpo. Vá até o baú.', 'y');
}
function conclui(g) {
  tira(g);
  GRUPOS.delete(g.id);
  if (g.fim) g.fim();
  saveAcct();
}
let MAPA = null;
/* ---------- passo (duas vezes por segundo) ---------- */
function passo() {
  if (MAP !== MAPA) {
    /* trocou de mapa: os monstros sumiram da tela, mas o que já foi feito continua valendo */
    MAPA = MAP;
    for (const g of GRUPOS.values()) Object.assign(g, { dentro: false, host: 0, espera: 0 });
  }
  if (SCREEN !== 'game' || !aoAr()) {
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
    if (g.host) {
      if (d > 44) tira(g);
      else if (now - g.ht > SUMIU) g.host = 0; // quem mandava saiu: eu assumo de onde parou
      continue;
    }
    if (g.volta) {
      if (now < g.volta) continue;
      g.volta = 0;
      g.mortos.clear();
      povoa(g);
      continue;
    }
    if (!g.dentro) {
      if (d > 24) continue;
      /* tem gente por perto: espera um instante para ver se a luta deles já começou */
      if (!g.espera) g.espera = now + (temGente(g) ? 1200 : 0);
      if (now >= g.espera) povoa(g);
      continue;
    }
    if (d > 44) {
      tira(g);
      continue;
    }
    if (MONS.some(m => m.fora === g.id)) continue;
    if (g.onda + 1 < g.ondas.length) {
      g.onda++;
      g.mortos.clear();
      banner('Mais mortos se levantam', g.onda + 1 === g.ondas.length ? 'E alguém antigo vem junto…' : '');
      sfx('evil');
      povoa(g);
    } else if (!g.meu) {
      /* sumiram sem eu ter batido em nenhum: a vitória não é minha */
      tira(g);
      GRUPOS.delete(g.id);
    } else if (g.fim) {
      if (temGente(g)) envia({ k: 'fim', g: g.id });
      conclui(g);
    } else if (g.id[0] === 'a') {
      if (temGente(g)) envia({ k: 'limpo', g: g.id });
      limpou(g);
    } else g.volta = now + 45000;
  }
  painel(true);
}
setInterval(() => AQUECE.on || passo(), 500); // com a tela de viagem aberta, espera chegar

/* ---------- prêmios ---------- */
function mat(k, n) {
  CH.mats[k] = (CH.mats[k] || 0) + n;
  log(`${MATS[k].n} ×${n}`, 'p');
}
/* o que cada monstro especial solta: quem sorteia é o servidor */
const solta = q =>
    oficio('arr', { q }, d => Object.keys(d.mats).forEach(k => log(`${MATS[k].n} ×${d.mats[k]}`, 'p')), {
      certo: 1,
      auto: 1,
    }),
  DROPS = {
    noite: () => solta('noite'),
    neve: () => solta('neve'),
    trovao: () => solta('trovao'),
    heroi() {
      banner('Descanse, herói', 'O fantasma finalmente encontrou paz');
      solta('heroi');
    },
  };
{
  const antes = killMon;
  $set_killMon(function (m) {
    if (m.fora && !m.certo) {
      const g = GRUPOS.get(m.fora);
      if (g && temGente(g)) envia({ k: 'kill', g: g.id, n: m.nf, por: OL.me });
    }
    const r = antes(m);
    if (MONS.includes(m)) return r;
    caiu(m);
    if (m.fora && DROPS[m.drop]) DROPS[m.drop](m);
    if (RUN && RUN.d.portal) portalMorte(m);
    return r;
  });
}
function abreBau(b) {
  const g = GRUPOS.get(b.id);
  if (!g || !g.limpo || jaFiz('campo', b.id)) return;
  ARREDOR.bau = null;
  /* baú que morde. O prêmio só sai (e o acampamento só fica feito) quando ele cai: antes, quem morria na luta perdia os dois */
  if (g.morde == null) g.morde = Math.random() < 0.08;
  if (g.morde) {
    const h = grupo(
      `x${b.id}`,
      { x: b.x, y: b.y },
      [[['observador', 1, { nome: 'Baú Faminto', forca: 1.8, vida: 8, tam: 1.3, aura: '#e8b93c' }]]],
      { so: 1, fim: () => premioBau(b.id) },
    );
    povoa(h);
    banner('Era uma armadilha!', 'O baú está vivo');
    sfx('evil');
    shake(8);
    return;
  }
  premioBau(b.id);
}
function premioBau(id) {
  if (jaFiz('campo', id)) return;
  marcaFeito('campo', id);
  tpEv('acampamento', { tag: MAP.id });
  GRUPOS.delete(id);
  oficio(
    'acamp',
    {},
    d => {
      log(`Baú: ${fmt(d.ouro)} de ouro e 5 poções de cada.`, 'y');
      for (const k in d.mats) log(`${MATS[k].n} ×${d.mats[k]}`, 'p');
      saveAcct();
    },
    { certo: 1, auto: 1 },
  );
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
    cav: 'portal',
    mapa: mapaProprio('portal', 48, 34, 8, 'portal'),
    mobs: base.mobs,
    monstros: base.monstros,
    chefe: base.chefe,
    maxMonstros: 14,
    evento: { portal: 1 },
    hud: () => [
      RUN.fim ? 'O portal vai fechar' : RUN.bossAlive ? 'Derrote o guardião!' : `${RUN.abates || 0} / 25 monstros`,
      RUN.bossAlive || RUN.fim ? 100 : (RUN.abates || 0) * 4,
    ],
    andares: [{ forca, kills: 1e9 }],
    descricao: 'Vença 25 monstros e o guardião.',
  };
}
GDG.extra.portal = defPortal;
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
    marcaFeito('portal', `p${janela(30)}`);
    banner('Portal vencido!', 'Ele vai fechar em instantes');
    tpEv('portal');
    flash('#c58cff', 0.3);
    sfx('tadaa');
    solta('portal');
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
    if (RUN && (RUN.d.portal || RUN.d.caca)) return;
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

/* ---------- trocas: os visuais que só saem dos arredores ---------- */
const TROCAS = [
  ['r_noite', { presa_sombria: 10, po_lunar: 40 }],
  ['aura_nevasca', { coracao_gelo: 10, po_lunar: 20 }],
  ['asa_trovoada', { pena_trovao: 14, presa_sombria: 5 }],
];
function openTrocas() {
  const M = cosmOf(CH);
  openWin(
    'Trocar materiais',
    `<p>Os materiais da noite e do tempo ruim viram visuais que não estão à venda em lugar nenhum. Eles não mudam a força do herói.</p>${TROCAS.map(
      ([id, need], i) => {
        const C = cosItem(id),
          tem = M.owned.includes(id),
          ok = Object.entries(need).every(([k, n]) => (CH.mats[k] || 0) >= n);
        return `<div class="row"><div><b>${C.n}</b><small>${Object.entries(need)
          .map(([k, n]) => `${MATS[k].n} ${CH.mats[k] || 0}/${n}`)
          .join(
            ' · ',
          )}</small></div><button class="${tem ? 'sbtn' : 'gbtn'}" data-tr="${i}" ${tem || ok ? '' : 'disabled'}>${tem ? (M.on[C.t] === id ? 'Tirar' : 'Usar') : 'Trocar'}</button></div>`;
      },
    ).join('')}`,
    {
      after: b =>
        b.querySelectorAll('[data-tr]').forEach(
          x =>
            (x.onclick = () => {
              const [id, need] = TROCAS[+x.dataset.tr];
              if (!M.owned.includes(id)) {
                if (!Object.entries(need).every(([k, n]) => (CH.mats[k] || 0) >= n)) return;
                for (const [k, n] of Object.entries(need)) CH.mats[k] -= n;
                M.owned.push(id);
                sfx('tadaa');
              }
              equipCos(id);
              openTrocas();
            }),
        ),
    },
  );
}

/* ---------- painel: o que está acontecendo e o botão de ir ---------- */
Object.assign(LAY.P, { arrH: { n: 'Arredores', m: 'esc' } });
const ICONE = [
  [/^Noite/, 'moon', '#b9a6ff'],
  [/Gelo/, 'snowflake-2', '#9fe4ff'],
  [/Trovão/, 'lightning-arc', '#ffe066'],
  [/Acampamento|Baú/, 'campfire', '#ffb35a'],
  [/Cemitério/, 'ghost', '#9fd8ff'],
  [/Covil/, 'wolf-howl', '#8affc0'],
  [/Portal/, 'magic-portal', '#e08aff'],
];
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
    if (window.innerWidth < 900) el.dataset.f = '1'; // em tela pequena começa fechado
    $('hud').appendChild(el);
    el.addEventListener('click', clique);
  }
  el.hidden = !on || (!AGORA.length && !LAY.on);
  if (el.hidden) return;
  const linhas = AGORA.map((e, i) => {
    const d = cheb(P, e.q),
      perto = d <= 3,
      [, ico, cor] = ICONE.find(k => k[0].test(e.n)) || [0, 'sparkles', '#f2d488'],
      acao =
        perto && e.q === ARREDOR.portal
          ? 'Entrar'
          : perto && e.q === MAP.caca
            ? 'Descer'
            : ARREDOR.bau && ARREDOR.bau.aberto && e.q.id === ARREDOR.bau.id && d <= 3
              ? 'Abrir'
              : d > 6
                ? 'Ir'
                : '';
    return `<div class="arr-l" style="--c:${cor}"><i>${ic(ico)}</i><span><b>${esc(e.n)}</b><small>${d > 6 ? seta(e.q) + ' ' + d + ' passos' : 'você está aqui'}</small></span>${acao ? `<button class="${acao === 'Ir' ? 'sbtn' : 'gbtn'}" data-a="${i}">${acao}</button>` : ''}</div>`;
  }).join('');
  const aberto = !el.dataset.f,
    html = `<button class="arr-t" data-dobra aria-expanded="${aberto}"><b>Arredores</b><em>${AGORA.length}</em><u>${aberto ? '▾' : '▸'}</u></button>${aberto ? linhas + '<button class="sbtn arr-m" data-troca>Trocar materiais</button>' : ''}`;
  if (html !== ultimo) el.innerHTML = ultimo = html;
}
function clique(ev) {
  const el = $('arrH');
  if (ev.target.closest('[data-dobra]')) {
    el.dataset.f = el.dataset.f ? '' : '1';
    painel(true);
    return;
  }
  if (ev.target.closest('[data-troca]')) return openTrocas();
  const b = ev.target.closest('[data-a]');
  if (!b || !aoAr() || P.dead) return;
  const e = AGORA[+b.dataset.a];
  if (!e) return;
  if (b.textContent === 'Entrar') return entraPortal();
  if (b.textContent === 'Descer') return useNode(e.q);
  if (b.textContent === 'Abrir') return abreBau(ARREDOR.bau);
  const q = e.q;
  P.tgt = null;
  P.path = findPath(P.x, P.y, (x, y) => Math.max(Math.abs(x - q.x), Math.abs(y - q.y)) <= 2, 48000);
  if (!P.path) log('Não achei caminho até lá.', 'w');
}

ARREDOR.recebe = arRecv;
