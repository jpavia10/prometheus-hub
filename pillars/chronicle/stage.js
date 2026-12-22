/* Chronicle's scene (21 Dec 2026): three painted windows and the open book beneath them. Touch a window and the light behind it comes
   through: its glass brightens, the room takes its hour, and the window's own colours fall across the sill, the pages and the table. Move
   the finger and the light moves behind the glass. Each window opens the book at a part of the story; drag a page to turn it, tap to read.
   The light is worked out small, in the painting's own space, only when it changes (light); every frame lays it over the painting and
   draws the pages (show). Drawn exactly on the painting through kit/place.js: S.at. */
(function () {
  "use strict";
  const K = window.CHRONICLE; if (!K || !K.place || !PK.leaf) return;
  const PWD = 1080, PHT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif';
  /* the glass, measured: centre, half width, top of the arch, where the arch begins; all three stand on y = 932 */
  const WIN = [[246, 131.5, 57, 340], [671, 171.5, 22, 340], [1097, 131.5, 57, 340]], HOME = [[212, 548], [671, 292], [1112, 430]];
  /* the pages, from the spine outward: upper and lower edge at the same share of the width */
  const F = [0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.82, 1], Z = (x, y) => x.map((v, i) => [v, y[i]]);
  const LT = Z([563, 527, 473, 405, 338, 270, 193, 112], [1046, 993, 981, 981, 988, 1002, 1010, 1009]), LB = Z([554, 510, 444, 361, 279, 196, 102, 3], [1398, 1354, 1330, 1330, 1345, 1358, 1364, 1370]);
  const RT = Z([565, 601, 655, 722, 789, 856, 932, 1013], [1047, 1018, 996, 991, 997, 1007, 1014, 1010]), RB = Z([554, 598, 664, 747, 829, 912, 1006, 1105], [1400, 1361, 1339, 1344, 1356, 1362, 1366, 1374]);
  const along = (a, t) => { t = Math.max(0, Math.min(1, t)); let i = 0; while (i < 6 && t > F[i + 1]) i++; const h = F[i + 1] - F[i], f = (t - F[i]) / h, m = (k, j) => (k === 0 ? (a[1][j] - a[0][j]) / (F[1] - F[0]) : k === 7 ? (a[7][j] - a[6][j]) / (F[7] - F[6]) : (a[k + 1][j] - a[k - 1][j]) / (F[k + 1] - F[k - 1])), c = (j) => { const f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * a[i][j] + (f3 - 2 * f2 + f) * h * m(i, j) + (3 * f2 - 2 * f3) * a[i + 1][j] + (f3 - f2) * h * m(i + 1, j); }; return [c(0), c(1)]; };

  /* ---------- the pages ---------- */
  const PW = 512, PH = 372, HD = 2, INK = "#33200f", RED = "#a03d29", BLUE = "#2c4a66";
  function paper(seed) {
    const c = document.createElement("canvas"); c.width = PW * HD; c.height = PH * HD; const g = c.getContext("2d"), r = PK.ink.rand(seed); g.scale(HD, HD); const b = g.createLinearGradient(0, 0, PW, PH); b.addColorStop(0, "#efd7ab"); b.addColorStop(0.6, "#e7ca98"); b.addColorStop(1, "#dab682"); g.fillStyle = b; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 34; i++) { const x = r() * PW, y = r() * PH, d = 20 + r() * 80, q = g.createRadialGradient(x, y, 0, x, y, d); q.addColorStop(0, r() < 0.5 ? "rgba(150,100,40,.07)" : "rgba(255,240,205,.11)"); q.addColorStop(1, "rgba(150,100,40,0)"); g.fillStyle = q; g.fillRect(x - d, y - d, d * 2, d * 2); } g.fillStyle = "rgba(96,60,20,.09)"; for (let i = 0; i < 320; i++) g.fillRect(r() * PW, r() * PH, 1 + r() * 7, 0.7);
    return [c, g];
  }
  const wrap = (g, t, w) => { const o = []; let l = ""; for (const x of String(t).split(/\s+/)) { const n = l ? l + " " + x : x; if (g.measureText(n).width > w && l) { o.push(l); l = x; } else l = n; } if (l) o.push(l); return o; };
  const lines = (g, t, w, n) => { const l = wrap(g, t, w); if (l.length <= n) return l; const k = l.slice(0, n); let e = k[n - 1]; while (g.measureText(e + "…").width > w) e = e.slice(0, -1); k[n - 1] = e.replace(/[\s,;:.]+$/, "") + "…"; return k; };
  const pic = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  let art = null;                                                /* the painting itself: its own drawn landscape stands in where a page has no picture */
  function plate(e, im) {
    const [c, g] = paper(e.title.length * 131 + 7), x0 = 108, w = PW - 142, cx = x0 + w / 2;
    if (e.big && !im) { g.textAlign = "center"; g.fillStyle = INK; if (e.kind === "date") { g.font = `600 160px ${SERIF}`; g.fillText(e.big[0], cx, 196); g.fillStyle = RED; g.font = `500 46px ${SERIF}`; g.fillText(e.big[1], cx, 262); g.fillStyle = INK; g.font = `italic 500 32px ${SERIF}`; g.fillText(e.big[2], cx, 310); } else { let fs = 108; do { fs -= 4; g.font = `600 ${fs}px ${SERIF}`; } while (g.measureText(e.big[0]).width > w - 20 && fs > 30); g.fillText(e.big[0], cx, 184); g.fillStyle = RED; g.fillRect(cx - 34, 214, 68, 2.5); g.fillStyle = INK; g.font = `italic 500 32px ${SERIF}`; lines(g, e.big[1], w - 20, 2).forEach((l, i) => g.fillText(l, cx, 262 + i * 38)); } return c; }
    const cap = e.cap || (e.from ? e.from.split(":")[0] : ""); g.font = `italic 500 26px ${SERIF}`; const L = cap ? lines(g, cap, w - 12, 2) : [], ph = PH - 44 - L.length * 32 - (L.length ? 14 : 0); let iw, ih, sx, sy, sw, sh;
    if (im) { const doc = im.height > im.width * 1.05, W = im.width, H = im.height; const k = doc ? Math.max(ph * 0.92 / H, 0) : 0; if (doc) { iw = Math.min(w, Math.max(W * k, ph * 0.8)); ih = ph; } else { iw = Math.min(w, ph * Math.max(1.3, Math.min(1.75, W / H))); ih = Math.min(ph, iw / Math.max(1.3, Math.min(2.1, W / H))); } const q = Math.min(W / iw, H / ih); sw = iw * q; sh = ih * q; sx = (W - sw) / 2; sy = (H - sh) * (doc ? 0.22 : 0.5); } else if (art) { iw = w * 0.96; ih = Math.min(ph, iw * 0.52); sx = 150; sy = 1060; sw = 400; sh = sw * ih / iw; im = art; } else return c;
    const x = cx - iw / 2, y = 22 + (ph - ih) / 2, lean = ((e.title.length % 5) - 2) * 0.006; g.save(); g.translate(cx, y + ih / 2); g.rotate(lean); g.translate(-cx, -y - ih / 2);
    if (im !== art) { g.shadowColor = "rgba(60,30,8,.55)"; g.shadowBlur = 12 * HD; g.shadowOffsetX = 2 * HD; g.shadowOffsetY = 5 * HD; g.fillStyle = "#f8eedb"; g.fillRect(x - 7, y - 7, iw + 14, ih + 14); g.shadowColor = "transparent"; } else g.globalAlpha = 0.86;
    g.imageSmoothingQuality = "high"; g.drawImage(im, sx, sy, sw, sh, x, y, iw, ih); if (im !== art) { g.fillStyle = "rgba(120,72,20,.10)"; g.fillRect(x, y, iw, ih); } g.restore(); g.textAlign = "center"; g.fillStyle = INK; L.forEach((l, i) => g.fillText(l, cx, PH - 30 - (L.length - 1 - i) * 32)); return c;
  }
  function words(e) {
    const [c, g] = paper(e.title.length * 77 + 31), x = 36, w = PW - 160; let y = 54; g.fillStyle = RED; g.font = `italic 500 30px ${SERIF}`; g.fillText(lines(g, e.kicker, w, 1)[0], x, y); let fs = 46, T; do { fs -= 2; g.font = `600 ${fs}px ${SERIF}`; T = wrap(g, e.title, w); } while (T.length > 2 && fs > 32); T = lines(g, e.title, w, 3); y += fs + 6; g.fillStyle = INK; for (const t of T) { g.fillText(t, x, y); y += fs * 1.1; }
    g.fillStyle = BLUE; g.fillRect(x, y - fs * 0.62, 56, 2.5); y += 14; g.fillStyle = INK; g.font = `500 28px ${SERIF}`; const n = Math.max(1, Math.floor((PH - 20 - y) / 35) + 1); for (const l of lines(g, e.body, w, n)) { g.fillText(l, x, y); y += 35; } return c;
  }
  const cache = new Map();
  function page(e) {
    let p = cache.get(e.key); if (p) return p; p = { l: plate(e, null), r: words(e), tl: null, tr: null }; cache.set(e.key, p); if (cache.size > 14) { const k = cache.keys().next().value, o = cache.get(k); if (o !== p) { cache.delete(k); if (gl) { o.tl && gl.deleteTexture(o.tl); o.tr && gl.deleteTexture(o.tr); } } }
    if (e.img) pic(e.img).then((im) => { p.l = plate(e, im); if (gl && p.tl) { gl.deleteTexture(p.tl); p.tl = null; } fresh = true; still(); }).catch(() => {}); return p;
  }

  /* ---------- light and paper, on the graphics card ---------- */
  const COMMON = `#version 300 es
precision highp float;
const vec4 W[3] = vec4[3](${WIN.map((w) => `vec4(${w.map((v) => v.toFixed(1)).join(",")})`).join(", ")});
float arch(vec2 p, vec4 w) { float dx = abs(p.x - w.x), s; if (p.y > w.w) s = w.y - dx; else { float h = w.w - w.z, R = (w.y * w.y + h * h) / (2. * w.y); s = R - length(vec2(dx, p.y) - vec2(w.y - R, w.w)); } return min(s, 932. - p.y); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }`;
  /* how much of each colour reaches every point of the painting, kept as the square root of a third of it */
  const LIGHT = COMMON + `
in vec2 q; uniform sampler2D T; uniform vec3 lit; uniform vec2 sun[3]; out vec4 o;
const vec3 ROOM[3] = vec3[3](vec3(.92, .70, .62), vec3(1.06, 1.02, .96), vec3(.60, .68, .98)); const vec3 GLOW[3] = vec3[3](vec3(1., .52, .34), vec3(1., .90, .66), vec3(.30, .46, 1.)); const float FAR[3] = float[3](.30, .02, -.86); const float PUSH[3] = float[3](1.5, .92, 2.5);
void main() {
  vec2 p = q * vec2(1080., 1935.); float all = lit.x + lit.y + lit.z; vec3 g = (vec3(.80, .76, .74) * max(0., 1. - all) + ROOM[0] * lit.x + ROOM[1] * lit.y + ROOM[2] * lit.z) / max(1., all); float glass = 0.; vec3 fall = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float d = arch(p, W[i]), inn = smoothstep(-1.5, 2.5, d), r = length((p - sun[i]) / vec2(150., 180.)); glass = max(glass, inn);
    vec3 on = vec3(1.06) + exp(-r * r) * vec3(.72, .66, .50) + exp(-r * r * .16) * .12; if (i == 2) on = vec3(1.30, 1.36, 1.46) + exp(-r * r) * vec3(.8, .95, 1.1); g = mix(g, mix(vec3(.50, .50, .56), on, lit[i]), inn);
    float away = max(0., -d); g += (1. - inn) * lit[i] * GLOW[i] * (exp(-away / 26.) * .75 + exp(-away / 120.) * .26) * smoothstep(1010., 930., p.y);
    float t = p.y - 940.; if (t < 0. || lit[i] < .01) continue;
    /* the window laid out along the sill, the book and the table: its foot nearest, its point farthest, sliding away from the light behind it */
    float len = mix(500., 760., clamp((sun[i].y - 200.) / 600., 0., 1.)), v = t / len; if (v > 1.2) continue; float cx = W[i].x + ((W[i].x - sun[i].x) / W[i].y * .42 + FAR[i]) * t, sp = 1. + t / 900.; vec2 w = vec2(W[i].x + (p.x - cx) / sp, 932. - v * (932. - W[i].z));
    float soft = 7. + t * .045, m = smoothstep(-soft * .35, soft, arch(w, W[i])); vec2 s = w; if (s.x > 1074.) s.x = 2148. - s.x; vec3 c = textureLod(T, s / vec2(1080., 1935.), (i == 2 ? 3.2 : 1.8) + t * .0035).rgb; float l = dot(c, vec3(.33)); c = max(vec3(0.), mix(vec3(l), c, i == 2 ? 1.3 : 1.45)); fall += lit[i] * m * c * PUSH[i] * (1. - .4 * v) * smoothstep(0., 14., t);
  }
  g = g * mix(vec3(1.), vec3(.86), min(1., dot(fall, vec3(.4)))) + (1. - glass) * fall * vec3(.80, .74, .74); o = vec4(sqrt(clamp(g / 3.6, 0., 1.)), 1.);
}`;
  const QUAD = "#version 300 es\nin vec2 p; out vec2 q; void main() { q = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }";
  /* the painting again, by that light: where it is brighter it is added, where it is darker it is covered */
  const MV = COMMON + "\nin vec2 a; in vec2 b; uniform vec2 S; out vec2 P; void main() { P = b; gl_Position = vec4(a.x / S.x * 2. - 1., 1. - a.y / S.y * 2., 0., 1.); }";
  const MF = COMMON + "\nin vec2 P; uniform sampler2D T, G; out vec4 o; void main() { vec2 u = P / vec2(1080., 1935.); if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) { o = vec4(0.); return; } vec3 B = texture(T, u).rgb, g = texture(G, u).rgb; g = g * g * 3.6; float m = min(1., min(g.r, min(g.g, g.b))); vec3 c = B * (g - m); c += max(vec3(0.), g - 1.5) * B * B * .35; o = vec4(c, 1. - m); }";
  const PV = COMMON + "\nin vec2 a; in vec4 b; in float c; uniform vec2 S; out vec2 P; out vec2 uv; out float sh; void main() { P = b.xy; uv = b.zw; sh = c; gl_Position = vec4(a.x / S.x * 2. - 1., 1. - a.y / S.y * 2., 0., 1.); }";
  const PF = COMMON + `
in vec2 P; in vec2 uv; in float sh; uniform sampler2D T, G; uniform float spine; out vec4 o;
void main() { vec3 c = texture(T, uv).rgb, g = texture(G, clamp(P / vec2(1080., 1935.), 0., 1.)).rgb; g = g * g * 3.6; c *= g * (1. + sh); vec2 e = uv * vec2(512., 372.); float side = spine < .5 ? uv.x * 512. : 512. - uv.x * 512., d = min(side, min(e.y, 372. - e.y)), n = vn(uv * vec2(70., 52.)) * 3.2 + vn(uv * vec2(21., 16.)) * 2.4, k = smoothstep(n, n + 1.6, d); c *= mix(.72, 1., smoothstep(n, n + 5., d)); o = vec4(c * k, k); }`;
  let gl = null, cv = null, pr = {}, tex = null, map = null, fbo = null, vb = null, failed = false, fresh = true; const MAP = [324, 580];
  function prog(v, f, at) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[k] = gl.getUniformLocation(p, k); } return { p, u }; }
  const texOf = (src, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, MAP[0], MAP[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = mip && (gl.getExtension("EXT_texture_filter_anisotropic")); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
  function start(S) {
    cv = document.createElement("canvas"); cv.className = "ch-light"; try { gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) throw 0; pr.light = prog(QUAD, LIGHT, ["p"]); pr.room = prog(MV, MF, ["a", "b"]); pr.page = prog(PV, PF, ["a", "b", "c"]); vb = gl.createBuffer(); map = texOf(null); fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); failed = true; cv.remove(); }); S.layer.append(cv); } catch (e) { if (e) console.error("[windows]", e); failed = true; gl = null; }
    pic("../../art/worlds/world_chronicle.webp").then((im) => { art = im; if (gl) tex = texOf(im, true); cache.clear(); fresh = true; still(); }).catch(() => {});
  }
  const attrs = (l, stride) => { gl.bindBuffer(gl.ARRAY_BUFFER, vb); let o = 0; l.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); o += n; }); for (let i = l.length; i < 3; i++) gl.disableVertexAttribArray(i); }, use = (i, n, t, u) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); };
  const ONE = new Float32Array([-1, -1, 3, -1, -1, 3]);
  function light() { const { p, u } = pr.light; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, MAP[0], MAP[1]); gl.disable(gl.BLEND); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, ONE, gl.DYNAMIC_DRAW); attrs([2], 2); use(0, "T", tex, u); gl.uniform3fv(u.lit, lit); gl.uniform2fv(u.sun, [].concat(...sun)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  const GX = 6, GY = 12, room = new Float32Array(GX * GY * 24);
  function show(S, leaves) {
    const D = Math.min(1.5, S.dpr), w = Math.round(S.w * D), h = Math.round(S.h * D); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const N = []; for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) { const u = i / GX, v = j / GY, q = S.at(u, v); N.push([q[0], q[1], u * PWD, v * PHT]); } let k = 0; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const a = j * (GX + 1) + i; for (const n of [a, a + 1, a + GX + 1, a + 1, a + GX + 2, a + GX + 1]) { room.set(N[n], k); k += 4; } }
    let q = pr.room; gl.useProgram(q.p); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, room, gl.DYNAMIC_DRAW); attrs([2, 2], 4); gl.uniform2f(q.u.S, S.w, S.h); use(0, "T", tex, q.u); use(1, "G", map, q.u); gl.drawArrays(gl.TRIANGLES, 0, k / 4);
    q = pr.page; gl.useProgram(q.p); gl.uniform2f(q.u.S, S.w, S.h); for (const [pg, side, V] of leaves) { const t = side ? "tr" : "tl"; if (!pg[t]) pg[t] = texOf(side ? pg.r : pg.l, true); gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW); attrs([2, 4, 1], 7); use(0, "T", pg[t], q.u); use(1, "G", map, q.u); gl.uniform1f(q.u.spine, side ? 1 : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, V.length / 7); }
  }

  /* ---------- turning ---------- */
  let sec = 1, at = null, cur = null, nx = null, dir = 0, ang = 0, goal = null, touched = false, x0 = 0, v = 0, mode = null, pend = null;
  const idx = [null, null, null], lit = [0, 0, 0], want = [0, 1, 0], sun = HOME.map((p) => p.slice()), aim = HOME.map((p) => p.slice());
  const get = (s, i) => { const l = K.pages(s); return l[((i % l.length) + l.length) % l.length]; }, where = (s) => (idx[s] == null ? (idx[s] = K.startAt(s)) : idx[s]);
  function open(s, i, d) { if (goal !== null) done(); const e = get(s, i); if (cur && e.key === cur.key) { sec = s; idx[s] = i; return; } sec = s; idx[s] = i; nx = e; dir = d; ang = 0; goal = 1; K.show(s, e); const S = PL.scene.S; if (S.still) { done(); still(); } }
  function done() { if (goal === 1 && nx) cur = nx; else if (goal === 0 && pend !== null) idx[sec] = pend; dir = 0; ang = 0; goal = null; nx = null; pend = null; }
  function turn(d) { if (goal !== null) done(); touched = true; open(sec, where(sec) + d, d); }
  /* the light answers at once; the book follows when it is plain he meant the window and not the page */
  let gx = 0, sure = false; function lamp(s, p) { want.fill(0); want[s] = 1; label(s); if (p) aim[s] = [Math.max(WIN[s][0] - WIN[s][1] * 0.9, Math.min(WIN[s][0] + WIN[s][1] * 0.9, p[0])), Math.max(WIN[s][2] + 60, Math.min(900, p[1]))]; }
  function choose(s, p) { touched = true; lamp(s, p); if (s !== sec) open(s, where(s), s > sec ? 1 : -1); }
  /* one page as a strip: where it is on the screen, where on the painting, its share of the picture and its shade */
  const NS = 24; function strip(S, spot, shade, flip) { const V = new Float32Array((NS + 1) * 14); for (let i = 0; i <= NS; i++) { const t = i / NS, [p, q, up, dn] = spot(t), a = S.at(p[0] / PWD, p[1] / PHT), b = S.at(q[0] / PWD, q[1] / PHT), s = shade(t), u = flip ? 1 - t : t; V.set([a[0], a[1] - up, p[0], p[1], u, 0, s, b[0], b[1] - dn, q[0], q[1], u, 1, s], i * 14); } return V; }
  const flat = (S, pg, right, dark) => [pg, right, strip(S, (t) => [along(right ? RT : LT, t), along(right ? RB : LB, t), 0, 0], (t) => -0.5 * Math.exp(-t * 13) + 0.05 * Math.exp(-Math.pow((t - 0.3) * 4, 2)) - 0.1 * t - (dark || 0) * (1 - t * 0.5), !right)];
  function leaf(S, front, back, a, way) {
    const wide = (S.at(RT[7][0] / PWD, 0.52)[0] - S.at(LT[7][0] / PWD, 0.52)[0]) * 0.5, bend = Math.sin(a * Math.PI) * 0.55, spot = (t) => { const th = Math.max(0, Math.min(Math.PI, a * Math.PI - bend * (t - 0.35) * way * 0.9)), c = Math.cos(th), k = Math.abs(c) * t, s = Math.sin(th) * t * wide; return [along(c >= 0 ? RT : LT, k), along(c >= 0 ? RB : LB, k), s * 0.56, s * 0.36, c]; }, face = spot(0.6)[4] >= 0;
    return [face ? front : back, face, strip(S, spot, (t) => -0.45 * Math.exp(-t * 11) + (spot(t)[4] < 0 ? 0.16 : -0.14) * Math.sin(a * Math.PI) * (0.4 + t * 0.6), !face)];
  }

  /* ---------- the hand ---------- */
  const back = (x, y, S) => { const a = S.at(0, 0.2), b = S.at(1, 0.75); return [(x - a[0]) / (b[0] - a[0]) * PWD, (0.2 + (y - a[1]) / (b[1] - a[1]) * 0.55) * PHT]; }, side = (p) => (p[0] < 440 ? 0 : p[0] < 890 ? 1 : 2), onGlass = (p) => p[1] > 40 && p[1] < 976, onBook = (p) => p[1] >= 976 && p[1] < 1420;
  const names = K.WORD.map((w, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "ch-way"; b.textContent = w; b.addEventListener("click", () => { choose(i, HOME[i]); still(); }); return b; }), label = (s) => names.forEach((b, i) => b.setAttribute("aria-pressed", String(i === s)));
  const still = () => { if (PL && PL.scene && PL.scene.S.still) { for (let i = 0; i < 3; i++) { lit[i] = want[i]; sun[i] = aim[i].slice(); } fresh = true; PL.scene.frame(); } };
  let PL = null;
  PL = K.place({
    label: "Three stained-glass windows over an open book: touch a window to open that part of your story, drag a page to turn it, tap the book to read",
    init(S) { S.canvas.style.touchAction = "pan-y"; start(S); S.layer.append(...names); label(1); if (S.still) lit[1] = 1; addEventListener("scroll", () => { if (cv) cv.style.opacity = Math.max(0, 1 - (scrollY || 0) / (innerHeight * 0.55)); names.forEach((b) => { b.style.opacity = Math.max(0, 1 - (scrollY || 0) / (innerHeight * 0.3)); b.style.visibility = scrollY > innerHeight * 0.3 ? "hidden" : ""; }); }, { passive: true }); },
    grab(x, y, S) { const p = back(x, y, S); mode = onGlass(p) ? "glass" : onBook(p) ? "book" : null; if (mode === "glass") { gx = x; sure = false; lamp(side(p), p); } x0 = 0; return mode || false; },          /* "held", but not true: a swipe up or down still scrolls the page (kit/stage.js) */
    drag(x, y, dx, dy, S, held) {
      if (!held) return; const p = back(x, y, S); if (mode === "glass") { if (Math.abs(x - gx) > 9) sure = true; if (sure) choose(side(p), [p[0], Math.min(p[1], 900)]); return; } if (!mode) return; touched = true; x0 += dx; if (goal !== null && Math.abs(x0) > 6) done(); const w = (S.at(RT[7][0] / PWD, 0.5)[0] - S.at(LT[7][0] / PWD, 0.5)[0]) * 0.8;
      if (!dir && Math.abs(x0) > 6) { dir = x0 < 0 ? 1 : -1; pend = where(sec); nx = get(sec, pend + dir); } if (dir) { ang = Math.max(0, Math.min(1, dir > 0 ? -x0 / w : x0 / w)); v = dx * -dir; }
    },
    release() { if (mode === "book" && dir && goal === null) { goal = ang > 0.4 || (v > 2.5 && ang > 0.06) ? 1 : 0; if (goal === 1) { idx[sec] = pend + dir; K.show(sec, nx); } } if (mode === "glass") setTimeout(() => { if (!sure) lamp(sec); }, 0); mode = null; x0 = 0; },
    tap(x, y, S) { const p = back(x, y, S); if (onGlass(p)) { sure = true; choose(side(p), p); } if (onBook(p) && !dir) K.openCurrent(S.canvas); else still(); },
    draw(g, S) {
      if (!cur) { cur = K.current().e; idx[1] = K.pages(1).indexOf(cur); } const dt = Math.min(0.05, S.dt || 0.016); if (S.still && goal !== null) done();
      if (goal !== null) { const d = goal - ang; ang += Math.sign(d) * Math.min(Math.abs(d), dt * (1.1 + 2.6 * Math.sin(Math.max(0.12, Math.min(0.88, ang)) * Math.PI))); if (ang === goal) done(); }
      let moved = fresh; for (let i = 0; i < 3; i++) { const k = 1 - Math.exp(-dt * (want[i] ? 3.4 : 4.6)), sway = !touched && !S.still && want[i] ? [Math.sin(S.t * 0.24) * 34, Math.cos(S.t * 0.19) * 16] : [0, 0], tx = aim[i][0] + sway[0], ty = aim[i][1] + sway[1]; const l0 = lit[i], a0 = sun[i][0], b0 = sun[i][1]; lit[i] += (want[i] - lit[i]) * k; if (Math.abs(want[i] - lit[i]) < 0.004) lit[i] = want[i]; sun[i][0] += (tx - a0) * Math.min(1, dt * 9); sun[i][1] += (ty - b0) * Math.min(1, dt * 9); if (lit[i] !== l0 || (lit[i] > 0.01 && Math.hypot(sun[i][0] - a0, sun[i][1] - b0) > (touched ? 0.05 : 0.25))) moved = true; }
      const two = dir ? page(nx) : null, one = page(cur), P = [];
      names.forEach((b, i) => { b.classList.toggle("by", i === 1 && dir !== 0 && ang > 0.12 && ang < 0.9); const q = S.at([246, 640, 905][i] / PWD, 959 / PHT), w = b.__w || (b.__w = b.offsetWidth), x = Math.max(6, Math.min(S.w - w - 6, q[0] - w / 2)), s = `translate(${x.toFixed(1)}px,${(q[1] - 22).toFixed(1)}px)`; if (b.__s !== s) { b.__s = s; b.style.transform = s; } });
      if (failed) { plain(g, S, one); return; } if (!tex) return; if (moved) { light(); fresh = false; }
      const f = dir >= 0; P.push(flat(S, dir < 0 ? two : one, false, dir ? 0.3 * (f ? Math.max(0, ang - 0.4) : 1 - ang) : 0), flat(S, dir > 0 ? two : one, true, dir ? 0.3 * (f ? 1 - ang : Math.max(0, ang - 0.4)) : 0));
      if (dir > 0) P.push(leaf(S, one, two, ang, 1)); else if (dir < 0) P.push(leaf(S, two, one, 1 - ang, -1)); else if (!touched && !S.still) { const k = S.t % 7; if (S.t > 3 && k < 1.5) P[1] = flat(S, page(get(sec, where(sec) + 1)), true, 0.25), P.push(leaf(S, one, page(get(sec, where(sec) + 1)), 0.08 * Math.pow(Math.sin(k / 1.5 * Math.PI), 2), 1)); }
      show(S, P);
    }
  });
  /* with no graphics card to ask: the pages alone, by the painting's own light */
  function plain(g, S, pg) { for (const r of [0, 1]) PK.leaf(g, r ? pg.r : pg.l, 24, (t) => { const k = r ? t : 1 - t, a = along(r ? RT : LT, k), b = along(r ? RB : LB, k), p = S.at(a[0] / PWD, a[1] / PHT), q = S.at(b[0] / PWD, b[1] / PHT); return [p[0], p[1], q[0], q[1]]; }, (t) => -0.45 * Math.exp(-(r ? t : 1 - t) * 11)); }
  K.turn = turn; K.window = (s) => { choose(s, HOME[s]); still(); }; K.lit = () => lit.slice();
  addEventListener("pk:store", () => { const l = K.pages(sec), i = cur ? l.findIndex((e) => e.key === cur.key) : -1; if (i >= 0) idx[sec] = i; });
  const c = PL.scene && PL.scene.S.canvas; if (c) { c.tabIndex = 0; addEventListener("keydown", (e) => { if (document.activeElement !== c) return; if (e.key === "ArrowRight") { e.preventDefault(); turn(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); turn(-1); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); K.openCurrent(c); } }); }
})();
