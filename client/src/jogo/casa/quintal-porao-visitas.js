import '../pets/lados.js'; // ordem de carga
import { $, D4, T, cheb, clamp, esc, fmt, pick, pl, pls, ri } from '../../core/util.js';
import { RELOGIO, sorteio } from '../../core/relogio.js';
import { calcStats, STATS, monStats } from '../../regras/atributos.js';
import '../../regras/itens.js';
import { CH, saveAcct, ACCT } from '../../servicos/conta.js';
import { cloudSave, api } from '../../servicos/nuvem.js';
import { MONSTERS } from '../../dados/monstros.js';
import { RARITIES, MATS, GEMS, PETS, gemaCorte } from '../../dados/itens.js';
import { SHOPS_BASE } from '../../dados/lojas.js';
import '../../dados/dungeons/niveis.js';
import {
  P,
  CITIZ,
  vh,
  camY,
  vw,
  camX,
  now,
  MAP,
  RUN,
  $set_goal,
  CORPSES,
  MONS,
  $set_MONS,
  $set_MAP,
  TX,
  $set_CITIZ,
  $set_NPCE,
  $set_ZONES,
  $set_CORPSES,
  $set_ALLY,
  A,
  zoom,
} from '../../core/estado.js';
import { sfx, playMusic } from '../../motor/audio.js';
import { ensureSprites, img } from '../../motor/carregador.js';
import { arcoCorda, armaFolha, ARM, REF_COR, armaNivel } from '../../motor/personagem/armas.js';
import { objSrc, $set_objsVis, objsVis, $set_objSrc } from '../../motor/desenho/objetos.js';
import {
  rnd,
  part,
  glowTex,
  flash,
  shake,
  efeet,
  burst,
  FX,
  $set_drawDecals,
  drawDecals,
} from '../../motor/efeitos/particulas.js';
import { boom } from '../../motor/efeitos/pecas.js';
import { $set_getCity, getCity } from '../mundo/cidades.js';
import { CIDADE_INICIAL } from '../mundo/valdoria-principal.js';
import { face, findPath, ent, buildDungeon, isBlk } from '../mundo/mapas.js';
import { enterCity, makePlayer } from '../mundo/viagem.js';
import { monSprite } from '../combate/monstros.js';
import { $set_playerDie, playerDie, $set_killMon, killMon } from '../combate/dano.js';
import { gainXp } from '../heroi/experiencia.js';
import { giveGem } from '../heroi/saque.js';
import { spawnPet, petName } from '../pets/aliados.js';
import { petSprite, petKeys } from '../pets/equipamento.js';
import { $set_leaveHouse, leaveHouse } from '../mundo/interiores.js';
import {
  houseData,
  $set_uiHouseBar,
  uiHouseBar,
  enterOwnHouse,
  $set_enterOwnHouse,
  FURN,
  STATIONS,
  HB,
  MORDOMO_DECO,
  $set_houseData,
  openStation,
  $set_openStation,
  openHouseUpgrades,
  $set_openHouseUpgrades,
} from './casa.js';
import { ARN } from '../combate/arena.js';
import { $set_farm, farm } from '../profissoes/horta.js';
import {
  $set_farmSpawn,
  $set_farmPen,
  PEN,
  farmSpawn,
  farmPen,
  $set_farmA,
  farmA,
  openBarn,
  $set_openBarn,
  collectAnimal,
  $set_collectAnimal,
} from '../profissoes/animais.js';
import { gameHour, climaAgora, $set_climaAgora } from '../mundo/clima.js';
import { cv, $set_area } from '../../motor/desenho/quadro.js';
import { openWin, log, banner, uiCloseAll, uiPlaying, uiDead } from '../../interface/base.js';
import { alertWin } from '../../interface/entrada/personagens.js';
import { durTxt } from '../../servicos/progresso-offline.js';
import { uiMapChanged, $set_uiMapChanged } from '../../interface/hud/hud.js';
import { openPlot, $set_openPlot } from '../../interface/janelas/horta.js';
import { olSend, OL, $set_olMap, olMap } from '../../rede/online.js';
import { strHash } from '../../rede/dungeon-grupo.js';
import { $set_socRecv, socRecv, needNet } from '../../rede/social.js';
import { PT } from '../../rede/partidas.js';
import { EST_CLIMA, estMundo } from '../../motor/desenho/estacoes.js';
/* =====================================================================
   A CASA (v60) — quintal que o jogador arruma, porão secreto, vitrine,
   pets soltos, estações do ano, festa e visitas.
   Tudo em CH.house: yard (lugares), por (porão), vit (vitrine), est
   (estação), vis (quem pode visitar), festa.
   Visita: VIS guarda o personagem do dono, só para olhar.
   ===================================================================== */
let VIS = null;
const casaMapa = () => MAP && MAP.id === 'casa' && !MAP.inside,
  minhaCasa = () => casaMapa() && !VIS;
/* na visita, a casa, a horta e os bichos são do dono */
{
  const h0 = houseData;
  $set_houseData(function (ch) {
    return h0(ch || (VIS ? VIS.ch : CH));
  });
  const f0 = farm;
  $set_farm(function () {
    if (VIS) return VIS.ch.farm || (VIS.ch.farm = { plots: [], open: 4 });
    return f0();
  });
  const a0 = farmA;
  $set_farmA(function () {
    if (VIS) return VIS.ch.farmA || (VIS.ch.farmA = []);
    return a0();
  });
}
const visSo = () => {
  if (VIS) log(`Você está visitando a casa de ${VIS.ch.name}: só dá para olhar.`, 'w');
  return !!VIS;
};
for (const [f0, troca] of [
  [openPlot, $set_openPlot],
  [openStation, $set_openStation],
  [openBarn, $set_openBarn],
  [collectAnimal, $set_collectAnimal],
  [openHouseUpgrades, $set_openHouseUpgrades],
])
  troca(function (...a) {
    if (visSo()) return;
    return f0(...a);
  });
{
  const o0 = olMap;
  $set_olMap(function () {
    const m = o0();
    return m === 'c:casa' && !PT ? 'c:casa:' + (VIS ? VIS.ch.id : CH.id) : m;
  });
}

/* ---------- quintal: casa, Tio Zeca, celeiro e canteiros mudam de lugar ---------- */
const YD = {
  casa: [13, 6, 'Casa'],
  zeca: [25, 18, 'Tio Zeca'],
  cel: [26, 2, 'Cercado e celeiro'],
  pra: [8, 13, 'Cerca da horta'],
}; // canto de cima à esquerda de cada um
const YP = { casa: [8, 6], cel: [10, 8], zeca: [1, 1] }; // largura e altura que cada um ocupa
const yard = () => {
    const H = houseData();
    return H.yard || (H.yard = {});
  },
  yPos = k => {
    const Y = yard();
    if (Y[k]) return Y[k];
    if (k[0] === 'h') {
      const i = +k.slice(1);
      return [11 + (i % 4) * 3, 17 + (i >> 2) * 4];
    }
    return YD[k].slice(0, 2);
  };
const YB = { on: false, sel: '', hov: null };
{
  const g0 = getCity;
  $set_getCity(function (id) {
    const d = g0(id);
    if (!d || id !== 'casa' || !(VIS || CH)) return d;
    if (VIS) {
      d.nome = 'Casa de ' + VIS.ch.name;
      d.zonas = d.zonas.map(z => (z.n === 'Sua Casa' ? { ...z, n: d.nome, s: 'visita' } : z));
    }
    return quintal(d);
  });
}
function quintal(d) {
  const Y = yard();
  if (!Object.keys(Y).length) return d;
  const B = d.bloqueio.map(r => [...r]),
    set = (x, y, v) => {
      if (B[y] && B[y][x] != null) B[y][x] = v;
    };
  if (Y.casa) {
    const [nx, ny] = Y.casa,
      dx = nx - 13,
      dy = ny - 6;
    for (let y = 6; y <= 10; y++) for (let x = 14; x <= 19; x++) set(x, y, '0');
    set(20, 11, '0');
    set(24, 11, '0');
    set(13, 13, '0');
    set(19, 13, '0');
    const mov = o => {
      o.x += dx * T;
      o.y += dy * T;
      if (o.by) o.by += dy * T;
    };
    for (const o of d.objs) if (/^(house|lamp0|bench|barrels20)/.test(o.s) && o.by < 460) mov(o);
    d.luzes.forEach(mov);
    for (let y = 6; y <= 10; y++) for (let x = 14; x <= 19; x++) set(x + dx, y + dy, '1');
    set(20 + dx, 11 + dy, '1');
    set(24 + dx, 11 + dy, '1');
    set(13 + dx, 13 + dy, '1');
    set(19 + dx, 13 + dy, '1');
  }
  const hs = d.coleta.filter(c => c.k === 'horta');
  let mudou = Object.keys(Y).some(k => k[0] === 'h');
  for (const c of hs) {
    const q = Y['h' + c.i];
    if (q) {
      c.x = q[0];
      c.y = q[1];
    }
  }
  if (mudou || Y.casa) {
    d.objs = d.objs.filter(o => !/^fence/.test(o.s));
    for (let x = 8; x <= 23; x++) {
      if (B[14][x] === '1') set(x, 14, '0');
      if (B[25][x] === '1') set(x, 25, '0');
    }
    for (let y = 14; y <= 25; y++) {
      set(8, y, '0');
      set(23, y, '0');
    }
  } // a cerca antiga da horta sai quando o quintal muda
  if (Y.casa)
    for (let y = 6; y <= 10; y++) for (let x = 14; x <= 19; x++) set(x + Y.casa[0] - 13, y + Y.casa[1] - 6, '1');
  const Z = d.npcs.find(n => n.id === 'zeca');
  if (Z && Y.zeca) {
    Z.x = Y.zeca[0];
    Z.y = Y.zeca[1];
  }
  /* árvore ou arbusto em cima do lugar novo sai do caminho */
  const R = [];
  if (Y.casa) R.push([Y.casa[0], Y.casa[1] - 5, Y.casa[0] + 8, Y.casa[1] + 7]);
  if (Y.cel) R.push([Y.cel[0] - 1, Y.cel[1] - 1, Y.cel[0] + 10, Y.cel[1] + 8]);
  for (const c of hs) if (Y['h' + c.i]) R.push([c.x - 1, c.y - 1, c.x + 1, c.y + 1]);
  d.objs = d.objs.filter(o => {
    if (/^(house|lamp|bench|barrels20|well|fence|x:)/.test(o.s)) return true;
    const S = objSrc(o.s),
      x = Math.floor((o.x + (S ? S.r[2] : 32) / 2) / T),
      y = Math.floor(o.by / T) - 1,
      fora = R.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
    if (fora && B[y] && B[y][x] === '1') B[y][x] = '0';
    return !fora;
  });
  d.bloqueio = B.map(r => r.join(''));
  if (Y.casa) d.inicio = [clamp(Y.casa[0] + 3, 3, 36), clamp(Y.casa[1] + 7, 3, 27)];
  return d;
}
/* o cercado segue a posição escolhida */
{
  const p0 = farmPen,
    s0 = farmSpawn,
    poe = () => {
      const [x, y] = casaMapa() ? yPos('cel') : [26, 2];
      PEN[0] = x;
      PEN[1] = y;
      PEN[2] = x + 9;
      PEN[3] = y + 6;
    };
  $set_farmPen(function (M) {
    poe();
    return p0(M);
  });
  $set_farmSpawn(function () {
    poe();
    s0();
    petsSoltos();
  });
}
/* pode pôr aqui? dentro do terreno, longe da água, do portal e das outras peças */
function yCabe(k, x, y) {
  const [w, h] = YP[k] || [1, 1],
    a = [x, y, x + w - 1, y + h - 1];
  if (a[0] < 3 || a[1] < (k === 'casa' ? 5 : 2) || a[2] > 36 || a[3] > 27) return 'Fora do terreno';
  const toca = r => !(a[2] < r[0] || a[0] > r[2] || a[3] < r[1] || a[1] > r[3]),
    fo = 0;
  if (toca([3, 7, 9, 12])) return 'Perto demais do portal';
  if (toca([25, 17, 37, 25])) return 'Isso é o laguinho';
  if (toca([24, 13, 27, 16])) return 'Isso é o poço';
  for (const q of ['casa', 'cel', 'zeca'])
    if (q !== k) {
      const [qx, qy] = yPos(q),
        [qw, qh] = YP[q];
      if (toca([qx, qy, qx + qw - 1, qy + qh - 1])) return `Já tem: ${YD[q][2]}`;
    }
  for (let i = 0; i < 8; i++)
    if ('h' + i !== k) {
      const [qx, qy] = yPos('h' + i);
      if (toca([qx - (k[0] === 'h' ? 1 : 0), qy, qx + (k[0] === 'h' ? 1 : 0), qy])) return 'Já tem um canteiro';
    }
  return '';
}
function yRefaz() {
  const p = [P.x, P.y];
  saveAcct();
  return enterCity(p, 'casa').then(() => {
    if (!P || !MAP || MAP.id !== 'casa') return; // saiu do quintal enquanto o mapa era refeito
    /* a peça caiu em cima de quem estava arrumando: sai para a entrada em vez de ficar preso no vão */
    let n = 0;
    if (!isBlk(P.x, P.y)) findPath(P.x, P.y, () => (n++, false), 200);
    if (n < 60) {
      P.x = P.fx = MAP.start[0];
      P.y = P.fy = MAP.start[1];
      P.path = null;
      P.moving = false;
    }
    uiYard();
  });
}
function uiYard() {
  let el = $('yardBar');
  if (!el) {
    el = document.createElement('div');
    el.id = 'yardBar';
    $('hud').appendChild(el);
  }
  const on = casaMapa();
  el.hidden = !on;
  if (!on) {
    YB.on = false;
    return;
  }
  if (VIS) {
    el.innerHTML = `<div class="hbh"><b>Casa de ${esc(VIS.ch.name)}</b><span>Você está de visita${VIS.festa ? ' · tem festa!' : ''}</span><button class="sbtn" data-y="volta">Ir embora</button></div>`;
    el.querySelector('[data-y]').onclick = () => sairVisita();
    return;
  }
  const H = houseData(),
    P2 = [
      ['casa', 'Casa'],
      ['zeca', 'Tio Zeca'],
      ['cel', 'Celeiro'],
      ...Array.from({ length: 8 }, (_, i) => ['h' + i, 'Canteiro ' + (i + 1)]),
    ];
  el.innerHTML = `<div class="hbh"><b>Seu quintal</b><button class="${YB.on ? 'gbtn' : 'sbtn'}" data-y="on">${YB.on ? 'Concluir' : '🔨 Arrumar o quintal'}</button><button class="sbtn" data-y="festa">Festa</button><button class="sbtn" data-y="cfg">Estação e visitas</button></div>${YB.on ? `<p class="mut">Escolha o que mudar e clique no lugar novo.</p><div class="hbl">${P2.map(([k, n]) => `<button data-yp="${k}" aria-pressed="${YB.sel === k}">${n}</button>`).join('')}<button data-y="orig">Voltar ao original</button></div>` : ''}`;
  const A = {
    on: () => {
      YB.on = !YB.on;
      YB.sel = '';
      uiYard();
    },
    festa: () => openFesta(),
    cfg: () => openCasaCfg(),
    orig: () => {
      H.yard = {};
      yRefaz();
    },
  };
  el.querySelectorAll('[data-y]').forEach(b => (b.onclick = () => A[b.dataset.y]()));
  el.querySelectorAll('[data-yp]').forEach(
    b =>
      (b.onclick = () => {
        YB.sel = YB.sel === b.dataset.yp ? '' : b.dataset.yp;
        uiYard();
      }),
  );
}
const yQuadro = e => {
  const r = cv.getBoundingClientRect();
  return [Math.floor((camX + (e.clientX - r.left) / zoom) / T), Math.floor((camY + (e.clientY - r.top) / zoom) / T)];
};
cv.addEventListener(
  'pointerdown',
  e => {
    if (!YB.on || !minhaCasa()) return;
    e.stopImmediatePropagation();
    if (!YB.sel) return;
    const [x, y] = yQuadro(e),
      k = YB.sel,
      [w, h] = YP[k] || [1, 1],
      X = x - (w >> 1),
      Y0 = y - (h >> 1),
      no = yCabe(k, X, Y0);
    if (no) {
      log(no + '. Escolha outro lugar.', 'r');
      sfx('error');
      return;
    }
    yard()[k] = [X, Y0];
    YB.sel = '';
    sfx('hammer');
    yRefaz();
  },
  true,
);
cv.addEventListener('pointermove', e => {
  if (YB.on && casaMapa()) YB.hov = yQuadro(e);
});
{
  const u0 = uiMapChanged;
  $set_uiMapChanged(function (...a) {
    const r = u0(...a);
    if (VIS && !(MAP && (MAP.id === 'casa' || (MAP.inside && MAP.inside.own)))) VIS = null;
    uiYard();
    return r;
  });
}

/* ---------- estações do ano ---------- */
const EST_N = { auto: 'Automática', primavera: 'Primavera', verao: 'Verão', outono: 'Outono', inverno: 'Inverno' };
const estacao = () => {
  const e = houseData().est;
  if (e && e !== 'auto' && EST_N[e]) return e;
  return estMundo();
};
/* o tempo no quintal segue a estação dele: nevava em qualquer época do ano */
{
  const c0 = climaAgora;
  $set_climaAgora(function () {
    if (!casaMapa() || RELOGIO.clima()) return c0();
    const [n, c] = EST_CLIMA.q[estacao()],
      r = sorteio('clima', MAP.id, Math.floor(RELOGIO.agora() / 300000));
    return r < n ? 'snow' : r < n + c ? 'rain' : 'clear';
  });
}
const NEVEC = new Map();
/* neve em cima de um objeto: cobre os primeiros pixels de cada coluna */
function neveTopo(s, S, esp = 8) {
  let c = NEVEC.get(s);
  if (c) return c;
  const [x, y, w, h] = S.r;
  c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(S.im, x, y, w, h, 0, 0, w, h);
  try {
    const D = g.getImageData(0, 0, w, h),
      a = D.data,
      casa = /^(house|x:cas)/.test(s),
      O = g.createImageData(w, h),
      o = O.data;
    for (let i = 0; i < w; i++) {
      let n = 0,
        lim = (casa ? esp * 2.4 : esp) + 3 * Math.sin(i * 0.5) + 2 * Math.sin(i * 1.7);
      for (let j = 0; j < h * (casa ? 0.62 : 0.8) && n < lim; j++) {
        const p = (j * w + i) * 4;
        if (a[p + 3] > 120) {
          n++;
          const v = n > lim - 2 ? 205 : 246;
          o[p] = v;
          o[p + 1] = v + 4;
          o[p + 2] = 255;
          o[p + 3] = n > lim - 1.5 ? 170 : 240;
        } else if (n) {
          break;
        }
      }
    }
    g.clearRect(0, 0, w, h);
    g.putImageData(O, 0, 0);
  } catch (e) {
    g.clearRect(0, 0, w, h);
  }
  NEVEC.set(s, c);
  return c;
}
{
  const o0 = objsVis;
  $set_objsVis(function (M, a, b, c, d, L) {
    o0(M, a, b, c, d, L);
    if (M.id !== 'casa' || M.inside) return;
    if (estacao() === 'inverno')
      for (const it of L.slice())
        if (
          it.o &&
          it.o.x > -900 &&
          !it.portal &&
          /^(house|oak|pine|tall|maple|apple|cherry|bush|fenceH|well|hay|carts|bench)/.test(it.o.s)
        ) {
          const S = objSrc(it.o.s);
          if (S) {
            const o = it.o;
            L.push({ k: it.k + 0.01, fn: g => g.drawImage(neveTopo(o.s, S), o.x, o.y) });
          }
        }
    festaLuzes(L);
  });
}
{
  const d0 = drawDecals;
  $set_drawDecals(function (c) {
    if (casaMapa()) {
      const e = estacao(),
        W = MAP.W * T,
        H = MAP.H * T,
        C = { inverno: 'rgba(232,242,255,.62)', outono: 'rgba(214,120,30,.20)', primavera: 'rgba(255,170,210,.09)' }[e];
      if (C) {
        c.fillStyle = C;
        c.fillRect(0, 0, W, H);
      }
      if (e === 'inverno') {
        c.fillStyle = 'rgba(190,225,250,.55)';
        c.beginPath();
        c.ellipse(31.5 * T, 21 * T, 5.6 * T, 3.6 * T, 0, 0, 7);
        c.fill();
      }
      if (YB.on && YB.sel && YB.hov) {
        const [w, h] = YP[YB.sel] || [1, 1],
          x = YB.hov[0] - (w >> 1),
          y = YB.hov[1] - (h >> 1),
          no = yCabe(YB.sel, x, y);
        c.fillStyle = no ? 'rgba(255,70,70,.35)' : 'rgba(90,220,120,.35)';
        c.fillRect(x * T, y * T, w * T, h * T);
        c.strokeStyle = no ? '#ff8a8a' : '#9dffb0';
        c.lineWidth = 2;
        c.strokeRect(x * T, y * T, w * T, h * T);
      }
    }
    d0(c);
  });
}
setInterval(() => {
  if (!casaMapa() || document.hidden || !P) return;
  const e = estacao(),
    x0 = camX - 20,
    w = vw + 40,
    h = gameHour(),
    noite = h >= 19 || h < 5;
  const cai = (n, o) => {
    for (let i = 0; i < n; i++)
      part({
        x: x0 + Math.random() * w,
        y: camY - 10 + Math.random() * vh * 0.5,
        vx: rnd(-16, 16),
        vy: rnd(16, 34),
        life: rnd(3200, 5200),
        ...o(),
      });
  };
  if (e === 'inverno') cai(3, () => ({ s0: rnd(2, 4), col: '#ffffff', blend: 'source-over', vy: rnd(22, 46) }));
  if (e === 'outono')
    cai(1, () => ({
      s0: rnd(4, 7),
      col: pick(['#d8762a', '#c8442a', '#e8b03a', '#9a5a2a']),
      shape: 'leaf',
      blend: 'source-over',
      rot: Math.random() * 6,
      vr: rnd(-3, 3),
    }));
  if (e === 'primavera' && Math.random() < 0.6)
    cai(1, () => ({
      s0: rnd(3, 5),
      col: pick(['#ffb0d0', '#ffd6e6', '#ffffff']),
      shape: 'leaf',
      blend: 'source-over',
      rot: Math.random() * 6,
      vr: rnd(-3, 3),
    }));
  if (noite && e !== 'inverno')
    for (let i = 0; i < 2; i++)
      part({
        x: x0 + Math.random() * w,
        y: camY + Math.random() * vh,
        vx: rnd(-14, 14),
        vy: rnd(-12, 8),
        life: rnd(1600, 3000),
        s0: rnd(3, 5),
        col: pick(['#d8ff7a', '#f6ffa0']),
        keep: 1,
      });
}, 420);

/* ---------- pets soltos no quintal ---------- */
async function petsSoltos() {
  if (!casaMapa()) return;
  const M = MAP,
    dono = VIS ? VIS.ch : CH,
    own = (dono.pets && dono.pets.owned) || {},
    L = Object.keys(own)
      .filter(k => (VIS || k !== dono.pets.active) && PETS.some(p => p.id === k))
      .slice(0, 10);
  if (!L.length) return;
  try {
    await ensureSprites(
      L.flatMap(k =>
        petKeys(
          PETS.find(p => p.id === k),
          own[k],
        ),
      ),
    );
  } catch (e) {
    return;
  }
  if (MAP !== M) return;
  $set_CITIZ(CITIZ.filter(c => !c.petC));
  for (const k of L) {
    const p = PETS.find(q => q.id === k),
      o = own[k];
    let x,
      y,
      t = 0;
    do {
      x = ri(5, 34);
      y = ri(9, 26);
      t++;
    } while (isBlk(x, y) && t < 80);
    if (isBlk(x, y)) continue;
    CITIZ.push(
      ent({
        kind: 'c',
        petC: k,
        lado: o.lado || '',
        bicho: { nome: petName(p, o).split(',')[0], t: 'pet' },
        x,
        y,
        spr: petSprite(p, o),
        scale: o.lado ? 1.35 : 1.1,
        roam: [4, 8, 35, 26],
        lastStep: now + rnd(0, 3000),
        dir: pick([0, 2, 3]),
        ph: Math.random() * 6,
      }),
    );
  }
}
setInterval(() => {
  if (!casaMapa()) return;
  const h = gameHour(),
    noite = h >= 21 || h < 6;
  for (const e of CITIZ) {
    if (!e.petC) continue;
    if (noite && !(e.segue > now)) {
      e.lastStep = now + 2000;
      const [x, y] = efeet(e);
      if (Math.random() < 0.35) TX.push({ x: x + 10, y: y - 34, t: 'z', c: '#cfe0ff', t0: now, small: 1 });
    } else if (Math.random() < 0.06) {
      const v = CITIZ.find(q => q.petC && q !== e && cheb(q, e) <= 2);
      if (v) {
        face(e, v);
        face(v, e);
        const [x, y] = efeet(e);
        part({ x, y: y - 30, vy: -30, life: 1000, s0: 6, col: '#ff9ec8', shape: 'heart' });
        e.lastStep = v.lastStep = now + 1800;
      } else e.atkT = now;
    }
  }
}, 900);

/* ---------- vitrine: as melhores armas e gemas para as visitas verem ---------- */
Object.assign(FURN, {
  vitrine: { n: 'Vitrine de cristal', spr: 'q:vitrine', b: [0], c: 12, p: 40000 },
  vitrine_g: { n: 'Vitrine de gemas', spr: 'q:vitrine_g', b: [0], c: 10, p: 25000 },
});
for (const id of ['vitrine', 'vitrine_g']) {
  MORDOMO_DECO.push(id);
  SHOPS_BASE.mordomo.itens.push({
    t: 'furn',
    id,
    n: FURN[id].n,
    i: 'house',
    p: FURN[id].p,
    pl: 0,
    d:
      id === 'vitrine'
        ? 'Mostra uma arma sua, com o brilho do refino. Clique nela para escolher.'
        : 'Mostra a sua melhor gema. Clique nela para escolher.',
  });
}
const VITC = {};
function vitCanvas(g2) {
  const k = g2 ? 'g' : 'a';
  if (VITC[k]) return VITC[k];
  const c = document.createElement('canvas');
  c.width = 46;
  c.height = 84;
  const g = c.getContext('2d'),
    R = (x, y, w, h, q) => {
      g.fillStyle = q;
      g.fillRect(x, y, w, h);
    };
  const t = g2 ? 34 : 6;
  R(5, 66, 36, 16, '#4a2c18');
  R(5, 66, 36, 4, '#7a4c28');
  R(8, 72, 30, 7, '#5c3820');
  R(3, 62, 40, 5, '#c9a227');
  R(3, 62, 40, 2, '#ffe08a');
  R(19, 73, 8, 5, '#c9a227');
  g.fillStyle = 'rgba(150,215,255,.20)';
  g.fillRect(6, t, 34, 62 - t);
  R(5, t, 2, 62 - t, '#d8b04a');
  R(39, t, 2, 62 - t, '#d8b04a');
  R(4, t - 3, 38, 4, '#c9a227');
  R(4, t - 3, 38, 1, '#fff0b0');
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.beginPath();
  g.moveTo(10, 58);
  g.lineTo(18, t + 4);
  g.lineTo(23, t + 4);
  g.lineTo(15, 58);
  g.fill();
  return (VITC[k] = c);
}
{
  const s0 = objSrc;
  $set_objSrc(function (s) {
    if (s[0] === 'q' && s[1] === ':') {
      const im = vitCanvas(s === 'q:vitrine_g');
      return { im, r: [0, 0, im.width, im.height] };
    }
    return s0(s);
  });
}
/* o que está à mostra é guardado pelo lugar: outra vitrine posta ali não herda o que não sabe desenhar */
const vitDe = f => {
  const v = (houseData().vit || {})[f.x + ',' + f.y];
  return v && (f.id === 'vitrine_g' ? v.k && GEMS.some(q => q.id === v.k.split('_')[0]) : !v.k) ? v : null;
};
{
  const o0 = objsVis;
  $set_objsVis(function (M, a, b, c, d, L) {
    o0(M, a, b, c, d, L);
    if (!M.inside || !M.inside.own) return;
    for (const it of L.slice()) {
      const f = it.o && it.o.furn;
      if (!f || !/^vitrine/.test(f.id)) continue;
      const v = vitDe(f);
      if (v) L.push({ k: it.k + 0.02, fn: g => vitMostra(g, it.o, v, f.id) });
    }
  });
}
function vitMostra(c, o, v, id) {
  const X = o.x + 23,
    Y = o.y;
  if (id === 'vitrine') {
    const t = armaNivel(v.cls, v.r),
      g = v.ref >= 15 ? 4 : v.ref >= 12 ? 3 : v.ref >= 9 ? 2 : v.ref >= 5 ? 1 : 0,
      cor = REF_COR[v.r] || REF_COR[0],
      q = ARM.im && armaFolha(v.cls, t, '', cor);
    if (!q) return;
    const s = (54 / (v.cls === 'arqueira' ? 270 : 200)) * (v.cls === 'monge' ? 1.5 : 1),
      y = Y + 60 + Math.sin(now / 700) * 1.5;
    c.save();
    c.translate(X, y);
    c.scale(s, s);
    c.imageSmoothingEnabled = true;
    if (g >= 1) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = [0, 0.25, 0.45, 0.7, 0.95][g] * (0.8 + 0.2 * Math.sin(now / 260));
      c.drawImage(q.halo, -q.W / 2 - q.M, -q.H + 18 - q.M, q.halo.width * 2, q.halo.height * 2);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }
    c.drawImage(q.im, -q.W / 2, -q.H + 18);
    if (q.geo) {
      c.translate(0, -q.H + 18 + q.mao);
      arcoCorda(c, q, 0);
    }
    c.restore();
    if (g >= 3 && Math.random() < 0.1)
      part({ x: X + rnd(-12, 12), y: y - rnd(4, 46), vy: rnd(-22, -8), life: 700, s0: 2.4, col: cor, shape: 'spark' });
  } else {
    const [gid, t] = v.k.split('_'),
      G = GEMS.find(q => q.id === gid),
      y = Y + 48 + Math.sin(now / 600) * 2,
      z = 6 + +t * 0.9;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.drawImage(glowTex(G.c), X - 22, y - 20, 44, 40);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = G.c;
    c.beginPath();
    c.moveTo(X, y + z);
    c.lineTo(X - z, y - z * 0.3);
    c.lineTo(X - z * 0.55, y - z);
    c.lineTo(X + z * 0.55, y - z);
    c.lineTo(X + z, y - z * 0.3);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.beginPath();
    c.moveTo(X - z * 0.5, y - z * 0.9);
    c.lineTo(X + z * 0.1, y - z * 0.9);
    c.lineTo(X - z * 0.3, y - z * 0.2);
    c.fill();
    if (+t === 6) {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(X, y, z + 4 + Math.sin(now / 300), 0, 7);
      c.stroke();
    }
    c.restore();
  }
}
cv.addEventListener(
  'pointerdown',
  e => {
    if (HB.on || !MAP || !MAP.inside || !MAP.inside.own || !uiPlaying()) return;
    const [x, y] = yQuadro(e),
      f = houseData().furn.find(
        q => /^vitrine/.test(q.id) && q.x === x && (q.y === y || q.y === y + 1 || q.y === y + 2),
      );
    if (!f) return;
    e.stopImmediatePropagation();
    openVitrine(f);
  },
  true,
);
function openVitrine(f) {
  const v = vitDe(f),
    nome =
      v &&
      (f.id === 'vitrine'
        ? `${v.n}${v.ref ? ' +' + v.ref : ''}`
        : (([g, t]) => `${GEMS.find(q => q.id === g).n} ${gemaCorte(g, t)}`)(v.k.split('_')));
  if (VIS)
    return openWin(
      FURN[f.id].n,
      v
        ? `<p>${esc(VIS.ch.name)} está mostrando: <b style="color:${f.id === 'vitrine' ? RARITIES[v.r].c : '#ffe08a'}">${esc(nome)}</b></p>`
        : '<p class="mut">Está vazia.</p>',
    );
  const H = houseData(),
    sv = q => {
      H.vit = H.vit || {};
      const k = f.x + ',' + f.y;
      if (q) H.vit[k] = q;
      else delete H.vit[k];
      saveAcct();
      uiCloseAll();
      sfx('clang', 0.4);
    };
  let L, h;
  if (f.id === 'vitrine') {
    L = [...Object.values(CH.eq).filter(Boolean), ...CH.inv, ...H.chest]
      .filter(i => i.slot === 'arma')
      .sort((a, b) => b.r - a.r || b.ref - a.ref || b.ilvl - a.ilvl)
      .slice(0, 24);
    h = L.map(
      (i, n) =>
        `<button class="row" data-v="${n}"><b style="color:${RARITIES[i.r].c}">${esc(i.name)}${i.ref ? ' +' + i.ref : ''}</b></button>`,
    ).join('');
  } else {
    L = Object.keys(CH.gems)
      .filter(k => CH.gems[k] > 0)
      .sort((a, b) => b.split('_')[1] - a.split('_')[1]);
    h = L.map((k, n) => {
      const [g, t] = k.split('_'),
        G = GEMS.find(q => q.id === g);
      return `<button class="row" data-v="${n}"><b style="color:${G.c}">${G.n} ${gemaCorte(G.id, t)}</b></button>`;
    }).join('');
  }
  openWin(
    FURN[f.id].n,
    `<p class="mut">Escolha o que as visitas vão ver. O item continua com você.</p>${v ? `<p>Agora: <b>${esc(nome)}</b> <button class="sbtn" data-v="tira">Tirar</button></p>` : ''}${h || '<p class="mut">Você não tem nada para mostrar aqui ainda.</p>'}`,
    {
      after: b =>
        b.querySelectorAll('[data-v]').forEach(
          x =>
            (x.onclick = () => {
              if (x.dataset.v === 'tira') return sv(null);
              const i = L[+x.dataset.v];
              sv(
                f.id === 'vitrine'
                  ? { n: i.name.slice(0, 60), r: i.r, ref: i.ref | 0, cls: i.cls || CH.cls }
                  : { k: i },
              );
            }),
        ),
    },
  );
}

/* ---------- porão secreto ---------- */
const POR = { w: 23, h: 17, dia: 30 },
  porHoje = () => Math.floor((RELOGIO.agora() - 3 * 36e5) / 864e5);
const porDados = () => {
    const H = houseData(),
      p = H.por || (H.por = { n: 1, a: ['11,2', '11,3', '10,3', '12,3'], b: [], d: 0, q: 0 });
    if (p.d !== porHoje()) {
      p.d = porHoje();
      p.q = POR.dia;
    }
    return p;
  },
  porRng = (p, x, y) => {
    const s = Math.sin(x * 91.7 + y * 47.3 + p.n * 311.1 + (strHash(CH.id) % 977)) * 43758.5453;
    return s - Math.floor(s);
  };
/* o que tem embaixo de cada quadro (sempre o mesmo para o mesmo jogador) */
function porTem(p, x, y) {
  const e = [3 + Math.floor(porRng(p, 501, 7) * 17), 12 + Math.floor(porRng(p, 77, 503) * 3)];
  if (x === e[0] && y === e[1]) return 'escada';
  const r = porRng(p, x, y);
  return r < 0.06
    ? 'bau'
    : r < 0.09
      ? 'sala'
      : r < 0.102 && y > 6
        ? 'chefe'
        : r < 0.25
          ? 'minerio'
          : r < 0.5
            ? 'ouro'
            : '';
}
const MOB_POR = ['rei', 'minotauro_rei', 'lamia', 'gigante_gelo', 'balrog'];
function porMapa() {
  const p = porDados();
  /* antes uma sala podia abrir por cima da escada, e o subsolo ficava sem saída para baixo: ela volta a aparecer */
  for (const k of p.a) if (!p.b.includes(k) && porTem(p, ...k.split(',').map(Number)) === 'escada') p.b.push(k);
  const A0 = new Set(p.a),
    rows = [];
  for (let y = 0; y < POR.h; y++) {
    let r = '';
    for (let x = 0; x < POR.w; x++) r += A0.has(x + ',' + y) ? '.' : '#';
    rows.push(r);
  }
  rows[3] = rows[3].slice(0, 11) + 'P' + rows[3].slice(12);
  const M = buildDungeon({ id: 'porao', tema: p.n > 3 ? 'cripta' : 'mina', nome: 'Porão secreto', mapa: rows });
  M.porao = 1;
  M.exit = null;
  M.start = [11, 3];
  M.amb = [18, 12, 10, 0.5];
  M.lights = [
    { x: 11 * T + 16, y: 3 * T, r: 210, c: [255, 190, 110], f: 1 },
    ...p.b
      .map(k => k.split(',').map(Number))
      .map(([x, y]) => ({ x: x * T + 16, y: y * T, r: 90, c: [255, 210, 120], f: 1 })),
  ];
  const S = objSrc('x:escada');
  M.objs = M.objs.filter(o => 0);
  if (S) M.objs.push({ s: 'x:escada', x: 11 * T + 16 - S.r[2] / 2, y: 3 * T - S.r[3] + 6, by: 2 * T });
  for (const k of p.b) {
    const [x, y] = k.split(',').map(Number),
      [t] = [porTem(p, x, y)];
    const s = t === 'escada' ? 'x:escada_porao' : 'chest20',
      C = objSrc(s);
    if (C) {
      M.objs.push({ s, x: x * T + 16 - C.r[2] / 2, y: (y + 1) * T - 2 - C.r[3], by: (y + 1) * T });
    }
  }
  return M;
}
async function openPorao() {
  if (visSo()) return;
  const M0 = MAP;
  if (!A.theme.mina) A.theme.mina = await img('assets/dungeon/mina.webp?v=34');
  if (!A.theme.cripta) A.theme.cripta = await img('assets/dungeon/cripta.webp?v=34');
  await ensureSprites(MOB_POR.map(k => MONSTERS[k].spr));
  if (MAP !== M0 || !CH || !P || RUN) return; // saiu dali enquanto as imagens carregavam
  $set_MAP(porMapa());
  $set_MONS([]);
  $set_ALLY([]);
  $set_CORPSES([]);
  $set_ZONES([]);
  $set_NPCE([]);
  $set_CITIZ([]);
  FX.tele = [];
  makePlayer(MAP.start);
  spawnPet();
  $set_area('');
  uiMapChanged();
  sfx('door');
  banner('Porão secreto', `${porDados().n}º subsolo`);
  log(
    `Clique na terra ao lado de um lugar aberto para cavar. Você tem ${pl(porDados().q, 'escavada', 'escavadas')} hoje.`,
    'b',
  );
  porBarra();
}
function porBarra() {
  let el = $('porB');
  if (!el) {
    el = document.createElement('div');
    el.id = 'porB';
    el.className = 'frame';
    $('hud').appendChild(el);
    el.addEventListener('click', e => {
      if (e.target.dataset.p && P && !P.dead) enterOwnHouse(PORD);
    });
  }
  const on = MAP && MAP.porao;
  el.hidden = !on;
  document.body.classList.toggle('noPorao', !!on);
  {
    const h = $('houseBar');
    if (on && h) h.hidden = true;
  }
  if (on) {
    const p = porDados(),
      t = POR.w * POR.h;
    el.innerHTML = `<b>Porão · ${p.n}º subsolo</b><span>⛏ ${pls(p.q, 'Resta', 'Restam')} ${p.q} de ${POR.dia} escavadas hoje · ${Math.round((100 * p.a.length) / (17 * 13))}% aberto</span><button class="sbtn" data-p="1">Subir para casa</button>`;
  }
}
let PORD = null;
{
  const e0 = enterOwnHouse;
  $set_enterOwnHouse(function (d) {
    if (d) PORD = d;
    return e0(d || PORD || { x: 16, y: 11 });
  });
}
{
  const u0 = uiMapChanged;
  $set_uiMapChanged(function (...a) {
    const r = u0(...a);
    porBarra();
    return r;
  });
}
const porPremio = () => 60 + CH.lvl * 6;
function porCava(x, y) {
  const p = porDados(),
    k = x + ',' + y;
  if (x < 3 || y < 2 || x > POR.w - 4 || y > POR.h - 3) return log('Aqui é rocha dura.', 'w');
  if (!D4.some(([a, b]) => p.a.includes(x + a + ',' + (y + b)))) return;
  if (MONS.some(m => m.por)) return log('Derrote o chefe antes de continuar cavando!', 'w');
  if (p.q <= 0) return log('Você está cansado. Amanhã tem mais 30 escavadas.', 'w');
  p.q--;
  const abre = (a, b) => {
      const q = a + ',' + b;
      /* a sala abre a terra em volta, mas não engole a escada nem o baú que estavam ali: eles ainda têm de ser cavados */
      if ((a !== x || b !== y) && ['escada', 'bau'].includes(porTem(p, a, b))) return;
      if (a >= 3 && b >= 2 && a <= POR.w - 4 && b <= POR.h - 3 && !p.a.includes(q)) p.a.push(q);
    },
    X = x * T + 16,
    Y = y * T + 20,
    t = porTem(p, x, y);
  abre(x, y);
  sfx('mine');
  burst(X, Y, { n: 16, col: ['#6b4a2b', '#9a7a4a', '#4a3a2a'], spd: 90, life: 600, size: 5, up: 40 });
  shake(4);
  const txt = s => TX.push({ x: X, y: Y - 26, t: s, c: '#ffe08a', t0: now });
  if (t === 'ouro') {
    const v = porPremio();
    CH.gold += v;
    txt(`+${fmt(v)} ouro`);
  }
  if (t === 'minerio') {
    const m = pick(
      p.n > 3
        ? ['mitril', 'adamantita', 'cristal']
        : p.n > 1
          ? ['prata', 'ouro', 'mitril']
          : ['cobre', 'ferro', 'prata'],
    );
    CH.mats[m] = (CH.mats[m] || 0) + 2;
    txt(`+2 ${MATS[m].n}`);
  }
  if (t === 'bau') {
    p.b.push(k);
    const v = porPremio() * 14;
    CH.gold += v;
    giveGem(p.n > 2 ? 2 : 1);
    txt(`Baú! +${fmt(v)} ouro`);
    sfx('tadaa');
  }
  if (t === 'sala') {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) abre(x + a, y + b);
    txt('Uma sala escondida!');
    const v = porPremio() * 5;
    CH.gold += v;
    sfx('quest');
  }
  if (t === 'chefe') {
    for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) abre(x + a, y + b);
    setTimeout(() => porChefe(x, y), 700);
    sfx('evil');
    banner('Algo acordou…', 'você cavou fundo demais');
  }
  if (t === 'escada') {
    p.b.push(k);
    txt('Uma escada para baixo!');
    sfx('tadaa');
    log('Você achou a passagem para o próximo subsolo. Clique nela para descer.', 'y');
  }
  saveAcct();
  const q = [P.x, P.y, P.dir];
  $set_MAP(porMapa());
  P.x = P.fx = q[0];
  P.y = P.fy = q[1];
  P.dir = q[2];
  buildMiniPor();
  porBarra();
}
function buildMiniPor() {
  try {
    uiMapChanged();
  } catch (e) {}
}
function porChefe(x, y) {
  if (!MAP || !MAP.porao) return;
  const p = porDados(),
    key = MOB_POR[Math.min(4, p.n - 1)],
    M = MONSTERS[key],
    s = monStats(key, CH.lvl, true, null, 0.55);
  const m = ent({
    kind: 'm',
    key,
    M: { ...M, boss: M.boss || [] },
    x,
    y,
    lvl: CH.lvl,
    boss: 1,
    por: 1,
    hp: s.mhp,
    mhp: s.mhp,
    atk: s.atk,
    def: s.def,
    gold: 0,
    xp: s.xp * 0.5,
    spr: monSprite(M),
    scale: M.scale || 1.4,
    aura: M.tint || '#ff4d4d',
    anim: 'slash',
    home: { x, y },
    lastStep: now,
    lastAtk: now + 900,
    slow: 0,
    dots: [],
    bossT: (M.boss || []).map(b => now + b.every),
    dir: 0,
  });
  MONS.push(m);
  P.tgt = m;
  P.follow = true;
  const [X, Y] = efeet(m);
  boom(X, Y - 20, 'vinganca', 'caveira', 'luz', 2.2);
  shake(14);
  flash('#ff2020', 0.3);
  sfx('boss');
  banner(M.n, 'chefe escondido do porão');
}
{
  const k0 = killMon;
  $set_killMon(function (m) {
    if (!m || !m.por) return k0(m);
    $set_MONS(MONS.filter(q => q !== m));
    CORPSES.push({ ...m, deadT: now, moving: false });
    if (P.tgt === m) P.tgt = null;
    CH.kills++;
    gainXp(m.xp);
    const v = porPremio() * 40;
    CH.gold += v;
    giveGem(3);
    log(`${m.M.n} caiu! Você ganhou ${fmt(v)} ouro e uma gema.`, 'loot', '#ffd166');
    sfx('tadaa');
    flash('#ffe08a', 0.3);
    saveAcct();
  });
}
{
  const d0 = playerDie;
  $set_playerDie(function (m) {
    if (MAP && MAP.porao) {
      P.dead = true;
      P.deadT = now;
      P.hp = 0;
      P.tgt = null;
      uiDead(true);
      const p0 = P;
      setTimeout(() => {
        uiDead(false);
        if (!P || P !== p0) return; // já saiu dali ou trocou de personagem
        P.dead = false;
        P.deadT = 0;
        enterOwnHouse(PORD);
        P.hp = STATS.mhp;
        P.mp = STATS.mmp;
        log('O chefe do porão voltou para a toca. Cave de novo para achar outro.', 'w');
      }, 2400);
      return;
    }
    return d0(m);
  });
}
cv.addEventListener(
  'pointerdown',
  e => {
    if (!MAP || !MAP.porao || !P || P.dead || !uiPlaying()) return;
    const [x, y] = yQuadro(e),
      p = porDados(),
      k = x + ',' + y;
    if (p.b.includes(k) && porTem(p, x, y) === 'escada') {
      e.stopImmediatePropagation();
      if (p.n >= 5) return log('Este é o último subsolo. Você explorou tudo!', 'y');
      p.n++;
      p.a = ['11,2', '11,3', '10,3', '12,3'];
      p.b = [];
      saveAcct();
      openPorao();
      return;
    }
    if (p.a.includes(k)) {
      if (x === 11 && y <= 3) {
        e.stopImmediatePropagation();
        enterOwnHouse(PORD);
      }
      return;
    }
    e.stopImmediatePropagation();
    const perto = D4.map(([a, b]) => [x + a, y + b]).filter(([a, b]) => p.a.includes(a + ',' + b));
    if (!perto.length) return;
    if (
      perto.some(([a, b]) => Math.abs(a - P.x) + Math.abs(b - P.y) <= 1) ||
      Math.max(Math.abs(P.x - x), Math.abs(P.y - y)) <= 1
    )
      return porCava(x, y);
    $set_goal(null);
    P.path = findPath(P.x, P.y, (a, b) => perto.some(q => q[0] === a && q[1] === b));
    PORG = [x, y];
  },
  true,
);
let PORG = null;
setInterval(() => {
  if (!PORG || !MAP || !MAP.porao || !P || P.dead) {
    PORG = null;
    return;
  }
  if (P.moving || (P.path && P.path.length)) return;
  const [x, y] = PORG;
  PORG = null;
  if (Math.max(Math.abs(P.x - x), Math.abs(P.y - y)) <= 1) porCava(x, y);
}, 120);
/* alçapão dentro da casa */
{
  const u0 = uiHouseBar;
  $set_uiHouseBar(function () {
    u0();
    const el = $('houseBar');
    if (!el || el.hidden) return;
    if (VIS) {
      el.innerHTML = `<div class="hbh"><b>Casa de ${esc(VIS.ch.name)}</b><span>Você está de visita</span></div>`;
      return;
    }
    const h = el.querySelector('.hbh');
    if (h && !h.querySelector('#hbP')) {
      h.insertAdjacentHTML('beforeend', '<button class="sbtn" id="hbP">Porão secreto</button>');
      h.querySelector('#hbP').onclick = () => openPorao();
    }
  });
}

/* ---------- visitas e festa ---------- */
const VIS_N = { amigos: 'Só amigos', todos: 'Todo mundo', fechada: 'Ninguém' };
function openCasaCfg() {
  const H = houseData();
  openWin(
    'Estação e visitas',
    `<h4>Estação do ano</h4><div class="chips">${Object.entries(EST_N)
      .map(([k, n]) => `<button data-e="${k}" aria-pressed="${(H.est || 'auto') === k}">${n}</button>`)
      .join(
        '',
      )}</div><p class="mut">No inverno a neve cobre o telhado, no outono caem folhas e nas noites quentes aparecem vaga-lumes.</p><h4>Quem pode visitar</h4><div class="chips">${Object.entries(
      VIS_N,
    )
      .map(([k, n]) => `<button data-q="${k}" aria-pressed="${(H.vis || 'amigos') === k}">${n}</button>`)
      .join('')}</div><h4>Visitar um amigo</h4><div id="vsL"><p class="mut">Carregando…</p></div>`,
    {
      after: async b => {
        b.querySelectorAll('[data-e]').forEach(
          x =>
            (x.onclick = () => {
              H.est = x.dataset.e;
              saveAcct();
              openCasaCfg();
            }),
        );
        b.querySelectorAll('[data-q]').forEach(
          x =>
            (x.onclick = () => {
              H.vis = x.dataset.q;
              saveAcct();
              cloudSave(true);
              openCasaCfg();
            }),
        );
        const d = b.querySelector('#vsL');
        if (!window.ONLINE || !ACCT.online) {
          d.innerHTML = '<p class="mut">As visitas funcionam no jogo online.</p>';
          return;
        }
        try {
          const L = (await api('friends')).friends.filter(f => f.st && f.name);
          if (!d.isConnected) return;
          d.innerHTML =
            L.map(
              f => `<div class="row"><b>${esc(f.name)}</b><button class="gbtn" data-v="${f.id}">Visitar</button></div>`,
            ).join('') || '<p class="mut">Você ainda não tem amigos na lista.</p>';
          d.querySelectorAll('[data-v]').forEach(x => (x.onclick = () => visita(+x.dataset.v)));
        } catch (e) {
          d.innerHTML = '<p class="mut">Não foi possível carregar a lista.</p>';
        }
      },
    },
  );
}
async function visita(uid) {
  const eu = CH;
  if (PT || RUN || ARN || OL.pvp) return log('Termine o que está fazendo antes de visitar alguém.', 'w');
  if (!needNet()) return;
  let r;
  try {
    r = await api('casa?u=' + uid + '&eu=' + encodeURIComponent(CH.id));
  } catch (e) {
    return alertWin(e.message || 'Não foi possível visitar agora.');
  }
  if (CH !== eu || PT || RUN || ARN || OL.pvp) return; // entrou em outra coisa enquanto a casa carregava
  VIS = {
    uid,
    ch: { pets: { owned: {} }, farm: { plots: [], open: 4 }, farmA: [], ...r.casa },
    festa: r.festa || 0,
    volta: CH.city,
  };
  const F = VIS.ch.house;
  if (F) F.furn = F.furn.filter(f => Object.hasOwn(f.st ? STATIONS : FURN, f.id)); // peça que esta versão não conhece
  uiCloseAll();
  const c0 = CH.city;
  await enterCity(null, 'casa');
  CH.city = c0;
  banner(`Casa de ${VIS.ch.name}`, VIS.festa ? 'tem festa aqui!' : 'você está de visita');
  if (VIS.festa) festaBonus(VIS.festa);
}
function sairVisita() {
  VIS = null;
  enterCity(null, CH.city === 'casa' ? CIDADE_INICIAL : CH.city);
}
{
  const l0 = leaveHouse;
  $set_leaveHouse(function () {
    if (!VIS) return l0();
    const I = MAP.inside,
      dono = CH,
      c0 = CH.city;
    enterCity(I.door, 'casa').then(() => {
      dono.city = c0; // o personagem pode ter sido trocado enquanto carregava
    });
    sfx('door');
  });
}
const FESTA = { dur: 10 * 60e3, cd: 4 * 36e5 },
  festaCusto = () => 5000 + CH.lvl * 250;
/* a festa é da casa: continua se o dono recarregar a página e não vai junto para outro personagem */
const festaFim = () => (VIS ? VIS.festa : (houseData().festaT || 0) + FESTA.dur),
  temFesta = () => casaMapa() && RELOGIO.agora() < festaFim();
function openFesta() {
  const H = houseData(),
    c = festaCusto(),
    f = (H.festaT || 0) + FESTA.cd - RELOGIO.agora();
  openWin(
    'Festa em casa',
    `<p>Música, luzes e fogos por <b>10 minutos</b>. Seus amigos online recebem o convite, e todo mundo que passar por aqui ganha <b>+10% de experiência e ouro por 30 minutos</b>.</p><p>Custo: <b class="gold">${fmt(c)} ouro</b>${f > 0 ? ` · a próxima só em ${durTxt(f)}` : ''}</p><div class="acts"><button class="gbtn big" id="fsG" ${CH.gold >= c && f <= 0 && !temFesta() ? '' : 'disabled'}>Começar a festa</button></div>`,
    {
      after: b =>
        (b.querySelector('#fsG').onclick = () => {
          if (CH.gold < c || temFesta()) return;
          CH.gold -= c;
          H.festaT = RELOGIO.agora();
          if ((H.vis || 'amigos') === 'fechada') H.vis = 'amigos';
          saveAcct();
          cloudSave(true);
          if (window.ONLINE && OL.on) olSend({ t: 'hfesta' });
          uiCloseAll();
          banner('Festa em casa!', 'os convites foram enviados');
          festaBonus(festaFim());
          uiYard();
        }),
    },
  );
}
let festaJa = '';
function festaBonus(f) {
  const k = CH.id + f;
  if (festaJa === k) return;
  festaJa = k;
  CH.buffs = CH.buffs.filter(q => q.n !== 'Festa');
  CH.buffs.push({ n: 'Festa', b: { xp: 10, gold: 10 }, until: RELOGIO.agora() + 1800e3 });
  calcStats(CH);
  playMusic('noite_de_natal');
  log('Clima de festa: +10% de experiência e ouro por 30 minutos!', 'y');
  sfx('tadaa');
}
function festaLuzes(L) {
  if (!temFesta()) return;
  const [hx, hy] = yPos('casa'),
    y = (hy + 7) * T,
    C = ['#ff5a5a', '#ffd166', '#5bd06a', '#5aa0ff', '#ff7ad9'];
  L.push({
    k: y + 60,
    fn: c => {
      for (const [x0, y0, x1] of [
        [hx - 4, hy + 6, hx + 4],
        [hx + 4, hy + 6, hx + 12],
      ]) {
        c.strokeStyle = '#3a2a1a';
        c.lineWidth = 1.5;
        c.beginPath();
        for (let i = 0; i <= 12; i++) {
          const k = i / 12,
            X = (x0 + (x1 - x0) * k) * T,
            Y = y0 * T - 40 + Math.sin(k * Math.PI) * 26;
          i ? c.lineTo(X, Y) : c.moveTo(X, Y);
        }
        c.stroke();
        for (let i = 1; i < 12; i++) {
          const k = i / 12,
            X = (x0 + (x1 - x0) * k) * T,
            Y = y0 * T - 36 + Math.sin(k * Math.PI) * 26,
            q = C[i % 5];
          c.fillStyle = q;
          c.beginPath();
          c.arc(X, Y, 4, 0, 7);
          c.fill();
          if (Math.floor(now / 300 + i) % 2) {
            c.globalCompositeOperation = 'lighter';
            c.drawImage(glowTex(q), X - 16, Y - 14, 32, 28);
            c.globalCompositeOperation = 'source-over';
          }
        }
      }
    },
  });
}
setInterval(() => {
  if (!temFesta() || document.hidden) return;
  const x = camX + rnd(0.15, 0.85) * vw,
    y = camY + rnd(0.12, 0.4) * vh,
    c = pick(['#ff5a5a', '#ffd166', '#5bd06a', '#5aa0ff', '#ff7ad9', '#ffffff']);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283,
      v = rnd(70, 110);
    part({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: rnd(800, 1300),
      s0: 4,
      col: i % 3 ? c : '#ffffff',
      shape: 'spark',
      drag: 0.97,
      keep: 1,
    });
  }
  sfx('fire', 0.25);
  if (VIS) {
  }
  for (const e of CITIZ) if (Math.random() < 0.4) face(e, P);
}, 1500);
{
  const s0 = socRecv;
  $set_socRecv(function (m) {
    if (m.t === 'hfesta') {
      if (VIS && VIS.uid === m.id) {
        VIS.festa = m.ate;
        festaBonus(m.ate);
        return;
      }
      /* no meio da luta a janela tapava a tela: vira aviso no chat, como o convite de grupo */
      if (PT || RUN || ARN || OL.pvp)
        return log(`${m.from} está dando uma festa em casa! Quando terminar aqui, visite pela janela da casa.`, 'y');
      openWin(
        'Convite para festa',
        `<p><b>${esc(m.from)}</b> está dando uma festa em casa! Quem passar por lá ganha +10% de experiência e ouro por 30 minutos.</p><div class="acts"><button class="gbtn" id="hfY">Ir para a festa</button><button class="sbtn" data-x>Agora não</button></div>`,
        { after: b => (b.querySelector('#hfY').onclick = () => visita(m.id)) },
      );
      sfx('bell');
      return;
    }
    return s0(m);
  });
}

export { VIS };
