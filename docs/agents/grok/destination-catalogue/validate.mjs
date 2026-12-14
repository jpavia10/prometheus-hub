#!/usr/bin/env node
// Validates destination-catalogue.v1.json: schema subset, roster identity against city-atlas/atlas.json,
// V4.1 ordering, protected boundaries, no excluded mechanics, no neon colours, distinct identities.
// Usage: node docs/agents/grok/destination-catalogue/validate.mjs   (exit 1 on any failure)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');
const cat = JSON.parse(fs.readFileSync(path.join(here, 'destination-catalogue.v1.json'), 'utf8'));
const schema = JSON.parse(fs.readFileSync(path.join(here, 'destination-catalogue.schema.json'), 'utf8'));
const atlas = JSON.parse(fs.readFileSync(path.join(root, 'city-atlas/atlas.json'), 'utf8'));
const errs = [];
const err = (m) => errs.push(m);

// minimal JSON Schema subset validator
function check(v, s, at) {
  if (s.$ref) s = s.$ref.split('/').slice(1).reduce((o, k) => o[k], schema);
  if (s.const !== undefined && v !== s.const) err(at + ': expected const ' + s.const);
  if (s.enum && !s.enum.includes(v)) err(at + ': ' + JSON.stringify(v) + ' not in enum');
  if (s.type) {
    const types = [].concat(s.type);
    const t = v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;
    if (!types.some((x) => x === t || (x === 'number' && t === 'integer'))) { err(at + ': type ' + t + ' not ' + types); return; }
  }
  if (typeof v === 'string') {
    if (s.minLength && v.length < s.minLength) err(at + ': shorter than ' + s.minLength);
    if (s.maxLength && v.length > s.maxLength) err(at + ': longer than ' + s.maxLength);
    if (s.pattern && !new RegExp(s.pattern).test(v)) err(at + ': pattern ' + s.pattern);
  }
  if (typeof v === 'number') { if (s.minimum !== undefined && v < s.minimum) err(at + ': < min'); if (s.maximum !== undefined && v > s.maximum) err(at + ': > max'); }
  if (Array.isArray(v)) {
    if (s.minItems && v.length < s.minItems) err(at + ': fewer than ' + s.minItems + ' items');
    if (s.maxItems && v.length > s.maxItems) err(at + ': more than ' + s.maxItems + ' items');
    if (s.items) v.forEach((x, i) => check(x, s.items, at + '[' + i + ']'));
  }
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const k of s.required || []) if (!(k in v)) err(at + ': missing ' + k);
    const keys = Object.keys(v);
    if (s.minProperties && keys.length < s.minProperties) err(at + ': fewer than ' + s.minProperties + ' properties');
    if (s.maxProperties && keys.length > s.maxProperties) err(at + ': more than ' + s.maxProperties + ' properties');
    for (const k of keys) {
      if (s.properties && s.properties[k]) check(v[k], s.properties[k], at + '.' + k);
      else if (s.additionalProperties === false) err(at + ': unexpected property ' + k);
      else if (s.additionalProperties && typeof s.additionalProperties === 'object') check(v[k], s.additionalProperties, at + '.' + k);
    }
  }
}
check(cat, schema, '$');

// roster identity: exactly the 42 atlas pillar ids, same districts, canonical V4.1 order
const atlasIds = Object.keys(atlas.pillars);
const ids = Object.keys(cat.destinations);
if (ids.length !== 42) err('catalogue has ' + ids.length + ' destinations, expected 42');
for (const id of atlasIds) if (!cat.destinations[id]) err('atlas id missing from catalogue: ' + id);
for (const id of ids) if (!atlas.pillars[id]) err('catalogue id not in atlas: ' + id);
const orderFromAtlas = atlas.districts.flatMap((d) => d.pillars);
if (JSON.stringify(cat.order) !== JSON.stringify(orderFromAtlas)) err('order differs from atlas district order');
cat.order.forEach((id, i) => { const d = cat.destinations[id]; if (d && d.v41.ordinal !== i + 1) err(id + ': V4.1 ordinal ' + d.v41.ordinal + ' != position ' + (i + 1)); });
for (const d of atlas.districts) for (const id of d.pillars) if (cat.destinations[id] && cat.destinations[id].districtId !== d.id) err(id + ': district mismatch');
if (cat.districts.length !== 9) err('expected 9 districts');
for (const id of ids) {
  const e = cat.destinations[id], a = atlas.pillars[id];
  if (e.id !== id) err(id + ': id field mismatch');
  if (a && (e.exterior.landmark !== a.landmark || e.exterior.entry !== a.exterior.entry)) err(id + ': exterior anchor drifted from atlas');
}

// protected and excluded
for (const id of ['titan', 'midas']) { const d = cat.destinations[id]; if (d.v41.privacyClass !== 'Protected-Gateway') err(id + ': must be Protected-Gateway'); if (!d.boundaries.some((b) => /Protected-Gateway/.test(b))) err(id + ': boundary must state Protected-Gateway'); }
for (const banned of ['fleet', 'money']) if (cat.destinations[banned]) err(banned + ' must not be a destination');
const kin = cat.destinations.kin;
if (!kin.boundaries.some((b) => /genealogy/i.test(b))) err('kin: must state the genealogy boundary');

// excluded mechanics and neon vocabulary in the creative text (boundaries may name them in the negative)
const banRx = /\b(scores?|points|xp|streaks?|achievements?|leaderboards?|badges?|loot|collectibles?|daily (?:reward|bonus)|login (?:reward|bonus)|currenc(?:y|ies)|neon)\b/i;
const creative = (d) => [d.identity.emotionalCharacter, d.identity.architecturalThreshold, d.identity.signatureVisual, d.identity.signatureSound, d.journey.entryTransition.description, d.journey.environmentalInteraction.description, d.journey.applicationTransition, d.journey.returnExperience, d.reducedMotionAlternative];
for (const id of ids) for (const t of creative(cat.destinations[id])) { const m = t.match(banRx); if (m) err(id + ': excluded vocabulary "' + m[0] + '" in creative text'); }

// colours: reject saturated or neon accents (HSL saturation <= 0.45, lightness 0.30..0.75)
function hsl(hex) { const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); const mx = Math.max(...n), mn = Math.min(...n), l = (mx + mn) / 2; const d = mx - mn; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); return { s, l }; }
for (const id of ids) { const h = hsl(cat.destinations[id].palette.accent); if (h.s > 0.45 || h.l < 0.3 || h.l > 0.75) err(id + ': accent ' + cat.destinations[id].palette.accent + ' outside the muted range (s=' + h.s.toFixed(2) + ', l=' + h.l.toFixed(2) + ')'); }

// distinct identities: no two entries may share a signature field or be near-duplicates
const tok = (t) => new Set(t.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3));
const jac = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i); };
const fields = { emotionalCharacter: (d) => d.identity.emotionalCharacter, architecturalThreshold: (d) => d.identity.architecturalThreshold, signatureVisual: (d) => d.identity.signatureVisual, signatureSound: (d) => d.identity.signatureSound, entry: (d) => d.journey.entryTransition.description, interaction: (d) => d.journey.environmentalInteraction.description, application: (d) => d.journey.applicationTransition, return: (d) => d.journey.returnExperience, reduced: (d) => d.reducedMotionAlternative };
let maxSim = 0, maxPair = '';
for (const [fn, get] of Object.entries(fields)) {
  const T = ids.map((id) => tok(get(cat.destinations[id])));
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const s = jac(T[i], T[j]); if (s > maxSim) { maxSim = s; maxPair = fn + ':' + ids[i] + '/' + ids[j]; } if (s > 0.5) err('near-duplicate ' + fn + ': ' + ids[i] + ' vs ' + ids[j] + ' (' + s.toFixed(2) + ')'); }
}
const seen = new Map();
for (const id of ids) { const k = cat.destinations[id].journey.environmentalInteraction.primitives.slice().sort().join('+'); seen.set(k, (seen.get(k) || []).concat(id)); }
for (const [k, v] of seen) if (v.length > 5) err('primitive combination ' + k + ' used by ' + v.length + ' destinations (cap 5)');
const used = new Set(ids.flatMap((id) => cat.destinations[id].journey.environmentalInteraction.primitives));
for (const p of cat.primitives) if (!used.has(p)) err('primitive never used: ' + p);
// interaction axes: the anti-sameness rule. No two destinations may share the full (trigger, medium, reveal) triple,
// and no single axis value may dominate (cap 7 of 42), so pillars cannot quietly converge on one gesture.
const triples = new Map(); const axisCount = { trigger: {}, medium: {}, reveal: {} };
for (const id of ids) { const a = cat.destinations[id].journey.environmentalInteraction.axes; const k = a.trigger + '/' + a.medium + '/' + a.reveal; triples.set(k, (triples.get(k) || []).concat(id)); for (const ax of Object.keys(axisCount)) axisCount[ax][a[ax]] = (axisCount[ax][a[ax]] || 0) + 1; }
for (const [k, v] of triples) if (v.length > 1) err('duplicate interaction triple ' + k + ': ' + v.join(', '));
for (const [ax, m] of Object.entries(axisCount)) for (const [val, n] of Object.entries(m)) if (n > 7) err('axis ' + ax + '=' + val + ' used ' + n + ' times (cap 7)');
const palettes = new Set(ids.map((id) => cat.destinations[id].palette.accent.toLowerCase()));
if (palettes.size < 36) err('accent palette too repetitive (' + palettes.size + ' distinct of 42)');

const minWords = Math.min(...ids.flatMap((id) => creative(cat.destinations[id]).map((t) => t.split(/\s+/).length)));
console.log('destinations:', ids.length, '| districts:', cat.districts.length, '| min words per field:', minWords, '| max pairwise similarity:', maxSim.toFixed(2), '(' + maxPair + ')', '| distinct accents:', palettes.size, '| primitive combos:', seen.size, '| distinct interaction triples:', triples.size);
if (errs.length) { console.error('FAIL (' + errs.length + ')'); for (const e of errs) console.error(' - ' + e); process.exit(1); }
console.log('OK: catalogue valid');
