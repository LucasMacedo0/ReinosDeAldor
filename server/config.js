/* Limites e números fixos do servidor. A versão vem do package.json. */
import pacote from '../package.json';

export const APPV = pacote.version.split('.')[0]; // a mesma versão do jogo: vem do package.json
export const ITER = 15000; // PBKDF2 (o plano grátis tem pouco tempo de CPU por pedido)
export const SESSION_DAYS = 30;
export const MAX_SAVE = 1_500_000; // 1,5 MB por conta
export const MAX_CHARS = 12; // personagens ativos por conta
export const MAX_WORLD = 900_000;
export const LOGIN_RE = /^[A-Za-z0-9_]{3,20}$/;
export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

export const BACKUP_MS = 30 * 60e3;
export const BACKUP_KEEP = 12;
export const CHAR_ID = /^[A-Za-z0-9_-]{1,40}$/;

const OFF_PCT = 0.4;
export const OFF_MAX = 12 * 3600e3;
export const CONTRATO_MS = 2 * 3600e3;
export const CONTRATO_CLS = [
  'guerreiro',
  'mago',
  'arqueira',
  'guardiao',
  'sacerdotisa',
  'necromante',
  'monge',
  'invocador',
];
export const CHEFES_HORA = ['dragao', 'balrog', 'lamia', 'gigante_gelo', 'serafim', 'minotauro_rei', 'rei'];
export const LOCAL_R = 14;
