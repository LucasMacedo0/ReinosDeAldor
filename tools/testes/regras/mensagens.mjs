/* nomes das mensagens das partidas: ninguém mais pode usar o mesmo nome. O evento do salão usava "sv", o mesmo dos monstros das
   quests, e os monstros iam parar na janela do evento em vez de aparecer na sala. node tools/testes/regras/mensagens.mjs */
import fs from 'node:fs';
import path from 'node:path';
const RAIZ = new URL('../../../', import.meta.url).pathname,
  le = d =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap(f => {
      const p = path.join(d, f.name);
      return f.isDirectory() ? le(p) : f.name.endsWith('.js') ? [[p, fs.readFileSync(p, 'utf8')]] : [];
    }),
  tipos = L => new Set(L.flatMap(([, s]) => [...s.matchAll(/\{\s*t: '(\w+)'/g)].map(m => m[1])));
const partidas = tipos(le(RAIZ + 'server/duraveis/partidas')),
  mundo = tipos(le(RAIZ + 'server/duraveis/world')),
  comuns = new Set(['note', 'act', 'pos', 'say', 'mv']),
  online = fs.readFileSync(RAIZ + 'client/src/rede/online.js', 'utf8'),
  recebe = online.slice(online.indexOf('function olRecv'));
let ruim = 0;
const falha = t => (ruim++, console.log('FALHA', t));
for (const t of partidas) {
  if (comuns.has(t)) continue;
  if (mundo.has(t)) falha(`"${t}" é usado pelas partidas e pelo mundo`);
  if (recebe.includes(`case '${t}':`)) falha(`"${t}" das partidas é pego antes em online.js`);
}
/* a posição de quem está em uma partida precisa passar pela conferência do nome do mapa */
const pres = fs.readFileSync(RAIZ + 'server/duraveis/world/presenca.js', 'utf8');
if (!/novo === a\.inst/.test(pres)) falha('a posição dentro da partida é recusada');
console.log(ruim ? `${ruim} falharam` : `Mensagens: ${partidas.size} nomes das partidas sem repetição`);
process.exit(ruim ? 1 : 0);
