import './armas.js'; // ordem de carga
import { cola } from '../desenho/carimbos.js';
import { clamp } from '../../core/util.js';
import { CH } from '../../servicos/conta.js';
import { now, P } from '../../core/estado.js';
import { TRAJE } from '../../dados/trajes/base.js';
import { PACOTE } from '../../dados/trajes/classicos.js';
import { TINTAS, tingeTraje, pedaco, hexRGB } from './aparencia.js';
import { LROW } from './sprites.js';
import { ORN_PO } from './armas.js';
import { rnd, part, glowTex } from '../efeitos/particulas.js';
import { gq } from '../desenho/quadro.js';
/* =====================================================================
   TRAJES EM ALTA DEFINIÇÃO (v88)
   Elmo, ombreiras, peitoral e saia desenhados em 3× e presos ao corpo, que segue por baixo.
   · com traje: as peças são as do traje · sem traje: as da raridade da armadura (t:classe:1…5)
   · a arqueira ganhou peças na v89 (aljava, corpete e capuz próprios)
   Arte: ferramentas_arte/pintura/trajes88.py. Cada traje é um pedaço de assets/trajes/hd_<classe>.webp:
   6 quadros de 216 (peito frente/costas/lado, cabeça frente/costas/lado) e, embaixo, na metade do tamanho, o que brilha.
   ===================================================================== */
const HD88 = {
  G: 216,
  C: new Map(),
  P: {
    gue_recruta: ['guerreiro', 0, 8024],
    gue_viking: ['guerreiro', 8024, 15854],
    gue_samurai: ['guerreiro', 23878, 18896],
    gue_gladiador: ['guerreiro', 42774, 17062],
    gue_negro: ['guerreiro', 59836, 17138],
    gue_dragao: ['guerreiro', 76974, 30052],
    gue_prata: ['guerreiro', 107026, 19794],
    gue_barbaro: ['guerreiro', 126820, 17270],
    gue_general: ['guerreiro', 144090, 18536],
    gue_leao: ['guerreiro', 162626, 21284],
    gue_azul: ['guerreiro', 183910, 16324],
    gue_centuriao: ['guerreiro', 200234, 20188],
    gue_cruzado: ['guerreiro', 220422, 19202],
    gue_deserto: ['guerreiro', 239624, 15612],
    gue_trovao: ['guerreiro', 255236, 28530],
    gue_rei: ['guerreiro', 283766, 25280],
    gue_divino: ['guerreiro', 309046, 25724],
    gue_sombrio: ['guerreiro', 334770, 26956],
    tor_gue: ['guerreiro', 361726, 29736],
    fes_gue: ['guerreiro', 391462, 25114],
    tem_gue: ['guerreiro', 416576, 25296],
    ecl_gue: ['guerreiro', 441872, 26148],
    bai_gue: ['guerreiro', 468020, 22332],
    car_gue: ['guerreiro', 490352, 30402],
    't:gue:1': ['guerreiro', 520754, 13426],
    't:gue:2': ['guerreiro', 534180, 15890],
    't:gue:3': ['guerreiro', 550070, 18696],
    't:gue:4': ['guerreiro', 568766, 21256],
    't:gue:5': ['guerreiro', 590022, 20828],
    gua_fortaleza: ['guardiao', 0, 26188],
    gua_astral: ['guardiao', 26188, 26216],
    gua_sol: ['guardiao', 52404, 29774],
    gua_aurora: ['guardiao', 82178, 24458],
    gua_vazio: ['guardiao', 106636, 25902],
    gua_baluarte: ['guardiao', 132538, 26056],
    gua_pesadelo: ['guardiao', 158594, 26082],
    gua_abismo: ['guardiao', 184676, 31206],
    gua_santificado: ['guardiao', 215882, 24116],
    gua_carmesim: ['guardiao', 239998, 28230],
    gua_cavaleiro: ['guardiao', 268228, 24486],
    gua_monarca: ['guardiao', 292714, 23886],
    tor_gua: ['guardiao', 316600, 29700],
    fes_gua: ['guardiao', 346300, 25098],
    tem_gua: ['guardiao', 371398, 25284],
    ecl_gua: ['guardiao', 396682, 26158],
    bai_gua: ['guardiao', 422840, 22386],
    car_gua: ['guardiao', 445226, 30386],
    't:gua:1': ['guardiao', 475612, 13426],
    't:gua:2': ['guardiao', 489038, 15898],
    't:gua:3': ['guardiao', 504936, 18676],
    't:gua:4': ['guardiao', 523612, 21234],
    't:gua:5': ['guardiao', 544846, 20828],
    flo_gue: ['festa152', 0, 22978],
    flo_gua: ['festa152', 22978, 25724],
    flo_arq: ['festa152', 48702, 27602],
    flo_mag: ['festa152', 76304, 27182],
    flo_sac: ['festa152', 103486, 21200],
    flo_nec: ['festa152', 124686, 25084],
    flo_mon: ['festa152', 149770, 18504],
    flo_inv: ['festa152', 168274, 22338],
    lua_gue: ['festa152', 190612, 27042],
    lua_gua: ['festa152', 217654, 24934],
    lua_arq: ['festa152', 242588, 26882],
    lua_mag: ['festa152', 269470, 26696],
    lua_sac: ['festa152', 296166, 22504],
    lua_nec: ['festa152', 318670, 24734],
    lua_mon: ['festa152', 343404, 17820],
    lua_inv: ['festa152', 361224, 23214],
    mare_gue: ['mare', 0, 22334],
    mare_gua: ['mare', 22334, 22106],
    mare_arq: ['mare', 44440, 23204],
    mare_mag: ['mare', 67644, 23638],
    mare_sac: ['mare', 91282, 27530],
    mare_nec: ['mare', 118812, 21526],
    mare_mon: ['mare', 140338, 17762],
    mare_inv: ['mare', 158100, 21596],
    mag_solar: ['mago', 0, 34162],
    mag_cosmico: ['mago', 34162, 27102],
    mag_julgamento: ['mago', 61264, 25608],
    mag_trovao: ['mago', 86872, 28504],
    mag_vazio: ['mago', 115376, 25722],
    mag_abissal: ['mago', 141098, 25108],
    mag_pesadelo: ['mago', 166206, 26262],
    mag_peste: ['mago', 192468, 25354],
    mag_alquimista: ['mago', 217822, 21276],
    mag_carmesim: ['mago', 239098, 27974],
    mag_ceifador: ['mago', 267072, 21208],
    mag_vampiro: ['mago', 288280, 28096],
    tor_mag: ['mago', 316376, 29578],
    fes_mag: ['mago', 345954, 25842],
    tem_mag: ['mago', 371796, 26412],
    ecl_mag: ['mago', 398208, 33800],
    bai_mag: ['mago', 432008, 22826],
    car_mag: ['mago', 454834, 29900],
    't:mag:1': ['mago', 484734, 13616],
    't:mag:2': ['mago', 498350, 15952],
    't:mag:3': ['mago', 514302, 18928],
    't:mag:4': ['mago', 533230, 22248],
    't:mag:5': ['mago', 555478, 21834],
    sac_luz: ['sacerdotisa', 0, 28476],
    sac_vida: ['sacerdotisa', 28476, 22456],
    sac_alvorada: ['sacerdotisa', 50932, 21780],
    sac_aguas: ['sacerdotisa', 72712, 28982],
    sac_penumbra: ['sacerdotisa', 101694, 19774],
    sac_ceifavida: ['sacerdotisa', 121468, 21432],
    sac_eclipse: ['sacerdotisa', 142900, 25364],
    sac_ceifalma: ['sacerdotisa', 168264, 25278],
    sac_sangue: ['sacerdotisa', 193542, 21430],
    sac_alqsangue: ['sacerdotisa', 214972, 28466],
    sac_santificada: ['sacerdotisa', 243438, 23802],
    sac_vital: ['sacerdotisa', 267240, 21316],
    tor_sac: ['sacerdotisa', 288556, 27430],
    fes_sac: ['sacerdotisa', 315986, 23394],
    tem_sac: ['sacerdotisa', 339380, 31546],
    ecl_sac: ['sacerdotisa', 370926, 33814],
    bai_sac: ['sacerdotisa', 404740, 19846],
    car_sac: ['sacerdotisa', 424586, 29888],
    't:sac:1': ['sacerdotisa', 454474, 10528],
    't:sac:2': ['sacerdotisa', 465002, 12870],
    't:sac:3': ['sacerdotisa', 477872, 14868],
    't:sac:4': ['sacerdotisa', 492740, 26256],
    't:sac:5': ['sacerdotisa', 518996, 27108],
    nec_coveiro: ['necromante', 0, 9616],
    nec_vampiro: ['necromante', 9616, 28062],
    nec_peste: ['necromante', 37678, 25372],
    nec_xama: ['necromante', 63050, 18312],
    nec_ceifador: ['necromante', 81362, 21222],
    nec_lich: ['necromante', 102584, 25446],
    nec_corvos: ['necromante', 128030, 15370],
    nec_rosa: ['necromante', 143400, 15134],
    nec_alquimia: ['necromante', 158534, 14660],
    nec_viuva: ['necromante', 173194, 16010],
    nec_esquecido: ['necromante', 189204, 18698],
    nec_sussurro: ['necromante', 207902, 14388],
    nec_almas: ['necromante', 222290, 18530],
    nec_gala: ['necromante', 240820, 16982],
    nec_ouro: ['necromante', 257802, 17316],
    nec_fantasma: ['necromante', 275118, 27500],
    nec_divino: ['necromante', 302618, 26424],
    nec_sombrio: ['necromante', 329042, 23552],
    tor_nec: ['necromante', 352594, 28388],
    fes_nec: ['necromante', 380982, 24390],
    tem_nec: ['necromante', 405372, 26146],
    ecl_nec: ['necromante', 431518, 33808],
    bai_nec: ['necromante', 465326, 22528],
    car_nec: ['necromante', 487854, 29898],
    't:nec:1': ['necromante', 517752, 12248],
    't:nec:2': ['necromante', 530000, 14866],
    't:nec:3': ['necromante', 544866, 16976],
    't:nec:4': ['necromante', 561842, 21026],
    't:nec:5': ['necromante', 582868, 20638],
    mon_andarilho: ['monge', 0, 9948],
    mon_mestre: ['monge', 9948, 12184],
    mon_ninja: ['monge', 22132, 12626],
    mon_deserto: ['monge', 34758, 12720],
    mon_tigre: ['monge', 47478, 17224],
    mon_celestial: ['monge', 64702, 22586],
    mon_jade: ['monge', 87288, 20488],
    mon_lobo: ['monge', 107776, 15900],
    mon_fogo: ['monge', 123676, 15978],
    mon_lotus: ['monge', 139654, 12724],
    mon_nevoa: ['monge', 152378, 10480],
    mon_ronin: ['monge', 162858, 10068],
    mon_garca: ['monge', 172926, 13910],
    mon_trovao: ['monge', 186836, 26840],
    mon_mestre2: ['monge', 213676, 16494],
    mon_urso: ['monge', 230170, 17458],
    mon_divino: ['monge', 247628, 27256],
    mon_sombrio: ['monge', 274884, 24620],
    tor_mon: ['monge', 299504, 25586],
    fes_mon: ['monge', 325090, 21810],
    tem_mon: ['monge', 346900, 29750],
    ecl_mon: ['monge', 376650, 31988],
    bai_mon: ['monge', 408638, 18402],
    car_mon: ['monge', 427040, 28160],
    't:mon:1': ['monge', 455200, 10038],
    't:mon:2': ['monge', 465238, 11326],
    't:mon:3': ['monge', 476564, 14064],
    't:mon:4': ['monge', 490628, 16918],
    't:mon:5': ['monge', 507546, 17098],
    inv_estudioso: ['invocador', 0, 7148],
    inv_domador: ['invocador', 7148, 16804],
    inv_cristal: ['invocador', 23952, 17802],
    inv_abismo: ['invocador', 41754, 31076],
    inv_tecela: ['invocador', 72830, 18890],
    inv_portais: ['invocador', 91720, 24318],
    inv_serpente: ['invocador', 116038, 17060],
    inv_danca: ['invocador', 133098, 17512],
    inv_raposa: ['invocador', 150610, 20142],
    inv_coruja: ['invocador', 170752, 18894],
    inv_druida: ['invocador', 189646, 17794],
    inv_golem: ['invocador', 207440, 18102],
    inv_fada: ['invocador', 225542, 15354],
    inv_dragoes: ['invocador', 240896, 28958],
    inv_ilhas: ['invocador', 269854, 24778],
    inv_runas: ['invocador', 294632, 13156],
    inv_divino: ['invocador', 307788, 28710],
    inv_sombrio: ['invocador', 336498, 26040],
    tor_inv: ['invocador', 362538, 27450],
    fes_inv: ['invocador', 389988, 23406],
    tem_inv: ['invocador', 413394, 31520],
    ecl_inv: ['invocador', 444914, 33836],
    bai_inv: ['invocador', 478750, 19838],
    car_inv: ['invocador', 498588, 29954],
    't:inv:1': ['invocador', 528542, 11394],
    't:inv:2': ['invocador', 539936, 13876],
    't:inv:3': ['invocador', 553812, 16176],
    't:inv:4': ['invocador', 569988, 23062],
    't:inv:5': ['invocador', 593050, 23596],
    arq_celestial: ['arqueira', 0, 26844],
    arq_fenixsagrada: ['arqueira', 26844, 31566],
    arq_tempestade: ['arqueira', 58410, 29862],
    arq_estelar: ['arqueira', 88272, 28394],
    arq_inverno: ['arqueira', 116666, 23664],
    arq_faraonico: ['arqueira', 140330, 22608],
    arq_feerico: ['arqueira', 162938, 23914],
    arq_alfa: ['arqueira', 186852, 22578],
    arq_senhor: ['arqueira', 209430, 27890],
    arq_ceifador: ['arqueira', 237320, 23406],
    arq_pesadelo: ['arqueira', 260726, 24828],
    arq_cerejeira: ['arqueira', 285554, 26098],
    arq_draconico: ['arqueira', 311652, 29576],
    arq_carrasco: ['arqueira', 341228, 23950],
    arq_cacador: ['arqueira', 365178, 23368],
    arq_carmim: ['arqueira', 388546, 23752],
    tor_arq: ['arqueira', 412298, 28588],
    fes_arq: ['arqueira', 440886, 25270],
    tem_arq: ['arqueira', 466156, 32652],
    ecl_arq: ['arqueira', 498808, 34586],
    bai_arq: ['arqueira', 533394, 21692],
    car_arq: ['arqueira', 555086, 31750],
    't:arq:1': ['arqueira', 586836, 16826],
    't:arq:2': ['arqueira', 603662, 17804],
    't:arq:3': ['arqueira', 621466, 19526],
    't:arq:4': ['arqueira', 640992, 23468],
    't:arq:5': ['arqueira', 664460, 24376],
  },
  /* id: [cor, metal, brilho, enfeite, elmo, força, cor da capa] */
  X: {
    flo_gue: ['#4c7a34', '#c08a4a', '#c8ff7a', 'folha', 'galhada', 5, '#263d1a'],
    flo_gua: ['#3f6a30', '#c08a4a', '#c8ff7a', 'folha', 'elmo', 5, '#1f3518'],
    flo_arq: ['#4f8038', '#f0c040', '#c8ff7a', 'folha', 'capuz', 5, '#27401c'],
    flo_mag: ['#4a7434', '#f0c040', '#c8ff7a', 'folha', 'chapeu', 5, '#253a1a'],
    flo_sac: ['#e6f0cc', '#f0c040', '#c8ff7a', 'folha', 'tiara', 5, '#737866'],
    flo_nec: ['#34502a', '#e8dcc0', '#c8ff7a', 'folha', 'capuz', 5, '#1a2815'],
    flo_mon: ['#5a8a3a', '#f0c040', '#c8ff7a', 'folha', 'faixa', 4, '#2d451d'],
    flo_inv: ['#3f6e3a', '#e8dcc0', '#c8ff7a', 'folha', 'galhada', 5, '#1f371d'],
    lua_gue: ['#24306a', '#dfe6f2', '#bfe0ff', 'estrela', 'alado', 5, '#121835'],
    lua_gua: ['#2a386e', '#dfe6f2', '#bfe0ff', 'estrela', 'crista', 5, '#151c37'],
    lua_arq: ['#28347a', '#dfe6f2', '#bfe0ff', 'estrela', 'capuz', 5, '#141a3d'],
    lua_mag: ['#24306a', '#dfe6f2', '#bfe0ff', 'estrela', 'chapeu', 5, '#121835'],
    lua_sac: ['#eef2ff', '#dfe6f2', '#bfe0ff', 'estrela', 'lua', 5, '#77797f'],
    lua_nec: ['#1a2148', '#dfe6f2', '#bfe0ff', 'estrela', 'capuz', 5, '#0d1024'],
    lua_mon: ['#33448e', '#dfe6f2', '#bfe0ff', 'estrela', 'faixa', 4, '#192247'],
    lua_inv: ['#3a2f7a', '#dfe6f2', '#bfe0ff', 'estrela', 'lua', 5, '#1d173d'],
    mare_gue: ['#2a7a74', '#f0c040', '#6dffc0', 'espinho', 'tricornio', 5, '#153d3a'],
    mare_gua: ['#35678a', '#e8dcc0', '#6dffc0', 'espinho', 'viking', 5, '#1a3345'],
    mare_arq: ['#8a2a44', '#f0c040', '#6dffc0', 'pena', 'tricornio', 4, '#451522'],
    mare_mag: ['#3a50a8', '#f0c040', '#6dffc0', 'cristal', 'tricornio', 5, '#1d2854'],
    mare_sac: ['#e4f6ee', '#f0c040', '#6dffc0', 'pena', 'halo', 4, '#727b77'],
    mare_nec: ['#3e3866', '#e8dcc0', '#6dffc0', 'espinho', 'capuz', 5, '#1f1c33'],
    mare_mon: ['#2e8a72', '#e8dcc0', '#6dffc0', 'dente', 'faixa', 4, '#174539'],
    mare_inv: ['#6a3884', '#e8dcc0', '#6dffc0', 'espinho', 'tricornio', 5, '#351c42'],
    gue_recruta: ['#a86a34', '#c08a4a', '#7fe0ff', null, '', 1, '#54351a'],
    gue_viking: ['#5a4a3a', '#8a94a4', '#7fe0ff', 'espinho', 'viking', 2, '#2d251d'],
    gue_samurai: ['#a82030', '#f0c040', '#7fe0ff', 'espinho', 'kabuto', 2, '#541018'],
    gue_gladiador: ['#a83a28', '#c08a4a', '#7fe0ff', 'espinho', 'crista', 2, '#541d14'],
    gue_negro: ['#34303e', '#b01c34', '#ff4a4a', 'espinho', 'elmo', 3, '#1a181f'],
    gue_dragao: ['#a82a20', '#f0c040', '#ffb03a', 'asa', 'dragao', 5, '#541510'],
    gue_prata: ['#dfe6f2', '#3a6ac8', '#7fe0ff', 'pena', 'crista', 3, '#6f7379'],
    gue_barbaro: ['#8a3a28', '#e8dcc0', '#7fe0ff', 'espinho', 'viking', 2, '#451d14'],
    gue_general: ['#4a5a5a', '#f0c040', '#7fe0ff', 'espinho', 'elmo', 3, '#252d2d'],
    gue_leao: ['#d8902a', '#f0c040', '#7fe0ff', 'chama', 'fera', 3, '#6c4815'],
    gue_azul: ['#2f6ac8', '#dfe6f2', '#7fe0ff', 'pena', 'pluma', 2, '#173564'],
    gue_centuriao: ['#c83038', '#f0c040', '#7fe0ff', 'espinho', 'crista', 3, '#64181c'],
    gue_cruzado: ['#d8dce4', '#4a9a4a', '#7fe0ff', 'pena', 'elmo', 3, '#6c6e72'],
    gue_deserto: ['#e8d4a0', '#ff8a2a', '#50e0e8', 'fio', 'turbante', 2, '#746a50'],
    gue_trovao: ['#e4eaf8', '#5a8ae0', '#8af0ff', 'raio', 'chifres', 5, '#2a3a70'],
    gue_rei: ['#a8223a', '#f0c040', '#ff7a8a', 'pena', 'coroa', 5, '#54111d'],
    gue_divino: ['#fff4dc', '#f0c040', '#fff0a0', 'pena', 'alado', 5, '#7f7a6e'],
    gue_sombrio: ['#352a4e', '#7a4ac0', '#b85cff', 'gomo', 'chifres', 5, '#1a1527'],
    tor_gue: ['#3a4590', '#f4cf6a', '#6af0ff', 'estrela', 'alado', 5, '#20265a'],
    fes_gue: ['#c83050', '#ffd24a', '#fff0a0', 'pena', 'crista', 5, '#4a1424'],
    tem_gue: ['#2a6a66', '#d89a4a', '#7af0ff', 'dente', 'elmo', 5, '#3a2418'],
    ecl_gue: ['#241c22', '#ff9a2a', '#ffb84a', 'chama', 'elmo', 5, '#120c10'],
    bai_gue: ['#7ab0e8', '#eef6ff', '#c0f0ff', 'cristal', 'elmo', 5, '#2a4a7a'],
    car_gue: ['#2ab04a', '#ffe03a', '#ff6ae0', 'pena', 'cocar', 5, '#6a1c9a'],
    't:gue:1': ['#a87a4a', '#d8b27a', '#9af08a', 'espinho', 'elmo', 1, '#4a3a2a'],
    't:gue:2': ['#a8bcdc', '#4a6cb4', '#6ac0ff', 'pena', 'elmo', 2, '#2c3352'],
    't:gue:3': ['#5a4a86', '#a884e0', '#d08aff', 'cristal', 'elmo', 3, '#241c38'],
    't:gue:4': ['#f4c04a', '#fff0c0', '#ffe06a', 'pena', 'elmo', 4, '#7a2a1c'],
    't:gue:5': ['#3a2230', '#c01f38', '#ff4a62', 'espinho', 'elmo', 5, '#1c1218'],
    gua_fortaleza: ['#f8f2e2', '#e8b840', '#ffe884', 'pena', 'alado', 5, '#8a6a3a'],
    gua_astral: ['#c4d2ec', '#5a7ad0', '#96dcff', 'estrela', 'crista', 5, '#2a3460'],
    gua_sol: ['#fff0c8', '#f0a828', '#ffe070', 'raio', 'alado', 5, '#8a4a1a'],
    gua_aurora: ['#f8ecec', '#e888b8', '#ffc0e0', 'pena', 'alado', 5, '#8a5a78'],
    gua_vazio: ['#4c4666', '#8a5ae0', '#b85cff', 'cristal', 'chifres', 5, '#1a1628'],
    gua_baluarte: ['#40605c', '#8ac8b0', '#46ffa8', 'gomo', 'cranio', 5, '#182422'],
    gua_pesadelo: ['#4a4058', '#7a3ab0', '#c060ff', 'gomo', 'cranio', 5, '#1a1424'],
    gua_abismo: ['#3e5660', '#2a9ab0', '#4affc0', 'onda', 'chifres', 5, '#142028'],
    gua_santificado: ['#b0a8b4', '#b82838', '#ff3a44', 'pena', 'crista', 5, '#3a2a30'],
    gua_carmesim: ['#524448', '#e8502a', '#ff5a2a', 'chama', 'chifres', 5, '#241a1c'],
    gua_cavaleiro: ['#5a565e', '#b81c2c', '#ff3a40', 'espinho', 'chifres', 5, '#221a1e'],
    gua_monarca: ['#8c2a30', '#f0b040', '#ff4a3a', 'espinho', 'coroa', 5, '#3a141a'],
    tor_gua: ['#3a4590', '#f4cf6a', '#6af0ff', 'estrela', 'alado', 5, '#20265a'],
    fes_gua: ['#c83050', '#ffd24a', '#fff0a0', 'pena', 'crista', 5, '#4a1424'],
    tem_gua: ['#2a6a66', '#d89a4a', '#7af0ff', 'dente', 'elmo', 5, '#3a2418'],
    ecl_gua: ['#241c22', '#ff9a2a', '#ffb84a', 'chama', 'elmo', 5, '#120c10'],
    bai_gua: ['#7ab0e8', '#eef6ff', '#c0f0ff', 'cristal', 'elmo', 5, '#2a4a7a'],
    car_gua: ['#2ab04a', '#ffe03a', '#ff6ae0', 'pena', 'cocar', 5, '#6a1c9a'],
    't:gua:1': ['#a87a4a', '#d8b27a', '#9af08a', 'espinho', 'elmo', 1, '#4a3a2a'],
    't:gua:2': ['#a8bcdc', '#4a6cb4', '#6ac0ff', 'pena', 'elmo', 2, '#2c3352'],
    't:gua:3': ['#5a4a86', '#a884e0', '#d08aff', 'cristal', 'elmo', 3, '#241c38'],
    't:gua:4': ['#f4c04a', '#fff0c0', '#ffe06a', 'pena', 'elmo', 4, '#7a2a1c'],
    't:gua:5': ['#3a2230', '#c01f38', '#ff4a62', 'espinho', 'elmo', 5, '#1c1218'],
    mag_solar: ['#fff0d0', '#ffc040', '#ffe884', 'raio', 'halo', 5, '#8a5a1a'],
    mag_cosmico: ['#2c3c94', '#e8c870', '#9adcff', 'estrela', 'coroa', 5, '#141a48'],
    mag_julgamento: ['#fff2d2', '#d8a83a', '#ffe884', 'pena', 'alado', 5, '#6a4a2a'],
    mag_trovao: ['#e4eaf8', '#5a8ae0', '#8af0ff', 'raio', 'chifres', 5, '#2a3a70'],
    mag_vazio: ['#4c4666', '#8a5ae0', '#b85cff', 'cristal', 'chifres', 5, '#1a1628'],
    mag_abissal: ['#48564e', '#2a8a6a', '#46ffa4', 'gomo', 'capuz', 5, '#18221e'],
    mag_pesadelo: ['#4a4058', '#7a3ab0', '#c060ff', 'gomo', 'cranio', 5, '#1a1424'],
    mag_peste: ['#4a5a4c', '#8ab03a', '#7aff3a', 'gomo', 'corvo', 5, '#222a20'],
    mag_alquimista: ['#6c6672', '#c03a44', '#ff3a44', 'fio', 'tiara', 5, '#2a2228'],
    mag_carmesim: ['#524448', '#e8502a', '#ff5a2a', 'chama', 'chifres', 5, '#241a1c'],
    mag_ceifador: ['#5a565e', '#a02028', '#ff3a34', 'espinho', 'elmo', 5, '#1c181c'],
    mag_vampiro: ['#54484e', '#b01c34', '#ff3a48', 'asa', 'coroa', 5, '#1e1418'],
    tor_mag: ['#3a4590', '#f4cf6a', '#6af0ff', 'estrela', 'chapeu', 5, '#20265a'],
    fes_mag: ['#c83050', '#ffd24a', '#fff0a0', 'pena', 'chapeu', 5, '#4a1424'],
    tem_mag: ['#2a6a66', '#d89a4a', '#7af0ff', 'dente', 'chapeu', 5, '#3a2418'],
    ecl_mag: ['#241c22', '#ff9a2a', '#ffb84a', 'chama', 'halo', 5, '#120c10'],
    bai_mag: ['#7ab0e8', '#eef6ff', '#c0f0ff', 'cristal', 'chapeu', 5, '#2a4a7a'],
    car_mag: ['#2ab04a', '#ffe03a', '#ff6ae0', 'pena', 'cocar', 5, '#6a1c9a'],
    't:mag:1': ['#a87a4a', '#d8b27a', '#9af08a', 'espinho', 'chapeu', 1, '#4a3a2a'],
    't:mag:2': ['#a8bcdc', '#4a6cb4', '#6ac0ff', 'pena', 'chapeu', 2, '#2c3352'],
    't:mag:3': ['#5a4a86', '#a884e0', '#d08aff', 'cristal', 'chapeu', 3, '#241c38'],
    't:mag:4': ['#f4c04a', '#fff0c0', '#ffe06a', 'pena', 'chapeu', 4, '#7a2a1c'],
    't:mag:5': ['#3a2230', '#c01f38', '#ff4a62', 'espinho', 'chapeu', 5, '#1c1218'],
    sac_luz: ['#fff6e0', '#f0c860', '#ffe884', 'pena', 'halo', 5, '#a8884a'],
    sac_vida: ['#d8f0dc', '#5ac06a', '#a8ffb0', 'folha', 'galhada', 5, '#4a6a3a'],
    sac_alvorada: ['#fff0e8', '#ffa8c8', '#ffd0e8', 'pena', 'coroa', 5, '#a86a7a'],
    sac_aguas: ['#d4f0f4', '#3aa8d0', '#7aeaff', 'onda', 'coroa', 5, '#2a5a7a'],
    sac_penumbra: ['#565068', '#9a6ae0', '#b86aff', 'cristal', 'tiara', 5, '#1e1a2a'],
    sac_ceifavida: ['#4c5c5a', '#2aa88a', '#46ffc4', 'espinho', 'capuz', 5, '#1a2422'],
    sac_eclipse: ['#3c3660', '#d8b8ff', '#b07aff', 'estrela', 'lua', 5, '#16122a'],
    sac_ceifalma: ['#3e4e48', '#7ae0b0', '#4affa8', 'gomo', 'capuz', 5, '#161e1a'],
    sac_sangue: ['#5c5058', '#c02838', '#ff3a44', 'espinho', 'capuz', 5, '#241a1e'],
    sac_alqsangue: ['#54444a', '#e0503a', '#ff4a3a', 'fio', 'chifres', 5, '#221a1a'],
    sac_santificada: ['#a8a4b4', '#c82c40', '#ff3a48', 'pena', 'coroa', 5, '#3a2a30'],
    sac_vital: ['#8a8894', '#d83a48', '#ff4a4a', 'folha', 'tiara', 5, '#3a3038'],
    tor_sac: ['#3a4590', '#f4cf6a', '#6af0ff', 'estrela', 'coroa', 5, '#20265a'],
    fes_sac: ['#c83050', '#ffd24a', '#fff0a0', 'pena', 'pluma', 5, '#4a1424'],
    tem_sac: ['#2a6a66', '#d89a4a', '#7af0ff', 'dente', 'engrenagem', 5, '#3a2418'],
    ecl_sac: ['#241c22', '#ff9a2a', '#ffb84a', 'chama', 'halo', 5, '#120c10'],
    bai_sac: ['#7ab0e8', '#eef6ff', '#c0f0ff', 'cristal', 'cristal', 5, '#2a4a7a'],
    car_sac: ['#2ab04a', '#ffe03a', '#ff6ae0', 'pena', 'cocar', 5, '#6a1c9a'],
    't:sac:1': ['#a87a4a', '#d8b27a', '#9af08a', 'espinho', 'tiara', 1, '#4a3a2a'],
    't:sac:2': ['#a8bcdc', '#4a6cb4', '#6ac0ff', 'pena', 'tiara', 2, '#2c3352'],
    't:sac:3': ['#5a4a86', '#a884e0', '#d08aff', 'cristal', 'tiara', 3, '#241c38'],
    't:sac:4': ['#f4c04a', '#fff0c0', '#ffe06a', 'pena', 'halo', 4, '#7a2a1c'],
    't:sac:5': ['#3a2230', '#c01f38', '#ff4a62', 'espinho', 'halo', 5, '#1c1218'],
    nec_coveiro: ['#5a5448', '#8a94a4', '#7fe0ff', null, 'aba', 1, '#2d2a24'],
    nec_vampiro: ['#54484e', '#b01c34', '#ff3a48', 'asa', 'coroa', 5, '#1e1418'],
    nec_peste: ['#4a5a4c', '#8ab03a', '#7aff3a', 'gomo', 'corvo', 5, '#222a20'],
    nec_xama: ['#6a4a34', '#e8dcc0', '#8affc0', 'espinho', 'cranio', 3, '#35251a'],
    nec_ceifador: ['#5a565e', '#a02028', '#ff3a34', 'espinho', 'elmo', 5, '#1c181c'],
    nec_lich: ['#2c3a5a', '#4ac8d8', '#7affe0', 'cristal', 'lich', 5, '#161d2d'],
    nec_corvos: ['#2a2834', '#b01c34', '#ff5a6a', 'pena', 'corvo', 3, '#15141a'],
    nec_rosa: ['#6a1c3a', '#f29ac0', '#ff7aa8', 'folha', 'tiara', 3, '#350e1d'],
    nec_alquimia: ['#34422a', '#4a9a4a', '#a8ff4a', 'fio', 'capuz', 2, '#1a2115'],
    nec_viuva: ['#a01c2c', '#2e2836', '#ff5a5a', 'gomo', 'tiara', 3, '#500e16'],
    nec_esquecido: ['#5a5034', '#f0c040', '#9affc0', 'espinho', 'coroa', 3, '#2d281a'],
    nec_sussurro: ['#1f4a34', '#4a9a4a', '#7affb0', 'gomo', 'capuz', 2, '#0f251a'],
    nec_almas: ['#34425a', '#4ac8d8', '#8ae0ff', 'gomo', 'aba', 3, '#1a212d'],
    nec_gala: ['#2a2430', '#f29ac0', '#d08aff', 'pena', 'cartola', 3, '#151218'],
    nec_ouro: ['#6a4a14', '#f0c040', '#ffe04a', 'espinho', 'capuz', 3, '#35250a'],
    nec_fantasma: ['#4a7ac0', '#dfe6f2', '#9ae8ff', 'gomo', 'capuz', 5, '#253d60'],
    nec_divino: ['#f4f4fc', '#dfe6f2', '#9ae4ff', 'pena', 'halo', 5, '#7a7a7e'],
    nec_sombrio: ['#4a3a68', '#e8dcc0', '#b85cff', 'espinho', 'cranio', 5, '#251d34'],
    tor_nec: ['#3a4590', '#f4cf6a', '#6af0ff', 'estrela', 'capuz', 5, '#20265a'],
    fes_nec: ['#c83050', '#ffd24a', '#fff0a0', 'pena', 'capuz', 5, '#4a1424'],
    tem_nec: ['#2a6a66', '#d89a4a', '#7af0ff', 'dente', 'capuz', 5, '#3a2418'],
    ecl_nec: ['#241c22', '#ff9a2a', '#ffb84a', 'chama', 'halo', 5, '#120c10'],
    bai_nec: ['#7ab0e8', '#eef6ff', '#c0f0ff', 'cristal', 'capuz', 5, '#2a4a7a'],
    car_nec: ['#2ab04a', '#ffe03a', '#ff6ae0', 'pena', 'cocar', 5, '#6a1c9a'],
    't:nec:1': ['#a87a4a', '#d8b27a', '#9af08a', 'espinho', 'capuz', 1, '#4a3a2a'],
    't:nec:2': ['#a8bcdc', '#4a6cb4', '#6ac0ff', 'pena', 'capuz', 2, '#2c3352'],
    't:nec:3': ['#5a4a86', '#a884e0', '#d08aff', 'cristal', 'capuz', 3, '#241c38'],
    't:nec:4': ['#f4c04a', '#fff0c0', '#ffe06a', 'pena', 'capuz', 4, '#7a2a1c'],
    't:nec:5': ['#3a2230', '#c01f38', '#ff4a62', 'espinho', 'capuz', 5, '#1c1218'],
    mon_andarilho: ['#8a6a44', '#c08a4a', '#7fe0ff', null, 'kasa', 1, '#453522'],
    mon_mestre: ['#e87a2a', '#f0c040', '#ffe08a', null, 'faixa', 2, '#743d15'],
    mon_ninja: ['#2a2a38', '#b01c34', '#7fe0ff', 'espinho', 'ninja', 2, '#15151c'],
    mon_deserto: ['#e8d8b0', '#4ac8d8', '#50e0e8', 'fio', 'turbante', 2, '#746c58'],
    mon_tigre: ['#e8882a', '#2e2836', '#ffd060', 'espinho', 'fera', 3, '#744415'],
    mon_celestial: ['#f4f8ff', '#4ac8d8', '#8af0ff', 'onda', 'tiara', 5, '#7a7c7f'],
    mon_jade: ['#2a9a6a', '#f0c040', '#8affc0', 'asa', 'dragao', 3, '#154d35'],
    mon_lobo: ['#5a6478', '#dfe6f2', '#7fe0ff', 'espinho', 'fera', 3, '#2d323c'],
    mon_fogo: ['#d84a1e', '#f0c040', '#ffb03a', 'chama', 'faixa', 3, '#6c250f'],
    mon_lotus: ['#f0a0c0', '#dfe6f2', '#ffc0d8', 'folha', 'tiara', 3, '#785060'],
    mon_nevoa: ['#7a8494', '#dfe6f2', '#d8f0ff', 'fio', 'kasa', 2, '#3d424a'],
    mon_ronin: ['#7a2028', '#2e2836', '#7fe0ff', 'espinho', 'kasa', 2, '#3d1014'],
    mon_garca: ['#f4f4f8', '#b01c34', '#7fe0ff', 'pena', 'faixa', 3, '#7a7a7c'],
    mon_trovao: ['#e4eaf8', '#5a8ae0', '#8af0ff', 'raio', 'chifres', 5, '#2a3a70'],
    mon_mestre2: ['#f0ead8', '#7a4ac0', '#e0b0ff', 'pena', 'coroa', 3, '#78756c'],
    mon_urso: ['#7a4a2a', '#c08a4a', '#7fe0ff', 'espinho', 'fera', 3, '#3d2515'],
    mon_divino: ['#fff8e8', '#f0c040', '#fff0a0', 'pena', 'halo', 5, '#7f7c74'],
    mon_sombrio: ['#3a2a5a', '#7a4ac0', '#b85cff', 'gomo', 'ninja', 5, '#1d152d'],
    tor_mon: ['#3a4590', '#f4cf6a', '#6af0ff', 'estrela', 'coroa', 5, '#20265a'],
    fes_mon: ['#c83050', '#ffd24a', '#fff0a0', 'pena', 'pluma', 5, '#4a1424'],
    tem_mon: ['#2a6a66', '#d89a4a', '#7af0ff', 'dente', 'engrenagem', 5, '#3a2418'],
    ecl_mon: ['#241c22', '#ff9a2a', '#ffb84a', 'chama', 'halo', 5, '#120c10'],
    bai_mon: ['#7ab0e8', '#eef6ff', '#c0f0ff', 'cristal', 'cristal', 5, '#2a4a7a'],
    car_mon: ['#2ab04a', '#ffe03a', '#ff6ae0', 'pena', 'cocar', 5, '#6a1c9a'],
    't:mon:1': ['#a87a4a', '#d8b27a', '#9af08a', 'espinho', 'faixa', 1, '#4a3a2a'],
    't:mon:2': ['#a8bcdc', '#4a6cb4', '#6ac0ff', 'pena', 'faixa', 2, '#2c3352'],
    't:mon:3': ['#5a4a86', '#a884e0', '#d08aff', 'cristal', 'faixa', 3, '#241c38'],
    't:mon:4': ['#f4c04a', '#fff0c0', '#ffe06a', 'pena', 'faixa', 4, '#7a2a1c'],
    't:mon:5': ['#3a2230', '#c01f38', '#ff4a62', 'espinho', 'faixa', 5, '#1c1218'],
    inv_estudioso: ['#7a5a8a', '#c08a4a', '#7fe0ff', null, '', 1, '#3d2d45'],
    inv_domador: ['#7a5030', '#e8dcc0', '#ffd060', 'espinho', 'fera', 2, '#3d2818'],
    inv_cristal: ['#7a4ab8', '#f29ac0', '#e08aff', 'cristal', 'cristal', 3, '#3d255c'],
    inv_abismo: ['#3e5660', '#2a9ab0', '#4affc0', 'onda', 'chifres', 5, '#142028'],
    inv_tecela: ['#26346e', '#f0c040', '#fff2b0', 'estrela', 'capuz', 3, '#131a37'],
    inv_portais: ['#3a1e7a', '#4ac8d8', '#7af0ff', 'cristal', 'coroa', 5, '#1d0f3d'],
    inv_serpente: ['#2a7a4a', '#f29ac0', '#a8ff6a', 'gomo', 'turbante', 3, '#153d25'],
    inv_danca: ['#e84a8a', '#f0c040', '#ffb0f0', 'fio', 'tiara', 3, '#742545'],
    inv_raposa: ['#f4ece0', '#ff8a2a', '#8ad8ff', 'chama', 'fera', 3, '#7a7670'],
    inv_coruja: ['#7a5a34', '#f0c040', '#ffe04a', 'pena', 'coruja', 3, '#3d2d1a'],
    inv_druida: ['#2f6a8a', '#4ac8d8', '#8af0ff', 'folha', 'galhada', 3, '#173545'],
    inv_golem: ['#7a766c', '#c08a4a', '#ffb85a', 'roca', 'elmo', 3, '#3d3b36'],
    inv_fada: ['#7ac83a', '#f29ac0', '#d8ffa0', 'folha', 'tiara', 3, '#3d641d'],
    inv_dragoes: ['#5a2a20', '#ff8a2a', '#ff9a3a', 'asa', 'dragao', 5, '#2d1510'],
    inv_ilhas: ['#1fa89a', '#ff8a2a', '#8afff0', 'pena', 'cocar', 3, '#0f544d'],
    inv_runas: ['#5a4a9a', '#8a94a4', '#c08aff', 'fio', 'aba', 2, '#2d254d'],
    inv_divino: ['#fffaf0', '#f0c040', '#fff0a0', 'pena', 'halo', 5, '#7f7d78'],
    inv_sombrio: ['#30243e', '#e8dcc0', '#b85cff', 'gomo', 'cranio', 5, '#18121f'],
    tor_inv: ['#3a4590', '#f4cf6a', '#6af0ff', 'estrela', 'coroa', 5, '#20265a'],
    fes_inv: ['#c83050', '#ffd24a', '#fff0a0', 'pena', 'pluma', 5, '#4a1424'],
    tem_inv: ['#2a6a66', '#d89a4a', '#7af0ff', 'dente', 'engrenagem', 5, '#3a2418'],
    ecl_inv: ['#241c22', '#ff9a2a', '#ffb84a', 'chama', 'halo', 5, '#120c10'],
    bai_inv: ['#7ab0e8', '#eef6ff', '#c0f0ff', 'cristal', 'cristal', 5, '#2a4a7a'],
    car_inv: ['#2ab04a', '#ffe03a', '#ff6ae0', 'pena', 'cocar', 5, '#6a1c9a'],
    't:inv:1': ['#a87a4a', '#d8b27a', '#9af08a', 'espinho', 'galhada', 1, '#4a3a2a'],
    't:inv:2': ['#a8bcdc', '#4a6cb4', '#6ac0ff', 'pena', 'galhada', 2, '#2c3352'],
    't:inv:3': ['#5a4a86', '#a884e0', '#d08aff', 'cristal', 'galhada', 3, '#241c38'],
    't:inv:4': ['#f4c04a', '#fff0c0', '#ffe06a', 'pena', 'chifres', 4, '#7a2a1c'],
    't:inv:5': ['#3a2230', '#c01f38', '#ff4a62', 'espinho', 'chifres', 5, '#1c1218'],
    arq_celestial: ['#f4f4fc', '#f0c040', '#fff0a0', 'pena', 'alado', 5, '#7a7a7e'],
    arq_fenixsagrada: ['#e07a24', '#f0c040', '#ffb02a', 'chama', 'cocar', 5, '#703d12'],
    arq_tempestade: ['#2c56bc', '#dfe6f2', '#8af4ff', 'raio', 'alado', 5, '#162b5e'],
    arq_estelar: ['#27307a', '#f0c040', '#fff0a8', 'estrela', 'capuz', 5, '#13183d'],
    arq_inverno: ['#cfe4f8', '#4ac8d8', '#8ae4ff', 'cristal', 'cristal', 5, '#67727c'],
    arq_faraonico: ['#1f4aa0', '#f0c040', '#5af0e0', 'pena', 'turbante', 5, '#0f2550'],
    arq_feerico: ['#4a9a34', '#f0c040', '#c8ffb0', 'folha', 'galhada', 5, '#254d1a'],
    arq_alfa: ['#dde4ee', '#8a94a4', '#6ad4ff', 'espinho', 'fera', 5, '#6e7277'],
    arq_senhor: ['#33284a', '#7a4ac0', '#b45cff', 'gomo', 'chifres', 5, '#191425'],
    arq_ceifador: ['#1c4038', '#4ac8d8', '#3affa8', 'espinho', 'capuz', 5, '#0e201c'],
    arq_pesadelo: ['#3c3454', '#7a4ac0', '#b04cff', 'espinho', 'cranio', 5, '#1e1a2a'],
    arq_cerejeira: ['#b02440', '#f0c040', '#ff9ac4', 'folha', 'kabuto', 5, '#581220'],
    arq_draconico: ['#a42c1c', '#f0c040', '#ffd23a', 'asa', 'dragao', 5, '#52160e'],
    arq_carrasco: ['#8c1a1e', '#8a94a4', '#ff4a2e', 'espinho', 'elmo', 5, '#460d0f'],
    arq_cacador: ['#7a1622', '#2e2836', '#ff3a34', 'espinho', 'ninja', 5, '#3d0b11'],
    arq_carmim: ['#6c6c7c', '#b01c34', '#ff3a44', 'espinho', 'coroa', 5, '#36363e'],
    tor_arq: ['#3a4590', '#f4cf6a', '#6af0ff', 'estrela', 'coroa', 5, '#20265a'],
    fes_arq: ['#c83050', '#ffd24a', '#fff0a0', 'pena', 'pluma', 5, '#4a1424'],
    tem_arq: ['#2a6a66', '#d89a4a', '#7af0ff', 'dente', 'engrenagem', 5, '#3a2418'],
    ecl_arq: ['#241c22', '#ff9a2a', '#ffb84a', 'chama', 'halo', 5, '#120c10'],
    bai_arq: ['#7ab0e8', '#eef6ff', '#c0f0ff', 'cristal', 'cristal', 5, '#2a4a7a'],
    car_arq: ['#2ab04a', '#ffe03a', '#ff6ae0', 'pena', 'cocar', 5, '#6a1c9a'],
    't:arq:1': ['#a87a4a', '#d8b27a', '#9af08a', 'espinho', 'pluma', 1, '#4a3a2a'],
    't:arq:2': ['#a8bcdc', '#4a6cb4', '#6ac0ff', 'pena', 'pluma', 2, '#2c3352'],
    't:arq:3': ['#5a4a86', '#a884e0', '#d08aff', 'cristal', 'capuz', 3, '#241c38'],
    't:arq:4': ['#f4c04a', '#fff0c0', '#ffe06a', 'pena', 'capuz', 4, '#7a2a1c'],
    't:arq:5': ['#3a2230', '#c01f38', '#ff4a62', 'espinho', 'alado', 5, '#1c1218'],
  },
  /* quanto a cabeça e o peito andam em cada quadro: [cabeça x, y, peito x, y] em pixels do sprite */
  O: {
    wa0: [
      [0.0, 0.0, 0.0, 0.0],
      [0.0, -0.1, 0.0, -0.1],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, 1.0, 0.0, 1.0],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, -0.1, 0.0, -0.1],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, 1.0, 0.0, 1.0],
      [0.0, 0.4, 0.0, 0.4],
    ],
    wa1: [
      [0.0, 0.0, 0.0, 0.0],
      [0.0, -0.1, 0.0, -0.1],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, 1.0, 0.0, 1.0],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, -0.1, 0.0, -0.1],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, 1.0, 0.0, 1.0],
      [0.0, 0.4, 0.0, 0.4],
    ],
    wa2: [
      [0.0, 0.0, 0.0, 0.0],
      [0.0, -0.1, 0.0, -0.1],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, 1.0, 0.0, 1.0],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, -0.1, 0.0, -0.1],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, 1.0, 0.0, 1.0],
      [0.0, 0.4, 0.0, 0.4],
    ],
    wa3: [
      [0.0, 0.0, 0.0, 0.0],
      [0.0, -0.1, 0.0, -0.1],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, 1.0, 0.0, 1.0],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, -0.1, 0.0, -0.1],
      [0.0, 0.4, 0.0, 0.4],
      [0.0, 1.0, 0.0, 1.0],
      [0.0, 0.4, 0.0, 0.4],
    ],
    sl0: [
      [0.0, 0.2, 0.0, 0.2],
      [0.1, -0.2, -0.0, 0.1],
      [0.2, -0.3, 0.0, 0.0],
      [0.3, 0.7, 0.1, 0.3],
      [0.7, 0.8, 0.2, 0.3],
      [0.1, 0.3, 0.0, 0.2],
    ],
    sl1: [
      [0.0, 0.2, 0.0, 0.2],
      [-0.1, 0.5, 0.0, 0.2],
      [-0.2, 0.6, -0.0, 0.3],
      [-0.3, -0.3, -0.1, 0.1],
      [-0.7, -0.3, -0.2, 0.1],
      [-0.1, 0.0, -0.0, 0.1],
    ],
    sl2: [
      [0.0, 0.2, 0.0, 0.2],
      [0.6, 0.2, 0.2, 0.2],
      [0.9, 0.3, 0.2, 0.2],
      [-0.9, 0.3, -0.2, 0.2],
      [-1.1, 0.6, -0.3, 0.3],
      [-0.3, 0.2, -0.1, 0.2],
    ],
    sl3: [
      [0.0, 0.2, 0.0, 0.2],
      [-0.6, 0.1, -0.2, 0.2],
      [-0.9, 0.0, -0.2, 0.2],
      [0.9, 0.1, 0.2, 0.1],
      [1.1, -0.1, 0.3, 0.1],
      [0.3, 0.1, 0.1, 0.2],
    ],
    ca0: [
      [0.0, 0.0, 0.0, 0.0],
      [0.0, -0.2, 0.0, -0.1],
      [0.0, -0.4, 0.0, -0.1],
      [0.0, -0.6, 0.0, -0.2],
      [0.0, -0.6, 0.0, -0.2],
      [0.0, -0.4, 0.0, -0.1],
      [0.0, -0.2, 0.0, -0.0],
    ],
    ca1: [
      [0.0, 0.0, 0.0, 0.0],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.4, -0.0, 0.1],
      [-0.0, 0.6, -0.0, 0.2],
      [-0.0, 0.6, -0.0, 0.2],
      [-0.0, 0.4, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.0],
    ],
    ca2: [
      [0.0, 0.0, 0.0, 0.0],
      [0.4, -0.0, 0.1, -0.0],
      [0.9, 0.0, 0.2, -0.0],
      [1.3, 0.0, 0.3, -0.0],
      [1.3, 0.0, 0.3, -0.0],
      [0.9, 0.0, 0.2, -0.0],
      [0.4, -0.0, 0.1, -0.0],
    ],
    ca3: [
      [0.0, 0.0, 0.0, 0.0],
      [-0.4, -0.0, -0.1, -0.0],
      [-0.9, 0.0, -0.2, -0.0],
      [-1.3, 0.0, -0.3, -0.0],
      [-1.3, 0.0, -0.3, -0.0],
      [-0.9, 0.0, -0.2, -0.0],
      [-0.4, -0.0, -0.1, -0.0],
    ],
    sh0: [
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
      [-0.1, 0.1, -0.0, 0.1],
    ],
    sh1: [
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
      [0.1, 0.1, 0.0, 0.1],
    ],
    sh2: [
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
      [0.0, 0.1, 0.0, 0.1],
    ],
    sh3: [
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
      [-0.0, 0.2, -0.0, 0.1],
    ],
  },
};
/* os trajes que eram um arquivo cada, juntados por classe */
Object.assign(PACOTE, {
  'trajes/gue_dragao': ['p88_guerreiro', 0, 65708],
  'trajes/gue_gladiador': ['p88_guerreiro', 65708, 43544],
  'trajes/gue_negro': ['p88_guerreiro', 109252, 51042],
  'trajes/gue_recruta': ['p88_guerreiro', 160294, 27134],
  'trajes/gue_samurai': ['p88_guerreiro', 187428, 49098],
  'trajes/gue_viking': ['p88_guerreiro', 236526, 47918],
  'trajes/gua_anao': ['p88_guardiao', 0, 46902],
  'trajes/gua_cristal': ['p88_guardiao', 46902, 52788],
  'trajes/gua_imperial': ['p88_guardiao', 99690, 49574],
  'trajes/gua_templario': ['p88_guardiao', 149264, 46154],
  'trajes/gua_vigia': ['p88_guardiao', 195418, 40956],
  'trajes/arq_batedora': ['p88_arqueira', 0, 30806],
  'trajes/arq_falcoeira': ['p88_arqueira', 30806, 49470],
  'trajes/arq_neve': ['p88_arqueira', 80276, 45678],
  'trajes/arq_noite': ['p88_arqueira', 125954, 55714],
  'trajes/arq_pirata': ['p88_arqueira', 181668, 47312],
  'trajes/mag_astronomo': ['p88_mago', 0, 61756],
  'trajes/mag_gelo': ['p88_mago', 61756, 46948],
  'trajes/mag_piromante': ['p88_mago', 108704, 47732],
  'trajes/mag_real': ['p88_mago', 156436, 50678],
  'trajes/sac_druida': ['p88_sacerdotisa', 0, 40350],
  'trajes/sac_lua': ['p88_sacerdotisa', 40350, 53432],
  'trajes/sac_novica': ['p88_sacerdotisa', 93782, 37888],
  'trajes/sac_oraculo': ['p88_sacerdotisa', 131670, 41928],
  'trajes/sac_serafim': ['p88_sacerdotisa', 173598, 64894],
  'trajes/sac_sol': ['p88_sacerdotisa', 238492, 42834],
  'trajes/nec_ceifador': ['p88_necromante', 0, 54258],
  'trajes/nec_coveiro': ['p88_necromante', 54258, 38138],
  'trajes/nec_lich': ['p88_necromante', 92396, 69076],
  'trajes/nec_peste': ['p88_necromante', 161472, 47700],
  'trajes/nec_vampiro': ['p88_necromante', 209172, 40812],
  'trajes/nec_xama': ['p88_necromante', 249984, 44590],
  'trajes/mon_andarilho': ['p88_monge', 0, 41646],
  'trajes/mon_celestial': ['p88_monge', 41646, 61814],
  'trajes/mon_deserto': ['p88_monge', 103460, 44386],
  'trajes/mon_mestre': ['p88_monge', 147846, 36404],
  'trajes/mon_ninja': ['p88_monge', 184250, 41454],
  'trajes/mon_tigre': ['p88_monge', 225704, 40174],
  'trajes/inv_abismo': ['p88_invocador', 0, 53410],
  'trajes/inv_cristal': ['p88_invocador', 53410, 57002],
  'trajes/inv_domador': ['p88_invocador', 110412, 45084],
  'trajes/inv_estudioso': ['p88_invocador', 155496, 35752],
  'trajes/inv_portais': ['p88_invocador', 191248, 69632],
  'trajes/inv_tecela': ['p88_invocador', 260880, 48926],
});
for (const k in HD88.P) PACOTE['hd/' + k] = ['hd_' + HD88.P[k][0], HD88.P[k][1], HD88.P[k][2]];
const PRE88 = {
    guerreiro: 'gue',
    guardiao: 'gua',
    mago: 'mag',
    sacerdotisa: 'sac',
    necromante: 'nec',
    monge: 'mon',
    invocador: 'inv',
    arqueira: 'arq',
  },
  CAPA88 = { t: 0 };
/* pano da capa: a cor escura do traje, mais viva; se ela for cinza, puxa a cor do metal */
const pano88 = (h, m) => {
  const sat = c => (Math.max(...c) - Math.min(...c)) / (Math.max(...c) + 1);
  let c = hexRGB(h);
  const q = hexRGB(m);
  if (sat(c) < 0.34 && sat(q) > sat(c)) c = q.map(v => v * 0.5);
  const k = Math.min(2.2, 132 / Math.max(...c));
  c = c.map(v => v * k);
  const g = (c[0] + c[1] + c[2]) / 3;
  return `rgb(${c.map(v => clamp(g + (v - g) * 1.25, 0, 255) | 0)})`;
};
/* qual peça esta aparência usa: id do traje, da raridade, ou nada */
function hdDe(cls, look, ar) {
  if (!look || !PRE88[cls]) return null;
  const t = look.of && TRAJE[look.of];
  if (t && t.cls === cls) return HD88.X[t.id] ? t.id : null;
  const n = clamp(ar | 0, cls === 'arqueira' ? 1 : 0, 5);
  return n >= 1 && !look.npcArma ? `t:${PRE88[cls]}:${n}` : null;
}
const elmo88 = (look, tj) => (tj ? !look.ofSem && !look.cosHat : look.hat !== false && !look.cosHat);
/* a folha do herói sai sem o chapéu antigo quando o elmo novo vai por cima (look.js pergunta aqui) */
function hdTemElmo(cls, look) {
  const t = look.of && TRAJE[look.of];
  return !!(t && t.cls === cls && PRE88[cls] && !look.npcArma && HD88.X[t.id] && HD88.X[t.id][4]);
}
/* imagem pronta: { im, luz, bri }. A tintura do traje vale aqui também */
function hdFolha(id, tin) {
  if (!PACOTE['hd/' + id]) return null;
  const k = id + '|' + (tin | 0);
  let q = HD88.C.get(k);
  if (q) {
    HD88.C.delete(k);
    HD88.C.set(k, q);
    return q.im ? q : null;
  }
  q = {};
  HD88.C.set(k, q);
  if (HD88.C.size > 36) HD88.C.delete(HD88.C.keys().next().value);
  pedaco('hd/' + id)
    .then(b => createImageBitmap(b))
    .then(async im => {
      const G = HD88.G,
        mk = (w, h) => {
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          return c;
        },
        a = mk(G * 6, G),
        g = a.getContext('2d', { willReadFrequently: !!TINTAS[tin | 0] }),
        l = mk(G * 3, G / 2);
      g.drawImage(im, 0, 0);
      l.getContext('2d').drawImage(im, 0, -G);
      if (TINTAS[tin | 0]) {
        let dom = null;
        for (const [c, w, h] of [
          [a, G * 6, G],
          [l, G * 3, G / 2],
        ]) {
          const z = c.getContext('2d'),
            d = z.getImageData(0, 0, w, h);
          dom = tingeTraje(d.data, TINTAS[tin | 0], dom);
          z.putImageData(d, 0, 0);
          await new Promise(r => setTimeout(r, 0));
        }
      }
      const bl = mk(G * 3, G / 2),
        bg = bl.getContext('2d');
      bg.globalCompositeOperation = 'lighter';
      if ('filter' in bg) bg.filter = 'blur(4px)';
      bg.drawImage(l, 0, 0);
      bg.drawImage(l, 0, 0);
      if ('filter' in bg) bg.filter = 'blur(1.4px)';
      bg.drawImage(l, 0, 0);
      q.luz = l;
      q.bri = bl;
      q.im = a;
      im.close && im.close();
    })
    .catch(() => setTimeout(() => HD88.C.delete(k), 5000));
  return null;
}
/* de quem é a vez: junta tudo o que o desenho precisa, ou null */
function hdInfo(e, w) {
  const L = e === P || e.eu ? e.lookPv || CH.look : e.look || (e.spr && e.spr.img && e.spr.img._lk);
  if (!L || !w) return null;
  const tj = L.of && TRAJE[L.of] && TRAJE[L.of].cls === w.cls ? TRAJE[L.of] : null;
  const id = hdDe(w.cls, L, w.ar);
  if (!id) return null;
  const x = HD88.X[id];
  return {
    id,
    L,
    tj,
    f: x[5],
    c: x[0],
    m: x[1],
    b: x[2],
    orn: x[3],
    elmo: tj || w.cls !== 'mago' ? x[4] : '',
    capa: x.pano || (x.pano = pano88(x[6], x[1])),
    x,
  };
}
/* a aljava da arqueira fica por cima da capa */
const ALJ88 = [
  [-15, 62],
  [3, 52],
  [24, 84],
  [40, 104],
  [30, 122],
  [10, 114],
  [4, 94],
];
const GRUPO88 = [
    ['wa', 0],
    ['ca', 4],
    ['sl', 8],
    ['sh', 12],
  ],
  DIR88 = [1, 2, 0, 3];
function pos88(row, col) {
  const g = GRUPO88.find(q => row >= q[1] && row < q[1] + 4);
  if (!g) return null;
  const d = DIR88[row - g[1]],
    A = HD88.O[g[0] + d];
  return [d, A[g[0] === 'wa' && col > 8 ? 0 : Math.min(A.length - 1, col)]];
}
/* ---------- capa: 9 gomos de pano com onda própria; anda, ela puxa para trás ---------- */
/* v182: a capa são 12 a 15 recortes de pano por pessoa, e recorte é o desenho mais caro para a placa de vídeo. Agora ela é pintada
   30 vezes por segundo numa folha da própria pessoa e colada nos outros quadros. O balanço é lento: a passada muda a cada 70 ms */
const CAPAS = new WeakMap();
function capa88(c, e, h, X, Y, sc, d, o, alpha) {
  const m = e.pv ? null : c.getTransform(),
    q = m && m.a;
  if (!m || m.b || m.c || m.d !== q || !(q * sc > 0.5) || q * sc > 8) return capaPinta(c, e, h, X, Y, sc, d, o, alpha);
  const W = Math.ceil(64 * sc * q),
    H = Math.ceil(46 * sc * q);
  let f = CAPAS.get(e);
  if (!f) {
    const k = document.createElement('canvas');
    CAPAS.set(e, (f = { c: k, g: k.getContext('2d'), t: -1 }));
  }
  if (f.q !== q || f.sc !== sc) {
    f.c.width = W;
    f.c.height = H;
    f.q = q;
    f.sc = sc;
    f.t = -1;
  }
  const anda = !!(e.moving && now - e.mt < e.dur);
  if (f.t < 0 || now - f.t >= 33 || now < f.t || f.d !== d || f.id !== h.id || f.anda !== anda) {
    const g = f.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    /* o meio da folha é o X da pessoa; a linha do pé fica 34 pontos abaixo do topo dela */
    g.setTransform(q, 0, 0, q, W / 2, 34 * sc * q);
    capaPinta(g, e, h, 0, 0, sc, d, [0, 0, 0, 0], 1);
    Object.assign(f, { t: now, d, id: h.id, anda });
  }
  const liso = c.imageSmoothingEnabled,
    a = c.globalAlpha;
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = false;
  c.drawImage(
    f.c,
    (Math.round((X + o[2] * sc) * q + m.e - W / 2) - m.e) / q,
    (Math.round((Y + o[3] * sc - 34 * sc) * q + m.f) - m.f) / q,
    W / q,
    H / q,
  );
  c.imageSmoothingEnabled = liso;
  c.globalAlpha = a;
}
function capaPinta(c, e, h, X, Y, sc, d, o, alpha) {
  const anda = e.moving && now - e.mt < e.dur,
    t = now / (anda ? 120 : 430) + (e.ph || 0) * 3,
    f = h.f,
    L = (f > 4 ? 25 : 21) - (anda ? 1.5 : 0),
    lado = d > 1,
    s = d === 2 ? -1 : 1,
    W0 = lado ? 4.4 : 7.6,
    W1 = (lado ? 7 : 11) + f * (lado ? 0.5 : 0.7) + (anda && !lado ? 1.6 : 0),
    puxa = lado ? (anda ? 8.4 : 2.6) : 0,
    N = lado ? 5 : 8,
    top = 35.6 + o[3];
  const pt = (u, v) => {
    const q = v * v,
      on = Math.sin(t - v * 2.6 + u * 2.2) * (anda ? 1.9 : 1.05) * q,
      x =
        (W0 + (W1 - W0) * Math.pow(v, 0.8)) * (u * 2 - 1) +
        on -
        s * puxa * q * (0.8 + 0.2 * Math.sin(t * 1.7)) -
        (lado ? s * 4.6 : 0) +
        o[2],
      y =
        top +
        L * v * (1 - (lado && anda ? 0.12 : 0)) +
        Math.sin(t * 1.3 + u * 7) * 0.7 * q +
        (lado ? 0 : -Math.abs(u - 0.5) * 3 * q) +
        (v > 0.98 ? (Math.round(u * N) % 2 ? -1.1 : 0.7) * (f > 4 ? 1 : 0.4) : 0);
    return [X + x * sc, Y + (y - 62) * sc];
  };
  const R = [0, 0.34, 0.68, 1];
  c.save();
  c.globalAlpha = alpha;
  c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i <= N; i++) {
    const p = pt(i / N, 0);
    i ? c.lineTo(...p) : c.moveTo(...p);
  }
  for (const v of R.slice(1)) c.lineTo(...pt(1, v));
  for (let i = N; i >= 0; i--) c.lineTo(...pt(i / N, 1));
  for (const v of [0.68, 0.34]) c.lineTo(...pt(0, v));
  c.closePath();
  c.fillStyle = h.capa;
  c.strokeStyle = 'rgba(16,10,20,.9)';
  c.lineWidth = 1.5 * sc;
  c.stroke();
  c.fill();
  for (let i = 0; i < N; i++) {
    const k = Math.sin(i * 2.1 + t * 0.6) * 0.5 + (i / N - 0.5) * -0.5;
    c.fillStyle = k > 0 ? `rgba(255,255,255,${k * 0.3})` : `rgba(0,0,12,${-k * 0.55})`;
    c.beginPath();
    for (let j = 0; j < 4; j++) {
      const p = pt(i / N, R[j]);
      j ? c.lineTo(...p) : c.moveTo(...p);
    }
    for (let j = 3; j >= 0; j--) c.lineTo(...pt((i + 1) / N, R[j]));
    c.fill();
  }
  const barra = v => {
    c.beginPath();
    for (let i = 0; i <= N; i++) {
      const p = pt(i / N, v);
      i ? c.lineTo(...p) : c.moveTo(...p);
    }
  };
  c.strokeStyle = h.m;
  c.lineWidth = (f > 4 ? 1.5 : 1.1) * sc;
  barra(0.95);
  c.stroke();
  if (f > 3 && gq().glow) {
    const u = 0.5 + 0.5 * Math.sin(now / 420 + (e.ph || 0) * 3);
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = h.b;
    c.globalAlpha = alpha * (0.3 + 0.5 * u);
    c.lineWidth = 0.6 * sc;
    barra(0.86);
    c.stroke();
    if (d === 1) {
      const p = pt(0.5, 0.42),
        z = (6 + u) * sc;
      c.globalAlpha = alpha * (0.45 + 0.4 * u);
      c.drawImage(glowTex(h.b), p[0] - z, p[1] - z, z * 2, z * 2);
      c.lineWidth = 0.9 * sc;
      c.beginPath();
      c.moveTo(p[0], p[1] - 4 * sc);
      c.lineTo(p[0] + 3 * sc, p[1]);
      c.lineTo(p[0], p[1] + 4 * sc);
      c.lineTo(p[0] - 3 * sc, p[1]);
      c.closePath();
      c.stroke();
    }
  }
  c.restore();
}
function peca88(c, q, i, X, Y, sc, esp, alpha, u, luz) {
  const G = HD88.G,
    z = sc / 3,
    H = G / 2;
  c.save();
  c.translate(X, Y - 2 * sc);
  if (esp) c.scale(-1, 1);
  c.imageSmoothingEnabled = true;
  c.globalAlpha = alpha;
  cola(c, q.im, i * G, 0, G, G, -108 * z, -204 * z, G * z, G * z);
  if (luz) {
    c.globalCompositeOperation = 'lighter';
    if (gq().glow) {
      c.globalAlpha = alpha * luz * (0.3 + 0.5 * u);
      c.drawImage(q.bri, i * H, 0, H, H, -108 * z, -204 * z, G * z, G * z);
    }
    c.globalAlpha = alpha * luz * (0.1 + 0.4 * u);
    c.drawImage(q.luz, i * H, 0, H, H, -108 * z, -204 * z, G * z, G * z);
  }
  c.restore();
}
/* fase 0: antes do corpo (capa, quando ela fica atrás) · 1: depois do corpo */
function traje88(c, e, w, cx, by, sc, row, col, fase, alpha, ex = 0, ey = 0) {
  const h = hdInfo(e, w);
  if (!h) return;
  const po = pos88(row, col);
  if (!po) return;
  const [d, o] = po,
    X = cx + ex,
    Y = by + ey,
    capa = h.f >= 3 && (w.cls !== 'monge' || h.f > 4) && !e.sit,
    v = d === 0 ? 0 : d === 1 ? 1 : 2,
    u = 0.5 + 0.5 * Math.sin(now / 460 + (e.ph || 0) * 2);
  if (!fase) {
    if (capa && d !== 1) capa88(c, e, h, X, Y, sc, d, o, alpha);
    return;
  }
  const q = hdFolha(h.id, h.tj ? h.L.tin : 0),
    luz = [0, 0.2, 0.4, 0.6, 0.9, 1][h.f];
  if (q) peca88(c, q, v, X + o[2] * sc, Y + o[3] * sc, sc, d === 2, alpha, u, luz);
  if (capa && d === 1) {
    capa88(c, e, h, X, Y, sc, d, o, alpha);
    if (q && w.cls === 'arqueira') {
      const a = X + o[2] * sc,
        b = Y + o[3] * sc;
      c.save();
      c.beginPath();
      for (const [x, y] of ALJ88) c.lineTo(a + (x * sc) / 3, b - ((y + 6) * sc) / 3);
      c.clip();
      peca88(c, q, v, a, b, sc, 0, alpha, u, luz);
      c.restore();
    }
  }
  if (q && h.elmo && elmo88(h.L, h.tj)) peca88(c, q, 3 + v, X + o[0] * sc, Y + o[1] * sc, sc, d === 2, alpha, u, luz);
  if (!e.pv && h.f > 3 && gq().glow && Math.random() < (h.f > 4 ? 0.07 : 0.035)) {
    const po2 = ORN_PO[h.orn] || ['spark', -18],
      fu = /smoke|leaf|bubble/.test(po2[0]);
    part({
      x: X + rnd(-15, 15) * sc,
      y: Y - rnd(18, 50) * sc - (e.lift || 0),
      vx: rnd(-8, 8),
      vy: po2[1] + rnd(-8, 8),
      life: rnd(600, 1200),
      s0: po2[0] === 'glow' ? rnd(3, 6) : fu ? rnd(1.1, 2.2) : rnd(1.8, 3.2),
      s1: 0,
      col: Math.random() < 0.25 && !fu ? '#ffffff' : h.b,
      shape: po2[0],
      rot: Math.random() * 6,
      blend: fu ? 'source-over' : 'lighter',
    });
  }
}
/* prévias (criação, seleção, guarda-roupa): w.look diz a aparência */
function traje88Previa(g, w, s, dir, frente, anda, col) {
  if (!w || !w.look) return;
  const e = { ph: 0, pv: 1, dir, moving: anda, mt: now, dur: 9e9, look: w.look };
  traje88(g, e, w, s / 2, (s * 62) / 64, s / 64, LROW[dir], col | 0, frente, 1);
}

export { hdDe, hdTemElmo, traje88, hdInfo, traje88Previa, hdFolha, HD88 };
