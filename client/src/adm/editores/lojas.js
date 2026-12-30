import './dungeon-no-mapa.js'; // ordem de carga
import { esc, fmt } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { SLOTS, RARITIES, GEMS, MATS } from '../../dados/itens.js';
import { SHOP_LS, SHOPS_BASE, shopOverrides, getShop, shopIds, shopPrice, SHOP_T } from '../../dados/lojas.js';
import { FURN } from '../../jogo/casa/casa.js';
import { openWin } from '../../interface/base.js';
import { openShop } from '../../interface/janelas/npc.js';
import { admMsg, isAdm } from '../base.js';
import { bindCopy, codeBox } from './monstros.js';
/* =====================================================================
   EDITOR DE LOJAS (ADM) — escolha o que cada NPC vende e por quanto.
   Abre pelo editor da cidade (aba NPCs, função "Loja configurável")
   ou pelo painel ADM. Salva neste navegador; "Gerar código" dá o bloco
   para colar em js/data/shops.js.
   ===================================================================== */
let SE = null;
const SE_FIELDS = {
  pot: [
    [
      'pot',
      'Tipo',
      [
        ['h', 'Vida'],
        ['m', 'Mana'],
      ],
    ],
    ['q', 'Quantidade'],
  ],
  mat: [
    ['id', 'Material', () => Object.keys(MATS).map(k => [k, MATS[k].n])],
    ['q', 'Quantidade'],
  ],
  gem: [
    [
      'tier',
      'Grau',
      [
        [1, 'Lascada'],
        [2, 'Polida'],
        [3, 'Lapidada'],
        [4, 'Perfeita'],
        [5, 'Real'],
      ],
    ],
    ['gem', 'Gema', () => [['', 'aleatória'], ...GEMS.map(g => [g.id, g.n])]],
  ],
  equip: [
    ['r', 'Raridade', () => RARITIES.slice(0, 5).map((R, i) => [i, R.n])],
    ['slot', 'Peça', () => [['', 'aleatória'], ...SLOTS.map(s => [s.id, s.n])]],
  ],
  buff: [
    ['b', 'Bônus (ex.: xp:20, atk:10)'],
    ['min', 'Minutos'],
  ],
  furn: [['id', 'Móvel', () => Object.keys(FURN).map(k => [k, FURN[k].n])]],
  tool: [
    ['id', 'Ferramenta', [['picareta', 'Picareta']]],
    ['nv', 'Nível (1-5)'],
  ],
  chips: [['q', 'Fichas']],
};
function openShopEditor(id) {
  if (!isAdm()) return;
  const src = getShop(id) || { n: 'Nova loja', fala: 'Dê uma olhada!', itens: [] };
  SE = { id, s: JSON.parse(JSON.stringify(src)) };
  renderShopEd();
}
function seOpts(o) {
  return typeof o === 'function' ? o() : o;
}
function renderShopEd() {
  const S = SE.s,
    ov = shopOverrides()[SE.id];
  const rows = S.itens
    .map(
      (it, i) => `<div class="serow"><div class="sehd"><b>#${i + 1}</b><select data-se="${i}:t">${Object.entries(SHOP_T)
        .map(([k, n]) => `<option value="${k}" ${it.t === k ? 'selected' : ''}>${n}</option>`)
        .join('')}</select>
      <input data-se="${i}:n" value="${esc(it.n || '')}" placeholder="Nome na loja"><button class="sbtn" data-sm="${i}:-1" title="Subir">▲</button><button class="sbtn" data-sm="${i}:1" title="Descer">▼</button><button class="sbtn red" data-sdel="${i}">✕</button></div>
    <div class="af">${(SE_FIELDS[it.t] || [])
      .map(([k, l, o]) =>
        o
          ? `<label>${l}<select data-se="${i}:${k}">${seOpts(o)
              .map(
                ([v, n]) =>
                  `<option value="${v}" ${String(it[k] ?? '') === String(v) ? 'selected' : ''}>${esc(n)}</option>`,
              )
              .join('')}</select></label>`
          : `<label>${l}<input data-se="${i}:${k}" value="${
              k === 'b'
                ? Object.entries(it.b || {})
                    .map(([a, b]) => a + ':' + b)
                    .join(', ')
                : esc(it[k] ?? '')
            }"></label>`,
      )
      .join('')}
      <label>Preço base<input type="number" data-se="${i}:p" value="${it.p ?? 0}"></label><label>+ preço por nível<input type="number" step="0.1" data-se="${i}:pl" value="${it.pl ?? 0}"></label><label>Nível mínimo<input type="number" data-se="${i}:lvl" value="${it.lvl ?? ''}" placeholder="nenhum"></label>
      <label>Ícone<input data-se="${i}:i" value="${esc(it.i || '')}"></label><label>Descrição<input data-se="${i}:d" value="${esc(it.d || '')}" placeholder="automática"></label></div>
    <small class="mut">Agora custa ${fmt(shopPrice(it))} ouro para você (nível ${fmt(CH.lvl)}).</small></div>`,
    )
    .join('');
  openWin(
    `Editar loja · ${esc(S.n)}`,
    `<div class="af"><label>id da loja<input value="${esc(SE.id)}" disabled></label><label>Nome<input data-sh="n" value="${esc(S.n)}"></label><label style="grid-column:1/-1">Fala do vendedor<input data-sh="fala" value="${esc(S.fala || '')}"></label></div>
    <div class="acts"><label>Multiplicar todos os preços × <input id="seMul" type="number" step="0.1" value="1" style="width:70px"></label><button class="sbtn" id="seMulGo">Aplicar</button></div>
    <div class="selist">${rows || '<p class="mut">Sem produtos.</p>'}</div>
    <div class="acts"><button class="sbtn" id="seAdd">+ Produto</button><button class="gbtn" id="seSave">Salvar loja</button><button class="sbtn" id="seTry">Ver como jogador</button><button class="sbtn" id="seCode">Gerar código</button>${ov ? '<button class="sbtn" id="seReset">Voltar ao original</button>' : ''}</div><div id="seOut"></div>`,
    {
      wide: 1,
      after: b => {
        b.querySelectorAll('[data-sh]').forEach(
          x =>
            (x.onchange = () => {
              S[x.dataset.sh] = x.value;
            }),
        );
        b.querySelectorAll('[data-se]').forEach(
          x =>
            (x.onchange = () => {
              const [i, k] = x.dataset.se.split(':'),
                it = S.itens[+i],
                v = x.value;
              if (k === 'b') {
                it.b = {};
                v.split(',').forEach(p => {
                  const [a, c] = p.split(':').map(s => s.trim());
                  if (a) it.b[a] = +(c || 0) || 0;
                });
              } else if (['p', 'pl', 'q', 'min', 'nv', 'tier', 'r', 'lvl'].includes(k)) {
                if (v === '') delete it[k];
                else it[k] = +v;
              } else if (v === '' && ['slot', 'gem', 'd'].includes(k)) delete it[k];
              else it[k] = v;
              if (k === 't') {
                for (const [f] of Object.values(SE_FIELDS).flat())
                  if (!(SE_FIELDS[v] || []).some(q => q[0] === f)) delete it[f];
                for (const [f, , o] of SE_FIELDS[v] || []) if (it[f] == null && o) it[f] = seOpts(o)[0][0];
                if (v === 'buff') {
                  it.b = { xp: 10 };
                  it.min = 30;
                }
                if (['pot', 'mat', 'chips'].includes(v)) it.q = it.q || 10;
              }
              renderShopEd();
            }),
        );
        b.querySelectorAll('[data-sdel]').forEach(
          x =>
            (x.onclick = () => {
              S.itens.splice(+x.dataset.sdel, 1);
              renderShopEd();
            }),
        );
        b.querySelectorAll('[data-sm]').forEach(
          x =>
            (x.onclick = () => {
              const [i, d] = x.dataset.sm.split(':').map(Number),
                j = i + d;
              if (j < 0 || j >= S.itens.length) return;
              [S.itens[i], S.itens[j]] = [S.itens[j], S.itens[i]];
              renderShopEd();
            }),
        );
        b.querySelector('#seAdd').onclick = () => {
          S.itens.push({ t: 'pot', pot: 'h', q: 10, n: 'Novo produto', i: 'health-potion', p: 100, pl: 0 });
          renderShopEd();
        };
        b.querySelector('#seMulGo').onclick = () => {
          const m = +b.querySelector('#seMul').value || 1;
          for (const it of S.itens) {
            it.p = Math.round((it.p || 0) * m);
            it.pl = +((it.pl || 0) * m).toFixed(2);
          }
          renderShopEd();
        };
        b.querySelector('#seSave').onclick = () => {
          const o = shopOverrides();
          o[SE.id] = S;
          localStorage.setItem(SHOP_LS, JSON.stringify(o));
          admMsg(`Loja "${S.n}" salva. Já vale para os NPCs.`);
        };
        b.querySelector('#seTry').onclick = () => {
          const o = shopOverrides();
          o[SE.id] = S;
          localStorage.setItem(SHOP_LS, JSON.stringify(o));
          openShop(SE.id);
        };
        b.querySelector('#seCode').onclick = () => {
          b.querySelector('#seOut').innerHTML = codeBox(
            `  ${SE.id}: ${JSON.stringify(S)},`,
            'Cole dentro de SHOPS_BASE em client/src/dados/lojas.js (substitua a loja com o mesmo id).',
          );
          bindCopy(b.querySelector('#seOut'));
        };
        const r = b.querySelector('#seReset');
        if (r)
          r.onclick = () => {
            const o = shopOverrides();
            delete o[SE.id];
            localStorage.setItem(SHOP_LS, JSON.stringify(o));
            openShopEditor(SE.id);
          };
      },
    },
  );
}
/* lista de todas as lojas (painel ADM) */
function openShopList() {
  openWin(
    'Lojas dos NPCs',
    `<p class="mut">Escolha uma loja para editar os produtos e os preços. Para ligar uma loja a um NPC: editor da cidade → NPCs → Função "Loja configurável".</p>${shopIds()
      .map(id => {
        const S = getShop(id);
        return `<div class="row"><div><b>${esc(S.n)}</b><small>${id} · ${S.itens.length} ${S.itens.length === 1 ? 'produto' : 'produtos'}${shopOverrides()[id] ? ' · editada' : ''}</small></div><button data-so="${id}">Editar</button></div>`;
      })
      .join('')}
    <div class="acts"><input id="soNew" placeholder="id da loja nova (ex.: loja_porto)"><button class="gbtn" id="soAdd">Criar loja</button></div>`,
    {
      after: b => {
        b.querySelectorAll('[data-so]').forEach(x => (x.onclick = () => openShopEditor(x.dataset.so)));
        b.querySelector('#soAdd').onclick = () => {
          const id = b
            .querySelector('#soNew')
            .value.trim()
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '_');
          if (!id) return;
          const o = shopOverrides();
          if (!o[id] && !SHOPS_BASE[id]) {
            o[id] = { n: 'Nova loja', fala: 'Dê uma olhada!', itens: [] };
            localStorage.setItem(SHOP_LS, JSON.stringify(o));
          }
          openShopEditor(id);
        };
      },
    },
  );
}

export { openShopList, openShopEditor };
