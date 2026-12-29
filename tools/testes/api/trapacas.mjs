/* Trapaças e pedidos quebrados contra um servidor LOCAL. Cada teste confere os dois lados: quem trapaceia não ganha e quem joga
   direito não perde nada. Roda depois de testes.mjs (usa a conta ADM guardada em .adm_local.json).
   node trapacas.mjs --url http://127.0.0.1:8920 */
import fs from 'node:fs';
import { R, caso, grupo, igual, certo, Cliente, heroi, ola, espera } from './apoio.mjs';

const S = Date.now().toString(36).slice(-6),
  senha = 'senha-local-' + Math.random().toString(36).slice(2),
  letras = n => Array.from({ length: n }, () => 'abcdefghijklmnopqrstuvwxyz'[(Math.random() * 26) | 0]).join('');
const D = new Cliente('adm');
{
  const q = JSON.parse(fs.readFileSync(new URL('.adm_local.json', import.meta.url).pathname));
  igual((await D.api('POST', 'login', { id: q.login, senha: q.senha })).st, 200, 'login do ADM local');
}
let nc = 0;
/* conta nova com um personagem salvo */
async function gente(nome, o = {}, cls = 'monge', spec = 'punho') {
  const q = new Cliente(nome);
  igual((await q.registra(`${nome}${++nc}_${S}`, senha)).st, 200);
  q.c = heroi(o.name || `${nome[0].toUpperCase()}${nome.slice(1)} ${letras(6)}`, cls, spec, o);
  q.revs = {};
  await q.salva();
  return q;
}
Cliente.prototype.salva = async function (c = this.c, o = {}) {
  const r = await this.api('PUT', 'save', {
    sid: 'aba' + this.nome,
    meta: { v: 3 },
    chars: [structuredClone(c)],
    revs: this.revs,
    del: [],
    ...o,
  });
  if (r.st === 200) Object.assign(this.revs, r.d.revs);
  return r;
};
Cliente.prototype.entra = async function () {
  await this.liga();
  this.manda(ola(this.c));
  this.id = (await this.ve('welcome')).id;
  return this;
};
Cliente.prototype.banco = async function () {
  return (await this.pronto('GET', 'me')).data.chars.find(c => c.id === this.c.id);
};
/* o que só o servidor escreve (chars.srv), pela cópia do ADM */
async function srvDe(q) {
  let de = 0;
  do {
    const r = await D.pronto('GET', 'admin/copia?de=' + de),
      x = r.L.find(c => c.id === q.c.id);
    if (x) return JSON.parse(x.srv || '{}');
    de = r.prox;
  } while (de);
  return {};
}
const gasto = async q => ((await srvDe(q)).cas || { q: [] }).q.reduce((s, x) => s - Math.min(0, x[1]), 0);
async function amigos(a, b) {
  await a.pronto('POST', 'friends', { act: 'add', name: b.c.name });
  await b.pronto('POST', 'friends', { act: 'add', name: a.c.name });
}
const cD = heroi('Mestre ' + letras(6), 'guardiao', 'bastiao', { lvl: 200, gold: 5e7 });
D.c = cD;
D.revs = {};
await D.salva();

grupo('T1. Pedidos quebrados');
await caso('corpo null, lista, texto ou número dá 400 em toda rota de POST, nunca 500', async () => {
  const q = await gente('quebra'),
    P = 'register login entrar restore cassino contrato guilda gift report friends presentes fofocas evfim'.split(' '),
    A = 'user mundo mod codes event natal boss say reports flags evento invasao'.split(' ');
  for (const t of ['null', '[]', '"x"', '5', 'true']) {
    for (const p of P) igual((await q.cru('POST', '/api/' + p, t)).status, 400, p + ' ' + t);
    for (const p of A) igual((await D.cru('POST', '/api/admin/' + p, t)).status, 400, p + ' ' + t);
    igual((await q.cru('PUT', '/api/save', t)).status, 400, 'save ' + t);
    igual((await D.cru('PUT', '/api/world/aldor-adm-teste', t)).status, 400, 'world ' + t);
  }
});
await caso('endereço com % quebrado dá 400 com os cabeçalhos de segurança', async () => {
  for (const p of ['%E0%A4%A', '%', 'a%zz']) {
    const r = await new Cliente('x').cru('GET', '/api/world/' + p);
    igual([r.status, r.headers.get('x-content-type-options')], [400, 'nosniff'], p);
  }
  igual((await D.cru('PUT', '/api/world/%E0%A4%A', '{"v":"1"}')).status, 400);
});
await caso(
  'chaves herdadas (constructor, toString, __proto__) no save não derrubam o servidor nem valem nada',
  async () => {
    const q = await gente('proto'),
      K = ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf'];
    for (const k of K) {
      const c = structuredClone(q.c);
      c.cls = k;
      c.spec = k;
      c.idle = { id: k, floor: 9 };
      c.loc = { id: k, f: 9 };
      c.titulo = k;
      c.look = { of: k, arm: k, tt: k };
      c.tits = [k];
      c.ward = { o: [k, 'gue_divino'], a: [k] };
      c.cosm = { owned: [k], on: { asas: k } };
      c.inv = [
        { slot: k, r: 1 },
        {
          slot: 'arma',
          r: 1,
          ilvl: 1,
          main: JSON.parse(`{"${k}":5}`),
          aff: [{ stat: k, v: 9 }],
          sock: [k + '_1'],
          set: k,
        },
      ];
      for (const o of ['mats', 'gems', 'dung', 'wheel', 'prof', 'eq']) c[o] = JSON.parse(`{"${k}":7}`);
      c.pets = { owned: JSON.parse(`{"${k}":{"lvl":900}}`), active: k };
      c.torre = { f: 0, loja: JSON.parse(`{"${k}":1}`) };
      c.fest = { loja: JSON.parse(`{"${k}":1}`) };
      const r = await q.salva(c);
      igual(r.st, 200, k + ' ' + JSON.stringify(r.d));
      const g = await q.banco();
      certo(g.lvl === 1 && !Object.keys(g.mats).length && !Object.keys(g.pets.owned).length, k + ' ficou no save');
    }
  },
);
await caso('lixo de todo tipo em cada campo do save nunca dá 500', async () => {
  const q = await gente('lixo'),
    L = [
      null,
      0,
      -1,
      1e999,
      'x',
      '',
      true,
      [],
      [null],
      [[1]],
      {},
      { a: null },
      { a: { b: 1 } },
      [{ slot: 'arma' }],
      'a'.repeat(5000),
    ],
    campos = [
      ...Object.keys(q.c).filter(k => k !== 'id'),
      'house',
      'cosm',
      'ward',
      'tools',
      'torre',
      'fest',
      'party',
      'casino',
      'loc',
      'fichas',
      'wheelBy',
      'tits',
      'raide',
    ],
    ruins = new Set();
  let i = 0,
    z = q;
  for (const k of campos)
    for (const v of L) {
      if (i++ % 35 === 0) z = await gente('lixo'); // limite de 40 salvamentos por minuto
      const r = await z.salva({ ...z.c, [k]: v });
      if (r.st >= 500) ruins.add(k + ' = ' + JSON.stringify(v).slice(0, 30));
    }
  igual([...ruins], []);
});

grupo('T2. Limites do tempo real');
await caso('300 golpes de uma vez: passam no máximo 50; quem manda no ritmo normal não perde nenhum', async () => {
  const a = await (await gente('gesto')).entra(),
    b = await (await gente('plateia')).entra();
  for (const q of [a, b]) q.manda({ t: 'pos', map: 'c:aurora', x: 120, y: 118, dir: 0 });
  await espera(1200);
  b.limpa();
  for (let i = 0; i < 300; i++) a.manda({ t: 'act', s: '0', x: 120, y: 118, d: 0 });
  await espera(1200);
  const n = b.cx.filter(m => m.t === 'act').length;
  certo(n > 0 && n <= 50, 'passaram ' + n);
  b.limpa();
  for (let i = 0; i < 40; i++) {
    a.manda({ t: 'act', s: '0', x: 120, y: 118, d: 0 });
    await espera(30);
  }
  await espera(400);
  igual(b.cx.filter(m => m.t === 'act').length, 40, 'ritmo normal');
  await a.fecha();
  await b.fecha();
});
await caso('mensagens sem formato não derrubam a conexão', async () => {
  const a = await (await gente('torto')).entra();
  for (const m of [
    'null',
    '{}',
    '[]',
    '5',
    '"x"',
    '{"t":1}',
    '{"t":null}',
    '{"t":["pos"]}',
    '{"t":"constructor"}',
    '{',
  ])
    a.manda(m);
  a.manda({ t: 'ping' });
  await a.ve('pong');
  igual(a.fechou, null);
  await a.fecha();
});
await caso('sem entrar com um personagem ninguém fala no chat', async () => {
  const a = await gente('mudo'),
    b = await (await gente('ouve')).entra();
  await a.liga();
  a.manda({ t: 'chat', ch: 'global', text: 'anonimo' });
  a.manda({ t: 'dm', to: b.id, text: 'anonimo' });
  await b.naoVe(m => m.t === 'chat' || m.t === 'dm', 500);
  a.manda(ola(a.c));
  await a.ve('welcome');
  a.manda({ t: 'chat', ch: 'global', text: 'agora sim' });
  igual((await b.ve('chat')).from, a.c.name);
  await a.fecha();
  await b.fecha();
});

grupo('T3. Conta e ADM');
await caso('banido pela lista de contas cai na hora, não fala e não volta; desbanido entra de novo', async () => {
  const a = await (await gente('banido')).entra(),
    b = await (await gente('livre')).entra();
  await D.pronto('POST', 'admin/user', { id: a.id, banned: 1 });
  await espera(300);
  igual(a.fechou, 4003);
  igual(b.fechou, null, 'derrubou quem não tinha nada com isso');
  igual((await a.api('GET', 'me')).st, 401);
  igual((await a.api('POST', 'login', { id: a.login, senha })).st, 403);
  await D.pronto('POST', 'admin/user', { id: a.id, banned: 0 });
  igual((await a.api('POST', 'login', { id: a.login, senha })).st, 200);
  await b.fecha();
});
await caso('quem perde o ADM para de receber avisos de ADM na hora', async () => {
  const a = await gente('exadm'),
    b = await (await gente('alvo')).entra(),
    m = (await D.pronto('GET', 'admin/users')).find(u => u.login === a.login).id;
  await D.pronto('POST', 'admin/user', { id: m, adm: 1 });
  await a.entra();
  await b.pronto('POST', 'report', { id: a.id, why: 'teste de aviso' });
  await a.ve('admn');
  await D.pronto('POST', 'admin/user', { id: m, adm: 0 });
  a.limpa();
  await b.pronto('POST', 'report', { id: a.id, why: 'segundo aviso' });
  await a.naoVe('admn', 400);
  igual((await a.api('GET', 'admin/log')).st, 403);
  await a.fecha();
  await b.fecha();
});
await caso('denúncia não revela que o ADM está invisível', async () => {
  await D.liga();
  D.manda({ ...ola(cD), fan: 1 });
  D.id = (await D.ve('welcome')).id;
  const a = await (await gente('curioso')).entra(),
    r = await a.api('POST', 'report', { name: cD.name, why: 'está aí?' }),
    s = await a.api('POST', 'report', { name: 'Ninguem Aqui', why: 'está aí?' });
  igual([r.st, r.d], [s.st, s.d]);
  await a.fecha();
  await D.fecha();
});
await caso(
  'nome reservado nunca aparece para os outros: amizade, amigos, guilda, casa, comparar, presente e rank',
  async () => {
    const a = await gente('falso', { name: 'ADM' }),
      b = await gente('amigo');
    const m = (await D.pronto('GET', 'admin/users')).find(u => u.login === b.login).id;
    await b.entra();
    await a.entra();
    b.limpa();
    await a.pronto('POST', 'friends', { act: 'add', id: m });
    igual((await b.ve('fnew')).from, 'Herói ' + a.id);
    igual((await b.pronto('GET', 'friends')).asks[0].name, 'Herói ' + a.id);
    await b.pronto('POST', 'friends', { act: 'add', id: a.id });
    const V = [
      await b.pronto('GET', 'friends'),
      await b.pronto('GET', 'casa?u=' + a.id),
      await b.pronto('GET', `comparar?id=${a.id}&eu=${b.c.id}`),
      await b.pronto('GET', 'presentes?para=' + a.id),
      await b.pronto('GET', 'ranks?t=nivel'),
      await b.pronto('GET', 'ranks?t=poder'),
    ];
    V.forEach((v, i) => certo(!/"ADM"/.test(JSON.stringify(v)), 'apareceu no ' + i));
    igual(V[0].friends[0].name, 'Herói ' + a.id);
    igual((await a.pronto('GET', 'friends')).friends[0].name, b.c.name, 'nome comum mudou');
    await a.fecha();
    await b.fecha();
  },
);
await caso(
  'limite de 12 personagens: restaurar e salvar um apagado não passam; apagar um e criar outro no mesmo pedido passa',
  async () => {
    const q = await gente('cheio'),
      L = Array.from({ length: 12 }, () => heroi('Um ' + letras(7), 'monge', 'punho')),
      n = async () => (await q.pronto('GET', 'me')).data.chars.length;
    igual((await q.salva(L[0], { chars: L.slice(0, 11) })).st, 200);
    igual(await n(), 12);
    igual((await q.salva(L[11], { del: [L[0].id] })).st, 200, 'trocar um por outro');
    igual(await n(), 12);
    igual((await q.api('POST', 'restore', { id: L[0].id })).st, 400);
    igual((await q.salva(L[0], { revs: { [L[0].id]: 2 } })).st, 400, 'salvar um apagado');
    igual(await n(), 12);
    igual((await q.api('PUT', 'save', { sid: 'x', chars: [], revs: {}, del: [L[1].id, L[2].id] })).st, 200);
    igual((await q.api('POST', 'restore', { id: L[1].id })).st, 200, 'com vaga, restaura');
    const T = await Promise.all([L[0], L[2]].map(c => q.api('POST', 'restore', { id: c.id })));
    igual(T.map(r => r.st).sort(), [200, 400], 'dois ao mesmo tempo');
    igual(await n(), 12);
  },
);

await caso(
  'visual: título inventado e prêmio exclusivo de quest não aparecem para os outros; o resto passa',
  async () => {
    const a = await (
        await gente('vaidoso', {
          lvl: 5,
          kills: 200,
          best: { rato: 20, morcego: 20, ratazana: 9, arquirato: 1, lobo: 5 },
          tits: ['Caça-Ratos'],
          ward: { o: [], a: ['chamas'], e: ['raio'], set: [null, null, null] },
          cosm: { owned: ['ch_cogumelo'], on: {} },
          pets: { owned: { gato: { lvl: 3, eq: {} } }, active: 'gato' },
        })
      ).entra(),
      b = await (await gente('olha')).entra(),
      ve = async o => {
        a.manda(ola(a.c, o));
        await espera(500);
        b.limpa();
        b.manda({ t: 'who', id: a.id });
        return (await b.ve(m => m.t === 'pos' && m.p.id === a.id)).p;
      };
    for (const q of [a, b]) q.manda({ t: 'pos', map: 'c:porto', x: 9, y: 9, dir: 0 });
    await espera(1200);
    let p = await ve({
      look: { tt: 'ADM', cor: 'x', arm: 'chamas' },
      cos: { chapeu: 'ch_cogumelo' },
      pet: { id: 'gato', l: 3 },
    });
    igual([p.look, p.cos, p.pet.id], [{ cor: 'x', arm: 'chamas' }, { chapeu: 'ch_cogumelo' }, 'gato']);
    p = await ve({ look: { tt: 'Lenda Viva de Aldor', cor: 'x' } });
    igual(p.look, { cor: 'x' });
    p = await ve({ look: { tt: 'Caça-Ratos', cor: 'x' } });
    igual(p.look.tt, 'Caça-Ratos');
    /* v163: título, traje, asas e pet que existem mas não são dele também não aparecem */
    p = await ve({
      look: { tt: 'Escalador', cor: 'x', of: 'mag_vazio', arm: 'divina' },
      cos: { asas: 'asa_dragao', aura: 'aura_infinito' },
      pet: { id: 'fenix', l: 900 },
    });
    igual([p.look, p.cos, p.pet], [{ cor: 'x' }, {}, null]);
    await a.fecha();
    await b.fecha();
  },
);

grupo('T4. Prêmios e gastos: ou tudo ou nada');
await caso(
  'presente: envio repetido ao mesmo tempo cobra uma vez; as fichas não voltam com um save antigo',
  async () => {
    const a = await gente('doador', { fichas: 1500 }),
      b = await gente('recebe');
    await amigos(a, b);
    const id = (await a.pronto('GET', 'friends')).friends[0].id,
      velho = structuredClone(a.c),
      manda = (o = {}) =>
        a.api('POST', 'presentes', { a: 'manda', para: id, tipo: 'cos', item: 'ch_peixe', eu: a.c.id, ...o });
    const T = await Promise.all([manda(), manda(), manda(), a.salva(velho)]);
    igual(T.slice(0, 3).filter(r => r.st === 200).length, 1);
    igual(await gasto(a), 1200, 'cobrança');
    igual((await b.pronto('GET', 'presentes')).L.length, 1);
    /* o trapaceiro diz que já descontou (sn), mas continua com as mesmas fichas */
    const cn = T.find(r => r.st === 200 && r.d.p).d.cn;
    certo(cn > 0, 'sem número do lançamento');
    const g = (await srvDe(a)).b.w;
    velho.casino = { sn: cn };
    igual((await a.salva(velho)).st, 200);
    certo((await srvDe(a)).b.w <= g - 1000, 'o servidor não cobrou de quem ficou com as fichas');
  },
);
await caso('presente: jogador honesto paga uma vez, o amigo abre uma vez e fica com o item', async () => {
  const a = await gente('gentil', { fichas: 1500 }),
    b = await gente('feliz');
  await amigos(a, b);
  const id = (await a.pronto('GET', 'friends')).friends[0].id,
    r = await a.pronto('POST', 'presentes', { a: 'manda', para: id, tipo: 'cos', item: 'ch_peixe', eu: a.c.id });
  a.c.fichas -= r.p;
  a.c.casino = { sn: r.cn };
  const s = await a.salva();
  certo(!s.d.fix, 'corrigiu quem pagou');
  igual((await a.banco()).fichas, 1380);
  const q = (await b.pronto('GET', 'presentes')).L[0];
  igual(q.de, a.c.name);
  const T = await Promise.all([1, 2, 3].map(() => b.api('POST', 'presentes', { a: 'abre', id: q.id, eu: b.c.id })));
  igual(T.filter(x => x.st === 200).length, 1, 'aberto mais de uma vez');
  b.c.cosm = { owned: ['ch_peixe'], on: { chapeu: 'ch_peixe' } };
  certo(!(await b.salva()).d.fix, 'corrigiu quem abriu');
  igual((await b.banco()).cosm.owned, ['ch_peixe']);
});
await caso('presente sem fichas não é enviado', async () => {
  const a = await gente('pobre', { fichas: 100, gold: 5000 }),
    b = await gente('espera');
  await amigos(a, b);
  const id = (await a.pronto('GET', 'friends')).friends[0].id;
  igual(
    (await a.api('POST', 'presentes', { a: 'manda', para: id, tipo: 'cos', item: 'ch_peixe', eu: a.c.id })).st,
    400,
  );
  for (const item of ['constructor', '__proto__'])
    for (const tipo of ['cos', 'of'])
      igual((await a.api('POST', 'presentes', { a: 'manda', para: id, tipo, item, eu: a.c.id })).st, 400);
  igual((await b.pronto('GET', 'presentes')).L.length, 0);
  igual(await gasto(a), 0);
});
await caso('código: cinco usos ao mesmo tempo valem um; código de uma vaga serve a um jogador só', async () => {
  const code = 'U' + S.toUpperCase(),
    um = 'V' + S.toUpperCase();
  await D.pronto('POST', 'admin/codes', { code, reward: { gold: 3e6 }, max: 0 });
  await D.pronto('POST', 'admin/codes', { code: um, reward: { gold: 100 }, max: 1 });
  const a = await gente('codigo'),
    T = await Promise.all([1, 2, 3, 4, 5].map(() => a.api('POST', 'gift', { code, eu: a.c.id })));
  igual(T.map(r => r.st).sort(), [200, 400, 400, 400, 400]);
  a.c.gold += 3e6;
  certo(!(await a.salva()).d.fix, 'cortou o prêmio do código');
  igual((await a.banco()).gold, 3000100);
  a.c.gold += 3e6;
  certo((await a.salva()).d.fix, 'aceitou o prêmio duas vezes');
  certo((await a.banco()).gold < 34e5);
  const G = await Promise.all(['x', 'y', 'z'].map(n => gente('vaga' + n))),
    U = await Promise.all(G.map(q => q.api('POST', 'gift', { code: um, eu: q.c.id })));
  igual(U.map(r => r.st).sort(), [200, 400, 400]);
  const L = await D.pronto('GET', 'admin/codes');
  igual([L.find(c => c.code === code).uses, L.find(c => c.code === um).uses], [1, 1]);
  for (const c of [code, um]) await D.pronto('POST', 'admin/codes', { code: c, act: 'del' });
});
await caso('prêmio do código não se perde nem dobra com dois salvamentos ao mesmo tempo', async () => {
  const code = 'W' + S.toUpperCase();
  await D.pronto('POST', 'admin/codes', { code, reward: { gold: 3e6 }, max: 0 });
  const a = await gente('duplo'),
    x = heroi('Outro ' + letras(6), 'monge', 'punho');
  await a.salva(x);
  await a.pronto('POST', 'gift', { code });
  const T = await Promise.all([a.c, x].map(c => a.salva({ ...c, gold: 3e6 })));
  igual(
    T.map(r => r.st),
    [200, 200],
  );
  const L = (await a.pronto('GET', 'me')).data.chars.map(c => c.gold).sort((p, q) => p - q);
  certo(L[1] === 3e6, 'o prêmio se perdeu: ' + L);
  certo(L[0] < 1e6, 'o prêmio dobrou: ' + L);
  await D.pronto('POST', 'admin/codes', { code, act: 'del' });
});
await caso('contrato: dois pedidos iguais ao mesmo tempo cobram um; o contrato fica valendo', async () => {
  const a = await gente('patrao', { gold: 5000 }),
    T = await Promise.all([1, 2, 3].map(() => a.api('POST', 'contrato', { id: a.c.id, cls: 'mago', name: 'Lia' })));
  igual(T.filter(r => r.st === 200).length, 1);
  igual(await gasto(a), 560);
  igual((await a.api('POST', 'contrato', { id: a.c.id, cls: 'constructor', name: 'Leo' })).st, 400);
  const r = await a.pronto('POST', 'contrato', { id: a.c.id, cls: 'monge', name: 'Leo' });
  igual(r.ct.length, 2);
  igual(
    (await a.pronto('POST', 'contrato', { id: a.c.id, fora: 'Lia' })).ct.map(q => q.n),
    ['Leo'],
  );
});

grupo('T5. Guilda');
let gid = 0;
await caso('criar: dois pedidos ao mesmo tempo dão uma guilda e uma cobrança só', async () => {
  const code = 'G' + S.toUpperCase();
  await D.pronto('POST', 'admin/codes', { code, reward: { gold: 9e5 }, max: 0 });
  const a = await gente('lider');
  await a.pronto('POST', 'gift', { code, eu: a.c.id });
  a.c.gold += 9e5;
  await a.salva();
  igual(
    (await a.api('POST', 'guilda', { a: 'cria', nome: 'Cedo ' + letras(6), icone: '0.1.2.0.3.4', id: a.c.id })).st,
    400,
    'nível 1',
  );
  /* o ADM não paga: a conta da cobrança é conferida com o jogador comum, na doação */
  const T = await Promise.all(
    [1, 2].map(() =>
      D.api('POST', 'guilda', { a: 'cria', nome: 'Dupla ' + letras(8), icone: '0.1.2.0.3.4', id: cD.id, livre: 1 }),
    ),
  );
  igual(T.filter(r => r.st === 200).length, 1);
  gid = (await D.pronto('GET', 'guilda')).g.id;
  const nome = (await D.pronto('GET', 'guilda')).g.nome;
  igual((await D.pronto('GET', 'guildas?q=Dupla')).length, 1);
  await a.pronto('POST', 'guilda', { a: 'pede', gid });
  await D.pronto('POST', 'guilda', { a: 'aceita', uid: (await D.pronto('GET', 'guilda')).ped[0].id });
  igual((await a.pronto('GET', 'guilda')).g.nome, nome);
  const U = await Promise.all([1, 2, 3].map(() => a.api('POST', 'guilda', { a: 'doa', v: 150000, id: a.c.id })));
  igual(U.filter(r => r.st === 200).length, 1, 'passou do limite do dia');
  igual(await gasto(a), 150000, 'cobrou doação que não entrou');
  igual((await a.pronto('GET', 'guilda')).g.ouro, 150000);
  await D.pronto('POST', 'admin/codes', { code, act: 'del' });
});
await caso('salão e bênção só aceitam chaves de verdade e não gastam o cofre à toa', async () => {
  for (const k of ['constructor', 'toString', '__proto__', 'hasOwnProperty', '', null, 5, ['xp'], ['piso'], {}]) {
    igual((await D.api('POST', 'guilda', { a: 'bencao', k })).st, 400, 'bênção ' + JSON.stringify(k));
    if (!Array.isArray(k))
      for (const v of [0, 1])
        igual((await D.api('POST', 'guilda', { a: 'salao', k, v })).st, 400, 'salão ' + JSON.stringify(k));
  }
  for (const v of [-1, 1.5, 99, 'x', null, {}])
    if (v !== null) igual((await D.api('POST', 'guilda', { a: 'salao', k: 'piso', v })).st, 400, 'opção ' + v);
  igual((await D.pronto('GET', 'guilda')).g.ouro, 150000);
  const T = await Promise.all([1, 2, 3].map(() => D.api('POST', 'guilda', { a: 'bencao', k: 'xp' })));
  igual(T.filter(r => r.st === 200).length, 1, 'bênção paga mais de uma vez');
  igual((await D.pronto('GET', 'guilda')).g.ouro, 50000);
  const s = await D.pronto('POST', 'guilda', { a: 'salao', k: 'piso', v: 2 });
  igual([s.d.piso, s.ouro], [2, 0]);
  igual((await D.api('POST', 'guilda', { a: 'salao', k: 'piso', v: 1 })).st, 400, 'sem ouro no cofre');
  igual((await D.pronto('GET', 'guilda?salao=1')).d.piso, 2);
});

grupo('T6. Save forjado');
const item = (o = {}) => ({
  uid: 77001,
  slot: 'arma',
  cls: 'monge',
  r: 1,
  ilvl: 1,
  main: { atk: 7 },
  aff: [{ stat: 'atk', v: 3, n: 'x' }],
  ref: 0,
  sock: [],
  set: null,
  name: 'Bastão',
  ...o,
});
await caso(
  'item guardado não troca de conjunto, não melhora o atributo principal nem ganha atributo extra',
  async () => {
    const a = await gente('ferreiro', { inv: [item()] }),
      c = await a.banco();
    igual(c.inv.length, 1);
    const f = structuredClone(c);
    Object.assign(f.inv[0], { set: 'dragao', main: { atk: 8.4 } });
    f.inv[0].aff.push({ stat: 'crit', v: 2, n: 'y' }, { stat: 'hp', v: 5, n: 'z' });
    const r = await a.salva(f),
      g = (await a.banco()).inv[0];
    igual([g.set, g.main.atk, g.aff.length], [null, 7, 1]);
    certo(r.d.fix, 'o jogo não foi avisado da correção');
  },
);
await caso('encantar, refinar, equipar e guardar no baú não são corrigidos', async () => {
  const a = await gente('honesto', {
      gold: 5000,
      inv: [
        item({
          r: 2,
          sock: [null],
          aff: [
            { stat: 'atk', v: 3, n: 'x' },
            { stat: 'hp', v: 4, n: 'y' },
          ],
        }),
        item({ uid: 77002, slot: 'elmo', main: { def: 1, hp: 7 } }),
      ],
    }),
    c = await a.banco();
  c.inv[0].aff = [
    { stat: 'crit', v: 2, n: 'k' },
    { stat: 'hp', v: 4, n: 'y' },
  ];
  c.inv[0].ref = 1;
  c.inv[0].sock = [null, null];
  c.gold -= 500;
  c.eq = { arma: c.inv[0] };
  c.house = { lvl: 1, chest: [c.inv[1]] };
  c.inv = [];
  const r = await a.salva(c);
  certo(!r.d.fix, 'corrigiu: ' + JSON.stringify(r.d.fix || '').slice(0, 200));
  const g = await a.banco();
  igual([g.eq.arma.aff[0].stat, g.eq.arma.ref, g.house.chest.length], ['crit', 1, 1]);
});
await caso('ouro, fichas, gemas, materiais, pets, roda, torre, casa e item mítico forjados são cortados', async () => {
  const F = {
    gold: c => (c.gold = 1e9),
    fichas: c => (c.fichas = 1e8),
    gems: c => (c.gems = { rubi_6: 99, forca_6: 99, vida_6: 99 }),
    mats: c => (c.mats = { adamantita: 1e6, fragmento: 1e7 }),
    pets: c => (c.pets = { owned: { lobo: { lvl: 1000 }, dragao: { lvl: 1000 } }, active: 'dragao' }),
    wheel: c => (c.wheel = { w_atk: 1e6, core: 1e6 }),
    torre: c => (c.torre = { f: 5000, g: 1e6, loja: {} }),
    house: c => (c.house = { lvl: 5, chest: [] }),
    lvl: c => (c.lvl = 900),
    dung: c => (c.dung = { esgotos: 500, cripta: 50 }),
    prof: c => (c.prof = { min: { l: 200, x: 0 } }),
    inv: c =>
      (c.inv = Array.from({ length: 6 }, (_, i) =>
        item({ uid: 9000 + i, r: 5, ilvl: 80, ref: 15, main: { atk: 500 }, sock: ['rubi_6', 'rubi_6', 'rubi_6'] }),
      )),
    ward: c => (c.ward = { o: ['mon_divino', 'mon_sombrio', 'mon_celestial'], a: ['divina', 'sombria'] }),
  };
  for (const k in F) {
    const a = await gente('forja'),
      c = await a.banco();
    F[k](c);
    const quis = JSON.stringify(c[k]);
    igual((await a.salva(c)).st, 200, k);
    const g = await a.banco();
    certo(JSON.stringify(g[k]) !== quis, k + ' passou inteiro: ' + quis.slice(0, 80));
    if (k === 'inv') certo(!g.inv.some(i => i.r === 5 && i.ref > 5), 'mítico forjado ficou');
    if (k === 'gold') certo(g.gold < 1e6);
  }
});
await caso('vitórias, arma, aura e títulos da raide só valem se o servidor viu', async () => {
  const a = await gente('raideiro'),
    c = await a.banco();
  c.raide = { 5: 999, 10: 999 };
  c.ward = { o: [], a: ['colosso'] };
  c.cosm = { owned: ['aura_colosso'], on: {} };
  c.tits = ['Domador do Vazio', 'Quebra-Colosso', 'Lenda Viva de Aldor'];
  igual((await a.salva(c)).st, 200);
  const g = await a.banco();
  igual([g.raide, g.ward.a, g.cosm.owned, g.tits], [{ 5: 0, 10: 0 }, [], [], []]);
});

await caso(
  'visita: casa com dados quebrados não dá erro nem chega torta a quem visita; casa arrumada chega igual',
  async () => {
    const v = await gente('visita'),
      X = '<b>x</b>',
      vai = async (house, extra = {}) => {
        const a = await gente('dono', { house: { vis: 'todos', ...house }, ...extra });
        await a.entra();
        await a.fecha();
        const r = await v.api('GET', 'casa?u=' + a.id);
        igual(r.st, 200);
        return r.d.casa;
      };
    const m = await vai(
      {
        lvl: X,
        furn: [null, 5, X, { id: X }, { id: 'cama', x: -5, y: 1e9 }],
        st: 5,
        yard: { casa: X, h0: [X, 1e9], z: 1 },
        vit: { '0,0': null },
        est: {},
      },
      { farm: { plots: [null, 5, { s: {} }], open: X }, farmA: [null, 5, { t: X }], pets: { owned: { lobo: null } } },
    );
    igual([m.house.lvl, m.house.furn, m.house.yard, m.farmA], [1, [], { h0: [2, 27] }, []]);
    const furn = [
        { id: 'cama', x: 12, y: 5, st: 1 },
        { id: 'vitrine', x: 3, y: 4 },
        { id: 'vitrine_g', x: 5, y: 4 },
      ],
      vit = { '3,4': { n: 'Lâmina', cls: 'mago', r: 3, ref: 7 }, '5,4': { k: 'rubi_4' } },
      yard = { casa: [14, 7], h3: [9, 20] };
    const b = await vai(
      { lvl: 1, furn, st: { cama: 2 }, yard, vit, est: 'inverno' },
      {
        farmA: [{ t: 'vaca', last: 1 }],
        gems: { rubi_4: 1 },
        inv: [
          {
            uid: 1,
            slot: 'arma',
            cls: 'mago',
            r: 3,
            ilvl: 5,
            ref: 7,
            name: 'Lâmina',
            main: { atk: 5 },
            aff: [],
            sock: [null, null],
          },
        ],
      },
    );
    igual(
      [b.house.furn, b.house.yard, b.house.vit, b.house.est, b.house.st, b.farmA[0].t],
      [furn, yard, vit, 'inverno', { cama: 2 }, 'vaca'],
    );
  },
);

grupo('T7. PvP');
const snap = { atk: 50, def: 5, mhp: 5000, ref: 50, dps: 100 };
async function luta(a, b) {
  for (const q of [a, b]) q.limpa();
  a.manda({ t: 'pq', eq: true, snap });
  await a.ve('pqok');
  b.manda({ t: 'pq', eq: true, snap });
  await a.ve('pm');
  await espera(3200);
}
await caso(
  'dano impossível encerra a luta e quem mandou perde; os atributos inventados no pedido não valem',
  async () => {
    const a = await (await gente('exagera')).entra(),
      b = await (await gente('correto')).entra();
    a.manda({ t: 'pq', eq: true, snap: { atk: 1e9, def: 1e9, mhp: 1e12, ref: 1e9, dps: 1e12 } });
    await a.ve('pqok');
    b.manda({ t: 'pq', eq: true, snap: {} });
    const m = await b.ve('pm'),
      h = await a.ve('pm'); // os dois são da mesma classe, no modo balanceado
    certo(
      m.opp.mhp <= h.opp.mhp * 1.06 && m.opp.atk <= h.opp.atk * 1.06,
      'ficha inventada: ' + JSON.stringify([m.opp.atk, m.opp.mhp, h.opp.atk, h.opp.mhp]),
    );
    await espera(3200);
    a.manda({ t: 'pa', d: { hit: 1e9, i: 1 } });
    igual([(await a.ve('pend')).win, (await b.ve('pend')).win], [false, true]);
    const g = b.cx.find(q => q.t === 'pa' && q.d.hit);
    certo(!g || g.d.hit < 1e5, 'golpe chegou inteiro');
    await a.fecha();
    await b.fecha();
  },
);
/* manda golpes sem parar até a luta acabar. Devolve quem venceu e quanto dano chegou por segundo além da reserva */
async function bate(a, b, hit) {
  await luta(a, b);
  const t0 = Date.now(),
    fim = () => a.cx.find(m => m.t === 'pend');
  for (let i = 1; !fim() && Date.now() - t0 < 60e3; await espera(200)) {
    for (let k = 0; k < 4; k++) a.manda({ t: 'pa', d: { hit, i: i++ } });
    b.manda({ t: 'pa', d: { hp: 1e9, mhp: 1 } }); // diz sempre que está com a vida cheia
  }
  const seg = (Date.now() - t0) / 1000,
    soma = b.cx.filter(m => m.t === 'pa' && m.d.hit).reduce((s, m) => s + m.d.hit, 0);
  return { venceu: fim() && fim().win, seg, soma };
}
await caso('dano no limite, sem parar: o que passa do ritmo possível é cortado e quem insiste perde', async () => {
  const a = await (await gente('metralha')).entra(),
    b = await (await gente('parado')).entra(),
    r = await bate(a, b, 9000);
  igual(r.venceu, false);
  certo(r.soma <= 76494 * 1.05 + 10940 * 1.05 * (r.seg + 1), 'passou dano demais: ' + JSON.stringify(r)); // reserva e ritmo do monge no modo balanceado
  await a.fecha();
  await b.fecha();
});
await caso('imortal: quem não cai depois de tomar a vida inteira perde e o ADM é avisado', async () => {
  const a = await (await gente('justo')).entra(),
    b = await (await gente('imortal')).entra(),
    r = await bate(a, b, 700);
  igual(r.venceu, true);
  certo(
    (await D.pronto('GET', 'admin/flags')).some(f => f.user_id === b.id && /pvp/.test(f.what)),
    'sem aviso ao ADM',
  );
  await a.fecha();
  await b.fecha();
});

grupo('T8. Lixo em toda mensagem e em toda rota');
const RUIM = [
    null,
    -1,
    1e999,
    NaN,
    1.5,
    'x',
    '__proto__',
    true,
    [],
    [null],
    [[]],
    {},
    { a: { b: [1] } },
    'é'.repeat(900),
  ],
  CAMPOS =
    'id to k m L d x y s v p c n i r u w e o h t0 name text snap eq ts map cls spec lvl look cos pet cid q z uid item b g'.split(
      ' ',
    );
await caso('cada mensagem do tempo real com lixo em todos os campos: ninguém cai e o servidor segue', async () => {
  const fs2 = await import('node:fs'),
    raiz = new URL('../../../server/duraveis/', import.meta.url),
    T = new Set();
  for (const p of ['world', 'partidas'])
    for (const a of fs2.readdirSync(new URL(p, raiz))) {
      const t = fs2.readFileSync(new URL(p + '/' + a, raiz), 'utf8'),
        i = t.indexOf('export const mensagens');
      for (const x of (i < 0 ? '' : t.slice(i)).matchAll(/^ {2}(?:async )?([a-z0-9]+)\(\{/gm)) T.add(x[1]);
      for (const x of t.matchAll(/m\.t === '([a-z0-9]+)'|case '([a-z0-9]+)':/g)) T.add(x[1] || x[2]);
    }
  certo(T.size > 50, 'achou só ' + T.size);
  const a = await (await gente('lixeiro')).entra(),
    b = await (await gente('vizinho')).entra();
  for (const q of [a, b]) q.manda({ t: 'pos', map: 'c:aurora', x: 120, y: 118, dir: 0 });
  await espera(300);
  for (const t of T)
    for (const v of RUIM) {
      const o = { t };
      for (const c of CAMPOS) if (!(t === 'hello' && c === 'cid')) o[c] = v;
      a.manda(o);
      await espera(22);
    }
  await espera(800);
  igual([a.fechou, b.fechou], [null, null], 'alguém caiu');
  for (const q of [a, b]) {
    q.limpa();
    q.manda({ t: 'ping' });
    await q.ve('pong');
  }
  await a.fecha();
  await b.fecha();
});
await caso('cada rota de jogador com lixo em todos os campos nunca dá 500', async () => {
  const ruins = new Set(),
    A = {
      cassino: [
        { jogo: 'dados', q: 'alto' },
        { jogo: 'roleta', q: 'n' },
        { jogo: 'cartas', q: 'deal' },
      ],
      contrato: [{}, { cls: 'mago' }],
      viajante: [{}],
      petskin: [{}],
      temporada: [{}, { act: 'pegar' }, { act: 'trocar' }, { act: 'comprar' }],
      festa: [{}],
      friends: [{ act: 'add' }, { act: 'del' }],
      presentes: [{ a: 'manda' }, { a: 'abre' }],
      gift: [{}],
      report: [{ why: 'teste de lixo' }],
      evfim: [{}],
      entrar: [{}],
      restore: [{}],
      guilda:
        'cria pede aceitaConv recusaConv desiste edita sobe salao doa bencao compra meta expIni expFim recado recadoTira convida aceita recusa cargo lider expulsa sai'
          .split(' ')
          .map(a => ({ a })),
    },
    C =
      'id v q num k i cls name para tipo item eu cid p code nome icone gid uid cargo txt aviso modo bid old fora b'.split(
        ' ',
      );
  for (const dono of [0, 1]) {
    const q = dono ? D : await gente('rota');
    for (const p in A)
      for (const base of A[p]) {
        if (dono && (p !== 'guilda' || ['sai', 'lider', 'edita'].includes(base.a))) continue;
        for (const v of RUIM) {
          q.ip = `10.9.${(Math.random() * 250) | 0}.${1 + ((Math.random() * 250) | 0)}`;
          const o = {};
          for (const c of C) o[c] = v;
          Object.assign(o, base);
          const r = await q.cru('POST', '/api/' + p, JSON.stringify(o));
          if (r.status >= 500) ruins.add(p + ' ' + JSON.stringify(base) + ' ' + JSON.stringify(v).slice(0, 20));
          /* só o personagem de verdade, com lixo no resto */
          const r2 = await q.cru('POST', '/api/' + p, JSON.stringify({ ...o, id: q.c.id, eu: q.c.id, cid: q.c.id }));
          if (r2.status >= 500) ruins.add(p + ' com id ' + JSON.stringify(base) + ' ' + JSON.stringify(v).slice(0, 20));
        }
      }
  }
  const q = await gente('busca');
  for (const p of [
    'casa?u=',
    'comparar?eu=' + q.c.id + '&id=',
    'presentes?para=',
    'rank?t=',
    'ranks?t=',
    'guildas?q=',
    'backups?uid=',
    'world/',
    'me?x=',
  ])
    for (const v of ['', '-1', '1e999', 'NaN', '%00', "'", '__proto__', '[]', '9'.repeat(40), '%F0%9F%98%80'])
      if ((await q.cru('GET', '/api/' + p + v)).status >= 500) ruins.add('GET ' + p + v);
  igual([...ruins], []);
});
grupo('T9. Pedidos ao mesmo tempo (v153)');
await caso('liderança: dois pedidos juntos deixam um líder só', async () => {
  const L = await gente('chefe', { gold: 5e5, lvl: 30 }),
    um = await gente('vice'),
    dois = await gente('outro');
  /* o nível salvo pode ter sido cortado: a guilda é criada pelo ADM e passada para quem lidera */
  if (!(await D.pronto('GET', 'guilda')).g)
    await D.pronto('POST', 'guilda', {
      a: 'cria',
      nome: 'Trono ' + letras(6),
      icone: '0.1.2.0.3.4',
      id: cD.id,
      livre: 1,
    });
  const g = (await D.pronto('GET', 'guilda')).g;
  await D.pronto('POST', 'guilda', { a: 'edita', modo: 0 });
  for (const q of [L, um, dois]) igual((await q.api('POST', 'guilda', { a: 'pede', gid: g.id })).st, 200);
  const de = async q => (await D.pronto('GET', 'guilda')).mem.find(m => m.n === q.c.name).id;
  const ids = [await de(L), await de(um), await de(dois)];
  await D.pronto('POST', 'guilda', { a: 'lider', uid: ids[0] });
  await Promise.all([1, 2, 1, 2].map(i => L.api('POST', 'guilda', { a: 'lider', uid: ids[i] })));
  const M = (await L.pronto('GET', 'guilda')).mem;
  igual(M.filter(m => m.cargo === 4).length, 1, 'líderes');
});
await caso('cartas: "ver" junto com a jogada não traz a mão de volta', async () => {
  const q = await gente('baralho', { fichas: 500 });
  const joga = o => q.api('POST', 'cassino', { id: q.c.id, jogo: 'cartas', ...o });
  for (let vez = 0; vez < 6; vez++) {
    await espera(380);
    const r = await joga({ q: 'deal', v: 10 });
    igual(r.st, 200, JSON.stringify(r.d));
    if (r.d.fim) continue;
    await espera(380);
    const p = joga({ q: 'stand' }),
      f = await p;
    igual(f.d.fim, 1);
    await espera(380);
    igual((await joga({ q: 'ver' })).st, 400, 'a mão continuou na mesa');
  }
});
await caso('quem está no labirinto não é puxado para uma luta', async () => {
  const a = await (await gente('perdido')).entra(),
    b = await (await gente('lutador')).entra();
  a.manda({ t: 'pq', eq: true, snap: {} });
  await a.ve('pqok');
  a.manda({ t: 'lb', k: 'so' });
  await a.ve(m => m.t === 'lb' && m.k === 'ini');
  b.manda({ t: 'pq', eq: true, snap: {} });
  await b.ve('pqok');
  await a.naoVe('pm', 500);
  a.manda({ t: 'pq', eq: true, snap: {} });
  await a.ve('note');
  await a.naoVe('pm', 300);
  await a.fecha();
  await b.fecha();
});

grupo('T10. Torre, eventos e duas partidas (v154)');
await caso('Torre: o pouco de XP e ouro passa; XP de dungeon inventado na Torre é cortado', async () => {
  const q = await gente('torrista', { lvl: 1, gold: 100 });
  const c = structuredClone(q.c);
  c.loc = { id: 'torre', f: 1 };
  c.xp = 20;
  c.gold += 60;
  const r = await q.salva(c);
  certo(!r.d.fix, 'cortou quem jogou direito');
  const m = structuredClone(c);
  m.lvl = 400;
  m.gold = 5e8;
  certo((await q.salva(m)).d.fix, 'aceitou o impossível');
  const g = await q.banco();
  certo(g.lvl < 60 && g.gold < 5e6, 'ficou com ' + g.lvl + ' ' + g.gold);
});
await caso('evento da hora: ponto só vale para quem está em Valdória', async () => {
  const a = await (await gente('longe')).entra();
  const id = 'e' + Math.floor((Date.now() - 3 * 36e5) / 36e5);
  a.manda({ t: 'pos', map: 'c:porto', x: 9, y: 9, dir: 0 });
  a.manda({ t: 'evp', id, p: 400 });
  a.manda({ t: 'evf', id });
  await a.naoVe('evt', 1500);
  igual(a.fechou, null);
  await a.fecha();
});
await caso('no labirinto não dá para abrir sala, quest nem outro evento', async () => {
  const a = await (await gente('duplo')).entra();
  a.manda({ t: 'lb', k: 'so' });
  await a.ve(m => m.t === 'lb' && m.k === 'ini');
  a.limpa();
  a.manda({ t: 'xc', k: 'batalha', am: 1, snap: {} });
  a.manda({ t: 'qe', q: 'gelo' });
  a.manda({ t: 'sv', k: 'entrar' });
  a.manda({ t: 'tr', k: 'entrar' });
  a.manda({ t: 'co', k: 'vai' });
  await a.naoVe(
    m => m.t === 'xs' || m.t === 'xi' || (m.t === 'sv' && m.dentro) || (m.t === 'co' && m.k === 'ini'),
    900,
  );
  await a.fecha();
});

grupo('T11. Um lugar por vez e A Muralha (v155)');
const EVS = [
  ['mu', 'so', 'mu'],
  ['lb', 'so', 'lb'],
];
await caso('em dungeon não entra em nenhum evento; ao sair, entra', async () => {
  const a = await (await gente('cavador')).entra();
  a.manda({ t: 'pos', map: '', x: 5, y: 5, dir: 0, r: ['toca', 3] });
  for (const [t, k] of [
    ['mu', 'so'],
    ['lb', 'so'],
    ['tr', 'entrar'],
    ['sv', 'entrar'],
  ]) {
    a.manda({ t, k });
    const r = await a.ve(m => m.t === t && m.k === 'no');
    certo(/dungeon/.test(r.erro), t + ': ' + r.erro);
  }
  a.manda({ t: 'pos', map: 'c:nevalia', x: 5, y: 5, dir: 0 });
  await espera(4100);
  a.manda({ t: 'mu', k: 'so' });
  await a.ve(m => m.t === 'mu' && m.k === 'ini');
  await a.fecha();
});
for (const [t, k] of EVS)
  await caso(`dentro de ${t} não entra em outro evento, e abrir dungeon tira do evento`, async () => {
    const a = await (await gente('trocador')).entra();
    a.manda({ t, k });
    await a.ve(m => m.t === t && m.k === 'ini');
    a.limpa();
    for (const [t2, k2] of [
      ['mu', 'so'],
      ['lb', 'so'],
      ['tr', 'entrar'],
      ['sv', 'entrar'],
    ]) {
      a.manda({ t: t2, k: k2 });
      const r = await a.ve(m => m.t === t2 && m.k === 'no');
      certo(/já está em um evento/.test(r.erro), t2 + ': ' + r.erro);
    }
    await a.naoVe(m => m.k === 'ini', 300);
    a.manda({ t: 'pos', map: '', x: 5, y: 5, dir: 0, r: ['toca', 3] });
    await a.ve('foraev');
    await espera(400);
    a.limpa();
    await a.naoVe(m => m.t === t && m.k === 'f', 700);
    await espera(2300);
    const ej = (await srvDe(a)).ej;
    certo(Array.isArray(ej) && ej[1] > ej[0] && ej[1] - ej[0] < 60e3, 'horário da partida: ' + JSON.stringify(ej));
    await a.fecha();
  });
await caso('entrar numa fila tira da outra, e abrir dungeon tira de todas', async () => {
  const a = await (await gente('fileiro')).entra();
  a.manda({ t: 'tr', k: 'entrar' });
  await a.ve(m => m.t === 'tr' && m.k === 'info' && m.dentro);
  a.manda({ t: 'sv', k: 'entrar' });
  await a.ve(m => m.t === 'sv' && m.k === 'info' && m.dentro);
  a.limpa();
  a.manda({ t: 'tr', k: 'quero' });
  igual((await a.ve(m => m.t === 'tr' && m.k === 'info')).dentro, false, 'continuou na fila do Traidor');
  a.manda({ t: 'pos', map: '', x: 5, y: 5, dir: 0, r: ['toca', 3] });
  await espera(200);
  a.limpa();
  a.manda({ t: 'sv', k: 'quero' });
  igual((await a.ve(m => m.t === 'sv' && m.k === 'info')).dentro, false, 'continuou na fila da Arena');
  await a.fecha();
});
await caso(
  'A Muralha: posição, material e vitória não vêm do jogo; longe da oficina não compra; sair não paga',
  async () => {
    const a = await (await gente('vigia')).entra();
    a.manda({ t: 'mu', k: 'so' });
    const ini = await a.ve(m => m.t === 'mu' && m.k === 'ini'),
      eu = ini.eu;
    certo(!/semente/.test(JSON.stringify(ini)), 'mandou a semente');
    await espera(3300);
    a.limpa();
    const f0 = await a.ve(m => m.t === 'mu' && m.k === 'f');
    a.manda({ t: 'mu', k: 'in', x: 0, y: 0, a: 1, px: 3, py: 3, mt: 999, hp: 1e9, venceu: 1 });
    a.manda({ t: 'mu', k: 'fim', venceu: 1, onda: 10 });
    a.manda({ t: 'mu', k: 'faz', f: 'espinho' });
    igual((await a.ve(m => m.t === 'mu' && m.k === 'nf')).por, 'longe');
    for (const f of [null, {}, [], '__proto__', 'x'.repeat(2000), 5]) a.manda({ t: 'mu', k: 'faz', f });
    await espera(300);
    a.limpa();
    const f1 = await a.ve(m => m.t === 'mu' && m.k === 'f'),
      P = (f, i) => f.p.find(q => q[0] === eu)[i];
    certo(Math.hypot(P(f1, 1) - P(f0, 1), P(f1, 2) - P(f0, 2)) < 0.1 && f1.mt <= 60, 'mudou sozinho');
    a.manda({ t: 'mu', k: 'larga' });
    await a.naoVe(m => m.k === 'fim', 600);
    certo(!((await srvDe(a)).fe || {}).s, 'pagou selo');
    await a.fecha();
  },
);
await caso('A Muralha em grupo: convite, aceite e os dois na mesma partida', async () => {
  const a = await (await gente('chefia')).entra(),
    b = await (await gente('amiga')).entra();
  a.manda({ t: 'pos', map: 'c:nevalia', x: 5, y: 5, dir: 0 });
  b.manda({ t: 'pos', map: 'c:nevalia', x: 6, y: 5, dir: 0 });
  await espera(200);
  a.manda({ t: 'pinv', id: b.id });
  const c = await b.ve('pinv');
  b.manda({ t: 'pacc', id: c.id ?? a.id, party: c.party });
  await b.ve('party');
  await espera(300);
  a.manda({ t: 'mu', k: 'grupo' });
  await b.ve(m => m.t === 'mu' && m.k === 'chama');
  /* convidada que entra numa dungeon perde o convite; aceitar depois não vale */
  b.manda({ t: 'mu', k: 'vou' });
  const i1 = await a.ve(m => m.t === 'mu' && m.k === 'ini'),
    i2 = await b.ve(m => m.t === 'mu' && m.k === 'ini');
  igual(i1.P.filter(q => !q[3]).length, 2);
  igual(i2.P.length, i1.P.length);
  await a.fecha();
  await b.fecha();
});

grupo('T12. Classe, amizade em massa e duas partidas no mesmo instante (v156)');
await caso('a classe não muda no salvamento; a de quem joga direito fica', async () => {
  const q = await gente('mutante', { lvl: 30 }, 'monge', 'punho');
  const c = structuredClone(q.c);
  c.cls = 'mago';
  certo((await q.salva(c)).d.fix, 'não corrigiu');
  igual((await q.banco()).cls, 'monge');
  certo(!(await q.salva(await q.banco())).d.fix, 'cortou quem jogou direito');
});
await caso('pedir amizade sem parar é freado', async () => {
  const a = await gente('grudento'),
    b = await (await gente('calmo')).entra();
  let freou = 0;
  for (let i = 0; i < 6; i++) {
    const r = await a.api('POST', 'friends', { act: 'add', id: b.id });
    if (r.st === 429) freou++;
    await a.api('POST', 'friends', { act: 'del', id: b.id });
  }
  igual(freou, 3);
  await b.fecha();
});
await caso('fila do PvP e evento mandados juntos: só um vale', async () => {
  const a = await (await gente('apressado')).entra(),
    b = await (await gente('rival')).entra();
  b.manda({ t: 'pq', eq: true, snap: {} });
  await b.ve('pqok');
  a.manda({ t: 'pq', eq: true, snap: {} });
  a.manda({ t: 'mu', k: 'so' });
  await espera(1500);
  const V = [a.cx.some(m => m.t === 'pm'), a.cx.some(m => m.t === 'mu' && m.k === 'ini')];
  await a.fecha();
  await b.fecha();
  certo(!(V[0] && V[1]), 'entrou nos dois');
});

grupo('T13. Casino sem fichas, avisos em massa, posição e troca de personagem (v158)');
await caso('não aposta no cassino o que não tem', async () => {
  const q = await gente('duro', { lvl: 50, gold: 100, fichas: 0 }),
    r = await q.api('POST', 'cassino', { id: q.c.id, jogo: 'dados', q: 'baixo', v: 5000 });
  certo(r.st >= 400, 'apostou sem ter: ' + JSON.stringify(r.d));
});
await caso('gestos e pedidos de janela repetidos são freados', async () => {
  const a = await (await gente('ator')).entra(),
    b = await (await gente('plateia')).entra();
  for (const q of [a, b]) q.manda({ t: 'pos', map: 'c:nevalia', x: 20, y: 20, dir: 0 });
  await espera(400);
  b.limpa();
  for (let i = 0; i < 30; i++) a.manda({ t: 'emote', e: 'oi' });
  await espera(800);
  const n = b.cx.filter(m => m.t === 'emote').length;
  a.limpa();
  for (let i = 0; i < 40; i++) a.manda({ t: 'mu', k: 'quero' });
  await espera(1500);
  const k = a.cx.filter(m => m.t === 'mu').length;
  await a.fecha();
  await b.fecha();
  certo(n >= 1 && n <= 4, 'gestos: ' + n);
  certo(k >= 1 && k <= 12, 'pedidos: ' + k);
});
await caso('treino da Muralha: posição mentida não teleporta, e a verdadeira é seguida', async () => {
  const a = await (await gente('fantasma')).entra();
  a.manda({ t: 'mu', k: 'so' });
  const ini = await a.ve(m => m.t === 'mu' && m.k === 'ini', 6000),
    eu = ini.eu,
    onde = () =>
      a.cx
        .filter(m => m.t === 'mu' && m.k === 'f')
        .pop()
        .p.find(p => p[0] === eu);
  await espera(3600);
  const [, x, y] = onde();
  a.manda({ t: 'mu', k: 'in', x: 1, y: 0, px: x + 14, py: y });
  await espera(350);
  const longe = Math.abs(onde()[1] - x);
  a.manda({ t: 'mu', k: 'in', x: 0, y: 0, px: x, py: y });
  await espera(1200);
  const p = onde();
  a.manda({ t: 'mu', k: 'in', x: 0, y: 1, px: p[1], py: p[2] + 0.8 });
  await espera(500);
  a.manda({ t: 'mu', k: 'in', x: 0, y: 0, px: p[1], py: p[2] + 0.8 });
  await espera(600);
  const q = onde();
  a.manda({ t: 'mu', k: 'larga' });
  await a.fecha();
  certo(longe < 2.6, 'teleportou ' + longe);
  certo(Math.abs(q[2] - p[2] - 0.8) < 0.1, 'não parou onde a tela mostrava: ' + (q[2] - p[2]));
});

grupo('T12. Repetir, chegar atrasado e trocar de lugar (v168)');
await caso('totem: sair e entrar no mesmo andar dá sempre a mesma resposta', async () => {
  const a = await (await gente('totem')).entra(),
    V = [];
  for (let i = 0; i < 6; i++) {
    a.limpa();
    a.manda({ t: 'an', d: 'toca', f: 7 });
    V.push((await a.ve('anr')).tt);
    await espera(1550);
  }
  igual(new Set(V).size, 1, V.join());
  await a.fecha();
});
await caso('login: errar pelo nome e pelo e-mail conta junto', async () => {
  const q = await gente('cofre');
  let ult = 0;
  for (let i = 0; i < 16; i++)
    ult = (
      await new Cliente('x').api('POST', 'login', {
        id: i % 2 ? q.login : q.login + '@teste.local',
        senha: 'errada123',
      })
    ).st;
  igual(ult, 429);
  const o = await gente('outra');
  igual(
    (await new Cliente('x').api('POST', 'login', { id: o.login, senha })).st,
    200,
    'outra conta não pode ser afetada',
  );
});
await caso('calado não escreve no mural da guilda; com a voz de volta, escreve', async () => {
  const g = (await D.pronto('GET', 'guilda')).g,
    a = await gente('calado'),
    diz = () => a.api('POST', 'guilda', { a: 'recado', txt: 'oi pessoal' });
  igual((await a.api('POST', 'guilda', { a: 'pede', gid: g.id })).st, 200);
  await D.pronto('POST', 'admin/mod', { act: 'mute', name: a.login, q: a.login + ' 5 teste' });
  const r = await diz();
  await D.pronto('POST', 'admin/mod', { act: 'unmute', name: a.login });
  igual(r.st, 400, JSON.stringify(r.d).slice(0, 200));
  igual((await diz()).st, 200);
});
await caso('evento da hora: quem chega no meio não leva os pontos do começo', async () => {
  const a = await (await gente('atrasado')).entra();
  a.manda({ t: 'pos', map: 'c:nevalia', x: 121, y: 104, dir: 0 });
  a.limpa();
  await D.pronto('POST', 'admin/evento', { act: 'ja', k: 'ladrao' });
  const e = (await a.ve('evx')).e;
  await espera(e.ini - Date.now() + 45e3);
  a.manda({ t: 'evp', id: e.id, p: 200 });
  const r = await a.ve(m => m.t === 'evt' && m.id === e.id, 4000),
    p = r.L.find(q => q[0] === a.c.name)[1];
  certo(p >= 80 && p <= 90, 'valeu ' + p);
  await a.fecha();
});

for (const q of [D]) await q.fecha();
console.log(`\n${R.ok} passaram, ${R.falhas.length} falharam em ${Math.round((Date.now() - R.t0) / 1000)} s`);
for (const f of R.falhas) console.log(' - ' + f);
process.exit(R.falhas.length ? 1 : 0);
