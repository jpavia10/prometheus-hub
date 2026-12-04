/* Hearth 3D Module 3: Config-Driven Exterior Architecture, Roof, Decks & Parcel */
(function () {
  "use strict";

  function box(par, w, h, d, x, y, z, mat, cast = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    par.add(m); return m;
  }

  function buildParcel(siteGroup, cfg, mats) {
    const lot = cfg.lot;
    if (!lot) return;
    const t = lot.terrain;
    const tGeo = new THREE.PlaneGeometry(lot.widthFt, lot.depthFt, t.segX, t.segZ);
    tGeo.rotateX(-Math.PI / 2);
    const tp = tGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const wx = tp.getX(i) + lot.cx, wz = tp.getZ(i) + lot.cz;
      let y = t.baseY;
      if (wz > t.streetZ) y = t.streetY;
      else if (wz > t.drivewayZStart && wx >= t.drivewayXMin && wx <= t.drivewayXMax) {
        const frac = Math.max(0, Math.min(1, (wz - t.drivewayZStart) / t.drivewayZLen));
        y = t.baseY - frac * t.drivewayDropY;
      } else if (wz < t.hillZStart) {
        y = Math.min(t.hillMaxY, (t.hillZStart - wz) * t.hillRiseScale);
      }
      tp.setXYZ(i, wx, y, wz);
    }
    tGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ color: "#bfb59f", roughness: 0.95 }));
    terrain.receiveShadow = true; siteGroup.add(terrain);

    const pl = lot.plinth;
    box(siteGroup, lot.widthFt + pl.pad, pl.height, lot.depthFt + pl.pad, lot.cx, pl.y, lot.cz, mats.plinthSlate, true);
    box(siteGroup, lot.widthFt + pl.brassPad, pl.brassHeight, lot.depthFt + pl.brassPad, lot.cx, pl.brassY, lot.cz, mats.plinthBrass, false);

    const drv = lot.driveway;
    const driveLen = Math.hypot(drv.run, drv.drop), driveSlope = Math.atan2(drv.drop, drv.run);
    const drive = new THREE.Mesh(new THREE.BoxGeometry(drv.w, drv.h, driveLen), mats.concrete);
    drive.position.set(drv.x, drv.y, drv.z); drive.rotation.x = driveSlope; drive.receiveShadow = true; siteGroup.add(drive);

    const drn = lot.drain;
    const drain = new THREE.Mesh(new THREE.BoxGeometry(drn.w, drn.h, drn.d), new THREE.MeshStandardMaterial({ color: "#3d444d", roughness: 0.4, metalness: 0.78 }));
    drain.position.set(drn.x, drn.y, drn.z); drain.rotation.x = driveSlope; siteGroup.add(drain);

    const wallMatMap = {
      cmu: mats.cmu,
      cap: new THREE.MeshStandardMaterial({ color: "#c4c8ce", roughness: 0.82 }),
      cedar: new THREE.MeshStandardMaterial({ color: "#8c765f", roughness: 0.88 }),
      whiteFence: new THREE.MeshStandardMaterial({ color: "#eae8e2", roughness: 0.74 })
    };
    (lot.retainingWalls || []).forEach((w) => box(siteGroup, w.w, w.h, w.d, w.x, w.y, w.z, wallMatMap[w.mat] || mats.cmu, true));
    (lot.fences || []).forEach((f) => box(siteGroup, f.w, f.h, f.d, f.x, f.y, f.z, wallMatMap[f.mat] || mats.cmu, true));
  }

  function buildOpening(houseGroup, axis, fixedPos, outDir, half, op, mats) {
    const uw = op.u1 - op.u0, oh = op.y1 - op.y0, mu = (op.u0 + op.u1) / 2, my = (op.y0 + op.y1) / 2;
    const g = new THREE.Group();
    if (axis === "z") { g.position.set(mu, my, fixedPos); g.rotation.y = outDir > 0 ? 0 : Math.PI; }
    else { g.position.set(fixedPos, my, mu); g.rotation.y = outDir > 0 ? Math.PI / 2 : -Math.PI / 2; }
    const f = half + 0.06;
    box(g, uw + 0.68, 0.36, 0.20, 0, oh / 2 + 0.16, f, mats.trim, false);
    box(g, 0.34, oh + 0.32, 0.20, -uw / 2 - 0.15, 0, f, mats.trim, false);
    box(g, 0.34, oh + 0.32, 0.20, uw / 2 + 0.15, 0, f, mats.trim, false);

    if (op.kind === "window" || op.kind === "slider") {
      if (op.kind === "window") box(g, uw + 0.80, 0.26, 0.36, 0, -oh / 2 - 0.13, f + 0.06, mats.trim, false);
      box(g, uw - 0.04, 0.14, 0.26, 0, oh / 2 - 0.07, 0.04, mats.dark, false);
      box(g, uw - 0.04, 0.14, 0.26, 0, -oh / 2 + 0.07, 0.04, mats.dark, false);
      box(g, 0.14, oh, 0.26, -uw / 2 + 0.07, 0, 0.04, mats.dark, false);
      box(g, 0.14, oh, 0.26, uw / 2 - 0.07, 0, 0.04, mats.dark, false);
      box(g, 0.16, oh - 0.14, 0.24, 0, 0, 0.04, mats.rail, false);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(uw - 0.18, oh - 0.18), mats.glass);
      pane.position.z = 0.01; g.add(pane);
    } else if (op.kind === "door") {
      box(g, uw - 0.08, oh - 0.08, 0.22, 0, 0, 0.04, mats.rail, true);
      box(g, uw + 0.2, 0.12, 0.55, 0, -oh / 2 + 0.04, 0.12, mats.dark, false);
      [-0.2, 0.2].forEach((px) => [-0.26, 0].forEach((py) => box(g, uw * 0.3, oh * 0.2, 0.05, uw * px, oh * py, 0.15, mats.deckBoard, false)));
      const fan = new THREE.Mesh(new THREE.CircleGeometry(uw * 0.29, 16, 0, Math.PI), mats.frostedGlass);
      fan.position.set(0, oh * 0.22, 0.17); g.add(fan);
      box(g, 0.12, 0.42, 0.18, uw * 0.38, -0.25, 0.18, mats.plinthBrass, false);
      box(g, 0.42, 0.85, 0.42, uw / 2 + 1.4, oh * 0.2, f + 0.26, mats.dark, false);
      box(g, 0.26, 0.52, 0.26, uw / 2 + 1.4, oh * 0.2, f + 0.26, new THREE.MeshBasicMaterial({ color: "#ffe3a8" }), false);
    } else if (op.kind === "garage") {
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

  function buildWallBand(houseGroup, axis, fixedPos, outDir, uMin, uMax, yMin, yMax, thick, openings, bands, mats) {
    if (bands && bands.length > 1) {
      bands.forEach(([b0, b1]) => {
        const subOps = (openings || []).filter((o) => ((o.y0 + o.y1) / 2) >= b0 && ((o.y0 + o.y1) / 2) < b1);
        buildWallBand(houseGroup, axis, fixedPos, outDir, uMin, uMax, b0, b1, thick, subOps, null, mats);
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
    const ext = cfg.exterior;
    if (!ext) return;
    const ops = cfg.openings || {};
    (ext.walls || []).forEach((w) => {
      buildWallBand(houseGroup, w.axis, w.fixedPos, w.outDir, w.uMin, w.uMax, w.yMin, w.yMax, ext.wallThickness, ops[w.openingsKey] || [], ext.floorBands, mats);
    });
    const bb = ext.bellyBandSpan;
    (ext.bellyBandYs || []).forEach((by) => {
      box(houseGroup, bb.w, bb.h, bb.thick, 0, by, bb.zOffset, mats.trim, false);
      box(houseGroup, bb.w, bb.h, bb.thick, 0, by, -bb.zOffset, mats.trim, false);
      box(houseGroup, bb.thick, bb.h, bb.d, -bb.xOffset, by, 0, mats.trim, false);
      box(houseGroup, bb.thick, bb.h, bb.d, bb.xOffset, by, 0, mats.trim, false);
    });
    (ext.cornerPosts || []).forEach(([cx, cz]) => {
      box(houseGroup, 0.36, ext.cornerPostHeight, 0.36, cx, ext.cornerPostHeight / 2, cz, mats.trim, false);
    });
    const ep = ext.electricalPanel;
    if (ep) {
      box(houseGroup, ep.box[0], ep.box[1], ep.box[2], ep.pos[0], ep.pos[1], ep.pos[2], mats.slabGray, true);
      const meter = new THREE.Mesh(new THREE.CylinderGeometry(ep.meterR, ep.meterR, ep.meterH, 12), mats.glass);
      meter.rotation.z = Math.PI / 2; meter.position.set(...ep.meterPos); houseGroup.add(meter);
    }
  }

  function addRailing(houseGroup, r, mats) {
    const len = Math.hypot(r.x2 - r.x1, r.z2 - r.z1), rg = new THREE.Group();
    rg.position.set((r.x1 + r.x2) / 2, r.y, (r.z1 + r.z2) / 2);
    rg.rotation.y = Math.atan2(r.x2 - r.x1, r.z2 - r.z1);
    box(rg, 0.48, 0.24, len + 0.15, 0, r.h, 0, mats.rail, true);
    box(rg, 0.22, 0.26, len, 0, r.h - 0.34, 0, mats.rail, false);
    box(rg, 0.22, 0.32, len, 0, 0.42, 0, mats.rail, false);
    for (let pz = -len / 2 + 0.38; pz < len / 2 - 0.28; pz += 0.56) {
      box(rg, 0.10, r.h - 0.32, 0.34, 0.14, r.h / 2 + 0.08, pz, mats.rail, true);
    }
    houseGroup.add(rg);
  }

  function buildDecksAndBalcony(houseGroup, cfg, mats) {
    const ext = cfg.exterior;
    if (!ext) return;
    const dk = ext.decks;
    if (dk) {
      (dk.supportPostXs || []).forEach((px) => {
        box(houseGroup, dk.lowerPost.size, dk.lowerPost.h, dk.lowerPost.size, px, dk.lowerPost.y, dk.supportPostZ, mats.trim, true);
        box(houseGroup, dk.upperPost.size, dk.upperPost.h, dk.upperPost.size, px, dk.upperPost.y, dk.supportPostZ, mats.rail, true);
      });
      (dk.rimJoistYs || []).forEach((ry) => {
        const rf = dk.rimFront;
        box(houseGroup, rf.w, rf.h, rf.d, rf.x, ry, rf.z, mats.rail, true);
        (dk.rimSides || []).forEach((rs) => box(houseGroup, rs.w, rs.h, rs.d, rs.x, ry, rs.z, mats.rail, true));
      });
      const ej = dk.exposedJoists;
      for (let jx = ej.xMin; jx <= ej.xMax; jx += ej.step) box(houseGroup, ej.w, ej.h, ej.d, jx, ej.y, ej.z, mats.rail, false);
      (dk.railings || []).forEach((r) => addRailing(houseGroup, r, mats));
      const up = dk.upperRailPost;
      (dk.upperRailPostXs || []).forEach((px) => box(houseGroup, up.size, up.h, up.size, px, up.y, up.z, mats.rail, true));
      const st = dk.exteriorStairs;
      if (st) {
        const stLen = Math.hypot(st.runX, st.riseY), stAng = Math.atan2(st.riseY, st.runX);
        const strg = new THREE.Mesh(new THREE.BoxGeometry(stLen, st.stringerH, st.stringerD), mats.rail);
        strg.position.set(...st.stringerPos); strg.rotation.z = stAng; strg.castShadow = true; houseGroup.add(strg);
        for (let i = 0; i < st.steps; i++) {
          const ts = i / (st.steps - 1), sx = st.xStart + ts * st.xSpan, sy = st.yStart + ts * st.ySpan;
          box(houseGroup, st.treadSize[0], st.treadSize[1], st.treadSize[2], sx, sy, st.treadZ, mats.deckBoard, true);
          const slatH = st.slatTopY - (sy + 0.25);
          if (slatH > 0.4) box(houseGroup, 0.24, slatH, 0.12, sx, sy + 0.25 + slatH / 2, st.slatZ, mats.rail, false);
        }
      }
    }
    const mb = ext.masterBalcony;
    if (mb) {
      (mb.railings || []).forEach((r) => addRailing(houseGroup, r, mats));
      box(houseGroup, mb.fascia.size[0], mb.fascia.size[1], mb.fascia.size[2], mb.fascia.pos[0], mb.fascia.pos[1], mb.fascia.pos[2], mats.rail, true);
      (mb.postZs || []).forEach((bz) => {
        box(houseGroup, mb.postSize, mb.postH, mb.postSize, mb.postX, mb.postY, bz, mats.rail, true);
        const brace = new THREE.Mesh(new THREE.BoxGeometry(...mb.braceSize), mats.rail);
        brace.position.set(mb.braceX, mb.braceY, bz); brace.rotation.z = mb.braceRotZ; houseGroup.add(brace);
      });
    }
  }

  function buildRoof(houseGroup, cfg, mats) {
    const rf = cfg.exterior && cfg.exterior.roof;
    if (!rf) return;
    const slopeLen = Math.hypot(rf.halfSpan, rf.ridgeH), slopeAng = Math.atan2(rf.ridgeH, rf.halfSpan);
    const rF = new THREE.Mesh(new THREE.BoxGeometry(rf.roofW, rf.thick, slopeLen), mats.roof);
    rF.position.set(0, rf.baseY + rf.ridgeH / 2 - 0.12, rf.halfSpan / 2); rF.rotation.x = slopeAng; rF.castShadow = true; houseGroup.add(rF);
    const rR = new THREE.Mesh(new THREE.BoxGeometry(rf.roofW, rf.thick, slopeLen), mats.roof);
    rR.position.set(0, rf.baseY + rf.ridgeH / 2 - 0.12, -rf.halfSpan / 2); rR.rotation.x = -slopeAng; rR.castShadow = true; houseGroup.add(rR);
    box(houseGroup, rf.roofW + 0.12, rf.fasciaH, rf.fasciaD, 0, rf.fasciaY, rf.halfSpan, mats.trim, false);
    box(houseGroup, rf.roofW + 0.12, rf.fasciaH, rf.fasciaD, 0, rf.fasciaY, -rf.halfSpan, mats.trim, false);
    box(houseGroup, rf.roofW + 0.12, rf.ridgeCapH, rf.ridgeCapD, 0, rf.baseY + rf.ridgeH + 0.02, 0, mats.trim, false);
    box(houseGroup, rf.roofW, 0.14, rf.soffitD, 0, rf.soffitY, rf.soffitZ, mats.rail, false);
    box(houseGroup, rf.roofW, 0.14, rf.soffitD, 0, rf.soffitY, -rf.soffitZ, mats.rail, false);
    const gShape = new THREE.Shape(); gShape.moveTo(-rf.gableHalfSpan, 0); gShape.lineTo(rf.gableHalfSpan, 0); gShape.lineTo(0, rf.ridgeH); gShape.closePath();
    const gGeom = new THREE.ExtrudeGeometry(gShape, { depth: rf.gableDepth, bevelEnabled: false });
    const gL = new THREE.Mesh(gGeom, mats.siding); gL.rotation.y = Math.PI / 2; gL.position.set(rf.gableLeftX, rf.gableY, 0); houseGroup.add(gL);
    const gR = new THREE.Mesh(gGeom, mats.siding); gR.rotation.y = Math.PI / 2; gR.position.set(rf.gableRightX, rf.gableY, 0); houseGroup.add(gR);
    const ch = rf.chimney;
    if (ch) {
      const chim = new THREE.Mesh(new THREE.CylinderGeometry(ch.r, ch.r, ch.h, 14), mats.metal);
      chim.position.set(ch.x, ch.y, ch.z); houseGroup.add(chim);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(ch.capR, ch.capH, 14), mats.metal);
      cap.position.set(ch.x, ch.capY, ch.z); houseGroup.add(cap);
      box(houseGroup, ch.bootSize[0], ch.bootSize[1], ch.bootSize[2], ch.x, ch.bootY, ch.z, mats.dark, false);
    }
  }

  window.HearthGeomExterior = { buildParcel, buildExteriorShell, buildDecksAndBalcony, buildRoof };
})();
