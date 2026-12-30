import './obras-valdoria.js'; // ordem de carga
import { T } from '../../core/util.js';
import { FLOORS } from '../../dados/pisos.js';
import { ESTRADAS } from '../../dados/estradas.js';
import { luzesObj, objBox, chaoObj, objSrc, objFoot } from '../../motor/desenho/objetos.js';
import { MINI, buildCityMini, FLOOR_LIST } from '../../motor/desenho/chao.js';
import { estLinha } from '../../motor/desenho/estradas.js';
import {
  $set_buildCityMap,
  buildCityMap,
  refreshAutoBlock,
  unzipObjs,
  cityOverrides,
  CITIES,
  $set_getCity,
  getCity,
} from './cidades.js';
import { FALAS } from '../../dados/falas.js';
/* =====================================================================
   LADO DE FORA DAS CIDADES (v102): 19 lugares novos em Valdória, Vila
   Aurora e Porto Coral, moradores novos e fim dos NPCs repetidos.
   As obras entram na hora de montar o mapa, por cima do que está salvo;
   só abrem espaço tirando mato, pinheiros e pedras do mapa antigo. O que
   foi posto pelo editor fica. Ao salvar no editor, `m102` vai no mapa.
   ===================================================================== */
const MATO102 =
  /^(oak|pine|tall|big|maple|apple|cherry|xtree|bush|flowering|tgrass|mixed|boulder|mboulder|rcluster|mush[GPR]|d:)|^x:(ch_folhas|ch_folhas_verdes|ch_flores_\w+|ch_petalas|ch_pedrinhas|ch_ossos|ch_poca|tronco_caido|cogumelo_gigante|cogumelo_luz|vagalumes|ossada_grande)$/;
/* quem fazia o mesmo serviço que outro da mesma cidade */
const SAIU102 = {
  nevalia: [
    'otavio',
    'rosa',
    'yuki',
    'merlo',
    'elsa',
    'salma',
    'ingrid',
    'amelia',
    'vesna',
    'orvalho',
    'helga',
    'ulf',
    'sven',
    'hela',
  ],
  aurora: ['otavio', 'zuri', 'merlo', 'petra', 'salma', 'orvalho', 'amelia'],
  porto: ['sol', 'faroleiro'],
};
const novo102 = (id, n, r, x, y, dir, cls, of, dia, noite, fala) => {
  FALAS[id] = { dia, noite, fala };
  return { id, n, r, x, y, dir, fn: 'fala', look: { cls, of } };
};
const NPC102 = {
  nevalia: [
    novo102(
      'morgana',
      'Morgana',
      'Bruxa do bosque',
      71,
      126,
      0,
      'necromante',
      'nec_peste',
      ['Não mexe no caldeirão! …Tá, mexe, mas para a esquerda.', 'Perdi um sapo. Ele atende por Reginaldo.'],
      ['A sopa ficou verde. Ainda não decidi se é bom.'],
      ['As abóboras acendem sozinhas. Eu parei de perguntar.', 'Vassoura eu tenho três. Uma é só para varrer.'],
    ),
    novo102(
      'celso',
      'Celso',
      'Astrônomo',
      63,
      91,
      0,
      'mago',
      'mag_astronomo',
      ['De dia eu durmo em pé. Boa noite.', 'Descobri uma estrela nova! Era um mosquito na lente.'],
      ['Agora sim! Olha aquela ali piscando para mim.'],
      [
        'O céu daqui é o mais limpo do reino. Suba no mosaico e olhe para cima.',
        'Dei o nome da minha mãe a uma estrela. Ela reclamou que era pequena.',
      ],
    ),
    novo102(
      'pipo',
      'Pipo',
      'Malabarista',
      183,
      93,
      0,
      'monge',
      'mon_andarilho',
      ['Três facas, dois braços e nenhuma dúvida!', 'Aplauso não enche barriga, mas ajuda.'],
      ['A feira de noite é outra coisa. Cuidado com a fogueira!'],
      ['Já malabarei quatro tochas. Por isso o cabelo é curto.'],
    ),
    novo102(
      'alba',
      'Alba',
      'Guardiã do dragão',
      169,
      126,
      3,
      'sacerdotisa',
      'sac_druida',
      ['Psiu! Ele acabou de pegar no sono.', 'Se ele roncar, segure o chapéu.'],
      ['À noite ele sonha. O chão treme um pouquinho.'],
      [
        'Ele dorme há trezentos anos. O despertador ninguém teve coragem de inventar.',
        'As moedas são dele. Ele conta todas, até dormindo.',
      ],
    ),
    novo102(
      'boris',
      'Bóris',
      'Dono da taverna do lago',
      175,
      167,
      0,
      'guerreiro',
      'gue_viking',
      ['Mesa na beira do lago é a mesma coisa, só que com vento.', 'O prato do dia é o de ontem. Estava ótimo ontem!'],
      ['Última rodada! Eu falo isso toda rodada.'],
      ['Construí este cais com as minhas mãos. Dá para notar.'],
    ),
    novo102(
      'nona',
      'Nona Berta',
      'Horta e galinheiro',
      21,
      125,
      0,
      'sacerdotisa',
      'sac_novica',
      ['A galinha fugiu, a cenoura não. Prefiro a cenoura.', 'Quem pisar no repolho vai comer repolho.'],
      ['Já recolhi os ovos. Faltou um. Alguém confesse.'],
      ['A estufa é quentinha até no inverno. Eu entro só para tirar um cochilo.'],
    ),
    novo102(
      'hana',
      'Hana',
      'Pintora',
      151,
      136,
      0,
      'invocador',
      'inv_danca',
      ['Pintei a mesma árvore cem vezes. Ela se mexe!', 'Não fique parado aí, você saiu no quadro.'],
      ['As flores ficam mais bonitas com a luz do poste.'],
      ['Cada pétala que cai é um pedido que alguém fez no jardim. Eu inventei isso, mas ficou bonito.'],
    ),
  ],
  aurora: [
    novo102(
      'florencio',
      'Florêncio',
      'Ator',
      197,
      194,
      0,
      'mago',
      'mag_real',
      ['Ser ou não ser… esqueci o resto.', 'Hoje tem peça! Hoje de novo a mesma.'],
      ['Noite de estreia! Pela décima vez.'],
      [
        'O palco é meu, a cortina é emprestada e o aplauso é seu.',
        'Interpreto o dragão, o rei e a princesa. A troca de roupa é o mais difícil.',
      ],
    ),
    novo102(
      'tico',
      'Tico',
      'Duende carpinteiro',
      212,
      46,
      0,
      'monge',
      'mon_andarilho',
      ['Você é grande! Cuidado com o telhado.', 'Medi a porta pela minha altura. O problema é seu.'],
      ['Os cogumelos acendem sozinhos. Conta de luz: zero.'],
      ['Morar em árvore é bom até ela querer crescer.'],
    ),
    novo102(
      'iris',
      'Íris',
      'Podadora',
      118,
      87,
      3,
      'arqueira',
      'arq_batedora',
      ['Era para ser um coelho. Vamos chamar de coelho.', 'Não encoste no dragão, ele acabou de cortar o cabelo.'],
      ['Tesoura guardada. Folha nenhuma cai sem eu saber.'],
      ['O dragão levou três anos. O coelho, três minutos. Dá para ver.'],
    ),
    novo102(
      'abilio',
      'Seu Abílio',
      'Moleiro do rio',
      193,
      158,
      0,
      'guerreiro',
      'gue_recruta',
      ['A roda gira, a farinha sai, eu descanso. Que invento!', 'O rio trabalha e não pede aumento.'],
      ['Dormir com barulho de água é ótimo. Levantar toda hora, nem tanto.'],
      ['Do mirante dá para ver as duas pontes. Ver não cansa.'],
    ),
    novo102(
      'cecilia',
      'Cecília',
      'Bibliotecária',
      214,
      99,
      0,
      'sacerdotisa',
      'sac_oraculo',
      ['Shhh! …Desculpe, é o costume.', 'Livro atrasado paga multa. Livro mordido paga em dobro.'],
      ['Só mais um capítulo. Eu disse isso há quatro capítulos.'],
      ['Temos histórias de todos os reinos. A do seu herói ainda está sendo escrita.'],
    ),
    novo102(
      'chico',
      'Chico do Pomar',
      'Cuida das frutas',
      18,
      177,
      0,
      'invocador',
      'inv_domador',
      ['A laranja está doce. O limão está sendo limão.', 'O cavalo comeu a cerca. Não a grama. A cerca.'],
      ['Fruta não dorme. Eu durmo.'],
      ['Plantei tudo em fila. As árvores não obedeceram muito.'],
    ),
  ],
  porto: [
    novo102(
      'bras',
      'Brás',
      'Náufrago feliz',
      116,
      187,
      0,
      'guerreiro',
      'gue_viking',
      ['Fui resgatado três vezes. Voltei nas três.', 'O polvo é meu vizinho. Silencioso, mas muito abraço.'],
      ['Fogueira, mar e coco. Quer mais o quê? Outro coco.'],
      ['O tesouro? Pode olhar. Contei as moedas ontem.', 'A sereia não fala. Já tentei em quatro línguas.'],
    ),
    novo102(
      'corina',
      'Corina',
      'Dona da taverna dos piratas',
      58,
      140,
      0,
      'arqueira',
      'arq_pirata',
      ['Aqui se paga antes de brigar.', 'Papagaio não entra. O último devia três contas.'],
      ['Quem cantar desafinado lava os copos!'],
      ['A regra é simples: espada na porta, moeda na mesa.'],
    ),
    novo102(
      'nalu',
      'Nalu',
      'Moradora da praia',
      180,
      151,
      0,
      'invocador',
      'inv_danca',
      ['Areia na sala é decoração.', 'Hoje tem onda. Ontem também tinha. Que vida!'],
      ['Dá para ouvir o mar da minha cama. E o vizinho.'],
      ['Troquei uma casa na cidade por uma rede. Ganhei na troca.'],
    ),
    novo102(
      'girolamo',
      'Girolamo',
      'Girassóis e uvas',
      47,
      60,
      0,
      'guerreiro',
      'gue_recruta',
      ['Os girassóis olham para o sol. Eu olho para as uvas.', 'Quem comer uva sem pedir ajuda na colheita!'],
      ['De noite eles olham para o chão. Dá até pena.'],
      ['A flor segue o sol o dia todo. Eu sigo o almoço.'],
    ),
    novo102(
      'solana',
      'Solana',
      'Sacerdotisa do sol',
      177,
      132,
      0,
      'sacerdotisa',
      'sac_sol',
      ['O sol nasceu de novo. Meu trabalho está em dia.', 'Entre sem pressa. O templo é quente, mas é de carinho.'],
      ['Ele se pôs. Amanhã a gente conversa.'],
      ['Este templo pega a primeira luz da manhã e a última da tarde.'],
    ),
  ],
};
/* quem mudou de lugar: o mercado do peixe fica no cais */
const MUDA102 = { porto: { lucio: [101, 152, 0], perola: [104, 152, 0] } };
/* original = o NPC ainda está onde o jogo colocou (quem foi mexido pelo editor não muda) */
{
  const g0 = getCity;
  $set_getCity(function (id) {
    const d = g0(id),
      S = d && !d.m102 && SAIU102[id];
    if (!S) return d;
    const M = MUDA102[id] || {};
    d.npcs = d.npcs.filter(n => !S.includes(n.id));
    for (const n of d.npcs) if (M[n.id]) [n.x, n.y, n.dir] = M[n.id];
    const tem = new Set(d.npcs.map(n => n.id));
    for (const n of NPC102[id])
      if (!tem.has(n.id)) d.npcs.push(JSON.parse(JSON.stringify({ ...n, fala: FALAS[n.id].fala })));
    return d;
  });
}

function obrasK(M) {
  const W = M.W,
    base = CITIES[M.id],
    ch = o => o.s + ',' + Math.round(o.x) + ',' + Math.round(o.y),
    F = f => (f ? FLOORS[f].i + 1 : 0);
  const ori =
    cityOverrides()[M.id] && base
      ? new Set(
          (
            unzipObjs(JSON.parse(JSON.stringify({ oz: base.oz, objs: base.oz ? undefined : base.objs }))).objs || []
          ).map(ch),
        )
      : null;
  const marca = (o, v) => {
      for (const [x, y] of objFoot(o)) if (x >= 0 && y >= 0 && x < W && y < M.H) M.blk[y * W + x] = v;
    },
    pe = o => {
      const b = objBox(o);
      return [b.cx / T, b.foot / T];
    };
  const fora = f => {
    const R = [];
    M.objs = M.objs.filter(o => {
      if (!MATO102.test(o.s) || (ori && !ori.has(ch(o)))) return true;
      const [x, y] = pe(o);
      if (!f(x, y, o)) return true;
      R.push(o);
      return false;
    });
    for (const o of R) marca(o, 0);
  };
  const K = {
    M,
    fora,
    tira: (x0, y0, x1, y1) => fora((x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1),
    livre: (x, y) => {
      M.blk[y * W + x] = 0;
    },
    piso: (f, x, y) => {
      const i = y * W + x;
      M.fl[i] = F(f);
      M.blk[i] = 0;
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ])
        M.es[(y * 2 + b) * W * 2 + x * 2 + a] = 0;
    },
    ret: (f, x0, y0, x1, y1) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) K.piso(f, x, y);
    },
    el: (f, cx, cy, a, b) => {
      for (let y = Math.floor(cy - b); y <= cy + b; y++)
        for (let x = Math.floor(cx - a); x <= cx + a; x++)
          if (((x + 0.5 - cx) / a) ** 2 + ((y + 0.5 - cy) / b) ** 2 <= 1) K.piso(f, x, y);
    },
    /* rua: abre caminho no mato e deixa livre para andar */
    rua: (e, t, ...P) => {
      const v = ESTRADAS[e].i + 1;
      for (let i = 2; i < P.length; i += 2) {
        const [a, b, c, d] = [P[i - 2], P[i - 1], P[i], P[i + 1]],
          n = Math.ceil(Math.hypot(c - a, d - b) * 2),
          L = [];
        for (let q = 0; q <= n; q++) L.push([a + ((c - a) * q) / n, b + ((d - b) * q) / n]);
        fora((x, y) => L.some(p => Math.abs(p[0] - x) < t / 2 + 1 && y - p[1] > -0.8 && y - p[1] < t / 2 + 1.6));
        estLinha(M, a * T, b * T, c * T, d * T, t, v);
      }
    },
    p: (s, x, y, e) => {
      s = /^(hay0|potted|lamp0|bench)/.test(s) ? s : 'x:' + s;
      const S = objSrc(s);
      if (!S) return;
      const r = S.r,
        chao = chaoObj(s),
        o = {
          s,
          x: Math.round(x * T - r[2] / 2),
          y: Math.round(chao ? y * T - r[3] / 2 : y * T - r[3]),
          by: Math.round(y * T),
          ...e,
        };
      M.objs.push(o);
      if (!chao) marca(o, 1);
    },
    pp: (s, L, e) => {
      for (const q of L) K.p(s, q[0], q[1], { ...e, ...q[2] });
    },
    zona: (n, s, i, ...r) => {
      M.zonas.unshift({ n, s, i, r });
    },
  };
  return K;
}
const FL = { fl: 1 };
const OBRAS102 = {
  nevalia(k) {
    const { p, pp, tira, el, ret, rua, zona } = k;
    /* casa da bruxa */
    tira(60, 117, 84.5, 138);
    rua('pisantes', 1.7, 69, 128, 63, 129.6, 56, 126.4, 48, 126, 42, 126);
    el('grama_seca', 69, 126, 6, 3.6);
    el('agua', 77, 132, 5, 3.2);
    rua('pisantes', 1.4, 69, 128, 74, 129.6);
    p('casa_bruxa', 69, 125);
    p('en_caldeirao_verde', 73.4, 127.4, { sc: 1.2 });
    p('es_gato', 65.6, 126.6, { sc: 0.8 });
    p('es_coruja', 73, 124.4, { sc: 0.8 });
    pp('lz_abobora', [
      [66.2, 128.4],
      [71.6, 129.8],
      [62, 131.2],
      [57.6, 128.4],
    ]);
    pp('pl_carnivora', [
      [77.4, 126.6],
      [62, 127],
    ]);
    p('en_livros_gigantes', 76, 124);
    p('lz_poste_cogumelo', 60.4, 125);
    p('lz_poste_cogumelo', 80.6, 126.4, FL);
    p('ar_roxa', 61.4, 121.4);
    p('ar_azul', 78, 121.6);
    p('ar_salgueiro', 83, 130.4);
    p('ar_roxa', 66, 137, { sc: 0.85 });
    p('lz_lanternas_arvore', 63.6, 124);
    p('ch_folhas_roxas', 61.6, 122);
    pp('pl_samambaia', [
      [71.4, 134],
      [82, 135.4],
    ]);
    p('pl_horta_repolho', 65.6, 121.4);
    p('en_placa_pocao', 46, 124.6);
    pp('cogumelo_luz', [
      [72.4, 132.4],
      [81.6, 128.4],
    ]);
    p('corvo', 66.4, 124.6);
    zona('Casa da Bruxa', 'não mexa no caldeirão', 'cauldron', 56, 117, 85, 138);
    /* observatório */
    tira(51, 82, 69, 97);
    rua('ardosia', 1.8, 54.4, 90, 51.4, 86, 51.4, 78.6);
    el('laje_escura', 60, 90, 6.6, 4.2);
    p('ch_mosaico_estrela', 60, 91.4);
    p('observatorio', 60, 88.4, { sc: 1.25 });
    p('en_telescopio', 64.8, 90);
    p('en_telescopio', 55.2, 90, FL);
    p('es_globo', 56.4, 87.4);
    p('es_lua', 63.8, 87.4);
    pp('lz_poste_estrela', [
      [53.6, 92.4],
      [66.4, 92.4],
      [54, 87],
      [66, 87],
    ]);
    pp('en_banco_ferro', [
      [57.4, 94.6],
      [62.6, 94.6],
    ]);
    p('en_livros_gigantes', 67.4, 89.6, { sc: 0.8 });
    p('ar_pinheiro_azul', 52.6, 95.4);
    p('ar_azul', 69.4, 92.4, { sc: 0.85 });
    pp('ch_flores_azuis', [
      [55, 95.4],
      [65.4, 95.6],
    ]);
    zona('Observatório', 'as estrelas de Valdória', 'sparkles', 50, 82, 70, 96);
    /* feira noturna */
    tira(174.6, 82, 191, 98);
    rua('paralelo', 2.2, 183, 94, 183, 100.6);
    el('laje', 183, 91, 8.6, 5.4);
    p('ch_praca_redonda', 183, 91.6, { sc: 0.7 });
    p('lz_fogueira_grande', 183, 91.6);
    p('banca_flores', 177.6, 89.4);
    p('banca_pocoes', 181, 87.4);
    p('banca_frutas', 185, 87.4);
    p('banca_peixe', 188.6, 89.4);
    p('carruagem', 177, 94.6);
    p('en_forno_pao', 189.6, 93.2);
    p('en_tapete_venda', 187.4, 95.2);
    pp('lz_lanternas_arvore', [
      [179.4, 86.2],
      [186.6, 86.2],
    ]);
    p('en_varal_bandeirolas', 183, 85.4);
    pp('mesa_bancos', [
      [179, 92.8],
      [187, 92.4],
    ]);
    pp('lz_poste_triplo', [
      [175.4, 91.6],
      [190.8, 91.6],
      [180.4, 97],
      [185.6, 97],
    ]);
    pp('lz_candelabro_chao', [
      [181.4, 95.6],
      [184.6, 95.6],
    ]);
    p('en_caixa_presentes', 176, 88);
    p('en_barril_flores', 191, 88);
    zona('Feira Noturna', 'luzes, barracas e malabares', 'shop', 174, 82, 192, 99);
    /* dragão dormindo */
    tira(164.5, 113, 187.5, 131);
    rua('terra_pedra', 2, 184, 122.4, 192, 123.4, 200, 122.4);
    el('grama_seca', 176, 121.8, 10, 6.6);
    el('terra', 176, 122, 6.6, 3.8);
    p('es_dragao_dormindo', 176, 123.6, { sc: 1.6 });
    p('ch_moedas', 172, 124.8);
    p('ch_moedas', 180.4, 124.4);
    p('ch_moedas', 176, 125);
    p('tesouro', 170.6, 122.4);
    p('en_ninho_ovos', 181.8, 121);
    pp('en_dolmen', [
      [168.4, 118.6],
      [183.6, 118.6],
      [168, 127.8],
      [184, 127.8],
    ]);
    pp('mr_musgo_pilar', [
      [172, 116.6],
      [176, 115.8],
      [180, 116.6],
      [172.4, 129.4],
      [179.6, 129.4],
    ]);
    pp('lz_pilar_fogo', [
      [166.6, 123.6],
      [185.8, 121],
    ]);
    pp('pl_samambaia', [
      [166, 119.6],
      [186.4, 126],
    ]);
    p('en_esqueleto_dragao', 176, 130.6, { sc: 0.7 });
    zona('Ninho do Dragão', 'fale baixo', 'skull-crossed-bones', 164, 113, 188, 131);
    /* taverna do lago */
    tira(158, 160, 169, 178);
    tira(165, 156, 187.6, 176);
    rua('antiga', 2.2, 181, 168, 190, 168.6, 199, 168.6);
    ret('deque', 170, 166, 182, 169);
    ret('deque', 160, 168, 169, 169);
    ret('deque', 159, 167, 160, 170);
    p('casa_taverna', 177, 165.6);
    p('en_placa_caneca', 182.4, 167);
    pp('en_mesa_piquenique', [
      [172.4, 168.4],
      [179.8, 169.4],
    ]);
    pp('lz_poste_triplo', [
      [170, 166.6],
      [183.6, 170.4],
    ]);
    p('barris_pilha', 171.6, 165.4);
    p('en_barril_flores', 182.6, 165.4);
    p('en_barco_parado', 160.6, 175.4);
    p('en_boia', 157.4, 173.4);
    p('lz_tocha_azul', 159.6, 167.6);
    p('peixes_varal', 167.8, 166.8);
    p('en_rede_descanso', 174, 174);
    p('lz_fogueira_grande', 180.6, 174);
    pp('en_banco_tronco', [
      [177.8, 174.8],
      [183.4, 174.8],
    ]);
    p('ar_salgueiro', 168.6, 175.6);
    p('ar_pinheiro_alto', 187, 163);
    zona('Taverna do Lago', 'cais, mesa e fogueira', 'cooking-pot', 156, 157, 188, 176);
    /* horta */
    tira(9, 116, 30, 138.6);
    rua('trilha', 1.8, 21, 126.6, 21, 136.2, 32, 136.6, 39.4, 136.6);
    ret('terra', 10, 126, 18, 135);
    ret('terra', 24, 128, 29, 133);
    p('estufa', 14, 123.6, { sc: 1.15 });
    p('silo', 19, 123.4);
    p('galinheiro', 25.6, 123.6);
    p('ch_palha', 25.4, 125.2);
    p('ovelha_feno', 28.6, 125.4);
    p('casinha_cachorro', 29.4, 122.4);
    pp('pl_horta_cenoura', [
      [12.2, 128],
      [16.2, 128],
    ]);
    pp('pl_horta_repolho', [
      [12.2, 130.6],
      [16.2, 130.6],
    ]);
    pp('pl_milho', [
      [12.4, 134.6],
      [16.4, 134.6],
    ]);
    pp('pl_horta_cenoura', [[26.8, 130]]);
    pp('pl_horta_repolho', [[26.8, 132.6]]);
    p('espantalho', 21.8, 132.4);
    pp('cr_rustica', [
      [11.6, 136.6],
      [14.8, 136.6],
      [18, 136.6],
    ]);
    p('poco_coberto', 28, 135.4);
    p('poste_duplo', 22.6, 135.6);
    p('ar_laranjeira', 10.4, 121);
    p('en_barril_flores', 18.2, 125.4);
    zona('Horta da Nona', 'estufa e galinheiro', 'carrot', 9, 116, 31, 138);
    /* cerejeiras */
    tira(144.4, 131, 166.6, 148.4);
    rua('pisantes', 1.7, 140.6, 131, 145, 134.6, 151, 138, 155, 142, 155.4, 149);
    p('ch_lago_pequeno', 158.4, 140.6);
    pp('ar_rosa_gigante', [
      [147, 143, { sc: 0.78 }],
      [148.4, 133.6, { sc: 0.62 }],
      [156.4, 137, { sc: 0.72 }],
      [163.4, 139, { sc: 0.66 }],
      [161.6, 147, { sc: 0.8 }],
      [165.4, 133, { sc: 0.55 }],
    ]);
    p('portal_flores', 155.4, 147.4);
    pp('ch_petalas', [
      [150, 140],
      [157.6, 143.6],
      [147.6, 145.6],
      [163, 142],
      [152, 133.6],
    ]);
    pp('en_banco_ferro', [
      [151.4, 142.4],
      [159.8, 138.4],
    ]);
    pp('lz_poste_triplo', [
      [152.8, 145.6],
      [148.6, 138.4],
    ]);
    p('en_pergola', 153, 134.4);
    p('es_coracao', 160.8, 133.8);
    pp('ch_flores_rosas', [
      [146, 138.6],
      [165, 144.4],
      [157.6, 147.4],
    ]);
    pp('pl_tulipas', [[158.8, 146.6, { sc: 0.8 }]]);
    zona('Bosque das Cerejeiras', 'pétalas no caminho', 'rose', 144, 131, 167, 148);
  },
  aurora(k) {
    const { p, pp, tira, el, ret, rua, zona } = k;
    /* feira com palco */
    tira(188, 167, 208, 198.4);
    tira(193, 198, 203, 201);
    rua('tijolo_claro', 2, 193.4, 185, 193.4, 192, 196, 194.6);
    el('laje_clara', 197.4, 194.6, 7.4, 3.8);
    p('casa_taverna', 198.4, 174.8);
    p('casa_padaria', 204.4, 182.8);
    p('en_palco', 197.4, 193.4);
    p('ch_tapete_vermelho', 197.4, 196, { sc: 0.55 });
    pp('en_banco_ferro', [
      [192.6, 196.4],
      [195, 197.6],
      [199.8, 197.6],
      [202.2, 196.4],
    ]);
    p('banca_pocoes', 190.2, 193.4);
    p('banca_frutas', 190, 196.6);
    p('banca_flores', 205, 196.4);
    p('en_forno_pao', 200.4, 181.4);
    p('en_carrinho_flores', 201.6, 187.4);
    pp('lz_poste_triplo', [
      [192.2, 192.6],
      [202.6, 192.6],
      [195.2, 178.4],
    ]);
    p('en_varal_bandeirolas', 200.6, 189.4);
    p('lz_fogueira_grande', 193.6, 181.6);
    pp('en_banco_tronco', [[190.6, 182.6]]);
    p('en_placa_caneca', 194, 175.6);
    p('pl_canteiro_vermelho', 194.4, 193.8, { sc: 0.7 });
    p('pl_canteiro_amarelo', 200.6, 193.8, { sc: 0.7 });
    p('ar_outono_vermelha', 206.6, 189, { sc: 0.7 });
    p('en_jogo_xadrez', 199.6, 178.4);
    zona('Feira do Palco', 'peça, pão quente e taverna', 'cooking-pot', 188, 168, 208, 198);
    /* vila dos duendes */
    tira(202, 37, 222, 53.6);
    tira(203, 53, 216.4, 57.4);
    rua('pisantes', 1.8, 212, 47, 206, 49, 200, 52.6, 195.6, 53);
    rua('pisantes', 1.6, 212, 47, 216, 50, 218, 58);
    el('flores', 212, 46, 7, 3.4);
    p('casa_colina', 212, 44);
    p('casa_arvore', 205.4, 47.4);
    p('casa_arvore', 219, 46.6, FL);
    p('casa_cogumelo', 206.6, 54, { sc: 0.8 });
    pp('lz_poste_cogumelo', [
      [208.4, 45],
      [215.8, 45, FL],
      [203, 51.4],
      [214.4, 52.4, FL],
    ]);
    p('lz_lanternas_arvore', 212.2, 50.6);
    p('fogueira', 210.6, 48.6);
    pp('en_banco_tronco', [[208.4, 49.6]]);
    p('en_rede_descanso', 216.6, 48.6, { sc: 0.8 });
    p('en_cristais_mistos', 202.4, 44);
    pp('pl_bonsai', [
      [208, 51.8],
      [217.4, 51.8],
    ]);
    pp('cogumelo_gigante', [
      [202.4, 40.6],
      [221.6, 41],
    ]);
    pp('vagalumes', [
      [207, 43],
      [217, 43.6],
      [212, 52],
    ]);
    p('ch_flores_coloridas', 211, 51.8);
    p('en_mesa_piquenique', 213.4, 48.8, { sc: 0.7 });
    zona('Vila dos Duendes', 'cuidado com a cabeça', 'plants-and-animals', 201, 37, 223, 55);
    /* jardim de topiaria */
    tira(103.6, 80, 132, 87.6);
    tira(110.6, 87, 115, 90);
    rua('marmore', 2.2, 121, 80, 121, 87);
    rua('marmore', 1.8, 108, 87, 131, 87);
    p('en_fonte_real', 121, 85.6);
    p('pl_topiaria_dragao', 114.6, 85.4, { sc: 1.2 });
    p('pl_topiaria_dragao', 127.4, 85.4, { sc: 1.2, fl: 1 });
    pp('pl_topiaria_coelho', [
      [110.6, 85.6],
      [131.4, 85.6, FL],
    ]);
    pp('pl_topiaria_espiral', [
      [118, 82.4],
      [124, 82.4],
    ]);
    pp('pl_topiaria_bola', [
      [118, 86],
      [124, 86],
    ]);
    pp('pl_topiaria_cone', [
      [108.4, 85.6],
      [106.6, 85.6],
    ]);
    pp('cerca_viva', [
      [107, 82.6],
      [110, 82.6],
      [113, 82.6],
      [129, 82.6],
      [132, 82.6],
    ]);
    pp('pl_canteiro_rosa', [[127, 88.8]]);
    pp('en_banco_ferro', [
      [118.2, 88.4],
      [124.6, 88.6],
    ]);
    p('es_rainha', 104.8, 86);
    pp('lz_poste_triplo', [
      [105.8, 88.6],
      [130.4, 88.6],
    ]);
    zona('Jardim de Topiaria', 'bichos feitos de folha', 'rose', 103, 80, 134, 90);
    /* moinho de água e mirante */
    tira(188.4, 148.6, 196.6, 159.6);
    rua('tijolo_claro', 1.8, 187.4, 157.6, 196.4, 157.6);
    ret('deque', 196, 157, 200, 159);
    p('casa_sobrado_varanda', 191.8, 156);
    p('en_roda_agua', 197.4, 155.8, { sc: 1.1 });
    p('en_telescopio', 199.8, 158.8);
    p('en_banco_ferro', 197.6, 159.6, { sc: 0.9 });
    p('lz_poste_triplo', 195.4, 159.8, { sc: 0.9 });
    p('sacos', 189, 158.8);
    p('en_barril_flores', 194.8, 156.6);
    p('ar_salgueiro', 194.8, 151.6, { sc: 0.9 });
    p('pl_lavanda', 190.6, 151);
    zona('Moinho do Rio', 'mirante das pontes', 'fishing-pole', 188, 148, 201, 161);
    /* biblioteca */
    tira(191, 90.6, 224, 100.6);
    el('laje_clara', 216.6, 98.8, 6.6, 1.9);
    p('casa_biblioteca', 217.6, 97.6, { sc: 1.05 });
    p('en_livros_gigantes', 212.6, 100.2);
    p('en_livros_gigantes', 222.6, 98, FL);
    pp('es_coruja', [
      [213.8, 98.2],
      [221.4, 98.2],
    ]);
    p('en_placa_livro', 207, 99.8);
    pp('en_banco_ferro', [
      [219.6, 100.4],
      [210, 93.4],
    ]);
    p('en_jogo_xadrez', 209.6, 100.2, { sc: 0.8 });
    p('ar_dourada', 206.6, 96, { sc: 0.8 });
    pp('lz_poste_triplo', [
      [211, 100.6, { sc: 0.8 }],
      [223.6, 100.6, { sc: 0.8 }],
    ]);
    p('ar_outono_amarela', 193, 96, { sc: 0.9 });
    p('es_busto', 196, 95);
    p('ch_mosaico_flor', 196, 95.6, { sc: 0.6 });
    p('en_banco_ferro', 198.8, 95.6);
    pp('pl_canteiro_redondo', [[200, 94]]);
    p('pl_roseira', 212, 95.6);
    zona('Praça dos Livros', 'leia sem fazer barulho', 'spell-book', 190, 91, 224, 101);
    /* pomar */
    tira(8.6, 169, 28.6, 189);
    tira(28, 174, 36.4, 182.6);
    rua('trilha', 1.8, 14, 177.4, 26, 177.4, 36.4, 177.4);
    p('estabulo', 15, 175.6);
    p('carroca_feno', 24.4, 175.4);
    p('hay0', 20.4, 175.4);
    p('ch_palha', 14, 176.8);
    pp('ar_laranjeira', [
      [10.6, 182],
      [17.8, 182],
      [25, 182],
      [14.2, 185.4],
      [21.4, 185.4],
    ]);
    pp('ar_limoeiro', [
      [14.2, 182],
      [21.4, 182],
      [10.6, 185.4],
      [17.8, 185.4],
      [25, 185.4],
    ]);
    pp('cr_rustica', [
      [23.4, 172.6],
      [26.6, 172.6],
    ]);
    p('caixas_frutas', 24.8, 179);
    p('caixas_frutas', 11, 179);
    p('casinha_cachorro', 27.6, 175.4);
    p('poste_duplo', 28, 179.4);
    p('poco_coberto', 21.4, 172.6);
    p('cr_porteira', 30.4, 176.4);
    zona('Pomar do Chico', 'laranja, limão e estábulo', 'plants-and-animals', 8, 169, 31, 189);
  },
  porto(k) {
    const { M, p, pp, tira, el, ret, rua, zona } = k;
    /* ilha do tesouro */
    for (const o of M.objs)
      if (/^rowboat|^x:(barco|veleiro)/.test(o.s)) {
        const b = objBox(o),
          x = b.cx / 32,
          y = b.foot / 32;
        if (x > 103 && x < 138 && y > 170 && y < 196) {
          o.x += (x < 120 ? 96 - x : 142 - x) * 32;
        }
      }
    el('agua', 120, 184, 14.5, 9.2);
    el('areia', 120, 184, 12, 7);
    el('grama', 120, 182.6, 7, 3.6);
    ret('deque', 119, 168, 120, 178);
    p('en_esqueleto_dragao', 126.6, 187.6);
    p('es_polvo', 112, 185.6);
    p('es_sereia', 120, 190.4);
    p('arco_pedra', 120, 180.4);
    p('casa_praia', 114.4, 182);
    p('ar_palmeira', 110.4, 182.8);
    p('ar_coqueiro', 127.6, 181.6);
    p('ar_palmeira', 123.8, 184.2, FL);
    p('ch_moedas', 120.4, 185.8);
    p('bau_aberto', 120.4, 185.6);
    pp('lz_tocha_azul', [
      [117.4, 179.4],
      [122.6, 179.4],
    ]);
    pp('ch_conchas', [
      [115, 189],
      [124.6, 189.8],
    ]);
    p('en_barco_parado', 106.2, 193);
    pp('en_boia', [
      [134.6, 184],
      [106.4, 178],
    ]);
    p('lz_fogueira_grande', 116.4, 186.2);
    p('en_rede_descanso', 128.6, 184.6);
    p('en_castelo_areia', 112.6, 189);
    p('es_tartaruga', 130, 186.6, { sc: 0.7 });
    zona('Ilha do Tesouro', 'X marca o lugar', 'treasure-map', 106, 176, 134, 193);
    /* taverna dos piratas */
    tira(53, 130, 67.4, 139.8);
    ret('deque', 54, 139, 62, 139);
    p('casa_taverna', 58, 138.8);
    p('en_placa_caneca', 62.8, 139.6);
    pp('en_bandeirao_preta', [
      [53.4, 139],
      [63.8, 138.4, FL],
    ]);
    p('barris_pilha', 65.6, 137.4);
    p('es_polvo', 66, 134.6, { sc: 0.8 });
    p('ancora', 64.4, 131.6);
    p('en_mesa_piquenique', 65.2, 139.6);
    p('ar_palmeira', 55, 132.4, { sc: 0.9 });
    pp('lz_lanternas_arvore', [[67.4, 146.6, { sc: 0.9 }]]);
    p('ar_coqueiro', 71.6, 146.6, { sc: 0.8 });
    p('ar_coqueiro', 45.6, 154.6, { sc: 0.8, fl: 1 });
    zona('Taverna dos Piratas', 'espada na porta, moeda na mesa', 'cooking-pot', 52, 130, 74, 147);
    /* vila da praia */
    tira(166, 140.6, 199, 152);
    rua('tabuas', 1.6, 168, 150.6, 197, 150.6, 200.6, 149);
    pp('casa_praia', [
      [171, 149],
      [186.6, 149],
    ]);
    p('casa_turquesa', 178.8, 149);
    p('casa_rosa', 194.2, 149);
    pp('ar_coqueiro', [
      [167.4, 147.6, { sc: 0.9 }],
      [183.4, 145.6, { sc: 0.85, fl: 1 }],
      [198.4, 145.4, { sc: 0.8 }],
    ]);
    pp('ar_palmeira', [
      [174.8, 146.8],
      [190.2, 146.4, FL],
    ]);
    p('en_rede_descanso', 175.4, 153.4);
    p('en_castelo_areia', 187.8, 153.4);
    pp('en_guarda_sol_praia', [
      [190.4, 155.4],
      [168, 155.4],
    ]);
    pp('lz_tocha_azul', [
      [173, 152],
      [182.4, 152],
      [190.4, 152],
    ]);
    pp('ch_conchas', [
      [173.4, 158],
      [192, 158.4],
    ]);
    p('en_barril_flores', 190, 149.4);
    p('varal', 183, 144.4);
    p('es_tartaruga', 197.6, 153.6, { sc: 0.7 });
    zona('Vila da Praia', 'casas na areia', 'sun', 166, 141, 200, 152);
    /* girassóis e parreiras */
    tira(37.6, 41, 58.6, 60.6);
    tira(58, 51.6, 61.4, 60);
    rua('trilha', 1.6, 47.4, 47, 47.4, 61.4);
    ret('terra', 40, 48, 45, 57);
    ret('terra', 49, 48, 56, 57);
    pp('pl_girassois', [
      [41.8, 49.6],
      [44.6, 49.6],
      [41.8, 52.2],
      [44.6, 52.2],
      [41.8, 54.8],
      [44.6, 54.8],
      [41.8, 57.4],
      [44.6, 57.4],
    ]);
    pp('pl_parreira', [
      [51, 49.8],
      [54.8, 49.8],
      [51, 52.4],
      [54.8, 52.4],
      [51, 55],
      [54.8, 55],
      [51, 57.6],
      [54.8, 57.6],
    ]);
    p('espantalho', 47.4, 46.4);
    pp('caixas_frutas', [[57.8, 57.6]]);
    p('tonel', 57.8, 54.6);
    p('en_carrinho_flores', 50, 46.6);
    p('silo', 53.8, 46.4);
    pp('cr_rustica', [
      [41.6, 46.8],
      [44.8, 46.8],
    ]);
    p('en_mesa_piquenique', 41, 44.4);
    p('poste_duplo', 45.8, 59.8);
    zona('Campo de Girassóis', 'flores e parreiras', 'rose', 38, 42, 59, 60);
    /* templo do sol */
    tira(168, 120.4, 191.6, 137.6);
    rua('marmore', 2.4, 178, 131, 178.6, 139.6);
    ret('laje_clara', 171, 130, 184, 132);
    p('templo_sol', 177.6, 130.6);
    pp('es_leao', [
      [172.4, 132.6],
      [183, 132.6, FL],
    ]);
    pp('lz_pilar_fogo', [
      [170.4, 131.4],
      [185, 131.4],
    ]);
    p('es_fenix', 189, 131);
    pp('pl_girassois', [
      [169.6, 128.4],
      [186, 128.2],
    ]);
    pp('ar_dourada', [
      [170.4, 125.4],
      [187, 125],
    ]);
    pp('mr_claro_pilar', [
      [175.6, 134.6],
      [181, 134.6],
    ]);
    p('ch_tapete_dourado', 177.8, 131.8, { sc: 0.8 });
    p('en_banco_ferro', 189, 133.4);
    zona('Templo do Sol', 'a primeira luz da manhã', 'sun', 168, 121, 191, 134);
    /* mercado do peixe */
    tira(96, 145, 109, 154.6);
    rua('antiga', 2, 108.4, 147.4, 105, 147.8, 103, 149.8);
    ret('deque', 98, 150, 107, 153);
    ret('deque', 102, 154, 103, 155);
    pp('banca_peixe', [
      [99.6, 151.4],
      [106, 151],
    ]);
    p('banca_frutas', 97.6, 154.2);
    p('en_fonte_peixe', 99.2, 148.4);
    p('en_placa_peixe', 107.4, 149.4);
    pp('peixes_varal', [[96.8, 151.2]]);
    p('rede_pesca', 108.8, 153.8);
    pp('lz_poste_triplo', [
      [97.2, 149.6],
      [101.6, 147.2],
    ]);
    p('barris_pilha', 101.4, 149.2, { sc: 0.8 });
    p('en_varal_bandeirolas', 102.4, 146.4);
    p('en_boia', 100.6, 154.8);
    zona('Mercado do Peixe', 'fresco e barulhento', 'fishing-pole', 96, 145, 109, 155);
  },
};
function obras102(M) {
  const k = obrasK(M);
  OBRAS102[M.id](k);
  refreshAutoBlock(M);
  /* ninguém fica preso: o quadro do NPC e o da frente ficam livres */
  for (const n of M.npcs)
    if (NPC102[M.id].some(q => q.id === n.id) || (MUDA102[M.id] || {})[n.id])
      for (const [i, j] of [
        [0, 0],
        [0, 1],
      ])
        M.blk[(n.y + j) * M.W + n.x + i] = 0;
  M.water = (M.def.agua || []).map(a => [a[0], a[1]]);
  for (let i = 0; i < M.W * M.H; i++)
    if (M.fl[i] && FLOOR_LIST[M.fl[i] - 1].agua) M.water.push([i % M.W, (i / M.W) | 0]);
  M._esV = null;
  M.doors = null;
  M.def.m102 = 1;
  M.def.zonas = M.zonas;
  luzesObj(M);
  if (!MINI.pula) buildCityMini(M);
  return M;
}
{
  const b0 = buildCityMap;
  $set_buildCityMap(function (def) {
    if (!(OBRAS102[def.id] && !def.m102 && def.W === 240 && def.H === 200)) return b0(def);
    let M;
    MINI.pula++;
    try {
      M = b0(def);
    } finally {
      MINI.pula--;
    }
    return obras102(M);
  });
}
