import './guarda-roupa.js'; // ordem de carga
import { oficina, pedeItens, reabre } from '../../rede/livro.js';
import { RELOGIO } from '../../core/relogio.js';
import { fmt, esc, pick, clamp, pl } from '../../core/util.js';
import { daEpoca } from '../../dados/falas.js';
import { calcStats } from '../../regras/atributos.js';
import { statLine, genItem } from '../../regras/itens.js';
import { CH, saveAcct, salvaJa } from '../../servicos/conta.js';
import { RARITIES, GEMS, SHOP_MARTA, SHOP_TOBIAS } from '../../dados/itens.js';
import { SHOP_T, shopPrice, getShop } from '../../dados/lojas.js';
import { rarAte } from '../../dados/dungeons/niveis.js';
import { sfx } from '../../motor/audio.js';
import { openMines } from '../../jogo/dungeon/minas.js';
import { houseData } from '../../jogo/casa/casa.js';
import { openArena } from '../../jogo/combate/arena.js';
import { storyTalk } from '../../jogo/heroi/historia.js';
import { openWin, ic, log } from '../base.js';
import { openCasino } from './cassino.js';
import { alertWin } from '../entrada/personagens.js';
import { openAppearance } from '../entrada/criacao.js';
import { INV_MAX } from './mochila.js';
import { openJeweler, openForge } from './forja.js';
import { openMissions } from './missoes.js';
import { openPets, openEvolution } from './pets.js';
import { openProf } from './profissoes.js';
import { openDungeons } from './dungeons.js';
import { openWardrobe } from './guarda-roupa.js';
import { openTravel } from './viagem.js';
import { openBaitShop, openFishMarket } from './pesca.js';
import { openSeedShop } from './horta.js';
import { VIS } from '../../jogo/casa/quintal-porao-visitas.js';
import { openStory } from './historia.js';
import { TUTS } from '../entrada/tutorial.js';
import { openLia } from '../../jogo/mundo/dona-lia.js';
/* ---------------- NPCs ---------------- */
function shopRows(list, kind) {
  const L = CH.lvl;
  return list
    .map(
      s =>
        `<div class="row"><div>${ic(s.i, 'inl')} ${s.n}<small>${
          s.pot
            ? s.pot === 'h'
              ? 'Cura 35% da vida'
              : 'Recupera 40% do recurso'
            : Object.entries(s.buff)
                .map(([k, v]) => statLine(k, v, 1))
                .join(', ') +
              ' por ' +
              s.dur / 60000 +
              ' min'
        }${s.pot ? '' : `<span data-ef="${esc(s.n)}"></span>`}</small></div><button data-buy="${kind}:${s.id}" ${CH.gold >= s.price(L) ? '' : 'disabled'}>${fmt(s.price(L))} ouro</button></div>`,
    )
    .join('');
}
/* funções que um NPC pode ter (campo "fn" nos dados da cidade; o editor ADM usa esta lista) */
const NPC_FN = {
  loja: ['Loja configurável', n => openShop(n.shop || 'suprimentos', n)],
  mordomo: ['Mordomo da casa', n => openShop('mordomo', n)],
  fala: ['Só conversa', null],
  missoes: ['Missões', () => openMissions()],
  dungeons: ['Dungeons', () => openDungeons()],
  forja: ['Forja', () => openForge()],
  joias: ['Joalheria', () => openJeweler()],
  pets: ['Adoção de pets', () => openPets(1)],
  evolucao: ['Evolução de pets', n => openEvolution(n)],
  alquimia: ['Alquimia', () => openProf('alquimia')],
  culinaria: ['Culinária', () => openProf('culinaria')],
  aparencia: ['Aparência', () => openAppearance()],
  pocoes: ['Loja de poções', n => openNpc({ ...n, id: 'tobias', fn: '', fala: null })],
  comidas: ['Loja de comidas', n => openNpc({ ...n, id: 'marta', fn: '', fala: null })],
  peixes: ['Mercado de peixes', n => openFishMarket(n)],
  iscas: ['Varas e iscas', n => openBaitShop(n)],
  fazenda: ['Sementes e fazenda', n => openSeedShop(n)],
  viagem: ['Portal das cidades', () => openTravel()],
  historia: ['História', n => openStory()],
  cassino: ['Cassino (fichas)', () => openCasino('caixa')],
  minas: ['Minas de Aldor', () => openMines()],
  arena: ['Arena', () => openArena()],
};
function openNpc(n) {
  const id = n.id,
    say = t => `<p class="say">“${t}”</p>`;
  sfx('click');
  /* na casa de um amigo, Tio Zeca e o mordomo trabalham para o dono: dava para colher a horta dele quantas vezes quisesse */
  if (VIS) return log(`${n.n} só atende ${VIS.ch.name}. Você está de visita.`, 'w');
  TUTS.npc = 1;
  if (typeof storyTalk === 'function' && storyTalk(id)) return;
  if (id === 'lia') {
    openLia(n);
    return;
  }
  if (n.fn && n.fn !== 'fala' && NPC_FN[n.fn]) {
    NPC_FN[n.fn][1](n);
    return;
  }
  if (n.fn === 'fala' || (n.fala && n.fala.length)) {
    openWin(
      n.n,
      say(esc(pick([daEpoca(n.fala), n.fala, ['Bom dia, aventureiro!']].find(L => L && L.length)))) +
        '<div class="acts"><button class="sbtn" data-x>Até logo</button></div>',
    );
    return;
  }
  if (id === 'mirela') {
    openMissions();
    return;
  }
  if (id === 'durga') {
    openMines();
    return;
  }
  if (id === 'valeria') {
    openDungeons();
    return;
  }
  if (id === 'brasa') {
    openForge();
    return;
  }
  if (id === 'safira') {
    openJeweler();
    return;
  }
  if (id === 'kaia') {
    openPets(1);
    return;
  }
  if (id === 'lira') {
    openProf('alquimia');
    return;
  }
  if (id === 'hiro') {
    openProf('culinaria');
    return;
  }
  if (id === 'elandra') {
    openWardrobe('trajes');
    return;
  }
  if (id === 'tobias' || id === 'marta') {
    const list = id === 'tobias' ? SHOP_TOBIAS : SHOP_MARTA;
    openWin(
      n.n,
      say(
        id === 'tobias'
          ? 'Poções fresquinhas! Nas dungeons elas salvam vidas.'
          : 'Quitutes que dão aquele ânimo pra aventura!',
      ) +
        `<p>Você tem <b class="gold">${fmt(CH.gold)} ouro</b> · ${pl(fmt(CH.ph), 'poção', 'poções')} de vida · ${fmt(CH.pm)} de mana.</p>` +
        shopRows(list, id),
      {
        after: b =>
          b.querySelectorAll('[data-buy]').forEach(
            x =>
              (x.onclick = () => {
                const [k, sid] = x.dataset.buy.split(':'),
                  s = list.find(q => q.id === sid),
                  pr = s.price(CH.lvl);
                if (CH.gold < pr) return;
                CH.gold -= pr;
                if (s.pot) CH[s.pot === 'h' ? 'ph' : 'pm'] += s.qty || 1;
                else {
                  /* comprar de novo soma o tempo, como nas outras lojas (antes o que restava se perdia) */
                  const t = RELOGIO.agora(),
                    v = CH.buffs.find(q => q.n === s.n && q.until > t),
                    ate = (v ? v.until : t) + s.dur;
                  if (ate > t + 6 * 3600e3) {
                    CH.gold += pr;
                    return alertWin('Este efeito já está no máximo de 6 horas.');
                  }
                  CH.buffs = CH.buffs.filter(q => q.n !== s.n);
                  CH.buffs.push({ n: s.n, b: s.buff, until: ate });
                  calcStats(CH);
                }
                openNpc(n);
              }),
          ),
      },
    );
    return;
  }
  if (id === 'noel') {
    const pr = CH.mats.presente || 0;
    openWin(
      'Noel',
      say(
        'Ho ho ho! O Krampus roubou os presentes de Aldor. Entre na Oficina Gelada pelo portal e traga-os de volta!',
      ) +
        `<p>Presentes recuperados: <b>${pr}</b></p><div class="row"><div>Trocar 5 presentes<small>Uma peça ${RARITIES[rarAte(3, CH.lvl)].n}${CH.lvl >= 5000 ? ' ou Lendária' : ''} do seu nível</small></div><button id="nT" ${pr >= 5 ? '' : 'disabled'}>Trocar</button></div><div class="acts"><button class="gbtn" id="nGo">Abrir dungeons</button></div>`,
      {
        after: b => {
          b.querySelector('#nGo').onclick = () => openDungeons();
          b.querySelector('#nT').onclick = () => {
            if ((CH.mats.presente || 0) < 5) return;
            if (CH.inv.length >= INV_MAX) return alertWin('Mochila cheia.');
            oficina('item', { por: 'noel', r: 3 }, ({ it }) => {
              if ((CH.mats.presente || 0) < 5) return;
              CH.mats.presente -= 5;
              CH.inv.push(it);
              log('Presente aberto: ' + it.name, 'loot', RARITIES[it.r].c);
              salvaJa();
              reabre(() => openNpc(n));
            });
          };
        },
      },
    );
    return;
  }
  const lines = {
    bruno: [
      'O portal das dungeons fica no fim da avenida leste. A Valéria cuida dele.',
      'No modo idle o seu herói luta sozinho. Volte depois para ver quanto ele ganhou!',
      'A cada 10 andares aparece um chefe. Fique de olho nos círculos vermelhos no chão.',
    ],
    tome: [
      'O lago está cheio de peixes. Clique na água perto do deque para pescar.',
      'Com o tempo você fisga trutas e até salmão real.',
    ],
    durga: [
      'As rochas da pedreira têm carvão, cobre e ferro. Mitril e adamantita, só lá embaixo, nas camadas 9 e 10 da mina!',
      'O Mestre Brasa precisa de minério para refinar os itens.',
    ],
  }[id] || ['Olá, aventureiro!'];
  openWin(
    n.n,
    say(pick(lines)) +
      `<div class="acts">${id === 'tome' || id === 'durga' ? '<button class="gbtn" id="nProf">Ver profissões</button>' : ''}<button class="sbtn" data-x>Até logo</button></div>`,
    {
      after: b => {
        const p = b.querySelector('#nProf');
        if (p) p.onclick = () => openProf();
      },
    },
  );
}

/* loja genérica: usa SHOPS (configurável no ADM) */
/* equipamento da loja: só até a raridade que já cai no nível do herói */
const shopNivel = s => Math.max(+s.lvl || 0, s.t === 'equip' ? [0, 0, 500, 1500, 5000][Math.min(4, +s.r || 0)] : 0);
function shopBuy(s, k = 1) {
  const price = shopPrice(s) * k;
  if (CH.gold < price) {
    alertWin('Ouro insuficiente.');
    return false;
  }
  if (CH.lvl < shopNivel(s)) return false;
  if (s.t === 'buff' && CH.buffs.some(q => q.n === s.n && q.until > RELOGIO.agora() + 5.5 * 3600e3)) {
    alertWin('Este efeito já está no máximo de 6 horas.');
    return false;
  }
  if (s.t === 'equip' && CH.inv.length + k > INV_MAX) {
    alertWin('Mochila cheia.');
    return false;
  }
  /* equipamento vem do servidor: cobra só os que chegaram */
  if (s.t === 'equip') {
    oficina(
      'loja',
      () => pedeItens('loja', Array(k).fill({ r: +s.r || 0, slot: s.slot || undefined })),
      L => {
        if (CH.gold < shopPrice(s) * L.length) return;
        CH.gold -= shopPrice(s) * L.length;
        CH.inv.push(...L);
        if (L.length === 1) log(`Comprado: ${L[0].name}`, 'loot', RARITIES[L[0].r].c);
        calcStats(CH);
        sfx('coins');
        salvaJa();
      },
    );
    return true;
  }
  CH.gold -= price;
  for (let i = 0; i < k; i++) {
    if (s.t === 'pot') CH[s.pot === 'h' ? 'ph' : 'pm'] += +s.q || 1;
    else if (s.t === 'mat') CH.mats[s.id] = (CH.mats[s.id] || 0) + (+s.q || 1);
    else if (s.t === 'gem') {
      const G = s.gem ? GEMS.find(g => g.id === s.gem) : pick(GEMS),
        key = G.id + '_' + (+s.tier || 1);
      CH.gems[key] = (CH.gems[key] || 0) + 1;
    } else if (s.t === 'buff') {
      const t = RELOGIO.agora(),
        v = CH.buffs.find(q => q.n === s.n && q.until > t);
      CH.buffs = CH.buffs.filter(q => q.n !== s.n);
      CH.buffs.push({
        n: s.n,
        b: s.b,
        until: Math.min(t + 6 * 3600e3, (v ? v.until : t) + (+s.min || 10) * 60000 * k),
      });
      break;
    } else if (s.t === 'furn') {
      const H = houseData();
      H.stock[s.id] = (H.stock[s.id] || 0) + 1;
    } else if (s.t === 'tool') {
      CH.tools = CH.tools || {};
      CH.tools[s.id] = Math.max(CH.tools[s.id] || 0, +s.nv || 1);
      break;
    } else if (s.t === 'chips') CH.fichas = (CH.fichas || 0) + (+s.q || 1);
  }
  calcStats(CH);
  sfx('coins');
  saveAcct();
  return true;
}
const LOJA_COR = {
  buff: '#c8a8ff',
  gem: '#7fd3ff',
  mat: '#b9c2cc',
  pot: '#ff7a8a',
  chips: '#ffd166',
  tool: '#e0a060',
  furn: '#9bd08a',
};
const LOJA_Q = { id: '', q: {} };
function openShop(id, n) {
  const S = getShop(id);
  if (!S) return alertWin('Loja não encontrada: ' + id);
  n = n || { n: S.n };
  const owned = s => s.t === 'tool' && (CH.tools || {})[s.id] >= (+s.nv || 1);
  if (LOJA_Q.id !== id) Object.assign(LOJA_Q, { id, q: {} });
  const qtd = i => LOJA_Q.q[i] || 1;
  const tipos = new Set((S.itens || []).map(s => s.t)).size;
  let ult = '';
  const rows =
    (S.itens || [])
      .map((s, i) => {
        const pr = shopPrice(s),
          lk = CH.lvl < shopNivel(s),
          own = owned(s),
          multi = !['equip', 'tool', 'furn'].includes(s.t) || s.t === 'furn';
        const sub =
          s.t === 'buff'
            ? Object.entries(s.b || {})
                .map(([k, v]) => statLine(k, v, 1))
                .join(', ') + ` · ${s.min} min`
            : s.t === 'equip'
              ? `${RARITIES[+s.r || 0].n} · nível ${fmt(CH.lvl)}`
              : s.d || SHOP_T[s.t] || '';
        const cor = s.t === 'equip' ? RARITIES[+s.r || 0].c : LOJA_COR[s.t] || '#c9a227',
          falta = !own && !lk && CH.gold < pr;
        return `${tipos > 1 && s.t !== ult ? ((ult = s.t), `<h4 class="lj-t">${SHOP_T[s.t] || 'Outros'}</h4>`) : ''}<div class="lj-c${lk ? ' lk' : ''}${own ? ' tem' : ''}" style="--c:${cor}"><i class="lj-i">${ic(s.i || 'shop')}</i><div class="lj-n"><b>${esc(s.n)}</b><small>${esc(sub)}${lk ? ` · libera no nível ${fmt(shopNivel(s))}` : ''}</small>${s.t === 'buff' ? `<span class="lj-u" data-ef="${esc(s.n)}"></span>` : ''}</div><div class="lj-b">${own ? '<span class="lj-ok">Você já tem</span>' : `<button class="lj-p${falta ? ' caro' : ''}" data-sb="${i}" data-pr="${pr}" ${lk || CH.gold < pr * (multi && s.t !== 'buff' ? qtd(i) : 1) ? 'disabled' : ''}>${ic('coins', 'inl')}<span>${fmt(pr * (multi && s.t !== 'buff' ? qtd(i) : 1))}</span></button>${multi && s.t !== 'buff' ? `<span class="lj-q" data-qi="${i}"><button data-q="-1" aria-label="Menos">−</button><input value="${qtd(i)}" inputmode="numeric" maxlength="4" aria-label="Quantidade"><button data-q="1" aria-label="Mais">+</button></span>` : ''}`}</div></div>`;
      })
      .join('') || '<p class="mut">Esta loja está sem produtos agora.</p>';
  openWin(
    n.n || S.n,
    `<div class="lj-h"><p class="say">“${esc(S.fala || 'Dê uma olhada!')}”</p><span class="lj-o">${ic('coins', 'inl')}<b>${fmt(CH.gold)}</b><small>seu ouro</small></span></div><div class="lj-g">${rows}</div><div class="acts"><button class="sbtn" data-x>Até logo</button></div>`,
    {
      cls: 'medio',
      after: b => {
        b.querySelectorAll('[data-sb]').forEach(
          x =>
            (x.onclick = () => {
              if (shopBuy(S.itens[+x.dataset.sb], LOJA_Q.q[+x.dataset.sb] || 1)) openShop(id, n);
            }),
        );
        /* quantidade: − e +, ou digitar. Com Shift, de 10 em 10 */
        b.querySelectorAll('.lj-q').forEach(q => {
          const i = +q.dataset.qi,
            inp = q.querySelector('input'),
            bt = b.querySelector(`.lj-p[data-sb="${i}"]`),
            poe = v => {
              v = clamp(Math.floor(+v) || 1, 1, 9999);
              LOJA_Q.q[i] = v;
              if (document.activeElement !== inp || +inp.value !== v) inp.value = v;
              if (!bt) return;
              const tot = +bt.dataset.pr * v;
              bt.querySelector('span').textContent = fmt(tot);
              bt.disabled = CH.gold < tot || CH.lvl < shopNivel(S.itens[i]);
              bt.classList.toggle('caro', CH.gold < tot);
            };
          q.querySelectorAll('button').forEach(
            x => (x.onclick = e => poe((LOJA_Q.q[i] || 1) + +x.dataset.q * (e.shiftKey ? 10 : 1))),
          );
          inp.oninput = () => inp.value && poe(inp.value);
          inp.onblur = () => poe(inp.value);
          inp.onkeydown = e => e.stopPropagation();
        });
        if (S.topo) S.topo(b);
      },
    },
  );
}

export { openNpc, openShop, NPC_FN };
