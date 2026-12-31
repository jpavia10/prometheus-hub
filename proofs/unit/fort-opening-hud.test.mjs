import test from "node:test";
import assert from "node:assert/strict";
import { installFortLiveUI } from "../../pillars/mythos/fort/js/fort-live-ui.js";
import { OpeningFoundingController } from "../../pillars/mythos/fort/js/opening-founding.js";

test("The live HUD boots with the real convoy and leads through unloading to lumber", (t) => {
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
  const doc = { getElementById: (id) => id === "fort-opening-host" ? host : null };
  let notice;
  const ui = installFortLiveUI({ C: { R }, doc, toast: (msg) => { notice = msg; } });
  t.after(() => ui.destroy());
  for (const w of R.opening.wagons) assert.ok(host.innerHTML.includes(w.label.replaceAll("&", "&amp;")));
  assert.match(host.innerHTML, /approaching/);
  assert.doesNotMatch(host.innerHTML, /data-build-piece/);
  buttons.arrive.onclick();
  buttons.confirm.onclick();
  assert.match(notice, /Water tile/);
  blocked = false;
  buttons.confirm.onclick();
  assert.match(host.innerHTML, /Wagons Moving/);
  assert.doesNotMatch(host.innerHTML, /data-build-piece/);
  R.opening = OpeningFoundingController.fromJSON(R.opening.toJSON(), { world });
  ui.renderOpeningHud();
  let sawProgress = false;
  for (let i = 0; i < 30 && buttons.step_build; i++) {
    buttons.step_build.onclick();
    const pct = R.opening.summary().campBuildPct;
    if (pct > 0 && pct < 100) {
      assert.ok(host.innerHTML.includes('aria-valuenow="' + pct + '"'));
      sawProgress = true;
    }
  }
  assert.ok(sawProgress);
  assert.equal(R.opening.phase, "camp_complete");
  assert.match(host.innerHTML, /data-build-piece="lumber"/);
});
