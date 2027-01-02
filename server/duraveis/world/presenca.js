/* Presença: entrada no mundo, posição, golpes vistos, cura do grupo, inspeção e gestos. */
import { APPV } from '../../config.js';
import { CLASSES } from '../../regras.js';
import { clip, small } from '../../comum/texto.js';
import { guildaDe } from '../../servicos/guilda.js';
import { freio } from '../../servicos/limites.js';

/* mensagens que chegam do jogo ("this" é o World; a = dados do jogador; save grava o que mudou) */
/* especialização da própria classe: a de outra aparecia errada para quem inspecionava */
const specDe = (cls, s) => {
  const L = (CLASSES[cls] || CLASSES.guerreiro).specs;
  return (L.find(q => q.id === s) || L[0]).id;
};
/* quanto o herói está fora do meio do quadro, em centésimos (v164): só para os outros verem no lugar certo */
const foraDoMeio = o => {
  if (!Array.isArray(o)) return undefined;
  const f = v => Math.max(-50, Math.min(50, Math.round(+v) || 0)),
    r = [f(o[0]), f(o[1])];
  return r[0] || r[1] ? r : undefined;
};
const CIDADES = /^c:(nevalia|aurora|porto)$/;

export const mensagensPresenca = {
  /* isca do anti-cheat: nome que só existe para quem abre o console e tenta mudar o jogo (rede/online.js) */
  vg({ a, m }) {
    if (freio('vg' + a.uid, 3, 60e3)) return;
    this.prova(a, 'isca', 'mexeu em "' + clip(String(m.k || ''), 24).replace(/[^\w.]/g, '') + '" pelo console');
  },
  /* erro que o jogo de alguém pegou e seguiu em frente (v124): fica guardado para o ADM ver */
  async erro({ a, m }) {
    /* por conta, não por conexão: sair e entrar de novo não dá mais cinco */
    if (!a.name || freio('er' + a.uid, 5, 30 * 60e3)) return;
    const e = String(m.e || '')
      .replace(/[\u0000-\u001f]/g, ' ')
      .slice(0, 300);
    if (e.length < 4) return;
    await this.anotaErro({ n: a.name, v: String(m.v || '').slice(0, 12), o: String(m.o || '').slice(0, 40), e });
    console.log('jogo tropeçou:', a.name, e);
  },
  async hello({ ws, a, m, t, save }) {
    const trocou = !!(a.name && a.cid && m.cid !== a.cid);
    /* trocou de personagem no meio de uma fila ou desafio: a força que estava inscrita era a do outro */
    if (trocou) {
      if (freio('tp' + a.uid, 8, 30e3)) return;
      /* no meio de uma partida, trocar de personagem é desistir dela */
      if (a.match) {
        const o = this.all().find(([, b]) => b.uid === a.opp && b.match === a.match);
        await this.finish(o, [ws, a]);
        a.match = '';
      }
      if (a.inst) this.px.leave(a, ws);
      this.saiDosEventos(a.uid);
      this.largaFilas(ws, a, '');
      a.duel = 0;
      a.tel = a.tek = 0; // elites sorteadas, encomenda e encontro da temporada eram do outro personagem
      a.tpc = a.tpk = a.via = a.sai = null; // meia estrada andada com um não conta para o outro
      if (this.tpL) this.tpL.delete(a.uid);
      a.ev = null; // pontos do evento da hora: o prêmio cresce com o nível de quem recebe
      this.info.delete(a.uid);
    }
    /* o jogo manda no máximo um aviso por segundo */
    if (a.name && freio('he' + a.uid, 20, 10e3)) return;
    const first = !a.name,
      lv0 = a.lvl,
      fan = a.adm && m.fan ? 1 : 0;
    if (!first && fan && !a.fan) this.near(ws, a, { t: 'leave', id: a.uid });
    const voltou = !first && a.fan && !fan;
    if (fan) a.fan = 1;
    else delete a.fan;
    if (first) {
      const g = await guildaDe(this.env, a.uid).catch(() => null);
      if (g) a.g = g;
    }
    const era = a.cid;
    await this.quem(a, m, t);
    /* a conta do que os monstros renderam é de cada personagem (colheita.js) */
    if (a.cid && (first || era !== a.cid)) {
      if (era && a.cl) await this.ctx.storage.put(`cl${a.uid}:${era}`, { cl: a.cl, t });
      const g = await this.ctx.storage.get(`cl${a.uid}:${a.cid}`);
      a.cl = g ? g.cl : undefined;
    }
    save();
    const inf = {
      ...this.visual(a, { look: small(m.look, 1500), cos: small(m.cos, 400), pet: small(m.pet, 120) }),
      spec: specDe(a.cls, m.spec),
      r: Math.max(0, Math.min(5, m.r | 0)),
      w: Array.isArray(m.w) ? [5, 15, 15, 5].map((x, i) => Math.max(0, Math.min(x, m.w[i] | 0))) : undefined,
    };
    /* apareceu com algo que ainda não está no salvamento? Quem acabou de comprar salva em seguida: olha de novo daqui a pouco */
    const vez = m.rv | 0;
    if (!a.adm && vez < 2 && !freio('rv' + a.uid, 4, 60e3) && this.faltou(m, inf))
      setTimeout(
        () => {
          const q = this.all().find(([w, b]) => w === ws && b.cid === m.cid);
          if (!q) return;
          q[1].lt = 0;
          ws.serializeAttachment(q[1]);
          this.webSocketMessage(ws, JSON.stringify({ ...m, rv: vez + 1 }));
        },
        vez ? 15e3 : 5e3,
      );
    const o0 = this.info.get(a.uid) || {},
      { snap: sn0, ...rest0 } = o0;
    if (JSON.stringify(inf) !== JSON.stringify(rest0)) {
      this.info.set(a.uid, { ...inf, snap: sn0 });
      if (t - (a.it || 0) > 15e3) {
        a.it = t;
        save();
        await this.ctx.storage.put('i' + a.uid, inf);
      }
      this.near(ws, a, { t: 'pos', p: this.pub(a) });
    } else if (!first && lv0 !== a.lvl) this.near(ws, a, { t: 'lv', id: a.uid, lvl: a.lvl }); // subiu de nível: mensagem curtinha
    if (!first && lv0 !== a.lvl && a.party)
      for (const [w, b] of this.all())
        if (w !== ws && b.party === a.party && b.map !== a.map) this.send(w, { t: 'lv', id: a.uid, lvl: a.lvl });
    if (voltou) this.near(ws, a, { t: 'pos', p: this.pub(a) });
    /* quem recarregou para atualizar volta para o mesmo grupo */
    if (first && !a.party) {
      const g = await this.ctx.storage.get('g' + a.uid);
      if (g) {
        /* v197: o servidor acabou de ligar (atualização): a conexão de todos caiu sem aviso, e ninguém saiu do grupo de verdade */
        const ligou = t - this.ligado < 3 * 60e3;
        if (t - g.t < (g.s ? 10 * 60e3 : 6 * 36e5) && (g.s || m.volta || ligou)) {
          // caiu: tem 10 minutos para voltar ao grupo
          if (this.all().filter(([, b]) => b.party === g.p && b.uid !== a.uid).length >= 5) {
            await this.ctx.storage.delete('g' + a.uid);
            this.send(ws, { t: 'note', text: 'O seu grupo encheu enquanto você estava fora.' });
          } else {
            a.party = g.p;
            save();
            await this.ctx.storage.put('g' + a.uid, { p: g.p, t });
            this.party(g.p);
          }
        } else await this.ctx.storage.delete('g' + a.uid);
      }
    }
    /* prêmio que esperava justamente por este personagem */
    if (trocou) {
      this.px.atrasado(a, ws).catch(e => this.falha('prêmio atrasado', e));
      this.evAtrasado(a, ws).catch(e => this.falha('evento atrasado', e));
    }
    if (first) {
      this.send(ws, {
        t: 'welcome',
        v: APPV,
        ...this.hora(),
        id: a.uid,
        online: this.vistos().length,
        mudo: this.mudoAte(a.uid),
      });
      this.px.volta(a, ws);
      this.px.atrasado(a, ws).catch(e => this.falha('prêmio atrasado', e));
      this.evAtrasado(a, ws).catch(e => this.falha('evento atrasado', e));
      this.ejSolta(a.uid);
      this.visita(a);
      this.send(ws, this.invProx());
      if (this.inv) this.send(ws, { t: 'iv', k: 'ini', c: this.invC });
      else this.invVolta(t);
      if (this.boss) this.send(ws, { t: 'wb', b: this.bpub() });
      if (this.evx && t < this.evx.fim) this.send(ws, { t: 'evx', e: this.evx });
      const ev = await this.env.DB.prepare("SELECT v FROM world WHERE k = '_evento'").first();
      if (ev && ev.v !== '{}' && (JSON.parse(ev.v).until || 0) > t)
        this.send(ws, { t: 'ev', ev: JSON.parse(ev.v), quiet: 1 });
      const fr = (
        await this.env.DB.prepare('SELECT friend_id FROM friends WHERE user_id = ? AND st = 1').bind(a.uid).all()
      ).results.map(x => x.friend_id);
      if (fr.length && !a.fan)
        for (const [w, b] of this.all()) if (fr.includes(b.uid)) this.send(w, { t: 'fon', id: a.uid, name: a.name });
    }
  },
  pos({ ws, a, m, t, save }) {
    const old = a.map,
      novo = clip(m.map, 60);
    /* só os nomes que o jogo usa: cidade, estrada, salão da guilda e dungeon em grupo */
    /* quest, raide e batalha usam "r:" com o número da partida, e só vale a partida em que a pessoa está. A v163 esqueceu esse nome:
       a posição nunca chegava, e para o servidor todo mundo ficava parado na entrada */
    if (novo && !(/^(c:|g:|gs:)[\w:.-]{1,56}$/.test(novo) || (a.inst && novo === a.inst))) return;
    /* trocar de mapa manda a ficha de todo mundo de lá: ninguém troca 12 vezes em 10 segundos jogando */
    if (novo !== old && freio('mp' + a.uid, 12, 10e3)) return;
    a.map = novo;
    /* temporada: ir de uma cidade direto para outra é portal, e a encomenda se perde */
    if (a.tpc && old !== a.map && CIDADES.test(old) && CIDADES.test(a.map)) a.tpc = null;
    if (/^gs:/.test(a.map) && !(a.g && a.map === 'gs:' + a.g.i)) a.map = '';
    a.x = Math.max(-5, Math.min(2000, m.x | 0));
    a.y = Math.max(-5, Math.min(2000, m.y | 0));
    a.dir = m.dir & 3;
    a.o = foraDoMeio(m.o);
    const rn = Array.isArray(m.r) ? [clip(m.r[0], 40), Math.max(1, m.r[1] | 0)] : undefined;
    /* acabou de sair da dungeon: os últimos monstros dela ainda podem estar chegando (colheita.js) */
    if (a.rn && (!rn || rn[0] !== a.rn[0])) a.rx = [a.rn[0], a.rn[1], t];
    /* em que andar está, desde quando (t) e se voltou do andar de baixo porque caiu (v). "a" é o andar de antes, com a hora em que saiu (s):
       é por aqui que o servidor sabe quando o chefe apareceu */
    if (rn && String(rn) !== String(a.rn)) {
      const { a: _, ...antes } = a.rh || {};
      a.rh = { d: rn[0], f: rn[1], t, v: antes.d === rn[0] && antes.f === rn[1] + 1 ? 1 : 0, a: { ...antes, s: t } };
    }
    a.rn = rn;
    this.tpAnda(a, old, t);
    save();
    if (this.emDungeon(a) && (a.sv || a.tr || this.emEvento(a.uid))) this.entrouDungeon(ws, a);
    this.px.pos(a);
    /* passo dentro do mesmo mapa: entra no pacote do mapa (rede.js), que sai 5 vezes por segundo */
    if (old === a.map) {
      if (a.map && !a.fan) this.loteMv(a);
      return;
    }
    const P = { t: 'pos', p: this.pub(a) };
    for (const [w, b] of this.all()) {
      if (w === ws) continue;
      if (a.fan) {
        if (b.map === a.map && a.map && !b.fan) this.send(ws, { t: 'pos', p: this.pub(b) });
        continue;
      }
      if (b.map === a.map && a.map) {
        this.send(w, { ...P, nv: 1 });
        if (!b.fan) this.send(ws, { t: 'pos', p: this.pub(b) });
      } else if (b.map === old && old) this.send(w, { t: 'leave', id: a.uid });
    }
  },
  // quem chegou pede o visual completo
  who({ ws, a, m }) {
    if (freio('wh' + a.uid, 40, 10e3)) return;
    const b = this.all().find(([, b]) => b.uid === +m.id && b.map === a.map && !b.fan);
    if (b) this.send(ws, { t: 'pos', p: this.pub(b[1]) });
  },
  /* habilidade ou ataque: os outros veem o efeito */
  act({ ws, a, m }) {
    /* cada efeito é desenhado no aparelho de quem está perto */
    if (freio('ac' + a.uid, 45, 1200)) return;
    const perto = (v, c, r) => Math.max(c - r, Math.min(c + r, v | 0)),
      ts = Array.isArray(m.ts)
        ? m.ts
            .slice(0, 8)
            .filter(Array.isArray)
            .map(q => [perto(q[0], a.x, 24), perto(q[1], a.y, 24)])
        : [];
    this.near(ws, a, {
      t: 'act',
      id: a.uid,
      s: clip(m.s, 8),
      x: perto(m.x, a.x, 12),
      y: perto(m.y, a.y, 12),
      d: m.d & 3,
      ts,
    });
  },
  /* cura da Sacerdotisa: chega a quem é do mesmo grupo, no mesmo mapa e perto */
  cura({ a, m }) {
    const n = Date.now(),
      q = (this.curaQ = this.curaQ || new Map()).get(a.uid) || { v: 1.4, t: n };
    /* a habilidade mais forte dá um terço da vida de uma vez; sem parar, a média de uma Sacerdotisa de verdade fica bem abaixo disto */
    q.v = Math.min(1.4, q.v + ((n - q.t) / 1000) * 0.4);
    q.t = n;
    const v = Math.min(0.35, +m.v || 0, q.v);
    if (
      !(v > 0) ||
      !a.party ||
      a.cls !== 'sacerdotisa' ||
      a.match ||
      n - ((this.ctm = this.ctm || new Map()).get(a.uid) || 0) < 250
    )
      return;
    this.ctm.set(a.uid, n);
    q.v -= v;
    this.curaQ.set(a.uid, q);
    if (this.curaQ.size > 300) this.curaQ.delete(this.curaQ.keys().next().value);
    for (const [w, b] of this.all())
      if (
        b.uid !== a.uid &&
        b.party === a.party &&
        b.map === a.map &&
        a.map &&
        Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) <= 9
      )
        this.send(w, { t: 'cura', v, de: a.uid });
  },
  /* inspecionar: pede e devolve o resumo do equipamento */
  insp({ a, m, save }) {
    if (freio('in' + a.uid, 8, 10e3)) return; // cada pedido faz o jogo do outro montar e mandar a ficha inteira
    const to = this.all().find(([, b]) => b.uid === +m.id && b.map === a.map && !b.fan);
    if (to) {
      a.insp = to[1].uid;
      save();
      this.send(to[0], { t: 'insp', id: a.fan ? 0 : a.uid }); // quem está invisível não se entrega ao olhar
    }
  },
  // enquanto a janela estiver aberta, cada troca de set chega na hora
  async inspr({ ws, a, m }) {
    const to = this.all().find(([, b]) => (+m.to ? b.uid === +m.to : b.fan) && b.insp === a.uid),
      d = to ? await this.inspReal(a, small(m.d, 5000)) : null;
    if (to && d) this.send(to[0], { t: 'inspr', id: a.uid, lvl: a.lvl, d });
    else if (!to) this.send(ws, { t: 'inspf', id: +m.to });
  },
  inspx({ a, save }) {
    a.insp = 0;
    save();
  },
  vt({ ws, a, t }) {
    const V = (this.vtm = this.vtm || new Map());
    if (t - (V.get(a.uid) || 0) > 8000) {
      V.set(a.uid, t);
      this.near(ws, a, { t: 'vt', id: a.uid });
    }
  },
  emote({ ws, a, m }) {
    const e = clip(m.e, 12);
    if (/^[a-z]+$/.test(e) && !freio('em' + a.uid, 4, 3000)) this.near(ws, a, { t: 'emote', id: a.uid, e });
  },
  ping({ ws }) {
    this.send(ws, { t: 'pong' });
  },
};
