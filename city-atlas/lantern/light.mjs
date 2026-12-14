/* Prometheus Renaissance V4.1 — Shared Lighting & Composable Scene Adapter
 * Preserves full backward compatibility with Astra's city-atlas/lantern/light.mjs exports
 * (`variants`, `profiles`, `treatment`, `locate`, `paint`, `mount`) while delegating scene
 * rendering, adaptive performance governance, and multi-layer living atmosphere to
 * `city-atlas/atmosphere/compositor.mjs` across all 11 pilot scenes (and any catalog scene).
 */

import { WORLD_VARIANTS } from "../../kit/world-director.mjs";
import { SCENE_CATALOG, getSceneProfile } from "../atmosphere/catalog.mjs";
import { PILOT_MASKS, PILOT_IDS } from "../atmosphere/pilot-masks.mjs";
import { resolveSceneGrade } from "../atmosphere/grades.mjs";
import { mountScene, locateLogical, paintArchitecturalLights, paintLivingLayers } from "../atmosphere/compositor.mjs";

const freeze = Object.freeze;

export const variants = WORLD_VARIANTS;

// Export frozen SceneProfileV1 map for all 11 representative pilot scenes (including city, hearth-district, hearth)
const pilotProfileEntries = Object.create(null);
for (const id of PILOT_IDS) {
  const p = getSceneProfile(id);
  if (p) pilotProfileEntries[id] = p;
}
export const profiles = freeze(pilotProfileEntries);
export const allProfiles = SCENE_CATALOG.byId;

export function treatment(snapshot, still = false) {
  const s = snapshot || {};
  if (
    s.version !== 1 ||
    !variants.includes(s.variant) ||
    s.mode === "scene-free" ||
    s.ambience === "off" ||
    !["explore", "work", "rest"].includes(s.mode) ||
    !Number.isFinite(s.intensity)
  ) {
    return null;
  }
  const k = Math.max(0, Math.min(0.84, s.intensity, s.mode === "work" ? 0.35 : 1));
  const motion = !still && s.tier === "high" && s.motionAllowed === true && s.mode !== "work";
  const allowed = (id) => Array.isArray(s.effectIds) && s.effectIds.includes(id);
  return {
    variant: s.variant,
    k,
    motion,
    phase: s.phase,
    lights: allowed("window"),
    air: allowed("air"),
    limited: still || s.tier !== "high" || s.mode === "work",
    precip: allowed("precipitation") && (s.variant === "snow" || s.variant === "rain"),
  };
}

export function locate(p, v, width, height, uv = p.homeUV) {
  return locateLogical(p, v, width, height, uv);
}

export function paint(c, p, v, w, h, g, texture) {
  c.clearRect(0, 0, w, h);
  const grade = resolveSceneGrade(p.paletteId || "hearth", g.variant || "dusk", g.phase || "dusk", g.season || "neutral");
  const mask = PILOT_MASKS[p.id];
  const opacity = (g.k ?? 0.84) / 0.84;
  if (!g.lights || !mask) return;
  c.save();
  c.translate(w / 2 - v.x * v.s, h / 2 - v.y * v.s);
  c.scale(v.s, v.s);
  const gain = Math.min(1, grade.warmth);
  if (texture) {
    c.globalCompositeOperation = "screen";
    c.globalAlpha = opacity * gain;
    c.drawImage(texture, 0, 0, ...p.logicalSize);
  } else {
    paintArchitecturalLights(c, p, mask, grade, opacity * gain);
  }
  paintLivingLayers(
    c,
    p,
    mask,
    grade,
    {
      variant: g.variant,
      phase: g.phase,
      mode: g.limited ? "work" : "explore",
      motionAllowed: g.motion,
      tier: g.limited ? "low" : "high",
      intensity: g.k,
      effectIds: ["window", "air", "water", "fog", "stars", "steam", "foliage"],
      seedDay: "2026-12-14",
    },
    0,
    1
  );
  c.restore();
}

export async function mount(container, context) {
  return mountScene(container, context);
}
