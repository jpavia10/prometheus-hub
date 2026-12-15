/* Prometheus Renaissance V4.1 — Production City Shell Living World Bootstrapper
 * Standalone integration entry point ready for one-line default-on adoption by city-atlas/viewer.js
 * once ChatGPT coordinates PR #53 merge. Zero edits to index.html or viewer.js required on this branch.
 *
 * Usage from city-atlas/viewer.js (replaces `?hearth-light=` opt-in gate when ChatGPT enables default-on):
 *   import { bootCityShellLivingWorld } from "./atmosphere/shell-boot.mjs";
 *   const living = bootCityShellLivingWorld({ root, readView, home, openApp, emblem, params });
 */

import { preview } from "../lantern/preview.mjs";
import { readJourneyContinuity } from "./continuity.mjs";
import { WORLD_VARIANTS } from "../../kit/world-director.mjs";

const freeze = Object.freeze;

/**
 * Resolve the initial city atmosphere mode from URL search params and recent session journey continuity:
 *   - `?hearth-light=dawn|day|dusk|night|rain|snow` -> explicit artistic preview
 *   - `?hearth-light=live` or default -> canonical Aether weather if present, else explicit artistic fallback
 *   - Returning from a pillar via `recordJourneyHop` restores continuous visual mood seamlessly
 */
export function resolveShellInitialMode(search = "", sessionStore = undefined) {
  const params = new URLSearchParams(search || "");
  const explicit = params.get("hearth-light");
  if (explicit === "off") return { enabled: false, initial: null };
  if (explicit && (explicit === "live" || WORLD_VARIANTS.includes(explicit))) {
    return { enabled: true, initial: explicit };
  }
  const cont = readJourneyContinuity(sessionStore);
  if (cont && WORLD_VARIANTS.includes(cont.variant)) {
    return { enabled: true, initial: cont.variant };
  }
  return { enabled: true, initial: "live" };
}

/**
 * Boot the authoritative Living World shell atmosphere layer inside city-atlas/viewer.js.
 */
export function bootCityShellLivingWorld({
  root,
  readView,
  home,
  openApp,
  emblem = "",
  reader = null,
  search = typeof location !== "undefined" ? location.search : "",
  sessionStore = undefined,
} = {}) {
  const cfg = resolveShellInitialMode(search, sessionStore);
  if (!cfg.enabled) {
    return freeze({
      enabled: false,
      project() {},
      dispose() {},
      getMetrics: () => null,
    });
  }
  const handle = preview({
    root,
    readView,
    home,
    openApp,
    initial: cfg.initial,
    emblem,
    reader,
  });
  return freeze({
    enabled: true,
    initial: cfg.initial,
    project: handle.project,
    dispose: handle.dispose,
    getMetrics: handle.getMetrics,
  });
}
