// A pillar's picture (kit/stage.js) holds its place from the first paint: every page that loads the stage has one reserved slot right
// after its hero and before its content, so the picture arriving after the data scripts does not push the page down (Odyssey's live
// PERF-2 layout shift of 0.40 on a cold visit, 11 Dec 2026).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");

test("every page with a stage reserves its slot after the hero, before the content", () => {
  const bad = [];
  let n = 0;
  for (const dir of fs.readdirSync(path.join(ROOT, "pillars"))) {
    const f = path.join(ROOT, "pillars", dir, "index.html"); if (!fs.existsSync(f)) continue;
    const s = fs.readFileSync(f, "utf8"); if (!/kit\/stage\.js/.test(s)) continue; n++;
    const slots = s.match(/<section class="pk-stage" data-stage-slot[^>]*>/g) || [];
    const at = s.indexOf("data-stage-slot"), hero = s.search(/<section class="[^"]*\bhero\b/), main = s.indexOf('<main id="app"');
    if (slots.length !== 1) bad.push(`${dir}: ${slots.length} slots`);
    else if (!(hero >= 0 && hero < at && at < main)) bad.push(`${dir}: slot not between hero and content`);
    else if (!/<div class="pk-stage-frame"><\/div><div class="pk-stage-reads"><\/div><\/section>/.test(s.slice(at))) bad.push(`${dir}: slot lacks its frame and readouts`);
  }
  assert.ok(n >= 20, `${n} pages with a stage`);
  assert.deepEqual(bad, []);
});

test("the stage adopts the slot instead of inserting a section, and the CSS holds the readouts' height while empty", () => {
  const js = fs.readFileSync(path.join(ROOT, "kit/stage.js"), "utf8"), css = fs.readFileSync(path.join(ROOT, "kit/prometheus.css"), "utf8");
  assert.match(js, /querySelector\("section\.pk-stage\[data-stage-slot\]"\)/);
  assert.match(js, /removeAttribute\("data-stage-slot"\)/);
  assert.match(css, /\.pk-stage-reads:empty \{ min-height: var\(--stage-reads, 82px\)/);
  assert.match(css, /html\.is-embed \.pk-stage\[data-stage-slot\] \{ display: none; \}/);
});


test("Kin's old mixed instrument stays suspended; its place (21 Dec 2026) draws in the reserved slot instead",()=>{
 const page=fs.readFileSync(path.join(ROOT,"pillars/kin/index.html"),"utf8");
 assert.doesNotMatch(page,/<script[^>]+src="(?:\.\.\/\.\.\/kit\/)?stage\.js"/);
 const slot=page.match(/<section class="pk-stage"[^>]*>/g)||[];
 assert.equal(slot.length,1);
 assert.match(slot[0],/data-stage-slot/);
 assert.match(page,/<body[^>]* data-place/);
 assert.match(page,/<nav id="kin-workspaces" aria-label="Kin workspaces"/);
 assert.ok(page.indexOf('<nav id="kin-workspaces"')>page.indexOf('<section class="hero">'));
 assert.ok(page.indexOf('<nav id="kin-workspaces"')<page.indexOf('<main id="app"'));
 assert.ok(fs.existsSync(path.join(ROOT,"pillars/kin/stage.js")),"suspended original source is retained");
});

/* A place (kit/place.js, 21 Dec 2026) holds every part's room from the first paint, in reading order, and says where its painted object is. */
test("every place reserves its next thing and its shelves between the scene and the pillar's own tools", () => {
  const bad = []; let n = 0;
  for (const dir of fs.readdirSync(path.join(ROOT, "pillars"))) {
    const f = path.join(ROOT, "pillars", dir, "index.html"); if (!fs.existsSync(f)) continue; const s = fs.readFileSync(f, "utf8"); if (!/<body[^>]* data-place/.test(s)) continue; n++;
    const at = ["<section class=\"hero", "data-stage-slot", "data-place-now", "data-place-shelves", "<main id=\"app\""].map((k) => s.indexOf(k));
    if (at.some((x, i) => x < 0 || (i && x < at[i - 1]))) bad.push(`${dir}: parts missing or out of order`);
    const fo = /data-focus="([\d.]+)"/.exec(s); if (!fo || +fo[1] < 0.1 || +fo[1] > 0.9) bad.push(`${dir}: no focus`);
    const js = ["kit/kit.js", "kit/stage.js", "kit/place.js"].map((k) => s.indexOf(k)); if (js.some((x, i) => x < 0 || (i && x < js[i - 1]))) bad.push(`${dir}: kit, stage, place must load in that order`);
    if (s.indexOf("kit/prometheus.css") > s.indexOf("kit/place.css") || s.indexOf("kit/place.css") > s.indexOf('href="app.css"')) bad.push(`${dir}: styles out of order`);
    if (/id="field"/.test(s)) bad.push(`${dir}: the drifting field covers the painting`);
  }
  assert.ok(n >= 1); assert.deepEqual(bad, []);
});
