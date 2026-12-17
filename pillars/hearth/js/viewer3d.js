/* Hearth 3D Module 7: Unified Config-Only Viewer Orchestrator (Step 2 of HEARTH_PLAN.md; sky, light looks and toggles from Gemini v19) */
(function () {
  "use strict";

  function renderSvgFallback(host, cfg, onSelect) {
    let fl = 2;
    const draw = () => {
      const rooms = cfg.rooms.filter((r) => r.floor === fl);
      const defs = rooms.map((r) => {
        const x = (r.x + 24) * 10, y = (r.z + 18) * 10, w = Math.max(20, r.w * 10), h = Math.max(20, r.l * 10);
        return `<clipPath id="cp-${r.id}"><rect x="${x + 2}" y="${y + 2}" width="${Math.max(4, w - 4)}" height="${Math.max(4, h - 4)}"/></clipPath>`;
      }).join("");
      const rects = rooms.map((r) => {
        const x = (r.x + 24) * 10, y = (r.z + 18) * 10, w = Math.max(20, r.w * 10), h = Math.max(20, r.l * 10);
        const fill = r.type === "outdoor" ? "#243447" : "#1b2434";
        const fs = w < 65 ? 8.5 : (w < 100 ? 9.5 : 11);
        const cx = x + w / 2, cy = y + h / 2;
        return `<g class="svg-rm" data-id="${r.id}" style="cursor:pointer"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="#6ec4de" stroke-width="1.5"/><g clip-path="url(#cp-${r.id})"><text x="${cx}" y="${cy - 3}" text-anchor="middle" fill="#eef1f6" font-size="${fs}" font-weight="600">${r.name}</text><text x="${cx}" y="${cy + 10}" text-anchor="middle" fill="#93a1b5" font-size="${Math.max(7.5, fs - 1.5)}">${r.w}×${r.l} ft (${r.provenance})</text></g></g>`;
      }).join("");
      host.innerHTML = `<div style="padding:14px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;flex-wrap:wrap"><div><p class="h-kicker">2D Architectural Floorplan (WebGL Inactive)</p></div><div style="display:flex;gap:5px">${[0,1,2,3].map((n)=>`<button class="h-3d-btn ${n===fl?'on':''}" data-svg-fl="${n}">${n===0?'Gnd':(n===3?'Roof':'Floor '+n)}</button>`).join("")}</div></div><svg viewBox="0 0 480 480" style="width:100%;max-height:380px;background:#0d131f;border-radius:10px;border:1px solid rgba(255,255,255,0.1)"><defs>${defs}</defs>${rects}</svg></div>`;
      host.querySelectorAll(".svg-rm").forEach((el) => el.addEventListener("click", () => onSelect && onSelect(el.dataset.id)));
      host.querySelectorAll("[data-svg-fl]").forEach((b) => b.addEventListener("click", () => { fl = Number(b.dataset.svgFl); draw(); }));
    };
    draw();
  }

  function clearGroup(g) {
    while (g.children.length) {
      const c = g.children[0];
      g.remove(c);
      c.traverse((o) => { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.isInstancedMesh && o.dispose) o.dispose(); });
    }
  }

  // Lighting & atmosphere presets tuned for Frazier Park mountain light
  const LIGHT_PRESETS = {
    day: {
      label: "Day",
      skyTop: "#3a7bd5",
      skyHorizon: "#c9e2f5",
      skyGround: "#6f6454",
      sunColor: "#fff6e6",
      sunIntensity: 2.35,
      sunPos: [54, 72, 58],
      hemiSky: "#d9ecff",
      hemiGround: "#746552",
      hemiIntensity: 0.92,
      fillColor: "#8cb6ea",
      fillIntensity: 0.42,
      fogColor: "#b8d2e8",
      fogDensity: 0.0014,
      interiorIntensity: 0.35,
      exposure: 1.06,
      envSunColor: "#fff8e8"
    },
    golden: {
      label: "Golden",
      skyTop: "#28416b",
      skyHorizon: "#f2a86b",
      skyGround: "#4f4339",
      sunColor: "#ffba75",
      sunIntensity: 2.55,
      sunPos: [-64, 24, 52],
      hemiSky: "#ffd6a8",
      hemiGround: "#59483b",
      hemiIntensity: 0.72,
      fillColor: "#7ea2d6",
      fillIntensity: 0.38,
      fogColor: "#c89d7d",
      fogDensity: 0.0016,
      interiorIntensity: 1.15,
      exposure: 1.08,
      envSunColor: "#ffc98c"
    },
    night: {
      label: "Night",
      skyTop: "#060b16",
      skyHorizon: "#16243b",
      skyGround: "#0c1118",
      sunColor: "#8fb3e8",
      sunIntensity: 0.34,
      sunPos: [-40, 56, 42],
      hemiSky: "#2a3f63",
      hemiGround: "#181d26",
      hemiIntensity: 0.34,
      fillColor: "#38507a",
      fillIntensity: 0.22,
      fogColor: "#0c1424",
      fogDensity: 0.0020,
      interiorIntensity: 2.25,
      exposure: 1.02,
      envSunColor: "#7b9fd4"
    }
  };
  LIGHT_PRESETS.evening = {
    label: "Evening",
    skyTop: "#14223d",
    skyHorizon: "#75526b",
    skyGround: "#231e24",
    sunColor: "#d98c6c",
    sunIntensity: 0.95,
    sunPos: [-68, 14, 38],
    hemiSky: "#8f8bb8",
    hemiGround: "#2e2826",
    hemiIntensity: 0.52,
    fillColor: "#5b79b0",
    fillIntensity: 0.30,
    fogColor: "#483e54",
    fogDensity: 0.0018,
    interiorIntensity: 1.75,
    exposure: 1.05,
    envSunColor: "#e69f7a"
  };
  const LIGHT_ORDER = ["day", "golden", "evening", "night"];

  function createSkyDome() {
    const uniforms = {
      uTop: { value: new THREE.Color(LIGHT_PRESETS.day.skyTop) },
      uHorizon: { value: new THREE.Color(LIGHT_PRESETS.day.skyHorizon) },
      uGround: { value: new THREE.Color(LIGHT_PRESETS.day.skyGround) },
      uSunDir: { value: new THREE.Vector3(54, 72, 58).normalize() },
      uSunColor: { value: new THREE.Color(LIGHT_PRESETS.day.sunColor) },
      uNightMix: { value: 0.0 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: [
        "varying vec3 vWorldDir;",
        "void main() {",
        "  vec4 wp = modelMatrix * vec4(position, 1.0);",
        "  vWorldDir = normalize(position);",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform vec3 uTop;",
        "uniform vec3 uHorizon;",
        "uniform vec3 uGround;",
        "uniform vec3 uSunDir;",
        "uniform vec3 uSunColor;",
        "uniform float uNightMix;",
        "varying vec3 vWorldDir;",
        "void main() {",
        "  vec3 d = normalize(vWorldDir);",
        "  float h = d.y;",
        "  vec3 col = h >= 0.0",
        "    ? mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55))",
        "    : mix(uHorizon, uGround, pow(clamp(-h, 0.0, 1.0), 0.45));",
        "  float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);",
        "  col += uSunColor * (pow(sunAmt, 48.0) * 0.48 + pow(sunAmt, 7.0) * 0.14);",
        "  if (uNightMix > 0.01 && h > 0.08) {",
        "    vec2 sg = floor(d.xz / (h + 0.25) * 95.0);",
        "    float sh = fract(sin(dot(sg, vec2(127.1, 311.7))) * 43758.5453);",
        "    if (sh > 0.992) col += vec3(0.75, 0.84, 1.0) * uNightMix * smoothstep(0.08, 0.35, h);",
        "  }",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"
      ].join("\n")
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(340, 32, 20), mat);
    mesh.renderOrder = -1;
    return { mesh, uniforms, dispose: () => { mesh.geometry.dispose(); mat.dispose(); } };
  }

  function buildProceduralEnv(renderer, preset) {
    if (typeof THREE.PMREMGenerator !== "function") return null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const envScene = new THREE.Scene();
      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(40, 24, 16),
        new THREE.MeshBasicMaterial({ color: preset.skyHorizon, side: THREE.BackSide })
      );
      envScene.add(sky);
      const zenith = new THREE.Mesh(
        new THREE.SphereGeometry(38, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
        new THREE.MeshBasicMaterial({ color: preset.skyTop, side: THREE.BackSide })
      );
      envScene.add(zenith);
      const ground = new THREE.Mesh(
        new THREE.SphereGeometry(38, 16, 12, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
        new THREE.MeshBasicMaterial({ color: preset.skyGround, side: THREE.BackSide })
      );
      envScene.add(ground);
      const sunDir = new THREE.Vector3(...preset.sunPos).normalize().multiplyScalar(28);
      const sunDisc = new THREE.Mesh(
        new THREE.SphereGeometry(4.2, 12, 12),
        new THREE.MeshBasicMaterial({ color: preset.envSunColor })
      );
      sunDisc.position.copy(sunDir);
      envScene.add(sunDisc);
      const rt = pmrem.fromScene(envScene, 0.04);
      sky.geometry.dispose(); sky.material.dispose();
      zenith.geometry.dispose(); zenith.material.dispose();
      ground.geometry.dispose(); ground.material.dispose();
      sunDisc.geometry.dispose(); sunDisc.material.dispose();
      pmrem.dispose();
      return rt;
    } catch (_) {
      return null;
    }
  }


  // Static pieces that share a material, a room and a shadow setting become one mesh after each build: the same triangles,
  // far fewer draw calls (about 1,300 a frame before, for the S24 budget in HEARTH_PLAN step 2). A merged mesh keeps its
  // room in userData, so tapping it still picks the room; room floors (`keep`) stay separate for the selection colour.
  function mergeStatic(root, keep) {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map();
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || keep.has(o) || Array.isArray(o.material) || !o.material || o.material.isShaderMaterial) return;
      const g = o.geometry; if (!g || !g.attributes.position || !g.attributes.normal) return;
      const ud = o.userData || {};
      const key = [o.material.uuid, ud.roomId || "", ud.floor == null ? "" : ud.floor, o.castShadow ? 1 : 0, g.attributes.uv ? 1 : 0].join("|");
      let b = buckets.get(key); if (!b) buckets.set(key, (b = { mat: o.material, ud: ud.roomId ? { roomId: ud.roomId, floor: ud.floor } : {}, cast: o.castShadow, list: [] }));
      b.list.push({ o, m: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
    });
    let merged = 0;
    buckets.forEach((b) => {
      if (b.list.length < 2) return;
      const parts = b.list.map(({ o, m }) => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(m); return g; });
      const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), hasUv = parts.every((g) => g.attributes.uv);
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = hasUv ? new Float32Array(n * 2) : null;
      let off = 0;
      parts.forEach((g) => { pos.set(g.attributes.position.array, off * 3); nor.set(g.attributes.normal.array, off * 3); if (uv) uv.set(g.attributes.uv.array, off * 2); off += g.attributes.position.count; g.dispose(); });
      const mg = new THREE.BufferGeometry();
      mg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); mg.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
      if (uv) mg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      mg.computeBoundingSphere(); mg.computeBoundingBox();
      const mesh = new THREE.Mesh(mg, b.mat); mesh.castShadow = b.cast; mesh.receiveShadow = true; mesh.userData = b.ud;
      b.list.forEach(({ o }) => { if (o.parent) o.parent.remove(o); o.geometry.dispose(); });
      root.add(mesh); merged += b.list.length;
    });
    // groups left empty by the merge are dropped
    const empty = []; root.traverse((o) => { if (o !== root && o.isGroup && !o.children.length) empty.push(o); });
    empty.forEach((g) => g.parent && g.parent.remove(g));
    return merged;
  }

  function mountHearth3D(hostEl, cfgInput, callbacks = {}) {
    let cfg = window.HearthConfig.validateConfig(cfgInput);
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
            <button class="h-3d-btn" data-fl="3">Attic</button>
          </div>
          <div class="h-3d-grp">
            <button class="h-3d-btn cyan" id="v3-mep">MEP (${(cfg.mep||[]).length})</button>
            <button class="h-3d-btn red" id="v3-xray">Safety X-Ray</button>
            <button class="h-3d-btn" id="v3-deck">Rev 7 Deck</button>
            <button class="h-3d-btn" id="v3-clay">Clay BIM</button>
            <button class="h-3d-btn on" id="v3-roof">Roof</button>
            <button class="h-3d-btn on" id="v3-furn">Furniture</button>
            <button class="h-3d-btn on" id="v3-yard">Yard</button>
            <button class="h-3d-btn" id="v3-sun">Day</button>
            <button class="h-3d-btn" id="v3-reset">Reset</button>
          </div>
        </div>
        <div class="h-3d-stage" id="v3-stage" style="position:relative">
          <canvas class="h-3d-canvas" id="v3-gl"></canvas>
          <div class="h-3d-labels" id="v3-labels"></div>
          <div id="v3-thumbpad" style="display:none;position:absolute;left:14px;bottom:44px;z-index:8;grid-template-columns:repeat(3,38px);gap:4px;touch-action:none">
            <span></span><button type="button" class="h-3d-btn" data-pad="0,1" aria-label="Walk forward">▲</button><span></span>
            <button type="button" class="h-3d-btn" data-pad="-1,0" aria-label="Walk left">◀</button>
            <button type="button" class="h-3d-btn" data-pad="0,-1" aria-label="Walk back">▼</button>
            <button type="button" class="h-3d-btn" data-pad="1,0" aria-label="Walk right">▶</button>
          </div>
          <div class="h-3d-hud">
            <span class="h-3d-badge" id="v3-hud-mode">Parcel Digital Twin · ${cfg.rooms.length} Rooms</span>
            <span class="h-3d-badge" id="v3-hud-sel">Click any room to inspect</span>
          </div>
        </div>
      </div>`;

    const stage = hostEl.querySelector("#v3-stage");
    if (!canWebGL) {
      renderSvgFallback(stage, cfg, onSelectRoom);
      return {
        selectRoom: () => {}, updateRoomMeta: () => {}, highlightDeckPart: () => {}, setFloor: () => {}, setMode: () => {},
        rebuild: (nextCfg) => { cfg = window.HearthConfig.validateConfig(nextCfg); renderSvgFallback(stage, cfg, onSelectRoom); },
        dispose: () => {}
      };
    }

    const canvas = hostEl.querySelector("#v3-gl");
    const labelsLayer = hostEl.querySelector("#v3-labels");
    const thumbPad = hostEl.querySelector("#v3-thumbpad");
    const hudSel = hostEl.querySelector("#v3-hud-sel");
    const hudMode = hostEl.querySelector("#v3-hud-mode");

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compact = still.matches || navigator.connection?.saveData || navigator.connection?.metered;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !compact, powerPreference: compact ? "low-power" : "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    if (THREE.ACESFilmicToneMapping) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06; }
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;

    const P0 = LIGHT_PRESETS.day;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(P0.fogColor);
    scene.fog = new THREE.FogExp2(P0.fogColor, P0.fogDensity);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.35, 560);
    const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);

    // Mountain sky dome and soft reflections (Gemini v19)
    const skyDome = createSkyDome(); scene.add(skyDome.mesh);
    let envRT = buildProceduralEnv(renderer, P0);
    if (envRT) scene.environment = envRT.texture;

    // Daylight (shadow map capped at 1024x1024 per HEARTH_PLAN.md step 2; a tighter shadow box keeps it sharp)
    const hemi = new THREE.HemisphereLight(P0.hemiSky, P0.hemiGround, P0.hemiIntensity); scene.add(hemi);
    const sun = new THREE.DirectionalLight(P0.sunColor, P0.sunIntensity);
    sun.position.set(...P0.sunPos); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 10; sun.shadow.camera.far = 190;
    sun.shadow.camera.left = -36; sun.shadow.camera.right = 36;
    sun.shadow.camera.top = 36; sun.shadow.camera.bottom = -36;
    sun.shadow.bias = -0.00018; sun.shadow.normalBias = 0.024; sun.shadow.radius = 2.2;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(P0.fillColor, P0.fillIntensity); fill.position.set(-48, 30, -40); scene.add(fill);
    // a shadow catcher under the cutaway views, where the yard is hidden
    const studioFloor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.ShadowMaterial({ opacity: 0.34 }));
    studioFloor.rotation.x = -Math.PI / 2; studioFloor.position.set(0, -0.08, 4); studioFloor.receiveShadow = true; studioFloor.visible = false;
    scene.add(studioFloor);

    const siteGroup = new THREE.Group(), houseGroup = new THREE.Group(), mepGroup = new THREE.Group(), sysGroup = new THREE.Group(), deckHiGroup = new THREE.Group();
    const lightGroup = new THREE.Group();          // the indoor, fire and porch lights, placed by cfg.lighting
    scene.add(siteGroup, houseGroup, mepGroup, sysGroup, deckHiGroup, lightGroup);

    let mats = null, roomMeshes = {}, lvlByN = {}, furnGroup = null, roofGroup = null, pointLights = [], mergedCount = 0;
    const savedMats = new Map();
    let activeFloor = "all", selectedId = "deck2", clayMode = false, xrayMode = false, mepMode = false, deckMode = false, lightIdx = 0;
    let roofOn = true, furnOn = true, yardOn = true;

    function lightLevel(pl, key) {
      const p = LIGHT_PRESETS[key] || P0;
      if (pl.def.flicker) return pl.def.intensity;
      if (pl.def.porch) return key === "night" ? 2.4 : (key === "golden" ? 1.2 : 0.35);
      return p.interiorIntensity * (pl.def.interior || 1);
    }
    function applyLightPreset(key) {
      const p = LIGHT_PRESETS[key] || P0;
      sun.color.set(p.sunColor); sun.intensity = p.sunIntensity; sun.position.set(...p.sunPos);
      hemi.color.set(p.hemiSky); hemi.groundColor.set(p.hemiGround); hemi.intensity = p.hemiIntensity;
      fill.color.set(p.fillColor); fill.intensity = p.fillIntensity;
      scene.background.set(p.fogColor); scene.fog.color.set(p.fogColor); scene.fog.density = p.fogDensity;
      if (THREE.ACESFilmicToneMapping) renderer.toneMappingExposure = p.exposure;
      skyDome.uniforms.uTop.value.set(p.skyTop); skyDome.uniforms.uHorizon.value.set(p.skyHorizon); skyDome.uniforms.uGround.value.set(p.skyGround);
      skyDome.uniforms.uSunDir.value.set(...p.sunPos).normalize(); skyDome.uniforms.uSunColor.value.set(p.sunColor);
      skyDome.uniforms.uNightMix.value = key === "night" ? 1.0 : (key === "evening" ? 0.35 : 0.0);
      pointLights.forEach((pl) => { pl.light.intensity = lightLevel(pl, key); });
      const nextEnv = buildProceduralEnv(renderer, p);
      if (nextEnv) { if (envRT) envRT.dispose(); envRT = nextEnv; scene.environment = envRT.texture; }
    }

    function buildAllFromConfig(nextCfg) {
      cfg = window.HearthConfig.validateConfig(nextCfg);
      clearGroup(siteGroup); clearGroup(houseGroup); clearGroup(mepGroup); clearGroup(sysGroup); clearGroup(deckHiGroup);
      labelsLayer.innerHTML = "";
      savedMats.clear();
      lvlByN = {}; cfg.levels.forEach((L) => { lvlByN[L.n] = L; });
      mats = window.HearthMaterials.createMaterials(cfg.palette, cutPlane);

      clearGroup(lightGroup);
      pointLights = ((cfg.lighting && cfg.lighting.points) || []).map((d) => {
        const light = new THREE.PointLight(d.color || "#ffe5bf", 1, d.distance || 20, d.decay == null ? 1.5 : d.decay);
        light.position.set(d.pos[0], d.pos[1], d.pos[2]); lightGroup.add(light);
        return { def: d, light };
      });
      pointLights.forEach((pl) => { pl.light.intensity = lightLevel(pl, LIGHT_ORDER[lightIdx]); });

      furnGroup = new THREE.Group(); furnGroup.name = "furniture";
      roofGroup = new THREE.Group(); roofGroup.name = "roof";
      houseGroup.add(furnGroup, roofGroup);
      window.HearthGeomExterior.buildParcel(siteGroup, cfg, mats);
      roomMeshes = window.HearthGeomInterior.buildRoomsAndPartitions(houseGroup, labelsLayer, cfg, mats, (id) => selectRoom(id, true));
      window.HearthGeomInterior.buildInteriorStairs(houseGroup, cfg, mats);
      window.HearthGeomInterior.buildFurnitureAndFixtures(furnGroup, cfg, mats);
      window.HearthGeomExterior.buildExteriorShell(houseGroup, cfg, mats);
      window.HearthGeomExterior.buildDecksAndBalcony(houseGroup, cfg, mats);
      window.HearthGeomExterior.buildRoof(roofGroup, cfg, mats);
      window.HearthOverlays.buildOverlays(mepGroup, sysGroup, deckHiGroup, cfg, mats);

      const keep = new Set(Object.values(roomMeshes).map((rm) => rm.mesh));
      houseGroup.remove(furnGroup, roofGroup);
      mergedCount = mergeStatic(houseGroup, keep) + mergeStatic(furnGroup, keep) + mergeStatic(roofGroup, keep) + mergeStatic(siteGroup, keep);
      houseGroup.add(furnGroup, roofGroup);

      mepGroup.visible = mepMode; sysGroup.visible = xrayMode; deckHiGroup.visible = deckMode;
      furnGroup.visible = furnOn; setRoofVisible(roofOn);
      hostEl.querySelector("#v3-mep").textContent = `MEP (${(cfg.mep || []).length})`;
      if (roomMeshes[selectedId]) selectRoom(selectedId, false);
    }

    const camCtrl = window.HearthCamera.createCameraController(canvas, camera, houseGroup, () => cfg, (id) => selectRoom(id, true));
    const cam = camCtrl.cam;
    buildAllFromConfig(cfg);

    // Wire phone thumb pad for Walk mode
    thumbPad.querySelectorAll("[data-pad]").forEach((btn) => {
      const [px, pz] = btn.dataset.pad.split(",").map(Number);
      const start = (e) => { e.preventDefault(); cam.padMove.x = px; cam.padMove.z = pz; };
      const stop = () => { cam.padMove.x = 0; cam.padMove.z = 0; };
      btn.addEventListener("pointerdown", start);
      btn.addEventListener("pointerup", stop);
      btn.addEventListener("pointerleave", stop);
      btn.addEventListener("pointercancel", stop);
    });

    const applyCut = (v) => { cutPlane.constant = v >= 37 ? 100 : v; };
    function setFloor(fl) {
      activeFloor = fl === "all" ? "all" : Number(fl);
      hostEl.querySelectorAll("[data-fl]").forEach((b) => b.classList.toggle("on", String(b.dataset.fl) === String(fl)));
      if (activeFloor !== "all") { const L = lvlByN[activeFloor]; if (L) applyCut(L.y + L.cutHeight); }
      else if (cam.mode === "exterior") applyCut(38);
    }
    function setRoofVisible(vis) {
      roofOn = vis;
      if (roofGroup) roofGroup.visible = vis;
      Object.values(roomMeshes).forEach((rm) => { if (rm.room.floor >= 3) rm.mesh.visible = vis; });
      hostEl.querySelector("#v3-roof").classList.toggle("on", vis);
    }
    function setYard(vis) { siteGroup.visible = vis; hostEl.querySelector("#v3-yard").classList.toggle("on", vis); }
    function setMode(m) {
      cam.mode = m;
      hostEl.querySelectorAll("[data-m]").forEach((b) => b.classList.toggle("on", b.dataset.m === m));
      thumbPad.style.display = m === "walk" ? "grid" : "none";
      hudMode.textContent = m === "exterior" ? "Exterior Parcel" : (m === "dollhouse" ? "Dollhouse Cutaway" : (m === "plan" ? "Top-Down Plan" : "Walk (Doors Only · Thumb Pad / WASD)"));
      // cutaways sit on a dark studio floor without the sky and yard; outside views get the light look back (Gemini v19)
      const isCut = m === "dollhouse" || m === "plan";
      skyDome.mesh.visible = !isCut; setYard(isCut ? false : yardOn); studioFloor.visible = isCut;
      const sf = isCut ? 25 : 36;
      sun.shadow.camera.left = -sf; sun.shadow.camera.right = sf; sun.shadow.camera.top = sf; sun.shadow.camera.bottom = -sf;
      sun.shadow.camera.updateProjectionMatrix();
      if (isCut) {
        scene.background.set("#1f232a"); scene.fog.color.set("#1f232a"); scene.fog.density = 0.0004;
        sun.intensity = 2.15; sun.position.set(42, 64, 38);
        pointLights.forEach((pl) => { if (!pl.def.flicker && !pl.def.porch) pl.light.intensity = 0.72 * (pl.def.interior || 1); });
      } else applyLightPreset(LIGHT_ORDER[lightIdx]);
      if (m === "exterior") { setRoofVisible(true); applyCut(38); cam.dSph.set(90, 1.16, 0.42); cam.dTarget.set(1, 12, 14); }
      else if (m === "dollhouse") { setFloor(activeFloor === "all" ? 2 : activeFloor); cam.dSph.set(52, 0.86, 0.48); cam.dTarget.set(0, 17, 4); }
      else if (m === "plan") { setFloor(activeFloor === "all" ? 2 : activeFloor); cam.dSph.set(68, 0.05, 0.01); cam.dTarget.set(0, 14, 4); }
      else if (m === "walk") {
        setRoofVisible(true); applyCut(38);
        const rm = roomMeshes[selectedId] || roomMeshes.living || Object.values(roomMeshes)[0];
        if (rm) { cam.walkPos.set(rm.center.x, rm.floorY + 5.6, rm.center.z); cam.walkFloor = rm.room.floor; }
      }
    }
    function updateRoomMeta(updatedRoom) {
      const rm = roomMeshes[updatedRoom.id];
      if (!rm) return;
      rm.room = { ...rm.room, ...updatedRoom };
      rm.lbl.textContent = rm.room.name;
      if (selectedId === updatedRoom.id) hudSel.textContent = `${rm.room.name} · ${rm.room.w}×${rm.room.l} ft (${rm.room.provenance})`;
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
        cam.walkFloor = rm.room.floor;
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
      if (deckMode && cfg.deckRev7.components && cfg.deckRev7.components[0]) { cam.dTarget.set(...cfg.deckRev7.components[0].pos); cam.dSph.set(42, 1.02, 0.36); }
    });
    hostEl.querySelector("#v3-clay").addEventListener("click", (e) => {
      clayMode = !clayMode; e.currentTarget.classList.toggle("on", clayMode);
      houseGroup.traverse((o) => { if (!o.isMesh || !o.material) return; if (clayMode) { if (!savedMats.has(o)) savedMats.set(o, o.material); if (o.material.opacity >= 0.9) o.material = mats.clay; } else if (savedMats.has(o)) o.material = savedMats.get(o); });
    });
    hostEl.querySelector("#v3-sun").addEventListener("click", (e) => {
      lightIdx = (lightIdx + 1) % LIGHT_ORDER.length;
      e.currentTarget.textContent = LIGHT_PRESETS[LIGHT_ORDER[lightIdx]].label;
      if (cam.mode === "dollhouse" || cam.mode === "plan") setMode("exterior"); else applyLightPreset(LIGHT_ORDER[lightIdx]);
    });
    hostEl.querySelector("#v3-roof").addEventListener("click", () => setRoofVisible(!roofOn));
    hostEl.querySelector("#v3-furn").addEventListener("click", (e) => { furnOn = !furnOn; if (furnGroup) furnGroup.visible = furnOn; e.currentTarget.classList.toggle("on", furnOn); });
    hostEl.querySelector("#v3-yard").addEventListener("click", () => { yardOn = !siteGroup.visible; setYard(yardOn); });
    hostEl.querySelector("#v3-reset").addEventListener("click", () => { roofOn = true; yardOn = true; setFloor("all"); setMode("exterior"); });
    // keys 1-4 and R while the 3D view is on screen (Gemini v19): two outside angles, 2nd and 1st floor cutaways, reset
    const onShortcut = (e) => {
      if (!onScreen || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
      if (e.key === "1") setMode("exterior");
      else if (e.key === "2") { setMode("exterior"); cam.dSph.set(86, 1.22, -0.58); cam.dTarget.set(-2, 12, 10); }
      else if (e.key === "3") { setFloor(2); setMode("dollhouse"); }
      else if (e.key === "4") { setFloor(1); setMode("dollhouse"); }
      else if (e.key === "r" || e.key === "R") { roofOn = true; yardOn = true; setFloor("all"); setMode("exterior"); }
    };
    window.addEventListener("keydown", onShortcut);

    function resize() {
      const w = stage.clientWidth || 800, h = stage.clientHeight || 480;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    window.addEventListener("resize", resize); resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null; if (ro) ro.observe(stage);
    let onScreen = true;
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((es) => {
      onScreen = es[es.length - 1].isIntersecting;
      if (onScreen && !rafId) { tPrev = performance.now(); rafId = requestAnimationFrame(tick); }
    }) : null; if (io) io.observe(stage);

    let rafId = 0, tPrev = performance.now(), framesRendered = 0, disposed = false;
    const pv = new THREE.Vector3();
    function tick(now) {
      if (disposed || !onScreen) { rafId = 0; return; }
      rafId = requestAnimationFrame(tick);
      if (document.hidden || (framesRendered && now - tPrev < (compact ? 1000 / 24 : 1000 / 45))) return;
      const dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
      camCtrl.step(dt, still.matches);
      const tSec = now * 0.001;                  // the fire flickers (Gemini v19)
      pointLights.forEach((pl) => { if (pl.def.flicker) pl.light.intensity = still.matches ? pl.def.intensity : pl.def.intensity * (0.94 + Math.sin(tSec * 7.3) * 0.09 + Math.sin(tSec * 13.7) * 0.06); });
      renderer.render(scene, camera);
      framesRendered++;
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
    rafId = requestAnimationFrame(tick);
    onStatus("3D Digital Twin ready");
    return {
      selectRoom, updateRoomMeta, highlightDeckPart, setFloor, setMode,
      rebuild: (nextCfg) => buildAllFromConfig(nextCfg),
      _debug: () => ({ shadowMapW: sun.shadow.mapSize.width, shadowMapH: sun.shadow.mapSize.height, framesRendered, canWalkTo: camCtrl.canWalkTo, roomsCount: Object.keys(roomMeshes).length,
        drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, furniture: furnGroup ? furnGroup.children.length : 0, merged: mergedCount }),
      dispose: () => {
        disposed = true; cancelAnimationFrame(rafId); window.removeEventListener("resize", resize); window.removeEventListener("keydown", onShortcut);
        if (ro) ro.disconnect(); if (io) io.disconnect();
        if (envRT) envRT.dispose(); skyDome.dispose(); camCtrl.dispose(); renderer.dispose();
      }
    };
  }

  window.HearthViewer3D = { mount: mountHearth3D, validateConfig: (r) => window.HearthConfig.validateConfig(r) };
})();
