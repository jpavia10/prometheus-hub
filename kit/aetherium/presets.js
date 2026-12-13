/* Aetherium presets and the maximal choreography (Claude, 12 Dec 2026). Pure data and functions, no DOM.
   A composition is { preset, layers, fx, palette, sun, motion, sound }; every value is a number in a known range or a
   colour, so a saved composition can be checked before it is used (compositions.js). */

export const LAYERS = Object.freeze(["sky", "stars", "nebula", "aurora", "clouds", "rain", "snow", "fog", "godrays", "fractal",
  "portal", "meteors", "energy", "lightning", "explosion", "land", "fireworks", "embers"]);
export const LAYER_LABELS = Object.freeze({ sky: "Sky light", stars: "Stars", nebula: "Nebula", aurora: "Aurora", clouds: "Volumetric clouds",
  rain: "Rain and drops", snow: "Snow", fog: "Fog", godrays: "Light shafts", fractal: "Fractal dream", portal: "Portal", meteors: "Meteors",
  energy: "Energy field (follows your finger)", lightning: "Lightning", explosion: "Explosions", land: "Mountains", fireworks: "Fireworks", embers: "Embers" });

const L = (o) => Object.fromEntries(LAYERS.map((k) => [k, o[k] || 0]));
const base = { exposure: 1, bloom: .8, aberration: .4, grain: .035, vignette: .55 };

export const PRESETS = Object.freeze({
  agora: { name: "Agora night", for: "hub", palette: ["#0b1430", "#3a4a78", "#5fd4ff", "#c77dff", "#ffd8a8"], sun: [-8, 200],
    layers: L({ sky: 1, stars: 1, nebula: .35, aurora: .35, clouds: .35, meteors: .5, land: 1, fireworks: .15, godrays: 0 }), fx: { ...base }, motion: { speed: 1, wind: .3 }, sound: "night" },
  hearth: { name: "Snow by the fire", for: "hearth", palette: ["#1a1420", "#5a3a3a", "#ff9a3c", "#ffd27a", "#ffb070"], sun: [-4, 120],
    layers: L({ sky: 1, stars: .5, clouds: .45, snow: 1, fog: .35, land: 1, embers: 1 }), fx: { ...base, exposure: 1.1, bloom: 1 }, motion: { speed: .8, wind: .2 }, sound: "hearth" },
  kin: { name: "Lanterns for the family", for: "kin", palette: ["#160f24", "#4d2f4a", "#ffb347", "#ff6f91", "#ffe0b0"], sun: [-6, 250],
    layers: L({ sky: 1, stars: .9, nebula: .2, aurora: .15, land: 1, embers: .8, fireworks: .1, fog: .2 }), fx: { ...base, bloom: 1.1 }, motion: { speed: .6, wind: .15 }, sound: "warm" },
  athenaeum: { name: "Library starfall", for: "athenaeum", palette: ["#070b1c", "#21305a", "#8fb8ff", "#f6c177", "#fff0c8"], sun: [-12, 180],
    layers: L({ sky: 1, stars: 1, nebula: .8, meteors: 1, aurora: .2, land: .8 }), fx: { ...base, bloom: 1 }, motion: { speed: .7, wind: 0 }, sound: "cosmic" },
  odyssey: { name: "Sea storm at dusk", for: "odyssey", palette: ["#1b2333", "#c46a4a", "#7ab8ff", "#ffcf8a", "#ffb27a"], sun: [3, 250],
    layers: L({ sky: 1, clouds: .95, rain: .8, lightning: 1, fog: .45, godrays: .6, land: .7 }), fx: { ...base, exposure: 1.05 }, motion: { speed: 1.2, wind: .9 }, sound: "storm" },
  observatory: { name: "Aurora and meteors", for: "observatory", palette: ["#020816", "#0f2a3a", "#3dffb0", "#b06cff", "#d8f3ff"], sun: [-14, 180],
    layers: L({ sky: 1, stars: 1, aurora: 1, meteors: .8, nebula: .25, land: 1, snow: .15 }), fx: { ...base, bloom: 1.1 }, motion: { speed: .9, wind: .1 }, sound: "aurora" },
  mythos: { name: "The dungeon portal", for: "mythos", palette: ["#0c0614", "#2b1030", "#9d4dff", "#ff4d8d", "#ffcf9e"], sun: [-10, 180],
    layers: L({ sky: .7, stars: .4, portal: 1, fog: .5, embers: .7, energy: .25, land: .8 }), fx: { ...base, bloom: 1.2, aberration: .8 }, motion: { speed: 1, wind: .2 }, sound: "portal" },
  garage: { name: "Neon rain", for: "garage", palette: ["#0a0d18", "#1e2440", "#00e5ff", "#ff2bd6", "#ffe8a0"], sun: [-8, 180],
    layers: L({ sky: 1, clouds: .5, rain: 1, fog: .4, energy: .2, land: .9, lightning: .3 }), fx: { ...base, bloom: 1.2, aberration: .7 }, motion: { speed: 1.1, wind: .6 }, sound: "rain" },
  elysium: { name: "Cosmic garden", for: "elysium", palette: ["#0a0420", "#2a1650", "#ff7ad9", "#5ef2ff", "#fff1c1"], sun: [-6, 160],
    layers: L({ sky: 1, stars: 1, nebula: 1, aurora: .5, fractal: .25, meteors: .4, godrays: .2 }), fx: { ...base, bloom: 1.3 }, motion: { speed: .6, wind: .1 }, sound: "cosmic" },
  dream: { name: "Psychedelic dream", for: "elysium", alt: true, palette: ["#14001f", "#3c0d5a", "#ff6b00", "#00f5d4", "#fef9ef"], sun: [-5, 180],
    layers: L({ sky: .6, fractal: 1, nebula: .5, energy: .4, portal: .25 }), fx: { ...base, bloom: 1.3, aberration: 1.2, grain: .05 }, motion: { speed: .9, wind: .3 }, sound: "dream" },
  dawn: { name: "Clear dawn over the hills", for: "demeter", palette: ["#2e5a9a", "#f3a37a", "#ffd59e", "#ff9ab0", "#ffe7c2"], sun: [4, 100],
    layers: L({ sky: 1, clouds: .5, fog: .4, godrays: 1, land: 1 }), fx: { ...base, exposure: .95, bloom: .9 }, motion: { speed: .7, wind: .3 }, sound: "dawn" },
  festival: { name: "Festival fireworks", for: "dionysia", palette: ["#05060f", "#1b1f3b", "#ffd166", "#ef476f", "#ffffff"], sun: [-10, 180],
    layers: L({ sky: 1, stars: .6, fireworks: 1, land: 1, fog: .2, clouds: .2 }), fx: { ...base, bloom: 1.25 }, motion: { speed: 1, wind: .2 }, sound: "festival" },
});

// One explicit default per pillar; presets marked alt (e.g. dream for Elysium) are opt-in alternates, never the silent default.
export const PRESET_FOR_PILLAR = Object.freeze(Object.fromEntries(Object.entries(PRESETS).filter(([, p]) => !p.alt).map(([id, p]) => [p.for, id])));

/** Maximal mode, "throw everything": six acts that build to a crescendo and loop. Art direction, not just more layers:
    each act leads with one idea, the others support it, and exposure comes down as layers pile up so nothing turns white. */
export const ACTS = Object.freeze([
  { name: "The storm", secs: 16, palette: ["#10172a", "#4a4560", "#8ab4ff", "#ffcf8a", "#ffd6a0"], sun: [2, 240],
    layers: L({ sky: 1, clouds: 1, rain: 1, lightning: 1, fog: .5, godrays: .4, land: 1 }), sound: "storm" },
  { name: "The sky clears", secs: 16, palette: ["#020816", "#0f2a3a", "#3dffb0", "#b06cff", "#d8f3ff"], sun: [-14, 180],
    layers: L({ sky: 1, stars: 1, aurora: 1, meteors: 1, nebula: .4, land: 1, clouds: .15 }), sound: "aurora" },
  { name: "Fireworks over the aurora", secs: 18, palette: ["#05060f", "#1b1f3b", "#5dffc0", "#ff4d8d", "#ffffff"], sun: [-12, 180],
    layers: L({ sky: 1, stars: .7, aurora: .7, fireworks: 1, land: 1, meteors: .4 }), sound: "festival" },
  { name: "The sky breaks open", secs: 14, palette: ["#0c0614", "#2b1030", "#9d4dff", "#ff6a3d", "#ffe0b0"], sun: [-10, 180],
    layers: L({ sky: .8, explosion: 1, portal: 1, energy: .5, embers: 1, fog: .3, land: .8 }), sound: "portal" },
  { name: "Through the portal", secs: 18, palette: ["#14001f", "#3c0d5a", "#ff6b00", "#00f5d4", "#fef9ef"], sun: [-5, 180],
    layers: L({ sky: .5, fractal: 1, energy: .7, nebula: .6, portal: .3 }), sound: "dream" },
  { name: "Everything at once", secs: 22, palette: ["#0a0420", "#2a1650", "#ff7ad9", "#5ef2ff", "#fff1c1"], sun: [-6, 160],
    layers: L({ sky: 1, stars: 1, nebula: 1, aurora: .9, meteors: 1, fractal: .35, fireworks: 1, energy: .4, godrays: .3, lightning: .4, clouds: .3, snow: .3, embers: .6, land: .9, portal: .2 }), sound: "cosmic" },
]);
export const MAXIMAL_LENGTH = ACTS.reduce((s, a) => s + a.secs, 0);

const smooth = (x) => x * x * (3 - 2 * x);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const toHex = (c) => "#" + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
export const mixHex = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));

/** The state of maximal mode t seconds in: the current act cross-fading into the next over its last four seconds. */
export function maximalAt(t, fade = 4) {
  let s = ((t % MAXIMAL_LENGTH) + MAXIMAL_LENGTH) % MAXIMAL_LENGTH, i = 0;
  while (s >= ACTS[i].secs) { s -= ACTS[i].secs; i++; }
  const a = ACTS[i], b = ACTS[(i + 1) % ACTS.length];
  const k = smooth(Math.max(0, (s - (a.secs - fade)) / fade));
  const layers = Object.fromEntries(LAYERS.map((n) => [n, a.layers[n] + (b.layers[n] - a.layers[n]) * k]));
  const load = LAYERS.reduce((sum, n) => sum + layers[n], 0);
  return {
    act: i, name: k > .5 ? b.name : a.name, layers,
    palette: a.palette.map((c, j) => mixHex(c, b.palette[j], k)),
    sun: [a.sun[0] + (b.sun[0] - a.sun[0]) * k, a.sun[1] + (b.sun[1] - a.sun[1]) * k],
    fx: { ...base, exposure: Math.max(.62, 1.08 - Math.max(0, load - 5) * .05), bloom: 1.15, aberration: .6 },
    motion: { speed: 1, wind: .5 }, sound: k > .5 ? b.sound : a.sound,
  };
}
