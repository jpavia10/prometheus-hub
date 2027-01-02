import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { claimTown } from "../../pillars/mythos/fort/js/store.js";
import { OpeningFoundingController } from "../../pillars/mythos/fort/js/opening-founding.js";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("PR43 #1/#6: claimTown fails fast on hung duplicate tab and releases on beforeunload + pagehide", async () => {
  const listeners = new Map();
  const page = {
    location: { reload() {} },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
  };
  const hungLocks = {
    request(_name, opts, cb) {
      if (opts && opts.ifAvailable) return Promise.resolve(cb(null));
      return new Promise(() => {});
    },
  };
  const t0 = Date.now();
  const held = await claimTown(hungLocks, page, { attempts: 3, retryMs: 10, timeoutMs: 25 });
  const elapsed = Date.now() - t0;
  assert.equal(held, false);
  assert.ok(elapsed < 500, `claimTown should fail fast (<500ms), took ${elapsed}ms`);

  let released = false;
  const freeLocks = {
    request(_name, _opts, cb) {
      return Promise.resolve(cb({ name: "prometheus.mythos.fort.writer" })).then(() => {
        released = true;
      });
    },
  };
  const ok = await claimTown(freeLocks, page, { attempts: 2, retryMs: 10, timeoutMs: 50 });
  assert.equal(ok, true);
  assert.ok(listeners.has("beforeunload"), "beforeunload lock release registered");
  assert.ok(listeners.has("pagehide"), "pagehide lock release registered");
  listeners.get("pagehide")();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(released, true, "pagehide must release held town lock");
});

test("PR43 #2: Clear-land bounds cloud.push and fort-live-ui persists arrival phase transitions", () => {
  const mainSrc = read("pillars/mythos/fort/js/main.js");
  assert.match(mainSrc, /Promise\.race\(\[cloud\.push\(\),\s*new Promise\(\(r\)\s*=>\s*setTimeout\(r,\s*3000\)\)\]\)/);
  const uiSrc = read("pillars/mythos/fort/js/fort-live-ui.js");
  assert.match(uiSrc, /if \(prevPhase && prevPhase !== phase\) C\.keep\?\.\(\);/);
});

test("PR43 #3/#35: SW fort241-load1 delays module revalidation 20s and boot watchdog surfaces Retry", () => {
  const swSrc = read("sw.js");
  assert.match(swSrc, /20000/, "SW delays module revalidation on cache hit");
  assert.match(swSrc, /3500/, "SW races network against 3.5s cache fallback");
  const html = read("pillars/mythos/fort/index.html");
  assert.match(html, /__fortReady/, "boot watchdog checks __fortReady");
  assert.match(html, /30000/, "boot watchdog fires at 30s");
});

test("PR43 #5: portrait fitZoom enforces terrain-filling floor to prevent white-void opening", () => {
  const mainSrc = read("pillars/mythos/fort/js/main.js");
  assert.match(mainSrc, /floor\s*=\s*innerHeight\s*>\s*innerWidth\s*\?\s*innerHeight\s*\/\s*\(4600\s*\*\s*\(S\.sp\s*\|\|\s*\.5\)\)\s*:\s*0/);
  assert.match(mainSrc, /Math\.max\(Z\.min,\s*floor,/);
});

test("PR43 #7: Sawmill blocked until Lumber Camp is built (in-progress works excluded)", () => {
  const ctrl = new OpeningFoundingController();
  ctrl.phase = "camp_complete";
  const res = ctrl.canPlaceBuilding("sawmill", {});
  assert.equal(res.allowed, false);
  assert.match(res.reason, /Finish building the Lumber Camp before placing the Sawmill/);

  assert.equal(ctrl.canPlaceBuilding("sawmill", { lumber: 1 }).allowed, true);

  const mainSrc = read("pillars/mythos/fort/js/main.js");
  assert.match(mainSrc, /for\(const b of W\.towns\.joseph\) if \(!C\.R\.works \|\| !C\.R\.works\[b\.id\]\) built\[b\.type\]=/);
});

test("PR43 #31: spareWagonsChoice persists across toJSON/fromJSON and suppresses re-offer", () => {
  const ctrl = new OpeningFoundingController();
  ctrl.phase = "camp_complete";
  assert.equal(ctrl.keepSpareWagons().choice, "kept");
  const restored = OpeningFoundingController.fromJSON(ctrl.toJSON());
  assert.equal(restored.spareWagonsChoice, "kept");
  assert.equal(restored.hasSpareWagonsOffer(), false);
});

test("PR43 #32/#36: front-door buttons never start opacity:0 and Continue skips opening film", () => {
  const fdSrc = read("pillars/mythos/fort/js/front-door.js");
  assert.doesNotMatch(fdSrc, /@keyframes door\{from\{opacity:0/);
  assert.match(fdSrc, /@keyframes door\{from\{opacity:1/);
  assert.match(fdSrc, /Continue/, "front-door has Continue action");
});
