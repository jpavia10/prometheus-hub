/* The land of Highwater, made once: hills, a scarp with three falls, a snowy range behind it, a lake, a river, a coast.
   World: X right, Z toward the viewer (north is -Z), one unit = two metres. The map covers X -320..320, Z -400..240 at N x N.
   gcc -O3 -march=native -ffast-math land.c -lm -o /tmp/land && /tmp/land /tmp/hw   then pack.py */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
#define N 1024
#define X0 (-320.f)
#define Z0 (-400.f)
#define SP 640.f
#define CELL (SP / N)
static float H[N * N], Wl[N * N], Fx[N * N], Fz[N * N], F[N * N], RK[N * N], tmp[N * N];
static uint32_t hsh(uint32_t a, uint32_t b, uint32_t s) { uint32_t h = a * 374761393u + b * 668265263u + s * 2246822519u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; h *= 2654435761u; return h ^ (h >> 15); }
static float h1(int a, int b, int s) { return (hsh(a, b, s) & 0xffffff) / 16777216.f; }
static float cl(float v, float a, float b) { return v < a ? a : v > b ? b : v; }
static float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static float mixf(float a, float b, float t) { return a + (b - a) * t; }
static float gn(float x, float y, int s) { int i = floorf(x), j = floorf(y); float f = x - i, g = y - j, a = f * f * f * (f * (f * 6 - 15) + 10), b = g * g * g * (g * (g * 6 - 15) + 10), q[4]; for (int k = 0; k < 4; k++) { float t = h1(i + (k & 1), j + (k >> 1), s) * 6.2831853f; q[k] = cosf(t) * (f - (k & 1)) + sinf(t) * (g - (k >> 1)); } return mixf(mixf(q[0], q[1], a), mixf(q[2], q[3], a), b) * 1.5f; }
static float fb(float x, float y, int o, int s) { float a = .5f, r = 0; for (int i = 0; i < o; i++) { r += a * gn(x, y, s + i * 7); float t = x * 1.62f - y * 1.18f; y = x * 1.18f + y * 1.62f; x = t; a *= .5f; } return r; }
static float rid(float x, float y, int o, int s) { float a = .5f, r = 0, w = 1; for (int i = 0; i < o; i++) { float n = 1 - fabsf(gn(x, y, s + i * 7)); n *= n * w; w = cl(n * 1.6f, 0, 1); r += a * n; float t = x * 1.62f - y * 1.18f; y = x * 1.18f + y * 1.62f; x = t; a *= .5f; } return r; }
/* rivers: x, z, water level, half width. A step in level between two near points is a fall */
typedef struct { float x, z, w, h; } P;
static P main_[] = { { 52, -230, 74, 2.2f }, { 44, -190, 66, 2.6f }, { 30, -160, 58, 3.2f }, { 34, -137, 55, 3.6f }, { 36, -126.5f, 54.4f, 3.8f }, { 36.5f, -121.5f, 21, 4.6f }, { 37, -114, 20.4f, 7.2f }, { 40, -106, 20.2f, 4.2f }, { 43, -102.6f, 19.8f, 4 }, { 44, -100.0f, 9.2f, 4.4f }, { 46, -92, 6.6f, 6 }, { 52, -78, 6.2f, 9 }, { 50, -62, 6.2f, 10 }, { 38, -48, 6.1f, 6.5f }, { 27, -36, 5.6f, 4.6f }, { 25, -22, 5.0f, 4.2f }, { 31, -8, 4.3f, 4.2f }, { 33, 6, 3.7f, 4.4f }, { 26, 20, 3.1f, 4.6f }, { 11, 31, 2.5f, 4.8f }, { -5, 42, 1.9f, 5.2f }, { -14, 56, 1.2f, 5.8f }, { -17, 70, .55f, 7 }, { -20, 84, .10f, 10 }, { -24, 98, 0, 15 } };
static P west_[] = { { -34, -214, 66, 1.2f }, { -28, -180, 60, 1.4f }, { -16, -150, 56, 1.7f }, { -13, -130.5f, 53.5f, 1.8f }, { -12.6f, -126.5f, 15, 2.4f }, { -12, -119, 14.4f, 4.2f }, { -4, -108, 11.8f, 2 }, { 10, -96, 8.8f, 2.1f }, { 26, -86, 6.7f, 2.6f }, { 38, -80, 6.2f, 3.4f } };
static P east_[] = { { 122, -210, 70, 1.2f }, { 112, -176, 62, 1.5f }, { 104, -150, 57, 1.8f }, { 101, -130, 54.5f, 2 }, { 100.4f, -126, 30, 2.4f }, { 100, -121, 29.4f, 3.4f }, { 98, -116, 28.8f, 2.2f }, { 97, -113.4f, 13.5f, 2.6f }, { 94, -106, 12.8f, 3.8f }, { 84, -94, 9.6f, 2.2f }, { 72, -84, 6.9f, 2.8f }, { 62, -78, 6.2f, 3.6f } };
typedef struct { P *p; int n; } R; static R rv[3] = { { main_, sizeof(main_) / sizeof(P) }, { west_, sizeof(west_) / sizeof(P) }, { east_, sizeof(east_) / sizeof(P) } };
/* each river as a fine polyline: a smooth curve in plan, straight between its marks in level */
#define MX 4000
static float Q[MX][7]; static int nq; /* x z level half dx dz drop */
static void lay(R r, float wander) { nq = 0; for (int i = 0; i < r.n - 1; i++) { P a = r.p[i ? i - 1 : 0], b = r.p[i], c = r.p[i + 1], d = r.p[i + 2 < r.n ? i + 2 : r.n - 1]; float L = hypotf(c.x - b.x, c.z - b.z); int m = ceilf(L / .5f); for (int k = 0; k < m; k++) { float t = k / (float)m, t2 = t * t, t3 = t2 * t; float ca = -.5f * t3 + t2 - .5f * t, cb = 1.5f * t3 - 2.5f * t2 + 1, cc = -1.5f * t3 + 2 * t2 + .5f * t, cd = .5f * t3 - .5f * t2; float *q = Q[nq++]; q[0] = ca * a.x + cb * b.x + cc * c.x + cd * d.x; q[1] = ca * a.z + cb * b.z + cc * c.z + cd * d.z; q[2] = mixf(b.w, c.w, t); q[3] = mixf(b.h, c.h, t); float bend = L > 9 ? wander : 0; q[0] += bend * 1.6f * gn(q[1] * .11f, 3.7f, 5); q[3] *= 1 + .16f * gn(q[0] * .2f + 9, q[1] * .2f, 6); q[6] = (b.w - c.w) / L; } } for (int i = 0; i < nq; i++) { int a = i ? i - 1 : 0, b = i + 1 < nq ? i + 1 : nq - 1; float dx = Q[b][0] - Q[a][0], dz = Q[b][1] - Q[a][1], l = hypotf(dx, dz) + 1e-6f; Q[i][4] = dx / l; Q[i][5] = dz / l; } }
static float scarp(float x) { return -124.f + 5.f * gn(x * .035f, 1.3f, 11) + 2.2f * gn(x * .12f, 7.3f, 12) + 7 * ss(40, 150, fabsf(x - 36)) * -1; } /* where the cliff stands */
static float shore(float x) { return 90 + 12 * sinf(x * .023f + 1.3f) + 7 * gn(x * .045f, 5.5f, 13) + 3 * gn(x * .14f, 2.5f, 14) - 10 * expf(-(x + 22) * (x + 22) / 900) + 26 * expf(-(x - 112) * (x - 112) / 1500); }
static float ground(float x, float z, float *forest, float *rock) {
  float wx = x + 14 * fb(x * .018f, z * .018f, 3, 21), wz = z + 14 * fb(x * .018f + 9, z * .018f, 3, 22), d = shore(x) - z; float n = fb(x * .022f, z * .022f, 5, 23), n2 = fb(x * .07f, z * .07f, 4, 24);
  /* sea floor, beach, meadow, foothills */
  float h = d < 0 ? -.10f * -d - 2.2f * ss(0, 60, -d) - 6 * ss(30, 160, -d) : 1.25f * ss(0, 11, d) + .035f * d + 2.4f * ss(14, 70, d);
  float mead = 1 - ss(44, 82, hypotf((x + 16) * .85f, z - 2)); float roll = (n * 6.5f + n2 * 1.1f) * ss(6, 40, d); h += roll * (1 - .88f * mead) + (z < -20 ? (-20 - z) * .075f : 0) * 1.f; h += .22f * n2 * mead;
  /* north-west: wooded hills. east: a rising range */
  float nw = ss(-28, -105, wx) * ss(34, -40, wz); h += nw * (7 + 15 * (.5f + .5f * fb(x * .017f, z * .017f, 4, 25))) * ss(8, 40, d);
  float er = ss(78, 168, wx + ss(20, -80, z) * 18) * ss(70, 10, z); float re = rid(x * .0125f + 3, z * .0125f, 7, 31); h += er * (12 + 74 * re * er);
  float head = ss(66, 100, x) * ss(150, 118, x) * ss(28, 70, z) * ss(-1, 5, d); h += head * (6.5f + 3 * n); 
  /* the scarp and what stands on it */
  float s = scarp(x), up = ss(1.6f, -1.6f, z - s + .8f * n2), hi = 47 + 5 * fb(x * .03f, z * .03f, 3, 41); float back = ss(-128, -215, wz), pk = rid(x * .0085f + 1.7f, z * .0085f + 4.1f, 9, 43); float top = hi + 4 * n + back * (16 + 178 * pk * pk) * (1 - .35f * ss(150, 320, fabsf(x))) - 14 * back * (1 - ss(-400, -300, z)) * 0;
  float ledge = ss(5.5f, 2.5f, z - s + n2 * 2.f) * (1 - up) * 9.f * (.5f + .5f * gn(x * .09f, 9.1f, 45)); h += ledge; h = mixf(h, fmaxf(top, h), up);
  float side = ss(-150, -250, wx) * ss(60, -10, z); h += side * 34 * rid(x * .013f, z * .013f + 8, 6, 47);
  /* stacks and islets off the coast */
  if (d < -8) { float k = 0; static const float I[6][4] = { { 134, 146, 5.5f, 13 }, { 146, 156, 3.4f, 9 }, { 122, 158, 2.6f, 7 }, { -118, 138, 13, 6.5f }, { -96, 150, 5, 3.5f }, { 41, 151, 4.6f, 7 } }; for (int i = 0; i < 6; i++) { float r = hypotf(x - I[i][0], z - I[i][1]) / I[i][2] + n2 * .35f; k = fmaxf(k, ss(1.25f, .72f, r) * (I[i][3] - h) * (.86f + .3f * n2)); } h += k; }
  if (d > 12) h = fmaxf(h, 1.5f + .012f * d); *rock = fmaxf(up * back, er * er); float woods = fb(x * .024f + 3, z * .024f + 5, 4, 51), clump = fb(x * .06f, z * .06f, 3, 53);
  float f = nw * 1.25f + ss(40, 90, x) * ss(-20, -60, z) * .9f + ss(-104, -118, z) * 0 + .34f * ss(60, 100, -x) + ss(-60, -100, z) * .35f; f += woods * .9f + clump * .45f - .18f; f *= 1 - ss(.0f, .7f, mead) * .97f; f *= ss(9, 22, d); f = cl(f, 0, 1); f *= 1 - ss(46, 72, h); *forest = f; return h;
}
static float at(float *A, float x, float z) { float a = cl((x - X0) / CELL - .5f, 0, N - 1.001f), b = cl((z - Z0) / CELL - .5f, 0, N - 1.001f); int i = a, j = b; a -= i; b -= j; return mixf(mixf(A[j * N + i], A[j * N + i + 1], a), mixf(A[(j + 1) * N + i], A[(j + 1) * N + i + 1], a), b); }
/* rain: droplets run downhill, take soil where they hurry and leave it where they rest. Only the high ground is worn */
static float B0[N * N];
static void rain(int n) { memcpy(B0, H, sizeof(H)); static float er[25]; float sw = 0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { float w = fmaxf(0, 2.6f - hypotf(i, j)); er[(j + 2) * 5 + i + 2] = w; sw += w; } for (int i = 0; i < 25; i++) er[i] /= sw; for (int k = 0; k < n; k++) { float x = h1(k, 1, 61) * (N - 8) + 4, y = h1(k, 2, 61) * (N * .62f) + 4, dx = 0, dy = 0, v = 1, w = 1, s = 0; if (RK[(int)y * N + (int)x] < .05f) continue; for (int t = 0; t < 70; t++) { int i = x, j = y; float a = x - i, b = y - j; float *q = &H[j * N + i], h00 = q[0], h10 = q[1], h01 = q[N], h11 = q[N + 1]; float gx = (h10 - h00) * (1 - b) + (h11 - h01) * b, gy = (h01 - h00) * (1 - a) + (h11 - h10) * a, h = mixf(mixf(h00, h10, a), mixf(h01, h11, a), b); dx = dx * .1f - gx * .9f; dy = dy * .1f - gy * .9f; float l = hypotf(dx, dy); if (l < 1e-5f) break; dx /= l; dy /= l; float nx = x + dx, ny = y + dy; if (nx < 4 || ny < 4 || nx > N - 5 || ny > N - 5) break; int I = nx, J = ny; float A = nx - I, B = ny - J; float *q2 = &H[J * N + I]; float nh = mixf(mixf(q2[0], q2[1], A), mixf(q2[N], q2[N + 1], A), B), dh = nh - h; float cap = fmaxf(-dh, .012f) * v * w * 1.7f; if (s > cap || dh > 0) { float dep = dh > 0 ? fminf(dh, s) : (s - cap) * .3f; s -= dep; q[0] += dep * (1 - a) * (1 - b); q[1] += dep * a * (1 - b); q[N] += dep * (1 - a) * b; q[N + 1] += dep * a * b; } else { float e = fminf((cap - s) * .24f, -dh * .5f) * cl(RK[j * N + i] * 3, 0, 1) * cl((fminf(fminf(i, N - i), fminf(j, N - j)) - 8) / 30.f, 0, 1); if (h00 < B0[j * N + i] - 9) e = 0; for (int m = 0; m < 25; m++) H[(j + m / 5 - 2) * N + i + m % 5 - 2] -= e * er[m]; s += e; } v = sqrtf(fmaxf(.01f, v * v - dh * 3)); w *= .982f; x = nx; y = ny; } } }
static void rivers(int pass) { /* pass 0 keeps the way clear before the rain, pass 1 cuts the bed */
  for (int r = 0; r < 3; r++) { lay(rv[r], pass ? 1 : 1); for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) tmp[j * N + i] = 1e9; static int own[N * N];
    for (int k = 0; k < nq; k++) { float *q = Q[k]; float R_ = q[3] * 1.5f + 16; int a0 = cl((q[0] - R_ - X0) / CELL, 0, N - 1), a1 = cl((q[0] + R_ - X0) / CELL, 0, N - 1), b0 = cl((q[1] - R_ - Z0) / CELL, 0, N - 1), b1 = cl((q[1] + R_ - Z0) / CELL, 0, N - 1); for (int j = b0; j <= b1; j++) for (int i = a0; i <= a1; i++) { float x = X0 + (i + .5f) * CELL, z = Z0 + (j + .5f) * CELL, d = hypotf(x - q[0], z - q[1]) - q[3]; if (d < tmp[j * N + i]) { tmp[j * N + i] = d; own[j * N + i] = k; } } }
    for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) { int g = j * N + i; float d = tmp[g]; if (d > 1e8) continue; float *q = Q[own[g]]; float x = X0 + (i + .5f) * CELL, z = Z0 + (j + .5f) * CELL; float w = q[2], dep = .55f + q[3] * .20f, bed = w - dep * cl(-d / (q[3] * .55f), 0, 1) - .06f; float h = H[g]; if (d < 0) h = q[6] > 1.4f ? fminf(h, w - .5f) : w < .3f ? fminf(h, bed) : bed; else { float wide = 2.2f + fminf(11, fabsf(h - w) * (h > w ? .55f : 1.7f)); float t = h < w ? ss(1.9f, 1.9f + wide, d) : ss(0, wide, d); { float o = h; h = mixf(w + .13f + .02f * d, h, t); if (w < .3f) h = fminf(h, o); } } H[g] = h; if (pass && d < 1.6f && w > .11f) { float o = Wl[g]; if (o < -90 || d < 0) { Wl[g] = w; float sp = cl(.25f + q[6] * 5, .12f, 1); Fx[g] = q[4] * sp; Fz[g] = q[5] * sp; } } if (pass) F[g] *= ss(1.5f, 6, d); } } }
int main(int ac, char **av) {
  for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) { int g = j * N + i; H[g] = ground(X0 + (i + .5f) * CELL, Z0 + (j + .5f) * CELL, &F[g], &RK[g]); Wl[g] = -99; }
  rivers(0); rain(700000); 
  for (int k = 0; k < 2; k++) { memcpy(tmp, H, sizeof(H)); for (int j = 1; j < N - 1; j++) for (int i = 1; i < N - 1; i++) { int g = j * N + i; float m = (tmp[g - 1] + tmp[g + 1] + tmp[g - N] + tmp[g + N]) * .25f; H[g] = mixf(tmp[g], m, RK[g] > .05f ? .5f : .3f); } }
  rivers(1);
  char f[300]; sprintf(f, "%s/land.f32", av[1]); FILE *o = fopen(f, "wb"); fwrite(H, 4, N * N, o); fwrite(Wl, 4, N * N, o); fwrite(Fx, 4, N * N, o); fwrite(Fz, 4, N * N, o); fwrite(F, 4, N * N, o); fclose(o);
  /* the falls: where a river steps down, for the sheets of water */
  sprintf(f, "%s/falls.json", av[1]); o = fopen(f, "w"); fprintf(o, "["); int c = 0; for (int r = 0; r < 3; r++) for (int i = 0; i < rv[r].n - 1; i++) { P a = rv[r].p[i], b = rv[r].p[i + 1]; float L = hypotf(b.x - a.x, b.z - a.z); if ((a.w - b.w) / L > 1.4f) fprintf(o, "%s[%.2f,%.2f,%.2f,%.2f,%.2f,%.2f,%.2f]", c++ ? "," : "", a.x, a.z, a.w, a.h, b.x, b.z, b.w); } fprintf(o, "]\n"); fclose(o); return 0; }
