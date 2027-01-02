import '../../jogo/temporada/encontros.js'; // ordem de carga
/* =====================================================================
   JANELA DA TEMPORADA MARÉ NEGRA (v128): banner do navio, tempo que falta,
   moedas, as missões (com o botão Finalizar) e a loja com a prévia no herói.
   ===================================================================== */
import { skinAtiva, skinUsa } from '../../jogo/pets/visual-loja.js';
import { T, esc, pl, teima } from '../../core/util.js';
import { CH, saveAcct } from '../../servicos/conta.js';
import { now, P } from '../../core/estado.js';
import { sfx } from '../../motor/audio.js';
import { effLook, folhaDe } from '../../motor/personagem/aparencia.js';
import { drawSprite } from '../../motor/personagem/sprites.js';
import { armaCarta } from '../../motor/personagem/armas.js';
import { ensureSprites } from '../../motor/carregador.js';
import { cosFront, cosBack, cosmOf, equipCos, cosItem } from '../../jogo/heroi/cosmeticos.js';
import { refreshLook } from '../../jogo/mundo/viagem.js';
import { ic, openWin, SCREEN } from '../base.js';
import {
  TP_FIM,
  TP_INI,
  TP_LOJA,
  TP_MOEDA_DIA,
  TP_MOEDA_SEM,
  TP_NOME,
  TP_PEDACOS,
  TP_PREMIOS,
  TP_TRILHA,
  tpMissoes,
} from '../../compartilhado/temporada-regras.js';
import { TP, estado, acao, ativa, agora, atualiza, peca, prontas } from '../../jogo/temporada/temporada.js';

const VIS = { aba: 'missoes', msg: '', certo: '', ocupado: false };
const ONDE = {
  capitao: 'Nas três estradas, perto das bandeiras rasgadas.',
  marujo: 'Jaulas na beira das três estradas. Leve o marujo até a estrada.',
  tesouro: 'Precisa de 4 pedaços de mapa. Os capitães carregam.',
  escolta: 'Começa na estrada de Valdória para Porto Coral. Fique perto da carroça.',
  entrega: 'Posto na praça das três cidades. Entregue a pé em 6 minutos, sem portal.',
  cais: 'No cais de Porto Coral. São 5 ondas.',
  farol: 'Um farol apagado em cada cidade.',
  ancora: 'Uma âncora em cada cidade, com um guardião.',
  reliquia: 'Uma relíquia em cada cidade.',
  imediato: 'Em Valdória.',
  almirante: 'Em Valdória. É o chefe mais forte da temporada.',
  emboscada: 'Nas estradas entre as cidades.',
  bau: 'Nas estradas entre as cidades.',
  acampamento: 'Nos arredores das cidades.',
  portal: 'Nos arredores das cidades.',
  vampiro: 'Só aparece à noite.',
};

const falta = ms => {
  const h = Math.max(0, Math.ceil(ms / 3600e3));
  return h > 47 ? `${pl(Math.ceil(h / 24), 'dia', 'dias')}` : h > 1 ? `${pl(h, 'hora', 'horas')}` : 'menos de 1 hora';
};
const resta = passo => passo - ((agora() - TP_INI) % passo);
const moeda = '<i class="tp-moeda" aria-hidden="true"></i>';

/* ---------- missões ---------- */
function cartaoMissao(s, m, p, ok, i, premio) {
  const pronta = !ok && p >= m.n;
  const onde = ONDE[m.k]
    ? ONDE[m.k] + (m.k === 'tesouro' ? ` Você tem ${Math.min(s.mp || 0, 12)} de ${TP_PEDACOS}.` : '')
    : '';
  const troca = i >= 0 && m.dupla && !ok && s.w.tr < 0;
  return `<div class="tp-m${ok ? ' feita' : pronta ? ' pronta' : ''}">
    <div class="tp-mt"><b>${esc(m.tx)}</b>${onde ? `<small>${onde}</small>` : ''}
      <div class="tp-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${m.n}" aria-valuenow="${Math.min(p, m.n)}"><i style="width:${Math.min(100, (100 * p) / m.n)}%"></i><span>${Math.min(p, m.n)} / ${m.n}</span></div>
    </div>
    <div class="tp-mp"><span class="tp-val">${moeda}${premio}</span>${
      ok
        ? '<span class="tp-ok">Finalizada</span>'
        : `<button class="gbtn" data-fim="${i}" ${pronta ? '' : 'disabled'}>Finalizar</button>`
    }${troca ? `<button class="sbtn" data-troca="${i}">${VIS.certo === 'troca' + i ? 'Confirmar troca' : 'Trocar'}</button>` : ''}</div>
  </div>`;
}
function abaMissoes(s) {
  if (!ativa()) return '<p class="tp-vazio">As missões desta temporada terminaram.</p>';
  const L = tpMissoes(s);
  return `<div class="tp-sec"><h4>Missão do dia</h4><small>Troca em ${falta(resta(864e5))}. Se não fizer, ela se perde.</small></div>
    ${cartaoMissao(s, L.d, s.d.p, s.d.ok, -1, TP_MOEDA_DIA)}
    <div class="tp-sec"><h4>Missões da semana</h4><small>Trocam em ${falta(resta(7 * 864e5))}</small></div>
    ${L.w.map((m, i) => cartaoMissao(s, m, s.w.p[i], s.w.ok[i], i, TP_MOEDA_SEM)).join('')}`;
}

/* ---------- loja ---------- */
const trajeId = () => 'mare_' + CH.cls.slice(0, 3);
const emUso = (id, tipo, nome) =>
  tipo === 'asas'
    ? cosmOf(CH).on.asas === id
    : tipo === 'chapeu'
      ? cosmOf(CH).on.chapeu === id
      : tipo === 'aura'
        ? cosmOf(CH).on.aura === id
        : tipo === 'rastro'
          ? cosmOf(CH).on.rastro === id
          : tipo === 'traje'
            ? CH.look.of === trajeId()
            : tipo === 'arma'
              ? CH.look.arm === 'mare'
              : tipo === 'titulo'
                ? CH.look.tt === nome
                : tipo === 'pet'
                  ? skinAtiva() === id.slice(4)
                  : false;
function usa(id, tipo, nome) {
  if (tipo === 'asas' || tipo === 'aura' || tipo === 'rastro' || tipo === 'chapeu') equipCos(id);
  else if (tipo === 'pet') {
    if (!skinUsa(id.slice(4))) return 'Escolha um pet para acompanhar você e tente de novo.';
  } else {
    if (tipo === 'traje') {
      CH.look.of = emUso(id, tipo) ? null : trajeId();
      CH.look.ofSem = 0;
      if (CH.look.of) CH.look.arm = null;
    } else if (tipo === 'arma') CH.look.arm = emUso(id, tipo) ? null : 'mare';
    else if (tipo === 'titulo') CH.look.tt = emUso(id, tipo, nome) ? '' : nome;
    refreshLook();
  }
  saveAcct();
  sfx('clang', 0.5);
  return '';
}
function cartaoLoja(s, [id, tipo, nome, preco]) {
  const tem = s.own.includes(id),
    on = tem && emUso(id, tipo, nome);
  const botao = !tem
    ? `<button class="gbtn" data-compra="${id}" ${s.c >= preco ? '' : 'disabled'}>${VIS.certo === id ? 'Confirmar' : `${moeda}${preco}`}</button>`
    : tipo === 'movel'
      ? '<span class="tp-ok">No depósito da casa</span>'
      : `<button class="${on ? 'sbtn' : 'gbtn'}" data-usa="${id}">${on ? 'Tirar' : 'Usar'}</button>`;
  const previa =
    tipo === 'titulo'
      ? `<div class="tp-tit">${esc(nome)}</div>`
      : `<canvas data-pv="${id}" data-tipo="${tipo}" width="192" height="192" role="img" aria-label="${esc(nome)}"></canvas>`;
  return `<div class="tp-i${tem ? ' tem' : ''}">${previa}<b>${esc(nome)}</b>${botao}</div>`;
}
const GRUPOS = [
  ['Para o herói', ['asas', 'traje', 'arma', 'pet', 'aura', 'rastro']],
  ['Para a casa', ['movel']],
  ['Títulos', ['titulo']],
];
function abaLoja(s) {
  return GRUPOS.map(
    ([n, tipos]) =>
      `<div class="tp-sec"><h4>${n}</h4></div><div class="tp-g">${TP_LOJA.filter(q => tipos.includes(q[1]))
        .map(q => cartaoLoja(s, q))
        .join('')}</div>`,
  ).join('');
}

/* ---------- trilha: prêmios de graça pelo total de moedas ganhas ---------- */
const NOME_TIPO = {
  titulo: 'Título',
  movel: 'Para a casa',
  rastro: 'Rastro',
  chapeu: 'Chapéu',
  aura: 'Aura',
  pet: 'Pet',
  asas: 'Asas',
};
function abaTrilha(s) {
  const tot = s.tot || 0,
    prox = TP_TRILHA.find(q => q[3] > tot),
    ganhos = TP_TRILHA.filter(q => s.own.includes(q[0])).length;
  const topo = `<div class="tp-sec"><h4>Trilha da maré</h4><small>${ganhos} de ${TP_TRILHA.length}. Cada moeda ganha anda a trilha, mesmo depois de gasta.</small></div>
    <div class="tp-barra tp-larga" role="progressbar" aria-valuemin="0" aria-valuemax="${prox ? prox[3] : tot}" aria-valuenow="${tot}"><i style="width:${prox ? Math.min(100, (100 * tot) / prox[3]) : 100}%"></i><span>${prox ? `${tot} / ${pl(prox[3], 'moeda', 'moedas')} para ${esc(prox[2])}` : 'Trilha completa'}</span></div>`;
  const cartas = TP_TRILHA.map(([id, tipo, nome, marco]) => {
    const tem = s.own.includes(id),
      on = tem && emUso(id, tipo, nome);
    const botao = !tem
      ? `<span class="tp-marco">${moeda}${marco}</span>`
      : tipo === 'movel'
        ? '<span class="tp-ok">No depósito da casa</span>'
        : `<button class="${on ? 'sbtn' : 'gbtn'}" data-usa="${id}">${on ? 'Tirar' : 'Usar'}</button>`;
    const previa =
      tipo === 'titulo'
        ? `<div class="tp-tit">${esc(nome)}</div>`
        : `<canvas data-pv="${id}" data-tipo="${tipo}" width="192" height="192" role="img" aria-label="${esc(nome)}"></canvas>`;
    return `<div class="tp-i${tem ? ' tem' : ' falta'}${prox && prox[0] === id ? ' prox' : ''}"><small>${NOME_TIPO[tipo]}</small>${previa}<b>${esc(nome.replace(' (visual de pet)', ''))}</b>${botao}</div>`;
  }).join('');
  return `${topo}<div class="tp-g">${cartas}</div>`;
}

/* ---------- prévias ---------- */
const PETIMG = {};
function desenhaHeroi(g, on, look, t, anda) {
  const e = {
    kind: 'p',
    spr: { type: 'lpc', img: look ? look.img : P.spr.img },
    dir: 0,
    moving: !!anda,
    mt: now,
    dur: 1e9,
    atkT: -9999,
    hurtT: -9999,
    scale: 1,
    ph: 0,
    cos: on,
    anim: 'slash',
    pv: 1,
    eu: 1,
    lookPv: look ? look.L : undefined,
  };
  const mk = 2.1,
    fx = 192 / mk / 2 - 16,
    fy = 192 / mk - 7 - T;
  g.save();
  g.scale(mk, mk);
  cosBack(g, e, fx, fy);
  drawSprite(g, e, fx, fy);
  cosFront(g, e, fx, fy);
  g.restore();
}
const FOLHA = new Map();
function folhaTraje() {
  const k = CH.id + trajeId();
  let f = FOLHA.get(k);
  if (!f) {
    const L = effLook({ ...CH, look: { ...CH.look, of: trajeId(), arm: null, tin: 0, ofSem: 0 } });
    FOLHA.set(k, (f = { L: { ...CH.look, of: trajeId(), arm: null, tin: 0, ofSem: 0 }, img: folhaDe(CH.cls, L) }));
  }
  return f;
}
function pintaPrevia(c, t) {
  const g = c.getContext('2d'),
    id = c.dataset.pv,
    tipo = c.dataset.tipo;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, 192, 192);
  g.imageSmoothingEnabled = false;
  const on = cosmOf(CH).on;
  if (tipo === 'movel') {
    const q = peca(id);
    if (!q) return;
    const [x, y, w, h] = q.r,
      k = Math.min(2, 172 / w, 172 / h);
    g.drawImage(q.im, x, y, w, h, (192 - w * k) / 2, (192 - h * k) / 2, w * k, h * k);
  } else if (tipo === 'pet') {
    const k = id.slice(4),
      im = (PETIMG[k] ||= Object.assign(teima(new Image()), { src: `assets/mon/pet_${k}.webp` }));
    if (im.complete && im.naturalWidth) {
      const fw = im.naturalWidth / 7,
        f = 1 + (Math.floor(t / 140) % 6);
      g.drawImage(im, f * fw, 2 * fw, fw, fw, -34, -62, 260, 260);
    }
  } else if (tipo === 'chapeu') desenhaHeroi(g, { ...on, asas: null, chapeu: id }, null, t);
  else if (tipo === 'asas') desenhaHeroi(g, { ...on, asas: id }, null, t);
  else if (tipo === 'aura') desenhaHeroi(g, { ...on, aura: id }, null, t);
  else if (tipo === 'traje') desenhaHeroi(g, { ...on, asas: null }, folhaTraje(), t);
  else if (tipo === 'rastro') {
    for (let i = 0; i < 16; i++) {
      const f = (t / 900 + i / 16) % 1;
      g.globalAlpha = (1 - f) * 0.85;
      const cor = cosItem(id).c;
      g.fillStyle = cor[i % cor.length];
      g.beginPath();
      g.arc(96 - f * 84, 168 - Math.sin(f * 9 + i) * 8 - f * 14, 3 + 5 * (1 - f), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    desenhaHeroi(g, { ...on, rastro: null }, null, t, 1);
  }
}
let visiveis = [],
  rodando = false;
function anima() {
  visiveis = visiveis.filter(c => c.isConnected);
  if (!visiveis.length) return void (rodando = false);
  const t = performance.now(),
    H = innerHeight;
  for (const c of visiveis) {
    const r = c.getBoundingClientRect();
    if (r.bottom > 0 && r.top < H) pintaPrevia(c, t);
  }
  setTimeout(() => requestAnimationFrame(anima), 60);
}

/* ---------- a janela ---------- */
function html() {
  const s = estado();
  const fim = agora() >= TP_FIM;
  const topo = `<div class="tp-capa"><div class="tp-ct"><h3>${TP_NOME}</h3><span>${fim ? 'Temporada encerrada' : `Termina em ${falta(TP_FIM - agora())}`}</span></div>
    <div class="tp-saldo" aria-label="Moedas da temporada">${moeda}<b>${s ? s.c : '…'}</b><small>moedas</small></div></div>`;
  if (!s) return `<div class="tp">${topo}<p class="tp-vazio">Carregando a temporada…</p></div>`;
  const n = prontas(s).length;
  return `<div class="tp">${topo}
    <div class="tp-abas" role="tablist">
      <button role="tab" aria-selected="${VIS.aba === 'missoes'}" data-aba="missoes">Missões${n ? `<i>${n}</i>` : ''}</button>
      <button role="tab" aria-selected="${VIS.aba === 'trilha'}" data-aba="trilha">Trilha</button>
      <button role="tab" aria-selected="${VIS.aba === 'loja'}" data-aba="loja">Loja</button>
    </div>
    ${VIS.msg ? `<p class="tp-msg">${esc(VIS.msg)}</p>` : ''}
    ${VIS.aba === 'loja' ? abaLoja(s) : VIS.aba === 'trilha' ? abaTrilha(s) : abaMissoes(s)}
  </div>`;
}
const aberta = () => !document.getElementById('win').hidden && !!document.querySelector('#winB .tp');
function openTemporada() {
  if (!CH) return;
  if (!aberta()) VIS.certo = VIS.msg = ''; // o "Confirmar" de antes não fica armado para a próxima vez
  const rola = document.querySelector('#win .win'),
    y = aberta() && rola ? rola.scrollTop : 0;
  openWin('Temporada', html(), {
    ico: 'treasure-map',
    id: 'temporada',
    after: b => {
      const faz = async f => {
        if (VIS.ocupado) return;
        VIS.ocupado = true;
        VIS.certo = '';
        VIS.msg = (await f()) || '';
        VIS.ocupado = false;
        if (aberta()) openTemporada();
      };
      const liga = (sel, f) => b.querySelectorAll(sel).forEach(x => (x.onclick = () => f(x)));
      liga('[data-aba]', x => {
        VIS.aba = x.dataset.aba;
        VIS.msg = VIS.certo = '';
        openTemporada();
      });
      liga('[data-fim]', x =>
        faz(async () => {
          const e = await acao('pegar', { i: +x.dataset.fim });
          if (!e) sfx('coins');
          return e;
        }),
      );
      /* gastar moeda e trocar missão pedem dois toques */
      liga('[data-troca]', x => {
        const k = 'troca' + x.dataset.troca;
        if (VIS.certo !== k) {
          VIS.certo = k;
          return openTemporada();
        }
        faz(() => acao('trocar', { i: +x.dataset.troca }));
      });
      liga('[data-compra]', x => {
        const id = x.dataset.compra;
        if (VIS.certo !== id) {
          VIS.certo = id;
          return openTemporada();
        }
        faz(async () => {
          const e = await acao('comprar', { k: id });
          if (!e) sfx('tadaa');
          return e;
        });
      });
      liga('[data-usa]', x =>
        faz(async () => {
          const q = TP_PREMIOS.find(v => v[0] === x.dataset.usa);
          return usa(q[0], q[1], q[2]);
        }),
      );
      ensureSprites(['m3:pet_papagaio', 'm3:pet_caranguejo', 'm3:pet_aguaviva', 'm3:pet_tubarao']);
      visiveis = [...b.querySelectorAll('canvas[data-pv]')];
      visiveis.forEach(c => {
        if (c.dataset.tipo === 'arma') armaCarta(c, CH.cls, 5, 'mare');
        else pintaPrevia(c, performance.now());
      });
      visiveis = visiveis.filter(c => c.dataset.tipo !== 'arma');
      if (!rodando) {
        rodando = true;
        anima();
      }
      const r = document.querySelector('#win .win');
      if (r) r.scrollTop = y;
    },
  });
}
TP.ouve.add(() => {
  if (aberta()) openTemporada();
});

/* ---------- botão no grupo Mundo, com bolinha quando há missão para finalizar ---------- */
{
  const F = [...document.querySelectorAll('#top .tf1')][2],
    b = document.createElement('button');
  b.className = 'tb frame';
  b.dataset.m = 'temporada';
  b.setAttribute('aria-label', 'Temporada');
  b.innerHTML = `<span data-i="treasure-map">${ic('treasure-map')}</span><span class="lb">Temporada</span><i class="dot" hidden></i>`;
  b.onclick = () => {
    if (!CH) return;
    VIS.msg = VIS.certo = '';
    atualiza();
    openTemporada();
  };
  if (F) F.querySelector('.tb').before(b);
  setInterval(() => {
    if (CH && SCREEN === 'game') {
      const s = estado();
      b.querySelector('.dot').hidden = !(s && ativa() && prontas(s).length);
    }
  }, 3000);
}

export { openTemporada };
