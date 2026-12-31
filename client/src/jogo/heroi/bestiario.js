import '../eventos/viajante.js'; // ordem de carga
import { fmt, esc } from '../../core/util.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { MONS } from '../../core/estado.js';
import { MONSTERS } from '../../dados/monstros.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { TIT_LIVRO } from '../../compartilhado/titulos-livro.js';
import { DG_NV } from '../../dados/dungeons/niveis.js';
import { TIT_EXTRA } from '../../dados/eventos.js';
import { killMon, $set_killMon } from '../combate/dano.js';
import { ganhaTitulo } from '../dungeon/torre.js';
import { openWin, ic } from '../../interface/base.js';
/* =====================================================================
   LIVRO DE MONSTROS (v127) — marca cada monstro que o herói já derrotou
   e diz onde cada um vive. Uma página por dungeon; completar a página
   (todos os monstros dela, chefe incluído) dá um título. Título é só
   enfeite: não dá bônus.
   CH.best = { chaveDoMonstro: quantos derrotou }
   ===================================================================== */
/* as páginas: dungeons comuns, na ordem em que o jogador chega nelas */
const PAGINAS = DUNGEONS.filter(d => !d.evento && !d.torre && !d.mina && !d.guilda && TIT_LIVRO[d.id]).map(d => {
  const K = new Set([...d.monstros, d.chefe]);
  for (const a of d.andares || []) {
    (a.monstros || []).forEach(k => K.add(k));
    if (a.chefe) K.add(a.chefe);
  }
  return {
    id: d.id,
    nome: d.nome,
    nv: (DG_NV[d.id] || [d.nivel || 1])[0],
    mons: [...K].filter(k => MONSTERS[k]),
    chefes: new Set([d.chefe, ...(d.andares || []).map(a => a.chefe).filter(Boolean)]),
    tit: TIT_LIVRO[d.id],
  };
});
for (const p of PAGINAS)
  TIT_EXTRA.push({ n: p.tit, c: '#d8c08a', g: 'Livro de monstros', d: `Derrote todos os monstros de ${p.nome}` });
const livro = () => CH.best || (CH.best = {});
const completa = p => p.mons.every(k => livro()[k] > 0);
/* conta a derrota (só monstro de verdade: fantoche, totem e chefe do mundo ficam de fora) */
const killMon0 = killMon;
$set_killMon(function (m) {
  const antes = m && m.hp,
    n0 = CH && CH.kills;
  const r = killMon0(m);
  /* uma vez por monstro; em grupo, quem entrou conta quando dá o golpe final no seu jogo */
  if (CH && m && m.key && MONSTERS[m.key] && !m.dummy && !m.totem && !m.wb && !m._lv && !(antes > 0)) {
    m._lv = 1;
    /* na Torre e em outras lutas o monstro entrava no livro e não na conta de derrotados. O servidor compara as duas: tirava do livro e
       recarregava o personagem a cada salvamento */
    if (CH.kills === n0 && !MONS.includes(m)) CH.kills++;
    const B = livro(),
      novo = !B[m.key];
    B[m.key] = (B[m.key] || 0) + 1;
    if (novo)
      for (const p of PAGINAS)
        if (p.mons.includes(m.key) && completa(p)) ganhaTitulo(p.tit, `página de ${p.nome} completa`);
  }
  return r;
});
let pag = 0;
function openLivro(i) {
  if (typeof i === 'number') pag = i;
  const B = livro(),
    p = PAGINAS[pag] || PAGINAS[0],
    tot = PAGINAS.reduce((a, q) => a + q.mons.length, 0),
    vi = PAGINAS.reduce((a, q) => a + q.mons.filter(k => B[k] > 0).length, 0);
  openWin(
    'Livro de monstros',
    `<p class="mut">Cada monstro derrotado entra no livro. Você conhece <b>${vi}</b> de ${tot}. Completar uma página dá um título.</p><div class="tabs lv-t">${PAGINAS.map((q, n) => `<button data-lp="${n}" aria-pressed="${n === pag}" class="${completa(q) ? 'ok' : ''}">${esc(q.nome)}${completa(q) ? ' ✓' : ''}</button>`).join('')}</div><div class="lv-o"><b>Onde:</b> ${esc(p.nome)}, a partir do nível ${fmt(p.nv)}. Abra em Combate, Dungeons (tecla G).<span>Título da página: <b style="color:#d8c08a">${esc(p.tit)}</b>${completa(p) ? ' (seu)' : ''}</span></div><div class="lv-g">${p.mons
      .map(k => {
        const M = MONSTERS[k],
          n = B[k] || 0,
          chefe = p.chefes.has(k);
        return `<div class="lv-m${n ? '' : ' fec'}"><i>${ic(chefe ? 'death-skull' : 'beast-eye')}</i><div><b>${n ? esc(M.n) : '? ? ?'}</b><small>${chefe ? 'Chefe: aparece a cada 10 andares' : 'Monstro comum dos andares'}</small></div><em>${n ? fmt(n) + ' derrotado' + (n > 1 ? 's' : '') : 'ainda não'}</em></div>`;
      })
      .join('')}</div>`,
    {
      ico: 'scroll-unfurled',
      cls: 'medio',
      after: b => b.querySelectorAll('[data-lp]').forEach(x => (x.onclick = () => openLivro(+x.dataset.lp))),
    },
  );
}
/* botão na barra de cima, ao lado dos Títulos */
{
  const fila = document.querySelectorAll('#top .tf1')[0],
    b = document.createElement('button');
  b.className = 'tb frame';
  b.dataset.m = 'livro';
  b.setAttribute('aria-label', 'Livro de monstros');
  b.innerHTML = `<span data-i="beast-eye">${ic('beast-eye')}</span><span class="lb">Monstros</span><i class="dot" hidden></i>`;
  b.onclick = () => CH && openLivro();
  const a = fila && fila.querySelector('[data-m=titulos]');
  if (a) a.after(b);
  else if (fila) fila.append(b);
}
export { openLivro, PAGINAS };
