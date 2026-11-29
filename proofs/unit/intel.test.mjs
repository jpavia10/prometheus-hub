import test from "node:test";
import assert from "node:assert/strict";
import {
  CONTEXT_MODES,
  resolveContextMode,
  triageSignals,
  recommendByTime,
  inspectSystemHealth,
  clearQuarantine,
} from "../../deck/core/intel.js";

function memStore(initial = {}) {
  const m = new Map(Object.entries(initial).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  return {
    get length() { return m.size; },
    key(i) { return [...m.keys()][i] ?? null; },
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { m.set(String(k), String(v)); },
    removeItem(k) { m.delete(k); },
  };
}

test("resolveContextMode auto-detects Away, Mountain storm, Deep Focus, Parenting, and Home", () => {
  assert.equal(CONTEXT_MODES.length, 7);

  const awayStore = memStore({ "prometheus.odyssey.away": { on: true } });
  assert.equal(resolveContextMode({ savedMode: "auto", storage: awayStore }).active, "away");

  const stormWx = { alerts: [{ headline: "High Wind Warning" }], hours: [{ gust: 45 }] };
  assert.equal(resolveContextMode({ savedMode: "auto", weather: stormWx, storage: memStore() }).active, "mountain");

  const focusStore = memStore({ "prometheus.kairos.focus_end": 200000 });
  assert.equal(resolveContextMode({ savedMode: "auto", storage: focusStore, nowMs: 100000 }).active, "focus");

  const kinStore = memStore({ "prometheus.bus.deadlines": [{ id: "d1", title: "Custody handoff", date: "2026-11-30", source: "kin" }] });
  assert.equal(resolveContextMode({ savedMode: "auto", storage: kinStore, todayIso: "2026-11-29" }).active, "parenting");

  assert.equal(resolveContextMode({ savedMode: "work", storage: awayStore }).active, "work");
  assert.equal(resolveContextMode({ savedMode: "auto", storage: memStore(), todayIso: "2026-11-29" }).active, "home");
});

test("triageSignals enforces 7 grounding fields, elevates quarantine/overdue, and suppresses noise", () => {
  const store = memStore({
    "prometheus.health.quarantine": [{ key: "prometheus.athenaeum.notes", reason: "expected_array", raw: "{}" }],
    "prometheus.bus.deadlines": [
      { id: "1", title: "School immunization form", date: "2026-11-25", source: "records", kind: "school", done: false },
      { id: "2", title: "School immunization form", date: "2026-11-25", source: "records", kind: "school", done: false }, // duplicate -> noise
      { id: "3", title: "Old completed task", date: "2026-10-01", source: "kairos", done: true }, // old completed -> noise
      { id: "4", title: "Far future holiday", date: "2027-07-04", source: "kairos-fixed", done: false }, // far fixed -> noise
      { id: "5", title: "Oil & filter service", date: "2026-12-04", source: "garage", kind: "service", done: false },
    ],
    "prometheus.privacy.intake": [{ id: "hm-1", sender: "PromoCorp" }],
    "prometheus.forge.assignments": [{ id: "f1", ai: "gemini", title: "Audit delivery", state: "back" }],
  });

  const res = triageSignals({ todayIso: "2026-11-29", contextMode: "work", storage: store });
  assert.equal(res.suppressedNoise, 3);
  assert.equal(res.counts.critical, 2); // quarantine + overdue school form
  assert.equal(res.counts.action, 2); // privacy intake + forge back
  assert.equal(res.counts.upcoming, 1); // garage in 5 days

  for (const sig of res.signals) {
    for (const req of ["what", "why", "evidence", "nextStep", "when", "href"]) {
      assert.ok(typeof sig[req] === "string" && sig[req].length > 0, `missing ${req} on ${sig.id}`);
    }
    assert.equal(typeof sig.actionRequired, "boolean");
  }

  // Deep Focus suppresses non-focus upcoming chatter
  const focusRes = triageSignals({ todayIso: "2026-11-29", contextMode: "focus", storage: store });
  assert.equal(focusRes.counts.upcoming, 0);
  assert.equal(focusRes.suppressedNoise, 4);
});

test("recommendByTime respects minute budgets and inspectSystemHealth never masks quarantine", () => {
  const store = memStore({
    "prometheus.health.quarantine": [{ key: "prometheus.kin.items", reason: "corrupt_json", raw: "{bad" }],
    "prometheus.forge.assignments": [{ id: "f1", ai: "gemini", title: "Spec review", state: "back" }],
  });

  const { signals } = triageSignals({ todayIso: "2026-11-29", contextMode: "work", storage: store });
  const fit15 = recommendByTime(signals, 15, "work");
  assert.equal(fit15.length, 1); // quarantine (5m) fits 15m; forge review (30m) waits for 30m!
  assert.equal(fit15[0].id, "sig-quarantine");

  const fit30 = recommendByTime(signals, 30, "work");
  assert.equal(fit30.length, 2);

  const healthBad = inspectSystemHealth({ storage: store, todayIso: "2026-11-29" });
  assert.equal(healthBad.status, "degraded");
  assert.equal(healthBad.quarantineCount, 1);

  clearQuarantine(store);
  store.setItem("prom.deck.lastBackupAt", "2026-11-28T10:00:00Z");
  const healthOk = inspectSystemHealth({ storage: store, todayIso: "2026-11-29", deckState: { kept: true } });
  assert.equal(healthOk.status, "healthy");
  assert.equal(healthOk.quarantineCount, 0);
  assert.equal(healthOk.backupAgeDays, 1);
});
