/* Nome que os outros veem: sem símbolos invisíveis, nomes reservados ou ofensa. */
import { clip } from '../comum/texto.js';
import { limpa as limpaTx, ofensa } from './moderacao.js';

/* nome que os outros veem: nunca o login da conta, sem símbolos invisíveis e sem ofensa */
const RESERV =
  /^(o |a )?(adm|adms|admin|admins|administra\w*|gm|gms|game ?master|sistema|moderador\w*|mod|suporte|servidor|staff|equipe)\b/;

export const nomeOk = (n, uid, adm) => {
  n = clip(n, 24)
    .normalize('NFC')
    .replace(/[^\p{Script=Latin}\p{N}\p{M} '.\-_]/gu, '')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return n &&
    !ofensa(n) &&
    (adm ||
      !RESERV.test(
        limpaTx(n)
          .replace(/[^a-z0-9 ]+/g, ' ')
          .trim(),
      ))
    ? n
    : 'Herói ' + uid;
};
