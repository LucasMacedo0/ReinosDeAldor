import './torre.js'; // ordem de carga
import { TRAJE, TRAJES } from './base.js';
import { PACOTE } from './classicos.js';
/* Trajes do Festival — gerado por ferramentas_arte/r3d/festa68.py */
[
  ['fes_gue', 'Campeão do Festival', 'guerreiro', 0],
  ['fes_gua', 'Porteiro do Festival', 'guardiao', 1],
  ['fes_arq', 'Dançarina das Flechas', 'arqueira', 0],
  ['fes_mag', 'Mago dos Fogos', 'mago', 0],
  ['fes_sac', 'Madrinha da Festa', 'sacerdotisa', 0],
  ['fes_nec', 'Mestre de Cerimônias', 'necromante', 1],
  ['fes_mon', 'Acrobata do Festival', 'monge', 0],
  ['fes_inv', 'Domador da Festa', 'invocador', 0],
].forEach(([id, n, cls, semCab]) => {
  const t = { id, n, cls, p: null, lend: 1, semCab, c: '#d03a5e', br: '#ffef9a', tipo: 'festa' };
  TRAJES.push(t);
  TRAJE[id] = t;
});
Object.assign(PACOTE, {
  'trajes/fes_gue': ['p68_festa', 0, 66374],
  'trajes/fes_gua': ['p68_festa', 66374, 67424],
  'trajes/fes_arq': ['p68_festa', 133798, 59248],
  'trajes/fes_mag': ['p68_festa', 193046, 60294],
  'trajes/fes_sac': ['p68_festa', 253340, 51806],
  'trajes/fes_nec': ['p68_festa', 305146, 58972],
  'trajes/fes_mon': ['p68_festa', 364118, 59026],
  'trajes/fes_inv': ['p68_festa', 423144, 55992],
});
