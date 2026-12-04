/* Hearth 3D Module 4: Config-Driven Interior Rooms, Framed Doorways, Stairs & Fixtures */
(function () {
  "use strict";

  function box(par, w, h, d, x, y, z, mat, cast = true, ud = null) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
    if (ud) m.userData = ud;
    par.add(m); return m;
  }

  function addPartitionWithDoor(par, p, mats) {
    const matWall = mats[p.mat] || mats.drywall;
    const matTrim = mats.rail;
    const thick = 0.28;
    const d0 = p.doorCenter - p.doorW / 2, d1 = p.doorCenter + p.doorW / 2;
    const seg = (a, b, y0, y1) => {
      const du = b - a, dy = y1 - y0;
      if (du < 0.08 || dy < 0.08) return;
      if (p.axis === "x") box(par, thick, dy, du, p.fixedPos, (y0 + y1) / 2, (a + b) / 2, matWall, false);
      else box(par, du, dy, thick, (a + b) / 2, (y0 + y1) / 2, p.fixedPos, matWall, false);
    };
    if (p.doorW > 0) {
      seg(p.u0, d0, p.floorY, p.floorY + p.wallH);
      seg(d1, p.u1, p.floorY, p.floorY + p.wallH);
      seg(d0, d1, p.floorY + p.doorH, p.floorY + p.wallH);
      if (p.axis === "x") {
        box(par, 0.36, p.doorH, 0.14, p.fixedPos, p.floorY + p.doorH / 2, d0, matTrim, false);
        box(par, 0.36, p.doorH, 0.14, p.fixedPos, p.floorY + p.doorH / 2, d1, matTrim, false);
        box(par, 0.36, 0.16, p.doorW + 0.24, p.fixedPos, p.floorY + p.doorH + 0.06, p.doorCenter, matTrim, false);
      } else {
        box(par, 0.14, p.doorH, 0.36, d0, p.floorY + p.doorH / 2, p.fixedPos, matTrim, false);
        box(par, 0.14, p.doorH, 0.36, d1, p.floorY + p.doorH / 2, p.fixedPos, matTrim, false);
        box(par, p.doorW + 0.24, 0.16, 0.36, p.doorCenter, p.floorY + p.doorH + 0.06, p.fixedPos, matTrim, false);
      }
    } else {
      seg(p.u0, p.u1, p.floorY, p.floorY + p.wallH);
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
      const mat = mats[st.mat] || mats.woodRail;
      const ud = { roomId: st.roomId, floor: st.floor };
      for (let i = 0; i < st.steps; i++) {
        const t = st.steps > 1 ? i / (st.steps - 1) : 0;
        const sy = st.yStart + t * st.ySpan, sz = st.zStart + t * st.zSpan;
        box(houseGroup, st.treadSize[0], st.treadSize[1], st.treadSize[2], st.x, sy, sz, mat, true, ud);
        if (st.handrail && i % 2 === 0) {
          box(houseGroup, 0.10, st.handrail.spindleH, 0.10, st.handrail.x, sy + st.handrail.spindleOffsetY, sz, mat, false);
        }
      }
      if (st.handrail) {
        const hr = st.handrail, rLen = Math.hypot(hr.run, hr.rise), rAng = Math.atan2(hr.rise, hr.run);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, rLen), mat);
        rail.position.set(hr.x, hr.y, hr.z); rail.rotation.x = rAng; houseGroup.add(rail);
      }
      if (st.safetyGate) {
        const g = st.safetyGate;
        box(houseGroup, g.size[0], g.size[1], g.size[2], g.pos[0], g.pos[1], g.pos[2], mats[g.mat] || mats.rail, false, { roomId: g.roomId, floor: g.floor });
      }
    });
  }

  function buildFurnitureAndFixtures(houseGroup, cfg, mats) {
    (cfg.fixtures || []).forEach((fx) => {
      const ud = { roomId: fx.roomId, floor: fx.floor };
      if (fx.kind === "box") {
        box(houseGroup, fx.size[0], fx.size[1], fx.size[2], fx.pos[0], fx.pos[1], fx.pos[2], mats[fx.mat] || mats.woodRail, fx.cast !== false, ud);
      } else if (fx.kind === "cylinder") {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(fx.r, fx.r, fx.h, 16), mats[fx.mat] || mats.metal);
        m.position.set(...fx.pos); m.userData = ud; houseGroup.add(m);
      } else if (fx.kind === "bed") {
        const g = new THREE.Group(); g.position.set(...fx.pos); g.rotation.y = fx.rotY || 0;
        box(g, fx.w, 0.7, fx.l, 0, 0.35, 0, mats.woodRail, true);
        box(g, fx.w - 0.3, 0.85, fx.l - 0.3, 0, 1.12, 0.05, mats.bedLinen, true);
        box(g, fx.w + 0.1, 3.2, 0.25, 0, 1.6, -fx.l / 2 + 0.1, mats.woodRail, true);
        box(g, fx.w * 0.38, 0.32, 1.1, -fx.w * 0.24, 1.68, -fx.l / 2 + 0.9, mats.rail, false);
        box(g, fx.w * 0.38, 0.32, 1.1, fx.w * 0.24, 1.68, -fx.l / 2 + 0.9, mats.rail, false);
        g.traverse((o) => { o.userData = ud; }); houseGroup.add(g);
      } else if (fx.kind === "bathSet") {
        const y = fx.y, vanMat = mats[fx.vanMat] || mats.woodRail;
        box(houseGroup, 1.8, 2.75, 4.6, fx.vanity[0], y + 1.38, fx.vanity[1], vanMat, true, ud);
        box(houseGroup, 1.9, 0.16, 4.7, fx.vanity[0], y + 2.82, fx.vanity[1], mats.quartz, false, ud);
        box(houseGroup, 1.5, 1.45, 2.1, fx.toilet[0], y + 0.72, fx.toilet[1], mats.ceramic, true, ud);
        box(houseGroup, 1.4, 1.6, 0.7, fx.toilet[0], y + 1.9, fx.toilet[1] - 0.7, mats.ceramic, false, ud);
        box(houseGroup, 2.8, 1.65, 5.2, fx.tub[0], y + 0.82, fx.tub[1], mats.ceramic, true, ud);
      } else if (fx.kind === "fireplace") {
        const fg = new THREE.Group(); fg.position.set(...fx.pos); fg.rotation.y = fx.rotY || 0;
        box(fg, 6.2, 1.05, 3.2, 0, 0.52, 0.35, mats.stone, true);
        box(fg, 4.9, 4.2, 2.2, 0, 3.1, -0.35, mats.stone, true);
        box(fg, 2.8, 2.2, 0.7, 0, 2.3, 0.55, mats.dark, false);
        const fp = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.8), mats.fire);
        fp.position.set(0, 2.25, 0.94); fg.add(fp);
        box(fg, 5.8, 0.34, 1.1, 0, 5.2, 0.78, mats.woodRail, true);
        fg.traverse((o) => { o.userData = ud; }); houseGroup.add(fg);
      }
    });
  }

  window.HearthGeomInterior = { buildRoomsAndPartitions, buildInteriorStairs, buildFurnitureAndFixtures };
})();
