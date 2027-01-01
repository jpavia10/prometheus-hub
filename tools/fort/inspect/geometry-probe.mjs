/* Geometry & interior extraction probe for Fort Inspector (Checks 1–4).
   Instruments Mesh(detail) and insideOf() without modifying any game module.
   Detects:
   - Explicit B.door(w, h) calls
   - Arched & hand-drawn doors on exterior facades (including porch/portico doors
     and open framed doorways like granary)
   - Interior rooms, walls, doorway gaps, floor elevations, stairs (exact steps,
     rise, run, width, direction), stairwells (well openings), and placed
     furniture 2D/3D AABBs. */
import { Mesh, MAT } from "../../../pillars/mythos/fort/js/build.js";
import { model } from "../../../pillars/mythos/fort/js/draw.js";
import { insideOf, cellsAt, wingsAt, BASE as INSIDE_BASE } from "../../../pillars/mythos/fort/js/inside.js";
import { inRoom } from "./navgrid.mjs";
import { rect, spot } from "../../../pillars/mythos/fort/js/furnish.js";
import { doorIn, readPlan } from "../../../pillars/mythos/fort/js/plan.js";
import { endOf, heightOn, laneOf } from "../../../pillars/mythos/fort/js/houseplan.js";

const isDarkColor = (c) => {
  if (typeof c === "string" && c.startsWith("#") && c.length >= 7) {
    const r = parseInt(c.slice(1, 3), 16);
    const g = parseInt(c.slice(3, 5), 16);
    const b = parseInt(c.slice(5, 7), 16);
    return (r + g + b) / 3 < 135;
  }
  if (Array.isArray(c) && c.length >= 3) {
    return (c[0] + c[1] + c[2]) / 3 < 135;
  }
  return false;
};

/* Compute world-space bbox of vertices added between pStart and B.p.length */
function rangeBBox(B, pStart) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = pStart; i < B.p.length; i += 3) {
    const x = B.p[i], y = B.p[i + 1], z = B.p[i + 2];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  if (!Number.isFinite(x0)) return null;
  return { x0, x1, y0, y1, z0, z1, w: x1 - x0, h: y1 - y0, d: z1 - z0 };
}

/* Convert a room's declared door [side, u, width] to approximate world (x, z, axis, outDir).
   side: 0 = +z (south), 1 = +x (east), 2 = -z (north), 3 = -x (west). */
function doorWorldAnchor(room, d) {
  const [side, u, w] = d;
  const cx = (room.x0 + room.x1) / 2;
  const cz = (room.z0 + room.z1) / 2;
  if (side === 0) return { x: cx - u, z: room.z1, axis: "x", outSign: 1, side, declaredW: w };
  if (side === 1) return { x: room.x1, z: cz + u, axis: "z", outSign: 1, side, declaredW: w };
  if (side === 2) return { x: cx + u, z: room.z0, axis: "x", outSign: -1, side, declaredW: w };
  return { x: room.x0, z: cz - u, axis: "z", outSign: -1, side, declaredW: w };
}

/* Merge only polygons that belong to the same contiguous door leaf/arch
   (overlapping or touching along u within 0.025 and same facade plane within 0.04). */
function clusterDoorSeed(seed, candidates, axis) {
  const planeOf = (fp) => (axis === "x" ? (fp.box.z0 + fp.box.z1) / 2 : (fp.box.x0 + fp.box.x1) / 2);
  const uRange = (fp) => (axis === "x" ? [fp.box.x0, fp.box.x1] : [fp.box.z0, fp.box.z1]);
  const seedPlane = planeOf(seed);
  let [u0, u1] = uRange(seed);
  let y0 = seed.box.y0, y1 = seed.box.y1;

  /* Expand to directly touching/overlapping arch transom or double-leaf partner */
  let changed = true;
  const used = new Set([seed]);
  while (changed) {
    changed = false;
    for (const c of candidates) {
      if (used.has(c)) continue;
      if (Math.abs(planeOf(c) - seedPlane) > 0.04) continue;
      const [cu0, cu1] = uRange(c);
      const uOverlapOrTouch = cu1 >= u0 - 0.02 && cu0 <= u1 + 0.02;
      const yOverlapOrTouch = c.box.y1 >= y0 - 0.02 && c.box.y0 <= y1 + 0.02;
      /* Don't let cluster grow wider than 0.45 (excludes full-wall planking) */
      const nextW = Math.max(u1, cu1) - Math.min(u0, cu0);
      if (uOverlapOrTouch && yOverlapOrTouch && nextW <= 0.45) {
        u0 = Math.min(u0, cu0);
        u1 = Math.max(u1, cu1);
        y0 = Math.min(y0, c.box.y0);
        y1 = Math.max(y1, c.box.y1);
        used.add(c);
        changed = true;
      }
    }
  }
  return { u0, u1, y0, y1, w: u1 - u0, h: y1 - y0, plane: seedPlane };
}

/* Probe an exterior model at a given detail level (0, 1, or 2). */
export function probeExterior(spec, detail = 0) {
  const B = new Mesh(detail);
  B.rooms = [];
  const standardDoors = [];
  const facadePolys = [];
  const jambPolys = [];

  const origDoor = B.door.bind(B);
  B.door = function (w, h, o = {}) {
    const a = this.pt([0, 0, 0]);
    const b = this.pt([0, h, 0]);
    const c = this.pt([w, 0, 0]);
    const mw = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const mh = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    standardDoors.push({
      source: "B.door",
      w: +mw.toFixed(4),
      h: +mh.toFixed(4),
      x: +a[0].toFixed(4),
      y: +a[1].toFixed(4),
      z: +a[2].toFixed(4),
    });
    return origDoor(w, h, o);
  };

  const recordCandidate = (box, o) => {
    if (!box || box.y0 > 0.35 || box.h < 0.08 || box.h > 0.85) return;
    const thinX = box.w < 0.06 && box.d >= 0.06 && box.d <= 0.45;
    const thinZ = box.d < 0.06 && box.w >= 0.06 && box.w <= 0.45;
    if (thinX || thinZ) {
      const m = o.m;
      const looksDoorish =
        m === MAT.PLANK || m === MAT.LOG || m === MAT.GLOW || m === MAT.METAL || isDarkColor(o.c);
      if (looksDoorish) {
        facadePolys.push({ box, axis: thinZ ? "x" : "z", m, c: o.c || "" });
      }
    }
    /* Also record vertical jambs/posts (narrow in one axis, decent height >= 0.14) for open archways */
    if (box.h >= 0.14 && box.h <= 0.70 && box.w <= 0.10 && box.d <= 0.10) {
      jambPolys.push({ box, m: o.m });
    }
  };

  const origPoly = B.poly.bind(B);
  B.poly = function (pts, o = {}) {
    const pStart = this.p.length;
    const ret = origPoly(pts, o);
    recordCandidate(rangeBBox(this, pStart), o);
    return ret;
  };

  const origBox = B.box.bind(B);
  B.box = function (x, y, z, w, h, d, o = {}) {
    const pStart = this.p.length;
    const ret = origBox(x, y, z, w, h, d, o);
    recordCandidate(rangeBBox(this, pStart), o);
    return ret;
  };

  let error = null;
  try {
    model(B, spec.key);
  } catch (e) {
    error = String(e && e.message ? e.message : e);
  }

  const bounds = rangeBBox(B, 0) || { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0, w: 0, h: 0, d: 0 };

  /* Build expected door anchor locations from B.rooms or home plan doorIn */
  const anchors = [];
  if (spec.isHome && spec.plan) {
    const d0 = doorIn(spec.plan, 0);
    const p = readPlan(spec.plan);
    const inset = spec.type === "townhouse" ? 0.075 : 0.10;
    if (d0) {
      const X0 = -p.w / 2, Z0 = -p.d / 2;
      const cell = {
        x0: X0 + d0.i + inset,
        x1: X0 + d0.i + 1 - inset,
        z0: Z0 + d0.j + inset,
        z1: Z0 + d0.j + 1 - inset,
      };
      anchors.push({ ...doorWorldAnchor(cell, [d0.f, 0, 0.15]), base: INSIDE_BASE.home });
    }
  } else {
    for (const r of B.rooms) {
      if (r.y >= 0.02) continue;
      const roomBox = { x0: r.x - r.w / 2, x1: r.x + r.w / 2, z0: r.z - r.d / 2, z1: r.z + r.d / 2 };
      for (const d of r.doors || []) {
        anchors.push({ ...doorWorldAnchor(roomBox, d), base: r.base ?? INSIDE_BASE.big });
      }
    }
  }

  /* Match hand-drawn / arched door polygons around each anchor when not already matched by B.door */
  const handDrawnDoors = [];
  for (const anc of anchors) {
    const hasStdNearby = standardDoors.some(
      (sd) => Math.hypot(sd.x - anc.x, sd.z - anc.z) < 0.45 && sd.y < 0.30
    );
    if (hasStdNearby) continue;

    /* Candidate leaf/arch polygons aligned with wall, allowing outward porch offset up to 0.45 */
    const hits = facadePolys.filter((fp) => {
      if (fp.axis !== anc.axis) return false;
      const cx = (fp.box.x0 + fp.box.x1) / 2;
      const cz = (fp.box.z0 + fp.box.z1) / 2;
      const along = anc.axis === "x" ? Math.abs(cx - anc.x) : Math.abs(cz - anc.z);
      const signedNorm = anc.axis === "x" ? (cz - anc.z) * anc.outSign : (cx - anc.x) * anc.outSign;
      const span = anc.axis === "x" ? fp.box.w : fp.box.d;
      /* Allow small inward offset (-0.15) and larger outward porch/portico offset (+0.45) */
      return along < 0.22 && signedNorm >= -0.15 && signedNorm <= 0.45 && span >= 0.06 && span <= 0.45 && fp.box.y0 <= anc.base + 0.16;
    });

    if (hits.length) {
      /* Pick the best seed polygon: centered closest to anchor along wall, with door-like height >= 0.14 */
      const scored = hits
        .map((fp) => {
          const cx = (fp.box.x0 + fp.box.x1) / 2;
          const cz = (fp.box.z0 + fp.box.z1) / 2;
          const along = anc.axis === "x" ? Math.abs(cx - anc.x) : Math.abs(cz - anc.z);
          const span = anc.axis === "x" ? fp.box.w : fp.box.d;
          const plankBonus = fp.m === MAT.PLANK || isDarkColor(fp.c) ? 0 : 0.08;
          const heightBonus = fp.box.h >= 0.14 ? 0 : 0.15;
          const widthDiff = Math.abs(span - (anc.declaredW || 0.18)) * 0.35;
          return { fp, score: along + plankBonus + heightBonus + widthDiff };
        })
        .sort((a, b) => a.score - b.score);

      const cl = clusterDoorSeed(scored[0].fp, hits, anc.axis);
      const w = +cl.w.toFixed(4);
      const h = +(cl.y1 - cl.y0).toFixed(4);
      if (w >= 0.06 && h >= 0.08) {
        handDrawnDoors.push({
          source: "hand-drawn/arch",
          w,
          h,
          x: +(anc.axis === "x" ? (cl.u0 + cl.u1) / 2 : cl.plane).toFixed(4),
          y: +cl.y0.toFixed(4),
          z: +(anc.axis === "x" ? cl.plane : (cl.u0 + cl.u1) / 2).toFixed(4),
        });
        continue;
      }
    }

    /* Fallback: open framed archway (symmetric pair of vertical jambs framing an open doorway, e.g. granary) */
    const nearJambs = jambPolys.filter((jp) => {
      const cx = (jp.box.x0 + jp.box.x1) / 2;
      const cz = (jp.box.z0 + jp.box.z1) / 2;
      const along = anc.axis === "x" ? cx - anc.x : cz - anc.z;
      const signedNorm = anc.axis === "x" ? (cz - anc.z) * anc.outSign : (cx - anc.x) * anc.outSign;
      return Math.abs(along) >= 0.04 && Math.abs(along) <= 0.25 && signedNorm >= -0.10 && signedNorm <= 0.35 && jp.box.y0 <= anc.base + 0.08;
    });
    const leftJ = nearJambs.filter((jp) => (anc.axis === "x" ? jp.box.x1 : jp.box.z1) <= (anc.axis === "x" ? anc.x : anc.z) - 0.02);
    const rightJ = nearJambs.filter((jp) => (anc.axis === "x" ? jp.box.x0 : jp.box.z0) >= (anc.axis === "x" ? anc.x : anc.z) + 0.02);
    if (leftJ.length && rightJ.length) {
      /* Find closest left/right jamb pair bracketing the doorway */
      const lj = leftJ.sort((a, b) => (anc.axis === "x" ? b.box.x1 - a.box.x1 : b.box.z1 - a.box.z1))[0];
      const rj = rightJ.sort((a, b) => (anc.axis === "x" ? a.box.x0 - b.box.x0 : a.box.z0 - b.box.z0))[0];
      const openW = anc.axis === "x" ? rj.box.x0 - lj.box.x1 : rj.box.z0 - lj.box.z1;
      const openH = Math.min(lj.box.h, rj.box.h);
      if (openW >= 0.08 && openW <= 0.45 && openH >= 0.14) {
        handDrawnDoors.push({
          source: "open-archway",
          w: +openW.toFixed(4),
          h: +openH.toFixed(4),
          x: +anc.x.toFixed(4),
          y: +Math.min(lj.box.y0, rj.box.y0).toFixed(4),
          z: +anc.z.toFixed(4),
        });
      }
    }
  }

  /* Combine ground-floor doors (prefer ground doors y < 0.30) */
  const allDoors = [...standardDoors, ...handDrawnDoors];
  const groundDoors = allDoors.filter((d) => d.y < 0.30);

  return {
    spec,
    detail,
    error,
    bounds,
    triCount: Math.floor(B.idx.length / 3),
    rooms: B.rooms,
    anchors,
    doors: groundDoors.length ? groundDoors : allDoors,
  };
}

/* Verify that a candidate set of boxes inside a B.at(...) call is genuinely a
   monotonic ascending stair flight (not a table/shelf/bench with legs). */
function extractStairFlight(subBoxes, yFloor) {
  const stepBoxes = subBoxes.filter(
    (sb) =>
      sb.h > 0.01 &&
      sb.h < 0.32 &&
      Math.abs(sb.y0 - yFloor) < 0.02 &&
      Math.min(sb.w, sb.d) >= 0.03 &&
      Math.min(sb.w, sb.d) <= 0.18
  );
  if (stepBoxes.length < 5) return null;

  /* Deduplicate by quantized step height (1mm buckets) */
  const byHeight = new Map();
  for (const sb of stepBoxes) {
    const k = Math.round(sb.h * 1000);
    if (!byHeight.has(k)) byHeight.set(k, sb);
  }
  const sorted = [...byHeight.values()].sort((a, b) => a.h - b.h);
  if (sorted.length < 5) return null;

  const rises = [];
  for (let i = 1; i < sorted.length; i++) {
    const dr = sorted[i].h - sorted[i - 1].h;
    if (dr < 0.008 || dr > 0.075) return null; // Not uniform stair steps
    rises.push(dr);
  }

  const first = sorted[0], last = sorted[sorted.length - 1];
  const fx = (first.x0 + first.x1) / 2, fz = (first.z0 + first.z1) / 2;
  const lx = (last.x0 + last.x1) / 2, lz = (last.z0 + last.z1) / 2;
  const dx = lx - fx, dz = lz - fz;
  const totalRun = Math.hypot(dx, dz);
  if (totalRun < 0.10) return null;

  const ux = dx / totalRun, uz = dz / totalRun;
  /* Verify monotonic horizontal progression along (ux, uz) */
  let monoOk = 0;
  for (let i = 1; i < sorted.length; i++) {
    const px = (sorted[i - 1].x0 + sorted[i - 1].x1) / 2;
    const pz = (sorted[i - 1].z0 + sorted[i - 1].z1) / 2;
    const cx = (sorted[i].x0 + sorted[i].x1) / 2;
    const cz = (sorted[i].z0 + sorted[i].z1) / 2;
    const proj = (cx - px) * ux + (cz - pz) * uz;
    if (proj > 0.01) monoOk++;
  }
  if (monoOk < (sorted.length - 1) * 0.75) return null;

  const avgRise = rises.reduce((s, v) => s + v, 0) / rises.length;
  const avgRun = totalRun / (sorted.length - 1);
  const width = Math.abs(ux) > Math.abs(uz) ? first.d : first.w;

  return {
    stepCount: sorted.length,
    steps: sorted.map((sb) => ({
      yTop: +sb.y1.toFixed(4),
      h: +sb.h.toFixed(4),
      cx: +((sb.x0 + sb.x1) / 2).toFixed(4),
      cz: +((sb.z0 + sb.z1) / 2).toFixed(4),
    })),
    width: +width.toFixed(4),
    rise: +avgRise.toFixed(4),
    run: +avgRun.toFixed(4),
    slope: +(avgRise / Math.max(1e-4, avgRun)).toFixed(3),
    dir: [+ux.toFixed(4), +uz.toFixed(4)],
    bottomPos: [+fx.toFixed(4), +fz.toFixed(4)],
    topPos: [+lx.toFixed(4), +lz.toFixed(4)],
  };
}

/* A stair of a floor plan turns (houseplan.js): two flights side by side and a landing. It is taken from
   the plan, since its ends lie next to each other and no row of boxes leads from one to the other. */
function plannedStair(s, f, yFloor) {
  const n = s.steps / 2, t = s.run / n, c = Math.cos(s.a), q = Math.sin(s.a), at = (u, v) => [s.x + u * c + v * q, s.z - u * q + v * c];
  const steps = [0, 1].flatMap((k) => Array.from({ length: n }, (_, i) => {
    const u = -s.L / 2 + ((k ? n - 1 - i : i) + 0.5) * t, v = laneOf(s, k), [cx, cz] = at(u, v), h = heightOn(s, u, v);
    return { yTop: +(yFloor + h).toFixed(4), h: +h.toFixed(4), cx: +cx.toFixed(4), cz: +cz.toFixed(4) };
  }));
  const foot = endOf(s, 0), head = endOf(s, 1), P = [-1, 1].flatMap((a) => [-1, 1].map((b) => at(a * s.L / 2, b * s.w / 2))), xs = P.map((p) => p[0]), zs = P.map((p) => p[1]);
  return {
    planned: true, floor: f, x: s.x, y: yFloor, z: s.z, a: s.a, stepCount: steps.length, steps,
    box: { x0: Math.min(...xs), x1: Math.max(...xs), y0: yFloor, y1: yFloor + s.rise, z0: Math.min(...zs), z1: Math.max(...zs), w: Math.max(...xs) - Math.min(...xs), d: Math.max(...zs) - Math.min(...zs), h: s.rise },
    width: +s.lane.toFixed(4), rise: +(s.rise / s.steps).toFixed(4), run: +t.toFixed(4), slope: +(s.rise / s.steps / t).toFixed(3),
    dir: [s.dx, s.dz], topDir: [-s.dx, -s.dz], bottomPos: [foot.x, foot.z], topPos: [head.x, head.z],
  };
}

/* Probe the interior of a building (all floors, rooms, stairs, wells, and furniture obstacles). */
export function probeInterior(spec) {
  let I = null;
  try {
    I = insideOf(spec.key, spec.type, model);
  } catch (e) {
    return { hasInterior: false, error: String(e && e.message ? e.message : e) };
  }
  if (!I) return { hasInterior: false, error: null };

  const planMatch = /^home_([^_]+)_(\d)_/.exec(spec.key);
  let rec = null;
  if (!planMatch) {
    const pMesh = new Mesh(2);
    pMesh.rooms = [];
    try { model(pMesh, spec.key); } catch (_) {}
    rec = pMesh.rooms.filter((r) => r.y < 0.02);
    rec.sort((a, b) => b.w * b.d - a.w * a.d);
  }

  const floors = [];
  for (let f = 0; f < I.floors; f++) {
    const yFloor = I.base + f * I.storey + 0.012;
    let roomDefs = [];
    if (I.plan) {
      /* A house with a floor plan (houseplan.js): its rooms, its doors and the places where its stairs
         are left stand in the plan, and not in the middle of every tile */
      roomDefs = I.plan.floors[f].rooms.map((r) => {
        const xs = r.outline.map((p) => p[0]), zs = r.outline.map((p) => p[1]);
        return {
          x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
          outline: r.outline, use: r.use, gaps: r.doors.filter((d) => !d.out),
          starts: [
            ...r.doors.filter((d) => d.out && !f).map((d) => [d.x + d.nx * 0.08, d.z + d.nz * 0.08]),
            ...r.stairs.filter((t) => t.down).map((t) => spot(rect(t.x, t.z, t.a, t.L, t.w), t.L / 2 + 0.08, 0)),
          ],
        };
      });
    } else if (planMatch) {
      const inset = spec.type === "townhouse" ? 0.075 : 0.10;
      const d = doorIn(planMatch[1], +planMatch[2]);
      roomDefs = cellsAt(planMatch[1], f, inset).map((c) => ({
        ...c,
        doors: !f && d && c.i === d.i && c.j === d.j ? [[d.f, 0, 0.15]] : [],
      })).sort((a, b) => (b.doors.length - a.doors.length) || 0);
    } else if (rec) {
      roomDefs = wingsAt(rec, f);
    }

    const B = new Mesh(0);
    const items = [];
    const stairs = [];
    const wells = [];
    const rawBoxes = [];

    const origAt = B.at.bind(B);
    B.at = function (x, y, z, a, fn) {
      const pStart = this.p.length;
      const boxStart = rawBoxes.length;
      const res = origAt(x, y, z, a, fn);
      const box = rangeBBox(this, pStart);
      if (box && Math.abs(y - yFloor) < 0.04) {
        const subBoxes = rawBoxes.slice(boxStart);
        const flight = extractStairFlight(subBoxes, yFloor);

        const isWell = !flight && box.h >= 0.08 && box.h <= 0.14 &&
          Math.max(box.w, box.d) >= 0.30 && Math.min(box.w, box.d) >= 0.09 && Math.min(box.w, box.d) <= 0.16 &&
          subBoxes.some((sb) => sb.h <= 0.006 && sb.c === "#1d1510");

        if (flight) {
          stairs.push({ floor: f, x, y, z, a, box, ...flight });
        } else if (isWell) {
          wells.push({ floor: f, x, y, z, a, box });
        } else if (box.h > 0.025) {
          const isThinBanner = Math.min(box.w, box.d) < 0.02 && box.y0 > yFloor + 0.015;
          /* The walls of a planned house are known from the outlines of its rooms: they stand between
             the rooms. Only what stands in a room can be in the way there */
          const isPlanWall = I.plan && !roomDefs.some((r) => inRoom(r, (box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2));
          /* and a stair of the plan, with the rail round its hole, is a stair and no furniture */
          const isPlanStair = I.plan && I.plan.stairs.some((s) => (s.f === f || s.f === f - 1) && Math.hypot(s.x - x, s.z - z) < 0.01);
          if (!isThinBanner && !isPlanWall && !isPlanStair) {
            items.push({ x, y, z, a, box });
          }
        }
      }
      return res;
    };

    const origBox = B.box.bind(B);
    B.box = function (x, y, z, w, h, d, o = {}) {
      const pStart = this.p.length;
      const res = origBox(x, y, z, w, h, d, o);
      const box = rangeBBox(this, pStart);
      if (box) rawBoxes.push({ ...box, c: o.c || "", m: o.m });
      return res;
    };

    let uses = [];
    let drawError = null;
    try {
      const places = I.draw(B, f);
      if (Array.isArray(places)) uses = places;
    } catch (e) {
      drawError = String(e && e.message ? e.message : e);
    }

    if (I.plan) {
      stairs.splice(0, stairs.length, ...I.plan.stairs.filter((s) => s.f === f).map((s) => plannedStair(s, f, yFloor)));
      wells.splice(0, wells.length, ...I.plan.stairs.filter((s) => s.f === f - 1).map((s) => ({ floor: f, x: s.x, y: yFloor, z: s.z, a: s.a, box: plannedStair(s, f, yFloor).box })));
    }

    floors.push({
      floor: f,
      yFloor: +yFloor.toFixed(4),
      rooms: roomDefs,
      stairs,
      wells,
      obstacles: items,
      uses,
      drawError,
    });
  }

  return {
    hasInterior: true,
    error: null,
    floorsCount: I.floors,
    base: I.base,
    storey: I.storey,
    floors,
  };
}
