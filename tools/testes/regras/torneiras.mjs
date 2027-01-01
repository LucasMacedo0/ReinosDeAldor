/* v194: um dia inteiro pedindo cada prêmio avulso sem parar. Nenhum pode pagar mais do que dá para conseguir jogando.
   npx esbuild tools/testes/regras/torneiras.mjs --bundle --platform=node --format=esm --external:cloudflare:workers --outfile=/tmp/t.mjs && node /tmp/t.mjs */
import { Oficios } from '../../../server/duraveis/world/oficios.js';
import { mensagensSorteios } from '../../../server/duraveis/world/sorteios.js';
import { petPecas, petVolta } from '../../../server/servicos/conferencia/pet-pecas.js';
import { riqueza, vGema } from '../../../server/servicos/conferencia/valor.js';
import { juntaForja } from '../../../server/servicos/restaura.js';

let mal = 0,
  T = Date.parse('2027-01-10T00:00:30-03:00'),
  u = 1;
const ok = (c, t) => (c ? console.log('ok   ' + t) : (mal++, console.log('FALHOU ' + t)));
Date.now = () => T;
function mundo(at) {
  const S = new Map(),
    q = { B: {}, c: { prof: { min: { l: 60 }, erva: { l: 60 } }, pic: 5, rod: 3, mina: 10 }, t: T },
    sock = [{ serializeAttachment() {} }, at],
    banco = {
      bind: () => banco,
      first: async () => ({ v: 'x'.repeat(32) }),
      run: async () => ({ meta: { changes: 1 } }),
    };
  return {
    ...Oficios,
    ...mensagensSorteios,
    ctx: {
      storage: { get: async k => structuredClone(S.get(k)), put: async (k, v) => void S.set(k, structuredClone(v)) },
    },
    env: { DB: { prepare: () => banco } },
    colheDe: () => q,
    colheFicha: async () => ({}),
    horaJogo: () => 22,
    tpPago() {},
    all: () => [sock],
    send: (w, o) => (at.veio = o),
    falha: (a, e) => console.log(a, e),
  };
}
const novo = o => ({ uid: ++u, cid: 'c' + u, name: 'x', cls: 'mago', lvl: 300, map: 'c:nevalia', rn: null, ...o });
async function dia(at, pede, passo = 2700) {
  const W = mundo(at),
    t0 = T;
  let n = 0;
  while (T - t0 < 86300e3) {
    T += passo;
    n += (await pede(W)) || 0;
  }
  T = t0;
  return n;
}
for (const [nome, o, max, at] of [
  ['trigo da horta (8 canteiros, 3 minutos)', { of1: 'hor', s: 'trigo' }, 9700],
  ['erva-sangue (12 minutos)', { of1: 'hor', s: 'erva_s' }, 2430],
  ['semente que não existe', { of1: 'hor', s: 'constructor' }, 0],
  ['gema pequena', { of1: 'gem', q: 1 }, 120],
  ['gema grande', { of1: 'gem', q: 3 }, 124],
  ['Besta de Gelo', { of1: 'arr', q: 'neve' }, 150],
  ['Ave do Trovão', { of1: 'arr', q: 'trovao' }, 150],
  ['Fantasma do Velho Herói', { of1: 'arr', q: 'heroi' }, 80],
  ['baú escondido', { of1: 'sec', nv: 9e9 }, 100, { map: '', rn: ['esgotos', 50] }],
]) {
  const n = await dia(novo(at), async W => ((await W.oficioFaz(W.all()[0][1], { ...o })).d ? 1 : 0));
  ok(n <= max, `${nome}: ${n} num dia (no máximo ${max})`);
}
{
  const at = novo({ map: '', rn: ['esgotos', 50] }),
    n = await dia(
      at,
      async W => {
        await W.kl({ ws: 0, a: at, m: { n: 1, L: Array(24).fill(['esgotos', 1, 9e9, 1]) }, t: T, save() {} });
        return at.veio.L.filter(Boolean).length;
      },
      20e3,
    );
  ok(n > 150 && n <= 200, `itens do baú escondido: ${n} num dia (no máximo 200)`);
}
{
  /* horta de verdade: 8 canteiros de uma vez, três vezes seguidas no intervalo certo */
  const at = novo(),
    W = mundo(at);
  let n = 0;
  for (let k = 0; k < 12; k++) {
    for (let i = 0; i < 8; i++) n += (await W.oficioFaz(at, { of1: 'hor', s: 'cenoura' })).d ? 1 : 0;
    T += 6.4 * 60e3;
  }
  ok(n === 96, `quem colhe os 8 canteiros a cada volta recebe tudo (${n} de 96)`);
}
{
  /* peças de pet: caiu, fundiu, vendeu */
  const p = (i, r, r0 = r) => ({ u: `a${i}_r${r0}`, s: 'arma', r, ref: 0 }),
    H = L => ({ lvl: 300, pets: { itens: L, owned: {} } }),
    sel = (L, n) => new Map(L.map(e => [e.u, n])),
    b = {},
    T0 = 1.8e12,
    A = Array.from({ length: 90 }, (_, i) => p(i, 1));
  ok(petPecas(H(A), H([]), b, 60, sel(A, T0)) === 0, '90 peças que caíram entram de graça');
  const F = A.slice(0, 30).map((e, i) => p('f' + i, 2));
  ok(
    petPecas(H([...A.slice(0, 1).map(e => ({ ...e, r: 2 })), ...A.slice(3)]), H(A), b, 60, new Map()) === 0,
    'três viram uma da raridade de cima sem custo',
  );
  ok(petPecas(H([...A, ...F]), H(A), b, 60, sel(F, T0 - 1000)) > 1e5, 'peça que já tinha saído custa o preço do baú');
  ok(petVolta(b, T0 - 3e5) && !petVolta(b, T0 - 1000), 'peça vendida há mais tempo não entra');
  ok(
    petPecas(H([{ ...p('z', 5, 0) }]), H([]), b, 60, new Map([['az_r0', T0 + 5]])) > 1e6,
    'comum escrita como Mítica paga',
  );
}
{
  /* v195: fundir antes de o jogo salvar. O servidor só vê a peça que ficou */
  const p = (i, r, r0 = r) => ({ u: `n${i}_r${r0}`, s: 'arma', r, ref: 0 }),
    H = L => ({ lvl: 300, pets: { itens: L, owned: {} } }),
    T0 = 1.8e12,
    sel = (L, n) => new Map(L.map(e => [e.u, n])),
    fund = Array.from({ length: 10 }, (_, i) => p('q' + i, 2, 1));
  ok(
    petPecas(H(fund), H([]), {}, 60, sel(fund, T0), {}, 90) === 0,
    '30 que caíram, fundidas em 10 antes de salvar: de graça',
  );
  ok(petPecas(H(fund), H([]), {}, 60, sel(fund, T0), {}, 0) > 1e5, 'a mesma coisa sem ter caído nada: paga');
  const preco = 59000,
    lp = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`k${i}_r1`, [preco, T0, 3]])),
    L = [0, 1, 2, 3]
      .map(i => ({ u: `k${i}_r1`, s: 'arma', r: 2, ref: 0 }))
      .concat([12, 13].map(i => ({ u: `k${i}_r1`, s: 'arma', r: 1, ref: 0 }))),
    b = { ta: T0 - 60e3 },
    v = petPecas(H(L), H([]), b, 60, sel(L, T0), lp, 0);
  ok(
    v > 0.6 * 14 * preco && v <= 14 * preco,
    `14 baús comprados e fundidos antes de salvar custam os 14 (${v} de ${14 * preco})`,
  );
  ok(petPecas(H(L), H(L), b, 60, new Map(), lp, 0) === 0, 'e não são cobrados de novo no salvamento seguinte');
}
{
  /* restaurar cópia */
  const i = (uid, r, ref, o) => ({ uid, slot: 'arma', r, ref, ilvl: 10, sock: [null], ...o }),
    c = { gold: 1000, inv: [i(1, 2, 0), i(2, 4, 3, { sock: ['rubi_3', null] }), i(3, 3, 0)], eq: {} },
    at = { gold: 10, inv: [i(1, 2, 9), i(20, 5, 3), i(7, 4, 0), i(8, 1, 0)], eq: {} },
    falta = juntaForja(
      c,
      at,
      {
        rg: 103400,
        mz: [['2|arma', 20]],
        b: {
          rg: 103400,
          rh: [
            [50, 3400],
            [90, 4000],
          ],
        },
      },
      50,
    );
  ok(c.inv[0].ref === 9, 'refino feito depois da cópia continua');
  ok(c.inv[1].uid === 20 && c.inv[1].sock[0] === 'rubi_3', 'o Lendário forjado volta como o Mítico dele, com a gema');
  ok(c.inv[2].uid === 3, 'o que sumiu volta');
  ok(c.inv.length === 4 && c.inv[3].uid === 7, 'o Lendário ganho depois fica, e o item comum não entulha a mochila');
  ok(c.gold === 0 && falta === 99000, `o gasto da forja continua gasto (ouro ${c.gold}, falta ${falta})`);
  const c2 = { gold: 1e6, inv: [i(1, 2, 0)], eq: {} };
  juntaForja(c2, { gold: 10, inv: [i(1, 2, 9)], eq: {} }, { rg: 9e9, b: { rg: 9e9 } }, 50);
  ok(c2.gold < 1e6 - 1000, `cópia antiga, sem a marca: paga pelo menos o que a peça subiu (ouro ${c2.gold})`);
}
{
  /* v195: gema vale o preço do nível, solta ou no engaste, e nada na loja, na fusão ou na Forja de Gemas dá lucro */
  for (const L of [1, 60, 300, 6000]) {
    const c = o => ({ lvl: L, gold: 0, inv: [], eq: {}, mats: {}, gems: {}, ...o }),
      it = sock => ({ uid: 1, slot: 'arma', r: 4, ilvl: L, ref: 0, sock }),
      solta = riqueza(c({ gems: { rubi_5: 1 }, inv: [it([null, null])] })),
      presa = riqueza(c({ inv: [it(['rubi_5', null])] })),
      forja = { gold: 60000 + L * 1200, mats: { fragmento: 250, cristal: 60, adamantita: 40 }, gems: { rubi_5: 5 } };
    ok(Math.abs(solta - presa) < 1, `nível ${L}: gema solta e engastada valem igual`);
    ok(Math.abs(3 * vGema(2, L) - vGema(3, L)) < 1, `nível ${L}: fundir três não muda o valor`);
    ok(riqueza(c(forja)) >= riqueza(c({ gems: { rubi_6: 1 } })), `nível ${L}: forjar a Mítica não dá lucro`);
    ok(
      riqueza(c({ gems: { rubi_6: 1 } })) > 5 * vGema(5, L) + 0.5 * forja.gold,
      `nível ${L}: escrever uma Mítica custa as cinco Imperiais e a forja`,
    );
    ok(630 + 63 * L >= vGema(1, L) && 3276 + 226.8 * L >= vGema(2, L), `nível ${L}: comprar na loja não dá lucro`);
  }
}
console.log(mal ? `${mal} FALHOU` : 'tudo certo');
process.exit(mal ? 1 : 0);
