/* Hearth 3D Module 4: Interior Architecture, Framed Doorways, Staircases & Room Fixtures */
(function () {
  "use strict";

  function box(par, w, h, d, x, y, z, mat, cast = true, ud = null) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    if (ud) m.userData = ud;
    par.add(m); return m;
  }

  // Interior drywall partition with a real framed 3-ft doorway opening (not a floating slab!)
  function addPartitionWithDoor(par, axis, fixedPos, u0, u1, floorY, wallH, doorCenter, doorW, doorH, matWall, matTrim) {
    const thick = 0.28;
    const d0 = doorCenter - doorW / 2, d1 = doorCenter + doorW / 2;
    const seg = (a, b, y0, y1) => {
      const du = b - a, dy = y1 - y0;
      if (du < 0.08 || dy < 0.08) return;
      if (axis === "x") box(par, thick, dy, du, fixedPos, (y0 + y1) / 2, (a + b) / 2, matWall, false);
      else box(par, du, dy, thick, (a + b) / 2, (y0 + y1) / 2, fixedPos, matWall, false);
    };
    if (doorW > 0) {
      seg(u0, d0, floorY, floorY + wallH);
      seg(d1, u1, floorY, floorY + wallH);
      seg(d0, d1, floorY + doorH, floorY + wallH);
      // White door casing jambs & header
      if (axis === "x") {
        box(par, 0.36, doorH, 0.14, fixedPos, floorY + doorH / 2, d0, matTrim, false);
        box(par, 0.36, doorH, 0.14, fixedPos, floorY + doorH / 2, d1, matTrim, false);
        box(par, 0.36, 0.16, doorW + 0.24, fixedPos, floorY + doorH + 0.06, doorCenter, matTrim, false);
      } else {
        box(par, 0.14, doorH, 0.36, d0, floorY + doorH / 2, fixedPos, matTrim, false);
        box(par, 0.14, doorH, 0.36, d1, floorY + doorH / 2, fixedPos, matTrim, false);
        box(par, doorW + 0.24, 0.16, 0.36, doorCenter, floorY + doorH + 0.06, fixedPos, matTrim, false);
      }
    } else {
      seg(u0, u1, floorY, floorY + wallH);
    }
  }

  function buildRoomsAndPartitions(houseGroup, labelsLayer, cfg, mats, onClickRoom) {
    const lvlByN = {}; cfg.levels.forEach((L) => { lvlByN[L.n] = L; });
    const roomMeshes = {};

    cfg.rooms.forEach((r) => {
      const L = lvlByN[r.floor] || { y: 0, height: 8.5 };
      const cx = r.x + r.w / 2, cz = r.z + r.l / 2;
      const baseMat =
        r.id === "foyer" ? mats.foyerTile.clone()
        : r.type === "outdoor" ? mats.deckBoard.clone()
        : (r.type === "garage" || r.type === "house systems") ? mats.slabGray.clone()
        : (r.type === "bathrooms" || r.type === "laundry") ? mats.bathTile.clone()
        : mats.woodFloor.clone();
      baseMat.clippingPlanes = mats.drywall.clippingPlanes;
      mats.clippedMats.push(baseMat);

      const th = r.type === "outdoor" ? 0.5 : 0.42;
      const mesh = box(houseGroup, r.w - 0.08, th, r.l - 0.08, cx, L.y + th / 2, cz, baseMat, true, { roomId: r.id, floor: r.floor });

      const lbl = document.createElement("button");
      lbl.type = "button"; lbl.className = "h-3d-lbl"; lbl.textContent = r.name;
      lbl.addEventListener("click", (e) => { e.stopPropagation(); onClickRoom(r.id); });
      labelsLayer.appendChild(lbl);
      roomMeshes[r.id] = { room: r, mesh, baseColor: baseMat.color.clone(), lbl, center: new THREE.Vector3(cx, L.y + 2.5, cz), floorY: L.y };
    });

    // Ground Level (Floor 0) partitions: Garage/Mudroom wall + Crawlspace divider
    addPartitionWithDoor(houseGroup, "x", -6.0, -16, 16, 0.42, 8.0, -10.0, 3.0, 6.8, mats.drywall, mats.rail);
    addPartitionWithDoor(houseGroup, "z", -4.0, -18, -6, 0.42, 8.0, -10.5, 3.0, 6.8, mats.drywall, mats.rail);

    // Floor 1 (y = 8.92) framed interior partitions with real doorways
    const y1 = 8.92, h1 = 8.4;
    addPartitionWithDoor(houseGroup, "x", -6.0, -16, 16, y1, h1, -1.5, 3.2, 6.8, mats.drywall, mats.rail); // Studio/Laundry to Foyer
    addPartitionWithDoor(houseGroup, "z", -4.0, -18, -6, y1, h1, -9.5, 3.0, 6.8, mats.drywall, mats.rail); // Studio to Laundry
    addPartitionWithDoor(houseGroup, "x", 6.0, 2, 16, y1, h1, 11.5, 3.4, 6.8, mats.drywall, mats.rail);   // Foyer to Office
    addPartitionWithDoor(houseGroup, "x", 6.0, -6, 2, y1, h1, -2.0, 2.8, 6.8, mats.drywall, mats.rail);   // Foyer to Guest Bath
    addPartitionWithDoor(houseGroup, "x", 6.0, -16, -6, y1, h1, -9.5, 3.0, 6.8, mats.drywall, mats.rail); // Foyer to Guest Bed
    addPartitionWithDoor(houseGroup, "z", 2.0, 6, 18, y1, h1, 0, 0, 0, mats.drywall, mats.rail);          // Office / Guest Bath
    addPartitionWithDoor(houseGroup, "z", -6.0, 6, 18, y1, h1, 0, 0, 0, mats.drywall, mats.rail);         // Guest Bath / Guest Bed

    // Floor 2 (y = 17.92) framed interior partitions (Kitchen & Living open-plan; rear bedrooms/baths framed)
    const y2 = 17.92, h2 = 8.4;
    addPartitionWithDoor(houseGroup, "z", 0.0, -18, -7, y2, h2, -9.2, 3.0, 6.8, mats.drywall, mats.rail);  // Master Bed entry
    addPartitionWithDoor(houseGroup, "z", 0.0, -7, -1, y2, h2, 0, 0, 0, mats.drywall, mats.rail);          // Master Bath front wall
    addPartitionWithDoor(houseGroup, "z", 0.0, 6, 18, y2, h2, 8.2, 3.0, 6.8, mats.drywall, mats.rail);     // Violet's Room entry
    addPartitionWithDoor(houseGroup, "x", -7.0, -16, 0, y2, h2, -5.5, 2.8, 6.8, mats.drywall, mats.rail);  // Master Bed to Master Bath
    addPartitionWithDoor(houseGroup, "x", -1.0, -16, 0, y2, h2, 0, 0, 0, mats.navyWall, mats.rail);        // Master Bath / Hall Bath (Jan 2025 navy-slate!)
    addPartitionWithDoor(houseGroup, "x", 6.0, -16, 0, y2, h2, 0, 0, 0, mats.blushWall, mats.rail);        // Hall Bath / Violet's Room (blush pink!)

    return roomMeshes;
  }

  function buildInteriorStairs(houseGroup, mats) {
    // 1. Lower interior staircase: Mudroom (Floor 0, y=0.42) rising to 1st-Floor Hallway (y=8.92)
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      box(houseGroup, 3.2, 0.35, 0.85, -8.0, 0.8 + t * 7.8, -14.5 + t * 9.2, mats.woodRail, true, { roomId: "mudroom", floor: 0 });
    }
    // 2. Central Main Staircase (verified in stairs_1.jpg): 1st-Floor Foyer (y=8.92) -> 2nd-Floor Landing (y=17.92)
    // Oak treads + oak handrail + vertical spindles + white upper stairwell safety gate (#022)
    const steps = 13;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const sy = 9.3 + t * 8.4, sz = 4.2 - t * 11.2;
      box(houseGroup, 3.6, 0.32, 0.92, 1.5, sy, sz, mats.woodRail, true, { roomId: "foyer", floor: 1 });
      if (i % 2 === 0) box(houseGroup, 0.10, 3.0, 0.10, -0.25, sy + 1.55, sz, mats.woodRail, false);
    }
    const rLen = Math.hypot(11.2, 8.4), rAng = Math.atan2(8.4, 11.2);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, rLen), mats.woodRail);
    rail.position.set(-0.25, 16.5, -1.4); rail.rotation.x = rAng; houseGroup.add(rail);
    // White 2nd-floor stairwell safety gate at top landing (verified in living_2.jpg)
    box(houseGroup, 3.6, 2.7, 0.14, 1.5, 19.3, 0.1, mats.rail, false, { roomId: "violet-bath", floor: 2 });
  }

  function buildFurnitureAndFixtures(houseGroup, mats) {
    const y2 = 17.95, y1 = 8.95;
    const addBed = (cx, cz, y, w, l, rotY, roomId, floor) => {
      const g = new THREE.Group(); g.position.set(cx, y, cz); g.rotation.y = rotY;
      box(g, w, 0.7, l, 0, 0.35, 0, mats.woodRail, true);
      box(g, w - 0.3, 0.85, l - 0.3, 0, 1.12, 0.05, mats.bedLinen, true);
      box(g, w + 0.1, 3.2, 0.25, 0, 1.6, -l / 2 + 0.1, mats.woodRail, true);
      box(g, w * 0.38, 0.32, 1.1, -w * 0.24, 1.68, -l / 2 + 0.9, mats.rail, false);
      box(g, w * 0.38, 0.32, 1.1, w * 0.24, 1.68, -l / 2 + 0.9, mats.rail, false);
      g.traverse((o) => { o.userData = { roomId, floor }; });
      houseGroup.add(g);
    };
    const addBathSet = (vx, vz, tx, tz, tubX, tubZ, vanMat, roomId, floor, y) => {
      const ud = { roomId, floor };
      box(houseGroup, 1.8, 2.75, 4.6, vx, y + 1.38, vz, vanMat, true, ud);
      box(houseGroup, 1.9, 0.16, 4.7, vx, y + 2.82, vz, mats.quartz, false, ud);
      box(houseGroup, 1.5, 1.45, 2.1, tx, y + 0.72, tz, mats.ceramic, true, ud); // Toilet
      box(houseGroup, 1.4, 1.6, 0.7, tx, y + 1.9, tz - 0.7, mats.ceramic, false, ud);
      box(houseGroup, 2.8, 1.65, 5.2, tubX, y + 0.82, tubZ, mats.ceramic, true, ud); // Tub/shower
    };

    // LIVING ROOM (Floor 2): Diagonal river-stone fireplace + roaring fire + L-sectional + coffee table + wall TV
    const fg = new THREE.Group(); fg.position.set(15.2, y2, 13.4); fg.rotation.y = -Math.PI * 0.75;
    box(fg, 6.2, 1.05, 3.2, 0, 0.52, 0.35, mats.stone, true);
    box(fg, 4.9, 4.2, 2.2, 0, 3.1, -0.35, mats.stone, true);
    box(fg, 2.8, 2.2, 0.7, 0, 2.3, 0.55, mats.dark, false);
    const firePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), mats.fire);
    firePlane.position.set(0, 2.25, 0.94); fg.add(firePlane);
    box(fg, 5.8, 0.34, 1.1, 0, 5.2, 0.78, mats.woodRail, true);
    fg.traverse((o) => { o.userData = { roomId: "living", floor: 2 }; }); houseGroup.add(fg);
    // Jan 2025 Charcoal L-sectional with seat & back cushions + coffee table + wall TV
    const livUd = { roomId: "living", floor: 2 };
    box(houseGroup, 8.2, 1.1, 3.1, 7.0, y2 + 0.55, 5.8, mats.charcoalFabric, true, livUd);
    box(houseGroup, 8.2, 1.3, 0.85, 7.0, y2 + 1.55, 4.65, mats.charcoalFabric, true, livUd);
    box(houseGroup, 3.1, 1.1, 6.2, 4.4, y2 + 0.55, 8.8, mats.charcoalFabric, true, livUd);
    box(houseGroup, 0.85, 1.3, 6.2, 3.25, y2 + 1.55, 8.8, mats.charcoalFabric, true, livUd);
    box(houseGroup, 3.8, 1.2, 2.2, 8.6, y2 + 0.6, 9.2, mats.woodRail, true, livUd); // Coffee table
    box(houseGroup, 0.18, 2.8, 4.8, 17.45, y2 + 4.4, 7.2, mats.dark, false, livUd); // Wall TV

    // KITCHEN (Floor 2): White shaker U-counters + Cambria quartz tops + corner sink + 5-burner gas range + stainless fridge + wood peninsula & 2 stools
    const kitUd = { roomId: "kitchen", floor: 2 };
    box(houseGroup, 2.2, 2.85, 13.0, -16.4, y2 + 1.42, 8.6, mats.rail, true, kitUd);
    box(houseGroup, 2.3, 0.18, 13.1, -16.4, y2 + 2.94, 8.6, mats.quartz, false, kitUd);
    box(houseGroup, 10.8, 2.85, 2.2, -12.0, y2 + 1.42, 14.3, mats.rail, true, kitUd);
    box(houseGroup, 10.9, 0.18, 2.3, -12.0, y2 + 2.94, 14.3, mats.quartz, false, kitUd);
    box(houseGroup, 2.4, 2.85, 8.6, -6.8, y2 + 1.42, 8.6, mats.woodRail, true, kitUd); // Wood peninsula
    box(houseGroup, 2.6, 0.18, 8.8, -6.8, y2 + 2.94, 8.6, mats.quartz, false, kitUd);
    box(houseGroup, 2.6, 3.0, 2.5, -16.2, y2 + 1.5, 8.0, mats.dark, true, kitUd); // Black 5-burner gas range
    box(houseGroup, 1.4, 1.2, 2.6, -16.6, y2 + 5.4, 8.0, mats.dark, false, kitUd); // Over-range microwave
    box(houseGroup, 2.2, 0.22, 1.8, -15.6, y2 + 3.02, 13.8, mats.metal, false, kitUd); // Corner double sink
    box(houseGroup, 2.8, 6.0, 2.6, -6.8, y2 + 3.0, 2.2, mats.metal, true, kitUd); // Stainless fridge
    [6.6, 10.2].forEach((sz) => box(houseGroup, 1.2, 2.1, 1.2, -4.6, y2 + 1.05, sz, mats.dark, true, kitUd)); // 2 bar stools

    // MASTER BEDROOM, MASTER BATH, VIOLET BATH, VIOLET ROOM (Floor 2)
    addBed(-12.8, -10.5, y2, 6.4, 7.2, 0, "master-bed", 2);
    box(houseGroup, 1.6, 2.6, 4.4, -16.8, y2 + 1.3, -2.8, mats.woodRail, true, { roomId: "master-bed", floor: 2 }); // Recessed dresser
    addBathSet(-5.8, -8.0, -5.6, -13.4, -2.8, -12.5, mats.dark, "master-bath", 2, y2);
    addBathSet(0.4, -13.0, 2.6, -13.8, 4.4, -12.5, mats.woodRail, "violet-bath", 2, y2);
    addBed(12.2, -10.2, y2, 4.8, 6.6, 0, "violet-room", 2);
    box(houseGroup, 1.6, 2.8, 4.2, 7.2, y2 + 1.4, -4.5, mats.rail, true, { roomId: "violet-room", floor: 2 });

    // FLOOR 1: Home Office (L-desk + dual monitors + wall TV), Studio (mirror wall + 2 steps), Laundry (W/D + 3 oak cabinets), Guest Bath, Guest Bed
    const offUd = { roomId: "office", floor: 1 };
    box(houseGroup, 6.4, 2.4, 2.4, 12.2, y1 + 1.2, 12.2, mats.woodRail, true, offUd);
    box(houseGroup, 2.8, 1.4, 0.14, 10.8, y1 + 3.1, 12.8, mats.dark, false, offUd); // Dual OLED monitor 1
    box(houseGroup, 2.8, 1.4, 0.14, 13.8, y1 + 3.1, 12.8, mats.dark, false, offUd); // Dual OLED monitor 2
    box(houseGroup, 0.18, 2.4, 4.0, 17.45, y1 + 4.4, 7.5, mats.dark, false, offUd); // Wall TV mount
    box(houseGroup, 0.14, 7.6, 14.0, -6.3, y1 + 3.8, 6.0, mats.mirror, false, { roomId: "studio", floor: 1 }); // Full-wall mirror
    // Laundry side-by-side white washer & dryer + 3 oak upper cabinets
    const lauUd = { roomId: "laundry", floor: 1 };
    box(houseGroup, 2.4, 3.2, 2.5, -14.2, y1 + 1.6, -14.2, mats.ceramic, true, lauUd);
    box(houseGroup, 2.4, 3.2, 2.5, -11.4, y1 + 1.6, -14.2, mats.ceramic, true, lauUd);
    box(houseGroup, 6.8, 2.4, 1.2, -12.8, y1 + 5.8, -15.0, mats.oakCab, true, lauUd);
    addBathSet(7.4, -2.0, 10.6, -4.4, 14.8, -2.0, mats.woodRail, "guest-bath", 1, y1);
    addBed(12.2, -11.2, y1, 5.2, 6.8, 0, "guest-bed", 1);

    // GROUND LEVEL: Crawlspace Reliance Water Heater + Forced-Air Furnace + Garage Shelving
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 5.2, 16), mats.metal);
    wh.position.set(1.5, 3.05, -10.5); wh.userData = { roomId: "crawlspace", floor: 0 }; houseGroup.add(wh);
    box(houseGroup, 2.2, 5.0, 2.4, 4.4, 2.95, -10.5, mats.metal, true, { roomId: "crawlspace", floor: 0 });
    box(houseGroup, 1.8, 5.8, 12.0, -16.8, 3.1, 4.0, mats.woodRail, true, { roomId: "garage", floor: 0 });
  }

  window.HearthGeomInterior = { buildRoomsAndPartitions, buildInteriorStairs, buildFurnitureAndFixtures };
})();
