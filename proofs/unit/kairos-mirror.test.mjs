// The deck's Kairos mirror (deck/core/legacy.js) deletes a Kairos event only when the deck held it and it was deleted here (11 Dec 2026,
// after ChatGPT's HUB-GPT-03 finding 6): an event added in Kairos since the last sync, or one the deck never took in, stays.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const src = fs.readFileSync(new URL("../../deck/core/legacy.js", import.meta.url), "utf8").replace(/^import .*$/gm, "").replace(/\bexport\s+(?=(const|function|async function|let)\b)/g, "");
function storage(seed = {}) { const m = new Map(Object.entries(seed)); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; }
const load = (ls) => vm.runInContext(src + "\n;({ syncBridges, mirrorDeckToPillars })", vm.createContext({ localStorage: ls, console }));
function deck(events) { const d = { time: { events } }; return { get: (k) => d[k] ?? null, update(k, fn) { d[k] = d[k] || {}; fn(d[k]); return d[k]; } }; }

test("an event the deck took in and then deleted goes from Kairos; one added in Kairos since the last sync stays", () => {
  const ls = storage({ "prometheus.kairos.events": JSON.stringify([{ id: "a", title: "A", date: "2027-01-01" }, { id: "b", title: "B", date: "2027-01-02" }]) });
  const m = load(ls), store = deck([{ id: "mine", title: "Deck only", date: "2027-02-01" }]);
  m.syncBridges(store);
  assert.deepEqual(JSON.parse(ls.getItem("prometheus.deck.kairosSeen")).sort(), ["a", "b"]);
  const k = JSON.parse(ls.getItem("prometheus.kairos.events")); k.push({ id: "c", title: "Added in Kairos", date: "2027-03-01" }); ls.setItem("prometheus.kairos.events", JSON.stringify(k));
  store.get("time").events = store.get("time").events.filter((e) => e.kairosId !== "a");      // deleted in the deck
  m.mirrorDeckToPillars(store);
  assert.deepEqual(JSON.parse(ls.getItem("prometheus.kairos.events")).map((x) => x.id), ["b", "c"]);
});

test("a Kairos event with no date or title is never taken in, so the mirror never deletes it", () => {
  const ls = storage({ "prometheus.kairos.events": JSON.stringify([{ id: "a", title: "A", date: "2027-01-01" }, { id: "draft", title: "Draft" }]) });
  const m = load(ls), store = deck([]);
  m.syncBridges(store); m.mirrorDeckToPillars(store);
  assert.deepEqual(JSON.parse(ls.getItem("prometheus.kairos.events")).map((x) => x.id), ["a", "draft"]);
});
