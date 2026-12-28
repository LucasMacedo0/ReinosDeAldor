import './farm-fechado.js'; // ordem de carga
import { RELOGIO } from '../../core/relogio.js';
import { esc, $ } from '../../core/util.js';
import { statLine } from '../../regras/itens.js';
import { CH } from '../../servicos/conta.js';
import { RECIPES, SHOP_MARTA, SHOP_TOBIAS } from '../../dados/itens.js';
import { getShop, shopIds } from '../../dados/lojas.js';
import { poe } from '../../motor/desenho/carimbos.js';
import { keyOf, keyLabel } from '../../motor/controles.js';
import { ic, SCREEN, uiCloseAll, openWin } from '../base.js';
import { openBag } from '../janelas/mochila.js';
import { LAY } from './arranjo.js';
import { celOn } from './celular.js';
import { MACRO, toggleMacro } from '../../jogo/combate/macro.js';
/* =====================================================================
   MENU EM GRUPOS (v110) — a barra de cima ficou com poucos botões. Cada
   grupo abre uma janela com o que tem a ver com ele. Os botões antigos
   continuam existindo, escondidos, porque outras partes do jogo mexem
   neles (bolinhas de novidade, ligado e desligado). No celular, os mesmos
   grupos aparecem dentro do Menu.
   Também fica aqui o tempo dos pergaminhos, elixires e comidas.
   ===================================================================== */
const GRUPOS = [
  {
    id: 'heroi',
    n: 'Herói',
    i: 'angel-outfit',
    c: '#c9a227',
    L: {
      bag: 'itens e equipamento',
      pets: 'companheiros',
      visual: 'trajes, asas e rosto',
      titulos: 'nome em cima do herói',
      prof: 'mineração, pesca e mais',
    },
  },
  {
    id: 'combate',
    n: 'Combate',
    i: 'crossed-swords',
    c: '#e2564a',
    L: {
      dung: 'lutar por andares',
      torre: 'subir e disputar',
      arena: 'duelos e treino',
      raide: 'chefes e times',
      wheel: 'gastar seus pontos',
      skills: 'magias e barra',
      macro: 'escolher as habilidades',
    },
  },
  {
    id: 'mundo',
    n: 'Mundo',
    i: 'treasure-map',
    c: '#4fa8d8',
    L: {
      hoje: 'o que fazer agora',
      temporada: 'missões e prêmios',
      quest: 'prêmios do dia',
      eventos: 'horários e loja',
      map: 'ir até um lugar',
      travel: 'outras cidades',
    },
  },
  {
    id: 'social',
    n: 'Social',
    i: 'heart-plus',
    c: '#7ee0a8',
    L: {
      party: 'lutar junto',
      guilda: 'a sua turma',
      friends: 'lista e conversas',
      ranks: 'os melhores',
      emote: 'gestos do herói',
      gift: 'usar um código',
    },
  },
];
/* v144: o que se liga e desliga toda hora fica na tela, ao lado do Social (o celular já tem os botões redondos) */
const RAPIDOS = [
  ['macro', 'Macro'],
  ['atk', 'Ataque'],
  ['seguir', 'Seguir'],
];
const LIGA_DESLIGA = /^(atk|seguir)$/;
const TECLA_DE = {
  bag: 'bag',
  wheel: 'wheel',
  skills: 'skills',
  dung: 'dung',
  quest: 'quest',
  pets: 'pets',
  map: 'map',
  travel: 'travel',
  macro: 'macro',
  atk: 'atk',
  seguir: 'seguir',
  friends: 'friends',
  emote: 'emote',
  prof: 'prof',
};
const botaoDe = k => document.querySelector(`#top .tf1 [data-m=${k}]`);
const temPonto = b => {
  const d = b && b.querySelector('.dot');
  return !!d && !d.hidden;
};

(function () {
  /* junta os botões que já existem nos grupos novos */
  const filas = document.querySelector('#top .tfs');
  const todos = new Map([...document.querySelectorAll('#top .tf1 .tb')].map(b => [b.dataset.m, b]));
  filas.textContent = '';
  for (const g of GRUPOS) {
    const f = document.createElement('div');
    f.className = 'tf1';
    f.innerHTML = `<span class="tfn">${g.n}</span>`;
    for (const k in g.L) if (todos.has(k)) f.append(todos.get(k));
    /* os botões antigos de ligar continuam aqui, escondidos: guardam o estado e o atalho */
    if (g.id === 'combate') for (const k of ['atk', 'seguir']) if (todos.has(k)) f.append(todos.get(k));
    filas.append(f);
  }
  /* a barra que aparece no computador */
  const barra110 = document.createElement('div');
  barra110.className = 'tgs';
  barra110.innerHTML =
    `<button class="tb frame" data-tg="bag" aria-label="Mochila"><span>${ic('backpack')}</span><span class="lb">Mochila</span></button>` +
    GRUPOS.map(
      g => `<button class="tb frame" data-tg="${g.id}" style="--c:${g.c}" aria-label="${g.n}" aria-haspopup="dialog">
        <span>${ic(g.i)}</span><span class="lb">${g.n}</span><i class="dot" hidden></i></button>`,
    ).join('');
  const rap = document.createElement('div');
  rap.id = 'rapido';
  rap.innerHTML = RAPIDOS.map(
    ([k, n]) =>
      `<button class="tb frame" data-rp="${k}" aria-pressed="false" aria-label="${n}"><span>${todos.get(k).querySelector('[data-i]').innerHTML || ic(k === 'macro' ? 'sands-of-time' : k === 'atk' ? 'crossed-swords' : 'boot-prints')}</span><span class="lb">${n}</span><i class="luz"></i></button>`,
  ).join('');
  rap.querySelectorAll('[data-rp]').forEach(b => {
    b.onclick = () => {
      if (!CH) return;
      b.dataset.rp === 'macro' ? toggleMacro() : todos.get(b.dataset.rp).click();
      rapEstado();
    };
  });
  barra110.append(rap);
  $('top').append(barra110);
  barra110.querySelectorAll('[data-tg]').forEach(b => {
    b.onclick = () => (b.dataset.tg === 'bag' ? openBag() : openGrupo(b.dataset.tg));
  });
})();

/* acende o que está ligado */
function rapEstado() {
  const r = $('rapido');
  if (!r || !CH || celOn()) return;
  r.querySelectorAll('[data-rp]').forEach(b => {
    const k = b.dataset.rp,
      on = k === 'macro' ? !!MACRO.on : botaoDe(k).classList.contains('on');
    if (b.classList.contains('on') === on && b.dataset.v) return;
    b.dataset.v = 1;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
    const t = TECLA_DE[k] && keyOf(TECLA_DE[k]) ? ` (${keyLabel(keyOf(TECLA_DE[k]))})` : '';
    b.title = `${b.querySelector('.lb').textContent}: ${on ? 'ligado' : 'desligado'}${t}`;
  });
}
setInterval(() => SCREEN === 'game' && rapEstado(), 300);

function openGrupo(id) {
  const g = GRUPOS.find(q => q.id === id);
  if (!g || !CH) return;
  const cartao = k => {
    const b = botaoDe(k);
    if (!b) return '';
    const liga = LIGA_DESLIGA.test(k);
    const ligado = b.classList.contains('on');
    const tecla = TECLA_DE[k] && keyOf(TECLA_DE[k]) ? keyLabel(keyOf(TECLA_DE[k])) : '';
    return `<button class="ncard g110${b.classList.contains('evOn') ? ' vivo' : ''}" data-gm="${k}" ${liga ? `aria-pressed="${ligado}"` : ''}>
      ${b.querySelector('[data-i]').innerHTML}
      <b>${b.querySelector('.lb').textContent}</b>
      <small>${liga ? (ligado ? 'ligado' : 'desligado') : g.L[k]}</small>
      ${tecla ? `<kbd>${esc(tecla)}</kbd>` : ''}${temPonto(b) ? '<i class="dot"></i>' : ''}
    </button>`;
  };
  openWin(g.n, `<div class="ngrid gr110" style="--c:${g.c}">${Object.keys(g.L).map(cartao).join('')}</div>`, {
    id: 'grupo',
    ico: g.i,
    after: b =>
      b.querySelectorAll('[data-gm]').forEach(x => {
        x.onclick = () => {
          const k = x.dataset.gm;
          if (LIGA_DESLIGA.test(k)) {
            botaoDe(k).click();
            setTimeout(() => openGrupo(id), 30);
            return;
          }
          uiCloseAll();
          botaoDe(k).click();
        };
      }),
  });
}

/* a bolinha do grupo acende quando alguma coisa dentro dele tem novidade */
setInterval(() => {
  if (SCREEN !== 'game' || celOn()) return;
  for (const g of GRUPOS) {
    const b = document.querySelector(`#top [data-tg=${g.id}]`);
    const L = Object.keys(g.L).map(botaoDe);
    b.querySelector('.dot').hidden = !L.some(temPonto);
    b.classList.toggle(
      'evOn',
      L.some(q => q && q.classList.contains('evOn')),
    );
  }
}, 1000);

/* o tutorial aponta para o botão que está na tela: o da janela aberta ou o do grupo */
function alvoVisivel(sel) {
  const el = document.querySelector(sel);
  if (!el || el.offsetParent || !el.closest('.tf1')) return el;
  const k = el.dataset.m;
  const g = GRUPOS.find(q => k in q.L);
  return (
    document.querySelector(`#win [data-gm=${k}]`) ||
    document.querySelector(`#top [data-tg=${k === 'bag' ? 'bag' : g.id}]`) ||
    el
  );
}

/* ---------- tempo dos pergaminhos, elixires e comidas ---------- */
let EFICO = null;
/* cada efeito usa o desenho do item que deu ele */
function efIcone(nome) {
  if (!EFICO) {
    EFICO = { Festa: 'sparkles', 'Cafezinho da Lia': 'cooking-pot', Descansado: 'house' };
    const junta = L => (Array.isArray(L) ? L : []).forEach(s => s && s.n && s.i && (EFICO[s.n] = s.i));
    for (const k of shopIds()) junta((getShop(k) || {}).itens);
    junta(SHOP_TOBIAS);
    junta(SHOP_MARTA);
    for (const k in RECIPES) junta(RECIPES[k]);
  }
  return EFICO[nome] || 'health-potion';
}
const efTempo = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}h ${String(m).padStart(2, '0')}min` : `${m}:${String(s % 60).padStart(2, '0')}`;
};
const efAtivos = () =>
  CH && CH.buffs ? CH.buffs.filter(b => b.until > RELOGIO.agora()).sort((a, b) => a.until - b.until) : [];
$('hud').insertAdjacentHTML('beforeend', '<div id="efH" hidden aria-label="Efeitos ativos"></div>');
Object.assign(LAY.P, { efH: { n: 'Efeitos ativos', m: 'esc' } });
let efLista = '';
function efHud() {
  const h = $('efH');
  if (SCREEN !== 'game' || !CH) return;
  const L = efAtivos();
  h.hidden = !L.length;
  if (!L.length) {
    efLista = '';
    return;
  }
  const lista = L.map(b => b.n).join('|');
  if (lista !== efLista) {
    efLista = lista;
    h.innerHTML = L.map(b => {
      const da = Object.entries(b.b || {})
        .map(([k, v]) => statLine(k, v, 1))
        .join(', ');
      return `<span class="ef" title="${esc(b.n)}: ${esc(da.replace(/<[^>]+>/g, ''))}">${ic(efIcone(b.n))}<b></b></span>`;
    }).join('');
  }
  [...h.children].forEach((e, i) => {
    const falta = L[i].until - RELOGIO.agora();
    poe(e.lastChild, efTempo(falta));
    e.classList.toggle('fim', falta < 60e3);
  });
  /* na loja, o item em uso mostra quanto falta */
  document.querySelectorAll('#win span[data-ef]').forEach(e => {
    const b = L.find(q => q.n === e.dataset.ef);
    poe(e, b ? `em uso · ${efTempo(b.until - RELOGIO.agora())}` : '');
  });
}
setInterval(efHud, 500);

export { alvoVisivel };
