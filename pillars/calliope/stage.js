/* Calliope's scene (21 Dec 2026): the painted book on the lectern is a real one. Its left page is a book's title plate, its right page
   the words you would read next: the place you left, or the opening. Drag a page across to turn to the next book on the shelf; tap to
   open the one that is showing. Drawn on the painting itself (kit/place.js: S.at), so the pages stay on the lectern as it breathes. */
(function () {
  "use strict";
  const C = window.CALLIOPE; if (!C || !PK.leaf) return;
  /* the painted pages, in the painting's own pixels (1080 x 1935): the top and bottom edge of each, from the spine outward */
  const P = (a) => a.map(([x, y]) => [x / 1080, y / 1935]);
  const RT = P([[554, 806], [598, 781], [655, 772], [760, 775], [903, 783]]), RB = P([[470, 1157], [520, 1137], [585, 1132], [700, 1139], [852, 1154]]);
  const LT = P([[554, 806], [510, 777], [455, 772], [350, 782], [238, 797]]), LB = P([[470, 1157], [418, 1130], [350, 1121], [235, 1131], [107, 1146]]);
  const along = (a, t) => { const n = a.length - 1, x = Math.min(n - 1e-6, Math.max(0, t) * n), i = Math.floor(x), f = x - i, p = a[Math.max(0, i - 1)], q = a[i], r = a[i + 1], s = a[Math.min(n, i + 2)]; const k = (j) => 0.5 * (2 * q[j] + (r[j] - p[j]) * f + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * f * f + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * f * f * f); return [k(0), k(1)]; };
  const PW = 512, PH = 520, HD = 1.6, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif';

  /* ---------- the pages ---------- */
  function paper(seed) {
    const c = document.createElement("canvas"); c.width = PW * HD; c.height = PH * HD; const g = c.getContext("2d"), r = PK.ink.rand(seed); g.scale(HD, HD);
    const b = g.createLinearGradient(0, 0, PW, PH); b.addColorStop(0, "#efd9b0"); b.addColorStop(0.6, "#e6cb9b"); b.addColorStop(1, "#d9b985"); g.fillStyle = b; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 46; i++) { const x = r() * PW, y = r() * PH, d = 20 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, d); q.addColorStop(0, r() < 0.5 ? "rgba(150,100,40,.06)" : "rgba(255,240,205,.10)"); q.addColorStop(1, "rgba(150,100,40,0)"); g.fillStyle = q; g.fillRect(x - d, y - d, d * 2, d * 2); }
    g.fillStyle = "rgba(96,60,20,.09)"; for (let i = 0; i < 420; i++) g.fillRect(r() * PW, r() * PH, 1 + r() * 7, 0.7);
    return [c, g];
  }
  const wrap = (g, t, w) => { const out = []; let l = ""; for (const x of t.split(/\s+/)) { const n = l ? l + " " + x : x; if (g.measureText(n).width > w && l) { out.push(l); l = x; } else l = n; } if (l) out.push(l); return out; };
  function plate(b) {
    const [c, g] = paper(b.id.length * 131 + 7), blue = "#2c4a66", ink = "#3a2412", mx = PW / 2;
    g.strokeStyle = "rgba(140,92,34,.75)"; g.lineWidth = 3; g.strokeRect(34, 34, PW - 68, PH - 68); g.lineWidth = 1.2; g.strokeRect(43, 43, PW - 86, PH - 86);
    for (const [x, y, sx, sy] of [[34, 34, 1, 1], [PW - 34, 34, -1, 1], [34, PH - 34, 1, -1], [PW - 34, PH - 34, -1, -1]]) { g.save(); g.translate(x, y); g.scale(sx, sy); g.strokeStyle = blue; g.lineWidth = 4; g.lineCap = "round"; for (const [a, k] of [[0, 1], [1, 0.72]]) { g.beginPath(); g.moveTo(10, 10); g.bezierCurveTo(70 * k, 12 + a * 40, 86 * k, 60, 48 * k, 64); g.bezierCurveTo(26 * k, 64, 28 * k, 38, 50 * k, 42); g.stroke(); g.transform(0, 1, 1, 0, 0, 0); } g.fillStyle = "#a8432e"; g.beginPath(); g.arc(24, 24, 6, 0, 7); g.fill(); g.restore(); }
    g.textAlign = "center"; g.fillStyle = ink; g.globalAlpha = 0.95; C.motif(g, b.cover.motif, mx, 142, 58, blue, "#a8432e");
    let size = 58, lines; const short = b.title.split(";")[0].replace(/^The Adventures of /, ""); do { size -= 3; g.font = `600 ${size}px ${SERIF}`; lines = wrap(g, short, PW - 130); } while ((lines.length > 3 || lines.some((l) => g.measureText(l).width > PW - 120)) && size > 30);
    let y = 262 + (3 - lines.length) * 14; for (const l of lines) { g.fillText(l, mx, y); y += size * 1.12; }
    g.fillStyle = "#a8432e"; g.fillRect(mx - 34, y - size * 0.55, 68, 2.5); g.fillStyle = ink; g.font = `italic 500 32px ${SERIF}`; g.fillText(b.author, mx, y + 18);
    return c;
  }
  function words(b) {
    const [c, g] = paper(b.id.length * 77 + 31), ink = "#33200f", here = C.placeIn(b), t = here ? here.t : b.open.t, hd = here ? here.h : b.open.h; let y = 74;
    g.textAlign = "center"; if (hd) { g.fillStyle = "#a8432e"; g.font = `italic 500 27px ${SERIF}`; g.fillText(hd.length > 32 ? hd.slice(0, 31).trim() + "…" : hd, PW / 2 - 6, y); y += 24; } y += 34;
    g.textAlign = "left"; const x0 = 44, w = PW - 96, fs = 31, lh = 41.5; g.fillStyle = "#2c4a66"; const first = t[0], rest = t.slice(1); let ds = 0;
    if (!here && /[A-Za-z]/.test(first)) { g.font = `600 104px ${SERIF}`; ds = g.measureText(first).width + 12; g.fillText(first, x0 - 4, y + 45); }
    g.fillStyle = ink; g.font = `500 ${fs}px ${SERIF}`; let l = "", row = 0, src = (ds ? rest : t).replace(/\n/g, " ").split(/\s+/), i = 0;
    while (i < src.length && y < PH - 38) { const wide = row < 2 ? w - ds : w, n = l ? l + " " + src[i] : src[i]; if (g.measureText(n).width > wide && l) { g.fillText(l, x0 + (row < 2 ? ds : 0), y); y += lh; row++; l = ""; } else { l = n; i++; } }
    if (l && y < PH - 38 && l.split(" ").length > 2) g.fillText(l, x0 + (row < 2 ? ds : 0), y);
    return c;
  }
  const cache = new Map(); const page = (b) => { const k = b.id + "|" + C.placeKey(b); let p = cache.get(k); if (!p) { p = { l: plate(b), r: words(b) }; cache.set(k, p); if (cache.size > 8) cache.delete(cache.keys().next().value); } return p; };

  /* ---------- turning ---------- */
  let i = 0, dir = 0, ang = 0, goal = null, touched = false, x0 = 0;
  const list = () => C.order(), at = (k) => { const l = list(); return l[((k % l.length) + l.length) % l.length]; };
  const width = (S) => S.at(RT[4][0], RT[4][1])[0] - S.at(LT[4][0], LT[4][1])[0];
  const over = (x, y, S) => { const a = S.at(LT[4][0] - 0.1, LT[2][1] - 0.03), b = S.at(RT[4][0] + 0.03, LB[0][1] + 0.01); return x > a[0] && x < b[0] && y > a[1] && y < b[1]; };
  function settle(to) { goal = to; }
  function done() { if (goal === 1 && dir) { i += dir; C.show(at(i)); } dir = 0; ang = 0; goal = null; }

  function flat(g, S, pic, T, B, left, dark) {
    PK.leaf(g, pic, 30, (t) => { const k = left ? 1 - t : t, a = along(T, k), b = along(B, k), p = S.at(a[0], a[1]), q = S.at(b[0], b[1]); return [p[0], p[1], q[0], q[1]]; },
      (t) => { const k = left ? 1 - t : t; return -0.46 * Math.exp(-k * 11) + 0.1 * Math.exp(-Math.pow((k - 0.32) * 4, 2)) - (dark || 0) * (1 - k * 0.5) - (left ? 0.05 : 0); });
  }
  function leaf(g, S, front, back, a) {          // a: 0 lies on the right page, 1 on the left
    const W = width(S) * 0.5, bend = Math.sin(a * Math.PI) * 0.55, up = (t, th, k) => Math.sin(th) * t * W * k;
    const spot = (t) => { const th = Math.max(0, Math.min(Math.PI, a * Math.PI - bend * (t - 0.35) * (dir > 0 ? 1 : -1) * 0.9)), c = Math.cos(th), T = c >= 0 ? RT : LT, B = c >= 0 ? RB : LB, k = Math.abs(c) * t, p = along(T, k), q = along(B, k), m = S.at(p[0], p[1]), n = S.at(q[0], q[1]); return [m[0], m[1] - up(t, th, 0.62), n[0] + (n[0] - m[0]) * Math.sin(th) * t * 0.1, n[1] - up(t, th, 0.4), c]; };
    const face = spot(0.6)[4] >= 0;
    PK.leaf(g, face ? front : back, 26, (t) => spot(face ? t : 1 - t), (t) => { const k = face ? t : 1 - t, c = spot(k)[4]; return -0.42 * Math.exp(-k * 10) + (c < 0 ? 0.2 : -0.16) * Math.sin(a * Math.PI) * (0.4 + k * 0.6); });
  }

  const PL = C.place({
    label: "The book on the lectern: drag a page to turn to another book, tap to open this one",
    init(S) { S.wait = 0; },
    grab(x, y, S) { return over(x, y, S); },
    drag(x, y, dx, dy, S, held) {
      if (!held) return; touched = true; x0 += dx; if (goal !== null && Math.abs(x0) > 6) done(); const w = width(S) * 0.8;
      if (!dir && Math.abs(x0) > 6) dir = x0 < 0 ? 1 : -1; if (dir) { ang = Math.max(0, Math.min(1, dir > 0 ? -x0 / w : x0 / w)); S.v = dx * -dir; }
    },
    release(x, y, S, moved) { x0 = 0; if (dir && goal === null) settle(ang > 0.42 || (S.v > 2.5 && ang > 0.06) ? 1 : 0); },
    tap(x, y, S) { if (over(x, y, S) && !dir) C.openShown(); },
    draw(g, S) {
      if (S.still && goal !== null) { ang = goal; done(); }
      if (goal !== null) { const d = goal - ang; ang += Math.sign(d) * Math.min(Math.abs(d), S.dt * (1.1 + 2.6 * Math.sin(Math.max(0.12, Math.min(0.88, ang)) * Math.PI))); if (ang === goal) done(); }
      const cur = page(at(i)), nx = dir ? page(at(i + dir)) : cur;
      const next = dir >= 0; flat(g, S, dir < 0 ? nx.l : cur.l, LT, LB, true, dir ? Math.max(0, ang * (next ? 1 : -1) + (next ? -0.4 : 0.6)) * 0.4 : 0); flat(g, S, dir > 0 ? nx.r : cur.r, RT, RB, false, dir ? 0.32 * (next ? 1 - ang : ang) : 0);
      if (dir > 0) leaf(g, S, cur.r, nx.l, ang); else if (dir < 0) leaf(g, S, nx.r, cur.l, 1 - ang);
      else if (!touched && !S.still) { const k = S.t % 6.5; if (S.t > 2.6 && k < 1.5) { dir = 1; leaf(g, S, cur.r, page(at(i + 1)).l, 0.085 * Math.pow(Math.sin(k / 1.5 * Math.PI), 2)); dir = 0; } }
    }
  });
  C.turnTo = (id) => { const l = list(), k = l.findIndex((b) => b.id === id); if (k < 0) return; const now = ((i % l.length) + l.length) % l.length; if (k !== now) { i = k; C.show(at(i)); } };
  C.turn = (d) => { if (goal !== null) done(); dir = d; ang = 0; touched = true; settle(1); };
  addEventListener("keydown", (e) => { if (e.target.closest && e.target.closest("input,textarea,select,.cal-reader")) return; if (document.activeElement === PL.scene.S.canvas) { if (e.key === "ArrowRight") C.turn(1); if (e.key === "ArrowLeft") C.turn(-1); if (e.key === "Enter") C.openShown(); } });
  if (PL.scene) PL.scene.S.canvas.tabIndex = 0;
})();
