/* Argus's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the lens room: a great lens hung over a light table, prints
   on strings all round. The newest photos on this device lie as prints on the light table, in its perspective; tap one and it rises
   into the lens, magnified, with its grade and whether it looks like a duplicate. Tap the lens to open the photo in the album's viewer,
   the bare table to add photos (cleaned of metadata here). While the passcode lock is closed nothing of his is drawn. Reads
   window.ARGUS; deleting, adding and cleaning all go through the page's own forms. */
(function () {
  "use strict";
  const PK = window.PK, A = window.ARGUS; if (!PK || !PK.place || !A || !A.photos) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- the lens and the light table (painting px, traced 22 Dec 2026 on world_argus.webp) ---------- */
  const LENS = uv(545, 730), LENS_R = 170 / W;
  const TABLE = { l: [95, 1378], f: [620, 1342], r: [1025, 1400], n: [420, 1465] };   // left, far, right and near corners of the glass top
  const onTable = (u, v) => { const L = TABLE.l, F = TABLE.f, R = TABLE.r, N = TABLE.n, x = L[0] + (F[0] - L[0]) * u + (N[0] - L[0]) * v + (L[0] - F[0] + R[0] - N[0]) * u * v, y = L[1] + (F[1] - L[1]) * u + (N[1] - L[1]) * v + (L[1] - F[1] + R[1] - N[1]) * u * v; return uv(x, y); };
  const SLOTS = [[0.12, 0.2], [0.38, 0.2], [0.64, 0.2], [0.12, 0.58], [0.38, 0.58], [0.64, 0.58]];   // where prints lie, in table units
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const tableQuad = (S) => [TABLE.l, TABLE.f, TABLE.r, TABLE.n].map(([x, y]) => scr(S, uv(x, y)));
  const printQuad = (S, k) => { const [u, v] = SLOTS[k], du = 0.22, dv = 0.3; return [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]].map(([a, b]) => scr(S, onTable(a, b))); };
  const tab = (id, sel) => { const b = document.getElementById(id); if (b && b.getAttribute("aria-selected") !== "true") b.click(); requestAnimationFrame(() => { const el = document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); }); };
  const allowed = () => { try { return !document.getElementById("pk-lock") && (!localStorage.getItem("prometheus.lock.hash") || sessionStorage.getItem("prometheus.lock.open") === "1"); } catch (_) { return false; } };

  /* the photos, newest first, as images */
  const imgs = new Map();
  function img(p) {
    if (imgs.has(p.id)) return imgs.get(p.id);
    const im = new Image(); im.decoding = "async"; if (p.blob instanceof Blob) { im.src = URL.createObjectURL(p.blob); im.addEventListener("load", () => PL && PL.refresh(), { once: true }); }
    imgs.set(p.id, im); return im;
  }
  const newest = () => (allowed() ? A.photos().slice().sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))) : []);
  const ok = (im) => im && im.complete && im.naturalWidth;

  let PL = null, sel = null, rise = 1, flash = -9;
  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  const scene = {
    label: "The lens room. Your newest photos lie as prints on the light table; tap one and it rises into the lens with its grade and whether it looks like a duplicate. Tap the lens to open it, the empty table to add photos.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) return;
      if (h.print) { if (sel === h.print.id) return A.open(sel); sel = h.print.id; rise = 0; flash = S.t; if (PL) PL.refresh(); return; }
      if (h.lens) { const p = cur(); if (p) return A.open(p.id); return tab("t-add", "#g-form"); }
      if (h.table) return tab("t-add", "#g-form");
    },
    draw(g, S) {
      const list = newest(), dups = A.dups(), t = S.t, p = cur(list);
      rise = S.still ? 1 : Math.min(1, rise + S.dt * 1.8);
      /* the prints on the table */
      list.slice(0, SLOTS.length).forEach((ph, k) => {
        const q = printQuad(S, k), im = img(ph), on = ph.id === sel; if (on && rise < 1) return;
        g.save(); g.globalAlpha = 0.95 * S.fade;
        g.fillStyle = "#f4f1ea"; g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fill();
        if (ok(im)) { const inner = q.map(([x, y], i) => { const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2; return [x + (cx - x) * 0.12, y + (cy - y) * 0.12]; }); PK.onQuad(g, im, inner, 16); }
        if (dups.has(ph.id)) { g.fillStyle = "rgba(255,110,100,.9)"; g.beginPath(); g.arc(q[1][0], q[1][1], 6, 0, Math.PI * 2); g.fill(); }
        if (on) { g.strokeStyle = "#f4d494"; g.lineWidth = 2; g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.stroke(); }
        g.restore();
      });
      /* the lens: the chosen photo, magnified, rising in (on a wide screen, where the painted lens sits above the top of the window,
         the same view hangs over the table as a loupe) */
      const { c, R } = lensAt(S);
      if (p) {
        const im = img(p);
        if (ok(im)) { const k = 0.5 + 0.5 * rise, s = Math.max((R * 2) / im.naturalWidth, (R * 2) / im.naturalHeight) * (1.08 + (S.still ? 0 : 0.02 * Math.sin(t * 0.6))) * k;
          g.save(); g.globalAlpha = (0.25 + 0.7 * rise) * S.fade; g.beginPath(); g.arc(c[0], c[1], R, 0, Math.PI * 2); g.clip(); g.drawImage(im, c[0] - (im.naturalWidth * s) / 2, c[1] - (im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
          const v = g.createRadialGradient(c[0], c[1], R * 0.55, c[0], c[1], R); v.addColorStop(0, "rgba(0,20,20,0)"); v.addColorStop(1, "rgba(0,20,20,.55)"); g.fillStyle = v; g.fillRect(c[0] - R, c[1] - R, R * 2, R * 2); g.restore(); }
        /* its label under the lens */
        const dup = dups.has(p.id), l1 = p.caption || p.pillar || "Photo", l2 = [p.pillar, p.grade != null ? `optical grade ${p.grade}%` : null, dup ? "looks like a duplicate" : null].filter(Boolean).join(" · ");
        g.save(); g.globalAlpha = S.fade; g.font = `600 15px ${SERIF}`; const w1 = g.measureText(l1).width; g.font = `500 13px ${SANS}`; const w2 = g.measureText(l2).width, bw = Math.min(S.w - 16, Math.max(w1, w2) + 24), x = clamp(c[0] - bw / 2, 8, S.w - bw - 8); let y = c[1] + R + 16; if (covered(S, x, y, bw, 46)) y = Math.max(58, c[1] - R - 62);   /* above the lens when the page's words sit under it */
        g.fillStyle = "rgba(4,16,16,.8)"; g.beginPath(); g.roundRect(x, y, bw, 46, 12); g.fill(); g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#fbf1dd"; g.font = `600 15px ${SERIF}`; g.fillText(l1, x + 12, y + 15, bw - 24); g.fillStyle = dup ? "#ffaa9a" : "#a8f0e0"; g.font = `500 13px ${SANS}`; g.fillText(l2, x + 12, y + 33, bw - 24); g.restore();
      } else {
        /* an empty lens breathes, and says what it is for */
        g.save(); g.globalCompositeOperation = "lighter"; const k = S.still ? 0.6 : 0.5 + 0.2 * Math.sin(t * 0.9); const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], R); gr.addColorStop(0, `rgba(140,255,230,${0.18 * k * S.fade})`); gr.addColorStop(1, "rgba(140,255,230,0)"); g.fillStyle = gr; g.fillRect(c[0] - R, c[1] - R, R * 2, R * 2); g.restore();
        const msg = allowed() ? (A.ready ? "No photos on this device yet" : "Opening the album…") : "The album is locked";
        g.save(); g.globalAlpha = S.fade; g.font = `500 14px ${SANS}`; const w = g.measureText(msg).width + 24, x = clamp(c[0] - w / 2, 8, S.w - w - 8), y = c[1] + R + 16; g.fillStyle = "rgba(4,16,16,.8)"; g.beginPath(); g.roundRect(x, y, w, 32, 16); g.fill(); g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(msg, x + 12, y + 16); g.restore();
      }
      /* the table glows a little brighter under a finger's choice */
      if (!S.still && t - flash < 1) { const q = tableQuad(S); g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.25 * (1 - (t - flash)) * S.fade; g.fillStyle = "#a8fff0"; g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fill(); g.restore(); }
    },
  };
  function lensAt(S) {
    const c = scr(S, LENS), R = S.per(LENS_R);
    if (c[1] - R * 0.4 > 64) return { c, R };
    const top = Math.min(...tableQuad(S).map((p) => p[1])), r = Math.min(R, (top - 90) / 2.2);
    return { c: [S.w / 2, Math.max(r + 70, top - r - 24)], R: Math.max(60, r) };
  }
  function cur(list) { const l = list || newest(); return (sel && l.find((p) => p.id === sel)) || l[0] || null; }
  function hit(x, y, S) {
    const list = newest();
    for (let k = 0; k < Math.min(list.length, SLOTS.length); k++) if (inside(x, y, printQuad(S, k))) return { print: list[k] };
    const L = lensAt(S); if (Math.hypot(x - L.c[0], y - L.c[1]) < L.R * 1.15) return { lens: true };
    if (inside(x, y, tableQuad(S))) return { table: true };
    return null;
  }

  /* ---------- the next thing ---------- */
  function now() {
    if (!allowed()) return { kicker: "Argus", title: "The album is locked", sub: "Open the passcode lock to see your photos here.", action: "Scrub a photo to share", go: () => { const el = document.getElementById("ar-scrub-v2"); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView()); } };
    const list = newest(), dups = A.dups(), p = sel && list.find((x) => x.id === sel);
    const add = { label: "Add photos", go: () => tab("t-add", "#g-form") };
    if (p) return { kicker: `${p.pillar}${p.pairId ? " · " + p.pairId : ""}${dups.has(p.id) ? " · looks like a duplicate" : ""}`, title: p.caption || "Photo", sub: [String(p.at || "").slice(0, 10), p.grade != null ? `optical grade ${p.grade}%` : null, p.width ? `${p.width}×${p.height}` : null, "metadata stripped"].filter(Boolean).join(" · "), action: "Open it", go: () => A.open(p.id), also: dups.has(p.id) ? { label: "Show the duplicates", go: () => { A.showDups(); tab("t-all", "#g-grid"); } } : add };
    if (!list.length) return { kicker: "The lens room", title: A.ready ? "Add your first photos" : "Opening the album", sub: "Each one is redrawn here to strip GPS and camera details, fingerprinted to catch duplicates and graded. Nothing leaves this device.", action: "Add photos", go: () => tab("t-add", "#g-form"), also: { label: "Scrub a photo to share", go: () => { const el = document.getElementById("ar-scrub-v2"); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView()); } } };
    if (dups.size) return { kicker: `${list.length} photos on this device`, title: `${dups.size} look like duplicates`, sub: "Same picture, near enough, by fingerprint. Look before you delete either.", action: "Show the duplicates", go: () => { A.showDups(); tab("t-all", "#g-grid"); }, also: add };
    const n = list[0];
    return { kicker: `${list.length} photo${list.length === 1 ? "" : "s"} on this device`, title: n.caption || "Your newest photo", sub: `Added ${String(n.at || "").slice(0, 10)}. Tap a print on the table to look closer.`, action: "Open it", go: () => A.open(n.id), also: add };
  }

  /* ---------- the shelves ---------- */
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#0f2a28"); bg.addColorStop(1, "#040a0a"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#a8f0e0"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["add", "Add photos", "Metadata stripped, here only", "t-add", "#g-form", "M0 -30v60 M-30 0h60"],
    ["album", "The album", "Search, pairs, duplicates", "t-all", "#g-grid", "M-30 -24h60v48h-60z M-30 10l18 -14l14 10l12 -8l16 12"],
    ["exif", "EXIF forensics", "What a photo gives away", "t-exif", "#argus-exif", "M0 0m-24 0a24 24 0 1 0 48 0a24 24 0 1 0 -48 0 M18 18l16 16"],
    ["coin", "Coin photo check", "Twenty optical rules", "t-coin", "#qc-summary", "M0 0m-28 0a28 28 0 1 0 56 0a28 28 0 1 0 -56 0 M0 0m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0"],
    ["cmp", "Before and after", "Hearth pairs, side by side", "t-cmp", "#cmp-box", "M-30 -24h60v48h-60z M0 -30v60"],
    ["corpus", "Corpus binder", "The duplicate queue and the vault", "t-corpus", "#c-dup", "M-24 -30h48v60h-48z M-24 -14h48 M-24 2h48"],
    ["scrub", "Scrub to share", "A clean copy to download", null, "#ar-scrub-v2", "M-26 -26l52 52 M-30 20l50 -50"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const list = newest().slice(0, 18);
    return [
      list.length ? { id: "photos", title: "Your newest photos", note: "On this device only", shape: "square", items: list.map((p) => ({ id: String(p.id), title: p.caption || p.pillar, sub: `${p.pillar}${p.grade != null ? " · " + p.grade + "%" : ""}`, art: { sig: "p" + p.id + (ok(img(p)) ? "y" : "n"), draw: (g, w, ht) => { g.fillStyle = "#0b1414"; g.fillRect(0, 0, w, ht); const im = img(p); if (ok(im)) { const s = Math.max(w / im.naturalWidth, ht / im.naturalHeight); g.drawImage(im, (w - im.naturalWidth * s) / 2, (ht - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); } } }, open: () => { sel = p.id; rise = 0; if (PL) PL.refresh(); scrollTo({ top: 0, behavior: "smooth" }); } })) } : null,
      refShelf(),
      { id: "tools", title: "The lens room", shape: "square", items: TOOLS.map(([id, t, s, tb, q, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => (tb ? tab(tb, q) : (() => { const el = document.querySelector(q); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView()); })()) })) },
    ];
  }

  /* the old picture (stage.js: local photos on a turning ring) lives in the album now */
  const box = PK.h("section.glass.a-stagebox", { id: "a-stagebox", "aria-label": "The album turning" }, PK.h("h2", null, "The album turning"), PK.h("div.a-stage-frame"));
  const pane = document.getElementById("p-all"); if (pane) pane.append(box);
  window.ARGUS_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".a-stage-frame"), o);   /* its readouts come along under it (PK.inset) */

  PL = PK.place({ scene, now, shelves, desk: { title: "The lens room's tools", note: "Adding photos, the album, forensics, the coin check, compare, the corpus binder" } });
  addEventListener("argus:photos", () => { const ids = new Set(A.photos().map((p) => p.id)); for (const [id, im] of imgs) if (!ids.has(id)) { if (im.src.startsWith("blob:")) URL.revokeObjectURL(im.src); imgs.delete(id); } if (sel && !ids.has(sel)) sel = null; if (PL) PL.refresh(); });
  addEventListener("pk:store", () => PL && PL.refresh()); addEventListener("pk:lock", () => PL && PL.refresh());
  window.__argusRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), slot: (k) => { const [u, v] = SLOTS[k]; return onTable(u + 0.11, v + 0.15); }, lens: LENS, sel: () => sel };
})();
