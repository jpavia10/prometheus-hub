/* Hephaestus Hearth: the 3D dollhouse on the House tab (Claude, 2 Dec 2026).
   The model is Gemini's modular viewer in js/ (Drive drop hearth-pillar-upgrade-v16, 1 Dec: config, materials,
   geometry-exterior, geometry-interior, overlays, camera, viewer3d) built from data/house-config.json. It is one
   part of the page, not the page: this file only mounts it into #h-3d-host and ties it to the rest of Hearth.
   A room picked in 3D opens below (HEARTH.inspectRoom); the room cards and the Focus 3D / Walk 3D buttons move
   the camera (HEARTH.focusRoom3D). Three.js is the hub's own copy, set by js/three-global.js (works offline). */
(function () {
  "use strict";
  const host = document.getElementById("h-3d-host");
  if (!host) return;
  const say = (msg) => { host.innerHTML = '<p class="kicker">3D house</p><p class="sub"></p>'; host.querySelector(".sub").textContent = msg; };
  if (!window.HearthViewer3D || !window.HearthConfig) { say("The 3D house did not load. The rooms below still work."); return; }

  const MODE = { walkthrough: "walk", walk: "walk", dollhouse: "dollhouse", plan: "plan", exterior: "exterior" };
  let api = null, rooms = [], baseCfg = null, sig = "";
  /* One room list (HEARTH_PLAN step 1, 4 Dec 2026): data/house-config.json is the house; a size measured in Hearth overrides
     that room's size, and a room added in Hearth joins the model (placed beside the house until it has a position, which
     config.js does). The model rebuilds whenever those change (rebuild(), Gemini HEA-GEM-37). */
  const hearthRooms = () => { const H = window.HEARTH; try { return (H && H.data && H.data().rooms) || []; } catch (_) { return []; } };
  const roomsSig = () => JSON.stringify(hearthRooms().map((r) => [r.id, +r.w || 0, +r.l || 0, +r.floor || 0]));
  function merged() {
    const cfg = JSON.parse(JSON.stringify(baseCfg));
    for (const r of hearthRooms()) {
      const w = +r.w > 0 ? +r.w : null, l = +r.l > 0 ? +r.l : null, c = cfg.rooms.find((x) => x.id === r.id);
      if (c) { if (w && l && (w !== +c.w || l !== +c.l)) Object.assign(c, { w, l, provenance: "measured in Hearth" }); }
      else cfg.rooms.push({ id: r.id, name: r.name || r.id, floor: Number.isFinite(+r.floor) ? +r.floor : 1, w: w || 10, l: l || 10,
        type: r.type === "outdoor" ? "outdoor" : "room", provenance: w && l ? "measured in Hearth" : "added in Hearth, not measured" });
    }
    return cfg;
  }

  // One promise serves scroll, keyboard activation and explicit room focus.
  let observer, ready = null, focused = 0;
  function ensureHouse() {
    if (ready) return ready;
    observer?.disconnect();
    say("Opening the house…");
    const three = new Promise((done) => {
      if (window.THREE) return done();
      addEventListener("hearth:three", () => done(), { once: true });
      import("./js/three-global.js").catch(() => done());   // fetched only when the house is about to show (22 Dec 2026: 690 KB that every visit loaded up front)
      setTimeout(done, 8000);   // no Three.js after 8 s: the viewer draws its 2D plan instead
    });
    const config = fetch("./data/house-config.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);

    ready = Promise.all([three, config]).then(([, cfg]) => {
      if (!cfg || !Array.isArray(cfg.rooms)) { say("The house plan (data/house-config.json) did not load. The rooms below still work."); return; }
      try {
        baseCfg = cfg; sig = roomsSig();
        const start = merged();
        api = window.HearthViewer3D.mount(host, start, {
          onSelectRoom: (id) => { if (window.HEARTH && HEARTH.inspectRoom) HEARTH.inspectRoom(id, { from3D: true }); },
        });
        rooms = window.HearthConfig.validateConfig(start).rooms;
      } catch (e) {
        say("The 3D house hit an error (" + (e && e.message ? e.message : e) + "). The rooms below still work.");
        api = null;
      }
    });

    return ready;
  }
  const load = document.createElement("button");
  load.type = "button";
  load.className = "btn quiet";
  load.textContent = "Open 3D house";
  load.addEventListener("click", ensureHouse, { once: true });
  host.replaceChildren(load);
  // A still or metered visit should never start the model on scroll.
  const manual = matchMedia("(prefers-reduced-motion: reduce)").matches ||
    navigator.connection?.saveData || navigator.connection?.metered;
  if (!manual && "IntersectionObserver" in window) {
    observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting) && !host.closest("[hidden]")) ensureHouse();
    }, { rootMargin: "96px 0px" });
    observer.observe(host);
  } else if (!manual) ensureHouse();

  let pending = 0;
  addEventListener("pk:store", () => {   // a room measured or added in Hearth: rebuild once things settle
    if (!api || !api.rebuild || !baseCfg) return;
    clearTimeout(pending);
    pending = setTimeout(() => {
      const now = roomsSig(); if (now === sig) return;
      sig = now; const next = merged();
      try { api.rebuild(next); rooms = window.HearthConfig.validateConfig(next).rooms; } catch (_) { /* the model stays as it was */ }
    }, 250);
  });
  const focus = async (id, mode) => {
    const request = ++focused;
    if (!api) await ensureHouse();
    if (!api || request !== focused) return;
    const r = rooms.find((x) => x.id === id);
    if (!r) return;
    const m = MODE[mode];
    if (m) {
      api.setMode(m);
      if ((m === "dollhouse" || m === "plan") && r.floor < 3) api.setFloor(r.floor);
      host.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    }
    api.selectRoom(id, false);
  };
  const H = (window.HEARTH = window.HEARTH || {});
  H.focusRoom3D = focus;
})();
