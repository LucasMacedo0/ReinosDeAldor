import '../eventos/invasao.js'; // ordem de carga
import { fmt, pick, cheb, ri, D4, T, clamp, today } from '../../core/util.js';
import { RELOGIO, sorteio } from '../../core/relogio.js';
import { saveAcct, CH } from '../../servicos/conta.js';
import {
  now,
  TX,
  P,
  CITIZ,
  $set_CITIZ,
  MAP,
  NPCE,
  vh,
  camY,
  vw,
  camX,
  $set_NPCE,
  $set_P,
  $set_MONS,
  MONS,
} from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { ensureSprites, spr } from '../../motor/carregador.js';
import { tintSheet } from '../../motor/personagem/aparencia.js';
import { rnd, part, efeet } from '../../motor/efeitos/particulas.js';
import { eFly } from '../../motor/efeitos/pecas.js';
import { npcSprite, getCity } from './cidades.js';
import { daEpoca, FALA_TAV, FALAS, FALA_POVO, FALA_VOLTA, FALA_VAI } from '../../dados/falas.js';
import { codigoMapa, face, ent, isBlk, move, blocked, pos, findPath } from './mapas.js';
import { $set_enterCity, enterCity } from './viagem.js';
import { stepToward, chegaPerto, findFree } from '../combate/monstros.js';
import { giveGem } from '../heroi/saque.js';
import { $set_updCitizens } from '../pets/aliados.js';
import { walkToDoor, cityDoors } from './interiores.js';
import { gameHour } from './clima.js';
import { $set_drawWalkTrail, drawWalkTrail, label } from '../../motor/desenho/quadro.js';
import { walkToNpc } from '../../motor/controles.js';
import { log } from '../../interface/base.js';
import { setNpcList, MINIX } from '../../interface/hud/hud.js';
import { CE } from '../../adm/editores/cidade.js';
import { PT } from '../../rede/partidas.js';
import { liaNova, FALA_LIA } from './dona-lia.js';
import { BALOES, balaoEst } from '../../interface/janelas/estilo.js';
/* =====================================================================
   VIDA NA CIDADE — NPCs com rotina, gente andando, gatos e cachorros.
   v48: tudo isto sai do relógio do servidor. Dado o horário, só existe um
   lugar possível para cada NPC, então todos os jogadores veem a mesma cena
   e ninguém consegue mudar a cidade dos outros pelo navegador.
   Às 19h os lojistas andam até a taverna, entram pela porta e ficam lá
   dentro (e atendem lá). Às 6h eles voltam para a loja.
   ===================================================================== */
const ROTINA = ['tobias', 'safira', 'marta', 'brasa', 'lira', 'elandra', 'tome', 'durga', 'kaia', 'bardo', 'gorim'];
const VIDA = { noite: null, t: 0, tav: null, quer: '', fs: 0 };
const NOITE_I = 19,
  NOITE_F = 6,
  NPC_PASSO = 300; // 300 ms por quadro andado; 1 h do jogo = 60 s
const ehNoite = () => {
  const h = gameHour();
  return h >= NOITE_I || h < NOITE_F;
};
function npcCasa(n) {
  if (n.cx == null) {
    n.cx = n.x;
    n.cy = n.y;
    n.cd = n.dir || 0;
    n.papel = n.role;
  }
  return n;
}
/* a porta da taverna: a casa mais perto do Mestre Hiro */
function portaTaverna() {
  if (!MAP || MAP.kind !== 'city' || MAP.inside) return null;
  if (VIDA.tav && VIDA.tav.m === MAP) return VIDA.tav.d;
  const h = NPCE.find(n => n.id === 'hiro' || n.fn === 'culinaria');
  let d = cityDoors(MAP).find(q => q.o.s === 'x:casa_taverna') || null; // a cidade tem casa de taverna: é ela
  if (h && !d)
    d =
      cityDoors(MAP)
        .filter(q => cheb(q, h) < 26 && !/castelo|capela/.test(q.o.s))
        .sort((a, b) => cheb(a, h) - cheb(b, h))[0] || null;
  VIDA.tav = { m: MAP, d };
  return d;
}
/* caminho de casa até a taverna: calculado uma vez, sem depender de quem está na frente */
/* v186: o caminho é o mesmo em toda visita. Refazer todos a cada chegada era parte da espera da viagem */
const ROTAS_NPC = new Map();
function npcRota(n) {
  if (n.rota) return n.rota;
  const d = portaTaverna(),
    ch = d && `${MAP.id}|${n.id}|${n.cx},${n.cy}|${d.x},${d.y}|${codigoMapa(MAP)}`;
  if (ch && ROTAS_NPC.has(ch)) return (n.rota = ROTAS_NPC.get(ch));
  const e0 = MONS,
    e1 = NPCE,
    p0 = P;
  let r = null;
  try {
    $set_MONS([]);
    $set_NPCE([]);
    $set_P(null);
    r = d && findPath(n.cx, n.cy, (x, y) => x === d.x && y === d.y, 48000, n);
  } finally {
    $set_MONS(e0);
    $set_NPCE(e1);
    $set_P(p0);
  }
  n.rota = [{ x: n.cx, y: n.cy }, ...(r || [])];
  if (ch) ROTAS_NPC.set(ch, n.rota);
  return n.rota;
}
/* onde o NPC está nesta hora: índice no caminho, ou 'dentro' */
function rotinaOnde(n, h) {
  const at = ROTINA.indexOf(n.id) * 0.055,
    ida = (((h - NOITE_I - at) % 24) + 24) % 24,
    dur = 24 - NOITE_I + NOITE_F;
  if (ida < dur) {
    const L = npcRota(n),
      k = Math.floor((ida * 60000) / NPC_PASSO);
    return k < L.length ? L[k] : null;
  }
  const L = npcRota(n),
    k = Math.floor(((ida - dur) * 60000) / NPC_PASSO);
  return k < L.length ? L[L.length - 1 - k] : { ...L[0], casa: 1 };
}
function rotinaVolta() {
  for (const n of NPCE)
    if (n.cx != null) {
      n.x = n.fx = n.cx;
      n.y = n.fy = n.cy;
      n.dir = n.cd;
      n.moving = false;
      n.cam = null;
      n.dentro = false;
      n.role = n.papel;
    }
  VIDA.noite = false;
} // para o editor do ADM salvar os lugares de verdade
const npcRotina = n => ROTINA.includes(n.id);
function rotinaEntra() {
  VIDA.noite = null;
  VIDA.tav = null;
  updRotina(1);
}
/* ---------- ronda (v100): anda N quadros para um lado e volta, pelo relógio do servidor ---------- */
const RONDA_MS = 480,
  RONDA_ESP = 4500;
function rondaOnde(n, t) {
  if (!n.rd) {
    const [dx, dy] = [
        [0, 1],
        [0, -1],
        [-1, 0],
        [1, 0],
      ][n.ronda.v] || [1, 0],
      m = clamp(n.ronda.q | 0, 1, 20);
    let k = 0;
    while (k < m && !isBlk(n.cx + dx * (k + 1), n.cy + dy * (k + 1))) k++;
    n.rd = { dx, dy, k };
  }
  const { dx, dy, k } = n.rd,
    anda = k * RONDA_MS,
    u = (t + sorteio('ronda', n.id) * 60000) % (2 * (anda + RONDA_ESP)),
    p =
      u < RONDA_ESP
        ? 0
        : u < RONDA_ESP + anda
          ? Math.floor((u - RONDA_ESP) / RONDA_MS) + 1
          : u < 2 * RONDA_ESP + anda
            ? k
            : k - 1 - Math.floor((u - 2 * RONDA_ESP - anda) / RONDA_MS);
  return [n.cx + dx * p, n.cy + dy * p, p];
}
function updRonda() {
  if (!MAP || MAP.kind !== 'city' || MAP.arena || MAP.inside || PT) return;
  const ed = typeof CE !== 'undefined' && CE.on;
  for (const n of NPCE) {
    if (!n.ronda || npcRotina(n)) continue;
    if (n.moving && now - n.mt >= n.dur) n.moving = false;
    if (ed) {
      if (n.cx != null) {
        n.x = n.fx = n.cx;
        n.y = n.fy = n.cy;
        n.dir = n.cd;
        n.moving = false;
        n.cx = null;
        n.rd = null;
      }
      continue;
    } // no editor fica no lugar de verdade
    npcCasa(n);
    if (n.moving) continue;
    const [x, y, p] = rondaOnde(n, RELOGIO.agora()),
      d = Math.max(Math.abs(x - n.x), Math.abs(y - n.y));
    if (!d) {
      if (!p) n.dir = n.cd;
      continue;
    }
    if (d <= 2) move(n, x, y, RONDA_MS * d);
    else {
      n.x = n.fx = x;
      n.y = n.fy = y;
    }
  }
}
function updRotina(ja) {
  updRonda();
  if (!MAP || MAP.kind !== 'city' || MAP.arena || PT || !P) return;
  if (typeof CE !== 'undefined' && CE.on) {
    if (VIDA.noite !== false) rotinaVolta();
    return;
  }
  if (MAP.inside) {
    if (MAP.inside.tavern) tavernaGente();
    return;
  }
  if (!ja && now - VIDA.t < 100) return;
  VIDA.t = now;
  const h = gameHour(),
    nt = h >= NOITE_I || h < NOITE_F,
    d = portaTaverna();
  if (d)
    for (const n of NPCE) {
      if (!npcRotina(n)) continue;
      npcCasa(n);
      if (n.moving && now - n.mt >= n.dur) n.moving = false;
      if (!n.rota && !ja && VIDA.rt === now) continue;
      if (!n.rota) VIDA.rt = now;
      const q = rotinaOnde(n, h);
      n.role = nt ? 'na taverna · atende lá' : n.papel;
      if (!q) {
        n.dentro = true;
        n.cam = null;
        n.x = n.fx = d.x;
        n.y = n.fy = d.y;
        n.moving = false;
        continue;
      }
      n.dentro = false;
      n.cam = q.casa ? null : 1;
      if (n.x === q.x && n.y === q.y) {
        if (q.casa && !n.moving) n.dir = n.cd;
        continue;
      }
      if (n.moving) continue;
      if (!ja && cheb(n, q) <= 2) move(n, q.x, q.y, NPC_PASSO * Math.max(1, cheb(n, q)));
      else {
        n.x = n.fx = q.x;
        n.y = n.fy = q.y;
      }
    }
  if (VIDA.noite !== nt) {
    if (VIDA.noite !== null && d && NPCE.some(npcRotina))
      log(
        nt
          ? `Anoiteceu: os lojistas estão indo para a ${nomeTaverna(d)}. Eles atendem lá dentro.`
          : 'Amanheceu: os lojistas estão voltando para as lojas.',
        'b',
      );
    VIDA.noite = nt;
  }
  falasDaRua(nt);
}
/* de vez em quando alguém fala sozinho: quem e o quê também saem do relógio */
function falasDaRua(nt) {
  const s = Math.floor(RELOGIO.agora() / 7000);
  if (s === VIDA.fs) return;
  VIDA.fs = s;
  for (const n of NPCE) {
    if (n.dentro || n.guarda || cheb(n, P) > 15) continue;
    if (n.id === 'lia') {
      if (!n.jaChamou && cheb(n, P) <= 7) {
        n.jaChamou = 1;
        bolhaNpc(n, `Psiu! ${CH.name}! Vem cá, tenho novidade!`);
        continue;
      }
    }
    const F = FALAS[n.id],
      r = sorteio('fala', MAP.id, n.id, s);
    if (r > 0.14) continue;
    const L = daEpoca(
      n.cam ? (nt ? FALA_VAI : FALA_VOLTA) : n.id === 'lia' ? FALA_LIA : F && (nt && F.noite ? F.noite : F.dia),
    );
    if (L && L.length) bolhaNpc(n, L[Math.floor((r / 0.14) * L.length * 0.999)]);
  }
  const C = CITIZ.filter(c => !c.bicho && !c.animal && c.roam && cheb(c, P) <= 13);
  if (C.length && sorteio('povo', MAP.id, s) < 0.22)
    bolhaNpc(C[Math.floor(sorteio('quem', s) * C.length)], FALA_POVO[Math.floor(sorteio('oq', s) * FALA_POVO.length)]);
}
/* ---------- dentro da taverna ---------- */
const TAV_LUGAR = [
  [2, 4],
  [10, 9],
  [5, 4],
  [5, 7],
  [9, 6],
  [13, 4],
  [2, 8],
  [12, 8],
  [2, 6],
  [5, 9],
  [13, 9],
];
function tavernaGente() {
  if (now - (MAP._tg || -9999) < 700) return;
  MAP._tg = now;
  const C = MAP.inside.gente || (MAP.inside.gente = (getCity(MAP.inside.city).npcs || []).filter(npcRotina)),
    h = gameHour();
  let mudou = false;
  C.forEach(d => {
    const i = ROTINA.indexOf(d.id),
      at = i * 0.055 + (d.tl || 0.3),
      la = (((h - NOITE_I - at) % 24) + 24) % 24 < 11 - at,
      e = NPCE.find(n => n.id === d.id);
    if (la && !e) {
      const p = TAV_LUGAR[i % TAV_LUGAR.length],
        l = isBlk(p[0], p[1]) ? findFree(p[0], p[1]) || p : p;
      NPCE.push(
        ent({ kind: 'n', ...d, x: l[0], y: l[1], dir: [0, 2, 3][i % 3], spr: npcSprite(d), n: d.n, role: d.r }),
      );
      mudou = true;
    }
    if (!la && e) {
      $set_NPCE(NPCE.filter(n => n !== e));
      mudou = true;
    }
  });
  if (mudou) setNpcList();
  const s = Math.floor(RELOGIO.agora() / 6000);
  if (s !== VIDA.fs) {
    VIDA.fs = s;
    const L = NPCE.filter(n => npcRotina(n));
    if (L.length && sorteio('tq', s) < 0.75) {
      const n = L[Math.floor(sorteio('tn', s) * L.length)],
        F = FALAS[n.id],
        T0 = [...FALA_TAV, ...(daEpoca(F && F.noite) || []), ...(daEpoca(F && F.noite) || [])];
      bolhaNpc(n, T0[Math.floor(sorteio('tf', s) * T0.length)]);
    }
  }
  if (VIDA.quer) {
    const n = NPCE.find(q => q.id === VIDA.quer);
    VIDA.quer = '';
    if (n) walkToNpc(n);
  }
}
/* clicou num NPC que está lá dentro: o herói vai até a taverna, entra e fala com ele */
function vaiTaverna(n) {
  const d = portaTaverna();
  if (!d) return;
  VIDA.quer = n.id;
  log(`${n.n} está na taverna. Indo até lá.`, 'b');
  walkToDoor(d);
}
/* balão de fala curto */
function bolhaNpc(n, t) {
  n.fala_ = { t, t0: now };
}
/* taverna e banco no minimapa e no mapa grande */
const portaBanco = () => {
  if (!MAP || MAP.kind !== 'city' || MAP.inside) return null;
  if (VIDA.bco && VIDA.bco.m === MAP) return VIDA.bco.d;
  const d = cityDoors(MAP).find(q => q.o.s === 'x:casa_banco') || null;
  VIDA.bco = { m: MAP, d };
  return d;
};
MINIX.push((dot, g, grande) => {
  for (const [d, letra, cor, nome] of [
    [portaTaverna(), 'T', '#ffb35a', 'Taverna'],
    [portaBanco(), 'B', '#8fd3ff', 'Banco'],
  ]) {
    if (!d) continue;
    const r = dot(d.x, d.y, cor, 5, 0);
    if (!r) continue;
    g.fillStyle = '#1a1206';
    g.font = '900 8px "Nunito Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(letra, r[0], r[1] + 0.5);
    g.textBaseline = 'alphabetic';
    if (grande) {
      g.font = '700 12px Cinzel, serif';
      g.lineWidth = 3;
      g.strokeStyle = '#000';
      g.strokeText(nome, r[0], r[1] - 9);
      g.fillStyle = cor;
      g.fillText(nome, r[0], r[1] - 9);
    }
  }
});
const nomeTaverna = d =>
  (d.o.s === 'x:casa_taverna' &&
    { nevalia: 'Taverna do Lago', aurora: 'Taverna do Palco', porto: 'Taverna dos Piratas' }[MAP.id]) ||
  'Taverna do Hiro';
function drawVida(c) {
  {
    const d = !MAP.inside && MAP.kind === 'city' && !MAP.arena && portaTaverna();
    if (d && Math.abs(d.x * T - camX - vw / 2) < vw && Math.abs(d.y * T - camY - vh / 2) < vh)
      label(nomeTaverna(d), d.x * T + 16, d.y * T - 74, '#ffcf7a', '800 11px Cinzel, Georgia, serif');
  }
  for (const n of NPCE)
    if (n.id === 'lia' && !n.dentro && CH && liaNova()) {
      const [x, y] = pos(n),
        b = Math.sin(now / 260) * 2;
      label('!', x + 16, y - 42 + b, '#ff7fc4', '900 19px "Nunito Sans", sans-serif');
    }
  for (const n of [...NPCE, ...CITIZ]) {
    const f = n.fala_;
    if (!f || n.dentro) continue;
    const dur = 3200 + f.t.length * 45,
      k = now - f.t0;
    if (k > dur) {
      n.fala_ = null;
      continue;
    }
    const [x, y] = pos(n);
    balao(c, x + 16, y - (n.bicho ? 22 : 40), f.t, Math.min(1, k / 160, (dur - k) / 400), 9, 128);
  }
}
/* balão com quebra de linha; devolve a altura usada */
const BALC = new Map();
function balao(c, x, y, t, a = 1, px = 11, larg = 150, est) {
  const ch = px + '|' + t;
  let q = BALC.get(ch);
  c.save();
  c.globalAlpha = Math.max(0, a);
  c.font = `700 ${px}px "Nunito Sans", sans-serif`;
  if (!q) {
    const L = [];
    let l = '';
    for (const w of t.split(' ')) {
      if (l && c.measureText(l + ' ' + w).width > larg) {
        L.push(l);
        l = w;
      } else l = l ? l + ' ' + w : w;
    }
    L.push(l);
    q = { L, w: Math.max(...L.map(z => c.measureText(z).width)) + 14 };
    if (BALC.size > 80) BALC.clear();
    BALC.set(ch, q);
  }
  const lh = px + 2,
    h = q.L.length * lh + 8,
    bx = x - q.w / 2,
    by = y - h;
  if (est && BALOES[est]) {
    balaoEst(c, x, y, bx, by, q, h, lh, px, BALOES[est]);
    c.restore();
    return h;
  }
  c.fillStyle = 'rgba(255,250,236,.97)';
  c.strokeStyle = '#3a2a16';
  c.lineWidth = 1.2;
  c.beginPath();
  c.roundRect(bx, by, q.w, h, 6);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(x - 4, y - 0.6);
  c.lineTo(x, y + 5);
  c.lineTo(x + 4, y - 0.6);
  c.closePath();
  c.fill();
  c.fillStyle = '#2a1a0a';
  c.textAlign = 'center';
  c.textBaseline = 'top';
  q.L.forEach((z, i) => c.fillText(z, x, by + 5 + i * lh));
  c.restore();
  return h;
}
/* ---------- gente e bichos andando: passeio de ida e volta que recomeça a cada 5 minutos, igual para todos ---------- */
const PASSEIO_N = 130,
  PASSEIO_MS = 1150;
function passeio(c, i) {
  const E = Math.floor(RELOGIO.agora() / (2 * PASSEIO_N * PASSEIO_MS));
  if (c.pE === E) return c.pL;
  c.pE = E;
  const R = c.roam,
    L = [];
  let x = 0,
    y = 0,
    d = 0,
    k = 0;
  do {
    x = R[0] + Math.floor(sorteio('px', MAP.id, i, k) * (R[2] - R[0] + 1));
    y = R[1] + Math.floor(sorteio('py', MAP.id, i, k) * (R[3] - R[1] + 1));
    k++;
  } while (k < 60 && isBlk(x, y));
  let s = (sorteio('p', MAP.id, i, E) * 4294967295) >>> 0;
  const rr = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let n = 0; n < PASSEIO_N; n++) {
    L.push([x, y]);
    if (rr() < 0.34) continue;
    if (rr() < 0.28) d = Math.floor(rr() * 4);
    const q = D4[d],
      a = x + q[0],
      b = y + q[1];
    if (a < R[0] || a > R[2] || b < R[1] || b > R[3] || isBlk(a, b)) {
      d = Math.floor(rr() * 4);
      continue;
    }
    x = a;
    y = b;
  }
  return (c.pL = L);
}
$set_updCitizens(function () {
  if (!MAP || !P) return;
  const t = Math.floor(RELOGIO.agora() / PASSEIO_MS) % (2 * PASSEIO_N);
  let i = 0;
  for (const c of CITIZ) {
    if (c.moving && now - c.mt >= c.dur) c.moving = false;
    if (c.animal || c.nobre || !c.roam || MAP.inside) {
      /* bicho do cercado dorme das 22h às 5h: deitado, ele saía deslizando pelo chão */
      if (c.animal && (gameHour() >= 22 || gameHour() < 5)) continue;
      if (!c.moving && c.roam && now - c.lastStep > 900 + Math.random() * 1600) {
        c.lastStep = now;
        const [dx, dy] = pick(D4),
          nx = c.x + dx,
          ny = c.y + dy,
          R = c.roam;
        if (nx >= R[0] && nx <= R[2] && ny >= R[1] && ny <= R[3] && !blocked(nx, ny, c)) move(c, nx, ny, 420);
      }
      continue;
    }
    const L = passeio(c, i++),
      q = L[t < PASSEIO_N ? t : 2 * PASSEIO_N - 1 - t];
    if (c.segue > now || c.moving || (c.car || 0) > now) continue;
    const d = Math.max(Math.abs(q[0] - c.x), Math.abs(q[1] - c.y));
    if (!d) continue;
    if (!c.pOk || d > 12) {
      c.pOk = 1;
      c.x = c.fx = q[0];
      c.y = c.fy = q[1];
    } else if (d === 1) move(c, q[0], q[1], c.bicho ? 340 : 460);
    else stepToward(c, q[0], q[1], 260);
  }
  updRotina();
  updBichos();
});
/* ---------- gatos e cachorros ---------- */
const BICHOS = [
  // [nome, tipo, cor, clareia]
  ['Biscoito', 'cao', '#b0763c', 0.1],
  ['Mingau', 'gato', '#e8e0d0', 0.8],
  ['Farofa', 'cao', '#8a5a34', 0],
  ['Pipoca', 'gato', '#e08a34', 0.55],
  ['Bento', 'cao', '#4a4038', -0.4],
  ['Azeitona', 'gato', null, 0],
  ['Paçoca', 'cao', '#d8a860', 0.2],
  ['Fubá', 'gato', '#c9a86a', 0.5],
];
function bichoSpr(t, cor, cl) {
  const S = spr(t === 'gato' ? 'm3:pet_gato' : 'm3:cao');
  if (S.img && cor) {
    let im = S.img;
    if (cl > 0) im = tintSheet(im, '#a0a0a0', cl, 'screen');
    if (cl < 0) im = tintSheet(im, '#303030', -cl, 'multiply');
    S.img = tintSheet(im, cor, 0.85);
  }
  return S;
}
async function bichosEntra() {
  /* a cidade pode ter dado lugar a uma dungeon enquanto carregava */
  if (!MAP || !MAP.def || !MAP.roam || MAP.inside || MAP.arena || !CH) return;
  const M = MAP,
    n = M.def.bichos || ({ aurora: 6, porto: 4, nevalia: 3, casa: 2 }[M.id] ?? 2),
    o = { aurora: 0, porto: 3, nevalia: 4, casa: 0 }[M.id] ?? 2;
  await ensureSprites(['m3:pet_gato', 'm3:lobo_cinza']);
  if (MAP !== M) return;
  $set_CITIZ(CITIZ.filter(c => !c.bicho || c.petC));
  for (let i = 0; i < n; i++) {
    const [nome, t, cor, cl] = BICHOS[(o + i) % BICHOS.length],
      R = M.roam[i % M.roam.length];
    let x,
      y,
      k = 0;
    do {
      x = ri(R[0], R[2]);
      y = ri(R[1], R[3]);
      k++;
    } while (isBlk(x, y) && k < 60);
    if (isBlk(x, y)) continue;
    CITIZ.push(
      ent({
        kind: 'c',
        bicho: { nome, t },
        x,
        y,
        spr: bichoSpr(t, cor, cl),
        scale: t === 'gato' ? 0.95 : 0.74,
        roam: R,
        lastStep: now + rnd(0, 2000),
        dir: pick([0, 2, 3]),
      }),
    );
  }
}
function updBichos() {
  for (const e of CITIZ) {
    if (!e.bicho || !P) continue;
    if (e.segue > now && !e.moving && now - e.lastStep > 360) {
      e.lastStep = now;
      if (cheb(e, P) > 9) e.segue = 0;
      else if (cheb(e, P) > 1) chegaPerto(e, P, 330);
      else face(e, P);
    }
    if (e.segue > now) e.lastStep = Math.max(e.lastStep, now - 500);
  }
}
function carinho(e) {
  if (!e || cheb(P, e) > 2) return;
  const B = e.bicho,
    [x, y] = efeet(e);
  face(P, e);
  face(e, P);
  if (now < (e.car || 0)) {
    bolhaNpc(e, B.t === 'pet' ? '♥' : B.t === 'gato' ? 'Purrr…' : 'Au!');
    return;
  }
  e.car = now + 9000;
  e.segue = now + 16000;
  e.lastStep = now + 1500;
  bolhaNpc(e, B.t === 'pet' ? '♥ ♥' : B.t === 'gato' ? 'Miau! ♥' : 'Au au! ♥');
  sfx('heal', 0.5);
  for (let i = 0; i < 7; i++)
    part({
      x: x + rnd(-14, 14),
      y: y - rnd(10, 26),
      vx: rnd(-10, 10),
      vy: rnd(-46, -24),
      life: rnd(700, 1200),
      s0: rnd(4, 7),
      col: pick(['#ff7aa8', '#ff9ec8', '#ffd0e0']),
      shape: 'heart',
    });
  const d = today(),
    Q = (CH.bichos = CH.bichos && CH.bichos.d === d ? CH.bichos : { d, n: 0, c: {} });
  Q.c[B.nome] = (Q.c[B.nome] || 0) + 1;
  if (Q.c[B.nome] > 3 || Q.n >= 5 || Math.random() > 0.34) {
    log(`${B.nome} adorou o carinho!`, 'b');
    return;
  }
  Q.n++;
  const G = [
      () => {
        const v = 60 + CH.lvl * 12;
        CH.gold += v;
        return `${fmt(v)} de ouro`;
      },
      () => {
        CH.fichas = (CH.fichas || 0) + 15;
        return '15 fichas';
      },
      () => {
        CH.ph += 3;
        return '3 poções de vida';
      },
      () => {
        CH.mats.erva = (CH.mats.erva || 0) + 4;
        return '4 ervas';
      },
      () => {
        giveGem(1);
        return 'uma gema';
      },
    ],
    w = [0.36, 0.2, 0.2, 0.18, 0.06];
  let r = Math.random(),
    i = 0;
  while (i < 4 && r > w[i]) r -= w[i++];
  const g = G[i]();
  log(`${B.nome} trouxe um presente para você: ${g}!`, 'y');
  TX.push({ x, y: y - 40, t: 'Presente: ' + g, c: '#ffe08a', t0: now });
  sfx('coins');
  eFly(x, y - 14, 8, 'estrela', 'precisao', { v: 60, life: 700 });
  saveAcct();
}
{
  const e0 = enterCity;
  $set_enterCity(async function (...a) {
    const r = await e0(...a);
    try {
      rotinaEntra();
      bichosEntra();
    } catch (e) {}
    return r;
  });
}
{
  const w0 = drawWalkTrail;
  $set_drawWalkTrail(function (c) {
    w0(c);
    drawVida(c);
  });
}

export { carinho, vaiTaverna, bolhaNpc, ehNoite, balao };
