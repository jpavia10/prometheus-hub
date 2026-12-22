// Calliope's shelf: every book listed is here, is the file its fingerprint names, opens as chapters, and carries nothing of the archive's own wrapping.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { createRequire } from "node:module";
const R = createRequire(import.meta.url)("../../pillars/calliope/reader.js"), DIR = new URL("../../pillars/calliope/library/", import.meta.url);
const w = {}; new Function("window", fs.readFileSync(new URL("index.js", DIR), "utf8"))(w); const LIB = w.CALLIOPE_LIBRARY;

test("seventeen books, each the file its fingerprint names", () => {
  assert.equal(LIB.length, 17); assert.equal(new Set(LIB.map((b) => b.id)).size, 17);
  for (const b of LIB) { const f = fs.readFileSync(new URL(b.file, DIR)); assert.equal(crypto.createHash("sha256").update(f).digest("hex"), b.sha, b.id); assert.ok(f.length < R.LIMITS.bytes, b.id); }
  assert.deepEqual(fs.readdirSync(DIR).filter((f) => f.endsWith(".md")).sort(), LIB.map((b) => b.file).sort());
});
test("each opens as titled chapters of real paragraphs", () => {
  for (const b of LIB) {
    const t = fs.readFileSync(new URL(b.file, DIR), "utf8"), bl = R.blocks(t, "md"), ch = R.chapters(bl);
    assert.equal(ch[0].t, b.title, b.id); assert.equal(ch.length - 1, b.chapters, b.id); assert.ok(bl.length > 60, b.id); assert.ok(!/gutenberg|distributed proof|\bebook|transcriber/i.test(t), b.id + " carries the archive's wrapping");
    assert.ok(!bl.some((x) => /^\s*\[(Illustration|Footnote)/.test(x.t)), b.id); assert.ok(b.open.t.length > 140 && t.replace(/\s+/g, " ").includes(b.open.t.replace(/\s+/g, " ").slice(0, 120)), b.id + " opening words");
  }
});
test("the few-minutes shelf names chapters that exist", () => {
  const js = fs.readFileSync(new URL("../../pillars/calliope/shelf.js", import.meta.url), "utf8"), part = js.slice(js.indexOf("const SHORT"), js.indexOf("let PL = null"));
  for (const [, id, pre] of [["", "aesop", 0], ["", "enchiridion", 1], ["", "artofwar", 2], ["", "meditations", 3]]) {
    const line = part.split("\n").filter((l) => l.includes(`"${id}"`))[0], heads = R.chapters(R.blocks(fs.readFileSync(new URL(id + ".md", DIR), "utf8"), "md")).map((c) => c.t);
    const list = /\[((?:"(?:[^"\\]|\\.)*",? ?)+)\]/.exec(line.replace(/return \[/, "return ")), names = id === "meditations" ? ["Book II"] : JSON.parse("[" + list[1] + "]");
    for (const n of names) assert.ok(heads.includes(n), `${id}: "${n}" is not a chapter`);
  }
});
