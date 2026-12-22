/* The canvas on the easel (21 Dec 2026): it holds two versions of one view. Draw a finger across and the wet edge between them follows,
   bristle by bristle; touch a dab of paint on the ledge and another pair is brushed on, stroke over stroke. The pictures are turned into
   paint once, when they arrive (short strokes laid along each form, thicker where it is light, over the weave), then lit by the studio's
   windows. The dabs are the ones on the painted palette, cut out of it (easel/make.py). Drawn on the painting by kit/place.js: S.at. */
(function () {
  "use strict";
  const I = window.IRIS, D = window.IRIS_PAIRS; if (!I || !I.place || !D) return;
  const TOP = 351, FOOT = 1192.5, CW = 1080, CH = 844, LEDGE = 1203, ROOT = "../../";
  const VS = "#version 300 es\nin vec2 p; out vec2 q; uniform float flip; void main() { q = p * .5 + .5; if (flip > .5) q.y = 1. - q.y; gl_Position = vec4(p, 0., 1.); }";
  const NOISE = "float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }";
  /* a picture becomes paint: the calmest of eight wedges round each point (a painter's flat touch), streaked along the form; its thickness goes in alpha */
  const PAINT = `#version 300 es
precision highp float; in vec2 q; uniform sampler2D T; uniform vec2 px; out vec4 o; ${NOISE}
void main() {
  vec3 m[8]; vec3 s[8]; float w[8]; for (int k = 0; k < 8; k++) { m[k] = vec3(0.); s[k] = vec3(0.); w[k] = 0.; }
  for (int j = -4; j <= 4; j++) for (int i = -4; i <= 4; i++) { vec2 d = vec2(i, j); float r = length(d); if (r > 4.4) continue; vec3 c = texture(T, q + d * px * 1.15).rgb; float g = exp(-r * r / 14.); if (r < .5) { for (int k = 0; k < 8; k++) { m[k] += c * g; s[k] += c * c * g; w[k] += g; } continue; } int k = int(floor((atan(d.y, d.x) / 6.28318 + 1.0625) * 8.)) % 8; m[k] += c * g; s[k] += c * c * g; w[k] += g; }
  vec3 a = vec3(0.); float z = 0.; for (int k = 0; k < 8; k++) { vec3 u = m[k] / w[k], v = abs(s[k] / w[k] - u * u); float e = 1. / (1. + pow(900. * (v.r + v.g + v.b), 3.)); a += u * e; z += e; } a /= z;
  vec3 L = vec3(.3, .59, .11); float gx = 0., gy = 0.; for (int k = -2; k <= 2; k++) { float f = float(k) * 1.8; gx += dot(texture(T, q + vec2(5., f) * px).rgb - texture(T, q + vec2(-5., f) * px).rgb, L); gy += dot(texture(T, q + vec2(f, 5.) * px).rgb - texture(T, q + vec2(f, -5.) * px).rgb, L); }
  vec2 g = vec2(gx, gy); float gl = length(g); vec2 dir = gl > .02 ? vec2(-g.y, g.x) / gl : normalize(vec2(1., .18 * sin(q.y * 40.))); dir = normalize(mix(vec2(1., .1), dir, smoothstep(.02, .16, gl)) + 1e-4);
  vec2 P = q / px; float st = vn(vec2(dot(P, dir) / 15., dot(P, vec2(-dir.y, dir.x)) / 1.7)) * .62 + vn(vec2(dot(P, dir) / 34. + 9., dot(P, vec2(-dir.y, dir.x)) / 4.2)) * .38; float lum = dot(a, L);
  a *= .93 + .15 * st; o = vec4(a, clamp(.16 + st * .5 + lum * .34, 0., 1.));
}`;
  const SHOW = `#version 300 es
precision highp float; in vec2 q; uniform sampler2D A, B, C, E; uniform vec2 px; uniform float wipe, lag, old, sweep, light, hush; uniform vec3 wet; uniform float have; uniform vec2 rows; out vec4 o; ${NOISE}
/* the wet edge: each bristle leads or trails a little */
float edge(float w, vec2 P, float lg) { float b = vn(vec2(P.y / 2.3, floor(w * 3.))) - .5, c = vn(vec2(P.y / 15., 4.)) - .5; return w + (b * .011 + c * .016) + lg * (.35 + b * 1.5) * .05; }
vec4 two(sampler2D a, sampler2D b, float w, vec2 P, float lg, out float ridge) { float e = edge(w, P, lg), d = (q.x - e) / px.x; float k = smoothstep(-.8, .8, d); ridge = exp(-d * d / 26.) * (.5 + .5 * vn(vec2(P.x / 9., P.y / 1.8))) * smoothstep(0., .01, w) * smoothstep(1., .99, w); return mix(texture(a, q), texture(b, q), k); }
void main() {
  vec2 P = q / px; float r1 = 0., r2 = 0.; vec4 c = two(A, B, wipe, P, lag, r1); float ridge = r1; float wetK = 0.;
  if (sweep < 1.) {                                            /* a new pair goes on in broad strokes, top to bottom, there and back */
    vec4 p = have > .5 ? two(C, E, old, P, 0., r2) : vec4(0.); float n = 6., s = sweep * (n + .7), best = 0., rr = 0.;
    for (float i = rows.x; i <= rows.y; i++) { float mid = (i + .5) / n, half_ = .62 / n, dy = (q.y - mid + (vn(vec2(q.x * 5., i * 7.)) - .5) * .03) / half_; if (abs(dy) > 1.) continue; float t = clamp(s - i * .92, 0., 1.6) / 1.05, x = mod(i, 2.) < 1. ? q.x : 1. - q.x, br = vn(vec2(P.y / 2.1, i * 3.)) , head = t * 1.25 - .06 - .10 * dy * dy - br * .07, d = head - x; float dry = smoothstep(.0, .12, d + (br - .45) * .16); float k = smoothstep(0., .006, d) * dry * smoothstep(1., .93, abs(dy) + br * .06); best = max(best, k); rr = max(rr, exp(-abs(d) * 34.) * step(0., d) + smoothstep(.10, .0, 1. - abs(dy)) * k * .5 * (1. - smoothstep(0., .26, d))); }
    float al = have > .5 ? 1. : best; c = mix(p, c, best); ridge = mix(r2, r1, best) + rr * .9 * step(.001, best); wetK = rr * best; if (al < .003) { o = vec4(0.); return; } c.rgb = mix(c.rgb, wet, clamp(rr * .75, 0., .8) * best); o.a = al;
  } else o.a = 1.;
  /* its surface */
  vec2 h = vec2(px.x * 1.4, 0.), v = vec2(0., px.y * 1.4); float w0 = step(edge(wipe, P, lag), q.x);
  float hx = mix(texture(A, q + h).a - texture(A, q - h).a, texture(B, q + h).a - texture(B, q - h).a, w0), hy = mix(texture(A, q + v).a - texture(A, q - v).a, texture(B, q + v).a - texture(B, q - v).a, w0);
  float rg = ridge * .55; vec3 weave = vec3(sin(P.x * 1.45) * cos(P.y * .72), sin(P.y * 1.45) * cos(P.x * .72), 0.) * .05 * (1. - c.a * .6);
  vec3 n = normalize(vec3(-hx * 1.15 - dFdx(ridge) * 1.6 + weave.x, -hy * 1.15 + dFdy(ridge) * 1.6 + weave.y, 1.)); vec3 L = normalize(vec3(-.42 + light, -.62, .66)); float d = dot(n, L) / L.z; vec3 H = normalize(L + vec3(0., 0., 1.)); float s = pow(max(dot(n, H), 0.), 28.) - pow(H.z, 28.);
  vec3 col = c.rgb * mix(1., clamp(d, .55, 1.5), .62) + max(s, 0.) * vec3(1., .97, .9) * (.16 + ridge * .3); col *= 1. - ridge * .10;
  /* the room it stands in: warm, a little dim at the foot, and the clamp's shadow at the top as painted */
  float g = dot(col, vec3(.3, .59, .11)); col = mix(vec3(g), col, .93) * vec3(1.02, .985, .93); col *= .97 + .07 * (1. - q.y) - .05 * smoothstep(.35, .62, abs(q.x - .45)); col *= 1. - .35 * smoothstep(6., 0., P.y) - .30 * smoothstep(5., 0., 844. * (1. - q.y));
  float sh = smoothstep(431. + (P.y > 20. ? (P.y - 20.) * 1.6 : 0.) - 3., 437. + (P.y > 20. ? (P.y - 20.) * 1.6 : 0.), P.x) * smoothstep(732., 727., P.x) * smoothstep(31., 27., P.y); col *= 1. - sh * vec3(.62, .55, .44);
  o.rgb = col * o.a;
}`;
  let gl = null, cv = null, paintP = null, showP = null, failed = false, frames = 0; const tex = new Map(), low = document.createElement("canvas");
  function prog(fs) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; }
  const tx = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  function start() {
    if (gl || failed) return !failed; cv = document.createElement("canvas"); cv.width = CW; cv.height = CH;
    try { gl = cv.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) throw 0; paintP = prog(PAINT); showP = prog(SHOW); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); failed = true; }); } catch (e) { if (e) console.error("[easel]", e); failed = true; gl = null; }
    return !failed;
  }
  const crop = (p) => { const w = p.size[0], h = p.size[1], k = Math.min(w / CW, h / CH), cw = CW * k, ch = CH * k, x = Math.max(0, Math.min(w - cw, (p.at == null ? 0.5 : p.at) * w - cw / 2)), y = Math.max(0, Math.min(h - ch, (h > w ? 0.42 : 0.5) * h - ch / 2)); return [x / w, y / h, cw / w, ch / h]; };
  /* one side of a pair as paint (or, with no graphics card, as it is) */
  function side(p, k) {
    const s = p[k], key = p.id + k; let t = tex.get(key); if (t) return t;
    t = I.picture(s).then((im) => {
      const c = document.createElement("canvas"); c.width = CW; c.height = CH; const [x, y, w, h] = crop(p), W = im.width || im.naturalWidth, H = im.height || im.naturalHeight, g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, x * W, y * H, w * W, h * H, 0, 0, CW, CH); if (failed) return c;
      const src = tx(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); const out = tx(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, CW, CH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0);
      gl.viewport(0, 0, CW, CH); gl.disable(gl.BLEND); gl.useProgram(paintP.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(paintP.u.T, 0); gl.uniform1f(paintP.u.flip, 0); gl.uniform2f(paintP.u.px, 1 / CW, 1 / CH); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(src);
      return out;
    }); t.catch(() => tex.delete(key)); tex.set(key, t); if (tex.size > 8) { const o = [...tex.keys()].find((q) => (!up || !q.startsWith(up.p.id)) && (!was || !q.startsWith(was.p.id)) && q !== key && !q.startsWith(p.id)); if (o) { const d = tex.get(o); tex.delete(o); d.then((x) => { if (gl && !(x instanceof HTMLCanvasElement)) gl.deleteTexture(x); }).catch(() => {}); } }
    return t;
  }

  /* ---------- what is on the easel ---------- */
  const HUES = { leaves: [0.91, 0.62, 0.12], firstsnow: [0.93, 0.92, 0.89], noon: [0.09, 0.16, 0.4], bookends: [0.45, 0.06, 0.12], fog: [0.95, 0.85, 0.62], wet: [0.3, 0.55, 0.85], storm: [0.78, 0.16, 0.1], turn: [0.22, 0.07, 0.16] };
  let up = null, was = null, w = 0.5, wv = 0.5, vel = 0, oldW = 0.5, sweep = 1, hand = false, touched = false, want = null, dirty = true, press = -1, pt = 0, lastL = -9, wet = [0.9, 0.8, 0.6], dabs = null, lastX = 0;
  function put(id, by) {
    const p = D.pair(id); if (!p || !p.at && p.at !== 0) return; if (up && up.p.id === id && !want) return; want = id; start();
    Promise.all([side(p, "a"), side(p, "b")]).then(([a, b]) => { if (want !== id) return; want = null; was = up; oldW = wv; up = { p, a, b }; sweep = was || by ? 0 : 1; all = true; if (sweep) { rise = 0; oldW = wv = w = 0.5; room(); if (!failed) compose(); }          /* the first one is simply there, coming up out of the painting; it is brushed on when he asks for another */
      wet = HUES[id] || wet; w = 0.5; if (!touched && !by) wv = 0.5; dirty = true; const S = PL.scene && PL.scene.S; if (S && S.still) { sweep = 1; wv = 0.5; all = true; PL.scene.frame(); } }).catch(() => { if (want === id) { want = null; if (by) PK.toast(navigator.onLine ? "That pair didn't arrive. Try again." : "You're offline, and that pair hasn't been up here yet."); } });
  }
  /* The composed picture is kept in "low" at a fixed working size; only what changed is painted again: the strip the wet edge crossed, or the
     strokes going on. The rest of the time the kept picture is only laid on the easel as it breathes. */
  const lg = low.getContext("2d"); let rise = 1, ww = 0, hh = 0, shownW = -1, shownV = 0, all = true, sweptTo = 1;
  function room() { const w = Math.min(1080, Math.round(Math.max(innerWidth, innerHeight * 1080 / 1935) * Math.min(1.5, window.devicePixelRatio || 1))), h = Math.round(w * CH / CW); if (w === ww) return; ww = w; hh = h; low.width = w; low.height = h; if (cv) { cv.width = w; cv.height = h; } all = true; }
  addEventListener("resize", room, { passive: true });
  function render(x, y, w, h, i0 = 0, i1 = 5, keep) {
    const s = showP; x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y)); w = Math.min(ww - x, Math.ceil(w)); h = Math.min(hh - y, Math.ceil(h)); if (w <= 0 || h <= 0) return; gl.viewport(0, 0, ww, hh); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, hh - y - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(s.p); const bind = (i, n, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(s.u[n], i); }; bind(0, "A", up.a); bind(1, "B", up.b); bind(2, "C", was ? was.a : up.a); bind(3, "E", was ? was.b : up.b);
    gl.uniform1f(s.u.flip, 1); gl.uniform2f(s.u.px, 1 / CW, 1 / CH); gl.uniform1f(s.u.wipe, wv); gl.uniform1f(s.u.lag, Math.max(-1, Math.min(1, -vel * 0.35))); gl.uniform1f(s.u.old, oldW); gl.uniform1f(s.u.sweep, sweep); gl.uniform1f(s.u.have, was ? 1 : 0); gl.uniform3fv(s.u.wet, wet); gl.uniform1f(s.u.light, 0); gl.uniform2f(s.u.rows, i0, i1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
    if (keep) { keep.push([x, y, w, h]); return; } lg.clearRect(x, y, w, h); lg.drawImage(cv, x, y, w, h, x, y, w, h);
  }
  function compose() {
    if (all) { render(0, 0, ww, hh); all = false; sweptTo = sweep; shownW = wv; shownV = vel; return; }
    if (sweptTo < 1) {                                          /* only round the heads of the strokes that moved */
      const s0 = sweptTo * 6.7, s1 = sweep * 6.7, done = [], X = (t) => Math.max(0, Math.min(1.6, t)) / 1.05 * 1.25; if (sweep >= 1) render(0, 0, ww, hh);
      else { for (let i = 0; i < 6; i++) { const a = X(s0 - i * 0.92), b = X(s1 - i * 0.92); if (b <= 0 || a === b) continue; let x0 = a - 0.52, x1 = b + 0.03; if (i % 2) [x0, x1] = [1 - x1, 1 - x0]; render(x0 * ww, (i - 0.2) / 6 * hh, (x1 - x0) * ww, hh * 1.4 / 6, Math.max(0, i - 1), Math.min(5, i + 1), done); } for (const [x, y, w, h] of done) { lg.clearRect(x, y, w, h); lg.drawImage(cv, x, y, w, h, x, y, w, h); } }
      sweptTo = sweep; shownW = wv; shownV = vel; return;
    }
    if (Math.abs(wv - shownW) * ww < 0.3 && Math.abs(vel - shownV) < 0.02) return; const m = 0.017 * ww + 10 + Math.max(Math.abs(vel), Math.abs(shownV)) * 0.02 * ww, x0 = Math.min(wv, shownW) * ww - m, x1 = Math.max(wv, shownW) * ww + m; render(x0, 0, x1 - x0, hh); shownW = wv; shownV = vel;
  }
  const flatly = () => { if (!all && wv === shownW) return; lg.drawImage(up.a, 0, 0, ww, hh); lg.save(); lg.beginPath(); lg.rect(wv * ww, 0, ww, hh); lg.clip(); lg.drawImage(up.b, 0, 0, ww, hh); lg.restore(); shownW = wv; all = false; };

  /* ---------- the dabs ---------- */
  const DX = (i) => 540 + (i - 3.5) * 109, spot = (i, S) => { const p = S.at(DX(i) / 1080, LEDGE / 1935); return [p[0], p[1], p[2] / 1080]; };
  const LW = 1080, LH = 150, LK = 0.75, led = document.createElement("canvas"); led.width = LW * LK; led.height = LH * LK; let ledSig = "";
  function ledge(g, S) {
    if (!dabs) return; const id = want || (up && up.p.id), q = press >= 0 ? Math.max(0, 1 - (S.t - pt) / 0.5) : 0, sig = id + "|" + (q > 0 ? q.toFixed(3) : "");
    if (sig !== ledSig) { ledSig = sig; const c = led.getContext("2d"); c.setTransform(LK, 0, 0, LK, 0, 0); c.clearRect(0, 0, LW, LH);
      D.DABS.forEach((d, i) => { const on = d === id, w = press === i ? q : 0, sq = w ? Math.sin(w * 9) * w * 0.22 : 0; c.save(); c.translate(DX(i), 104);
        const sh = c.createRadialGradient(-6, 1.5, 0, -6, 1.5, 61); sh.addColorStop(0, "rgba(22,10,3,.72)"); sh.addColorStop(0.55, "rgba(22,10,3,.36)"); sh.addColorStop(1, "rgba(22,10,3,0)"); c.save(); c.scale(1, 0.2); c.fillStyle = sh; c.fillRect(-132, -132, 264, 264); c.restore();
        if (on) { c.save(); c.scale(1, 0.24); const l = c.createRadialGradient(0, 0, 0, 0, 0, 82); l.addColorStop(0, "rgba(255,226,160,.85)"); l.addColorStop(1, "rgba(255,210,130,0)"); c.fillStyle = l; c.globalCompositeOperation = "screen"; c.fillRect(-132, -132, 264, 264); c.restore(); }
        c.scale(1 + sq, 1 - sq * 1.3); if (on) c.scale(1.12, 1.12); c.drawImage(dabs, i * 132, 0, 132, 84, -66, -74, 132, 84); c.restore(); }); }
    const a = S.at(0, (LEDGE - 104) / 1935), b = S.at(1, (LEDGE - 104) / 1935), c = S.at(0, (LEDGE + 46) / 1935); g.save(); g.transform((b[0] - a[0]) / led.width, (b[1] - a[1]) / led.width, (c[0] - a[0]) / led.height, (c[1] - a[1]) / led.height, a[0], a[1]); g.drawImage(led, 0, 0); g.restore();
  }
  const near = (x, y, S) => { let b = -1, bd = 1e9; const [, ly, k] = spot(0, S); if (y < ly - Math.max(44, 74 * k) || y > ly + Math.max(20, 56 * k)) return -1; D.DABS.forEach((_, i) => { const d = Math.abs(spot(i, S)[0] - x); if (d < bd) { bd = d; b = i; } }); return bd < 62 * k + 4 ? b : -1; };
  const over = (x, y, S) => { const a = S.at(0, TOP / 1935), b = S.at(1, FOOT / 1935); return y > a[1] && y < b[1]; }, along = (x, S) => { const a = S.at(0, 0.4), b = S.at(1, 0.4); return (x - a[0]) / (b[0] - a[0]); };

  let atDab = false, since = 0;
  const PL = I.place({
    label: "The canvas on the easel: draw a finger across to wipe between two versions of a view; touch a dab of paint to change the pair",
    init(S) { const im = new Image(); im.onload = () => { dabs = im; if (S.still && PL.scene) PL.scene.frame(); }; im.src = "easel/dabs.webp"; const go = () => put(I.today()); if (S.still) setTimeout(go, 60); else (window.requestIdleCallback || ((f) => setTimeout(f, 700)))(go, { timeout: 1800 }); },
    grab(x, y, S) { const i = near(x, y, S); atDab = i >= 0; if (atDab) return true; if (!over(x, y, S)) return false; hand = true; touched = true; lastX = x; return true; },
    drag(x, y, dx, dy, S, held) { if (!held || atDab) return; w = Math.max(-0.02, Math.min(1.02, along(x, S))); dirty = true; },
    release() { hand = false; if (up && !atDab) I.wiped(up.p.id, w); },
    tap(x, y, S) { const i = near(x, y, S); if (i >= 0) { press = i; pt = S.t; I.choose(D.DABS[i]); put(D.DABS[i], true); return; } if (over(x, y, S)) { touched = true; w = Math.max(0.02, Math.min(0.98, along(x, S))); if (S.still) wv = w; } },
    draw(g, S) {
      const dt = Math.min(0.05, S.dt || 0.016), a = S.at(0, TOP / 1935), b = S.at(1, TOP / 1935), c = S.at(0, FOOT / 1935);
      if (up) {
        if (S.still) wv = w; else { if (!touched && sweep >= 1) { if (!since) since = S.t; const q = (S.t - since) % 20; w = q < 5 ? 0.5 + 0.24 * Math.sin(q / 5 * Math.PI * 2) : 0.5; } const v0 = wv; if (Math.abs(w - wv) < 0.0004) { wv = w; vel = 0; } else { wv += (w - wv) * Math.min(1, dt * (hand ? 20 : 7)); vel += ((wv - v0) / dt - vel) * 0.25; } if (sweep < 1) sweep = Math.min(1, sweep + dt / 1.9); }
        room(); if (failed) flatly(); else compose(); if (sweep >= 1 && sweptTo >= 1) was = null;
        g.save(); g.transform((b[0] - a[0]) / ww, (b[1] - a[1]) / ww, (c[0] - a[0]) / hh, (c[1] - a[1]) / hh, a[0], a[1]); if (rise < 1) { rise = S.still ? 1 : Math.min(1, rise + dt / 1.1); g.globalAlpha *= rise * rise * (3 - 2 * rise); } g.drawImage(low, 0, 0); g.restore();
      }
      ledge(g, S);
    }
  });
  I.put = put; I.onEasel = () => (up ? up.p.id : want);
  const el = PL.scene && PL.scene.S.canvas; if (el) { el.tabIndex = 0; addEventListener("keydown", (e) => { if (document.activeElement !== el) return; const k = D.DABS.indexOf((up && up.p.id) || ""); if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); touched = true; w = Math.max(0, Math.min(1, w + (e.key === "ArrowRight" ? 0.06 : -0.06))); if (PL.scene.S.still) PL.scene.frame(); } else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = D.DABS[(k + (e.key === "ArrowDown" ? 1 : D.DABS.length - 1)) % D.DABS.length]; I.choose(n); put(n, true); } else if (e.key === "Enter") I.openShown(); }); }
})();
