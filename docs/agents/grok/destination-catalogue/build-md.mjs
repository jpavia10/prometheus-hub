#!/usr/bin/env node
// Generates DESTINATION_CATALOGUE.md from destination-catalogue.v1.json (the JSON is the source of truth).
// Usage: node docs/agents/grok/destination-catalogue/build-md.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const c = JSON.parse(fs.readFileSync(path.join(here, 'destination-catalogue.v1.json'), 'utf8'));
const first = (t) => { const m = t.match(/^(.+?[.;:])(\s|$)/); return (m ? m[1] : t).replace(/[.;:]$/, ''); };
const cell = (t) => t.replace(/\|/g, '/');
let o = '';
o += '<!-- doc-status: proposal for review; companion to V4.1, not a competing specification; generated from destination-catalogue.v1.json -->\n';
o += '# Destination design catalogue (companion to V4.1)\n\n';
o += 'Author: Grok, 14 Dec 2026. Status: **proposal for independent review**; no part of it is approved, merged or implemented.\n\n';
o += 'This is the P5 design language for all **42 destinations** and **9 districts**, indexed by the stable pillar IDs of ' + c.complements.doc + ' (Drive ' + c.complements.driveFileId + ', SHA-256 ' + c.complements.sha256 + '). ';
o += 'V4.1 stays the master specification: this catalogue only adds candidate experiential identities (the Dec 14 commission P5 asks for one distinct identity per destination; V4.1 §8.2 supplies the district motifs used here). It nominates nothing and authorises nothing (V4.1 "How to use", authority 1).\n\n';
o += '- Machine-readable source: `destination-catalogue.v1.json` (schema: `destination-catalogue.schema.json`). Check it with `node docs/agents/grok/destination-catalogue/validate.mjs`.\n';
o += '- Roster source: `city-atlas/atlas.json` (42 pillar IDs in nine districts) cross-checked with the V4.1 §9.1 locator table. Order is the V4.1 canonical city order.\n';
o += '- Design contract: cool midnight ground, pearl type, **no neon**, Outfit font. Every accent below is a muted replacement for the accent token only (V4.1 §3.1).\n';
o += '- Not in scope: Hub desk, retired Money, paused Fleet Command (no entries). No currencies, login rewards, scores, streaks or collectibles anywhere.\n\n';
o += '## Three experiential levels\n\n';
for (const [k, v] of Object.entries(c.experienceLevels)) o += '- **' + k[0].toUpperCase() + k.slice(1) + '**: ' + v + '\n';
o += '\nEvery entry transition names a *style family* (V4.1 §8.2 district motifs) and, for Titan, Athenaeum and Foundry, a *pilot style reference* to the separate branch `grok/transition-system`. This catalogue describes those only as styles; it implements none of them.\n\n';
o += '## Boundaries in force\n\n';
for (const [k, v] of Object.entries(c.boundariesInForce)) o += '- **' + k + '**: ' + v + '\n';
o += '\n## The nine style families\n\n| Family | District | Motif |\n|---|---|---|\n';
for (const [k, v] of Object.entries(c.styleFamilies)) o += '| ' + k + ' | ' + v.district + ' | ' + cell(v.motif) + ' |\n';
o += '\n## The 42 destinations at a glance\n\nEach row is the headline only; the JSON holds all nine fields (emotional character, architectural threshold, entry transition, signature visual, signature sound, environmental interaction, application transition, return experience, reduced-motion alternative) plus boundaries.\n';
for (const d of c.districts) {
  o += '\n### ' + d.name + ' (' + d.id + ', family: ' + d.styleFamily + ')\n\n';
  o += '| # | ID | Class | Emotional character | Signature visual | Interaction primitives (trigger / medium / reveal) |\n|---|---|---|---|---|---|\n';
  for (const id of d.pillarIds) {
    const e = c.destinations[id];
    o += '| ' + String(e.v41.ordinal).padStart(2, '0') + ' | `' + id + '` ' + cell(e.name) + ' | ' + e.v41.tier + ' / ' + e.v41.privacyClass + ' | ' + cell(first(e.identity.emotionalCharacter)) + ' | ' + cell(first(e.identity.signatureVisual)) + ' | ' + e.journey.environmentalInteraction.primitives.join(', ') + ' (' + e.journey.environmentalInteraction.axes.trigger + ' / ' + e.journey.environmentalInteraction.axes.medium + ' / ' + e.journey.environmentalInteraction.axes.reveal + ') |\n';
  }
}
o += '\n## Worked example: all nine fields for one destination\n\n';
const ex = c.destinations.observatory;
o += '**' + ex.name + ' (`observatory`)**\n\n';
o += '- Emotional character: ' + ex.identity.emotionalCharacter + '\n- Architectural threshold: ' + ex.identity.architecturalThreshold + '\n- Entry transition (' + ex.journey.entryTransition.styleFamily + '): ' + ex.journey.entryTransition.description + '\n- Signature visual: ' + ex.identity.signatureVisual + '\n- Signature sound: ' + ex.identity.signatureSound + '\n- Environmental interaction: ' + ex.journey.environmentalInteraction.description + '\n- Application transition: ' + ex.journey.applicationTransition + '\n- Return experience: ' + ex.journey.returnExperience + '\n- Reduced-motion alternative: ' + ex.reducedMotionAlternative + '\n';
o += '\n## Relationship to V4.1 and other agents\n\n';
o += '- Every entry cites V4.1 §9.1 (ledger row), §9.2 (brief), §8 (district table), §8.2 (motif grammar) and §3.1 (tokens) in its `v41.refs`.\n- Navigation, finder and routes stay with ChatGPT; the shared atmosphere runtime with Carbon; lighting, masks and depth with Neon; Mythos R1 with Claude Duet; independent acceptance with Muse. Nothing here asks them to change. Interior art direction still waits for G3 creative approval and the Athenaeum pilot (V4.1 C1).\n- Scene text is design copy, not product copy. Any narrative that appears in a future scene must be sourced or labelled fictional. Scenes never read, imply or are driven by private records (V4.1 §8.2).\n- Reduced motion, save-data and scene-free modes always resolve to a still with a short crossfade and a plain list or button equivalent for every interaction.\n';
fs.writeFileSync(path.join(here, 'DESTINATION_CATALOGUE.md'), o);
console.log('wrote DESTINATION_CATALOGUE.md', o.length);
