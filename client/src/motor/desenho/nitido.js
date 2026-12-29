/* =====================================================================
   UPSCALING (v173) — o mundo é desenhado menor e a placa de vídeo aumenta
   para o tamanho da tela realçando os contornos. No Automático só entra se
   o jogo está lento, e só fica se o FPS subiu de verdade neste aparelho.
   ===================================================================== */
import { cw, ch_ } from '../../core/estado.js';
import { CELULAR } from './carimbos.js';
import { GFX, cv, fpsBom, resize, semPlaca } from './quadro.js';

const le = k => {
  try {
    return localStorage.getItem(k) || '';
  } catch (e) {
    return '';
  }
};
const grava = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch (e) {}
};
/* modo: auto, on, off. fase: 0 = ainda não testou, 1 = medindo, 2 = ficou, 3 = não ajudou */
const UPS = {
  modo: le('aldor-ups') || 'auto',
  fase: 0,
  on: false,
  base: 0,
  n: 0,
  L: [],
  ruim: false,
  c: null,
  gl: null,
};
if (!['auto', 'on', 'off'].includes(UPS.modo)) UPS.modo = 'auto';
/* não ajudou hoje: só tenta de novo amanhã */
const hoje = () => String(Math.floor(Date.now() / 864e5));
if (UPS.modo === 'auto' && le('aldor-ups-nao') === hoje()) UPS.fase = 3;

const VERT = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
/* aumento Catmull-Rom em 5 leituras, preso entre os vizinhos para não criar halo, e realce que diminui onde já há contraste */
const FRAG = `precision highp float;varying vec2 u;uniform sampler2D t;uniform vec2 s;
void main(){vec2 q=u*s-.5,f=fract(q),c=(floor(q)+.5)/s,d=1./s;
vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
vec2 a=c-d,b=c+d*(w2/w12),e=c+2.*d;
vec4 r=vec4(texture2D(t,vec2(b.x,a.y)).rgb,1.)*(w12.x*w0.y)+vec4(texture2D(t,vec2(a.x,b.y)).rgb,1.)*(w0.x*w12.y)
+vec4(texture2D(t,b).rgb,1.)*(w12.x*w12.y)+vec4(texture2D(t,vec2(e.x,b.y)).rgb,1.)*(w3.x*w12.y)+vec4(texture2D(t,vec2(b.x,e.y)).rgb,1.)*(w12.x*w3.y);
vec3 m=r.rgb/r.a,n=texture2D(t,u-vec2(0.,d.y)).rgb,g=texture2D(t,u+vec2(0.,d.y)).rgb,o=texture2D(t,u-vec2(d.x,0.)).rgb,l=texture2D(t,u+vec2(d.x,0.)).rgb;
vec3 k=texture2D(t,u).rgb,mi=min(k,min(min(n,g),min(o,l))),ma=max(k,max(max(n,g),max(o,l)));
m=clamp(m,mi,ma);
vec3 z=sqrt(clamp(min(mi,1.-ma)/max(ma,vec3(.004)),0.,1.))*-.15;
gl_FragColor=vec4(clamp(((n+g+o+l)*z+m)/(1.+4.*z),0.,1.),1.);}`;

function liga() {
  if (UPS.gl) return true;
  if (UPS.ruim || semPlaca()) return !(UPS.ruim = true);
  const c = document.createElement('canvas');
  c.id = 'cvN';
  c.setAttribute('aria-hidden', 'true');
  let gl = null;
  try {
    gl = c.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: !UPS.teste,
    });
  } catch (e) {}
  if (!gl) return !(UPS.ruim = true);
  const p = gl.createProgram();
  for (const [t, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ]) {
    const s = gl.createShader(t);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return !(UPS.ruim = true);
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'p');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  UPS.tam = gl.getUniformLocation(p, 's');
  c.addEventListener('webglcontextlost', () => desiste());
  UPS.c = c;
  UPS.gl = gl;
  cv.after(c);
  return true;
}
/* tira a camada: o mundo volta a aparecer direto, na nitidez de antes */
function solta() {
  UPS.on = false;
  if (UPS.c) {
    UPS.c.remove();
    const x = UPS.gl.getExtension('WEBGL_lose_context');
    UPS.gl = UPS.c = null;
    if (x) x.loseContext();
  }
  cv.style.opacity = '';
}
function desiste() {
  if (!UPS.on) return;
  UPS.ruim = true;
  UPS.fase = 3;
  solta();
  resize();
}
function setUps(modo) {
  UPS.modo = modo;
  UPS.fase = 0;
  UPS.L = [];
  UPS.n = 0;
  grava('aldor-ups', modo);
  grava('aldor-ups-nao', '');
  if (modo === 'on') UPS.on = liga();
  else solta();
  resize();
}
/* quanto o mundo é desenhado menor. Recebe e devolve pontos por unidade de tela */
function menor(d) {
  if (!UPS.on) return d;
  return Math.min(d, Math.max(d * 0.72, !CELULAR ? 0.8 : GFX.lvl === 'baixa' ? 0.9 : 1.25));
}
/* a cada medida de FPS (3 s). true = está medindo, e ninguém mais mexe na qualidade */
function upsMede(fps) {
  if (UPS.modo !== 'auto' || UPS.fase > 1) return false;
  if (!UPS.fase) {
    if (GFX.mode !== 'auto' || fps >= fpsBom(46)) return void (UPS.L = []) || false;
    UPS.L.push(fps);
    if (UPS.L.length < 3) return false;
    UPS.base = UPS.L.reduce((a, b) => a + b) / UPS.L.length;
    UPS.L = [];
    if (!liga()) {
      UPS.fase = 3;
      return false;
    }
    UPS.on = true;
    UPS.fase = 1;
    UPS.n = 0;
    resize();
    return true;
  }
  if (++UPS.n < 2) return true; // a primeira medida pega a troca
  UPS.L.push(fps);
  if (UPS.L.length < 3) return true;
  const m = UPS.L.reduce((a, b) => a + b) / UPS.L.length;
  UPS.L = [];
  if (m >= UPS.base * 1.12) UPS.fase = 2;
  else {
    UPS.fase = 3;
    grava('aldor-ups-nao', hoje());
    solta();
    resize();
  }
  return false;
}
/* depois de cada quadro do mundo */
function upsPinta() {
  if (!UPS.on || !UPS.gl) return;
  const gl = UPS.gl,
    c = UPS.c;
  let d = Math.min(window.devicePixelRatio || 1, 2.5);
  const mp = cw * ch_ * d * d;
  if (mp > 3.2e6) d *= Math.sqrt(3.2e6 / mp);
  const w = Math.max(1, Math.round(cw * d)),
    h = Math.max(1, Math.round(ch_ * d));
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
    gl.viewport(0, 0, w, h);
  }
  gl.uniform2f(UPS.tam, cv.width, cv.height);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cv);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (cv.style.opacity !== '0') cv.style.opacity = '0'; // só some depois que a camada já tem imagem
}
/* escolha guardada de uma visita anterior */
function upsInicia() {
  if (UPS.modo === 'on' && !UPS.on && !UPS.ruim) {
    UPS.on = liga();
    if (UPS.on) resize();
  }
}

export { UPS, menor, setUps, upsInicia, upsMede, upsPinta };
