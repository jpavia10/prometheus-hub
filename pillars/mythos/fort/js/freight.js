/* A block keeps its gauge from the store to the building. The accounting
   changes hands at the end of a stop. This projection only moves the picture
   while a porter is working. Never credit partial deliveries to the job. */
import { USE, aboard } from "./goods.js";
import { gauge } from "./stockyard.js";

const whole = n => Math.max(0, Math.floor((n || 0) + 1e-7));
const clamp = n => Math.min(1, Math.max(0, n));
const bed = {
  // columns, rows, row spacing
  logs: [8, 2, .211], beams: [10, 2, .244], planks: [6, 2, .24],
  stone: [5, 10, .042], iron: [8, 10, .043],
  brick: [5, 8, .051], ashlar: [3, 6, .072], firewood: [8, 3, .137]
};
export function freight(load) {
  const bundles = {}, out = [];
  let base = load.logs || load.beams || load.planks ? .153 : .106;
  for (const g of USE) {
    if (!load[g]) continue;
    if (!bed[g]) { bundles[g] = load[g]; continue; }
    const [cols, rows, gap] = bed[g], {kit, scale, pitch, rise} = gauge(g);
    const n = whole(load[g]);
    for (let i = 0; i < n; ++i) {
      // Centre a short last course. The two banks of sawn timber bear
      // on the same pair of sleepers, with their tips past the tailboard.
      const layer = Math.floor(i / (cols * rows)), lane = i % (cols * rows);
      const col = Math.floor(lane / rows), row = lane % rows;
      const width = Math.min(cols, Math.ceil((n - layer * cols * rows) / rows));
      const first = Math.floor((cols - width) / 2);
      out.push([g, (first + col - (cols - 1) / 2) * pitch, (row - (rows - 1) / 2) * gap,
        base + layer * rise, kit, scale, i]);
    }
    base += Math.ceil(n / (cols * rows)) * rise;
  }
  // A sack and a coffer remain containers, as on a trading caravan.
  for (const [g, x, z, h] of aboard(bundles)) out.push([g,x,z,base+h-.106,"p_"+g,1]);
  return out;
}

// Two skids on either side of a clear passage. Constrain the *edges* of
// long goods, not just their centres, to the assigned staging tile.
export const pads = {
  // centre across, centre out, cols, rows, row pitch
  stone: [-.277,-.246,10,10,.042], logs: [.277,-.246,16,2,.213],
  beams: [-.277,.228,20,2,.244], planks: [.277,.228,13,2,.24],
  iron: [-.05,0,4,20,.044], brick:[.04,-.218,3,8,.051],
  ashlar:[.04,.218,2,6,.072]
};
export function slot(g,i) {
  const [x,z,cols,rows,d] = pads[g], {pitch,rise} = gauge(g);
  // Fill a stable, low stack before opening the next pair of skids.
  const wide = Math.min(5,cols), lift = Math.min(6, Math.ceil(560 / (cols*rows)));
  const tier = Math.floor(i / (cols*rows*lift));
  const r = i % (cols*rows*lift), start = Math.floor(r / (wide*rows*lift))*wide;
  const span = Math.min(wide,cols-start), j = r-start*rows*lift;
  const h = tier*lift+Math.floor(j/(span*rows)), c = start + j%span;
  return [x+(c-(cols-1)/2)*pitch,z+(Math.floor(j/span)%rows-(rows-1)/2)*d,(cols>5?.021:0)+h*rise];
}

/* at a building site timber has ends one can see (yardkit.js) */
const AT_SITE = { logs: "site_log", beams: "site_beam", planks: "site_plank" };
export function stage(goods, emit) {
  for (const g in goods) {
    if (!pads[g]) continue;
    const q = gauge(g), kit = AT_SITE[g] || q.kit, scale = AT_SITE[g] ? 1 : q.scale;
    for (let i=0; i<Math.min(g==="ashlar"?144:g==="brick"?432:560,whole(goods[g])); ++i)
      emit(AT_SITE[g] ? kit + (i * 7 + (i >> 3) * 5) % 3 : kit, ...slot(g,i),scale,i);
  }
}

export function transfer(h) {
  const load = h.load;
  if (!load || !h.cart) return null;
  const loading = h.st === "load" || h.st === "lift";
  const moving = loading || h.st === "drop" || h.st === "put";
  if (!moving && h.st !== "carry" && h.st !== "back") return null;
  const list = freight(load);
  if (!moving) return {list};
  const stop = h.st === "drop" && h.drops?.length ? h.drops[0].load : load;
  const t = clamp(1-h.t/(loading?2.4:2)), pieces = [], fixed = [];
  const keep = {};
  for (const g in load) keep[g] = Math.max(0, load[g]-(stop[g]||0));
  const stay = new Map();
  for (const p of freight(keep)) stay.set(p[0],(stay.get(p[0])||0)+1);
  for (const p of list) {
    const n = stay.get(p[0]);
    if (n) { fixed.push(p); stay.set(p[0],n-1); }
    else pieces.push(p);
  }
  // A short overlap between lifts makes a full cart readable even at
  // ordinary frame rates. Top pieces leave first, bottom pieces arrive first.
  if (!loading) pieces.reverse();
  const shifted = {}, index = {}, span = Math.min(1, .115 + 1/Math.max(1,pieces.length));
  for (let i=0; i<pieces.length; ++i) {
    const p=pieces[i], g=p[0], start=(1-span)*i/Math.max(1,pieces.length-1);
    const u=clamp((t-start)/span), f=loading ? 1-u : u;
    const ix = index[g]||0;
    if (f < 1) fixed.push([...p.slice(0,6),ix,f]);
    index[g]=ix+1;
    if (pads[g] && (loading ? u>0 : u===1)) shifted[g]=(shifted[g]||0)+1;
  }
  return {list:fixed,shifted,loading};
}

// Resolve concurrent drops once for the whole frame, including off-camera
// carts. Both ends must agree even when only one end is on screen.
export function handoffs(H) {
  const at = new Map(), carts = new Map(), stores = {};
  for (const h of H.hands) {
    if (!h.cart || !h.load || !["load","drop","put","lift"].includes(h.st)) continue;
    const q = transfer(h); carts.set(h,q.list);
    const w = H.R?.works?.[h.w];
    if (h.st==="load" && !w?.src || h.st==="put") {
      for (const g in q.shifted) stores[g]=(stores[g]||0)+(q.loading?-1:1)*q.shifted[g];
    } else if (h.st==="drop" && w) {
      if (!at.has(h.w)) at.set(h.w,{});
      const o=at.get(h.w);
      for (const g in q.shifted) o[g]=(o[g]||0)+q.shifted[g];
    }
  }
  return {at,carts,stores};
}
