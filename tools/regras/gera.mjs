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
export { pvpConta, pvpLimite, pvpPar, miticoCusto, evoDegrau, evoCusto, OURO_DG, DG_XP, POUCO, evRende, DG_NV, DG_DROP, dgSorteia, dgPorNivel, dgDif, dgNova, dgConverte, xpPenalty, monStats, xpFor, killsNeeded, itemValue, itemStats, petFeedCost, petVenda, petCusto, refineCost, MONSTERS, CLASSES, SLOTS, SETS, GEMS, PETS, RODS, BAITS, wheelPoints, wheelFor, RING_REQ, SPEC_SKILLS, PET_EVOLVE, FISH, STORY, COS_P, RARITIES, AFFIXES, CHEFES, RAIDES, QUESTS, NIVEIS_RAIDE, REF_NV, refNv, pesoGolpe, RD_MIT, ARENA_B, chefeMapa, SALAS_Q, PORTAO, questMescla, Q_DIAS, Q_MITICA, PET_LADO, GEM_VALUES, torreConfere, eventosConfere, TORRE_MARCOS, EV_TITS, evHora, evPremio, EV_TIPOS, EV_ORDEM, EV_GRANDE_P, EV_CIDADE, EV_USO, evGasto };
export const COS_Q = {}, ARMA_Q = {}, TIT_Q = {}, PET_Q = {}; for (const id in QUESTS) { const p = QUESTS[id].premio; for (const c of [p.cos, ...(p.coss || [])]) if (c) COS_Q[c] = id; if (p.arma) ARMA_Q[p.arma] = id; if (p.tit) TIT_Q[p.tit] = id; if (p.pet) PET_Q[p.pet] = id; COS_Q['pes_' + id] = 'p' + id }
`;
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
fs.writeFileSync(new URL('../../server/regras.js', import.meta.url).pathname, s);
console.log(s.length);
