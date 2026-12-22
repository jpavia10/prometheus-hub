/* Artemis's scene (22 Dec 2026): the painted dog in the archway is alive, in the painter's own brushwork. It breathes and blinks; its head and
   ears follow a finger; stroke it and it leans into your hand and its tail sweeps the ground. The ball beside it can be thrown: it flies, bounces,
   rolls and comes to rest, and the dog watches every bit of it. Birds cross the painted sky behind the leaves. The dog is five pieces of the
   painting (dog-*.webp) over a yard painted in behind them (yard.webp), so nothing of it is redrawn; the ball and the birds are the only
   new things. Placed by kit/place.js: S.at. Small movements, on purpose. */
(function () {
  "use strict";
  const R = window.ARTEMIS_ROOM; if (!R) return;
  const W = 1080, H = 1935, SRC = { yard: "yard.webp", body: "dog-body.webp", head: "dog-head.webp", ear: "dog-ear.webp", tail: "dog-tail.webp" }, IM = {}; let PL = null, loaded = 0, ball = null, fix = null;
  for (const k in SRC) { const i = new Image(); i.onload = () => { IM[k] = i; if (++loaded === 5 && PL && PL.scene) PL.scene.refresh(); }; i.src = SRC[k]; }
  const NECK = [540, 1140], EAR = [519, 1086], TAIL = [404, 1366], ground = { left: 112, right: 694, far: 1224, near: 1486 }, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  /* what the dog is doing: angles in radians, each a spring */
  const spring = (k, d) => ({ x: 0, v: 0, to(t, dt) { const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((t - this.x) * k - this.v * d) * h; this.x += this.v * h; } return this.x; } });
  const nod = spring(46, 9.5), shift = spring(40, 10), earA = spring(90, 8.5); let joy = 0, wagT = 0, blink = 0, nextBlink = 2.4, pet = null, look = null, lookT = 0, played = 0, told = false, tilt = 0, tiltT = 6, sniff = 0, eyes = 0;
  const birds = []; let nextBird = 3.5;
  const scale = (y) => clamp((y - 1010) / 430, 0.45, 1.12);
  function toss() { return { x: 632, y: 1434, z: 0, vx: 0, vy: 0, vz: 0, roll: 0.4, held: false, still: 0, r: 17 }; } ball = toss();
  const seen = () => { const s = scale(ball.y); return [ball.x, ball.y - (ball.z + ball.r) * s, ball.r * s]; };

  /* the painting's own scale at the dog: one rigid frame, so its pieces never slide against each other */
  let F = null; const frame = (S) => { const b = S.at(500 / W, 1376 / H), k = b[2] / W; F = { x: b[0] - 500 * k, y: b[1] - 1376 * k, k }; }, X = (x) => F.x + x * F.k, Y = (y) => F.y + y * F.k, back = (x, y) => [(x - F.x) / F.k, (y - F.y) / F.k];
  const onDog = (u, v) => (u > 470 && u < 622 && v > 1056 && v < 1180) || (v >= 1160 && v < 1392 && u > 398 + (1392 - v) * 0.36 - 14 && u < 600), onBall = (u, v) => { const [x, y, r] = seen(); return Math.hypot(u - x, v - y) < Math.max(r * 1.9, 46); };

  function physics(dt) {
    const b = ball; if (b.held) return; const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = 0; i < n; i++) {
      b.vz -= 1500 * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.roll += b.vx * h / (b.r * scale(b.y));
      if (b.z <= 0) { b.z = 0; if (b.vz < -70) { b.vz *= -0.52; b.vx *= 0.8; b.vy *= 0.8; } else { b.vz = 0; const f = Math.exp(-h * 1.5); b.vx *= f; b.vy *= f; if (Math.hypot(b.vx, b.vy) < 7) b.vx = b.vy = 0; } }
      if (b.y < ground.far) { b.y = ground.far; b.vy = Math.abs(b.vy) * 0.5; } if (b.y > ground.near) { b.y = ground.near; b.vy = -Math.abs(b.vy) * 0.4; }
      const wall = b.y > 1196 && b.y < 1470 ? ground.right : 900; if (b.x > wall - b.r) { b.x = wall - b.r; b.vx = -Math.abs(b.vx) * 0.55; } if (b.x < ground.left + b.r) { b.x = ground.left + b.r; b.vx = Math.abs(b.vx) * 0.55; }
      /* the dog's own feet */
      if (b.z < 50 && b.y > 1352 && b.y < 1398 && b.x > 392 - b.r && b.x < 592 + b.r) { if (Math.abs(b.vx) > Math.abs(b.vy)) { b.x = b.vx > 0 ? 391 - b.r : 593 + b.r; b.vx *= -0.45; } else { b.y = b.vy > 0 ? 1351 : 1399; b.vy *= -0.45; } if (b.x > 380 && b.x < 604 && b.y > 1352 && b.y < 1398) b.y = 1399; joy = Math.min(1, joy + 0.15); }
    }
    b.still = b.vx || b.vy || b.vz || b.z ? 0 : b.still + dt;
  }

  /* leather, stitched, with the light of the yard on it: from behind and to the left */
  function drawBall(g, k) {
    const [bx, by, br] = seen(), x = X(bx), y = Y(by), r = br * k, s = scale(ball.y), gy = Y(ball.y), lift = clamp(ball.z / 240, 0, 1);
    g.save(); g.translate(x + (6 + ball.z * 0.34) * s * k, gy - 1 * k); g.scale(1, 0.26); const sh = g.createRadialGradient(0, 0, 0, 0, 0, r * (1.5 + lift)); sh.addColorStop(0, `rgba(48,28,14,${0.62 * (1 - lift * 0.72)})`); sh.addColorStop(0.6, `rgba(48,28,14,${0.3 * (1 - lift * 0.72)})`); sh.addColorStop(1, "rgba(48,28,14,0)"); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, r * (1.5 + lift), 0, 7); g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); const b = g.createRadialGradient(x - r * 0.42, y - r * 0.52, r * 0.1, x, y, r * 1.12); b.addColorStop(0, "#e3a268"); b.addColorStop(0.28, "#b8663a"); b.addColorStop(0.72, "#7d3a20"); b.addColorStop(1, "#46200f"); g.fillStyle = b; g.fill(); g.clip();
    g.translate(x, y); g.rotate(ball.roll); g.strokeStyle = "rgba(58,24,10,.75)"; g.lineWidth = Math.max(0.8, r * 0.09); for (const q of [-0.62, 0.62]) { g.beginPath(); g.ellipse(q * r * 1.5, 0, r * 0.92, r * 1.12, 0, 0, 7); g.stroke(); } g.strokeStyle = "rgba(246,218,170,.55)"; g.lineWidth = Math.max(0.5, r * 0.05); for (const q of [-1, 1]) for (let i = -3; i <= 3; i++) { const a = i * 0.27, px = q * r * (0.93 - 0.92 * Math.cos(a)) * 1 + q * r * 0.02, py = Math.sin(a) * r * 1.12; g.beginPath(); g.moveTo(px - r * 0.07, py); g.lineTo(px + r * 0.07, py); g.stroke(); }
    g.restore(); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const e = g.createLinearGradient(x - r, y - r, x + r * 0.7, y + r); e.addColorStop(0, "rgba(255,226,170,.34)"); e.addColorStop(0.4, "rgba(255,226,170,0)"); e.addColorStop(0.7, "rgba(40,16,6,0)"); e.addColorStop(1, "rgba(40,16,6,.5)"); g.fillStyle = e; g.fillRect(x - r, y - r, r * 2, r * 2); g.strokeStyle = "rgba(255,190,120,.4)"; g.lineWidth = r * 0.1; g.beginPath(); g.arc(x, y, r * 0.97, 0.2, 1.5); g.stroke(); g.restore();
  }

  /* where a bird can be seen: the open sky between the arch, the leaves and the tower */
  const sky = (x, y) => { const a = clamp((x - 128) / 70, 0, 1), top = y > 250 + Math.max(0, 330 - x) * 0.9 ? 1 : 0, leaves = x > 430 && y < 640 ? clamp((470 - x) / 40, 0, 1) : 1, low = clamp((640 - y) / 60, 0, 1), tower = x > 420 ? clamp((452 - x) / 30, 0, 1) : 1; return a * top * leaves * low * tower; };
  function flock(t) { const big = Math.random() < 0.34, n = big ? 1 : 3 + Math.floor(Math.random() * 4), dir = Math.random() < 0.72 ? 1 : -1, y = 400 + Math.random() * 150, v = (big ? 15 : 27) * dir; for (let i = 0; i < n; i++) birds.push({ x: (dir > 0 ? 96 : 480) - dir * i * (17 + Math.random() * 12), y: y + (i % 2 ? 1 : -1) * i * 6 + Math.random() * 7, v: v * (0.95 + Math.random() * 0.1), s: big ? 12 : 5 + Math.random() * 1.6, p: Math.random() * 6, f: big ? 0 : 8 + Math.random() * 2, t }); }
  function drawBirds(g, S, dt) {
    for (const b of birds) { b.x += b.v * dt; const y = b.y + Math.sin((S.t - b.t) * (b.f ? 0.7 : 0.32) + b.p) * (b.f ? 4 : 12), a = sky(b.x, y); if (a <= 0.01) continue; const q = S.at(b.x / W, y / H), k = S.per(1 / W) * b.s, flap = b.f ? Math.sin(S.t * b.f + b.p) * (Math.sin(S.t * 0.8 + b.p) > -0.35 ? 1 : 0.12) : 0.16 + Math.sin(S.t * 0.6 + b.p) * 0.07, d = Math.sign(b.v); g.save(); g.translate(q[0], q[1]); g.rotate(d * (b.f ? 0.05 : Math.sin(S.t * 0.32 + b.p) * 0.12)); g.globalAlpha *= a * (b.f ? 0.62 : 0.72); g.fillStyle = "#3d4658"; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-d * 0.5 * k * 0.3, -0.05 * k); g.quadraticCurveTo(s * k * 0.55, -flap * k * 0.75 - k * 0.2, s * k * 1.12, -flap * k * 0.95 + k * 0.05); g.quadraticCurveTo(s * k * 0.55, -flap * k * 0.42 + k * 0.06, 0, k * 0.16); g.closePath(); g.fill(); } g.beginPath(); g.ellipse(0, 0.03 * k, k * 0.28, k * 0.1, 0, 0, 7); g.fill(); g.restore(); }
    for (let i = birds.length - 1; i >= 0; i--) if (birds[i].x < 40 || birds[i].x > 560) birds.splice(i, 1);
  }

  const piece = (g, n, x, y, w, h) => g.drawImage(IM[n], X(x), Y(y), w * F.k, h * F.k);
  PL = R.place({
    label: "A dog sitting in an archway with a ball beside it: stroke the dog, or throw the ball",
    init(S) { frame(S); },
    grab(x, y, S) { frame(S); const [u, v] = back(x, y); return onBall(u, v) || onDog(u, v); },
    press(x, y, S) { frame(S); const [u, v] = back(x, y); look = [u, v]; lookT = 3; if (onBall(u, v)) { ball.held = true; ball.vx = ball.vy = ball.vz = 0; ball.trail = [[performance.now(), u, v]]; } else if (onDog(u, v)) { pet = [u, v]; joy = Math.min(1, joy + 0.25); } },
    hover(x, y) { if (F) { look = back(x, y); lookT = 2.2; } },
    drag(x, y, dx, dy, S, held) {
      const [u, v] = back(x, y); look = [u, v]; lookT = 3; if (!held) return;
      if (ball.held) { const s = scale(ball.y); ball.x = clamp(u, 130, 690); ball.y = clamp(v > 1470 ? 1470 : Math.max(ball.y, 1405), 1405, 1478); ball.z = Math.max(0, (ball.y - v) / s - ball.r); ball.trail.push([performance.now(), u, v]); while (ball.trail.length > 6) ball.trail.shift(); }
      else if (pet) { pet = [u, v]; if (onDog(u, v)) { joy = Math.min(1, joy + Math.hypot(dx, dy) * 0.012); played += 0.02; } }
    },
    release() {
      if (ball.held) { ball.held = false; const t = ball.trail || [], a = t[0], b = t[t.length - 1], dt = a && b ? Math.max(0.03, (b[0] - a[0]) / 1000) : 1, vx = a ? (b[1] - a[1]) / dt : 0, vy = a ? (b[2] - a[2]) / dt : 0; if (performance.now() - (b ? b[0] : 0) < 120) { ball.vx = clamp(vx * 0.62, -780, 780); ball.vy = clamp(vy * 0.3, -330, 240); ball.vz = clamp(-vy * 0.62, 0, 830); } played += 0.5; joy = Math.min(1, joy + 0.3); if (played > 0.4 && !told) { told = true; R.played(); } }
      if (pet && played > 0.35 && !told) { told = true; R.played(); } pet = null;
    },
    tap(x, y, S) { const [u, v] = back(x, y); if (onBall(u, v)) { ball.vx = (Math.random() - 0.35) * -330; ball.vy = -60 - Math.random() * 90; ball.vz = 560; joy = Math.min(1, joy + 0.3); if (S.still) { ball.x = 610; ball.vz = ball.vx = ball.vy = 0; } } else if (onDog(u, v)) { joy = 1; blink = 0.26; } },
    draw(g, S) {
      if (loaded < 5) return; frame(S); const dt = S.still ? 0 : S.dt || 0.016, t = S.t, k = F.k; if (!S.still) physics(dt);
      nextBird -= dt; if (nextBird < 0 && birds.length < 3) { flock(t); nextBird = 11 + Math.random() * 12; } if (S.still && !birds.length) { flock(0); birds.forEach((b, i) => { b.x = 210 + i * 26; b.y = 470 + (i % 2) * 9; b.s = 5.6; b.f = 8; }); birds.splice(5); } drawBirds(g, S, dt);

      /* what it is looking at: the ball while it moves or is held, then a finger, then whatever is out there */
      const moving = ball.held || ball.still < 1.3, tgt = moving ? seen() : lookT > 0 && look ? look : ball.still < 7 ? seen() : null; lookT -= dt; joy = Math.max(0, joy - dt * (moving || pet ? 0.05 : 0.2)); tiltT -= dt; if (tiltT < 0) { tilt = tilt ? 0 : (Math.random() - 0.5) * 0.1; tiltT = tilt ? 1.6 : 6 + Math.random() * 7; }
      let want = tilt, sx = 0; if (tgt) { const dx = tgt[0] - 585, dy = tgt[1] - 1104, a = Math.atan2(dy, Math.max(60, dx)); want = clamp((a + 0.16) * 0.3, -0.13, 0.27); if (dx < -40) want = clamp(-0.05 + dy * 0.0004, -0.11, 0.09); sx = clamp(dx * 0.008, -2.4, 2.6); }
      if (pet && onDog(...pet)) { want = pet[1] < 1100 ? 0.05 : -0.07; want += clamp((pet[0] - 540) * 0.0007, -0.05, 0.05); sx = clamp((pet[0] - 540) * 0.03, -2.6, 2.6); }
      if (fix) { want = nod.x = fix.nod || 0; nod.v = 0; joy = fix.joy || 0; } const breath = Math.sin(t * (1.9 + joy * 1.6)), A = S.still ? 0.03 : nod.to(want, dt), dxH = S.still ? 0 : shift.to(sx, dt), perk = S.still ? 0 : fix ? fix.ear || 0 : earA.to((moving ? -0.13 : 0) + (pet ? 0.12 : 0) - nod.v * 0.045 + Math.sin(t * 0.7) * 0.012, dt);
      wagT += dt * (5 + joy * 9); const wag = fix && fix.wag != null ? fix.wag : Math.sin(wagT) * (0.05 + joy * 0.95), pantY = joy > 0.55 ? Math.sin(t * 13) * 0.5 : 0;

      piece(g, "yard", 280, 1040, 380, 380); const front = ball.y > 1386, inair = ball.held; if (!front && !inair) drawBall(g, k);
      /* the tail, bending more toward its tip as it sweeps over the ground */
      { const n = 32, w = 128 / n, sh = g.createRadialGradient(0, 0, 0, 0, 0, 1); sh.addColorStop(0, "rgba(70,44,26,.5)"); sh.addColorStop(1, "rgba(70,44,26,0)"); g.save(); g.translate(X(346), Y(1383 + Math.max(0, wag) * 6)); g.scale(54 * k, 6.5 * k); g.fillStyle = sh; g.fillRect(-1, -1, 2, 2); g.restore(); for (let i = 0; i < n; i++) { const x = 296 + i * w, q = Math.pow(clamp((TAIL[0] - x - w / 2) / 106, 0, 1), 1.35), y = q * wag * 13 - q * joy * 3.4, sc = 1 + q * wag * 0.09; g.drawImage(IM.tail, i * w, 0, w + 0.6, 48, X(x + q * Math.abs(wag) * 5), Y(1368 + (1344 - 1368) * sc + y), (w + 0.9) * k, 48 * sc * k); } }
      /* the body, breathing from the ground up */
      { const s = 1.004 + breath * 0.0038 + joy * 0.001, w = 220 * s, h = 298 * (1.003 + breath * 0.0026); g.drawImage(IM.body, X(502 - (502 - 392) * s), Y(1386 - (1386 - 1096) * (h / 298)), w * k, h * k); }
      /* the head turns on the neck; the ear hangs from it and comes after */
      g.save(); g.translate(X(NECK[0] + dxH), Y(NECK[1] - breath * 0.7 + pantY)); g.rotate(A); g.scale(k, k); g.translate(-NECK[0], -NECK[1]); g.drawImage(IM.head, 470, 1056, 154, 120);
      nextBlink -= dt; if (nextBlink < 0) { blink = 0.15; nextBlink = 2.2 + Math.random() * 4.4; } blink = Math.max(0, blink - dt); eyes += ((pet && joy > 0.5 ? 0.8 : 0) - eyes) * Math.min(1, dt * 7); const shut = Math.max(blink > 0 ? Math.sin(clamp(blink / 0.15, 0, 1) * Math.PI) : 0, eyes);
      if (shut > 0.05) { g.save(); g.translate(557.5, 1091.5); g.rotate(0.12); g.beginPath(); g.ellipse(0, 0, 7, 5, 0, 0, 7); g.clip(); g.fillStyle = "#6d4022"; g.fillRect(-8, -6, 16, 11.4 * shut); g.strokeStyle = "rgba(30,14,6,.85)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-6.4, -5.4 + 10.6 * shut); g.quadraticCurveTo(0, -3.4 + 10.8 * shut, 6.4, -5.6 + 10.6 * shut); g.stroke(); g.restore(); }
      g.translate(EAR[0], EAR[1]); g.rotate(perk); g.scale(1, 1 + perk * 0.25); g.translate(-EAR[0], -EAR[1]); g.drawImage(IM.ear, 476, 1072, 76, 100); g.restore();
      if (front || inair) drawBall(g, k);
    }
  });
  R.dog = { get ball() { return ball; }, get joy() { return joy; }, get nod() { return nod.x; }, birds, at: (x, y) => [X(x), Y(y)], hold(o) { fix = o || null; } };      /* hold: keep it in one pose, to look at it */
})();
