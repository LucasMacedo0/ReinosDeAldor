import '../heroi/grupo.js'; // ordem de carga
import { oficio } from '../../rede/colheita.js';
import { fmt, ri, clamp } from '../../core/util.js';
import '../../regras/itens.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { track } from '../../regras/missoes.js';
import { RARITIES, profXp } from '../../dados/itens.js';
import { FISH, RODS, BAITS } from '../../dados/peixes.js';
import '../../dados/dungeons/niveis.js';
import { now, TX, P, MAP, dt } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { FXP, ecen } from '../../motor/efeitos/particulas.js';
import { face } from '../mundo/mapas.js';
import { giveGem } from '../heroi/saque.js';
import { storyEvent } from '../heroi/historia.js';
import { gameHour } from '../mundo/clima.js';
import { log } from '../../interface/base.js';
import { uiFishing } from '../../interface/janelas/pesca.js';
import { tpEv } from '../temporada/avisos.js';
/* =====================================================================
   PESCARIA — escolhe o peixe e roda o minigame (a tela fica em ui/fishing.js).
   Minigame: segure (clique, toque ou Espaço) para subir a barra verde e
   mantenha o peixe dentro dela até encher o progresso.
   ===================================================================== */
let FISHG = null; // estado do minigame atual
const RW = [60, 28, 12, 5, 1.6, 0.4];
function fishLuck() {
  const r = RODS[CH.rod || 0],
    b = CH.bait && CH.bait.n > 0 ? BAITS.find(x => x.id === CH.bait.id) : null;
  return r.sorte + (b ? b.sorte : 0) + CH.prof.pesca.l * 0.5;
}
function isNight() {
  const h = gameHour();
  return h >= 19 || h < 5;
}
function fishPool(city) {
  const lv = CH.prof.pesca.l;
  return FISH.filter(
    f => (f.onde.includes(city) || f.onde.includes('todas')) && lv >= f.lvl && (!f.noite || isNight()),
  );
}
function pickFish(city) {
  const L = fishLuck(),
    pool = fishPool(city);
  if (!pool.length) return FISH[0];
  const w = pool.map(f => (f.lixo ? 6 : f.tesouro ? 1.2 * (1 + L / 200) : RW[f.r] * (f.r >= 2 ? 1 + L / 100 : 1)));
  let t = w.reduce((a, b) => a + b) * Math.random();
  for (let i = 0; i < pool.length; i++) {
    t -= w[i];
    if (t <= 0) return pool[i];
  }
  return pool[0];
}
function startFishing(node) {
  if (!P || P.dead || FISHG) return;
  face(P, node);
  P.atkT = now;
  P.gather = null;
  const f = pickFish(MAP.id || 'aurora'),
    rod = RODS[CH.rod || 0];
  FISHG = {
    sorte: fishLuck(), // a isca é gasta agora: a última também conta
    node,
    f,
    map: MAP,
    ch: CH,
    st: 'cast',
    t0: now,
    wait: 1200 + Math.random() * 2800,
    fy: 0.5,
    fv: 0,
    tgt: 0.5,
    zy: 0.5,
    zv: 0,
    zone: rod.zona,
    prog: 0.3,
    hold: false,
    nextMove: 0,
  };
  /* quem decide o peixe é o servidor: a resposta chega antes da fisgada. O sorteado aqui só segura o lugar */
  if (window.ONLINE) {
    const g = FISHG;
    g.espera = 1;
    oficio(
      'isca',
      { cid: MAP.id || 'aurora', sorte: g.sorte, noite: isNight() ? 1 : 0 },
      d => {
        g.f = g.f.ev ? g.f : FISH.find(q => q.id === d.peixe) || g.f;
        g.espera = 0;
      },
      {
        falhou: () => {
          if (FISHG !== g || g.f.ev) return;
          log('Sem conexão com o servidor: a pescaria parou.', 'w');
          endFishing();
        },
      },
    );
  }
  if (CH.bait && CH.bait.n > 0) {
    CH.bait.n--;
    if (!CH.bait.n) log('Suas iscas acabaram.', 'w');
  }
  sfx('fishing');
  uiFishing(true);
}
function updFishing() {
  const g = FISHG;
  if (!g) return;
  if (g.map !== MAP || g.ch !== CH || P.dead) return endFishing(); // trocou de lugar ou de personagem: a linha fica para trás
  const k = dt / 1000;
  if (g.st === 'cast') {
    if (now - g.t0 > g.wait && (!g.espera || g.f.ev)) {
      g.st = 'reel';
      g.t0 = now;
      sfx('splash');
      uiFishing(true);
    }
    return;
  }
  if (g.st !== 'reel') return;
  const f = g.f,
    diff = 0.55 + f.vel * 0.5;
  if (now > g.nextMove) {
    g.tgt = clamp(g.fy + (Math.random() - 0.5) * (0.4 + f.pulo * 1.1), 0.04, 0.96);
    g.nextMove = now + (900 - f.vel * 250) * (0.5 + Math.random());
  }
  g.fv += (g.tgt - g.fy) * 6 * diff * k;
  g.fv *= Math.pow(0.08, k);
  g.fy = clamp(g.fy + g.fv * k * 3, 0, 1);
  g.zv += (g.hold ? -2.6 : 2.2) * k;
  g.zv *= Math.pow(0.25, k);
  g.zy += g.zv * k;
  if (g.zy < g.zone / 2) {
    g.zy = g.zone / 2;
    g.zv = Math.max(0, g.zv) * -0.3;
  }
  if (g.zy > 1 - g.zone / 2) {
    g.zy = 1 - g.zone / 2;
    g.zv = Math.min(0, g.zv) * -0.3;
  }
  const inside = Math.abs(g.fy - g.zy) < g.zone / 2;
  g.inside = inside;
  g.prog = clamp(g.prog + (inside ? 0.28 : -0.22 * (1 + f.r * 0.08)) * k, 0, 1);
  if (g.prog >= 1) catchFish();
  else if (g.prog <= 0) {
    g.st = 'lost';
    g.t0 = now;
    log('O peixe escapou!', 'r');
    uiFishing(true);
  }
}
function catchFish() {
  const g = FISHG;
  if (g.puxou) return;
  g.puxou = 1;
  g.st = 'won';
  g.t0 = now;
  oficio('pes', {}, d => FISHG === g && pescou(g, d), {
    guardado: { peixe: g.f.id, sorte: g.sorte ?? fishLuck() },
    falhou: () => FISHG === g && (log('O servidor não confirmou este peixe. Tente de novo.', 'w'), endFishing()),
  });
}
function pescou(g, d) {
  const f = g.f;
  const kg = d.kg;
  g.kg = kg;
  const rec = CH.fish[f.id] || (CH.fish[f.id] = { n: 0, best: 0, have: 0 });
  rec.n++;
  g.record = kg > rec.best && rec.n > 1;
  if (kg > rec.best) rec.best = kg;
  if (f.tesouro) {
    g.extra = `+${fmt(d.ouro)} ouro e uma gema`;
    sfx('coins');
  } else if (!f.lixo) {
    rec.have++;
  }
  const pr = CH.prof.pesca;
  pr.x += 8 + f.r * 14;
  while (pr.x >= profXp(pr.l)) {
    pr.x -= profXp(pr.l);
    pr.l++;
    log(`Pesca subiu para o nível ${pr.l}!`, 'y');
  }
  track('pesca');
  if (!f.lixo && !f.tesouro) {
    tpEv('peixe', { c: MAP.id });
    if (f.r >= 3) tpEv('peixeraro');
  }
  storyEvent('pescar', MAP.id);
  sfx(f.r >= 3 ? 'tadaa' : 'catch');
  const R = RARITIES[f.r];
  log(`Você pescou ${f.n} (${kg.toString().replace('.', ',')} kg)${g.record ? ' · NOVO RECORDE!' : ''}`, 'loot', R.c);
  const [x, y] = ecen(P);
  TX.push({ x, y: y - 50, t: f.n, c: R.c, t0: now, big: f.r >= 3 });
  if (f.r >= 2) FXP.loot(x, y + 20, R.c);
  uiFishing(true);
}
function endFishing() {
  FISHG = null;
  uiFishing(false);
  saveAcct();
}
function sellFish(id, n) {
  const f = FISH.find(x => x.id === id),
    rec = CH.fish[id];
  if (!f || !rec) return 0;
  n = Math.min(n, CH.mats[id] || 0);
  if (n <= 0) return 0;
  const avg = (f.kg[0] + f.kg[1]) / 2,
    v = Math.floor(f.preco * avg * n * (1 + CH.prof.pesca.l * 0.02));
  CH.mats[id] -= n;
  CH.gold += v;
  return v;
}

export { updFishing, startFishing, sellFish, FISHG, endFishing, catchFish, pickFish };
export function $set_FISHG(v) {
  return (FISHG = v);
}
export function $set_pickFish(v) {
  return (pickFish = v);
}
export function $set_startFishing(v) {
  return (startFishing = v);
}
export function $set_updFishing(v) {
  return (updFishing = v);
}
export function $set_catchFish(v) {
  return (catchFish = v);
}
