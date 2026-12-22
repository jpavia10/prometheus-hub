/* Archimedes · the physics behind the models you can play with (21 Dec 2026). Pure: no DOM, no storage. window.ARCHIMEDES_PHYSICS in the
   page; require() in Node; proofs/unit/archimedes-physics.test.mjs checks it against what is known. SI units unless a name says otherwise.
   What each part stands on:
   pendulum   θ'' = -(g/L) sin θ - c θ'; exact period 2π√(L/g) / agm(1, cos(θ0/2)) (Gauss's arithmetic-geometric mean).
   row        lengths chosen so that pendulum k makes N+k whole swings in the same minute, so all meet again at the end of it.
   floating   a block sinks until the water it pushes aside weighs what it weighs: depth/side = density/water.
   crown      equal weights in air pull unequally in water when their volumes differ (gold 19.30, silver 10.49 g/cm³).
   gears      touching teeth pass one for one: turns × teeth is the same for every wheel, and neighbours turn opposite ways.
   tackle     one rope, n parts carrying the block: pull = weight / n, rope drawn = n × lift (no friction).
   throw      constant g; with air, a drag of k|v|v per kilogram, stepped with RK4.
   moon       the Sun's and Moon's ecliptic longitudes from their main terms (Meeus, Astronomical Algorithms, ch. 25 and 47, shortened).
   outflow    Torricelli: speed √(2gh) through a sharp-edged hole that passes 0.62 of it; vessels whose radius goes as height^p.
   tank       the wave equation on a grid (leapfrog), edges that reflect or soak up. */
(function (root, factory) { const api = factory(); if (typeof module === "object" && module.exports) module.exports = api; else root.ARCHIMEDES_PHYSICS = api; })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const G = 9.81, TAU = Math.PI * 2, RAD = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const GRAVITY = { earth: 9.81, moon: 1.62, mars: 3.73 };                       // m/s² at the surface: NASA planetary fact sheets (3.73 Mars, 1.62 Moon)
  const agm = (a, b) => { for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15 * a; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return a; };

  /* ---------- pendulum ---------- */
  const period = (L, th0 = 0, g = G) => TAU * Math.sqrt(L / g) / agm(1, Math.cos(th0 / 2));
  const lengthFor = (T, g = G) => g * (T / TAU) ** 2;                             // small swings
  function swing(s, o, dt) {                                                      // s: { th, w } -> the same, dt later (RK4)
    const k = (o.g || G) / o.L, c = o.c || 0, a = (th, w) => -k * Math.sin(th) - c * w;
    const k1t = s.w, k1w = a(s.th, s.w), k2t = s.w + k1w * dt / 2, k2w = a(s.th + k1t * dt / 2, s.w + k1w * dt / 2), k3t = s.w + k2w * dt / 2, k3w = a(s.th + k2t * dt / 2, s.w + k2w * dt / 2), k4t = s.w + k3w * dt, k4w = a(s.th + k3t * dt, s.w + k3w * dt);
    return { th: s.th + dt / 6 * (k1t + 2 * k2t + 2 * k3t + k4t), w: s.w + dt / 6 * (k1w + 2 * k2w + 2 * k3w + k4w) };
  }
  const swingEnergy = (s, o) => 0.5 * (o.L * s.w) ** 2 + (o.g || G) * o.L * (1 - Math.cos(s.th));   // J per kg
  const row = (n = 15, first = 51, T = 60, g = G) => Array.from({ length: n }, (_, k) => { const p = T / (first + k); return { swings: first + k, period: p, L: lengthFor(p, g) }; });

  /* ---------- floating ---------- */
  const DENSITY = { cork: 240, pine: 500, oak: 750, ice: 917, marble: 2700, bronze: 8800 };       // kg/m³, usual handbook values
  const WATER = { fresh: 1000, sea: 1025, deadsea: 1240 };                                         // kg/m³
  const sunk = (rho, water = 1000) => Math.min(1, rho / water);
  function bob(s, o, dt) {                                                        // s: { z: depth of the block's foot below the surface, v }; o: { a: side, rho, water, floor }
    const { a, rho, water } = o, m = rho * a ** 3, n = 4; let { z, v } = s; dt /= n;
    for (let i = 0; i < n; i++) { const d = clamp(z, 0, a), wet = d / a, f = m * G - water * G * a * a * d - water * a * a * wet * (0.55 * v * Math.abs(v) + 1.1 * v * Math.sqrt(a)); v += f / (m + 0.5 * water * a * a * d) * dt; z += v * dt; if (o.floor && z > o.floor) { z = o.floor; v = Math.min(0, -v * 0.15); } }
    return { z, v };
  }

  /* ---------- the crown ---------- */
  const GOLD = 19.30, SILVER = 10.49;                                             // g/cm³ at 20 °C (CRC Handbook)
  function crown(mass, silver, sub = 1) {                                          // grams, the part of it that is silver (by weight), how much of both is under water
    const v = mass * (silver / SILVER + (1 - silver) / GOLD), vg = mass / GOLD, inWater = mass - v * sub, gold = mass - vg * sub;
    return { volume: v, goldVolume: vg, crown: inWater, gold, light: gold - inWater, density: mass / v };
  }
  const silverIn = (density) => (1 / density - 1 / GOLD) / (1 / SILVER - 1 / GOLD);

  /* ---------- gears ---------- */
  const train = (teeth, turnsOfFirst = 1) => teeth.map((z, i) => turnsOfFirst * teeth[0] / z * (i % 2 ? -1 : 1));
  function mesh(teeth, centres, a0) {                                             // the angle of each wheel so that a tooth always meets a gap; angles run the way the centres' y does
    const out = [a0]; for (let i = 0; i + 1 < teeth.length; i++) { const al = Math.atan2(centres[i + 1][1] - centres[i][1], centres[i + 1][0] - centres[i][0]), u = (al - out[i]) * teeth[i] / TAU; out.push(al + Math.PI - TAU / teeth[i + 1] * (0.5 - u)); } return out;
  }

  /* ---------- block and tackle ---------- */
  const tackle = (n, kg) => ({ pull: kg / n, newtons: kg * G / n, rope: (lift) => n * lift });

  /* ---------- the throw ---------- */
  function flight(v, deg, o = {}) {                                                // from height h0; k: drag per kg per m (0: none)
    const g = o.g || G, k = o.k || 0, h0 = o.h0 || 0, a = deg * RAD, pts = [[0, h0]]; let x = 0, y = h0, vx = v * Math.cos(a), vy = v * Math.sin(a), t = 0, top = h0; const dt = o.dt || 1 / 240;
    const acc = (ux, uy) => { const s = Math.hypot(ux, uy); return [-k * s * ux, -g - k * s * uy]; };
    for (let i = 0; i < 60000; i++) {
      const [a1, b1] = acc(vx, vy), [a2, b2] = acc(vx + a1 * dt / 2, vy + b1 * dt / 2), [a3, b3] = acc(vx + a2 * dt / 2, vy + b2 * dt / 2), [a4, b4] = acc(vx + a3 * dt, vy + b3 * dt);
      const nx = x + dt * (vx + dt / 6 * (a1 + a2 + a3)), ny = y + dt * (vy + dt / 6 * (b1 + b2 + b3)), ux = vx + dt / 6 * (a1 + 2 * a2 + 2 * a3 + a4), uy = vy + dt / 6 * (b1 + 2 * b2 + 2 * b3 + b4);
      if (ny <= 0) { const f = y / (y - ny); x += (nx - x) * f; t += dt * f; pts.push([x, 0]); break; }
      x = nx; y = ny; vx = ux; vy = uy; t += dt; top = Math.max(top, y); if (i % 4 === 3) pts.push([x, y]);
    }
    return { range: x, top, time: t, pts, speed: Math.hypot(vx, vy) };
  }
  const drawn = (pull, k = 1200, kg = 3) => pull * Math.sqrt(k / kg);               // m/s from an arm drawn back by pull metres: ½k·x² all becomes ½m·v²

  /* ---------- the moon ---------- */
  function moon(ms) {
    const d = ms / 864e5 + 2440587.5 - 2451545, s = (x) => Math.sin(x * RAD), n = (x) => ((x % 360) + 360) % 360;
    const Ms = 357.529 + 0.98560028 * d, sun = 280.459 + 0.98564736 * d + 1.915 * s(Ms) + 0.020 * s(2 * Ms), L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.229350 * d, D = 297.850 + 12.190749 * d;
    const lon = L + 6.289 * s(M) + 1.274 * s(2 * D - M) + 0.658 * s(2 * D) + 0.214 * s(2 * M) - 0.186 * s(Ms) - 0.114 * s(2 * F), lat = 5.128 * s(F), e = n(lon - sun);
    const lit = (1 - Math.cos(e * RAD) * Math.cos(lat * RAD)) / 2;
    return { angle: e, lit, age: e / 360 * 29.530589, name: phaseName(e) };
  }
  const phaseName = (e) => { const a = ((e % 360) + 360) % 360; return a < 7 || a > 353 ? "New moon" : a < 83 ? "Waxing crescent" : a <= 97 ? "First quarter" : a < 173 ? "Waxing gibbous" : a <= 187 ? "Full moon" : a < 263 ? "Waning gibbous" : a <= 277 ? "Last quarter" : "Waning crescent"; };
  function nextPhase(ms, angle) {                                                 // when the moon next stands that far ahead of the sun
    let t = ms; for (let i = 0; i < 12; i++) { const gap = (((angle - moon(t).angle) % 360) + 360) % 360, step = i ? (gap > 180 ? gap - 360 : gap) : gap; t += step / 360 * 29.530589 * 864e5; if (Math.abs(step) < 1e-4) break; } return t;
  }

  /* ---------- the water clock ---------- */
  const SHAPES = { straight: 0, cone: 1, even: 0.25 };                            // radius goes as height to this power; 0.25 makes the level fall evenly
  const CD = 0.62;
  function drain(o) {                                                             // o: { H: full height, R: radius at the top, hole: radius, shape }
    const p = SHAPES[o.shape] || 0, A = Math.PI * o.R ** 2, a = Math.PI * o.hole ** 2, q = 2 * p + 0.5, K = A / (CD * a * Math.sqrt(2 * G)) * o.H ** (-2 * p) / q, T = K * o.H ** q;
    return { time: T, level: (t) => (t >= T ? 0 : ((T - Math.max(0, t)) / K) ** (1 / q)), when: (h) => T - K * clamp(h, 0, o.H) ** q, radius: (h) => o.R * (clamp(h, 0, o.H) / o.H) ** p, jet: (h) => Math.sqrt(2 * G * Math.max(0, h)) };
  }

  /* ---------- waves in a tank ---------- */
  function tank(w, h, o = {}) {                                                    // c: cells per step (< 0.707), damp per step, wall: 1 where it is solid
    let a = new Float32Array(w * h), b = new Float32Array(w * h); const wall = new Uint8Array(w * h), c2 = (o.c || 0.5) ** 2, damp = 1 - (o.damp || 0), edge = o.edge === undefined ? 12 : o.edge, soak = new Float32Array(w * h).fill(1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.min(x, y, w - 1 - x, h - 1 - y); if (d < edge) soak[y * w + x] = 1 - 0.16 * ((edge - d) / edge) ** 2; }
    return { w, h, wall, get u() { return a; },
      add(x, y, r, v) { const x0 = Math.max(1, Math.floor(x - r * 2)), x1 = Math.min(w - 2, Math.ceil(x + r * 2)), y0 = Math.max(1, Math.floor(y - r * 2)), y1 = Math.min(h - 2, Math.ceil(y + r * 2)); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const q = v * Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (r * r)); a[j * w + i] += q; b[j * w + i] += q; } },
      set(x, y, v) { a[Math.round(y) * w + Math.round(x)] = v; },
      step() {
        for (let y = 1; y < h - 1; y++) { let i = y * w + 1; for (let x = 1; x < w - 1; x++, i++) { if (wall[i]) { b[i] = 0; continue; } const me = a[i], l = wall[i - 1] ? me : a[i - 1], r = wall[i + 1] ? me : a[i + 1], t = wall[i - w] ? me : a[i - w], d = wall[i + w] ? me : a[i + w]; b[i] = ((2 * me - b[i]) + c2 * (l + r + t + d - 4 * me)) * soak[i] * damp; } }
        const t = a; a = b; b = t;
      } };
  }
  return Object.freeze({ G, GRAVITY, DENSITY, WATER, GOLD, SILVER, SHAPES, agm, period, lengthFor, swing, swingEnergy, row, sunk, bob, crown, silverIn, train, mesh, tackle, flight, drawn, moon, phaseName, nextPhase, drain, tank });
});
