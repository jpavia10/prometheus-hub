/* Paint (21 Dec 2026): a piece of the pillar's own painting, moving. A small WebGL canvas redraws one region of the painting on top of
   itself, with the living painting's own arithmetic (kit/world.js: framing, breathing, lean, lamps, mist), so what is moved here keeps the
   painter's brushwork and light and meets the still parts without a seam. The same file serves Archimedes, Academia and Daedalus.
   PAINT.open({ url, region: [x0, y0, x1, y1] (painting pixels), tex: { NAME: url }, uniforms: "GLSL declarations", glsl }) -> { ready, draw(g, S, values, busy) }
   glsl gives: vec4 scene(vec2 p, vec2 u)   p: painting pixels here, u: the same from 0 to 1; returns colour and how much of it covers.
   helpers in it: pic(p) the painting at a pixel, lit(rgb, p, u) with the picture's own light on it, n2(p) smooth noise.
   Without WebGL, or before the living painting arrives, draw() answers false and the painting is simply still. */
(function () {
  "use strict";
  const W = 1080, H = 1935;
  const img = (url) => new Promise((ok) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
  const HEAD = `precision highp float;
uniform vec4 BOX;uniform vec2 VIEW;uniform float KS;uniform float T;uniform vec2 PT;uniform float SCR;uniform float Z;uniform vec3 A;uniform float Q;uniform float FY;uniform float BAND;
uniform sampler2D PW;uniform sampler2D PD;uniform sampler2D PL;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n2(p);p*=2.03;a*=.5;}return v;}
const vec2 IR=vec2(${W}.,${H}.);
vec3 pic(vec2 p){return texture2D(PW,p/IR).rgb;}
float DEP;
vec3 lit(vec3 col,vec2 p,vec2 u){float li=texture2D(PL,p/IR).r,fl=.82+.12*sin(T*2.1+u.y*9.)+.06*sin(T*5.3+u.x*13.);vec3 warm=mix(A,vec3(1.,.93,.82),.55);col+=li*fl*warm*.34+li*li*.16;
  if(Q>.5){vec2 s=(vec2(.5,.18)-u)*.05;float r=texture2D(PL,u+s).r*.8+texture2D(PL,u+s*2.).r*.55+texture2D(PL,u+s*3.).r*.3;col+=mix(A,vec3(1.),.6)*r*.07*(.75+.25*sin(T*.6+u.x*3.));}
  float m=fbm(vec2(u.x*3.2+T*.025,u.y*5.-T*.012));col+=mix(A,vec3(.85,.9,1.),.6)*.10*pow(m,2.2)*(1.-DEP)*smoothstep(.25,.75,u.y);
  return col*(1.-.55*smoothstep(0.,1.1,SCR));}
`;
  const TAIL = `
void main(){vec2 s=vec2(BOX.x+gl_FragCoord.x/KS,BOX.y+BOX.w-gl_FragCoord.y/KS);float sc=max(VIEW.x/IR.x,VIEW.y/IR.y);vec2 sz=IR*sc;
  vec2 t=vec2((s.x-(VIEW.x-sz.x)*.5)/sz.x,FY+(s.y/VIEW.y-BAND)*VIEW.y/sz.y),cc=vec2(.5,FY);DEP=texture2D(PD,clamp(t,0.,1.)).r;
  float zz=Z*(1.+(.014+.012*sin(T*.08))*(.3+DEP));t=cc+(t-cc)/zz;vec2 u=t+PT*(DEP-.35)*.03+vec2(sin(T*.11),cos(T*.09))*.003*DEP+vec2(0.,SCR*(.16+DEP*.14));
  vec4 c=scene(u*IR,u);c.a=clamp(c.a,0.,1.)*step(0.,u.x)*step(u.x,1.);gl_FragColor=vec4(clamp(c.rgb,0.,1.)*c.a,c.a);}`;

  /* the living painting's clock, read back from where it says its corners are */
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let off = null;
  const peek = () => document.body.classList.contains("pk-world-peek"), scr = () => (peek() ? 0 : Math.max(0, (scrollY || 0) / Math.max(1, innerHeight)));
  function clock() {
    if (still) return 8; const now = performance.now() / 1000; if (off !== null) return Math.max(0, now - off);
    const P = PKWorld.project, st = PKWorld.state, sx = W * Math.max(innerWidth / W, innerHeight / H), sy = sx * H / W;
    const a = P(0, 0, 0), b = P(0, 0, 1), za = a[2] / sx, zb = b[2] / sx, s8 = ((za / st.z - 1) / 0.3 - 0.014) / 0.012;
    const m = (innerWidth - sx) / 2, ox = -((b[0] - m) / sx - 0.5) / zb - 0.5 - st.px * 0.0195, o0 = -((a[0] - m) / sx - 0.5) / za - 0.5 + st.px * 0.0105, s11 = (ox - o0) / 0.003;
    let best = 0, err = 9; for (let t = 0; t < Math.min(now, 900); t += 0.02) { const e = Math.abs(Math.sin(t * 0.08) - s8) + Math.abs(Math.sin(t * 0.11) - s11); if (e < err) { err = e; best = t; } }
    if (now > 1.5) off = now - best; return best;
  }
  function frame() {
    const P = PKWorld.project, st = PKWorld.state, fy = parseFloat(document.body.dataset.focus) || 0.5, sx = W * Math.max(innerWidth / W, innerHeight / H), sy = sx * H / W, r = P(0.5, fy, 0), zz = r[2] / sx;
    return { T: clock(), px: st.px, py: st.py, scr: scr(), z: st.z, q: st.q, fy, band: (r[1] + (-0.35 * st.py * 0.03 + scr() * 0.16) * zz * sy) / innerHeight };
  }
  function tint() {
    const m = /hsl\(\s*([\d.]+)/.exec(document.body.style.getPropertyValue("--world-accent") || ""); if (!m) return [0.6, 0.7, 1];
    const hue = +m[1], a = 0.7 * 0.4, f = (n) => { const k = (n + hue / 30) % 12; return 0.6 - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1))); }; return [f(0), f(8), f(4)];
  }

  function open(o) {
    const cv = document.createElement("canvas"), api = { ready: false, canvas: cv, draw: () => false }; let gl = null;
    try { gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" }); } catch (_) { /* no WebGL */ }
    if (!gl) return api;
    const names = Object.keys(o.tex || {}), base = o.url.replace(/\.webp$/, "");
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.error("[paint]", gl.getShaderInfoLog(x)); return null; } return x; };
    const vs = sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"), fs = sh(gl.FRAGMENT_SHADER, HEAD + names.map((n) => `uniform sampler2D ${n};`).join("") + (o.uniforms || "") + o.glsl + TAIL); if (!vs || !fs) return api;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error("[paint]", gl.getProgramInfoLog(pr)); return api; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const loc = {}, L = (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(pr, n)));
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); api.ready = false; });
    Promise.all([o.url, base + "_depth.webp", base + "_lights.webp", ...names.map((n) => o.tex[n])].map(img)).then((ims) => {
      if (ims.some((x) => !x)) return;
      ims.forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i > 2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(L(i < 3 ? ["PW", "PD", "PL"][i] : names[i - 3]), i); });
      api.ready = true; api.kick();
    });
    /* The moving piece is its own layer over the painting, never copied into the stage's canvas (reading a WebGL picture back every frame
       cost 27 ms). It is drawn at the painting's own pace, 30 a second, faster only while it is being moved, and a little coarser then. */
    const top = Math.min(1.5, devicePixelRatio || 1), quick = Math.min(1.15, top); let placed = null, tn = null, last = -1e9, slow = 0, was = "", at = null, calm = 0, seenAt = 0, drawn = false;
    cv.style.cssText = "position:absolute;left:0;top:0;z-index:0;pointer-events:none;will-change:transform";
    const past = () => (peek() ? 0 : Math.max(0, Math.min(1, (scrollY || 0) / (innerHeight * 0.55)))), veil = () => { const p = past(); cv.style.visibility = p >= 1 ? "hidden" : ""; if (p < 1) cv.style.opacity = (1 - p).toFixed(3); };
    addEventListener("scroll", () => { veil(); if (placed && at) { const q = at(placed.u, placed.v); cv.style.transform = `translate(${placed.x + q[0] - placed.ax}px,${placed.y + q[1] - placed.ay}px)`; } }, { passive: true });
    /* a still page draws only when something changes, so tell it when the picture has come; with ?still=1 the painting itself still breathes */
    api.kick = () => { const quiet = still || /[?&]still=1\b/.test(location.search); if (!quiet) return; let n = 0; const again = () => { const s = (window.__stage || [])[0]; if (s && !document.hidden) s.frame(); if (still ? !drawn && n++ < 60 : true) setTimeout(again, 250); }; again(); };
    api.draw = function (g, S, vals, busy) {
      if (!api.ready || !window.PKWorld || !PKWorld.project || !PKWorld.state) return false;
      const now = performance.now(); if (!seenAt) { if (!document.querySelector("canvas.pk-living.on, canvas.pk-living.arrive")) return false; seenAt = now; } if (now - seenAt < 450 && !S.still) return false;   // never before the painting it belongs to
      drawn = true; calm = busy ? 0 : calm + 1; at = S.at; if (cv.parentNode !== S.canvas.parentNode) { S.canvas.style.position = "relative"; S.canvas.style.zIndex = "1"; S.canvas.before(cv); }   // under the stage's own canvas: on top of it, the browser takes a drag for a scroll
      if (cv.style.display) cv.style.display = "";
      const size = innerWidth + "x" + innerHeight; if (size === was && !S.still && now - last < (busy ? 15 : 31)) return true; was = size; last = now;
      const [x0, y0, x1, y1] = o.region, c = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map((p) => S.at(p[0] / W, p[1] / H)), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
      const X0 = Math.max(0, Math.floor(Math.min(...xs)) - 6), Y0 = Math.max(0, Math.floor(Math.min(...ys)) - 6), X1 = Math.min(S.w, Math.ceil(Math.max(...xs)) + 6), Y1 = Math.min(S.h, Math.ceil(Math.max(...ys)) + 6); if (X1 - X0 < 4 || Y1 - Y0 < 4) return true;
      if (S.gap > 34 && S.t > 5 && slow < 1) { slow = Math.min(1, slow + 0.02); } const scale = S.still ? top : calm < 12 || slow >= 1 ? quick : top;
      const w = Math.max(2, Math.round((X1 - X0) * scale)), h = Math.max(2, Math.round((Y1 - Y0) * scale)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = w / scale + "px"; cv.style.height = h / scale + "px"; } gl.viewport(0, 0, w, h);
      const f = frame(), a = tn && S.t > 4 ? tn : (tn = tint()), u = (x0 + x1) / 2 / W, v = (y0 + y1) / 2 / H, q = S.at(u, v); placed = { x: X0, y: Y0, u, v, ax: q[0], ay: q[1] }; cv.style.transform = `translate(${X0}px,${Y0}px)`; veil();
      gl.uniform4f(L("BOX"), X0, Y0, w / scale, h / scale); gl.uniform2f(L("VIEW"), innerWidth, innerHeight); gl.uniform1f(L("KS"), scale); gl.uniform1f(L("T"), f.T); gl.uniform2f(L("PT"), f.px, f.py); gl.uniform1f(L("SCR"), f.scr); gl.uniform1f(L("Z"), f.z); gl.uniform1f(L("Q"), f.q); gl.uniform1f(L("FY"), f.fy); gl.uniform1f(L("BAND"), f.band); gl.uniform3f(L("A"), a[0], a[1], a[2]);
      for (const k in vals) { const x = vals[k], l = L(k); if (!l) continue; if (typeof x === "number") gl.uniform1f(l, x); else if (x.n) gl[`uniform${x.n}fv`](l, x.v); else gl[`uniform${x.length}fv`](l, x); }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    };
    /* nothing moving: the layer is put away and costs nothing */
    api.clearNow = () => { if (cv.style.display !== "none" && placed) cv.style.display = "none"; return true; };
    return api;
  }
  window.PAINT = { open, W, H };
})();
