/* fort151 cheap fixes: toast layer, casualty age/role, adult age stated, caps bind */
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const J = "../../pillars/mythos/fort/js/", read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
test("toast sits above side rail and roost treats side as obstacle", () => {
  assert.match(read("pillars/mythos/fort/fort.css"), /#toast\{z-index:30\}/);
  assert.match(read("pillars/mythos/fort/js/warn.js"), /side && q\.at === "above" && hits\(side\[1\]/); /* (how it behaves: mythos-fort-notice.test.mjs) */
});
test("casualty records carry age and role; adult threshold 14 is stated on person card", async () => {
  const { ADULT } = await import(J + "villagers.js"); assert.equal(ADULT, 14);
  assert.match(read("pillars/mythos/fort/js/realm.js"), /age: who \? V\.age\(who\) : null, role: who \? V\.trade\(who\)/);
  // Fort 163 moved these details into the shared live and saved report.
  const { buildRaidReportData, renderRaidReport } = await import(J + "raid-report.js");
  const report = buildRaidReportData({}, { lost: [{ name: "Alice", age: 23, role: "Miller" }] });
  const rows = renderRaidReport((tag, attrs, ...parts) => parts.flat().join(" "), null, report);
  assert.match(rows.join(" "), /Who fell Alice Age 23 · Miller/);
  assert.match(read("pillars/mythos/fort/js/townsfolk.js"), /age < 14 \? "Child" : "Adult"/);
});
test("unfinished buildings grant no cap and production cannot exceed cap", async () => {
  const { Realm } = await import(J + "realm.js"), { footFor } = await import(J + "pieces.js");
  const B = (type, x, y) => ({ id: type + x, type, x, y, rotation: 0, level: 1, ...(footFor(type, 0) ? { foot: footFor(type, 0) } : {}) });
  const list = [B("house", 300, 300), B("warehouse", 310, 300)];
  const w = { plot: { x0: 0, y0: 0 }, town: () => list, name: () => null, get: () => [], stack: () => 1, steps: () => 0, h: () => 0, top: () => 1, wet: () => false, steep: () => false, climb: () => 0, camp: [300, 300] };
  const R = new Realm(w); R.census(); const builtCap = R.cap.wood;
  R.works[list[1].id] = { k: "build", hands: 2, eta: 5, T: 100, t: 10 }; R.census();
  assert.ok(R.cap.wood < builtCap, "warehouse under construction holds nothing yet");
  R.res.wood = R.cap.wood + 500; R.rate.wood = 100; const over = R.res.wood; R.gain(1);
  assert.ok(R.res.wood <= over, "over-cap stock never grows");
  R.res.wood = R.cap.wood - 10; R.gain(1); assert.equal(R.res.wood, R.cap.wood);
});
