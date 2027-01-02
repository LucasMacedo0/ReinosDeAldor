/* CONFERÊNCIA DO PROGRESSO
   A luta roda no aparelho de cada um, então o servidor não acredita no resultado: calcula o MÁXIMO possível e corta o que passar.
   · Crédito: experiência e riqueza têm uma "caixinha" que enche com o tempo, no ritmo máximo do lugar onde o herói está.
     O que ele ganhou sai da caixinha; o que não couber é cortado.
   · Riqueza = ouro + fichas + itens + materiais + gemas + pets + refino. Trocar uma coisa por outra não muda a soma.
   · Força: com as regras do jogo (regras.js) o servidor sabe quanto o herói bate e aguenta. Fraco demais = não ganha ali.
   A folga é grande de propósito: jogador honesto não sente. */
import { ARM_P, PRES_T, STORY, dgConverte, evoCusto, evoDegrau, ficha, torreConfere, xpFor } from '../regras.js';
import { CHAVE, clampN, num, tem } from './conferencia/base.js';
import { chave, fixItem, itemNovo, encantou, itemVelho, itensDe } from './conferencia/itens.js';
import { bens, bensLimpa, bensVolta, mobiliada, vVara } from './conferencia/bens.js';
import { diaTxt } from '../../client/src/compartilhado/dias.js';
import { limpa } from './conferencia/limpeza.js';
import { nivelDe, xpTotal } from './conferencia/nivel.js';
import { MINA, foraMax, matador, ritmo, xpMob } from './conferencia/ritmo.js';
import { ganhos, prazos, premios } from './conferencia/prazos.js';
import { efeitos } from './conferencia/efeitos.js';
import { petLados, petPecas, petVolta } from './conferencia/pet-pecas.js';
import { miudos } from './conferencia/miudos.js';
import { pic, profTot, riqueza, vCusto, vItem, vMat, vMit, vRef } from './conferencia/valor.js';

/* v63: quatro trajes da arqueira saíram da loja e as fichas voltam uma vez só. Vale apenas para quem já tinha o traje guardado aqui; ninguém consegue colocá-lo de novo. */
const TRAJE_SAIU = { arq_arconte: 15000, arq_astral: 15000, arq_abismo: 15000, arq_monarca: 12000 };

/* v196: Fragmento Arcano sai de item desmontado, e quem compra paga bem mais do que os 20 de ouro que ele conta na riqueza. Vale de graça o que os
   itens que caíram (pela conta do servidor) e os que saíram da mochila rendem. O resto custa o preço da loja */
function fragmentos(c, ant, b, dr, veio, preco) {
  const fica = new Set(itensDe(c).map(chaveU)),
    saiu = itensDe(ant).reduce(
      (s, i) => (fica.has(chaveU(i)) ? s : s + Math.ceil(2 ** num(i.r) * (1 + num(i.ref) * 0.3))),
      0,
    ),
    B = (b.cx = b.cx && typeof b.cx === 'object' ? b.cx : {}),
    novo = veio + saiu,
    tem = Math.min((B.fr == null ? 400 : num(B.fr)) + dr * 0.01, 1e5) + novo,
    g = num((c.mats || {}).fragmento) - num((ant.mats || {}).fragmento);
  B.fr = Math.round(Math.min(Math.max(400, novo), tem - Math.max(0, Math.min(g, tem))));
  return Math.max(0, g - tem) * Math.max(0, 0.9 * preco - 20);
}
const TORRE_M = 30; // monstros por andar da Torre: pede 50, e o de chefe pode ter menos
const chaveU = i => i.uid + '|' + i.slot;

/* materiais que vieram de código: srv.cm guarda o total de cada um. O que ainda não foi visto aqui entra uma vez */
function dadosMat(b, cm) {
  const D = {},
    V = (b.cm = b.cm && typeof b.cm === 'object' ? b.cm : {});
  for (const k in cm && typeof cm === 'object' ? cm : {}) {
    const n = Math.max(0, num(cm[k]) - num(V[k]));
    if (n) D[k] = n;
    V[k] = num(cm[k]);
  }
  return D;
}
function trajeDevolve(ant, c, b) {
  const A = ant && ant.ward && Array.isArray(ant.ward.o) ? ant.ward.o : [],
    W = c.ward;
  let f = 0;
  if (W && Array.isArray(W.o)) W.o = W.o.filter(v => !tem(TRAJE_SAIU, v) || A.includes(v));
  const B = W && Array.isArray(W.o) ? W.o : [];
  for (const v in TRAJE_SAIU)
    if (A.includes(v) && !B.includes(v) && !(Array.isArray(b.td9) && b.td9.includes(v))) {
      b.td9 = [...(b.td9 || []), v]; // uma vez só, mesmo que a pessoa restaure uma cópia antiga
      f += TRAJE_SAIU[v] * 10;
    }
  return f;
}

/* compara o personagem c com o que estava guardado (ant) e corta o impossível.
   b = caixinha guardada · dt em segundos · o = { tab, ev, loc0, off, doado, cassino, ajuda, andarMax } */
export function confere(c, ant, b, now, o) {
  dgConverte(ant);
  /* marcas de versão do personagem: servem para converter uma vez só. Voltar a marca dava pontos da roda de volta de graça */
  for (const k of ['wv', 'nv46']) if (num(ant[k]) > 0) c[k] = ant[k];
  if (num(c.dv) > num(ant.dv)) c.dv = ant.dv;
  dgConverte(c);
  limpa(ant, now);
  for (const k of ['x', 'w', 'xo', 'wo', 'r4', 'r5', 'f', 'h', 'p', 'tw', 'td', 'mi', 'dv', 'gd', 'esp'])
    if (b[k] != null && !Number.isFinite(b[k])) b[k] = 0;
  if (o.loc0 && o.loc0.id === 'guilda' && !o.exped) o.loc0 = null;
  const F = [],
    L0 = Math.max(1, num(ant.lvl)),
    dr = clampN((now - (b.t || 0)) / 1000, 0, 6 * 3600),
    dt = Math.min(dr, 600) + Math.max(0, dr - 600) * 0.4, // v158: 40%, o mesmo do jogo fechado. Com 60%, guardar o salvamento por horas rendia mais que jogar
    novo = b.t == null;
  let duro = 0;
  /* v156: a classe nasce com o personagem. Trocar no salvamento dava outro herói, com o nível e os itens deste */
  if (c.cls !== ant.cls) {
    c.cls = ant.cls;
    F.push(['classe', 'classe diferente da que o personagem tem', 1]);
    duro = 1;
  }
  /* o nome também: muda-se só com o ADM. Trocar no salvamento servia para se passar por outra pessoa */
  if (!novo && ant.name && c.name !== ant.name) c.name = ant.name;
  const N = limpa(c, now);
  bensLimpa(c, ant);
  const prazo = prazos(c, ant, b, now, novo ? 0 : num(b.t));
  const f0 = ficha(ant),
    matDado = dadosMat(b, o.cm),
    mexeu = miudos(c, ant, b, now, novo ? 0 : num(b.t), clampN(o.off, 0, 12 * 3600), f0, matDado),
    E = efeitos(c, ant, b, now, o);
  if (N) {
    F.push(['item', `${N} item(ns) com atributos impossíveis`]);
    duro = 1;
  }
  f0.amigo = o.amigo;
  const fa = f0,
    loc =
      c.loc && typeof c.loc === 'object' ? { id: String(c.loc.id || '').slice(0, 30), f: c.loc.f, g: c.loc.g } : null,
    ev = o.ev || {};
  if (loc && (!CHAVE(loc.id) || (loc.id === 'guilda' && !o.exped))) loc.id = '';
  /* andar declarado: precisa do nível e de já ter chegado perto dele */
  if (loc && loc.id !== 'guilda' && !MINA(loc.id)) {
    const m = o.andarMax(loc.id, Math.max(L0, 1) * 1.1 + 8),
      best = num((ant.dung || {})[loc.id]) || 1;
    loc.f = Math.min(Math.max(1, Math.floor(num(loc.f))), m, best + 2 + dt / 10);
    if (loc.f < 1) loc.id = '';
  }
  const R = [ritmo(fa, L0, loc, o.tab, ev, o.ajuda), ritmo(fa, L0, o.loc0, o.tab, ev, o.ajuda)],
    /* v181: o que os monstros renderam está na conta do servidor (o.cl). O ritmo do lugar só vale quando ela não veio */
    CL = o.cl ? ritmo(fa, L0, null, o.tab, ev, 0) : null,
    xLugar = Math.max(R[0].x, R[1].x),
    /* v187: monstro, invasão e evento já estão na conta. De fora dela sobra só o chefe do porão. Com o ritmo inteiro, ficar parado na praça
       e escrever a experiência no salvamento rendia um nível a cada poucos minutos */
    rx = CL ? CL.x * 0.05 : xLugar,
    P = c.prof || {},
    wb =
      (CL ? (o.vig ? 1 : 4) : 150) +
      Math.min(60, num(P.pesca && P.pesca.l)) * (CL ? 0 : 2) +
      (CL ? (o.vig ? 0.01 : 0.04) : 0.5) * (L0 + 10), // missões, porão e baús do dia somam umas duas horas disto, e a sobra guardada cobre tudo de uma vez. Com 5, ficar parado na praça rendia mais que dungeon
    pr = P.min || {},
    pl = Math.min(num(pr.l) || 1, (num(((ant.prof || {}).min || {}).l) || 1) + 10),
    pk = pic(ant),
    mina = MINA(loc ? loc.id : '') ? clampN(loc.f, 1, 10) : 0;
  /* minério por segundo × preço de venda (pedreira da cidade ou camada da mina) */
  const mo =
      ((1.3 * 1000) / (2600 * Math.max(0.4, 1 - (pl - 1) * 0.01) * (1 - pk * 0.12))) *
      (1 + Math.floor(pl / 15) + Math.floor(pk / 2)),
    wm =
      mo *
      Math.max(
        vMat('carvao', L0) +
          vMat('cobre', L0) * 0.7 +
          (pl >= 4 ? vMat('ferro', L0) * 0.55 : 0) +
          (pl >= 12 ? vMat('prata', L0) * 0.18 : 0) +
          (pl >= 25 ? vMat('ouro', L0) * 0.05 : 0),
        mina ? 1.4 * (mina >= 9 ? vMat('adamantita', L0) : mina >= 6 ? vMat('mitril', L0) : vMat('ouro', L0)) : 0,
      ),
    rw = Math.max(CL ? 0 : Math.max(R[0].w, R[1].w, wm)) + wb, // com a conta do servidor, o minério de quem está jogando já vem nela
    wmFora = ant.afkMine ? wm / (mina ? 3 : 1) : 0; // mineração com o jogo fechado: só a pedreira da cidade
  /* v95: quem ficou sem internet manda depois, de uma vez, o que jogou: o limite cresce com o tempo que passou (até 6 horas) */
  const maxX = Math.max(rx * Math.max(150, dt), xpMob(L0) * 260 + 1500),
    maxW = Math.max(rw * Math.max(240, dt), 2500 * (L0 + 10) + 300e3);
  /* o ouro que não passa pela conta (missões, entrada, porão, venda de peixe) cabe em quatro horas deste ritmo por dia; depois enche devagar */
  let wbFora = 0,
    wbMais = 0;
  if (CL) {
    const dia = diaTxt(now),
      W = b.wd && b.wd.d === dia ? b.wd : (b.wd = { d: dia, s: 0 }),
      cheio = Math.min(dt, Math.max(0, 4 * 3600 - num(W.s)));
    wbMais = (o.vig ? 5 : 40) * Math.min(dt, Math.max(0, 1800 - num(W.s))); // a primeira meia hora do dia vale mais: é quando se recebe missão e entrada
    W.s = Math.round(num(W.s) + cheio);
    wbFora = wb * (dt - cheio) * 0.9;
  }
  if (novo) {
    b.x = maxX;
    b.w = maxW;
    b.r4 = 14;
    b.r5 = 2;
    b.f = 5;
    b.h = 10;
  }
  /* a caixinha cresce com o nível, mas enchia devagar: quem subia rápido e recebia as missões da semana perdia metade do ouro delas. Agora
     cada nível novo já traz a sua parte */
  if (b.lw != null && L0 > num(b.lw)) {
    b.w = num(b.w) + 400 * (L0 - num(b.lw));
    b.x = num(b.x) + 60 * Math.max(0, xpMob(L0) - xpMob(Math.max(1, num(b.lw))));
  }
  b.lw = L0;
  /* v155: o tempo dentro de um evento não rende como dungeon (o prêmio do evento chega à parte, pelos grants) */
  const ej = Array.isArray(o.ej) ? o.ej.map(num) : [0, 0],
    antes = num(b.t),
    fora =
      1 -
      (now > antes
        ? clampN(
            Math.max(0, Math.min(now, ej[1]) - Math.max(antes, ej[0])) + (ej[0] > antes ? num(ej[2]) : 0),
            0,
            now - antes,
          ) /
          (now - antes)
        : 0),
    C0 = ritmo(fa, L0, null, o.tab, ev, 0);
  b.x = Math.min(maxX, num(b.x) + (rx * fora + Math.min(rx, C0.x) * (1 - fora)) * dt);
  b.w = Math.min(maxW, num(b.w) + (rw * fora + Math.min(rw, (CL ? 0 : wm) + wb) * (1 - fora)) * dt + wbMais - wbFora);
  if (CL && !novo) b.w += ganhos(c, ant, b, now, dr) * 1.01;
  let pesoPet = 0,
    frag = 0,
    naTorre = 0;
  if (o.cl) {
    const [ep, x, w] = o.cl,
      V = Array.isArray(b.cl) && b.cl[0] === ep ? b.cl : [ep, 0, 0];
    b.x += Math.max(0, num(x) - num(V[1])) * 1.01;
    b.w += Math.max(0, num(w) - num(V[2])) * 1.01;
    pesoPet = Math.max(0, num(o.cl[3]) - num(V[3]));
    frag = Math.max(0, num(o.cl[4]) - num(V[4]));
    naTorre = Math.max(0, num(o.cl[5]) - num(V[5]));
    b.cl = [ep, num(x), num(w), num(o.cl[3]), num(o.cl[4]), num(o.cl[5]), num(o.cl[6])];
    b.kg = Math.min(1500, (b.kg == null ? 300 : num(b.kg)) + Math.max(0, num(o.cl[6]) - num(V[6]))); // monstros que o servidor viu cair e a guilda ainda não contou
  }
  /* v127: o crédito de lendário vem dos sorteios feitos no servidor (o.dr4 = total já sorteado para este personagem).
     A folga por tempo ficou 8 vezes menor: cobre só o que não passa pelo sorteio (lojas, missões, baús de NPC) */
  {
    const tot = Math.max(0, num(o.dr4)),
      ja = b.d4 == null ? tot : num(b.d4);
    b.d4 = tot;
    b.r4 = Math.min(40, num(b.r4) + Math.max(0, tot - ja) + dt / 120);
  }
  b.r5 = Math.min(Math.max(3, dt / 90), num(b.r5) + dt / 90);
  b.f = Math.min(Math.max(6, dt / 13), num(b.f) + dt / 13);
  b.h = Math.min(Math.max(10, dt / 20), num(b.h) + dt / 20);
  b.ta = num(b.t);
  b.t = now;
  /* tempo fora: 40% do ritmo, uma vez só (vem de /api/entrar) */
  const of = clampN(o.off, 0, 12 * 3600),
    fm = of ? foraMax(fa, L0, o.loc0, o.tab, ev, o.run) : null,
    /* jogo fechado: vale o ritmo do lugar em que ele ficou, e não o de dentro da conta (v187) */
    wLugar = Math.max(rw, wmFora + wb, R[0].w + wb, R[1].w + wb),
    exX = (fm ? Math.min(fm.x, xLugar * 0.5) : o.run && !o.run.on ? 0 : rx * 0.5) * of + (b.xo || 0),
    exW = (fm ? Math.min(fm.w, wLugar * 0.5) * of + fm.i : Math.max(rw, wmFora + wb) * 0.5 * of) + (b.wo || 0),
    tf0 = num((ant.torre || {}).f),
    tf1 = num((c.torre || {}).f);
  /* um andar da Torre pede 50 monstros, com 14 vivos de cada vez e 4,5 s para cada um voltar: ninguém vence em menos de uns 14 s.
     td = o mesmo para a Torre em dupla */
  for (const k of ['tw', 'td']) b[k] = Math.min(Math.max(6, dt / 12), (b[k] == null ? 6 : num(b[k])) + dt / 12);
  /* v196: cada andar pede os monstros dele, e o servidor viu cada um cair (colheita.js). Antes o andar subia sem ninguém entrar na Torre. Os dez de
     reserva são de quem ficou sem internet no meio da subida e dos andares que só têm o chefe */
  if (CL)
    b.tk = Math.min(TORRE_M * 20, (b.tk == null ? TORRE_M * 10 : num(b.tk)) + (dr * TORRE_M * 10) / 86400 + naTorre);
  const sobe =
      tf1 > tf0 && matador(fa, Math.max(1, Math.min(tf1, tf0 + b.tw) * 0.6), 1, 0)
        ? Math.min(Math.floor(b.tw), CL ? Math.floor(b.tk / TORRE_M) : 1e6)
        : 0, // sobe-se sozinho: aventureiro contratado não entra na conta
    td0 = num((ant.torre || {}).d),
    casaNova = b.mb ? 0 : mobiliada(c, ant),
    doa =
      num(b.gd) +
      num(o.doado) +
      casaNova +
      trajeDevolve(ant, c, b) +
      torreConfere(c, ant, (sobe - 4) * 2, L0, o.ajuda === 2 ? Math.floor(b.td) : 0) * 10;
  if (casaNova) b.mb = 1;
  b.tw = Math.max(0, b.tw - Math.max(0, num((c.torre || {}).f) - tf0));
  if (CL) b.tk = +Math.max(0, b.tk - TORRE_M * Math.max(0, num((c.torre || {}).f) - tf0)).toFixed(2);
  b.td = Math.max(0, b.td - Math.max(0, num((c.torre || {}).d) - td0));
  b.xo = b.wo = 0;
  if (of) {
    b.r4 = Math.min(30, b.r4 + 12);
  }
  /* andares vencidos */
  if (!c.dung || typeof c.dung !== 'object') c.dung = {};
  let mina0 = 0;
  for (const k in c.dung) {
    const m = o.andarMax(k, Math.max(1, num(c.lvl))),
      v0 = num((ant.dung || {})[k]);
    let v = Math.max(0, Math.floor(num(c.dung[k])));
    if (MINA(k)) {
      /* uma camada de cada vez: a escada fica longe e a mina tem monstros. Antes dava para já nascer na 10 */
      b.mi = Math.min(Math.max(2, dr / 15), (b.mi == null ? 1 : num(b.mi)) + dr / 15);
      c.dung[k] = Math.max(1, v0, Math.min(10, v, Math.max(1, v0) + Math.floor(b.mi)));
      b.mi -= c.dung[k] - Math.max(1, v0);
      if (c.dung[k] < v) mina0 = 1;
      continue;
    }
    if (v > v0) {
      /* v148: chegar ao andar v prova que venceu o v - 1. Antes cobrava a força do andar que ele ainda nem tinha lutado,
         e quem ganhava do chefe no limite era devolvido para ele sem parar */
      const q = ritmo(fa, L0, { id: k, f: Math.max(1, v - 1) }, o.tab, ev, o.ajuda),
        pode = Math.max(v0, q.ok ? Math.min(v, Math.floor(v0 + b.f)) : v0);
      if (v > 1 || v0) {
        if (pode < v && !(v0 === 0 && v === 1)) {
          F.push(['andar', q.ok ? `andar ${v} de ${k} rápido demais` : `andar ${v - 1} de ${k} sem força para vencer`]);
          duro = 1;
          v = Math.max(1, pode);
        }
        b.f = Math.max(0, b.f - (v - v0));
      }
    }
    if (v > m) {
      v = m;
      duro = 1;
      F.push(['andar', `andar de ${k} sem ter o nível`]);
    }
    if (v < 1) delete c.dung[k];
    else c.dung[k] = v;
  }
  /* missões da história: o prêmio entra quando o passo é cumprido */
  const st0 = ant.story || {},
    st1 = c.story && typeof c.story === 'object' ? c.story : (c.story = { c: 0, p: 0, prog: 0 });
  for (const k of ['c', 'p']) st1[k] = Math.max(0, Math.floor(num(st1[k])));
  const pos = s => {
    let n = 0;
    for (let i = 0; i < Math.min(num(s.c), STORY.length); i++) n += STORY[i].passos.length;
    return n + num(s.p);
  };
  let a0 = pos(st0),
    a1 = pos(st1),
    hist = novo ? 0 : premios(c, ant, b, now);
  const T9 = STORY.flatMap(q => q.passos.map(p => ({ ...p, L: q.lvl }))),
    pago = Math.max(num(b.hs), a0);
  /* v107: cada passo pede o nível do capítulo, o nível e o andar certos, e cada prêmio sai uma vez só */
  if (a1 > a0)
    for (let i = a0; i < Math.min(a1, T9.length); i++) {
      const p = T9[i],
        d = num((c.dung || {})[p.dungeon]),
        nv = Math.max(num(p.L), p.t === 'nivel' ? num(p.qtd) : 0);
      if (
        num(c.lvl) < nv ||
        L0 * 1.3 + 12 < nv ||
        (p.t === 'andar' && d < num(p.qtd) - 2) ||
        (p.t === 'chefe' && d < 8)
      ) {
        a1 = -1;
        break;
      }
    }
  if (a1 < a0) {
    const volta = a1 < 0;
    Object.assign(st1, { c: num(st0.c), p: num(st0.p), prog: num(st0.prog) });
    a1 = a0;
    duro = 1;
    if (volta) F.push(['histo', 'passo da história sem ter o nível ou o andar']);
  } else if (a1 - a0 > b.h) {
    Object.assign(st1, { c: num(st0.c), p: num(st0.p), prog: 0 });
    F.push(['histo', `pulou ${a1 - a0} passos da história`]);
    duro = 1;
  } else if (a1 > a0) {
    b.h -= a1 - a0;
    for (let i = Math.max(a0, pago); i < a1; i++) {
      const R9 = (T9[i] || {}).recompensa || {};
      hist += num(R9.ouro) + (R9.vara ? vVara(R9.vara) : 0);
    }
    b.hs = Math.max(pago, a1);
  }
  /* experiência */
  c.lvl = Math.max(1, Math.floor(num(c.lvl)));
  c.xp = clampN(c.xp, 0, xpFor(c.lvl));
  /* o nível nunca desce no jogo: um salvamento quebrado (ou mexido para comprar pelo preço do nível 1) não tira o que é da pessoa */
  let desceu = 0;
  if (c.lvl < L0) {
    c.lvl = L0;
    c.xp = clampN(ant.xp, 0, xpFor(L0));
    desceu = 1;
  }
  let t0 = xpTotal(ant.lvl, ant.xp),
    g = xpTotal(c.lvl, c.xp) - t0;
  /* experiência que o próprio servidor deu (arena de sobrevivência): não conta no limite; a sobra fica guardada */
  {
    const dada = num(b.xg) + num(o.xpDado),
      usa = clampN(g, 0, dada);
    b.xg = dada - usa;
    t0 += usa;
    g -= usa;
  }
  if (g > 0) {
    const pode = b.x + exX;
    if (g > pode * 1.001 + 60) {
      const [l, x] = nivelDe(t0 + pode);
      if (g > pode * 1.15 + 300)
        F.push([
          'nivel',
          `subiu do nível ${L0} para ${c.lvl} em ${Math.round(dt)} s (o possível era ${l})`,
          g > pode * 3 + xpMob(L0) * 500 ? 1 : 0, // muito além: não é arredondamento nem internet ruim
        ]);
      c.lvl = l;
      c.xp = x;
      b.x = 0;
      duro = 1;
    } else {
      const s = Math.max(0, g - exX);
      b.x = Math.max(0, b.x - s);
      if (g < exX) b.xo = Math.min(exX - g, exX) * (of || exX ? 1 : 0);
    }
  } else b.xo = exX;
  if (b.xo && !of) b.xo *= Math.exp(-dt / 600);
  /* profissões: até 80 pontos por segundo, com folga para colher tudo de uma vez */
  {
    b.p = Math.min(Math.max(9000, 80 * dt), (b.p == null ? 9000 : num(b.p)) + 80 * dt + of / 3);
    let mal = 0;
    for (const k in c.prof || {}) {
      const q = c.prof[k],
        a = (ant.prof || {})[k] || { l: 1, x: 0 };
      if (!q || typeof q !== 'object') {
        c.prof[k] = a;
        continue;
      }
      const g = profTot(q) - profTot(a);
      if (g <= 0) continue;
      if (g > b.p) {
        q.l = clampN(a.l, 1, 200) | 0;
        q.x = num(a.x);
        mal++;
      } else b.p -= g;
    }
    if (mal) {
      F.push(['prof', 'profissão subiu rápido demais']);
      duro = 1;
    }
  }
  /* v184: cada item tem um número só dele. Cópia do mesmo item no salvamento não entra: o selo da cópia também valia, e um item recém
     ganho (que não gasta o limite de riqueza) podia ser escrito dez vezes. O mesmo para peça de pet */
  if (o.selo && o.selo.cobra) {
    const quantos = (L, k) => L.reduce((M, i) => M.set(k(i), (M.get(k(i)) || 0) + 1), new Map()),
      semCopia = (ant0, k) => {
        const M = quantos(ant0, k),
          vi = new Map();
        return i => {
          if (!i || typeof i !== 'object') return true;
          const q = k(i),
            n = (vi.get(q) || 0) + 1;
          vi.set(q, n);
          return n <= Math.max(1, M.get(q) || 0) || (copias++, false);
        };
      };
    let copias = 0;
    const cabe = semCopia(itensDe(ant), i => i.uid + '|' + i.slot);
    for (const k in c.eq) if (!cabe(c.eq[k])) delete c.eq[k];
    c.inv = c.inv.filter(cabe);
    if (c.house && Array.isArray(c.house.chest)) c.house.chest = c.house.chest.filter(cabe);
    const pecas = q => [
        ...Object.values((q.pets || {}).owned || {}).flatMap(p => Object.values((p && p.eq) || {})),
        ...((q.pets || {}).itens || []),
      ],
      cabeP = semCopia(
        pecas(ant).filter(e => e && typeof e === 'object'),
        e => e.u,
      );
    if (c.pets) {
      for (const p of Object.values(c.pets.owned || {}))
        for (const k in (p && p.eq) || {}) if (!cabeP(p.eq[k])) delete p.eq[k];
      if (Array.isArray(c.pets.itens)) c.pets.itens = c.pets.itens.filter(cabeP);
    }
    if (copias) {
      F.push(['item', `${copias} cópia(s) de item no salvamento`, 1]);
      duro = 1;
    }
  }
  /* v193: o Lendário que já virou Mítico sai quando o Mítico aparece. b.mf = os que já foram gastos assim (livro.js não aceita de novo) */
  if (Array.isArray(o.mz) && o.mz.length) {
    const U = new Set(itensDe(c).map(i => i.uid)),
      foi = new Set(Array.isArray(b.mf) ? b.mf : []);
    for (const [k, filho] of o.mz) if (U.has(filho)) foi.add(k);
    b.mf = [...foi].slice(-120);
    const fica = i => !i || !(i.r === 4 && foi.has(i.uid + '|' + i.slot)) || (gastoM++, false);
    let gastoM = 0;
    for (const k in c.eq) if (!fica(c.eq[k])) delete c.eq[k];
    c.inv = c.inv.filter(fica);
    if (c.house && Array.isArray(c.house.chest)) c.house.chest = c.house.chest.filter(fica);
    if (gastoM) {
      F.push(['item', `${gastoM} Lendário(s) que já tinha(m) virado Mítico`, 1]);
      duro = 1;
    }
  }
  /* itens raros novos */
  const tinha = new Map();
  const velhos = new Map();
  for (const i of itensDe(ant)) {
    const k = chave(i);
    tinha.set(k, (tinha.get(k) || 0) + 1);
    velhos.has(k) ? velhos.get(k).push(i) : velhos.set(k, [i]);
  }
  const novos = [];
  let trocado = 0,
    encanto = 0;
  for (const i of itensDe(c)) {
    const k = chave(i),
      n = tinha.get(k) || 0;
    if (n) {
      tinha.set(k, n - 1);
      if (itemVelho(i, velhos.get(k))) trocado++;
      encanto += encantou(i, velhos.get(k)); // atributo extra novo tem preço, mesmo se o jogo não cobrou
    } else novos.push(i);
  }
  /* v180: item novo ou melhorado só com o selo do servidor. Sem selo, o melhorado volta ao que era e o novo não entra */
  if (o.selo && o.selo.cobra) {
    const S = o.selo,
      fora = new Set(),
      /* v194: item bom que já saiu do personagem (vendido, desmontado ou gasto) não volta a entrar: o selo dele continuava valendo */
      foram = new Set(Array.isArray(b.ft) ? b.ft : []);
    let voltou = 0;
    if (foram.size) for (const i of novos) if (foram.has(chaveU(i))) fora.add(i);
    for (const i of itensDe(c)) {
      if (S.ok.has(i) || fora.has(i)) continue;
      const a = (velhos.get(chave(i)) || [])[0];
      if (a) {
        const sock = i.sock;
        for (const q in i) delete i[q];
        Object.assign(i, structuredClone(a), Array.isArray(sock) ? { sock: sock.slice(0, 3) } : {});
        voltou++;
      } else fora.add(i);
    }
    if (fora.size) {
      const fica = L => (Array.isArray(L) ? L.filter(i => !fora.has(i)) : L);
      c.inv = fica(c.inv);
      if (c.house && c.house.chest) c.house.chest = fica(c.house.chest);
      for (const k in c.eq) if (fora.has(c.eq[k])) delete c.eq[k];
      for (let n = novos.length - 1; n >= 0; n--) if (fora.has(novos[n])) novos.splice(n, 1);
    }
    if (voltou || fora.size) {
      F.push([
        'item',
        `${fora.size} item(ns) que o servidor não criou e ${voltou} melhoria(s) que ele não fez`,
        fora.size + voltou > 2 ? 1 : 0,
      ]);
      duro = 1;
    }
  }
  if (trocado) F.push(['item', `${trocado} item(ns) com conjunto ou atributo diferente do que tinha(m)`]);
  /* v109: Mítico que evoluiu. É o mesmo item (uid e lugar) num degrau que o nível permite: não gasta a cota de raros e vale só o que custou */
  const evol = [];
  {
    const M = new Map();
    for (const i of itensDe(ant))
      if (i.r === 5) {
        const k = i.uid + '|' + i.slot;
        if (!M.has(k)) M.set(k, i);
      }
    for (let n = novos.length - 1; n >= 0; n--) {
      const i = novos[n],
        k = i.uid + '|' + i.slot,
        a = i.r === 5 ? M.get(k) : null;
      if (!a || !(num(i.ilvl) > num(a.ilvl))) continue;
      M.delete(k);
      novos.splice(n, 1);
      if (i.ilvl === evoDegrau(i.ilvl) && i.ilvl <= num(c.lvl)) {
        fixItem(i, num(c.lvl));
        evol.push([i, a]);
      } else {
        for (const q in i) delete i[q];
        Object.assign(i, structuredClone(a));
        duro = 1;
        F.push(['item', 'evolução de item sem ter o nível']);
      }
    }
  }
  const vTudo = i => vItem(i) + vRef(i) + vMit(i);
  let evo = 0;
  for (const [i, a] of evol)
    evo += 0.95 * vCusto(evoCusto(a.ilvl, i.ilvl)) - vTudo({ ...i, ref: a.ref, sock: a.sock }) + vTudo(a);
  /* pontos da roda que mudaram de lugar: redistribuir custa ouro (o preço da janela da roda) */
  if (c.spec === ant.spec && ant.wheel && c.wheel && typeof c.wheel === 'object')
    if (Object.keys(ant.wheel).some(k => num(c.wheel[k]) < num(ant.wheel[k])))
      evo += 0.95 * Math.round(((4 + L0 * 1.1) * 300) / 100) * 100;
  evo += E.custo;
  /* a festa em casa tem preço */
  if (num((c.house || {}).festaT) > num((ant.house || {}).festaT)) evo += 0.8 * (5000 + L0 * 250);
  let raro = 0;
  /* v163: o Mítico nasce de um Lendário do mesmo tipo, que some na forja. Sem Lendário gasto, só os que o servidor deu (código) */
  const gastos = {};
  {
    const M = new Map();
    for (const i of itensDe(c)) M.set(i.uid + '|' + i.slot, 1);
    for (const i of itensDe(ant))
      if (i.r === 4 && !M.has(i.uid + '|' + i.slot)) gastos[i.slot] = (gastos[i.slot] || 0) + 1;
  }
  let dadoM = Math.floor(num(o.doado) / 2e6);
  const nasceu = i => {
    if (gastos[i.slot] > 0) return gastos[i.slot]-- > 0;
    if (dadoM > 0) return dadoM-- > 0;
    if (b.r4 >= 1) return b.r4-- > 0; // achou o Lendário e já forjou antes de salvar
    return false;
  };
  for (const i of novos) {
    if (o.selo && o.selo.cobra && i.r < 5) {
      fixItem(i, c.lvl);
      continue;
    }
    if (i.r === 5) {
      if (b.r5 >= 1 && nasceu(i)) b.r5--;
      else {
        i.r = 3;
        raro++;
      }
    }
    if (i.r === 4) {
      if (b.r4 >= 1) b.r4--;
      else {
        i.r = 3;
        raro++;
      }
    }
    fixItem(i, c.lvl);
    if (itemNovo(i, Math.max(1, num(c.lvl)))) raro++;
  }
  if (raro) {
    F.push(['item', `${raro} item(ns) raro(s) demais em pouco tempo`]);
    duro = 1;
  }
  /* riqueza */
  let adiou = 0;
  c.gold = Math.max(0, num(c.gold));
  /* gasto na forja: o servidor anotou quanto custou. Quem não descontou paga aqui */
  if (o.selo) {
    const adia = !o.selo.chegou && b.rg != null && o.selo.rg > num(b.rg) && (b.ad == null || now - b.ad < 60e3);
    if (adia) b.ad ??= now;
    else {
      evo += 0.95 * Math.max(0, o.selo.rg - (b.rg == null ? o.selo.rg : num(b.rg)));
      evo -= o.selo.rv - (b.rv == null ? o.selo.rv : num(b.rv));
      b.rv = o.selo.rv;
      b.rg = o.selo.rg;
      if (b.ad != null) {
        adiou = 1;
        delete b.ad;
      }
    }
    /* comprado na loja: paga quando aparece */
    if (o.selo.cobra)
      for (const i of novos)
        if (Object.hasOwn(o.selo.lp, chaveU(i))) evo += 0.95 * num(o.selo.lp[chaveU(i)][0]) - vItem(i);
    if (novo || b.sl == null || o.selo.sl > num(b.sl)) b.sl = o.selo.sl;
    if (o.selo.cobra) for (const i of novos) if (o.selo.livre.has(i)) evo -= vItem(i);
    if (o.selo.cobra && c.pets) {
      const vale = e =>
        !e ||
        typeof e !== 'object' ||
        o.selo.eram.has(e.u) ||
        (o.selo.pets.has(e.u) && !petVolta(b, o.selo.pets.get(e.u)));
      if (Array.isArray(c.pets.itens) && !c.pets.itens.every(vale)) {
        c.pets.itens = c.pets.itens.filter(vale);
        duro = 1;
        F.push(['item', 'peça de pet que o servidor não criou']);
      }
      for (const q of Object.values(c.pets.owned || {}))
        for (const k in (q && q.eq) || {}) if (!vale(q.eq[k])) delete q.eq[k];
    }
  }
  if (CL && o.selo && o.selo.cobra && o.precoFrag)
    evo += fragmentos(c, ant, b, dr, frag + (of ? 2000 : 0) + num(matDado.fragmento), o.precoFrag(L0));
  let lados = petLados(c, ant);
  evo += lados;
  evo += petPecas(c, ant, b, dr, o.selo && o.selo.cobra ? o.selo.pets : null, o.selo && o.selo.lp, pesoPet);
  for (const k of ['ph', 'pm', 'fichas']) if (c[k] != null) c[k] = clampN(c[k], 0, 1e9);
  for (const q of ['mats', 'gems']) {
    if (!c[q] || typeof c[q] !== 'object') c[q] = {};
    for (const k in c[q]) c[q][k] = clampN(c[q][k], 0, 1e7);
  }
  /* dívida: gasto que o jogo não descontou e não deu para cobrar na hora sai do ouro que entrar */
  let toca = trocado || prazo || mina0 || mexeu || E.mudou || desceu ? 1 : 0;
  if (num(b.dv) > 0 && c.gold > 0) {
    const p = Math.min(b.dv, c.gold);
    c.gold -= p;
    b.dv -= p;
    toca = 1;
  }
  const w0 = riqueza(ant, L0),
    rq = () => riqueza(c, L0),
    cas = num(o.cassino),
    ganho = rq() - w0 - cas + (evo += encanto),
    podeW = b.w + exW + doa + hist;
  if (!Number.isFinite(ganho) || !Number.isFinite(podeW))
    return { invalido: 1, F: [['ouro', 'valores inválidos no salvamento']], duro: 1, b };
  if (ganho > podeW * 1.001 + 100) {
    let ex = ganho - podeW;
    F.push([
      'ouro',
      `ganhou ${Math.round(ganho).toLocaleString('pt-BR')} em ouro e bens em ${Math.round(dt)} s (o possível era ${Math.round(podeW).toLocaleString('pt-BR')})`,
      ganho > podeW * 3 + 5e4 + L0 * 500 ? 1 : 0,
    ]);
    duro = 1;
    b.w = 0;
    const corta = (v, m) => {
      const x = Math.min(ex, Math.max(0, v));
      ex -= x;
      return x / m;
    };
    /* casa, horta, habilidade ou engaste que apareceu sem o ouro ter saído: volta antes de mexer no ouro */
    if (bens(c) - bens(ant) > Math.max(0, num(ant.gold) - c.gold) + 100) {
      bensVolta(c, ant);
      ex = Math.max(0, rq() - w0 - cas + evo - podeW);
    }
    if (lados) {
      for (const k in c.pets.owned) {
        const de = (((ant.pets || {}).owned || {})[k] || {}).lado;
        if (c.pets.owned[k] && c.pets.owned[k].lado !== de)
          de ? (c.pets.owned[k].lado = de) : delete c.pets.owned[k].lado;
      }
      evo -= lados;
      lados = 0;
      ex = Math.max(0, rq() - w0 - cas + evo - podeW);
    }
    c.gold -= corta(c.gold - num(ant.gold), 1);
    if (ex > 0) c.fichas = Math.floor(Math.max(0, num(c.fichas) - corta((num(c.fichas) - num(ant.fichas)) * 10, 10)));
    if (ex > 0)
      for (const q of ['mats', 'gems'])
        for (const k in c[q])
          if (c[q][k] > num((ant[q] || {})[k])) {
            c[q][k] = num((ant[q] || {})[k]);
          }
    if (ex > 0 && c.pets && c.pets.owned)
      for (const k in c.pets.owned) {
        const v = (((ant.pets || {}).owned || {})[k] || {}).lvl;
        if (c.pets.owned[k] && c.pets.owned[k].lvl > (v || 1)) c.pets.owned[k].lvl = v || 1;
      }
    ex = rq() - w0 - cas + evo - podeW;
    if (ex > 0 && evol.length) {
      for (const [i, a] of evol) {
        for (const q in i) delete i[q];
        Object.assign(i, structuredClone(a));
      }
      evo = encanto;
    }
    ex = rq() - w0 - cas + evo - podeW;
    if (ex > 0)
      for (const k of ['ph', 'pm']) {
        const m = num(ant[k]);
        if (num(c[k]) > m) c[k] = m;
      }
    for (const k of ['p', 'v', 'b', 'e', 't'])
      if (rq() - w0 - cas + evo - podeW > 0 && c.ward && Array.isArray(c.ward[k])) {
        const T = new Set((ant.ward && ant.ward[k]) || []);
        c.ward[k] = c.ward[k].filter(i => T.has(i) || i === 'raio');
      }
    for (const k of ['o', 'a']) {
      ex = rq() - w0 - cas + evo - podeW;
      if (ex > 0 && c.ward && Array.isArray(c.ward[k])) {
        const T = new Set((ant.ward && ant.ward[k]) || []),
          pr = k === 'o' ? PRES_T : ARM_P;
        c.ward[k] = c.ward[k].filter(i => T.has(i) || !Object.hasOwn(pr, i));
      }
    }
    ex = rq() - w0 - cas + evo - podeW;
    if (ex > 0 && c.house && num(c.house.lvl) > num((ant.house || {}).lvl))
      c.house.lvl = num((ant.house || {}).lvl) || 1;
    ex = rq() - w0 - cas + evo - podeW;
    if (ex > 0) {
      const ref = new Map(itensDe(ant).map(i => [chave(i), num(i.ref)]));
      for (const i of itensDe(c)) {
        const v = ref.get(chave(i)) || 0;
        if (i.ref > v) i.ref = v;
      }
    }
    /* gema que apareceu no engaste de um item novo sai antes do item */
    for (const i of novos)
      if (rq() - w0 - cas + evo - podeW > 0 && Array.isArray(i.sock) && i.sock.some(Boolean))
        i.sock = i.sock.map(() => null);
    ex = rq() - w0 - cas + evo - podeW;
    if (ex > 0)
      for (const i of novos.sort((p, q) => vItem(q) + vMit(q) - vItem(p) - vMit(p))) {
        if (ex <= 0) break;
        ex -= vItem(i) + vMit(i);
        const tira = L => {
          const n = L.indexOf(i);
          if (n >= 0) L.splice(n, 1);
        };
        tira(c.inv);
        if (c.house && c.house.chest) tira(c.house.chest);
        for (const k in c.eq) if (c.eq[k] === i) delete c.eq[k];
      }
    if (ex > 0) {
      const p = Math.min(ex, c.gold);
      c.gold -= p;
    }
    if (rq() - w0 - cas + evo - podeW > 1) bensVolta(c, ant);
    /* v107: ainda sobrou? equipamento de pet, pets e cosméticos novos voltam ao que eram; por fim, tudo */
    const sobra = () => rq() - w0 - cas + evo - podeW,
      A = ant.pets || {};
    if (sobra() > 1) {
      const T = new Map();
      for (const e of [
        ...(A.itens || []),
        ...Object.values(A.owned || {}).flatMap(o => Object.values((o && o.eq) || {})),
      ])
        if (e) {
          const k = e.u + '|' + e.s + '|' + e.r;
          T.set(k, Math.max(T.get(k) || 0, num(e.ref)));
        }
      const ok = e => {
        const k = e.u + '|' + e.s + '|' + e.r;
        if (!T.has(k)) return false;
        e.ref = Math.min(num(e.ref), T.get(k));
        return true;
      };
      c.pets.itens = c.pets.itens.filter(ok);
      for (const k in c.pets.owned) {
        const o = c.pets.owned[k];
        for (const s in o.eq || {}) if (o.eq[s] && !ok(o.eq[s])) delete o.eq[s];
      }
    }
    if (sobra() > 1)
      for (const k in c.pets.owned)
        if (!tem(A.owned, k)) {
          delete c.pets.owned[k];
          if (c.pets.active === k) c.pets.active = null;
        }
    if (sobra() > 1 && c.cosm) {
      const T = new Set((ant.cosm && ant.cosm.owned) || []);
      c.cosm.owned = c.cosm.owned.filter(k => T.has(k));
    }
    if (sobra() > 1 && pic(c) > pic(ant)) c.tools.picareta = pic(ant);
    if (sobra() > 1) {
      const deve = Math.min(sobra(), adiou ? Infinity : Math.max(0, -cas));
      if (deve > 1) b.dv = num(b.dv) + deve;
      if (sobra() - deve > 1)
        for (const k of [
          'gold',
          'fichas',
          'mats',
          'gems',
          'pets',
          'cosm',
          'inv',
          'eq',
          'house',
          'ward',
          'ph',
          'pm',
          'tools',
          'farm',
          'farmA',
          'seeds',
          'apr',
          'rod',
          'bait',
        ])
          if (k in ant) c[k] = structuredClone(ant[k]);
    }
    b.gd = 0;
  } else {
    const s = Math.max(0, ganho - exW - doa - hist);
    b.w = Math.max(0, b.w - s);
    b.gd = Math.max(0, Math.min(doa, doa + hist - Math.max(0, ganho))) * (o.doado ? 1 : Math.exp(-dt / 3600));
    if (b.gd < 1) b.gd = 0;
  }
  if (duro && o.ajuda !== 2) b.s = Math.min(20, num(b.s) + 1);
  else if (b.s) b.s = Math.max(0, b.s - dt / 86400); // uma correção some depois de um dia sem outra
  /* o que saiu neste salvamento, só do que vale a pena repetir */
  if (o.selo && o.selo.cobra) {
    const fica = new Set(itensDe(c).map(chaveU)),
      saiu = itensDe(ant)
        .filter(i => (num(i.r) >= 4 || num(i.ref) >= 5) && !fica.has(chaveU(i)))
        .map(chaveU);
    if (saiu.length || b.ft)
      b.ft = [...new Set([...(Array.isArray(b.ft) ? b.ft : []), ...saiu])].filter(k => !fica.has(k)).slice(-150);
  }
  const lf = loc && loc.id ? { id: loc.id, f: Math.floor(loc.f), g: loc.g } : null;
  return { F, duro, toca, b, loc: lf, forte: R[0].ok, k: Math.max(R[0].k, R[1].k) };
}
