/* MUNDO EM TEMPO REAL: um Durable Object para o servidor inteiro.
   Usa a hibernação de WebSockets (barato no plano grátis): os dados de cada jogador ficam no "attachment" do socket.
   Aqui ficam o que a Cloudflare chama (fetch, alarm, webSocket*) e o envio. O resto da classe vem de duraveis/world/. */
import { freio } from '../servicos/limites.js';
import { DurableObject } from 'cloudflare:workers';
import { tabela } from '../comum/tabela.js';
import { clip } from '../comum/texto.js';
import { Partidas } from './partidas/base.js';
import { invCidade } from '../../client/src/compartilhado/invasao-motor.js';
import { Agenda } from './world/agenda.js';
import { Chat, mensagensChat } from './world/chat.js';
import { mensagensArredores } from './world/arredores.js';
import { Colheita, mensagensColheita } from './world/colheita.js';
import { Oficios } from './world/oficios.js';
import { Livro, mensagensLivro } from './world/livro.js';
import { mensagensSorteios } from './world/sorteios.js';
import { ChefeCidade, mensagensChefeCidade } from './world/chefe-cidade.js';
import { Registro } from './world/registro.js';
import { Rede } from './world/rede.js';
import { Comandos } from './world/comandos.js';
import { Eventos, mensagensEventos } from './world/eventos.js';
import { Ficha } from './world/ficha.js';
import { Grupo, mensagensGrupo } from './world/grupo.js';
import { InvasaoCidade, mensagensInvasao } from './world/invasao.js';
import { Temporada, mensagensTemporada } from './world/temporada.js';
import { ArenaSobrevivencia, mensagensSobrevivencia } from './world/sobrevivencia.js';
import { ComitivaMundo, mensagensComitiva } from './world/comitiva.js';
import { TraidorMundo, mensagensTraidor } from './world/traidor.js';
import { LabirintoMundo, mensagensLabirinto } from './world/labirinto.js';
import { MuralhaMundo, mensagensMuralha } from './world/muralha.js';
import { UmPorVez } from './world/um-por-vez.js';
import { Placar } from './world/placar.js';
import { mensagensPresenca } from './world/presenca.js';
import { Pvp, mensagensPvp } from './world/pvp.js';
import { mensagensVigiaAdm } from './world/vigia-adm.js';

/* m.t → função. As mensagens das partidas (x*, q*, b*) passam antes por Partidas.msg */
const MENSAGENS = tabela(
  mensagensPresenca,
  mensagensChat,
  mensagensGrupo,
  mensagensVigiaAdm,
  mensagensPvp,
  mensagensInvasao,
  mensagensChefeCidade,
  mensagensEventos,
  mensagensArredores,
  mensagensSorteios,
  mensagensLivro,
  mensagensColheita,
  mensagensTemporada,
  mensagensSobrevivencia,
  mensagensComitiva,
  mensagensTraidor,
  mensagensLabirinto,
  mensagensMuralha,
);

/* mensagens que leem o banco: quantas a cada 10 segundos. As jogadas no meio da partida (JOGADA) não contam */
const CARAS = { sv: 12, co: 12, tr: 12, lb: 12, mu: 12, semr: 6, plist: 8, ql: 8 },
  JOGADA = new Set(['in', 'usa', 'bate', 'runa', 'poder', 'voto', 'fala', 'faz', 'pronto', 'larga', 'sai']);

export class World extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ligado = Date.now();
    this.env = env;
    this.info = new Map();
    this.boss = null;
    this.said = new Map();
    this.mudo = new Map();
    this.px = new Partidas(this);
    this.tempo = {};
    ctx.blockConcurrencyWhile(async () => {
      this.tempo = (await ctx.storage.get('tempo')) || {};
      const agora = Date.now(),
        aqui = new Set(this.all().map(([, a]) => a.uid)),
        velhas = [];
      /* 'i' + número da conta. Ficha de quem não está mais conectado (o mundo reiniciou no meio) sai da memória e do storage */
      for (const [k, v] of await ctx.storage.list({ prefix: 'i' }))
        if (/^i\d+$/.test(k)) aqui.has(+k.slice(1)) ? this.info.set(+k.slice(1), v) : velhas.push(k);
      this.boss = (await ctx.storage.get('boss')) || null;
      this.evx = (await ctx.storage.get('evx')) || null;
      this.invOn = (await ctx.storage.get('invon')) || null; // invasão que estava acontecendo quando o servidor reiniciou
      this.svAb = (await ctx.storage.get('svab')) || 0;
      /* 'c' + número da conta: últimas falas. 'cv…' são convites de grupo: vencido não volta a valer */
      for (const [k, v] of await ctx.storage.list({ prefix: 'c' }))
        if (/^c\d+$/.test(k)) this.said.set(+k.slice(1), v);
        else if (/^cv/.test(k) && agora - v > 180e3) velhas.push(k);
      for (let i = 0; i < velhas.length; i += 128) await ctx.storage.delete(velhas.slice(i, i + 128));
      /* só 'm' + número da conta: o placar semanal da Muralha ('mur') era apagado a cada reinício */
      for (const [k, v] of await ctx.storage.list({ prefix: 'm' }))
        if (!/^m\d+$/.test(k)) continue;
        else v > Date.now() ? this.mudo.set(+k.slice(1), v) : ctx.storage.delete(k);
      this.invH = (await ctx.storage.get('invh')) || ['12:00', '21:00'];
      if (this.invH.join() === '12:00,18:00,21:00') {
        this.invH = ['12:00', '21:00'];
        await ctx.storage.put('invh', this.invH);
      }
      if (!(await ctx.storage.getAlarm())) await this.agenda();
    });
  }

  async fetch(req) {
    if (new URL(req.url).pathname === '/mod') return await this.mod(await req.json());
    const u = new URL(req.url),
      pair = new WebSocketPair(),
      [client, server] = Object.values(pair);
    const me = {
      uid: +u.searchParams.get('uid'),
      login: clip(u.searchParams.get('login'), 20),
      ses: clip(u.searchParams.get('s'), 16),
      adm: u.searchParams.get('adm') === '1',
      name: '',
      map: '',
      x: 0,
      y: 0,
      party: '',
      q: 0,
      match: '',
    };
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && a.uid === me.uid) {
        await this.gone(ws);
        try {
          ws.close(4000, 'outra aba');
        } catch (e) {}
      }
    } // uma conexão por conta
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(me);
    return new Response(null, { status: 101, webSocket: client });
  }

  hora() {
    const T0 = this.tempo;
    return { agora: Date.now(), off: T0.off || 0, cl: T0.cl && T0.cl.ate > Date.now() ? T0.cl : null, es: T0.es || '' };
  }

  async alarm() {
    const t = Date.now();
    if (this.boss && t >= this.boss.end - 500) await this.bossEnd(false);
    {
      const c = (await this.ctx.storage.get('cht')) || 0;
      if (c && t >= c - 1500) {
        if (t < c + 10 * 60e3) await this.chefeHora(t);
        await this.ctx.storage.delete('cht');
      }
    }
    {
      const q = await this.ctx.storage.get('semt');
      if (q && t >= q.t - 1500) {
        if (t < q.t + 10 * 60e3) await this.chefeSemana(t, q.c, q.xy);
        await this.ctx.storage.delete('semt');
      }
    }
    const g = (await this.ctx.storage.get('invt')) || 0;
    if (g && t >= g - 1500) {
      if (t < g + 10 * 60e3 && !this.inv && this.all().some(([, a]) => a.name)) this.invIni();
      await this.ctx.storage.delete('invt');
    } // servidor vazio na hora: não gasta nada
    else if (g && g - t < 5.5 * 60e3 && g - t > 4e3)
      for (const [w, a] of this.all())
        if (a.name)
          this.send(w, { t: 'iv', k: 'aviso', c: invCidade(g), min: Math.max(1, Math.round((g - t) / 60e3)) });
    await this.svHora(t);
    await this.agenda();
    await this.faxina(t).catch(e => this.falha('faxina', e));
  }

  all() {
    return this.ctx
      .getWebSockets()
      .map(ws => [ws, ws.deserializeAttachment()])
      .filter(([, a]) => a);
  }

  send(ws, o) {
    try {
      this.conta('saem');
      ws.send(JSON.stringify(o));
    } catch (e) {}
  }

  pub(a) {
    const i = this.info.get(a.uid) || {};
    return {
      id: a.uid,
      name: a.name,
      cls: a.cls,
      spec: i.spec,
      lvl: a.lvl,
      look: i.look,
      cos: i.cos,
      pet: i.pet,
      r: i.r,
      w: i.w,
      g: a.g,
      map: a.map,
      x: a.x,
      y: a.y,
      dir: a.dir,
      o: a.o,
      party: a.party,
    };
  }

  /* ADM invisível: nada dele é enviado aos outros jogadores */
  vistos() {
    return this.all().filter(([, b]) => !b.fan);
  }

  near(ws, a, m) {
    if (!a.map || a.fan) return;
    for (const [w, b] of this.all()) if (w !== ws && b.map === a.map) this.send(w, m);
  }

  /* mais mensagens por segundo do que o jogo manda? A conta fica na memória, por jogador, e vale para toda mensagem */
  rapido(a, t) {
    const R = (this.ritmo = this.ritmo || new Map()),
      r = R.get(a.uid);
    if (!r || t - r.t >= 1000) {
      R.set(a.uid, { t, n: 1 });
      return false;
    }
    return ++r.n > (a.match || a.inst ? 90 : 50);
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 6000) return;
    let m;
    try {
      m = JSON.parse(raw);
    } catch (e) {
      return;
    }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    const a = ws.deserializeAttachment();
    if (!a) return;
    const t = Date.now();
    this.conta('chegam');
    if (this.rapido(a, t)) {
      /* um segundo cheio pode ser a internet que voltou de uma vez. Um minuto inteiro assim, não */
      const R = this.ritmo.get(a.uid);
      if (R && R.n === (a.match || a.inst ? 91 : 51)) {
        const F = (this.enx = this.enx || new Map()),
          q = (F.get(a.uid) || []).filter(x => t - x < 60e3);
        q.push(t);
        F.set(a.uid, q);
        if (F.size > 300) F.delete(F.keys().next().value);
        if (q.length === 30) this.prova(a, 'ritmo', 'mandou mensagens demais por 30 segundos em um minuto');
      }
      return; // limite de mensagens por segundo
    }
    /* v107: grava só o que ESTA mensagem mudou. Enquanto ela esperava o banco, outra pode ter mudado o resto (fim de luta, grupo…) */
    let base = structuredClone(a);
    const save = () => {
      const c = ws.deserializeAttachment();
      if (!c) return;
      for (const k of new Set([...Object.keys(a), ...Object.keys(base)])) {
        const x = a[k],
          y = base[k];
        if (x === y || (x && y && typeof x === 'object' && JSON.stringify(x) === JSON.stringify(y))) continue;
        if (x === undefined) delete c[k];
        else c[k] = x;
      }
      ws.serializeAttachment(c);
      for (const k in a) if (!(k in c)) delete a[k];
      Object.assign(a, c);
      base = structuredClone(a);
    };
    if (await this.px.msg(ws, a, m, t, save)) return;
    /* abrir a janela de um evento lê o banco: repetir sem parar gastava a cota do dia de todo mundo */
    if (CARAS[m.t] && !JOGADA.has(m.k) && freio('ca' + a.uid + m.t, CARAS[m.t], 10e3)) return;
    const trata = MENSAGENS.get(m.t);
    if (trata)
      try {
        await trata.call(this, { ws, a, m, t, save });
      } catch (e) {
        this.falha('mensagem ' + m.t, e);
      }
  }

  async webSocketClose(ws, code) {
    try {
      ws.close(code >= 3000 || code === 1000 ? code : 1000);
    } catch (e) {}
    await this.gone(ws);
  }

  async webSocketError(ws) {
    await this.gone(ws);
  }

  /* freios e contas de quem saiu não ficam na memória */
  esquece(uid) {
    const q = this.colh && this.colh.get(uid);
    if (q) q.f = null; // os baldes e a última resposta ficam (colheita.js)
    for (const M of [this.ritmo, this.ctm, this.vtm, this.ivc, this.donos, this.curaQ, this.insC]) if (M) M.delete(uid);
  }

  async gone(ws) {
    let a = null;
    try {
      a = ws.deserializeAttachment();
    } catch (e) {}
    if (!a) return;
    try {
      ws.serializeAttachment(null);
    } catch (e) {}
    if (a.vg) {
      const o = this.all().find(([w, b]) => w !== ws && b.uid === a.vg);
      if (o) this.send(o[0], { t: 'vig', on: 0 });
    }
    if (a.cl && a.cid) await this.ctx.storage.put(`cl${a.uid}:${a.cid}`, { cl: a.cl, t: Date.now() });
    if (a.tr) await this.trMuda();
    if (a.map && !a.fan)
      for (const [w, b] of this.all()) if (w !== ws && b.map === a.map) this.send(w, { t: 'leave', id: a.uid });
    if (a.ev && !a.ev[2] && a.ev[1] > 0)
      await this.ctx.storage.put('ep' + a.uid, { id: a.ev[0], v: a.ev[1], cid: a.cid || '', t: Date.now() }); // caiu no meio do evento
    if (a.party) {
      const pid = a.party;
      await this.ctx.storage.put('g' + a.uid, { p: pid, t: Date.now(), s: 1 });
      this.party(pid);
    }
    this.px.gone(a, ws);
    if (a.match) {
      const o = this.all().find(([w, b]) => w !== ws && b.uid === a.opp && b.match === a.match);
      if (o) await this.finish(o, [ws, a]);
    }
    if (!this.all().some(([w, b]) => w !== ws && b.uid === a.uid)) {
      this.info.delete(a.uid);
      this.esquece(a.uid);
      await this.ctx.storage.delete('i' + a.uid);
    }
  }
}

Object.assign(
  World.prototype,
  Ficha,
  Livro,
  Oficios,
  Colheita,
  Chat,
  Grupo,
  Pvp,
  Eventos,
  InvasaoCidade,
  ChefeCidade,
  Agenda,
  Placar,
  Comandos,
  Rede,
  Registro,
  Temporada,
  ArenaSobrevivencia,
  ComitivaMundo,
  TraidorMundo,
  LabirintoMundo,
  MuralhaMundo,
  UmPorVez,
);
