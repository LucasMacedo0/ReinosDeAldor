import './arredores.js'; // ordem de carga
import { fmt, esc } from '../../core/util.js';
import { RELOGIO } from '../../core/relogio.js';
import { VJ_VENDA, vjPreco, vjVisita } from '../../compartilhado/viajante-regras.js';
import { api, cloudFlush } from '../../servicos/nuvem.js';
import { gastoNo } from '../../servicos/progresso-offline.js';
import { CH, ACCT, saveAcct } from '../../servicos/conta.js';
import { P, MAP, RUN, NPCE, $set_NPCE } from '../../core/estado.js';
import { INVS } from '../../compartilhado/invasao-motor.js';
import { npcSprite, getCity } from '../mundo/cidades.js';
import { ent, isBlk } from '../mundo/mapas.js';
import { findFree } from '../combate/monstros.js';
import { COSM, cosmOf, equipCos } from '../heroi/cosmeticos.js';
import { NPC_FN } from '../../interface/janelas/npc.js';
import { setNpcList } from '../../interface/hud/hud.js';
import { log, banner, openWin, ic, SCREEN, janelaFica } from '../../interface/base.js';
import { sfx } from '../../motor/audio.js';
import { EVX } from './eventos.js';
/* =====================================================================
   VIAJANTE MISTERIOSO (v124) — uma vez por dia ele aparece numa das três
   cidades e fica 1 hora. A hora e a cidade saem do dia (iguais para todos
   os jogadores). Vende visuais que não existem em outro lugar, por ouro,
   e o preço acompanha o nível de quem compra: é para ser caro.
   ===================================================================== */
const VENDA = VJ_VENDA,
  preco = q => vjPreco(q, CH.lvl),
  visita = (t = RELOGIO.agora()) => vjVisita(t);
const aqui = v => RELOGIO.agora() >= v.ini && RELOGIO.agora() < v.fim;
function openViajante() {
  const v = visita(),
    M = cosmOf(CH),
    min = Math.max(1, Math.ceil((v.fim - RELOGIO.agora()) / 60e3));
  openWin(
    'Viajante misterioso',
    `<div class="lj-h"><p class="say">“Cada peça veio de uma estrada diferente. Não trago duas iguais, e não faço desconto.”</p><span class="lj-o">${ic('coins', 'inl')}<b>${fmt(CH.gold)}</b><small>seu ouro</small></span></div><p class="mut">Ele vai embora em ${min < 60 ? min + ' min' : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`}. Tudo aqui é só visual: não muda atributo nenhum.</p><div class="lj-g">${VENDA.map(
      (q, i) => {
        const C = COSM.find(c => c.id === q[0]),
          tem = M.owned.includes(q[0]),
          pr = preco(q);
        return `<div class="lj-c${tem ? ' tem' : ''}" style="--c:${C.c[0]}"><i class="lj-i" style="background:radial-gradient(circle, ${C.c[0]}, ${C.c[1]} 70%)"></i><div class="lj-n"><b>${esc(C.n)}</b><small>${{ aura: 'Aura', asas: 'Asas', rastro: 'Rastro' }[C.t] || 'Visual'}</small></div><div class="lj-b">${tem ? '<span class="lj-ok">Você já tem</span>' : `<button class="lj-p${CH.gold < pr ? ' caro' : ''}" data-vj="${i}" ${CH.gold < pr ? 'disabled' : ''}>${ic('coins', 'inl')}${fmt(pr)}</button>`}</div></div>`;
      },
    ).join('')}</div><div class="acts"><button class="sbtn" data-x>Até a próxima</button></div>`,
    {
      cls: 'medio',
      after: b =>
        b.querySelectorAll('[data-vj]').forEach(
          x =>
            (x.onclick = () => {
              const q = VENDA[+x.dataset.vj],
                pr = preco(q);
              if (!aqui(visita())) return log('O Viajante já foi embora.', 'w');
              if (CH.gold < pr || M.owned.includes(q[0])) return;
              if (x.dataset.ok !== '1') {
                x.dataset.ok = '1';
                x.textContent = 'Confirmar a compra';
                return;
              }
              compra(q, pr, x);
            }),
        ),
    },
  );
}
/* online a compra é do servidor: ele confere a hora, cobra o preço certo e guarda que o visual é seu */
async function compra(q, pr, botao) {
  const M = cosmOf(CH),
    fica = janelaFica(),
    entrega = () => {
      M.owned.push(q[0]);
      equipCos(q[0]);
      saveAcct();
      sfx('tadaa');
      log(`Você comprou ${COSM.find(c => c.id === q[0]).n} do Viajante.`, 'y');
      if (fica()) openViajante();
    };
  if (!(window.ONLINE && ACCT && ACCT.online)) {
    CH.gold -= pr;
    return entrega();
  }
  botao.disabled = true;
  const dono = CH;
  try {
    await cloudFlush(); // o servidor cobra do ouro que está salvo
    const r = await api('viajante', { method: 'POST', body: { id: CH.id, k: q[0] } });
    if (CH !== dono) {
      /* trocou de personagem no meio da compra: o visual pago fica com quem comprou */
      dono.gold = Math.max(0, dono.gold - r.custo);
      if (!M.owned.includes(q[0])) M.owned.push(q[0]);
      return;
    }
    CH.gold = Math.max(0, CH.gold - r.custo);
    gastoNo(r.cn);
    entrega();
  } catch (e) {
    log(e.message || 'Não deu para comprar agora.', 'r');
    if (fica()) openViajante();
  }
}
NPC_FN.viajante = ['Ver o que ele trouxe', () => openViajante()];
const DEF = {
  id: 'viajante',
  n: 'Viajante',
  r: 'Visuais raros, por 1 hora',
  fn: 'viajante',
  look: { cls: 'mago', of: 'mag_astronomo' },
};
let avisou = 0;
setInterval(() => {
  if (!CH || !P || SCREEN !== 'game') return;
  const v = visita(),
    on = aqui(v),
    naCidade = !!(MAP && MAP.kind === 'city' && MAP.id === v.c && !MAP.inside && !MAP.arena && !RUN),
    e = NPCE.find(n => n.id === 'viajante');
  if (on && avisou !== v.dia) {
    avisou = v.dia;
    const nome = (getCity(v.c) || {}).nome || 'uma cidade';
    banner('O Viajante chegou', `Ele está em ${nome} e fica 1 hora`);
    log(
      `O Viajante misterioso chegou em ${nome}, perto da praça. Ele fica até as ${v.h + 1}h e vende visuais que não existem em outro lugar.`,
      'y',
    );
    sfx('bell');
  }
  if (on && naCidade && !e) {
    const c = (INVS[v.c] && INVS[v.c].centro) || MAP.start,
      p = [c[0] + 3, c[1] + 2],
      l = isBlk(p[0], p[1]) ? findFree(p[0], p[1]) || p : p;
    NPCE.push(ent({ kind: 'n', ...DEF, x: l[0], y: l[1], dir: 0, spr: npcSprite(DEF), role: DEF.r }));
    setNpcList();
  } else if (e && (!on || !naCidade)) {
    $set_NPCE(NPCE.filter(n => n !== e));
    setNpcList();
  }
}, 2000);
/* para a agenda dos Eventos */
const viajanteHoje = () => {
  const v = visita();
  return aqui(v)
    ? `O Viajante está em ${(getCity(v.c) || {}).nome} até as ${v.h + 1}h.`
    : RELOGIO.agora() < v.ini
      ? `Hoje o Viajante chega às ${v.h}h. A cidade ele não conta antes.`
      : 'O Viajante já passou hoje. Amanhã ele volta, em outra hora.';
};
EVX.viajante = viajanteHoje;
export { viajanteHoje, openViajante, visita };
