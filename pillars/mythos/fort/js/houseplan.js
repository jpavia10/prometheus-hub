/* The floor plan of a house (Joseph, 30 Dec 2026: "one tile could have 3 stories, one could have 2, one could have 1, and then any combination of that in any order", and inside "a second floor with bedrooms", not
   one big open room under a tall ceiling). Nothing is drawn here. The walls outside, the roof, the rooms, the stairs, the furniture (furnish.js) and his walk all read this one plan, so a window outside is a window inside.
     housePlan("321/110", { face, inset, jetty }) -> { floors: [{ f, y, rooms, walls, open }], stairs, gate, ... }
   How it is made, in this order:
     1  every floor has the tiles that reach that high. Tiles that hang together are one part of that floor.
     2  every part of an upper floor gets a stair of its own from the floor below. It stands in a corner and turns: up along the room to a landing at the wall, round, and up again along the wall, so that one comes out right over
        where one went up, with floor in front of it on both floors (Joseph, 31 Dec 2026, of the straight ones before: "These stairs are not logical"). One to the third floor stands right over the one to the second
     3  a tile is four bays (half a tile each way, 3.4 m). Rooms are bays that hang together, any shape. Upstairs all rooms open off one landing or passage: nobody goes through a bedroom to get to another.
     4  a door joins each room to the one it is come to from, clear of the stairs. A bay with an outer wall gets a window, where no stair, door or lower roof is in its way.
   Lengths are in tiles, the middle of the plan's box is 0,0, x to the right and z down as the plan is written. Sides: 0 +z, 1 +x, 2 -z, 3 -x. */
import { readPlan, cellsOf, doorIn, D4 } from "./plan.js";
import { DOOR, STOREY, WINDOW, WAY } from "./ruler.js";
export const FLIGHT = { lane: .122, gap: .008, rest: .124, run: [.27, .36], front: .235, step: .0275 }; /* a stair in a home: how wide a flight is, what is between the two, how deep the landing, how far a flight runs, how much floor it has to have before it, how high a step is about */
export const THICK = .042, THIN = .015; /* an outer wall from face to face; half of a wall between two rooms */
const opp = (e) => (e + 2) % 4, K = (i, j) => i + "," + j, frac = (n) => { const s = Math.sin(n) * 43758.5453; return s - Math.floor(s); };
/* a wall runs along T: u is counted from the middle of its tile that way (homes.js draws in the same frame) */
export const ALONG = [[1, 0], [0, -1], [-1, 0], [0, 1]];
/* what the rooms are, in the order they are given out: the ground floor of a house with an upper floor, of one without, and upstairs */
const USES = { below: ["work", "store", "bakery", "bedroom", "bath", "library", "store", "work", "brewery"], low: ["bedroom", "work", "bedroom", "store"], above: ["bedroom", "bedroom", "bedroom", "work", "bedroom", "store"] };

export function housePlan(text, { face = 0, inset = .10, jetty = 0, storey = STOREY.home, base = .05, seed = 1, level = 3 } = {}) {
  const p = readPlan(text), X0 = -p.w / 2, Z0 = -p.d / 2, h = (i, j) => { const v = p.at(i, j); return v > 0 && v < 4 ? v : 0; }, cells = cellsOf(text).filter((c) => c[2] < 4), top = cells.reduce((m, c) => Math.max(m, c[2]), 0);
  const ins = (f) => inset - jetty * f, on = (f, i, j) => h(i, j) > f, gate = cells.length ? doorIn(text, face) : null, faults = [];
  /* how far the face of a wall stands in from the edge of its tile, on that side of it */
  const back = (f, i, j, e) => (on(f, i + D4[e][0], j + D4[e][1]) ? THIN : ins(f) + THICK);
  const partsAt = (f) => { const seen = new Set(), out = []; for (const [i, j] of cells) { if (!on(f, i, j) || seen.has(K(i, j))) continue; const Q = [[i, j]]; seen.add(K(i, j)); for (let k = 0; k < Q.length; k++) for (const [a, b] of D4) { const x = Q[k][0] + a, y = Q[k][1] + b; if (on(f, x, y) && !seen.has(K(x, y))) { seen.add(K(x, y)); Q.push([x, y]); } } out.push(Q); } return out; };
  const parts = Array.from({ length: top }, (_, f) => partsAt(f));

  /* ---------- 2: the stairs ---------- */
  const stairs = [], W = DOOR.home.w, FW = FLIGHT.lane * 2 + FLIGHT.gap;
  /* the floor a stair takes, land: and so much before it */
  const plot = (s, land = 0) => { const u0 = -s.L / 2 - land, X = [s.x + s.dx * u0, s.x + s.dx * s.L / 2], Z = [s.z + s.dz * u0, s.z + s.dz * s.L / 2], a = s.dx ? 0 : s.w / 2, b = s.dz ? 0 : s.w / 2; return [Math.min(...X) - a, Math.min(...Z) - b, Math.max(...X) + a, Math.max(...Z) + b]; };
  const meets = (p, x0, z0, x1, z1) => p[2] > x0 + 1e-9 && p[0] < x1 - 1e-9 && p[3] > z0 + 1e-9 && p[1] < z1 - 1e-9, onFloor = (f, more) => [...stairs, ...(more ? [more] : [])].filter((s) => s.f === f || s.f === f - 1);
  /* can there be a door on side e of a tile, or of one bay of it, with the stairs that stand in it and behind it? */
  const fits = (f, i, j, e, more, bays) => { const [a, b] = D4[e], lo = back(f, i, j, a ? 2 : 3), hi = back(f, i, j, a ? 0 : 1), x = X0 + i + .5 + a * .5, z = Z0 + j + .5 + b * .5, L = onFloor(f, more); for (let c = -.5 + lo + W / 2 + .012; c <= .5 - hi - W / 2 - .012 + 1e-9; c += .02) { if (bays && !bays.some((q) => Math.abs(c - (q ? .25 : -.25)) + W / 2 <= .25 - .027 + 1e-9)) continue; const p = W / 2 + .004, d = .14, r = a ? [x - d, z + c - p, x + d, z + c + p] : [x + c - p, z - d, x + c + p, z + d]; if (!L.some((s) => meets(plot(s), ...r))) return true; } return false; };
  const closed = (f, i, j, e, more) => !fits(f, i, j, e, more);
  const holds = (f, P, more) => { /* do its tiles still hang together, when there is no door where there is no room for one */ const has = new Set(P.map((c) => K(c[0], c[1]))), seen = new Set([K(...P[0])]), Q = [P[0]]; while (Q.length) { const [i, j] = Q.pop(); D4.forEach(([a, b], e) => { const x = i + a, y = j + b; if (!has.has(K(x, y)) || seen.has(K(x, y)) || closed(f, i, j, e, more)) return; seen.add(K(x, y)); Q.push([x, y]); }); } return seen.size === P.length; };
  const partOf = (f, i, j) => parts[f].find((P) => P.some((c) => c[0] === i && c[1] === j));
  for (let f = 0; f + 1 < top; f++) for (const U of parts[f + 1]) {
    /* right over the one that came up here, if that is a part of what is higher still */
    const low = stairs.find((s) => s.f === f - 1 && U.some((c) => c[0] === s.i && c[1] === s.j)); if (low) { stairs.push({ ...low, f, over: true }); continue; }
    const under = partOf(f, ...U[0]); let best = null;
    for (const [i, j] of U) { const high = h(i, j), run = Array.from({ length: high - f }, (_, k) => f + k); /* every floor it will ever pass */
      for (let e = 0; e < 4; e++) for (const g of [(e + 1) % 4, (e + 3) % 4]) { /* e: the wall it goes up along, g: the one it turns at. So it stands in the corner of the two */
        const off = (s) => Math.max(...run.map((k) => back(k, i, j, s))), oe = off(e) + .003, og = off(g) + .003, free = 1 - og - off(opp(g)) - FLIGHT.front - FLIGHT.rest, R = Math.min(FLIGHT.run[1], free); if (R < FLIGHT.run[0]) continue;
        const L = R + FLIGHT.rest, [dx, dz] = D4[g], [ex, ez] = D4[e], x = X0 + i + .5 + ex * (.5 - oe - FW / 2) + dx * (.5 - og - L / 2), z = Z0 + j + .5 + ez * (.5 - oe - FW / 2) + dz * (.5 - og - L / 2), a = Math.atan2(-dz, dx), hand = -Math.sign(ex * Math.sin(a) + ez * Math.cos(a)), s = { f, i, j, e, g, x, z, a, L, w: FW, dx, dz, hand, run: R, rest: FLIGHT.rest, lane: FLIGHT.lane, rise: storey, steps: 2 * Math.round(storey / 2 / FLIGHT.step) };
        if (!holds(f, under, s) || !run.slice(1).every((k) => holds(k, partOf(k, i, j), { ...s, f: k - 1 }))) continue; const isGate = !f && gate && gate.i === i && gate.j === j; if (isGate) { const [a1, b1] = D4[gate.f], gx = X0 + i + .5 + a1 * .5, gz = Z0 + j + .5 + b1 * .5, d = ins(0) + THICK + .17, p = W / 2 + .03; if (meets(plot(s), ...(a1 ? [gx - d, gz - p, gx + d, gz + p] : [gx - p, gz - d, gx + p, gz + d]))) continue; }
        const outer = (q) => run.filter((k) => !on(k, i + D4[q][0], j + D4[q][1])).length / run.length, near = !f && gate ? Math.abs(i - gate.i) + Math.abs(j - gate.j) : 0;
        /* good: high enough to go on up, outer walls behind it, easy steps, near where one comes in and facing it */ const face_ = !f && gate ? (() => { const gx = X0 + gate.i + .5 + D4[gate.f][0] * .5 - x, gz = Z0 + gate.j + .5 + D4[gate.f][1] * .5 - z; return -(gx * dx + gz * dz) / (Math.hypot(gx, gz) || 1); })() : 0;
        const v = high * 3 + outer(e) * 2 + outer(g) * 1.6 + R * 4 - near * .5 - (isGate ? 1 : 0) + face_ * .8 + frac(seed * 3.1 + i * 7.7 + j * 3.3 + e * 1.9 + g) * .05; if (!best || v > best.v) best = { v, s };
      } }
    if (!best) { faults.push(`no stair fits up to floor ${f + 1} at ${U[0].join()}`); continue; }
    stairs.push(best.s);
  }

  /* ---------- the chimney ----------
     The fire is in the living room, in the middle of an outer wall that goes straight up as far as the house does there, with no door, stair or lower roof against it: the stack outside stands where the hearth is inside */
  const stands = (f, i, j, e) => onFloor(f).some((s) => s.i === i && s.j === j && (s.e === e || s.g === e));
  let fire = null; if (gate) { let best = -1; for (const [i, j] of [[gate.i, gate.j], ...D4.map(([a, b]) => [gate.i + a, gate.j + b])]) { const own = i === gate.i && j === gate.j; if (!on(0, i, j)) continue; for (let e = 0; e < 4; e++) { const [a, b] = D4[e]; if (on(0, i + a, j + b) || own && gate.f === e || stands(0, i, j, e)) continue; let clear = 0; for (let f = 0; f < h(i, j); f++) if (!stands(f, i, j, e)) clear++; const s = stairs.find((q) => q.f === 0 && q.i === i && q.j === j), v = (own ? 4 : 0) + clear / h(i, j) * 2 + (e % 2 !== gate.f % 2 ? 1 : 0) + (s && (s.e === opp(e) || s.g === opp(e)) ? .4 : 0) + frac(seed * 2.3 + i * 3.7 + j * 5.9 + e * 1.3) * .3; if (v > best) { best = v; fire = { i, j, e }; } } } }
  if (fire) { const { i, j, e } = fire, [a, b] = D4[e], o1 = back(0, i, j, (e + 1) % 4), o3 = back(0, i, j, (e + 3) % 4), T = D4[(e + 1) % 4], m = (o3 - o1) / 2, d = .5 - ins(0) - THICK; Object.assign(fire, { x: X0 + i + .5 + a * d + T[0] * m, z: Z0 + j + .5 + b * d + T[1] * m, nx: -a, nz: -b, w: .27, high: h(i, j) }); } /* x, z: on the inner face of that wall */

  /* ---------- 3 and 4: floor by floor ---------- */
  const floors = [];
  for (let f = 0; f < top; f++) {
    const y = base + f * storey, F = { f, y, rooms: [], parts: parts[f], open: new Map(), walls: [] }, own = new Map(), link = new Set(), ups = stairs.filter((s) => s.f === f), downs = stairs.filter((s) => s.f === f - 1); /* own: which room a bay belongs to; link: tiles joined without a wall where one room goes over both */
    const bay = (i, j, a, b) => K(i * 2 + a, j * 2 + b), room = (use, bays) => { const r = { id: `${f}:${F.rooms.length}`, use, bays: [...bays], doors: [], stairs: [], windows: [], links: [] }; r.bays.forEach((k) => own.set(k, r)); F.rooms.push(r); return r; };
    const onSide = (e, a, b) => (e === 0 ? b === 1 : e === 1 ? a === 1 : e === 2 ? b === 0 : a === 0), four = [[0, 0], [1, 0], [1, 1], [0, 1]], names = { n: 0 }; const tiles = (i, j) => four.map(([a, b]) => bay(i, j, a, b));
    const joins = []; /* [bay, side]: where a door has to be */
    /* is there room for a person between two bays on side e of a tile, past the stairs; and no wall there */ const usable = (i, j, e, [a, b]) => fits(f, i, j, e, null, [D4[e][0] ? b : a]), open_ = (i, j, e, when = () => true) => { let n = 0; for (const [a, b] of four) { if (!onSide(e, a, b)) continue; const k = bay(i, j, a, b), q = K(i * 2 + a + D4[e][0], j * 2 + b + D4[e][1]); if (!when(k, q) || !usable(i, j, e, [a, b])) continue; link.add(k + ":" + e); link.add(q + ":" + opp(e)); n++; } return n; };
    for (const P of parts[f]) {
      const has = new Set(P.map((c) => K(c[0], c[1]))), isGate = !f && gate && has.has(K(gate.i, gate.j)), come = f ? downs.find((s) => has.has(K(s.i, s.j))) : null, root = isGate ? [gate.i, gate.j] : come ? [come.i, come.j] : P[0];
      /* from the first tile to every other the shortest way, and never through a stair */
      const from = new Map([[K(...root), null]]), kids = new Map(), order = [root]; for (let k = 0; k < order.length; k++) { const [i, j] = order[k]; const dirs = [0, 1, 2, 3]; const inn = from.get(K(i, j)); if (inn !== null) dirs.sort((x, y2) => (x === opp(inn) ? -1 : 0) - (y2 === opp(inn) ? -1 : 0)); for (const e of dirs) { const x = i + D4[e][0], z = j + D4[e][1]; if (!has.has(K(x, z)) || from.has(K(x, z)) || closed(f, i, j, e)) continue; from.set(K(x, z), opp(e)); (kids.get(K(i, j)) || kids.set(K(i, j), []).get(K(i, j))).push(e); order.push([x, z]); } }
      if (from.size !== P.length) faults.push(`floor ${f}: ${P.length - from.size} tiles nobody can get to`);
      const joined = new Set(); if (!f) { /* the ground: he comes into the living room; each other tile is a room */
        const lone = P.length === 1, near = fire && !(fire.i === root[0] && fire.j === root[1]) ? [0, 1, 2, 3].find((e) => root[0] + D4[e][0] === fire.i && root[1] + D4[e][1] === fire.j && (kids.get(K(...root)) || []).includes(e)) : undefined, big = near !== undefined ? near : P.length > 3 ? (kids.get(K(...root)) || []).find((e) => { const x = root[0] + D4[e][0], z = root[1] + D4[e][1]; return !ups.some((s) => s.i === x && s.j === z); }) : undefined; const first = [...tiles(...root)]; if (big !== undefined) { const x = root[0] + D4[big][0], z = root[1] + D4[big][1]; first.push(...tiles(x, z)); joined.add(K(x, z)); open_(...root, big); }
        room(lone && top === 1 ? "hut" : "living", first); for (const [i, j] of order) { if (own.has(bay(i, j, 0, 0))) continue; const L = top > 1 ? USES.below : USES.low, through = (kids.get(K(i, j)) || []).length; /* a room one walks through is no bedroom */ let use = L[names.n++ % L.length]; if (through && (use === "bedroom" || use === "bath")) use = "work"; if (!D4.some(([a, b]) => !on(f, i + a, j + b))) use = "store"; /* no window: a store */ room(use, tiles(i, j)); }
        for (const [i, j] of order) { const e = from.get(K(i, j)); if (e === null || joined.has(K(i, j))) continue; joins.push({ i, j, e }); }
      } else { /* upstairs: a landing where the stair comes up, going on as a passage as far as there are rooms beyond */
        const pub = new Set(), S = come, take = (i, j, L) => L.forEach(([a, b]) => pub.add(bay(i, j, a, b)));
        for (const [i, j] of order) {
          const out = kids.get(K(i, j)) || [], inn = from.get(K(i, j)); if (i === root[0] && j === root[1]) { /* the bays along the wall of the stair are enough, when one gets from them to every other tile */ const here = onFloor(f).filter((s) => s.i === i && s.j === j), along_ = S ? four.filter(([a, b]) => onSide(S.e, a, b)) : four; take(i, j, S && here.every((s) => s.e === S.e && s.g === S.g) && out.every((d) => along_.some(([a, b]) => onSide(d, a, b) && usable(i, j, d, [a, b]))) ? along_ : four); continue; }
          if (!out.length && !ups.some((s) => s.i === i && s.j === j)) continue; /* the last tile of its way: a room */
          /* the bay beside a bay of the landing one comes from, and from it to every side one goes on to */
          const touching = four.filter(([a, b]) => onSide(inn, a, b) && pub.has(K(i * 2 + a + D4[inn][0], j * 2 + b + D4[inn][1])) && usable(i, j, inn, [a, b])), start = touching.sort((u, v) => out.filter((d) => onSide(d, ...v)).length - out.filter((d) => onSide(d, ...u)).length)[0] || four.find(([a, b]) => onSide(inn, a, b)); const mine = [start]; for (const d of out) { if (mine.some((q) => onSide(d, ...q))) continue; const [a, b] = start, [x, z] = D4[d]; mine.push([a + x, b + z]); }
          const st = ups.find((s) => s.i === i && s.j === j); if (st) for (const [a, b] of four.filter(([a, b]) => onSide(st.e, a, b))) if (!mine.some((q) => q[0] === a && q[1] === b)) mine.push([a, b]); /* the stair that goes on up is on the landing too */ const round = mine.length === 2 && (mine[0][0] !== mine[1][0] && mine[0][1] !== mine[1][1]); take(i, j, mine.length > 2 || round ? four : mine);
        }
        /* the landing is one room, all of it */ const hall = room("landing", pub); hall.hall = true; for (const [i, j] of order) { const e = from.get(K(i, j)); if (e !== null) open_(i, j, e, (k, q) => pub.has(k) && pub.has(q)); }
        for (const [i, j] of order) { const L = four.filter(([a, b]) => !own.has(bay(i, j, a, b))); if (!L.length) continue; const lit = D4.some(([a, b], e) => !on(f, i + a, j + b) && L.some((q) => onSide(e, ...q))); let use = lit ? USES.above[names.n++ % USES.above.length] : "store"; if (P.length === 1 || F.rooms.filter((r) => r.use === "bedroom").length === 0 && lit) use = "bedroom"; room(use, L.map(([a, b]) => bay(i, j, a, b))); if (L.length === 4) joins.push({ i, j, e: from.get(K(i, j)) }); else joins.push({ i, j, bays: L }); }
        if (!F.rooms.some((r) => r !== hall && r.bays.some((k) => { const [x, z] = k.split(",").map(Number); return has.has(K(x >> 1, z >> 1)); }))) hall.use = "bedroom"; /* there is no other room up here */
      }
    }
    /* the wall between two bays, or outside: none within one room, but in a room that goes round a court it does not close the ring */
    const bi = (k) => k.split(",").map(Number), wall = (k, e) => { const [x, z] = bi(k), q = K(x + D4[e][0], z + D4[e][1]), A = own.get(k), B = own.get(q); if (A !== B) return true; return !(x >> 1 === (x + D4[e][0]) >> 1 && z >> 1 === (z + D4[e][1]) >> 1 || link.has(k + ":" + e)); };
    const depth = (k, e) => { const [x, z] = bi(k), q = K(x + D4[e][0], z + D4[e][1]); return own.has(q) ? THIN : ins(f) + THICK; };
    /* the stairs on this floor, those that go up from it and those that come up in it */
    const flights = [...ups.map((s) => ({ s, down: false })), ...downs.map((s) => ({ s, down: true }))], hits = (...q) => flights.some(({ s }) => meets(plot(s), ...q));
    /* a door on side e of a bay, its middle o further along that side: where it is, and the floor a person needs on both sides of it */
    const W = DOOR.home.w, doorAt = (k, e, o) => { const [x, z] = bi(k), [a, b] = D4[e], cx = X0 + x / 2 + .25 + a * .25 + (a ? 0 : o), cz = Z0 + z / 2 + .25 + b * .25 + (a ? o : 0); return { k, e, x: cx, z: cz, q: K(x + a, z + b) }; }, clearOf = (d, deep) => { const [a, b] = D4[d.e], w = W / 2 + .004; return !hits(d.x - (a ? deep : w), d.z - (b ? deep : w), d.x + (a ? deep : w), d.z + (b ? deep : w)); };
    const addDoor = (d) => { const A = own.get(d.k), B = own.get(d.q), [a, b] = D4[d.e]; A.doors.push({ x: d.x - a * THIN, z: d.z - b * THIN, nx: -a, nz: -b, w: W, to: B.id }); B.doors.push({ x: d.x + a * THIN, z: d.z + b * THIN, nx: a, nz: b, w: W, to: A.id }); F.inner ??= []; F.inner.push({ x: d.x, z: d.z, e: d.e, w: W, k: d.k }); };
    /* a bay's stretch of a wall, from its middle: how far it is free toward both ends, before another wall comes */
    const free = (k, e) => { const t = [e % 2 ? 0 : 1, e % 2 ? 1 : 0], ends = [-1, 1].map((q) => { const d = t[0] ? (q > 0 ? 1 : 3) : (q > 0 ? 0 : 2), [x, z] = bi(k), n = K(x + D4[e][0], z + D4[e][1]); let m = .5; if (wall(k, d)) m = Math.min(m, .25 - depth(k, d)); if (own.has(n) && wall(n, d)) m = Math.min(m, .25 - depth(n, d)); return m; }); return ends; };
    for (const q of joins) { let L = []; const near = (k, e) => { const [lo, hi] = free(k, e); for (const o of [0, .02, -.02, .05, -.05, .08, -.08, .11, -.11, .14, -.14, .18, -.18, .22, -.22, .25, -.25]) if (o - W / 2 >= -lo + .012 && o + W / 2 <= hi - .012) L.push({ ...doorAt(k, e, o), v: Math.abs(o) }); };
      if (q.bays) for (const [a, b] of q.bays) for (let e = 0; e < 4; e++) { const k = bay(q.i, q.j, a, b), n = K(q.i * 2 + a + D4[e][0], q.j * 2 + b + D4[e][1]); if (own.get(n)?.hall && own.get(n) !== own.get(k) && !(Math.floor((q.i * 2 + a + D4[e][0]) / 2) !== q.i || Math.floor((q.j * 2 + b + D4[e][1]) / 2) !== q.j)) near(k, e); }
      else for (const [a, b] of four) if (onSide(q.e, a, b)) { const k = bay(q.i, q.j, a, b), n = K(q.i * 2 + a + D4[q.e][0], q.j * 2 + b + D4[q.e][1]), B = own.get(n); if (!B || B === own.get(k) || f && !B.hall && F.rooms.some((r) => r.hall && r.bays.some((m) => four.some(([c, d]) => onSide(q.e, c, d) && m === K(q.i * 2 + c + D4[q.e][0], q.j * 2 + d + D4[q.e][1]))))) continue; near(k, q.e); }
      for (const deep of [.18, .14, .10, .05]) { const ok = L.filter((d) => clearOf(d, deep)); if (ok.length) { L = ok; break; } if (deep === .05) { faults.push(`floor ${f}: no door fits at ${q.i},${q.j}`); L = []; } } L.sort((a, b) => a.v - b.v); if (L[0]) addDoor(L[0]); }
    /* the door of the house; a part of the ground floor that only a garden joins to the rest has one of its own */
    const doors = []; if (!f) for (const P of parts[0]) { const g = gate && P.some((c) => c[0] === gate.i && c[1] === gate.j) ? gate : (() => { for (const e of [face, (face + 1) % 4, (face + 3) % 4, (face + 2) % 4]) for (const [i, j] of P) if (!p.at(i + D4[e][0], j + D4[e][1])) return { i, j, f: e }; return null; })(); if (g) doors.push(g); }
    for (const [i, j] of cells) if (on(f, i, j)) for (let e = 0; e < 4; e++) {
      const [a, b] = D4[e]; if (on(f, i + a, j + b)) continue; const T = ALONG[e], list = [], isDoor = doors.some((d) => d.i === i && d.j === j && d.f === e), cx = X0 + i + .5 + a * (.5 - ins(f)), cz = Z0 + j + .5 + b * (.5 - ins(f)), two = four.filter(([c, d]) => onSide(e, c, d)).map(([c, d]) => ({ k: bay(i, j, c, d), u: ((c - .5) * T[0] + (d - .5) * T[1]) * .5 })).sort((q, r) => q.u - r.u);
      if (isDoor) { list.push({ c: 0, w: W, y0: 0, y1: DOOR.home.h, door: 1 }); const r = own.get(two[0].k); r.doors.unshift({ x: cx - a * THICK, z: cz - b * THICK, nx: -a, nz: -b, w: W, out: true }); }
      /* a lower roof leans against this wall: no window there */ const n = p.at(i + a, j + b), leans = n > 0 && n < 4 && n >= f; const N = WINDOW.home, sill = f ? N.up : N.y, high = f ? N.uph : N.h;
      if (!leans) for (const { k, u } of two) { const [lo, hi] = free(k, e), t = T[0] + T[1], [m0, m1] = t > 0 ? [lo, hi] : [hi, lo]; let c = u + (Math.min(.25, m1) - Math.min(.25, m0)) / 2; if (isDoor) c = Math.sign(u) * Math.max(Math.abs(c), W / 2 + N.w / 2 + .055); if (Math.abs(c - u) + N.w / 2 > Math.max(m0, m1) - .004 || isDoor && Math.abs(c) + N.w / 2 > .5 - ins(f) - .03) continue; const x = cx - a * THICK + T[0] * c, z = cz - b * THICK + T[1] * c; if (fire && fire.i === i && fire.j === j && fire.e === e && Math.abs((a ? z - fire.z : x - fire.x)) < (fire.w + N.w) / 2 + .02) continue; if (hits(x - (a ? .10 : N.w / 2), z - (b ? .10 : N.w / 2), x + (a ? .10 : N.w / 2), z + (b ? .10 : N.w / 2))) continue; /* in a house of one room the wall across from the door has one window, so that a cupboard can stand there */ if (!f && top === 1 && cells.length === 1 && gate && e === (fire && fire.e === opp(gate.f) ? (gate.f + 1) % 4 : opp(gate.f)) && list.length) continue; /* a poor house has fewer */ if (level < 2 && !f && !isDoor && two.length > 1 && list.length && frac(seed + i * 9.1 + j * 5.3 + e * 2.7) < .5) continue; list.push({ c, w: N.w, y0: sill, y1: sill + high }); own.get(k).windows.push({ x, z, nx: -a, nz: -b, w: N.w, sill }); }
      F.open.set(K(i, j) + ":" + e, list); F.walls.push({ i, j, e, open: list });
    }
    /* the stairs, told to the room they stand in, or come up in */
    const roomAt = (x, z) => own.get(K(Math.floor((x - X0) * 2), Math.floor((z - Z0) * 2))); for (const { s, down } of flights) { const e = endOf(s, down ? 1 : 0), r = roomAt(e.x - s.dx * .03, e.z - s.dz * .03); if (!r) { faults.push(`floor ${f}: a stair outside every room`); continue; } /* to the furniture it is a thing with its open end before it (furnish.js): below where one goes up, above where one comes out, and that is the same end */ r.stairs.push({ x: s.x, z: s.z, a: down ? s.a + Math.PI : s.a, L: s.L, w: s.w, down, turn: true }); }
    for (const r of F.rooms) { const o = ringOf(r.bays, wall, (k, e) => depth(k, e)); r.outline = o.P.map(([x, z]) => [X0 + x, Z0 + z]); r.outer = o.outer; r.seed = Math.floor(frac(seed * 1.7 + f * 11.3 + F.rooms.indexOf(r) * 3.9) * 9000) + 1; r.f = f; r.y = y; }
    if (!f && fire) { const r = own.get(K(Math.floor((fire.x + fire.nx * .1 - X0) * 2), Math.floor((fire.z + fire.nz * .1 - Z0) * 2))); if (r) r.fixed = [{ what: "hearth", x: fire.x + fire.nx * .071, z: fire.z + fire.nz * .071, a: Math.atan2(fire.nx, fire.nz) }]; }
    F.inner ??= []; F.wall = wall; F.own = own; floors.push(F);
  }
  return { /* back: how far the face of a wall stands in from the edge of its tile */ back, tiles: text, w: p.w, d: p.d, face, inset, jetty, storey, base, top, gate, fire, floors, stairs, faults, seed };
}
/* ---------- a stair that turns, in its own measure ----------
   u runs along it, from its open end at -L / 2 to the wall it turns at, L / 2; v across it. The first flight is on side hand, the second on the other, between them gap; over the last rest of it is the landing */
export const laneOf = (s, k) => (k ? -1 : 1) * s.hand * (s.w - s.lane) / 2;
/* how high a foot stands at u, v above the floor it goes up from: on which side decides, and on the landing it is the same */
export const heightOn = (s, u, v) => { const r = Math.min(1, Math.max(0, (u + s.L / 2) / s.run)), n = s.steps / 2, k = Math.min(n, Math.floor(r * n + 1e-6) + (r < 1 ? 1 : 0)) / n; return s.rise / 2 * (v * s.hand >= 0 ? k : 2 - (r >= 1 ? 1 : Math.max(0, Math.floor(r * n + 1e-6)) / n)); };
/* its two ends, in the plan: 0 where one starts, 1 where one comes out. Both are open to the same side, against dx, dz */
export const endOf = (s, k) => { const v = laneOf(s, k), c = Math.cos(s.a), q = Math.sin(s.a), u = -s.L / 2; return { u, v, x: s.x + u * c + v * q, z: s.z - u * q + v * c, nx: -s.dx, nz: -s.dz }; };
/* the way up over it, from before the first step to after the last, out: how far before and after; every point is [u, v] */
export const wayUp = (s, out = .07) => { const a = laneOf(s, 0), b = laneOf(s, 1), e = s.L / 2 - s.rest / 2; return [[-s.L / 2 - out, a], [-s.L / 2, a], [s.run - s.L / 2, a], [e, a], [e, b], [s.run - s.L / 2, b], [-s.L / 2, b], [-s.L / 2 - out, b]]; };
/* The inner face of the walls round a room, corner by corner: bays that hang together, each side of one either open or a wall that stands in by depth. A wall that ends in the room is gone round.
   outer: for each stretch of it from one corner to the next, is it a wall of the house itself */
function ringOf(bays, wall, depth) {
  const has = new Set(bays), at = (k) => k.split(",").map(Number), step = (k, e) => { const [x, z] = at(k); return K(x + D4[e][0], z + D4[e][1]); }; let start = null; for (const k of bays) { for (let e = 0; e < 4 && !start; e++) if (wall(k, e)) start = [k, e]; if (start) break; }
  const S = []; let [k, e] = start; for (let n = 0; n < bays.length * 4 + 4; n++) { S.push([k, e]); const t = (e + 1) % 4; if (wall(k, t)) e = t; else { const k1 = step(k, t); if (wall(k1, e)) k = k1; else { const k2 = step(k1, e); if (wall(k2, opp(t))) { k = k2; e = opp(t); } else { k = step(k, e); e = opp(e); } } } if (k === start[0] && e === start[1]) break; } void has;
  /* sides 0, 1, 2, 3 in turn: along +z from left to right, then up +x, back along -z, down -x */
  const line = ([k, e]) => { const [x, z] = at(k), [a, b] = D4[e]; return { a, b, o: a ? a * (x / 2 + .25 + a * .25) - depth(k, e) : b * (z / 2 + .25 + b * .25) - depth(k, e), end: [x / 2 + (e === 0 || e === 1 ? .5 : 0), z / 2 + (e === 0 || e === 3 ? .5 : 0)], out: depth(k, e) > THIN + 1e-9, e }; }, L = S.map(line), P = [], outer = [];
  /* where it turns: end is the corner of the bay where side e stops (0 at its right end, 1 at its upper end, 2 at its left, 3 at its lower) */
  const add = (q, l) => { P.push(q); outer.push(l.out); };
  L.forEach((l, i) => { const n = L[(i + 1) % L.length], c = l.end, on = (m, q) => (m.a ? [m.a * m.o, q[1]] : [q[0], m.b * m.o]); if (l.a === n.a && l.b === n.b) { if (Math.abs(l.o - n.o) > 1e-9) { add(on(l, c), l); add(on(n, c), n); } return; } if (l.a === -n.a && l.b === -n.b) { /* round the end of a thin wall */ const [x, z] = c, t = [[1, 0], [0, -1], [-1, 0], [0, 1]][l.e].map((v) => v * THIN); add(on(l, [x + t[0], z + t[1]]), l); add(on(n, [x + t[0], z + t[1]]), n); return; } add([l.a ? l.a * l.o : n.a * n.o, l.b ? l.b * l.o : n.b * n.o], n); });
  /* P[i] is where a stretch begins; what was said with it is the stretch that ends or begins there: worked out again from where it lies */
  const Q = P.filter((q, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1e-9 && Math.hypot(q[0] - b[0], q[1] - b[1]) > 1e-9; });
  const lines = L; return { P: Q, outer: Q.map((q, i) => { const n = Q[(i + 1) % Q.length], mx = (q[0] + n[0]) / 2, mz = (q[1] + n[1]) / 2, v = Math.abs(q[0] - n[0]) < 1e-9; let best = null, d = 1e9; for (const l of lines) { if (v !== !!l.a) continue; const o = l.a ? l.a * l.o - q[0] : l.b * l.o - q[1]; if (Math.abs(o) > 1e-6) continue; const c = l.a ? Math.abs(l.end[1] + (l.e === 1 ? .25 : -.25) - mz) : Math.abs(l.end[0] + (l.e === 2 ? .25 : -.25) - mx); if (c < d) { d = c; best = l; } } return !!best?.out; }) };
}
void WAY;
