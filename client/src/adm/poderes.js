import '../interface/hud/arauto.js'; // ordem de carga
import { MAXLVL, clamp } from '../core/util.js';
import { calcStats } from '../regras/atributos.js';
import { ACCT, saveAcct, CH, ADMF } from '../servicos/conta.js';
import { api } from '../servicos/nuvem.js';
import { STAT_NAMES } from '../dados/classes/base.js';
import { AFFIXES } from '../dados/itens.js';
import { DUNGEONS } from '../dados/dungeons/dungeons.js';
import { RUN, MAP, P } from '../core/estado.js';
import { getCity } from '../jogo/mundo/cidades.js';
import { MINE_D } from '../jogo/dungeon/minas.js';
import { enterCity, startRun } from '../jogo/mundo/viagem.js';
import { findFree } from '../jogo/combate/monstros.js';
import { cityDoors } from '../jogo/mundo/interiores.js';
import { ARN } from '../jogo/combate/arena.js';
import { uiCloseAll, openWin } from '../interface/base.js';
import { itemInfo, itemCell } from '../interface/janelas/mochila.js';
import { admMsg, need, isAdm } from './base.js';
import { CMDS } from './comandos.js';
import { whereIs } from './painel-online.js';
import { OL, $set_olRecv, olRecv, olSend, olHello } from '../rede/online.js';
import { $set_gClose, gClose, GDG } from '../rede/dungeon-grupo.js';
import { PT } from '../rede/partidas.js';
import { entraCastelo } from '../jogo/mundo/castelos.js';
import { mudaMundo } from '../interface/hud/barra-zoom-atualizacao.js';
import { EST_ORD } from '../motor/desenho/estacoes.js';
/* =====================================================================
   ADM (v94): invisível para todos os jogadores, ir até um jogador em
   qualquer lugar (outra cidade ou dentro da dungeon dele) e mudar os
   atributos dos próprios itens para testes.
   Quem confere se a conta é ADM é o servidor.
   ===================================================================== */
/* ---------- invisível: fica guardado neste navegador, para não aparecer sem querer ao recarregar ---------- */
try {
  ADMF.fan = localStorage.getItem('aldor-fan') === '1' ? 1 : 0;
} catch (e) {
  ADMF.fan = 0;
}
const souFan = () => isAdm() && !!ADMF.fan;
function poeFan(v) {
  ADMF.fan = v === undefined || v === '' ? (ADMF.fan ? 0 : 1) : +v ? 1 : 0;
  try {
    localStorage.setItem('aldor-fan', ADMF.fan);
  } catch (e) {}
  if (OL.on) olHello();
  admMsg(ADMF.fan ? 'Invisível: nenhum jogador vê você, nem na dungeon dele.' : 'Você voltou a aparecer para todos.');
}
/* ---------- onde estou: vai junto com a posição (o servidor só mostra isto ao ADM) ---------- */
const ondeRun = () =>
  PT || OL.pvp || ARN
    ? ['arena', 1]
    : RUN && !RUN.edit
      ? [RUN.d.id, Math.max(1, RUN.floor | 0)]
      : MAP && MAP.id === 'casa'
        ? ['casa', 1]
        : MAP && MAP.inside && MAP.inside.city
          ? ['dentro:' + MAP.inside.city, 1]
          : null;
const dgDe = id => (id === MINE_D.id ? MINE_D : DUNGEONS.find(d => d.id === id));
const ondeTxt = p =>
  p.rn && p.rn[0] === 'arena'
    ? 'numa luta'
    : p.rn && p.rn[0] === 'casa'
      ? 'na propriedade dele'
      : p.rn && p.rn[0].startsWith('dentro:') && !(p.map || '').startsWith('c:')
        ? 'dentro de uma casa em ' + ((getCity(p.rn[0].slice(7)) || {}).nome || 'uma cidade')
        : p.rn && dgDe(p.rn[0])
          ? `${dgDe(p.rn[0]).nome}, ${dgDe(p.rn[0]).mina ? 'camada' : 'andar'} ${p.rn[1]}`
          : whereIs(p.map);
/* ---------- ir até o jogador ---------- */
function admIr(id) {
  if (!isAdm()) return;
  if (!OL.ws || OL.ws.readyState !== 1) return admMsg('Só funciona no site, com o servidor ligado.', 'r');
  if (PT || OL.pvp || ARN) return admMsg('Termine a luta antes.', 'r');
  ADMF.irA = +id;
  olSend({ t: 'adir', id: +id });
}
async function admChega(m) {
  if (m.id !== ADMF.irA) return;
  ADMF.irA = 0;
  if (m.no) return admMsg('Esse jogador saiu do jogo.', 'r');
  uiCloseAll();
  const mp = m.map || '',
    rn = m.rn;
  if (OL.dg) gClose(true);
  admSolta();
  if (mp.startsWith('c:')) {
    const [cid, sub] = mp.slice(2).split(':');
    if (RUN || !MAP || MAP.id !== cid || MAP.inside) await enterCity([m.x, m.y], cid);
    if (sub) {
      const d = cityDoors(MAP).find(q => /castelo/.test(q.o.s));
      if (d) entraCastelo(d);
    }
    const f = findFree(m.x, m.y) || [m.x, m.y];
    P.x = P.fx = f[0];
    P.y = P.fy = f[1];
    P.moving = false;
    P.path = null;
    OL.last = '';
    return admMsg(`Você está com ${m.name}.`);
  }
  const d = rn && dgDe(rn[0]);
  if (d) {
    const gr = /^g:(\d+)/.exec(mp),
      host = gr ? +gr[1] : m.id,
      lv = ADMF.allLv;
    olSend({ t: 'advg', id: host });
    ADMF.vg = host;
    await new Promise(r => setTimeout(r, 350));
    GDG.joining = { key: 'g:' + host, host, hostName: m.name };
    ADMF.allLv = 1;
    try {
      await startRun(d, rn[1], 'manual');
    } finally {
      ADMF.allLv = lv;
    }
    if (!RUN || RUN.d !== d) {
      admSolta();
      return admMsg('Não consegui entrar na dungeon dele.', 'r');
    }
    await new Promise(r => setTimeout(r, 1300));
    admPula = m.id;
    for (let i = 0; i < 40 && admPula && RUN; i++) {
      admJunto();
      await new Promise(r => setTimeout(r, 150));
    }
    return admMsg(`Você está na dungeon de ${m.name}.`);
  }
  if (rn && rn[0].startsWith('dentro:')) {
    const c = rn[0].slice(7);
    if (getCity(c)) {
      await enterCity(null, c);
      return admMsg(`${m.name} está dentro de uma casa em ${MAP.def.nome}. Você está na cidade.`);
    }
  }
  admMsg(
    rn && rn[0] === 'arena'
      ? `${m.name} está numa luta. Tente quando terminar.`
      : rn && rn[0] === 'casa'
        ? `${m.name} está na propriedade dele. Use Visitar para entrar.`
        : `${m.name} está num lugar especial (torre, guilda ou quest) onde não dá para entrar.`,
    'r',
  );
}
let admPula = 0; // ao aparecer na dungeon, vai para o lado do jogador
function admJunto() {
  const e = OL.rp.get(admPula);
  if (!e || !P) return;
  admPula = 0;
  const f = findFree(e.x, e.y) || [e.x, e.y];
  P.x = P.fx = f[0];
  P.y = P.fy = f[1];
  P.moving = false;
  P.path = null;
}
function admSolta() {
  admPula = 0;
  if (ADMF.vg) {
    ADMF.vg = 0;
    olSend({ t: 'advg', id: 0 });
  }
}
/* ---------- o jogador visitado: o jogo dele passa a mandar os monstros, sem avisar nada quando o ADM está invisível ---------- */
function vigia(on) {
  if (on) {
    if (!OL.dg && RUN && !RUN.edit && MAP && !MAP.arena && !PT && !OL.pvp && dgDe(RUN.d.id)) {
      OL.dg = { role: 'host', key: 'g:' + OL.me, d: RUN.d.id, guests: new Set(), vig: 1 };
      OL.last = '';
    }
  } else if (OL.dg && OL.dg.vig) {
    OL.dg = null;
    OL.rp.clear();
    OL.last = '';
  }
}
/* preso numa dungeon de grupo de verdade (a visita do ADM não conta) */
const dgPreso = () => OL.dg && !OL.dg.vig;
{
  const r0 = olRecv;
  $set_olRecv(function (m) {
    if (m.t === 'adir')
      return void admChega(m).catch(e => {
        console.error(e);
        admMsg('Não deu para ir até lá.', 'r');
      });
    if (m.t === 'vig') return vigia(m.on);
    r0(m);
  });
  const c0 = gClose;
  $set_gClose(function (q) {
    const d = OL.dg,
      v = d && d.role === 'guest' && ADMF.vg === d.host;
    c0(q || (d && d.vig));
    if (v) admSolta();
  });
}
/* ---------- editor de atributos ---------- */
let IE94 = null;
function openItemEd(uid) {
  if (!need()) return;
  if (uid) IE94 = uid;
  const eq = Object.values(CH.eq).filter(Boolean),
    all = [...eq, ...CH.inv],
    it = all.find(i => i.uid === IE94) || all[0];
  if (!it) return admMsg('Você não tem nenhum item.', 'r');
  IE94 = it.uid;
  const nomes = AFFIXES.filter(a => a.stat !== 'ls' || it.slot === 'arma'),
    PR = { atk: 'Ataque', def: 'Defesa', hp: 'Vida' };
  openWin(
    'Atributos do item (ADM)',
    `<div class="ie94"><div class="igrid">${all.map(i => itemCell(i, i.uid === it.uid)).join('')}</div><div>${itemInfo(it)}
    <h4>Base</h4><div class="ie-n">${Object.keys(it.main)
      .filter(k => PR[k])
      .map(k => `<label>${PR[k]} <input type="number" data-mn="${k}" value="${Math.round(it.main[k])}"></label>`)
      .join(
        '',
      )}<label>Nível <input type="number" id="ieL" min="1" value="${it.ilvl}"></label><label>Refino <input type="number" id="ieR" min="0" max="15" value="${it.ref}"></label></div>
    <h4>Atributos extras (em %)</h4>${it.aff.map((a, i) => `<div class="af9"><select data-as="${i}" aria-label="Atributo ${i + 1}">${nomes.map(n => `<option value="${n.stat}" ${n.stat === a.stat ? 'selected' : ''}>${STAT_NAMES[n.stat]}</option>`).join('')}</select><input type="number" step="0.1" data-av="${i}" value="${a.v}" aria-label="Valor ${i + 1}"><button class="sbtn" data-ax="${i}" aria-label="Tirar">✕</button></div>`).join('') || '<p class="mut">Nenhum atributo extra.</p>'}
    <div class="acts"><button class="sbtn" id="ieA">+ Adicionar atributo</button><button class="gbtn" id="ieS">Salvar no item</button></div><p class="mut">Só vale para os seus itens, para testes.</p></div></div>`,
    {
      wide: 1,
      ico: 'crown',
      after: b => {
        b.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
        const n = (v, a, z) => {
          const x = parseFloat(String(v).replace(',', '.'));
          return Number.isFinite(x) ? clamp(x, a, z) : a;
        };
        const le = () => {
          it.aff = [...b.querySelectorAll('[data-as]')].map((s, i) => ({
            stat: s.value,
            v: n(b.querySelector(`[data-av="${i}"]`).value, 0, 1e5),
            n: (AFFIXES.find(a => a.stat === s.value) || {}).n,
          }));
          b.querySelectorAll('[data-mn]').forEach(i => (it.main[i.dataset.mn] = n(i.value, 0, 1e15)));
          it.ilvl = Math.floor(n(b.querySelector('#ieL').value, 1, MAXLVL));
          it.ref = Math.floor(n(b.querySelector('#ieR').value, 0, 15));
        };
        const fim = () => {
          calcStats(CH);
          saveAcct();
          openItemEd();
        };
        b.querySelectorAll('[data-uid]').forEach(x => (x.onclick = () => openItemEd(+x.dataset.uid)));
        b.querySelector('#ieS').onclick = () => {
          le();
          fim();
          admMsg('Item salvo: ' + it.name);
        };
        b.querySelector('#ieA').onclick = () => {
          le();
          const u = nomes.find(a => !it.aff.some(q => q.stat === a.stat)) || nomes[0];
          it.aff.push({
            stat: u.stat,
            v: +(u.v * (it.r + 1) * (1 + Math.log10(it.ilvl + 1) * 0.35)).toFixed(2),
            n: u.n,
          });
          fim();
        };
        b.querySelectorAll('[data-ax]').forEach(
          x =>
            (x.onclick = () => {
              le();
              it.aff.splice(+x.dataset.ax, 1);
              fim();
            }),
        );
      },
    },
  );
}
CMDS.splice(
  CMDS.findIndex(c => c.id === 'conjunto'),
  0,
  {
    id: 'atributos',
    c: 'Itens',
    n: 'Mudar os atributos de um item',
    d: 'Escolha um item seu e adicione, tire ou mude qualquer atributo.',
    run: () => {
      uiCloseAll();
      openItemEd();
    },
  },
);
CMDS.splice(
  CMDS.findIndex(c => c.id === 'invisivel') + 1,
  0,
  {
    id: 'fantasma',
    c: 'Mundo',
    n: 'Invisível para os jogadores',
    d: 'Ninguém vê você, nem nas cidades nem nas dungeons. Fica ligado até você desligar.',
    flag: 'fan',
    a: [{ k: 'v', ph: '1/0' }],
    run: a => poeFan(a.v),
  },
  {
    id: 'irate',
    c: 'Mundo',
    n: 'Ir até um jogador',
    d: 'Vai até ele em qualquer cidade ou dentro da dungeon. Escreva o nome do herói.',
    a: [{ k: 'nome', ph: 'nome do jogador' }],
    run: async a => {
      const s = await api('admin/stats').catch(() => null),
        f = v =>
          String(v || '')
            .toLowerCase()
            .trim(),
        L = ((s || {}).online || []).filter(p => p.login !== ACCT.user),
        t = L.find(p => f(p.name) === f(a.nome)) || L.find(p => f(p.name).startsWith(f(a.nome)));
      if (!t || !a.nome) return admMsg('Ninguém com esse nome está online.', 'r');
      admIr(t.uid);
    },
  },
  {
    id: 'estacao',
    c: 'Mundo',
    n: 'Estação do ano',
    d: 'Muda para o servidor inteiro. Automática volta ao normal (troca a cada 3 dias).',
    a: [{ k: 'e', def: 'automatica', opts: () => ['automatica', ...EST_ORD] }],
    run: a => mudaMundo({ estacao: EST_ORD.includes(a.e) ? a.e : '' }),
  },
);

export { poeFan, admIr, ondeTxt, ondeRun, admSolta, souFan, dgPreso };
