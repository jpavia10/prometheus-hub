/* Bespoke destination thresholds for the 37 destinations without a flagship pilot (Grok, 14 Dec 2026).
   One small, cheap canvas scene per destination, drawn from its catalogue entry (docs/agents/grok/destination-catalogue:
   signature visual + environmental interaction), so every destination reads as itself and not as its district's recolour.
   Signature: scene(c, g, t, k, s, T)
     c canvas 2D context; g = { W, H, u, cx, cy, acc, lw, dpr } geometry with the landmark focal point (cx, cy);
     t 0..1 progress of the threshold act; k 0..1 visibility; s input state from kit.input() (x, y in -1..1, crank,
     speed, dwell, active); T milliseconds since the transition started.
   Interaction is pointer movement or device tilt only (pointerdown stays the player's immediate skip); every scene also
   plays fine with the ghost input. Nothing reads destination data; protected Midas shows only stone and light.
   Flash-safe: no element changes brightness more than ~3 times a second. Budget: a few hundred draw calls at most. */
import { glow, rgbaHex, lerp, clamp, seg, easeOut, easeInOut } from "./kit.mjs";
const P = "233,236,243", AMB = "255,196,110", TAU = Math.PI * 2;
const h = (i) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
const line = (c, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
const ring = (c, x, y, r, a0 = 0, a1 = TAU) => { c.beginPath(); c.arc(x, y, Math.max(0.1, r), a0, a1); c.stroke(); };
const px = (g, s) => g.W / 2 + s.x * g.W / 2, py = (g, s) => g.H / 2 + s.y * g.H / 2;
const lw = (c, g, m = 1) => { c.lineWidth = Math.max(1, g.lw * m); };

export const SCENES = {
  /* Sanctum */
  observatory(c, g, t, k, s, T) { // crank the dome: when the slit finds the faint star, a constellation resolves on the meridian
    const { cx, cy, u } = g, R = u * 0.34, slit = -Math.PI / 2 + Math.sin(s.crank * 0.6 + T / 1800) * 0.6, star = -Math.PI / 2 + 0.25;
    c.fillStyle = "rgba(20,30,48," + k + ")"; c.beginPath(); c.arc(cx, cy + R * 0.2, R, Math.PI, 0); c.fill();
    c.strokeStyle = rgbaHex("#b8875a", 0.5 * k); lw(c, g); for (let i = 1; i < 8; i++) { c.beginPath(); c.ellipse(cx, cy + R * 0.2, R * i / 8, R, 0, Math.PI, 0); c.stroke(); }
    c.save(); c.translate(cx, cy + R * 0.2); c.rotate(slit + Math.PI / 2); c.fillStyle = "rgba(4,6,12," + k + ")"; c.fillRect(-R * 0.06, -R * 1.02, R * 0.12, R); c.restore();
    const al = 1 - clamp(Math.abs(slit - star) / 0.25); glow(c, P, cx + Math.cos(star) * R * 1.5, cy + R * 0.2 + Math.sin(star) * R * 1.5, u * 0.02, (0.35 + 0.65 * al) * k);
    c.strokeStyle = "rgba(" + P + "," + 0.7 * al * k + ")"; lw(c, g); c.beginPath(); [[0.2, -1.6], [0.45, -1.4], [0.3, -1.25], [0.6, -1.15]].forEach(([a, r], i) => { const x = cx + Math.cos(star + a - 0.3) * R * -r, y = cy + Math.sin(star + a - 0.3) * R * -r * -1; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    c.strokeStyle = "rgba(" + P + "," + 0.8 * k + ")"; lw(c, g, 0.6); line(c, cx, g.H, cx, cy + R * 0.2 - R * t);
  },
  aether(c, g, t, k, s, T) { // a glass armillary of five rings that you tilt; haze and wind lines drawn between the layers
    const { cx, cy, u } = g, R = u * 0.3;
    for (let i = 0; i < 5; i++) { const tilt = (i - 2) * 0.35 + s.y * 0.8, rot = i * 0.6 + s.x * 0.9 + T / 4000; c.strokeStyle = "rgba(" + (i % 2 ? "180,210,230" : P) + "," + (0.25 + 0.12 * i) * k + ")"; lw(c, g, 1.2); c.beginPath(); c.ellipse(cx, cy, R * (0.6 + i * 0.1), R * (0.6 + i * 0.1) * Math.abs(Math.cos(tilt)) + 1, rot, 0, TAU); c.stroke(); }
    c.strokeStyle = "rgba(200,215,230," + 0.18 * k + ")"; lw(c, g, 0.7); for (let j = 0; j < 9; j++) { const y = cy - R + j * R * 0.25, ph = T / 900 + j; c.beginPath(); for (let x = -R; x <= R; x += R / 12) c.lineTo(cx + x, y + Math.sin(x / R * 4 + ph) * R * 0.03); c.stroke(); }
    glow(c, "200,225,240", cx, cy, R * 0.25, 0.6 * k);
  },
  elysium(c, g, t, k, s, T) { // a black-glass pool holding the inverse temple; one petal's ripple; dwell to add your own
    const { cx, cy, u, W } = g, pw = Math.min(W * 0.8, u * 1.2), ph = u * 0.22, y0 = cy + u * 0.05;
    c.fillStyle = "rgba(2,3,7," + k + ")"; c.beginPath(); c.ellipse(cx, y0, pw / 2, ph, 0, 0, TAU); c.fill();
    c.fillStyle = "rgba(" + P + "," + 0.1 * k + ")"; for (let i = -3; i <= 3; i++) c.fillRect(cx + i * u * 0.06 - u * 0.01, y0 + ph * 0.05, u * 0.02, ph * 0.55); c.beginPath(); c.moveTo(cx - u * 0.24, y0 + ph * 0.6); c.lineTo(cx, y0 + ph * 0.95); c.lineTo(cx + u * 0.24, y0 + ph * 0.6); c.fill();
    const pxl = cx + Math.sin(T / 1400) * pw * 0.25, pyl = y0 - ph * 0.2; c.fillStyle = "rgba(240,210,215," + k + ")"; c.beginPath(); c.ellipse(pxl, pyl, u * 0.012, u * 0.006, T / 900, 0, TAU); c.fill();
    lw(c, g, 0.8); for (let i = 0; i < 3; i++) { const q = ((T / 2400) + i / 3) % 1; c.strokeStyle = "rgba(" + P + "," + (1 - q) * 0.4 * k + ")"; c.beginPath(); c.ellipse(pxl, pyl, u * 0.25 * q, u * 0.07 * q, 0, 0, TAU); c.stroke(); }
    if (s.dwell > 500) { const q = ((s.dwell - 500) / 1600) % 1, x = px(g, s), y = py(g, s); c.strokeStyle = "rgba(" + P + "," + (1 - q) * 0.5 * k + ")"; c.beginPath(); c.ellipse(x, y, u * 0.2 * q, u * 0.06 * q, 0, 0, TAU); c.stroke(); }
  },
  /* Acropolis */
  academia(c, g, t, k, s, T) { // Euclid I.1 in pearl chalk on slate, stroke by stroke; your pointer is the chalk's glow
    const { cx, cy, u } = g, r = u * 0.18, ax = cx - r / 2, bx = cx + r / 2, ty = cy - r * Math.sin(Math.PI / 3);
    c.fillStyle = "rgba(24,30,34," + 0.85 * k + ")"; c.fillRect(cx - u * 0.42, cy - u * 0.34, u * 0.84, u * 0.6);
    c.strokeStyle = "rgba(" + P + "," + 0.85 * k + ")"; lw(c, g, 1.1); c.setLineDash([u * 0.012, u * 0.004]);
    const a = easeOut(seg(t, 0, 0.3)), b = easeOut(seg(t, 0.2, 0.5)), d = seg(t, 0.45, 0.9);
    line(c, ax, cy, lerp(ax, bx, a), cy); ring(c, ax, cy, r, 0, TAU * b); ring(c, bx, cy, r, Math.PI, Math.PI + TAU * b);
    if (d > 0) { c.beginPath(); c.moveTo(ax, cy); c.lineTo(lerp(ax, cx, Math.min(1, d * 2)), lerp(cy, ty, Math.min(1, d * 2))); if (d > 0.5) c.lineTo(lerp(cx, bx, (d - 0.5) * 2), lerp(ty, cy, (d - 0.5) * 2)); c.stroke(); }
    c.setLineDash([]); glow(c, P, px(g, s), py(g, s), u * 0.03, 0.5 * k);
  },
  archimedes(c, g, t, k, s, T) { // a transparent screw turning in its tube; lift the water line with your pointer
    const { cx, cy, u } = g, L = u * 0.7, R = u * 0.08, ang = -0.5, water = clamp(0.5 - s.y * 0.45);
    c.save(); c.translate(cx, cy); c.rotate(ang);
    c.strokeStyle = "rgba(" + P + "," + 0.4 * k + ")"; lw(c, g); c.strokeRect(-L / 2, -R, L, R * 2);
    c.fillStyle = "rgba(120,170,200," + 0.28 * k + ")"; c.fillRect(-L / 2, -R, L * water, R * 2);
    c.strokeStyle = rgbaHex(g.acc, 0.9 * k); lw(c, g, 1.4); c.beginPath(); for (let x = -L / 2; x <= L / 2; x += L / 90) c.lineTo(x, Math.sin(x / R * 1.3 - T / 260) * R * 0.9); c.stroke();
    c.restore();
    for (let i = 0; i < 6; i++) { const q = ((T / 1100) + i / 6) % 1; glow(c, "160,200,230", cx + Math.cos(ang) * (q - 0.5) * L * water, cy + Math.sin(ang) * (q - 0.5) * L * water, u * 0.015, 0.6 * k); }
  },
  aesthetica(c, g, t, k, s, T) { // nacre tesserae: each tile's sheen shifts with view angle; tiles near you come into alignment
    const { cx, cy, u } = g, n = 11, sz = u * 0.055, ang = Math.atan2(s.y, s.x), mx = px(g, s), my = py(g, s);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = cx + (i - n / 2) * sz * 1.08, y = cy + (j - n / 2) * sz * 1.08, d = Math.hypot(x - mx, y - my) / (u * 0.4), rot = (h(i * 31 + j) - 0.5) * 0.6 * clamp(d) * (1 - t * 0.5);
      const sh = 0.5 + 0.5 * Math.cos(ang * 2 + i * 0.5 - j * 0.3 + T / 1500), r = 200 + 40 * sh | 0, gg = 192 + 36 * sh | 0, b = 184 + 50 * (1 - sh) | 0;
      c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = "rgba(" + r + "," + gg + "," + b + "," + (0.25 + 0.5 * h(i + j * 7)) * k + ")"; c.fillRect(-sz / 2, -sz / 2, sz * 0.94, sz * 0.94); c.restore();
    }
  },
  /* Civic Forum */
  polis(c, g, t, k, s, T) { // columns whose shadows are a sundial of public hours; your pointer is the sun
    const { cx, cy, u } = g, n = 6, sun = -Math.PI / 2 + s.x * 1.1, fy = cy + u * 0.22;
    c.fillStyle = "rgba(" + P + "," + 0.05 * k + ")"; c.beginPath(); c.ellipse(cx, fy, u * 0.45, u * 0.1, 0, 0, TAU); c.fill();
    for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * u * 0.13; c.fillStyle = "rgba(10,14,24," + 0.55 * k + ")"; c.beginPath(); c.moveTo(x - u * 0.015, fy); c.lineTo(x + u * 0.015, fy); c.lineTo(x + Math.cos(sun + Math.PI) * u * 0.35 + u * 0.015, fy - Math.sin(sun + Math.PI) * u * 0.08); c.lineTo(x + Math.cos(sun + Math.PI) * u * 0.35 - u * 0.015, fy - Math.sin(sun + Math.PI) * u * 0.08); c.fill(); c.fillStyle = "rgba(215,212,205," + 0.75 * k + ")"; c.fillRect(x - u * 0.02, cy - u * 0.24, u * 0.04, u * 0.46); }
    c.fillStyle = "rgba(215,212,205," + 0.7 * k + ")"; c.fillRect(cx - u * 0.42, cy - u * 0.28, u * 0.84, u * 0.04);
    c.strokeStyle = "rgba(" + P + "," + 0.3 * k + ")"; lw(c, g, 0.6); for (let i = 0; i < 12; i++) { const a = Math.PI + i / 11 * Math.PI; line(c, cx + Math.cos(a) * u * 0.4, fy - Math.sin(a) * u * 0.09, cx + Math.cos(a) * u * 0.44, fy - Math.sin(a) * u * 0.1); }
  },
  records(c, g, t, k, s, T) { // brass pneumatic pipes overhead; a sealed pearl-grey canister rides them; pull to hurry it
    const { cx, cy, u, W } = g, y0 = cy - u * 0.2, sp = 0.6 + clamp(s.y + 1) * 0.7, q = ((T / 1800) * sp) % 1;
    c.strokeStyle = rgbaHex("#b08850", 0.7 * k); lw(c, g, 4); c.beginPath(); c.moveTo(0, y0); c.lineTo(cx + u * 0.2, y0); c.quadraticCurveTo(cx + u * 0.3, y0, cx + u * 0.3, y0 + u * 0.1); c.lineTo(cx + u * 0.3, cy + u * 0.3); c.stroke();
    lw(c, g, 2.5); line(c, 0, y0 - u * 0.06, W, y0 - u * 0.06);
    const path = (q) => q < 0.7 ? [lerp(-u * 0.1, cx + u * 0.22, q / 0.7), y0] : [cx + u * 0.3, lerp(y0 + u * 0.05, cy + u * 0.3, (q - 0.7) / 0.3)];
    const [x, y] = path(q); c.fillStyle = "rgba(190,196,206," + k + ")"; c.beginPath(); c.ellipse(x, y, u * 0.035, u * 0.02, q < 0.7 ? 0 : Math.PI / 2, 0, TAU); c.fill(); glow(c, AMB, x, y, u * 0.05, 0.3 * k);
    c.fillStyle = rgbaHex(g.acc, 0.8 * k); c.fillRect(cx + u * 0.27, cy + u * 0.3, u * 0.06, u * 0.03);
  },
  privacy(c, g, t, k, s, T) { // a frosted-glass gate that clears only where you are, revealing the courtyard behind
    const { cx, cy, u } = g, w = u * 0.5, hh = u * 0.66, x0 = cx - w / 2, y0 = cy - hh / 2, mx = px(g, s), my = py(g, s);
    c.save(); c.beginPath(); c.rect(x0, y0, w, hh); c.clip();
    c.fillStyle = "rgba(14,30,26," + k + ")"; c.fillRect(x0, y0, w, hh); for (let i = 0; i < 9; i++) glow(c, "120,170,130", x0 + h(i) * w, y0 + (0.4 + 0.6 * h(i + 9)) * hh, u * 0.07, 0.5 * k);
    c.fillStyle = "rgba(200,208,218," + 0.82 * k + ")"; c.beginPath(); c.rect(x0, y0, w, hh); c.arc(mx, my, u * (0.09 + 0.04 * t), 0, TAU, true); c.fill("evenodd");
    for (let i = 0; i < 60; i++) { c.fillStyle = "rgba(255,255,255," + 0.12 * k + ")"; c.fillRect(x0 + h(i * 3) * w, y0 + h(i * 5) * hh, 2, 2); }
    c.restore(); c.strokeStyle = rgbaHex(g.acc, 0.7 * k); lw(c, g, 2); c.strokeRect(x0, y0, w, hh); line(c, cx, y0, cx, y0 + hh);
  },
  continuity(c, g, t, k, s, T) { // a relay of lanterns along an arcade; the last stays unlit for the next person
    const { cx, cy, u, W } = g, n = 7, span = Math.min(W * 0.84, u * 1.4), relay = clamp(t * 1.2 + (s.x + 1) * 0.15);
    for (let i = 0; i < n; i++) { const x = cx - span / 2 + i * span / (n - 1), on = i < n - 1 ? seg(relay, i / n, i / n + 0.12) : 0;
      c.strokeStyle = "rgba(" + P + "," + 0.18 * k + ")"; lw(c, g); c.beginPath(); c.arc(x + span / (n - 1) / 2, cy - u * 0.1, span / (n - 1) / 2, Math.PI, 0); c.stroke();
      c.strokeStyle = rgbaHex(g.acc, 0.6 * k); line(c, x, cy - u * 0.1, x, cy - u * 0.02);
      c.fillStyle = on ? "rgba(255,200,120," + (0.4 + 0.6 * on) * k + ")" : "rgba(60,66,80," + k + ")"; c.fillRect(x - u * 0.015, cy - u * 0.02, u * 0.03, u * 0.045); glow(c, AMB, x, cy, u * 0.07, on * 0.8 * k); }
  },
  aegis(c, g, t, k, s, T) { // engraved bronze rings turn and seat; a hairline of pearl light runs once they align
    const { cx, cy, u } = g, seat = easeInOut(seg(t, 0.1, 0.8));
    for (let i = 0; i < 4; i++) { const r = u * (0.12 + i * 0.07), rot = (1 - seat) * (i % 2 ? 1 : -1) * (1.2 + i * 0.4) + s.crank * 0.15 * (1 - seat); c.save(); c.translate(cx, cy); c.rotate(rot);
      c.strokeStyle = rgbaHex("#b0874f", (0.5 + 0.1 * i) * k); lw(c, g, 5); ring(c, 0, 0, r); c.strokeStyle = "rgba(60,40,20," + 0.8 * k + ")"; lw(c, g, 0.8);
      for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * (r - u * 0.015), Math.sin(a) * (r - u * 0.015)); c.lineTo(Math.cos(a + 0.26) * (r + u * 0.015), Math.sin(a + 0.26) * (r + u * 0.015)); c.stroke(); } c.restore(); }
    if (seat > 0.95) { c.strokeStyle = "rgba(" + P + "," + k + ")"; lw(c, g, 0.8); line(c, cx, cy - u * 0.36, cx, cy + u * 0.36); glow(c, P, cx, cy, u * 0.06, k); }
  },
  /* Hearth district */
  garage(c, g, t, k, s, T) { // a cloth-draped machine on a turntable; the light unveils it; your pointer turns the table
    const { cx, cy, u } = g, rot = s.x * 0.6 + T / 6000, lift = easeInOut(seg(t, 0.2, 0.9));
    c.strokeStyle = "rgba(" + P + "," + 0.25 * k + ")"; lw(c, g); c.beginPath(); c.ellipse(cx, cy + u * 0.18, u * 0.34, u * 0.07, 0, 0, TAU); c.stroke();
    for (let i = 0; i < 12; i++) { const a = rot + i / 12 * TAU; line(c, cx + Math.cos(a) * u * 0.3, cy + u * 0.18 + Math.sin(a) * u * 0.06, cx + Math.cos(a) * u * 0.34, cy + u * 0.18 + Math.sin(a) * u * 0.07); }
    c.fillStyle = "rgba(30,34,44," + k + ")"; c.beginPath(); c.moveTo(cx - u * 0.26, cy + u * 0.16); c.lineTo(cx - u * 0.2, cy + u * 0.02); c.lineTo(cx - u * 0.05, cy - u * 0.04); c.lineTo(cx + u * 0.12, cy - u * 0.02); c.lineTo(cx + u * 0.26, cy + u * 0.12); c.lineTo(cx + u * 0.26, cy + u * 0.16); c.fill();
    c.fillStyle = "rgba(10,12,18," + k + ")"; for (const x of [-0.15, 0.16]) { c.beginPath(); c.arc(cx + x * u + Math.sin(rot) * u * 0.02, cy + u * 0.15, u * 0.045, 0, TAU); c.fill(); }
    c.fillStyle = "rgba(150,140,128," + 0.9 * k + ")"; c.beginPath(); c.moveTo(cx - u * 0.3, cy + u * 0.17); c.quadraticCurveTo(cx - u * 0.1, cy - u * 0.12 - lift * u * 0.3, cx + u * 0.3, cy + u * 0.17 - lift * u * 0.5); c.lineTo(cx + u * 0.3 - lift * u * 0.5, cy + u * 0.17 - lift * u * 0.55); c.quadraticCurveTo(cx - u * 0.2, cy - lift * u * 0.2, cx - u * 0.3, cy + u * 0.17); c.fill();
    glow(c, P, cx - u * 0.2, cy - u * 0.3, u * 0.25, 0.35 * k);
  },
  bastion(c, g, t, k, s, T) { // a beacon brazier: low, steady amber (never flashing); lift your pointer to raise it
    const { cx, cy, u } = g, lift = clamp(0.4 - s.y * 0.5) * easeOut(t);
    c.fillStyle = "rgba(18,22,32," + k + ")"; c.fillRect(cx - u * 0.28, cy - u * 0.05, u * 0.56, u * 0.4); for (let i = 0; i < 5; i++) c.fillRect(cx - u * 0.28 + i * u * 0.13, cy - u * 0.1, u * 0.07, u * 0.06);
    c.strokeStyle = "rgba(" + P + "," + 0.12 * k + ")"; lw(c, g); for (let r = 0; r < 3; r++) line(c, cx - u * 0.24, cy + u * (0.06 + r * 0.1), cx + u * 0.24, cy + u * (0.06 + r * 0.1));
    c.fillStyle = rgbaHex("#6b5030", k); c.beginPath(); c.moveTo(cx - u * 0.06, cy - u * 0.16); c.lineTo(cx + u * 0.06, cy - u * 0.16); c.lineTo(cx + u * 0.03, cy - u * 0.1); c.lineTo(cx - u * 0.03, cy - u * 0.1); c.fill();
    glow(c, AMB, cx, cy - u * 0.2, u * (0.12 + 0.18 * lift), (0.5 + 0.4 * lift) * k); glow(c, "255,230,180", cx, cy - u * 0.18, u * 0.03, k);
  },
  demeter(c, g, t, k, s, T) { // terraces of plants in a true breeze (your pointer is the wind); a hidden bud opens if you linger
    const { cx, cy, u, W } = g, wind = s.x * 0.5 + Math.sin(T / 900) * 0.15, span = Math.min(W * 0.9, u * 1.4);
    for (let tr = 0; tr < 3; tr++) { const y = cy + u * (0.05 + tr * 0.11); c.fillStyle = "rgba(40,34,26," + k + ")"; c.fillRect(cx - span / 2, y, span, u * 0.02);
      for (let i = 0; i < 14; i++) { const x = cx - span / 2 + (i + 0.5) * span / 14, hh = u * (0.05 + 0.04 * h(i + tr * 20)), sw = wind * (0.6 + 0.4 * Math.sin(T / 400 + i)); c.strokeStyle = "rgba(110,150,100," + 0.8 * k + ")"; lw(c, g, 1.2); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - hh * 0.6, x + sw * hh, y - hh); c.stroke(); } }
    const bloom = Math.max(seg(t, 0.75, 1), seg(s.dwell, 600, 1400)), bx = cx + span * 0.2, by = cy - u * 0.02;
    c.fillStyle = "rgba(235,215,225," + k + ")"; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; c.beginPath(); c.ellipse(bx + Math.cos(a) * u * 0.018 * bloom, by + Math.sin(a) * u * 0.018 * bloom, u * (0.006 + 0.012 * bloom), u * 0.008, a, 0, TAU); c.fill(); } glow(c, "255,220,230", bx, by, u * 0.05 * bloom, 0.6 * k);
  },
  ambrosia(c, g, t, k, s, T) { // a brick oven's muted amber mouth, a scored loaf you turn, pearl steam curling
    const { cx, cy, u } = g;
    c.fillStyle = "rgba(70,36,26," + k + ")"; c.beginPath(); c.arc(cx, cy + u * 0.1, u * 0.34, Math.PI, 0); c.fill(); c.fillStyle = "rgba(20,10,8," + k + ")"; c.beginPath(); c.arc(cx, cy + u * 0.1, u * 0.18, Math.PI, 0); c.fill(); glow(c, "230,130,60", cx, cy + u * 0.06, u * 0.2, 0.7 * k);
    c.strokeStyle = "rgba(30,14,10," + 0.6 * k + ")"; lw(c, g); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const a = Math.PI + (i + (r % 2) * 0.5) / 9 * Math.PI; line(c, cx + Math.cos(a) * u * (0.2 + r * 0.035), cy + u * 0.1 + Math.sin(a) * u * (0.2 + r * 0.035), cx + Math.cos(a) * u * (0.23 + r * 0.035), cy + u * 0.1 + Math.sin(a) * u * (0.23 + r * 0.035)); }
    c.save(); c.translate(cx, cy + u * 0.24); c.rotate(s.crank * 0.3 + s.x * 0.4); c.fillStyle = "rgba(196,140,80," + k + ")"; c.beginPath(); c.ellipse(0, 0, u * 0.12, u * 0.06, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(240,220,180," + 0.8 * k + ")"; lw(c, g, 1.2); for (let i = -2; i <= 2; i++) line(c, i * u * 0.035 - u * 0.02, -u * 0.035, i * u * 0.035 + u * 0.02, u * 0.035); c.restore();
    c.strokeStyle = "rgba(" + P + "," + 0.35 * k + ")"; lw(c, g); for (let j = 0; j < 3; j++) { c.beginPath(); for (let y = 0; y < u * 0.3; y += u * 0.01) c.lineTo(cx + (j - 1) * u * 0.05 + Math.sin(y / u * 30 - T / 400 + j) * u * 0.015, cy + u * 0.18 - y); c.stroke(); }
  },
  artemis(c, g, t, k, s, T) { // cold morning: breath mist, hay motes, a row of hand-painted stall plates; a lantern you carry
    const { cx, cy, u, W } = g, span = Math.min(W * 0.86, u * 1.3);
    c.fillStyle = "rgba(170,190,210," + 0.08 * k + ")"; c.fillRect(0, 0, g.W, g.H);
    for (let i = 0; i < 5; i++) { const x = cx - span / 2 + (i + 0.5) * span / 5; c.fillStyle = "rgba(40,30,22," + k + ")"; c.fillRect(x - span / 12, cy - u * 0.05, span / 6.5, u * 0.3); c.fillStyle = "rgba(210,196,170," + 0.85 * k + ")"; c.fillRect(x - u * 0.05, cy - u * 0.12, u * 0.1, u * 0.04); c.fillStyle = rgbaHex(g.acc, 0.8 * k); c.fillRect(x - u * 0.03, cy - u * 0.105, u * 0.06 * h(i + 3) + u * 0.01, u * 0.01); }
    for (let i = 0; i < 40; i++) { const x = (h(i) * W + T * 0.01 * (h(i + 5) - 0.5) * u * 0.05) % W, y = cy - u * 0.3 + ((h(i + 9) * u * 0.6 + T * 0.004 * u * 0.01) % (u * 0.6)); c.fillStyle = "rgba(230,210,160," + 0.5 * k + ")"; c.fillRect(x, y, 2, 2); }
    glow(c, AMB, px(g, s), py(g, s), u * 0.12, 0.55 * k); glow(c, "220,230,240", cx + Math.sin(T / 700) * u * 0.1, cy + u * 0.02, u * 0.08 * (0.6 + 0.4 * Math.sin(T / 500)), 0.25 * k);
  },
  /* Agora */
  kairos(c, g, t, k, s, T) { // a see-through clock: escapement, pendulum and stacked wheels; nudge the pendulum
    const { cx, cy, u } = g, R = u * 0.3, sw = Math.sin(T / 520) * (0.28 + 0.12 * s.x);
    c.strokeStyle = "rgba(" + P + "," + 0.5 * k + ")"; lw(c, g, 1.2); ring(c, cx, cy, R); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(c, cx + Math.cos(a) * R * 0.88, cy + Math.sin(a) * R * 0.88, cx + Math.cos(a) * R, cy + Math.sin(a) * R); }
    for (const [ox, oy, r, sp] of [[-0.08, -0.05, 0.1, 1], [0.07, 0.03, 0.07, -1.6], [0, 0.1, 0.05, 2.4]]) { c.strokeStyle = rgbaHex("#c8a060", 0.7 * k); c.save(); c.translate(cx + ox * u, cy + oy * u); c.rotate(T / 2000 * sp); ring(c, 0, 0, r * u); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; line(c, 0, 0, Math.cos(a) * r * u, Math.sin(a) * r * u); } c.restore(); }
    c.save(); c.translate(cx, cy + R * 0.2); c.rotate(sw); c.strokeStyle = "rgba(" + P + "," + 0.7 * k + ")"; line(c, 0, 0, 0, R * 1.2); c.fillStyle = rgbaHex("#c8a060", k); c.beginPath(); c.arc(0, R * 1.2, u * 0.035, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = "rgba(" + P + "," + 0.9 * k + ")"; lw(c, g, 1.6); const ha = T / 3000; line(c, cx, cy, cx + Math.cos(ha) * R * 0.5, cy + Math.sin(ha) * R * 0.5);
  },
  hermes(c, g, t, k, s, T) { // rows of pigeonholes with wax-sealed folders; your pointer fans the ones it passes
    const { cx, cy, u } = g, cols = 8, rows = 5, cw = u * 0.09, ch = u * 0.07, x0 = cx - cols * cw / 2, y0 = cy - rows * ch / 2 + u * 0.05, mx = px(g, s), my = py(g, s);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = x0 + i * cw, y = y0 + j * ch, d = clamp(1 - Math.hypot(x + cw / 2 - mx, y + ch / 2 - my) / (u * 0.18));
      c.strokeStyle = "rgba(120,96,64," + 0.7 * k + ")"; lw(c, g); c.strokeRect(x, y, cw, ch); c.save(); c.translate(x + cw / 2, y + ch * 0.9); c.rotate(-d * 0.5); c.fillStyle = "rgba(200,194,180," + 0.75 * k + ")"; c.fillRect(-cw * 0.35, -ch * 0.6, cw * 0.7, ch * 0.6); c.fillStyle = rgbaHex("#8a2a2a", k); c.beginPath(); c.arc(0, -ch * 0.3, cw * 0.06, 0, TAU); c.fill(); c.restore(); }
    c.save(); c.translate(cx, y0 - u * 0.1); c.fillStyle = rgbaHex("#c8a060", k); c.beginPath(); c.ellipse(0, 0, u * 0.05, u * 0.02, 0, 0, TAU); c.fill(); for (let f = 0; f < 4; f++) { c.beginPath(); c.ellipse(u * 0.04 + f * u * 0.012, -u * 0.02 - f * u * 0.01, u * 0.03, u * 0.007, -0.6 - f * 0.1, 0, TAU); c.fill(); } c.restore();
  },
  presence(c, g, t, k, s, T) { // a rostrum in one pool of light before an audience of abstract draped shapes; step the light
    const { cx, cy, u, W } = g, lx = cx + s.x * u * 0.3;
    c.fillStyle = "rgba(" + P + "," + 0.08 * k + ")"; c.beginPath(); c.moveTo(lx - u * 0.02, 0); c.lineTo(lx + u * 0.02, 0); c.lineTo(lx + u * 0.16, cy + u * 0.12); c.lineTo(lx - u * 0.16, cy + u * 0.12); c.fill(); glow(c, P, lx, cy + u * 0.1, u * 0.18, 0.5 * k);
    c.fillStyle = "rgba(40,44,58," + k + ")"; c.fillRect(cx - u * 0.06, cy - u * 0.02, u * 0.12, u * 0.14); c.fillStyle = rgbaHex(g.acc, 0.7 * k); c.fillRect(cx - u * 0.07, cy - u * 0.03, u * 0.14, u * 0.015);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9 + r * 2; i++) { const n = 9 + r * 2, x = cx + (i - (n - 1) / 2) * Math.min(W * 0.9, u * 1.3) / n, y = cy + u * (0.22 + r * 0.08); c.fillStyle = "rgba(" + (20 + r * 6) + "," + (24 + r * 6) + ",36," + k + ")"; c.beginPath(); c.arc(x, y, u * 0.035, Math.PI, 0); c.lineTo(x + u * 0.04, y + u * 0.06); c.lineTo(x - u * 0.04, y + u * 0.06); c.fill(); }
  },
  selling(c, g, t, k, s, T) { // a brass balance whose pans sway and cast different caustics on the awning; level it
    const { cx, cy, u, W } = g, tilt = Math.sin(T / 700) * 0.12 * (1 - Math.abs(s.x)) + s.x * 0.25, arm = u * 0.3;
    const bands = ["#8a6a6a", "#9a8a6a", "#6a7a8a", "#7a6a8a", "#6a8a7a"]; bands.forEach((b, i) => { c.fillStyle = rgbaHex(b, 0.5 * k); c.beginPath(); c.moveTo(cx - u * 0.5 + i * u * 0.2, cy - u * 0.4); c.lineTo(cx - u * 0.3 + i * u * 0.2, cy - u * 0.4); c.lineTo(cx - u * 0.32 + i * u * 0.2, cy - u * 0.28); c.lineTo(cx - u * 0.52 + i * u * 0.2, cy - u * 0.28); c.fill(); });
    c.strokeStyle = rgbaHex("#c8a060", 0.9 * k); lw(c, g, 2); line(c, cx, cy + u * 0.3, cx, cy - u * 0.15);
    const ax = Math.cos(tilt) * arm, ay = Math.sin(tilt) * arm; line(c, cx - ax, cy - u * 0.15 - ay, cx + ax, cy - u * 0.15 + ay);
    for (const sd of [-1, 1]) { const x = cx + sd * ax, y = cy - u * 0.15 + sd * ay; lw(c, g, 0.8); line(c, x, y, x - u * 0.05, y + u * 0.14); line(c, x, y, x + u * 0.05, y + u * 0.14); c.beginPath(); c.ellipse(x, y + u * 0.15, u * 0.07, u * 0.015, 0, 0, TAU); c.stroke(); glow(c, AMB, x + sd * tilt * u * 0.1, cy - u * 0.33, u * 0.08, (0.3 + 0.3 * (sd * tilt + 0.3)) * k); }
  },
  /* Old Town */
  kin(c, g, t, k, s, T) { // a long stone table with empty settings; a tree's branching shadow on the wall that parts where you brush it
    const { cx, cy, u, W } = g, span = Math.min(W * 0.9, u * 1.4), mx = px(g, s);
    const br = (x, y, a, l, d) => { if (d > 6 || l < u * 0.01) return; const part = clamp(1 - Math.abs(x - mx) / (u * 0.15)) * 0.4, x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; line(c, x, y, x2, y2); br(x2, y2, a - 0.45 - part + Math.sin(T / 1500 + d) * 0.04, l * 0.72, d + 1); br(x2, y2, a + 0.4 + part, l * 0.7, d + 1); };
    c.strokeStyle = "rgba(4,6,10," + 0.6 * k + ")"; lw(c, g, 1.4); br(cx - span * 0.1, cy + u * 0.05, -Math.PI / 2 - 0.2, u * 0.16, 0);
    c.fillStyle = "rgba(120,110,96," + 0.8 * k + ")"; c.fillRect(cx - span / 2, cy + u * 0.14, span, u * 0.035);
    for (let i = 0; i < 8; i++) { const x = cx - span / 2 + (i + 0.5) * span / 8; c.strokeStyle = "rgba(" + P + "," + 0.6 * k + ")"; lw(c, g); c.beginPath(); c.ellipse(x, cy + u * 0.135, u * 0.022, u * 0.007, 0, 0, TAU); c.stroke(); }
  },
  chronicle(c, g, t, k, s, T) { // a tree's cross-section; rub with your pointer and the growth rings near it surface
    const { cx, cy, u } = g, R = u * 0.32, mx = px(g, s), my = py(g, s);
    c.fillStyle = "rgba(70,50,32," + k + ")"; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    for (let i = 1; i < 26; i++) { const r = R * i / 26; c.beginPath(); for (let a = 0; a <= TAU + 0.01; a += 0.2) { const rr = r * (1 + 0.03 * Math.sin(a * 3 + i)); c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } const d = clamp(1 - Math.abs(Math.hypot(mx - cx, my - cy) - r) / (u * 0.06)); c.strokeStyle = "rgba(230,200,160," + (0.12 + 0.6 * d + 0.2 * seg(t, i / 30, i / 30 + 0.2)) * k + ")"; lw(c, g, 0.8); c.stroke(); }
    glow(c, AMB, mx, my, u * 0.06, 0.4 * k);
  },
  apollo(c, g, t, k, s, T) { // a sun-disc mosaic under warm water, hidden by steam; wipe the steam away with your pointer
    const { cx, cy, u } = g, R = u * 0.26;
    c.fillStyle = "rgba(40,70,90," + k + ")"; c.beginPath(); c.arc(cx, cy, R * 1.3, 0, TAU); c.fill();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + Math.sin(T / 900 + i) * 0.03; c.fillStyle = "rgba(230,180,90," + 0.7 * k + ")"; c.beginPath(); c.moveTo(cx + Math.cos(a - 0.08) * R * 0.45, cy + Math.sin(a - 0.08) * R * 0.45); c.lineTo(cx + Math.cos(a) * R * 1.1, cy + Math.sin(a) * R * 1.1); c.lineTo(cx + Math.cos(a + 0.08) * R * 0.45, cy + Math.sin(a + 0.08) * R * 0.45); c.fill(); }
    c.fillStyle = "rgba(240,200,110," + k + ")"; c.beginPath(); c.arc(cx, cy, R * 0.42, 0, TAU); c.fill();
    const mx = px(g, s), my = py(g, s), clear = 0.15 + 0.85 * seg(t, 0.6, 1);
    for (let i = 0; i < 14; i++) { const x = cx + (h(i) - 0.5) * R * 2.6 + Math.sin(T / 1300 + i) * u * 0.03, y = cy + (h(i + 4) - 0.5) * R * 2.6, d = clamp(Math.hypot(x - mx, y - my) / (u * 0.2)); glow(c, "220,226,232", x, y, u * 0.16, 0.75 * d * (1 - clear) * k); }
  },
  argus(c, g, t, k, s, T) { // an easel with an abstract (never real) portrait; a peacock-feather eye disperses pearl light as you tilt
    const { cx, cy, u } = g, sh = s.x * 0.8 + s.y * 0.4;
    c.strokeStyle = "rgba(110,86,60," + k + ")"; lw(c, g, 3); line(c, cx - u * 0.18, cy + u * 0.4, cx, cy - u * 0.35); line(c, cx + u * 0.18, cy + u * 0.4, cx, cy - u * 0.35);
    c.fillStyle = "rgba(30,34,48," + k + ")"; c.fillRect(cx - u * 0.2, cy - u * 0.26, u * 0.4, u * 0.46); for (let i = 0; i < 6; i++) { c.fillStyle = "rgba(" + (90 + 20 * i) + "," + (80 + 12 * i) + "," + (110 - 6 * i) + "," + 0.4 * k + ")"; c.beginPath(); c.ellipse(cx + (h(i) - 0.5) * u * 0.25, cy - u * 0.05 + (h(i + 2) - 0.5) * u * 0.3, u * 0.06, u * 0.1, h(i + 7) * 3, 0, TAU); c.fill(); }
    const ex = cx, ey = cy - u * 0.03; for (let r = 4; r >= 0; r--) { const hue = [[40, 70, 90], [60, 110, 120], [150, 130, 80], [90, 80, 120], [20, 24, 40]][(r + Math.round(sh * 2) + 10) % 5]; c.fillStyle = "rgba(" + hue + "," + 0.85 * k + ")"; c.beginPath(); c.ellipse(ex + sh * u * 0.005 * r, ey, u * 0.014 * (r + 1), u * 0.02 * (r + 1), 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + sh; glow(c, P, ex + Math.cos(a) * u * 0.14, ey + Math.sin(a) * u * 0.14, u * 0.025, 0.4 * k); }
  },
  /* Theatre */
  dionysia(c, g, t, k, s, T) { // a projector beam full of dust; shadow-puppet silhouettes cross the back wall
    const { cx, cy, u, W } = g, sx = W * 0.05, sy = cy + u * 0.3 + s.y * u * 0.1, wx = cx + u * 0.3;
    c.fillStyle = "rgba(" + P + "," + 0.07 * k + ")"; c.beginPath(); c.moveTo(sx, sy); c.lineTo(wx, cy - u * 0.3); c.lineTo(wx, cy + u * 0.2); c.fill();
    c.fillStyle = "rgba(220,214,200," + 0.2 * k + ")"; c.fillRect(wx, cy - u * 0.3, u * 0.03, u * 0.5);
    for (let i = 0; i < 30; i++) { const q = h(i), x = lerp(sx, wx, q), sp = lerp(0, u * 0.25, q), y = lerp(sy, cy - u * 0.05, q) + (h(i + 3) - 0.5) * sp * 2 + Math.sin(T / 800 + i) * u * 0.005; c.fillStyle = "rgba(240,230,210," + 0.5 * k + ")"; c.fillRect(x, y, 1.5, 1.5); }
    const pq = ((T / 3000) % 1), px2 = lerp(cx - u * 0.3, wx - u * 0.02, pq); c.fillStyle = "rgba(4,4,8," + 0.85 * k + ")"; c.beginPath(); c.ellipse(px2, cy - u * 0.05, u * 0.05, u * 0.025, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(px2 + u * 0.05, cy - u * 0.08, u * 0.02, 0, TAU); c.fill(); line(c, px2 - u * 0.02, cy - u * 0.03, px2 - u * 0.03 + Math.sin(T / 200) * u * 0.01, cy + u * 0.03);
    glow(c, P, sx, sy, u * 0.06, 0.8 * k);
  },
  orpheus(c, g, t, k, s, T) { // a harp whose strings are rays of pearl light; pass your pointer across and the nearest string sounds
    const { cx, cy, u } = g, n = 12, mx = px(g, s);
    c.strokeStyle = rgbaHex("#c8a060", 0.8 * k); lw(c, g, 3); c.beginPath(); c.moveTo(cx - u * 0.25, cy + u * 0.35); c.quadraticCurveTo(cx - u * 0.3, cy - u * 0.4, cx + u * 0.25, cy - u * 0.35); c.stroke(); line(c, cx - u * 0.25, cy + u * 0.35, cx + u * 0.25, cy + u * 0.3);
    for (let i = 0; i < n; i++) { const q = i / (n - 1), x = lerp(cx - u * 0.22, cx + u * 0.22, q), top = lerp(cy - u * 0.25, cy - u * 0.34, q), near = clamp(1 - Math.abs(x - mx) / (u * 0.03)), amp = near * u * 0.012;
      c.strokeStyle = "rgba(" + P + "," + (0.35 + 0.5 * near) * k + ")"; lw(c, g, 0.8); c.beginPath(); for (let y = top; y <= cy + u * 0.33; y += u * 0.02) c.lineTo(x + Math.sin((y - top) / u * 40 - T / 60) * amp, y); c.stroke(); if (near > 0.3) glow(c, P, x, cy, u * 0.05, near * 0.6 * k); }
  },
  calliope(c, g, t, k, s, T) { // canal reflections rippling over a coffered ceiling; one book's spine stands proud; pull it
    const { cx, cy, u } = g, pull = clamp((s.y + 1) / 2) * 0.6 + seg(t, 0.6, 1) * 0.4;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { c.strokeStyle = "rgba(" + P + "," + 0.12 * k + ")"; lw(c, g); c.strokeRect(cx - u * 0.4 + i * u * 0.16, cy - u * 0.42 + j * u * 0.08, u * 0.14, u * 0.07); }
    for (let i = 0; i < 6; i++) { c.strokeStyle = "rgba(160,200,220," + 0.25 * k + ")"; c.beginPath(); for (let x = -u * 0.4; x < u * 0.4; x += u * 0.02) c.lineTo(cx + x, cy - u * 0.36 + i * u * 0.035 + Math.sin(x / u * 18 + T / 500 + i) * u * 0.008); c.stroke(); }
    for (let i = 0; i < 14; i++) { const x = cx - u * 0.35 + i * u * 0.05, hh = u * (0.12 + 0.04 * h(i)), out = i === 9 ? pull * u * 0.08 : 0; c.fillStyle = "rgba(" + (60 + 60 * h(i + 1) | 0) + "," + (40 + 30 * h(i + 2) | 0) + "," + (40 + 40 * h(i + 3) | 0) + "," + k + ")"; c.fillRect(x, cy + u * 0.2 - hh - out, u * 0.042, hh); if (i === 9) glow(c, AMB, x + u * 0.02, cy + u * 0.2 - hh - out, u * 0.06, pull * k); }
    c.fillStyle = "rgba(60,46,32," + k + ")"; c.fillRect(cx - u * 0.42, cy + u * 0.2, u * 0.84, u * 0.03);
  },
  games(c, g, t, k, s, T) { // a board of cool stone and slate tiles; a giant carved piece whose shadow slides with you
    const { cx, cy, u } = g, n = 8, sz = u * 0.08, sh = s.x * 0.8 + Math.sin(T / 2000) * 0.2;
    c.save(); c.translate(cx, cy + u * 0.08); c.transform(1, 0, -0.35, 0.5, 0, 0);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? "rgba(70,80,92," + k + ")" : "rgba(140,148,156," + 0.8 * k + ")"; c.fillRect((i - n / 2) * sz, (j - n / 2) * sz, sz, sz); }
    c.fillStyle = "rgba(4,6,10," + 0.5 * k + ")"; c.beginPath(); c.moveTo(-sz * 0.4, 0); c.lineTo(sz * 0.4, 0); c.lineTo(sz * 0.4 + sh * sz * 4, -sz * 3); c.lineTo(-sz * 0.4 + sh * sz * 4, -sz * 3); c.fill(); c.restore();
    c.fillStyle = "rgba(200,196,188," + k + ")"; c.beginPath(); c.moveTo(cx - u * 0.05, cy + u * 0.08); c.lineTo(cx + u * 0.05, cy + u * 0.08); c.lineTo(cx + u * 0.03, cy - u * 0.1); c.arc(cx, cy - u * 0.14, u * 0.04, 0.6, Math.PI - 0.6, true); c.closePath(); c.fill();
  },
  piano(c, g, t, k, s, T) { // a piano's inner action in slow motion; the hammer under your pointer strikes, its neighbours tremble
    const { cx, cy, u } = g, n = 16, mx = px(g, s);
    for (let i = 0; i < n; i++) { const x = cx - u * 0.4 + (i + 0.5) * u * 0.8 / n, near = clamp(1 - Math.abs(x - mx) / (u * 0.025)), wave = 0.5 + 0.5 * Math.sin(T / 420 + i * 0.7), strike = Math.max(near, seg(t, i / n * 0.8, i / n * 0.8 + 0.1) * (1 - seg(t, i / n * 0.8 + 0.1, i / n * 0.8 + 0.25)));
      const tr = clamp(1 - Math.abs(x - mx) / (u * 0.12)) * u * 0.004;
      c.strokeStyle = "rgba(" + P + "," + 0.5 * k + ")"; lw(c, g, 0.7); line(c, x + Math.sin(T / 30 + i) * tr, cy - u * 0.3, x - Math.sin(T / 30 + i) * tr, cy + u * 0.05);
      c.save(); c.translate(x, cy + u * 0.2); c.rotate(-0.5 * strike * wave - 0.05); c.fillStyle = "rgba(120,100,80," + k + ")"; c.fillRect(-u * 0.004, -u * 0.13, u * 0.008, u * 0.13); c.fillStyle = "rgba(220,210,190," + k + ")"; c.beginPath(); c.ellipse(0, -u * 0.14, u * 0.012, u * 0.018, 0, 0, TAU); c.fill(); c.restore(); }
    c.fillStyle = "rgba(20,16,14," + k + ")"; c.fillRect(cx - u * 0.42, cy + u * 0.22, u * 0.84, u * 0.04);
  },
  /* Foundry Quarter */
  forge(c, g, t, k, s, T) { // an unfinished blade, folded-steel pattern; the tempering colour line travels its edge; strike to spark
    const { cx, cy, u } = g, L = u * 0.8, q = (seg(t, 0, 1) + T / 6000) % 1;
    c.save(); c.translate(cx, cy); c.rotate(-0.12);
    c.fillStyle = "rgba(110,116,126," + k + ")"; c.beginPath(); c.moveTo(-L / 2, -u * 0.04); c.lineTo(L / 2 - u * 0.08, -u * 0.04); c.lineTo(L / 2, 0); c.lineTo(L / 2 - u * 0.08, u * 0.035); c.lineTo(-L / 2, u * 0.035); c.fill();
    c.strokeStyle = "rgba(200,206,214," + 0.3 * k + ")"; lw(c, g, 0.7); for (let i = 0; i < 18; i++) { c.beginPath(); for (let x = -L / 2; x < L / 2 - u * 0.08; x += u * 0.02) c.lineTo(x, -u * 0.035 + i * u * 0.0038 + Math.sin(x / u * 30 + i) * u * 0.004); c.stroke(); }
    const cols = ["220,200,140", "190,140,80", "110,110,170"]; cols.forEach((cc, i) => { const x = lerp(-L / 2, L / 2, (q + i * 0.05) % 1); c.fillStyle = "rgba(" + cc + "," + 0.8 * k + ")"; c.fillRect(x, u * 0.025, u * 0.03, u * 0.01); });
    c.fillStyle = "rgba(40,30,24," + k + ")"; c.fillRect(-L / 2 - u * 0.14, -u * 0.025, u * 0.14, u * 0.05); c.restore();
    const n = Math.min(14, Math.round(s.speed * 10)); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (h(i + Math.floor(T / 120)) - 0.5) * 2, r = u * 0.05 + h(i * 3) * u * 0.12; c.fillStyle = "rgba(255,200,120," + 0.8 * k + ")"; c.fillRect(px(g, s) + Math.cos(a) * r, py(g, s) + Math.sin(a) * r, 2 * g.dpr, 2 * g.dpr); }
  },
  daedalus(c, g, t, k, s, T) { // a wall of clockwork automata; wax-and-wood wings unfold when you align with the centre
    const { cx, cy, u } = g, al = clamp(1 - Math.hypot(s.x, s.y) / 0.6), open = Math.max(al, seg(t, 0.7, 1));
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const x = cx - u * 0.42 + i * u * 0.14, y = cy + u * 0.18 + j * u * 0.09; c.strokeStyle = rgbaHex("#b08850", 0.4 * k); lw(c, g, 0.8); c.save(); c.translate(x, y); c.rotate(T / 900 * ((i + j) % 2 ? 1 : -1)); ring(c, 0, 0, u * 0.03); line(c, -u * 0.03, 0, u * 0.03, 0); c.restore(); }
    for (const sd of [-1, 1]) { c.save(); c.translate(cx, cy - u * 0.05); c.scale(sd, 1); for (let f = 0; f < 9; f++) { const a = -0.2 - f * 0.12 * (0.3 + 0.7 * open); c.save(); c.rotate(a); c.fillStyle = "rgba(" + (225 - f * 6) + "," + (215 - f * 6) + "," + (190 - f * 6) + "," + 0.8 * k + ")"; c.beginPath(); c.ellipse(u * (0.1 + 0.2 * open), 0, u * (0.08 + 0.17 * open), u * 0.012, 0, 0, TAU); c.fill(); c.restore(); } c.restore(); }
    c.strokeStyle = "rgba(120,90,60," + k + ")"; lw(c, g, 2); line(c, cx - u * 0.04, cy - u * 0.05, cx + u * 0.04, cy - u * 0.05);
  },
  atlas(c, g, t, k, s, T) { // a canvas shade lit from behind (its weave a faint grid) over a calendar of unmarked days; pull it up
    const { cx, cy, u } = g, w = u * 0.56, hh = u * 0.6, x0 = cx - w / 2, y0 = cy - hh / 2, lift = clamp(0.25 + (s.y + 1) * 0.25 + seg(t, 0.5, 1) * 0.4, 0, 0.92);
    c.strokeStyle = "rgba(" + P + "," + 0.4 * k + ")"; lw(c, g); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) c.strokeRect(x0 + u * 0.03 + i * (w - u * 0.06) / 7, y0 + u * 0.08 + j * (hh - u * 0.12) / 5, (w - u * 0.06) / 7 - 2, (hh - u * 0.12) / 5 - 2);
    const sh = hh * (1 - lift); c.fillStyle = "rgba(210,196,170," + 0.85 * k + ")"; c.fillRect(x0, y0, w, sh); glow(c, AMB, cx, y0 + sh / 2, w * 0.6, 0.35 * k);
    c.strokeStyle = "rgba(150,130,100," + 0.35 * k + ")"; lw(c, g, 0.5); c.beginPath(); for (let x = x0; x < x0 + w; x += u * 0.012) { c.moveTo(x, y0); c.lineTo(x, y0 + sh); } for (let y = y0; y < y0 + sh; y += u * 0.012) { c.moveTo(x0, y); c.lineTo(x0 + w, y); } c.stroke();
    c.fillStyle = "rgba(90,70,50," + k + ")"; c.fillRect(x0 - u * 0.02, y0 + sh - u * 0.01, w + u * 0.04, u * 0.02);
  },
  iris(c, g, t, k, s, T) { // a prism on the sill disperses pearl light into restrained dusty rose, ochre and slate; sweep the bands
    const { cx, cy, u } = g, sw = s.x * 0.35 + Math.sin(T / 1600) * 0.08, bands = ["196,160,160", "200,176,120", "150,160,150", "130,146,170", "150,140,170"];
    c.fillStyle = "rgba(" + P + "," + 0.18 * k + ")"; c.beginPath(); c.moveTo(-10, cy - u * 0.02); c.lineTo(cx - u * 0.05, cy - u * 0.01); c.lineTo(cx - u * 0.05, cy + u * 0.01); c.lineTo(-10, cy + u * 0.02); c.fill();
    bands.forEach((b, i) => { const a0 = sw - 0.1 + i * 0.05, a1 = a0 + 0.05, L = u; c.fillStyle = "rgba(" + b + "," + 0.42 * k + ")"; c.beginPath(); c.moveTo(cx + u * 0.04, cy); c.lineTo(cx + Math.cos(a0) * L, cy + Math.sin(a0) * L); c.lineTo(cx + Math.cos(a1) * L, cy + Math.sin(a1) * L); c.fill(); });
    c.fillStyle = "rgba(220,228,236," + 0.6 * k + ")"; c.strokeStyle = "rgba(" + P + "," + k + ")"; lw(c, g); c.beginPath(); c.moveTo(cx, cy - u * 0.08); c.lineTo(cx + u * 0.07, cy + u * 0.05); c.lineTo(cx - u * 0.07, cy + u * 0.05); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "rgba(60,54,48," + k + ")"; c.fillRect(cx - u * 0.3, cy + u * 0.05, u * 0.6, u * 0.025);
  },
  /* Harbor */
  midas(c, g, t, k, s, T) { // PROTECTED: stone and light only. Three arches whose shadows meet in one line at one angle of light
    const { cx, cy, u } = g, ang = s.x * 0.6 + Math.sin(T / 1800) * 0.15, fy = cy + u * 0.25, al = 1 - clamp(Math.abs(ang) / 0.12);
    for (let i = -1; i <= 1; i++) { const x = cx + i * u * 0.2; c.fillStyle = "rgba(4,6,10," + 0.45 * k + ")"; c.beginPath(); c.moveTo(x - u * 0.05, fy); c.lineTo(x + u * 0.05, fy); c.lineTo(cx + Math.sin(ang) * u * 0.4 + u * 0.01, fy + u * 0.18); c.lineTo(cx + Math.sin(ang) * u * 0.4 - u * 0.01, fy + u * 0.18); c.fill();
      c.strokeStyle = rgbaHex("#cbb27a", 0.7 * k); lw(c, g, 2); c.beginPath(); c.moveTo(x - u * 0.07, fy); c.lineTo(x - u * 0.07, cy - u * 0.05); c.arc(x, cy - u * 0.05, u * 0.07, Math.PI, 0); c.lineTo(x + u * 0.07, fy); c.stroke(); }
    if (al > 0) { c.strokeStyle = "rgba(255,230,170," + al * k + ")"; lw(c, g, 1); line(c, cx, fy, cx, fy + u * 0.18); glow(c, "255,230,170", cx, fy + u * 0.18, u * 0.04, al * k); }
  },
  icarus(c, g, t, k, s, T) { // a signal lantern with brass shutters casting a turning fan of pearl light; an unhurried feather
    const { cx, cy, u, W } = g, rot = T / 1500 + s.crank * 0.4;
    c.fillStyle = "rgba(" + P + "," + 0.06 * k + ")"; for (let i = 0; i < 3; i++) { const a = rot + i * TAU / 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a - 0.12) * W, cy + Math.sin(a - 0.12) * W * 0.3); c.lineTo(cx + Math.cos(a + 0.12) * W, cy + Math.sin(a + 0.12) * W * 0.3); c.fill(); }
    c.fillStyle = rgbaHex("#b08850", k); c.fillRect(cx - u * 0.04, cy - u * 0.05, u * 0.08, u * 0.1); glow(c, "255,240,210", cx, cy, u * 0.06, k);
    c.fillStyle = "rgba(40,50,66," + k + ")"; c.fillRect(cx - u * 0.02, cy + u * 0.05, u * 0.04, u * 0.35);
    const fx = cx + u * 0.25 + Math.sin(T / 1300) * u * 0.08, fy = cy - u * 0.2 + ((T / 60) % (u * 0.5)); c.save(); c.translate(fx, fy); c.rotate(Math.sin(T / 900) * 0.6); c.fillStyle = "rgba(240,236,226," + 0.85 * k + ")"; c.beginPath(); c.ellipse(0, 0, u * 0.03, u * 0.008, 0, 0, TAU); c.fill(); c.restore();
  },
  odyssey(c, g, t, k, s, T) { // a gilded bow rail and a chart table with an inked chart of an invented sea; your pointer parts the fog
    const { cx, cy, u, W } = g, mx = px(g, s), my = py(g, s);
    c.fillStyle = "rgba(200,186,150," + 0.8 * k + ")"; c.fillRect(cx - u * 0.3, cy - u * 0.05, u * 0.6, u * 0.3);
    c.strokeStyle = "rgba(60,50,40," + 0.7 * k + ")"; lw(c, g, 0.8); c.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, r = u * (0.08 + 0.02 * Math.sin(a * 5 + 1)); c.lineTo(cx - u * 0.12 + Math.cos(a) * r, cy + u * 0.1 + Math.sin(a) * r * 0.6); } c.closePath(); c.stroke();
    c.setLineDash([u * 0.01, u * 0.01]); line(c, cx - u * 0.04, cy + u * 0.1, cx + u * 0.2, cy + u * 0.02); c.setLineDash([]);
    c.strokeStyle = rgbaHex("#c8a060", k); lw(c, g, 3); c.beginPath(); c.moveTo(0, cy + u * 0.35); c.quadraticCurveTo(cx, cy + u * 0.22, W, cy + u * 0.35); c.stroke();
    for (let i = 0; i < 10; i++) { const x = ((h(i) * W + T * 0.02 * u * 0.01) % (W + u * 0.4)) - u * 0.2, y = cy - u * 0.15 + h(i + 5) * u * 0.4, d = clamp(Math.hypot(x - mx, y - my) / (u * 0.25)); glow(c, "200,210,220", x, y, u * 0.2, 0.35 * d * k); }
  },
  quartermaster(c, g, t, k, s, T) { // stacked crates with generic stencils, chalk tallies on a beam, and a hoist you haul
    const { cx, cy, u } = g, haul = clamp(0.3 + (-s.y + 1) * 0.3 + seg(t, 0.5, 1) * 0.3);
    c.fillStyle = "rgba(40,32,24," + k + ")"; c.fillRect(cx - u * 0.45, cy - u * 0.34, u * 0.9, u * 0.03);
    c.strokeStyle = "rgba(" + P + "," + 0.6 * k + ")"; lw(c, g, 0.8); for (let i = 0; i < 4; i++) { const x = cx - u * 0.4 + i * u * 0.035; line(c, x, cy - u * 0.33, x, cy - u * 0.31); } line(c, cx - u * 0.41, cy - u * 0.31, cx - u * 0.27, cy - u * 0.33);
    for (const [x, y] of [[-0.3, 0.2], [-0.15, 0.2], [-0.22, 0.06]]) { c.fillStyle = "rgba(90,70,48," + k + ")"; c.fillRect(cx + x * u, cy + y * u, u * 0.13, u * 0.13); c.strokeStyle = "rgba(220,210,190," + 0.5 * k + ")"; c.strokeRect(cx + x * u + u * 0.03, cy + y * u + u * 0.04, u * 0.07, u * 0.05); }
    const hx = cx + u * 0.22, cy2 = cy + u * 0.3 - haul * u * 0.45; c.strokeStyle = "rgba(200,180,140," + 0.8 * k + ")"; line(c, hx, cy - u * 0.31, hx, cy2); ring(c, hx, cy - u * 0.28, u * 0.025);
    c.fillStyle = "rgba(110,86,58," + k + ")"; c.fillRect(hx - u * 0.065, cy2, u * 0.13, u * 0.13);
  },
};
export const SCENE_IDS = Object.freeze(Object.keys(SCENES));

/* ---- Full journeys (Immersive): passage and interior preview after the threshold scene above. ----
   Same signature as the scenes. Each paints its own opaque background (the district pilot crossfades acts over midnight).
   Interiors are PLANNED placeholders; the pilot labels them on screen. */
const persp = (g, d) => { const vx = g.W / 2, vy = g.H * 0.5; return { vx, vy, x: (x) => vx + (x - vx) * d, y: (y) => vy + (y - vy) * d }; };
export const JOURNEYS = {
  elysium: {
    passage(c, g, t, k, s, T) { // a colonnade along the black pool; every column is doubled in the water; petals gather where you rest
      const { W, H, u } = g, hz = H * 0.56;
      c.fillStyle = "#070a14"; c.fillRect(0, 0, W, hz); c.fillStyle = "#020308"; c.fillRect(0, hz, W, H - hz);
      glow(c, "200,210,235", W / 2, hz, u * 0.5, 0.35);
      for (let i = 9; i >= 0; i--) { const z = ((i / 10) + t * 1.4) % 1, d = 0.05 + Math.pow(z, 2) * 1.6, a = Math.min(1, z * 4) * (z > 0.9 ? (1 - z) * 10 : 1);
        for (const sd of [-1, 1]) { const x = W / 2 + sd * W * 0.32 * d, w = u * 0.05 * d, h = H * 0.42 * d;
          c.fillStyle = "rgba(205,210,220," + 0.7 * a + ")"; c.fillRect(x - w / 2, hz - h, w, h);
          c.fillStyle = "rgba(205,210,220," + 0.16 * a + ")"; for (let r = 0; r < 6; r++) c.fillRect(x - w / 2 + Math.sin(T / 500 + r + i) * w * 0.15, hz + r * h / 6, w, h / 7); } }
      c.strokeStyle = "rgba(" + P + ",0.25)"; lw(c, g); line(c, 0, hz, W, hz);
      const mx = px(g, s); for (let i = 0; i < 14; i++) { const x = lerp(W * h(i), mx, clamp(s.dwell / 2500) * 0.7), y = hz + (0.08 + h(i + 3) * 0.35) * (H - hz) + Math.sin(T / 900 + i) * u * 0.01; c.fillStyle = "rgba(240,210,215,0.85)"; c.beginPath(); c.ellipse(x, y, u * 0.01, u * 0.005, T / 1200 + i, 0, TAU); c.fill(); }
    },
    interior(c, g, t, k, s, T) { // the still cella: a moon oculus over a circular pool; linger and your own ripple spreads (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.62, R = Math.min(W * 0.42, u * 0.5);
      c.fillStyle = "#06080f"; c.fillRect(0, 0, W, H);
      glow(c, "210,220,240", cx, H * 0.08, u * 0.35, 0.6); c.fillStyle = "rgba(10,14,24,1)"; c.fillRect(cx - R * 1.3, H * 0.12, R * 0.12, H); c.fillRect(cx + R * 1.18, H * 0.12, R * 0.12, H);
      c.fillStyle = "rgba(2,3,7,1)"; c.beginPath(); c.ellipse(cx, cy, R, R * 0.32, 0, 0, TAU); c.fill();
      glow(c, "210,220,240", cx, cy - R * 0.05, R * 0.25, 0.5); c.strokeStyle = "rgba(" + P + ",0.35)"; lw(c, g); c.beginPath(); c.ellipse(cx, cy, R, R * 0.32, 0, 0, TAU); c.stroke();
      const rx = cx + s.x * R * 0.7, ry = cy + s.y * R * 0.2, n = s.dwell > 400 ? 4 : 2;
      for (let i = 0; i < n; i++) { const q = ((T / 2600) + i / n) % 1; c.strokeStyle = "rgba(" + P + "," + (1 - q) * 0.45 + ")"; c.beginPath(); c.ellipse(rx, ry, R * 0.5 * q, R * 0.16 * q, 0, 0, TAU); c.stroke(); }
    },
  },
  bastion: {
    passage(c, g, t, k, s, T) { // up the tower stair: landings spiral past, arrow slits hold a steady amber; lift your pointer to carry the lantern higher
      const { W, H, u } = g, cx = W / 2, cy = H * 0.5, D = Math.hypot(W, H) * 0.6, lift = clamp(0.5 - s.y * 0.5);
      c.fillStyle = "#0c0f17"; c.fillRect(0, 0, W, H);
      for (let i = 11; i >= 0; i--) { const z = ((i / 12) + t * 1.6) % 1, r = Math.pow(z, 2.2) * D + 2, rot = i * 0.5 - t * 4;
        c.strokeStyle = "rgba(60,66,80," + Math.min(1, z * 3) + ")"; c.lineWidth = 2 + r * 0.06; c.beginPath(); c.arc(cx, cy, r, rot, rot + Math.PI * 1.4); c.stroke();
        glow(c, AMB, cx + Math.cos(rot + 1.6) * r, cy + Math.sin(rot + 1.6) * r, 4 + r * 0.05, Math.min(1, z * 3) * 0.7); }
      glow(c, AMB, cx + s.x * u * 0.2, cy - lift * u * 0.25, u * (0.08 + 0.1 * lift), 0.8); glow(c, "255,236,200", cx + s.x * u * 0.2, cy - lift * u * 0.25, u * 0.02, 1);
    },
    interior(c, g, t, k, s, T) { // the storeroom under the beacon: plain labelled shelves (no contents named), a roof hatch and the brazier you raise (planned placeholder)
      const { W, H, u } = g, cx = W / 2, lift = Math.max(clamp(0.5 - s.y * 0.6), seg(t, 0.6, 1) * 0.6);
      c.fillStyle = "#10131b"; c.fillRect(0, 0, W, H);
      const sw = Math.min(W * 0.8, u * 1.4), x0 = cx - sw / 2;
      for (let r = 0; r < 4; r++) { const y = H * (0.42 + r * 0.13); c.fillStyle = "#2a2219"; c.fillRect(x0, y, sw, u * 0.015);
        for (let i = 0; i < 9; i++) { const bx = x0 + (i + 0.15) * sw / 9, bh = u * (0.05 + 0.03 * h(i + r * 9)); c.fillStyle = "rgba(" + (70 + 30 * h(i * 3 + r) | 0) + ",60,48,1)"; c.fillRect(bx, y - bh, sw / 9 * 0.7, bh); c.fillStyle = "rgba(220,210,190,0.5)"; c.fillRect(bx + sw / 9 * 0.2, y - bh * 0.6, sw / 9 * 0.3, bh * 0.15); } }
      c.fillStyle = "#05070c"; c.fillRect(cx - u * 0.12, 0, u * 0.24, H * 0.2); glow(c, AMB, cx, H * 0.1, u * (0.15 + 0.25 * lift), 0.4 + 0.5 * lift); glow(c, "255,236,200", cx, H * 0.12, u * 0.03, 0.6 + 0.4 * lift);
      c.fillStyle = "rgba(" + AMB + "," + 0.06 * (1 + lift) + ")"; c.beginPath(); c.moveTo(cx - u * 0.12, H * 0.2); c.lineTo(cx + u * 0.12, H * 0.2); c.lineTo(cx + sw * 0.4, H); c.lineTo(cx - sw * 0.4, H); c.fill();
    },
  },
  continuity: {
    passage(c, g, t, k, s, T) { // walking the arcade: the lit relay runs ahead of you, arch to arch; move and it runs faster
      const { W, H, u } = g, vx = W / 2, vy = H * 0.52;
      c.fillStyle = "#0b0e16"; c.fillRect(0, 0, W, H); c.fillStyle = "#07090f"; c.beginPath(); c.moveTo(0, H); c.lineTo(vx, vy); c.lineTo(W, H); c.fill();
      const run = t * 1.4 + s.speed * 0.05;
      for (let i = 11; i >= 0; i--) { const z = ((i / 12) + t * 1.2) % 1, d = 0.04 + Math.pow(z, 2) * 1.5, a = Math.min(1, z * 4) * (z > 0.9 ? (1 - z) * 10 : 1), w = W * 0.7 * d, hh = H * 0.8 * d;
        c.strokeStyle = "rgba(" + P + "," + 0.3 * a + ")"; c.lineWidth = 1 + d * 5; c.beginPath(); c.moveTo(vx - w / 2, vy + hh * 0.5); c.lineTo(vx - w / 2, vy - hh * 0.1); c.arc(vx, vy - hh * 0.1, w / 2, Math.PI, 0); c.lineTo(vx + w / 2, vy + hh * 0.5); c.stroke();
        const lit = ((i / 12) - (run % 1) + 1) % 1 < 0.25 ? 1 : 0.15; for (const sd of [-1, 1]) glow(c, AMB, vx + sd * w / 2, vy - hh * 0.05, u * 0.05 * d + 2, lit * a); }
    },
    interior(c, g, t, k, s, T) { // where the relay ends: one unlit lantern on a plinth, left for the next person. Bring your pointer to it and it takes the flame (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.55, mx = px(g, s), my = py(g, s), near = clamp(1 - Math.hypot(mx - cx, my - cy) / (u * 0.25)), lit = Math.max(near, seg(t, 0.75, 1));
      c.fillStyle = "#0a0d15"; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 7; i++) { const x = cx + (i - 3) * Math.min(W, u * 1.5) * 0.15; c.strokeStyle = "rgba(" + P + ",0.12)"; lw(c, g); c.beginPath(); c.arc(x, H * 0.3, Math.min(W, u * 1.5) * 0.07, Math.PI, 0); c.stroke(); glow(c, AMB, x, H * 0.33, u * 0.04, i === 3 ? 0 : 0.35); }
      c.fillStyle = "#1c2230"; c.fillRect(cx - u * 0.06, cy, u * 0.12, H - cy); c.fillStyle = "#2a3142"; c.fillRect(cx - u * 0.08, cy - u * 0.015, u * 0.16, u * 0.02);
      c.fillStyle = lit > 0.5 ? "rgba(255,210,140,1)" : "rgba(60,66,80,1)"; c.fillRect(cx - u * 0.025, cy - u * 0.09, u * 0.05, u * 0.07); c.strokeStyle = "rgba(200,170,110,0.8)"; c.strokeRect(cx - u * 0.025, cy - u * 0.09, u * 0.05, u * 0.07);
      glow(c, AMB, cx, cy - u * 0.055, u * (0.05 + 0.25 * lit), lit); glow(c, AMB, mx, my, u * 0.06, 0.5 * (1 - lit));
    },
  },
};


/* ---- Journeys, batch 2: Sanctum and Acropolis ---- */
const recede = (t, i, n, sp = 1.3) => { const z = ((i / n) + t * sp) % 1; return { z, d: 0.04 + Math.pow(z, 2) * 1.6, a: Math.min(1, z * 4) * (z > 0.9 ? (1 - z) * 10 : 1) }; };
Object.assign(JOURNEYS, {
  observatory: {
    passage(c, g, t, k, s, T) { // the meridian corridor: ribbed half-domes recede, a pearl meridian runs ahead; crank and the ribs turn
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5;
      c.fillStyle = "#080c18"; c.fillRect(0, 0, W, H);
      for (let i = 11; i >= 0; i--) { const { d, a } = recede(t, i, 12), r = Math.hypot(W, H) * 0.45 * d, rot = s.crank * 0.2 + i * 0.1;
        c.strokeStyle = rgbaHex("#b8875a", 0.55 * a); c.lineWidth = 1 + d * 6; c.beginPath(); c.arc(vx, vy, r, Math.PI + rot * 0.1, Math.PI * 2 + rot * 0.1); c.stroke();
        c.strokeStyle = "rgba(" + P + "," + 0.12 * a + ")"; c.lineWidth = 1; for (let j = 1; j < 6; j++) { const q = Math.PI + j / 6 * Math.PI + rot * 0.3; line(c, vx + Math.cos(q) * r * 0.9, vy + Math.sin(q) * r * 0.9, vx + Math.cos(q) * r, vy + Math.sin(q) * r); } }
      c.strokeStyle = "rgba(" + P + ",0.85)"; lw(c, g, 0.8); line(c, vx, H, vx, vy); glow(c, P, vx, vy, u * 0.08, 0.8);
    },
    interior(c, g, t, k, s, T) { // under the dome: the slit follows your crank; aim the telescope at the faint star and a constellation resolves
      const { W, H, u } = g, cx = W / 2, cy = H * 0.95, R = Math.min(W * 0.48, H * 0.9), slit = -Math.PI / 2 + s.x * 0.9, star = -Math.PI / 2 + 0.35;
      c.fillStyle = "#0a0f1c"; c.fillRect(0, 0, W, H);
      c.strokeStyle = rgbaHex("#b8875a", 0.35); lw(c, g); for (let i = 1; i < 12; i++) { const q = Math.PI + i / 12 * Math.PI; line(c, cx, cy, cx + Math.cos(q) * R, cy + Math.sin(q) * R); } for (let j = 1; j < 4; j++) ring(c, cx, cy, R * j / 4, Math.PI, TAU);
      c.save(); c.translate(cx, cy); c.rotate(slit + Math.PI / 2); c.fillStyle = "#03050a"; c.fillRect(-R * 0.05, -R, R * 0.1, R * 0.8); c.restore();
      const al = 1 - clamp(Math.abs(slit - star) / 0.15), sx = cx + Math.cos(slit) * R * 0.92, sy = cy + Math.sin(slit) * R * 0.92;
      glow(c, P, cx + Math.cos(star) * R * 0.92, cy + Math.sin(star) * R * 0.92, u * 0.02, 0.3 + 0.7 * al);
      c.strokeStyle = rgbaHex("#c8a060", 0.9); lw(c, g, 5); line(c, cx, cy - R * 0.15, lerp(cx, sx, 0.55), lerp(cy - R * 0.15, sy, 0.55));
      if (al > 0.2) { c.strokeStyle = "rgba(" + P + "," + al + ")"; lw(c, g, 0.8); c.beginPath(); for (let i = 0; i < 5; i++) { const q = star + (h(i) - 0.5) * 0.5, rr = R * (0.6 + h(i + 2) * 0.3); i ? c.lineTo(cx + Math.cos(q) * rr, cy + Math.sin(q) * rr) : c.moveTo(cx + Math.cos(q) * rr, cy + Math.sin(q) * rr); } c.stroke(); }
    },
  },
  aether: {
    passage(c, g, t, k, s, T) { // rising through the glass layers: cloud bands fall past and each glass ring widens as you pass it; tilt leans the air
      const { W, H, u } = g, cx = W / 2 + s.x * W * 0.05, cy = H * 0.5;
      const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#0d1a2e"); sky.addColorStop(1, "#1c2a3c"); c.fillStyle = sky; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 10; i++) { const y = ((h(i) + t * 1.2) % 1) * H * 1.2 - H * 0.1; glow(c, "200,215,230", (h(i + 5) * W + s.x * W * 0.1 * h(i)), y, u * (0.2 + 0.2 * h(i + 1)), 0.25); }
      for (let i = 5; i >= 0; i--) { const { d, a } = recede(t, i, 6, 0.9); c.strokeStyle = "rgba(" + (i % 2 ? "180,210,230" : P) + "," + 0.5 * a + ")"; c.lineWidth = 1 + d * 3; c.beginPath(); c.ellipse(cx, cy, W * 0.5 * d, H * 0.18 * d * (1 + s.y * 0.3), s.x * 0.2, 0, TAU); c.stroke(); }
    },
    interior(c, g, t, k, s, T) { // the weather-glass hall: tall glass columns whose haze, wind lines and drift lean the way you tilt (fictional air, no live data)
      const { W, H, u } = g, n = W > H ? 7 : 4, sp = Math.min(W * 0.86, u * 1.6) / n;
      c.fillStyle = "#0b1322"; c.fillRect(0, 0, W, H);
      for (let i = 0; i < n; i++) { const x = W / 2 + (i - (n - 1) / 2) * sp, y0 = H * 0.18, hh = H * 0.64, lvl = 0.3 + 0.4 * h(i) + s.y * 0.15;
        c.strokeStyle = "rgba(" + P + ",0.35)"; lw(c, g); c.strokeRect(x - sp * 0.3, y0, sp * 0.6, hh);
        c.fillStyle = "rgba(170,200,225,0.16)"; c.fillRect(x - sp * 0.3, y0 + hh * (1 - lvl), sp * 0.6, hh * lvl);
        c.strokeStyle = "rgba(220,230,240,0.35)"; for (let j = 0; j < 4; j++) { const y = y0 + hh * (0.2 + j * 0.2); c.beginPath(); for (let x2 = -sp * 0.28; x2 < sp * 0.28; x2 += sp * 0.04) c.lineTo(x + x2, y + Math.sin(x2 / sp * 12 + T / 600 + j + i) * sp * 0.03 + s.x * x2 * 0.2); c.stroke(); } }
      glow(c, "200,225,240", W / 2, H * 0.1, u * 0.4, 0.3);
    },
  },
  academia: {
    passage(c, g, t, k, s, T) { // a corridor of slate boards; chalk constructions slide past, and your pointer leaves its own chalk line
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5;
      c.fillStyle = "#101418"; c.fillRect(0, 0, W, H);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.34 * d, w = W * 0.12 * d, hh = H * 0.3 * d;
        c.fillStyle = "rgba(30,40,44," + a + ")"; c.fillRect(x - w / 2, vy - hh / 2, w, hh); c.strokeStyle = "rgba(" + P + "," + 0.6 * a + ")"; c.lineWidth = 1; ring(c, x, vy, hh * 0.25 * (0.5 + h(i)), 0, TAU * (0.4 + 0.6 * h(i + sd))); line(c, x - w * 0.3, vy + hh * 0.3, x + w * 0.3, vy + hh * 0.3 - hh * 0.2 * h(i + 7)); } }
      // the trail lives on the input state (the geometry object is rebuilt every frame)
      s.trail = s.trail || []; if (s.speed > 0.02) { s.trail.push([px(g, s), py(g, s)]); if (s.trail.length > 30) s.trail.shift(); }
      c.strokeStyle = "rgba(" + P + ",0.8)"; lw(c, g, 1.2); c.setLineDash([u * 0.01, u * 0.004]); c.beginPath(); s.trail.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]);
    },
    interior(c, g, t, k, s, T) { // the lecture theatre: tiers of benches face a great slate where a pentagon-in-circle constructs itself; your chalk joins it
      const { W, H, u } = g, cx = W / 2, by = H * 0.38, R = Math.min(W * 0.18, H * 0.2), f = seg(t, 0.05, 0.85);
      c.fillStyle = "#0e1216"; c.fillRect(0, 0, W, H); c.fillStyle = "#1c2629"; c.fillRect(cx - R * 2.2, by - R * 1.4, R * 4.4, R * 2.8);
      c.strokeStyle = "rgba(" + P + ",0.85)"; lw(c, g, 1.1); ring(c, cx, by, R, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, f * 2));
      const pts = Array.from({ length: 5 }, (_, i) => [cx + Math.cos(-Math.PI / 2 + i * TAU / 5) * R, by + Math.sin(-Math.PI / 2 + i * TAU / 5) * R]), m = Math.floor(clamp((f - 0.5) * 2) * 5);
      c.beginPath(); for (let i = 0; i <= m; i++) { const [x, y] = pts[i % 5]; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      const [lx, ly] = pts[m % 5]; c.setLineDash([u * 0.01, u * 0.006]); line(c, lx, ly, px(g, s), py(g, s)); c.setLineDash([]); glow(c, P, px(g, s), py(g, s), u * 0.03, 0.6);
      for (let r = 0; r < 5; r++) { c.strokeStyle = "rgba(120,96,64," + (0.8 - r * 0.1) + ")"; lw(c, g, 3); c.beginPath(); c.ellipse(cx, H * 1.05, W * (0.3 + r * 0.1), H * (0.2 + r * 0.06), 0, Math.PI, TAU); c.stroke(); }
    },
  },
  archimedes: {
    passage(c, g, t, k, s, T) { // inside the screw: the helix turns around you and water climbs the flights; lift your pointer to raise it
      const { W, H, u } = g, cx = W / 2, cy = H * 0.5, lvl = clamp(0.5 - s.y * 0.45);
      c.fillStyle = "#0a1218"; c.fillRect(0, 0, W, H);
      for (let i = 13; i >= 0; i--) { const { d, a } = recede(t, i, 14, 1.1), r = Math.hypot(W, H) * 0.45 * d, rot = T / 700 + i * 0.45;
        c.strokeStyle = rgbaHex(g.acc, 0.6 * a); c.lineWidth = 1 + d * 5; c.beginPath(); c.arc(cx, cy, r, rot, rot + Math.PI * 1.2); c.stroke();
        c.strokeStyle = "rgba(120,170,200," + 0.5 * a + ")"; c.beginPath(); c.arc(cx, cy, r * 0.97, Math.PI * (0.5 - lvl * 0.5), Math.PI * (0.5 + lvl * 0.5)); c.stroke(); }
    },
    interior(c, g, t, k, s, T) { // the waterworks: a paddle wheel under a sluice; lift the gate and the wheel speeds with the water
      const { W, H, u } = g, cx = W * 0.55, cy = H * 0.58, R = Math.min(W, H) * 0.3, gate = clamp(0.5 - s.y * 0.5), rot = T / 1000 * (0.4 + 2 * gate);
      c.fillStyle = "#0b1218"; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(120,170,200,0.35)"; c.fillRect(0, cy - R * 1.05, cx - R * 0.2, R * 0.12 * (0.2 + gate)); c.fillRect(cx - R * 0.3, cy - R * 1.05, R * 0.12 * (0.2 + gate) + 2, R * 1.2);
      c.fillStyle = "#2a2218"; c.fillRect(cx - R * 0.45, cy - R * 1.2 - gate * R * 0.3, R * 0.06, R * 0.3);
      c.strokeStyle = rgbaHex(g.acc, 0.8); lw(c, g, 3); ring(c, cx, cy, R); ring(c, cx, cy, R * 0.15); for (let i = 0; i < 12; i++) { const a = rot + i / 12 * TAU; line(c, cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.fillStyle = "rgba(90,70,50,1)"; c.save(); c.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.rotate(a); c.fillRect(-R * 0.02, -R * 0.08, R * 0.12, R * 0.16); c.restore(); }
      c.fillStyle = "rgba(60,100,130,0.5)"; c.fillRect(0, cy + R * 0.85, W, H);
    },
  },
  aesthetica: {
    passage(c, g, t, k, s, T) { // a mosaic gallery: both walls are tesserae whose nacre sheen follows your viewing angle
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, ang = Math.atan2(s.y, s.x);
      c.fillStyle = "#14131a"; c.fillRect(0, 0, W, H);
      for (let i = 13; i >= 0; i--) { const { d, a } = recede(t, i, 14, 1.1); for (const sd of [-1, 1]) for (let j = 0; j < 6; j++) { const x = vx + sd * W * 0.4 * d, y = vy + (j - 2.5) * H * 0.12 * d, sz = H * 0.1 * d, sh = 0.5 + 0.5 * Math.cos(ang * 2 + i * 0.6 + j);
        c.fillStyle = "rgba(" + (200 + 40 * sh | 0) + "," + (192 + 30 * sh | 0) + "," + (186 + 46 * (1 - sh) | 0) + "," + 0.7 * a + ")"; c.fillRect(x - sz / 2, y - sz / 2, sz * 0.92, sz * 0.92); } }
    },
    interior(c, g, t, k, s, T) { // the apse rosette: scattered tiles fall into a pattern where you bring your pointer (align)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.48, R = Math.min(W, H) * 0.42, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#121118"; c.fillRect(0, 0, W, H); glow(c, "240,230,220", cx, cy, R * 1.2, 0.18);
      for (let r = 1; r <= 6; r++) for (let i = 0; i < r * 8; i++) { const a = i / (r * 8) * TAU, rr = R * r / 6.5, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, near = Math.max(clamp(1 - Math.hypot(x - mx, y - my) / (R * 0.5)), seg(t, 0.7, 1)), j = (1 - near) * R * 0.08;
        const sh = 0.5 + 0.5 * Math.cos(a * 3 + r + T / 1500); c.fillStyle = "rgba(" + (205 + 35 * sh | 0) + "," + (194 + 30 * sh | 0) + "," + (188 + 40 * (1 - sh) | 0) + "," + (0.4 + 0.5 * near) + ")";
        c.save(); c.translate(x + (h(i * r) - 0.5) * j, y + (h(i + r * 3) - 0.5) * j); c.rotate(a + (1 - near) * (h(i + r) - 0.5) * 2); c.fillRect(-R * 0.025, -R * 0.025, R * 0.05, R * 0.05); c.restore(); }
    },
  },
});
/* ---- Journeys, batch 3: Civic Forum (polis, records, privacy, aegis; continuity shipped in #86) ---- */
Object.assign(JOURNEYS, {
  polis: {
    passage(c, g, t, k, s, T) { // along the open stoa: columns stream past and their shadows sweep the paving; your pointer is the sun
      const { W, H, u } = g, vx = W / 2, vy = H * 0.46, sun = s.x * 0.9;
      c.fillStyle = "#0d1018"; c.fillRect(0, 0, W, vy); c.fillStyle = "#151821"; c.beginPath(); c.moveTo(0, H); c.lineTo(vx, vy); c.lineTo(W, H); c.lineTo(W, vy); c.lineTo(0, vy); c.fill();
      glow(c, "235,225,200", vx - sun * W * 0.4, vy - H * 0.2, u * 0.4, 0.35);
      for (let i = 11; i >= 0; i--) { const { d, a } = recede(t, i, 12); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.36 * d, w = u * 0.055 * d, hh = H * 0.7 * d, fy = vy + (H - vy) * d * 0.9;
        c.fillStyle = "rgba(4,6,12," + 0.5 * a + ")"; c.beginPath(); c.moveTo(x - w / 2, fy); c.lineTo(x + w / 2, fy); c.lineTo(x + w / 2 + sun * W * 0.5 * d, fy + H * 0.05 * d); c.lineTo(x - w / 2 + sun * W * 0.5 * d, fy + H * 0.05 * d); c.fill();
        c.fillStyle = "rgba(215,212,205," + 0.75 * a + ")"; c.fillRect(x - w / 2, fy - hh, w, hh); c.fillStyle = "rgba(235,230,220," + 0.8 * a + ")"; c.fillRect(x - w * 0.8, fy - hh - w * 0.4, w * 1.6, w * 0.4); } }
    },
    interior(c, g, t, k, s, T) { // the assembly: empty tiered benches round a sundial floor; move the sun and the hour lines light as the gnomon's shadow crosses (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.7, R = Math.min(W * 0.46, u * 0.75), sun = -Math.PI / 2 + s.x * 1.2 + (t - 0.5) * 0.4;
      c.fillStyle = "#0c0f17"; c.fillRect(0, 0, W, H); glow(c, "235,225,200", cx + Math.cos(sun) * R, H * 0.1, u * 0.35, 0.4);
      for (let r = 6; r >= 1; r--) { c.strokeStyle = "rgba(" + P + "," + (0.1 + r * 0.03) + ")"; lw(c, g, 1 + r * 0.4); c.beginPath(); c.ellipse(cx, cy, R * (0.4 + r * 0.11), R * (0.4 + r * 0.11) * 0.36, 0, Math.PI, TAU); c.stroke(); }
      c.fillStyle = "rgba(30,34,44,1)"; c.beginPath(); c.ellipse(cx, cy, R * 0.38, R * 0.13, 0, 0, TAU); c.fill();
      const sh = sun + Math.PI; for (let i = 0; i < 11; i++) { const a = Math.PI + 0.15 + i / 10 * (Math.PI - 0.3), on = Math.abs(((a - sh) % TAU + TAU + Math.PI) % TAU - Math.PI) < 0.14;
        c.strokeStyle = on ? "rgba(255,214,150,0.95)" : "rgba(" + P + ",0.25)"; lw(c, g, on ? 1.6 : 0.8); line(c, cx + Math.cos(a) * R * 0.12, cy + Math.sin(a) * R * 0.04, cx + Math.cos(a) * R * 0.36, cy + Math.sin(a) * R * 0.125); if (on) glow(c, AMB, cx + Math.cos(a) * R * 0.36, cy + Math.sin(a) * R * 0.125, u * 0.04, 0.7); }
      c.fillStyle = "rgba(4,6,12,0.7)"; c.beginPath(); c.moveTo(cx - 3, cy); c.lineTo(cx + 3, cy); c.lineTo(cx + Math.cos(sh) * R * 0.36, cy + Math.sin(sh) * R * 0.125); c.fill();
      c.fillStyle = "rgba(225,220,210,1)"; c.fillRect(cx - u * 0.008, cy - u * 0.12, u * 0.016, u * 0.12);
    },
  },
  records: {
    passage(c, g, t, k, s, T) { // the tube vault: brass pneumatic lines run into the dark and sealed canisters overtake you; pull down to hurry them
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, sp = 0.7 + clamp(s.y + 1) * 0.8;
      c.fillStyle = "#0e0d12"; c.fillRect(0, 0, W, H);
      for (let p = 0; p < 6; p++) { const ox = (p % 3 - 1) * 0.55 + (p < 3 ? 0 : 0.27), oy = p < 3 ? -0.78 : 0.82; c.strokeStyle = rgbaHex("#b08850", 0.55); c.lineWidth = Math.max(2, u * 0.018);
        line(c, vx, vy, vx + ox * W, vy + oy * H);
        for (let j = 0; j < 3; j++) { const q = Math.pow(((T / 2200) * sp + j / 3 + p * 0.17) % 1, 2), x = vx + ox * W * q, y = vy + oy * H * q; c.fillStyle = "rgba(196,200,210," + Math.min(1, q * 3) + ")"; c.beginPath(); c.arc(x, y, 2 + u * 0.03 * q, 0, TAU); c.fill(); glow(c, AMB, x, y, 4 + u * 0.05 * q, 0.35 * q); } }
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); c.strokeStyle = rgbaHex("#8a6a40", 0.4 * a); c.lineWidth = 1 + d * 4; c.strokeRect(vx - W * 0.5 * d, vy - H * 0.5 * d, W * d, H * d); }
    },
    interior(c, g, t, k, s, T) { // the archive rotunda: ranks of plain, unlabelled drawers; the ones nearest your pointer ease open, all empty. The canister lands on the sorting table (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.5, mx = px(g, s), my = py(g, s), cols = W > H * 1.6 ? 16 : 8, rows = 6, cw = Math.min(W * 0.92, u * 1.8) / cols, ch = H * 0.08, x0 = cx - cw * cols / 2, y0 = H * 0.12;
      c.fillStyle = "#100f14"; c.fillRect(0, 0, W, H); glow(c, AMB, cx, H * 0.05, u * 0.5, 0.25);
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) { const x = x0 + i * cw, y = y0 + r * ch, op = clamp(1 - Math.hypot(x + cw / 2 - mx, y + ch / 2 - my) / (u * 0.22)) * 0.5;
        c.fillStyle = "rgba(" + (52 + 14 * h(i + r * 31) | 0) + ",40,30,1)"; c.fillRect(x + 2, y + 2, cw - 4, ch - 4); if (op > 0.02) { c.fillStyle = "rgba(20,14,10,1)"; c.fillRect(x + 4, y + ch - 4, cw - 8, ch * op); }
        c.fillStyle = "rgba(200,170,110,0.7)"; c.fillRect(x + cw / 2 - 3, y + ch / 2 + ch * op * 0.5, 6, 2); }
      const ty = y0 + rows * ch + H * 0.12; c.fillStyle = "#2a2118"; c.fillRect(cx - u * 0.3, ty, u * 0.6, u * 0.03);
      const land = easeOut(seg(t, 0.2, 0.7)), qy = lerp(-u * 0.1, ty - u * 0.025, land); c.fillStyle = "rgba(196,200,210,1)"; c.beginPath(); c.ellipse(cx, qy, u * 0.05, u * 0.022, 0, 0, TAU); c.fill(); glow(c, AMB, cx, qy, u * 0.08, 0.4 + 0.3 * land);
    },
  },
  privacy: {
    passage(c, g, t, k, s, T) { // through the screens: frosted glass panels pass one after another, each clearing only where you are
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#0b1614"; c.fillRect(0, 0, W, H); for (let i = 0; i < 10; i++) glow(c, "120,170,130", W * h(i), H * (0.3 + 0.6 * h(i + 7)), u * 0.12, 0.35);
      for (let i = 5; i >= 0; i--) { const { d, a } = recede(t, i, 6, 0.8), w = W * 0.9 * d, hh = H * 0.9 * d, x0 = vx - w / 2, y0 = vy - hh / 2, hx = vx + (mx - vx) * d, hy = vy + (my - vy) * d;
        c.fillStyle = "rgba(196,206,216," + 0.22 * a + ")"; c.beginPath(); c.rect(x0, y0, w, hh); c.arc(hx, hy, u * 0.16 * d, 0, TAU, true); c.fill("evenodd");
        c.strokeStyle = rgbaHex(g.acc, 0.6 * a); c.lineWidth = 1 + 3 * d; c.strokeRect(x0, y0, w, hh); line(c, vx, y0, vx, y0 + hh); }
    },
    interior(c, g, t, k, s, T) { // the walled garden: tall hedges, a quiet basin, and a lantern you carry; the leaves stir where the light passes (planned placeholder)
      const { W, H, u } = g, cx = W / 2, hz = H * 0.42, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#08100e"; c.fillRect(0, 0, W, H); c.fillStyle = "#0d1a16"; c.fillRect(0, hz, W, H - hz);
      for (let i = 0; i < 60; i++) { const x = W * h(i), y = hz * (0.25 + 0.75 * h(i + 60)), near = clamp(1 - Math.hypot(x - mx, y - my) / (u * 0.25)), j = near * Math.sin(T / 160 + i) * u * 0.006;
        c.fillStyle = "rgba(" + (50 + 60 * near | 0) + "," + (90 + 70 * near | 0) + "," + (70 + 40 * near | 0) + ",0.9)"; c.beginPath(); c.ellipse(x + j, y, u * 0.03, u * 0.018, h(i) * 3, 0, TAU); c.fill(); }
      const R = Math.min(W * 0.3, u * 0.35); c.fillStyle = "#04080a"; c.beginPath(); c.ellipse(cx, H * 0.7, R, R * 0.28, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(" + P + ",0.35)"; lw(c, g); c.beginPath(); c.ellipse(cx, H * 0.7, R, R * 0.28, 0, 0, TAU); c.stroke();
      const q = (T / 3000) % 1; c.strokeStyle = "rgba(" + P + "," + (1 - q) * 0.3 + ")"; c.beginPath(); c.ellipse(cx, H * 0.7, R * q, R * 0.28 * q, 0, 0, TAU); c.stroke();
      glow(c, AMB, mx, my, u * 0.14, 0.6); glow(c, "255,236,200", mx, my, u * 0.02, 0.9);
    },
  },
  aegis: {
    passage(c, g, t, k, s, T) { // through the ward gates: engraved bronze rings, each seating as you pass under it; turn your pointer and they turn with you
      const { W, H, u } = g, cx = W / 2, cy = H * 0.5;
      c.fillStyle = "#0e0c0b"; c.fillRect(0, 0, W, H);
      for (let i = 9; i >= 0; i--) { const { z, d, a } = recede(t, i, 10, 1.1), r = Math.hypot(W, H) * 0.42 * d, seat = clamp(z * 1.6 - 0.2), rot = (1 - seat) * (i % 2 ? 1 : -1) * 1.4 + s.crank * 0.1;
        c.strokeStyle = rgbaHex("#b0874f", 0.7 * a); c.lineWidth = 2 + d * 10; ring(c, cx, cy, r);
        c.strokeStyle = "rgba(60,40,20," + a + ")"; c.lineWidth = 1 + d; for (let j = 0; j < 16; j++) { const an = rot + j / 16 * TAU; line(c, cx + Math.cos(an) * r * 0.97, cy + Math.sin(an) * r * 0.97, cx + Math.cos(an + 0.15) * r * 1.03, cy + Math.sin(an + 0.15) * r * 1.03); }
        if (seat > 0.95) { c.strokeStyle = "rgba(" + P + "," + 0.8 * a + ")"; c.lineWidth = 1; line(c, cx, cy - r * 1.05, cx, cy - r * 0.92); } }
      glow(c, P, cx, cy, u * 0.05, 0.6);
    },
    interior(c, g, t, k, s, T) { // the ward room: a great nested ward hangs over the floor; point and every ring turns toward you; aligned, a pearl hairline runs floor to ceiling (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.46, R = Math.min(W, H) * 0.4, aim = Math.atan2(py(g, s) - cy, px(g, s) - cx), lock = seg(t, 0.75, 1);
      c.fillStyle = "#0e0c0b"; c.fillRect(0, 0, W, H); c.fillStyle = "#16120f"; c.beginPath(); c.ellipse(cx, H * 0.92, W * 0.6, H * 0.12, 0, 0, TAU); c.fill();
      let err = 0; for (let i = 0; i < 5; i++) { const r = R * (0.3 + i * 0.17), off = (i % 2 ? 1 : -1) * (0.8 + i * 0.3) * (1 - lock), rot = aim + off * Math.sin(T / 2000 + i) * 0.4 + off * 0.3; err += Math.abs(off);
        c.strokeStyle = rgbaHex("#b0874f", 0.5 + i * 0.08); lw(c, g, 4); ring(c, cx, cy, r); c.fillStyle = "rgba(255,226,170,0.9)"; c.beginPath(); c.arc(cx + Math.cos(rot) * r, cy + Math.sin(rot) * r, u * 0.012, 0, TAU); c.fill(); }
      const al = clamp(1 - err / 2); c.strokeStyle = "rgba(" + P + "," + al + ")"; lw(c, g, 0.8); line(c, cx, 0, cx, H); glow(c, P, cx, cy, u * (0.05 + 0.1 * al), 0.4 + 0.5 * al);
    },
  },
});
/* ---- Journeys, batch 4: Hearth district (garage, demeter, ambrosia, artemis; Bastion shipped in #86) ---- */
Object.assign(JOURNEYS, {
  garage: {
    passage(c, g, t, k, s, T) { // the workshop aisle: pegboard walls with plain tool outlines stream past; the hanging work lamps swing toward your pointer
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, sw = s.x * 0.4;
      c.fillStyle = "#101216"; c.fillRect(0, 0, W, H); c.fillStyle = "#0a0b0e"; c.beginPath(); c.moveTo(0, H); c.lineTo(vx, vy); c.lineTo(W, H); c.fill();
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.42 * d, ww = W * 0.12 * d, hh = H * 0.5 * d, y0 = vy - hh * 0.6;
          c.fillStyle = "rgba(58,50,40," + a + ")"; c.fillRect(sd < 0 ? x - ww : x, y0, ww, hh); c.strokeStyle = "rgba(" + P + "," + 0.35 * a + ")"; c.lineWidth = 1 + d * 2;
          for (let j = 0; j < 3; j++) { const tx = (sd < 0 ? x - ww : x) + ww * (0.2 + j * 0.3), ty = y0 + hh * 0.2; line(c, tx, ty, tx, ty + hh * (0.25 + 0.15 * h(i + j))); ring(c, tx, ty, ww * 0.04); } }
        const lx = vx + Math.sin(sw + i) * 0.0 + sw * W * 0.1 * d, ly = vy - H * 0.45 * d; c.strokeStyle = "rgba(80,86,96," + a + ")"; line(c, vx, vy - H * 0.7 * d, lx, ly); glow(c, AMB, lx, ly, u * 0.12 * d + 2, 0.7 * a); }
    },
    interior(c, g, t, k, s, T) { // the turntable bay: the cloth is off, a plain machine outline under a work lamp; your pointer turns the table and walks the lamp (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.62, R = Math.min(W * 0.42, u * 0.6), rot = s.x * 1.2 + T / 5000, lx = px(g, s);
      c.fillStyle = "#0f1115"; c.fillRect(0, 0, W, H); glow(c, AMB, lx, H * 0.15, u * 0.5, 0.35); c.fillStyle = "rgba(" + AMB + ",0.06)"; c.beginPath(); c.moveTo(lx - u * 0.05, H * 0.15); c.lineTo(lx + u * 0.05, H * 0.15); c.lineTo(cx + R, cy); c.lineTo(cx - R, cy); c.fill();
      c.fillStyle = "#1a1d24"; c.beginPath(); c.ellipse(cx, cy, R, R * 0.22, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(" + P + ",0.3)"; lw(c, g); c.beginPath(); c.ellipse(cx, cy, R, R * 0.22, 0, 0, TAU); c.stroke();
      for (let i = 0; i < 24; i++) { const a = rot + i / 24 * TAU; line(c, cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.2, cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.22); }
      const L = R * 0.75 * (0.55 + 0.45 * Math.abs(Math.cos(rot))), bh = R * 0.22; c.strokeStyle = "rgba(" + P + ",0.8)"; lw(c, g, 1.5);
      c.beginPath(); c.moveTo(cx - L, cy - bh * 0.3); c.lineTo(cx - L * 0.7, cy - bh); c.lineTo(cx - L * 0.1, cy - bh * 1.5); c.lineTo(cx + L * 0.5, cy - bh * 1.2); c.lineTo(cx + L, cy - bh * 0.4); c.lineTo(cx + L, cy - bh * 0.1); c.lineTo(cx - L, cy - bh * 0.1); c.closePath(); c.stroke();
      for (const x of [-0.6, 0.6]) ring(c, cx + x * L, cy - bh * 0.1, bh * 0.45);
      c.fillStyle = "rgba(150,140,128,0.9)"; c.beginPath(); c.moveTo(W * 0.04, H * 0.95); c.quadraticCurveTo(W * 0.1, H * 0.8, W * 0.2, H * 0.97); c.fill();
    },
  },
  demeter: {
    passage(c, g, t, k, s, T) { // through the glasshouse ribs: arched iron frames pass overhead and the beds on both sides bend in your wind
      const { W, H, u } = g, vx = W / 2, vy = H * 0.52, wind = s.x * 0.6 + Math.sin(T / 900) * 0.2;
      c.fillStyle = "#0b1410"; c.fillRect(0, 0, W, H); glow(c, "200,230,210", vx, vy * 0.6, u * 0.5, 0.25);
      for (let i = 11; i >= 0; i--) { const { d, a } = recede(t, i, 12), w = W * 0.85 * d, hh = H * 0.75 * d;
        c.strokeStyle = "rgba(170,200,190," + 0.4 * a + ")"; c.lineWidth = 1 + d * 4; c.beginPath(); c.moveTo(vx - w / 2, vy + hh * 0.45); c.lineTo(vx - w / 2, vy - hh * 0.05); c.quadraticCurveTo(vx, vy - hh * 0.75, vx + w / 2, vy - hh * 0.05); c.lineTo(vx + w / 2, vy + hh * 0.45); c.stroke();
        for (const sd of [-1, 1]) for (let j = 0; j < 4; j++) { const bx = vx + sd * w * (0.3 + j * 0.05), by = vy + hh * 0.45, ph = hh * (0.12 + 0.06 * h(i * 4 + j)); c.strokeStyle = "rgba(110,160,100," + 0.8 * a + ")"; c.lineWidth = 1 + d * 2; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx, by - ph * 0.6, bx + wind * ph * 0.5, by - ph); c.stroke(); } }
    },
    interior(c, g, t, k, s, T) { // the potting house: terraced beds under glass; linger and seedlings rise where you rest; a fine mist drifts in your wind (planned placeholder)
      const { W, H, u } = g, cx = W / 2, mx = px(g, s), span = Math.min(W * 0.94, u * 1.9), x0 = cx - span / 2, grow = s.dwell, wind = s.x * 0.5;
      c.fillStyle = "#0a130f"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(170,200,190,0.18)"; lw(c, g); for (let i = 0; i <= 8; i++) line(c, x0 + i * span / 8, 0, cx + (i - 4) * span / 20, H * 0.35);
      for (let r = 0; r < 3; r++) { const y = H * (0.55 + r * 0.14); c.fillStyle = "#2a2218"; c.fillRect(x0, y, span, H * 0.03);
        for (let i = 0; i < 20; i++) { const x = x0 + (i + 0.5) * span / 20, near = clamp(1 - Math.abs(x - mx) / (span * 0.15)), hh = u * (0.02 + 0.07 * Math.max(seg(t, 0.2 + h(i + r * 20) * 0.4, 1) * 0.5, near * clamp(grow / 1500)));
          c.strokeStyle = "rgba(120,180,110,0.9)"; lw(c, g, 1.2); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - hh * 0.6, x + wind * hh * 0.4, y - hh); c.stroke(); c.fillStyle = "rgba(150,210,140,0.9)"; c.beginPath(); c.ellipse(x + wind * hh * 0.4, y - hh, u * 0.008 + hh * 0.08, u * 0.005 + hh * 0.04, wind, 0, TAU); c.fill(); } }
      for (let i = 0; i < 30; i++) { const x = (W * h(i) + T * 0.02 * (1 + wind) * (0.5 + h(i + 3))) % W, y = H * (0.1 + 0.4 * h(i + 9)); c.fillStyle = "rgba(220,235,230,0.25)"; c.fillRect(x, y, 2, 2); }
    },
  },
  ambrosia: {
    passage(c, g, t, k, s, T) { // the bakehouse arcade: brick oven mouths glow muted amber either side; the steam leans toward your pointer
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, lean = s.x * 0.5;
      c.fillStyle = "#140d0a"; c.fillRect(0, 0, W, H);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.36 * d, y = vy + H * 0.15 * d, r = u * 0.16 * d;
          c.fillStyle = "rgba(80,40,28," + a + ")"; c.beginPath(); c.arc(x, y, r * 1.5, Math.PI, 0); c.fill(); c.fillStyle = "rgba(25,10,8," + a + ")"; c.beginPath(); c.arc(x, y, r * 0.8, Math.PI, 0); c.fill(); glow(c, AMB, x, y - r * 0.3, r, 0.55 * a);
          c.strokeStyle = "rgba(" + P + "," + 0.25 * a + ")"; c.lineWidth = 1 + d; c.beginPath(); for (let q = 0; q < 1; q += 0.1) c.lineTo(x + Math.sin(q * 9 - T / 400 + i) * r * 0.15 + lean * q * r * 2, y - r * 1.5 - q * r * 3); c.stroke(); } }
    },
    interior(c, g, t, k, s, T) { // the long kitchen: a scrubbed table of loaves under a shaft of light; flour motes gather in the beam where you point (planned placeholder)
      const { W, H, u } = g, cx = W / 2, mx = px(g, s), ty = H * 0.68, span = Math.min(W * 0.9, u * 1.8);
      c.fillStyle = "#120c09"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,226,170,0.07)"; c.beginPath(); c.moveTo(mx - u * 0.05, 0); c.lineTo(mx + u * 0.05, 0); c.lineTo(mx + u * 0.3, ty); c.lineTo(mx - u * 0.3, ty); c.fill();
      c.fillStyle = "rgba(70,36,26,1)"; c.beginPath(); c.arc(W * 0.86, ty, u * 0.22, Math.PI, 0); c.fill(); glow(c, AMB, W * 0.86, ty - u * 0.06, u * 0.18, 0.6);
      c.fillStyle = "#3a2a1c"; c.fillRect(cx - span / 2, ty, span, H * 0.04);
      for (let i = 0; i < 7; i++) { const x = cx - span * 0.4 + i * span * 0.12, rise = easeOut(seg(t, 0.1 + i * 0.06, 0.6 + i * 0.05)); c.fillStyle = "rgba(196,140,80,1)"; c.beginPath(); c.ellipse(x, ty - u * 0.03 * (0.6 + 0.4 * rise), u * 0.055, u * 0.03 * (0.6 + 0.4 * rise), 0, Math.PI, TAU); c.fill(); c.strokeStyle = "rgba(240,220,190,0.7)"; lw(c, g); line(c, x - u * 0.025, ty - u * 0.035, x + u * 0.01, ty - u * 0.045); }
      for (let i = 0; i < 50; i++) { const yy = ty * ((h(i) + T / 9000) % 1), spread = u * 0.05 + yy / ty * u * 0.25, x = mx + (h(i + 50) - 0.5) * 2 * spread; c.fillStyle = "rgba(245,235,220,0.5)"; c.fillRect(x, yy, 2, 2); }
    },
  },
  artemis: {
    passage(c, g, t, k, s, T) { // the stable aisle at cold dawn: stall doors with blank hand-painted plates pass by, hay motes hang, your lantern leads
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#0e1218"; c.fillRect(0, 0, W, H); glow(c, "190,210,230", vx, vy, u * 0.3, 0.35);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.38 * d, ww = W * 0.1 * d, hh = H * 0.5 * d, x0 = sd < 0 ? x - ww : x, y0 = vy - hh * 0.4;
          c.fillStyle = "rgba(64,48,34," + a + ")"; c.fillRect(x0, y0, ww, hh); c.strokeStyle = "rgba(30,22,16," + a + ")"; c.lineWidth = 1 + d * 2; line(c, x0, y0, x0 + ww, y0 + hh * 0.5); line(c, x0, y0 + hh * 0.5, x0 + ww, y0);
          c.fillStyle = "rgba(" + (i % 3 === 0 ? "200,170,140" : i % 3 === 1 ? "150,180,200" : "190,200,160") + "," + 0.8 * a + ")"; c.fillRect(x0 + ww * 0.25, y0 - hh * 0.12, ww * 0.5, hh * 0.08); } }
      for (let i = 0; i < 40; i++) { const x = W * h(i) + Math.sin(T / 1500 + i) * u * 0.02, y = H * h(i + 40); c.fillStyle = "rgba(240,220,170,0.35)"; c.fillRect(x, y, 2, 2); }
      glow(c, AMB, mx, my, u * 0.12, 0.7); glow(c, "255,236,200", mx, my, u * 0.015, 1);
    },
    interior(c, g, t, k, s, T) { // the dawn paddock: a fence line in mist, a grazing silhouette far off; the mist thins where your lantern goes (planned placeholder)
      const { W, H, u } = g, hz = H * 0.58, mx = px(g, s), my = py(g, s), dawn = seg(t, 0, 1);
      c.fillStyle = "rgb(" + (16 + 30 * dawn | 0) + "," + (22 + 30 * dawn | 0) + "," + (34 + 30 * dawn | 0) + ")"; c.fillRect(0, 0, W, hz); glow(c, "240,200,170", W * 0.7, hz, u * 0.6, 0.35 + 0.3 * dawn);
      c.fillStyle = "#11161a"; c.fillRect(0, hz, W, H - hz);
      c.fillStyle = "rgba(20,24,28,1)"; const gx = W * 0.32, gy = hz + H * 0.04, gs = u * 0.08; c.beginPath(); c.ellipse(gx, gy, gs, gs * 0.45, 0, 0, TAU); c.fill(); c.fillRect(gx - gs * 0.8, gy, gs * 0.12, gs * 0.6); c.fillRect(gx + gs * 0.6, gy, gs * 0.12, gs * 0.6); c.beginPath(); c.moveTo(gx + gs * 0.8, gy - gs * 0.1); c.lineTo(gx + gs * 1.3, gy + gs * 0.5 + Math.sin(T / 1200) * gs * 0.1); c.lineTo(gx + gs * 1.15, gy + gs * 0.6); c.fill();
      c.strokeStyle = "rgba(90,74,58,1)"; lw(c, g, 2.5); const fy = H * 0.78; line(c, 0, fy, W, fy - H * 0.04); line(c, 0, fy + H * 0.05, W, fy + H * 0.01); for (let i = 0; i < 9; i++) { const x = (i + 0.5) * W / 9; line(c, x, fy - H * 0.04 * x / W - H * 0.04, x, fy + H * 0.1); }
      for (let i = 0; i < 14; i++) { const x = (W * h(i) + T * 0.01 * (1 + h(i))) % (W * 1.2) - W * 0.1, y = hz + H * (h(i + 14) - 0.3) * 0.25, thin = clamp(1 - Math.hypot(x - mx, y - my) / (u * 0.35)); c.fillStyle = "rgba(200,210,225," + 0.12 * (1 - thin) + ")"; c.beginPath(); c.ellipse(x, y, u * 0.3, u * 0.05, 0, 0, TAU); c.fill(); }
      glow(c, AMB, mx, my, u * 0.1, 0.6);
    },
  },
});
/* ---- Journeys, batch 5: Agora (kairos, hermes, presence, selling) ---- */
Object.assign(JOURNEYS, {
  kairos: {
    passage(c, g, t, k, s, T) { // up through the clock tower: wheels turn on both walls and the great pendulum sweeps across your way; nudge it with your pointer
      const { W, H, u } = g, cx = W / 2, vy = H * 0.5, sw = Math.sin(T / 1100 + s.x * 1.2) * 0.5;
      c.fillStyle = "#0d0f15"; c.fillRect(0, 0, W, H);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = cx + sd * W * 0.36 * d, y = vy + (i % 2 ? -1 : 1) * H * 0.12 * d, r = u * 0.16 * d, rot = sd * T / (800 + i * 90);
          c.strokeStyle = rgbaHex("#b08850", 0.6 * a); c.lineWidth = 1 + d * 3; ring(c, x, y, r); for (let j = 0; j < 12; j++) { const an = rot + j / 12 * TAU; line(c, x + Math.cos(an) * r, y + Math.sin(an) * r, x + Math.cos(an) * r * 1.12, y + Math.sin(an) * r * 1.12); } line(c, x - r, y, x + r, y); } }
      const L = H * 0.75, bx = cx + Math.sin(sw) * L, by = Math.cos(sw) * L * 0.9; c.strokeStyle = "rgba(" + P + ",0.7)"; lw(c, g, 2); line(c, cx, 0, bx, by); c.fillStyle = "rgba(200,170,110,1)"; c.beginPath(); c.arc(bx, by, u * 0.06, 0, TAU); c.fill(); glow(c, AMB, bx, by, u * 0.12, 0.4);
    },
    interior(c, g, t, k, s, T) { // behind the face: a great backlit dial without numerals; the hands follow your pointer and the escapement ticks below (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.44, R = Math.min(W, H) * 0.38, aim = Math.atan2(py(g, s) - cy, px(g, s) - cx), tick = Math.floor(T / 500);
      c.fillStyle = "#0b0d13"; c.fillRect(0, 0, W, H); glow(c, "240,232,215", cx, cy, R * 1.1, 0.5);
      c.fillStyle = "rgba(230,224,210,0.12)"; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.strokeStyle = "rgba(" + P + ",0.6)"; lw(c, g, 2); ring(c, cx, cy, R);
      for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, l = i % 5 ? 0.04 : 0.1; lw(c, g, i % 5 ? 0.8 : 2); line(c, cx + Math.cos(a) * R * (1 - l), cy + Math.sin(a) * R * (1 - l), cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * R * 0.98); }
      c.strokeStyle = "rgba(20,22,28,0.9)"; lw(c, g, 6); line(c, cx, cy, cx + Math.cos(aim) * R * 0.85, cy + Math.sin(aim) * R * 0.85); lw(c, g, 9); line(c, cx, cy, cx + Math.cos(aim / 12 - 1) * R * 0.55, cy + Math.sin(aim / 12 - 1) * R * 0.55);
      const ey = cy + R * 1.15, ew = u * 0.09; c.save(); c.translate(cx, ey); c.rotate(tick % 2 ? 0.12 : -0.12); c.strokeStyle = rgbaHex("#b08850", 0.9); lw(c, g, 2); c.beginPath(); c.moveTo(-ew, -ew * 0.3); c.lineTo(0, -ew * 0.8); c.lineTo(ew, -ew * 0.3); c.stroke(); c.restore();
      c.strokeStyle = rgbaHex("#b08850", 0.6); ring(c, cx, ey + ew * 0.6, ew * 0.7);
    },
  },
  hermes: {
    passage(c, g, t, k, s, T) { // the sorting corridor: walls of pigeonholes stream past, wax seals glint, folders flutter as your pointer passes
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, my = py(g, s);
      c.fillStyle = "#120f0c"; c.fillRect(0, 0, W, H);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.4 * d, cw = W * 0.06 * d, chh = H * 0.07 * d;
          for (let r = -3; r <= 3; r++) { const y = vy + r * chh, fl = clamp(1 - Math.abs(y - my) / (H * 0.12)) * s.active, bx = sd < 0 ? x - cw : x; c.strokeStyle = "rgba(90,70,50," + a + ")"; c.lineWidth = 1 + d; c.strokeRect(bx, y, cw, chh);
            c.fillStyle = "rgba(225,210,180," + 0.75 * a + ")"; c.fillRect(bx + cw * 0.15, y + chh * (0.3 - 0.2 * fl * Math.sin(T / 90 + r + i)), cw * 0.7, chh * 0.55); c.fillStyle = "rgba(170,50,40," + 0.85 * a + ")"; c.beginPath(); c.arc(bx + cw / 2, y + chh * 0.6, chh * 0.1, 0, TAU); c.fill(); } } }
    },
    interior(c, g, t, k, s, T) { // the post hall: a round counter under a ceiling of routes; a sealed folder runs the route nearest your pointer (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.36, R = Math.min(W * 0.46, u * 0.7), mx = px(g, s), my = py(g, s), n = 9;
      c.fillStyle = "#100e0c"; c.fillRect(0, 0, W, H);
      const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.42]); }
      let best = 0, bd = 1e9; for (let i = 0; i < n; i++) { const [x, y] = pts[i], dd = Math.hypot((x + cx) / 2 - mx, (y + cy) / 2 - my); if (dd < bd) { bd = dd; best = i; } }
      for (let i = 0; i < n; i++) { const [x, y] = pts[i]; c.strokeStyle = i === best ? "rgba(255,214,150,0.8)" : "rgba(" + P + ",0.2)"; lw(c, g, i === best ? 1.6 : 0.8); line(c, cx, cy, x, y); glow(c, AMB, x, y, u * 0.03, 0.6); }
      const q = (T / 1600) % 1, [bx, by] = pts[best], fx = lerp(cx, bx, q), fy = lerp(cy, by, q); c.fillStyle = "rgba(225,210,180,1)"; c.fillRect(fx - u * 0.02, fy - u * 0.013, u * 0.04, u * 0.026); c.fillStyle = "rgba(170,50,40,1)"; c.beginPath(); c.arc(fx, fy, u * 0.006, 0, TAU); c.fill();
      c.fillStyle = "#2a2018"; c.beginPath(); c.ellipse(cx, H * 0.8, R * 0.7, R * 0.16, 0, 0, TAU); c.fill(); c.fillStyle = "#191310"; c.fillRect(cx - R * 0.7, H * 0.8, R * 1.4, H * 0.12); c.strokeStyle = "rgba(" + P + ",0.3)"; lw(c, g); c.beginPath(); c.ellipse(cx, H * 0.8, R * 0.7, R * 0.16, 0, 0, TAU); c.stroke();
    },
  },
  presence: {
    passage(c, g, t, k, s, T) { // the wings: heavy curtain folds pass on both sides and a follow-spot finds your pointer
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#0c0a10"; c.fillRect(0, 0, W, H);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.42 * d, ww = W * 0.14 * d;
          for (let f = 0; f < 5; f++) { const fx = x + sd * (f - 2) * ww * 0.2; c.fillStyle = "rgba(" + (70 + 20 * (f % 2)) + ",30,44," + 0.9 * a + ")"; c.fillRect(fx - ww * 0.1, vy - H * 0.6 * d, ww * 0.2, H * 1.2 * d); } } }
      c.fillStyle = "rgba(240,232,215,0.07)"; c.beginPath(); c.moveTo(vx - u * 0.02, 0); c.lineTo(vx + u * 0.02, 0); c.lineTo(mx + u * 0.15, my); c.lineTo(mx - u * 0.15, my); c.fill(); glow(c, "240,232,215", mx, my, u * 0.16, 0.45);
    },
    interior(c, g, t, k, s, T) { // from the rostrum: tiers of abstract draped shapes in the dark; your follow-spot walks the house and the shapes it finds turn toward you (planned placeholder)
      const { W, H, u } = g, cx = W / 2, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#0a0910"; c.fillRect(0, 0, W, H);
      for (let r = 0; r < 5; r++) { const y = H * (0.25 + r * 0.12), n = 6 + r * 3, span = Math.min(W * 0.95, u * (0.8 + r * 0.3)); for (let i = 0; i < n; i++) { const x = cx - span / 2 + (i + 0.5) * span / n, sz = u * (0.025 + r * 0.008), lit = clamp(1 - Math.hypot(x - mx, y - my) / (u * 0.2)), lean = lit * (mx > x ? 1 : -1) * 0.3;
          c.fillStyle = "rgba(" + (40 + 120 * lit | 0) + "," + (36 + 110 * lit | 0) + "," + (50 + 110 * lit | 0) + ",1)"; c.beginPath(); c.moveTo(x - sz, y + sz * 1.6); c.quadraticCurveTo(x - sz * 0.9, y, x + lean * sz, y - sz * 0.8); c.quadraticCurveTo(x + sz * 0.9, y, x + sz, y + sz * 1.6); c.fill(); } }
      glow(c, "240,232,215", mx, my, u * 0.2, 0.3); c.fillStyle = "#1c1824"; c.beginPath(); c.moveTo(cx - u * 0.3, H); c.lineTo(cx - u * 0.2, H * 0.9); c.lineTo(cx + u * 0.2, H * 0.9); c.lineTo(cx + u * 0.3, H); c.fill();
    },
  },
  selling: {
    passage(c, g, t, k, s, T) { // under the market awnings: striped canopies pass overhead and the hanging scales swing with your speed
      const { W, H, u } = g, vx = W / 2, vy = H * 0.55, swing = Math.sin(T / 700) * (0.1 + clamp(s.speed / 2) * 0.5);
      c.fillStyle = "#100f0d"; c.fillRect(0, 0, W, H);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10), w = W * 0.95 * d, y0 = vy - H * 0.5 * d;
        for (let j = 0; j < 8; j++) { c.fillStyle = (j % 2 ? "rgba(200,190,170," : "rgba(" + (i % 2 ? "120,70,60" : "70,90,110") + ",") + 0.8 * a + ")"; c.beginPath(); c.moveTo(vx - w / 2 + j * w / 8, y0); c.lineTo(vx - w / 2 + (j + 1) * w / 8, y0); c.lineTo(vx - w / 2 + (j + 1) * w / 8, y0 + H * 0.06 * d); c.quadraticCurveTo(vx - w / 2 + (j + 0.5) * w / 8, y0 + H * 0.1 * d, vx - w / 2 + j * w / 8, y0 + H * 0.06 * d); c.fill(); }
        for (const sd of [-1, 1]) { const bx = vx + sd * w * 0.3, by = y0 + H * 0.2 * d, tl = swing * (sd + i % 2) * 0.3; c.strokeStyle = rgbaHex("#b08850", a); c.lineWidth = 1 + d * 2; line(c, bx, y0, bx, by); line(c, bx - w * 0.06 * Math.cos(tl), by - w * 0.06 * Math.sin(tl), bx + w * 0.06 * Math.cos(tl), by + w * 0.06 * Math.sin(tl)); } }
    },
    interior(c, g, t, k, s, T) { // the weighhouse: a great balance under a lantern; lift and lower your pointer to tip it, and when it rests level the caustics on the wall go still (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.38, L = Math.min(W * 0.4, u * 0.6), tilt = (s.y * 0.6 + Math.sin(T / 900) * 0.25 * (1 - seg(t, 0.6, 1))) * (1 - seg(t, 0.8, 1)), lv = clamp(1 - Math.abs(tilt) * 5);
      c.fillStyle = "#0f0e0c"; c.fillRect(0, 0, W, H); glow(c, AMB, cx, H * 0.08, u * 0.3, 0.5);
      for (let i = 0; i < 18; i++) { const x = W * h(i) + (1 - lv) * Math.sin(T / 300 + i) * u * 0.05, y = H * (0.05 + 0.3 * h(i + 18)); glow(c, "255,226,170", x, y, u * 0.04, 0.25 + 0.15 * lv); }
      c.fillStyle = "#2a2018"; c.fillRect(cx - u * 0.015, cy, u * 0.03, H * 0.5); c.fillRect(cx - u * 0.15, cy + H * 0.5, u * 0.3, u * 0.03);
      const lx = cx - Math.cos(tilt) * L, ly = cy - Math.sin(tilt) * L, rx = cx + Math.cos(tilt) * L, ry = cy + Math.sin(tilt) * L; c.strokeStyle = rgbaHex("#b08850", 0.95); lw(c, g, 4); line(c, lx, ly, rx, ry);
      for (const [x, y] of [[lx, ly], [rx, ry]]) { lw(c, g, 1); line(c, x, y, x - u * 0.08, y + u * 0.2); line(c, x, y, x + u * 0.08, y + u * 0.2); c.fillStyle = rgbaHex("#b08850", 0.85); c.beginPath(); c.ellipse(x, y + u * 0.2, u * 0.1, u * 0.025, 0, 0, Math.PI); c.fill(); }
      if (lv > 0.9) { c.strokeStyle = "rgba(" + P + "," + (lv - 0.9) * 8 + ")"; lw(c, g, 0.8); line(c, cx, cy - u * 0.15, cx, cy - u * 0.05); }
    },
  },
});
/* ---- Journeys, batch 6: Old Town (kin, chronicle, apollo, argus) ---- */
Object.assign(JOURNEYS, {
  kin: {
    passage(c, g, t, k, s, T) { // the long table: empty settings run ahead into candlelight; branch shadows overhead part where your pointer brushes
      const { W, H, u } = g, vx = W / 2, vy = H * 0.46, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#100d0b"; c.fillRect(0, 0, W, H); c.fillStyle = "#2a1f16"; c.beginPath(); c.moveTo(vx - W * 0.45, H); c.lineTo(vx - u * 0.01, vy); c.lineTo(vx + u * 0.01, vy); c.lineTo(vx + W * 0.45, H); c.fill();
      for (let i = 11; i >= 0; i--) { const { d, a } = recede(t, i, 12); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.3 * d, y = vy + (H - vy) * d * 0.9; c.strokeStyle = "rgba(" + P + "," + 0.5 * a + ")"; c.lineWidth = 1 + d * 2; c.beginPath(); c.ellipse(x, y, u * 0.05 * d, u * 0.02 * d, 0, 0, TAU); c.stroke(); }
        if (i % 3 === 0) { const y = vy + (H - vy) * d * 0.85; glow(c, AMB, vx, y - u * 0.05 * d, u * 0.08 * d + 2, 0.8 * a); c.fillStyle = "rgba(235,225,205," + a + ")"; c.fillRect(vx - u * 0.005 * d, y - u * 0.05 * d, u * 0.01 * d + 1, u * 0.05 * d); } }
      c.strokeStyle = "rgba(4,4,6,0.55)"; for (let b = 0; b < 26; b++) { const x0 = W * h(b), y0 = 0, ang = Math.PI / 2 + (h(b + 9) - 0.5) * 1.2, L = H * (0.15 + 0.2 * h(b + 4)), ex = x0 + Math.cos(ang) * L, ey = y0 + Math.sin(ang) * L, near = clamp(1 - Math.hypot(ex - mx, ey - my) / (u * 0.2)), push = near * u * 0.12 * Math.sign(ex - mx || 1);
        c.lineWidth = Math.max(1, u * 0.008 * (1 - h(b))); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + push * 0.3, L * 0.5, ex + push, ey); c.stroke(); }
    },
    interior(c, g, t, k, s, T) { // the gathering wall: a great tree grows across the plaster, its blank oval frames waiting (no names, no faces); leaves warm where you brush (planned placeholder)
      const { W, H, u } = g, cx = W / 2, base = H * 0.92, mx = px(g, s), my = py(g, s), grow = easeOut(seg(t, 0, 0.45)), S = Math.min(H * 0.24, W * 0.18);
      c.fillStyle = "#16120e"; c.fillRect(0, 0, W, H); glow(c, AMB, cx, H * 0.4, u * 0.6, 0.2);
      c.strokeStyle = "rgba(70,52,36,1)"; const tips = [];
      const br = (x, y, a, L, dpt) => { if (dpt > 5) { tips.push([x, y]); return; } const e = Math.min(1, grow * 7.5 - dpt), ex = x + Math.cos(a) * L * Math.max(0, e), ey = y + Math.sin(a) * L * Math.max(0, e); if (e <= 0) return; c.lineWidth = Math.max(1, (6 - dpt) * u * 0.006); line(c, x, y, ex, ey); if (e < 1) return; br(ex, ey, a - 0.42 - 0.1 * h(dpt + x), L * 0.74, dpt + 1); br(ex, ey, a + 0.42 + 0.1 * h(dpt + y), L * 0.74, dpt + 1); };
      br(cx, base, -Math.PI / 2, S, 0);
      for (let i = 0; i < tips.length; i++) { const [x, y] = tips[i], near = clamp(1 - Math.hypot(x - mx, y - my) / (u * 0.18)); c.fillStyle = "rgba(" + (110 + 120 * near | 0) + "," + (130 + 70 * near | 0) + "," + (80 + 20 * near | 0) + ",0.85)"; c.beginPath(); c.ellipse(x, y, u * 0.014, u * 0.008, h(i) * 3, 0, TAU); c.fill();
        if (i % 6 === 2) { c.strokeStyle = "rgba(200,170,110,0.7)"; lw(c, g); c.beginPath(); c.ellipse(x, y - u * 0.035, u * 0.02, u * 0.026, 0, 0, TAU); c.stroke(); glow(c, AMB, x, y - u * 0.035, u * 0.03, 0.25 + 0.5 * near); } }
    },
  },
  chronicle: {
    passage(c, g, t, k, s, T) { // through the growth rings: you travel inward through the years of one great trunk; rubbing brings each ring to the surface
      const { W, H, u } = g, cx = W / 2, cy = H * 0.5, mx = px(g, s), my = py(g, s), rub = Math.hypot(mx - cx, my - cy);
      c.fillStyle = "#1a120c"; c.fillRect(0, 0, W, H);
      for (let i = 23; i >= 0; i--) { const { d, a } = recede(t, i, 24, 0.9), r = Math.hypot(W, H) * 0.42 * d, near = clamp(1 - Math.abs(r - rub) / (u * 0.08)) * s.active;
        c.strokeStyle = "rgba(" + (120 + 90 * near | 0) + "," + (80 + 70 * near | 0) + "," + (50 + 40 * near | 0) + "," + (0.35 + 0.5 * near) * a + ")"; c.lineWidth = 1 + d * (i % 4 ? 2 : 6); c.beginPath(); for (let j = 0; j <= 48; j++) { const an = j / 48 * TAU, w = 1 + 0.03 * Math.sin(an * 5 + i); c.lineTo(cx + Math.cos(an) * r * w, cy + Math.sin(an) * r * w * 0.92); } c.stroke(); }
      glow(c, "240,210,160", cx, cy, u * 0.05, 0.6);
    },
    interior(c, g, t, k, s, T) { // the long scroll: a reading table where a blank scroll unrolls across the room; abstract ink marks (never words) settle near your pointer (planned placeholder)
      const { W, H, u } = g, cy = H * 0.56, un = easeInOut(seg(t, 0, 0.8)), x0 = W * 0.06, x1 = lerp(W * 0.12, W * 0.94, un), sh = Math.min(H * 0.3, u * 0.35), mx = px(g, s);
      c.fillStyle = "#120d09"; c.fillRect(0, 0, W, H); glow(c, AMB, W * 0.5, H * 0.15, u * 0.4, 0.35); c.fillStyle = "#2a1f16"; c.fillRect(0, cy + sh * 0.6, W, H);
      c.fillStyle = "rgba(232,220,196,1)"; c.fillRect(x0, cy - sh / 2, x1 - x0, sh); c.fillStyle = "rgba(200,180,150,1)"; c.fillRect(x1 - u * 0.02, cy - sh / 2 - u * 0.02, u * 0.04, sh + u * 0.04); c.fillRect(x0 - u * 0.02, cy - sh / 2 - u * 0.02, u * 0.04, sh + u * 0.04);
      c.strokeStyle = "rgba(40,30,24,0.75)"; lw(c, g, 1.2); for (let i = 0; i < 60; i++) { const x = x0 + u * 0.05 + i * (u * 0.035), y = cy - sh * 0.35 + (i % 7) * sh * 0.11; if (x > x1 - u * 0.05) break; const near = clamp(1 - Math.abs(x - mx) / (u * 0.3)); if (near <= 0.05 && h(i) > 0.4) continue;
        c.globalAlpha = 0.3 + 0.7 * near; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + u * 0.01, y - u * 0.02 * h(i), x + u * 0.02, y + u * 0.02 * h(i + 1), x + u * 0.03, y); c.stroke(); } c.globalAlpha = 1;
    },
  },
  apollo: {
    passage(c, g, t, k, s, T) { // the bath colonnade in steam: warm channels glow under arches and you wipe the steam away where you pass
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#0e1418"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,190,120,0.25)"; c.beginPath(); c.moveTo(vx - W * 0.1, H); c.lineTo(vx, vy); c.lineTo(vx + W * 0.1, H); c.fill();
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10), w = W * 0.75 * d, hh = H * 0.8 * d; c.strokeStyle = "rgba(220,215,200," + 0.45 * a + ")"; c.lineWidth = 1 + d * 5; c.beginPath(); c.moveTo(vx - w / 2, vy + hh * 0.5); c.lineTo(vx - w / 2, vy - hh * 0.05); c.arc(vx, vy - hh * 0.05, w / 2, Math.PI, 0); c.lineTo(vx + w / 2, vy + hh * 0.5); c.stroke(); glow(c, AMB, vx, vy + hh * 0.45, w * 0.1 + 2, 0.4 * a); }
      for (let i = 0; i < 16; i++) { const x = W * h(i) + Math.sin(T / 2000 + i) * u * 0.05, y = H * h(i + 16), cl = clamp(1 - Math.hypot(x - mx, y - my) / (u * 0.3)); c.fillStyle = "rgba(200,208,216," + 0.07 * (1 - cl) + ")"; c.beginPath(); c.ellipse(x, y, u * 0.35, u * 0.12, 0, 0, TAU); c.fill(); }
    },
    interior(c, g, t, k, s, T) { // the caldarium: a sun-disc mosaic under warm water; steam veils it, and your pointer wipes a window through (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.6, R = Math.min(W * 0.45, u * 0.55), mx = px(g, s), my = py(g, s), rise = seg(t, 0.4, 1);
      c.fillStyle = "#0d1216"; c.fillRect(0, 0, W, H); glow(c, "255,236,200", cx, H * 0.06, u * 0.3, 0.5);
      c.fillStyle = "rgba(20,40,50,1)"; c.beginPath(); c.ellipse(cx, cy, R, R * 0.4, 0, 0, TAU); c.fill();
      for (let r = 0; r < 4; r++) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + r * 0.13 + Math.sin(T / 1500) * 0.02, rr = R * (0.2 + r * 0.2); c.fillStyle = "rgba(" + (230 - r * 20) + "," + (170 - r * 15) + "," + (80 + r * 10) + "," + (0.55 + 0.3 * rise) + ")"; c.fillRect(cx + Math.cos(a) * rr - u * 0.008, cy + Math.sin(a) * rr * 0.4 - u * 0.004, u * 0.016, u * 0.008); }
      glow(c, "255,210,130", cx, cy, R * 0.25, 0.8);
      c.fillStyle = "rgba(150,162,176," + (0.3 - 0.1 * rise) + ")"; c.beginPath(); c.rect(0, 0, W, H); c.ellipse(mx, my, u * 0.22, u * 0.16, 0, 0, TAU, true); c.fill("evenodd");
    },
  },
  argus: {
    passage(c, g, t, k, s, T) { // the long gallery: empty frames and easels pass, and peacock eyes in the cornice catch the light as you tilt
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, ang = s.x * 1.5 + s.tilt * 0.5;
      c.fillStyle = "#0c0f12"; c.fillRect(0, 0, W, H);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.38 * d, fw = W * 0.12 * d, fh = H * 0.22 * d; c.strokeStyle = "rgba(200,170,110," + 0.7 * a + ")"; c.lineWidth = 1 + d * 4; c.strokeRect(sd < 0 ? x - fw : x, vy - fh * 0.8, fw, fh);
          const ex = sd < 0 ? x - fw / 2 : x + fw / 2, ey = vy - fh * 1.2, sh = 0.5 + 0.5 * Math.cos(ang + i); glow(c, "80,170,170", ex, ey, u * 0.04 * d + 2, 0.6 * a * sh); c.fillStyle = "rgba(30,60,120," + a + ")"; c.beginPath(); c.ellipse(ex, ey, u * 0.012 * d + 1, u * 0.016 * d + 1, 0, 0, TAU); c.fill(); } }
    },
    interior(c, g, t, k, s, T) { // the studio: a great fan of feather eyes behind an easel whose canvas is abstract colour fields; tilt or move and the eyes scatter pearl light (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.72, R = Math.min(W * 0.48, H * 0.6), ang = s.x * 1.4 + s.tilt * 0.6 + T / 4000, open = easeOut(seg(t, 0, 0.6));
      c.fillStyle = "#0b0e11"; c.fillRect(0, 0, W, H);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9 + r * 4; i++) { const a = Math.PI + (i + 0.5) / (9 + r * 4) * Math.PI * open, rr = R * (0.35 + r * 0.2), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, sh = 0.5 + 0.5 * Math.cos(ang * 2 + a * 3 + r);
        c.strokeStyle = "rgba(60,110,90,0.5)"; lw(c, g); line(c, cx, cy, x, y); glow(c, "120,200,190", x, y, u * 0.03, 0.2 + 0.5 * sh); c.fillStyle = "rgba(40,80,150,1)"; c.beginPath(); c.ellipse(x, y, u * 0.012, u * 0.017, a, 0, TAU); c.fill(); glow(c, P, x, y, u * 0.01, sh); }
      const ew = Math.min(W * 0.3, u * 0.32), eh = ew * 1.2; c.fillStyle = "#2a1f16"; c.fillRect(cx - u * 0.005, cy - eh * 0.2, u * 0.01, H); c.fillStyle = "rgba(225,215,200,1)"; c.fillRect(cx - ew / 2, cy - eh * 0.9, ew, eh * 0.7);
      for (let i = 0; i < 4; i++) { c.fillStyle = ["rgba(200,140,130,0.6)", "rgba(190,170,110,0.6)", "rgba(110,130,150,0.6)", "rgba(150,120,160,0.5)"][i]; c.beginPath(); c.ellipse(cx - ew * 0.25 + (i % 2) * ew * 0.45, cy - eh * 0.7 + (i >> 1) * eh * 0.3, ew * 0.22, eh * 0.12, i, 0, TAU); c.fill(); }
    },
  },
});
/* ---- Journeys, batch 7: Theatre (dionysia, orpheus, calliope, games, piano) ---- */
Object.assign(JOURNEYS, {
  dionysia: {
    passage(c, g, t, k, s, T) { // down the projector beam: dust hangs in the light and shadow figures cross the walls in step with your pointer
      const { W, H, u } = g, vx = W / 2, vy = H * 0.45, mx = px(g, s);
      c.fillStyle = "#0b0a0e"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(240,228,200,0.08)"; c.beginPath(); c.moveTo(vx - u * 0.02, vy); c.lineTo(vx + u * 0.02, vy); c.lineTo(W * 0.9, H); c.lineTo(W * 0.1, H); c.fill(); glow(c, "240,228,200", vx, vy, u * 0.06, 0.9);
      for (let i = 0; i < 60; i++) { const q = (h(i) + T / 7000) % 1, x = vx + (h(i + 60) - 0.5) * W * 0.8 * q, y = vy + (H - vy) * q; c.fillStyle = "rgba(250,240,220," + 0.5 * q + ")"; c.fillRect(x, y, 2, 2); }
      for (let i = 7; i >= 0; i--) { const { d, a } = recede(t, i, 8, 0.9); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.4 * d + (mx - vx) * 0.2 * d, y = vy + H * 0.1 * d, sz = H * 0.2 * d; c.fillStyle = "rgba(2,2,4," + 0.8 * a + ")";
          c.beginPath(); c.arc(x, y - sz * 0.8, sz * 0.12, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - sz * 0.15, y - sz * 0.65); c.lineTo(x + sz * 0.15, y - sz * 0.65); c.lineTo(x + sz * 0.25, y); c.lineTo(x - sz * 0.25, y); c.fill(); line(c, x, y - sz * 0.5, x + sd * sz * 0.4 * Math.sin(T / 400 + i), y - sz * 0.9); } }
    },
    interior(c, g, t, k, s, T) { // the night cavea: from the orchestra floor you face a scene-building with three doors; a shadow play on the scrim follows your pointer (planned placeholder)
      const { W, H, u } = g, cx = W / 2, mx = px(g, s), sw = Math.min(W * 0.8, u * 1.3), y0 = H * 0.22, sh = H * 0.42;
      c.fillStyle = "#0a0a10"; c.fillRect(0, 0, W, H); for (let i = 0; i < 50; i++) { c.fillStyle = "rgba(230,232,240," + 0.4 * h(i + 3) + ")"; c.fillRect(W * h(i), H * 0.18 * h(i + 50), 1.5, 1.5); }
      c.fillStyle = "#1c1a20"; c.fillRect(cx - sw / 2, y0, sw, sh); for (let i = 0; i < 3; i++) { const dx = cx + (i - 1) * sw * 0.3, dw = sw * 0.14; c.fillStyle = i === 1 ? "rgba(240,228,200,0.85)" : "#0b0a0e"; c.fillRect(dx - dw / 2, y0 + sh * 0.3, dw, sh * 0.7); }
      const fx = cx + clamp((mx - cx) / (sw * 0.5), -1, 1) * sw * 0.03, fh = sh * 0.45; c.fillStyle = "rgba(10,8,10,0.95)"; c.beginPath(); c.arc(fx, y0 + sh - fh * 0.85, fh * 0.1, 0, TAU); c.fill(); c.beginPath(); c.moveTo(fx - fh * 0.12, y0 + sh - fh * 0.7); c.lineTo(fx + fh * 0.12, y0 + sh - fh * 0.7); c.lineTo(fx + fh * 0.2, y0 + sh); c.lineTo(fx - fh * 0.2, y0 + sh); c.fill();
      c.strokeStyle = "rgba(" + P + ",0.25)"; for (let r = 1; r <= 5; r++) { lw(c, g, 1 + r * 0.3); c.beginPath(); c.ellipse(cx, H * 0.98, W * (0.2 + r * 0.12), H * (0.05 + r * 0.04), 0, Math.PI, TAU); c.stroke(); }
    },
  },
  orpheus: {
    passage(c, g, t, k, s, T) { // between the strings: rays of pearl light run ahead like a harp laid on its side; the ray nearest your pointer trembles (silent: visual only)
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, my = py(g, s);
      c.fillStyle = "#08090f"; c.fillRect(0, 0, W, H); glow(c, P, vx, vy, u * 0.12, 0.6);
      for (let i = 0; i < 22; i++) { const ey = (i + 0.5) / 22 * H, near = clamp(1 - Math.abs(ey - my) / (H * 0.06)) * (0.4 + 0.6 * s.active), amp = near * u * 0.03;
        c.strokeStyle = "rgba(" + P + "," + (0.25 + 0.6 * near) + ")"; lw(c, g, 0.8 + near); c.beginPath(); for (let q = 0; q <= 1.001; q += 0.05) { const x = lerp(vx, i % 2 ? W : 0, q), y = lerp(vy, ey, q) + Math.sin(q * Math.PI) * Math.sin(T / 40 + i) * amp; c.lineTo(x, y); } c.stroke(); }
      for (let i = 0; i < 8; i++) { const { d, a } = recede(t, i, 8); c.strokeStyle = rgbaHex("#b08850", 0.3 * a); c.lineWidth = 1 + d * 3; ring(c, vx, vy, Math.hypot(W, H) * 0.4 * d); }
    },
    interior(c, g, t, k, s, T) { // the lyre hall: a great lyre of light strings; run your pointer across and each string you cross shivers and sends a ring of light upward (planned placeholder, silent)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.52, A = Math.min(W * 0.42, u * 0.55), Hh = Math.min(H * 0.38, u * 0.6), mx = px(g, s), my = py(g, s), n = 9;
      c.fillStyle = "#08090f"; c.fillRect(0, 0, W, H);
      c.strokeStyle = rgbaHex("#b08850", 0.9); lw(c, g, 4); c.beginPath(); c.moveTo(cx - A * 0.6, cy + Hh); c.quadraticCurveTo(cx - A * 1.1, cy - Hh * 0.2, cx - A * 0.8, cy - Hh); c.stroke(); c.beginPath(); c.moveTo(cx + A * 0.6, cy + Hh); c.quadraticCurveTo(cx + A * 1.1, cy - Hh * 0.2, cx + A * 0.8, cy - Hh); c.stroke(); line(c, cx - A * 0.85, cy - Hh * 0.9, cx + A * 0.85, cy - Hh * 0.9); line(c, cx - A * 0.6, cy + Hh, cx + A * 0.6, cy + Hh);
      for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * A * 0.14, near = clamp(1 - Math.abs(x - mx) / (A * 0.07)) * (my > cy - Hh && my < cy + Hh ? 1 : 0.3), amp = near * u * 0.02;
        c.strokeStyle = "rgba(" + P + "," + (0.4 + 0.6 * near) + ")"; lw(c, g, 1 + near); c.beginPath(); for (let q = 0; q <= 1.001; q += 0.1) c.lineTo(x + Math.sin(q * Math.PI) * Math.sin(T / 30 + i) * amp, lerp(cy - Hh * 0.9, cy + Hh, q)); c.stroke();
        if (near > 0.3) { const rr = ((T / 1200) % 1); c.strokeStyle = "rgba(" + P + "," + (1 - rr) * 0.5 * near + ")"; ring(c, x, cy - Hh * 0.9 - rr * Hh * 0.6, u * 0.02 + rr * u * 0.08); } }
    },
  },
  calliope: {
    passage(c, g, t, k, s, T) { // the canal under the coffers: water light ripples across a coffered ceiling, book stacks line the quays
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5;
      c.fillStyle = "#0b1016"; c.fillRect(0, 0, W, H); c.fillStyle = "#06090e"; c.beginPath(); c.moveTo(W * 0.2, H); c.lineTo(vx, vy); c.lineTo(W * 0.8, H); c.fill();
      for (let i = 11; i >= 0; i--) { const { d, a } = recede(t, i, 12), w = W * 0.9 * d, y = vy - H * 0.45 * d; for (let j = 0; j < 5; j++) { const x = vx - w / 2 + j * w / 5, rip = 0.5 + 0.5 * Math.sin(T / 500 + i + j * 1.3 + s.x * 3); c.strokeStyle = "rgba(160,200,215," + (0.15 + 0.3 * rip) * a + ")"; c.lineWidth = 1 + d * 2; c.strokeRect(x + w * 0.02, y, w / 5 - w * 0.04, H * 0.08 * d); }
        for (const sd of [-1, 1]) for (let b = 0; b < 6; b++) { const bx = vx + sd * W * (0.33 + b * 0.012) * d, bh = H * 0.22 * d * (0.6 + 0.4 * h(i * 6 + b)); c.fillStyle = "rgba(" + (90 + 60 * h(b + i) | 0) + "," + (60 + 40 * h(b + i + 1) | 0) + ",50," + a + ")"; c.fillRect(bx, vy + H * 0.35 * d - bh, W * 0.01 * d + 1, bh); } }
    },
    interior(c, g, t, k, s, T) { // the reading alcove: shelves wall to wall; one spine stands proud, and lingering near it draws it out a little more (planned placeholder)
      const { W, H, u } = g, cx = W / 2, mx = px(g, s), my = py(g, s), span = Math.min(W * 0.92, u * 1.9), x0 = cx - span / 2, rows = 5, rh = H * 0.13, y0 = H * 0.16;
      c.fillStyle = "#120e0b"; c.fillRect(0, 0, W, H); glow(c, "160,200,215", cx, H * 0.05, u * 0.4, 0.25);
      let px0 = 0, py0 = 0; for (let r = 0; r < rows; r++) { const y = y0 + r * rh; c.fillStyle = "#2a1f16"; c.fillRect(x0, y + rh * 0.9, span, rh * 0.08); let x = x0;
        while (x < x0 + span) { const bw = u * (0.015 + 0.015 * h(x * 0.37 + r)), bh = rh * (0.6 + 0.28 * h(x * 0.11 + r)); c.fillStyle = "rgba(" + (70 + 80 * h(x + r) | 0) + "," + (50 + 50 * h(x * 2 + r) | 0) + "," + (40 + 30 * h(x * 3) | 0) + ",1)"; c.fillRect(x, y + rh * 0.9 - bh, bw - 1, bh); if (r === 2 && !px0 && x > cx) { px0 = x; py0 = y; } x += bw; } }
      const pull = Math.max(seg(t, 0.5, 1) * 0.5, clamp(1 - Math.hypot(px0 - mx, py0 + rh * 0.5 - my) / (u * 0.2)) * clamp(s.dwell / 1200)), pw = u * 0.035, ph = rh * 0.82;
      c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(px0 + pw * 0.3, py0 + rh * 0.9 - ph, pw, ph); c.fillStyle = "rgba(200,170,110,1)"; c.fillRect(px0 - pull * pw * 0.8, py0 + rh * 0.9 - ph - pull * u * 0.01, pw, ph); glow(c, AMB, px0 + pw / 2, py0 + rh * 0.5, u * 0.08, 0.3 + 0.5 * pull);
    },
  },
  games: {
    passage(c, g, t, k, s, T) { // across the great board: stone and slate squares stream underfoot; carved pieces stand by, their shadows sliding with you
      const { W, H, u } = g, vx = W / 2, vy = H * 0.4, sh = s.x * 0.6;
      c.fillStyle = "#0b0d12"; c.fillRect(0, 0, W, H);
      const off = (t * 6) % 2; for (let r = 0; r < 14; r++) { const z0 = (r - off) / 14, z1 = (r + 1 - off) / 14; if (z1 <= 0) continue; const d0 = 0.05 + Math.pow(Math.max(0, z0), 2) * 1.6, d1 = 0.05 + Math.pow(z1, 2) * 1.6, y0 = vy + (H - vy) * d0 * 0.8, y1 = vy + (H - vy) * d1 * 0.8;
        for (let cI = -4; cI < 4; cI++) { const lt = (cI + r + Math.floor(t * 6)) % 2 === 0; c.fillStyle = lt ? "rgba(200,198,190,0.55)" : "rgba(50,56,66,0.9)"; c.beginPath(); c.moveTo(vx + cI * W * 0.16 * d0, y0); c.lineTo(vx + (cI + 1) * W * 0.16 * d0, y0); c.lineTo(vx + (cI + 1) * W * 0.16 * d1, y1); c.lineTo(vx + cI * W * 0.16 * d1, y1); c.fill(); } }
      for (let i = 5; i >= 0; i--) { const { d, a } = recede(t, i, 6, 1); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.55 * d, y = vy + (H - vy) * d * 0.8, ph = H * 0.3 * d; c.fillStyle = "rgba(0,0,0," + 0.4 * a + ")"; c.beginPath(); c.ellipse(x + sh * ph, y, ph * 0.5, ph * 0.08, 0, 0, TAU); c.fill(); c.fillStyle = "rgba(215,210,200," + a + ")"; c.beginPath(); c.moveTo(x - ph * 0.15, y); c.lineTo(x + ph * 0.15, y); c.lineTo(x + ph * 0.06, y - ph * 0.7); c.lineTo(x - ph * 0.06, y - ph * 0.7); c.fill(); c.beginPath(); c.arc(x, y - ph * 0.8, ph * 0.1, 0, TAU); c.fill(); } }
    },
    interior(c, g, t, k, s, T) { // the game hall: a board table seen from above with carved pieces; the one under your pointer lifts and its shadow stretches (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.52, B = Math.min(W * 0.8, H * 0.7), q = B / 8, x0 = cx - B / 2, y0 = cy - B / 2, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#0c0e12"; c.fillRect(0, 0, W, H); glow(c, AMB, cx, cy, B * 0.8, 0.2); c.fillStyle = "#2a2018"; c.fillRect(x0 - q * 0.3, y0 - q * 0.3, B + q * 0.6, B + q * 0.6);
      for (let r = 0; r < 8; r++) for (let i = 0; i < 8; i++) { c.fillStyle = (r + i) % 2 ? "rgba(55,60,70,1)" : "rgba(196,192,184,1)"; c.fillRect(x0 + i * q, y0 + r * q, q, q); }
      for (let i = 0; i < 12; i++) { const col = (i * 5 + 1) % 8, row = i < 6 ? (i % 2) : 7 - (i % 2), x = x0 + (col + 0.5) * q, y = y0 + (row + 0.5) * q, lift = clamp(1 - Math.hypot(x - mx, y - my) / (q * 0.9));
        c.fillStyle = "rgba(0,0,0,0.45)"; c.beginPath(); c.ellipse(x + q * (0.08 + 0.25 * lift), y + q * (0.08 + 0.25 * lift), q * 0.32, q * 0.32, 0, 0, TAU); c.fill();
        c.fillStyle = i < 6 ? "rgba(225,220,210,1)" : "rgba(30,34,42,1)"; c.beginPath(); c.arc(x, y - lift * q * 0.15, q * (0.3 + 0.05 * lift), 0, TAU); c.fill(); c.strokeStyle = "rgba(200,170,110,0.7)"; lw(c, g); ring(c, x, y - lift * q * 0.15, q * 0.18); }
    },
  },
  piano: {
    passage(c, g, t, k, s, T) { // inside the instrument: strings run ahead into the dark and a wave of hammers rises under your pointer (silent: visual only)
      const { W, H, u } = g, vx = W / 2, vy = H * 0.42, mx = px(g, s);
      c.fillStyle = "#0b0a0a"; c.fillRect(0, 0, W, H); c.fillStyle = "#1a1210"; c.beginPath(); c.moveTo(0, H); c.lineTo(vx, vy); c.lineTo(W, H); c.fill();
      for (let i = 0; i < 40; i++) { const ex = (i + 0.5) / 40 * W; c.strokeStyle = "rgba(200,180,140," + (0.25 + 0.2 * (i % 3 === 0)) + ")"; lw(c, g, 0.7); line(c, vx + (ex - vx) * 0.02, vy, ex, H); }
      for (let i = 0; i < 40; i++) { const ex = (i + 0.5) / 40 * W, near = clamp(1 - Math.abs(ex - mx) / (W * 0.08)), lift = near * (0.5 + 0.5 * Math.sin(T / 120 + i)) * s.active + 0.1 * Math.max(0, Math.sin(T / 300 - i * 0.3)), y = H * 0.86 - lift * H * 0.06;
        c.fillStyle = "rgba(225,215,195,1)"; c.fillRect(ex - W / 100, y, W / 50 - 2, H * 0.03); c.strokeStyle = "rgba(90,70,50,1)"; line(c, ex, y + H * 0.03, ex, H); }
    },
    interior(c, g, t, k, s, T) { // the recital room: a grand piano with its lid raised under one warm lamp; the keys under your pointer light in turn; the music stand is blank (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.6, L = Math.min(W * 0.8, u * 1.1), mx = px(g, s), kx0 = cx - L / 2, kw = L / 36;
      c.fillStyle = "#0c0a0a"; c.fillRect(0, 0, W, H); glow(c, AMB, cx, H * 0.18, u * 0.45, 0.45);
      c.fillStyle = "#050405"; c.beginPath(); c.moveTo(kx0, cy); c.lineTo(kx0 + L, cy); c.quadraticCurveTo(kx0 + L * 1.05, cy - L * 0.2, kx0 + L * 0.7, cy - L * 0.35); c.lineTo(kx0, cy - L * 0.3); c.fill();
      c.strokeStyle = "rgba(" + P + ",0.25)"; lw(c, g); line(c, kx0 + L * 0.1, cy - L * 0.3, kx0 + L * 0.45, cy - L * 0.62); line(c, kx0 + L * 0.45, cy - L * 0.62, kx0 + L * 0.7, cy - L * 0.35);
      c.fillStyle = "rgba(230,224,210,0.9)"; c.fillRect(cx - L * 0.12, cy - L * 0.14, L * 0.24, L * 0.08);
      for (let i = 0; i < 36; i++) { const x = kx0 + i * kw, lit = clamp(1 - Math.abs(x + kw / 2 - mx) / (kw * 1.5)) * (0.5 + 0.5 * s.active); c.fillStyle = "rgba(" + (225 + 30 * lit | 0) + "," + (220 + 15 * lit | 0) + "," + (205 - 30 * lit | 0) + ",1)"; c.fillRect(x + 1, cy, kw - 2, L * 0.09); if ([1, 3, 6, 8, 10].includes(i % 12)) { c.fillStyle = "#0a0a0c"; c.fillRect(x + kw * 0.6, cy, kw * 0.8, L * 0.055); } if (lit > 0.3) glow(c, AMB, x + kw / 2, cy + L * 0.05, kw * 2, lit * 0.5); }
    },
  },
});
/* ---- Journeys, batch 8: Foundry Quarter (forge, daedalus, atlas, iris) ---- */
Object.assign(JOURNEYS, {
  forge: {
    passage(c, g, t, k, s, T) { // down the bench aisle: bays of hanging tools recede, a seam of hot iron runs ahead along the floor; sparks fly where your pointer is
      const { W, H, u } = g, vx = W / 2, vy = H * 0.44, mx = px(g, s), beat = Math.pow(Math.max(0, Math.sin(T / 640 * Math.PI)), 8);
      c.fillStyle = "#0d0a09"; c.fillRect(0, 0, W, H); c.fillStyle = "#17110d"; c.beginPath(); c.moveTo(0, H); c.lineTo(vx, vy); c.lineTo(W, H); c.fill();
      c.fillStyle = "rgba(255,150,60," + (0.55 + 0.25 * beat) + ")"; c.beginPath(); c.moveTo(vx - u * 0.003, vy); c.lineTo(vx + u * 0.003, vy); c.lineTo(vx + u * 0.04, H); c.lineTo(vx - u * 0.04, H); c.fill(); glow(c, "255,150,60", vx, vy, u * 0.1, 0.5 + 0.2 * beat);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.36 * d, y = vy + H * 0.36 * d, bw = W * 0.12 * d, bh = H * 0.05 * d;
          c.fillStyle = "rgba(60,42,30," + a + ")"; c.fillRect(sd > 0 ? x : x - bw, y - bh, bw, bh); c.strokeStyle = "rgba(150,120,95," + 0.7 * a + ")"; c.lineWidth = 1 + d * 2;
          for (let j = 0; j < 4; j++) { const ty = y - bh - H * 0.22 * d; c.save(); c.translate(x + sd * bw * (0.15 + j * 0.22), ty); c.rotate(Math.sin(T / 900 + i + j) * 0.05); line(c, 0, 0, 0, H * 0.12 * d); c.fillStyle = "rgba(120,100,85," + a + ")"; c.fillRect(-u * 0.008 * d, H * 0.12 * d, u * 0.016 * d + 1, H * 0.02 * d + 1); c.restore(); }
          glow(c, AMB, x, y - bh - H * 0.25 * d, u * 0.05 * d, 0.5 * a); } }
      for (let i = 0; i < 26; i++) { const q = ((T / 900) + h(i)) % 1, sx = mx + (h(i + 9) - 0.5) * u * 0.3 * q, sy = H * 0.8 - Math.sin(q * Math.PI) * u * 0.25 * (0.5 + h(i + 4)); c.fillStyle = "rgba(255," + (190 - 80 * q | 0) + ",90," + (1 - q) * (0.4 + 0.6 * s.active) + ")"; c.fillRect(sx, sy, 2, 2); }
    },
    interior(c, g, t, k, s, T) { // the left bay: an anvil under the hood holds a glowing bar; your pointer is the hammer, and each stroke ripples a doorway of heated air (planned placeholder)
      const { W, H, u } = g, cx = W / 2, ay = H * 0.66, A = Math.min(W * 0.36, u * 0.5), mx = px(g, s), cyc = (T % 1100) / 1100, hit = cyc < 0.12 ? 1 - cyc / 0.12 : 0;
      c.fillStyle = "#0c0908"; c.fillRect(0, 0, W, H); c.fillStyle = "#1a130e"; c.beginPath(); c.moveTo(cx - A * 1.2, H * 0.08); c.lineTo(cx + A * 1.2, H * 0.08); c.lineTo(cx + A * 0.7, H * 0.3); c.lineTo(cx - A * 0.7, H * 0.3); c.fill();
      glow(c, "255,140,50", cx - A * 1.3, ay, u * 0.35, 0.35); for (let i = 0; i < 5; i++) { c.fillStyle = "rgba(90,70,55,1)"; c.fillRect(cx - A * 1.5 + i * A * 0.12, H * 0.34, u * 0.008, H * (0.1 + 0.04 * (i % 3))); }
      c.fillStyle = "#2a2a2e"; c.beginPath(); c.moveTo(cx - A * 0.55, ay); c.lineTo(cx + A * 0.4, ay); c.quadraticCurveTo(cx + A * 0.75, ay, cx + A * 0.62, ay - A * 0.06); c.lineTo(cx + A * 0.4, ay - A * 0.1); c.lineTo(cx - A * 0.55, ay - A * 0.1); c.fill(); c.fillRect(cx - A * 0.25, ay, A * 0.4, A * 0.28); c.fillRect(cx - A * 0.4, ay + A * 0.28, A * 0.7, A * 0.08);
      const bx = clamp(mx, cx - A * 0.45, cx + A * 0.35); c.fillStyle = "rgba(255," + (150 + 60 * hit | 0) + ",70,1)"; c.fillRect(cx - A * 0.5, ay - A * 0.14, A * 0.8, A * 0.04); glow(c, "255,160,70", bx, ay - A * 0.12, u * (0.06 + 0.05 * hit), 0.6 + 0.3 * hit);
      const lift = cyc < 0.12 ? 0 : Math.sin((cyc - 0.12) / 0.88 * Math.PI); c.save(); c.translate(bx + A * 0.3, ay - A * 0.14); c.rotate(-0.2 - lift * 0.9); c.fillStyle = "#4a3a2c"; c.fillRect(0, -u * 0.006, A * 0.45, u * 0.012); c.fillStyle = "#555a60"; c.fillRect(-A * 0.04, -A * 0.05, A * 0.08, A * 0.1); c.restore();
      c.strokeStyle = "rgba(255,200,140," + (1 - cyc) * 0.35 + ")"; lw(c, g, 1.5); c.beginPath(); for (let i = 0; i <= 24; i++) { const a = Math.PI + i / 24 * Math.PI, rr = A * (0.3 + cyc * 0.9); c.lineTo(bx + Math.cos(a) * rr * 0.6 + Math.sin(i + T / 90) * u * 0.004, ay - A * 0.14 + Math.sin(a) * rr); } c.stroke();
      for (let i = 0; i < 14 * hit; i++) { const a = -Math.PI * (0.1 + 0.8 * h(i + (T / 1100 | 0))), r = u * 0.12 * (1 - hit) + u * 0.02; c.fillStyle = "rgba(255,210,120," + hit + ")"; c.fillRect(bx + Math.cos(a) * r, ay - A * 0.14 + Math.sin(a) * r, 2, 2); }
    },
  },
  daedalus: {
    passage(c, g, t, k, s, T) { // through the gear train: great wheels turn on both walls, tooth meshing with tooth; crank and the whole train turns with you
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, rot = T / 2200 + s.crank * 0.5;
      c.fillStyle = "#0b0d0f"; c.fillRect(0, 0, W, H); glow(c, "200,210,205", vx, vy, u * 0.18, 0.4);
      const gear = (x, y, r, n, a, al) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const aa = a + i * Math.PI / n, rr = i % 2 ? r : r * 1.12; c.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); c.lineTo(x + Math.cos(aa + Math.PI / n) * rr, y + Math.sin(aa + Math.PI / n) * rr); } c.closePath(); c.fillStyle = "rgba(70,78,76," + al + ")"; c.fill(); c.strokeStyle = "rgba(160,172,168," + 0.7 * al + ")"; c.stroke(); c.fillStyle = "#0b0d0f"; c.beginPath(); c.arc(x, y, r * 0.3, 0, TAU); c.fill(); for (let j = 0; j < 4; j++) line(c, x + Math.cos(a + j * Math.PI / 2) * r * 0.3, y + Math.sin(a + j * Math.PI / 2) * r * 0.3, x + Math.cos(a + j * Math.PI / 2) * r * 0.85, y + Math.sin(a + j * Math.PI / 2) * r * 0.85); };
      for (let i = 7; i >= 0; i--) { const { d, a } = recede(t, i, 8, 1.1); c.lineWidth = 1 + d * 2; for (const sd of [-1, 1]) { const r = H * 0.16 * d, x = vx + sd * W * 0.38 * d, y = vy + (i % 2 ? -1 : 1) * H * 0.12 * d; gear(x, y, r, 12, rot * (i % 2 ? 1 : -1) * sd, a); gear(x + sd * r * 1.05, y - r * 1.4 * (i % 2 ? -1 : 1), r * 0.55, 8, -rot * 2 * sd, a * 0.8); } }
      for (let i = 0; i < 5; i++) { const { d, a } = recede(t, i + 0.5, 5, 1.1), x = vx + (i % 2 ? 1 : -1) * W * 0.12 * d, y = vy + H * 0.3 * d, sz = H * 0.12 * d; c.fillStyle = "rgba(150,158,152," + a + ")"; c.fillRect(x - sz * 0.08, y - sz, sz * 0.16, sz); c.beginPath(); c.arc(x, y - sz * 1.1, sz * 0.1, 0, TAU); c.fill(); c.strokeStyle = "rgba(150,158,152," + a + ")"; lw(c, g, 1 + d); line(c, x, y - sz * 0.85, x + (vx - x > 0 ? 1 : -1) * sz * 0.4 * Math.cos(T / 700 + i), y - sz * 0.85 - sz * 0.3 * Math.abs(Math.sin(T / 700 + i))); }
    },
    interior(c, g, t, k, s, T) { // the bench beneath the great wheel: turn your pointer to bring the three gear marks upright; when they align the little automaton bows and its lamp lights (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.4, R = Math.min(W * 0.3, u * 0.32), ang = Math.atan2(s.y, s.x), base = s.crank * 0.4 + T / 6000, settle = easeInOut(seg(t, 0.45, 0.95));
      c.fillStyle = "#0b0d0f"; c.fillRect(0, 0, W, H); glow(c, "220,200,160", cx, H * 0.86, u * 0.5, 0.25);
      c.strokeStyle = "rgba(130,140,136,0.8)"; lw(c, g, 3); ring(c, cx, cy, R); lw(c, g, 1.5); for (let i = 0; i < 16; i++) { const a = base * 0.2 + i * TAU / 16; line(c, cx + Math.cos(a) * R * 0.12, cy + Math.sin(a) * R * 0.12, cx + Math.cos(a) * R, cy + Math.sin(a) * R); } ring(c, cx, cy, R * 0.12);
      const gs = [[cx - R * 0.55, cy + R * 0.95, R * 0.28, 1], [cx, cy + R * 1.08, R * 0.2, -1.4], [cx + R * 0.45, cy + R * 0.95, R * 0.24, 1.17]]; let off = 0;
      gs.forEach(([x, y, r, m], i) => { const mark = lerp(ang * m + i * 1.3, -Math.PI / 2, settle); off += Math.abs(Math.sin((mark + Math.PI / 2) / 2)); c.fillStyle = "rgba(80,88,86,1)"; c.beginPath(); for (let j = 0; j < 24; j++) { const aa = mark + j * TAU / 24, rr = j % 2 ? r : r * 1.1; c.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } c.closePath(); c.fill(); c.strokeStyle = "rgba(170,180,176,0.8)"; lw(c, g); c.stroke();
        c.strokeStyle = "rgba(" + P + ",0.9)"; lw(c, g, 2); line(c, x, y, x + Math.cos(mark) * r * 0.85, y + Math.sin(mark) * r * 0.85); });
      const al = clamp(1 - off / 0.9); c.fillStyle = "#2a221a"; c.fillRect(cx - R * 1.4, cy + R * 1.32, R * 2.8, R * 0.08);
      const ax = cx + R * 1.05, ay = cy + R * 1.32, sz = R * 0.5, bow = al * 0.7; c.save(); c.translate(ax, ay); c.fillStyle = "rgba(160,168,162,1)"; c.fillRect(-sz * 0.08, -sz * 0.45, sz * 0.16, sz * 0.45); c.translate(0, -sz * 0.45); c.rotate(-bow); c.fillRect(-sz * 0.1, -sz * 0.4, sz * 0.2, sz * 0.4); c.beginPath(); c.arc(0, -sz * 0.5, sz * 0.1, 0, TAU); c.fill(); c.restore();
      glow(c, AMB, ax - sz * 0.6, ay - sz * 0.2, u * 0.05, 0.2 + 0.8 * al); c.fillStyle = "rgba(255,220,160," + (0.3 + 0.7 * al) + ")"; c.beginPath(); c.arc(ax - sz * 0.6, ay - sz * 0.2, sz * 0.05, 0, TAU); c.fill();
    },
  },
  atlas: {
    passage(c, g, t, k, s, T) { // across the yard under the canvas shade: the canvas billows overhead in long swells; lift your pointer and the gust lifts it higher
      const { W, H, u } = g, vx = W / 2, vy = H * 0.52, gust = clamp(0.5 - s.y * 0.5);
      c.fillStyle = "#0e0f10"; c.fillRect(0, 0, W, H); c.fillStyle = "#16150f"; c.beginPath(); c.moveTo(0, H); c.lineTo(vx, vy); c.lineTo(W, H); c.fill(); glow(c, "235,225,200", vx, vy, u * 0.2, 0.5);
      for (let i = 11; i >= 0; i--) { const { d, a } = recede(t, i, 12), w = W * 0.95 * d, y = vy - H * (0.32 + 0.12 * gust) * d + Math.sin(T / 700 + i * 0.8) * H * 0.03 * d * (0.6 + gust);
        c.fillStyle = "rgba(" + (190 + (i % 2) * 20) + "," + (180 + (i % 2) * 18) + ",160," + 0.55 * a + ")"; c.beginPath(); c.moveTo(vx - w / 2, y); c.quadraticCurveTo(vx, y + H * 0.06 * d * (1 - gust), vx + w / 2, y); c.lineTo(vx + w / 2, y - H * 0.02 * d); c.quadraticCurveTo(vx, y + H * 0.04 * d * (1 - gust), vx - w / 2, y - H * 0.02 * d); c.fill();
        for (const sd of [-1, 1]) { c.strokeStyle = "rgba(120,104,84," + a + ")"; c.lineWidth = 1 + d * 3; line(c, vx + sd * w / 2, y, vx + sd * w / 2, vy + H * 0.36 * d); }
        if (i % 3 === 0) for (const sd of [-1, 1]) { const x0 = vx + sd * W * 0.42 * d - (sd > 0 ? 0 : W * 0.1 * d), y0 = vy - H * 0.05 * d; c.strokeStyle = "rgba(" + P + "," + 0.25 * a + ")"; c.lineWidth = 1; for (let r = 0; r <= 4; r++) line(c, x0, y0 + r * H * 0.03 * d, x0 + W * 0.1 * d, y0 + r * H * 0.03 * d); for (let q = 0; q <= 7; q++) line(c, x0 + q * W * 0.1 * d / 7, y0, x0 + q * W * 0.1 * d / 7, y0 + H * 0.12 * d); } }
    },
    interior(c, g, t, k, s, T) { // the desk below the shade: a wall calendar of unmarked days; the day under your pointer takes a pearl outline and the shade ripples as you move (planned placeholder; no dates, no plans)
      const { W, H, u } = g, cx = W / 2, mx = px(g, s), my = py(g, s), cw = Math.min(W * 0.62, u * 0.95), ch = cw * 0.62, x0 = cx - cw / 2, y0 = H * 0.2, q = cw / 7;
      c.fillStyle = "#0f0e0c"; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(200,190,168,0.5)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, H * 0.08); for (let x = W; x >= 0; x -= W / 24) c.lineTo(x, H * 0.09 + Math.sin(x / W * 9 + T / 500 + s.x * 2) * H * 0.012 * (0.5 + Math.min(2, s.speed))); c.fill();
      c.fillStyle = "rgba(226,220,204,0.92)"; c.fillRect(x0 - q * 0.2, y0 - q * 0.5, cw + q * 0.4, ch + q * 0.7); c.fillStyle = "rgba(154,146,131,1)"; c.fillRect(x0 - q * 0.2, y0 - q * 0.5, cw + q * 0.4, q * 0.3);
      c.strokeStyle = "rgba(120,112,98,0.6)"; lw(c, g, 0.8); let hx = -1, hy = -1; for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { const x = x0 + i * q, y = y0 + r * ch / 5; c.strokeRect(x + 2, y + 2, q - 4, ch / 5 - 4); if (mx > x && mx < x + q && my > y && my < y + ch / 5) { hx = x; hy = y; } }
      if (hx < 0) { const i = (T / 900 | 0) % 7, r = (T / 6300 | 0) % 5; hx = x0 + i * q; hy = y0 + r * ch / 5; } c.strokeStyle = "rgba(" + P + ",0.95)"; lw(c, g, 2.2); c.strokeRect(hx + 3, hy + 3, q - 6, ch / 5 - 6); glow(c, P, hx + q / 2, hy + ch / 10, q * 0.6, 0.25);
      c.fillStyle = "#2a2219"; c.fillRect(cx - cw * 0.7, H * 0.8, cw * 1.4, H * 0.04); glow(c, AMB, cx + cw * 0.55, H * 0.72, u * 0.12, 0.5); c.strokeStyle = "rgba(120,100,80,1)"; lw(c, g, 2); line(c, cx + cw * 0.55, H * 0.8, cx + cw * 0.5, H * 0.7); line(c, cx + cw * 0.5, H * 0.7, cx + cw * 0.57, H * 0.71);
    },
  },
  iris: {
    passage(c, g, t, k, s, T) { // along the spectrum: a muted band of window light runs ahead across the loft floor between easels; sweep your pointer and the band swings with you
      const { W, H, u } = g, vx = W / 2 + s.x * W * 0.12, vy = H * 0.46, bands = ["176,120,120", "184,150,110", "180,176,120", "120,160,130", "120,140,170", "140,124,170"];
      c.fillStyle = "#0e0e12"; c.fillRect(0, 0, W, H); c.fillStyle = "#15141a"; c.beginPath(); c.moveTo(0, H); c.lineTo(W / 2, vy); c.lineTo(W, H); c.fill(); glow(c, "235,232,240", vx, vy, u * 0.12, 0.6);
      bands.forEach((b, i) => { const x0 = W / 2 + (i - 3) * u * 0.004, x1 = vx + (i - 3) * W * 0.06 + s.x * W * 0.25; c.fillStyle = "rgba(" + b + ",0.42)"; c.beginPath(); c.moveTo(x0, vy); c.lineTo(x0 + u * 0.004, vy); c.lineTo(x1 + W * 0.06, H); c.lineTo(x1, H); c.fill(); });
      for (let i = 7; i >= 0; i--) { const { d, a } = recede(t, i, 8); for (const sd of [-1, 1]) { const x = W / 2 + sd * W * 0.34 * d, y = vy + H * 0.42 * d, eh = H * 0.32 * d; c.strokeStyle = "rgba(140,110,80," + a + ")"; c.lineWidth = 1 + d * 2; line(c, x, y, x - eh * 0.1, y - eh); line(c, x - eh * 0.2, y, x - eh * 0.1, y - eh); line(c, x + eh * 0.1, y, x - eh * 0.1, y - eh); c.fillStyle = "rgba(225,220,210," + 0.75 * a + ")"; c.fillRect(x - eh * 0.28, y - eh * 0.85, eh * 0.36, eh * 0.42); } }
    },
    interior(c, g, t, k, s, T) { // the loft: a prism on the sill splits the window into a spectrum across a blank canvas; move to turn the prism, then the bands fold into the balcony door frame (planned placeholder)
      const { W, H, u } = g, wx = W * 0.18, wy = H * 0.3, ang = 0.15 + s.x * 0.35 + Math.sin(T / 2400) * 0.05, fold = seg(t, 0.55, 1), bands = ["176,120,120", "184,150,110", "180,176,120", "120,160,130", "120,140,170", "140,124,170"];
      c.fillStyle = "#0e0e12"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(220,226,236,0.9)"; c.fillRect(wx - u * 0.1, wy - u * 0.16, u * 0.2, u * 0.26); c.strokeStyle = "#1c1b22"; lw(c, g, 3); line(c, wx, wy - u * 0.16, wx, wy + u * 0.1); line(c, wx - u * 0.1, wy - u * 0.03, wx + u * 0.1, wy - u * 0.03);
      const prx = wx + u * 0.16, pry = wy + u * 0.08, dx = W * 0.8, dw = u * 0.18; c.fillStyle = "rgba(235,232,240,0.12)"; c.beginPath(); c.moveTo(wx + u * 0.1, wy); c.lineTo(prx, pry - u * 0.01); c.lineTo(prx, pry + u * 0.01); c.lineTo(wx + u * 0.1, wy + u * 0.06); c.fill();
      bands.forEach((b, i) => { const a = ang + (i - 2.5) * 0.04 * (1 - 0.6 * fold), L = Math.hypot(W, H), tx = lerp(prx + Math.cos(a) * L, dx + (i - 2.5) * dw * 0.16, fold), ty = lerp(pry + Math.sin(a) * L, H * 0.55, fold); c.fillStyle = "rgba(" + b + "," + (0.36 + 0.2 * fold) + ")"; c.beginPath(); c.moveTo(prx, pry); c.lineTo(tx - u * 0.02, ty); c.lineTo(tx + u * 0.02, ty); c.fill(); });
      c.fillStyle = "rgba(220,228,236,0.9)"; c.strokeStyle = "rgba(" + P + ",1)"; lw(c, g); c.beginPath(); c.moveTo(prx, pry - u * 0.03); c.lineTo(prx + u * 0.026, pry + u * 0.015); c.lineTo(prx - u * 0.026, pry + u * 0.015); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#2a2420"; c.fillRect(wx - u * 0.13, wy + u * 0.1, u * 0.34, u * 0.02);
      const ex = W * 0.48, ey = H * 0.82, eh = H * 0.5; c.strokeStyle = "rgba(140,110,80,1)"; lw(c, g, 2.5); line(c, ex, ey, ex, ey - eh); line(c, ex - eh * 0.15, ey, ex, ey - eh); line(c, ex + eh * 0.15, ey, ex, ey - eh); c.fillStyle = "rgba(232,228,218,0.95)"; c.fillRect(ex - eh * 0.25, ey - eh * 0.85, eh * 0.5, eh * 0.38);
      c.strokeStyle = rgbaHex("#8F9AAE", 0.6 + 0.4 * fold); lw(c, g, 3); c.strokeRect(dx - dw / 2, H * 0.3, dw, H * 0.52); glow(c, "235,232,240", dx, H * 0.55, dw * (0.5 + fold), 0.15 + 0.45 * fold);
    },
  },
});
/* ---- Journeys, batch 9: Harbor (icarus, odyssey, quartermaster, midas) ----
   Midas is a PROTECTED gateway: its journey is stone and light only. No symbols, numerals, coins, ledgers, charts or anything
   shaped like using the app; its third act is a closed stone vestibule (NEUTRAL), not an interior preview. */
export const NEUTRAL = Object.freeze(["midas"]);
Object.assign(JOURNEYS, {
  icarus: {
    passage(c, g, t, k, s, T) { // up the watch stair: steps spiral round the tower's core toward the lantern far above; crank and you climb faster; a feather drifts down past you
      const { W, H, u } = g, cx = W / 2, cy = H * 0.45, D = Math.hypot(W, H) * 0.62, climb = t * 3 + s.crank * 0.25;
      c.fillStyle = "#0a0d14"; c.fillRect(0, 0, W, H); glow(c, "255,240,210", cx, cy, u * 0.14, 0.9);
      for (let i = 23; i >= 0; i--) { const z = ((i / 24) + climb * 0.35) % 1, r = Math.pow(z, 2) * D + u * 0.03, a = climb + i * 0.55, al = Math.min(1, z * 3);
        c.fillStyle = "rgba(" + (70 + 30 * (i % 2)) + "," + (76 + 30 * (i % 2)) + ",90," + al + ")"; c.beginPath(); c.arc(cx, cy, r, a, a + 0.42); c.arc(cx, cy, r * 0.62, a + 0.42, a, true); c.fill(); }
      c.strokeStyle = "rgba(176,136,80,0.5)"; lw(c, g, 1.5); ring(c, cx, cy, u * 0.05);
      for (let i = 0; i < 3; i++) { const q = ((T / 4200) + i / 3) % 1, fx = cx + Math.sin(T / 1100 + i * 2) * u * 0.3, fy = cy - u * 0.1 + q * H * 0.7; c.save(); c.translate(fx, fy); c.rotate(Math.sin(T / 800 + i) * 0.7); c.fillStyle = "rgba(240,236,226," + 0.8 * (1 - q) + ")"; c.beginPath(); c.ellipse(0, 0, u * 0.03 * (0.5 + q), u * 0.008 * (0.5 + q), 0, 0, TAU); c.fill(); c.restore(); }
    },
    interior(c, g, t, k, s, T) { // the lantern room: a ringed lens behind brass shutters that open in a slow decorative rhythm; crank to sweep the beam across the night horizon (planned placeholder)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.46, R = Math.min(W * 0.28, u * 0.28), beam = s.crank * 0.35 + Math.sin(T / 2600) * 0.5, open = 0.5 + 0.5 * Math.sin(T / 1400);
      c.fillStyle = "#070a12"; c.fillRect(0, 0, W, H); c.fillStyle = "#0c1220"; c.fillRect(0, H * 0.62, W, H * 0.38); c.strokeStyle = "rgba(" + P + ",0.2)"; lw(c, g); line(c, 0, H * 0.62, W, H * 0.62);
      for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(230,232,240," + 0.4 * h(i + 7) + ")"; c.fillRect(W * h(i), H * 0.6 * h(i + 40), 1.5, 1.5); }
      const bx = cx + Math.sin(beam) * W * 0.6; c.fillStyle = "rgba(255,240,210," + (0.08 + 0.1 * open) + ")"; c.beginPath(); c.moveTo(cx, cy); c.lineTo(bx - W * 0.08, H * 0.62); c.lineTo(bx + W * 0.08, H * 0.62); c.fill(); glow(c, "255,240,210", bx, H * 0.62, u * 0.1, 0.3 + 0.3 * open);
      for (let r = 6; r >= 1; r--) { c.strokeStyle = "rgba(220,230,240," + (0.15 + 0.05 * r) + ")"; lw(c, g, 1.2); ring(c, cx, cy, R * r / 6); } glow(c, "255,240,210", cx, cy, R * (0.5 + 0.4 * open), 0.5 + 0.4 * open);
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.26, w = R * 0.55 * (1 - open * 0.85); c.save(); c.translate(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55); c.rotate(a + Math.PI / 2); c.fillStyle = "rgba(150,110,62,0.95)"; c.fillRect(-w / 2, -R * 0.42, w, R * 0.84); c.restore(); }
      c.strokeStyle = "rgba(176,136,80,0.9)"; lw(c, g, 3); ring(c, cx, cy, R * 1.08); for (let i = 0; i < 8; i++) { const x = cx - R * 1.6 + i * R * 3.2 / 7; line(c, x, cy + R * 1.15, x, H * 0.62); }
    },
  },
  odyssey: {
    passage(c, g, t, k, s, T) { // out along the gangway: planks stream underfoot between rope rails, water glints below, and your pointer parts the fog banks ahead
      const { W, H, u } = g, vx = W / 2, vy = H * 0.42, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#0a1018"; c.fillRect(0, 0, W, vy); c.fillStyle = "#08131c"; c.fillRect(0, vy, W, H - vy);
      for (let i = 0; i < 30; i++) { const q = (h(i) + T / 9000) % 1, y = vy + Math.pow(q, 2) * (H - vy), x = W * h(i + 30); c.fillStyle = "rgba(200,215,225," + 0.4 * q * (0.5 + 0.5 * Math.sin(T / 300 + i)) + ")"; c.fillRect(x, y, u * 0.02 * q + 1, 1.5); }
      const off = (t * 8) % 1; for (let r = 0; r < 16; r++) { const z0 = (r - off) / 16, z1 = (r + 0.85 - off) / 16; if (z1 <= 0) continue; const d0 = 0.04 + Math.pow(Math.max(0, z0), 2) * 1.6, d1 = 0.04 + Math.pow(z1, 2) * 1.6, w0 = W * 0.16 * d0, w1 = W * 0.16 * d1, y0 = vy + (H - vy) * d0 * 0.62, y1 = vy + (H - vy) * d1 * 0.62;
        c.fillStyle = "rgba(" + (110 + 20 * (r % 2)) + ",86,60,1)"; c.beginPath(); c.moveTo(vx - w0, y0); c.lineTo(vx + w0, y0); c.lineTo(vx + w1, y1); c.lineTo(vx - w1, y1); c.fill(); }
      for (const sd of [-1, 1]) { c.strokeStyle = "rgba(200,170,120,0.8)"; lw(c, g, 2); c.beginPath(); for (let q = 0; q <= 1.001; q += 0.05) { const d = 0.04 + q * q * 1.6; c.lineTo(vx + sd * W * 0.18 * d, vy + (H - vy) * d * 0.62 - H * 0.12 * d + Math.sin(q * 12 + T / 600) * H * 0.006 * d); } c.stroke(); }
      for (let i = 0; i < 12; i++) { const x = ((h(i) * W + T * 0.03) % (W * 1.2)) - W * 0.1, y = vy - H * 0.05 + h(i + 5) * H * 0.3, d = clamp(Math.hypot(x - mx, y - my) / (u * 0.3)); glow(c, "200,210,220", x, y, u * 0.25, 0.4 * d); }
    },
    interior(c, g, t, k, s, T) { // the chart room: an inked chart of an invented sea under a hanging lamp; the dashed course draws itself, and the brass dividers walk toward your pointer (planned placeholder; the sea is fictional)
      const { W, H, u } = g, cx = W / 2, cy = H * 0.55, cw = Math.min(W * 0.78, u * 1.25), chh = cw * 0.56, mx = px(g, s), my = py(g, s);
      c.fillStyle = "#0b0c0e"; c.fillRect(0, 0, W, H); glow(c, AMB, cx, H * 0.12, u * 0.45, 0.45); c.strokeStyle = "rgba(120,100,70,1)"; lw(c, g); line(c, cx, 0, cx, H * 0.1);
      c.fillStyle = "#3a2a1c"; c.fillRect(cx - cw * 0.56, cy - chh * 0.58, cw * 1.12, chh * 1.16); c.fillStyle = "rgba(214,200,166,1)"; c.fillRect(cx - cw / 2, cy - chh / 2, cw, chh);
      c.strokeStyle = "rgba(120,100,70,0.25)"; lw(c, g, 0.6); for (let i = 1; i < 8; i++) line(c, cx - cw / 2 + i * cw / 8, cy - chh / 2, cx - cw / 2 + i * cw / 8, cy + chh / 2); for (let i = 1; i < 5; i++) line(c, cx - cw / 2, cy - chh / 2 + i * chh / 5, cx + cw / 2, cy - chh / 2 + i * chh / 5);
      c.strokeStyle = "rgba(60,48,36,0.85)"; lw(c, g, 1.1); for (const [ix, iy, ir, sd] of [[-0.3, -0.1, 0.12, 2], [0.15, 0.18, 0.08, 5], [0.32, -0.22, 0.06, 9]]) { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = cw * ir * (1 + 0.18 * Math.sin(a * 5 + sd) + 0.08 * Math.sin(a * 11 + sd)); c.lineTo(cx + ix * cw + Math.cos(a) * r, cy + iy * chh + Math.sin(a) * r * 0.62); } c.stroke(); }
      const pts = [[-0.3, -0.1], [-0.05, 0.02], [0.15, 0.18], [0.24, -0.02], [0.32, -0.22]].map(([x, y]) => [cx + x * cw, cy + y * chh]), prog = easeInOut(seg(t, 0.05, 0.8)) * (pts.length - 1);
      c.strokeStyle = "rgba(140,40,30,0.85)"; lw(c, g, 1.6); c.setLineDash([u * 0.012, u * 0.01]); c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i <= Math.ceil(prog); i++) { const f = Math.min(1, prog - (i - 1)); c.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); } c.stroke(); c.setLineDash([]);
      const dx = clamp(mx, cx - cw / 2, cx + cw / 2), dy = clamp(my, cy - chh / 2, cy + chh / 2), sp = u * 0.05 * (1 + 0.4 * Math.sin(T / 500)); c.strokeStyle = "rgba(200,160,90,1)"; lw(c, g, 2); line(c, dx - sp / 2, dy, dx, dy - u * 0.12); line(c, dx + sp / 2, dy, dx, dy - u * 0.12); glow(c, AMB, dx, dy - u * 0.12, u * 0.015, 0.8);
    },
  },
  quartermaster: {
    passage(c, g, t, k, s, T) { // down the warehouse aisle: crate stacks with plain stencils rise on both sides and hoist hooks sway overhead; lift your pointer to haul the hooks up
      const { W, H, u } = g, vx = W / 2, vy = H * 0.48, haul = clamp(0.5 - s.y * 0.5);
      c.fillStyle = "#0e0c0a"; c.fillRect(0, 0, W, H); c.fillStyle = "#18140f"; c.beginPath(); c.moveTo(0, H); c.lineTo(vx, vy); c.lineTo(W, H); c.fill(); glow(c, AMB, vx, vy, u * 0.16, 0.5);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10); for (const sd of [-1, 1]) { const x = vx + sd * W * 0.3 * d, y = vy + H * 0.4 * d, cs = H * 0.1 * d, n = 2 + (h(i * 3 + sd) * 3 | 0);
          for (let j = 0; j < n; j++) { const bx = sd > 0 ? x + (j % 2) * cs * 0.3 : x - cs - (j % 2) * cs * 0.3, by = y - (j + 1) * cs; c.fillStyle = "rgba(" + (96 + 20 * h(i + j)) + "," + (74 + 14 * h(i + j)) + ",50," + a + ")"; c.fillRect(bx, by, cs, cs * 0.96); c.strokeStyle = "rgba(220,210,190," + 0.45 * a + ")"; c.lineWidth = 1; c.strokeRect(bx + cs * 0.25, by + cs * 0.3, cs * 0.5, cs * 0.36); }
          const hy = vy - H * 0.38 * d + H * (0.3 - 0.22 * haul) * d, sw = Math.sin(T / 1000 + i) * cs * 0.15; c.strokeStyle = "rgba(180,170,150," + 0.8 * a + ")"; c.lineWidth = 1 + d; line(c, vx + sd * W * 0.12 * d, vy - H * 0.45 * d, vx + sd * W * 0.12 * d + sw, hy); ring(c, vx + sd * W * 0.12 * d + sw, hy + cs * 0.12, cs * 0.1, 0, Math.PI * 1.4); } }
      c.fillStyle = "rgba(40,32,24,1)"; c.fillRect(0, vy - H * 0.47, W, H * 0.03);
    },
    interior(c, g, t, k, s, T) { // the loading bay: a beam of chalk tallies, shelving, and a crate on the hoist that rises as you lift your pointer (planned placeholder; tallies are decorative, not counts)
      const { W, H, u } = g, cx = W / 2, haul = clamp(0.25 + (0.5 - s.y * 0.5) * 0.6 + seg(t, 0.4, 1) * 0.2), B = Math.min(W * 0.85, u * 1.4);
      c.fillStyle = "#0e0c0a"; c.fillRect(0, 0, W, H); glow(c, AMB, cx, H * 0.2, u * 0.4, 0.4);
      c.fillStyle = "#2c2218"; c.fillRect(cx - B / 2, H * 0.14, B, H * 0.05); c.strokeStyle = "rgba(" + P + ",0.75)"; lw(c, g, 1.1); for (let gI = 0; gI < 6; gI++) { const x0 = cx - B * 0.42 + gI * B * 0.06; for (let i = 0; i < 4; i++) line(c, x0 + i * B * 0.009, H * 0.15, x0 + i * B * 0.009, H * 0.18); line(c, x0 - B * 0.003, H * 0.178, x0 + B * 0.032, H * 0.152); }
      for (let r = 0; r < 3; r++) { const y = H * (0.42 + r * 0.17); c.fillStyle = "#2a2018"; c.fillRect(cx - B / 2, y, B * 0.42, H * 0.015); for (let i = 0; i < 4; i++) { const w = B * 0.08; c.fillStyle = "rgba(" + (100 + 20 * h(r * 4 + i)) + ",76,50,1)"; c.fillRect(cx - B / 2 + B * 0.02 + i * B * 0.1, y - w * 0.8, w, w * 0.8); } }
      const hx = cx + B * 0.25, top = H * 0.19, cyB = H * 0.85 - haul * H * 0.55, cs = Math.min(B * 0.16, H * 0.18); c.strokeStyle = "rgba(200,180,140,0.9)"; lw(c, g, 1.5); line(c, hx, top, hx, cyB - cs * 0.2); line(c, hx, cyB - cs * 0.2, hx - cs * 0.4, cyB); line(c, hx, cyB - cs * 0.2, hx + cs * 0.4, cyB);
      c.strokeStyle = "rgba(176,136,80,1)"; lw(c, g, 3); ring(c, hx, top + u * 0.02, u * 0.025); ring(c, hx, top + u * 0.02, u * 0.025 * 0.4, T / 300, T / 300 + 4);
      c.fillStyle = "rgba(112,88,60,1)"; c.fillRect(hx - cs / 2, cyB, cs, cs * 0.9); c.strokeStyle = "rgba(220,210,190,0.55)"; lw(c, g); c.strokeRect(hx - cs * 0.3, cyB + cs * 0.25, cs * 0.6, cs * 0.4); c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.ellipse(hx, H * 0.9, cs * (0.4 + 0.3 * (1 - haul)), cs * 0.06, 0, 0, TAU); c.fill();
    },
  },
  midas: {
    neutral: true,
    passage(c, g, t, k, s, T) { // PROTECTED (stone and light only): beneath an arcade of plain stone arches; the sun's bands slide across the floor, and your pointer sets the angle of the light
      const { W, H, u } = g, vx = W / 2, vy = H * 0.5, sun = s.x * 0.5 + Math.sin(T / 3000) * 0.15;
      c.fillStyle = "#0d0c0b"; c.fillRect(0, 0, W, H); c.fillStyle = "#16130f"; c.beginPath(); c.moveTo(0, H); c.lineTo(vx, vy); c.lineTo(W, H); c.fill(); glow(c, "255,230,180", vx, vy, u * 0.16, 0.6);
      for (let i = 9; i >= 0; i--) { const { d, a } = recede(t, i, 10, 1); const aw = W * 0.34 * d, top = vy - H * 0.32 * d, fl = vy + H * 0.42 * d;
        c.fillStyle = "rgba(255,226,170," + 0.12 * a + ")"; c.beginPath(); c.moveTo(vx - aw * 0.8, fl); c.lineTo(vx + aw * 0.8, fl); c.lineTo(vx + aw * 0.8 + sun * W * 0.3 * d, fl + H * 0.03 * d); c.lineTo(vx - aw * 0.8 + sun * W * 0.3 * d, fl + H * 0.03 * d); c.fill();
        c.strokeStyle = "rgba(196,180,150," + 0.75 * a + ")"; c.lineWidth = 1 + d * 5; c.beginPath(); c.moveTo(vx - aw, fl); c.lineTo(vx - aw, top + aw * 0.5); c.arc(vx, top + aw * 0.5, aw, Math.PI, 0); c.lineTo(vx + aw, fl); c.stroke(); }
    },
    interior(c, g, t, k, s, T) { // PROTECTED NEUTRAL VESTIBULE, not an interior preview: the middle of three stone arches, its door closed; when the light's angle lines up the three shadows meet and the door's seam glows. Nothing beyond the door is shown.
      const { W, H, u } = g, cx = W / 2, fy = H * 0.82, A = Math.min(W * 0.16, u * 0.2), ang = lerp(s.x * 0.6 + Math.sin(T / 2200) * 0.12, 0, easeInOut(seg(t, 0.5, 0.95))), al = 1 - clamp(Math.abs(ang) / 0.1);
      c.fillStyle = "#0e0d0b"; c.fillRect(0, 0, W, H); glow(c, "255,230,180", cx + Math.sin(ang) * W * 0.4, H * 0.05, u * 0.4, 0.4); c.fillStyle = "#1a1714"; c.fillRect(0, fy, W, H - fy);
      for (let i = -1; i <= 1; i++) { const x = cx + i * A * 2.4, top = fy - A * 2.6; c.fillStyle = "rgba(0,0,0,0.5)"; c.beginPath(); c.moveTo(x - A * 0.15, fy); c.lineTo(x + A * 0.15, fy); c.lineTo(cx + Math.sin(ang) * W * 0.3 - i * A * 2.4 * (1 - al) + A * 0.04, H); c.lineTo(cx + Math.sin(ang) * W * 0.3 - i * A * 2.4 * (1 - al) - A * 0.04, H); c.fill();
        c.strokeStyle = "rgba(196,180,150,0.9)"; lw(c, g, 4); c.beginPath(); c.moveTo(x - A, fy); c.lineTo(x - A, top + A); c.arc(x, top + A, A, Math.PI, 0); c.lineTo(x + A, fy); c.stroke(); if (i === 0) { c.fillStyle = "#24201b"; c.beginPath(); c.moveTo(x - A * 0.8, fy); c.lineTo(x - A * 0.8, top + A); c.arc(x, top + A, A * 0.8, Math.PI, 0); c.lineTo(x + A * 0.8, fy); c.fill(); } }
      c.strokeStyle = "rgba(255,230,180," + (0.15 + 0.85 * al) + ")"; lw(c, g, 1.5); line(c, cx, fy, cx, fy - A * 2.4); glow(c, "255,230,180", cx, fy - A * 1.2, A * (0.4 + 0.6 * al), 0.15 + 0.6 * al);
    },
  },
});
export const JOURNEY_IDS = Object.freeze(Object.keys(JOURNEYS));
