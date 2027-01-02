import '../../jogo/mundo/passagem.js'; // ordem de carga
import { A } from '../../core/estado.js';
import { $set_objSrc, objSrc, rFull, OBJC } from './objetos.js';
import { GFX } from './quadro.js';
import { teima } from '../../core/util.js';
/* peças da cidade em HD (v138/v139): mesmo tamanho e lugar no mapa, só o desenho tem mais detalhe.
   O desenho antigo continua em S.im/S.r (editor e miniaturas); o novo vai em S.hd.
   As folhas HD só são baixadas quando alguma peça delas aparece. */
const HD = new Map(),
  PAG = [];
function folhaHD(i) {
  let p = PAG[i];
  if (p) return p.ok ? p.im : null;
  p = PAG[i] = { im: teima(new Image()), ok: 0 };
  const pronta = () => {
    p.ok = 1;
    OBJC.clear();
  };
  p.im.onload = () => (p.im.decode ? p.im.decode().then(pronta, pronta) : pronta());
  p.im.src = `assets/hd/p${i}.webp?v=140`;
  return null;
}
{
  const s0 = objSrc;
  $set_objSrc(function (s) {
    const S = s0(s);
    if (!S || !A.hdPecas) return S;
    if (GFX.lvl === 'baixa') return S; // aparelho fraco fica com o desenho leve
    let H = HD.get(s);
    if (H && H.r === S.r && H.im === S.im) return H;
    const q = A.hdPecas.rects[s];
    if (!q) return S;
    const [i, x, y, w, h] = q,
      k = A.hdPecas.k,
      f = rFull(S.r);
    if (w !== f[2] * k || h !== f[3] * k) return S; // a peça mudou de desenho: fica a atual
    const im = folhaHD(i);
    if (!im) return S;
    H = { im: S.im, r: S.r, hd: { im, r: [x, y, w, h], k } };
    HD.set(s, H);
    return H;
  });
}
