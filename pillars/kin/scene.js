/* Kin's room (21-22 Dec 2026): a kitchen on a winter evening. The window is frosted over; a finger melts it, and one of the family's own
   photographs is there in the dusk behind the glass. The water runs, the frost grows back in about twenty seconds, and the next time it is
   someone else. The lamps are pendulums, each from its own ceiling rose, and their light moves with them. The calendar is this month.
   Everything is drawn on the painting itself (kit/place.js: S.at) with the painting's own pixels: scene/plate.py takes the lamps and the
   print out of it, scene/visitors.py sets the photographs. room.js says who is at the window and what a day holds. */
(function () {
  "use strict";
  const R = window.KINROOM; if (!R || !R.place) return;
  const W = 1080, H = 1935, GX = 553, GY = 458, GW = 433, GH = 372, MW = 217, MH = 186;                    /* the glass, both panes and the bar between, in the painting's pixels; the melt map at half that */
  const LAMPS = [[352.5, 150], [540, 157], [727.5, 157]], ARM = 345, BULB = 497, SHEET = [127, 550, 249, 186];    /* where each cord leaves the ceiling; cord and lamp to the bulb; the calendar's paper inside its edges */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), load = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });

  /* ---------- frost: ferns grown from the edges of each pane ----------
     red: how high the ice stands, green: how thick it is, blue: when it comes back (the edges and the stems first) */
  function frost() {
    const k = 1.5, w = Math.round(GW * k), h = Math.round(GH * k), mk = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.scale(k, k); g.lineCap = "round"; return [c, g]; }, r = PK.ink.rand(20261221), rr = (a, b) => a + r() * (b - a);
    const [, hi] = mk(), [, when] = mk(); when.fillStyle = "#fff"; when.fillRect(0, 0, GW, GH); hi.fillStyle = "#000"; hi.fillRect(0, 0, GW, GH); hi.globalCompositeOperation = "lighten"; when.globalCompositeOperation = "darken";
    const seg = (x, y, u, v, wd, a, t) => { const q = Math.round(255 * a), z = Math.round(255 * clamp(t, 0, 1)); hi.strokeStyle = `rgb(${q},${q},${q})`; hi.lineWidth = wd; hi.beginPath(); hi.moveTo(x, y); hi.lineTo(u, v); hi.stroke(); when.strokeStyle = `rgb(${z},${z},${z})`; when.lineWidth = wd + 1.6; when.beginPath(); when.moveTo(x, y); when.lineTo(u, v); when.stroke(); };
    /* every tip grows a step at a time, all of them together, and stops where another fern already is: that is what gives window frost its
       patchwork of plumes. Barbs leave the stem at close to sixty degrees and lean after it; each stem curls a little. */
    const occ = new Int16Array(MW * MH), cell = (x, y) => { const i = Math.round(x / 2), j = Math.round(y / 2); return i < 0 || j < 0 || i >= MW || j >= MH ? -1 : j * MW + i; }; let tips = [], id = 0;
    const sow = (x, y, ang, len, box, t0) => tips.push({ x, y, ang, len, lvl: 0, i: 0, n: Math.max(4, Math.round(len / 3.6)), id: ++id, t0, box, bend: rr(0.006, 0.030) * (r() < 0.5 ? -1 : 1) });
    function grow() {
      for (let round = 0; tips.length && round < 400; round++) {
        const add = []; tips = tips.filter((q) => {
          const f = q.i / q.n, st = q.len / q.n, u = q.x + Math.cos(q.ang) * st, v = q.y + Math.sin(q.ang) * st, c = cell(u, v); if (u < q.box[0] - 3 || u > q.box[2] + 3 || v < -3 || v > GH + 3 || (c >= 0 && occ[c] && occ[c] !== q.id)) return false; const t = q.t0 + (0.55 * q.len / 150) * f;
          if (q.lvl === 0) { const z = Math.round(255 * 0.20 * (1 - f * 0.6)); hi.strokeStyle = `rgb(${z},${z},${z})`; hi.lineWidth = q.len * 0.30 * Math.pow(1 - f, 0.8) + 1; hi.beginPath(); hi.moveTo(q.x, q.y); hi.lineTo(u, v); hi.stroke(); }
          seg(q.x, q.y, u, v, [1.7, 1.15, 0.72][q.lvl] * (1 - f * 0.72), [0.86, 0.80, 0.62][q.lvl] * (1 - f * 0.3), t); if (c >= 0 && q.lvl < 2) occ[c] = q.id;
          if (q.lvl < 2 && q.i > 0) for (const s of [-1, 1]) { const L = q.len * (q.lvl ? 0.36 : 0.44) * Math.pow(1 - f, 0.72) * (0.35 + 0.65 * Math.min(1, q.i / 4)) * rr(0.55, 1.15); if (L > 2.4) add.push({ x: u, y: v, ang: q.ang + s * (q.lvl ? 0.98 : 1.02 + rr(-0.10, 0.10)), len: L, lvl: q.lvl + 1, i: 0, n: Math.max(2, Math.round(L / 3)), id: q.id, t0: t + 0.03, box: q.box, bend: -s * 0.045 }); }
          q.x = u; q.y = v; q.ang += q.bend + rr(-0.045, 0.045); q.i++; return q.i < q.n;
        }); tips = tips.concat(add);
      }
    }
    for (const box of [[0, 0, 213, GH], [264, 0, GW, GH]]) {
      const bw = box[2] - box[0], k2 = Math.min(1, bw / 200), put = (x, y, a, l) => sow(x, y, a, l, box, rr(0, 0.10));
      for (let x = box[0] + 4; x < box[2]; x += rr(9, 34)) { put(x, GH + 1, -Math.PI / 2 + rr(-0.7, 0.7), rr(46, 190)); if (r() < 0.75) put(x + rr(-6, 6), -1, Math.PI / 2 + rr(-0.75, 0.75), rr(30, 120)); }
      for (let y = 8; y < GH; y += rr(13, 44)) { put(box[0] - 1, y, rr(-0.9, 0.7), rr(30, 130) * k2); put(box[2] + 1, y, Math.PI + rr(-0.7, 0.9), rr(30, 130) * k2); }
    }
    grow();
    for (const box of [[0, 0, 213, GH], [264, 0, GW, GH]]) for (let i = 0; i < 90; i++) { const x = rr(box[0], box[2]), y = rr(0, GH); if (!occ[cell(x, y)]) sow(x, y, rr(0, 6.28), rr(16, 52), box, rr(0.32, 0.5)); }      // then smaller sprigs in the open glass
    grow();
    for (let i = 0; i < 2600; i++) { const x = rr(0, GW), y = rr(0, GH), a = rr(0, 6.28), l = rr(0.5, 1.8); seg(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, rr(0.4, 0.8), rr(0.10, 0.26), 0.5 + r() * 0.45); }
    const A = hi.getImageData(0, 0, w, h), B = when.getImageData(0, 0, w, h).data, a = A.data;
    for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p += 4) {
      const x = i / k, y = j / k, l = x < 238, e = Math.min(l ? x : x - 264, l ? 213 - x : GW - x, y * 1.15, (GH - y) * 0.8), edge = Math.exp(-Math.max(0, e) / 34), v = a[p] / 255; a[p + 1] = 255 * clamp(0.5 + edge * 0.5 + v * 0.62, 0, 1); a[p + 2] = Math.min(B[p], 255 * clamp(0.5 + 0.42 * (1 - edge), 0, 1)); a[p + 3] = 255;
    }
    return A;
  }

  /* ---------- what the finger has melted ---------- */
  const melt = new Float32Array(MW * MH), bytes = new Uint8Array(MW * MH), HOLD = 1.22, BACK = 1 / 19;        // a clear patch holds a few seconds, then freezes over in about twenty
  let clear = 0, wet = false;
  function warm(x, y, r, a) {                                                    // x, y in the glass, 0..433, 0..372
    const X = x / 2, Y = y / 2, q = r / 2, x0 = Math.max(0, Math.floor(X - q)), x1 = Math.min(MW - 1, Math.ceil(X + q)), y0 = Math.max(0, Math.floor(Y - q)), y1 = Math.min(MH - 1, Math.ceil(Y + q)); if (x1 < x0 || y1 < y0) return;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = Math.hypot(i - X, j - Y) / q; if (d >= 1) continue; const v = (a || HOLD) * (d < 0.62 ? 1 : 1 - (d - 0.62) / 0.38), p = j * MW + i; if (melt[p] < v) melt[p] = v; } wet = true;
  }
  const melted = (x, y) => { const i = Math.round(x / 2), j = Math.round(y / 2); return i < 0 || j < 0 || i >= MW || j >= MH ? 0 : melt[j * MW + i]; };
  function freeze(dt) {
    if (!wet) return false; let any = 0, c = 0, n = 0; const F = who ? who.faces : null; for (let p = 0; p < melt.length; p++) if (melt[p] > 0) { melt[p] = Math.max(0, melt[p] - dt * BACK); if (melt[p] > 0.02) any++; } wet = any > 0;
    if (F) for (const [x, y, w, h] of F) for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { n++; if (melted(x + (i + 0.5) * w / 7, y + (j + 0.5) * h / 7) > 0.45) c++; } clear = n ? c / n : 0; return true;
  }
  /* the water: drops gather at the lower edge of what was wiped, hang, and run */
  let drops = [];
  function drip(x, y, r) { if (drops.length < 14) drops.push({ x, y, r, v: 0, wait: 0.25 + Math.random() * 1.6, seed: Math.random() * 9 }); }
  function run(dt) {
    for (const d of drops) { if ((d.wait -= dt) > 0) continue; d.v += (30 + d.r * 9 - d.v * 1.5) * dt * (0.5 + 0.8 * Math.max(0, Math.sin(d.y * 0.13 + d.seed))); d.y += d.v * dt; d.x += Math.sin(d.y * 0.09 + d.seed) * d.v * dt * 0.12; d.r -= d.v * dt * 0.012; warm(d.x, d.y, d.r * 1.5 + 1.6, 0.86); }
    drops = drops.filter((d) => d.r > 1.1 && d.y < GH + 6 && !(d.x > 211 && d.x < 266));
  }

  /* ---------- the lamps ---------- */
  const lamp = LAMPS.map(() => ({ a: 0, v: 0 })), OM = Math.PI * 2 / 2.5; let held = -1, aim = 0, lastAim = 0, moving = false;
  const bulb = (i) => [LAMPS[i][0] + Math.sin(lamp[i].a) * ARM, LAMPS[i][1] + Math.cos(lamp[i].a) * (BULB - LAMPS[i][1])];
  function swing(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.008)), q = dt / n;
    for (let s = 0; s < n; s++) {
      lamp.forEach((l, i) => { if (i === held) { l.v = (aim - l.a) * 16; l.a += l.v * q; } else { l.v += (-OM * OM * Math.sin(l.a) - 0.60 * l.v) * q; l.a += l.v * q; } });
      for (let i = 0; i < 2; i++) { const a = lamp[i], b = lamp[i + 1], gap = LAMPS[i + 1][0] - LAMPS[i][0] + (Math.sin(b.a) - Math.sin(a.a)) * ARM - 76; if (gap < 0 && a.v > b.v) { const x = a.v; if (held === i) b.v = Math.max(b.v, x) * 0.9; else if (held === i + 1) a.v = b.v * 0.9; else { a.v = b.v * 0.86; b.v = x * 0.86; } } }      // glass meets glass: they trade speeds
    }
    moving = held >= 0; for (const l of lamp) { if (Math.abs(l.a) < 0.0012 && Math.abs(l.v) < 0.004 && held < 0) l.a = l.v = 0; else moving = true; }
  }

  /* ---------- the picture, on the graphics card ---------- */
  const HEAD = "#version 300 es\nprecision highp float;\n", VS = HEAD + "in vec2 a; in vec2 b; uniform vec2 S; out vec2 P; void main() { P = b; gl_Position = vec4(a.x / S.x * 2. - 1., 1. - a.y / S.y * 2., 0., 1.); }";
  /* the light in the room: each lamp's share, moved with it. One where nothing has moved, so a room at rest is exactly the painter's */
  const LIGHT = `uniform vec2 L[3]; const vec2 L0[3] = vec2[3](vec2(352.5, 497.), vec2(540., 497.), vec2(727.5, 497.));
float fall(vec2 d) { d.y *= d.y > 0. ? .62 : 1.15; float r = dot(d, d); return exp(-r / 9000.) * .30 + exp(-r / 46000.) * .40; }
float lit(vec2 p) { float g = 1.; for (int i = 0; i < 3; i++) g += fall(p - L[i]) - fall(p - L0[i]); return max(.35, g); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }`;
  const ROOM = HEAD + LIGHT + `in vec2 P; uniform sampler2D T, PL; uniform float away; out vec4 o;
void main() {
  vec3 B = texture(T, P / vec2(1080., 1935.)).rgb; float g = lit(P), k = 0.;
  if (P.x > 101. && P.x < 799. && P.y > 101. && P.y < 769.) { for (int i = 0; i < 3; i++) { vec2 d = P - L0[i]; k = max(k, 1. - smoothstep(.72, 1., length(d / vec2(58., 72.)))); k = max(k, (1. - smoothstep(4., 7., abs(d.x))) * smoothstep(158., 166., P.y) * step(P.y, 470.)); } }
  k *= away; vec3 c = B * max(0., g - 1.) * 1.05; float cover = 1. - min(1., g);
  vec3 bare = texture(PL, (P - vec2(100.)) / vec2(700., 670.)).rgb * mix(1., g, .5); o = vec4(mix(c, bare, k), mix(cover, 1., k));
}`;
  const GLASS = HEAD + LIGHT + `in vec2 P; uniform sampler2D T, O, V, F, M; uniform float t, seen; uniform vec2 lean; uniform vec3 D[14]; out vec4 o;
float box(vec2 w, float a, float b) { return min(min(w.x - a, b - w.x), min(w.y - .4, 372.2 - w.y)); }
float flakes(vec2 p, float s, float v, float z) { p /= s; p.y -= t * v; p.x += sin(t * .35 + p.y * .7 + z) * .22; vec2 i = floor(p), f = fract(p) - .5; float r = h2(i + z), on = step(.62, r); vec2 c = (vec2(h2(i + z + 3.1), h2(i + z + 7.7)) - .5) * .66; return on * smoothstep(.062 * (.5 + r), .012, length(f - c)); }
vec3 outside(vec2 u, float lod) {
  vec3 c = textureLod(O, u, lod).rgb; vec4 v = textureLod(V, u, lod); vec2 w = u * vec2(433., 372.); float in_ = 0.; for (int i = 1; i < 3; i++) { vec2 d = (w + vec2(553., 458.) - L[i]) / vec2(190., 230.); in_ += exp(-dot(d, d)); }
  /* the photograph by that light: its darks go to the dusk, its lights to old paper, warmer where the lamps reach through the glass */
  float l = v.r; vec3 paper = mix(vec3(.085, .070, .100), vec3(.97, .83, .69), l) * mix(vec3(.80, .84, .98), vec3(1.10, .98, .90), clamp(in_ * .75, 0., 1.)) * (.84 + .26 * in_); c = mix(c, paper, v.a * seen);
  float bank = smoothstep(338. + 9. * vn(vec2(w.x * .03, 2.)) , 371., w.y + vn(w * .09) * 7.); c = mix(c, vec3(.66, .72, .85) * (.8 + .35 * in_), bank * .82); return c;
}
void main() {
  vec2 w = P - vec2(553., 458.), u = w / vec2(433., 372.); float e = max(box(w, .4, 212.6), box(w, 264., 433.4)); if (e < -1.) { o = vec4(0.); return; }
  vec2 px = 1. / vec2(textureSize(F, 0)); vec4 f = texture(F, u); float m = texture(M, u).r * 1.25, cold = 1. - clamp(m, 0., 1.), ice = smoothstep(f.b * .82, f.b * .82 + .18, cold) * f.g, fog = smoothstep(.0, .55, cold);
  float hx = texture(F, u + vec2(px.x, 0.)).r - texture(F, u - vec2(px.x, 0.)).r, hy = texture(F, u + vec2(0., px.y)).r - texture(F, u - vec2(0., px.y)).r; vec2 n = vec2(hx, hy) * ice;
  /* where the ice has just gone the glass is wet, and the wet edge bends what is behind it */
  vec2 mp = 1. / vec2(217., 186.); vec2 rim = vec2(texture(M, u + vec2(mp.x, 0.)).r - texture(M, u - vec2(mp.x, 0.)).r, texture(M, u + vec2(0., mp.y)).r - texture(M, u - vec2(0., mp.y)).r) * 1.25; float wetEdge = smoothstep(.05, .35, length(rim)) * (1. - ice);
  vec2 bend = -n * .02 - rim * .012 + lean * .010; float bead = 0., shine = 0., dark = 0.;
  for (int i = 0; i < 14; i++) { if (D[i].z <= 0.) continue; vec2 d = (w - D[i].xy) / D[i].z; d.y *= d.y < 0. ? .72 : 1.05; float r = length(d); if (r < 1.) { float z = sqrt(1. - r * r); bend = -d * .055 * (1.2 - z); bead = smoothstep(1., .86, r); shine = pow(max(0., 1. - length(d - vec2(-.34, -.42)) * 2.1), 2.) * 1.1 + smoothstep(.55, .95, r) * max(0., d.y) * .30; dark = smoothstep(.62, 1., r) * max(0., -d.y + .25) * .42; } }
  float lod = mix(0., 4.6, fog * (1. - bead)), who = textureLod(V, u, 2.).a * seen; vec3 c = outside(u + bend, lod);
  vec2 s = w + lean * 16.; float fl = flakes(s, 17., .42, 1.) * .55 + flakes(s, 27., .36, 5.) * .8 + flakes(s, 44., .30, 9.); c += vec3(.86, .88, 1.) * fl * .55 * (1. - fog * .8) * (1. - bead) * (1. - .8 * who);
  /* frosted glass is lit from both sides: the sky through it, the lamps on it */
  vec3 sky = outside(u, 5.4), near = textureLod(T, P / vec2(1080., 1935.), 5.).rgb, warmth = vec3(0.), sheen = vec3(0.); vec3 N = normalize(vec3(-n * 2.6, 1.));
  for (int i = 0; i < 3; i++) { vec3 d = vec3(L[i] - P, 70.); float q = 1. / (1. + dot(d, d) / 9000.); warmth += vec3(1., .60, .58) * q; sheen += vec3(1., .84, .82) * q * pow(max(0., dot(N, normalize(d + vec3(0., 0., length(d))))), 22.); }
  vec3 milk = mix(sky, near, .42) * 1.08 + vec3(.045, .055, .085); c = mix(c, milk + warmth * .07, fog * .70 * (1. - bead));
  float up = dot(N.xy, normalize(vec2(-.4, -1.))); vec3 white = mix(sky, vec3(.80, .85, .97), .50) * (.80 + .42 * f.r + up * .55) + warmth * (.10 + .26 * f.r) + sheen * .30; c = mix(c, white, clamp(ice * (.24 + .60 * f.r + .46 * exp(-e / 26.)), 0., .94));
  c += wetEdge * (vec3(.20, .19, .24) * max(0., rim.y * 2.) + .03) - dark * .55 * c + shine * vec3(.95, .92, 1.) * .8;
  /* the lamps in the glass, small and far in, as the painter has them */
  for (int i = 0; i < 2; i++) { vec2 q = (P - vec2(i == 0 ? 556. : 643., 675.) - (L[i] - L0[i]) * vec2(-.55, .3)) / vec2(3.6, 9.); c += vec3(1., .52, .46) * exp(-dot(q, q)) * .62 * (.35 + .65 * (1. - fog)); }
  /* the room's warm steam lies in front of the near pane */
  float steam = exp(-max(0., w.x) / 150.) * .30 + .05; c = mix(c, vec3(.70, .47, .50) * lit(P), steam * (.55 + .45 * smoothstep(40., 330., w.y)) * (.65 + .35 * fog)); c *= .80 + .20 * smoothstep(0., 7., e); c *= mix(1., lit(P), .35);
  float a = smoothstep(-.7, .7, e); vec2 pot = (P - vec2(975., 797.)) / vec2(26., 38.); a *= smoothstep(.72, 1.1, length(pot)); o = vec4(c * a, a);
}`;
  const FLAT = HEAD + LIGHT + "in vec2 P; uniform sampler2D T; uniform vec4 q; uniform float room, al; out vec4 o; void main() { vec2 u = (P - q.xy) / q.zw; vec4 c = texture(T, u); vec2 e = min(P - q.xy, q.xy + q.zw - P); float a = smoothstep(0., 3., min(e.x, e.y)) * c.a * al; o = vec4(c.rgb * mix(1., lit(P), room) * a, a); }";
  const LAMPF = HEAD + `in vec2 P; uniform sampler2D T; uniform float n, halo; out vec4 o;      // P: across -50..50, down from the cord's end
void main() {
  if (halo > .5) { vec2 d = (P - vec2(0., 67.)) / vec2(1., 1.12); float r = length(d); vec3 c = vec3(1., .50, .48) * (exp(-r * r / 800.) * .15 + exp(-r * r / 5200.) * .08 * smoothstep(118., 70., r)); o = vec4(c * halo, 0.); return; }
  if (P.y < 2.) { float a = (1. - smoothstep(.8, 1.8, abs(P.x))) * smoothstep(-300., -292., P.y); o = vec4(vec3(.135, .110, .135) * a, a); return; }
  vec4 c = texture(T, vec2((n + clamp((P.x + 50.) / 100., .004, .996)) / 3., clamp(P.y / 118., 0., 1.))); o = vec4(c.rgb * c.a, c.a);
}`;
  let gl = null, cv = null, pr = {}, tx = {}, vb = null, plain = false, art = {}, FR = null, who = null, next = null, seen = 1, dirtyCal = true;
  function prog(f) { const p = gl.createProgram(), u = {}; for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, "a"); gl.bindAttribLocation(p, 1, "b"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[n] = gl.getUniformLocation(p, n); } return { p, u }; }
  function tex(name, src, mip) { const t = tx[name] || (tx[name] = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  function wake(S) {
    cv = document.createElement("canvas"); cv.className = "kin-gl"; cv.setAttribute("aria-hidden", "true");
    try { gl = cv.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" }); if (!gl) throw 0; pr = { room: prog(ROOM), glass: prog(GLASS), flat: prog(FLAT), lamp: prog(LAMPF) }; vb = gl.createBuffer(); tx.M = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx.M); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, MW, MH, 0, gl.RED, gl.UNSIGNED_BYTE, bytes); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); S.canvas.before(cv); }
    catch (e) { if (e) console.warn("[kin] the window is drawn plainly here:", String(e).slice(0, 160)); gl = null; plain = true; }
    cv.addEventListener("webglcontextlost", () => { gl = null; plain = true; cv.remove(); });
    FR = frost(); if (gl) { tex("F", FR); } else { const c = document.createElement("canvas"); c.width = FR.width; c.height = FR.height; const g = c.getContext("2d"), q = g.createImageData(FR.width, FR.height); for (let i = 0; i < q.data.length; i += 4) { const v = FR.data[i] / 255; q.data[i] = 176 + v * 60; q.data[i + 1] = 182 + v * 58; q.data[i + 2] = 206 + v * 46; q.data[i + 3] = 255 * clamp(0.62 + FR.data[i + 1] / 255 * 0.4, 0, 1); } g.putImageData(q, 0, 0); FR = c; }
    Promise.all([load("../../art/worlds/world_kin.webp"), load("scene/plate.webp"), load("scene/lamps.webp"), load("scene/outside.webp")]).then(([T, P, Q, O]) => { art = { T, P, Q, O }; if (gl && T && P && Q && O) { tex("T", T, true); tex("PL", P); tex("Q", Q); tex("O", O, true); } show(R.visitor(0)); });
  }
  /* who is at the window: the next one is fetched while this one is being looked at, and steps up only when the glass has frosted over */
  function show(v) { if (!v) return; load(`scene/v-${v.id}.webp`).then((im) => { if (!im) return; who = v; art.V = im; if (gl) tex("V", im, true); clear = 0; next = null; if (PL.scene.S.still) { peep(); PL.scene.frame(); R.there(who); } }); }
  function peep() { const f = who.faces, b = [Math.min(...f.map((q) => q[0])), Math.min(...f.map((q) => q[1])), Math.max(...f.map((q) => q[0] + q[2])), Math.max(...f.map((q) => q[1] + q[3]))]; for (let y = b[1] - 6; y < b[3] + 70; y += 13) { const k = (y - b[1]) / (b[3] + 70 - b[1]); for (let x = b[0] - 8 + Math.sin(k * 9) * 9; x < b[2] + 8 - k * 16; x += 12) warm(x, y, 27); } }      // with motion off, part of the glass is clear already
  const attrs = () => { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8); }, use = (i, n, t, u) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); };
  function mesh(S, x0, y0, x1, y1, nx, ny) { const V = new Float32Array(nx * ny * 24), G = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, y = y0 + (y1 - y0) * j / ny, p = spot(S, x, y); G.push([p[0], p[1], x, y]); } let k = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; for (const n of [a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1]) { V.set(G[n], k); k += 4; } } gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, k / 4); }

  /* ---------- stepping up to the glass ----------
     once someone is there the whole room comes nearer: the painting's canvas is moved by CSS, and everything here goes through the same sum */
  const cam = { k: 0, v: 0, want: 0 }; let view = [1, 0, 0], worlds = null;
  function frameUp(S) {
    const a = S.at(521 / W, 416 / H), b = S.at(986 / W, 872 / H), w = b[0] - a[0], h = b[1] - a[1], room = (document.querySelector(".shell > .hero") || S.canvas).offsetHeight - 118, c = clamp(Math.min((S.w - 14) / w, room / h), 1, 1.85), q = cam.k * cam.k * (3 - 2 * cam.k), z = 1 + (c - 1) * q;
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, tx = clamp(S.w / 2 - cx * c, S.w * (1 - c) - 7, 0), ty = Math.min(0, 58 + room / 2 - cy * c); view = [z, tx * q, ty * q];
    const css = q < 0.0005 ? "" : `translate(${view[1].toFixed(2)}px,${view[2].toFixed(2)}px) scale(${z.toFixed(4)})`; if (!worlds || !worlds.length || !worlds[0].isConnected) worlds = [...document.querySelectorAll(".pk-world")]; for (const e of worlds) if (e.__v !== css) { e.__v = css; e.style.transformOrigin = "0 0"; e.style.transform = css; }
  }
  const spot = (S, x, y) => { const p = S.at(x / W, y / H); return [p[0] * view[0] + view[1], p[1] * view[0] + view[2]]; };
  const back = (S, x, y) => { const a = spot(S, 560, 460), b = spot(S, 980, 828); return [560 + (x - a[0]) / (b[0] - a[0]) * 420, 460 + (y - a[1]) / (b[1] - a[1]) * 368]; }, glassAt = (S, x, y) => { const p = back(S, x, y); return [p[0] - GX, p[1] - GY]; }, onGlass = (q) => q[0] > -10 && q[0] < GW + 6 && q[1] > -8 && q[1] < GH + 8;
  const wide = (S) => { const a = spot(S, 560, 600), b = spot(S, 980, 600); return (b[0] - a[0]) / 420; };                // px on the screen for one of the painting's
  function lampAt(S, x, y) { const p = back(S, x, y), k = Math.max(38, 24 / wide(S)); for (let i = 0; i < 3; i++) { const b = bulb(i); if (Math.abs(p[0] - b[0]) < k && p[1] > b[1] - 62 && p[1] < b[1] + 44) return i; } return -1; }
  const sheetAt = (S, x, y) => { const p = back(S, x, y); return p[0] > 112 && p[0] < 388 && p[1] > 528 && p[1] < 748; };

  /* ---------- the calendar ---------- */
  function paintSheet() {
    const k = 4, c = document.createElement("canvas"); c.width = SHEET[2] * k; c.height = SHEET[3] * k; const g = c.getContext("2d"); g.scale(k, k); g.drawImage(art.P, SHEET[0] - 100, SHEET[1] - 100, SHEET[2], SHEET[3], 0, 0, SHEET[2], SHEET[3]); const X = [2.5, 247], Y = [27, 180], D = R.month(), rows = D.weeks.length, cw = (X[1] - X[0]) / 7, ch = (Y[1] - Y[0]) / rows, ink = "rgba(38,24,38,";
    g.textBaseline = "alphabetic"; g.textAlign = "center"; g.fillStyle = ink + ".78)"; g.font = '500 12px Georgia, "Noto Serif", serif'; g.fillText(D.name, SHEET[2] / 2, 12.5); g.font = "400 6.4px Outfit, system-ui, sans-serif"; g.fillStyle = ink + ".62)"; ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach((d, i) => g.fillText(d, X[0] + (i + 0.5) * cw, 23.4));
    g.strokeStyle = ink + ".42)"; g.lineWidth = 0.7; g.beginPath(); for (let i = 0; i <= 7; i++) { g.moveTo(X[0] + i * cw, Y[0]); g.lineTo(X[0] + i * cw, Y[1]); } for (let j = 0; j <= rows; j++) { g.moveTo(X[0], Y[0] + j * ch); g.lineTo(X[1], Y[0] + j * ch); } g.stroke(); g.textAlign = "right"; g.font = "500 8.2px Outfit, system-ui, sans-serif";
    D.weeks.forEach((wk, j) => wk.forEach((d, i) => {
      if (!d) return; const x = X[0] + i * cw, y = Y[0] + j * ch; if (d.today) { g.strokeStyle = "rgba(150,40,52,.85)"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x + cw - 7.6, y + 7.4, 7.4, 6.2, -0.2, 0.3, 6.75); g.stroke(); } g.fillStyle = ink + (d.today ? ".95)" : ".66)"); g.fillText(d.n, x + cw - 3, y + 10.2);
      const P = [d.family && [255, 82, 112], d.home && [62, 226, 205]].filter(Boolean); P.forEach((q, n) => { const px = x + cw * (P.length > 1 ? 0.30 + n * 0.32 : 0.40), py = y + ch * 0.58; g.save(); g.globalCompositeOperation = "screen"; PK.ink.halo(g, px, py, 13, q, 0.72); PK.ink.halo(g, px, py, 5.4, q, 0.9); g.globalCompositeOperation = "source-over"; PK.ink.dot(g, px + 0.6, py + 0.8, 2.5, q.map((v) => Math.min(255, v + 34)), 1); PK.ink.dot(g, px + 0.4, py + 0.2, 1.1, [255, 244, 246], 0.85); PK.ink.dot(g, px - 1.5, py - 2.7, 1.35, [255, 236, 240], 0.9); g.restore(); });
    })); art.C = c; if (gl) tex("C", c, true); dirtyCal = false;
  }

  /* ---------- drawing ---------- */
  let veil = 1; function lift(S, dt) { if (!veil || !cv) return; const w = document.querySelector("canvas.pk-living"), up = w && w.classList.contains("on") && +getComputedStyle(w).opacity > 0.97; if (S.still) veil = up ? 0 : 1; else if (up) veil = Math.max(0, veil - dt * 1.6); }
  function draw3(S) {
    const D = Math.min(2, S.dpr), w = Math.round(S.w * D), h = Math.round(S.h * D); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); attrs(); const L = new Float32Array([0, 1, 2].flatMap((i) => bulb(i)));
    const on = (n) => { const q = pr[n]; gl.useProgram(q.p); gl.uniform2f(q.u.S, S.w, S.h); if (q.u.L) gl.uniform2fv(q.u.L, L); return q.u; }; let u;
    if (veil > 0.002) { u = on("flat"); use(0, "T", tx.T, u); gl.uniform1f(u.room, 0); gl.uniform1f(u.al, veil); gl.uniform4f(u.q, -4, -4, W + 8, H + 8); mesh(S, 0, 0, W, H, 12, 20); }      // the painting itself, until the living one has come up behind
    if (moving) { u = on("room"); use(0, "T", tx.T, u); use(1, "PL", tx.PL, u); gl.uniform1f(u.away, 1); mesh(S, 60, 90, 1020, 1330, 10, 14); }
    if (tx.C) { u = on("flat"); use(0, "T", tx.C, u); gl.uniform1f(u.room, 1); gl.uniform1f(u.al, 1); gl.uniform4f(u.q, ...SHEET); mesh(S, SHEET[0], SHEET[1], SHEET[0] + SHEET[2], SHEET[1] + SHEET[3], 4, 4); }
    if (tx.V) {
      u = on("glass"); use(0, "T", tx.T, u); use(1, "O", tx.O, u); use(2, "V", tx.V, u); use(3, "F", tx.F, u); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tx.M); if (wet || S.tick < 4 || meltWas) { for (let i = 0; i < melt.length; i++) bytes[i] = Math.min(255, melt[i] * 204); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MW, MH, gl.RED, gl.UNSIGNED_BYTE, bytes); meltWas = wet; } gl.uniform1i(u.M, 4);
      const ws = window.PKWorld && PKWorld.state, d = new Float32Array(42); drops.forEach((q, i) => d.set([q.x, q.y, q.r], i * 3)); gl.uniform3fv(u.D, d); gl.uniform1f(u.t, S.t); gl.uniform1f(u.seen, seen); gl.uniform2f(u.lean, ws ? ws.px : 0, ws ? ws.py : 0); mesh(S, 552, 457, 767, 831, 5, 8); mesh(S, 815, 457, 988, 831, 4, 8);
    }
    if (view[0] > 1.001) { u = on("flat"); use(0, "T", tx.T, u); gl.uniform1f(u.room, 0); gl.uniform1f(u.al, 1); gl.uniform4f(u.q, 0, 0, W, H); mesh(S, 984, 300, 1070, 1100, 1, 8); }                  // the door frame past the picture's edge
    for (let i = 0; i < 3; i++) {
      if (i === 0 && !moving) continue; const c = Math.cos(lamp[i].a), s = Math.sin(lamp[i].a), at = (x, y) => { const r = y + 430 - LAMPS[i][1]; return spot(S, LAMPS[i][0] + x * c + r * s, LAMPS[i][1] - x * s + r * c); }, quad = (x0, y0, x1, y1) => { const V = []; for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y0], [x1, y1], [x0, y1]]) { const p = at(x, y); V.push(p[0], p[1], x, y); } gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, 6); };
      u = on("lamp"); use(0, "T", tx.Q, u); gl.uniform1f(u.n, i); gl.uniform1f(u.halo, 0); quad(-49, moving ? -(430 - LAMPS[i][1]) + 2 : 2, 49, 118); gl.uniform1f(u.halo, 1); quad(-120, -55, 120, 190);
    }
  }
  let meltWas = false;
  /* no WebGL here: the same window, plainly */
  let flatC = null; function draw2(g, S) {
    if (!art.V || !art.O) return; const c = flatC || (flatC = document.createElement("canvas")); c.width = GW; c.height = GH; const q = c.getContext("2d"), m = document.createElement("canvas"); m.width = MW; m.height = MH; const mg = m.getContext("2d"), I = mg.createImageData(MW, MH); for (let i = 0; i < melt.length; i++) I.data[i * 4 + 3] = Math.min(255, melt[i] * 255); mg.putImageData(I, 0, 0);
    const f = document.createElement("canvas"); f.width = GW; f.height = GH; const fg = f.getContext("2d"); fg.drawImage(FR, 0, 0, GW, GH); fg.globalCompositeOperation = "destination-out"; fg.drawImage(m, 0, 0, GW, GH); q.drawImage(art.O, 0, 0, GW, GH); q.filter = "sepia(.7) brightness(.9)"; q.drawImage(art.V, 0, 0, GW, GH); q.filter = "none"; q.drawImage(f, 0, 0); q.clearRect(213, 0, 51, GH);
    if (art.C) { const a = spot(S, SHEET[0], SHEET[1]), b = spot(S, SHEET[0] + SHEET[2], SHEET[1] + SHEET[3]); g.drawImage(art.C, a[0], a[1], b[0] - a[0], b[1] - a[1]); } const a = spot(S, GX, GY), b = spot(S, GX + GW, GY + GH); g.drawImage(c, a[0], a[1], b[0] - a[0], b[1] - a[1]);
    if (art.Q) for (const i of [1, 2]) { const p = spot(S, LAMPS[i][0] - 50, 430), e = spot(S, LAMPS[i][0] + 50, 548); g.drawImage(art.Q, i * 200, 0, 200, 236, p[0], p[1], e[0] - p[0], e[1] - p[1]); }
  }

  /* ---------- the hand ---------- */
  let mode = null, last = null, wiped = 0, touched = false, quiet = 0, ghost = 0, there = false;
  const stepUp = (v) => { cam.want = v ? 1 : 0; document.body.classList.toggle("kin-near", !!v); };
  function wipe(S, q) { const r = clamp(20 / wide(S), 25, 44); if (last) { const d = Math.hypot(q[0] - last[0], q[1] - last[1]), n = Math.max(1, Math.ceil(d / (r * 0.35))); for (let i = 1; i <= n; i++) warm(last[0] + (q[0] - last[0]) * i / n, last[1] + (q[1] - last[1]) * i / n, r); wiped += d; if (Math.random() < d / 90) drip(q[0] + (Math.random() - 0.5) * r, q[1] + r * 0.72, 1.8 + Math.random() * 2.2); } else warm(q[0], q[1], r); last = q; quiet = 0; }
  const redraw = () => { if (PL.scene && PL.scene.S.still) PL.scene.frame(); };
  let PL = null;
  PL = R.place({
    label: "A kitchen at dusk. Wipe the frost off the window to see who is there, flick a lamp to swing it, tap the calendar for this month's days",
    init(S) { S.canvas.style.touchAction = "pan-y"; wake(S); const fade = () => { const o = Math.max(0, 1 - (scrollY || 0) / (innerHeight * 0.55)); if (cv) { cv.style.opacity = o; cv.style.visibility = o ? "" : "hidden"; } if ((scrollY || 0) > 90 && cam.want) stepUp(false); }; addEventListener("scroll", fade, { passive: true }); },
    grab(x, y, S) { if (S.still && !who) return false; const i = lampAt(S, x, y); if (i >= 0) { mode = "lamp"; held = i; const p = back(S, x, y); aim = lamp[i].a; lastAim = Math.atan2(p[0] - LAMPS[i][0], p[1] - LAMPS[i][1]) - aim; return true; } const q = glassAt(S, x, y); if (onGlass(q)) { mode = "glass"; last = null; wiped = 0; touched = true; wipe(S, q); redraw(); return true; } mode = null; return false; },
    drag(x, y, dx, dy, S, hold) { if (!hold) return; if (mode === "glass") wipe(S, glassAt(S, x, y)); else if (mode === "lamp") { const p = back(S, x, y), i = held; if (i < 0) return; aim = clamp(Math.atan2(p[0] - LAMPS[i][0], Math.max(60, p[1] - LAMPS[i][1])) - lastAim, -0.62, 0.62); } },
    release(x, y, S, moved) { if (mode === "lamp") { if (held >= 0 && moved < 9) lamp[held].v += (back(S, x, y)[0] > bulb(held)[0] ? -1 : 1) * 1.5; held = -1; } if (mode === "glass") { for (let i = 0; i < 3 && last && wiped > 24; i++) drip(last[0] + (Math.random() - 0.5) * 30, last[1] + 12, 2 + Math.random() * 2.4); if (wiped > 14 || clear > 0.2) stepUp(!S.still); } last = null; mode = null; },
    tap(x, y, S) {
      if (lampAt(S, x, y) >= 0) return; if (sheetAt(S, x, y) && cam.k < 0.5) { R.openMonth(); return; } const q = glassAt(S, x, y); if (!onGlass(q)) { if (cam.want) stepUp(false); return; }
      if (there && melted(q[0], q[1]) > 0.4 && who) { let best = null, bd = 1e9; who.faces.forEach((f, i) => { const d = Math.hypot(q[0] - f[0] - f[2] / 2, q[1] - f[1] - f[3] / 2); if (d < bd) { bd = d; best = i; } }); if (tapHeld()) R.meetVisitor(who, best); } else for (let r = 10; r < 60; r += 8) warm(q[0], q[1], r); redraw();
    },
    draw(g, S) {
      const dt = Math.min(0.05, S.dt || 0.016); if (!art.T) return; if (dirtyCal && art.P) paintSheet(); lift(S, dt); if (!S.still) swing(dt);
      /* before anyone touches it, a fingertip of warmth shows there is something behind the frost */
      if (!touched && !S.still && who && S.t > 2.4) { ghost += dt; const k = (ghost % 10.5) / 1.5; if (k < 1) { const f = who.faces[Math.floor(ghost / 10.5) % who.faces.length], e = k * k * (3 - 2 * k); warm(f[0] + f[2] * (0.05 + 0.9 * e), f[1] + f[3] * (0.60 - 0.30 * Math.sin(e * 3.1)), clamp(f[3] * 0.34, 14, 30), 0.80); } }
      if (!S.still) { run(dt); freeze(dt); quiet += dt; } else freeze(0);
      if (touched && !there && who && clear > 0.3) { there = true; R.there(who); } if (there && clear < 0.02 && !wet) { there = false; stepUp(false); R.there(null); }
      if (touched && !wet && !next && !there && quiet > 3) { next = R.visitor(1); touched = !!next; show(next); ghost = -6; }
      cam.v += ((cam.want - cam.k) * 30 - cam.v * 10.6) * dt; cam.k = clamp(cam.k + cam.v * dt, 0, 1); if (!cam.want && cam.k < 0.002) cam.k = cam.v = 0; frameUp(S); R.near(cam.k);
      if (plain || !gl) draw2(g, S); else if (tx.T && tx.PL && tx.O && tx.Q) draw3(S);
    }
  });
  /* the tap that finished a wipe is not a tap on a face: the glass must have been clear when the finger came down */
  let downClear = false; const tapHeld = () => downClear; if (PL.scene) { PL.scene.S.canvas.addEventListener("pointerdown", (e) => { const r = PL.scene.S.canvas.getBoundingClientRect(), q = glassAt(PL.scene.S, e.clientX - r.left, e.clientY - r.top); downClear = there && meltBefore(q); }, { capture: true }); PL.scene.S.canvas.tabIndex = 0; PL.scene.S.canvas.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (there && who) R.meetVisitor(who, 0); else if (who) { touched = true; peep(); stepUp(!PL.scene.S.still); redraw(); } } if (e.key === "Escape") stepUp(false); }); }
  function meltBefore(q) { return melted(q[0], q[1]) > 0.4; }
  addEventListener("pk:store", () => { dirtyCal = true; redraw(); });
  window.KINSCENE = { lamp, melted, warm, get clear() { return clear; }, get who() { return who; }, get near() { return cam.k; }, spot: (x, y) => spot(PL.scene.S, x, y), stepUp, get plain() { return plain; }, sheet: () => { dirtyCal = true; redraw(); } };
})();
