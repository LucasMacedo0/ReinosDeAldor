/* Ações sobre membros: convite, pedidos, cargos, liderança e saída. Cada uma confere o cargo com pode(n). */
import { err } from '../../comum/resposta.js';
import { CARGOS, SAIU_MS } from '../guilda.js';
import { mundo } from '../mundo-vivo.js';
import { ofensa } from '../moderacao.js';
import { freio } from '../limites.js';

async function convida({ env, u, b, now, one, run, ok, gid, g, eu, pode, nao }) {
  if (!pode(1)) return nao;
  const n = String(b.nome || '')
      .trim()
      .slice(0, 24),
    f = await mundo(env, { act: 'find', name: n, nf: 1 });
  if (freio('gc' + u.id, 10, 60e3) || (f.uid && freio('gc' + u.id + '>' + f.uid, 1, 30e3)))
    return err('Muitos convites seguidos. Espere um pouco.', 429);
  if (!f.uid) return err(f.many ? 'Há mais de um jogador com esse nome.' : 'Esse jogador não está online.');
  if (((await one('SELECT guild_id AS i FROM guild_mem WHERE user_id = ?', f.uid)) || {}).i)
    return err('Esse jogador já está numa guilda.');
  if ((await one('SELECT COUNT(*) AS n FROM guild_ped WHERE guild_id = ? AND conv = 1', gid)).n >= 30)
    return err('Há convites demais esperando resposta.');
  await run(
    'INSERT INTO guild_ped (guild_id, user_id, conv, ts) VALUES (?, ?, 1, ?) ON CONFLICT(guild_id, user_id) DO UPDATE SET conv = 1',
    gid,
    f.uid,
    now,
  );
  await mundo(env, { act: 'gconv', uid: f.uid, gid, nome: g.nome, icone: g.icone, de: eu });
  return ok({ msg: `Convite enviado para ${f.name}.` });
}

async function aceita({ b, a, one, run, entra, ok, gid, pode, nao }) {
  if (!pode(1)) return nao;
  const id = +b.uid || 0;
  if (!(await one('SELECT 1 AS x FROM guild_ped WHERE guild_id = ? AND user_id = ? AND conv = 0', gid, id)))
    return err('Esse pedido não existe mais.');
  if (a === 'aceita') {
    const e = await entra(id, gid);
    if (e) return err(e);
  } else await run('DELETE FROM guild_ped WHERE guild_id = ? AND user_id = ?', gid, id);
  return ok();
}

async function cargo({ b, m, DB, one, pp, diz, nome, toca, ok, gid, pode, nao, alvo }) {
  if (!pode(3)) return nao;
  const t = await alvo(),
    c = +b.cargo;
  if (!t || t.cargo >= m.cargo || !(c >= 0 && c <= 3) || c >= m.cargo || !Number.isInteger(c)) return nao;
  if (c === 3 && (await one('SELECT COUNT(*) AS n FROM guild_mem WHERE guild_id = ? AND cargo = 3', gid)).n >= 2)
    return err('A guilda pode ter até 2 sub-líderes.');
  /* a conta de sub-líderes também na gravação: duas promoções juntas deixavam três */
  const r = await pp(
    'UPDATE guild_mem SET cargo = ?1 WHERE user_id = ?2 AND guild_id = ?3 AND cargo < 4 AND (?1 < 3 OR (SELECT COUNT(*) FROM guild_mem WHERE guild_id = ?3 AND cargo = 3 AND user_id <> ?2) < 2)',
    c,
    t.user_id,
    gid,
  ).run();
  if (!r.meta.changes) return err('Não deu para mudar o cargo. Tente de novo.', 409);
  await DB.batch(diz(gid, `${await nome(t.user_id)} agora é ${CARGOS[c]}.`));
  await toca(gid);
  return ok();
}

async function lider({ u, DB, pp, diz, nome, toca, ok, gid, eu, pode, nao, alvo }) {
  if (!pode(4)) return nao;
  const t = await alvo();
  if (!t) return err('Escolha um membro.');
  /* quem passa a liderança vira sub-líder se houver vaga (são no máximo dois); se não houver, fica um cargo abaixo */
  /* as duas trocas numa gravação só, e só se quem passa ainda é o líder e o outro ainda está na guilda: dois pedidos
     juntos deixavam a guilda com dois líderes */
  const r = await pp(
    'UPDATE guild_mem SET cargo = CASE WHEN user_id = ?2 THEN 4 WHEN (SELECT COUNT(*) FROM guild_mem WHERE guild_id = ?3 AND cargo = 3 AND user_id <> ?2) < 2 THEN 3 ELSE 2 END WHERE guild_id = ?3 AND user_id IN (?1, ?2) AND (SELECT COUNT(*) FROM guild_mem WHERE guild_id = ?3 AND (user_id = ?2 OR (user_id = ?1 AND cargo = 4))) = 2',
    u.id,
    t.user_id,
    gid,
  ).run();
  if (!r.meta.changes) return err('Tente de novo.', 409);
  await DB.batch(diz(gid, `${eu} passou a liderança para ${await nome(t.user_id)}.`));
  await toca(gid);
  return ok();
}

async function expulsa({ m, nome, tira, ok, gid, eu, pode, nao, alvo }) {
  if (!pode(2)) return nao;
  const t = await alvo();
  if (!t || t.cargo >= m.cargo) return nao;
  await tira(t.user_id, gid, `${await nome(t.user_id)} foi retirado da guilda por ${eu}.`, 0);
  return ok();
}

async function sai({ u, DB, now, one, pp, avisa, tira, ok, gid, eu, pode }) {
  if (pode(4)) {
    const n = (await one('SELECT COUNT(*) AS n FROM guild_mem WHERE guild_id = ?', gid)).n;
    if (n > 1) return err('Passe a liderança para outro membro antes de sair.');
    await DB.batch([
      pp(
        'UPDATE guild_mem SET guild_id = 0, cargo = 0, contrib = 0, semx = 0, saiu = ? WHERE guild_id = ?',
        now + SAIU_MS,
        gid,
      ),
      pp('DELETE FROM guilds WHERE id = ?', gid),
      pp('DELETE FROM guild_ped WHERE guild_id = ?', gid),
      pp('DELETE FROM guild_log WHERE guild_id = ?', gid),
      pp('DELETE FROM guild_sal WHERE guild_id = ?', gid), // salão e mural ficavam para trás no banco
      pp('DELETE FROM guild_mural WHERE guild_id = ?', gid),
    ]);
    await avisa(u.id, null);
    return ok();
  }
  await tira(u.id, gid, `${eu} saiu da guilda.`, 1);
  return ok();
}

/* ação (campo "a" do pedido) → função */
/* mural de recados do salão (v124): qualquer membro escreve; o autor e os cargos altos apagam */
async function recado({ env, u, b, now, one, DB, pp, ok, gid, eu }) {
  const txt = String(b.txt || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
  if (txt.length < 2) return err('Escreva o recado.');
  if (ofensa(txt)) return err('Esse recado tem palavras que não são aceitas aqui.');
  if ((await mundo(env, { act: 'calado', uid: u.id })).ate > now) return err('Você está sem falar no momento.');
  if (freio('gr' + u.id, 1, 5000)) return err('Espere um pouco antes de escrever outro recado.'); // dez pedidos no mesmo instante passavam todos pela conta de 30 s
  const ult = await one('SELECT MAX(ts) AS t FROM guild_mural WHERE guild_id = ? AND user_id = ?', gid, u.id);
  if (ult && ult.t && now - ult.t < 30e3) return err('Espere um pouco antes de escrever outro recado.');
  await DB.batch([
    pp('INSERT INTO guild_mural (guild_id, user_id, nome, txt, ts) VALUES (?, ?, ?, ?, ?)', gid, u.id, eu, txt, now),
    pp(
      'DELETE FROM guild_mural WHERE guild_id = ?1 AND id NOT IN (SELECT id FROM guild_mural WHERE guild_id = ?1 ORDER BY id DESC LIMIT 30)',
      gid,
    ),
  ]);
  return ok();
}
async function recadoTira({ u, b, run, ok, gid, pode }) {
  const id = +b.id || 0;
  const r = pode(3)
    ? await run('DELETE FROM guild_mural WHERE id = ? AND guild_id = ?', id, gid)
    : await run('DELETE FROM guild_mural WHERE id = ? AND guild_id = ? AND user_id = ?', id, gid, u.id);
  return r.meta.changes ? ok() : err('Só quem escreveu ou a liderança apaga esse recado.');
}

export const acoesMembros = { recado, recadoTira, convida, aceita, recusa: aceita, cargo, lider, expulsa, sai };
