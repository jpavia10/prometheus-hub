// Checks the accepted-in-principle pillar proposals (docs/pillars/proposed.json) and the town geography
// (docs/town/town-contract.v1.json) against the live registry. Nothing in the app reads either file; these checks keep
// them honest until a proposal is promoted into deck/pillars.js and pillars.json (12 Dec 2026, C1).
import fs from "node:fs";
import path from "node:path";

export const PROPOSED_REL = "docs/pillars/proposed.json";
export const TOWN_REL = "docs/town/town-contract.v1.json";
const PROTECTION = new Set(["standard", "private_local", "presence_only", "journal_only", "ram_crypto_only", "sample_local", "link_only", "locked_link_only"]);
const hueGap = (a, b) => { const x = Math.abs(a - b) % 360; return Math.min(x, 360 - x); };

export function validateProposals({ rootDir, registry }) {
  const errors = [];
  const read = (rel) => JSON.parse(fs.readFileSync(path.join(rootDir, rel), "utf8"));
  const has = (rel) => fs.existsSync(path.join(rootDir, rel));
  const live = (registry.pillars || []);
  const liveIds = new Set(live.map((p) => p.id));
  const placeable = live.filter((p) => p.state === "live" && p.hostingType !== "desk").map((p) => p.id);
  let proposed = [];
  if (has(PROPOSED_REL)) {
    let doc;
    try { doc = read(PROPOSED_REL); } catch (e) { return [`${PROPOSED_REL}: invalid JSON (${e.message})`]; }
    proposed = (doc.pillars || []).filter((p) => !liveIds.has(p && p.id));   // a promoted pillar is checked by the registry instead
    const routes = new Set(live.map((p) => p.route).filter(Boolean));
    const hues = new Map(live.filter((p) => p.visualIdentity).map((p) => [p.id, p.visualIdentity.hue]));
    const seen = new Set();
    for (const p of proposed) {
      const at = `${PROPOSED_REL}[${p && p.id}]`;
      if (!p || !/^[a-z][a-z0-9-]*$/.test(p.id || "")) { errors.push(`${at}: id must be lower case letters, digits and hyphens`); continue; }
      if (seen.has(p.id)) errors.push(`${at}: duplicate id`);
      seen.add(p.id);
      for (const f of ["name", "shortName", "what", "route", "dataOwner", "protectionLevel", "visualIdentity"]) if (p[f] == null || p[f] === "") errors.push(`${at}: missing '${f}'`);
      if (p.state !== "proposed") errors.push(`${at}: state must be 'proposed' until it is promoted`);
      if (p.hostingType !== "local") errors.push(`${at}: proposals are local pillars`);
      if (!PROTECTION.has(p.protectionLevel)) errors.push(`${at}: unknown protectionLevel '${p.protectionLevel}'`);
      if (p.route && routes.has(p.route)) errors.push(`${at}: route '${p.route}' is already taken`);
      if (p.route) routes.add(p.route);
      const hue = p.visualIdentity && p.visualIdentity.hue;
      if (typeof hue !== "number") errors.push(`${at}: visualIdentity.hue missing`);
      else {
        for (const [other, h] of hues) if (hueGap(hue, h) < 6) errors.push(`${at}: hue ${hue} is within 6 degrees of '${other}' (${h}); every place needs its own light`);
        hues.set(p.id, hue);
      }
      if (!p.visualIdentity || !p.visualIdentity.icon) errors.push(`${at}: visualIdentity.icon missing`);
    }
  }
  if (has(TOWN_REL)) {
    let town;
    try { town = read(TOWN_REL); } catch (e) { return errors.concat([`${TOWN_REL}: invalid JSON (${e.message})`]); }
    const districts = new Set(Object.keys(town.districts || {}));
    const placed = new Map();
    const inMap = (x, y) => typeof x === "number" && typeof y === "number" && x >= 0 && x <= 1 && y >= 0 && y <= 1;
    for (const pl of town.places || []) {
      if (placed.has(pl.id)) errors.push(`${TOWN_REL}: '${pl.id}' is placed twice`);
      placed.set(pl.id, pl);
      if (!districts.has(pl.district)) errors.push(`${TOWN_REL}: '${pl.id}' is in unknown district '${pl.district}'`);
      if (!inMap(pl.x, pl.y)) errors.push(`${TOWN_REL}: '${pl.id}' is off the map`);
    }
    const expected = placeable.concat(proposed.map((p) => p.id));
    for (const id of expected) if (!placed.has(id)) errors.push(`${TOWN_REL}: destination '${id}' has no place in the town`);
    const known = new Set(expected.concat(["hub"]));
    for (const id of placed.keys()) if (!known.has(id)) errors.push(`${TOWN_REL}: place '${id}' is neither live nor proposed`);
    for (const id of (town.paused || [])) if (placed.has(id)) errors.push(`${TOWN_REL}: paused '${id}' must not be placed`);
    for (const id of ["titan", "midas"]) { const pl = placed.get(id); if (pl && pl.entry !== "link") errors.push(`${TOWN_REL}: '${id}' must open by link only (its data never moves into the Hub)`); }
    const plotIds = new Set();
    for (const r of town.reservedPlots || []) {
      if (plotIds.has(r.id) || placed.has(r.id)) errors.push(`${TOWN_REL}: reserved plot id '${r.id}' is not unique`);
      plotIds.add(r.id);
      if (!districts.has(r.district)) errors.push(`${TOWN_REL}: reserved plot '${r.id}' is in unknown district`);
      if (!inMap(r.x, r.y)) errors.push(`${TOWN_REL}: reserved plot '${r.id}' is off the map`);
    }
    for (const d of districts) if ((town.reservedPlots || []).filter((r) => r.district === d).length < 2) errors.push(`${TOWN_REL}: district '${d}' needs at least two reserved plots`);
    const node = (n) => known.has(n) || districts.has(n);
    for (const c of town.connections || []) if (!node(c[0]) || !node(c[1])) errors.push(`${TOWN_REL}: connection ${c[0]} - ${c[1]} names an unknown place`);
    for (const t of town.trails || []) if (!node(t.from) || !node(t.to)) errors.push(`${TOWN_REL}: trail '${t.id}' names an unknown place`);
    for (const u of town.underground || []) if (!known.has(u.under)) errors.push(`${TOWN_REL}: underground '${u.id}' sits under an unknown place`);
    for (const w of town.waterways || []) for (const [x, y] of w.path || []) if (!inMap(x, y)) errors.push(`${TOWN_REL}: waterway '${w.id}' leaves the map`);
    errors.push(...townSpace(town));
  }
  return errors;
}

// Spatial sense (added for the pre-Astra round, 12 Dec): a reserved plot once sat 0.01 from Privacy, so a future building
// would have shared its walls, and two places sat on the river. Every place, plot and the Agora keeps MIN_GAP from every
// other; nothing stands in the water unless it says so (onWater: an island or a lamp on the canal); a place or plot is
// nearer its own district's centre than any other's unless it says why it stands apart (detached).
export const MIN_GAP = 0.06;
const WATER_GAP = 0.015, PLOT_WATER_GAP = 0.025;
function segDist([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
export function townSpace(town) {
  const errs = [], centres = Object.entries(town.districts || {});
  const pts = (town.places || []).map((p) => ({ ...p, kind: "place" }))
    .concat((town.reservedPlots || []).map((r) => ({ ...r, kind: "reserved plot" })))
    .concat(town.hub ? [{ ...town.hub, kind: "the Agora" }] : []);
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < MIN_GAP) errs.push(`${TOWN_REL}: ${a.kind} '${a.id}' and ${b.kind} '${b.id}' are ${d.toFixed(3)} apart (keep at least ${MIN_GAP})`);
  }
  const water = (p) => Math.min(9, ...(town.waterways || []).flatMap((w) => {
    const path = w.path.concat(w.id === "upper-lake" ? [w.path[0]] : []);
    return path.slice(1).map((b, k) => segDist([p.x, p.y], path[k], b));
  }));
  for (const p of pts) {
    if (p.kind === "the Agora") continue;
    const gap = p.kind === "place" ? WATER_GAP : PLOT_WATER_GAP;
    if (!p.onWater && water(p) < gap) errs.push(`${TOWN_REL}: ${p.kind} '${p.id}' stands in the water (mark onWater if it is meant to, like an island)`);
    if (p.detached || !p.district) continue;
    const own = town.districts[p.district], d = (c) => Math.hypot(p.x - c[0], p.y - c[1]);
    if (own && centres.some(([k, v]) => k !== p.district && d(v.center) < d(own.center))) errs.push(`${TOWN_REL}: ${p.kind} '${p.id}' is nearer another district than its own '${p.district}' (move it, or say why in detached)`);
  }
  return errs;
}
