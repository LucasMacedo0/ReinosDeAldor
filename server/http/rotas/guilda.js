/* Rotas da guilda. GET devolve o estado; POST traz a ação no campo "a" (funções em servicos/guilda/). */
import { body } from '../../comum/pedido.js';
import { err, json } from '../../comum/resposta.js';
import { tabela } from '../../comum/tabela.js';
import { SAIU_MS, guildaCurta, vagas } from '../../servicos/guilda.js';
import { acoesCofre } from '../../servicos/guilda/cofre.js';
import { contextoGuilda } from '../../servicos/guilda/contexto.js';
import { acoesMembros } from '../../servicos/guilda/membros.js';
import { acoesSemGuilda } from '../../servicos/guilda/sem-guilda.js';
import { salao } from '../../servicos/salao.js';
import { isAdmin } from '../../servicos/sessao.js';

const SEM_GUILDA = tabela(acoesSemGuilda),
  COM_GUILDA = tabela(acoesMembros, acoesCofre);

async function guilda({ req, env, url, u }) {
  const base = contextoGuilda(env, u),
    { DB, now, one, fecha, nome, estado } = base;
  if (req.method === 'GET') {
    if (url.searchParams.get('salao')) {
      const m = await one('SELECT * FROM guild_mem WHERE user_id = ?', u.id),
        g = m && m.guild_id && (await one('SELECT * FROM guilds WHERE id = ?', m.guild_id));
      return g ? json(await salao(env, g, m)) : err('Você não está numa guilda.');
    }
    if (url.searchParams.get('curta')) return json({ g: await guildaCurta(env, u.id) });
    if (url.pathname === '/api/guildas') {
      const q = String(url.searchParams.get('q') || '')
        .slice(0, 16)
        .replace(/[%_]/g, '');
      const L = (
        await DB.prepare(
          'SELECT g.id, g.nome, g.icone, g.lvl, g.modo, (SELECT COUNT(*) FROM guild_mem m WHERE m.guild_id = g.id) AS n FROM guilds g WHERE g.nome LIKE ? ORDER BY g.lvl DESC, g.tot DESC LIMIT 40',
        )
          .bind('%' + q + '%')
          .all()
      ).results;
      for (const x of L) x.vagas = vagas(x.lvl);
      return json(L);
    }
    return json(await estado());
  }
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  const [[m, g0], eu] = await Promise.all([
      DB.batch([
        base.pp('SELECT * FROM guild_mem WHERE user_id = ?', u.id),
        base.pp(
          'SELECT * FROM guilds WHERE id = (SELECT guild_id FROM guild_mem WHERE user_id = ? AND guild_id > 0)',
          u.id,
        ),
      ]).then(L => L.map(r => r.results[0])),
      nome(u.id),
    ]),
    dentro = m && m.guild_id > 0,
    a = String(b.a || ''),
    livre = !!b.livre && (await isAdmin(env, u)),
    falta = m ? m.saiu - now : 0,
    espera =
      !livre && falta > 0 && falta <= SAIU_MS
        ? `Você saiu de uma guilda há pouco. Espere ${Math.max(1, Math.ceil(falta / 60e3))} min.`
        : '',
    ok = async x => json({ ...(x || {}), ...(await estado()) }),
    /* espera os avisos do mundo, que correm ao mesmo tempo que a resposta é montada */
    fim = async r => {
      const q = await r;
      await Promise.all(base.avisos);
      return q;
    };
  const c = { ...base, env, u, b, a, m, livre, espera, ok };
  if (!dentro) {
    const acao = SEM_GUILDA.get(a);
    if (acao) return fim(acao(c));
    return err('Você não está numa guilda.');
  }
  const gid = m.guild_id,
    g = await fecha(g0);
  if (!g) return err('Guilda não encontrada.');
  const pode = c => m.cargo >= c,
    nao = err('Seu cargo não permite isso.', 403),
    alvo = async () =>
      +b.uid === u.id ? null : one('SELECT * FROM guild_mem WHERE user_id = ? AND guild_id = ?', +b.uid || 0, gid);
  const acao = COM_GUILDA.get(a);
  if (acao) return fim(acao({ ...c, gid, g, eu, pode, nao, alvo }));
  return err('Ação desconhecida.');
}

export const rotas = { '* /api/guilda': guilda, 'GET /api/guildas': guilda };
