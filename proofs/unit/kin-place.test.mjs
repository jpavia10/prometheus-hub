// Kin as a place (22 Dec 2026): nothing about the family is invented. Every line written for the room repeats a record that says it, every
// picture and paper on the shelves exists, no face at the window is cut by the frame or hidden by a lamp, family days and planner days stay apart,
// and the research's own notes never reach a person's page.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");
const KIN = path.join(ROOT, "pillars/kin"), read = (f) => fs.readFileSync(path.join(KIN, f), "utf8"), has = (f) => fs.existsSync(path.join(KIN, f));

function room(items = [], people = []) {
  const el = () => ({ append() {}, before() {}, querySelector: () => null, classList: { toggle() {} } });
  const w = { URLSearchParams, Date, Math, JSON, Map, Set, console, location: { search: "?today=2026-12-22" }, document: { querySelector: () => null, getElementById: () => null, body: el() }, addEventListener() {} }; w.window = w;
  w.PK = { place: (o) => { w.placed = o; return { refresh() {} }; }, store: () => ({ get: (k, d) => d, set() {} }), h: el, day: (d) => { d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; } };
  w.KIN = { data: () => ({ items, people, school: [], trips: [], schoolCal: null }) };
  const c = vm.createContext(w); for (const f of ["lineage/data.js", "lineage/album.js", "lineage/stories.js", "lineage/kinship.js", "family.js", "room.js"]) vm.runInContext(read(f), c, { filename: f });
  w.KINROOM.place({}); return w;
}
const W = room(), F = W.KINFAM, R = W.KINROOM;
const recordOf = (id) => { const s = F.L.stories.find((x) => x.id === id), p = F.P[id], i = F.ITEM[id]; return [p && [p.summary, p.note].join(" "), i && i.cap, s && s.lead].filter(Boolean).join(" "); };

test("every line said about someone is in the record it names", () => {
  for (const [id, [line, from, words]] of Object.entries(F.SAID)) { assert.ok(F.P[id], id); assert.ok(line.length > 20 && line.length < 130, id); assert.ok(recordOf(from).includes(words), `${id}: "${words}" is not in ${from}`); if (F.ITEM[from]) assert.ok(F.ITEM[from].ppl.includes(id), `${id} is not in ${from}`); }
});

test("every day of the year comes from a dated event or from words on a record, and reads as a real date", () => {
  for (const [id, kind, date, from, words] of F.DAYS_SAID) { assert.ok(F.P[id], id); assert.ok(["born", "married", "died"].includes(kind)); assert.ok(recordOf(from).includes(words), `${id} ${kind}: "${words}" is not in ${from}`); assert.ok(words.includes(String(+date.slice(8))) && words.includes(date.slice(0, 4)) && words.includes(F.MONTHS[+date.slice(5, 7) - 1].slice(0, 3)), `${id}: ${date} is not what "${words}" says`); }
  assert.ok(F.DAYS.length >= 40); const seen = new Set();
  for (const d of F.DAYS) { assert.ok(!isNaN(Date.parse(d.date)) && new Date(d.date + "T12:00:00Z").toISOString().startsWith(d.date), d.date); assert.ok(d.who.every((q) => F.P[q])); const k = [d.kind, d.date, d.who.join()].join(); assert.ok(!seen.has(k), k); seen.add(k); if (d.kind === "born") assert.ok(!d.who.some((q) => F.P[q].living), "a living person's birthday is never shown"); }
  assert.ok(!F.DAYS.some((d) => d.who.includes("P-anderson")), "a birth with two possible dates has no day");
});

test("there is someone to meet every day, and on a day with a record it is that person", () => {
  for (let i = 0; i < 366; i++) { const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), m = F.meet(d); assert.ok(F.P[m.id] && m.line.length > 15, d); assert.ok(!F.P[m.id].living, d); if (m.day) assert.equal(m.day.md, d.slice(5)); }
  assert.ok(F.LINEUP.length >= 8); for (const id of F.LINEUP) assert.ok(F.FACE[id] && F.STORY[id], id); assert.equal(F.meet("2027-05-16").id, "P-joseph"); assert.match(F.meet("2027-05-16").line, /born .*1893/);
});

test("the research's own notes stay off a person's page", () => {
  const bad = /Muse|Gemini|Claude's|\b[CHLQ]\d{1,2}\b|GEM-|compiled|\(\s*\)|\(\s*;| ,|undefined/; const all = [];
  for (const p of F.L.people) all.push([p.id, p.summary], [p.id, p.note]); for (const e of F.L.events) all.push([e.id, e.conclusion]); for (const i of F.items) all.push([i.id, i.cap]); for (const s of F.L.stories) { all.push([s.id, s.lead]); s.chapters.forEach((c) => all.push([s.id + " " + c.title, c.text])); } for (const q of F.L.questions) all.push([q.id, q.q]); for (const c of F.L.conflicts) all.push([c.id, c.q], [c.id, c.conclusion]);
  for (const [id, t] of all) if (t) { const p = F.plain(t); assert.doesNotMatch(p, bad, `${id}: ${p.slice(0, 160)}`); }
  for (const s of F.L.stories) for (const c of s.chapters) assert.ok(F.plain(c.text).length > c.text.length * 0.8, `${s.id} ${c.title} lost too much`);
  for (const p of F.L.people) if (p.summary) assert.ok(F.plain(p.summary).length > 0, p.id);
});

test("relationships and years read as words", () => {
  assert.equal(F.rel("P-ada"), "Your great-great-grandmother, on your father's side"); assert.equal(F.rel("P-peterc"), "Your 4 times great-grandfather, on your father's side"); assert.equal(F.rel("P-self"), "You"); assert.equal(F.years("P-billc"), "1867 to 1965"); assert.equal(F.years("P-ada"), "Born about 1893"); assert.equal(F.years("P-father"), "", "nothing about a living person's age");
  for (const p of F.L.people) { assert.doesNotMatch(F.rel(p.id), /×|undefined/); const s = F.span(p.id); if (s.born && s.died) assert.ok(s.died[0] >= s.born[0] && s.died[0] - s.born[0] < 112, `${p.id} ${JSON.stringify(s)}`); }
});

test("everyone at the window is a real photograph, with every face whole behind the glass", () => {
  assert.ok(R.VISITORS.length >= 12); assert.equal(new Set(R.VISITORS.map((v) => v.id)).size, R.VISITORS.length);
  for (const v of R.VISITORS) {
    const i = R.itemOf(v.pic); assert.ok(i, v.id); assert.ok(has(`scene/v-${v.id}.webp`), v.id); assert.ok(has(`lineage/docs/${i.img}.webp`), i.img); assert.ok(v.faces.length >= Math.max(1, v.who.length)); for (const q of v.who) assert.ok((i.ppl || []).includes(q) || new RegExp(`\\b${F.first(q)}\\b`).test(i.cap), `${q} is not named in ${v.pic}`);
    for (const [x, y, w, h] of v.faces) { assert.ok(x >= -1 && y >= 0 && x + w <= 433 && y + h <= 372, `${v.id}: a face runs out of the window`); assert.ok(x + w <= 219 || x >= 258, `${v.id}: a face is behind the bar`); }
  }
});

test("the month keeps the family's days and the planner's apart", () => {
  const w = room([{ id: "a", title: "Dentist", kind: "appointment", who: "k", date: "2027-02-09", time: "10:30" }], [{ id: "k", name: "Sam", born: "2018-02-16" }]), m = w.KINROOM.month("2027-02-01"), day = (n) => m.weeks.flat().find((d) => d && d.n === n);
  assert.equal(m.name, "February"); assert.ok(m.weeks.every((x) => x.length === 7)); assert.equal(m.weeks.flat().filter(Boolean).length, 28); assert.equal(day(9).home.join(), "10:30 · Dentist · for Sam"); assert.ok(day(9).family.some((d) => d.who.includes("P-joy"))); assert.equal(day(16).family, null); assert.equal(day(16).home.join(), "Sam turns 9"); assert.equal(day(10).home, null);
});

test("the shelves are stocked, and every item has its picture and somewhere to go", () => {
  const S = W.placed.shelves(); assert.deepEqual([...S.map((s) => s.id)], ["faces", "stories", "decades", "papers", "places", "ask"]);
  for (const s of S) { assert.ok(s.items.length >= 6, s.id); assert.equal(new Set(s.items.map((i) => i.id)).size, s.items.length, s.id); for (const i of s.items) { assert.equal(typeof i.open, "function"); assert.ok(i.title && !/[—]|undefined/.test(i.title + (i.sub || "")), i.id); if (i.art.src) assert.ok(has(i.art.src), i.art.src); } }
  for (const [s, img] of R.PAPERS) { assert.ok(F.SRC[s] && F.SRC[s].img.includes(img), s); assert.ok(has(`lineage/docs/${img}.webp`)); } for (const [i, , pl] of R.PLACES) { assert.ok(F.ITEM[i], i); if (pl) assert.ok(F.PL[pl], pl); } for (const [q] of R.ASK) assert.ok(F.L.questions.some((x) => x.id === q), q);
});

test("the room loads the scene, never the old mixed picture, and its artwork is light", () => {
  const page = read("index.html"); assert.match(page, /<body[^>]* data-place/); assert.match(page, /<script src="scene\.js">/); assert.doesNotMatch(page, /<script[^>]+src="stage\.js"/); assert.ok(has("stage.js"));
  const order = ["family.js", "room.js", "pages.js", "scene.js"].map((f) => page.indexOf(`src="${f}"`)); assert.ok(order.every((x, i) => x > 0 && (!i || x > order[i - 1])));
  let n = 0; for (const f of fs.readdirSync(path.join(KIN, "scene"))) if (f.endsWith(".webp")) n += fs.statSync(path.join(KIN, "scene", f)).size; assert.ok(n < 600e3, `${n} bytes`);
  const owns = JSON.parse(read("pillar.json")).owns; for (const k of ["window", "albumNotes"]) assert.ok(owns.includes("prometheus.kin." + k), k);
  for (const f of ["index.html", "room.js", "pages.js", "kin-observatory.js"]) assert.doesNotMatch(read(f), /Dynasty|Sovereign|Hall of|bloodline|—/, f);
});

test("the tree is walked one person at a time, and everyone can be reached", () => {
  const seen = new Set([F.root]), q = [F.root]; while (q.length) { const k = F.kin(q.shift()); for (const n of [...k.parents, ...k.children, ...k.partners.map((x) => x.id), ...k.siblings]) if (!seen.has(n)) { seen.add(n); q.push(n); } } assert.equal(seen.size, F.L.people.length);
  for (const p of F.L.people) { const k = F.kin(p.id); assert.ok(k.parents.length <= 2 && k.partners.length <= 3 && k.siblings.length <= 5 && k.children.length <= 6, `${p.id} has more family than the walk has places for`); }
  const page = read("tree/index.html"), walk = read("tree/walk.js"); for (const s of ["kw-cv", "kw-path", "kw-open", "kw-all", "kw-3d", "kw-find", "tv-gl", "tv-dossier", "tv-back"]) assert.match(page, new RegExp(`id="${s}"`)); assert.doesNotMatch(page, /<script[^>]*src="(?:main|gfx|globe)\.js"/, "the 3D view is only loaded when it is asked for"); assert.match(walk, /tag\("main\.js", true\)/);
});

test("the tree, the album and the 3D view carry no year, count or helper's name of their own", () => {
  for (const f of ["tree/index.html", "album/index.html"]) { const t = read(f).replace(/<!--[\s\S]*?-->/g, ""); assert.doesNotMatch(t, /\b20\d\d\b|\b9(?:18|43)\b|Gemini|Claude|Muse|Loupe|Cinema|—/, f); }
  assert.match(read("tree/core.js"), /NOW = new Date\(\)\.getFullYear\(\)/); for (const f of ["album/album.css", "tree/walk.css", "tree/tree.css"]) assert.doesNotMatch(read(f), /text-transform:\s*uppercase/, f);
  for (const f of ["album/album.css", "tree/walk.css", "tree/tree.css", "room.css"]) for (const m of read(f).matchAll(/font(?:-size)?:[^;{}]*?\b(\d+(?:\.\d+)?)px/g)) assert.ok(+m[1] >= 13, `${f}: ${m[0]}`);
});
