import '../personagem/heroi-hd.js'; // ordem de carga
import { T, $ } from '../../core/util.js';
import { A, now, MAP } from '../../core/estado.js';
import { rnd, part, glowTex } from '../efeitos/particulas.js';
import { cola } from './carimbos.js';
import { CE, cePal } from '../../adm/editores/cidade.js';
import { ESTC, estSprite, EST_BORDA, EST_TETO, EST_FOLHA } from './estacoes.js';
/* =====================================================================
   OBJETOS DO MAPA — casas, árvores, enfeites. Suporta espelhar, girar,
   escala e cor (definidos no editor ADM).
   Campos de um objeto: s (sprite), x, y (canto de cima do desenho original),
   fl (espelhado), rot (0/90/180/270), sc (escala), tint (cor), ta (força da cor 0–1),
   tm (modo da cor: 'color' troca o tom, 'multiply' escurece, 'screen' clareia)
   Sprites "d:nome" vêm do atlas das dungeons (cristais, ossos, estandartes…)
   ===================================================================== */
/* peças da v99: 4 folhas de imagem que só baixam quando alguém usa (editor aberto ou cidade com essas peças) */
const FOLHA9 = [],
  VAZIA9 = document.createElement('canvas');
VAZIA9.width = VAZIA9.height = 1;
function folha9(i) {
  let f = FOLHA9[i];
  if (f) return f.ok ? f.im : VAZIA9;
  f = FOLHA9[i] = { im: new Image(), ok: 0 };
  f.im.onload = () =>
    (f.im.decode ? f.im.decode() : Promise.resolve())
      .catch(() => 0)
      .then(() => {
        f.ok = 1;
        OBJC.clear();
        if (MAP && MAP.objs) {
          if (typeof ESTC !== 'undefined' && MAP.kind === 'city') {
            try {
              ESTC.monta(MAP);
            } catch (e) {}
          }
          if (typeof CE !== 'undefined' && $('cePal')) cePal(1);
        }
      });
  f.im.onerror = () =>
    setTimeout(() => {
      delete FOLHA9[i];
    }, 4000);
  f.im.src = 'assets/peca9_' + i + '.webp?v=99';
  return VAZIA9;
}
/* objeto girado: usa o desenho de lado (90°/270°) ou de costas (180°) feito do modelo 3D. Quem é igual de todo lado só espelha.
   Devolve null se não está girado ou se é peça deitada no chão (essas giram de verdade) */
const DEITA9 = /^(x:ch_|(d:)?(web|bones)$)/;
function visObj(o) {
  const rot = (((o.rot || 0) % 360) + 360) % 360;
  if (!rot || DEITA9.test(o.s)) return null;
  const V = A.vis && A.vis[o.s.replace(/^[xd]:/, '')],
    v = V && (rot === 180 ? V.c : V.l);
  return { v, r: v && v.r, fl: (rot === 270 ? 1 : 0) ^ (o.fl ? 1 : 0) };
}
function objSrc(s) {
  if (s.startsWith('x:')) {
    const r = A.extra && A.extra[s.slice(2)];
    return r
      ? r.at >= 10
        ? { im: folha9(r.at - 10), r }
        : { im: r.at === 4 ? A.extra4Atlas : r.at === 3 ? A.extra3Atlas : r.at === 2 ? A.extra2Atlas : A.extraAtlas, r }
      : null;
  }
  if (s.startsWith('d:')) {
    const r = A.dthemes.rects[s.slice(2)];
    return r ? { im: A.decor, r } : null;
  }
  const r = A.city.rects[s];
  return r ? { im: A.cityAtlas, r } : null;
}
function allObjNames() {
  return [
    ...Object.keys(A.city.rects).filter(n => !/^flame/.test(n)),
    ...Object.keys(A.dthemes.rects)
      .filter(n => !A.city.rects[n])
      .map(n => 'd:' + n),
    ...Object.keys(A.extra || {}).map(n => 'x:' + n),
  ];
}
/* r = [x, y, larg, alt] é a caixa usada nas contas; os 4 números seguintes (opcionais) dizem quanto o desenho passa dela: esquerda, cima, direita, baixo */
function rFull(r) {
  return r.length > 4 ? r.f || (r.f = [r[0] - r[4], r[1] - r[5], r[2] + r[4] + r[6], r[3] + r[5] + r[7]]) : r;
}
/* enfeites de chão: desenhados sempre embaixo de tudo, ninguém tropeça */
const chaoObj = s => s.startsWith('x:ch_');
/* luz, chama e fumaça que já vêm com o objeto (poste, fogueira, janela…): seguem o objeto quando ele muda de lugar ou de tamanho */
const CASA9 =
  /^(casa_(?!cogumelo)|sobrado|cabana|celeiro|capela|ferraria|moinho|iurta|torre_mago|quartel|estabulo|observatorio|iglu)/;
function luzesObj(M) {
  const L = [],
    F = [],
    S = [];
  for (const o of M.objs) {
    if (!o.s.startsWith('x:')) continue;
    const k = o.s.slice(2),
      q = A.luzObj && A.luzObj[k],
      f = A.fumObj && A.fumObj[k];
    if (!q && !f) continue;
    const b = objBox(o),
      s = o.sc || 1,
      V9 = visObj(o),
      e = (V9 ? V9.fl : o.fl) ? -1 : 1;
    if (o.apagado) continue;
    for (const [x, y, r, c, n, fl] of (V9 && V9.r ? V9.v.luz : q) || []) {
      const X = b.cx + x * s * e,
        Y = b.foot - y * s * 0.9;
      L.push({
        x: X,
        y: Y,
        r: r * Math.sqrt(s),
        c: o.cl ? [1, 3, 5].map(j => parseInt(o.cl.slice(j, j + 2), 16)) : c,
        f: fl ? 1 : 0,
        ...(n ? { n: 1 } : {}),
        /* janela de casa: a hora em que acende e apaga sai do lugar dela */
        ...(n && CASA9.test(k) ? { jan: Math.abs(Math.sin(X * 12.9898 + Y * 78.233) * 43758.5453) % 1 } : {}),
      });
      if (fl) F.push({ x: X, y: Y + 8 * fl, k: 'fire', s: fl * s * 0.9 });
    }
    for (const [x, y] of (V9 && V9.r ? V9.v.fum : f) || []) S.push({ x: b.cx + x * s * e, y: b.foot - y * s });
  }
  M.lo = L;
  M.fo = F;
  M.so = S;
  M._ll = null;
}
const luzesDe = M =>
  M.lo && M.lo.length
    ? M._ll && M._llN === M.lights && M._llC === M.lights.length
      ? M._ll
      : ((M._llN = M.lights), (M._llC = M.lights.length), (M._ll = M.lights.concat(M.lo)))
    : M.lights;
const chamasDe = M => (M.fo && M.fo.length ? M.flames.concat(M.fo) : M.flames),
  fumacasDe = M => (M.so && M.so.length ? (M.smokes || []).concat(M.so) : M.smokes);
const OBJC = new Map();
function objCanvas(o) {
  const S = objSrc(o.s);
  if (!S) return null;
  const key = `${o.s}|${o.fl ? 1 : 0}|${o.rot || 0}|${o.sc || 1}|${o.tint || ''}|${o.ta ?? 0.6}|${o.tm || ''}`;
  let c = OBJC.get(key);
  if (c) return c;
  const V9 = visObj(o),
    im = V9 && V9.r ? folha9(V9.r[8]) : S.im,
    [rx, ry, rw, rh] = rFull((V9 && V9.r) || S.r),
    sc = o.sc || 1,
    rot = V9 ? 0 : (((o.rot || 0) % 360) + 360) % 360,
    sw = rot % 180 ? rh : rw,
    sh = rot % 180 ? rw : rh,
    H = !V9 && S.hd,
    k = H ? H.k : 1;
  c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw * sc * k));
  c.height = Math.max(1, Math.round(sh * sc * k));
  if (H) c.k = k;
  if (im === VAZIA9) return c;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = !!H;
  g.translate(c.width / 2, c.height / 2);
  g.rotate((rot * Math.PI) / 180);
  if (V9 ? V9.fl : o.fl) g.scale(-1, 1);
  g.scale(sc * k, sc * k);
  if (H) g.drawImage(H.im, H.r[0], H.r[1], H.r[2], H.r[3], -rw / 2, -rh / 2, rw, rh);
  else g.drawImage(im, rx, ry, rw, rh, -rw / 2, -rh / 2, rw, rh);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (
    V9 &&
    V9.r &&
    typeof ESTC !== 'undefined' &&
    ESTC.k &&
    MAP &&
    MAP.kind === 'city' &&
    (EST_FOLHA.test(o.s) || (ESTC.k === 'inverno' && (EST_TETO.test(o.s) || EST_BORDA.test(o.s))))
  ) {
    const D = g.getImageData(0, 0, c.width, c.height);
    estSprite(o.s, ESTC.k, D.data, c.width, c.height);
    g.putImageData(D, 0, 0);
  }
  if (o.tint) {
    // cor: pinta o desenho mantendo luz, sombra e contorno
    g.globalCompositeOperation = o.tm || 'color';
    g.globalAlpha = o.ta ?? 0.6;
    g.fillStyle = o.tint;
    g.fillRect(0, 0, c.width, c.height);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(objCanvas({ ...o, tint: null }), 0, 0);
    g.globalCompositeOperation = 'source-over';
  }
  OBJC.set(key, c);
  if (OBJC.size > 3000) OBJC.delete(OBJC.keys().next().value);
  return c;
}
/* caixa onde o objeto é desenhado (mantém o pé no mesmo lugar) */
function objBox(o) {
  const S = objSrc(o.s);
  if (!S) return { x: o.x, y: o.y, w: 1, h: 1, foot: o.y };
  const [, , lw, lh] = S.r,
    [pl, pt, pr, pb] = S.r.length > 4 ? S.r.slice(4) : [0, 0, 0, 0],
    sc = o.sc || 1,
    V9 = visObj(o),
    rot = V9 ? 0 : (((o.rot || 0) % 360) + 360) % 360,
    foot = o.y + lh,
    cx = o.x + lw / 2;
  if (V9) {
    const [, , a, b, l, t, r, d] = V9.r || [0, 0, lw, lh, pl, pt, pr, pb];
    return {
      x: Math.round(cx - (a / 2 + (V9.fl ? r : l)) * sc),
      y: Math.round(foot - (b + t) * sc),
      w: Math.round((a + l + r) * sc),
      h: Math.round((b + t + d) * sc),
      foot,
      cx,
      lw: Math.round(a * sc),
      lh: Math.round(b * sc),
    };
  }
  if (rot) {
    const rw = lw + pl + pr,
      rh = lh + pt + pb,
      w = (rot % 180 ? rh : rw) * sc,
      h = (rot % 180 ? rw : rh) * sc;
    return {
      x: Math.round(cx - w / 2),
      y: Math.round(foot - h),
      w: Math.round(w),
      h: Math.round(h),
      foot,
      cx,
      lw: Math.round((rot % 180 ? lh : lw) * sc),
      lh: Math.round((rot % 180 ? lw : lh) * sc),
    };
  }
  const w = (lw + pl + pr) * sc,
    h = (lh + pt + pb) * sc;
  return {
    x: Math.round(cx - (lw / 2 + (o.fl ? pr : pl)) * sc),
    y: Math.round(foot - (lh + pt) * sc),
    w: Math.round(w),
    h: Math.round(h),
    foot,
    cx,
    lw: Math.round(lw * sc),
    lh: Math.round(lh * sc),
  };
}
/* desenha um canvas de objeto; os HD (c.k) voltam ao tamanho do mapa */
function poeCanvas(c, cv, x, y) {
  if (!cv.k) return cola(c, cv, 0, 0, cv.width, cv.height, x, y, cv.width, cv.height);
  const liso = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = true;
  cola(c, cv, 0, 0, cv.width, cv.height, x, y, cv.width / cv.k, cv.height / cv.k);
  c.imageSmoothingEnabled = liso;
}
function drawObj(c, o, alpha = 1) {
  if (alpha < 1) c.globalAlpha = alpha;
  const b = o._b || objBox(o);
  if (!o.tint && !o.fl && !o.rot && (o.sc || 1) === 1) {
    const S = objSrc(o.s);
    if (S) {
      const f = rFull(S.r);
      if (S.hd) {
        const h = S.hd.r,
          liso = c.imageSmoothingEnabled;
        c.imageSmoothingEnabled = true;
        cola(c, S.hd.im, h[0], h[1], h[2], h[3], b.x, b.y, f[2], f[3]);
        c.imageSmoothingEnabled = liso;
      } else if (S.im !== VAZIA9) cola(c, S.im, f[0], f[1], f[2], f[3], b.x, b.y, f[2], f[3]);
    }
  } // direto do atlas: a placa de vídeo junta tudo num desenho só
  else {
    const cv = objCanvas(o);
    if (cv) poeCanvas(c, cv, b.x, b.y);
  }
  if (alpha < 1) c.globalAlpha = 1;
}
/* desenho animado (dungeons): teia balança presa no topo; cristal pulsa com brilho */
function drawObjAnim(c, o, alpha = 1) {
  const cv = objCanvas(o);
  if (!cv) return;
  const b = objBox(o);
  if (o.anim === 'sway') {
    const a = Math.sin(now / 900 + o.ph) * 0.07 + Math.sin(now / 370 + o.ph * 2) * 0.02;
    c.save();
    c.globalAlpha = alpha * 0.9;
    c.translate(b.x + b.w / 2, b.y);
    c.rotate(a);
    poeCanvas(c, cv, -b.w / 2, 0);
    c.restore();
    return;
  }
  drawObj(c, o, alpha);
  if (o.anim === 'pulse') {
    const k = 0.5 + 0.5 * Math.sin(now / 520 + o.ph),
      [r, g, bl] = o.ac;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.05 + 0.16 * k;
    poeCanvas(c, cv, b.x, b.y);
    c.globalAlpha = 0.12 + 0.18 * k;
    const R = Math.max(b.w, b.h) * (0.5 + 0.1 * k);
    c.drawImage(
      glowTex(o.hx || (o.hx = '#' + [r, g, bl].map(v => v.toString(16).padStart(2, '0')).join(''))),
      b.x + b.w / 2 - R,
      b.y + b.h * 0.45 - R,
      R * 2,
      R * 2,
    );
    c.restore();
    if (Math.random() < 0.04)
      part({
        x: b.x + b.w * Math.random(),
        y: b.y + b.h * Math.random() * 0.7,
        vy: rnd(-24, -8),
        life: 900,
        s0: 3,
        col: o.hx || '#ffffff',
      });
  }
}
/* quadros que um objeto bloqueia quando é colocado no editor */
function objFoot(o) {
  if (chaoObj(o.s)) return [];
  {
    const V9 = visObj(o),
      pe = V9 && V9.r ? V9.v.pe || [] : A.pe9 && o.s[0] === 'x' && A.pe9[o.s.slice(2)];
    if (pe) {
      const b = objBox(o),
        k = o.sc || 1,
        e = (V9 ? V9.fl : o.fl) ? -1 : 1,
        cx = Math.floor(b.cx / T),
        y = Math.floor((b.foot - 4) / T);
      if (k === 1) return pe.map(([i, j]) => [cx + i * e, y - j]);
      const S9 = new Set(pe.map(q => q[0] + ',' + q[1])),
        L = [],
        mi = Math.ceil(Math.max(0, ...pe.map(q => Math.abs(q[0]))) * k + 1),
        mj = Math.ceil(Math.max(0, ...pe.map(q => q[1])) * k + 1);
      for (let j = 0; j <= mj; j++)
        for (let i = -mi; i <= mi; i++)
          if (S9.has(Math.round(i / k) + ',' + Math.floor(j / k))) L.push([cx + i * e, y - j]);
      return L;
    }
  }
  const b0 = objBox(o),
    b = { ...b0, w: b0.lw || b0.w, h: b0.lh || b0.h },
    s = o.s.replace(/^[dx]:/, ''),
    tw = Math.max(1, Math.round(b.w / T)),
    tiles = [];
  let fw = 1,
    fh = 1;
  const linha = (k, h) => {
    const c = Math.floor(b.cx / T),
      y = Math.floor((b.foot - 4) / T),
      d = k >> 1,
      sh = k % 2 ? 0 : Math.round(b.cx / T) - c;
    for (let j = 0; j < h; j++) for (let i = 0; i < k; i++) tiles.push([c - d + sh + i, y - j]);
    return tiles;
  }; // peças da v36: largura e fundo em quadros
  const V36 = {
    castelo: [21, 7],
    muralha_v: [1, 3],
    muralha: [3, 1],
    torre_muralha: [2, 2],
    farol: [3, 2],
    veleiro: [8, 2],
    portal_rachado: [6, 2],
    torre_ruina: [3, 3],
    estatua_sombria: [2, 2],
    altar_arcano: [4, 2],
    cristal_gigante: [3, 2],
    trono: [4, 2],
    mesa_banquete: [5, 1],
    banco_longo: [5, 1],
    cama_real: [3, 3],
    lareira_real: [4, 1],
    estante_real: [3, 1],
    fogao_real: [3, 1],
    balcao_cozinha: [3, 1],
    mesa_mapa: [3, 1],
    grade_cela: [3, 1],
    muro_ruina: [4, 1],
    tumulo_arcano: [3, 1],
    coluna_arcana_q: [2, 1],
    iglu: [3, 2],
    coreto: [4, 3],
    estatua_urso: [2, 2],
    estatua_rei: [2, 1],
    tonel: [2, 1],
    guarita: [2, 1],
    pedra_viagem: [2, 1],
    armadura: [1, 1],
    coluna_salao: [1, 1],
    coluna_arcana: [1, 1],
    pedestal_livro: [1, 1],
    braseiro_roxo: [1, 1],
    gaiola_alma: [1, 1],
    estandarte: [1, 1],
    arvore_morta: [1, 1],
    boneco_neve: [1, 1],
    aboboras: [2, 1],
    harpa: [1, 1],
    corvo: [1, 1],
    escada_porao: [2, 1],
  };
  {
    const k = s.replace(/_(areia|gelo)$/, ''),
      q = V36[k] || (/^castelo_/.test(s) ? V36.castelo : /^trono_/.test(s) ? V36.trono : null);
    if (q) return linha(q[0], q[1]);
    if (k === 'portao_castelo') {
      const y = Math.floor((b.foot - 4) / T),
        c = Math.floor(b.cx / T);
      for (let x = c - 4; x <= c + 4; x++)
        if (Math.abs((x + 0.5) * T - b.cx) > 42 * (o.sc || 1)) tiles.push([x, y], [x, y - 1]);
      return tiles;
    }
    if (k === 'arco_ruina') {
      const y = Math.floor((b.foot - 4) / T),
        c = Math.floor(b.cx / T);
      return [
        [c - 2, y],
        [c + 2, y],
      ];
    }
    if (/^(quadro_rei|vitral|trigo)/.test(k)) return [];
  }
  if (
    /^(house|temple|tent|fbed|sfbed|cas|sobrado|cabana|celeiro|capela|ferraria|iurta|barraca|moinho|torre_vigia|torre_mago|tenda_l)/.test(
      s,
    )
  ) {
    fw = Math.max(1, Math.floor(b.w / T) - 1);
    fh = Math.max(1, Math.round(b.h / T) - 1);
  } else if (/^(muro_pedra_v|cerca_viva_v|cerca_ferro_v)/.test(s)) {
    fw = 1;
    fh = Math.max(1, Math.round(b.h / T) - 1);
  } else if (/^(portao_pedra)/.test(s)) {
    const y = Math.floor((b.foot - 4) / T),
      c = Math.floor(b.cx / T),
      k = Math.round(b.w / T / 2);
    for (let x = c - k; x <= c + k; x++) if (Math.abs((x + 0.5) * T - b.cx) > 34 * (o.sc || 1)) tiles.push([x, y]);
    return tiles;
  } else if (/^(arco_flores|varal|ponte)/.test(s))
    return tiles; // dá para passar por baixo ou por cima
  else if (/^(muro_pedra|cerca_|palicada|portao_ferro)/.test(s)) {
    fw = Math.max(1, Math.round((b.lw || b.w) / T));
    fh = 1;
  } else if (
    /^(stall|banca|carr|fonte_p|estatua_d|ossada|crates|carts|fountain|boulder|rcluster|mboulder|big|maple|sword)/.test(
      s,
    )
  ) {
    fw = Math.max(1, tw - 1);
    fh = Math.max(1, Math.round(b.h / T / 2.4));
  } else if (
    /^(oak|cherry|apple|pine|tall|xtree|bcry1|gcry1|pcry1|rcry1|column|well|anvil|stove|cauldron|lion|goddess|pillar|portal|bench|barrels|urn|lamp|brazier|chest|potted|rowboat|beds|fantoche|cama|mesa|cadeira|estante|lareira|armario|vaso|barril|roleta|veio|carrinho|escora|torre_muro|poste|lampiao|tocha|fogueira|braseiro|candelabro|lanterna|cogumelo|cristal|pedra_r|vagalumes|velas|placa|quadro|estatua|obelisco|relogio|poco|espantalho|colmeia|balanco|lenha|toco|tronco|mesa|guarda_sol|banco|canhao|suporte|alvo|bandeira|jardineira|ancora|rede|sino|caixas|sacos|barris|peixes|bigorna|ovelha|lapide|sarcofago|altar|gargula|jaula|tesouro|bau|livros|coluna_q|ovos|estalagmites|esqueleto|trono|espelho|alavanca|caldeirao)/.test(
      s,
    )
  ) {
    fw =
      /^(rowboat|bench|beds|portal|well|cama|mesa|lareira|roleta|veio|lenha|tronco|balanco|suporte|jardineira|rede|caixas|barris|peixes|bigorna|ovelha|sarcofago|altar|trono|quadro)/.test(
        s,
      )
        ? Math.max(1, tw - 1)
        : 1;
    fh = 1;
  } else return tiles; // flores, arbustos, grama: não bloqueiam
  const ftx = Math.floor((b.cx - (fw * T) / 2 + T / 2) / T),
    fty = Math.floor((b.foot - 4) / T);
  for (let dy = 0; dy < fh; dy++) for (let dx = 0; dx < fw; dx++) tiles.push([ftx + dx, fty - dy]);
  return tiles;
}
/* objetos na tela: guarda os objetos em faixas de 256 px para não percorrer o mapa inteiro a cada quadro */
function objsVis(M, x0, y0, x1, y1, list) {
  const n = M.objs.length;
  if (typeof CE !== 'undefined' && CE.on) M._fx = null;
  if (!M._fx || M._fxN !== n || M._fxO !== M.objs) {
    M._fx = new Map();
    M._fxN = n;
    M._fxO = M.objs;
    for (const o of M.objs) {
      const b = o._b || (o._b = objBox(o)),
        k = Math.floor(b.foot / 256);
      let L = M._fx.get(k);
      if (!L) M._fx.set(k, (L = []));
      L.push(o);
    }
  }
  for (let k = Math.floor(y0 / 256); k <= Math.floor((y1 + 400) / 256); k++) {
    const L = M._fx.get(k);
    if (L)
      for (const o of L) {
        const b = o._b || (o._b = objBox(o));
        if (b.x < x1 && b.x + b.w > x0 && b.foot > y0 && b.y < y1)
          list.push({ k: chaoObj(o.s) ? -1e6 + (o.by ?? b.foot) : (o.by ?? b.foot), o, b });
      }
  }
}

export {
  luzesObj,
  objBox,
  objSrc,
  objFoot,
  visObj,
  luzesDe,
  fumacasDe,
  chamasDe,
  drawObj,
  drawObjAnim,
  objsVis,
  chaoObj,
  allObjNames,
  objCanvas,
  rFull,
  VAZIA9,
  OBJC,
};
export function $set_objSrc(v) {
  return (objSrc = v);
}
export function $set_objCanvas(v) {
  return (objCanvas = v);
}
export function $set_objsVis(v) {
  return (objsVis = v);
}
