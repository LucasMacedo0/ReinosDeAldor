import '../painel.js'; // ordem de carga
import { esc } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { MONSTERS } from '../../dados/monstros.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { MONS, P, A } from '../../core/estado.js';
import { ensureSprites, customSprites } from '../../motor/carregador.js';
import { sprPreview } from '../../motor/personagem/sprites.js';
import { FLOORS_PER } from '../../jogo/dungeon/andares.js';
import { monSprite, findFree } from '../../jogo/combate/monstros.js';
import { uiCloseAll } from '../../interface/base.js';
import { admMsg, ADM_LS, lsSet, lsGet, admMon } from '../base.js';
import { openAdm } from '../painel.js';
import { saveDunLS, dunCode } from './dungeons.js';
import { openSpriteImport } from './importar-sprite.js';
/* =====================================================================
   EDITOR DE MONSTROS — muda um monstro no jogo todo, só numa dungeon ou só
   num andar de uma dungeon. Também troca o desenho (inclusive por uma
   imagem enviada em "Importar imagem") e a cor.
   ===================================================================== */
let meKey = 'rato',
  meScope = 'global',
  meFloor = 0;
const ME_F = [
  ['n', 'Nome', 't'],
  ['hp', 'Vida ×', 'n'],
  ['atk', 'Ataque ×', 'n'],
  ['def', 'Defesa ×', 'n'],
  ['xp', 'XP ×', 'n'],
  ['gold', 'Ouro ×', 'n'],
  ['spd', 'ms por passo', 'n'],
  ['aspd', 'ms entre ataques', 'n'],
  ['scale', 'Tamanho', 'n'],
  ['range', 'Alcance (1 = perto)', 'n'],
  ['tint', 'Cor da aura (chefe)', 'c'],
  ['cor', 'Cor do corpo', 'c'],
  ['corForca', 'Força da cor (0 a 1)', 'n'],
  ['fly', 'Voa (1/0)', 'n'],
];
function meDun() {
  return meScope === 'global' ? null : DUNGEONS.find(d => d.id === meScope);
}
function meMerged() {
  const d = meDun(),
    base = MONSTERS[meKey] || {};
  if (!d) return { ...base };
  const a = d.andares && d.andares[meFloor];
  return { ...base, ...((d.mobs || {})[meKey] || {}), ...(meFloor >= 0 && a && a.mobs ? a.mobs[meKey] || {} : {}) };
}
function allSprites() {
  return [...Object.keys(A.monMeta || {}).map(n => 'm3:' + n), ...Object.keys(customSprites()).map(n => 'cu:' + n)];
}
function monEdHtml() {
  const M = meMerged(),
    d = meDun(),
    sprs = allSprites(),
    keys = d
      ? [
          ...new Set([
            ...d.monstros,
            d.chefe,
            ...(d.andares || []).flatMap(a => [...(a.monstros || []), a.chefe || '']).filter(Boolean),
            ...Object.keys(MONSTERS),
          ]),
        ]
      : Object.keys(MONSTERS);
  return `<div class="af"><label>Onde vale a mudança<select id="meScope"><option value="global">No jogo todo</option>${DUNGEONS.map(q => `<option value="${q.id}" ${q.id === meScope ? 'selected' : ''}>Só em: ${esc(q.nome)}</option>`).join('')}</select></label>
  ${d ? `<label>Andar<select id="meFloor"><option value="-1" ${meFloor < 0 ? 'selected' : ''}>Todos os andares</option>${Array.from({ length: FLOORS_PER }, (_, i) => `<option value="${i}" ${i === meFloor ? 'selected' : ''}>Só no andar ${i + 1}</option>`).join('')}</select></label>` : ''}
  <label>Monstro<select id="meSel">${keys.map(k => `<option ${k === meKey ? 'selected' : ''} value="${k}">${k} · ${esc(MONSTERS[k].n)}${d && d.monstros.includes(k) ? ' ✓' : ''}</option>`).join('')}</select></label>${d ? '' : '<label>Novo monstro (chave)<input id="meNew" placeholder="ex.: orc_verde"></label>'}</div>
  ${d ? `<p class="mut">Os valores mudados aqui valem só em <b>${esc(d.nome)}</b>${meFloor >= 0 ? `, andar ${meFloor + 1}` : ''}. ✓ = o monstro já aparece nesta dungeon. <label class="sel"><input type="checkbox" id="meIn" ${d.monstros.includes(meKey) ? 'checked' : ''}> aparece nesta dungeon</label></p>` : ''}
  <h4>Atributos</h4><div class="af">${ME_F.map(([k, l, t]) => (t === 'c' ? `<label>${l}<span class="cpick"><input type="color" data-mf="${k}" value="${M[k] || '#ffffff'}" ${M[k] ? '' : 'data-empty="1"'}><button class="sbtn" data-clr="${k}">sem cor</button></span></label>` : `<label>${l}<input data-mf="${k}" value="${esc(M[k] ?? '')}" ${t === 'n' ? 'inputmode="decimal"' : ''}></label>`)).join('')}
  <label>Desenho<select data-mf="spr">${sprs.map(s => `<option ${s === M.spr ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
  <label>Tiro (se alcance > 1)<select data-mf="shot"><option value="">nenhum</option>${['poisonShot', 'iceShot', 'fireShot', 'shadowShot'].map(s => `<option ${s === M.shot ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>
  <div class="mprev"><canvas id="mePrev" width="128" height="128"></canvas><button class="sbtn" id="meImg">Importar imagem de monstro…</button></div>
  <h4>Ataques de chefe (deixe vazio para monstro comum)</h4><div class="af"><label style="grid-column:1/-1">Lista em JSON — tipos: circle, ring, rain, summon<textarea data-mf="boss">${M.boss ? esc(JSON.stringify(M.boss)) : ''}</textarea></label></div>
  <div class="acts"><button class="gbtn" id="meSave">Salvar no jogo</button><button class="sbtn" id="meTest">Invocar para testar</button><button class="sbtn" id="meCode">Gerar código</button><button class="sbtn" id="meDel">Descartar edição salva</button></div><div id="meOut"></div>`;
}
function monEdRead(b) {
  const o = {};
  b.querySelectorAll('[data-mf]').forEach(i => {
    const k = i.dataset.mf,
      v = i.value.trim();
    if (v === '' || i.dataset.empty) return;
    if (k === 'boss') {
      try {
        o.boss = JSON.parse(v);
      } catch (e) {
        throw new Error('JSON dos ataques de chefe inválido');
      }
    } else if (['n', 'spr', 'tint', 'shot', 'cor'].includes(k)) o[k] = v;
    else o[k] = +v.replace(',', '.');
  });
  if (!o.n || !o.spr) throw new Error('Nome e desenho são obrigatórios');
  return o;
}
/* só o que mudou em relação ao monstro original */
function monDiff(o, base) {
  const r = {};
  for (const k in o) if (JSON.stringify(o[k]) !== JSON.stringify(base[k])) r[k] = o[k];
  return r;
}
function monEdBind(b) {
  const q = s => b.querySelector(s),
    out = q('#meOut');
  q('#meScope').onchange = e => {
    meScope = e.target.value;
    meFloor = -1;
    openAdm('Monstros');
  };
  if (q('#meFloor'))
    q('#meFloor').onchange = e => {
      meFloor = +e.target.value;
      openAdm('Monstros');
    };
  q('#meSel').onchange = e => {
    meKey = e.target.value;
    openAdm('Monstros');
  };
  b.querySelectorAll('[data-clr]').forEach(
    x =>
      (x.onclick = () => {
        const i = b.querySelector(`[data-mf="${x.dataset.clr}"]`);
        i.dataset.empty = '1';
        x.textContent = 'sem cor ✓';
      }),
  );
  b.querySelectorAll('input[type=color][data-mf]').forEach(
    i =>
      (i.oninput = () => {
        delete i.dataset.empty;
        prev();
      }),
  );
  const key = () =>
    (q('#meNew') &&
      q('#meNew')
        .value.trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')) ||
    meKey;
  const prev = async () => {
    let o;
    try {
      o = monEdRead(b);
    } catch (e) {
      return;
    }
    await ensureSprites([o.spr]);
    const S = monSprite(o),
      c = q('#mePrev'),
      g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    if (!S.img) return;
    g.imageSmoothingEnabled = false;
    const F = sprPreview(S),
      s = Math.min(128 / F.sw, 128 / F.sh) * (S.type === 'm3' ? 1 : 1);
    g.drawImage(F.img, F.sx, F.sy, F.sw, F.sh, (128 - F.sw * s) / 2, 128 - F.sh * s, F.sw * s, F.sh * s);
  };
  b.querySelectorAll('[data-mf]').forEach(i => i.addEventListener('change', prev));
  prev();
  q('#meImg').onclick = () => openSpriteImport();
  if (q('#meIn'))
    q('#meIn').onchange = e => {
      const d = meDun();
      d.monstros = e.target.checked ? [...new Set([...d.monstros, meKey])] : d.monstros.filter(k => k !== meKey);
      if (!d.monstros.length) d.monstros = [meKey];
      saveDunLS(d);
      admMsg(
        e.target.checked
          ? `${MONSTERS[meKey].n} agora aparece em ${d.nome}.`
          : `${MONSTERS[meKey].n} saiu de ${d.nome}.`,
      );
    };
  const store = o => {
    const k = key(),
      d = meDun();
    if (!d) {
      MONSTERS[k] = o;
      const s = lsGet(ADM_LS.m, {});
      s[k] = o;
      lsSet(ADM_LS.m, s);
      meKey = k;
      return `Monstro "${k}" salvo no jogo todo.`;
    }
    const diff = monDiff(o, MONSTERS[k]);
    if (meFloor >= 0) {
      d.andares = d.andares || [];
      const a = (d.andares[meFloor] = d.andares[meFloor] || {});
      a.mobs = a.mobs || {};
      a.mobs[k] = diff;
    } else {
      d.mobs = d.mobs || {};
      d.mobs[k] = diff;
    }
    saveDunLS(d);
    return `${o.n} salvo só em ${d.nome}${meFloor >= 0 ? ', andar ' + (meFloor + 1) : ''}.`;
  };
  q('#meSave').onclick = () => {
    try {
      admMsg(store(monEdRead(b)));
      openAdm('Monstros');
    } catch (e) {
      out.innerHTML = `<p style="color:#ff8f8f">${esc(e.message)}</p>`;
    }
  };
  q('#meTest').onclick = async () => {
    try {
      const o = monEdRead(b),
        k = key();
      if (!MONSTERS[k]) MONSTERS[k] = o;
      await ensureSprites([o.spr]);
      uiCloseAll();
      const f = findFree(P.x + 2, P.y) || [P.x, P.y + 1],
        m = admMon(k, f[0], f[1], CH.lvl, !!o.boss);
      m.M = o;
      m.spr = monSprite(o);
      MONS.push(m);
      admMsg('Monstro de teste invocado.');
    } catch (e) {
      out.innerHTML = `<p style="color:#ff8f8f">${esc(e.message)}</p>`;
    }
  };
  q('#meCode').onclick = () => {
    try {
      const k = key(),
        o = monEdRead(b),
        d = meDun();
      if (!d)
        out.innerHTML = codeBox(
          `  ${k}: ${jsObj(o)},`,
          'Cole esta linha dentro de MONSTERS em client/src/dados/monstros.js (substituindo a antiga, se existir).',
        );
      else {
        store(o);
        out.innerHTML = codeBox(
          dunCode(d),
          `Substitua o bloco da dungeon "${d.id}" em client/src/dados/dungeons/dungeons.js por este (ele já inclui as mudanças dos monstros em mobs/andares).`,
        );
      }
      bindCopy(out);
    } catch (e) {
      out.innerHTML = `<p style="color:#ff8f8f">${esc(e.message)}</p>`;
    }
  };
  q('#meDel').onclick = () => {
    const d = meDun();
    if (!d) {
      const s = lsGet(ADM_LS.m, {});
      delete s[meKey];
      lsSet(ADM_LS.m, s);
    } else {
      if (meFloor >= 0 && d.andares && d.andares[meFloor] && d.andares[meFloor].mobs)
        delete d.andares[meFloor].mobs[meKey];
      else if (d.mobs) delete d.mobs[meKey];
      saveDunLS(d);
    }
    admMsg('Edição descartada. Recarregue a página para voltar ao original.');
  };
}
function jsObj(o) {
  return (
    '{ ' +
    Object.entries(o)
      .map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v.replace(/'/g, "\\'")}'` : JSON.stringify(v)}`)
      .join(', ') +
    ' }'
  );
}
function codeBox(code, note) {
  return `<p class="mut">${note}</p><textarea class="code" readonly>${esc(code)}</textarea><div class="acts"><button class="gbtn" data-copy>Copiar código</button></div>`;
}
function bindCopy(root) {
  root.querySelectorAll('[data-copy]').forEach(
    b =>
      (b.onclick = async () => {
        const t = b.closest('div').parentElement.querySelector('textarea').value;
        try {
          await navigator.clipboard.writeText(t);
          b.textContent = 'Copiado!';
        } catch (e) {
          const ta = b.closest('div').parentElement.querySelector('textarea');
          ta.select();
          b.textContent = 'Selecionei: aperte Ctrl+C';
        }
      }),
  );
}

export { monEdBind, monEdHtml, bindCopy, codeBox, meKey };
export function $set_meKey(v) {
  return (meKey = v);
}
export function $set_meScope(v) {
  return (meScope = v);
}
export function $set_meFloor(v) {
  return (meFloor = v);
}
