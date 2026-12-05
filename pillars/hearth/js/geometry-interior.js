/* Hearth 3D Module 4: Config-Driven Interior Rooms, Framed Doorways, Stairs & Fixtures (sculpted furniture from Gemini v19; every placement in data/house-config.json) */
(function () {
  "use strict";

  function box(par, w, h, d, x, y, z, mat, cast = true, ud = null) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    if (ud) m.userData = ud;
    par.add(m); return m;
  }

  function cyl(par, rt, rb, h, seg, x, y, z, mat, cast = true, ud = null) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    if (ud) m.userData = ud;
    par.add(m); return m;
  }

  // Sculpted beveled/rounded box for plush cushions, mattresses, countertops & upholstered furniture
  function rbox(par, w, h, d, r, x, y, z, mat, cast = true, ud = null) {
    const rad = Math.min(r, w * 0.42, d * 0.42, h * 0.42);
    const bw = Math.max(0.05, w - rad * 2), bd = Math.max(0.05, d - rad * 2);
    const s = new THREE.Shape();
    const hw = bw / 2, hd = bd / 2;
    s.moveTo(-hw, -hd - rad);
    s.lineTo(hw, -hd - rad);
    s.quadraticCurveTo(hw + rad, -hd - rad, hw + rad, -hd);
    s.lineTo(hw + rad, hd);
    s.quadraticCurveTo(hw + rad, hd + rad, hw, hd + rad);
    s.lineTo(-hw, hd + rad);
    s.quadraticCurveTo(-hw - rad, hd + rad, -hw - rad, hd);
    s.lineTo(-hw - rad, -hd);
    s.quadraticCurveTo(-hw - rad, -hd - rad, -hw, -hd - rad);
    const bev = Math.min(rad * 0.65, h * 0.28);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.04, h - bev * 2),
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev * 0.85,
      bevelSegments: 3,
      curveSegments: 6
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    if (ud) m.userData = ud;
    par.add(m); return m;
  }

  // Subtle baked AO contact shadow under furniture so pieces feel grounded to the floor
  function addAO(par, w, d, x, y, z, mats, ud = null) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.aoShadow);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y + 0.025, z);
    if (ud) p.userData = ud;
    par.add(p);
  }

  // Sculpted plump pillow
  function addPillow(par, w, h, d, x, y, z, rotY, mat, ud = null) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z); m.rotation.y = rotY;
    m.castShadow = true; m.receiveShadow = true;
    if (ud) m.userData = ud;
    par.add(m); return m;
  }

  function addBarStool(houseGroup, x, y, z, mats, ud) {
    // Slender black metal-frame bar stool with sculpted round padded seat, footrest ring & slatted back (kitchen_1.jpg)
    const g = new THREE.Group();
    g.position.set(x, y, z);
    cyl(g, 0.62, 0.60, 0.18, 18, 0, 2.16, 0, mats.leatherDark, true);
    cyl(g, 0.64, 0.64, 0.05, 18, 0, 2.04, 0, mats.dark, false);
    [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]].forEach(([lx, lz]) => {
      cyl(g, 0.04, 0.032, 2.06, 8, lx, 1.03, lz, mats.dark, true);
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.032, 8, 20), mats.dark);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.72; g.add(ring);
    box(g, 0.07, 1.05, 0.07, 0.48, 2.68, -0.40, mats.dark, false);
    box(g, 0.07, 1.05, 0.07, 0.48, 2.68, 0.40, mats.dark, false);
    box(g, 0.07, 0.22, 0.92, 0.48, 3.12, 0, mats.dark, false);
    box(g, 0.05, 0.14, 0.84, 0.48, 2.68, 0, mats.dark, false);
    g.traverse((o) => { o.userData = ud; });
    houseGroup.add(g);
  }

  function addCeilingFan(houseGroup, x, y, z, mats, ud) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    cyl(g, 0.28, 0.28, 0.14, 12, 0, 0, 0, mats.metal, false);
    cyl(g, 0.06, 0.06, 0.65, 8, 0, -0.35, 0, mats.metal, false);
    cyl(g, 0.44, 0.48, 0.28, 14, 0, -0.72, 0, mats.metal, false);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 1.9), mats.woodRail);
      blade.position.set(Math.sin(a) * 1.15, -0.74, Math.cos(a) * 1.15);
      blade.rotation.y = a; g.add(blade);
    }
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mats.frostedGlass);
    globe.position.set(0, -1.04, 0); g.add(globe);
    g.traverse((o) => { o.userData = ud; }); houseGroup.add(g);
  }

  // Kitchen shaker cabinet doors with signature dark trim outlines (kitchen_2.jpg)
  function addFramedDoors(par, count, axis, fixedPos, u0, u1, yMid, h, mats, ud) {
    const step = (u1 - u0) / count;
    for (let i = 0; i < count; i++) {
      const cu = u0 + (i + 0.5) * step;
      const dw = step - 0.14;
      if (axis === "x") {
        box(par, 0.06, h, dw, fixedPos, yMid, cu, mats.trimDark, false, ud);
        box(par, 0.08, h - 0.12, dw - 0.12, fixedPos + 0.02, yMid, cu, mats.rail, false, ud);
        box(par, 0.08, 0.34, 0.05, fixedPos + 0.07, yMid + h * 0.2, cu - dw * 0.34, mats.metal, false, ud);
      } else {
        box(par, dw, h, 0.06, cu, yMid, fixedPos, mats.trimDark, false, ud);
        box(par, dw - 0.12, h - 0.12, 0.08, cu, yMid, fixedPos - 0.02, mats.rail, false, ud);
        box(par, 0.05, 0.34, 0.08, cu - dw * 0.34, yMid + h * 0.2, fixedPos - 0.07, mats.metal, false, ud);
      }
    }
  }

  function addPartitionWithDoor(par, p, mats) {
    const matWall = mats[p.mat] || mats.drywall;
    const matTrim = mats.rail;
    const thick = 0.34;
    const d0 = p.doorCenter - p.doorW / 2, d1 = p.doorCenter + p.doorW / 2;
    const seg = (a, b, y0, y1, base) => {
      const du = b - a, dy = y1 - y0;
      if (du < 0.08 || dy < 0.08) return;
      if (p.axis === "x") {
        box(par, thick, dy, du, p.fixedPos, (y0 + y1) / 2, (a + b) / 2, matWall, false);
        if (base) box(par, thick + 0.08, 0.38, du, p.fixedPos, p.floorY + 0.19, (a + b) / 2, matTrim, false);
      } else {
        box(par, du, dy, thick, (a + b) / 2, (y0 + y1) / 2, p.fixedPos, matWall, false);
        if (base) box(par, du, 0.38, thick + 0.08, (a + b) / 2, p.floorY + 0.19, p.fixedPos, matTrim, false);
      }
    };
    if (p.doorW > 0) {
      seg(p.u0, d0, p.floorY, p.floorY + p.wallH, true);
      seg(d1, p.u1, p.floorY, p.floorY + p.wallH, true);
      seg(d0, d1, p.floorY + p.doorH, p.floorY + p.wallH, false);
      if (p.axis === "x") {
        box(par, 0.42, p.doorH, 0.15, p.fixedPos, p.floorY + p.doorH / 2, d0, matTrim, false);
        box(par, 0.42, p.doorH, 0.15, p.fixedPos, p.floorY + p.doorH / 2, d1, matTrim, false);
        box(par, 0.42, 0.18, p.doorW + 0.26, p.fixedPos, p.floorY + p.doorH + 0.07, p.doorCenter, matTrim, false);
      } else {
        box(par, 0.15, p.doorH, 0.42, d0, p.floorY + p.doorH / 2, p.fixedPos, matTrim, false);
        box(par, 0.15, p.doorH, 0.42, d1, p.floorY + p.doorH / 2, p.fixedPos, matTrim, false);
        box(par, p.doorW + 0.26, 0.18, 0.42, p.doorCenter, p.floorY + p.doorH + 0.07, p.fixedPos, matTrim, false);
      }
      // the door leaf, standing ajar (p.doorAjar radians, default 0.55) with its knob
      const dg = new THREE.Group(), ajar = p.doorAjar == null ? 0.55 : p.doorAjar;
      if (p.axis === "x") { dg.position.set(p.fixedPos, p.floorY, d0); dg.rotation.y = ajar; }
      else { dg.position.set(d0, p.floorY, p.fixedPos); dg.rotation.y = -Math.PI / 2 + ajar; }
      box(dg, 0.14, p.doorH - 0.1, p.doorW - 0.14, 0, (p.doorH - 0.1) / 2, (p.doorW - 0.14) / 2, matTrim, true);
      cyl(dg, 0.09, 0.09, 0.28, 8, 0, 3.1, p.doorW - 0.45, matTrim, false);
      par.add(dg);
    } else {
      seg(p.u0, p.u1, p.floorY, p.floorY + p.wallH, true);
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
      const mesh = box(houseGroup, Math.max(0.5, r.w - 0.08), th, Math.max(0.5, r.l - 0.08), cx, L.y + th / 2, cz, baseMat, true, { roomId: r.id, floor: r.floor });

      // If a user added a brand-new room outside the original envelope, give it thin perimeter framing so it's clearly visible in 3D!
      if (r.unplaced) {
        const wh = L.height - 1.0, wy = L.y + th + wh / 2;
        box(houseGroup, r.w, wh, 0.2, cx, wy, r.z, mats.drywall, false, { roomId: r.id, floor: r.floor });
        box(houseGroup, r.w, wh, 0.2, cx, wy, r.z + r.l, mats.drywall, false, { roomId: r.id, floor: r.floor });
        box(houseGroup, 0.2, wh, r.l, r.x, wy, cz, mats.drywall, false, { roomId: r.id, floor: r.floor });
        box(houseGroup, 0.2, wh, r.l, r.x + r.w, wy, cz, mats.drywall, false, { roomId: r.id, floor: r.floor });
      }

      const lbl = document.createElement("button");
      lbl.type = "button"; lbl.className = "h-3d-lbl"; lbl.textContent = r.name;
      lbl.addEventListener("click", (e) => { e.stopPropagation(); onClickRoom(r.id); });
      labelsLayer.appendChild(lbl);
      roomMeshes[r.id] = { room: r, mesh, baseColor: baseMat.color.clone(), lbl, center: new THREE.Vector3(cx, L.y + 2.5, cz), floorY: L.y };
    });

    (cfg.partitions || []).forEach((p) => addPartitionWithDoor(houseGroup, p, mats));
    return roomMeshes;
  }

  function buildInteriorStairs(houseGroup, cfg, mats) {
    (cfg.stairs || []).forEach((st) => {
      const mat = mats[st.mat] || mats.woodRail, railMat = mats[st.railMat] || mats.woodRail;
      const ud = { roomId: st.roomId, floor: st.floor };
      const dz = st.steps > 1 ? st.zSpan / (st.steps - 1) : 0;
      for (let i = 0; i < st.steps; i++) {
        const t = st.steps > 1 ? i / (st.steps - 1) : 0;
        const sy = st.yStart + t * st.ySpan, sz = st.zStart + t * st.zSpan;
        if (st.rounded) rbox(houseGroup, st.treadSize[0], st.treadSize[1], st.treadSize[2], 0.06, st.x, sy, sz, mat, true, ud);
        else box(houseGroup, st.treadSize[0], st.treadSize[1], st.treadSize[2], st.x, sy, sz, mat, true, ud);
        if (st.risers) box(houseGroup, st.treadSize[0] - 0.02, 0.72, 0.14, st.x, sy - 0.36, sz - Math.sign(dz || -1) * st.treadSize[2] * 0.43, mat, false, ud);
        if (st.handrail && i % 2 === 0) cyl(houseGroup, 0.045, 0.045, st.handrail.spindleH, 8, st.handrail.x, sy + st.handrail.spindleOffsetY, sz, railMat, false);
      }
      if (st.handrail) {
        const hr = st.handrail, rLen = Math.hypot(hr.run, hr.rise), rAng = Math.atan2(hr.rise, hr.run);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, rLen), railMat);
        rail.position.set(hr.x, hr.y, hr.z); rail.rotation.x = rAng; houseGroup.add(rail);
        (hr.newels || []).forEach((n) => box(houseGroup, 0.34, 3.6, 0.34, n[0], n[1], n[2], railMat, true));
      }
      if (st.safetyGate) {
        const g = st.safetyGate, gm = mats[g.mat] || mats.rail, gud = { roomId: g.roomId, floor: g.floor };
        if (g.pickets) {                         // a white picket safety gate: pickets every g.pickets ft and two rails
          const x0 = g.pos[0] - g.size[0] / 2 + 0.2, x1 = g.pos[0] + g.size[0] / 2 - 0.2;
          for (let gx = x0; gx <= x1 + 1e-6; gx += g.pickets) box(houseGroup, 0.08, g.size[1] - 0.15, 0.08, gx, g.pos[1], g.pos[2], gm, false, gud);
          [g.pos[1] + g.size[1] / 2 - 0.1, g.pos[1] - g.size[1] / 2 + 0.1].forEach((ry) => box(houseGroup, g.size[0], 0.14, 0.14, g.pos[0], ry, g.pos[2], gm, false, gud));
        } else box(houseGroup, g.size[0], g.size[1], g.size[2], g.pos[0], g.pos[1], g.pos[2], gm, false, gud);
      }
    });
  }

  // Every piece of furniture and every fixture is an entry in cfg.fixtures (kind, room, floor, position, size, material).
  // The shapes below are Gemini's v19 sculpted pieces (beds, bath sets, fireplace, bar stools, ceiling fan, cabinet doors);
  // where each one stands is data, so a measured room or a moved bed changes the config, not this file.
  function buildFurnitureAndFixtures(houseGroup, cfg, mats) {
    const addBed = (cx, cz, y, w, l, rotY, ud) => {
      const g = new THREE.Group(); g.position.set(cx, y, cz); g.rotation.y = rotY;
      addAO(g, w + 1.2, l + 1.0, 0, 0, 0, mats, ud);
      // Recessed platform frame + legs
      rbox(g, w, 0.62, l, 0.12, 0, 0.46, 0, mats.woodRail, true);
      // Soft beveled mattress + draped folded duvet throw
      rbox(g, w - 0.22, 0.84, l - 0.24, 0.22, 0, 1.16, 0.04, mats.bedLinen, true);
      rbox(g, w + 0.04, 0.38, l * 0.44, 0.16, 0, 1.48, l * 0.24, mats.bedThrow, true);
      // Paneled headboard with crown rail
      rbox(g, w + 0.20, 3.45, 0.26, 0.06, 0, 1.76, -l / 2 + 0.1, mats.woodRail, true);
      box(g, w - 0.35, 1.75, 0.08, 0, 2.35, -l / 2 + 0.25, mats.oakCab, false);
      // Sculpted plump pillows
      addPillow(g, w * 0.38, 0.42, 1.15, -w * 0.23, 1.74, -l / 2 + 1.05, 0.06, mats.rail);
      addPillow(g, w * 0.38, 0.42, 1.15, w * 0.23, 1.74, -l / 2 + 1.05, -0.06, mats.rail);
      addPillow(g, w * 0.28, 0.34, 0.72, 0, 1.72, -l / 2 + 1.75, 0, mats.bedThrow);
      // Flanking nightstands + warm bedside lamps
      [-w / 2 - 0.95, w / 2 + 0.95].forEach((nx) => {
        rbox(g, 1.38, 1.65, 1.38, 0.06, nx, 0.82, -l / 2 + 0.85, mats.woodRail, true);
        cyl(g, 0.14, 0.22, 0.56, 12, nx, 1.92, -l / 2 + 0.85, mats.ceramic, false);
        cyl(g, 0.34, 0.46, 0.58, 14, nx, 2.44, -l / 2 + 0.85, mats.bedLinen, false);
      });
      g.traverse((o) => { o.userData = ud; });
      houseGroup.add(g);
    };

    const addBathSet = (vx, vz, tx, tz, tubX, tubZ, vanMat, ud, y, doubleSink = false) => {
      addAO(houseGroup, 2.2, 5.0, vx, y, vz, mats, ud);
      // Vanity cabinet with toe-kick recess + beveled quartz counter + drop-in sinks + chrome faucets + framed wall mirror
      box(houseGroup, 1.55, 0.34, 4.4, vx - 0.1, y + 0.17, vz, mats.dark, false, ud);
      box(houseGroup, 1.82, 2.42, 4.65, vx, y + 1.55, vz, vanMat, true, ud);
      rbox(houseGroup, 1.96, 0.18, 4.78, 0.05, vx, y + 2.84, vz, mats.quartz, false, ud);
      const sinkOffsets = doubleSink ? [-1.25, 1.25] : [0];
      sinkOffsets.forEach((so) => {
        cyl(houseGroup, 0.56, 0.44, 0.14, 16, vx, y + 2.94, vz + so, mats.ceramic, false, ud);
        cyl(houseGroup, 0.05, 0.06, 0.42, 8, vx - 0.55, y + 3.12, vz + so, mats.metal, false, ud);
      });
      // Framed mirror + vanity light sconce bar
      box(houseGroup, 0.12, 3.0, 4.1, vx - 0.84, y + 4.9, vz, mats.dark, false, ud);
      box(houseGroup, 0.14, 2.8, 3.9, vx - 0.82, y + 4.9, vz, mats.mirror, false, ud);
      // Sculpted rounded 2-piece toilet
      cyl(houseGroup, 0.62, 0.42, 1.30, 16, tx, y + 0.65, tz + 0.22, mats.ceramic, true, ud);
      rbox(houseGroup, 1.24, 0.14, 1.48, 0.35, tx, y + 1.36, tz + 0.22, mats.ceramic, false, ud);
      rbox(houseGroup, 1.32, 1.55, 0.66, 0.10, tx, y + 1.85, tz - 0.60, mats.ceramic, false, ud);
      // Recessed alcove tub with interior basin & chrome showerhead
      rbox(houseGroup, 2.8, 1.62, 5.2, 0.14, tubX, y + 0.81, tubZ, mats.ceramic, true, ud);
      rbox(houseGroup, 2.15, 0.18, 4.35, 0.28, tubX, y + 1.55, tubZ, mats.bathTile, false, ud);
      cyl(houseGroup, 0.05, 0.05, 0.45, 8, tubX, y + 6.1, tubZ - 2.35, mats.metal, false, ud);
      // Chrome shower curtain rod + pleated white shower curtain (mbath_1.jpg)
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 5.1, 8), mats.metal);
      rod.rotation.x = Math.PI / 2; rod.position.set(tubX - 1.35, y + 6.5, tubZ); rod.userData = ud; houseGroup.add(rod);
      rbox(houseGroup, 0.18, 5.8, 2.2, 0.06, tubX - 1.35, y + 3.55, tubZ + 1.35, mats.curtainWhite, false, ud);
      // Warm vanity sconce globes flanking mirror
      [-1.85, 1.85].forEach((so) => {
        const sc = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.frostedGlass);
        sc.position.set(vx - 0.72, y + 5.6, vz + so); sc.userData = ud; houseGroup.add(sc);
      });
    };

    const addFireplace = (pos, rotY, ud) => {
    const fg = new THREE.Group(); fg.position.set(pos[0], pos[1], pos[2]); fg.rotation.y = rotY;
    rbox(fg, 6.3, 1.05, 3.25, 0.12, 0, 0.52, 0.35, mats.stone, true);
    rbox(fg, 6.45, 0.18, 3.40, 0.06, 0, 1.10, 0.38, mats.slabGray, false); // Clipped hearth cap
    box(fg, 4.85, 4.15, 1.85, 0, 3.1, -0.20, mats.stone, true);
    box(fg, 4.45, 2.6, 1.85, 0, 6.4, -0.45, mats.stone, true);
    box(fg, 2.88, 2.25, 0.72, 0, 2.32, 0.55, mats.dark, false);
    const firePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), mats.fire);
    firePlane.position.set(0, 2.25, 0.94); fg.add(firePlane);
    // Hearth firewood logs + iron grate
    cyl(fg, 0.16, 0.18, 1.85, 8, 0, 1.48, 0.82, mats.woodRail, false);
    for (let gx = -0.85; gx <= 0.85; gx += 0.42) box(fg, 0.06, 0.42, 0.40, gx, 1.42, 0.98, mats.dark, false);
    // Heavy sculpted timber mantel + 2 corbel brackets + frameless wall mirror (living_1.jpg)
    rbox(fg, 5.95, 0.38, 1.18, 0.06, 0, 5.22, 0.78, mats.woodRail, true);
    [-1.95, 1.95].forEach((cx) => box(fg, 0.34, 0.65, 0.72, cx, 4.72, 0.82, mats.woodRail, true));
    box(fg, 4.25, 2.85, 0.08, 0, 6.85, 0.74, mats.mirror, false);
    fg.traverse((o) => { o.userData = ud; }); houseGroup.add(fg);
    };


    const M = (n, d) => mats[n] || d || mats.woodRail;
    (cfg.fixtures || []).forEach((fx) => {
      const ud = { roomId: fx.roomId, floor: fx.floor }, cast = fx.cast !== false, P = fx.pos || [0, 0, 0];
      const rotate = (m) => { if (fx.rot) m.rotation.set(fx.rot[0], fx.rot[1], fx.rot[2]); return m; };
      if (fx.kind === "box") box(houseGroup, fx.size[0], fx.size[1], fx.size[2], P[0], P[1], P[2], M(fx.mat), cast, ud);
      else if (fx.kind === "rbox") rbox(houseGroup, fx.size[0], fx.size[1], fx.size[2], fx.r, P[0], P[1], P[2], M(fx.mat), cast, ud);
      else if (fx.kind === "cyl") rotate(cyl(houseGroup, fx.rt, fx.rb, fx.h, fx.seg || 12, P[0], P[1], P[2], M(fx.mat, mats.metal), cast, ud));
      else if (fx.kind === "cylinder") { const m = new THREE.Mesh(new THREE.CylinderGeometry(fx.r, fx.r, fx.h, 16), M(fx.mat, mats.metal)); m.position.set(P[0], P[1], P[2]); m.userData = ud; houseGroup.add(m); }
      else if (fx.kind === "torus") { const m = new THREE.Mesh(new THREE.TorusGeometry(fx.R, fx.tube, (fx.seg || [8, 14])[0], (fx.seg || [8, 14])[1], fx.arc == null ? Math.PI * 2 : fx.arc), M(fx.mat, mats.metal)); m.position.set(P[0], P[1], P[2]); rotate(m); m.userData = ud; houseGroup.add(m); }
      else if (fx.kind === "ao") addAO(houseGroup, fx.w, fx.d, P[0], P[1], P[2], mats, ud);
      else if (fx.kind === "pillow") addPillow(houseGroup, fx.size[0], fx.size[1], fx.size[2], P[0], P[1], P[2], fx.rotY || 0, M(fx.mat, mats.bedLinen), ud);
      else if (fx.kind === "bed") addBed(P[0], P[2], P[1], fx.w, fx.l, fx.rotY || 0, ud);
      else if (fx.kind === "bathSet") addBathSet(fx.vanity[0], fx.vanity[1], fx.toilet[0], fx.toilet[1], fx.tub[0], fx.tub[1], M(fx.vanMat), ud, fx.y, !!fx.doubleSink);
      else if (fx.kind === "fireplace") addFireplace(P, fx.rotY || 0, ud);
      else if (fx.kind === "barStool") addBarStool(houseGroup, P[0], P[1], P[2], mats, ud);
      else if (fx.kind === "ceilingFan") addCeilingFan(houseGroup, P[0], P[1], P[2], mats, ud);
      else if (fx.kind === "framedDoors") addFramedDoors(houseGroup, fx.count, fx.axis, fx.fixedPos, fx.u0, fx.u1, fx.y, fx.h, mats, ud);
    });
  }

  window.HearthGeomInterior = { buildRoomsAndPartitions, buildInteriorStairs, buildFurnitureAndFixtures };
})();
