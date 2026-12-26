import '../dados/icones/habilidades.js'; // ordem de carga
/* =====================================================================
   ESTADO GLOBAL DO MUNDO — imagens carregadas (A), mapa atual, entidades,
   câmera e relógio. Todos os outros arquivos leem e mudam estas variáveis.
   ===================================================================== */
const A = { layers: {}, lpc: {}, st: {}, cu: {}, mon: {}, theme: {} };
let MAP = null,
  P = null,
  MONS = [],
  ALLY = [],
  PET = null,
  NPCE = [],
  CITIZ = [],
  CORPSES = [],
  ZONES = [],
  TX = [],
  RUN = null;
let now = performance.now(),
  dt = 16,
  camX = 0,
  camY = 0,
  zoom = 1.6,
  cw = 0,
  ch_ = 0,
  dpr = 1,
  vw = 0,
  vh = 0,
  eid = 0;
let goal = null,
  lastRegen = 0,
  lastSave = 0,
  lastStat = 0,
  WX = { type: 'clear' },
  amb = [10, 14, 34, 0.4];

export {
  P,
  RUN,
  MAP,
  A,
  now,
  camY,
  camX,
  dpr,
  zoom,
  vh,
  vw,
  dt,
  NPCE,
  eid,
  MONS,
  TX,
  CORPSES,
  ALLY,
  ZONES,
  lastRegen,
  goal,
  CITIZ,
  PET,
  WX,
  ch_,
  cw,
  amb,
  lastSave,
  lastStat,
};
export function $set_MAP(v) {
  return (MAP = v);
}
export function $set_P(v) {
  return (P = v);
}
export function $set_MONS(v) {
  return (MONS = v);
}
export function $set_ALLY(v) {
  return (ALLY = v);
}
export function $set_PET(v) {
  return (PET = v);
}
export function $set_NPCE(v) {
  return (NPCE = v);
}
export function $set_CITIZ(v) {
  return (CITIZ = v);
}
export function $set_CORPSES(v) {
  return (CORPSES = v);
}
export function $set_ZONES(v) {
  return (ZONES = v);
}
export function $set_TX(v) {
  return (TX = v);
}
export function $set_RUN(v) {
  return (RUN = v);
}
export function $set_now(v) {
  return (now = v);
}
export function $set_dt(v) {
  return (dt = v);
}
export function $set_camX(v) {
  return (camX = v);
}
export function $set_camY(v) {
  return (camY = v);
}
export function $set_zoom(v) {
  return (zoom = v);
}
export function $set_cw(v) {
  return (cw = v);
}
export function $set_ch_(v) {
  return (ch_ = v);
}
export function $set_dpr(v) {
  return (dpr = v);
}
export function $set_vw(v) {
  return (vw = v);
}
export function $set_vh(v) {
  return (vh = v);
}
export function $set_eid(v) {
  return (eid = v);
}
export function $set_goal(v) {
  return (goal = v);
}
export function $set_lastRegen(v) {
  return (lastRegen = v);
}
export function $set_lastSave(v) {
  return (lastSave = v);
}
export function $set_lastStat(v) {
  return (lastStat = v);
}
export function $set_WX(v) {
  return (WX = v);
}
