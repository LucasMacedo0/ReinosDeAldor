import './temporada.js'; // ordem de carga
/* =====================================================================
   ENCONTROS DA TEMPORADA (v128): o que aparece no mapa enquanto uma missão
   pede. Basta chegar perto. Capitães, jaulas, tesouro, caravana, cais,
   faróis, âncoras, relíquias, encomendas, o Imediato e o Almirante.
   ===================================================================== */
import { rnd, part } from '../../motor/efeitos/particulas.js';
import { TAU } from '../../motor/efeitos/pecas.js';
import { CH } from '../../servicos/conta.js';
import { now, P, MAP, MONS, NPCE, TX, RUN, $set_NPCE } from '../../core/estado.js';
import { T, cheb } from '../../core/util.js';
import { MONSTERS } from '../../dados/monstros.js';
import { monStats, OURO_DG } from '../../regras/atributos.js';
import { ent, move } from '../mundo/mapas.js';
import { findFree, monSprite, stepToward } from '../combate/monstros.js';
import { ensureSprites } from '../../motor/carregador.js';
import { objBox, objsVis, objSrc, $set_objsVis } from '../../motor/desenho/objetos.js';
import { npcSprite } from '../mundo/cidades.js';
import { rotaYde } from '../mundo/rotas.js';
import { INVS } from '../../compartilhado/invasao-motor.js';
import { OL, olSend } from '../../rede/online.js';
import { NPC_FN } from '../../interface/janelas/npc.js';
import { log, banner, SCREEN } from '../../interface/base.js';
import { sfx } from '../../motor/audio.js';
import {
  TP_CIDADES,
  TP_ENCONTROS,
  TP_PEDACOS,
  TP_PRAZO_ENTREGA,
  tpCidadeNome,
  tpFeito,
  tpMissoes,
  tpPodeComecar,
} from '../../compartilhado/temporada-regras.js';
import { estado, ativa, aviso } from './temporada.js';

const VERDE = '#6dffc0';
const feitos = new Set(); // já resolvidos nesta visita (o servidor confirma depois)

/* ---------- o que as missões de agora ainda pedem ---------- */
function precisa(s) {
  const L = tpMissoes(s),
    K = new Set();
  if (!s.d.ok && s.d.p < L.d.n) K.add(L.d.k);
  L.w.forEach((m, i) => !s.w.ok[i] && s.w.p[i] < m.n && K.add(m.k));
  /* o tesouro precisa dos pedaços do mapa, que os capitães carregam */
  if (K.has('tesouro') && (s.mp || 0) < TP_PEDACOS) K.add('capitao');
  return K;
}
/* lugar de cada coisa nas cidades, a partir da praça */
const NA_CIDADE = {
  farol: [13, -9],
  ancora: [-13, 9],
  reliquia: [10, 12],
  entrega: [5, 6],
  cais: [-11, -10],
  imediato: [-15, -5],
  almirante: [15, 8],
};
const NOME = {
  capitao: 'Capitão Afogado',
  marujo: 'Marujo preso',
  tesouro: 'Tesouro marcado',
  escolta: 'Caravana',
  cais: 'Cais em perigo',
  farol: 'Farol apagado',
  ancora: 'Âncora do navio',
  reliquia: 'Relíquia afundada',
  entrega: 'Encomendas',
  imediato: 'O Imediato',
  almirante: 'O Almirante',
};
const DESENHO = {
  capitao: 'en_bandeira',
  marujo: 'jaula',
  tesouro: 'xis',
  escolta: 'carroca',
  cais: 'en_ancora',
  farol: 'en_lanterna',
  ancora: 'en_ancora',
  reliquia: 'mv_bau',
  entrega: 'posto',
  imediato: 'en_bandeira',
  almirante: 'mv_leme',
};
const OBJ = new Map();
function objeto(nome, x, y, chave) {
  let o = OBJ.get(chave);
  const S = objSrc('q:tp_' + nome);
  if (!S) return null;
  if (!o) OBJ.set(chave, (o = { s: 'q:tp_' + nome }));
  o.s = 'q:tp_' + nome;
  o.x = x * T + 16 - S.r[2] / 2;
  o.by = (y + 1) * T - 4;
  o.y = o.by - S.r[3];
  return o;
}
let MARCAS = []; // [{E, x, y, nome, o}]
{
  const o0 = objsVis;
  $set_objsVis(function (M, x0, y0, x1, y1, list) {
    o0(M, x0, y0, x1, y1, list);
    if (M !== MAP) return;
    for (const q of MARCAS) {
      if (!q.o) continue;
      const b = objBox(q.o);
      if (b.x < x1 && b.x + b.w > x0 && b.y < y1) list.push({ k: q.o.by, o: q.o, b });
    }
  });
}

/* ponto livre perto do lugar pedido; guardado enquanto o mapa não muda */
const PONTOS = new Map();
function ponto(E) {
  const k = MAP.id + E.id;
  let p = PONTOS.get(k);
  if (p) return p;
  let x, y;
  if (MAP.rota) {
    x = E.x;
    y = Math.round(rotaYde(MAP.rota, x)) + (E.k === 'escolta' ? 0 : E.k === 'marujo' ? -5 : 4);
  } else {
    const c = (INVS[MAP.id] || {}).centro || [MAP.W >> 1, MAP.H >> 1],
      d = NA_CIDADE[E.k] || [8, 8];
    x = c[0] + d[0];
    y = c[1] + d[1];
  }
  const f = findFree(x, y);
  p = f ? { x: f[0], y: f[1] } : { x, y };
  PONTOS.set(k, p);
  return p;
}

/* ---------- piratas fantasmas ---------- */
let VIVOS = [];
function pirata(def, onde) {
  const key = def.key || 'esqueleto',
    M = MONSTERS[key],
    s = monStats(key, CH.lvl, false, null, def.forca || 1.4),
    f = findFree(onde.x + Math.round(rnd(-5, 5)), onde.y + Math.round(rnd(-4, 4)));
  if (!M || !f) return null;
  const dados = { ...M, n: def.nome, cor: '#2fbf9a', corForca: 0.6 },
    vida = s.mhp * (def.vida || 1),
    m = ent({
      kind: 'm',
      key,
      M: dados,
      x: f[0],
      y: f[1],
      lvl: CH.lvl,
      boss: false,
      tp: 1,
      hp: vida,
      mhp: vida,
      atk: s.atk,
      def: s.def,
      gold: s.gold * OURO_DG * Math.min(10, def.vida || 1),
      xp: s.xp * Math.min(10, def.vida || 1),
      spr: monSprite(dados),
      scale: (M.scale || 1) * (def.tam || 1),
      fly: M.fly,
      aura: VERDE,
      anim: 'slash',
      home: { x: f[0], y: f[1] },
      lastStep: now + Math.random() * 600,
      lastAtk: now + 1200,
      slow: 0,
      dots: [],
      bossT: null,
      dir: 0,
    });
  MONS.push(m);
  VIVOS.push(m);
  ensureSprites([M.spr]).then(() => (m.spr = monSprite(dados)));
  return m;
}
const bando = (nome, n, vida = 2, forca = 1.4) => Array.from({ length: n }, () => ({ nome, vida, forca }));
const chefe = (nome, vida, forca, tam, key) => ({ nome, vida, forca, tam, key });
const ONDAS = {
  capitao: () => [[chefe('Capitão Afogado', 9, 1.7, 1.45), ...bando('Marujo Morto', 2, 1.5)]],
  marujo: () => [bando('Carcereiro Fantasma', 3, 3, 1.5)],
  tesouro: () => [bando('Pirata Fantasma', 4, 2.5), [chefe('Guardião do Tesouro', 12, 1.8, 1.6, 'golem')]],
  cais: () => [
    bando('Invasor Afogado', 4),
    bando('Invasor Afogado', 5),
    bando('Artilheiro Morto', 5, 2.5, 1.5),
    bando('Invasor Afogado', 6, 2.5, 1.5),
    [chefe('Contramestre Afogado', 16, 1.9, 1.7), ...bando('Invasor Afogado', 3, 2.5, 1.5)],
  ],
  farol: () => [bando('Sombra do Farol', 4), bando('Sombra do Farol', 4, 2.5), bando('Sombra do Farol', 5, 2.5, 1.5)],
  ancora: () => [[chefe('Guardião da Âncora', 18, 1.9, 1.7, 'golem'), ...bando('Marujo Morto', 3, 2)]],
  reliquia: () => [bando('Saqueador de Relíquias', 6, 2.5, 1.5)],
  imediato: () => [
    bando('Tripulante Fantasma', 5, 2.5, 1.5),
    [chefe('O Imediato', 45, 2.1, 1.9), ...bando('Tripulante Fantasma', 3, 2.5)],
  ],
  almirante: () => [
    bando('Tripulante Fantasma', 6, 3, 1.6),
    [
      chefe('Capitão da Guarda', 18, 2, 1.6),
      chefe('Capitão da Guarda', 18, 2, 1.6),
      ...bando('Tripulante Fantasma', 3, 3, 1.6),
    ],
    [chefe('Almirante da Maré Negra', 110, 2.4, 2.3), ...bando('Tripulante Fantasma', 4, 3, 1.6)],
  ],
};

/* ---------- o encontro em andamento ---------- */
let A = null, // {E, mapa, t0, x, y, ondas, i, pronto, ...}
  CARGA = null; // encomenda na mão: {E, para, t0}
function limpa() {
  if (VIVOS.length) {
    const fora = new Set(VIVOS);
    for (let i = MONS.length - 1; i >= 0; i--) if (fora.has(MONS[i])) MONS.splice(i, 1);
    VIVOS = [];
  }
  if (A && A.gente) $set_NPCE(NPCE.filter(n => n !== A.gente));
  A = null;
}
const falta = () => VIVOS.filter(m => m.hp > 0 && MONS.includes(m)).length;
function onda(lista, onde) {
  VIVOS = [];
  for (const d of lista) pirata(d, onde);
  sfx('boss', 0.6);
}
function comecaNoServidor(E) {
  olSend({ t: 'tpi', id: E.id });
}
function comeca(q) {
  const { E, x, y } = q,
    s = estado(),
    erro = tpPodeComecar(s, E);
  if (erro) return log(erro, 'w');
  comecaNoServidor(E);
  A = { E, t0: now, x, y, i: 0 };
  if (E.k === 'escolta') {
    A.cx = x;
    A.cy = y;
    A.passo = 0;
    A.paradas = [300, 220, 130];
    banner('Caravana a caminho', 'Fique perto dela até Porto Coral');
    log('A caravana partiu. Ela só anda com você por perto.', 'b');
    return;
  }
  A.ondas = ONDAS[E.k]();
  onda(A.ondas[0], A);
  banner(NOME[E.k], A.ondas.length > 1 ? `Onda 1 de ${A.ondas.length}` : 'Derrote todos');
}
/* terminou: só avisa depois do tempo mínimo que o servidor exige */
function conclui() {
  if (now - A.t0 < A.E.min + 900) return;
  const E = A.E;
  aviso(E.k, { enc: E.id, E, c: MAP.id, tag: E.mapa });
  feitos.add(E.id + ':' + estado().d.n);
  sfx('tadaa');
  const texto =
    E.k === 'capitao'
      ? 'Capitão derrotado. Ele carregava um pedaço de mapa.'
      : E.k === 'marujo'
        ? 'O marujo está salvo na estrada.'
        : E.k === 'escolta'
          ? 'A caravana chegou a Porto Coral.'
          : E.k === 'tesouro'
            ? 'Você desenterrou o tesouro.'
            : `${NOME[E.k]}: feito.`;
  log(texto, 'y');
  banner('Feito!', texto);
  limpa();
}

NPC_FN.tpMarujo = ['Falar', () => log('Marujo: "Me leve até a estrada, por favor!"', 'b')];
function soltaMarujo() {
  const DEF = { id: 'tp_marujo', n: 'Marujo', r: 'Siga para a estrada', fn: 'tpMarujo', look: { cls: 'monge' } };
  A.gente = ent({ kind: 'n', ...DEF, x: A.x, y: A.y, dir: 0, spr: npcSprite(DEF), role: DEF.r });
  NPCE.push(A.gente);
  A.passoT = now;
  banner('Jaula aberta!', 'Leve o marujo até a estrada');
  log('A jaula abriu. Leve o marujo até a estrada.', 'b');
}

function passo() {
  if (P.dead) {
    log('Você caiu. O encontro terminou.', 'r');
    return limpa();
  }
  const E = A.E;
  if (E.k === 'escolta') {
    const R = MAP.rota;
    if (cheb(P, { x: A.cx, y: A.cy }) > 30) {
      log('Você deixou a caravana para trás.', 'r');
      return limpa();
    }
    if (falta()) return;
    if (A.cx <= 40) return conclui();
    if (now - A.passo < 320 || cheb(P, { x: A.cx, y: A.cy }) > 7) return;
    A.passo = now;
    A.cx--;
    A.cy = Math.round(rotaYde(R, A.cx));
    if (A.paradas.length && A.cx <= A.paradas[0]) {
      A.paradas.shift();
      onda([...bando('Saqueador Fantasma', 5, 2.5, 1.5)], { x: A.cx - 4, y: A.cy });
      banner('A caravana foi cercada!', 'Proteja a carga');
    }
    return;
  }
  if (A.gente) {
    const g = A.gente,
      ry = Math.round(rotaYde(MAP.rota, g.x));
    if (g.moving && now - g.mt >= g.dur) g.moving = false;
    if (Math.abs(g.y - ry) <= 1) return conclui();
    if (!g.moving && now - A.passoT > 240 && cheb(g, P) > 1) {
      A.passoT = now;
      if (cheb(g, P) > 12) {
        const f = findFree(P.x, P.y);
        if (f) move(g, f[0], f[1], 240);
      } else stepToward(g, P.x, P.y, 230);
    }
    return;
  }
  if (cheb(P, A) > 34) {
    log('Você se afastou. O encontro terminou.', 'w');
    return limpa();
  }
  if (falta()) return;
  if (A.i < A.ondas.length - 1) {
    A.i++;
    onda(A.ondas[A.i], A);
    banner(NOME[E.k], `Onda ${A.i + 1} de ${A.ondas.length}`);
    return;
  }
  if (E.k === 'marujo') return soltaMarujo();
  conclui();
}

/* ---------- encomendas: pega numa cidade e entrega na outra, a pé ---------- */
const destino = de => TP_CIDADES[(TP_CIDADES.indexOf(de) + 1) % TP_CIDADES.length];
function pegaCarga(q) {
  const erro = tpPodeComecar(estado(), q.E);
  if (erro) return log(erro, 'w');
  comecaNoServidor(q.E);
  CARGA = { E: q.E, para: destino(MAP.id), t0: now };
  sfx('coins');
  banner('Encomenda na mão', `Leve até ${tpCidadeNome(CARGA.para)} em 6 minutos, sem portal`);
  log(`Encomenda para ${tpCidadeNome(CARGA.para)}. Vá a pé pela estrada: em 6 minutos, sem portal.`, 'b');
}
function entregaCarga() {
  if (now - CARGA.t0 < CARGA.E.min + 900) return;
  const E = CARGA.E;
  aviso('entrega', { enc: E.id, E, c: MAP.id, tag: E.mapa });
  feitos.add(E.id + ':' + estado().d.n);
  CARGA = null;
  sfx('tadaa');
  log('Encomenda entregue no prazo.', 'y');
  banner('Entregue!', 'Encomenda no prazo');
}

/* ---------- o que aparece neste mapa ---------- */
function marcas() {
  const s = estado();
  if (!s) return [];
  const K = precisa(s),
    out = [],
    cidade = TP_CIDADES.includes(MAP.id);
  const poe = (E, p, desenho, nome, extra) => {
    const o = objeto(desenho, p.x, p.y, MAP.id + E.id + desenho);
    out.push({ E, x: p.x, y: p.y, o, nome, ...extra });
  };
  for (const E of TP_ENCONTROS) {
    if (A && A.E === E) continue;
    if (E.mapa !== MAP.id || !K.has(E.k) || tpFeito(s, E.id) >= E.vezes || feitos.has(E.id + ':' + s.d.n)) continue;
    if (E.k === 'entrega' && CARGA) continue;
    if (E.k === 'tesouro' && (s.mp || 0) < TP_PEDACOS) continue;
    if (E.k === 'escolta' && !MAP.rota) continue;
    poe(E, ponto(E), DESENHO[E.k], NOME[E.k]);
  }
  if (A && A.E.k === 'escolta') poe(A.E, { x: A.cx, y: A.cy }, 'carroca', 'Caravana', { ativo: 1 });
  else if (A && !A.gente) {
    const E = A.E;
    poe(E, A, DESENHO[E.k], NOME[E.k], { ativo: 1 });
  }
  if (CARGA && cidade && MAP.id === CARGA.para)
    poe(CARGA.E, ponto({ id: 'destino', k: 'entrega' }), 'posto', 'Entregar aqui', { destino: 1 });
  return out;
}

let dono = '',
  mapaAntes = '',
  foraAntes = '', // última cidade ou estrada
  meio = false, // estava no meio da estrada: sair dali direto para uma cidade é portal
  rotulo = 0;
setInterval(() => {
  if (SCREEN !== 'game' || !CH || !P || !MAP) return;
  if (dono !== CH.id) {
    /* outro personagem: a encomenda e o encontro eram de quem saiu */
    dono = CH.id;
    CARGA = null;
    mapaAntes = '';
  }
  if (MAP.id !== mapaAntes) {
    /* cidade direto para outra cidade é portal: a encomenda se perde. Passar por dentro de casa, taverna ou dungeon no caminho não
       esconde o portal */
    const lugar = TP_CIDADES.includes(MAP.id) || MAP.rota ? MAP.id : '',
      antes = foraAntes;
    if (lugar) foraAntes = lugar;
    if (CARGA && TP_CIDADES.includes(lugar) && (TP_CIDADES.includes(antes) ? antes !== lugar : meio)) {
      CARGA = null;
      log('Você usou um portal: a encomenda foi perdida.', 'r');
    }
    mapaAntes = MAP.id;
    PONTOS.clear();
    OBJ.clear();
    feitos.clear();
    limpa();
  }
  meio = !!MAP.rota && P.x > 14 && P.x < MAP.W - 15;
  if (CARGA && now - CARGA.t0 > TP_PRAZO_ENTREGA) {
    CARGA = null;
    log('O prazo da encomenda acabou.', 'r');
  }
  if (!ativa() || RUN || MAP.inside) {
    if (A) limpa();
    MARCAS = [];
    return;
  }
  MARCAS = marcas();
  if (A) passo();
  for (const q of MARCAS) {
    if (A || q.ativo || cheb(P, q) > 2 || P.dead) continue;
    if (q.destino) entregaCarga();
    else if (q.E.k === 'entrega') pegaCarga(q);
    else comeca(q);
    break;
  }
  /* nome em cima de cada coisa e um brilho verde, para achar de longe */
  if (now - rotulo > 1400) {
    rotulo = now;
    for (const q of MARCAS) {
      if (!q.o || cheb(P, q) > 26) continue;
      TX.push({ x: q.x * T + 16, y: q.o.y - 4, t: q.nome, c: VERDE, t0: now, small: 1 });
      for (let i = 0; i < 3; i++) {
        const a = rnd(0, TAU);
        part({
          x: q.x * T + 16 + Math.cos(a) * 14,
          y: (q.y + 1) * T - 6 + Math.sin(a) * 5,
          vx: 0,
          vy: -16,
          life: 1100,
          s0: 3,
          s1: 0.5,
          col: VERDE,
          shape: 'glow',
          a: 0.7,
        });
      }
    }
  }
}, 150);

/* para os testes: o que está no mapa agora */
