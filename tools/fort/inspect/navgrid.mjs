/* Shared 2D interior walkability grid for Fort Inspector (Checks 3 & 4).
   Uses WAY from ruler.js (never copied) for person clearance radius. */
import { WAY } from "../../../pillars/mythos/fort/js/ruler.js";

const WALL_T = 0.042;
const PART_T = 0.012;
const COARSE = 0.02; // 0.02 tiles (~13.6 cm) per grid cell
const FINE = 0.005; // a floor of a plan leaves exactly WAY between two pieces: a coarse cell would close it

export function roomInnerBounds(r) {
  /* A room of a floor plan: its outline is the inner face of its walls */
  if (r.outline) return { x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, round: 0 };
  const t0 = r.side && r.side[0] ? PART_T : WALL_T;
  const t1 = r.side && r.side[1] ? PART_T : WALL_T;
  const t2 = r.side && r.side[2] ? PART_T : WALL_T;
  const t3 = r.side && r.side[3] ? PART_T : WALL_T;
  if (r.round) {
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    const rad = Math.max(0.05, r.round - WALL_T);
    return { x0: cx - rad, x1: cx + rad, z0: cz - rad, z1: cz + rad, round: rad, cx, cz };
  }
  return { x0: r.x0 + t3, x1: r.x1 - t1, z0: r.z0 + t2, z1: r.z1 - t0, round: 0 };
}

/* Point inside an outline of any shape, at least margin from its walls */
function inOutline(P, x, z, margin) {
  let odd = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[i], [bx, bz] = P[j], ex = bx - ax, ez = bz - az;
    if (az > z !== bz > z && x < ax + (ex * (z - az)) / ez) odd = !odd;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
    if (margin > 0 && Math.hypot(x - ax - ex * t, z - az - ez * t) < margin) return false;
  }
  return odd;
}

/* Point inside a room's walkable interior */
export function inRoom(r, x, z, margin = 0) {
  if (r.outline) return inOutline(r.outline, x, z, margin);
  const b = roomInnerBounds(r);
  if (b.round) return Math.hypot(x - b.cx, z - b.cz) <= b.round - margin;
  return x >= b.x0 + margin && x <= b.x1 - margin && z >= b.z0 + margin && z <= b.z1 - margin;
}

/* Compute entry point just inside a room's exterior door [side, u, w] */
export function doorEntryPoint(r, d, inset = 0.08) {
  const [side, u] = d;
  const cx = (r.x0 + r.x1) / 2;
  const cz = (r.z0 + r.z1) / 2;
  const b = roomInnerBounds(r);
  if (side === 0) return [cx - u, b.z1 - inset];
  if (side === 1) return [b.x1 - inset, cz + u];
  if (side === 2) return [cx + u, b.z0 + inset];
  return [b.x0 + inset, cz - u];
}

/* Check if a 2D box [ax0, az0, ax1, az1] overlaps a furniture obstacle box */
export function boxesOverlap2D(a, b, pad = 0) {
  return a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.z0 < b.z1 + pad && a.z1 > b.z0 - pad;
}

/* Build a 2D walkability grid for a floor and flood-fill from start points.
   Returns { reachable(x, z), roomReachable(room), boxClear(box), startBlocked, gridStats }. */
export function buildFloorNavGrid(floorData, { startPoints = null, clearance = WAY / 2 } = {}) {
  const rooms = floorData.rooms || [];
  if (!rooms.length) {
    return {
      reachable: () => false,
      roomReachable: () => false,
      boxClear: () => false,
      startBlocked: true,
      gridStats: { walkable: 0, reached: 0 },
    };
  }

  const planned = rooms.every((r) => r.outline), CELL = planned ? FINE : COARSE;
  let gx0 = Infinity, gx1 = -Infinity, gz0 = Infinity, gz1 = -Infinity;
  for (const r of rooms) {
    if (r.x0 < gx0) gx0 = r.x0;
    if (r.x1 > gx1) gx1 = r.x1;
    if (r.z0 < gz0) gz0 = r.z0;
    if (r.z1 > gz1) gz1 = r.z1;
  }
  gx0 -= 0.05; gx1 += 0.05; gz0 -= 0.05; gz1 += 0.05;

  const nx = Math.max(2, Math.ceil((gx1 - gx0) / CELL));
  const nz = Math.max(2, Math.ceil((gz1 - gz0) / CELL));
  const walk = new Uint8Array(nx * nz); // 1 = walkable floor, 0 = wall/outside/blocked

  /* 1. Mark room interiors + inter-room partition doorways as walkable */
  for (let j = 0; j < nz; j++) {
    const z = gz0 + (j + 0.5) * CELL;
    for (let i = 0; i < nx; i++) {
      const x = gx0 + (i + 0.5) * CELL;
      let ok = false;
      for (const r of rooms) {
        if (inRoom(r, x, z, Math.min(0.02, clearance * 0.4))) {
          ok = true;
          break;
        }
        /* A door of the plan, where the plan has it */
        if (r.gaps && r.gaps.some((d) => Math.abs((x - d.x) * d.nz - (z - d.z) * d.nx) <= d.w / 2 &&
            Math.abs((x - d.x) * d.nx + (z - d.z) * d.nz) <= 0.05)) { ok = true; break; }
        /* Partition doorway bridge between adjacent home cells (inside.js:132: [-.085, .085]) */
        if (r.side) {
          const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
          if (r.side[0] && Math.abs(x - cx) <= 0.085 && Math.abs(z - r.z1) <= 0.05) { ok = true; break; }
          if (r.side[2] && Math.abs(x - cx) <= 0.085 && Math.abs(z - r.z0) <= 0.05) { ok = true; break; }
          if (r.side[1] && Math.abs(z - cz) <= 0.085 && Math.abs(x - r.x1) <= 0.05) { ok = true; break; }
          if (r.side[3] && Math.abs(z - cz) <= 0.085 && Math.abs(x - r.x0) <= 0.05) { ok = true; break; }
        }
      }
      if (ok) walk[j * nx + i] = 1;
    }
  }

  /* 2. Subtract furniture obstacles (inflated by clearance = WAY / 2) */
  const obstacles = floorData.obstacles || [];
  const pad = Math.max(0, planned ? clearance - CELL : clearance);
  for (const ob of obstacles) {
    const b = ob.box;
    if (!b) continue;
    const i0 = Math.max(0, Math.floor((b.x0 - pad - gx0) / CELL));
    const i1 = Math.min(nx - 1, Math.floor((b.x1 + pad - gx0) / CELL));
    const j0 = Math.max(0, Math.floor((b.z0 - pad - gz0) / CELL));
    const j1 = Math.min(nz - 1, Math.floor((b.z1 + pad - gz0) / CELL));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        /* round a corner he is as far from it as from a wall, not farther: by the true distance in a plan */
        if (planned && Math.hypot(Math.max(b.x0 - gx0 - (i + 0.5) * CELL, 0, gx0 + (i + 0.5) * CELL - b.x1),
          Math.max(b.z0 - gz0 - (j + 0.5) * CELL, 0, gz0 + (j + 0.5) * CELL - b.z1)) >= pad) continue;
        walk[j * nx + i] = 0;
      }
    }
  }

  /* 3. Determine flood-fill seeds (front doors on floor 0, or stair wells on upper floors) */
  const seeds = [];
  if (Array.isArray(startPoints) && startPoints.length) {
    seeds.push(...startPoints);
  } else {
    for (const r of rooms) {
      for (const d of r.doors || []) {
        seeds.push(doorEntryPoint(r, d, 0.08));
      }
      if (r.starts) seeds.push(...r.starts);
    }
    if (!seeds.length && floorData.wells && floorData.wells.length) {
      for (const w of floorData.wells) {
        /* Try points around the stair well landing */
        const cx = (w.box.x0 + w.box.x1) / 2;
        const cz = (w.box.z0 + w.box.z1) / 2;
        seeds.push([cx, cz], [w.box.x0 - 0.06, cz], [w.box.x1 + 0.06, cz], [cx, w.box.z0 - 0.06], [cx, w.box.z1 + 0.06]);
      }
    }
  }

  const visited = new Uint8Array(nx * nz);
  const queue = [];
  const toCell = (x, z) => [Math.floor((x - gx0) / CELL), Math.floor((z - gz0) / CELL)];

  for (const [sx, sz] of seeds) {
    const [ci, cj] = toCell(sx, sz);
    /* Allow a tiny 1-cell nudge around the seed point in case it sits on a cell edge */
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || ni >= nx || nj < 0 || nj >= nz) continue;
        const idx = nj * nx + ni;
        if (walk[idx] && !visited[idx]) {
          visited[idx] = 1;
          queue.push(idx);
        }
      }
    }
  }

  const startBlocked = seeds.length > 0 && queue.length === 0;

  /* 4. BFS flood-fill (4-connected) */
  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const i = idx % nx;
    const j = (idx / nx) | 0;
    const neigh = [
      [i + 1, j],
      [i - 1, j],
      [i, j + 1],
      [i, j - 1],
    ];
    for (const [ni, nj] of neigh) {
      if (ni < 0 || ni >= nx || nj < 0 || nj >= nz) continue;
      const nIdx = nj * nx + ni;
      if (walk[nIdx] && !visited[nIdx]) {
        visited[nIdx] = 1;
        queue.push(nIdx);
      }
    }
  }

  let walkableCount = 0;
  for (let k = 0; k < walk.length; k++) if (walk[k]) walkableCount++;

  return {
    startBlocked,
    gridStats: { walkable: walkableCount, reached: queue.length },
    reachable(x, z, radius = 0.06) {
      const rCells = Math.max(1, Math.ceil(radius / CELL));
      const [ci, cj] = toCell(x, z);
      for (let dj = -rCells; dj <= rCells; dj++) {
        for (let di = -rCells; di <= rCells; di++) {
          const ni = ci + di, nj = cj + dj;
          if (ni < 0 || ni >= nx || nj < 0 || nj >= nz) continue;
          if (visited[nj * nx + ni]) return true;
        }
      }
      return false;
    },
    roomReachable(room) {
      const b = roomInnerBounds(room);
      const i0 = Math.max(0, Math.floor((b.x0 - gx0) / CELL));
      const i1 = Math.min(nx - 1, Math.floor((b.x1 - gx0) / CELL));
      const j0 = Math.max(0, Math.floor((b.z0 - gz0) / CELL));
      const j1 = Math.min(nz - 1, Math.floor((b.z1 - gz0) / CELL));
      let total = 0, hit = 0;
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const idx = j * nx + i;
          if (walk[idx]) total++;
          if (visited[idx]) hit++;
        }
      }
      return { total, hit, ok: hit > 0 };
    },
    boxClear(box) {
      /* Verify every corner & center of a landing box lies inside a room and misses obstacles */
      const pts = [
        [(box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2],
        [box.x0, box.z0],
        [box.x1, box.z0],
        [box.x0, box.z1],
        [box.x1, box.z1],
      ];
      for (const [px, pz] of pts) {
        if (!rooms.some((r) => inRoom(r, px, pz, 0))) return false;
      }
      for (const ob of obstacles) {
        if (ob.box && boxesOverlap2D(box, ob.box, 0)) return false;
      }
      return true;
    },
  };
}
