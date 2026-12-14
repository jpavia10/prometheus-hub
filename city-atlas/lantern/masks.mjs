/* Prometheus Renaissance V4.1 — Backward-compatible logical scene mask facade.
 * Re-exports Neon's pixel-verified pilot masks (all 11 representative environments including
 * Astra's original city, hearth-district, and hearth logical aperture coordinates) and keeps
 * `illuminate()` available for direct callers and unit tests.
 */

import { PILOT_MASKS } from "../atmosphere/pilot-masks.mjs";
import { paintArchitecturalLights } from "../atmosphere/compositor.mjs";
import { resolveSceneGrade } from "../atmosphere/grades.mjs";

export const masks = PILOT_MASKS;

export function illuminate(c, p, g, _halo, warmth) {
  const mask = masks[p.id];
  if (!mask) return;
  const power = (g.k ?? 0.84) / 0.84;
  const intensity = power * (warmth ?? 1);
  if (!intensity) return;
  const grade = resolveSceneGrade(p.paletteId || "hearth", g.variant || "dusk", g.phase || "dusk", g.season || "neutral");
  paintArchitecturalLights(c, p, mask, grade, intensity);
}
