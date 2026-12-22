/* Dionysia's scene (21 Dec 2026): films play on the painted theater's own curtain. The cloth hangs in strips cut from the painting, so it
   stirs when a finger is drawn across it and the picture stirs with it; the house lights go down when a film starts; the picture's own
   light falls on the boards. Before that the evening's title is thrown on the cloth. Drawn on the painting (kit/place.js: S.at). */
(function () {
  "use strict";
  const H = window.DIONYSIA_HOUSE; if (!H || !PK.leaf) return;
  const U = (x, y) => [x / 1080, y / 1935];
  /* the cloth as painted: what the red curtains leave of it */
  const CLOTH = [[343, 419], [560, 409], [774, 401], [800, 494], [846, 604], [902, 704], [962, 796], [1034, 876], [1052, 892], [1030, 1000], [1024, 1141], [800, 1131], [500, 1111], [96, 1096], [86, 960], [80, 878], [120, 846], [176, 794], [236, 700], [276, 600], [306, 500]];
  const X0 = 78, X1 = 1056, N = 82, sway = new Float32Array(N + 1), vel = new Float32Array(N + 1);
  const shot = document.createElement("canvas"); let paint = null, folds = null, dim = 0, poster = null, posterId = "", glow = null, stirred = 0;
  const im = new Image(); im.onload = () => { paint = im; try { const c = document.createElement("canvas"); c.width = 489; c.height = 380; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, X0, 390, X1 - X0, 760, 0, 0, 489, 380); const d = g.getImageData(0, 0, 489, 380), p = d.data; let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i] + p[i + 1] + p[i + 2]; s /= p.length / 4 * 3; for (let i = 0; i < p.length; i += 4) { const k = Math.max(90, Math.min(255, 214 + ((p[i] + p[i + 1] + p[i + 2]) / 3 - s) * 1.15)); p[i] = p[i + 1] = p[i + 2] = k; } g.putImageData(d, 0, 0); folds = c; } catch (_) { folds = null; } }; im.src = "../../art/worlds/world_dionysia.webp";
  const small = document.createElement("canvas"), soft = document.createElement("canvas"); for (const c of [small, soft]) { c.width = 48; c.height = 36; } const sg = small.getContext("2d"), so = soft.getContext("2d");
  /* the picture as a pool of light: small, and fading out before its edges */
  const vig = so.createRadialGradient(24, 24, 2, 24, 24, 24); vig.addColorStop(0, "#000"); vig.addColorStop(0.5, "rgba(0,0,0,.55)"); vig.addColorStop(1, "transparent");
  const path = (g, S) => { g.beginPath(); CLOTH.forEach((q, i) => { const p = S.at(...U(...q)); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); };
  const on = (x, y, S) => { const a = S.at(...U(90, 430)), b = S.at(...U(1040, 1120)); return x > a[0] && x < b[0] && y > a[1] && y < b[1]; };
  /* where the picture sits on the cloth, as wide as the cloth lets it be */
  function frame(r) { const w = r > 1.5 ? 760 : r < 0.8 ? 330 : 640, h = Math.min(560, w / r), cx = 560, cy = r < 0.8 ? 790 : 800; return [cx - w / 2, cy - h / 2, w, h]; }

  const PL = H.place({
    label: "The theater's curtain, with tonight's film thrown on it: tap to play or pause, draw a finger across the cloth to stir it",
    grab(x, y, S) { return on(x, y, S); },
    tap(x, y, S) { if (on(x, y, S)) H.toggle(); },
    drag(x, y, dx, dy, S, held) { if (!held) return; const u = S.at(...U(X0, 800))[0], w = S.at(...U(X1, 800))[0] - u, k = Math.round((x - u) / w * N); for (let j = -5; j <= 5; j++) if (k + j >= 0 && k + j <= N) vel[k + j] += dx * 5.5 * Math.exp(-j * j / 9); stirred = 1; },
    draw(g, S) {
      const dt = Math.min(0.04, S.dt || 0.016), film = H.shown(), v = H.video, live = H.film && v.readyState >= 2 && H.state !== "lost" && H.state !== "ended", want = H.film && H.state !== "lost" && H.state !== "ended" ? (H.state === "paused" ? 0.55 : 1) : 0.34; dim += (want - dim) * Math.min(1, dt * 1.7); if (S.still) dim = want;
      /* the cloth moves as a row of joined threads */
      let busy = 0; for (let k = 0; k <= N; k++) { const l = sway[Math.max(0, k - 1)], r = sway[Math.min(N, k + 1)]; vel[k] += ((l + r - 2 * sway[k]) * 62 - sway[k] * 17) * dt; vel[k] *= Math.exp(-dt * 1.5); } for (let k = 0; k <= N; k++) { sway[k] = Math.max(-15, Math.min(15, sway[k] + vel[k] * dt)); busy = Math.max(busy, Math.abs(sway[k])); }
      if (!paint) return; 
      /* the cloth itself, always drawn here: thrown light has to add to something */
      const px = (x) => Math.round(x * S.dpr) / S.dpr, ca = S.at(...U(X0, 395)), cb = S.at(...U(X1, 1146)), moving = busy > 0.12;
      g.save(); path(g, S); g.clip();
      if (!moving) g.drawImage(paint, X0, 395, X1 - X0, 751, ca[0], ca[1], cb[0] - ca[0], cb[1] - ca[1]);
      else for (let k = 0; k < N; k++) { const wd = (X1 - X0) / N, x = X0 + wd * k, l = px(ca[0] + (cb[0] - ca[0]) * k / N), rr = px(ca[0] + (cb[0] - ca[0]) * (k + 1) / N), off = sway[k] * 1.6; g.drawImage(paint, x - off, 395, wd, 751, l, ca[1], rr - l, cb[1] - ca[1]); const sl = (sway[k + 1] - sway[k]) * 0.17; if (Math.abs(sl) > 0.012) { g.fillStyle = sl > 0 ? `rgba(255,246,228,${Math.min(0.3, sl)})` : `rgba(20,14,10,${Math.min(0.4, -sl)})`; g.fillRect(l, ca[1], rr - l, cb[1] - ca[1]); } }
      g.restore();
      { const a = S.at(...U(0, 1096)), b = S.at(...U(1080, 1290)); g.drawImage(paint, 0, 1096, 1080, 194, a[0], a[1], b[0] - a[0], b[1] - a[1]); if (!moving) { /* the cloth's hem and the tassels stand in front of the boards */ g.save(); path(g, S); g.clip(); g.drawImage(paint, X0, 1040, X1 - X0, 106, ca[0], S.at(...U(X0, 1040))[1], cb[0] - ca[0], cb[1] - S.at(...U(X0, 1040))[1]); g.restore(); } }
      /* the lights go down over the room */
      const f = g.globalAlpha; g.fillStyle = `rgba(5,7,13,${0.8 * dim})`; g.fillRect(0, 0, S.w, S.h);
      let pic = null, r = 4 / 3; if (live) { r = (v.videoWidth || 4) / (v.videoHeight || 3); } else if (film) { if (posterId !== film.id) { poster = H.poster(film); posterId = film.id; } pic = poster; }
      /* a film's frame is taken down to the size it is seen at, once, before it is thrown */
      if (live) { const w = Math.min(560, v.videoWidth || 560), hh = Math.max(2, Math.round(w / r)); if (shot.width !== w || shot.height !== hh) { shot.width = w; shot.height = hh; } try { shot.getContext("2d").drawImage(v, 0, 0, w, hh); pic = shot; } catch (_) { return; } } if (!pic) return;
      const [fx, fy, fw, fh] = frame(r), lum = live ? 1 : H.state === "loading" ? 0.55 + 0.25 * Math.sin(S.t * 5) : 0.92, A = S.at(...U(fx, fy)), B = S.at(...U(fx + fw, fy + fh)); g.save(); path(g, S); g.clip();
      /* thrown light: the picture added to the dark cloth, then the cloth's folds taken back out of it */
      g.globalAlpha = f * lum; g.globalCompositeOperation = "lighter";
      if (!moving) g.drawImage(pic, A[0], A[1], B[0] - A[0], B[1] - A[1]);
      else { const n = 64, sw = pic.width / n; for (let k = 0; k < n; k++) { const l = px(A[0] + (B[0] - A[0]) * k / n), rr = px(A[0] + (B[0] - A[0]) * (k + 1) / n), q = Math.max(0, Math.min(N, Math.round((fx + fw * k / n - X0) / (X1 - X0) * N))), off = sway[q] * 1.6 / fw * pic.width, sx = k * sw - off; if (sx >= 0 && sx + sw <= pic.width) g.drawImage(pic, sx, 0, sw, pic.height, l, A[1], rr - l, B[1] - A[1]); } }
      if (folds) { const a = S.at(...U(X0, 390)), b = S.at(...U(X1, 1150)); g.globalAlpha = f * 0.75; g.globalCompositeOperation = "multiply"; g.beginPath(); g.rect(A[0], A[1], B[0] - A[0], B[1] - A[1]); g.clip(); g.drawImage(folds, a[0], a[1], b[0] - a[0], b[1] - a[1]); }
      g.restore();
      /* its light on the rest of the cloth, the red curtains and the boards */
      if (!glow || S.tick % 4 === 0) { try { sg.globalAlpha = glow ? 0.45 : 1; sg.drawImage(pic, 0, 0, 48, 36); so.globalCompositeOperation = "copy"; so.drawImage(small, 0, 0); so.globalCompositeOperation = "destination-in"; so.save(); so.scale(1, 0.75); so.fillStyle = vig; so.fillRect(0, 0, 48, 48); so.restore(); glow = true; } catch (_) { /* not yet */ } }
      if (glow) { g.save(); g.globalCompositeOperation = "screen"; g.imageSmoothingEnabled = true; const a = S.at(...U(fx - 190, 1080)), b = S.at(...U(fx + fw + 190, 1330)); g.globalAlpha = f * 0.5 * lum * dim; g.translate(0, a[1] + b[1]); g.scale(1, -1); const grd = [a[0], a[1], b[0] - a[0], b[1] - a[1]]; g.drawImage(soft, ...grd); g.restore(); g.save(); g.globalCompositeOperation = "screen"; g.globalAlpha = f * 0.2 * lum * dim; const c = S.at(...U(-420, 60)), d = S.at(...U(1500, 1500)); g.drawImage(soft, c[0], c[1], d[0] - c[0], d[1] - c[1]); g.restore(); }
      if (H.state === "paused" && live) { const c = S.at(...U(560, 800)); g.fillStyle = "rgba(9,14,20,.62)"; g.beginPath(); g.arc(c[0], c[1], 30, 0, 7); g.fill(); g.fillStyle = "#fff1d0"; g.beginPath(); g.moveTo(c[0] - 9, c[1] - 14); g.lineTo(c[0] + 15, c[1]); g.lineTo(c[0] - 9, c[1] + 14); g.closePath(); g.fill(); }
    }
  });
  if (PL.scene) { const cv = PL.scene.S.canvas; cv.tabIndex = 0; cv.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); H.toggle(); } }); }
  window.DIONYSIA_SCENE = { get dim() { return dim; }, get stir() { return Math.max(...sway.map(Math.abs)); } };
})();
