/* =====================================================================
   SALA SECRETA — alguns andares das dungeons escondem uma sala atrás de
   uma parede oca. Quem clica na parede abre a passagem: lá dentro há um
   guardião e, depois dele, um baú. O lugar sai do nome da dungeon e do
   andar, então é o mesmo para o grupo inteiro. No modo Idle ninguém acha.
   ===================================================================== */
import { oficio } from '../../rede/colheita.js';
import { T, cheb, fmt } from '../../core/util.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { OURO_DG } from '../../regras/atributos.js';
import { P, RUN, MAP, MONS, now } from '../../core/estado.js';
import { RELOGIO, sorteio } from '../../core/relogio.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { sfx } from '../../motor/audio.js';
import { flash, shake, burst } from '../../motor/efeitos/particulas.js';
import { useNode, $set_useNode } from '../../motor/controles.js';
import { buildDungeon } from '../mundo/mapas.js';
import { objSrc } from '../../motor/desenho/objetos.js';
import { loadFloor, $set_loadFloor, monLevel } from '../mundo/viagem.js';
import { seeded, FLOORS_PER } from './andares.js';
import { makeMon } from '../combate/monstros.js';
import { giveGem, dropItem } from '../heroi/saque.js';
import { petDrop } from '../pets/equipamento.js';
import { log, banner } from '../../interface/base.js';
import { uiMapChanged } from '../../interface/hud/hud.js';
import { OL } from '../../rede/online.js';
import { GDG, gGuest, gSend } from '../../rede/dungeon-grupo.js';

const CHANCE = 0.3,
  LARG = 6,
  ALT = 4;
/* procura um trecho de rocha maciça encostado num corredor ou numa sala. Devolve a porta, o retângulo e o mapa com a sala aberta */
function plano(rows, semente, M) {
  const H = rows.length,
    W = Math.max(...rows.map(r => r.length)),
    R = seeded(semente),
    ch = (x, y) => (y < 0 || y >= H || x < 0 || x >= W ? '!' : rows[y][x] || '#'),
    L = [];
  for (let y = 4; y < H - 4; y++)
    for (let x = 2; x < W - 2; x++) {
      if (ch(x, y) !== '#') continue;
      for (const s of [1, -1]) {
        if (!'.,'.includes(ch(x - s, y)) || ch(x - s, y - 1) === '#') continue;
        if (M && [-1, 0, 1].every(j => M.blk[(y + j) * M.W + x - s])) continue; // tudo tapado na frente: ninguém chegaria à parede
        const x0 = s > 0 ? x + 1 : x - LARG,
          y0 = y - 1;
        let ok = true;
        for (let b = y0 - 2; b <= y0 + ALT && ok; b++)
          for (let a = x0 - 1; a <= x0 + LARG; a++)
            if (ch(a, b) !== '#' && !(a === x - s && Math.abs(b - y) <= 3)) {
              ok = false;
              break;
            }
        /* a parede da porta tem de ser parede mesmo, em cima e embaixo */
        if (ok && ch(x, y - 1) === '#' && ch(x, y + 1) === '#') L.push({ x, y, s, x0, y0 });
      }
    }
  if (!L.length) return null;
  const q = L[Math.floor(R() * L.length)],
    g = rows.map(r => r.padEnd(W, '#').split(''));
  for (let b = q.y0; b < q.y0 + ALT; b++) for (let a = q.x0; a < q.x0 + LARG; a++) g[b][a] = '.';
  g[q.y][q.x] = '.';
  g[q.y0][q.s > 0 ? q.x0 + LARG - 1 : q.x0] = 'b';
  g[q.y0 + ALT - 1][q.s > 0 ? q.x0 + LARG - 1 : q.x0] = ',';
  return {
    porta: [q.x, q.y],
    r: [q.x0, q.y0, q.x0 + LARG - 1, q.y0 + ALT - 1],
    bau: [q.s > 0 ? q.x0 + LARG - 2 : q.x0 + 1, q.y0 + 2],
    chefe: [q.x0 + (LARG >> 1), q.y0 + 1],
    rows: g.map(r => r.join('')),
  };
}
const serve = () =>
  !!(RUN && MAP && DUNGEONS.includes(RUN.d) && !RUN.d.evento && RUN.floor > 1 && RUN.floor % FLOORS_PER !== 0);
{
  const l0 = loadFloor;
  $set_loadFloor(function () {
    l0();
    if (!serve()) return;
    const sem = `sec:${RUN.d.id}:${RUN.floor}`;
    if (sorteio('sec', RUN.d.id, RUN.floor) > CHANCE) return;
    const S = plano(RUN.fi.mapa, sem, MAP);
    if (!S) return;
    MAP.sec = S;
    MAP.nodes.push({ k: 'oca', x: S.porta[0], y: S.porta[1], lbl: 'Parede oca', tx: 'O som é diferente das outras.' });
  });
}
/* abre a passagem: monta o mesmo andar com a sala e traz só aquele pedaço */
function abre(deQuem) {
  const S = MAP.sec;
  if (!S || S.aberta) return;
  S.aberta = now;
  const M = MAP,
    N = buildDungeon({ ...RUN.d, mapa: S.rows, cav: RUN.fi.cav, andar: RUN.fi.i, deco: null }),
    [x0, y0, x1, y1] = [Math.min(S.r[0], S.porta[0]) - 1, S.r[1] - 2, Math.max(S.r[2], S.porta[0]) + 1, S.r[3] + 1],
    dentro = (px, py) => px >= x0 * T && px < (x1 + 1) * T && py >= y0 * T && py < (y1 + 2) * T,
    k = M.ground._k || 1,
    g = M.ground.getContext('2d');
  M.ground._gv = (M.ground._gv | 0) + 1;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  const [sx, sy, sw, sh] = [x0 * T * k, y0 * T * k, (x1 - x0 + 1) * T * k, (y1 - y0 + 1) * T * k];
  g.clearRect(sx, sy, sw, sh);
  g.drawImage(N.ground, sx, sy, sw, sh, sx, sy, sw, sh);
  g.restore();
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      M.blk[y * M.W + x] = N.blk[y * N.W + x];
      if (M.op) M.op[y * M.W + x] = N.op[y * N.W + x];
    }
  M.objs = M.objs.filter(o => !dentro(o.x + 8, o.by ?? o.y)).concat(N.objs.filter(o => dentro(o.x + 8, o.by ?? o.y)));
  M._fx = null;
  for (const k2 of ['lights', 'flames']) M[k2].push(...N[k2].filter(q => dentro(q.x, q.y)));
  M.nodes = M.nodes.filter(n => n.k !== 'oca');
  M.nodes.push({ k: 'bausec', x: S.bau[0], y: S.bau[1], lbl: 'Baú escondido' });
  M.objs.push(objBau(S, false));
  M.blk[S.bau[1] * M.W + S.bau[0]] = 1;
  uiMapChanged();
  const [px, py] = [S.porta[0] * T + 16, S.porta[1] * T + 16];
  burst(px, py, {
    n: 26,
    col: ['#8a8478', '#5a554c', '#c9c2b0'],
    spd: 150,
    life: 700,
    size: 7,
    shape: 'shard',
    blend: 'source-over',
    g: 320,
  });
  shake(8);
  flash('#ffffff', 0.15);
  sfx('dig');
  banner('Passagem secreta!', deQuem ? `${deQuem} achou uma parede oca` : 'A parede era oca');
  if (!gGuest()) {
    /* o guardião da sala: bem mais resistente que um monstro comum do andar */
    const m = makeMon(
      RUN.fi.monstros[Math.floor(seeded('g' + RUN.d.id + RUN.floor)() * RUN.fi.monstros.length)],
      S.chefe[0],
      S.chefe[1],
      false,
    );
    m.M = { ...m.M, n: 'Guardião Escondido' };
    m.mhp = m.hp = m.mhp * 9;
    m.atk *= 1.6;
    m.xp *= 6;
    m.gold *= 6;
    m.scale *= 1.45;
    m.aura = '#ffd166';
    m.sec = 1;
    MONS.push(m);
  }
}
function objBau(S, aberto) {
  const s = aberto ? 'x:bau_aberto' : 'x:tesouro',
    r = objSrc(s).r,
    by = (S.bau[1] + 1) * T - 2;
  return { s, x: Math.round(S.bau[0] * T + 16 - r[2] / 2), y: by - r[3], by, sec: 1 };
}
const guardiaoVivo = S =>
  MONS.some(m => m.hp > 0 && m.x >= S.r[0] - 1 && m.x <= S.r[2] + 1 && m.y >= S.r[1] - 1 && m.y <= S.r[3] + 1);
function bau() {
  const S = MAP.sec;
  if (!S || !S.aberta || S.pego) return;
  if (now - S.aberta < 1500 || guardiaoVivo(S)) return log('O guardião ainda está de pé.', 'w');
  S.pego = 1;
  /* o mesmo baú enche de novo em 30 minutos: sair e entrar no andar dava ouro, gema e item sem parar */
  const kb = RUN.d.id + ':' + RUN.floor,
    tb = RELOGIO.agora(),
    B = Object.entries(CH.secT && typeof CH.secT === 'object' ? CH.secT : {}).filter(
      q => tb - q[1] < 30 * 60e3 && q[1] <= tb,
    ),
    vazio = B.some(q => q[0] === kb);
  if (!vazio) B.push([kb, tb]);
  CH.secT = Object.fromEntries(B.slice(-60));
  MAP.nodes = MAP.nodes.filter(n => n.k !== 'bausec');
  MAP.objs = MAP.objs.filter(o => !o.sec).concat([objBau(S, true)]);
  MAP._fx = null;
  if (vazio) return log('O baú está vazio: você já pegou o que havia aqui há pouco.', 'w');
  const L = monLevel(),
    eu = { lvl: L, x: P.x, y: P.y, boss: false, scale: 1 };
  oficio(
    'sec',
    { nv: L },
    d => {
      if (RUN) RUN.gold += d.ouro;
      log(`Baú escondido: ${fmt(d.ouro)} de ouro.`, 'y');
      saveAcct();
    },
    { certo: 1, auto: 1 },
  );
  dropItem(eu, {});
  if (Math.random() < 0.5) dropItem(eu, { set: window.ONLINE ? 1 : Math.random() < 0.3 });
  sfx('loot');
  banner('Baú escondido!', 'Pouca gente passa por aqui');
  saveAcct();
}
{
  const u0 = useNode;
  $set_useNode(function (n) {
    if (n.k === 'oca') {
      if (!MAP.sec || cheb(P, n) > 1) return;
      if (OL.dg) gSend({ k: 'secreta', f: RUN.floor });
      return abre();
    }
    if (n.k === 'bausec') return bau();
    return u0(n);
  });
}
GDG.secreta = (f, nome) => RUN && RUN.floor === f && abre(nome);
/* quem passa perto ouve o vento: a dica é discreta e aparece uma vez por andar */
setInterval(() => {
  const S = MAP && MAP.sec;
  if (!S || S.aberta || S.dica || !P || !RUN || RUN.mode === 'idle') return;
  if (cheb(P, { x: S.porta[0], y: S.porta[1] }) <= 4) {
    S.dica = 1;
    log('Um vento frio sai de uma parede aqui perto…', 'b');
  }
}, 700);
