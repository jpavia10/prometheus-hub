// Agora (22 Dec 2026): the packing room never marks a box sold or shipped on a tap.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const room = readFileSync(new URL("../../pillars/selling/room.js", import.meta.url), "utf8");

test("a tap on a box only picks it", () => {
  assert.match(room, /if \(h\.item\) return choose\(h\.item\.id, S\);/);
  assert.doesNotMatch(room, /sel === h\.item\.id\) return go\(/);
});
