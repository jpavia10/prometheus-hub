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
  let api = null, rooms = [];

  const three = new Promise((done) => {
    if (window.THREE) return done();
    addEventListener("hearth:three", () => done(), { once: true });
    setTimeout(done, 8000);   // no Three.js after 8 s: the viewer draws its 2D plan instead
  });
  const config = fetch("./data/house-config.json").then((r) => (r.ok ? r.json() : null)).catch(() => null);

  Promise.all([three, config]).then(([, cfg]) => {
    if (!cfg || !Array.isArray(cfg.rooms)) { say("The house plan (data/house-config.json) did not load. The rooms below still work."); return; }
    try {
      api = window.HearthViewer3D.mount(host, cfg, {
        onSelectRoom: (id) => { if (window.HEARTH && HEARTH.inspectRoom) HEARTH.inspectRoom(id, { from3D: true }); },
      });
      rooms = window.HearthConfig.validateConfig(cfg).rooms;
    } catch (e) {
      say("The 3D house hit an error (" + (e && e.message ? e.message : e) + "). The rooms below still work.");
      api = null;
    }
  });

  const focus = (id, mode) => {
    if (!api) return;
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
