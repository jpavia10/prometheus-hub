// Polis (22 Dec 2026): the forum's room and the fixes made with it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../../pillars/polis/app.js", import.meta.url), "utf8");
const room = readFileSync(new URL("../../pillars/polis/room.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../pillars/polis/index.html", import.meta.url), "utf8");

const src = app.match(/function busFor\(w, wasPublished\) \{[\s\S]*?\n  \}/)[0];
const busFor = new Function(src + "; return busFor;")();

test("a resolved watch comes off the shared calendar, and goes back on when it is watched again", () => {
  const w = { id: "a", due: "2027-01-15", status: "action-needed" };
  assert.equal(busFor(w, true), "publish");
  assert.equal(busFor({ ...w, status: "resolved" }, true), "unpublish");
  assert.equal(busFor({ ...w, status: "watching" }, true), "publish");
  assert.equal(busFor({ ...w, status: "resolved" }, false), null, "never published: nothing to take off");
  assert.equal(busFor({ ...w, due: "" }, false), null);
});

test("the Cycle State button keeps the calendar in step", () => {
  assert.match(app, /syncBus\(next, was\)/);
});

test("the defensible-space audit names the county's real June 1 deadline, not an invented May 15", () => {
  assert.doesNotMatch(app, /May 15/);
  assert.match(app, /June 1 clearance deadline/);
});

test("the room reads the page's own watches and is wired as a place", () => {
  assert.match(room, /P\.data\(\)\.watches/);
  assert.match(room, /"action-needed"/);
  assert.match(html, /data-place\b/);
  assert.match(html, /src="room\.js"/);
  assert.ok(html.indexOf("kit/place.js") < html.indexOf('src="room.js"'));
  assert.ok(html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'), "room.js sets the stage mount before stage.js runs");
});
