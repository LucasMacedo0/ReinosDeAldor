/* Registro de erros (painel do ADM) e faxina diária do que o servidor guarda.
   Erros: ficam só aqui, no storage do mundo, em até 80 linhas. O mesmo erro não repete linha: soma na conta. O jogo dos
   jogadores nunca recebe esta lista, então ela não pesa para ninguém. */
import { diaBR } from '../../comum/numeros.js';

const MAX = 80,
  DIA = 864e5;
/* o mesmo erro com números diferentes (linha, posição, FPS) é um erro só */
const chave = (o, e, v) => `${o}|${v}|${e.replace(/\d+([.,]\d+)?/g, '#')}`.slice(0, 200);

/* métodos do World */
export const Registro = {
  async anotaErro({ n, v = '', o = '', e, q = 1 }) {
    const k = chave(n === 'Servidor' ? 's' : 'j', e, v),
      L = (await this.ctx.storage.get('errs')) || [],
      i = L.findIndex(x => (x.k || chave('j', x.e, x.v)) === k),
      t = Date.now(),
      de = i >= 0 ? L.splice(i, 1)[0] : null;
    L.unshift({ k, t, t0: de ? de.t0 || de.t : t, q: (de ? de.q || 1 : 0) + q, n, v, o, e });
    await this.ctx.storage.put('errs', L.slice(0, MAX));
  },
  /* erro do próprio servidor: vai para o registro da Cloudflare e para o painel. Um erro que se repete em laço é
     juntado e gravado no máximo a cada 30 s, para não gastar o plano */
  falha(onde, erro) {
    const e = `${onde}: ${String((erro && erro.stack) || erro)
        .split('\n')
        .slice(0, 3)
        .map(l => l.trim())
        .join(' < ')}`.slice(0, 300),
      F = (this.falhas = this.falhas || new Map()),
      f = F.get(e) || { t: 0, q: 0 },
      t = Date.now();
    f.q++;
    F.set(e, f);
    if (F.size > 50) F.delete(F.keys().next().value);
    if (t - f.t < 30e3) return;
    console.error('erro no servidor:', e, f.q > 1 ? `(${f.q} vezes)` : '');
    const q = f.q;
    f.t = t;
    f.q = 0;
    return this.anotaErro({ n: 'Servidor', o: onde, e, q }).catch(() => {});
  },
  /* sem chave: apaga tudo. Não volta mais */
  async apagaErros(k) {
    const L = (await this.ctx.storage.get('errs')) || [],
      R = k ? L.filter(x => (x.k || chave('j', x.e, x.v)) !== k) : [];
    if (R.length) await this.ctx.storage.put('errs', R);
    else await this.ctx.storage.delete('errs');
    if (!k && this.falhas) this.falhas.clear();
    return L.length - R.length;
  },
  async listaErros() {
    return ((await this.ctx.storage.get('errs')) || []).map(x => ({ ...x, k: x.k || chave('j', x.e, x.v) }));
  },

  /* uma vez por dia: joga fora só o que já foi usado ou venceu. Personagens, contas, guildas, compras, ranks e cópias de
     segurança nunca passam por aqui */
  async faxina(t) {
    if (t - ((await this.ctx.storage.get('fax')) || 0) < 22 * 36e5) return;
    await this.ctx.storage.put('fax', t);
    const S = this.ctx.storage,
      fora = [],
      grupos = new Set(
        this.all()
          .map(([, a]) => a.party)
          .filter(Boolean),
      );
    for (const [k, v] of await S.list({ prefix: 'g' }))
      if (/^g\d+$/.test(k)) t - ((v && v.t) || 0) > DIA ? fora.push(k) : grupos.add(v.p);
    for (const k of (await S.list({ prefix: 'gv' })).keys()) if (!grupos.has(k.slice(2))) fora.push(k);
    const hoje = diaBR(t);
    for (const [k, v] of await S.list({ prefix: 'pd' })) if (v && v.d !== hoje) fora.push(k);
    for (const [k, v] of await S.list({ prefix: 'ep' })) if (t - ((v && v.t) || 0) > DIA) fora.push(k);
    for (const [k, v] of await S.list({ prefix: 'evp' }))
      if (!(Array.isArray(v) && v.some(q => t - q.em < 7 * DIA))) fora.push(k);
    for (const [k, v] of await S.list({ prefix: 'cl' })) if (t - ((v && v.t) || 0) > 7 * DIA) fora.push(k); // o salvamento já contou
    for (const [k, v] of await S.list({ prefix: 'hf' })) if (t - v > DIA) fora.push(k);
    for (const [k, v] of await S.list({ prefix: 'cv' })) if (!(t - v < 36e5)) fora.push(k); // convite de grupo que ninguém aceitou
    for (let i = 0; i < fora.length; i += 128) await S.delete(fora.slice(i, i + 128));
    const D = (sql, ...v) => this.env.DB.prepare(sql).bind(...v);
    await this.env.DB.batch([
      D('DELETE FROM grants WHERE (used = 1 AND ts < ?) OR ts < ?', t - 30 * DIA, t - 60 * DIA), // prêmio já entregue, ou vencido (vale por 30 dias)
      /* presente já aceito. Fica enquanto houver cópia de personagem mais velha que ele: ao restaurar, o jogo confere os presentes dados */
      D(
        'DELETE FROM presentes WHERE st = 1 AND ts < ? AND ts < COALESCE((SELECT MIN(x) FROM (SELECT MIN(created) AS x FROM backups UNION ALL SELECT MIN(updated) FROM saves)), 9e15)',
        t - 30 * DIA,
      ),
      D('DELETE FROM flags WHERE done = 1 AND ts < ?', t - 30 * DIA), // suspeita já resolvida
      D('DELETE FROM vigia WHERE ts < ? AND livre < ?', t - 40 * DIA, t),
      D('DELETE FROM reports WHERE done = 1 AND ts < ?', t - 60 * DIA), // denúncia já fechada
      D('DELETE FROM admlog WHERE ts < ?', t - 90 * DIA),
      D('DELETE FROM visitas WHERE dia < ?', hoje - 60), // os números do painel usam 14 dias
      D('DELETE FROM sessions WHERE expires < ?', t),
    ]);
  },
};
