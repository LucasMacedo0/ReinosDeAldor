/* Monstros dos arredores: o servidor só repassa. Quem está perto recebe de quem manda nos monstros daquele lugar. */
import { freio } from '../../servicos/limites.js';

const LONGE = 70,
  TIPOS = new Set(['ms', 'hit', 'kill', 'fim', 'limpo']);

export const mensagensArredores = {
  ar({ ws, a, m }) {
    if (!a.name || !a.map || a.fan || a.map[0] !== 'c' || !m.d || !TIPOS.has(m.d.k)) return;
    const s = JSON.stringify({ t: 'ar', from: a.uid, d: m.d });
    if (s.length > 4000) return;
    /* golpes nos monstros de quem manda no lugar: 20 por segundo é mais do que qualquer classe bate */
    if (m.d.k === 'hit' && freio('ah' + a.uid, 40, 2000)) return;
    /* os avisos de fim (monstro caiu, lugar limpo) não vêm em enxurrada */
    if (m.d.k !== 'ms' && m.d.k !== 'hit' && freio('ar' + a.uid, 30, 5000)) return;
    for (const [w, b] of this.all())
      if (w !== ws && b.map === a.map && Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= LONGE)
        try {
          w.send(s);
        } catch (e) {}
  },
};
