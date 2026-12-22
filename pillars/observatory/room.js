/* Observatory's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the dome on its ridge at night, the slit open and the
   telescope raised. The subjects your ideas keep returning to stand as stars in the painted sky, on an arc around the telescope's
   mouth, bigger the more of your ideas they come from, joined into one constellation. Tap a star and the telescope's beam swings
   onto it, and the card under the painting gives its newest headline from the last scan. While a scan runs the beam sweeps the sky.
   Tap the dome for the scan itself. Reads window.OBSERVATORY; the only things it changes go through the page's own scan and forms. */
(function () {
  "use strict";
  const PK = window.PK, O = window.OBSERVATORY; if (!PK || !PK.place || !O || !O.data) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const COL = ["#9c8cff", "#5ee7ff", "#ffc552", "#ff8fb8", "#7dffc0", "#ff9d5c", "#c9b8ea"];
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const reveal = (sel) => { const el = document.querySelector(sel); if (!el) return; if (PK.reveal) PK.reveal(el); else el.scrollIntoView({ block: "start" }); };
  const ago = (iso) => { const t = new Date(iso).getTime(); if (!Number.isFinite(t)) return ""; const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; };

  /* ---------- the telescope and the dome (painting px, traced 22 Dec 2026 on world_observatory.webp) ---------- */
  const MOUTH = uv(597, 642), DOME = [uv(450, 640), uv(1035, 640), uv(1035, 1040), uv(450, 1040)];
  const SCREENS = [uv(555, 905), uv(822, 882)];
  /* the stars: an arc above the mouth from the left of the sky to the right, every other one a little further out */
  function stars(n) {
    return Array.from({ length: n }, (_, i) => { const a = Math.PI * (0.88 - 0.76 * (n === 1 ? 0.5 : i / (n - 1))), r = i % 2 ? 360 : 290; return uv(597 + Math.cos(a) * r * 1.05, 642 - Math.sin(a) * r); });
  }
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

  /* ---------- what each subject has from the last scan ---------- */
  function heads(D, id) { return D.signals.filter((x) => x.subject === id).sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))); }
  let sel = null, PL = null, aim = 0, from = MOUTH, to = null, flash = -9;
  function choose(id, S) { sel = id; aim = 0; flash = S ? S.t : flash; if (PL) PL.refresh(); }

  let covers = [], coverAt = -9;
  function covered(S, x, y, w, ht) {
    if (S.t - coverAt > 0.5 || S.t < coverAt) { coverAt = S.t; covers = [...document.querySelectorAll(".hero h1, .hero .kicker, [data-place-now] > *")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); }
    return covers.some((r) => x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + ht > r.top - 4);
  }
  const scene = {
    label: "The observatory at night. The subjects your ideas keep returning to are stars in the sky, bigger the more of your ideas they come from. Tap a star for its newest headline; tap the dome to scan the sky.",
    hover(x, y, S) { S.canvas.style.cursor = starAt(x, y, S) != null || inside(x, y, DOME.map((p) => scr(S, p))) ? "pointer" : "default"; },
    tap(x, y, S) {
      const D = O.data(), i = starAt(x, y, S);
      if (i != null) { const s = D.subjects[i]; if (sel === s.id) { const h = heads(D, s.id)[0]; if (h) return O.noteFrom(h); return reveal("#o-subjects"); } return choose(s.id, S); }
      if (inside(x, y, DOME.map((p) => scr(S, p)))) { if (D.state !== "scanning") O.scan(); return; }
    },
    draw(g, S) {
      const D = O.data(), subs = D.subjects, P = stars(subs.length), t = S.t, scanning = D.state === "scanning";
      const mouth = scr(S, MOUTH), pts = P.map((p) => scr(S, p)), maxI = Math.max(1, ...subs.map((s) => s.ideas || 1));
      aim = S.still ? 1 : Math.min(1, aim + S.dt * 1.4);
      /* the constellation */
      g.save(); g.globalAlpha = 0.35 * S.fade; g.strokeStyle = "rgba(200,210,255,.6)"; g.lineWidth = 1; g.setLineDash([3, 5]); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore();
      /* the beam: sweeping while a scan runs, on the chosen star otherwise */
      const si = sel ? subs.findIndex((s) => s.id === sel) : -1;
      let tgt = null;
      if (scanning) { const u = (Math.sin(t * 1.1) + 1) / 2, k = u * (pts.length - 1), a = pts[Math.floor(k)] || pts[0], b = pts[Math.ceil(k)] || a, f = k - Math.floor(k); tgt = a && [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
      else if (si >= 0) { const p = pts[si]; tgt = [mouth[0] + (p[0] - mouth[0]) * aim, mouth[1] + (p[1] - mouth[1]) * aim]; }
      if (tgt) {
        const dx = tgt[0] - mouth[0], dy = tgt[1] - mouth[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, wd = S.per(0.02), col = scanning ? [180, 220, 255] : rgb(COL[si % COL.length]);
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createLinearGradient(mouth[0], mouth[1], tgt[0], tgt[1]); gr.addColorStop(0, `rgba(${col.join(",")},${0.38 * S.fade})`); gr.addColorStop(1, `rgba(${col.join(",")},${0.06 * S.fade})`);
        g.fillStyle = gr; g.beginPath(); g.moveTo(mouth[0] + nx * wd * 0.6, mouth[1] + ny * wd * 0.6); g.lineTo(tgt[0] + nx * wd * 2.2, tgt[1] + ny * wd * 2.2); g.lineTo(tgt[0] - nx * wd * 2.2, tgt[1] - ny * wd * 2.2); g.lineTo(mouth[0] - nx * wd * 0.6, mouth[1] - ny * wd * 0.6); g.closePath(); g.fill(); g.restore();
      }
      /* the dome's screens glow when there are headlines */
      if (D.signals.length || scanning) { g.save(); g.globalCompositeOperation = "lighter"; for (const p of SCREENS) { const q = scr(S, p), r = S.per(0.035) * (scanning && !S.still ? 1 + 0.25 * Math.sin(t * 6) : 1); const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); gr.addColorStop(0, `rgba(170,200,255,${0.45 * S.fade})`); gr.addColorStop(1, "rgba(150,180,255,0)"); g.fillStyle = gr; g.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); } g.restore(); }
      /* the stars and their names */
      const placed = [], order = subs.map((s, i) => i).sort((a, b) => (subs[b].id === sel) - (subs[a].id === sel));
      order.forEach((i) => { const s = subs[i];
        const p = pts[i], c = rgb(COL[i % COL.length]), on = s.id === sel, n = heads(D, s.id).length, r = S.per(0.008 + 0.014 * ((s.ideas || 1) / maxI)) * (on ? 1.35 : 1);
        const tw = S.still ? 1 : 0.85 + 0.15 * Math.sin(t * 1.7 + i * 1.3) + (on ? 0.3 * Math.exp(-(t - flash) * 2) : 0);
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4.5); gr.addColorStop(0, `rgba(${c.join(",")},${0.75 * tw * S.fade})`); gr.addColorStop(0.25, `rgba(${c.join(",")},${0.3 * tw * S.fade})`); gr.addColorStop(1, `rgba(${c.join(",")},0)`); g.fillStyle = gr; g.fillRect(p[0] - r * 4.5, p[1] - r * 4.5, r * 9, r * 9);
        g.fillStyle = `rgba(255,255,255,${0.95 * S.fade})`; g.beginPath(); g.arc(p[0], p[1], r * 0.45, 0, Math.PI * 2); g.fill(); g.restore();
        if (n && !on) { g.save(); g.globalAlpha = S.fade; g.fillStyle = `rgb(${c.join(",")})`; g.font = `600 13px ${SANS}`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(String(n), p[0] + r * 1.4, p[1] - r * 1.4); g.restore(); }
        const name = s.name;
        {
          g.save(); g.globalAlpha = S.fade; g.font = `${on ? 600 : 500} ${on ? 16 : 13}px ${on ? SERIF : SANS}`; g.textAlign = "center"; g.textBaseline = "top";
          const tw2 = g.measureText(name).width, x = clamp(p[0], tw2 / 2 + 8, S.w - tw2 / 2 - 8), y = p[1] + r * 2.2, box = [x - tw2 / 2 - 8, y - 3, tw2 + 16, (on ? 16 : 13) + 8];
          /* a name never sits under the top bar, the headline or the card, or on another name (the chosen one is placed first) */
          if (box[1] < 58 || covered(S, ...box) || (!on && placed.some((b) => box[0] < b[0] + b[2] + 4 && box[0] + box[2] + 4 > b[0] && box[1] < b[1] + b[3] + 2 && box[1] + box[3] + 2 > b[1]))) { g.restore(); return; }
          placed.push(box);
          g.fillStyle = "rgba(4,6,14,.72)"; g.beginPath(); g.roundRect(x - tw2 / 2 - 8, y - 3, tw2 + 16, (on ? 16 : 13) + 8, 10); g.fill();
          g.fillStyle = on ? "#fbf1dd" : `rgb(${c.join(",")})`; g.fillText(name, x, y + 1); g.restore();
        }
      });
      if (!subs.length) { const p = scr(S, uv(540, 420)); g.save(); g.globalAlpha = S.fade; g.font = `500 14px ${SANS}`; g.fillStyle = "#fbf1dd"; g.textAlign = "center"; g.fillText("No subjects yet. Add one below and it becomes a star.", clamp(p[0], 160, S.w - 160), p[1]); g.restore(); }
    },
  };
  function starAt(x, y, S) {
    const D = O.data(), pts = stars(D.subjects.length).map((p) => scr(S, p)), rr = Math.max(24, S.per(0.04));
    let best = null, bd = rr; pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } }); return best;
  }

  /* ---------- the next thing ---------- */
  function now() {
    const D = O.data(), subs = D.subjects;
    if (!subs.length) return { kicker: "The observatory", title: "Add a subject to watch", sub: "A word or two your ideas keep coming back to. It becomes a star in the sky.", action: "Add a subject", go: () => reveal("#o-add") };
    if (D.state === "scanning") return { kicker: "Scanning", title: `Looking for headlines on ${subs.length} subject${subs.length === 1 ? "" : "s"}`, sub: "Each subject's words go to the public Hacker News search. Nothing else leaves this device.", action: "Show the live sky", go: () => reveal("#o-signals") };
    const s = (sel && subs.find((x) => x.id === sel)) || null;
    const scanAct = { label: D.scanned ? "Scan again" : "Scan now", go: () => O.scan() };
    if (!D.scanned && !D.signals.length) return { kicker: `${subs.length} subjects in the sky`, title: "Scan the sky for headlines", sub: "Sends each subject's words to the public Hacker News search. What comes back stays unverified until you note it.", action: "Scan now", go: () => O.scan(), also: { label: "Add a subject", go: () => reveal("#o-add") } };
    const fail = D.state === "failed" ? ` The last scan failed (${D.error || "news search unreachable"}); these are from before.` : "";
    if (s) {
      const hs = heads(D, s.id), h0 = hs[0];
      if (!h0) return { kicker: `${s.name} · ${s.ideas ? s.ideas + " of your ideas" : "added by you"}`, title: "No headlines on it in the last scan", sub: `Scanned ${ago(D.scanned)}.${fail}`, action: scanAct.label, go: scanAct.go, also: { label: "Write a note on it", go: () => { const f = document.getElementById("o-note"); if (f) f.subject.value = s.id; reveal("#o-note"); } } };
      return { kicker: `${s.name} · ${hs.length} headline${hs.length === 1 ? "" : "s"} · unverified`, title: h0.title, sub: `${h0.source}${h0.at ? ", " + ago(h0.at) : ""}${h0.points ? " · " + h0.points + " points" : ""}. Note it to keep it as your own.${fail}`, action: "Note it", go: () => O.noteFrom(h0), also: { label: "Read it", go: () => window.open(h0.url, "_blank", "noopener") } };
    }
    const newest = D.signals.slice().sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")))[0], ns = newest && subs.find((x) => x.id === newest.subject);
    const stale = D.scanned && Date.now() - new Date(D.scanned).getTime() > 864e5;
    if (newest && ns && !stale) return { kicker: `Newest · ${ns.name} · unverified`, title: newest.title, sub: `${newest.source}${newest.at ? ", " + ago(newest.at) : ""}. Tap a star for its own headlines.${fail}`, action: "Note it", go: () => O.noteFrom(newest), also: scanAct };
    return { kicker: `${D.signals.length} headlines · scanned ${ago(D.scanned)}`, title: "Scan the sky again", sub: `The last scan is more than a day old.${fail}`, action: "Scan now", go: () => O.scan(), also: { label: "Show the live sky", go: () => reveal("#o-signals") } };
  }

  /* ---------- the shelves ---------- */
  function starCard(g, w, ht, s, i, n) {
    const c = COL[i % COL.length], bg = g.createRadialGradient(w / 2, ht * 0.45, 0, w / 2, ht * 0.45, w * 0.8); bg.addColorStop(0, "#1a1c3a"); bg.addColorStop(1, "#04050c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    let seed = i * 97 + 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.5})`; g.fillRect(rnd() * w, rnd() * ht, 1.2, 1.2); }
    const r = w * (0.05 + 0.05 * Math.min(1, (s.ideas || 1) / 14)), gr = g.createRadialGradient(w / 2, ht * 0.42, 0, w / 2, ht * 0.42, r * 4); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, ht);
    g.fillStyle = "#fff"; g.beginPath(); g.arc(w / 2, ht * 0.42, r * 0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = c; g.font = `600 ${Math.round(w / 9)}px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(n ? `${n} headline${n === 1 ? "" : "s"}` : s.ideas ? `${s.ideas} ideas` : "yours", w / 2, ht * 0.82);
  }
  function headCard(g, w, ht, x, i) {
    const c = COL[i % COL.length], bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#14162e"); bg.addColorStop(1, "#05060c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.86, ht * 0.12); g.lineTo(w * 0.55, ht * 0.4); g.stroke();
    g.fillStyle = "#fbf1dd"; g.font = `500 ${Math.round(w / 13)}px ${SERIF}`; g.textAlign = "left"; g.textBaseline = "top";
    const words = String(x.title).split(/\s+/); let line = "", y = ht * 0.46, lh = w / 11;
    for (const wd of words) { const tt = line ? line + " " + wd : wd; if (g.measureText(tt).width > w * 0.86) { g.fillText(line, w * 0.07, y); line = wd; y += lh; if (y > ht - lh * 1.2) { line = ""; break; } } else line = tt; }
    if (line) g.fillText(line, w * 0.07, y);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1d3c"); bg.addColorStop(1, "#05060c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#c9c2ff"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["sky", "The live sky", "Every headline from the last scan", "#o-signals", "M-34 20l20 -30l14 16l26 -36 M-36 30h72"],
    ["notes", "Your observations", "Facts, opinions and questions, with sources", "#o-note", "M-24 -30h40l10 10v50h-50z M-14 -6h28 M-14 6h28 M-14 18h18"],
    ["subjects", "Subjects", "Add one, drop one", "#o-subjects", "M0 -30l8 20h22l-18 13l7 21l-19 -13l-19 13l7 -21l-18 -13h22z"],
    ["chart", "The dome chart", "Your canon as a sky", "#o-chart", "M-36 24a36 36 0 0 1 72 0z M0 24v-36"],
    ["forecasts", "Forecasts", "Your probabilities, scored once they resolve", "#ob-brier-v2", "M-30 26v-20 M-10 26v-36 M10 26v-26 M30 26v-48"],
  ];
  function shelves() {
    const D = O.data(), subs = D.subjects, sigs = D.signals.slice().sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))).slice(0, 12);
    const idx = (id) => Math.max(0, subs.findIndex((s) => s.id === id)), name = (id) => (subs.find((s) => s.id === id) || {}).name || "a dropped subject";
    return [
      sigs.length ? { id: "heads", title: "Newest headlines", note: "Unverified, from the last scan", shape: "wide", items: sigs.map((x, k) => ({ id: "h" + k + (x.url || "").length, title: name(x.subject), sub: ago(x.at), art: { sig: "h" + x.title, draw: (g, w, ht) => headCard(g, w, ht, x, idx(x.subject)) }, open: () => O.noteFrom(x) })) } : null,
      subs.length ? { id: "subs", title: "Your subjects", note: "The stars in the sky", shape: "square", items: subs.map((s, i) => ({ id: s.id, title: s.name, sub: s.ideas ? `${s.ideas} of your ideas` : "added by you", art: { sig: "s" + s.id + heads(D, s.id).length, draw: (g, w, ht) => starCard(g, w, ht, s, i, heads(D, s.id).length) }, open: () => { choose(s.id); scrollTo({ top: 0, behavior: "smooth" }); } })) } : null,
      { id: "tools", title: "The observatory", shape: "square", items: TOOLS.map(([id, t, s, q, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => reveal(q) })) },
    ];
  }

  /* the old picture (stage.js: the dome with meteors falling toward each subject) lives with the tools now */
  const box = PK.h("section.glass.o-stagebox", { id: "o-stagebox", "aria-label": "The dome at a glance" }, PK.h("h2", null, "The dome at a glance"), PK.h("div.o-stage-frame"));
  const app = document.getElementById("app"); if (app) { const live = app.querySelector(".o-live"); if (live) live.after(box); else app.append(box); }
  window.OBSERVATORY_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".o-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The observatory's tools", note: "The live sky, your observations, subjects, the dome chart and forecasts" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  /* the scan's state lives in app.js, not the store: watch it so the card and beam follow a scan from start to end */
  let was = O.data().state; setInterval(() => { const s = O.data().state; if (s !== was) { was = s; if (PL) PL.refresh(); } }, 400);
  window.__observatoryRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), stars: () => stars(O.data().subjects.length), sel: () => sel, choose };
})();
