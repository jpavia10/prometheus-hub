/* Hearth 3D Module 5: Config-Driven Rev 7 Deck Overlay, MEP Beacons & Safety Pins */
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

    const dk = cfg.deckRev7;
    const ov = dk && dk.overlay;
    if (ov) {
      const matFirst = new THREE.MeshBasicMaterial({ color: "#6ec4de" });
      const matAlt = new THREE.MeshStandardMaterial({ color: "#bf7d4e", roughness: 0.65 });
      const nCourses = dk.courses || 21;
      for (let c = 0; c < nCourses; c++) {
        const bz = ov.zStart + c * (ov.zSpan / nCourses);
        const pat = c % 2 === 1 ? ov.oddPattern : ov.evenPattern;
        const mat = c === 0 ? matFirst : (c % 2 === 1 ? matAlt : mats.redwood);
        let curX = ov.xStart;
        pat.forEach((len) => {
          box(deckHiGroup, len, ov.boardH, ov.boardD, curX + len / 2, ov.y, bz, mat);
          curX += len + ov.gap;
        });
      }
      if (ov.orangeZone) {
        box(deckHiGroup, ...ov.orangeZone.size, ...ov.orangeZone.pos, new THREE.MeshBasicMaterial({ color: "#ff8c2e", transparent: true, opacity: 0.76 }));
      }
      if (ov.flashingBar) {
        box(deckHiGroup, ...ov.flashingBar.size, ...ov.flashingBar.pos, new THREE.MeshBasicMaterial({ color: "#63cf9d" }));
      }
    }
    deckHiGroup.visible = false;
  }

  window.HearthOverlays = { buildOverlays };
})();
