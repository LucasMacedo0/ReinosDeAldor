/* Monstros em alta (v89): modelo SDF -> quadro RGBA pronto (textura presa ao corpo, luz, sombra, contorno e brilho).
   Fica aberto e lê um quadro atrás do outro. Baseado em sdf2.c — Reinos de Aldor (código original).
   Entrada (stdin, texto):
     W H S OX OY ELEV
     NG  (grupos)      depois NG linhas:  k
     NP  (primitivas)  depois NP linhas:  type group sub  a0 a1 a2  b0 b1 b2  r0 r1 r2  rr  m00..m22
   Tipos: 0 esfera(a,r0) 1 elipsoide(a,r,M) 2 cone arredondado(a,b,r0,r1) 3 caixa arredondada(a,r,rr,M)
          4 toro(a,r0=R,r1=r,M) 5 cilindro(a,r0=raio,r1=meia altura,rr,M)
   Saída (stdout, binário float32): H*W*6 = grupo, profundidade, nx, ny, nz, cobertura */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef struct { float x, y, z; } v3;
static v3 V(float x, float y, float z) { v3 r = { x, y, z }; return r; }
static v3 sub(v3 a, v3 b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
static v3 add(v3 a, v3 b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); }
static v3 mul(v3 a, float s) { return V(a.x * s, a.y * s, a.z * s); }
static float dot(v3 a, v3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static float len(v3 a) { return sqrtf(dot(a, a)); }
static float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
typedef struct { int t, g, s; v3 a, b, r; float rr; float m[9]; } Prim;
static int NG, NP; static float *GK; static Prim *PR;
static v3 rot(const float *m, v3 p) { /* q = M^T p */ return V(m[0] * p.x + m[3] * p.y + m[6] * p.z, m[1] * p.x + m[4] * p.y + m[7] * p.z, m[2] * p.x + m[5] * p.y + m[8] * p.z); }
static float sdRoundCone(v3 p, v3 a, v3 b, float r1, float r2) {
  v3 ba = sub(b, a); float l2 = dot(ba, ba); if (l2 < 1e-6f) return len(sub(p, a)) - r1;
  float rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1.0f / l2; v3 pa = sub(p, a); float y = dot(pa, ba), z = y - l2;
  v3 xv = sub(mul(pa, l2), mul(ba, y)); float x2 = dot(xv, xv), y2 = y * y * l2, z2 = z * z * l2;
  float k = (rr > 0 ? 1.f : -1.f) * rr * rr * x2;
  if ((z > 0 ? 1.f : -1.f) * a2 * z2 > k) return sqrtf(x2 + z2) * il2 - r2;
  if ((y > 0 ? 1.f : -1.f) * a2 * y2 < k) return sqrtf(x2 + y2) * il2 - r1;
  return (sqrtf(x2 * a2 * il2) + y * rr) * il2 - r1;
}
static float sdCappedCone(v3 p, v3 a, v3 b, float ra, float rb) {
  float rba = rb - ra; v3 ba = sub(b, a), pa = sub(p, a); float baba = dot(ba, ba), papa = dot(pa, pa), paba = dot(pa, ba) / baba;
  float x = sqrtf(fmaxf(papa - paba * paba * baba, 0.f)); float cax = fmaxf(0.f, x - ((paba < .5f) ? ra : rb)), cay = fabsf(paba - .5f) - .5f;
  float k = rba * rba + baba, f = clampf((rba * (x - ra) + paba * baba) / k, 0.f, 1.f); float cbx = x - ra - f * rba, cby = paba - f;
  float s = (cbx < 0.f && cay < 0.f) ? -1.f : 1.f; return s * sqrtf(fminf(cax * cax + cay * cay * baba, cbx * cbx + cby * cby * baba));
}
static float prim(const Prim *q, v3 p) {
  v3 d = sub(p, q->a);
  switch (q->t) {
  case 0: return len(d) - q->r.x;
  case 1: { v3 l = rot(q->m, d); v3 a = V(l.x / q->r.x, l.y / q->r.y, l.z / q->r.z), b = V(l.x / (q->r.x * q->r.x), l.y / (q->r.y * q->r.y), l.z / (q->r.z * q->r.z)); float k0 = len(a), k1 = len(b); return k1 < 1e-6f ? -fminf(q->r.x, fminf(q->r.y, q->r.z)) : k0 * (k0 - 1.f) / k1; }
  case 2: return sdRoundCone(p, q->a, q->b, q->r.x, q->r.y);
  case 3: { v3 l = rot(q->m, d); v3 w = V(fabsf(l.x) - q->r.x + q->rr, fabsf(l.y) - q->r.y + q->rr, fabsf(l.z) - q->r.z + q->rr); v3 m = V(fmaxf(w.x, 0), fmaxf(w.y, 0), fmaxf(w.z, 0)); return len(m) + fminf(fmaxf(w.x, fmaxf(w.y, w.z)), 0.f) - q->rr; }
  case 4: { v3 l = rot(q->m, d); float a = sqrtf(l.x * l.x + l.z * l.z) - q->r.x; return sqrtf(a * a + l.y * l.y) - q->r.y; }
  case 6: return sdCappedCone(p, q->a, q->b, q->r.x, q->r.y);
  case 5: { v3 l = rot(q->m, d); float dx = sqrtf(l.x * l.x + l.z * l.z) - q->r.x + q->rr, dy = fabsf(l.y) - q->r.y + q->rr; float ox = fmaxf(dx, 0), oy = fmaxf(dy, 0); return fminf(fmaxf(dx, dy), 0.f) + sqrtf(ox * ox + oy * oy) - q->rr; }
  }
  return 1e9f;
}
static float smin(float a, float b, float k) { if (k <= 0) return fminf(a, b); float h = clampf(.5f + .5f * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); }

#include <omp.h>
#include <string.h>
#define MG 256
static v3 c3_[8192]; static float r3_[8192], MK; /* esfera que envolve cada peça: pula as que estão longe */
static float cx_[8192], cy_[8192], cr_[8192]; /* círculo de cada primitiva na tela */
typedef struct { int n; int *id; } List;
static float scene(v3 p, int *gid, const int *id, int n) {
  float GD[MG], bb = 1e9f; for (int g = 0; g < NG; g++) GD[g] = 1e9f;
  for (int j = 0; j < n; j++) { const Prim *q = &PR[id[j]]; v3 e = sub(p, c3_[id[j]]); float lim = (q->s ? 0.f : bb) + MK + r3_[id[j]]; if (lim > 0 && dot(e, e) > lim * lim) continue; float d = prim(q, p); if (!q->s && d < bb) bb = d; if (q->s) GD[q->g] = fmaxf(GD[q->g], -d); else GD[q->g] = GD[q->g] > 1e8f ? d : smin(GD[q->g], d, GK[q->g]); }
  float best = 1e9f; int bg = -1; for (int g = 0; g < NG; g++) if (GD[g] < best) { best = GD[g]; bg = g; }
  if (gid) *gid = bg; return best;
}

/* ---- ruído ---- */
static inline float h3(int x, int y, int z) { unsigned n = (unsigned)x * 374761393u + (unsigned)y * 668265263u + (unsigned)z * 2147483647u; n = (n ^ (n >> 13)) * 1274126177u; n ^= n >> 16; return (n & 0xffffff) / 16777216.f; }
static float ns(float x, float y, float z) { int i = floorf(x), j = floorf(y), k = floorf(z); float a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
#define L(p, q, t) ((p) + ((q) - (p)) * (t))
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), a), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c); }
static float fbm(v3 p) { return ns(p.x, p.y, p.z) * .55f + ns(p.x * 2.1f, p.y * 2.1f, p.z * 2.1f) * .3f + ns(p.x * 4.3f, p.y * 4.3f, p.z * 4.3f) * .15f; }
static void cel(v3 p, float *f1, float *f2, float *id) { int i = floorf(p.x), j = floorf(p.y), k = floorf(p.z); float a = 9, b = 9, q = 0; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { int X = i + x, Y = j + y, Z = k + z; v3 c = V(X + .15f + .7f * h3(X, Y, Z), Y + .15f + .7f * h3(X + 71, Y, Z), Z + .15f + .7f * h3(X, Y + 53, Z)); float d = len(sub(p, c)); if (d < a) { b = a; a = d; q = h3(X, Y, Z + 17); } else if (d < b) b = d; } *f1 = a; *f2 = b; *id = q; }
typedef struct { float c[3], c2[3]; float met; int tx; float sc, bp; } Mat; static Mat *MT;
static _Thread_local float TN; /* posição ao longo da peça: -1 na raiz, 1 na ponta */
/* altura da textura (0..1). tx: 0 lisa 1 pelo 2 escama 3 pedra 4 metal 5 pano 6 osso 7 madeira 8 gelo 9 luz 10 pena 11 membrana 12 pele de músculo */
static float tex(const Mat *m, v3 p, float *mix) {
  float s = m->sc, a, b, c, h = .5f; *mix = 0;
  switch (m->tx) {
  case 1: { float w = ns(p.x * .35f, p.y * .35f, p.z * .35f) * 2.2f; h = ns((p.x + w) * 1.5f * s, p.y * .3f * s, (p.z - w) * 1.5f * s) * .7f + ns(p.x * 3.1f * s, p.y * .6f * s, p.z * 3.1f * s) * .3f; *mix = clampf((h - .42f) * 2.4f, 0, 1) * .65f; break; }
  case 2: cel(V(p.x * .62f * s, p.y * .52f * s, p.z * .62f * s), &a, &b, &c); h = clampf((b - a) * 1.6f, 0, 1) * .75f + (1 - a) * .25f; *mix = c * .5f; break;
  case 3: { v3 q = V(p.x * .27f * s, p.y * .27f * s, p.z * .27f * s); cel(q, &a, &b, &c); float f = fbm(V(p.x * .7f * s, p.y * .7f * s, p.z * .7f * s)); h = clampf((b - a) * 5, 0, 1) * .55f + f * .45f; *mix = clampf(f * .9f + c * .35f - .3f, 0, 1); break; }
  case 4: h = fbm(V(p.x * .5f * s, p.y * .5f * s, p.z * .5f * s)); *mix = clampf((h - .55f) * 2, 0, 1) * .6f; h = h * .5f + ns(p.x * 5, p.y * .8f, p.z * 5) * .2f; break;
  case 5: h = ns(p.x * .75f * s, p.y * .1f * s, p.z * .75f * s) * .8f + ns(p.x * 3, p.y * 3, p.z * 3) * .12f; *mix = (1 - h) * .5f; break;
  case 6: h = ns(p.x * 1.1f, p.y * .28f, p.z * 1.1f) * .6f + ns(p.x * 2.6f, p.y * 2.6f, p.z * 2.6f) * .4f; *mix = clampf((.5f - h) * 2.4f, 0, 1); break;
  case 7: h = ns(p.x * 1.6f, p.y * .16f, p.z * 1.6f); *mix = h * .7f; break;
  case 8: cel(V(p.x * .22f * s, p.y * .16f * s, p.z * .22f * s), &a, &b, &c); h = c; *mix = clampf((b - a) < .09f ? 1.f : c * .35f, 0, 1); break;
  case 10: { h = .5f + .5f * sinf(p.y * 4.2f * s - fabsf(p.x) * 5.f * s); float rq = clampf(1 - fabsf(p.x) * 3.4f * s, 0, 1); h = h * .2f + ns(p.x * 2, p.y * .5f, p.z * 2) * .3f + .35f + rq * .4f; float g = clampf((TN + .25f) / 1.1f, 0, 1); *mix = clampf(g * g * (3 - 2 * g) + (.5f - h) * .2f, 0, 1) * (1 - rq * .6f); break; }
  case 13: { h = ns(p.x * .9f, p.y * .16f, p.z * .9f) * .7f + ns(p.x * 2.6f, p.y * 1.2f, p.z * 2.6f) * .3f; float g = clampf((TN + .7f) / 1.7f, 0, 1); *mix = clampf(g * g + (h - .5f) * .35f, 0, 1); break; }
  case 11: cel(V(p.x * .16f * s, p.y * .12f * s, p.z * .16f * s), &a, &b, &c); h = 1 - clampf(1 - (b - a) * 7, 0, 1) * .8f; *mix = 1 - h; break;
  case 12: h = fbm(V(p.x * .42f * s, p.y * .3f * s, p.z * .42f * s)) * .75f + ns(p.x * 2.2f, p.y * 2.2f, p.z * 2.2f) * .25f; *mix = clampf((h - .5f) * 2.6f, 0, 1) * .55f; break;
  default: h = fbm(V(p.x * .5f, p.y * .5f, p.z * .5f)); *mix = clampf((h - .55f) * 2, 0, 1) * .3f;
  }
  return h;
}
static v3 nrm3(v3 a) { float l = len(a); return l > 1e-6f ? mul(a, 1 / l) : V(0, 1, 0); }
static v3 cross3(v3 a, v3 b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static void base(const Prim *q, v3 F[3]) { if (q->t == 2 || q->t == 6) { v3 y = nrm3(sub(q->b, q->a)), x = V(q->m[0], q->m[3], q->m[6]); x = sub(x, mul(y, dot(x, y))); if (len(x) < .2f) { x = V(q->m[2], q->m[5], q->m[8]); x = sub(x, mul(y, dot(x, y))); } x = nrm3(x); F[0] = x; F[1] = y; F[2] = cross3(x, y); } else { F[0] = V(q->m[0], q->m[3], q->m[6]); F[1] = V(q->m[1], q->m[4], q->m[7]); F[2] = V(q->m[2], q->m[5], q->m[8]); } }
static float ss(float a, float b, float x) { x = clampf((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
/* quadro: W H (finais) S(px por unidade, já em 2x) OX OY EL ; NG: k r g b r2 g2 b2 metal tx escala relevo ; NP como antes ; furia do brilho */
int main(void) {
  int W2, H2; float S, OX, OY, EL, GL;
  while (scanf("%d %d %f %f %f %f %f", &W2, &H2, &S, &OX, &OY, &EL, &GL) == 7) {
  int W = W2 * 2, H = H2 * 2;
  scanf("%d", &NG); GK = realloc(GK, sizeof(float) * (NG + 1)); MT = realloc(MT, sizeof(Mat) * (NG + 1));
  for (int i = 0; i < NG; i++) { Mat *m = &MT[i]; scanf("%f %f %f %f %f %f %f %f %d %f %f", &GK[i], m->c, m->c + 1, m->c + 2, m->c2, m->c2 + 1, m->c2 + 2, &m->met, &m->tx, &m->sc, &m->bp); }
  scanf("%d", &NP); PR = realloc(PR, sizeof(Prim) * (NP + 1));
  for (int i = 0; i < NP; i++) { Prim *q = &PR[i]; scanf("%d %d %d %f %f %f %f %f %f %f %f %f %f", &q->t, &q->g, &q->s, &q->a.x, &q->a.y, &q->a.z, &q->b.x, &q->b.y, &q->b.z, &q->r.x, &q->r.y, &q->r.z, &q->rr); for (int k = 0; k < 9; k++) scanf("%f", &q->m[k]); }
  float e = EL * (float)M_PI / 180.f; v3 R = V(1, 0, 0), U = V(0, cosf(e), -sinf(e)), D = V(0, -sinf(e), -cosf(e)), VW = mul(D, -1);
  v3 LG = nrm3(V(-.58f, .74f, .55f)), RM = nrm3(V(.8f, .25f, -.35f)), HF = nrm3(add(LG, VW));
  int *all = malloc(sizeof(int) * (NP + 1)); float mk = 0; for (int g = 0; g < NG; g++) mk = fmaxf(mk, GK[g]);
  for (int i = 0; i < NP; i++) { Prim *q = &PR[i]; all[i] = i; v3 c = q->a; float r = 0;
    switch (q->t) { case 0: r = q->r.x; break; case 1: r = fmaxf(q->r.x, fmaxf(q->r.y, q->r.z)); break; case 2: case 6: c = mul(add(q->a, q->b), .5f); r = len(sub(q->a, q->b)) * .5f + fmaxf(q->r.x, q->r.y); break; case 3: r = len(q->r); break; case 4: r = q->r.x + q->r.y; break; case 5: r = sqrtf(q->r.x * q->r.x + q->r.y * q->r.y); break; }
    c3_[i] = c; r3_[i] = r + .5f; MK = mk; cx_[i] = dot(c, R); cy_[i] = dot(c, U); cr_[i] = r + mk + 1.5f; }
  float *col = calloc((size_t)W * H * 4, sizeof(float)), *dep = malloc(sizeof(float) * W * H), *glo = calloc((size_t)W * H * 3, sizeof(float)); int *gr = malloc(sizeof(int) * W * H);
  for (int i = 0; i < W * H; i++) { dep[i] = 1e9f; gr[i] = -1; }
  const int B = 16;
  #pragma omp parallel for schedule(dynamic, 1)
  for (int bj = 0; bj < (H + B - 1) / B; bj++) { int *id = malloc(sizeof(int) * (NP + 1));
  for (int bi = 0; bi < (W + B - 1) / B; bi++) {
    float uc = ((bi + .5f) * B) / S - OX, vc = OY - ((bj + .5f) * B) / S, hr = B / S * .75f; int n = 0;
    for (int i = 0; i < NP; i++) { float dx = cx_[i] - uc, dy = cy_[i] - vc, rr = cr_[i] + hr; if (dx * dx + dy * dy < rr * rr) id[n++] = i; }
    if (!n) continue;
    for (int j = bj * B; j < (bj + 1) * B && j < H; j++) for (int i = bi * B; i < (bi + 1) * B && i < W; i++) {
      float u = (i + .5f) / S - OX, v = OY - (j + .5f) / S; v3 o = sub(add(mul(R, u), mul(U, v)), mul(D, 200.f)); float t = 60; int hit = 0, g = -1;
      for (int k = 0; k < 200 && t < 340; k++) { v3 p = add(o, mul(D, t)); float d = scene(p, &g, id, n); if (d < .02f) { hit = 1; break; } t += fmaxf(d * .9f, .02f); }
      if (!hit || g < 0) continue;
      v3 p = add(o, mul(D, t)); float h = .06f; const Mat *m = &MT[g];
      v3 N = nrm3(V(scene(add(p, V(h, 0, 0)), 0, id, n) - scene(sub(p, V(h, 0, 0)), 0, id, n), scene(add(p, V(0, h, 0)), 0, id, n) - scene(sub(p, V(0, h, 0)), 0, id, n), scene(add(p, V(0, 0, h)), 0, id, n) - scene(sub(p, V(0, 0, h)), 0, id, n)));
      float bd = 1e9f; int bp = id[0]; for (int k = 0; k < n; k++) { const Prim *q = &PR[id[k]]; if (q->g != g || q->s) continue; float d = prim(q, p); if (d < bd) { bd = d; bp = id[k]; } }
      v3 F[3]; base(&PR[bp], F); v3 l = sub(p, PR[bp].a); l = V(dot(l, F[0]) + bp * 7.3f, dot(l, F[1]), dot(l, F[2])); if (m->tx == 5) { F[0] = V(1, 0, 0); F[1] = V(0, 1, 0); F[2] = V(0, 0, 1); l = p; } float mx, m2;
      int q = j * W + i; dep[q] = t; gr[q] = g; if (m->tx == 99) continue; float *c = col + (size_t)q * 4; float nv = clampf(dot(N, VW), 0, 1); c[3] = 1;
      if (m->tx == 9) { float w = ss(.45f, 1.f, nv), z = ns(p.x * .42f, p.y * .16f, p.z * .42f) * .65f + ns(p.x * 1.1f, p.y * .5f, p.z * 1.1f) * .35f; z = ss(.3f, .72f, z); float f = .62f + .3f * w + .3f * z; for (int k = 0; k < 3; k++) { float x = m->c[k] * f + (1 - m->c[k]) * w * (.12f + .5f * z); c[k] = x; glo[q * 3 + k] = m->c[k] * (.6f + .4f * w); } continue; }
      { const Prim *z = &PR[bp]; float le = z->t == 2 || z->t == 6 ? len(sub(z->b, z->a)) : 0; TN = z->t == 1 ? dot(sub(p, z->a), F[1]) / z->r.y : le > 0 ? dot(sub(p, z->a), F[1]) / le * 2 - 1 : 0; } float hh = tex(m, l, &mx);
      if (m->bp > 0) { float E = .22f; float gx = (tex(m, V(l.x + E, l.y, l.z), &m2) - hh) / E, gy = (tex(m, V(l.x, l.y + E, l.z), &m2) - hh) / E, gz = (tex(m, V(l.x, l.y, l.z + E), &m2) - hh) / E;
        v3 G = add(add(mul(F[0], gx), mul(F[1], gy)), mul(F[2], gz)); if (m->tx == 8) G = V((hh - .5f) * .9f, (fmodf(hh * 7, 1) - .5f) * .9f, (fmodf(hh * 13, 1) - .5f) * .9f); G = sub(G, mul(N, dot(G, N))); N = nrm3(sub(N, mul(G, m->bp))); }
      float sh = 1, st = .9f; v3 q0 = add(p, mul(N, .45f)); for (int k = 0; k < 20 && st < 70; k++) { float d = scene(add(q0, mul(LG, st)), 0, all, NP); if (d < .03f) { sh = 0; break; } sh = fminf(sh, 6.f * d / st); st += fmaxf(d, .8f); }
      float ao = 0, w = 1; for (int k = 1; k <= 3; k++) { float z = k * k * .8f; float d = scene(add(p, mul(N, z)), 0, all, NP); ao += (z - fminf(d, z)) / z * w; w *= .7f; } ao = clampf(1 - ao * .46f, 0, 1);
      float nl = dot(N, LG), df = ss(-.18f, .95f, nl) * (.25f + .75f * sh), sky = .5f + .5f * N.y, rim = powf(1 - nv, 2.6f) * clampf(dot(N, RM) * .8f + .35f, 0, 1), nh = clampf(dot(N, HF), 0, 1);
      float cav = .62f + .38f * ss(.1f, .6f, hh); if (m->tx == 5 || m->tx == 8 || m->tx == 4) cav = .85f + .15f * hh; if (m->tx == 10) cav = .8f + .24f * hh; if (m->tx == 13) cav = .8f + .3f * hh;
      static const float K[3] = { 1.22f, 1.12f, .94f }, A[3] = { .40f, .45f, .62f }, Q[3] = { .16f, .10f, .07f }, RC[3] = { .55f, .72f, 1.0f };
      for (int k = 0; k < 3; k++) { float a = (m->c[k] + (m->c2[k] - m->c[k]) * mx) * cav; float L_ = K[k] * df * (.55f + .45f * ao) + A[k] * (.35f + .65f * sky) * ao + Q[k] * (1 - sky) * ao; float x = a * L_;
        if (m->met > 0) { v3 rf = sub(mul(N, 2 * dot(N, VW)), VW); float en = ss(-.15f, .35f, rf.y) * .55f + ss(.55f, .75f, rf.y) * .5f; x = x * (1 - .35f * m->met) + a * en * m->met * .9f * ao + (.6f + .4f * m->c[k]) * powf(nh, 34) * m->met * .95f * sh; }
        else x += powf(nh, m->tx == 8 ? 50 : 14) * (m->tx == 8 ? .8f : m->tx == 2 ? .22f : m->tx == 1 || m->tx == 5 ? .03f : .12f) * sh;
        if (m->tx == 8) x += m->c[k] * (.22f + .3f * powf(1 - nv, 1.5f)); if (m->tx == 11 || m->tx == 13) x += m->c2[k] * .18f;
        x += rim * RC[k] * (.16f + .34f * a) * ao; c[k] = x; }
    } } free(id); }
  /* linhas entre peças e contorno */
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) { int q = j * W + i; if (gr[q] < 0 || MT[gr[q]].tx == 9) continue; float f = 1; for (int d = 1; d <= 2; d++) { const int N4[4] = { i >= d ? q - d : q, i < W - d ? q + d : q, j >= d ? q - d * W : q, j < H - d ? q + d * W : q }; for (int k = 0; k < 4; k++) { int r = N4[k]; if (gr[r] < 0) { f = fminf(f, d == 1 ? .5f : .72f); continue; } float z = dep[q] - dep[r]; if (z > 1.6f) f = fminf(f, d == 1 ? .42f : .66f); else if (gr[r] != gr[q] && z > .25f && MT[gr[r]].tx != 9) f = fminf(f, d == 1 ? .6f : .82f); } } for (int k = 0; k < 3; k++) col[(size_t)q * 4 + k] *= f; }
  float *o4 = calloc((size_t)W2 * H2 * 4, sizeof(float)), *g3 = calloc((size_t)W2 * H2 * 3, sizeof(float)), *tm = malloc(sizeof(float) * W2 * H2 * 3);
  for (int j = 0; j < H2; j++) for (int i = 0; i < W2; i++) for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) { size_t q = (size_t)(j * 2 + a) * W + i * 2 + b; for (int k = 0; k < 4; k++) o4[((size_t)j * W2 + i) * 4 + k] += col[q * 4 + k] * .25f; for (int k = 0; k < 3; k++) g3[((size_t)j * W2 + i) * 3 + k] += glo[q * 3 + k] * .25f; }
  /* halo do que brilha */
  int r = fmaxf(2, S * 1.15f); for (int ps = 0; ps < 2; ps++) for (int ax = 0; ax < 2; ax++) { memcpy(tm, g3, sizeof(float) * W2 * H2 * 3); for (int j = 0; j < H2; j++) for (int i = 0; i < W2; i++) for (int k = 0; k < 3; k++) { float s = 0, w = 0; for (int d = -r; d <= r; d++) { int x = ax ? i : i + d, y = ax ? j + d : j; float ww = r + 1 - abs(d); w += ww; if (x < 0 || y < 0 || x >= W2 || y >= H2) continue; s += tm[((size_t)y * W2 + x) * 3 + k] * ww; } g3[((size_t)j * W2 + i) * 3 + k] = s / w; } }
  unsigned char *out = calloc((size_t)W2 * H2 * 4, 1), *gid = calloc((size_t)W2 * H2, 1);
  for (int j = 0; j < H2; j++) for (int i = 0; i < W2; i++) { size_t q = (size_t)j * W2 + i; float *c = o4 + q * 4, a = c[3], rgb[3]; float na = 0, nr[3] = { 0, 0, 0 };
      int hid = 0, id_ = 255; for (int sa = 0; sa < 2; sa++) for (int sb = 0; sb < 2; sb++) { int g_ = gr[(size_t)(j * 2 + sa) * W + i * 2 + sb]; if (g_ < 0) continue; if (MT[g_].tx == 99) hid = 1; else id_ = g_; }
      if (id_ == 255) for (int y = -1; y <= 1 && id_ == 255; y++) for (int x = -1; x <= 1; x++) { int X = i + x, Y = j + y; if (X < 0 || Y < 0 || X >= W2 || Y >= H2) continue; int g_ = gr[(size_t)(Y * 2) * W + X * 2]; if (g_ >= 0 && MT[g_].tx != 99) { id_ = g_; break; } }
      gid[q] = id_;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { int X = i + x, Y = j + y; if (X < 0 || Y < 0 || X >= W2 || Y >= H2) continue; float *d = o4 + ((size_t)Y * W2 + X) * 4; float ww = (x && y) ? .7f : 1; if (!(hid && a < .01f) && d[3] * ww > na) { na = d[3] * ww; for (int k = 0; k < 3; k++) nr[k] = d[k] / fmaxf(d[3], .01f); } }
      float al = fmaxf(a, na * .92f); for (int k = 0; k < 3; k++) rgb[k] = c[k] + (al - a) * nr[k] * .16f;
      float gm = 0; for (int k = 0; k < 3; k++) { float z = clampf(g3[q * 3 + k] * 2.4f * GL, 0, .85f); if (z > gm) gm = z; rgb[k] += z * .8f; } float fa = al + (1 - al) * gm * .8f; if (fa < .012f) continue;
      for (int k = 0; k < 3; k++) { float x = rgb[k] / fa; x = x < .0f ? 0 : x; x = x > .8f ? .8f + .2f * (1 - expf(-(x - .8f) * 3.2f)) : x; out[q * 4 + k] = clampf(powf(x, .92f), 0, 1) * 255; } out[q * 4 + 3] = clampf(fa, 0, 1) * 255; }
  fwrite(out, 1, (size_t)W2 * H2 * 4, stdout); fwrite(gid, 1, (size_t)W2 * H2, stdout); fflush(stdout);
  free(all); free(col); free(dep); free(glo); free(gr); free(o4); free(g3); free(tm); free(out); free(gid); }
  return 0;
}
