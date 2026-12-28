import './roda.js'; // ordem de carga
import { $, clamp, esc, fmt } from '../../core/util.js';
import { calcStats, STATS } from '../../regras/atributos.js';
import { statLine } from '../../regras/itens.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { CLASSES, ALLIES } from '../../dados/classes/base.js';
import { focoHtml } from '../../dados/classes/focos.js';
import { skIc, skTipo, SK_TIPO } from '../../dados/icones/habilidades.js';
import { NPCE } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { rollDmg } from '../../jogo/combate/dano.js';
import { skillList, cdOf, custoOf, CURA_RAIO, specSkills, curaMul } from '../../jogo/combate/habilidades.js';
import { openMacro, macOf, regraDe, regraTxt } from '../../jogo/combate/macro.js';
import { walkToNpc } from '../../motor/controles.js';
import { openWin } from '../base.js';
import { uiSkills } from '../hud/hud.js';
import { skOk, sabeSk } from '../../jogo/heroi/mestres.js';
/* =====================================================================
   HABILIDADES — todas as habilidades da sua especialização, com o dano
   calculado pelos seus atributos de agora, e a barra de 10 espaços:
   arraste (ou clique na habilidade e depois no espaço) para mudar de
   lugar. Se o espaço estiver ocupado, as duas trocam. Salvo no personagem.
   ===================================================================== */
const SK_KIND = {
  hit: ['Golpe', 'Ataque forte em um alvo.'],
  dash: ['Investida', 'Avança até o inimigo e golpeia.'],
  multi: ['Rajada', 'Vários golpes ou projéteis.'],
  chain: ['Corrente', 'Salta de inimigo em inimigo, perdendo um pouco de força a cada salto.'],
  line: ['Raio em linha', 'Atinge todos os inimigos numa linha reta até o alcance.'],
  aoe: ['Área', 'Atinge todos os inimigos dentro do raio.'],
  aoeT: ['Área no alvo', 'Explode em volta do alvo e atinge quem estiver perto dele.'],
  marca: ['Marca', 'Marca o alvo. Os seus acertos carregam a marca até ela explodir.'],
  salto: ['Tiro e fuga', 'Atira e salta para longe do alvo.'],
  passo: ['Fuga', 'Muda de lugar na hora, na direção em que você anda.'],
  julg: ['Suprema em linha', 'Trava no alvo e atravessa quem estiver no caminho.'],
  colhe: ['Detonar veneno', 'Transforma o veneno que falta em dano imediato.'],
  zone: ['Zona', 'Deixa o chão afetado por alguns segundos, causando dano a cada intervalo.'],
  dot: ['Dano contínuo', 'O dano acontece aos poucos, enquanto o efeito durar.'],
  leech: ['Dreno', 'Causa dano e devolve parte em vida.'],
  heal: ['Cura', 'Recupera a sua vida na hora.'],
  hot: ['Cura contínua', 'Recupera vida aos poucos.'],
  shield: ['Escudo', 'Cria um escudo que absorve dano.'],
  buff: ['Fortalecer', 'Aumenta seus atributos por um tempo.'],
  summon: ['Invocação', 'Chama aliados que lutam por você.'],
};
let skSel = null;
function slotsOf() {
  if (!CH.slotsBy) CH.slotsBy = {};
  if (!CH.slotsBy[CH.spec])
    CH.slotsBy[CH.spec] = specSkills()
      .slice(0, 10)
      .map(s => s.id);
  while (CH.slotsBy[CH.spec].length < 10) CH.slotsBy[CH.spec].push(null);
  return CH.slotsBy[CH.spec];
}
function avgHit(mult, o) {
  let t = 0;
  for (let i = 0; i < 40; i++) t += rollDmg(mult, o).v;
  return t / 40;
}
const quadros = n => String(n).replace('.', ',') + (n === 1 ? ' quadro' : ' quadros');
const secs = ms => (ms / 1000).toFixed(ms % 1000 ? 1 : 0).replace('.', ',') + ' s';
/* o que a habilidade faz, em números, com os seus atributos de agora */
function skillNumbers(s) {
  const o = { tag: s.tag },
    m = s.mult || 1,
    L = [];
  const per = k => fmt(avgHit(m, { ...o, ...k }));
  switch (s.k) {
    case 'marca':
      L.push(
        ['Dano', `~${per({})}`],
        ['Explosão', `~${fmt(avgHit(s.fim, { ...o, aoe: 1 }))} no 5º acerto`],
        ['Marca dura', secs(s.dur)],
      );
      break;
    case 'passo':
      L.push(
        ['Dano', `~${per({ aoe: 1 })} a cada ${secs(s.tick)} no chão`],
        [
          'Bônus',
          Object.entries(s.b)
            .filter(([k]) => k !== 'spd')
            .map(([k, v]) => statLine(k, v, 1))
            .join(', '),
        ],
        ['Salto', quadros(s.pulo)],
      );
      break;
    case 'colhe':
      L.push(['Dano', `~${per({})}`], ['Bônus', 'mais 135% do veneno que ainda faltava']);
      break;
    case 'hit':
    case 'dash':
    case 'leech':
    case 'salto':
    case 'julg':
      L.push(['Dano', `~${per({})}`]);
      if (s.k === 'leech') L.push(['Cura', `${s.heal}% do dano`]);
      break;
    case 'multi':
      L.push(['Dano', `~${per({})} × ${s.cnt}`]);
      break;
    case 'chain':
      L.push(['Dano', `~${per({})} no primeiro, −15% a cada salto`], ['Saltos', s.cnt]);
      break;
    case 'line':
      L.push(['Dano', `~${per({})} em cada inimigo da linha`]);
      break;
    case 'aoe':
    case 'aoeT':
      L.push(['Dano', `~${per({ aoe: 1 })} em cada inimigo`], ['Raio', quadros(s.rad)]);
      break;
    case 'zone': {
      const n = Math.floor(s.dur / s.tick);
      L.push(
        ['Dano', `~${per({ aoe: 1 })} a cada ${secs(s.tick)}`],
        ['Total', `~${fmt(avgHit(m, { ...o, aoe: 1 }) * n)} em ${secs(s.dur)}`],
        ['Raio', quadros(s.rad)],
      );
      if (s.heal) L.push(['Cura', `${s.heal}% da vida por pulso`]);
      break;
    }
    case 'dot': {
      const n = Math.floor(s.dur / s.tick),
        v = avgHit(m, { ...o, dot: 1 });
      L.push(['Dano', `~${fmt(v)} a cada ${secs(s.tick)}`], ['Total', `~${fmt(v * n)} em ${secs(s.dur)}`]);
      break;
    }
    case 'heal':
      L.push(['Cura', `~${fmt(((STATS.mhp * s.pct) / 100) * curaMul())} (${s.pct}% da vida)`]);
      break;
    case 'hot': {
      const n = Math.floor(s.dur / s.tick);
      L.push(
        ['Cura', `~${fmt((STATS.mhp * s.pct) / 100)} a cada ${secs(s.tick)}`],
        ['Total', `~${fmt(((STATS.mhp * s.pct) / 100) * n)} em ${secs(s.dur)}`],
      );
      break;
    }
    case 'shield':
      L.push(
        ['Escudo', `~${fmt(((STATS.mhp * s.pct) / 100) * curaMul())} por ${secs(s.dur)}`],
        ['Segura', '70% de cada golpe (50% no PvP)'],
      );
      break;
    case 'buff':
      L.push(
        [
          'Bônus',
          Object.entries(s.b || {})
            .map(([k, v]) => statLine(k, v, 1))
            .join(', '),
        ],
        ['Duração', secs(s.dur * (s.tag === CH.spec ? 1.3 : 1))],
      );
      if (s.cost) L.push(['Custo', `${s.cost}% da vida`]);
      break;
    case 'summon': {
      const A2 = ALLIES[s.what];
      L.push(['Aliados', `${s.count} por ${secs(s.dur)}`]);
      if (A2) L.push(['Dano de cada', `~${fmt(avgHit(A2.atkPct / 100, { summ: 1 }))}`]);
      break;
    }
  }
  if (s.longe) L.push(['Efeito', 'até +112% de dano no alvo mais distante']);
  if (s.preso) L.push(['Efeito', `prende por ${secs(s.preso)}`]);
  if (s.pulo && s.k === 'salto') L.push(['Salto', s.pulo + ' quadros para trás']);
  if (s.raios) L.push(['Raio extra', `~${fmt(avgHit(s.raios, o))} por ataque básico`]);
  if (s.fim && s.k === 'zone') L.push(['Raio final', `~${fmt(avgHit(s.fim, { ...o, aoe: 1 }))}`]);
  if (s.venSe) L.push(['Efeito', '+60% em alvo envenenado']);
  if (s.caca) L.push(['Efeito', 'persegue o alvo e puxa quem está perto']);
  if (s.slow) L.push(['Efeito', 'deixa os inimigos lentos']);
  if (s.exec) L.push(['Efeito', 'mais forte em inimigos com pouca vida']);
  return L;
}
function openSkills() {
  if (!CH) return;
  calcStats(CH);
  const L = specSkills(),
    S = slotsOf(),
    C = CLASSES[CH.cls],
    spec = C.specs.find(x => x.id === CH.spec);
  const card = s => {
    const lock = !skOk(s),
      slot = S.indexOf(s.id),
      K = SK_KIND[s.k] || ['Habilidade', ''];
    return `<div class="skc${skSel === s.id ? ' on' : ''}${lock ? ' lk' : ''}" draggable="${!lock}" data-sk="${s.id}">
      <div class="skt"><span class="ski" style="color:${spec ? spec.c : '#f2d488'}">${skIc(s)}</span><div><b>${esc(s.n)}</b><small>${SK_TIPO[skTipo(s)]} · ${K[0]}${lock ? (s.lvl <= CH.lvl ? ' · <b class="up">aprenda com um mestre sombrio</b>' : ` · nível ${s.lvl}`) : ''}</small></div>${slot >= 0 ? `<span class="skslot">${(slot + 1) % 10}</span>` : ''}</div>
      <p>${esc(s.desc || '')}</p><p class="mut">${K[1]}</p>
      <dl>${skillNumbers(s)
        .map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`)
        .join(
          '',
        )}<dt>Custo</dt><dd>${fmt(custoOf(s))} de ${esc(C.res || 'mana')}</dd><dt>Recarga</dt><dd>${secs(cdOf(s))}</dd>${s.range ? `<dt>Alcance</dt><dd>${quadros(s.range)}</dd>` : ''}</dl></div>`;
  };
  const slots = S.map((id, i) => {
    const s = id && L.find(x => x.id === id);
    return `<button class="sks${s ? '' : ' vaz'}" data-slot="${i}" ${s ? `draggable="true" data-sk="${s.id}"` : ''} title="${s ? esc(s.n) : 'Espaço vazio'}"><span class="k">${(i + 1) % 10}</span>${s ? `<span style="color:${spec ? spec.c : '#f2d488'}">${skIc(s)}</span>` : '<i>vazio</i>'}</button>`;
  }).join('');
  openWin(
    `Habilidades · ${esc(spec ? spec.n : C.nome)}`,
    `${spec ? focoHtml(spec.id) : ''}<p class="mut">Os números usam os seus atributos de agora. Para mudar a barra: arraste uma habilidade até um espaço, ou clique nela e depois no espaço. Se o espaço já tiver outra, as duas trocam.</p>
    ${CH.apr ? (n => (n ? `<div class="row msp"><div><b>${n === 1 ? '1 habilidade espera' : n + ' habilidades esperam'} por você</b><small>Os mestres sombrios ficam nas ruínas de cada cidade. O primeiro é Malakar, na Vila Aurora.</small></div>${NPCE.some(q => q.fn === 'mestre') ? '<button class="gbtn" id="skM">Ir até o mestre</button>' : ''}</div>` : ''))(L.filter(s => !sabeSk(s) && s.lvl <= CH.lvl).length) : ''}<div class="skbar">${slots}</div><div class="acts"><button class="sbtn" id="skClr" ${skSel ? '' : 'disabled'}>Tirar da barra</button><button class="sbtn" id="skDef">Ordem padrão</button>${skSel ? `<span class="mut">Escolha um espaço para <b>${esc((L.find(x => x.id === skSel) || {}).n || '')}</b></span>` : ''}</div>
    <div class="skgrid">${L.map(card).join('')}</div>`,
    {
      wide: 1,
      after: b => {
        const put = (id, slot) => {
          const s = L.find(q => q.id === id);
          if (!s || !skOk(s)) return (skSel = null); // de outra classe, ainda não aprendida ou um texto arrastado de fora
          const S2 = slotsOf(),
            from = S2.indexOf(id);
          const cur = S2[slot];
          S2[slot] = id;
          if (from >= 0 && from !== slot) S2[from] = cur;
          skSel = null;
          uiSkills();
          saveAcct();
          sfx('click');
          openSkills();
        };
        b.querySelectorAll('.skc:not(.lk)').forEach(x => {
          x.onclick = () => {
            skSel = skSel === x.dataset.sk ? null : x.dataset.sk;
            openSkills();
          };
          x.ondragstart = e => {
            e.dataTransfer.setData('text/plain', x.dataset.sk);
            x.classList.add('drag');
          };
        });
        b.querySelectorAll('.sks').forEach(x => {
          x.onclick = () => {
            if (skSel) put(skSel, +x.dataset.slot);
            else if (x.dataset.sk) {
              skSel = x.dataset.sk;
              openSkills();
            }
          };
          if (x.dataset.sk) x.ondragstart = e => e.dataTransfer.setData('text/plain', x.dataset.sk);
          x.ondragover = e => {
            e.preventDefault();
            x.classList.add('over');
          };
          x.ondragleave = () => x.classList.remove('over');
          x.ondrop = e => {
            e.preventDefault();
            const id = e.dataTransfer.getData('text/plain');
            if (id) put(id, +x.dataset.slot);
          };
        });
        b.querySelector('#skClr').onclick = () => {
          const S2 = slotsOf(),
            i = S2.indexOf(skSel);
          if (i >= 0) S2[i] = null;
          skSel = null;
          uiSkills();
          saveAcct();
          openSkills();
        };
        const mm = b.querySelector('#skM');
        if (mm) mm.onclick = () => walkToNpc(NPCE.find(q => q.fn === 'mestre'));
        b.querySelector('#skDef').onclick = () => {
          delete CH.slotsBy[CH.spec];
          skSel = null;
          uiSkills();
          saveAcct();
          openSkills();
        };
      },
    },
  );
}

/* ---------- resumo ao passar o mouse na barra (ou segurar o dedo) ---------- */
const SKT = { el: null, t: 0, longo: 0 };
function skTip(b) {
  const s = b && b.dataset.s != null ? skillList()[+b.dataset.s] : null;
  if (!s || !CH) return skTipOff();
  if (!SKT.el) {
    SKT.el = document.createElement('div');
    SKT.el.id = 'skT';
    SKT.el.className = 'frame';
    SKT.el.setAttribute('role', 'tooltip');
    document.body.appendChild(SKT.el);
  }
  const K = SK_KIND[s.k] || ['Habilidade', ''],
    lock = !skOk(s),
    N = skillNumbers(s),
    cur = CH.cls === 'sacerdotisa' && ((s.pct && s.k !== 'shield') || (s.heal && s.k === 'zone') || s.healPct),
    M = macOf().sk.includes(s.id);
  SKT.el.innerHTML = `<div class="skh"><span class="ski">${skIc(s)}</span><div><b>${esc(s.n)}</b><small>${K[0]}${lock ? (s.lvl <= CH.lvl ? ' · <b class="up">aprenda com um mestre sombrio</b>' : ` · nível ${s.lvl}`) : ''}</small></div></div><p>${esc(s.desc || '')} <span class="mut">${K[1]}</span></p>
    <dl>${N.map(([a, c]) => `<dt>${a}</dt><dd>${c}</dd>`).join('')}${cur ? `<dt>Grupo</dt><dd>aliados a até ${CURA_RAIO} quadros recebem um terço</dd>` : ''}</dl>
    <div class="skf"><span>${fmt(custoOf(s))} de ${esc(CLASSES[CH.cls].res.toLowerCase())}</span><span>recarga ${secs(cdOf(s))}</span>${s.range ? `<span>alcance ${s.range}</span>` : ''}</div>${M ? `<p class="skm">No macro: ${regraTxt(s, regraDe(s))}</p>` : ''}<p class="mut ht">Botão direito: regras no macro</p>`;
  SKT.el.hidden = false;
  const r = b.getBoundingClientRect(),
    w = SKT.el.offsetWidth,
    h = SKT.el.offsetHeight;
  SKT.el.style.left = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px';
  SKT.el.style.top = Math.max(8, r.top - h - 10) + 'px';
}
function skTipOff() {
  if (SKT.el) SKT.el.hidden = true;
}
{
  const S = $('slots');
  let th = 0;
  S.addEventListener('pointerover', e => {
    if (e.pointerType !== 'touch') {
      const b = e.target.closest('.sl[data-s]');
      b ? skTip(b) : skTipOff();
    }
  });
  S.addEventListener('pointerleave', skTipOff);
  S.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    const b = e.target.closest('.sl[data-s]');
    clearTimeout(th);
    SKT.longo = 0;
    if (b)
      th = setTimeout(() => {
        SKT.longo = 1;
        skTip(b);
      }, 380);
  });
  for (const k of ['pointerup', 'pointercancel'])
    addEventListener(k, () => {
      clearTimeout(th);
      if (SKT.longo)
        setTimeout(() => {
          skTipOff();
          SKT.longo = 0;
        }, 1800);
    });
  S.addEventListener('contextmenu', e => {
    const b = e.target.closest('.sl[data-s]');
    e.preventDefault();
    if (!b || SKT.longo) return;
    const s = skillList()[+b.dataset.s];
    if (!s) return;
    skTipOff();
    const M = macOf();
    if (!M.sk.includes(s.id)) M.sk.push(s.id);
    openMacro(s.id);
  });
}

export { openSkills, SKT, slotsOf, SK_KIND };
