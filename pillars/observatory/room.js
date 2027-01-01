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
  const ago = (iso) => { const t = new Date(iso).getTime(); if (!Number.isFinite(t)) return ""; const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; };

  /* ---------- the telescope and the dome (painting px, traced 22 Dec 2026 on world_observatory.webp) ---------- */
  const MOUTH = uv(597, 642), DOME = [uv(450, 640), uv(1035, 640), uv(1035, 1040), uv(450, 1040)];
  const SCREENS = [uv(555, 905), uv(822, 882)];
  /* the stars: an arc above the mouth from the left of the sky to the right, every other one a little further out */
  function stars(n) {
    return Array.from({ length: n }, (_, i) => { const a = Math.PI * (0.88 - 0.76 * (n === 1 ? 0.5 : i / (n - 1))), r = i % 2 ? 360 : 290; return uv(597 + Math.cos(a) * r * 1.05, 642 - Math.sin(a) * r); });
  }
  const scr = (S, p) => S.at(p[0], p[1]);
  const pts = (n) => (n ? ` · ${n} point${n === 1 ? "" : "s"}` : "");
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

  /* ---------- what each subject has from the last scan ---------- */
  function heads(D, id) { return D.signals.filter((x) => x.subject === id).sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))); }
  let sel = null, PL = null, aim = 0, from = MOUTH, to = null, flash = -9;
  function choose(id, S) { sel = id; aim = 0; said = null; flash = S ? S.t : flash; logAll = false; if (PL) PL.refresh(); paintLog(); }

  /* what the sky draws is read once and kept until something changes (a save, or the scan moving on), not parsed afresh 60 times a second */
  let FC = null;
  const frame = () => FC || (FC = { D: O.data(), n: new Map() });
  const freshN = (id) => { const f = frame(); if (!f.n.has(id)) f.n.set(id, O.fresh(id).length); return f.n.get(id); };
  addEventListener("pk:store", () => { FC = null; });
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
      if (i != null) { const s = D.subjects[i]; if (sel === s.id) return reveal("#ob-log"); return choose(s.id, S); }
      if (inside(x, y, DOME.map((p) => scr(S, p)))) { if (D.state !== "scanning") O.scan(); return; }
    },
    draw(g, S) {
      const D = frame().D, subs = D.subjects, P = stars(subs.length), t = S.t, scanning = D.state === "scanning";
      const mouth = scr(S, MOUTH), pts = P.map((p) => scr(S, p)), maxI = Math.max(1, ...subs.map((s) => s.ideas || 1));
      aim = S.still ? 1 : Math.min(1, aim + S.dt * 1.4);
      /* ambient deep-sky starlight motes & idle aperture shimmer (skipped under reduced motion) */
      if (!S.still) {
        g.save(); g.globalCompositeOperation = "lighter";
        for (let k = 0; k < 24; k++) {
          const u = ((k * 0.6180339887 + 0.07) % 0.92) + 0.04, v = ((k * 0.3819660113 + 0.05) % 0.44) + 0.04;
          const q = scr(S, [u, v]), tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.9 + (k % 5) * 0.25) + k * 2.1), 2);
          const rr = 0.9 + (k % 3) * 0.45;
          g.fillStyle = k % 4 === 0 ? `rgba(244,212,148,${0.32 * tw * S.fade})` : `rgba(196,216,255,${0.38 * tw * S.fade})`;
          g.beginPath(); g.arc(q[0], q[1], rr, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
      /* the constellation */
      g.save(); g.globalAlpha = 0.42 * S.fade; g.strokeStyle = "rgba(200,215,255,.66)"; g.lineWidth = 1.1; g.setLineDash([3, 5]); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore();
      /* gentle starlight breath at the telescope aperture when idle */
      if (!scanning && !sel) {
        const pulse = S.still ? 1 : 0.78 + 0.22 * Math.sin(t * 1.15), mr = S.per(0.055) * pulse;
        g.save(); g.globalCompositeOperation = "lighter";
        const mg = g.createRadialGradient(mouth[0], mouth[1], 0, mouth[0], mouth[1], mr);
        mg.addColorStop(0, `rgba(196,218,255,${0.30 * S.fade})`);
        mg.addColorStop(0.45, `rgba(156,140,255,${0.12 * S.fade})`);
        mg.addColorStop(1, "rgba(156,140,255,0)");
        g.fillStyle = mg; g.fillRect(mouth[0] - mr, mouth[1] - mr, mr * 2, mr * 2); g.restore();
      }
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
      const placed = [], counts = [], order = subs.map((s, i) => i).sort((a, b) => (subs[b].id === sel) - (subs[a].id === sel));
      order.forEach((i) => { const s = subs[i];
        const p = pts[i], c = rgb(COL[i % COL.length]), on = s.id === sel, n = freshN(s.id), r = S.per(0.008 + 0.014 * ((s.ideas || 1) / maxI)) * (on ? 1.35 : 1);
        const tw = S.still ? 1 : 0.85 + 0.15 * Math.sin(t * 1.7 + i * 1.3) + (on ? 0.3 * Math.exp(-(t - flash) * 2) : 0);
        g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4.5); gr.addColorStop(0, `rgba(${c.join(",")},${0.75 * tw * S.fade})`); gr.addColorStop(0.25, `rgba(${c.join(",")},${0.3 * tw * S.fade})`); gr.addColorStop(1, `rgba(${c.join(",")},0)`); g.fillStyle = gr; g.fillRect(p[0] - r * 4.5, p[1] - r * 4.5, r * 9, r * 9);
        g.fillStyle = `rgba(255,255,255,${0.95 * S.fade})`; g.beginPath(); g.arc(p[0], p[1], r * 0.45, 0, Math.PI * 2); g.fill(); g.restore();
        if (n && !on) counts.push({ n: String(n), p, r, c });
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
      /* how many headlines each star still has for you to look through: kept inside the screen and off the names (fresh eyes, 23 Dec) */
      g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; g.textBaseline = "middle";
      for (const k of counts) {
        const tw = g.measureText(k.n).width, right = k.p[0] + k.r * 1.4 + tw + 6 <= S.w, x = right ? k.p[0] + k.r * 1.4 : k.p[0] - k.r * 1.4 - tw, y = k.p[1] - k.r * 1.4;
        const b = [x - 3, y - 9, tw + 6, 18];
        if (x < 4 || b[1] < 58 || covered(S, ...b) || placed.some((q) => b[0] < q[0] + q[2] && b[0] + b[2] > q[0] && b[1] < q[1] + q[3] && b[1] + b[3] > q[1])) continue;
        placed.push(b); g.fillStyle = `rgb(${k.c.join(",")})`; g.textAlign = "left"; g.fillText(k.n, x, y);
      }
      g.restore();
      if (!subs.length) { const p = scr(S, uv(540, 420)); g.save(); g.globalAlpha = S.fade; g.font = `500 14px ${SANS}`; g.fillStyle = "#fbf1dd"; g.textAlign = "center"; g.fillText("No subjects yet. Add one below and it becomes a star.", clamp(p[0], 160, S.w - 160), p[1]); g.restore(); }
    },
  };
  function starAt(x, y, S) {
    const D = frame().D, pts = stars(D.subjects.length).map((p) => scr(S, p)), rr = Math.max(24, S.per(0.04));
    let best = null, bd = rr; pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } }); return best;
  }

  /* ---------- the next thing ---------- */
  function now() {
    const D = O.data(), subs = D.subjects;
    if (!subs.length) return { kicker: "The observatory", title: "Add a subject to watch", sub: "A word or two your ideas keep coming back to. It becomes a star in the sky.", action: "Add a subject", go: () => reveal("#o-add") };
    if (D.state === "scanning") return { kicker: "Scanning", title: `Looking for headlines on ${subs.length} subject${subs.length === 1 ? "" : "s"}`, sub: "Each subject's words go to the public Hacker News search; nothing else leaves this device. The headlines land just below.", action: "Watch them land", go: () => reveal("#ob-log") };
    const s = (sel && subs.find((x) => x.id === sel)) || null;
    const scanAct = { label: D.scanned ? "Scan again" : "Scan now", go: () => O.scan() };
    if (!D.scanned && !D.signals.length) return { kicker: `${subs.length} subjects in the sky`, title: "Scan the sky for headlines", sub: "Sends each subject's words to the public Hacker News search. What comes back lands just below, for you to keep or let go.", action: "Scan now", go: () => O.scan(), also: { label: "Add a subject", go: () => { reveal("#ob-log"); const i = document.querySelector("#ob-log-add input"); if (i) try { i.focus({ preventScroll: true }); } catch (_) {} } } };
    const fail = D.state === "failed" ? ` The last scan failed (${D.error || "news search unreachable"}); these are from before.` : "";
    const stale = D.scanned && Date.now() - new Date(D.scanned).getTime() > 864e5;
    const left = O.fresh(s ? s.id : null), h0 = left[0], hs = s ? heads(D, s.id) : D.signals;
    if (h0 && !stale) {
      const sub0 = subs.find((x) => x.id === h0.subject);
      return { kicker: `${s ? s.name : sub0 ? sub0.name : "Headline"} · ${left.length} to look through${s ? "" : ` · scanned ${ago(D.scanned)}`}`, title: h0.title, sub: `${h0.source}${h0.at ? ", " + ago(h0.at) : ""}${pts(h0.points)}. Not checked: keep it in your notes, or let it go.${fail}`,
        action: "Keep it", go: () => act("keep", h0), also: { label: "Let it go", go: () => act("dismiss", h0) } };
    }
    if (s && !hs.length) return { kicker: `${s.name} · ${s.ideas ? s.ideas + " of your ideas" : "added by you"}`, title: "No headlines on it in the last scan", sub: `Scanned ${ago(D.scanned)}.${fail}`, action: scanAct.label, go: scanAct.go, also: { label: "Write a note on it", go: () => { const f = document.getElementById("o-note"); if (f) f.subject.value = s.id; reveal("#o-note"); } } };
    if (D.signals.length && !stale) return { kicker: `${s ? s.name + " · " : ""}${hs.length} headline${hs.length === 1 ? "" : "s"} · scanned ${ago(D.scanned)}`, title: "You've been through every headline", sub: `What you kept is in your notes.${fail}`, action: "Scan again", go: () => O.scan(), also: { label: "Your notes", go: () => reveal("#o-notes") } };
    return { kicker: `${D.signals.length} headlines · scanned ${ago(D.scanned)}`, title: "Scan the sky again", sub: `The last scan is more than a day old.${fail}`, action: "Scan now", go: () => O.scan(), also: { label: "Your notes", go: () => reveal("#o-notes") } };
  }

  /* ---------- the night's log: what the scan found, gone through in the room (second room, 22 Dec 2026) ----------
     Under the card, the headlines from the last scan that you haven't kept or let go: the title opens the story, Keep puts it in your
     notes, Let go takes it out of the log; either says what it did, with Undo. A star chosen in the sky narrows the log to its subject.
     One field adds a subject. Every change goes through the page's own OBSERVATORY functions. */
  let said = null, logAll = false;
  const PAGE = 5;
  /* Fresh eyes (23 Dec 2026): the answer is one line in the room, never a toast as well (two of them used to pile up over the page). A
     headline kept or let go from its row is answered in the row's place; one kept from the gold card, right under the card. */
  const keyOf = (x) => `${(x && x.url) || ""}|${(x && x.title) || ""}`;
  function act(kind, x, fromRow) {
    const list = O.fresh(sel || null), at = fromRow ? list.findIndex((y) => keyOf(y) === keyOf(x)) : -1;
    const undo = kind === "keep" ? O.keep(x) : O.dismiss(x); FC = null; if (!undo) return;
    const short = x.title.length > 70 ? x.title.slice(0, 68) + "…" : x.title;
    let once = false; const back = () => { if (once) return; once = true; undo(); said = { text: "Put back as it was.", at: said && said.at }; paintLog(); if (PL) PL.refresh(); };
    said = { text: kind === "keep" ? `Kept "${short}" in your notes.` : `Let go of "${short}".`, undo: back, at: at >= 0 ? at : null };
    const i = O.data().subjects.findIndex((s) => s.id === x.subject); if (i >= 0 && PL && PL.scene && kind === "keep") flash = PL.scene.S.t;
    paintLog(); if (PL) PL.refresh();
  }
  const H = PK.h;
  const log = H("section.ob-log", { id: "ob-log", "aria-label": "Headlines found in the sky" });
  const nowEl = document.querySelector("[data-place-now]"); if (nowEl) nowEl.after(log);
  function paintLog() {
    const D = O.data(), subs = D.subjects, name = (id) => (subs.find((x) => x.id === id) || {}).name || "a subject you dropped";
    const s = sel && subs.find((x) => x.id === sel), left = O.fresh(s ? s.id : null), scanning = D.state === "scanning";
    const head = H("div.ob-log-head", null, H("h2", null, s ? `On ${s.name}` : "Found in the sky"));
    const stale = D.scanned && Date.now() - new Date(D.scanned).getTime() > 864e5;
    const line = scanning ? `Looking… ${D.progress.done} of ${D.progress.total} subjects. The headlines land here.`
      : D.state === "failed" ? `The last scan failed (${D.error || "news search unreachable"}). Your headlines from before are kept.`
      : D.scanned ? `${left.length ? left.length + " to look through" : "Nothing left to look through"} · scanned ${ago(D.scanned)} · from the public Hacker News search, not checked`
      : "Press Scan now and the headlines land here. Only your subjects' words leave this device, and only when you press it.";
    const chips = subs.length > 1 && D.signals.length ? H("div.ob-chips", { role: "group", "aria-label": "Show headlines on" },
      H("button.ob-chip" + (s ? "" : ".on"), { type: "button", "aria-pressed": String(!s), onclick: () => choose(null) }, `All · ${O.fresh().length}`),
      ...subs.map((x, i) => { const n = O.fresh(x.id).length; return H("button.ob-chip" + (s && s.id === x.id ? ".on" : ""), { type: "button", "aria-pressed": String(!!(s && s.id === x.id)), style: `--sc:${COL[i % COL.length]}`, onclick: () => choose(x.id) }, `${x.name} · ${n}`); })) : null;
    const shown = logAll ? left : left.slice(0, PAGE);
    const rows = shown.map((x) => { const i = Math.max(0, subs.findIndex((q) => q.id === x.subject));
      return H("article.ob-row", { style: `--sc:${COL[i % COL.length]}` },
        H("p.ob-row-k", null, H("i", { "aria-hidden": "true" }), name(x.subject)),
        /^https?:\/\//.test(x.url || "") ? H("a.ob-row-t", { href: x.url, target: "_blank", rel: "noopener" }, x.title) : H("span.ob-row-t", null, x.title),
        H("div.ob-row-f", null, H("p.ob-row-m", null, `${x.source || "Hacker News"}${x.at ? " · " + ago(x.at) : ""}${pts(x.points)}`),
          H("div.ob-row-acts", null, H("button.ob-btn.keep", { type: "button", onclick: () => act("keep", x, true) }, "Keep"), H("button.ob-btn", { type: "button", onclick: () => act("dismiss", x, true) }, "Let go")))); });
    const more = !logAll && left.length > PAGE ? H("button.ob-btn.ob-more", { type: "button", onclick: () => { logAll = true; paintLog(); } }, `Show ${left.length - PAGE} more`) : null;
    const saidEl = said ? H("p.ob-said", { role: "status" }, H("span", null, said.text), said.undo ? H("button.ob-btn", { type: "button", onclick: said.undo }, "Undo") : null) : null;
    const inRow = saidEl && typeof said.at === "number" && said.at <= rows.length, onAdd = saidEl && said.at === "add";
    if (inRow) rows.splice(said.at, 0, saidEl);
    /* the gold button scans whenever the card has no headline to offer; while it has one, the scan waits quietly at the foot of the log */
    const rescan = !scanning && D.scanned && left.length && !stale ? H("div.ob-rescan", null, H("span", null, `Last scan ${ago(D.scanned)}`), H("button.ob-btn", { type: "button", onclick: () => O.scan() }, "Scan again")) : null;
    const inp = H("input", { name: "name", required: true, maxlength: "60", placeholder: "A word or two", "aria-label": "A new subject to watch" });
    const add = H("form.ob-add", { id: "ob-log-add", onsubmit: (e) => { e.preventDefault(); const a = O.addSubject(inp.value); if (!a) return;
        said = { text: `Now watching ${a.subject.name}: it's a star in the sky. Scan to bring in its headlines.`, at: "add", undo: () => { a.undo(); said = { text: "Put back as it was.", at: "add" }; paintLog(); if (PL) PL.refresh(); } }; paintLog(); if (PL) PL.refresh(); } },
      H("label", null, "Watch another subject", inp), H("button.ob-btn", { type: "submit" }, "Watch it"));
    log.replaceChildren(...[saidEl && !inRow && !onAdd ? saidEl : null, head, H("p.ob-line", null, line), chips, ...rows, more, onAdd ? saidEl : null, add, rescan].filter(Boolean));
  }

  /* ---------- the shelves ---------- */
  function starCard(g, w, ht, s, i, n) {
    const c = COL[i % COL.length], bg = g.createRadialGradient(w / 2, ht * 0.45, 0, w / 2, ht * 0.45, w * 0.8); bg.addColorStop(0, "#1a1c3a"); bg.addColorStop(1, "#04050c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    let seed = i * 97 + 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.5})`; g.fillRect(rnd() * w, rnd() * ht, 1.2, 1.2); }
    const r = w * (0.05 + 0.05 * Math.min(1, (s.ideas || 1) / 14)), gr = g.createRadialGradient(w / 2, ht * 0.42, 0, w / 2, ht * 0.42, r * 4); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, ht);
    g.fillStyle = "#fff"; g.beginPath(); g.arc(w / 2, ht * 0.42, r * 0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = c; g.font = `600 ${Math.round(w / 9)}px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(n ? `${n} headline${n === 1 ? "" : "s"}` : s.ideas ? `${s.ideas} ideas` : "yours", w / 2, ht * 0.82);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1d3c"); bg.addColorStop(1, "#05060c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#c9c2ff"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["notes", "Your notes", "What you kept, checked or wondered", "#o-note", "M-24 -30h40l10 10v50h-50z M-14 -6h28 M-14 6h28 M-14 18h18"],
    ["forecasts", "Your forecasts", "What you expect, and by when", "#ob-brier-v2", "M-30 26v-20 M-10 26v-36 M10 26v-26 M30 26v-48"],
    ["sky", "Every headline", "All of the last scan, kept or not", "#o-signals", "M-34 20l20 -30l14 16l26 -36 M-36 30h72"],
    ["subjects", "Subjects", "Add one, drop one", "#o-subjects", "M0 -30l8 20h22l-18 13l7 21l-19 -13l-19 13l7 -21l-18 -13h22z"],
    ["chart", "Your subjects as a sky", "How many of your ideas, and when", "#o-chart", "M-36 24a36 36 0 0 1 72 0z M0 24v-36"],
  ];
  function shelves() {
    const D = O.data(), subs = D.subjects;
    return [
      subs.length ? { id: "subs", title: "Your subjects", note: "The stars in the sky", shape: "square", items: subs.map((s, i) => ({ id: s.id, title: s.name, sub: s.ideas ? `${s.ideas} of your ideas` : "added by you", art: { sig: "s" + s.id + heads(D, s.id).length, draw: (g, w, ht) => starCard(g, w, ht, s, i, heads(D, s.id).length) }, open: () => { choose(s.id); scrollTo({ top: 0, behavior: "smooth" }); } })) } : null,
      { id: "tools", title: "The observatory", shape: "square", items: TOOLS.map(([id, t, s, q, d]) => ({ id, title: t, sub: s, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => reveal(q) })) },
    ];
  }

  /* the old picture (stage.js: the dome with meteors falling toward each subject) lives with the tools now */
  const box = PK.h("section.glass.o-stagebox", { id: "o-stagebox", "aria-label": "The dome at a glance" }, PK.h("h2", null, "The dome at a glance"), PK.h("div.o-stage-frame"));
  const app = document.getElementById("app"); if (app) { const live = app.querySelector(".o-live"); if (live) live.after(box); else app.append(box); }
  window.OBSERVATORY_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".o-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "Everything in the observatory", note: "Your subjects, every headline, your notes and your forecasts" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  /* the scan's state lives in app.js, not the store: watch it so the card and beam follow a scan from start to end */
  let was = ""; setInterval(() => { const d = O.data(), s = d.state + d.progress.done; if (s !== was) { was = s; FC = null; if (d.state === "scanning") said = null; if (PL) PL.refresh(); paintLog(); } }, 400);
  addEventListener("pk:store", paintLog); paintLog();
  window.__observatoryRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), stars: () => stars(O.data().subjects.length), sel: () => sel, choose };
})();
