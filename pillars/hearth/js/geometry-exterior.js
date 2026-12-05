/* Hearth 3D Module 3: Config-Driven Exterior Architecture, Roof, Decks & Parcel (instanced planks, pickets and pines from Gemini v19; every placement in data/house-config.json) */
(function () {
  "use strict";

  function box(par, w, h, d, x, y, z, mat, cast = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    par.add(m); return m;
  }

  let _dummy = null;
  function dummy() { return _dummy || (_dummy = new THREE.Object3D()); }

  function cyl(par, rt, rb, h, seg, x, y, z, mat, cast = true) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    par.add(m); return m;
  }

  // Batch repeated identical unit boxes into a single GPU InstancedMesh draw call
  function buildInstancedBoxes(par, items, mat, cast = true) {
    if (!items.length) return null;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    im.castShadow = cast; im.receiveShadow = true;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy().position.set(it.x, it.y, it.z);
      dummy().rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      dummy().scale.set(it.sx, it.sy, it.sz);
      dummy().updateMatrix();
      im.setMatrixAt(i, dummy().matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    par.add(im);
    return im;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Collect organic Frazier Park Ponderosa Pine foliage into 3 GPU InstancedMeshes (ZERO toy cones, minimal draw calls!)
  function collectOrganicPine(par, x, y, z, scale, seed, mats, buckets) {
    const rng = mulberry32(seed);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const segs = 4;
    const totalH = 19.0 * scale;
    let cx = 0, cz = 0;
    for (let i = 0; i < segs; i++) {
      const h = totalH / segs;
      const rBot = (0.72 - i * 0.14) * scale;
      const rTop = (0.58 - i * 0.13) * scale;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h + 0.15, 9), mats.pineBark);
      const tiltX = (rng() - 0.5) * 0.06;
      const tiltZ = (rng() - 0.5) * 0.06;
      seg.position.set(cx, i * h + h / 2, cz);
      seg.rotation.set(tiltX, 0, tiltZ);
      seg.castShadow = true; seg.receiveShadow = true;
      g.add(seg);
      cx += Math.sin(tiltZ) * h * 0.4;
      cz += Math.sin(tiltX) * h * 0.4;
    }

    const layers = 6;
    for (let ly = 0; ly < layers; ly++) {
      const t = ly / (layers - 1);
      const yBase = (6.8 + t * 12.2) * scale;
      const maxRad = (4.6 * (1 - t * 0.68) + 0.6) * scale;
      const boughs = ly === layers - 1 ? 3 : (5 + Math.floor(rng() * 3));
      for (let b = 0; b < boughs; b++) {
        const ang = (b / boughs) * Math.PI * 2 + ly * 0.95 + (rng() - 0.5) * 0.45;
        const dist = maxRad * (0.55 + rng() * 0.45);
        if (ly < layers - 1) {
          const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.14 * scale, dist, 6), mats.pineBark);
          limb.position.set(Math.cos(ang) * dist * 0.45, yBase - 0.25 * scale, Math.sin(ang) * dist * 0.45);
          limb.rotation.z = -Math.cos(ang) * 1.18;
          limb.rotation.x = Math.sin(ang) * 1.18;
          g.add(limb);
        }
        for (let k = 0; k < 2; k++) {
          const d2 = dist * (k === 0 ? 0.62 : 1.0);
          const pr = (1.15 + (1 - t) * 1.15) * (0.78 + rng() * 0.42) * scale;
          const bIdx = Math.floor(rng() * 3);
          buckets[bIdx].push({
            x: x + Math.cos(ang) * d2 + (rng() - 0.5) * 0.5 * scale,
            y: y + yBase + (rng() - 0.5) * 0.85 * scale,
            z: z + Math.sin(ang) * d2 + (rng() - 0.5) * 0.5 * scale,
            rx: rng() * 0.5, ry: rng() * Math.PI, rz: rng() * 0.5,
            sx: pr * (1.1 + rng() * 0.3), sy: pr * (0.52 + rng() * 0.22), sz: pr * (1.1 + rng() * 0.3)
          });
        }
      }
    }
    buckets[1].push({
      x: x + cx, y: y + 19.6 * scale, z: z + cz,
      rx: 0, ry: rng() * Math.PI, rz: 0,
      sx: 1.4 * scale, sy: 1.3 * scale, sz: 1.4 * scale
    });
    par.add(g);
  }

  function addShrub(par, x, y, z, scale, seed, mats) {
    const rng = mulberry32(seed);
    const geo = new THREE.IcosahedronGeometry(1.0, 1);
    const g = new THREE.Group(); g.position.set(x, y, z);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(geo, i % 2 === 0 ? mats.bushLeaf : mats.pineNeedleB);
      const r = (0.75 + rng() * 0.55) * scale;
      m.scale.set(r * 1.25, r * 0.72, r * 1.15);
      m.position.set((rng() - 0.5) * 1.4 * scale, r * 0.45, (rng() - 0.5) * 1.4 * scale);
      m.castShadow = true; m.receiveShadow = true;
      g.add(m);
    }
    par.add(g);
  }

  function addBoulder(par, x, y, z, rx, ry, rz, mats) {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), mats.boulder);
    b.position.set(x, y, z); b.scale.set(rx, ry, rz);
    b.rotation.set(0.3, x * 0.4, 0.2);
    b.castShadow = true; b.receiveShadow = true;
    par.add(b);
  }

  // Ground height of the lot at (x, z), from the config's terrain (the same rule the terrain mesh uses)
  function groundY(lot, x, z) {
    const t = lot && lot.terrain; if (!t) return 0;
    if (z > t.streetZ) return t.streetY;
    if (z > t.drivewayZStart && x >= t.drivewayXMin && x <= t.drivewayXMax) return t.baseY - Math.max(0, Math.min(1, (z - t.drivewayZStart) / t.drivewayZLen)) * t.drivewayDropY;
    if (z < t.hillZStart) return Math.min(t.hillMaxY, (t.hillZStart - z) * t.hillRiseScale);
    return t.baseY;
  }

  // A plain primitive from the config: {kind: "box"|"cyl", size | rt rb h seg, pos, rot?, mat}
  function prim(par, e, mats) {
    const mat = mats[e.mat] || mats.rail;
    const m = e.kind === "cyl" ? cyl(par, e.rt, e.rb == null ? e.rt : e.rb, e.h, e.seg || 12, e.pos[0], e.pos[1], e.pos[2], mat, e.cast !== false)
      : box(par, e.size[0], e.size[1], e.size[2], e.pos[0], e.pos[1], e.pos[2], mat, e.cast !== false);
    if (e.rot) m.rotation.set(e.rot[0], e.rot[1], e.rot[2]);
    return m;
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
    const terrain = new THREE.Mesh(tGeo, mats.terrain || new THREE.MeshStandardMaterial({ color: "#bfb59f", roughness: 0.95 }));
    terrain.receiveShadow = true; siteGroup.add(terrain);

    const pl = lot.plinth;
    box(siteGroup, lot.widthFt + pl.pad, pl.height, lot.depthFt + pl.pad, lot.cx, pl.y, lot.cz, mats.plinthSlate, true);
    box(siteGroup, lot.widthFt + pl.brassPad, pl.brassHeight, lot.depthFt + pl.brassPad, lot.cx, pl.brassY, lot.cz, mats.plinthBrass, false);

    const drv = lot.driveway;
    const driveLen = Math.hypot(drv.run, drv.drop), driveSlope = Math.atan2(drv.drop, drv.run);
    const drive = new THREE.Mesh(new THREE.BoxGeometry(drv.w, drv.h, driveLen), mats.concrete);
    drive.position.set(drv.x, drv.y, drv.z); drive.rotation.x = driveSlope; drive.receiveShadow = true; siteGroup.add(drive);
    (drv.curbXs || []).forEach((cx) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, driveLen), mats.concrete);
      curb.position.set(cx, drv.y + 0.1, drv.z); curb.rotation.x = driveSlope; curb.castShadow = true; curb.receiveShadow = true; siteGroup.add(curb);
    });

    const drn = lot.drain;
    const drain = new THREE.Mesh(new THREE.BoxGeometry(drn.w, drn.h, drn.d), new THREE.MeshStandardMaterial({ color: "#3d444d", roughness: 0.4, metalness: 0.78 }));
    drain.position.set(drn.x, drn.y, drn.z); drain.rotation.x = driveSlope; siteGroup.add(drain);

    const wallMatMap = {
      cmu: mats.cmu,
      cap: new THREE.MeshStandardMaterial({ color: "#cfd3d8", roughness: 0.76 }),
      cedar: mats.cedarFence || new THREE.MeshStandardMaterial({ color: "#8c765f", roughness: 0.88 }),
      whiteFence: mats.whiteFence || new THREE.MeshStandardMaterial({ color: "#eae8e2", roughness: 0.74 })
    };
    const wm = (n) => wallMatMap[n] || mats[n] || mats.cmu;
    (lot.retainingWalls || []).forEach((w) => box(siteGroup, w.w, w.h, w.d, w.x, w.y, w.z, wm(w.mat), true));
    (lot.fences || []).forEach((f) => box(siteGroup, f.w, f.h, f.d, f.x, f.y, f.z, wm(f.mat), f.cast !== false));

    // Fence posts, one instanced draw call per run: along an axis every `step` ft, or at listed points; y from the ground when not given
    (lot.fencePosts || []).forEach((fp) => {
      const pts = fp.points ? fp.points.slice() : [];
      if (!fp.points) for (let u = fp.from; u <= fp.to + 1e-6; u += fp.step) pts.push(fp.axis === "z" ? [fp.fixed, u] : [u, fp.fixed]);
      const items = pts.map(([x, z]) => ({ x, z, y: fp.y != null ? fp.y : groundY(lot, x, z) + fp.size[1] / 2, sx: fp.size[0], sy: fp.size[1], sz: fp.size[2] }));
      buildInstancedBoxes(siteGroup, items, mats[fp.mat] || mats.woodRail, fp.cast !== false);
    });

    const mb = lot.mailbox;
    if (mb) {
      box(siteGroup, 0.38, 4.1, 0.38, mb.x, mb.y, mb.z, mats.woodRail, true);
      box(siteGroup, 0.85, 0.78, 1.65, mb.x, mb.y + 2.2, mb.z + 0.3, mats.dark, true);
      const mbTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.65, 12, 1, false, 0, Math.PI), mats.dark);
      mbTop.rotation.x = Math.PI / 2; mbTop.position.set(mb.x, mb.y + 2.59, mb.z + 0.3); siteGroup.add(mbTop);
    }

    // Ponderosa pines: trunks as meshes, every needle tuft in 3 instanced draw calls (Gemini v19)
    if ((lot.trees || []).length && mats.pineBark) {
      const buckets = [[], [], []];
      lot.trees.forEach((t) => collectOrganicPine(siteGroup, t.x, t.y != null ? t.y : groundY(lot, t.x, t.z) - 0.1, t.z, t.scale || 1, t.seed || 1, mats, buckets));
      const needleMats = [mats.pineNeedleA, mats.pineNeedleB, mats.pineNeedleC], clusterGeo = new THREE.IcosahedronGeometry(1.0, 1);
      buckets.forEach((items, bi) => {
        if (!items.length) return;
        const im = new THREE.InstancedMesh(clusterGeo, needleMats[bi], items.length);
        im.castShadow = true; im.receiveShadow = true;
        items.forEach((it, i) => { dummy().position.set(it.x, it.y, it.z); dummy().rotation.set(it.rx, it.ry, it.rz); dummy().scale.set(it.sx, it.sy, it.sz); dummy().updateMatrix(); im.setMatrixAt(i, dummy().matrix); });
        im.instanceMatrix.needsUpdate = true; siteGroup.add(im);
      });
    }
    if (mats.bushLeaf) (lot.shrubs || []).forEach((b) => addShrub(siteGroup, b.x, b.y != null ? b.y : groundY(lot, b.x, b.z), b.z, b.scale || 1, b.seed || 7, mats));
    if (mats.boulder) (lot.boulders || []).forEach((b) => addBoulder(siteGroup, b.x, b.y != null ? b.y : groundY(lot, b.x, b.z) + 0.2, b.z, b.size[0], b.size[1], b.size[2], mats));
  }

  function buildOpening(houseGroup, axis, fixedPos, outDir, half, op, mats) {
    const uw = op.u1 - op.u0, oh = op.y1 - op.y0, mu = (op.u0 + op.u1) / 2, my = (op.y0 + op.y1) / 2;
    const g = new THREE.Group();
    if (axis === "z") { g.position.set(mu, my, fixedPos); g.rotation.y = outDir > 0 ? 0 : Math.PI; }
    else { g.position.set(fixedPos, my, mu); g.rotation.y = outDir > 0 ? Math.PI / 2 : -Math.PI / 2; }
    const f = half + 0.08;
    const inner = -half - 0.04;

    box(g, uw + 0.76, 0.38, 0.22, 0, oh / 2 + 0.17, f, mats.trim, false);
    box(g, uw + 0.88, 0.10, 0.30, 0, oh / 2 + 0.38, f + 0.05, mats.trim, false);
    box(g, 0.34, oh + 0.32, 0.20, -uw / 2 - 0.15, 0, f, mats.trim, false);
    box(g, 0.34, oh + 0.32, 0.20, uw / 2 + 0.15, 0, f, mats.trim, false);

    // Interior white reveal jambs & sill
    box(g, uw + 0.34, 0.18, 0.12, 0, oh / 2 + 0.09, inner, mats.rail, false);
    box(g, 0.18, oh + 0.18, 0.12, -uw / 2 - 0.08, 0, inner, mats.rail, false);
    box(g, 0.18, oh + 0.18, 0.12, uw / 2 + 0.08, 0, inner, mats.rail, false);

    if (op.kind === "window" || op.kind === "slider") {
      if (op.kind === "window") {
        box(g, uw + 0.86, 0.26, 0.42, 0, -oh / 2 - 0.13, f + 0.06, mats.trim, false);
        box(g, uw + 0.44, 0.14, 0.32, 0, -oh / 2 - 0.06, inner + 0.08, mats.rail, false);
      }
      box(g, uw - 0.02, 0.16, 0.34, 0, oh / 2 - 0.08, 0.02, mats.dark, false);
      box(g, uw - 0.02, 0.16, 0.34, 0, -oh / 2 + 0.08, 0.02, mats.dark, false);
      box(g, 0.16, oh, 0.34, -uw / 2 + 0.08, 0, 0.02, mats.dark, false);
      box(g, 0.16, oh, 0.34, uw / 2 - 0.08, 0, 0.02, mats.dark, false);
      box(g, 0.14, oh - 0.16, 0.26, 0, 0, 0.04, mats.rail, false);
      if (op.kind === "slider") box(g, 0.08, 0.65, 0.16, 0.24, -0.3, 0.14, mats.dark, false);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(uw - 0.18, oh - 0.18), mats.glass);
      pane.position.z = 0.02; g.add(pane);
    } else if (op.kind === "door") {
      box(g, uw - 0.08, oh - 0.08, 0.22, 0, 0, 0.04, mats.rail, true);
      box(g, uw + 0.24, 0.14, 0.62, 0, -oh / 2 + 0.04, 0.14, mats.dark, false);
      [-0.62, 0.62].forEach((px) => [-1.75, 0.0].forEach((py) => box(g, 0.92, 1.35, 0.07, px, py, 0.16, mats.deckBoard, false)));
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.92, 18, 0, Math.PI), mats.frostedGlass);
      fan.position.set(0, oh * 0.22, 0.18); g.add(fan);
      box(g, 0.12, 0.44, 0.18, uw / 2 - 0.32, -0.25, 0.18, mats.brassFixture, false);
      box(g, 0.42, 0.88, 0.42, uw / 2 + 1.4, 1.35, f + 0.26, mats.dark, false);
      box(g, 0.26, 0.54, 0.26, uw / 2 + 1.4, 1.32, f + 0.26, new THREE.MeshBasicMaterial({ color: "#ffe3a8" }), false);
    } else if (op.kind === "garage") {
      box(g, uw - 0.1, oh - 0.1, 0.24, 0, 0, -0.02, mats.deckBoard, true);
      const seamMat = new THREE.MeshStandardMaterial({ color: "#9da2a8", roughness: 0.72 });
      for (let r = 0; r < 4; r++) {
        const py = -oh / 2 + (r + 0.5) * (oh / 4);
        box(g, uw - 0.12, 0.07, 0.28, 0, py - oh / 8, 0, seamMat, false);
        if (r === 3) {
          for (let c = 0; c < 4; c++) {
            const lx = -uw / 2 + (c + 0.5) * (uw / 4);
            box(g, uw / 4 - 0.42, oh / 4 - 0.52, 0.08, lx, py, 0.12, mats.frostedGlass, false);
          }
        }
      }
      box(g, 0.36, 0.76, 0.36, uw / 2 + 1.1, oh / 2 - 0.8, f + 0.22, mats.dark, false);
      box(g, 0.22, 0.44, 0.22, uw / 2 + 1.1, oh / 2 - 0.82, f + 0.22, new THREE.MeshBasicMaterial({ color: "#ffe3a8" }), false);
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
      if (ep.mast) box(houseGroup, ep.mast.size[0], ep.mast.size[1], ep.mast.size[2], ep.mast.pos[0], ep.mast.pos[1], ep.mast.pos[2], mats.metal, false);
    }
    if (ext.slab) box(houseGroup, ext.slab.size[0], ext.slab.size[1], ext.slab.size[2], ext.slab.pos[0], ext.slab.pos[1], ext.slab.pos[2], mats.concrete, false);
    (ext.extras || []).forEach((e) => prim(houseGroup, e, mats));
  }

  // A railing: cap, rails and frame are meshes; its pickets go into `pickets` for one instanced draw call
  function addRailing(houseGroup, r, mats, pickets) {
    const len = Math.hypot(r.x2 - r.x1, r.z2 - r.z1), ang = Math.atan2(r.x2 - r.x1, r.z2 - r.z1);
    const mx = (r.x1 + r.x2) / 2, mz = (r.z1 + r.z2) / 2, rg = new THREE.Group();
    rg.position.set(mx, r.y, mz); rg.rotation.y = ang;
    box(rg, 0.50, 0.24, len + 0.15, 0, r.h, 0, mats.rail, true);
    box(rg, 0.22, 0.26, len, 0, r.h - 0.34, 0, mats.rail, false);
    box(rg, 0.22, 0.32, len, 0, 0.48, 0, mats.rail, false);
    box(rg, 0.16, 0.14, len, 0, 0.26, 0, mats.rail, false);
    houseGroup.add(rg);
    const cosA = Math.cos(ang), sinA = Math.sin(ang);
    for (let pz = -len / 2 + 0.38; pz < len / 2 - 0.28; pz += 0.54) {
      pickets.push({ x: mx + 0.14 * cosA + pz * sinA, y: r.y + r.h / 2 + 0.08, z: mz - 0.14 * sinA + pz * cosA, ry: ang, sx: 0.10, sy: r.h - 0.34, sz: 0.32 });
    }
  }

  // Deck boards: `courses` planks across the field, under them a dark gap layer (Gemini v19's 21-course decks)
  function collectPlankField(houseGroup, f, mats, planks) {
    const w = f.xMax - f.xMin, d = f.zMax - f.zMin, cx = (f.xMin + f.xMax) / 2;
    const pitch = d / f.courses, plankD = pitch - 0.045;
    box(houseGroup, w - 0.2, 0.08, d - 0.2, cx, f.topY - 0.10, (f.zMin + f.zMax) / 2, mats.dark, false);
    for (let i = 0; i < f.courses; i++) planks.push({ x: cx, y: f.topY, z: f.zMin + (i + 0.5) * pitch, sx: w - 0.12, sy: 0.14, sz: plankD });
  }

  function buildDecksAndBalcony(houseGroup, cfg, mats) {
    const ext = cfg.exterior;
    if (!ext) return;
    const planks = [], pickets = [], joists = [];
    const dk = ext.decks;
    if (dk) {
      (dk.plankFields || []).forEach((f) => collectPlankField(houseGroup, f, mats, planks));
      (dk.supportPostXs || []).forEach((px) => {
        const ft = dk.footing;
        if (ft) cyl(houseGroup, ft.r, ft.rb || ft.r, ft.h, 14, px, ft.y, dk.supportPostZ, mats.concrete, true);
        box(houseGroup, dk.lowerPost.size, dk.lowerPost.h, dk.lowerPost.size, px, dk.lowerPost.y, dk.supportPostZ, mats.trim, true);
        box(houseGroup, dk.upperPost.size, dk.upperPost.h, dk.upperPost.size, px, dk.upperPost.y, dk.supportPostZ, mats.rail, true);
      });
      (dk.girderYs || []).forEach((gy) => box(houseGroup, dk.rimFront.w, 0.85, 0.58, dk.rimFront.x, gy, dk.supportPostZ, mats.rail, true));
      (dk.rimJoistYs || []).forEach((ry) => {
        const rf = dk.rimFront;
        box(houseGroup, rf.w, rf.h, rf.d, rf.x, ry, rf.z, mats.rail, true);
        (dk.rimSides || []).forEach((rs) => box(houseGroup, rs.w, rs.h, rs.d, rs.x, ry, rs.z, mats.rail, true));
      });
      const ej = dk.exposedJoists;
      for (let jx = ej.xMin; jx <= ej.xMax + 1e-6; jx += ej.step) joists.push({ x: jx, y: ej.y, z: ej.z, sx: ej.w, sy: ej.h, sz: ej.d });
      (dk.railings || []).forEach((r) => addRailing(houseGroup, r, mats, pickets));
      const up = dk.upperRailPost;
      (dk.upperRailPostXs || []).forEach((px) => {
        box(houseGroup, up.size, up.h, up.size, px, up.y, up.z, mats.rail, true);
        if (up.cap) {
          box(houseGroup, up.size + 0.12, 0.12, up.size + 0.12, px, up.y + up.h / 2 + 0.06, up.z, mats.rail, false);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.16, 4), mats.rail);
          cap.rotation.y = Math.PI / 4; cap.position.set(px, up.y + up.h / 2 + 0.2, up.z); houseGroup.add(cap);
        }
      });
      (dk.extras || []).forEach((e) => prim(houseGroup, e, mats));
      const st = dk.exteriorStairs;
      if (st) {
        if (st.landing) box(houseGroup, st.landing.size[0], st.landing.size[1], st.landing.size[2], st.landing.pos[0], st.landing.pos[1], st.landing.pos[2], mats.concrete, false);
        const stLen = Math.hypot(st.runX, st.riseY), stAng = Math.atan2(st.riseY, st.runX);
        const strg = new THREE.Mesh(new THREE.BoxGeometry(stLen, st.stringerH, st.stringerD), mats.rail);
        strg.position.set(...st.stringerPos); strg.rotation.z = stAng; strg.castShadow = true; houseGroup.add(strg);
        if (st.handrailRise) {
          const hr = new THREE.Mesh(new THREE.BoxGeometry(stLen, 0.22, 0.24), mats.rail);
          hr.position.set(st.stringerPos[0], st.stringerPos[1] + st.handrailRise, st.stringerPos[2]); hr.rotation.z = stAng; houseGroup.add(hr);
        }
        for (let i = 0; i < st.steps; i++) {
          const ts = i / (st.steps - 1), sx = st.xStart + ts * st.xSpan, sy = st.yStart + ts * st.ySpan;
          planks.push({ x: sx, y: sy, z: st.treadZ, sx: st.treadSize[0], sy: st.treadSize[1], sz: st.treadSize[2] });
          const slatH = st.slatTopY - (sy + 0.25);
          if (slatH > 0.4) pickets.push({ x: sx, y: sy + 0.25 + slatH / 2, z: st.slatZ, sx: 0.24, sy: slatH, sz: 0.12 });
        }
      }
    }
    const mb = ext.masterBalcony;
    if (mb) {
      if (mb.plankField) collectPlankField(houseGroup, mb.plankField, mats, planks);
      (mb.railings || []).forEach((r) => addRailing(houseGroup, r, mats, pickets));
      box(houseGroup, mb.fascia.size[0], mb.fascia.size[1], mb.fascia.size[2], mb.fascia.pos[0], mb.fascia.pos[1], mb.fascia.pos[2], mats.rail, true);
      (mb.postZs || []).forEach((bz) => {
        box(houseGroup, mb.postSize, mb.postH, mb.postSize, mb.postX, mb.postY, bz, mats.rail, true);
        const brace = new THREE.Mesh(new THREE.BoxGeometry(...mb.braceSize), mats.rail);
        brace.position.set(mb.braceX, mb.braceY, bz); brace.rotation.z = mb.braceRotZ; houseGroup.add(brace);
      });
    }
    // every plank, picket and joist in three draw calls (Gemini v19: about 230 meshes down to 3)
    buildInstancedBoxes(houseGroup, planks, mats.deckBoard, true);
    buildInstancedBoxes(houseGroup, pickets, mats.rail, true);
    buildInstancedBoxes(houseGroup, joists, mats.rail, false);
  }

  function buildRoof(houseGroup, cfg, mats) {
    const rf = cfg.exterior && cfg.exterior.roof;
    if (!rf) return;
    const slopeLen = Math.hypot(rf.halfSpan, rf.ridgeH), slopeAng = Math.atan2(rf.ridgeH, rf.halfSpan);
    const rF = new THREE.Mesh(new THREE.BoxGeometry(rf.roofW, rf.thick, slopeLen), mats.roof);
    rF.position.set(0, rf.baseY + rf.ridgeH / 2 - 0.12, rf.halfSpan / 2); rF.rotation.x = slopeAng; rF.castShadow = true; rF.receiveShadow = true; houseGroup.add(rF);
    const rR = new THREE.Mesh(new THREE.BoxGeometry(rf.roofW, rf.thick, slopeLen), mats.roof);
    rR.position.set(0, rf.baseY + rf.ridgeH / 2 - 0.12, -rf.halfSpan / 2); rR.rotation.x = -slopeAng; rR.castShadow = true; rR.receiveShadow = true; houseGroup.add(rR);
    box(houseGroup, rf.roofW + 0.12, rf.fasciaH, rf.fasciaD, 0, rf.fasciaY, rf.halfSpan, mats.trim, false);
    box(houseGroup, rf.roofW + 0.12, rf.fasciaH, rf.fasciaD, 0, rf.fasciaY, -rf.halfSpan, mats.trim, false);
    box(houseGroup, rf.roofW + 0.12, rf.ridgeCapH, rf.ridgeCapD, 0, rf.baseY + rf.ridgeH + 0.02, 0, mats.trim, false);
    box(houseGroup, rf.roofW, 0.14, rf.soffitD, 0, rf.soffitY, rf.soffitZ, mats.rail, false);
    box(houseGroup, rf.roofW, 0.14, rf.soffitD, 0, rf.soffitY, -rf.soffitZ, mats.rail, false);
    const gu = rf.gutter;                        // gutters, downspouts, rake boards, gable vents and plumbing vents (Gemini v19)
    if (gu) [1, -1].forEach((sd) => box(houseGroup, rf.roofW + 0.22, gu.h, gu.d, 0, gu.y, sd * (rf.halfSpan + gu.out), mats.dark, false));
    const ds = rf.downspouts;
    if (ds) ds.at.forEach(([dx, dz]) => box(houseGroup, ds.size, ds.h, ds.size, dx, ds.y, dz, mats.dark, false));
    const rk = rf.rakes;
    if (rk) rk.xs.forEach((gx) => [1, -1].forEach((sd) => {
      const rake = new THREE.Mesh(new THREE.BoxGeometry(rk.w, rk.h, slopeLen + 0.22), mats.trim);
      rake.position.set(gx, rf.baseY + rf.ridgeH / 2 - 0.18, sd * rf.halfSpan / 2); rake.rotation.x = sd * slopeAng; houseGroup.add(rake);
    }));
    const gv = rf.gableVents;
    if (gv) gv.xs.forEach((vx) => { box(houseGroup, 0.22, 1.35, 2.2, vx, gv.y, 0, mats.trim, false); box(houseGroup, 0.26, 1.0, 1.85, vx, gv.y, 0, mats.dark, false); });
    (rf.vents || []).forEach((v) => cyl(houseGroup, v.r, v.r, v.h, 10, v.x, v.y, v.z, mats.dark, false));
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
