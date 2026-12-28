/* Limites de uso: tentativas, pedidos por minuto, salvamentos e avisos. As memórias moram só aqui. */
import { criaFreio } from '../comum/freio.js';

export async function tooMany(env, ip) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM attempts WHERE ip = ? AND ts > ?')
    .bind(ip, Date.now() - 15 * 60e3)
    .first();
  return (r && r.n) >= 15;
}

export async function failed(env, ip) {
  await env.DB.batch([
    env.DB.prepare('INSERT INTO attempts (ip, ts) VALUES (?, ?)').bind(ip, Date.now()),
    env.DB.prepare('DELETE FROM attempts WHERE ts < ?').bind(Date.now() - 864e5),
  ]);
}

const PEDE = new Map();
export const SALVA = new Map();
export const CAS_T = new Map();
export const CMP_T = new Map();

/* mais de 240 pedidos por minuto no mesmo endereço? */
export function pedidosDemais(ip) {
  const k = PEDE.get(ip) || { t: 0, n: 0 },
    n0 = Date.now();
  if (n0 - k.t > 60e3) {
    k.t = n0;
    k.n = 0;
  }
  if (++k.n > 240) return true;
  PEDE.delete(ip);
  PEDE.set(ip, k);
  if (PEDE.size > 3000) PEDE.delete(PEDE.keys().next().value);

  return false;
}

/* freio de convites e avisos do tempo real */
export const freio = criaFreio(2000);
