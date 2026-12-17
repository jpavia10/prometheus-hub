/* Elysium · the quiet view (V4.2): one painted world (art/worlds/world_<id>.webp with _depth and _lights) filling its frame,
   drawn with WebGL: a slow drift and breathing (the motion setting; none when still), depth parallax by pointer or tilt (near planes
   move more), lamps that glow from the lights map, and mist on the far planes. At most 30 frames a second, nothing while hidden or
   off screen, one frame when still. Without WebGL the painting is shown as a still picture.
   window.ELYSIUM_VIEW.create(canvas) -> { show(id), set({ speed, parallax, light, mist }), ready, webgl, frame(), destroy() } */
(function () {
  "use strict";
  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = [
    "precision mediump float;",
    "uniform vec2 R;uniform float T;uniform vec2 P;uniform float SP;uniform float LI;uniform float MI;uniform vec2 IR;uniform float FADE;",
    "uniform sampler2D W;uniform sampler2D D;uniform sampler2D L;",
    "float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
    "float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n2(p);p*=2.03;a*=.5;}return v;}",
    "void main(){",
    "  vec2 uv=gl_FragCoord.xy/R;uv.y=1.-uv.y;",
    "  float sc=max(R.x/IR.x,R.y/IR.y)*1.06;vec2 sz=IR*sc;vec2 tuv=(uv*R-(R-sz)*.5)/sz;",
    "  vec2 cc=vec2(.5,.55);float dep=texture2D(D,clamp(tuv,0.,1.)).r;",
    "  float br=SP*(.012+.01*sin(T*.07));tuv=cc+(tuv-cc)/(1.+br*(.3+dep));",
    "  vec2 off=P*(dep-.35)*.028+SP*vec2(sin(T*.05),cos(T*.043))*.006*(.4+dep);vec2 u=clamp(tuv+off,0.,1.);",
    "  vec3 col=texture2D(W,u).rgb;float li=texture2D(L,u).r;",
    "  float fl=.86+SP*(.09*sin(T*1.7+u.y*9.)+.05*sin(T*4.1+u.x*13.));",
    "  col+=LI*(li*fl*vec3(1.,.9,.74)*.30+li*li*.12);",
    "  float m=fbm(vec2(u.x*3.+T*.02*SP,u.y*4.6-T*.01*SP));col+=MI*vec3(.86,.9,1.)*.09*pow(m,2.2)*(1.-dep)*smoothstep(.2,.8,u.y);",
    "  vec2 q=uv-.5;col*=1.-.32*dot(q,q)*2.;",
    "  gl_FragColor=vec4(col*FADE,1.);",
    "}"].join("\n");
  const base = (() => { const s = document.querySelector('script[src$="view.js"]'); return s ? new URL("../../art/worlds/", s.src).href : "../../art/worlds/"; })();
  const load = (src) => new Promise((res, rej) => { const im = new Image(); im.decoding = "async"; im.onload = () => res(im); im.onerror = () => rej(new Error("image " + src)); im.src = src; });

  function create(canvas) {
    let gl = null;
    try { gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true }); } catch (_) { gl = null; }
    const st = { speed: 0.5, parallax: true, light: true, mist: true, t: 0, last: 0, raf: 0, ptr: [0, 0], tgt: [0, 0], ir: [1080, 1935], fade: 0, id: null, visible: true };
    let ready = Promise.resolve(false);
    /* a hidden frame has no size: never divide by it (a NaN here froze the painting into one flat colour, 17 Dec 2026) */
    const fin = (v) => (Number.isFinite(v) ? Math.max(-1.5, Math.min(1.5, v)) : 0);
    if (!gl) {
      return { webgl: false, ready, show(id) { st.id = id; canvas.style.background = `#05070e url("${base}world_${id}.webp") center / cover no-repeat`; ready = Promise.resolve(true); return ready; }, set(o) { Object.assign(st, o); }, frame() {}, destroy() {}, get id() { return st.id; } };
    }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; for (const k of ["R", "T", "P", "SP", "LI", "MI", "IR", "FADE", "W", "D", "L"]) U[k] = gl.getUniformLocation(pr, k);
    const tex = [gl.createTexture(), gl.createTexture(), gl.createTexture()];
    gl.uniform1i(U.W, 0); gl.uniform1i(U.D, 1); gl.uniform1i(U.L, 2);
    const put = (i, im) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); };
    function size() {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }
    function draw() {
      size();
      st.ptr[0] = fin(st.ptr[0] + (st.tgt[0] - st.ptr[0]) * 0.06); st.ptr[1] = fin(st.ptr[1] + (st.tgt[1] - st.ptr[1]) * 0.06);
      gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform1f(U.T, st.t); gl.uniform2f(U.P, st.parallax ? st.ptr[0] : 0, st.parallax ? st.ptr[1] : 0);
      gl.uniform1f(U.SP, st.speed); gl.uniform1f(U.LI, st.light ? 1 : 0); gl.uniform1f(U.MI, st.mist ? 1 : 0); gl.uniform2f(U.IR, st.ir[0], st.ir[1]); gl.uniform1f(U.FADE, st.fade);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function loop(now) {
      st.raf = 0;
      if (!st.id || !canvas.isConnected) return;
      if (now - st.last >= 33) {
        const dt = st.last ? Math.min(0.1, (now - st.last) / 1000) : 0; st.last = now;
        st.t += dt * (0.25 + st.speed); st.fade = Math.min(1, st.fade + dt * 1.6);
        draw();
      }
      const moving = st.speed > 0 || st.fade < 1 || Math.abs(st.tgt[0] - st.ptr[0]) > 0.002 || Math.abs(st.tgt[1] - st.ptr[1]) > 0.002;
      if (moving && st.visible && !document.hidden) st.raf = requestAnimationFrame(loop);
    }
    const kick = () => { if (!st.raf) { st.last = 0; st.raf = requestAnimationFrame(loop); } };
    const onMove = (e) => { if (!st.parallax) return; const r = canvas.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; st.tgt = [fin(((e.clientX - r.left) / r.width - 0.5) * 2), fin(((e.clientY - r.top) / r.height - 0.5) * 2)]; kick(); };
    const onTilt = (e) => { if (!st.parallax || e.gamma == null) return; st.tgt = [Math.max(-1, Math.min(1, e.gamma / 30)), Math.max(-1, Math.min(1, (e.beta - 45) / 30))]; kick(); };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => { st.visible = es.some((x) => x.isIntersecting); if (st.visible) kick(); }) : null;
    if (io) io.observe(canvas);
    const onVis = () => { if (!document.hidden) kick(); };
    document.addEventListener("visibilitychange", onVis);
    const onResize = () => { draw(); kick(); };
    window.addEventListener("resize", onResize);
    return {
      webgl: true,
      get ready() { return ready; },
      get id() { return st.id; },
      show(id) {
        if (id === st.id && id === st.want) return ready;
        st.want = id;
        ready = Promise.all(["", "_depth", "_lights"].map((s) => load(`${base}world_${id}${s}.webp`))).then(([w, d, l]) => {
          if (st.want !== id) return false;
          put(0, w); put(1, d); put(2, l); st.ir = [w.naturalWidth, w.naturalHeight]; st.id = id; st.fade = st.speed > 0 ? 0 : 1; draw(); kick(); return true;
        }).catch(() => { canvas.style.background = `#05070e url("${base}world_${id}.webp") center / cover no-repeat`; st.id = id; return false; });
        return ready;
      },
      set(o) { Object.assign(st, o); if (!st.parallax) st.tgt = [0, 0]; if (st.id) { draw(); kick(); } },
      frame() { if (st.id) draw(); },
      destroy() { window.removeEventListener("pointermove", onMove); window.removeEventListener("deviceorientation", onTilt); window.removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVis); if (io) io.disconnect(); if (st.raf) cancelAnimationFrame(st.raf); },
    };
  }
  window.ELYSIUM_VIEW = { create };
})();
