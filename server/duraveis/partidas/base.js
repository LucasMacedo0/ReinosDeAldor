/* Partidas ao vivo (raide, 5×5 e quests): instâncias, envio, quedas de conexão e o passo de 200 ms. O resto da classe vem dos outros arquivos desta pasta. */
import { semana } from '../../comum/numeros.js';
import { BT, Batalha } from './batalha.js';
import { ChefeGolpes } from './chefe-golpes.js';
import { ChefeServos } from './chefe-servos.js';
import { Chefe } from './chefe.js';
import { Mensagens } from './mensagens.js';
import { QuestDesafios } from './quest-desafios.js';
import { QuestSalas } from './quest-salas.js';
import { Quest } from './quest.js';
import { Salas } from './salas.js';
import { TesteAdm } from './teste-adm.js';

export class Partidas {
  constructor(w) {
    this.w = w;
    this.rooms = new Map();
    this.inst = new Map();
    this.tk = null;
    this.teste = w.env && w.env.TESTE === '1';
  }

  sock(uid) {
    return this.w.all().find(([, a]) => a.uid === uid);
  }

  to(uid, o) {
    const s = this.sock(uid);
    if (s) this.w.send(s[0], o);
  }

  /* fim de partida: quem estava sem conexão nessa hora recebe o resultado quando voltar. Antes o prêmio da semana ficava marcado como
     recebido e nunca chegava */
  entrega(p, o) {
    if (this.sock(p.uid)) return this.to(p.uid, o);
    if (p.uid > 0 && !o.tst)
      this.w.ctx.storage.put('xf' + p.uid, { o: { ...o, tarde: 1, cid: p.cid || '' }, t: Date.now() }).catch(() => {});
  }

  async atrasado(a, ws) {
    const k = 'xf' + a.uid,
      r = await this.w.ctx.storage.get(k);
    if (!r) return;
    if (r.o.cid && r.o.cid !== a.cid && Date.now() - r.t < 7 * 864e5) return; // é de outro personagem da conta: espera por ele
    await this.w.ctx.storage.delete(k);
    if (Date.now() - r.t < 7 * 864e5) this.w.send(ws, r.o);
  }

  allIn(I, o) {
    const t = JSON.stringify(o);
    for (const [ws, a] of this.w.all())
      if (I.P.has(a.uid) && a.inst === I.id)
        try {
          ws.send(t);
        } catch (e) {}
  }

  start_() {
    if (!this.tk)
      this.tk = setInterval(() => {
        try {
          this.tick(Date.now());
        } catch (e) {
          this.w.falha('partidas', e);
        }
      }, 200);
  }

  /* posição (chega pela mensagem comum "pos") */
  pos(a) {
    const I = a.inst && this.inst.get(a.inst),
      p = I && I.P.get(a.uid);
    if (!p) return;
    /* a posição ainda é da cidade: o jogo desta pessoa está carregando a partida */
    if (a.map !== I.id) return;
    p.on = 1;
    if (p.dead) return; // caído não anda
    /* v107: anda no máximo 14 quadros por segundo (com folga para as habilidades de salto) e nunca sai do mapa */
    const t = Date.now(),
      W = I.k === 'batalha' ? BT.W : 80,
      H = I.k === 'batalha' ? BT.H : 110;
    if (a.x < 0 || a.y < 0 || a.x >= W || a.y >= H) return;
    /* v196: antes do sinal ninguém sai de perto da base. Sem isto dava para aparecer ao lado da bandeira do outro time no primeiro segundo */
    if (
      I.k === 'batalha' &&
      t < I.t0 &&
      Math.max(Math.abs(a.x - BT.base[p.time][0]), Math.abs(a.y - BT.base[p.time][1])) > 9
    )
      return;
    p.pb = Math.min(16, (p.pb ?? 16) + ((t - (p.pt0 || t)) / 1000) * 14);
    p.pt0 = t;
    /* acabou de voltar para outro lugar (caiu, recomeçou): a posição velha ainda está chegando pela internet. Antes ele era levado de
       volta para onde tinha caído, e apanhava lá */
    if (t - (p.tp || 0) < 450) {
      p.atras = 1;
      return;
    }
    /* parede, água e buraco: na quest e na raide o servidor conhece o mapa */
    if (I.rows && '#~'.includes((I.rows[a.y] || '')[a.x] || '#')) return;
    const d = Math.max(Math.abs(a.x - p.x), Math.abs(a.y - p.y));
    /* longe demais para o tempo que passou: anda na direção certa só o que dava. Antes a posição ficava parada, e quem tinha uma
       travada de internet maior que 16 quadros nunca mais era visto no lugar dele */
    const f = d > p.pb && t > I.t0 ? p.pb / d : 1;
    p.pb -= d * f;
    p.x = f < 1 ? Math.round(p.x + (a.x - p.x) * f) : a.x;
    p.y = f < 1 ? Math.round(p.y + (a.y - p.y) * f) : a.y;
    p.atras = f < 1; // ainda não chegou: o passo da partida continua levando, mesmo se a pessoa parar de andar
  }

  /* quem lutou de verdade: conta os segundos em que a pessoa fez alguma coisa. Um golpe só não vale o prêmio de uma luta inteira */
  agiu(p, t) {
    const s = Math.floor(t / 1000);
    if (p.as === s) return;
    p.as = s;
    p.ac = (p.ac || 0) + 1;
  }

  lutou(I, p, t) {
    return (p.ac || 0) >= Math.max(1, Math.min(10, Math.floor(((t - I.t0) / 1000) * 0.03)));
  }

  /* trocou a pessoa de lugar por conta da partida */
  leva(p, x, y, t) {
    p.x = x;
    p.y = y;
    p.tp = t;
    p.atras = 1;
    p.pt0 = t;
  }

  gente(I) {
    let n = 0;
    for (const u of I.P.keys()) if (u > 0) n++;
    return n;
  } // robôs do teste têm número negativo

  leave(a, ws) {
    const I = a.inst && this.inst.get(a.inst);
    a.inst = '';
    try {
      ws.serializeAttachment(a);
    } catch (e) {}
    if (!I) return;
    const p = I.P.get(a.uid);
    if (I.k === 'batalha' && p && p.band) this.soltaBand(I, p);
    if (p) p.fora = 1;
    I.P.delete(a.uid);
    I.saiu.push({ ...p });
    this.allIn(I, { t: 'xo', k: 'saiu', id: a.uid, name: a.name });
    if (!this.gente(I)) this.fecha(I);
  }

  /* caiu a conexão: a vaga fica guardada por 90 s */
  gone(a, ws) {
    if (this.w.all().some(([w, b]) => w !== ws && b.uid === a.uid && b.inst === a.inst)) return;
    this.leaveRoom(a.uid);
    const I = a.inst && this.inst.get(a.inst),
      p = I && I.P.get(a.uid);
    if (p && !I.over) {
      p.off = Date.now();
      if (p.band) this.soltaBand(I, p);
      this.allIn(I, { t: 'note', text: `${a.name} perdeu a conexão. A vaga fica guardada por 90 segundos.` });
    } else if (I) {
      I.P.delete(a.uid);
      if (!this.gente(I)) this.fecha(I);
    }
    this.push();
  }

  volta(a, ws) {
    for (const I of this.inst.values()) {
      const p = I.P.get(a.uid);
      if (!p || p.fora || I.over) continue;
      const dn = p.off;
      p.off = 0;
      if (dn) this.allIn(I, { t: 'note', text: `${a.name} voltou para a partida.` });
      a.inst = I.id;
      ws.serializeAttachment(a);
      const t = Date.now(),
        b = {
          t: 'xi',
          tst: I.tst,
          id: I.id,
          k: I.k,
          n: I.n,
          em: Math.max(0, I.t0 - t),
          min: I.end - Math.max(t, I.t0),
          at: [p.x, p.y],
          de: 1,
          eu: this.comoEsta(I, p, t),
        };
      this.w.send(
        ws,
        I.k !== 'batalha'
          ? { ...this.entrada(I, t), at: [p.x, p.y], de: 1, eu: b.eu }
          : { ...b, time: p.time, S: this.lista(I), am: I.am, base: BT.base, torres: BT.torres, alvo: BT.alvo },
      );
      I.suja = 1;
      /* 5×5: quem volta precisa saber a vida de todos, e quem está caído */
      for (const q of I.P.values()) q.suja = 1;
      return true;
    }
  }

  /* vida e queda de quem volta: o jogo dele recomeçava de pé e com a vida cheia, e para o servidor ele estava caído ou quase */
  comoEsta(I, p, t) {
    const bat = I.k === 'batalha';
    return {
      hp: Math.max(0, Math.min(1, bat ? p.hp / p.mhp : p.hp)),
      dead: p.dead ? 1 : 0,
      em: bat && p.dead ? Math.max(0, this.espera(I, t) - (t - p.deadT) / 1000) : 0,
    };
  }

  fecha(I) {
    this.inst.delete(I.id);
    if (!this.inst.size && this.tk) {
      clearInterval(this.tk);
      this.tk = null;
    }
  }

  async premios(uid, t) {
    const v = (await this.w.ctx.storage.get('rw' + uid)) || {},
      s = semana(t);
    return { 5: v[5] === s, 10: v[10] === s };
  }

  cria(r, t, k) {
    const I = {
      tst: r.tst ? 1 : 0,
      id: 'r:' + t + '_' + r.mem[0],
      k,
      n: r.n,
      am: r.am,
      t0: t + 6000,
      P: new Map(),
      saiu: [],
      over: 0,
      suja: 1,
    };
    for (const u of r.mem) {
      const s = this.sock(u);
      if (!s) continue;
      const [ws, a] = s;
      if (this.w.ocupado(a)) continue; // entrou em outra partida enquanto esta lia o banco
      const sn = (this.w.info.get(u) || {}).snap || {};
      this.w.largaFilas(ws, a, '');
      a.inst = I.id;
      a.q = 0;
      a.xl = 0;
      delete a.sv;
      delete a.tr;
      ws.serializeAttachment(a);
      I.P.set(u, {
        uid: u,
        name: a.name,
        cls: a.cls,
        lvl: a.lvl,
        hp: 1,
        dmg: 0,
        heal: 0,
        tank: 0,
        mortes: 0,
        ab: 0,
        x: 0,
        y: 0,
        dead: 0,
        sn,
      });
    }
    this.inst.set(I.id, I);
    this.start_();
    return I;
  }

  /* medidor do grupo: uma vez por segundo, só quando muda */
  medidor(I, t) {
    if (t - (I.mdT || 0) < 1000 || t < I.t0) return;
    I.mdT = t;
    const r = I.k !== 'batalha',
      L = [...I.P.values()].map(p => [
        p.uid,
        Math.round(p.dmg),
        Math.round(p.heal * (r ? 100 : 1)),
        Math.round(p.tank),
      ]),
      k = L.join();
    if (k === I.mdK) return;
    I.mdK = k;
    this.allIn(I, { t: 'xm', L });
  }

  tick(t) {
    for (const I of [...this.inst.values()]) {
      if (!I.over) this.medidor(I, t);
      for (const [u, p] of I.P)
        if (p.atras && !p.dead && t - p.pt0 > 180) {
          const s = this.sock(u);
          if (s && s[1].inst === I.id) this.pos(s[1]);
          else p.atras = 0;
        }
      for (const [u, p] of I.P)
        if (p.off && t - p.off > 90e3) {
          I.P.delete(u);
          I.saiu.push({ ...p, fora: 1 });
          this.allIn(I, { t: 'xo', k: 'saiu', id: u, name: p.name });
        }
      if (!this.gente(I)) {
        this.fecha(I);
        continue;
      }
      if (I.over) {
        if (t > I.over) this.fecha(I);
        continue;
      }
      I.k === 'raide' ? this.raideTick(I, t) : I.k === 'quest' ? this.questTick(I, t) : this.batTick(I, t);
    }
    if (!this.inst.size && this.tk) {
      clearInterval(this.tk);
      this.tk = null;
    }
  }
}

Object.assign(
  Partidas.prototype,
  Salas,
  Mensagens,
  TesteAdm,
  Batalha,
  Chefe,
  ChefeGolpes,
  ChefeServos,
  Quest,
  QuestSalas,
  QuestDesafios,
);
