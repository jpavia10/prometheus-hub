/* Demeter's scene (21 Dec 2026): the painted bed is alive. The lavender, the rosemary, the thyme and the sage move in the air and lean from a
   finger; drag over the bed and it rains there, the soil darkens where it falls and dries again in a minute or two; the seedlings lift
   when they are watered and grow a little while you stay; the tree's light wanders over the soil and the old red wall. All of it is the
   painting itself, bent a little (a small WebGL pass over its own pixels, bed.webp saying which leaves can move and where the soil is),
   placed by kit/place.js: S.at. Without WebGL the painting stays as it is and the rain still falls. */
(function () {
  "use strict";
  const D = window.DEMETER_ROOM; if (!D) return;
  const Y0 = 800, Y1 = 1420, CUT = [[0, 4], [4, 6], [6, 8]], MH = 460, W = 1080, H = 1935, NX = 15, NY = 8, GW = 90, GH = 24, WY0 = 1000, WY1 = 1250;
  const ROOTS = [[384, 1207], [446, 1208], [520, 1207], [605, 1205], [672, 1207], [730, 1211], [402, 1170], [460, 1174], [530, 1158], [604, 1155], [666, 1172], [715, 1170], [531, 1135]];
  const VS = "attribute vec4 a;uniform vec2 R;varying vec2 p;varying float sy;void main(){p=a.zw;sy=a.y;gl_Position=vec4(a.x/R.x*2.-1.,1.-a.y/R.y*2.,0.,1.);}";
  const FS = (part) => `#define PART ${part}
    precision highp float;varying vec2 p;varying float sy;uniform float TOP;uniform sampler2D P,M,N;uniform float T,B,SC,LG;uniform vec3 S[13];uniform vec4 G[4];
    float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
    vec4 map(vec2 q){return texture2D(M,vec2(q.x/1080.,(q.y-800.)/460.))*step(q.y,1258.);}
    float wet(vec2 q){return texture2D(N,vec2(q.x/1080.,clamp((q.y-1000.)/250.,0.02,.98))).r*step(990.,q.y);}
    void main(){
      vec2 q=p;float near=0.,a=0.;vec4 m=vec4(0.);
    #if PART<2
      m=map(p);
    #if PART==0
      if(m.r<.004){gl_FragColor=vec4(0.);return;}
    #endif
      float ph=p.x*.0105+p.y*.0032,br=sin(T*.92+ph)*.55+sin(T*1.71+ph*2.4+1.)*.28+sin(T*3.3+p.x*.055+p.y*.02)*.13;
      vec2 d=vec2(m.r*br*6.4*B,0.);
      for(int i=0;i<4;i++){float e=exp(-pow((p.x-G[i].x)/G[i].z,2.));d.x+=m.r*G[i].y*e;d.y+=m.r*G[i].w*e;}
      d.y+=abs(d.x)*m.r*.22;q=p-d;a=smoothstep(.0,.07,m.r);
    #endif
    #if PART==1
      for(int i=0;i<13;i++){vec2 r=S[i].xy,e=(p-r+vec2(0.,20.))/vec2(33.,38.);float f=smoothstep(1.,.3,length(e));if(f>0.){float up=clamp((r.y-p.y)/44.,0.,1.);q+=(p-r)*(1./(1.+S[i].z*f)-1.);q.x-=f*up*up*(sin(T*1.25+float(i)*1.7)*1.5*B+(S[i].z-.05)*2.);near=max(near,f);}}
    #endif
      vec3 c=texture2D(P,vec2(q.x/1080.,(q.y-800.)/620.)).rgb;
    #if PART<2
      float lum=dot(c,vec3(.3,.6,.1)),w=wet(p),sw=w*m.g;
      c*=1.-.56*sw;c.b+=.018*sw;c+=sw*smoothstep(.34,.62,lum)*vec3(.20,.22,.25);
      float lw=w*m.b*step(.01,m.b);c*=1.+.10*lw;vec2 dc=floor(p/7.),df=fract(p/7.)-.5-(vec2(h(dc+3.),h(dc+9.))-.5)*.5;c+=lw*step(.86,h(dc))*smoothstep(.2,.04,length(df))*(.34+.2*sin(T*3.+dc.x*5.))*vec3(.8,.9,1.);
      a=max(max(a,near),max(sw,lw*.8));
    #endif
    #if PART>0
      vec2 l=p*vec2(.0068,.0105)+vec2(sin(T*.16)*.35+T*.012,cos(T*.13)*.2);float lf=n(l)*.64+n(l*2.3+3.)*.36,li=smoothstep(.40,.60,lf);
      float zone=smoothstep(1100.,1170.,p.y)*(1.-smoothstep(1330.,1410.,p.y));c*=mix(1.,.84+.34*li,zone*LG);c+=zone*LG*li*vec3(.035,.026,.008);
      a=max(a,zone);
    #endif
      a*=smoothstep(800.,826.,p.y);c*=1.-.55*smoothstep(0.,1.1,SC);c=mix(c,vec3(.0235,.047,.0706),.5*clamp(1.-(sy+TOP)/110.,0.,1.));gl_FragColor=vec4(c*a,a);}`;
  let gl = null, prs = [], cv = null, buf = null, ready = false, dirty = true, failed = false;
  const img = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
  async function start() {
    const [paint, map] = await Promise.all([img("../../art/worlds/world_demeter.webp"), img("bed.webp")]); cv = document.createElement("canvas"); gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) throw Error("no webgl");
    const crop = document.createElement("canvas"); crop.width = W; crop.height = Y1 - Y0; crop.getContext("2d").drawImage(paint, 0, Y0, W, Y1 - Y0, 0, 0, W, Y1 - Y0);
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
    const vs = sh(gl.VERTEX_SHADER, VS); prs = CUT.map((_, i) => { const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS(i))); gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error("link"); gl.useProgram(pr); const U = {}; for (const k of ["R", "P", "M", "N", "T", "B", "SC", "TOP", "LG", "S", "G"]) U[k] = gl.getUniformLocation(pr, k); gl.uniform1i(U.P, 0); gl.uniform1i(U.M, 1); gl.uniform1i(U.N, 2); return { pr, U }; });
    const tex = (i, src) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }; tex(0, crop); tex(1, map); tex(2);
    const ix = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.disable(gl.BLEND);
    /* the map again, small, for the rain: where is leaf, where is soil */
    const mc = document.createElement("canvas"); mc.width = 270; mc.height = 115; const mg = mc.getContext("2d", { willReadFrequently: true }); mg.drawImage(map, 0, 0, 270, 115); const md = mg.getImageData(0, 0, 270, 115).data; what = (x, y) => { const i = (Math.max(0, Math.min(114, Math.floor((y - Y0) / 4))) * 270 + Math.max(0, Math.min(269, Math.floor(x / 4)))) * 4; return [md[i] / 255, md[i + 1] / 255, md[i + 2] / 255]; };
    cv.addEventListener("webglcontextlost", () => { ready = false; failed = true; cv.remove(); }); ready = true; if (PL && PL.scene) PL.scene.refresh();
  }
  let what = () => [0, 1, 0], PL = null;
  const V = new Float32Array((NX + 1) * (NY + 1) * 4), wetG = new Float32Array(GW * GH), wetB = new Uint8Array(GW * GH), size = ROOTS.map((_, i) => -0.17 + (i % 5) * 0.022), Su = new Float32Array(39), Gu = new Float32Array(16), gusts = [0, 1, 2, 3].map(() => ({ x: 0, v: 0, r: 90, dip: 0 }));
  let drops = [], splash = [], rain = 0, at = null, last = [0, 0], poured = 0, told = false, owe = 0, gi = 0;
  const wetAt = (x, y) => wetG[Math.max(0, Math.min(GH - 1, Math.floor((y - WY0) / (WY1 - WY0) * GH))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(x / W * GW)))];
  function soak(x, y, k) { const cx = x / W * GW, cy = (y - WY0) / (WY1 - WY0) * GH; for (let j = Math.max(0, Math.floor(cy - 3)); j <= Math.min(GH - 1, cy + 3); j++) for (let i = Math.max(0, Math.floor(cx - 3)); i <= Math.min(GW - 1, cx + 3); i++) { const d = Math.pow((i - cx) / 1.7, 2) + Math.pow((j - cy) / 1.5, 2); wetG[j * GW + i] = Math.min(1, wetG[j * GW + i] + k * Math.exp(-d)); } dirty = true; }
  const push = (x, v, r, dip) => { const g = gusts[gi++ % 4]; g.x = x; g.v = v; g.r = r; g.dip = dip || 0; };
  /* a point of the screen back to the painting: S.at undone, near enough for a finger */
  const back = (x, y, S) => { const o = S.at(0.5, 0.58), k = S.per(1); let u = 0.5 + (x - o[0]) / k, v = 0.58 + (y - o[1]) / (k * H / W); const q = S.at(u, v); u += (x - q[0]) / k; v += (y - q[1]) / (k * H / W); return [u * W, v * H]; };
  function fall(x, y, n, spread) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * spread, tx = Math.max(4, Math.min(W - 4, x + Math.cos(a) * q)), lo = Math.max(1105, Math.min(1215, y + 20)); let ty = lo + Math.random() * (1238 - lo); const m = what(tx, Math.min(1236, y + 40 + Math.random() * 120)); if (m[2] > 0.5 && m[0] > 0.25 && Math.random() < 0.5) ty = Math.max(y + 30, Math.min(1230, y + 40 + Math.random() * 130)); drops.push({ x: tx, y0: y - 150 - Math.random() * 40, y1: Math.max(y + 24, ty), t: -Math.random() * 0.16 }); }
    if (drops.length > 260) drops.splice(0, drops.length - 260);
  }
  addEventListener("scroll", () => { if (cv && cv.isConnected && (window.scrollY || 0) > innerHeight * 0.54) { cv.style.opacity = "0"; cv.__st = ""; } }, { passive: true });
  start().catch((e) => { failed = true; console.warn("[garden]", e && e.message); });

  PL = D.place({
    label: "A raised bed of herbs and seedlings: drag over it to water it, brush the lavender to move it",
    grab(x, y, S) { const [u, v] = back(x, y, S); return v > 780 && v < 1330 && u > -20 && u < 1100; },
    press(x, y, S) { const p = back(x, y, S); last = [x, y]; if (p[1] > 780 && p[1] < 1330) { at = p; fall(p[0], Math.min(p[1], 1150), 7, 30); } },
    drag(x, y, dx, dy, S, held) { if (!held) return; at = back(x, y, S); if (Math.abs(dx) > 1.5) push(at[0], Math.max(-15, Math.min(15, dx * 1.5)), 95, 0); },
    release() { at = null; },
    tap(x, y, S) { const p = back(x, y, S); if (p[1] > 780 && p[1] < 1330) { fall(p[0], Math.min(p[1], 1120), 26, 46); if (S.still) { soak(p[0], 1190, 1); soak(p[0] + 30, 1205, 0.8); drops = []; } } },
    draw(g, S) {
      const dt = S.dt || 0.016, t = S.t, k = S.per(1 / W);
      if (at) { owe += dt * 85; const n = Math.floor(owe); owe -= n; fall(at[0], Math.min(at[1], 1165), n, 44); poured += dt; if (poured > 1.4 && !told) { told = true; D.watered(); } }
      for (const q of gusts) { q.v *= Math.exp(-dt * 2.6); q.dip *= Math.exp(-dt * 3.4); }
      let any = false; const dry = Math.exp(-dt / 80); for (let i = 0; i < wetG.length; i++) if (wetG[i] > 0.004) { wetG[i] *= dry; any = true; } if (any) dirty = true;
      for (let i = 0; i < ROOTS.length; i++) { const w = wetAt(ROOTS[i][0], ROOTS[i][1] - 4), top = 0.3 + (i % 4) * 0.035; size[i] += (top - size[i]) * dt * (0.0016 + w * 0.03); }
      if (ready && S.w > 2) {
        const p0 = S.at(0, Y0 / H), p1 = S.at(0, Y1 / H), top = Math.max(-4, Math.floor(p0[1]) - 4), bot = Math.min(S.h, Math.ceil(p1[1]) + 6), hh = bot - top;
        if (hh > 4) {
          const dpr = Math.min(S.dpr, S.lite ? 1.1 : 1.75), cw = Math.round(S.w * dpr), ch = Math.round(hh * dpr); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } gl.viewport(0, 0, cw, ch);
          let o = 0; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX, y = Y0 + (Y1 - Y0) * j / NY, q = S.at(u, y / H); V[o++] = q[0]; V[o++] = q[1] - top; V[o++] = u * W; V[o++] = y; } gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW);
          if (dirty) { for (let i = 0; i < wetG.length; i++) wetB[i] = Math.round(Math.min(1, wetG[i]) * 255); gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, GW, GH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, wetB); dirty = false; }
          ROOTS.forEach((r, i) => { Su[i * 3] = r[0]; Su[i * 3 + 1] = r[1]; Su[i * 3 + 2] = S.still ? 0.12 : size[i]; }); gusts.forEach((q, i) => { Gu[i * 4] = q.x; Gu[i * 4 + 1] = q.v; Gu[i * 4 + 2] = q.r; Gu[i * 4 + 3] = q.dip; });
          gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const sc = Math.max(0, (window.scrollY || 0) / innerHeight);
          prs.forEach(({ pr, U }, i) => { gl.useProgram(pr); gl.uniform2f(U.R, S.w, hh); gl.uniform1f(U.T, S.still ? 2 : t); gl.uniform1f(U.B, S.still ? 0.2 : 1); gl.uniform1f(U.LG, 1); gl.uniform1f(U.SC, sc); gl.uniform1f(U.TOP, top); if (U.S) gl.uniform3fv(U.S, Su); if (U.G) gl.uniform4fv(U.G, Gu); const [r0, r1] = CUT[i]; gl.drawElements(gl.TRIANGLES, (r1 - r0) * NX * 6, gl.UNSIGNED_SHORT, r0 * NX * 12); });
          if (S.still) g.drawImage(cv, 0, top, S.w, hh);                                      // one frame: into the scene's own canvas
          else { if (!cv.isConnected) { cv.setAttribute("aria-hidden", "true"); S.canvas.after(cv); } const st = `position:absolute;left:0;top:0;width:${S.w}px;height:${hh}px;transform:translateY(${top}px);z-index:-1;pointer-events:none;opacity:${S.fade == null ? 1 : S.fade.toFixed(3)}`; if (cv.__st !== st) { cv.__st = st; cv.style.cssText = st; } }   // laid under it, so nothing is copied back from the graphics chip
        }
      }
      /* the rain */
      if (drops.length) {
        g.lineCap = "round"; for (const d of drops) { d.t += dt; if (d.t < 0) continue; const f = d.t * (0.75 + d.t * 4.6) / Math.max(0.12, (d.y1 - d.y0) / 420), y = d.y0 + (d.y1 - d.y0) * Math.min(1, f), len = 20 + Math.min(1, f) * 30; if (f >= 1) { d.done = 1; const m = what(d.x, d.y1), leaf = m[2] > 0.5 && m[1] < 0.3; splash.push({ x: d.x, y: d.y1, t: 0, leaf }); if (d.y1 > 1090) soak(d.x, d.y1, leaf ? 0.2 : 0.26); if (leaf) { const q = gusts.find((z) => Math.abs(z.x - d.x) < 70) || gusts[gi++ % 4]; if (Math.abs(q.x - d.x) >= 70) { q.x = d.x; q.r = 60; q.v = 0; } q.dip = Math.min(5, q.dip + 0.55); } continue; }
          const a = S.at(d.x / W, y / H), b = S.at((d.x - 1.5) / W, (y - len) / H), gr = g.createLinearGradient(b[0], b[1], a[0], a[1]); gr.addColorStop(0, "rgba(214,232,246,0)"); gr.addColorStop(1, "rgba(232,243,251,.85)"); g.strokeStyle = gr; g.lineWidth = Math.max(1, 2.6 * k); g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.stroke(); } drops = drops.filter((d) => !d.done);
      }
      if (splash.length) { for (const s of splash) { s.t += dt; const q = s.t / 0.32; if (q > 1) continue; const p = S.at(s.x / W, s.y / H), r = (s.leaf ? 6 : 11) * k; g.strokeStyle = `rgba(226,240,250,${0.34 * (1 - q)})`; g.lineWidth = 0.8; if (!s.leaf) { g.beginPath(); g.ellipse(p[0], p[1], r * q + 0.6, (r * q + 0.6) * 0.26, 0, 0, 7); g.stroke(); } g.fillStyle = `rgba(238,247,252,${0.85 * (1 - q * q)})`; for (const i of [-1, 0.2, 1]) { g.beginPath(); g.arc(p[0] + i * r * q, p[1] - Math.sin(Math.min(1, q * 1.1) * 3.14) * (15 - Math.abs(i) * 5) * k, 0.8, 0, 7); g.fill(); } } splash = splash.filter((s) => s.t < 0.32); }
    }
  });
  D.scene = { wetG, size, drops: () => drops.length, get ready() { return ready; }, get failed() { return failed; } };
})();
