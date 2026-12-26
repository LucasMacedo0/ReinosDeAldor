/* Só para o ADM: achar um jogador e acompanhar a dungeon dele. */

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
export const mensagensVigiaAdm = {
  /* só o ADM: onde está um jogador, e entrar na dungeon dele */
  adir({ ws, a, m }) {
    if (!a.adm) return;
    const o = this.all().find(([, b]) => b.uid === +m.id && b.name);
    if (!o) {
      this.send(ws, { t: 'adir', id: +m.id, no: 1 });
      return;
    }
    const b = o[1];
    this.send(ws, { t: 'adir', id: b.uid, name: b.name, map: b.map, x: b.x, y: b.y, rn: b.rn || null });
  },
  advg({ a, m, save }) {
    if (!a.adm) return;
    const id = +m.id || 0,
      solta = u => {
        const o = this.all().find(([, b]) => b.uid === u);
        if (o && !this.all().some(([, b]) => b.uid !== a.uid && b.adm && b.vg === u))
          this.send(o[0], { t: 'vig', on: 0 });
      };
    if (a.vg && a.vg !== id) solta(a.vg);
    if (id) {
      a.vg = id;
      const o = this.all().find(([, b]) => b.uid === id);
      if (o) this.send(o[0], { t: 'vig', on: 1 });
    } else delete a.vg;
    save();
  },
};
