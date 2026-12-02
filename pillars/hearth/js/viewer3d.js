/* Hearth 3D Module 7: Unified Viewer Orchestrator (Zero-Build ES6) */
(function () {
  "use strict";

  function renderSvgFallback(host, cfg, onSelect) {
    let fl = 2;
    const draw = () => {
      const rooms = cfg.rooms.filter((r) => r.floor === fl);
      const rects = rooms.map((r) => {
        const x = (r.x + 24) * 10, y = (r.z + 18) * 10, w = r.w * 10, h = r.l * 10;
        const fill = r.type === "outdoor" ? "#243447" : "#1b2434";
        return `<g class="svg-rm" data-id="${r.id}" style="cursor:pointer"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="#6ec4de" stroke-width="1.5"/><text x="${x + 6}" y="${y + 18}" fill="#eef1f6" font-size="11" font-weight="600">${r.name}</text><text x="${x + 6}" y="${y + 32}" fill="#93a1b5" font-size="9.5">${r.w}×${r.l} ft (${r.provenance})</text></g>`;
      }).join("");
      host.innerHTML = `<div style="padding:14px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><div><p class="h-kicker">2D Architectural Floorplan Fallback (WebGL Inactive)</p></div><div style="display:flex;gap:5px">${[0,1,2,3].map((n)=>`<button class="h-3d-btn ${n===fl?'on':''}" data-svg-fl="${n}">${n===0?'Gnd':(n===3?'Roof':'Floor '+n)}</button>`).join("")}</div></div><svg viewBox="0 0 460 460" style="width:100%;max-height:380px;background:#0d131f;border-radius:10px;border:1px solid rgba(255,255,255,0.1)">${rects}</svg></div>`;
      host.querySelectorAll(".svg-rm").forEach((el) => el.addEventListener("click", () => onSelect && onSelect(el.dataset.id)));
      host.querySelectorAll("[data-svg-fl]").forEach((b) => b.addEventListener("click", () => { fl = Number(b.dataset.svgFl); draw(); }));
    };
    draw();
  }

  function mountHearth3D(hostEl, cfgInput, callbacks = {}) {
    const cfg = window.HearthConfig.validateConfig(cfgInput);
    const onSelectRoom = callbacks.onSelectRoom || (() => {});
    const onStatus = callbacks.onStatus || (() => {});

    const lite = /[?&](still|lite)=1\b/.test(location.search);
    let canWebGL = !lite && typeof window.THREE !== "undefined";
    if (canWebGL) {
      try {
        const testC = document.createElement("canvas");
        canWebGL = !!(testC.getContext("webgl2") || testC.getContext("webgl"));
      } catch (_) { canWebGL = false; }
    }

    hostEl.innerHTML = `
      <div class="h-3d-shell">
        <div class="h-3d-bar">
          <div class="h-3d-grp">
            <button class="h-3d-btn on" data-m="exterior">Exterior</button>
            <button class="h-3d-btn" data-m="dollhouse">Dollhouse</button>
            <button class="h-3d-btn" data-m="plan">Plan</button>
            <button class="h-3d-btn" data-m="walk">Walk</button>
          </div>
          <div class="h-3d-grp">
            <button class="h-3d-btn on" data-fl="all">All</button>
            <button class="h-3d-btn" data-fl="0">Gnd</button>
            <button class="h-3d-btn" data-fl="1">1st</button>
            <button class="h-3d-btn" data-fl="2">2nd</button>
            <button class="h-3d-btn" data-fl="3">Roof</button>
          </div>
          <div class="h-3d-grp">
            <button class="h-3d-btn cyan" id="v3-mep">MEP (${(cfg.mep||[]).length})</button>
            <button class="h-3d-btn red" id="v3-xray">Safety X-Ray</button>
            <button class="h-3d-btn" id="v3-deck">Rev 7 Deck</button>
            <button class="h-3d-btn" id="v3-clay">Clay BIM</button>
            <button class="h-3d-btn" id="v3-sun">Day</button>
          </div>
        </div>
        <div class="h-3d-stage" id="v3-stage">
          <canvas class="h-3d-canvas" id="v3-gl"></canvas>
          <div class="h-3d-labels" id="v3-labels"></div>
          <div class="h-3d-hud">
            <span class="h-3d-badge" id="v3-hud-mode">36×32 ft Parcel Diorama · ${cfg.rooms.length} Rooms</span>
            <span class="h-3d-badge" id="v3-hud-sel">Click any room to inspect</span>
          </div>
        </div>
      </div>`;

    const stage = hostEl.querySelector("#v3-stage");
    if (!canWebGL) {
      renderSvgFallback(stage, cfg, onSelectRoom);
      return { selectRoom: () => {}, updateRoomMeta: () => {}, highlightDeckPart: () => {}, setFloor: () => {}, setMode: () => {}, dispose: () => {} };
    }

    const canvas = hostEl.querySelector("#v3-gl");
    const labelsLayer = hostEl.querySelector("#v3-labels");
    const hudSel = hostEl.querySelector("#v3-hud-sel");
    const hudMode = hostEl.querySelector("#v3-hud-mode");

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    if (THREE.ACESFilmicToneMapping) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06; }
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#131a26");
    scene.fog = new THREE.FogExp2("#131a26", 0.0012);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.35, 520);
    const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);

    // Studio Lighting
    const hemi = new THREE.HemisphereLight("#dceeff", "#6b5d4c", 0.88); scene.add(hemi);
    const sun = new THREE.DirectionalLight("#fff4e2", 2.15);
    sun.position.set(52, 68, 56); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -56; sun.shadow.camera.right = 56;
    sun.shadow.camera.top = 56; sun.shadow.camera.bottom = -56;
    sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04;
    scene.add(sun);
    const fill = new THREE.DirectionalLight("#88b2e6", 0.44); fill.position.set(-48, 30, -40); scene.add(fill);
    const fireLight = new THREE.PointLight("#ff7c28", 2.2, 18, 1.5); fireLight.position.set(14.5, 19.8, 13.0); scene.add(fireLight);

    const mats = window.HearthMaterials.createMaterials(cfg.palette, cutPlane);
    const siteGroup = new THREE.Group(), houseGroup = new THREE.Group(), mepGroup = new THREE.Group(), sysGroup = new THREE.Group(), deckHiGroup = new THREE.Group();
    scene.add(siteGroup, houseGroup, mepGroup, sysGroup, deckHiGroup);

    window.HearthGeomExterior.buildParcel(siteGroup, mats);
    const roomMeshes = window.HearthGeomInterior.buildRoomsAndPartitions(houseGroup, labelsLayer, cfg, mats, (id) => selectRoom(id, true));
    window.HearthGeomInterior.buildInteriorStairs(houseGroup, mats);
    window.HearthGeomInterior.buildFurnitureAndFixtures(houseGroup, mats);
    window.HearthGeomExterior.buildExteriorShell(houseGroup, cfg, mats);
    window.HearthGeomExterior.buildDecksAndBalcony(houseGroup, mats);
    window.HearthGeomExterior.buildRoof(houseGroup, mats);
    window.HearthOverlays.buildOverlays(mepGroup, sysGroup, deckHiGroup, cfg, mats);

    const lvlByN = {}; cfg.levels.forEach((L) => { lvlByN[L.n] = L; });
    const camCtrl = window.HearthCamera.createCameraController(canvas, camera, houseGroup, (id) => selectRoom(id, true));
    const cam = camCtrl.cam;

    let activeFloor = "all", selectedId = "deck2", clayMode = false, xrayMode = false, mepMode = false, deckMode = false, isNight = false;
    const savedMats = new Map();

    const applyCut = (v) => { cutPlane.constant = v >= 37 ? 100 : v; };
    function setFloor(fl) {
      activeFloor = fl === "all" ? "all" : Number(fl);
      hostEl.querySelectorAll("[data-fl]").forEach((b) => b.classList.toggle("on", String(b.dataset.fl) === String(fl)));
      if (activeFloor !== "all") { const L = lvlByN[activeFloor]; if (L) applyCut(L.y + L.cutHeight); }
      else if (cam.mode === "exterior") applyCut(38);
    }
    function setMode(m) {
      cam.mode = m;
      hostEl.querySelectorAll("[data-m]").forEach((b) => b.classList.toggle("on", b.dataset.m === m));
      hudMode.textContent = m === "exterior" ? "Exterior Parcel Diorama" : (m === "dollhouse" ? "Dollhouse Cutaway" : (m === "plan" ? "Top-Down Architectural Plan" : "First-Person Walk (WASD + Drag)"));
      if (m === "exterior") { applyCut(38); cam.dSph.set(96, 1.16, 0.42); cam.dTarget.set(2, 12, 18); }
      else if (m === "dollhouse") { setFloor(activeFloor === "all" ? 2 : activeFloor); cam.dSph.set(52, 0.86, 0.48); cam.dTarget.set(0, 17, 4); }
      else if (m === "plan") { setFloor(activeFloor === "all" ? 2 : activeFloor); cam.dSph.set(68, 0.05, 0.01); cam.dTarget.set(0, 14, 4); }
      else if (m === "walk") { applyCut(38); const rm = roomMeshes[selectedId]; if (rm) cam.walkPos.set(rm.center.x, rm.floorY + 5.6, rm.center.z); }
    }
    function updateRoomMeta(updatedRoom) {
      const rm = roomMeshes[updatedRoom.id];
      if (!rm) return;
      rm.room = { ...rm.room, ...updatedRoom };
      rm.lbl.textContent = rm.room.name;
      if (selectedId === updatedRoom.id) {
        hudSel.textContent = `${rm.room.name} · ${rm.room.w}×${rm.room.l} ft (${rm.room.provenance})`;
      }
    }
    function selectRoom(id, emit = true) {
      const rm = roomMeshes[id]; if (!rm) return;
      selectedId = id;
      Object.values(roomMeshes).forEach((x) => {
        const sel = x.room.id === id;
        x.lbl.classList.toggle("sel", sel);
        if (x.room.type !== "outdoor") x.mesh.material.color.set(sel ? "#d9a76a" : "#" + x.baseColor.getHexString());
      });
      hudSel.textContent = `${rm.room.name} · ${rm.room.w}×${rm.room.l} ft (${rm.room.provenance})`;
      if (cam.mode !== "walk") {
        cam.dTarget.copy(rm.center);
        if (cam.mode !== "exterior") { cam.dSph.radius = 32; if (rm.room.floor < 3) applyCut(rm.floorY + 5.8); }
      } else {
        cam.walkPos.set(rm.center.x, rm.floorY + 5.6, rm.center.z);
      }
      if (emit) onSelectRoom(id);
    }
    function highlightDeckPart(partId) {
      deckMode = true; deckHiGroup.visible = true; hostEl.querySelector("#v3-deck").classList.add("on");
      const comp = (cfg.deckRev7.components || []).find((c) => c.id === partId);
      if (comp) { cam.dTarget.set(...comp.pos); cam.dSph.set(34, 1.05, 0.32); hudSel.textContent = `Rev 7 Deck · ${comp.label}`; }
    }

    hostEl.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.m)));
    hostEl.querySelectorAll("[data-fl]").forEach((b) => b.addEventListener("click", () => setFloor(b.dataset.fl)));
    hostEl.querySelector("#v3-mep").addEventListener("click", (e) => { mepMode = !mepMode; mepGroup.visible = mepMode; e.currentTarget.classList.toggle("on", mepMode); if (mepMode && cam.mode === "exterior") setMode("dollhouse"); });
    hostEl.querySelector("#v3-xray").addEventListener("click", (e) => {
      xrayMode = !xrayMode; sysGroup.visible = xrayMode; e.currentTarget.classList.toggle("on", xrayMode);
      mats.exteriorShell.forEach((m) => { m.transparent = xrayMode; m.opacity = xrayMode ? 0.22 : 1.0; m.needsUpdate = true; });
    });
    hostEl.querySelector("#v3-deck").addEventListener("click", (e) => {
      deckMode = !deckMode; deckHiGroup.visible = deckMode; e.currentTarget.classList.toggle("on", deckMode);
      if (deckMode) { cam.dTarget.set(6.5, 18.2, 21.0); cam.dSph.set(42, 1.02, 0.36); }
    });
    hostEl.querySelector("#v3-clay").addEventListener("click", (e) => {
      clayMode = !clayMode; e.currentTarget.classList.toggle("on", clayMode);
      houseGroup.traverse((o) => { if (!o.isMesh || !o.material) return; if (clayMode) { if (!savedMats.has(o)) savedMats.set(o, o.material); if (o.material.opacity >= 0.9) o.material = mats.clay; } else if (savedMats.has(o)) o.material = savedMats.get(o); });
    });
    hostEl.querySelector("#v3-sun").addEventListener("click", (e) => {
      isNight = !isNight; e.currentTarget.textContent = isNight ? "Night" : "Day";
      sun.intensity = isNight ? 0.22 : 2.15; hemi.intensity = isNight ? 0.32 : 0.88;
      scene.background.set(isNight ? "#080c14" : "#131a26"); scene.fog.color.set(isNight ? "#080c14" : "#131a26");
    });

    function resize() {
      const w = stage.clientWidth || 800, h = stage.clientHeight || 480;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize); resize();
    /* Claude, 2 Dec (merge into the page): follow the stage itself (the House tab can open hidden), and draw only while it is on screen. */
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null; if (ro) ro.observe(stage);
    let onScreen = true;
    /* off screen the frame loop stops altogether (no requestAnimationFrame at all) and starts again when the stage comes back */
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((es) => {
      onScreen = es[es.length - 1].isIntersecting;
      if (onScreen && !rafId) { tPrev = performance.now(); rafId = requestAnimationFrame(tick); }
    }) : null; if (io) io.observe(stage);

    let rafId = 0, tPrev = performance.now();
    const pv = new THREE.Vector3();
    function tick(now) {
      if (!onScreen) { rafId = 0; return; }
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
      camCtrl.step(dt);
      renderer.render(scene, camera);
      const showLbls = cam.mode === "dollhouse" || cam.mode === "plan";
      const w = stage.clientWidth, h = stage.clientHeight;
      Object.values(roomMeshes).forEach((rm) => {
        if (!showLbls || (activeFloor !== "all" && rm.room.floor !== activeFloor)) { rm.lbl.style.display = "none"; return; }
        pv.copy(rm.center).project(camera);
        if (pv.z > 1) { rm.lbl.style.display = "none"; return; }
        rm.lbl.style.display = "block";
        rm.lbl.style.left = (pv.x * 0.5 + 0.5) * w + "px";
        rm.lbl.style.top = (-pv.y * 0.5 + 0.5) * h + "px";
      });
    }
    requestAnimationFrame(tick);
    onStatus("3D Digital Twin ready");
    return {
      selectRoom, updateRoomMeta, highlightDeckPart, setFloor, setMode,
      dispose: () => { cancelAnimationFrame(rafId); window.removeEventListener("resize", resize); if (ro) ro.disconnect(); if (io) io.disconnect(); camCtrl.dispose(); renderer.dispose(); }
    };
  }

  window.HearthViewer3D = { mount: mountHearth3D, validateConfig: (r) => window.HearthConfig.validateConfig(r) };
})();
