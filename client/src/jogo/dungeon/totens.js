import './torre-dupla.js'; // ordem de carga
import { pick, cheb } from '../../core/util.js';
import { MONSTERS } from '../../dados/monstros.js';
import { P, MAP, RUN, MONS, now, A } from '../../core/estado.js';
import { blocked } from '../mundo/mapas.js';
import { calcStats } from '../../regras/atributos.js';
import { CH } from '../../servicos/conta.js';
import { loadFloor, $set_loadFloor } from '../mundo/viagem.js';
import { makeMon, $set_makeMon } from '../combate/monstros.js';
import { objSrc } from '../../motor/desenho/objetos.js';
import { log, banner } from '../../interface/base.js';
import { OL } from '../../rede/online.js';
import { sfx } from '../../motor/audio.js';
import { SORTE } from '../heroi/saque.js';
/* =====================================================================
   TOTENS (v123) — em alguns andares das dungeons comuns nasce um totem
   parado. Quem derruba ganha um bônus curto: Fúria (ataque) ou Vento
   (velocidade de ataque e de passo). Em grupo o bônus vale para todos.
   O totem não bate, não anda e não dá ouro nem experiência.
   ===================================================================== */
const TOTENS = {
  totem_f: { nome: 'Totem da Fúria', cor: '#ff5a3a', b: { atk: 25 }, txt: '+25% de ataque por 20 segundos' },
  totem_v: {
    nome: 'Totem do Vento',
    cor: '#7fe0ff',
    b: { aspd: 25, spd: 1 },
    txt: 'ataques e passos 25% mais rápidos por 20 segundos',
  },
};
const DURA = 20000,
  CHANCE = 0.6;
for (const k in TOTENS)
  MONSTERS[k] = {
    n: TOTENS[k].nome,
    spr: 'm3:esqueleto',
    hp: 1,
    atk: 0,
    def: 0,
    xp: 0,
    gold: 0,
    spd: 9e12,
    aspd: 9e12,
    range: 1,
  };
const desenho = () => {
  const S = objSrc('x:obelisco') || (A.extra && A.extra.fantoche && { im: A.extraAtlas, r: A.extra.fantoche });
  return S ? { type: 'obj', img: S.im, r: S.r } : null;
};
const makeMon0 = makeMon;
$set_makeMon(function (key, x, y, boss) {
  const m = makeMon0(key, x, y, boss),
    t = TOTENS[key];
  if (!t) return m;
  const s = desenho();
  if (s) m.spr = s;
  Object.assign(m, {
    totem: key,
    atk: 0,
    gold: 0,
    xp: 0,
    mhp: m.mhp * 3,
    hp: m.mhp * 3,
    aura: t.cor,
    scale: 1,
    fly: false,
  });
  m.M = { ...m.M, n: t.nome };
  return m;
});
const podeTer = () =>
  !!(
    RUN &&
    MAP &&
    MAP.spawns &&
    MAP.spawns.length > 4 &&
    !RUN.d.torre &&
    !RUN.d.mina &&
    !RUN.d.portal &&
    !RUN.d.caca &&
    !RUN.d.guilda &&
    !RUN.d.evento &&
    RUN.floor % 10 &&
    !(OL.dg && OL.dg.role === 'guest')
  );
function poeTotem(k) {
  /* longe da entrada, para dar o que fazer no meio do andar */
  const L = MAP.spawns
    .filter(q => !blocked(q[0], q[1], null) && (!P || cheb({ x: q[0], y: q[1] }, P) >= 8))
    .sort((a, b) => cheb({ x: b[0], y: b[1] }, P) - cheb({ x: a[0], y: a[1] }, P));
  if (!L.length || MONS.some(m => m.totem)) return;
  const [x, y] = pick(L.slice(0, Math.max(1, L.length >> 1)));
  MONS.push(makeMon(k, x, y, false));
}
const loadFloor0 = loadFloor;
$set_loadFloor(function () {
  loadFloor0();
  if (!podeTer()) return;
  /* online quem sorteia é o servidor (60% dos andares); a resposta chega num instante */
  if (SORTE.manda && SORTE.manda({ t: 'an', d: RUN.d.id, f: RUN.floor })) return;
  if (Math.random() <= CHANCE) poeTotem(pick(Object.keys(TOTENS)));
});
SORTE.totem = m => {
  if (RUN && RUN.d.id === m.d && RUN.floor === m.f && TOTENS[m.tt] && podeTer()) poeTotem(m.tt);
};
/* caiu o totem: bônus para quem está no andar (em grupo, todos veem o mesmo totem sumir) */
let visto = null;
setInterval(() => {
  const t = RUN && MONS.find(m => m.totem && m.hp > 0);
  if (visto && !t && RUN === visto.run && RUN.floor === visto.f && P && !P.dead && now - visto.t < 1500) {
    const T = TOTENS[visto.k];
    P.tb = (P.tb || []).filter(q => q.id !== 'totem');
    P.tb.push({ id: 'totem', b: T.b, until: now + DURA });
    calcStats(CH);
    banner(T.nome, T.txt);
    log(`${T.nome} caiu: ${T.txt}.`, 'y');
    sfx('loot');
  }
  visto = t ? { run: RUN, f: RUN.floor, k: t.totem, t: now } : null;
}, 150);
