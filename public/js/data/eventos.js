/* =====================================================================
   EVENTOS (v68) — números e horários usados pelo jogo e pelo servidor
   De hora em hora (hora de Brasília) começa um evento rápido, sempre na
   Praça da Fogueira, em Nevália. Às 12h, 19h e 21h vem um evento grande.
   Prêmio: fichas e Selos do Festival (loja só de visuais) e títulos.
   ===================================================================== */
const EV_CIDADE = 'nevalia', EV_PRACA = [121, 104];
const EV_TIPOS = {   // meta = pontos para o prêmio cheio · max/ritmo = teto aceito pelo servidor
  chuva: { n: 'Chuva de Meteoros', i: 'falling-star', dur: 240, meta: 55, max: 500, ritmo: 6, c: '#ffb35a', d: 'Meteoros caem na praça. Pegue os cristais que ficam no chão e fuja do impacto: ele tira pontos.', p: 'Cristal azul vale 1, dourado 3 e arco-íris 5.' },
  ladrao: { n: 'Caça ao Ladrão', i: 'goblin', dur: 240, meta: 14, max: 200, ritmo: 3, c: '#ff8a8a', d: 'Três ladrões correm pela vila com o saco cheio. Encoste neles para recuperar o que levaram.', p: 'Ladrão comum vale 1. O ladrão dourado é mais rápido e vale 3.' },
  quiz: { n: 'Quiz do Bardo', i: 'scroll-unfurled', dur: 246, meta: 130, max: 240, ritmo: 20, c: '#c8a8ff', d: 'O bardo faz 12 perguntas para todo mundo ao mesmo tempo.', p: 'Acertar vale 10 pontos, mais até 10 pela rapidez.' },
  corrida: { n: 'Corrida pela Cidade', i: 'sprint', dur: 240, meta: 170, max: 420, ritmo: 60, c: '#8affc0', d: 'Passe pelas 14 bandeiras na ordem. Uma seta mostra sempre a próxima.', p: 'Cada bandeira vale 10. Quem termina ganha 1 ponto por segundo que sobrou.' },
  pesca: { n: 'Pesca Maluca', i: 'fishing-pole', dur: 240, meta: 60, max: 500, ritmo: 6, c: '#7fd3ff', d: 'Os peixes enlouqueceram! Pesque no Lago Congelado, ao lado da praça. Eles mordem na hora.', p: 'Quanto mais raro o peixe maluco, mais pontos.' }
};
const EV_ORDEM = ['chuva', 'ladrao', 'quiz', 'corrida', 'pesca'], EV_GRANDES = { 12: 'invasao', 19: 'chefe', 21: 'invasao' };
const EV_GN = { invasao: ['Invasão da cidade', 'Monstros atacam a Vila Aurora em ondas. Defendam a Praça dos Fundadores juntos.', 'crossed-swords', '#ff6a6a'], chefe: ['Chefe da cidade', 'Um chefe gigante aparece em Nevália. A vida dele é uma só para o servidor inteiro.', 'skull-crossed-bones', '#ff9be0'] };
/* evento da hora t (ms). k = tipo; g = 1 quando é grande */
function evHora(t) { const H = Math.floor((t - 3 * 36e5) / 36e5), h = ((H % 24) + 24) % 24, ini = H * 36e5 + 3 * 36e5; if (EV_GRANDES[h]) return { id: 'g' + H, k: EV_GRANDES[h], g: 1, h, ini, fim: ini + 9 * 60e3 }; const k = EV_ORDEM[((H % 5) + 5) % 5]; return { id: 'e' + H, k, g: 0, h, ini, fim: ini + EV_TIPOS[k].dur * 1000 } }
/* prêmio: depende dos pontos e, com 3 pessoas ou mais, também da colocação */
function evPremio(k, p, pos, n) { const q = Math.min(1, p / EV_TIPOS[k].meta), b = n >= 3 && pos <= 3 ? [6, 4, 2][pos - 1] : 0; return p > 0 ? { s: 3 + Math.floor(q * 9) + b, f: 40 + Math.floor(q * 110) + b * 10 } : { s: 0, f: 0 } }
const EV_GRANDE_P = { s: 15, f: 0 };   // selos de quem ajuda na invasão ou no chefe
const EV_LOJA = [
  { id: 'r_confete', k: 'cos', n: 'Rastro de Confete', p: 40, d: 'Papel picado a cada passo.' },
  { id: 'aura_festa', k: 'cos', n: 'Aura do Festival', p: 150, d: 'Luzes de todas as cores em volta do herói.' },
  { id: 'traje', k: 'of', n: 'Traje do Festival', p: 280, d: 'Um desenho para cada classe. Você recebe o da sua.' },
  { id: 'asa_festa', k: 'cos', n: 'Asas Arco-Íris', p: 500, d: 'Mudam de cor sem parar.' }
];
const EV_TRAJE = { guerreiro: 'fes_gue', guardiao: 'fes_gua', arqueira: 'fes_arq', mago: 'fes_mag', sacerdotisa: 'fes_sac', necromante: 'fes_nec', monge: 'fes_mon', invocador: 'fes_inv' };
/* títulos: [nome, cor, campo ('n' = eventos jogados, ou o tipo = vitórias), quantos] */
const EV_TITS = [['Festeiro', '#ffd45a', 'n', 10], ['Alma da Festa', '#ff9ad8', 'n', 50], ['Lenda das Festas', '#ffef9a', 'n', 200], ['Apanhador de Estrelas', '#ffb35a', 'chuva', 3], ['Terror dos Ladrões', '#ff8a8a', 'ladrao', 3], ['Sabe-Tudo', '#c8a8ff', 'quiz', 3], ['Pé de Vento', '#8affc0', 'corrida', 3], ['Rei da Pescaria', '#7fd3ff', 'pesca', 3]];
const evTem = (fe, q) => (q[2] === 'n' ? fe.n : (fe.w || {})[q[2]] || 0) >= q[3];
const TIT_EXTRA = EV_TITS.map(q => ({ n: q[0], c: q[1], g: 'Eventos', d: q[2] === 'n' ? `Participe de ${q[3]} eventos` : `Fique em 1º em ${EV_TIPOS[q[2]].n} ${q[3]} vezes` }));
/* fe = o que o servidor já deu a este personagem: { s: selos, n: eventos, w: { tipo: vitórias } } */
function eventosConfere(c, fe) {
  fe = fe || { s: 0, n: 0, w: {} }; const T = c.fest && typeof c.fest === 'object' ? c.fest : null, L = {}; let g = +fe.s || 0; for (const q of EV_LOJA) if (T && T.loja && T.loja[q.id] && g >= q.p) { L[q.id] = 1; g -= q.p } if (T || fe.n) c.fest = { s: +fe.s || 0, n: +fe.n || 0, w: fe.w || {}, loja: L };
  if (c.cosm) { const fora = id => EV_LOJA.some(q => q.k === 'cos' && q.id === id) && !L[id]; if (Array.isArray(c.cosm.owned)) c.cosm.owned = c.cosm.owned.filter(k => !fora(k)); for (const k in c.cosm.on || {}) if (fora(c.cosm.on[k])) c.cosm.on[k] = null }
  if (c.ward && Array.isArray(c.ward.o)) c.ward.o = c.ward.o.filter(k => !/^fes_/.test(k) || L.traje); if (c.look && /^fes_/.test(c.look.of || '') && !L.traje) c.look.of = null;
  const mt = n => { const q = EV_TITS.find(z => z[0] === n); return q && !evTem(fe, q) }; if (Array.isArray(c.tits)) c.tits = c.tits.filter(n => !mt(n)); if (c.look && mt(c.look.tt)) c.look.tt = '';
}
