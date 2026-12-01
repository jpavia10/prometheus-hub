/* Hephaestus Hearth — Native 3D House Viewer (v3.1 True Appraisal Layout, 2026-11-30)
   Grounded in Oct 2024 Appraisal Floorplan Sketch (36x32 ft, 2,304 sq ft living + 240 sq ft garage),
   Bear Windows measured schedule, Rev 7 23x10 ft deck drawings, and 2024 Drive exterior photos. */
(function () {
  "use strict";
  const hostCard = document.getElementById("h-3d-host");
  if (!hostCard) return;

  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&](still|lite)=1\b/.test(location.search);
  if (STILL || typeof window.THREE === "undefined") {
    hostCard.innerHTML = '<p class="kicker">3D House Viewer</p><p class="sub">Running in lightweight/2D mode (WebGL unavailable or lite/still flag active). Use the 2D section above and room cards below.</p>';
    return;
  }

  const FALLBACK_CONFIG = {"meta": {"project": "Hephaestus Hearth \u2014 Frazier Park Residence (True Appraisal Layout)", "pillar": "pillars/hearth/", "units": "ft", "northAngleDeg": 0, "revision": "2026-11-30-v2", "certifiedFootprint": "36x32 ft (2,304 sq ft living + 240 sq ft built-in garage per Oct 2024 Appraisal Sketch)", "disclaimer": "Exterior envelope (36x32 ft), level areas (144 / 1,008 / 1,152 ft\u00b2), 12x20 garage, 12x12 mudroom, 23x10 2nd-floor deck (Rev 7), and window/door openings (Bear Windows contract) are grounded in verified records. Individual interior partition lengths remain conceptual (FV) until tape-measured."}, "palette": {"siding": "#ecebe7", "trimBurgundy": "#6e242a", "deckWood": "#b4875e", "railWhite": "#f2f1ed", "roofShingle": "#383d46", "concrete": "#9ca2aa", "drywall": "#dde2ea", "hardwood": "#9e7752", "tile": "#7f8c9b", "garageFloor": "#6d747e"}, "levels": [{"n": 0, "id": "ground", "name": "Ground level", "sub": "garage 240 ft\u00b2 \u00b7 mudroom 144 ft\u00b2 \u00b7 crawlspace", "y": 0, "height": 8.5, "cutHeight": 5.2}, {"n": 1, "id": "first", "name": "First floor", "sub": "L-shaped 1,008 ft\u00b2 \u00b7 office, studio, guest, laundry, deck", "y": 8.5, "height": 9.0, "cutHeight": 5.2}, {"n": 2, "id": "second", "name": "Second floor", "sub": "36\u00d732 ft (1,152 ft\u00b2) \u00b7 kitchen, living, master, Violet", "y": 17.5, "height": 9.0, "cutHeight": 5.2}, {"n": 3, "id": "top", "name": "Top (Attic)", "sub": "unfinished attic under 36\u00d732 ft roof", "y": 26.5, "height": 6.5, "cutHeight": 4.5}], "rooms": [{"id": "garage", "name": "Garage", "floor": 0, "type": "garage", "x": -18, "z": -4, "w": 12, "l": 20, "measured": true, "finish": "Concrete slab \u00b7 240 ft\u00b2 (Appraisal)", "notes": "Verified 12\u00d720 ft built-in 1-car garage; white sectional door with burgundy trim, workbench, vault & motorcycle gear.", "furniture": [{"kind": "car", "x": -12.0, "z": 5.5, "w": 6.0, "h": 4.8, "d": 13.5, "color": "#2d3a4b"}, {"kind": "bench", "x": -16.4, "z": 1.0, "w": 2.2, "h": 3.0, "d": 6.5, "color": "#5c4a38"}, {"kind": "safe", "x": -16.4, "z": -2.5, "w": 2.4, "h": 5.0, "d": 2.2, "color": "#252b34"}]}, {"id": "mudroom", "name": "Mudroom", "floor": 0, "type": "living areas", "x": -18, "z": -16, "w": 12, "l": 12, "measured": true, "finish": "Utility tile \u00b7 144 ft\u00b2 (Appraisal)", "notes": "Verified 12\u00d712 ft rear-left garage entry with interior staircase rising along right wall, 46.5\u00d746.5\" window & utility fridge.", "furniture": [{"kind": "fridge", "x": -7.8, "z": -10.5, "w": 2.6, "h": 5.8, "d": 2.5, "color": "#e5e9f0"}, {"kind": "bench", "x": -15.6, "z": -13.5, "w": 3.5, "h": 1.6, "d": 1.8, "color": "#7a5c42"}]}, {"id": "crawlspace", "name": "Crawlspace", "floor": 0, "type": "house systems", "x": -6, "z": -16, "w": 24, "l": 22, "measured": false, "finish": "Sub-grade / gravel", "notes": "Under-house mechanical & plumbing bay beneath right 24' wing.", "furniture": [{"kind": "hvac", "x": 1.5, "z": -11.5, "w": 3.0, "h": 4.2, "d": 2.5, "color": "#525d6b"}]}, {"id": "deck1", "name": "Large deck (1st)", "floor": 1, "type": "outdoor", "x": -5, "z": 16, "w": 23, "l": 10, "measured": false, "finish": "Wood decking \u00b7 white rail", "notes": "Covered 23' front deck below 2nd-floor deck; leads to front-center entrance; detached left-side exterior wooden stairs.", "furniture": [{"kind": "patioTable", "x": 9.5, "z": 21.0, "w": 4.2, "h": 2.4, "d": 2.6, "color": "#6e523b"}]}, {"id": "office", "name": "Office", "floor": 1, "type": "living areas", "x": -18, "z": -4, "w": 12, "l": 20, "measured": true, "finish": "Hardwood \u00b7 240 ft\u00b2 wing (Appraisal)", "notes": "Front-left 12\u00d720 ft wing above garage; wide 70.5\u00d730.5\" front window, mirrored wall, dual workstation (45\" LG OLED + 32\" Omen).", "furniture": [{"kind": "desk", "x": -12.0, "z": 13.5, "w": 6.0, "h": 2.5, "d": 2.5, "color": "#3d332c"}, {"kind": "monitor", "x": -12.0, "z": 14.2, "w": 3.6, "h": 1.4, "d": 0.3, "color": "#151c29"}, {"kind": "chair", "x": -12.0, "z": 11.2, "w": 2.0, "h": 3.2, "d": 2.0, "color": "#273142"}, {"kind": "desk", "x": -8.0, "z": 4.0, "w": 2.4, "h": 2.5, "d": 5.2, "color": "#3d332c"}]}, {"id": "foyer", "name": "Foyer and hallway", "floor": 1, "type": "living areas", "x": -6, "z": 4, "w": 12, "l": 12, "measured": false, "finish": "Hardwood / tile", "notes": "Main front entrance off 1st-floor deck, hall & under-stairs storage.", "furniture": [{"kind": "console", "x": -4.2, "z": 9.5, "w": 1.5, "h": 2.6, "d": 3.8, "color": "#614734"}]}, {"id": "guest-bed", "name": "Guest bedroom", "floor": 1, "type": "bedrooms", "x": 6, "z": 4, "w": 12, "l": 12, "measured": false, "finish": "Hardwood", "notes": "Front-right bedroom off foyer (46.5\u00d746.5\" window, mirrored bypass closet).", "furniture": [{"kind": "bed", "x": 12.2, "z": 9.5, "w": 5.2, "h": 2.0, "d": 6.5, "color": "#5b6d85"}]}, {"id": "guest-bath", "name": "Guest bathroom", "floor": 1, "type": "bathrooms", "x": 6, "z": -4, "w": 12, "l": 8, "measured": false, "finish": "Tile", "notes": "Middle-right full bath (22.5\u00d722.75\" frosted window, vanity & tub/shower).", "furniture": [{"kind": "vanity", "x": 9.5, "z": -2.8, "w": 4.2, "h": 2.8, "d": 1.8, "color": "#d5dce6"}, {"kind": "tub", "x": 15.8, "z": 0.0, "w": 2.8, "h": 1.6, "d": 5.0, "color": "#edf2f7"}]}, {"id": "studio", "name": "Studio", "floor": 1, "type": "living areas", "x": 6, "z": -16, "w": 12, "l": 12, "measured": false, "finish": "Hardwood", "notes": "Rear-right room (46.5\u00d746.5\" window, studio desk & shelving).", "furniture": [{"kind": "desk", "x": 12.0, "z": -13.5, "w": 6.0, "h": 2.5, "d": 2.4, "color": "#4d3e32"}, {"kind": "shelf", "x": 16.8, "z": -8.5, "w": 1.4, "h": 6.0, "d": 5.0, "color": "#3a414f"}]}, {"id": "laundry", "name": "Laundry room", "floor": 1, "type": "laundry", "x": -6, "z": -16, "w": 12, "l": 20, "measured": false, "finish": "Tile \u00b7 oak cabinets", "notes": "Rear-center staircase & laundry alcove (washer, dryer & oak upper cabinets).", "furniture": [{"kind": "washer", "x": -4.0, "z": -14.2, "w": 2.4, "h": 3.2, "d": 2.4, "color": "#e5eaf2"}, {"kind": "washer", "x": -1.2, "z": -14.2, "w": 2.4, "h": 3.2, "d": 2.4, "color": "#e5eaf2"}]}, {"id": "deck2", "name": "Large deck (2nd)", "floor": 2, "type": "outdoor", "x": -5, "z": 16, "w": 23, "l": 10, "measured": true, "finish": "2\u00d76\u00d712 staggered \u00b7 230 ft\u00b2 (Rev 7)", "notes": "Verified Rev 7: 23'-0\" \u00d7 10'-0\", 21 courses, 4\u00d76 posts P1/P2/P4/P5, 29\" 2\u00d74 balusters, cap rails; 70\u00d779\" sliding glass door off Living Room.", "furniture": [{"kind": "grill", "x": 15.2, "z": 17.8, "w": 3.2, "h": 3.4, "d": 1.8, "color": "#2c333f"}, {"kind": "patioTable", "x": 5.5, "z": 21.2, "w": 5.2, "h": 2.4, "d": 3.0, "color": "#72553c"}]}, {"id": "kitchen", "name": "Kitchen", "floor": 2, "type": "kitchen", "x": -18, "z": 2, "w": 14, "l": 14, "measured": false, "finish": "Tile / overhauled counters", "notes": "Front-left per Appraisal Sketch: U-shaped counter, corner undermount sink under 2\u00d7 34.5\" corner windows + 70.25\u00d746.5\" window, commercial faucet, GE microwave & dishwasher.", "furniture": [{"kind": "counter", "x": -16.8, "z": 9.0, "w": 2.2, "h": 3.0, "d": 12.0, "color": "#d5dce6"}, {"kind": "counter", "x": -11.2, "z": 14.8, "w": 11.0, "h": 3.0, "d": 2.2, "color": "#d5dce6"}, {"kind": "counter", "x": -10.5, "z": 4.2, "w": 8.5, "h": 3.0, "d": 2.2, "color": "#4e5b6e"}, {"kind": "fridge", "x": -6.0, "z": 13.8, "w": 2.8, "h": 6.0, "d": 2.6, "color": "#aeb8c7"}]}, {"id": "living", "name": "Living room", "floor": 2, "type": "living areas", "x": -4, "z": 0, "w": 22, "l": 16, "measured": false, "finish": "Hardwood", "notes": "Front-right per Appraisal Sketch: diagonal stone corner fireplace with stained mantle, 70\u00d779\" sliding glass door to 2nd-floor deck, dining & lounge area.", "furniture": [{"kind": "fireplace", "x": 15.6, "z": 13.8, "w": 4.6, "h": 7.6, "d": 2.4, "color": "#6b6760"}, {"kind": "sofa", "x": 8.5, "z": 5.5, "w": 8.2, "h": 2.6, "d": 3.2, "color": "#445368"}, {"kind": "coffeeTable", "x": 8.5, "z": 9.5, "w": 4.2, "h": 1.4, "d": 2.2, "color": "#6c4e35"}, {"kind": "diningTable", "x": 0.5, "z": 4.5, "w": 5.5, "h": 2.5, "d": 3.4, "color": "#7c5b3e"}]}, {"id": "violet-room", "name": "Violet's room", "floor": 2, "type": "bedrooms", "x": -18, "z": -16, "w": 12, "l": 18, "measured": false, "finish": "Hardwood", "notes": "Rear-left bedroom per Appraisal Sketch; 46.5\u00d746.75\" window, 30\" 6-panel door & mirrored closet.", "furniture": [{"kind": "bed", "x": -12.2, "z": -9.5, "w": 4.2, "h": 2.0, "d": 6.2, "color": "#8c6ea8"}, {"kind": "dresser", "x": -16.8, "z": -3.5, "w": 1.8, "h": 3.2, "d": 4.0, "color": "#c9cfd8"}]}, {"id": "violet-bath", "name": "Violet's bathroom", "floor": 2, "type": "bathrooms", "x": -6, "z": -16, "w": 8, "l": 10, "measured": false, "finish": "Tile", "notes": "Rear-center-left bath per Appraisal Sketch; Johnson 1500 soft-close pocket door upgrade.", "furniture": [{"kind": "vanity", "x": -2.0, "z": -14.8, "w": 3.8, "h": 2.8, "d": 1.8, "color": "#d5dce6"}, {"kind": "tub", "x": -4.4, "z": -9.5, "w": 2.6, "h": 1.6, "d": 4.6, "color": "#edf2f7"}]}, {"id": "master-bath", "name": "Master bathroom", "floor": 2, "type": "bathrooms", "x": 2, "z": -16, "w": 6, "l": 10, "measured": false, "finish": "Tile", "notes": "Rear-center-right bath per Appraisal Sketch (34.5\u00d734.5\" frosted window).", "furniture": [{"kind": "vanity", "x": 5.0, "z": -14.8, "w": 4.4, "h": 2.8, "d": 1.8, "color": "#d5dce6"}]}, {"id": "master-bed", "name": "Master bedroom", "floor": 2, "type": "bedrooms", "x": 8, "z": -16, "w": 10, "l": 16, "measured": false, "finish": "Hardwood", "notes": "Rear-right bedroom per Appraisal Sketch: 46.5\u00d722.5\" high window + 57.75\u00d778.5\" sliding glass door opening to side balcony.", "furniture": [{"kind": "bed", "x": 12.8, "z": -9.5, "w": 6.0, "h": 2.1, "d": 6.8, "color": "#4d617a"}, {"kind": "dresser", "x": 9.4, "z": -2.8, "w": 1.8, "h": 3.2, "d": 4.2, "color": "#684d39"}]}, {"id": "master-deck", "name": "Master bedroom deck", "floor": 2, "type": "outdoor", "x": 18, "z": -12, "w": 6, "l": 8, "measured": false, "placeholder": true, "finish": "Planned side balcony (Phase 5 \u00b7 FV)", "notes": "Side balcony off Master Bedroom 57.75\u00d778.5\" sliding door (Rev 7 sheet A6.0).", "furniture": []}, {"id": "attic", "name": "Attic", "floor": 3, "type": "storage", "x": -18, "z": -16, "w": 36, "l": 32, "measured": true, "finish": "Unfinished framing \u00b7 36\u00d732 ft envelope", "notes": "Unfinished attic under gently sloped 36\u00d732 ft mountain roof.", "furniture": []}]};
  let HOUSE_CONFIG = JSON.parse(JSON.stringify(FALLBACK_CONFIG));
  let activeFloor = "all", viewMode = "exterior", selectedRoomId = null;
  let showLabels = true, showFurniture = true, showOverlay = false, autoRotate = false;

  hostCard.innerHTML = `
    <div class="h-3d-head">
      <div>
        <p class="kicker" style="margin:0">Interactive 3D House · 36×32 ft Certified Footprint</p>
        <p class="sub" style="margin:2px 0 0">2,304 sq ft living + 240 sq ft garage (Oct 2024 Appraisal) · 23×10 ft Rev 7 deck · 19 Hearth rooms synced live.</p>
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
        <small id="h3d-mini-title">2nd Floor (36×32 ft)</small>
        <canvas class="h-3d-mini" id="h3d-mini" width="174" height="106"></canvas>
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
    <p class="h-3d-note">Click any room in 3D or on the minimap to open its Hearth inspector. Envelope (36×32 ft), Garage (12×20 ft), Mudroom (12×12 ft), 1st-floor left wing (12×20 ft) &amp; 2nd-floor deck (23×10 ft) verified from Appraisal Sketch &amp; Rev 7.</p>
  `;

  const host = document.getElementById("h3d-canvas");
  const labelsLayer = document.getElementById("h3d-labels");
  const miniCanvas = document.getElementById("h3d-mini");
  const miniCtx = miniCanvas.getContext("2d");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b1324");
  scene.fog = new THREE.FogExp2("#0b1324", 0.0048);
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
  const sc = 48;
  Object.assign(sunLight.shadow.camera, { near: 5, far: 160, left: -sc, right: sc, top: sc, bottom: -sc });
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
    for (const F of HEARTH.house().floors) {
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
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: TEX.ground, roughness: 0.96 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; ground.receiveShadow = true; worldGroup.add(ground);
    // Concrete driveway aligned directly in front of the 12'-wide built-in garage (x: -18..-6, z: +16..+40)
    const drive = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.16, 26), new THREE.MeshStandardMaterial({ color: "#9da4ad", roughness: 0.9 }));
    drive.position.set(-12, -0.02, 29); drive.receiveShadow = true; worldGroup.add(drive);
    const trunkMat = new THREE.MeshStandardMaterial({ color: "#4f3a29", roughness: 0.95 });
    const pineMat = new THREE.MeshStandardMaterial({ color: "#2d4c37", roughness: 0.88 });
    [[30, -8, 1.3], [14, -30, 1.4], [-14, -30, 1.2], [-30, -10, 1.3]].forEach(([x, z, s]) => {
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
        if (f.kind === "fireplace") {
          fm.rotation.y = -Math.PI / 4; // Diagonal stone corner fireplace per Appraisal photo!
          const mantle = box(furnGroup, f.w + 0.7, 0.38, 0.9, f.x - 0.35, L.y + th + 4.3, f.z - 0.35, trackClip(new THREE.MeshStandardMaterial({ color: "#7c4f2b", roughness: 0.6 })), true);
          mantle.rotation.y = -Math.PI / 4;
        }
        fm.userData = { roomId: r.id, floor: r.floor };
      });
      const lbl = document.createElement("button");
      lbl.type = "button"; lbl.className = "h-3d-lbl";
      lbl.addEventListener("click", (e) => { e.stopPropagation(); selectRoom(r.id, true); });
      labelsLayer.appendChild(lbl);
      roomMeshes[r.id] = { room: r, floorMesh, baseColor: fMat.color.clone(), lbl, center: new THREE.Vector3(cx, L.y + 2.2, cz), floorY: L.y };
    });

    // Exterior shell: Certified 36x32 ft box (x: -18..+18, z: -16..+16)
    const addWin = (x, y, z, w, h, ry = 0) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
      box(g, w - 0.4, h - 0.4, 0.25, 0, 0, 0, matGlass, false);
      box(g, w + 0.3, 0.35, 0.45, 0, h / 2, 0.12, matTrim, false);
      box(g, w + 0.3, 0.35, 0.45, 0, -h / 2, 0.12, matTrim, false);
      box(g, 0.35, h + 0.3, 0.45, -w / 2, 0, 0.12, matTrim, false);
      box(g, 0.35, h + 0.3, 0.45, w / 2, 0, 0.12, matTrim, false);
      houseGroup.add(g);
    };
    box(houseGroup, 36.2, 26.5, 0.6, 0, 13.25, 16, matSiding);       // Front wall (z=+16)
    box(houseGroup, 36.2, 26.5, 0.6, 0, 13.25, -16, matSiding);      // Rear wall (z=-16)
    box(houseGroup, 0.6, 26.5, 32.2, -18, 13.25, 0, matSiding);      // Left wall (x=-18)
    box(houseGroup, 0.6, 26.5, 32.2, 18, 13.25, 0, matSiding);       // Right wall (x=+18)

    // Burgundy belly-band & corner trim (exact match to 20241102_100641.jpg)
    box(houseGroup, 12.6, 0.48, 0.24, -12, 8.5, 16.32, matTrim, false);
    box(houseGroup, 12.6, 0.48, 0.24, -12, 17.5, 16.32, matTrim, false);
    [[-18.1, 16.1], [18.1, 16.1], [18.1, -16.1], [-18.1, -16.1]].forEach(([cx, cz]) => box(houseGroup, 0.42, 26.5, 0.42, cx, 13.25, cz, matTrim, false));

    // Built-in 1-car garage door on Ground Left Front (x: -18..-6, z=+16)
    box(houseGroup, 9.2, 7.2, 0.35, -12, 3.6, 16.22, matGarage);
    box(houseGroup, 10.0, 0.55, 0.5, -12, 7.45, 16.28, matTrim, false);
    box(houseGroup, 0.5, 7.6, 0.5, -16.8, 3.8, 16.28, matTrim, false);
    box(houseGroup, 0.5, 7.6, 0.5, -7.2, 3.8, 16.28, matTrim, false);

    // Measured Bear Windows openings
    addWin(-12.0, 13.2, 16.3, 5.9, 2.6, 0);          // 1st-floor Office front window (70.5x30.5")
    addWin(-14.5, 22.8, 16.3, 2.9, 2.9, 0);          // 2nd-floor Kitchen corner window (34.5x34.5")
    addWin(-18.3, 22.8, 12.5, 2.9, 2.9, -Math.PI/2); // 2nd-floor Kitchen side corner window (34.5x34.5")
    addWin(6.0, 21.4, 16.3, 5.85, 6.6, 0);           // 2nd-floor Living Room slider to deck2 (70x79")
    addWin(0.0, 12.1, 16.3, 3.0, 6.6, 0);            // 1st-floor Entrance door off deck1
    addWin(11.5, 13.0, 16.3, 3.9, 3.9, 0);           // 1st-floor Guest Bed front window (46.5x46.5")
    addWin(18.3, 21.5, -8.0, 4.8, 6.55, Math.PI/2);  // 2nd-floor Master slider to side deck (57.75x78.5")
    addWin(13.0, 23.2, -16.3, 3.9, 1.9, Math.PI);    // 2nd-floor Master high rear window (46.5x22.5")
    addWin(-12.0, 22.0, -16.3, 3.9, 3.9, Math.PI);   // 2nd-floor Violet's room rear window (46.5x46.75")

    // Stacked 23x10 ft Front Decks (x: -5..+18, z: +16..+26) + Burgundy Under-Deck Posts + Detached Left Stairs
    [-4.4, 3.0, 10.4, 17.4].forEach((px) => { box(houseGroup, 0.65, 8.5, 0.65, px, 4.25, 25.4, matTrim); box(houseGroup, 1.15, 0.55, 1.15, px, 0.28, 25.4, matConcrete); });
    box(houseGroup, 23, 0.85, 0.75, 6.5, 8.2, 25.4, matTrim);
    [-4.4, 6.5, 17.4].forEach((px) => box(houseGroup, 0.55, 9, 0.55, px, 13, 25.5, matRail));
    box(houseGroup, 23.2, 0.9, 0.5, 6.5, 17.4, 25.85, matRail);

    const rail = (x1, z1, x2, z2, by, rh = 3.2) => {
      const len = Math.hypot(x2 - x1, z2 - z1), rg = new THREE.Group();
      rg.position.set((x1 + x2) / 2, by, (z1 + z2) / 2); rg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      box(rg, 0.42, 0.24, len, 0, rh, 0, matRail, false);
      box(rg, 0.3, 0.2, len, 0, 0.35, 0, matRail, false);
      for (let pz = -len / 2 + 0.4; pz < len / 2 - 0.3; pz += 0.6) box(rg, 0.14, rh - 0.45, 0.14, 0, rh / 2 + 0.1, pz, matRail, false);
      houseGroup.add(rg);
    };
    rail(-0.4, 25.7, 17.6, 25.7, 9.0); rail(17.6, 16.2, 17.6, 25.7, 9.0);
    rail(-4.6, 25.7, 17.6, 25.7, 18.0, 3.3); rail(17.6, 16.2, 17.6, 25.7, 18.0, 3.3);
    for (let i = 0; i < 13; i++) { const t = i / 12; box(houseGroup, 0.95, 0.25, 3.2, -4.4 + t * 8.2, 0.4 + t * 8.3, 24.1, matDeck); }

    // Gently sloped mountain roof over 36x32 ft house + stainless chimney pipe above front-right corner fireplace!
    const roof = new THREE.Mesh(new THREE.BoxGeometry(39.5, 0.75, 36.0), matRoof);
    roof.position.set(0, 29.2, 0); roof.rotation.z = -0.10; roof.castShadow = true; houseGroup.add(roof);
    box(houseGroup, 39.8, 0.8, 0.45, 0, 27.6, 18.0, matTrim, false);
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 9.5, 14), matMetal); chim.position.set(15.6, 32.5, 13.8); houseGroup.add(chim);

    syncLiveHearth();
  }

  function syncLiveHearth() {
    Object.values(roomMeshes).forEach((rm) => {
      const meta = hearthRoomMeta(rm.room.id), dims = hearthRecordedDims(rm.room.id);
      const pct = meta ? meta.pct : null, isSel = selectedRoomId === rm.room.id;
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
    target: new THREE.Vector3(0, 12, 3), dTarget: new THREE.Vector3(0, 12, 3),
    sph: new THREE.Spherical(68, 1.16, 0.46), dSph: new THREE.Spherical(68, 1.16, 0.46),
    walkPos: new THREE.Vector3(6, 23, 8), yaw: 0, pitch: -0.04, walkFloor: 2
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
      if (viewMode === "dollhouse" || viewMode === "plan") { applyCut(L.y + L.cutHeight); cam.dTarget.set(0, L.y + 1.5, 2); }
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
    else if (m === "dollhouse") { if (activeFloor === "all") setFloor(2); const L = HOUSE_CONFIG.levels.find((x) => x.n === activeFloor) || HOUSE_CONFIG.levels[2]; applyCut(L.y + L.cutHeight); cam.dSph.set(54, 0.86, 0.42); }
    else if (m === "plan") { if (activeFloor === "all") setFloor(2); const L = HOUSE_CONFIG.levels.find((x) => x.n === activeFloor) || HOUSE_CONFIG.levels[2]; applyCut(L.y + L.cutHeight); cam.dSph.set(62, 0.05, 0.001); }
    else if (wk) { applyCut(36); const rm = roomMeshes[selectedRoomId] || roomMeshes.living; if (rm) { cam.walkFloor = rm.room.floor; cam.walkPos.set(rm.center.x, rm.floorY + 5.5, rm.center.z); } }
  }
  function setPreset(p) {
    if (viewMode === "walkthrough") setMode("exterior");
    cam.dTarget.set(0, 12, 3);
    if (p === "front") cam.dSph.set(66, 1.24, 0.08);
    else if (p === "left") cam.dSph.set(68, 1.22, -Math.PI / 2);
    else if (p === "back") cam.dSph.set(68, 1.22, Math.PI);
    else if (p === "right") cam.dSph.set(68, 1.22, Math.PI / 2);
    else if (p === "top") cam.dSph.set(72, 0.08, 0.01);
    else cam.dSph.set(68, 1.16, 0.46);
  }
  function selectRoom(id, notifyHearth, forceMode) {
    selectedRoomId = id;
    const rm = roomMeshes[id]; if (!rm) return;
    setFloor(rm.room.floor);
    if (forceMode) setMode(forceMode);
    else if (viewMode === "exterior") setMode("dollhouse");
    cam.dTarget.copy(rm.center);
    if (viewMode === "dollhouse") cam.dSph.set(32, 0.85, cam.dSph.theta);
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
    const minX = -20, maxX = 25, minZ = -18, maxZ = 28;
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
      cam.walkPos.x = Math.max(-19, Math.min(23, cam.walkPos.x + (-Math.sin(cam.yaw) * mf + Math.cos(cam.yaw) * mr) * sp));
      cam.walkPos.z = Math.max(-16, Math.min(26, cam.walkPos.z + (-Math.cos(cam.yaw) * mf - Math.sin(cam.yaw) * mr) * sp));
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
