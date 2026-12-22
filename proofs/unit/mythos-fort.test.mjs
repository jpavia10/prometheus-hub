/* The Fort (Mythos): the shared world is legal and packed, the towns that were here before are untouched, every piece is modelled,
   and Joseph's saves survive what a phone can do to them. Synthetic saves only. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { TYPES, CATS, isBuilding, isSurface } from "../../pillars/mythos/fort/js/pieces.js";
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
test("Sebastian's and Gemini's towns are exactly as they were handed over", () => {
  /* taken from the phase-1 zip of 21 Dec 2026 before anything was changed; a town changes only through its own change file, which updates its line here */
  assert.equal(W.blocks.filter((b) => b.owner === "sebastian").length, 5450);
  assert.equal(W.blocks.filter((b) => b.owner === "gemini").length, 6997);
  assert.equal(digest("sebastian"), "88ce1001ce99b1e24813cebcce87c617bf600f884304d6ba7c26587dbd0c78c9");
  assert.equal(digest("gemini"), "63a92a6521a0e487a540ada85de4ddba15deed3de37afbd6cb0939fb288c916a");
});
test("Joseph's land is his: no AI block or hill touches it", () => {
  for (const b of W.blocks) if (b.owner !== "joseph") assert.ok(!(Math.abs(b.x - 2500) <= 375 && Math.abs(b.y - 2500) <= 375), b.id);
  assert.ok(!(W.landforms || []).some((f) => f.owner === "joseph")); for (const b of W.blocks) if (b.owner === "claude" || b.owner === "joseph") assert.equal(b.placed_by, b.owner);
});
test("every piece has a category, a model at all five levels, and a place in the validator", () => {
  const py = new Set([.../TYPES = \{([\s\S]*?)\n\}/.exec(read("pillars/mythos/fort/world/validate_world.py"))[1].matchAll(/"([a-z]+)"/g)].map((m) => m[1])); assert.deepEqual([...py].sort(), Object.keys(TYPES).sort()); assert.equal(Object.keys(TYPES).length, 85);
  for (const [n, t] of Object.entries(TYPES)) { assert.ok(CATS.includes(t.cat), n); assert.ok(isSurface(n) || t.flora || t.link || n === "stairs" || MODELS[n], `${n} has no model`); }
  for (const n of Object.keys(TYPES).filter(isBuilding).filter((n) => MODELS[n])) { const seen = new Set(); for (let l = 1; l <= 5; l++) for (const lod of [0, 1, 2]) { const B = new Mesh(lod); MODELS[n](B, l); assert.ok(B.idx.length > 0, `${n} ${l}`); assert.ok(B.p.every(Number.isFinite) && B.n.every(Number.isFinite) && B.u.every(Number.isFinite), `${n} level ${l} has a broken vertex`); if (!lod) seen.add(createHash("md5").update(JSON.stringify([B.p, B.c, B.m])).digest("hex")); } assert.equal(seen.size, 5, `${n}: two levels look the same`); }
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
  const js = ["main", "store", "world", "scene", "land"].map((f) => read(`pillars/mythos/fort/js/${f}.js`)).join("\n"); assert.ok(!/ghp_|github_pat_|Bearer |api\.github\.com|XMLHttpRequest|sendBeacon|WebSocket/.test(js)); assert.deepEqual([...js.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => new URL(m[0]).host).filter((h) => h !== "www.w3.org"), ["github.com"], "the only address is the GitHub request he opens himself"); const bus = read("kit/bus.js"); const f = new Function(bus.match(/const PROTECTED_TOKENS[\s\S]*?function isBackupKey\(k\) \{[\s\S]*?\n  \}/)[0] + "\nreturn isBackupKey;")(); assert.ok(f(KEY));
});
test("no part laid over and over is heavy enough to slow a phone", async () => {
  const { PARTS } = await import("../../pillars/mythos/fort/js/models.js"), { Mesh } = await import("../../pillars/mythos/fort/js/build.js"); const once = new Set(["rings", "wheel", "sails", "towerCap", "gateCap"]); /* one to a building, tower or gate */
  for (const [name, draw] of Object.entries(PARTS)) { if (once.has(name)) continue; for (let l = 1; l <= 5; l++) { const m = new Mesh(0); draw(m, l); assert.ok(m.idx.length / 3 <= 400, `${name} ${l}: ${m.idx.length / 3} triangles`); } }
});
test("nothing is drawn as a ghost by accident: a bare Vector4 has w = 1, which mixes every building with black", () => { assert.ok(!/new THREE\.Vector4\(\)/.test(read("pillars/mythos/fort/js/scene.js"))); });
test("the city's own search knows the Fort by name and goes straight there", () => { const v = read("city-atlas/viewer.js"); assert.match(v, /\['fort','castle','island'\][^\n]*location\.assign\('pillars\/mythos\/fort\/'\)/); });
