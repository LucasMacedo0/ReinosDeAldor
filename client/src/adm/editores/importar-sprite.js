import './npcs.js'; // ordem de carga
import { esc, ri } from '../../core/util.js';
import { MONSTERS } from '../../dados/monstros.js';
import { A } from '../../core/estado.js';
import { ensureSprites, customSprites } from '../../motor/carregador.js';
import { openWin } from '../../interface/base.js';
import { lsSet, lsGet } from '../base.js';
import { openAdm } from '../painel.js';
import { bindCopy, codeBox, meKey, $set_meKey } from './monstros.js';
/* =====================================================================
   IMPORTAR IMAGEM DE MONSTRO — transforma uma imagem em pixel art e monta
   a folha de animação (3 colunas × 4 direções) que o jogo usa.

   Imagens que funcionam:
   • PNG com fundo transparente (o melhor resultado)
   • JPG, WEBP ou PNG com fundo de UMA cor lisa (o fundo é removido sozinho)
   • GIF: só o primeiro quadro
   • Um monstro por imagem, inteiro, de frente ou de lado, de 64 a 1024 px
   • Folha pronta do Stendhal (3 colunas × 4 linhas) ou do LPC (64×64 por quadro)
   ===================================================================== */
const SPR_LS = 'aldor-adm-sprites';
let SI = null;
function openSpriteImport() {
  SI = SI || {
    mode: 'single',
    h: 56,
    colors: 24,
    outline: 1,
    tol: 40,
    face: 'right',
    id: 'monstro_' + ri(100, 999),
    img: null,
    out: null,
  };
  openWin(
    'Importar imagem de monstro',
    `<div class="sihelp"><b>Que imagem posso usar?</b><ul>
    <li><b>PNG com fundo transparente</b> dá o melhor resultado.</li><li>JPG, WEBP ou PNG com <b>fundo de uma cor só</b> (branco, verde…) também servem: o fundo sai sozinho.</li>
    <li>Um monstro por imagem, inteiro, visto de frente ou de lado. Tamanho entre 64 e 1024 px.</li><li>GIF animado: só o primeiro quadro é usado.</li>
    <li>Já tem a animação pronta? Use "Folha 3×4 (Stendhal)" ou "Folha LPC (64×64)".</li></ul></div>
  <div class="af"><label>Arquivo<input type="file" id="siFile" accept="image/png,image/jpeg,image/webp,image/gif"></label>
    <label>Tipo<select id="siMode"><option value="single" ${SI.mode === 'single' ? 'selected' : ''}>Uma imagem (gera a animação)</option><option value="st" ${SI.mode === 'st' ? 'selected' : ''}>Folha 3×4 (Stendhal)</option><option value="lpc" ${SI.mode === 'lpc' ? 'selected' : ''}>Folha LPC (64×64)</option></select></label>
    <label>Nome do desenho (id)<input id="siId" value="${SI.id}"></label>
    <label>Altura no jogo (px)<input id="siH" type="range" min="24" max="128" value="${SI.h}"><small id="siHv">${SI.h} px</small></label>
    <label>Cores<select id="siC">${[8, 16, 24, 32, 64, 0].map(n => `<option value="${n}" ${SI.colors === n ? 'selected' : ''}>${n || 'sem limite'}</option>`).join('')}</select></label>
    <label>Fundo (tolerância)<input id="siT" type="range" min="0" max="120" value="${SI.tol}"></label>
    <label>A imagem olha para<select id="siF"><option value="right" ${SI.face === 'right' ? 'selected' : ''}>a direita</option><option value="left" ${SI.face === 'left' ? 'selected' : ''}>a esquerda</option><option value="front" ${SI.face === 'front' ? 'selected' : ''}>a frente</option></select></label>
    <label class="sel"><input type="checkbox" id="siO" ${SI.outline ? 'checked' : ''}> contorno escuro</label></div>
  <div class="siprev"><div><small>Original</small><canvas id="siOrig" width="160" height="160"></canvas></div><div><small>No jogo (andando)</small><canvas id="siAnim" width="160" height="160"></canvas></div><div><small>Folha gerada</small><canvas id="siSheet" width="240" height="240"></canvas></div></div>
  <div class="acts"><button class="gbtn" id="siSave" disabled>Salvar no jogo</button><button class="sbtn" id="siUse" disabled>Usar num monstro</button><button class="sbtn" id="siDl" disabled>Baixar PNG</button><button class="sbtn" id="siCode" disabled>Gerar código</button></div><div id="siOut"></div>
  ${
    Object.keys(customSprites()).length
      ? `<h4>Desenhos importados</h4><div class="chips">${Object.keys(customSprites())
          .map(k => `<span class="chip">cu:${k} <button data-sidel="${k}" aria-label="Apagar ${k}">✕</button></span>`)
          .join('')}</div>`
      : ''
  }`,
    {
      wide: 1,
      after: b => {
        const q = s => b.querySelector(s),
          upd = () => {
            SI.mode = q('#siMode').value;
            SI.h = +q('#siH').value;
            q('#siHv').textContent = SI.h + ' px';
            SI.colors = +q('#siC').value;
            SI.tol = +q('#siT').value;
            SI.face = q('#siF').value;
            SI.outline = q('#siO').checked;
            SI.id =
              q('#siId')
                .value.trim()
                .toLowerCase()
                .replace(/[^a-z0-9_]/g, '_') || SI.id;
            if (SI.img) siProcess(b);
          };
        ['#siMode', '#siH', '#siC', '#siT', '#siF', '#siO', '#siId'].forEach(s => q(s).addEventListener('change', upd));
        q('#siH').addEventListener('input', () => (q('#siHv').textContent = q('#siH').value + ' px'));
        q('#siFile').onchange = e => {
          const f = e.target.files[0];
          if (!f) return;
          if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) {
            q('#siOut').innerHTML = '<p class="bad">Formato não aceito. Use PNG, JPG, WEBP ou GIF.</p>';
            return;
          }
          const r = new FileReader();
          r.onload = () => {
            const im = new Image();
            im.onload = () => {
              SI.img = im;
              if (!q('#siId').value || q('#siId').value.startsWith('monstro_')) {
                SI.id =
                  f.name
                    .replace(/\.[^.]+$/, '')
                    .toLowerCase()
                    .replace(/[^a-z0-9_]/g, '_')
                    .slice(0, 24) || SI.id;
                q('#siId').value = SI.id;
              }
              upd();
            };
            im.onerror = () => (q('#siOut').innerHTML = '<p class="bad">Não consegui abrir essa imagem.</p>');
            im.src = r.result;
          };
          r.readAsDataURL(f);
        };
        q('#siSave').onclick = () => {
          const all = lsGet(SPR_LS, {});
          all[SI.id] = { data: SI.out.url, fw: SI.out.fw, fh: SI.out.fh, ...(SI.out.lpc ? { lpc: 1 } : {}) };
          lsSet(SPR_LS, all);
          delete A.cu[SI.id];
          ensureSprites(['cu:' + SI.id]);
          q('#siOut').innerHTML =
            `<p class="rew">Salvo! Agora o desenho <b>cu:${SI.id}</b> aparece na lista "Desenho" do editor de monstros.</p>`;
        };
        q('#siUse').onclick = async () => {
          q('#siSave').click();
          await ensureSprites(['cu:' + SI.id]);
          $set_meKey(meKey || 'rato');
          const base = { ...(MONSTERS[meKey] || MONSTERS.rato) };
          openAdm('Monstros');
          setTimeout(() => {
            const s = document.querySelector('#win [data-mf="spr"]');
            if (s) {
              s.value = 'cu:' + SI.id;
              s.dispatchEvent(new Event('change'));
            }
          }, 50);
        };
        q('#siDl').onclick = () => {
          const a = document.createElement('a');
          a.href = SI.out.url;
          a.download = SI.id + '.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
        };
        q('#siCode').onclick = () => {
          q('#siOut').innerHTML = codeBox(
            `  ${SI.id}: { file: 'assets/custom/${SI.id}.png', fw: ${SI.out.fw}, fh: ${SI.out.fh}${SI.out.lpc ? ', lpc: 1' : ''} },`,
            `1) Clique em "Baixar PNG" e coloque o arquivo em <b>client/public/assets/custom/${SI.id}.png</b>.<br>2) Cole esta linha dentro de CUSTOM_SPRITES em <b>client/src/dados/sprites-importados.js</b>.<br>3) No monstro, use o desenho <b>cu:${SI.id}</b>.`,
          );
          bindCopy(q('#siOut'));
        };
        b.querySelectorAll('[data-sidel]').forEach(
          x =>
            (x.onclick = () => {
              const all = lsGet(SPR_LS, {});
              delete all[x.dataset.sidel];
              lsSet(SPR_LS, all);
              openSpriteImport();
            }),
        );
        if (SI.img) siProcess(b);
      },
    },
  );
}
function siProcess(b) {
  const q = s => b.querySelector(s),
    im = SI.img;
  const oc = q('#siOrig'),
    og = oc.getContext('2d');
  og.clearRect(0, 0, 160, 160);
  const os = Math.min(160 / im.width, 160 / im.height);
  og.drawImage(im, (160 - im.width * os) / 2, (160 - im.height * os) / 2, im.width * os, im.height * os);
  let out;
  try {
    out = SI.mode === 'single' ? siSingle(im) : SI.mode === 'st' ? siSheetSt(im) : siSheetLpc(im);
  } catch (e) {
    q('#siOut').innerHTML = `<p class="bad">${esc(e.message)}</p>`;
    return;
  }
  SI.out = out;
  ['#siSave', '#siUse', '#siDl', '#siCode'].forEach(s => (q(s).disabled = false));
  q('#siOut').innerHTML = `<p class="mut">Quadro: ${out.fw} × ${out.fh} px${out.lpc ? ' (LPC)' : ''}.</p>`;
  const sc = q('#siSheet'),
    sg = sc.getContext('2d');
  sg.imageSmoothingEnabled = false;
  sg.clearRect(0, 0, 240, 240);
  const ss = Math.min(240 / out.cv.width, 240 / out.cv.height);
  sg.drawImage(out.cv, 0, 0, out.cv.width * ss, out.cv.height * ss);
  cancelAnimationFrame(SI.raf);
  const ac = q('#siAnim'),
    ag = ac.getContext('2d');
  ag.imageSmoothingEnabled = false;
  const loop = t => {
    if (!document.body.contains(ac)) return;
    ag.clearRect(0, 0, 160, 160);
    ag.fillStyle = 'rgba(0,0,0,.35)';
    ag.beginPath();
    ag.ellipse(80, 146, 30, 7, 0, 0, 7);
    ag.fill();
    const fr = Math.floor(t / 180) % 4,
      dir = Math.floor(t / 2200) % 4;
    if (out.lpc) {
      const row = [2, 3, 0, 1][dir];
      ag.drawImage(out.cv, (fr + 1) * 64, row * 64, 64, 64, 16, 16, 128, 128);
    } else {
      const row = [2, 1, 0, 3][dir],
        col = [0, 1, 2, 1][fr],
        s = Math.min(130 / out.fw, 130 / out.fh);
      ag.drawImage(
        out.cv,
        col * out.fw,
        row * out.fh,
        out.fw,
        out.fh,
        80 - (out.fw * s) / 2,
        148 - out.fh * s,
        out.fw * s,
        out.fh * s,
      );
    }
    SI.raf = requestAnimationFrame(loop);
  };
  SI.raf = requestAnimationFrame(loop);
}
/* tira o fundo de cor lisa a partir das bordas */
function siCut(im) {
  const W = Math.min(im.width, 1024),
    H = Math.round((im.height * W) / im.width),
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H),
    p = d.data,
    hasAlpha = [0, W - 1, (H - 1) * W, H * W - 1].some(i => p[i * 4 + 3] < 250);
  if (!hasAlpha && SI.tol > 0) {
    const cs = [0, W - 1, (H - 1) * W, H * W - 1].map(i => [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]),
      bg = [0, 1, 2].map(k => cs.reduce((a, v) => a + v[k], 0) / 4),
      tol = SI.tol * SI.tol * 3;
    const seen = new Uint8Array(W * H),
      st = [];
    for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
    while (st.length) {
      const i = st.pop();
      if (seen[i]) continue;
      seen[i] = 1;
      const dr = p[i * 4] - bg[0],
        dg = p[i * 4 + 1] - bg[1],
        db = p[i * 4 + 2] - bg[2];
      if (dr * dr + dg * dg + db * db > tol) continue;
      p[i * 4 + 3] = 0;
      const x = i % W,
        y = (i / W) | 0;
      if (x > 0) st.push(i - 1);
      if (x < W - 1) st.push(i + 1);
      if (y > 0) st.push(i - W);
      if (y < H - 1) st.push(i + W);
    }
    g.putImageData(d, 0, 0);
  }
  let x0 = W,
    y0 = H,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (p[(y * W + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) throw new Error('A imagem ficou vazia. Diminua a tolerância do fundo.');
  const o = document.createElement('canvas');
  o.width = x1 - x0 + 1;
  o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}
/* reduz as cores (k-médias simples) e deixa o alfa duro, como pixel art */
function siPixel(src, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h),
    p = d.data,
    px = [];
  for (let i = 0; i < w * h; i++) {
    if (p[i * 4 + 3] < 110) {
      p[i * 4 + 3] = 0;
      continue;
    }
    p[i * 4 + 3] = 255;
    px.push(i);
  }
  const K = SI.colors;
  if (K && px.length > K) {
    let cen = Array.from({ length: K }, (_, k) => {
      const i = px[Math.floor((k * px.length) / K)] * 4;
      return [p[i], p[i + 1], p[i + 2]];
    });
    const lab = new Int32Array(px.length);
    for (let it = 0; it < 8; it++) {
      const sum = cen.map(() => [0, 0, 0, 0]);
      px.forEach((i, j) => {
        let best = 0,
          bd = 1e9;
        for (let k = 0; k < K; k++) {
          const dr = p[i * 4] - cen[k][0],
            dg = p[i * 4 + 1] - cen[k][1],
            db = p[i * 4 + 2] - cen[k][2],
            dd = dr * dr + dg * dg + db * db;
          if (dd < bd) {
            bd = dd;
            best = k;
          }
        }
        lab[j] = best;
        const s = sum[best];
        s[0] += p[i * 4];
        s[1] += p[i * 4 + 1];
        s[2] += p[i * 4 + 2];
        s[3]++;
      });
      cen = cen.map((c0, k) =>
        sum[k][3] ? [sum[k][0] / sum[k][3], sum[k][1] / sum[k][3], sum[k][2] / sum[k][3]] : c0,
      );
    }
    px.forEach((i, j) => {
      const c0 = cen[lab[j]];
      p[i * 4] = c0[0];
      p[i * 4 + 1] = c0[1];
      p[i * 4 + 2] = c0[2];
    });
  }
  if (SI.outline) {
    const a = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) a[i] = p[i * 4 + 3] ? 1 : 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (a[i]) continue;
        if ((x > 0 && a[i - 1]) || (x < w - 1 && a[i + 1]) || (y > 0 && a[i - w]) || (y < h - 1 && a[i + w])) {
          p[i * 4] = 22;
          p[i * 4 + 1] = 16;
          p[i * 4 + 2] = 14;
          p[i * 4 + 3] = 255;
        }
      }
  }
  g.putImageData(d, 0, 0);
  return c;
}
function siSingle(im) {
  const cut = siCut(im),
    pad = SI.outline ? 2 : 0,
    h = SI.h,
    w = Math.max(8, Math.round((cut.width * h) / cut.height));
  if (w > 200) throw new Error('A imagem é larga demais. Corte as sobras dos lados.');
  const base = siPixel(cut, w + pad, h + pad),
    fw = Math.ceil((w + pad + 8) / 4) * 4,
    fh = h + pad + 8;
  const sheet = document.createElement('canvas');
  sheet.width = fw * 3;
  sheet.height = fh * 4;
  const g = sheet.getContext('2d');
  g.imageSmoothingEnabled = false;
  const frame = (col, row, flip, dark) => {
    const bob = col === 1 ? 0 : -2,
      sk = col === 0 ? 0.05 : col === 2 ? -0.05 : 0,
      cx = col * fw + fw / 2,
      by = row * fh + fh - 3 + bob;
    g.save();
    g.translate(cx, by);
    g.transform(1, 0, sk, 1, 0, 0);
    if (flip) g.scale(-1, 1);
    g.drawImage(base, -base.width / 2, -base.height);
    g.restore();
    if (dark) {
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.fillRect(col * fw, row * fh, fw, fh);
      g.restore();
    }
  };
  const flipR = SI.face === 'left',
    flipL = SI.face !== 'left';
  for (let col = 0; col < 3; col++) {
    frame(col, 0, false, true);
    frame(col, 1, flipR, false);
    frame(col, 2, false, false);
    frame(col, 3, flipL, false);
  }
  return { cv: sheet, fw, fh, url: sheet.toDataURL('image/png') };
}
function siSheetSt(im) {
  if (im.width % 3 || im.height % 4)
    throw new Error(`A folha precisa ter 3 colunas e 4 linhas do mesmo tamanho (a sua tem ${im.width}×${im.height}).`);
  const fw = im.width / 3,
    fh = im.height / 4,
    c = document.createElement('canvas');
  c.width = im.width;
  c.height = im.height;
  c.getContext('2d').drawImage(im, 0, 0);
  return { cv: c, fw, fh, url: c.toDataURL('image/png') };
}
function siSheetLpc(im) {
  if (im.width < 576 || im.height % 64) throw new Error('A folha LPC precisa ter quadros de 64×64 (ex.: 832×1344).');
  const rows = im.height / 64,
    c = document.createElement('canvas');
  c.width = 832;
  c.height = 17 * 64;
  const g = c.getContext('2d');
  const map =
    rows >= 21
      ? [8, 9, 10, 11, 0, 1, 2, 3, 12, 13, 14, 15, 16, 17, 18, 19, 20]
      : Array.from({ length: Math.min(17, rows) }, (_, i) => i);
  map.forEach((src, dst) => {
    if (src < rows) g.drawImage(im, 0, src * 64, Math.min(832, im.width), 64, 0, dst * 64, Math.min(832, im.width), 64);
  });
  return { cv: c, fw: 64, fh: 64, lpc: 1, url: c.toDataURL('image/png') };
}

export { openSpriteImport };
