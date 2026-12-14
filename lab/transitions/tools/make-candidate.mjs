#!/usr/bin/env node
/* Builds lab/integration/index.html, the ISOLATED integration candidate: the real Hub shell (index.html, unchanged
   viewer, Finder, First Fire, history) with <base href="../../"> so every relative URL resolves exactly as on the
   production page, plus ONE added line that loads the transition adapter. Re-run after index.html changes on main:
     node lab/transitions/tools/make-candidate.mjs
   The diff between index.html and the candidate is therefore the exact change proposed for ChatGPT to apply. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const src = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
if (!/<head>/i.test(src) || !/<\/head>/i.test(src)) throw new Error("index.html has no <head>");
let out = src.replace(/<html([^>]*)>/i, (m, a) => "<html" + a + " data-ptx-candidate>");
out = out.replace(/<head>/i, "<head><base href=\"../../\"><!-- Grok transition integration CANDIDATE, generated from index.html by lab/transitions/tools/make-candidate.mjs; not a production page -->");
out = out.replace(/<\/head>/i, "<script type=\"module\" src=\"lab/transitions/adapter/boot.mjs\"><\/script></head>");
fs.mkdirSync(path.join(ROOT, "lab/integration"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "lab/integration/index.html"), out);
console.log("wrote lab/integration/index.html (" + out.length + " bytes) from index.html (" + src.length + " bytes)");
