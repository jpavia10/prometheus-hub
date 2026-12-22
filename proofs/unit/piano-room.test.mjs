// Piano's room (22 Dec 2026): every bar of the 40 standards is read as a chord the studio can voice (7b9, 7#9, 7alt, 7sus, m6 and
// mmaj7 had no match, and the player held the previous bar's chord through them), and the page is a place that keeps every tool.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const w = {}; new Function("window", "globalThis", read("pillars/piano/music.js"))(w, w); new Function("window", read("pillars/piano/standards.js"))(w);
const M = w.PIANO_MUSIC;

test("every chord in the 40 standards is a chord the studio can play", () => {
  let bars = 0, missed = [];
  for (const t of w.BOSSA_STANDARDS) for (const b of t.bars) { const tok = String(b).split(" ")[0]; if (/^\(/.test(tok)) continue; bars++; if (!M.fromSymbol(tok)) missed.push(`${t.t}: ${tok}`); }
  assert.ok(bars > 1600);
  assert.deepEqual(missed, []);
});

test("a chord symbol keeps its root and its guide tones", () => {
  const notes = (s) => M.fromSymbol(s).notes;
  assert.deepEqual(notes("Dm6"), ["D", "F", "A", "B"], "a minor 6 has the 6, not the flat 7");
  assert.equal(M.fromSymbol("A7b9").name, "A7", "an altered dominant is its own chord, not the bar before");
  assert.equal(M.fromSymbol("E7alt").root, "E");
  assert.deepEqual(notes("Cmmaj7"), ["C", "D#", "G", "B"]);
  assert.equal(M.fromSymbol("F69").quality, "6");
  assert.equal(M.fromSymbol("G7/B").name, "G7");
  assert.equal(M.fromSymbol("Ebmaj7#11").root, "D#");
  assert.equal(M.fromSymbol("(repeat"), null);
  assert.match(read("pillars/piano/app.js"), /const chartChord = \(tok\) => M\.fromSymbol\(tok\);/);
});

test("the room opens on the painted piano and keeps every tool", () => {
  const html = read("pillars/piano/index.html"), app = read("pillars/piano/app.js"), room = read("pillars/piano/room.js");
  assert.match(html, /<body data-pillar="piano" data-place/);
  assert.doesNotMatch(html, /id="field"/);
  assert.ok(html.indexOf('src="app.js"') < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
  assert.match(read("pillars/piano/stage.js"), /\(window\.PIANO_STAGE_MOUNT \|\| PK\.stage\)\(\{/);
  for (const id of ["p-seq-grid", "p-voicing-studio", "p-kbd", "p-rungs", "p-ear-play", "p-lib", "p-standards", "p-log", "p-sessions", "p-rec-btn"]) assert.ok(app.includes(`id="${id}"`), id);
  for (const id of ["export", "import"]) assert.ok(html.includes(`id="${id}"`), id);
  for (const q of ["KEYS", "DESK"]) { const pts = new RegExp(`const ${q} = \\[(.*?)\\];`).exec(room)[1].match(/uv\((\d+), (\d+)\)/g).map((s) => s.match(/\d+/g).map(Number)); for (const [x, y] of pts) assert.ok(x > 500 && x < 720 && y > 690 && y < 860, q); }
});
