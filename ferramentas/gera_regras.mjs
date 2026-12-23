// junta as regras do jogo num módulo para o servidor calcular a força de cada personagem
import fs from 'fs';
const B=process.argv[2]||new URL('../public/js/',import.meta.url).pathname, R=B, F=['data/classes.js','data/specskills.js','data/classes2.js','data/items.js','data/fish.js','data/story.js','data/pvpbal.js','data/monsters.js','core/items.js','core/stats.js','game/petgear.js'];
let s=''; for(const f of F) s+=`\n/* ${f} */\n`+fs.readFileSync(R+f,'utf8');
s=`/* GERADO por ferramentas/gera_regras.mjs — não edite. São as mesmas regras do jogo, para o servidor calcular a força de cada personagem. */
const localStorage={getItem:()=>null,setItem(){}},ADMF={},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=L=>L[0],A={},document={createElement:()=>({getContext:()=>null})};let CH=null,P=null;const PVP_EQ_LVL=100;
`+s+`
export function ficha(c, pvp) { CH = c; const b = c.buffs, h = c.house; c.buffs = []; c.house = null; const a = c._pvp, e = c._eqLvl; c._pvp = pvp || 0; c._eqLvl = 0; try { const S = calcStats(c); return { ...pvpFicha(S), S, pw: power(c), xp: S.B.xp, ouro: S.B.gold, mf: S.B.mf, golpe: danoRoda(S, { tag: c.spec }) } } finally { c.buffs = b; if (h) c.house = h; else delete c.house; if (a === undefined) delete c._pvp; else c._pvp = a; if (e === undefined) delete c._eqLvl; else c._eqLvl = e; CH = null } }
export { monStats, xpFor, killsNeeded, itemValue, itemStats, petFeedCost, petVenda, petCusto, refineCost, MONSTERS, CLASSES, SLOTS, SETS, GEMS, PETS, wheelPoints, FISH, STORY, COS_P, RARITIES, AFFIXES };
`; s=s.replace('/* data/classes','const COS_P='+JSON.stringify(Object.fromEntries([...fs.readFileSync(R+'game/cosmetics.js','utf8').matchAll(/id: '([a-z_0-9]+)', t: '[a-z]+', n: '[^']+', p: (\d+)/g)].map(m=>[m[1],+m[2]])))+';\n/* data/classes'); fs.writeFileSync(new URL('../src/regras.js',import.meta.url).pathname,s); console.log(s.length);
