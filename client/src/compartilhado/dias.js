/* DIA E SEMANA do jogo, no horário de Brasília. O jogo e o servidor usam a mesma conta, e o fuso do aparelho não entra nela: antes
   bastava trocar o fuso do computador para o dia virar de novo. */
const br = t => new Date(t - 3 * 36e5),
  dois = n => String(n).padStart(2, '0');
/* '2026-12-28' */
export const diaTxt = t => {
  const d = br(t);
  return `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}-${dois(d.getUTCDate())}`;
};
/* a semana das missões. Até o fim de 2026 fica a conta antiga (ninguém perde o que já fez); depois ela vira sempre no domingo, e a
   virada do ano não corta mais uma semana no meio */
const NOVA = Date.UTC(2027, 0, 1, 3);
export const semTxt = t => {
  if (t >= NOVA) return 'S' + Math.floor((Math.floor((t - 3 * 36e5) / 864e5) + 4) / 7);
  const d = br(t),
    j = Date.UTC(d.getUTCFullYear(), 0, 1);
  return d.getUTCFullYear() + '-S' + Math.ceil(((d - j) / 864e5 + new Date(j).getUTCDay() + 1) / 7);
};
/* quanto falta para a meia-noite de Brasília (ms) */
export const faltaDia = t => 864e5 - ((((t - 3 * 36e5) % 864e5) + 864e5) % 864e5);
