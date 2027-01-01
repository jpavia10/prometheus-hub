import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EARLY, veiledTown, shownInMenu } from "../../pillars/mythos/fort/js/menu.js";
import { getProvisional } from "../../pillars/mythos/fort/js/provisional-config.js";

/* Joseph fresh save, 1 Jan 2027 (fort220): easy early-game tweaks so the
   run is not wasted -- progression concealment basics, gate confirm, first
   raid pacing, HUD stamp, size-cost label. Carrier truth (foreman.js) and
   objective order (lumber -> sawmill/quarry4 -> homes) already existed. */

test("fort220: small town veils late buildings, early chains named", () => {
  const R = { free: false, folk: 9, has: { lumber: 1 } };
  assert.equal(veiledTown(R), true);
  for (const t of ["lumber", "sawmill", "quarry", "house", "farm", "granary", "barracks", "gate"])
    assert.equal(shownInMenu(R, t), true, `${t} shown early`);
  for (const t of ["magetower", "keep", "bank", "theater", "goldsmith", "observatory"])
    assert.equal(shownInMenu(R, t), false, `${t} veiled early`);
  assert.ok(EARLY.size >= 20 && EARLY.size <= 30, "early list is a basics set, not everything");
});

test("fort220: sandbox, town hall, bigger town and built types unveil", () => {
  assert.equal(veiledTown({ free: true, folk: 9, has: {} }), false, "sandbox sees all");
  assert.equal(veiledTown({ free: false, folk: 9, has: { townhall: 1 } }), false);
  assert.equal(veiledTown({ free: false, folk: 25, has: {} }), false);
  const R = { free: false, folk: 9, has: { bank: 1 } };
  assert.equal(shownInMenu(R, "bank"), true, "already built stays visible");
});

test("fort220: first raid floor is provisional 25 minutes", () => {
  assert.equal(getProvisional("raids.first_earliest_seconds"), 1500);
  const realm = readFileSync(new URL("../../pillars/mythos/fort/js/realm.js", import.meta.url), "utf8");
  assert.match(realm, /raids\.first_earliest_seconds/, "realm enforces the floor");
});

test("fort220: gate confirms on ghost, stamp in HUD, size cost labelled", () => {
  const main = readFileSync(new URL("../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8");
  assert.match(main, /piece === "gate" \|\| FOOT\[piece\]/, "gate goes through planAt ghost");
  assert.match(main, /buildStamp/, "HUD stamp fetched");
  const menu = readFileSync(new URL("../../pillars/mythos/fort/js/menu.js", import.meta.url), "utf8");
  assert.match(menu, /This size is/, "size multiple labelled");
  assert.match(menu, /As your town grows/, "veiled placeholder reveals nothing");
});
