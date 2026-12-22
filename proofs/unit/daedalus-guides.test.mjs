// Daedalus's guides and upkeep: every guide leads somewhere from every button and always has a point to stop; every interval has its source;
// what is due follows from the dates; and none of it asks for, or would be refused as, a password.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const rq = createRequire(import.meta.url), G = rq("../../pillars/daedalus/guides.js"), U = rq("../../pillars/daedalus/upkeep.js"), D = new URL("../../pillars/daedalus/", import.meta.url);

test("at least twelve guides, each whole", () => {
  assert.ok(G.length >= 12); assert.equal(new Set(G.map((g) => g.id)).size, G.length);
  for (const g of G) { assert.ok(g.title && g.sub && g.steps.length >= 4, g.id); assert.ok(g.steps.some((s) => s.stop), g.id + " never stops"); for (const s of g.steps) { assert.ok(s.h.length < 72 && s.p.length > 10 && s.p.length < 300, `${g.id}: ${s.h}`); assert.ok(!/—|password:|pin:/i.test(s.h + s.p), g.id); if (s.wait) assert.ok(s.wait.s >= 30 && s.wait.t, g.id); } for (const [t, u] of g.src) assert.ok(t && /^https:\/\//.test(u), g.id); assert.ok(fs.existsSync(new URL(`thumbs/${g.id}.webp`, D)), g.id + " has no picture"); }
});
test("every button leads to a step that exists, every step can be reached, and every path ends", () => {
  const ids = new Set(G.map((g) => g.id));
  for (const g of G) {
    const at = new Map(g.steps.map((s, i) => [s.id, i])), out = (i) => { const s = g.steps[i], o = []; if (s.pick) for (const [, to] of s.pick) { if (to.startsWith("guide:")) { assert.ok(ids.has(to.slice(6)), `${g.id}: ${to}`); o.push("away"); } else if (to === "next") o.push(i + 1); else if (to === "fixed" || to === "stop") o.push("end"); else { assert.ok(at.has(to), `${g.id}: no step ${to}`); o.push(at.get(to)); } } else if (s.stop) o.push("end"); else if (s.to) { assert.ok(at.has(s.to), `${g.id}: no step ${s.to}`); o.push(at.get(s.to)); } else o.push(i + 1); return o; };
    const seen = new Set(), walk = (i) => { if (typeof i !== "number" || seen.has(i)) return; assert.ok(i < g.steps.length, g.id + " runs off its end"); seen.add(i); out(i).forEach(walk); }; walk(0); assert.equal(seen.size, g.steps.length, `${g.id}: some steps can't be reached: ${g.steps.filter((_, i) => !seen.has(i)).map((s) => s.h)}`);
  }
});
test("the dangerous ones say so: carbon monoxide, burning, springs, batteries", () => {
  const all = (id) => G.find((g) => g.id === id).steps.map((s) => s.h + " " + s.p).join(" ");
  assert.match(all("sounding"), /fresh air.*911/s); assert.match(all("breaker"), /burning smell.*electrician/s); assert.match(all("garage"), /springs.*Call a garage door company/s); assert.match(all("battery"), /911/); assert.match(all("power"), /20 feet/); assert.match(all("wet"), /No rice/);
});
test("upkeep: every job has steps, an interval and where it comes from", () => {
  assert.ok(U.LIST.length >= 6); const ids = new Set(G.map((g) => g.id));
  for (const j of U.LIST) { assert.ok(j.how.length >= 3 && j.every >= 7 && j.often && j.mins > 0, j.id); assert.ok(j.src && j.src.says && /^https:\/\//.test(j.src.href), j.id); if (j.guide) assert.ok(ids.has(j.guide), j.id); assert.ok(fs.existsSync(new URL(`thumbs/up-${j.id}.webp`, D)), j.id + " has no picture"); }
});
test("what is due follows from when it was done; never done is not late", () => {
  const t = "2026-12-21"; assert.ok(U.state({}, t).every((j) => j.state === "new")); assert.equal(U.pick({}, t).id, U.LIST[0].id);
  let log = U.mark({}, "alarms", "2026-11-21"); assert.equal(U.state(log, t).find((j) => j.id === "alarms").next, "2026-12-21"); assert.equal(U.pick(log, t).id, "alarms"); log = U.mark(log, "alarms", t); assert.equal(U.state(log, t).find((j) => j.id === "alarms").state, "fine"); assert.equal(U.pick(log, t).id, U.LIST[1].id);
  assert.deepEqual(U.mark(log, "alarms", t), log, "twice in a day is once"); assert.deepEqual(U.unmark(log, "alarms", t).alarms, ["2026-11-21"]); assert.deepEqual(U.mark({}, "nonsense", t), {}); assert.equal(U.state({ dryer: ["2026-01-01"] }, "2026-12-27").find((j) => j.id === "dryer").state, "soon");
  const all = Object.fromEntries(U.LIST.map((j) => [j.id, [t]])); assert.equal(U.pick(all, t), null);
});
