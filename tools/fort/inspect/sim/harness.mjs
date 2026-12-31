/* Deterministic headless Node simulation harness for Fort Inspectors Beyond Buildings.
   Constructs a real Realm + Haul + Trades + Comforts + Kit + Fields instance
   on origin/main without touching any game module or requiring a browser. */
import { Realm } from "../../../../pillars/mythos/fort/js/realm.js";
import { Haul } from "../../../../pillars/mythos/fort/js/haul.js";
import { Trades } from "../../../../pillars/mythos/fort/js/trades.js";
import { Comforts } from "../../../../pillars/mythos/fort/js/comforts.js";
import { Kit } from "../../../../pillars/mythos/fort/js/kit.js";
import { Fields } from "../../../../pillars/mythos/fort/js/fields.js";
import { footFor } from "../../../../pillars/mythos/fort/js/pieces.js";

export const TOWN_X = 2500;
export const TOWN_Y = 2500;

export function makeBldg(type, x, y, level = 1, extra = {}) {
  const f = footFor(type, 0);
  return {
    id: `${type}_${x}_${y}_${level}`,
    owner: "joseph",
    type,
    x,
    y,
    rotation: 0,
    level,
    placed_by: "joseph",
    placed_at: "2026-01-01T00:00:00Z",
    ...(f ? { foot: f } : {}),
    ...extra,
  };
}

export function createSimTown(buildings = [], { withSubsystems = true } = {}) {
  const list = [...buildings];
  const world = {
    plot: { x0: 2125, y0: 2125, center: [TOWN_X, TOWN_Y] },
    town: () => list,
    name: (x, y) => {
      const b = list.find((q) => {
        const f = q.foot || [0, 0, 1, 1];
        return x >= q.x - f[0] && x < q.x - f[0] + f[2] && y >= q.y - f[1] && y < q.y - f[1] + f[3];
      });
      return b ? b.type : 0;
    },
    get: () => [],
    stack: () => [],
    loft: () => 0,
    steps: () => 0,
    h: () => 0,
    top: () => 0,
    foot: () => null,
    climb: () => 0,
    wet: () => false,
    steep: () => false,
  };

  const R = new Realm(world, null);
  const H = new Haul(R);
  let T = null, C = null, K = null, F = null;
  if (withSubsystems) {
    T = new Trades(R);
    C = new Comforts(R);
    K = new Kit(R);
    F = new Fields(R, null);
  }
  R.larder = R.larder || {};
  R.census();
  R.pantry();
  return { world, list, R, H, T, C, K, F };
}

export function stepSim(R, seconds, dt = 0.1) {
  const steps = Math.max(1, Math.round(seconds / dt));
  const collectedEvents = [];
  for (let i = 0; i < steps; i++) {
    R.step(dt);
    if (Array.isArray(R.events) && R.events.length) {
      collectedEvents.push(...R.events.splice(0));
    }
  }
  return collectedEvents;
}

export function snapshotRes(R) {
  const out = {};
  for (const [k, v] of Object.entries(R.res || {})) {
    if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
  }
  return out;
}
