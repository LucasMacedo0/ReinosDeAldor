import './lendarios.js'; // ordem de carga
import { ARMAS_V, TRAJE, TRAJES } from './base.js';
import { PACOTE } from './classicos.js';
/* Trajes da Torre Infinita — gerado por ferramentas_arte/r3d/torre67.py */
[
  ['tor_gue', 'Conquistador do Infinito', 'guerreiro', 0],
  ['tor_gua', 'Muralha do Infinito', 'guardiao', 1],
  ['tor_arq', 'Flecha do Infinito', 'arqueira', 0],
  ['tor_mag', 'Astrônomo do Infinito', 'mago', 0],
  ['tor_sac', 'Voz do Infinito', 'sacerdotisa', 0],
  ['tor_nec', 'Coveiro do Infinito', 'necromante', 1],
  ['tor_mon', 'Punho do Infinito', 'monge', 0],
  ['tor_inv', 'Chamado do Infinito', 'invocador', 0],
].forEach(([id, n, cls, semCab]) => {
  const t = { id, n, cls, p: null, lend: 1, semCab, c: '#3a4272', br: '#6af0ff', tipo: 'torre' };
  TRAJES.push(t);
  TRAJE[id] = t;
});
Object.assign(PACOTE, {
  'trajes/tor_gue': ['p67_torre', 0, 101176],
  'trajes/tor_gua': ['p67_torre', 101176, 90740],
  'trajes/tor_arq': ['p67_torre', 191916, 102904],
  'trajes/tor_mag': ['p67_torre', 294820, 83228],
  'trajes/tor_sac': ['p67_torre', 378048, 94370],
  'trajes/tor_nec': ['p67_torre', 472418, 102446],
  'trajes/tor_mon': ['p67_torre', 574864, 94186],
  'trajes/tor_inv': ['p67_torre', 669050, 83728],
});
ARMAS_V.push({ id: 'infinito', n: 'Arma do Infinito', raide: 1, torre: 1, br: '#6af0ff' });
