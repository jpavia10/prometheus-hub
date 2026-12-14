/* Midas is a protected gateway (V4.1): its journey is stone and light only, its third act is a neutral vestibule, and
   nothing in it reads, draws or names app content. Grok, 14 Dec 2026. Run: node --test proofs/unit/grok-midas-neutral.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { JOURNEYS, NEUTRAL, SCENES } from "../../lab/transitions/pilots/scenes.mjs";
const ROOT = new URL("../../", import.meta.url);
const d = JSON.parse(fs.readFileSync(new URL("lab/transitions/descriptors/city/midas.json", ROOT), "utf8"));
test("midas is the neutral protected journey", () => {
  assert.ok(NEUTRAL.includes("midas"));
  assert.equal(JOURNEYS.midas.neutral, true);
  assert.deepEqual(d.style.params.journey, ["threshold", "passage", "neutral-vestibule", "open"]);
  assert.equal(d.destination.routeKind, "external-gateway");
  assert.equal(d.resources.readsDestinationData, false);
  assert.equal(d.audio.source, "none");
});
test("midas scene and journey draw no text, images or network content", () => {
  const src = [SCENES.midas, JOURNEYS.midas.passage, JOURNEYS.midas.interior].map(String).join("\n");
  for (const bad of ["fillText", "strokeText", "drawImage", "fetch(", "XMLHttpRequest", "localStorage", "indexedDB", "Image(", "import("]) assert.ok(!src.includes(bad), "midas uses " + bad);
  assert.ok(!/coin|ledger|money|price|balance|\$|€|£/i.test(src.replace(/\/\/[^\n]*/g, "")), "midas code names app-shaped content");
});
test("only protected destinations are neutral", () => { assert.deepEqual([...NEUTRAL], ["midas"]); });
