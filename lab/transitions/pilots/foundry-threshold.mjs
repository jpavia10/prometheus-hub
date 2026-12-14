/* Pilot C - Foundry: "Molten Mechanism" (Grok, 14 Dec 2026).
   Signature: drafting lines become metal, and a mechanical shutter splits along a molten seam. Pearl blueprint strokes draw
   a gear train; the strokes fill into bronze and the gears mesh (true ratios: speed is inverse to tooth count); a seam of
   molten light ignites (a WebGL fragment shader, with a 2D gradient fallback), a handful of sparks rise, and the gear wall
   parts upward and downward to reveal the workshop beyond. */
import { seg, easeInOut, easeOut, easeIn, rng, stage, drawCover, drawContain, mediaOpacity, MIDNIGHT } from "./kit.mjs";

const FRAG = "precision mediump float;uniform vec2 R;uniform float T;uniform float A;uniform float Y;" +
  "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
  "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}" +
  "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}" +
  "void main(){vec2 uv=gl_FragCoord.xy/R;float d=abs(uv.y-Y)*R.y/R.x*8.;float f=fbm(vec2(uv.x*6.-T*.9,uv.y*14.+T*.3));" +
  "float core=exp(-d*d*90./(.4+f))*A;vec3 c=mix(vec3(.75,.22,.03),vec3(1.,.86,.55),clamp(core*1.4,0.,1.));gl_FragColor=vec4(c*core,clamp(core,0.,1.));}";

/* The molten seam never blocks the first frame (or any frame): the pilot starts on the 2D gradient seam and switches to the
   WebGL seam only once it is ready. Preferred path: an OffscreenCanvas in a worker (foundry-seam-worker.js), so context
   creation and compile/link run off the main thread entirely. Otherwise: main-thread WebGL set up after first paint, in an
   idle callback, with KHR_parallel_shader_compile polled when the browser has it. Measured cost being avoided (emulated):
   getContext("webgl") 200-670 ms on the integration page; shader compile/link ~2-3 ms. State is on overlay.dataset.ptxGl. */
function moltenGL(overlay) {
  const c = document.createElement("canvas");
  c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:3;mix-blend-mode:screen;pointer-events:none;opacity:0";
  const st = { ready: false, dead: false }, timers = [];
  const mark = (v) => { try { overlay.dataset.ptxGl = v; } catch {} };
  let worker = null, gl = null, U = null;
  const later = (fn) => { const id = requestAnimationFrame(() => timers.push(typeof requestIdleCallback === "function" ? -requestIdleCallback(fn, { timeout: 300 }) : setTimeout(fn, 0))); timers.push("r" + id); };
  mark("pending");
  if (typeof OffscreenCanvas !== "undefined" && typeof Worker === "function" && c.transferControlToOffscreen) {
    later(() => {
      if (st.dead) return;
      try {
        const off = c.transferControlToOffscreen();
        worker = new Worker(new URL("./foundry-seam-worker.js", import.meta.url));
        worker.onmessage = (e) => { if (st.dead) return; if (e.data === "ready") { st.ready = true; c.style.opacity = "1"; mark("worker"); } else { mark("fallback-2d"); worker.terminate(); worker = null; } };
        worker.onerror = () => { mark("fallback-2d"); worker && worker.terminate(); worker = null; };
        worker.postMessage({ init: true, canvas: off, frag: FRAG }, [off]);
        overlay.append(c);
      } catch { mark("fallback-2d"); worker && worker.terminate(); worker = null; }
    });
  } else {
    later(() => {
      if (st.dead) return;
      gl = c.getContext("webgl", { premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
      if (!gl) { mark("fallback-2d"); return; }
      const ext = gl.getExtension("KHR_parallel_shader_compile");
      const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
      const finish = () => {
        if (st.dead) return;
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { mark("fallback-2d"); return; }
        gl.useProgram(pr);
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const u = (k) => gl.getUniformLocation(pr, k); U = { R: u("R"), T: u("T"), A: u("A"), Y: u("Y") };
        overlay.append(c); c.style.opacity = "1"; st.ready = true; mark("main-idle");
      };
      if (ext) { const poll = () => { if (st.dead) return; gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR) ? finish() : timers.push(setTimeout(poll, 8)); }; poll(); } else later(finish);
    });
  }
  return {
    get ready() { return st.ready; },
    draw(W, H, t, a, y) {
      if (!st.ready) return false;
      if (worker) { worker.postMessage({ W, H, t, a, y }); return true; }
      const s = 0.5; if (c.width !== (W * s | 0)) { c.width = W * s | 0; c.height = H * s | 0; }
      gl.viewport(0, 0, c.width, c.height); gl.uniform2f(U.R, c.width, c.height); gl.uniform1f(U.T, t); gl.uniform1f(U.A, a); gl.uniform1f(U.Y, y); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    },
    dispose() {
      st.dead = true; st.ready = false;
      for (const id of timers) { if (typeof id === "string") cancelAnimationFrame(+id.slice(1)); else if (id < 0) { try { cancelIdleCallback(-id); } catch {} } else clearTimeout(id); }
      if (worker) { worker.terminate(); worker = null; }
      if (gl) { const x = gl.getExtension("WEBGL_lose_context"); x && x.loseContext(); }
      c.remove();
    },
  };
}

export function mount(env) {
  const ctx = stage(env);
  const immersive = env.level === "immersive";
  const rand = rng(33);
  const molten = moltenGL(env.overlay);
  const sparks = Array.from({ length: immersive ? 12 : 8 }, () => ({ x: rand(), t0: rand(), v: 0.5 + rand(), drift: rand() - 0.5 }));
  const P = immersive ? { draw: [0.02, 0.3], fill: [0.22, 0.42], ignite: [0.3, 0.55], emerge: [0.25, 0.75], split: [0.78, 1] } : { draw: [0, 0.32], fill: [0.22, 0.5], ignite: [0.25, 0.6], emerge: [2, 3], split: [0.62, 1] };

  function trainFor(W, H) {
    // a meshing gear train laid out for the screen shape; radius proportional to teeth so pitch matches
    const por = env.aspect === "portrait", uw = env.aspect === "ultrawide";
    const m = Math.min(W, H) * (por ? 0.0105 : 0.0078);
    const teeth = uw ? [18, 30, 14, 24, 36, 16, 26, 20, 32] : por ? [20, 32, 16, 26] : [20, 34, 16, 28, 22];
    const gears = []; let x = 0, y = 0, dir = 1, phase = 0;
    teeth.forEach((n, i) => {
      const r = (m * n) / 2;
      if (i) {
        const prev = gears[i - 1], d = prev.r + r;
        const ang = por ? (i % 2 ? 1.2 : 1.95) : (i % 2 ? -0.35 : 0.42);
        x = prev.x + Math.cos(ang) * d; y = prev.y + Math.sin(ang) * d;
        // mesh: a tooth of the previous gear on the centre line meets a gap of this one
        phase = ang + Math.PI + Math.PI / n - (prev.phase - ang) * prev.n / n;
      }
      gears.push({ x, y, r, n, dir, phase }); dir = -dir;
    });
    const xs = gears.map((g) => g.x), ys = gears.map((g) => g.y);
    const ox = W / 2 - (Math.min(...xs) + Math.max(...xs)) / 2, oy = H / 2 - (Math.min(...ys) + Math.max(...ys)) / 2;
    gears.forEach((g) => { g.x += ox; g.y += oy; });
    return gears;
  }
  let gears = null, gW = 0, gH = 0;
  function gearPath(g, a) {
    const p = new Path2D(), ro = g.r * 1.08, ri = g.r * 0.9;
    for (let i = 0; i < g.n; i++) { const t = a + (i / g.n) * Math.PI * 2, w = Math.PI / g.n;
      const pts = [[ri, t - w * 0.5], [ro, t - w * 0.28], [ro, t + w * 0.28], [ri, t + w * 0.5]];
      pts.forEach(([r, q], k) => { const X = g.x + Math.cos(q) * r, Y = g.y + Math.sin(q) * r; i === 0 && k === 0 ? p.moveTo(X, Y) : p.lineTo(X, Y); }); }
    p.closePath(); p.moveTo(g.x + g.r * 0.28, g.y); p.arc(g.x, g.y, g.r * 0.28, 0, Math.PI * 2, true);
    return p;
  }
  return {
    frame(p, tMs) {
      const W = env.w(), H = env.h(), uw = env.aspect === "ultrawide";
      if (!gears || gW !== W || gH !== H) { gears = trainFor(W, H); gW = W; gH = H; }
      const draw = seg(p, ...P.draw), fill = easeInOut(seg(p, ...P.fill)), ignite = easeOut(seg(p, ...P.ignite)), emerge = seg(p, ...P.emerge), split = easeIn(seg(p, ...P.split));
      ctx.clearRect(0, 0, W, H);
      // workshop emerging from shadow (Immersive): plate under a lifting darkness, then the video
      ctx.fillStyle = MIDNIGHT; ctx.fillRect(0, 0, W, H);
      if (immersive && env.plate) { ctx.save(); ctx.globalAlpha = emerge; if (uw) drawContain(ctx, env.plate, W, H, 1 + emerge * 0.08); else drawCover(ctx, env.plate, W, H, env.variant.focal || { x: 0.5, y: 0.5 }, 1 + emerge * 0.1); ctx.restore(); }
      const videoA = immersive && env.video ? seg(p, 0.3, 0.45) * (1 - seg(p, P.split[0] - 0.02, P.split[0] + 0.08)) : 0;
      mediaOpacity(env, videoA);
      if (videoA > 0) { ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0," + videoA + ")"; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      if (immersive) { ctx.fillStyle = "rgba(6,10,20," + (0.85 * (1 - emerge)) + ")"; ctx.fillRect(0, 0, W, H); }
      // the gear wall: in Immersive it frames the edges; in Expressive it fills the centre
      const shift = split * H * 0.62;
      const gearA = immersive ? 1 - seg(p, 0.42, 0.62) * 0.75 : 1;
      for (const g of gears) {
        const a = g.phase + g.dir * (tMs / 1000) * (6 / g.n) * (0.4 + fill);
        const up = g.y < H / 2 ? -1 : 1, off = up * shift;
        ctx.save(); ctx.translate(0, off); ctx.globalAlpha = gearA;
        const path = gearPath(g, a);
        if (fill > 0) { const gg = ctx.createRadialGradient(g.x - g.r * 0.3, g.y - g.r * 0.3, g.r * 0.1, g.x, g.y, g.r * 1.1); gg.addColorStop(0, "rgba(206,160,92," + fill + ")"); gg.addColorStop(1, "rgba(92,62,28," + fill + ")"); ctx.fillStyle = gg; ctx.fill(path, "evenodd"); }
        ctx.strokeStyle = "rgba(214,226,240," + (0.85 * (1 - fill * 0.7)) + ")"; ctx.lineWidth = Math.max(1, env.dpr);
        ctx.setLineDash([g.r * 14, g.r * 14]); ctx.lineDashOffset = g.r * 14 * (1 - draw); ctx.stroke(path); ctx.setLineDash([]);
        // drafting construction lines (pitch circle and centre cross), fading as the metal arrives
        ctx.strokeStyle = "rgba(214,226,240," + (0.35 * draw * (1 - fill)) + ")"; ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2 * draw); ctx.moveTo(g.x - g.r * 1.3, g.y); ctx.lineTo(g.x + g.r * 1.3, g.y); ctx.moveTo(g.x, g.y - g.r * 1.3); ctx.lineTo(g.x, g.y + g.r * 1.3); ctx.stroke();
        ctx.restore();
      }
      // molten seam along the split line
      if (molten && molten.draw(W, H, tMs / 1000, ignite * (1 - split * 0.6), 0.5)) { /* WebGL seam (worker or idle-compiled) */ }
      else if (ignite > 0) { const lg = ctx.createLinearGradient(0, H / 2 - 24 * env.dpr, 0, H / 2 + 24 * env.dpr); lg.addColorStop(0, "rgba(255,120,20,0)"); lg.addColorStop(0.5, "rgba(255,214,150," + ignite + ")"); lg.addColorStop(1, "rgba(255,120,20,0)"); ctx.fillStyle = lg; ctx.fillRect(0, H / 2 - 24 * env.dpr, W, 48 * env.dpr); }
      // sparse sparks rising from the seam
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const s of sparks) { const k = (p * s.v * 1.6 + s.t0) % 1; if (ignite < 0.3 || k > 0.7) continue; const x = (s.x + s.drift * k * 0.2) * W, y = H / 2 - k * H * 0.35 + k * k * H * 0.2; ctx.fillStyle = "rgba(255,210,140," + (1 - k / 0.7) + ")"; ctx.beginPath(); ctx.arc(x, y, 1.6 * env.dpr, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      // the shutter: the gap along the seam is cut through to the destination
      if (split > 0) { const g = shift * 1.15; ctx.save(); ctx.globalCompositeOperation = "destination-out"; ctx.fillRect(0, H / 2 - g, W, g * 2); ctx.restore(); }
    },
    dispose() { molten && molten.dispose(); ctx.clearRect(0, 0, env.w(), env.h()); },
  };
}
