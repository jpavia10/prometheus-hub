import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("fort100: Tour button uses current browser town name instead of hardcoded Show my town / Joseph's Fort", () => {
  const html = fs.readFileSync("pillars/mythos/fort/index.html", "utf8");
  assert.doesNotMatch(html, /aria-label="Show my town"/);
  assert.match(html, /id="show"[^>]*aria-label="Tour this town"/);
  const src = fs.readFileSync("pillars/mythos/fort/js/main.js", "utf8");
  assert.match(src, /const townName = \(C && C\.R\.called\) \|\| me\.name/);
  assert.match(src, /script\(\{ name: townName, heart: me\.heart, town: W\.towns\.joseph \}/);
  assert.match(src, /const sl = C && C\.R\.called \? `Tour \$\{C\.R\.called\}` : "Tour this town"/);
});
