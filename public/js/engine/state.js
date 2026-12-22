/* =====================================================================
   ESTADO GLOBAL DO MUNDO — imagens carregadas (A), mapa atual, entidades,
   câmera e relógio. Todos os outros arquivos leem e mudam estas variáveis.
   ===================================================================== */
const A = { layers: {}, lpc: {}, st: {}, cu: {}, mon: {}, theme: {} };
let MAP = null, P = null, MONS = [], ALLY = [], PET = null, NPCE = [], CITIZ = [], CORPSES = [], ZONES = [], TX = [], RUN = null;
let now = performance.now(), dt = 16, camX = 0, camY = 0, zoom = 1.6, cw = 0, ch_ = 0, dpr = 1, vw = 0, vh = 0, eid = 0;
let goal = null, lastRegen = 0, lastSave = 0, lastStat = 0, WX = { type: 'clear', until: 0 }, WXP = [], amb = [10, 14, 34, .4];
