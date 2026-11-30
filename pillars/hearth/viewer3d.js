/* Hephaestus Hearth — Native 3D House Viewer (v3, 2026-11-30)
   Mounts inside #h-3d-host in pillars/hearth/index.html, reads ./data/house-config.json
   (with embedded fallback), and syncs bidirectionally with window.HEARTH. */
(function () {
  "use strict";
  const hostCard = document.getElementById("h-3d-host");
  if (!hostCard) return;

  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&](still|lite)=1\b/.test(location.search);
  if (STILL || typeof window.THREE === "undefined") {
    hostCard.innerHTML = '<p class="kicker">3D House Viewer</p><p class="sub">Running in lightweight/2D mode (WebGL unavailable or lite/still flag active). Use the 2D section above and room cards below.</p>';
    return;
  }

  const FALLBACK_CONFIG = {"meta": {"project": "Hephaestus Hearth \u2014 Frazier Park Residence", "pillar": "pillars/hearth/", "units": "ft", "northAngleDeg": 0, "revision": "2026-11-30", "disclaimer": "Conceptual home-management visualization grounded in 2024 Drive exterior photos and Rev 7 deck drawings (deck2 23x10 ft verified). Interior room dimensions flagged FV until field-measured."}, "palette": {"siding": "#ecebe7", "trimBurgundy": "#6e242a", "deckWood": "#b4875e", "railWhite": "#f2f1ed", "roofShingle": "#383d46", "concrete": "#9ca2aa", "drywall": "#dde2ea", "hardwood": "#9e7752", "tile": "#7f8c9b", "garageFloor": "#6d747e"}, "levels": [{"n": 0, "id": "ground", "name": "Ground level", "sub": "garage, crawlspace, mudroom", "y": 0, "height": 8.5, "cutHeight": 5.2}, {"n": 1, "id": "first", "name": "First floor", "sub": "entry, office, studio, guest", "y": 8.5, "height": 9.0, "cutHeight": 5.2}, {"n": 2, "id": "second", "name": "Second floor", "sub": "living, kitchen, bedrooms", "y": 17.5, "height": 9.0, "cutHeight": 5.2}, {"n": 3, "id": "top", "name": "Top (Attic)", "sub": "unfinished attic", "y": 26.5, "height": 6.5, "cutHeight": 4.5}], "rooms": [{"id": "garage", "name": "Garage", "floor": 0, "type": "garage", "x": -18, "z": -6, "w": 18, "l": 16, "measured": false, "finish": "Concrete slab", "notes": "White sectional garage door, burgundy trim (~10' head, 8' jambs FV), vault, workbench & motorcycle gear.", "furniture": [{"kind": "car", "x": -9.5, "z": 2.5, "w": 6.2, "h": 4.8, "d": 13.5, "color": "#2d3a4b"}, {"kind": "bench", "x": -15.6, "z": -2.2, "w": 2.4, "h": 3.0, "d": 7.0, "color": "#5c4a38"}, {"kind": "safe", "x": -15.8, "z": -4.8, "w": 2.6, "h": 5.0, "d": 2.2, "color": "#252b34"}]}, {"id": "mudroom", "name": "Mudroom", "floor": 0, "type": "living areas", "x": -18, "z": -16, "w": 18, "l": 10, "measured": false, "finish": "Utility tile", "notes": "Lower entry & stair access from garage.", "furniture": [{"kind": "bench", "x": -12, "z": -14.4, "w": 5.0, "h": 1.6, "d": 1.8, "color": "#7a5c42"}]}, {"id": "crawlspace", "name": "Crawlspace", "floor": 0, "type": "house systems", "x": 0, "z": -16, "w": 23, "l": 18, "measured": false, "finish": "Sub-grade / gravel", "notes": "Under-house mechanical & plumbing access; pre-frost pipe wrap.", "furniture": [{"kind": "hvac", "x": 4.5, "z": -12.5, "w": 3.0, "h": 4.2, "d": 2.5, "color": "#525d6b"}]}, {"id": "deck1", "name": "Large deck", "floor": 1, "type": "outdoor", "x": 0, "z": 2, "w": 23, "l": 10, "measured": false, "finish": "Wood decking \u00b7 white rail", "notes": "Covered 23' footprint below 2nd-floor deck; outward-swinging entry door; detached left-side exterior stairs.", "furniture": [{"kind": "patioTable", "x": 14.5, "z": 7.0, "w": 4.2, "h": 2.4, "d": 2.6, "color": "#6e523b"}]}, {"id": "office", "name": "Office", "floor": 1, "type": "living areas", "x": -18, "z": -2, "w": 18, "l": 12, "measured": false, "finish": "Hardwood", "notes": "Centered wide front window above garage; dual workstation (45\" LG Curved OLED + secondary PC / 32\" Omen).", "furniture": [{"kind": "desk", "x": -11.5, "z": 7.2, "w": 6.2, "h": 2.5, "d": 2.6, "color": "#3d332c"}, {"kind": "monitor", "x": -11.5, "z": 7.9, "w": 3.6, "h": 1.4, "d": 0.3, "color": "#151c29"}, {"kind": "chair", "x": -11.5, "z": 5.0, "w": 2.0, "h": 3.2, "d": 2.0, "color": "#273142"}, {"kind": "desk", "x": -3.2, "z": 3.2, "w": 2.5, "h": 2.5, "d": 5.2, "color": "#3d332c"}]}, {"id": "studio", "name": "Studio", "floor": 1, "type": "living areas", "x": -18, "z": -16, "w": 14, "l": 14, "measured": false, "finish": "Hardwood", "notes": "Rear left studio room; mirrored bypass closet.", "furniture": [{"kind": "desk", "x": -11.0, "z": -13.5, "w": 6.0, "h": 2.5, "d": 2.4, "color": "#4d3e32"}, {"kind": "shelf", "x": -16.8, "z": -9.5, "w": 1.4, "h": 6.0, "d": 5.5, "color": "#3a414f"}]}, {"id": "laundry", "name": "Laundry room", "floor": 1, "type": "laundry", "x": -4, "z": -16, "w": 9, "l": 9, "measured": false, "finish": "Tile", "notes": "Washer & dryer alcove.", "furniture": [{"kind": "washer", "x": -1.5, "z": -14.2, "w": 2.4, "h": 3.2, "d": 2.4, "color": "#e5eaf2"}, {"kind": "washer", "x": 1.3, "z": -14.2, "w": 2.4, "h": 3.2, "d": 2.4, "color": "#e5eaf2"}]}, {"id": "foyer", "name": "Foyer and hallway", "floor": 1, "type": "living areas", "x": 0, "z": -7, "w": 12, "l": 9, "measured": false, "finish": "Hardwood / tile", "notes": "Main entry off 1st-floor deck, interior staircase & under-stairs storage.", "furniture": [{"kind": "console", "x": 2.0, "z": -0.2, "w": 3.5, "h": 2.6, "d": 1.4, "color": "#614734"}]}, {"id": "guest-bed", "name": "Guest bedroom", "floor": 1, "type": "bedrooms", "x": 12, "z": -16, "w": 11, "l": 11, "measured": false, "finish": "Hardwood", "notes": "Guest suite with mirrored bypass closet.", "furniture": [{"kind": "bed", "x": 17.5, "z": -11.5, "w": 5.2, "h": 2.0, "d": 6.5, "color": "#5b6d85"}]}, {"id": "guest-bath", "name": "Guest bathroom", "floor": 1, "type": "bathrooms", "x": 12, "z": -5, "w": 11, "l": 7, "measured": false, "finish": "Tile", "notes": "Frosted bathroom window, vanity & tub/shower.", "furniture": [{"kind": "vanity", "x": 15.0, "z": -4.0, "w": 4.0, "h": 2.8, "d": 1.8, "color": "#d5dce6"}, {"kind": "tub", "x": 20.5, "z": -1.6, "w": 2.8, "h": 1.6, "d": 5.0, "color": "#edf2f7"}]}, {"id": "deck2", "name": "Large deck", "floor": 2, "type": "outdoor", "x": 0, "z": 2, "w": 23, "l": 10, "measured": true, "finish": "2x6x12 staggered (21 courses)", "notes": "Verified Rev 7: 23'-0\" x 10'-0\", 4x6 posts P1/P2/P4/P5, 29\" 2x4 balusters, cap rails, sliding door + 4x4 fireplace vent.", "furniture": [{"kind": "grill", "x": 20.2, "z": 3.6, "w": 3.2, "h": 3.4, "d": 1.8, "color": "#2c333f"}, {"kind": "patioTable", "x": 10.5, "z": 7.2, "w": 5.2, "h": 2.4, "d": 3.0, "color": "#72553c"}]}, {"id": "living", "name": "Living room", "floor": 2, "type": "living areas", "x": 6, "z": -16, "w": 17, "l": 18, "measured": false, "finish": "Hardwood", "notes": "Opens onto 2nd-floor deck via sliding glass door; fireplace with stained wood mantle & stainless flue.", "furniture": [{"kind": "fireplace", "x": 16.5, "z": 1.1, "w": 4.8, "h": 7.8, "d": 1.8, "color": "#585f6b"}, {"kind": "sofa", "x": 15.5, "z": -7.5, "w": 8.2, "h": 2.6, "d": 3.2, "color": "#445368"}, {"kind": "coffeeTable", "x": 15.5, "z": -3.5, "w": 4.2, "h": 1.4, "d": 2.2, "color": "#6c4e35"}, {"kind": "diningTable", "x": 9.8, "z": -11.8, "w": 5.5, "h": 2.5, "d": 3.4, "color": "#7c5b3e"}]}, {"id": "kitchen", "name": "Kitchen", "floor": 2, "type": "kitchen", "x": -4, "z": -16, "w": 10, "l": 14, "measured": false, "finish": "Tile / overhauled counters", "notes": "Overhauled countertops, undermount sink, commercial faucet, GE microwave & dishwasher.", "furniture": [{"kind": "counter", "x": -2.8, "z": -9.5, "w": 2.2, "h": 3.0, "d": 10.5, "color": "#d5dce6"}, {"kind": "counter", "x": 1.0, "z": -14.8, "w": 8.0, "h": 3.0, "d": 2.2, "color": "#d5dce6"}, {"kind": "island", "x": 1.6, "z": -8.8, "w": 3.4, "h": 3.0, "d": 5.6, "color": "#4e5b6e"}, {"kind": "fridge", "x": -2.5, "z": -3.2, "w": 2.8, "h": 6.0, "d": 2.6, "color": "#aeb8c7"}]}, {"id": "violet-room", "name": "Violet's room", "floor": 2, "type": "bedrooms", "x": -18, "z": -1, "w": 14, "l": 11, "measured": false, "finish": "Hardwood", "notes": "Upper-left front bedroom with burgundy-trimmed window, 30\" 6-panel door & mirrored closet.", "furniture": [{"kind": "bed", "x": -11.5, "z": 4.5, "w": 4.2, "h": 2.0, "d": 6.2, "color": "#8c6ea8"}, {"kind": "dresser", "x": -16.6, "z": 2.5, "w": 1.8, "h": 3.2, "d": 4.0, "color": "#c9cfd8"}]}, {"id": "violet-bath", "name": "Violet's bathroom", "floor": 2, "type": "bathrooms", "x": -4, "z": -2, "w": 10, "l": 4, "measured": false, "finish": "Tile", "notes": "Johnson 1500 soft-close pocket door upgrade.", "furniture": [{"kind": "vanity", "x": 0.5, "z": -1.0, "w": 3.6, "h": 2.8, "d": 1.8, "color": "#d5dce6"}]}, {"id": "master-bed", "name": "Master bedroom", "floor": 2, "type": "bedrooms", "x": -18, "z": -16, "w": 14, "l": 10, "measured": false, "finish": "Hardwood", "notes": "30\" 6-panel solid-core door, custom closet & access to future side balcony.", "furniture": [{"kind": "bed", "x": -11.2, "z": -11.2, "w": 6.4, "h": 2.1, "d": 6.8, "color": "#4d617a"}, {"kind": "dresser", "x": -5.4, "z": -11.2, "w": 1.8, "h": 3.2, "d": 4.6, "color": "#684d39"}]}, {"id": "master-bath", "name": "Master bathroom", "floor": 2, "type": "bathrooms", "x": -18, "z": -6, "w": 14, "l": 5, "measured": false, "finish": "Tile", "notes": "Master bath suite with frosted window & double vanity.", "furniture": [{"kind": "vanity", "x": -11.0, "z": -5.0, "w": 5.6, "h": 2.8, "d": 1.8, "color": "#d5dce6"}, {"kind": "tub", "x": -16.2, "z": -3.5, "w": 2.8, "h": 1.6, "d": 4.2, "color": "#edf2f7"}]}, {"id": "master-deck", "name": "Master bedroom deck", "floor": 2, "type": "outdoor", "x": -24, "z": -14, "w": 6, "l": 7, "measured": false, "placeholder": true, "finish": "Planned side balcony (Phase 5 \u00b7 FV)", "notes": "Reserved placeholder side deck off Master Bedroom (Rev 7 sheet A6.0).", "furniture": []}, {"id": "attic", "name": "Attic", "floor": 3, "type": "storage", "x": -18, "z": -16, "w": 41, "l": 18, "measured": false, "finish": "Unfinished framing / insulation", "notes": "Unfinished mountain-pitch roof attic above living & bedrooms.", "furniture": []}]};

  let HOUSE_CONFIG = JSON.parse(JSON.stringify(FALLBACK_CONFIG));
  let activeFloor = "all";
  let viewMode = "exterior";
  let selectedRoomId = null;
  let showLabels = true;
  let showFurniture = true;
  let showOverlay = false;
  let autoRotate = false;

  hostCard.innerHTML = `
    <div class="h-3d-head">
      <div>
        <p class="kicker" style="margin:0">Interactive 3D House · Frazier Park</p>
        <p class="sub" style="margin:2px 0 0">White T1-11 exterior, burgundy trim, 23×10 ft Rev 7 deck &amp; all 19 rooms synced live with Hearth.</p>
      </div>
      <div class="h-3d-modes" role="group" aria-label="3D view mode">
        <button class="h-3d-btn on" type="button" data-m="exterior">Exterior</button>
        <button class="h-3d-btn" type="button" data-m="dollhouse">Dollhouse</button>
        <button class="h-3d-btn" type="button" data-m="plan">Plan</button>
        <button class="h-3d-btn" type="button" data-m="walkthrough">Walkthrough</button>
      </div>
    </div>
    <div class="h-3d-head">
      <div class="h-3d-floors" role="group" aria-label="Floor selector">
        <button class="h-3d-btn on" type="button" data-fl="all">All</button>
        <button class="h-3d-btn" type="button" data-fl="0">Ground</button>
        <button class="h-3d-btn" type="button" data-fl="1">1st</button>
        <button class="h-3d-btn" type="button" data-fl="2">2nd</button>
        <button class="h-3d-btn" type="button" data-fl="3">Attic</button>
      </div>
      <div class="h-3d-presets">
        <button class="h-3d-btn" type="button" data-p="front">Front</button>
        <button class="h-3d-btn" type="button" data-p="left">Left</button>
        <button class="h-3d-btn" type="button" data-p="back">Back</button>
        <button class="h-3d-btn" type="button" data-p="right">Right</button>
        <button class="h-3d-btn" type="button" data-p="top">Top</button>
        <button class="h-3d-btn" type="button" data-p="reset">Reset</button>
      </div>
    </div>
    <div class="h-3d-stage">
      <div class="h-3d-canvas" id="h3d-canvas"></div>
      <div class="h-3d-labels" id="h3d-labels"></div>
      <div class="h-3d-mini-wrap">
        <small id="h3d-mini-title">2nd Floor Minimap</small>
        <canvas class="h-3d-mini" id="h3d-mini" width="174" height="96"></canvas>
      </div>
      <div class="h-3d-walk" id="h3d-walk">
        <span>Drag look · WASD move</span>
        <button class="h-3d-btn" type="button" id="h3d-wdown">Floor −</button>
        <button class="h-3d-btn" type="button" id="h3d-wup">Floor +</button>
        <button class="h-3d-btn" type="button" id="h3d-wexit">Exit</button>
      </div>
      <div class="h-3d-joy" id="h3d-joy"><i></i></div>
    </div>
    <div class="h-3d-bar">
      <label class="h-3d-slider"><span><b>Wall Cut</b><em id="h3d-cut-v">Full</em></span><input type="range" id="h3d-cut" min="2" max="36" step="0.5" value="36"></label>
      <label class="h-3d-slider"><span><b>Sun Time</b><em id="h3d-sun-v">2:30 PM</em></span><input type="range" id="h3d-sun" min="6" max="20" step="0.25" value="14.5"></label>
      <div class="h-3d-toggles">
        <button class="h-3d-btn sub-on" type="button" id="h3d-lbl-t">Labels</button>
        <button class="h-3d-btn sub-on" type="button" id="h3d-fur-t">Furniture</button>
        <button class="h-3d-btn" type="button" id="h3d-ov-t">Reno Overlay</button>
        <button class="h-3d-btn" type="button" id="h3d-spin-t">Spin</button>
        <button class="h-3d-btn" type="button" id="h3d-png">PNG</button>
        <button class="h-3d-btn" type="button" id="h3d-exp">Export Config</button>
      </div>
    </div>
    <p class="h-3d-note">Click any room in 3D or on the minimap to open its Hearth inspector below. 2nd-floor deck (23×10 ft) verified from Rev 7; other interior dimensions conceptual (FV) until measured in Hearth.</p>
  `;

  const host = document.getElementById("h3d-canvas");
  const labelsLayer = document.getElementById("h3d-labels");
  const miniCanvas = document.getElementById("h3d-mini");
  const miniCtx = miniCanvas.getContext("2d");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b1324");
  scene.fog = new THREE.FogExp2("#0b1324", 0.0052);
  const camera = new THREE.PerspectiveCamera(44, 1, 0.25, 420);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);

  const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
  const trackClip = (mat) => { mat.clippingPlanes = [cutPlane]; mat.clipShadows = true; return mat; };

  scene.add(new THREE.HemisphereLight("#cfe4ff", "#3b3228", 0.65));
  const sunLight = new THREE.DirectionalLight("#fff4e0", 1.15);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  const sc = 46;
  Object.assign(sunLight.shadow.camera, { near: 5, far: 150, left: -sc, right: sc, top: sc, bottom: -sc });
  scene.add(sunLight);
  const fillLight = new THREE.DirectionalLight("#9fd4e6", 0.28);
  fillLight.position.set(-34, 22, -28);
  scene.add(fillLight);

  function makeTex(drawFn, rx = 1, ry = 1) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    drawFn(c.getContext("2d"), 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.encoding = THREE.sRGBEncoding;
    return t;
  }
  const TEX = {
    siding: makeTex((g, w, h) => { g.fillStyle = "#ecebe6"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = "rgba(95,102,114,.24)"; g.fillRect(x, 0, 3, h); } }, 3, 2),
    deck: makeTex((g, w, h) => { g.fillStyle = "#b58b63"; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { g.fillStyle = "rgba(45,28,16,.4)"; g.fillRect(0, (i + 1) * (h / 12) - 1.5, w, 1.5); } }, 2, 2),
    wood: makeTex((g, w, h) => { g.fillStyle = "#9c7550"; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(45,28,14,.25)"; g.fillRect(0, (i + 1) * (h / 8) - 1, w, 1); } }, 2, 2),
    tile: makeTex((g, w, h) => { g.fillStyle = "#8794a3"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(35,42,54,.35)"; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, 2, 2),
    shingle: makeTex((g, w, h) => { g.fillStyle = "#3a404a"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 24) { g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, y + 22, w, 2); } }, 4, 3),
    ground: makeTex((g, w, h) => { g.fillStyle = "#6e6250"; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? "rgba(145,128,96,.25)" : "rgba(74,64,50,.3)"; g.fillRect(Math.random() * w, Math.random() * h, 5, 5); } }, 10, 10)
  };

  const worldGroup = new THREE.Group();
  const houseGroup = new THREE.Group();
  const furnGroup = new THREE.Group();
  scene.add(worldGroup); scene.add(houseGroup); houseGroup.add(furnGroup);
  let roomMeshes = {}, miniHits = [];

  function hearthRoomMeta(id) {
    if (!window.HEARTH || !HEARTH.house) return null;
    const h = HEARTH.house();
    for (const F of h.floors) {
      const hit = F.rooms.find((r) => r.id === id);
      if (hit) return hit;
    }
    return null;
  }
  function hearthRecordedDims(id) {
    if (!window.HEARTH || !HEARTH.data) return null;
    const rm = HEARTH.data().rooms.find((r) => r.id === id);
    return rm && rm.w && rm.l ? { w: rm.w, l: rm.l } : null;
  }

  function buildSite() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ map: TEX.ground, roughness: 0.96 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; ground.receiveShadow = true; worldGroup.add(ground);
    const drive = new THREE.Mesh(new THREE.BoxGeometry(19, 0.16, 26), new THREE.MeshStandardMaterial({ color: "#9da4ad", roughness: 0.9 }));
    drive.position.set(-9, -0.02, 22); drive.receiveShadow = true; worldGroup.add(drive);
    const trunkMat = new THREE.MeshStandardMaterial({ color: "#4f3a29", roughness: 0.95 });
    const pineMat = new THREE.MeshStandardMaterial({ color: "#2d4c37", roughness: 0.88 });
    [[34, -8, 1.3], [16, -28, 1.4], [-12, -30, 1.2], [-32, -18, 1.3]].forEach(([x, z, s]) => {
      const g = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * s, 0.85 * s, 8 * s, 7), trunkMat); tr.position.y = 4 * s; g.add(tr);
      [0, 1, 2].forEach((k) => { const c = new THREE.Mesh(new THREE.ConeGeometry((5 - k) * s, 8 * s, 8), pineMat); c.position.y = (9.5 + k * 4.5) * s; g.add(c); });
      g.position.set(x, 0, z); worldGroup.add(g);
    });
  }

  function buildHouse(cfg) {
    while (houseGroup.children.length) houseGroup.remove(houseGroup.children[0]);
    while (furnGroup.children.length) furnGroup.remove(furnGroup.children[0]);
    houseGroup.add(furnGroup);
    roomMeshes = {}; labelsLayer.innerHTML = "";
    const P = cfg.palette;
    const matSiding = trackClip(new THREE.MeshStandardMaterial({ map: TEX.siding, roughness: 0.78, side: THREE.DoubleSide }));
    const matTrim = trackClip(new THREE.MeshStandardMaterial({ color: P.trimBurgundy, roughness: 0.65, side: THREE.DoubleSide }));
    const matRail = trackClip(new THREE.MeshStandardMaterial({ color: P.railWhite, roughness: 0.55 }));
    const matDrywall = trackClip(new THREE.MeshStandardMaterial({ color: P.drywall, roughness: 0.88, side: THREE.DoubleSide }));
    const matRoof = trackClip(new THREE.MeshStandardMaterial({ map: TEX.shingle, roughness: 0.85, side: THREE.DoubleSide }));
    const matGlass = trackClip(new THREE.MeshStandardMaterial({ color: "#9fd4e6", roughness: 0.15, transparent: true, opacity: 0.42 }));
    const matGarage = trackClip(new THREE.MeshStandardMaterial({ color: "#f1f2f4", roughness: 0.55 }));
    const matMetal = trackClip(new THREE.MeshStandardMaterial({ color: "#cfd6df", roughness: 0.3, metalness: 0.8 }));
    const matDeck = trackClip(new THREE.MeshStandardMaterial({ map: TEX.deck, roughness: 0.82 }));
    const matConcrete = trackClip(new THREE.MeshStandardMaterial({ color: P.concrete, roughness: 0.9 }));

    const box = (par, w, h, d, x, y, z, mat, cast = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; par.add(m); return m;
    };

    const lvl = {}; cfg.levels.forEach((L) => { lvl[L.n] = L; });
    cfg.rooms.forEach((r) => {
      const L = lvl[r.floor] || { y: 0, height: 8.5 };
      const cx = r.x + r.w / 2, cz = r.z + r.l / 2;
      const fMat = trackClip(r.placeholder
        ? new THREE.MeshStandardMaterial({ color: "#9fd4e6", transparent: true, opacity: 0.28 })
        : r.type === "outdoor" ? new THREE.MeshStandardMaterial({ map: TEX.deck, roughness: 0.82 })
        : (r.type === "garage" || r.type === "house systems") ? new THREE.MeshStandardMaterial({ color: P.garageFloor, roughness: 0.92 })
        : (r.type === "bathrooms" || r.type === "kitchen" || r.type === "laundry") ? new THREE.MeshStandardMaterial({ map: TEX.tile, roughness: 0.72 })
        : new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.78 }));
      const th = r.type === "outdoor" ? 0.55 : 0.45;
      const floorMesh = box(houseGroup, r.w - 0.12, th, r.l - 0.12, cx, L.y + th / 2, cz, fMat, true);
      floorMesh.userData = { roomId: r.id, floor: r.floor };
      if (r.type !== "outdoor" && r.floor < 3) {
        const wh = L.height - 0.45, wy = L.y + th + wh / 2;
        if (r.x > -17.9) box(houseGroup, 0.32, wh, r.l * 0.62, r.x + 0.16, wy, cz - r.l * 0.14, matDrywall, false);
        if (r.z > -15.9) box(houseGroup, r.w * 0.64, wh, 0.32, cx - r.w * 0.12, wy, r.z + 0.16, matDrywall, false);
      }
      (r.furniture || []).forEach((f) => {
        const fm = box(furnGroup, f.w, f.h, f.d, f.x, L.y + th + f.h / 2, f.z, trackClip(new THREE.MeshStandardMaterial({ color: f.color || "#64748b", roughness: 0.7 })), true);
        fm.userData = { roomId: r.id, floor: r.floor };
      });
      const lbl = document.createElement("button");
      lbl.type = "button"; lbl.className = "h-3d-lbl";
      lbl.addEventListener("click", (e) => { e.stopPropagation(); selectRoom(r.id, true); });
      labelsLayer.appendChild(lbl);
      roomMeshes[r.id] = { room: r, floorMesh, baseColor: fMat.color.clone(), lbl, center: new THREE.Vector3(cx, L.y + 2.2, cz), floorY: L.y };
    });

    // Exterior shell (White T1-11 + Burgundy trim)
    const addWin = (x, y, z, w, h, ry = 0) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
      box(g, w - 0.4, h - 0.4, 0.25, 0, 0, 0, matGlass, false);
      box(g, w + 0.3, 0.35, 0.45, 0, h / 2, 0.12, matTrim, false);
      box(g, w + 0.3, 0.35, 0.45, 0, -h / 2, 0.12, matTrim, false);
      box(g, 0.35, h + 0.3, 0.45, -w / 2, 0, 0.12, matTrim, false);
      box(g, 0.35, h + 0.3, 0.45, w / 2, 0, 0.12, matTrim, false);
      houseGroup.add(g);
    };
    box(houseGroup, 18.2, 26.5, 0.6, -9, 13.25, 10, matSiding);
    box(houseGroup, 0.6, 26.5, 26.2, -18, 13.25, -3, matSiding);
    box(houseGroup, 41.2, 26.5, 0.6, 2.5, 13.25, -16, matSiding);
    box(houseGroup, 0.6, 26.5, 18.2, 23, 13.25, -7, matSiding);
    box(houseGroup, 23.2, 26.5, 0.6, 11.5, 13.25, 2, matSiding);
    box(houseGroup, 0.6, 26.5, 8.2, 0, 13.25, 6, matSiding);
    box(houseGroup, 18.6, 0.48, 0.24, -9, 8.5, 10.32, matTrim, false);
    box(houseGroup, 18.6, 0.48, 0.24, -9, 17.5, 10.32, matTrim, false);
    box(houseGroup, 9.6, 7.2, 0.35, -9, 3.6, 10.22, matGarage);
    box(houseGroup, 10.4, 0.55, 0.5, -9, 7.45, 10.28, matTrim, false);
    box(houseGroup, 0.5, 7.6, 0.5, -14, 3.8, 10.28, matTrim, false);
    box(houseGroup, 0.5, 7.6, 0.5, -4, 3.8, 10.28, matTrim, false);
    addWin(-9, 13.2, 10.3, 6.8, 3.6, 0); addWin(-14.2, 22.8, 10.3, 3.8, 3.1, 0);
    addWin(8.5, 21.4, 2.3, 6.4, 6.8, 0); addWin(17.5, 22.0, 2.3, 4.4, 3.6, 0);
    addWin(11.5, 13.0, 2.3, 4.6, 3.4, 0);

    // Under-deck burgundy posts + 1st-floor white columns + railings + stairs
    [0.6, 8.0, 15.4, 22.4].forEach((px) => { box(houseGroup, 0.65, 8.5, 0.65, px, 4.25, 11.4, matTrim); box(houseGroup, 1.15, 0.55, 1.15, px, 0.28, 11.4, matConcrete); });
    box(houseGroup, 23, 0.85, 0.75, 11.5, 8.2, 11.4, matTrim);
    [0.6, 11.5, 22.4].forEach((px) => box(houseGroup, 0.55, 9, 0.55, px, 13, 11.5, matRail));
    box(houseGroup, 23.2, 0.9, 0.5, 11.5, 17.4, 11.85, matRail);

    const rail = (x1, z1, x2, z2, by, rh = 3.2) => {
      const len = Math.hypot(x2 - x1, z2 - z1), rg = new THREE.Group();
      rg.position.set((x1 + x2) / 2, by, (z1 + z2) / 2); rg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      box(rg, 0.42, 0.24, len, 0, rh, 0, matRail, false);
      box(rg, 0.3, 0.2, len, 0, 0.35, 0, matRail, false);
      for (let pz = -len / 2 + 0.4; pz < len / 2 - 0.3; pz += 0.6) box(rg, 0.14, rh - 0.45, 0.14, 0, rh / 2 + 0.1, pz, matRail, false);
      houseGroup.add(rg);
    };
    rail(4.6, 11.7, 22.6, 11.7, 9.0); rail(22.6, 2.2, 22.6, 11.7, 9.0);
    rail(0.4, 11.7, 22.6, 11.7, 18.0, 3.3); rail(22.6, 2.2, 22.6, 11.7, 18.0, 3.3);
    for (let i = 0; i < 13; i++) { const t = i / 12; box(houseGroup, 0.95, 0.25, 3.2, 1 + t * 8.2, 0.4 + t * 8.3, 10.1, matDeck); }

    // Pitched mountain roof + stainless chimney
    const sF = new THREE.Mesh(new THREE.BoxGeometry(44.5, 0.65, 16.5), matRoof); sF.position.set(2.5, 29.8, 1.5); sF.rotation.x = 0.36; houseGroup.add(sF);
    const sB = new THREE.Mesh(new THREE.BoxGeometry(44.5, 0.65, 15.5), matRoof); sB.position.set(2.5, 29.8, -11.5); sB.rotation.x = -0.36; houseGroup.add(sB);
    box(houseGroup, 44.8, 0.75, 0.45, 2.5, 26.8, 9.4, matTrim, false);
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 9.5, 14), matMetal); chim.position.set(16.5, 32.5, 0.5); houseGroup.add(chim);

    syncLiveHearth();
  }

  function syncLiveHearth() {
    Object.values(roomMeshes).forEach((rm) => {
      const meta = hearthRoomMeta(rm.room.id);
      const dims = hearthRecordedDims(rm.room.id);
      const pct = meta ? meta.pct : null;
      const isSel = selectedRoomId === rm.room.id;
      const dimText = dims ? `${dims.w}×${dims.l}ft` : (rm.room.measured ? `${rm.room.w}×${rm.room.l}ft` : "FV");
      rm.lbl.innerHTML = `${rm.room.name} <small>${pct != null ? pct + "% · " : ""}${dimText}</small>`;
      rm.lbl.classList.toggle("sel", isSel);
      if (isSel) { rm.floorMesh.material.color.set("#f2b879"); rm.floorMesh.material.emissive.set("#3d2812"); }
      else if (showOverlay && pct != null) { rm.floorMesh.material.color.set(pct === 100 ? "#7dffc0" : "#f2b879"); rm.floorMesh.material.emissive.set(pct === 100 ? "#123828" : "#2e1f10"); }
      else { rm.floorMesh.material.color.copy(rm.baseColor); rm.floorMesh.material.emissive.set("#000000"); }
    });
    drawMinimap();
  }

  const cam = {
    target: new THREE.Vector3(2.5, 12, -1), dTarget: new THREE.Vector3(2.5, 12, -1),
    sph: new THREE.Spherical(64, 1.16, 0.48), dSph: new THREE.Spherical(64, 1.16, 0.48),
    walkPos: new THREE.Vector3(12, 23, -4), yaw: 0, pitch: -0.04, walkFloor: 2
  };

  function applyCut(v) {
    document.getElementById("h3d-cut").value = v;
    document.getElementById("h3d-cut-v").textContent = v >= 35.5 ? "Full" : v.toFixed(1) + " ft";
    cutPlane.constant = v >= 35.5 ? 100 : v;
  }
  function setFloor(fl) {
    activeFloor = fl === "all" ? "all" : Number(fl);
    hostCard.querySelectorAll("[data-fl]").forEach((b) => b.classList.toggle("on", String(b.dataset.fl) === String(activeFloor)));
    const L = HOUSE_CONFIG.levels.find((x) => x.n === activeFloor);
    document.getElementById("h3d-mini-title").textContent = (L ? L.name : "2nd Floor") + " Minimap";
    if (L) {
      cam.walkFloor = L.n; cam.walkPos.y = L.y + 5.5;
      if (viewMode === "dollhouse" || viewMode === "plan") { applyCut(L.y + L.cutHeight); cam.dTarget.set(2.5, L.y + 1.5, -2); }
    } else if (viewMode === "exterior") applyCut(36);
    drawMinimap();
  }
  function setMode(m) {
    viewMode = m;
    hostCard.querySelectorAll("[data-m]").forEach((b) => b.classList.toggle("on", b.dataset.m === m));
    const wk = m === "walkthrough";
    document.getElementById("h3d-walk").classList.toggle("open", wk);
    document.getElementById("h3d-joy").classList.toggle("open", wk);
    if (m === "exterior") { applyCut(36); setPreset("reset"); }
    else if (m === "dollhouse") { if (activeFloor === "all") setFloor(2); const L = HOUSE_CONFIG.levels.find((x) => x.n === activeFloor) || HOUSE_CONFIG.levels[2]; applyCut(L.y + L.cutHeight); cam.dSph.set(50, 0.86, 0.42); }
    else if (m === "plan") { if (activeFloor === "all") setFloor(2); const L = HOUSE_CONFIG.levels.find((x) => x.n === activeFloor) || HOUSE_CONFIG.levels[2]; applyCut(L.y + L.cutHeight); cam.dSph.set(56, 0.05, 0.001); }
    else if (wk) { applyCut(36); const rm = roomMeshes[selectedRoomId] || roomMeshes.living; if (rm) { cam.walkFloor = rm.room.floor; cam.walkPos.set(rm.center.x, rm.floorY + 5.5, rm.center.z); } }
  }
  function setPreset(p) {
    if (viewMode === "walkthrough") setMode("exterior");
    cam.dTarget.set(2.5, 12, -1);
    if (p === "front") cam.dSph.set(62, 1.24, 0.08);
    else if (p === "left") cam.dSph.set(64, 1.22, -Math.PI / 2);
    else if (p === "back") cam.dSph.set(64, 1.22, Math.PI);
    else if (p === "right") cam.dSph.set(64, 1.22, Math.PI / 2);
    else if (p === "top") cam.dSph.set(68, 0.08, 0.01);
    else cam.dSph.set(64, 1.16, 0.48);
  }
  function selectRoom(id, notifyHearth, forceMode) {
    selectedRoomId = id;
    const rm = roomMeshes[id]; if (!rm) return;
    setFloor(rm.room.floor);
    if (forceMode) setMode(forceMode);
    else if (viewMode === "exterior") setMode("dollhouse");
    cam.dTarget.copy(rm.center);
    if (viewMode === "dollhouse") cam.dSph.set(30, 0.85, cam.dSph.theta);
    if (viewMode === "walkthrough") cam.walkPos.set(rm.center.x, rm.floorY + 5.5, rm.center.z);
    syncLiveHearth();
    if (notifyHearth && window.HEARTH && HEARTH.inspectRoom) HEARTH.inspectRoom(id, { from3D: true });
  }

  function drawMinimap() {
    const W = miniCanvas.width, H = miniCanvas.height;
    miniCtx.clearRect(0, 0, W, H);
    const fl = activeFloor === "all" ? 2 : activeFloor;
    const rooms = HOUSE_CONFIG.rooms.filter((r) => r.floor === fl);
    miniHits = [];
    const minX = -25, maxX = 24, minZ = -17, maxZ = 13;
    const sc = Math.min((W - 10) / (maxX - minX), (H - 10) / (maxZ - minZ));
    const ox = (W - (maxX - minX) * sc) / 2, oy = (H - (maxZ - minZ) * sc) / 2;
    rooms.forEach((r) => {
      const rx = ox + (r.x - minX) * sc, ry = oy + (r.z - minZ) * sc, rw = r.w * sc, rh = r.l * sc;
      const sel = selectedRoomId === r.id;
      miniCtx.fillStyle = sel ? "rgba(242,184,121,.4)" : (r.type === "outdoor" ? "rgba(201,138,74,.24)" : "rgba(159,212,230,.12)");
      miniCtx.fillRect(rx, ry, rw, rh);
      miniCtx.strokeStyle = sel ? "#f2b879" : "rgba(159,212,230,.45)";
      miniCtx.strokeRect(rx, ry, rw, rh);
      miniHits.push({ id: r.id, x: rx, y: ry, w: rw, h: rh });
    });
  }

  // Events
  hostCard.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.m)));
  hostCard.querySelectorAll("[data-fl]").forEach((b) => b.addEventListener("click", () => setFloor(b.dataset.fl)));
  hostCard.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => setPreset(b.dataset.p)));
  document.getElementById("h3d-cut").addEventListener("input", (e) => applyCut(parseFloat(e.target.value)));
  const updateSun = (hr) => {
    const h = Math.floor(hr), m = Math.round((hr - h) * 60);
    document.getElementById("h3d-sun-v").textContent = `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
    const t = (hr - 6) / 14, el = Math.sin(t * Math.PI) * 1.15 + 0.15, az = (t - 0.5) * Math.PI * 1.35;
    sunLight.position.set(Math.sin(az) * Math.cos(el) * 68, Math.sin(el) * 68, Math.cos(az) * Math.cos(el) * 68);
  };
  document.getElementById("h3d-sun").addEventListener("input", (e) => updateSun(parseFloat(e.target.value)));
  document.getElementById("h3d-lbl-t").addEventListener("click", (e) => { showLabels = !showLabels; e.target.classList.toggle("sub-on", showLabels); labelsLayer.style.display = showLabels ? "block" : "none"; });
  document.getElementById("h3d-fur-t").addEventListener("click", (e) => { showFurniture = !showFurniture; e.target.classList.toggle("sub-on", showFurniture); furnGroup.visible = showFurniture; });
  document.getElementById("h3d-ov-t").addEventListener("click", (e) => { showOverlay = !showOverlay; e.target.classList.toggle("sub-on", showOverlay); syncLiveHearth(); });
  document.getElementById("h3d-spin-t").addEventListener("click", (e) => { autoRotate = !autoRotate; e.target.classList.toggle("sub-on", autoRotate); });
  document.getElementById("h3d-png").addEventListener("click", () => { renderer.render(scene, camera); const a = document.createElement("a"); a.href = renderer.domElement.toDataURL("image/png"); a.download = "hearth-3d.png"; a.click(); });
  document.getElementById("h3d-exp").addEventListener("click", () => { if (window.PK && PK.download) PK.download("house-config.json", HOUSE_CONFIG); });
  document.getElementById("h3d-wup").addEventListener("click", () => setFloor(Math.min(3, cam.walkFloor + 1)));
  document.getElementById("h3d-wdown").addEventListener("click", () => setFloor(Math.max(0, cam.walkFloor - 1)));
  document.getElementById("h3d-wexit").addEventListener("click", () => setMode("exterior"));
  miniCanvas.addEventListener("click", (e) => {
    const r = miniCanvas.getBoundingClientRect(), mx = (e.clientX - r.left) * (miniCanvas.width / r.width), my = (e.clientY - r.top) * (miniCanvas.height / r.height);
    const hit = miniHits.find((h) => mx >= h.x && mx <= h.x + h.w && my >= h.y && my <= h.y + h.h);
    if (hit) selectRoom(hit.id, true);
  });

  // Pointer orbit/pan/raycast & walkthrough keys
  let down = false, btn = 0, lx = 0, ly = 0, dist = 0;
  const rc = new THREE.Raycaster(), ndc = new THREE.Vector2(), keys = {};
  host.addEventListener("pointerdown", (e) => { down = true; btn = e.button; lx = e.clientX; ly = e.clientY; dist = 0; host.setPointerCapture(e.pointerId); });
  host.addEventListener("pointermove", (e) => {
    if (!down) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; dist += Math.hypot(dx, dy);
    if (viewMode === "walkthrough") { cam.yaw -= dx * 0.0045; cam.pitch = Math.max(-1, Math.min(1, cam.pitch - dy * 0.004)); return; }
    if (btn === 2 || e.shiftKey) {
      const ps = cam.dSph.radius * 0.0016, fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
      const rgt = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
      cam.dTarget.addScaledVector(rgt, -dx * ps); cam.dTarget.addScaledVector(fwd, dy * ps);
    } else {
      cam.dSph.theta -= dx * 0.007; cam.dSph.phi = Math.max(0.05, Math.min(1.48, cam.dSph.phi - dy * 0.007));
    }
  });
  host.addEventListener("pointerup", (e) => {
    if (down && dist < 6 && viewMode !== "walkthrough") {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1; ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      rc.setFromCamera(ndc, camera);
      const hits = rc.intersectObjects(Object.values(roomMeshes).filter((m) => activeFloor === "all" || m.room.floor === activeFloor).map((m) => m.floorMesh));
      if (hits.length && hits[0].object.userData.roomId) selectRoom(hits[0].object.userData.roomId, true);
    }
    down = false;
  });
  host.addEventListener("contextmenu", (e) => e.preventDefault());
  host.addEventListener("wheel", (e) => { e.preventDefault(); if (viewMode !== "walkthrough") cam.dSph.radius = Math.max(14, Math.min(140, cam.dSph.radius * (1 + Math.sign(e.deltaY) * 0.09))); }, { passive: false });
  window.addEventListener("keydown", (e) => { if (!["INPUT", "TEXTAREA", "SELECT"].includes((e.target || {}).tagName)) keys[e.key.toLowerCase()] = true; });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

  // Expose two-way hook for app.js & subscribe to live store updates
  if (window.HEARTH) window.HEARTH.focusRoom3D = (id, mode) => selectRoom(id, false, mode);
  window.addEventListener("pk:store", () => syncLiveHearth());

  const resize = () => {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
  };
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(host);
  window.addEventListener("resize", resize);

  const pv = new THREE.Vector3();
  let prev = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (viewMode === "walkthrough") {
      const sp = (keys.shift ? 18 : 9.5) * dt;
      const mf = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
      const mr = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
      cam.walkPos.x = Math.max(-23, Math.min(24, cam.walkPos.x + (-Math.sin(cam.yaw) * mf + Math.cos(cam.yaw) * mr) * sp));
      cam.walkPos.z = Math.max(-16, Math.min(13, cam.walkPos.z + (-Math.cos(cam.yaw) * mf - Math.sin(cam.yaw) * mr) * sp));
      camera.position.copy(cam.walkPos);
      camera.lookAt(cam.walkPos.x - Math.sin(cam.yaw) * Math.cos(cam.pitch), cam.walkPos.y + Math.sin(cam.pitch), cam.walkPos.z - Math.cos(cam.yaw) * Math.cos(cam.pitch));
    } else {
      if (autoRotate && !down) cam.dSph.theta += dt * 0.25;
      cam.target.lerp(cam.dTarget, 0.12);
      cam.sph.radius += (cam.dSph.radius - cam.sph.radius) * 0.12;
      cam.sph.phi += (cam.dSph.phi - cam.sph.phi) * 0.12;
      cam.sph.theta += (cam.dSph.theta - cam.sph.theta) * 0.12;
      camera.position.copy(cam.target).add(new THREE.Vector3().setFromSpherical(cam.sph));
      camera.lookAt(cam.target);
    }
    renderer.render(scene, camera);
    if (showLabels) {
      const w = host.clientWidth, h = host.clientHeight;
      Object.values(roomMeshes).forEach((rm) => {
        const vis = (activeFloor === "all" && viewMode === "exterior") ? (rm.room.floor === 2 || rm.room.id === "garage" || rm.room.id === "deck1") : (activeFloor === "all" || rm.room.floor === activeFloor);
        if (!vis || viewMode === "walkthrough") { rm.lbl.style.display = "none"; return; }
        pv.copy(rm.center).project(camera);
        if (pv.z > 1) { rm.lbl.style.display = "none"; return; }
        rm.lbl.style.display = "flex";
        rm.lbl.style.left = (pv.x * 0.5 + 0.5) * w + "px";
        rm.lbl.style.top = (-pv.y * 0.5 + 0.5) * h + "px";
      });
    }
  }

  buildSite();
  fetch("./data/house-config.json").then((r) => (r.ok ? r.json() : FALLBACK_CONFIG)).catch(() => FALLBACK_CONFIG).then((cfg) => {
    HOUSE_CONFIG = cfg;
    buildHouse(HOUSE_CONFIG);
    updateSun(14.5);
    resize();
    requestAnimationFrame(tick);
  });
})();
