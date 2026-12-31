/* Porta de entrada de /api/*. A ordem das checagens é: CSRF, pedidos por minuto, rotas sem login, sessão, rotas com login,
   ADM. Chave da tabela: 'MÉTODO /caminho'; '*' aceita qualquer método; '/api/world/*' aceita qualquer chave. */
import { body } from '../comum/pedido.js';
import { err } from '../comum/resposta.js';
import { tabela } from '../comum/tabela.js';
import { schema } from '../persistencia/esquema.js';
import { pedidosDemais } from '../servicos/limites.js';
import { isAdmin, userOf } from '../servicos/sessao.js';
import { aponta } from '../servicos/vigia.js';
import * as adm from './rotas/adm.js';
import * as admContas from './rotas/adm-contas.js';
import * as contas from './rotas/contas.js';
import * as economia from './rotas/economia.js';
import * as guilda from './rotas/guilda.js';
import * as mundo from './rotas/mundo.js';
import * as ranks from './rotas/ranks.js';
import * as salvamento from './rotas/salvamento.js';
import * as sistema from './rotas/sistema.js';
import * as social from './rotas/social.js';
import * as tempoReal from './rotas/tempo-real.js';

const SEM_LOGIN = tabela(sistema.publicas, contas.publicas, mundo.publicas, ranks.publicas);
const COM_LOGIN = tabela(
  contas.rotas,
  guilda.rotas,
  social.rotas,
  salvamento.rotas,
  economia.rotas,
  mundo.rotas,
  adm.rotas,
  admContas.rotas,
  tempoReal.rotas,
);
const SO_ADM = tabela(adm.rotasAdm, social.rotasAdm);

const acha = (T, m, p) =>
  T.get(`${m} ${p}`) || T.get(`* ${p}`) || (p.startsWith('/api/world/') ? T.get(`${m} /api/world/*`) : undefined);

export async function api(req, env, url) {
  const m = req.method,
    p = url.pathname,
    ip = req.headers.get('cf-connecting-ip') || 'local';
  if (m !== 'GET' && m !== 'HEAD') {
    // CSRF: só aceita pedidos do próprio jogo
    if (req.headers.get('x-aldor') !== '1') return err('pedido recusado', 403);
    const o = req.headers.get('origin');
    if (o && o !== url.origin) return err('origem recusada', 403);
  }
  if (pedidosDemais(ip)) return err('Pedidos demais. Espere um minuto.', 429); // antes de tocar no banco
  await schema(env);
  const semLogin = acha(SEM_LOGIN, m, p);
  if (semLogin) return semLogin({ req, env, url, m, p, ip });
  const u = await userOf(req, env);
  if (!u) return err('Entre na sua conta.', 401);
  const comLogin = acha(COM_LOGIN, m, p);
  if (comLogin) return comLogin({ req, env, url, m, p, ip, u });
  /* ferramentas do ADM */
  if (p.startsWith('/api/admin/')) {
    if (!(await isAdmin(env, u))) {
      /* os comandos escritos no chat passam por outra porta: aqui só chega quem montou o pedido à mão */
      await aponta(env, u.id, 'adm', 'pediu ' + p.slice(0, 60)).catch(() => 0);
      return err('Só o ADM.', 403);
    }
    let b = {};
    if (m === 'POST')
      try {
        b = await body(req);
      } catch (e) {
        return err('Inválido.');
      }
    const soAdm = SO_ADM.get(`${m} ${p}`),
      r = soAdm && (await soAdm({ req, env, url, m, p, ip, u, b }));
    if (r) return r;
  }
  return err('não encontrado', 404);
}
