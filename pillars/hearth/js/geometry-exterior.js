/* Hearth 3D Module 3: Exterior Architecture, Roof, Stacked Rev 7 Decks, Stairs & Parcel */
(function () {
  "use strict";

  function box(par, w, h, d, x, y, z, mat, cast = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    par.add(m); return m;
  }

  function buildParcel(siteGroup, mats) {
    const lotW = 58, lotD = 88, lcx = 2, lcz = 18;
    const tGeo = new THREE.PlaneGeometry(lotW, lotD, 56, 72);
    tGeo.rotateX(-Math.PI / 2);
    const tp = tGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const wx = tp.getX(i) + lcx, wz = tp.getZ(i) + lcz;
      let y = -0.04;
      if (wz > 54) y = -2.38;
      else if (wz > 16 && wx >= -19.2 && wx <= -4.1) y = -0.18 - Math.max(0, Math.min(1, (wz - 16) / 38)) * 2.28;
      else if (wz < -22.5) y = Math.min(6.2, ((-22.5 - wz) / 4.0) * 4.0);
      tp.setXYZ(i, wx, y, wz);
    }
    tGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ color: "#bfb59f", roughness: 0.95 }));
    terrain.receiveShadow = true; siteGroup.add(terrain);

    // Slate & brass architectural plinth
    box(siteGroup, lotW + 1.2, 4.8, lotD + 1.2, lcx, -4.82, lcz, mats.plinthSlate, true);
    box(siteGroup, lotW + 1.8, 0.3, lotD + 1.8, lcx, -7.25, lcz, mats.plinthBrass, false);

    // Sloped concrete driveway + trench drain
    const driveLen = Math.hypot(38, 2.35), driveSlope = Math.atan2(2.35, 38);
    const drive = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.28, driveLen), mats.concrete);
    drive.position.set(-11.4, -1.06, 35.0); drive.rotation.x = driveSlope; drive.receiveShadow = true; siteGroup.add(drive);
    const drain = new THREE.Mesh(new THREE.BoxGeometry(13.7, 0.30, 0.62), new THREE.MeshStandardMaterial({ color: "#3d444d", roughness: 0.4, metalness: 0.78 }));
    drain.position.set(-11.4, -1.84, 48.0); drain.rotation.x = driveSlope; siteGroup.add(drain);

    // Street-front CMU retaining wall + return + right cedar fence + left white dog-ear fence
    box(siteGroup, 35.0, 2.9, 0.88, 13.3, -0.95, 54.0, mats.cmu, true);
    box(siteGroup, 35.4, 0.24, 1.12, 13.3, 0.58, 54.0, new THREE.MeshStandardMaterial({ color: "#c4c8ce", roughness: 0.82 }), true);
    box(siteGroup, 0.88, 2.9, 6.0, -4.3, -0.95, 51.2, mats.cmu, true);
    const matCedar = new THREE.MeshStandardMaterial({ color: "#8c765f", roughness: 0.88 });
    box(siteGroup, 0.75, 1.3, 76, 30.2, 0.55, 16.0, mats.cmu, true);
    box(siteGroup, 0.28, 5.4, 76, 30.2, 3.8, 16.0, matCedar, true);
    box(siteGroup, 0.28, 5.2, 76, -26.2, 2.55, 16.0, new THREE.MeshStandardMaterial({ color: "#eae8e2", roughness: 0.74 }), true);
  }

  function buildOpening(houseGroup, axis, fixedPos, outDir, half, op, mats) {
    const uw = op.u1 - op.u0, oh = op.y1 - op.y0, mu = (op.u0 + op.u1) / 2, my = (op.y0 + op.y1) / 2;
    const g = new THREE.Group();
    if (axis === "z") { g.position.set(mu, my, fixedPos); g.rotation.y = outDir > 0 ? 0 : Math.PI; }
    else { g.position.set(fixedPos, my, mu); g.rotation.y = outDir > 0 ? Math.PI / 2 : -Math.PI / 2; }
    const f = half + 0.06;
    // Burgundy exterior casing (matching ext_front.jpg)
    box(g, uw + 0.68, 0.36, 0.20, 0, oh / 2 + 0.16, f, mats.trim, false);
    box(g, 0.34, oh + 0.32, 0.20, -uw / 2 - 0.15, 0, f, mats.trim, false);
    box(g, 0.34, oh + 0.32, 0.20, uw / 2 + 0.15, 0, f, mats.trim, false);

    if (op.kind === "window" || op.kind === "slider") {
      if (op.kind === "window") box(g, uw + 0.80, 0.26, 0.36, 0, -oh / 2 - 0.13, f + 0.06, mats.trim, false);
      // Recessed vinyl/aluminum frame + XO sliding meeting stile + inner sashes
      box(g, uw - 0.04, 0.14, 0.26, 0, oh / 2 - 0.07, 0.04, mats.dark, false);
      box(g, uw - 0.04, 0.14, 0.26, 0, -oh / 2 + 0.07, 0.04, mats.dark, false);
      box(g, 0.14, oh, 0.26, -uw / 2 + 0.07, 0, 0.04, mats.dark, false);
      box(g, 0.14, oh, 0.26, uw / 2 - 0.07, 0, 0.04, mats.dark, false);
      box(g, 0.16, oh - 0.14, 0.24, 0, 0, 0.04, mats.rail, false);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(uw - 0.18, oh - 0.18), mats.glass);
      pane.position.z = 0.01; g.add(pane);
    } else if (op.kind === "door") {
      // White 6-panel sunburst front door + recessed panels + brass handle + threshold
      box(g, uw - 0.08, oh - 0.08, 0.22, 0, 0, 0.04, mats.rail, true);
      box(g, uw + 0.2, 0.12, 0.55, 0, -oh / 2 + 0.04, 0.12, mats.dark, false);
      [-0.62, 0.62].forEach((px) => {
        [-1.75, 0.0].forEach((py) => {
          box(g, 0.92, 1.35, 0.05, px, py, 0.15, mats.deckBoard, false);
        });
      });
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.92, 18, 0, Math.PI), mats.frostedGlass);
      fan.position.set(0, oh * 0.22, 0.17); g.add(fan);
      box(g, 0.12, 0.42, 0.18, uw / 2 - 0.32, -0.25, 0.18, mats.plinthBrass, false);
      // Exterior black coach sconce light to the right of the front door (verified in ext_front.jpg)
      box(g, 0.42, 0.85, 0.42, uw / 2 + 1.4, 1.35, f + 0.26, mats.dark, false);
      box(g, 0.26, 0.52, 0.26, uw / 2 + 1.4, 1.32, f + 0.26, new THREE.MeshBasicMaterial({ color: "#ffe3a8" }), false);
    } else if (op.kind === "garage") {
      // 4-panel sectional garage door with 4 top-row frosted glass lites
      box(g, uw - 0.1, oh - 0.1, 0.24, 0, 0, -0.02, mats.deckBoard, true);
      for (let r = 0; r < 4; r++) {
        const py = -oh / 2 + (r + 0.5) * (oh / 4);
        box(g, uw - 0.12, 0.07, 0.28, 0, py - oh / 8, 0, new THREE.MeshStandardMaterial({ color: "#9da2a8" }), false);
        if (r === 3) {
          for (let c = 0; c < 4; c++) {
            const lx = -uw / 2 + (c + 0.5) * (uw / 4);
            box(g, uw / 4 - 0.42, oh / 4 - 0.52, 0.08, lx, py, 0.12, mats.frostedGlass, false);
          }
        }
      }
    }
    houseGroup.add(g);
  }

  function buildWallBand(houseGroup, axis, fixedPos, outDir, uMin, uMax, yMin, yMax, thick, openings, mats) {
    const bands = (yMin === 0 && yMax === 26.5) ? [[0, 8.5], [8.5, 17.5], [17.5, 26.5]] : [[yMin, yMax]];
    if (bands.length > 1) {
      bands.forEach(([b0, b1]) => {
        const subOps = (openings || []).filter((o) => ((o.y0 + o.y1) / 2) >= b0 && ((o.y0 + o.y1) / 2) < b1);
        buildWallBand(houseGroup, axis, fixedPos, outDir, uMin, uMax, b0, b1, thick, subOps, mats);
      });
      return;
    }
    const half = thick / 2;
    const seg = (u0, u1, y0, y1) => {
      const du = u1 - u0, dy = y1 - y0;
      if (du < 0.05 || dy < 0.05) return;
      const mu = (u0 + u1) / 2, my = (y0 + y1) / 2;
      if (axis === "z") {
        box(houseGroup, du, dy, half, mu, my, fixedPos + outDir * half / 2, mats.siding, true);
        box(houseGroup, du, dy, half, mu, my, fixedPos - outDir * half / 2, mats.drywall, false);
      } else {
        box(houseGroup, half, dy, du, fixedPos + outDir * half / 2, my, mu, mats.siding, true);
        box(houseGroup, half, dy, du, fixedPos - outDir * half / 2, my, mu, mats.drywall, false);
      }
    };
    const sorted = [...(openings || [])].sort((a, b) => a.u0 - b.u0);
    let cur = uMin;
    sorted.forEach((op) => {
      if (op.u0 > cur) seg(cur, op.u0, yMin, yMax);
      if (op.y0 > yMin) seg(op.u0, op.u1, yMin, op.y0);
      if (op.y1 < yMax) seg(op.u0, op.u1, op.y1, yMax);
      buildOpening(houseGroup, axis, fixedPos, outDir, half, op, mats);
      cur = Math.max(cur, op.u1);
    });
    if (cur < uMax) seg(cur, uMax, yMin, yMax);
  }

  function buildExteriorShell(houseGroup, cfg, mats) {
    const t = 0.62;
    const ops = cfg.openings || {};
    buildWallBand(houseGroup, "z", 16, +1, -18, 18, 0, 26.5, t, ops.front_z16 || [], mats);
    buildWallBand(houseGroup, "x", -18, -1, -16, 16, 0, 26.5, t, ops.left_x_neg18 || [], mats);
    buildWallBand(houseGroup, "x", 18, +1, -16, 16, 0, 26.5, t, ops.right_x_pos18 || [], mats);
    buildWallBand(houseGroup, "z", -16, -1, -18, 18, 0, 26.5, t, ops.rear_z_neg16 || [], mats);

    // Signature horizontal burgundy belly-band trim between Floor 0/1 and Floor 1/2 + corner boards (ext_front.jpg)
    [8.55, 17.55].forEach((by) => {
      box(houseGroup, 36.75, 0.34, 0.16, 0, by, 16.36, mats.trim, false);
      box(houseGroup, 36.75, 0.34, 0.16, 0, by, -16.36, mats.trim, false);
      box(houseGroup, 0.16, 0.34, 32.75, -18.36, by, 0, mats.trim, false);
      box(houseGroup, 0.16, 0.34, 32.75, 18.36, by, 0, mats.trim, false);
    });
    // Vertical burgundy corner trim boards at all 4 exterior corners
    [[-18.34, 16.34], [18.34, 16.34], [-18.34, -16.34], [18.34, -16.34]].forEach(([cx, cz]) => {
      box(houseGroup, 0.36, 26.5, 0.36, cx, 13.25, cz, mats.trim, false);
    });
    // 100A main electrical panel + PG&E meter box on left exterior wall (ext_left.jpg)
    box(houseGroup, 0.45, 2.2, 1.35, -18.5, 5.4, 11.0, mats.slabGray, true);
    const meter = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.42, 14), mats.glass);
    meter.rotation.z = Math.PI / 2; meter.position.set(-18.78, 5.8, 11.0); houseGroup.add(meter);
  }

  function buildDecksAndBalcony(houseGroup, mats) {
    // Wide flat 1x4 white exterior pickets mounted outside heavy 2x6 horizontal rails (ext_front.jpg & deck2_1.jpg)
    const addRailing = (x1, z1, x2, z2, by, rh = 3.25) => {
      const len = Math.hypot(x2 - x1, z2 - z1), rg = new THREE.Group();
      rg.position.set((x1 + x2) / 2, by, (z1 + z2) / 2);
      rg.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      // Heavy top cap rail + upper & lower horizontal stringers
      box(rg, 0.48, 0.24, len + 0.15, 0, rh, 0, mats.rail, true);
      box(rg, 0.22, 0.26, len, 0, rh - 0.34, 0, mats.rail, false);
      box(rg, 0.22, 0.32, len, 0, 0.42, 0, mats.rail, false);
      // Wide flat 1x4 vertical pickets (0.34 ft wide, 0.56 ft OC)
      for (let pz = -len / 2 + 0.38; pz < len / 2 - 0.28; pz += 0.56) {
        box(rg, 0.10, rh - 0.32, 0.34, 0.14, rh / 2 + 0.08, pz, mats.rail, true);
      }
      houseGroup.add(rg);
    };

    // Exact 23'-0" x 10'-0" stacked front decks: x in [-5.0, +18.0], z in [16.0, 26.0]
    // 3 Ground-level burgundy support posts + 3 First-floor white support posts + heavy double beams
    [-4.6, 6.5, 17.6].forEach((px) => {
      box(houseGroup, 0.54, 8.5, 0.54, px, 4.25, 25.6, mats.trim, true);
      box(houseGroup, 0.60, 9.0, 0.60, px, 13.0, 25.6, mats.rail, true);
    });
    // Heavy perimeter rim joists / fascia boards on both decks (makes the decks read as real framed timber!)
    [8.68, 17.68].forEach((ry) => {
      box(houseGroup, 23.2, 0.92, 0.32, 6.5, ry, 25.92, mats.rail, true);
      box(houseGroup, 0.32, 0.92, 10.0, -4.92, ry, 21.0, mats.rail, true);
      box(houseGroup, 0.32, 0.92, 10.0, 17.92, ry, 21.0, mats.rail, true);
    });
    // Exposed white ceiling joists under 2nd-floor deck (prominent in ext_front.jpg!)
    for (let jx = -4.6; jx <= 17.6; jx += 1.35) {
      box(houseGroup, 0.22, 0.78, 9.8, jx, 17.28, 21.0, mats.rail, false);
    }

    // 1st-Floor Deck Railings (opening on left front for stairs landing)
    addRailing(-5.0, 25.8, 17.9, 25.8, 9.0, 3.2);
    addRailing(17.9, 16.2, 17.9, 25.8, 9.0, 3.2);
    addRailing(-5.0, 16.2, -5.0, 22.5, 9.0, 3.2);

    // 2nd-Floor Deck Railings (full 3-sided enclosure + 4x6 corner/mid posts P1..P5)
    addRailing(-5.0, 25.8, 17.9, 25.8, 18.0, 3.35);
    addRailing(17.9, 16.2, 17.9, 25.8, 18.0, 3.35);
    addRailing(-5.0, 16.2, -5.0, 25.8, 18.0, 3.35);
    [-4.85, 2.75, 10.35, 17.75].forEach((px) => {
      box(houseGroup, 0.48, 3.55, 0.48, px, 19.75, 25.75, mats.rail, true);
    });

    // Tucked Flush Exterior Front Stairs (matching ext_front.jpg: rises left-to-right UNDER front deck edge)
    // Runs from x = -4.6 (grade y = 0.0) up to x = +3.2 (y = 8.4) at z = 23.8..25.6
    const stLen = Math.hypot(7.8, 8.2), stAng = Math.atan2(8.2, 7.8);
    const strg = new THREE.Mesh(new THREE.BoxGeometry(stLen, 0.56, 0.26), mats.rail);
    strg.position.set(-0.7, 4.15, 25.55); strg.rotation.z = stAng; strg.castShadow = true; houseGroup.add(strg);
    for (let i = 0; i < 11; i++) {
      const ts = i / 10, sx = -4.3 + ts * 7.2, sy = 0.45 + ts * 7.6;
      box(houseGroup, 0.82, 0.20, 2.8, sx, sy, 24.15, mats.deckBoard, true);
      // Clean vertical white triangular slat screen tucked strictly ABOVE the stringer under the 1st-fl beam
      const slatTop = 8.22;
      const slatH = slatTop - (sy + 0.25);
      if (slatH > 0.4) {
        box(houseGroup, 0.24, slatH, 0.12, sx, sy + 0.25 + slatH / 2, 25.55, mats.rail, false);
      }
    }

    // Master Left Balcony (x: -22.5..-18.0, z: -13.0..-3.5) with wide 1x4 pickets + 45-deg knee braces
    addRailing(-22.4, -12.9, -18.1, -12.9, 18.0, 3.2);
    addRailing(-22.4, -12.9, -22.4, -3.6, 18.0, 3.2);
    addRailing(-22.4, -3.6, -18.1, -3.6, 18.0, 3.2);
    box(houseGroup, 0.28, 0.85, 9.5, -22.4, 17.65, -8.25, mats.rail, true);
    [-4.0, -12.5].forEach((bz) => {
      box(houseGroup, 0.48, 17.5, 0.48, -22.1, 8.75, bz, mats.rail, true);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.6, 0.36), mats.rail);
      brace.position.set(-20.1, 15.6, bz); brace.rotation.z = 0.72; houseGroup.add(brace);
    });
  }

  function buildRoof(houseGroup, mats) {
    const ridgeH = 4.6, halfSpan = 17.5, slopeLen = Math.hypot(halfSpan, ridgeH), slopeAng = Math.atan2(ridgeH, halfSpan), roofW = 38.8;
    const rF = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.42, slopeLen), mats.roof);
    rF.position.set(0, 26.5 + ridgeH / 2 - 0.12, halfSpan / 2); rF.rotation.x = slopeAng; rF.castShadow = true; houseGroup.add(rF);
    const rR = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.42, slopeLen), mats.roof);
    rR.position.set(0, 26.5 + ridgeH / 2 - 0.12, -halfSpan / 2); rR.rotation.x = -slopeAng; rR.castShadow = true; houseGroup.add(rR);

    // Crisp burgundy roof fascia boards (front & rear eaves) + ridge cap
    box(houseGroup, roofW + 0.12, 0.56, 0.22, 0, 26.35, halfSpan, mats.trim, false);
    box(houseGroup, roofW + 0.12, 0.56, 0.22, 0, 26.35, -halfSpan, mats.trim, false);
    box(houseGroup, roofW + 0.12, 0.32, 0.55, 0, 26.5 + ridgeH + 0.02, 0, mats.trim, false);
    // White eave soffits closing the underside overhang
    box(houseGroup, roofW, 0.14, 1.55, 0, 26.22, 16.75, mats.rail, false);
    box(houseGroup, roofW, 0.14, 1.55, 0, 26.22, -16.75, mats.rail, false);

    // Gable end triangles + burgundy rake trim boards
    const gShape = new THREE.Shape(); gShape.moveTo(-16.1, 0); gShape.lineTo(16.1, 0); gShape.lineTo(0, ridgeH); gShape.closePath();
    const gGeom = new THREE.ExtrudeGeometry(gShape, { depth: 0.55, bevelEnabled: false });
    const gL = new THREE.Mesh(gGeom, mats.siding); gL.rotation.y = Math.PI / 2; gL.position.set(-18.25, 26.4, 0); houseGroup.add(gL);
    const gR = new THREE.Mesh(gGeom, mats.siding); gR.rotation.y = Math.PI / 2; gR.position.set(17.7, 26.4, 0); houseGroup.add(gR);

    // Realistic, properly proportioned stainless fireplace flue + flashing boot & rain cap (not an oversized smokestack)
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3.2, 14), mats.metal);
    chim.position.set(15.2, 28.9, 13.2); houseGroup.add(chim);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.34, 14), mats.metal);
    cap.position.set(15.2, 30.62, 13.2); houseGroup.add(cap);
    box(houseGroup, 1.35, 0.18, 1.35, 15.2, 27.55, 13.2, mats.dark, false);
  }

  window.HearthGeomExterior = { buildParcel, buildExteriorShell, buildDecksAndBalcony, buildRoof };
})();
