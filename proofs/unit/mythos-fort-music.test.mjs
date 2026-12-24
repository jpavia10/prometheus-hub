/* The Fort's music: what plays when, that nothing is fetched before he asks, and that every track is there and credited. */
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync, readdirSync, statSync } from "node:fs";
import { Music, mood, pick, PLAYS, TRACKS } from "../../pillars/mythos/fort/js/music.js";
const calm = { hour: 12, winter: 0, scouts: false, raid: false, blow: 1e9 };
function rig() {
  const made = [], param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime(v) { this.value = v; }, cancelScheduledValues() {}, setTargetAtTime(v) { this.value = v; } });
  const ac = { currentTime: 0, state: "running", destination: {}, createGain: () => ({ gain: param(), connect() {}, disconnect() {} }), createMediaElementSource: () => ({ connect() {}, disconnect() {} }) };
  let clock = 0; const m = new Music({ rnd: () => 0, now: () => clock, make: (u) => { const a = { u, n: u.split("/").pop().replace(".webm", ""), playing: false, play() { this.playing = true; return Promise.resolve(); }, pause() { this.playing = false; }, removeAttribute() {}, load() {} }; made.push(a); return a; } });
  return { m, ac, made, pass: (s) => { clock += s; } };
}
test("what plays follows the hour, the winter and the raid", () => {
  assert.equal(mood({ ...calm, hour: 6 }), "dawn"); assert.equal(mood(calm), "day"); assert.equal(mood({ ...calm, hour: 18 }), "dusk"); assert.equal(mood({ ...calm, hour: 23 }), "night"); assert.equal(mood({ ...calm, hour: 3 }), "night");
  assert.equal(mood({ ...calm, winter: 1 }), "winter day"); assert.equal(mood({ ...calm, winter: 1, hour: 22 }), "winter night");
  assert.equal(mood({ ...calm, scouts: true }), "danger"); assert.equal(mood({ ...calm, raid: true, blow: 60 }), "danger"); assert.equal(mood({ ...calm, raid: true, blow: 2 }), "battle"); assert.equal(mood({ ...calm, blow: 2 }), "day");
});
test("a piece just heard is not picked again while there are others", () => {
  const heard = []; for (let i = 0; i < 60; i++) { const n = pick("day", heard); assert.ok(!heard.slice(-4).includes(n), n); heard.push(n); if (heard.length > 4) heard.shift(); } assert.equal(pick("danger", ["calm-before-storm"]), "calm-before-storm"); assert.equal(pick("battle", ["taiko-1", "taiko-2"]), "taiko-1");
});
test("silent, and nothing fetched, until he turns it on", () => { const { m, ac, made } = rig(); m.hear(calm); assert.equal(made.length, 0); m.turn(true, ac); m.hear(calm); assert.equal(made.length, 1); assert.ok(made[0].playing); m.turn(false, ac); m.hear(calm); assert.equal(made.length, 1); assert.equal(m.cur, null); });
test("a calm piece ends, the land is quiet a while, then another comes; the hour changing never cuts one short", () => {
  const { m, ac, made, pass } = rig(); m.turn(true, ac); m.hear(calm); m.hear({ ...calm, hour: 18 }); assert.equal(made.length, 1); assert.ok(m.cur); made[0].onended(); assert.equal(m.cur, null); m.hear({ ...calm, hour: 18 }); assert.equal(made.length, 1); pass(16); m.hear({ ...calm, hour: 18 }); assert.equal(made.length, 2); assert.ok(PLAYS.dusk.includes(made[1].n));
});
test("a raid: the warning, the fight without a gap, the call when it is beaten, then quiet", () => {
  const { m, ac, made, pass } = rig(); m.turn(true, ac); m.hear(calm); m.hear({ ...calm, scouts: true }); assert.equal(made.at(-1).n, "calm-before-storm"); m.hear({ ...calm, raid: true, blow: 0 }); assert.ok(PLAYS.battle.includes(made.at(-1).n)); const first = made.at(-1); first.onended(); m.hear({ ...calm, raid: true, blow: 0 }); assert.notEqual(made.at(-1).n, first.n); assert.ok(PLAYS.battle.includes(made.at(-1).n));
  m.over(true); assert.equal(made.at(-1).n, "victorious"); const n = made.length; m.hear(calm); assert.equal(made.length, n); made.at(-1).onended(); m.hear(calm); assert.equal(made.length, n); pass(9); m.hear(calm); assert.equal(made.length, n + 1);
});
test("raiders who got away earn no trumpet, and the danger music goes", () => { const { m, ac, made } = rig(); m.turn(true, ac); m.hear({ ...calm, scouts: true }); m.over(false); assert.equal(made.at(-1).n, "calm-before-storm"); m.hear(calm); assert.equal(m.cur, null); });
test("every track named is there, credited, and none is stray", () => {
  const dir = new URL("../../audio/fort/", import.meta.url), files = readdirSync(dir).filter((f) => f.endsWith(".webm")).map((f) => f.slice(0, -5)).sort(), credit = readFileSync(new URL("CREDITS.md", dir), "utf8"); assert.deepEqual(files, Object.keys(TRACKS).sort()); assert.deepEqual([...new Set(Object.values(PLAYS).flat())].sort(), files);
  for (const f of files) { assert.ok(credit.includes("`" + f + "`"), f); const n = statSync(new URL(f + ".webm", dir)).size; assert.ok(n > 3e5 && n < 3e6, f + " " + n); } for (const w of ["creativecommons.org/licenses/by-sa/3.0", "Wildfire Games", "wildfiregames.com"]) assert.ok(credit.includes(w), w);
  const page = readFileSync(new URL("../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8"); assert.ok(page.includes("http://creativecommons.org/licenses/by-sa/3.0/") && page.includes("http://www.wildfiregames.com/"));
});
/* ---------- recorded sounds of work and battle ---------- */
const { Sound } = await import("../../pillars/mythos/fort/js/sound.js"); const { TAKES } = await import("../../pillars/mythos/fort/js/takes.js");
test("every recorded sound the game asks for is there, credited, and its takes are short", () => { const dir = new URL("../../audio/fort/sounds/", import.meta.url), files = readdirSync(dir).map((f) => f.replace(".webm", "")).sort(), credit = readFileSync(new URL("../CREDITS.md", dir), "utf8"), code = readFileSync(new URL("../../pillars/mythos/fort/js/sound.js", import.meta.url), "utf8") + readFileSync(new URL("../../pillars/mythos/fort/js/main.js", import.meta.url), "utf8") + readFileSync(new URL("../../pillars/mythos/fort/js/hearing.js", import.meta.url), "utf8"), loops = files.filter((k) => k.startsWith("loop-")); assert.deepEqual(files.filter((k) => !loops.includes(k)), Object.keys(TAKES).sort()); assert.deepEqual(loops, ["loop-cart", "loop-fire", "loop-market", "loop-mill", "loop-tavern"]); for (const k of loops) assert.ok(credit.includes("`" + k + "`"), k); for (const k of Object.keys(TAKES)) { assert.ok(credit.includes("`" + k + "`"), k); assert.ok(code.includes(`"${k}"`), k + " is never played"); for (const [a, d] of TAKES[k]) assert.ok(a >= 0 && d > .02 && d <= 4, k); } });
test("until a recording has arrived the made sound stands in, and nothing is asked for while the sound is off", () => { const s = new Sound(); let asked = 0; const keep = globalThis.fetch; globalThis.fetch = () => { asked++; return new Promise(() => {}); }; try { assert.equal(s.take("wood"), true); assert.equal(asked, 0); s.on = true; s.ac = { state: "running", currentTime: 0 }; assert.equal(s.take("wood"), false); assert.equal(asked, 1); assert.equal(s.take("wood"), false); assert.equal(asked, 1); } finally { globalThis.fetch = keep; } });
