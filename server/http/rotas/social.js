/* Rotas sociais: presentes, fofocas, comparar, casa, amigos, códigos e denúncias. */
import { GEMS, genItem } from '../../regras.js';
import { sela } from '../../servicos/selo.js';
import { vGema, vMat } from '../../servicos/conferencia/valor.js';
import { PRES_C, PRES_T, ficha } from '../../regras.js';
import { CHAR_ID } from '../../config.js';
import { num, pick } from '../../comum/numeros.js';
import { body } from '../../comum/pedido.js';
import { err, json } from '../../comum/resposta.js';
import { clip } from '../../comum/texto.js';
import { apelido } from '../../persistencia/registro.js';
import { FOF } from '../../servicos/fofocas.js';
import { casaVisita } from '../../servicos/casa.js';
import { cobra, recusou } from '../../servicos/cobranca.js';
import { CMP_T, failed, freio, tooMany } from '../../servicos/limites.js';
import { mundo } from '../../servicos/mundo-vivo.js';
import { nomeOk } from '../../servicos/nomes.js';
import { ranks } from '../../servicos/ranks.js';

/* presente para um amigo: o servidor confere a amizade, o preço e as fichas */
async function presentes({ req, env, url, m, u }) {
  const DB = env.DB,
    heroi = id =>
      DB.prepare(
        "SELECT name, cls, json_extract(data, '$.ward.o') AS o, json_extract(data, '$.cosm.owned') AS c FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY updated DESC LIMIT 1",
      )
        .bind(id)
        .first(),
    amigo = id =>
      DB.prepare('SELECT 1 AS x FROM friends WHERE user_id = ? AND friend_id = ? AND st = 1').bind(u.id, id).first(),
    J = t => {
      try {
        return JSON.parse(t) || [];
      } catch (e) {
        return [];
      }
    };
  if (m === 'GET') {
    const para = +url.searchParams.get('para') || 0;
    if (!para)
      return json({
        L: (
          await DB.prepare(
            'SELECT id, nome AS de, tipo, item FROM presentes WHERE para = ? AND st = 0 ORDER BY id LIMIT 20',
          )
            .bind(u.id)
            .all()
        ).results,
      });
    if (!(await amigo(para))) return err('Só dá para presentear amigos.');
    const h = await heroi(para);
    if (!h) return err('Esse amigo ainda não tem personagem.');
    const pd = (await DB.prepare('SELECT item FROM presentes WHERE para = ? AND st = 0').bind(para).all()).results.map(
      x => x.item,
    );
    return json({
      nome: nomeOk(h.name, para),
      cls: h.cls,
      tem: [...J(h.o), ...J(h.c), ...pd],
      precos: {
        of: Object.fromEntries(
          Object.entries(PRES_T)
            .filter(([, q]) => q[1] === h.cls)
            .map(([k, q]) => [k, q[0]]),
        ),
        cos: PRES_C,
      },
    });
  }
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  if (b.a === 'manda') {
    const para = +b.para || 0,
      tipo = b.tipo === 'of' ? 'of' : 'cos',
      item = clip(b.item, 40),
      q = tipo === 'of' ? Object.hasOwn(PRES_T, item) && PRES_T[item] : Object.hasOwn(PRES_C, item) && [PRES_C[item]],
      pr = q && q[0];
    if (!pr || !(await amigo(para))) return err('Não dá para enviar esse presente.');
    const h = await heroi(para);
    if (!h) return err('Esse amigo ainda não tem personagem.');
    if (q[1] && q[1] !== h.cls) return err('Esse traje é de outra classe.');
    if (
      [...J(h.o), ...J(h.c)].includes(item) ||
      (await DB.prepare('SELECT 1 AS x FROM presentes WHERE para = ? AND item = ? AND st = 0').bind(para, item).first())
    )
      return err('Seu amigo já tem isso.');
    if (
      (
        await DB.prepare('SELECT COUNT(*) AS n FROM presentes WHERE de = ? AND ts > ?')
          .bind(u.id, Date.now() - 864e5)
          .first()
      ).n >= 10
    )
      return err('Você já mandou 10 presentes hoje. Amanhã dá para mandar mais.');
    /* as fichas e o presente são gravados juntos: se algo falhar, ninguém paga e nada é enviado. O gasto entra na conta do
       servidor (cobranca.js): um salvamento feito ao mesmo tempo não devolve as fichas */
    const eu = await apelido(env, u.id, String(b.eu || ''));
    let cn;
    try {
      cn = await cobra(
        env,
        u,
        String(b.eu || ''),
        pr * 10,
        () => [
          DB.prepare(
            'INSERT INTO presentes (de, nome, para, tipo, item, ts) VALUES (CASE WHEN NOT EXISTS (SELECT 1 FROM presentes WHERE para = ?3 AND item = ?5 AND st = 0) AND (SELECT COUNT(*) FROM presentes WHERE de = ?1 AND ts > ?6 - 864e5) < 10 THEN ?1 END, ?2, ?3, ?4, ?5, ?6)',
          ).bind(u.id, clip(eu, 40), para, tipo, item, Date.now()),
        ],
        { fichas: 1 },
      );
    } catch (e) {
      if (recusou(e)) return err('Esse presente já foi enviado.');
      throw e;
    }
    if (cn === -1) return err('Faltam fichas.');
    await mundo(env, { act: 'pres', uid: para, de: clip(eu, 40) });
    return json({ ok: true, p: pr, cn });
  }
  if (b.a === 'abre') {
    const g = await DB.prepare('SELECT * FROM presentes WHERE id = ? AND para = ? AND st = 0')
      .bind(+b.id || 0, u.id)
      .first();
    if (!g) return err('Esse presente já foi aberto.');
    const h = await DB.prepare('SELECT cls FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
      .bind(u.id, String(b.eu || ''))
      .first();
    if (!h || (g.tipo === 'of' && (PRES_T[g.item] || [])[1] !== h.cls))
      return err('Entre com um herói da classe desse traje.');
    /* o valor liberado e a marca de aberto são gravados juntos: aberto duas vezes ao mesmo tempo, só a primeira vale */
    const vale = 9 * (g.tipo === 'of' ? (PRES_T[g.item] || [0])[0] : PRES_C[g.item] || 0),
      [, r] = await DB.batch([
        DB.prepare(
          'INSERT INTO grants (user_id, gold, ts, cid, item) SELECT para, ?, ?, ?, item FROM presentes WHERE id = ? AND st = 0',
        ).bind(vale, Date.now(), String(b.eu), g.id),
        DB.prepare('UPDATE presentes SET st = 1 WHERE id = ? AND st = 0').bind(g.id),
      ]);
    return r.meta.changes ? json({ ok: true }) : err('Esse presente já foi aberto.');
  }
  return err('Inválido.');
}

/* fofocas da Dona Lia: só o que já é público nos ranks. O ADM nunca aparece (os ranks já o escondem), nem quem desligou */
async function fofocas({ req, env, m, u }) {
  if (m === 'POST') {
    let b;
    try {
      b = await body(req);
    } catch (e) {
      return err('Inválido.');
    }
    /* cada troca refaz a lista inteira de ranks */
    if (freio('fof' + u.id, 4, 60e3)) return err('Espere um minuto para mudar de novo.', 429);
    await env.DB.prepare(
      b.off ? 'INSERT OR IGNORE INTO sem_fofoca (user_id) VALUES (?)' : 'DELETE FROM sem_fofoca WHERE user_id = ?',
    )
      .bind(u.id)
      .run();
    FOF.t = 0;
    return json({ off: b.off ? 1 : 0 });
  }
  if (Date.now() - FOF.t > 6e5) {
    const S = new Set((await env.DB.prepare('SELECT user_id AS i FROM sem_fofoca').all()).results.map(x => x.i)),
      L = [];
    for (const [t, k, n] of [
      ['nivel', 'nivel', 4],
      ['poder', 'poder', 3],
      ['torre', 'torre', 4],
      ['pvp', 'pvp', 2],
      ['pve', 'subiu', 3],
      ['guilda', 'guilda', 2],
    ])
      for (const r of (await ranks(env, t, false)).L.slice(0, n))
        if (r.n && !S.has(r.uid)) L.push({ k, n: r.n, v: t === 'pve' ? r.pf : Math.round(r.v ?? r.l), u: r.uid });
    for (const x of L)
      if (x.k === 'guilda') {
        const g = (await ranks(env, 'guilda', false)).L.find(q => q.n === x.n);
        if (g) x.v = g.l;
      }
    for (const r of (await ranks(env, 'raide', false)).L.slice(0, 2)) {
      const g = (r.mem || [])[0];
      if (g && !(r.mem || []).some(q => S.has(q.id))) {
        const a = await env.DB.prepare(
          'SELECT 1 AS x FROM users WHERE adm = 1 AND id IN (' + r.mem.map(() => '?').join(',') + ')',
        )
          .bind(...r.mem.map(q => q.id))
          .first();
        if (!a) L.push({ k: 'raide', n: g.n, v: r.w + (r.w === 1 ? ' vez' : ' vezes'), u: g.id });
      }
    }
    FOF.L = L;
    FOF.t = Date.now();
  }
  const off = !!(await env.DB.prepare('SELECT 1 AS x FROM sem_fofoca WHERE user_id = ?').bind(u.id).first());
  return json({
    off: off ? 1 : 0,
    L: FOF.L.filter(x => x.u !== u.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 7)
      .map(({ u, ...x }) => x),
  });
}

/* comparar atributos: os dois são calculados aqui, com o que está salvo e sem efeitos temporários */
async function comparar({ env, url, u }) {
  const id = +url.searchParams.get('id') || 0,
    eu = String(url.searchParams.get('eu') || ''),
    k = CMP_T.get(u.id) || 0;
  if (Date.now() - k < 1500) return err('Espere um instante e tente de novo.', 429);
  CMP_T.set(u.id, Date.now());
  if (CMP_T.size > 1000) CMP_T.clear();
  const podeVer =
    id &&
    (id === u.id ||
      ((await mundo(env, { act: 'online', ids: [id] })).on || {})[id] ||
      (await env.DB.prepare('SELECT 1 AS x FROM friends WHERE user_id = ? AND friend_id = ? AND st = 1')
        .bind(u.id, id)
        .first()));
  if (!podeVer) return err('Este jogador não está no jogo agora.');
  const on = id ? ((await mundo(env, { act: 'online', ids: [id] })).on || {})[id] : null,
    [a, b] = await env.DB.batch([
      env.DB.prepare('SELECT data FROM chars WHERE user_id = ? AND id = ? AND deleted = 0').bind(u.id, eu),
      env.DB.prepare(
        'SELECT data FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY name = ? DESC, updated DESC LIMIT 1',
      ).bind(id, on ? on.name : ''),
    ]);
  if (!a.results[0]) return err('Espere o seu personagem ser salvo e tente de novo.');
  if (!b.results[0]) return err('Este jogador ainda não tem personagem.');
  const F = (r, uid) => {
    const c = JSON.parse(r.data),
      f = ficha(c),
      S = f.S;
    return {
      n: nomeOk(c.name, uid),
      c: c.cls,
      s: c.spec,
      l: c.lvl,
      pw: f.pw,
      hp: S.mhp,
      atk: S.atkV,
      def: S.def,
      cr: S.crit,
      cd: S.critDmg,
      as: 1000 / S.aspd,
      cdr: S.cdr,
      ls: S.B.ls,
      ms: S.mspd,
      xp: S.B.xp,
      ou: S.B.gold,
      mf: S.B.mf,
    };
  };
  return json({ eu: F(a.results[0], u.id), ele: F(b.results[0], id) });
}

/* a conexão caiu no fim de um evento: os pontos chegam por aqui e o prêmio é entregue uma vez só */
async function fimDeEvento({ req, env, u }) {
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  if (!CHAR_ID.test(String(b.cid || ''))) return err('Inválido.');
  return json(
    await mundo(env, {
      act: 'evtarde',
      uid: u.id,
      cid: String(b.cid),
      id: clip(b.id, 24),
      p: Math.floor(num(b.p, 0, 1e4)),
    }),
  );
}

/* visita: só o que aparece na casa. O dono escolhe quem entra (house.vis) */
async function casa({ env, url, u }) {
  if (freio('cs' + u.id, 15, 60e3)) return err('Muitas visitas seguidas. Espere um pouco.', 429);
  const id = +url.searchParams.get('u') || 0,
    r =
      id &&
      (await env.DB.prepare(
        'SELECT id, name, data FROM chars WHERE user_id = ? AND deleted = 0 ORDER BY updated DESC LIMIT 1',
      )
        .bind(id)
        .first());
  if (!r) return err('Casa não encontrada.', 404);
  let c = {};
  try {
    c = JSON.parse(r.data);
  } catch (e) {}
  const H = (c && c.house) || {},
    v = H.vis || 'amigos',
    am =
      v === 'amigos'
        ? await env.DB.prepare('SELECT 1 FROM friends WHERE user_id = ? AND friend_id = ? AND st = 1')
            .bind(id, u.id)
            .first()
        : 1;
  if (v === 'fechada' || !am) return err('Essa casa não está recebendo visitas.');
  /* hora no futuro não vale: deixava a casa em festa para sempre */
  const ini = +H.festaT || 0,
    ate = ini <= Date.now() + 60e3 ? ini + 6e5 : 0;
  /* a visita a uma festa fica anotada: é ela que dá direito ao bônus na conferência do salvamento */
  if (ate > Date.now())
    await env.DB.prepare(
      /* só o personagem que foi à festa. Quem está com o jogo de antes não diz qual é: vale o último salvo */
      "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.ft', ?1) WHERE user_id = ?2 AND deleted = 0 AND id = COALESCE((SELECT id FROM chars WHERE user_id = ?2 AND id = ?3 AND deleted = 0), (SELECT id FROM chars WHERE user_id = ?2 AND deleted = 0 ORDER BY updated DESC LIMIT 1))",
    )
      .bind(Date.now(), u.id, String(url.searchParams.get('eu') || ''))
      .run();
  return json({
    casa: casaVisita({ id: r.id, name: nomeOk(r.name, id) }, c),
    festa: ate > Date.now() ? ate : 0,
  });
}

async function listaAmigos({ env, u }) {
  const Q =
    'SELECT f.friend_id AS id, f.st, (SELECT name FROM chars c WHERE c.user_id = u.id AND c.deleted = 0 ORDER BY c.updated DESC LIMIT 1) AS name, (SELECT lvl FROM chars c WHERE c.user_id = u.id AND c.deleted = 0 ORDER BY c.updated DESC LIMIT 1) AS lvl, (SELECT cls FROM chars c WHERE c.user_id = u.id AND c.deleted = 0 ORDER BY c.updated DESC LIMIT 1) AS cls FROM friends f JOIN users u ON u.id = f.friend_id WHERE f.user_id = ?';
  const [a, b] = await env.DB.batch([
    env.DB.prepare(Q).bind(u.id),
    env.DB.prepare(
      'SELECT f.user_id AS id, (SELECT name FROM chars c WHERE c.user_id = u.id AND c.deleted = 0 ORDER BY c.updated DESC LIMIT 1) AS name FROM friends f JOIN users u ON u.id = f.user_id WHERE f.friend_id = ? AND f.st = 0',
    ).bind(u.id),
  ]);
  const on = (await mundo(env, { act: 'online', ids: a.results.filter(x => x.st).map(x => x.id) })).on || {};
  return json({
    friends: a.results
      .map(x => ({ ...x, name: x.name && nomeOk(x.name, x.id), ...(x.st ? {} : { lvl: 0, cls: '' }) }))
      .map(x => ({ ...x, on: x.st ? on[x.id] || null : null })),
    asks: b.results.map(x => ({ ...x, name: x.name && nomeOk(x.name, x.id) })),
  });
}

async function mudaAmigos({ req, env, u }) {
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const now = Date.now();
  let id = +b.id || 0;
  if (b.act === 'add') {
    /* cada pedido avisa o outro na tela: pedir e desfazer sem parar virava enxurrada de avisos */
    if (freio('am' + u.id, 12, 60e3) || (id && freio('am' + u.id + '>' + id, 3, 60e3)))
      return err('Muitos pedidos de amizade seguidos. Espere um minuto.', 429);
    if (
      id &&
      !((await mundo(env, { act: 'online', ids: [id] })).on || {})[id] &&
      !(await env.DB.prepare('SELECT 1 AS x FROM friends WHERE user_id = ? AND friend_id = ?').bind(id, u.id).first())
    )
      return err('Esse jogador não está mais no jogo. Adicione pelo nome.');
    if (!id) {
      const n = clip(String(b.name || '').trim(), 24);
      if (!n) return err('Escreva o nome do jogador.');
      const f = await mundo(env, { act: 'find', name: n, nf: 1 });
      id = f.uid || 0;
      if (!id) {
        const r = (
          await env.DB.prepare(
            'SELECT DISTINCT user_id FROM chars WHERE name = ? COLLATE NOCASE AND deleted = 0 LIMIT 3',
          )
            .bind(n)
            .all()
        ).results;
        if (r.length > 1) return err('Mais de um jogador usa esse nome. Clique nele na cidade para adicionar.');
        id = r[0] ? r[0].user_id : 0;
      }
    }
    if (!id || !(await env.DB.prepare('SELECT 1 FROM users WHERE id = ?').bind(id).first()))
      return err('Jogador não encontrado. Confira o nome do personagem.', 404);
    if (id === u.id) return err('Esse é você!');
    if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM friends WHERE user_id = ?').bind(u.id).first()).n >= 100)
      return err('Sua lista está cheia (100).');
    const back = await env.DB.prepare('SELECT st FROM friends WHERE user_id = ? AND friend_id = ?')
      .bind(id, u.id)
      .first();
    if (back) {
      await env.DB.batch([
        env.DB.prepare(
          'INSERT INTO friends (user_id, friend_id, st, created) VALUES (?, ?, 1, ?) ON CONFLICT(user_id, friend_id) DO UPDATE SET st = 1',
        ).bind(u.id, id, now),
        env.DB.prepare('UPDATE friends SET st = 1 WHERE user_id = ? AND friend_id = ?').bind(id, u.id),
      ]);
      await mundo(env, { act: 'fnew', uid: id, from: await apelido(env, u.id), ok: 1 });
      return json({ ok: true, st: 1 });
    }
    await env.DB.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id, st, created) VALUES (?, ?, 0, ?)')
      .bind(u.id, id, now)
      .run();
    await mundo(env, { act: 'fnew', uid: id, from: await apelido(env, u.id), by: u.id });
    return json({ ok: true, st: 0 });
  }
  if (b.act === 'del' && id) {
    await env.DB.prepare('DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)')
      .bind(u.id, id, id, u.id)
      .run();
    return json({ ok: true });
  }
  return err('Inválido.');
}

async function usaCodigo({ req, env, u }) {
  if (await tooMany(env, 'g' + u.id)) return err('Muitas tentativas. Espere 15 minutos.', 429);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const code = clip(
      String(b.code || '')
        .trim()
        .toUpperCase(),
      24,
    ),
    c = code && (await env.DB.prepare('SELECT * FROM codes WHERE code = ?').bind(code).first()),
    now = Date.now();
  if (!c) {
    await failed(env, 'g' + u.id);
    return err('Código não encontrado.', 404);
  }
  if (c.expires && c.expires < now) return err('Este código já venceu.');
  if (await env.DB.prepare('SELECT 1 FROM code_uses WHERE code = ? AND user_id = ?').bind(code, u.id).first())
    return err('Você já usou este código.');
  /* o prêmio vai para um personagem da conta. Com um que não existe, o código era gasto e o prêmio se perdia */
  if (
    b.eu && // aba aberta de antes não diz o personagem: vale para a conta, como sempre foi
    !(await env.DB.prepare('SELECT 1 AS x FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
      .bind(u.id, String(b.eu || ''))
      .first())
  )
    return err('Espere o personagem ser salvo e tente de novo.');
  const rw = JSON.parse(c.reward),
    quem = await env.DB.prepare('SELECT lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0')
      .bind(u.id, String(b.eu || ''))
      .first(),
    vale =
      (rw.gold || 0) +
      (rw.fichas || 0) * 10 +
      (rw.matN || 0) * Math.max(500, vMat(rw.mat, ((quem && quem.lvl) || 1) * 1.1 + 10)) + // o minério vale mais em nível alto
      (rw.gemas || 0) * vGema(3, ((quem && quem.lvl) || 1) * 1.1 + 10) +
      (rw.item === 5 ? 2e6 : 0) + // só o Mítico: os outros saem assinados, e o valor deles não gasta o limite
      (rw.item === 5
        ? 2e5 +
          1500 *
            ((
              (await env.DB.prepare('SELECT MAX(lvl) AS l FROM chars WHERE user_id = ? AND deleted = 0')
                .bind(u.id)
                .first()) || {}
            ).l || 1)
        : 0);
  /* uso, contagem e valor liberado na mesma transação. Sem vaga, "ts" fica vazio; usado antes, a linha é repetida: nos dois
     casos o banco desfaz tudo */
  const Q = [
    env.DB.prepare(
      'INSERT INTO code_uses (code, user_id, ts) VALUES (?1, ?2, (SELECT ?3 FROM codes WHERE code = ?1 AND (max = 0 OR uses < max)))',
    ).bind(code, u.id, now),
    env.DB.prepare('UPDATE codes SET uses = uses + 1 WHERE code = ?').bind(code),
  ];
  if (vale)
    Q.push(
      env.DB.prepare('INSERT INTO grants (user_id, gold, ts, cid) VALUES (?, ?, ?, ?)').bind(
        u.id,
        vale,
        now,
        CHAR_ID.test(String(b.eu || '')) ? String(b.eu) : null,
      ),
    );
  /* material raro não tem preço, então o ouro liberado não basta: o personagem guarda quantos vieram de código */
  if (rw.mat && rw.matN)
    Q.push(
      env.DB.prepare(
        "UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.cm.' || ?1, COALESCE(json_extract(srv, '$.cm.' || ?1), 0) + ?2) WHERE user_id = ?3 AND id = ?4 AND deleted = 0",
      ).bind(rw.mat, rw.matN, u.id, String(b.eu || '')),
    );
  try {
    await env.DB.batch(Q);
  } catch (e) {
    if (!recusou(e)) throw e;
    return err(
      /UNIQUE/.test(e.message)
        ? 'Você já usou este código.'
        : 'Este código já foi usado por todos os jogadores possíveis.',
    );
  }
  /* v180: o item do código sai pronto e assinado */
  if (rw.item != null && b.eu) {
    const q = await env.DB.prepare('SELECT cls, lvl FROM chars WHERE user_id = ? AND id = ?')
      .bind(u.id, String(b.eu))
      .first();
    if (q)
      rw.it = await sela(
        env,
        u.id,
        String(b.eu),
        genItem(Math.max(1, Math.min(+rw.nv || q.lvl, q.lvl * 1.6 + 5)), q.cls, {
          r: Math.max(0, Math.min(5, rw.item | 0)),
        }),
        1,
      );
  }
  /* e as gemas também: o jogo só guarda */
  if (rw.gemas && b.eu) rw.gm = Array.from({ length: Math.min(200, rw.gemas | 0) }, () => pick(GEMS).id + '_3');
  return json({ ok: true, reward: rw });
}

async function denuncia({ req, env, u }) {
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const why = clip(String(b.why || '').trim(), 300);
  if (why.length < 3) return err('Conte o que aconteceu.');
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE by_user = ? AND ts > ?')
    .bind(u.id, Date.now() - 3600e3)
    .first();
  if (n.n >= 5) return err('Você já fez 5 denúncias nesta hora.', 429);
  const f = await mundo(env, { act: 'log', uid: +b.id || 0, name: clip(b.name, 24) });
  if (!f.uid) return err('Jogador não encontrado. Ele precisa ter falado ou estar online.', 404);
  if (f.uid === u.id) return err('Esse é você!');
  const me = await mundo(env, { act: 'online', ids: [u.id] });
  await env.DB.prepare(
    'INSERT INTO reports (by_user, by_name, target, target_name, why, msgs, ts) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(
      u.id,
      (me.on && me.on[u.id] && me.on[u.id].name) || (await apelido(env, u.id)),
      f.uid,
      f.name || '',
      why,
      JSON.stringify(f.msgs || []).slice(0, 6000),
      Date.now(),
    )
    .run();
  await mundo(env, { act: 'adm', text: `Denúncia nova contra ${f.name}: ${why.slice(0, 80)}` });
  return json({ ok: true });
}

async function listaDenuncias({ env }) {
  return json(
    (
      await env.DB.prepare(
        'SELECT r.*, t.login AS tlogin FROM reports r LEFT JOIN users t ON t.id = r.target ORDER BY r.done, r.id DESC LIMIT 60',
      ).all()
    ).results.map(r => ({ ...r, msgs: JSON.parse(r.msgs || '[]') })),
  );
}

async function fechaDenuncia({ env, b }) {
  await env.DB.prepare('UPDATE reports SET done = 1 WHERE id = ?')
    .bind(+b.id || 0)
    .run();
  return json({ ok: true });
}

/* com login: u é a conta */
export const rotas = {
  '* /api/presentes': presentes,
  '* /api/fofocas': fofocas,
  'GET /api/comparar': comparar,
  'POST /api/evfim': fimDeEvento,
  'GET /api/casa': casa,
  'GET /api/friends': listaAmigos,
  'POST /api/friends': mudaAmigos,
  'POST /api/gift': usaCodigo,
  'POST /api/report': denuncia,
};

/* só ADM: o roteador já conferiu; b é o corpo do pedido */
export const rotasAdm = { 'GET /api/admin/reports': listaDenuncias, 'POST /api/admin/reports': fechaDenuncia };
