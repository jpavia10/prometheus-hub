/* Hearth 3D Module 6: Camera Controller: smooth orbit, pan, zoom, walk collision (doors only), phone thumb pad and picking */
(function () {
  "use strict";

  function createCameraController(canvas, camera, houseGroup, getConfig, onPickRoom) {
    const cam = {
      target: new THREE.Vector3(1, 12, 14),
      dTarget: new THREE.Vector3(1, 12, 14),
      sph: new THREE.Spherical(90, 1.16, 0.42),
      dSph: new THREE.Spherical(90, 1.16, 0.42),
      walkPos: new THREE.Vector3(4, 23.2, 8),
      walkFloor: 2,
      yaw: 0, pitch: -0.05, mode: "exterior",
      padMove: { x: 0, z: 0 }
    };
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), keys = {};
    let down = false, moved = false, panMode = false, lx = 0, ly = 0, pinch = 0;

    function canWalkTo(nx, nz, floorN) {
      const cfg = getConfig ? getConfig() : null;
      if (!cfg) return true;
      const env = cfg.meta.envelope;
      const m = 0.75;
      // Stay inside house envelope (or on valid floor rooms)
      if (nx < env.xMin + m || nx > env.xMax - m || nz < env.zMin + m || nz > env.zMax - m) return false;
      // Check partitions on current floor: allow crossing ONLY inside door opening!
      const parts = (cfg.partitions || []).filter((p) => p.floor === floorN);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const halfT = 0.65;
        if (p.axis === "x") {
          const crosses = (cam.walkPos.x <= p.fixedPos + halfT && nx >= p.fixedPos - halfT) || (cam.walkPos.x >= p.fixedPos - halfT && nx <= p.fixedPos + halfT);
          if (crosses && nz >= p.u0 && nz <= p.u1) {
            const inDoor = p.doorW > 0 && nz >= (p.doorCenter - p.doorW / 2 + 0.3) && nz <= (p.doorCenter + p.doorW / 2 - 0.3);
            if (!inDoor) return false;
          }
        } else {
          const crosses = (cam.walkPos.z <= p.fixedPos + halfT && nz >= p.fixedPos - halfT) || (cam.walkPos.z >= p.fixedPos - halfT && nz <= p.fixedPos + halfT);
          if (crosses && nx >= p.u0 && nx <= p.u1) {
            const inDoor = p.doorW > 0 && nx >= (p.doorCenter - p.doorW / 2 + 0.3) && nx <= (p.doorCenter + p.doorW / 2 - 0.3);
            if (!inDoor) return false;
          }
        }
      }
      return true;
    }

    const onContext = (e) => e.preventDefault();
    const onDown = (e) => { down = true; moved = false; panMode = e.button === 2 || e.shiftKey; lx = e.clientX; ly = e.clientY; };
    const onMove = (e) => {
      if (!down) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      if (Math.hypot(dx, dy) > 3) moved = true;
      lx = e.clientX; ly = e.clientY;
      if (cam.mode === "walk") {
        cam.yaw -= dx * 0.005;
        cam.pitch = Math.max(-1.0, Math.min(1.0, cam.pitch - dy * 0.004));
      } else if (panMode) {                      // right-drag or shift-drag pans (Gemini v19)
        const scale = cam.dSph.radius * 0.0014;
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
        cam.dTarget.addScaledVector(right, -dx * scale).addScaledVector(up, dy * scale);
      } else {
        cam.dSph.theta -= dx * 0.007;
        cam.dSph.phi = Math.max(0.05, Math.min(1.48, cam.dSph.phi - dy * 0.007));
      }
    };
    const onUp = (e) => {
      if (down && !moved && e.target === canvas && e.button === 0) {
        const rect = canvas.getBoundingClientRect();
        ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        ray.setFromCamera(ptr, camera);
        const hits = ray.intersectObjects(houseGroup.children, true);
        const hit = hits.find((h) => h.object.visible && h.object.userData && h.object.userData.roomId);   // hidden furniture or roof is never picked
        if (hit && onPickRoom) onPickRoom(hit.object.userData.roomId);
      }
      down = false; panMode = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      cam.dSph.radius = Math.max(14, Math.min(170, cam.dSph.radius * (1 + e.deltaY * 0.001)));
    };
    const onTStart = (e) => { if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); };
    const onTMove = (e) => {
      if (e.touches.length === 2 && pinch > 0) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        cam.dSph.radius = Math.max(14, Math.min(170, cam.dSph.radius * (pinch / Math.max(10, d))));
        pinch = d;
      }
    };
    const onKeyDown = (e) => { if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return; keys[e.code] = true; };
    const onKeyUp = (e) => { keys[e.code] = false; };

    canvas.addEventListener("contextmenu", onContext);
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("touchstart", onTStart, { passive: true });
    canvas.addEventListener("touchmove", onTMove, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    function step(dt, still = false) {
      if (cam.mode === "walk") {
        const sp = 10 * dt;
        const fw = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
        const rt = new THREE.Vector3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
        let dz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + cam.padMove.z;
        let dx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + cam.padMove.x;
        if (dx !== 0 || dz !== 0) {
          const candX = cam.walkPos.x + (fw.x * dz + rt.x * dx) * sp;
          const candZ = cam.walkPos.z + (fw.z * dz + rt.z * dx) * sp;
          if (canWalkTo(candX, cam.walkPos.z, cam.walkFloor)) cam.walkPos.x = candX;
          if (canWalkTo(cam.walkPos.x, candZ, cam.walkFloor)) cam.walkPos.z = candZ;
        }
        camera.position.copy(cam.walkPos);
        camera.lookAt(cam.walkPos.x - Math.sin(cam.yaw) * Math.cos(cam.pitch), cam.walkPos.y + Math.sin(cam.pitch), cam.walkPos.z - Math.cos(cam.yaw) * Math.cos(cam.pitch));
      } else {
        const alpha = still ? 1 : 1 - Math.exp(-8.5 * Math.max(0.008, dt));     // the same glide at any frame rate (Gemini v19)
        cam.target.lerp(cam.dTarget, alpha);
        cam.sph.radius += (cam.dSph.radius - cam.sph.radius) * alpha;
        cam.sph.phi += (cam.dSph.phi - cam.sph.phi) * alpha;
        cam.sph.theta += (cam.dSph.theta - cam.sph.theta) * alpha;
        camera.position.copy(cam.target).add(new THREE.Vector3().setFromSpherical(cam.sph));
        camera.lookAt(cam.target);
      }
    }

    function dispose() {
      canvas.removeEventListener("contextmenu", onContext);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("touchstart", onTStart);
      canvas.removeEventListener("touchmove", onTMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    }

    return { cam, canWalkTo, step, dispose };
  }

  window.HearthCamera = { createCameraController };
})();
