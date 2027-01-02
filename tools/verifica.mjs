/* Confere o projeto sem abrir o jogo: regras do servidor iguais às do jogo, ordem de carga e textos proibidos.
   uso: npm run verifica */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const le = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const erros = [];

/* 1. regras do servidor */
const antes = le('server/regras.js');
execFileSync('node', [path.join(RAIZ, 'tools/regras/gera.mjs')], { stdio: 'ignore' });
if (le('server/regras.js') !== antes)
  erros.push('server/regras.js estava velho. Já foi gerado de novo: confira e guarde.');

/* 2. ordem de carga: cada módulo começa importando o anterior da lista */
const ordem = Object.values(JSON.parse(le('tools/classico.json'))).filter(f => fs.existsSync(path.join(RAIZ, f)));
const ordemCerta = JSON.parse(le('tools/ordem.json'));
for (let i = 1; i < ordemCerta.length; i++) {
  const linha = le(ordemCerta[i])
    .split('\n')
    .find(l => l.startsWith('import '));
  const alvo = linha && path.posix.join(path.posix.dirname(ordemCerta[i]), (linha.match(/'([^']+)'/) || [])[1] || '');
  if (alvo !== ordemCerta[i - 1])
    erros.push(`${ordemCerta[i]}: a primeira linha deveria importar ${ordemCerta[i - 1]}`);
}
if (ordem.length < ordemCerta.length) erros.push('faltam módulos no mapa tools/classico.json');

/* 3. nada que não possa ir para o ar */
const wrangler = le('wrangler.jsonc');
if (!wrangler.includes('"database_id": "DEFINIDO_NA_PUBLICACAO"'))
  erros.push('wrangler.jsonc está com o ID do banco escrito.');
if (/TESTE/.test(wrangler)) erros.push('wrangler.jsonc está com uma variável de teste.');

/* 4. import esquecido: o servidor só descobre na hora em que alguém passa por ali (a invasão parou de contar os golpes assim, na v196) */
const lista = d =>
  fs
    .readdirSync(path.join(RAIZ, d), { withFileTypes: true })
    .flatMap(e => (e.isDirectory() ? lista(`${d}/${e.name}`) : /\.js$/.test(e.name) ? [`${d}/${e.name}`] : []));
const limpo = s =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '')
    .replace(/`(?:[^`\\]|\\.)*`/g, q => (q.match(/\$\{[^}]*\}/g) || []).map(x => x.slice(1)).join(';'))
    .replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, "''");
const doServidor = lista('server').filter(f => f !== 'server/regras.js'),
  nomes = new Set();
for (const f of [...doServidor, 'server/regras.js', ...lista('client/src/compartilhado')]) {
  const s = le(f);
  for (const m of s.matchAll(/^export (?:async )?(?:function\*?|const|let|class) ([\w$]+)/gm)) nomes.add(m[1]);
  for (const m of s.matchAll(/^export \{([^}]*)\}/gm))
    for (const n of m[1].split(','))
      if (n.trim())
        nomes.add(
          n
            .trim()
            .split(/\s+as\s+/)
            .pop(),
        );
}
for (const f of doServidor) {
  const s = limpo(le(f));
  for (const m of new Set([...s.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)(?=\s*[(.[])/g)].map(q => q[1]))) {
    if (!nomes.has(m)) continue;
    const n = m.replace(/\$/g, '\\$&'),
      tem = new RegExp(
        `import[^;]*[{,\\s]${n}[\\s,}][^;]*from|(?:const|let|var|function\\*?|class|async)\\s+${n}\\b|[,{(\\[]\\s*${n}\\s*(?:=(?!=)|[,})\\]])|^\\s*(?:async )?${n}\\s*\\(.*\\{\\s*$|\\b${n}\\s*=>`,
        'm',
      ).test(s);
    if (!tem) erros.push(`${f}: usa ${m} e não importa.`);
  }
}

if (erros.length) {
  console.error(erros.join('\n'));
  process.exit(1);
}
console.log(`Tudo certo: ${ordemCerta.length} módulos na ordem e regras do servidor em dia.`);
