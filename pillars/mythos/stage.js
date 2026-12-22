/* Mythos's older picture (kept with the beats, 22 Dec 2026): five acts on a ring, each lit once it has a beat, and the pages you've
   written turning round the middle. Reads window.MYTHOS.data() only. */
(function () {
  "use strict";
  (window.MYTHOS_STAGE_MOUNT || PK.stage)({
    label: "The five acts of a story, lit where you have a beat, with your pages round the middle",
    data() { const D = window.MYTHOS ? window.MYTHOS.data() : { entries: [], beats: [], motifs: [] }, arcs = window.MYTHOS ? window.MYTHOS.ARCS : ["Spark", "Threshold", "Ordeal", "Revelation", "Return"]; return { ...D, arcs, covered: new Set((D.beats || []).map((b) => +b.arc || 0)).size }; },
    readouts(D) { const L = [[D.entries.length, D.entries.length === 1 ? "page" : "pages"], [D.beats.length, D.beats.length === 1 ? "beat" : "beats"], [D.motifs.length, D.motifs.length === 1 ? "song or line" : "songs and lines"]].filter(([n]) => n).map(([v, k]) => ({ v, k })); if (D.covered) L.push({ v: `${D.covered} of ${D.arcs.length}`, k: "acts begun", tone: D.covered >= 4 ? "good" : "" }); return L; },
    draw(g, S, I) {
      const D = S.data, cx = S.w / 2, cy = S.h * 0.52, R = Math.min(S.w * 0.35, S.h * 0.38), gold = "#f4d494", vi = "#c9a4ff", n = D.arcs.length, at = (i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2 + (S.still ? 0 : Math.sin(S.t * 0.2) * 0.03); return [cx + Math.cos(a) * R, cy + Math.sin(a) * R, a]; };
      I.halo(g, cx, cy, R * 1.5, vi, 0.12); I.arc(g, cx, cy, R, 0, Math.PI * 2, "#dbbe83", 1.2, 0.3);
      D.arcs.forEach((name, i) => { const [x, y, a] = at(i), c = D.beats.filter((b) => (+b.arc || 0) === i).length; I.halo(g, x, y, c ? 24 : 10, c ? gold : vi, c ? 0.8 : 0.25); I.dot(g, x, y, c ? 5 + Math.min(4, c) : 3, c ? "#fff6e0" : "#a99ac8", c ? 1 : 0.7); I.text(g, name, x, y + (Math.sin(a) > 0.3 ? 22 : -22), { size: 14, align: "center", color: c ? "#fbf1dd" : "#b8afc9" }); });
      const L = D.entries.slice(0, 14); L.forEach((e, i) => { const a = i / L.length * Math.PI * 2 + (S.still ? 0 : S.t * 0.1); I.halo(g, cx + Math.cos(a) * R * 0.48, cy + Math.sin(a) * R * 0.48, 8, vi, 0.5); I.dot(g, cx + Math.cos(a) * R * 0.48, cy + Math.sin(a) * R * 0.48, 2.4, "#efe2ff", 0.95); });
      if (!L.length && !D.beats.length) I.text(g, "Add a beat and its act lights up", cx, cy, { size: 14, align: "center", color: "#cfc6b4" });
    },
  });
})();
