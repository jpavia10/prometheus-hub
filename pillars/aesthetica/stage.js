/* The gallery floor (21 Dec 2026): the painted peacock is made of its own stones. Draw a finger over it and the stones under the finger
   lift, tip and catch the light, then drop back with their weight; tap, or flick across, and the whole floor is lifted and laid again as
   another of the hub's paintings, stone by stone. The peacock's stones are cut from the painting itself; the laid pictures follow their
   own lines and borrow the painted stones' surfaces (floor/make.py). Drawn by the graphics card into a picture that is then placed on
   the painting (kit/place.js: S.at). At rest the peacock is the painting, untouched. */
(function () {
  "use strict";
  const A = window.AESTHETICA, F = window.AESTHETICA_FLOOR; if (!A || !A.place || !F) return;
  const Y0 = 1080, Y1 = 1830, H0 = 783, FINE = 0.72, wid = (y) => 0.049 * FINE * (y - H0), hgt = (y) => FINE * (8 + (y - 1150) * 21 / 570);
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), pal = bytes(F.colours), RIM = F.top.concat([...F.foot].reverse());
  const hash = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

  /* ---------- a set of stones ---------- */
  const sets = new Map();
  function peacock(buf) {
    const a = new Uint16Array(buf), n = a.length / 20 | 0, st = new Float32Array(n * 26), C = [];
    const order = [...Array(n).keys()].map((i) => { let x = 0, y = 0; for (let k = 0; k < 10; k++) { x += a[i * 20 + k * 2]; y += a[i * 20 + k * 2 + 1]; } return [i, x / 320, y / 320]; }).sort((p, q) => p[2] - q[2]);
    order.forEach(([i, x, y], j) => { for (let k = 0; k < 20; k++) st[j * 26 + k] = a[i * 20 + k] / 32; st.set([x, y, 0, 0, 0, hash(j)], j * 26 + 20); C.push(x, y); });
    return { id: "peacock", n, st, C, N: 10, painted: true };
  }
  function laid(id, buf) {
    const v = new DataView(buf), n = buf.byteLength / 8 | 0, st = new Float32Array(n * 14), C = [];
    for (let i = 0; i < n; i++) {
      const x = v.getUint16(i * 8, true) / 32, y = v.getUint16(i * 8 + 2, true) / 32, a = v.getUint8(i * 8 + 4) / 256 * Math.PI, s = v.getUint8(i * 8 + 5) / 256 * 0.945, c = v.getUint8(i * 8 + 6), t = v.getUint8(i * 8 + 7) / 256 * 0.945, w = wid(y), h = hgt(y), co = Math.cos(a), si = Math.sin(a), j = i * 14;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], k) => { const e = 1 - hash(i * 7 + k) * 0.13, P = p * s * e, Q = q * t * (1 - hash(i * 5 + k) * 0.13); st[j + k * 2] = x + (P * co - Q * si) * w; st[j + k * 2 + 1] = y + (P * si + Q * co) * h; });
      const g = 0.93 + hash(i) * 0.14; st.set([x, y, pal[c * 3] / 255 * g, pal[c * 3 + 1] / 255 * g, pal[c * 3 + 2] / 255 * g, hash(i + 0.5)], j + 8); C.push(x, y);
    }
    return { id, n, st, C, N: 4, painted: false };
  }
  function get(id) {
    let p = sets.get(id); if (p) return p;
    p = fetch("floor/" + id + ".bin").then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then((b) => { const s = id === "peacock" ? peacock(b) : laid(id, b); s.m = new Float32Array(s.n * 4); s.v = new Float32Array(s.n * 3); s.t = new Float32Array(s.n); return s; });
    p.catch(() => sets.delete(id)); sets.set(id, p); return p;
  }

  /* ---------- drawing them ---------- */
  const GX = 6, GY = 5, grid = new Float32Array((GX + 1) * (GY + 1) * 2);
  const HEAD = (n) => `#version 300 es
precision highp float; precision highp int;
#define N ${n}
const vec2 G0 = vec2(-60., ${Y0}.), G1 = vec2(1140., ${Y1}.);
uniform vec2 G[${(GX + 1) * (GY + 1)}]; uniform vec4 box; uniform float px;
vec2 on(vec2 p) { vec2 q = clamp((p - G0) / (G1 - G0), 0., 1.) * vec2(${GX}., ${GY}.); ivec2 i = ivec2(min(floor(q), vec2(${GX - 1}., ${GY - 1}.))); vec2 f = q - vec2(i); int k = i.y * ${GX + 1} + i.x; return mix(mix(G[k], G[k + 1], f.x), mix(G[k + ${GX + 1}], G[k + ${GX + 2}], f.x), f.y); }
vec4 clip(vec2 s, float z) { vec2 c = (s - box.xy) / box.zw * 2. - 1.; return vec4(c.x, -c.y, z, 1.); }
float wid(float y) { return ${(0.049 * FINE).toFixed(5)} * (y - ${H0}.); }`;
  const VS = (n) => HEAD(n) + `
${n === 10 ? "in vec4 a0, a1, a2, a3, a4;" : "in vec4 a0, a1;"} in vec2 at; in vec4 ink; in vec4 m;
uniform int part; uniform vec4 lend[64]; uniform float lendN; uniform vec3 sun;
out vec2 uv; out vec2 st; out vec3 tone; out vec3 nor; out float side; out float soft; flat out float mean; flat out float seed;
vec2 pt(int k) { k = k % N; ${n === 10 ? "vec4 q = k < 2 ? a0 : k < 4 ? a1 : k < 6 ? a2 : k < 8 ? a3 : a4;" : "vec4 q = k < 2 ? a0 : a1;"} return k % 2 == 0 ? q.xy : q.zw; }
void main() {
  bool up = abs(m.x) > .02 || abs(m.y) + abs(m.z) > .004 || abs(m.w) > .001; seed = ink.w; mean = 1.; side = 0.; soft = 1.; tone = ink.rgb; st = vec2(.5);
  gl_Position = vec4(2., 2., 2., 1.); if (abs(m.w) > 1.56) return; if (part == 0 && !up) return; if (part == 1 && up) return; if (part >= 2 && !up) return;
  int id = gl_VertexID, per = part == 3 ? 6 : 3, k = id / per, c = id % per; if (k >= N) return; vec2 p; float drop = 0.;
  float w = wid(at.y), thick = w * .34;
  if (part == 3) { int e = (c == 1 || c == 2 || c == 4) ? k + 1 : k; if (c == 2 || c == 4 || c == 5) drop = thick; p = pt(e); vec2 d = pt(k + 1) - pt(k), o = (pt(k) + pt(k + 1)) * .5 - at, nn = vec2(d.y, -d.x); if (dot(nn, o) < 0.) nn = -nn; if (nn.y < 0.) return; nn = normalize(nn); side = 1.; soft = .42 + .3 * nn.x; }
  else p = c == 0 ? at : pt(k + c - 1);
  vec2 r = p - at; float depth = r.y / .62, cf = cos(m.w), sf = sin(m.w);
  uv = p; ${n === 4 ? "int L = int(floor(seed * lendN)) * 2; vec4 q0 = lend[L], q1 = lend[L + 1]; int kk = (k + c - 1) % 4; st = c == 0 && part != 3 ? vec2(.5) : kk == 0 ? vec2(0.) : kk == 1 ? vec2(1., 0.) : kk == 2 ? vec2(1.) : vec2(0., 1.); uv = c == 0 && part != 3 ? (q0.xy + q0.zw + q1.xy + q1.zw) * .25 : kk == 0 ? q0.xy : kk == 1 ? q0.zw : kk == 2 ? q1.xy : q1.zw;" : ""}
  if (part == 2) {                                             /* its shadow on the floor: long from a low sun, softer the higher it is */
    float h = max(0., m.x); vec2 q = at + vec2(r.x, r.y * max(.25, cf)) * (c == 0 ? 1. : 1.12 + h / w * .5) + sun.xy * h; soft = c == 0 ? min(.62, .2 + h / w * .5) / (1. + h / w * .45) : 0.; vec2 s = on(q); gl_Position = clip(s, 0.); return; }
  float z = m.x + r.x * m.y + depth * m.z + depth * sf; float yy = r.y * cf; if (part == 0) { z = 0.; yy = r.y; }
  nor = normalize(vec3(-m.y + (seed - .5) * ${n === 4 ? ".10" : ".0"}, -m.z - sf * .9 + (fract(seed * 17.) - .5) * ${n === 4 ? ".10" : ".0"}, 1.));
  vec2 s = on(at + vec2(r.x, yy)); float grow = 1. + max(0., m.x) / 900.; vec2 s0 = on(at); s = s0 + (s - s0) * grow; s.y -= (z - drop) * px; gl_Position = clip(s, 1. - (at.y - ${Y0}.) / ${Y1 - Y0}. * 1.7);
}`;
  const FS = `#version 300 es
precision highp float; precision highp int;
in vec2 uv; in vec2 st; in vec3 tone; in vec3 nor; in float side; in float soft; flat in float mean; flat in float seed;
uniform sampler2D P; uniform int part; uniform bool painted; uniform vec3 L; uniform vec2 lamp; uniform vec4 box; uniform float dpr; out vec4 o;
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
void main() {
  if (part == 2) { o = vec4(.05, .03, .02, 1.) * soft; return; }
  if (part == 0) { float n = vn(uv * .9) * .5 + vn(uv * 2.7) * .5; vec3 c = mix(vec3(.17, .115, .075), vec3(.34, .245, .165), n); o = vec4(c, 1.); return; }   /* the bed a lifted stone leaves */
  vec3 t = texture(P, vec2(uv.x / 1080., (uv.y - ${Y0}.) / ${Y1 - Y0}.)).rgb, c; float lum = dot(t, vec3(.3, .59, .11));
  if (painted) c = t; else { vec2 e = min(st, 1. - st); float edge = smoothstep(0., .16, min(e.x, e.y)), k = clamp(lum / .60, .45, 1.45); float rim = (st.x - st.y) * .5; c = (tone + .012) * vec3(1.17, 1.09, .985) * mix(1., k, .6) * (.66 + .34 * edge) * (1. + rim * .13); c += (vn(gl_FragCoord.xy / dpr * 1.1 + seed * 40.) - .5) * .05 * (.4 + lum); }
  if (side > .5) { c = c * soft * .8; o = vec4(c, 1.); return; }
  vec3 nn = normalize(nor), V = normalize(vec3(0., .75, .66)), Hh = normalize(L + V); float lit = dot(nn, L) / L.z; c *= clamp(mix(1., lit, .9), .46, 1.75);
  float sp = pow(max(0., dot(nn, Hh)), 46.) - pow(max(0., Hh.z), 46.); c += max(0., sp) * (.16 + .55 * lum) * vec3(1., .9, .7);
  o = vec4(c, 1.);
}`;
  const BV = HEAD(0) + `
in vec2 p; out vec2 q; void main() { q = p; gl_Position = clip(on(p), 0.); }`;
  const BF = `#version 300 es
precision highp float; in vec2 q; uniform vec4 wave; uniform vec2 show; out vec4 o;
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
void main() { float w = ${(0.049 * FINE).toFixed(5)} * (q.y - ${H0}.), h = ${FINE} * (8. + (q.y - 1150.) * .0368), d = length((q - wave.xy) / vec2(w, h)) / wave.z - wave.w; float g = smoothstep(.02, -.06, d); float a = mix(show.x, show.y, g);
  float n = vn(q * .7) * .55 + vn(q * 2.3) * .45; o = vec4(mix(vec3(.19, .13, .085), vec3(.36, .265, .18), n), 1.) * a; }`;

  let gl = null, cv = null, prog = {}, tex = null, bedN = 0, bedV = null, failed = false;
  function make(vs, fs, names) {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < k; i++) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }
  let ready = null;
  function start() {
    if (ready) return ready;
    return (ready = new Promise((res) => {
      cv = document.createElement("canvas"); try { gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); } catch (_) { gl = null; }
      if (!gl) { failed = true; res(false); return; }
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); failed = true; });
      const im = new Image(); im.onerror = () => { failed = true; res(false); };
      im.onload = () => {
        try {
          prog[10] = make(VS(10), FS, ["a0", "a1", "a2", "a3", "a4", "at", "ink", "m"]); prog[4] = make(VS(4), FS, ["a0", "a1", "at", "ink", "m"]); prog.bed = make(BV, BF, ["p"]);
          const c = document.createElement("canvas"); c.width = 1080; c.height = Y1 - Y0; c.getContext("2d").drawImage(im, 0, -Y0, 1080, 1935);
          tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          /* the bed: strips between the round's upper edge and the bench */
          const v = [], at = (a, x) => { for (let i = 1; i < a.length; i++) if (x <= a[i][0]) { const [p, q] = [a[i - 1], a[i]]; return p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); } return a[a.length - 1][1]; };
          for (let i = 0; i < 40; i++) for (let j = 0; j < 14; j++) { const q = (a, b) => { const x = a / 40 * 1080, t = at(F.top, x), f = at(F.foot, x); return [x, t + (f - t) * b / 14]; }, a = q(i, j), b = q(i + 1, j), c1 = q(i + 1, j + 1), d = q(i, j + 1); v.push(...a, ...b, ...c1, ...a, ...c1, ...d); }
          bedN = v.length / 2; bedV = gl.createVertexArray(); gl.bindVertexArray(bedV); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
          const l = new Float32Array(256); F.lend.slice(0, 32).forEach((q, i) => l.set(q.slice(0, 8), i * 8)); for (const k of [10, 4]) { gl.useProgram(prog[k].p); if (prog[k].u.lend) { gl.uniform4fv(prog[k].u.lend, l); gl.uniform1f(prog[k].u.lendN, Math.min(32, F.lend.length)); } }
          res(true);
        } catch (e) { console.error("[floor]", e); failed = true; res(false); }
      };
      im.src = "../../art/worlds/world_aesthetica.webp";
    }));
  }
  function buffers(s) {
    if (s.vao) return; const step = s.N * 2 + 6, B = 4; s.vao = gl.createVertexArray(); gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, s.st, gl.STATIC_DRAW); let i = 0;
    for (let k = 0; k < s.N / 2; k++, i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, step * B, k * 16); gl.vertexAttribDivisor(i, 1); }
    gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 2, gl.FLOAT, false, step * B, s.N * 8); gl.vertexAttribDivisor(i++, 1); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, step * B, s.N * 8 + 8); gl.vertexAttribDivisor(i++, 1);
    s.mb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, s.mb); gl.bufferData(gl.ARRAY_BUFFER, s.m.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(i, 1); gl.bindVertexArray(null);
  }

  /* ---------- the stones' weight ---------- */
  let cur = null, old = null, wave = null, tick = 0, busy = false, moving = 0, last = -1e9;
  const touch = { on: false, x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, r: 0 }, tail = [];
  const REACH = 5.4, SPEED = 34, TURN = 0.62;
  function physics(s, dt, t) {
    const { C, m, v } = s, g = 900; let live = 0;
    for (let i = 0; i < s.n; i++) {
      const j = i * 4, k = i * 3, x = C[i * 2], y = C[i * 2 + 1], w = wid(y), h = hgt(y); let want = 0, wx = 0, wy = 0, held = false;
      if (touch.r > 0.01) { const dx = (x - touch.x) / w, dy = (y - touch.y) / h, d = Math.hypot(dx, dy), R = REACH * touch.r; if (d < R) { const q = 1 - d / R, e = q * q * (3 - 2 * q); held = true; want = w * (0.25 + 1.15 * e) * touch.r * (0.72 + 0.56 * hash(i)); const l = 0.62 * Math.sin(Math.min(1, q * 1.5) * Math.PI) * touch.r + 0.1, dd = d || 1; wx = -dx / dd * l + touch.vx * 0.0011; wy = -dy / dd * l * 0.9 + touch.vy * 0.0011 + (hash(i + 0.3) - 0.5) * 0.3; } }
      if (!held && m[j] <= 0.001 && !v[k] && !m[j + 1] && !m[j + 2]) { m[j] = 0; continue; }
      if (held) { v[k] += ((want - m[j]) * 190 - v[k] * 17) * dt; v[k + 1] += ((wx - m[j + 1]) * 150 - v[k + 1] * 13) * dt; v[k + 2] += ((wy - m[j + 2]) * 150 - v[k + 2] * 13) * dt; }
      else { v[k] -= g * dt * (0.8 + 0.4 * hash(i + 0.7)); const low = m[j] < w * 0.5 ? 1 : 0; v[k + 1] += (-m[j + 1] * (60 + 340 * low) - v[k + 1] * (3 + 20 * low)) * dt; v[k + 2] += (-m[j + 2] * (60 + 340 * low) - v[k + 2] * (3 + 20 * low)) * dt; }
      m[j] += v[k] * dt; m[j + 1] += v[k + 1] * dt; m[j + 2] += v[k + 2] * dt;
      if (m[j] < 0) { m[j] = 0; if (v[k] < -70) { v[k] *= -0.24; v[k + 1] += (hash(i + t) - 0.5) * 3; } else v[k] = 0; }
      if (!held && m[j] < 0.05 && Math.abs(m[j + 1]) + Math.abs(m[j + 2]) < 0.012 && Math.abs(v[k]) < 9) { m[j] = m[j + 1] = m[j + 2] = 0; v[k] = v[k + 1] = v[k + 2] = 0; continue; }
      live++;
    }
    return live;
  }
  function breeze(s, t) {                                       /* untouched, a breath of light runs across the stones now and then */
    const { C, m } = s, k = t * 26 - 6; for (let i = 0; i < s.n; i++) { const x = C[i * 2], y = C[i * 2 + 1], d = (x * 0.8 + (1800 - y) * 0.9) / 34 - k, e = Math.exp(-d * d / 5); if (e > 0.03 && !s.v[i * 3]) { m[i * 4] = e * wid(y) * 0.12; m[i * 4 + 1] = -Math.sin(d * 0.8) * e * 0.26; m[i * 4 + 2] = -e * 0.2; } else if (!s.v[i * 3]) m[i * 4] = m[i * 4 + 1] = m[i * 4 + 2] = 0; } }
  function start2(s, w) { for (let i = 0; i < s.n; i++) { const x = s.C[i * 2], y = s.C[i * 2 + 1], dx = (x - w.x) / wid(y), dy = (y - w.y) / hgt(y); s.t[i] = Math.hypot(dx, dy) / SPEED + hash(i + 0.2) * 0.13; } }
  function turning(s, t, leaving) {
    const m = s.m; let open = 0; for (let i = 0; i < s.n; i++) {
      const p = (t - s.t[i]) / TURN, j = i * 4, w = wid(s.C[i * 2 + 1]), k = hash(i + 0.9) - 0.5; if (leaving) { if (p <= 0) { m[j + 3] = 0; open++; continue; } if (p >= 0.46) { m[j + 3] = 1.6; m[j] = 0; continue; } open++; const q = p / 0.46; m[j] = Math.sin(q * 1.57) * w * 1.25; m[j + 3] = q * q * 1.55; m[j + 1] = k * q * 0.7; m[j + 2] = 0; }
      else { if (p <= 0.42) { m[j + 3] = 1.6; m[j] = 0; open++; continue; } if (p >= 1) { if (m[j + 3] || m[j]) { m[j] = m[j + 1] = m[j + 2] = m[j + 3] = 0; s.v[i * 3] = 60; } continue; } open++; const q = (p - 0.42) / 0.58, e = 1 - (1 - q) * (1 - q); m[j] = Math.cos(q * 1.57) * w * 1.3; m[j + 3] = -(1 - e) * 1.55; m[j + 1] = k * (1 - q) * 0.7; m[j + 2] = 0; }
    }
    return open;
  }

  /* ---------- laying another picture ---------- */
  let queue = null;
  function lay(id, from) {
    if (busy) { queue = [id, from]; return Promise.resolve(); } busy = true; A.onFloor(id);
    return start().then((ok) => (ok ? Promise.all([get(id), get("peacock")]) : null)).then((two) => { const s = two && two[0]; if (two && !base) { base = two[1]; buffers(base); }
      busy = false; if (!s) { if (failed) A.lay(id); return; }
      buffers(s); const S = PL.scene && PL.scene.S; if (cur === s) return; s.m.fill(0); s.v.fill(0);
      old = cur || base; cur = s; wave = { x: from ? from[0] : 540, y: from ? from[1] : 1430, t: 0 }; if (S && S.still) { wave = null; old = null; still(); return; } start2(old, wave); start2(cur, wave); turning(cur, 0, false); touch.r = 0; tail.length = 0;
    }).catch(() => { busy = false; PK.toast(navigator.onLine ? "That picture didn't arrive. Try again." : "You're offline, and that picture hasn't been laid here yet."); });
  }
  let base = null;
  const still = () => { if (PL.scene && PL.scene.S.still) PL.scene.frame(); };

  function paint(g, S) {
    const pxl = S.at(0.5, 0.74)[2] / 1080, a = S.at(0, Y0 / 1935), b = S.at(1, Y1 / 1935), top = Math.max(0, Math.floor(a[1] - 70 * pxl)), bot = Math.min(S.h, Math.ceil(b[1] + 4)); if (bot - top < 8) return;
    const D = Math.min(S.dpr, 2), w = Math.round(S.w * D), h = Math.round((bot - top) * D); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) { const p = S.at((-60 + i * 1200 / GX) / 1080, (Y0 + j * (Y1 - Y0) / GY) / 1935), k = (j * (GX + 1) + i) * 2; grid[k] = p[0]; grid[k + 1] = p[1]; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    const box = [0, top, S.w, bot - top], common = (q) => { gl.useProgram(q.p); gl.uniform2fv(q.u.G, grid); gl.uniform4fv(q.u.box, box); if (q.u.px) gl.uniform1f(q.u.px, pxl); };
    const was = old ? (old.painted ? 0 : 1) : cur.painted ? 0 : 1, is = cur.painted ? 0 : 1;
    if (was || is) { const q = prog.bed; common(q); gl.uniform4f(q.u.wave, wave ? wave.x : 0, wave ? wave.y : 0, SPEED, wave ? wave.t - (is ? 0.02 : TURN * 0.62) : 1e6); gl.uniform2f(q.u.show, was, is); gl.bindVertexArray(bedV); gl.drawArrays(gl.TRIANGLES, 0, bedN); }
    const sway = S.still ? 0 : Math.sin(S.t * 0.23) * 0.1, L = [0.46 + sway, -0.34, 0.82], ln = Math.hypot(...L);
    const run = (s, part) => { const q = prog[s.N]; common(q); gl.uniform1i(q.u.part, part); if (q.u.painted) gl.uniform1i(q.u.painted, s.painted ? 1 : 0); gl.uniform3f(q.u.L, L[0] / ln, L[1] / ln, L[2] / ln); if (q.u.sun) gl.uniform3f(q.u.sun, -0.62, 0.3, 0); if (q.u.dpr) gl.uniform1f(q.u.dpr, D); gl.bindVertexArray(s.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, part === 3 ? s.N * 6 : s.N * 3, s.n); };
    const list = old ? [old, cur] : [cur]; for (const s of list) { gl.bindBuffer(gl.ARRAY_BUFFER, s.mb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.m); }
    for (const s of list) run(s, 0); for (const s of list) if (!s.painted || (wave && was)) run(s, 1); for (const s of list) run(s, 2);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); for (const s of list) { run(s, 3); run(s, 4); } gl.bindVertexArray(null);
    g.drawImage(cv, 0, 0, w, h, 0, top, S.w, bot - top);
  }
  /* with no graphics card to ask: the laid picture as flat stones */
  function plain(g, S) { if (!flatSet) return; const s = flatSet, k = s.N * 2 + 6; g.fillStyle = "#3e2e22"; g.beginPath(); RIM.forEach((p, i) => { const q = S.at(p[0] / 1080, p[1] / 1935); g[i ? "lineTo" : "moveTo"](q[0], q[1]); }); g.fill(); for (let i = 0; i < s.n; i++) { const o = i * k; g.fillStyle = `rgb(${s.st[o + 10] * 255 | 0},${s.st[o + 11] * 245 | 0},${s.st[o + 12] * 225 | 0})`; g.beginPath(); for (let c = 0; c < 4; c++) { const q = S.at(s.st[o + c * 2] / 1080, s.st[o + c * 2 + 1] / 1935); g[c ? "lineTo" : "moveTo"](q[0], q[1]); } g.fill(); } }
  let flatSet = null;

  /* ---------- the finger ---------- */
  const back = (x, y, S) => { const a = S.at(0, Y0 / 1935), b = S.at(1, Y1 / 1935); return [(x - a[0]) / (b[0] - a[0]) * 1080, Y0 + (y - a[1]) / (b[1] - a[1]) * (Y1 - Y0)]; };
  const inside = (x, y) => { let c = false; for (let i = 0, j = RIM.length - 1; i < RIM.length; j = i++) { const [a, b] = RIM[i], [p, q] = RIM[j]; if (b > y !== q > y && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c; };
  let downAt = 0, from = null;
  const wake = () => { if (failed) return; start().then((ok) => ok && get("peacock")).then((s) => { if (s) { base = s; buffers(s); if (!cur && !busy) cur = s; } }).catch(() => {}); };
  const PL = A.place({
    label: "The mosaic floor: draw a finger over it to lift the stones, tap it to lay another picture",
    init(S) { S.canvas.style.touchAction = "pan-y"; if (S.still) return; const idle = window.requestIdleCallback || ((f) => setTimeout(f, 900)); idle(wake, { timeout: 2500 }); },
    grab(x, y, S) { const p = back(x, y, S); if (!inside(...p)) return false; if (!touch.on) { touch.on = true; downAt = performance.now(); from = [x, y]; touch.x = p[0]; touch.y = p[1]; touch.vx = touch.vy = 0; last = S.t; wake(); if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(6); } catch (_) { /* not allowed yet */ } } return true; },
    drag(x, y, dx, dy, S, held) { if (!held) return; const p = back(x, y, S), dt = Math.max(0.008, S.dt || 0.016); touch.vx += ((p[0] - touch.x) / dt - touch.vx) * 0.35; touch.vy += ((p[1] - touch.y) / dt - touch.vy) * 0.35; touch.x = p[0]; touch.y = p[1]; last = S.t; },
    release(x, y, S, moved) { const ms = performance.now() - downAt, was = touch.on; touch.on = false; if (was && from && moved > 60 && ms < 320 && Math.abs(x - from[0]) > 50) A.next(back(from[0], from[1], S)); from = null; },
    tap(x, y, S) { const p = back(x, y, S); if (inside(...p)) A.next(p); },
    draw(g, S) {
      if (failed) { plain(g, S); return; } if (!cur || !tex) return; const dt = Math.min(0.033, S.dt || 0.016); tick += dt;
      if (S.still) { if (!cur.painted) paint(g, S); return; }
      touch.r += ((touch.on ? 1 : 0) - touch.r) * Math.min(1, dt * (touch.on ? 11 : 26)); if (!touch.on && touch.r < 0.03) touch.r = 0; touch.vx *= 0.86; touch.vy *= 0.86;
      if (wave) { wave.t += Math.min(0.1, S.dt || 0.016); const a = turning(old, wave.t, true), b = turning(cur, wave.t, false); if (!a && !b) { wave = null; old = null; const q = queue; queue = null; if (q) lay(...q); } moving = 1; last = S.t; }
      else {
        for (let i = 0, n = S.dt > 0.02 ? 2 : 1; i < n; i++) moving = physics(cur, dt / n, tick); if (touch.on || moving) last = S.t; const idle = S.t - last - 3.2, k = idle % 9;
        if (idle > 0 && k < 4.4) { breeze(cur, k); moving = 1; } else if (idle > 0 && !moving) cur.m.fill(0);
      }
      if (!cur.painted || moving || touch.r) paint(g, S);
    }
  });
  A.lay = (id, p) => { if (failed) return id === "peacock" ? ((flatSet = null), A.onFloor(id), Promise.resolve()) : get(id).then((s) => { flatSet = s; A.onFloor(id); still(); }); return lay(id, p); };
  A.preload = (id) => get(id).catch(() => {});
  const c = PL.scene && PL.scene.S.canvas; if (c) { c.tabIndex = 0; addEventListener("keydown", (e) => { if (document.activeElement === c && (e.key === "Enter" || e.key === " " || e.key === "ArrowRight")) { e.preventDefault(); A.next(); } }); }
})();
