/* Polis's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the civic forum at night: a temple, and before it a pair of
   scales on a stone plinth, wind turbines blinking on the ridge. The scales hold his watches: one glowing bead on the left pan for each
   that needs action, red, and on the right pan for each he is only watching, blue; what is resolved has left the scales. Tap a pan for
   the first watch in it, the plinth to add a watch, the temple for the county rules, the ridge for the civic directory. Reads
   window.POLIS; every change goes through the page's own forms and buttons. */
(function () {
  "use strict";
  const PK = window.PK, P = window.POLIS; if (!PK || !PK.place || !P || !P.data) return;
  const W = 1080, HT = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif', SANS = "system-ui, -apple-system, Segoe UI, sans-serif";
  const uv = (x, y) => [x / W, y / HT], clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- the scales, the plinth, the temple and the ridge (painting px, traced 22 Dec 2026 on world_polis.webp) ---------- */
  const PANS = { act: { c: [688, 943], rx: 48 }, watch: { c: [866, 942], rx: 51 } };
  const PIVOT = uv(775, 767);
  const PLINTH = [[600, 1027], [950, 1027], [950, 1180], [600, 1180]].map(([x, y]) => uv(x, y));
  const TEMPLE = [[480, 560], [1080, 560], [1080, 1000], [480, 1000]].map(([x, y]) => uv(x, y));
  const RIDGE = [[0, 660], [470, 660], [470, 820], [0, 820]].map(([x, y]) => uv(x, y));
  const TURBINES = [[82, 735], [168, 712], [286, 696], [418, 690], [236, 760]].map(([x, y]) => uv(x, y));
  const scr = (S, p) => S.at(p[0], p[1]);
  const inside = (x, y, Q) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const tab = (k, sel) => { const b = document.querySelector(`#app .tab[data-tab="${k}"]`); if (b && b.getAttribute("aria-selected") !== "true") b.click(); requestAnimationFrame(() => { const el = sel && document.querySelector(sel); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView({ block: "start" })); }); };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const days = (iso) => Math.round((new Date(iso + "T12:00:00") - new Date(today() + "T12:00:00")) / 864e5);
  const when = (n) => (n === 0 ? "today" : n === 1 ? "tomorrow" : n < 0 ? `${-n} day${n === -1 ? "" : "s"} past` : `in ${n} days`);
  const byDue = (a, b) => (a.due || "9999").localeCompare(b.due || "9999");

  function sides() {
    const w = P.data().watches;
    return { act: w.filter((x) => x.status === "action-needed").sort(byDue), watch: w.filter((x) => (x.status || "watching") === "watching").sort(byDue), resolved: w.filter((x) => x.status === "resolved") };
  }
  let PL = null, sel = null, flash = -9, flashSide = null;
  function beads(n, cx, cy, rx) {   /* a small pile: a row along the pan, then a smaller row on top */
    const out = [], per = Math.max(1, Math.min(7, n));
    for (let i = 0; i < Math.min(n, 14); i++) { const row = i < per ? 0 : 1, k = row ? i - per : i, m = row ? Math.min(n - per, 6) : per, x = cx + ((k - (m - 1) / 2) / Math.max(1, m)) * rx * 1.5 * (row ? 0.8 : 1), y = cy - 4 - row * 8; out.push([x, y]); }
    return out;
  }
  const scene = {
    label: "The forum at night. On the scales, a red bead on the left pan for each watch that needs action and a blue one on the right for each you are watching. Tap a pan for its first watch, the plinth to add one, the temple for the county rules, the ridge for the civic directory.",
    hover(x, y, S) { S.canvas.style.cursor = hit(x, y, S) ? "pointer" : "default"; },
    tap(x, y, S) {
      const h = hit(x, y, S); if (!h) { if (sel) { sel = null; if (PL) PL.refresh(); } return; }
      flash = S.t;
      if (h.pan) { flashSide = h.pan; const l = sides()[h.pan]; sel = l.length ? (sel === h.pan ? null : h.pan) : null; if (!l.length) return tab("watches", "#po-wform"); if (PL) PL.refresh(); return; }
      if (h.what === "plinth") return tab("watches", "#po-wform");
      if (h.what === "temple") return tab("rules", "#po-rules");
      if (h.what === "ridge") return tab("dir", "#po-dir");
    },
    draw(g, S) {
      const s = sides(), t = S.t, k = S.per(1 / W);
      /* the beads on each pan */
      for (const [side, col] of [["act", [255, 96, 96]], ["watch", [120, 180, 255]]]) {
        const pan = PANS[side], c = scr(S, uv(pan.c[0], pan.c[1])), n = s[side].length, on = sel === side, pulse = flashSide === side ? Math.exp(-(t - flash) * 2) : 0;
        if (on || pulse) { g.save(); g.globalCompositeOperation = "lighter"; const R = pan.rx * k * 1.6; const gr = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], R); gr.addColorStop(0, `rgba(${col.join(",")},${(on ? 0.35 : 0) + 0.35 * pulse})`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(c[0] - R, c[1] - R, R * 2, R * 2); g.restore(); }
        beads(n, c[0], c[1], pan.rx * k).forEach(([x, y], i) => {
          const tw = S.still ? 1 : 0.8 + 0.2 * Math.sin(t * (side === "act" ? 3 : 1.3) + i);
          g.save(); g.globalCompositeOperation = "lighter"; const r = Math.max(3.2, 5.5 * k * 1.2); const gr = g.createRadialGradient(x, y, 0, x, y, r * 3); gr.addColorStop(0, `rgba(${col.join(",")},${0.85 * tw * S.fade})`); gr.addColorStop(1, `rgba(${col.join(",")},0)`); g.fillStyle = gr; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
          g.fillStyle = `rgba(255,255,255,${0.9 * S.fade})`; g.beginPath(); g.arc(x, y, r * 0.5, 0, Math.PI * 2); g.fill(); g.restore();
        });
        /* the pan's count, under it; the two never overlap: each keeps to its own side of the pillar */
        const lab = side === "act" ? `${n} to act on` : `${n} watching`, mid = scr(S, PIVOT)[0];
        g.save(); g.globalAlpha = S.fade; g.font = `600 13px ${SANS}`; const w = g.measureText(lab).width + 16, y = c[1] + 14;
        const x = side === "act" ? clamp(Math.min(c[0] - w / 2, mid - 3 - w), 6, S.w - w - 6) : clamp(Math.max(c[0] - w / 2, mid + 3), 6, S.w - w - 6);
        g.fillStyle = "rgba(8,10,22,.74)"; g.beginPath(); g.roundRect(x, y, w, 24, 12); g.fill(); g.fillStyle = `rgb(${col.join(",")})`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(lab, x + 8, y + 12.5); g.restore();
      }
      /* the turbines' lights blink on the ridge */
      if (!S.still) TURBINES.forEach((p, i) => { const q = scr(S, p), on = Math.sin(t * 1.4 + i * 1.7) > 0.6; if (!on) return; g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], 10); gr.addColorStop(0, "rgba(120,170,255,.8)"); gr.addColorStop(1, "rgba(120,170,255,0)"); g.fillStyle = gr; g.fillRect(q[0] - 10, q[1] - 10, 20, 20); g.restore(); });
      if (!s.act.length && !s.watch.length) { const p = scr(S, uv(775, 1100)); g.save(); g.globalAlpha = S.fade; g.font = `500 14px ${SANS}`; const txt = "The scales are empty. Add a watch on the plinth.", w = g.measureText(txt).width + 24, x = clamp(p[0] - w / 2, 8, S.w - w - 8); g.fillStyle = "rgba(8,10,22,.8)"; g.beginPath(); g.roundRect(x, p[1] - 16, w, 32, 16); g.fill(); g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, x + 12, p[1]); g.restore(); }
    },
  };
  function hit(x, y, S) {
    for (const side of ["act", "watch"]) { const p = PANS[side], c = scr(S, uv(p.c[0], p.c[1])), rx = Math.max(30, S.per(p.rx / W) * 1.3); if (Math.abs(x - c[0]) < rx && y > c[1] - Math.max(36, rx) && y < c[1] + 40) return { pan: side }; }
    if (inside(x, y, PLINTH.map((p) => scr(S, p)))) return { what: "plinth" };
    if (inside(x, y, TEMPLE.map((p) => scr(S, p)))) return { what: "temple" };
    if (inside(x, y, RIDGE.map((p) => scr(S, p)))) return { what: "ridge" };
    return null;
  }

  /* ---------- the next thing ---------- */
  function card(w, kicker) {
    const n = w.due ? days(w.due) : null;
    return { kicker, title: w.title, sub: [w.jurisdiction, w.due ? `${w.due} (${when(n)})` : "no date", w.rule || null].filter(Boolean).join(" · "), action: "See its history", go: () => { location.href = "chronology/?watch=" + encodeURIComponent(w.id); }, also: { label: "The watchlist", go: () => tab("watches", "#po-watches") } };
  }
  function now() {
    const s = sides();
    if (sel && s[sel].length) return card(s[sel][0], sel === "act" ? `Needs action · ${s.act.length} on this pan` : `Watching · ${s.watch.length} on this pan`);
    if (s.act.length) return card(s.act[0], `${s.act.length} need${s.act.length === 1 ? "s" : ""} action`);
    const up = s.watch.filter((w) => w.due && days(w.due) >= 0);
    if (up.length) return card(up[0], "Next date ahead");
    if (s.watch.length) return card(s.watch[0], `${s.watch.length} watching`);
    return { kicker: "The forum", title: "Track a permit, a rule or a protection", sub: "Each watch you add is a bead on the scales until you resolve it.", action: "Add a watch", go: () => tab("watches", "#po-wform"), also: { label: "Kern County rules", go: () => tab("rules", "#po-rules") } };
  }

  /* ---------- the shelves ---------- */
  function watchCard(g, w, ht, x) {
    const act = x.status === "action-needed", col = act ? "#ff7a7a" : x.status === "resolved" ? "#8fe3b0" : "#8ab8ff", bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#1b2038"); bg.addColorStop(1, "#070912"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = col; g.lineWidth = w / 40; g.beginPath(); g.moveTo(w * 0.2, ht * 0.3); g.lineTo(w * 0.8, ht * 0.3); g.moveTo(w / 2, ht * 0.2); g.lineTo(w / 2, ht * 0.62); g.stroke();
    g.fillStyle = col; g.beginPath(); g.arc(w * 0.27, ht * 0.44, w * 0.07, 0, Math.PI * 2); g.arc(w * 0.73, ht * 0.44, w * 0.07, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fbf1dd"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = `600 ${Math.round(w / 9)}px ${SERIF}`; g.fillText(x.due ? x.due.slice(5).replace("-", "/") : x.jurisdiction, w / 2, ht * 0.84);
  }
  function door(g, w, ht, d) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b2038"); bg.addColorStop(1, "#070912"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "#c9d6ff"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round"; g.save(); g.translate(w / 2, ht / 2); g.scale(w / 140, w / 140); g.stroke(new Path2D(d)); g.restore();
  }
  const TOOLS = [
    ["add", "Add a watch", "Permit, rule or protection", "watches", "#po-wform", "M0 -30v60 M-30 0h60"],
    ["list", "The watchlist", "Everything tracked, action first", "watches", "#po-watches", "M-30 -20h60 M-30 0h60 M-30 20h40"],
    ["rules", "Kern County rules", "Each with the source's own words", "rules", "#po-rules", "M-24 -30h48v60h-48z M-14 -12h28 M-14 2h28 M-14 16h18"],
    ["notes", "Ballot notebook", "Facts, money and open questions", "ballot", "#po-nform", "M-26 -26h52v52h-52z M-26 -6l26 18l26 -18"],
    ["dir", "Civic directory", "Who to call, local to state", "dir", "#po-dir", "M0 -30l30 16v4h-60v-4z M-22 -6v28 M0 -6v28 M22 -6v28 M-30 26h60"],
    ["wui", "Defensible space", "The self-audit before June 1", null, "#po-wui-v2", "M0 -30c14 18 20 28 20 38a20 20 0 0 1 -40 0c0 -10 6 -20 20 -38z"],
  ];
  /* the sourced reference panels this pillar carries (kit/refs.js), each one tap away: real things to open on a fresh device */
  function refShelf() {
    const L = (window.PK_REFS_LIST || []).filter((r) => r.el && r.el.isConnected);
    return L.length ? { id: "refs", title: "Worth knowing", note: "Sourced: every line with the page it came from", shape: "square", items: L.map((r, i) => ({ id: r.id || "r" + i, title: r.title, sub: `${r.n} sourced line${r.n === 1 ? "" : "s"}${r.intro ? " · " + r.intro : ""}`, art: { sig: "ref" + (r.id || i) + r.n, draw: (g, w, ht) => { const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#1b1e2a"); bg.addColorStop(1, "#07080d"); g.fillStyle = bg; g.fillRect(0, 0, w, ht); g.strokeStyle = "#f4d494"; g.lineWidth = Math.max(2, w / 46); g.lineCap = "round"; const x0 = w * 0.3, x1 = w * 0.7; for (let k = 0; k < 4; k++) { const y = ht * (0.32 + k * 0.12); g.globalAlpha = k ? 0.55 : 1; g.beginPath(); g.moveTo(x0, y); g.lineTo(k ? x1 - (k % 2) * w * 0.12 : x1, y); g.stroke(); } g.globalAlpha = 1; } }, open: () => { if (PK.reveal) PK.reveal(r.el); else r.el.scrollIntoView({ block: "start" }); } })) } : null;
  }
  addEventListener("pk:refs", () => { clearTimeout(refShelf.t); refShelf.t = setTimeout(() => { try { if (typeof PL !== "undefined" && PL && PL.refresh) PL.refresh(); } catch (_) {} }, 120); });
  function shelves() {
    const s = sides(), open = [...s.act, ...s.watch];
    return [
      open.length ? { id: "open", title: "On the scales", note: "Needing action first", shape: "square", items: open.map((w) => ({ id: w.id, title: w.title, sub: [w.status === "action-needed" ? "needs action" : "watching", w.due ? when(days(w.due)) : null].filter(Boolean).join(" · "), art: { sig: "w" + w.id + w.status + w.due, draw: (g, ww, ht) => watchCard(g, ww, ht, w) }, open: () => { location.href = "chronology/?watch=" + encodeURIComponent(w.id); } })) } : null,
      refShelf(),
      { id: "tools", title: "The forum", shape: "square", items: TOOLS.map(([id, t, sb, k, q, d]) => ({ id, title: t, sub: sb, art: { sig: "o" + id, draw: (g, w, ht) => door(g, w, ht, d) }, open: () => (k ? tab(k, q) : (() => { const el = document.querySelector(q); if (el) (PK.reveal ? PK.reveal(el) : el.scrollIntoView()); })()) })) },
    ];
  }

  /* the old picture (stage.js) lives with the watchlist now */
  const box = PK.h("section.glass.span-12.po-stagebox", { id: "po-stagebox", "aria-label": "The watches at a glance" }, PK.h("h2", null, "The watches at a glance"), PK.h("div.po-stage-frame"));
  const pane = document.getElementById("po-pane-watches"); if (pane) pane.append(box);
  window.POLIS_STAGE_MOUNT = (o) => PK.inset(box.querySelector(".po-stage-frame"), o);

  PL = PK.place({ scene, now, shelves, desk: { title: "The forum's tools", note: "Watches, the county rules, the ballot notebook, the directory and the defensible-space audit" } });
  addEventListener("pk:store", () => PL && PL.refresh());
  window.__polisRoom = { at: (u, v) => (PL && PL.scene ? PL.scene.S.at(u, v) : null), pans: PANS, sides, sel: () => sel };
})();
