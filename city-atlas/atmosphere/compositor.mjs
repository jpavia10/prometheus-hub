/* Prometheus Renaissance V4.1 — Shared Composable Environmental Renderer & Governor (§4.2, §4.3)
 * Serves all 94 planned environments through one bounded steady-state renderer:
 *   - Sky-segmented & depth-aware color grading (never flat viewport tinting)
 *   - Texture-multiplied emissive architectural lighting (mullions/iron/foliage occlusion from live plate)
 *   - Non-identifying Home lantern breathing via prometheus.city.signals.v1 (4.2s period, <=0.12 delta)
 *   - Segmented water movement & lantern reflections, depth-aware mist/smoke plumes, clear night starfield,
 *     wind-angled dual-depth precipitation, selective roof/ledge snow frost, and seasonal foliage breeze
 *   - Adaptive 2-second rolling frame-time governor (high <=22ms, low <=40ms; DPR step-down then -25% density;
 *     10s stable hysteresis before single upgrade, zero oscillation)
 *   - Full lifecycle: mount, pause, resume, dispose, AbortSignal, hidden-tab, offscreen IntersectionObserver,
 *     context-loss recovery, broken-plate fallback, and 1x1 canvas cleanup for zero memory growth across 20+ swaps.
 */

import { computeDeterministicSeed } from "../../kit/world-director.mjs";
import { deriveHomeSignal, evaluateHomePulse } from "../../kit/city-signals.mjs";
import { resolveSceneGrade, LIGHTING_ROLES } from "./grades.mjs";
import { PILOT_MASKS } from "./pilot-masks.mjs";

const freeze = Object.freeze;

export const HIGH_BUDGET_MS = 22;
export const LOW_BUDGET_MS = 40;
export const MAX_ANIM_FPS = 30;
export const GOVERNOR_WINDOW_MS = 2000;
export const GOVERNOR_UPGRADE_STABLE_MS = 10000;

/**
 * Rolling 2-second adaptive frame-time governor (V4.1 §4.3):
 * - Exceeds tier p95 target for 2 consecutive 2s windows -> reduce dprScale by 0.25 (to min 0.75/1.0),
 *   then reduce densityScale by 0.25 (to min 0.25), then cap tier 'low'/'still'.
 * - 10s continuously under 75% of budget permits at most one single step upgrade (no oscillation).
 */
export function createPerformanceGovernor({ tier = "high", now = () => performance.now() } = {}) {
  let activeTier = tier === "low" || tier === "still" ? tier : "high";
  let dprScale = 1.0;
  let densityScale = 1.0;
  let windowStart = now();
  let samples = [];
  let consecutiveSlow = 0;
  let stableFastSince = null;
  let totalFrames = 0;
  let lastP95 = 0;
  let lastMedian = 0;

  function budgetMs() {
    return activeTier === "high" ? HIGH_BUDGET_MS : LOW_BUDGET_MS;
  }

  function percentile(sorted, p) {
    if (!sorted.length) return 0;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
    return sorted[idx];
  }

  function record(frameCostMs, timestampMs = now()) {
    if (!Number.isFinite(frameCostMs) || frameCostMs < 0) return getState();
    totalFrames++;
    samples.push(frameCostMs);

    if (timestampMs - windowStart >= GOVERNOR_WINDOW_MS && samples.length >= 4) {
      const sorted = [...samples].sort((a, b) => a - b);
      lastMedian = +percentile(sorted, 0.5).toFixed(2);
      lastP95 = +percentile(sorted, 0.95).toFixed(2);
      const limit = budgetMs();

      if (lastP95 > limit) {
        consecutiveSlow++;
        stableFastSince = null;
        if (consecutiveSlow >= 2) {
          consecutiveSlow = 0;
          if (dprScale > 0.75) {
            dprScale = +(Math.max(0.75, dprScale - 0.25)).toFixed(2);
          } else if (densityScale > 0.25) {
            densityScale = +(Math.max(0.25, densityScale - 0.25)).toFixed(2);
          } else if (activeTier === "high") {
            activeTier = "low";
          } else {
            activeTier = "still";
          }
        }
      } else {
        consecutiveSlow = 0;
        if (lastP95 < limit * 0.75) {
          if (stableFastSince === null) stableFastSince = timestampMs;
          else if (timestampMs - stableFastSince >= GOVERNOR_UPGRADE_STABLE_MS) {
            // Permit at most one step-up after 10s stable under 75% budget
            if (densityScale < 1.0) {
              densityScale = +(Math.min(1.0, densityScale + 0.25)).toFixed(2);
            } else if (dprScale < 1.0) {
              dprScale = +(Math.min(1.0, dprScale + 0.25)).toFixed(2);
            }
            stableFastSince = timestampMs;
          }
        } else {
          stableFastSince = null;
        }
      }

      samples = [];
      windowStart = timestampMs;
    }

    return getState();
  }

  function getState() {
    return freeze({
      tier: activeTier,
      dprScale,
      densityScale,
      totalFrames,
      lastMedianMs: lastMedian,
      lastP95Ms: lastP95,
    });
  }

  function reset(nextTier = tier) {
    activeTier = nextTier === "low" || nextTier === "still" ? nextTier : "high";
    dprScale = 1.0;
    densityScale = 1.0;
    samples = [];
    consecutiveSlow = 0;
    stableFastSince = null;
    windowStart = now();
  }

  return freeze({ record, getState, reset });
}

function seededPrng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function halo(ctx, x, y, rx, ry, stops) {
  if (rx <= 0 || ry <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

export function locateLogical(profile, view, width, height, uv = profile.homeUV) {
  const [w, h] = profile.logicalSize;
  return [
    width / 2 + (uv[0] * w - view.x) * view.s,
    height / 2 + (uv[1] * h - view.y) * view.s,
    uv[2] * w * view.s,
    uv[3] * h * view.s,
  ];
}

/** Paint static texture-modulated architectural light map into an offscreen logical-space canvas. */
function buildEmissivePlate(profile, mask, grade, image, limited) {
  if (!mask || !image?.naturalWidth || !image.complete) return null;
  const [W, H] = profile.logicalSize;
  const maxPixels = limited ? 860000 : 1600000;
  const scale = Math.min(1, Math.sqrt(maxPixels / (W * H)));
  const plate = document.createElement("canvas");
  plate.width = Math.max(1, Math.round(W * scale));
  plate.height = Math.max(1, Math.round(H * scale));
  const c = plate.getContext("2d");
  if (!c) return null;

  c.scale(plate.width / W, plate.height / H);
  paintArchitecturalLights(c, profile, mask, grade, 1.0);

  // Multiply against live painting (base or 4K remaster) so mullions, shutters, iron, and foliage break up light
  c.globalCompositeOperation = "destination-over";
  c.fillStyle = "#000000";
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "multiply";
  c.globalAlpha = 0.54;
  c.drawImage(image, 0, 0, W, H);
  return plate;
}

/** Draw architectural panes, wrought-iron occlusion, windows, spill, lanterns, and selective frost in logical space. */
export function paintArchitecturalLights(c, profile, mask, grade, gain = 1.0) {
  if (!mask || gain <= 0) return;
  const [W, H] = profile.logicalSize;
  const [x, y, w, h] = profile.homeUV.map((v, i) => v * (i % 2 ? H : W));
  const role = LIGHTING_ROLES[mask.role || grade.defaultRole] || LIGHTING_ROLES["hearth-amber"];

  const warmStops = [
    [0, `${role.core}f7`],
    [0.18, `${role.mid}cf`],
    [0.52, `${role.outer}66`],
    [1, `${role.outer}00`],
  ];
  const rimStops = [
    [0, `${role.rim}9e`],
    [0.42, `${role.outer}46`],
    [1, `${role.outer}00`],
  ];

  const grad = c.createLinearGradient(0, y - h * 0.62, 0, y + h * 0.78);
  grad.addColorStop(0, `${role.mid}36`);
  grad.addColorStop(0.5, `${role.mid}9e`);
  grad.addColorStop(1, `${role.core}24`);

  c.save();

  // Primary illuminated panes / apertures
  for (const [i, pathStr] of (mask.panes || []).entries()) {
    if (typeof Path2D === "undefined") break;
    c.save();
    c.clip(new Path2D(pathStr));
    c.globalAlpha = gain * (i ? 0.84 : 0.76);
    c.fillStyle = grad;
    c.fillRect(0, 0, W, H);
    halo(c, x - 0.14 * w, y + 0.06 * h, Math.max(w * 0.78, 28), Math.max(h * 0.78, 28), warmStops);
    c.restore();
  }

  // Balcony iron railing subtraction (Hearth / Hearth District)
  if (mask.rail) {
    const [left, top, end, step, line, slope] = mask.rail;
    c.save();
    c.globalCompositeOperation = "destination-out";
    c.lineWidth = line;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const u = left + i * step;
      c.moveTo(u, top + slope * i * step);
      c.lineTo(u, end + slope * i * step);
    }
    for (const v of [top, top + step, end]) {
      c.moveTo(left, v);
      c.lineTo(left + 9 * step, v + 9 * step * slope);
    }
    c.stroke();
    c.restore();
  }

  // Secondary architectural windows & arches (softly feathered so masks blend organically into stone/wood)
  for (const pathStr of mask.windows || []) {
    if (typeof Path2D === "undefined") break;
    const pane = new Path2D(pathStr);
    c.save();
    c.clip(pane);
    c.filter = "blur(6px)";
    c.globalAlpha = gain * 0.25;
    c.fillStyle = role.mid;
    c.fill(pane);
    c.filter = "none";
    c.restore();
  }

  // Architectural spill (doorway, courtyard, lighthouse apron, foundry floor)
  if (mask.spill && typeof Path2D !== "undefined") {
    const [boundary, sx, sy, rx, ry] = mask.spill;
    c.save();
    c.clip(new Path2D(boundary));
    c.globalAlpha = gain * 0.56;
    halo(c, sx, sy, rx, ry, warmStops);
    c.restore();
  }

  // Soft architectural bloom around focal home/beacon anchor
  c.globalAlpha = gain * 0.52;
  halo(c, x, y, Math.max(w * 1.45, 22), Math.max(h * 1.08, 22), rimStops);
  halo(c, x, y + h * 0.68, Math.max(w * 1.5, 24), Math.max(h * 0.14, 10), rimStops);

  // Point light sources (lamps, fireplace embers, lanterns, harbor beacons)
  for (const [u, v, r] of mask.candles || []) {
    c.globalAlpha = gain * (r > 8 ? 0.8 : 0.94);
    halo(c, u, v, 9.5 * r, 10.5 * r, rimStops);
    halo(c, u, v, 2.1 * r, 2.7 * r, warmStops);
    halo(c, u, v, r * 0.78, r * 1.45, [
      [0, "#fffee4"],
      [1, "#fffeb100"],
    ]);
  }

  // Selective snow accumulation along measured roof ridges, eaves, and steps (never a flat white overlay)
  if (grade.frostAlpha > 0 && mask.frost && typeof Path2D !== "undefined") {
    c.lineJoin = "round";
    c.lineCap = "round";
    c.strokeStyle = "#e8f3ff";
    for (const [lineW, a] of [
      [10, 0.12],
      [4.2, 0.36],
      [1.4, 0.74],
    ]) {
      c.lineWidth = lineW;
      c.globalAlpha = grade.frostAlpha * a;
      c.stroke(new Path2D(mask.frost));
    }
  }

  c.restore();
}

/** Paint animated/deterministic dynamic scene layers in logical space: starfield, water ripples, fog, smoke, foliage. */
export function paintLivingLayers(c, profile, mask, grade, snapshot, timeMs, densityScale = 1.0, homePulseDelta = 0) {
  if (!mask) return;
  const [W, H] = profile.logicalSize;
  const effects = new Set(snapshot.effectIds || []);
  const motion = Boolean(snapshot.motionAllowed && snapshot.mode !== "work" && snapshot.tier !== "still");
  const t = motion ? timeMs / 1000 : 0;
  const atmo = snapshot.atmosphere || {};
  const windNorm = Math.min(1.5, (atmo.windSpeedKph ?? 10) / 28);
  const windDirRad = (((atmo.windDirectionDeg ?? 245) - 180) * Math.PI) / 180;
  const windX = Math.cos(windDirRad) * (0.4 + windNorm);
  const seed = computeDeterministicSeed(profile.id, snapshot.seedDay || "2026-12-14", "living-v1");
  const power = Math.min(1, (snapshot.intensity || 0) / 0.84);

  c.save();

  // 1. Astronomical starfield — clipped strictly to skyPolygon, never bleeding over architecture
  if (
    effects.has("stars") &&
    grade.skyStarAlpha > 0.05 &&
    mask.skyPolygon &&
    mask.skyPolygon.length > 20 &&
    typeof Path2D !== "undefined" &&
    (atmo.cloudCover ?? 0.15) < 0.65
  ) {
    const cloudFade = 1 - Math.min(1, (atmo.cloudCover ?? 0.15) / 0.65);
    const starVis = grade.skyStarAlpha * cloudFade * power;
    if (starVis > 0.04) {
      c.save();
      c.clip(new Path2D(mask.skyPolygon));
      const rand = seededPrng(seed ^ 0x51a7);
      const count = Math.round((snapshot.tier === "high" ? 130 : 55) * densityScale);
      for (let i = 0; i < count; i++) {
        const sx = rand() * W;
        const sy = rand() * (H * 0.45);
        const r = 0.6 + rand() ** 2 * 1.9;
        const twinkle = motion ? 0.68 + 0.32 * Math.sin(t * (1.2 + rand() * 2.2) + i * 3.7) : 0.88;
        c.globalAlpha = starVis * twinkle * (0.45 + rand() * 0.55);
        c.fillStyle = i % 7 === 0 ? "#ffe7c4" : i % 5 === 0 ? "#cfe0ff" : "#f4f7ff";
        c.beginPath();
        c.arc(sx, sy, r, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }
  }

  // 2. Depth-aware atmospheric mist & marine sea fog (clamped to fogBands)
  if (effects.has("fog") && (mask.fogBands || []).length) {
    const fogStrength = Math.max(grade.hazeAlpha, atmo.fogDensity ?? 0) * power;
    if (fogStrength > 0.06) {
      for (let i = 0; i < mask.fogBands.length; i++) {
        const [fx, fy, rx, ry, density] = mask.fogBands[i];
        const driftX = motion ? Math.sin(t * 0.14 + i * 2.1 + seed * 0.001) * (24 + windNorm * 34) : 0;
        const driftY = motion ? Math.cos(t * 0.11 + i) * 7 : 0;
        c.globalAlpha = Math.min(0.42, fogStrength * density * 0.65);
        halo(c, fx + driftX, fy + driftY, rx, ry, [
          [0, `${grade.hazeColor}a8`],
          [0.55, `${grade.hazeColor}40`],
          [1, `${grade.hazeColor}00`],
        ]);
      }
    }
  }

  // 3. Deterministic chimney & Foundry forge smoke/steam wisps (zero off-screen state)
  if (effects.has("steam") && (mask.smokeVents || []).length && snapshot.mode !== "work") {
    const puffsPerVent = Math.max(2, Math.round((snapshot.tier === "high" ? 7 : 4) * densityScale));
    for (let v = 0; v < mask.smokeVents.length; v++) {
      const [vx, vy, rad, rise, tint] = mask.smokeVents[v];
      for (let p = 0; p < puffsPerVent; p++) {
        const cycle = (p / puffsPerVent + (motion ? t * 0.095 : 0.28) + v * 0.19) % 1;
        const px = vx + cycle * rise * (0.48 + windX * 0.35) + Math.sin(cycle * 6 + p) * 6;
        const py = vy - cycle * rise;
        const pr = rad * (0.55 + cycle * 1.9);
        const alpha = Math.sin(cycle * Math.PI) * 0.24 * power;
        if (alpha <= 0.01) continue;
        c.globalAlpha = alpha;
        halo(c, px, py, pr * 1.25, pr * 0.85, [
          [0, `${tint}cc`],
          [0.55, `${tint}44`],
          [1, `${tint}00`],
        ]);
      }
    }
  }

  // 4. Water movement & lantern specular reflections (Harbor, City, Odyssey, Foundry canal, Acropolis waterfall, wet Hearth stone)
  if (effects.has("water") && ((mask.ripples || []).length || (mask.waterZones || []).length)) {
    const isRain = snapshot.variant === "rain" || (atmo.wetness ?? 0) > 0.35;
    const showWater = isRain || profile.id === "city" || profile.id === "harbor" || profile.id === "odyssey" || profile.id === "foundry-quarter" || profile.id === "foundry" || profile.id === "acropolis" || profile.id === "sanctum";
    if (showWater) {
      const role = LIGHTING_ROLES[mask.role || grade.defaultRole] || LIGHTING_ROLES["harbor-beacon"];
      const bars = Math.max(10, Math.round((snapshot.tier === "high" ? 24 : 14) * densityScale));
      const reflectionGain = Math.min(1, power * Math.max(0.28, grade.warmth + (isRain ? 0.22 : 0)));
      for (const [u, v, rw, rh] of mask.ripples || []) {
        const glint = c.createLinearGradient(u - rw / 2, v, u + rw / 2, v);
        glint.addColorStop(0, `${role.outer}00`);
        glint.addColorStop(0.5, isRain ? role.rim : role.mid);
        glint.addColorStop(1, `${role.outer}00`);
        c.fillStyle = glint;
        for (let i = 0; i < bars; i++) {
          const frac = i / bars;
          const wave = i * 1.739 + u * 0.03 + (motion ? t * (1.8 + windNorm * 1.1) : 0);
          c.globalAlpha = (isRain ? 0.56 : 0.62) * reflectionGain * (1 - frac * 0.86) * (0.58 + 0.4 * Math.sin(wave));
          const xShift = rw * (0.46 + 0.13 * Math.sin(wave * 1.4));
          const span = rw * (0.76 + 0.24 * Math.cos(wave * 0.9));
          const thick = 0.7 + 0.95 * Math.cos(wave) ** 2;
          c.fillRect(u - xShift, v + rh * frac, span, thick);
        }
      }
    }
  }

  // 5. Subtle seasonal foliage canopy tint & wind shimmer (non-destructive, zero flat wash)
  if (effects.has("foliage") && (mask.foliageZones || []).length && (grade.foliageAlpha > 0.02 || motion)) {
    for (let i = 0; i < mask.foliageZones.length; i++) {
      const [fx, fy, rx, ry] = mask.foliageZones[i];
      const swayX = motion ? Math.sin(t * (1.1 + windNorm * 0.8) + i * 1.7) * (4 + windNorm * 6) : 0;
      const alpha = Math.max(grade.foliageAlpha * 0.55, motion ? 0.05 * (0.5 + 0.5 * Math.sin(t * 1.3 + i)) : 0) * power;
      if (alpha <= 0.008) continue;
      c.globalAlpha = alpha;
      halo(c, fx + swayX, fy, rx, ry, [
        [0, `${grade.foliageTint}99`],
        [0.65, `${grade.foliageTint}28`],
        [1, `${grade.foliageTint}00`],
      ]);
    }
  }

  // 6. Gentle non-identifying Home window warmth modulation (prometheus.city.signals.v1)
  if (profile.isHomeLandmark && homePulseDelta !== 0 && mask.panes?.length && typeof Path2D !== "undefined") {
    const [x, y, w, h] = profile.homeUV.map((v, i) => v * (i % 2 ? H : W));
    const role = LIGHTING_ROLES["hearth-amber"];
    const pulseAlpha = Math.max(0, 0.22 + homePulseDelta * 2.2) * power * grade.warmth;
    if (pulseAlpha > 0.01) {
      c.globalAlpha = pulseAlpha;
      halo(c, x, y, Math.max(w * 1.35, 22), Math.max(h * 1.15, 22), [
        [0, `${role.core}cc`],
        [0.45, `${role.mid}44`],
        [1, `${role.outer}00`],
      ]);
    }
  }

  c.restore();
}

/** Paint repeating dual-depth wind-angled precipitation sheet for GPU-composited seamless scrolling. */
export function paintPrecipitationSheet(c, w, h, { snow = false, limited = false, windSpeedKph = 12, densityScale = 1.0, seed = 581 } = {}) {
  const rand = seededPrng(seed);
  const baseCount = Math.min(limited ? 75 : 290, Math.round((w * h) / 2800) + 52);
  const count = Math.max(24, Math.round(baseCount * densityScale));
  const slant = Math.min(0.55, 0.2 + (windSpeedKph / 50) * 0.35);

  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const z = rand() ** 3;
    for (const shift of [0, h]) {
      c.save();
      c.translate(0, shift);
      c.globalAlpha = 0.2 + z * 0.56;
      if (snow) {
        const r = 0.75 + 2.9 * z;
        halo(c, x, y, r, r, [
          [0, "#fffdea"],
          [0.48, "#eef4ffcd"],
          [1, "#dce7fe00"],
        ]);
      } else {
        const s = 6 + 18 * z;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - s * slant, y + s);
        c.strokeStyle = "#dce7fc99";
        c.lineWidth = 0.55 + 0.58 * z;
        c.stroke();
      }
      c.restore();
    }
  }
  c.globalAlpha = 1;
}

/**
 * Mount a shared composable environmental scene (V4.1 §4.1 SceneMount contract).
 * Maintains at most 1 steady-state RAF loop (0 RAF when still/reduced-motion/work).
 */
export async function mountScene(container, context) {
  const { profile, world, signal, assets } = context || {};
  if (!container || !profile || !world || !assets) {
    throw new TypeError("mountScene requires container, profile, world, and assets");
  }

  const { glass, layer, weather, readView, locateHome, onGovernorTier } = assets;
  const ctxA = layer?.getContext?.("2d") || null;
  const ctxB = weather?.getContext?.("2d") || null;
  const mask = PILOT_MASKS[profile.id] || null;
  const governor = createPerformanceGovernor({ tier: "high" });

  const mediaQuery =
    typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false, addEventListener() {}, removeEventListener() {} };

  let paused = false;
  let offscreen = false;
  let dead = false;
  let contextLost = false;
  let rafId = 0;
  let lastFrameMs = 0;
  let prevStaticKey = "";
  let prevPrecipKey = "";
  let prevPlateKey = "";
  let emissivePlate = null;
  let unsub = null;
  let io = null;
  let resizeObs = null;

  function canAnimate(snap, reduced) {
    if (dead || paused || offscreen || contextLost) return false;
    if (reduced || mediaQuery.matches || navigator?.connection?.saveData) return false;
    if (!snap || !snap.motionAllowed || snap.mode === "work" || snap.mode === "scene-free" || snap.tier === "still") return false;
    const gov = governor.getState();
    if (gov.tier === "still") return false;
    const eff = snap.effectIds || [];
    return Boolean(
      mask &&
        (eff.includes("water") || eff.includes("fog") || eff.includes("steam") || eff.includes("stars") || eff.includes("foliage") || (profile.isHomeLandmark && eff.includes("pulse")))
    );
  }

  function clearAnimations() {
    weather?.getAnimations?.().forEach((a) => a.cancel());
    glass?.lastElementChild?.getAnimations?.().forEach((a) => a.cancel());
  }

  function renderFrame(nowMs = performance.now(), forceStatic = false) {
    if (dead || paused || offscreen || contextLost) return;
    const tStart = performance.now();
    const viewInfo = readView ? readView() : null;
    if (!viewInfo || !viewInfo.w || !viewInfo.h || !ctxA || !ctxB) {
      container.hidden = true;
      locateHome?.(null);
      return;
    }

    const { view: v, w, h, reduced, plate } = viewInfo;
    const snap = world.snapshot();
    const isStill = Boolean(reduced || mediaQuery.matches || navigator?.connection?.saveData);
    if (
      !snap ||
      snap.version !== 1 ||
      snap.mode === "scene-free" ||
      snap.ambience === "off" ||
      profile.privacy === "neutral-private-threshold"
    ) {
      prevStaticKey = "";
      prevPrecipKey = "";
      clearAnimations();
      container.hidden = true;
      locateHome?.(null);
      stopLoop();
      return;
    }

    container.hidden = false;
    const gov = governor.getState();
    const effectiveLimited = isStill || snap.tier !== "high" || snap.mode === "work" || gov.tier !== "high";
    const motionOn = !isStill && snap.motionAllowed === true && snap.mode !== "work" && snap.tier === "high" && gov.tier !== "still";
    const grade = resolveSceneGrade(profile.paletteId, snap.variant, snap.phase, snap.season);
    const homeSignal = profile.isHomeLandmark ? deriveHomeSignal(snap) : null;
    const homePulseDelta = homeSignal && motionOn ? evaluateHomePulse(homeSignal, nowMs) : 0;

    const power = Math.min(1, (snap.intensity || 0) / 0.84);
    const dpr = Math.min(2, (typeof devicePixelRatio === "number" ? devicePixelRatio : 1) * gov.dprScale);
    const ratio = Math.min(dpr, Math.sqrt((effectiveLimited ? 1350000 : 2120000) / Math.max(1, w * h)));
    const cw = Math.max(1, Math.round(w * ratio));
    const ch = Math.max(1, Math.round(h * ratio));

    const staticKey = [
      v.s, v.x, v.y, w, h, cw, ch, snap.variant, snap.phase, snap.season, snap.intensity, snap.mode,
      snap.tier, motionOn, effectiveLimited, (snap.effectIds || []).join(","), plate?.src, plate?.naturalWidth,
      gov.dprScale, gov.densityScale,
    ].join("/");

    const animated = canAnimate(snap, reduced);
    if (!animated && !forceStatic && staticKey === prevStaticKey) {
      locateHome?.(locateLogical(profile, v, w, h));
      return;
    }
    prevStaticKey = staticKey;

    // 1. Multiply atmospheric grade (smooth 680ms crossfade when motion allowed; immediate when reduced)
    const skyCss = `linear-gradient(172deg, ${grade.skyTop} 0%, ${grade.archTop} 36%, ${grade.archBottom} 82%)`;
    container.dataset.motion = motionOn ? "on" : "off";
    container.dataset.variant = snap.variant;
    container.dataset.source = snap.source || "artistic";
    if (homeSignal) container.dataset.homePulse = homeSignal.pulse;

    if (!motionOn && glass?.lastElementChild) {
      glass.lastElementChild.getAnimations?.().forEach((a) => a.cancel());
    }
    if (glass && glass.dataset.variant !== snap.variant) {
      const oldLayer = glass.firstElementChild;
      const nowLayer = glass.lastElementChild;
      if (oldLayer && nowLayer) {
        oldLayer.style.background = nowLayer.style.background || skyCss;
        nowLayer.getAnimations?.().forEach((a) => a.cancel());
        nowLayer.style.background = skyCss;
        if (motionOn && glass.dataset.variant && typeof nowLayer.animate === "function") {
          nowLayer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 680, easing: "ease-in-out" });
        }
      }
      glass.dataset.variant = snap.variant;
    }
    if (glass) {
      glass.style.opacity = String(power);
      glass.style.filter = `brightness(${(1 - grade.phaseDim).toFixed(3)})`;
    }

    // 2. Rebuild cached texture-modulated emissive plate only when plate/variant/quality changes
    const effects = new Set(snap.effectIds || []);
    const plateKey = [plate?.src, plate?.naturalWidth, effectiveLimited, effects.has("window"), grade.frostAlpha > 0 ? "frost" : "clear", profile.id].join("/");
    if (plateKey !== prevPlateKey) {
      if (emissivePlate) emissivePlate.width = emissivePlate.height = 1;
      emissivePlate = effects.has("window") && mask ? buildEmissivePlate(profile, mask, grade, plate, effectiveLimited) : null;
      prevPlateKey = plateKey;
    }

    // 3. Paint screen-blended sky glow + texture-modulated architecture + living layers
    if (layer.width !== cw || layer.height !== ch) {
      layer.width = cw;
      layer.height = ch;
    }
    ctxA.setTransform(cw / w, 0, 0, ch / h, 0, 0);
    ctxA.clearRect(0, 0, w, h);

    // Directional solar/lunar horizon rim glow
    if (effects.has("air")) {
      const horizonY = locateLogical(profile, v, w, h, [0.5, profile.sky || 0.16, 0, 0])[1];
      ctxA.globalAlpha = power * grade.rimAlpha;
      halo(ctxA, w * 0.84, horizonY, w * 0.72, h * 0.54, [
        [0, `${grade.rimColor}bd`],
        [0.52, `${grade.rimColor}48`],
        [1, `${grade.rimColor}00`],
      ]);
      ctxA.globalAlpha = power * (snap.variant === "rain" || snap.variant === "snow" ? 0.38 : grade.hazeAlpha * 0.55);
      const bandY = Math.min(h * 0.55, Math.max(h * 0.08, horizonY));
      halo(ctxA, w * 0.48, bandY, w, h * 0.3, [
        [0, `${grade.hazeColor}88`],
        [1, `${grade.hazeColor}00`],
      ]);
      ctxA.globalAlpha = 1;
    }

    // Logical-space transform for architectural lights + living layers
    ctxA.save();
    ctxA.translate(w / 2 - v.x * v.s, h / 2 - v.y * v.s);
    ctxA.scale(v.s, v.s);

    if (effects.has("window") && mask) {
      const gain = Math.min(1, grade.warmth + homePulseDelta);
      if (emissivePlate) {
        ctxA.globalCompositeOperation = "screen";
        ctxA.globalAlpha = power * gain;
        ctxA.drawImage(emissivePlate, 0, 0, ...profile.logicalSize);
      } else {
        paintArchitecturalLights(ctxA, profile, mask, grade, power * gain);
      }
    }

    if (mask) {
      paintLivingLayers(ctxA, profile, mask, grade, snap, nowMs, gov.densityScale, homePulseDelta);
    }
    ctxA.restore();

    // 4. Precipitation layer (GPU-translated seamless double sheet)
    const precipOn = effects.has("precipitation") && (snap.variant === "rain" || snap.variant === "snow");
    const precipKey = [cw, ch, snap.variant, precipOn, motionOn, power.toFixed(2), effectiveLimited, gov.densityScale].join("/");
    if (precipKey !== prevPrecipKey && weather) {
      prevPrecipKey = precipKey;
      weather.getAnimations?.().forEach((a) => a.cancel());
      weather.hidden = !precipOn;
      weather.style.opacity = String(snap.intensity);
      if (precipOn) {
        const snow = snap.variant === "snow";
        const res = Math.min(1.2, ratio, Math.sqrt(820000 / Math.max(1, w * h)));
        const tw = Math.max(1, Math.round(w * res));
        const th = Math.max(1, Math.round(h * res));
        weather.width = tw;
        weather.height = 2 * th;
        ctxB.setTransform(tw / w, 0, 0, th / h, 0, 0);
        paintPrecipitationSheet(ctxB, w, h, {
          snow,
          limited: effectiveLimited,
          windSpeedKph: snap.atmosphere?.windSpeedKph ?? (snow ? 14 : 24),
          densityScale: gov.densityScale,
          seed: computeDeterministicSeed(profile.id, snap.seedDay || "2026-12-14", "precip"),
        });
        if (motionOn && typeof weather.animate === "function") {
          weather.animate(
            [{ transform: "translateY(-50%)" }, { transform: "translateY(0)" }],
            { duration: snow ? 12800 : 1680, iterations: Infinity, easing: "linear" }
          );
        }
      } else {
        weather.width = weather.height = 1;
      }
    }

    locateHome?.(locateLogical(profile, v, w, h));

    const costMs = performance.now() - tStart;
    const prevGovTier = gov.tier;
    const nextGov = governor.record(costMs, nowMs);
    if (nextGov.tier !== prevGovTier) {
      onGovernorTier?.(nextGov.tier);
    }

    if (animated) startLoop();
    else stopLoop();
  }

  function loopTick(nowMs) {
    rafId = 0;
    if (dead || paused || offscreen || contextLost) return;
    if (nowMs - lastFrameMs >= 1000 / MAX_ANIM_FPS - 2) {
      lastFrameMs = nowMs;
      renderFrame(nowMs, false);
    }
    if (!dead && !paused && !offscreen && !contextLost && !rafId) {
      const snap = world.snapshot();
      const viewInfo = readView ? readView() : null;
      if (canAnimate(snap, viewInfo?.reduced)) {
        rafId = requestAnimationFrame(loopTick);
      }
    }
  }

  function startLoop() {
    if (!rafId && !dead && !paused && !offscreen && !contextLost && typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(loopTick);
    }
  }

  function stopLoop() {
    if (rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
    }
    rafId = 0;
  }

  function onContextLost(e) {
    e?.preventDefault?.();
    contextLost = true;
    stopLoop();
    clearAnimations();
    container.hidden = true;
    locateHome?.(null);
  }

  function onContextRestored() {
    contextLost = false;
    prevStaticKey = "";
    prevPrecipKey = "";
    prevPlateKey = "";
    renderFrame(performance.now(), true);
  }

  function onMediaChange() {
    prevStaticKey = "";
    prevPrecipKey = "";
    renderFrame(performance.now(), true);
  }

  function pause() {
    if (dead || paused) return;
    paused = true;
    stopLoop();
    weather?.getAnimations?.().forEach((a) => a.pause());
  }

  function resume() {
    if (dead || !paused) return;
    paused = false;
    weather?.getAnimations?.().forEach((a) => a.play());
    prevStaticKey = "";
    renderFrame(performance.now(), true);
  }

  function dispose() {
    if (dead) return;
    dead = true;
    stopLoop();
    unsub?.();
    unsub = null;
    io?.disconnect?.();
    io = null;
    resizeObs?.disconnect?.();
    resizeObs = null;
    mediaQuery.removeEventListener?.("change", onMediaChange);
    navigator?.connection?.removeEventListener?.("change", onMediaChange);
    layer?.removeEventListener?.("contextlost", onContextLost);
    layer?.removeEventListener?.("contextrestored", onContextRestored);
    signal?.removeEventListener?.("abort", dispose);
    clearAnimations();
    container.hidden = true;
    if (emissivePlate) {
      emissivePlate.width = emissivePlate.height = 1;
      emissivePlate = null;
    }
    if (layer) layer.width = layer.height = 1;
    if (weather) weather.width = weather.height = 1;
  }

  if (signal?.aborted) {
    dispose();
  } else {
    signal?.addEventListener?.("abort", dispose, { once: true });
    mediaQuery.addEventListener?.("change", onMediaChange);
    navigator?.connection?.addEventListener?.("change", onMediaChange);
    layer?.addEventListener?.("contextlost", onContextLost);
    layer?.addEventListener?.("contextrestored", onContextRestored);
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver((entries) => {
        const vis = entries.some((e) => e.isIntersecting);
        offscreen = !vis;
        if (offscreen) {
          stopLoop();
          weather?.getAnimations?.().forEach((a) => a.pause());
        } else if (!paused && !dead) {
          weather?.getAnimations?.().forEach((a) => a.play());
          prevStaticKey = "";
          renderFrame(performance.now(), true);
        }
      });
      io.observe(container);
    }
    if (typeof ResizeObserver === "function") {
      resizeObs = new ResizeObserver(() => {
        prevStaticKey = "";
        renderFrame(performance.now(), true);
      });
      resizeObs.observe(container);
    }
    unsub = world.subscribe(() => renderFrame(performance.now(), true));
  }

  return freeze({
    pause,
    resume,
    dispose,
    project: () => renderFrame(performance.now(), false),
    getMetrics: () => ({
      ...governor.getState(),
      paused,
      offscreen,
      dead,
      contextLost,
      rafActive: rafId !== 0,
    }),
    simulateContextLoss: onContextLost,
    simulateContextRestore: onContextRestored,
  });
}
