/* The land from above, opened from the little map (homework FD-23). The little one is as big as a coin and has no names, so a tap on it was a
   leap in the dark. This one fills the sheet, names what is there, and a tap on it, or on a name under it, goes there. The other half is the way
   home: when nothing of his town is in the picture any more, a button at the edge points to it. */

/* where the land's square lies in the picture of it: the map is turned as he looks at the land. n: how wide it is drawn; k: how much of it shows */
export const onMap = (x, y, yaw, k, side = 5000) => { const u = x / side - .5, v = y / side - .5; return [.5 + (u * Math.cos(yaw) - v * Math.sin(yaw)) * k, .5 + (u * Math.sin(yaw) + v * Math.cos(yaw)) * k]; };
export const offMap = (u, v, yaw, k, side = 5000) => { const x = (u - .5) / k, y = (v - .5) / k, c = Math.cos(yaw), s = Math.sin(yaw), keep = (t) => Math.max(0, Math.min(side, t * side)); return [keep(x * c + y * s + .5), keep(-x * s + y * c + .5)]; };

const WINDS = ["up the map", "up and to the right", "to the right", "down and to the right", "down the map", "down and to the left", "to the left", "up and to the left"];
/* which way it lies on the map from his town, in words, and how far */
export const lies = (from, to, yaw) => { const a = onMap(...from, yaw, 1), b = onMap(...to, yaw, 1), far = Math.hypot(to[0] - from[0], to[1] - from[1]); return far < 90 ? "close by" : `${Math.round(far / 100) * 100 || 100} paces ${WINDS[(Math.round(Math.atan2(b[0] - a[0], a[1] - b[1]) / (Math.PI / 4)) + 8) % 8]}`; };

/* what is worth a name. town: his own, with its name; lord: where he is, if he is out of it; others: the neighbors (bare: nobody has built there yet); camp: the raiders', once it is there */
export function places({ town, lord, others = [], camp }) {
  const L = [{ id: "town", name: town.name || "Your town", at: town.at, own: true }]; if (lord && Math.hypot(lord[0] - town.at[0], lord[1] - town.at[1]) > 60) L.push({ id: "lord", name: "Lord Joseph", at: lord });
  for (const o of others) L.push({ id: o.id, name: o.name, at: o.at, ...(o.bare ? { bare: true } : {}) }); if (camp) L.push({ id: "camp", name: camp.calm ? "The camp, at peace" : "The raiders' camp", at: camp.at, foe: !camp.calm }); return L;
}

/* de-overlap map labels in normalized [0,1] map coordinates so nearby towns, lord, and raiders' camp never collide */
export function layoutLabels(list, yaw, k, side = 5000) {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const H = .052, GAP = .012;
  const boxOf = (u, v, s, name) => {
    const w = Math.min(.38, .036 + String(name || "").length * .0145);
    return s === "l" ? [u - w - GAP, v - H / 2, u - GAP, v + H / 2] : [u + GAP, v - H / 2, u + GAP + w, v + H / 2];
  };
  const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const placed = [];
  return list.map((p) => {
    const [u0, v0] = onMap(...p.at, yaw, k, side);
    let s = u0 > .62 ? "l" : "r", v = clamp(v0, .05, .95);
    const fits = (sideTry, vTry) => {
      const b = boxOf(u0, vTry, sideTry, p.name);
      return b[0] >= .01 && b[2] <= .99 && !placed.some((q) => hit(b, q));
    };
    if (!fits(s, v)) {
      const alt = s === "l" ? "r" : "l";
      if (fits(alt, v)) {
        s = alt;
      } else {
        let found = false;
        for (let step = 1; step <= 8 && !found; step++) {
          for (const dir of [-1, 1]) {
            const vt = clamp(v0 + dir * step * (H + .008), .05, .95);
            if (fits(s, vt)) { v = vt; found = true; break; }
            if (fits(alt, vt)) { s = alt; v = vt; found = true; break; }
          }
        }
      }
    }
    placed.push(boxOf(u0, v, s, p.name));
    return { p, u: u0, v, side: s };
  });
}

/* the sheet's contents. draw(canvas) paints the land into it; yaw and k as in onMap; go(x, y, near) flies there */
export function mapNodes({ el, list, draw, yaw, k, go, lost }) {
  const c = el("canvas", { width: 720, height: 720, "aria-label": "Map of the land. Tap to go there." }), home = list[0].at; draw(c);
  const box = el("div", { class: "bigmap" }, c, ...layoutLabels(list, yaw, k).map(({ p, u, v, side }) => el("span", { class: `${side}${p.own ? " own" : ""}${p.foe ? " foe" : ""}${p.bare ? " bare" : ""}`, "aria-hidden": "true", style: `left:${(u * 100).toFixed(1)}%;top:${(v * 100).toFixed(1)}%` }, p.name)));
  c.onclick = (e) => { const r = c.getBoundingClientRect(); go(...offMap((e.clientX - r.left) / (r.width || 1), (e.clientY - r.top) / (r.height || 1), yaw, k)); };
  return [box, el("p", {}, lost ? "The white frame is what you were looking at. Tap anywhere to go there." : "The white frame is what you see now. Tap anywhere to go there."), el("div", { class: "goes" }, ...list.filter((p) => !p.bare).map((p) => el("button", { type: "button", "data-go": p.id, onclick: () => go(...p.at, true) }, el("b", {}, p.name), el("small", {}, p.own ? "The middle of it" : lies(home, p.at, yaw)))))];
}

/* the way home. box: [x0, y0, x1, y1] of what he has built; cam: where he looks; project(x, y): that spot on the screen; w, h: the screen; pad: top, side and bottom, which are taken.
   Nothing while any of it can be seen. Otherwise where the button goes, and which way its arrow turns (0 is up) */
export function wayHome({ box, cam, project, w, h, pad = [150, 62, 170] }) {
  if (!box) return null; const at = [Math.max(box[0], Math.min(box[2] + 1, cam[0])), Math.max(box[1], Math.min(box[3] + 1, cam[1]))], p = project(...at), m = 14; if (p[0] > m && p[0] < w - m && p[1] > m && p[1] < h - m) return null;
  const cx = w / 2, cy = (pad[0] + h - pad[2]) / 2, dx = p[0] - cx, dy = p[1] - cy, d = Math.hypot(dx, dy) || 1, kx = (w / 2 - pad[1]) / Math.abs(dx || 1e-6), ky = (h - pad[0] - pad[2]) / 2 / Math.abs(dy || 1e-6), q = Math.min(kx, ky, 1); return { x: cx + dx * q, y: cy + dy * q, turn: Math.atan2(dx / d, -dy / d), far: Math.hypot(at[0] - cam[0], at[1] - cam[1]) };
}

/* seasonal palette tint for the minimap and land map so winter shows snow, autumn shows amber/russet foliage, and spring lifts greens */
export function seasonTint(r, e, b, h, f, season) {
  if (season === "winter") {
    if (h < -1.2) return [r + (108 - r) * .22, e + (128 - e) * .22, b + (146 - b) * .22];
    const w = Math.max(.42, .82 - f * .38);
    return [r + (222 - r) * w, e + (228 - e) * w, b + (242 - b) * w];
  }
  if (h < -1.2) return [r, e, b];
  if (season === "autumn") return [r + (166 - r) * (.22 + f * .35), e + (118 - e) * (.18 + f * .22), b + (62 - b) * (.18 + f * .2)];
  if (season === "spring") return [r + (104 - r) * .12, e + (144 - e) * .18, b + (76 - b) * .12];
  return [r, e, b];
}
