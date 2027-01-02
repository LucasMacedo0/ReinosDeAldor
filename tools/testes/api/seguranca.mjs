/* Segurança (v193): ataques à conta do jogador, pedidos repetidos ao mesmo tempo e trapaças de forja. Só contra servidor LOCAL.
   Roda depois de testes.mjs (usa a conta ADM guardada em .adm_local.json). node seguranca.mjs --url http://127.0.0.1:8920 */
import fs from 'node:fs';
import { INVS } from '../../../client/src/compartilhado/invasao-motor.js';
import { monStats, xpFor } from '../../../server/regras.js';
import { R, caso, grupo, igual, certo, info, Cliente, heroi, ola, espera, URL0 as URLB } from './apoio.mjs';

const S = Date.now().toString(36).slice(-6),
  senha = 'Senha-local-' + Math.random().toString(36).slice(2),
  letras = n => Array.from({ length: n }, () => 'abcdefghijklmnopqrstuvwxyz'[(Math.random() * 26) | 0]).join('');
const D = new Cliente('adm');
{
  const q = JSON.parse(fs.readFileSync(new URL('.adm_local.json', import.meta.url).pathname));
  igual((await D.api('POST', 'login', { id: q.login, senha: q.senha })).st, 200, 'login do ADM local');
}
let nc = 0;
async function gente(nome, o = {}, cls = 'monge', spec = 'punho') {
  const q = new Cliente(nome);
  igual((await q.registra(`${nome}${++nc}_${S}`, senha)).st, 200);
  q.c = heroi(`${nome[0].toUpperCase()}${nome.slice(1)} ${letras(6)}`, cls, spec, o);
  q.revs = {};
  await q.salva();
  return q;
}
Cliente.prototype.salva = async function (c = this.c) {
  const r = await this.api('PUT', 'save', {
    sid: 'aba' + this.nome,
    meta: { v: 3 },
    chars: [structuredClone(c)],
    revs: this.revs,
    del: [],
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
let nl = 0;
Cliente.prototype.livro = async function (o) {
  const n = ++nl + 1000;
  this.manda({ t: 'lv', n, ...o });
  return this.ve(m => m.t === 'lvr' && m.n === n, 8000, 'resposta da oficina');
};
/* o ADM dá um prêmio por código. O jogo guarda e salva, como o de verdade */
async function ganha(q, rw) {
  const code = 'S' + letras(9).toUpperCase();
  await D.pronto('POST', 'admin/codes', { code, reward: rw, max: 1, days: 1 });
  const r = (await q.pronto('POST', 'gift', { code, eu: q.c.id })).reward,
    c = q.c;
  c.gold += r.gold || 0;
  c.fichas = (c.fichas || 0) + (r.fichas || 0);
  if (r.mat) c.mats[r.mat] = (c.mats[r.mat] || 0) + r.matN;
  if (r.it) c.inv.push(r.it);
  await q.salva();
  q.c = await q.banco();
  return r;
}

grupo('S1. Conta do jogador');
await caso(
  'sessão: sair mata o cookie de verdade; cookie adulterado, de outro formato ou repetido não entra',
  async () => {
    const a = await gente('saida'),
      velho = a.ck;
    igual((await a.api('POST', 'logout')).st, 200);
    a.ck = velho;
    igual((await a.api('GET', 'me')).st, 401, 'cookie velho');
    for (const ck of [
      'aldor_s=' + '0'.repeat(64),
      'aldor_s=' + velho.slice(8, 71),
      "aldor_s=' OR 1=1--",
      'aldor_s=',
      velho.toUpperCase(),
    ]) {
      a.ck = ck;
      igual((await a.api('GET', 'me')).st, 401, ck.slice(0, 30));
    }
  },
);
await caso('entrar com comando de banco no lugar do login ou da senha não abre conta nenhuma', async () => {
  const a = await gente('banco');
  const x = new Cliente('x');
  for (const id of [
    "' OR 1=1--",
    `${a.login}'--`,
    `${a.login}' OR 'a'='a`,
    '" OR ""="',
    `${a.login}\u0000`,
    '%',
    '_'.repeat(6),
  ])
    certo((await x.api('POST', 'login', { id, senha: "' OR '1'='1" })).st >= 400, id);
  for (const s of [{ $ne: null }, true, 0, null])
    certo((await x.api('POST', 'login', { id: a.login, senha: s })).st >= 400);
});
await caso('ninguém lê nem mexe no que é de outra conta: personagem, cópia, presente, casa fechada', async () => {
  const a = await gente('vitima'),
    b = await gente('ladrao');
  const antes = JSON.stringify(await a.banco());
  await b.api('PUT', 'save', {
    sid: 'z',
    chars: [{ ...a.c, name: 'Roubado', gold: 1 }],
    revs: { [a.c.id]: 99 },
    del: [a.c.id],
  });
  igual(JSON.stringify(await a.banco()), antes, 'personagem da vítima');
  igual((await b.api('GET', 'backups?uid=1')).st, 403);
  for (let i = 1; i < 6; i++) certo((await b.api('POST', 'restore', { bid: i })).st >= 400, 'cópia ' + i);
  certo((await b.api('POST', 'presentes', { a: 'abre', id: 1, eu: b.c.id })).st >= 400);
  for (const p of ['entrar', 'cassino', 'contrato', 'temporada', 'festa', 'petskin']) {
    const r = await b.api('POST', p, { id: a.c.id, jogo: 'dados', q: 'alto', v: 1, act: 'ver', k: 'x', cls: 'mago' });
    certo(r.st >= 400 || !r.d.s, p);
  }
});
await caso('texto com código nos nomes nunca volta com < ou >', async () => {
  const X = '<img src=x onerror=alert(1)>',
    a = await gente('codigo');
  a.c.name = X;
  await a.salva();
  await a.entra();
  a.manda({ t: 'chat', ch: 'global', text: X });
  const b = await (await gente('le')).entra();
  a.manda({ ...ola(a.c), name: X, look: { of: X, tt: X, hairC: X }, cos: { asas: X }, pet: { id: X, l: 5 } });
  a.manda({ t: 'pos', map: 'c:nevalia', x: 5, y: 5, dir: 0 });
  b.manda({ t: 'pos', map: 'c:nevalia', x: 5, y: 6, dir: 0 });
  await espera(600);
  const p = b.cx.filter(m => m.t === 'pos');
  certo(!/[<>]/.test(JSON.stringify(p)), JSON.stringify(p).slice(0, 300));
});
await caso('chave venenosa (__proto__, constructor) não contamina o servidor', async () => {
  const a = await (await gente('veneno')).entra();
  const t =
    '{"sid":"x","chars":[{"id":"cveneno","name":"V","cls":"monge","__proto__":{"adm":1},"constructor":{"prototype":{"adm":1}},"mats":{"__proto__":{"ouro":9},"constructor":5},"gems":{"__proto__":1}}],"revs":{"__proto__":{"x":1}}}';
  certo((await a.cru('PUT', '/api/save', t, { 'content-type': 'application/json' })).status < 500);
  for (const t of ['mt', 'kl', 'lv', 'pos', 'pg', 'tp', '__proto__', 'constructor', 'toString'])
    a.manda(`{"t":"${t}","__proto__":{"adm":true},"k":"constructor","of1":"__proto__","L":[["__proto__",1]]}`);
  await espera(300);
  igual((await a.api('GET', 'admin/users')).st, 403);
  igual((await a.api('GET', 'me')).d.adm, false);
});
await caso('trancar a conta de alguém errando a senha dele não deixa o dono de fora', async () => {
  const a = await gente('trancada');
  for (let i = 0; i < 17; i++) await new Cliente('m' + i).api('POST', 'login', { id: a.login, senha: 'errada-' + i });
  igual((await new Cliente('estranho').api('POST', 'login', { id: a.login, senha })).st, 429, 'aparelho novo espera');
  const r = await a.api('POST', 'login', { id: a.login, senha });
  igual(r.st, 200, 'aparelho do dono');
});

await caso('marca de aparelho falsa ou de outra conta não livra da espera', async () => {
  const a = await gente('marcada'),
    b = await gente('outra');
  for (let i = 0; i < 16; i++) await new Cliente('m' + i).api('POST', 'login', { id: a.login, senha: 'errada-' + i });
  const x = new Cliente('falsa'),
    marca = (await b.api('GET', 'me')) && b.marca;
  for (const m of ['1.0123456789abcdef.AAAAAAAAAAAAAAAA', marca || 'x', '..', '%00'])
    igual(
      (await x.cru('POST', '/api/login', JSON.stringify({ id: a.login, senha }), { cookie: 'aldor_d=' + m })).status,
      429,
      m,
    );
});
await caso(
  'trocar a senha: pede a atual, recusa senha fácil, tira os outros aparelhos na hora e a velha não vale mais',
  async () => {
    const a = await gente('trocasenha'),
      ladrao = new Cliente('invasor');
    ladrao.c = a.c;
    igual((await ladrao.api('POST', 'login', { id: a.login, senha })).st, 200);
    await ladrao.entra();
    const nova = 'Outra-' + senha;
    igual((await a.api('POST', 'senha', { atual: 'chute', nova })).st, 403);
    for (const n of ['12345678', 'senha123', 'aaaaaaaaaa', 'curta', a.login, senha])
      igual((await a.api('POST', 'senha', { atual: senha, nova: n })).st, 400, n);
    igual((await a.api('POST', 'senha', { atual: senha, nova })).d.n, 1, 'aparelhos tirados');
    await espera(300);
    igual(ladrao.fechou, 4004, 'invasor que estava jogando');
    igual((await ladrao.api('GET', 'me')).st, 401);
    igual((await a.api('GET', 'me')).st, 200, 'quem trocou continua dentro');
    igual((await new Cliente('v').api('POST', 'login', { id: a.login, senha })).st, 401, 'senha velha');
    igual((await new Cliente('n').api('POST', 'login', { id: a.login, senha: nova })).st, 200, 'senha nova');
    igual((await a.api('POST', 'sairtodos')).d.n, 1);
  },
);
await caso('chutar a senha atual na troca é freado; sem sessão ou de outro site não troca', async () => {
  const a = await gente('chuta');
  for (let i = 0; i < 15; i++) await a.api('POST', 'senha', { atual: 'x' + i, nova: 'Nova-boa-123' });
  igual((await a.api('POST', 'senha', { atual: senha, nova: 'Nova-boa-123' })).st, 429);
  igual((await new Cliente('v').api('POST', 'senha', { atual: senha, nova: 'Nova-boa-123' })).st, 401);
  igual((await a.cru('POST', '/api/senha', '{}', { origin: 'https://site-falso.com' })).status, 403);
  igual(
    (await fetch(URLB + '/api/sairtodos', { method: 'POST', headers: { cookie: a.ck } })).status,
    403,
    'sem o cabeçalho do jogo',
  );
});

grupo('S2. Vários pedidos ao mesmo tempo');
const junto = (n, f) => Promise.all(Array.from({ length: n }, (_, i) => f(i)));
await caso('cassino: 12 apostas do dinheiro todo ao mesmo tempo não criam ficha', async () => {
  const a = await gente('jogador');
  await ganha(a, { fichas: 100 });
  const tem = a.c.fichas + a.c.gold / 10;
  const rs = await junto(12, () =>
    a.api('POST', 'cassino', { id: a.c.id, jogo: 'dados', q: 'sete', v: Math.floor(tem) }),
  );
  certo(rs.filter(r => r.st === 200).length <= 1, rs.map(r => r.st).join());
  for (const v of [-50, '-1', 0, 1e300, 'NaN', null, [], { a: 1 }, 0.5])
    igual(
      (await a.api('POST', 'cassino', { id: a.c.id, jogo: 'dados', q: 'alto', v })).st >= 400,
      true,
      'aposta ' + JSON.stringify(v),
    );
});
await caso('guardar o mesmo personagem 8 vezes ao mesmo tempo com o mesmo ganho conta um só', async () => {
  const a = await gente('dobra');
  const g0 = (await a.banco()).gold,
    code = 'D' + letras(9).toUpperCase();
  await D.pronto('POST', 'admin/codes', { code, reward: { gold: 1e6 }, max: 1, days: 1 });
  await a.pronto('POST', 'gift', { code, eu: a.c.id });
  await junto(8, i => a.salva({ ...a.c, gold: g0 + 1e6 * (i + 1) }));
  const g = (await a.banco()).gold;
  certo(g < g0 + 1.4e6, 'ficou com ' + g);
});

grupo('S3. Forja');
await caso('refino que caiu não volta, nem apagando a marca com 65 peças novas da bigorna', async () => {
  const a = await gente('refina');
  await ganha(a, { gold: 9e8, item: 2, nv: 1 });
  for (const mat of ['cobre', 'ferro', 'prata', 'ouro', 'mitril', 'cristal', 'adamantita', 'carvao'])
    await ganha(a, { mat, matN: 20000 });
  await a.entra();
  const tem = {
    gold: 9e8,
    cobre: 9e5,
    ferro: 9e5,
    prata: 9e5,
    ouro: 9e5,
    mitril: 9e5,
    cristal: 9e5,
    adamantita: 9e5,
    carvao: 9e5,
  };
  let it = a.c.inv[0],
    alto = it,
    caiu = null;
  for (let i = 0; i < 60 && !caiu; i++) {
    const r = await a.livro({ k: 'ref', i: it, tem, id: 'r' + i });
    if (!r.it) throw new Error('refino: ' + JSON.stringify(r).slice(0, 200));
    if (r.it.ref < it.ref) caiu = r.it;
    else alto = r.it;
    it = r.it;
    if (i % 45 === 44) await espera(10500);
  }
  certo(caiu, 'não caiu nenhuma vez');
  await espera(10500);
  for (let i = 0; i < 65; i++) {
    if (i === 50) await espera(10500);
    await a.livro({ k: 'big', r: 1, slot: 'elmo', id: 'b' + i });
  }
  const c = structuredClone(a.c);
  c.inv = [alto];
  await a.salva(c);
  const d = (await a.banco()).inv[0];
  certo(d.ref <= caiu.ref, `voltou para +${d.ref}, e o servidor deixou em +${caiu.ref}`);
});
await caso('um Lendário vira um Mítico só, mesmo pedindo várias vezes e mandando tudo no salvamento', async () => {
  const a = await gente('ferreiro');
  await ganha(a, { gold: 5e8, item: 4, nv: 1 });
  for (const mat of ['fragmento', 'adamantita', 'mitril', 'cristal']) await ganha(a, { mat, matN: 20000 });
  await a.entra();
  const it = a.c.inv.find(i => i.r === 4);
  certo(it, 'sem Lendário: ' + JSON.stringify(a.c.inv).slice(0, 200));
  const L = [];
  for (let i = 0; i < 4; i++) L.push(await a.livro({ k: 'mit', i: it, id: 'm' + i }));
  const novos = L.map(r => r.it).filter(Boolean),
    c = structuredClone(a.c);
  c.inv = [it, ...novos];
  c.gold -= 2e8;
  for (const k in c.mats) c.mats[k] = Math.floor(c.mats[k] / 4);
  await a.salva(c);
  const d = await a.banco();
  igual([d.inv.filter(i => i.r === 5).length, d.inv.filter(i => i.r === 4).length], [1, 0], 'Míticos e Lendários');
});
await caso('peça de pet pedida sem comprar o baú não sai de graça', async () => {
  const a = await (await gente('petista')).entra();
  await ganha(a, { gold: 2e6 });
  const c = structuredClone(a.c),
    P = [];
  for (let i = 0; i < 40; i++) {
    const r = await a.livro({ k: 'pet', min: 2, id: 'p' + i });
    if (r.pet) P.push(r.pet);
  }
  c.pets.itens = P;
  await a.salva(c);
  const d = await a.banco(),
    ficou = d.pets.itens.length;
  info('peças pedidas / ficaram / ouro cobrado', [P.length, ficou, a.c.gold - d.gold]);
  certo(ficou <= 6 || a.c.gold - d.gold >= (ficou - 6) * 3000, `ficou com ${ficou} peças pagando ${a.c.gold - d.gold}`);
});
await caso(
  'item de prêmio sem direito: missão até 4 por semana, calendário um, rei, código, Natal e inventado nada',
  async () => {
    const a = await (await gente('pidao')).entra(),
      vezes = async (n, o) => {
        let q = 0;
        for (let i = 0; i < n; i++) if ((await a.livro({ k: 'item', r: 4, id: JSON.stringify(o) + i, ...o })).it) q++;
        return q;
      };
    certo((await vezes(8, { por: 'mis' })) <= 4, 'missão');
    certo((await vezes(3, { por: 'dia' })) <= 1, 'calendário');
    igual(
      [
        await vezes(3, { por: 'rei', rei: 'aurora' }),
        await vezes(3, { por: 'cod' }),
        await vezes(3, { por: 'noel' }),
        await vezes(2, { por: 'constructor' }),
        await vezes(2, { por: 'x' }),
      ],
      [0, 0, 0, 0, 0],
    );
  },
);
await caso(
  'monstros mortos sem sair da cidade, em lugar que não existe ou muito acima do nível não rendem',
  async () => {
    const a = await (await gente('fantasma')).entra(),
      mata = async (map, r, L, o = {}) => {
        a.manda({ t: 'pos', map, x: 5, y: 5, dir: 0, r });
        await espera(150);
        a.limpa();
        a.manda({ t: 'mt', i: ++nl, p: '', d: r ? r[0] : '', nv: 9e9, pm: 9, bx: 9e9, bg: 9e9, bm: 9e9, L, ...o });
        return a.ve('mtr');
      };
    const L = Array(40).fill(['balrog', 1, 2, 1e15, 1e15, 240, 0]);
    igual(
      [
        (await mata('c:nevalia', null, L)).x,
        (await mata('c:nevalia', ['esgotos', 1], L)).x,
        (await mata('', ['nao_existe', 1], L)).x,
      ],
      [0, 0, 0],
    );
    const r = await mata('', ['esgotos', 1e9], L);
    certo((r.x || 0) < 20000 && (r.g || 0) < 20000, `nível 1 ganhou ${r.x} de experiência e ${r.g} de ouro`);
  },
);
grupo('S4. Gastar e continuar valendo, receber duas vezes');
const MINERIOS = ['cobre', 'ferro', 'prata', 'ouro', 'mitril', 'cristal', 'adamantita', 'carvao', 'fragmento'],
  TEM = { gold: 9e9, ...Object.fromEntries(MINERIOS.map(k => [k, 9e5])) };
/* refina sem queda até o nível pedido (abaixo de +7 o item nunca cai) */
async function refina(q, it, alvo, c = {}) {
  for (let i = 0; i < 12 && it.ref < alvo; i++) {
    const r = await q.livro({ k: 'ref', i: it, alvo, tem: TEM, id: 'f' + letras(6) });
    it = r.it;
    for (const k in r.custo) c[k] = (c[k] || 0) + r.custo[k];
  }
  return it;
}
const paga = (c, custo) => {
  for (const k in custo) k === 'gold' ? (c.gold -= custo[k]) : (c.mats[k] -= custo[k]);
};
/* gasta a folga do ouro sem registro, para medir só o que o servidor cobra */
async function seca(q) {
  for (let i = 0; i < 2; i++) {
    const c = await q.banco();
    await q.salva({ ...c, gold: c.gold + 9e7 });
  }
  q.c = await q.banco();
}
await caso(
  'loja: só sai o que ela vende, no nível certo, e quem não desconta o preço paga na conferência',
  async () => {
    const a = await (await gente('freguesa')).entra();
    await ganha(a, { gold: 2e5 });
    await seca(a);
    for (const o of [
      { r: 4 },
      { r: 3 },
      { r: 4, slot: 'arma' },
      { r: 2, slot: 'anel' },
      { r: 0 },
      { r: 2, slot: '__proto__' },
    ])
      igual(
        (await a.livro({ k: 'item', por: 'loja', id: letras(8), ...o })).it,
        undefined,
        'vendeu ' + JSON.stringify(o),
      );
    const c = structuredClone(a.c);
    for (let i = 0; i < 50; i++) {
      await espera(100);
      const r = await a.livro({ k: 'item', por: 'loja', r: 1, id: 'l' + i });
      certo(r.it, JSON.stringify(r));
      c.inv.push(r.it);
    }
    await a.salva(c);
    const d = await a.banco(),
      pagou = a.c.gold - d.gold;
    info('50 peças da loja de 134 de ouro (6.700): pagou', pagou);
    certo(pagou >= 2000, 'pagou ' + pagou);
  },
);
await caso('peça de pet vendida não volta, e a raridade escrita no salvamento não vale', async () => {
  const a = await (await gente('fusao')).entra();
  await ganha(a, { gold: 3e6 });
  await seca(a);
  const P = [];
  for (let i = 0; i < 12; i++) P.push((await a.livro({ k: 'pet', min: 0, id: 'q' + i })).pet);
  let c = structuredClone(a.c);
  c.gold -= 12 * 5180;
  c.pets.itens = P;
  await a.salva(c);
  const peso = d => d.pets.itens.reduce((s, e) => s + 3 ** e.r, 0),
    p0 = peso(await a.banco());
  /* vende as doze, guarda, e põe de volta */
  c = await a.banco();
  c.pets.itens = [];
  await a.salva(c);
  c = await a.banco();
  const g1 = c.gold;
  c.pets.itens = P;
  await a.salva(c);
  let d = await a.banco();
  info('peças vendidas que voltaram / ouro que custou', [d.pets.itens.length, g1 - d.gold]);
  certo(d.pets.itens.length <= 2 || g1 - d.gold >= 8000, `voltaram ${d.pets.itens.length} por ${g1 - d.gold}`);
  const g2 = d.gold,
    X = (await a.livro({ k: 'pet', min: 0, id: 'alta' })).pet;
  c = d;
  c.gold -= 5180;
  c.pets.itens = [...c.pets.itens, { ...X, r: 5 }];
  await a.salva(c);
  d = await a.banco();
  const e = d.pets.itens.find(z => z.u === X.u);
  info('peça comum escrita como Mítica: ficou na raridade / custou', [e && e.r, g2 - d.gold]);
  certo(!e || e.r === X.r || g2 - d.gold > 2e5, 'Mítica por ' + (g2 - d.gold));
  info('peso das 12 primeiras', p0);
});
await caso('item vendido ou desmontado não volta para a mochila', async () => {
  const a = await (await gente('revende')).entra();
  await ganha(a, { gold: 5e6, item: 4, nv: 1 });
  for (const mat of MINERIOS) await ganha(a, { mat, matN: 20000 });
  let it = await refina(
    a,
    a.c.inv.find(i => i.r === 4),
    7,
  );
  let c = structuredClone(a.c);
  c.inv = [it];
  await a.salva(c);
  c = await a.banco();
  it = c.inv.find(i => i.r === 4);
  certo(it && it.ref === 7, 'não refinou: ' + JSON.stringify(it).slice(0, 120));
  c.inv = [];
  c.mats.fragmento += 50;
  await a.salva(c);
  c = await a.banco();
  c.inv = [it];
  c.gold -= 1e5;
  await a.salva(c);
  const d = await a.banco();
  igual(d.inv.filter(i => i.r === 4).length, 0, 'Lendário desmontado que voltou');
  for (const k of ['mit', 'ref', 'enc'])
    igual((await a.livro({ k, i: it, tem: TEM, id: 'z' + k })).it, undefined, `forja (${k}) com item que já foi`);
});
await caso('restaurar uma cópia não devolve o que foi gasto na forja deixando o item pronto', async () => {
  const a = await (await gente('volta')).entra();
  await ganha(a, { gold: 5e6, item: 4, nv: 1 });
  for (const mat of MINERIOS) await ganha(a, { mat, matN: 20000 });
  await seca(a);
  const B = (await a.pronto('GET', 'backups')).backups;
  /* uma cópia com o item cru: a feita ao restaurar o próprio estado de agora */
  await a.pronto('POST', 'restore', { bid: B[0].bid });

  const cru = (await a.pronto('GET', 'backups')).backups.find(q => q.why === 'antes de restaurar');
  await a.pronto('POST', 'restore', { bid: cru.bid });
  const antes = await a.banco(),
    it0 = antes.inv.find(i => i.r === 4);
  certo(it0, 'a cópia não tem o Lendário');
  const custo = {},
    pronto = await refina(a, it0, 7, custo),
    me = await a.pronto('GET', 'me');
  a.revs = me.revs;
  const c = structuredClone(antes);
  c.inv = c.inv.map(i => (i.uid === it0.uid ? pronto : i));
  paga(c, custo);
  let r = await a.salva(c);
  certo(r.st === 200 && !(r.d.conflict || []).length, 'conflito: ' + JSON.stringify(r.d).slice(0, 200));
  const feito = await a.banco();
  info('refinar até +7 custou', antes.gold - feito.gold);
  await a.pronto('POST', 'restore', { bid: cru.bid });
  const m2 = await a.pronto('GET', 'me');
  a.revs = m2.revs;
  const x = await a.banco();
  x.inv = x.inv.map(i => (i.uid === it0.uid ? pronto : i));
  r = await a.salva(x);
  certo(r.st === 200 && !(r.d.conflict || []).length, 'conflito: ' + JSON.stringify(r.d).slice(0, 200));
  const d = await a.banco(),
    fim = d.inv.find(i => i.uid === it0.uid);
  info('depois de restaurar: refino / ouro', [fim && fim.ref, antes.gold, feito.gold, d.gold]);
  certo(fim, 'o item sumiu');
  igual(fim.ref, 7, 'a melhoria continua');
  certo(d.gold <= feito.gold + 1000, `+${fim.ref} com ${d.gold - feito.gold} de ouro de volta`);
});
await caso('restaurar a cópia de antes da Forja Mítica: fica um item só, e ele não some', async () => {
  const a = await (await gente('mitica')).entra();
  await ganha(a, { gold: 9e7, item: 4, nv: 1 });
  for (const mat of MINERIOS) await ganha(a, { mat, matN: 20000 });
  const revs = async () => (a.revs = (await a.pronto('GET', 'me')).revs),
    copia = async () => (await a.pronto('GET', 'backups')).backups;
  await a.pronto('POST', 'restore', { bid: (await copia())[0].bid });
  const bid = (await copia()).find(q => q.why === 'antes de restaurar').bid;
  await a.pronto('POST', 'restore', { bid });
  await revs();
  const c = await a.banco(),
    it = c.inv.find(i => i.r === 4),
    m = (await a.livro({ k: 'mit', i: it, id: 'mm' })).it;
  certo(m && m.r === 5, 'não forjou');
  c.inv = c.inv.map(i => (i.uid === it.uid ? m : i));
  await a.salva(c);
  await a.pronto('POST', 'restore', { bid });
  await revs();
  let d = await a.banco();
  d.inv.push(it, m);
  await a.salva(d);
  d = await a.banco();
  igual([d.inv.filter(i => i.r === 5).length, d.inv.filter(i => i.r === 4).length], [1, 0], 'Míticos e Lendários');
});
grupo('S5. Coisa rara escrita no salvamento');
await caso('visual, traje, arma, título, móvel e pet exclusivos não entram sem ter sido ganhos', async () => {
  const REG = await import('../../../server/regras.js'),
    a = await gente('vitrine', {}, 'mago', 'fogo'),
    c = await a.banco();
  const sem = (T, P) => Object.keys(T).filter(k => !P[k]),
    MOV = ['co_braseiro', 'mv_leme', 'mv_canhao', 'en_moedas'],
    TIT = [
      ...REG.TORRE_MARCOS,
      ...REG.TORRE_MARCOS2,
      ...REG.EV_TITS.map(q => [0, q[0]]),
      ...[...Object.keys(REG.TIT_Q), 'Quebra-Colosso', 'Domador do Vazio', 'Lenda da Comitiva', 'Almirante Negro'].map(
        t => [0, t],
      ),
    ].map(q => q[1]),
    PET = Object.keys(REG.PET_Q).concat(REG.PETS.filter(q => !q.price).map(q => q.id));
  const ficou = [];
  for (const [nome, L, poe, le] of [
    ['visuais', sem(REG.COS_T, REG.COS_P), (d, L) => (d.cosm = { owned: L, on: {} }), d => (d.cosm || {}).owned],
    [
      'trajes',
      sem(REG.TRAJE_CLS, REG.PRES_T).filter(k => REG.TRAJE_CLS[k] === 'mago'),
      (d, L) => (d.ward = { ...d.ward, o: L }),
      d => (d.ward || {}).o,
    ],
    [
      'armas',
      ['colosso', 'relogio', 'vazio', 'infinito', 'mare'],
      (d, L) => (d.ward = { ...d.ward, a: L }),
      d => (d.ward || {}).a,
    ],
    ['títulos', TIT, (d, L) => (d.tits = L), d => d.tits],
    [
      'móveis',
      MOV,
      (d, L) => (d.house = { ...(d.house || { lvl: 1 }), stock: Object.fromEntries(L.map(k => [k, 5])) }),
      d => Object.keys((d.house || {}).stock || {}),
    ],
    [
      'pets',
      PET,
      (d, L) => (d.pets = { owned: Object.fromEntries(L.map(k => [k, { lvl: 1, eq: {} }])), active: null, itens: [] }),
      d => Object.keys((d.pets || {}).owned || {}),
    ],
  ]) {
    const e = structuredClone(c);
    poe(e, L);
    await a.salva(e);
    const d = le(await a.banco()) || [],
      q = L.filter(k => d.includes(k));
    info(`${nome}: de ${L.length} exclusivos ficaram`, q);
    ficou.push(...q);
  }
  igual(ficou, [], 'exclusivos sem prova');
});
await caso('gema Mítica escrita no salvamento custa o que a forja cobra', async () => {
  const a = await gente('gemas'),
    c = await a.banco();
  await seca(a);
  const g0 = (await a.banco()).gold;
  const d0 = await a.banco();
  d0.gems = { rubi_6: 3 };
  await a.salva(d0);
  const d = await a.banco();
  info('gemas Míticas que ficaram / ouro', [d.gems.rubi_6 || 0, g0, d.gold, c.gold]);
  certo(!d.gems.rubi_6, 'ficaram ' + d.gems.rubi_6);
});
await caso('item novo não traz gema escrita nos engastes', async () => {
  const a = await (await gente('engaste')).entra();
  await ganha(a, { gold: 1e5 });
  await seca(a);
  const code = 'S' + letras(9).toUpperCase();
  await D.pronto('POST', 'admin/codes', { code, reward: { item: 4, nv: 1 }, max: 1, days: 1 });
  const it = (await a.pronto('POST', 'gift', { code, eu: a.c.id })).reward.it,
    c = await a.banco();
  certo(it && it.sock.length, 'item sem engaste: ' + JSON.stringify(it).slice(0, 200));
  c.inv.push({ ...it, sock: it.sock.map(() => 'rubi_6') });
  await a.salva(c);
  const d = await a.banco(),
    n = d.inv.flatMap(i => i.sock || []).filter(Boolean).length;
  info('gemas Míticas de graça / ouro antes e depois', [n, c.gold, d.gold]);
  igual(n, 0, 'gemas que ficaram');
  certo(
    d.inv.some(i => i.uid === it.uid),
    'o item honesto sumiu',
  );
});
grupo('S6. Progresso escrito sem jogar');
await caso('andar da Torre não sobe sem os monstros que o servidor viu cair', async () => {
  const a = await gente('alpinista');
  for (let i = 0; i < 12; i++) {
    const c = await a.banco();
    c.torre = { ...(c.torre || { loja: {} }), f: ((c.torre || {}).f || 0) + 100 };
    await a.salva(c);
  }
  const f = ((await a.banco()).torre || {}).f || 0;
  info('andares depois de doze tentativas', f);
  certo(f <= 12, 'chegou ao andar ' + f);
});
await caso('personagem novo não nasce sabendo todas as habilidades', async () => {
  const a = await gente('sabichona', { apr: null }),
    c = await a.banco();
  certo(c.apr && !Object.keys(c.apr).length, 'apr ficou ' + JSON.stringify(c.apr));
});
await caso('campo com o tipo errado volta ao que era, e não trava o jogo', async () => {
  const a = await gente('baguncada'),
    c = await a.banco();
  Object.assign(c, { farmA: { a: 1 }, seeds: [1], arr: 'x', story: { ...c.story, c: 1e9 } });
  await a.salva(c);
  const d = await a.banco();
  certo(
    Array.isArray(d.farmA) && !Array.isArray(d.seeds) && typeof d.arr !== 'string',
    JSON.stringify([d.farmA, d.seeds, d.arr]),
  );
  certo(d.story.c < 1000, 'história no capítulo ' + d.story.c);
});
grupo('S7. Prêmio que se perde no caminho');
await caso('pedir o mesmo prêmio outra vez devolve o mesmo item, e não outro', async () => {
  const a = await (await gente('extraviada', { lvl: 50 })).entra();
  const p1 = await a.livro({ k: 'item', por: 'dia', r: 3, id: 'premio1' });
  certo(p1.it, JSON.stringify(p1));
  /* outros pedidos no meio, mais do que o servidor guarda na memória */
  for (let i = 0; i < 14; i++) await a.livro({ k: 'item', por: 'loja', r: 0, slot: 'elmo', id: 'outro' + i });
  const p2 = await a.livro({ k: 'item', por: 'dia', r: 3, id: 'premio1' });
  certo(p2.it && p2.it.uid === p1.it.uid && p2.it.g === p1.it.g, 'veio ' + JSON.stringify(p2).slice(0, 120));
  const p3 = await a.livro({ k: 'item', por: 'dia', r: 3, id: 'premio2' });
  certo(!p3.it, 'um número novo deu outro item');
});
await caso('chefe da cidade: quem lutou e caiu no último segundo recebe quando volta, uma vez só', async () => {
  const a = await (await gente('azarada', { lvl: 20 })).entra(),
    b = await (await gente('parceira', { lvl: 20 })).entra();
  await D.pronto('POST', 'admin/boss', { act: 'del' });
  await D.pronto('POST', 'admin/boss', {
    key: 'rei',
    name: 'Rei',
    spr: 'rei',
    city: 'nevalia',
    x: 121,
    y: 118,
    hp: 100,
    min: 5,
  });
  for (const q of [a, b]) q.manda({ t: 'pos', map: 'c:nevalia', x: 121, y: 117, dir: 0 });
  await espera(300);
  a.manda({ t: 'wbh', d: 25 });
  await espera(1100);
  a.manda({ t: 'wbh', d: 25 });
  await espera(300);
  a.ws.close();
  await espera(400);
  for (let i = 0; i < 6; i++) {
    b.manda({ t: 'wbh', d: 25 });
    await espera(600);
  }
  await b.ve('wbend');
  await espera(500);
  a.limpa();
  await a.entra();
  const r = await a.ve('wbend', 4000, 'prêmio atrasado');
  certo(r.win && r.pos === 1 && r.it && r.it.g && r.gm.length, JSON.stringify(r).slice(0, 300));
  a.ws.close();
  await espera(400);
  a.limpa();
  await a.entra();
  await espera(800);
  await a.naoVe('wbend', 800);
});
await caso('invasão: os golpes contam e a experiência dos monstros é aceita', async () => {
  const total = c => Array.from({ length: c.lvl - 1 }, (_, i) => xpFor(i + 1)).reduce((x, y) => x + y, c.xp),
    a = await (await gente('defensora', { lvl: 50 })).entra(),
    nv = Math.min(50, Math.ceil((await a.banco()).lvl * 1.06 + 12)); // o nível que o mundo aceita (ficha.js)
  await D.pronto('POST', 'admin/invasao', { act: 'ja' });
  const C = INVS[(await a.ve(m => m.t === 'iv' && m.k === 'ini')).c],
    antes = total(await a.banco());
  a.manda({ t: 'pos', map: 'c:' + C.cidade, x: C.centro[0], y: C.centro[1], dir: 0 });
  const M = (await a.ve(m => m.t === 'iv' && m.M && m.M.length, 20000, 'primeira onda')).M;
  a.manda({ t: 'ivh', L: M.slice(0, 4).map(q => [q[0], 20]) });
  await espera(600);
  const ganho = Math.floor(M.slice(0, 4).reduce((s, q) => s + monStats(q[1], nv, false).xp, 0));
  a.c.xp = 1e6;
  await a.salva();
  const veio = total(await a.banco()) - antes;
  certo(ganho > 50 && veio >= ganho && veio < ganho * 1.5 + 200, `ganhou ${ganho} e entraram ${veio}`);
});
console.log(`\n${R.ok} passaram, ${R.falhas.length} falharam em ${Math.round((Date.now() - R.t0) / 1000)} s`);
process.exit(R.falhas.length ? 1 : 0);
