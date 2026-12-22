/* Ambrosia's scene (21 Dec 2026): the painted recipe book on the counter is a real one. Each opening is a dish: its name and its drawing on
   the left, what it needs on the right. Drag a page to turn to another dish; tap to open the one that is showing. The paper is the
   painter's own (page-l.webp, page-r.webp: the two painted pages laid flat, with the sketches lifted off), so the edges, the stains and the
   window's light are the painting's. The lemon's stalk lies over the page as it did (stem.webp). Placed by kit/place.js: S.at. */
(function () {
  "use strict";
  const C = window.AMBROSIA && window.AMBROSIA.book, K = window.AMBROSIA_INK; if (!C || !PK.leaf) return;
  /* the painted pages, in the painting's own pixels (1080 x 1935): the top and bottom edge of each, from the spine outward */
  const P = (a) => a.map(([x, y]) => [x / 1080, y / 1935]);
  const LT = P([[567, 1090], [520, 1064.5], [462, 1057], [400, 1060], [333, 1065], [268, 1067]]), LB = P([[541, 1401], [487, 1371], [420, 1356], [345, 1359], [262, 1367], [181, 1373]]);
  const RT = P([[567, 1091], [612, 1064], [668, 1055], [740, 1058.5], [820, 1066], [896, 1069]]), RB = P([[541, 1402], [592, 1370], [650, 1361], [745, 1366], [845, 1375], [947, 1368]]);
  const along = (a, t) => { const n = a.length - 1, x = Math.min(n - 1e-6, Math.max(0, t) * n), i = Math.floor(x), f = x - i, p = a[Math.max(0, i - 1)], q = a[i], r = a[i + 1], s = a[Math.min(n, i + 2)]; const k = (j) => 0.5 * (2 * q[j] + (r[j] - p[j]) * f + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * f * f + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * f * f * f); return [k(0), k(1)]; };
  const PW = 640, PH = 600, HD = 1.5, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', INK = "#432710", RUST = "#8c3f1c";
  const img = (src) => { const i = new Image(); i.onload = () => { cache.clear(); if (PL && PL.scene) PL.scene.refresh(); }; i.src = src; return i; };
  const cache = new Map(); let PL = null; const paperL = img("page-l.webp"), paperR = img("page-r.webp"), stem = img("stem.webp"), ready = (i) => i.complete && i.naturalWidth > 0;

  /* ---------- the pages ---------- */
  function paper(im) { const c = document.createElement("canvas"); c.width = PW * HD; c.height = PH * HD; const g = c.getContext("2d"); g.scale(HD, HD); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, PW, PH); g.globalCompositeOperation = "multiply"; return [c, g]; }
  const wrap = (g, t, w) => { const out = []; let l = ""; for (const x of t.split(/\s+/)) { const n = l ? l + " " + x : x; if (g.measureText(n).width > w && l) { out.push(l); l = x; } else l = n; } if (l) out.push(l); return out; };
  /* the page's frame, ruled by hand like the painted one */
  function rule(g, x0, y0, x1, y1, seed) { const r = PK.ink.rand(seed); g.strokeStyle = "rgba(84,50,22,.62)"; for (const [a, b, c, d] of [[x0 - 8, y0, x1 + 8, y0], [x0, y0 - 7, x0, y1 + 7], [x1, y0 - 7, x1, y1 + 7], [x0 - 8, y1, x1 + 8, y1]]) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(a, b); for (let i = 1; i <= 8; i++) g.lineTo(a + (c - a) * i / 8 + (r() - 0.5) * 2.2, b + (d - b) * i / 8 + (r() - 0.5) * 2.2); g.stroke(); } }
  function plate(c) {
    const [cv, g] = paper(paperL), mx = 316, w = 424; rule(g, 82, 52, 560, 536, c.title.length * 7 + 3); g.textAlign = "center"; g.fillStyle = INK;
    let fs = 66, L; do { fs -= 2; g.font = `600 ${fs}px ${SERIF}`; L = wrap(g, c.title, w); } while ((L.length > 2 || L.some((l) => g.measureText(l).width > w)) && fs > 32); let y = 116 + (2 - L.length) * 20; for (const l of L) { g.fillText(l, mx, y); y += fs * 1.1; }
    g.fillStyle = RUST; g.fillRect(mx - 40, y - fs * 0.62, 80, 2.6); K.draw(g, c.art, mx, 352, 418);
    g.fillStyle = INK; g.font = `italic 500 30px ${SERIF}`; const s = c.line; g.fillText(s, mx, 514); return cv;
  }
  function needs(c) {
    const [cv, g] = paper(paperR), x0 = 104; rule(g, 82, 52, 562, 536, c.title.length * 5 + 11); const l = C.lines(c).map((t) => t.replace(/ (boneless|all-purpose|grated|crumbled|very ripe|shredded|toasted|ground(?! beef)|thick-sliced) /g, " ")), lh = 51, max = 8, n = l.length > max ? max - 1 : l.length;
    const line = (t, y, it) => { let fs = 38; do { g.font = `${it ? "italic " : ""}500 ${--fs}px ${SERIF}`; } while (g.measureText(t).width > 442 && fs > 29); while (g.measureText(t).width > 442) t = t.replace(/\s*\S+…?$/, "…"); g.fillText(t, x0, y); };
    g.textAlign = "left"; g.fillStyle = RUST; g.font = `italic 500 36px ${SERIF}`; g.fillText("You need", x0, 100); g.fillStyle = INK; let y = 152;
    for (let i = 0; i < n; i++) { line(l[i], y); g.strokeStyle = "rgba(84,50,22,.24)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y + 13); g.lineTo(546, y + 13.6); g.stroke(); y += lh; }
    if (n < l.length) line(`and ${l.length - n} more`, y, true);
    else if (y < 360) { g.fillStyle = RUST; g.font = `italic 500 36px ${SERIF}`; y += 20; g.fillText("To start", x0, y); y += 44; g.fillStyle = INK; g.font = `500 32px ${SERIF}`; const w = wrap(g, C.first(c), 440), m = Math.floor((520 - y) / 41) + 1; w.slice(0, m).forEach((t, i) => { g.fillText(i === m - 1 && w.length > m ? t.replace(/\s*\S+$/, "…") : t, x0, y); y += 41; }); } return cv;
  }
  const page = (c) => { const k = C.key(c); let p = cache.get(k); if (!p) { p = { l: plate(c), r: needs(c) }; cache.set(k, p); if (cache.size > 7) cache.delete(cache.keys().next().value); } return p; };

  /* ---------- turning ---------- */
  let i = 0, dir = 0, ang = 0, goal = null, touched = false, x0 = 0;
  const list = () => C.order(), at = (k) => { const l = list(); return l[((k % l.length) + l.length) % l.length]; }, E = LT.length - 1;
  const width = (S) => S.at(...RT[E])[0] - S.at(...LT[E])[0];
  const over = (x, y, S) => { const a = S.at(LT[E][0] - 0.1, LT[2][1] - 0.02), b = S.at(RT[E][0] + 0.07, LB[0][1] + 0.015); return x > a[0] && x < b[0] && y > a[1] && y < b[1]; };
  function done() { if (goal === 1 && dir) { i += dir; C.show(at(i)); } dir = 0; ang = 0; goal = null; }
  /* a page in small patches, n across and m down, so its words stay whole where the page is wider at the foot than at the head */
  const none = document.createElement("canvas"); none.width = none.height = 1;
  function lay(g, pic, n, m, edge, shade) {
    const sw = pic.width / n, sh = pic.height / m, E = []; for (let a = 0; a <= n; a++) E.push(edge(a / n));
    for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) {
      const at = (e, v) => [e[0] + (e[2] - e[0]) * v, e[1] + (e[3] - e[1]) * v], p = at(E[a], b / m), q = at(E[a + 1], b / m), r = at(E[a], (b + 1) / m), s = at(E[a + 1], (b + 1) / m), ux = (q[0] - p[0] + s[0] - r[0]) / 2, uy = (q[1] - p[1] + s[1] - r[1]) / 2, vx = (r[0] - p[0] + s[0] - q[0]) / 2, vy = (r[1] - p[1] + s[1] - q[1]) / 2, cx = (p[0] + q[0] + r[0] + s[0]) / 4, cy = (p[1] + q[1] + r[1] + s[1]) / 4, ox = 0.8 / Math.max(1, Math.hypot(ux, uy)), oy = 0.8 / Math.max(1, Math.hypot(vx, vy));
      g.save(); g.transform(ux / sw, uy / sw, vx / sh, vy / sh, cx, cy); const w = sw * (1 + ox), h = sh * (1 + oy), x = Math.max(0, a * sw - sw * ox / 2), y = Math.max(0, b * sh - sh * oy / 2), w1 = Math.min(w, pic.width - x), h1 = Math.min(h, pic.height - y); g.drawImage(pic, x, y, w1, h1, x - (a + 0.5) * sw, y - (b + 0.5) * sh, w1, h1); g.restore();
    }
    if (shade) PK.leaf(g, none, n, edge, shade);
  }
  function flat(g, S, pic, T, B, left, dark) { lay(g, pic, 22, 5, (t) => { const k = left ? 1 - t : t, a = along(T, k), b = along(B, k), p = S.at(a[0], a[1]), q = S.at(b[0], b[1]); return [p[0], p[1], q[0], q[1]]; }, dark > 0.01 ? (t) => -dark * (1 - (left ? 1 - t : t) * 0.6) : null); }
  function leaf(g, S, front, back, a) {          // a: 0 lies on the right page, 1 on the left
    const W = width(S) * 0.5, bend = Math.sin(a * Math.PI) * 0.55, up = (t, th, k) => Math.sin(th) * t * W * k;
    const spot = (t) => { const th = Math.max(0, Math.min(Math.PI, a * Math.PI - bend * (t - 0.35) * (dir > 0 ? 1 : -1) * 0.9)), c = Math.cos(th), T = c >= 0 ? RT : LT, B = c >= 0 ? RB : LB, k = Math.abs(c) * t, p = along(T, k), q = along(B, k), m = S.at(p[0], p[1]), n = S.at(q[0], q[1]); return [m[0], m[1] - up(t, th, 0.56), n[0] + (n[0] - m[0]) * Math.sin(th) * t * 0.1, n[1] - up(t, th, 0.36), c]; };
    const face = spot(0.6)[4] >= 0; lay(g, face ? front : back, 20, 5, (t) => spot(face ? t : 1 - t), (t) => { const k = face ? t : 1 - t, c = spot(k)[4]; return (c < 0 ? 0.16 : -0.2) * Math.sin(a * Math.PI) * (0.4 + k * 0.6); });
  }
  const stalk = (g, S) => { if (!ready(stem)) return; const a = S.at(872 / 1080, 1318 / 1935), b = S.at(960 / 1080, 1388 / 1935); g.drawImage(stem, a[0], a[1], b[0] - a[0], b[1] - a[1]); };

  PL = C.place({
    label: "The recipe book on the counter: drag a page to turn to another dish, tap to open this one",
    grab(x, y, S) { return over(x, y, S); },
    drag(x, y, dx, dy, S, held) {
      if (!held) return; touched = true; x0 += dx; if (goal !== null && Math.abs(x0) > 6) done(); const w = width(S) * 0.8;
      if (!dir && Math.abs(x0) > 6) dir = x0 < 0 ? 1 : -1; if (dir) { ang = Math.max(0, Math.min(1, dir > 0 ? -x0 / w : x0 / w)); S.v = dx * -dir; }
    },
    release(x, y, S) { x0 = 0; if (dir && goal === null) goal = ang > 0.42 || (S.v > 2.5 && ang > 0.06) ? 1 : 0; },
    tap(x, y, S) { if (over(x, y, S) && !dir) C.open(at(i)); },
    draw(g, S) {
      if (!ready(paperL) || !ready(paperR)) return;
      if (S.still && goal !== null) { ang = goal; done(); }
      if (goal !== null) { const d = goal - ang; ang += Math.sign(d) * Math.min(Math.abs(d), S.dt * (1.1 + 2.6 * Math.sin(Math.max(0.12, Math.min(0.88, ang)) * Math.PI))); if (ang === goal) done(); }
      const cur = page(at(i)), nx = dir ? page(at(i + dir)) : cur, next = dir >= 0;
      flat(g, S, dir < 0 ? nx.l : cur.l, LT, LB, true, dir ? Math.max(0, ang * (next ? 1 : -1) + (next ? -0.4 : 0.6)) * 0.4 : 0); flat(g, S, dir > 0 ? nx.r : cur.r, RT, RB, false, dir ? 0.3 * (next ? 1 - ang : ang) : 0); stalk(g, S);
      if (dir > 0) leaf(g, S, cur.r, nx.l, ang); else if (dir < 0) leaf(g, S, nx.r, cur.l, 1 - ang);
      else if (!touched && !S.still) { const k = S.t % 6.5; if (S.t > 2.6 && k < 1.5) { dir = 1; leaf(g, S, cur.r, page(at(i + 1)).l, 0.085 * Math.pow(Math.sin(k / 1.5 * Math.PI), 2)); dir = 0; } }
    }
  });
  C.turnTo = (id) => { const l = list(), k = l.findIndex((c) => c.id === id); if (k >= 0) { i = k; dir = 0; ang = 0; goal = null; if (PL.scene) PL.scene.refresh(); } };
  C.turn = (d) => { if (goal !== null) done(); dir = d; ang = 0; touched = true; goal = 1; };
  if (PL.scene) { const cv = PL.scene.S.canvas; cv.tabIndex = 0; cv.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") C.turn(1); if (e.key === "ArrowLeft") C.turn(-1); if (e.key === "Enter") C.open(at(i)); }); }
})();
