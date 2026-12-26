/* fort92: "Start a new town" looked dead in fort88 play. Root cause: panel() runs on every
   town commit (mine.onChange(panel)) and rebuilt the open save sheet, replacing the button
   node between pointerdown and pointerup so the click never fired. These tests pin the
   handler binding and forbid the sheet rebuild. */
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const main = readFileSync(new URL("../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8");
const { askAnew } = await import("../../pillars/mythos/fort/js/anew.js");

test("panel() never rebuilds the open save sheet under his finger", () => {
  const panel = main.slice(main.indexOf("function panel()"), main.indexOf("function sheet("));
  assert.ok(panel.length > 0, "panel() found");
  assert.ok(!/saveSheet\(\)/.test(panel), "panel() must not call saveSheet() — it replaces the tapped button node and eats the click");
});

test("the Start a new town button is bound to newTown, and newTown surfaces errors", () => {
  assert.match(main, /act\("Start a new town", newTown, "no"\)/, "button bound to newTown");
  const nt = main.slice(main.indexOf("function newTown()"), main.indexOf("function opened()"));
  assert.match(nt, /try \{ askAnew\(/, "askAnew wrapped");
  assert.match(nt, /catch \(e\) \{[^}]*toast\("A new town could not start:/, "failure is said, never silent");
});

test("askAnew opens the confirm sheet with a working Back it up first button", async () => {
  const sheets = [], acts = [];
  const el = (t, a = {}, ...k) => ({ t, a, k });
  const act = (t, f, c = "") => { const b = { t, f, c }; acts.push(b); return b; };
  const storage = { m: new Map(), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } };
  askAnew({ el, act, sheet: (k, title, ...n) => sheets.push({ k, title, n }), where: (c, b, t) => [b, t], told: () => "3 pieces", close: () => {}, storage, vault: null, shared: () => [], save: () => {}, file: async () => "backup.json", again: async () => {}, sync: false, say: () => {} });
  assert.equal(sheets.length, 1); assert.equal(sheets[0].k, "anew"); assert.equal(sheets[0].title, "Start a new town?");
  const back = acts.find((b) => b.t === "Back it up first"); assert.ok(back, "confirm button exists");
  await back.f();
  assert.equal(sheets.length, 2); assert.equal(sheets[1].title, "Your town is backed up");
  assert.ok(acts.some((b) => b.t === "Clear the land and start"), "final step button exists");
});
