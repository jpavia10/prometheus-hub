/* Walking in a house that has a floor plan (Joseph, 31 Dec 2026: "Claude's floor plan is ready. Build on it": the walk takes "stairs and doors from the plan, not from the drawing. A floor can have several stairs").
   houseplan.js says what a house is: on every floor its rooms, of any shape, with their doors, windows and stairs. This file makes of it what indoors.js walks through and shows at eye level. Nothing is guessed: no wall is listened for in a drawing, no stair is
   looked for, and no furniture taken away again. What stands in a room comes from the furniture layer (furnish.js) and is drawn with the game's own pieces (inside.js).
     planOf(I)      the plan of a house: insideOf() gives it with the rooms (inside.js)
     floorFrom()    a floor of it: rooms, walls up to the ceiling, doorways, windows, stairs. indoors.js, Floor
     netFrom()      where he can put his feet on it. indoors.js, Ground
     boxesFrom()    what is cut out of the house for it. indoors.js, Shell
   Lengths are in tiles, the middle of the house is 0,0, sides as everywhere: 0 +z, 1 +x, 2 -z, 3 -x. */
import { MAT as M, Mesh, tone } from "./build.js";
import { D4 } from "./plan.js";
import { THINGS, furnishing, seatsOf, wallsOf, areaOf, rect, off, spot } from "./furnish.js";
import { drawSet } from "./inside.js"; import { sidesOf } from "./planrooms.js";
import { DOOR, WINDOW } from "./ruler.js";
import { Listener, Cover, sideOf, along, place, climb, stools, CELL, WALL, FLOOR, THICK, BACK, DARK } from "./indoors.js";
const hyp = Math.hypot;
/* how thick a floor is over the height the plan gives it, as inside.js draws them; half of a wall between two rooms; how far before the end of a stair he is led onto it */
export const SLAB = .012, HALF = .015, ZONE = .105;
/* how near to a wall or a table the middle of him may come: half of WAY (ruler.js), less what the squares of the net take of it; and between the squares */
export const SLIM = .028, NIGH = .024;

/* what the walk needs to know of a house beside its plan: how many floors, how high, how rich. null: this building has no plan, and its rooms are heard from its drawing as before */
export function planOf(I, key) { if (I.plan) { I.floors = I.plan.floors.length; I.storey = I.plan.storey; I.base = I.plan.base; I.level = +(/:(\d)/.exec(key) || [0, 3])[1]; } return I.plan || null; }

/* ---------- rooms of any shape ---------- */
/* rooms of today's drawing are boxes; one of a plan is made of several (rects) */
export const roomIn = (r, x, z) => (r.rects ? r.rects.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) : x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
export const floorOfRoom = (r) => r.area ?? (r.x1 - r.x0) * (r.z1 - r.z0);
export const flightsOf = (Q) => (Q.ups ? [...Q.ups, ...Q.downs] : []);
/* an outline whose corners are all square, as boxes: cut across at every corner, and what lies the same way in two cuts is one */
export function boxesIn(P) {
  const Z = [...new Set(P.map((p) => +p[1].toFixed(6)))].sort((a, b) => a - b), out = []; let last = [];
  for (let i = 0; i < Z.length - 1; i++) { const z = (Z[i] + Z[i + 1]) / 2, X = []; P.forEach(([a, b], k) => { const [c, d] = P[(k + 1) % P.length]; if (b > z !== d > z) X.push(a + (c - a) * (z - b) / (d - b)); }); X.sort((a, b) => a - b); const now = []; for (let k = 0; k + 1 < X.length; k += 2) { if (X[k + 1] - X[k] < 1e-4) continue; const was = last.find((q) => Math.abs(q[0] - X[k]) < 1e-5 && Math.abs(q[1] - X[k + 1]) < 1e-5); if (was) { was[3] = Z[i + 1]; now.push(was); } else { const q = [X[k], X[k + 1], Z[i], Z[i + 1]]; out.push(q); now.push(q); } } last = now; }
  return out;
}

/* ---------- the stairs ---------- */
/* A stair of a plan turns: up along one wall to a landing in the corner, and back beside it. So both its ends are open to the same side, and which flight he is on is told by v (houseplan.js, laneOf). turn: it is one of these. rail: on which sides of the hole upstairs one can fall. over: another one comes up under it */
export const flightOf = (plan, s) => ({ ...s, turn: true, id: plan.stairs.indexOf(s), y: plan.floors[s.f].y + SLAB, n: s.steps, t: s.run * 2 / s.steps, rail: sidesOf(plan, s.f + 1, s), solid: [plan.solid(s.f, s), plan.solid(s.f + 1, s)], fills: [plan.fills(s.f, s), plan.fills(s.f + 1, s)], over: plan.stairs.some((q) => q.f === s.f - 1 && Math.abs(q.x - s.x) + Math.abs(q.z - s.z) < .05) });
/* may the middle of him be at u, v of it: in the middle of a flight, anywhere on the landing, and ZONE before its ends */
export const onIt = (F, u, v) => u >= -F.L / 2 - ZONE && u <= F.L / 2 - .026 && Math.abs(v) <= F.w / 2 - .022 && (u > F.run - F.L / 2 + .012 || Math.abs(Math.abs(v) - (F.w - F.lane) / 2) <= F.lane / 2 - .022);
/* which flight that is: 0 the first, 1 the second */ export const laneAt = (F, v) => (v * F.hand >= 0 ? 0 : 1);

/* ---------- a floor ---------- */
/* one wall of a room as indoors.js draws walls: a box of which only the side `only` is there, with its holes: [from, to, sill, top, what, how far the house's own wall stands out, stained] */
function edgeOf(r, e, holes, H, wall, floor, outer, at) {
  const s = sideOf(-e.nx, -e.nz), T = outer ? THICK : HALF, x0 = Math.min(e.p[0], e.q[0]), x1 = Math.max(e.p[0], e.q[0]), z0 = Math.min(e.p[1], e.q[1]), z1 = Math.max(e.p[1], e.q[1]), b = s & 1 ? { x0: s === 1 ? x0 - 1 : x0 - T, x1: s === 1 ? x1 + T : x1 + 1, z0, z1 } : { x0, x1, z0: s === 0 ? z0 - 1 : z0 - T, z1: s === 0 ? z1 + T : z1 + 1 };
  return { ...b, only: s, H, wall, floor, outer, at, L: e.L, from: [0, 1, 2, 3].map(() => (outer ? BACK : 0)), to: [0, 1, 2, 3].map(() => T), part: [], doors: [], holes };
}
/* the holes of one stretch of a room's wall, counted from the middle of that whole side of the room */
const holesOf = (r, E) => { const d = along(r, E.only, (E.x0 + E.x1) / 2, (E.z0 + E.z1) / 2)[0]; return E.holes.map(([a, b, ...h]) => [a + d, b + d, ...h]); };
export const sideHoles = (r, s) => r.edges.filter((E) => E.only === s).flatMap((E) => holesOf(r, E));
export function* floorFrom(Q, I, S, f) {
  const plan = I.plan, F = plan.floors[f], y = F.y + SLAB, H = plan.storey - .016, level = I.level ?? 3, poor = level < 3, B = Q.mesh = new Listener(y);
  Object.assign(Q, { plan: true, f, y, H, loft: new Mesh(0), lid: new Mesh(0), doors: [], ways: [], windows: [], uses: [], left: 0, S: { doors: [], windows: [], mesh: S.mesh } });
  Q.ups = plan.stairs.filter((s) => s.f === f).map((s) => flightOf(plan, s)); Q.downs = plan.stairs.filter((s) => s.f === f - 1).map((s) => flightOf(plan, s)); /* the first of them, for who asks for no more than one */ Q.up = Q.ups[0] || null; Q.down = Q.downs[0] || null;
  const wall = { m: M.PLASTER, c: level < 2 ? "#cdb890" : level < 4 ? "#e6dabd" : "#ece2ca" }, floor = f || poor ? M.PLANK : M.FLAG;
  Q.rooms = F.rooms.map((r, at) => {
    const X = r.outline.map((p) => p[0]), Z = r.outline.map((p) => p[1]), rects = boxesIn(r.outline), big = rects.reduce((a, b) => ((b[1] - b[0]) * (b[3] - b[2]) > (a[1] - a[0]) * (a[3] - a[2]) ? b : a)), q = { use: r.use, at, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), rects, area: areaOf(r.outline), mid: [(big[0] + big[1]) / 2, (big[2] + big[3]) / 2], H, flat: true, wall, floor, part: [], doors: [], t: [0, 0, 0, 0], from: [0, 0, 0, 0], to: [0, 0, 0, 0] };
    /* on which wall a door or a window is: the one it lies in */ const W = wallsOf(r.outline), on = (e, d) => d.nx * e.nx + d.nz * e.nz > .9 && Math.abs((d.x - e.p[0]) * e.nx + (d.z - e.p[1]) * e.nz) < .02 && ((d.x - e.p[0]) * e.tx + (d.z - e.p[1]) * e.tz) > 0 && ((d.x - e.p[0]) * e.tx + (d.z - e.p[1]) * e.tz) < e.L;
    q.edges = W.map((e) => { const outer = r.outer ? !!r.outer[r.outline.findIndex((p) => hyp(p[0] - e.p[0], p[1] - e.p[1]) < 1e-6)] : true, E = edgeOf(r, e, [], H, wall, floor, outer, at), u = (d) => along(E, E.only, d.x, d.z)[0]; for (const d of r.doors) if (on(e, d)) E.holes.push([u(d) - d.w / 2, u(d) + d.w / 2, 0, d.h ?? DOOR.home.h, d.out ? "door" : "way", 0]); for (const w of r.windows) if (on(e, w)) { const h = w.h ?? (f ? WINDOW.home.uph : WINDOW.home.h); E.holes.push([u(w) - w.w / 2, u(w) + w.w / 2, w.sill, w.sill + h, "window", 0]); } return E; });
    /* the same as of a room that is one box: its doors, and the holes of its sides */ q.doors = q.edges.flatMap((E) => holesOf(q, E).filter((h) => h[4] !== "window").map(([a, b, , , what]) => ({ s: E.only, u: (a + b) / 2, w: b - a, way: what === "way" })));
    return q;
  });
  yield;
  /* what stands in the rooms, by its rules: nothing of it is in a door, on a stair or in the way between them */ let n = 0; const stands = [], ways = []; for (const r of F.rooms) { const g = furnishing(r); let s = g.next(); while (!s.done) { if (++n % 6 === 0) yield; s = g.next(); } Q.uses.push(...drawSet(B, s.value.set, y, r.seed % 97, seatsOf)); stands.push(...s.value.set); ways.push(...s.value.ways); /* what hangs on which wall, for its posts */ for (const p of s.value.set) if (THINGS[p.what].hung) for (const E of Q.rooms[F.rooms.indexOf(r)].edges) { const [u, off] = along(E, E.only, p.x, p.z); if (E.only === sideOf(-Math.sin(p.a), -Math.cos(p.a)) && Math.abs(off) < THICK + p.d && Math.abs(u) < E.L / 2) (E.hung ||= []).push([u - p.w / 2, u + p.w / 2]); } yield; }
  /* a seat for who works at a desk, but not in a way through the room */ const all = Q.uses, clear = ([x, z, , , , what]) => !/write|work/.test(what) || !ways.some((L) => L.some((p, i) => i && toLine(x, z, L[i - 1], p) < .105)); Q.uses = all.filter(clear); stools(B, Q, []); Q.uses = all; Q.cover = standing(new Cover(B, y), stands, all.filter(clear)); yield; yield* Q.finish(); yield;
  /* the floor, one tile after the other, also under the walls between two rooms */ B.deep = 1; B.plain++; const boards = floor === M.FLAG ? { m: M.FLAG, c: "#a59a86", ao: 1 } : { m: M.PLANK, c: "#9a7650", ao: 1 }; Q.tiles = tilesOf(plan, f); for (const [a, b, c, d] of Q.tiles) B.box((a + b) / 2, y - .0125, (c + d) / 2, b - a, .0125, d - c, boards); B.plain--; B.deep = 0; yield;
  for (const r of Q.rooms) { for (const E of r.edges) Q.room(E); B.deep = 1; B.plain++; lid(Q, B, r); B.plain--; B.deep = 0; yield; }
  if (Q.ups.length || Q.downs.length) Q.stairs();
}
const toLine = (x, z, [a, b], [c, d]) => { const X = c - a, Z = d - b, t = Math.max(0, Math.min(1, ((x - a) * X + (z - b) * Z) / (X * X + Z * Z || 1))); return hyp(x - a - X * t, z - b - Z * t); };
/* What stands in his way, by the floor each piece was given and not by the squares its drawing touches: the layer has left him ways as wide as he needs, and squares three hundredths wide would close the narrow ones again. For the camera (tall) it stays by the drawing. */
function standing(C, set, uses) {
  const L = [], drawn = C.on, more = .006; for (const s of set) { if (s.what === "rug") continue; const seats = seatsOf(s), q = rect(s.x, s.z, s.a, s.w + more, s.d + more); if (s.what === "long") q.v = Math.max(q.v, s.d / 2 + .078); const out = THINGS[s.what].out; if (out) { const [x, z] = spot(q, 0, out / 2); Object.assign(q, { x, z, v: q.v + out / 2 }); } L.push(q, ...seats.map(([x, z, a]) => rect(x, z, a, .064, .064))); } for (const [x, z, a, act, , what] of uses) if (act === 10 && /write|work/.test(what)) L.push(rect(x, z, a, .064, .064));
  C.bodies = L; C.at = (x, z) => drawn.has(C.key(x, z)) && L.some((q) => off(q, x, z) <= 0); C.take = ([a, b, c, d]) => { L.push(rect((a + b) / 2, (c + d) / 2, 0, b - a, d - c)); Object.getPrototypeOf(C).take.call(C, [a, b, c, d]); }; return C;
}
/* boards on joists over a room of any shape, all the joists one way, across its shorter side; a girder where a box of it is wide */
function lid(Q, B, r) {
  const { y, H } = Q, wide = r.x1 - r.x0 > r.z1 - r.z0, beam = { m: M.PLANK, c: DARK, ao: 1, bottom: 1 }, step = .145, from = wide ? r.x0 : r.z0;
  for (const [a0, a1, b0, b1] of r.rects) {
    const a = a0 - .004, b = a1 + .004, c = b0 - .004, d = b1 + .004; B.box((a + b) / 2, y + H, (c + d) / 2, b - a, .010, d - c, { m: M.PLANK, c: "#8f7252", bottom: 1, ao: .9 });
    /* and over them one more, so that no light comes through the seams */ B.box((a + b) / 2, y + H + .0125, (c + d) / 2, b - a + .03, .0025, d - c + .03, { m: M.PLANK, c: DARK, bottom: 1, ao: .5 });
    for (let i = Math.floor(((wide ? a : c) - from) / step); from + (i + .5) * step < (wide ? b : d); i++) { const u = from + (i + .5) * step; if (u < (wide ? a : c) + .012) continue; B.box(wide ? u : (a + b) / 2, y + H - .026, wide ? (c + d) / 2 : u, wide ? .024 : b - a, .026, wide ? d - c : .024, { ...beam, c: i % 3 ? DARK : tone(DARK, 1.08) }); }
    const short = wide ? d - c : b - a; if (short > .62) B.box((a + b) / 2, y + H - .050, (c + d) / 2, wide ? b - a : .042, .030, wide ? .042 : d - c, { ...beam, c: tone(DARK, .92) });
  }
}
/* the tiles of floor f as far as the inner face of the house's own walls: [x0, x1, z0, z1] */
export function tilesOf(plan, f, more = .004) {
  const has = new Set(plan.floors[f].parts.flat().map((c) => c[0] + "," + c[1])), X0 = -plan.w / 2, Z0 = -plan.d / 2, ins = plan.inset - plan.jetty * f + THICK - more, at = (i, j, e) => (has.has(i + D4[e][0] + "," + (j + D4[e][1])) ? 0 : ins);
  return [...has].map((k) => { const [i, j] = k.split(",").map(Number); return [X0 + i + at(i, j, 3), X0 + i + 1 - at(i, j, 1), Z0 + j + at(i, j, 2), Z0 + j + 1 - at(i, j, 0)]; });
}

/* ---------- what is cut out of the house ---------- */
/* its rooms from the floor to the ceiling, with the walls between them, and through its own walls the doors and windows: [x0, x1, y0, y1, z0, z1] */
export function boxesFrom(Q) {
  const { y, H, f } = Q, out = Q.tiles.map(([a, b, c, d]) => [a, b, y - (f ? .014 : .006), y + H + .012, c, d]);
  for (const r of Q.rooms) for (const E of r.edges) if (E.outer) for (const [u0, u1, v0, v1, what] of E.holes) { const s = E.only, k = what === "door" ? .040 : .020, X = (E.x0 + E.x1) / 2, Z = (E.z0 + E.z1) / 2, [a, b, c, d] = s === 0 ? [X - u1, X - u0, E.z1 - THICK - .01, E.z1 + k] : s === 1 ? [E.x1 - THICK - .01, E.x1 + k, Z + u0, Z + u1] : s === 2 ? [X + u0, X + u1, E.z0 - k, E.z0 + THICK + .01] : [E.x0 - k, E.x0 + THICK + .01, Z - u1, Z - u0]; out.push([a, b, y + v0, y + v1, c, d]); }
  return out;
}

/* ---------- where he can put his feet ---------- */
/* The net of a floor. A square is floor when its middle is in a room, wall when it is in none and a wall goes through it; the doors are opened in the walls, and a stair is something in the way: whoever is on one is not on this net (indoors.js, Visit.opens) */
export function netFrom(G) {
  const { Q, kind, high, shut, tall } = G, { y } = Q, upper = !!Q.f; if (upper) kind.fill(WALL);
  const mark = (x, z, k) => { const q = G.at(x, z); if (q < 0 || k === WALL && kind[q] === FLOOR) return; kind[q] = k; if (k === FLOOR) high[q] = y; }, line = (E, u0, u1, o0, o1, k) => { const s = E.only, X = (E.x0 + E.x1) / 2, Z = (E.z0 + E.z1) / 2, D = CELL * .4; for (let o = o0; ; o = Math.min(o1, o + D)) { for (let u = u0; ; u = Math.min(u1, u + D)) { mark(...(s === 0 ? [X - u, E.z1 - o] : s === 1 ? [E.x1 - o, Z + u] : s === 2 ? [X + u, E.z0 + o] : [E.x0 + o, Z - u]), k); if (u >= u1) break; } if (o >= o1) break; } };
  for (let q = 0; q < G.n; q++) { const [x, z] = G.mid(q); if (Q.rooms.some((r) => roomIn(r, x, z))) { kind[q] = FLOOR; high[q] = y; } }
  /* o: from the outer side of a wall to where the room begins */ const T = (E) => (E.outer ? THICK : HALF); for (const r of Q.rooms) for (const E of r.edges) line(E, -E.L / 2 - (E.outer ? THICK : 0), E.L / 2 + (E.outer ? THICK : 0), .001, T(E) - .001, WALL);
  for (const r of Q.rooms) for (const E of r.edges) for (const [a, b, , , what] of E.holes) if (what === "way") line(E, a + .006, b - .006, -HALF - .001, T(E) + CELL, FLOOR);
  for (let q = 0; q < G.n; q++) if (kind[q] === FLOOR) { const [x, z] = G.mid(q); if (Q.cover.at(x, z)) shut[q] = 1; if (Q.cover.tall(x, z)) tall[q] = 1; }
  /* the stairs that go up from here, and the hole of those that come up */ for (const F of [...Q.ups, ...Q.downs]) { const down = Q.downs.includes(F), D = CELL * .4, w = F.w / 2; for (let u = -F.L / 2; u <= F.L / 2; u += D) for (let v = -w; v <= w + 1e-6; v += D) { const q = G.at(...place(F, u, v)); if (q < 0 || kind[q] !== FLOOR) continue; shut[q] = 1; if (!down && climb(F, u, v) > .16) tall[q] = 1; } /* and what is walled up behind them */ for (const [x0, z0, x1, z1] of F.fills[+down]) for (let x = x0; x <= x1 + D; x += D) for (let z = z0; z <= z1 + D; z += D) { const q = G.at(Math.min(x, x1), Math.min(z, z1)); if (q >= 0 && kind[q] === FLOOR) shut[q] = tall[q] = 1; } }
  /* and how far it is from every square of a room to what is in his way: the walls between their doors, the furniture, the stairs */ const wide = G.wide = new Float32Array(G.n).fill(-1); for (let q = 0; q < G.n; q++) if (kind[q] === FLOOR) wide[q] = 9;
  const far = (r) => { const m = hyp(r.u, r.v) + .07; for (let z = r.z - m; z <= r.z + m; z += CELL) for (let x = r.x - m; x <= r.x + m; x += CELL) { const q = G.at(x, z); if (q < 0 || wide[q] < 0) continue; const [a, b] = G.mid(q); wide[q] = Math.min(wide[q], off(r, a, b)); } }, bar = (E, u0, u1) => { if (u1 - u0 < .002) return; const s = E.only, t = T(E), X = (E.x0 + E.x1) / 2, Z = (E.z0 + E.z1) / 2, u = (u0 + u1) / 2, o = t / 2, [x, z] = s === 0 ? [X - u, E.z1 - o] : s === 1 ? [E.x1 - o, Z + u] : s === 2 ? [X + u, E.z0 + o] : [E.x0 + o, Z - u]; far(rect(x, z, 0, s & 1 ? t : u1 - u0, s & 1 ? u1 - u0 : t)); };
  for (const r of Q.rooms) for (const E of r.edges) { let u = -E.L / 2 - T(E); for (const [a, b] of E.holes.filter((h) => h[4] !== "window").sort((a, b) => a[0] - b[0])) { bar(E, u, a); u = b; } bar(E, u, E.L / 2 + T(E)); }
  for (const r of Q.cover.bodies) far(r); for (const F of flightsOf(Q)) { const [x0, z0, x1, z1] = F.solid[Q.downs.includes(F) ? 1 : 0]; far(rect((x0 + x1) / 2, (z0 + z1) / 2, 0, x1 - x0, z1 - z0)); }
}
