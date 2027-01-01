// junta as regras do jogo num módulo para o servidor calcular a força de cada personagem
import fs from 'fs';
import { comoScripts } from '../classico.mjs';
const B = process.argv[2] || comoScripts(),
  R = B,
  F = [
    'data/classes.js',
    'data/specskills.js',
    'data/classes2.js',
    'data/items.js',
    'data/fish.js',
    'data/story.js',
    'data/pvpbal.js',
    'data/monsters.js',
    'data/dgniveis.js',
    'core/items.js',
    'core/stats.js',
    'game/petgear.js',
    'data/questsnovas.js',
    'data/chefes.js',
    'data/torre.js',
    'data/eventos.js',
  ];
let s = '';
for (const f of F) s += `\n/* ${f} */\n` + fs.readFileSync(R + f, 'utf8');
s =
  `/* GERADO por tools/regras/gera.mjs — não edite. São as mesmas regras do jogo, para o servidor calcular a força de cada personagem. */
const localStorage={getItem:()=>null,setItem(){}},ADMF={},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=L=>L[0],A={},document={createElement:()=>({getContext:()=>null})};let CH=null,P=null;const PVP_EQ_LVL=100;
` +
  s +
  `
export function ficha(c, pvp) { CH = c; const b = c.buffs, h = c.house; c.buffs = []; c.house = null; const a = c._pvp, e = c._eqLvl; c._pvp = pvp || 0; c._eqLvl = 0; try { const S = calcStats(c); return { ...pvpFicha(S), S, pw: pvp ? 0 : power(c), xp: S.B.xp, ouro: S.B.gold, mf: S.B.mf, golpe: danoRoda(S, { tag: c.spec }) } } finally { c.buffs = b; if (h) c.house = h; else delete c.house; if (a === undefined) delete c._pvp; else c._pvp = a; if (e === undefined) delete c._eqLvl; else c._eqLvl = e; CH = null } }
export { GATHER, genItem, evoItem, REFINE_CHANCE, rarAte, pvpConta, pvpLimite, pvpDano, pvpPar, miticoCusto, evoDegrau, evoCusto, OURO_DG, DG_XP, POUCO, evRende, DG_NV, DG_DROP, dgSorteia, dgPorNivel, dgDif, dgNova, DG_MON, dgConverte, xpPenalty, monStats, xpFor, killsNeeded, itemValue, itemStats, petFeedCost, petVenda, petCusto, refineCost, MONSTERS, CLASSES, SLOTS, SETS, GEMS, PETS, RODS, BAITS, wheelPoints, wheelFor, RING_REQ, SPEC_SKILLS, PET_EVOLVE, FISH, STORY, COS_P, RARITIES, AFFIXES, CHEFES, RAIDES, QUESTS, NIVEIS_RAIDE, REF_NV, refNv, pesoGolpe, RD_MIT, ARENA_B, chefeMapa, PULOS, PERIGO_Q, PERIGO_DANO, noPerigo, SALAS_Q, PORTAO, questMescla, Q_DIAS, Q_MITICA, PET_LADO, GEM_VALUES, torreConfere, eventosConfere, TORRE_MARCOS, EV_TITS, evHora, evPremio, EV_TIPOS, EV_ORDEM, EV_GRANDE_P, EV_CIDADE, EV_USO, EV_USO_MAX, evGasto, TORRE_MARCOS2, TORRE_LOJA, EV_LOJA, RECIPES, SHOP_MARTA, DAILY_POOL, WEEKLY_POOL, SET_SLOTS, STORY as HISTORIA };
export const MATS_ID = Object.keys(MATS);
export const COS_Q = {}, ARMA_Q = {}, TIT_Q = {}, PET_Q = {}; for (const id in QUESTS) { const p = QUESTS[id].premio; for (const c of [p.cos, ...(p.coss || [])]) if (c) COS_Q[c] = id; if (p.arma) ARMA_Q[p.arma] = id; if (p.tit) TIT_Q[p.tit] = id; if (p.pet) PET_Q[p.pet] = id; COS_Q['pes_' + id] = 'p' + id }
`;
{
  /* sementes e camadas da mina: só a tabela, sem carregar o resto do arquivo */
  const C = f => fs.readFileSync(new URL('../../client/src/' + f, import.meta.url), 'utf8'),
    pega = (f, n) => new Function('return ' + C(f).match(new RegExp(`const ${n} = (\\[[\\s\\S]*?\\n\\]);`))[1])();
  s += `\nexport const SEMENTES = ${JSON.stringify(Object.fromEntries(pega('dados/horta.js', 'SEEDS').map(q => [q.id, q.da])))};`;
  s += `\nexport const LADO_CUSTO = ${JSON.stringify(new Function('return ' + C('jogo/pets/lados.js').match(/const LADO_CUSTO = (\{[^;]*\});/)[1])())};`;
  s += `\nexport const SEMENTES_MIN = ${JSON.stringify(Object.fromEntries(pega('dados/horta.js', 'SEEDS').map(q => [q.id, q.min])))};`;
  /* equipamento à venda nas lojas do jogo: [raridade, lugar, preço, por nível, nível mínimo] */
  const SB = new Function('return ' + C('dados/lojas.js').match(/const SHOPS_BASE = (\{[\s\S]*?\n\});/)[1])();
  s += `\nexport const LOJA_EQUIP = ${JSON.stringify(Object.fromEntries(Object.entries(SB).map(([k, l]) => [k, l.itens.filter(q => q.t === 'equip').map(q => [q.r, q.slot || '', q.p, q.pl || 0, q.lvl || 0])])))};`;
  s += `\nexport const VEIOS = ${JSON.stringify(pega('jogo/dungeon/minas.js', 'MINE_LAYERS').map(q => q.ores.map(o => o[0])))};\n`;
}
s = s.replace(
  '/* data/classes',
  'const COS_P=' +
    JSON.stringify(
      Object.fromEntries(
        [
          ...fs
            .readFileSync(R + 'game/cosmetics.js', 'utf8')
            .matchAll(/id: '([a-z_0-9]+)',\s*t: '[a-z]+',\s*n: '[^']+',\s*p: (\d+)/g),
        ].map(m => [m[1], +m[2]]),
      ),
    ) +
    ';\n/* data/classes',
);
{
  /* preços dos presentes: só o que está à venda por fichas na loja do jogo */
  const ARM = Object.fromEntries(
    new Function(
      'PACOTE',
      ['trajes', 'trajes36', 'trajes41', 'trajes67', 'trajes68']
        .map(f => fs.readFileSync(R + 'data/' + f + '.js', 'utf8').replace(/^const PACOTE\b/m, 'var _PC'))
        .join('\n;') + ';return ARMAS_V.filter(t => t.p > 0 && !t.raide).map(t => [t.id, t.p])',
    )({}),
  );
  const PT = new Function(
      'PACOTE',
      ['trajes', 'trajes36', 'trajes41', 'trajes67', 'trajes68']
        .map(f => fs.readFileSync(R + 'data/' + f + '.js', 'utf8').replace(/^const PACOTE\b/m, 'var _PC'))
        .join('\n;') + ";return TRAJES.filter(t => t.p > 0 && t.tipo !== 'npc').map(t => [t.id, [t.p, t.cls]])",
    )({}),
    CP = [
      ...fs
        .readFileSync(R + 'game/cosmetics.js', 'utf8')
        .matchAll(/id: '([a-z_0-9]+)',\s*t: '[a-z]+',\s*n: '[^']+',\s*p: (\d+)(,\s*raide)?/g),
    ]
      .filter(m => +m[2] > 0 && !m[3])
      .map(m => [m[1], +m[2]]);
  s += `export const PRES_T = ${JSON.stringify(Object.fromEntries(PT))}, PRES_C = ${JSON.stringify(Object.fromEntries(CP))}, ARM_P = ${JSON.stringify(ARM)};\n`;
}
{
  /* preço dos móveis: a tabela FURN está em dois arquivos da casa */
  const M = {};
  for (const f of ['casa', 'quintal-porao-visitas'])
    for (const m of fs
      .readFileSync(new URL(`../../client/src/jogo/casa/${f}.js`, import.meta.url), 'utf8')
      .matchAll(/^  ([a-z_0-9]+): \{ n: '[^']+', spr: '[^']+'.*? p: (\d+)/gm))
      M[m[1]] = +m[2];
  if (Object.keys(M).length < 40) throw new Error('poucos móveis na tabela: ' + Object.keys(M).length);
  s += `export const MOVEL_P = ${JSON.stringify(M)};\n`;
}
{
  /* v163: o que existe no guarda-roupa, na casa e nas lojas, lido do código do jogo. O servidor tira do personagem o que não existe
     e cobra o que tem preço. Poucos itens numa lista = o formato do arquivo mudou: melhor parar aqui do que apagar o que é dos outros */
  const src = new URL('../../client/src/', import.meta.url).pathname,
    le = f => fs.readFileSync(src + f, 'utf8'),
    CLS = 'guerreiro|arqueira|mago|sacerdotisa|guardiao|necromante|monge|invocador',
    trajes = {},
    pasta = fs
      .readdirSync(src + 'dados/trajes')
      .map(f => le('dados/trajes/' + f))
      .join('\n');
  for (const m of pasta.matchAll(new RegExp(`\\[\\s*'([a-z0-9_]+)',\\s*(?:'[^']*'|"[^"]*"),\\s*'(${CLS})'`, 'g')))
    trajes[m[1]] = m[2];
  for (const m of pasta.matchAll(new RegExp(`id: '([a-z0-9_]+)',[^{}]{0,200}?cls: '(${CLS})'`, 'g')))
    trajes[m[1]] = m[2];
  const tupla = (txt, nome, re) => {
      const i = txt.indexOf('const ' + nome + ' = '),
        f = txt.slice(i, txt.indexOf('\n' + (txt[i + ('const ' + nome + ' = ').length] === '[' ? ']' : '}') + ';', i));
      return Object.fromEntries([...f.matchAll(re)].map(m => [m[1], +m[2]]));
    },
    est = le('interface/janelas/estilo.js'),
    estilo = {
      p: tupla(est, 'POSES', /\['([a-z]+)', '[^']+', (\d+)/g),
      v: tupla(est, 'VITORIAS', /\['([a-z]+)', '[^']+', (\d+)/g),
      b: tupla(est, 'BALOES', /^  ([a-z]+): \['[^']+', (\d+)/gm),
      e: tupla(le('jogo/mundo/entradas.js'), 'ENTRADAS', /id: '([a-z]+)',\s*n: '[^']+',\s*p: (\d+)/g),
      t: +/const TINTA_P = (\d+)/.exec(est)[1],
    },
    cos = Object.fromEntries(
      [...le('jogo/heroi/cosmeticos.js').matchAll(/id: '([a-z_0-9]+)',\s*t: '(asas|aura|chapeu|rastro)'/g)].map(m => [
        m[1],
        m[2],
      ]),
    ),
    sem = Object.fromEntries(
      [...le('dados/horta.js').matchAll(/id: '([a-z_]+)',\s*n: '[^']+',\s*min: \d+,\s*preco: (\d+)/g)].map(m => [
        m[1],
        +m[2],
      ]),
    ),
    loja = Object.fromEntries(
      [
        ...le('dados/lojas.js').matchAll(
          /t: 'buff', b: (\{[^}]+\}), min: (\d+), n: '([^']+)'.*?p: ([\d.]+), pl: ([\d.]+)/g,
        ),
      ].map(m => [m[3], { b: new Function('return ' + m[1])(), min: +m[2], p: +m[4], pl: +m[5] }]),
    ),
    caso = {};
  for (const m of le('jogo/casa/casa.js').matchAll(
    /n: '([^']+)',\s*l: (\d),\s*c: \{([^}]+)\},\s*b: (\{[^}]+\}),\s*m: (\d+)/g,
  )) {
    const g = /gold: (\d+) \+ CH\.lvl \* (\d+)/.exec(m[3]);
    caso[m[1]] = { b: new Function('return ' + m[4])(), min: +m[5], l: +m[2], p: +g[1], pl: +g[2] };
  }
  const conta = { trajes: 210, cos: 110, sem: 6, loja: 5, caso: 5 },
    achou = { trajes, cos, sem, loja, caso };
  for (const k in conta)
    if (Object.keys(achou[k]).length < conta[k])
      throw new Error('catálogo: poucos em ' + k + ': ' + Object.keys(achou[k]).length);
  for (const k of ['p', 'v', 'b', 'e'])
    if (Object.keys(estilo[k]).length < 8) throw new Error('catálogo: poucos em estilo.' + k);
  s += `export const TRAJE_CLS = ${JSON.stringify(trajes)}, COS_T = ${JSON.stringify(cos)}, ESTILO_P = ${JSON.stringify(estilo)}, SEMENTE_P = ${JSON.stringify(sem)}, EF_LOJA = ${JSON.stringify(loja)}, EF_CASA = ${JSON.stringify(caso)};
for (const id in QUESTS) COS_T['pes_' + id] = 'aura';
`;
}
fs.writeFileSync(new URL('../../server/regras.js', import.meta.url).pathname, s);
console.log(s.length);
