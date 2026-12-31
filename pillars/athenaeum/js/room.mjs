/* The Athenaeum's room (22 Dec 2026, docs/architecture/PLACE.md). The painting is the hall: the constellations the painter drew over the
   shelves are his ideas, one painted figure for each group of ideas that belong together (js/model.js clusters), and the open book on the
   table is where an idea is read. Touch a constellation and its lines light, its name appears, and one of its ideas comes down to the
   book; turn the book's page to go through that group; tap the book or the gold button to open the idea, whole, over the room.
   Drawn exactly on the painting (kit/place.js: S.at), so the light stays on the painted lines as the picture breathes and leans.
   Everything shown comes from his own records (prometheus.athenaeum.*) or the data files this pillar already ships; nothing is written
   here except where he left off (prometheus.athenaeum.lastOpened, set by app.js when he opens an idea). */
import { FIGURES, BOOK } from "./painted-sky.mjs";
import { onThisDay, libraryItems } from "./library.js";

const PK = window.PK, A = window.__ath;
if (PK && PK.place && A) start();

function start() {
  const { h } = PK, W = 1080, H = 1935, SERIF = 'Georgia, "Iowan Old Style", "Noto Serif", serif';
  const uv = ([x, y]) => [x / W, y / H];
  const figs = FIGURES.map((f) => ({ id: f.id, stars: f.stars.map(uv), lines: f.lines, out: f.stars.map(([, y]) => y < 0) }));
  const G = (x) => (x === undefined ? 0 : x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const fmt = (d) => { const x = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(x) ? "" : x.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };
  const isExample = (t) => /^Example note\b/.test(String(t || ""));
  const lastDay = (i) => (i.chain || []).reduce((m, c) => (c.date && c.date > m ? c.date : m), String(i.created || ""));
  const css = (c) => `rgb(${c.map((x) => Math.round(x * 255)).join(",")})`;
  const go = (hash) => A.go(hash, false);
  const open = (i) => go("idea/" + encodeURIComponent(i.id));

  /* ---------- which painted figure holds which group: the groups largest first, the figures most visible on this screen first ---------- */
  let map = [], heroBottom = 480;
  function visible(S, f) { let n = 0; for (const p of f.stars) { const [x, y] = S.at(p[0], p[1]); if (x > 8 && x < innerWidth - 8 && y > 64 && y < heroBottom - 36) n++; } return n / f.stars.length; }
  function assign(S) {
    const hero = document.querySelector(".hero"); heroBottom = hero ? hero.getBoundingClientRect().bottom + (scrollY || 0) : innerHeight * 0.6;
    const order = figs.map((f, k) => ({ k, v: visible(S, f), n: f.stars.length })).filter((x) => x.v >= 0.5).sort((a, b) => b.v - a.v || b.n - a.n);
    const groups = A.groups.list.filter((g) => g.members.length).slice().sort((a, b) => b.members.length - a.members.length);
    const was = sel >= 0 && map[sel] ? map[sel].group.tag + "|" + map[sel].group.name : null;
    map = order.slice(0, groups.length).map((o, i) => ({ fig: figs[o.k], group: groups[i] }));
    sel = was ? map.findIndex((m) => m.group.tag + "|" + m.group.name === was) : -1;
  }
  const ideasOf = (g) => g.members.map((k) => A.live[k]).filter(Boolean).sort((a, b) => (b.strength || 0) - (a.strength || 0) || lastDay(b).localeCompare(lastDay(a)));

  /* ---------- what lies open on the book ---------- */
  let sel = -1;               // index into map: the constellation that is lit
  let turn = 0;               // which of its ideas the page is turned to
  let pick = null;            // the idea on the book once he has chosen one here
  function current() {
    if (sel >= 0 && map[sel]) { const l = ideasOf(map[sel].group); return l.length ? l[((turn % l.length) + l.length) % l.length] : null; }
    if (pick) return A.live.find((i) => i.id === pick) || null;
    const last = A.lastOpened(); if (last) { const i = A.live.find((x) => x.id === last.id); if (i) return i; }
    const res = window.VAULT ? window.VAULT.pickResurface(A.all, A.today) : []; if (res.length) return A.live.find((x) => x.id === res[0].id) || res[0];
    return A.live.slice().sort((a, b) => lastDay(b).localeCompare(lastDay(a)))[0] || null;
  }
  const groupOf = (i) => { const k = A.live.indexOf(i); return k >= 0 ? A.groups.list[A.groups.of[k]] : null; };
  const colorOf = (i) => { const k = A.live.indexOf(i); return k >= 0 && A.nodes[k] ? css(A.nodes[k].color) : "#f4d494"; };

  /* ---------- the book's two pages, written in ink, each once per idea ---------- */
  const PW = 300, PH = 260, pageCache = new Map();
  function wrap(g, t, w) { const out = []; let l = ""; for (const x of String(t).split(/\s+/)) { const n = l ? l + " " + x : x; if (g.measureText(n).width > w && l) { out.push(l); l = x; } else l = n; } if (l) out.push(l); return out; }
  function pages(i) {
    const key = i ? i.id + "|" + (i.chain || []).length + "|" + i.title : "none"; let p = pageCache.get(key); if (p) return p;
    const mk = () => { const c = document.createElement("canvas"); c.width = PW * 2; c.height = PH * 2; const g = c.getContext("2d"); g.scale(2, 2); return [c, g]; };
    const [l, gl] = mk(), [r, gr] = mk(), ink = "rgba(58,34,12,.92)", red = "rgba(150,52,30,.9)";
    if (i) {
      gl.textAlign = "center"; gl.fillStyle = red; gl.font = `italic 500 17px ${SERIF}`; gl.fillText("Sparked " + fmt(i.created), PW / 2, 44);
      let fs = 34, L; do { fs -= 2; gl.font = `600 ${fs}px ${SERIF}`; L = wrap(gl, i.title.split(/ — | – /)[0], PW - 50); } while ((L.length > 4 || L.some((x) => gl.measureText(x).width > PW - 40)) && fs > 18);
      gl.fillStyle = ink; let y = 116 - (L.length - 1) * fs * 0.5; for (const x of L.slice(0, 5)) { gl.fillText(x, PW / 2, y); y += fs * 1.14; }
      gl.fillStyle = red; gl.fillRect(PW / 2 - 26, Math.min(PH - 40, y - fs * 0.4), 52, 2);
      const g = groupOf(i); if (g) { gl.fillStyle = ink; gl.font = `italic 500 18px ${SERIF}`; gl.fillText(g.name, PW / 2, Math.min(PH - 14, y + 22)); }
      const words = !isExample(i.body) && i.body ? i.body : (i.chain || []).filter((c) => !isExample(c.text)).map((c) => c.text).pop() || "";
      gr.fillStyle = ink; gr.textAlign = "left";
      if (words) { gr.font = `500 17px ${SERIF}`; let yy = 40; for (const x of wrap(gr, words, PW - 50).slice(0, 9)) { gr.fillText(x, 26, yy); yy += 22.5; } }
      else {
        gr.textAlign = "center"; gr.font = `italic 500 20px ${SERIF}`; gr.fillText(plural((i.chain || []).length, "refinement"), PW / 2, 92);
        gr.font = `500 16px ${SERIF}`; gr.fillText("last " + fmt(lastDay(i)), PW / 2, 120);
        gr.strokeStyle = "rgba(58,34,12,.35)"; gr.lineWidth = 1.4; for (let k = 0; k < 5; k++) { gr.beginPath(); gr.moveTo(40, 160 + k * 18); gr.lineTo(PW - 40 - (k % 2) * 46, 160 + k * 18); gr.stroke(); }
      }
    }
    p = { l, r }; pageCache.set(key, p); if (pageCache.size > 10) pageCache.delete(pageCache.keys().next().value); return p;
  }
  const along = (a, t) => { const n = a.length - 1, x = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; return [a[i][0] + (a[i + 1][0] - a[i][0]) * f, a[i][1] + (a[i + 1][1] - a[i][1]) * f]; };
  const B = { lt: BOOK.leftTop.map(uv), lb: BOOK.leftBottom.map(uv), rt: BOOK.rightTop.map(uv), rb: BOOK.rightBottom.map(uv), glow: uv(BOOK.glow) };
  function page(g, S, pic, T, Bm, flip, alpha) {
    g.globalAlpha = alpha * S.fade;
    PK.leaf(g, pic, 16, (t) => { const k = flip ? 1 - t : t, a = along(T, k), b = along(Bm, k), p = S.at(a[0], a[1]), q = S.at(b[0], b[1]); return [p[0], p[1], q[0], q[1]]; });
    g.globalAlpha = S.fade;
  }
  function overBook(x, y, S) { const a = S.at(B.lt[4][0], B.lt[4][1]), b = S.at(B.rb[4][0], B.rb[4][1]), pad = Math.max(14, S.per(0.02)); return x > a[0] - pad && x < b[0] + pad && y > a[1] - pad * 1.6 && y < b[1] + pad; }

  /* ---------- light ---------- */
  const sprite = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,250,235,1)"); r.addColorStop(0.18, "rgba(255,236,190,.75)"); r.addColorStop(0.45, "rgba(244,212,148,.22)"); r.addColorStop(1, "rgba(244,212,148,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; })();
  const spot = (g, x, y, s, a) => { if (a <= 0.01) return; g.globalAlpha = a; g.drawImage(sprite, x - s, y - s, s * 2, s * 2); };
  function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1); return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
  function figAt(x, y, S) {
    let best = -1, bd = 1e9; const reach = Math.max(24, S.per(0.028));
    map.forEach((m, k) => { const P = m.fig.stars.map((p) => S.at(p[0], p[1])); let d = Math.min(...P.map((p) => Math.hypot(p[0] - x, p[1] - y)) ); for (const [a, b] of m.fig.lines) d = Math.min(d, distSeg(x, y, P[a][0], P[a][1], P[b][0], P[b][1]) + 6); if (d < bd) { bd = d; best = k; } });
    return bd <= reach ? best : -1;
  }

  /* ---------- the scene ---------- */
  let litAt = -10, comet = null, flash = -10, hover = -1, shownKey = "", inkAt = -10, motes = [], flipT = -1, flipDir = 0, dragX = 0, dragging = false, S0 = null, phase = 0;
  /* slow golden dust motes suspended in the painted hall's upper light (skipped under reduced motion) */
  const hallMotes = Array.from({ length: 18 }, (_, k) => ({
    u: 0.08 + ((k * 0.381966) % 0.84),
    v: 0.12 + ((k * 0.618034) % 0.46),
    r: 0.0045 + (k % 4) * 0.0014,
    sp: 0.22 + (k % 5) * 0.07,
    ph: k * 1.37,
  }));
  function choose(k, S) {
    if (k < 0 || !map[k]) return; const same = k === sel; sel = k; turn = same ? turn + 1 : 0; litAt = S.t; pick = null;
    const m = map[k], c = m.fig.stars.reduce((a, p) => [a[0] + p[0] / m.fig.stars.length, a[1] + p[1] / m.fig.stars.length], [0, 0]); comet = { from: c, t0: S.t };
    if (PL) PL.refresh();
  }
  function step(d, S) { if (sel < 0) { const l = A.live.slice().sort((a, b) => lastDay(b).localeCompare(lastDay(a))), cur = current(), k = Math.max(0, l.indexOf(cur)); const nx = l[((k + d) % l.length + l.length) % l.length]; if (nx) pick = nx.id; } else turn += d; flipT = S.t; flipDir = d; if (PL) PL.refresh(); }

  const scene = {
    label: "The constellations over the shelves are your ideas, grouped by what they share. Tap one to bring one of its ideas to the open book; drag the book's page to turn through them; tap the book to open the idea.",
    init(S) { S0 = S; assign(S); addEventListener("resize", () => { assign(S); }); addEventListener("pk:store", () => setTimeout(() => assign(S), 60)); },
    grab(x, y, S) { return overBook(x, y, S); },
    hover(x, y, S) { hover = overBook(x, y, S) ? -2 : figAt(x, y, S); S.canvas.style.cursor = hover !== -1 ? "pointer" : "default"; },
    drag(x, y, dx, dy, S, held) { if (!held) return; dragging = true; dragX += dx; },
    release(x, y, S, moved) { if (dragging && Math.abs(dragX) > 24) step(dragX < 0 ? 1 : -1, S); dragging = false; dragX = 0; },
    tap(x, y, S) {
      if (overBook(x, y, S)) { const i = current(); if (i) { flash = S.t; open(i); } return; }
      const k = figAt(x, y, S); if (k >= 0) choose(k, S);
    },
    draw(g, S, I) {
      if (!map.length && A.groups.list.length) assign(S);
      const t = S.t, still = S.still, F = S.fade;
      /* every painted star of a constellation that holds ideas twinkles a little, on its own painted point */
      map.forEach((m, k) => {
        const lit = k === sel, P = m.fig.stars.map((p) => S.at(p[0], p[1])), base = S.per(0.016);
        /* the lines: lit gold for the chosen one (drawn on, star to star), a slow breath for the one being suggested */
        const breath = still ? (sel < 0 ? 0.7 : 0) : sel < 0 && map.length ? (Math.floor(t / 4.2) % map.length === k ? Math.pow(Math.sin(((t % 4.2) / 4.2) * Math.PI), 2) : 0) : 0;
        const grow = lit ? (still ? 1 : clamp((t - litAt) / 0.7, 0, 1)) : 0, la = lit ? 0.96 : k === hover ? 0.62 : breath * 0.52;
        if (la > 0.02) {
          g.save(); g.lineCap = "round"; g.strokeStyle = `rgba(255,222,150,${(la * F).toFixed(3)})`; g.lineWidth = lit ? 1.9 : 1.4; I.glow(g, "rgba(255,200,110,.9)", lit ? 10 : 6);
          const n = m.fig.lines.length; m.fig.lines.forEach(([a, b], j) => { const f = lit ? clamp(grow * n - j, 0, 1) : 1; if (f <= 0) return; g.beginPath(); g.moveTo(P[a][0], P[a][1]); g.lineTo(P[a][0] + (P[b][0] - P[a][0]) * f, P[a][1] + (P[b][1] - P[a][1]) * f); g.stroke(); });
          I.noGlow(g); g.restore();
          if (lit && !still) { const j = Math.floor((t * 0.9) % n), [a, b] = m.fig.lines[j], f = (t * 0.9) % 1; spot(g, P[a][0] + (P[b][0] - P[a][0]) * f, P[a][1] + (P[b][1] - P[a][1]) * f, base * 1.6, 0.85 * F); }
        }
        P.forEach((p, j) => { if (m.fig.out[j]) return; const tw = still ? 0.6 : 0.55 + 0.45 * Math.sin(t * (1.1 + (j % 3) * 0.37) + j * 1.7 + k); spot(g, p[0], p[1], base * (lit ? 1.7 : 1 + breath * 0.5), (lit ? 0.95 : 0.3 + tw * 0.25 + breath * 0.4) * F); });
      });
      g.globalAlpha = F;
      /* the name of the lit constellation, beside it */
      if (sel >= 0 && map[sel]) {
        const m = map[sel], P = m.fig.stars.map((p) => S.at(p[0], p[1])).filter((p, j) => !m.fig.out[j]), cx = P.reduce((a, p) => a + p[0], 0) / P.length, top = Math.min(...P.map((p) => p[1])), bot = Math.max(...P.map((p) => p[1]));
        const txt = `${m.group.name} · ${plural(m.group.members.length, "idea")}`, a = still ? 1 : clamp((t - litAt - 0.25) / 0.4, 0, 1);
        g.font = `500 14px ${SERIF}`; const w = g.measureText(txt).width + 24, y = top > 110 ? top - 30 : bot + 14, x = clamp(cx - w / 2, 10, innerWidth - w - 10);
        g.globalAlpha = a * F; g.fillStyle = "rgba(9,19,27,.86)"; g.beginPath(); g.roundRect(x, y, w, 26, 13); g.fill(); g.strokeStyle = "rgba(244,212,148,.55)"; g.lineWidth = 1; g.stroke();
        g.fillStyle = "#fbf1dd"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, x + 12, y + 13.5); g.globalAlpha = F;
      }
      /* the open book: the idea written on its pages, a page that turns, and the light it gives */
      const i = current(), key = i ? i.id : "", pg = pages(i);
      if (key !== shownKey) { shownKey = key; inkAt = t; }
      const ink = still ? 1 : clamp((t - inkAt) / 0.6, 0, 1);
      const bc = S.at(B.glow[0], B.glow[1]), bw = S.per(0.21);
      const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.4), fl = clamp(1 - (t - flash) / 0.8, 0, 1);
      g.globalCompositeOperation = "lighter"; spot(g, bc[0], bc[1] - bw * 0.05, bw * (1.08 + pulse * 0.08 + fl * 0.42), (0.21 + pulse * 0.07 + fl * 0.5) * F); g.globalCompositeOperation = "source-over";
      page(g, S, pg.l, B.lt, B.lb, true, 0.9 * ink); page(g, S, pg.r, B.rt, B.rb, false, 0.9 * ink);
      if (flipT > 0 && !still) {
        const a = clamp((t - flipT) / 0.55, 0, 1); if (a >= 1) flipT = -1; else {
          /* a blank leaf rising off one page, over the spine, onto the other */
          const from = flipDir > 0 ? [B.rt, B.rb] : [B.lt, B.lb], to = flipDir > 0 ? [B.lt, B.lb] : [B.rt, B.rb], e = a < 0.5 ? 1 - a * 2 : (a - 0.5) * 2, side = a < 0.5 ? from : to, lift = Math.sin(a * Math.PI) * bw * 0.32;
          const q = (k) => { const p = along(side[0], k * e), b = along(side[1], k * e), P = S.at(p[0], p[1]), Q = S.at(b[0], b[1]); return [P[0], P[1] - lift * k, Q[0], Q[1] - lift * k * 0.6]; };
          g.save(); g.beginPath(); const steps = 10; for (let s = 0; s <= steps; s++) { const v = q(s / steps); s ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]); } for (let s = steps; s >= 0; s--) { const v = q(s / steps); g.lineTo(v[2], v[3]); } g.closePath();
          g.fillStyle = "rgba(255,246,222,.92)"; g.fill(); g.strokeStyle = "rgba(150,110,60,.35)"; g.lineWidth = 0.8; g.stroke(); g.restore();
        }
      }
      /* a star coming down to the book */
      if (comet && !still) {
        const a = clamp((t - comet.t0) / 0.95, 0, 1), s = S.at(comet.from[0], comet.from[1]), e = a * a * (3 - 2 * a), mx = (s[0] + bc[0]) / 2 + (s[0] < bc[0] ? -1 : 1) * bw * 0.4, my = Math.min(s[1], bc[1]) - bw * 0.3;
        const x = (1 - e) * (1 - e) * s[0] + 2 * (1 - e) * e * mx + e * e * bc[0], y = (1 - e) * (1 - e) * s[1] + 2 * (1 - e) * e * my + e * e * bc[1];
        for (let k = 6; k >= 0; k--) { const b = Math.max(0, e - k * 0.025), xx = (1 - b) * (1 - b) * s[0] + 2 * (1 - b) * b * mx + b * b * bc[0], yy = (1 - b) * (1 - b) * s[1] + 2 * (1 - b) * b * my + b * b * bc[1]; spot(g, xx, yy, bw * 0.09 * (1 - k / 8), (0.9 - k * 0.12) * F); }
        spot(g, x, y, bw * 0.16, F);
        if (a >= 1) { comet = null; flash = t; inkAt = t; }
      }
      /* motes rising from the pages and slow golden dust drifting through the hall */
      if (!still) {
        g.globalCompositeOperation = "lighter";
        for (const hm of hallMotes) {
          const driftU = hm.u + Math.sin(t * hm.sp + hm.ph) * 0.018;
          const driftV = hm.v - ((t * hm.sp * 0.014 + hm.ph * 0.03) % 0.14);
          const hp = S.at(driftU, driftV);
          if (hp[1] > 56 && hp[1] < heroBottom - 20) {
            const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.7 + hm.sp) + hm.ph), 2);
            spot(g, hp[0], hp[1], S.per(hm.r), tw * 0.34 * F);
          }
        }
        g.globalCompositeOperation = "source-over";
        if (motes.length < 14 && Math.random() < S.dt * 6) motes.push({ x: (Math.random() - 0.5) * 0.8, y: 0, v: 0.18 + Math.random() * 0.25, life: 0, max: 2.5 + Math.random() * 2.5, w: Math.random() * 6.28 });
        for (const mo of motes) { mo.life += S.dt; mo.y += mo.v * S.dt; const px = bc[0] + (mo.x + Math.sin(t * 0.7 + mo.w) * 0.06) * bw, py = bc[1] - bw * 0.1 - mo.y * bw * 0.9, a = Math.sin(clamp(mo.life / mo.max, 0, 1) * Math.PI); spot(g, px, py, bw * 0.03, a * 0.8 * F); }
        motes = motes.filter((mo) => mo.life < mo.max);
      }
      g.globalAlpha = 1;
    },
  };

  /* ---------- the next thing ---------- */
  function now() {
    const i = current();
    if (!A.live.length) return { kicker: "An empty sky", title: "Keep your first idea", sub: "Name it and write it in your own words. It becomes the first star.", action: "Capture a spark", go: () => go("new") };
    if (!i) return null;
    const g = groupOf(i), last = A.lastOpened(), was = last && last.id === i.id && sel < 0 && !pick, res = window.VAULT ? window.VAULT.pickResurface(A.all, A.today, 99).some((x) => x.id === i.id) : false;
    const n = (i.chain || []).length, stands = i.status === "done" ? "Built" : i.status === "parked" ? "Set aside" : "", line = [stands, g ? g.name : "", n ? `${plural(n, "refinement")}, last ${fmt(lastDay(i))}` : "Sparked " + fmt(i.created)].filter(Boolean).join(" · ");
    const kicker = sel >= 0 && map[sel] ? `From the ${map[sel].group.name} constellation` : was ? "Where you left off" : res ? "Worth another look" : "Open on the book";
    return { kicker, title: i.title, sub: line, action: was ? "Open it again" : "Open this idea", go: () => open(i), also: { label: "New idea", go: () => go("new") } };
  }

  /* ---------- the shelves ---------- */
  /* a card is a small star chart: the idea's own constellation (the painted figure its group lives in, when it has one), its stars in the
     group's colour, the chart's rings, and the group's name; the title is written under the card, so it is never written twice */
  function seal(g, w, ht, seed, color, words, sub, shape) {
    const I = PK.ink, r = I.rand(seed), bg = g.createRadialGradient(w * 0.5, ht * 0.38, 4, w * 0.5, ht * 0.45, Math.max(w, ht) * 0.75); bg.addColorStop(0, "#1b3149"); bg.addColorStop(0.6, "#0d1a28"); bg.addColorStop(1, "#060d15"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(255,250,235,${(0.12 + r() * 0.5).toFixed(2)})`; const s = r() < 0.1 ? 2 : 1; g.fillRect(r() * w, r() * ht, s, s); }
    const cx = w / 2, cy = ht * 0.44, R = Math.min(w, ht) * 0.36;
    g.strokeStyle = "rgba(244,212,148,.16)"; g.lineWidth = 1; for (const k of [1, 0.66]) { g.beginPath(); g.arc(cx, cy, R * k, 0, Math.PI * 2); g.stroke(); }
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a) * R * (k % 6 ? 0.95 : 0.9), cy + Math.sin(a) * R * (k % 6 ? 0.95 : 0.9)); g.stroke(); }
    let P, L;
    if (shape) { const xs = shape.stars.map((p) => p[0]), ys = shape.stars.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = (R * 1.45) / Math.max(x1 - x0, y1 - y0, 1e-6);
      P = shape.stars.map(([x, y]) => [cx + (x - (x0 + x1) / 2) * k, cy + (y - (y0 + y1) / 2) * k]); L = shape.lines; }
    else { const n = 4 + Math.floor(r() * 3); P = []; for (let k = 0; k < n; k++) { const a = r() * Math.PI * 2, d = R * (0.25 + r() * 0.6); P.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); } L = P.slice(1).map((_, k) => [k, k + 1]); }
    g.strokeStyle = color; g.globalAlpha = 0.8; g.lineWidth = 2; g.lineCap = "round"; for (const [a, b] of L) { g.beginPath(); g.moveTo(P[a][0], P[a][1]); g.lineTo(P[b][0], P[b][1]); g.stroke(); } g.globalAlpha = 1;
    for (const p of P) { const gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 12); gr.addColorStop(0, "#fffaf0"); gr.addColorStop(0.28, color); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(p[0] - 12, p[1] - 12, 24, 24); }
    if (sub) { g.textAlign = "center"; g.fillStyle = "rgba(244,212,148,.95)"; let fs = 24; do { fs -= 1; g.font = `italic 500 ${fs}px ${SERIF}`; } while (g.measureText(sub).width > w - 30 && fs > 15); g.fillText(sub, cx, ht - 22); }
  }
  const shapeOf = (i) => { const g = groupOf(i), m = g && map.find((x) => x.group === g); return m ? { stars: m.fig.stars.filter((_, j) => !m.fig.out[j]).map(([u, v]) => [u * W, v * H]), lines: m.fig.lines.filter(([a, b]) => !m.fig.out[a] && !m.fig.out[b]).map(([a, b]) => [a - m.fig.out.slice(0, a).filter(Boolean).length, b - m.fig.out.slice(0, b).filter(Boolean).length]) } : null; };
  function medal(g, w, ht, e) {
    const bg = g.createLinearGradient(0, 0, 0, ht); bg.addColorStop(0, "#e9d6ad"); bg.addColorStop(1, "#cdb07a"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    g.strokeStyle = "rgba(110,70,30,.55)"; g.lineWidth = 3; g.strokeRect(12, 12, w - 24, ht - 24); g.lineWidth = 1; g.strokeRect(18, 18, w - 36, ht - 36);
    g.fillStyle = "#3a2412"; g.textAlign = "center"; g.font = `600 ${w > 300 ? 40 : 34}px ${SERIF}`; g.fillText(e.short || "", w / 2, ht * 0.36);
    g.fillStyle = "#8a3a22"; g.fillRect(w / 2 - 22, ht * 0.36 + 14, 44, 2);
    g.fillStyle = "#3a2412"; let fs = 26, L; do { fs -= 1; g.font = `500 ${fs}px ${SERIF}`; L = wrap(g, e.name, w - 54); } while (L.length > 3 && fs > 15); let y = ht * 0.6; for (const l of L.slice(0, 3)) { g.fillText(l, w / 2, y); y += fs * 1.15; }
  }
  /* a thread: one gold line from its spark to today, a knot for every refinement, the first and last dates */
  function thread(g, w, ht, th) {
    const bg = g.createLinearGradient(0, 0, w, ht); bg.addColorStop(0, "#17283a"); bg.addColorStop(1, "#08121c"); g.fillStyle = bg; g.fillRect(0, 0, w, ht);
    const ds = [th.spark && th.spark.date, ...(th.refinements || []).map((x) => x.date)].filter(Boolean).sort(), t = (d) => { const a = +new Date(ds[0]), b = +new Date(ds[ds.length - 1]); return b > a ? (+new Date(d) - a) / (b - a) : 0.5; };
    const x = (u) => 28 + u * (w - 56), y = (u) => ht * 0.46 + Math.sin(u * Math.PI * 2.2 + 0.6) * ht * 0.16;
    g.strokeStyle = "rgba(244,212,148,.85)"; g.lineWidth = 2.4; g.lineCap = "round"; g.beginPath(); for (let k = 0; k <= 60; k++) { const u = k / 60; k ? g.lineTo(x(u), y(u)) : g.moveTo(x(u), y(u)); } g.stroke();
    ds.forEach((d, k) => { const u = t(d), gr = g.createRadialGradient(x(u), y(u), 0, x(u), y(u), k ? 9 : 14); gr.addColorStop(0, "#fffaf0"); gr.addColorStop(0.35, "#f4d494"); gr.addColorStop(1, "rgba(244,212,148,0)"); g.fillStyle = gr; g.fillRect(x(u) - 14, y(u) - 14, 28, 28); });
    g.fillStyle = "rgba(251,241,221,.9)"; g.font = `italic 500 19px ${SERIF}`; g.textAlign = "left"; g.fillText(fmt(ds[0]).replace(/^\w+ \d+, /, ""), 24, ht - 20); g.textAlign = "right"; g.fillText(fmt(ds[ds.length - 1]).replace(/^\w+ \d+, /, ""), w - 24, ht - 20);
  }
  let threads = null;
  function loadThreads() { if (threads) return; threads = []; fetch("data/threads.json").then((r) => r.json()).then((d) => { threads = (d && d.threads) || []; if (PL) PL.refresh(); }).catch(() => {}); }
  const ideaItem = (i, sub) => { const sh = shapeOf(i); return { id: i.id, title: i.title.split(/ — | – /)[0], sub, art: { sig: i.id + colorOf(i) + (sh ? sh.stars.length : 0), draw: (g, w, ht) => seal(g, w, ht, i.id.length * 977 + i.title.length, colorOf(i), "", (groupOf(i) || {}).name || "", sh) }, open: () => open(i) }; };
  function shelves() {
    const live = A.live; if (!live.length) return [];
    const recent = live.slice().sort((a, b) => lastDay(b).localeCompare(lastDay(a))).slice(0, 12);
    const res = window.VAULT ? window.VAULT.pickResurface(A.all, A.today, 10).map((r) => live.find((x) => x.id === r.id)).filter(Boolean) : [];
    let otd = []; try { otd = onThisDay(live.map((i) => ({ ...i, date: String(i.created || "").slice(0, 10) })), A.today, 21).map((x) => live.find((y) => y.id === x.i.id)).filter(Boolean); } catch (e) { otd = []; }
    const chron = A.chron || [], ev = chron.length ? chron.filter((_, k) => k % Math.max(1, Math.floor(chron.length / 12)) === 0).slice(0, 12) : [];
    const lib = (() => { try { return libraryItems(window.ATHENAEUM_CURATED || [], [], {}).filter((c) => c.status === "in progress" || c.status === "built").slice(0, 12); } catch (e) { return []; } })();
    if (!threads) loadThreads();
    return [
      { id: "moved", title: "Where your thinking moved last", shape: "square", items: recent.map((i) => ideaItem(i, `${fmt(lastDay(i))} · ${plural((i.chain || []).length, "refinement")}`)) },
      res.length ? { id: "again", title: "Worth another look", note: "Not opened for a month or more", shape: "square", items: res.map((i) => ideaItem(i, "Kept " + fmt(i.created))) } : null,
      otd.length ? { id: "otd", title: "Kept around this time of year", shape: "square", items: otd.slice(0, 10).map((i) => ideaItem(i, fmt(i.created))) } : null,
      threads && threads.length ? { id: "threads", title: "Ideas kept whole", note: "From the first spark to the question each still holds", shape: "wide", items: threads.map((th) => ({ id: th.id, title: th.title, sub: [th.spark && th.spark.date ? fmt(th.spark.date) : "", plural((th.refinements || []).length, "refinement")].filter(Boolean).join(" · "), art: { sig: "t" + th.id, draw: (g, w, ht) => thread(g, w, ht, th) }, open: () => go("thread/" + encodeURIComponent(th.id)) })) } : null,
      ev.length ? { id: "chron", title: "Cause and consequence", note: "Moments in history, each with what led to it and what it led to", shape: "book", items: ev.map((e) => ({ id: e.id, title: e.name, sub: e.civilization || "", art: { sig: "e" + e.id, draw: (g, w, ht) => medal(g, w, ht, e) }, open: () => go("event/" + e.id) })) } : null,
      lib.length ? { id: "library", title: "Ideas you've built or started", note: "From your library", shape: "square", items: lib.map((c) => ({ id: c.id, title: c.title, sub: c.status === "built" ? "Built" : "In progress", tag: c.status === "built" ? "Built" : null, art: { sig: "c" + c.id, draw: (g, w, ht) => seal(g, w, ht, c.id.length * 71 + 3, c.status === "built" ? "#9fd4d0" : "#f4d494", "", c.theme || "") }, open: () => go("library/" + encodeURIComponent(c.id)) })) } : null,
    ];
  }

  /* ---------- everything else here, one tap each ---------- */
  const DOORS = [
    ["sky", "Walk among the stars", "Every idea as a star in 3D. Drag the time bar to watch the sky form.", "M12 3l2.4 5.6L20 9.3l-4.3 3.9 1.2 5.8L12 16.1 7.1 19l1.2-5.8L4 9.3l5.6-.7z"],
    ["threads", "Ideas kept whole", "Each from its first spark to the question it still holds.", "M4 6c5 0 5 12 10 12s4-6 6-6M4 12h3"],
    ["library", "The library", "Every idea with its theme, status and next step.", "M5 4v16M9 4v16M13 5l4 15M19 4v16"],
    ["chronicle", "The chronicle", "History as cause, event and consequence, oldest first.", "M4 12h16M7 8v8M12 6v12M17 9v6"],
    ["questions", "The question desk", "Take one question through your ideas and sources.", "M9 9a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1-1.2 1.8V15M12 18.5v.5"],
    ["index", "Every idea, as a list", "By date, strength or how much each one grew.", "M5 6h14M5 12h14M5 18h9"],
    ["shelf", "Your reading shelf", "Books and articles you are reading, and history you added.", "M4 19h16M6 19V7h3v12M11 19V5h3v14M16 19l1.5-11 2.5.4L18.5 19"],
    ["new", "Keep a new idea", "Name it, write it, and it becomes a star.", "M12 5v14M5 12h14"],
    ["find", "Search everything here", "Ideas, refinements and the chronicle.", "M11 11m-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M16 16l4.5 4.5"],
    ["menu", "Backup, sound and keys", "Export a backup, bring one back, sound on or off.", "M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3"],
  ];
  const svg = (d) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); const p = document.createElementNS(s.namespaceURI, "path"); p.setAttribute("d", d); s.append(p); return s; };
  const doors = h("nav.ath-doors", { "aria-label": "Everything in the Athenaeum" }, ...DOORS.map(([k, t, s, d]) => h("button.ath-door", { type: "button", "data-door": k, onclick: () => (k === "find" ? A.openFind("") : go(k)) }, h("span.ath-door-ic", null, svg(d)), h("span.ath-door-t", null, h("b", null, t), h("small", null, s)), h("i", { "aria-hidden": "true" }, "›"))));
  document.getElementById("app").append(doors);
  const ex = document.getElementById("ath-export"), im = document.getElementById("ath-import");
  if (ex) ex.addEventListener("click", () => A.exportBackup()); if (im) im.addEventListener("click", () => { go("menu"); setTimeout(() => A.importFile(), 0); });

  const PL = PK.place({ scene, now, shelves, desk: { title: "Everything here", note: "Each opens over the room; ‹ Room brings you back" } });
  window.__athRoom = { map: () => map, choose: (k) => S0 && choose(k, S0), current, figAt: (x, y) => (S0 ? figAt(x, y, S0) : -1), overBook: (x, y) => (S0 ? overBook(x, y, S0) : false), at: (u, v) => (S0 ? S0.at(u, v) : null), refresh: () => PL && PL.refresh() };
  /* back in the room after opening something else: the book shows what he last opened, not the constellation he touched before */
  addEventListener("ath:room", (e) => { if (!e.detail.on || !PL) return; const last = A.lastOpened(), cur = current(); if (last && (!cur || cur.id !== last.id)) { sel = -1; pick = null; } PL.refresh(); });
}
