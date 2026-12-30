import { CH, ADMF, saveAcct } from '../servicos/conta.js';
import { STATS, OURO_DG } from '../regras/atributos.js';
import { RUN } from '../core/estado.js';
import { GATHER, GEMS, MATS, gemaCorte } from '../dados/itens.js';
import { gainXp } from '../jogo/heroi/experiencia.js';
import { SORTE, recebeItem, lootGem, gemVenda } from '../jogo/heroi/saque.js';
import { guardaPeca } from '../jogo/pets/equipamento.js';
import { FISH, RODS } from '../dados/peixes.js';
import { SEEDS } from '../dados/horta.js';
import { OFICIO } from '../compartilhado/oficios-regras.js';
import { petPecaNova } from '../compartilhado/oficina-regras.js';
import { CLOUD, cloudFlush } from '../servicos/nuvem.js';
import { ENTREGA, encomenda, pede } from './livro.js';
import { log } from '../interface/base.js';
/* =====================================================================
   COLHEITA (v181) — os monstros que caem vão para o servidor em pacotes, e é ele que diz quanto deram: experiência, ouro, itens,
   gemas e peças de pet. Aqui o jogo só guarda o que chegou. Um pacote por vez; sem resposta, o mesmo pacote sai de novo.
   ===================================================================== */
const COL = { fila: [], ida: null, n: (Date.now() / 1000) | 0, t: 0 };
/* online o prêmio vem do servidor; aberto do arquivo, o jogo faz a conta */
const colheOn = () => !!(window.ONLINE && !ADMF.vg);

/* m = monstro que caiu · o.x, o.g = o que ele vale antes dos bônus · o.p = 'fora' ou 'estrada' para os do mundo aberto */
function colhe(m, o = {}) {
  COL.fila.push({
    ch: CH,
    run: RUN,
    p: o.p || '',
    d: RUN ? RUN.d.id : '',
    nv: m.lvl,
    pm: o.pm || 1,
    z: [
      m.key || '',
      m.boss ? 1 : 0,
      m.sec ? 2 : m.elite ? 1 : 0,
      o.x ?? m.xp,
      o.g ?? m.gold,
      m.heroic || 0,
      o.novo ? 1 : 0,
    ],
  });
  if (COL.fila.length > 400) COL.fila.shift();
}
function manda() {
  if (!SORTE.manda || !SORTE.manda()) return;
  if (COL.ida) {
    if (Date.now() - COL.ida.t > 6000) {
      COL.ida.t = Date.now();
      SORTE.manda(COL.ida.o);
    }
    return;
  }
  COL.fila = COL.fila.filter(q => q.ch === CH);
  const a = COL.fila[0];
  if (!a) return;
  /* o pacote é de um lugar e de um andar só */
  const L = [];
  while (COL.fila.length && L.length < 40) {
    const q = COL.fila[0];
    if (q.run !== a.run || q.p !== a.p || q.nv !== a.nv || q.pm !== a.pm) break;
    L.push(COL.fila.shift());
  }
  const B = (STATS && STATS.B) || {},
    o = {
      t: 'mt',
      i: ++COL.n,
      p: a.p,
      d: a.d,
      nv: a.nv,
      pm: a.pm,
      bx: B.xp || 0,
      bg: B.gold || 0,
      bm: B.mf || 0,
      L: L.map(q => q.z),
    };
  COL.ida = { o, t: Date.now(), ch: CH, run: a.run };
  SORTE.manda(o);
}
setInterval(manda, 700);

function guardaGema(k, auto) {
  const [id, t] = k.split('_');
  if (auto && lootGem(+t)) CH.gold += gemVenda(+t);
  else {
    CH.gems[k] = (CH.gems[k] || 0) + 1;
    log(`Gema obtida: ${GEMS.find(G => G.id === id).n} ${gemaCorte(id, +t)}.`, 'p');
  }
}
/* ofícios e baús: pede ao servidor e guarda o que ele mandar. faz(d) recebe o prêmio já guardado, para a mensagem na tela.
   o.auto = gema pequena pode ser vendida sozinha, como a que cai de monstro */
async function oficio(of1, m, faz, o = {}) {
  const dono = CH;
  let d;
  if (!window.ONLINE) {
    const G = {
      GATHER,
      FISH,
      RODS,
      OURO_DG,
      SEMENTES: Object.fromEntries(SEEDS.map(q => [q.id, q.da])),
      VEIOS: o.veios,
    };
    d = OFICIO[of1](
      G,
      { lvl: CH.lvl, prof: CH.prof, pic: (CH.tools || {}).picareta || 0, rod: CH.rod || 0 },
      m,
      o.guardado,
    );
    if (d) {
      d.gm = (d.gemas || []).map(n => GEMS[Math.floor(Math.random() * GEMS.length)].id + '_' + n);
      if (d.pet) d.pet = petPecaNova(d.pet);
    }
  } else if (o.certo) {
    /* colheita e baú: entram na fila que salva com o personagem, e chegam mesmo se a internet cair agora */
    encomenda({ k: 'of', of1, ...m, auto: o.auto ? 1 : 0 }, r => faz && r.d && faz(r.d));
    return;
  } else {
    const r = await pede('of', { of1, ...m }, true);
    d = r && r.d;
  }
  if (!d || CH !== dono) return o.falhou && o.falhou();
  recebeOficio(d, o.auto);
  if (faz) faz(d);
}
function recebeOficio(d, auto) {
  CH.gold += d.ouro || 0;
  CH.ph = (CH.ph || 0) + (d.ph || 0);
  CH.pm = (CH.pm || 0) + (d.pm || 0);
  for (const k in d.mats || {}) CH.mats[k] = (CH.mats[k] || 0) + d.mats[k];
  for (const k of d.gm || []) guardaGema(k, auto);
  if (d.pet) guardaPeca(d.pet, 0, 1);
}
ENTREGA.of = (r, o) => r.d && recebeOficio(r.d, o.auto);

/* v182: a ficha só é salva de novo se o herói mudou desde a última vez, ou depois de um minuto. Sem isso, quem estava fraco para o lugar salvava a conta
   inteira a cada pacote de monstros, e o jogo dava trancos */
const fichaDe = c => {
  const E = c.eq || {};
  let k = c.id + '|' + c.lvl + '|' + c.spec;
  for (const s in E)
    if (E[s]) k += '|' + E[s].uid + '+' + (E[s].ref || 0) + '/' + (E[s].enc ? JSON.stringify(E[s].enc) : '');
  return k;
};
let fichaSalva = '',
  fichaT = 0;
function colheChega(m) {
  const q = COL.ida;
  if (!q || m.i !== q.o.i) return;
  if (m.fraco && !q.o.v && q.ch === CH) {
    q.o.v = 1;
    const k = fichaDe(CH);
    if (k === fichaSalva && Date.now() - fichaT < 60e3) {
      q.t = Date.now();
      SORTE.manda(q.o);
      return;
    }
    fichaSalva = k;
    fichaT = Date.now();
    q.t = Date.now() + 9000;
    CLOUD.dirty = true;
    Promise.resolve(cloudFlush()).finally(() => {
      q.t = Date.now();
      if (COL.ida === q && SORTE.manda) SORTE.manda(q.o);
    });
    return;
  }
  COL.ida = null;
  if (q.ch !== CH) return; // trocou de personagem: o prêmio fica na conta do outro
  const R = RUN === q.run ? RUN : null,
    x = (+m.x || 0) * (ADMF.xp || 1),
    g = +m.g || 0;
  CH.gold += g;
  if (R) {
    R.gold += g;
    R.xp += x;
  }
  if (x > 0) gainXp(x);
  for (const it of m.it || []) recebeItem(it, q.run);
  for (const k of m.gm || []) guardaGema(k, 1);
  for (const e of m.pt || []) guardaPeca(e, 0, 1);
  for (const k in m.mt || {}) {
    CH.mats[k] = (CH.mats[k] || 0) + m.mt[k];
    log(
      k === 'presente'
        ? 'Você recuperou um Presente Roubado!'
        : k === 'pedaco_chave'
          ? `Pedaço da Chave do Covil (${CH.mats[k]}).`
          : `${MATS[k] ? MATS[k].n : k} ×${m.mt[k]}`,
      'y',
    );
  }
  if ((m.it || []).length || (m.pt || []).length) saveAcct();
  manda();
}

export { oficio, colhe, colheOn, colheChega, COL };
