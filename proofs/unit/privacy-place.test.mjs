// Privacy as a place (22 Dec 2026): a pane fogs only for what the record says is done. Nothing recorded, something only asked for, and a
// removal that is due another look are never shown as done; links go only to pages already on file or a bureau's or the state's own page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
const read = (f) => readFileSync(new URL("../../pillars/privacy/" + f, import.meta.url), "utf8");
const g = { window: {}, Intl, Date }; g.window.window = g.window; vm.runInNewContext(read("panes.js"), g); vm.runInNewContext(read("brokers-data.js"), g); vm.runInNewContext(read("google-settings.js"), g);
const R = g.window.PRIVACY_PANES, T = "2026-12-22", app = read("app.js"), room = read("room.js"), scene = read("scene.js"), page = read("index.html");
const names = [...new Set([...app.matchAll(/\[((?:"[^"]+",?\s*){3,})\]/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1])))].filter((n) => g.window.BROKER_OPTOUTS[n] || n === "BeenVerified" || n === "Equifax");
const ledger = (state, more) => names.map((name, i) => ({ id: "b" + i, name, state, recheck: null, ...more }));
const by = (D, id) => R.read({ today: T, ...D }).find((p) => p.id === id);

test("nothing recorded: every pane is clear and says so, never done", () => {
  for (const D of [{}, { brokers: ledger("not started"), drop: { status: "not submitted" }, accounts: [], freezes: {}, phone: {}, google: {} }]) {
    const P = R.read({ today: T, ...D }); assert.equal(P.length, 8);
    for (const p of P) { assert.equal(p.f, 0, p.id); assert.equal(p.done, 0, p.id); assert.match(p.said, /not recorded|nothing recorded|no logins written/i, p.id + ": " + p.said); assert.doesNotMatch(p.said, /frozen at|as gone|complete|as on|as set/i, p.id); }
  }
});
test("asked is not done, and neither is a removal due another look", () => {
  const P = R.read({ today: T, brokers: ledger("opt-out sent"), drop: { status: "submitted", submitted: "2026-12-01" } }); for (const id of ["people", "sellers", "junk", "drop"]) { const p = P.find((x) => x.id === id); assert.equal(p.f, 0, id); assert.ok(p.asked > 0, id); }
  assert.equal(by({ brokers: ledger("confirmed removed", { recheck: "2027-03-01" }) }, "people").f, 1);
  const late = by({ brokers: ledger("confirmed removed", { recheck: "2026-12-22" }) }, "people"); assert.equal(late.f, 0); assert.equal(late.due, late.total);
  assert.equal(by({ brokers: ledger("recheck due") }, "people").done, 0);
  assert.equal(by({ drop: { status: "processing" } }, "drop").f, 0); assert.equal(by({ drop: { status: "complete" } }, "drop").f, 1);
});
test("credit: only an explicit frozen counts; anything else, or anything odd, does not", () => {
  const f = (o) => by({ freezes: o }, "credit"); assert.equal(f({ Equifax: { state: "frozen" } }).done, 1); assert.match(f({ Equifax: { state: "frozen" } }).said, /Experian and TransUnion not recorded/);
  for (const s of ["thawed", "unfrozen", "unknown", "FROZEN", true, null, undefined]) assert.equal(f({ Equifax: { state: s } }).done, 0, String(s)); assert.equal(f({ Equifax: "frozen" }).done, 0); assert.equal(f({ Equifax: { state: "frozen" }, Experian: { state: "frozen" }, TransUnion: { state: "frozen" } }).f, 1);
});
test("logins, phone and Google count only what was marked", () => {
  assert.equal(by({ accounts: [{ service: "a", tfa: "on" }] }, "accounts").done, 0, "no date recorded is not fresh"); assert.equal(by({ accounts: [{ service: "a", tfa: "on", rotated: "2026-09-01" }] }, "accounts").f, 1); assert.equal(by({ accounts: [{ service: "a", tfa: "unknown", rotated: "2026-09-01" }] }, "accounts").f, 0); assert.equal(by({ accounts: [{ service: "a", tfa: "on", rotated: "2025-09-01" }] }, "accounts").f, 0);
  assert.equal(by({ phone: { [R.PHONE[0][0]]: "yes" } }, "phone").done, 0); assert.equal(by({ google: { 1: true } }, "google").done, 0); assert.equal(by({ google: { 1: "2026-12-01" } }, "google").done, 1);
  for (const [k] of R.PHONE) assert.ok(app.includes(`"${k}"`), k); for (const [n] of R.GOOGLE) assert.ok(g.window.PRIVACY_GOOGLE.some((r) => r.n === n), "Google " + n);
});
test("every company on the list belongs to one pane, and the next thing is always something not done", () => {
  assert.ok(names.length >= 70, names.length + " names"); for (const n of R.PEOPLE.concat(R.JUNK)) assert.ok(names.includes(n), n); const c = { people: 0, sellers: 0, junk: 0 }; for (const n of names) c[R.group(n)]++; assert.ok(c.people > 40 && c.sellers > 20 && c.junk === 2, JSON.stringify(c));
  const P = R.read({ today: T, brokers: ledger("not started") }); assert.equal(R.next(P, null, T).kind, "drop"); for (const p of P) { const n = R.next(P, p.id, T); assert.ok(n && n.pane.id === p.id, p.id); }
  assert.equal(R.next(R.read({ today: T, drop: { status: "complete" } }), "drop", T), null);
  const soon = R.read({ today: T, brokers: [{ id: "x", name: "Spokeo", state: "opt-out sent", asked: "2026-12-01" }, { id: "y", name: "Whitepages", state: "not started" }] }); assert.equal(R.next(soon, "people", T).kind, "gone"); assert.equal(R.next(soon, "people", T).days, 21);
});
test("links: the state, the three bureaus, or a page already on file; nothing is marked without a tap", () => {
  const known = [...(app + read("brokers-data.js") + read("research-r11.js")).matchAll(/https:\/\/[^"'\s<`)]+/g)].map((m) => m[0]);
  for (const m of (read("panes.js") + room + scene).matchAll(/https:\/\/[^"'\s<`)]+/g)) assert.ok(known.includes(m[0]) || m[0] === "https://www.transunion.com/credit-freeze", m[0]);
  assert.doesNotMatch(scene, /setBroker|setDrop|setPhone|setGoogle|setLogin|localStorage/); assert.doesNotMatch(read("panes.js"), /localStorage|setItem/);
  assert.match(room, /kept \? `Recorded: \$\{name\} is frozen, as you said\.` : "This browser didn’t save that/);
  assert.ok(page.indexOf("kit/refs.js") < page.indexOf("s24-ref.js"), "the freeze tracker needs the source kit first"); for (const f of ["panes.js", "scene.js", "room.js", "shelf.webp"]) assert.ok(existsSync(new URL("../../pillars/privacy/" + f, import.meta.url)), f);
});
test("leaving confirmed-removed clears recheck date and unpublishes the stale deadline, DROP dates are escaped, and blank broker names are refused", () => {
  assert.match(app, /else if \(state !== "confirmed removed"\) \{[\s\S]*b\.recheck = null;[\s\S]*PB\.deadlines\.unpublish\("privacy", b\.id\);/);
  assert.match(app, /esc\(d\.submitted\)/);
  assert.match(app, /esc\(d\.checked\)/);
  assert.match(app, /const name = e\.target\.name\.value\.trim\(\); if \(!name\) return;/);
});
