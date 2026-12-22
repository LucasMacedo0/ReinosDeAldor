// Coloca o ID do banco D1 no wrangler.jsonc só na hora de publicar.
// O ID fica guardado na Cloudflare (variável de build D1_DATABASE_ID), não no repositório.
import { readFileSync, writeFileSync } from 'node:fs';
const id = (process.env.D1_DATABASE_ID || '').trim();
if (!/^[0-9a-f-]{36}$/i.test(id)) { console.error('Falta a variável de build D1_DATABASE_ID (ID do banco D1).'); process.exit(1) }
const f = 'wrangler.jsonc', s = readFileSync(f, 'utf8');
writeFileSync(f, s.replace('"database_id": "DEFINIDO_NA_PUBLICACAO"', `"database_id": "${id}"`));
console.log('ID do banco D1 configurado para a publicação.');
