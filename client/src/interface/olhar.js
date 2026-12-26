/* Olhar (Shift + clique): diz o que é aquilo, sem andar nem atacar. */
import { T, fmt } from '../core/util.js';
import { P, MAP, NPCE, CITIZ, zoom, camX, camY } from '../core/estado.js';
import { CH } from '../servicos/conta.js';
import { CLASSES } from '../dados/classes/base.js';
import { FLOORS } from '../dados/pisos.js';
import { cv } from '../motor/desenho/quadro.js';
import { objBox } from '../motor/desenho/objetos.js';
import { monAt } from '../jogo/combate/macro.js';
import { pos } from '../jogo/mundo/mapas.js';
import { uiPlaying } from './base.js';
import { OL } from '../rede/online.js';

/* começo do nome do desenho → [nome, descrição]. Vale a primeira que servir */
const COISAS = [
  [/castelo_|castelo$/, 'Castelo', 'A casa do rei. Os guardas anotam quem entra.'],
  [/areia$/, 'Castelo de areia', 'Dura até a próxima maré.'],
  [/^house|cabana|sobrado|x:casa_|iglu|iurta/, 'Casa', 'Tem gente morando. Se a porta deixar, dá para entrar.'],
  [/casinha_cachorro/, 'Casinha', 'O dono saiu para latir.'],
  [/^temple|templo|capela/, 'Templo', 'Dentro faz silêncio até no dia de festa.'],
  [/ferraria/, 'Ferraria', 'Dá para sentir o calor daqui.'],
  [/moinho|roda_agua/, 'Moinho', 'Gira desde antes de a cidade ter nome.'],
  [/farol/, 'Farol', 'Trouxe muito barco de volta.'],
  [/observatorio|telescopio/, 'Observatório', 'De noite sempre tem alguém contando estrelas.'],
  [/celeiro|estabulo|galinheiro|silo|estufa/, 'Coisa de fazenda', 'Cheira a feno.'],
  [/torre_vigia|guarita|torre_mur/, 'Torre de vigia', 'Lá de cima se vê quem vem pela estrada.'],
  [/torre/, 'Torre', 'Alta, antiga e com degraus demais.'],
  [/muralha|muro|palicada|portao/, 'Muralha', 'Já segurou coisa pior que você.'],
  [/coreto|en_palco/, 'Coreto', 'Aqui o bardo se apresenta quando deixam.'],
  [/escada/, 'Escada', 'Vai para baixo. O ar que sobe é gelado.'],
  [/portal/, 'Portal', 'Um zumbido baixo e um arrepio na nuca.'],
  [/pedra_viagem/, 'Pedra de viagem', 'Toque nela e escolha a cidade.'],
  [
    /pedra_runica|obelisco|dolmen|circulo_arcano|coluna_arcana/,
    'Pedra rúnica',
    'As letras mudam de lugar quando ninguém olha.',
  ],
  [/^xtree/, 'Árvore enfeitada', 'Alguém caprichou nos enfeites.'],
  [/apple|laranjeira|limoeiro/, 'Árvore frutífera', 'As melhores frutas estão no alto, claro.'],
  [/^cherry/, 'Cerejeira', 'Solta pétalas o ano inteiro.'],
  [/arvore_morta/, 'Árvore seca', 'Os corvos gostam dela.'],
  [/^(pine|oak|maple|tall|big)|x:ar_/, 'Árvore', 'Mais velha que a cidade.'],
  [/tronco|toco|lenha/, 'Madeira cortada', 'O machado passou por aqui.'],
  [/bcry|gcry|pcry|rcry|cristal/, 'Cristal', 'Quente de um lado, frio do outro.'],
  [/boulder|rcluster|estalagmite|mr_/, 'Pedra', 'Não parece disposta a sair do lugar.'],
  [/^bush|cerca_viva|topiaria|samambaia|bonsai|bambuzal/, 'Arbusto', 'Alguma coisa pequena se mexeu ali dentro.'],
  [/carnivora/, 'Planta carnívora', 'Melhor não encostar o dedo.'],
  [
    /flower|flores|roseira|tulipa|lavanda|girass|canteiro|planted|potted|vaso|petala|jardineira/,
    'Flores',
    'Cuidadas por alguém com paciência.',
  ],
  [/horta|milho|trigo|abobora|parreira/, 'Plantação', 'Ainda não está no ponto.'],
  [/mush|cogumelo/, 'Cogumelo', 'Os que brilham não são para comer.'],
  [/tgrass|mixed|folhas/, 'Mato', 'Só mato. Desta vez.'],
  [/estatua|x:es_|gargula|lionL|lionR|goddess|busto/, 'Estátua', 'O olhar dela acompanha quem passa.'],
  [/fonte|fountain/, 'Fonte', 'No fundo há moedas de muitos desejos.'],
  [/well|poco/, 'Poço', 'A pedra que você joga demora para fazer barulho.'],
  [/lapide|tumulo|sarcofago/, 'Túmulo', 'O nome já se apagou.'],
  [/esqueleto|ossada|ossos|bones|gaiola/, 'Ossos', 'Não teve sorte.'],
  [/fogueira|braseiro|brazier|tocha|vela|candelabro|lareira/, 'Fogo', 'Aquece as mãos.'],
  [/lamp|lanterna|poste|lz_|varal_luzes/, 'Luminária', 'Acende sozinha quando escurece.'],
  [/banco|bench|cadeira/, 'Assento', 'Clique nele para sentar.'],
  [/mesa|jogo_xadrez/, 'Mesa', 'Tem marca de caneca em toda parte.'],
  [/trono/, 'Trono', 'Menos confortável do que parece.'],
  [/altar/, 'Altar', 'Frio ao toque, mesmo perto do fogo.'],
  [/^stall|banca|tapete_venda|barraca|tenda|^tent/, 'Barraca', 'Cada um jura que o preço dele é o melhor.'],
  [/bigorna|anvil/, 'Bigorna', 'Cheia de marcas de martelo.'],
  [/caldeir|cauldron|forno|stove/, 'Fogão', 'O cheiro está bom.'],
  [/bau|chest|tesouro|moedas/, 'Tesouro', 'Bonito de ver. Tem dono.'],
  [/barr|barrel|tonel|caixa|crates|sacos/, 'Mercadoria', 'Está bem fechada.'],
  [/suporte_armas|armadura|sword|alvo|canhao/, 'Equipamento de guerra', 'Bem cuidado, para o caso de precisar.'],
  [/bandeir|banner|estandarte|varal/, 'Bandeira', 'As cores do reino.'],
  [/placa|quadro_avisos|correio/, 'Aviso', 'Letra miúda e muita promessa.'],
  [/livro/, 'Livros', 'Um deles está de cabeça para baixo.'],
  [/ponte/, 'Ponte', 'Range, mas aguenta.'],
  [/rowboat|barco|veleiro|ancora|rede|peixe|boia/, 'Coisa de pescador', 'Cheira a sal.'],
  [/carro|carts|carruagem/, 'Carroça', 'Falta o cavalo.'],
  [/fence|cerca|porteira/, 'Cerca', 'Boa cerca, bom vizinho.'],
  [/boneco_neve/, 'Boneco de neve', 'O nariz já foi trocado três vezes.'],
  [/espantalho/, 'Espantalho', 'Os corvos perderam o medo.'],
  [/ovos|ninho|teia/, 'Ninho', 'A mãe não deve estar longe.'],
];
/* pisos pelo nome que já têm no jogo; aqui só a frase */
const PISO = [
  [/água|mar|rio/i, 'Dá para pescar, se tiver paciência.'],
  [/neve/i, 'As pegadas somem em poucos minutos.'],
  [/gelo/i, 'Escorrega.'],
  [/areia/i, 'Entra na bota e não sai mais.'],
  [/grama|flor|mata/i, 'Macia de pisar.'],
  [/lava/i, 'Não pise.'],
  [/madeira/i, 'Range um pouco.'],
];
let balao = null,
  some = 0;
function mostra(cx, cy, nome, frase) {
  if (!balao) {
    balao = document.createElement('div');
    balao.className = 'frame';
    balao.setAttribute('role', 'status');
    balao.style.cssText =
      'position:fixed;z-index:60;max-width:240px;padding:8px 11px;font-size:13px;line-height:1.35;pointer-events:none';
    document.body.append(balao);
  }
  balao.textContent = '';
  const b = document.createElement('b'),
    s = document.createElement('div');
  b.textContent = nome;
  s.textContent = frase || '';
  s.style.opacity = '.85';
  balao.append(b, s);
  balao.hidden = false;
  const r = balao.getBoundingClientRect();
  balao.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, cx - r.width / 2)) + 'px';
  balao.style.top = Math.max(8, cy - r.height - 18) + 'px';
  clearTimeout(some);
  some = setTimeout(() => (balao.hidden = true), 4200);
}
function oQue(wx, wy) {
  const tx = Math.floor(wx / T),
    ty = Math.floor(wy / T),
    m = monAt(wx, wy, 8);
  if (m) {
    if (m.dummy) return [m.M.n, 'Boneco de treino. Apanha o dia inteiro e nunca reclamou.'];
    const d = m.lvl - CH.lvl;
    return [
      m.M.n,
      `Nível ${fmt(m.lvl)}. Vida ${fmt(Math.max(1, m.hp))} de ${fmt(m.mhp)}. ${m.boss ? 'É um chefe.' : d > CH.lvl * 0.15 + 3 ? 'Bem mais forte que você.' : d < -(CH.lvl * 0.15 + 3) ? 'Mais fraco que você.' : 'Do seu tamanho.'}`,
    ];
  }
  for (const e of [P, ...OL.rp.values()]) {
    const [x, y] = pos(e),
      dy = y + T - wy;
    if (Math.abs(wx - x - 16) < 15 && dy > -4 && dy < 58) {
      const c = (CLASSES[e === P ? CH.cls : e.cls] || {}).nome || 'Aventureiro';
      return e === P
        ? ['Você', `${c}, nível ${fmt(CH.lvl)}. Está com uma cara ótima.`]
        : [e.name, `${c}, nível ${fmt(e.lvl || 1)}.`];
    }
  }
  const em = n => n.x === tx && (n.y === ty || n.y === ty + 1),
    n = NPCE.find(q => !q.dentro && em(q));
  if (n) return [n.n || n.name, n.role || 'Morador da cidade.'];
  const c = CITIZ.find(em);
  if (c)
    return c.bicho
      ? [c.bicho.nome, 'Aceita carinho.']
      : c.animal
        ? ['Animal da fazenda', 'Está bem alimentado.']
        : ['Morador', 'Passeando sem pressa.'];
  const nd = (MAP.nodes || []).find(em);
  if (nd && nd.lbl) return [nd.lbl, nd.tx || 'Clique sem o Shift para usar.'];
  let o = null,
    pe = -1;
  for (const q of MAP.objs) {
    const b = q._b || (q._b = objBox(q));
    if (
      Math.abs(wx - b.cx) < (b.lw || b.w) / 2 &&
      wy < b.foot + 4 &&
      wy > b.foot - (b.lh || b.h) &&
      b.foot > pe &&
      !/x:ch_/.test(q.s)
    ) {
      o = q;
      pe = b.foot;
    }
  }
  if (o) {
    const q = COISAS.find(k => k[0].test(o.s));
    return q ? [q[1], q[2]] : ['Enfeite', 'Alguém achou que ficava bem aqui.'];
  }
  if (MAP.kind === 'city' && MAP.fl) {
    const f = Object.values(FLOORS).find(q => q.i + 1 === MAP.fl[ty * MAP.W + tx]),
      nome = f && f.n;
    if (nome) return [nome, (PISO.find(k => k[0].test(nome)) || [0, 'Chão firme.'])[1]];
  }
  return MAP.blk[ty * MAP.W + tx] ? ['Parede', 'Pedra fria.'] : ['Chão', 'Nada de mais por aqui.'];
}
cv.addEventListener(
  'pointerdown',
  e => {
    if (!e.shiftKey || !P || !MAP || !uiPlaying()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const r = cv.getBoundingClientRect(),
      [n, d] = oQue(camX + (e.clientX - r.left) / zoom, camY + (e.clientY - r.top) / zoom);
    mostra(e.clientX, e.clientY, n, d);
  },
  true,
);
export { oQue };
