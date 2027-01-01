/* v194: um dia inteiro pedindo cada prêmio avulso sem parar. Nenhum pode pagar mais do que dá para conseguir jogando.
   npx esbuild tools/testes/regras/torneiras.mjs --bundle --platform=node --format=esm --external:cloudflare:workers --outfile=/tmp/t.mjs && node /tmp/t.mjs */
import { Oficios } from '../../../server/duraveis/world/oficios.js';
import { mensagensSorteios } from '../../../server/duraveis/world/sorteios.js';
import { petPecas, petVolta } from '../../../server/servicos/conferencia/pet-pecas.js';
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
  /* restaurar cópia */
  const i = (uid, r, ref, o) => ({ uid, slot: 'arma', r, ref, ilvl: 10, sock: [null], ...o }),
    c = { gold: 1000, inv: [i(1, 2, 0), i(2, 4, 3, { sock: ['rubi_3', null] }), i(3, 3, 0)], eq: {} },
    at = { gold: 10, inv: [i(1, 2, 9), i(20, 5, 3), i(7, 4, 0), i(8, 1, 0)], eq: {} },
    falta = juntaForja(
      c,
      at,
      {
        rg: 5000,
        mz: [['2|arma', 20]],
        b: {
          rg: 5000,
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
  ok(c.gold === 0 && falta === 600, `o gasto da forja continua gasto (ouro ${c.gold}, falta ${falta})`);
}
console.log(mal ? `${mal} FALHOU` : 'tudo certo');
process.exit(mal ? 1 : 0);
