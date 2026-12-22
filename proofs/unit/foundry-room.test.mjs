// Foundry (22 Dec 2026): a build started by mistake can be taken back; the workshop room draws the real sketch on the painted sheet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../../pillars/foundry/app.js", import.meta.url), "utf8");
const room = readFileSync(new URL("../../pillars/foundry/room.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../pillars/foundry/index.html", import.meta.url), "utf8");

test("starting a build offers Undo, and every build card can take it off the bench", () => {
  assert.match(app, /remember\(`Started: \$\{p\.title\} is on the bench, at \$\{STAGES\[1\]\}[^`]*`, \(\) => shelve\(p, false, true\), p\.id\)/);
  assert.match(app, /toast\("On the bench", 6000, m\.undo\)/);
  assert.match(app, /"data-action": "shelve", onclick: \(\) => shelve\(p\) \}, "Off the bench"\)/);
});

test("taking a build off the bench removes it and its Athenaeum link, and Undo puts both back with the same id", () => {
  const src = app.match(/const unlinkAthenaeum = [\s\S]*?\n  const startBuild/)[0].replace(/\n  const startBuild$/, "");
  const rows = [{ id: "p1", title: "Self-expanding conveyor", ideaId: "i1", parts: [{ name: "belt" }], stage: 2 }];
  const links = [{ id: "L1", kind: "builds-from", fromId: "i1", toId: "p1" }];
  const S = { remove: (k, id) => { const i = rows.findIndex((r) => r.id === id); rows.splice(i, 1); }, add: (k, r) => { const x = { id: "p2", ...r }; rows.push(x); return x; }, list: () => rows.slice() };
  const remember = (text, fn) => { let used = false; return { text, undo: () => { if (used) return; used = true; fn(); } }; };
  let undo = null, relinked = null;
  const window = { PLinks: { forRecord: () => links.slice(), unlink: (id) => { const i = links.findIndex((l) => l.id === id); links.splice(i, 1); } } };
  const shelve = new Function("S", "window", "PLinks", "paint", "toast", "confirm", "linkFromAthenaeum", "remember", "poke", src + "; return shelve;")(
    S, window, window.PLinks, () => {}, (m, ms, u) => { undo = u; }, () => true, (i, p, t) => { relinked = [i, p, t]; }, remember, () => {});
  shelve(rows[0]);
  assert.equal(rows.length, 0); assert.equal(links.length, 0);
  undo(); undo();   // a second tap (toast and the room's line share one Undo) does nothing
  assert.equal(rows.length, 1); assert.equal(rows[0].title, "Self-expanding conveyor"); assert.deepEqual(rows[0].parts, [{ name: "belt" }]);
  assert.equal(rows[0].id, "p1");
  assert.deepEqual(relinked, ["i1", "p1", "Self-expanding conveyor"]);
});

test("the room draws the invention's own sketch onto the painted sheet and is wired as a place", () => {
  assert.match(room, /FOUNDRY_DWG\.forTitle\(X\.it\.t\)/);
  assert.match(room, /function onSheet\(q, x, y\)/);
  assert.match(html, /data-place\b/);
  assert.ok(html.indexOf("kit/place.js") < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
});

test("starting a build keeps the drafting table on it", async () => {
  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("../../pillars/foundry/app.js", import.meta.url), "utf8");
  assert.match(app, /startBuild\(i, next, true\); const ix = table\(\)\.findIndex\(\(x\) => x\.project && x\.project\.ideaId === id\); if \(ix >= 0\) focus\(ix, true\);/);
});

test("the example set's placeholder notes are never shown as his words", async () => {
  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("../../pillars/foundry/app.js", import.meta.url), "utf8");
  const room = readFileSync(new URL("../../pillars/foundry/room.js", import.meta.url), "utf8");
  assert.match(app, /!\/\^Example note\\b\/\.test\(i\.body\)/);
  assert.match(room, /\/\^Example note\\b\/\.test\(String\(i\.body/);
});
