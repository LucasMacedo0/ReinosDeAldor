import '../profissoes/animais.js'; // ordem de carga
import { encomenda } from '../../rede/livro.js';
import { fmt, pl } from '../../core/util.js';
import { genItem } from '../../regras/itens.js';
import { RARITIES } from '../../dados/itens.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { RODS } from '../../dados/peixes.js';
import { STORY } from '../../dados/historia.js';
import { rarAte } from '../../dados/dungeons/niveis.js';
import { MAP } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { giveGem } from './saque.js';
import { log, banner } from '../../interface/base.js';
import { showDialog, uiStory } from '../../interface/janelas/historia.js';
/* =====================================================================
   HISTÓRIA — acompanha o capítulo/passo atual (dados em js/data/story.js)
   Outros sistemas avisam com storyEvent('tipo', valor, quantidade).
   ===================================================================== */
function story() {
  if (!CH.story) CH.story = { c: 0, p: 0, prog: 0 };
  return CH.story;
}
function storyStep() {
  const s = story(),
    C = STORY[s.c];
  return C ? C.passos[s.p] : null;
}
function storyEvent(type, a, n = 1) {
  if (!CH) return;
  const s = story(),
    st = storyStep();
  if (!st) return;
  let hit = false;
  if (st.t === 'matar' && type === 'kill' && (!st.dungeon || st.dungeon === a)) {
    s.prog += n;
    hit = s.prog >= st.qtd;
  } else if (st.t === 'chefe' && type === 'boss' && (!st.dungeon || st.dungeon === a)) hit = true;
  else if (st.t === 'andar' && type === 'floor' && st.dungeon === a && n >= st.qtd) hit = true;
  else if (st.t === 'pescar' && type === 'pescar' && (!st.cidade || st.cidade === a)) {
    s.prog += 1;
    hit = s.prog >= st.qtd;
  } else if (st.t === 'coletar' && type === 'coletar' && st.k === a && (!st.cidade || MAP.id === st.cidade || true)) {
    s.prog += 1;
    hit = s.prog >= st.qtd;
  } else if (st.t === 'colher' && type === 'colher') {
    s.prog += 1;
    hit = s.prog >= st.qtd;
  } else if (st.t === 'cidade' && type === 'cidade' && st.id === a) hit = true;
  else if (st.t === 'cidade' && type === 'check' && MAP && MAP.kind === 'city' && MAP.id === st.id)
    hit = true; // já está na cidade pedida
  else if (st.t === 'nivel' && CH.lvl >= st.qtd) hit = true;
  if (hit) storyAdvance();
  else if (s.prog && typeof uiStory === 'function') uiStory();
}
function storyTalk(npcId) {
  // devolve true se a conversa foi da história
  const st = storyStep();
  if (!st || st.t !== 'falar' || st.npc !== npcId) return false;
  storyAdvance();
  return true;
}
let falando = '';
function storyAdvance() {
  const s = story(),
    C = STORY[s.c],
    st = C.passos[s.p];
  /* a conversa deste passo já está aberta: cada monstro que caía recomeçava ela da primeira fala */
  const chave = CH.id + ':' + s.c + ':' + s.p,
    dono = CH;
  if (falando === chave && !document.getElementById('dlg').hidden) return;
  falando = chave;
  const finish = () => {
    if (CH !== dono) return; // trocou de personagem com a conversa aberta
    if (st.recompensa) giveStoryReward(st.recompensa);
    s.p++;
    s.prog = 0;
    if (s.p >= C.passos.length) {
      s.c++;
      s.p = 0;
      banner(C.n, 'Capítulo concluído!');
      sfx('tadaa');
      log(`${C.n} concluído!`, 'y');
      if (STORY[s.c]) setTimeout(() => banner(STORY[s.c].n, STORY[s.c].passos[0].obj), 2600);
    } else {
      sfx('quest');
      log('História: ' + C.passos[s.p].obj, 'p');
    }
    saveAcct();
    uiStory();
    storyEvent('check');
  };
  if (st.dialogo && st.dialogo.length) showDialog(st.dialogo, finish);
  else finish();
}
function giveStoryReward(r) {
  const parts = [];
  if (r.ouro) {
    const g = r.ouro;
    CH.gold += g;
    parts.push(fmt(g) + ' ouro');
  }
  if (r.gemas) {
    for (let i = 0; i < r.gemas; i++) giveGem(2);
    parts.push(pl(r.gemas, 'gema', 'gemas'));
  }
  if (r.item) {
    encomenda({ k: 'item', por: 'hist', r: Math.min(4, r.item) });
    parts.push(`um item ${RARITIES[rarAte(Math.min(4, r.item), CH.lvl)].n}`);
  }
  if (r.vara && (CH.rod || 0) < r.vara) {
    CH.rod = r.vara;
    parts.push(RODS[r.vara].n);
  }
  log('Recompensa da história: ' + parts.join(', '), 'loot', '#f2d488');
}

export { storyEvent, storyStep, storyTalk, story };
