/* Hearth home room: the optional "interior" layer of the Hearth journey (Grok, 15 Dec 2026). Built on offerRoom(cfg) from ../athenaeum/hall.mjs.
   Metaphor: FAMILIARITY and OWNERSHIP: a living room by the fire with a kitchen table, your own rooms hung as framed pictures. Same contract as the other rooms:
   offered after the arrival ends or is skipped, never automatic, plain links first, procedural 2D only (no WebGL, no media, no network), world tint from the
   adapter's WorldSnapshotV1 view, no engines, no audio. It reads NOTHING from the Hearth app: no records, no address, no house data; stations are just the app's tab names.
   Interior status: PLANNED PLACEHOLDER. */
import { offerRoom, pressTabs } from "../athenaeum/hall.mjs";

export const HEARTH_PREF_KEY = "prometheus.ptx.hearth.home"; // "off" | absent
/** The app's own four tabs (app.js: t-house, t-phases, t-inv, t-upkeep). href is the plain anchor; the click also presses the tab. */
export const FRAMES = Object.freeze([
  Object.freeze({ id: "house", href: "#t-house", tab: "t-house", label: "The House", line: "Every room, as it stands." }),
  Object.freeze({ id: "phases", href: "#t-phases", tab: "t-phases", label: "Renovations", line: "What you are changing." }),
  Object.freeze({ id: "inv", href: "#t-inv", tab: "t-inv", label: "Inventory", line: "What you own." }),
  Object.freeze({ id: "upkeep", href: "#t-upkeep", tab: "t-upkeep", label: "Upkeep", line: "What needs looking after." }),
]);
export const SPARE_KEY = Object.freeze({ id: "key", href: "#h-3d-host", label: "The Model Room", line: "A small key, left on a hook." });

function icon(ctx, id, x, y, w, h, near, u) {
  const a = 0.5 + near * 0.45, c = "rgba(255," + (190 + near * 40 | 0) + ",120," + a + ")"; ctx.save(); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = Math.max(1.5, u * 0.004); ctx.lineJoin = "round";
  const cx = x + w / 2, cy = y + h * 0.4, s = Math.min(w, h) * 0.2;
  if (id === "house") { ctx.beginPath(); ctx.moveTo(cx - s * 1.3, cy + s); ctx.lineTo(cx - s * 1.3, cy - s * 0.2); ctx.lineTo(cx, cy - s * 1.3); ctx.lineTo(cx + s * 1.3, cy - s * 0.2); ctx.lineTo(cx + s * 1.3, cy + s); ctx.closePath(); ctx.stroke(); ctx.strokeRect(cx - s * 0.3, cy + s * 0.2, s * 0.6, s * 0.8); }
  else if (id === "phases") { ctx.beginPath(); ctx.moveTo(cx - s * 1.2, cy + s * 0.9); ctx.lineTo(cx + s * 0.6, cy - s * 0.9); ctx.stroke(); ctx.strokeRect(cx + s * 0.1, cy - s * 1.3, s * 1.1, s * 0.6); }
  else if (id === "inv") { ctx.strokeRect(cx - s * 1.2, cy - s * 0.5, s * 2.4, s * 1.5); ctx.beginPath(); ctx.moveTo(cx - s * 1.2, cy); ctx.lineTo(cx + s * 1.2, cy); ctx.stroke(); ctx.strokeRect(cx - s * 0.3, cy - s * 0.1, s * 0.6, s * 0.3); }
  else { ctx.beginPath(); ctx.arc(cx - s * 0.6, cy - s * 0.4, s * 0.7, 0, 6.3); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - s * 0.1, cy + s * 0.1); ctx.lineTo(cx + s * 1.2, cy + s * 1.1); ctx.stroke(); }
  ctx.restore();
}
function homePaint(g) {
  const { ctx, W, H, u, lk, parts, lxp, lyp, nav, rect, seed, doc, animate, tms, t0 } = g, T = animate ? (tms - t0) / 1000 : 0, [sr, sg, sb] = lk.shaft;
  // the wall and the floor (floor line, a round rug)
  ctx.fillStyle = "rgba(42,26,18,0.55)"; ctx.fillRect(0, 0, W, H * 0.78); ctx.fillStyle = "rgba(20,12,8,0.9)"; ctx.fillRect(0, H * 0.78, W, H * 0.22);
  ctx.fillStyle = "rgba(110,50,40,0.45)"; ctx.beginPath(); ctx.ellipse(W / 2, H * 0.9, Math.min(W * 0.4, u * 0.7), u * 0.07, 0, 0, 7); ctx.fill();
  // window (right): the hour's light and the weather from the world snapshot
  const ww = Math.min(W * 0.2, u * 0.34), wh = ww * 1.25, wx = W - ww - W * 0.07, wy = H * 0.1;
  ctx.fillStyle = "rgba(" + sr + "," + sg + "," + sb + ",0.2)"; ctx.fillRect(wx, wy, ww, wh); ctx.strokeStyle = "rgba(150,100,60,0.95)"; ctx.lineWidth = 4; ctx.strokeRect(wx, wy, ww, wh); ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
  if (lk.weather === "rain" || lk.weather === "snow") { ctx.fillStyle = ctx.strokeStyle = "rgba(" + sr + "," + sg + "," + sb + ",0.65)"; ctx.lineWidth = 1.5; for (const p of parts) { const y = (p.y + T * p.v * (lk.weather === "rain" ? 0.9 : 0.25)) % 1, x = wx + p.x * ww, yy = wy + y * wh;
    if (lk.weather === "rain") { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - 1.5, yy + 6); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(x + Math.sin(T + p.x * 9) * 3, yy, 1.5, 0, 7); ctx.fill(); } } }
  if (lk.weather === "fog") { ctx.fillStyle = "rgba(200,210,225,0.07)"; ctx.fillRect(0, H * 0.3, W, H * 0.5); }
  // the hearth: mantel, opening, a fire that flickers only when motion is allowed
  const fx = W * 0.5, fw = Math.min(W * 0.34, u * 0.6), fh = fw * 0.7, fy = H * 0.78 - fh; ctx.fillStyle = "rgba(90,66,52,0.9)"; ctx.fillRect(fx - fw * 0.6, fy - fh * 0.12, fw * 1.2, fh * 0.1);
  ctx.fillStyle = "rgba(8,5,4,0.95)"; ctx.beginPath(); ctx.moveTo(fx - fw / 2, H * 0.78); ctx.lineTo(fx - fw / 2, fy + fh * 0.3); ctx.quadraticCurveTo(fx, fy - fh * 0.1, fx + fw / 2, fy + fh * 0.3); ctx.lineTo(fx + fw / 2, H * 0.78); ctx.fill();
  const fl = animate ? 0.85 + 0.15 * Math.sin(T * 7) * Math.sin(T * 3.1) : 1, fg = ctx.createRadialGradient(fx, H * 0.74, 0, fx, H * 0.74, u * 0.6 * fl); fg.addColorStop(0, "rgba(255,170,70,0.55)"); fg.addColorStop(1, "rgba(255,90,20,0)"); ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(255,190,90,0.9)"; for (let i = 0; i < 3; i++) { const k = animate ? Math.sin(T * (4 + i) + i) * 0.08 : 0; ctx.beginPath(); ctx.moveTo(fx - fw * (0.16 - i * 0.02), H * 0.78); ctx.quadraticCurveTo(fx + (i - 1) * fw * 0.1, H * 0.78 - fh * (0.45 + k), fx + fw * (0.16 - i * 0.02), H * 0.78); ctx.fill(); }
  // a kitchen table in front, two chairs
  const ty = H * 0.84; ctx.fillStyle = "rgba(95,62,38,0.95)"; ctx.fillRect(W * 0.3, ty, W * 0.4, Math.max(6, H * 0.015)); ctx.fillRect(W * 0.32, ty, 6, H * 0.12); ctx.fillRect(W * 0.68 - 6, ty, 6, H * 0.12); ctx.fillRect(W * 0.2, ty + H * 0.03, W * 0.05, 6); ctx.fillRect(W * 0.75, ty + H * 0.03, W * 0.05, 6);
  // framed pictures: each station, warmed by the lamp
  for (const a of nav.querySelectorAll("a")) { const r = rect(a); if (r.w < 4) continue; const near = Math.max(0, 1 - Math.hypot(r.x + r.w / 2 - lxp, r.y + r.h / 2 - lyp) / (u * 0.55)) + (doc.activeElement === a || a.matches(":hover") ? 0.5 : 0);
    ctx.fillStyle = "rgba(24,14,8," + 0.85 + ")"; ctx.fillRect(r.x, r.y, r.w, r.h); icon(ctx, a.getAttribute("data-room"), r.x, r.y, r.w, r.h * 0.8, Math.min(1, near), u); }
}
export const HEARTH = Object.freeze({ id: "hearth", prefKey: HEARTH_PREF_KEY, shape: "frame", bg: ["#1a0f09", "#0a0706"], lamp: "255,200,120", moteRgb: "255,214,150", pill: "Home", pillLabel: "Open the Hearth home room (optional)", dialog: "Hearth home room",
  navLabel: "Hearth views (plain links into the app)", note: "Home room. Planned interior: this picture is a procedural placeholder, the real interior art is not built yet. It shows nothing from your house.", rooms: FRAMES, secret: SPARE_KEY,
  secretAria: "A small brass key on a hook (hidden room: the model room)", secretText: "A secondary room, found by lingering. Planned placeholder: no art yet. It opens the House view where the app's model of the house is.", secretLink: "Open the model room",
  found: "You found a key on a hook: a hidden room.", done: "That is every room. Pick one, or go to the app.", tourLabel: "Guided look", offerLabel: "Offer the home room after arriving", paint: homePaint, onRoom: pressTabs(FRAMES, { key: "t-house" }) });
export const offerHome = (o) => offerRoom(HEARTH, o);
