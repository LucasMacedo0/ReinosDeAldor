/* =====================================================================
   MOTOR DO SIMULADOR DE PvP (v110)
   Carrega os arquivos DE VERDADE do jogo (js/core, js/data, js/game e
   js/net/online.js) em dois mundos separados, um para cada jogador, e faz
   um falar com o outro como se fosse pelo servidor (com atraso de rede).
   O golpe, a defesa, a poção, a mana, o escudo, a zona, a criatura e o pet
   são o próprio código do jogo. Só o desenho e o som não existem aqui.
   Quem joga é o macro do jogo; no estilo "gente" há também demora para
   reagir, esquiva, saída de zonas e recuo de quem luta de longe.
   ===================================================================== */
import fs from 'fs';
import { comoScripts } from '../classico.mjs';
import vm from 'vm';
import path from 'path';

const AQUI = path.dirname(new URL(import.meta.url).pathname);
export const JS = process.env.JS || (process.env.JS = comoScripts());
const ATRASO = JSON.parse(fs.readFileSync(path.join(AQUI, 'pvp_atrasos.json'), 'utf8'));
const le = f => fs.readFileSync(path.join(JS, f), 'utf8');

const ARQUIVOS = [
  'core/util.js',
  'core/stats.js',
  'core/items.js',
  'data/classes.js',
  'data/specskills.js',
  'data/classes2.js',
  'data/pvpbal.js',
  'data/items.js',
  'engine/state.js',
  'game/maps.js',
  'game/monsters.js',
  'game/combat.js',
  'game/skills.js',
  'game/player.js',
  'game/macro.js',
  'game/allies.js',
  'game/petgear.js',
  'game/arena.js',
  'net/online.js',
  'game/esquiva.js',
  'game/petlado.js',
  'game/mestre.js',
];

/* funções de desenho, som e tela: não fazem nada */
const MUDAS = `eSigil eColumn boom eFlames part eShock ePuffs eSquares burst ring beam shake flash eFlare decal
  eFly eSpikes emberFloor sfx log banner uiDead uiCloseAll openWin alertWin track gainXp giveGem dropItem storyEvent
  audioScene uiMapChanged drawSprite drawDecals render killFx houseTick mineTick updGather openDungeons openTravel
  leaveRun useNode openNpc raioFx doorAt enterHouse olShowNada poe saveAcct entrada vitoriaFx qkDots checkVersion aqueceEsp onIce`;

export class Relogio {
  constructor() {
    this.t = 1000;
    this.fila = [];
    this.batidas = [];
  }
  em(ms, f) {
    this.fila.push({ t: this.t + Math.max(0, ms || 0), f });
  }
  zera() {
    this.fila.length = 0;
  }
  roda() {
    for (let i = 0; i < this.fila.length; i++) {
      const q = this.fila[i];
      if (q.t <= this.t) {
        this.fila[i] = this.fila[this.fila.length - 1];
        this.fila.pop();
        i--;
        q.f();
      }
    }
    for (const b of this.batidas)
      if (this.t >= b.n) {
        b.n = this.t + b.ms;
        b.f();
      }
  }
}

/* um jogador com o próprio mundo */
export function criaLado(R, enviar) {
  const nada = () => {};
  const ja = v => ({
    then(f) {
      if (f) f(v);
      return this;
    },
    catch() {
      return this;
    },
  });
  const ctx = {
    performance: { now: () => R.t },
    setTimeout: (f, ms) => {
      R.em(ms, f);
      return 0;
    },
    clearTimeout: nada,
    setInterval: (f, ms) => {
      R.batidas.push({ f, ms, n: R.t + ms });
      return 0;
    },
    clearInterval: nada,
    requestAnimationFrame: nada,
    addEventListener: nada,
    matchMedia: () => ({ matches: false }),
    localStorage: { getItem: () => null, setItem: nada },
    document: {
      getElementById: id => (id === 'cv' ? { addEventListener: nada, style: {} } : null),
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: nada,
      createElement: () => ({ style: {}, getContext: () => null }),
      hasFocus: () => true,
    },
    location: { protocol: 'http:', host: 'x' },
    cv: { addEventListener: nada, getBoundingClientRect: () => ({}) },
    ADMF: { god: 0, nocd: 0, infmp: 0, ts: 1, dmg: 1, drop: 1, xp: 1, spd: 1, invis: 0, freeze: 0, vatq: 0, vhab: 0 },
    RELOGIO: { agora: () => Date.now(), acerta: nada },
    SCREEN: 'game',
    ACCT: null,
    CE: { on: false },
    PT: null,
    TUTS: {},
    FX: { tele: [], fantasma: null },
    ACTIONS: [],
    CLOUD: {},
    HEAD: { orbe: () => 0 },
    SPG: {},
    PAL3: {},
    GL: {},
    SOC: {},
    ensureSprites: () => ja(),
    spr: () => ({ img: {}, m: {} }),
    buildLook: () => ({}),
    defaultLook: () => ({}),
    effLook: () => ({}),
    chLook: () => '',
    armaInfo: () => [0, 0, 0, 0],
    inBat: () => false,
    isAdm: () => false,
    tintSheet: () => ({}),
    gearOn: () => false,
    voltaLe: () => 0,
    ondeRun: () => '',
    inspAvisa: nada,
    keyLabel: () => '',
    keyOf: () => '',
    dummyHit: nada,
    evMul: () => 1,
    openWheel: nada,
    ic: () => '',
    enviar: o => enviar(o),
    ATRASO,
  };
  ctx.window = ctx;
  for (const n of MUDAS.split(/\s+/)) if (n) ctx[n] = nada;
  /* tudo vira uma função só: assim o Node otimiza o código e a luta roda bem mais rápido que num contexto separado */
  const partes = [
    `
    let CH = null;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const ecen = e => { const [x, y] = pos(e); return [x + 16, y + 16 - 14 * (e.scale || 1)] };
    const efeet = e => { const [x, y] = pos(e); return [x + 16, y + 28] };
    /* o golpe acerta depois do mesmo tempo que a magia leva no jogo (medido no navegador) */
    const demora = (id, s, t) => {
      const d = s && t && t.x != null ? Math.max(Math.abs(s.x - t.x), Math.abs(s.y - t.y)) : 1, a = ATRASO[id + '@1'], b = ATRASO[id + '@5'];
      if (a == null && b == null) return 250;
      const x = a == null ? b : a, y = b == null ? a : b;
      return Math.max(0, x + (y - x) * Math.min(1.6, (d - 1) / 4));
    };
    const magia = id => (s, t, c, hit) => { if (hit) setTimeout(hit, demora(id + (c && c.tick ? 't' : c && c.fim ? 'f' : ''), s, t)) };
    const cacheM = {}, SKFX = new Proxy({}, { get: (_, k) => cacheM[k] || (cacheM[k] = magia(String(k))) });
    const FXP = new Proxy({}, { get: () => () => { } });
    const BAS3 = new Proxy({}, { get: (_, k) => cacheM['b_' + String(k)] || (cacheM['b_' + String(k)] = magia('b_' + String(k))) });
    const fxOf = s => SKFX[s.id];
    const shot = (s, t, o, f) => { const [a, b] = ecen(s), [x, y] = ecen(t); setTimeout(() => f && f(...ecen(t)), Math.max(90, Math.hypot(x - a, y - b) / (o.spd || .42)) + (o.delay || 0)) };
    const proj = (x, y, t, o) => setTimeout(() => o.onHit && o.onHit(), 300);
    const zoomChefe79 = 0;
  `,
  ];
  for (const f of ARQUIVOS) partes.push(le(f));
  partes.push(le('ui/wheel.js').match(/function rodaIgual\(ch\) \{[\s\S]*?\n\}/)[0]);
  partes.push(`
    TX = { push() { }, length: 0 };
    olSend = o => { enviar(o); return true };
    olHello = () => { };
    olShow = () => { };
    playerDie0;
    /* a ficha não muda no meio da luta: guarda a conta do equipamento e da roda */
    { const f = pvpEquip, C = new WeakMap(); pvpEquip = ch => { let v = C.get(ch); if (!v) C.set(ch, v = f(ch)); return v } }
    { const f = pvpRoda, C = new WeakMap(); pvpRoda = (s, w, L, r) => { let v = C.get(w); if (!v || v.k !== s + L + r) C.set(w, v = { k: s + L + r, B: f(s, w, L, r) }); return v.B } }
    let maior = 0, umSo = 0, tomou = 0, golpes = 0, estilo = null, fugaT = 0, maisGolpe = 0;
    { const h0 = hurtPvp; hurtPvp = (e, h) => {
        const a = P.hp, s0 = P.shield || 0; h0(e, h);
        const v = Math.max(0, a - P.hp); golpes++;
        maisGolpe = Math.max(maisGolpe, h);
        const f = v / STATS.mhp; tomou += f; if (f > maior) maior = f; if (a > STATS.mhp * .95 && P.hp <= 0) umSo = 1;
      } }
    /* jeito de gente: demora para reagir, esquiva, sai da zona, recua */
    const mt0 = macroTick;
    macroTick = () => {
      if (!estilo) return mt0();
      const g = MACRO.t; if (now < estilo.livre) return; mt0();
      if (MACRO.t !== g && P.atkT === now) estilo.livre = now + 90 + Math.random() * estilo.reage;
    };
    function jeito() {
      if (!estilo || !OL.pvp || P.dead) return; const o = OL.pvp.opp, longe = STATS.C.range > 1, perto = cheb(P, o) <= 1;
      if (now > fugaT) held.length = 0;
      if (estilo.zona && now > estilo.zona.t) { const z = estilo.zona; estilo.zona = null; if (Math.hypot((P.x - z.x), (P.y - z.y)) <= z.r + .3) { sai(z.x, z.y); fugaT = now + 160 * (z.r + 1) } }
      else if (longe && perto && CLASSES[o.cls].range === 1 && Math.random() < estilo.recua) { sai(o.x, o.y); fugaT = now + 480 }
      if (estilo.perigo > now - 500 && (P.esqCd || 0) < now && Math.random() < estilo.esquiva) { const h = held.slice(); esquiva(); held.length = 0; held.push(...h) }
    }
    function sai(x, y) { held.length = 0; const dx = P.x - x, dy = P.y - y, C = [['a', -1, 0], ['d', 1, 0], ['w', 0, -1], ['s', 0, 1]].filter(q => !blocked(P.x + q[1], P.y + q[2], P)).sort((a, b) => (b[1] * dx + b[2] * dy) - (a[1] * dx + a[2] * dy) + (Math.random() - .5) * .4); if (C[0]) held.push(C[0][0]) }
    function recebe(d) {
      if (estilo && d.act) { const s = SKBY[d.act]; if (s) { if (!['buff', 'heal', 'hot', 'shield', 'summon'].includes(s.k)) estilo.perigo = now; if (s.k === 'zone' && !s.self && !s.caca && d.ts && d.ts[0] && Math.random() < estilo.zonas) estilo.zona = { x: d.ts[0][0], y: d.ts[0][1], r: s.rad, t: now + 350 + Math.random() * 500 } } }
      pvpRemote(d);
    }
    const MAPA = (() => { const blk = new Uint8Array(AR_W * AR_H); for (let y = 0; y < AR_H; y++) for (let x = 0; x < AR_W; x++) blk[y * AR_W + x] = inArena(x, y) ? 0 : 1; return { W: AR_W, H: AR_H, blk, kind: 'city', arena: 1, spawns: [], nodes: [] } })();
    function entra(ch, x, y) {
      CH = ch; MAP = MAPA; MONS = []; ALLY = []; PET = null; ZONES = []; NPCE = []; CORPSES = []; now = performance.now(); held.length = 0; for (const k in PHAB) delete PHAB[k];
      OL.pvp = null; ARN = null; P = null; CH._pvp = 0; CH._eqLvl = 0; calcStats(CH);
      P = ent({ kind: 'p', x, y, spr: {}, anim: 'slash', hp: 1, mp: 1, cds: {}, shield: 0, tb: [], lastAtk: 0, path: null, tgt: null, follow: false, dead: false, esqCd: 0 });
      lastRegen = now; maior = umSo = tomou = golpes = maisGolpe = 0; fugaT = 0; spawnPet();
    }
    function comeca(m, e) {
      pvpStart(m); P.tgt = OL.pvp.opp; P.follow = true; MACRO.on = true; MACRO.t = 0;
      estilo = e ? { livre: 0, reage: 80 + Math.random() * 380, esquiva: Math.random() * .3, zonas: .2 + Math.random() * .7, recua: Math.random() * .35, zona: null, perigo: -1e9 } : null;
    }
    function passa(ms) {
      now = performance.now(); dt = ms; VT = now;
      if (now - lastStat > 1000) { lastStat = now; calcStats(CH) }
      jeito(); macroTick(); updMonsters(); updPlayer(); updAllies(); updZones();
    }
    var VT = 1000;
    return {
      entra, comeca, passa, recebe, snap: eq => pvpSnap(eq),
      vida: () => P.hp / STATS.mhp, morto: () => P.dead, fim: () => { OL.pvp = null; ARN = null; CH._pvp = 0; CH._eqLvl = 0 },
      conta: () => ({ maior, umSo, tomou, golpes, maisGolpe }),
      genItem, rodaIgual, wheelFor, wheelPoints, CLASSES, SETS, PETS, AFFIXES, GEMS, SPEC_SKILLS, PVP_BAL, PVP_FIRME, PVP_PAR, PVP_ESP,
      evoItem, calc: (ch, pvp) => { const p = P; P = null; ch._pvp = pvp; ch._eqLvl = 0; const S = calcStats(ch); ch._pvp = 0; P = p; return S },
      poder: ch => { const p = P; P = null; const v = power(ch); P = p; return v }, pvpNv, le: s => eval(s),
    };
  `);
  /* os módulos trocam variáveis de outro arquivo por $set_nome(v); aqui tudo é um escopo só */
  const fonte = partes.join('\n;');
  const nomesTroca = new Set([...fonte.matchAll(/\$set_(\w+)/g)].map(q => q[1]));
  const trocas = [...nomesTroca].map(n => `function $set_${n}(v) { return (${n} = v); }`).join('');
  const nomes = Object.keys(ctx),
    api = vm.compileFunction(trocas + fonte, nomes, { filename: 'jogo' })(...nomes.map(k => ctx[k]));
  return { api };
}

/* o campo de luta: dois lados, um relógio e a rede entre eles */
export class Campo {
  constructor(passo = 50) {
    this.R = new Relogio();
    this.passo = passo;
    this.vivo = 0;
    this.rede = 45;
    this.lados = [0, 1].map(i => criaLado(this.R, o => this.envia(i, o)));
    this.api = this.lados.map(q => q.api);
  }
  envia(i, o) {
    if (!this.vivo) return;
    if (o.t === 'pdead') {
      this.morte = this.morte || { i, t: this.R.t };
      return;
    }
    if (o.t !== 'pa') return;
    const d = o.d,
      j = 1 - i;
    this.golpe && 'hit' in d && this.golpe(i, d.hit, this.R.t);
    this.R.em(this.rede, () => this.vivo && this.api[j].recebe(d));
  }
  /* A e B = fichas de personagem (iguais às que o jogo salva). Devolve quem ganhou e o que aconteceu */
  luta(A, B, eq, gente, max = 240e3) {
    const [a, b] = this.api,
      R = this.R;
    R.zera();
    this.vivo = 0;
    this.morte = null;
    a.entra(A, 8, 9);
    b.entra(B, 16, 9);
    const sa = a.snap(eq),
      sb = b.snap(eq);
    this.vivo = 1;
    a.comeca({ id: 'x', eq, duel: 1, side: 0, opp: { ...sb, id: 2 }, at: [16, 9] }, gente);
    b.comeca({ id: 'x', eq, duel: 1, side: 1, opp: { ...sa, id: 1 }, at: [8, 9] }, gente);
    const t0 = (this.t0 = R.t + 3000),
      fim = t0 + max;
    while (R.t < fim && !this.morte) {
      R.t += this.passo;
      R.roda();
      if (Math.random() < 0.5) {
        a.passa(this.passo);
        b.passa(this.passo);
      } else {
        b.passa(this.passo);
        a.passa(this.passo);
      }
    }
    const t = (R.t - t0) / 1000,
      va = a.vida(),
      vb = b.vida(),
      ca = a.conta(),
      cb = b.conta();
    this.vivo = 0;
    const w = this.morte ? (this.morte.i === 0 ? 0 : 1) : va > vb ? 1 : 0;
    a.fim();
    b.fim();
    return { w, t, emp: !this.morte, va, vb, ca, cb, sa, sb };
  }
}
