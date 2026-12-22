#!/usr/bin/env node
/* Gemini's town, as a change file.
     node tools/mythos/town-gemini.mjs change-gemini.json
     node tools/mythos/fort-fold.mjs change-gemini.json --dry
     node tools/mythos/fort-fold.mjs change-gemini.json
   Twin-Star Haven (Astragal Port): an eastern walled harbour city built around two sister citadel hills — Castor (stars, letters,
   observatory, orrery) to the north and Pollux (keep, town hall, theater, elder tree) to the south — clasping a deep crescent
   harbour bay whose curved breakwater moles end in twin red-and-white Pharos lighthouses at the sea mouth. A stone aqueduct brings
   mountain cascade water from the north-west vineyard ridge; the King's Meridian Road leaves the West Gate across the moat toward
   Joseph's land. Owner and placed_by are both "gemini"; no other plot is touched. Deterministic. */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { TYPES } from "../../pillars/mythos/fort/js/pieces.js";
import { lineTiles, ringTiles } from "../../pillars/mythos/fort/js/walls.js";
import { highways } from "./fort-lib.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const WORLD_PATH = resolve(HERE, "../../pillars/mythos/fort/world/world.json");
const TERRAIN_PATH = resolve(HERE, "../../pillars/mythos/fort/world/terrain.bin.gz");

const CX = 4250, CY = 2500;
const P = { x0: 3875, y0: 2125, x1: 4624, y1: 2874 };
const HN = 1024, MAP = 5000, CELL = MAP / HN;
const D = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const t0 = Date.parse(process.env.FORT_NOW || "2026-12-22T05:00:00.000Z");

const H2 = (x, y, s = 0) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/* ---------- landforms: Twin Citadel Hills, Crescent Harbour Bay, Twin Pharos Headlands & Pier Moles, Vineyard Ridge ---------- */
const landforms = [
  /* Crescent Harbour Bay & Outer Sea Channel (carved below WATER = -1.2 so real waves, foam and deep blue water roll in) */
  { owner: "gemini", kind: "bay", x: CX + 84, y: CY, rx: 72, ry: 76, top: 0.46, height: -4.45 },
  { owner: "gemini", kind: "bay", x: CX + 196, y: CY, rx: 112, ry: 84, top: 0.40, height: -4.65 },
  { owner: "gemini", kind: "bay", x: CX + 126, y: CY, rx: 42, ry: 28, top: 0.50, height: -3.6 },
  /* Gentle quay shelf so the western esplanade stays dry while the shoreline drops cleanly into the bay */
  { owner: "gemini", kind: "hill", x: CX - 18, y: CY, rx: 58, ry: 82, top: 0.50, height: 1.15 },
  /* North & South Pharos Headlands clasping the harbour mouth at (+114, +-44) */
  { owner: "gemini", kind: "hill", x: CX + 82, y: CY - 68, rx: 50, ry: 20, top: 0.38, height: 3.8 },
  { owner: "gemini", kind: "hill", x: CX + 82, y: CY + 68, rx: 50, ry: 20, top: 0.38, height: 3.8 },
  { owner: "gemini", kind: "hill", x: CX + 114, y: CY - 44, rx: 25, ry: 23, top: 0.44, height: 6.2 },
  { owner: "gemini", kind: "hill", x: CX + 114, y: CY + 44, rx: 25, ry: 23, top: 0.44, height: 6.2 },
  /* Three harbour pier moles raised right to shoreline level (-0.95..-0.25) jutting into the deep bay */
  { owner: "gemini", kind: "hill", x: CX + 38, y: CY, rx: 22, ry: 7.5, top: 0.46, height: 2.6 },
  { owner: "gemini", kind: "hill", x: CX + 44, y: CY - 30, rx: 20, ry: 7.0, top: 0.46, height: 2.5 },
  { owner: "gemini", kind: "hill", x: CX + 44, y: CY + 30, rx: 20, ry: 7.0, top: 0.46, height: 2.5 },
  /* Twin Citadel Hills: Castor (North, Star & Scholar Citadel) and Pollux (South, High Keep & Civic Citadel) */
  { owner: "gemini", kind: "hill", x: CX - 44, y: CY - 50, rx: 29, ry: 27, top: 0.44, height: 5.2 },
  { owner: "gemini", kind: "hill", x: CX - 44, y: CY + 50, rx: 29, ry: 27, top: 0.44, height: 4.9 },
  /* North-west Cascade & Vineyard Ridge */
  { owner: "gemini", kind: "hill", x: CX - 148, y: CY - 116, rx: 46, ry: 38, top: 0.28, height: 6.6 }
];

/* ---------- exact terrain height reader (matches land.js load + raise + bicubic heightAt) ---------- */
const rawTerrain = gunzipSync(readFileSync(TERRAIN_PATH));
const nH = HN * HN, hiB = rawTerrain.subarray(0, nH), loB = rawTerrain.subarray(nH, 2 * nH);
const HG = new Float32Array(nH);
for (let j = 0, q = 0; j < HN; j++) {
  let ph = 0;
  for (let i = 0; i < HN; i++, q++) {
    let d = (hiB[q] << 8) | loB[q];
    d = (d >>> 1) ^ -(d & 1);
    ph += d;
    HG[q] = (((ph + 8192) & 65535) - 8192) / 200;
  }
}
for (let j = 0, q = 0; j < HN; j++) for (let i = 0; i < HN; i++, q++) {
  const e = Math.min(i, j, HN - 1 - i, HN - 1 - j);
  if (e < 16) HG[q] = Math.min(HG[q], HG[q] + (-7 - HG[q]) * (1 - e / 16));
}
for (const f of landforms) {
  const X = f.rx || f.r, Y = f.ry || f.r;
  const i0 = Math.floor((f.x - X) / CELL) - 1, i1 = Math.ceil((f.x + X) / CELL) + 1;
  const j0 = Math.floor((f.y - Y) / CELL) - 1, j1 = Math.ceil((f.y + Y) / CELL) + 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL;
    const wob = 1 + 0.10 * Math.sin(Math.atan2(y - f.y, x - f.x) * 3 + f.x) + 0.06 * Math.sin(Math.atan2(y - f.y, x - f.x) * 5 + f.y);
    const d = D((x - f.x) / X, (y - f.y) / Y) * wob, t = f.top || 0.3;
    const k = clamp((1 - d) / (1 - t), 0, 1);
    HG[j * HN + i] += f.height * k * k * (3 - 2 * k);
  }
}
function heightAt(x, y) {
  const sx = clamp(x / CELL - 0.5, 1, HN - 3), sy = clamp(y / CELL - 0.5, 1, HN - 3);
  const i = Math.floor(sx), j = Math.floor(sy), f = sx - i, g = sy - j;
  const w = (t) => {
    const u = 1 - t, a = u * u * u / 6, b = (4 - 6 * t * t + 3 * t * t * t) / 6, d = t * t * t / 6;
    return [a, b, 1 - a - b - d, d];
  };
  const wx = w(f), wy = w(g);
  let s = 0;
  for (let b = 0; b < 4; b++) {
    const r = (j + b - 1) * HN + i - 1;
    s += wy[b] * (HG[r] * wx[0] + HG[r + 1] * wx[1] + HG[r + 2] * wx[2] + HG[r + 3] * wx[3]);
  }
  return s;
}
const hLocal = (dx, dy) => heightAt(CX + dx + 0.5, CY + dy + 0.5);
const isDry = (dx, dy, minH = -0.92) => hLocal(dx, dy) >= minH;

/* ---------- tile placement helpers ---------- */
const M = new Map(), out = [];
let district = 0;
const key = (x, y) => x + "," + y;
const inBounds = (x, y) => x >= P.x0 && x <= P.x1 && y >= P.y0 && y <= P.y1;
const open = (dx, dy) => inBounds(CX + dx, CY + dy) && !M.has(key(CX + dx, CY + dy));
const name = (dx, dy) => M.get(key(CX + dx, CY + dy)) || "";

function clearTile(dx, dy) {
  const x = CX + dx, y = CY + dy, k = key(x, y);
  if (!M.has(k)) return;
  M.delete(k);
  for (let i = out.length - 1; i >= 0; i--) if (out[i].x === x && out[i].y === y) out.splice(i, 1);
}

function put(type, dx, dy, level = 1, rotation = 0, force = false, minH = -1.02) {
  const x = CX + dx, y = CY + dy;
  if (!TYPES[type]) throw new Error("Unknown piece: " + type);
  if (!inBounds(x, y)) return false;
  if (heightAt(x + 0.5, y + 0.5) < minH) return false;
  const k = key(x, y);
  if (M.has(k)) {
    if (!force) return false;
    clearTile(dx, dy);
  }
  M.set(k, type);
  out.push({
    type, x, y,
    rotation: ((Math.round(rotation) % 4) + 4) % 4,
    level: clamp(Math.round(level), 1, 5),
    d: district
  });
  return true;
}

const swap = (type, dx, dy, level = 1, rot = 0, minH = -1.08) => put(type, dx, dy, level, rot, true, minH);

function wall(dx, dy, height = 2, force = false) {
  const x = CX + dx, y = CY + dy;
  if (!inBounds(x, y) || heightAt(x + 0.5, y + 0.5) < -1.05) return false;
  const n = clamp(Math.round(height), 1, 5);
  if (!put("wall", dx, dy, 1, 0, force, -1.05)) return false;
  for (let k = 2; k <= n; k++) {
    out.push({ type: "wall", x, y, rotation: 0, level: k, d: district });
  }
  return true;
}

function wallStair(dx, dy, rot = 0) {
  const x = CX + dx, y = CY + dy, k = key(x, y);
  if (M.get(k) !== "wall") return false;
  if (out.some((b) => b.x === x && b.y === y && b.type === "stairs")) return false;
  out.push({ type: "stairs", x, y, rotation: ((rot % 4) + 4) % 4, level: 1, d: district });
  return true;
}

function wallHeightAt(dx, dy) {
  const x = CX + dx, y = CY + dy;
  if (M.get(key(x, y)) !== "wall") return 0;
  let c = 0;
  for (const b of out) if (b.x === x && b.y === y && b.type === "wall") c++;
  return c;
}

const O4 = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // 0:+y, 1:+x, 2:-y, 3:-x
const faceVec = (ux, uy) => (Math.abs(ux) > Math.abs(uy) ? (ux > 0 ? 1 : 3) : (uy > 0 ? 0 : 2));
const faceToward = (dx, dy, tx, ty) => faceVec(tx - dx, ty - dy);

function paintPath(pts, width, type, o = {}) {
  const lv = o.level || 1, force = !!o.force, minH = o.minH ?? -0.92;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const steps = Math.max(1, Math.ceil(D(bx - ax, by - ay) * 2.4));
    for (let s = 0; s <= steps; s++) {
      const px = ax + (bx - ax) * s / steps, py = ay + (by - ay) * s / steps;
      const r = Math.ceil(width);
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
        const X = Math.round(px + a), Y = Math.round(py + b);
        if (D(X - px, Y - py) <= width / 2 + 0.18) put(type, X, Y, lv, 0, force, minH);
      }
    }
  }
}

function curveWallTiles(pts) {
  const seen = new Map(), list = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const seg = lineTiles(Math.round(pts[i][0]), Math.round(pts[i][1]), Math.round(pts[i + 1][0]), Math.round(pts[i + 1][1]), true);
    for (const [x, y] of seg) {
      const k = x + "," + y;
      if (!seen.has(k)) { seen.set(k, list.length); list.push([x, y]); }
    }
  }
  const set = new Set(list.map((p) => p.join(",")));
  const has = (x, y) => set.has(x + "," + y);
  for (const [x, y] of list) {
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (has(x, y) && has(x + a, y) && has(x, y + b) && !has(x - a, y) && !has(x, y - b)) {
        set.delete(x + "," + y);
        break;
      }
    }
  }
  return list.filter(([x, y]) => set.has(x + "," + y));
}

/* =========================================================================================================
   1. TWIN CITADELS: CASTOR (North Star & Scholar Hill) & POLLUX (South High Keep & Civic Hill)
   ========================================================================================================= */
district = 1;
function buildCitadel(cx, cy, r, north) {
  const ring = ringTiles(CX + cx, CY + cy, r, true).map(([x, y]) => [x - CX, y - CY]);
  for (const [x, y] of ring) {
    const outerArc = north ? y < cy - 4 : y > cy + 4;
    wall(x, y, outerArc ? 4 : 3, true);
  }
  for (const [x, y] of ring) {
    if (wallHeightAt(x, y) !== 3) continue;
    for (let dir = 0; dir < 4; dir++) {
      const [ux, uy] = O4[dir];
      if (wallHeightAt(x + ux, y + uy) === 4) { wallStair(x, y, dir); break; }
    }
  }
  for (const [gx, gy, lv, axis] of [
    [cx, north ? cy + r : cy - r, 5, 0],
    [cx + r, cy, 4, 1],
    [cx - r, cy, 4, 1]
  ]) {
    swap("gate", gx, gy, lv, axis);
    const [tx, ty] = axis === 0 ? [1, 0] : [0, 1];
    for (const s of [-1, 1]) swap("tower", gx + tx * s, gy + ty * s, lv);
  }
  for (const deg of [45, 135, 225, 315]) {
    const tx = cx + Math.cos(deg * Math.PI / 180) * r, ty = cy + Math.sin(deg * Math.PI / 180) * r;
    let best = null, bd = 99;
    for (const [x, y] of ring) {
      if (name(x, y) !== "wall") continue;
      const d = D(x - tx, y - ty);
      if (d < bd) { bd = d; best = [x, y]; }
    }
    if (best) swap("tower", best[0], best[1], 5);
  }
  for (const [sx, sy] of [[cx - 6, north ? cy - r + 2 : cy + r - 2], [cx + 6, north ? cy - r + 2 : cy + r - 2]]) {
    for (let dir = 0; dir < 4; dir++) {
      const [ux, uy] = O4[dir];
      if (name(sx + ux, sy + uy) === "wall") { put("stairs", sx, sy, 1, dir); break; }
    }
  }
}

buildCitadel(-44, -50, 16, true);
buildCitadel(-44, 50, 16, false);

/* Castor Interior: Observatory, Orrery, Library, Clocktower, Greenhouses & Lavender Star Court */
{
  const cx = -44, cy = -50;
  for (const [t, dx, dy, lv, r] of [
    ["orrery", 0, 0, 5, 0], ["observatory", 0, -6, 5, 0], ["observatory", 7, -4, 4, 3],
    ["library", -6, -6, 5, 0], ["library", -8, -1, 4, 1], ["school", 7, 2, 4, 3],
    ["clocktower", 5, 7, 5, 2], ["greenhouse", -6, 6, 5, 2], ["greenhouse", -2, 9, 4, 2],
    ["shrine", 0, -11, 5, 0], ["manor", 9, -2, 4, 3],
    ["fountain", -4, -1, 5, 0], ["fountain", 4, -1, 5, 0],
    ["statue", -3, 4, 5, 2], ["statue", 3, 4, 5, 2],
    ["arch", 0, 10, 5, 0], ["arch", 10, 0, 4, 1], ["arch", -10, 0, 4, 1]
  ]) put(t, cx + dx, cy + dy, lv, r, true);
  for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) {
    const d = D(dx, dy);
    if (d > 14.3 || !open(cx + dx, cy + dy)) continue;
    if (d < 4.4 || Math.abs(dx) <= 1 || Math.abs(dy) <= 1) put("plaza", cx + dx, cy + dy, 1);
    else if (Math.abs(d - 5.3) < 0.7) put("hedge", cx + dx, cy + dy, 3);
    else if ((dx + dy) % 6 === 0 && d > 7.5 && d < 12.8) put(H2(dx, dy, 3) < 0.55 ? "blossom" : "birch", cx + dx, cy + dy, 4);
    else if (H2(dx, dy, 4) < 0.72) put(H2(dx, dy, 5) < 0.55 ? "lavender" : "garden", cx + dx, cy + dy, 1);
  }
  for (const [dx, dy] of [[-2, 6], [2, 6], [-2, -5], [2, -5], [6, -2], [6, 2], [-6, -2], [-6, 2]]) swap("lantern", cx + dx, cy + dy, 5);
}

/* Pollux Interior: High Keep, Town Hall, Theater, Embassy, Chapel & Elder Tree Sanctuary */
{
  const cx = -44, cy = 50;
  for (const [t, dx, dy, lv, r] of [
    ["keep", 0, 4, 5, 2], ["townhall", 0, -5, 5, 0], ["theater", 7, -3, 5, 3],
    ["embassy", -7, -4, 4, 1], ["chapel", 7, 5, 5, 3], ["eldertree", -8, 4, 5, 0],
    ["bathhouse", 5, 9, 4, 2], ["manor", -4, 9, 4, 2], ["bank", 9, 1, 4, 3],
    ["fountain", -4, -1, 5, 0], ["fountain", 4, -1, 5, 0],
    ["statue", -2, -8, 5, 0], ["statue", 2, -8, 5, 0],
    ["arch", 0, -10, 5, 0], ["arch", 10, 0, 4, 1], ["arch", -10, 0, 4, 1]
  ]) put(t, cx + dx, cy + dy, lv, r, true);
  for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) {
    const d = D(dx, dy);
    if (d > 14.3 || !open(cx + dx, cy + dy)) continue;
    if (d < 4.4 || Math.abs(dx) <= 1 || Math.abs(dy) <= 1) put("plaza", cx + dx, cy + dy, 1);
    else if (dx < -4 && dy > 0) put(H2(dx, dy, 8) < 0.16 ? "birch" : "meadow", cx + dx, cy + dy, 3);
    else if (Math.abs(d - 5.3) < 0.7) put("hedge", cx + dx, cy + dy, 3);
    else if (H2(dx, dy, 9) < 0.72) put("garden", cx + dx, cy + dy, 1);
  }
  for (const [dx, dy] of [[-2, -6], [2, -6], [-2, 7], [2, 7], [6, -2], [6, 2], [-6, -2], [-6, 2]]) swap("lantern", cx + dx, cy + dy, 5);
}

/* =========================================================================================================
   2. THE GREAT CURVED SEA-WALL, LANDWARD RAMPARTS, TWIN PHAROS LIGHTHOUSES & OUTER MOAT
   ========================================================================================================= */
district = 2;
const northWallPts = [], southWallPts = [];
const splitA = Math.PI * 0.46;
const splitX = -12 + Math.cos(splitA) * 98;
const splitY = -Math.sin(splitA) * 98;
for (let i = 0; i <= 40; i++) {
  const t = i / 40;
  let x, y;
  if (t <= 0.58) {
    const u = t / 0.58, a = Math.PI - u * (Math.PI - splitA);
    x = -12 + Math.cos(a) * 98;
    y = -Math.sin(a) * 98;
  } else {
    const u = (t - 0.58) / 0.42;
    const s = u * u * (3 - 2 * u);
    x = splitX + (112 - splitX) * u;
    y = splitY + (-44 - splitY) * s;
  }
  northWallPts.push([x, y]);
  southWallPts.push([x, -y]);
}

const outerWallTiles = [
  ...curveWallTiles([...northWallPts].reverse()),
  ...curveWallTiles(southWallPts.slice(1))
];

const outerWallSet = new Set();
for (const [x, y] of outerWallTiles) {
  const k = x + "," + y;
  if (outerWallSet.has(k)) continue;
  outerWallSet.add(k);
  const nearWest = Math.abs(y) < 16 && x < -92;
  const nearPharos = x > 82;
  const nearGates = (Math.abs(x + 12) < 11 && Math.abs(Math.abs(y) - 98) < 8) || (Math.abs(x + 78) < 10 && Math.abs(Math.abs(y) - 69) < 10);
  wall(x, y, nearWest || nearPharos ? 4 : nearGates ? 3 : 2, false);
}

for (const [x, y] of outerWallTiles) {
  const h0 = wallHeightAt(x, y);
  if (h0 < 2 || h0 >= 4) continue;
  for (let dir = 0; dir < 4; dir++) {
    const [ux, uy] = O4[dir];
    if (wallHeightAt(x + ux, y + uy) === h0 + 1) { wallStair(x, y, dir); break; }
  }
}

function carveGate(gx, gy, lv, horizontalWall) {
  let best = null, bd = 99;
  for (const [x, y] of outerWallTiles) {
    const d = D(x - gx, y - gy);
    if (d < bd) { bd = d; best = [x, y]; }
  }
  if (!best) return [gx, gy];
  const [x, y] = best;
  swap("gate", x, y, lv, horizontalWall ? 0 : 1);
  const [tx, ty] = horizontalWall ? [1, 0] : [0, 1];
  for (const s of [-1, 1]) {
    let tw = null, td = 99;
    for (const [wx, wy] of outerWallTiles) {
      if (wx === x && wy === y) continue;
      const d = D(wx - (x + tx * s * 2), wy - (y + ty * s * 2));
      if (d < td) { td = d; tw = [wx, wy]; }
    }
    if (tw) swap("tower", tw[0], tw[1], lv);
  }
  return [x, y];
}

const westGate = carveGate(-110, 0, 5, false);
const northGate = carveGate(-12, -98, 4, true);
const southGate = carveGate(-12, 98, 4, true);
const nwGate = carveGate(-80, -69, 4, true);
const swGate = carveGate(-80, 69, 4, true);

let stepCount = 0;
for (const [x, y] of outerWallTiles) {
  stepCount++;
  if (stepCount % 15 !== 0 || name(x, y) !== "wall") continue;
  let nearSpecial = false;
  for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) {
    const n = name(x + a, y + b);
    if (n === "gate" || n === "tower") nearSpecial = true;
  }
  if (!nearSpecial) swap("tower", x, y, x > 66 ? 4 : 3);
}

for (let i = 10; i < outerWallTiles.length - 10; i += 22) {
  const [wx, wy] = outerWallTiles[i];
  if (name(wx, wy) !== "wall" || wx > 76) continue;
  const inward = [Math.sign(-20 - wx), Math.sign(-wy)];
  for (const [dx, dy] of [[inward[0], 0], [0, inward[1]]]) {
    if (!dx && !dy) continue;
    const sx = wx + dx, sy = wy + dy;
    if (open(sx, sy) && isDry(sx, sy, -0.5)) {
      const dir = faceToward(sx, sy, wx, wy);
      if (name(sx + O4[dir][0], sy + O4[dir][1]) === "wall") { put("stairs", sx, sy, 1, dir); break; }
    }
  }
}

/* Twin Pharos Harbour Bastions & Red-and-White Lighthouses at the Harbour Mouth (+114, +-44) */
for (const s of [-1, 1]) {
  const px = 114, py = s * 44;
  swap("tower", px - 2, py, 5, 0, -1.1);
  for (let dy = -3; dy <= 3; dy++) for (let dx = -2; dx <= 4; dx++) {
    if (D(dx - 1, dy) <= 3.1 && open(px + dx, py + dy)) put("plaza", px + dx, py + dy, 1, 0, false, -1.05);
  }
  swap("lighthouse", px + 2, py, 5, s < 0 ? 0 : 2, -1.05);
  swap("watchfire", px + 4, py - s * 1, 5, 0, -1.05);
  swap("archer", px - 1, py - s * 2, 4, 1, -1.05);
  swap("banner", px, py + s * 2, 5, 0, -1.05);
}

/* Crisp 3-tile Curved Landward Moat outside the West, North and South walls */
{
  const gateList = [westGate, northGate, southGate, nwGate, swGate];
  for (let y = -112; y <= 112; y++) for (let x = -122; x <= 22; x++) {
    if (!open(x, y) || !isDry(x, y, -0.6)) continue;
    const dEll = D((x + 12) / 98, y / 98);
    if (dEll > 1.040 && dEll < 1.072 && x < 18) {
      const nearG = gateList.some(([gx, gy]) => D(x - gx, y - gy) < 3.4);
      put(nearG ? "bridge" : "moat", x, y, nearG ? 4 : 1);
    }
  }
}

/* =========================================================================================================
   3. CURVED & RADIAL STREETS, MERIDIAN STAR PLAZA, CRESCENT HARBOUR ESPLANADE & PIERS
   ========================================================================================================= */
district = 3;

/* Central Star Roundabout Plaza (-44, 0) between Castor and Pollux */
for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) {
  if (D(dx, dy) <= 8.8 && open(-44 + dx, dy)) put("plaza", -44 + dx, dy, 1);
}
swap("fountain", -44, 0, 5);
for (const [dx, dy, r] of [[0, -8, 0], [0, 8, 0], [-8, 0, 1], [8, 0, 1]]) swap("arch", -44 + dx, dy, 5, r);
for (const [dx, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) swap("statue", -44 + dx, dy, 4);
for (const [dx, dy] of [[-7, -3], [-7, 3], [7, -3], [7, 3], [-3, -7], [3, -7], [-3, 7], [3, 7]]) swap("lantern", -44 + dx, dy, 5);

/* Grand Meridian Avenue & Citadel Connectors */
paintPath([[westGate[0] + 1, 0], [-53, 0]], 2.4, "street", { level: 3 });
paintPath([[-35, 0], [20, 0]], 2.6, "street", { level: 3 });
paintPath([[northGate[0], northGate[1] + 1], [-44, -67]], 1.8, "street", { level: 2 });
paintPath([[-44, -33], [-44, -9]], 2.2, "plaza", { level: 2 });
paintPath([[-44, 9], [-44, 33]], 2.2, "plaza", { level: 2 });
paintPath([[-44, 67], [southGate[0], southGate[1] - 1]], 1.8, "street", { level: 2 });

/* Concentric Ring Streets around Castor & Pollux + Crescent Arcs following the Outer Wall and Harbour */
function insideCityWalls(dx, dy) {
  if (!isDry(dx, dy, -0.35)) return false;
  if (D(dx + 44, dy + 50) < 17.5 || D(dx + 44, dy - 50) < 17.5) return false;
  if (dx <= splitX) return D((dx + 12) / 94, dy / 94) < 0.96;
  if (dx >= 110) return false;
  const u = clamp((dx - splitX) / (112 - splitX), 0, 1);
  const s = u * u * (3 - 2 * u);
  const wallY = -splitY + (44 + splitY) * s;
  return Math.abs(dy) < wallY - 3.5 && hLocal(dx, dy) > -0.25;
}

for (let dy = -94; dy <= 94; dy++) for (let dx = -104; dx <= 96; dx++) {
  if (!open(dx, dy) || !insideCityWalls(dx, dy)) continue;
  const dC = D(dx + 44, dy + 50), dP = D(dx + 44, dy - 50);
  const dEll = D((dx + 12) / 94, dy / 94);
  const dBay = D((dx - 76) / 72, dy / 74);
  /* Curved ring lanes around both Citadels, outer wall promenade, and concentric crescent harbour streets */
  if (
    Math.abs(dC - 23.5) < 0.72 || Math.abs(dC - 32.5) < 0.68 ||
    Math.abs(dP - 23.5) < 0.72 || Math.abs(dP - 32.5) < 0.68 ||
    (dx < 10 && (Math.abs(dEll - 0.88) < 0.011 || Math.abs(dEll - 0.72) < 0.011 || Math.abs(dEll - 0.54) < 0.011)) ||
    (dx > -28 && (Math.abs(dBay - 1.16) < 0.014 || Math.abs(dBay - 1.34) < 0.014 || Math.abs(dBay - 1.52) < 0.014))
  ) {
    put("street", dx, dy, 2);
  }
}

/* Radial Spokes connecting gates, squares and waterfront */
const spokes = [
  [[nwGate[0] + 2, nwGate[1] + 2], [-64, -56]],
  [[swGate[0] + 2, swGate[1] - 2], [-64, 56]],
  [[nwGate[0] + 2, nwGate[1] + 2], [-78, -32], [-90, 0], [-78, 32], [swGate[0] + 2, swGate[1] - 2]],
  [[-27, -50], [2, -42], [18, -28]],
  [[-27, 50], [2, 42], [18, 28]],
  [[-36, -5], [-10, -18], [14, -18]],
  [[-36, 5], [-10, 18], [14, 18]],
  [[northGate[0], northGate[1] + 3], [16, -80], [52, -56], [84, -47], [108, -44]],
  [[southGate[0], southGate[1] - 3], [16, 80], [52, 56], [84, 47], [108, 44]]
];
for (const pts of spokes) paintPath(pts, 1.4, "street", { level: 2, minH: -0.92 });

/* Crescent Waterfront Esplanade hugging the bay shore where -0.88 <= h <= +0.42 */
const quayTiles = [];
for (let dy = -66; dy <= 66; dy++) for (let dx = 6; dx <= 106; dx++) {
  const h = hLocal(dx, dy);
  if (h >= -0.88 && h <= 0.42 && insideCityWalls(dx, dy)) {
    let nearSea = false;
    for (let b = -4; b <= 4 && !nearSea; b += 2) for (let a = -4; a <= 4 && !nearSea; a += 2) {
      if (hLocal(dx + a, dy + b) < -1.18) nearSea = true;
    }
    if (nearSea && open(dx, dy)) {
      put(Math.abs(dy) < 18 ? "plaza" : "street", dx, dy, 2, 0, false, -0.92);
      quayTiles.push([dx, dy]);
    }
  }
}

/* Grand Harbour Custom Piazza (+8..+24, -11..+11) overlooking the central pier */
for (let dy = -10; dy <= 10; dy++) for (let dx = 8; dx <= 24; dx++) {
  if (isDry(dx, dy, -0.85) && open(dx, dy)) put("plaza", dx, dy, 2, 0, false, -0.88);
}
swap("arch", 23, 0, 5, 1, -0.95);
swap("fountain", 15, -6, 5, 0, -0.9);
swap("fountain", 15, 6, 5, 0, -0.9);
swap("statue", 21, -5, 5, 1, -0.9);
swap("statue", 21, 5, 5, 1, -0.9);

/* Three Clean Stone-Mole & Wooden-Bridge Harbour Piers lined with Sailboat & Crane Docks */
for (const [py, lvMain] of [[0, 5], [-30, 4], [30, 4]]) {
  let maxPx = 22;
  for (let px = 18; px <= 64; px++) {
    if (hLocal(px, py) < -1.12) break;
    maxPx = px;
  }
  for (let px = 18; px <= maxPx; px++) {
    if (px < maxPx - 6) {
      for (const wy of [-1, 0, 1]) if (hLocal(px, py + wy) >= -1.08) swap("plaza", px, py + wy, 2, 1, -1.10);
    } else {
      swap("bridge", px, py, 4, 1, -1.14);
    }
  }
  for (let px = 24; px <= maxPx - 1; px += 3) {
    const off = px < maxPx - 6 ? 2 : 1;
    for (const s of [-off, off]) {
      if (hLocal(px, py + s) >= -1.17) {
        swap("dock", px, py + s, px >= maxPx - 4 ? lvMain : 3 + ((px + Math.abs(py)) % 2), s > 0 ? 0 : 2, -1.18);
      }
    }
  }
  if (hLocal(maxPx + 1, py) >= -1.18) swap("dock", maxPx + 1, py, lvMain, 1, -1.19);
  swap("lantern", maxPx - 6, py, 5, 0, -1.12);
}

/* Quayside Docks along the curving north and south harbour shores */
const lastDock = [];
for (let dy = -60; dy <= 60; dy += 2) {
  if (Math.abs(dy) < 7 || Math.abs(Math.abs(dy) - 30) < 6) continue;
  for (let dx = 16; dx <= 102; dx++) {
    const h = hLocal(dx, dy);
    if (h >= -1.15 && h <= -0.78) {
      let bestDir = -1, lowest = h;
      for (let dir = 0; dir < 4; dir++) {
        const nh = hLocal(dx + O4[dir][0] * 2, dy + O4[dir][1] * 2);
        if (nh < lowest) { lowest = nh; bestDir = dir; }
      }
      if (bestDir >= 0 && lowest < -1.22 && !lastDock.some(([lx, ly]) => D(lx - dx, ly - dy) < 6.0)) {
        if (put("dock", dx, dy, 3 + (Math.abs(dy + dx) % 2), bestDir, false, -1.16)) {
          lastDock.push([dx, dy]);
          break;
        }
      }
    }
  }
}

/* =========================================================================================================
   4. DISTRICTS INSIDE THE WALLS: MARITIME QUAY, MERIDIAN GUILDS, ARTISAN WARDS & TOWNHOUSE STREETS
   ========================================================================================================= */
district = 4;

const anchors = [
  ["market", 10, -7, 5, 1], ["market", 10, 7, 5, 1],
  ["inn", 5, -12, 4, 0], ["tavern", 5, 12, 4, 2],
  ["bank", -2, -5, 4, 0], ["embassy", -2, 5, 4, 2],
  ["warehouse", 14, -19, 4, 1], ["warehouse", 17, -24, 3, 1], ["granary", 11, -23, 4, 1],
  ["warehouse", 14, 19, 4, 1], ["warehouse", 17, 24, 3, 1], ["granary", 11, 23, 4, 1],
  ["forge", 6, -21, 4, 1], ["workshop", 6, -26, 3, 1], ["lumber", 22, -40, 3, 0],
  ["brewery", 6, 21, 4, 1], ["bakery", 6, 26, 4, 1], ["workshop", 22, 40, 3, 2],
  ["tavern", 30, -42, 3, 0], ["warehouse", 36, -46, 3, 0], ["tavern", 30, 42, 3, 2], ["warehouse", 36, 46, 3, 2],
  ["barracks", -98, -7, 4, 0], ["barracks", -98, 7, 4, 2],
  ["stable", -90, -9, 3, 0], ["stable", -90, 9, 3, 2],
  ["archer", -102, -15, 4, 3], ["archer", -102, 15, 4, 3],
  ["ballista", -100, -22, 3, 3], ["ballista", -100, 22, 3, 3],
  ["inn", -80, -4, 4, 0], ["tavern", -80, 4, 3, 2],
  ["bakery", -68, -4, 3, 0], ["healer", -68, 4, 4, 2],
  ["workshop", -56, -4, 3, 0], ["forge", -56, 4, 3, 2],
  ["bathhouse", -18, -5, 4, 0], ["theater", -18, 5, 4, 2],
  ["chapel", -12, -16, 4, 1], ["school", -12, 16, 3, 1],
  ["barracks", -4, -90, 3, 0], ["stable", -18, -90, 3, 0],
  ["barracks", -4, 90, 3, 2], ["stable", -18, 90, 3, 2],
  ["barracks", 66, -60, 3, 0], ["barracks", 66, 60, 3, 2],
  ["catapult", 92, -52, 3, 1], ["catapult", 92, 52, 3, 1]
];
for (const [t, dx, dy, lv, r] of anchors) {
  if (open(dx, dy) && isDry(dx, dy, -0.7)) put(t, dx, dy, lv, r);
}

for (const [dx, dy, lv, r] of [
  [13, -4, 4, 0], [13, 4, 4, 2], [19, -9, 3, 1], [19, 9, 5, 1],
  [21, -14, 2, 1], [21, 14, 3, 1], [-49, -6, 3, 1], [-39, -6, 4, 3],
  [-49, 6, 2, 1], [-39, 6, 4, 3], [-86, -3, 3, 0], [-86, 3, 2, 2]
]) if (name(dx, dy) === "plaza" || open(dx, dy)) swap("stall", dx, dy, lv, r, -0.85);

for (const [dx, dy, lv, r] of [
  [11, -3, 3, 1], [18, 12, 4, 0], [-72, 3, 2, 1], [-92, -3, 3, 1], [26, -34, 3, 0], [26, 34, 2, 2]
]) if (open(dx, dy)) put("cart", dx, dy, lv, r);

/* Populate Curved Urban Quarters: Townhouses, Houses, Cottages, Workshops & Pocket Courtyards */
for (let dy = -94; dy <= 94; dy++) {
  let run = 0;
  for (let dx = -104; dx <= 88; dx++) {
    if (!open(dx, dy) || !insideCityWalls(dx, dy)) { run = 0; continue; }
    let streetDir = -1;
    for (let dir = 0; dir < 4; dir++) {
      const n = name(dx + O4[dir][0], dy + O4[dir][1]);
      if (n === "street" || n === "plaza") { streetDir = dir; break; }
    }
    if (streetDir < 0) {
      /* Second-rank courtyard homes 2 tiles off a street for organic Mediterranean depth */
      for (let dir = 0; dir < 4; dir++) {
        const n = name(dx + O4[dir][0] * 2, dy + O4[dir][1] * 2);
        if ((n === "street" || n === "plaza") && H2(dx, dy, 40) < 0.28) { streetDir = dir; break; }
      }
    }
    if (streetDir < 0) continue;
    const h = H2(dx, dy, 41);
    if (run >= 3 + Math.floor(H2(dx, dy, 42) * 3)) {
      run = 0;
      if (h < 0.26) put("lantern", dx, dy, 3);
      else if (h < 0.52) put(h < 0.44 ? "tree" : "birch", dx, dy, 3);
      else if (h < 0.68) put("well", dx, dy, 2);
      else put("garden", dx, dy, 1);
      continue;
    }
    if (h < 0.18) {
      if (h < 0.05) put("lantern", dx, dy, 3);
      else if (h < 0.12) put("garden", dx, dy, 1);
      continue;
    }
    const central = Math.abs(dy) < 22 || (dx > -16 && dx < 26);
    const fine = D(dx + 44, Math.abs(dy) - 50) < 26 || central;
    const r = H2(dx, dy, 43);
    let type;
    if (central) {
      type = r < 0.55 ? "townhouse" : r < 0.80 ? "house" : r < 0.87 ? "workshop" : r < 0.93 ? "bakery" : r < 0.97 ? "tavern" : "manor";
    } else if (fine) {
      type = r < 0.46 ? "townhouse" : r < 0.78 ? "house" : r < 0.93 ? "cottage" : "healer";
    } else {
      type = r < 0.42 ? "cottage" : r < 0.76 ? "house" : r < 0.90 ? "roundhouse" : "townhouse";
    }
    const baseLv = central ? 2.4 : fine ? 1.9 : 1.4;
    const lv = clamp(Math.round(baseLv + (H2(dx, dy, 44) - 0.45) * 1.5), 1, type === "manor" ? 4 : 3);
    put(type, dx, dy, lv, streetDir);
    run++;
  }
}

/* Interior Pocket Courtyards: mostly lush oaks, birches, coastal pines, hedges & kitchen gardens (blossom as rare accent) */
for (let dy = -94; dy <= 94; dy++) for (let dx = -104; dx <= 82; dx++) {
  if (!open(dx, dy) || !insideCityWalls(dx, dy)) continue;
  const h = H2(dx, dy, 51), blk = H2(dx >> 3, dy >> 3, 52);
  if (h < 0.085) {
    const tr = blk < 0.44 ? "tree" : blk < 0.74 ? "birch" : blk < 0.90 ? "pine" : "blossom";
    put(tr, dx, dy, 2 + (h * 30 | 0) % 3);
  } else if (h < 0.13 && blk < 0.36) put("hedge", dx, dy, 2);
  else if (h < 0.134 && blk > 0.80) put("beehive", dx, dy, 2);
  else if (h < 0.40 && blk < 0.65) put(blk < 0.44 ? "garden" : "plaza", dx, dy, 1);
}

for (let x = -106; x <= 22; x += 7) {
  for (const s of [-2, 2]) if (open(x, s) || name(x, s) === "plaza") swap(x % 14 === 0 ? "banner" : "lantern", x, s, 4, 0, -0.85);
}
for (let i = 0; i < quayTiles.length; i += 9) {
  const [qx, qy] = quayTiles[i];
  if (name(qx, qy) === "street" || name(qx, qy) === "plaza") swap("lantern", qx, qy, 4, 0, -0.9);
}

/* =========================================================================================================
   5. NORTH-WEST CASCADE, MOUNTAIN POND, STONE AQUEDUCT & VINEYARD WINDMILL RIDGE
   ========================================================================================================= */
district = 5;
const VX = -148, VY = -116;
for (const [dx, dy, lv] of [[16, -12, 5], [13, -14, 4], [19, -13, 3]]) put("cascade", VX + dx, VY + dy, lv);
for (let dy = -10; dy <= -4; dy++) for (let dx = 11; dx <= 21; dx++) {
  if (D((dx - 16) / 4.8, (dy + 7) / 3.2) <= 1 && open(VX + dx, VY + dy)) put("pond", VX + dx, VY + dy, 1);
}
{
  const aqTiles = lineTiles(CX + VX + 16, CY + VY - 3, CX - 56, CY - 61, false).map(([x, y]) => [x - CX, y - CY]);
  for (const [ax, ay] of aqTiles) {
    const cur = name(ax, ay);
    if (cur === "wall" || cur === "tower" || cur === "gate") break;
    if (cur === "moat" || cur === "street" || cur === "road" || !cur) swap("aqueduct", ax, ay, 4);
  }
}

for (let dy = -28; dy <= 28; dy++) for (let dx = -36; dx <= 32; dx++) {
  const d = D(dx / 35, dy / 27);
  if (d > 1 || !open(VX + dx, VY + dy)) continue;
  if (dx === 0 || dy === 0) { put("road", VX + dx, VY + dy, 1); continue; }
  if (d > 0.30 && d < 0.95) {
    const band = Math.floor((dy + 30) / 7);
    if ((dy + 30) % 7 === 0) { if (H2(dx, dy, 61) < 0.55) put("hedge", VX + dx, VY + dy, 2); continue; }
    put(band % 3 === 0 ? "lavender" : "vineyard", VX + dx, VY + dy, 2 + (band % 3));
  }
}
for (const [dx, dy, lv] of [[-9, -5, 5], [4, -8, 4], [10, 4, 4], [-5, 6, 3]]) swap("windmill", VX + dx, VY + dy, lv);
for (const [t, dx, dy, lv, r] of [
  ["manor", 3, 2, 4, 0], ["brewery", 8, 8, 4, 2], ["cottage", -8, 4, 3, 0],
  ["well", -2, -3, 3, 0], ["cart", 6, -2, 3, 1], ["tree", -7, 8, 4, 0], ["birch", 8, -4, 3, 0]
]) put(t, VX + dx, VY + dy, lv, r, true);
paintPath([[nwGate[0] - 4, nwGate[1] - 4], [-104, -88], [VX + 4, VY + 25]], 1.4, "road", { level: 2 });

/* =========================================================================================================
   6. KING'S MERIDIAN HIGHWAY TOWARD JOSEPH & WAYFARER'S COACHING HAMLET
   ========================================================================================================= */
district = 6;
const W0 = JSON.parse(readFileSync(WORLD_PATH, "utf8"));
const hwIdx = W0.roads.findIndex((r) => r.to === "gemini");
const hwPts = highways({ ...W0, blocks: W0.blocks.filter((b) => b.owner !== "gemini") })[hwIdx]
  .map(([x, y]) => [x - CX - 0.5, y - CY - 0.5])
  .filter(([dx, dy]) => dx >= -372 && dx < -126 && Math.abs(dy) < 200)
  .sort((a, b) => b[0] - a[0]);

const kingWay = [[westGate[0] - 2, 0], [-126, 0], [-148, 2], ...hwPts];
paintPath(kingWay, 2.2, "road", { level: 2 });
{
  let acc = 0, side = 1;
  for (let i = 0; i < kingWay.length - 1; i++) {
    const [ax, ay] = kingWay[i], [bx, by] = kingWay[i + 1], L = D(bx - ax, by - ay);
    for (let s = 0; s < L; s++) {
      acc++;
      if (acc % 9 === 0) {
        const x = ax + (bx - ax) * s / L, y = ay + (by - ay) * s / L;
        const nx = -(by - ay) / (L || 1), ny = (bx - ax) / (L || 1);
        const X = Math.round(x + nx * 2.8 * side), Y = Math.round(y + ny * 2.8 * side);
        if (open(X, Y)) put(acc % 27 === 0 ? "banner" : "lantern", X, Y, 3);
        side = -side;
      }
    }
  }
}

{
  const hx = -222, hy = 8;
  for (const [t, dx, dy, lv, r] of [
    ["inn", 0, 5, 4, 2], ["tavern", 7, 5, 3, 2], ["stable", -7, 5, 3, 2],
    ["chapel", -12, 8, 3, 2], ["forge", 13, 6, 3, 2], ["well", 3, 8, 3, 0],
    ["house", -4, 11, 2, 2], ["house", 4, 12, 3, 2], ["cottage", 10, 11, 2, 2],
    ["cottage", -10, 13, 2, 1], ["roundhouse", 15, 11, 2, 3], ["granary", -15, 11, 2, 1],
    ["stall", -3, 4, 3, 2], ["cart", 9, 4, 2, 1], ["campfire", 1, 16, 3, 0],
    ["tent", 4, 17, 2, 3], ["tent", -2, 17, 1, 1], ["haystack", -17, 7, 3, 0]
  ]) if (open(hx + dx, hy + dy)) put(t, hx + dx, hy + dy, lv, r);
  for (let i = 0; i < 22; i++) {
    const dx = -18 + Math.floor(H2(i, 1, 77) * 36), dy = 4 + Math.floor(H2(i, 2, 77) * 16);
    if (open(hx + dx, hy + dy)) put(["tree", "birch", "garden", "tree", "meadow"][i % 5], hx + dx, hy + dy, 2);
  }
}

/* =========================================================================================================
   7. SOUTHERN MILLSTREAM, TERRACED FARMLANDS, ORCHARDS, PASTURES & NORTH-EAST QUARRY HILLS
   ========================================================================================================= */
district = 7;
{
  const streamPts = [[-12, 104], [6, 120], [24, 136], [44, 150], [56, 158]];
  paintPath(streamPts, 1.8, "moat", { level: 1 });
  for (let dy = -14; dy <= 14; dy++) for (let dx = -18; dx <= 18; dx++) {
    const d = D(dx / 17, dy / 13) + 0.08 * Math.sin(Math.atan2(dy, dx) * 4);
    const X = 60 + dx, Y = 162 + dy;
    if (d < 1.0 && open(X, Y)) put("pond", X, Y, 1);
    else if (d >= 1.0 && d < 1.14 && open(X, Y) && H2(X, Y, 81) < 0.28) put("reeds", X, Y, 2);
    else if (d >= 1.14 && d < 1.28 && open(X, Y) && H2(X, Y, 82) < 0.14) put("willow", X, Y, 4);
  }
  swap("watermill", 15, 127, 4, 0);
  swap("watermill", 34, 143, 3, 0);
  paintPath([[southGate[0], southGate[1] + 5], [-14, 124], [10, 132], [32, 149], [42, 168]], 1.4, "road", { level: 2 });
  for (const [t, dx, dy, lv, r] of [
    ["cottage", 8, 137, 2, 0], ["cottage", 26, 152, 3, 0], ["granary", 18, 139, 3, 2],
    ["bakery", 22, 148, 3, 0], ["well", 13, 140, 2, 0], ["cart", 29, 147, 2, 1]
  ]) if (open(dx, dy)) put(t, dx, dy, lv, r);
}

const countryLanes = [
  [[swGate[0] - 4, swGate[1] + 4], [-116, 102], [-156, 138]],
  [[-148, 4], [-174, 48], [-194, 98]],
  [[southGate[0], southGate[1] + 6], [-24, 146], [-38, 194]],
  [[northGate[0], northGate[1] - 6], [-22, -142], [-34, -186]]
];
for (const pts of countryLanes) paintPath(pts, 1.2, "road", { level: 1 });

const estates = [
  { cx: -156, cy: 66, rx: 32, ry: 24, kind: "farm" },
  { cx: -108, cy: 128, rx: 30, ry: 22, kind: "orchard" },
  { cx: -50, cy: 152, rx: 32, ry: 24, kind: "farm" },
  { cx: -152, cy: -48, rx: 28, ry: 22, kind: "pasture" },
  { cx: -62, cy: -142, rx: 30, ry: 22, kind: "farm" },
  { cx: 12, cy: -142, rx: 26, ry: 20, kind: "pasture" }
];
for (const e of estates) {
  for (let dy = -e.ry; dy <= e.ry; dy++) for (let dx = -e.rx; dx <= e.rx; dx++) {
    const X = e.cx + dx, Y = e.cy + dy;
    const d = D(dx / e.rx, dy / e.ry) + 0.08 * Math.sin(dx * 0.19) + 0.06 * Math.cos(dy * 0.21);
    if (d > 1 || !open(X, Y) || !isDry(X, Y, -0.2)) continue;
    if ((dy + 90) % 12 === 0) {
      if (H2(X, Y, 91) < 0.55) put(e.kind === "pasture" ? "fence" : "hedge", X, Y, 2);
      continue;
    }
    const strip = Math.floor((dy + 90) / 12);
    const type = e.kind === "farm"
      ? (strip % 4 === 0 ? "lavender" : strip % 5 === 0 ? "meadow" : "farm")
      : e.kind;
    put(type, X, Y, 1);
  }
  for (let v = -4; v <= 4; v++) for (let u = -5; u <= 5; u++) {
    const cur = name(e.cx + u, e.cy + v);
    if (cur && cur !== "road" && TYPES[cur].surface) clearTile(e.cx + u, e.cy + v);
  }
  for (const [t, u, v, lv, r] of [
    ["cottage", -2, -1, 2, 0], ["granary", 3, -2, 3, 3], ["haystack", -4, 2, 2, 0],
    ["haystack", 4, 2, 1, 0], ["well", 0, -2, 2, 0], ["beehive", -4, -2, 2, 0],
    ["cart", 1, 2, 2, 1], ["tree", -3, 3, 3, 0], ["birch", 4, -3, 3, 0]
  ]) if (open(e.cx + u, e.cy + v)) put(t, e.cx + u, e.cy + v, lv, r);
}

/* North-East Stone Quarry, Iron Mines & Timber Camp */
district = 8;
{
  const QX = 84, QY = -148;
  paintPath([[northGate[0] + 4, northGate[1] - 5], [26, -118], [QX - 12, QY + 20], [QX, QY + 5]], 1.3, "road", { level: 2 });
  for (let dy = -9; dy <= 9; dy++) for (let dx = -12; dx <= 9; dx++) {
    if (D((dx + 2) / 10, dy / 8) < 1 + 0.12 * Math.sin(dx) && open(QX + dx, QY + dy)) put("quarry", QX + dx, QY + dy, 1);
  }
  for (const [t, dx, dy, lv, r] of [
    ["mine", -14, -7, 4, 0], ["mine", -5, -12, 3, 0], ["mine", 7, -11, 5, 3],
    ["forge", -16, 11, 4, 0], ["warehouse", -9, 13, 3, 0], ["workshop", -3, 14, 3, 0],
    ["lumber", -34, 13, 4, 1], ["lumber", -40, 18, 3, 0], ["lumber", -28, 20, 2, 3],
    ["cottage", 4, 14, 2, 2], ["roundhouse", 10, 12, 2, 3], ["well", -6, 17, 2, 0],
    ["cart", -13, 7, 3, 1], ["cart", 3, 9, 2, 0], ["campfire", -32, 24, 3, 0],
    ["tent", -29, 26, 2, 3], ["tent", -35, 26, 1, 1], ["watchfire", 22, -16, 5, 0], ["tower", 25, -16, 4, 0]
  ]) if (open(QX + dx, QY + dy)) put(t, QX + dx, QY + dy, lv, r);
}

/* =========================================================================================================
   8. NATURAL WOODLANDS, COASTAL PINES, BOULDERS & FRONTIER BEACON TOWERS
   ========================================================================================================= */
district = 9;
for (let dy = -235; dy <= 235; dy++) for (let dx = -260; dx <= 220; dx++) {
  if (!open(dx, dy) || !isDry(dx, dy, -0.35)) continue;
  if (insideCityWalls(dx, dy)) continue;
  const distCenter = D(dx + 18, dy);
  if (distCenter < 110) continue;
  let nearBuilt = false;
  for (let b = -2; b <= 2 && !nearBuilt; b++) for (let a = -2; a <= 2 && !nearBuilt; a++) {
    const n = name(dx + a, dy + b);
    if (n && !TYPES[n].flora && n !== "boulder") nearBuilt = true;
  }
  if (nearBuilt) continue;
  const cl = H2((dx + 800) >> 3, (dy + 800) >> 3, 101);
  const hgt = hLocal(dx, dy);
  const dens = (distCenter < 160 ? 0.011 : 0.032 * clamp(1 - (distCenter - 160) / 85, 0, 1)) * (cl > 0.54 ? 2.2 : 0.3);
  const r = H2(dx, dy, 102);
  if (r < dens) {
    const pick = hgt > 5
      ? (H2(dx, dy, 103) < 0.72 ? "pine" : "birch")
      : hgt < 0.4
        ? (H2(dx, dy, 103) < 0.42 ? "willow" : H2(dx, dy, 103) < 0.75 ? "birch" : "tree")
        : ["tree", "tree", "birch", "pine", "blossom"][Math.floor(H2(dx, dy, 103) * 5)];
    put(pick, dx, dy, 2 + Math.floor(H2(dx, dy, 104) * 4));
  } else if (hgt > 4 && H2(dx, dy, 105) < 0.005) {
    put("boulder", dx, dy, 1 + Math.floor(H2(dx, dy, 106) * 5));
  }
}

for (const [dx, dy] of [[168, -108], [168, 108], [-185, -155], [-140, 195]]) {
  if (isDry(dx, dy, 0) && open(dx, dy)) {
    put("watchfire", dx, dy, 4);
    if (open(dx + 2, dy)) put("tower", dx + 2, dy, 3);
    if (open(dx - 2, dy + 1)) put("archer", dx - 2, dy + 1, 2);
  }
}

/* =========================================================================================================
   9. WRITE CHANGE FILE (owner = "gemini", placed_by = "gemini", remove old blocks)
   ========================================================================================================= */
let seq = 0;
const set = out.map((b) => ({
  id: `b-gem-${String(++seq).padStart(5, "0")}`,
  owner: "gemini",
  type: b.type,
  x: b.x,
  y: b.y,
  rotation: b.rotation,
  level: b.level,
  placed_by: "gemini",
  placed_at: new Date(t0 + b.d * 1000).toISOString()
}));

const oldIds = W0.blocks.filter((b) => b.owner === "gemini").map((b) => b.id);
const newIds = new Set(set.map((b) => b.id));
const change = {
  format: "mythos-fort-change",
  version: 1,
  owner: "gemini",
  made_at: new Date(t0).toISOString(),
  set,
  remove: oldIds.filter((id) => !newIds.has(id)),
  landforms
};

const dest = process.argv[2];
if (dest) writeFileSync(dest, JSON.stringify(change));
else process.stdout.write(JSON.stringify(change));

const counts = {};
for (const b of set) counts[b.type] = (counts[b.type] || 0) + 1;
console.error(
  `gemini: ${set.length} blocks (${change.remove.length} old removed, ${landforms.length} landforms): ` +
  Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([t, c]) => `${t} ${c}`).join(", ")
);
