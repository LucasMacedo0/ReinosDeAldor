import '../../jogo/mundo/obras-arredores.js'; // ordem de carga
import { A } from '../../core/estado.js';
import { $set_objSrc, objSrc } from './objetos.js';
import { GFX } from './quadro.js';
/* peças da cidade em HD (v138): mesmo tamanho e lugar no mapa, só o desenho tem mais detalhe.
   O desenho antigo continua em S.im/S.r (editor e miniaturas); o novo vai em S.hd */
const HD = new Map();
{
  const s0 = objSrc;
  $set_objSrc(function (s) {
    const S = s0(s);
    if (!S || S.im !== A.cityAtlas || !A.hdCidade || !A.hdCidadeImg) return S;
    if (GFX.lvl === 'baixa') return S; // aparelho fraco fica com o desenho leve
    let H = HD.get(s);
    if (H === undefined || (H && H.r !== S.r)) {
      const r = A.hdCidade.rects[s];
      H = r ? { im: S.im, r: S.r, hd: { im: A.hdCidadeImg, r, k: A.hdCidade.k } } : null;
      HD.set(s, H);
    }
    return H || S;
  });
}
