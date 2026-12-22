import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd());
const DELETED_KIT_FILES = [
  "kit/bridge.js",
  "kit/cockpit-core.js",
  "kit/search-index.js",
  "kit/civic-wealth-v2.js",
  "kit/creative-mind-v2.js",
  "kit/placeholder.css"
];

test("deleted dead kit files do not exist on disk", () => {
  for (const rel of DELETED_KIT_FILES) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), false, `${rel} should be deleted`);
  }
});

test("sw.js does not precache any deleted dead kit file", () => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  for (const rel of DELETED_KIT_FILES) {
    assert.equal(sw.includes(rel), false, `sw.js should not reference ${rel}`);
  }
});

test("every remaining kit/*.js and kit/*.css file has a live HTML loader or kit/kit.js dynamic loader", () => {
  const kitDir = path.join(ROOT, "kit");
  const kitFiles = fs.readdirSync(kitDir)
    .filter((f) => f.endsWith(".js") || f.endsWith(".css"))
    .sort();

  const htmlContents = [];
  (function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === ".git" || ent.name === "node_modules") continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.name.endsWith(".html")) htmlContents.push(fs.readFileSync(full, "utf8"));
    }
  })(ROOT);

  const kitJs = fs.readFileSync(path.join(kitDir, "kit.js"), "utf8");

  for (const file of kitFiles) {
    const loadedByHtml = htmlContents.some((html) => html.includes(`kit/${file}`));
    const loadedByKitJs = file === "audio.js" && kitJs.includes("./audio.js");
    assert.ok(loadedByHtml || loadedByKitJs, `kit/${file} has no HTML loader and is not dynamically loaded by kit/kit.js`);
  }
});
