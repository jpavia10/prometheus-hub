/* Ready pairs for the easel (21 Dec 2026): two versions of one view, from the paintings already in this hub. The city's plates are aligned
   point for point, so a wipe shows only what changed. A pair: its title, the two sides [name, file from the hub's root, treatment?], the
   dab of paint that stands for it on the ledge (easel/dabs.webp, by position), how far along the picture the easel shows, and places worth
   looking at [line, x, y, how much of the width]. Treatments are worked out on the device: value (light and dark only), squint (big
   shapes), mirror, lamps (only what is bright and warm). window.IRIS_PAIRS; require() in Node. */
(function (root, factory) { const a = factory(); if (typeof module === "object" && module.exports) module.exports = a; else root.IRIS_PAIRS = a; })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const T = (n) => "art/realm/plates/" + n + ".webp", R = (n) => "art/realm/" + n + ".webp", W = (n) => "art/worlds/world_" + n + ".webp", P = [2560, 1086], V = [1080, 1935];
  const PAIRS = [
    { id: "leaves", title: "When the leaves turn", a: ["Summer", R("realm_4k")], b: ["Autumn", R("realm_autumn")], size: P, dab: 0, at: 0.44, looks: [["The banks by the bridge: green, then gold.", 0.45, 0.6, 0.28], ["The mountain is the same stone in both. Only what grows has changed.", 0.45, 0.22, 0.34], ["The little island under the spire keeps a season of its own.", 0.5, 0.72, 0.18]] },
    { id: "firstsnow", title: "The night it snowed", a: ["Summer", R("realm_4k")], b: ["Winter", R("realm_winter")], size: P, dab: 1, at: 0.5, looks: [["The river stays open, and turns into the darkest line in the picture.", 0.5, 0.7, 0.36], ["The cabin: the same lamps under a much heavier roof.", 0.813, 0.44, 0.18], ["Bare rock on the right becomes the brightest place there is.", 0.95, 0.25, 0.22]] },
    { id: "noon", title: "Noon and midnight", a: ["Midday", T("midday")], b: ["Night", T("night")], size: P, dab: 2, at: 0.42, looks: [["The same windows are lit in both. Only one picture needs them.", 0.28, 0.52, 0.26], ["At noon the dome is pale against pale. At night it is dark against dark.", 0.395, 0.25, 0.24], ["Two houses on the hill. Try to say what colour the logs are.", 0.86, 0.46, 0.22]] },
    { id: "bookends", title: "Dawn or dusk?", a: ["Dawn", T("dawn")], b: ["Dusk", T("dusk")], size: P, dab: 3, at: 0.44, looks: [["Both have the pink band. Dusk already has its stars.", 0.7, 0.14, 0.26], ["Dawn is almost white where the sun will come. Dusk has let go of it.", 0.236, 0.23, 0.28], ["Look down here and it is hard to tell which is which.", 0.18, 0.76, 0.26]] },
    { id: "fog", title: "The fog comes in", a: ["Clear", T("midday")], b: ["Fog", T("fog-day")], size: P, dab: 4, at: 0.5, looks: [["The cliff is the nearest thing here, and it still goes nearly as pale as the sky.", 0.06, 0.6, 0.18], ["Colour leaves first, then edges. The shapes hold on longest.", 0.45, 0.25, 0.34], ["The round light keeps its place. You could steer by it.", 0.5, 0.45, 0.2]] },
    { id: "wet", title: "Rain or snow", a: ["Rain", T("rain-day")], b: ["Snow", T("snow-day")], size: P, dab: 5, at: 0.46, looks: [["Rain draws lines, snow draws dots. The bridge between them doesn't mind.", 0.47, 0.6, 0.22], ["Under rain the ground is the dark part. Under snow it is the light part.", 0.42, 0.72, 0.3], ["The pines change shape more than anything else.", 0.12, 0.58, 0.16]] },
    { id: "storm", title: "The calm and the storm", a: ["Golden hour", T("golden")], b: ["Storm", T("storm-night")], size: P, dab: 6, at: 0.36, looks: [["The brightest place is the same gap in the hills, for two very different reasons.", 0.27, 0.2, 0.3], ["Warm light shows you everything. Lightning shows you one edge.", 0.45, 0.25, 0.3], ["The boats and the far bank are simply gone.", 0.83, 0.82, 0.26]] },
    { id: "turn", title: "Autumn into winter", a: ["Autumn", R("realm_autumn")], b: ["Winter", R("realm_winter")], size: P, dab: 7, at: 0.56, looks: [["All that orange, and then none of it. The lamps have to do the work alone.", 0.68, 0.62, 0.3], ["The round trees become dark pines, bent under white.", 0.2, 0.55, 0.22], ["The rotunda: leaves on the steps, then nothing on the steps.", 0.586, 0.88, 0.18]] },
    { id: "snownight", title: "Snow by day, snow by night", a: ["Day", T("snow-day")], b: ["Night", T("snow-night")], size: P, at: 0.5, looks: [["The same snow, first the lightest thing in the picture, then nearly the darkest blue.", 0.45, 0.75, 0.34], ["Lamplight on snow is the only colour that gets warmer at night.", 0.19, 0.78, 0.24]] },
    { id: "rainnight", title: "The rain goes on after dark", a: ["Day", T("rain-day")], b: ["Night", T("rain-night")], size: P, at: 0.3, looks: [["Without sun, rain is only something that crosses the windows.", 0.27, 0.52, 0.24], ["The cliff goes from wet stone to nothing at all.", 0.06, 0.55, 0.18]] },
    { id: "fognight", title: "Fog, with and without the day", a: ["Day", T("fog-day")], b: ["Night", T("fog-night")], size: P, at: 0.5, looks: [["By day the fog is bright and you lose the far things. By night it is dark and you lose the near ones.", 0.5, 0.4, 0.5], ["A lamp in fog is a lamp with a circle round it.", 0.5, 0.45, 0.18]] },
    { id: "values", title: "Take away the colour", note: "Is it still a good picture in black and white?", a: ["As painted", W("artemis")], b: ["Only light and dark", W("artemis"), "value"], size: V, looks: [["The dog's white chest is the lightest thing near the middle. That is why you find it first.", 0.46, 0.62, 0.45], ["Leaf and wall are different colours and the same grey.", 0.65, 0.42, 0.6]] },
    { id: "squint", title: "Half close your eyes", note: "Painters do this to find the big shapes", a: ["As painted", W("icarus")], b: ["Squinting", W("icarus"), "squint"], size: V, looks: [["Two dark wings, one bright sun. Everything else can blur and the picture still works.", 0.55, 0.36, 0.9], ["The clouds were never many things. They are one dark floor.", 0.5, 0.7, 1]] },
    { id: "mirror", title: "Look at it in a mirror", note: "Turned round, you see it as if for the first time", a: ["As painted", W("daedalus")], b: ["In the mirror", W("daedalus"), "mirror"], size: V, looks: [["The bird now faces the door instead of the mist. Is it leaving or coming home?", 0.5, 0.52, 0.9]] },
    { id: "lamps", title: "Leave only the lamps on", note: "Every light the painter lit, and nothing else", a: ["As painted", W("hearth")], b: ["Only what glows", W("hearth"), "lamps"], size: V, looks: [["You could draw the whole house from its windows.", 0.5, 0.4, 0.8], ["Look for the one light that isn't a window.", 0.78, 0.29, 0.4]] },
  ];
  const ROWS = [
    { id: "season", title: "Same place, another season", items: ["leaves", "firstsnow", "turn"] },
    { id: "hour", title: "Same place, another hour", items: ["bookends", "noon", "snownight", "rainnight"] },
    { id: "weather", title: "Same place, other weather", items: ["fog", "wet", "storm", "fognight"] },
    { id: "eye", title: "How a painter checks a picture", shape: "book", items: ["values", "squint", "mirror", "lamps"] },
  ];
  /* colours to paint with, ten in the spirit of each painting */
  const COLOURS = [
    { id: "studio", title: "The studio's own paints", from: null, c: ["#f7f3e8", "#f3dfae", "#e9ab2e", "#dd6a28", "#c3302a", "#7d1f35", "#3b2450", "#1f3f94", "#4f97d6", "#2d6a4c"] },
    { id: "harbour", title: "The harbour", from: "harbour", c: ["#f6e7cb", "#e7c391", "#c98a4f", "#8c5a3a", "#8fb6de", "#4a7fc0", "#25508e", "#152f57", "#5d6b3a", "#2c3a26"] },
    { id: "wings", title: "Wings at the edge", from: "icarus", c: ["#fff1cf", "#ffc37a", "#ff7a5c", "#e8506a", "#9b3f63", "#7fd0d8", "#7a86c9", "#4a4a8c", "#2a2c58", "#15162b"] },
    { id: "herbs", title: "The herb bed", from: "demeter", c: ["#f1ead8", "#cfe0ee", "#9fbcd8", "#a07fd0", "#6b4aa0", "#c9d36a", "#7fa04a", "#3f6a35", "#8a5a38", "#b5532f"] },
    { id: "snowhouse", title: "The house in the snow", from: "hearth", c: ["#fff3d6", "#ffcf7a", "#f79a3c", "#d9582a", "#8a3526", "#c4d3e6", "#8aa2c4", "#4d6286", "#2b3a58", "#1a1a22"] },
    { id: "lemons", title: "Lemons by the water", from: "elysium", c: ["#fbf4e6", "#f8d84a", "#e5ac25", "#8fb04c", "#476b33", "#e2b8a0", "#c07a58", "#7fb3b4", "#3d7c86", "#7b5a44"] },
  ];
  const DABS = ["leaves", "firstsnow", "noon", "bookends", "fog", "wet", "storm", "turn"], by = new Map(PAIRS.map((p) => [p.id, p]));
  return Object.freeze({ PAIRS, ROWS, COLOURS, DABS, pair: (id) => by.get(id) || null });
});
