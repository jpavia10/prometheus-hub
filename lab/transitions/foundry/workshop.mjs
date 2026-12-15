/* Foundry workshop: the optional "interior" layer of the Foundry journey (Grok, 15 Dec 2026).
   Same contract as the Athenaeum reading room (it reuses offerRoom, look, moteStep and the preference helpers from ../athenaeum/hall.mjs):
   offered after the arrival ends or is skipped, never automatic, plain links first, no media, no shader, no WebGL (the journey's WebGL stays off the first
   frame, #108), no atmosphere/time/weather/audio/camera logic of its own. A different metaphor: a WORKSHOP FLOOR. The five stations are benches, each with
   its tool, and are real links into the Foundry app's own views; a rolled blueprint on the floor reveals a secondary room; the forge, gears and window light
   take their colour and weather from the world snapshot. Interior status: PLANNED PLACEHOLDER (procedural picture, not the real interior art). */
import { offerRoom } from "../athenaeum/hall.mjs";

export const FOUNDRY_PREF_KEY = "prometheus.ptx.foundry.workshop"; // "off" | absent
/** Stations = the app's views. Each href is a plain in-page anchor (#pk-tab-N is the app's own tab id, also what the app's tab click writes to the URL). Without script the anchor still scrolls; with it, the click also presses the tab so its panel shows. */
export const STATIONS = Object.freeze([
  Object.freeze({ id: "table", href: "#y-table", tab: null, label: "The Drafting Table", line: "Where an idea becomes a drawing." }),
  Object.freeze({ id: "bench", href: "#pk-tab-1", tab: "pk-tab-1", label: "The Bench", line: "Builds in progress." }),
  Object.freeze({ id: "wall", href: "#pk-tab-2", tab: "pk-tab-2", label: "The Wall", line: "Every drawing, pinned up." }),
  Object.freeze({ id: "start", href: "#pk-tab-3", tab: "pk-tab-3", label: "Start a Build", line: "Light the forge." }),
  Object.freeze({ id: "count", href: "#pk-tab-0", tab: "pk-tab-0", label: "The Honest Count", line: "Count what is real." }),
]);
export const PLAN_CHEST = Object.freeze({ id: "chest", href: "../athenaeum/", label: "The Plan Chest", line: "Every build starts as an idea you kept." });


/** Press the app's tab behind a station so its panel is showing; returns true when it did (the room then cancels the plain anchor, since the app has already written the same hash). Never throws. */
export function pressStation(id, doc) { const s = STATIONS.find((x) => x.id === id); if (!s || !s.tab) return false; const b = doc.getElementById(s.tab); if (!b || typeof b.click !== "function") return false; b.click(); b.focus?.({preventScroll:true}); return true; }

function icon(ctx, id, x, y, w, h, near, u) { // one tool per station, drawn on its bench top, warmed by the work lamp
  const a = 0.45 + near * 0.5, c = "rgba(255," + (150 + near * 70 | 0) + ",90," + a + ")"; ctx.save(); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = Math.max(1.5, u * 0.004); ctx.lineJoin = "round";
  const cx = x + w / 2, cy = y + h * 0.42, s = Math.min(w, h) * 0.22;
  if (id === "table") { ctx.beginPath(); ctx.moveTo(cx - s * 1.4, cy + s); ctx.lineTo(cx - s * 1.4, cy - s); ctx.lineTo(cx + s * 0.6, cy + s); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + s * 0.9, cy - s * 0.2, s * 0.7, 0, 6.3); ctx.stroke(); }
  else if (id === "bench") { ctx.strokeRect(cx - s * 1.3, cy - s * 0.2, s * 2.6, s * 1.1); ctx.beginPath(); ctx.moveTo(cx - s * 0.4, cy - s * 0.2); ctx.lineTo(cx - s * 0.4, cy - s * 1.1); ctx.lineTo(cx + s * 0.9, cy - s * 1.1); ctx.stroke(); }
  else if (id === "wall") { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(cx + (j - 1.5) * s * 0.7, cy + (i - 1) * s * 0.7, s * 0.1, 0, 6.3); ctx.fill(); } ctx.strokeRect(cx - s * 1.4, cy - s * 1.2, s * 2.8, s * 2.4); }
  else if (id === "start") { ctx.beginPath(); ctx.moveTo(cx - s * 1.3, cy + s * 0.2); ctx.lineTo(cx + s * 1.1, cy + s * 0.2); ctx.lineTo(cx + s * 0.6, cy + s * 0.8); ctx.lineTo(cx - s * 0.9, cy + s * 0.8); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx + s * 1.1, cy + s * 0.2); ctx.lineTo(cx + s * 1.8, cy + s * 0.2); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(cx - s * 1.4, cy + s * 0.6); ctx.lineTo(cx + s * 1.4, cy + s * 0.6); ctx.stroke(); for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(cx + i * s * 0.32, cy + s * 0.6); ctx.lineTo(cx + i * s * 0.32, cy + s * (i % 2 ? 0.25 : 0)); ctx.stroke(); } }
  ctx.restore();
}
function gear(ctx, x, y, r, teeth, rot, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = "rgba(190,120,70," + a + ")"; ctx.lineWidth = Math.max(1.5, r * 0.05); ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) { const t = i / (teeth * 2) * 6.2832, rr = i % 2 ? r : r * 1.14; ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); } ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, 6.3); ctx.stroke(); ctx.restore(); }

function workshopPaint(g) {
  const { ctx, W, H, u, lk, parts, lxp, lyp, nav, rect, seed, animate, tms, t0 } = g, T = animate ? (tms - t0) / 1000 : 0, [sr, sg, sb] = lk.shaft;
  // high window (left): the hour's light and the weather come from the world snapshot
  const wx = W * 0.07, wy = H * 0.07, ww = Math.min(W * 0.22, u * 0.4), wh = ww * 0.7;
  const beam = ctx.createLinearGradient(wx, wy, wx + ww * 1.6, H); beam.addColorStop(0, "rgba(" + sr + "," + sg + "," + sb + ",0.26)"); beam.addColorStop(1, "rgba(" + sr + "," + sg + "," + sb + ",0)");
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + ww, wy); ctx.lineTo(wx + ww * 2.6, H); ctx.lineTo(wx + ww * 0.8, H); ctx.fill();
  ctx.strokeStyle = "rgba(" + sr + "," + sg + "," + sb + ",0.8)"; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, ww, wh); ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
  if (lk.weather === "rain" || lk.weather === "snow") { ctx.fillStyle = ctx.strokeStyle = "rgba(" + sr + "," + sg + "," + sb + ",0.6)"; for (const p of parts) { const y = (p.y + T * p.v * (lk.weather === "rain" ? 0.9 : 0.25)) % 1, x = wx + p.x * ww, yy = wy + y * wh;
    if (lk.weather === "rain") { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - 1.5, yy + 6); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(x + Math.sin(T + p.x * 9) * 3, yy, 1.5, 0, 7); ctx.fill(); } } }
  if (lk.weather === "fog") { ctx.fillStyle = "rgba(200,210,225,0.08)"; ctx.fillRect(0, H * 0.35, W, H * 0.65); }
  // gears (turn only when motion is allowed) and the forge mouth glowing at the back
  gear(ctx, W * 0.9, H * 0.16, u * 0.13, 12, T * 0.3, 0.5); gear(ctx, W * 0.9 - u * 0.2, H * 0.16 + u * 0.07, u * 0.08, 8, -T * 0.45 + 0.2, 0.45);
  const fx = W * 0.5, fy = H * 0.9, pulse = animate ? 0.9 + 0.1 * Math.sin(T * 2.3) : 1, fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, u * 0.5 * pulse); fg.addColorStop(0, "rgba(255,150,60,0.42)"); fg.addColorStop(1, "rgba(255,90,20,0)"); ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
  // floor, anvil silhouette, a few sparks
  ctx.fillStyle = "rgba(10,7,6,0.8)"; ctx.fillRect(0, H * 0.93, W, H * 0.07); ctx.fillStyle = "rgba(34,24,20,0.95)"; const ax = W * 0.5, ay = H * 0.93, as = u * 0.05; ctx.beginPath(); ctx.moveTo(ax - as * 2.4, ay - as * 1.5); ctx.lineTo(ax + as * 2.6, ay - as * 1.5); ctx.lineTo(ax + as * 1.2, ay - as * 0.9); ctx.lineTo(ax + as * 0.7, ay); ctx.lineTo(ax - as * 0.7, ay); ctx.lineTo(ax - as * 1.2, ay - as * 0.9); ctx.fill();
  if (animate) for (let i = 0; i < 10; i++) { const k = (T * 0.6 + seed(i) * 3) % 1, x = ax + (seed(i + 20) - 0.5) * as * 6 * k, y = ay - as * 1.6 - k * as * 5 * (0.5 + seed(i + 40)); ctx.fillStyle = "rgba(255," + (170 + seed(i) * 60 | 0) + ",80," + (1 - k) * 0.9 + ")"; ctx.fillRect(x, y, 2, 2); }
  // each station: a bench top, its tool, lit when the work lamp (pointer/finger/focus) is near
  for (const a of nav.querySelectorAll("a")) { const r = rect(a); if (r.w < 4) continue; const near = Math.max(0, 1 - Math.hypot(r.x + r.w / 2 - lxp, r.y + r.h / 2 - lyp) / (u * 0.55)) + (g.doc.activeElement === a || a.matches(":hover") ? 0.5 : 0);
    ctx.fillStyle = "rgba(30,20,14," + (0.78).toFixed(2) + ")"; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = "rgba(120,80,48," + (0.5 + near * 0.4) + ")"; ctx.fillRect(r.x - 4, r.y + r.h * 0.12, r.w + 8, Math.max(4, r.h * 0.06));
    ctx.fillStyle = "rgba(70,46,30,0.9)"; ctx.fillRect(r.x + 6, r.y + r.h * 0.18, 5, r.h * 0.82); ctx.fillRect(r.x + r.w - 11, r.y + r.h * 0.18, 5, r.h * 0.82);
    icon(ctx, a.getAttribute("data-room"), r.x, r.y + r.h * 0.05, r.w, r.h * 0.8, Math.min(1, near), u); }
}
export const FOUNDRY = Object.freeze({ id: "foundry", prefKey: FOUNDRY_PREF_KEY, shape: "bench", bg: ["#150b08", "#07090e"], lamp: "255,190,110", moteRgb: "140,200,255", pill: "Workshop", pillLabel: "Open the Foundry workshop (optional)", dialog: "Foundry workshop",
  navLabel: "Foundry stations (plain links into the app)", note: "Workshop. Planned interior: this picture is a procedural placeholder, the real interior art is not built yet.", rooms: STATIONS, secret: PLAN_CHEST,
  secretAria: "A rolled blueprint on the floor (hidden room: the plan chest)", secretText: "A secondary room, found by lingering. Planned placeholder: no art yet. It leads to Athenaeum, where every build starts as a kept idea.", secretLink: "Open Athenaeum",
  found: "You found a rolled blueprint: a hidden room.", done: "That is every station. Pick one, or go to the app.", tourLabel: "Guided tour", offerLabel: "Offer the workshop after arriving", paint: workshopPaint, onRoom: pressStation });
export const offerWorkshop = (o) => offerRoom(FOUNDRY, o);
