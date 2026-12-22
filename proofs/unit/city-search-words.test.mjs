// The city's search finds a pillar by what it is for, not only by its name (22 Dec 2026: "insurance" found nothing).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const v = readFileSync(new URL("../../city-atlas/viewer.js", import.meta.url), "utf8");
const reg = JSON.parse(readFileSync(new URL("../../pillars.json", import.meta.url), "utf8"));

test("search reads each pillar's name and purpose from pillars.json and matches every word typed", () => {
  assert.match(v, /fetch\('pillars\.json'\)/);
  assert.match(v, /WORDS\[p\.id\]=\[p\.name,p\.shortName,p\.what\]\.join\(' '\)/);
  assert.match(v, /q\.split\(\/\\s\+\/\)\.filter\(Boolean\)\.every\(w=>hay\.includes\(w\)\)/);
});

test("the words a person would type reach the right pillar", () => {
  const hay = (id) => { const p = reg.pillars.find((x) => x.id === id); return [p.name, p.shortName, p.what].join(" ").toLowerCase(); };
  assert.ok(hay("aegis").includes("insurance"));
  assert.ok(hay("atlas").includes("pay"));
  assert.ok(hay("records").includes("paper"));
});
