import './mapa.js'; // ordem de carga
import { clamp, esc, $ } from '../../core/util.js';
import { NPCE, MAP, now, A } from '../../core/estado.js';
import { TRAJES } from '../../dados/trajes/base.js';
import { defaultLook, buildLook } from '../../motor/personagem/aparencia.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { findFreeTile } from '../../jogo/mundo/viagem.js';
import { CE, ceSnap, renderCityEd } from './cidade.js';
/* =====================================================================
   NPCs NO EDITOR DA CIDADE (v100) — modelos prontos para adicionar,
   virar para qualquer lado, roupa, ronda e falas em balão.
   Campos do NPC: dir (0 frente, 1 costas, 2 esquerda, 3 direita),
   look { cls, of }, ronda { v: lado, q: quadros }, guarda (fora da lista),
   bolhas (falas soltas). A ronda anda em js/game/vida.js (updRonda).
   ===================================================================== */
const NPC_LADO = [
  [0, '⬇ Frente'],
  [3, '➡ Direita'],
  [1, '⬆ Costas'],
  [2, '⬅ Esquerda'],
];
const FALA_SENT = ['Tudo calmo por aqui.', 'Ande com cuidado, viajante.', 'Alto! …Ah, é você. Pode passar.'],
  BOLHA_SENT = ['Tudo em ordem.', 'Quem vem lá?', 'Mais uma volta…'];
/* [nome, título, classe, traje, extras] */
const NPC_MOD = [
  ['Sentinela', 'Vigia da cidade', 'guardiao', 'gua_vigia', { g: 1 }],
  ['Guarda Real', 'Guarda do reino', 'guardiao', 'gua_imperial', { g: 1 }],
  ['Sentinela da Aurora', 'Guarda de elite', 'guardiao', 'gua_aurora', { g: 1 }],
  ['Templário', 'Guarda do templo', 'guardiao', 'gua_templario', { g: 1 }],
  ['Soldado', 'Recruta da guarda', 'guerreiro', 'gue_recruta', { g: 1 }],
  ['Cavaleiro de Prata', 'Cavaleiro', 'guerreiro', 'gue_prata', { g: 1 }],
  ['Cavaleiro Negro', 'Cavaleiro', 'guerreiro', 'gue_negro', { g: 1 }],
  ['General', 'Comandante da guarda', 'guerreiro', 'gue_general', { g: 1 }],
  ['Centurião', 'Guarda do portão', 'guerreiro', 'gue_centuriao', { g: 1 }],
  ['Samurai', 'Espadachim', 'guerreiro', 'gue_samurai', { g: 1 }],
  ['Viking', 'Guerreiro do norte', 'guerreiro', 'gue_viking', { g: 1 }],
  ['Arqueira Vigia', 'Vigia da muralha', 'arqueira', 'arq_batedora', { g: 1 }],
  ['Patrulheira', 'Patrulha da neve', 'arqueira', 'arq_neve', { g: 1 }],
  ['Ninja', 'Vigia da noite', 'monge', 'mon_ninja', { g: 1 }],
  ['Pirata', 'Marinheira', 'arqueira', 'arq_pirata'],
  ['Viajante', 'De passagem', 'monge', 'mon_andarilho'],
  ['Mago', 'Estudioso da magia', 'mago', 'mag_real'],
  ['Astrônomo', 'Observa as estrelas', 'mago', 'mag_astronomo'],
  ['Mago do Gelo', 'Mago', 'mago', 'mag_gelo'],
  ['Noviça', 'Ajudante do templo', 'sacerdotisa', 'sac_novica'],
  ['Sacerdotisa', 'Sacerdotisa do sol', 'sacerdotisa', 'sac_sol'],
  ['Druida', 'Cuida da floresta', 'sacerdotisa', 'sac_druida'],
  ['Oráculo', 'Vê o futuro', 'sacerdotisa', 'sac_oraculo'],
  ['Mestre do Templo', 'Mestre das artes', 'monge', 'mon_mestre'],
  ['Domador', 'Cuida das feras', 'invocador', 'inv_domador'],
  ['Dançarina', 'Artista de rua', 'invocador', 'inv_danca'],
  ['Médico', 'Cuida dos doentes', 'necromante', 'nec_peste'],
  ['Coveiro', 'Cuida do cemitério', 'necromante', 'nec_coveiro'],
  ['Morador', 'Morador', 'guerreiro', '', { spr: 'cid1' }],
  ['Moradora', 'Moradora', 'sacerdotisa', '', { spr: 'cid2' }],
  ['Rapaz', 'Morador', 'guerreiro', '', { spr: 'cid3' }],
  ['Moça', 'Moradora', 'sacerdotisa', '', { spr: 'cid4' }],
  ['Vendedor', 'Loja', 'guerreiro', '', { spr: 'tobias', fn: 'loja' }],
  ['Ferreiro', 'Forja', 'guerreiro', '', { spr: 'brasa', fn: 'forja' }],
  ['Cozinheira', 'Loja de comidas', 'sacerdotisa', '', { spr: 'marta', fn: 'comidas' }],
  ['Ancião', 'Conta histórias', 'mago', '', { spr: 'tome' }],
];
const npcModLook = m => (m[4] && m[4].spr ? null : { cls: m[2], of: m[3] });
/* folha do modelo para a galeria e para a prévia no mapa */
function npcModImg(m) {
  if (m[4] && m[4].spr) return A.lpc[m[4].spr];
  const L = npcModLook(m),
    k = 'look:' + JSON.stringify(L);
  let im = A.lpc[k];
  if (!im) {
    im = A.lpc[k] = buildLook(L.cls, { npcArma: 1, ...defaultLook(L.cls), ...L });
    im._n = 1;
  }
  im._t = now;
  return im;
}
const npcFig = (m, dir) => ({
  kind: 'x',
  spr: { type: 'lpc', img: npcModImg(m) },
  dir: dir || 0,
  moving: false,
  atkT: -9e9,
  hurtT: -9e9,
  scale: 1,
  ph: 0,
  cos: {},
});
function npcNovo(i, x, y, dir) {
  const m = NPC_MOD[i],
    o = m[4] || {},
    id = 'npc_' + Date.now().toString(36) + ((Math.random() * 1296) | 0).toString(36);
  return {
    id,
    n: m[0],
    r: m[1],
    x,
    y,
    dir: dir || 0,
    fn: o.fn || 'fala',
    fala: o.g ? FALA_SENT : ['Olá, aventureiro!'],
    ...(o.spr ? { spr: o.spr } : { look: npcModLook(m) }),
    ...(o.g ? { guarda: 1, bolhas: BOLHA_SENT } : {}),
  };
}
/* galeria */
function npcGaleria() {
  return `<p class="mut">Escolha um modelo, depois clique no mapa para colocar. Tecla R vira antes de colocar.</p><div class="acts" style="margin:4px 0"><button class="sbtn" id="ngX">Voltar para a lista</button><button class="sbtn" id="ngR">⟳ ${(NPC_LADO.find(q => q[0] === (CE.ndir || 0)) || [])[1]}</button></div><div class="npgal">${NPC_MOD.map((m, i) => `<button data-nm="${i}" aria-pressed="${CE.nmod === i}"><canvas width="96" height="96" data-ng="${i}"></canvas><small>${esc(m[0])}</small></button>`).join('')}</div>`;
}
function npcGalBind(R) {
  R.querySelector('#ngX').onclick = () => {
    CE.nadd = 0;
    CE.nmod = null;
    renderCityEd();
  };
  R.querySelector('#ngR').onclick = npcGira;
  R.querySelectorAll('[data-nm]').forEach(
    b =>
      (b.onclick = () => {
        CE.nmod = +b.dataset.nm;
        R.querySelectorAll('[data-nm]').forEach(q => q.setAttribute('aria-pressed', q === b));
      }),
  );
  const L = [...R.querySelectorAll('[data-ng]')],
    pinta = () => {
      if (!L[0] || !L[0].isConnected) return;
      for (const c of L) {
        const g = c.getContext('2d');
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, 96, 96);
        g.imageSmoothingEnabled = false;
        g.setTransform(1.6, 0, 0, 1.6, 0, 0);
        try {
          drawSprite(g, npcFig(NPC_MOD[+c.dataset.ng], CE.ndir), 14, 25);
        } catch (e) {}
      }
      setTimeout(pinta, 350);
    };
  pinta();
}
/* vira o NPC escolhido (ou o que vai ser colocado) */
function npcVira(dir) {
  const e = NPCE.find(q => q.id === CE.npc),
    n = (MAP.def.npcs || []).find(q => q.id === CE.npc);
  if (!e || !n) return;
  ceSnap();
  e.dir = n.dir = dir;
  if (e.cd != null) e.cd = dir;
  CE.sel = null;
  const b = $('cityEd');
  b.querySelectorAll('[data-nd]').forEach(q => q.setAttribute('aria-pressed', +q.dataset.nd === dir));
  const u = $('ceUndo');
  if (u) u.disabled = false;
}
function npcGira() {
  const O = [0, 3, 1, 2],
    p = d => O[(O.indexOf(d || 0) + 1) % 4];
  if (CE.nadd) {
    CE.ndir = p(CE.ndir);
    const b = $('ngR');
    if (b) b.textContent = '⟳ ' + NPC_LADO.find(q => q[0] === CE.ndir)[1];
    return;
  }
  const e = NPCE.find(q => q.id === CE.npc);
  if (e) npcVira(p(e.dir));
}
/* partes do painel do NPC escolhido */
function npcPartes(n) {
  const e = NPCE.find(q => q.id === n.id) || n,
    R = n.ronda,
    cls = n.look && n.look.cls;
  return {
    vira: `<label>Virado para</label><div class="modes2 npv">${NPC_LADO.map(([d, t]) => `<button data-nd="${d}" aria-pressed="${(e.dir || 0) === d}">${t}</button>`).join('')}</div>`,
    traje: cls
      ? `<label>Roupa<select data-lk="of"><option value="">a da classe</option>${TRAJES.filter(t => t.cls === cls)
          .map(t => `<option value="${t.id}" ${n.look.of === t.id ? 'selected' : ''}>${esc(t.n)}</option>`)
          .join('')}</select></label>`
      : '',
    resto: `<label>Ronda<select id="nrV"><option value="">fica parado</option>${NPC_LADO.map(([d]) => `<option value="${d}" ${R && R.v === d ? 'selected' : ''}>anda para ${['baixo', 'cima', 'a esquerda', 'a direita'][d]} e volta</option>`).join('')}</select></label>${R ? `<label>Quadros da ronda<input type="number" id="nrQ" min="1" max="20" value="${R.q}"></label>` : ''}
      <label>Falas em balão, uma por linha (aparecem sozinhas)<textarea id="nrB">${esc((n.bolhas || []).join('\n'))}</textarea></label><label class="sel"><input type="checkbox" id="nrG" ${n.guarda ? '' : 'checked'}> aparece na lista de NPCs dos jogadores</label>`,
  };
}
function npcPartesBind(R, edita) {
  const q = s => R.querySelector(s);
  R.querySelectorAll('[data-nd]').forEach(b => (b.onclick = () => npcVira(+b.dataset.nd)));
  if (q('#nrV'))
    q('#nrV').onchange = e =>
      edita(n => {
        if (e.target.value === '') delete n.ronda;
        else n.ronda = { v: +e.target.value, q: (n.ronda && n.ronda.q) || 6 };
      });
  if (q('#nrQ'))
    q('#nrQ').onchange = e =>
      edita(n => {
        n.ronda = { ...n.ronda, q: clamp(Math.round(+e.target.value) || 1, 1, 20) };
      });
  if (q('#nrB'))
    q('#nrB').onchange = e =>
      edita(n => {
        const L = e.target.value
          .split('\n')
          .map(s => s.trim())
          .filter(Boolean);
        if (L.length) n.bolhas = L;
        else delete n.bolhas;
      });
  if (q('#nrG'))
    q('#nrG').onchange = e =>
      edita(n => {
        if (e.target.checked) delete n.guarda;
        else n.guarda = 1;
      });
  if (q('#nrD'))
    q('#nrD').onclick = () =>
      edita((n, d) => {
        const c = JSON.parse(JSON.stringify(n));
        c.id = 'npc_' + Date.now().toString(36);
        const p = findFreeTile([n.x + 1, n.y]) || [n.x + 1, n.y];
        c.x = p[0];
        c.y = p[1];
        if (!c.look && !c.spr) c.spr = n.id;
        d.npcs.push(c);
        CE.npc = c.id;
      });
}

export { NPC_MOD, npcFig, npcGira, npcNovo, npcPartesBind, npcGalBind, npcGaleria, npcPartes };
