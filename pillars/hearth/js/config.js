/* Hearth 3D Module 1: Canonical Configuration & Geometry Validator */
(function () {
  "use strict";
  const DEFAULT_PALETTE = {
    sidingWhite: "#ecebe5", trimBurgundy: "#6b3b36", railWhite: "#f4f3ef",
    roofChestnut: "#6f5648", drywall: "#eeeae2", glassTint: "#1d3147",
    timber: "#c79e70", clayAlabaster: "#f1efe9", plinthSlate: "#181e28", plinthBrass: "#c9a478"
  };

  const DEFAULT_LEVELS = [
    { n: 0, id: "ground", name: "Ground Level", sub: "garage, mudroom, crawlspace", y: 0, height: 8.5, cutHeight: 5.8 },
    { n: 1, id: "first", name: "First Floor", sub: "entry, office, studio, guest", y: 8.5, height: 9.0, cutHeight: 5.8 },
    { n: 2, id: "second", name: "Second Floor", sub: "living, kitchen, bedrooms, baths", y: 17.5, height: 9.0, cutHeight: 5.8 },
    { n: 3, id: "top", name: "Roof & Attic", sub: "unfinished gable attic", y: 26.5, height: 5.0, cutHeight: 4.2 }
  ];

  function checkOverlaps(rooms) {
    const issues = [];
    const byFloor = {};
    (rooms || []).forEach((r) => { (byFloor[r.floor] = byFloor[r.floor] || []).push(r); });
    Object.entries(byFloor).forEach(([fl, list]) => {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j];
          const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const oz = Math.min(a.z + a.l, b.z + b.l) - Math.max(a.z, b.z);
          if (ox > 0.05 && oz > 0.05) issues.push(`Floor ${fl} overlap: ${a.id} & ${b.id} (${ox.toFixed(1)}×${oz.toFixed(1)} ft)`);
        }
      }
    });
    return issues;
  }

  function validateConfig(raw) {
    const warnings = [];
    const src = (raw && typeof raw === "object") ? raw : {};
    if (!raw) warnings.push("Config missing; using minimal safe defaults.");
    const palette = { ...DEFAULT_PALETTE, ...(src.palette || {}) };
    const levels = Array.isArray(src.levels) && src.levels.length ? src.levels : DEFAULT_LEVELS;
    const env = (src.meta && src.meta.envelope) || { widthFt: 36, depthFt: 32, xMin: -18, xMax: 18, zMin: -16, zMax: 16 };
    let unplacedIdx = 0;
    const rooms = (Array.isArray(src.rooms) ? src.rooms : []).filter((r) => r && r.id).map((r) => {
      const w = Number.isFinite(+r.w) && +r.w > 0 ? +r.w : 10;
      const l = Number.isFinite(+r.l) && +r.l > 0 ? +r.l : 10;
      const floor = Number.isFinite(+r.floor) ? +r.floor : 1;
      const hasPos = Number.isFinite(+r.x) && Number.isFinite(+r.z);
      const x = hasPos ? +r.x : env.xMax + 2 + (unplacedIdx % 2) * (w + 1);
      const z = hasPos ? +r.z : env.zMin + Math.floor(unplacedIdx / 2) * (l + 1);
      if (!hasPos) unplacedIdx++;
      return { ...r, w, l, floor, x, z, unplaced: !hasPos };
    });
    const overlaps = checkOverlaps(rooms);
    overlaps.forEach((o) => warnings.push(o));
    const roomIds = new Set(rooms.map((r) => r.id));
    const photos = (Array.isArray(src.photos) ? src.photos : []).filter((p) => {
      if (!p || !p.src) return false;
      if (p.roomId && !roomIds.has(p.roomId)) warnings.push(`Photo ${p.id} references unknown room ${p.roomId}`);
      return true;
    });
    return {
      schemaVersion: src.schemaVersion || "16.0",
      meta: { ...(src.meta || { project: "Hephaestus Hearth", units: "ft" }), envelope: env },
      palette,
      legacyRoomIdMap: src.legacyRoomIdMap || { deck2f: "deck2", deck1f: "deck1", "violets-bath": "violet-bath", "hall-bath": "violet-bath", "mirror-room": "studio" },
      levels,
      rooms,
      lot: src.lot || null,
      exterior: src.exterior || null,
      openings: src.openings || {},
      partitions: Array.isArray(src.partitions) ? src.partitions : [],
      stairs: Array.isArray(src.stairs) ? src.stairs : [],
      fixtures: Array.isArray(src.fixtures) ? src.fixtures : [],
      lighting: src.lighting || { points: [] },
      deckRev7: src.deckRev7 || { roomId: "deck2", widthFt: 23, depthFt: 10, courses: 21, components: [] },
      mep: Array.isArray(src.mep) ? src.mep : [],
      systems: Array.isArray(src.systems) ? src.systems : [],
      photos,
      missingPhotos: Array.isArray(src.missingPhotos) ? src.missingPhotos : [],
      _validation: { ok: overlaps.length === 0 && rooms.length > 0, warnings, overlaps }
    };
  }

  window.HearthConfig = { DEFAULT_PALETTE, validateConfig, checkOverlaps };
})();
