/* Conferência (v163): tudo o que o personagem guarda e não é ouro, item nem nível. Cada campo só pode ter o que o jogo coloca ali e
   só anda no ritmo em que dá para jogar. O que já estava salvo não é mexido: o limite vale para o que apareceu agora. Nada aqui
   marca a pessoa: o valor volta ao que podia ser. */
import {
  CLASSES,
  COS_T,
  DAILY_POOL,
  DG_MON,
  DG_NV,
  ESTILO_P,
  FISH,
  MATS_ID,
  MONSTERS,
  MOVEL_P,
  SEMENTE_P,
  SET_SLOTS,
  SPEC_SKILLS,
  STORY,
  TRAJE_CLS,
  ARM_P,
  WEEKLY_POOL,
  wheelFor,
} from '../../regras.js';
import { diaTxt, semTxt } from '../../../client/src/compartilhado/dias.js';
import { TP_PREMIOS } from '../../../client/src/compartilhado/temporada-regras.js';
import { CO_PREMIOS } from '../../../client/src/compartilhado/comitiva-motor.js';
import { LIVRO_DG, TITULOS } from '../titulos.js';
import { lookLimpo } from '../../comum/texto.js';
import { clampN, num, tem } from './base.js';
import { ESTACAO } from './bens.js';
import { itensDe } from './itens.js';
import { matador } from './ritmo.js';

const MIN = 60e3,
  DIA = 864e5,
  obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}),
  ehObj = o => !!o && typeof o === 'object' && !Array.isArray(o),
  lista = L => (Array.isArray(L) ? L : []),
  int = (v, a, b) => Math.floor(clampN(v, a, b)),
  igual = (a, b) => JSON.stringify(a) === JSON.stringify(b),
  volta = (c, ant, k) => {
    if (ant[k] === undefined) delete c[k];
    else c[k] = structuredClone(ant[k]);
  };

const PEIXE = Object.fromEntries(FISH.map(f => [f.id, f.kg[1]])),
  PROF = ['min', 'erva', 'pesca', 'alquimia', 'culinaria'],
  ARMAS = new Set([...Object.keys(ARM_P), 'colosso', 'relogio', 'vazio', 'infinito', 'mare']),
  MOVEL_DADO = new Set([
    ...TP_PREMIOS.filter(q => q[1] === 'movel').map(q => q[0]),
    ...CO_PREMIOS.filter(q => q.t === 'movel').map(q => q.id),
  ]),
  /* visual trocado por material da noite: o que cada um gasta */
  TROCA = {
    r_noite: { presa_sombria: 10, po_lunar: 40 },
    aura_nevasca: { coracao_gelo: 10, po_lunar: 20 },
    asa_trovoada: { pena_trovao: 14, presa_sombria: 5 },
  },
  /* material que só sai de lugar com hora marcada: [por segundo, folga]. Não tem preço de venda, então a conta do ouro não segurava */
  RAROS = {
    po_lunar: [0.25, 40],
    couro_noturno: [0.09, 16],
    presa_sombria: [0.03, 12],
    coracao_gelo: [0.02, 10],
    pena_trovao: [0.02, 10],
    pedaco_chave: [0.2, 20],
    presente: [0.5, 80],
  },
  LUGAR = { presente: 'natal', pedaco_chave: 'covil' },
  /* roupas que só os moradores usam: nunca estiveram à venda para quem joga hoje */
  SO_NPC = new Set(
    'mag_real mag_piromante mag_gelo mag_astronomo arq_noite arq_neve arq_pirata arq_falcoeira gua_templario gua_anao gua_imperial gua_cristal sac_sol sac_druida sac_lua sac_oraculo sac_serafim npc_rei_aurora npc_rei_porto npc_rei_nevalia npc_mestre'.split(
      ' ',
    ),
  ),
  REI_Q = { nevalia: 60, aurora: 12, porto: 2 },
  /* chaves de um item. O que não está aqui só ocupava espaço no salvamento */
  ITEM = new Set(['uid', 'slot', 'cls', 'r', 'ilvl', 'main', 'aff', 'ref', 'sock', 'set', 'name', 'lock', 'g']),
  MISSAO = Object.fromEntries([...DAILY_POOL, ...WEEKLY_POOL].map(p => [p.id, p])),
  LIMPO = t => String(t).replace(/[<>&"`\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '');

const ultima = {};
for (const e in SPEC_SKILLS) ultima[e] = SPEC_SKILLS[e].reduce((a, s) => (s.lvl > a.lvl ? s : a), SPEC_SKILLS[e][0]);

/* caixinha de um contador: enche no ritmo do jogo e guarda no máximo "folga" (ou o tempo que passou, para quem jogou sem internet).
   Uma folga fixa a cada salvamento virava número de graça para quem salvasse sem parar */
function caixa(b, k, rit, folga, dr) {
  const B = (b.cx = obj(b.cx)),
    v = B[k] == null ? folga : num(B[k]);
  return (B[k] = Math.min(Math.max(folga, rit * dr), v + rit * dr));
}
const gasta = (b, k, n) => (b.cx[k] = +Math.max(0, b.cx[k] - n).toFixed(3));

/* contadores: nunca voltam e só sobem no ritmo do jogo. Devolve quantos monstros caíram desde o salvamento anterior */
function contadores(c, ant, b, dr, off) {
  const k0 = Math.max(0, num(ant.kills));
  c.kills = Math.floor(clampN(c.kills, k0, k0 + caixa(b, 'k', 5, 300, dr) + 3 * off));
  const caiu = c.kills - k0;
  gasta(b, 'k', Math.max(0, caiu - 3 * off));
  /* Livro de monstros: só monstro que existe, e a soma do que é novo não passa do que caiu */
  if (c.best != null) {
    const A = obj(ant.best),
      B = {};
    const sobra = caixa(b, 'b', 1 / 60, 20, dr);
    let pode = caiu * 1.2 + sobra;
    for (const k in obj(c.best)) {
      if (!tem(MONSTERS, k)) continue;
      const a = Math.max(0, num(A[k])),
        n = Math.min(Math.max(0, Math.floor(num(c.best[k])) - a), Math.floor(pode));
      pode -= n;
      if (a + n > 0) B[k] = a + n;
    }
    gasta(b, 'b', Math.max(0, sobra - pode));
    for (const k in A) if (B[k] === undefined && tem(MONSTERS, k)) B[k] = A[k];
    c.best = B;
  }
  /* lutas: arena de treino e duelos levam pelo menos uns segundos cada */
  const lutas = Math.floor(caixa(b, 'l', 1 / 12, 5, dr));
  let lutou = 0;
  for (const q of ['arena', 'duels'])
    if (c[q] != null) {
      const a = obj(ant[q]),
        n = obj(c[q]);
      c[q] = {};
      for (const k of ['w', 'l']) {
        c[q][k] = int(n[k], num(a[k]), num(a[k]) + lutas - lutou);
        lutou += c[q][k] - num(a[k]);
      }
      if (q === 'arena') c[q].pts = int(n.pts, 0, num(a.pts) + 30 * (num(c[q].w) - num(a.w)));
    }
  gasta(b, 'l', lutou);
  /* peixes: recorde dentro do peso da espécie. A linha leva pelo menos 1,2 s na água e o peixe uns 2,5 s para sair; a conta é de
     todas as espécies juntas (antes cada espécie tinha a sua, e dava para encher o álbum inteiro de uma vez) */
  let pescou = 0;
  const pode = Math.floor(caixa(b, 'p', 1 / 3.6, 12, dr));
  if (c.fish != null) {
    const A = obj(ant.fish),
      N = {};
    for (const k in obj(c.fish)) {
      const q = obj(c.fish[k]),
        a = obj(A[k]);
      if (!tem(PEIXE, k)) continue;
      const n = int(q.n, num(a.n), num(a.n) + pode - pescou);
      pescou += n - num(a.n);
      N[k] = {
        ...q,
        n,
        best: clampN(q.best, 0, Math.max(num(a.best), PEIXE[k])),
        have: int(q.have, 0, Math.max(n, num(a.have))),
      };
    }
    for (const k in A) if (!N[k] && tem(PEIXE, k)) N[k] = A[k];
    c.fish = N;
  }
  gasta(b, 'p', pescou);
  return { caiu, pescou };
}

/* materiais raros: só no ritmo em que caem. "dado" = os que vieram de um código do servidor. Visual trocado gasta o material */
function raros(c, ant, b, dr, dado) {
  const M = obj(c.mats),
    A = obj(ant.mats),
    novo = ehObj(c.cosm)
      ? lista(c.cosm.owned).filter(k => tem(TROCA, k) && !lista(obj(ant.cosm).owned).includes(k))
      : [],
    gastou = {};
  /* presente só cai na Oficina Gelada e pedaço de chave só no Covil: fora de lá a folga não enche */
  const aqui = [c.loc, ant.loc].map(l => l && l.id);
  for (const k in RAROS) {
    const D = (b.dm = obj(b.dm)),
      ritmo = caixa(b, 'm_' + k, ...RAROS[k], !LUGAR[k] || aqui.includes(LUGAR[k]) ? dr : 0),
      tinha = Math.max(0, num(A[k]));
    if (dado[k]) D[k] = num(D[k]) + num(dado[k]);
    const cred = ritmo + num(D[k]);
    let pode = tinha + Math.floor(cred);
    for (const v of novo) pode -= num(TROCA[v][k]);
    /* na troca, o material já tinha que estar guardado: a folga do que caiu agora há pouco conta só um pedaço */
    if (pode < 0 || (novo.some(v => TROCA[v][k]) && pode < Math.floor(cred * 0.7))) gastou[k] = 1;
    pode = Math.max(0, pode);
    if (num(M[k]) > pode) M[k] = pode;
    let usou = 0;
    for (const v of novo) usou += num(TROCA[v][k]);
    const veio = Math.max(0, num(M[k]) + usou - tinha),
      doCodigo = Math.min(veio, num(D[k]));
    if (doCodigo) D[k] -= doCodigo;
    if (D[k] === 0) delete D[k];
    gasta(b, 'm_' + k, veio - doCodigo);
  }
  /* não tinha material para a troca: o visual não entra */
  if (novo.length)
    c.cosm.owned = c.cosm.owned.filter(v => !novo.includes(v) || !Object.keys(TROCA[v]).some(k => gastou[k]));
}

/* marca dos arredores: letra, cidade e a vez em que aquilo apareceu. Só vale o que apareceu desde o salvamento anterior (o
   cemitério conta noites do jogo, com um acerto do relógio: dele só se olha o formato) */
const VEZ = { a: 20, c: 5, p: 30 };
function existiu(q, dr, now) {
  const m = typeof q === 'string' && /^(?:([acm])(?:aurora|porto|nevalia)|(p))(\d{1,9})$/.exec(q);
  if (!m) return false;
  const v = VEZ[m[1] || m[2]];
  return !v || (+m[3] <= now / (v * MIN) + 1 && +m[3] >= (now - dr * 1000) / (v * MIN) - 3);
}

/* missão → [quantas por segundo, folga]. Bem mais solto do que se consegue jogando; fazer 30 pratos é um clique só */
const RITMO_M = {
  floor: [1 / 8, 6],
  boss: [1 / 8, 4],
  refine: [1, 30],
  min: [1, 20],
  erva: [1, 20],
  craft: [2, 60],
  rare: [1 / 4, 12],
};
/* missões do dia e da semana: as do sorteio, com a meta do jogo, e as de hoje não se trocam por outras mais fáceis */
function missoes(c, ant, b, dr, now, { caiu, pescou }) {
  /* folga pequena para o que ficou entre dois salvamentos. Não se repete a cada um */
  const fo = Math.floor(caixa(b, 'q', 1 / 90, 8, dr));
  let usouF = 0;
  const passa = (de, para, veio) => (usouF = Math.max(usouF, para - de - veio));
  /* o resto das missões não tem contador próprio no personagem, mas tem tempo: subir andar, vencer chefe, minerar. Antes bastava
     escrever a semana inteira pronta num salvamento só */
  const usouE = {},
    ritmoDe = ev => (tem(RITMO_M, ev) ? Math.floor(caixaDe(ev)) : Infinity),
    caixas = {},
    caixaDe = ev => (caixas[ev] ??= caixa(b, 'q_' + ev, ...RITMO_M[ev], dr));
  for (const [k, campo, max, cedo] of [
    ['daily', 'day', 4, diaTxt(now + 3 * MIN)],
    ['weekly', 'week', 3, semTxt(now + 3 * MIN)],
  ]) {
    const M = c[k],
      A = obj(ant[k]);
    if (M == null) continue;
    if (!ehObj(M) || typeof M[campo] !== 'string' || M[campo].length > 12 || M[campo] > cedo) {
      volta(c, ant, k);
      continue;
    }
    const mesmo = A[campo] === M[campo] && lista(A.list).length > 0,
      V = new Map(lista(A.list).map(q => [q && q.id, q])),
      pre = k === 'daily' ? 'd_' : 'w_',
      vi = new Set();
    let L = lista(M.list).filter(q => q && tem(MISSAO, q.id) && q.id.startsWith(pre) && !vi.has(q.id) && vi.add(q.id));
    if (mesmo && (L.length !== V.size || L.some(q => !V.has(q.id))))
      L = structuredClone(lista(A.list)).filter(q => q && tem(MISSAO, q.id));
    M.list = L.slice(0, max).map(q => {
      const p = MISSAO[q.id],
        a = mesmo ? V.get(q.id) || {} : {},
        de = num(a.prog),
        teto = p.ev === 'kill' ? de + caiu + fo : p.ev === 'pesca' ? de + pescou + fo : de + ritmoDe(p.ev),
        prog = int(q.prog, 0, Math.min(p.n, teto));
      if (p.ev === 'kill' || p.ev === 'pesca') passa(de, prog, p.ev === 'kill' ? caiu : pescou);
      else if (tem(RITMO_M, p.ev)) usouE[p.ev] = Math.max(usouE[p.ev] || 0, prog - de);
      return {
        id: p.id,
        ev: p.ev,
        goal: p.n,
        label: p.t.replace('{n}', p.n),
        prog,
        claimed: !!a.claimed || (!!q.claimed && prog >= p.n),
      };
    });
  }
  const E = c.login;
  if (E != null && (!ehObj(E) || typeof E.last !== 'string' || E.last > diaTxt(now + 3 * MIN))) volta(c, ant, 'login');
  /* missão do rei: uma por dia em cada castelo; a que foi entregue continua entregue */
  if (c.mrei != null) {
    const N = {};
    for (const k in REI_Q) {
      const q = obj(c.mrei)[k],
        a = obj(obj(ant.mrei)[k]);
      if (!ehObj(q)) {
        if (a.d) N[k] = structuredClone(a);
        continue;
      }
      const d =
          typeof q.d === 'string' && q.d <= diaTxt(now + 3 * MIN) && !(a.d && q.d < a.d) ? q.d : a.d || diaTxt(now),
        /* cumprida ontem e entregue hoje: vale a de ontem */
        ontem = num(q.ac) === 2 && a.d && a.d < d && num(a.ac) === 1 && num(a.n) >= REI_Q[k],
        seguia = ontem || (a.d === d && num(a.ac) >= 1),
        n0 = seguia ? num(a.n) : 0,
        teto = k === 'nevalia' ? n0 + caiu + fo : k === 'aurora' ? n0 + pescou + fo : REI_Q[k],
        n = int(q.n, 0, Math.min(REI_Q[k], teto)),
        ac = a.d === d && num(a.ac) === 2 ? 2 : int(q.ac, 0, 2);
      if (k !== 'porto') passa(n0, n, k === 'nevalia' ? caiu : pescou);
      N[k] = { d, n, ac: ac === 2 && num(a.ac) !== 2 && n < REI_Q[k] ? 1 : ac };
    }
    c.mrei = N;
  }
  gasta(b, 'q', Math.max(0, usouF));
  for (const ev in usouE) gasta(b, 'q_' + ev, usouE[ev]);
  /* o que já foi feito hoje continua feito (acampamentos, bichos perdidos, conversa com a Lia) */
  if (ant.arr) {
    const N = obj(c.arr);
    for (const k in obj(ant.arr))
      if (Array.isArray(ant.arr[k])) {
        /* o que já estava marcado continua. Só sai empurrado por um novo, e os novos chegam um ou dois por vez */
        const V = ant.arr[k].slice(-6),
          novos = lista(N[k])
            .filter(q => !V.includes(q) && existiu(q, dr, now))
            .slice(0, 2);
        N[k] = [...V, ...novos].slice(-6);
      } else if (N[k] == null) N[k] = structuredClone(ant.arr[k]);
    c.arr = N;
  }
  for (const k of ['lia', 'bichos']) {
    const a = obj(ant[k]);
    if (a.d && (!ehObj(c[k]) || String(c[k].d) < String(a.d) || String(c[k].d) > diaTxt(now + 3 * MIN)))
      volta(c, ant, k);
  }
  if (ehObj(c.bichos) && obj(ant.bichos).d === c.bichos.d) c.bichos.n = Math.max(num(c.bichos.n), num(ant.bichos.n));
  if (c.metas != null) c.metas = lista(c.metas).filter(ehObj).slice(0, 3);
}

/* prova do mestre e habilidade máxima: a prova é da especialização em uso, pede o nível e força para o Guardião */
function mestre(c, ant, fa) {
  const A = obj(ant.prova),
    N = {};
  if (c.prova != null) {
    for (const e in obj(c.prova))
      if (
        A[e] ||
        (c.prova[e] &&
          tem(ultima, e) &&
          (e === c.spec || e === ant.spec) &&
          num(c.lvl) >= ultima[e].lvl &&
          matador(fa, ultima[e].lvl * 0.6, 1, 0))
      )
        N[e] = 1;
    for (const e in A) N[e] = 1;
    c.prova = N;
  }
  if (ehObj(c.apr) && ehObj(ant.apr))
    for (const s of CLASSES[c.cls].specs) {
      const u = ultima[s.id];
      if (u && c.apr[u.id] && !ant.apr[u.id] && !N[s.id]) delete c.apr[u.id];
    }
}

/* aparência: só o que existe, é desta classe e foi comprado */
function aparencia(c, ant) {
  const W = c.ward,
    A = obj(ant.ward),
    un = L => [...new Set(lista(L).filter(k => typeof k === 'string' || Number.isInteger(k)))];
  if (ehObj(W)) {
    const antO = new Set(lista(A.o)),
      antA = new Set(lista(A.a));
    W.o = un(W.o).filter(k => antO.has(k) || (TRAJE_CLS[k] === c.cls && !SO_NPC.has(k)));
    W.a = un(W.a).filter(k => antA.has(k) || ARMAS.has(k));
    for (const k of ['p', 'v', 'b', 'e']) if (W[k] != null) W[k] = un(W[k]).filter(i => tem(ESTILO_P[k], i));
    if (W.t != null) W.t = un(W.t).filter(i => Number.isInteger(i) && i > 0 && i < 60);
    if (W.set != null)
      W.set = lista(W.set)
        .slice(0, 3)
        .map(q => (ehObj(q) && JSON.stringify(q).length < 1500 ? q : null));
  }
  const M = c.cosm;
  if (ehObj(M)) {
    const O0 = new Set(lista(obj(ant.cosm).owned));
    M.owned = un(M.owned).filter(k => {
      if (O0.has(k)) return true;
      return tem(COS_T, k);
    });
    if (!ehObj(M.on)) M.on = {};
    for (const k in M.on)
      if (!['asas', 'aura', 'chapeu', 'rastro', 'pet', 'montaria', 'tf', 'ta', 'fg'].includes(k)) delete M.on[k];
    for (const t of ['asas', 'aura', 'chapeu', 'rastro'])
      if (M.on[t] && (COS_T[M.on[t]] !== t || !M.owned.includes(M.on[t]))) M.on[t] = null;
    if (M.on.ta && !lista(obj(W).t).includes(M.on.ta)) M.on.ta = 0;
    if (M.on.tf != null) M.on.tf = int(M.on.tf, 0, num(obj(c.torre).f) / 100);
    if (num(M.on.fg) > Date.now() + 62 * MIN) M.on.fg = Math.max(0, num(obj(obj(ant.cosm).on).fg));
  }
  const L = c.look;
  if (ehObj(L)) {
    lookLimpo(L);
    for (const k in L)
      if (k.length > 20 || (typeof L[k] === 'string' && L[k].length > 60) || (L[k] && typeof L[k] === 'object'))
        delete L[k];
    if (L.of && !(tem(TRAJE_CLS, L.of) && TRAJE_CLS[L.of] === c.cls && lista(obj(W).o).includes(L.of))) L.of = null;
    if (L.arm && !(ARMAS.has(L.arm) && lista(obj(W).a).includes(L.arm))) L.arm = null;
    for (const [campo, k] of [
      ['po', 'p'],
      ['vt', 'v'],
      ['bl', 'b'],
      ['en', 'e'],
    ])
      if (L[campo] && num(ESTILO_P[k][L[campo]]) !== 0 && !lista(obj(W)[k]).includes(L[campo])) L[campo] = '';
      else if (L[campo] && !tem(ESTILO_P[k], L[campo])) L[campo] = '';
    if (L.tin && !lista(obj(W).t).includes(L.tin)) L.tin = 0;
  }
  /* títulos: os do jogo, cada um uma vez. Os do Livro de monstros pedem o nível da dungeon e o livro começado */
  if (c.tits != null) {
    const T0 = new Set(lista(ant.tits)),
      /* a página é da dungeon: quatro monstros quaisquer davam os dez títulos */
      viu = d =>
        DG_MON[d]
          .join()
          .split(',')
          .filter(k => num(obj(c.best)[k]) > 0).length;
    c.tits = un(c.tits).filter(
      t =>
        TITULOS.has(t) && (T0.has(t) || !LIVRO_DG[t] || (num(c.lvl) >= DG_NV[LIVRO_DG[t]][0] && viu(LIVRO_DG[t]) >= 3)),
    );
  }
  if (L && L.tt && !lista(c.tits).includes(L.tt)) L.tt = '';
  /* pet do Natal: só de quem derrotou o Krampus */
  const P = obj(obj(c.pets).owned);
  if (
    P.rena &&
    !obj(obj(ant.pets).owned).rena &&
    !(num(obj(c.best).krampus) > 0 && (num(obj(c.dung).natal) >= 9 || obj(c.loc).g))
  ) {
    delete P.rena;
    if (c.pets.active === 'rena') c.pets.active = null;
  }
}

/* preço de tudo o que é só enfeite e se compra com fichas (em ouro, como o resto do guarda-roupa) */
export function estilo(c) {
  const W = obj(c.ward);
  let v = 0;
  for (const k of ['p', 'v', 'b', 'e'])
    for (const i of new Set(lista(W[k]))) v += num(tem(ESTILO_P[k], i) ? ESTILO_P[k][i] : 0) * 9;
  return v + new Set(lista(W.t)).size * ESTILO_P.t * 9;
}
/* o que está plantado vale a semente que foi gasta: horta cheia sem ter comprado muda nenhuma entra na conta */
export const plantado = c =>
  lista(obj(c.farm).plots).reduce((s, p) => s + (p && tem(SEMENTE_P, p.s) ? SEMENTE_P[p.s] * 0.8 : 0), 0);

function mochila(c, ant) {
  let mexeu = 0;
  const V = new Map(itensDe(ant).map(i => [i.uid + '|' + i.slot, i])),
    H = obj(c.house),
    corta = (L, L0, max) => {
      const m = Math.max(max, lista(L0).length);
      if (L.length > m) {
        L.length = m;
        mexeu = 1;
      }
    };
  /* mochila de 100 lugares (com folga para prêmio que chega de uma vez) e baú de 30 por nível. O que já estava guardado fica */
  if (Array.isArray(c.inv)) corta(c.inv, ant.inv, 115);
  if (Array.isArray(H.chest)) corta(H.chest, obj(ant.house).chest, 30 * int(obj(H.st).bau, 1, 5));
  for (const i of itensDe(c)) {
    for (const k in i) if (!ITEM.has(k)) delete i[k];
    if (i.g != null && (typeof i.g !== 'string' || i.g.length > 40)) delete i.g;
    if (i.lock != null) i.lock = !!i.lock;
    for (const q of lista(i.aff)) if (q && q.n != null) q.n = LIMPO(q.n).slice(0, 24);
    const a = V.get(i.uid + '|' + i.slot),
      nome = LIMPO(i.name || 'Item').slice(0, 80);
    if (nome !== i.name) {
      i.name = nome;
      mexeu = 1;
    }
    if (
      a &&
      a.r === i.r &&
      num(a.ilvl) === num(i.ilvl) &&
      typeof a.name === 'string' &&
      i.name !== a.name &&
      igual(a.aff, i.aff) && // encantar troca o fim do nome
      LIMPO(a.name) === a.name
    ) {
      i.name = a.name;
      mexeu = 1;
    }
    if (a && a.cls && i.cls !== a.cls) {
      i.cls = a.cls;
      mexeu = 1;
    }
    if (!a) {
      if (i.cls !== c.cls) i.cls = c.cls;
      if (i.set && !SET_SLOTS.includes(i.slot)) i.set = null;
    }
  }
  return mexeu;
}

function casa(c, ant) {
  /* a casa não some, e a mobília de boas-vindas vem uma vez só: apagar as marcas dava os móveis de novo a cada salvamento */
  if (ehObj(ant.house) && !ehObj(c.house)) c.house = structuredClone(ant.house);
  const H = c.house,
    A = obj(ant.house);
  if (!ehObj(H)) return;
  for (const k of ['init', 'v34']) if (A[k] && !H[k]) H[k] = A[k];
  const st = obj(H.st),
    vale = f =>
      ehObj(f) &&
      (f.st
        ? tem(ESTACAO, f.id) && (num(st[f.id]) > 0 || f.id === 'cama' || f.id === 'bau')
        : tem(MOVEL_P, f.id) || MOVEL_DADO.has(f.id)),
    vi = new Set();
  if (H.furn != null)
    H.furn = lista(H.furn)
      /* cada estação é uma só */
      .filter(f => vale(f) && !(f.st && (vi.has(f.id) || !vi.add(f.id))))
      .slice(0, Math.max(300, lista(A.furn).length))
      .map(f => ({ ...f, x: int(f.x, 0, 40), y: int(f.y, 0, 40), ...(f.st ? { st: 1 } : {}) }));
  if (H.stock != null) {
    if (!ehObj(H.stock)) H.stock = {};
    for (const k in H.stock) {
      if (!tem(MOVEL_P, k) && !MOVEL_DADO.has(k) && !tem(ESTACAO, k)) delete H.stock[k];
      else H.stock[k] = int(H.stock[k], 0, 999);
    }
  }
  /* vitrine mostra uma peça que é da pessoa */
  if (ehObj(H.vit)) {
    const I = [...itensDe(c), ...itensDe(ant)];
    let n = 0;
    for (const k in H.vit) {
      const v = H.vit[k];
      if (igual(v, obj(A.vit)[k])) continue;
      const serve =
        ehObj(v) &&
        ++n < 40 &&
        /^\d{1,2},\d{1,2}$/.test(k) &&
        (v.k
          ? num(obj(c.gems)[v.k]) > 0 || num(obj(ant.gems)[v.k]) > 0
          : I.some(i => i.slot === 'arma' && i.name === v.n && num(i.r) === num(v.r) && num(i.ref) >= num(v.ref)));
      if (!serve) delete H.vit[k];
    }
  } else delete H.vit;
  if (H.vis != null && !['amigos', 'todos', 'aberta', 'fechada'].includes(H.vis)) H.vis = 'amigos';
}

function horta(c, ant) {
  const F = c.farm,
    A = lista(obj(ant.farm).plots);
  if (ehObj(F)) {
    const L = lista(F.plots).slice(0, 8),
      ab = int(F.open, 4, 8);
    F.plots = Array.from(L, (p, i) => {
      if (!ehObj(p) || !tem(SEMENTE_P, p.s) || (i >= ab && !A[i])) return null;
      return { s: p.s, t0: num(p.t0), ...(p.agua ? { agua: 1 } : {}) };
    });
  }
  if (c.seeds != null) for (const k in obj(c.seeds)) if (!tem(SEMENTE_P, k)) delete c.seeds[k];
  if (Array.isArray(c.farmA))
    c.farmA.length = Math.min(c.farmA.length, Math.max(4 + 2 * int(obj(c.house).lvl, 1, 5), lista(ant.farmA).length));
}

/* roda guardada de cada especialização e atalhos: só as da classe */
function rodas(c) {
  const E = CLASSES[c.cls].specs.map(s => s.id);
  if (c.wheelBy != null) {
    const N = {};
    for (const e of E) if (ehObj(obj(c.wheelBy)[e])) N[e] = c.wheelBy[e];
    c.wheelBy = N;
  }
  for (const [e, w] of [[c.spec, c.wheel], ...Object.entries(obj(c.wheelBy))])
    if (ehObj(w)) {
      const T = new Set(wheelFor(e).map(n => n.id));
      T.add('core');
      for (const k in w) if (!T.has(k)) delete w[k];
    }
  if (c.slotsBy != null) {
    const N = {};
    for (const e of E)
      if (Array.isArray(obj(c.slotsBy)[e]))
        N[e] = c.slotsBy[e].slice(0, 12).map(s => (typeof s === 'string' && s.length < 40 ? s : null));
    c.slotsBy = N;
  }
}

/* o mesmo texto para o mesmo conteúdo, em qualquer ordem de campos */
const canon = v =>
  JSON.stringify(v, (k, x) =>
    ehObj(x) ? Object.fromEntries(Object.entries(x).sort((p, q) => (p[0] < q[0] ? -1 : 1))) : x,
  );

function arredonda(c) {
  /* metade de um minério não existe: valores quebrados abriam conta de arredondar */
  for (const k of ['gold', 'fichas', 'ph', 'pm']) if (c[k] != null) c[k] = Math.floor(Math.max(0, num(c[k])));
  for (const k of ['mats', 'gems']) for (const i in obj(c[k])) c[k][i] = Math.floor(Math.max(0, num(c[k][i])));
}

function resto(c, ant, now, antes) {
  const M = new Set([...MATS_ID, ...Object.keys(obj(ant.mats)), ...FISH.map(f => f.id)]);
  if (ant.mats && Object.keys(ant.mats).length > 30)
    for (const k in obj(c.mats)) if (!M.has(k) && !tem(SEMENTE_P, k)) delete c.mats[k];
  for (const k in obj(c.prof)) if (!PROF.includes(k)) delete c.prof[k];
  if (ehObj(c.tools)) for (const k in c.tools) if (k !== 'picareta') delete c.tools[k];
  if (c.dung) delete c.dung.torre;
  /* grupo no lugar de lista (ou o contrário) travava o jogo de quem abrisse o personagem */
  if (c.farmA != null && !Array.isArray(c.farmA)) c.farmA = Array.isArray(ant.farmA) ? structuredClone(ant.farmA) : [];
  for (const k of ['seeds', 'arr', 'notifSent'])
    if (c[k] != null && !ehObj(c[k])) c[k] = ehObj(ant[k]) ? structuredClone(ant[k]) : {};
  if (ehObj(c.idle)) c.idle = { id: c.idle.id, floor: Math.max(1, Math.floor(num(c.idle.floor))) };
  if (ehObj(c.party)) {
    c.party.heroic = !!c.party.heroic;
    for (const m of lista(c.party.members))
      if (ehObj(m)) {
        if (m.lvl != null) m.lvl = Math.min(num(m.lvl), num(c.lvl));
        m.name = LIMPO(m.name || '').slice(0, 24);
      }
  }
  const S = c.story;
  if (ehObj(S)) {
    if (num(S.c) > STORY.length) S.c = Math.max(STORY.length, num(obj(ant.story).c));
    const p = ((STORY[int(S.c, 0, 999)] || {}).passos || [])[int(S.p, 0, 99)];
    S.prog = int(S.prog, 0, p ? Math.max(1, num(p.qtd)) : 0);
  }
  /* mineração com o jogo fechado: começou quando começou */
  if (c.afkMine != null) {
    const a = obj(ant.afkMine);
    if (!ehObj(c.afkMine)) c.afkMine = null;
    else c.afkMine.t = clampN(c.afkMine.t, a.t ? num(a.t) : antes ? antes - 5 * MIN : 0, now + 2 * MIN);
  }
  /* placar do cassino: só para a pessoa ver, mas sem número impossível */
  if (ehObj(c.casino))
    for (const k of ['ganho', 'perdido', 'jogos'])
      if (c.casino[k] != null) c.casino[k] = Math.floor(clampN(c.casino[k], -1e12, 1e12));
  if (num(ant.created) > 0) c.created = ant.created;
  /* um campo sozinho não pode encher o salvamento (o limite do banco é o do personagem inteiro) */
  for (const k in c)
    if (!['inv', 'house', 'eq', 'pets'].includes(k) && c[k] && typeof c[k] !== 'number') {
      const n = JSON.stringify(c[k]).length;
      if (n > 24e3 && n > JSON.stringify(ant[k] ?? null).length) volta(c, ant, k);
    }
}

/* antes = hora do salvamento anterior (0 = personagem novo) · fa = força do herói salvo. Devolve se algo mudou */
export function miudos(c, ant, b, now, antes, off, fa, dado = {}) {
  /* arredondar o ouro e jogar fora sobra não é correção: não faz o jogo recarregar o personagem a cada salvamento */
  arredonda(c);
  /* o livro de monstros é acertado em silêncio: recarregar o personagem por causa dele dava um tranco no jogo */
  const j0 = canon({ ...c, best: 0 }),
    dr = antes ? clampN((now - antes) / 1000, 0, 6 * 3600) : 600;
  resto(c, ant, now, antes);
  const n = contadores(c, ant, b, dr, off);
  raros(c, ant, b, dr, dado);
  missoes(c, ant, b, dr, now, n);
  mestre(c, ant, fa);
  rodas(c);
  mochila(c, ant);
  casa(c, ant);
  horta(c, ant);
  aparencia(c, ant);
  return canon({ ...c, best: 0 }) !== j0;
}
