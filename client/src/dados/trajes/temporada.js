import './torre.js'; // ordem de carga
import { ARMAS_V, TRAJE, TRAJES } from './base.js';
import { PACOTE } from './classicos.js';
/* Trajes e arma da temporada Maré Negra — gerado por tools/arte/r3d/mare.py */
[
  ["mare_gue", "Capitão da Maré Negra", "guerreiro", 0],
  ["mare_gua", "Couraça do Naufrágio", "guardiao", 1],
  ["mare_arq", "Corsária das Sombras", "arqueira", 0],
  ["mare_mag", "Oráculo Afogado", "mago", 0],
  ["mare_sac", "Dama do Farol", "sacerdotisa", 0],
  ["mare_nec", "Barqueiro dos Afogados", "necromante", 1],
  ["mare_mon", "Lobo do Mar", "monge", 0],
  ["mare_inv", "Senhor das Profundezas", "invocador", 0],
].forEach(([id, n, cls, semCab]) => {
  const t = { id, n, cls, p: null, lend: 1, semCab, c: '#2a7a74', br: '#6dffc0', tipo: 'temporada' };
  TRAJES.push(t);
  TRAJE[id] = t;
});
Object.assign(PACOTE, {
  "trajes/mare_gue": ["p128_mare", 0, 69454],
  "trajes/mare_gua": ["p128_mare", 69454, 65668],
  "trajes/mare_arq": ["p128_mare", 135122, 67716],
  "trajes/mare_mag": ["p128_mare", 202838, 61280],
  "trajes/mare_sac": ["p128_mare", 264118, 59146],
  "trajes/mare_nec": ["p128_mare", 323264, 66784],
  "trajes/mare_mon": ["p128_mare", 390048, 57490],
  "trajes/mare_inv": ["p128_mare", 447538, 59712],
});
ARMAS_V.push({ id: 'mare', n: 'Arma da Maré Negra', raide: 1, temporada: 1, br: '#6dffc0' });
