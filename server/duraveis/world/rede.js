/* Rede: pacotes de movimento e números de uso, para o ADM.
   Antes cada passo de cada jogador virava uma mensagem para cada vizinho, na hora. Agora os passos de um mapa
   são juntados e saem num pacote só, 5 vezes por segundo. Se o mesmo jogador deu dois passos nesse intervalo,
   vai só o último lugar: quem recebe anda até lá. */
export const LOTE_MS = 200;

/* métodos do World */
export const Rede = {
  /* contas do minuto atual e do minuto passado */
  conta(k, n = 1) {
    const t = Date.now(),
      M = this.met || (this.met = { t, a: {}, p: {} });
    if (t - M.t >= 60e3) {
      M.p = t - M.t < 120e3 ? M.a : {};
      M.a = {};
      M.t = t;
    }
    M.a[k] = (M.a[k] || 0) + n;
  },
  loteMv(a) {
    const F = this.fila || (this.fila = new Map());
    let M = F.get(a.map);
    if (!M) F.set(a.map, (M = new Map()));
    M.set(a.uid, a.o ? [a.uid, a.x, a.y, a.dir, a.o[0], a.o[1]] : [a.uid, a.x, a.y, a.dir]);
    this.conta('passos');
    if (!this.filaT) this.filaT = setTimeout(() => this.loteVai(), LOTE_MS);
  },
  loteVai() {
    this.filaT = 0;
    const F = this.fila;
    this.fila = new Map();
    if (!F || !F.size) return;
    const L = this.all(),
      onde = new Map(L.map(([, b]) => [b.uid, b.fan ? '' : b.map]));
    for (const [ws, b] of L) {
      const M = b.map && F.get(b.map);
      if (!M) continue;
      const P = [];
      for (const v of M.values()) if (v[0] !== b.uid && onde.get(v[0]) === b.map) P.push(v);
      if (P.length) {
        this.send(ws, { t: 'mvs', L: P });
        this.conta('poupadas', P.length - 1);
      }
    }
    this.conta('pacotes');
  },
  /* para o painel do ADM */
  netPub() {
    this.conta('x', 0);
    const M = this.met;
    return { agora: M.a, antes: M.p, online: this.all().filter(([, a]) => a.name).length, lote: LOTE_MS };
  },
};
