/* VISUAIS DE PET (v130): o pet continua o mesmo, só muda o desenho. Cada um é de uma loja.
   Este arquivo vale para o jogo e para o servidor: quem confere se o visual é seu é sempre o servidor. */
export const PET_SKINS = {
  papagaio: { n: 'Papagaio do Além', loja: 'temporada', item: 'pet_papagaio' },
  caranguejo: { n: 'Caranguejo Pirata', loja: 'temporada', item: 'pet_caranguejo' },
  aguaviva: { n: 'Água-viva Lanterna', loja: 'temporada', item: 'pet_aguaviva' },
  tubarao: { n: 'Tubarão Fantasma', loja: 'temporada', item: 'pet_tubarao' },
  livro: { n: 'Livro Vivo', loja: 'torre', item: 'sk_livro' },
  polvo: { n: 'Polvo Astral', loja: 'torre', item: 'sk_polvo' },
  sapo: { n: 'Sapo Dourado', loja: 'fichas', p: 3000, d: 'Um sapo de coroa que pula atrás de você.' },
  dado: { n: 'Dado Travesso', loja: 'fichas', p: 2000, d: 'Direto da mesa da taverna, com asas.' },
  abobora: { n: 'Abóbora Travessa', loja: 'eventos', item: 'sk_abobora' },
  neve: { n: 'Boneco de Neve', loja: 'eventos', item: 'sk_neve' },
  balao: { n: 'Balão Viajante', loja: 'eventos', item: 'sk_balao' },
  cogumelo: { n: 'Cogumelo Lanterneiro', loja: 'eventos', item: 'sk_cogumelo' },
};
export const skinDe = k => (Object.prototype.hasOwnProperty.call(PET_SKINS, k) ? PET_SKINS[k] : null);
/* o que já foi comprado em cada lugar: tp = loja da temporada, ps = fichas, torre e fest = lojas da Torre e dos Eventos */
export function skinDona(k, { tp = [], ps = [], torre = {}, fest = {} }) {
  const q = skinDe(k);
  if (!q) return false;
  if (q.loja === 'temporada') return tp.includes(q.item);
  if (q.loja === 'fichas') return ps.includes(k);
  return !!(q.loja === 'torre' ? torre : fest)[q.item];
}
