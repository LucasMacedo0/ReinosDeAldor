/* Um lugar por vez (v155). Cada conta fica em uma coisa só: um evento, uma dungeon, uma sala ou uma luta.
   Quem decide é o servidor:
   · em dungeon não se entra em evento nem se é puxado pela fila;
   · em evento não se entra em outro; quem abre uma dungeon no meio sai do evento, sem prêmio;
   · entrar numa coisa tira a pessoa das outras filas;
   · o horário de cada partida fica em chars.srv.ej e a conferência do salvamento não aceita ganho de dungeon dentro dele. */
const EVENTOS = ['sv', 'co', 'tr', 'lb', 'mu'];

/* métodos do World */
export const UmPorVez = {
  /* está em alguma partida: evento, raide, 5×5, quest ou PvP */
  ocupado(a) {
    return !!(a.match || a.inst || this.emEvento(a.uid));
  },
  emEvento(uid) {
    return EVENTOS.some(k => this[k + 'De'](uid));
  },
  /* o jogo diz onde a pessoa está a cada passo: [dungeon, andar]. Casa, castelo e lutas não contam */
  emDungeon(a) {
    const onde = Array.isArray(a.rn) ? String(a.rn[0]) : '';
    return !!onde && !/^(arena|casa|dentro:)/.test(onde);
  },
  /* por que esta pessoa não pode entrar num evento agora ('' = pode) */
  porqueNao(a) {
    if (this.emEvento(a.uid)) return 'Você já está em um evento. Termine ou saia dele antes.';
    if (a.match || a.inst) return 'Termine a outra partida antes.';
    if (this.emDungeon(a)) return 'Você está em uma dungeon. Saia dela para entrar no evento.';
    return '';
  },
  podeEvento(a) {
    return !this.porqueNao(a);
  },
  /* sai de todas as filas, salas e convites, menos de "fica" */
  largaFilas(ws, a, fica) {
    const tr = a.tr && fica !== 'tr';
    if (fica !== 'sv') delete a.sv;
    if (tr) delete a.tr;
    a.q = 0;
    const c = ws.deserializeAttachment();
    if (c) {
      if (fica !== 'sv') delete c.sv;
      if (tr) delete c.tr;
      c.q = 0;
      ws.serializeAttachment(c);
    }
    if (this.px.roomOf(a.uid)) {
      this.px.leaveRoom(a.uid);
      this.px.push();
    }
    for (const k of ['lb', 'mu']) if (fica !== k) this[k + 'Recusa'](a.uid);
    if (tr) this.trMuda().catch(e => this.falha('traidor fila', e));
  },
  /* a partida deu erro e foi encerrada: a tela de quem estava nela não pode ficar parada para sempre */
  quebrou(S) {
    for (const [w, a] of this.all()) if (S.jogam.has(a.uid)) this.send(w, { t: 'foraev', k: 'erro' });
  },
  /* abriu uma dungeon: sai das filas e, se estava num evento, perde o lugar */
  entrouDungeon(ws, a) {
    this.largaFilas(ws, a, '');
    for (const k of this.saiDosEventos(a.uid)) this.send(ws, { t: 'foraev', k });
  },
  saiDosEventos(uid) {
    const saiu = [];
    for (const k of EVENTOS) {
      const S = this[k + 'De'](uid);
      if (!S) continue;
      this[k + 'Sai'](S, uid);
      saiu.push(k);
    }
    return saiu;
  },
  /* anota o começo da partida. O fim entra quando a pessoa sai ou a partida acaba */
  ejComeca(L) {
    const t = Date.now();
    this.ej = this.ej || new Map();
    for (const [uid, cid] of L) {
      if (!cid) continue;
      this.ej.set(uid, { cid, t });
      this.ejGrava(uid, cid, t, t + 25 * 60e3);
    }
    if (!this.ejT) this.ejT = setInterval(() => this.ejOlha(), 2000);
  },
  ejOlha() {
    const t = Date.now();
    for (const [uid, q] of this.ej)
      if (!this.emEvento(uid)) {
        this.ej.delete(uid);
        this.ejGrava(uid, q.cid, q.t, t);
      }
    if (!this.ej.size) {
      clearInterval(this.ejT);
      this.ejT = null;
    }
  },
  /* chegou de novo no jogo e não está em evento nenhum: a partida acabou junto com o servidor (atualização no meio dela).
     Sem isto, o tempo de dungeon dos 25 minutos seguintes não contava */
  ejSolta(uid) {
    if (this.emEvento(uid)) return;
    const t = Date.now();
    this.env.DB.prepare(
      "UPDATE chars SET srv = json_set(srv, '$.ej[1]', ?1) WHERE user_id = ?2 AND json_extract(srv, '$.ej[1]') > ?1",
    )
      .bind(t, uid)
      .run()
      .catch(e => this.falha('evento: horário', e));
  },
  /* evento da praça, chefe da cidade e invasão também contam: quem está pontuando ali não está numa dungeon ao mesmo tempo.
     Grava no máximo a cada 30 s e vale até 35 s depois do último ponto */
  ejMarca(a, t) {
    const M = (this.ejm = this.ejm || new Map()),
      q = M.get(a.uid);
    if (!a.cid || this.ej?.has(a.uid) || (q && q.cid === a.cid && t - q.t < 30e3)) return;
    const ini = q && q.cid === a.cid && t - q.t < 60e3 ? q.ini : t;
    M.set(a.uid, { cid: a.cid, ini, t });
    if (M.size > 600) M.delete(M.keys().next().value);
    this.ejGrava(a.uid, a.cid, ini, t + 35e3);
  },
  /* [começo, fim, tempo das partidas anteriores que nenhum salvamento contou ainda]. Só com o último horário, bastava jogar várias
     partidas sem salvar para o tempo das primeiras valer também como dungeon */
  ejGrava(uid, cid, t0, t1) {
    const E = i => `COALESCE(json_extract(srv, '$.ej[${i}]'), 0)`,
      B = "COALESCE(json_extract(srv, '$.b.t'), 0)";
    this.env.DB.prepare(
      `UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.ej', json_array(?1, ?2,
         CASE WHEN ${E(0)} = ?1 THEN ${E(2)}
         ELSE (CASE WHEN ${E(0)} > ${B} THEN ${E(2)} ELSE 0 END) + MAX(0, MIN(${E(1)}, ?1) - MAX(${E(0)}, ${B})) END))
       WHERE user_id = ?3 AND id = ?4`,
    )
      .bind(t0, t1, uid, cid)
      .run()
      .catch(e => this.falha('evento: horário', e));
  },
};
