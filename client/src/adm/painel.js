import './comandos.js'; // ordem de carga
import { esc, $ } from '../core/util.js';
import { ADMF } from '../servicos/conta.js';
import { ic, openWin } from '../interface/base.js';
import { isAdm } from './base.js';
import { CMDS, execCmd } from './comandos.js';
import { monEdBind, monEdHtml } from './editores/monstros.js';
import { accBind, accHtml } from './contas.js';
import { admLive, ADL } from './painel-online.js';
/* ---------- painel ---------- */
let admTab = 'Servidor';
function openAdm(tab) {
  if (!isAdm()) return;
  if (tab) admTab = tab;
  const live = ADL.tabs.map(t => t[0]),
    tabs = [...live, 'Personagem', 'Itens', 'Mundo', 'Testes', 'Monstros', 'Editores', 'Contas', 'Comandos'];
  let body = '';
  if (['Personagem', 'Itens', 'Mundo', 'Testes', 'Editores'].includes(admTab))
    body = `<div class="cmds">${CMDS.filter(c => c.c === admTab)
      .map(cmdCard)
      .join('')}</div>`;
  if (admTab === 'Comandos')
    body = `<p class="mut">Digite no campo vermelho (aperte Enter no jogo para focar) ou use os botões das abas. Exemplo: <code>/ir cripta 50 idle</code>.</p>${window.ONLINE ? `<h4>Moderação (online)</h4><div class="cmds"><div class="cmd"><code>/banir ‹nome› ‹motivo›</code><small>Bloqueia a conta e derruba o jogador na hora. Vale o login ou o nome do personagem.</small></div><div class="cmd"><code>/mutar ‹nome› ‹minutos› ‹motivo›</code><small>Deixa o jogador sem falar no chat (60 minutos se você não disser). O jogo já faz isso sozinho por 1 hora em caso de racismo, homofobia e xingamento.</small></div><div class="cmd"><code>/desmutar ‹nome›</code><small>Deixa falar de novo.</small></div><div class="cmd"><code>/desbanir ‹nome›</code><small>Libera a conta de novo (use o login).</small></div><div class="cmd"><code>/expulsar ‹nome› ‹motivo›</code><small>Derruba o jogador, mas ele pode voltar.</small></div><div class="cmd"><code>/online</code><small>Mostra quem está online agora.</small></div></div><h4>Jogo</h4>` : ''}<div class="cmds">${CMDS.map(c => `<div class="cmd"><code>/${c.id} ${(c.a || []).map(p => '‹' + p.k + '›').join(' ')}</code><small>${esc(c.n)}${c.d ? ' — ' + esc(c.d) : ''}</small></div>`).join('')}</div>`;
  if (live.includes(admTab)) body = '<div id="adL"><p class="mut">Carregando…</p></div>';
  else if (!['Monstros', 'Contas'].includes(admTab))
    body =
      `<input class="admq" id="admQ" placeholder="Buscar em todos os comandos (ouro, chefe, clima…)" value="">` + body;
  if (admTab === 'Monstros') body = monEdHtml();
  if (admTab === 'Contas') body = accHtml();
  const I = {
      Servidor: 'castle',
      Números: 'treasure-map',
      Eventos: 'falling-star',
      Códigos: 'present',
      Denúncias: 'shouting',
      Personagem: 'male',
      Itens: 'chest',
      Mundo: 'sunrise',
      Testes: 'crosshair',
      Monstros: 'troll',
      Editores: 'anvil',
      Contas: 'crown',
      Comandos: 'scroll-unfurled',
    },
    G = [
      ['Jogadores', [...live, 'Contas']],
      ['Meu herói', ['Personagem', 'Itens', 'Testes']],
      ['Criar o mundo', ['Editores', 'Monstros', 'Mundo']],
      ['Ajuda', ['Comandos']],
    ];
  openWin(
    'Painel ADM',
    `<div class="nlado adm46"><nav>${G.map(([g, L]) => `<small>${g}</small>${L.map(t => `<button data-at="${t}" aria-pressed="${t === admTab}">${ic(I[t] || 'crown')}<span>${t}</span></button>`).join('')}`).join('')}</nav><div class="ncorpo"><h3>${ic(I[admTab] || 'crown')} ${admTab}</h3>${body}</div></div>`,
    {
      ico: 'crown',
      cls: 'enorme',
      after: b => {
        b.closest('.ov').classList.add('adm');
        b.querySelectorAll('[data-at]').forEach(x => (x.onclick = () => openAdm(x.dataset.at)));
        const bindCmds = () =>
          b.querySelectorAll('[data-cmd]').forEach(
            x =>
              (x.onclick = () => {
                const c = CMDS.find(q => q.id === x.dataset.cmd),
                  card = x.closest('.cmd'),
                  a = {};
                card.querySelectorAll('[data-k]').forEach(i => (a[i.dataset.k] = i.value));
                execCmd(c, a);
                if (c.flag || c.c === 'Personagem' || c.c === 'Itens')
                  setTimeout(() => !$('win').hidden && admTab !== 'Monstros' && openAdm(), 60);
              }),
          );
        bindCmds();
        if (live.includes(admTab)) admLive(admTab, b);
        const q = b.querySelector('#admQ');
        if (q) {
          q.onkeydown = e => e.stopPropagation();
          q.oninput = () => {
            const f = s =>
                String(s || '')
                  .toLowerCase()
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, ''),
              v = f(q.value).trim(),
              g = b.querySelector('.cmds');
            if (!g) return;
            g.innerHTML =
              CMDS.filter(c => (v ? f(c.n + ' ' + c.d + ' ' + c.id).includes(v) : c.c === admTab))
                .map(cmdCard)
                .join('') || '<p class="mut">Nada encontrado.</p>';
            bindCmds();
          };
        }
        if (admTab === 'Monstros') monEdBind(b);
        if (admTab === 'Contas') accBind(b);
      },
    },
  );
}
function cmdCard(c) {
  const on = c.flag && ADMF[c.flag];
  const inputs = (c.a || [])
    .filter(p => !(c.flag && p.k === 'v'))
    .map(p => {
      const o = p.opts ? p.opts() : null;
      return o
        ? `<select data-k="${p.k}" aria-label="${p.k}">${o.map(v => `<option ${v == p.def ? 'selected' : ''}>${v}</option>`).join('')}</select>`
        : `<input data-k="${p.k}" value="${p.def ?? ''}" placeholder="${p.ph || p.k}" aria-label="${p.k}">`;
    })
    .join('');
  return `<div class="cmd${on ? ' on' : ''}"><div class="cmh"><b>${esc(c.n)}</b>${c.flag ? `<em>${on ? 'ligado' : 'desligado'}</em>` : ''}<code>/${c.id}</code></div>${c.d ? `<small>${esc(c.d)}</small>` : ''}<div class="ar">${inputs}<button class="go" data-cmd="${c.id}">${c.flag ? (on ? 'Desligar' : 'Ligar') : c.c === 'Editores' ? 'Abrir' : 'Executar'}</button></div></div>`;
}

export { openAdm };
