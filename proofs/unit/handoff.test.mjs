// The hub's hand-off (sessionStorage "prometheus.handoff") has one reader per page. kit/kit.js fills a pillar's first field 80 ms after it
// loads, which is after a classic script's own reader but can be before a module's: a pillar whose reader is in a module says so on its
// <body data-own-handoff>, or the kit takes the words first and they are lost (live proof CORE-5, Athenaeum, 11 Dec 2026).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

test("a pillar that reads the hand-off in a module claims it, so the kit's generic reader leaves it alone", () => {
  const missing = [];
  for (const dir of fs.readdirSync(path.join(ROOT, "pillars"))) {
    const page = path.join("pillars", dir, "index.html"); if (!fs.existsSync(path.join(ROOT, page))) continue;
    const html = read(page);
    for (const [, src] of html.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)) {
      const file = path.join("pillars", dir, src); if (!fs.existsSync(path.join(ROOT, file))) continue;
      if (/getItem\(\s*["']prometheus\.handoff["']/.test(read(file)) && !/<body[^>]*\sdata-own-handoff/.test(html)) missing.push(`${dir} (${src})`);
    }
  }
  assert.deepEqual(missing, [], "these read the hand-off in a module without data-own-handoff on <body>");
});

test("the kit skips a page that claims the hand-off, and never drops words it has nowhere to put", () => {
  const kit = read("kit/kit.js"), at = kit.indexOf('var rawH = sessionStorage.getItem("prometheus.handoff")');
  assert.ok(at > 0);
  const block = kit.slice(at - 400, at + 1600);
  assert.match(block, /data-own-handoff/);
  const take = block.indexOf('sessionStorage.removeItem("prometheus.handoff")'), found = block.indexOf("if (target)");
  assert.ok(take > found && found > 0, "the hand-off is removed only once a field was found");
});
