import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { validateCatalog, resolve, fromRegistry, borrowable, parseRef, satisfies } from "../../kit/experience/registry.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");
const read = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const reg = read("pillars.json");
const owners = new Map([...reg.pillars.filter((p) => p.state === "live").map((p) => [p.id, "live"]), ...read("docs/pillars/proposed.json").pillars.map((p) => [p.id, "proposed"])]);
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const catalog = () => [...read("kit/experience/catalog.json").experiences, ...fromRegistry(reg)];
const pub = (id, extra = {}) => ({ id, owner: id.split("/")[0], kind: "environment", title: id, version: "1.2.3", revision: 1, lifecycle: "approved", access: "public", share: "all",
  entry: { module: "deck/views/realm.js" }, provenance: { source: "test", license: "project" }, reducedMotion: "static", ...extra });

test("the catalog on main is valid: real modules, live owners, every pillar's signature included", () => {
  const all = catalog();
  assert.deepEqual(validateCatalog(all, { owners, exists }), []);
  const local = reg.pillars.filter((p) => p.state === "live" && p.hostingType === "local");
  assert.equal(all.filter((e) => e.derived).length, local.length);
  assert.equal(all.find((e) => e.id === "kin/signature").access, "private");   // Kin's protection carries over
});

test("versions: pinned, caret and tilde ranges", () => {
  assert.deepEqual(parseRef("hub/town@^1").range, { op: "^", v: [1, null, null] });
  assert.ok(satisfies("1.4.0", { op: "^", v: [1, 2, null] }));
  assert.ok(!satisfies("2.0.0", { op: "^", v: [1, null, null] }));
  assert.ok(satisfies("1.2.9", { op: "~", v: [1, 2, null] }) && !satisfies("1.3.0", { op: "~", v: [1, 2, null] }));
  assert.ok(satisfies("1.2.3", { op: "=", v: [1, 2, 3] }) && !satisfies("1.2.4", { op: "=", v: [1, 2, 3] }));
  assert.throws(() => parseRef("../etc"), /Invalid/);
});

test("a borrower gets the owner's view and dependencies in load order, never a copy", () => {
  const all = catalog();
  const r = resolve(all, "hub/town@^1", { pillar: "odyssey" });
  assert.deepEqual([...r.load], ["hub/town-sound", "hub/town"]);
  assert.equal(resolve(all, "athenaeum/night-sky", { pillar: "observatory" }).view.mode, "backdrop");
  assert.throws(() => resolve(all, "athenaeum/night-sky", { pillar: "garage" }), /not granted/);
  assert.match(resolve([pub("hub/old", { lifecycle: "deprecated", replacedBy: "hub/town" })], "hub/old", { pillar: "hearth" }).warnings[0], /deprecated.*hub\/town/);
  assert.throws(() => resolve(all, "hub/town@^2", { pillar: "odyssey" }), /does not satisfy/);
});

test("private experiences stay inside their owner", () => {
  const all = catalog();
  assert.equal(resolve(all, "kin/signature", { pillar: "kin" }).owner, "kin");
  assert.throws(() => resolve(all, "kin/signature", { pillar: "chronicle" }), /private to kin/);
  assert.ok(!borrowable(all, "chronicle").some((e) => e.owner === "kin"));
  const errs = validateCatalog([pub("kin/tree", { access: "private", share: "all", assets: ["x"], views: { chronicle: { mode: "inset" } } })], { owners, exists });
  for (const want of ["shared with its owner only", "cannot name public media", "cannot grant a view"]) assert.ok(errs.some((e) => e.includes(want)), want);
});

test("bad catalogs are refused: wrong owner, proposed owner approving, missing or cyclic dependency, retired without a successor", () => {
  const withProposed = new Map([...owners, ["loom", "proposed"]]);
  const errs = validateCatalog([
    { ...pub("hub/a"), owner: "garage" },
    pub("loom/reel"),                                                   // a synthetic proposed owner (every 17 Dec proposal is live now)
    pub("hub/b", { dependencies: ["hub/c"] }), pub("hub/c", { dependencies: ["hub/b"] }),
    pub("hub/d", { dependencies: ["hub/missing"] }),
    pub("hub/e", { lifecycle: "retired" }),
    pub("nobody/x"),
    pub("hub/f", { entry: { module: "../outside.js" } }),
    pub("hub/g", { entry: { module: "deck/not-there.js" } }),
  ], { owners: withProposed, exists });
  for (const want of ["does not match its id", "only proposed", "cycle", "missing 'hub/missing'", "replacedBy", "not a live or proposed", "relative .js path", "does not exist"]) {
    assert.ok(errs.some((e) => e.includes(want)), `${want}\n${errs.join("\n")}`);
  }
  const lab = [pub("loom/reel", { lifecycle: "draft" })];
  assert.deepEqual(validateCatalog(lab, { owners: withProposed, exists }), []);
  assert.throws(() => resolve(lab, "loom/reel", { pillar: "hub" }), /draft/);
  assert.equal(resolve(lab, "loom/reel", { pillar: "hub", lab: true }).id, "loom/reel");
});
