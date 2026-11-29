/* Kin signature: the fortnight & lineage ring. Fourteen days around the circle starting at today (top): warm where the kids are with you,
   cool where they are with the other parent; when no custody pattern is set yet, draws the 7-generation ancestral & album pulse around the
   same 14-day horizon so the signature instrument is always alive, informative, and positioned directly beneath the hero. */
(function () {
  const I = PK.ink;
  PK.stage({
    label: "The next fourteen days and family archive at a glance",
    data() {
      if (!window.KIN) return null;
      const D = KIN.data(), add = (n) => { const x = new Date(D.today + "T12:00:00"); x.setDate(x.getDate() + n); return PK.day(x); };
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
      const lin = L ? { people: (L.people || []).length, sources: (L.sources || []).length, album: ((L.album && L.album.items) || []).length } : { people: 0, sources: 0, album: 0 };
      let change = null;
      for (let n = 1; n < 14; n++) if (days[n].who && days[n].who !== days[0].who) { change = n; break; }
      return { D, days, change, kids: D.people.filter((p) => p.role === "kid"), lin, hasCustody: days.some((d) => !!d.who) };
    },
    readouts(X) {
      const now = X.days[0].who, withYou = X.days.filter((d) => d.who === "you").length, dated = X.days.reduce((s, d) => s + d.marks.length, 0);
      if (X.hasCustody) {
        return [
          { v: now === "you" ? "With you" : "Other parent", k: X.change ? `Changes in ${X.change} d` : "All fortnight", tone: now === "you" ? "good" : "" },
          { v: withYou + " / 14", k: "Days with you" },
          { v: dated, k: "Dated things, 2 weeks" },
        ];
      }
      return [
        { v: X.lin.people || DCount(X), k: "Relatives in tree", tone: "good" },
        { v: X.lin.sources || 0, k: "Primary sources" },
        { v: dated || X.lin.album || 0, k: dated ? "Dated things, 2 weeks" : "Archival photos" },
      ];
    },
    draw(g, S, I) {
      const X = S.data, cx = S.w / 2, cy = S.h / 2 + 4, R = Math.min(S.w, S.h) * 0.4, A = S.accent, COOL = "#8fa6ff", seg = Math.PI * 2 / 14, grow = S.still ? 1 : I.ease(Math.min(1, S.t / 1.4));
      I.halo(g, cx, cy, R * 1.6, A, 0.18);
      if (!X.hasCustody && X.lin.people) {
        for (let ringIdx = 1; ringIdx <= 3; ringIdx++) {
          I.arc(g, cx, cy, R * (0.42 + ringIdx * 0.14), 0, Math.PI * 2 * grow, ringIdx % 2 ? A : COOL, 1.2, 0.22);
        }
      }
      X.days.forEach((d, i) => {
        const a0 = -Math.PI / 2 + i * seg + 0.03, a1 = a0 + seg * grow - 0.06;
        const col = d.who === "you" ? A : d.who === "other" ? COOL : (i % 2 === 0 ? A : COOL);
        const alpha = d.who ? 0.9 : (d.marks.length ? 0.8 : 0.42);
        const today = i === 0;
        if (today) I.glow(g, col, 18);
        I.arc(g, cx, cy, R, a0, a1, col, today ? 18 : 13, alpha);
        I.noGlow(g);
        const am = a0 + seg / 2, lx = cx + Math.cos(am) * (R + 22), ly = cy + Math.sin(am) * (R + 22), dt = new Date(d.d + "T12:00:00");
        I.text(g, i === 0 ? "TODAY" : dt.toLocaleDateString("en-US", { weekday: "narrow" }), lx, ly, { size: i === 0 ? 8.5 : 9.5, weight: 700, align: "center", color: today ? A : "#cfd8ea", alpha: today ? 1 : 0.72, spacing: today ? 1.5 : 0 });
        d.marks.forEach((m, k) => {
          const r = R - 20 - k * 9, x = cx + Math.cos(am) * r, y = cy + Math.sin(am) * r;
          const mc = m === "school" ? "#ffd27a" : m === "trip" ? "#5ee7ff" : m === "birthday" ? "#ff8fb8" : "#ffffff";
          I.halo(g, x, y, 9, mc, S.still ? 0.8 : 0.6 + 0.3 * Math.sin(S.t * 3 + i));
          I.dot(g, x, y, 2.4, mc);
        });
      });
      if (X.change) {
        const a = -Math.PI / 2 + X.change * seg;
        I.line(g, cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12), cx + Math.cos(a) * (R + 12), cy + Math.sin(a) * (R + 12), "#ffffff", 2, 0.9);
      }
      const now = X.days[0].who;
      if (now) {
        I.text(g, now === "you" ? "With you" : "With the other parent", cx, cy - 6, { size: 17, weight: 500, align: "center" });
        I.text(g, X.change ? `handoff in ${X.change} ${X.change === 1 ? "day" : "days"}` : "the whole fortnight", cx, cy + 16, { size: 10.5, align: "center", color: now === "you" ? A : COOL });
      } else {
        I.text(g, X.lin.people ? `${X.lin.people} kin · ${X.lin.sources} sources` : "Fortnight horizon", cx, cy - 6, { size: 15.5, weight: 500, align: "center" });
        I.text(g, X.lin.album ? `${X.lin.album} album plates · 14d radar` : "set custody pattern below", cx, cy + 15, { size: 10.5, align: "center", color: A });
      }
      if (X.kids.length) I.text(g, X.kids.map((k) => k.name).join(" · "), cx, cy + 34, { size: 10, align: "center", color: "#cfd8ea", alpha: 0.78 });
    },
  });
  function DCount(X) { return (X.D && X.D.people && X.D.people.length) || 0; }
})();
