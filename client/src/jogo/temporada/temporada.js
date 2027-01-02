import '../mundo/reforma.js'; // ordem de carga
/* =====================================================================
   TEMPORADA MARÉ NEGRA (v128) — o lado do jogo.
   Conta nada sozinho quando há internet: manda avisos ao servidor e mostra o
   estado que ele devolve. Sem internet, usa as mesmas regras no próprio save.
   ===================================================================== */
import { DONO } from '../pets/visual-loja.js';
import { CH, saveAcct, salvaJa } from '../../servicos/conta.js';
import { api, cloudOn, cloudFlush } from '../../servicos/nuvem.js';
import { OL, olSend, olHello } from '../../rede/online.js';
import { now, P, MAP, MONS, RUN } from '../../core/estado.js';
import { RELOGIO } from '../../core/relogio.js';
import { killMon, $set_killMon } from '../combate/dano.js';
import { objSrc, $set_objSrc as $set_src } from '../../motor/desenho/objetos.js';
import { FURN } from '../casa/casa.js';
import { COSM } from '../heroi/cosmeticos.js';
import { ganhaTitulo } from '../dungeon/torre.js';
import { TIT_EXTRA } from '../../dados/eventos.js';
import { DG_NV } from '../../dados/dungeons/niveis.js';
import { ehNoite } from '../mundo/vida-na-cidade.js';
import { partyOn } from '../heroi/grupo.js';
import { log, banner } from '../../interface/base.js';
import { sfx } from '../../motor/audio.js';
import {
  TP_PREMIOS,
  tpAtiva,
  tpCompra,
  tpConta,
  tpEstado,
  tpFimEncontro,
  tpFinaliza,
  tpMissoes,
  tpPodeComecar,
  tpTroca,
} from '../../compartilhado/temporada-regras.js';
import { TPEV } from './avisos.js';
import { teima } from '../../core/util.js';

/* ---------- prêmios que são móveis ou títulos ---------- */
/* [x, y, largura, altura] de cada desenho em assets/temporada/moveis.webp (tools/arte/pintura/mare_moveis.py) */
const PECAS = {};
const atlas = teima(new Image());
function peca(n) {
  if (!atlas.src) atlas.src = 'assets/temporada/moveis.webp?v=133';
  const r = PECAS[n];
  if (!r) return null;
  return { im: atlas.complete && atlas.naturalWidth ? atlas : vazio, r };
}
const vazio = document.createElement('canvas');
vazio.width = vazio.height = 1;
const CONFORTO = {
  mv_leme: 9,
  mv_canhao: 9,
  mv_bau: 10,
  en_lanterna: 4,
  en_bandeira: 4,
  en_ancora: 4,
  en_garrafa: 5,
  en_barril: 4,
  en_sino: 5,
  en_moedas: 6,
  mv_mapa: 10,
  en_caveira: 5,
  mv_sereia: 11,
  en_tentaculo: 8,
};
function registraPecas(L) {
  Object.assign(PECAS, L);
  for (const [id, tipo, nome] of TP_PREMIOS)
    if (tipo === 'movel' && PECAS[id])
      FURN[id] = {
        n: nome,
        spr: 'q:tp_' + id,
        b: PECAS[id][2] > 56 ? [-1, 0, 1] : [0],
        c: CONFORTO[id],
        p: 0,
        wall: id === 'en_bandeira' ? 1 : 0,
        temp: 1,
      };
}
{
  const s0 = objSrc;
  $set_src(function (s) {
    if (s.startsWith('q:tp_')) return peca(s.slice(5));
    return s0(s);
  });
}
for (const [, tipo, nome] of TP_PREMIOS)
  if (tipo === 'titulo') TIT_EXTRA.push({ n: nome, c: '#6dffc0', g: 'Temporada Maré Negra', d: 'Prêmio da temporada' });

registraPecas({
  mv_leme: [0, 0, 64, 72],
  mv_canhao: [64, 0, 84, 52],
  mv_bau: [148, 0, 66, 52],
  en_lanterna: [214, 0, 44, 56],
  en_bandeira: [258, 0, 56, 86],
  en_ancora: [314, 0, 60, 62],
  en_garrafa: [374, 0, 76, 40],
  jaula: [450, 0, 56, 74],
  xis: [506, 0, 68, 44],
  carroca: [574, 0, 96, 68],
  posto: [670, 0, 56, 66],
  en_barril: [726, 0, 48, 52],
  en_sino: [774, 0, 52, 62],
  en_moedas: [826, 0, 62, 46],
  mv_mapa: [888, 0, 80, 58],
  en_caveira: [968, 0, 40, 56],
  mv_sereia: [1008, 0, 60, 80],
  en_tentaculo: [1068, 0, 58, 84],
});

/* ---------- estado ---------- */
const TP = { s: null, cid: '', ouve: new Set(), fila: [], lido: 0 };
const online = () => cloudOn() && !!CH;
const agora = () => (online() ? RELOGIO.agora() : Date.now());
const ativa = () => tpAtiva(agora());
function estado() {
  if (!CH) return null;
  if (online()) return TP.cid === CH.id && TP.s ? tpEstado(TP.s, agora()) : null;
  return (CH.tp = tpEstado(CH.tp, agora()));
}
const muda = () => TP.ouve.forEach(f => f());

/* o que o personagem comprou aparece nele (guarda-roupa, asas, casa, pet, títulos) */
function entrega(s) {
  if (!CH || !s) return;
  let mudou = false;
  const tem = id => s.own.includes(id),
    poe = (L, v) => {
      if (!L.includes(v)) {
        L.push(v);
        mudou = true;
      }
    };
  const M = (CH.cosm = CH.cosm || { owned: [], on: {} });
  for (const [id] of TP_PREMIOS) if (tem(id) && COSM.some(c => c.id === id)) poe(M.owned, id);
  const w = (CH.ward = CH.ward || {});
  w.o = w.o || [];
  w.a = w.a || [];
  if (tem('traje_mare')) poe(w.o, 'mare_' + CH.cls.slice(0, 3));
  if (tem('arma_mare')) poe(w.a, 'mare');
  for (const [id, tipo, nome] of TP_PREMIOS) {
    if (!tem(id)) continue;
    if (tipo === 'titulo') ganhaTitulo(nome, 'temporada');
    if (tipo === 'movel' && CH.house) {
      const H = CH.house;
      H.stock = H.stock || {};
      if (!(H.stock[id] > 0) && !(H.furn || []).some(f => f.id === id && !f.st)) {
        H.stock[id] = 1;
        mudou = true;
      }
    }
  }
  if (mudou) saveAcct();
}

function recebe(s) {
  const antes = TP.s && TP.cid === CH.id ? prontas(TP.s) : null,
    tinha = TP.s && TP.cid === CH.id ? TP.s.own : null;
  if (tinha)
    for (const [id, , nome] of TP_PREMIOS)
      if ((s.own || []).includes(id) && !tinha.includes(id)) log(`Prêmio da temporada: ${nome}.`, 'y');
  DONO.tp = s.own || [];
  TP.s = s;
  TP.cid = CH.id;
  entrega(s);
  avisaProntas(antes);
  muda();
}
/* índices das missões completas e ainda não finalizadas */
function prontas(s) {
  if (!s || !s.d) return [];
  const L = tpMissoes(s),
    out = [];
  if (!s.d.ok && s.d.p >= L.d.n) out.push('d' + s.d.n);
  L.w.forEach((m, i) => !s.w.ok[i] && s.w.p[i] >= m.n && out.push('w' + s.w.n + i));
  return out;
}
function avisaProntas(antes) {
  if (!antes) return;
  if (prontas(estado()).some(k => !antes.includes(k))) {
    banner('Missão da temporada completa', 'Abra a Temporada e aperte em Finalizar');
    log('Missão da temporada completa. Abra a Temporada e aperte em Finalizar para ganhar a moeda.', 'y');
    sfx('tadaa', 0.7);
  }
}

async function pede(corpo) {
  const dono = CH,
    r = await api('temporada', { method: 'POST', body: { id: CH.id, ...corpo } });
  if (r && r.s && CH === dono) recebe(r.s);
  return r;
}
/* ações da janela: devolvem o texto do erro ou '' */
async function acao(act, x) {
  if (!CH) return 'Sem personagem.';
  if (online()) {
    try {
      if (act === 'comprar') await cloudFlush();
      await pede({ act, ...x });
      if (act === 'comprar') salvaJa();
      return '';
    } catch (e) {
      return e.message || 'Não deu para falar com o servidor.';
    }
  }
  const s = estado();
  let r = 0;
  if (act === 'pegar') r = tpFinaliza(s, x.i);
  else if (act === 'trocar') r = tpTroca(s, x.i);
  else if (act === 'comprar') r = tpCompra(s, x.k);
  if (typeof r === 'string') return r;
  entrega(s);
  salvaJa();
  muda();
  return '';
}
function atualiza() {
  if (!CH || !online()) return;
  TP.lido = now;
  pede({ act: 'ver' }).catch(() => {});
}

/* ---------- avisos ---------- */
const MARCA = { morreu: 0, pocao: 0 }; // desde o último chefe ou desde que entrou na dungeon
function aviso(k, x = {}) {
  if (k === 'pocao_usada') {
    MARCA.pocao = 1;
    return;
  }
  if (!CH || !ativa()) return;
  filaDono();
  const e = {
    k,
    c: x.c || (MAP && MAP.id) || '',
    tag: x.tag || '',
    enc: x.enc || '',
    dupla: partyOn() || (OL.party || []).length > 1,
    limpo: !MARCA.morreu,
    seco: !MARCA.pocao,
    noite: ehNoite(),
    fundo: !!x.fundo,
  };
  if (k === 'chefe') MARCA.morreu = MARCA.pocao = 0;
  if (online()) {
    /* encontro vai na frente e na hora: o servidor confere onde o herói está quando recebe */
    if (e.enc) TP.fila.unshift(e);
    else if (TP.fila.length < 200) TP.fila.push(e);
    if (e.enc) manda();
    return;
  }
  const s = estado(),
    antes = prontas(s);
  if (e.enc) {
    const E = x.E;
    if (!E || tpPodeComecar(s, E)) return;
    tpFimEncontro(s, E);
  }
  if (tpConta(s, e) || e.enc) {
    avisaProntas(antes);
    saveAcct();
    muda();
  }
}
TPEV.fn = aviso;
/* manda em pacotes: se a conexão cair, a fila espera */
let mandou = 0;
/* o que ficou esperando a conexão é de quem fez: trocar de personagem passava as missões para o outro */
function filaDono() {
  if (TP.dono === CH.id) return;
  TP.dono = CH.id;
  TP.fila = [];
}
function manda() {
  if (CH) filaDono();
  if (!CH || !TP.fila.length || !OL.ws || OL.ws.readyState !== 1 || now - mandou < 2300) return;
  mandou = now;
  const L = TP.fila.splice(0, 40);
  if (!olSend({ t: 'tp', L })) TP.fila.unshift(...L);
}
setInterval(manda, 500);
TPEV.msg = m => {
  if (!CH) return;
  if (m.t === 'tp' && m.s) recebe(m.s);
  else if (m.t === 'tpno') log(m.erro, 'w');
};

/* monstros: os de dungeon, os elites, as emboscadas e o Vampiro Errante */
{
  const k0 = killMon;
  $set_killMon(function (m) {
    const antes = m && m.hp;
    const r = k0(m);
    if (CH && m && !m.dummy && !m.totem && !m.wb && !m._tp && !(antes > 0)) {
      m._tp = 1;
      if (RUN) {
        aviso('mob', { fundo: m.lvl >= DG_NV.gelo[0], tag: RUN.d.id });
        if (m.elite) aviso('elite', { tag: RUN.d.id });
      }
      if (m.emb && !MONS.some(q => q.emb && q !== m && q.hp > 0)) aviso('emboscada', { tag: MAP.id });
      if (m.M && m.M.n === 'Vampiro Errante' && ehNoite()) aviso('vampiro', { tag: MAP.id });
    }
    return r;
  });
}
/* morte e entrada numa dungeon: recomeça a conta do "sem morrer / sem poção" */
let runAntes = null;
setInterval(() => {
  if (!CH || !P) return;
  if (RUN !== runAntes) {
    if (!runAntes || !RUN || RUN.d !== runAntes.d) MARCA.morreu = MARCA.pocao = 0;
    runAntes = RUN;
  }
  if (P.dead) MARCA.morreu = 1;
}, 250);

/* carrega o estado ao entrar e de tempos em tempos (virada do dia) */
setInterval(() => {
  if (!CH || !P) return;
  if (online()) {
    if (TP.cid !== CH.id || now - TP.lido > 5 * 60e3) {
      if (now - TP.lido > 8000) atualiza();
    } else entrega(TP.s); // casa criada depois da compra também recebe os móveis
  } else if (ativa()) estado();
}, 4000);

export { TP, estado, acao, ativa, agora, atualiza, aviso, registraPecas, peca, prontas };
