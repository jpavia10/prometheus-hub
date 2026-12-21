/* Prometheus Renaissance V4.1 — Shared Composable Environmental Renderer & Governor (§4.2, §4.3)
 * Serves all 94 planned environments through one bounded steady-state renderer:
 *   - Three-plane atmospheric depth, Rayleigh aerial perspective & camera-coupled micro-parallax
 *     ([0.96x far sky/horizon, 1.000x locked architectural windows/panes, 1.08x near atmosphere])
 *   - Sky-segmented & depth-aware physical color grading (never flat viewport tinting)
 *   - Directional crepuscular light shafts & drifting sunlit cloud shadows
 *   - Texture-multiplied emissive architectural lighting (mullions/iron/foliage occlusion from live plate)
 *   - Deterministic believable signs of life bounded strictly to V4.1 §4.1 (low <= 4 / high <= 12, 0 in Work/RM):
 *     fireplace/brazier flicker, cooling Foundry embers, Harbor Fresnel lighthouse sweep,
 *     Acropolis/Forum water spray, gliding distant birds, Observatory clear-sky meteor glint
 *   - Non-identifying Home lantern breathing via prometheus.city.signals.v1 (4.2s period, <= 0.12 delta)
 *   - Segmented water movement & lantern reflections, depth-aware mist/smoke/steam plumes, clear starfield,
 *     wind-angled dual-depth precipitation, selective roof/ledge snow frost, and seasonal foliage breeze
 *   - Adaptive 2-second rolling frame-time governor (high <= 22ms, low <= 40ms; DPR step-down then -25% density;
 *     10s stable hysteresis before single upgrade, zero oscillation)
 *   - Full lifecycle: mount, pause, resume, dispose, AbortSignal, hidden-tab, offscreen IntersectionObserver,
 *     context-loss recovery, broken-plate fallback, and 1x1 canvas cleanup for zero memory growth across 20+ swaps.
 */

import { computeDeterministicSeed } from "../../kit/world-director.mjs";
import { deriveHomeSignal, evaluateHomePulse } from "../../kit/city-signals.mjs";
import { resolveContinuousSceneGrade, LIGHTING_ROLES } from "./grades.mjs";
import { deriveContinuityScale } from "./catalog.mjs";
import { getSceneMask } from "./pilot-masks.mjs";
import { getDistrictPersonality, evaluatePersonalityModulation } from "./personalities.mjs";
import { lightLevel } from "./site-motion.mjs";

const freeze = Object.freeze;

export const HIGH_BUDGET_MS = 22;
export const LOW_BUDGET_MS = 40;
export const MAX_ANIM_FPS = 30;
export const GOVERNOR_WINDOW_MS = 2000;
export const GOVERNOR_UPGRADE_STABLE_MS = 10000;
export const ACTOR_CAP_HIGH = 12;
export const ACTOR_CAP_LOW = 4;

const pathCache = new WeakMap();

function waterPath(mask, includeWet) {
  const paths = (mask.waterZones || []).filter(z => z.path && (includeWet || !z.wetOnly));
  return paths.length ? new Path2D(paths.map(z => z.path).join(" ")) : null;
}

// Ripples and pointer rings use the same coastline, in plate coordinates.
export function clipWater(ctx, mask, rainy) {
  const paths = compileMaskPaths(mask);
  const path = rainy ? paths?.wet : paths?.water;
  if (!path) return false;
  ctx.clip(path);
  // Intersect the shoreline with the complement of the foreground rocks.
  // A rock extending beyond the shore must never add a patch of water.
  if(paths.islands)ctx.clip(paths.islands,"evenodd");
  return true;
}

// Only explicitly measured wicks receive a flame. The base stays fixed on the
// painted fuel as the narrower, hotter tongues fold and lean into the wind.
export function paintWick(c, wick, t, wind, power) {
  const [x, y, width, height] = wick;
  // Each wick keeps its own phase and pace, so a row of lamps never flickers in step.
  const seed = Math.abs(Math.sin(x * 12.9898 + y * 78.233)) * 43758.5453 % 1;
  t = t * (0.82 + 0.36 * seed) + seed * 40;
  c.save();
  c.translate(x, y);
  const lean = Math.max(-0.27, Math.min(0.27, wind * 0.13));
  const count = width < 18 ? 1 : 5;
  const fire = c.createLinearGradient(0, 0, 0, -height);
  fire.addColorStop(0, "#ffbd43b0");
  fire.addColorStop(.24, "#fff3b6fa");
  fire.addColorStop(.64, "#ff84169c");
  fire.addColorStop(1, "#ff551000");
  c.fillStyle = fire;
  for (let i=0; i<count; i++) {
    const q = count === 1 ? 0 : i/(count-1)-.5;
    const a = t * (5.4 + i * .61) + 2.4*i;
    const b = q*width, w = width/(count+1);
    const h = height*(1-.76*Math.abs(q))*(.80+.13*Math.sin(a)+.07*Math.cos(a*2.3));
    const tip = b+h*(lean+.11*Math.sin(a*.62));
    c.globalAlpha = Math.min(.76, power*(.48+.14*Math.sin(a)));
    c.beginPath();
    c.moveTo(b-w,0);
    c.quadraticCurveTo(b-1.25*w,-h*.35,b,-h*.6);
    c.quadraticCurveTo(b+w*.5,-h*.75,tip,-h);
    c.quadraticCurveTo(b+1.6*w,-h*.37,b+w,0);
    c.closePath();
    c.fill();
  }
  c.restore();
}

function compileMaskPaths(mask) {
  if (!mask || typeof Path2D === "undefined") return null;
  let cached = pathCache.get(mask);
  if (cached) return cached;
  cached = {
    sky: mask.skyPolygon && mask.skyPolygon.length > 20 ? new Path2D(mask.skyPolygon) : null,
    panes: (mask.panes || []).map((p) => new Path2D(p)),
    windows: (mask.windows || []).map((p) => new Path2D(p)),
    spill: mask.spill?.[0] ? new Path2D(mask.spill[0]) : null,
    // Compile both variants once. Wet paving never shimmers in fair weather.
    islands: mask.islands?.length ? new Path2D("M0 0H1774V887H0Z "+mask.islands.join(" ")) : null,
    water: waterPath(mask, false),
    wet: waterPath(mask, true),
    frost: mask.frost ? new Path2D(mask.frost) : null,
  };
  pathCache.set(mask, cached);
  return cached;
}

/**
 * Non-blocking idle pre-compilation of Path2D geometry for an upcoming destination profile.
 * Coordinated with Grok PR #108 so destination entry renders frame 1 in < 1 ms with zero WebGL stall.
 */
export function prewarmSceneMask(profile) {
  if (!profile || profile.privacy === "neutral-private-threshold") return false;
  const mask = getSceneMask(profile);
  if (!mask) return false;
  compileMaskPaths(mask);
  return true;
}

/**
 * Compute camera-coupled micro-parallax offsets in logical pixels.
 * Architectural windows, panes, mullions, and railings remain strictly locked at 1.000x (zero shift).
 * Floating depth layers shift gently: far plane (0.96x) counter-shifts, near atmosphere (1.08x) leads slightly.
 */
export function computeDepthParallax(view, logicalSize, motionAllowed = true) {
  if (!motionAllowed || !view || !logicalSize) {
    return freeze({ farX: 0, farY: 0, nearX: 0, nearY: 0 });
  }
  const [W, H] = logicalSize;
  const panX = Math.max(-1, Math.min(1, ((view.x ?? W / 2) - W / 2) / Math.max(1, W * 0.5)));
  const panY = Math.max(-1, Math.min(1, ((view.y ?? H / 2) - H / 2) / Math.max(1, H * 0.5)));
  const zoomEase = Math.min(1.25, Math.max(0.45, view.s || 1));
  return freeze({
    farX: +(-panX * 18 * zoomEase).toFixed(2),
    farY: +(-panY * 9 * zoomEase).toFixed(2),
    nearX: +(panX * 22 * zoomEase).toFixed(2),
    nearY: +(panY * 10 * zoomEase).toFixed(2),
  });
}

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

const flickerSprites = new Map();
function flickerStops(tint) {
  return [
    [0, "#fff8d6e8"],
    [0.32, `${tint}99`],
    [0.72, `${tint}28`],
    [1, `${tint}00`],
  ];
}
function flickerSprite(tint) {
  if (flickerSprites.has(tint)) return flickerSprites.get(tint);
  let tile = null;
  if (typeof document !== "undefined" && document.createElement) {
    tile = document.createElement("canvas");
    tile.width = tile.height = 64;
    const x = tile.getContext("2d");
    if (x) {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [at, color] of flickerStops(tint)) g.addColorStop(at, color);
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    } else tile = null;
  }
  flickerSprites.set(tint, tile);
  return tile;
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

/* 21 Dec 2026 (Claude): the light map below multiplies against the painting at no more than ~1450 px wide, but it was
   drawn straight from the 8192 x 4096 plate. A canvas decodes that whole picture on the main thread the first time it is
   drawn: about 1.3 s at a 4x phone slowdown, which froze every room just as its full picture appeared after Step inside
   (and the city and exteriors when their 8K plate arrived). A large plate is now first scaled down off the main thread
   from its own bytes; the window lights join a moment later instead of stopping the page. */
const LITE_MIN = 2600;
const lite = new WeakMap();
function lightSource(image, size, ready) {
  if (!image?.naturalWidth || image.naturalWidth < LITE_MIN) return image;
  const held = lite.get(image);
  if (held) return held === "pending" ? null : held;
  const src = image.currentSrc || image.src || "";
  if (!/^blob:/.test(src) || typeof createImageBitmap !== "function") return image;
  lite.set(image, "pending");
  fetch(src).then((r) => r.blob())
    .then((b) => createImageBitmap(b, { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: "high" }))
    .then((bitmap) => { lite.set(image, bitmap); ready(); })
    .catch(() => { lite.set(image, image); ready(); });
  return null;
}

/** Paint static texture-modulated architectural light map into an offscreen logical-space canvas. */
function buildEmissivePlate(profile, mask, grade, image, limited) {
  if (!mask || !image || !(image.naturalWidth || image.width) || image.complete === false) return null;
  if (!mask.panes?.length && !mask.windows?.length && !mask.candles?.length && !(grade.frostAlpha > 0 && mask.frost)) {
    return null;
  }
  const [W, H] = profile.logicalSize;
  const maxPixels = limited ? 560000 : 1050000;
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

/** Draw architectural panes, wrought-iron occlusion, windows, spill, lanterns, and selective frost strictly locked at 1.000x. */
export function paintArchitecturalLights(c, profile, mask, grade, gain = 1.0) {
  if (!mask || gain <= 0) return;
  const [W, H] = profile.logicalSize;
  const [x, y, w, h] = profile.homeUV.map((v, i) => v * (i % 2 ? H : W));
  const role = LIGHTING_ROLES[mask.role || grade.defaultRole] || LIGHTING_ROLES["hearth-amber"];
  const paths = compileMaskPaths(mask);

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
  if (paths) {
    for (const [i, panePath] of paths.panes.entries()) {
      c.save();
      c.clip(panePath);
      c.globalAlpha = gain * (i ? 0.84 : 0.76);
      c.fillStyle = grad;
      c.fillRect(0, 0, W, H);
      halo(c, x - 0.14 * w, y + 0.06 * h, Math.max(w * 0.78, 28), Math.max(h * 0.78, 28), warmStops);
      c.restore();
    }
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

  // Secondary architectural windows & arches (subtle soft fill + radial candles prevent hard box edges with zero blur cost)
  if (paths) {
    for (const pane of paths.windows) {
      c.save();
      c.clip(pane);
      c.globalAlpha = gain * 0.07;
      c.fillStyle = role.mid;
      c.fill(pane);
      c.globalAlpha = gain * 0.09;
      c.fillStyle = grad;
      c.fill(pane);
      c.restore();
    }
  }

  // Architectural spill (doorway, courtyard, lighthouse apron, foundry floor)
  if (mask.spill && paths?.spill) {
    const [, sx, sy, rx, ry] = mask.spill;
    c.save();
    c.clip(paths.spill);
    c.globalAlpha = gain * 0.56;
    halo(c, sx, sy, rx, ry, warmStops);
    c.restore();
  }

  // Soft architectural bloom around focal home/beacon anchor (skipped on baseline derived masks with no verified anchor)
  if (!mask.derivedBaseline) {
    c.globalAlpha = gain * 0.52;
    halo(c, x, y, Math.max(w * 1.45, 22), Math.max(h * 1.08, 22), rimStops);
    halo(c, x, y + h * 0.68, Math.max(w * 1.5, 24), Math.max(h * 0.14, 10), rimStops);
  }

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

  // Selective snow accumulation along measured roof ridges, eaves, and steps
  if (grade.frostAlpha > 0 && paths?.frost) {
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
      c.stroke(paths.frost);
    }
  }

  c.restore();
}

/**
 * Three-plane atmospheric depth, Rayleigh aerial perspective, directional crepuscular light shafts,
 * and drifting sunlit cloud shadows (logical coordinates).
 */
export function paintDepthAtmosphere(c, profile, mask, grade, snapshot, timeMs, parallax) {
  if (!mask?.depthPlanes) return;
  const [W, H] = profile.logicalSize;
  const { horizonY, midgroundY, aerialStrength, sunAzimuthDeg } = mask.depthPlanes;
  const effects = new Set(snapshot.effectIds || []);
  const motion = Boolean(snapshot.motionAllowed && snapshot.mode !== "work" && snapshot.tier !== "still");
  const t = motion ? timeMs / 1000 : 0;
  const power = Math.min(1, (snapshot.intensity || 0) / 0.84);
  const atmo = snapshot.atmosphere || {};

  c.save();

  // 1. Far-plane Rayleigh aerial perspective horizon veil (scaled continuously across City -> District -> Exterior)
  const contScale = deriveContinuityScale(profile);
  if (effects.has("depth") || effects.has("air") || effects.has("fog")) {
    const visFactor = Math.max(0.4, Math.min(1.4, 1.35 - (atmo.visibilityKm ?? 14) / 22));
    const aerialAlpha = Math.min(0.34, aerialStrength * contScale.aerialScale * Math.max(0.32, grade.hazeAlpha * 1.15) * visFactor * power);
    if (aerialAlpha > 0.015) {
      const hy = horizonY + parallax.farY;
      const my = Math.max(hy + 40, midgroundY + parallax.farY * 0.45);
      const aerial = c.createLinearGradient(0, Math.max(0, hy - 95), 0, my);
      aerial.addColorStop(0, `${grade.skyHorizon}00`);
      aerial.addColorStop(0.45, `${grade.hazeColor}b8`);
      aerial.addColorStop(1, `${grade.hazeColor}00`);
      c.globalAlpha = aerialAlpha;
      c.fillStyle = aerial;
      c.fillRect(-30, Math.max(0, hy - 95), W + 60, my - Math.max(0, hy - 95));
    }
  }

  // 2. Directional crepuscular light shafts aligned to district solar azimuth (Explore dawn/dusk/clear day)
  if (
    motion &&
    (effects.has("depth") || effects.has("air")) &&
    (snapshot.variant === "dawn" || snapshot.variant === "dusk" || snapshot.variant === "day") &&
    aerialStrength >= 0.2
  ) {
    const fromRight = sunAzimuthDeg < 180;
    const originX = fromRight ? W * 0.88 + parallax.farX : W * 0.14 + parallax.farX;
    const slant = fromRight ? -W * 0.34 : W * 0.34;
    const beamAlpha = (snapshot.variant === "day" ? 0.055 : 0.095) * power * Math.min(1, grade.rimAlpha * 2.2);
    if (beamAlpha > 0.01) {
      for (let i = 0; i < 3; i++) {
        const sway = Math.sin(t * 0.18 + i * 1.9) * 32;
        const bx = originX + (i - 1) * (W * 0.16) + sway;
        const widthTop = W * (0.055 + i * 0.018);
        const widthBot = widthTop * 2.4;
        const sg = c.createLinearGradient(bx, 0, bx + slant * 0.65, midgroundY + 120);
        sg.addColorStop(0, `${grade.rimColor}aa`);
        sg.addColorStop(0.55, `${grade.rimColor}38`);
        sg.addColorStop(1, `${grade.rimColor}00`);
        c.globalAlpha = beamAlpha * (0.72 + 0.28 * Math.sin(t * 0.27 + i * 2.3));
        c.fillStyle = sg;
        c.beginPath();
        c.moveTo(bx - widthTop * 0.5, 0);
        c.lineTo(bx + widthTop * 0.5, 0);
        c.lineTo(bx + slant + widthBot * 0.5, midgroundY + 140);
        c.lineTo(bx + slant - widthBot * 0.5, midgroundY + 140);
        c.closePath?.();
        c.fill();
      }
    }
  }

  // 3. Drifting broad sunlit cloud shadows (velocity scaled by district altitude personality)
  const personality = getDistrictPersonality(profile);
  const pMod = evaluatePersonalityModulation(personality, grade, t, motion);
  if (
    motion &&
    (effects.has("cloud-shadows") || effects.has("air")) &&
    (snapshot.variant === "day" || snapshot.variant === "dawn" || snapshot.variant === "dusk") &&
    (atmo.cloudCover ?? 0.28) > 0.08 &&
    personality.cloudSpeed > 0
  ) {
    const cloudCover = Math.min(0.85, atmo.cloudCover ?? 0.28);
    const windSpeed = Math.max(4, atmo.windSpeedKph ?? 10) * personality.cloudSpeed;
    const driftSpan = W * 1.5;
    c.globalCompositeOperation = "source-over";
    for (let i = 0; i < 2; i++) {
      const cycle = ((t * (14 + windSpeed * 0.85) + i * (driftSpan * 0.52)) % driftSpan) - W * 0.25;
      const cx = cycle + parallax.nearX;
      const cy = midgroundY * (0.76 + i * 0.34) + parallax.nearY;
      const rx = W * (0.28 + i * 0.08);
      const ry = H * 0.16;
      const shadowAlpha = 0.055 * cloudCover * power * Math.sin(((cycle + W * 0.25) / driftSpan) * Math.PI);
      if (shadowAlpha <= 0.004) continue;
      c.globalAlpha = shadowAlpha;
      halo(c, cx, cy, rx, ry, [
        [0, "#101a2ccc"],
        [0.55, "#101a2c44"],
        [1, "#101a2c00"],
      ]);
    }
  }

  // 4. District-distinct architectural shadow geometry (zero ctx.filter, restrained alpha <= 0.085)
  if (
    (effects.has("depth") || effects.has("air")) &&
    (snapshot.variant === "day" || snapshot.variant === "dawn" || snapshot.variant === "dusk") &&
    pMod.shadowStrength > 0
  ) {
    const slant = Math.tan(pMod.shadowAngleRad) * (H * 0.42);
    c.globalCompositeOperation = "source-over";
    if (pMod.shadowStyle === "colonnade-raking" || pMod.shadowStyle === "travertine-long") {
      const cols = pMod.shadowStyle === "colonnade-raking" ? 4 : 3;
      const baseA = Math.min(0.075, pMod.shadowStrength * 0.18 * power);
      for (let i = 0; i < cols; i++) {
        const sx = W * (0.16 + i * (0.68 / cols)) + parallax.nearX * 0.25;
        const sw = W * (pMod.shadowStyle === "colonnade-raking" ? 0.045 : 0.085);
        const sg = c.createLinearGradient(sx, midgroundY * 0.85, sx + slant, H);
        sg.addColorStop(0, "rgba(18,22,34,0)");
        sg.addColorStop(0.4, "rgba(18,22,34,0.85)");
        sg.addColorStop(1, "rgba(18,22,34,0)");
        c.globalAlpha = baseA;
        c.fillStyle = sg;
        c.beginPath();
        c.moveTo(sx, midgroundY * 0.85);
        c.lineTo(sx + sw, midgroundY * 0.85);
        c.lineTo(sx + sw + slant, H);
        c.lineTo(sx + slant, H);
        c.closePath?.();
        c.fill();
      }
    } else if (pMod.shadowStyle === "sundial-gnomon") {
      // Agora / Kairos moving solar gnomon shadow aligned to solarAzimuthDeg
      const gx = W * 0.5;
      const gy = H * 0.64;
      const len = W * 0.24;
      const tipX = gx + Math.sin(pMod.shadowAngleRad * 1.45) * len;
      const tipY = gy + Math.cos(pMod.shadowAngleRad * 0.8) * (H * 0.2);
      c.globalAlpha = Math.min(0.08, pMod.shadowStrength * 0.19 * power);
      c.fillStyle = "#141826";
      c.beginPath();
      c.moveTo(gx - 18, gy);
      c.lineTo(gx + 18, gy);
      c.lineTo(tipX, tipY);
      c.closePath?.();
      c.fill();
    } else if (pMod.shadowStyle === "dappled-canopy" && (mask.foliageZones || []).length) {
      // Hearth dappled maple & courtyard leaf shadow drift beneath verified canopies
      c.globalAlpha = Math.min(0.068, pMod.shadowStrength * 0.19 * power);
      for (let i = 0; i < Math.min(4, mask.foliageZones.length); i++) {
        const [fx, fy, rx, ry] = mask.foliageZones[i];
        const sway = motion ? Math.sin(t * 0.72 + i * 1.9) * 14 : 0;
        halo(c, fx + slant * 0.28 + sway, Math.min(H * 0.92, fy + ry * 0.95), rx * 0.78, ry * 0.42, [
          [0, "#141820aa"],
          [0.6, "#14182038"],
          [1, "#14182000"],
        ]);
      }
    }
  }

  c.restore();
}

/**
 * Render bounded, deterministic architectural & natural signs of life (V4.1 §4.1: <= 4 low, <= 12 high, 0 in Work/RM).
 * Returns exact number of rendered living actors for telemetry & automated budget tests.
 */
export function paintSignsOfLife(c, profile, mask, grade, snapshot, timeMs, parallax, densityScale = 1.0) {
  if (!mask?.signsOfLife?.length) return 0;
  const motion = Boolean(snapshot.motionAllowed && snapshot.mode !== "work" && snapshot.tier !== "still");
  if (!motion) return 0;
  const effects = new Set(snapshot.effectIds || []);
  if (!effects.has("signs-of-life") && !effects.has("window") && !effects.has("air")) return 0;

  const cap = snapshot.tier === "high" ? Math.max(2, Math.round(ACTOR_CAP_HIGH * densityScale)) : Math.max(1, Math.round(ACTOR_CAP_LOW * densityScale));
  const t = timeMs / 1000;
  const power = Math.min(1, (snapshot.intensity || 0) / 0.84);
  const atmo = snapshot.atmosphere || {};
  const windNorm = Math.min(1.5, (atmo.windSpeedKph ?? 10) / 28);
  const windDirRad = (((atmo.windDirectionDeg ?? 245) - 180) * Math.PI) / 180;
  const windX = Math.cos(windDirRad) * (0.35 + windNorm);
  const paths = compileMaskPaths(mask);
  const isNightLike = snapshot.variant === "night" || snapshot.variant === "dusk" || snapshot.variant === "rain";
  const isDayLike = snapshot.variant === "day" || snapshot.variant === "dawn" || snapshot.variant === "dusk";

  let renderedActors = 0;
  c.save();

  for (let idx = 0; idx < mask.signsOfLife.length && renderedActors < cap; idx++) {
    const actor = mask.signsOfLife[idx];

    if (actor.kind === "fire-flicker") {
      // Locked strictly to real fireplace/forge/brazier cavity (1.000x, zero parallax drift)
      // A named light (lantern, lamp, twinkle) keeps the city's rhythm for its kind; a cue-map wick
      // flickers as a flame. Both are seeded by position, so no two lights pulse together.
      const seed = Math.abs(Math.sin(actor.x * 12.9898 + actor.y * 78.233)) * 43758.5453 % 1;
      const k = 0.8 + 0.45 * seed, p = seed * 40;
      const flicker = actor.light
        ? Math.max(0, Math.min(1, (lightLevel(actor.light, t, actor.x, actor.y) - 0.45) / 0.55))
        : 0.5 +
          0.28 * Math.sin(t * 5.1 * k + p) +
          0.14 * Math.sin(t * 11.7 * k + p * 1.7) +
          0.08 * Math.cos(t * 17.3 * k + p * 2.3);
      const gain = Math.max(0.18, grade.warmth) * power * (0.35 + 0.65 * flicker);
      const rad = actor.radius * (0.86 + 0.24 * flicker);
      const tint = actor.tint || "#ffae54";
      c.globalCompositeOperation = "screen";
      c.globalAlpha = Math.min(0.62, gain * 0.56);
      // One cached sprite per tint: a drawImage per light, not a fresh gradient every frame.
      const sprite = flickerSprite(tint);
      const ry = rad * 1.12, cy = actor.y - (actor.light ? 0 : flicker * 3);
      if (sprite) c.drawImage(sprite, actor.x - rad, cy - ry, rad * 2, ry * 2);
      else halo(c, actor.x, cy, rad, ry, flickerStops(tint));
      if (actor.wick) paintWick(c, actor.wick, t, windX, power);
      renderedActors++;
    } else if (actor.kind === "ember-drift") {
      // Cooling Foundry micro-embers climbing and curving gently with wind
      const count = Math.min(actor.count || 5, cap - renderedActors);
      c.globalCompositeOperation = "screen";
      for (let i = 0; i < count; i++) {
        const cycle = (t * (0.28 + (i % 3) * 0.08) + i / Math.max(1, count) + idx * 0.37) % 1;
        const ex = actor.x + Math.sin(cycle * 9 + i * 2.4) * (actor.spread * 0.42) + cycle * windX * 42;
        const ey = actor.y - cycle * actor.rise;
        const fade = Math.sin(cycle * Math.PI);
        const color = cycle < 0.35 ? "#ffe69e" : cycle < 0.7 ? "#ff7c28" : "#a82a0e";
        c.globalAlpha = fade * (0.45 + 0.45 * grade.warmth) * power;
        c.fillStyle = color;
        c.beginPath();
        c.arc(ex, ey, Math.max(0.8, (1 - cycle * 0.65) * 2.2), 0, Math.PI * 2);
        c.fill();
        renderedActors++;
      }
    } else if (actor.kind === "lighthouse-beam" && isNightLike) {
      // Rotating volumetric Harbor Fresnel beam sweeping gracefully across mist & sky
      const angle = Math.sin(t * (actor.speed || 0.45) + idx) * 0.85 - 2.35; // sweeps out over harbor water & horizon
      const halfSpread = (((actor.spreadDeg || 16) * Math.PI) / 180) * 0.5;
      const range = actor.range || 460;
      const bx = actor.x;
      const by = actor.y;
      const tx = bx + Math.cos(angle) * range;
      const ty = by + Math.sin(angle) * range;
      const beamGrad = c.createLinearGradient(bx, by, tx, ty);
      beamGrad.addColorStop(0, "#fffbe0cc");
      beamGrad.addColorStop(0.28, "#ffd48058");
      beamGrad.addColorStop(1, "#ffd48000");

      c.globalCompositeOperation = "screen";
      c.globalAlpha = Math.min(0.55, (0.26 + grade.warmth * 0.32 + grade.hazeAlpha * 0.25) * power);
      c.fillStyle = beamGrad;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(bx + Math.cos(angle - halfSpread) * range, by + Math.sin(angle - halfSpread) * range);
      c.lineTo(bx + Math.cos(angle + halfSpread) * range, by + Math.sin(angle + halfSpread) * range);
      c.closePath?.();
      c.fill();

      // Fresnel lens core flash peaking as beam aligns toward viewer
      const flash = 0.5 + 0.5 * Math.cos(t * (actor.speed || 0.45) * 2);
      c.globalAlpha = (0.35 + 0.45 * flash) * power;
      halo(c, bx, by, 22 + flash * 16, 22 + flash * 16, [
        [0, "#ffffff"],
        [0.4, "#ffe29688"],
        [1, "#ffd48000"],
      ]);
      renderedActors++;
    } else if (actor.kind === "waterfall-spray") {
      // Acropolis waterfall & Civic Forum fountain cool fine spray mist
      c.globalCompositeOperation = "screen";
      const pulses = 3;
      for (let i = 0; i < pulses; i++) {
        const cyc = (t * 0.42 + i / pulses) % 1;
        const px = actor.x + Math.sin(t * 1.4 + i * 2.1) * (actor.rx * 0.28) + windX * cyc * 14;
        const py = actor.y - cyc * (actor.ry * 0.65);
        c.globalAlpha = Math.sin(cyc * Math.PI) * 0.22 * power;
        halo(c, px, py, actor.rx * (0.45 + cyc * 0.4), actor.ry * (0.35 + cyc * 0.3), [
          [0, "#eef7ffcc"],
          [0.55, "#d4e8f844"],
          [1, "#d4e8f800"],
        ]);
      }
      renderedActors++;
    } else if (actor.kind === "distant-birds" && isDayLike) {
      // Far-plane gliding silhouettes soaring along high sky thermals (0.96x parallax)
      const count = Math.min(actor.count || 3, cap - renderedActors);
      c.globalCompositeOperation = "source-over";
      c.strokeStyle = snapshot.variant === "dusk" ? "#2d2838" : "#3a4558";
      c.lineWidth = 1.45;
      c.lineCap = "round";
      for (let i = 0; i < count; i++) {
        const phase = (t * (0.045 + i * 0.008) + i * 0.31 + idx * 0.17) % 1;
        const bx = actor.x - actor.span * 0.5 + phase * actor.span + parallax.farX;
        const by = actor.y + Math.sin(phase * Math.PI * 2 + i * 1.5) * 14 + (i - 1) * 9 + parallax.farY;
        const wing = Math.sin(t * (4.4 + i * 0.7) + i * 2) * 3.2;
        const size = 4.6 + (i % 2) * 1.4;
        c.globalAlpha = Math.sin(phase * Math.PI) * 0.58 * power;
        c.beginPath();
        c.moveTo(bx - size, by - wing);
        c.quadraticCurveTo(bx - size * 0.35, by - 2.4, bx, by);
        c.quadraticCurveTo(bx + size * 0.35, by - 2.4, bx + size, by - wing);
        c.stroke();
        renderedActors++;
      }
    } else if (
      actor.kind === "meteor-glint" &&
      snapshot.variant === "night" &&
      (atmo.cloudCover ?? 0.15) < 0.45 &&
      paths?.sky
    ) {
      // Rare high-altitude clear-sky meteor glint (0.55s streak every 14s, strictly clipped to skyPolygon)
      const period = 14;
      const local = (t + idx * 5.3) % period;
      if (local < 0.55) {
        const p = local / 0.55;
        const sx = actor.x + p * (actor.span || 240) * 0.55 + parallax.farX;
        const sy = actor.y + p * 74 + parallax.farY;
        const len = 34 * Math.sin(p * Math.PI);
        c.save();
        c.clip(paths.sky);
        c.globalCompositeOperation = "screen";
        const mg = c.createLinearGradient(sx, sy, sx - len, sy - len * 0.45);
        mg.addColorStop(0, "#ffffff");
        mg.addColorStop(0.4, "#cfe4ff88");
        mg.addColorStop(1, "#cfe4ff00");
        c.globalAlpha = Math.sin(p * Math.PI) * 0.82 * power;
        c.strokeStyle = mg;
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx - len, sy - len * 0.45);
        c.stroke();
        c.restore();
        renderedActors++;
      }
    }
  }

  c.restore();
  return renderedActors;
}

/** Paint animated/deterministic dynamic scene layers in logical space: starfield, water ripples, fog, smoke, foliage, signs of life. */
export function paintLivingLayers(c, profile, mask, grade, snapshot, timeMs, densityScale = 1.0, homePulseDelta = 0, parallax = { farX: 0, farY: 0, nearX: 0, nearY: 0 }) {
  if (!mask) return 0;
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
  const paths = compileMaskPaths(mask);
  const personality = getDistrictPersonality(profile);
  const pMod = evaluatePersonalityModulation(personality, grade, t, motion);

  c.save();

  // 1. Astronomical starfield — clipped strictly to skyPolygon, clarity scaled by district altitude personality
  if (
    effects.has("stars") &&
    grade.skyStarAlpha > 0.05 &&
    paths?.sky &&
    (atmo.cloudCover ?? 0.15) < 0.65
  ) {
    const cloudFade = 1 - Math.min(1, (atmo.cloudCover ?? 0.15) / 0.65);
    const starVis = Math.min(1, grade.skyStarAlpha * pMod.starBoost * cloudFade * power);
    if (starVis > 0.04) {
      c.save();
      c.clip(paths.sky);
      const rand = seededPrng(seed ^ 0x51a7);
      const count = Math.round((snapshot.tier === "high" ? 130 : 55) * densityScale);
      for (let i = 0; i < count; i++) {
        const sx = rand() * W + parallax.farX * 0.65;
        const sy = rand() * (H * 0.48) + parallax.farY * 0.65;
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

  // 2. Depth-aware atmospheric mist & marine sea fog (altitude & drift tuned by district personality)
  if (effects.has("fog") && (mask.fogBands || []).length) {
    const fogStrength = Math.max(grade.hazeAlpha, atmo.fogDensity ?? 0) * pMod.fogAlphaMult * power;
    if (fogStrength > 0.06) {
      c.save();
      if(mask.clipFogToSky&&paths?.sky)c.clip(paths.sky);
      const horizonY = mask.depthPlanes?.horizonY ?? H * 0.25;
      const thermalRise = pMod.fogAltitude === "thermal-plume" || pMod.fogAltitude === "canal-surface";
      for (let i = 0; i < mask.fogBands.length; i++) {
        const [fx, fy, rx, ry, density] = mask.fogBands[i];
        const isNear = fy > horizonY * 1.8;
        const pxShift = isNear ? parallax.nearX * 0.55 : parallax.farX * 0.75;
        const pyShift = isNear ? parallax.nearY * 0.45 : parallax.farY * 0.6;
        const driftX = motion ? Math.sin(t * 0.14 * pMod.fogDriftScale + i * 2.1 + seed * 0.001) * (24 + windNorm * 34) * pMod.fogDriftScale : 0;
        const driftY = motion ? (thermalRise ? -Math.abs(Math.sin(t * 0.22 + i)) * 18 : Math.cos(t * 0.11 + i) * 7) : 0;
        c.globalAlpha = Math.min(0.46, fogStrength * density * 0.65);
        halo(c, fx + driftX + pxShift, fy + driftY + pyShift, rx, ry, [
          [0, `${grade.hazeColor}a8`],
          [0.55, `${grade.hazeColor}40`],
          [1, `${grade.hazeColor}00`],
        ]);
      }
      c.restore();
    }
  }

  // 3. Deterministic chimney, Foundry forge & thermal bathhouse smoke/steam wisps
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

  // 4. Water movement & lantern specular reflections (any permanent waterZone or rain-wet surface)
  if (effects.has("water") && ((mask.ripples || []).length || (mask.waterZones || []).length)) {
    const isRain = snapshot.variant === "rain" || (atmo.wetness ?? 0) > 0.35;
    const hasPermanentWater = (mask.waterZones || []).some((z) => !z.wetOnly);
    c.save();
    if ((isRain || hasPermanentWater) && clipWater(c, mask, isRain)) {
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
          const waveSpeed = (1.1 + pMod.waterFreq * 0.65) + windNorm * 0.9;
          const wave = i * (pMod.waterWaveStyle === "venetian-ribbon" ? 1.25 : 1.739) + u * 0.03 + (motion ? t * waveSpeed : 0);
          const ribbonStretch = pMod.waterWaveStyle === "venetian-ribbon" ? 1.18 : pMod.waterWaveStyle === "mirror-still" ? 0.62 : 1.0;
          c.globalAlpha = (isRain ? 0.56 : 0.62) * reflectionGain * (1 - frac * 0.86) * (0.58 + 0.4 * Math.sin(wave));
          const xShift = rw * (0.46 + 0.13 * pMod.waterAmp * Math.sin(wave * 1.4));
          const span = rw * (0.76 + 0.24 * pMod.waterAmp * Math.cos(wave * 0.9)) * ribbonStretch;
          const thick = 0.7 + 0.95 * (pMod.waterWaveStyle === "harbor-swell" ? 1.35 : 1.0) * Math.cos(wave) ** 2;
          c.fillRect(u - xShift, v + rh * frac, span, thick);
        }
      }
    }
    c.restore();
  }

  // A narrow stream has its own center line, distinct from the receiving
  // basin. Highlights accelerate down the line and cannot cross either end.
  if (effects.has("water") && motion && mask.flows?.length) {
    c.save();
    c.globalCompositeOperation = "screen";
    c.strokeStyle = "#e3f7ff";
    for (const [x1,y1,x2,y2,width] of mask.flows) {
      const point = u => [x1+(x2-x1)*u, y1+(y2-y1)*u*u];
      const threads = Math.min(8, Math.ceil(width * densityScale));
      for (let j=0; j<threads; j++) {
        const u = (t * (1.24 + .07*j) + .618*j) % 1;
        const offset = width*((j+.5)/threads-.5);
        const [a,b]=point(u), [x,y]=point(Math.min(u+.092,1));
        c.globalAlpha = power*.58*Math.sin(u*Math.PI);
        c.lineWidth = .65 + u*1.45;
        c.beginPath();
        c.moveTo(a+offset,b);
        c.lineTo(x+offset,y);
        c.stroke();
      }
    }
    c.restore();
  }

  // 5. Subtle seasonal foliage canopy tint & wind shimmer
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
  if (profile.isHomeLandmark && homePulseDelta !== 0 && mask.panes?.length && paths?.panes?.length) {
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

  // 7. Bounded architectural & natural signs of life (0 in Work mode or reduced motion)
  let activeActors = paintSignsOfLife(c, profile, mask, grade, snapshot, timeMs, parallax, densityScale);

  // 8. District-signature physical accents (strictly within V4.1 actor budget; 0 in Work/RM)
  const cap = snapshot.tier === "high" ? Math.max(2, Math.round(ACTOR_CAP_HIGH * densityScale)) : Math.max(1, Math.round(ACTOR_CAP_LOW * densityScale));
  if (motion && activeActors < cap) {
    // Foundry rhythmic forge-bellows under-arch furnace glow
    if (pMod.bellowsPulse > 0 && personality.bellowsHz > 0) {
      const anchor = (mask.signsOfLife || []).find((a) => a.kind === "fire-flicker") || (mask.spill ? { x: mask.spill[1], y: mask.spill[2] } : null);
      if (anchor) {
        c.globalCompositeOperation = "screen";
        c.globalAlpha = Math.min(0.32, (0.1 + pMod.bellowsPulse * 0.22) * power * Math.max(0.45, grade.warmth));
        halo(c, anchor.x, anchor.y, 175 + pMod.bellowsPulse * 48, 115 + pMod.bellowsPulse * 34, [
          [0, "#ff923ccc"],
          [0.5, "#e0481444"],
          [1, "#c82d0800"],
        ]);
        activeActors++;
      }
    }
    // Sanctum / Agora specular brass dome & clockwork catchlight glint
    if (pMod.moteStyle === "brass-glint" && pMod.glintAlpha > 0.15 && activeActors < cap) {
      const gx = W * 0.5 + parallax.farX * 0.3;
      const gy = H * 0.34 + parallax.farY * 0.3;
      c.globalCompositeOperation = "screen";
      c.globalAlpha = pMod.glintAlpha * 0.42 * power;
      halo(c, gx, gy, 36, 12, [
        [0, "#fff8de"],
        [0.5, "#f2d69966"],
        [1, "#f2d69900"],
      ]);
      halo(c, gx, gy, 10, 34, [
        [0, "#fff8de"],
        [0.5, "#f2d69955"],
        [1, "#f2d69900"],
      ]);
      activeActors++;
    }
    // Old Town gentle drifting jacaranda/blossom motes in daylight & dusk breeze
    if (
      pMod.moteStyle === "jacaranda-drift" &&
      (snapshot.variant === "day" || snapshot.variant === "dawn" || snapshot.variant === "dusk") &&
      (mask.foliageZones || []).length &&
      activeActors < cap
    ) {
      const blossomCount = Math.min(3, cap - activeActors);
      c.globalCompositeOperation = "screen";
      for (let i = 0; i < blossomCount; i++) {
        const [fx, fy, rx, ry] = mask.foliageZones[i % mask.foliageZones.length];
        const cyc = (t * (0.16 + i * 0.04) + i * 0.37) % 1;
        const bx = fx + Math.sin(cyc * 7 + i * 2) * rx * 0.65 + cyc * windX * 85;
        const by = fy + cyc * (ry * 1.4 + 45);
        c.globalAlpha = Math.sin(cyc * Math.PI) * 0.48 * power;
        c.fillStyle = i % 2 === 0 ? "#d9b8ff" : "#ffe0b2";
        c.beginPath();
        c.ellipse?.(bx, by, 2.6, 1.4, cyc * 3.1, 0, Math.PI * 2);
        c.fill();
        activeActors++;
      }
    }
  }

  c.restore();
  return activeActors;
}

/** Paint repeating dual-depth wind-angled precipitation sheet for GPU-composited seamless scrolling. */
export function paintPrecipitationSheet(c, w, h, { snow = false, limited = false, windSpeedKph = 12, densityScale = 1.0, seed = 581, rainColumns = null } = {}) {
  const rand = seededPrng(seed);
  const baseCount = Math.min(limited ? 75 : 290, Math.round((w * h) / 2800) + 52);
  const count = Math.max(24, Math.round(baseCount * densityScale));
  const slant = Math.min(0.55, 0.2 + (windSpeedKph / 50) * 0.35);
  // The sheet is static and translated by the compositor. Distribute its
  // existing particle budget across visible apertures, by width. The fixed
  // plate clip excludes mouldings, foliage, furniture and the foreground.
  const span=rainColumns?.reduce((n,[a,b])=>n+b-a,0)||0;
  function sampleX(u){
    if(!span)return u*w;
    let offset=u*span;
    for(const [a,b] of rainColumns){
      if(offset<b-a)return a+offset;
      offset-=b-a;
    }
    return rainColumns[0][0];
  }

  for (let i = 0; i < count; i++) {
    const x = sampleX(rand());
    const y = rand() * h;
    const z = rand() ** (span?1.8:3);
    for (const shift of [0, h]) {
      c.save();
      c.translate(0, shift);
      c.globalAlpha = (span ? 0.32 : 0.2) + z * 0.56;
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
        c.strokeStyle = span ? "#e6efffc9" : "#dce7fc99";
        c.lineWidth = (span ? 0.74 : 0.55) + 0.58 * z;
        c.stroke();
      }
      c.restore();
    }
  }
  c.globalAlpha = 1;
}

// Low-frequency cloud light just outside an aperture. Tile two copies of a
// periodic field and let the existing animation lifecycle move the texture.
// The opening itself remains fixed in the coordinate system of the artwork.
export function paintCloudBank(ctx, {variant, phase, seed, limited}) {
  const {canvas}=ctx;
  const w=limited?144:288,h=limited?72:144;
  canvas.width=2*w;canvas.height=h;
  const image=ctx.createImageData(w,h), data=image.data;
  const rand=seededPrng(seed);
  const octaves=[6,12,24,48].map(nx=>{
    const ny=nx;
    const knots=Float32Array.from({length:nx*(ny+1)},rand);
    const smooth=f=>f*f*(3-2*f);
    const mix=(a,b,f)=>a+(b-a)*f;
    return (x,y)=>{
      const u=x*nx,v=y*ny,i=Math.floor(u),j=Math.floor(v)*nx;
      const a=i%nx,b=(i+1)%nx,t=smooth(u-i);
      return mix(mix(knots[j+a],knots[j+b],t),
        mix(knots[j+nx+a],knots[j+nx+b],t),smooth(v%1));
    };
  });
  const snow=variant==="snow",rain=variant==="rain";
  const night=phase==="night";
  const cold=snow||rain;
  const colors=snow?[[87,118,160],[211,233,248]]:
    rain?(night?[[8,15,40],[71,92,130]]:[[28,46,73],[144,156,183]]):
    phase==="dawn"?[[72,108,166],[255,181,123]]:
    phase==="dusk"?[[68,47,126],[246,121,83]]:[[46,117,178],[205,231,253]];
  const [top,base]=colors;
  for(let j=0;j<h;j++){
    const y=j/h,fade=Math.max(0,Math.min(1,(.52-y)/.26));
    if(!fade)break;
    for(let i=0;i<w;i++){
      const x=i/w;
      const v=octaves[0](x,y)*.52+octaves[1](x,y)*.27+octaves[2](x,y)*.14+octaves[3](x,y)*.07;
      const light=Math.min(1,Math.max(0,(v-.5)*(cold?1.4:.7)+Math.min(.84,y*2.45)));
      const k=(j*w+i)*4;
      for(let ch=0;ch<3;ch++)data[k+ch]=top[ch]+(base[ch]-top[ch])*light;
      data[k+3]=255*fade*Math.min(1,(cold ? .67 : .56)+.37*v);
    }
  }
  ctx.putImageData(image,0,0);
  ctx.putImageData(image,w,0);
}

/**
 * Mount a shared composable environmental scene (V4.1 §4.1 SceneMount contract).
 * Maintains at most 1 steady-state RAF loop (0 RAF when still/reduced-motion/work).
 */
export async function mountScene(container, context) {
  const { profile, world, signal, assets, interactions: interactionEngine = null } = context || {};
  if (!container || !profile || !world || !assets) {
    throw new TypeError("mountScene requires container, profile, world, and assets");
  }

  const { glass, layer, weather, clouds, readView, locateHome, onGovernorTier } = assets;
  const ctxA = layer?.getContext?.("2d") || null;
  const ctxB = weather?.getContext?.("2d") || null;
  const mask = profile.kind === "interior" && profile.privacy === "decor-public"
    ? assets.interiorMask || null : getSceneMask(profile);
  const governor = createPerformanceGovernor({ tier: "high" });

  const mediaQuery =
    typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false, addEventListener() {}, removeEventListener() {} };

  let paused = false;
  let offscreen = false;
  let dead = false;
  let contextLost = false;
  const lostContexts = new Set();
  let rafId = 0;
  let lastFrameMs = 0;
  let lastActiveActors = 0;
  let solarHourOverride = null;
  let interactions = []; // Bounded <= 2 non-identifying local pointer reactions (ember swell / water ripple; zero storage/PII)
  let prevStaticKey = "";
  let prevPrecipKey = "", cloudKey = "";
  let prevPlateKey = "";
  let emissivePlate = null;
  let unsub = null;
  let unsubInteractions = null;
  let io = null;
  let resizeObs = null;

  function canAnimate(snap, reduced) {
    if (dead || paused || offscreen || contextLost) return false;
    if (reduced || mediaQuery.matches || globalThis.navigator?.connection?.saveData) return false;
    if (!snap || snap.version !== 1 || !snap.motionAllowed || snap.mode === "work" || snap.mode === "scene-free" || snap.ambience === "off" || snap.tier !== "high") return false;
    const gov = governor.getState();
    if (gov.tier === "still") return false;
    const eff = snap.effectIds || [];
    return Boolean(
      mask &&
        (eff.includes("water") ||
          eff.includes("fog") ||
          eff.includes("steam") ||
          eff.includes("stars") ||
          eff.includes("foliage") ||
          eff.includes("cloud-shadows") ||
          eff.includes("signs-of-life") ||
          eff.includes("depth") ||
          (mask.signsOfLife && mask.signsOfLife.length > 0) ||
          (profile.isHomeLandmark && eff.includes("pulse")))
    );
  }

  function animations() {
    return [...(clouds?.getAnimations?.() || []), ...(weather?.getAnimations?.() || []), ...(glass?.lastElementChild?.getAnimations?.() || [])];
  }
  function clearAnimations() { animations().forEach((a) => a.cancel()); }
  function readCurrentView() { try { return readView?.() || null; } catch { return null; } }
  function validView(v) {
    return !!v && Number.isFinite(v.w) && v.w > 0 && Number.isFinite(v.h) && v.h > 0 &&
      Number.isFinite(v.view?.s) && v.view.s > 0 && Number.isFinite(v.view?.x) && Number.isFinite(v.view?.y);
  }
  function hidePresentation() {
    prevStaticKey = ""; prevPrecipKey = ""; cloudKey = ""; lastActiveActors = 0;
    clearAnimations(); stopLoop(); container.hidden = true; locateHome?.(null);
  }

  function renderFrame(nowMs = performance.now(), forceStatic = false) {
    if (dead || paused || offscreen || contextLost) return;
    const tStart = performance.now();
    const viewInfo = readCurrentView();
    if (!validView(viewInfo) || !ctxA || !ctxB) { hidePresentation(); return; }

    const { view: v, w, h, reduced, plate } = viewInfo;
    const snap = world.snapshot();
    const isStill = Boolean(reduced || mediaQuery.matches || globalThis.navigator?.connection?.saveData);
    if (
      !snap ||
      snap.version !== 1 ||
      snap.mode === "scene-free" ||
      snap.ambience === "off" ||
      profile.privacy === "neutral-private-threshold"
    ) {
      hidePresentation(); return;
    }

    container.hidden = false;
    const gov = governor.getState();
    const effectiveLimited = isStill || snap.tier !== "high" || snap.mode === "work" || gov.tier !== "high";
    const motionOn = !isStill && snap.motionAllowed === true && snap.mode !== "work" && snap.tier === "high" && gov.tier !== "still";
    // Continuous 24h solar progression in 'real' clock mode or when an explicit solarHour scrubber is active
    let activeSolarHour = Number.isFinite(solarHourOverride) ? solarHourOverride : Number.isFinite(snap.solarHour) ? snap.solarHour : null;
    if (activeSolarHour === null && snap.timeMode === "real" && Number.isFinite(snap.instantMs) && snap.instantMs > 0) {
      const d = new Date(snap.instantMs);
      activeSolarHour = d.getHours() + d.getMinutes() / 60;
    }
    const grade = resolveContinuousSceneGrade(profile.paletteId, snap.variant, snap.phase, snap.season, activeSolarHour);
    const homeSignal = profile.isHomeLandmark ? deriveHomeSignal(snap) : null;
    const homePulseDelta = homeSignal && motionOn ? evaluateHomePulse(homeSignal, nowMs) : 0;

    const power = Math.min(1, (snap.intensity || 0) / 0.84);
    const dpr = Math.min(2, (typeof devicePixelRatio === "number" ? devicePixelRatio : 1) * gov.dprScale);
    const pixelCap = effectiveLimited ? 1100000 : (w >= 2560 ? 1550000 : 1950000);
    const ratio = Math.min(dpr, Math.sqrt(pixelCap / Math.max(1, w * h)));
    const cw = Math.max(1, Math.round(w * ratio));
    const ch = Math.max(1, Math.round(h * ratio));

    const iState = interactionEngine ? interactionEngine.getSceneState(profile.id) : null;
    const staticKey = [
      v.s, v.x, v.y, w, h, cw, ch, snap.variant, snap.phase, snap.season, snap.intensity, snap.mode,
      snap.tier, motionOn, effectiveLimited, (snap.effectIds || []).join(","), plate?.src, plate?.naturalWidth,
      gov.dprScale, gov.densityScale, activeSolarHour === null ? "" : Math.round(activeSolarHour * 20),
      iState?.lanternLevel || "", iState?.windowLevel || "", iState?.sheltered ? "S" : "",
      iState?.beaconAligned ? "B" : "", Math.round((iState?.fireplaceBoost || 0) * 100),
    ].join("/");

    const animated = canAnimate(snap, reduced);
    if (!animated && !forceStatic && staticKey === prevStaticKey) {
      stopLoop();
      locateHome?.(locateLogical(profile, v, w, h));
      return;
    }
    prevStaticKey = staticKey;

    // 1. Multiply atmospheric grade (smooth 260ms crossfade on discrete change; immediate continuous tint on solar scrub)
    const skyCss = `linear-gradient(172deg, ${grade.skyTop} 0%, ${grade.archTop} 36%, ${grade.archBottom} 82%)`;
    container.dataset.motion = motionOn ? "on" : "off";
    container.dataset.variant = snap.variant;
    container.dataset.source = snap.source || "artistic";
    if (homeSignal) container.dataset.homePulse = homeSignal.pulse;

    if (!motionOn && glass?.lastElementChild) {
      glass.lastElementChild.getAnimations?.().forEach((a) => a.cancel());
    }
    const gradeKey = `${snap.variant}/${activeSolarHour === null ? "d" : Math.round(activeSolarHour * 10)}`;
    if (glass && (glass.dataset.variant !== snap.variant || glass.dataset.gradeKey !== gradeKey)) {
      const oldLayer = glass.firstElementChild;
      const nowLayer = glass.lastElementChild;
      if (oldLayer && nowLayer) {
        oldLayer.style.background = nowLayer.style.background || skyCss;
        nowLayer.getAnimations?.().forEach((a) => a.cancel());
        nowLayer.style.background = skyCss;
        if (motionOn && activeSolarHour === null && glass.dataset.variant && glass.dataset.variant !== snap.variant && typeof nowLayer.animate === "function") {
          nowLayer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
        }
      }
      glass.dataset.variant = snap.variant;
      glass.dataset.gradeKey = gradeKey;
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
      const wanted = effects.has("window") && mask;
      const source = wanted ? lightSource(plate, profile.logicalSize, () => {
        prevPlateKey = null;
        if (!dead) queueMicrotask(() => { if (!dead) renderFrame(performance.now(), true); });
      }) : null;
      emissivePlate = wanted && source ? buildEmissivePlate(profile, mask, grade, source, effectiveLimited) : null;
      // Still scaling down off the main thread: build on a later frame instead of decoding 8K here.
      prevPlateKey = wanted && !source ? null : plateKey;
    }

    // 3. Paint screen-blended sky glow + three-plane depth + locked architectural lights + living layers
    if (layer.width !== cw || layer.height !== ch) {
      layer.width = cw;
      layer.height = ch;
    }
    ctxA.setTransform(cw / w, 0, 0, ch / h, 0, 0);
    ctxA.clearRect(0, 0, w, h);

    // Directional solar/lunar horizon rim glow (honors continuous solarAzimuthDeg when scrubbing/live)
    if (effects.has("air")) {
      const horizonY = locateLogical(profile, v, w, h, [0.5, profile.sky || 0.16, 0, 0])[1];
      const az = Number.isFinite(grade.solarAzimuthDeg) ? grade.solarAzimuthDeg : (mask?.depthPlanes?.sunAzimuthDeg ?? 248);
      const sunOnRight = az < 180;
      const rimX = w * (sunOnRight ? 0.84 - (az / 180) * 0.24 : 0.18 + ((360 - az) / 180) * 0.24);
      ctxA.globalAlpha = power * grade.rimAlpha;
      halo(ctxA, rimX, horizonY, w * 0.72, h * 0.54, [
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

    // Logical-space transform for depth planes, locked architectural lights & living layers
    const parallax = computeDepthParallax(v, profile.logicalSize, motionOn);
    // Renderer-detected stillness (OS reduced motion, Save-Data, governor 'still') overrides snapshot motion
    const paintSnap = motionOn ? snap : { ...snap, motionAllowed: false };
    ctxA.save();
    ctxA.translate(w / 2 - v.x * v.s, h / 2 - v.y * v.s);
    ctxA.scale(v.s, v.s);

    if (mask) {
      paintDepthAtmosphere(ctxA, profile, mask, grade, paintSnap, nowMs, parallax);
    }

    if (effects.has("window") && mask && !mask.derivedBaseline) {
      const winGain = iState ? iState.windowGain : 1.0;
      const gain = Math.min(1.25, (grade.warmth + homePulseDelta) * winGain);
      if (emissivePlate) {
        ctxA.globalCompositeOperation = "screen";
        ctxA.globalAlpha = Math.min(1, power * gain);
        ctxA.drawImage(emissivePlate, 0, 0, ...profile.logicalSize);
      } else {
        paintArchitecturalLights(ctxA, profile, mask, grade, Math.min(1, power * gain));
      }
      // Incremental lantern brightness & stoked hearth warmth (zero emissivePlate rebuilds)
      if (iState && (iState.lanternGain > 1.05 || iState.fireplaceBoost > 0.01 || iState.beaconAligned)) {
        const role = LIGHTING_ROLES[mask.role || grade.defaultRole] || LIGHTING_ROLES["hearth-amber"];
        ctxA.save();
        ctxA.globalCompositeOperation = "screen";
        if (iState.lanternGain > 1.05) {
          const boostA = Math.min(0.45, (iState.lanternGain - 1.0) * 1.15 * power);
          for (const [cx, cy, cr] of mask.candles || []) {
            ctxA.globalAlpha = boostA;
            halo(ctxA, cx, cy, cr * 10.5, cr * 10.5, [
              [0, `${role.core}e8`],
              [0.45, `${role.mid}66`],
              [1, `${role.outer}00`],
            ]);
          }
        }
        if (iState.fireplaceBoost > 0.01) {
          const fireAnchor = (mask.signsOfLife || []).find((a) => a.kind === "fire-flicker") ||
            (mask.candles?.[0] ? { x: mask.candles[0][0], y: mask.candles[0][1], radius: 48 } : null);
          if (fireAnchor) {
            ctxA.globalAlpha = Math.min(0.52, iState.fireplaceBoost * 1.55 * power);
            halo(ctxA, fireAnchor.x, fireAnchor.y, (fireAnchor.radius || 48) * 2.4, (fireAnchor.radius || 48) * 2.2, [
              [0, "#fff8d4"],
              [0.38, "#ffaa4499"],
              [1, "#ff681800"],
            ]);
          }
        }
        if (iState.beaconAligned) {
          const [W, H] = profile.logicalSize;
          const lh = (mask.signsOfLife || []).find((a) => a.kind === "lighthouse-beam" || a.kind === "lighthouse-sweep");
          const bx = lh ? lh.x : W * 0.52;
          const by = lh ? lh.y : H * 0.34;
          ctxA.globalAlpha = 0.34 * power;
          halo(ctxA, bx, by, 72, 26, [
            [0, "#fffbe0"],
            [0.5, "#ffd88466"],
            [1, "#ffd88400"],
          ]);
        }
        ctxA.restore();
      }
    }

    if (mask) {
      lastActiveActors = paintLivingLayers(ctxA, profile, mask, grade, paintSnap, nowMs, gov.densityScale, homePulseDelta, parallax);
      // Bounded non-identifying owner interaction reactions (local + shared interaction engine impulses; 0 in Work/RM)
      const combinedImpulses = [];
      if (motionOn) {
        interactions = interactions.filter((it) => nowMs - it.atMs < it.durMs);
        for (const it of interactions) combinedImpulses.push({ ...it, ageMs: nowMs - it.atMs });
        if (iState?.impulses?.length) {
          const wallNow = Date.now();
          for (const it of iState.impulses) {
            const ageMs = wallNow - it.atMs;
            if (ageMs >= 0 && ageMs < it.durMs) combinedImpulses.push({ ...it, ageMs });
          }
        }
      } else if (interactions.length) {
        interactions = [];
      }
      if (motionOn && combinedImpulses.length) {
        ctxA.save();
        ctxA.globalCompositeOperation = "screen";
        for (const it of combinedImpulses) {
          const p = Math.max(0, Math.min(1, it.ageMs / it.durMs));
          const fade = Math.sin(p * Math.PI);
          if (it.type === "ember") {
            ctxA.globalAlpha = fade * 0.22 * power;
            halo(ctxA, it.x, it.y - p * 14, 62 + p * 28, 66 + p * 24, [
              [0, "#fff5cc"],
              [0.45, "#ffb45488"],
              [1, "#ff7c2800"],
            ]);
            for (let k = 0; k < 3; k++) {
              const sx = it.x + Math.sin(p * 6 + k * 2.1) * 18 + (k - 1) * 10;
              const sy = it.y - p * (36 + k * 14);
              ctxA.globalAlpha = fade * 0.65 * power;
              ctxA.fillStyle = "#ffe296";
              ctxA.beginPath();
              ctxA.arc(sx, sy, Math.max(0.8, (1 - p) * 2.1), 0, Math.PI * 2);
              ctxA.fill();
            }
          } else if (it.type === "ripple") {
            ctxA.save();
            if (!clipWater(ctxA, mask, snap.variant === "rain" || snap.atmosphere?.wetness > .35)) {
              ctxA.restore();
              continue;
            }
            const rx = 14 + p * 74;
            const ry = 5 + p * 24;
            ctxA.globalAlpha = fade * 0.34 * power;
            ctxA.strokeStyle = "#e8f4ff";
            ctxA.lineWidth = Math.max(0.7, 1.8 * (1 - p));
            ctxA.beginPath();
            ctxA.ellipse?.(it.x, it.y, rx, ry, 0, 0, Math.PI * 2);
            ctxA.stroke();
            ctxA.restore();
          } else if (it.type === "beacon") {
            const rx = 28 + p * 110;
            ctxA.globalAlpha = fade * 0.36 * power;
            halo(ctxA, it.x, it.y, rx, rx * 0.42, [
              [0, "#fffbe8"],
              [0.45, "#ffd98a66"],
              [1, "#ffd98a00"],
            ]);
          }
        }
        ctxA.restore();
      }
    } else {
      lastActiveActors = 0;
    }
    ctxA.restore();

    // Subtle overhead porch/portico shelter eave vignette when sheltered (also visible in static reduced motion)
    if (iState?.sheltered) {
      ctxA.save();
      ctxA.globalCompositeOperation = "source-over";
      const eave = ctxA.createLinearGradient(0, 0, 0, h * 0.24);
      eave.addColorStop(0, "rgba(18, 14, 12, 0.42)");
      eave.addColorStop(0.55, "rgba(28, 22, 18, 0.16)");
      eave.addColorStop(1, "rgba(28, 22, 18, 0)");
      ctxA.fillStyle = eave;
      ctxA.fillRect(0, 0, w, h * 0.24);
      ctxA.restore();
      container.dataset.sheltered = "true";
    } else {
      delete container.dataset.sheltered;
    }

    // 4. Precipitation layer (GPU-translated seamless double sheet; hushed by 55% when under architectural shelter)
    const precipOn = effects.has("precipitation") && (snap.variant === "rain" || snap.variant === "snow");
    const daylight=profile.fictional&&snap.source==="fictional"&&snap.phase!=="night"&&effects.has("window");
    const showBank=clouds&&mask?.rainColumns?.length&&mask.skyPolygon&&(precipOn||daylight);
    const wind=snap.atmosphere?.windSpeedKph??12;
    const direction=(snap.atmosphere?.windDirectionDeg??250)>180?1:-1;
    const nextBank=showBank?[snap.variant,snap.phase,snap.seedDay,effectiveLimited,motionOn,direction,Math.round(wind)].join("/"):"";
    if(clouds&&nextBank!==cloudKey){
      cloudKey=nextBank;
      clouds.getAnimations?.().forEach(a=>a.cancel());
      const ctx=showBank?clouds.getContext("2d"):null;
      clouds.hidden=!ctx;
      if(ctx){
        paintCloudBank(ctx,{variant:snap.variant,phase:snap.phase,limited:effectiveLimited,
          seed:computeDeterministicSeed(profile.id,snap.seedDay,"aperture")});
        if(motionOn)clouds.animate?.([{transform:"translateX(-50%)"},{transform:"translateX(0)"}],
          {duration:Math.round(225000/(1+Math.min(60,wind)/27)),iterations:Infinity,
           direction:direction>0?"normal":"reverse",easing:"linear"});
      }else clouds.width=clouds.height=1;
    }
    if(showBank)clouds.style.opacity=String(Math.min(.95,power*1.48));
    const precipOpacity = iState?.sheltered ? (snap.intensity || 0) * 0.45 : snap.intensity || 0;
    const precipKey = [cw, ch, snap.variant, precipOn, motionOn, power.toFixed(2), effectiveLimited, gov.densityScale, Boolean(iState?.sheltered)].join("/");
    if (precipKey !== prevPrecipKey && weather) {
      prevPrecipKey = precipKey;
      weather.getAnimations?.().forEach((a) => a.cancel());
      weather.hidden = !precipOn;
      weather.style.opacity = String(+precipOpacity.toFixed(3));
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
          rainColumns: mask?.rainColumns,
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
      const viewInfo = readCurrentView();
      if (!validView(viewInfo)) { hidePresentation(); return; }
      if (canAnimate(snap, viewInfo.reduced)) {
        rafId = requestAnimationFrame(loopTick);
      } else {
        // A coalesced world change may arrive between animation frames.
        renderFrame(nowMs, true);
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
    lostContexts.add(e?.currentTarget || e?.target || layer);
    contextLost = true;
    hidePresentation();
  }

  function onContextRestored(e) {
    lostContexts.delete(e?.currentTarget || e?.target || layer);
    if (lostContexts.size) return;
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
    animations().forEach((a) => a.pause());
  }

  function resume() {
    if (dead || !paused) return;
    paused = false;
    prevStaticKey = "";
    renderFrame(performance.now(), true);
    if (!container.hidden && !offscreen && !contextLost) animations().forEach((a) => a.play());
  }

  function dispose() {
    if (dead) return;
    dead = true;
    stopLoop();
    unsub?.();
    unsub = null;
    unsubInteractions?.();
    unsubInteractions = null;
    io?.disconnect?.();
    io = null;
    resizeObs?.disconnect?.();
    resizeObs = null;
    mediaQuery.removeEventListener?.("change", onMediaChange);
    globalThis.navigator?.connection?.removeEventListener?.("change", onMediaChange);
    layer?.removeEventListener?.("contextlost", onContextLost);
    layer?.removeEventListener?.("contextrestored", onContextRestored);
    weather?.removeEventListener?.("contextlost", onContextLost);
    clouds?.removeEventListener?.("contextlost", onContextLost);
    weather?.removeEventListener?.("contextrestored", onContextRestored);
    clouds?.removeEventListener?.("contextrestored", onContextRestored);
    lostContexts.clear();
    signal?.removeEventListener?.("abort", dispose);
    clearAnimations();
    container.hidden = true;
    if (emissivePlate) {
      emissivePlate.width = emissivePlate.height = 1;
      emissivePlate = null;
    }
    if (layer) layer.width = layer.height = 1;
    if (weather) weather.width = weather.height = 1;
    if (clouds) clouds.width=clouds.height=1;
  }

  if (signal?.aborted) {
    dispose();
  } else {
    signal?.addEventListener?.("abort", dispose, { once: true });
    mediaQuery.addEventListener?.("change", onMediaChange);
    globalThis.navigator?.connection?.addEventListener?.("change", onMediaChange);
    layer?.addEventListener?.("contextlost", onContextLost);
    layer?.addEventListener?.("contextrestored", onContextRestored);
    weather?.addEventListener?.("contextlost", onContextLost);
    clouds?.addEventListener?.("contextlost", onContextLost);
    weather?.addEventListener?.("contextrestored", onContextRestored);
    clouds?.addEventListener?.("contextrestored", onContextRestored);
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver((entries) => {
        const vis = entries.some((e) => e.isIntersecting);
        offscreen = !vis;
        if (offscreen) {
          stopLoop();
          animations().forEach((a) => a.pause());
        } else if (!paused && !dead) {
          prevStaticKey = "";
          renderFrame(performance.now(), true);
          if (!container.hidden && !contextLost) animations().forEach((a) => a.play());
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
    if (interactionEngine && typeof interactionEngine.subscribe === "function") {
      unsubInteractions = interactionEngine.subscribe((st) => {
        if (!dead && (!st || st.sceneId === profile.id)) {
          prevStaticKey = "";
          renderFrame(performance.now(), true);
        }
      });
    }
  }

  /**
   * Non-identifying owner interaction cue in logical scene coordinates (u, v).
   * Strictly decorative local visual reaction (hearth ember swell or water surface ripple);
   * no-op in Work mode, reduced motion, scene-free, or neutral-private-threshold; zero persistence/PII.
   */
  function notifyInteraction({ u, v, kind = "pointer" } = {}) {
    if (dead || paused || offscreen || contextLost || !mask || profile.privacy === "neutral-private-threshold") return false;
    if (interactionEngine && kind === "click" && Number.isFinite(u) && Number.isFinite(v)) {
      const res = interactionEngine.triggerAtPoint(profile, { u, v });
      if (res?.ok) return true;
    }
    const snap = world.snapshot();
    const reduced = Boolean(mediaQuery.matches || globalThis.navigator?.connection?.saveData);
    if (!snap || reduced || !snap.motionAllowed || snap.mode === "work" || snap.mode === "scene-free" || snap.tier === "still") {
      return false;
    }
    if (!Number.isFinite(u) || !Number.isFinite(v)) return false;
    const now = performance.now();
    // Rate-limit gentle reactions so motion never becomes noisy
    if (interactions.some((it) => now - it.atMs < (kind === "click" ? 180 : 420))) return false;

    // 1. Check proximity to verified fireplace/lantern/brazier anchors
    const nearFire = (mask.signsOfLife || []).find((a) => a.kind === "fire-flicker" && Math.hypot(u - a.x, v - a.y) < 185);
    const nearCandle = !nearFire && (mask.candles || []).find(([cx, cy]) => Math.hypot(u - cx, v - cy) < 130);
    if (nearFire || nearCandle) {
      const tx = nearFire ? nearFire.x : nearCandle[0];
      const ty = nearFire ? nearFire.y : nearCandle[1];
      interactions.push({ type: "ember", x: tx, y: ty, atMs: now, durMs: 1750 });
      if (interactions.length > 2) interactions.shift();
      return true;
    }

    // 2. Check proximity to verified permanent water ripples/basins
    const nearWater = (mask.ripples || []).find(([rx, ry, rw, rh]) => Math.abs(u - rx) <= Math.max(95, rw) && Math.abs(v - ry) <= Math.max(70, rh));
    if (nearWater) {
      interactions.push({ type: "ripple", x: u, y: v, atMs: now, durMs: 1550 });
      if (interactions.length > 2) interactions.shift();
      return true;
    }
    return false;
  }

  function setSolarHourOverride(hourOrNull) {
    solarHourOverride = Number.isFinite(hourOrNull) ? ((Number(hourOrNull) % 24) + 24) % 24 : null;
    prevStaticKey = "";
    renderFrame(performance.now(), true);
  }

  return freeze({
    pause,
    resume,
    dispose,
    notifyInteraction,
    setSolarHourOverride,
    project: () => renderFrame(performance.now(), false),
    getMetrics: () => ({
      ...governor.getState(),
      paused,
      offscreen,
      dead,
      contextLost,
      rafActive: rafId !== 0,
      activeActors: lastActiveActors,
      interactionCount: interactions.length,
      solarHourOverride,
      maskType: !mask ? "neutral-private" : mask.derivedBaseline ? "baseline" : "bespoke-pilot",
    }),
    simulateContextLoss: onContextLost,
    simulateContextRestore: onContextRestored,
  });
}
