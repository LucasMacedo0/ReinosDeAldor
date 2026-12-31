/* Conferência (v159): o que tem hora marcada. Missões do dia, prêmio de entrada, favor do rei, horta, bichos, descanso, festa e
   troca de especialização usavam o relógio do aparelho, e o servidor aceitava. Aqui cada um só anda no ritmo do servidor.
   Quem joga direito não passa por nenhum destes limites. Nada aqui marca a pessoa: o valor volta ao que podia ser. */
import { diaTxt, semTxt } from '../../../client/src/compartilhado/dias.js';
import { clampN, num } from './base.js';

const MIN = 60e3,
  HORA = 60 * MIN,
  DIA = 24 * HORA,
  FOLGA = 2 * MIN,
  DESCANSO = 58 * MIN, // a cama volta depois de 1 hora
  FESTA = 4 * HORA - 5 * MIN,
  TROCA = 25 * MIN, // a especialização, depois de 30 minutos
  REIS = ['nevalia', 'aurora', 'porto'],
  FAVOR = [3, 6, 10], // favores que cada prêmio do rei pede
  obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}),
  lista = L => (Array.isArray(L) ? L : []);

/* quantos prêmios novos foram recebidos nesta lista de missões */
function recebidas(c, a, campo) {
  const igual = a && a[campo] === c[campo],
    ja = new Set(igual ? lista(a.list).flatMap(m => (m && m.claimed ? [m.id] : [])) : []);
  return lista(c.list).filter(m => m && m.claimed && !ja.has(m.id)).length;
}
/* soma n na conta deste dia (ou semana) e devolve quanto passou do máximo. Só guarda os períodos que ainda contam */
export function conta(b, campo, chave, valem, n, max) {
  const M = obj(b[campo]),
    k = valem.includes(chave) ? chave : valem[0],
    N = {};
  for (const v of valem) if (M[v]) N[v] = num(M[v]);
  const antes = Math.min(max, N[k] || 0);
  N[k] = Math.min(max, antes + n);
  b[campo] = N;
  return antes + n - N[k];
}

function missoes(c, ant, b, now) {
  const lvl = Math.max(1, num(c.lvl)),
    dias = [diaTxt(now), diaTxt(now - DIA)],
    sems = [semTxt(now), semTxt(now - 7 * DIA)];
  let tira = 0;
  if (c.daily && typeof c.daily === 'object')
    tira +=
      conta(b, 'md', c.daily.day, dias, recebidas(c.daily, obj(ant.daily), 'day'), 4) * Math.floor(150 + lvl * 35);
  if (c.weekly && typeof c.weekly === 'object')
    tira +=
      conta(b, 'ms', c.weekly.week, sems, recebidas(c.weekly, obj(ant.weekly), 'week'), 3) *
      Math.floor((150 + lvl * 35) * 8);
  const L = c.login,
    A = obj(ant.login);
  if (L && typeof L === 'object') {
    if (L.claimed && !(A.claimed && A.last === L.last)) tira += conta(b, 'ml', L.last, dias, 1, 1) * (300 + lvl * 50);
    /* a sequência de 7 dias: só o dia seguinte continua a conta */
    const s0 = clampN(A.streak, 0, 7) | 0,
      ontem = typeof L.last === 'string' && A.last === diaTxt(Date.parse(L.last + 'T12:00:00-03:00') - DIA || 0),
      max = L.last === A.last ? Math.max(1, s0) : ontem ? (s0 % 7) + 1 : 1;
    if (A.last && num(L.streak) > max) L.streak = max;
  }
  tira = Math.min(tira, Math.max(0, num(c.gold)));
  if (tira > 0) c.gold -= tira;
  return tira > 0;
}

/* favor do rei: um por dia em cada castelo (com um de folga, para quem entrega perto da meia-noite), e cada prêmio uma vez só */
function favor(c, ant, b, now) {
  const F = c.favor,
    A = obj(ant.favor),
    B = obj(b.fv),
    N = {};
  let mexeu = false;
  if (F && typeof F === 'object' && !Array.isArray(F)) {
    for (const k of REIS) {
      const q = Array.isArray(B[k]) ? B[k].map(num) : [now, 2],
        cred = Math.min(2, q[1] + Math.max(0, now - q[0]) / DIA),
        a = Math.max(0, num(A[k])),
        pode = a + Math.floor(cred + 0.01);
      /* favor é número inteiro e nunca volta */
      const v = Math.max(a, Math.min(pode, Math.floor(num(F[k]))));
      if (v !== F[k] && (F[k] != null || v)) {
        F[k] = v;
        mexeu = true;
      }
      N[k] = [now, +(cred - Math.max(0, num(F[k]) - a)).toFixed(4)];
    }
    for (const k in F) if (!REIS.includes(k)) delete F[k];
    b.fv = N;
  } else if (ant.favor) {
    c.favor = structuredClone(ant.favor);
    mexeu = true;
  }
  const P0 = obj(ant.favorP),
    P = (c.favorP = obj(c.favorP));
  for (const k of new Set([...Object.keys(P0), ...Object.keys(P)])) {
    const ja = lista(P0[k]),
      L = lista(P[k]).filter((i, n, T) => T.indexOf(i) === n && (ja.includes(i) || num(obj(c.favor)[k]) >= FAVOR[i])),
      todos = [...new Set([...ja, ...L])];
    if (todos.length !== lista(P[k]).length) mexeu = true;
    P[k] = todos;
  }
  if (!Object.keys(P).length && !ant.favorP) delete c.favorP;
  return mexeu;
}

/* horta e bichos: o que foi plantado ou comprado agora não pode estar ali desde ontem */
function fazenda(c, ant, antes, now) {
  const piso0 = antes - FOLGA;
  let mexeu = false;
  const poe = (o, k, v) => {
    o[k] = v;
    mexeu = true;
  };
  const F = lista(obj(c.farm).plots),
    A = lista(obj(ant.farm).plots);
  F.forEach((p, i) => {
    if (!p || !p.s) return;
    const a = A[i],
      piso = a && a.s === p.s ? num(a.t0) : piso0;
    if (num(p.t0) < piso - 1000) poe(p, 't0', piso);
    else if (num(p.t0) > now + FOLGA) poe(p, 't0', now);
  });
  /* por tipo, do mais antigo para o mais novo: vender um bicho muda a posição dos outros */
  const tipos = L => {
      const M = {};
      for (const a of lista(L)) if (a && a.t) (M[a.t] = M[a.t] || []).push(a);
      return M;
    },
    T0 = tipos(ant.farmA),
    T1 = tipos(c.farmA);
  for (const t in T1) {
    const B0 = (T0[t] || []).map(a => num(a.last)),
      L = T1[t].sort((x, y) => num(x.last) - num(y.last));
    while (B0.length < L.length) B0.push(piso0);
    B0.sort((x, y) => x - y);
    L.forEach((a, i) => {
      if (num(a.last) < B0[i] - 1000) poe(a, 'last', B0[i]);
      else if (num(a.last) > now + FOLGA) poe(a, 'last', now);
    });
  }
  return mexeu;
}

function casa(c, ant, now) {
  const H = c.house,
    A = obj(ant.house);
  if (!H || typeof H !== 'object') return false;
  let mexeu = false;
  /* hora no futuro (relógio do aparelho adiantado) não segura ninguém */
  const passada = t => (num(t) > now + FOLGA ? 0 : num(t)),
    r0 = passada(A.rest),
    r1 = num(H.rest);
  if (r1 !== r0 && (r1 < r0 || (r0 && r1 - r0 < DESCANSO) || r1 > now + FOLGA)) {
    H.rest = r0;
    mexeu = true;
  }
  const ate = num(H.rest) + 30 * MIN + FOLGA,
    teto = 5 * Math.max(1, clampN(obj(H.st).cama, 1, 5) | 0);
  for (const f of lista(c.buffs))
    if (f && f.n === 'Descansado') {
      if (num(f.until) > ate) {
        f.until = ate;
        mexeu = true;
      }
      for (const k in f.b) f.b[k] = k === 'xp' || k === 'gold' ? Math.min(num(f.b[k]), teto) : 0;
    }
  const t0 = passada(A.festaT),
    t1 = num(H.festaT);
  if (t1 !== t0 && ((t0 && t1 - t0 < FESTA) || t1 > now + FOLGA)) {
    H.festaT = t0;
    mexeu = true;
  }
  return mexeu;
}

/* porão: 30 escavadas por dia. O que já foi cavado continua cavado, e cada escavada abre no máximo uma sala */
function porao(c, ant, now) {
  const H = c.house,
    p = H && typeof H === 'object' ? H.por : null;
  if (!p) {
    if (!H || !obj(ant.house).por) return false;
    H.por = structuredClone(ant.house.por);
    return true;
  }
  const velho = obj(ant.house).por,
    hoje = Math.floor((now + FOLGA - 3 * HORA) / DIA),
    A = velho || { n: 1, a: [], b: [], d: hoje - 1, q: 0 },
    dA = Math.min(num(A.d), num(p.d) === num(A.d) ? num(A.d) : hoje - 1),
    dias = num(p.d) - dA,
    qA = clampN(A.q, 0, 30),
    usou = dias ? qA + 30 * Math.min(6, dias - 1) + 30 - num(p.q) : qA - num(p.q),
    L = new Set(lista(p.a)),
    B = new Set(lista(p.b)),
    sobe = num(p.n) - num(A.n),
    certo =
      Number.isInteger(p.d) &&
      Number.isInteger(p.q) &&
      p.q >= 0 &&
      p.q <= 30 &&
      p.d <= hoje &&
      dias >= 0 &&
      usou >= 0 &&
      sobe >= 0 &&
      sobe <= usou &&
      num(p.n) <= 5 &&
      L.size <= (sobe ? 4 : Math.max(4, lista(A.a).length)) + 16 * usou &&
      (sobe || (lista(A.a).every(k => L.has(k)) && lista(A.b).every(k => B.has(k))));
  if (certo) return false;
  if (velho) H.por = structuredClone(velho);
  else delete H.por;
  return true;
}

function especializacao(c, ant, b, now) {
  if (!ant.spec || c.spec === ant.spec) return false;
  if (b.esp && now - num(b.esp) < TROCA) {
    c.spec = ant.spec;
    for (const k of ['wheel', 'wheelBy', 'specT']) if (ant[k] !== undefined) c[k] = structuredClone(ant[k]);
    return true;
  }
  b.esp = now;
  return false;
}

/* baú da estrada aberto hoje continua aberto hoje */
function estrada(c, ant, now) {
  const A = obj(ant.rota),
    R = obj(c.rota);
  if (R.d && R.d > diaTxt(now)) {
    if (A.d && A.d <= diaTxt(now)) c.rota = structuredClone(ant.rota);
    else delete c.rota;
    return true;
  }
  if (!A.d || A.d > diaTxt(now) || (R.d && R.d > A.d)) return false;
  if (R.d !== A.d) {
    if (!R.d || R.d < A.d) c.rota = structuredClone(ant.rota);
    return true;
  }
  let mexeu = false;
  R.b = obj(R.b);
  for (const k in obj(A.b))
    if (A.b[k] && !R.b[k]) {
      R.b[k] = A.b[k];
      mexeu = true;
    }
  return mexeu;
}

/* antes = hora do salvamento anterior. Devolve se mudou alguma coisa no personagem (o jogo recebe o valor certo de volta) */
export function prazos(c, ant, b, now, antes) {
  const m = [especializacao(c, ant, b, now), casa(c, ant, now), porao(c, ant, now), estrada(c, ant, now)];
  if (antes) m.push(fazenda(c, ant, antes, now), missoes(c, ant, b, now), favor(c, ant, b, now));
  return m.some(Boolean);
}

/* v191: quanto valem, em ouro, os prêmios recebidos desde o salvamento anterior: missões do dia e da semana, entrada e rei. O servidor sabe
   a conta de cada um, então eles entram inteiros, sem gastar a folga do que não tem registro. Chamar depois de conferir as missões */
export function premios(c, ant, b, now) {
  const lvl = Math.max(1, num(c.lvl)),
    dias = [diaTxt(now), diaTxt(now - DIA)],
    sems = [semTxt(now), semTxt(now - 7 * DIA)],
    um = Math.floor(150 + lvl * 35),
    novos = (campo, chave, valem, n, max) => (n > 0 ? n - conta(b, campo, chave, valem, n, max) : 0);
  let v = 0;
  if (c.daily && typeof c.daily === 'object')
    v += um * novos('pd', c.daily.day, dias, recebidas(c.daily, obj(ant.daily), 'day'), 4);
  if (c.weekly && typeof c.weekly === 'object')
    v += um * 8 * novos('ps', c.weekly.week, sems, recebidas(c.weekly, obj(ant.weekly), 'week'), 3);
  const L = obj(c.login),
    A = obj(ant.login);
  if (L.claimed && !(A.claimed && A.last === L.last))
    v += (300 + lvl * 50) * (num(L.streak) === 4 ? 2 : 1) * novos('pl', L.last, dias, 1, 1);
  for (const k of REIS) {
    const q = obj(obj(c.mrei)[k]),
      a = obj(obj(ant.mrei)[k]);
    if (num(q.ac) === 2 && !(num(a.ac) === 2 && a.d === q.d))
      v += (Math.round(1500 + lvl * 140) + 800) * novos('pr' + k[0], q.d, dias, 1, 1);
    const P0 = lista(obj(ant.favorP)[k]);
    for (const i of lista(obj(c.favorP)[k])) if (!P0.includes(i)) v += [2000, 0, 15000][i] || 0;
  }
  return v;
}

/* v192: o que se ganha fora de luta e o servidor consegue calcular só de olhar o personagem: porão, bichos da fazenda e carinho nos
   bichos da cidade. Entra na caixinha, e o ouro sem origem quase não tem mais folga */
const POR_W = 17,
  resto = v => {
    let h = 2166136261;
    for (let i = 0; i < v.length; i++) h = Math.imul(h ^ v.charCodeAt(i), 16777619);
    return (h >>> 0) % 977;
  },
  sorte = (id, n, x, y) => {
    const s = Math.sin(x * 91.7 + y * 47.3 + n * 311.1 + id) * 43758.5453;
    return s - Math.floor(s);
  },
  /* em prêmios de base: o mesmo que o jogo mostra ao cavar (porTem) */
  embaixo = (id, n, k) => {
    const [x, y] = String(k).split(',').map(Number),
      r = sorte(id, n, x, y);
    if (x === 3 + Math.floor(sorte(id, n, 501, 7) * POR_W) && y === 12 + Math.floor(sorte(id, n, 77, 503) * 3))
      return 0;
    return r < 0.06 ? 14 : r < 0.09 ? 5 : r < 0.102 && y > 6 ? 40 : r < 0.25 ? 0 : r < 0.5 ? 1 : 0;
  },
  FAZ = { galinha: [15, 50], ovelha: [45, 180], vaca: [40, 160], porco: [90, 420] };
export function ganhos(c, ant, b, now, dr) {
  const lvl = Math.max(1, num(c.lvl));
  let v = 0;
  {
    const p = obj(obj(c.house).por),
      a = obj(obj(ant.house).por);
    if (Number.isInteger(p.d) && Number.isInteger(p.q)) {
      const dias = num(p.d) - num(a.d),
        cavou = clampN(dias > 0 ? 30 - p.q + (a.d ? clampN(a.q, 0, 30) : 0) : num(a.q) - p.q, 0, 60),
        P = 60 + lvl * 6,
        id = resto(String(c.id || '')),
        mesmo = num(p.n) === num(a.n),
        J = new Set(mesmo ? lista(a.a) : ['11,2', '11,3', '10,3', '12,3']),
        T = lista(p.a)
          .filter(k => !J.has(k))
          .map(k => embaixo(id, num(p.n), k))
          .sort((x, y) => y - x)
          .slice(0, cavou);
      v += T.reduce((s, q) => s + q, 0) * P;
      /* desceu de subsolo: o que foi cavado no de cima não está mais à vista */
      if (!mesmo && cavou) v += (40 + 3 * Math.max(0, cavou - T.length)) * P;
    }
  }
  {
    const q = obj(c.bichos),
      a = obj(ant.bichos),
      n = clampN(num(q.n) - (a.d === q.d ? num(a.n) : 0), 0, 5);
    if (n)
      v += Math.max(60 + lvl * 12, 400) * (n - conta(b, 'pb', String(q.d), [diaTxt(now), diaTxt(now - DIA)], n, 5));
  }
  for (const t in FAZ) {
    const [min, vale] = FAZ[t],
      de = L =>
        lista(L)
          .filter(a => a && a.t === t)
          .map(a => num(a.last))
          .sort((x, y) => x - y),
      A = de(ant.farmA),
      B = de(c.farmA);
    A.forEach((l, i) => {
      const ate = i < B.length ? B[i] : now; // vendido: o que já tinha feito fica com a pessoa
      v += clampN(Math.ceil((ate - l) / (min * MIN)), 0, (3 + dr / 60 / min) | 0) * vale;
    });
  }
  return v;
}
