/* Archimedes's shelves (21 Dec 2026): twelve working models, each opened full screen in one tap (play.js, loaded the first time), what
   the painted screw has lifted since you arrived, and the one thing to do next. The pictures on the shelves (thumbs/) are the models
   themselves, drawn by play.js and saved by tools/review/archimedes_journey.mjs's sister step (see README). */
(function () {
  "use strict";
  const A = window.ARCHIMEDES; if (!A || !PK.place) return; const S = PK.store("archimedes"), M = A.models;
  const ITEMS = {
    tackle: ["Ropes and pulleys", "Can you lift 100 kg with one hand?"], balance: ["The balance", "Can 2 kg hold up 6 kg?"], gears: ["Bronze gears", "How far does the big wheel go?"], screw: ["The water screw", "How steep before it stops lifting?"],
    row: ["Fifteen pendulums", "When do they all line up again?"], throw: ["The catapult", "Which angle throws furthest?"], pendulum: ["The pendulum", "How long to tick once a second?"],
    waves: ["Waves in a tank", "Where do two waves cancel out?"], float: ["What floats?", "How much of an iceberg is hidden?"], crown: ["The king's crown", "Is there silver hidden in it?"], waterclock: ["The water clock", "Why aren't the marks even?"],
    moon: ["The moon tonight", "Why does it change shape?"] };
  const play = () => { const p = S.get("play", null); return p && typeof p === "object" ? p : {}; };
  A.kept = (id) => (play().set || {})[id] || {};
  A.keep = (id, v) => { const p = play(); S.set("play", { last: id, at: new Date().toISOString(), set: { ...(p.set || {}), [id]: v } }); };
  let loading = null, PL = null, lifted = 0, told = 0;
  function load() { return loading || (loading = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "play.js"; s.onload = () => ok(window.ARCHIMEDES_PLAY); s.onerror = () => { loading = null; no(); }; document.head.append(s); })); }
  A.openPlay = (id, from) => { if (!ITEMS[id]) return; return load().then((p) => p.open(id, from)).catch((e) => { console.error(e); PK.toast("That model didn't load. Check the connection and try again."); }); };
  A.refresh = () => PL && PL.refresh();
  /* one blade's step in the painting lifts one bucket of the screw as it stands on the bench */
  let bucket = null, sig = ""; A.lift = (d) => { const b = A.bench().screw, k = JSON.stringify(b); if (k !== sig) { sig = k; bucket = M.bucket(b).v * 1000; } lifted += d * bucket; if (performance.now() - told > 250) { told = performance.now(); if (PL && lifted > 1) PL.refresh(); } };
  const L = (n) => (n < 10 ? n.toFixed(1) : Math.round(n).toLocaleString());
  const GAL = 3.785412;                                       // liters in a US gallon
  const against = (g) => (g < 4.5 ? "A big bucket holds five." : g < 38 ? "A bathtub takes about 40." : g < 300 ? `That is about ${g < 60 ? "a bathtub" : Math.round(g / 40) + " bathtubs"}.` : `That weighs about ${(g * GAL / 907.185).toFixed(1)} tons.`);
  const item = (id) => ({ id, title: ITEMS[id][0], sub: ITEMS[id][1], art: { src: `thumbs/${id}.webp` }, open: (b) => A.openPlay(id, b) });
  A.place = (scene) => (PL = PK.place({
    scene,
    now() {
      const p = play(), last = p.last && ITEMS[p.last] ? p.last : null;
      if (lifted > 1) return { kicker: "You've just lifted", title: `${L(lifted / GAL)} gallons of water`, sub: `${against(lifted / GAL)} Keep turning, or see how a screw does it.`, action: "See inside the screw", go: () => A.openPlay("screw"), ...(last && last !== "screw" ? { also: { label: ITEMS[last][0].replace(/^The /, "").replace(/^./, (c) => c.toUpperCase()), go: () => A.openPlay(last) } } : {}) };
      if (last) return { kicker: "Where you left off", title: ITEMS[last][0], sub: ITEMS[last][1], action: "Pick it up again", go: () => A.openPlay(last) };
      return { kicker: "Turn the screw with your finger", title: "Lift some water", sub: "Then see how it works, and make it steeper until it fails.", action: "See inside the screw", go: () => A.openPlay("screw") };
    },
    shelves() {
      const t = A.trials().slice(-6).reverse();
      return [
        { id: "strong", title: "Lift more than you can", note: "With rope, wood and bronze", shape: "wide", items: ["tackle", "balance", "gears", "screw"].map(item) },
        { id: "swing", title: "Swing, throw, look up", shape: "wide", items: ["row", "throw", "pendulum", "moon"].map(item) },
        { id: "water", title: "Water is stranger than it looks", shape: "wide", items: ["waves", "crown", "float", "waterclock"].map(item) },
        t.length ? { id: "trials", title: "Trials you recorded", shape: "wide", items: t.map((x) => ({ id: x.id, title: x.label || (x.model === "lever" ? "The balance" : "The screw"), sub: x.model === "lever" ? (x.measures.tips === "balanced" ? "It balances" : `${x.measures.tips === "left" ? "Left" : "Right"} side goes down`) : x.measures.steep ? "Too steep to lift" : `${L(x.measures.flowLmin)} liters a minute`, art: { src: `thumbs/${x.model === "lever" ? "balance" : "screw"}.webp` }, open: () => { location.hash = "#trials"; } })) } : null
      ];
    },
    desk: { title: "The bench", note: "Measure the screw and the balance closely, and compare trials" }
  }));
  if (/^#play=/.test(location.hash)) addEventListener("load", () => A.openPlay(location.hash.slice(6)), { once: true });
})();
