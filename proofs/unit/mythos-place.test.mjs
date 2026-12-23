// Mythos as a place (22 Dec 2026): the two games are the first two things after the painting, in the page itself; the desk's tools keep
// their ids and addresses; the scene's pieces are inside its picture and the painting; the doors say when, never anything else.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
const at = (f) => new URL("../../pillars/mythos/" + f, import.meta.url), read = (f) => readFileSync(at(f), "utf8");
const page = read("index.html"), room = read("room.js"), scene = read("scene.js"), app = read("app.js");

test("the doors: the Fort, then Highwater, straight after the painting, there without any script", () => {
  const body = page.slice(page.indexOf("<body")), slot = body.indexOf("data-stage-slot"), hw = body.indexOf('<a class="my-fort" href="highwater/"'), fort = body.indexOf('<a class="my-fort" href="fort/"'), shelves = body.indexOf("data-place-shelves"), app0 = body.indexOf('<main id="app"');
  assert.ok(slot > 0 && slot < fort && fort < hw && hw < shelves && shelves < app0, [slot, hw, fort, shelves, app0].join());
  for (const d of ["highwater", "fort"]) { assert.ok(body.includes(`<img src="${d}/door.webp" width="1200" height="675"`)); assert.ok(existsSync(at(d + "/door.webp"))); assert.ok(existsSync(at(d + "/index.html"))); }
  assert.match(page.slice(0, page.indexOf("<body")), /location\.hash==="#fort"\)location\.replace\("fort\/"\)/);
  assert.equal((body.match(/class="place-go"/g) || []).length, 2);
});
test("the desk keeps its tools: tabs, panes, forms, the table's address", () => {
  for (const t of ["lore", "arcs", "motifs", "table"]) { assert.ok(app.includes(`data-tab="${t}"`), t); assert.ok(app.includes(`id="my-pane-${t}"`), t); }
  for (const id of ["my-search", "my-files", "my-eform", "my-bform", "my-mform", "my-entries", "my-beats", "my-motifs", "my-graph", "my-arc", "my-studio-v2"]) assert.ok(app.includes(id), id); assert.match(app, /location\.hash === "#table"/);
  for (const f of ["draft.js", "archive.js", "table-engine.js", "table-stage.js", "table-teller.js", "table-genesis.js", "table.js"]) assert.ok(page.includes(`src="${f}"`), f);
});
test("the scene's pieces lie inside desk.webp and the painting, and every candle, rock and picture is where the painter left room", () => {
  const g = { window: {}, document: {}, Image: class { set src(v) {} }, addEventListener() {}, matchMedia: () => ({ matches: false }) }; g.window.PK = { leaf() {}, ink: {} }; g.window.window = g.window; vm.runInNewContext(scene, g); const X = g.window.MYTHOS_SCENE;
  const AT = Object.values(vm.runInNewContext("(" + scene.match(/const AT = (\{[\s\S]*?\});/)[1] + ")")); const b = readFileSync(at("desk.webp")), i = b.indexOf("VP8X"), W = 1 + b.readUIntLE(i + 12, 3), H = 1 + b.readUIntLE(i + 15, 3);
  assert.equal(AT.length, 12); for (const [x, y, w, h, px, py] of AT) { assert.ok(x >= 0 && y >= 0 && x + w <= W && y + h <= H, [x, y, w, h].join()); assert.ok(px >= 0 && py >= 0 && px + w <= 1080 && py + h <= 1935); }
  assert.equal(X.candles.length, 6); assert.equal(X.rocks.length, 3); assert.equal(X.strings.length, 6); assert.equal(X.doors.map((d) => d.id).join(), "highwater,fort"); assert.ok(X.candles.every((c) => c.on)); assert.equal(X.raised, false);
});
test("the room reads when a game was last saved and nothing else, and writes nothing", () => {
  const s = room.replace(/\/\*[\s\S]*?\*\//g, ""); assert.doesNotMatch(s, /setItem|removeItem|S\.set|indexedDB|fetch\(/); assert.equal((s.match(/localStorage\.getItem/g) || []).length, 2);
  const ago = vm.runInNewContext("(" + room.match(/function ago\(ms\) \{[^\n]*\}/)[0] + ")"), day = 864e5; assert.equal(ago(Date.now()), "today"); assert.equal(ago(Date.now() - day), "yesterday"); assert.equal(ago(Date.now() - 3 * day), "3 days ago"); assert.match(ago(Date.now() - 40 * day), /^on [A-Z]/); for (const bad of [0, NaN, undefined, null, -5, Date.now() + 5 * day]) assert.equal(ago(bad), null, String(bad));
  const refs = ["research-r6.js", "research-r7.js", "research-r11.js"].map(read).join("\n"); for (const m of room.match(/const READ = \{([\s\S]*?)\};/)[1].matchAll(/"([\w-]+)": \[/g)) assert.ok(refs.includes(`id: "${m[1]}"`), m[1]);
});
