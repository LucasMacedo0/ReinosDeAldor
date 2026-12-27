/* =====================================================================
   CENÁRIOS DOS EVENTOS (v144) — onde fica cada coisa nos mapas da Arena de
   sobrevivência e da Comitiva. O servidor usa os quadros bloqueados; o jogo
   usa a mesma lista para desenhar. Mesmo número (semente) = mesmo mapa.
   Peça: { s: desenho, x, y: meio da base em quadros, w, h: quadros que bloqueia }
   (w = 0: enfeite, ninguém tropeça). Mancha de chão: { p: piso, x, y, r }.
   ===================================================================== */
export function sorteio(semente) {
  let s = semente | 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return (s >>> 8) / 16777216;
  };
}

/* [desenho, quadros de largura, quadros de altura] */
const BOSQUE = {
  piso: 'grama',
  manchas: ['floresta', 'flores', 'musgo'],
  trilha: 'terra',
  obst: [
    ['oak', 1, 1],
    ['big2', 1, 1],
    ['x:tronco_caido', 3, 1],
    ['rcluster0', 3, 1],
    ['tall1', 1, 1],
    ['x:toco_machado', 2, 1],
    ['x:cogumelo_gigante', 1, 1],
    ['x:pedra_runica', 1, 1],
    ['mboulder0', 3, 1],
    ['x:mr_musgo_quebrado', 3, 1],
    ['big4', 1, 1],
    ['x:en_ninho_ovos', 2, 1],
  ],
  solto: [
    'bush1',
    'bush3',
    'bush5',
    'mushR',
    'mushG',
    'mixed4',
    'mixed7',
    'mixed9',
    'x:pl_samambaia',
    'x:cogumelo_luz',
  ],
  alto: ['big1', 'big2', 'oak', 'big4', 'tall2', 'pine1'],
  baixo: ['bush1', 'bush3', 'bush6', 'rcluster0', 'bush8', 'x:pl_samambaia'],
  marcos: [
    ['x:en_dolmen', 0.24, 0.24, 4, 1],
    ['x:fogueira', 0.72, 0.8, 1, 1],
    ['x:en_banco_tronco', 0.78, 0.86, 0, 0],
    ['x:arco_pedra', 0.86, 0.3, 0, 0],
  ],
};
const PRAIA = {
  piso: 'areia',
  manchas: ['areia_branca', 'grama_seca', 'cascalho'],
  trilha: 'deque',
  mar: 'agua',
  obst: [
    ['x:barris_pilha', 2, 1],
    ['x:ancora', 2, 1],
    ['x:ar_palmeira', 1, 1],
    ['crates0', 3, 1],
    ['mboulder0', 3, 1],
    ['x:tonel', 2, 1],
    ['x:ar_coqueiro', 1, 1],
    ['x:canhao', 2, 1],
    ['rcluster0', 3, 1],
    ['rowboat0', 3, 1],
    ['x:caixas_frutas', 3, 1],
    ['x:peixes_varal', 3, 1],
  ],
  solto: ['bones', 'x:rede_pesca', 'bones', 'mixed10', 'barrels22', 'x:corvo', 'bush7', 'x:lampiao_chao'],
  alto: ['x:ar_palmeira', 'x:ar_coqueiro', 'boulder0', 'x:ar_palmeira'],
  baixo: ['rcluster0', 'mboulder0', 'bones', 'rowboat1', 'mboulder0'],
  marcos: [
    ['x:en_esqueleto_dragao', 0.3, 0.2, 7, 1],
    ['x:en_barco_parado', 0.68, 0.22, 4, 1],
    ['x:ossada_grande', 0.52, 0.85, 3, 1],
    ['x:tesouro', 0.86, 0.8, 0, 0],
    ['x:en_castelo_areia', 0.14, 0.8, 2, 1],
  ],
};
const NEVE = {
  piso: 'neve',
  manchas: ['gelo', 'pedra_neve', 'neve'],
  trilha: 'pedra_neve',
  obst: [
    ['x:ar_neve', 1, 1],
    ['x:ar_pinheiro_neve', 1, 1],
    ['x:cristal_azul', 2, 1],
    ['x:mr_neve_quebrado', 3, 1],
    ['x:boneco_neve', 1, 1],
    ['x:ar_pinheiro_azul', 1, 1],
    ['x:lenha', 2, 1],
    ['x:coluna_quebrada', 2, 1],
    ['x:estandarte_gelo', 1, 1],
    ['pine2', 1, 1],
    ['x:mr_neve_pilar', 1, 1],
    ['x:cristal_gigante', 3, 1],
  ],
  solto: ['x:lampiao_chao', 'bones', 'x:tocha_chao', 'x:velas', 'holly0'],
  alto: ['x:ar_neve', 'x:ar_pinheiro_neve', 'x:ar_pinheiro_neve', 'x:cristal_gigante'],
  baixo: ['x:mr_neve_baixo', 'x:mr_neve_baixo', 'x:cristal_azul', 'x:mr_neve_quebrado'],
  marcos: [
    ['x:iglu', 0.2, 0.26, 3, 1],
    ['x:estatua_urso', 0.8, 0.26, 3, 1],
    ['x:lz_fogueira_grande', 0.3, 0.82, 2, 1],
    ['x:barraca_militar', 0.74, 0.84, 3, 1],
    ['x:suporte_armas', 0.62, 0.86, 2, 1],
  ],
};
const RUINAS = {
  piso: 'pedra_musgo',
  manchas: ['grama_seca', 'laje_escura', 'musgo'],
  trilha: 'laje_escura',
  obst: [
    ['x:coluna_quebrada', 2, 1],
    ['columnR', 1, 1],
    ['x:mr_musgo_quebrado', 3, 1],
    ['x:lapide', 1, 1],
    ['x:sarcofago', 3, 1],
    ['x:mr_musgo_pilar', 1, 1],
    ['x:arvore_morta', 1, 1],
    ['x:gargula', 2, 1],
    ['x:muro_ruina', 4, 1],
    ['x:lapide_quebrada', 2, 1],
    ['x:en_armadura_quebrada', 3, 1],
    ['x:obelisco', 1, 1],
  ],
  solto: ['bones', 'x:velas', 'bones', 'x:corvo', 'urn0', 'bush7', 'x:esqueleto_sentado'],
  alto: ['x:mr_musgo_torre', 'x:arvore_morta', 'columnR', 'x:muro_ruina', 'big3'],
  baixo: ['x:mr_musgo_baixo', 'x:mr_musgo_quebrado', 'bush4', 'x:mr_musgo_baixo'],
  marcos: [
    ['x:arco_ruina', 0.22, 0.3, 0, 0],
    ['x:torre_ruina', 0.78, 0.26, 4, 1],
    ['x:estatua_cavaleiro', 0.36, 0.84, 2, 1],
    ['x:estatua_cavaleiro', 0.64, 0.84, 2, 1],
    ['x:tumulo_arcano', 0.5, 0.2, 3, 1],
    ['x:tocha_chao', 0.3, 0.68, 0, 0],
    ['x:tocha_chao', 0.7, 0.68, 0, 0],
  ],
};
const CINZA = {
  piso: 'pedra_vulcanica',
  manchas: ['barro', 'pedra_vulcanica', 'terra_arada'],
  trilha: 'laje_escura',
  mar: 'lava',
  obst: [
    ['x:estalagmites', 2, 1],
    ['x:obelisco', 1, 1],
    ['x:arvore_morta', 1, 1],
    ['spikeR', 1, 1],
    ['mboulder0', 3, 1],
    ['x:coluna_quebrada', 2, 1],
    ['x:braseiro_alto', 1, 1],
    ['x:jaula', 2, 1],
    ['x:mr_escuro_quebrado', 3, 1],
    ['x:altar_sombrio', 3, 1],
    ['rcluster0', 3, 1],
    ['x:lz_pilar_fogo', 2, 1],
  ],
  solto: ['bones', 'bones', 'x:velas', 'x:esqueleto_sentado', 'x:corvo', 'x:tocha_chao'],
  alto: ['boulder0', 'x:arvore_morta', 'x:mr_escuro_torre', 'x:estalagmites'],
  baixo: ['x:estalagmites', 'x:cr_ossos', 'rcluster0', 'spikeR'],
  marcos: [
    ['x:en_esqueleto_dragao', 0.36, 0.2, 7, 1],
    ['x:estatua_sombria', 0.86, 0.26, 3, 1],
    ['x:estatua_sombria', 0.86, 0.84, 3, 1],
    ['x:gaiola_alma', 0.2, 0.82, 2, 1],
    ['x:ossada_grande', 0.6, 0.85, 3, 1],
  ],
};
export const CENARIOS = { bosque: BOSQUE, praia: PRAIA, neve: NEVE, ruinas: RUINAS, cinza: CINZA };

/* os quatro cantos da arena: cada luta sorteia onde cai cada um */
const CANTOS = [
  {
    n: 'bosque',
    piso: 'floresta',
    P: [
      ['x:ar_salgueiro', 0, -3, 1, 1],
      ['oak', -4, 1, 1, 1],
      ['x:tronco_caido', 2, 1, 3, 1],
      ['x:cogumelo_gigante', 4, -3, 1, 1],
      ['big2', -3, -4, 1, 1],
      ['x:pl_samambaia', -1, 1, 0, 0],
      ['mushR', 3, 3, 0, 0],
      ['x:toco_machado', -2, 4, 2, 1],
      ['bush3', 5, 0, 0, 0],
    ],
  },
  {
    n: 'cemiterio',
    piso: 'terra_arada',
    P: [
      ['x:arvore_morta', -4, -3, 1, 1],
      ['x:lapide', -1, -3, 1, 1],
      ['x:lapide', 2, -3, 1, 1],
      ['x:lapide_quebrada', -1, 0, 2, 1],
      ['x:lapide', 3, 0, 1, 1],
      ['x:sarcofago', 0, 4, 3, 1],
      ['x:estatua_sombria', 5, -2, 2, 1],
      ['x:velas', 1, 1, 0, 0],
      ['bones', -3, 2, 0, 0],
      ['x:esqueleto_sentado', 5, 3, 0, 0],
      ['x:corvo', -3, 0, 0, 0],
    ],
  },
  {
    n: 'acampamento',
    piso: 'terra',
    P: [
      ['x:tenda_listrada', -3, -2, 4, 1],
      ['x:barraca_militar', 3, -3, 4, 1],
      ['x:fogueira', 0, 1, 1, 1],
      ['x:barris_pilha', -4, 3, 2, 1],
      ['x:suporte_armas', 4, 1, 2, 1],
      ['x:carroca_feno', 1, 4, 3, 1],
      ['x:alvo_flecha', 6, -1, 1, 1],
      ['x:en_banco_tronco', -2, 1, 0, 0],
      ['crates0', -6, 0, 3, 1],
    ],
  },
  {
    n: 'pantano',
    piso: 'musgo',
    P: [
      ['x:cristal_roxo', -3, -3, 2, 1],
      ['x:pl_carnivora', 3, -3, 2, 1],
      ['x:caldeirao_verde', 0, 0, 1, 1],
      ['x:cogumelo_gigante', -4, 1, 1, 1],
      ['x:gaiola_alma', 5, 1, 2, 1],
      ['x:estalagmites', 1, 4, 2, 1],
      ['x:cogumelo_luz', -2, 3, 0, 0],
      ['mushP', 2, 2, 0, 0],
      ['mushG', -1, -2, 0, 0],
      ['x:cristal_verde', 6, -3, 2, 1],
    ],
  },
];

function pecaEm(s, cx, cy, w, h) {
  /* o meio da base cai no meio dos quadros bloqueados */
  const x0 = Math.round(cx - w / 2);
  return { s, x: w ? x0 + w / 2 : cx, y: Math.round(cy) + 1, w, h, x0, y0: Math.round(cy) - h + 1 };
}
export function bloqueados(O, W) {
  const B = new Set();
  for (const o of O) for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) B.add(o.x0 + x + (o.y0 + y) * W);
  return B;
}

/* o = { tema, W, H, modo: 'arena' ou 'jornada' } → { O: peças, M: manchas, T: trilha, tema } */
export function cenario(semente, { tema = 'bosque', W, H, modo = 'jornada' }) {
  const C = CENARIOS[tema] || BOSQUE,
    R = sorteio(semente),
    O = [],
    M = [],
    sorte = L => L[(R() * L.length) | 0],
    perto = (a, folga) =>
      O.some(
        b =>
          a.x0 < b.x0 + b.w + folga &&
          b.x0 < a.x0 + a.w + folga &&
          a.y0 < b.y0 + b.h + folga &&
          b.y0 < a.y0 + a.h + folga,
      ),
    dentro = a => a.x0 >= 2 && a.x0 + a.w <= W - 2 && a.y0 >= 3 && a.y0 + a.h <= H - 2,
    cx = W / 2,
    cy = H / 2;
  for (let i = 0; i < (W * H) / 46; i++)
    M.push({ p: C.manchas[i % C.manchas.length], x: R() * W, y: R() * H, r: 1.6 + R() * 3 });

  if (modo === 'arena') {
    /* praça antiga no meio, com colunas em volta */
    M.push({ p: 'pedra_musgo', x: cx, y: cy, r: 5.6, firme: 1 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832 + 0.39,
        s = i % 2 ? 'x:coluna_quebrada' : i % 4 ? 'columnR' : 'x:braseiro_alto';
      O.push(pecaEm(s, cx + Math.cos(a) * 7, cy + Math.sin(a) * 5, i % 2 ? 2 : 1, 1));
    }
    const ordem = [0, 1, 2, 3].sort(() => R() - 0.5);
    [
      [0.2, 0.24],
      [0.8, 0.24],
      [0.2, 0.76],
      [0.8, 0.76],
    ].forEach(([fx, fy], i) => {
      const Q = CANTOS[ordem[i]],
        qx = fx * W,
        qy = fy * H,
        vira = R() < 0.5 ? -1 : 1;
      M.push({ p: Q.piso, x: qx, y: qy, r: 5.5 });
      M.push({ p: Q.piso, x: qx + 3, y: qy + 1, r: 4 });
      for (const [s, dx, dy, w, h] of Q.P) {
        const p = pecaEm(s, qx + dx * vira, qy + dy, w, h);
        if (dentro(p) && !perto(p, 1)) O.push(p);
      }
    });
  } else
    for (const [s, fx, fy, w, h] of C.marcos) {
      const p = pecaEm(s, fx * W, fy * H, w, h);
      if (!perto(p, 1)) O.push(p);
    }

  /* obstáculos espalhados. Na jornada sobra um corredor livre no meio */
  const alvo = O.length + (modo === 'arena' ? 14 : 18);
  for (let i = 0; i < 500 && O.length < alvo; i++) {
    const [s, w, h] = C.obst[(R() * C.obst.length) | 0],
      p = pecaEm(s, 3 + R() * (W - 6), 3 + R() * (H - 6), w, h);
    if (!dentro(p) || perto(p, 2)) continue;
    if (modo === 'arena' ? Math.hypot(p.x - cx, p.y - cy) < 8 : Math.abs(p.y - 0.5 - cy) < 3.2) continue;
    O.push(p);
  }
  for (let i = 0; i < 90 && i < (W * H) / 16; i++) {
    const p = pecaEm(sorte(C.solto), 2 + R() * (W - 4), 2 + R() * (H - 4), 0, 0);
    if (O.some(b => Math.abs(b.x - p.x) < 1.6 + b.w / 2 && Math.abs(b.y - p.y) < 1.4)) continue;
    if (modo !== 'arena' && Math.abs(p.y - 0.5 - cy) < 1.6) continue;
    O.push(p);
  }
  return { tema, O, M, W, H, modo, semente };
}
