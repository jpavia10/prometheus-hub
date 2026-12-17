/* Calliope (V4.2, FX-20261216-CLAUDE-JOURNEYS CHECK-2): the reading model. Texts read as headings and paragraphs; a place
   survives a change of type; progress and minutes left; marks that say when the words under them changed; and an import
   that never replaces anything already here. Promotion: the registry, deck, atlas, room actions and worker agree.
   Synthetic texts only. */
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const R = require("../../pillars/calliope/reader.js");
const json = (p) => JSON.parse(readFileSync(new URL("../../" + p, import.meta.url), "utf8"));
const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");

const TXT = "THE LANTERN KEEPER\n\nChapter I\n\nThe ferry left at dusk.\nThe river was quiet.\n\nMara lit the lantern.\n\n\nChapter II\n\nMorning came slowly over the water.";
const MD = "# A Book of Small Hours\n\nIntro *words* here.\n\n## The First Hour\n\nOne paragraph\nthat wraps.\n\n> A quoted line.\n\n---\n\n### A note\n\nLast words.";

test("plain text reads as headings and paragraphs, keeping a poem's line breaks", () => {
  const b = R.blocks(TXT, "txt");
  assert.deepEqual(b.map((x) => x.k + ":" + x.t.split("\n")[0]), ["p:THE LANTERN KEEPER", "h:Chapter I", "p:The ferry left at dusk.", "p:Mara lit the lantern.", "h:Chapter II", "p:Morning came slowly over the water."]);
  assert.equal(b[2].t, "The ferry left at dusk.\nThe river was quiet.");
  assert.deepEqual(R.chapters(b).map((c) => c.b), [1, 4]);
  assert.equal(R.chapterAt(b, 3).t, "Chapter I");
  assert.equal(R.chapterAt(b, 0), null);
});

test("Markdown headings become chapters; emphasis, quotes and rules don't leak markup", () => {
  const b = R.blocks(MD, "md");
  assert.deepEqual(b.map((x) => `${x.k}${x.lvl || ""}:${x.t}`), ["h1:A Book of Small Hours", "p:Intro words here.", "h2:The First Hour", "p:One paragraph\nthat wraps.", "p:A quoted line.", "h3:A note", "p:Last words."]);
  assert.equal(R.titleFor("small-hours.md", b), "A Book of Small Hours");
  assert.equal(R.titleFor("my_notes-2026.txt", [{ k: "p", t: "x" }]), "my notes 2026");
});

test("file kinds: text, Markdown and HTML are read; anything else is refused", () => {
  assert.equal(R.kind("a.txt", ""), "txt");
  assert.equal(R.kind("a.MD", ""), "md");
  assert.equal(R.kind("page.htm", ""), "html");
  assert.equal(R.kind("pasted", "text/plain"), "txt");
  assert.equal(R.kind("book.epub", "application/epub+zip"), null);
  assert.equal(R.kind("photo.jpg", "image/jpeg"), null);
});

test("decoding keeps UTF-8, drops a byte-order mark and falls back to Windows-1252", () => {
  assert.equal(R.decode(new TextEncoder().encode("\ufeffCafé — naïve")), "Café — naïve");
  assert.equal(R.decode(new Uint8Array([0x43, 0x61, 0x66, 0xe9])), "Café");   /* Latin-1 / 1252 bytes */
});

test("a place is words, not pixels: progress, minutes left and clamping", () => {
  const b = R.blocks(Array.from({ length: 10 }, (_, i) => "word ".repeat(23 * (i + 1)).trim()).join("\n\n"), "txt");
  const total = b.reduce((a, x) => a + R.words(x.t), 0);
  assert.equal(total, 23 * 55);
  assert.equal(R.progress(b, { b: 0, f: 0 }).pct, 0);
  assert.equal(R.progress(b, { b: 9, f: 1 }).pct, 100);
  const mid = R.progress(b, { b: 5, f: 0 });
  assert.equal(mid.wordsLeft, total - 23 * 15);
  assert.equal(mid.minutesLeft, Math.ceil((total - 23 * 15) / 230));
  assert.deepEqual(R.clampPos(b, { b: 99, f: 7 }), { b: 9, f: 1 });
  assert.deepEqual(R.clampPos(b, null), { b: 0, f: 0 });
});

test("a mark knows when the words under it changed or are gone", () => {
  const b = R.blocks(TXT, "txt");
  const m = { b: 3, quote: R.quote(b[3].t), qsha: "a".repeat(64) };
  assert.equal(R.checkMark(m, b, "a".repeat(64)), "ok");
  assert.equal(R.checkMark(m, b, "b".repeat(64)), "moved");
  assert.equal(R.checkMark({ b: 3, quote: "something else" }, b), "moved");
  assert.equal(R.checkMark({ b: 40, quote: "x" }, b), "gone");
  const long = "w ".repeat(400);
  assert.ok(R.quote(long).length <= R.LIMITS.quote + 1 && R.quote(long).endsWith("…"));
});

const T = (id, sha) => ({ id, title: "T " + id, fileName: id + ".txt", kind: "txt", sha: sha.repeat(64), size: 10 });
test("import adds new texts by fingerprint, never replaces, keeps the further place and refuses damage whole", () => {
  const here = { texts: [T("t-a", "a")], shelf: [{ id: "s1", textId: "t-a", pos: { b: 3, f: 0.2 } }], marks: [{ id: "m1", textId: "t-a", b: 1, quote: "q", at: "2026-12-17T00:00:00Z" }] };
  const file = { schema: "calliope-room/1", texts: [T("t-x", "a"), T("t-b", "b")],
    shelf: [{ id: "s9", textId: "t-x", pos: { b: 7, f: 0 } }, { id: "s8", textId: "t-b", pos: { b: 1, f: 0.5 } }],
    marks: [{ id: "m1", textId: "t-x", b: 1, quote: "q", at: "2026-12-17T00:00:00Z" }, { id: "m2", textId: "t-x", b: 5, quote: "r", at: "2026-12-17T00:00:00Z", note: "n" }] };
  const p = R.plan(here, file);
  assert.deepEqual(p.addTexts.map((t) => t.id), ["t-b"]);              /* t-x is the same bytes as t-a: not added again */
  assert.deepEqual(p.moveShelf, [{ id: "s1", pos: { b: 7, f: 0 } }]); /* the further place wins */
  assert.deepEqual(p.addShelf.map((s) => s.textId), ["t-b"]);
  assert.deepEqual(p.addMarks.map((m) => [m.id, m.textId]), [["m2", "t-a"]]);   /* m1 already here; m2 mapped onto t-a */
  assert.equal(p.kept, 1);
  /* an earlier place in the file never moves the reader back */
  assert.deepEqual(R.plan({ ...here, shelf: [{ id: "s1", textId: "t-a", pos: { b: 9, f: 0 } }] }, file).moveShelf, []);
  /* damage, duplicates, a clash of ids and a foreign file are refused whole */
  assert.match(R.plan(here, { ...file, texts: [{ ...T("t-b", "b"), sha: "nope" }] }).error, /aren't readable/);
  assert.match(R.plan(here, { ...file, marks: [file.marks[1], file.marks[1]] }).error, /share an id/);
  assert.match(R.plan(here, { ...file, texts: [T("t-a", "c")] }).error, /already uses the id t-a/);
  assert.match(R.plan(here, { schema: "something-else" }).error, /isn't a Calliope/);
});

test("promotion: registry, deck, atlas, room actions, finder, town and worker agree; no placeholder left behind", () => {
  const reg = json("pillars.json").pillars.find((p) => p.id === "calliope");
  assert.equal(reg.state, "live"); assert.equal(reg.route, "pillars/calliope/"); assert.equal(reg.protectionLevel, "private_local");
  assert.match(read("deck/pillars.js"), /P\("calliope", "Calliope · Reading Room", "Calliope", .*"pillars\/calliope\/", 2, "book"\)/);
  const at = json("city-atlas/atlas.json").pillars.calliope;
  assert.equal(at.route, "pillars/calliope/"); assert.equal(at.placeholderRoute, undefined);
  const prop = json("docs/pillars/proposed.json");
  assert.equal(prop.pillars.find((p) => p.id === "calliope"), undefined);   /* promoted: moved into the registry */
  assert.equal(prop.promoted.find((p) => p.id === "calliope").date, "2026-12-17");
  const html = read("pillars/calliope/index.html");
  assert.doesNotMatch(html, /PLACEHOLDER|Not built yet/);
  assert.match(html, /data-pillar="calliope"/);
  const room = read("city-atlas/interiors/registry.mjs").split("\n").find((l) => l.trim().startsWith("calliope:"));
  for (const frag of ["#read", "#marks", "#open"]) assert.ok(room.includes(`"${frag}"`), frag);
  assert.match(read("kit/kit.js"), /href: "\.\.\/calliope\/"/);
  assert.ok(json("art/realm/places.json").places.calliope);
  assert.ok(json("art/worlds/index.json").worlds.includes("calliope"));
  const sw = read("sw.js");
  for (const f of ["index.html", "app.js", "app.css", "reader.js", "stage.js"]) assert.ok(sw.includes(`"./pillars/calliope/${f}"`), f);
  const man = json("pillars/calliope/pillar.json");
  assert.equal(man.state, "live"); assert.deepEqual(man.reads, ["prometheus.athenaeum.shelf"]);
  /* Calliope writes only its own keys: no other pillar's storage key is set in its code */
  const code = read("pillars/calliope/app.js");
  const writes = [...code.matchAll(/localStorage\.setItem\(\s*"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(writes, []);
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|navigator\.sendBeacon/);
});
