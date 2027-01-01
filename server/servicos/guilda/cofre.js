/* Ações do dia a dia da guilda: edição, nível, salão, doação, bênção, loja, metas e expedição. */
import { diaBR, pick } from '../../comum/numeros.js';
import { err, json } from '../../comum/resposta.js';
import { tem } from '../../comum/tabela.js';
import { clip } from '../../comum/texto.js';
import { CHAR_ID } from '../../config.js';
import { GEMS, genItem } from '../../regras.js';
import { cobra, recusou } from '../cobranca.js';
import { freio } from '../limites.js';
import { BEN, EXP_MS, G_MAX, LOJA, METAS, benCusto, brasaoOk, doaMax, ouroG, tempoG, xpG } from '../guilda.js';
import { ofensa } from '../moderacao.js';
import { sela } from '../selo.js';
import { vGema, vMat } from '../conferencia/valor.js';
import { mundo } from '../mundo-vivo.js';
import { SAL_N, SAL_P, salao } from '../salao.js';
import { comprasDaSemana } from './contexto.js';

async function edita({ env, u, b, now, DB, pp, toca, ok, gid, g, pode, nao }) {
  if (!pode(3)) return nao;
  if (freio('ge' + u.id, 12, 60e3)) return err('Muitas mudanças seguidas. Espere um minuto.', 429); // cada uma faz a guilda inteira recarregar
  const Q = [];
  if ('aviso' in b) {
    const t = clip(b.aviso, 240)
      .replace(/[\u0000-\u001f\u202a-\u202e]/g, ' ')
      .trim();
    if (ofensa(t)) return err('Esse aviso tem palavras que não são permitidas.');
    if (t && (await mundo(env, { act: 'calado', uid: u.id })).ate > now) return err('Você está sem falar no momento.');
    Q.push(pp('UPDATE guilds SET aviso = ? WHERE id = ?', t, gid));
  }
  if ('modo' in b) Q.push(pp('UPDATE guilds SET modo = ? WHERE id = ?', b.modo ? 1 : 0, gid));
  if ('icone' in b) {
    const i = brasaoOk(b.icone);
    if (!i) return err('Brasão inválido.');
    Q.push(pp('UPDATE guilds SET icone = ? WHERE id = ?', i, gid));
  }
  if (Q.length) await DB.batch(Q);
  if ('icone' in b) await mundo(env, { act: 'gicone', gid, g: { i: gid, n: g.nome, e: brasaoOk(b.icone) } });
  await toca(gid);
  return ok();
}

async function sobe({ DB, now, run, diz, toca, ok, gid, g, eu, pode, nao }) {
  if (!pode(3)) return nao;
  if (g.lvl >= G_MAX) return err('A guilda já está no nível máximo.');
  if (g.sobe) return err('A guilda já está subindo de nível.');
  if (g.xp < xpG(g.lvl)) return err('Falta experiência da guilda.');
  const r = await run(
    'UPDATE guilds SET ouro = ouro - ?1, sobe = ?2 WHERE id = ?3 AND sobe = 0 AND ouro >= ?1 AND lvl = ?4 AND xp >= ?5',
    ouroG(g.lvl),
    now + tempoG(g.lvl),
    gid,
    g.lvl,
    xpG(g.lvl),
  );
  if (!r.meta.changes) return err('Falta ouro no cofre da guilda.');
  await DB.batch(diz(gid, `${eu} começou a subir a guilda para o nível ${g.lvl + 1}.`));
  await toca(gid);
  return ok();
}

async function mudaSalao({ env, b, m, DB, pp, toca, gid, g, pode, nao }) {
  if (!pode(2)) return nao;
  const k = String(b.k),
    v = +b.v;
  if (!tem(SAL_N, k) || !Number.isInteger(v) || v < 0 || v >= SAL_N[k]) return err('Escolha uma opção da lista.');
  /* sem ouro no cofre, a coluna obrigatória fica vazia e o banco desfaz as duas gravações */
  try {
    await DB.batch([
      pp('UPDATE guilds SET ouro = CASE WHEN ouro >= ?1 THEN ouro - ?1 END WHERE id = ?2', SAL_P, gid),
      pp(
        "INSERT INTO guild_sal (guild_id, d) VALUES (?1, json_set('{}', ?2, ?3)) ON CONFLICT(guild_id) DO UPDATE SET d = json_set(guild_sal.d, ?2, ?3)",
        gid,
        '$.' + k,
        v,
      ),
    ]);
  } catch (e) {
    if (recusou(e)) return err('Falta ouro no cofre da guilda.');
    throw e;
  }
  await toca(gid);
  return json(await salao(env, { ...g, ouro: g.ouro - SAL_P }, m));
}

async function doa({ env, u, b, m, now, one, pp, diz, ok, gid, eu }) {
  const v = Math.floor(+b.v || 0),
    d = diaBR(now),
    [c, ch] = await Promise.all([
      one(
        "SELECT lvl, json_extract(data, '$.gold') AS g FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
        u.id,
        String(b.id || ''),
      ),
      one('SELECT MAX(lvl) AS l FROM chars WHERE user_id = ? AND deleted = 0', u.id),
    ]),
    mx = doaMax((ch && ch.l) || 1),
    ja = m.doa_d === d ? m.doa : 0;
  if (!(v >= 1000)) return err('O mínimo é 1.000 de ouro.');
  if (!c || !(c.g >= v)) return err('Você não tem esse ouro.');
  if (ja + v > mx) return err('Passou do limite de doação de hoje.');
  /* pagamento, limite do dia e cofre na mesma transação: duas doações ao mesmo tempo não passam do limite nem somem */
  let cn;
  try {
    cn = await cobra(env, u, String(b.id), v, () => [
      pp(
        'UPDATE guild_mem SET doa = CASE WHEN guild_id = ?5 AND (CASE WHEN doa_d = ?2 THEN doa ELSE 0 END) = ?6 THEN ?1 END, doa_d = ?2, moedas = moedas + ?3 WHERE user_id = ?4',
        ja + v,
        d,
        (v / mx) * 20,
        u.id,
        gid,
        ja,
      ),
      pp('UPDATE guilds SET ouro = ouro + ? WHERE id = ?', v, gid),
      ...diz(gid, `${eu} doou ${v.toLocaleString('pt-BR')} de ouro.`),
    ]);
  } catch (e) {
    if (recusou(e)) return err('Tente de novo.');
    throw e;
  }
  if (cn === -1) return err('Você não tem esse ouro.');
  return ok({ custo: v, cn });
}

async function bencao({ b, DB, now, run, diz, toca, ok, gid, g, eu, pode, nao }) {
  if (!pode(2)) return nao;
  if (!tem(BEN, b.k)) return err('Escolha uma bênção.');
  const at = JSON.parse(g.ben || 'null');
  if (at && at.ate > now) return err('Já existe uma bênção ativa.');
  const c = benCusto(g.lvl),
    r = await run(
      "UPDATE guilds SET ouro = ouro - ?1, ben = ?2 WHERE id = ?3 AND ouro >= ?1 AND COALESCE(ben, '') = ?4",
      c,
      JSON.stringify({ k: b.k, ate: now + 2 * 3600e3 }),
      gid,
      g.ben || '',
    );
  if (!r.meta.changes) return err('Falta ouro no cofre da guilda.');
  await DB.batch(diz(gid, `${eu} ativou a ${BEN[b.k][0]} por 2 horas.`));
  await toca(gid);
  return ok();
}

async function compra({ env, u, b, m, now, one, run, ok, gid, g }) {
  const { cp0, cp } = comprasDaSemana(m, now);
  const it = LOJA.find(x => x[0] === b.item);
  if (!it) return err('Item inválido.');
  if (g.lvl < it[4]) return err(`A guilda precisa do nível ${it[4]}.`);
  /* o elixir fica anotado no personagem: sem um personagem salvo, as moedas iam embora e o efeito não valia */
  if (
    it[6].buff &&
    !(await one('SELECT 1 AS x FROM chars WHERE user_id = ? AND id = ? AND deleted = 0', u.id, String(b.id || '')))
  )
    return err('Espere o personagem ser salvo e tente de novo.');
  if (it[7]) {
    const c = await one('SELECT lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0', u.id, String(b.id || ''));
    if (!c || c.lvl < it[7]) return err(`Seu personagem precisa do nível ${it[7].toLocaleString('pt-BR')}.`);
  }
  if ((cp[it[0]] || 0) >= it[5]) return err('Você já comprou o limite desta semana.');
  cp[it[0]] = (cp[it[0]] || 0) + 1;
  if (it[6].item != null) cp['ok_' + it[0]] = (cp['ok_' + it[0]] || 0) + 1; // já sai entregue (livroDevido)
  const r = await run(
    "UPDATE guild_mem SET moedas = moedas - ?1, compras = ?2 WHERE user_id = ?3 AND guild_id = ?4 AND moedas >= ?1 AND COALESCE(compras, '') = ?5",
    it[3],
    JSON.stringify(cp),
    u.id,
    gid,
    cp0,
  );
  if (!r.meta.changes) return err('Faltam moedas da guilda.');
  /* elixir da guilda: até quando ele vale fica anotado no personagem. Sem isto o salvamento não aceita o efeito */
  if (it[6].buff)
    await run(
      `UPDATE chars SET srv = json_set(COALESCE(srv, '{}'), '$.gu', json_patch(COALESCE(json_extract(srv, '$.gu'), '{}'), json_object(?1, MIN(?2 + 21600000, MAX(?2, COALESCE(json_extract(srv, '$.gu."' || ?1 || '"'), 0)) + 3600000)))) WHERE user_id = ?3 AND id = ?4`,
      it[6].n,
      now,
      u.id,
      String(b.id || ''),
    );
  /* o valor comprado entra na conta do personagem, e as gemas já saem daqui: pedidas uma a uma, esbarravam no limite por dia */
  const p = { ...it[6] },
    nv =
      (
        (await one('SELECT lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0', u.id, String(b.id || ''))) ||
        {}
      ).lvl || 1,
    vale =
      (p.fichas || 0) * 10 +
      (p.matN || 0) * Math.max(500, p.mat ? vMat(p.mat, nv * 1.1 + 10) : 0) +
      (p.gemas || 0) * vGema(3, nv * 1.1 + 10) +
      (p.ph || 0) * 40; // o equipamento sai assinado e não precisa de crédito em ouro
  if (!p.buff && vale)
    await run(
      'INSERT INTO grants (user_id, gold, ts, cid) VALUES (?, ?, ?, ?)',
      u.id,
      vale,
      now,
      CHAR_ID.test(String(b.id || '')) ? String(b.id) : null,
    );
  /* o equipamento também sai pronto (feito e assinado aqui). Antes o jogo pedia depois, e o pedido não era aceito */
  if (p.item != null) {
    const c = await one(
      'SELECT cls, lvl FROM chars WHERE user_id = ? AND id = ? AND deleted = 0',
      u.id,
      String(b.id || ''),
    );
    p.it = await sela(env, u.id, String(b.id), genItem(Math.max(1, c.lvl), c.cls, { r: p.item }), 1);
  }
  if (p.gemas) p.gm = Array.from({ length: p.gemas }, () => pick(GEMS).id + '_3');
  return ok({ premio: p, nome: it[1] });
}

async function meta({ u, b, m, now, run, ok, g }) {
  const { sm, cp0, cp } = comprasDaSemana(m, now);
  const i = +b.i,
    M = METAS[i];
  if (!M) return err('Inválido.');
  if (cp['m' + i]) return err('Você já pegou esse prêmio.');
  if ((g.sem === sm ? g.semx : 0) < M[0]) return err('A guilda ainda não chegou nessa meta.');
  if (Math.floor((diaBR(m.entrou) - 4) / 7) === sm && !(m.sem === sm && m.semx >= 500))
    return err('Derrote pelo menos 500 monstros nesta semana para receber.');
  cp['m' + i] = 1;
  const r = await run(
    "UPDATE guild_mem SET moedas = moedas + ?1, compras = ?2 WHERE user_id = ?3 AND COALESCE(compras, '') = ?4",
    M[1],
    JSON.stringify(cp),
    u.id,
    cp0,
  );
  return r.meta.changes ? ok({ ganhou: M[1] }) : err('Tente de novo.');
}

async function expIni({ u, b, m, now, one, run, exped, livre }) {
  /* a expedição é de um personagem só. Sem dizer qual, ela valia para todos os da conta ao mesmo tempo */
  const id = String(b.id || '');
  if (
    !CHAR_ID.test(id) ||
    !(await one('SELECT 1 AS x FROM chars WHERE user_id = ? AND id = ? AND deleted = 0', u.id, id))
  )
    return err('Espere o personagem ser salvo e tente de novo.');
  const e = await exped(m),
    d = diaBR(now);
  /* outro personagem da conta já está lá: antes este entrava, e nada do que ele fazia contava */
  if (e.ativa && !livre && m.exp_c && m.exp_c !== id)
    return err('Outro personagem seu está na expedição. Saia com ele primeiro.');
  if (e.ativa && !livre) return json({ fim: e.fim, agora: now });
  if (livre) e.ms = 0;
  if (e.ms >= EXP_MS) return err('Você já usou as 2 horas de hoje. A expedição volta à meia-noite.');
  await run(
    'UPDATE guild_mem SET exp_d = ?, exp_ms = ?, exp_i = ?, exp_c = ? WHERE user_id = ?',
    d,
    e.ms,
    now,
    id,
    u.id,
  );
  return json({ fim: now + EXP_MS - e.ms, agora: now });
}

async function expFim({ u, m, now, run }) {
  if (m.exp_i)
    await run(
      'UPDATE guild_mem SET exp_ms = MIN(?, exp_ms + ? - exp_i), exp_i = 0 WHERE user_id = ? AND exp_i > 0',
      EXP_MS,
      now,
      u.id,
    );
  return json({ ok: 1 });
}

/* ação (campo "a" do pedido) → função */
export const acoesCofre = { edita, sobe, salao: mudaSalao, doa, bencao, compra, meta, expIni, expFim };
