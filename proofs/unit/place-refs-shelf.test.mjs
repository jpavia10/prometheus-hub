// A place page shelves its sourced reference panels, so a fresh device has real things to open (22 Dec 2026, PLACE-1's two shelves).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

test("kit/refs.js keeps a list of the panels and says when one arrives", () => {
  globalThis.window = globalThis;
  const made = [];
  globalThis.document = { createElement: (t) => { const e = { tag: t, children: [], style: {}, className: "", appendChild(c) { this.children.push(c); return c; }, addEventListener() {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [] }; made.push(e); return e; }, createTextNode: (t) => ({ t }), querySelector: () => null };
  let heard = 0; globalThis.addEventListener = () => {}; globalThis.dispatchEvent = (e) => { if (e.type === "pk:refs") heard++; };
  const src = readFileSync(new URL("../../kit/refs.js", import.meta.url), "utf8");
  new Function(src)();
  window.PK_REFS({ id: "t1", title: "A test panel", intro: "Two rows", rows: [{ a: 1 }, { a: 2 }], head: (r) => String(r.a) });
  assert.equal(window.PK_REFS_LIST.length, 1);
  assert.deepEqual([window.PK_REFS_LIST[0].id, window.PK_REFS_LIST[0].title, window.PK_REFS_LIST[0].n], ["t1", "A test panel", 2]);
  assert.equal(heard, 1);
});

test("each place that carries sources shelves them", () => {
  for (const id of ["aegis", "atlas", "bastion", "icarus", "argus", "polis", "records", "foundry"]) {
    const f = new URL(`../../pillars/${id}/room.js`, import.meta.url);
    if (!existsSync(f)) continue;
    const room = readFileSync(f, "utf8");
    if (!/function refShelf\(\)/.test(room)) continue;   // this branch's room for that pillar may come later
    assert.match(room, /id: "refs", title: "Worth knowing"/, id);
    assert.match(room, /refShelf\(\),/, id);
  }
});
