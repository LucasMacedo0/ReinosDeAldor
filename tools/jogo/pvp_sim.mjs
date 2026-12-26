/* =====================================================================
   BALANCEAMENTO DO PvP (v110)
   Põe as 24 especializações para lutar entre si usando o próprio código do
   jogo (pvp_motor.mjs), com personagens montados por genItem, roda e pet.

   node ferramentas/pvp_sim.mjs                mostra a tabela dos dois modos
   node ferramentas/pvp_sim.mjs ajustar        ajusta PVP_BAL e PVP_FIRME (js/data/pvpbal.js) e grava
   node ferramentas/pvp_sim.mjs pares          acerto fino de cada confronto (PVP_PAR); rode depois do ajustar
   node ferramentas/pvp_sim.mjs matriz         níveis, sets, roda, pet e atributos diferentes

   Opções no ambiente: N (lutas por confronto), IT (rodadas do ajuste),
   NIVEIS=30,100,1000   MODOS=real,bal   NT (trabalhadores)   SAIDA=arquivo.json
   ===================================================================== */
import fs from 'fs';
import path from 'path';
import { Worker } from 'worker_threads';
import { Campo, JS } from './pvp_motor.mjs';
import { PERFIL } from './pvp_herois.mjs';

/* quem ajusta grava direto no módulo do jogo */
const ARQ_PVP = new URL('../../client/src/dados/balanceamento-pvp.js', import.meta.url).pathname;

const { env } = process,
  acao = process.argv[2] || 'mostrar';
const api = new Campo().api[0],
  ESP = [];
for (const c in api.CLASSES) for (const s of api.CLASSES[c].specs) ESP.push({ c, s: s.id });
const NIVEIS = (env.NIVEIS || '30,100,1000,5000,10000,100000,1000000,10000000,1000000000').split(',').map(Number);
const MODOS = (env.MODOS || 'real,bal').split(',');

/* ---------------- fila de trabalho ---------------- */
const NT = +env.NT || 2;
const equipe = Array.from({ length: NT }, () => {
  const w = new Worker(new URL('./pvp_trab.mjs', import.meta.url));
  w.on('error', e => {
    console.error(e);
    process.exit(1);
  });
  return w;
});
function manda(T) {
  for (const w of equipe) w.postMessage({ T });
}
function faz(L) {
  return new Promise(ok => {
    const R = Array(L.length);
    let prox = 0,
      volta = 0;
    if (!L.length) return ok(R);
    const da = w => {
      if (prox < L.length) {
        w.postMessage({ ...L[prox], i: prox });
        prox++;
      }
    };
    for (const w of equipe) {
      w.removeAllListeners('message');
      w.on('message', m => {
        R[m.i] = m.r;
        if (++volta === L.length) ok(R);
        else da(w);
      });
      da(w);
      da(w);
    }
  });
}

/* ---------------- todos contra todos ---------------- */
/* sets idênticos: a mesma semente dá as mesmas peças e extras para os dois; o tipo de set muda de uma luta para outra */
const SETS_IG = [
  { r: 4, af: 'azar', roda: 'boa' },
  { r: 5, af: 'bons', roda: 'boa' },
  { r: 4, af: 'bons', roda: 'igual' },
  { r: 5, af: 'bons', roda: 'boa', pet: 'dragao', petLvl: 1000, lado: 'som' },
  { r: 3, af: 'azar', roda: 'boa' },
];
let volta = 0;
function rodada(casos, n) {
  const L = [],
    K = [];
  for (const [modo, lvl] of casos)
    for (let i = 0; i < ESP.length; i++)
      for (let j = i + 1; j < ESP.length; j++)
        for (let k = 0; k < n; k++) {
          const o = SETS_IG[(volta + i + j + k) % SETS_IG.length];
          L.push({
            A: { ...ESP[i], l: lvl, o },
            B: { ...ESP[j], l: lvl, o },
            eq: modo === 'bal',
            n: 1,
            sem: Math.floor(Math.random() * 1e6),
          });
          K.push([modo + ' ' + lvl, i, j]);
        }
  volta++;
  /* embaralha para cada trabalhador pegar um pouco de tudo */
  return faz(L).then(R => {
    const M = {};
    R.forEach((r, q) => {
      const [k, i, j] = K[q],
        m = (M[k] = M[k] || {
          W: ESP.map(() => 0),
          N: ESP.map(() => 0),
          D: ESP.map(() => 0),
          S: ESP.map(() => 0),
          TT: ESP.map(() => 0),
          P: {},
          F: {},
          t: 0,
          n: 0,
          G: [],
          umSo: 0,
          emp: 0,
          T: [],
          sv: [0, 0, 0],
        });
      m.W[i] += r.w;
      m.W[j] += 1 - r.w;
      m.N[i]++;
      m.N[j]++;
      m.D[i] += r.dps[0];
      m.D[j] += r.dps[1];
      m.S[i] += r.sobra;
      m.S[j] -= r.sobra;
      m.TT[i] += r.t;
      m.TT[j] += r.t;
      const p = ESP[i].s + ' x ' + ESP[j].s;
      (m.P[p] = m.P[p] || []).push(r.w);
      (m.F[p] = m.F[p] || []).push(r.sobra);
      m.t += r.t;
      m.T.push(r.t);
      m.n++;
      m.G.push(...r.golpes);
      m.umSo += r.umSo;
      m.emp += r.emp;
      m.sv = m.sv.map((v, x) => Math.max(v, r.sv[x]));
    });
    return M;
  });
}
const pct = v => (v * 100).toFixed(1).padStart(5) + '%';
const quant = (L, q) => {
  const a = L.slice().sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(a.length * q))];
};
function resumo(M) {
  const ks = Object.keys(M),
    O = {};
  console.log('especialização'.padEnd(14) + ks.map(k => k.padStart(16)).join('') + '     média');
  ESP.forEach(({ s }, i) => {
    const v = ks.map(k => M[k].W[i] / M[k].N[i]);
    O[s] = Object.fromEntries(ks.map((k, x) => [k, +v[x].toFixed(3)]));
    console.log(
      s.padEnd(14) +
        v.map(x => (pct(x) + (x < 0.4 || x > 0.6 ? '!' : ' ')).padStart(16)).join('') +
        '  ' +
        pct(v.reduce((a, b) => a + b, 0) / v.length),
    );
  });
  for (const k of ks) {
    const m = M[k],
      V = Object.entries(m.P).map(([p, L]) => [p, L.reduce((a, b) => a + b, 0) / L.length, L.length]);
    O[k] = {
      t: m.t / m.n,
      t10: quant(m.T, 0.1),
      t90: quant(m.T, 0.9),
      g50: quant(m.G, 0.5),
      g99: quant(m.G, 0.99),
      gMax: quant(m.G, 1),
      umSo: m.umSo,
      emp: m.emp,
      n: m.n,
      sv: m.sv,
    };
    console.log(
      `${k}: ${m.n} lutas · duração média ${O[k].t.toFixed(0)} s (10%: ${O[k].t10.toFixed(0)}, 90%: ${O[k].t90.toFixed(0)}) · maior golpe: metade das lutas até ${pct(O[k].g50)}, 99% até ${pct(O[k].g99)}, máximo ${pct(O[k].gMax)} · mortes num golpe ${m.umSo} · empates ${m.emp} · uso do limite do servidor (golpe, reserva, dano que aguenta) ${m.sv.map(x => x.toFixed(2)).join(' ')}`,
    );
    if (V[0][2] >= 10)
      console.log(
        '  confrontos mais desiguais:',
        V.sort((a, b) => Math.abs(b[1] - 0.5) - Math.abs(a[1] - 0.5))
          .slice(0, 8)
          .map(q => `${q[0]} ${(q[1] * 100).toFixed(0)}%`)
          .join(' · '),
        '· fora de 20-80%:',
        V.filter(q => q[1] < 0.2 || q[1] > 0.8).length + '/' + V.length,
      );
  }
  return O;
}

/* ---------------- ajuste automático ---------------- */
/* Quem ganha demais perde dano (no modo em que ganhou) e firmeza (nos dois); quem perde demais ganha.
   Primeiras rodadas: olha a folga das lutas (vida que sobra), que chega perto rápido.
   Depois: a porcentagem de vitórias, com passo pequeno. O dano de todos juntos acerta a duração (DUR, em segundos). */
const DUR = +env.DUR || 50,
  FIRME = [0.35, 1.5],
  LARGO = +(env.LARGO || 0.1);
async function ajustar() {
  const IT = +env.IT || 14,
    n = +env.N || 1,
    cedo = Math.floor(IT * (env.CEDO ?? 0.4)),
    passo = +env.PASSO || 1;
  const casos = MODOS.flatMap(m => NIVEIS.map(l => [m, l])),
    nomes = ESP.map(q => q.s),
    hist = [];
  const T = { firme: {}, bal: {}, real: {} };
  for (const s of nomes) {
    T.firme[s] = api.PVP_FIRME[s];
    T.bal[s] = api.PVP_BAL.dmg[s];
    T.real[s] = T.bal[s] * api.PVP_BAL.real[s];
  }
  const tabelas = t => ({
    firme: { ...t.firme },
    dmg: { ...t.bal },
    real: Object.fromEntries(nomes.map(s => [s, t.real[s] / t.bal[s]])),
  });
  for (let it = 0; it < IT; it++) {
    const M = await rodada(casos, n);
    let pior = 0;
    const txt = [],
      soma = nomes.map(() => 0);
    for (const modo of MODOS) {
      const ks = Object.keys(M).filter(k => k.startsWith(modo)),
        t = ks.reduce((a, k) => a + M[k].t / M[k].n, 0) / ks.length,
        ritmo = Math.pow(t / DUR, 0.5);
      nomes.forEach((s, i) => {
        const media = c => ks.reduce((a, k) => a + M[k][c][i] / M[k].N[i], 0) / ks.length,
          e = media('W') - 0.5;
        const passa = passo * (it < cedo ? media('S') * 0.2 : e * (it < IT * 0.6 ? 0.08 : 0.04));
        /* quem sempre luta devagar (ou depressa) demais troca firmeza por dano (ou o contrário): deixa os confrontos menos desiguais */
        const x = Math.log(media('TT') / t),
          lento = Math.sign(x) * Math.max(0, Math.abs(x) - LARGO) * (it < IT * 0.7 ? 0.4 : 0.1);
        pior = Math.max(pior, Math.abs(e));
        soma[i] += (passa + lento) / MODOS.length;
        T[modo][s] *= Math.exp(lento * 0.9 - passa) * ritmo;
      });
      txt.push(`${modo} ${t.toFixed(0)} s`);
    }
    nomes.forEach((s, i) => (T.firme[s] = Math.min(FIRME[1], Math.max(FIRME[0], T.firme[s] * Math.exp(-soma[i])))));
    const novo = tabelas(T);
    manda(novo);
    hist.push(novo);
    console.log(`rodada ${it + 1}: maior desvio ${pct(pior)} · ${txt.join(' · ')}`);
  }
  /* fica com a média das últimas rodadas: menos sorte no resultado */
  const U = hist.slice(-Math.max(1, Math.floor(IT * 0.4)));
  const tab = q =>
    '{\n' +
    nomes
      .reduce((L, s, i) => {
        if (i % 6 === 0) L.push([]);
        L[L.length - 1].push(`${s}: ${+(U.reduce((a, h) => a + h[q][s], 0) / U.length).toFixed(3)}`);
        return L;
      }, [])
      .map(l => '  ' + l.join(', ') + ',')
      .join('\n') +
    '\n}';
  const f = ARQ_PVP;
  let q = fs.readFileSync(f, 'utf8');
  q = q
    .replace(
      /const PVP_BAL = \{[\s\S]*?\n\};/,
      () => `const PVP_BAL = { dmg: ${tab('dmg')}, real: ${tab('real')} };`,
    )
    .replace(/const PVP_FIRME = \{[\s\S]*?\n\}/, () => 'const PVP_FIRME = ' + tab('firme'));
  fs.writeFileSync(f, q);
}

/* depois do ajuste geral: acerto fino de cada confronto (PVP_PAR), sem mexer nas outras tabelas */
async function pares() {
  const IT = +env.IT || 4,
    n = +env.N || 2,
    TETO = 20,
    casos = MODOS.flatMap(m => NIVEIS.map(l => [m, l])),
    V = ESP.map(() => ESP.map(() => 0));
  const ordem = api.PVP_ESP,
    em = ESP.map(q => ordem.indexOf(q.s));
  for (const a of ordem) (api.PVP_PAR[a] || []).forEach((v, k) => (V[ordem.indexOf(a)][ordem.indexOf(a) + 1 + k] = v));
  const tabela = () =>
    Object.fromEntries(ordem.slice(0, -1).map((a, i) => [a, V[i].slice(i + 1).map(v => Math.round(v))]));
  for (let it = 0; it < IT; it++) {
    const M = await rodada(casos, n),
      F = {};
    let ruim = 0;
    for (const k in M) for (const p in M[k].F) (F[p] = F[p] || []).push(...M[k].F[p]);
    for (let i = 0; i < ESP.length; i++)
      for (let j = i + 1; j < ESP.length; j++) {
        const L = F[ESP[i].s + ' x ' + ESP[j].s],
          m = L.reduce((a, b) => a + b, 0) / L.length;
        if (Math.abs(m) > 0.15) ruim++;
        const [a, b, s] = em[i] < em[j] ? [em[i], em[j], 1] : [em[j], em[i], -1];
        V[a][b] = Math.max(-TETO, Math.min(TETO, V[a][b] - s * m * 20 * (it < 2 ? 1 : 0.6)));
      }
    manda({ par: tabela() });
    console.log(`rodada ${it + 1}: ${ruim} de 276 confrontos com folga acima de 15%`);
  }
  const f = ARQ_PVP,
    t = tabela();
  fs.writeFileSync(
    f,
    fs.readFileSync(f, 'utf8').replace(
      /const PVP_PAR = \{[\s\S]*?\n?\};/,
      () =>
        'const PVP_PAR = {\n' +
        Object.entries(t)
          .map(([a, L]) => `  ${a}: [${L.join(', ')}],`)
          .join('\n') +
        '\n};',
    ),
  );
}

/* ---------------- níveis, sets, roda, pet e atributos ---------------- */
async function matriz() {
  const N = +env.N || 48,
    S = {},
    junta = async (nome, L) => {
      const J = [];
      for (const [t, a, b, eq] of L)
        for (let k = 0; k < ESP.length; k++)
          J.push({
            A: { ...ESP[k], l: a.l, o: a.o },
            B: { ...ESP[env.OUTRA ? (k * 7 + 5) % 24 : k], l: b.l, o: b.o },
            eq: !!eq,
            n: Math.max(1, Math.round(N / ESP.length)),
            sem: k * 100,
            t,
          });
      const R = await faz(J),
        O = {};
      R.forEach((r, i) => {
        const q = (O[J[i].t] = O[J[i].t] || { w: 0, n: 0, t: 0, G: [], u: 0, sv: 0 });
        q.w += r.w;
        q.n += r.n;
        q.t += r.t;
        q.G.push(...r.golpes.filter((_, x) => !(x & 1)));
        q.u += r.umSo;
        q.sv = Math.max(q.sv, r.sv[2]);
      });
      console.log('\n## ' + nome);
      S[nome] = {};
      for (const t in O) {
        const q = O[t];
        S[nome][t] = { w: q.w / q.n, t: q.t / q.n, g: quant(q.G, 0.5), gm: quant(q.G, 1), u: q.u / q.n };
        console.log(
          `${t.padEnd(52)} vence ${pct(q.w / q.n)} · ${(q.t / q.n).toFixed(1).padStart(6)} s · maior golpe dele ${pct(quant(q.G, 0.5))} (máx. ${pct(quant(q.G, 1))}) · luta de 1 golpe ${pct(q.u / q.n)}`,
        );
      }
    };
  const h = (l, o) => ({ l, o }),
    base = { r: 4, af: 'bons', roda: 'boa' },
    so = (env.SO || '').split(',').filter(Boolean),
    quer = n => !so.length || so.includes(n);
  if (quer('nivel'))
    await junta('Diferença de nível', [
      ['5 mil bom x 10 mil médio', h(5e3, PERFIL.bom), h(1e4, PERFIL.medio)],
      ['5 mil bom x 10 mil ruim', h(5e3, PERFIL.bom), h(1e4, PERFIL.ruim)],
      ['5 mil bom x 10 mil bom', h(5e3, PERFIL.bom), h(1e4, PERFIL.bom)],
      ['5 mil médio x 10 mil médio', h(5e3, PERFIL.medio), h(1e4, PERFIL.medio)],
      ['100 x 200 (iguais)', h(100, base), h(200, base)],
      ['1 mil x 5 mil (iguais)', h(1e3, base), h(5e3, base)],
      ['1 mil bom x 5 mil ruim', h(1e3, PERFIL.bom), h(5e3, PERFIL.ruim)],
      ['1 mil bom x 10 mil ruim', h(1e3, PERFIL.bom), h(1e4, PERFIL.ruim)],
      ['10 milhões bom x 500 mil bom', h(1e7, PERFIL.bom), h(5e5, PERFIL.bom)],
      ['10 milhões ruim x 500 mil bom', h(1e7, PERFIL.ruim), h(5e5, PERFIL.bom)],
      ['10 milhões ruim x 500 mil médio', h(1e7, PERFIL.ruim), h(5e5, PERFIL.medio)],
      ['10 milhões bom x 10 milhões ruim', h(1e7, PERFIL.bom), h(1e7, PERFIL.ruim)],
      ['10 milhões bom x 10 milhões médio', h(1e7, PERFIL.bom), h(1e7, PERFIL.medio)],
      ['1 bilhão x nível 1 (sem nada)', h(1e9, PERFIL.medio), h(1, { r: 0, ref: 0, roda: 'vazia' })],
      [
        '1 bilhão sem nada x nível 1',
        h(1e9, { r: 0, ref: 0, il: 1, roda: 'vazia' }),
        h(1, { r: 0, ref: 0, roda: 'vazia' }),
      ],
    ]);
  if (quer('set'))
    for (const l of [100, 1e4, 1e7])
      await junta('Set, nível ' + l, [
        ['mítico +10 x lendário +10', h(l, { ...base, r: 5, ref: 10 }), h(l, { ...base, ref: 10 })],
        ['lendário +8 x raro +4', h(l, base), h(l, { ...base, r: 2 })],
        ['lendário +8 x comum', h(l, base), h(l, { ...base, r: 0 })],
        ['mítico +15 x mítico +0', h(l, { ...base, r: 5, ref: 15 }), h(l, { ...base, r: 5, ref: 0 })],
        ['mítico +10 x comum', h(l, { ...base, r: 5, ref: 10 }), h(l, { ...base, r: 0 })],
        ['lendário x itens de nível 10× menor', h(l, base), h(l, { ...base, il: Math.max(1, l / 10) })],
        ['lendário x sem equipamento', h(l, base), h(l, { ...base, semSet: 1 })],
        ['extras bons x extras ao acaso', h(l, base), h(l, { ...base, af: 'azar' })],
      ]);
  if (quer('roda'))
    for (const l of [100, 1e4, 1e7])
      await junta('Roda, nível ' + l, [
        ['boa x espalhada por igual', h(l, base), h(l, { ...base, roda: 'igual' })],
        ['boa x vazia', h(l, base), h(l, { ...base, roda: 'vazia' })],
        ['boa x quase tudo em ouro e experiência', h(l, base), h(l, { ...base, roda: 'ruim' })],
        ['balanceado: boa x espalhada', h(l, base), h(l, { ...base, roda: 'igual' }), 1],
      ]);
  if (quer('pet'))
    await junta('Pet, nível 1.000', [
      ['pet nível 50 x sem pet', h(1e3, { ...base, pet: 'dragao', petLvl: 50 }), h(1e3, base)],
      [
        'pet nível 1.000 Sombrio x sem pet',
        h(1e3, { ...base, pet: 'dragao', petLvl: 1000, lado: 'som', petEq: 4 }),
        h(1e3, base),
      ],
      [
        'pet nível 1.000 Divino x sem pet',
        h(1e3, { ...base, pet: 'tartaruga', petLvl: 1000, lado: 'div', petEq: 4 }),
        h(1e3, base),
      ],
      [
        'Sombrio x Divino',
        h(1e3, { ...base, pet: 'dragao', petLvl: 1000, lado: 'som', petEq: 4 }),
        h(1e3, { ...base, pet: 'dragao', petLvl: 1000, lado: 'div', petEq: 4 }),
      ],
      [
        'pet nível 1.000 x pet nível 50',
        h(1e3, { ...base, pet: 'dragao', petLvl: 1000, lado: 'som' }),
        h(1e3, { ...base, pet: 'dragao', petLvl: 50 }),
      ],
      [
        'balanceado: pet nível 1.000 x sem pet',
        h(1e3, { ...base, pet: 'dragao', petLvl: 1000, lado: 'som' }),
        h(1e3, base),
        1,
      ],
    ]);
  if (quer('extra'))
    await junta(
      'Extras escolhidos x extras ao acaso (nível 5 mil, mítico +10)',
      ['bons', 'ataque', 'defesa', 'atk', 'hp', 'def', 'crit', 'critDmg', 'aspd', 'cdr', 'sk', 'ls'].map(k => [
        ['bons', 'ataque', 'defesa'].includes(k) ? 'grupo ' + k : 'só ' + k,
        h(5e3, { ...base, r: 5, ref: 10, af: k }),
        h(5e3, { ...base, r: 5, ref: 10, af: 'azar' }),
      ]),
    );
  if (quer('nos'))
    await junta(
      'Roda toda num atributo só x roda boa (nível 5 mil)',
      [
        'atk',
        'hp',
        'def',
        'crit',
        'aspd',
        'sk',
        'critDmg',
        'cdr',
        'mspd',
        'mpr',
        'ls',
        'refl',
        'heal',
        'dot',
        'aoe',
        'summ',
      ].map(k => ['só ' + k, h(5e3, { ...base, roda: k }), h(5e3, base)]),
    );
  if (quer('conj'))
    await junta(
      'Conjunto de 6 peças x o mesmo set sem conjunto (nível 5 mil)',
      api.SETS.map(q => [q.id, h(5e3, { ...base, set: q.id, pecas: 6 }), h(5e3, base)]),
    );
  if (quer('gema'))
    await junta(
      'Todas as gemas iguais x gemas misturadas (nível 5 mil, mítico)',
      ['rubi', 'safira', 'esmeralda', 'topazio'].map(k => [
        k,
        h(5e3, { ...base, r: 5, gema: k }),
        h(5e3, { ...base, r: 5 }),
      ]),
    );
  return S;
}

const t0 = Date.now();
let saida = null;
if (acao === 'ajustar') await ajustar();
else if (acao === 'pares') await pares();
else if (acao === 'matriz') saida = await matriz();
else {
  const M = await rodada(
    MODOS.flatMap(m => (m === 'bal' && !env.NIVEIS ? [30, 1000, 1e6, 1e9] : NIVEIS).map(l => [m, l])),
    +env.N || 2,
  );
  saida = resumo(M);
}
if (env.SAIDA && saida) fs.writeFileSync(env.SAIDA, JSON.stringify(saida, null, 1));
console.log(`\n${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(0);
