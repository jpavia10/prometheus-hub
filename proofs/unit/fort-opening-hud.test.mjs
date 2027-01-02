import test from "node:test";
import assert from "node:assert/strict";
import { installFortLiveUI } from "../../pillars/mythos/fort/js/fort-live-ui.js";
import { OpeningFoundingController } from "../../pillars/mythos/fort/js/opening-founding.js";

/* the order since 31 Dec 2026, 20:37 (Joseph): first the clearing, then the people */
test("The live HUD asks for the clearing first, then shows the walk in, and leads through unloading to lumber", (t) => {
  let blocked = true;
  const world = { wet: () => blocked };
  const R = { opening: new OpeningFoundingController({ world }) };
  const buttons = {};
  const host = {
    querySelectorAll(selector) {
      if (selector !== "[data-op-act]") return [];
      for (const key of Object.keys(buttons)) delete buttons[key];
      for (const [, opAct] of this.innerHTML.matchAll(/data-op-act="([^"]+)"/g)) {
        buttons[opAct] = { dataset: { opAct } };
      }
      return Object.values(buttons);
    },
  };
  const doc = { body:{dataset:{}}, getElementById: (id) => id === "fort-opening-host" ? host : null };
  let notice;
  const ui = installFortLiveUI({ C: { R }, doc, toast: (msg) => { notice = msg; } });
  t.after(() => ui.destroy());
  assert.equal(doc.body.dataset.arrival,"site_selection");
  assert.doesNotMatch(host.innerHTML, /approaching|Settlers|Hide|Pick Clearing/);
  assert.doesNotMatch(host.innerHTML, /data-build-piece/);
  // Fort 190 advances with simulation time. The only player decision here
  // is where to found the camp.
  assert.equal(buttons.arrive, undefined);
  for (let i = 0; i < 25; i++) R.opening.step(.1);
  ui.renderOpeningHud();
  assert.deepEqual(Object.keys(buttons),["confirm"]);
  assert.equal(ui.isPickingClearing(), true);
  assert.equal(ui.previewClearingAt(2500, 2500).valid, false);
  assert.match(host.innerHTML, /data-op-act="confirm" disabled/);
  assert.match(host.innerHTML, /ground is wet/);
  assert.doesNotMatch(host.innerHTML, /2500/);
  assert.equal(notice,undefined);
  buttons.confirm.onclick();
  assert.equal(R.opening.phase, "site_selection");
  blocked = false;
  assert.equal(ui.previewClearingAt(2500, 2500).valid, true);
  buttons.confirm.onclick();
  assert.equal(doc.body.dataset.arrival,"wagons_pathing");
  assert.match(host.innerHTML, /Into the valley/);
  assert.doesNotMatch(host.innerHTML, /data-build-piece/);
  R.opening = OpeningFoundingController.fromJSON(R.opening.toJSON(), { world });
  ui.renderOpeningHud();
  let sawProgress = false;
  for (let i = 0; i < 600 && R.opening.phase !== "camp_complete"; i++) {
    R.opening.step(.25);
    ui.renderOpeningHud();
    /* fort238: the bar is one monotonic fraction — walk, then unloading —
       not campBuildPct, which reset when tents started */
    const op = R.opening;
    const pct = op.phase === "wagons_pathing"
      ? Math.round(100 * Math.max(0, Math.min(1, (op.elapsedSec - (op.pathStart || 0)) / Math.max(1, op.walk?.total || 20))))
      : Math.round(100 * op.wagons.reduce((n, w) => n + w.unloadProgress, 0) / op.wagons.length);
    if (pct > 0 && pct < 100) {
      assert.ok(host.innerHTML.includes('value="' + pct + '"'));
      sawProgress = true;
    }
  }
  assert.ok(sawProgress);
  assert.equal(R.opening.phase, "camp_complete");
  /* fort231: camp_complete offers spare-wagon dismantling in the HUD */
  assert.equal(host.hidden,false);
  assert.match(host.innerHTML, /data-op-dismantle="wagon_2"/);
  assert.match(host.innerHTML, /data-op-keep/);
  assert.equal(doc.body.dataset.arrival,undefined);
  assert.doesNotMatch(host.innerHTML,/data-build-piece/);
});
