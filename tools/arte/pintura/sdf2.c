/* Renderizador SDF ortográfico para sprites — Reinos de Aldor (código original).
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
int main(void) {
  int W, H; float S, OX, OY, EL;
  if (scanf("%d %d %f %f %f %f", &W, &H, &S, &OX, &OY, &EL) != 6) return 1;
  scanf("%d", &NG); GK = malloc(sizeof(float) * NG); for (int i = 0; i < NG; i++) scanf("%f", &GK[i]);
  scanf("%d", &NP); PR = malloc(sizeof(Prim) * NP);
  for (int i = 0; i < NP; i++) { Prim *q = &PR[i]; scanf("%d %d %d %f %f %f %f %f %f %f %f %f %f", &q->t, &q->g, &q->s, &q->a.x, &q->a.y, &q->a.z, &q->b.x, &q->b.y, &q->b.z, &q->r.x, &q->r.y, &q->r.z, &q->rr); for (int k = 0; k < 9; k++) scanf("%f", &q->m[k]); }
  float e = EL * (float)M_PI / 180.f; v3 R = V(1, 0, 0), U = V(0, cosf(e), -sinf(e)), D = V(0, -sinf(e), -cosf(e));
  v3 LG = V(-.58f, .74f, .50f); LG = mul(LG, 1.f / len(LG));
  int *all = malloc(sizeof(int) * NP); float mk = 0; for (int g = 0; g < NG; g++) mk = fmaxf(mk, GK[g]);
  for (int i = 0; i < NP; i++) { Prim *q = &PR[i]; all[i] = i; v3 c = q->a; float r = 0;
    switch (q->t) { case 0: r = q->r.x; break; case 1: r = fmaxf(q->r.x, fmaxf(q->r.y, q->r.z)); break; case 2: case 6: c = mul(add(q->a, q->b), .5f); r = len(sub(q->a, q->b)) * .5f + fmaxf(q->r.x, q->r.y); break; case 3: r = len(q->r); break; case 4: r = q->r.x + q->r.y; break; case 5: r = sqrtf(q->r.x * q->r.x + q->r.y * q->r.y); break; }
    c3_[i] = c; r3_[i] = r + .5f; MK = mk; cx_[i] = dot(c, R); cy_[i] = dot(c, U); cr_[i] = r + mk + 1.5f; }
  float *out = calloc((size_t)W * H * 8, sizeof(float));
  for (size_t i = 0; i < (size_t)W * H; i++) out[i * 8] = -1;
  const int B = 16;
  #pragma omp parallel for schedule(dynamic, 1)
  for (int bj = 0; bj < (H + B - 1) / B; bj++) { int *id = malloc(sizeof(int) * NP);
  for (int bi = 0; bi < (W + B - 1) / B; bi++) {
    float uc = ((bi + .5f) * B) / S - OX, vc = OY - ((bj + .5f) * B) / S, hr = B / S * .75f; int n = 0;
    for (int i = 0; i < NP; i++) { float dx = cx_[i] - uc, dy = cy_[i] - vc, rr = cr_[i] + hr; if (dx * dx + dy * dy < rr * rr) id[n++] = i; }
    if (!n) continue;
    for (int j = bj * B; j < (bj + 1) * B && j < H; j++) for (int i = bi * B; i < (bi + 1) * B && i < W; i++) {
      float u = (i + .5f) / S - OX, v = OY - (j + .5f) / S; v3 o = sub(add(mul(R, u), mul(U, v)), mul(D, 420.f)); float t = 0; int hit = 0, g = -1; float *px = out + ((size_t)j * W + i) * 8; px[0] = -1;
      for (int k = 0; k < 260 && t < 900; k++) { v3 p = add(o, mul(D, t)); float d = scene(p, &g, id, n); if (d < .02f) { hit = 1; break; } t += fmaxf(d * .9f, .02f); }
      if (!hit) continue;
      v3 p = add(o, mul(D, t)); float h = .06f;
      v3 N = V(scene(add(p, V(h, 0, 0)), 0, id, n) - scene(sub(p, V(h, 0, 0)), 0, id, n), scene(add(p, V(0, h, 0)), 0, id, n) - scene(sub(p, V(0, h, 0)), 0, id, n), scene(add(p, V(0, 0, h)), 0, id, n) - scene(sub(p, V(0, 0, h)), 0, id, n));
      float l = len(N); if (l > 0) N = mul(N, 1.f / l);
      px[0] = g; px[1] = t; px[2] = N.x; px[3] = N.y; px[4] = N.z; px[5] = 1; px[6] = 1; { float bd = 1e9f; int bp = 0; for (int k = 0; k < n; k++) { const Prim *q = &PR[id[k]]; if (q->g != g || q->s) continue; float d = prim(q, p); if (d < bd) { bd = d; bp = id[k]; } } px[7] = bp; }
      if ((i & 1) == 0 && (j & 1) == 0) { /* sombra e oclusão em meia resolução */
        float sh = 1, st = 1.2f; v3 q0 = add(p, mul(N, .5f));
        for (int k = 0; k < 28 && st < 190; k++) { float d = scene(add(q0, mul(LG, st)), 0, all, NP); if (d < .03f) { sh = 0; break; } sh = fminf(sh, 7.f * d / st); st += fmaxf(d, 1.0f); }
        float ao = 0, w = 1; for (int k = 1; k <= 4; k++) { float hh = k * k * .9f; float d = scene(add(p, mul(N, hh)), 0, all, NP); ao += (hh - fminf(d, hh)) / hh * w; w *= .75f; }
        px[5] = clampf(sh, 0, 1); px[6] = clampf(1.f - ao * .42f, 0, 1); }
    } } free(id); }
  fwrite(out, sizeof(float), (size_t)W * H * 8, stdout); return 0;
}
