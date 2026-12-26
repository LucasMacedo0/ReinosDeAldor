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

if (erros.length) {
  console.error(erros.join('\n'));
  process.exit(1);
}
console.log(`Tudo certo: ${ordemCerta.length} módulos na ordem e regras do servidor em dia.`);
