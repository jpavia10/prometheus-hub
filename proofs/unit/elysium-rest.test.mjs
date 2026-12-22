// A rest's breath: four seconds in, six out, smooth at both ends; every mix is made of sounds that exist and stays gentle; every picture named is here.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const R = createRequire(import.meta.url)("../../pillars/elysium/retreat.js"), js = fs.readFileSync(new URL("../../pillars/elysium/rest.js", import.meta.url), "utf8");
test("the breath rises for four seconds and falls for six, with no jump", () => {
  const f = new Function("return " + /A\.breathAt = (\(t\) => \{[^\n]+\});/.exec(js)[1].replace(/IN \+ OUT/g, "10").replace(/\bIN\b/g, "4").replace(/\bOUT\b/g, "6"))(); assert.ok(f(0) < 0.001); assert.ok(Math.abs(f(4) - 1) < 0.001); assert.ok(f(9.99) < 0.01);
  for (let t = 0, p = f(0); t < 30; t += 0.05) { const v = f(t); assert.ok(Math.abs(v - p) < 0.045, "jump at " + t); p = v; }
});
test("mixes use real loops at gentle levels, and each has its recording and picture", () => {
  assert.ok(R.MIXES.length >= 8); const ids = new Set(R.SOUNDS.map((s) => s.id));
  for (const m of R.MIXES) for (const [k, v] of Object.entries(m.layers)) { assert.ok(ids.has(k), m.id + " " + k); assert.ok(v > 0 && v <= 0.6, m.id + " " + k); }
  for (const s of R.SOUNDS) for (const e of ["webm", "m4a"]) assert.ok(fs.existsSync(new URL(`../../audio/town/${s.id}.${e}`, import.meta.url)), s.id + "." + e);
  const art = new Function("return " + /const MIXART = (\{[^}]+\})/.exec(js)[1])(); for (const m of R.MIXES) assert.ok(fs.existsSync(new URL(`../../pillars/elysium/thumbs/${art[m.id]}.webp`, import.meta.url)), m.id);
  for (const v of R.VIEWS) assert.ok(fs.existsSync(new URL(`../../pillars/elysium/thumbs/${v.id}.webp`, import.meta.url)), v.id);
});
