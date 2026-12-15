#!/usr/bin/env node
/* Generates one transition descriptor per destination that has no flagship pilot, from city-atlas/atlas.json (stable IDs, routes, landmark focus,
   emblem) and the Grok destination catalogue (district style family, entry description, accent). Deterministic: same inputs, same bytes.
   Each destination also names its bespoke threshold scene (pilots/scenes.mjs) and its interior status (planned until a reviewed interior exists).
   Usage: node lab/transitions/tools/gen-descriptors.mjs <catalogue.v1.json>      writes lab/transitions/descriptors/city/<id>.json
   Titan and Midas get threshold-only descriptors: external-gateway routes, no destination reads (V4.1 protected gateways). */
import fs from "node:fs";
import { JOURNEY_IDS } from "../pilots/scenes.mjs";
const HERE = new URL("../", import.meta.url), ROOT = new URL("../../", HERE);
const cat = JSON.parse(fs.readFileSync(process.argv[2] || new URL("docs/agents/grok/destination-catalogue/destination-catalogue.v1.json", ROOT), "utf8"));
const atlas = JSON.parse(fs.readFileSync(new URL("city-atlas/atlas.json", ROOT), "utf8"));
const manifest = JSON.parse(fs.readFileSync(new URL("kit/media/manifest.json", ROOT), "utf8"));
const assets = new Set(manifest.assets.map((a) => a.id));
const PILOTS = new Set(["titan", "athenaeum", "foundry", "hearth", "mythos"]); // flagships keep their own descriptors
const EXIT = { "celestial-lens": "IRIS", "library-portico": "HORIZON", "council-threshold": "VEIL", "warm-house-light": "VEIL", "clock-courier": "HORIZON", "stone-arch": "SHAFT", "curtain-stage": "VEIL", "forge-workbench": "SHAFT", "water-gangway": "HORIZON" };
const GRAMMAR = { "celestial-lens": ["approach", "landmark-match", "threshold", "arrival"], "council-threshold": ["landmark-match", "threshold", "arrival"], "clock-courier": ["approach", "threshold", "arrival"], "forge-workbench": ["landmark-match", "threshold", "arrival"], "water-gangway": ["approach", "landmark-match", "threshold", "arrival"] };
const ID_NOTE = { midas: "Protected: any future interior stays neutral and launches the gateway." };
const out = new URL("descriptors/city/", HERE); fs.mkdirSync(out, { recursive: true });
const written = [];
for (const id of cat.order) {
  if (PILOTS.has(id)) continue;
  const c = cat.destinations[id], p = atlas.pillars[id];
  if (!c || !p) throw new Error("catalogue and atlas disagree on " + id);
  const fam = c.journey.entryTransition.styleFamily;
  const ext = /^https:\/\//.test(p.route || "");
  const plate = assets.has("worlds/remaster-" + id + "@1") ? "worlds/remaster-" + id + "@1" : null;
  const focal = { x: +p.focusUV[0].toFixed(3), y: +p.focusUV[1].toFixed(3) };
  const variant = (extra) => ({ ...(plate ? { plate } : {}), fit: "cover-focal", focal, ...extra });
  const d = {
    $schema: "../../schema/transition-descriptor.v1.schema.json", descriptor: "prometheus.transition", version: 1,
    id: "tx.city~" + id + "." + fam + ".v1",
    origin: { scene: "exterior:" + id, anchor: "WORLD" },
    destination: { pillar: id, scene: "exterior:" + id, route: ext ? p.route : "../../pillars/" + id + "/", routeKind: ext ? "external-gateway" : "hub-page",
      note: (ext ? "Protected gateway: threshold gesture only; navigates to the public address and reads nothing from the app. " : "Threshold gesture only; shows no " + p.name + " data. ") + (p.route ? "" : "The atlas lists no route yet, so this is a lab/threshold descriptor until the app exists. ") + "Landmark: " + p.exterior.entry + "." },
    style: { signature: fam, family: fam, grammar: GRAMMAR[fam] || ["approach", "landmark-match", "threshold", "arrival"], motif: c.journey.entryTransition.description.slice(0, 480),
      pilot: "district", params: { family: fam, accent: c.palette.accent, focal, emblem: p.path, seed: id.split("").reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 9973, scene: id, name: p.name, interior: "planned", ...(JOURNEY_IDS.includes(id) ? { journey: ["threshold", "passage", id === "midas" ? "neutral-vestibule" : "interior-preview", "open"] } : {}) },
      interaction: c.journey.environmentalInteraction.axes.trigger + " (pointer or tilt steers pilots/scenes.mjs#" + id + "; never required; tap/key skips)" },
    anchors: { entry: "WORLD", exit: EXIT[fam] },
    levels: { direct: { durationMs: 0 }, expressive: { durationMs: 1100, layers: ["procedural:district." + fam] }, immersive: { durationMs: JOURNEY_IDS.includes(id) ? 6000 : 3400, layers: [...(plate ? ["plate"] : []), "procedural:district." + fam] } },
    variants: { portrait: variant({}), landscape: variant({}), ultrawide: { inherit: "landscape", fit: "contain-with-wings" } },
    accessibility: { reducedMotion: plate ? "poster-crossfade" : "fade", reducedMotionMs: 220, flashSafe: true, announce: "Opening " + p.name },
    audio: { default: "off", source: "none" },
    resources: { maxBytes: plate ? 900000 : 0, requiresWebGL: false, prefetch: plate ? "on-intent" : "none", readsDestinationData: false },
    fallback: { order: plate ? ["procedural", "poster", "instant"] : ["procedural", "instant"], assetTimeoutMs: 900, hardCapMs: JOURNEY_IDS.includes(id) ? 7500 : 4900, offline: "procedural" },
    provenance: "lab/transitions/PROVENANCE.md#district-pilot",
    interior: { status: "planned", preview: "procedural-placeholder", note: ID_NOTE[id] || "V4.1: 42 interiors are outstanding; the arrival scene is a labelled placeholder preview, not a built interior." },
  };
  fs.writeFileSync(new URL(id + ".json", out), JSON.stringify(d, null, 2) + "\n"); written.push(id);
}
console.log("wrote " + written.length + " descriptors to descriptors/city/");
