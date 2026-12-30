/* Reusable Connected Extraction Site Engine (NEON Priority 2).
   Groups adjacent extraction tiles (quarry, mine, saltworks, charcoal, lumber) into coherent
   multi-tile industrial sites so Astra's renderer composes whole structures (terraced benches,
   shared gantries/cranes/rails, phase-varied work animations, single staging apron) instead of
   duplicating machinery on every individual tile.
   Authoritative accounting stays single-entry: staging.waiting reads directly from R.yards. */

import { layTram } from "./stonework.js";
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
  const visitedYards = new Set(), members = new Set(comp.map(b=>b.id));
  for (const b of comp) {
    const yardKeys = [b.id, `${type}|${b.x >> 2}|${b.y >> 2}`];
    for (const yk of yardKeys) {
      if (visitedYards.has(yk)) continue;
      const y = R.yards.get(yk);
      if (!y || !y.goods) continue;
      // One collection cell can straddle two disconnected cuts.
      if (type==="quarry" && y.b?.id!=null && !members.has(y.b.id)) continue;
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

// One graph per footprint. Reuse the extraction engine's edge masks, depth
// tiers and equipment allotment. No site or animation fields enter a save.
export const PIT_DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
export const pitXY=(x,y)=>x+","+y;
export function pitLayout(tiles,camp) {
  const grid=new Map();
  const input=tiles.map(t=>({...t,type:"quarry",id:t.id??pitXY(t.x,t.y)}));
  const sites=connectedSites({w:{town:()=>input,camp}}, "quarry");
  for(const site of sites){
    const at=new Map(), list=[];
    const anchors=new Set(site.equipment.anchors.map(a=>a.tileId));
    // An unmechanised floor still needs one set of rollers.
    const landing=site.staging.tileId;
    if(!anchors.size)anchors.add(landing);
    const faces=[...site.tiles].sort((a,b)=>a.y-b.y||a.x-b.x);
    for(const t of faces){
      const head=anchors.has(t.id);
      const machine=head?(site.grade>=4?3:site.grade>=3?2:1):0;
      const cell={...t,site,head,machine,landing:t.id===landing,rails:0,
        variant:Math.floor(t.phaseOffset*997)%4,
        offset:faces.length===1?0:(t.phaseOffset*.28+list.length*.381966)%1};
      at.set(t.id,cell);list.push(cell);grid.set(pitXY(t.x,t.y),cell);
    }
    const dock=at.get(landing), equipment=list.filter(t=>t.head);
    // An apron needs open land in front of it, even on the inside of an L.
    // Keep the single tile's orientation under the player's control.
    const [cx,cy]=camp||[dock.x+.5,dock.y+2];
    const facing=i=>{
      const [dx,dy]=PIT_DIRS[i];
      return (cx-dock.x-.5)*dx+(cy-dock.y-.5)*dy;
    };
    dock.exit=faces.length===1?2:[2,1,3,0].filter(i=>!(dock.mask&(1<<i)))
      .sort((a,b)=>facing(b)-facing(a))[0];
    dock.dockYaw=(2-dock.exit)*Math.PI/2;
    // Route only over face-adjacent tiles. Stop the rails at the edge
    // of a concave site and never bridge the unowned gap of a U.
    const queue=[dock];dock.distance=0;
    for(let i=0;i<queue.length;i++){
      const t=queue[i];
      for(let j=0;j<4;j++){
        if(!(t.mask&(1<<j)))continue;
        const [dx,dy]=PIT_DIRS[j],n=grid.get(pitXY(t.x+dx,t.y+dy));
        if(!n||n.distance!==undefined)continue;
        n.distance=t.distance+1;n.next=t;
        t.rails|=1<<j;n.rails|=1<<((j+2)%4);
        queue.push(n);
      }
    }
    // Start the shuttle at a remote bench and end on the shared apron.
    const route=[];
    for(let t=queue.at(-1);t;t=t.next)route.push(t);
    // Place the crane off the running line. In a one-tile-wide cut
    // the short buffer at the remote end stops before the machinery.
    const trim=Math.max(0,equipment.length-1-(list.length-route.length));
    const tram=route.slice(trim), onLine=new Set(tram);
    const spare=list.filter(t=>!onLine.has(t)&&!t.head);
    for(let j=0;j<equipment.length && site.grade>=2;j++){
      const old=equipment[j];
      if(!onLine.has(old))continue;
      const dist=t=>Math.abs(t.x-old.x)+Math.abs(t.y-old.y);
      let pick=0;
      for(let k=1;k<spare.length;k++)if(dist(spare[k])<dist(spare[pick]))pick=k;
      const next=spare.length?spare.splice(pick,1)[0]:tram[0];
      if(next===old)continue;
      next.head=true;next.machine=old.machine;old.head=false;old.machine=0;
      equipment[j]=next;
    }
    const trackLength=site.grade>=2?layTram(tram):0;
    Object.assign(site,{cells:list,dock,heads:equipment,route,tram,trackLength,yards:[],transport:0});
    for(const t of list){
      // Cut into an outer stratum when possible. Interior bays take their
      // bearings from a free side of the track. Leave the apron clear.
      const sides=[0,1,2,3].map(i=>(i+t.variant)%4);
      const edge=sides.find(i=>!(t.mask&(1<<i)))??sides.find(i=>!(t.track?.mask&(1<<i)))??sides[0];
      t.cutYaw=-edge*Math.PI/2;
      t.signature=[t.mask,t.variant,t.rails,t.track?.kind,t.track?.yaw,t.depthTier,t.machine,t.exit,site.grade].join("/");
    }
  }
  return {grid,sites};
}

export function linkPits(R,faces) {
  const blocks=Array.from(faces.values(),q=>q.b);
  const key=[R.w.camp,...blocks.map(b=>[b.id,b.x,b.y,b.level||1,b.rotation||0].join("/"))].join("|");
  if(R.pitPlan?.key!==key)R.pitPlan={...pitLayout(blocks,R.w.camp),key};
  for(const [id,q] of faces){
    q.cell=R.pitPlan.grid.get(pitXY(q.b.x,q.b.y));
    q.cell.face=q;
  }
  // Preserve the original shared yard keys. When two separate pits use
  // the same carrier yard, only its current owner displays the pile.
  for(const site of R.pitPlan.sites)site.yards=[];
  for(const [key,y] of R.yards){
    if(typeof key!=="string" || !key.startsWith("quarry|"))continue;
    const host=faces.get(y.b.id)?.cell;
    if(!host)continue;
    const {site}=host,{dock}=site;
    site.yards.push(y);
    // The haul queue still owns every key and quantity. Porters assigned
    // to different collection cells now approach the same loading deck.
    const yaw=site.cells.length===1?(dock.face.b.rotation||0)*Math.PI/2:dock.dockYaw;
    y.x=dock.x+.5+.34*Math.sin(yaw);
    y.y=dock.y+.5+.34*Math.cos(yaw);
  }
}
