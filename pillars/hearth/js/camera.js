/* Hearth 3D Module 6: Camera Controller, Orbit, First-Person Walk & Raycast Picking */
(function () {
  "use strict";

  function createCameraController(canvas, camera, houseGroup, onPickRoom) {
    const cam = {
      target: new THREE.Vector3(2, 12, 18),
      dTarget: new THREE.Vector3(2, 12, 18),
      sph: new THREE.Spherical(96, 1.16, 0.42),
      dSph: new THREE.Spherical(96, 1.16, 0.42),
      walkPos: new THREE.Vector3(4, 23.2, 8),
      yaw: 0, pitch: -0.05, mode: "exterior"
    };
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), keys = {};
    let down = false, moved = false, lx = 0, ly = 0, pinch = 0;

    const onDown = (e) => { down = true; moved = false; lx = e.clientX; ly = e.clientY; };
    const onMove = (e) => {
      if (!down) return;
      const dx = e.clientX - lx, dy = e.clientY - ly;
      if (Math.hypot(dx, dy) > 3) moved = true;
      lx = e.clientX; ly = e.clientY;
      if (cam.mode === "walk") {
        cam.yaw -= dx * 0.005;
        cam.pitch = Math.max(-1.0, Math.min(1.0, cam.pitch - dy * 0.004));
      } else {
        cam.dSph.theta -= dx * 0.007;
        cam.dSph.phi = Math.max(0.05, Math.min(1.48, cam.dSph.phi - dy * 0.007));
      }
    };
    const onUp = (e) => {
      if (down && !moved && e.target === canvas) {
        const rect = canvas.getBoundingClientRect();
        ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        ray.setFromCamera(ptr, camera);
        const hits = ray.intersectObjects(houseGroup.children, true);
        const hit = hits.find((h) => h.object.userData && h.object.userData.roomId);
        if (hit && onPickRoom) onPickRoom(hit.object.userData.roomId);
      }
      down = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      cam.dSph.radius = Math.max(16, Math.min(165, cam.dSph.radius * (1 + e.deltaY * 0.001)));
    };
    const onTStart = (e) => { if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); };
    const onTMove = (e) => {
      if (e.touches.length === 2 && pinch > 0) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        cam.dSph.radius = Math.max(16, Math.min(165, cam.dSph.radius * (pinch / Math.max(10, d))));
        pinch = d;
      }
    };
    const onKeyDown = (e) => { if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return; keys[e.code] = true; };
    const onKeyUp = (e) => { keys[e.code] = false; };

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("touchstart", onTStart, { passive: true });
    canvas.addEventListener("touchmove", onTMove, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    function step(dt) {
      if (cam.mode === "walk") {
        const sp = 12 * dt;
        const fw = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
        const rt = new THREE.Vector3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
        if (keys.KeyW) cam.walkPos.addScaledVector(fw, sp);
        if (keys.KeyS) cam.walkPos.addScaledVector(fw, -sp);
        if (keys.KeyD) cam.walkPos.addScaledVector(rt, sp);
        if (keys.KeyA) cam.walkPos.addScaledVector(rt, -sp);
        camera.position.copy(cam.walkPos);
        camera.lookAt(cam.walkPos.x - Math.sin(cam.yaw) * Math.cos(cam.pitch), cam.walkPos.y + Math.sin(cam.pitch), cam.walkPos.z - Math.cos(cam.yaw) * Math.cos(cam.pitch));
      } else {
        cam.target.lerp(cam.dTarget, 0.14);
        cam.sph.radius += (cam.dSph.radius - cam.sph.radius) * 0.14;
        cam.sph.phi += (cam.dSph.phi - cam.sph.phi) * 0.14;
        cam.sph.theta += (cam.dSph.theta - cam.sph.theta) * 0.14;
        camera.position.copy(cam.target).add(new THREE.Vector3().setFromSpherical(cam.sph));
        camera.lookAt(cam.target);
      }
    }

    function dispose() {
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("touchstart", onTStart);
      canvas.removeEventListener("touchmove", onTMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    }

    return { cam, step, dispose };
  }

  window.HearthCamera = { createCameraController };
})();
