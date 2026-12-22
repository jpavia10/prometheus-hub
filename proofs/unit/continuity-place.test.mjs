// Continuity as a place (22 Dec 2026): the painted canister knows only whether there is a vault and whether it is open; the page moves
// the vault's own controls and never touches what is inside; each beam and each shelf item points at something real.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
const read = (f) => readFileSync(new URL("../../pillars/continuity/" + f, import.meta.url), "utf8");
const scene = read("scene.js"), room = read("room.js"), page = read("index.html"), app = read("app.js");
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");

test("the scene draws from three states only: no vault contents, size, date, list or readiness", () => {
  const s = code(scene);
  assert.doesNotMatch(s, /localStorage\.(?!getItem\("prom\.deck\.sound"\))/);
  assert.doesNotMatch(s, /sections|pct|updatedAt|\.ct\b|\.salt|\.iv\b|co-plain|vaultPrev|decryptVault|encryptText/);
  assert.deepEqual([...s.matchAll(/C\.(\w+)/g)].map((m) => m[1]), ["data"], "one question is asked of the vault");
  assert.match(s, /return d && d\.unlocked \? "open" : d && d\.vault \? "sealed" : "empty";/);
});

test("the room moves the vault's controls and adds no way round them", () => {
  const s = code(room);
  assert.doesNotMatch(s, /decryptVault|encryptText|crypto\.subtle|prometheus\.continuity\.vault|localStorage|sessionStorage|fetch\(/);
  assert.doesNotMatch(s, /console\.|document\.title|history\.|location\.hash\s*=/, "nothing written where words could leak");
  for (const id of ["co-vstate", "co-unlock-form", "co-pass", "co-plain", "co-btn-seal", "co-btn-lock", "co-btn-unlock", "co-btn-dl", "co-btn-load", "co-btn-prev", "co-envelope", "co-meter", "co-print", "co-drill", "co-sform"]) assert.ok(app.includes(`id="${id}"`), id);
  assert.match(s, /pagehide/); assert.match(s, /visibilitychange/);
});

test("beams: thirteen, each from the plinth to the canister, inside the painting", () => {
  const g = { window: {}, document: {}, Image: class { set src(v) {} }, localStorage: { getItem: () => null } };
  g.window.PK = { leaf() {}, ink: {} }; g.window.CONTINUITY = { data: () => ({}) }; vm.runInNewContext(scene, g);
  const b = g.window.CONTINUITY_SCENE.beams; assert.equal(b.length, 13);
  for (const x of b) { assert.ok(x.a[1] > x.b[1], "the floor end is lower"); assert.ok(x.a[1] >= 1100 && x.a[1] <= 1140); assert.ok(x.b[0] >= 420 && x.b[0] <= 665); assert.ok(x.midi >= 48 && x.midi <= 84); assert.ok(x.lean < -20 && x.lean > -160, "parted beams stand up and out"); }
  assert.equal(new Set(b.map((x) => x.i)).size, 13);
});

test("shelves: every company and every source is on the page, and the files are there", () => {
  const g = { window: {} }; vm.runInNewContext(read("legacy-policies.js"), g); const have = new Set(g.window.CONTINUITY_POLICIES.map((r) => r.n));
  const picks = [...room.match(/const PICKS = (\[\[[\s\S]*?\]\]);/)[1].matchAll(/\[(\d+), "/g)].map((m) => +m[1]); assert.ok(picks.length >= 8); for (const n of picks) assert.ok(have.has(n), "service " + n);
  const all = ["research-r6.js", "research-r7.js", "research-r11.js", "small-estate.js"].map(read).join("\n"); for (const m of room.match(/const READ = \{([\s\S]*?)\};/)[1].matchAll(/"([\w-]+)": \[/g)) assert.ok(all.includes(`id: "${m[1]}"`), m[1]);
  for (const f of ["unlit.webp", "shelf.webp", "scene.js", "room.js"]) assert.ok(existsSync(new URL("../../pillars/continuity/" + f, import.meta.url)), f);
  assert.ok(page.indexOf("scene.js") < page.indexOf("room.js") && page.indexOf("app.js") < page.indexOf("scene.js"));
});

test("what the page says about the vault is what the code does", () => {
  const open = app.match(/banner\.textContent = `(Read it[^`]*)`/)[1], empty = app.match(/"(Nothing is kept until[^"]*)"/)[1];
  assert.match(open, /five minutes without a tap or a key/); assert.match(app, /idleTimer = setTimeout\(scrubPlaintextRam, 5 \* 60 \* 1000\)/); assert.match(app, /\["pointerdown", "keydown", "input"\]\.forEach\(\(ev\) => document\.addEventListener\(ev, armIdleZeroizer/);
  assert.match(open, /as soon as you leave this page/); assert.match(app, /if \(document\.hidden\) scrubPlaintextRam\(\)/); assert.match(app, /addEventListener\("pagehide", scrubPlaintextRam\)/);
  assert.match(open, /not sealed are lost when it locks/); assert.match(empty, /cleared if you leave this page or stop for five minutes/); assert.match(app, /function lockVault\(message\) \{[\s\S]{0,220}\$\("#co-plain"\)\.value = "";[\s\S]{0,80}\.pass\.value = "";/);
  assert.match(room, /What it replaces is kept, still locked, until the next change/); assert.match(app, /if\(current\)change\.vaultPrev=recovery\(current\)/); assert.match(app, /if\(cur\)change\.vaultPrev=recovery\(cur\)/);
  assert.doesNotMatch(app + room + page, /never saved anywhere|only way back/);
  assert.doesNotMatch(app.replace(/\/\*[\s\S]*?\*\//g, ""), /setItem\([^)]*pass/i);
});
