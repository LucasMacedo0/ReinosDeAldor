/* Ações de quem ainda não tem guilda: criar, pedir entrada e responder convite. */
import { err } from '../../comum/resposta.js';
import { cobra, recusou } from '../cobranca.js';
import { CRIA, SRV, brasaoOk } from '../guilda.js';
import { ofensa } from '../moderacao.js';
import { freio } from '../limites.js';

async function cria({ env, u, b, now, one, pp, entrou, espera, ok }) {
  const n = String(b.nome || '')
    .trim()
    .replace(/ +/g, ' ');
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ]+( [A-Za-zÀ-ÖØ-öø-ÿ]+)*$/.test(n)) return err('O nome só pode ter letras.');
  if (n.length < 3 || n.length > 16) return err('O nome precisa ter de 3 a 16 letras.');
  if (ofensa(n)) return err('Esse nome não é permitido.');
  const ic = brasaoOk(b.icone);
  if (!ic) return err('Brasão inválido.');
  const c = await one(
    "SELECT lvl, json_extract(data, '$.gold') AS g FROM chars WHERE user_id = ? AND id = ? AND deleted = 0",
    u.id,
    String(b.id || ''),
  );
  if (!c || c.lvl < CRIA.lvl) return err(`Para criar uma guilda o personagem precisa do nível ${CRIA.lvl}.`);
  if (!(c.g >= CRIA.ouro)) return err('Falta ouro para criar a guilda.');
  if (espera) return err(espera);
  const ch = n
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (await one('SELECT 1 AS x FROM guilds WHERE chave = ?', ch)) return err('Já existe uma guilda com esse nome.');
  /* pagamento, guilda e liderança na mesma transação: nome repetido ou jogador que já entrou em outra guilda desfaz tudo */
  let cn;
  try {
    cn = await cobra(env, u, String(b.id), CRIA.ouro, () => [
      pp('INSERT INTO guilds (srv, nome, chave, icone, created) VALUES (?, ?, ?, ?, ?)', SRV, n, ch, ic, now),
      pp(
        'INSERT INTO guild_mem (user_id, guild_id, cargo, entrou) VALUES (?1, (SELECT id FROM guilds WHERE chave = ?2), 4, ?3) ON CONFLICT(user_id) DO UPDATE SET guild_id = CASE WHEN guild_mem.guild_id = 0 THEN excluded.guild_id END, cargo = 4, contrib = 0, semx = 0, entrou = excluded.entrou',
        u.id,
        ch,
        now,
      ),
    ]);
  } catch (e) {
    if (!recusou(e)) throw e;
    return err(/UNIQUE/.test(e.message) ? 'Já existe uma guilda com esse nome.' : 'Você já está numa guilda.');
  }
  if (cn === -1) return err('Falta ouro para criar a guilda.');
  await entrou(u.id, await one('SELECT * FROM guilds WHERE chave = ?', ch), 4);
  return ok({ custo: CRIA.ouro, cn });
}

async function pede({ u, b, a, now, one, run, toca, entra, espera, ok }) {
  if (espera) return err(espera);
  if (freio('gp' + u.id, 8, 60e3)) return err('Muitos pedidos seguidos. Espere um minuto.', 429);
  const g = await one('SELECT * FROM guilds WHERE id = ?', +b.gid || 0);
  if (!g) return err('Essa guilda não existe mais.');
  const cv = await one('SELECT conv FROM guild_ped WHERE guild_id = ? AND user_id = ?', g.id, u.id);
  if ((cv && cv.conv) || g.modo === 0) {
    const e = await entra(u.id, g.id);
    return e ? err(e) : ok();
  }
  if (a === 'aceitaConv') return err('Esse convite não vale mais.');
  if ((await one('SELECT COUNT(*) AS n FROM guild_ped WHERE user_id = ? AND conv = 0', u.id)).n >= 5)
    return err('Você já tem 5 pedidos esperando.');
  await run('INSERT OR IGNORE INTO guild_ped (guild_id, user_id, conv, ts) VALUES (?, ?, 0, ?)', g.id, u.id, now);
  await toca(g.id);
  return ok();
}

async function recusaConv({ u, b, run, ok }) {
  await run('DELETE FROM guild_ped WHERE guild_id = ? AND user_id = ?', +b.gid || 0, u.id);
  return ok();
}

/* ação (campo "a" do pedido) → função */
export const acoesSemGuilda = { cria, pede, aceitaConv: pede, recusaConv, desiste: recusaConv };
