/* Prometheus kit (Claude, 2026-11-05): the field, on-device storage and small UI helpers every pillar shares.
   window.PK = { field(opts), store(pillar), $, $$, h, money, num, day, toast, tabs(root), spark(canvas, series, opts), download(name, obj), pickFile(), devicePlace() }
   Nothing here talks to a server. Data stays in this browser (localStorage) until the owner exports it. */
(function () {
  "use strict";
  /* A page-to-page transition the browser skips (a second tap mid-change, a hand-off) rejects its promises; with nobody listening that
     surfaced as a page error on every hand-off (Muse's workflow walk, 12 Dec 2026). They are caught here, on both sides of the change. */
  ["pagereveal", "pageswap"].forEach(function (t) { window.addEventListener(t, function (e) { var v = e.viewTransition; if (!v) return; ["ready", "finished", "updateCallbackDone"].forEach(function (k) { if (v[k] && v[k].catch) v[k].catch(function () {}); }); }); });
  /* Same shell worker as the hub, so a pillar opened on its own is installable.
     Script URL is kit/kit.js; the worker is one directory up. localhost only, plus https. */
  if (window.HubAccess?.role !== "kin" && typeof navigator !== "undefined" && "serviceWorker" in navigator && document.currentScript) {
    var host = location.hostname;
    if (location.protocol === "https:" || host === "localhost" || host === "127.0.0.1") {
      navigator.serviceWorker.register(new URL("../sw.js", document.currentScript.src)).catch(function () {});
    }
  }
  if (typeof document !== "undefined" && document.currentScript && document.currentScript.src && !window.PKAudio) {
    try {
      var aud = document.createElement("script");
      aud.src = new URL("./audio.js", document.currentScript.src).href;
      aud.defer = true;
      document.head.appendChild(aud);
    } catch (_) {}
  }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** h("div.glass", {onclick}, ...children): a tiny element builder. */
  function h(tag, attrs, ...kids) {
    const [name, ...cls] = tag.split(".");
    const e = document.createElement(name || "div");
    if (cls.length) e.className = cls.join(" ");
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "html") e.innerHTML = v;
      else if (k === "text") e.textContent = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  }
  const NF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
  const money = (n, d = 2) => (n == null || isNaN(n) ? "—" : (n < 0 ? "−$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const num = (n, d) => (n == null || isNaN(n) ? "—" : d == null ? NF.format(n) : Number(n).toFixed(d));
  const pad = (n) => String(n).padStart(2, "0");
  const day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  /** A form that cannot be saved says why (Muse's phone walks, 12 Dec 2026: empty or impossible entries were silent, so the button
      read as dead): the field is marked and brought into view, and a toast names what is missing. Returns false for "return need(...)". */
  function need(field, msg) {
    if (field && field.setAttribute) {
      field.setAttribute("aria-invalid", "true");
      try { field.scrollIntoView({ block: "center" }); field.focus({ preventScroll: true }); } catch (_) {}
      const clear = () => field.removeAttribute("aria-invalid"); field.addEventListener("input", clear, { once: true }); field.addEventListener("change", clear, { once: true });
    }
    toast(msg); return false;
  }
  /* A required field the browser refuses (empty, too short, bad date) also says so in words: a phone shows the browser's own bubble
     only briefly or not at all, and Muse's phone walks (12 Dec 2026) read those forms as dead. The first invalid field speaks. */
  let lastInvalid = 0;
  document.addEventListener("invalid", (e) => {
    const f = e.target; if (!f || !f.closest || Date.now() - lastInvalid < 500) return; lastInvalid = Date.now();
    const lab = f.closest("label"), name = (f.getAttribute("aria-label") || (lab && lab.firstChild && lab.firstChild.nodeType === 3 ? lab.firstChild.textContent : "") || f.name || "This field").trim();
    try { f.scrollIntoView({ block: "center" }); } catch (_) {}
    toast(`${name}: ${f.validationMessage || "needs a value"}`);
  }, true);
  function toast(msg, ms = 6000, undo) {
    document.querySelectorAll("body > .toast").forEach((o) => o.remove());   // one at a time: a second used to land on top of the first (fresh-eyes review, 22 Dec 2026)
    const t = h("div.toast", { role: "status" });
    t.append(document.createTextNode(msg));
    if (typeof undo === "function") {
      t.append(h("button", { type: "button", onclick: () => { undo(); t.remove(); } }, "Undo"));
    }
    document.body.append(t);
    setTimeout(() => { if (t.isConnected) t.remove(); }, ms);
  }

  /** Quarantine for corrupted or wrong-typed localStorage payloads. Ordinary keys keep a raw
      copy (never loses user bytes); protected keys (Continuity/vault/secret material, by the same
      token rule as the backup adapters) keep only a hash + byte count + reason, so corrupt vault
      bytes never get a second, less-guarded copy. Dedupe is by hash, so oversized raws dedupe too.
      The quarantine key itself is excluded from generic backup (deck/core/reach.js, kit/bus.js). */
  const PROTECTED_TOKENS = new Set(["titan", "midas", "vault", "decrypted", "plaintext", "passphrase", "continuity", "quarantine"]);
  const keyTokens = (k) => String(k).split(/[._:\-\/]+/).flatMap((seg) =>
    seg.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").split(" ")
  ).map((x) => x.toLowerCase()).filter(Boolean);
  const isProtectedKey = (k) => keyTokens(k).some((t) => PROTECTED_TOKENS.has(t) ||
    /^(titan|midas|vault|decrypted|plaintext|passphrase|continuity)(prev|backup|text|vault|state|key|data)$/.test(t) ||
    /^(prev|backup)(vault|decrypted|plaintext)$/.test(t));
  const rawHash = (raw) => {
    const str = String(raw || ""); let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (ch + (i & 255)), 0x85ebca6b) >>> 0;
    }
    return "fnv2:" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  };
  function quarantine(fullKey, raw, reason) {
    try {
      const qk = "prometheus.health.quarantine";
      const cur = JSON.parse(localStorage.getItem(qk) || "[]");
      const arr = Array.isArray(cur) ? cur : [];
      const hash = rawHash(raw);
      if (!arr.some((x) => x && x.key === fullKey && (x.hash === hash || x.raw === raw))) {
        const entry = { key: fullKey, reason, at: new Date().toISOString(), bytes: String(raw || "").length, hash };
        if (!isProtectedKey(fullKey)) entry.raw = String(raw || "").slice(0, 8192);
        arr.push(entry);
        localStorage.setItem(qk, JSON.stringify(arr.slice(-25)));
      }
    } catch (_) { /* storage full or blocked */ }
  }

  /* Declared store keys per pillar (V4.1 Continuity boundary): dump/load are allowlisted, never
     prefix-wide or property-arbitrary. Continuity's meta dump carries declared metadata only —
     never vault/vaultPrev or unknown keys; its generic import accepts only the same metadata. The app authenticates and commits vault transfers separately.
     Pillars without a declaration keep prefix dump/load, minus protected-token subkeys. */
  const STORE_KEYS = {
    continuity: {
      dump: ["sections", "binderSeedV1", "legacySetup"],
      load: ["sections", "binderSeedV1", "legacySetup"], // authenticated vault replacement belongs to the Continuity app only
    },
  };

  /** Per-pillar storage: lists of records with ids, kept in localStorage, exportable as one JSON file. */
  function store(pillar) {
    const key = (k) => `prometheus.${pillar}.${k}`;
    const read = (k, dflt) => {
      const fk = key(k);
      let raw = null;
      try { raw = localStorage.getItem(fk); } catch (_) { return dflt; }
      if (raw == null) return dflt;
      try { return JSON.parse(raw); } catch (_) { quarantine(fk, raw, "corrupt_json"); return dflt; }
    };
    const readList = (k) => {
      const v = read(k, []);
      if (Array.isArray(v)) return v;
      try { const raw = localStorage.getItem(key(k)); if (raw != null) quarantine(key(k), raw, "expected_array"); } catch (_) {}
      return [];
    };
    const write = (k, v) => { try { localStorage.setItem(key(k), JSON.stringify(v)); try { window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar, k } })); } catch (_) { /* old browser */ } return true; } catch (_) { toast("This browser would not save. Export your data."); return false; } };
    const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return {
      get: read, set: write,
      list: readList,
      add(k, rec) { const l = readList(k); const r = { id: uid(), at: new Date().toISOString(), ...rec }; l.push(r); write(k, l); return r; },
      update(k, id, patch) { const l = readList(k).map((r) => (r && r.id === id ? { ...r, ...patch } : r)); write(k, l); },
      remove(k, id) { write(k, readList(k).filter((r) => r && r.id !== id)); },
      dump() {
        const declared = STORE_KEYS[pillar];
        const out = {};
        if (declared) {
          for (const k of declared.dump) { const v = read(k, undefined); if (v !== undefined) out[k] = v; }
        } else {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith(`prometheus.${pillar}.`)) {
              const sub = k.slice(pillar.length + 12);
              if (!isProtectedKey(sub)) out[sub] = read(sub);
            }
          }
        }
        return { pillar, exported: new Date().toISOString(), data: out };
      },
      load(obj) {
        if (!obj || obj.pillar !== pillar || !obj.data || typeof obj.data !== "object" || Array.isArray(obj.data)) throw new Error("This file is not a " + pillar + " export.");
        const declared = STORE_KEYS[pillar];
        const entries = Object.entries(obj.data);
        /* Validate every key before writing any: an unknown/protected key refuses the whole
           import with nothing written, instead of planting arbitrary keys one by one. */
        for (const [k] of entries) {
          const ok = declared ? declared.load.includes(k)
            : (/^[A-Za-z][A-Za-z0-9_-]*$/.test(k) && !isProtectedKey(k));
          if (!ok) throw new Error("Import refused: unknown key \"" + k + "\" is not a declared " + pillar + " key. Nothing was imported.");
        }
        for (const [k, v] of entries) {
          if (!write(k, v)) throw new Error("Import failed: this browser would not save \"" + k + "\".");
        }
        return entries.length;
      },
    };
  }
  function download(name, obj) {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" })), download: name });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function pickFile(accept = "application/json") {
    return new Promise((res) => { const i = h("input", { type: "file", accept }); i.onchange = () => res(i.files[0] || null); i.click(); });
  }

  /** The place the hub storm sheet saved on this device (prom.deck.profile). Null when none is set, so a pillar does not guess a point. */
  function devicePlace() {
    try {
      const raw = localStorage.getItem("prom.deck.profile");
      if (!raw) return null;
      const o = JSON.parse(raw);
      const place = o && o.data ? o.data.place : null;
      if (!place || place.lat == null || place.lon == null || place.lat === "" || place.lon === "") return null;
      const lat = Number(place.lat), lon = Number(place.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
      return { label: String(place.label || "Home"), lat, lon };
    } catch (_) { return null; }
  }

  /** Tabs: buttons [role=tab][aria-controls] inside root; remembers the last one per page. */
  function tabs(root, onShow) {
    const btns = $$('[role="tab"]', root), id = "prometheus.tab." + location.pathname;
    const show = (b) => {
      btns.forEach((x) => { const on = x === b; x.setAttribute("aria-selected", on); const p = document.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on; });
      try { localStorage.setItem(id, b.id); } catch (_) {}
      onShow && onShow(b.getAttribute("aria-controls"));
    };
    /* A tab a person picks is a step the phone's Back goes back through (Muse's phone walks, 12 Dec 2026: Back left the pillar,
       because each pick replaced the page's place instead of adding one). The first tab shown is the page's own entry. */
    btns.forEach((b) => b.addEventListener("click", () => {
      const was = btns.find((x) => x.getAttribute("aria-selected") === "true"); show(b);
      if (b.id && was !== b) history.pushState({ pkTab: b.id }, "", "#" + b.id);
    }));
    let first = btns[0];
    const hashTab = document.getElementById((location.hash || "").slice(1));
    if (hashTab && btns.includes(hashTab)) first = hashTab;
    else { try { first = document.getElementById(localStorage.getItem(id)) || first; } catch (_) {} }
    if (first) show(first);
    const start = first;
    window.addEventListener("popstate", (e) => {
      const want = e.state && e.state.pkTab ? document.getElementById(e.state.pkTab) : document.getElementById((location.hash || "").slice(1));
      const b = want && btns.includes(want) ? want : (!e.state ? start : null);
      if (b && b.getAttribute("aria-selected") !== "true") show(b);
    });
    return show;
  }

  /** A line chart on a canvas: series = [{x, y}] (x numbers, ascending). Draws a glow line, fill and the last value dot. */
  function spark(cv, series, o = {}) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || 300, hgt = cv.clientHeight || 120;
    cv.width = w * dpr; cv.height = hgt * dpr;
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, hgt);
    const css = getComputedStyle(document.body), acc = (o.color || css.getPropertyValue("--accent")).trim() || "#9fd4e6";
    if (!series.length) { c.fillStyle = "rgba(183,196,214,.5)"; c.font = "14px Outfit, sans-serif"; c.fillText(o.empty || "No points yet", 8, hgt / 2); return; }
    const xs = series.map((p) => p.x), ys = series.map((p) => p.y);
    let y0 = o.min ?? Math.min(...ys), y1 = o.max ?? Math.max(...ys); if (y0 === y1) { y0 -= 1; y1 += 1; }
    const x0 = Math.min(...xs), x1 = Math.max(...xs) === x0 ? x0 + 1 : Math.max(...xs), padY = 10;
    const X = (x) => 6 + ((x - x0) / (x1 - x0)) * (w - 12), Y = (y) => hgt - padY - ((y - y0) / (y1 - y0)) * (hgt - padY * 2);
    if (o.zero != null && o.zero >= y0 && o.zero <= y1) { c.strokeStyle = "rgba(214,226,245,.18)"; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(0, Y(o.zero)); c.lineTo(w, Y(o.zero)); c.stroke(); c.setLineDash([]); }
    const g = c.createLinearGradient(0, 0, 0, hgt); g.addColorStop(0, acc + "55"); g.addColorStop(1, acc + "00");
    c.beginPath(); series.forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))));
    c.lineTo(X(xs[xs.length - 1]), hgt); c.lineTo(X(xs[0]), hgt); c.closePath(); c.fillStyle = g; c.fill();
    c.beginPath(); series.forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))));
    c.strokeStyle = acc; c.lineWidth = 2; c.shadowColor = acc; c.shadowBlur = 10; c.stroke(); c.shadowBlur = 0;
    const L = series[series.length - 1]; c.fillStyle = "#f4f7fb"; c.beginPath(); c.arc(X(L.x), Y(L.y), 3.5, 0, 7); c.fill();
    /* o.marks: x values to flag on the line (Icarus marks the trades where a rule was broken, 2026-12-07) */
    if (Array.isArray(o.marks) && o.marks.length) { const set = new Set(o.marks); c.fillStyle = o.markColor || "#ff6b6b"; c.strokeStyle = "#0b1020"; c.lineWidth = 1.5;
      for (const p of series) if (set.has(p.x)) { c.beginPath(); c.arc(X(p.x), Y(p.y), 4.5, 0, 7); c.fill(); c.stroke(); } }
  }

  /** The field: drifting points in the pillar's accent that gather into its glyph (glyph(n, rand) -> [x,y] in -1..1) and part around the pointer. */
  function field(o = {}) {
    const cv = document.getElementById("field"); if (!cv) return;
    cv.dataset.lit = "1";
    const c = cv.getContext("2d"); let W = 0, H = 0, dpr = 1, raf = 0, t0 = performance.now();
    const N = Math.round((o.count || 900) * (matchMedia("(max-width: 700px)").matches ? 0.55 : 1));
    let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const P = Array.from({ length: N }, () => ({ x: rand(), y: rand(), vx: 0, vy: 0, tx: 0, ty: 0, s: 0.4 + rand() * 1.4, a: 0.25 + rand() * 0.6, g: rand() < (o.share ?? 0.55) }));
    const glyph = o.glyph ? o.glyph(N, rand) : null;
    if (glyph) P.forEach((p, i) => { const g = glyph[i % glyph.length]; p.tx = g[0]; p.ty = g[1]; });
    const ptr = { x: -9, y: -9, on: false };
    const css = getComputedStyle(document.body), acc = css.getPropertyValue("--accent").trim(), acc2 = css.getPropertyValue("--accent-2").trim();
    /* 2026-11-20: physics every frame (the feel is unchanged), drawing at 1x sharpness on every 2nd frame (every 3rd where a draw
       runs long), and no drawing while the page scrolls. It was a full-screen 2x canvas with up to 900 points redrawn 60 times a
       second on 15 pillars, behind everything else the page does. */
    function size() { dpr = 1; W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); }
    const gx = o.at ? o.at[0] : 0.72, gy = o.at ? o.at[1] : 0.32, gs = o.scale || 0.26;
    let fn = 0, fcost = 0, fscroll = -1e9;
    addEventListener("scroll", () => { fscroll = performance.now(); }, { passive: true, capture: true });
    function frame(now) {
      const t = (now - t0) / 1000, quiet = reduced();
      const draw = quiet || (++fn % (fcost > 6 ? 3 : 2) === 0 && performance.now() - fscroll > 140 && performance.now() > (window.__pkBusy || 0)), c0 = performance.now();
      if (draw) c.clearRect(0, 0, W, H);
      const S = Math.min(W, H) * gs, cx = W * (W < 700 ? 0.5 : gx), cy = H * (W < 700 ? 0.22 : gy);
      for (const p of P) {
        let ax = Math.sin(p.y * 6 + t * 0.15) * 0.00004, ay = Math.cos(p.x * 6 + t * 0.12) * 0.00004;
        if (glyph && p.g) { const tx = (cx + p.tx * S) / W, ty = (cy + p.ty * S) / H; ax += (tx - p.x) * 0.0016; ay += (ty - p.y) * 0.0016; }
        if (ptr.on) { const dx = p.x - ptr.x, dy = (p.y - ptr.y) * (H / W), d2 = dx * dx + dy * dy; if (d2 < 0.012) { const f = 0.00045 / (d2 + 0.0008); ax += dx * f; ay += dy * f; } }
        p.vx = (p.vx + ax) * 0.93; p.vy = (p.vy + ay) * 0.93; p.x += p.vx; p.y += p.vy;
        if (!p.g) { if (p.x < -0.02) p.x = 1.02; if (p.x > 1.02) p.x = -0.02; if (p.y < -0.02) p.y = 1.02; if (p.y > 1.02) p.y = -0.02; }
        if (!draw) continue;
        const tw = 0.6 + 0.4 * Math.sin(t * 1.3 + p.s * 9);
        c.globalAlpha = p.a * tw; c.fillStyle = p.g ? acc : (p.s > 1.4 ? acc2 : "#dfe8f5");
        c.fillRect(p.x * W, p.y * H, p.s, p.s);
      }
      c.globalAlpha = 1;
      if (draw && !quiet) { const d = performance.now() - c0; fcost = fcost ? fcost * 0.9 + d * 0.1 : d; }
      if (!quiet) raf = requestAnimationFrame(frame);
    }
    size(); addEventListener("resize", size, { passive: true });
    addEventListener("pointermove", (e) => { ptr.x = e.clientX / W; ptr.y = e.clientY / H; ptr.on = true; }, { passive: true });
    addEventListener("pointerleave", () => (ptr.on = false));
    document.addEventListener("visibilitychange", () => { cancelAnimationFrame(raf); if (!document.hidden && !reduced()) raf = requestAnimationFrame(frame); });
    if (reduced()) { for (let i = 0; i < 400; i++) frame(t0 + i * 16); } else raf = requestAnimationFrame(frame);
  }

  /** Glyph helpers: sample points along polylines/circles (all in -1..1). */
  const G = {
    ring(n, r, cx = 0, cy = 0, a0 = 0, a1 = Math.PI * 2) { return Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * (i / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }); },
    line(n, x0, y0, x1, y1) { return Array.from({ length: n }, (_, i) => { const k = i / Math.max(1, n - 1); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]; }); },
    poly(n, pts) { const segs = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); L += d; }
      const out = []; for (let i = 1; i < pts.length; i++) out.push(...G.line(Math.max(2, Math.round(n * segs[i - 1] / L)), ...pts[i - 1], ...pts[i])); return out; },
  };

  /* Hand-offs between pillars (docs/architecture/RECORDS.md): one pillar opens another ready to act on a record of its own (file a
     receipt, add photos, say which policy covers an item). Nothing is saved until the person saves it there; that pillar then links
     its new record back with PLinks. `back` is where to return afterwards. */
  /* ChatGPT red team r2 (12 Dec 2026): one hand-off at a time. A recent one not yet taken that is going somewhere else is not replaced
     (the second is refused and the caller says so); one older than ten minutes, or going to the same place, may be replaced. */
  function handTo(pillar, command, payload, href) {
    try {
      const raw = sessionStorage.getItem("prometheus.handoff"), cur = raw ? JSON.parse(raw) : null;
      if (cur && (cur.pillar !== pillar || cur.command !== command) && Date.now() - (+cur.at || 0) < 10 * 60 * 1000) { handTo.busy = cur.pillar; return false; }
    } catch (_) { /* an unreadable slot is replaced */ }
    try { sessionStorage.setItem("prometheus.handoff", JSON.stringify(Object.assign({}, payload, { pillar, command, at: Date.now() }))); } catch (_) { handTo.busy = null; return false; }
    handTo.busy = null;
    if (href) location.href = href;
    return true;
  }
  function takeHand(pillar, command) {
    try {
      const raw = sessionStorage.getItem("prometheus.handoff"), hand = raw ? JSON.parse(raw) : null;
      if (!hand || hand.pillar !== pillar || (command && hand.command !== command)) return null;
      sessionStorage.removeItem("prometheus.handoff"); return hand;
    } catch (_) { return null; }
  }

  window.PK = { $, $$, h, money, num, day, toast, need, store, download, pickFile, devicePlace, tabs, spark, field, G, reduced, handTo, takeHand };

  if (new URLSearchParams(location.search).get("embed") === "1") document.documentElement.classList.add("is-embed");
  const embedded = document.documentElement.classList.contains("is-embed");
  const appMain = document.getElementById("app");
  if (!embedded && appMain && !document.querySelector("a.skip")) {
    if (!appMain.hasAttribute("tabindex")) appMain.setAttribute("tabindex", "-1");
    document.body.prepend(h("a.skip", { href: "#app" }, "Skip to this module"));
  }
  const bar = document.querySelector("header.bar");
  const parts = location.pathname.split("/").filter(Boolean);
  const at = parts.indexOf("pillars");
  /* 2026-12-17 (V4.2, return to the same object): opened from a room in the City Atlas, the page offers the way back to that room
     with the same object still chosen (an installed app on a phone has no Back button). The pillars built on 17 Dec name their own
     link; every other pillar gets it here, named after its room. Only the room id and object number are read from the referrer. */
  if (window.HubAccess?.role === "kin") return;
  if (bar && at >= 0 && !embedded) {
    let from = null;
    try { from = document.referrer ? new URL(document.referrer) : null; } catch (_) { from = null; }
    const room = from && from.origin === location.origin && /\/city-atlas\/interiors\/(index\.html)?$/.test(from.pathname) ? new URLSearchParams(from.search).get("room") : null;
    if (room && /^[a-z][a-z0-9-]*$/.test(room)) {
      const add = (title) => {
        if (bar.querySelector('a[href*="city-atlas/interiors/"]')) return;
        bar.insertBefore(h("a.back.pk-room", { href: from.href, title: "Back to the room, the same object chosen" }, title), bar.querySelector("a.back"));
      };
      const named = () => import(new URL("../../city-atlas/interiors/registry.mjs", location.href).href)
        .then((m) => add((m.ROOMS && m.ROOMS[room] && m.ROOMS[room].title) || "The room"), () => add("The room"));
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", named, { once: true }); else setTimeout(named, 0);
    }
  }
  if (bar && at >= 0 && parts[at + 1] && !embedded && !bar.querySelector(".compass")) {
    const here = parts[at + 1];
    const seats = [["kairos", "Kairos"], ["apollo", "Apollo"], ["piano", "Piano"], ["hermes", "Hermes"], ["argus", "Argus"], ["selling", "Marketplace"], ["icarus", "Icarus"], ["garage", "Garage"], ["odyssey", "Odyssey"], ["bastion", "Bastion"], ["records", "Records"], ["athenaeum", "Athenaeum"], ["privacy", "Privacy"], ["hearth", "Hearth"], ["games", "Games"], ["forge", "Forge"], ["foundry", "Foundry"], ["observatory", "Observatory"], ["kin", "Kin"], ["sylade", "Sylade"], ["aether", "Aether"], ["polis", "Polis"], ["mythos", "Mythos"], ["continuity", "Continuity"], ["atlas", "Atlas"], ["aegis", "Aegis"], ["quartermaster", "Quartermaster"]];
    /* The thirteen places (21 Dec 2026) are their own round, by the plain name of what each is for: they were in no list, so both
       neighbours said "Desk". */
    const places = [["calliope", "Reading"], ["orpheus", "Music"], ["dionysia", "Cinema"], ["aesthetica", "Gallery"], ["iris", "Atelier"], ["academia", "Learning"], ["archimedes", "Science"], ["daedalus", "Technology"], ["ambrosia", "Kitchen"], ["demeter", "Garden"], ["artemis", "Animals"], ["chronicle", "Life story"], ["elysium", "Retreat"]];
    const pi = places.findIndex(([id]) => id === here);
    const idx = seats.findIndex(([id]) => id === here);
    const link = (id, name, current) => h("a", Object.assign({ href: id ? "../" + id + "/" : "../../#/" }, current ? { "aria-current": "page" } : {}), name);
    const step = (seat, dir) => {
      const id = seat ? seat[0] : "";
      const name = seat ? seat[1] : "Desk";
      const which = dir < 0 ? "Previous module" : "Next module";
      const keys = dir < 0 ? "[" : "]";
      return h("a.compass-step", {
        href: id ? "../" + id + "/" : "../../#/",
        "aria-label": which + ", " + name,
        title: which + ", " + name + " (" + keys + ")",
        "aria-keyshortcuts": keys
      }, h("span.compass-go", { "aria-hidden": "true" }, dir < 0 ? "‹" : "›"), h("span.compass-name", null, name));
    };
    const prev = pi >= 0 ? places[(pi + places.length - 1) % places.length] : idx > 0 ? seats[idx - 1] : null;
    const next = pi >= 0 ? places[(pi + 1) % places.length] : idx >= 0 && idx < seats.length - 1 ? seats[idx + 1] : null;
    const track = h("div.compass-track", null,
      link("", "Desk", false),
      ...seats.map(([id, name]) => link(id, name, id === here)));
    const nav = h("nav.compass", { "aria-label": "Modules" }, step(prev, -1), track, step(next, 1));
    const spacer = bar.querySelector(".spacer");
    if (spacer) spacer.replaceWith(nav);
    else bar.append(nav);
    const cur = track.querySelector('[aria-current="page"]');
    if (cur) {
      const edges = () => {
        const box = track.getBoundingClientRect();
        let left = 0, right = 0;
        track.querySelectorAll("a").forEach((a) => {
          const r = a.getBoundingClientRect();
          if (r.left < box.left - 1 && r.right > box.left + 1) left = Math.ceil(r.right - box.left);
          if (r.right > box.right + 1 && r.left < box.right - 1) right = Math.ceil(box.right - r.left);
        });
        if (left < 8) left = 0;
        if (right < 8) right = 0;
        const mask = !left && !right ? ""
          : `linear-gradient(to right, transparent ${left}px, #000 ${left}px, #000 calc(100% - ${right}px), transparent calc(100% - ${right}px))`;
        track.style.webkitMaskImage = mask;
        track.style.maskImage = mask;
      };
      const place = () => {
        const left = cur.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
        const max = Math.max(0, track.scrollWidth - track.clientWidth);
        track.scrollLeft = Math.max(0, Math.min(max, left - (track.clientWidth - cur.offsetWidth) / 2));
        edges();
      };
      track.addEventListener("scroll", edges, { passive: true });
      place();
      requestAnimationFrame(() => requestAnimationFrame(place));
      addEventListener("resize", place, { passive: true });
    }
    const go = (dir) => {
      const seat = dir < 0 ? prev : next;
      location.href = seat ? "../" + seat[0] + "/" : "../../#/";
    };
    document.addEventListener("keydown", (e) => {
      if (e.defaultPrevented || document.querySelector("dialog[open]")) return;
      const typing = e.target && e.target.closest && e.target.closest("input, textarea, select, [contenteditable='true']");
      if (typing) return;
      const chord = e.metaKey || e.ctrlKey || e.shiftKey;
      const prevKey = e.key === "[" || (e.altKey && !chord && e.key === "ArrowLeft");
      const nextKey = e.key === "]" || (e.altKey && !chord && e.key === "ArrowRight");
      if ((e.key === "[" || e.key === "]") && (e.altKey || chord)) return;
      if (!prevKey && !nextKey) return;
      e.preventDefault();
      go(prevKey ? -1 : 1);
    });
  }
})();

/* ================================================================== pillar shell v2 (2026-11-12) ==================================================================
   The default look of every pillar, upgraded in one place (owner: "level up the default pillar look ... I opened the piano one its
   junk"). Nothing in a pillar's own code changes: this reads the page it finds and dresses it.
   - a crest: the pillar's own cell from the hub's core, beside its name
   - sections: a page that is one long stack of panels becomes tabs made from the panels' own titles (three or more panels)
   - one tab rail for every pillar, with a light that slides to the chosen tab; the incoming section turns in from its side
   - a dock like the hub's: previous pillar, back to the core, next pillar
   - a ripple under the finger on anything pressable */
(function () {
  if (document.documentElement.classList.contains("is-embed")) return;
  var body = document.body, pillar = body && body.dataset.pillar, shell = document.querySelector(".shell"), main = document.getElementById("app");
  if (!pillar || !shell || !main) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ICON = { chronicle: "M3 21 17 7M6 18C2 9 13 1 22 2c0 3-1 7-3 9l-5 1 2 1q-3 5-10 5ZM12 21h10", artemis: "M12 11C9 11 2 18 6 21c2 1 4-1 6-1s4 2 6 1c4-3-3-10-6-10ZM2 10a1.5 2.5 0 1 1 3 0 1.5 2.5 0 1 1-3 0Zm5-5a1.5 2.5 0 1 1 3 0 1.5 2.5 0 1 1-3 0Zm7 0a1.5 2.5 0 1 1 3 0 1.5 2.5 0 1 1-3 0Zm5 5a1.5 2.5 0 1 1 3 0 1.5 2.5 0 1 1-3 0Z", demeter: "M4 21Q17 21 20 3 1 4 5 19M3 22 15 9m-6 6v-5m2 3h4", ambrosia: "M2 11h20q0 8-10 9-10-1-10-9ZM8 22h8M7 8q-3-2 0-5m5 5q-3-3 0-6m5 6q-3-2 0-5", daedalus: "M10 2h4l1 4 4-1 2 3-3 4 3 4-2 3-4-1-1 4h-4l-1-4-4 1-2-3 3-4-3-4 2-3 4 1Zm6 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z", aesthetica: "M12 2 22 9l-10 13L2 9ZM2 9h20M12 2 8 9l4 13 4-13-4-7Z", orpheus: "M8 17V6l12-3v11M8 10l12-3M8 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0Zm12-3a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0Z", dionysia: "M3 4h18v16H3ZM3 8h18M3 16h18M8 4v4m8-4v4M8 16v4m8-4v4M11 10l3 2-3 2Z", elysium: "M12 17C6 13 10 5 12 3c2 2 6 10 0 14ZM10 17C5 17 2 13 2 8q4 0 6 3m6 6c5 0 8-4 8-9q-4 0-6 3M5 20h14", archimedes: "M6 18a9 9 0 1 1 12 0M12 3v4M9 5h6M3 22l9-15 9 15M6 18q6 3 12 0", academia: "M1 9 12 3l11 6-11 6ZM5 12v5q7 6 14 0v-5m3-2v8", iris: "M12 2C5 2 2 8 2 12c0 8 9 12 12 8s-5-6 4-6c7 0 4-12-6-12ZM7 10v1m4-5v1m5 0v1M7 15v1", calliope: "M6 2h14v19H6a2 2 0 0 1 0-4h14M4 19V4a2 2 0 0 1 2-2m5 0v10l3-2 3 2V2", kairos: "M7 3.5h10M7 20.5h10M8 3.5c0 4 4 5.5 4 8.5s-4 4.5-4 8.5M16 3.5c0 4-4 5.5-4 8.5s4 4.5 4 8.5", apollo: "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4",
    piano: "M4 5h16v14H4zM8 5v8M12 5v8M16 5v8M8 13v6M12 13v6M16 13v6", hermes: "M4 6h16v12H4zM4 7l8 6l8-6", argus: "M2.5 12s3.5-6.5 9.5-6.5s9.5 6.5 9.5 6.5s-3.5 6.5-9.5 6.5S2.5 12 2.5 12M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6",
    money: "M4 17a8 8 0 0 1 16 0M12 17V9M12 9l-3 3M12 9l3 3M4 20h16", selling: "M4 4h7l9 9-7 7-9-9zM8 8h.01", icarus: "M3 17c5 0 9-2 12-6c2-2.7 4-4 6-4c-1 5-4 9-9 10.5c-3 1-6 .7-9-.5M9 14.5c2-.5 4-2 5.5-4",
    garage: "M5 16l1.5-5a2 2 0 0 1 2-1.5h7a2 2 0 0 1 2 1.5L19 16M4 16h16v3H4zM7 19v1.5M17 19v1.5M7.5 13.5h.01M16.5 13.5h.01", odyssey: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M15.5 8.5l-2 5l-5 2l2-5z",
    bastion: "M12 3l7 3v5.5c0 4.5-3 8-7 9.5c-4-1.500-7-5-7-9.500V6z", athenaeum: "M4 20h16M5 8h14L12 4zM7 8v9M12 8v9M17 8v9M5 17h14", privacy: "M6.5 11h11v9h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2", hearth: "M4 11l8-6.5l8 6.5M6 9.5V20h12V9.5M10 20v-5h4v5", sylade: "M9 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 0 0 0-9M15 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 0 0 0-9", forge: "M12 3c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-1.6.8-2.4 1.6-3.2c.4 1.6 1.2 2 1.6 2c0-2.4-.8-4 .8-6.800M5 20h14M8 20l1-3h6l1 3", foundry: "M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1", observatory: "M4 16l9-9l3 3l-9 9zM13 7l2.5-2.5l3 3L16 10M6 19l-2 2.5M9 21l1-3M15 4.5a5 5 0 0 1 4.5 4.5", kin: "M8.5 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6M3 19.5c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5M16.5 10a2.5 2.5 0 1 0 0-5M17 14c2.5.3 4 2.4 4 5", games: "M6 9h12a3 3 0 0 1 3 3v2a3 3 0 0 1-5 2.2L14.5 15h-5L8 16.2A3 3 0 0 1 3 14v-2a3 3 0 0 1 3-3M8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01", records: "M7 3.5h7l4 4V20.5H7zM14 3.5v4h4", aether: "M3 16c3-6 5-10 9-6s6 0 9-6M3 20c4-4 6-6 10-3s5 1 8-3", polis: "M3 20h18M4 10h16M6 10v10M10 10v10M14 10v10M18 10v10M12 3l9 7H3z", mythos: "M20 4a6 6 0 0 0-8.5 0L5 10.5V19h8.5L20 12.5A6 6 0 0 0 20 4M16 8L2 22M17.5 15H9", continuity: "M4 5h16v14H4zM8 19v1.5M16 19v1.5M12 12a3 3 0 1 0 0 .01M12 9v1M12 14v1M9 12h1M14 12h1", atlas: "M12 3.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13M5.5 10h13M12 3.5c2 2 2.8 4.3 2.8 6.5S14 14.5 12 16.5M12 3.5c-2 2-2.8 4.3-2.8 6.5s.8 4.5 2.8 6.5M6 20.5h12M12 16.5v4", aegis: "M12 3l7 3v5.5c0 4.5-3 8-7 9.5c-4-1.5-7-5-7-9.5V6zM12 8v8M8.5 11.5h7", sylade: "M12 3.5l2.6 5.6l6 .7l-4.5 4.1l1.2 6l-5.3-3l-5.3 3l1.2-6L3.4 9.8l6-.7z", hearth: "M4 8h13a3 3 0 0 0 3-2H4zM7 8c0 3 1 4 3 5v3M15 8c0 3-1 4-3 5M7 19h10M8.5 16h7v3h-7z", games: "M6 9h12a3 3 0 0 1 3 3v2a3 3 0 0 1-5 2.2L14.5 15h-5L8 16.2A3 3 0 0 1 3 14v-2a3 3 0 0 1 3-3M8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01", forge: "M12 3c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-1.6.8-2.4 1.6-3.2c.4 1.6 1.2 2 1.6 2c0-2.4-.8-4 .8-6.8M5 20h14M8 20l1-3h6l1 3", foundry: "M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3", observatory: "M4 16l9-9l3 3l-9 9zM13 7l2.5-2.5l3 3L16 10M6 19l-2 2.5M9 21l1-3", kin: "M8.5 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6M3 19.5c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5M16.5 10a2.5 2.5 0 1 0 0-5M17 14c2.5.3 4 2.4 4 5", quartermaster: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8M8 6l8 4" };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  body.classList.add("pk-v2");

  /* the crest */
  var hero = shell.querySelector(".hero");
  if (hero && !hero.querySelector(".pk-crest")) {
    var crest = el("span", "pk-crest"); crest.setAttribute("aria-hidden", "true");
    crest.innerHTML = '<b class="pk-glow"></b><b class="pk-ring"></b><i><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="' + (ICON[pillar] || "M12 5v14M5 12h14") + '"/></svg></i>';
    hero.classList.add("pk-hero"); hero.prepend(crest);
    var lede = hero.querySelector(".lede");
    if (lede && lede.textContent.length > 110) { var more = el("button", "pk-more", "More"); more.type = "button"; more.setAttribute("aria-expanded", "false");
      more.addEventListener("click", function () { var open = lede.classList.toggle("open"); more.textContent = open ? "Less" : "More"; more.setAttribute("aria-expanded", String(open)); }); lede.after(more); }
  }

  /* the dock: previous pillar, the core, next pillar, plus command launcher */
  var compass = document.querySelector("nav.compass"), steps = compass ? compass.querySelectorAll("a.compass-step") : [];
  var dock = el("nav", "pk-dock"); dock.setAttribute("aria-label", "Pillars");
  var core = el("a", "pk-core"); core.href = "../../"; core.setAttribute("aria-label", "Back to the core"); core.appendChild(el("b", "pk-ring")); core.appendChild(el("span", null, "Core"));
  if (steps[0]) dock.appendChild(steps[0]); else dock.appendChild(el("span", "pk-gap"));
  dock.appendChild(core); if (steps[1]) dock.appendChild(steps[1]); else dock.appendChild(el("span", "pk-gap"));
  var cmdBtn = el("button", "pk-cmd-btn"); cmdBtn.type = "button"; cmdBtn.setAttribute("aria-label", "Open pillar command palette, \u2318K"); cmdBtn.title = "Command Palette (Ctrl+K)";
  cmdBtn.innerHTML = "<span>&#8984;K</span>";
  dock.appendChild(cmdBtn);
  if (window.HubAccess?.role !== "kin") body.appendChild(dock);

  /* the light that slides under the chosen tab */
  function ink(tabs) { if (!tabs) return; if (tabs.__pkInk) return; tabs.__pkInk = requestAnimationFrame(function () { tabs.__pkInk = 0; inkNow(tabs); }); }   // measured in the frame, not forced mid-script (2026-11-20)
  function inkNow(tabs) {
    if (!tabs) return; var on = tabs.querySelector('.tab[aria-selected="true"]'), mark = tabs.querySelector(".pk-ink");
    if (!mark) { mark = el("span", "pk-ink"); mark.setAttribute("aria-hidden", "true"); tabs.appendChild(mark); }
    if (!on) { mark.style.opacity = "0"; return; }
    mark.style.opacity = "1"; mark.style.width = on.offsetWidth + "px"; mark.style.transform = "translateX(" + on.offsetLeft + "px)";
    var left = on.offsetLeft - 16, right = on.offsetLeft + on.offsetWidth + 16 - tabs.clientWidth; if (tabs.scrollLeft > left) tabs.scrollLeft = Math.max(0, left); else if (tabs.scrollLeft < right) tabs.scrollLeft = right;
    cue(tabs);
  }
  /* A strip wider than the phone fades at the edge that has more tabs past it, so it reads as one that scrolls (Muse's phone
     walks, 12 Dec 2026: Forge, Hermes, Kairos, Piano and Quartermaster hid their later tabs off the right edge with no hint). */
  function cue(tb) {
    if (!tb.__pkCue) { tb.__pkCue = 1; tb.addEventListener("scroll", function () { cueNow(tb); }, { passive: true }); }
    cueNow(tb);
  }
  function cueNow(tb) {
    var spare = tb.scrollWidth - tb.clientWidth, l = spare > 2 && tb.scrollLeft > 2, r = spare > 2 && tb.scrollLeft < spare - 2;
    if (tb.classList.contains("pk-more-l") !== l) tb.classList.toggle("pk-more-l", l);
    if (tb.classList.contains("pk-more-r") !== r) tb.classList.toggle("pk-more-r", r);
  }
  /* 2026-11-20: the turn runs on the Web Animations API (restarting a CSS animation needed a forced reflow of the whole page),
     and the page is marked busy for its length so the stage and the field give the frames to it (window.__pkBusy). */
  function turnIn(panel, dir) {
    if (!panel || still) return; var d = dir < 0 ? -1 : 1; window.__pkBusy = performance.now() + 520;
    if (panel.__pkTurn) panel.__pkTurn.cancel();
    if (!panel.animate) { panel.classList.remove("pk-in"); void panel.offsetWidth; panel.classList.add("pk-in"); return; }
    panel.style.transformOrigin = "50% 20%";
    panel.__pkTurn = panel.animate([{ opacity: 0, transform: "perspective(900px) rotateY(" + (d * 14) + "deg) translateX(" + (d * 40) + "px) scale(.96)" }, { opacity: 1, transform: "none" }],
      { duration: 500, easing: "cubic-bezier(.2, .8, .2, 1)" });
  }

  /* Panels that were hidden measure their charts on "resize". It is sent once, in the frame after the switch, not mid-script. */
  var nudging = 0;
  function nudge() { if (nudging) return; nudging = requestAnimationFrame(function () { nudging = 0; window.dispatchEvent(new Event("resize")); }); }

  /* sections for a page that is one long stack */
  var key = "prometheus.section." + location.pathname, made = null, active = 0, lastIdx = {};
  try { active = parseInt(sessionStorage.getItem(key) || "0", 10) || 0; } catch (e) { active = 0; }
  function label(h2) { var t = (h2.textContent || "").split(/ — | – | - |: |\. /)[0].replace(/^(The|Your|A|An) /i, "").trim(); t = t.charAt(0).toUpperCase() + t.slice(1); return t.length > 22 ? t.slice(0, 21).trim() + "…" : t; }
  /* A section picked by hand drops the room's arrival hash from the address (2026-12-17, the task-level probe: in 13 pillars a reload
     went back to the room's section instead of the one picked, because the arrival hash won over the remembered section). Back
     still returns to the arrival entry, which keeps its hash. */
  function handUrl() {
    var av = arrivalIds && arrivalIds[body.dataset.pillar], k = location.hash.slice(1);
    return av && k && av.indexOf(k) >= 0 ? location.pathname + location.search : undefined;
  }
  function sections() {
    if (main.querySelector(":scope > .tabs:not(.pk-tabs)")) return;                 // the pillar has its own tabs
    var grid = main.querySelector(":scope > section.grid"), panels = grid ? Array.prototype.filter.call(grid.children, function (c) { return c.classList.contains("glass") && c.querySelector(":scope > h2"); }) : [];
    var old = main.querySelector(":scope > .pk-tabs");
    if (panels.length < 3) { if (old) old.remove(); made = null; return; }
    var names = panels.map(function (p) { return label(p.querySelector(":scope > h2")); }), sig = names.join("|");
    if (!old || old.dataset.sig !== sig) {
      if (old) old.remove(); old = el("div", "tabs pk-tabs"); old.dataset.sig = sig;
      var list = el("div", "pk-tablist"); list.setAttribute("role", "tablist"); list.dataset.sig = sig;
      names.forEach(function (n, i) { var b = el("button", "tab", n); b.type = "button"; b.setAttribute("role", "tab"); b.id = "pk-tab-" + i; b.addEventListener("click", function () { var was = active; show(i, true); if (was !== i) { try { history.pushState({ pkSec: i }, "", handUrl()); } catch (e) { /* fine */ } } }); list.appendChild(b); });
      /* The WAI-ARIA tabs pattern (2026-11-20, Gemini trial 4 #14): arrow keys, Home and End move between tabs; only the open tab
         is in the Tab order; each tab names its panel and each panel its tab. */
      list.addEventListener("keydown", function (e) {
        var n = names.length, at = active, to = e.key === "ArrowRight" ? (at + 1) % n : e.key === "ArrowLeft" ? (at - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
        if (to < 0) return; e.preventDefault(); show(to, true); var t = list.querySelectorAll(".tab")[to]; if (t) t.focus();
      });
      old.appendChild(list);
      main.insertBefore(old, grid);
    }
    var tabEls = old.querySelectorAll(".tab"), setA = function (e, k, v) { if (e.getAttribute(k) !== v) e.setAttribute(k, v); };
    panels.forEach(function (p, i) { if (!p.id) p.id = "pk-panel-" + i; setA(p, "role", "tabpanel"); if (tabEls[i]) { setA(p, "aria-labelledby", tabEls[i].id); setA(tabEls[i], "aria-controls", p.id); } });
    made = { grid: grid, panels: panels, tabs: old }; grid.classList.add("pk-sections"); var asked = wanted(); show(asked >= 0 ? asked : Math.min(active, panels.length - 1), false);
  }
  /* What a link asked for stays asked for while the page is still settling: a record or a form opened before the sections exist, or
     pushed down by a painting and its shelves arriving above it, is shown again when they do, until a finger or a key takes over
     (22 Dec 2026: Records opened from Hearth with its filled-in form in a section that wasn't showing). */
  var want = null;
  function holder(node) { if (!made) return -1; var top = node; while (top && top.parentElement !== made.grid) top = top.parentElement; var k = -1, c = top; while (c && k < 0) { k = made.panels.indexOf(c); c = c.previousElementSibling; } return k; }
  function wanted() { if (!want || performance.now() - want.t > 4000) return -1; if (!want.n.isConnected && want.again) want.n = document.querySelector(want.again) || want.n; return want.n.isConnected ? holder(want.n) : -1; }
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (t) { window.addEventListener(t, function () { want = null; }, { passive: true, capture: true }); });
  function keepInView() { var w = want; [500, 1100, 2000, 3200].forEach(function (ms) { setTimeout(function () { if (!w || want !== w) return; if (!w.n.isConnected && w.again) w.n = document.querySelector(w.again) || w.n; var k = holder(w.n); if (k >= 0 && k !== active) show(k, false); var r = w.n.getBoundingClientRect(); if (r.height && (r.bottom < 60 || r.top > innerHeight - 60)) try { w.n.scrollIntoView({ block: r.height > innerHeight * .45 ? "start" : "center" }); } catch (e) { /* an old browser */ } }, ms); }); }
  /* Open the tab that holds a node (the record a link or a deadline points at), bring it into view and mark it for a moment
     (Claude, 10 Dec 2026; docs/architecture/RECORDS.md: a reference opens the record itself, not just its pillar). */
  if (window.PK) window.PK.reveal = function (node) {
    if (!node) return false;
    var esc = function (v) { return window.CSS && CSS.escape ? CSS.escape(v) : String(v).replace(/["\\]/g, "\\$&"); };
    var again = node.id ? "#" + esc(node.id) : node.dataset && node.dataset.rec ? '[data-rec="' + esc(node.dataset.rec) + '"]' : null;
    for (var a = node; a && a !== document.body; a = a.parentElement) {          // a pillar's own tabs (PK.tabs): open the hidden panel's tab
      if (a.hidden && a.id) { var t = document.querySelector('[role="tab"][aria-controls="' + a.id + '"]'); if (t) t.click(); }
      if (a.tagName === "DETAILS" && !a.open) a.open = true;                   // and any closed <details> around it (ChatGPT red team r2)
    }
    if (!node.isConnected && again) node = document.querySelector(again) || node;   // opening a tab can repaint it and replace the node
    want = { n: node, again: again, t: performance.now() }; keepInView();
    var k = holder(node); if (k >= 0 && k !== active) show(k, false);
    /* a form or panel taller than half the screen lands with its title at the top, under the bars, not cut in half (22 Dec 2026: Records'
       gold button put the form's first field under the tab bar); a row lands in the middle */
    var tall = function (n) { var r = n.getBoundingClientRect(); return r.height > innerHeight * 0.45; };
    try { node.scrollIntoView({ block: tall(node) ? "start" : "center" }); } catch (e) { node.scrollIntoView(); }      // a jump: a smooth scroll is cancelled by the tab that just opened
    node.classList.add("pk-hit");
    // A pillar may repaint just after (a tab switch, a store event) and rebuild the row: until the person does something, each change
    // to the page puts the mark, and the view, back on the record. A mutation observer runs right after the repaint; a timer can be
    // starved while a pillar's stage renders on load (Hearth, 10 Dec 2026). The mark stays until the first touch, scroll or key (at
    // most 8 s): a fixed 2.6 s could pass on a slow phone before the page was even usable (and failed WORKFLOW-B on a slow runner).
    var seen = node, done = false, acts = ["pointerdown", "keydown", "wheel", "touchstart"];
    var mo = new MutationObserver(function () {
      if (done) return;
      var n = (!node.isConnected && again) ? document.querySelector(again) : node;
      if (!node.isConnected && n) node = n;
      if (n && !n.classList.contains("pk-hit")) n.classList.add("pk-hit");
      if (n && n !== seen) { seen = n; try { n.scrollIntoView({ block: tall(n) ? "start" : "center" }); } catch (e) { /* fine */ } }
    });
    var end = function () {
      if (done) return; done = true; mo.disconnect(); acts.forEach(function (t) { window.removeEventListener(t, end, true); });
      var n = node.isConnected ? node : again ? document.querySelector(again) : null; if (n) n.classList.remove("pk-hit");
    };
    mo.observe(document.body, { childList: true, subtree: true });
    acts.forEach(function (t) { window.addEventListener(t, end, { capture: true, passive: true }); });
    setTimeout(end, 8000);
    return true;
  };
  function show(i, byHand) {
    if (!made) return; var prev = active; active = i; try { sessionStorage.setItem(key, String(i)); } catch (e) { /* fine */ }
    var owner = null; Array.prototype.forEach.call(made.grid.children, function (c) { var k = made.panels.indexOf(c); if (k >= 0) owner = k; c.classList.toggle("pk-off", owner !== i); });   // loose blocks follow the panel above them
    Array.prototype.forEach.call(made.tabs.querySelectorAll(".tab"), function (b, k) { var v = String(k === i); if (b.getAttribute("aria-selected") !== v) b.setAttribute("aria-selected", v); var ti = k === i ? 0 : -1; if (b.tabIndex !== ti) b.tabIndex = ti; });   // write only on change: an equal write is still a mutation, and the observer below re-syncs on every mutation (it looped every frame until 2026-11-20)
    ink(made.tabs);
    if (byHand) { made.grid.classList.add("pk-picked"); turnIn(made.panels[i], i - prev); var top = made.tabs.getBoundingClientRect().top; if (top < 40) window.scrollTo({ top: window.scrollY + top - 70, behavior: still ? "auto" : "smooth" }); nudge(); }
  }

  /* Back and Forward step through the sections a person opened (Muse, 12 Dec 2026); the section open at load is the page's own entry */
  // Only explicit room destinations can open an automatically generated panel.
  // No clicks, record identifiers, form submissions, or extra history entries.
  var arrivalIds = {
    kin: ["ln-tree","ln-stories","ln-sources","kin-household"],
    observatory: ["o-chart", "o-subjects", "o-filter"], records: ["r-form"],
    privacy: ["v-acct-form"], aegis: ["g-pol", "g-war"], garage: ["g-log"],
    bastion: ["b-scen"], selling: ["s-form"], games: ["g-re-form"],
    piano: ["p-log"], foundry: ["y-form"], forge: ["f-form"], atlas: ["a-date"],
    odyssey: ["o-atlas", "o-form"]
  };
  var requested = location.hash.slice(1);
  var available = arrivalIds[body.dataset.pillar];
  var arrival = Array.isArray(available) && available.indexOf(requested) >= 0 ? requested : null;
  function selectArrival() {
    if (!arrival || !made) return;
    var target = document.getElementById(arrival);
    if (!target || !made.grid.contains(target)) return;
    var top = target;
    while (top.parentElement && top.parentElement !== made.grid) top = top.parentElement;
    var idx = -1;
    while (top && idx < 0) { idx = made.panels.indexOf(top); top = top.previousElementSibling; }
    if (idx < 0) return;
    arrival = null;
    startSec = idx;
    show(idx, false);
    requestAnimationFrame(function () {
      if (target.isConnected && active === idx) target.scrollIntoView({ block: "center" });
    });
  }
  var startSec = active;
  window.addEventListener("popstate", function (e) {
    if (!made) return;
    var i = e.state && typeof e.state.pkSec === "number" ? e.state.pkSec : (!e.state ? Math.min(startSec, made.panels.length - 1) : -1);
    if (i >= 0 && i < made.panels.length && i !== active) show(i, false);
  });
  function syncCockpitButtons() {
    var on = body.classList.contains("pk-all-open");
    var btns = document.querySelectorAll(".pk-cockpit-btn");
    for (var i = 0; i < btns.length; i++) {
      var p = String(on), t = on ? "All Panels: ON" : "All Panels";
      if (btns[i].getAttribute("aria-pressed") !== p) btns[i].setAttribute("aria-pressed", p);
      if (btns[i].textContent !== t) btns[i].textContent = t;   // same reason as show(): no write, no mutation, no loop
    }
  }
  /* The cockpit control is not a tab. A role=tablist that contains it fails aria-required-children. */
  function separateTablist(tb) {
    if (!tb || tb.getAttribute("role") !== "tablist") return tb.querySelector(":scope > .pk-tablist") || tb;
    var list = el("div", "pk-tablist");
    list.setAttribute("role", "tablist");
    while (tb.firstChild) list.appendChild(tb.firstChild);
    tb.removeAttribute("role");
    tb.insertBefore(list, tb.firstChild);
    return list;
  }
  function ensureCockpitBtn(tb) {
    if (!tb) return;
    var list = separateTablist(tb);
    if (list.querySelectorAll('.tab, [role="tab"]').length < 2) return;
    var btn = tb.querySelector(".pk-cockpit-btn");
    if (!btn) {
      btn = el("button", "pk-cockpit-btn");
      btn.type = "button";
      if (!document.getElementById("pk-cockpit-btn")) btn.id = "pk-cockpit-btn";
      btn.title = "Toggle simultaneous multi-panel cockpit view";
      btn.addEventListener("click", function () {
        body.classList.toggle("pk-all-open");
        syncCockpitButtons();
        window.dispatchEvent(new Event("resize"));
      });
    }
    if (btn.parentNode !== tb) tb.appendChild(btn);
    syncCockpitButtons();
  }

  var queued = false;
  function sync() {
    queued = false;
    sections();
    selectArrival();
    Array.prototype.forEach.call(main.querySelectorAll(".tabs"), function (tb) {
      ensureCockpitBtn(tb);
      ink(tb);
    });
  }
  function later() { if (!queued) { queued = true; requestAnimationFrame(sync); } }
  new MutationObserver(function (list) {
    for (var k = 0; k < list.length; k++) { var m = list[k];
      if (m.type === "attributes" && m.target.classList && m.target.classList.contains("tab") && m.target.getAttribute("aria-selected") === "true" && !m.target.closest(".pk-tabs")) {   // a pillar's own tab changed
        var tabs = m.target.closest(".tabs"), all = tabs ? Array.prototype.slice.call(tabs.querySelectorAll(".tab")) : [], idx = all.indexOf(m.target), id = tabs ? tabs.id || "t" : "t";
        turnIn(document.getElementById(m.target.getAttribute("aria-controls")), idx - (lastIdx[id] || 0)); lastIdx[id] = idx; }
    }
    later();
  }).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
  window.addEventListener("resize", later); window.addEventListener("load", later); if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  sync();

  /* a ripple under the finger */
  if (!still) document.addEventListener("pointerdown", function (e) {
    var t = e.target.closest && e.target.closest(".btn, .tab, .chip, .chord, .compass-step, .pk-core, .pk-cmd-btn"); if (!t) return;
    var r = t.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2, s = el("span", "pk-ripple"); s.style.width = s.style.height = d + "px"; s.style.left = e.clientX - r.left - d / 2 + "px"; s.style.top = e.clientY - r.top - d / 2 + "px";
    t.appendChild(s); setTimeout(function () { s.remove(); }, 620);
  }, { passive: true });

  /* Auto-ignite unlit #field canvases across all 25 pillars with reactive themed presets */
  function igniteAutoField() {
    var cv = document.getElementById("field");
    if (!cv || cv.dataset.lit) return;
    cv.dataset.lit = "auto";
    var ctx = cv.getContext("2d");
    if (!ctx) return;
    var slug = (body.dataset.pillar || "").toLowerCase();
    var mode = ({
      apollo: "orbital", kairos: "orbital", odyssey: "orbital", observatory: "orbital",
      piano: "waves", aether: "waves", sylade: "waves",
      garage: "compass", records: "compass", kin: "compass", polis: "compass",
      bastion: "lattice", privacy: "lattice", argus: "lattice", continuity: "lattice", foundry: "lattice", aegis: "lattice", atlas: "orbital",
      forge: "sparks", hearth: "sparks", money: "sparks", selling: "sparks", games: "sparks", icarus: "sparks"
    })[slug] || "constellation";

    var cs = getComputedStyle(body);
    var c1 = cs.getPropertyValue("--accent").trim() || "#ff9d5c";
    var c2 = cs.getPropertyValue("--accent-2").trim() || "#4de8ff";
    var W = 0, H = 0, dpr = 1, raf = 0, ptr = { x: 0.5, y: 0.4, tx: 0.5, ty: 0.4 };
    var nodes = [];
    for (var i = 0; i < 44; i++) {
      nodes.push({
        x: (i * 0.6180339887) % 1,
        y: ((i * 0.381966 + 0.17) * 1.37) % 1,
        vx: (Math.sin(i * 2.1) * 0.00018),
        vy: (Math.cos(i * 1.7) * 0.00018),
        r: 1.1 + (i % 4) * 0.65,
        p: i * 0.43
      });
    }

    /* 2026-11-20: the ambient field is a soft backdrop, so it draws at 1x sharpness and 30 frames a second (drift is time-based,
       same speed), skips frames while the page scrolls, and steps down to 20 fps on a device where a frame runs long. It was
       a full-screen 2x canvas repainted every frame on every pillar, competing with the stage and the scroll. */
    var lastT = 0, fieldCost = 0, fieldN = 0, fieldScroll = -1e9;
    window.addEventListener("scroll", function () { fieldScroll = performance.now(); }, { passive: true, capture: true });
    function resize() {
      dpr = 1;
      W = Math.max(1, window.innerWidth);
      H = Math.max(1, window.innerHeight);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }

    function paint(ts) {
      raf = 0;
      if (!still && ts) {
        var skip = (fieldCost > 6 ? 3 : 2), now = performance.now();
        if (++fieldN % skip || now - fieldScroll < 140 || now < (window.__pkBusy || 0)) { if (!document.hidden) raf = requestAnimationFrame(paint); return; }
      }
      var c0 = performance.now(), step = lastT && ts ? Math.min(4, (ts - lastT) / 16.67) : 1; lastT = ts || 0;
      var t = (ts || 0) * 0.001;
      ptr.x += (ptr.tx - ptr.x) * 0.06;
      ptr.y += (ptr.ty - ptr.y) * 0.06;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      var cx = W * (0.5 + (ptr.x - 0.5) * 0.08), cy = H * (0.34 + (ptr.y - 0.5) * 0.06);
      var rad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.62);
      rad.addColorStop(0, c1 + "1a");
      rad.addColorStop(0.45, c2 + "0d");
      rad.addColorStop(1, "transparent");
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, W, H);

      if (mode === "orbital" || mode === "compass") {
        ctx.save();
        ctx.strokeStyle = c1;
        ctx.globalAlpha = 0.09;
        ctx.lineWidth = 1;
        for (var rIdx = 1; rIdx <= 3; rIdx++) {
          ctx.beginPath();
          ctx.arc(cx, cy, Math.min(W, H) * (0.14 * rIdx), 0, Math.PI * 2);
          ctx.stroke();
        }
        if (mode === "compass") {
          for (var a = 0; a < 12; a++) {
            var ang = (a / 12) * Math.PI * 2 + t * 0.04;
            var r0 = Math.min(W, H) * 0.39, r1 = r0 + (a % 3 === 0 ? 14 : 6);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
            ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
            ctx.stroke();
          }
        }
        ctx.restore();
      } else if (mode === "waves") {
        ctx.save();
        ctx.lineWidth = 1.1;
        for (var w = 0; w < 3; w++) {
          ctx.strokeStyle = w % 2 ? c2 : c1;
          ctx.globalAlpha = 0.11 - w * 0.025;
          ctx.beginPath();
          for (var x = 0; x <= W; x += 24) {
            var y = H * (0.28 + w * 0.14) + Math.sin(x * 0.006 + t * (0.6 + w * 0.2) + ptr.x * 2) * (18 + w * 8);
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      /* drift nodes & connect close pairs */
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (!still) {
          n.x = (n.x + n.vx * step + 1) % 1;
          n.y = (n.y + (n.vy + (mode === "sparks" ? -0.00022 : 0)) * step + 1) % 1;
        }
        var nx = n.x * W + (ptr.x - 0.5) * 18 * ((i % 3) + 1) * 0.25;
        var ny = n.y * H + (ptr.y - 0.5) * 18 * ((i % 3) + 1) * 0.25;
        n._px = nx; n._py = ny;
      }

      if (mode === "lattice" || mode === "constellation" || mode === "orbital") {
        ctx.lineWidth = 0.8;
        for (var i = 0; i < nodes.length; i++) {
          var aNode = nodes[i];
          for (var j = i + 1; j < nodes.length; j++) {
            var bNode = nodes[j];
            var dx = aNode._px - bNode._px, dy = aNode._py - bNode._py;
            var d2 = dx * dx + dy * dy;
            if (d2 < 17500) {
              ctx.strokeStyle = (i + j) % 2 ? c2 : c1;
              ctx.globalAlpha = (1 - d2 / 17500) * 0.16;
              ctx.beginPath(); ctx.moveTo(aNode._px, aNode._py); ctx.lineTo(bNode._px, bNode._py); ctx.stroke();
            }
          }
        }
      }

      for (var k = 0; k < nodes.length; k++) {
        var nd = nodes[k];
        var pulse = still ? 0.5 : 0.45 + 0.35 * Math.sin(t * 1.4 + nd.p);
        ctx.fillStyle = k % 3 === 0 ? c2 : c1;
        ctx.globalAlpha = 0.24 + pulse * 0.28;
        ctx.beginPath();
        ctx.arc(nd._px, nd._py, nd.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      var c = performance.now() - c0; fieldCost = fieldCost ? fieldCost * 0.9 + c * 0.1 : c;

      if (!still && !document.hidden) raf = requestAnimationFrame(paint);
    }

    resize();
    paint(0);
    window.addEventListener("resize", function () { resize(); if (still && !raf) raf = requestAnimationFrame(paint); }, { passive: true });
    document.addEventListener("pointermove", function (e) {
      ptr.tx = e.clientX / Math.max(1, W);
      ptr.ty = e.clientY / Math.max(1, H);
    }, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !still && !raf) raf = requestAnimationFrame(paint);
    });
  }

  if (document.readyState === "complete") setTimeout(igniteAutoField, 30);
  else window.addEventListener("load", function () { setTimeout(igniteAutoField, 30); });

  /* The pillar's own world (2026-11-19): the painting it has on the hub's menu (art/worlds/, tools/art/worlds.py) stands behind the page,
     faded into the dark below the top so every panel stays readable; the live field still moves over it. No painting yet: nothing changes. */
  (function world() {
    var slug = pillar === "sylade" ? "presence" : pillar;
    var src = (document.querySelector('script[src$="kit/kit.js"]') || {}).src;
    if (!slug || !src || (navigator.connection && navigator.connection.saveData)) return;
    var url = new URL("../art/worlds/world_" + slug + ".webp", src).href, im = new Image();
    /* 2026-11-23 (owner chose "living painted header"): these pillars run their painting live (kit/world.js); arriving from the
       menu's dive (sessionStorage pk:dive) it starts pushed in and settles back. The rest keep the still backdrop below. */
    var LIVING = { kairos: 1, garage: 1, odyssey: 1, hearth: 1, apollo: 1, money: 1, selling: 1, records: 1, icarus: 1, hermes: 1, piano: 1,
      bastion: 1, privacy: 1, argus: 1, games: 1, forge: 1, foundry: 1, observatory: 1, kin: 1, athenaeum: 1, presence: 1, aether: 1, polis: 1, mythos: 1, continuity: 1, atlas: 1, aegis: 1, quartermaster: 1, calliope: 1, iris: 1, academia: 1, archimedes: 1, elysium: 1, dionysia: 1, orpheus: 1, aesthetica: 1, daedalus: 1, ambrosia: 1, demeter: 1, artemis: 1, chronicle: 1 };
    /* Full-bleed Living World Room Peek ("✦ World") in the pillar top bar (every living pillar except sylade/presence per Charter §16) */
    if (LIVING[slug] && slug !== "presence" && !document.documentElement.classList.contains("is-embed")) {
      var barEl = shell.querySelector(".bar");
      if (barEl && !barEl.querySelector(".pk-world-btn")) {
        var wBtn = el("button", "pk-world-btn", "✦ World");
        wBtn.type = "button";
        wBtn.setAttribute("aria-pressed", "false");
        wBtn.title = "Step inside this pillar's living painted world (Alt+W)";
        var togglePeek = function (force) {
          var next = typeof force === "boolean" ? force : !body.classList.contains("pk-world-peek");
          body.classList.toggle("pk-world-peek", next);
          wBtn.setAttribute("aria-pressed", String(next));
          wBtn.textContent = next ? "✕ Exit World" : "✦ World";
          if (window.PKAudio && window.PKAudio.chime) window.PKAudio.chime();
          window.dispatchEvent(new Event("scroll"));
        };
        wBtn.addEventListener("click", function () { togglePeek(); });
        document.addEventListener("keydown", function (ke) {
          if (ke.key === "Escape" && body.classList.contains("pk-world-peek")) { togglePeek(false); }
          else if (ke.altKey && ke.key.toLowerCase() === "w") { ke.preventDefault(); togglePeek(); }
        });
        var backLink = barEl.querySelector("a.back");
        if (backLink) barEl.insertBefore(wBtn, backLink); else barEl.appendChild(wBtn);
      }
    }
    /* not Athenaeum: it draws its own sky over the whole page */
    if (LIVING[slug] && !document.documentElement.classList.contains("is-embed")) {
      body.classList.add("will-live");                  /* the band's room from the first paint (prometheus.css), not when the painting lands */
      var dive = false;
      try { var dv = JSON.parse(sessionStorage.getItem("pk:dive") || "null"); sessionStorage.removeItem("pk:dive"); dive = !!(dv && dv.id === slug && Date.now() - dv.t < 6000); } catch (e) { /* none */ }
      /* arriving from a dive (2026-11-24, owner: "the transition from hub to pillar is atrocious"): the painting the hub prefetched is
         on screen at once, pushed in and settling, while the living one uploads; that one then takes over on the same clock */
      var since = 0, held = null;
      if (dive) {
        since = performance.now(); held = el("div", "pk-world pk-held"); held.setAttribute("aria-hidden", "true"); held.style.backgroundImage = 'url("' + url + '")';
        var f0 = document.getElementById("field"); body.insertBefore(held, f0 || body.firstChild); body.classList.add("has-world");
        requestAnimationFrame(function () { requestAnimationFrame(function () { held.classList.add("on"); }); });
      }
      /* a place (kit/place.js) is its painting: the still one is up as soon as it has arrived, and the living one takes over in its place */
      if (!dive && body.hasAttribute("data-place")) {
        held = el("div", "pk-world pk-flat"); held.setAttribute("aria-hidden", "true"); held.style.backgroundImage = 'url("' + url + '")'; body.insertBefore(held, body.firstChild); body.classList.add("has-world");
      }
      var keepHeld = function () { if (held) held.classList.add("on"); else still(); };
      var s = document.createElement("script"); s.src = new URL("world.js", src).href;
      s.onload = function () {
        window.PKWorld.start({ id: slug, url: url, dive: dive, since: since, done: function (cv) {
          var field = document.getElementById("field"); body.insertBefore(cv, field || body.firstChild); body.classList.add("has-world");
          if (dive) cv.classList.add("arrive");
          requestAnimationFrame(function () { requestAnimationFrame(function () { cv.classList.add("on"); if (held) { held.classList.add("gone"); setTimeout(function () { if (held) { held.remove(); held = null; } }, 1150); } }); });
        } }).then(function (ok) { if (!ok) keepHeld(); });
      };
      s.onerror = keepHeld;
      document.head.appendChild(s);
      return;
    }
    still();
    function still() {
    im.decoding = "async";
    im.onload = function () {
      var w = el("div", "pk-world"); w.setAttribute("aria-hidden", "true"); w.style.backgroundImage = 'url("' + url + '")';
      var field = document.getElementById("field"); body.insertBefore(w, field || body.firstChild); body.classList.add("has-world");
      requestAnimationFrame(function () { requestAnimationFrame(function () { w.classList.add("on"); }); });
    };
    im.src = url;
    }
  })();

  /* In-pillar Cmd+K / Ctrl+K Command Palette */
  if (window.HubAccess?.role === "kin") return;
  var PAL_ROUTES = [
    { name: "Hub Core · Orrery", sub: "3D live orbital core & cross-pillar telemetry", href: "../../#/", k: "hub core home orrery" },
    { name: "Hub · Money Console", sub: "Payoff timeline & recurring bills", href: "../../#/money", k: "hub money debt payoff" },
    { name: "Hub · Kairos Console", sub: "Schedule & calendar view", href: "../../#/time", k: "hub time kairos schedule" },
    { name: "Hub · Backup Vault", sub: "Export & restore entire ecosystem", href: "../../#/backup", k: "hub backup export json" },
    { name: "Kairos Meridian", sub: "Deadlines, collisions & focus sprint timer", href: "../kairos/", k: "time deadlines schedule pomodoro" },
    { name: "Midas Ledger", sub: "Money: the plan, what if, bills & subscriptions (opens Midas)", href: "https://jpavia10.github.io/midas-ledger/", k: "money finance debt payoff bills budget midas" },
    { name: "Titan Reliquary", sub: "The coin & precious-metals collection (opens Titan)", href: "https://jpavia10.github.io/titan-reliquary/", k: "coins collection bullion silver gold titan" },
    { name: "Apollo Temple", sub: "Biometrics, radar, clinical review & training", href: "../apollo/", k: "health sleep steps weight radar" },
    { name: "Garage", sub: "Maintenance, CA DMV radar & resale dossier", href: "../garage/", k: "car vehicle fuel oil maintenance" },
    { name: "Records · Paper Killer", sub: "Warranties, TK school expiry & serial vault", href: "../records/", k: "documents serial receipt expiry" },
    { name: "Bossa Piano Studio", sub: "16-step comping sequencer, BPM ladder & staff", href: "../piano/", k: "music jazz bossa chords sightread" },
    { name: "Marketplace", sub: "The marketplace: FB Marketplace shipping-only copy & profit ledger", href: "../selling/", k: "sales inventory shipping profit" },
    { name: "Bastion · Mountain Prep", sub: "Big Bear storm & outage readiness", href: "../bastion/", k: "emergency battery mountain prep" },
    { name: "Athenaeum", sub: "Ideas, notes & cross-pillar handoff", href: "../athenaeum/", k: "notes writing ideas handoff" },
    { name: "Forge", sub: "3D & physical fabrication queue", href: "../forge/", k: "print 3d projects hardware" },
    { name: "Foundry", sub: "Software builds, shipped tools & repos", href: "../foundry/", k: "code dev software builds" },
    { name: "Observatory", sub: "Deep reading, study & research", href: "../observatory/", k: "reading books articles study" },
    { name: "Kin", sub: "Family & household moments", href: "../kin/", k: "family sebastian care moments" },
    { name: "Hephaestus Hearth", sub: "The house room by room: renovations, appliances & furniture", href: "../hearth/", k: "house rooms renovation appliances furniture deck budget" },
    { name: "Aether · Field Lab", sub: "Atmospheric telemetry, solar & air quality", href: "../aether/", k: "weather power solar grid field" },
    { name: "Polis · Civic Watch", sub: "CA state & local legal/civic watchlist", href: "../polis/", k: "policy law ca legislature bills" },
    { name: "Mythos · Lore Studio", sub: "Worldbuilding, entity graph & chapters", href: "../mythos/", k: "story lore graph characters" },
    { name: "Continuity · The vault", sub: "AES-256-GCM encrypted emergency continuity box", href: "../continuity/", k: "crypto encrypt vault emergency" },
    { name: "Atlas · Work & Pay", sub: "Paydays, pay stubs, time off & work dates", href: "../atlas/", k: "work pay payday paycheck stub salary pto vacation" },
    { name: "Aegis · Insurance & Cover", sub: "Policies, premiums, renewals, claims & warranties", href: "../aegis/", k: "insurance policy premium deductible claim warranty cover" },
    { name: "Calliope · Reading Room", sub: "Seventeen classics and your own texts, to read or hear", href: "../calliope/", k: "calliope reading read listen audiobook aloud classics frankenstein odyssey fables bedtime book books text bookmark passage library" },
    { name: "Iris · Atelier", sub: "Two versions wiped on the easel; paint with a finger", href: "../iris/", k: "paint painting finger draw easel seasons iris atelier compare version versions image render wipe provenance decision approve" },
    { name: "Academia · Practice", sub: "Something new in five minutes", href: "../academia/", k: "lesson stars constellation map knots spanish coins music elements capitals times tables kids academia practice practise study recall exercise lesson learn quiz memorise missed passage" },
    { name: "Archimedes · Workshop", sub: "Twelve working models to play with", href: "../archimedes/", k: "pendulum pulley gears catapult moon float buoyancy waves clock crown science archimedes workshop experiment model physics screw water pump flow lever balance torque pivot fulcrum trial compare measure" },
    { name: "Elysium · Retreat", sub: "Two minutes by the lamp, rain, or somewhere far away", href: "../elysium/", k: "elysium breathe breathing sleep meditation retreat rest relax calm quiet break view garden sound ambience rain water birds peaceful" },
    { name: "Dionysia · Theatre", sub: "Films ready to watch, and your own videos", href: "../dionysia/", k: "buster keaton chaplin nosferatu apollo silent movie night kids cartoon dionysia theatre cinema film movie video clip program playlist watch resume screening" },
    { name: "Orpheus · Music room", sub: "Play the harp, let it play, or your own music", href: "../orpheus/", k: "orpheus harp strings bach satie carol lullaby sleep music listen song audio mp3 queue playlist track play resume album" },
    { name: "Aesthetica · Gallery", sub: "Walk through ten rooms of paintings", href: "../aesthetica/", k: "mosaic peacock paintings palette colours aesthetica gallery exhibition art picture photo image slideshow walk curate label museum" },
    { name: "Daedalus · Workshop", sub: "Fix it now, keep it running, every device", href: "../daedalus/", k: "fix broken wifi slow phone charge printer smoke alarm breaker maintenance daedalus workshop device devices router laptop phone printer serial warranty firmware update repair battery service history" },
    { name: "Ambrosia · Kitchen", sub: "What to cook, cooking with timers, the shopping list", href: "../ambrosia/", k: "dinner lunch breakfast soup stew bread muffins hummus tacos shopping list cupboard leftovers kids ambrosia kitchen recipe recipes cook cooking bake scale servings double halve timer steps ingredients" },
    { name: "Demeter · Garden", sub: "What to plant this week, frost dates, the year's work", href: "../demeter/", k: "frost dates calendar tomatoes herbs lavender apple tree poppies milkweed pests compost demeter garden bed beds plant planting sow seed seedling water watering feed weed harvest vegetables herbs" },
    { name: "Artemis · Sanctuary", sub: "Companions and their private care timeline", href: "../artemis/", k: "artemis sanctuary pet pets dog cat horse animal companion walk vet vaccine medicine weight groom timeline" },
    { name: "Chronicle · Life story", sub: "The people before you, your trips, your memories", href: "../chronicle/", k: "family ancestors trips photos on this day chronicle life story memory memories memoir write diary past decade year period source evidence remember" },
    { name: "Quartermaster · Supply & Runs", sub: "Household consumables runway, valley shopping runs & packs", href: "../quartermaster/", k: "quartermaster supply pantry water filter propane run pack" },
    { name: "Privacy · What they can see", sub: "Data broker opt-out & digital footprint audit", href: "../privacy/", k: "privacy delete broker security" },
    { name: "Odyssey · Trips & Away", sub: "Pack lists, itineraries & Away mode", href: "../odyssey/", k: "travel trips away mode" },
    { name: "Ludus Arcade", sub: "Focus warmups & reflex challenges", href: "../games/", k: "games reflex play" },
    { name: "Argus Album", sub: "Visual inspection & gallery archive", href: "../argus/", k: "photos album media archive" },
    { name: "Hermes Post", sub: "Outbound correspondence & follow-up log", href: "../hermes/", k: "mail post messages correspondence" },
    { name: "Icarus Stake", sub: "Risk watchlist & paper journal (read-only)", href: "../icarus/", k: "stocks watchlist paper market" },
    { name: "Sylade · Presence", sub: "Calm attention & mindful stillness", href: "../sylade/", k: "presence breath stillness" }
  ];

  var palBack = null, palInput = null, palList = null, palSel = 0, palItems = [];
  function renderPalette() {
    if (!palList) return;
    var q = (palInput.value || "").trim().toLowerCase();
    palItems = !q ? PAL_ROUTES.slice(0, 10) : PAL_ROUTES.filter(function (r) {
      return (r.name + " " + r.sub + " " + r.k).toLowerCase().indexOf(q) !== -1;
    }).slice(0, 12);
    if (palSel >= palItems.length) palSel = Math.max(0, palItems.length - 1);
    palList.innerHTML = "";
    if (!palItems.length) {
      palList.appendChild(el("div", "pk-pal-empty", "No matching pillars or consoles"));
      return;
    }
    palItems.forEach(function (item, idx) {
      var btn = el("a", "pk-pal-item" + (idx === palSel ? " active" : ""));
      btn.href = item.href;
      var t = el("b", null, item.name), s = el("span", null, item.sub);
      btn.appendChild(t); btn.appendChild(s);
      btn.addEventListener("mouseenter", function () { palSel = idx; highlightPal(); });
      palList.appendChild(btn);
    });
  }
  function highlightPal() {
    if (!palList) return;
    var els = palList.querySelectorAll(".pk-pal-item");
    for (var i = 0; i < els.length; i++) els[i].classList.toggle("active", i === palSel);
  }
  function openPalette() {
    if (!palBack) {
      palBack = el("div", "pk-palette-back");
      palBack.setAttribute("role", "dialog"); palBack.setAttribute("aria-modal", "true"); palBack.setAttribute("aria-label", "Pillar Command Palette");
      var box = el("div", "pk-palette");
      palInput = document.createElement("input"); palInput.type = "search"; palInput.className = "pk-pal-in"; palInput.placeholder = "Jump to any pillar or Hub console..."; palInput.setAttribute("aria-label", "Jump to any pillar or Hub console");
      palList = el("div", "pk-pal-list");
      var hint = el("div", "pk-pal-hint", "Arrows select · Enter jump · Esc close");
      box.appendChild(palInput); box.appendChild(palList); box.appendChild(hint);
      palBack.appendChild(box);
      palBack.addEventListener("click", function (e) { if (e.target === palBack) closePalette(); });
      /* 2026-11-20 (Gemini trial 4 #13): Escape closes from anywhere inside the dialog (it only worked in the search box), Tab stays
         inside it (aria-modal promises that), and focus goes back to whatever opened it. */
      palBack.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { e.preventDefault(); closePalette(); return; }
        if (e.key !== "Tab") return;
        var f = Array.prototype.filter.call(palBack.querySelectorAll("input, a[href], button"), function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
      palInput.addEventListener("input", function () { palSel = 0; renderPalette(); });
      palInput.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); palSel = (palSel + 1) % Math.max(1, palItems.length); highlightPal(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); palSel = (palSel - 1 + Math.max(1, palItems.length)) % Math.max(1, palItems.length); highlightPal(); }
        else if (e.key === "Enter" && palItems[palSel]) { e.preventDefault(); window.location.href = palItems[palSel].href; }
      });
      body.appendChild(palBack);
    }
    palOpener = document.activeElement;
    palBack.hidden = false;
    palSel = 0;
    palInput.value = "";
    renderPalette();
    setTimeout(function () { palInput.focus(); }, 20);
  }
  var palOpener = null;
  function closePalette() { if (!palBack || palBack.hidden) return; palBack.hidden = true; if (palOpener && palOpener.focus && document.contains(palOpener)) palOpener.focus(); palOpener = null; }
  cmdBtn.addEventListener("click", function () { if (palBack && !palBack.hidden) closePalette(); else openPalette(); });
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (palBack && !palBack.hidden) closePalette(); else openPalette();
      } else if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        e.preventDefault();
        openPalette();
      }
    } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "x") {
      e.preventDefault();
      var nextCloak = !body.classList.contains("pk-cloak");
      body.classList.toggle("pk-cloak", nextCloak);
      try { localStorage.setItem("prom.deck.cloak", nextCloak ? "1" : "0"); } catch (_) {}
      if (window.PK && window.PK.toast) window.PK.toast(nextCloak ? "Privacy Cloak on (sensitive figures blurred)" : "Privacy Cloak off");
    }
  });

  /* Sync Privacy Cloak state across every pillar */
  try {
    if (localStorage.getItem("prom.deck.cloak") === "1") body.classList.add("pk-cloak");
  } catch (_) {}

  /* Universal Quick-Capture Handoff: when Hub hands text via sessionStorage["prometheus.handoff"],
     wait briefly so custom handlers (Forge, Kin ...) run first, then pre-fill the pillar's primary form input. A pillar whose own reader
     is a module (Athenaeum) can start after the wait on a slow first load, so it says so on its <body data-own-handoff> and is left alone;
     until 11 Dec 2026 the wait raced it and the words were lost (live proof CORE-5). */
  setTimeout(function () {
    try {
      if (body.hasAttribute("data-own-handoff")) return;
      var rawH = sessionStorage.getItem("prometheus.handoff");
      if (!rawH) return;
      var hand = JSON.parse(rawH);
      if (!hand || hand.pillar !== pillar || !hand.text) return;
      // ChatGPT red team r2 (12 Dec 2026): the preferred box passes the same test as the rest (not read-only or disabled), and a box that
      // already holds words is left alone with the hand-off kept, so nothing typed or handed over is lost.
      var usable = function (inp) {
        if (!inp || inp.type === "search" || inp.readOnly || inp.disabled) return false;
        var nm = (inp.name || inp.id || inp.placeholder || "").toLowerCase();
        return !/filter|search|find/.test(nm);
      };
      var nl = main.querySelector("#k-nl");
      var target = usable(nl) ? nl : Array.prototype.find.call(main.querySelectorAll('input[type="text"], input:not([type]), textarea'), usable);
      if (target && String(target.value || "").trim()) {
        if (window.PK && window.PK.toast) window.PK.toast("Your words here were kept; the text from Hub is still waiting. Clear the box to take it.");
        target = null;
      }
      if (target) {
        sessionStorage.removeItem("prometheus.handoff");   // taken only once it has somewhere to go
        var hostSec = target.closest(".pk-sec");
        if (hostSec && hostSec.hidden && tabBtns && tabBtns.length) {
          var idx = secs.indexOf(hostSec);
          if (idx >= 0 && tabBtns[idx]) tabBtns[idx].click();
        }
        target.value = String(hand.text);
        target.dispatchEvent(new Event("input", { bubbles: true }));
        try { target.focus(); } catch (_) {}
        if (window.PK && window.PK.toast) window.PK.toast("Ready from Hub: " + String(hand.text).slice(0, 56));
      }
    } catch (_) {}
  }, 80);
})();
