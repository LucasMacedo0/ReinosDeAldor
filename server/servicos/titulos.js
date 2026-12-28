/* Títulos que existem no jogo. Um lugar só: o salvamento (conferencia/miudos.js) e o que os outros veem (duraveis/world/ficha.js) */
import { TP_TITULOS } from '../../client/src/compartilhado/temporada-regras.js';
import { CO_PREMIOS } from '../../client/src/compartilhado/comitiva-motor.js';
import { TIT_LIVRO } from '../../client/src/compartilhado/titulos-livro.js';
import { EV_TITS, TIT_Q, TORRE_MARCOS, TORRE_MARCOS2 } from '../regras.js';

export const TITULOS = new Set([
  ...TORRE_MARCOS.map(q => q[1]),
  ...TORRE_MARCOS2.map(q => q[1]),
  ...EV_TITS.map(q => q[0]),
  ...Object.keys(TIT_Q),
  ...TP_TITULOS,
  ...CO_PREMIOS.filter(q => q.t === 'titulo').map(q => q.id),
  ...Object.values(TIT_LIVRO),
  'Quebra-Colosso',
  'Domador do Vazio',
]);
/* título do Livro de monstros → a dungeon dele */
export const LIVRO_DG = Object.fromEntries(Object.entries(TIT_LIVRO).map(([d, t]) => [t, d]));
