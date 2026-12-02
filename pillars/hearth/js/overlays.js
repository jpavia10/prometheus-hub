/* Hearth 3D Module 5: Rev 7 Deck Structural Overlay, 29 MEP Beacons & Safety Pins */
(function () {
  "use strict";

  function box(par, w, h, d, x, y, z, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); par.add(m); return m;
  }

  function buildOverlays(mepGroup, sysGroup, deckHiGroup, cfg, mats) {
    const mSw = new THREE.MeshBasicMaterial({ color: "#f2b879" });
    const mOut = new THREE.MeshBasicMaterial({ color: "#6ec4de" });
    const mHvac = new THREE.MeshBasicMaterial({ color: "#63cf9d" });
    (cfg.mep || []).forEach((d) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), d.kind === "switch" ? mSw : (d.kind === "hvac" || d.kind === "tstat" ? mHvac : mOut));
      m.position.set(...d.pos); m.userData = { roomId: d.room, mepLabel: d.label }; mepGroup.add(m);
    });
    mepGroup.visible = false;

    const mSafe = new THREE.MeshBasicMaterial({ color: "#e56b6f" });
    const mSys = new THREE.MeshBasicMaterial({ color: "#6ec4de" });
    (cfg.systems || []).forEach((s) => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), s.sev === "safety" ? mSafe : mSys);
      m.position.set(...s.pos); m.userData = { roomId: s.room, sysTitle: s.title }; sysGroup.add(m);
    });
    sysGroup.visible = false;

    // Rev 7 Deck: True 21-course staggered 2x6x12 plank layout (alternating 12+11 and 5+12+6 across x=-5..+18)
    const matFirst = new THREE.MeshBasicMaterial({ color: "#6ec4de" });
    const matAlt = new THREE.MeshStandardMaterial({ color: "#bf7d4e", roughness: 0.65 });
    for (let c = 0; c < 21; c++) {
      const bz = 16.24 + c * (9.52 / 21);
      const isAlt = c % 2 === 1;
      const mat = c === 0 ? matFirst : (isAlt ? matAlt : mats.redwood);
      if (!isAlt) {
        // 12 ft + 11 ft with visible butt joint gap
        box(deckHiGroup, 11.9, 0.14, 0.39, -5.0 + 5.95, 18.08, bz, mat);
        box(deckHiGroup, 10.9, 0.14, 0.39, 7.0 + 5.45, 18.08, bz, mat);
      } else {
        // 5 ft + 12 ft + 6 ft with visible staggered butt joints
        box(deckHiGroup, 4.9, 0.14, 0.39, -5.0 + 2.45, 18.08, bz, mat);
        box(deckHiGroup, 11.9, 0.14, 0.39, 0.0 + 5.95, 18.08, bz, mat);
        box(deckHiGroup, 5.9, 0.14, 0.39, 12.0 + 2.95, 18.08, bz, mat);
      }
    }
    // Orange joist prep zone (right of living slider near house wall) + 24 lin ft simple L-flashing
    box(deckHiGroup, 9.0, 0.68, 3.2, 11.5, 17.22, 17.6, new THREE.MeshBasicMaterial({ color: "#ff8c2e", transparent: true, opacity: 0.76 }));
    box(deckHiGroup, 23.0, 0.26, 0.30, 6.5, 18.25, 16.15, new THREE.MeshBasicMaterial({ color: "#63cf9d" }));
    deckHiGroup.visible = false;
  }

  window.HearthOverlays = { buildOverlays };
})();
