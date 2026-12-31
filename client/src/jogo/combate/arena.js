import '../mundo/entradas.js'; // ordem de carga
import { esc, $, fmt, cheb, pick, T, MAXLVL, clamp, pl, pls } from '../../core/util.js';
import { STATS, calcStats, $set_STATS } from '../../regras/atributos.js';
import { genItem } from '../../regras/itens.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { SLOTS, RARITIES } from '../../dados/itens.js';
import { FLOORS } from '../../dados/pisos.js';
import {
  now,
  MONS,
  ALLY,
  P,
  MAP,
  TX,
  CORPSES,
  $set_MONS,
  $set_ALLY,
  $set_CITIZ,
  $set_NPCE,
  $set_ZONES,
  $set_CORPSES,
  $set_MAP,
  A,
  $set_RUN,
  RUN,
  $set_P,
} from '../../core/estado.js';
import { sfx, audioScene } from '../../motor/audio.js';
import { buildLook, defaultLook } from '../../motor/personagem/aparencia.js';
import { tex, telaChao } from '../../motor/desenho/chao.js';
import { proj, burst, ecen, ring, emberFloor, shake, decal, rnd, FX } from '../../motor/efeitos/particulas.js';
import { buildCityMap } from '../mundo/cidades.js';
import { face, ent } from '../mundo/mapas.js';
import { enterCity, makePlayer } from '../mundo/viagem.js';
import { stepToward, findFree } from './monstros.js';
import { escudoSegura, dmgMon, hurtPlayer, rollDmg } from './dano.js';
import { pvpGolpe } from './habilidades.js';
import { spawnPet } from '../pets/aliados.js';
import { COSM } from '../heroi/cosmeticos.js';
import { $set_area } from '../../motor/desenho/quadro.js';
import { SCREEN, uiCloseAll, openWin, log, banner, EYEC, SWATCH, HAIRC } from '../../interface/base.js';
import { uiMapChanged } from '../../interface/hud/hud.js';
import { rodaIgual } from '../../interface/janelas/roda.js';
import { OL, olSend, pvpLiga, pvpBind, pvpPanel, pvpModo } from '../../rede/online.js';
/* =====================================================================
   ARENA — 1×1, 3×3 e 5×5 contra heróis controlados pelo computador.
   (PvP de verdade, entre jogadores, precisa de um servidor.)
   Cada herói tem classe, visual, cosméticos e um golpe especial.
   Nos modos de time você ganha aliados controlados pelo computador.
   ===================================================================== */
const AR_W = 26,
  AR_H = 18;
const AR_NAMES = [
  'Kael',
  'Lyra',
  'Doran',
  'Mira',
  'Thorne',
  'Sella',
  'Bram',
  'Ysolde',
  'Garrick',
  'Nyx',
  'Orin',
  'Talia',
  'Varek',
  'Elow',
  'Fenna',
  'Ragnar',
  'Isolde',
  'Corvin',
  'Zara',
  'Holt',
  'Aurel',
  'Brisa',
  'Caio',
  'Dalva',
];
const AR_CLS = {
  guerreiro: { range: 1, aspd: 1000, spd: 300, hp: 1.15, hit: 0.05, sp: 'whirl', col: '#ff9a5a' },
  mago: { range: 5, aspd: 1300, spd: 340, hp: 0.85, hit: 0.05, sp: 'fireball', col: '#ff7a2f', shot: 'fireball' },
  arqueira: { range: 6, aspd: 1100, spd: 320, hp: 0.9, hit: 0.045, sp: 'volley', col: '#ffe08a', shot: 'arrow' },
  guardiao: { range: 1, aspd: 1200, spd: 330, hp: 1.5, hit: 0.035, sp: 'shield', col: '#ffd166' },
  sacerdotisa: { range: 4, aspd: 1300, spd: 330, hp: 0.9, hit: 0.03, sp: 'heal', col: '#9dffb0', shot: 'orb' },
  necromante: { range: 5, aspd: 1300, spd: 340, hp: 0.9, hit: 0.045, sp: 'drain', col: '#b05cff', shot: 'shadow' },
  monge: { range: 1, aspd: 850, spd: 280, hp: 1.1, hit: 0.045, sp: 'whirl', col: '#ffb347' },
  invocador: { range: 5, aspd: 1250, spd: 340, hp: 0.95, hit: 0.043, sp: 'drain', col: '#7fffd4', shot: 'orb' },
};
let ARN = null;
function arenaRec() {
  CH.arena = CH.arena || { pts: 0, w: 0, l: 0 };
  return CH.arena;
}
function arenaRank(p) {
  return p >= 600 ? 'Lenda' : p >= 350 ? 'Campeão' : p >= 180 ? 'Gladiador' : p >= 80 ? 'Desafiante' : 'Novato';
}
let arTab = 'bots';
function arCfg() {
  const c = CH.set.arcfg || (CH.set.arcfg = { n: 1, lvl: CH.lvl, r: 3, ref: 0, dif: 'normal', foes: [], allies: [] });
  c.foes = c.foes || [];
  c.allies = c.allies || [];
  return c;
}
function openArena() {
  const R = arenaRec(),
    c = arCfg(),
    cls = Object.keys(AR_CLS);
  const pickRow = (L, i, lbl) => {
    const q = L[i] || { cls: 'rand' };
    return `<div class="arbot"><span>${lbl}</span><select data-bc="${L === c.foes ? 'f' : 'a'}:${i}"><option value="rand">Aleatória</option>${cls.map(k => `<option value="${k}" ${q.cls === k ? 'selected' : ''}>${CLASSES[k].nome}</option>`).join('')}</select>${q.cls && q.cls !== 'rand' ? `<select data-bs="${L === c.foes ? 'f' : 'a'}:${i}">${CLASSES[q.cls].specs.map(s => `<option value="${s.id}" ${q.spec === s.id ? 'selected' : ''}>${s.n}</option>`).join('')}</select>` : ''}</div>`;
  };
  const bots = `<div class="arcfg"><div class="row"><div><b>Formato</b></div><div class="chips">${[1, 3, 5].map(n => `<button data-an="${n}" aria-pressed="${c.n === n}">${n}×${n}</button>`).join('')}</div></div>
    <div class="row"><div><b>Nível dos bots</b><small>Você é nível ${fmt(CH.lvl)}</small></div><div class="fpick"><button class="sbtn fm" data-al="-10">−10</button><button class="sbtn fm" data-al="-1">−</button><input id="arLv" type="number" min="1" max="${MAXLVL}" value="${c.lvl}"><button class="sbtn fm" data-al="1">+</button><button class="sbtn fm" data-al="10">+10</button><button class="sbtn" data-al="me">Meu nível</button></div></div>
    ${pvpModo(c.eq !== false)}${c.eq !== false ? '' : `<div class="row"><div><b>Equipamento dos bots</b></div><div class="chips">${RARITIES.map((R, i) => `<button data-ar2="${i}" aria-pressed="${c.r === i}" style="color:${R.c}">${R.n}</button>`).join('')}</div></div>`}
    <div class="row"><div><b>Dificuldade</b><small>Rapidez e força dos golpes</small></div><div class="chips">${Object.entries(
      AR_DIF,
    )
      .map(([k, d]) => `<button data-ad="${k}" aria-pressed="${c.dif === k}">${d.n}</button>`)
      .join('')}</div></div>
    <h4>Inimigos</h4>${Array.from({ length: c.n }, (_, i) => pickRow(c.foes, i, 'Bot ' + (i + 1))).join('')}
    ${c.n > 1 ? `<h4>Seus aliados</h4>${Array.from({ length: c.n - 1 }, (_, i) => pickRow(c.allies, i, 'Aliado ' + (i + 1))).join('')}` : ''}
    <p class="mut">Treino: não dá ouro nem pontos de ranking.</p><div class="acts"><button class="gbtn big" id="arGo">Começar treino</button></div></div>`;
  const pvp =
    typeof pvpPanel === 'function'
      ? pvpPanel()
      : '<p class="mut">O PvP online funciona quando o jogo está no servidor.</p>';
  openWin(
    'Arena de Aldor',
    `<div class="tabs"><button data-at2="pvp" aria-pressed="${arTab === 'pvp'}">⚔ PvP online</button><button data-at2="bots" aria-pressed="${arTab === 'bots'}">🤖 Treino contra bots</button></div>
    <p class="mut">Ranking: <b class="gold">${fmt(R.pts)}</b> ${pls(fmt(R.pts), 'ponto', 'pontos')} · ${arenaRank(R.pts)} · ${pl(R.w, 'vitória', 'vitórias')}, ${pl(R.l, 'derrota', 'derrotas')}.</p>${arTab === 'pvp' ? pvp : bots}`,
    {
      wide: 1,
      after: b => {
        b.querySelectorAll('[data-at2]').forEach(
          x =>
            (x.onclick = () => {
              arTab = x.dataset.at2;
              openArena();
            }),
        );
        if (arTab === 'pvp') {
          if (typeof pvpBind === 'function') pvpBind(b);
          return;
        }
        const save = () => {
          saveAcct();
          openArena();
        };
        b.querySelectorAll('[data-an]').forEach(
          x =>
            (x.onclick = () => {
              c.n = +x.dataset.an;
              save();
            }),
        );
        b.querySelectorAll('[data-al]').forEach(
          x =>
            (x.onclick = () => {
              c.lvl = x.dataset.al === 'me' ? CH.lvl : clamp(c.lvl + +x.dataset.al, 1, MAXLVL);
              save();
            }),
        );
        b.querySelector('#arLv').onchange = e => {
          c.lvl = clamp(Math.floor(+e.target.value || 1), 1, MAXLVL);
          save();
        };
        b.querySelector('#arLv').onkeydown = e => e.stopPropagation();
        b.querySelectorAll('[data-eq]').forEach(
          x =>
            (x.onclick = () => {
              c.eq = x.dataset.eq === '1';
              save();
            }),
        );
        b.querySelectorAll('[data-ar2]').forEach(
          x =>
            (x.onclick = () => {
              c.r = +x.dataset.ar2;
              save();
            }),
        );
        b.querySelectorAll('[data-ad]').forEach(
          x =>
            (x.onclick = () => {
              c.dif = x.dataset.ad;
              save();
            }),
        );
        b.querySelectorAll('[data-bc]').forEach(
          x =>
            (x.onchange = () => {
              const [g, i] = x.dataset.bc.split(':'),
                L = g === 'f' ? c.foes : c.allies;
              L[+i] = x.value === 'rand' ? { cls: 'rand' } : { cls: x.value, spec: CLASSES[x.value].specs[0].id };
              save();
            }),
        );
        b.querySelectorAll('[data-bs]').forEach(
          x =>
            (x.onchange = () => {
              const [g, i] = x.dataset.bs.split(':'),
                L = g === 'f' ? c.foes : c.allies;
              L[+i].spec = x.value;
              save();
            }),
        );
        b.querySelector('#arGo').onclick = () => startArena(c.n, { ...c, pvp: false });
      },
    },
  );
}
function arenaGold(n) {
  return Math.round((40 + CH.lvl * 12) * n);
}
function arenaGround() {
  const W = AR_W * T,
    H = AR_H * T,
    [c, g] = telaChao(W, H);
  let s = 77;
  const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const pis = (n, a = 1) => {
    const f = FLOORS[n];
    g.globalAlpha = a;
    for (let y = 0; y < H; y += 256)
      for (let x = 0; x < W; x += 256) tex(g, A.floors, (f.i % 8) * 256, (f.i >> 3) * 256, 256, 256, x, y);
    g.globalAlpha = 1;
  };
  pis('laje_escura');
  const cx = W / 2,
    cy = H / 2 + 8,
    rx = W / 2 - 2.2 * T,
    ry = H / 2 - 2 * T,
    oval = (k, d = 0) => {
      g.beginPath();
      g.ellipse(cx, cy + d, rx * k, ry * k, 0, 0, 7);
    };
  g.save();
  oval(1);
  g.clip();
  pis('areia');
  for (let i = 0; i < 46; i++) {
    const a = R() * 6.28,
      q = Math.sqrt(R()),
      x = cx + Math.cos(a) * rx * q,
      y = cy + Math.sin(a) * ry * q,
      r = 26 + R() * 70,
      gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, R() < 0.5 ? 'rgba(120,76,36,.20)' : 'rgba(255,232,180,.16)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.strokeStyle = 'rgba(245,232,200,.55)';
  g.lineWidth = 4;
  oval(0.35);
  g.stroke();
  g.beginPath();
  g.moveTo(cx, cy - ry);
  g.lineTo(cx, cy + ry);
  g.stroke();
  for (let i = 0; i < 26; i++) {
    const a = R() * 6.28,
      q = 0.5 + R() * 0.45;
    g.strokeStyle = 'rgba(96,60,30,.35)';
    g.lineWidth = 1.5;
    const x = cx + Math.cos(a) * rx * q,
      y = cy + Math.sin(a) * ry * q;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 8 + R() * 14, y + R() * 8 - 4);
    g.stroke();
  }
  g.strokeStyle = 'rgba(30,16,6,.35)';
  g.lineWidth = 26;
  oval(1, 6);
  g.stroke();
  g.restore();
  // mureta de blocos de pedra em volta da areia
  const nb = 92;
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * 6.2832,
      b = ((i + 0.9) / nb) * 6.2832,
      k = (128 + R() * 46) | 0,
      P1 = (q, e, d) => [cx + Math.cos(q) * (rx + e), cy + Math.sin(q) * (ry + e) + d],
      poly = (e0, e1, d, cor) => {
        g.fillStyle = cor;
        g.beginPath();
        g.moveTo(...P1(a, e0, d));
        g.lineTo(...P1(b, e0, d));
        g.lineTo(...P1(b, e1, d));
        g.lineTo(...P1(a, e1, d));
        g.fill();
      };
    poly(-2, 17, 5, 'rgba(0,0,0,.5)');
    poly(0, 15, 0, `rgb(${(k * 0.62) | 0},${(k * 0.56) | 0},${(k * 0.5) | 0})`);
    poly(1.5, 13, -3, `rgb(${k},${(k * 0.93) | 0},${(k * 0.8) | 0})`);
    poly(9, 12, -3, 'rgba(255,248,225,.22)');
  }
  // arquibancada no fundo
  for (let r = 0; r < 3; r++) {
    g.fillStyle = ['#4a4252', '#564c5e', '#625868'][r];
    g.fillRect(0, r * 14, W, 14);
    for (let x = 6; x < W; x += 12) {
      g.fillStyle = ['#c0392b', '#2f6fd6', '#c9a227', '#3f7a3a', '#e8e2d0'][((x / 12 + r) % 5) | 0];
      g.beginPath();
      g.arc(x + (r % 2) * 6, r * 14 + 5, 3.4, 0, 7);
      g.fill();
    }
  }
  return c;
}
function inArena(x, y) {
  const cx = AR_W / 2 - 0.5,
    cy = AR_H / 2 - 0.25,
    rx = AR_W / 2 - 2.4,
    ry = AR_H / 2 - 2.2;
  return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
}
function randLook(cls) {
  const L = defaultLook(cls),
    bt = CLASSES[cls].bt,
    hs = A.meta.hair[bt];
  return {
    ...L,
    hair: pick(hs),
    hairC: pick(HAIRC),
    tone: pick(A.meta.tones),
    chestC: pick(SWATCH),
    legsC: pick(SWATCH),
    accC: pick(SWATCH),
    eyes: pick(A.meta.eyesStyles || ['normal']),
    eyeC: pick(EYEC),
    brows: Math.random() < 0.5,
    scar: Math.random() < 0.3 ? pick((A.meta.marks || []).filter(m => m.startsWith('cicatriz'))) || '' : '',
    tattoo: Math.random() < 0.25 ? pick((A.meta.marks || []).filter(m => !m.startsWith('cicatriz'))) || '' : '',
    tatC: pick(['#2a4a9a', '#8b2323', '#1d1a1a']),
  };
}
function randCos() {
  const o = {};
  for (const t of ['asas', 'aura', 'chapeu']) if (Math.random() < 0.3) o[t] = pick(COSM.filter(c => c.t === t)).id;
  return o;
}
function makeHero(team, cls, x, y, base, spec, cfg) {
  const C = AR_CLS[cls],
    name = pick(AR_NAMES.filter(n => !ARN.used.has(n))) || 'Herói';
  ARN.used.add(name);
  const look = randLook(cls),
    mhp = Math.round(base * C.hp),
    cos = randCos();
  if (cos.chapeu) look.cosHat = true;
  const e = ent({
    kind: team === 'e' ? 'm' : 'a',
    ah: 1,
    team,
    cls,
    M: { n: name + ' · ' + CLASSES[cls].nome, spd: C.spd, range: C.range, aspd: C.aspd },
    x,
    y,
    lvl: CH.lvl,
    hp: mhp,
    mhp,
    atk: 0,
    def: 0,
    xp: 0,
    gold: 0,
    spr: { type: 'lpc', img: buildLook(cls, look) },
    scale: 1,
    dots: [],
    slow: 0,
    lastStep: 0,
    lastAtk: now + rnd(300, 900),
    spT: now + rnd(3000, 6000),
    dir: team === 'e' ? 2 : 3,
    end: Infinity,
    cos,
    shield: 0,
    home: { x, y },
  });
  if (cfg && !cfg.pvp) {
    const S = botStats(cls, spec || CLASSES[cls].specs[0].id, cfg.lvl || CH.lvl, cfg.eq !== false, cfg.r ?? 3),
      D = AR_DIF[cfg.dif || 'normal'];
    e.bs = S;
    e.mhp = e.hp = Math.round(S.mhp * AR_VIDA);
    e.def = S.def;
    e.lvl = cfg.lvl;
    e.dif = D;
    e.spec = spec;
    const sp = CLASSES[cls].specs.find(q => q.id === spec);
    e.M.n = e.M.n.split(' · ')[0] + ' · ' + (sp ? sp.n : CLASSES[cls].nome);
    e.M.aspd = C.aspd * D.spd;
  }
  return e;
}
/* atributos de um bot montado na tela da arena: nível, set (raridade e refino) e especialização */
const AR_DIF = {
  facil: { n: 'Fácil', spd: 1.35, dmg: 0.75, sp: 1.4 },
  normal: { n: 'Normal', spd: 1, dmg: 1, sp: 1 },
  dificil: { n: 'Difícil', spd: 0.8, dmg: 1.15, sp: 0.7 },
};
function botStats(cls, spec, lvl, igual = true, r = 3) {
  const eq = {};
  if (!igual) for (const s of SLOTS) eq[s.id] = genItem(lvl, cls, { slot: s.id, r: Math.min(5, r) });
  const fake = {
      _pvp: igual ? 1 : 2,
      cls,
      spec,
      lvl,
      eq,
      wheel: {},
      pets: { owned: {}, active: null },
      buffs: [],
      set: {},
    },
    keepS = STATS,
    keepP = P;
  $set_P(null);
  if (!igual) rodaIgual(fake);
  const S = calcStats(fake);
  $set_STATS(keepS);
  $set_P(keepP);
  return S;
}
/* estimativa do dano por segundo do jogador, para equilibrar a vida dos inimigos */
function playerDps() {
  let s = 0;
  for (let i = 0; i < 20; i++) s += rollDmg(1).v;
  return (s / 20) * (1000 / Math.max(400, STATS.aspd || 1000)) * 1.6;
}
function startArena(n, cfg) {
  cfg = cfg || arCfg();
  uiCloseAll();
  if (RUN) {
    $set_RUN(null);
    CH.idle = null;
  }
  const bl = [];
  for (let y = 0; y < AR_H; y++) {
    let r = '';
    for (let x = 0; x < AR_W; x++) r += inArena(x, y) ? '0' : '1';
    bl.push(r);
  }
  const objs = [],
    flames = [],
    lights = [];
  for (const [x, y] of [
    [3, 3],
    [AR_W - 4, 3],
    [3, AR_H - 3],
    [AR_W - 4, AR_H - 3],
    [AR_W / 2 - 6, 2],
    [AR_W / 2 + 5, 2],
  ]) {
    const r = A.city.rects.brazier;
    objs.push({ s: 'brazier', x: x * T + 16 - r[2] / 2, y: (y + 1) * T - r[3], by: (y + 1) * T });
    flames.push({ x: x * T + 16, y: (y + 1) * T - r[3] + 8, s: 0.8 });
    lights.push({ x: x * T + 16, y: y * T, r: 200, c: [255, 160, 80], f: 1 });
  }
  for (const [x, nm] of [
    [6, 'bannerR'],
    [10, 'bannerG'],
    [15, 'bannerP'],
    [19, 'bannerR'],
  ]) {
    const r = A.city.rects[nm];
    if (r) objs.push({ s: nm, x: x * T + 16 - r[2] / 2, y: 2 * T - r[3] + 6, by: 2 * T });
  }
  const def = {
    id: 'arena',
    nome: `Arena · ${n}×${n}`,
    sub: 'Derrote todos os heróis do outro time',
    icone: 'crossed-swords',
    W: AR_W,
    H: AR_H,
    piso: [],
    bloqueio: bl,
    objs,
    luzes: lights,
    chamas: flames,
    coleta: [],
    inicio: [5, AR_H >> 1],
    passeio: [[5, 5, 20, 12]],
    cidadaos: 0,
    clima: 'limpo',
    musica: 'm66_arena',
    amb: [30, 26, 40],
  };
  const M = buildCityMap(def);
  M.auto.fill(0);
  M.ground = arenaGround();
  M.arena = 1;
  M.inside = null;
  const backCity = MAP && MAP.kind === 'city' && !MAP.inside && !MAP.arena ? CH.city : CH.city;
  $set_MAP(M);
  $set_MONS([]);
  $set_ALLY([]);
  $set_CORPSES([]);
  $set_ZONES([]);
  FX.tele = [];
  $set_NPCE([]);
  $set_CITIZ([]);
  ARN = { n, t0: now, over: 0, used: new Set([CH.name]), city: backCity, start: now + 3000, cfg, bot: !cfg.pvp };
  const igual = cfg.eq !== false;
  pvpLiga(igual);
  makePlayer([5, AR_H >> 1]);
  P.dir = 3;
  P.hp = STATS.mhp;
  P.mp = STATS.mmp;
  spawnPet();
  const base = Math.max(STATS.mhp * 1.1, playerDps() * 13),
    clsList = Object.keys(AR_CLS),
    rows = [AR_H >> 1, (AR_H >> 1) - 2, (AR_H >> 1) + 2, (AR_H >> 1) - 4, (AR_H >> 1) + 4];
  const pickB = (L, i) => {
    const q = L && L[i];
    if (q && q.cls && q.cls !== 'rand') return q;
    const c = pick(clsList);
    return { cls: c, spec: pick(CLASSES[c].specs).id };
  };
  if (!cfg.pvp) {
    for (let i = 0; i < n; i++) {
      const f = findFree(AR_W - 6, rows[i]);
      if (f) {
        const q = pickB(cfg.foes, i);
        MONS.push(makeHero('e', q.cls, f[0], f[1], base, q.spec, cfg));
      }
    }
    for (let i = 1; i < n; i++) {
      const f = findFree(5, rows[i]);
      if (f) {
        const q = pickB(cfg.allies, i - 1);
        ALLY.push(makeHero('a', q.cls, f[0], f[1], base, q.spec, cfg));
      }
    }
  }
  $set_area('');
  uiMapChanged();
  audioScene();
  banner(`Arena ${n}×${n}`, 'A luta começa em 3 segundos!');
  sfx('boss', 0.5);
}
/* herói controlado pelo computador: não usa as 10 habilidades nem poções, então o golpe (AR_FORCA) e a vida (AR_VIDA) valem mais */
const AR_FORCA = 3.2,
  AR_VIDA = 1.6,
  pvpDampB = () => 0.6; // robôs: cura e escudo um pouco menores que os do jogador
function arHit(src, tgt, pct, col) {
  if (!tgt || (tgt.hp <= 0 && tgt !== P)) return;
  /* tiro que ainda voava quando a pessoa saiu da arena: o alvo ficou para trás, e o jogo tropeçava */
  if (!MAP || !MAP.arena || (tgt !== P && !MONS.includes(tgt) && !ALLY.includes(tgt))) return;
  if (src.bs) {
    const C = AR_CLS[src.cls],
      k = pct / C.hit,
      atk =
        src.bs.atk * k * src.dif.dmg * AR_FORCA * (Math.random() * 100 < src.bs.crit ? 1 + src.bs.critDmg / 100 : 1);
    if (tgt === P) {
      if (!P.dead) hurtPlayer(src, pvpGolpe(atk, src.bs.atk, STATS.def, src.lvl, CH.lvl));
      return;
    }
    let v = pvpGolpe(atk * (0.85 + Math.random() * 0.3), src.bs.atk, tgt.def, src.lvl, tgt.lvl);
    if (tgt.kind === 'm') {
      dmgMon(tgt, v, { col: col || '#ffffff', ls: false, bot: 1 });
      return;
    }
    v -= escudoSegura(tgt, v, 1);
    tgt.hp -= v;
    tgt.hurtT = now;
    const [x, y] = ecen(tgt);
    TX.push({ x: x + rnd(-6, 6), y: y - 26, t: '-' + fmt(v), c: '#ffb0b0', t0: now, small: 1 });
    if (tgt.hp <= 0) arDown(tgt);
    return;
  }
  if (tgt === P) {
    if (P.dead) return;
    hurtPlayer(src, STATS.mhp * pct + STATS.def * 0.85);
    return;
  }
  let v = tgt.mhp * pct * (0.85 + Math.random() * 0.3);
  if (Math.random() < 0.12) v *= 1.6;
  if (tgt.kind === 'm') {
    dmgMon(tgt, v, { col: col || '#ffffff', ls: false });
    return;
  }
  v -= escudoSegura(tgt, v, 1);
  tgt.hp -= v;
  tgt.hurtT = now;
  const [x, y] = ecen(tgt);
  TX.push({ x: x + rnd(-6, 6), y: y - 26, t: '-' + fmt(v), c: '#ffb0b0', t0: now, small: 1 });
  if (tgt.hp <= 0) arDown(tgt);
}
function arDown(e) {
  if (e.kind === 'a') {
    $set_ALLY(ALLY.filter(a => a !== e));
    CORPSES.push({ ...e, deadT: now, moving: false });
    log(`${e.M.n.split(' · ')[0]} (aliado) caiu!`, 'r');
  } else {
    $set_MONS(MONS.filter(m => m !== e));
    CORPSES.push({ ...e, deadT: now, moving: false });
    if (P.tgt === e) P.tgt = null;
    log(`${e.M.n.split(' · ')[0]} foi derrotado!`, 'g');
    sfx('die', 0.6);
  }
  const [x, y] = ecen(e);
  burst(x, y, { n: 24, col: ['#ffffff', AR_CLS[e.cls].col], spd: 150, life: 700, size: 7 });
}
function arFoes(e) {
  return e.team === 'e' ? [...(P && !P.dead ? [P] : []), ...ALLY.filter(a => a.ah)] : MONS.filter(m => m.ah);
}
function arFriends(e) {
  return e.team === 'e' ? MONS.filter(m => m.ah) : [...ALLY.filter(a => a.ah), ...(P && !P.dead ? [P] : [])];
}
function updArena() {
  if (!MAP || !MAP.arena || !ARN || ARN.over || ARN.pvp) return;
  const bots = [...MONS.filter(m => m.ah), ...ALLY.filter(a => a.ah)];
  for (const b of bots) {
    if (b.moving && now - b.mt >= b.dur) b.moving = false;
    if (now < ARN.start || b.hp <= 0) continue;
    const foes = arFoes(b);
    if (!foes.length) continue;
    const t = foes.slice().sort((p, q) => cheb(b, p) - cheb(b, q))[0],
      d = cheb(b, t),
      C = AR_CLS[b.cls],
      slow = now < b.slow ? 1.8 : 1;
    if (!b.moving && !(b.preso > now) && now - b.lastStep >= C.spd * slow) {
      b.lastStep = now;
      const dur = C.spd * 0.9 * slow;
      if (d > C.range) stepToward(b, t.x, t.y, dur);
      else if (C.range > 1 && d <= 1 && Math.random() < 0.6) stepToward(b, t.x, t.y, dur, true);
      if (d <= C.range) face(b, t);
    }
    if (d <= C.range && now - b.lastAtk >= C.aspd * (b.dif ? b.dif.spd : 1)) {
      b.lastAtk = now;
      b.atkT = now;
      face(b, t);
      if (C.range > 1) {
        const [x, y] = ecen(b);
        proj(x, y, t, { style: C.shot, col: C.col, spd: 360, size: 7, onHit: () => arHit(b, t, C.hit, C.col) });
      } else
        setTimeout(() => {
          if (b.hp > 0) arHit(b, t, C.hit, C.col);
        }, 160);
    }
    if (now >= b.spT) {
      b.spT = now + rnd(5500, 8000) * (b.dif ? b.dif.sp : 1);
      arSpecial(b, t, foes);
    }
  }
  const foesAlive = MONS.some(m => m.ah),
    teamAlive = (P && !P.dead) || ALLY.some(a => a.ah);
  if (!foesAlive) arenaEnd(true);
  else if (!teamAlive) arenaEnd(false);
}
function arSpecial(b, t, foes) {
  const C = AR_CLS[b.cls],
    [bx, by] = ecen(b);
  b.atkT = now;
  const nm = b.M.n.split(' · ')[0];
  if (C.sp === 'whirl') {
    ring(bx, by + 14, { r: 60, col: C.col, life: 400, w: 6 });
    burst(bx, by, { n: 20, col: [C.col, '#fff'], spd: 160, life: 400, size: 6 });
    for (const f of foes) if (cheb(b, f) <= 1) arHit(b, f, 0.09, C.col);
  } else if (C.sp === 'fireball')
    proj(bx, by, t, {
      style: 'fireball',
      col: '#ff7a2f',
      spd: 300,
      size: 12,
      onHit: () => {
        const [x, y] = ecen(t);
        burst(x, y, { n: 26, col: ['#ff7a2f', '#ffd166', '#fff1a8'], spd: 170, life: 600, size: 8 });
        decal(x, y + 8, { r: 30 });
        shake(3);
        emberFloor(x, y + 10, 6, 30);
        arHit(b, t, 0.13, '#ff7a2f');
      },
    });
  else if (C.sp === 'volley')
    for (let i = 0; i < 3; i++)
      setTimeout(() => {
        if (b.hp > 0 && (t === P ? !P.dead : t.hp > 0)) {
          const [x, y] = ecen(b);
          proj(x, y, t, {
            style: 'arrow',
            col: '#ffe08a',
            spd: 460,
            size: 6,
            onHit: () => arHit(b, t, 0.05, '#ffe08a'),
          });
        }
      }, i * 140);
  else if (C.sp === 'shield') {
    b.shield = b.mhp * 0.12 * pvpDampB();
    ring(bx, by + 10, { r: 30, col: '#ffd166', life: 600, w: 5 });
    TX.push({ x: bx, y: by - 40, t: 'Escudo!', c: '#ffd166', t0: now, small: 1 });
  } else if (C.sp === 'heal') {
    const fr =
      arFriends(b)
        .filter(f => f !== P)
        .sort((p, q) => p.hp / p.mhp - q.hp / q.mhp)[0] || b;
    fr.hp = Math.min(fr.mhp, fr.hp + fr.mhp * 0.12 * pvpDampB());
    const [x, y] = ecen(fr);
    burst(x, y, { n: 18, col: ['#9dffb0', '#ffffff'], spd: 60, life: 800, size: 6, up: 60 });
    TX.push({ x, y: y - 36, t: '+' + fmt(fr.mhp * 0.12 * pvpDampB()), c: '#7dff9a', t0: now, small: 1 });
  } else if (C.sp === 'drain')
    proj(bx, by, t, {
      style: 'shadow',
      col: '#b05cff',
      spd: 300,
      size: 10,
      onHit: () => {
        arHit(b, t, 0.1, '#b05cff');
        b.hp = Math.min(b.mhp, b.hp + b.mhp * 0.06 * pvpDampB());
      },
    });
  if (b.team === 'e' && Math.random() < 0.3)
    TX.push({ x: bx, y: by - 52, t: nm + '!', c: '#ffb0b0', t0: now, small: 1 });
}
function arenaEnd(win) {
  if (ARN.over) return;
  ARN.over = 1;
  const R = arenaRec(),
    n = ARN.n,
    bot = ARN.bot,
    g = win && !bot ? arenaGold(n) : 0,
    pts = bot ? 0 : win ? 10 * n : -5 * n,
    secs = Math.round((now - ARN.start) / 1000);
  if (!bot) {
    R.pts = Math.max(0, R.pts + pts);
    if (win) {
      R.w++;
      CH.gold += g;
    } else R.l++;
  }
  sfx(win ? 'tadaa' : 'evil', win ? 1 : 0.6);
  saveAcct();
  const luta = ARN;
  setTimeout(() => {
    if (ARN !== luta || !MAP || !MAP.arena) return; // já saiu da arena: o resultado abria no meio da cidade
    openWin(
      win ? 'Vitória!' : 'Derrota',
      `<p class="say">${win ? '“A arena inteira grita o seu nome!”' : '“Não foi desta vez. Treine nos fantoches e volte mais forte!”'}</p>
      <div class="ar-res"><span>Modo <b>${n}×${n}</b></span><span>Tempo <b>${secs}s</b></span>${bot ? '<span>Treino contra bots · sem recompensa</span>' : `<span>Pontos <b class="${win ? 'up' : 'down'}">${pts > 0 ? '+' : ''}${pts}</b> (${fmt(R.pts)} · ${arenaRank(R.pts)})</span>${win ? `<span>Ouro <b class="gold">+${fmt(g)}</b></span>` : ''}`}</div>
      <div class="acts"><button class="gbtn" id="arAgain">Lutar de novo</button><button class="sbtn" id="arOut">Voltar para a cidade</button></div>`,
      {
        after: b => {
          b.querySelector('#arAgain').onclick = () => startArena(n, ARN && ARN.cfg);
          b.querySelector('#arOut').onclick = () => leaveArena();
        },
      },
    );
  }, 1400);
}
function leaveArena() {
  if (!MAP || !MAP.arena) return;
  if (typeof OL !== 'undefined' && OL.pvp) {
    olSend({ t: 'pdead' });
    OL.pvp = null;
  }
  CH._eqLvl = 0;
  CH._pvp = 0;
  calcStats(CH);
  uiCloseAll();
  P.dead = false;
  P.deadT = 0;
  const c = ARN ? ARN.city : CH.city;
  ARN = null;
  enterCity(null, c);
  P.hp = STATS.mhp;
  P.mp = STATS.mmp;
}
/* painel do placar */
function arenaHud() {
  const box = $('arenaH');
  if (!box) return;
  const on = MAP && MAP.arena && ARN && SCREEN === 'game';
  if (box.hidden === !!on) box.hidden = !on;
  if (!on) return;
  const bar = (n, k, c) =>
    `<div class="arb"><span>${esc(n)}</span><i><b style="width:${Math.max(0, Math.min(100, k * 100))}%;background:${c}"></b></i></div>`;
  const mine = [
    bar(CH.name, P.dead ? 0 : P.hp / STATS.mhp, '#5bd06a'),
    ...ALLY.filter(a => a.ah).map(a => bar(a.M.n.split(' · ')[0], a.hp / a.mhp, '#5bc0eb')),
  ];
  const theirs = MONS.filter(m => m.ah || m.pvp).map(m => bar(m.M.n.split(' · ')[0], m.hp / m.mhp, '#e5484d'));
  const fal = ARN.w0 ? ARN.w0 - performance.now() : ARN.start - now,
    cd = fal > 0 ? `<div class="arc">${Math.ceil(fal / 1000)}</div>` : '';
  /* só troca o que mudou: refazer o botão toda hora fazia o clique em "Sair da arena" falhar */
  const top = `<div class="art"><div>${mine.join('')}</div><b class="vs">VS</b><div>${theirs.join('') || '<span class="mut">—</span>'}</div></div>${cd}`;
  let t = box.querySelector('.arTop'),
    q = box.querySelector('#arQuit');
  if (!t || !q) {
    box.innerHTML = '<div class="arTop"></div><button id="arQuit"></button>';
    t = box.querySelector('.arTop');
    q = box.querySelector('#arQuit');
    q.onclick = () => {
      if (!ARN) return;
      if (ARN.over || ARN.pvp) leaveArena();
      else arenaEnd(false);
    };
  }
  if (box._top !== top) {
    box._top = top;
    t.innerHTML = top;
  }
  const lbl = ARN.over ? 'Sair da arena' : 'Desistir';
  if (q.textContent !== lbl) q.textContent = lbl;
}

export {
  arDown,
  ARN,
  AR_CLS,
  updArena,
  randCos,
  randLook,
  AR_NAMES,
  openArena,
  arenaHud,
  leaveArena,
  arenaRec,
  AR_W,
  AR_H,
  startArena,
};
export function $set_ARN(v) {
  return (ARN = v);
}
export function $set_arTab(v) {
  return (arTab = v);
}
