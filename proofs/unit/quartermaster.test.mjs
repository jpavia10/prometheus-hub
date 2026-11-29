import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");

function loadQmCalc() {
  const sandbox = { globalThis: {} };
  sandbox.globalThis.globalThis = sandbox.globalThis;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "pillars/quartermaster/calc.js"), "utf8"), sandbox);
  return sandbox.globalThis.QM_CALC;
}

test("QM_CALC.evaluateRun computes exact pass fuel, wear, shipping break-even, and piggyback savings", () => {
  const C = loadQmCalc();
  assert.ok(C && Array.isArray(C.CORRIDORS) && C.CORRIDORS.length === 5);

  // Solo 84-mile Bakersfield run @ 36 MPG, $4.85/gal, $0.14/mi wear = $11.32 fuel + $11.76 wear = $23.08
  const solo = C.evaluateRun({ corridorId: "bakersfield", mpg: 36, gasPrice: 4.85, wearPerMile: 0.14, shippingFee: 12.99, stopCount: 1, piggybackTrip: false });
  assert.equal(solo.miles, 84);
  assert.equal(solo.tripCost, 23.08);
  assert.equal(solo.recommendation, "ship"); // $12.99 shipping < $23.08 solo drive

  // Bundled 4-stop run vs $35 freight shipping -> driving wins and saves 3 repeat mountain trips
  const bundled = C.evaluateRun({ corridorId: "bakersfield", mpg: 36, gasPrice: 4.85, wearPerMile: 0.14, shippingFee: 35, stopCount: 4, piggybackTrip: false });
  assert.equal(bundled.recommendation, "drive");
  assert.ok(bundled.bundleSavings > 69);

  // Piggybacking on an existing Odyssey valley drive cuts detour to 6 miles -> driving wins easily
  const piggy = C.evaluateRun({ corridorId: "bakersfield", mpg: 36, gasPrice: 4.85, wearPerMile: 0.14, shippingFee: 12.99, stopCount: 1, piggybackTrip: true });
  assert.equal(piggy.miles, 6);
  assert.equal(piggy.recommendation, "drive");
});

test("QM_CALC.loggedMpgFromFills, parDeficits, and agoraPackagingCheck handle real & edge inputs", () => {
  const C = loadQmCalc();
  assert.equal(C.loggedMpgFromFills([]), null);
  const mpg = C.loggedMpgFromFills([
    { odometer: 10000, gallons: 10 },
    { odometer: 10360, gallons: 10 },
  ]);
  assert.equal(mpg, 36);

  const defs = C.parDeficits([
    { id: "a", name: "Mailers", onHand: 5, par: 20 },
    { id: "b", name: "Tape", onHand: 4, par: 4 },
  ]);
  assert.equal(defs.length, 1);
  assert.equal(defs[0].deficit, 15);

  const pkg = C.agoraPackagingCheck(
    [{ id: "1", status: "listed" }, { id: "2", status: "listed" }, { id: "3", status: "sold" }],
    [{ name: "Poly Mailers", category: "shipping", onHand: 1 }]
  );
  assert.equal(pkg.activeListings, 2);
  assert.equal(pkg.shippingUnitsOnHand, 1);
  assert.equal(pkg.shortfall, 1);
});

test("Quartermaster world paintings, PKAudio, and Drive reference modules exist on disk", () => {
  for (const rel of [
    "art/worlds/world_quartermaster.webp",
    "art/worlds/world_quartermaster_depth.webp",
    "art/worlds/world_quartermaster_lights.webp",
    "kit/audio.js",
    "pillars/garage/lights-ref.js",
    "pillars/hearth/deck-ref.js",
    "pillars/bastion/evac-ref.js",
    "pillars/privacy/s24-ref.js",
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing ${rel}`);
  }
});
