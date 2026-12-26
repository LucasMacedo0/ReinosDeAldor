/* Senhas (PBKDF2 com sal), resumo SHA-256 e comparação em tempo constante. */
import { ITER } from '../config.js';
import { enc, hex } from '../comum/texto.js';

export async function sha(s) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
}

export async function pbkdf2(pass, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: ITER },
      k,
      256,
    ),
  );
}

export function safeEq(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
