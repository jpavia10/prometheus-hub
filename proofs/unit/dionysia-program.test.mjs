// Dionysia · Theatre (V4.2): the program behind "curate a program, play an owner-selected local clip and recover the playhead".
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../../pillars/dionysia/program.js");
const ID = (n) => P.key("ab".repeat(16) + n, 1000 + n);

test("only videos the page can play are accepted", () => {
  assert.ok(P.accept({ name: "reel.mp4", type: "video/mp4", size: 10 }).ok);
  assert.ok(P.accept({ name: "reel.MOV", type: "", size: 10 }).ok);
  assert.match(P.accept({ name: "notes.txt", type: "text/plain", size: 10 }).error, /isn't a video/);
  assert.match(P.accept({ name: "empty.mp4", type: "video/mp4", size: 0 }).error, /empty/);
});

test("a fingerprint names the clip by its bytes and size; titles come from the file name", () => {
  assert.match(ID(1), /^v-[0-9a-f]{24}-1001$/);
  assert.notEqual(ID(1), ID(2));
  assert.equal(P.titleFor("harbour_reel-2024.final.mp4"), "harbour reel 2024 final");
  assert.equal(P.titleFor(".mp4"), "Untitled clip");
  const c = P.clip({ id: ID(1), name: "a.webm", type: "video/webm", size: 1001, duration: 40.008 });
  assert.equal(c.duration, 40);
  assert.equal(c.note, "");
});

test("the playhead resumes mid-clip, and starts over when barely begun or finished", () => {
  assert.equal(P.resumeAt(754.36, 3600), 754.4);
  assert.equal(P.resumeAt(2, 3600), 0);
  assert.equal(P.resumeAt(3597, 3600), 0);
  assert.equal(P.resumeAt(undefined, 3600), 0);
  assert.equal(P.resumeAt(30, null), 30);
  assert.ok(P.done(3598, 3600) && !P.done(100, 3600));
  assert.equal(P.fmt(754.4), "12:34");
  assert.equal(P.fmt(3725), "1:02:05");
});

test("the program's order moves one step at a time, stops at the ends, and knows what comes next", () => {
  const o = ["a", "b", "c"];
  assert.deepEqual(P.move(o, "c", -1), ["a", "c", "b"]);
  assert.deepEqual(P.move(o, "a", -1), ["a", "b", "c"]);
  assert.deepEqual(P.move(o, "a", 5), ["b", "c", "a"]);
  assert.deepEqual(o, ["a", "b", "c"]);
  assert.equal(P.next(o, "b"), "c");
  assert.equal(P.next(o, "c"), null);
});

test("export carries the program and places, never a video or poster; import adds clips that wait for their files", () => {
  const a = { ...P.clip({ id: ID(1), name: "a.mp4", size: 1001, duration: 40, poster: "data:image/jpeg;base64,xx" }), note: "kept" };
  const b = P.clip({ id: ID(2), name: "b.mp4", size: 1002, duration: 25 });
  const env = P.envelope([a, b], [ID(2), ID(1)], { [ID(1)]: 12.5 }, { id: ID(1), t: 12.5 });
  assert.equal(env.schema, "dionysia-program/1");
  assert.ok(!JSON.stringify(env).includes("data:image"));
  const p = P.plan({ clips: [b], order: [ID(2)] }, env);
  assert.deepEqual(p.add.map((c) => [c.id, c.missing, c.note]), [[ID(1), true, "kept"]]);
  assert.deepEqual(p.order, [ID(2), ID(1)]);
  assert.deepEqual(p.playheads, { [ID(1)]: 12.5 });
  assert.match(P.plan({ clips: [], order: [] }, { schema: "x" }).error, /isn't/);
  assert.match(P.plan({ clips: [], order: [] }, { ...env, order: ["v-nope"] }).error, /complete/);
});
