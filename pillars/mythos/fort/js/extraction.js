/* Reusable Connected Extraction Site Engine (NEON Priority 2).
   Groups adjacent extraction tiles (quarry, mine, saltworks, charcoal, lumber) into coherent
   multi-tile industrial sites so Astra's renderer composes whole structures (terraced benches,
   shared gantries/cranes/rails, phase-varied work animations, single staging apron) instead of
   duplicating machinery on every individual tile.
   Authoritative accounting stays single-entry: staging.waiting reads directly from R.yards. */

import { MAKES, MORE, grown, bulk } from "./realm.js";

export const EXTRACTION_CONTRACT_VERSION = "1.0.0";

export const EXTRACTION_TYPES = Object.freeze({
  quarry: Object.freeze({
    type: "quarry",
    label: "Stone Quarry",
    adjacency: "orthogonal",
    radius: 1,
    outputs: Object.freeze(["stone", "clay", "sand"]),
    primaryGood: "stone",
    cycleSecs: 24,
    equipment(area, grade) {
      const benches = Math.max(1, area);
      const rails = grade >= 2 ? Math.max(1, Math.ceil(area * 0.6)) : 0;
      const carts = grade >= 2 ? Math.max(1, Math.ceil(area / 5)) : 0;
      const gantries = grade >= 3 ? Math.max(1, Math.ceil(area / 9)) : 0;
      const cranes = grade >= 4 ? Math.max(1, Math.ceil(area / 12)) : 0;
      const hoists = grade >= 5 ? Math.max(1, Math.ceil(area / 12)) : 0;
      return {
        tier: ["", "hand_tools", "rails", "gantry", "crane", "mechanized"][Math.max(1, Math.min(5, grade))],
        benches,
        wedgeLines: Math.max(1, Math.ceil(area / 2)),
        rails,
        carts,
        gantries,
        cranes,
        hoists
      };
    }
  }),
  mine: Object.freeze({
    type: "mine",
    label: "Iron Mine",
    adjacency: "radius",
    radius: 4,
    outputs: Object.freeze(["ore", "iron", "stone"]),
    primaryGood: "iron",
    cycleSecs: 30,
    equipment(area, grade) {
      return {
        tier: ["", "tripod_windlass", "headframe_rail", "ore_cart_works", "deep_hoist", "mechanized_shaft"][Math.max(1, Math.min(5, grade))],
        headframes: Math.max(1, Math.ceil(area / 2)),
        rails: grade >= 2 ? Math.max(1, area * 2) : 0,
        oreTubs: Math.max(1, Math.ceil(area * 1.5)),
        hoists: grade >= 3 ? Math.max(1, Math.ceil(area / 2)) : 0
      };
    }
  }),
  saltworks: Object.freeze({
    type: "saltworks",
    label: "Saltworks",
    adjacency: "orthogonal",
    radius: 1,
    outputs: Object.freeze(["salt"]),
    primaryGood: "salt",
    cycleSecs: 28,
    equipment(area, grade) {
      return {
        tier: ["", "brine_pans", "boiling_shed", "flue_pans", "multi_hearth", "industrial_pans"][Math.max(1, Math.min(5, grade))],
        pans: Math.max(1, area),
        boilers: Math.max(1, Math.ceil(area / 3)),
        rakes: Math.max(1, Math.ceil(area / 2)),
        pumps: grade >= 3 ? Math.max(1, Math.ceil(area / 6)) : 0
      };
    }
  }),
  charcoal: Object.freeze({
    type: "charcoal",
    label: "Charcoal Yard",
    adjacency: "radius",
    radius: 3,
    outputs: Object.freeze(["coal"]),
    primaryGood: "coal",
    cycleSecs: 36,
    equipment(area, grade) {
      return {
        tier: ["", "earth_clamps", "brick_kilns", "twin_kilns", "banked_kilns", "retort_works"][Math.max(1, Math.min(5, grade))],
        clamps: Math.max(1, area),
        chimneys: grade >= 2 ? Math.max(1, Math.ceil(area / 2)) : 0,
        rakes: Math.max(1, area)
      };
    }
  }),
  lumber: Object.freeze({
    type: "lumber",
    label: "Logging Camp",
    adjacency: "radius",
    radius: 5,
    outputs: Object.freeze(["logs", "firewood"]),
    primaryGood: "wood",
    cycleSecs: 22,
    equipment(area, grade) {
      return {
        tier: ["", "felling_camp", "saw_trestles", "pit_saw_yard", "skidway_camp", "timber_works"][Math.max(1, Math.min(5, grade))],
        benches: Math.max(1, area),
        skids: Math.max(1, Math.ceil(area * 1.5)),
        hoists: grade >= 3 ? Math.max(1, Math.ceil(area / 3)) : 0
      };
    }
  })
});

const K = (x, y) => `${x},${y}`;

function hashPhase(x, y, salt = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function effectiveTile(R, b) {
  const wk = R && R.works && R.works[b.id];
  if (!wk) return b;
  if (wk.k === "up" || wk.k === "down" || wk.k === "move") return null;
  if (wk.k === "grow") return wk.was || b;
  if (wk.hands && !wk.eta) return null;
  return b;
}

function groupBlocks(blocks, spec) {
  if (!blocks.length) return [];
  const remaining = new Map(blocks.map((b) => [b.id, b]));
  const byCoord = new Map(blocks.map((b) => [K(b.x, b.y), b]));
  const groups = [];

  while (remaining.size) {
    const first = remaining.values().next().value;
    remaining.delete(first.id);
    const queue = [first];
    const comp = [];

    while (queue.length) {
      const cur = queue.pop();
      comp.push(cur);
      if (spec.adjacency === "orthogonal") {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nb = byCoord.get(K(cur.x + dx, cur.y + dy));
          if (nb && remaining.has(nb.id)) {
            remaining.delete(nb.id);
            queue.push(nb);
          }
        }
      } else {
        const r = spec.radius || 3;
        for (const [id, nb] of [...remaining.entries()]) {
          if (Math.hypot(nb.x - cur.x, nb.y - cur.y) <= r) {
            remaining.delete(id);
            queue.push(nb);
          }
        }
      }
    }
    comp.sort((a, b) => a.y - b.y || a.x - b.x || (a.id < b.id ? -1 : 1));
    groups.push(comp);
  }
  groups.sort((a, b) => a[0].y - b[0].y || a[0].x - b[0].x);
  return groups;
}

/* Computes Manhattan distance from the outside boundary for stepped bench/terrace depth. */
function computeDepthTiers(tiles, coordSet) {
  const dist = new Map();
  const q = [];
  for (const t of tiles) {
    const k = K(t.x, t.y);
    const isEdge = [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => !coordSet.has(K(t.x + dx, t.y + dy)));
    if (isEdge) {
      dist.set(k, 0);
      q.push(t);
    }
  }
  for (let i = 0; i < q.length; i++) {
    const cur = q[i];
    const d = dist.get(K(cur.x, cur.y));
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nk = K(cur.x + dx, cur.y + dy);
      if (coordSet.has(nk) && !dist.has(nk)) {
        dist.set(nk, d + 1);
        q.push({ x: cur.x + dx, y: cur.y + dy });
      }
    }
  }
  return dist;
}

/* Picks deterministic, non-overlapping anchor tiles for shared machinery (gantries, cranes, hoists). */
function pickMachineryAnchors(tileInfos, count, kind) {
  if (count <= 0 || !tileInfos.length) return [];
  // Prefer deeper interior tiles, then tiles closest to centroid
  const cx = tileInfos.reduce((a, t) => a + t.x, 0) / tileInfos.length;
  const cy = tileInfos.reduce((a, t) => a + t.y, 0) / tileInfos.length;
  const sorted = [...tileInfos].sort((a, b) =>
    b.depthTier - a.depthTier ||
    Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy) ||
    a.y - b.y || a.x - b.x
  );
  const chosen = [];
  for (const t of sorted) {
    if (chosen.length >= count) break;
    if (chosen.every((c) => Math.hypot(c.x - t.x, c.y - t.y) >= 2.2)) {
      chosen.push({ x: t.x, y: t.y, kind, tileId: t.id });
    }
  }
  // If compact cluster couldn't satisfy spacing, take top remaining distinct tiles
  for (const t of sorted) {
    if (chosen.length >= count) break;
    if (!chosen.some((c) => c.tileId === t.id)) {
      chosen.push({ x: t.x, y: t.y, kind, tileId: t.id });
    }
  }
  return chosen;
}

/* Collects actual waiting output from R.yards for all tiles in this connected site (single-entry). */
function siteWaitingOutput(R, comp, type) {
  const waiting = {};
  let totalWaiting = 0;
  if (!R || !R.yards) return { waiting, totalWaiting };
  const visitedYards = new Set();
  for (const b of comp) {
    const yardKeys = [b.id, `${type}|${b.x >> 2}|${b.y >> 2}`];
    for (const yk of yardKeys) {
      if (visitedYards.has(yk)) continue;
      const y = R.yards.get(yk);
      if (!y || !y.goods) continue;
      visitedYards.add(yk);
      for (const [g, qty] of Object.entries(y.goods)) {
        if (!(qty > 0)) continue;
        waiting[g] = Math.round(((waiting[g] || 0) + qty) * 100) / 100;
        totalWaiting += qty;
      }
    }
  }
  return { waiting, totalWaiting: Math.round(totalWaiting * 100) / 100 };
}

export function connectedSites(R, filterTypes = null) {
  const town = (R && R.w && typeof R.w.town === "function") ? R.w.town() : [];
  const types = filterTypes
    ? (Array.isArray(filterTypes) ? filterTypes : [filterTypes]).filter((t) => EXTRACTION_TYPES[t])
    : Object.keys(EXTRACTION_TYPES);

  const sites = [];
  const efficiency = Math.max(0, (R && R.work !== undefined ? R.work : 1) * (R && R.joy !== undefined ? R.joy : 1) * (R && R.hungry ? 0.5 : 1));
  const simTime = (R && Number.isFinite(R.t)) ? R.t : 0;

  for (const type of types) {
    const spec = EXTRACTION_TYPES[type];
    const active = [];
    for (const b0 of town) {
      if (b0.type !== type) continue;
      const eff = effectiveTile(R, b0);
      if (!eff) continue;
      active.push({ ...b0, level: eff.level || 1 });
    }
    const groups = groupBlocks(active, spec);

    for (const comp of groups) {
      const coordSet = new Set(comp.map((b) => K(b.x, b.y)));
      const depthMap = computeDepthTiers(comp, coordSet);
      const xs = comp.map((b) => b.x), ys = comp.map((b) => b.y);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const cx = Math.round((xs.reduce((a, v) => a + v, 0) / comp.length) * 100) / 100;
      const cy = Math.round((ys.reduce((a, v) => a + v, 0) / comp.length) * 100) / 100;

      const perimeter = [];
      const gradeSpread = {};
      let maxGrade = 1;
      let requiredHands = 0;
      const perMinute = {};
      const m = MAKES[type] || {};
      const activeIds = new Set(comp.map((b) => b.id));

      const tiles = comp.map((b) => {
        const lv = b.level || 1;
        if (lv > maxGrade) maxGrade = lv;
        gradeSpread[lv] = (gradeSpread[lv] || 0) + 1;
        const n = coordSet.has(K(b.x, b.y - 1)) ? 1 : 0;
        const e = coordSet.has(K(b.x + 1, b.y)) ? 2 : 0;
        const s = coordSet.has(K(b.x, b.y + 1)) ? 4 : 0;
        const w = coordSet.has(K(b.x - 1, b.y)) ? 8 : 0;
        const mask = n | e | s | w;
        const deg = (n ? 1 : 0) + (e ? 1 : 0) + (s ? 1 : 0) + (w ? 1 : 0);
        const role = comp.length === 1 ? "single"
          : deg === 4 ? "interior"
          : (deg === 2 && !((n && s) || (e && w))) || deg <= 1 ? "corner"
          : "edge";
        if (!n) perimeter.push({ x: b.x, y: b.y, dir: "N" });
        if (!e) perimeter.push({ x: b.x, y: b.y, dir: "E" });
        if (!s) perimeter.push({ x: b.x, y: b.y, dir: "S" });
        if (!w) perimeter.push({ x: b.x, y: b.y, dir: "W" });

        const paused = !!(R && R.stopped && R.stopped[b.id]);
        if (!paused) {
          const mult = MORE(lv) * grown(bulk(b));
          requiredHands += Math.round((m.hands || 0) * grown(bulk(b)) * 2) / 2;
          for (const outGood of spec.outputs) {
            const baseRate = m[outGood];
            if (baseRate > 0) {
              perMinute[outGood] = Math.round(((perMinute[outGood] || 0) + baseRate * mult * efficiency) * 100) / 100;
            }
          }
        }

        return {
          id: b.id,
          x: b.x,
          y: b.y,
          level: lv,
          mask,
          role,
          depthTier: depthMap.get(K(b.x, b.y)) || 0,
          phaseOffset: Math.round(hashPhase(b.x, b.y, lv) * 1000) / 1000,
          paused
        };
      });

      const equip = spec.equipment(comp.length, maxGrade);
      const anchors = [];
      if (equip.cranes) anchors.push(...pickMachineryAnchors(tiles, equip.cranes, "crane"));
      else if (equip.gantries) anchors.push(...pickMachineryAnchors(tiles, equip.gantries, "gantry"));
      else if (equip.headframes) anchors.push(...pickMachineryAnchors(tiles, equip.headframes, "headframe"));
      else if (equip.boilers) anchors.push(...pickMachineryAnchors(tiles, equip.boilers, "boiler"));
      else if (equip.hoists) anchors.push(...pickMachineryAnchors(tiles, equip.hoists, "hoist"));

      // Workforce assigned from R.people (if available)
      const workers = (R && R.people && Array.isArray(R.people.L))
        ? R.people.L.filter((p) => !p.m && activeIds.has(p.w)).map((p) => ({ id: p.id, name: R.people.name(p), trade: R.people.trade(p) }))
        : [];
      const assigned = workers.length || Math.round(requiredHands * Math.min(1, (R && R.work !== undefined ? R.work : 1)));

      // Single coherent staging apron on perimeter tile closest to town depot
      const depot = (R && R.haul && typeof R.haul.depot === "function")
        ? R.haul.depot(spec.primaryGood, cx, cy)
        : ((R && R.w && R.w.camp) || [cx, cy]);
      const edgeTiles = tiles.filter((t) => t.role !== "interior");
      const apronPool = edgeTiles.length ? edgeTiles : tiles;
      const stagingTile = [...apronPool].sort((a, b) =>
        Math.hypot(a.x + 0.5 - depot[0], a.y + 0.5 - depot[1]) - Math.hypot(b.x + 0.5 - depot[0], b.y + 0.5 - depot[1]) ||
        a.y - b.y || a.x - b.x
      )[0];
      const { waiting, totalWaiting } = siteWaitingOutput(R, comp, type);

      const cycleProgress = efficiency > 0
        ? Math.round((((simTime * efficiency) / spec.cycleSecs) % 1) * 1000) / 1000
        : 0;

      sites.push({
        contractVersion: EXTRACTION_CONTRACT_VERSION,
        siteId: `${type}@${comp[0].x},${comp[0].y}`,
        type,
        label: spec.label,
        grade: maxGrade,
        gradeSpread,
        bounds: { x0, y0, x1, y1, width: x1 - x0 + 1, depth: y1 - y0 + 1, area: comp.length, centroid: [cx, cy] },
        tiles,
        perimeter,
        equipment: { ...equip, anchors },
        workforce: { required: Math.ceil(requiredHands), assigned, workers, efficiency: Math.round(efficiency * 1000) / 1000 },
        staging: { x: stagingTile.x + 0.5, y: stagingTile.y + 0.5, tileId: stagingTile.id, waiting, totalWaiting },
        output: { perMinute, cycleProgress }
      });
    }
  }

  return sites;
}

export function siteFor(R, blockOrId) {
  const id = typeof blockOrId === "string" ? blockOrId : blockOrId && blockOrId.id;
  if (!id) return null;
  const type = typeof blockOrId === "object" && blockOrId && blockOrId.type ? [blockOrId.type] : null;
  return connectedSites(R, type).find((s) => s.tiles.some((t) => t.id === id)) || null;
}
