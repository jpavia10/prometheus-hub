// Aesthetica · Gallery (V4.2): the exhibitions behind "sequence a local exhibition, walk it full-screen and reopen the saved order".
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const X = createRequire(import.meta.url)("../../pillars/aesthetica/exhibit.js");
const ID = (n) => X.key("ef".repeat(16) + n, 3000 + n);

test("pictures the gallery can hang are accepted; SVG and oversize files are refused", () => {
  assert.ok(X.accept({ name: "a.jpg", type: "image/jpeg", size: 9 }).ok);
  assert.ok(X.accept({ name: "b.AVIF", type: "", size: 9 }).ok);
  assert.match(X.accept({ name: "c.svg", type: "image/svg+xml", size: 9 }).error, /script/);
  assert.match(X.accept({ name: "d.pdf", type: "application/pdf", size: 9 }).error, /isn't a picture/);
  assert.match(X.accept({ name: "e.png", type: "image/png", size: 61 * 1024 * 1024 }).error, /60 MB/);
});

test("a wall label edits only label fields and keeps a title", () => {
  const w = X.work({ id: ID(1), name: "harbour_at_dusk.png", type: "image/png", size: 3001, w: 1600, h: 900 });
  assert.equal(w.title, "harbour at dusk");
  const l = X.label(w, { title: "  ", maker: "A. Painter", year: "2024", caption: "Light on water.\u0007", id: "x", size: 1 });
  assert.deepEqual([l.title, l.maker, l.year, l.caption, l.id, l.size], ["harbour at dusk", "A. Painter", "2024", "Light on water.", ID(1), 3001]);
});

test("hanging, ordering and taking down keep the walk on the work it was on", () => {
  let r = X.room({ id: "r1", title: "Harbour" });
  r = X.hang(r, [ID(1), ID(2), ID(3), ID(2)]);
  assert.deepEqual(r.works, [ID(1), ID(2), ID(3)]);
  r = X.hang(r, [ID(4)], 0);
  assert.deepEqual(r.works, [ID(4), ID(1), ID(2), ID(3)]);
  assert.equal(X.move({ ...r, walkAt: 0 }, ID(1), -1).walkAt, 0);   // not walked yet: the walk starts at the first work
  r = { ...r, walkAt: 2, walked: true };                      // on ID(2)
  r = X.move(r, ID(3), -2);
  assert.deepEqual(r.works, [ID(4), ID(3), ID(1), ID(2)]);
  assert.equal(r.works[r.walkAt], ID(2));
  r = X.unhang(r, ID(4));
  assert.equal(r.works[r.walkAt], ID(2));
  assert.equal(X.step(r, 5), r.works.length - 1);
  assert.equal(X.step({ ...r, walkAt: 0 }, -1), 0);
  assert.equal(X.step({ works: [], walkAt: 0 }, 1), 0);
});

test("export carries exhibitions and labels, never pictures or thumbnails; import adds works that wait for their files", () => {
  const a = { ...X.work({ id: ID(1), name: "a.png", size: 3001, thumb: "data:image/jpeg;base64,xx" }), maker: "Me" }, b = X.work({ id: ID(2), name: "b.png", size: 3002 });
  const r = { ...X.hang(X.room({ id: "r1", title: "Two works" }), [ID(2), ID(1)]), walkAt: 1 };
  const env = X.envelope([a, b], [r], "r1");
  assert.equal(env.schema, "aesthetica-exhibitions/1");
  assert.ok(!JSON.stringify(env).includes("data:image"));
  const p = X.plan({ works: [b], rooms: [] }, env);
  assert.deepEqual(p.addWorks.map((w) => [w.id, w.missing, w.maker]), [[ID(1), true, "Me"]]);
  assert.deepEqual(p.addRooms.map((x) => [x.id, x.works, x.walkAt]), [["r1", [ID(2), ID(1)], 1]]);
  assert.deepEqual(X.plan({ works: [a, b], rooms: [r] }, env).addRooms, []);
  assert.match(X.plan({ works: [], rooms: [] }, { ...env, rooms: [{ ...r, works: ["i-nope"] }] }).error, /complete/);
  assert.match(X.plan({ works: [], rooms: [] }, { schema: "x" }).error, /isn't/);
});
