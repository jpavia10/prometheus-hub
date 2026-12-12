/* Aetherium engine (Claude, 12 Dec 2026): the Hub's universal atmosphere. WebGL2, one HDR scene pass (shaders.js), GPU
   point sprites for fireworks and embers, a six-level bloom and a filmic finish. Guardrails:
   - quality governor: render scale and cloud steps follow the measured frame time (phones start lower);
   - pauses when the tab is hidden; a single still frame under reduced motion (no flashes, no particles moving);
   - flashes (lightning, explosions) are spaced at least a second apart, under the three-per-second photosensitivity limit;
   - no network, no storage: the page that hosts it decides what is saved (compositions.js).
   Usage: const a = createAetherium(canvas, { still, phone }); a.set(composition); a.maximal(true); a.boom(); a.destroy(). */
import { VERT, SCENE, PARTICLE_VERT, PARTICLE_FRAG, BRIGHT, DOWN, UP, COMPOSITE } from "./shaders.js";
import { maximalAt, LAYERS } from "./presets.js";

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => c.map((v) => Math.pow(v, 2.2));
const MAXP = 9000;

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("Aetherium shader: " + gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "aPos"); gl.bindAttribLocation(p, 0, "aP"); gl.bindAttribLocation(p, 1, "aC");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Aetherium link: " + gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

export function supported() {
  try { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch { return false; }
}

export function createAetherium(canvas, opts = {}) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "high-performance", preserveDrawingBuffer: !!opts.still });
  if (!gl) throw new Error("WebGL2 is not available");
  const half = !!gl.getExtension("EXT_color_buffer_float") || !!gl.getExtension("EXT_color_buffer_half_float");
  gl.getExtension("OES_texture_float_linear");
  const phone = opts.phone ?? Math.min(innerWidth, innerHeight) < 600;
  const still = !!opts.still || matchMedia("(prefers-reduced-motion: reduce)").matches;

  const scene = compile(gl, VERT, SCENE), parts = compile(gl, PARTICLE_VERT, PARTICLE_FRAG);
  const bright = compile(gl, VERT, BRIGHT), down = compile(gl, VERT, DOWN), up = compile(gl, VERT, UP), compo = compile(gl, VERT, COMPOSITE);

  const quad = gl.createVertexArray(); gl.bindVertexArray(quad);
  const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const pvao = gl.createVertexArray(); gl.bindVertexArray(pvao);
  const pData = new Float32Array(MAXP * 7);
  const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, pData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
  gl.bindVertexArray(null);

  const fmt = half ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const target = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt[0], w, h, 0, fmt[1], fmt[2], null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  };
  let rt = null, chain = [], W = 0, H = 0;
  const dpr = Math.min(devicePixelRatio || 1, phone ? 2 : 1.75);
  let scale = opts.scale ?? (phone ? .55 : .8), steps = phone ? .35 : .8;
  const free = (x) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); };
  function resize() {
    const cw = Math.max(2, Math.round(canvas.clientWidth * dpr)), ch = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const w = Math.max(2, Math.round(cw * scale)), h = Math.max(2, Math.round(ch * scale));
    if (rt && rt.w === w && rt.h === h) return;
    if (rt) { free(rt); chain.forEach(free); }
    rt = target(w, h); chain = [];
    let bw = w, bh = h;
    for (let i = 0; i < 6; i++) { bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1); chain.push(target(bw, bh)); }
    W = w; H = h;
  }

  // ---- state ----
  let comp = null, maximal = false, t = opts.t ?? 0, last = 0, raf = 0, running = false, ptr = [.5, .5, 0];
  let audio = [0, 0, 0, 0], flash = 0, nextFlash = 3, bolt = [.5, 0], boomState = [.5, .55, 99, 0], nextBoom = 6, lastFlashAt = -9;
  const particles = []; let fwClock = 0, emberClock = 0; let ev = {};
  const rnd = Math.random;

  function current() { return maximal ? maximalAt(t) : comp; }

  // ---- fireworks and embers (CPU), drawn as additive points ----
  function shell(c) {
    const pal = c.palette.slice(2).map(hex).map(lin);
    const x = .15 + rnd() * .7, apex = .55 + rnd() * .3, kind = ["peony", "ring", "willow", "crossette", "palm"][Math.floor(rnd() * 5)];
    particles.push({ x, y: .12, vx: (rnd() - .5) * .04, vy: Math.sqrt(2 * .35 * (apex - .12)), g: .35, drag: .2, life: 9, age: 0, size: 3.2, col: [1.6, 1.3, 1], trail: 1, shell: { apex, kind, col: pal[Math.floor(rnd() * pal.length)].map((v) => v * 6 + .2), col2: pal[Math.floor(rnd() * pal.length)].map((v) => v * 5 + .2) } });
  }
  function burst(p) {
    const s = p.shell, n = s.kind === "willow" ? 140 : s.kind === "ring" ? 90 : 170, sp = s.kind === "palm" ? .26 : .2 + rnd() * .06;
    for (let i = 0; i < n && particles.length < MAXP / 4; i++) {
      let a = rnd() * Math.PI * 2, r = s.kind === "ring" ? 1 : Math.cbrt(rnd()), vz = rnd() * 2 - 1;
      if (s.kind === "ring") vz = 0;
      const k = Math.sqrt(1 - vz * vz) * r * sp;
      particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * k * (H / Math.max(1, W)), vy: Math.sin(a) * k + (s.kind === "palm" ? .04 : 0), g: s.kind === "willow" ? .05 : .09, drag: s.kind === "willow" ? 1.6 : .9,
        life: s.kind === "willow" ? 3.6 + rnd() : 1.6 + rnd() * .9, age: 0, size: s.kind === "willow" ? 2.2 : 2.8, col: (i & 1 ? s.col : s.col2), flicker: rnd() < .4, split: s.kind === "crossette" && i % 9 === 0 });
    }
    flashLight(.25); ev.burst = true;
  }
  function emberSpawn(c) {
    const pal = lin(hex(c.palette[2]));
    particles.push({ x: rnd(), y: -.02, vx: (rnd() - .5) * .01, vy: .04 + rnd() * .06, g: -.004, drag: .3, life: 6 + rnd() * 5, age: 0, size: 1.6 + rnd() * 2.2, col: pal.map((v) => v * 4 + .3), ember: true, ph: rnd() * 9 });
  }
  function step(dt, c, spawn = !still) {
    const L = c.layers;
    if (spawn) {
      fwClock += dt * L.fireworks * (1 + audio[1] * 2) * (maximal ? 1.4 : 1);
      while (fwClock > .9) { fwClock -= .9 + rnd() * .6; shell(c); }
      emberClock += dt * L.embers * 28;
      while (emberClock > 1) { emberClock -= 1; if (particles.length < MAXP / 4) emberSpawn(c); }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.age += dt;
      if (p.ember) { p.vx += Math.sin(t * 1.3 + p.ph + p.y * 9) * .004 * dt * 60 * .016 + (c.motion.wind * .006) * dt; }
      p.vy -= p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d;
      p.px = p.x; p.py = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.shell && (p.vy <= 0 || p.y >= p.shell.apex)) { burst(p); particles.splice(i, 1); continue; }
      if (p.split && p.age > .7) { p.split = false; for (let k = 0; k < 4; k++) particles.push({ ...p, vx: Math.cos(k * 1.57) * .08, vy: Math.sin(k * 1.57) * .08, age: 0, life: .9, size: 2, split: false }); }
      if (p.age > p.life || p.y < -.05) particles.splice(i, 1);
    }
  }
  function writeParticles() {
    let n = 0; const asp = W / H;
    for (const p of particles) {
      const k = 1 - p.age / p.life, fl = p.flicker ? (Math.sin(p.age * 60 + p.x * 99) > 0 ? 1 : .25) : 1;
      const a = (p.ember ? Math.sin(Math.min(1, p.age / 1.2) * 1.57) * k : Math.pow(k, 1.4)) * fl;
      const trail = p.shell ? 6 : p.ember ? 1 : 4;
      for (let j = 0; j < trail && n < MAXP; j++) {
        const tt = j * .016 * (p.shell ? 2.5 : 1.6);
        const o = n * 7; pData[o] = p.x - p.vx * tt; pData[o + 1] = p.y - p.vy * tt;
        pData[o + 2] = p.size * (1 - j / (trail + 1)) * (H / 700 + .6); pData[o + 3] = a * (1 - j / trail) * (j ? .55 : 1);
        pData[o + 4] = p.col[0]; pData[o + 5] = p.col[1]; pData[o + 6] = p.col[2]; n++;
      }
    }
    return n;
  }
  function flashLight(v) { flash = Math.max(flash, v); }

  // ---- frame ----
  function draw(dt) {
    const c = current(); if (!c) return;
    const L = c.layers, speed = c.motion.speed;
    if (!still) t += dt * speed;
    // lightning and explosions, spaced at least a second apart
    if (!still && L.lightning > .01) { nextFlash -= dt; if (nextFlash <= 0 && t - lastFlashAt > 1.1) { bolt = [.15 + rnd() * .7, rnd() * 100]; flash = 1; lastFlashAt = t; ev.flash = true; nextFlash = (maximal ? 2.5 : 4) + rnd() * 6 / Math.max(.3, L.lightning); } }
    if (!still && L.explosion > .01) { nextBoom -= dt; if (nextBoom <= 0 && t - lastFlashAt > 1.1) { boomNow(.3 + rnd() * .4, .45 + rnd() * .2); nextBoom = 7 + rnd() * 6; } }
    flash = still ? 0 : Math.max(0, flash - dt * 2.4);
    boomState[2] += dt;
    step(still ? 0 : dt, c);
    resize();
    const pal = c.palette.map(hex).map(lin);
    const el = c.sun[0] * Math.PI / 180, az = c.sun[1] * Math.PI / 180;
    // scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.f); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
    gl.useProgram(scene.p); const u = scene.u;
    gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uT, t); gl.uniform1f(u.uSeed, c.seed ?? 7); gl.uniform1f(u.uQ, steps);
    gl.uniform3fv(u.uTop, pal[0]); gl.uniform3fv(u.uHor, pal[1]); gl.uniform3fv(u.uAccA, pal[2]); gl.uniform3fv(u.uAccB, pal[3]); gl.uniform3fv(u.uSunCol, pal[4].map((v) => v * (c.sun[0] > 0 ? 2.2 : .9)));
    gl.uniform3f(u.uSun, Math.sin(az - Math.PI) * Math.cos(el), Math.sin(el), Math.cos(az - Math.PI) * Math.cos(el));   // azimuth 180 = straight ahead
    gl.uniform4f(u.uW0, L.sky, L.stars, L.nebula, L.aurora); gl.uniform4f(u.uW1, L.clouds, L.rain, L.snow, L.fog);
    gl.uniform4f(u.uW2, L.godrays, L.fractal, L.portal, L.meteors); gl.uniform4f(u.uW3, L.energy, L.lightning, L.explosion, L.land);
    gl.uniform4fv(u.uAudio, audio); gl.uniform3fv(u.uPtr, ptr); gl.uniform1f(u.uFlash, flash); gl.uniform2fv(u.uBoltX, bolt);
    gl.uniform4fv(u.uBoom, boomState); gl.uniform1f(u.uWind, c.motion.wind);
    gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // particles
    const n = writeParticles();
    if (n) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(parts.p); gl.uniform2f(parts.u.uRes, W, H); gl.uniform1f(parts.u.uDpr, dpr * scale);
      gl.bindVertexArray(pvao); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pData, 0, n * 7);
      gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(quad);
    // bloom
    gl.useProgram(bright.p); gl.bindFramebuffer(gl.FRAMEBUFFER, chain[0].f); gl.viewport(0, 0, chain[0].w, chain[0].h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt.t); gl.uniform1i(bright.u.uTex, 0); gl.uniform1f(bright.u.uThresh, .9);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(down.p); gl.uniform1i(down.u.uTex, 0);
    for (let i = 1; i < chain.length; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, chain[i].f); gl.viewport(0, 0, chain[i].w, chain[i].h);
      gl.bindTexture(gl.TEXTURE_2D, chain[i - 1].t); gl.uniform2f(down.u.uTexel, 1 / chain[i - 1].w, 1 / chain[i - 1].h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.useProgram(up.p); gl.uniform1i(up.u.uTex, 0); gl.uniform1f(up.u.uMix, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = chain.length - 1; i > 0; i--) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, chain[i - 1].f); gl.viewport(0, 0, chain[i - 1].w, chain[i - 1].h);
      gl.bindTexture(gl.TEXTURE_2D, chain[i].t); gl.uniform2f(up.u.uTexel, 1 / chain[i].w, 1 / chain[i].h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    // composite to screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(compo.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt.t); gl.uniform1i(compo.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, chain[0].t); gl.uniform1i(compo.u.uBloom, 1);
    const fx = c.fx;
    gl.uniform1f(compo.u.uExposure, fx.exposure * (1 - Math.min(.25, flash * L.lightning * .15))); gl.uniform1f(compo.u.uBloomAmt, fx.bloom * .35 * (1 + audio[0] * .6));
    gl.uniform1f(compo.u.uAberr, fx.aberration); gl.uniform1f(compo.u.uGrain, fx.grain); gl.uniform1f(compo.u.uVig, fx.vignette); gl.uniform1f(compo.u.uT, t);
    gl.uniform2f(compo.u.uRes, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }
  function boomNow(x = .5, y = .55) { boomState = [x, y, 0, 1]; ev.boom = true; if (!still) { flashLight(.4); lastFlashAt = t; } }

  // ---- loop and governor ----
  let acc = 0, frames = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    const before = performance.now(); draw(dt); const cost = performance.now() - before;
    acc += dt; frames++;
    if (acc > 1.5) {
      const ms = acc / frames * 1000; acc = 0; frames = 0;
      const max = phone ? .7 : 1;
      if (ms > 22 && scale > .35) { scale = Math.max(.35, scale - .1); steps = Math.max(0, steps - .2); }
      else if (ms < 13 && cost < 8 && scale < max) { scale = Math.min(max, scale + .05); steps = Math.min(1, steps + .1); }
    }
  }
  const onVis = () => { if (document.hidden) stop(); else if (!still) start(); };
  document.addEventListener("visibilitychange", onVis);
  function start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  // warm up so a still frame (and the first moving one) already shows a developed sky: particles in flight, clouds formed
  function warm(seconds) { const c = current(); if (!c) return; for (let i = 0; i < seconds * 30; i++) step(1 / 30, c, true); }

  return {
    set(c) { comp = c; },
    maximal(on) { maximal = !!on; },
    get maximalOn() { return maximal; },
    act() { return maximal ? maximalAt(t) : null; },
    boom(x, y) { boomNow(x, y); },
    fireworks(k = 3) { const c = current(); for (let i = 0; i < k; i++) shell(c); },
    pointer(x, y, down) { ptr = [x, y, down ? 1 : 0]; },
    audio(a) { audio = a; },
    events() { const e = ev; ev = {}; return e; },
    current,
    time(v) { if (v != null) t = v; return t; },
    stillFrame(at, opts2 = {}) {
      t = at; const c = current(); if (!c) return;
      resize();
      if (opts2.particles !== false) for (let i = 0; i < 150; i++) { if (c.layers.fireworks > .05 && i % 22 === 0) shell(c); step(1 / 30, c, true); }
      if (opts2.flash) { flash = .8; bolt = [.62, 4]; }
      if (opts2.boom) { boomState = [.5, .55, opts2.boom, 1]; }
      draw(0);
    },
    warm,
    start, stop,
    get quality() { return { scale, steps, particles: particles.length, hdr: half }; },
    destroy() { stop(); document.removeEventListener("visibilitychange", onVis); const lose = gl.getExtension("WEBGL_lose_context"); lose && lose.loseContext(); },
    layers: LAYERS,
  };
}
