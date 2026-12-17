import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validateProposals, PROPOSED_REL, TOWN_REL } from "../../tools/registry/proposals.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const registry = read("pillars.json");

// validateProposals reads files from rootDir; give it an in-memory root by writing a scratch copy
function withDocs(mutate) {
  const dir = fs.mkdtempSync(path.join(ROOT, ".tmp-proposals-"));
  try {
    const prop = read(PROPOSED_REL), town = read(TOWN_REL);
    mutate(prop, town);
    for (const [rel, v] of [[PROPOSED_REL, prop], [TOWN_REL, town]]) {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      fs.writeFileSync(path.join(dir, rel), JSON.stringify(v));
    }
    return validateProposals({ rootDir: dir, registry });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test("accepted proposals and the town contract agree with the live registry", () => {
  assert.deepEqual(validateProposals({ rootDir: ROOT, registry }), []);
  const prop = read(PROPOSED_REL).pillars;
  const town = read(TOWN_REL);
  const live = registry.pillars.filter((p) => p.state === "live" && p.hostingType !== "desk");
  assert.equal(town.places.length, live.length + prop.length);   // every destination placed once: 38 live + 4 proposed (Calliope, Iris, Academia, Archimedes, Elysium, Dionysia, Orpheus, Aesthetica and Daedalus promoted 17 Dec)
  assert.ok(prop.some((p) => p.id === "chronicle"));
  assert.ok(!prop.some((p) => p.id === "iris") && registry.pillars.some((p) => p.id === "iris" && p.state === "live"));   // promoted 17 Dec
  assert.equal(Object.keys(town.districts).length, 7);
});

test("a proposal whose light is within 6 degrees of another place is refused (first seen as ChatGPT's Orpheus 300 vs Mythos 304; Orpheus is live since 17 Dec, so Chronicle stands in)", () => {
  const errs = withDocs((prop) => { prop.pillars.find((p) => p.id === "chronicle").visualIdentity.hue = 300; });
  assert.ok(errs.some((e) => e.includes("chronicle") && e.includes("'mythos'")), errs.join("\n"));
});

test("a protection, a route clash, or a non-proposed state is refused", () => {
  const errs = withDocs((prop) => {
    const p = prop.pillars.find((x) => x.id === "chronicle");
    p.protectionLevel = "public"; p.route = "pillars/kin/"; p.state = "live";
  });
  assert.ok(errs.some((e) => e.includes("unknown protectionLevel")));
  assert.ok(errs.some((e) => e.includes("already taken")));
  assert.ok(errs.some((e) => e.includes("state must be 'proposed'")));
});

test("the town must place every destination, keep Titan and Midas behind links, leave paused ones out and keep room to grow", () => {
  const errs = withDocs((_, town) => {
    town.places = town.places.filter((p) => p.id !== "kin");
    town.places.find((p) => p.id === "titan").entry = "door";
    town.places.push({ id: "fleet", district: "commerce", x: 0.5, y: 0.5 });
    town.reservedPlots = town.reservedPlots.filter((r) => r.district !== "arts");
    town.connections.push(["nowhere", "hub", "x"]);
  });
  for (const want of ["'kin' has no place", "'titan' must open by link only", "paused 'fleet'", "'arts' needs at least two reserved plots", "names an unknown place"]) {
    assert.ok(errs.some((e) => e.includes(want)), `${want}\n${errs.join("\n")}`);
  }
});

test("town space: no plot against a neighbour's wall (the old plot beside Privacy), nothing in the river, every building in its own quarter", () => {
  const errs = withDocs((_, town) => {
    const pv = town.places.find((p) => p.id === "privacy");
    const plot = town.reservedPlots.find((r) => r.district === "civic"); plot.x = pv.x + 0.01; plot.y = pv.y;
    Object.assign(town.places.find((p) => p.id === "atlas"), { x: 0.62, y: 0.9 });      // on the river line
    Object.assign(town.places.find((p) => p.id === "kairos"), { x: 0.3, y: 0.86 });     // a life building out in the arts quarter
    delete town.places.find((p) => p.id === "elysium").detached;                         // the island must say why it stands apart
  });
  for (const want of ["'privacy' and reserved plot", "'atlas' stands in the water", "'kairos' is nearer another district", "'elysium' is nearer another district"]) {
    assert.ok(errs.some((e) => e.includes(want)), `${want}\n${errs.join("\n")}`);
  }
});
