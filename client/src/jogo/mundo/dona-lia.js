import '../../interface/hud/arranjo.js'; // ordem de carga
import { ela } from '../../motor/personagem/aparencia.js';
import { today, esc, fmt, pl, pls } from '../../core/util.js';
import { RELOGIO, sorteio } from '../../core/relogio.js';
import { calcStats, wheelPoints } from '../../regras/atributos.js';
import { itemScore } from '../../regras/itens.js';
import { saveAcct, CH } from '../../servicos/conta.js';
import { CLASSES } from '../../dados/classes/base.js';
import { DUNGEONS } from '../../dados/dungeons/dungeons.js';
import { sfx } from '../../motor/audio.js';
import { getCity } from './cidades.js';
import { log, ic, openWin } from '../../interface/base.js';
import { openQuickSell, openBag } from '../../interface/janelas/mochila.js';
import { openWheel } from '../../interface/janelas/roda.js';
import { openMissions } from '../../interface/janelas/missoes.js';
import { openPets } from '../../interface/janelas/pets.js';
import { openDungeons } from '../../interface/janelas/dungeons.js';
import { openTravel } from '../../interface/janelas/viagem.js';
import { OL } from '../../rede/online.js';
import { evText, SOC } from '../../rede/social.js';
import { INVS, invCidade } from '../../compartilhado/invasao-motor.js';
import { IV, ivC } from '../eventos/invasao.js';
import { ehNoite } from './vida-na-cidade.js';
import { irNpc } from '../../interface/janelas/janelas.js';
/* =====================================================================
   DONA LIA, a "Dona Fifi" (v48) — sabe da vida de todo mundo.
   A fofoca dela é dica de verdade: olha o seu herói, a cidade, a hora e
   os eventos do servidor e conta o que vale a pena fazer agora.
   Uma vez por dia ela serve um cafezinho com bônus de experiência.
   ===================================================================== */
const FALA_LIA = [
  'Eu não sou fofoqueira. Sou bem informada.',
  'Não conte para ninguém, mas conte direito.',
  'Sabe quem passou aqui ontem? Sente que é longa.',
  'Eu não queria falar… mas já que você insistiu…',
  'Minha janela dá para a praça, para a taverna e para a vida dos outros.',
  'O Tomé jura que pescou um peixe de doze metros. Eu medi: era uma bota.',
  'O Brasa ronca. Ouvi daqui. Com a janela fechada.',
];
const liaDia = () => CH.lia || (CH.lia = { d: '', v: '', i: 0 });
const liaNova = () => liaDia().v !== today();
/* o que ela reparou em você (só entra o que é verdade agora) */
function liaDicas() {
  const L = [],
    ad = (ico, t, b, f) => L.push({ ico, t, b, f }),
    W = Object.values(CH.wheel || {}).reduce((a, b) => a + (+b || 0), 0),
    liv = wheelPoints(CH.lvl) - W,
    me = CH.inv.filter(i => (CH.eq[i.slot] ? itemScore(i) > itemScore(CH.eq[i.slot]) : true)).length;
  if (liv > 0)
    ad(
      'star-swirl',
      `Você está andando por aí com <b>${pl(fmt(liv), 'ponto', 'pontos')}</b> parados na Roda! Eu, no seu lugar, não dormia.`,
      'Abrir a Roda',
      () => openWheel(),
    );
  if (me)
    ad(
      'backpack',
      `${ela() ? 'Menina' : 'Menino'}, tem <b>${me} ${me > 1 ? 'peças melhores' : 'peça melhor'}</b> na sua mochila do que o que você está vestindo. A cidade inteira já reparou.`,
      'Abrir a Mochila',
      () => openBag(),
    );
  if (CH.login && !CH.login.claimed)
    ad(
      'present',
      'O seu prêmio de hoje está largado em Missões. Se eu tivesse pernas mais rápidas, pegava eu.',
      'Ver Missões',
      () => openMissions(),
    );
  if (typeof IV !== 'undefined' && IV.on)
    ad(
      'troll',
      `${ivC().nome} está sendo <b>invadida agora</b>! E você aqui tomando café comigo?`,
      'Abrir Viagem',
      () => openTravel(),
    );
  else if (typeof IV !== 'undefined' && IV.prox > RELOGIO.agora()) {
    const m = Math.round((IV.prox - RELOGIO.agora()) / 60000);
    ad(
      'troll',
      `Ouvi dizer que os monstros atacam <b>${INVS[invCidade(IV.prox)].nome}</b> em ${m >= 60 ? `${Math.floor(m / 60)} h e ${m % 60} min` : m + ' min'}. Quem defende ganha ouro, fichas e poções.`,
    );
  }
  if (SOC.boss)
    ad(
      'skull-crossed-bones',
      `Tem um bicho enorme solto em <b>${esc((getCity(SOC.boss.city) || {}).nome || 'uma das cidades')}</b>: ${esc(SOC.boss.name)}. Os três que mais baterem levam um item raro para o nível deles!`,
    );
  if (SOC.ev && SOC.ev.until > RELOGIO.agora())
    ad('falling-star', `Hoje tem bônus para todo mundo: <b>${evText()}</b>. Aproveite, que isso não dura.`);
  const D0 = DUNGEONS.filter(d => !d.evento && !d.mina && d.nivel <= CH.lvl).sort((a, b) => b.nivel - a.nivel)[0];
  if (D0)
    ad(
      'dungeon-gate',
      `Para o seu nível, o pessoal forte anda indo em <b>${esc(D0.nome)}</b>. A Valéria finge que não, mas ela anota tudo.`,
      'Ver Dungeons',
      () => openDungeons(),
    );
  if (!CH.pets.active)
    ad(
      'paw',
      'Um herói sem bichinho? Coitado. A <b>Kaia</b> arruma um para você, e pet dá bônus até dormindo.',
      'Ir até a Kaia',
      () => irNpc(['kaia']),
    );
  else {
    const o = CH.pets.owned[CH.pets.active],
      q = ['arma', 'armadura', 'amuleto'].filter(s => !(o.eq && o.eq[s])).length;
    if (q)
      ad(
        'paw',
        `Seu pet está quase pelado: falta${q > 1 ? 'm' : ''} <b>${q} ${q > 1 ? 'peças' : 'peça'}</b>. Chefe de dungeon derruba, e o Baú do pet também dá.`,
        'Ver Pets',
        () => openPets(),
      );
  }
  if (CH.ph < 5)
    ad(
      'health-potion',
      `Você tem <b>${CH.ph}</b> ${pls(CH.ph, 'poção', 'poções')} de vida. Isso não é coragem, é teimosia.`,
      'Ir até o Tobias',
      () => irNpc(['tobias']),
    );
  if (CH.inv.length > 85)
    ad(
      'backpack',
      `Essa mochila está com <b>${CH.inv.length} de 100</b>. Vai rasgar. Use a Venda rápida.`,
      'Venda rápida',
      () => openQuickSell(),
    );
  const g3 = Object.values(CH.gems || {}).some(v => v >= 3);
  if (g3)
    ad(
      'cut-diamond',
      'Você tem três gemas iguais e não fundiu? A <b>Safira</b> faz uma melhor com elas.',
      'Ir até a Safira',
      () => irNpc(['safira']),
    );
  if (ehNoite())
    ad(
      'moon',
      'Já anoiteceu. Os lojistas estão <b>todos na taverna</b>, e atendem lá dentro. De noite também saem peixes que de dia não aparecem.',
    );
  if (CH.lvl >= 100 && CH.set.autoAtk === false)
    ad('broadsword', 'O seu ataque básico está <b>desligado</b>. Achei que você fosse gostar de saber.');
  return L;
}
const LIA_SEG = [
  'O modo <b>Idle</b> rende até 12 horas com o jogo fechado. Tem gente ficando rica dormindo.',
  'Vestir peças do mesmo <b>conjunto</b> dá bônus com 2, 4 e 6. O Gorim sabe disso e não conta para ninguém.',
  'A <b>última habilidade</b> só vem para quem vence o Guardião das Ruínas. O Malakar esconde isso até o fim.',
  'Faça <b>carinho nos bichos</b> da rua. Às vezes eles trazem ouro, ficha e até gema. O Mingau já me trouxe um botão.',
  'O <b>Salmão da Aurora</b> só aparece aqui em Valdória. O Sven disse, bêbado, mas disse.',
  'As <b>pedras de viagem</b> levam você de um bairro a outro num piscar. Economiza bota.',
  'Cada <b>rei</b> dá uma missão por dia no castelo. O de Porto Coral paga bem e canta mal.',
  'O seu pet muda de forma nos níveis <b>25, 50 e 100</b>. A Frida cobra só a admiração.',
  'O <b>Macro</b> luta por você na ordem que você escolher. Eu usaria para lavar louça.',
  'Na <b>raide</b>, quem vai sozinho volta sozinho. E de maca. Junte cinco amigos.',
  'No duelo dá para escolher <b>poder real</b> ou <b>balanceado</b>. Veja qual está marcado antes de aceitar, viu?',
  'O cassino fica <b>dentro da taverna</b>. Meu falecido dizia que era aula de matemática.',
  'Três peças de pet iguais viram uma melhor na <b>fusão</b>. Vi com estes olhos.',
  'Travou sem querer vender um item? Use o <b>cadeado</b> na mochila. O Edrin aprendeu do pior jeito.',
];
/* quem está na cidade agora */
function liaGente() {
  const R = typeof OL !== 'undefined' && OL.on ? [...OL.rp.values()].filter(e => e.name) : [];
  if (!R.length) return ['Hoje a praça está parada. Nem para brigar aparece alguém. Chame um amigo!'];
  const F = [
    e => `Está vendo ${e}? Fingiu que não me viu. Eu vi.`,
    e => `${e} passou três vezes na frente da forja. Ou está sem ouro, ou está apaixonado pelo Brasa.`,
    e => `Gostei da roupa de ${e}. Mas não conte, que fica convencido.`,
    e => `${e} anda falando que ninguém ganha dele no duelo. Eu só estou repassando.`,
  ];
  return R.slice(0, 5).map((e, i) => {
    const k = `<b>${esc(e.name)}</b> (${esc((CLASSES[e.cls] || {}).nome || 'herói')}, nível ${fmt(e.lvl || 1)})`;
    return F[Math.floor(sorteio('lg', e.name, today()) * F.length)](k);
  });
}
let liaTab = 'dica';
function openLia(n, tab) {
  if (tab) liaTab = tab;
  const S = liaDia(),
    novo = S.v !== today();
  S.v = today();
  const D = liaDicas(),
    cafe = S.d !== today(),
    seg = Math.floor(RELOGIO.agora() / 864e5) + (S.i || 0);
  const ab = novo
    ? `Ai, que bom que você veio, ${esc(CH.name)}! Eu estava me segurando desde cedo.`
    : FALA_LIA[Math.floor(Math.random() * FALA_LIA.length)];
  const corpo =
    liaTab === 'dica'
      ? D.slice(0, 6)
          .map(
            (q, i) =>
              `<div class="nrec"><div class="nri">${ic(q.ico)}</div><div class="nrt">${q.t}</div>${q.b ? `<div class="nrb"><button class="sbtn" data-ld="${i}">${q.b}</button></div>` : ''}</div>`,
          )
          .join('') || '<p>Olhe, você está com a vida em ordem. Que falta de assunto! Volte mais tarde.</p>'
      : liaTab === 'seg'
        ? `<div class="liaS"><p>“${LIA_SEG[seg % LIA_SEG.length]}”</p></div><div class="acts"><button class="gbtn" id="liM">Conta outra!</button></div>`
        : liaGente()
            .map(t => `<div class="nrec"><div class="nrt">${t}</div></div>`)
            .join('');
  openWin(
    'Dona Lia · a Dona Fifi',
    `<p class="say">“${ab}”</p><div class="ndica">${ic('cooking-pot')}<span><b>Cafezinho da Lia</b><small>${cafe ? '+10% de experiência por 20 minutos. Um por dia, senão você não dorme.' : 'Você já tomou o de hoje. Amanhã tem mais, com biscoito.'}</small></span><button class="gbtn" id="liC" ${cafe ? '' : 'disabled'}>Aceitar</button></div>
    <div class="nseg">${[
      ['dica', 'O que eu faço agora?'],
      ['seg', 'Conta um segredo'],
      ['gente', 'Quem está na cidade?'],
    ]
      .map(([k, t]) => `<button data-lt="${k}" aria-pressed="${liaTab === k}">${t}</button>`)
      .join('')}</div>${corpo}`,
    {
      ico: 'shouting',
      cls: 'medio',
      id: 'lia',
      after: b => {
        b.querySelectorAll('[data-lt]').forEach(x => (x.onclick = () => openLia(n, x.dataset.lt)));
        b.querySelectorAll('[data-ld]').forEach(x => (x.onclick = () => D[+x.dataset.ld].f()));
        const m = b.querySelector('#liM');
        if (m)
          m.onclick = () => {
            S.i = (S.i || 0) + 1;
            openLia(n);
          };
        b.querySelector('#liC').onclick = () => {
          if (S.d === today()) return;
          S.d = today();
          CH.buffs = CH.buffs.filter(q => q.n !== 'Cafezinho da Lia');
          CH.buffs.push({ n: 'Cafezinho da Lia', b: { xp: 10 }, until: RELOGIO.agora() + 20 * 60000 });
          calcStats(CH);
          sfx('eat');
          log('Cafezinho da Lia: +10% de experiência por 20 minutos.', 'y');
          saveAcct();
          openLia(n);
        };
      },
    },
  );
  saveAcct();
}

export { openLia, liaNova, FALA_LIA, liaTab, liaGente };
export function $set_liaGente(v) {
  return (liaGente = v);
}
export function $set_openLia(v) {
  return (openLia = v);
}
