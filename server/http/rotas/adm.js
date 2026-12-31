/* Rotas do ADM: tempo, códigos, eventos, chefe, avisos, invasão, suspeitos, cópia e números. As de "rotasAdm" só são chamadas depois que o roteador confere o ADM. */
import { lista, perdoa } from '../../servicos/vigia.js';
import { horasOk } from '../../../client/src/compartilhado/invasao-motor.js';
import { num } from '../../comum/numeros.js';
import { body } from '../../comum/pedido.js';
import { err, json } from '../../comum/resposta.js';
import { clip } from '../../comum/texto.js';
import { admLog } from '../../persistencia/registro.js';
import { mundo } from '../../servicos/mundo-vivo.js';
import { numeros } from '../../servicos/numeros-adm.js';
import { cleanReward } from '../../servicos/premios.js';
import { isAdmin } from '../../servicos/sessao.js';

async function mudaTempo({ req, env, u }) {
  // hora e clima do servidor, e atualização forçada: só ADM
  if (!(await isAdmin(env, u))) return err('Só o ADM.', 403);
  let b;
  try {
    b = await body(req);
  } catch (e) {
    return err('Inválido.');
  }
  if ('atualiza' in b) {
    const nome = clip(String(b.atualiza || '').trim(), 24);
    const r = await mundo(env, { act: 'atualiza', nome, todos: !nome || nome.toLowerCase() === 'todos' });
    await admLog(env, u, `mandou atualizar o jogo: ${nome || 'todos'} (${r.n})`);
    return json(r);
  }
  const o = { act: 'tempo' };
  if ('hora' in b) {
    const h = +b.hora;
    if (!(h >= 0 && h < 24)) return err('A hora vai de 0 a 23.');
    o.hora = h;
  }
  if ('clima' in b) {
    if (!['', 'clear', 'rain', 'snow'].includes(b.clima)) return err('Clima inválido.');
    o.clima = b.clima;
  }
  if ('estacao' in b) {
    if (!['', 'primavera', 'verao', 'outono', 'inverno'].includes(b.estacao)) return err('Estação inválida.');
    o.estacao = b.estacao;
  }
  if (!('hora' in o) && !('clima' in o) && !('estacao' in o)) return err('Inválido.');
  const r = await mundo(env, o);
  await admLog(
    env,
    u,
    'estacao' in o
      ? `mudou a estação: ${o.estacao || 'automática'}`
      : 'hora' in o
        ? `mudou a hora do servidor para ${Math.floor(o.hora)}h`
        : `mudou o clima: ${{ clear: 'limpo', rain: 'chuva', snow: 'neve' }[o.clima] || 'automático'}`,
  );
  return json(r);
}

async function listaCodigos({ env }) {
  return json(
    (await env.DB.prepare('SELECT * FROM codes ORDER BY created DESC LIMIT 100').all()).results.map(c => ({
      ...c,
      reward: JSON.parse(c.reward),
    })),
  );
}

async function mudaCodigo({ env, u, b }) {
  const code = clip(
    String(b.code || '')
      .trim()
      .toUpperCase(),
    24,
  );
  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) return err('O código precisa ter de 3 a 24 letras ou números, sem espaço.');
  if (b.act === 'del') {
    await env.DB.prepare('DELETE FROM codes WHERE code = ?').bind(code).run();
    await admLog(env, u, 'apagou o código ' + code);
    return json({ ok: true });
  }
  const rw = cleanReward(b.reward);
  if (!Object.keys(rw).filter(k => k !== 'msg').length) return err('Escolha pelo menos um prêmio.');
  if (await env.DB.prepare('SELECT 1 FROM codes WHERE code = ?').bind(code).first())
    return err('Já existe um código com esse nome.', 409);
  await env.DB.prepare('INSERT INTO codes (code, reward, max, expires, created) VALUES (?, ?, ?, ?, ?)')
    .bind(
      code,
      JSON.stringify(rw),
      num(b.max, 0, 1e6) | 0,
      num(b.dias, 0, 3650) ? Date.now() + num(b.dias, 0, 3650) * 864e5 : 0,
      Date.now(),
    )
    .run();
  await admLog(env, u, 'criou o código ' + code);
  return json({ ok: true });
}

async function ligaEvento({ env, u, b }) {
  const ev = {
    xp: num(b.xp, 1, 10, 1),
    drop: num(b.drop, 1, 10, 1),
    gold: num(b.gold, 1, 10, 1),
    until: b.min ? Date.now() + num(b.min, 1, 10080) * 60e3 : 0,
  };
  const v = ev.until && (ev.xp > 1 || ev.drop > 1 || ev.gold > 1) ? JSON.stringify(ev) : '{}';
  await env.DB.prepare(
    "INSERT INTO world (k, v, updated, by_user) VALUES ('_evento', ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated = excluded.updated",
  )
    .bind(v, Date.now(), u.id)
    .run();
  await mundo(env, { act: 'ev', ev: JSON.parse(v) });
  await admLog(env, u, v === '{}' ? 'desligou o evento' : `evento xp ×${ev.xp}, drop ×${ev.drop}, ouro ×${ev.gold}`);
  return json({ ok: true, ev: JSON.parse(v) });
}

async function ligaNatal({ env, u, b }) {
  const on = b.on ? 1 : 0;
  await env.DB.prepare(
    "INSERT INTO world (k, v, updated, by_user) VALUES ('_natal', ?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated = excluded.updated",
  )
    .bind(String(on), Date.now(), u.id)
    .run();
  await mundo(env, { act: 'natal', on });
  await admLog(env, u, on ? 'ligou o evento de Natal' : 'desligou o evento de Natal');
  return json({ ok: true, on });
}

async function soltaChefe({ env, u, b }) {
  if (b.act === 'del') {
    await mundo(env, { act: 'bossdel' });
    return json({ ok: true });
  }
  const r = await mundo(env, {
    act: 'boss',
    key: clip(b.key, 30),
    name: clip(b.name, 40),
    spr: clip(b.spr, 60),
    city: clip(b.city, 40),
    x: b.x | 0,
    y: b.y | 0,
    hp: num(b.hp, 50, 500000, 2000),
    min: num(b.min, 1, 120, 20),
  });
  if (r.error) return err(r.error);
  await admLog(env, u, 'soltou o chefe ' + clip(b.name, 40));
  return json(r);
}

async function avisaTodos({ env, u, b }) {
  const t = clip(String(b.text || '').trim(), 200);
  if (!t) return err('Escreva o aviso.');
  const r = await mundo(env, { act: 'say', text: t });
  await admLog(env, u, 'aviso: ' + t);
  return json({ ok: true, n: r.n });
}

async function listaSuspeitos({ env }) {
  return json(
    (
      await env.DB.prepare(
        'SELECT f.*, u.login FROM flags f JOIN users u ON u.id = f.user_id WHERE f.done = 0 ORDER BY f.id DESC LIMIT 80',
      ).all()
    ).results,
  );
}

/* cópia de todos os jogadores para o ADM guardar (sem senha nem e-mail), em partes */
async function copiaJogadores({ env, url }) {
  const de = Math.max(0, Math.floor(+url.searchParams.get('de') || 0)),
    L = (
      await env.DB.prepare(
        'SELECT c.rowid AS r, u.login, c.user_id, c.id, c.name, c.lvl, c.data, c.srv, c.updated, c.deleted FROM chars c JOIN users u ON u.id = c.user_id WHERE c.rowid > ? ORDER BY c.rowid LIMIT 40',
      )
        .bind(de)
        .all()
    ).results,
    extra = de
      ? {}
      : {
          metas: (await env.DB.prepare('SELECT user_id, data FROM metas').all()).results,
          mundo: (await env.DB.prepare('SELECT k, v FROM world').all()).results,
          guildas: (await env.DB.prepare('SELECT * FROM guilds').all()).results,
          membros: (await env.DB.prepare('SELECT * FROM guild_mem').all()).results,
          amigos: (await env.DB.prepare('SELECT * FROM friends').all()).results,
        };
  return json({ ...extra, L, prox: L.length === 40 ? L[39].r : 0 });
}

const listaVigia = async ({ env }) => json(await lista(env));

async function fechaSuspeito({ env, b }) {
  if (b.uid) await perdoa(env, +b.uid);
  if (b.uid)
    await env.DB.prepare(
      "UPDATE chars SET srv = json_set(srv, '$.b.s', 0) WHERE user_id = ? AND json_extract(srv, '$.b.s') > 0",
    )
      .bind(+b.uid)
      .run();
  await env.DB.prepare(b.uid ? 'UPDATE flags SET done = 1 WHERE user_id = ?' : 'UPDATE flags SET done = 1 WHERE id = ?')
    .bind(+(b.uid || b.id) || 0)
    .run();
  return json({ ok: true });
}

async function painelNumeros({ env }) {
  return json(await numeros(env));
}

async function leInvasao({ env }) {
  return json(await mundo(env, { act: 'invget' }));
}

async function comecaEvento({ env, u, b }) {
  if (b.act !== 'ja') return; // o roteador responde 404
  const r = await mundo(env, { act: 'evja', k: clip(b.k, 12) });
  if (r.error) return err(r.error);
  await admLog(env, u, 'começou o evento ' + clip(b.k, 12));
  return json(r);
}

async function mudaInvasao({ env, u, b }) {
  const r = await mundo(env, b.act === 'ja' ? { act: 'invja' } : { act: 'invcfg', horas: horasOk(b.horas) });
  if (r.error) return err(r.error);
  await admLog(
    env,
    u,
    b.act === 'ja' ? 'começou uma invasão' : 'mudou os horários da invasão: ' + (r.horas.join(', ') || 'desligada'),
  );
  return json(r);
}

async function leRegistro({ env }) {
  return json((await env.DB.prepare('SELECT login, what, ts FROM admlog ORDER BY id DESC LIMIT 80').all()).results);
}

async function estadoGeral({ env }) {
  const [a, c, d, r, f] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n FROM users'),
    env.DB.prepare('SELECT COUNT(*) AS n, MAX(lvl) AS top FROM chars WHERE deleted = 0'),
    env.DB.prepare('SELECT COUNT(DISTINCT user_id) AS n FROM chars WHERE updated > ?').bind(Date.now() - 864e5),
    env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE done = 0'),
    env.DB.prepare('SELECT COUNT(*) AS n FROM flags WHERE done = 0'),
  ]);
  const l = await mundo(env, { act: 'list' });
  return json({
    users: a.results[0].n,
    chars: c.results[0].n,
    top: c.results[0].top,
    day: d.results[0].n,
    reports: r.results[0].n,
    flags: f.results[0].n,
    online: Array.isArray(l) ? l : [],
    boss: (await mundo(env, { act: 'bossget' })).boss || null,
    errs: (await mundo(env, { act: 'errsget' })).errs || [],
    net: (await mundo(env, { act: 'netget' })).net || null,
  });
}

/* apaga os erros guardados: um só (k) ou todos */
async function apagaErros({ env, b }) {
  const r = await mundo(env, { act: 'errsdel', k: b.k ? clip(String(b.k), 200) : '' });
  return json({ ok: true, n: r.n || 0 });
}

/* com login: u é a conta */
export const rotas = { 'POST /api/admin/mundo': mudaTempo };

/* só ADM: o roteador já conferiu; b é o corpo do pedido */
export const rotasAdm = {
  'GET /api/admin/codes': listaCodigos,
  'POST /api/admin/codes': mudaCodigo,
  'POST /api/admin/event': ligaEvento,
  'POST /api/admin/natal': ligaNatal,
  'POST /api/admin/boss': soltaChefe,
  'POST /api/admin/say': avisaTodos,
  'POST /api/admin/errs': apagaErros,
  'GET /api/admin/flags': listaSuspeitos,
  'GET /api/admin/vigia': listaVigia,
  'GET /api/admin/copia': copiaJogadores,
  'POST /api/admin/flags': fechaSuspeito,
  'GET /api/admin/numeros': painelNumeros,
  'GET /api/admin/invasao': leInvasao,
  'POST /api/admin/evento': comecaEvento,
  'POST /api/admin/invasao': mudaInvasao,
  'GET /api/admin/log': leRegistro,
  'GET /api/admin/stats': estadoGeral,
};
