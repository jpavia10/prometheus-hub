/* A new town, its name, the towns set aside, and the hour (homework FD-23) */
import test from "node:test"; import assert from "node:assert/strict"; const J = "../../pillars/mythos/fort/js/", at = (f) => import(J + f + ".js"); const { bare, begin, shelve, shelf, bringBack, nameOf, tidyName, NAMELESS, SHELF, KEPT, shelfRows } = await at("anew"), { here, before, sum } = await at("carry"), { KEY, decode, Mine } = await at("store"), { SAVE, Realm } = await at("realm"), { mark } = await at("cloud"), H = await at("hours");
const store = (max = 1e9) => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { let n = String(v).length; for (const [q, w] of m) if (q !== k) n += w.length; if (n > max) { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; } m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };
const vaultOf = (broken) => { const m = new Map(); return { m, get: async (k) => m.get(k), put: async (k, v) => { if (broken) throw new Error("no"); m.set(k, v); }, keys: async () => [...m.keys()], drop: async (k) => { m.delete(k); } }; };
const town = (st, n = 3, called = "Oakhold") => { st.setItem(KEY, JSON.stringify({ v: 1, rev: 41, dev: "abcd", seq: 9, at: "2026-12-25T10:00:00.000Z", sent: null, types: ["cottage", "road"], up: Array.from({ length: n }, (_, i) => ["b-jos-a-" + i, i % 2, 2500 + i, 2500, 0, 1, 1798000000]), del: ["shared-1"] })); st.setItem(SAVE, JSON.stringify({ v: 1, called, t: 4500, at: 1, men: [[1, "spear", 2500, 2500, 10, 0, 0, 0]], res: { stone: 12 } })); };

test("a new town is empty land, and what stood in the shared world does not come back", async () => {
  const st = store(), V = vaultOf(); town(st); const was = here(st), r = await begin({ storage: st, vault: V, shared: ["shared-1", "shared-2"], now: "2026-12-25T11:00:00.000Z" }); assert.ok(r.id && r.held);
  const s = decode(st.getItem(KEY)); assert.equal(s.up.size, 0); assert.deepEqual([...s.del], ["shared-1", "shared-2"]); assert.ok(s.rev > 41, "it must beat both older copies"); assert.equal(st.getItem(SAVE), null, "no stores, no people, no soldiers"); assert.equal(decode(V.m.get("joseph")).up.size, 0, "the second copy is of the new town");
  const m = await Mine.open({ storage: st, vault: V, plot: { x0: 2400, y0: 2400, owner: "joseph" } }); assert.equal(m.merge([{ id: "shared-1", owner: "joseph", type: "road", x: 2501, y: 2501 }, { id: "shared-2", owner: "joseph", type: "road", x: 2502, y: 2501 }]).length, 0);
  /* the old one is whole, in two places */ assert.equal(mark(before(st)), mark(was)); const L = await shelf(V); assert.equal(L.length, 1); assert.equal(L[0].name, "Oakhold"); assert.equal(mark(L[0].o), mark(was)); assert.deepEqual(L[0].o.realm, was.realm);
});
test("it comes back with one tap, people and stores and all, and the new one takes its place on the shelf", async () => {
  const st = store(), V = vaultOf(); town(st); const was = here(st); await begin({ storage: st, vault: V, now: "2026-12-25T11:00:00.000Z" }); town(st, 2, "Second"); await bringBack((await shelf(V))[0].o, { storage: st, vault: V, now: "2026-12-25T12:00:00.000Z" });
  assert.equal(mark(here(st)), mark(was)); assert.deepEqual(here(st).realm, was.realm); const L = await shelf(V); assert.deepEqual(L.map((q) => q.name), ["Second", "Oakhold"]);
});
test("when the town can be set aside nowhere, nothing is changed", async () => {
  const st = store(700), V = vaultOf(true); town(st); const k = st.getItem(KEY), r = st.getItem(SAVE); await assert.rejects(() => begin({ storage: st, vault: V }), /nothing was changed/); assert.equal(st.getItem(KEY), k); assert.equal(st.getItem(SAVE), r);
  /* one of the two is enough */ const s2 = store(700), V2 = vaultOf(); town(s2); const o = await begin({ storage: s2, vault: V2 }); assert.ok(o.id && !o.held); assert.equal(decode(s2.getItem(KEY)).up.size, 0); const s3 = store(); town(s3); const p = await begin({ storage: s3, vault: null }); assert.ok(!p.id && p.held);
});
test("the shelf holds six, and never the same town twice", async () => {
  const V = vaultOf(); for (let i = 0; i < 9; i++) { const st = store(); town(st, i + 1, "Town " + i); const id = await shelve(V, here(st), `2026-12-25T11:0${i}:00.000Z`); assert.equal(id, KEPT + `2026-12-25T11:0${i}:00.000Z`); assert.equal(await shelve(V, here(st), "2026-12-26T00:00:00.000Z"), id); } const L = await shelf(V); assert.equal(L.length, SHELF); assert.equal(L[0].name, "Town 8"); assert.equal(await shelve(V, { v: 1, fort: null, realm: null }), null, "an empty land is no town"); V.m.set(KEPT + "2027", "{"); assert.equal((await shelf(V)).length, SHELF);
  const el = (t, a, ...k) => ({ t, a, k }), rows = shelfRows({ el, told: (o) => `${sum(o).pieces} pieces`, back: () => {} }, L); assert.equal(rows.length, SHELF); assert.equal(rows[0].k[1].a["aria-label"], "Bring back Town 8");
});
test("his town's name: one line, not too long, kept with the town", () => {
  assert.equal(tidyName("  New\n  Oak <b>hold</b> "), "New Oak b hold /b"); assert.equal(tidyName("x".repeat(60)).length, 26); assert.equal(tidyName(null), ""); assert.equal(nameOf({ realm: { called: "Elm" } }), "Elm"); assert.equal(nameOf({ realm: null }), NAMELESS); assert.equal(bare(["a"]).fort.del.length, 1);
  const src = Realm.prototype.save.toString() + Realm.prototype.restore.toString(); assert.match(src, /called: this\.called/); assert.match(src, /this\.called = typeof s\.called/);
});
test("choosing an hour never stops the day; only he does", () => {
  assert.equal(H.after("slow"), "slow"); assert.equal(H.after("real"), "slow"); assert.equal(H.after("hold"), "hold"); const p = { clock: "hold" }; assert.equal(H.wound(p), true); assert.equal(p.clock, "slow"); p.clock = "hold"; assert.equal(H.wound(p), false, "from now on standing still is his choice"); assert.equal(p.clock, "hold"); assert.equal(H.wound({ clock: "slow" }), false);
});
test("the slider and the words show the hour that is", () => {
  assert.equal(H.face(13.08), "1:05 pm"); assert.equal(H.face(0), "12:00 am"); assert.equal(H.face(23.99), "12:00 am"); assert.equal(H.face(12.5), "12:30 pm"); for (const [h, t] of [[2, "Night"], [4.9, "Night"], [6.3, "Dawn"], [12.5, "Day"], [17.6, "Golden"], [23.5, "Night"], [0, "Night"]]) assert.equal(H.partOf(h), t, String(h));
  const el = (t, a, ...k) => { const e = { t, k, textContent: k[0], ...a, attrs: { ...a }, dataset: {}, setAttribute(n, v) { this.attrs[n] = v; } }; for (const n in a) if (n.startsWith("data-")) e.dataset[n.slice(5)] = a[n]; return e; }; const prefs = { clock: "real", hour: 9 }; let h = 9, kept = 0; const w = H.hours({ el, prefs, now: () => h, go: (v) => { h = v; }, keep: () => { kept++; }, real: () => 20 }), [line, slide, parts, , ways, say] = w.nodes;
  assert.equal(slide.value, "9"); parts.k[3].onclick(); assert.equal(h, 22); assert.equal(prefs.clock, "slow", "the day goes on from there"); assert.equal(line.textContent, "Night, 10:00 pm"); assert.equal(slide.value, "22"); assert.equal(parts.k[3].attrs["aria-pressed"], "true"); h = 6; w.show(); assert.equal(slide.value, "6", "it follows the sun"); assert.equal(line.textContent, "Dawn, 6:00 am");
  slide.oninput({ target: { value: "13" } }); assert.equal(h, 13); assert.equal(prefs.clock, "slow"); ways.k[2].onclick(); assert.equal(prefs.clock, "hold"); assert.match(say.textContent, /stays at this hour/); assert.ok(kept >= 3);
});
