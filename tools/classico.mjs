/* Devolve os módulos do jogo no formato antigo de scripts, numa pasta temporária.
   Serve para as ferramentas que juntam vários arquivos como texto (regras do servidor e simuladores).
   O mapa diz qual arquivo antigo virou qual módulo. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MAPA = JSON.parse(fs.readFileSync(path.join(RAIZ, 'tools/classico.json'), 'utf8'));

const semModulos = codigo =>
  codigo
    .replace(/^import [\s\S]*?;[^\n]*\n/gm, '')
    .replace(/^export \{[\s\S]*?\};\n?/gm, '')
    .replace(/^export function \$set_\w+\(v\) \{[\s\S]*?^\}\n?/gm, '')
    .trimEnd() + '\n';

/** Escreve os scripts em `destino` (ou numa pasta temporária) e devolve o caminho, com barra no fim. */
export function comoScripts(destino = fs.mkdtempSync(path.join(os.tmpdir(), 'aldor-js-'))) {
  for (const [antigo, novo] of Object.entries(MAPA)) {
    const saida = path.join(destino, antigo.replace('public/js/', ''));
    fs.mkdirSync(path.dirname(saida), { recursive: true });
    const codigo = fs.readFileSync(path.join(RAIZ, novo), 'utf8');
    fs.writeFileSync(saida, antigo.includes('invasao_motor') ? codigo : semModulos(codigo));
  }
  return destino + path.sep;
}
