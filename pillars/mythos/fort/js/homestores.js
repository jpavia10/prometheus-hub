/* fort119: Per-home household storage — every home stores food, firewood, spare clothes,
   plus inferred water, tools, and blankets. Consumption draws from homes first before town stores;
   replenishment dispatches real cart/hand jobs via haul.loads (obeying fort117 HAND_CAP).
   Zero changes to town BASE/HOLDS/START economy constants; interior visuals parked for Claude. */
import { DAY } from "./hours.js";
import { ADD } from "./adds.js";
import { BEDS } from "./realm.js";

export const HOME_GOODS = Object.freeze(["food", "firewood", "clothes", "water", "tools", "blankets"]);

export const HOME_ICONS = Object.freeze({
  food: "M4 13c0-4 3.5-7 8-7s8 3 8 7H4zm1 2h14v2a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-2z",
  firewood: "M12 3c2 3 5 5.2 5 9a5 5 0 1 1-10 0c0-2 .8-3.8 2-5.2 0 1.6.9 2.7 2 3.2C10.5 7.4 11 5.2 12 3z",
  clothes: "M8 4l4 2 4-2 4 3-2 4-2-1v10H8V10l-2 1-2-4 4-3z",
  water: "M12 3.5C9 8 6.5 11 6.5 14a5.5 5.5 0 1 0 11 0c0-3-2.5-6-5.5-10.5z",
  tools: "M14.7 6.3a4 4 0 0 0-5.4 5.4l-5 5a1.5 1.5 0 1 0 2.1 2.1l5-5a4 4 0 0 0 5.4-5.4l-2.2 2.2-2.1-2.1 2.2-2.2z",
  blankets: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7zm0 4h16M4 15h16",
});

export const HOME_LABELS = Object.freeze({
  food: "Food",
  firewood: "Firewood",
  clothes: "Spare clothes",
  water: "Water",
  tools: "Tools",
  blankets: "Blankets",
});

/* Proposed per-home household caps (level 1); logged in FEEDBACK_gemini.md for Joseph sign-off */
export const HOME_CAPS = Object.freeze({
  house:     Object.freeze({ food: 24, firewood: 18, clothes: 4, water: 8,  tools: 2, blankets: 4 }),
  cottage:   Object.freeze({ food: 18, firewood: 14, clothes: 3, water: 6,  tools: 2, blankets: 3 }),
  townhouse: Object.freeze({ food: 36, firewood: 24, clothes: 6, water: 12, tools: 3, blankets: 6 }),
  manor:     Object.freeze({ food: 60, firewood: 40, clothes: 10, water: 20, tools: 4, blankets: 10 }),
});

/* Town store backing key for each home good (null = fetched locally from well/spring) */
const TOWN_SOURCE = Object.freeze({
  food: "food",
  firewood: "firewood",
  clothes: "clothes",
  tools: "tools",
  blankets: "cloth",
  water: null,
});

export function isHome(b) {
  return !!(b && BEDS[b.type]);
}

// Joseph, 26 Dec. A garden tile yields one food per simulation day.
// A courtyard, a paddock or an empty hole in an L does not grow food.
export function gardenTiles(b) {
  if (!isHome(b) || !["kitchen","flowers"].includes(ADD[b.type]?.ground)) return 0;
  return (b.foot?.[5]?.match(/g/g)||[]).length;
}
export function homeCapFor(b) {
  const base = HOME_CAPS[b && b.type] || HOME_CAPS.house;
  const lv = Math.max(1, (b && b.level) || 1);
  const scale = 1 + 0.35 * (lv - 1);
  const out = {};
  for (const g of HOME_GOODS) out[g] = Math.max(1, Math.round(base[g] * scale));
  return out;
}

const r2 = (v) => Math.round(v * 100) / 100;

export class HomeStores {
  constructor(R, save) {
    this.R = R;
    this.byId = new Map();
    this.migrated = !save;
    this.tickAcc = 0;
    R.homes = this;
    this.restore(save);
  }

  /* Active completed homes in town */
  list() {
    const T = this.R.w && this.R.w.town ? this.R.w.town() : [];
    return T.filter((b) => isHome(b) && !(this.R.works && this.R.works[b.id] && this.R.works[b.id].k === "up"));
  }

  /* Ensure every active home has a record, pruning demolished ones */
  sync(seedRatio = 0) { /* Joseph, 1 Jan 2027: a new house starts empty; clothes, blankets and the rest are carried in from the stockpile/stores by haul jobs, never seeded from thin air (legacy migration in restore() still seeds) */
    const homes = this.list();
    const keep = new Set();
    for (const b of homes) {
      keep.add(b.id);
      if (!this.byId.has(b.id)) {
        const cap = homeCapFor(b);
        const stock = {};
        for (const g of HOME_GOODS) stock[g] = Math.round(cap[g] * seedRatio);
        this.byId.set(b.id, stock);
      } else {
        const cap = homeCapFor(b), st = this.byId.get(b.id);
        for (const g of HOME_GOODS) {
          if (!Number.isFinite(st[g]) || st[g] < 0) st[g] = 0;
          if (st[g] > cap[g]) st[g] = cap[g];
        }
      }
    }
    for (const id of [...this.byId.keys()]) {
      if (!keep.has(id)) {
        this.byId.delete(id);
        if (this.R.haul && this.R.haul.loads) delete this.R.haul.loads["home:" + id];
      }
    }
    return homes;
  }

  get(b) {
    if (!b || !isHome(b)) return null;
    if (!this.byId.has(b.id)) this.sync();
    return this.byId.get(b.id) || null;
  }

  /* Consume up to `amt` of good `g` from homes first (proportional across stocked homes) */
  consume(g, amt) {
    if (!(amt > 0) || !HOME_GOODS.includes(g)) return { taken: 0, remain: Math.max(0, amt || 0) };
    const homes = this.sync();
    let total = 0;
    for (const b of homes) total += this.byId.get(b.id)[g] || 0;
    if (total <= 0.0001) return { taken: 0, remain: amt };
    const taken = Math.min(amt, total);
    const ratio = taken / total;
    for (const b of homes) {
      const st = this.byId.get(b.id);
      const v = st[g] || 0;
      if (v > 0) st[g] = Math.max(0, v - v * ratio);
    }
    return { taken, remain: Math.max(0, amt - taken) };
  }

  /* Locate nearest water source (well or town camp) for bucket replenishment */
  waterSource(b) {
    const T = this.R.w && this.R.w.town ? this.R.w.town() : [];
    let best = null, bd = 1e9;
    for (const q of T) {
      if (q.type !== "well" && q.type !== "fountain") continue;
      const d = Math.hypot(q.x - b.x, q.y - b.y);
      if (d < bd) { bd = d; best = q; }
    }
    if (best) return [best.x + 0.5, best.y + 0.5, best.id];
    const c = (this.R.w && this.R.w.camp) || (this.R.centre && this.R.centre()) || [b.x + 2, b.y + 2];
    return [c[0], c[1], ""];
  }

  /* Harvest delivered goods from completed/in-progress haul.loads["home:<id>"] jobs */
  collect() {
    const H = this.R.haul;
    if (!H || !H.loads) return;
    for (const key of Object.keys(H.loads)) {
      if (!key.startsWith("home:")) continue;
      const job = H.loads[key], bId = job.homeId || key.slice(5);
      const st = this.byId.get(bId);
      if (!st) { delete H.loads[key]; continue; }
      const b = this.list().find((q) => q.id === bId);
      const cap = b ? homeCapFor(b) : HOME_CAPS.house;
      job.banked = job.banked || {};
      let done = true;
      for (const g in job.need) {
        const got = job.got[g] || 0;
        const banked = job.banked[g] || 0;
        const delta = got - banked;
        if (delta > 0.01) {
          st[g] = Math.min(cap[g], (st[g] || 0) + delta);
          job.banked[g] = got;
        }
        if (got < job.need[g] - 0.05) done = false;
      }
      if (done) delete H.loads[key];
    }
  }

  /* Queue cart/hand replenishment jobs for homes running below 40% cap */
  replenish() {
    const R = this.R, H = R.haul;
    if (!H || !H.loads) return 0;
    const homes = this.sync();
    let queued = 0;
    for (const b of homes) {
      const key = "home:" + b.id;
      if (H.loads[key]) continue;
      const st = this.byId.get(b.id), cap = homeCapFor(b);
      const need = {};
      for (const g of HOME_GOODS) {
        const have = st[g] || 0;
        if (have >= cap[g] * 0.4) continue;
        const missing = Math.ceil(cap[g] - have);
        if (missing <= 0) continue;
        const srcKey = TOWN_SOURCE[g];
        if (srcKey === null) {
          // Water is drawn from town well/spring
          need[g] = missing;
        } else if (R.free) {
          need[g] = missing;
        } else {
          const avail = Math.floor(R.res[srcKey] || 0);
          const take = Math.min(missing, avail);
          if (take >= 1) {
            R.res[srcKey] -= take;
            need[g] = take;
          }
        }
      }
      if (!Object.keys(need).length) continue;
      const door = R.door ? R.door(b) : [b.x + 0.5, b.y + 0.5];
      const onlyWater = Object.keys(need).length === 1 && need.water > 0;
      H.loads[key] = {
        load: true,
        homeId: b.id,
        x: door[0],
        y: door[1],
        yard: [door[0], door[1], 1, 1],
        ...(onlyWater ? { src: this.waterSource(b) } : {}),
        need,
        got: {},
      };
      queued++;
    }
    return queued;
  }

  /* Gentle household upkeep for inferred goods (water, tools, blankets) */
  pass(mins, elapsed=mins*60) {
    if (!(mins > 0)) return;
    const homes = this.sync();
    if (!homes.length) return;
    const cold = this.R.chill > 0.15 ? 2 : 1;
    for (const b of homes) {
      const st = this.byId.get(b.id);
      const tiles=gardenTiles(b);
      if(!tiles)delete st.crop;
      else if(!this.R.free&&!this.R.works?.[b.id]){
        const span=(st.crop||0)+elapsed, days=Math.floor(span/DAY);
        st.crop=span%DAY;
        if(days){
          const job=this.R.haul?.loads?.["home:"+b.id];
          const incoming=Math.max(0,(job?.need?.food||0)-(job?.banked?.food||0));
          const space=Math.max(0,Math.floor(homeCapFor(b).food-st.food-incoming));
          st.food+=Math.min(space,tiles*days);
        }
      }
      st.water = Math.max(0, (st.water || 0) - 0.15 * mins);
      st.tools = Math.max(0, (st.tools || 0) - 0.01 * mins);
      st.blankets = Math.max(0, (st.blankets || 0) - 0.012 * cold * mins);
    }
  }

  second() {
    this.collect();
    this.pass(1 / 60);
    this.tickAcc = (this.tickAcc || 0) + 1;
    if (this.tickAcc >= 5) {
      this.tickAcc = 0;
      this.replenish();
    }
  }

  away(mins) {
    this.collect();
    this.pass(mins * 0.5, mins*60);
  }

  /* Aggregate totals across all homes for ledger summary */
  totals() {
    const homes = this.sync();
    const have = {}, cap = {};
    for (const g of HOME_GOODS) { have[g] = 0; cap[g] = 0; }
    for (const b of homes) {
      const st = this.byId.get(b.id), c = homeCapFor(b);
      for (const g of HOME_GOODS) {
        have[g] += st[g] || 0;
        cap[g] += c[g];
      }
    }
    return { count: homes.length, have, cap };
  }

  /* Per-home card rows for main.js choose() */
  cardRows(b) {
    if (!b || !isHome(b)) return [];
    const st = this.get(b), cap = homeCapFor(b);
    if (!st) return [];
    const pending = this.R.haul && this.R.haul.loads && this.R.haul.loads["home:" + b.id];
    const rows = HOME_GOODS.map((g) => ({
      g,
      label: HOME_LABELS[g],
      have: Math.floor(st[g] || 0),
      cap: cap[g],
      incoming: pending && pending.need[g] ? Math.max(0, Math.round(pending.need[g] - (pending.got[g] || 0))) : 0,
    }));
    return rows;
  }

  save() {
    const out = {};
    for (const [id, st] of this.byId.entries()) {
      const rec = {};
      for (const g of HOME_GOODS) if (st[g] > 0.01) rec[g] = r2(st[g]);
      if(st.crop>0)rec.crop=st.crop;
      out[id] = rec;
    }
    return { v: 1, byId: out };
  }

  restore(s) {
    this.byId.clear();
    if (!s || typeof s !== "object" || !s.byId || typeof s.byId !== "object") {
      // Safe migration from older saves without `homes`: seed existing homes at 50% household buffer
      this.migrated = true;
      this.sync(0.5);
      return;
    }
    this.migrated = false;
    for (const [id, raw] of Object.entries(s.byId)) {
      if (!raw || typeof raw !== "object") continue;
      const st = {};
      for (const g of HOME_GOODS) st[g] = Number.isFinite(+raw[g]) && +raw[g] >= 0 ? +raw[g] : 0;
      if(Number.isFinite(raw.crop)&&raw.crop>0&&raw.crop<DAY)st.crop=raw.crop;
      this.byId.set(id, st);
    }
    this.sync();
  }
}
