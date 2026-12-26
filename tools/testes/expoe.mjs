/* Só para os testes: `vite build --mode teste` deixa cada nome do topo dos módulos visível em globalThis,
   para o Playwright poder ler e mudar o estado do jogo. Nunca entra na versão publicada. */
import { parse } from 'acorn';

const nomesDe = no => {
  if (no.type === 'FunctionDeclaration' || no.type === 'ClassDeclaration') return [[no.id.name, true]];
  if (no.type !== 'VariableDeclaration') return [];
  const nomes = [];
  const junta = p => {
    if (!p) return;
    if (p.type === 'Identifier') nomes.push([p.name, no.kind !== 'const']);
    else if (p.type === 'ObjectPattern') p.properties.forEach(q => junta(q.value || q.argument));
    else if (p.type === 'ArrayPattern') p.elements.forEach(junta);
    else if (p.type === 'AssignmentPattern') junta(p.left);
    else if (p.type === 'RestElement') junta(p.argument);
  };
  no.declarations.forEach(d => junta(d.id));
  return nomes;
};

export const expoeParaTeste = () => ({
  name: 'expoe-para-teste',
  apply: (_, { mode }) => mode === 'teste',
  transform(codigo, id) {
    if (!/client\/src\/.*\.js$/.test(id)) return null;
    const nomes = parse(codigo, { ecmaVersion: 'latest', sourceType: 'module' }).body.flatMap(no =>
      nomesDe(no.type === 'ExportNamedDeclaration' && no.declaration ? no.declaration : no),
    );
    const linhas = nomes
      .filter(([n]) => !n.startsWith('$set_') && !n.endsWith('$2'))
      .map(([n, muda]) => `[${JSON.stringify(n)}, () => ${n}${muda ? `, v => { ${n} = v }` : ''}]`);
    return {
      code: `${codigo}\nfor (const [n, get, set] of [${linhas.join(',')}]) try { Object.defineProperty(globalThis, n, { get, set, configurable: true }) } catch (e) {}\n`,
      map: null,
    };
  },
});
