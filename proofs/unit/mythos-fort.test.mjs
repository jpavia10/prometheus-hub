/* The Fort (Mythos): the shared world is legal and packed, the towns that were here before are untouched, every piece is modelled,
   and Joseph's saves survive what a phone can do to them. Synthetic saves only. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, rmSync } from "node:fs"; import { join } from "node:path"; import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { stepsOf } from "../../pillars/mythos/fort/js/grades.js";
import { TYPES, CATS, isBuilding, isSurface, FOOT, footFor, tilesOf, footCode, footFrom, gives } from "../../pillars/mythos/fort/js/pieces.js"; import { BIG } from "../../pillars/mythos/fort/js/big.js";
import { Mesh } from "../../pillars/mythos/fort/js/build.js";
import { MODELS, PARTS } from "../../pillars/mythos/fort/js/models.js";
import { Mine, KEY, encode, decode, shrink, grow } from "../../pillars/mythos/fort/js/store.js";
import { validate, pack, unpack } from "../../tools/mythos/fort-lib.mjs";
import { fold } from "../../tools/mythos/fort-fold.mjs";
const root = new URL("../../", import.meta.url), read = (p) => readFileSync(new URL(p, root), "utf8");
const W = JSON.parse(read("pillars/mythos/fort/world/world.json")), JO = W.plots.find((p) => p.owner === "joseph");
const digest = (owner) => createHash("sha256").update(W.blocks.filter((b) => b.owner === owner).map((b) => [b.id, b.type, b.x, b.y, b.rotation || 0, b.level || 1, b.placed_by, b.placed_at].join("|")).join("\n")).digest("hex");
/* a pretend phone */
const phone = (o = {}) => { const m = new Map(); return { m, getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => { if (o.full) { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; } m.set(k, v); } }; };
const vault = () => { const m = new Map(); return { m, get: async (k) => m.get(k), put: async (k, v) => { m.set(k, v); } }; };
let clock = 0; const now = () => new Date(Date.UTC(2027, 0, 1) + ++clock * 1000).toISOString();
const block = (mine, type, x, y, o = {}) => ({ id: mine.newId(), owner: "joseph", type, x, y, rotation: 0, level: 1, placed_by: "joseph", placed_at: now(), ...o });
const open = (storage, v, shared = []) => Mine.open({ storage, vault: v, plot: JO, now }).then((m) => { m.merge(shared); return m; });

test("the shared world is legal, and what the game loads is made from it", () => {
  assert.deepEqual(validate(W), []);
  assert.match(execFileSync("python3", [new URL("pillars/mythos/fort/world/validate_world.py", root).pathname], { encoding: "utf8" }), /\nVALID\n$/);
  assert.match(execFileSync(process.execPath, [new URL("tools/mythos/fort-pack.mjs", root).pathname, "--check"], { encoding: "utf8" }), /packs current/);
  for (const [owner, p] of Object.entries(pack(W))) { const a = unpack(p), b = W.blocks.filter((x) => x.owner === owner); assert.equal(a.length, b.length); a.forEach((x, i) => { for (const k of ["type", "x", "y", "placed_at"]) assert.equal(x[k], b[i][k]); assert.equal(x.level, b[i].level || 1); assert.equal(x.rotation, b[i].rotation || 0); }); }
});
test("Sebastian's and Gemini's towns match their folded change files, less the one-tile stand-ins", () => {
  /* Sebastian from the phase-1 zip of 21 Dec 2026; Gemini from tools/mythos/town-gemini.mjs. On 22 Dec Joseph had every big building that was still one tile taken out (grow-towns.mjs --clear) */
  assert.equal(W.blocks.filter((b) => b.owner === "sebastian").length, 5427); assert.equal(W.blocks.filter((b) => b.owner === "gemini").length, 35297); assert.equal(digest("sebastian"), "080ce1538a0b02caca3b833e2d9ce6b7fec6c4b747c18d1adf4db2751affffb2"); assert.equal(digest("gemini"), "21338ab6428f2244efd96ae60e83abf7df437c97bb86b6c8818cb7110b7f3e39");
});
test("no big building stands on one tile in an AI town, and neither checker lets one in", () => {
  assert.deepEqual(W.blocks.filter((b) => FOOT[b.type] && !b.foot && b.owner !== "joseph").map((b) => b.id), []); const w = structuredClone({ ...W, blocks: [] }); w.blocks.push({ id: "x", owner: "grok", type: "keep", x: 2500, y: 4250, rotation: 0, level: 1, placed_by: "grok", placed_at: "2026-12-22T00:00:00Z" }); assert.match(validate(w).join(), /needs its true ground, 7 by 7/); w.blocks[0].owner = w.blocks[0].placed_by = "joseph"; w.blocks[0].y = 2500; assert.equal(validate(w).length, 0, "his own are his to change");
});
test("Joseph's land is his: no AI block or hill touches it", () => {
  for (const b of W.blocks) if (b.owner !== "joseph") assert.ok(!(Math.abs(b.x - 2500) <= 375 && Math.abs(b.y - 2500) <= 375), b.id);
  assert.ok(!(W.landforms || []).some((f) => f.owner === "joseph")); for (const b of W.blocks) if (b.owner === "claude" || b.owner === "joseph" || b.owner === "gemini") assert.equal(b.placed_by, b.owner);
});
/* a decoration has only the looks it can really be raised to (grades.js); everything else has all five */
const looks = (n) => (TYPES[n].cat === "Decor" || n === "beacon" /* its ten stages */ ? stepsOf(n) : [1, 2, 3, 4, 5]);
test("every piece has a category, a model at all five levels, and a place in the validator", () => {
  const py = new Set([.../TYPES = \{([\s\S]*?)\n\}/.exec(read("pillars/mythos/fort/world/validate_world.py"))[1].matchAll(/"([a-z]+)"/g)].map((m) => m[1])); assert.deepEqual([...py].sort(), Object.keys(TYPES).sort()); assert.equal(Object.keys(TYPES).length, 139);
  for (const [n, t] of Object.entries(TYPES)) { assert.ok(CATS.includes(t.cat), n); assert.ok(isSurface(n) || t.flora || t.link || n === "stairs" || MODELS[n], `${n} has no model`); }
  for (const n of Object.keys(TYPES).filter(isBuilding).filter((n) => MODELS[n])) { const seen = new Set(); for (const l of looks(n)) for (const lod of [0, 1, 2]) { const B = new Mesh(lod); MODELS[n](B, l); assert.ok(B.idx.length > 0, `${n} ${l}`); assert.ok(B.p.every(Number.isFinite) && B.n.every(Number.isFinite) && B.u.every(Number.isFinite), `${n} level ${l} has a broken vertex`); if (!lod) seen.add(createHash("md5").update(JSON.stringify([B.p, B.c, B.m])).digest("hex")); } assert.equal(seen.size, looks(n).length, `${n}: two levels look the same`); }
  for (const [n, f] of Object.entries(PARTS)) for (let l = 1; l <= 5; l++) { const B = new Mesh(0); f(B, l); assert.ok(B.p.every(Number.isFinite), n); }
});
test("a wall placed on the phone is still there after closing and opening again", async () => {
  const s = phone(), a = await open(s, null); a.commit({ up: [block(a, "wall", 2500, 2500)] }); const b = await open(s, null); assert.equal(b.blocks().length, 1); assert.equal(b.blocks()[0].type, "wall"); assert.equal(b.blocks()[0].placed_by, "joseph"); assert.deepEqual(decode(encode(b.s)).up, b.s.up);
});
test("undo and redo are saved too, and a painted line is one step", async () => {
  const s = phone(), a = await open(s, null); for (let i = 0; i < 6; i++) a.commit({ up: [block(a, "farm", 2490 + i, 2480)] }, { group: i > 0 }); a.commit({ up: [block(a, "house", 2500, 2470)] }); assert.equal(a.blocks().length, 7); a.undo(); assert.equal((await open(s, null)).blocks().length, 6); a.undo(); assert.equal((await open(s, null)).blocks().length, 0); a.redo(); a.redo(); assert.equal((await open(s, null)).blocks().length, 7);
  const h = a.blocks().find((b) => b.type === "house"); a.commit({ up: [{ ...h, level: 4 }] }); assert.equal((await open(s, null)).get(h.id).level, 4); a.undo(); assert.equal((await open(s, null)).get(h.id).level, 1); a.commit({ del: [h.id] }); assert.equal((await open(s, null)).get(h.id), null); a.undo(); assert.equal((await open(s, null)).get(h.id).type, "house");
});
test("the second copy brings the fort back when the first is wiped, damaged or behind", async () => {
  const s = phone(), v = vault(), a = await open(s, v); a.commit({ up: [block(a, "keep", 2500, 2500)] }); await a.vaultDone; s.m.clear(); const b = await open(s, v); assert.equal(b.blocks().length, 1); assert.match(b.note, /restored from the second copy/); assert.ok(s.getItem(KEY), "and the first copy is written again");
  s.setItem(KEY, "{broken"); const c = await open(s, v); assert.equal(c.blocks().length, 1); assert.equal(s.getItem(KEY + ".unreadable"), "{broken", "the damaged save is set aside, never thrown away");
});
test("a full phone is said out loud, and the second copy still holds the work", async () => {
  const s = phone({ full: true }), v = vault(), a = await open(s, v); a.commit({ up: [block(a, "tower", 2500, 2500)] }); assert.match(a.problem, /storage is full/); await a.vaultDone; assert.equal(decode(v.m.get("joseph")).up.size, 1);
});
test("two windows never erase each other's building", async () => {
  const s = phone(), a = await open(s, null), b = await open(s, null); a.commit({ up: [block(a, "wall", 2500, 2500)] }); b.commit({ up: [block(b, "tower", 2510, 2500)] }); a.commit({ up: [block(a, "gate", 2520, 2500)] }); const c = await open(s, null); assert.deepEqual(c.blocks().map((x) => x.type).sort(), ["gate", "tower", "wall"]); assert.equal(new Set(c.blocks().map((x) => x.id)).size, 3);
});
test("nothing can be saved outside his land", async () => { const a = await open(phone(), null); assert.throws(() => a.commit({ up: [block(a, "wall", 1083, 1083)] }), /outside your land/); assert.throws(() => a.commit({ up: [block(a, "castle", 2500, 2500)] }), /unknown piece/); assert.equal(a.blocks().length, 0); });
test("his changes fold into the shared world, and the phone then knows they arrived", async () => {
  const s = phone(), a = await open(s, null); a.commit({ up: [block(a, "wall", 2500, 2500), block(a, "wall", 2500, 2500, { level: 2 }), block(a, "library", 2504, 2500, { level: 3, rotation: 1 })] }); assert.equal(a.sentState(), "waiting"); const c = a.changeFile({ hash: "x" }); a.markSent("copy"); assert.equal(a.sentState(), "sent");
  const carried = await grow("please fold this in: " + await shrink(c)); assert.deepEqual(carried.set, c.set.map((b) => ({ ...b, placed_at: b.placed_at.replace(/\.\d+Z/, ".000Z") }))); const { world, stats } = fold(W, carried); assert.equal(stats.added, 3); assert.equal(world.blocks.length, W.blocks.length + 3); assert.deepEqual(world.blocks.filter((b) => b.owner !== "joseph"), W.blocks.filter((b) => b.owner !== "joseph"));
  const shared = world.blocks.filter((b) => b.owner === "joseph"), later = await open(s, null, shared); assert.equal(later.pending().n, 0); assert.equal(later.caught, 3); assert.equal(later.blocks().length, 3, "seen once, not twice"); const lib = later.blocks().find((b) => b.type === "library"); later.commit({ up: [{ ...lib, level: 5 }] }); assert.deepEqual(later.pending(), { add: 0, change: 1, remove: 0, n: 1 }); later.commit({ del: [lib.id] }); const { world: w2, stats: s2 } = fold(world, later.changeFile()); assert.equal(s2.removed, 1); assert.ok(!w2.blocks.some((b) => b.id === lib.id)); assert.equal(fold(w2, later.changeFile()).stats.already, 1, "folding twice changes nothing");
});
test("a change file that breaks a rule is refused whole", () => {
  const ok = { format: "mythos-fort-change", version: 1, owner: "joseph", set: [{ id: "b-jos-t-1", owner: "joseph", type: "wall", x: 2500, y: 2500, rotation: 0, level: 1, placed_by: "joseph", placed_at: "2027-01-01T00:00:00.000Z" }], remove: [] }; assert.equal(fold(W, ok).stats.added, 1); const bad = (f) => { const c = structuredClone(ok); f(c); assert.throws(() => fold(W, c)); };
  bad((c) => { c.set[0].x = 1083; c.set[0].y = 1083; }); bad((c) => { c.set[0].owner = "gemini"; }); bad((c) => { c.set[0].type = "castle"; }); bad((c) => { c.set[0].level = 9; }); bad((c) => { c.set.push({ ...c.set[0], id: "b-jos-t-2", type: "house" }); }); bad((c) => { c.remove = [W.blocks[0].id]; }); bad((c) => { c.owner = "claude"; }); bad((c) => { c.landforms = [{ owner: "joseph", x: 2500, y: 2500, r: 5, height: 3 }]; }); bad((c) => { c.set[0].id = W.blocks[0].id; });
});
test("a backup, a full export and an old phase-1 export all come back in", async () => {
  const a = await open(phone(), null); const old = [{ id: "b-old1", owner: "joseph", type: "wall", x: 2500, y: 2500, rotation: 0, placed_by: "joseph", placed_at: "2026-12-21T12:00:00.000Z" }, { id: "b-old2", owner: "joseph", type: "farm", x: 2501, y: 2500, rotation: 0, level: 1, placed_by: "joseph", placed_at: "2026-12-21T12:00:00.000Z" }]; const r = a.importFile({ version: 3, blocks: [...W.blocks.slice(0, 50), ...old, { ...old[0], id: "x", type: "castle" }, { ...old[1], id: "y", type: "house" }] }); assert.deepEqual(r, { added: 2, removed: 0, skipped: 2, foreign: 50 }); assert.equal(a.importFile({ blocks: old }).added, 0, "the same file again adds nothing"); assert.throws(() => a.importFile({ hello: 1 })); a.undo(); assert.equal(a.blocks().length, 0);
});
test("the page keeps no key and calls no server, and the Hub's backup includes the fort", () => {
  const js = ["main", "store", "world", "scene", "land"].map((f) => read(`pillars/mythos/fort/js/${f}.js`)).join("\n"); assert.ok(!/ghp_|github_pat_|Bearer |api\.github\.com|XMLHttpRequest|sendBeacon|WebSocket/.test(js)); assert.deepEqual([...js.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => new URL(m[0]).host).filter((h) => h !== "www.w3.org"), ["www.wildfiregames.com", "creativecommons.org", "github.com"], "only links he opens himself: the music's two credits, and the GitHub request"); const bus = read("kit/bus.js"); const f = new Function(bus.match(/const PROTECTED_TOKENS[\s\S]*?function isBackupKey\(k\) \{[\s\S]*?\n  \}/)[0] + "\nreturn isBackupKey;")(); assert.ok(f(KEY));
});
test("no part laid over and over is heavy enough to slow a phone", async () => {
  const { PARTS } = await import("../../pillars/mythos/fort/js/models.js"), { Mesh } = await import("../../pillars/mythos/fort/js/build.js"); const once = new Set(["rings", "wheel", "sails", "towerCap", "gateCap", /* one or a few in the raiders' camp, of which there is one */ "raidtent", "raidfire", "hitch", "raidwood", "plunder", "loggate", "perch", "stolen", "spearrack", "outstakes", "ruin", "washline", "greens"]); /* one to a building, tower or gate */
  for (const [name, draw] of Object.entries(PARTS)) { if (once.has(name)) continue; for (let l = 1; l <= 5; l++) { const m = new Mesh(0); draw(m, l); assert.ok(m.idx.length / 3 <= 400, `${name} ${l}: ${m.idx.length / 3} triangles`); } }
});
test("nothing is drawn as a ghost by accident: a bare Vector4 has w = 1, which mixes every building with black", () => { assert.ok(!/new THREE\.Vector4\(\)/.test(read("pillars/mythos/fort/js/scene.js"))); });
test("the city's own search knows the Fort by name and goes straight there", () => { const v = read("city-atlas/viewer.js"); assert.match(v, /\['fort','castle','island'\][^\n]*location\.assign\('pillars\/mythos\/fort\/'\)/); });

/* ---------- walls that bend, and stairs on walls (21 Dec 2026, Joseph: "circular or diagonal connections ... connect the stairs from 2 to 3") ---------- */
const { Lines, ringTiles, lineTiles, squareTiles } = await import("../../pillars/mythos/fort/js/walls.js"); const runOf = (t) => { const s = new Set(t.map((p) => p.join())), f = (x, y) => s.has(x + "," + y); return new Lines(f, f); };
test("a ring of wall is round, at every size he can drag", () => { for (const r of [2, 3, 4, 5, 6, 8, 10, 15, 25, 40, 70]) { const T = ringTiles(200, 200, r, false), L = runOf(T), R = T.map(([x, y]) => { const n = L.node(x, y); assert.equal(n.links.length, 2, `${r}: a gap or a knot at ${x},${y}`); return Math.hypot(n.x - 200.5, n.z - 200.5); }), m = R.reduce((a, b) => a + b) / R.length; const off = Math.max(...R.map((v) => Math.abs(v - m))); assert.ok(off < Math.max(.26, r * .005), `radius ${r} is off by ${off.toFixed(2)}`); assert.ok(Math.abs(m - r) < .35, `radius ${r} came out ${m.toFixed(2)}`); } });
test("a slanting wall is straight, and walls hold hands on the diagonal", () => { for (const [a, b] of [[30, 11], [30, 17], [20, 20], [9, 4]]) { const T = lineTiles(0, 0, a, b, true), L = runOf(T); assert.deepEqual(L.links(...T[1]).length, 2); for (const [x, y] of T.slice(3, -3)) { const n = L.node(x, y); assert.ok(Math.abs((n.z - .5) * a - (n.x - .5) * b) / Math.hypot(a, b) < .12, `${a},${b} at ${x},${y}`); } } });
test("square corners stay square", () => { for (const [w, h] of [[2, 2], [3, 2], [5, 5], [12, 7]]) { const T = squareTiles(0, 0, w, h), L = runOf(T); for (const [x, y] of T) { const n = L.node(x, y); assert.ok(Math.abs(n.x - x - .5) < 1e-6 && Math.abs(n.z - y - .5) < 1e-6, `${w}x${h}: ${x},${y} moved`); } } });
test("the lengths of a wall meet end to end, so no light shows through a bend", () => {
  for (const T of [ringTiles(50, 50, 5, false), ringTiles(50, 50, 13, false), squareTiles(50, 50, 58, 55), lineTiles(50, 50, 80, 63, true)]) { const L = runOf(T); for (const [x, y] of T) { const q = L.lengths(x, y), n = L.node(x, y); assert.ok(q.length); const end = (e) => [e.x + e.s[0] * e.len, e.z + e.s[1] * e.len]; for (let i = 1; i < q.length; i++) { const e = end(q[i - 1]); assert.ok(Math.hypot(e[0] - q[i].x, e[1] - q[i].z) < 1e-6); } const a = L.meet(x, y, n.links[0]); assert.ok(Math.hypot(a[0] - q[0].x, a[1] - q[0].z) < 1e-6); if (n.links.length === 2) { const e = end(q[q.length - 1]), b = L.meet(x, y, n.links[1]); assert.ok(Math.hypot(e[0] - b[0], e[1] - b[1]) < 1e-6); } } }
});
test("stairs: on a wall they climb to the higher wall beside it, on the ground to the wall in front, and a line of them is one flight", async () => {
  const { Ramparts } = await import("../../pillars/mythos/fort/js/ramparts.js"), { IDX, PLOT } = await import("../../pillars/mythos/fort/js/land.js"); const n = PLOT * PLOT, p = { x0: 0, y0: 0, type: new Uint8Array(n), rot: new Uint8Array(n), stack: new Uint8Array(n), steps: new Uint8Array(n) }, at = (x, y) => y * PLOT + x; const land = { plotAt: (x, y) => x >= 0 && y >= 0 && x < PLOT && y < PLOT ? p : null, tile: (x, y) => p.type[at(x, y)] || 0, stackAt: (x, y) => p.stack[at(x, y)], stepsAt: (x, y) => p.steps[at(x, y)], heightAt: () => 0 };
  const wall = (x, y, h, s = 0) => { p.type[at(x, y)] = IDX.wall; p.stack[at(x, y)] = h; p.steps[at(x, y)] = s; }; for (let i = 0; i < 9; i++) wall(20 + i, 20, 1 + Math.floor(i / 3), i % 3 === 2 && i < 8 ? 1 : 0); const R = new Ramparts(land);
  for (const [x, from, to] of [[22, 1, 2], [25, 2, 3]]) { const u = R.upstair(x, 20); assert.deepEqual(u.to, [x + 1, 20]); assert.ok(Math.abs(u.rise - .6 * (to - from)) < .02, `rise ${u.rise}`); assert.ok(Math.abs(R.top(x, 20) - .6 * from) < 1e-6); } assert.deepEqual(R.higher(23, 20), [], "nothing higher beside the middle of a level");
  for (let i = 1; i <= 3; i++) { p.type[at(21, 20 + i)] = IDX.stairs; p.rot[at(21, 20 + i)] = 2; } R.clear(); const f = [3, 2, 1].map((i) => R.flight(21, 20 + i)); assert.deepEqual(f.map((q) => q.steps), [3, 3, 3]); assert.equal(f[0].y, 0); for (let i = 1; i < 3; i++) assert.ok(Math.abs(f[i].y - f[i - 1].y - f[i - 1].rise) < 1e-6, "each part starts where the last one ended"); assert.ok(Math.abs(f[2].y + f[2].rise - .588) < 1e-6);
});
test("one stair may stand on a wall, and nothing else may; both checkers say so", () => {
  const b = (id, type, level = 1) => ({ id, owner: "joseph", type, x: 2500, y: 2500, rotation: 0, level, placed_by: "joseph", placed_at: "2027-01-01T00:00:00.000Z" }); const w = (...B) => ({ ...W, blocks: B }); const py = (world) => { const f = join(tmpdir(), `fort-${process.pid}-${Math.random().toString(36).slice(2)}.json`); writeFileSync(f, JSON.stringify(world)); try { execFileSync("python3", [new URL("pillars/mythos/fort/world/validate_world.py", root).pathname, f], { stdio: "pipe" }); return true; } catch (_) { return false; } finally { rmSync(f); } };
  for (const [good, ...B] of [[true, b("a", "wall"), b("b", "wall", 2), b("c", "stairs")], [true, b("c", "stairs"), b("a", "wall")], [false, b("a", "wall"), b("c", "stairs"), b("d", "stairs")], [false, b("a", "wall"), b("e", "house")], [false, b("c", "stairs"), b("e", "torch")], [false, b("c", "stairs"), b("d", "stairs")]]) { const what = B.map((x) => x.type).join("+"); assert.equal(validate(w(...B)).length === 0, good, what); assert.equal(py(w(...B)), good, "python: " + what); }
});
test("the country may change, but the ground under every town stays exactly as it is", async () => {
  const { heights } = await import("../../tools/mythos/unpack-terrain.mjs"), { createHash } = await import("node:crypto"); const H = heights(readFileSync(new URL("../../pillars/mythos/fort/world/terrain.bin.gz", import.meta.url))), c = 5000 / 1024;
  const kept = { joseph: "a4f64737ad745dba", sebastian: "107e4eae70b535cb", claude: "a9543a5c424edc59", chatgpt: "9339ee45b4759fab", gemini: "0a0f6a27b1cadcb9", grok: "0a170abd48a246cf" };
  for (const p of JSON.parse(read("pillars/mythos/fort/world/index.json")).plots) { const [x, y] = p.center, s = createHash("sha256"); for (let j = Math.ceil((y - 375) / c); j < Math.floor((y + 375) / c); j++) for (let i = Math.ceil((x - 375) / c); i < Math.floor((x + 375) / c); i++) s.update(Math.round(H[j * 1024 + i] * 200) + ","); assert.equal(s.digest("hex").slice(0, 16), kept[p.owner], p.owner); } });
test("it is no island: sea along the bottom of the screen, and land to the edge everywhere else", async () => {
  const { heights } = await import("../../tools/mythos/unpack-terrain.mjs"); const H = heights(readFileSync(new URL("../../pillars/mythos/fort/world/terrain.bin.gz", import.meta.url))), at = (x, y) => H[Math.min(1023, y / 5000 * 1024 | 0) * 1024 + Math.min(1023, x / 5000 * 1024 | 0)];
  let dry = 0, n = 0; for (let t = 100; t < 2300; t += 50) for (const [x, y] of [[t, 8], [8, t], [t + 2300, 8], [8, t + 2300]]) { n++; if (at(x, y) > -1.2) dry++; } assert.ok(dry / n > .97, `${dry} of ${n}`); for (const [x, y] of [[4900, 4900], [4600, 4600], [4980, 4300], [4300, 4980]]) assert.ok(at(x, y) < -1.2, `${x},${y}`); assert.ok(at(3500, 3440) < -1.2, "the lake"); });
test("big buildings: both checkers know the same sizes, and each one has a model that stays on its own ground", () => {
  const py = Object.fromEntries([.../\nFOOT = \{([\s\S]*?)\n\}/.exec(read("pillars/mythos/fort/world/validate_world.py"))[1].matchAll(/"([a-z]+)": \((\d+), (\d+)\)/g)].map((m) => [m[1], [+m[2], +m[3]]])); assert.deepEqual(py, FOOT);
  const soft = [.../\nGIVES = \{([\s\S]*?)\}/.exec(read("pillars/mythos/fort/world/validate_world.py"))[1].matchAll(/"([a-z]+)"/g)].map((m) => m[1]); assert.deepEqual(soft.sort(), Object.keys(TYPES).filter(gives).sort());
  // Working yards replace decorative supplies with real stock. Each variant
  // must fit the same lot and the same mesh budgets as its public model.
  const lots = { ...FOOT };
  for (const type of ["warehouse", "granary", "sawmill", "lumber", "windmill", "watermill", "winery"])
    lots[type + "yard"] = FOOT[type];
  assert.deepEqual(Object.keys(BIG).sort(), Object.keys(lots).sort());
  for (const [n, [w, d]] of Object.entries(lots)) { const seen = new Set(), levels = looks(n in FOOT ? n : n.slice(0, -4)); for (const l of levels) for (const lod of [0, 1, 2]) { const B = new Mesh(lod); BIG[n](B, l); assert.ok(B.p.every(Number.isFinite) && B.n.every(Number.isFinite), `${n} ${l} has a broken vertex`); for (let i = 0; i < B.p.length; i += 3) assert.ok(Math.abs(B.p[i]) < w / 2 + .3 && Math.abs(B.p[i + 2]) < d / 2 + .3, `${n} level ${l} reaches off its ground`); assert.ok(B.idx.length / 3 <= (n === "beacon" /* there is only ever one */ ? [24000, 9000, 2000] : [14000, 6500, 900])[lod], `${n} level ${l} is heavy: ${B.idx.length / 3}`); if (!lod) seen.add(createHash("md5").update(JSON.stringify([B.p, B.c, B.m, B.crown3 || 0, B.sails || 0, B.rings || 0])).digest("hex")); } assert.equal(seen.size, levels.length, `${n}: two levels look the same`); }
  for (const n of Object.keys(FOOT)) for (let r = 0; r < 4; r++) assert.deepEqual(footFrom(footCode(footFor(n, r))), footFor(n, r)); });
test("a big building is saved with its ground, travels to the shared world, and never shares a tile", async () => {
  const s = phone(), a = await open(s, null), k = { ...block(a, "keep", 2500, 2500), foot: footFor("keep", 0) }; a.commit({ up: [block(a, "garden", 2502, 2501), k] }); const b = await open(s, null); assert.deepEqual(b.get(k.id).foot, [3, 3, 7, 7, 0]);
  const c = b.changeFile(); const { grow, shrink } = await import("../../pillars/mythos/fort/js/store.js"); assert.deepEqual((await grow(await shrink(c))).set.find((x) => x.type === "keep").foot, [3, 3, 7, 7, 0]); const w = fold(W, c).world, got = w.blocks.find((x) => x.type === "keep" && x.owner === "joseph"); assert.deepEqual(got.foot, k.foot); assert.deepEqual(unpack(pack(w).joseph).find((x) => x.type === "keep").foot, k.foot);
  assert.throws(() => a.commit({ up: [{ ...block(a, "keep", 2126, 2500), foot: footFor("keep", 0) }] }), /outside your land/); assert.throws(() => a.commit({ up: [{ ...block(a, "keep", 2520, 2500), foot: [0, 0, 2, 2, 0] }] }), /wrong size/);
  const over = { ...c, set: [...c.set, { ...c.set[0], id: "b-jos-x", type: "house", x: 2503, y: 2503 }] }; assert.throws(() => fold(W, over), /stands on a house/); assert.equal(tilesOf(k).length, 49); });
test("the towns grew where they stood: every big building with room has its true ground, and no piece of Sebastian's or Gemini's was moved or lost", async () => {
  const { growTowns } = await import("../../tools/mythos/grow-towns.mjs"); const big = W.blocks.filter((b) => b.foot); assert.ok(big.length >= 340, String(big.length)); for (const n of ["keep", "townhall", "theater", "barracks", "stable", "library"]) assert.ok(big.some((b) => b.type === n), n); const again = growTowns(structuredClone(W)); assert.equal(again.grown.length, 0); });
test("no face on anything is left bare: every building, every level, every part has a material on it", async () => { const { bare } = await import("../../tools/fort/bare.mjs"); assert.deepEqual(await bare(.03), []); });
test("the rods in a thatch are not charged as timber, and a round log is one piece to a builder", async () => { const { BILLS } = await import("../../pillars/mythos/fort/js/bills.js"), { Crafted } = await import("../../pillars/mythos/fort/js/crafted.js"); assert.ok(BILLS.lumber.wood[0] <= 250, String(BILLS.lumber.wood[0])); const C = new Crafted(); C.log([0, .1, 0], [1, .1, 0], .04); assert.equal(C.finish().parts.length, 1); });
