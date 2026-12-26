/* Ações de quem ainda não tem guilda: criar, pedir entrada e responder convite. */
import { err } from '../../comum/resposta.js';
import { cobra } from '../cobranca.js';
import { CRIA, SRV, brasaoOk } from '../guilda.js';
import { ofensa } from '../moderacao.js';

async function cria({ env, u, b, now, one, run, entra, espera, ok }) {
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
  const cn = await cobra(env, u, String(b.id), CRIA.ouro);
  if (cn === -1) return err('Falta ouro para criar a guilda.');
  let g;
  try {
    g = (await run('INSERT INTO guilds (srv, nome, chave, icone, created) VALUES (?, ?, ?, ?, ?)', SRV, n, ch, ic, now))
      .meta.last_row_id;
  } catch (e) {
    return err('Já existe uma guilda com esse nome.');
  }
  const e = await entra(u.id, g, 4);
  if (e) {
    await run('DELETE FROM guilds WHERE id = ?', g);
    return err(e);
  }
  return ok({ custo: CRIA.ouro, cn });
}

async function pede({ u, b, a, now, one, run, toca, entra, espera, ok }) {
  if (espera) return err(espera);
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
