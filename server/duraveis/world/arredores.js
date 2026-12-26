/* Monstros dos arredores: o servidor só repassa. Quem está perto recebe de quem manda nos monstros daquele lugar. */
const LONGE = 70,
  TIPOS = new Set(['ms', 'hit', 'kill', 'fim', 'limpo']);

export const mensagensArredores = {
  ar({ ws, a, m }) {
    if (!a.map || a.fan || a.map[0] !== 'c' || !m.d || !TIPOS.has(m.d.k)) return;
    const s = JSON.stringify({ t: 'ar', from: a.uid, d: m.d });
    for (const [w, b] of this.all())
      if (w !== ws && b.map === a.map && Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= LONGE)
        try {
          w.send(s);
        } catch (e) {}
  },
};
