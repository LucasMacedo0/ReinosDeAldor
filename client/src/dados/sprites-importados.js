import './dungeons/dungeons.js'; // ordem de carga
/* =====================================================================
   DESENHOS IMPORTADOS — imagens de monstros enviadas pelo modo ADM.
   Para deixar um desenho no código:
     1) Importe a imagem no ADM (Editores → Importar imagem de monstro)
     2) Baixe o PNG e coloque em assets/custom/
     3) Cole aqui a linha que o "Gerar código" mostrar
   No monstro, use spr: 'cu:nome'.
   fw/fh = tamanho de cada quadro. lpc: 1 = folha no formato LPC.
   ===================================================================== */
const CUSTOM_SPRITES = {
  // orc_verde: { file: 'assets/custom/orc_verde.png', fw: 48, fh: 72 },
};

export { CUSTOM_SPRITES };
