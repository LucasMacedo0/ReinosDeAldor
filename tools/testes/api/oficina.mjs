/* Oficina no servidor (v180): refino, forja, encantamento, itens novos e o que o salvamento recusa. Precisa do servidor com SELO_JA=1.
   uso: node oficina.mjs --url http://127.0.0.1:8923 */
const URL0 = process.argv[process.argv.indexOf('--url') + 1];
let ok = 0,
  ruim = 0;
const T = (n, c, x = '') => (c ? ok++ : (ruim++, console.log('FALHA', n, x)));
const LOGIN = 'ofi' + Date.now().toString(36).slice(-6);
let ck = '';
const H = () => ({ 'x-aldor': '1', 'content-type': 'application/json', cookie: ck });
const api = async (p, b, m = p === 'save' ? 'PUT' : 'POST') => {
  const r = await fetch(URL0 + '/api/' + p, { method: m, headers: H(), body: b ? JSON.stringify(b) : undefined });
  const c = r.headers.get('set-cookie');
  if (c) ck = c.split(';')[0];
  return { s: r.status, ...(await r.json().catch(() => ({}))) };
};
/* a primeira conta do banco é a do ADM, que o servidor não confere: cria uma antes */
await api('register', { login: 'p' + LOGIN, email: 'p' + LOGIN + '@t.co', senha: 'senha-teste-1' });
ck = '';
const r0 = await api('register', { login: LOGIN, email: LOGIN + '@t.co', senha: 'senha-teste-1' });
T('conta', r0.s === 200, JSON.stringify(r0));
const cid = 'c' + LOGIN + 'aa';
let c = {
    id: cid,
    name: 'Oficina',
    cls: 'mago',
    spec: 'arcano',
    lvl: 1,
    xp: 0,
    gold: 100,
    fichas: 0,
    inv: [],
    eq: {},
    mats: {},
    gems: {},
    wheel: {},
    pets: { owned: {}, active: null },
    buffs: [],
    dung: {},
    story: { c: 0, p: 0 },
  },
  rev = 0;
const salva = async (d, sid = 'aba1') => {
  const r = await api('save', { sid, chars: [d], revs: { [cid]: rev }, del: [] });
  if (process.env.VE) console.log(JSON.stringify(r).slice(0, 300));
  if (r.revs && r.revs[cid]) rev = r.revs[cid];
  if (r.fix && r.fix.tudo) c = structuredClone(r.fix.tudo);
  else c = structuredClone(d);
  return r;
};
await salva(c);
const ws = await new Promise(async res => {
  const W = globalThis.WebSocket || (await import('ws')).default;
  const w = new W(URL0.replace('http', 'ws') + '/api/ws', { headers: { cookie: ck } });
  w.onopen = () => res(w);
  w.onerror = e => (console.log('ws', e.message), res(null));
});
const esp = new Map();
let n = 0;
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.t === 'lvr' && esp.has(m.n)) esp.get(m.n)(m);
  if (m.t === 'mtr' && esp.has('m' + m.i)) esp.get('m' + m.i)(m);
};
const pede = o =>
  new Promise(r => {
    const k = ++n;
    esp.set(k, r);
    ws.send(JSON.stringify({ t: 'lv', n: k, id: 'x' + k, ...o }));
    setTimeout(() => r({ e: 'nada' }), 5000);
  });
const dorme = ms => new Promise(r => setTimeout(r, ms));
ws.send(
  JSON.stringify({
    t: 'hello',
    cid,
    name: 'Oficina',
    cls: 'mago',
    spec: 'arcano',
    lvl: 1,
    map: 'c:aurora',
    x: 5,
    y: 5,
    look: {},
  }),
);
await dorme(1500);

/* item novo do servidor entra; o mesmo item inventado não */
let q = await pede({ k: 'item', por: 'loja', r: 1, slot: 'arma' });
T('loja devolve item', q.it && q.it.slot === 'arma' && q.it.g, JSON.stringify(q).slice(0, 200));
c.inv.push(q.it);
await salva(c);
T('item assinado fica', c.inv.length === 1, c.inv.length);
const falso = { ...structuredClone(q.it), uid: 123456, name: 'Inventado' };
await salva({ ...c, inv: [...c.inv, falso] });
T('item inventado não entra', c.inv.length === 1 && !c.inv.some(i => i.uid === 123456), c.inv.length);
const it = c.inv[0];
await salva({ ...c, inv: [{ ...structuredClone(it), ref: 9 }] });
T('refino escrito à mão volta', c.inv[0].ref === 0, c.inv[0].ref);
await salva({ ...c, inv: [{ ...structuredClone(it), aff: [{ stat: 'atk', v: 5, n: 'da Força' }] }] });
T('atributo escrito à mão volta', JSON.stringify(c.inv[0].aff) === JSON.stringify(it.aff));
await salva({ ...c, inv: [{ ...structuredClone(it), set: 'dragao', main: { atk: 9e4 } }] });
T('conjunto e atributo principal escritos à mão voltam', c.inv[0].set === it.set && c.inv[0].main.atk === it.main.atk);
q = await pede({ k: 'item', por: 'mis', r: 1, slot: 'elmo' });
{
  const r = await salva({ ...c, inv: [], eq: { arma: it }, house: { lvl: 1, chest: [q.it] } });
  T('equipar e guardar no baú não são corrigidos', !(r.fix && r.fix.tudo), JSON.stringify(r).slice(0, 200));
  await salva({ ...c, inv: [it], eq: {}, house: { lvl: 1, chest: [] } });
}
/* refino */
q = await pede({ k: 'ref', i: c.inv[0], tem: { gold: 100, ferro: 0 } });
T('sem material não refina', q.e === 'falta', q.e);
q = await pede({ k: 'ref', i: c.inv[0], alvo: 3, tem: { gold: 1e6, ferro: 999 } });
T('refina', q.it && q.it.ref === 3 && q.custo.gold > 0, JSON.stringify(q).slice(0, 160));
const velho = structuredClone(c.inv[0]),
  r3 = q.it;
await salva({ ...c, inv: [r3] });
T('refino do servidor fica', c.inv[0] && c.inv[0].ref === 3, c.inv[0] && c.inv[0].ref);
q = await pede({ k: 'ref', i: { ...r3, ref: 14 }, tem: { gold: 1e12, mitril: 9999 } });
T('refinar item adulterado é recusado', !!q.e, q.e);
/* subir até +9 e forçar quedas: a versão de antes da queda não volta */
let i = r3,
  caiu = null;
for (let k = 0; k < 40 && !caiu; k++) {
  q = await pede({ k: 'ref', i, alvo: i.ref < 8 ? 8 : 0, tem: { gold: 1e12, ferro: 1e6, mitril: 1e6 } });
  if (q.e === 'calma') {
    await dorme(3000);
    continue;
  }
  if (!q.it) {
    console.log('parou', q.e, i.ref);
    break;
  }
  if (q.fim < 0 && !q.alvo && q.it.ref < i.ref) caiu = [i, q.it];
  i = q.it;
}
T('houve uma queda no refino', !!caiu);
if (caiu) {
  await salva({ ...c, inv: [caiu[0]] });
  T(
    'guardar o item de antes da queda não vale',
    !c.inv[0] || c.inv[0].ref <= caiu[1].ref,
    c.inv[0] && c.inv[0].ref + ' > ' + caiu[1].ref,
  );
}
/* encantar, forja mítica e evolução */
await dorme(10500);
q = await pede({ k: 'enc', i });
T('encanta', q.it && q.it.uid === i.uid && q.it.g !== i.g, q.e);
if (q.it) i = q.it;
q = await pede({ k: 'mit', i });
T('Mítico sem Lendário é recusado', q.e === 'item', q.e);
q = await pede({ k: 'evo', i });
T('evoluir o que não é Mítico é recusado', q.e === 'nivel', q.e);
q = await pede({ k: 'big', slot: 'arma', r: 4 });
T('bigorna sem ter a bigorna é recusada ou limitada', q.e || q.it.r <= 1, q.it && q.it.r);
q = await pede({ k: 'constructor' });
T('pedido estranho', q.e === 'erro', q.e);
/* repetir o mesmo pedido devolve o mesmo resultado */
const [a1, a2] = [
  await pede({ k: 'item', por: 'loja', r: 0, id: 'igual' }),
  await pede({ k: 'item', por: 'loja', r: 0, id: 'igual' }),
];
T('pedido repetido não faz duas vezes', a1.it && a2.it && a1.it.uid === a2.it.uid && a1.it.g === a2.it.g);
/* peça de pet */
q = await pede({ k: 'pet', min: 1 });
T('peça de pet', q.pet && q.pet.r >= 1 && q.pet.g, q.e);
await salva({ ...c, pets: { owned: {}, active: null, itens: [q.pet, { u: 'falsa1', s: 'arma', r: 1, ref: 0 }] } });
T(
  'só a peça do servidor fica',
  c.pets.itens.length === 1 && c.pets.itens[0].u === q.pet.u,
  JSON.stringify(c.pets.itens),
);
/* o selo é da pessoa: outra conta não usa */
const meu = a1.it,
  ck1 = ck;
ck = '';
const L2 = LOGIN + 'b';
await api('register', { login: L2, email: L2 + '@t.co', senha: 'senha-teste-1' });
const c2 = {
  ...structuredClone(c),
  id: 'c' + L2 + 'aa',
  name: 'Outra',
  inv: [],
  eq: {},
  pets: { owned: {}, active: null },
};
let s2 = await api('save', { sid: 'z', chars: [c2], revs: {}, del: [] });
s2 = await api('save', { sid: 'z', chars: [{ ...c2, inv: [meu] }], revs: s2.revs, del: [] });
T(
  'item de outra conta não entra',
  s2.fix && s2.fix.tudo && s2.fix.tudo.inv.length === 0,
  JSON.stringify(s2).slice(0, 200),
);
ck = ck1;
/* COLHEITA (v181): monstros */
let mi = 1000;
const mata = (L, o = {}) =>
  new Promise(r => {
    const i = o.i || ++mi;
    esp.set('m' + i, r);
    ws.send(JSON.stringify({ t: 'mt', i, p: '', nv: 1, pm: 1, bx: 0, bg: 0, bm: 0, L, ...o }));
    setTimeout(() => r({ x: -1, it: [], gm: [], nada: 1 }), 3000);
  });
const vai = async (map, r) => (
  ws.send(JSON.stringify({ t: 'pos', map, x: 5, y: 5, dir: 0, ...(r ? { r } : {}) })),
  await dorme(300)
);
const rato = ['rato', 0, 0, 1e9, 1e9, 0, 0];
await vai('c:aurora');
let k1 = await mata([rato, rato]);
T('na cidade monstro não rende', k1.x === 0 && k1.g === 0, JSON.stringify(k1).slice(0, 120));
await vai('', ['esgotos', 1]);
k1 = await mata([rato]);
T('nos Esgotos rende, e o valor é o do servidor', k1.x > 0 && k1.x < 50 && k1.g > 0 && k1.g < 100, k1.x + ' ' + k1.g);
const k2 = await mata([rato], { i: mi });
T('repetir o mesmo pacote devolve a mesma resposta', k2.x === k1.x && k2.g === k1.g, k2.x + ' ' + k1.x);
{
  let x = 0,
    n = 0;
  for (let j = 0; j < 12; j++) {
    const q = await mata(Array(200).fill(rato));
    x += q.x;
    n++;
  }
  T('não dá para matar mais rápido do que o herói consegue', x < k1.x * 90, x / k1.x);
}
await dorme(6000);
k1 = await mata([rato], { bx: 1e9, bg: 1e9, bm: 1e9 });
T('bônus inventado tem limite', k1.x < 60 && k1.g < 200, k1.x + ' ' + k1.g);
await vai('', ['ninho', 900]);
k1 = await mata([['dragao', 1, 0, 1e30, 1e30, 0, 0]]);
T('lugar acima da força do herói: primeiro pede para salvar', k1.fraco === 1 && !k1.x);
k1 = await mata([['dragao', 1, 0, 1e30, 1e30, 0, 0]], { i: mi, v: 1 });
T('e, insistindo, continua sem render', k1.x === 0 && k1.g === 0, k1.x);
await vai('', ['naoexiste', 1]);
k1 = await mata([rato]);
T('lugar inventado não rende', k1.x === 0);
await vai('c:aurora');
{
  const of = o => pede({ k: 'of', ...o });
  T('veio da mina fora da mina é recusado', (await of({ of1: 'vei', ore: 'adamantita', andar: 10 })).e === 'item');
  T('baú escondido fora da dungeon é recusado', (await of({ of1: 'sec', nv: 1e9 })).e === 'item');
  T('peixe sem ter jogado a linha é recusado', (await of({ of1: 'pes' })).e === 'item');
  let q = await of({ of1: 'isca', cid: 'aurora', sorte: 1e9 });
  T('a linha traz um peixe do servidor', q.d && q.d.peixe, JSON.stringify(q));
  T('puxar na mesma hora é recusado', (await of({ of1: 'pes' })).e === 'item');
  q = await of({ of1: 'col', of: 'min' });
  T('minerar dá minério do nível da pessoa', q.d && q.d.mats.carvao === 1 && !q.d.mats.ouro, JSON.stringify(q));
  q = await of({ of1: 'constructor' });
  T('ofício inventado é recusado', q.e === 'erro');
  let n = 0;
  await dorme(10500);
  for (let j = 0; j < 45; j++) if ((await of({ of1: 'col', of: 'erva' })).d) n++;
  T('coleta tem ritmo máximo', n <= 32, n);
  await dorme(10500);
}
{
  /* experiência e ouro que não passaram pela conta */
  const antes = [c.lvl, c.gold];
  await dorme(1500);
  await salva({ ...c, lvl: c.lvl + 60, gold: c.gold + 5e7 });
  T('nível e ouro escritos à mão são cortados', c.lvl < antes[0] + 12 && c.gold < 2e6, c.lvl + ' ' + c.gold);
}
ws.close();
console.log(`Oficina: ${ok} passaram, ${ruim} falharam`);
process.exit(ruim ? 1 : 0);
