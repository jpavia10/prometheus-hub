/* Elysium · the retreat's settings (V4.2). Pure: no DOM, no storage. window.ELYSIUM_RETREAT in the page; require() in Node.
   A quiet view is one of the painted worlds (art/worlds/world_<id>.webp with its depth and lights maps), a motion setting and a
   mix of recorded sounds (audio/town, field recordings, CC0 / Pixabay licence, see its CREDITS.md). Nothing here is measured, timed
   or counted: no score, no streak, no session length. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ELYSIUM_RETREAT = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const VIEWS = [
    { id: "elysium", name: "The still garden", note: "Lemon trees, the daybed and the lamp by the reflecting basin" },
    { id: "aether", name: "Dawn over the valley", note: "First light on the hills, a weathervane against the sky" },
    { id: "calliope", name: "The poet's loggia", note: "An open book above the sea and the hill town" },
    { id: "iris", name: "The painter's loft", note: "A canvas by the window over the harbour" },
    { id: "archimedes", name: "The lifting mill", note: "Water climbing the screw, the acropolis beyond" },
    { id: "odyssey", name: "The lagoon", note: "Green water and limestone through a cabin window" },
    { id: "hearth", name: "The lodge in the snow", note: "Warm windows among the pines" },
    { id: "atlas", name: "The mill by the falls", note: "A wheel, a waterfall and lamps on the water" },
    { id: "aegis", name: "The bridge in the mist", note: "Stone arches over still water" },
    { id: "icarus", name: "Above the clouds", note: "Wings at sunset over a sea of cloud" },
    { id: "observatory", name: "The dome on the cliff", note: "A telescope under the stars" },
    { id: "piano", name: "The music room", note: "A piano by the window, the shore outside" },
  ];
  /* loops only; group order is the order shown */
  const SOUNDS = [
    { id: "fountain", name: "Fountain", group: "Water" },
    { id: "river", name: "River", group: "Water" },
    { id: "lapping", name: "Water at the edge", group: "Water" },
    { id: "waterfall", name: "Falls", group: "Water" },
    { id: "birds", name: "Birds", group: "Garden" },
    { id: "windTrees", name: "Breeze in the trees", group: "Garden" },
    { id: "leaves", name: "Leaves", group: "Garden" },
    { id: "chimes", name: "Wind chimes", group: "Garden" },
    { id: "crickets", name: "Crickets", group: "Night" },
    { id: "frogs", name: "Frogs", group: "Night" },
    { id: "rainLight", name: "Light rain", group: "Weather" },
    { id: "wind", name: "Wind", group: "Weather" },
    { id: "rainHeavy", name: "Hard rain", group: "Weather" },
    { id: "windHowl", name: "Wind round the house", group: "Weather" },
  ];
  const MIXES = [
    { id: "garden", name: "The garden at noon", layers: { fountain: 0.55, birds: 0.35, windTrees: 0.25 } },
    { id: "water", name: "By the water", layers: { river: 0.5, lapping: 0.45, birds: 0.15 } },
    { id: "evening", name: "A warm evening", layers: { crickets: 0.4, frogs: 0.2, fountain: 0.3 } },
    { id: "rain", name: "Rain on the leaves", layers: { rainLight: 0.55, leaves: 0.2, wind: 0.15 } },
    { id: "falls", name: "Under the falls", layers: { waterfall: 0.55, birds: 0.12 } },
    { id: "storm", name: "Storm outside, dry inside", layers: { rainHeavy: 0.5, windHowl: 0.25 } },
    { id: "snow", name: "Snow against the window", layers: { windHowl: 0.3, wind: 0.2 } },
    { id: "pond", name: "The pond at midnight", layers: { frogs: 0.35, crickets: 0.3, lapping: 0.4 } },
  ];
  const MOTIONS = [
    { id: "still", name: "Still", speed: 0 },
    { id: "gentle", name: "Gentle", speed: 0.5 },
    { id: "drift", name: "Drifting", speed: 1 },
  ];
  const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(1, Math.max(0, Math.round(n * 100) / 100)) : d; };
  function defaults(reduced) {
    return { view: "elysium", motion: reduced ? "still" : "gentle", parallax: !reduced, light: true, mist: true, master: 0.7, layers: { ...MIXES[0].layers }, mix: "garden", sound: false };
  }
  /* clamp(prefs, reduced) -> a complete, valid prefs object; unknown views, sounds and motions fall back, unknown fields are dropped */
  function clamp(p, reduced) {
    const d = defaults(reduced), o = p && typeof p === "object" ? p : {};
    const layers = {};
    for (const s of SOUNDS) { const v = o.layers && o.layers[s.id] != null ? num(o.layers[s.id], 0) : o.layers ? 0 : d.layers[s.id] || 0; if (v > 0) layers[s.id] = v; }
    return {
      view: VIEWS.some((v) => v.id === o.view) ? o.view : d.view,
      motion: MOTIONS.some((m) => m.id === o.motion) ? o.motion : d.motion,
      parallax: typeof o.parallax === "boolean" ? o.parallax : d.parallax,
      light: typeof o.light === "boolean" ? o.light : d.light,
      mist: typeof o.mist === "boolean" ? o.mist : d.mist,
      master: o.master != null ? num(o.master, d.master) : d.master,
      layers,
      mix: MIXES.some((m) => m.id === o.mix) ? o.mix : o.mix === "own" ? "own" : d.mix,
      sound: o.sound === true,
    };
  }
  /* mixOf(layers) -> the named mix these layers are, or "own" */
  function mixOf(layers) {
    const keys = Object.keys(layers).filter((k) => layers[k] > 0).sort();
    const m = MIXES.find((x) => { const k = Object.keys(x.layers).sort(); return k.length === keys.length && k.every((id, i) => id === keys[i] && Math.abs(x.layers[id] - layers[id]) < 0.005); });
    return m ? m.id : "own";
  }
  /* describe(prefs) -> words for what is chosen, never a number of minutes or a count */
  function describe(p) {
    const v = VIEWS.find((x) => x.id === p.view), m = MOTIONS.find((x) => x.id === p.motion);
    const on = SOUNDS.filter((s) => (p.layers[s.id] || 0) > 0).map((s) => s.name.toLowerCase());
    const sound = !p.sound || !on.length ? "silence" : on.length === 1 ? on[0] : on.slice(0, -1).join(", ") + " and " + on[on.length - 1];
    return { view: v.name, motion: m.name, sound };
  }
  const motionSpeed = (id) => (MOTIONS.find((m) => m.id === id) || MOTIONS[0]).speed;
  return Object.freeze({ VIEWS, SOUNDS, MIXES, MOTIONS, defaults, clamp, mixOf, describe, motionSpeed });
});
