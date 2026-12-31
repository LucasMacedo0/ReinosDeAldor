import '../interface/hud/avisos.js'; // ordem de carga
import { skinDe } from '../compartilhado/pet-skins.js';
import { SORTE, sorteChega } from '../jogo/heroi/saque.js';
import { puxado } from '../jogo/eventos/puxar.js';
import { ARREDOR } from '../jogo/eventos/arredores-estado.js';
import { esc, fmt, cheb, pl } from '../core/util.js';
import { RELOGIO } from '../core/relogio.js';
import { STATS, calcStats, pvpFicha } from '../regras/atributos.js';
import { livroChega } from './livro.js';
import { colheChega } from './colheita.js';
import { saveAcct, CH, ADMF } from '../servicos/conta.js';
import { api, cloudFlush, cloudHalt, safeClear, CLOUD, checkVersion } from '../servicos/nuvem.js';
import { CLASSES, ALLIES } from '../dados/classes/base.js';
import { SKBY } from '../dados/classes/monge-invocador.js';
import { lsPvp, pvpPar, pvpRefl } from '../dados/balanceamento-pvp.js';
import { PETS } from '../dados/itens.js';
import { MAP, P, MONS, $set_MONS, now, TX, ALLY, $set_ALLY } from '../core/estado.js';
import { sfx } from '../motor/audio.js';
import { svRecv, fecha as svFecha } from '../jogo/eventos/sobrevivencia.js';
import { coRecv } from '../jogo/eventos/comitiva.js';
import { trRecv, fecha as trFecha } from '../jogo/eventos/traidor.js';
import { lbRecv, fecha as lbFecha } from '../jogo/eventos/labirinto.js';
import { muRecv } from '../jogo/eventos/muralha.js';
import { spr, ensureSprites } from '../motor/carregador.js';
import { effLook, defaultLook, buildLook, chLook, gearOn } from '../motor/personagem/aparencia.js';
import { armaInfo } from '../motor/personagem/armas.js';
import { rnd, ecen, FXP } from '../motor/efeitos/particulas.js';
import { PAL3 } from '../motor/efeitos/pecas.js';
import { BAS3 } from '../motor/magias/receitas.js';
import { aqueceEsp } from '../motor/efeitos/pecas-fluido.js';
import { move, ent, face } from '../jogo/mundo/mapas.js';
import { $set_playerDie, playerDie, $set_dmgMon, dmgMon, escudoSegura } from '../jogo/combate/dano.js';
import { pvpGolpe, pvpMul, curaVista, emLuta, castVisual } from '../jogo/combate/habilidades.js';
import { petForm } from '../jogo/pets/aliados.js';
import { TPEV } from '../jogo/temporada/avisos.js';
import { PET_LADO, petSprite, petKeys } from '../jogo/pets/equipamento.js';
import { entrada } from '../jogo/mundo/entradas.js';
import {
  leaveArena,
  openArena,
  $set_arTab,
  arenaRec,
  ARN,
  $set_ARN,
  AR_W,
  AR_H,
  startArena,
} from '../jogo/combate/arena.js';
import { openParty } from '../jogo/heroi/grupo.js';
import { openWin, banner, uiDead, log, uiCloseAll, ic, SCREEN } from '../interface/base.js';
import { alertWin } from '../interface/entrada/personagens.js';
import { isAdm } from '../adm/base.js';
import { netSend, $set_netSend, NET, chatMudo, showBubble, chatPush, CHAT } from '../interface/hud/chat.js';
import { gRecv } from './dungeon-grupo.js';
import { socRecv, SOC } from './social.js';
import { inspRecv, inspAvisa } from './inspecionar.js';
import { PT, openPartidas } from './partidas.js';
import { ivRecv } from '../jogo/eventos/invasao.js';
import { PTY } from '../interface/hud/arranjo.js';
import { guildaRecv } from '../interface/janelas/guilda.js';
import { atualiza, voltaLe } from '../interface/hud/barra-zoom-atualizacao.js';
import { evRecv } from '../jogo/eventos/eventos.js';
import { vitoriaFx, presRecv } from '../interface/janelas/estilo.js';
import { ondeRun } from '../adm/poderes.js';
$set_netSend(netSend$2);
/* =====================================================================
   ONLINE EM TEMPO REAL — conexão com o servidor (WebSocket /api/ws):
   · outros jogadores andando na mesma cidade (com visual, asas, pets e magias)
   · chat Local / Global / Grupo entre pessoas de verdade
   · grupo com outros jogadores (convite pelo nome ou clicando no jogador)
   · PvP 1×1 na arena, com opção de "nível igualado"
   ===================================================================== */
const OL = {
  ws: null,
  on: false,
  rp: new Map(),
  last: '',
  lastT: 0,
  party: [],
  tries: 0,
  online: 0,
  pvp: null,
  q: false,
};
const PVP_EQ_LVL = 100;
function onlineStart() {
  if (!window.ONLINE || OL.on) return;
  OL.on = true;
  olConnect();
}
function onlineStop() {
  OL.on = false;
  try {
    OL.ws && OL.ws.close();
  } catch (e) {}
  OL.ws = null;
  OL.rp.clear();
}
function olConnect() {
  if (!OL.on) return;
  const u = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/ws';
  let ws;
  try {
    ws = new WebSocket(u);
  } catch (e) {
    return setTimeout(olConnect, 5000);
  }
  OL.ws = ws;
  ws.onopen = () => {
    OL.tries = 0;
    OL.last = '';
    OL.ptT = 0; // hora da última lista do grupo nesta conexão
    olHello();
    olStatus(true);
  };
  ws.onmessage = e => {
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (er) {
      return;
    }
    try {
      olRecv(m);
    } catch (er) {
      console.error(er);
    }
  };
  ws.onclose = e => {
    if (OL.ws !== ws) return;
    OL.ws = null;
    OL.rp.clear();
    olStatus(false);
    if (OL.q) {
      OL.q = false; // a fila era da conexão que caiu
      log('A conexão caiu e você saiu da fila do PvP.', 'w');
    }
    if (OL.pvp) pvpCaiu();
    if (e.code === 4003) {
      OL.on = false;
      if (typeof cloudFlush === 'function') CLOUD.dirty = false;
      alert('Sua conta foi bloqueada.');
      location.reload();
      return;
    }
    if (e.code === 4004) {
      OL.on = false;
      alert('Você foi desconectado do servidor.');
      location.reload();
      return;
    }
    if (e.code === 4000) {
      OL.on = false;
      safeClear();
      cloudHalt(
        'Sua conta foi aberta em outro lugar',
        'Só dá para jogar em uma aba ou aparelho por vez. Seu progresso está no servidor e continua lá.',
      );
      return;
    }
    if (OL.on) setTimeout(olConnect, Math.min(15000, 1500 * ++OL.tries));
  };
}
function olSend(o) {
  if (OL.ws && OL.ws.readyState === 1) {
    try {
      OL.ws.send(JSON.stringify(o));
    } catch (e) {}
    return true;
  }
  return false;
}
function olStatus(on) {
  const el = document.getElementById('olDot');
  if (el) {
    el.dataset.on = on ? 1 : 0;
    el.title = on ? `Online · ${pl(OL.online, 'jogador', 'jogadores')}` : 'Desconectado do online';
  }
}
function olHello() {
  if (!CH) return;
  const pt = CH.pets && CH.pets.active,
    o = pt && CH.pets.owned[pt];
  let r = 0;
  if (gearOn()) for (const k in CH.eq || {}) if (CH.eq[k]) r = Math.max(r, CH.eq[k].r);
  olSend({
    t: 'hello',
    ...(ADMF.fan && isAdm() ? { fan: 1 } : {}),
    volta: voltaLe() ? 1 : 0,
    cid: CH.id,
    name: CH.name,
    cls: CH.cls,
    spec: CH.spec,
    lvl: CH.lvl,
    look: effLook(),
    cos: (CH.cosm && CH.cosm.on) || {},
    pet: o
      ? {
          id: pt,
          l: o.lvl,
          f: o.forma ?? null,
          a: o.eq && o.eq.armadura ? o.eq.armadura.r + 1 : 0,
          w: o.eq && o.eq.arma ? o.eq.arma.r + 1 : 0,
          d: o.lado || 0,
          sk: o.sk,
        }
      : null,
    r,
    w: armaInfo(),
  });
}
/* v50: nível, set, visual e pet são avisados na hora em que mudam (no máximo 1 vez por segundo, e só se mudou) */
let olSg = '',
  olSgT = 0;
function olMuda() {
  if (now - olSgT < 1000) return;
  olSgT = now;
  const id = CH.pets && CH.pets.active,
    o = id && CH.pets.owned[id],
    s =
      CH.id +
      '|' +
      CH.lvl +
      '|' +
      CH.spec +
      '|' +
      JSON.stringify(effLook()) +
      '|' +
      Object.values(CH.eq || {})
        .map(i => (i ? i.r + '.' + (i.ref | 0) : ''))
        .join('') +
      '|' +
      (o ? [id, o.lvl, o.lado, o.forma, o.sk, ...Object.values(o.eq || {}).map(q => (q ? q.r : ''))].join() : '') +
      JSON.stringify((CH.cosm && CH.cosm.on) || 0);
  if (s !== olSg) {
    const p = olSg;
    olSg = s;
    if (p) olHello();
  }
  inspAvisa();
}
/* erro pego pelo laço do jogo: vai para o servidor, para o ADM ver (no máximo 5 por visita) */
/* sorteios no servidor: o saque usa isto para mandar os pedidos (devolve false se não deu para mandar) */
SORTE.manda = o => {
  const ok = !!(OL.on && OL.ws && OL.ws.readyState === 1 && CH && !ADMF.vg);
  if (o && ok) olSend(o);
  return ok;
};
/* iscas: estes nomes não servem para nada no jogo. Só quem abre o console e tenta mudar um valor chega neles */
{
  const viu = k => {
      if (OL.ws && OL.ws.readyState === 1) olSend({ t: 'vg', k });
      return 0;
    },
    H = {};
  for (const k of ['ouro', 'gold', 'nivel', 'level', 'xp', 'vida', 'fichas', 'ataque'])
    Object.defineProperty(H, k, { enumerable: true, get: () => 1, set: () => viu('heroi.' + k) });
  for (const [k, v] of Object.entries({
    heroi: H,
    darOuro: () => viu('darOuro'),
    darItem: () => viu('darItem'),
    setNivel: () => viu('setNivel'),
    modoDeus: () => viu('modoDeus'),
  }))
    if (!(k in window)) Object.defineProperty(window, k, { value: v, enumerable: false });
}
window.olErro = e => {
  if (OL.ws && OL.ws.readyState === 1)
    olSend({
      t: 'erro',
      e,
      v: String(typeof __VERSAO__ !== 'undefined' ? __VERSAO__ : ''),
      o: (MAP && (MAP.id || MAP.kind)) || '',
    });
};
/* quanto o herói está fora do meio do quadro, em centésimos, para os outros verem ele no lugar certo (v164) */
function fora() {
  if (P.lx == null || P._x !== P.x || P._y !== P.y) return [0, 0];
  const f = v => Math.max(-50, Math.min(50, Math.round(v * 20) * 5));
  return [f(P.lx - P.x), f(P.ly - P.y)];
}
function olMap() {
  return MAP && MAP.kind === 'city' && !MAP.arena && (!MAP.inside || MAP.inside.castelo)
    ? 'c:' + (MAP.id || CH.city)
    : '';
}
/* manda a posição quando muda (e de vez em quando, para quem acabou de chegar) */
function olTick() {
  if (!OL.ws || OL.ws.readyState !== 1) return;
  if (!CH || !P || SCREEN !== 'game') {
    /* voltou para a tela de personagens: sai do mapa. Antes o herói continuava parado na cidade para os outros */
    if (!CH && OL.lastM) {
      OL.lastM = OL.last = '';
      olSend({ t: 'pos', map: '', x: 0, y: 0, dir: 0 });
    }
    return;
  }
  olMuda();
  const rr = ondeRun(),
    k = (rr || '') + '|' + olMap() + ':' + P.x + ':' + P.y + ':' + P.dir + ':' + fora();
  /* no mesmo mapa, no máximo 5 posições por segundo: o servidor junta em pacotes nesse ritmo */
  const mapa = (rr || '') + '|' + olMap();
  if (k !== OL.last && mapa === OL.lastM && now - OL.lastT < 190) return;
  if (k !== OL.last || now - OL.lastT > 25000) {
    OL.lastM = mapa;
    OL.last = k;
    OL.lastT = now;
    olSend({ t: 'pos', map: olMap(), x: P.x, y: P.y, dir: P.dir, o: fora(), ...(rr ? { r: rr } : {}) });
  }
  for (const e of OL.rp.values()) {
    if (e.moving && now - e.mt >= e.dur) e.moving = false;
    if (e.petE) olFollow(e.petE, e, 1);
    if (e.sum) {
      e.sum = e.sum.filter(q => q.end > now);
      e.sum.forEach((q, i) => olFollow(q, e, 1 + (i >> 1)));
    }
  }
  if (
    OL.pvp &&
    ARN &&
    now > ARN.start + 4000 &&
    now - (OL.pvp.rx || ARN.start) > 8000 &&
    now - (OL.pvp.claimT || 0) > 4000
  ) {
    OL.pvp.claimT = now;
    olSend({ t: 'pclaim' });
    if (!OL.pvp.warned) {
      OL.pvp.warned = 1;
      log('O oponente parou de responder. Se ele saiu, a vitória é sua.', 'w');
    }
  }
  pvpEstado();
}
/* manda posição e vida para o oponente. Usa o relógio do computador, não o do jogo: com a janela escondida ou o PC engasgando
   o relógio do jogo para, e a vida do alvo não descia na tela do outro (v51). Depois de levar um golpe, responde na hora */
function pvpEstado(ja) {
  const p = OL.pvp;
  if (!p || !p.opp || !P || !STATS) return;
  const t = performance.now(),
    falta = (ja ? 40 : 85) - (t - (p.lastS || 0));
  if (falta > 0) {
    if (ja && !p.tS)
      p.tS = setTimeout(() => {
        p.tS = 0;
        if (OL.pvp === p) pvpEstado(1);
      }, falta);
    return;
  }
  p.lastS = t;
  olSend({
    t: 'pa',
    d: { x: P.x, y: P.y, o: fora(), dir: P.dir, hp: Math.max(0, P.hp), mhp: STATS.mhp, at: P.atkT, r: p.rec || 0 },
  });
}
/* a luta começa 3 s depois do aviso, contados no relógio do computador, igual para os dois */
const lutaValendo = (folga = 0) => !!ARN && (ARN.w0 ? performance.now() >= ARN.w0 - folga : now >= ARN.start);
setInterval(olTick, 120);
const LOOKC = new Map();
function lookImg(cls, look) {
  const k = chLook(cls, look || {});
  if (!LOOKC.has(k)) {
    try {
      LOOKC.set(k, buildLook(cls, { ...defaultLook(cls), ...(look || {}) }));
    } catch (e) {
      LOOKC.set(k, null);
    }
    if (LOOKC.size > 26) LOOKC.delete(LOOKC.keys().next().value);
  }
  return LOOKC.get(k);
}
function olRemote(p) {
  if (p) {
    p.dir = p.dir & 3;
    p.r = Math.max(0, Math.min(5, p.r | 0));
    p.x |= 0;
    p.y |= 0;
  }
  if (!p || !CH || p.map !== olMap() || !p.map) {
    OL.rp.delete(p && p.id);
    return;
  }
  let e = OL.rp.get(p.id);
  const img = CLASSES[p.cls] ? lookImg(p.cls, p.look) : null;
  if (!e) {
    e = ent({
      kind: 'r',
      rid: p.id,
      x: p.x,
      y: p.y,
      dir: p.dir || 0,
      spr: { type: 'lpc', img },
      ph: Math.random() * 6,
      anim: (CLASSES[p.cls] || {}).anim || 'slash',
      hp: 1,
    });
    OL.rp.set(p.id, e);
  } else olMove(e, p.x, p.y, p.dir, p.o);
  e.name = p.name;
  e.look = p.look;
  e.lvl = p.lvl;
  e.cls = p.cls;
  e.spec = p.spec;
  e.cos = p.cos || {};
  e.gr = p.r || 0;
  e.wi = p.w || null;
  e.party = p.party;
  e.g = p.g || null;
  e.anim = (CLASSES[p.cls] || {}).anim || 'slash';
  if (img) e.spr = { type: 'lpc', img };
  const pk = p.pet ? [p.pet.id, p.pet.l, p.pet.f, p.pet.a, p.pet.w, p.pet.d, p.pet.sk].join(':') : '';
  if (e.petK !== pk) {
    e.petK = pk;
    e.petE = null;
    const d = p.pet && PETS.find(q => q.id === p.pet.id);
    if (d) {
      const o = {
          lvl: +p.pet.l || 1,
          forma: p.pet.f,
          a: p.pet.a | 0,
          w: p.pet.w | 0,
          lado: ['som', 'div'].includes(p.pet.d) ? p.pet.d : '',
          sk: skinDe(p.pet.sk) ? p.pet.sk : '',
        },
        ev = petForm(d, o);
      ensureSprites(petKeys(d, o)).then(() => {
        if (e.petK === pk && MAP)
          e.petE = ent({
            kind: 'q',
            x: e.x,
            y: Math.min(e.y + 1, MAP.H - 1),
            spr: petSprite(d, o),
            scale: o.lado ? 1.5 : 1.22 + ev * 0.13,
            lado: o.lado,
            aura: o.lado ? PET_LADO[o.lado].c : ev ? (d.cores ? d.cores[ev - 1] : '#ffd166') : null,
          });
      });
    }
  }
}
const desvio = v => Math.max(-50, Math.min(50, +v || 0)) / 100;
function olMove(e, x, y, dir, o) {
  const ox = desvio(o && o[0]),
    oy = desvio(o && o[1]),
    d = Math.max(Math.abs(x - e.x), Math.abs(y - e.y));
  if (d > 3) {
    e.x = e.fx = x;
    e.y = e.fy = y;
    e.ox = ox;
    e.oy = oy;
    e.moving = false;
    if (e.petE) {
      e.petE.x = e.petE.fx = x;
      e.petE.y = e.petE.fy = y;
    }
  } else if (d > 0 || Math.abs(ox - (e.ox || 0)) > 0.04 || Math.abs(oy - (e.oy || 0)) > 0.04) {
    /* os passos chegam a cada 200 ms: anda um pouco mais devagar que isso, para não parar entre um e outro */
    const t = now - (e.pasT || 0);
    move(e, x, y, t < 420 ? 235 : 180, ox, oy);
    e.pasT = now;
  }
  if (dir != null) e.dir = dir & 3;
}
/* pet e criaturas dos outros jogadores andam atrás do dono */
function olFollow(q, e, gap) {
  if (q.moving && now - q.mt >= q.dur) q.moving = false;
  const d = cheb(q, e);
  if (d > 5) {
    q.x = q.fx = e.x;
    q.y = q.fy = e.y;
    q.moving = false;
  } else if (!q.moving && d > gap) {
    const dx = Math.sign(e.x - q.x),
      dy = Math.sign(e.y - q.y),
      h = Math.abs(e.x - q.x) >= Math.abs(e.y - q.y);
    move(q, q.x + (h ? dx : 0), q.y + (h ? 0 : dy), d > 2 ? 105 : 145);
  }
}
function olSummon(e, s) {
  const A2 = ALLIES[s.what];
  e.sum = (e.sum || []).filter(q => q.end > now).slice(-5);
  ensureSprites([A2.spr]).then(() => {
    for (let k = 0; k < s.count; k++)
      e.sum.push(
        ent({
          kind: 'q',
          x: e.x + (k % 2 ? 1 : -1),
          y: e.y,
          spr: spr(A2.spr),
          scale: A2.scale,
          aura: A2.tint,
          end: now + s.dur,
        }),
      );
  });
}
/* manda para os outros a habilidade usada ("0" = ataque comum) */
function olAct(id, seen) {
  if (!P || !OL.on) return;
  const ts = seen.slice(0, 8).map(q => [q.x, q.y]);
  if (OL.pvp) {
    olSend({ t: 'pa', d: { act: id, ts } });
    if (!OL.pvp.duel) return;
  }
  if (OL.rp.size) olSend({ t: 'act', s: id, x: P.x, y: P.y, d: P.dir, ts });
}
function olShow(e, id, ts) {
  const L = (ts || []).map(([x, y]) => {
    const near = P && P.x === x && P.y === y ? P : [...OL.rp.values(), ...MONS].find(q => q.x === x && q.y === y);
    return near || ent({ kind: 'z', x, y, hp: 1 });
  });
  if (id === '0') {
    if (L[0]) {
      e.atkT = now;
      face(e, L[0]);
      (BAS3[e.cls] || FXP.slash)(e, L[0], null, null);
    }
    return;
  }
  const s = SKBY[id];
  if (s) castVisual(e, s, L);
}
function remotes() {
  if (!OL.on) return [];
  const L = [],
    hid = OL.pvp && OL.pvp.duel ? OL.pvp.oppSnap.id : 0;
  for (const e of OL.rp.values()) {
    if (e.rid !== hid) L.push(e);
    if (e.petE) L.push(e.petE);
    if (e.sum) for (const q of e.sum) if (q.end > now) L.push(q);
  }
  return L;
}
function olRecv(m) {
  switch (m.t) {
    case 'hora':
      RELOGIO.acerta(m);
      break;
    case 'atualiza':
      atualiza(1, 400 + Math.random() * (m.todos ? 5000 : 300));
      break;
    case 'welcome': {
      const ws0 = OL.ws;
      RELOGIO.acerta(m);
      checkVersion(m.v);
      CHAT.mudo = m.mudo || 0;
      OL.me = m.id;
      OL.online = m.online;
      olStatus(true);
      /* voltou sem grupo (passou do tempo ou o grupo acabou): a lista antiga ficava na tela */
      setTimeout(() => {
        if (OL.ptT || OL.ws !== ws0 || !OL.party.length) return;
        OL.party = [];
        OL.pl = 0;
        OL.pv = [];
      }, 3000);
      log(`Conectado ao servidor · ${pl(m.online, 'jogador online', 'jogadores online')}.`, 'b');
      break;
    }
    case 'pos': {
      const novo = m.nv && m.p && !OL.rp.has(m.p.id);
      olRemote(m.p);
      const e = novo && OL.rp.get(m.p.id);
      if (e) Promise.resolve(e.spr.img && e.spr.img.pronto).then(() => entrada(e, (m.p.look || {}).en));
      break;
    }
    case 'insp':
    case 'inspr':
    case 'inspf':
      inspRecv(m);
      break;
    case 'lv': {
      const e = OL.rp.get(m.id),
        q = (OL.party || []).find(x => x.id === m.id),
        v = PTY.v.get(m.id);
      if (q) q.lvl = m.lvl;
      if (v) v.l = m.lvl;
      if (e) {
        if (m.lvl > e.lvl && now - (e.lvT || 0) > 3000) {
          e.lvT = now;
          FXP.levelUp(e);
        }
        e.lvl = m.lvl;
      }
      break;
    }
    case 'leave':
      OL.rp.delete(m.id);
      break;
    case 'iv':
      ivRecv(m);
      break;
    case 'vt': {
      const e = OL.rp.get(m.id);
      if (e && (e.look || {}).vt) vitoriaFx(e, e.look.vt);
      break;
    }
    case 'pres':
      presRecv(m);
      break;
    case 'sv':
      svRecv(m);
      break;
    case 'co':
      coRecv(m);
      break;
    case 'tr':
      trRecv(m);
      break;
    case 'lb':
      lbRecv(m);
      break;
    case 'mu':
      muRecv(m);
      break;
    case 'foraev':
      log(
        m.k === 'erro' ? 'A partida deu um erro e foi encerrada.' : 'Você entrou em uma dungeon e saiu do evento.',
        'b',
      );
      svFecha();
      trFecha();
      lbFecha();
      break;
    case 'evt':
    case 'evx':
    case 'evfim':
    case 'evg':
      evRecv(m);
      break;
    case 'cura':
      if (P && !P.dead && !emLuta() && m.v > 0) {
        const v = Math.min(STATS.mhp - P.hp, STATS.mhp * Math.min(0.35, m.v));
        if (v > 0) {
          P.hp += v;
          curaVista(P, v);
        }
      }
      break;
    case 'tp':
    case 'tpno':
      if (TPEV.msg) TPEV.msg(m);
      break;
    case 'mtr':
      colheChega(m);
      break;
    case 'lvr':
      livroChega(m);
      break;
    case 'kr':
    case 'anr':
      sorteChega(m);
      break;
    case 'mvs': // pacote de passos do mapa (5 por segundo)
      for (const [id, x, y, d, ox, oy] of m.L || []) {
        if (id === OL.me) continue;
        const e = OL.rp.get(id);
        if (e) olMove(e, x, y, d, [ox, oy]);
        else olSend({ t: 'who', id });
      }
      break;
    case 'mv': {
      const e = OL.rp.get(m.id);
      if (e) olMove(e, m.x, m.y, m.d);
      else olSend({ t: 'who', id: m.id });
      break;
    }
    case 'act': {
      const e = OL.rp.get(m.id);
      if (e) {
        if (cheb(e, m) > 1) olMove(e, m.x, m.y, m.d);
        olShow(e, m.s, m.ts);
      } else olSend({ t: 'who', id: m.id });
      break;
    }
    case 'chat': {
      if (SOC.mute.has(m.from)) break;
      chatPush({ ch: m.ch, from: m.from, t: m.text, id: m.id });
      if (m.ch === 'local') {
        const e = OL.rp.get(m.id);
        showBubble(m.from, m.text, m.x, m.y, e);
      }
      break;
    }
    case 'note':
      log(m.text, 'b');
      break;
    case 'mudo':
      chatMudo(m);
      break;
    case 'reload':
      CLOUD.stop = false;
      safeClear();
      cloudHalt('Personagem restaurado', m.text || 'Seu personagem foi atualizado. Entre de novo para continuar.');
      break;
    case 'pinv':
      if (SOC.mute.has(m.from)) break;
      /* no meio de uma luta a janela tapava a tela e engolia as teclas */
      if (emLuta() || PT) {
        log(`${m.from} chamou você para o grupo. Quando terminar, peça outro convite.`, 'p');
        break;
      }
      openWin(
        'Convite de grupo',
        `<p><b>${esc(m.from)}</b> chamou você para o grupo.</p><div class="acts"><button class="gbtn" id="piY">Aceitar</button><button class="sbtn" data-x>Recusar</button></div>`,
        {
          after: b =>
            (b.querySelector('#piY').onclick = () => {
              olSend({ t: 'pacc', id: m.id });
              uiCloseAll();
            }),
        },
      );
      sfx('bell');
      break;
    case 'ar':
      if (ARREDOR.recebe) ARREDOR.recebe(m);
      break;
    case 'puxa':
      puxado(m);
      break;
    case 'plist':
      OL.gl = m.L || [];
      if (document.querySelector('#gpL')) openParty();
      break;
    case 'party': {
      OL.party = m.members || [];
      OL.ptT = 1;
      OL.pv = m.v || [];
      OL.pl = m.l || 0;
      if (document.querySelector('.ngp') && !document.querySelector('.ngp :focus, #pInvN:focus')) openParty();
      if (OL.party.length === 1) break;
      if (OL.party.length) log(`Grupo: ${OL.party.map(x => x.name).join(', ')}`, 'b');
      else log('Você saiu do grupo online.', 'w');
      break;
    }
    case 'pqok':
      if (typeof pvpQueued === 'function') pvpQueued(m.waiting, m.outra);
      break;
    case 'pm':
      pvpStart(m);
      break;
    case 'pa':
      pvpRemote(m.d || {});
      break;
    case 'pend':
      pvpEnd(m);
      break;
    case 'pg':
      if (typeof gRecv === 'function') gRecv(m);
      break;
    case 'gmin':
    case 'gmuda':
    case 'gconv':
      guildaRecv(m);
      break;
    default:
      if (typeof socRecv === 'function') socRecv(m);
  }
}
/* chat: no online as mensagens vão para o servidor */
function netSend$2(o) {
  if (window.ONLINE && OL.on) {
    if (o.k === 'chat') olSend({ t: 'chat', ch: o.ch, text: o.t });
    return;
  }
  try {
    NET.bc && NET.bc.postMessage({ ...o, sid: NET.id });
  } catch (e) {}
}
/* ---------------------------- PvP 1×1 ---------------------------- */
/* eq = luta balanceada (só a classe e a roda). Sem isso vale o poder real de cada um */
const pvpLiga = eq => {
  CH._pvp = eq ? 1 : 2;
  CH._eqLvl = eq ? PVP_EQ_LVL : 0;
  return calcStats(CH);
};
function pvpSnap(eq) {
  const keep = CH._eqLvl,
    kp = CH._pvp;
  const S = pvpLiga(eq);
  const o = {
    name: CH.name,
    cls: CH.cls,
    spec: CH.spec,
    lvl: CH.lvl,
    look: effLook(),
    cos: (CH.cosm && CH.cosm.on) || {},
    wi: armaInfo(),
    ...pvpFicha(S),
  };
  CH._eqLvl = keep;
  CH._pvp = kp;
  calcStats(CH);
  return o;
}
/* salva o personagem antes de pedir a luta: o servidor confere a força com o que está salvo */
async function pvpPede(o) {
  if (typeof cloudFlush === 'function')
    try {
      await Promise.race([cloudFlush(), new Promise(r => setTimeout(r, 2500))]);
    } catch (e) {}
  if (o.t === 'pq' && !OL.q) return; // cancelou enquanto salvava
  olSend({ ...o, snap: pvpSnap(!!o.eq) });
}
function pvpPanel() {
  if (!window.ONLINE) return '<p class="mut">O PvP online funciona quando o jogo está no servidor.</p>';
  return `<div class="pvpbox"><p>Lute contra outro jogador de verdade. Vitória: <b>+15</b> pontos de ranking · derrota: <b>−10</b>.</p>
    <div class="row"><div><b>Formato</b><small>Batalha 5×5 com torres e bandeira</small></div><div class="chips"><button aria-pressed="true">1×1</button><button id="pv55">5×5</button></div></div>
    ${pvpModo(CH.set.pvpEq !== false)}
    <div class="acts"><button class="gbtn big" id="pvGo">${OL.q ? 'Procurando oponente… (cancelar)' : '⚔ Procurar partida'}</button></div><p class="mut" id="pvW"></p>
    <h4>Ranking PvP</h4><div id="pvRank" class="mut">Carregando…</div></div>`;
}
function pvpBind(b) {
  if (!b.querySelector('#pvGo')) return;
  b.querySelectorAll('[data-eq]').forEach(
    x =>
      (x.onclick = () => {
        CH.set.pvpEq = x.dataset.eq === '1';
        if (OL.q) {
          OL.q = false;
          olSend({ t: 'pcancel' });
        }
        saveAcct();
        openArena();
      }),
  );
  b.querySelector('#pvGo').onclick = () => {
    if (OL.q) {
      OL.q = false;
      olSend({ t: 'pcancel' });
      openArena();
      return;
    }
    if (!OL.ws || OL.ws.readyState !== 1) {
      alertWin('Sem conexão com o servidor agora. Tente de novo em alguns segundos.');
      return;
    }
    const eq = CH.set.pvpEq !== false;
    OL.q = true;
    pvpPede({ t: 'pq', eq });
    openArena();
  };
  const b5 = b.querySelector('#pv55');
  if (b5) b5.onclick = () => openPartidas('batalha');
  api('rank')
    .then(L => {
      const el = b.querySelector('#pvRank');
      if (el)
        el.innerHTML = L.length
          ? L.map(
              (r, i) =>
                `<div class="row"><div><b>${i + 1}. ${esc(r.name || '?')}</b></div><span>${fmt(r.pts)} pts · ${r.w}V ${r.l}D</span></div>`,
            ).join('')
          : 'Ninguém lutou ainda. Seja o primeiro!';
    })
    .catch(() => {});
}
function pvpQueued(n, outra) {
  const el = document.getElementById('pvW');
  if (el)
    el.textContent = `Na fila… (${n} procurando neste modo). A partida começa assim que outro jogador entrar.${outra ? ` Tem ${outra} no outro modo.` : ''}`;
}
/* escolha do tipo de luta: usada no ranking, no duelo e no treino com bots */
const pvpModo = eq =>
  `<div class="pvmodo">${[
    [
      0,
      'crossed-swords',
      'Poder real',
      'Vale o que você montou: equipamento, roda, pet e nível. Quem montou melhor ganha até de nível maior.',
    ],
    [
      1,
      'triple-yin',
      'Balanceado',
      'Nível, equipamento e pet não contam. O que decide é a sua roda e o seu jeito de jogar.',
    ],
  ]
    .map(
      ([k, i, n, d]) =>
        `<button data-eq="${k}" aria-pressed="${!!eq === !!k}">${ic(i)}<b>${n}</b><small>${d}</small></button>`,
    )
    .join('')}</div>`;
function pvpStart(m) {
  OL.q = false;
  uiCloseAll();
  OL.pvp = { id: m.id, eq: m.eq, oppSnap: m.opp };
  pvpLiga(m.eq);
  OL.pvp.duel = !!m.duel;
  if (m.duel) {
    $set_MONS(MONS.filter(q => !q.pvp));
    $set_ARN({ pvp: OL.pvp, start: now + 3000, duel: 1, cfg: {} });
    $set_ALLY(ALLY.filter(q => q.pet));
    P.tb = [];
    P.shield = 0;
    P.cds = {};
    P.path = null;
  } else {
    startArena(1, { pvp: true, eq: m.eq });
    ARN.pvp = OL.pvp;
    ARN.bot = false;
  }
  calcStats(CH);
  P.hp = STATS.mhp;
  P.mp = STATS.mmp;
  const s = m.opp,
    side = m.side,
    [ox, oy] = m.duel ? m.at : side === 0 ? [AR_W - 6, AR_H >> 1] : [5, AR_H >> 1];
  if (side === 1 && !m.duel) {
    P.x = P.fx = AR_W - 6;
    P.dir = 2;
  }
  const e = ent({
    kind: 'm',
    pvp: 1,
    cls: s.cls,
    M: { n: s.name + ' · ' + (CLASSES[s.cls] ? CLASSES[s.cls].nome : ''), spd: 99999, range: 1, aspd: 1000 },
    x: ox,
    y: oy,
    lvl: s.lvl,
    hp: s.mhp,
    mhp: s.mhp,
    atk: 0,
    def: s.def || 0,
    xp: 0,
    gold: 0,
    spr: { type: 'lpc', img: lookImg(s.cls, s.look) },
    scale: 1,
    anim: (CLASSES[s.cls] || {}).anim || 'slash',
    dots: [],
    slow: 0,
    lastStep: 0,
    lastAtk: 0,
    dir: side === 0 ? 2 : 3,
    cos: s.cos || {},
    home: { x: ox, y: oy },
    wi: (OL.rp.get(s.id) || {}).wi || s.wi || [3, 0, 0, 0],
    look: s.look,
  });
  {
    const A0 = ARN;
    A0.w0 = performance.now() + 3000;
    for (const n of [2, 1, 0])
      setTimeout(
        () => {
          if (ARN !== A0 || !OL.pvp) return;
          if (!n) A0.start = now;
          banner(n ? String(n) : 'Lute!', n ? 'prepare-se' : '');
          if (!n) sfx('bell', 0.6);
        },
        3000 - n * 1000,
      );
  }
  if (PAL3[s.spec]) aqueceEsp(s.spec);
  MONS.push(e);
  OL.pvp.opp = e;
  banner((m.duel ? 'Duelo · ' : 'PvP · ') + s.name, (m.eq ? 'Balanceado' : 'Poder real') + ' · começa em 3 segundos');
  sfx('boss', 0.5);
}
function hurtPvp(e, hit) {
  if (ADMF.god || !(hit > 0)) return;
  const S = STATS,
    antes = P.hp,
    [x, y] = ecen(P);
  let v = pvpGolpe(hit, OL.pvp.oppSnap.atk, S.def, e.lvl, CH.lvl);
  v = Math.max(1, v - escudoSegura(P, v, 1));
  P.hp -= v;
  P.hurtT = now;
  if (!P.tgt) P.tgt = e;
  TX.push({ x: x + rnd(-6, 6), y: y - 26, t: '-' + fmt(v), c: '#ff6b6b', t0: now });
  if (S.B.refl > 0) pvpReflete(e, Math.min(v, antes));
  if (P.hp <= 0) playerDie(e);
}
/* devolve parte do que tomou. A conta da defesa e do nível é feita do outro lado, como em qualquer golpe */
function pvpReflete(e, v) {
  const h = Math.round((v * STATS.B.refl * pvpRefl(CH.spec)) / 200);
  if (h > 0) olSend({ t: 'pa', d: { hit: h } });
}
function pvpRemote(d) {
  const p = OL.pvp;
  if (!p || !p.opp) return;
  const e = p.opp;
  p.rx = now;
  if ('x' in d) {
    const dd = Math.max(Math.abs(d.x - e.x), Math.abs(d.y - e.y));
    if (dd > 3) {
      e.x = e.fx = d.x;
      e.y = e.fy = d.y;
      e.moving = false;
    } else {
      const ox = desvio(d.o && d.o[0]),
        oy = desvio(d.o && d.o[1]);
      if (dd > 0 || Math.abs(ox - (e.ox || 0)) > 0.04 || Math.abs(oy - (e.oy || 0)) > 0.04)
        move(e, d.x, d.y, 130, ox, oy);
    }
    e.dir = d.dir & 3;
  }
  if ('hp' in d) {
    /* o que eu já bati e ele ainda não contou continua descontado: a vida desce na hora e não volta */ const T0 =
      performance.now();
    p.pend = (p.pend || []).filter(q => q.i > (+d.r || 0) && T0 - q.t < 1500);
    const vida = Math.max(0, +d.hp || 0),
      q = p.pend.reduce((a, b) => a + b.v, 0);
    e.hp = vida > 0 ? Math.max(1, vida - q) : 0;
    if (d.mhp) e.mhp = +d.mhp;
  }
  if (d.at && d.at !== p.lastAt) {
    p.lastAt = d.at;
    e.atkT = now;
  }
  if ('act' in d) olShow(e, String(d.act), d.ts);
  if (d.slow) P.slowT = now + 1800;
  if (d.preso && P && now > (P.presoI || 0)) {
    P.presoT = now + 1500;
    P.presoI = now + 8000;
    P.path = null;
    TX.push({ x: ecen(P)[0], y: ecen(P)[1] - 44, t: 'Preso!', c: '#b9ec6a', t0: now });
  }
  if ('hit' in d) {
    if (d.i) p.rec = Math.max(p.rec || 0, d.i | 0);
    if (P && !P.dead && lutaValendo(500)) hurtPvp(e, +d.hit || 0);
    pvpEstado(1);
  }
}
/* dano do jogador no oponente: vai para o outro lado, que aplica na própria vida */
const dmgMon0 = dmgMon;
$set_dmgMon(function (m, amount, o = {}) {
  if (!m || !m.pvp) return dmgMon0(m, amount, o);
  if (!OL.pvp || !lutaValendo() || m.hp <= 0) return 0;
  amount = Math.max(1, amount * pvpMul() * pvpPar(CH.spec, OL.pvp.oppSnap.spec));
  const v = pvpGolpe(amount, STATS.atk, m.def, CH.lvl, m.lvl);
  const nI = (OL.pvp.nI = (OL.pvp.nI || 0) + 1);
  (OL.pvp.pend = OL.pvp.pend || []).push({ i: nI, v, t: performance.now() });
  m.hp = Math.max(1, m.hp - v);
  if (STATS.B.ls && o.ls !== false && !o.small)
    P.hp = Math.min(STATS.mhp, P.hp + (Math.min(v, m.hp + v) * lsPvp(STATS)) / 100);
  if (o.preso) olSend({ t: 'pa', d: { hit: Math.round(amount), i: nI, preso: 1 } });
  else if (m.slow > now && !o.dot) olSend({ t: 'pa', d: { hit: Math.round(amount), i: nI, slow: 1 } });
  else olSend({ t: 'pa', d: { hit: Math.round(amount), i: nI } });
  m.hurtT = now;
  const [x, y] = ecen(m);
  TX.push({
    x: x + rnd(-8, 8),
    y: y - 20,
    t: o.crit ? fmt(v) + '!' : fmt(v),
    c: o.crit ? '#ffe066' : o.col || '#ffffff',
    t0: now,
    big: o.crit,
    small: o.small,
  });
  return v;
});
const playerDie0 = playerDie;
$set_playerDie(function (m) {
  if (OL.pvp && ARN && ARN.pvp) {
    if (!P.dead) {
      P.hp = 0;
      P.dead = true;
      P.deadT = now;
      P.tgt = null;
      P.path = null;
      olSend({ t: 'pdead' });
    }
    return;
  }
  return playerDie0(m);
});
/* a conexão caiu no meio da luta: encerra aqui também, senão o oponente ficava preso na tela */
function pvpCaiu() {
  const du = OL.pvp.duel;
  OL.q = false;
  log('A conexão caiu e a luta terminou.', 'w');
  if (du) {
    OL.pvp = null;
    CH._eqLvl = 0;
    CH._pvp = 0;
    $set_MONS(MONS.filter(q => !q.pvp));
    $set_ARN(null);
    if (P) {
      P.dead = false;
      P.deadT = 0;
      P.tgt = null;
    }
    calcStats(CH);
  } else {
    OL.pvp = null;
    if (MAP && MAP.arena) leaveArena();
  }
}
function pvpEnd(m) {
  const p = OL.pvp;
  OL.pvp = null;
  CH._eqLvl = 0;
  CH._pvp = 0;
  calcStats(CH);
  if (m.left) log('O oponente saiu da partida. Vitória sua!', 'y');
  if (m.duel || (p && p.duel)) {
    $set_MONS(MONS.filter(q => !q.pvp));
    $set_ARN(null);
    P.dead = false;
    P.deadT = 0;
    P.tgt = null;
    P.tb = [];
    P.shield = 0;
    P.cds = {};
    calcStats(CH);
    P.hp = STATS.mhp;
    P.mp = STATS.mmp;
    uiDead(false);
    banner(m.win ? 'Você venceu o duelo!' : 'Você perdeu o duelo', p && p.oppSnap ? 'contra ' + p.oppSnap.name : '');
    sfx(m.win ? 'tadaa' : 'evil', 0.6);
    if (m.win) {
      if (CH.look.vt) {
        vitoriaFx(P, CH.look.vt);
        olSend({ t: 'vt' });
      }
    }
    CH.duels = CH.duels || { w: 0, l: 0 };
    CH.duels[m.win ? 'w' : 'l']++;
    return;
  }
  if (!ARN || !MAP || !MAP.arena) return;
  ARN.over = 1;
  if (p && p.opp) {
    p.opp.hp = m.win ? 0 : p.opp.hp;
  }
  const R = arenaRec();
  if (m.win) {
    R.w++;
    sfx('tadaa');
  } else {
    R.l++;
    sfx('evil', 0.6);
  }
  R.pts = Math.max(0, (R.pts || 0) + m.pts);
  saveAcct();
  setTimeout(
    () =>
      openWin(
        m.win ? 'Vitória no PvP!' : 'Derrota no PvP',
        `<p class="say">${m.win ? '“Você venceu um jogador de verdade!”' : '“Faz parte. Treine e volte!”'}</p><div class="ar-res"><span>Oponente <b>${esc(p && p.oppSnap ? p.oppSnap.name : '?')}</b></span><span>Pontos <b class="${m.win ? 'up' : 'down'}">${m.pts > 0 ? '+' : ''}${m.pts}</b></span></div>
    <div class="acts"><button class="gbtn" id="pvAgain">Procurar outra</button><button class="sbtn" id="pvOut">Voltar para a cidade</button></div>`,
        {
          after: b => {
            b.querySelector('#pvAgain').onclick = () => {
              leaveArena();
              setTimeout(() => {
                $set_arTab('pvp');
                openArena();
              }, 600);
            };
            b.querySelector('#pvOut').onclick = () => leaveArena();
          },
        },
      ),
    1200,
  );
}

export {
  PVP_EQ_LVL,
  OL,
  onlineStop,
  olHello,
  olSend,
  olSummon,
  olAct,
  lutaValendo,
  pvpLiga,
  pvpBind,
  pvpPanel,
  pvpModo,
  remotes,
  onlineStart,
  dmgMon0,
  olTick,
  olMap,
  pvpPede,
  pvpSnap,
  olRecv,
  pvpRemote,
  olShow,
  hurtPvp,
};
export function $set_olSend(v) {
  return (olSend = v);
}
export function $set_olMap(v) {
  return (olMap = v);
}
export function $set_olShow(v) {
  return (olShow = v);
}
export function $set_remotes(v) {
  return (remotes = v);
}
export function $set_olRecv(v) {
  return (olRecv = v);
}
export function $set_hurtPvp(v) {
  return (hurtPvp = v);
}
export function $set_pvpRemote(v) {
  return (pvpRemote = v);
}
