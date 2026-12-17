// Orpheus · Music room (V4.2): the queue behind "arrange a listening queue, play local audio and return to the selected track".
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const Q = createRequire(import.meta.url)("../../pillars/orpheus/queue.js");
const ID = (n) => Q.key("cd".repeat(16) + n, 2000 + n);

test("only audio the page can play is accepted", () => {
  for (const [name, type] of [["a.mp3", "audio/mpeg"], ["b.m4a", "audio/mp4"], ["c.flac", ""], ["d.opus", "audio/ogg"], ["e.wav", "audio/wav"]]) assert.ok(Q.accept({ name, type, size: 9 }).ok, name);
  assert.match(Q.accept({ name: "film.mp4", type: "video/mp4", size: 9 }).error, /isn't audio/);
  assert.match(Q.accept({ name: "x.mp3", type: "audio/mpeg", size: 0 }).error, /empty/);
});

test("titles and artists come from ID3 tags first, then from 'Artist - Title' in the file name", () => {
  assert.deepEqual(Q.titleFor("03 - Nina Example - Evening Song_live.mp3"), { title: "Evening Song live", artist: "Nina Example" });
  assert.deepEqual(Q.titleFor("rain.ogg"), { title: "rain", artist: "" });
  assert.deepEqual(Q.titleFor("a - b - c.mp3"), { title: "a - b - c", artist: "" });
  const enc = new TextEncoder(), frame = (id, t) => { const b = enc.encode(t), h = new Uint8Array(11 + b.length); h.set(enc.encode(id), 0); h[7] = b.length + 1; h[10] = 3; h.set(b, 11); return h; };
  const fr = [frame("TIT2", "Evening"), frame("TPE1", "Nina")], len = fr.reduce((s, x) => s + x.length, 0), head = new Uint8Array(10 + len);
  head.set([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, (len >> 7) & 127, len & 127]); let o = 10; for (const x of fr) { head.set(x, o); o += x.length; }
  assert.deepEqual(Q.tags(head), { title: "Evening", artist: "Nina" });
  assert.deepEqual(Q.tags(new Uint8Array([1, 2, 3])), {});
  const t = Q.track({ id: ID(1), name: "01 - Someone - Else.mp3", size: 2001, duration: 61.27, tags: { title: "Evening" } });
  assert.deepEqual([t.title, t.artist, t.duration], ["Evening", "Someone", 61.3]);
});

test("the queue: move, play next after the current track, and what comes after with each repeat setting", () => {
  const o = ["a", "b", "c", "d"];
  assert.deepEqual(Q.move(o, "d", -1), ["a", "b", "d", "c"]);
  assert.deepEqual(Q.playNext(o, "a", "d"), ["a", "d", "b", "c"]);
  assert.deepEqual(Q.playNext(o, "c", "a"), ["b", "c", "a", "d"]);
  assert.deepEqual(Q.playNext(o, "b", "b"), o);
  assert.equal(Q.after(o, "d", "off"), null);
  assert.equal(Q.after(o, "d", "all"), "a");
  assert.equal(Q.after(o, "b", "one"), "b");
  assert.equal(Q.before(o, "a"), null);
  assert.equal(Q.before(o, "c"), "b");
});

test("the selected track comes back at its moment, from the start when barely begun or finished", () => {
  assert.equal(Q.resumeAt(95.44, 240), 95.4);
  assert.equal(Q.resumeAt(1, 240), 0);
  assert.equal(Q.resumeAt(239, 240), 0);
  assert.equal(Q.fmt(95.4), "1:35");
});

test("export carries the queue and the selected track, never audio; import adds tracks that wait for their files", () => {
  const a = Q.track({ id: ID(1), name: "A - One.mp3", size: 2001, duration: 20 }), b = Q.track({ id: ID(2), name: "B - Two.ogg", size: 2002, duration: 15 });
  const env = Q.envelope([a, b], [ID(2), ID(1)], { id: ID(1), t: 9.5 });
  assert.equal(env.schema, "orpheus-queue/1");
  assert.deepEqual(Object.keys(env.tracks[0]).sort(), ["artist", "duration", "fileName", "id", "size", "title", "type"]);
  const p = Q.plan({ tracks: [b], order: [ID(2)] }, env);
  assert.deepEqual(p.add.map((t) => [t.id, t.missing, t.artist]), [[ID(1), true, "A"]]);
  assert.deepEqual(p.order, [ID(2), ID(1)]);
  assert.match(Q.plan({ tracks: [], order: [] }, { schema: "dionysia-program/1" }).error, /isn't/);
});
