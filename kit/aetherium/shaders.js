/* Aetherium shaders (Claude, 12 Dec 2026). GLSL ES 3.00, WebGL2.
   SCENE draws every sky layer into one HDR target in a single pass; layer weights are uniforms, so a preset is data.
   Post: soft-knee bright pass, a 6-level downsample / tent upsample bloom, then ACES, aberration, vignette, grain, dither. */

export const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

const NOISE = `
float h1(float n){ return fract(sin(n) * 43758.5453123); }
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h22(vec2 p){ vec3 a = fract(p.xyx * vec3(123.34, 234.34, 345.65)); a += dot(a, a + 34.45); return fract(vec2(a.x * a.y, a.y * a.z)); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float n = i.x + i.y * 57. + i.z * 113.;
  return mix(mix(mix(h1(n), h1(n + 1.), f.x), mix(h1(n + 57.), h1(n + 58.), f.x), f.y),
             mix(mix(h1(n + 113.), h1(n + 114.), f.x), mix(h1(n + 170.), h1(n + 171.), f.x), f.y), f.z); }
float fbm2(vec2 p){ float s = 0., a = .5; mat2 r = mat2(.8, .6, -.6, .8); for (int i = 0; i < 5; i++){ s += a * n2(p); p = r * p * 2.02; a *= .5; } return s; }
float fbm3(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * n3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }
vec3 cosPal(float t, vec3 a, vec3 b){ return .5 + .5 * cos(6.28318 * (t * vec3(1., .9, .8) + vec3(0., .33, .67))) * mix(a, b, .5) * 1.6; }
`;

export const SCENE = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uRes; uniform float uT, uSeed, uQ;
uniform vec3 uTop, uHor, uAccA, uAccB, uSunCol; uniform vec3 uSun;
uniform vec4 uW0;  // sky, stars, nebula, aurora
uniform vec4 uW1;  // clouds, rain, snow, fog
uniform vec4 uW2;  // godrays, fractal, portal, meteors
uniform vec4 uW3;  // energy, lightning, explosion, land
uniform vec4 uAudio;  // level, bass, mid, high
uniform vec3 uPtr;    // pointer x, y (0..1), pressed
uniform float uFlash; uniform vec2 uBoltX;  // lightning: flash 0..1, bolt x and seed
uniform vec4 uBoom;   // explosion centre xy (0..1), age (s), strength
uniform float uWind;
${NOISE}
vec3 rayDir(vec2 uv){ vec2 p = (uv - .5) * vec2(uRes.x / uRes.y, 1.); return normalize(vec3(p.x, p.y + .18, 1.25)); }

vec3 sky(vec3 rd){
  float up = clamp(rd.y, 0., 1.);
  vec3 c = mix(uHor, uTop, pow(up, .55));
  vec3 sn = normalize(uSun);
  float sd = max(dot(rd, sn), 0.);
  float risen = smoothstep(-.01, .03, sn.y) * smoothstep(-.02, .02, rd.y);   // no disc once the sun is under the horizon
  c += uSunCol * (pow(sd, 6.) * .25 * smoothstep(-.3, 0., sn.y) + (pow(sd, 64.) * .6 + pow(sd, 900.) * 6.) * risen);
  c += uHor * .25 * exp(-abs(rd.y) * 9.);     // horizon haze
  return c;
}
vec3 stars(vec3 rd){
  vec2 p = vec2(atan(rd.x, rd.z), asin(clamp(rd.y, -1., 1.))) * 160.;
  vec2 id = floor(p), f = fract(p) - .5; vec2 r = h22(id + uSeed);
  float s = step(.965, r.x) * smoothstep(.09 + .05 * r.y, 0., length(f - (r - .5) * .6));
  float tw = .6 + .4 * sin(uT * (1. + r.y * 4.) + r.x * 40.);
  vec3 col = mix(vec3(.75, .85, 1.), vec3(1., .85, .7), r.y);
  return col * s * tw * (1.5 + 6. * step(.997, r.x)) * smoothstep(-.05, .15, rd.y);
}
vec3 nebula(vec3 rd){
  vec2 p = rd.xy / (rd.z + 1.2) * 2.2 + vec2(uSeed * .1, 0.);
  vec2 q = vec2(fbm2(p + uT * .01), fbm2(p + 5.2 - uT * .008));
  float n = fbm2(p + 3. * q + uAudio.y * .3);
  vec3 c = mix(uAccA, uAccB, clamp(q.x * 1.6 - .2, 0., 1.)) * pow(n, 2.6) * 2.4;
  c += uAccB * pow(max(fbm2(p * 3. + q * 2.), 0.), 6.) * 3.;
  return c * smoothstep(-.1, .3, rd.y);
}
vec3 aurora(vec3 rd){
  if (rd.y < .02) return vec3(0);
  vec3 acc = vec3(0);
  for (int i = 0; i < 18; i++){
    float fi = float(i), h = .8 + fi * .06;
    vec2 p = rd.xz * (h / rd.y);
    float band = fbm2(vec2(p.x * .35 + uT * .03, fi * .07 + uT * .01) + uSeed);
    float curtain = smoothstep(.06, 0., abs(sin(p.x * .4 + band * 6.28 + uT * .05) * .5 + (band - .5) * .9 - p.y * .08 + .1));
    float lum = curtain * exp(-fi * .11) * (.7 + .6 * n2(vec2(p.x * 3., uT * .4 + fi)));
    vec3 col = mix(uAccA, uAccB, fi / 18.);
    acc += col * lum * .085 * (1. + uAudio.x * 1.5);
  }
  return acc * smoothstep(.02, .25, rd.y);
}
// clouds: two layers projected on the sky dome (a soft cumulus deck and high cirrus), domain-warped so they billow
// instead of following the noise lattice, self-shadowed by stepping toward the sun, with a silver lining on the sun side
float cloudD(vec2 p, float cover){
  vec2 w = vec2(fbm2(p * .55 + uT * .004), fbm2(p * .55 + 7.3 - uT * .003));
  float n = fbm2(p + w * 1.7 + vec2(uT * .02 * (1. + uWind), 0.));
  n = n * .72 + fbm2(p * 2.9 - w * 1.3 + uT * .012) * .28 * (.6 + .4 * uQ);
  float th = mix(.66, .36, cover);
  return smoothstep(th, th + .24, n);
}
vec4 clouds(vec3 rd, float cover){
  if (rd.y < .004) return vec4(0);
  vec3 sun = normalize(uSun);
  float sd = max(dot(rd, sun), 0.);
  // high cirrus first, behind the deck
  vec2 pc = rd.xz / (rd.y + .03) * .32 + vec2(uT * .006, 0.);
  float ci = pow(fbm2(vec2(pc.x * .7, pc.y * 3.4) + fbm2(pc * 1.3) * .8), 2.6) * smoothstep(.02, .3, rd.y) * cover;
  vec3 cc = mix(uTop * .6 + uHor * .3, uSunCol * 1.1, (.35 + .65 * pow(sd, 3.)) * smoothstep(-.12, .08, sun.y));
  vec4 o = vec4(cc * ci * .7, ci * .55);
  // the main deck
  vec2 p = rd.xz / (rd.y + .07) * .85 + vec2(uSeed * .37, 0.);
  float d = cloudD(p, cover);
  if (d > .002){
    vec2 sdir = normalize(sun.xz + vec2(1e-4)) * .16;
    float s1 = cloudD(p + sdir, cover), s2 = cloudD(p + sdir * 2.4, cover);
    float lit = exp(-(s1 * 1.1 + s2 * .7) * 1.5);
    vec3 shade = uHor * .32 + uTop * .3;
    float day = smoothstep(-.12, .08, sun.y);                       // below the horizon the sun stops lighting the deck
    vec3 litCol = mix(uHor * .55 + uTop * .25 + uAccA * .08, uSunCol * 1.15 + uHor * .35, day);
    vec3 c = mix(shade, litCol, lit);
    c *= .78 + .22 * smoothstep(.0, .7, d);                       // denser cores read thicker
    c += uSunCol * (pow(sd, 10.) * (1. - d) * 2.8 + pow(sd, 3.) * .25) * day;   // silver lining, daytime only
    c += vec3(.75, .8, 1.) * uFlash * 3.5 * d * exp(-length(p - vec2(uBoltX.x * 6. - 3., 2.)) * .35);  // lightning inside
    float a = d * smoothstep(.0, .14, rd.y) * .96;
    o = vec4(o.rgb * (1. - a) + c * a, 1. - (1. - o.a) * (1. - a));
  }
  return o;
}
vec3 land(vec2 uv, vec3 col, float w){
  float x = uv.x * (uRes.x / uRes.y);
  for (int k = 0; k < 3; k++){
    float fk = float(k), depth = 1. - fk * .3;
    float ridge = .16 + .09 * fk + fbm2(vec2(x * (1.4 + fk) + fk * 7. + uSeed, fk)) * (.16 - fk * .03);
    float m = smoothstep(ridge + .002, ridge - .002, uv.y);
    vec3 tint = mix(uHor * .35, uTop * .1, depth) * (.4 + .2 * fk);
    col = mix(col, tint, m * w);
  }
  return col;
}
vec3 fractalLayer(vec2 uv){
  vec2 p = (uv - .5) * vec2(uRes.x / uRes.y, 1.) * (1.6 - .25 * uAudio.y);
  float a = uT * .05; p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  vec2 c = vec2(-.72 + .08 * sin(uT * .07), -.44 + .06 * cos(uT * .05));
  float trap = 9., acc = 0.;
  for (int i = 0; i < 14; i++){ p = abs(p) / dot(p, p) + c; trap = min(trap, abs(p.y)); acc += exp(-length(p) * .7); }
  // dark between the filaments, so it glows like stained glass at night instead of washing the sky white
  float k = acc / 14., glow = exp(-trap * 55.);
  vec3 tint = mix(uAccA, uAccB, .5 + .5 * sin(k * 7. + uT * .15));
  float vign = smoothstep(1.25, .2, length((uv - .5) * vec2(uRes.x / uRes.y, 1.)));
  return tint * (glow * .9 + pow(k, 4.) * .12) * vign;
}
vec4 portal(vec2 uv){
  vec2 c = mix(vec2(.5, .55), uPtr.xy, .35 * uPtr.z);
  vec2 p = (uv - c) * vec2(uRes.x / uRes.y, 1.);
  float r = length(p), a = atan(p.y, p.x);
  float tun = fbm2(vec2(a * 3. / 3.14159 + 1. / (r + .05) * .4, 1. / (r + .05) - uT * .9));
  float swirl = sin(a * 6. + 8. / (r + .08) - uT * 2.) * .5 + .5;
  float inside = smoothstep(.6, .05, r);
  vec3 col = mix(uAccA, uAccB, swirl) * pow(tun, 1.8) * inside * 1.6 * smoothstep(.0, .12, r);   // dark throat, bright walls
  col += uAccB * 2.2 * exp(-abs(r - .22 - .02 * sin(uT * 2.)) * 70.);   // rim
  col += mix(uAccB, vec3(1.), .5) * 2.5 * exp(-r * 55.);                 // a small hot core, not a white sun
  return vec4(col, inside * .75);
}
vec3 meteors(vec3 rd){
  vec3 acc = vec3(0);
  vec2 p = rd.xy / (rd.z + 1.);
  for (int i = 0; i < 6; i++){
    float fi = float(i), cyc = 5. + fi * 1.7, tt = uT + fi * 3.1, k = floor(tt / cyc), f = fract(tt / cyc);
    vec2 r = h22(vec2(k, fi) + uSeed);
    vec2 s = vec2(r.x * 1.6 - .8, .55 + r.y * .35), d = normalize(vec2(-.8 + r.y * .4, -.45));
    vec2 head = s + d * f * 1.2; vec2 v = p - head; float along = dot(v, -d), across = length(v + d * along);
    float tail = smoothstep(.35, 0., along) * step(0., along) * smoothstep(.004, 0., across);
    acc += mix(vec3(1., .9, .7), uAccB, .3) * tail * smoothstep(0., .1, f) * smoothstep(.7, .4, f) * 5.;
  }
  return acc;
}
vec3 rain(vec2 uv, vec3 col){
  vec3 add = vec3(0);
  for (int l = 0; l < 3; l++){
    float fl = float(l), sc = 70. + fl * 55.;
    vec2 p = uv * vec2(sc, sc * .08); p.x += p.y * (.25 + uWind * .35);
    float col_ = floor(p.x), r = h2(vec2(col_, fl));
    float y = fract(p.y + uT * (2.2 + r * 1.5 + fl * .6) + r * 9.);
    float streak = smoothstep(.0, .12, y) * smoothstep(.32, .12, y) * smoothstep(.45, .1, abs(fract(p.x) - .5)) * step(.45, r);
    add += vec3(.6, .7, .85) * streak * (.18 - fl * .04);
  }
  // drops on the glass: bright crown, dark rim
  vec2 g = uv * vec2(uRes.x / uRes.y, 1.) * 9.; vec2 id = floor(g), f = fract(g) - .5; vec2 r = h22(id + uSeed);
  float life = fract(uT * .15 + r.x); vec2 dp = f - vec2(r.x - .5, (r.y - .5) - life * .5) * .6;
  float dr = length(dp * vec2(1., .8)), rad = .05 + .07 * r.y;
  float drop = smoothstep(rad, rad * .6, dr) * step(.6, r.x);
  col = mix(col, col * .55 + uHor * .3, drop * .7);
  add += vec3(1.) * drop * smoothstep(rad * .9, 0., length(dp - vec2(-.02, .02))) * .5;
  return col + add;
}
vec3 snow(vec2 uv){
  vec3 acc = vec3(0); vec2 asp = vec2(uRes.x / uRes.y, 1.);
  for (int l = 0; l < 4; l++){
    float fl = float(l), sc = 5. + fl * 4.;
    vec2 p = uv * asp * sc; p.y += uT * (.18 + fl * .09); p.x += sin(uT * .5 + p.y * .7 + fl) * .3 + uT * uWind * .2;
    vec2 id = floor(p), f = fract(p) - .5; vec2 r = h22(id + fl * 13.);
    float d = length(f - (r - .5) * .7), s = .03 + .05 * r.y * (1. - fl * .15);
    acc += vec3(.95, .97, 1.) * smoothstep(s, s * .2, d) * step(.35, r.x) * (.9 - fl * .15);
  }
  return acc;
}
vec3 energy(vec2 uv){
  vec2 asp = vec2(uRes.x / uRes.y, 1.), p = uv * asp, m = uPtr.xy * asp;
  float d = length(p - m);
  float f = 0.;
  for (int i = 0; i < 4; i++){ float fi = float(i); f += sin(d * (18. + fi * 7.) - uT * (3. + fi) + fbm2(p * 3. + fi + uT * .2) * 4.); }
  float arcs = pow(max(0., 1. - abs(fbm2(p * 4. + uT * .6) - .5) * 22.), 4.);
  vec3 c = mix(uAccA, uAccB, .5 + .5 * sin(d * 6. - uT)) * (pow(abs(f) / 4., 6.) * 1.6 + arcs * 1.4) * exp(-d * (1.4 - uPtr.z * .6));
  return c * (1. + uAudio.z * 2.) * mix(.18, 1., uPtr.z);
}
vec3 boltLayer(vec2 uv){
  if (uFlash <= 0.) return vec3(0);
  float x = uBoltX.x, y = uv.y, top = .78;
  if (y > top) return vec3(0);
  float j = 0.; float a = .06;
  for (int i = 0; i < 5; i++){ j += (n2(vec2(y * 8. * pow(2., float(i)), uBoltX.y * 9. + float(i))) - .5) * a; a *= .55; }
  float d = abs((uv.x - x - j * (1. - y)) * (uRes.x / uRes.y));
  return vec3(.8, .85, 1.) * (smoothstep(.004, 0., d) * 12. + exp(-d * 60.) * 1.5) * uFlash * smoothstep(.0, .12, y);
}
vec3 boom(vec2 uv, inout vec3 col){
  if (uBoom.w <= 0.) return vec3(0);
  vec2 p = (uv - uBoom.xy) * vec2(uRes.x / uRes.y, 1.);
  float age = uBoom.z, R = .45 * (1. - exp(-age * 2.2)) * uBoom.w;
  float n = fbm2(p * 6. + vec2(0., -age * 1.5)) * .5 + fbm2(p * 14. - age) * .25;
  float r = length(p) / max(R, 1e-3) - n * .35;
  float core = smoothstep(1., .0, r);
  float heat = exp(-age * .9);
  vec3 fire = mix(vec3(.25, .05, .02), mix(vec3(4., 1.3, .3), vec3(9., 7., 5.), heat * core), core * heat + .2);
  vec3 smoke = vec3(.08, .07, .07) * smoothstep(1.1, .4, r) * (1. - heat);
  col = mix(col, smoke + col * .4, smoothstep(1.1, .4, r) * (1. - heat) * .8);
  float ring = exp(-abs(length(p) - age * .9 * uBoom.w) * 40.) * exp(-age * 1.8);
  return fire * core * (.4 + heat) + vec3(1., .8, .6) * ring * 3.;
}
vec3 godrays(vec2 uv, vec3 rd, float cloudCover){
  vec3 sun = normalize(uSun);
  vec2 sp = vec2(sun.x / sun.z, sun.y / sun.z - .18) / vec2(uRes.x / uRes.y, 1.) * 1.25 * .5 + .5;
  vec2 d = uv - sp; float ang = atan(d.y, d.x), r = length(d * vec2(uRes.x / uRes.y, 1.));
  float shafts = fbm2(vec2(ang * 9., uT * .05)) * fbm2(vec2(ang * 23. + 3., uT * .03));
  return uSunCol * pow(shafts, 2.) * exp(-r * 2.2) * (.4 + cloudCover) * 1.6 * step(0., sun.z);
}

void main(){
  vec2 uv = vUv; vec3 rd = rayDir(uv);
  vec3 col = sky(rd) * uW0.x;
  col += stars(rd) * uW0.y;
  if (uW0.z > .001) col += nebula(rd) * uW0.z;
  if (uW2.y > .001) col += fractalLayer(uv) * uW2.y;
  if (uW0.w > .001) col += aurora(rd) * uW0.w;
  if (uW2.w > .001) col += meteors(rd) * uW2.w;
  float cover = 0.;
  if (uW1.x > .001){ vec4 c = clouds(rd, clamp(uW1.x, 0., 1.)); col = col * (1. - c.a) + c.rgb; cover = c.a; }
  col += boltLayer(uv) * uW3.y;
  col += uTop * uFlash * uW3.y * .35;
  if (uW2.x > .001) col += godrays(uv, rd, cover) * uW2.x;
  if (uW3.w > .001) col = land(uv, col, uW3.w);
  if (uW2.z > .001){ vec4 pp = portal(uv); col = col * (1. - pp.a * min(uW2.z, 1.)) + pp.rgb * uW2.z; }
  if (uW3.x > .001) col += energy(uv) * uW3.x;
  if (uW3.z > .001){ vec3 b = boom(uv, col); col += b * uW3.z; }
  if (uW1.w > .001){ float fog = exp(-max(rd.y, 0.) * 7.) * (.55 + .45 * fbm2(uv * vec2(3., 8.) + vec2(uT * .02 * (1. + uWind), 0.))); col = mix(col, uHor * .8 + uSunCol * .1, fog * uW1.w * .85); }
  if (uW1.z > .001) col += snow(uv) * uW1.z;
  if (uW1.y > .001) col = mix(col, rain(uv, col), uW1.y);
  o = vec4(max(col, 0.), 1.);
}`;

export const PARTICLE_VERT = `#version 300 es
in vec4 aP;  // x, y (0..1), size (px), alpha
in vec3 aC;
uniform vec2 uRes; uniform float uDpr;
out vec3 vC; out float vA;
void main(){ vC = aC; vA = aP.w; gl_Position = vec4(aP.xy * 2. - 1., 0., 1.); gl_PointSize = max(1., aP.z * uDpr); }`;
export const PARTICLE_FRAG = `#version 300 es
precision highp float;
in vec3 vC; in float vA; out vec4 o;
void main(){ vec2 q = gl_PointCoord - .5; float d = length(q); float a = smoothstep(.5, .0, d); a = a * a * (1. + 3. * smoothstep(.18, .0, d));
  o = vec4(vC * a * vA, 0.); }`;

export const BRIGHT = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uThresh;
void main(){ vec3 c = texture(uTex, vUv).rgb; float br = max(c.r, max(c.g, c.b));
  float soft = clamp(br - uThresh + .5, 0., 1.); soft = soft * soft * .5; float w = max(soft, br - uThresh) / max(br, 1e-4);
  o = vec4(min(c * w, vec3(60.)), 1.); }`;
export const DOWN = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel;
void main(){ vec2 t = uTexel; vec3 c = texture(uTex, vUv).rgb * 4.;
  c += texture(uTex, vUv + vec2(-t.x, -t.y)).rgb + texture(uTex, vUv + vec2(t.x, -t.y)).rgb + texture(uTex, vUv + vec2(-t.x, t.y)).rgb + texture(uTex, vUv + t).rgb;
  o = vec4(c / 8., 1.); }`;
export const UP = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uMix;
void main(){ vec2 t = uTexel * 1.5; vec3 c = vec3(0);
  c += texture(uTex, vUv + vec2(-t.x, 0.)).rgb * 2. + texture(uTex, vUv + vec2(t.x, 0.)).rgb * 2. + texture(uTex, vUv + vec2(0., -t.y)).rgb * 2. + texture(uTex, vUv + vec2(0., t.y)).rgb * 2.;
  c += texture(uTex, vUv - t).rgb + texture(uTex, vUv + t).rgb + texture(uTex, vUv + vec2(-t.x, t.y)).rgb + texture(uTex, vUv + vec2(t.x, -t.y)).rgb;
  o = vec4(c / 12. * uMix, 1.); }`;
export const COMPOSITE = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uBloom; uniform float uExposure, uBloomAmt, uAberr, uGrain, uVig, uT; uniform vec2 uRes;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 d = (vUv - .5); float r2 = dot(d, d);
  vec2 off = d * uAberr * r2 * .06;
  vec3 c = vec3(texture(uScene, vUv + off).r, texture(uScene, vUv).g, texture(uScene, vUv - off).b);
  c += texture(uBloom, vUv).rgb * uBloomAmt;
  c = aces(c * uExposure);
  c *= 1. - uVig * smoothstep(.15, .85, r2 * 2.);
  c = pow(c, vec3(1. / 2.2));
  c += (h(vUv * uRes + fract(uT) * 91.) - .5) * uGrain;
  c += (h(vUv * uRes + 3.7) - .5) / 255.;
  o = vec4(c, 1.); }`;
