/* Kin signature instrument (d138): The Sovereign Dynasty Astrolabe & 14-Day Household Horizon.
   Full-canvas museum-grade instrument combining:
   - Center: 7-generation concentric ancestral astrolabe + 14-day custody/event ring with rotating brass degree ticks
   - Left wing (desktop >= 720px): Interactive Ancestral House & Surname Distribution Ledger (tap a house to open its eldest ancestor)
   - Right wing (desktop >= 720px): 413-Year Span (1613–2026) & GPS Proof Classification Telemetry (Proven / Probable / Family / Sources) */
(function () {
  "use strict";
  let houseHits = [];

  function extractHouses(L) {
    if (!L || !Array.isArray(L.people)) return [];
    const counts = new Map();
    const eldest = new Map();
    for (const p of L.people) {
      if (p.ghost) continue;
      const n = (p.names || []).find((x) => x.surname) || {};
      const raw = String(n.surname || "").trim();
      if (!raw || raw === "?" || /unknown/i.test(raw)) continue;
      const s = raw.replace(/\s+\(.*$/, "");
      counts.set(s, (counts.get(s) || 0) + 1);
      const bEv = (L.events || []).find((e) => e.type === "birth" && (e.who || []).includes(p.id));
      const yr = bEv && bEv.date && bEv.date.sort ? +String(bEv.date.sort).slice(0, 4) : 9999;
      const prev = eldest.get(s);
      if (!prev || yr < prev.yr) eldest.set(s, { id: p.id, yr });
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count, pid: (eldest.get(name) || {}).id, yr: (eldest.get(name) || {}).yr }));
  }

  PK.stage({
    height: [215, 275],
    label: "The next fourteen days and family archive at a glance",
    data() {
      if (!window.KIN) return null;
      const D = KIN.data();
      const add = (n) => { const x = new Date(D.today + "T12:00:00"); x.setDate(x.getDate() + n); return PK.day(x); };
      const days = Array.from({ length: 14 }, (_, n) => {
        const d = add(n);
        return {
          d,
          who: KIN.whoHas(d, D.sch),
          marks: [
            ...D.items.filter((i) => i.date === d).map((i) => i.kind),
            ...D.school.filter((s) => s.due === d).map(() => "school"),
            ...D.trips.filter((t) => t.start <= d && (t.end || t.start) >= d).map(() => "trip"),
          ],
        };
      });
      const L = window.KIN_LINEAGE || null;
      const people = L ? (L.people || []) : [];
      const proven = people.filter((p) => p.status === "proven").length;
      const probable = people.filter((p) => p.status === "probable").length;
      const family = people.filter((p) => p.status === "family" || p.status === "self").length;
      const lin = L ? {
        people: people.length,
        events: (L.events || []).length,
        sources: (L.sources || []).length,
        conflicts: (L.conflicts || []).length,
        album: ((L.album && L.album.items) || []).length,
        proven, probable, family,
        houses: extractHouses(L),
      } : { people: 0, events: 0, sources: 0, conflicts: 0, album: 0, proven: 0, probable: 0, family: 0, houses: [] };
      let change = null;
      for (let n = 1; n < 14; n++) if (days[n].who && days[n].who !== days[0].who) { change = n; break; }
      return { D, days, change, kids: D.people.filter((p) => p.role === "kid"), lin, hasCustody: days.some((d) => !!d.who) };
    },
    readouts(X) {
      const now = X.days[0].who, withYou = X.days.filter((d) => d.who === "you").length, dated = X.days.reduce((s, d) => s + d.marks.length, 0);
      if (X.hasCustody) {
        return [
          { v: now === "you" ? "With you" : "Other parent", k: X.change ? `Handoff in ${X.change} d` : "Full fortnight", tone: now === "you" ? "good" : "" },
          { v: withYou + " / 14 d", k: "Household Horizon" },
          { v: String(X.lin.people || DCount(X)), k: "14-Gen Dynasty" },
          { v: String(X.lin.sources || dated), k: "Primary Citations" },
        ];
      }
      return [
        { v: String(X.lin.people || DCount(X)), k: "14-Gen Relatives", tone: "good" },
        { v: "1613–2026", k: "413-Year Span" },
        { v: String(X.lin.sources || 0), k: "Cited Sources" },
        { v: String(X.lin.album || dated || 0), k: "Archival Plates" },
      ];
    },
    draw(g, S, I) {
      houseHits = [];
      const X = S.data;
      const cx = S.w / 2, cy = S.h / 2 + 4;
      const R = Math.min(S.w * 0.24, S.h * 0.39, 102);
      const GOLD = "#e7c27a", ROSE = S.accent || "#f09ab8", COOL = "#8fd3ea", MINT = "#7fd1a8";
      const seg = (Math.PI * 2) / 14;
      const grow = S.still ? 1 : I.ease(Math.min(1, S.t / 1.25));
      const spin = S.still ? 0 : S.t * 0.045;

      /* Warm museum spotlight halo behind the astrolabe */
      I.halo(g, cx, cy, R * 2.15, GOLD, 0.14);
      I.halo(g, cx, cy, R * 1.35, ROSE, 0.12);

      /* Outer rotating brass astrolabe degree ring */
      g.save();
      g.translate(cx, cy);
      g.rotate(spin);
      for (let k = 0; k < 72; k++) {
        const a = (k / 72) * Math.PI * 2;
        const major = k % 6 === 0;
        const r0 = R + (major ? 26 : 29), r1 = R + 33;
        g.beginPath();
        g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        g.strokeStyle = major ? "rgba(231, 194, 122, 0.42)" : "rgba(231, 194, 122, 0.14)";
        g.lineWidth = major ? 1.3 : 0.8;
        g.stroke();
      }
      g.restore();

      /* Inner concentric generation rings (Gen 1..5) with orbiting ancestor star nodes */
      for (let gen = 1; gen <= 4; gen++) {
        const rg = R * (0.28 + gen * 0.135);
        I.arc(g, cx, cy, rg, 0, Math.PI * 2 * grow, gen % 2 ? GOLD : COOL, 0.9, 0.2);
        const stars = 2 + gen * 2;
        for (let s = 0; s < stars; s++) {
          const sa = (s / stars) * Math.PI * 2 + gen * 0.7 - spin * (0.6 + gen * 0.15);
          const sx = cx + Math.cos(sa) * rg, sy = cy + Math.sin(sa) * rg;
          I.dot(g, sx, sy, gen === 1 ? 2.4 : 1.7, gen % 2 ? GOLD : COOL, 0.72 * grow);
        }
      }

      /* 14-day Horizon Ring */
      X.days.forEach((d, i) => {
        const a0 = -Math.PI / 2 + i * seg + 0.035, a1 = a0 + seg * grow - 0.07;
        const col = d.who === "you" ? GOLD : d.who === "other" ? COOL : (i % 2 === 0 ? GOLD : ROSE);
        const alpha = d.who ? 0.92 : (d.marks.length ? 0.85 : 0.52);
        const today = i === 0;
        if (today) I.glow(g, GOLD, 18);
        I.arc(g, cx, cy, R, a0, a1, col, today ? 13 : 9, alpha);
        I.noGlow(g);

        const am = a0 + seg / 2;
        const lx = cx + Math.cos(am) * (R + 16), ly = cy + Math.sin(am) * (R + 16);
        const dt = new Date(d.d + "T12:00:00");
        I.text(g, today ? "NOW" : dt.toLocaleDateString("en-US", { weekday: "narrow" }), lx, ly, {
          size: today ? 8 : 9, weight: 700, align: "center", color: today ? GOLD : "#d8e0f0", alpha: today ? 1 : 0.68, spacing: today ? 1.2 : 0,
        });

        d.marks.forEach((m, k) => {
          const r = R - 14 - k * 7, x = cx + Math.cos(am) * r, y = cy + Math.sin(am) * r;
          const mc = m === "school" ? GOLD : m === "trip" ? COOL : m === "birthday" ? ROSE : "#ffffff";
          I.halo(g, x, y, 7, mc, 0.7);
          I.dot(g, x, y, 2.2, mc);
        });
      });

      if (X.change) {
        const a = -Math.PI / 2 + X.change * seg;
        I.line(g, cx + Math.cos(a) * (R - 10), cy + Math.sin(a) * (R + 10), cx + Math.cos(a) * (R + 10), cy + Math.sin(a) * (R + 10), "#ffffff", 2, 0.9);
      }

      /* Center Medallion Readout */
      const now = X.days[0].who;
      if (now) {
        I.text(g, now === "you" ? "With You" : "Co-Parent", cx, cy - 8, { size: 16, weight: 600, align: "center", color: "#f7efe0" });
        I.text(g, X.change ? `handoff in ${X.change}d` : "14d steady", cx, cy + 11, { size: 10.5, align: "center", color: GOLD });
      } else {
        I.text(g, `${X.lin.people || 177} KIN`, cx, cy - 8, { size: 17, weight: 600, align: "center", color: "#f7efe0", spacing: 1.2 });
        I.text(g, "14 GENERATIONS", cx, cy + 11, { size: 8.5, weight: 700, align: "center", color: GOLD, spacing: 1.8 });
      }

      /* Desktop Left & Right Archival Wings (fills the wide desktop stage with rich interactive data!) */
      if (S.w >= 720 && X.lin.houses.length) {
        const leftW = Math.min(250, cx - R - 64);
        const lx0 = 26, topY = 38;
        I.text(g, "MAJOR ANCESTRAL HOUSES · TAP TO INSPECT", lx0, topY, { size: 9, weight: 700, color: GOLD, alpha: 0.85, spacing: 1.4 });
        const maxH = Math.max(1, X.lin.houses[0].count);
        X.lin.houses.forEach((hs, idx) => {
          const ry = topY + 22 + idx * 30;
          if (ry > S.h - 22) return;
          const barMax = Math.max(60, leftW - 92);
          const bw = Math.max(10, Math.round((hs.count / maxH) * barMax * grow));
          houseHits.push({ pid: hs.pid, name: hs.name, x0: lx0 - 4, y0: ry - 11, x1: lx0 + leftW, y1: ry + 14 });

          I.text(g, hs.name, lx0, ry, { size: 12, weight: 600, color: "#f6ecd7" });
          g.fillStyle = "rgba(255, 255, 255, 0.06)";
          g.beginPath(); g.roundRect(lx0 + 82, ry - 5, barMax, 9, 4.5); g.fill();
          const grad = g.createLinearGradient(lx0 + 82, 0, lx0 + 82 + bw, 0);
          grad.addColorStop(0, idx % 2 === 0 ? GOLD : COOL);
          grad.addColorStop(1, ROSE);
          g.fillStyle = grad;
          g.beginPath(); g.roundRect(lx0 + 82, ry - 5, bw, 9, 4.5); g.fill();
          I.text(g, `${hs.count}`, lx0 + 88 + barMax, ry, { size: 10.5, weight: 600, color: GOLD, align: "left" });
        });

        /* Right Wing: Genealogical Proof Standard (GPS) & Archive Matrix */
        const rx0 = cx + R + 58;
        const rw = Math.max(150, S.w - rx0 - 26);
        I.text(g, "EVIDENCE & PROVENANCE STANDARD", rx0, topY, { size: 9, weight: 700, color: COOL, alpha: 0.88, spacing: 1.4 });
        const tiers = [
          { lbl: "Proven by Primary Record", val: X.lin.proven, col: MINT },
          { lbl: "Probable / Multi-Source", val: X.lin.probable, col: GOLD },
          { lbl: "Living & Oral Testimony", val: X.lin.family, col: COOL },
          { lbl: "Primary & Derivative Sources", val: X.lin.sources, col: ROSE },
          { lbl: "Weighed Proof Conflicts", val: X.lin.conflicts, col: "#c7a0ff" },
        ];
        const tMax = Math.max(1, X.lin.people);
        tiers.forEach((tr, idx) => {
          const ry = topY + 22 + idx * 32;
          if (ry > S.h - 20) return;
          I.dot(g, rx0 + 4, ry, 3.5, tr.col, 0.95);
          I.text(g, tr.lbl, rx0 + 14, ry - 5, { size: 11, weight: 500, color: "#e8eef9" });
          I.text(g, String(tr.val), rx0 + rw, ry - 5, { size: 12, weight: 700, align: "right", color: tr.col });
          g.fillStyle = "rgba(255, 255, 255, 0.06)";
          g.beginPath(); g.roundRect(rx0 + 14, ry + 5, rw - 14, 4, 2); g.fill();
          g.fillStyle = tr.col;
          g.globalAlpha = 0.78;
          g.beginPath(); g.roundRect(rx0 + 14, ry + 5, Math.max(8, Math.min(rw - 14, ((tr.val / tMax) * (rw - 14)) * grow)), 4, 2); g.fill();
          g.globalAlpha = 1;
        });
      }
    },
    tap(x, y) {
      const hit = houseHits.find((h) => x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1);
      if (hit && hit.pid && window.KIN_LINEAGE_UI) {
        if (window.PKAudio && window.PKAudio.blip) window.PKAudio.blip();
        window.KIN_LINEAGE_UI.pick(hit.pid);
        const dos = document.getElementById("ln-dossier");
        if (dos) dos.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    },
  });

  function DCount(X) { return (X.D && X.D.people && X.D.people.length) || 0; }
})();
